const axios = require("axios");

const TTS_LOCAL_URL = process.env.TTS_SERVICE_URL || "http://localhost:8003";

async function synthesize(text, language, speakerWav = null) {
  // Try local XTTS service
  try {
    const res = await axios.post(`${TTS_LOCAL_URL}/synthesize`, { text, language, speaker_wav: speakerWav }, {
      responseType: "arraybuffer",
      timeout: 30000,
    });
    return { audio: Buffer.from(res.data), source: "xtts" };
  } catch {
    console.warn("TTS service unavailable. Using browser TTS fallback.");
    return { audio: null, source: "browser-fallback", text, language };
  }
}

module.exports = { synthesize };
