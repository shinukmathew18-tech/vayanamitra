import asyncio
import hashlib
import io
import math
import os
import struct
import tempfile
import time
import unicodedata
import wave
import edge_tts
from gtts import gTTS

DEFAULT_VOICE = "ml-IN-SobhanaNeural"  # Options: "ml-IN-SobhanaNeural" (Female), "ml-IN-MidhunNeural" (Male)

# Fast in-memory cache + persistent OS temp folder cache
_MEMORY_CACHE: dict[str, bytes] = {}
_CACHE_DIR = os.path.join(tempfile.gettempdir(), "vayanamitra_tts_cache")
os.makedirs(_CACHE_DIR, exist_ok=True)

# Circuit-breaker: if edge-tts times out twice on a slow hotspot, bypass it for 5 minutes
_EDGE_TIMEOUT_STREAK = 0
_EDGE_BYPASS_UNTIL = 0.0

_COMBINING_MARKS = {
    "ാ", "ി", "ീ", "ു", "ൂ", "ൃ", "െ", "േ", "ൈ", "ൊ", "ോ", "ൌ", "ൗ", "ം", "ഃ", "്",
}

# Single-syllable cues so isolated retroflex letters articulate cleanly without extra words
_ISOLATED_LETTER_CUES = {
    "ഴ": "ഴാ",
    "റ": "റാ",
    "ണ": "ണാ",
    "ള": "ളാ",
}


def _prepare_pronounceable_text(raw_text: str) -> str:
    """Normalize Malayalam text so isolated letters and conjuncts articulate crisply."""
    clean = unicodedata.normalize("NFC", raw_text.strip())
    if not clean:
        return ""

    if clean in _ISOLATED_LETTER_CUES:
        return _ISOLATED_LETTER_CUES[clean]

    if clean[0] in _COMBINING_MARKS:
        clean = "ക" + clean

    if clean.endswith("്"):
        clean = clean + "\u200c"

    return clean


def _make_cache_key(spoken_text: str, voice: str, slow: bool, volume: str) -> str:
    raw_key = f"v4|{voice}|{slow}|{volume}|{spoken_text}".encode("utf-8")
    return hashlib.sha256(raw_key).hexdigest()


def _generate_soft_chime_wav() -> bytes:
    """Gentle 0.2s fallback chime if both cloud TTS providers are unreachable."""
    sample_rate = 22050
    duration = 0.2
    n_samples = int(sample_rate * duration)
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        frames = bytearray()
        for i in range(n_samples):
            t = i / sample_rate
            envelope = max(0.0, 1.0 - (t / duration))
            sample = int(8000 * envelope * math.sin(2 * math.pi * 523.25 * t))
            frames.extend(struct.pack("<h", sample))
        wf.writeframes(bytes(frames))
    return buf.getvalue()


async def _generate_edge_bytes(
    spoken_text: str,
    voice: str,
    slow: bool,
    volume: str,
) -> bytes:
    if slow:
        rate = "-15%" if len(spoken_text) <= 4 else "-35%"
    else:
        rate = "+0%"

    communicate = edge_tts.Communicate(
        text=spoken_text,
        voice=voice,
        rate=rate,
        volume=volume,
    )
    audio_buffer = io.BytesIO()

    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            audio_buffer.write(chunk["data"])

    return audio_buffer.getvalue()


def synthesize_malayalam(
    text: str,
    slow: bool = False,
    voice: str = DEFAULT_VOICE,
    volume: str = "+100%",
) -> io.BytesIO:
    global _EDGE_TIMEOUT_STREAK, _EDGE_BYPASS_UNTIL

    spoken_text = _prepare_pronounceable_text(text)
    if not spoken_text:
        raise ValueError("Cannot synthesize empty text.")

    cache_key = _make_cache_key(spoken_text, voice, slow, volume)

    # 1. Instant RAM hit (< 1 ms)
    if cache_key in _MEMORY_CACHE:
        return io.BytesIO(_MEMORY_CACHE[cache_key])

    # 2. Fast local disk cache hit (~2 ms)
    disk_path = os.path.join(_CACHE_DIR, f"{cache_key}.mp3")
    if os.path.exists(disk_path):
        with open(disk_path, "rb") as f:
            audio_bytes = f.read()
        if audio_bytes:
            _MEMORY_CACHE[cache_key] = audio_bytes
            return io.BytesIO(audio_bytes)

    # 3. Primary: edge-tts with fast 3.0s timeout + circuit-breaker
    audio_bytes = b""
    now = time.time()
    if now >= _EDGE_BYPASS_UNTIL:
        try:
            audio_bytes = asyncio.run(
                asyncio.wait_for(
                    _generate_edge_bytes(spoken_text, voice=voice, slow=slow, volume=volume),
                    timeout=3.0,
                )
            )
            if audio_bytes:
                _EDGE_TIMEOUT_STREAK = 0
        except Exception as exc:
            _EDGE_TIMEOUT_STREAK += 1
            if _EDGE_TIMEOUT_STREAK >= 2:
                _EDGE_BYPASS_UNTIL = time.time() + 300
                print("[Info] edge-tts slow on current network; switching to fast gTTS mode for 5 mins.")
            else:
                print(f"[Warning] edge-tts fast-timeout ({repr(exc)}); using gTTS.")

    # 4. Fast gTTS synthesis
    if not audio_bytes:
        try:
            fallback_buffer = io.BytesIO()
            tts = gTTS(text=spoken_text, lang="ml", slow=slow)
            tts.write_to_fp(fallback_buffer)
            audio_bytes = fallback_buffer.getvalue()
        except Exception as gtts_exc:
            print(f"[Warning] gTTS failed ({repr(gtts_exc)}); returning offline chime.")
            return io.BytesIO(_generate_soft_chime_wav())

    # Cache in RAM and on disk for instant future playback
    _MEMORY_CACHE[cache_key] = audio_bytes
    try:
        with open(disk_path, "wb") as f:
            f.write(audio_bytes)
    except OSError:
        pass

    return io.BytesIO(audio_bytes)


def prewarm_texts(texts: list[str]) -> None:
    return None