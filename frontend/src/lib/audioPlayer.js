const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

const audioBlobUrlCache = new Map();
const inflightRequests = new Map();
let activeAudio = null;

async function fetchAudioBlobUrl(cleanText, slow = false) {
  const key = `${slow ? "slow" : "norm"}|${cleanText}`;

  if (audioBlobUrlCache.has(key)) {
    return audioBlobUrlCache.get(key);
  }

  if (inflightRequests.has(key)) {
    return inflightRequests.get(key);
  }

  const promise = (async () => {
    const res = await fetch(`${API_BASE}/tts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: cleanText, slow }),
    });
    if (!res.ok) {
      throw new Error("Audio synthesis failed.");
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    audioBlobUrlCache.set(key, url);
    return url;
  })().finally(() => {
    inflightRequests.delete(key);
  });

  inflightRequests.set(key, promise);
  return promise;
}

export async function playMalayalamAudio(spokenText, slow = false, onEnded = null) {
  const cleanText = (spokenText || "").trim();
  if (!cleanText) return;

  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }

  const url = await fetchAudioBlobUrl(cleanText, slow);
  const audio = new Audio(url);
  activeAudio = audio;

  audio.onended = () => {
    if (activeAudio === audio) activeAudio = null;
    onEnded?.();
  };
  audio.onerror = () => {
    if (activeAudio === audio) activeAudio = null;
    onEnded?.();
  };

  await audio.play();
}

export function prefetchMalayalamAudio(textList = []) {
  for (const raw of textList) {
    const clean = (raw || "").trim();
    if (!clean) continue;
    fetchAudioBlobUrl(clean, false).catch(() => {});
  }
}