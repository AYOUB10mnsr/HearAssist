"""Tests du serveur avec les vrais modèles : python -m pytest (depuis backend/)."""
import io
import wave

import numpy as np
import pytest
from fastapi.testclient import TestClient

from app import app
from engine import SAMPLE_RATE, WHISPER_DIR, YAMNET_PATH

pytestmark = pytest.mark.skipif(
    not (WHISPER_DIR / "model.bin").exists() or not YAMNET_PATH.exists(), reason="modèles absents"
)


def wav(samples):
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(SAMPLE_RATE)
        f.writeframes((np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes())
    return buffer.getvalue()


def siren(seconds=5):
    t = np.arange(SAMPLE_RATE * seconds) / SAMPLE_RATE
    phase = 2 * np.pi * np.cumsum(900 + 500 * np.sin(2 * np.pi * 0.3 * t)) / SAMPLE_RATE
    return 0.25 * sum(np.sin(k * phase) / k for k in range(1, 6))


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def post(client, route, audio, **data):
    return client.post(route, files={"file": ("audio.wav", audio)}, data=data)


def test_siren_is_detected(client):
    audio = wav(siren())
    data = post(client, "/analyze", audio).json()
    assert data["duration"] == 5
    assert "siren" in [s["label"] for s in data["sounds"]]
    chunk = post(client, "/detect-sound", audio).json()
    assert chunk["label"] == "siren"
    assert chunk["confidence"] >= chunk["events"][0]["threshold"]


@pytest.mark.parametrize("level", [0, 0.01])
def test_no_invented_text_without_speech(client, level):
    noise = np.random.default_rng(0).normal(0, 1, SAMPLE_RATE * 4) * level
    assert post(client, "/transcribe", wav(noise)).json() == {"text": ""}


@pytest.mark.parametrize("content", [b"", b"pas un audio"])
def test_unreadable_file(client, content):
    assert post(client, "/analyze", content).status_code == 422


def test_unknown_language(client):
    assert post(client, "/transcribe", wav(siren(1)), language="xx").status_code == 422


def test_too_long(client, monkeypatch):
    monkeypatch.setattr("app.MAX_MINUTES", 0.01)
    assert post(client, "/analyze", wav(siren(2))).status_code == 413
