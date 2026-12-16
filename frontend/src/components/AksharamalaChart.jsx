import { useRef, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

const SWARANGAL = [
  "അ", "ആ", "ഇ", "ഈ", "ഉ", "ഊ", "ഋ", "എ", "ഏ", "ഐ", "ഒ", "ഓ", "ഔ", "അം", "അഃ",
];

const VYANJANANGAL = [
  "ക", "ഖ", "ഗ", "ഘ", "ങ",
  "ച", "ഛ", "ജ", "ഝ", "ഞ",
  "ട", "ഠ", "ഡ", "ഢ", "ണ",
  "ത", "ഥ", "ദ", "ധ", "ന",
  "പ", "ഫ", "ബ", "ഭ", "മ",
  "യ", "ര", "ല", "വ",
  "ശ", "ഷ", "സ", "ഹ",
  "ള", "ഴ", "റ",
];

const CHILLAKSHARANGAL = ["ൺ", "ൻ", "ർ", "ൽ", "ൾ", "ൿ"];

const KOOTTAKSHARANGAL = [
  "ക്ക", "ങ്ങ", "ച്ച", "ഞ്ഞ", "ട്ട", "ണ്ണ",
  "ത്ത", "ദ്ദ", "ന്ന", "പ്പ", "മ്മ", "യ്യ",
  "ല്ല", "ള്ള", "ക്ഷ", "ജ്ഞ", "ന്ത്ര", "ദ്യ",
  "സ്ക", "മ്പ", "ന്ത", "ങ്ക", "ഞ്ച", "ണ്ട",
];

const VOWEL_SIGNS = [
  { sign: "", label: "അ (Base)" },
  { sign: "ാ", label: "ആ (ാ)" },
  { sign: "ി", label: "ഇ (ി)" },
  { sign: "ീ", label: "ഈ (ീ)" },
  { sign: "ു", label: "ഉ (ു)" },
  { sign: "ൂ", label: "ഊ (ൂ)" },
  { sign: "ൃ", label: "ഋ (ൃ)" },
  { sign: "െ", label: "എ (െ)" },
  { sign: "േ", label: "ഏ (േ)" },
  { sign: "ൈ", label: "ഐ (ൈ)" },
  { sign: "ൊ", label: "ഒ (ൊ)" },
  { sign: "ോ", label: "ഓ (ോ)" },
  { sign: "ൌ", label: "ഔ (ൌ)" },
];

const CONFUSABLE_PAIRS = [
  { pair: ["ന", "ത"], note: "Loop direction & base curve" },
  { pair: ["പ", "വ"], note: "Open top vs. closed loop" },
  { pair: ["ര", "റ"], note: "Single arch vs. rounded base" },
  { pair: ["ള", "ഴ"], note: "Retroflex lateral vs. approximant" },
  { pair: ["ഞ", "ണ"], note: "Palatal nasal vs. retroflex nasal" },
  { pair: ["ഘ", "ഢ"], note: "Aspirated velar vs. retroflex" },
];

export default function AksharamalaChart({ onFlagDifficult }) {
  const [category, setCategory] = useState("consonants");
  const [selectedBase, setSelectedBase] = useState("ക");
  const [slowAudio, setSlowAudio] = useState(false);
  const [activeChar, setActiveChar] = useState("");
  const [flaggedToast, setFlaggedToast] = useState("");
  const audioRef = useRef(null);

  const playSound = async (textToSpeak, forceSlow = null) => {
    if (!textToSpeak) return;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setActiveChar(textToSpeak);
    const useSlow = forceSlow !== null ? forceSlow : slowAudio;
    try {
      const res = await fetch(`${API_BASE}/tts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: textToSpeak, slow: useSlow }),
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        URL.revokeObjectURL(url);
        setActiveChar("");
      };
      await audio.play();
    } catch {
      setActiveChar("");
    }
  };

  const handleFlag = async (grapheme) => {
    if (!onFlagDifficult) return;
    await onFlagDifficult(grapheme);
    setFlaggedToast(`Added "${grapheme}" to your Difficult Units Revision Drill.`);
    setTimeout(() => setFlaggedToast(""), 2500);
  };

  const getActiveList = () => {
    if (category === "vowels") return SWARANGAL;
    if (category === "chillu") return CHILLAKSHARANGAL;
    if (category === "conjuncts") return KOOTTAKSHARANGAL;
    return VYANJANANGAL;
  };

  const showMatraBuilder = category === "consonants" || category === "conjuncts";

  return (
    <div className="space-y-6">
      {/* Header & Category Tabs */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-blue-950">
              Malayalam Aksharamala &amp; Phonetics Explorer
            </h2>
            <p className="text-xs text-slate-500">
              Tap any letter or conjunct to hear its pronunciation and explore vowel-sign combinations.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSlowAudio(!slowAudio)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
              slowAudio
                ? "bg-amber-600 text-white border-amber-600"
                : "bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100"
            }`}
          >
            {slowAudio ? "🐢 Slow Audio: ON" : "🔊 Normal Audio Speed"}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: "vowels", label: "Swarangal (സ്വരങ്ങൾ)" },
            { id: "consonants", label: "Vyanjanangal (വ്യഞ്ജനങ്ങൾ)" },
            { id: "chillu", label: "Chillu (ചില്ലക്ഷരങ്ങൾ)" },
            { id: "conjuncts", label: "Conjuncts (കൂട്ടക്ഷരങ്ങൾ)" },
            { id: "confusable", label: "Confusable Pairs" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                category === tab.id
                  ? "bg-blue-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {flaggedToast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-2.5 rounded-xl text-xs font-semibold">
          {flaggedToast}
        </div>
      )}

      {/* Confusable Letter Pairs View */}
      {category === "confusable" ? (
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              Visually Similar &amp; Commonly Confused Malayalam Pairs
            </h3>
            <p className="text-xs text-slate-500">
              Tap each letter side by side to compare sound and visual shape.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {CONFUSABLE_PAIRS.map((item, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
              >
                <div className="flex items-center justify-center gap-4">
                  {item.pair.map((letter) => (
                    <div key={letter} className="flex flex-col items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => playSound(letter)}
                        className={`w-20 h-20 rounded-2xl bg-white border-2 border-blue-200 text-4xl font-bold text-blue-950 shadow-sm hover:scale-105 transition ${
                          activeChar === letter ? "ring-4 ring-blue-300" : ""
                        }`}
                      >
                        {letter}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFlag(letter)}
                        className="text-[11px] font-semibold text-slate-500 hover:text-rose-700"
                      >
                        + Flag
                      </button>
                    </div>
                  ))}
                </div>
                <p className="text-center text-xs font-medium text-slate-600">{item.note}</p>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <>
          {/* Main Character Grid */}
          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-9 gap-3">
              {getActiveList().map((char) => {
                const isSelected = showMatraBuilder && selectedBase === char;
                return (
                  <div key={char} className="flex flex-col items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (showMatraBuilder) setSelectedBase(char);
                        playSound(char);
                      }}
                      className={`w-full py-3 rounded-2xl border-2 text-2xl sm:text-3xl font-bold transition ${
                        isSelected
                          ? "bg-blue-900 text-white border-blue-900 shadow-sm"
                          : "bg-slate-50 hover:bg-blue-50 text-slate-900 border-slate-200"
                      } ${activeChar === char ? "ring-4 ring-amber-300" : ""}`}
                    >
                      {char}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFlag(char)}
                      className="text-[10px] font-semibold text-slate-400 hover:text-rose-700"
                    >
                      + Flag
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Interactive Vowel-Sign (ചിഹ്നങ്ങൾ) Combination Builder */}
          {showMatraBuilder && (
            <section className="bg-[#FDF6E3] rounded-2xl shadow-sm border border-amber-200 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-blue-950">
                    Vowel-Sign (ചിഹ്നങ്ങൾ) Combinations for &ldquo;{selectedBase}&rdquo;
                  </h3>
                  <p className="text-xs text-slate-600">
                    Tap any syllable block below to hear how vowel signs modify the base sound.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 gap-3">
                {VOWEL_SIGNS.map((item) => {
                  const combined = `${selectedBase}${item.sign}`;
                  return (
                    <div key={item.label} className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        onClick={() => playSound(combined)}
                        className={`w-full py-3 rounded-xl bg-white border-2 border-amber-300 text-2xl sm:text-3xl font-bold text-slate-950 hover:scale-105 transition ${
                          activeChar === combined ? "ring-4 ring-blue-300" : ""
                        }`}
                      >
                        {combined}
                      </button>
                      <span className="text-[11px] font-semibold text-slate-600">{item.label}</span>
                      <button
                        type="button"
                        onClick={() => handleFlag(combined)}
                        className="text-[10px] font-semibold text-rose-700 hover:underline"
                      >
                        + Flag
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}