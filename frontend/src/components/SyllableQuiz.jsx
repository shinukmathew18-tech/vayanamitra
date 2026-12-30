import { useEffect, useState } from "react";
import { playMalayalamAudio } from "../lib/audioPlayer";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

const FALLBACK_WORDS = [
  { exercise_id: null, malayalam_text: "വിദ്യാലയം", level: "word" },
  { exercise_id: null, malayalam_text: "പുസ്തകം", level: "word" },
  { exercise_id: null, malayalam_text: "മഴവില്ല്", level: "word" },
  { exercise_id: null, malayalam_text: "പൂമ്പാറ്റ", level: "word" },
  { exercise_id: null, malayalam_text: "സന്തോഷം", level: "word" },
  { exercise_id: null, malayalam_text: "നക്ഷത്രം", level: "word" },
  { exercise_id: null, malayalam_text: "കേരളം", level: "word" },
  { exercise_id: null, malayalam_text: "വിദ്യാർത്ഥി", level: "word" },
];

const VOWEL_SIGNS = new Set([
  "\u0d3e", "\u0d3f", "\u0d40", "\u0d41", "\u0d42", "\u0d43",
  "\u0d46", "\u0d47", "\u0d48", "\u0d4a", "\u0d4b", "\u0d4c",
  "\u0d4d", "\u0d57", "\u0d02", "\u0d03",
]);

function localSplitSyllables(word) {
  const result = [];
  let i = 0;
  while (i < word.length) {
    let cluster = word[i];
    i += 1;
    while (i < word.length) {
      const nxt = word[i];
      if (VOWEL_SIGNS.has(nxt) || nxt === "\u200d" || nxt === "\u200c") {
        cluster += nxt;
        i += 1;
        if (nxt === "\u0d4d" && i < word.length && !VOWEL_SIGNS.has(word[i])) {
          cluster += word[i];
          i += 1;
        }
      } else {
        break;
      }
    }
    result.push(cluster);
  }
  return result;
}

function shuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function SyllableQuiz({ userId, onProgressSaved }) {
  const [words, setWords] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [syllables, setSyllables] = useState([]);
  const [shuffledPool, setShuffledPool] = useState([]);
  const [picked, setPicked] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null); // { type: "ok" | "wrong", text }
  const [score, setScore] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [questionStart, setQuestionStart] = useState(Date.now());

  const loadDrillWords = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/exercises?level=word`);
      if (!res.ok) throw new Error("Server error");
      const data = await res.json();
      const fetched = (data.exercises || []).filter(
        (ex) => ex.malayalam_text && ex.malayalam_text.trim().length > 1
      );
      setWords(fetched.length > 0 ? fetched : FALLBACK_WORDS);
    } catch {
      // ബാക്കെൻഡ് താൽക്കാലികമായി കിട്ടാതെ വന്നാൽ ലോഡിംഗിൽ കുടുങ്ങാതിരിക്കാൻ fallback വാക്കുകൾ ഉപയോഗിക്കുന്നു
      setWords(FALLBACK_WORDS);
      setError("സെർവറിൽ നിന്ന് വാക്കുകൾ ലോഡ് ചെയ്യാൻ കഴിഞ്ഞില്ല; ഡിഫോൾട്ട് വാക്കുകൾ ഉപയോഗിക്കുന്നു.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDrillWords();
  }, []);

  const currentWord = words[currentIdx] || null;

  useEffect(() => {
    let cancelled = false;

    const prepareQuestion = async () => {
      if (!currentWord?.malayalam_text) return;

      const text = currentWord.malayalam_text.trim();
      let sylList = [];

      try {
        const res = await fetch(`${API_BASE}/segment`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
        if (res.ok) {
          const data = await res.json();
          sylList = (data.words || []).flatMap((w) =>
            (w.syllables || []).map((s) => s.text)
          );
        }
      } catch {
        // Fallback below
      }

      if (sylList.length === 0) {
        sylList = localSplitSyllables(text);
      }

      if (!cancelled) {
        const items = sylList.map((t, i) => ({ id: `${i}-${t}`, text: t }));
        let mixed = shuffle(items);
        if (mixed.length > 1 && mixed.every((m, idx) => m.text === items[idx].text)) {
          mixed = [...mixed.slice(1), mixed[0]];
        }
        setSyllables(items);
        setShuffledPool(mixed);
        setPicked([]);
        setFeedback(null);
        setQuestionStart(Date.now());
      }
    };

    prepareQuestion();
    return () => {
      cancelled = true;
    };
  }, [currentWord]);

  const speak = async (text, slow = true) => {
    if (!text?.trim()) return;
    try {
      await playMalayalamAudio(text, slow);
    } catch {
      // Ignore audio errors
    }
  };

  const handlePick = (item) => {
    if (feedback) return;
    setPicked((prev) => [...prev, item]);
    setShuffledPool((prev) => prev.filter((p) => p.id !== item.id));
    speak(item.text, true);
  };

  const handleUnpick = (item) => {
    if (feedback) return;
    setPicked((prev) => prev.filter((p) => p.id !== item.id));
    setShuffledPool((prev) => [...prev, item]);
  };

  const saveAttempt = async (isCorrect) => {
    if (!userId || !currentWord?.exercise_id) return;
    try {
      await fetch(`${API_BASE}/attempts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId,
          exercise_id: currentWord.exercise_id,
          accuracy_score: isCorrect ? 100 : 0,
          time_taken_sec: Math.max(1, Math.round((Date.now() - questionStart) / 1000)),
          status: isCorrect ? "completed" : "retry",
        }),
      });
      if (onProgressSaved) onProgressSaved();
    } catch {
      // Non-blocking save
    }
  };

  const handleCheck = async () => {
    if (!currentWord || picked.length !== syllables.length || feedback) return;

    const isMatch = picked.every((p, idx) => p.text === syllables[idx].text);
    setAnsweredCount((c) => c + 1);
    if (isMatch) {
      setScore((s) => s + 1);
      setFeedback({
        type: "ok",
        text: `മിടുക്കൻ! ശരിയായ വാക്ക്: “${currentWord.malayalam_text}”`,
      });
      speak(currentWord.malayalam_text, false);
    } else {
      setFeedback({
        type: "wrong",
        text: `ശരിയായ വാക്ക്: “${currentWord.malayalam_text}”`,
      });
      speak(currentWord.malayalam_text, true);
    }
    await saveAttempt(isMatch);
  };

  const handleNext = () => {
    if (words.length === 0) return;
    setCurrentIdx((idx) => (idx + 1) % words.length);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center text-sm font-bold text-slate-600">
        Loading interactive syllable drill...
      </div>
    );
  }

  if (!currentWord) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
        <p className="text-sm font-bold text-slate-700">വാക്കുകൾ കണ്ടെത്താനായില്ല.</p>
        <button
          type="button"
          onClick={loadDrillWords}
          className="px-4 py-2 rounded-xl bg-blue-900 text-white text-xs font-bold"
        >
          വീണ്ടും ശ്രമിക്കുക
        </button>
      </div>
    );
  }

  return (
    <section className="bg-[#FDF6E3] rounded-3xl border-2 border-slate-200 p-6 space-y-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-blue-950">
            അക്ഷരങ്ങൾ ചേർത്തു വായിക്കാം (Syllable Game)
          </h2>
          <p className="text-xs font-semibold text-slate-600">
            വാക്ക് കേട്ട്, അക്ഷരക്കൂട്ടങ്ങൾ ശരിയായ ക്രമത്തിൽ തൊട്ടു ചേർക്കുക.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-black">
          <span className="px-3 py-1 rounded-full bg-amber-100 border border-amber-300 text-amber-950">
            ⭐ {score} / {answeredCount}
          </span>
          <button
            type="button"
            onClick={() => speak(currentWord.malayalam_text, true)}
            className="px-3.5 py-1.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white"
          >
            🔊 കേൾക്കാം
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
          ⚠️ {error}
        </div>
      )}

      <div
        className={`min-h-[92px] p-4 rounded-2xl border-2 border-dashed flex flex-wrap items-center justify-center gap-3 transition ${
          feedback?.type === "ok"
            ? "bg-emerald-50 border-emerald-500"
            : feedback?.type === "wrong"
            ? "bg-rose-50 border-rose-400"
            : "bg-white/95 border-slate-300"
        }`}
      >
        {picked.length === 0 ? (
          <span className="text-sm font-semibold text-slate-400">
            താഴെയുള്ള അക്ഷരങ്ങളിൽ തൊട്ട് ഇവിടെ വാക്ക് ഉണ്ടാക്കൂ...
          </span>
        ) : (
          picked.map((item) => (
            <button
              key={`picked-${item.id}`}
              type="button"
              disabled={Boolean(feedback)}
              onClick={() => handleUnpick(item)}
              className="px-5 py-2.5 rounded-2xl bg-blue-900 text-white text-3xl font-bold hover:bg-rose-700 transition disabled:opacity-90"
            >
              {item.text}
            </button>
          ))
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 py-2">
        {shuffledPool.map((item) => (
          <button
            key={`pool-${item.id}`}
            type="button"
            disabled={Boolean(feedback)}
            onClick={() => handlePick(item)}
            className="px-5 py-3 rounded-2xl bg-white border-2 border-indigo-200 text-indigo-950 text-3xl font-bold hover:scale-105 hover:border-indigo-500 transition disabled:opacity-50"
          >
            {item.text}
          </button>
        ))}
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-2xl text-center text-sm font-black border ${
            feedback.type === "ok"
              ? "bg-emerald-100 border-emerald-300 text-emerald-950"
              : "bg-rose-100 border-rose-300 text-rose-950"
          }`}
        >
          {feedback.type === "ok" ? "✅ " : "❌ "}
          {feedback.text}
        </div>
      )}

      <div className="flex justify-between items-center pt-3 border-t border-slate-200/80">
        <span className="text-xs font-bold text-slate-500">
          വാക്ക് {currentIdx + 1} / {words.length}
        </span>

        {!feedback ? (
          <button
            type="button"
            disabled={picked.length !== syllables.length}
            onClick={handleCheck}
            className="px-6 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 disabled:opacity-40 text-white text-sm font-black"
          >
            പരിശോധിക്കാം ✓
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNext}
            className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-black"
          >
            അടുത്ത വാക്ക് →
          </button>
        )}
      </div>
    </section>
  );
}