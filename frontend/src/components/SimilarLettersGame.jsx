import { useState } from "react";
import { playMalayalamAudio } from "../lib/audioPlayer";

const CONFUSING_PAIRS = [
  {
    id: "na-tha",
    letters: ["ന", "ത"],
    exampleWords: { ന: "നദി", ത: "തവള" },
    tip: "‘ന’യ്ക്ക് മുകളിൽ ഇടത്തോട്ട് ഒരു വളവ് മാത്രം. ‘ത’യ്ക്ക് താഴെ രണ്ട് വളവുകളുണ്ട്.",
  },
  {
    id: "pa-va",
    letters: ["പ", "വ"],
    exampleWords: { പ: "പശു", വ: "വണ്ട" },
    tip: "‘പ’ വലത്തോട്ട് തുറന്ന ചതുരം പോലെ. ‘വ’യുടെ താഴെ ഒരു വട്ടം പോലെയുണ്ട്.",
  },
  {
    id: "ra-rra",
    letters: ["ര", "റ"],
    exampleWords: { ര: "രവി", റ: "റൊട്ടി" },
    tip: "‘ര’യ്ക്ക് നീണ്ട നേർവര താഴെയുണ്ട്. ‘റ’ ചെറുതായി വളഞ്ഞ് നിൽക്കും.",
  },
  {
    id: "la-lla",
    letters: ["ല", "ള"],
    exampleWords: { ല: "ലതാ", ള: "കളി" },
    tip: "‘ല’ ഇടതുഭാഗത്ത് നിന്ന് തുടങ്ങുന്നു. ‘ള’യ്ക്ക് വലതുവശത്ത് വലിയ വളവുണ്ട്.",
  },
  {
    id: "nna-na",
    letters: ["ണ", "ന"],
    exampleWords: { ണ: "പണം", ന: "നല്ല" },
    tip: "‘ണ’യ്ക്ക് മൂന്ന് വളവുകൾ ഉണ്ട് (നാക്കു മുകളിലേക്ക് വളയ്ക്കണം). ‘ന’ ലളിതമാണ്.",
  },
  {
    id: "ta-da",
    letters: ["ട", "ഡ"],
    exampleWords: { ട: "ടാപ്പി", ഡ: "ഡപ്പി" },
    tip: "‘ട’യുടെ ആകൃതി ചെറിയ വളഞ്ഞ വടിയാണ്. ‘ഡ’യ്ക്ക് മുകളിലും താഴെയും വലിയ വളവുകളുണ്ട്.",
  },
  {
    id: "cha-va",
    letters: ["ച", "വ"],
    exampleWords: { ച: "ചക്ക", വ: "വഴി" },
    tip: "‘ച’യ്ക്ക് ഉള്ളിൽ ചെറിയ വാലും മുകളിൽ തുറന്ന ഭാഗവുമുണ്ട്. ‘വ’ അടഞ്ഞ വട്ടം പോലെ.",
  },
];

