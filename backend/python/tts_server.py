"""
XTTS / Coqui TTS Service — FastAPI
Run: uvicorn tts_server:app --host localhost --port 8003

Requirements:
  pip install fastapi uvicorn TTS torch

Model: tts_models/multilingual/multi-dataset/xtts_v2
"""

from fastapi import FastAPI
from fastapi.responses import StreamingResponse, JSONResponse
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
import io
import os

app = FastAPI(title="XTTS TTS Service")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

_tts = None

LANGUAGE_MAP = {
    "hindi": "hi", "tamil": "ta", "telugu": "te", "bengali": "bn",
    "kannada": "kn", "english": "en", "marathi": "mr", "gujarati": "gu",
    "malayalam": "ml", "punjabi": "pa",
}

def get_tts():
    global _tts
    if _tts is None:
        from TTS.api import TTS
        model = os.environ.get("TTS_MODEL", "tts_models/multilingual/multi-dataset/xtts_v2")
        print(f"Loading TTS model: {model}")
        _tts = TTS(model)
        print("TTS model loaded.")
    return _tts

class TTSRequest(BaseModel):
    text: str
    language: str = "english"
    speaker_wav: str = None

@app.get("/health")
def health():
    return {"status": "ok", "service": "xtts-v2"}

@app.post("/synthesize")
async def synthesize(req: TTSRequest):
    tts = get_tts()
    lang_code = LANGUAGE_MAP.get(req.language.lower(), "en")
    buffer = io.BytesIO()

    try:
        tts.tts_to_file(
            text=req.text,
            language=lang_code,
            speaker_wav=req.speaker_wav,
            file_path=buffer,
            format="wav",
        )
        buffer.seek(0)
        return StreamingResponse(buffer, media_type="audio/wav")
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e)})

@app.post("/synthesize-stream")
async def synthesize_stream(req: TTSRequest):
    tts = get_tts()
    lang_code = LANGUAGE_MAP.get(req.language.lower(), "en")

    def generate():
        for chunk in tts.tts_stream(text=req.text, language=lang_code):
            yield chunk

    return StreamingResponse(generate(), media_type="audio/wav")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="localhost", port=8003)
