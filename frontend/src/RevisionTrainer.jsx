import { useRef, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

const CONJUNCT_EXAMPLES = {
  "ദ്യാ": ["വിദ്യാലയം", "വിദ്യാർത്ഥി"],
  "സ്കാ": ["നമസ്കാരം", "പുരസ്കാരം"],
  "ന്ദ്ര": ["ചന്ദ്രക്കല", "ചന്ദ്രൻ"],
  "ല്ല്": ["മഴവില്ല്", "നെല്ല്"],
  "ക്ഷ": ["അക്ഷരം", "പക്ഷി"],
  "ജ്ഞ": ["വിജ്ഞാനം", "അജ്ഞാതം"],
  "ന്ത": ["സ്വന്തം", "സന്തോഷം"],
  "മ്പ": ["അമ്പലം", "ചെമ്പകം"],
};

const STARTER_DRILL_UNITS = [
  { grapheme: "ദ്യാ", error_count: 3 },
  { grapheme: "സ്കാ", error_count: 2 },
  { grapheme: "ന്ദ്ര", error_count: 2 },
  { grapheme: "ല്ല്", error_count: 1 },
];

export default function RevisionTrainer({
  difficultUnits,
  onMarkMastered,
  onPracticeInReader,
}) {
  const activeDeck =
    difficultUnits && difficultUnits.length > 0 ? difficultUnits : STARTER_DRILL_UNITS;
  const isStarterDeck = !difficultUnits || difficultUnits.length === 0;

  const [cardIndex, setCardIndex] = useState(0);
  const [showExamples, setShowExamples] = useState(true);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [masteredSessionCount, setMasteredSessionCount] = useState(0);
  const audioRef = useRef(null);

  const safeIndex = cardIndex % activeDeck.length;
  const currentCard = activeDeck[safeIndex];
  const exampleWords = CONJUNCT_EXAMPLES[currentCard.grapheme] || [];

  const speakMalayalam = async (textToSpeak, slow = false) => {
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

  const handleMastered = async () => {
    setMasteredSessionCount((c) => c + 1);
    if (!isStarterDeck && onMarkMastered) {
      await onMarkMastered(currentCard.grapheme);
    }
    setCardIndex((prev) => prev + 1);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-blue-950">
            Targeted Difficult-Grapheme Revision Trainer
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isStarterDeck
              ? "Practicing common Malayalam conjuncts (flag syllables in Reading Practice to personalize this deck)."
              : "Focused audio and visual repetition generated from your flagged difficult syllables."}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="bg-rose-50 text-rose-800 border border-rose-200 px-3 py-1.5 rounded-full">
            Card {safeIndex + 1} of {activeDeck.length}
          </span>
          <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-full">
            Mastered Today: {masteredSessionCount}
          </span>
        </div>
      </section>

      {/* Main Flashcard */}
      <section className="bg-amber-50/60 rounded-2xl shadow-sm border border-amber-200 p-8 flex flex-col items-center text-center space-y-6">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-900 bg-amber-100 px-3 py-1 rounded-full">
            Focus Grapheme / Conjunct
          </span>
          <span className="text-xs font-semibold text-rose-700 bg-white border border-rose-200 px-2.5 py-1 rounded-full">
            Flagged {currentCard.error_count}×
          </span>
        </div>

        <div className="bg-white border-2 border-amber-300 rounded-3xl px-12 py-8 shadow-sm">
          <span className="text-6xl sm:text-7xl font-bold text-blue-950 leading-tight block">
            {currentCard.grapheme}
          </span>
        </div>

        {/* Audio Pronunciation Buttons */}
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => speakMalayalam(currentCard.grapheme, false)}
            disabled={audioPlaying}
            className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold transition"
          >
            {audioPlaying ? "Playing..." : "🔊 Normal Sound"}
          </button>
          <button
            type="button"
            onClick={() => speakMalayalam(currentCard.grapheme, true)}
            disabled={audioPlaying}
            className="px-5 py-2.5 rounded-xl bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 text-xs font-semibold transition"
          >
            🐢 Slow Sound
          </button>
          <button
            type="button"
            onClick={() => setShowExamples(!showExamples)}
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold transition"
          >
            {showExamples ? "Hide Word Examples" : "Show Word Examples"}
          </button>
        </div>

        {/* Example Words Section */}
        {showExamples && exampleWords.length > 0 && (
          <div className="w-full max-w-md bg-white/90 rounded-2xl border border-amber-200 p-4 space-y-2.5">
            <span className="text-[11px] font-bold uppercase text-slate-500 block">
              Practice Inside Full Words
            </span>
            <div className="flex flex-wrap justify-center gap-2.5">
              {exampleWords.map((word) => (
                <div
                  key={word}
                  className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-xl"
                >
                  <button
                    type="button"
                    onClick={() => speakMalayalam(word, true)}
                    className="text-lg font-bold text-slate-900 hover:text-blue-800"
                    title="Click to hear full word"
                  >
                    🔊 {word}
                  </button>
                  {onPracticeInReader && (
                    <button
                      type="button"
                      onClick={() => onPracticeInReader(word)}
                      className="text-[11px] font-semibold text-indigo-700 hover:underline pl-1 border-l border-slate-300"
                    >
                      Split &rarr;
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Navigation & Mastery Controls */}
        <div className="w-full flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-amber-200/80">
          <button
            type="button"
            onClick={() => setCardIndex((prev) => (prev - 1 + activeDeck.length) % activeDeck.length)}
            className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            &larr; Previous Card
          </button>

          <button
            type="button"
            onClick={handleMastered}
            className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition"
          >
            ✓ I Can Read This Fluently (Mark Mastered)
          </button>

          <button
            type="button"
            onClick={() => setCardIndex((prev) => (prev + 1) % activeDeck.length)}
            className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Next Card &rarr;
          </button>
        </div>
      </section>

      {/* Full Queue Overview */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-3">
        <h3 className="text-xs font-bold uppercase text-slate-500">
          All Units in Current Revision Queue
        </h3>
        <div className="flex flex-wrap gap-2">
          {activeDeck.map((item, idx) => (
            <button
              key={item.grapheme}
              type="button"
              onClick={() => setCardIndex(idx)}
              className={`px-3.5 py-1.5 rounded-xl border text-base font-bold transition ${
                idx === safeIndex
                  ? "bg-blue-900 text-white border-blue-900"
                  : "bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100"
              }`}
            >
              {item.grapheme}{" "}
              <span className="text-xs font-normal opacity-80">({item.error_count}×)</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}