export default function SimilarLettersGame({
  onFlagDifficult,
  fontFamily = "Manjari",
  paperTheme = { bg: "#FDF6E3" },
}) {
  const [pairIdx, setPairIdx] = useState(0);
  const [mode, setMode] = useState("compare"); // "compare" | "listen_pick"
  const [targetLetter, setTargetLetter] = useState(CONFUSING_PAIRS[0].letters[0]);
  const [feedback, setFeedback] = useState(null); // { type: "ok" | "retry", text }
  const [stars, setStars] = useState(0);
  const [wrongLetter, setWrongLetter] = useState(null);
  const [activeLetter, setActiveLetter] = useState(null);

  const currentPair = CONFUSING_PAIRS[pairIdx];

  const speak = async (text, slow = true, highlight = null) => {
    if (highlight) setActiveLetter(highlight);
    try {
      await playMalayalamAudio(text, slow, () => setActiveLetter(null));
    } catch {
      setActiveLetter(null);
    }
  };

  const selectPair = (idx) => {
    setPairIdx(idx);
    setTargetLetter(CONFUSING_PAIRS[idx].letters[0]);
    setFeedback(null);
    setWrongLetter(null);
  };

  const startListenQuiz = () => {
    const randomLetter =
      currentPair.letters[Math.floor(Math.random() * currentPair.letters.length)];
    setTargetLetter(randomLetter);
    setMode("listen_pick");
    setFeedback(null);
    setWrongLetter(null);
    speak(randomLetter, true);
  };

  const handlePick = (chosen) => {
    if (chosen === targetLetter) {
      setStars((s) => s + 1);
      setFeedback({
        type: "ok",
        text: `മിടുക്കൻ! അത് '${targetLetter}' ആണ്! (${currentPair.exampleWords[targetLetter]}) ⭐`,
      });
      speak(currentPair.exampleWords[targetLetter], true, chosen);
    } else {
      setWrongLetter(chosen);
      setFeedback({
        type: "retry",
        text: `അത് '${chosen}' ആണ്. ഒന്നുകൂടി ശബ്ദം ശ്രദ്ധിച്ചു കേൾക്കൂ!`,
      });
      setTimeout(() => setWrongLetter(null), 500);
      speak(targetLetter, true);
    }
  };

  return (
    <div
      style={{ backgroundColor: paperTheme.bg, fontFamily }}
      className="rounded-3xl border-2 border-slate-200 p-6 space-y-6 shadow-sm"
    >
      <style>{`
        @keyframes vmShakeSoft {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-6px); }
          75% { transform: translateX(6px); }
        }
        .vm-shake-soft { animation: vmShakeSoft 0.35s ease-in-out; }
      `}</style>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-blue-950">
            സാമ്യമുള്ള അക്ഷരങ്ങൾ (Similar Letter Pairs)
          </h2>
          <p className="text-xs font-semibold text-slate-600 mt-0.5">
            ഒരേ പോലെ തോന്നുന്ന അക്ഷരങ്ങൾ കണ്ടും കേട്ടും വേർതിരിച്ചു പഠിക്കാം — സമയപരിധിയില്ല, സമ്മർദ്ദമില്ല.
          </p>
        </div>
        <span className="px-3.5 py-1.5 rounded-full bg-amber-100 border border-amber-300 text-amber-950 text-xs font-black">
          ⭐ {stars} Stars
        </span>
      </div>

      {/* Pair Selector Pills */}
      <div className="flex flex-wrap gap-2">
        {CONFUSING_PAIRS.map((pair, idx) => (
          <button
            key={pair.id}
            type="button"
            onClick={() => selectPair(idx)}
            className={`px-3.5 py-2 rounded-2xl text-sm font-black border-2 transition ${
              idx === pairIdx
                ? "bg-blue-900 text-white border-blue-900 shadow-sm"
                : "bg-white text-slate-800 border-slate-200 hover:border-blue-400"
            }`}
          >
            {pair.letters[0]} / {pair.letters[1]}
          </button>
        ))}
      </div>

      {/* Mode Switch */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setMode("compare");
            setFeedback(null);
          }}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition ${
            mode === "compare"
              ? "bg-indigo-700 text-white"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          1. Compare Side-by-Side
        </button>
        <button
          type="button"
          onClick={startListenQuiz}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold transition ${
            mode === "listen_pick"
              ? "bg-emerald-700 text-white"
              : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          2. Listen &amp; Find the Letter
        </button>
      </div>

      {/* Visual Difference Tip */}
      <div className="p-4 rounded-2xl bg-amber-50/90 border border-amber-200 text-sm font-bold text-amber-950">
        💡 ശ്രദ്ധിക്കൂ: {currentPair.tip}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-2xl text-sm font-extrabold text-center ${
            feedback.type === "ok"
              ? "bg-emerald-100 border border-emerald-300 text-emerald-950"
              : "bg-rose-50 border border-rose-200 text-rose-900"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* MODE 1: SIDE-BY-SIDE COMPARE */}
      {mode === "compare" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {currentPair.letters.map((letter, i) => {
            const colorClass =
              i === 0
                ? "bg-sky-50 border-sky-300 text-sky-950"
                : "bg-pink-50 border-pink-300 text-pink-950";
            const word = currentPair.exampleWords[letter];
            return (
              <div
                key={letter}
                className={`rounded-3xl border-2 p-6 flex flex-col items-center gap-4 ${colorClass} ${
                  activeLetter === letter ? "ring-4 ring-blue-300" : ""
                }`}
              >
                <button
                  type="button"
                  onClick={() => speak(letter, true, letter)}
                  className="text-7xl font-black leading-none hover:scale-110 transition-transform cursor-pointer"
                  title="Tap to hear slowly"
                >
                  {letter}
                </button>

                <div className="text-center space-y-1">
                  <p className="text-xs font-bold uppercase opacity-70">Example Word</p>
                  <button
                    type="button"
                    onClick={() => speak(word, true, letter)}
                    className="px-4 py-1.5 rounded-xl bg-white/90 border border-slate-200 text-lg font-extrabold hover:bg-white cursor-pointer"
                  >
                    {word} 🔊
                  </button>
                </div>

                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => speak(letter, true, letter)}
                    className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-800 hover:bg-slate-100"
                  >
                    🐢 Slow Sound
                  </button>
                  {onFlagDifficult && (
                    <button
                      type="button"
                      onClick={() => onFlagDifficult(letter)}
                      className="px-3.5 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800 hover:bg-rose-100"
                    >
                      + Flag Hard
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODE 2: LISTEN & PICK */}
      {mode === "listen_pick" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => speak(targetLetter, true)}
              className="px-6 py-3 rounded-2xl bg-blue-900 hover:bg-blue-950 text-white text-sm font-black shadow-sm"
            >
              🔊 Play Sound Again (Slow)
            </button>
            <button
              type="button"
              onClick={startListenQuiz}
              className="px-5 py-3 rounded-2xl bg-white border border-slate-300 text-slate-800 text-sm font-bold hover:bg-slate-100"
            >
              Next Sound &rarr;
            </button>
          </div>

          <div className="grid grid-cols-2 gap-5 max-w-lg mx-auto">
            {currentPair.letters.map((letter) => (
              <button
                key={letter}
                type="button"
                onClick={() => handlePick(letter)}
                className={`py-10 rounded-3xl border-2 text-7xl font-black bg-white text-slate-900 shadow-xs transition hover:scale-105 cursor-pointer ${
                  wrongLetter === letter
                    ? "border-rose-500 bg-rose-50 vm-shake-soft"
                    : "border-slate-300 hover:border-emerald-500"
                }`}
              >
                {letter}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Next Pair Button */}
      <div className="flex justify-between pt-3 border-t border-slate-200/80">
        <button
          type="button"
          onClick={() => selectPair((pairIdx - 1 + CONFUSING_PAIRS.length) % CONFUSING_PAIRS.length)}
          className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100"
        >
          &larr; Previous Pair
        </button>
        <button
          type="button"
          onClick={() => selectPair((pairIdx + 1) % CONFUSING_PAIRS.length)}
          className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold"
        >
          Next Pair &rarr;
        </button>
      </div>
    </div>
  );
}