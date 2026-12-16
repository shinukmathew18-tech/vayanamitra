import { useEffect, useRef, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

export default function WordMatchGame({ userId, onProgressSaved }) {
  const [drills, setDrills] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState("");
  const [isCorrect, setIsCorrect] = useState(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [startTime, setStartTime] = useState(Date.now());
  const audioRef = useRef(null);

  useEffect(() => {
    fetch(`${API_BASE}/orthography/generate`)
      .then((res) => res.json())
      .then((data) => {
        setDrills(data.drills || []);
        setStartTime(Date.now());
      })
      .catch(() => {});
  }, []);

  const currentDrill = drills[currentIdx];

  const speakWord = async (word, slow = false) => {
    if (!word) return;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setAudioPlaying(true);
    try {
      const res = await fetch(`${API_BASE}/tts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: word, slow }),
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

  const handleChooseOption = async (option) => {
    if (!currentDrill || selectedOption) return;
    setSelectedOption(option);
    const matched = option === currentDrill.target_word;
    setIsCorrect(matched);

    setScore((prev) => ({
      correct: prev.correct + (matched ? 1 : 0),
      total: prev.total + 1,
    }));

    const timeTakenSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));

    if (matched) {
      speakWord(currentDrill.target_word, false);
      if (userId && currentDrill.exercise_id) {
        await fetch(`${API_BASE}/attempts`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_id: userId,
            exercise_id: currentDrill.exercise_id,
            accuracy_score: 100,
            time_taken_sec: timeTakenSec,
            status: "completed",
          }),
        });
        onProgressSaved?.();
      }
    } else {
      speakWord(currentDrill.target_word, true);
    }
  };

  const handleNext = () => {
    if (drills.length === 0) return;
    setCurrentIdx((currentIdx + 1) % drills.length);
    setSelectedOption("");
    setIsCorrect(null);
    setStartTime(Date.now());
  };

  if (!currentDrill) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        Loading visual word-match challenge...
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-blue-950">
            Audio-to-Spelling Word Match (Visual Discrimination)
          </h2>
          <p className="text-xs text-slate-500">
            Listen to the spoken word and pick the exact Malayalam spelling among look-alike options.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="bg-indigo-50 text-indigo-900 border border-indigo-200 px-3 py-1.5 rounded-full">
            Round {currentIdx + 1} of {drills.length}
          </span>
          <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-full">
            Score: {score.correct}/{score.total}
          </span>
        </div>
      </div>

      {/* Audio Trigger Box */}
      <div className="bg-[#FDF6E3] border border-amber-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => speakWord(currentDrill.target_word, false)}
            disabled={audioPlaying}
            className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold transition"
          >
            {audioPlaying ? "Playing..." : "🔊 Listen to Target Word"}
          </button>
          <button
            type="button"
            onClick={() => speakWord(currentDrill.target_word, true)}
            disabled={audioPlaying}
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 text-xs font-semibold transition"
          >
            🐢 Slow Audio
          </button>
        </div>

        <span className="text-xs font-medium text-amber-950 bg-amber-100/80 px-3 py-1.5 rounded-lg">
          Tip: {currentDrill.rule_hint}
        </span>
      </div>

      {/* 4 Minimal-Pair Option Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {currentDrill.options.map((option, idx) => {
          const isThisSelected = selectedOption === option;
          const isThisAnswer = option === currentDrill.target_word;

          let cardStyle =
            "bg-slate-50 hover:bg-blue-50/70 border-slate-200 text-slate-900";
          if (selectedOption) {
            if (isThisAnswer) {
              cardStyle = "bg-emerald-50 border-emerald-500 text-emerald-950 ring-2 ring-emerald-200";
            } else if (isThisSelected) {
              cardStyle = "bg-rose-50 border-rose-500 text-rose-950";
            } else {
              cardStyle = "bg-slate-50 border-slate-200 text-slate-400";
            }
          }

          return (
            <button
              key={`${option}-${idx}`}
              type="button"
              onClick={() => handleChooseOption(option)}
              className={`p-6 rounded-2xl border-2 text-3xl sm:text-4xl font-bold tracking-wide transition text-center ${cardStyle}`}
            >
              {option}
            </button>
          );
        })}
      </div>

      {/* Feedback Banner */}
      {selectedOption && (
        <div
          className={`p-4 rounded-xl border text-sm font-medium ${
            isCorrect
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-rose-50 border-rose-200 text-rose-900"
          }`}
        >
          {isCorrect
            ? `Correct! "${currentDrill.target_word}" matches the spoken pronunciation.`
            : `Not quite — you picked "${selectedOption}", whereas the spoken word is "${currentDrill.target_word}". Compare the vowel signs and letter curves carefully.`}
        </div>
      )}

      {/* Next Button */}
      <div className="flex justify-end pt-3 border-t border-slate-100">
        <button
          type="button"
          onClick={handleNext}
          className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold transition"
        >
          Next Challenge &rarr;
        </button>
      </div>
    </div>
  );
}