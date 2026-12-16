import { useEffect, useState } from "react";
import { playMalayalamAudio } from "../lib/audioPlayer";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

const COMPREHENSION_ITEMS = [
  {
    id: "comp-1",
    exerciseId: 8,
    beforeBlank: "രാവിലെ കുട്ടികൾ",
    afterBlank: "വായിക്കുന്നു.",
    answer: "പുസ്തകം",
    options: ["പുസ്തകം", "ആകാശം", "മഴവില്ല്"],
    clue: "We read stories and lessons from this.",
  },
  {
    id: "comp-2",
    exerciseId: 4,
    beforeBlank: "മഴ മാറിയപ്പോൾ ആകാശത്ത്",
    afterBlank: "തെളിഞ്ഞു.",
    answer: "മഴവില്ല്",
    options: ["മഴവില്ല്", "വിദ്യാലയം", "ചന്ദ്രക്കല"],
    clue: "Seven colours appear in the sky after rain.",
  },
  {
    id: "comp-3",
    exerciseId: 5,
    beforeBlank: "ഞങ്ങൾ പഠിക്കാൻ പോകുന്ന സ്ഥലമാണ്",
    afterBlank: ".",
    answer: "വിദ്യാലയം",
    options: ["വിദ്യാലയം", "നമസ്കാരം", "നക്ഷത്രം"],
    clue: "The place where students and teachers meet to learn.",
  },
  {
    id: "comp-4",
    exerciseId: 7,
    beforeBlank: "രാത്രിയിൽ ആകാശത്ത്",
    afterBlank: "ഉദിച്ചു.",
    answer: "ചന്ദ്രക്കല",
    options: ["ചന്ദ്രക്കല", "പൂന്തോട്ടം", "പുസ്തകം"],
    clue: "Shines in the night sky.",
  },
  {
    id: "comp-5",
    exerciseId: 6,
    beforeBlank: "അധ്യാപകനെ കണ്ടപ്പോൾ കുട്ടികൾ",
    afterBlank: "പറഞ്ഞു.",
    answer: "നമസ്കാരം",
    options: ["നമസ്കാരം", "മഴത്തുള്ളി", "പൂമ്പാറ്റ"],
    clue: "A respectful Malayalam greeting.",
  },
  {
    id: "comp-6",
    exerciseId: 3,
    beforeBlank: "കുളത്തിൽ മനോഹരമായ",
    afterBlank: "വിരിഞ്ഞു നിൽക്കുന്നു.",
    answer: "കമലം",
    options: ["കമലം", "സൂര്യൻ", "മേഘം"],
    clue: "A flower that blooms in water (lotus).",
  },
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

export default function SentenceComprehension({
  userId,
  onPracticeInReader,
  onProgressSaved,
}) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedWord, setSelectedWord] = useState("");
  const [isCorrect, setIsCorrect] = useState(null);
  const [feedbackBanner, setFeedbackBanner] = useState(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [speakingWord, setSpeakingWord] = useState("");
  const [startTime, setStartTime] = useState(Date.now());

  const item = COMPREHENSION_ITEMS[currentIdx];

  const speakMalayalam = async (textToSpeak, slow = false) => {
    if (!textToSpeak?.trim()) return;
    setAudioPlaying(true);
    setSpeakingWord(textToSpeak);
    try {
      await playMalayalamAudio(textToSpeak, slow, () => {
        setAudioPlaying(false);
        setSpeakingWord("");
      });
    } catch {
      setAudioPlaying(false);
      setSpeakingWord("");
    }
  };

  useEffect(() => {
    if (feedbackBanner?.spoken) {
      speakMalayalam(feedbackBanner.spoken, false);
    }
  }, [feedbackBanner]);

  const fullSentenceWithWord = (word) =>
    `${item.beforeBlank} ${word} ${item.afterBlank}`.replace(/\s+\./g, ".");

  const handleSelectOption = async (option) => {
    if (selectedWord) return;
    setSelectedWord(option);
    const matched = option === item.answer;
    setIsCorrect(matched);

    const completeSentence = fullSentenceWithWord(item.answer);
    const display = matched
      ? `മികച്ചത്! ശരിയായ വാചകം: "${completeSentence}"`
      : `നിങ്ങൾ തിരഞ്ഞെടുത്തത് "${option}" ആണ്, എന്നാൽ ശരിയായ വാക്ക് "${item.answer}" ആണ്: "${completeSentence}"`;
    const spoken = matched
      ? `മികച്ചത്! ശരിയായ വാചകം: ${completeSentence}`
      : `നിങ്ങൾ തിരഞ്ഞെടുത്തത് ${option} ആണ്, എന്നാൽ ശരിയായ വാക്ക് ${item.answer} ആണ്. ${completeSentence}`;

    setFeedbackBanner({ id: Date.now(), matched, display, spoken });

    setScore((prev) => ({
      correct: prev.correct + (matched ? 1 : 0),
      total: prev.total + 1,
    }));

    const timeTakenSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));

    if (matched && userId && item.exerciseId) {
      try {
        await fetch(`${API_BASE}/attempts`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_id: userId,
            exercise_id: item.exerciseId,
            accuracy_score: 100,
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

  const handleNext = () => {
    setCurrentIdx((currentIdx + 1) % COMPREHENSION_ITEMS.length);
    setSelectedWord("");
    setIsCorrect(null);
    setFeedbackBanner(null);
    setStartTime(Date.now());
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-blue-950">
            Sentence Comprehension &amp; Context Word-Fill
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Listen to the complete spoken sentence and choose the missing Malayalam word from the options below.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="bg-indigo-50 text-indigo-900 border border-indigo-200 px-3 py-1.5 rounded-full">
            Question {currentIdx + 1} of {COMPREHENSION_ITEMS.length}
          </span>
          <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-full">
            Score: {score.correct}/{score.total}
          </span>
        </div>
      </section>

      {/* Main Sentence Card */}
      <section className="bg-[#FDF6E3] rounded-2xl shadow-sm border border-amber-200 p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200/80 pb-3">
          <span className="text-xs font-semibold text-amber-950 bg-amber-100 px-3 py-1 rounded-full">
            Meaning Clue: {item.clue}
          </span>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => speakMalayalam(fullSentenceWithWord(item.answer), false)}
              disabled={audioPlaying}
              className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold transition flex items-center gap-1.5"
            >
              <SpeakerIcon className="w-3.5 h-3.5" />
              <span>
                {audioPlaying && speakingWord === fullSentenceWithWord(item.answer)
                  ? "Playing..."
                  : "Read Full Sentence"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => speakMalayalam(fullSentenceWithWord(item.answer), true)}
              disabled={audioPlaying}
              className="px-4 py-2 rounded-xl bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 text-xs font-semibold transition"
            >
              🐢 Slow Audio
            </button>
          </div>
        </div>

        {/* Sentence Display with Highlighted Dash Slot */}
        <div className="bg-white border-2 border-amber-300 rounded-3xl p-6 text-center shadow-sm">
          <p className="text-2xl sm:text-4xl font-bold text-slate-950 leading-relaxed flex flex-wrap items-center justify-center gap-3">
            <span>{item.beforeBlank}</span>
            <span
              className={`px-5 py-1.5 rounded-2xl border-2 border-dashed min-w-[150px] inline-block ${
                selectedWord
                  ? isCorrect
                    ? "bg-emerald-50 border-emerald-500 text-emerald-900"
                    : "bg-rose-50 border-rose-500 text-rose-900"
                  : "bg-blue-50/70 border-blue-400 text-blue-800"
              }`}
            >
              {selectedWord || "______"}
            </span>
            <span>{item.afterBlank}</span>
          </p>
        </div>

        {/* Word Choices with Clean Speaker Icon Button */}
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1.5">
            <span>Choose the word you heard in the blank (Tap</span>
            <SpeakerIcon className="w-3.5 h-3.5 text-blue-800 inline" />
            <span>to listen):</span>
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {item.options.map((opt) => {
              const isAnswer = opt === item.answer;
              const isPicked = selectedWord === opt;
              const isThisSpeaking = speakingWord === opt;

              let cardStyle = "bg-white hover:bg-blue-50/60 border-slate-200 text-slate-900";
              if (selectedWord) {
                if (isAnswer) {
                  cardStyle = "bg-emerald-50 border-emerald-500 text-emerald-950 ring-2 ring-emerald-200";
                } else if (isPicked) {
                  cardStyle = "bg-rose-50 border-rose-500 text-rose-950";
                } else {
                  cardStyle = "bg-white/60 border-slate-200 text-slate-400";
                }
              }

              return (
                <div
                  key={opt}
                  className={`rounded-2xl border-2 p-4 flex flex-col items-center gap-3 transition ${cardStyle}`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectOption(opt)}
                    className="w-full text-2xl sm:text-3xl font-bold py-2 text-center"
                  >
                    {opt}
                  </button>

                  <div className="flex items-center justify-center gap-4 border-t border-slate-100 pt-2.5 w-full">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakMalayalam(opt, true);
                      }}
                      title={`Listen to ${opt}`}
                      aria-label={`Listen to ${opt}`}
                      className={`w-9 h-9 rounded-full flex items-center justify-center border transition ${
                        isThisSpeaking
                          ? "bg-blue-900 text-white border-blue-900 ring-4 ring-blue-200"
                          : "bg-blue-50 hover:bg-blue-100 text-blue-900 border-blue-200"
                      }`}
                    >
                      <SpeakerIcon className="w-4 h-4" />
                    </button>

                    {onPracticeInReader && (
                      <button
                        type="button"
                        onClick={() => onPracticeInReader(opt)}
                        className="text-xs font-semibold text-indigo-700 hover:underline"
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

        {/* Malayalam Feedback Banner (Speaks Automatically) */}
        {feedbackBanner && (
          <div
            className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
              feedbackBanner.matched
                ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                : "bg-rose-50 border-rose-200 text-rose-950"
            }`}
          >
            <p className="text-base sm:text-lg font-semibold leading-relaxed">
              {feedbackBanner.display}
            </p>
            {audioPlaying && speakingWord === feedbackBanner.spoken && (
              <span className="shrink-0 text-xs font-bold px-3 py-1 rounded-full bg-white/80 border border-current animate-pulse">
                🔊 വായിക്കുന്നു...
              </span>
            )}
          </div>
        )}

        {/* Next Button */}
        <div className="flex justify-end pt-3 border-t border-amber-200/80">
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