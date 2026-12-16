import { useEffect, useRef, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

const SENTENCE_EXERCISES = [
  {
    id: "sb-1",
    exerciseId: 8,
    sentence: "കുട്ടികൾ പുസ്തകം വായിക്കുന്നു.",
    words: ["കുട്ടികൾ", "പുസ്തകം", "വായിക്കുന്നു."],
    hint: "Subject (കുട്ടികൾ) → Object (പുസ്തകം) → Action (വായിക്കുന്നു.)",
  },
  {
    id: "sb-2",
    exerciseId: 4,
    sentence: "ആകാശത്ത് മനോഹരമായ മഴവില്ല് തെളിഞ്ഞു.",
    words: ["ആകാശത്ത്", "മനോഹരമായ", "മഴവില്ല്", "തെളിഞ്ഞു."],
    hint: "Where (ആകാശത്ത്) → Describing word (മനോഹരമായ) → Rainbow (മഴവില്ല്) → Appeared (തെളിഞ്ഞു.)",
  },
  {
    id: "sb-3",
    exerciseId: 5,
    sentence: "ഞങ്ങൾ രാവിലെ വിദ്യാലയത്തിൽ പോകുന്നു.",
    words: ["ഞങ്ങൾ", "രാവിലെ", "വിദ്യാലയത്തിൽ", "പോകുന്നു."],
    hint: "We (ഞങ്ങൾ) → Morning (രാവിലെ) → To school (വിദ്യാലയത്തിൽ) → Go (പോകുന്നു.)",
  },
  {
    id: "sb-4",
    exerciseId: 7,
    sentence: "രാത്രിയിൽ ആകാശത്ത് ചന്ദ്രക്കല ഉദിച്ചു.",
    words: ["രാത്രിയിൽ", "ആകാശത്ത്", "ചന്ദ്രക്കല", "ഉദിച്ചു."],
    hint: "At night (രാത്രിയിൽ) → In the sky (ആകാശത്ത്) → Crescent moon (ചന്ദ്രക്കല) → Rose (ഉദിച്ചു.)",
  },
  {
    id: "sb-5",
    exerciseId: 6,
    sentence: "അധ്യാപകനെ കണ്ടപ്പോൾ കുട്ടികൾ നമസ്കാരം പറഞ്ഞു.",
    words: ["അധ്യാപകനെ", "കണ്ടപ്പോൾ", "കുട്ടികൾ", "നമസ്കാരം", "പറഞ്ഞു."],
    hint: "When seeing the teacher (അധ്യാപകനെ കണ്ടപ്പോൾ) → Children (കുട്ടികൾ) → Said Namaskaram (നമസ്കാരം പറഞ്ഞു.)",
  },
  {
    id: "sb-6",
    exerciseId: 3,
    sentence: "കുളത്തിൽ മനോഹരമായ കമലം വിരിഞ്ഞു.",
    words: ["കുളത്തിൽ", "മനോഹരമായ", "കമലം", "വിരിഞ്ഞു."],
    hint: "In the pond (കുളത്തിൽ) → Beautiful (മനോഹരമായ) → Lotus (കമലം) → Bloomed (വിരിഞ്ഞു.)",
  },
];

const TILE_COLORS = [
  "bg-blue-50 border-blue-300 text-blue-950",
  "bg-emerald-50 border-emerald-300 text-emerald-950",
  "bg-amber-50 border-amber-300 text-amber-950",
  "bg-purple-50 border-purple-300 text-purple-950",
  "bg-rose-50 border-rose-300 text-rose-950",
];

export default function SentenceBuilder({
  userId,
  onPracticeInReader,
  onProgressSaved,
}) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [bankTiles, setBankTiles] = useState([]);
  const [selectedTiles, setSelectedTiles] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [showHint, setShowHint] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [startTime, setStartTime] = useState(Date.now());
  const audioRef = useRef(null);

  const currentItem = SENTENCE_EXERCISES[currentIdx];

  useEffect(() => {
    const shuffled = currentItem.words
      .map((word, idx) => ({
        id: `${currentItem.id}-${idx}-${word}`,
        text: word,
        colorClass: TILE_COLORS[idx % TILE_COLORS.length],
      }))
      .sort(() => Math.random() - 0.5);

    setBankTiles(shuffled);
    setSelectedTiles([]);
    setFeedback(null);
    setShowHint(false);
    setStartTime(Date.now());
  }, [currentIdx]);

  const speakMalayalam = async (textToSpeak, slow = false) => {
    if (!textToSpeak?.trim()) return;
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

  const handleAddTile = (tile) => {
    if (feedback?.type === "success") return;
    if (selectedTiles.some((t) => t.id === tile.id)) return;
    setSelectedTiles((prev) => [...prev, tile]);
    setFeedback(null);
    speakMalayalam(tile.text, false);
  };

  const handleRemoveTile = (tileId) => {
    if (feedback?.type === "success") return;
    setSelectedTiles((prev) => prev.filter((t) => t.id !== tileId));
    setFeedback(null);
  };

  const handleCheckSentence = async () => {
    if (selectedTiles.length === 0) return;
    const builtSentence = selectedTiles.map((t) => t.text).join(" ");
    const isCorrect = builtSentence === currentItem.sentence;
    const timeTakenSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));

    setScore((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));

    if (isCorrect) {
      setFeedback({
        type: "success",
        text: `Excellent! "${currentItem.sentence}" arranged accurately in ${timeTakenSec}s.`,
      });
      speakMalayalam(currentItem.sentence, false);

      if (userId && currentItem.exerciseId) {
        try {
          await fetch(`${API_BASE}/attempts`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              user_id: userId,
              exercise_id: currentItem.exerciseId,
              accuracy_score: showHint ? 85 : 100,
              time_taken_sec: timeTakenSec,
              status: "completed",
            }),
          });
          onProgressSaved?.();
        } catch {
          // Ignore network error if offline
        }
      }
    } else {
      setFeedback({
        type: "error",
        text: "Not quite in the right order. Listen to the full sentence again and check which word comes first.",
      });
      speakMalayalam(currentItem.sentence, true);
    }
  };

  const handleNext = () => {
    setCurrentIdx((prev) => (prev + 1) % SENTENCE_EXERCISES.length);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-blue-950">
            Sentence Word-Order Builder (വാചക നിർമ്മാണം)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Listen to the spoken Malayalam sentence, then tap the shuffled word cards in proper sequence.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="bg-indigo-50 text-indigo-900 border border-indigo-200 px-3 py-1.5 rounded-full">
            Sentence {currentIdx + 1} of {SENTENCE_EXERCISES.length}
          </span>
          <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-full">
            Score: {score.correct}/{score.total}
          </span>
        </div>
      </section>

      {/* Main Workspace */}
      <section className="bg-[#FDF6E3] rounded-2xl shadow-sm border border-amber-200 p-6 space-y-6">
        {/* Audio Controls & Hint */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => speakMalayalam(currentItem.sentence, false)}
              disabled={audioPlaying}
              className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold transition"
            >
              {audioPlaying ? "Playing..." : "🔊 Play Full Sentence"}
            </button>
            <button
              type="button"
              onClick={() => speakMalayalam(currentItem.sentence, true)}
              disabled={audioPlaying}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 text-xs font-semibold transition"
            >
              🐢 Slow Sentence Audio
            </button>
          </div>

          <div className="flex items-center gap-3">
            {onPracticeInReader && (
              <button
                type="button"
                onClick={() => onPracticeInReader(currentItem.sentence)}
                className="text-xs font-semibold text-indigo-800 hover:underline"
              >
                Split Syllables in Reader &rarr;
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowHint(!showHint)}
              className="text-xs font-semibold text-slate-700 hover:text-blue-950 underline"
            >
              {showHint ? "Hide Structure Clue" : "Show Structure Clue"}
            </button>
          </div>
        </div>

        {showHint && (
          <div className="bg-amber-100/80 border border-amber-300 text-amber-950 px-4 py-2.5 rounded-xl text-xs font-medium">
            Clue: {currentItem.hint}
          </div>
        )}

        {/* Sentence Construction Tray */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-600">
              Your Arranged Sentence ({selectedTiles.length} / {currentItem.words.length} words)
            </span>
            {selectedTiles.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedTiles([]);
                  setFeedback(null);
                }}
                className="text-xs font-semibold text-rose-700 hover:underline"
              >
                Reset Sentence
              </button>
            )}
          </div>

          <div className="min-h-[88px] p-4 rounded-2xl bg-white border-2 border-dashed border-amber-300 flex flex-wrap items-center gap-3 shadow-sm">
            {selectedTiles.length === 0 ? (
              <span className="text-xs text-slate-400">
                Tap the shuffled Malayalam word blocks below to build the sentence here...
              </span>
            ) : (
              selectedTiles.map((tile) => (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => handleRemoveTile(tile.id)}
                  className={`px-4 py-2.5 rounded-xl border-2 text-2xl sm:text-3xl font-bold shadow-sm hover:opacity-80 transition ${tile.colorClass}`}
                  title="Tap to remove word"
                >
                  {tile.text}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Shuffled Word Bank */}
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase text-slate-600 block">
            Shuffled Word Cards (Tap to hear &amp; place)
          </span>
          <div className="flex flex-wrap gap-3">
            {bankTiles.map((tile) => {
              const isUsed = selectedTiles.some((t) => t.id === tile.id);
              return (
                <button
                  key={tile.id}
                  type="button"
                  disabled={isUsed}
                  onClick={() => handleAddTile(tile)}
                  className={`px-5 py-3 rounded-2xl border-2 text-2xl sm:text-3xl font-bold transition ${
                    isUsed
                      ? "bg-slate-100 border-slate-200 text-slate-300 cursor-not-allowed"
                      : `${tile.colorClass} hover:scale-105 cursor-pointer shadow-sm`
                  }`}
                >
                  {tile.text}
                </button>
              );
            })}
          </div>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`p-4 rounded-xl border text-sm font-medium ${
              feedback.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-rose-50 border-rose-200 text-rose-900"
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-amber-200/80">
          <button
            type="button"
            disabled={selectedTiles.length === 0}
            onClick={handleCheckSentence}
            className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold transition"
          >
            Check Sentence Order
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold transition"
          >
            Next Sentence &rarr;
          </button>
        </div>
      </section>
    </div>
  );
}