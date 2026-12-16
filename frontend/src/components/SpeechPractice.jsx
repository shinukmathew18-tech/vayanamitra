import { useEffect, useRef, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

function normalizeMalayalam(text) {
  return (text || "")
    .normalize("NFC")
    .replace(/[.,!?।"'()\-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export default function SpeechPractice({ userId, onFlagDifficult, onProgressSaved }) {
  const [exercises, setExercises] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [segmented, setSegmented] = useState(null);

  const [isListening, setIsListening] = useState(false);
  const [spokenTranscript, setSpokenTranscript] = useState("");
  const [evaluation, setEvaluation] = useState(null);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const recognitionRef = useRef(null);
  const audioRef = useRef(null);
  const startTimeRef = useRef(Date.now());

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
    }
  }, []);

  useEffect(() => {
    fetch(`${API_BASE}/exercises?level=all`)
      .then((res) => res.json())
      .then((data) => {
        const list = (data.exercises || []).filter((ex) => ex.level !== "letter");
        setExercises(list);
        if (list.length > 0) {
          segmentTarget(list[0].malayalam_text);
        }
      })
      .catch(() => setStatusMessage("Unable to connect to Flask server on port 5000."));
  }, []);

  const segmentTarget = async (text) => {
    if (!text) return;
    try {
      const res = await fetch(`${API_BASE}/segment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (res.ok) {
        setSegmented(await res.json());
      }
    } catch {
      // Ignore segmentation error
    }
  };

  const currentExercise = exercises[currentIdx];

  const playReferenceAudio = async (textToSpeak, slow = false) => {
    if (!textToSpeak) return;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setAudioPlaying(true);
    try {
      const res = await fetch(`${API_BASE}/tts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: textToSpeak, slow }),
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        URL.revokeObjectURL(url);
        setAudioPlaying(false);
      };
      await audio.play();
    } catch {
      setAudioPlaying(false);
    }
  };

  const evaluateSpokenText = async (transcript) => {
    if (!currentExercise || !segmented) return;
    const cleanTarget = normalizeMalayalam(currentExercise.malayalam_text);
    const cleanSpoken = normalizeMalayalam(transcript);

    const expectedSyllables = segmented.words.flatMap((w) =>
      w.syllables.map((s) => normalizeMalayalam(s.text))
    );

    const matchedFlags = expectedSyllables.map((syl) => {
      if (!syl) return true;
      return cleanSpoken.includes(syl);
    });

    const matchedCount = matchedFlags.filter(Boolean).length;
    const exactMatch = cleanSpoken === cleanTarget;
    const accuracy = exactMatch
      ? 100
      : Math.round((matchedCount / Math.max(expectedSyllables.length, 1)) * 100);

    const missedSyllables = expectedSyllables.filter(
      (syl, idx) => !matchedFlags[idx] && syl
    );

    setEvaluation({
      accuracy,
      exactMatch,
      expectedSyllables,
      matchedFlags,
      missedSyllables,
    });

    const timeTakenSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));

    if (userId && currentExercise.exercise_id) {
      try {
        await fetch(`${API_BASE}/attempts`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_id: userId,
            exercise_id: currentExercise.exercise_id,
            accuracy_score: accuracy,
            time_taken_sec: timeTakenSec,
            status: accuracy >= 70 ? "completed" : "needs_practice",
          }),
        });
        onProgressSaved?.();
      } catch {
        // Ignore network error
      }
    }

    if (missedSyllables.length > 0 && onFlagDifficult) {
      await onFlagDifficult(missedSyllables[0]);
    }
  };

  const startMicrophoneCheck = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return;
    }

    if (recognitionRef.current) {
      recognitionRef.current.abort();
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "ml-IN";
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    setSpokenTranscript("");
    setEvaluation(null);
    setStatusMessage("Listening... Speak the Malayalam text clearly into your microphone.");
    setIsListening(true);
    startTimeRef.current = Date.now();

    let finalText = "";

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalText += piece;
        } else {
          interim += piece;
        }
      }
      setSpokenTranscript(finalText || interim);
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error === "not-allowed") {
        setStatusMessage("Microphone access was blocked. Please allow microphone permission in your browser.");
      } else if (event.error === "no-speech") {
        setStatusMessage("No speech detected. Click Start Speaking and read the word aloud.");
      } else {
        setStatusMessage(`Speech recognition error (${event.error}). Try again or use Chrome/Edge.`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      const captured = (finalText || spokenTranscript).trim();
      if (captured) {
        setStatusMessage("Pronunciation check complete.");
        evaluateSpokenText(captured);
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopMicrophoneCheck = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
  };

  const handleSelectExercise = (idx) => {
    const nextIdx = (idx + exercises.length) % exercises.length;
    setCurrentIdx(nextIdx);
    setSpokenTranscript("");
    setEvaluation(null);
    setStatusMessage("");
    segmentTarget(exercises[nextIdx].malayalam_text);
  };

  if (!currentExercise) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        Loading speak-aloud practice exercises...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-blue-950">
            Speak-Aloud &amp; Pronunciation Check (Malayalam Voice Coach)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Listen to the target pronunciation, then read it aloud into your microphone for syllable-level feedback.
          </p>
        </div>

        <span className="text-xs font-semibold bg-indigo-50 text-indigo-900 border border-indigo-200 px-3 py-1.5 rounded-full">
          Item {currentIdx + 1} of {exercises.length} ({currentExercise.level})
        </span>
      </section>

      {!speechSupported && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-2xl text-xs font-medium">
          Your current browser does not expose the Malayalam Speech Recognition API (<code>ml-IN</code>). Use Google Chrome or Microsoft Edge on desktop/Android for live microphone scoring.
        </div>
      )}

      {/* Main Prompt & Microphone Card */}
      <section className="bg-[#FDF6E3] rounded-2xl shadow-sm border border-amber-200 p-8 flex flex-col items-center text-center space-y-6">
        <span className="text-xs font-bold uppercase tracking-wider text-amber-900 bg-amber-100 px-3 py-1 rounded-full">
          Read This Aloud
        </span>

        <div className="bg-white border-2 border-amber-300 rounded-3xl px-10 py-7 shadow-sm max-w-2xl">
          <p className="text-4xl sm:text-5xl font-bold text-blue-950 leading-relaxed">
            {currentExercise.malayalam_text}
          </p>
        </div>

        {/* Reference Audio & Mic Controls */}
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => playReferenceAudio(currentExercise.malayalam_text, false)}
            disabled={audioPlaying}
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-blue-50 text-blue-950 border border-blue-200 text-xs font-semibold transition"
          >
            {audioPlaying ? "Playing..." : "🔊 Hear Reference"}
          </button>

          <button
            type="button"
            onClick={() => playReferenceAudio(currentExercise.malayalam_text, true)}
            disabled={audioPlaying}
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 text-xs font-semibold transition"
          >
            🐢 Slow Reference
          </button>

          {!isListening ? (
            <button
              type="button"
              onClick={startMicrophoneCheck}
              className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition"
            >
              🎙️ Start Speaking
            </button>
          ) : (
            <button
              type="button"
              onClick={stopMicrophoneCheck}
              className="px-6 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold animate-pulse"
            >
              ⏹ Stop Listening...
            </button>
          )}
        </div>

        {statusMessage && (
          <p className="text-xs font-medium text-slate-600">{statusMessage}</p>
        )}

        {/* Captured Transcript Box */}
        {spokenTranscript && (
          <div className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 p-4 space-y-1">
            <span className="text-[11px] font-bold uppercase text-slate-400 block">
              Heard From Microphone
            </span>
            <p className="text-2xl font-bold text-slate-900">{spokenTranscript}</p>
          </div>
        )}

        {/* Syllable Match Evaluation Result */}
        {evaluation && (
          <div className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-left">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-500">
                Syllable Pronunciation Breakdown
              </span>
              <span
                className={`text-sm font-bold px-3 py-1 rounded-full ${
                  evaluation.accuracy >= 80
                    ? "bg-emerald-100 text-emerald-900"
                    : "bg-amber-100 text-amber-900"
                }`}
              >
                Accuracy: {evaluation.accuracy}%
              </span>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {evaluation.expectedSyllables.map((syl, idx) => {
                const ok = evaluation.matchedFlags[idx];
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => playReferenceAudio(syl, true)}
                    title="Click to hear slow syllable audio"
                    className={`px-3.5 py-1.5 rounded-xl border-2 text-2xl font-bold transition ${
                      ok
                        ? "bg-emerald-50 border-emerald-400 text-emerald-950"
                        : "bg-rose-50 border-rose-400 text-rose-950"
                    }`}
                  >
                    {syl} {ok ? "✓" : "!"}
                  </button>
                );
              })}
            </div>

            {evaluation.missedSyllables.length > 0 ? (
              <p className="text-xs text-rose-800 font-medium">
                Tap any red syllable above to hear it slowly. &ldquo;{evaluation.missedSyllables[0]}&rdquo; was flagged for your Revision Drill.
              </p>
            ) : (
              <p className="text-xs text-emerald-800 font-semibold">
                Excellent! Every syllable matched clearly.
              </p>
            )}
          </div>
        )}

        {/* Navigation */}
        <div className="w-full flex items-center justify-between pt-4 border-t border-amber-200/80">
          <button
            type="button"
            onClick={() => handleSelectExercise(currentIdx - 1)}
            className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            &larr; Previous Word
          </button>

          <button
            type="button"
            onClick={() => handleSelectExercise(currentIdx + 1)}
            className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold"
          >
            Next Word &rarr;
          </button>
        </div>
      </section>
    </div>
  );
}