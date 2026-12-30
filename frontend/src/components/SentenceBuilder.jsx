import { useEffect, useMemo, useState } from "react";
import { playMalayalamAudio } from "../lib/audioPlayer";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

const SENTENCE_SETS = [
  {
    id: "set-1",
    title: "സെറ്റ് 1: ലളിതമായ വാക്യങ്ങൾ",
    subtitle: "തുടക്കക്കാർക്കുള്ള ചെറിയ വാക്യങ്ങൾ",
    badge: "എളുപ്പം",
    color: "bg-sky-50 border-sky-300 text-sky-950",
    sentences: [
      "അമ്മ പാൽ തന്നു.",
      "ഞാൻ സ്കൂളിൽ പോയി.",
      "അവൻ പുസ്തകം വായിച്ചു.",
      "പൂച്ച പാൽ കുടിച്ചു.",
      "കിളി പാട്ട് പാടി.",
      "മഴ പെയ്തു തുടങ്ങി.",
      "കുട്ടി നന്നായി ചിരിച്ചു.",
      "അച്ഛൻ വീട്ടിൽ വന്നു.",
      "ആന വെള്ളം കുടിച്ചു.",
      "സൂര്യൻ രാവിലെ ഉദിച്ചു.",
    ],
  },
  {
    id: "set-2",
    title: "സെറ്റ് 2: വീടും കുടുംബവും",
    subtitle: "ദൈനംദിന വീട്ടുകാര്യങ്ങൾ",
    badge: "ലളിതം",
    color: "bg-emerald-50 border-emerald-300 text-emerald-950",
    sentences: [
      "അമ്മ രുചിയുള്ള ചോറ് വിളമ്പി.",
      "ചേച്ചി മുറ്റം നന്നായി തൂത്തു.",
      "അനിയൻ പന്ത് എടുത്തു കളിച്ചു.",
      "മുത്തശ്ശി എനിക്ക് കഥ പറഞ്ഞു.",
      "അച്ഛൻ കടയിൽ നിന്നും പഴം വാങ്ങി.",
      "ഞങ്ങൾ ഒരുമിച്ച് ഭക്ഷണം കഴിച്ചു.",
      "ചേട്ടൻ സൈക്കിൾ ശ്രദ്ധയോടെ ഓടിച്ചു.",
      "അമ്മ പൂച്ചെടിക്ക് വെള്ളം ഒഴിച്ചു.",
      "രാത്രിയിൽ ഞങ്ങൾ നക്ഷത്രം കണ്ടു.",
      "വീട് എപ്പോഴും വൃത്തിയായി സൂക്ഷിക്കണം.",
    ],
  },
  {
    id: "set-3",
    title: "സെറ്റ് 3: സ്കൂളും പഠനവും",
    subtitle: "ക്ലാസ്മുറിയിലെ വാക്യങ്ങൾ",
    badge: "മീഡിയം",
    color: "bg-amber-50 border-amber-300 text-amber-950",
    sentences: [
      "ടീച്ചർ ബോർഡിൽ അക്ഷരങ്ങൾ എഴുതി.",
      "കുട്ടികൾ ക്ലാസ്സിൽ ശ്രദ്ധയോടെ ഇരുന്നു.",
      "എനിക്ക് മലയാളം വായിക്കാൻ ഇഷ്ടമാണ്.",
      "ഞങ്ങൾ ബാഗിൽ പുസ്തകങ്ങൾ വെച്ചു.",
      "കൂട്ടുകാരൻ എനിക്ക് പെൻസിൽ തന്നു.",
      "ലൈബ്രറിയിൽ നിന്ന് പുതിയ പുസ്തകം എടുത്തു.",
      "എല്ലാവരും ചേർന്ന് പ്രാർത്ഥന ചൊല്ലി.",
      "പരീക്ഷയ്ക്ക് ഞാൻ നന്നായി പഠിച്ചു.",
      "ഉച്ചയ്ക്ക് ഞങ്ങൾ സ്കൂളിൽ നിന്ന് കളിച്ചു.",
      "ടീച്ചർ ഞങ്ങളുടെ പാഠം പരിശോധിച്ചു.",
    ],
  },
  {
    id: "set-4",
    title: "സെറ്റ് 4: പ്രകൃതിയും മൃഗങ്ങളും",
    subtitle: "കാടും പൂക്കളും ജീവികളും",
    badge: "മീഡിയം",
    color: "bg-purple-50 border-purple-300 text-purple-950",
    sentences: [
      "മാനത്ത് മനോഹരമായ മഴവില്ല് വിരിഞ്ഞു.",
      "തോട്ടത്തിൽ ചുവന്ന പൂക്കൾ വിടർന്നു.",
      "കുയിൽ മാവിൽ ഇരുന്ന് പാടി.",
      "പശു പച്ചയായ പുല്ല് തിന്നു.",
      "മത്സ്യം കുളത്തിൽ വേഗം നീന്തി.",
      "കാറ്റത്ത് വലിയ മരങ്ങൾ ആടി.",
      "പൂമ്പാറ്റ പൂക്കളിൽ നിന്ന് തേൻ കുടിച്ചു.",
      "മുയൽ കാട്ടിലൂടെ ചാടി ഓടി.",
      "നീലാകാശത്ത് വെളുത്ത മേഘങ്ങൾ ഒഴുകി.",
      "നദിയിലൂടെ തണുത്ത വെള്ളം ഒഴുകുന്നു.",
    ],
  },
  {
    id: "set-5",
    title: "സെറ്റ് 5: നല്ല ശീലങ്ങൾ",
    subtitle: "ജീവിതത്തിലെ നല്ല പാഠങ്ങൾ",
    badge: "രസകരം",
    color: "bg-pink-50 border-pink-300 text-pink-950",
    sentences: [
      "രാവിലെ നേരത്തെ എഴുന്നേറ്റ് പല്ല് തേക്കണം.",
      "ഭക്ഷണത്തിന് മുമ്പ് കൈകൾ കഴുകണം.",
      "മുതിർന്നവരെ എപ്പോഴും ബഹുമാനിക്കണം.",
      "കൂട്ടുകാരെ നമ്മൾ സന്തോഷത്തോടെ സഹായിക്കണം.",
      "സത്യം പറയുന്നത് നല്ല ശീലമാണ്.",
      "ദിവസവും ധാരാളം ശുദ്ധജലം കുടിക്കണം.",
      "മാലിന്യം ശരിയായ സ്ഥലത്ത് നിക്ഷേപിക്കണം.",
      "പുസ്തകങ്ങൾ കീറാതെ സൂക്ഷിച്ച് ഉപയോഗിക്കണം.",
      "എല്ലാ ദിവസവും അൽപ്പം വ്യായാമം ചെയ്യണം.",
      "ചെടികൾ നട്ടുപിടിപ്പിച്ച് പ്രകൃതിയെ സംരക്ഷിക്കണം.",
    ],
  },
  {
    id: "set-6",
    title: "സെറ്റ് 6: കൂട്ടക്ഷര ചലഞ്ച്",
    subtitle: "കുറച്ചുകൂടി വലിയ വാക്കുകൾ",
    badge: "ചലഞ്ച്",
    color: "bg-indigo-50 border-indigo-300 text-indigo-950",
    sentences: [
      "വിദ്യാർത്ഥികൾ സന്തോഷത്തോടെ വിദ്യാലയത്തിൽ എത്തി.",
      "കേരളം പച്ചപ്പുള്ള മനോഹരമായ നാടാണ്.",
      "ശ്രദ്ധയോടെ വായിച്ചാൽ അക്ഷരങ്ങൾ വേഗം പഠിക്കാം.",
      "അച്ഛന്റെ കൂടെ ഞാൻ യാത്രയ്ക്ക് പോയി.",
      "പ്രഭാതത്തിൽ പക്ഷികൾ മധുരമായി പാടുന്നു.",
      "പുസ്തകശാലയിൽ ധാരാളം നല്ല പുസ്തകങ്ങളുണ്ട്.",
      "സ്നേഹത്തോടെ സംസാരിച്ചാൽ എല്ലാവരും ഇഷ്ടപ്പെടും.",
      "ആരോഗ്യത്തിന് പച്ചക്കറികൾ വളരെ അത്യാവശ്യമാണ്.",
      "സ്വാതന്ത്ര്യദിനത്തിൽ ഞങ്ങൾ പതാക ഉയർത്തി.",
      "വിജയം നേടാൻ നിരന്തരമായ പരിശ്രമം വേണം.",
    ],
  },
];

