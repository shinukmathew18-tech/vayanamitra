import { useEffect, useMemo, useState } from "react";
import { playMalayalamAudio } from "../lib/audioPlayer";

const PRAISE_MESSAGES = [
  "മിടുക്കൻ! അടിപൊളി!",
  "സൂപ്പർ! ശരിയായ ഉത്തരം!",
  "കൊള്ളാം! അടുത്തതിലേക്ക് പോകാം!",
  "വളരെ നല്ലത്! ⭐",
];

const VOWEL_SIGN_NAMES = {
  "\u0d3e": { label: "ാ (ആ-കാരം)", sound: "ആ" },
  "\u0d3f": { label: "ി (ഇ-കാരം)", sound: "ഇ" },
  "\u0d40": { label: "ീ (ഈ-കാരം)", sound: "ഈ" },
  "\u0d41": { label: "ു (ഉ-കാരം)", sound: "ഉ" },
  "\u0d42": { label: "ൂ (ഊ-കാരം)", sound: "ഊ" },
  "\u0d43": { label: "ൃ (ഋ-കാരം)", sound: "ഋ" },
  "\u0d46": { label: "െ (എ-കാരം)", sound: "എ" },
  "\u0d47": { label: "േ (ഏ-കാരം)", sound: "ഏ" },
  "\u0d48": { label: "ൈ (ഐ-കാരം)", sound: "ഐ" },
  "\u0d4a": { label: "ൊ (ഒ-കാരം)", sound: "ഒ" },
  "\u0d4b": { label: "ോ (ഓ-കാരം)", sound: "ഓ" },
  "\u0d4c": { label: "ൌ (ഔ-കാരം)", sound: "ഔ" },
  "\u0d57": { label: "ൗ (ഔ-കാരം)", sound: "ഔ" },
  "\u0d4d": { label: "് (ചന്ദ്രക്കല)", sound: "്" },
  "\u0d02": { label: "ം (അനുസ്വാരം)", sound: "അം" },
  "\u0d03": { label: "ഃ (വിസർഗ്ഗം)", sound: "അഃ" },
};

