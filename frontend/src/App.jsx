import { useEffect, useRef, useState } from "react";

const API_BASE = "http://127.0.0.1:5000/api";

export default function App() {
  const [level, setLevel] = useState("all");
  const [exercises, setExercises] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [customText, setCustomText] = useState("വിദ്യാലയം");
  const [segmented, setSegmented] = useState(null);
  const [fontSize, setFontSize] = useState(38);
  const [syllableGap, setSyllableGap] = useState(12);
  const [difficultUnits, setDifficultUnits] = useState([]);
  const [completedCount, setCompletedCount] = useState(0);
  const [audioLoading, setAudioLoading] = useState(false);
  const [activeSyllable, setActiveSyllable] = useState("");
  const [error, setError] = useState("");
  const audioRef = useRef(null);

  const segmentText = async (textToSplit) => {
    if (!textToSplit?.trim()) return;
    setError("");
    try {
      const res = await fetch(`${API_BASE}/segment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: textToSplit }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Segmentation failed");
      setSegmented(data);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    fetch(`${API_BASE}/exercises?level=${level}`)
      .then((res) => res.json())
      .then((data) => {
        const list = data.exercises || [];
        setExercises(list);
        setCurrentIndex(0);
        if (list.length > 0) {
          setCustomText(list[0].malayalam_text);
          segmentText(list[0].malayalam_text);
        }
      })
      .catch(() => setError("Cannot connect to Flask server on port 5000."));
  }, [level]);

  const playAudio = async (spokenText, slow = false) => {
    if (!spokenText?.trim()) return;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setAudioLoading(true);
    setActiveSyllable(spokenText);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/tts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: spokenText, slow }),
      });
      if (!res.ok) throw new Error("Audio synthesis failed.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        URL.revokeObjectURL(url);
        setActiveSyllable("");
      };
      await audio.play();
    } catch (err) {
      setActiveSyllable("");
      setError(err.message);
    } finally {
      setAudioLoading(false);
    }
  };

  const handleSelectExercise = (idx) => {
    setCurrentIndex(idx);
    const selected = exercises[idx];
    if (selected) {
      setCustomText(selected.malayalam_text);
      segmentText(selected.malayalam_text);
    }
  };

  const flagDifficult = (unit) => {
    if (!difficultUnits.includes(unit)) {
      setDifficultUnits([...difficultUnits, unit]);
    }
  };

  const markFluentAndNext = () => {
    setCompletedCount((c) => c + 1);
    if (exercises.length > 0) {
      const nextIdx = (currentIndex + 1) % exercises.length;
      handleSelectExercise(nextIdx);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navigation Bar */}
      <nav className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-blue-950 tracking-tight">
              VAYANAMITRA
            </h1>
            <p className="text-xs text-slate-500">
              Malayalam Reading Support System for Children with Dyslexia
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1.5 rounded-full">
              Completed: {completedCount}
            </span>
            <span className="bg-rose-50 text-rose-800 border border-rose-200 px-3 py-1.5 rounded-full">
              Flagged Units: {difficultUnits.length}
            </span>
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto p-6 space-y-6">
        {/* Level Filter & Exercise Selector */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase text-slate-500">
                Practice Level:
              </span>
              {["all", "letter", "word", "sentence"].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setLevel(lvl)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                    level === lvl
                      ? "bg-blue-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            {exercises.length > 0 && (
              <span className="text-xs text-slate-500 font-medium">
                Exercise {currentIndex + 1} of {exercises.length} (
                {exercises[currentIndex]?.difficulty_tag})
              </span>
            )}
          </div>

          {/* Custom Word / Sentence Input */}
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="മലയാളം വാക്ക് അല്ലെങ്കിൽ വാചകം നൽകുക..."
              className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-lg focus:outline-none focus:ring-2 focus:ring-blue-800"
            />
            <button
              onClick={() => segmentText(customText)}
              className="bg-blue-900 hover:bg-blue-950 text-white font-semibold px-5 py-2.5 rounded-xl transition"
            >
              Segment Text
            </button>
          </div>

          {/* Dyslexia Visual Comfort Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="text-xs font-semibold text-slate-600">
                Font Size: {fontSize}px
              </label>
              <input
                type="range"
                min="26"
                max="56"
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">
                Syllable Spacing: {syllableGap}px
              </label>
              <input
                type="range"
                min="4"
                max="28"
                value={syllableGap}
                onChange={(e) => setSyllableGap(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        </section>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm">
            {error}
          </div>
        )}

        {/* Syllable-Segmented & Colour-Highlighted Reader Card */}
        {segmented && (
          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Tap any coloured syllable to hear it or flag as difficult
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => playAudio(customText, false)}
                  disabled={audioLoading}
                  className="bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 text-xs font-semibold px-3.5 py-2 rounded-lg"
                >
                  {audioLoading ? "Loading Audio..." : "Listen Full Text"}
                </button>
                <button
                  onClick={() => playAudio(customText, true)}
                  disabled={audioLoading}
                  className="bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-semibold px-3.5 py-2 rounded-lg"
                >
                  Slow Read-Aloud
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-6 items-center py-2">
              {segmented.words.map((w, wIdx) => (
                <div
                  key={wIdx}
                  className="flex flex-wrap items-center p-4 rounded-2xl bg-slate-50 border border-slate-200"
                  style={{ gap: `${syllableGap}px` }}
                >
                  {w.syllables.map((syl) => (
                    <div key={syl.index} className="flex flex-col items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => playAudio(syl.text, false)}
                        style={{
                          backgroundColor: syl.bg,
                          color: syl.textColor,
                          borderColor: syl.border,
                          fontSize: `${fontSize}px`,
                        }}
                        className={`px-3.5 py-1.5 rounded-xl border-2 font-bold leading-snug transition hover:scale-105 ${
                          activeSyllable === syl.text ? "ring-4 ring-blue-300" : ""
                        }`}
                      >
                        {syl.text}
                      </button>
                      <button
                        type="button"
                        onClick={() => flagDifficult(syl.text)}
                        className="text-[11px] text-slate-500 hover:text-rose-700 font-medium"
                      >
                        + Flag
                      </button>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {/* Attempt Action Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <button
                onClick={() =>
                  handleSelectExercise(
                    (currentIndex - 1 + exercises.length) % Math.max(exercises.length, 1)
                  )
                }
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                &larr; Previous
              </button>
              <button
                onClick={markFluentAndNext}
                className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold"
              >
                ✓ Read Fluently &amp; Next &rarr;
              </button>
            </div>
          </section>
        )}

        {/* Flagged Difficult Letters / Conjuncts Panel */}
        {difficultUnits.length > 0 && (
          <section className="bg-rose-50/70 rounded-2xl border border-rose-200 p-5 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-rose-900">
                Flagged Difficult Letters / Conjuncts (For Revision &amp; Report)
              </h2>
              <button
                onClick={() => setDifficultUnits([])}
                className="text-xs text-rose-700 underline"
              >
                Clear
              </button>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {difficultUnits.map((unit) => (
                <button
                  key={unit}
                  onClick={() => playAudio(unit, true)}
                  className="bg-white border border-rose-300 text-rose-950 px-3 py-1 rounded-lg text-lg font-bold hover:bg-rose-100"
                  title="Click to practice pronunciation"
                >
                  {unit}
                </button>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}