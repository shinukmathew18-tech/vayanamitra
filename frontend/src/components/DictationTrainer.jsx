import { useEffect, useState } from "react";
import { playMalayalamAudio, prefetchMalayalamAudio } from "../lib/audioPlayer";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

const VOWEL_SIGN_KEYS = [
  { char: "്", label: "് (Join)" },
  { char: "ാ", label: "ാ" },
  { char: "ി", label: "ി" },
  { char: "ീ", label: "ീ" },
  { char: "ു", label: "ു" },
  { char: "ൂ", label: "ൂ" },
  { char: "ൃ", label: "ൃ" },
  { char: "െ", label: "െ" },
  { char: "േ", label: "േ" },
  { char: "ൈ", label: "ൈ" },
  { char: "ൊ", label: "ൊ" },
  { char: "ോ", label: "ോ" },
  { char: "ം", label: "ം" },
];

const CHILLU_KEYS = ["ൻ", "ർ", "ൽ", "ൾ", "ൺ"];

const CORE_CONSONANT_KEYS = [
  "ക", "ഗ", "ങ", "ച", "ജ", "ഞ", "ട", "ണ",
  "ത", "ദ", "ന", "പ", "ബ", "മ", "യ", "ര",
  "ല", "വ", "ശ", "ഷ", "സ", "ഹ", "ള", "ഴ", "റ",
];

const FALLBACK_DICTATION_WORDS = [
  { exercise_id: 3, level: "word", malayalam_text: "കമലം" },
  { exercise_id: 4, level: "word", malayalam_text: "മഴവില്ല്" },
  { exercise_id: 5, level: "word", malayalam_text: "വിദ്യാലയം" },
  { exercise_id: 6, level: "word", malayalam_text: "നമസ്കാരം" },
  { exercise_id: 7, level: "word", malayalam_text: "ചന്ദ്രക്കല" },
];

function SpeakerIcon({ className = "w-4 h-4" }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  );
}

