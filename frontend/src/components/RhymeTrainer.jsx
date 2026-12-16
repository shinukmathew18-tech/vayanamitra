import { useRef, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

const RHYME_FAMILIES = [
  {
    id: "rhyme-1",
    exerciseId: 4,
    anchorWord: "മഴവില്ല്",
    sharedEnding: "-ല്ല്",
    clue: "Listen for words ending with the chillu double-la sound (-ല്ല്).",
    choices: [
      { word: "നെല്ല്", isRhyme: true },
      { word: "കല്ല്", isRhyme: true },
      { word: "വിദ്യാലയം", isRhyme: false },
      { word: "നമസ്കാരം", isRhyme: false },
    ],
  },
  {
    id: "rhyme-2",
    exerciseId: 3,
    anchorWord: "കമലം",
    sharedEnding: "-ലം",
    clue: "Listen for words ending with the '-ലം' sound.",
    choices: [
      { word: "അമലം", isRhyme: true },
      { word: "വിമലം", isRhyme: true },
      { word: "ചന്ദ്രക്കല", isRhyme: false },
      { word: "കുട്ടികൾ", isRhyme: false },
    ],
  },
  {
    id: "rhyme-3",
    exerciseId: 8,
    anchorWord: "കുട്ടികൾ",
    sharedEnding: "-കൾ",
    clue: "Listen for plural words ending with '-കൾ'.",
    choices: [
      { word: "പൂക്കൾ", isRhyme: true },
      { word: "പക്ഷികൾ", isRhyme: true },
      { word: "പുസ്തകം", isRhyme: false },
      { word: "മഴവില്ല്", isRhyme: false },
    ],
  },
  {
    id: "rhyme-4",
    exerciseId: 6,
    anchorWord: "നമസ്കാരം",
    sharedEnding: "-കാരം",
    clue: "Listen for words ending with '-കാരം'.",
    choices: [
      { word: "പുരസ്കാരം", isRhyme: true },
      { word: "സംസ്കാരം", isRhyme: true },
      { word: "ചന്ദ്രക്കല", isRhyme: false },
      { word: "കമലം", isRhyme: false },
    ],
  },
  {
    id: "rhyme-5",
    exerciseId: 5,
    anchorWord: "വിദ്യാലയം",
    sharedEnding: "-ലയം",
    clue: "Listen for words ending with '-ലയം'.",
    choices: [
      { word: "ആലയം", isRhyme: true },
      { word: "കാര്യാലയം", isRhyme: true },
      { word: "പുസ്തകം", isRhyme: false },
      { word: "നെല്ല്", isRhyme: false },
    ],
  },
];

export default function RhymeTrainer({
  userId,
  onPracticeInReader,
  onProgressSaved,
}) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [selectedWords, setSelectedWords] = useState([]);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState({ correctRounds: 0, totalRounds: 0 });
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [startTime, setStartTime] = useState(Date.now());
  const audioRef = useRef(null);

  const currentRound = RHYME_FAMILIES[roundIdx];

  const speakWord = async (textToSpeak, slow = false) => {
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

  const toggleWordSelection = (word) => {
    if (submitted) return;
    speakWord(word, false);
    setSelectedWords((prev) =>
      prev.includes(word) ? prev.filter((w) => w !== word) : [...prev, word]
    );
  };

  const handleCheckRhymes = async () => {
    if (submitted || selectedWords.length === 0) return;
    setSubmitted(true);

    const expectedRhymes = currentRound.choices
      .filter((c) => c.isRhyme)
      .map((c) => c.word);

    const allCorrect =
      selectedWords.length === expectedRhymes.length &&
      expectedRhymes.every((w) => selectedWords.includes(w));

    const timeTakenSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));

    setScore((prev) => ({
      correctRounds: prev.correctRounds + (allCorrect ? 1 : 0),
      totalRounds: prev.totalRounds + 1,
    }));

    if (allCorrect) {
      speakWord(currentRound.anchorWord, false);
    }

    if (userId && currentRound.exerciseId) {
      try {
        await fetch(`${API_BASE}/attempts`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_id: userId,
            exercise_id: currentRound.exerciseId,
            accuracy_score: allCorrect ? 100 : 65,
            time_taken_sec: timeTakenSec,
            status: "completed",
          }),
        });
        onProgressSaved?.();
      } catch {
        // Ignore network error if offline
      }
    }
  };

  const handleNextRound = () => {
    setRoundIdx((prev) => (prev + 1) % RHYME_FAMILIES.length);
    setSelectedWords([]);
    setSubmitted(false);
    setStartTime(Date.now());
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-blue-950">
            Rhyme &amp; Ending-Sound Trainer (പ്രാസപരിശീലനം)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Listen to the anchor word, then select the 2 words that share the same ending sound pattern.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="bg-indigo-50 text-indigo-900 border border-indigo-200 px-3 py-1.5 rounded-full">
            Family {roundIdx + 1} of {RHYME_FAMILIES.length}
          </span>
          <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-full">
            Rounds Mastered: {score.correctRounds}/{score.totalRounds}
          </span>
        </div>
      </section>

      {/* Anchor Word & Choice Cards */}
      <section className="bg-[#FDF6E3] rounded-2xl shadow-sm border border-amber-200 p-8 space-y-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white border-2 border-amber-300 rounded-3xl p-6 shadow-sm">
          <div className="space-y-1 text-center sm:text-left">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-900 bg-amber-100 px-3 py-1 rounded-full">
              Anchor Word (Ending Pattern: {currentRound.sharedEnding})
            </span>
            <p className="text-4xl sm:text-5xl font-bold text-blue-950 pt-2">
              {currentRound.anchorWord}
            </p>
            <p className="text-xs text-slate-500 pt-1">{currentRound.clue}</p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => speakWord(currentRound.anchorWord, false)}
              disabled={audioPlaying}
              className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold transition"
            >
              {audioPlaying ? "Playing..." : "🔊 Hear Anchor Word"}
            </button>
            <button
              type="button"
              onClick={() => speakWord(currentRound.anchorWord, true)}
              disabled={audioPlaying}
              className="px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 text-xs font-semibold transition"
            >
              🐢 Slow Audio
            </button>
          </div>
        </div>

        {/* 4 Candidate Word Cards */}
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase text-slate-600 block">
            Tap all words that rhyme with &ldquo;{currentRound.anchorWord}&rdquo; ({selectedWords.length} selected):
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {currentRound.choices.map((choice) => {
              const isSelected = selectedWords.includes(choice.word);

              let cardStyle = isSelected
                ? "bg-blue-50 border-blue-700 text-blue-950 ring-2 ring-blue-200"
                : "bg-white hover:bg-slate-50 border-slate-200 text-slate-900";

              if (submitted) {
                if (choice.isRhyme) {
                  cardStyle = "bg-emerald-50 border-emerald-500 text-emerald-950 ring-2 ring-emerald-200";
                } else if (isSelected && !choice.isRhyme) {
                  cardStyle = "bg-rose-50 border-rose-500 text-rose-950";
                } else {
                  cardStyle = "bg-white/60 border-slate-200 text-slate-400";
                }
              }

              return (
                <div
                  key={choice.word}
                  className={`rounded-2xl border-2 p-5 flex flex-col items-center gap-3 transition ${cardStyle}`}
                >
                  <button
                    type="button"
                    onClick={() => toggleWordSelection(choice.word)}
                    className="w-full text-3xl sm:text-4xl font-bold py-1 text-center"
                  >
                    {choice.word}
                  </button>

                  <div className="flex items-center gap-4 border-t border-slate-100 pt-2 w-full justify-center text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => speakWord(choice.word, true)}
                      className="text-blue-900 hover:underline"
                    >
                      🔊 Slow Listen
                    </button>
                    {onPracticeInReader && (
                      <button
                        type="button"
                        onClick={() => onPracticeInReader(choice.word)}
                        className="text-indigo-700 hover:underline"
                      >
                        Split Syllables &rarr;
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Feedback Banner */}
        {submitted && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-sm font-medium">
            Rhyming words in this family share the <strong>{currentRound.sharedEnding}</strong> ending:{" "}
            <strong>
              {currentRound.choices
                .filter((c) => c.isRhyme)
                .map((c) => c.word)
                .join(", ")}
            </strong>
            .
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-amber-200/80">
          <button
            type="button"
            disabled={submitted || selectedWords.length === 0}
            onClick={handleCheckRhymes}
            className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold transition"
          >
            Check Rhyming Pairs
          </button>

          <button
            type="button"
            onClick={handleNextRound}
            className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold transition"
          >
            Next Rhyme Family &rarr;
          </button>
        </div>
      </section>
    </div>
  );
}