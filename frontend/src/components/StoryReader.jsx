import { useEffect, useRef, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

const GRADED_STORIES = [
  {
    id: "story-1",
    title: "മഴവില്ല് (The Rainbow)",
    level: "Beginner Passage",
    sentences: [
      "ആകാശത്ത് മഴമേഘങ്ങൾ വന്നു.",
      "ചെറിയ മഴത്തുള്ളികൾ ഭൂമിയിലേക്ക് വീണു.",
      "മഴ മാറിയപ്പോൾ സൂര്യൻ ഉദിച്ചു.",
      "ആകാശത്ത് മനോഹരമായ ഒരു മഴവില്ല് തെളിഞ്ഞു.",
    ],
  },
  {
    id: "story-2",
    title: "വിദ്യാലയത്തിലെ പൂന്തോട്ടം (School Garden)",
    level: "Intermediate Passage",
    sentences: [
      "ഞങ്ങളുടെ വിദ്യാലയത്തിൽ വലിയൊരു പൂന്തോട്ടമുണ്ട്.",
      "കുട്ടികൾ രാവിലെ ചെടികൾക്ക് വെള്ളം ഒഴിക്കുന്നു.",
      "പൂമ്പാറ്റകൾ പൂക്കളിൽ വന്നിരിക്കുന്നു.",
      "എല്ലാവരും സന്തോഷത്തോടെ പുസ്തകം വായിക്കുന്നു.",
    ],
  },
  {
    id: "story-3",
    title: "ചന്ദ്രക്കലയും നക്ഷത്രങ്ങളും (Crescent Moon & Stars)",
    level: "Conjunct Focus Passage",
    sentences: [
      "രാത്രിയിൽ ആകാശത്ത് ചന്ദ്രക്കല ഉദിച്ചു.",
      "നക്ഷത്രങ്ങൾ മിന്നിത്തിളങ്ങുന്നു.",
      "കുട്ടികൾ മുത്തശ്ശിയുടെ കഥ കേട്ടിരുന്നു.",
      "നമസ്കാരം പറഞ്ഞ് എല്ലാവരും ഉറങ്ങാൻ പോയി.",
    ],
  },
];

export default function StoryReader({ userId, onFlagDifficult }) {
  const [selectedStoryId, setSelectedStoryId] = useState(GRADED_STORIES[0].id);
  const [customPassage, setCustomPassage] = useState("");
  const [sentences, setSentences] = useState(GRADED_STORIES[0].sentences);
  const [storyTitle, setStoryTitle] = useState(GRADED_STORIES[0].title);

  const [activeSentenceIdx, setActiveSentenceIdx] = useState(0);
  const [rulerMode, setRulerMode] = useState(true);
  const [fontSize, setFontSize] = useState(28);
  const [segmentedSentence, setSegmentedSentence] = useState(null);

  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [completedResult, setCompletedResult] = useState(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning]);

  const selectPresetStory = (storyId) => {
    const found = GRADED_STORIES.find((s) => s.id === storyId);
    if (!found) return;
    setSelectedStoryId(found.id);
    setStoryTitle(found.title);
    setSentences(found.sentences);
    setActiveSentenceIdx(0);
    setSegmentedSentence(null);
    setTimerRunning(false);
    setElapsedSec(0);
    setCompletedResult(null);
  };

  const loadCustomPassage = () => {
    const raw = customPassage.trim();
    if (!raw) return;
    const splitSentences = raw
      .split(/(?<=[.!?।])\s+|\n+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (splitSentences.length === 0) return;
    setSelectedStoryId("custom");
    setStoryTitle("Custom Reading Passage");
    setSentences(splitSentences);
    setActiveSentenceIdx(0);
    setSegmentedSentence(null);
    setTimerRunning(false);
    setElapsedSec(0);
    setCompletedResult(null);
  };

  const playSentenceAudio = async (textToSpeak, slow = false) => {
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

  const inspectActiveSentenceSyllables = async () => {
    const currentText = sentences[activeSentenceIdx];
    if (!currentText) return;
    try {
      const res = await fetch(`${API_BASE}/segment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: currentText }),
      });
      if (res.ok) {
        setSegmentedSentence(await res.json());
      }
    } catch {
      // Ignore network errors
    }
  };

  const handleFinishPassage = () => {
    setTimerRunning(false);
    const totalWords = sentences
      .join(" ")
      .split(/\s+/)
      .filter(Boolean).length;
    const minutes = Math.max(elapsedSec, 5) / 60;
    const wpm = Math.round(totalWords / minutes);
    setCompletedResult({
      totalWords,
      seconds: elapsedSec,
      wpm,
    });
  };

  const activeSentence = sentences[activeSentenceIdx] || "";

  return (
    <div className="space-y-6">
      {/* Story Selector & Custom Passage Input */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-blue-950">
              Guided Story &amp; Paragraph Reading Mode
            </h2>
            <p className="text-xs text-slate-500">
              Use the reading line-ruler to track one Malayalam sentence at a time without skipping lines.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {GRADED_STORIES.map((story) => (
              <button
                key={story.id}
                type="button"
                onClick={() => selectPresetStory(story.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  selectedStoryId === story.id
                    ? "bg-blue-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {story.title.split(" (")[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Paragraph Loader */}
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={customPassage}
            onChange={(e) => setCustomPassage(e.target.value)}
            placeholder="സ്വന്തം മലയാളം ഖണ്ഡിക ഇവിടെ നൽകുക (Paste a custom Malayalam paragraph)..."
            className="flex-1 rounded-xl border border-slate-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800"
          />
          <button
            type="button"
            onClick={loadCustomPassage}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold"
          >
            Load Paragraph
          </button>
        </div>

        {/* Reading Ruler, Font Size & WPM Fluency Timer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setRulerMode(!rulerMode)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                rulerMode
                  ? "bg-indigo-700 text-white border-indigo-700"
                  : "bg-slate-100 text-slate-700 border-slate-300"
              }`}
            >
              {rulerMode ? "Reading Line-Ruler: ON" : "Reading Line-Ruler: OFF"}
            </button>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">Text Size: {fontSize}px</span>
              <input
                type="range"
                min="22"
                max="42"
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="w-24"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="bg-slate-100 text-slate-800 px-3 py-1.5 rounded-lg">
              Timer: {elapsedSec}s
            </span>
            <button
              type="button"
              onClick={() => setTimerRunning(!timerRunning)}
              className={`px-3 py-1.5 rounded-lg text-white ${
                timerRunning ? "bg-amber-600 hover:bg-amber-700" : "bg-emerald-700 hover:bg-emerald-800"
              }`}
            >
              {timerRunning ? "Pause Timer" : "Start Reading Timer"}
            </button>
          </div>
        </div>
      </section>

      {/* Main Story Passage Card with Line-Ruler Spotlight */}
      <section className="bg-[#FDF6E3] rounded-2xl shadow-sm border border-amber-200 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/80 pb-3">
          <h3 className="text-lg font-bold text-blue-950">{storyTitle}</h3>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => playSentenceAudio(activeSentence, false)}
              disabled={audioPlaying}
              className="px-3.5 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold"
            >
              {audioPlaying ? "Playing..." : "🔊 Read Active Line"}
            </button>
            <button
              type="button"
              onClick={() => playSentenceAudio(activeSentence, true)}
              disabled={audioPlaying}
              className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 text-xs font-semibold"
            >
              🐢 Slow Line Audio
            </button>
            <button
              type="button"
              onClick={inspectActiveSentenceSyllables}
              className="px-3.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 text-xs font-semibold"
            >
              Split Line into Syllables
            </button>
          </div>
        </div>

        {/* Sentence Lines */}
        <div className="space-y-3">
          {sentences.map((sentence, idx) => {
            const isActive = idx === activeSentenceIdx;
            return (
              <div
                key={idx}
                onClick={() => {
                  setActiveSentenceIdx(idx);
                  setSegmentedSentence(null);
                }}
                style={{ fontSize: `${fontSize}px` }}
                className={`p-4 rounded-2xl border-2 leading-relaxed cursor-pointer transition-all ${
                  isActive
                    ? "bg-white border-blue-700 text-slate-950 shadow-sm font-semibold"
                    : rulerMode
                    ? "bg-amber-50/40 border-transparent text-slate-400 hover:text-slate-600"
                    : "bg-white/70 border-slate-200 text-slate-800"
                }`}
              >
                <span className="text-xs font-bold uppercase text-blue-800 mr-3 align-middle">
                  Line {idx + 1}
                </span>
                {sentence}
              </div>
            );
          })}
        </div>

        {/* Inline Syllable Breakdown Drawer for the Active Sentence */}
        {segmentedSentence && (
          <div className="bg-white rounded-2xl border border-indigo-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-indigo-900">
                Line {activeSentenceIdx + 1} Syllable Breakdown (Tap syllable to hear or flag)
              </span>
              <button
                type="button"
                onClick={() => setSegmentedSentence(null)}
                className="text-xs text-slate-500 hover:text-slate-800 font-semibold"
              >
                Close ✕
              </button>
            </div>

            <div className="flex flex-wrap gap-4">
              {segmentedSentence.words.map((w, wIdx) => (
                <div
                  key={wIdx}
                  className="flex flex-wrap gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200"
                >
                  {w.syllables.map((syl) => (
                    <div key={syl.index} className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        onClick={() => playSentenceAudio(syl.text, false)}
                        style={{
                          backgroundColor: syl.bg,
                          color: syl.textColor,
                          borderColor: syl.border,
                        }}
                        className="px-3 py-1 rounded-lg border text-2xl font-bold hover:scale-105 transition"
                      >
                        {syl.text}
                      </button>
                      {onFlagDifficult && (
                        <button
                          type="button"
                          onClick={() => onFlagDifficult(syl.text)}
                          className="text-[10px] text-slate-500 hover:text-rose-700 font-semibold"
                        >
                          + Flag
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Line Navigation & Completion */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-amber-200/80">
          <button
            type="button"
            disabled={activeSentenceIdx === 0}
            onClick={() => {
              setActiveSentenceIdx((i) => Math.max(0, i - 1));
              setSegmentedSentence(null);
            }}
            className="px-4 py-2 rounded-xl bg-white border border-slate-300 disabled:opacity-40 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            &larr; Previous Line
          </button>

          {activeSentenceIdx < sentences.length - 1 ? (
            <button
              type="button"
              onClick={() => {
                if (!timerRunning && elapsedSec === 0) setTimerRunning(true);
                setActiveSentenceIdx((i) => i + 1);
                setSegmentedSentence(null);
              }}
              className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold"
            >
              Next Line ({activeSentenceIdx + 2}/{sentences.length}) &rarr;
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinishPassage}
              className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
            >
              ✓ Complete Passage &amp; Calculate WPM
            </button>
          )}
        </div>
      </section>

      {/* Fluency WPM Summary Banner */}
      {completedResult && (
        <section className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h4 className="text-sm font-bold text-emerald-950">
              Passage Completed! Reading Fluency Summary
            </h4>
            <p className="text-xs text-emerald-800 mt-0.5">
              Read <strong>{completedResult.totalWords}</strong> Malayalam words in{" "}
              <strong>{completedResult.seconds}s</strong> — Estimated Pace:{" "}
              <strong>{completedResult.wpm} Words/Min</strong>
              {userId ? " (Logged to your session)" : ""}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveSentenceIdx(0);
              setElapsedSec(0);
              setCompletedResult(null);
            }}
            className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
          >
            Read Passage Again
          </button>
        </section>
      )}
    </div>
  );
}