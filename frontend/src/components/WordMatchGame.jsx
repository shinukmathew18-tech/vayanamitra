import { useEffect, useState } from "react";
import { playMalayalamAudio, prefetchMalayalamAudio } from "../lib/audioPlayer";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

const FALLBACK_DRILLS = [
  {
    exercise_id: 3,
    target_word: "കമലം",
    options: ["കമലം", "കമലൽ", "കമലകൾ", "കമലൻ"],
  },
  {
    exercise_id: 4,
    target_word: "മഴവില്ല്",
    options: ["മഴവില്ല്", "മഴവല്ല്", "മളവില്ല്", "മഴവിൽ"],
  },
  {
    exercise_id: 5,
    target_word: "വിദ്യാലയം",
    options: ["വിദ്യാലയം", "വിദ്യാലയൻ", "വിദാലയം", "വിധ്യാലയം"],
  },
  {
    exercise_id: 6,
    target_word: "നമസ്കാരം",
    options: ["നമസ്കാരം", "നമസ്കാരൻ", "നമകാരം", "നമസ്താരം"],
  },
  {
    exercise_id: 7,
    target_word: "ചന്ദ്രക്കല",
    options: ["ചന്ദ്രക്കല", "ചന്ത്രക്കല", "ചന്ദ്രകല", "ചന്ദ്രക്കൾ"],
  },
  {
    exercise_id: 8,
    target_word: "പുസ്തകം",
    options: ["പുസ്തകം", "പുസ്തകൻ", "പുസ്ത്കം", "പൂസ്തകം"],
  },
];

