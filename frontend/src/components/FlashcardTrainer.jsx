import { useEffect, useRef, useState } from "react";
import { playMalayalamAudio } from "../lib/audioPlayer";

const CARD_DATA = {
  vowels: [
    { letter: "അ", phonetics: "a", word: "അമ്മ", meaning: "Mother", emoji: "👩‍👦" },
    { letter: "ആ", phonetics: "ā", word: "ആന", meaning: "Elephant", emoji: "🐘" },
    { letter: "ഇ", phonetics: "i", word: "ഇല", meaning: "Leaf", emoji: "🍃" },
    { letter: "ഈ", phonetics: "ī", word: "ഈച്ച", meaning: "Housefly", emoji: "🪰" },
    { letter: "ഉ", phonetics: "u", word: "ഉറുമ്പ്", meaning: "Ant", emoji: "🐜" },
    { letter: "ഊ", phonetics: "ū", word: "ഊഞ്ഞാൽ", meaning: "Swing", emoji: "🛝" },
    { letter: "ഋ", phonetics: "r̥", word: "ഋഷി", meaning: "Sage", emoji: "🧘" },
    { letter: "എ", phonetics: "e", word: "എലി", meaning: "Mouse", emoji: "🐭" },
    { letter: "ഏ", phonetics: "ē", word: "ഏണി", meaning: "Ladder", emoji: "🪜" },
    { letter: "ഐ", phonetics: "ai", word: "ഐസ്", meaning: "Ice", emoji: "🧊" },
    { letter: "ഒ", phonetics: "o", word: "ഒട്ടകം", meaning: "Camel", emoji: "🐪" },
    { letter: "ഓ", phonetics: "ō", word: "ഓണം", meaning: "Onam", emoji: "🌼" },
    { letter: "ഔ", phonetics: "au", word: "ഔഷധം", meaning: "Medicine", emoji: "💊" },
    { letter: "അം", phonetics: "aṁ", word: "അംബുജം", meaning: "Lotus", emoji: "🪷" },
    { letter: "അഃ", phonetics: "aḥ", word: "ദുഃഖം", meaning: "Sorrow", emoji: "😢" },
  ],
  consonants: [
    // ക-വർഗ്ഗം
    { letter: "ക", phonetics: "ka", word: "കമലം", meaning: "Lotus", emoji: "🪷" },
    { letter: "ഖ", phonetics: "kha", word: "ഖനി", meaning: "Mine", emoji: "⛏️" },
    { letter: "ഗ", phonetics: "ga", word: "ഗജം", meaning: "Elephant", emoji: "🐘" },
    { letter: "ഘ", phonetics: "gha", word: "ഘടികാരം", meaning: "Clock", emoji: "⏰" },
    { letter: "ങ", phonetics: "ṅa", word: "മാങ്ങ", meaning: "Mango", emoji: "🥭" },
    // ച-വർഗ്ഗം
    { letter: "ച", phonetics: "ca", word: "ചന്ദ്രൻ", meaning: "Moon", emoji: "🌙" },
    { letter: "ഛ", phonetics: "cha", word: "ഛായ", meaning: "Shadow", emoji: "👥" },
    { letter: "ജ", phonetics: "ja", word: "ജലം", meaning: "Water", emoji: "💧" },
    { letter: "ഝ", phonetics: "jha", word: "ഝഷം", meaning: "Fish", emoji: "🐟" },
    { letter: "ഞ", phonetics: "ña", word: "ഞണ്ട്", meaning: "Crab", emoji: "🦀" },
    // ട-വർഗ്ഗം
    { letter: "ട", phonetics: "ṭa", word: "ടാക്സി", meaning: "Taxi", emoji: "🚕" },
    { letter: "ഠ", phonetics: "ṭha", word: "മിഠായി", meaning: "Candy", emoji: "🍬" },
    { letter: "ഡ", phonetics: "ḍa", word: "ഡ്രം", meaning: "Drum", emoji: "🥁" },
    { letter: "ഢ", phonetics: "ḍha", word: "മൂഢൻ", meaning: "Foolish person", emoji: "🤦" },
    { letter: "ണ", phonetics: "ṇa", word: "മണി", meaning: "Bell", emoji: "🔔" },
    // ത-വർഗ്ഗം
    { letter: "ത", phonetics: "ta", word: "തവള", meaning: "Frog", emoji: "🐸" },
    { letter: "ഥ", phonetics: "tha", word: "കഥ", meaning: "Story", emoji: "📖" },
    { letter: "ദ", phonetics: "da", word: "ദീപം", meaning: "Lamp", emoji: "🪔" },
    { letter: "ധ", phonetics: "dha", word: "ധനുസ്സ്", meaning: "Bow", emoji: "🏹" },
    { letter: "ന", phonetics: "na", word: "നക്ഷത്രം", meaning: "Star", emoji: "⭐" },
    // പ-വർഗ്ഗം
    { letter: "പ", phonetics: "pa", word: "പൂമ്പാറ്റ", meaning: "Butterfly", emoji: "🦋" },
    { letter: "ഫ", phonetics: "pha", word: "ഫലം", meaning: "Fruit", emoji: "🍎" },
    { letter: "ബ", phonetics: "ba", word: "ബസ്", meaning: "Bus", emoji: "🚌" },
    { letter: "ഭ", phonetics: "bha", word: "ഭൂമി", meaning: "Earth", emoji: "🌍" },
    { letter: "മ", phonetics: "ma", word: "മഴ", meaning: "Rain", emoji: "🌧️" },
    // മധ്യമങ്ങൾ
    { letter: "യ", phonetics: "ya", word: "യാത്ര", meaning: "Journey", emoji: "🧳" },
    { letter: "ര", phonetics: "ra", word: "രാത്രി", meaning: "Night", emoji: "🌃" },
    { letter: "ല", phonetics: "la", word: "ലഡ്ഡു", meaning: "Laddu", emoji: "🟡" },
    { letter: "വ", phonetics: "va", word: "വഞ്ചി", meaning: "Boat", emoji: "⛵" },
    // ഊഷ്മാക്കളും ഘോഷിയും
    { letter: "ശ", phonetics: "śa", word: "ശംഖ്", meaning: "Conch", emoji: "🐚" },
    { letter: "ഷ", phonetics: "ṣa", word: "കഷായം", meaning: "Herbal medicine", emoji: "🍵" },
    { letter: "സ", phonetics: "sa", word: "സൂര്യൻ", meaning: "Sun", emoji: "☀️" },
    { letter: "ഹ", phonetics: "ha", word: "ഹംസം", meaning: "Swan", emoji: "🦢" },
    // ദ്രാവിഡ വ്യഞ്ജനങ്ങൾ
    { letter: "ള", phonetics: "ḷa", word: "കിളി", meaning: "Bird", emoji: "🐦" },
    { letter: "ഴ", phonetics: "ḻa", word: "മഴവില്ല്", meaning: "Rainbow", emoji: "🌈" },
    { letter: "റ", phonetics: "ṟa", word: "റബർ", meaning: "Rubber", emoji: "🌳" },
  ],
  chillu: [
    { letter: "ൺ", phonetics: "ṇ", word: "കൺമണി", meaning: "Apple of the eye", emoji: "👁️" },
    { letter: "ൻ", phonetics: "n", word: "പാൻ", meaning: "Pan", emoji: "🍳" },
    { letter: "ർ", phonetics: "r", word: "കാർ", meaning: "Car", emoji: "🚗" },
    { letter: "ൽ", phonetics: "l", word: "പാൽ", meaning: "Milk", emoji: "🥛" },
    { letter: "ൾ", phonetics: "ḷ", word: "ആൾ", meaning: "Person", emoji: "🧍" },
  ],
};