function decomposeSyllable(text) {
  const parts = [];
  const chars = Array.from(text || "");
  for (const ch of chars) {
    if (ch === "\u200d" || ch === "\u200c") continue;
    if (VOWEL_SIGN_NAMES[ch]) {
      parts.push({
        char: ch,
        isSign: true,
        label: VOWEL_SIGN_NAMES[ch].label,
        sound: VOWEL_SIGN_NAMES[ch].sound,
      });
    } else {
      parts.push({
        char: ch,
        isSign: false,
        label: "അക്ഷരം (Base)",
        sound: ch,
      });
    }
  }
  return parts;
}

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function InteractiveReader({
  customText,
  segmented,
  fontSize = 38,
  syllableGap = 14,
  paperTheme = { bg: "#FDF6E3" },
  fontFamily = "Noto Sans Malayalam",
  onFlagDifficult,
  onPrevious,
  onCompleteNext,
}) {
  const [mode, setMode] = useState("explore"); // explore | signs | blend | quiz | scramble
  const [activeTileId, setActiveTileId] = useState(null);
  const [heardIds, setHeardIds] = useState([]);
  const [stars, setStars] = useState(0);
  const [feedback, setFeedback] = useState(null);

  // Vowel-sign breakdown state
  const [selectedSignTile, setSelectedSignTile] = useState(null);

  // Blend mode state
  const [blendStep, setBlendStep] = useState(0);
  const [isBlended, setIsBlended] = useState(false);

  // Find the Sound (Quiz) state
  const [targetTile, setTargetTile] = useState(null);
  const [wrongTileId, setWrongTileId] = useState(null);
  const [quizSolvedIds, setQuizSolvedIds] = useState([]);

  // Scramble mode state
  const [scrambledTiles, setScrambledTiles] = useState([]);
  const [pickedIds, setPickedIds] = useState([]);
  const [scrambleDone, setScrambleDone] = useState(false);

  const allTiles = useMemo(() => {
    if (!segmented?.words?.length) return [];
    const list = [];
    let counter = 0;
    segmented.words.forEach((w, wIdx) => {
      w.syllables.forEach((syl, sIdx) => {
        list.push({
          id: `${wIdx}-${sIdx}-${syl.text}`,
          order: counter,
          wordIndex: wIdx,
          text: syl.text,
          bg: syl.bg,
          textColor: syl.textColor,
          border: syl.border,
        });
        counter += 1;
      });
    });
    return list;
  }, [segmented]);

  useEffect(() => {
    setHeardIds([]);
    setActiveTileId(null);
    setFeedback(null);
    setBlendStep(0);
    setIsBlended(false);
    setQuizSolvedIds([]);
    setWrongTileId(null);
    setPickedIds([]);
    setScrambleDone(false);

    if (allTiles.length > 0) {
      setSelectedSignTile(allTiles[0]);
      setTargetTile(allTiles[Math.floor(Math.random() * allTiles.length)]);
      const shuffled = allTiles.length > 1 ? shuffleArray(allTiles) : [...allTiles];
      if (
        shuffled.length > 1 &&
        shuffled.every((t, idx) => t.id === allTiles[idx].id)
      ) {
        [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
      }
      setScrambledTiles(shuffled);
    } else {
      setSelectedSignTile(null);
      setTargetTile(null);
      setScrambledTiles([]);
    }
  }, [allTiles]);

  const showFeedback = (type, text, duration = 2200) => {
    setFeedback({ type, text });
    if (duration > 0) {
      setTimeout(() => {
        setFeedback((prev) => (prev?.text === text ? null : prev));
      }, duration);
    }
  };

  const speakText = async (text, slow = false, tileId = null) => {
    if (!text?.trim()) return;
    if (tileId) setActiveTileId(tileId);
    try {
      await playMalayalamAudio(text, slow, () => setActiveTileId(null));
    } catch {
      setActiveTileId(null);
    }
  };

  // --- EXPLORE MODE ---
  const handleExploreTap = async (tile) => {
    await speakText(tile.text, false, tile.id);
    if (!heardIds.includes(tile.id)) {
      const updated = [...heardIds, tile.id];
      setHeardIds(updated);
      setStars((s) => s + 1);
      if (updated.length === allTiles.length && allTiles.length > 0) {
        showFeedback("ok", "എല്ലാ ശബ്ദങ്ങളും കേട്ടു! ⭐ അടുത്ത ഗെയിം കളിക്കാം!", 3000);
      }
    }
  };

  // --- BLEND MODE ---
  const handleBlendTap = async (tile) => {
    if (tile.order > blendStep) return;
    await speakText(tile.text, true, tile.id);
    if (tile.order === blendStep) {
      const nextStep = blendStep + 1;
      setBlendStep(nextStep);
      setStars((s) => s + 1);
      if (nextStep >= allTiles.length) {
        setIsBlended(true);
        showFeedback("ok", "എല്ലാ അക്ഷരങ്ങളും ചേർത്തുവായിക്കാം! 🎉", 2800);
        setTimeout(() => speakText(customText, false), 550);
      }
    }
  };

  const handleResetBlend = () => {
    setBlendStep(0);
    setIsBlended(false);
    setFeedback(null);
  };

  // --- QUIZ MODE ---
  const pickNextQuizTarget = (alreadySolved) => {
    const remaining = allTiles.filter((t) => !alreadySolved.includes(t.id));
    if (remaining.length === 0) {
      setTargetTile(null);
      showFeedback("ok", "എല്ലാ ശബ്ദങ്ങളും കണ്ടുപിടിച്ചു! 🌟", 4000);
      return;
    }
    const next = remaining[Math.floor(Math.random() * remaining.length)];
    setTargetTile(next);
    speakText(next.text, true);
  };

  const handleQuizChoice = async (tile) => {
    if (!targetTile) return;
    if (tile.id === targetTile.id) {
      setStars((s) => s + 2);
      const updated = [...quizSolvedIds, tile.id];
      setQuizSolvedIds(updated);
      const praise = PRAISE_MESSAGES[Math.floor(Math.random() * PRAISE_MESSAGES.length)];
      showFeedback("ok", praise, 2000);
      setTimeout(() => pickNextQuizTarget(updated), 800);
    } else {
      setWrongTileId(tile.id);
      showFeedback("retry", "ഒന്നുകൂടി ശ്രദ്ധിച്ചു കേട്ടു നോക്കൂ! 🔊", 1800);
      setTimeout(() => setWrongTileId(null), 500);
      await speakText(targetTile.text, true);
    }
  };

  // --- SCRAMBLE MODE ---
  const handleScramblePick = async (tile) => {
    if (scrambleDone || pickedIds.includes(tile.id)) return;
    const expectedTile = allTiles[pickedIds.length];
    if (tile.id === expectedTile?.id) {
      await speakText(tile.text, false, tile.id);
      const nextPicked = [...pickedIds, tile.id];
      setPickedIds(nextPicked);
      setStars((s) => s + 1);

      if (nextPicked.length === allTiles.length) {
        setScrambleDone(true);
        showFeedback("ok", "ശരിയായി ക്രമീകരിച്ചു! മിടുക്കൻ! 🎉", 3500);
        setTimeout(() => speakText(customText, false), 500);
      }
    } else {
      setWrongTileId(tile.id);
      showFeedback("retry", "ക്രമം മാറിപ്പോയി! ഒന്നുകൂടി നോക്കൂ.", 1600);
      setTimeout(() => setWrongTileId(null), 500);
      if (expectedTile) await speakText(expectedTile.text, true);
    }
  };

  const handleResetScramble = () => {
    setPickedIds([]);
    setScrambleDone(false);
    setFeedback(null);
    setScrambledTiles(shuffleArray(allTiles));
  };

  const explorePct = allTiles.length
    ? Math.round((heardIds.length / allTiles.length) * 100)
    : 0;

  const signParts = selectedSignTile ? decomposeSyllable(selectedSignTile.text) : [];

  if (!segmented || allTiles.length === 0) return null;

  return (
    <section
      style={{ backgroundColor: paperTheme.bg, fontFamily }}
      className="rounded-3xl shadow-sm border-2 border-slate-200 p-6 space-y-5 transition-colors"
    >
      <style>{`
        @keyframes vmPop {
          0% { transform: scale(1); }
          50% { transform: scale(1.12); }
          100% { transform: scale(1); }
        }
        @keyframes vmShake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-6px); }
          75% { transform: translateX(6px); }
        }
        .vm-pop { animation: vmPop 0.35s ease-out; }
        .vm-shake { animation: vmShake 0.35s ease-in-out; }
      `}</style>

      {/* Mode Switcher + Audio */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-white/90 p-1.5 rounded-2xl border border-slate-200 shadow-xs">
          {[
            { id: "explore", label: "Explore" },
            { id: "signs", label: "Vowel Signs (ചിഹ്നം)" },
            { id: "blend", label: "Blend It" },
            { id: "quiz", label: "Find Sound" },
            { id: "scramble", label: "Scramble" },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMode(m.id);
                setFeedback(null);
                if (m.id === "quiz" && targetTile) speakText(targetTile.text, true);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition ${
                mode === m.id
                  ? "bg-blue-900 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-amber-100 border border-amber-300 text-amber-950 text-xs font-black">
            ⭐ {stars}
          </span>
          <button
            type="button"
            onClick={() => speakText(customText, false)}
            className="bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 text-xs font-bold px-3.5 py-1.5 rounded-xl"
          >
            🔊 Listen
          </button>
          <button
            type="button"
            onClick={() => speakText(customText, true)}
            className="bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold px-3.5 py-1.5 rounded-xl"
          >
            🐢 Slow
          </button>
        </div>
      </div>

      {/* Live Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold text-center transition ${
            feedback.type === "ok"
              ? "bg-emerald-100 text-emerald-900 border border-emerald-300 vm-pop"
              : "bg-rose-100 text-rose-900 border border-rose-300"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* MODE 1: EXPLORE & HEAR */}
      {mode === "explore" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold text-slate-600">
              Tap every tile to listen &amp; earn stars ({heardIds.length}/{allTiles.length})
            </span>
            <div className="w-40 h-2.5 rounded-full bg-white border border-slate-200 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${explorePct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 items-center py-2">
            {segmented.words.map((w, wIdx) => (
              <div
                key={wIdx}
                className="flex flex-wrap items-center p-4 rounded-2xl bg-white/85 border border-slate-200 shadow-xs"
                style={{ gap: `${syllableGap}px` }}
              >
                {w.syllables.map((syl, sIdx) => {
                  const id = `${wIdx}-${sIdx}-${syl.text}`;
                  const isHeard = heardIds.includes(id);
                  const isActive = activeTileId === id;
                  return (
                    <div key={id} className="flex flex-col items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleExploreTap({ id, text: syl.text })}
                        style={{
                          backgroundColor: syl.bg,
                          color: syl.textColor,
                          borderColor: isHeard ? "#10B981" : syl.border,
                          fontSize: `${fontSize}px`,
                        }}
                        className={`relative px-4 py-2 rounded-2xl border-2 font-bold leading-snug transition-all cursor-pointer hover:scale-105 hover:-translate-y-1 active:scale-95 ${
                          isActive ? "ring-4 ring-blue-300 vm-pop" : ""
                        }`}
                      >
                        {syl.text}
                        {isHeard && (
                          <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-emerald-500 text-white text-[10px] font-black flex items-center justify-center shadow">
                            ✓
                          </span>
                        )}
                      </button>
                      {onFlagDifficult && (
                        <button
                          type="button"
                          onClick={() => onFlagDifficult(syl.text)}
                          className="text-[11px] text-slate-400 hover:text-rose-600 font-bold"
                          title="Flag as difficult"
                        >
                          + Flag
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODE 2: VOWEL SIGN (ചിഹ്നം) BREAKDOWN */}
      {mode === "signs" && (
        <div className="space-y-4">
          <p className="text-xs font-bold text-slate-600">
            Tap any syllable below to split it into its base letter and vowel sign (ചിഹ്നം).
          </p>

          <div className="flex flex-wrap gap-2.5">
            {allTiles.map((tile) => {
              const selected = selectedSignTile?.id === tile.id;
              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => {
                    setSelectedSignTile(tile);
                    speakText(tile.text, true, tile.id);
                  }}
                  style={{
                    backgroundColor: tile.bg,
                    color: tile.textColor,
                    borderColor: selected ? "#1E3A8A" : tile.border,
                    fontSize: `${Math.max(24, fontSize - 8)}px`,
                  }}
                  className={`px-4 py-2 rounded-2xl border-2 font-bold transition cursor-pointer ${
                    selected ? "ring-4 ring-blue-300 scale-105" : "hover:scale-105"
                  }`}
                >
                  {tile.text}
                </button>
              );
            })}
          </div>

          {selectedSignTile && (
            <div className="p-6 rounded-3xl bg-white/95 border-2 border-indigo-200 flex flex-wrap items-center justify-center gap-4">
              {signParts.map((part, idx) => (
                <div key={`${part.char}-${idx}`} className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => speakText(part.sound, true)}
                    className={`flex flex-col items-center px-5 py-3 rounded-2xl border-2 transition hover:scale-105 cursor-pointer ${
                      part.isSign
                        ? "bg-amber-50 border-amber-400 text-amber-950"
                        : "bg-sky-50 border-sky-400 text-sky-950"
                    }`}
                  >
                    <span className="text-4xl font-black leading-snug">
                      {part.isSign ? `◌${part.char}` : part.char}
                    </span>
                    <span className="text-[11px] font-extrabold mt-1">{part.label}</span>
                  </button>
                  {idx < signParts.length - 1 && (
                    <span className="text-2xl font-black text-slate-400">+</span>
                  )}
                </div>
              ))}

              <span className="text-2xl font-black text-slate-400">=</span>

              <button
                type="button"
                onClick={() => speakText(selectedSignTile.text, true)}
                className="px-6 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-4xl font-black shadow-md cursor-pointer"
              >
                {selectedSignTile.text} 🔊
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODE 3: BLEND IT */}
      {mode === "blend" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700">
              {isBlended
                ? "Great blending! Tap the full word to hear it again."
                : `Tap the glowing tile to blend left-to-right (${blendStep}/${allTiles.length})`}
            </span>
            <button
              type="button"
              onClick={handleResetBlend}
              className="text-xs font-bold text-blue-800 underline"
            >
              Restart Blend
            </button>
          </div>

          <div
            className={`flex flex-wrap items-center justify-center p-6 rounded-2xl bg-white/90 border-2 border-dashed border-indigo-200 transition-all ${
              isBlended ? "gap-1" : ""
            }`}
            style={isBlended ? undefined : { gap: `${syllableGap + 6}px` }}
          >
            {allTiles.map((tile) => {
              const isUnlocked = tile.order < blendStep;
              const isNext = tile.order === blendStep;
              return (
                <button
                  key={tile.id}
                  type="button"
                  disabled={!isUnlocked && !isNext}
                  onClick={() => handleBlendTap(tile)}
                  style={{
                    fontSize: `${fontSize}px`,
                    backgroundColor: isUnlocked || isNext ? tile.bg : "#F1F5F9",
                    color: isUnlocked || isNext ? tile.textColor : "#CBD5E1",
                    borderColor: isNext ? "#4F46E5" : isUnlocked ? "#10B981" : "#CBD5E1",
                  }}
                  className={`px-4 py-2 rounded-2xl border-2 font-bold transition-all duration-300 ${
                    isNext
                      ? "ring-4 ring-indigo-300 scale-110 cursor-pointer animate-pulse"
                      : isUnlocked
                      ? "cursor-pointer hover:scale-105"
                      : "opacity-60 cursor-not-allowed select-none"
                  }`}
                >
                  {isUnlocked || isNext ? tile.text : "?"}
                </button>
              );
            })}
          </div>

          {isBlended && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => speakText(customText, false)}
                style={{ fontSize: `${Math.max(26, fontSize - 4)}px` }}
                className="px-8 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black shadow-md vm-pop"
              >
                {customText} 🔊
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODE 4: FIND THE SOUND */}
      {mode === "quiz" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white/90 p-4 rounded-2xl border border-blue-200">
            <p className="text-xs font-bold text-slate-600">
              Listen carefully and tap the matching tile ({quizSolvedIds.length}/{allTiles.length})
            </p>
            {targetTile ? (
              <button
                type="button"
                onClick={() => speakText(targetTile.text, true)}
                className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-extrabold shadow-xs"
              >
                🔊 Play Target Sound
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setQuizSolvedIds([]);
                  pickNextQuizTarget([]);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold"
              >
                Play Again
              </button>
            )}
          </div>

          <div
            className="flex flex-wrap items-center justify-center p-4"
            style={{ gap: `${syllableGap}px` }}
          >
            {allTiles.map((tile) => {
              const isSolved = quizSolvedIds.includes(tile.id);
              const isWrong = wrongTileId === tile.id;
              return (
                <button
                  key={tile.id}
                  type="button"
                  disabled={isSolved}
                  onClick={() => handleQuizChoice(tile)}
                  style={{
                    fontSize: `${fontSize}px`,
                    backgroundColor: isSolved ? "#DCFCE7" : tile.bg,
                    color: isSolved ? "#166534" : tile.textColor,
                    borderColor: isWrong ? "#E11D48" : isSolved ? "#10B981" : tile.border,
                  }}
                  className={`px-4 py-2 rounded-2xl border-2 font-bold transition-all cursor-pointer ${
                    isSolved ? "opacity-70 scale-95" : "hover:scale-110 active:scale-95"
                  } ${isWrong ? "vm-shake ring-4 ring-rose-300" : ""}`}
                >
                  {tile.text}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* MODE 5: SCRAMBLE & BUILD */}
      {mode === "scramble" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700">
              Tap the shuffled tiles in the right order ({pickedIds.length}/{allTiles.length})
            </span>
            <button
              type="button"
              onClick={handleResetScramble}
              className="text-xs font-bold text-blue-800 underline"
            >
              Shuffle Again
            </button>
          </div>

          <div
            className="flex flex-wrap items-center justify-center min-h-[82px] p-4 rounded-2xl bg-white/95 border-2 border-dashed border-slate-300"
            style={{ gap: `${syllableGap}px` }}
          >
            {allTiles.map((tile, idx) => {
              const filled = idx < pickedIds.length;
              return (
                <div
                  key={`slot-${tile.id}`}
                  style={{ fontSize: `${Math.max(24, fontSize - 6)}px` }}
                  className={`min-w-[60px] px-3 py-1.5 rounded-xl border-2 text-center font-bold transition ${
                    filled
                      ? "bg-emerald-50 border-emerald-500 text-emerald-950 vm-pop"
                      : "bg-slate-50 border-slate-200 text-slate-300"
                  }`}
                >
                  {filled ? tile.text : "_"}
                </div>
              );
            })}
          </div>

          <div
            className="flex flex-wrap items-center justify-center"
            style={{ gap: `${syllableGap}px` }}
          >
            {scrambledTiles.map((tile) => {
              const used = pickedIds.includes(tile.id);
              const isWrong = wrongTileId === tile.id;
              return (
                <button
                  key={`pick-${tile.id}`}
                  type="button"
                  disabled={used}
                  onClick={() => handleScramblePick(tile)}
                  style={{
                    fontSize: `${fontSize}px`,
                    backgroundColor: used ? "#F1F5F9" : tile.bg,
                    color: used ? "#94A3B8" : tile.textColor,
                    borderColor: isWrong ? "#E11D48" : used ? "#E2E8F0" : tile.border,
                  }}
                  className={`px-4 py-2 rounded-2xl border-2 font-bold transition-all ${
                    used
                      ? "opacity-40 cursor-default scale-90"
                      : "cursor-pointer hover:scale-110 active:scale-95"
                  } ${isWrong ? "vm-shake ring-4 ring-rose-300" : ""}`}
                >
                  {tile.text}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200/80">
        <button
          type="button"
          onClick={onPrevious}
          className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-100"
        >
          &larr; Previous
        </button>
        <button
          type="button"
          onClick={onCompleteNext}
          className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold shadow-xs"
        >
          ✓ Read Fluently &amp; Next &rarr;
        </button>
      </div>
    </section>
  );
}