export default function WordMatchGame({ userId, onProgressSaved }) {
  const [drills, setDrills] = useState(FALLBACK_DRILLS);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState("");
  const [roundResult, setRoundResult] = useState(null);
  const [roundHistory, setRoundHistory] = useState([]);
  const [showFinalSummary, setShowFinalSummary] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [startTime, setStartTime] = useState(Date.now());

  useEffect(() => {
    fetch(`${API_BASE}/orthography/generate`)
      .then((res) => res.json())
      .then((data) => {
        const list = (data.drills || []).filter(
          (d) => d?.target_word && Array.isArray(d.options) && d.options.length > 0
        );
        if (list.length > 0) {
          setDrills(list);
          prefetchMalayalamAudio(list.map((d) => d.target_word));
        }
      })
      .catch(() => {
        prefetchMalayalamAudio(FALLBACK_DRILLS.map((d) => d.target_word));
      });
  }, []);

  const currentDrill = drills[currentIdx] || FALLBACK_DRILLS[0];
  const targetWord = currentDrill.target_word;
  const isLastRound = currentIdx + 1 >= drills.length;

  const speakText = async (text, slow = false) => {
    if (!text?.trim()) return;
    setAudioPlaying(true);
    try {
      await playMalayalamAudio(text, slow, () => setAudioPlaying(false));
    } catch {
      setAudioPlaying(false);
    }
  };

  // Automatically speak Malayalam feedback after each round
  useEffect(() => {
    if (roundResult?.spokenFeedback) {
      speakText(roundResult.spokenFeedback, false);
    }
  }, [roundResult]);

  const handleSelectOption = async (option) => {
    if (selectedOption) return;

    const timeTakenSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
    const isCorrect = option === targetWord;
    const nextCorrect = score.correct + (isCorrect ? 1 : 0);
    const nextTotal = score.total + 1;
    const accuracyPct = Math.round((nextCorrect / nextTotal) * 100);

    const feedbackText = isCorrect
      ? `മികച്ചത്! "${targetWord}" എന്ന വാക്ക് ശരിയായി കണ്ടെത്തി.`
      : `നിങ്ങൾ തിരഞ്ഞെടുത്തത് "${option}" ആണ്. ശരിയായ വാക്ക് "${targetWord}" ആണ്.`;

    const spokenFeedback = isCorrect
      ? `മികച്ചത്! ${targetWord} എന്ന വാക്ക് ശരിയായി കണ്ടെത്തി.`
      : `നിങ്ങൾ തിരഞ്ഞെടുത്തത് ${option} ആണ്. ശരിയായ വാക്ക് ${targetWord} ആണ്.`;

    const detail = {
      roundNumber: currentIdx + 1,
      targetWord,
      selectedWord: option,
      isCorrect,
      timeTakenSec,
      scoreAfterRound: `${nextCorrect}/${nextTotal}`,
      accuracyPct,
      feedbackText,
      spokenFeedback,
    };

    setSelectedOption(option);
    setScore({ correct: nextCorrect, total: nextTotal });
    setRoundResult(detail);
    setRoundHistory((prev) => [...prev, detail]);

    if (userId && currentDrill.exercise_id) {
      try {
        await fetch(`${API_BASE}/attempts`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_id: userId,
            exercise_id: currentDrill.exercise_id,
            accuracy_score: isCorrect ? 100 : 0,
            time_taken_sec: timeTakenSec,
            status: "completed",
          }),
        });
        onProgressSaved?.();
      } catch {
        // Ignore offline errors
      }
    }
  };

  const handleNext = () => {
    if (isLastRound) {
      setShowFinalSummary(true);
      return;
    }
    setCurrentIdx((prev) => prev + 1);
    setSelectedOption("");
    setRoundResult(null);
    setStartTime(Date.now());
  };

  const handleRestart = () => {
    setCurrentIdx(0);
    setSelectedOption("");
    setRoundResult(null);
    setRoundHistory([]);
    setShowFinalSummary(false);
    setScore({ correct: 0, total: 0 });
    setStartTime(Date.now());
  };

  if (showFinalSummary) {
    const finalAccuracy = score.total
      ? Math.round((score.correct / score.total) * 100)
      : 0;
    const totalTime = roundHistory.reduce((sum, r) => sum + r.timeTakenSec, 0);

    return (
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-blue-950">
              Word Match Session Summary
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              All {drills.length} rounds completed — review your round-by-round details and final score.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRestart}
            className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold transition"
          >
            Play Again
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
            <span className="text-xs font-bold uppercase text-emerald-700">Final Score</span>
            <p className="text-3xl font-bold text-emerald-900 mt-1">
              {score.correct}/{score.total}
            </p>
          </div>
          <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4">
            <span className="text-xs font-bold uppercase text-indigo-700">Accuracy</span>
            <p className="text-3xl font-bold text-indigo-950 mt-1">{finalAccuracy}%</p>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
            <span className="text-xs font-bold uppercase text-amber-800">Total Time</span>
            <p className="text-3xl font-bold text-amber-950 mt-1">{totalTime}s</p>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-2xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase font-bold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Round</th>
                <th className="px-4 py-3">Target Word</th>
                <th className="px-4 py-3">Your Choice</th>
                <th className="px-4 py-3">Result</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {roundHistory.map((r) => (
                <tr key={r.roundNumber} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-bold text-slate-700">#{r.roundNumber}</td>
                  <td className="px-4 py-3 text-base font-bold text-blue-950">{r.targetWord}</td>
                  <td className="px-4 py-3 text-base font-semibold text-slate-800">
                    {r.selectedWord}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-bold ${
                        r.isCorrect
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {r.isCorrect ? "Correct" : "Incorrect"}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-600">{r.timeTakenSec}s</td>
                  <td className="px-4 py-3 font-bold text-slate-900">{r.scoreAfterRound}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-blue-950">
            Audio-to-Spelling Word Match (Visual Discrimination)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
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

      {/* Audio Prompt Bar */}
      <div className="bg-[#FDF6E3] border border-amber-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => speakText(targetWord, false)}
            disabled={audioPlaying}
            className="px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold transition"
          >
            {audioPlaying ? "Playing..." : "🔊 Listen to Target Word"}
          </button>
          <button
            type="button"
            onClick={() => speakText(targetWord, true)}
            disabled={audioPlaying}
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 text-xs font-semibold transition"
          >
            🐢 Slow Audio
          </button>
        </div>

        <span className="text-xs font-semibold text-amber-950 bg-amber-100 px-3 py-1.5 rounded-full">
          Tip: Pay close attention to vowel signs (ചിഹ്നങ്ങൾ) and letter shapes.
        </span>
      </div>

      {/* 2x2 Look-Alike Options Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {currentDrill.options.map((opt) => {
          const isAnswer = opt === targetWord;
          const isPicked = selectedOption === opt;

          let cardStyle =
            "bg-white hover:bg-blue-50/70 border-slate-200 text-slate-900 cursor-pointer";
          if (selectedOption) {
            if (isAnswer) {
              cardStyle =
                "bg-emerald-50 border-emerald-500 text-emerald-950 ring-2 ring-emerald-200";
            } else if (isPicked) {
              cardStyle = "bg-rose-50 border-rose-500 text-rose-950";
            } else {
              cardStyle = "bg-slate-50 border-slate-200 text-slate-400";
            }
          }

          return (
            <button
              key={opt}
              type="button"
              disabled={Boolean(selectedOption)}
              onClick={() => handleSelectOption(opt)}
              className={`rounded-2xl border-2 py-7 px-6 text-3xl sm:text-4xl font-bold transition ${cardStyle}`}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {/* Round Details & Score Card (shown immediately after each round) */}
      {roundResult && (
        <div
          className={`rounded-2xl border p-5 space-y-3 ${
            roundResult.isCorrect
              ? "bg-emerald-50/80 border-emerald-300 text-emerald-950"
              : "bg-rose-50/80 border-rose-300 text-rose-950"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold">
              Round {roundResult.roundNumber} Details —{" "}
              {roundResult.isCorrect ? "✓ Correct!" : "✗ Needs Practice"}
            </span>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-white/90 border border-current">
              Score: {roundResult.scoreAfterRound} ({roundResult.accuracyPct}%)
            </span>
          </div>

          <p className="text-base font-semibold">{roundResult.feedbackText}</p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
            <div className="bg-white/85 rounded-xl border border-slate-200 p-3">
              <span className="text-slate-500 font-semibold block">Target Word</span>
              <span className="text-lg font-bold text-blue-950">
                {roundResult.targetWord}
              </span>
            </div>
            <div className="bg-white/85 rounded-xl border border-slate-200 p-3">
              <span className="text-slate-500 font-semibold block">Your Choice</span>
              <span className="text-lg font-bold text-slate-900">
                {roundResult.selectedWord}
              </span>
            </div>
            <div className="bg-white/85 rounded-xl border border-slate-200 p-3">
              <span className="text-slate-500 font-semibold block">Time Taken</span>
              <span className="text-lg font-bold text-indigo-900">
                {roundResult.timeTakenSec}s
              </span>
            </div>
            <div className="bg-white/85 rounded-xl border border-slate-200 p-3">
              <span className="text-slate-500 font-semibold block">Running Score</span>
              <span className="text-lg font-bold text-emerald-800">
                {roundResult.scoreAfterRound}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Next Round / Final Summary Button */}
      <div className="flex justify-end pt-2 border-t border-slate-100">
        <button
          type="button"
          onClick={handleNext}
          disabled={!selectedOption}
          className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 disabled:opacity-40 text-white text-xs font-semibold transition"
        >
          {isLastRound ? "View Final Summary →" : "Next Challenge →"}
        </button>
      </div>
    </section>
  );
}