const CATEGORIES = [
  { id: "vowels", label: "സ്വരാക്ഷരം" },
  { id: "consonants", label: "വ്യഞ്ജനാക്ഷരം" },
  { id: "chillu", label: "ചില്ലക്ഷരം" },
];

function HighlightedWord({ word, targetLetter }) {
  const normalizedWord = word.normalize("NFC");
  const normalizedTarget = targetLetter.normalize("NFC");
  const idx = normalizedWord.indexOf(normalizedTarget);

  if (idx === -1) {
    return <span className="font-bold text-slate-900">{word}</span>;
  }

  return (
    <span className="font-bold">
      <span className="text-slate-900">{normalizedWord.slice(0, idx)}</span>
      <span className="text-pink-600">
        {normalizedWord.slice(idx, idx + normalizedTarget.length)}
      </span>
      <span className="text-slate-900">
        {normalizedWord.slice(idx + normalizedTarget.length)}
      </span>
    </span>
  );
}

function TracingPad({ letter, onClose }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);

  const getPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const startDraw = (e) => {
    drawingRef.current = true;
    const ctx = canvasRef.current.getContext("2d");
    const { x, y } = getPos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e) => {
    if (!drawingRef.current) return;
    e.preventDefault();
    const ctx = canvasRef.current.getContext("2d");
    const { x, y } = getPos(e);
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#1E3A8A";
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDraw = () => {
    drawingRef.current = false;
  };

  const clearCanvas = () => {
    const ctx = canvasRef.current.getContext("2d");
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
  };

  useEffect(() => {
    clearCanvas();
  }, [letter]);

  return (
    <div className="w-full max-w-[300px] bg-white rounded-2xl border-2 border-amber-300 p-2.5 space-y-2 shadow-md">
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="text-[11px] font-extrabold text-blue-950">
          ✏️ Write &ldquo;{letter}&rdquo;
        </span>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={clearCanvas}
            className="px-2.5 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-0.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-[11px] font-bold text-rose-700"
          >
            Done
          </button>
        </div>
      </div>

      <div className="relative flex items-center justify-center bg-[#FDF6E3] border-2 border-dashed border-amber-300 rounded-xl overflow-hidden touch-none">
        <span
          aria-hidden="true"
          className="absolute text-[128px] leading-none font-black text-amber-900/15 select-none pointer-events-none"
        >
          {letter}
        </span>
        <canvas
          ref={canvasRef}
          width={280}
          height={180}
          onMouseDown={startDraw}
          onMouseMove={draw}
          onMouseUp={stopDraw}
          onMouseLeave={stopDraw}
          onTouchStart={startDraw}
          onTouchMove={draw}
          onTouchEnd={stopDraw}
          className="relative z-10 w-full h-[180px] cursor-crosshair"
        />
      </div>
    </div>
  );
}

