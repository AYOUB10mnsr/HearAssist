# Serveur HearAssist

Relie l'interface React (`hearassist-ui/`) aux deux modèles :

- **Whisper medium fine-tuné sur la darija** (`ct2/`, faster-whisper), sur GPU NVIDIA si possible, sinon sur CPU ;
- **YAMNet** (`detection_sonore/inference/`), sur CPU.

L'audio est décodé une seule fois (WAV, MP3, M4A, WebM...), puis analysé par les deux modèles en parallèle.

## Modèles (hors du dépôt)

```text
<dossier utilisateur>/models/
├── whisper-medium-darija/ct2/   config.json, model.bin, tokenizer.json, vocabulary.json
└── yamnet/yamnet.tflite
```

`ct2/` vient de l'Output du notebook de fine-tuning. L'adresse de `yamnet.tflite` est dans
`detection_sonore/inference/config/yamnet_settings.json` (`model_url`).
Pour un autre emplacement, définir `HEARASSIST_MODELS`, ou `WHISPER_DIR` et `YAMNET_PATH`.

## Installation

Testé avec Python 3.14 sous Windows 10 et une RTX 2060 SUPER. Depuis `backend/` :

```bash
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt
cd ../hearassist-ui
npm install
```

## Lancement (deux terminaux)

```bash
cd backend
.venv/Scripts/python -m uvicorn app:app --port 8000
```

```bash
cd hearassist-ui
npm run dev
```

Ouvrir ensuite http://localhost:5173. La documentation interactive des routes est sur http://localhost:8000/docs.

## Routes

Toutes reçoivent un formulaire avec `file`, et `language` (`ar-MA`, `ar` ou `fr-FR`) pour la transcription.

| Route | Réponse |
|---|---|
| `POST /analyze` (fichier complet) | `{ duration, text, segments: [{ start, end, text }], sounds: [...] }` |
| `POST /transcribe` (morceau du micro) | `{ text }` |
| `POST /detect-sound` (morceau du micro) | `{ label, confidence, events: [...] }` |
| `GET /health` | `{ status, device }` |

Un son : `{ label, name, start, end, confidence, threshold }`. `confidence` est le score brut de YAMNet :
il se lit par rapport au `threshold` de sa catégorie, qui peut être très bas (0,03 pour un klaxon).

## Limites connues

- Les passages sans parole sont retirés (VAD) avant Whisper : sans ce filtre, le modèle invente des phrases sur du bruit.
- Le micro envoie des morceaux indépendants de 4 s : un mot à cheval sur deux morceaux peut être mal transcrit.
  Le WER mesuré sur la validation ne s'applique donc pas au direct.
- 30 minutes et 200 Mo maximum par fichier.

## Tests

```bash
.venv/Scripts/python -m pytest
```
