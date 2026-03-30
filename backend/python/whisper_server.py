"""
Whisper STT Service — FastAPI
Run: uvicorn whisper_server:app --host localhost --port 8001

Requirements:
  pip install fastapi uvicorn openai-whisper ffmpeg-python python-multipart

Note: Requires ffmpeg installed (apt install ffmpeg or brew install ffmpeg)
"""

from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
import tempfile
import os

app = FastAPI(title="Whisper STT Service")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# Lazy-load model to avoid startup delay
_model = None

def get_model():
    global _model
    if _model is None:
        import whisper
        model_size = os.environ.get("WHISPER_MODEL", "base")  # base/small/medium/large-v3
        print(f"Loading Whisper model: {model_size}")
        _model = whisper.load_model(model_size)
        print("Whisper model loaded.")
    return _model

@app.get("/health")
def health():
    return {"status": "ok", "service": "whisper-stt"}

@app.post("/transcribe")
async def transcribe(
    file: UploadFile = File(...),
    language: str = Form(default="auto")
):
    import ffmpeg

    with tempfile.NamedTemporaryFile(suffix=".audio", delete=False) as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = tmp.name

    converted_path = tmp_path + "_converted.wav"
    try:
        # FFmpeg: convert to 16kHz mono WAV (required by Whisper)
        (
            ffmpeg.input(tmp_path)
            .output(converted_path, ar=16000, ac=1, format="wav")
            .overwrite_output()
            .run(quiet=True)
        )

        model = get_model()
        result = model.transcribe(
            converted_path,
            language=None if language == "auto" else language,
            task="transcribe",
            fp16=False,
            word_timestamps=True,
        )

        return {
            "text": result["text"],
            "language": result["language"],
            "segments": result["segments"],
            "words": [w for seg in result["segments"] for w in seg.get("words", [])],
        }
    finally:
        if os.path.exists(tmp_path):
            os.unlink(tmp_path)
        if os.path.exists(converted_path):
            os.unlink(converted_path)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="localhost", port=8001)
