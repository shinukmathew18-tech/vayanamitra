import { useEffect, useRef, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

const DAILY_LESSONS = [
  {
    id: "day-1",
    title: "Session 1: Conjunct 'ദ്യ' & School Vocabulary",
    focusUnit: "ദ്യാ",
    targetWord: "വിദ്യാലയം",
    exerciseId: 5,
    sentence: "കുട്ടികൾ രാവിലെ വിദ്യാലയത്തിൽ പോകുന്നു.",
    distractors: ["വിദ്യലയം", "വിധ്വാലയം", "വിദ്യാലയൻ"],
  },
  {
    id: "day-2",
    title: "Session 2: Chillu 'ൽ' & Nature Words",
    focusUnit: "ല്ല്",
    targetWord: "മഴവില്ല്",
    exerciseId: 4,
    sentence: "ആകാശത്ത് മനോഹരമായ മഴവില്ല് തെളിഞ്ഞു.",
    distractors: ["മഴവില്", "മശവില്ല്", "മഴവല്ല്"],
  },
  {
    id: "day-3",
    title: "Session 3: Conjunct 'സ്ക' & Greeting Words",
    focusUnit: "സ്കാ",
    targetWord: "നമസ്കാരം",
    exerciseId: 6,
    sentence: "അധ്യാപകനെ കണ്ടപ്പോൾ കുട്ടികൾ നമസ്കാരം പറഞ്ഞു.",
    distractors: ["നമസ്കരം", "തമസ്കാരം", "നമസ്കാരൻ"],
  },
  {
    id: "day-4",
    title: "Session 4: Conjunct 'ന്ദ്ര' & Sky Vocabulary",
    focusUnit: "ന്ദ്ര",
    targetWord: "ചന്ദ്രക്കല",
    exerciseId: 7,
    sentence: "രാത്രിയിൽ ആകാശത്ത് ചന്ദ്രക്കല ഉദിച്ചു.",
    distractors: ["ചന്ദ്രകല", "ചന്ത്രക്കല", "ചന്ദ്രക്കൽ"],
  },
];

export default function DailySession({
  userId,
  difficultUnits,
  onFlagDifficult,
  onProgressSaved,
}) {
  const [lessonIdx, setLessonIdx] = useState(0);
  const [step, setStep] = useState(1); // 1 to 5
  const [segmentedWord, setSegmentedWord] = useState(null);
  const [quizOptions, setQuizOptions] = useState([]);
  const [chosenOption, setChosenOption] = useState("");
  const [quizCorrect, setQuizCorrect] = useState(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [sessionStartTime, setSessionStartTime] = useState(Date.now());
  const [elapsedSec, setElapsedSec] = useState(0);
  const audioRef = useRef(null);

  const lesson = DAILY_LESSONS[lessonIdx];
  const personalizedUnit =
    difficultUnits && difficultUnits.length > 0
      ? difficultUnits[0].grapheme
      : lesson.focusUnit;

  useEffect(() => {
    setStep(1);
    setChosenOption("");
    setQuizCorrect(null);
    setSessionStartTime(Date.now());
    setElapsedSec(0);

    const shuffled = [lesson.targetWord, ...lesson.distractors].sort(
      () => Math.random() - 0.5
    );
    setQuizOptions(shuffled);

    fetch(`${API_BASE}/segment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: lesson.targetWord }),
    })
      .then((res) => res.json())
      .then((data) => setSegmentedWord(data))
      .catch(() => setSegmentedWord(null));
  }, [lessonIdx]);

  const speakText = async (textToSpeak, slow = false) => {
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

  const handleOptionPick = async (option) => {
    if (chosenOption) return;
    setChosenOption(option);
    const ok = option === lesson.targetWord;
    setQuizCorrect(ok);
    if (ok) {
      speakText(lesson.targetWord, false);
    } else {
      speakText(lesson.targetWord, true);
      if (onFlagDifficult) {
        await onFlagDifficult(lesson.focusUnit);
      }
    }
  };

  const completeDailySession = async () => {
    const totalSeconds = Math.max(1, Math.round((Date.now() - sessionStartTime) / 1000));
    setElapsedSec(totalSeconds);
    setStep(5);

    if (userId && lesson.exerciseId) {
      try {
        await fetch(`${API_BASE}/attempts`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_id: userId,
            exercise_id: lesson.exerciseId,
            accuracy_score: quizCorrect ? 100 : 80,
            time_taken_sec: totalSeconds,
            status: "completed",
          }),
        });
        onProgressSaved?.();
      } catch {
        // Ignore network error if offline
      }
    }
  };

  const stepLabels = [
    "1. Sound Warm-Up",
    "2. Syllable Split",
    "3. Spelling Check",
    "4. Sentence Read",
    "5. Summary",
  ];

  return (
    <div className="space-y-6">
      {/* Header & Lesson Switcher */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-blue-950">
              Daily 5-Step Guided Reading Routine
            </h2>
            <p className="text-xs text-slate-500">
              Short, structured multi-sensory practice designed to prevent visual fatigue.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {DAILY_LESSONS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLessonIdx(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  lessonIdx === idx
                    ? "bg-blue-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                Day {idx + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Step Progress Stepper */}
        <div className="grid grid-cols-5 gap-2 pt-2 border-t border-slate-100">
          {stepLabels.map((label, idx) => {
            const stepNum = idx + 1;
            const isCurrent = step === stepNum;
            const isDone = step > stepNum;
            return (
              <div
                key={label}
                className={`text-center py-2 px-1 rounded-xl text-[11px] font-bold border transition ${
                  isCurrent
                    ? "bg-blue-900 text-white border-blue-900"
                    : isDone
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-slate-50 text-slate-400 border-slate-200"
                }`}
              >
                {label}
              </div>
            );
          })}
        </div>
      </section>

      {/* Active Step Workspace */}
      <section className="bg-[#FDF6E3] rounded-2xl shadow-sm border border-amber-200 p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-amber-200/80 pb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-950">
            {lesson.title}
          </span>
          <span className="text-xs font-semibold text-slate-600">Step {step} of 5</span>
        </div>

        {/* STEP 1: Conjunct Warm-Up */}
        {step === 1 && (
          <div className="flex flex-col items-center text-center space-y-5 py-4">
            <p className="text-sm font-semibold text-slate-700">
              Listen closely to today&apos;s focus syllable unit and repeat it aloud:
            </p>
            <div className="bg-white border-2 border-amber-300 rounded-3xl px-12 py-8 shadow-sm">
              <span className="text-6xl font-bold text-blue-950">{personalizedUnit}</span>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => speakText(personalizedUnit, false)}
                disabled={audioPlaying}
                className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold"
              >
                {audioPlaying ? "Playing..." : "🔊 Normal Sound"}
              </button>
              <button
                type="button"
                onClick={() => speakText(personalizedUnit, true)}
                disabled={audioPlaying}
                className="px-5 py-2.5 rounded-xl bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 text-xs font-semibold"
              >
                🐢 Slow Sound
              </button>
            </div>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="mt-2 px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
            >
              Next: Decode Full Word &rarr;
            </button>
          </div>
        )}

        {/* STEP 2: Colour-Coded Syllable Decoding */}
        {step === 2 && (
          <div className="flex flex-col items-center text-center space-y-5 py-4">
            <p className="text-sm font-semibold text-slate-700">
              Tap each coloured syllable block from left to right to blend the word:
            </p>

            {segmentedWord && (
              <div className="flex flex-wrap justify-center gap-3 p-5 rounded-2xl bg-white border border-amber-200">
                {segmentedWord.words.map((w, wIdx) =>
                  w.syllables.map((syl) => (
                    <button
                      key={`${wIdx}-${syl.index}`}
                      type="button"
                      onClick={() => speakText(syl.text, false)}
                      style={{
                        backgroundColor: syl.bg,
                        color: syl.textColor,
                        borderColor: syl.border,
                      }}
                      className="px-5 py-3 rounded-2xl border-2 text-4xl font-bold hover:scale-105 transition"
                    >
                      {syl.text}
                    </button>
                  ))
                )}
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => speakText(lesson.targetWord, false)}
                className="px-4 py-2 rounded-xl bg-blue-900 text-white text-xs font-semibold"
              >
                🔊 Blend Full Word ({lesson.targetWord})
              </button>
              <button
                type="button"
                onClick={() => speakText(lesson.targetWord, true)}
                className="px-4 py-2 rounded-xl bg-white border border-amber-300 text-amber-950 text-xs font-semibold"
              >
                🐢 Slow Blend
              </button>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-700"
              >
                &larr; Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
              >
                Next: Spelling Check &rarr;
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Minimal-Pair Spelling Check */}
        {step === 3 && (
          <div className="flex flex-col items-center text-center space-y-5 py-4">
            <p className="text-sm font-semibold text-slate-700">
              Listen to the word and tap the correct Malayalam spelling:
            </p>
            <button
              type="button"
              onClick={() => speakText(lesson.targetWord, false)}
              className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold"
            >
              🔊 Play Target Word
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-xl">
              {quizOptions.map((opt) => {
                const isAnswer = opt === lesson.targetWord;
                const isPicked = chosenOption === opt;
                let style = "bg-white border-slate-200 text-slate-900 hover:bg-blue-50";
                if (chosenOption) {
                  if (isAnswer) style = "bg-emerald-50 border-emerald-500 text-emerald-950";
                  else if (isPicked) style = "bg-rose-50 border-rose-500 text-rose-950";
                  else style = "bg-white/60 border-slate-200 text-slate-400";
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleOptionPick(opt)}
                    className={`p-5 rounded-2xl border-2 text-3xl font-bold transition ${style}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {chosenOption && (
              <p className="text-xs font-semibold text-slate-700">
                {quizCorrect
                  ? "Well done! Exact spelling matched."
                  : `Correct spelling is "${lesson.targetWord}".`}
              </p>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-700"
              >
                &larr; Back
              </button>
              <button
                type="button"
                disabled={!chosenOption}
                onClick={() => setStep(4)}
                className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold"
              >
                Next: Read in Sentence &rarr;
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Sentence Context Reading */}
        {step === 4 && (
          <div className="flex flex-col items-center text-center space-y-5 py-4">
            <p className="text-sm font-semibold text-slate-700">
              Read the complete Malayalam sentence aloud:
            </p>
            <div className="bg-white border-2 border-blue-200 rounded-2xl p-6 max-w-2xl shadow-sm">
              <p className="text-3xl font-bold text-slate-950 leading-relaxed">
                {lesson.sentence}
              </p>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => speakText(lesson.sentence, false)}
                className="px-4 py-2 rounded-xl bg-blue-900 text-white text-xs font-semibold"
              >
                🔊 Listen Sentence
              </button>
              <button
                type="button"
                onClick={() => speakText(lesson.sentence, true)}
                className="px-4 py-2 rounded-xl bg-white border border-amber-300 text-amber-950 text-xs font-semibold"
              >
                🐢 Slow Sentence Audio
              </button>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-700"
              >
                &larr; Back
              </button>
              <button
                type="button"
                onClick={completeDailySession}
                className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
              >
                ✓ Finish Daily Session
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: Completion Summary */}
        {step === 5 && (
          <div className="flex flex-col items-center text-center space-y-5 py-6">
            <div className="text-5xl">⭐⭐⭐</div>
            <h3 className="text-xl font-bold text-emerald-900">
              Daily Guided Session Completed!
            </h3>
            <p className="text-sm text-slate-700 max-w-md">
              You practiced <strong>{lesson.targetWord}</strong> across sound warm-up, syllable splitting, spelling check, and sentence reading in <strong>{elapsedSec}s</strong>.
            </p>
            <button
              type="button"
              onClick={() => setLessonIdx((lessonIdx + 1) % DAILY_LESSONS.length)}
              className="px-6 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold"
            >
              Start Next Day&apos;s Lesson &rarr;
            </button>
          </div>
        )}
      </section>
    </div>
  );
}