export default function DictationTrainer({
  userId,
  onFlagDifficult,
  onProgressSaved,
}) {
  const [words, setWords] = useState(FALLBACK_DICTATION_WORDS);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [typedWord, setTypedWord] = useState("");
  const [result, setResult] = useState(null);
  const [showClue, setShowClue] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [speakingFeedback, setSpeakingFeedback] = useState(false);
  const [startTime, setStartTime] = useState(Date.now());

  useEffect(() => {
    fetch(`${API_BASE}/exercises?level=word`)
      .then((res) => res.json())
      .then((data) => {
        const list = (data.exercises || []).filter(
          (ex) => ex.malayalam_text && ex.malayalam_text.trim().split(/\s+/).length === 1
        );
        if (list.length > 0) {
          setWords(list);
          prefetchMalayalamAudio(list.map((w) => w.malayalam_text));
        }
      })
      .catch(() => {});
  }, []);

  const currentItem = words[currentIdx % words.length];
  const targetWord = (currentItem?.malayalam_text || "കമലം").normalize("NFC").trim();

  const speakWord = async (textToSpeak, slow = false, isFeedback = false) => {
    if (!textToSpeak) return;
    setAudioPlaying(true);
    setSpeakingFeedback(isFeedback);
    try {
      await playMalayalamAudio(textToSpeak, slow, () => {
        setAudioPlaying(false);
        setSpeakingFeedback(false);
      });
    } catch {
      setAudioPlaying(false);
      setSpeakingFeedback(false);
    }
  };

  // Automatically read the Malayalam feedback aloud whenever a new result appears
  useEffect(() => {
    if (result?.spokenMessage) {
      speakWord(result.spokenMessage, false, true);
    }
  }, [result]);

  const appendChar = (ch) => {
    if (result?.isCorrect) return;
    setTypedWord((prev) => (prev + ch).normalize("NFC"));
    setResult(null);
  };

  const handleBackspace = () => {
    if (result?.isCorrect) return;
    setTypedWord((prev) => Array.from(prev).slice(0, -1).join(""));
    setResult(null);
  };

  const handleClear = () => {
    setTypedWord("");
    setResult(null);
  };

  const handleCheckSpelling = async () => {
    const cleanInput = typedWord.normalize("NFC").trim();
    if (!cleanInput) return;

    const isCorrect = cleanInput === targetWord;
    const timeTakenSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));

    const displayMessage = isCorrect
      ? `മികച്ചത്! "${targetWord}" എന്ന വാക്ക് നിങ്ങൾ ശരിയായി എഴുതി.`
      : `നിങ്ങൾ എഴുതിയത് "${cleanInput}" എന്നാണ്, എന്നാൽ ശരിയായ വാക്ക് "${targetWord}" ആണ്. ചിഹ്നങ്ങളും കൂട്ടക്ഷരങ്ങളും (്) ശ്രദ്ധിച്ചു നോക്കൂ.`;

    const spokenMessage = isCorrect
      ? `മികച്ചത്! ${targetWord} എന്ന വാക്ക് നിങ്ങൾ ശരിയായി എഴുതി.`
      : `നിങ്ങൾ എഴുതിയത് ${cleanInput} എന്നാണ്, എന്നാൽ ശരിയായ വാക്ക് ${targetWord} ആണ്. ചിഹ്നങ്ങളും കൂട്ടക്ഷരങ്ങളും ശ്രദ്ധിച്ചു നോക്കൂ.`;

    setScore((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));

    setResult({
      id: Date.now(),
      isCorrect,
      submitted: cleanInput,
      expected: targetWord,
      displayMessage,
      spokenMessage,
    });

    if (isCorrect) {
      if (userId && currentItem?.exercise_id) {
        try {
          await fetch(`${API_BASE}/attempts`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              user_id: userId,
              exercise_id: currentItem.exercise_id,
              accuracy_score: showClue ? 85 : 100,
              time_taken_sec: timeTakenSec,
              status: "completed",
            }),
          });
          onProgressSaved?.();
        } catch {
          // Ignore network error if offline
        }
      }
    } else if (onFlagDifficult) {
      await onFlagDifficult(targetWord);
    }
  };

  const handleNextWord = () => {
    setCurrentIdx((prev) => (prev + 1) % words.length);
    setTypedWord("");
    setResult(null);
    setShowClue(false);
    setStartTime(Date.now());
  };

  const targetChars = new Set(Array.from(targetWord));

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-blue-950">
            Audio Dictation &amp; Guided Malayalam Keyboard
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Listen to the spoken Malayalam word and spell it using the on-screen letter and vowel-sign keys.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="bg-indigo-50 text-indigo-900 border border-indigo-200 px-3 py-1.5 rounded-full">
            Word {(currentIdx % words.length) + 1} of {words.length}
          </span>
          <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-full">
            Score: {score.correct}/{score.total}
          </span>
        </div>
      </section>

      {/* Audio Prompt & Input Display */}
      <section className="bg-[#FDF6E3] rounded-2xl shadow-sm border border-amber-200 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => speakWord(targetWord, false)}
              disabled={audioPlaying}
              className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold transition flex items-center gap-1.5"
            >
              <SpeakerIcon className="w-3.5 h-3.5" />
              <span>{audioPlaying && !speakingFeedback ? "Playing..." : "Hear Dictation Word"}</span>
            </button>
            <button
              type="button"
              onClick={() => speakWord(targetWord, true)}
              disabled={audioPlaying}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 text-xs font-semibold transition"
            >
              🐢 Slow Pronunciation
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowClue(!showClue)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
              showClue
                ? "bg-indigo-700 text-white border-indigo-700"
                : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
            }`}
          >
            {showClue ? "Letter Clue: ON" : "Highlight Needed Keys"}
          </button>
        </div>

        {/* Construction Display Box */}
        <div className="bg-white border-2 border-amber-300 rounded-3xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
          <div className="min-h-[56px] flex items-center justify-center sm:justify-start flex-1">
            {typedWord ? (
              <span className="text-4xl sm:text-5xl font-bold text-blue-950 tracking-wide">
                {typedWord}
              </span>
            ) : (
              <span className="text-sm text-slate-400">
                Tap the Malayalam keys below to spell the word...
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBackspace}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold"
            >
              ⌫ Backspace
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-bold"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Vowel Signs & Virama Keypad */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold uppercase text-slate-600 block">
            Vowel Signs (ചിഹ്നങ്ങൾ) &amp; Conjunct Joiner (്)
          </span>
          <div className="flex flex-wrap gap-2">
            {VOWEL_SIGN_KEYS.map((item) => {
              const highlighted = showClue && targetChars.has(item.char);
              return (
                <button
                  key={item.char}
                  type="button"
                  onClick={() => appendChar(item.char)}
                  className={`px-3.5 py-2 rounded-xl border-2 text-lg font-bold transition ${
                    highlighted
                      ? "bg-amber-200 border-amber-500 text-amber-950"
                      : "bg-white hover:bg-blue-50 border-slate-200 text-slate-900"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Chillu Letters Keypad */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold uppercase text-slate-600 block">
            Chillu Letters (ചില്ലക്ഷരങ്ങൾ)
          </span>
          <div className="flex flex-wrap gap-2">
            {CHILLU_KEYS.map((ch) => {
              const highlighted = showClue && targetChars.has(ch);
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => appendChar(ch)}
                  className={`px-4 py-2 rounded-xl border-2 text-2xl font-bold transition ${
                    highlighted
                      ? "bg-amber-200 border-amber-500 text-amber-950"
                      : "bg-white hover:bg-blue-50 border-slate-200 text-slate-900"
                  }`}
                >
                  {ch}
                </button>
              );
            })}
          </div>
        </div>

        {/* Consonants Keypad */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold uppercase text-slate-600 block">
            Base Consonants (വ്യഞ്ജനങ്ങൾ)
          </span>
          <div className="grid grid-cols-5 sm:grid-cols-9 gap-2">
            {CORE_CONSONANT_KEYS.map((ch) => {
              const highlighted = showClue && targetChars.has(ch);
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => appendChar(ch)}
                  className={`py-2.5 rounded-xl border-2 text-2xl font-bold transition ${
                    highlighted
                      ? "bg-amber-200 border-amber-500 text-amber-950"
                      : "bg-white hover:bg-blue-50 border-slate-200 text-slate-900"
                  }`}
                >
                  {ch}
                </button>
              );
            })}
          </div>
        </div>

        {/* Malayalam Evaluation Feedback (Speaks Automatically) */}
        {result && (
          <div
            className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
              result.isCorrect
                ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                : "bg-rose-50 border-rose-200 text-rose-950"
            }`}
          >
            <p className="text-base sm:text-lg font-semibold leading-relaxed">
              {result.displayMessage}
            </p>

            {speakingFeedback && (
              <span className="shrink-0 text-xs font-bold px-3 py-1 rounded-full bg-white/80 border border-current animate-pulse">
                🔊 വായിക്കുന്നു...
              </span>
            )}
          </div>
        )}

        {/* Submit & Next Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-amber-200/80">
          <button
            type="button"
            disabled={!typedWord.trim()}
            onClick={handleCheckSpelling}
            className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold transition"
          >
            Check Spelling
          </button>

          <button
            type="button"
            onClick={handleNextWord}
            className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold transition"
          >
            Next Dictation Word &rarr;
          </button>
        </div>
      </section>
    </div>
  );
}