function stripPunctuation(word) {
  return word.replace(/[.,!?'"“”‘’]/g, "").trim();
}

function splitSentenceIntoWords(sentence) {
  return sentence.split(/\s+/).map(stripPunctuation).filter(Boolean);
}

function shuffleWords(words) {
  const arr = words.map((text, idx) => ({ id: `${idx}-${text}`, text }));
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.length > 1 && arr.every((item, idx) => item.text === words[idx])) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

function getScoreMessage(score, total) {
  if (score === total) return "അടിപൊളി! മുഴുവൻ മാർക്കും നേടി! നിങ്ങൾ സൂപ്പറാണ്! 🏆";
  if (score >= 8) return "വളരെ മിടുക്കൻ! ഇനിയും നന്നായി മുന്നേറാം! 🌟";
  if (score >= 5) return "കൊള്ളാം! നല്ല ശ്രമം, കുറച്ചുകൂടി പരിശീലിക്കാം! 👍";
  return "സാരമില്ല കൂട്ടുകാരാ! സെറ്റ് ആദ്യം മുതൽ ഒന്നുകൂടി ചെയ്തു പഠിച്ചാൽ തീർച്ചയായും ജയിക്കാം! 💪";
}

function formatDate(isoStr) {
  if (!isoStr) return "";
  try {
    return new Date(isoStr).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function SentenceBuilder({
  userId,
  onPracticeInReader,
  onProgressSaved,
}) {
  const [selectedSet, setSelectedSet] = useState(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [shuffledPool, setShuffledPool] = useState([]);
  const [pickedItems, setPickedItems] = useState([]);

  const [autoSpeak, setAutoSpeak] = useState(true);
  const [slowMode, setSlowMode] = useState(true);
  const [speaking, setSpeaking] = useState(false);

  const [checkedState, setCheckedState] = useState(null);
  const [results, setResults] = useState([]);
  const [finished, setFinished] = useState(false);
  const [startTime, setStartTime] = useState(Date.now());

  const [setStats, setSetStats] = useState({});
  const [recentSummaries, setRecentSummaries] = useState([]);
  const [recentMistakes, setRecentMistakes] = useState([]);
  const [loadingStats, setLoadingStats] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const [saveError, setSaveError] = useState("");

  const currentSentence = selectedSet ? selectedSet.sentences[questionIndex] : "";
  const targetWords = useMemo(
    () => (currentSentence ? splitSentenceIntoWords(currentSentence) : []),
    [currentSentence]
  );

  const fetchSavedProgress = async () => {
    if (!userId) return;
    setLoadingStats(true);
    try {
      const res = await fetch(
        `${API_BASE}/sentence-progress?user_id=${encodeURIComponent(userId)}`
      );
      const data = await res.json();
      if (res.ok) {
        setSetStats(data.set_stats || {});
        setRecentSummaries(data.recent_summaries || []);
        setRecentMistakes(data.recent_mistakes || []);
        setSaveError("");
      } else {
        setSaveError(data.error || "പഴയ മാർക്കുകൾ ലോഡ് ചെയ്യാൻ കഴിഞ്ഞില്ല.");
      }
    } catch {
      setSaveError("ബാക്കെൻഡ് സെർവറുമായി (port 5000) കണക്ട് ചെയ്യാൻ കഴിഞ്ഞില്ല.");
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    fetchSavedProgress();
  }, [userId]);

  const speakSentence = async (text, slow = slowMode) => {
    if (!text?.trim()) return;
    setSpeaking(true);
    try {
      await playMalayalamAudio(text, slow, () => setSpeaking(false));
    } catch {
      setSpeaking(false);
    }
  };

  useEffect(() => {
    if (!selectedSet || finished) return;
    const sentence = selectedSet.sentences[questionIndex];
    if (!sentence) return;

    const words = splitSentenceIntoWords(sentence);
    setShuffledPool(shuffleWords(words));
    setPickedItems([]);
    setCheckedState(null);
    setSaveStatus("");

    if (autoSpeak) {
      const timer = setTimeout(() => {
        speakSentence(sentence, slowMode);
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [selectedSet, questionIndex, finished]);

  const saveRecordToDb = async (payload) => {
    if (!userId) {
      setSaveStatus("error");
      setSaveError("User ID കണ്ടെത്താൻ കഴിഞ്ഞില്ല. വീണ്ടും ലോഗിൻ ചെയ്യൂ.");
      return false;
    }
    setSaveStatus("saving");
    setSaveError("");
    try {
      const res = await fetch(`${API_BASE}/sentence-progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, ...payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "ഡാറ്റാബേസിൽ സേവ് ആയില്ല.");
      }
      setSaveStatus("saved");
      if (onProgressSaved) onProgressSaved();
      return true;
    } catch (err) {
      setSaveStatus("error");
      setSaveError(err.message);
      return false;
    }
  };

  const startSet = (setObj) => {
    setSelectedSet(setObj);
    setQuestionIndex(0);
    setResults([]);
    setFinished(false);
    setCheckedState(null);
    setSaveStatus("");
    setSaveError("");
    setStartTime(Date.now());
  };

  const handleBackToSets = async () => {
    setSelectedSet(null);
    setFinished(false);
    await fetchSavedProgress();
  };

  const handlePickWord = (item) => {
    if (checkedState !== null) return;
    setPickedItems((prev) => [...prev, item]);
    setShuffledPool((prev) => prev.filter((p) => p.id !== item.id));
    playMalayalamAudio(item.text, slowMode).catch(() => {});
  };

  const handleRemoveWord = (item) => {
    if (checkedState !== null) return;
    setPickedItems((prev) => prev.filter((p) => p.id !== item.id));
    setShuffledPool((prev) => [...prev, item]);
  };

  const handleCheckAnswer = async () => {
    if (pickedItems.length !== targetWords.length || checkedState !== null) return;

    const isMatch = pickedItems.every((item, idx) => item.text === targetWords[idx]);
    const userAnswerText = pickedItems.map((i) => i.text).join(" ");
    setCheckedState(isMatch ? "correct" : "wrong");
    speakSentence(currentSentence, !isMatch);

    await saveRecordToDb({
      record_type: "question",
      set_id: selectedSet.id,
      set_title: selectedSet.title,
      question_index: questionIndex + 1,
      sentence_text: currentSentence,
      user_answer: userAnswerText,
      is_correct: isMatch,
      accuracy_score: isMatch ? 100 : 0,
      time_taken_sec: Math.max(1, Math.round((Date.now() - startTime) / 1000)),
    });
  };

  const handleNextQuestion = async () => {
    if (checkedState === null) return;

    const entry = {
      sentence: currentSentence,
      isCorrect: checkedState === "correct",
    };
    const updatedResults = [...results, entry];
    setResults(updatedResults);

    if (questionIndex + 1 >= selectedSet.sentences.length) {
      setFinished(true);
      const finalScore = updatedResults.filter((r) => r.isCorrect).length;
      const totalQ = selectedSet.sentences.length;
      const elapsedSec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
      const accuracy = Math.round((finalScore / totalQ) * 100);

      await saveRecordToDb({
        record_type: "summary",
        set_id: selectedSet.id,
        set_title: selectedSet.title,
        score: finalScore,
        total_questions: totalQ,
        accuracy_score: accuracy,
        time_taken_sec: elapsedSec,
        is_correct: finalScore === totalQ,
      });

      await fetchSavedProgress();
    } else {
      setQuestionIndex((idx) => idx + 1);
    }
  };

  const totalScore = results.filter((r) => r.isCorrect).length;

  // --- SCREEN 1: SETS + SAVED HISTORY ---
  if (!selectedSet) {
    return (
      <section className="bg-[#FDF6E3] rounded-3xl border-2 border-slate-200 p-6 space-y-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-black text-blue-950">
              വാക്കുകൾ ക്രമീകരിക്കുന്ന പരീക്ഷ (Sentence Builder Exam)
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-slate-600 mt-1">
              ഓരോ ചോദ്യത്തിന്റെയും ഉത്തരവും സെറ്റ് മാർക്കും Supabase ഡാറ്റാബേസിൽ തത്സമയം സേവ് ആകും.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setAutoSpeak((v) => !v)}
              className={`px-3.5 py-1.5 rounded-xl border text-xs font-extrabold transition ${
                autoSpeak
                  ? "bg-emerald-100 border-emerald-400 text-emerald-950"
                  : "bg-white border-slate-300 text-slate-600"
              }`}
            >
              {autoSpeak ? "🔊 Auto-Speak: ON" : "🔇 Auto-Speak: OFF"}
            </button>
            <button
              type="button"
              onClick={() => setSlowMode((v) => !v)}
              className={`px-3.5 py-1.5 rounded-xl border text-xs font-extrabold transition ${
                slowMode
                  ? "bg-amber-100 border-amber-400 text-amber-950"
                  : "bg-white border-slate-300 text-slate-600"
              }`}
            >
              {slowMode ? "🐢 Slow Voice" : "⚡ Normal Voice"}
            </button>
          </div>
        </div>

        {saveError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
            ⚠️ {saveError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SENTENCE_SETS.map((s) => {
            const st = setStats[s.id];
            return (
              <div
                key={s.id}
                className={`rounded-2xl border-2 p-5 flex flex-col justify-between gap-4 shadow-xs ${s.color}`}
              >
                <div className="space-y-2">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/80 text-[11px] font-black border border-current/20">
                    {s.badge} • {s.sentences.length} ചോദ്യങ്ങൾ
                  </span>
                  <h3 className="text-lg font-black">{s.title}</h3>
                  <p className="text-xs font-semibold opacity-80">{s.subtitle}</p>

                  {st ? (
                    <div className="pt-2 flex flex-wrap gap-1.5 text-[11px] font-black">
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-300">
                        Best: {st.best_score}/{st.total_questions}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-white/90 text-slate-800 border border-slate-300">
                        Last: {st.last_score}/{st.total_questions}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-white/90 text-slate-700 border border-slate-200">
                        {st.attempts}×
                      </span>
                    </div>
                  ) : loadingStats ? (
                    <p className="text-[11px] font-semibold opacity-60">Loading score...</p>
                  ) : (
                    <p className="text-[11px] font-semibold opacity-60">ഇതുവരെ എഴുതിയിട്ടില്ല</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => startSet(s)}
                  className="w-full py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-sm font-black transition shadow-xs"
                >
                  {st ? "വീണ്ടും എഴുതാം →" : `Start Exam (${s.sentences.length} Qs) →`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Saved Recent Exam History (visible even after coming back from Reader) */}
        {recentSummaries.length > 0 && (
          <div className="bg-white/90 rounded-2xl border border-slate-200 p-4 space-y-2.5">
            <h3 className="text-sm font-black text-blue-950">
              📊 കഴിഞ്ഞ പരീക്ഷകളുടെ മാർക്കുകൾ
            </h3>
            <div className="space-y-1.5">
              {recentSummaries.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
                >
                  <span className="text-slate-800">{item.set_title}</span>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-900">
                      {item.score}/{item.total_questions} ({Math.round(Number(item.accuracy_score || 0))}%)
                    </span>
                    <span className="text-slate-400">{formatDate(item.created_at)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Saved Mistakes for Reader Practice */}
        {recentMistakes.length > 0 && (
          <div className="bg-rose-50/70 rounded-2xl border border-rose-200 p-4 space-y-2.5">
            <h3 className="text-sm font-black text-rose-900">
              🔁 മുമ്പ് തെറ്റിയ വാക്യങ്ങൾ (Reader-ൽ പരിശീലിക്കാം)
            </h3>
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {recentMistakes.slice(0, 6).map((m) => (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-rose-200 text-xs font-bold"
                >
                  <span className="text-rose-950">{m.sentence_text}</span>
                  {onPracticeInReader && (
                    <button
                      type="button"
                      onClick={() => onPracticeInReader(m.sentence_text)}
                      className="px-2.5 py-1 rounded-lg bg-blue-900 text-white text-[11px] font-bold hover:bg-blue-950"
                    >
                      Reader-ൽ പഠിക്കാം
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    );
  }

  // --- SCREEN 3: FINAL SCORE ---
  if (finished) {
    const total = selectedSet.sentences.length;
    const mistakeItems = results.filter((r) => !r.isCorrect);

    return (
      <section className="bg-[#FDF6E3] rounded-3xl border-2 border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="text-center space-y-3">
          <p className="text-xs font-black uppercase tracking-wider text-slate-500">
            {selectedSet.title} • പരീക്ഷ പൂർത്തിയായി!
          </p>
          <div className="inline-flex items-baseline gap-1 px-8 py-4 rounded-3xl bg-white border-4 border-emerald-400 shadow-md">
            <span className="text-5xl font-black text-emerald-700">{totalScore}</span>
            <span className="text-2xl font-black text-slate-400">/ {total}</span>
          </div>
          <p className="text-base sm:text-lg font-extrabold text-blue-950">
            {getScoreMessage(totalScore, total)}
          </p>

          {saveStatus === "saved" && (
            <p className="text-xs font-black text-emerald-700">
              ✅ മാർക്ക് ഡാറ്റാബേസിൽ സേവ് ചെയ്തു!
            </p>
          )}
          {saveStatus === "error" && (
            <p className="text-xs font-black text-rose-700">
              ⚠️ ഡാറ്റാബേസിൽ സേവ് ആയില്ല: {saveError}
            </p>
          )}
        </div>

        <div className="space-y-2.5">
          <h3 className="text-sm font-black text-slate-700">
            ചോദ്യങ്ങളുടെ വിവരണം ({totalScore} ശരി • {mistakeItems.length} തെറ്റ്)
          </h3>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {results.map((res, idx) => (
              <div
                key={`${res.sentence}-${idx}`}
                className={`p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2 text-sm font-bold ${
                  res.isCorrect
                    ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                    : "bg-rose-50 border-rose-200 text-rose-950"
                }`}
              >
                <span>
                  {res.isCorrect ? "✅" : "❌"} {idx + 1}. {res.sentence}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => speakSentence(res.sentence, true)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    🔊 കേൾക്കാം
                  </button>
                  {!res.isCorrect && onPracticeInReader && (
                    <button
                      type="button"
                      onClick={() => onPracticeInReader(res.sentence)}
                      className="px-2.5 py-1 rounded-lg bg-blue-900 text-white text-xs font-bold hover:bg-blue-950"
                    >
                      Reader-ൽ പഠിക്കാം
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => startSet(selectedSet)}
            className="px-6 py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-black"
          >
            🔁 ആദ്യം മുതൽ വീണ്ടും ചെയ്യാം
          </button>
          <button
            type="button"
            onClick={handleBackToSets}
            className="px-6 py-3 rounded-2xl bg-white border-2 border-slate-300 hover:bg-slate-100 text-slate-800 text-sm font-black"
          >
            മറ്റൊരു സെറ്റ് തിരഞ്ഞെടുക്കാം
          </button>
        </div>
      </section>
    );
  }

  // --- SCREEN 2: ACTIVE EXAM QUESTION ---
  const totalQ = selectedSet.sentences.length;
  const progressPct = Math.round(((questionIndex + 1) / totalQ) * 100);
  const currentScoreSoFar = results.filter((r) => r.isCorrect).length;

  return (
    <section className="bg-[#FDF6E3] rounded-3xl border-2 border-slate-200 p-6 space-y-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleBackToSets}
            className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            &larr; Sets
          </button>
          <div>
            <h2 className="text-lg font-black text-blue-950">{selectedSet.title}</h2>
            <p className="text-xs font-bold text-slate-500">
              ചോദ്യം {questionIndex + 1} / {totalQ} • മാർക്ക്: {currentScoreSoFar}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => speakSentence(currentSentence, false)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold transition ${
              speaking
                ? "bg-blue-100 border-blue-400 text-blue-950"
                : "bg-white border-blue-300 text-blue-900 hover:bg-blue-50"
            }`}
          >
            🔊 വീണ്ടും കേൾക്കാം
          </button>
          <button
            type="button"
            onClick={() => speakSentence(currentSentence, true)}
            className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 text-xs font-extrabold"
          >
            🐢 പതുക്കെ
          </button>
          <button
            type="button"
            onClick={() => setAutoSpeak((v) => !v)}
            className={`px-3 py-2 rounded-xl border text-xs font-bold ${
              autoSpeak
                ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                : "bg-white border-slate-300 text-slate-500"
            }`}
          >
            {autoSpeak ? "Auto: ON" : "Auto: OFF"}
          </button>
        </div>
      </div>

      <div className="w-full h-3 rounded-full bg-white border border-slate-200 overflow-hidden">
        <div
          className="h-full bg-blue-800 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <p className="text-sm font-bold text-slate-700 text-center">
        കേട്ട വാക്യം അനുസരിച്ച് താഴെയുള്ള വാക്കുകൾ ശരിയായ ക്രമത്തിൽ തൊട്ടു ചേർക്കുക:
      </p>

      <div
        className={`min-h-[96px] p-4 rounded-2xl border-2 border-dashed flex flex-wrap items-center justify-center gap-3 transition ${
          checkedState === "correct"
            ? "bg-emerald-50 border-emerald-500"
            : checkedState === "wrong"
            ? "bg-rose-50 border-rose-400"
            : "bg-white/95 border-slate-300"
        }`}
      >
        {pickedItems.length === 0 ? (
          <span className="text-sm font-semibold text-slate-400">
            താഴെയുള്ള വാക്കുകളിൽ തൊട്ട് ഇവിടെ വാക്യം ഉണ്ടാക്കൂ...
          </span>
        ) : (
          pickedItems.map((item) => (
            <button
              key={`picked-${item.id}`}
              type="button"
              disabled={checkedState !== null}
              onClick={() => handleRemoveWord(item)}
              className={`px-4 py-2.5 rounded-2xl bg-blue-900 text-white text-xl font-bold shadow-xs transition ${
                checkedState !== null
                  ? "cursor-default opacity-90"
                  : "hover:bg-rose-700 cursor-pointer"
              }`}
              title={checkedState === null ? "തിരിച്ചെടുക്കാൻ തൊടുക" : undefined}
            >
              {item.text}
            </button>
          ))
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 py-2">
        {shuffledPool.map((item) => (
          <button
            key={`pool-${item.id}`}
            type="button"
            disabled={checkedState !== null}
            onClick={() => handlePickWord(item)}
            className={`px-5 py-3 rounded-2xl bg-white border-2 border-indigo-200 text-indigo-950 text-xl font-bold shadow-xs transition ${
              checkedState !== null
                ? "opacity-50 cursor-default"
                : "hover:scale-105 hover:border-indigo-500 active:scale-95 cursor-pointer"
            }`}
          >
            {item.text}
          </button>
        ))}
      </div>

      {checkedState === "correct" && (
        <div className="p-3.5 rounded-2xl bg-emerald-100 border border-emerald-300 text-emerald-950 text-center text-sm font-black">
          ✅ ശരിയാണ്! മിടുക്കൻ: “{currentSentence}”
        </div>
      )}
      {checkedState === "wrong" && (
        <div className="p-3.5 rounded-2xl bg-rose-100 border border-rose-300 text-rose-950 text-center text-sm font-black space-y-1">
          <p>❌ തെറ്റായിപ്പോയി!</p>
          <p className="text-xs sm:text-sm font-bold text-rose-900">
            ശരിയായ വാക്യം: “{currentSentence}”
          </p>
        </div>
      )}

      {saveError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
          ⚠️ {saveError}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200/80">
        <span className="text-xs font-bold text-slate-500">
          {saveStatus === "saving"
            ? "⏳ സേവ് ചെയ്യുന്നു..."
            : saveStatus === "saved"
            ? "✅ സേവ് ആയി"
            : ""}
        </span>

        {checkedState === null ? (
          <button
            type="button"
            disabled={pickedItems.length !== targetWords.length}
            onClick={handleCheckAnswer}
            className="px-6 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 disabled:opacity-40 text-white text-sm font-black transition"
          >
            പരിശോധിക്കാം ✓
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNextQuestion}
            className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-black transition"
          >
            {questionIndex + 1 >= totalQ ? "മാർക്ക് കാണാം 🏆" : "അടുത്ത ചോദ്യം →"}
          </button>
        )}
      </div>
    </section>
  );
}