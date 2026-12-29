"""Serveur HearAssist : relie l'interface React à Whisper et à YAMNet.

Lancement (depuis le dossier backend/) :
  python -m uvicorn app:app --port 8000
"""
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from engine import SAMPLE_RATE, AudioError, Engine, decode

MAX_BYTES = 200 * 1024 * 1024
MAX_MINUTES = 30
LANGUAGES = {"ar-MA": "ar", "ar": "ar", "fr-FR": "fr", "fr": "fr"}


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.engine = Engine()
    yield


app = FastAPI(title="HearAssist", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET", "POST"],
)


def read_audio(file: UploadFile):
    if file.size and file.size > MAX_BYTES:
        raise HTTPException(413, "Fichier trop lourd (200 Mo maximum).")
    try:
        audio = decode(file.file.read())
    except AudioError as e:
        raise HTTPException(422, str(e)) from e
    if len(audio) > MAX_MINUTES * 60 * SAMPLE_RATE:
        raise HTTPException(413, f"Audio trop long ({MAX_MINUTES} minutes maximum).")
    return audio


def read_language(code: str) -> str:
    if code not in LANGUAGES:
        raise HTTPException(422, f"Langue non prise en charge : {code}")
    return LANGUAGES[code]


# Routes en `def` (et non `async def`) : FastAPI les exécute dans des threads,
# le serveur reste donc disponible pendant les calculs.
@app.get("/health")
def health(request: Request):
    return {"status": "ok", "device": request.app.state.engine.device}


@app.post("/analyze")
def analyze(request: Request, file: UploadFile = File(...), language: str = Form("ar-MA")):
    """Fichier audio complet : transcription et sons, avec leurs horodatages."""
    return request.app.state.engine.analyze(read_audio(file), read_language(language))


@app.post("/transcribe")
def transcribe(request: Request, file: UploadFile = File(...), language: str = Form("ar-MA")):
    """Morceau d'audio venant du micro."""
    segments = request.app.state.engine.transcribe(read_audio(file), read_language(language))
    return {"text": " ".join(s["text"] for s in segments)}


@app.post("/detect-sound")
def detect_sound(request: Request, file: UploadFile = File(...)):
    """Morceau d'audio venant du micro. `label` est le son le plus net, `events` les contient tous."""
    events = request.app.state.engine.detect(read_audio(file))
    best = max(events, key=lambda e: e["confidence"] / e["threshold"], default=None)
    return {
        "label": best["label"] if best else None,
        "confidence": best["confidence"] if best else None,
        "events": events,
    }
