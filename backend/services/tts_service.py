import io
import unicodedata
from gtts import gTTS


def synthesize_malayalam(text: str, slow: bool = False) -> io.BytesIO:
    normalized = unicodedata.normalize("NFC", text.strip())
    audio_buffer = io.BytesIO()
    tts = gTTS(text=normalized, lang="ml", slow=slow)
    tts.write_to_fp(audio_buffer)
    audio_buffer.seek(0)
    return audio_buffer