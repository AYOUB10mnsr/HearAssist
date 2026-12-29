"""Les deux modèles de HearAssist : Whisper darija (GPU si possible) et YAMNet (CPU)."""
import glob
import io
import json
import logging
import os
import site
import sys
import threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import av
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SOUND_DIR = ROOT / "detection_sonore" / "inference"
MODELS = Path(os.environ.get("HEARASSIST_MODELS", Path.home() / "models"))
WHISPER_DIR = Path(os.environ.get("WHISPER_DIR", MODELS / "whisper-medium-darija" / "ct2"))
YAMNET_PATH = Path(os.environ.get("YAMNET_PATH", MODELS / "yamnet" / "yamnet.tflite"))
SAMPLE_RATE = 16_000

log = logging.getLogger("uvicorn.error")


class AudioError(ValueError):
    """Le fichier reçu n'est pas un audio lisible."""


def _expose_cuda_dlls():
    """Windows : rend visibles les DLL cuBLAS/cuDNN installées par pip."""
    if os.name != "nt":
        return
    for base in site.getsitepackages():
        for folder in glob.glob(os.path.join(base, "nvidia", "*", "bin")):
            os.environ["PATH"] = folder + os.pathsep + os.environ["PATH"]
            os.add_dll_directory(folder)


_expose_cuda_dlls()
import ctranslate2  # noqa: E402  (après les DLL)
from faster_whisper import WhisperModel  # noqa: E402
from faster_whisper.audio import decode_audio  # noqa: E402

sys.path.insert(0, str(SOUND_DIR))
from yamnet_detector import TARGETS, YamnetDetector, merge_windows  # noqa: E402


def decode(data: bytes) -> np.ndarray:
    """N'importe quel format audio courant -> float32 mono 16 kHz dans [-1, 1]."""
    if not data:
        raise AudioError("Le fichier est vide.")
    try:
        audio = decode_audio(io.BytesIO(data), sampling_rate=SAMPLE_RATE)
    except (av.FFmpegError, IndexError) as e:  # format inconnu, ou fichier sans piste audio
        raise AudioError("Ce fichier n'est pas un audio lisible.") from e
    if not audio.size:
        raise AudioError("Ce fichier ne contient pas de son.")
    return np.clip(audio, -1.0, 1.0)


class Engine:
    def __init__(self):
        for path in (WHISPER_DIR / "model.bin", YAMNET_PATH):
            if not path.exists():
                raise FileNotFoundError(f"Modèle introuvable : {path} (voir backend/README.md)")

        self.device = "cuda" if ctranslate2.get_cuda_device_count() else "cpu"
        self.whisper = WhisperModel(
            str(WHISPER_DIR), device=self.device,
            compute_type="float16" if self.device == "cuda" else "int8",
        )
        settings = json.loads((SOUND_DIR / "config" / "yamnet_settings.json").read_text(encoding="utf-8"))
        self.thresholds = settings["thresholds"]
        self.merge_options = {k: settings[k] for k in ("off_ratio", "release_windows")}
        self.yamnet = YamnetDetector(YAMNET_PATH, settings["hop_seconds"], settings["threads"])

        # Chaque modèle traite une requête à la fois (YAMNet garde un état interne)
        self.whisper_lock, self.yamnet_lock = threading.Lock(), threading.Lock()
        self.pool = ThreadPoolExecutor(max_workers=2)
        self._warm_up()

    def _warm_up(self):
        """Le tout premier calcul sur GPU est lent : on le fait au démarrage."""
        segments, _ = self.whisper.transcribe(np.zeros(SAMPLE_RATE, np.float32), language="ar", beam_size=5)
        list(segments)
        log.info("Modèles prêts (Whisper sur %s, YAMNet sur cpu)", self.device)

    def transcribe(self, audio: np.ndarray, language: str = "ar") -> list[dict]:
        with self.whisper_lock:
            segments, _ = self.whisper.transcribe(
                audio, language=language, task="transcribe", beam_size=5,
                vad_filter=True,  # indispensable : sans parole, le modèle invente des phrases
                condition_on_previous_text=False,
            )
            return [
                {"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip()}
                for s in segments if s.text.strip()
            ]

    def detect(self, audio: np.ndarray) -> list[dict]:
        """Sons repérés, du premier au dernier. `confidence` est le score brut de YAMNet,
        à comparer au `threshold` calibré de sa catégorie (parfois très bas)."""
        with self.yamnet_lock:
            windows = self.yamnet.predict_audio(audio)
        messages = merge_windows(windows, self.thresholds, **self.merge_options)
        events = [
            {
                "label": m["category"], "name": TARGETS[m["category"]]["fr"],
                "start": round(m["start"], 2), "end": round(m["end"], 2),
                "confidence": round(m["max_score"], 4), "threshold": self.thresholds[m["category"]],
            }
            for m in messages if m["type"] == "sound_end"
        ]
        return sorted(events, key=lambda e: e["start"])

    def analyze(self, audio: np.ndarray, language: str = "ar") -> dict:
        """Les deux modèles en parallèle sur le même audio."""
        text = self.pool.submit(self.transcribe, audio, language)
        sounds = self.pool.submit(self.detect, audio)
        segments = text.result()
        return {
            "duration": round(len(audio) / SAMPLE_RATE, 2),
            "text": " ".join(s["text"] for s in segments),
            "segments": segments,
            "sounds": sounds.result(),
        }