export default function FlashcardTrainer({ onFlagDifficult }) {
  const [category, setCategory] = useState("vowels");
  const [index, setIndex] = useState(0);
  const [viewMode, setViewMode] = useState("split"); // "split" | "flip"
  const [isFlipped, setIsFlipped] = useState(false);
  const [showTrace, setShowTrace] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const playRequestIdRef = useRef(0);

  const items = CARD_DATA[category];
  const current = items[index % items.length];

  const speak = async (text, slow = false) => {
    if (!text) return;
    const reqId = ++playRequestIdRef.current;
    setAudioPlaying(true);
    try {
      await playMalayalamAudio(text, slow, () => {
        if (playRequestIdRef.current === reqId) {
          setAudioPlaying(false);
        }
      });
    } catch {
      if (playRequestIdRef.current === reqId) {
        setAudioPlaying(false);
      }
    } finally {
      // Safety reset in case onEnded doesn't fire
      setTimeout(() => {
        if (playRequestIdRef.current === reqId) {
          setAudioPlaying(false);
        }
      }, 4000);
    }
  };

  // Call speak() synchronously inside click handlers so browsers never block autoplay
  const handleCategoryChange = (catId) => {
    const nextList = CARD_DATA[catId];
    const nextCard = nextList[0];
    setCategory(catId);
    setIndex(0);
    setIsFlipped(false);
    setShowTrace(false);
    speak(nextCard.word, false);
  };

  const goPrev = () => {
    const nextIdx = (index - 1 + items.length) % items.length;
    const nextCard = items[nextIdx];
    setIndex(nextIdx);
    setIsFlipped(false);
    setShowTrace(false);
    speak(nextCard.word, false);
  };

  const goNext = () => {
    const nextIdx = (index + 1) % items.length;
    const nextCard = items[nextIdx];
    setIndex(nextIdx);
    setIsFlipped(false);
    setShowTrace(false);
    speak(nextCard.word, false);
  };

  return (
    <div className="space-y-5">
      <style>{`
        .vm-flip-scene { perspective: 1000px; }
        .vm-flip-inner {
          transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
          transform-style: preserve-3d;
        }
        .vm-flip-inner.flipped { transform: rotateY(180deg); }
        .vm-flip-face { backface-visibility: hidden; }
        .vm-flip-back { transform: rotateY(180deg); }
      `}</style>

      {/* Top Controls */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div>
          <h2 className="text-base font-bold text-blue-950">
            Interactive Malayalam Letter Cards
          </h2>
          <p className="text-xs text-slate-500">
            Card {(index % items.length) + 1} of {items.length} — switches pronounce the word automatically.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl text-xs font-bold">
          <button
            type="button"
            onClick={() => setViewMode("split")}
            className={`px-3 py-1.5 rounded-lg transition ${
              viewMode === "split"
                ? "bg-blue-900 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Split View
          </button>
          <button
            type="button"
            onClick={() => {
              setViewMode("flip");
              setIsFlipped(false);
              setShowTrace(false);
            }}
            className={`px-3 py-1.5 rounded-lg transition ${
              viewMode === "flip"
                ? "bg-blue-900 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Flip Card
          </button>
        </div>
      </section>

      {/* Main Card Area */}
      {viewMode === "split" ? (
        <section className="rounded-3xl overflow-hidden shadow-md border-2 border-blue-300 bg-sky-400">
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y-2 md:divide-y-0 md:divide-x-2 divide-white/40">
            {/* Left Panel: Big Letter OR Tracing Pad directly above the Pencil Icon */}
            <div className="relative bg-gradient-to-br from-sky-400 to-blue-500 p-6 sm:p-8 flex flex-col items-center justify-between min-h-[320px]">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous letter"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/25 hover:bg-white/40 text-white font-black text-xl flex items-center justify-center transition z-20"
              >
                ‹
              </button>

              <button
                type="button"
                onClick={goNext}
                aria-label="Next letter"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/25 hover:bg-white/40 text-white font-black text-xl flex items-center justify-center transition z-20"
              >
                ›
              </button>

              <div className="flex-1 flex items-center justify-center w-full px-8">
                {showTrace ? (
                  <TracingPad
                    letter={current.letter}
                    onClose={() => setShowTrace(false)}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => speak(current.letter, false)}
                    className="text-[110px] sm:text-[130px] leading-none font-black text-white drop-shadow-md hover:scale-105 active:scale-95 transition cursor-pointer"
                    title="Tap to hear letter"
                  >
                    {current.letter}
                  </button>
                )}
              </div>

              <div className="w-full flex items-center justify-between pt-4 px-2">
                <span className="px-4 py-1.5 rounded-full border-2 border-dashed border-white/80 bg-blue-900/25 text-white text-xs font-extrabold">
                  Phonetics: {current.phonetics}
                </span>

                <button
                  type="button"
                  onClick={() => setShowTrace((v) => !v)}
                  title={showTrace ? "Hide writing pad" : "Write this letter"}
                  className={`w-11 h-11 rounded-2xl text-xl flex items-center justify-center border-2 border-white shadow-sm transition ${
                    showTrace
                      ? "bg-white text-blue-900 ring-4 ring-amber-300"
                      : "bg-amber-300 hover:bg-amber-200 text-slate-900"
                  }`}
                >
                  ✏️
                </button>
              </div>
            </div>

            {/* Right Panel: Picture + Highlighted Word + Ear Audio */}
            <div className="relative bg-gradient-to-br from-indigo-400 to-blue-500 p-6 sm:p-8 flex flex-col items-center justify-between min-h-[320px]">
              <button
                type="button"
                onClick={() => speak(current.word, false)}
                className="mt-2 w-36 h-36 sm:w-40 sm:h-40 rounded-3xl bg-white/25 backdrop-blur-sm border-2 border-white/50 flex items-center justify-center text-[84px] sm:text-[96px] shadow-inner hover:scale-105 active:scale-95 transition cursor-pointer"
                title="Tap to hear word"
              >
                {current.emoji}
              </button>

              <div className="text-center space-y-0.5 mt-3">
                <p className="text-4xl font-black bg-white/95 px-5 py-1.5 rounded-2xl shadow-sm inline-block">
                  <HighlightedWord word={current.word} targetLetter={current.letter} />
                </p>
                <p className="text-xs font-bold text-white/90 pt-1">{current.meaning}</p>
              </div>

              <div className="w-full flex items-center justify-between pt-3 px-2">
                <button
                  type="button"
                  onClick={() => speak(current.word, true)}
                  disabled={audioPlaying}
                  title="Listen slowly"
                  className="w-11 h-11 rounded-2xl bg-amber-300 hover:bg-amber-200 text-slate-900 text-xl flex items-center justify-center border-2 border-white shadow-sm transition"
                >
                  👂
                </button>

                {onFlagDifficult && (
                  <button
                    type="button"
                    onClick={() => onFlagDifficult(current.letter)}
                    className="px-3 py-1.5 rounded-xl bg-white/90 hover:bg-rose-50 text-rose-700 text-xs font-bold border border-rose-200 transition"
                  >
                    + Flag Difficult
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Category Tabs */}
          <div className="grid grid-cols-3 bg-blue-800 text-white text-xs sm:text-sm font-extrabold">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryChange(cat.id)}
                className={`py-3.5 transition ${
                  category === cat.id
                    ? "bg-sky-300 text-blue-950 shadow-inner"
                    : "hover:bg-blue-700 text-white/90"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </section>
      ) : (
        /* 3D Flip Flashcard Mode */
        <section className="space-y-4">
          <div className="flex flex-col items-center">
            {showTrace ? (
              <div className="mb-2">
                <TracingPad
                  letter={current.letter}
                  onClose={() => setShowTrace(false)}
                />
              </div>
            ) : (
              <div className="vm-flip-scene w-full max-w-sm h-[360px]">
                <div
                  onClick={() => {
                    const nextFlip = !isFlipped;
                    setIsFlipped(nextFlip);
                    speak(nextFlip ? current.word : current.letter, false);
                  }}
                  className={`vm-flip-inner relative w-full h-full cursor-pointer ${
                    isFlipped ? "flipped" : ""
                  }`}
                >
                  {/* Front Face */}
                  <div className="vm-flip-face absolute inset-0 rounded-3xl bg-white border-4 border-amber-300 shadow-lg flex flex-col items-center justify-center p-6">
                    <span className="text-[140px] leading-none font-black text-slate-700">
                      {current.letter}
                    </span>
                    <span className="mt-4 px-4 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
                      Phonetics: {current.phonetics}
                    </span>
                    <span className="mt-3 text-xs font-semibold text-slate-400">
                      Tap card to flip →
                    </span>
                  </div>

                  {/* Back Face */}
                  <div className="vm-flip-face vm-flip-back absolute inset-0 rounded-3xl bg-white border-4 border-pink-300 shadow-lg flex flex-col items-center justify-center p-6 gap-4">
                    <div className="text-[110px] leading-none">{current.emoji}</div>
                    <p className="text-4xl font-black">
                      <HighlightedWord word={current.word} targetLetter={current.letter} />
                    </p>
                    <p className="text-xs font-bold text-slate-500">{current.meaning}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
              <button
                type="button"
                onClick={goPrev}
                className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                ← Previous
              </button>
              <button
                type="button"
                onClick={() => speak(current.word, true)}
                className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold"
              >
                👂 Listen
              </button>
              <button
                type="button"
                onClick={() => setShowTrace((v) => !v)}
                className={`px-4 py-2 rounded-xl border text-xs font-bold transition ${
                  showTrace
                    ? "bg-amber-300 border-amber-500 text-amber-950"
                    : "bg-white border-amber-300 text-amber-900 hover:bg-amber-50"
                }`}
              >
                ✏️ {showTrace ? "Hide Pad" : "Write"}
              </button>
              <button
                type="button"
                onClick={goNext}
                className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                Next →
              </button>
            </div>
          </div>

          {/* Category Tabs */}
          <div className="grid grid-cols-3 rounded-2xl overflow-hidden bg-blue-800 text-white text-xs sm:text-sm font-extrabold shadow-sm">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryChange(cat.id)}
                className={`py-3 transition ${
                  category === cat.id
                    ? "bg-sky-300 text-blue-950"
                    : "hover:bg-blue-700 text-white/90"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}