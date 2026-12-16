import { useEffect, useRef, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

export default function SyllableQuiz({ userId, onProgressSaved }) {
  const [puzzles, setPuzzles] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedTiles, setSelectedTiles] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [showHint, setShowHint] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [startTime, setStartTime] = useState(Date.now());
  const [audioPlaying, setAudioPlaying] = useState(false);
  const audioRef = useRef(null);

  const loadPuzzles = async () => {
    try {
      const res = await fetch(`${API_BASE}/quiz/generate?level=all`);
      const data = await res.json();
      setPuzzles(data.puzzles || []);
      setCurrentIdx(0);
      setSelectedTiles([]);
      setFeedback(null);
      setShowHint(false);
      setStartTime(Date.now());
    } catch {
      setFeedback({ type: "error", text: "Unable to load syllable puzzles from Flask." });
    }
  };

  useEffect(() => {
    loadPuzzles();
  }, []);

  const currentPuzzle = puzzles[currentIdx];

  const speakText = async (spokenText, slow = false) => {
    if (!spokenText) return;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setAudioPlaying(true);
    try {
      const res = await fetch(`${API_BASE}/tts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: spokenText, slow }),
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

  const handleSelectTile = (tile) => {
    if (feedback?.type === "success") return;
    if (selectedTiles.some((t) => t.tile_id === tile.tile_id)) return;
    setSelectedTiles([...selectedTiles, tile]);
    speakText(tile.text, false);
  };

  const handleRemoveSelected = (tileId) => {
    if (feedback?.type === "success") return;
    setSelectedTiles(selectedTiles.filter((t) => t.tile_id !== tileId));
    setFeedback(null);
  };

  const handleCheckAnswer = async () => {
    if (!currentPuzzle || selectedTiles.length === 0) return;

    const chosen = selectedTiles.map((t) => t.text);
    const expected = currentPuzzle.expected_syllables;
    const isCorrect =
      chosen.length === expected.length &&
      chosen.every((val, index) => val === expected[index]);

    const timeTakenSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
    setScore((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));

    if (isCorrect) {
      setFeedback({
        type: "success",
        text: `Great job! "${currentPuzzle.target_word}" built accurately in ${timeTakenSec}s.`,
      });
      speakText(currentPuzzle.target_word, false);

      if (userId && currentPuzzle.exercise_id) {
        await fetch(`${API_BASE}/attempts`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_id: userId,
            exercise_id: currentPuzzle.exercise_id,
            accuracy_score: showHint ? 85 : 100,
            time_taken_sec: timeTakenSec,
            status: "completed",
          }),
        });
        onProgressSaved?.();
      }
    } else {
      const missedSyllable =
        expected.find((syl, idx) => chosen[idx] !== syl) || expected[0];

      setFeedback({
        type: "error",
        text: `Not quite right. Listen slowly and check the syllable order (${expected.length} syllables).`,
      });

      if (userId && missedSyllable) {
        await fetch(`${API_BASE}/difficult-units`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_id: userId, grapheme: missedSyllable }),
        });
        onProgressSaved?.();
      }
    }
  };

  const handleNextPuzzle = () => {
    if (puzzles.length === 0) return;
    setCurrentIdx((currentIdx + 1) % puzzles.length);
    setSelectedTiles([]);
    setFeedback(null);
    setShowHint(false);
    setStartTime(Date.now());
  };

  if (!currentPuzzle) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        Loading interactive syllable drill...
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
      {/* Header & Score Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-blue-950">
            Audio-to-Syllable Builder (Sound-Match Drill)
          </h2>
          <p className="text-xs text-slate-500">
            Listen to the Malayalam word, then tap the syllable blocks in the right order.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="bg-indigo-50 text-indigo-900 border border-indigo-200 px-3 py-1.5 rounded-full">
            Puzzle {currentIdx + 1} of {puzzles.length}
          </span>
          <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-full">
            Score: {score.correct}/{score.total}
          </span>
        </div>
      </div>

      {/* Audio Prompt Controls */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => speakText(currentPuzzle.target_word, false)}
            disabled={audioPlaying}
            className="bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition"
          >
            {audioPlaying ? "Playing..." : "🔊 Play Target Word"}
          </button>
          <button
            type="button"
            onClick={() => speakText(currentPuzzle.target_word, true)}
            disabled={audioPlaying}
            className="bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 text-xs font-semibold px-4 py-2.5 rounded-xl transition"
          >
            🐢 Slow Pronunciation
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowHint(!showHint)}
          className="text-xs font-semibold text-slate-600 hover:text-blue-900 underline"
        >
          {showHint ? `Word: ${currentPuzzle.target_word}` : "Show Visual Word Hint"}
        </button>
      </div>

      {/* Answer Construction Tray */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase text-slate-500">
            Your Built Word ({selectedTiles.length} / {currentPuzzle.expected_syllables.length} syllables)
          </span>
          {selectedTiles.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSelectedTiles([]);
                setFeedback(null);
              }}
              className="text-xs text-rose-700 font-semibold hover:underline"
            >
              Clear Tray
            </button>
          )}
        </div>

        <div className="min-h-[84px] p-4 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-300 flex flex-wrap items-center gap-3">
          {selectedTiles.length === 0 ? (
            <span className="text-xs text-slate-400">
              Tap the coloured syllable tiles below to build the word here...
            </span>
          ) : (
            selectedTiles.map((tile) => (
              <button
                key={tile.tile_id}
                type="button"
                onClick={() => handleRemoveSelected(tile.tile_id)}
                style={{
                  backgroundColor: tile.bg,
                  color: tile.textColor,
                  borderColor: tile.border,
                }}
                className="px-4 py-2 rounded-xl border-2 text-3xl font-bold shadow-sm hover:opacity-80 transition"
                title="Click to remove"
              >
                {tile.text}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Shuffled Syllable Bank */}
      <div className="space-y-2">
        <span className="text-xs font-bold uppercase text-slate-500 block">
          Syllable Tiles Bank
        </span>
        <div className="flex flex-wrap gap-3">
          {currentPuzzle.tiles.map((tile) => {
            const used = selectedTiles.some((t) => t.tile_id === tile.tile_id);
            return (
              <button
                key={tile.tile_id}
                type="button"
                disabled={used}
                onClick={() => handleSelectTile(tile)}
                style={
                  used
                    ? undefined
                    : {
                        backgroundColor: tile.bg,
                        color: tile.textColor,
                        borderColor: tile.border,
                      }
                }
                className={`px-4 py-2 rounded-xl border-2 text-3xl font-bold transition ${
                  used
                    ? "bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed"
                    : "hover:scale-105 cursor-pointer shadow-sm"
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
          className={`p-4 rounded-xl text-sm font-medium border ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
        <button
          type="button"
          onClick={handleCheckAnswer}
          disabled={selectedTiles.length === 0}
          className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-semibold transition"
        >
          Check Syllable Order
        </button>

        <button
          type="button"
          onClick={handleNextPuzzle}
          className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-semibold transition"
        >
          Next Word &rarr;
        </button>
      </div>
    </div>
  );
}