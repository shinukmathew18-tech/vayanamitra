import { useEffect, useState } from "react";
import AksharamalaChart from "./components/AksharamalaChart";
import ConnectionsPanel from "./components/ConnectionsPanel";
import DailySession from "./components/DailySession";
import DictationTrainer from "./components/DictationTrainer";
import ExerciseManager from "./components/ExerciseManager";
import FlashcardTrainer from "./components/FlashcardTrainer";
import LoginPage from "./components/LoginPage";
import ParentDashboard from "./components/ParentDashboard";
import ProgressDashboard from "./components/ProgressDashboard";
import RevisionTrainer from "./components/RevisionTrainer";
import RhymeTrainer from "./components/RhymeTrainer";
import SentenceBuilder from "./components/SentenceBuilder";
import SentenceComprehension from "./components/SentenceComprehension";
import SpeechPractice from "./components/SpeechPractice";
import StoryReader from "./components/StoryReader";
import SyllableQuiz from "./components/SyllableQuiz";
import WordMatchGame from "./components/WordMatchGame";
import { playMalayalamAudio, prefetchMalayalamAudio } from "./lib/audioPlayer";
import { supabase } from "./lib/supabase";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";
const LOCAL_SESSION_KEY = "vayanamitra_active_user_v1";

const PAPER_THEMES = [
  { id: "white", label: "Crisp White", bg: "#FFFFFF" },
  { id: "cream", label: "Warm Cream", bg: "#FDF6E3" },
  { id: "mint", label: "Soft Mint", bg: "#F0FDF4" },
];

function getStudentBadge(completedCount) {
  if (completedCount >= 10) {
    return { label: "Malayalam Reading Star", style: "bg-amber-100 text-amber-900 border-amber-300" };
  }
  if (completedCount >= 5) {
    return { label: "Syllable Explorer", style: "bg-indigo-100 text-indigo-900 border-indigo-300" };
  }
  if (completedCount >= 1) {
    return { label: "First Step Reader", style: "bg-emerald-100 text-emerald-900 border-emerald-300" };
  }
  return { label: "Ready to Read", style: "bg-slate-100 text-slate-700 border-slate-300" };
}

export default function App() {
  const [activeUser, setActiveUser] = useState(null); // { id, email }
  const [profile, setProfile] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null); // used by teachers
  const [authChecked, setAuthChecked] = useState(false);

  const [activeTab, setActiveTab] = useState("reader");
  const [level, setLevel] = useState("all");
  const [exercises, setExercises] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [customText, setCustomText] = useState("വിദ്യാലയം");
  const [segmented, setSegmented] = useState(null);

  // Per-user saved dyslexia visual comfort settings
  const [fontSize, setFontSize] = useState(38);
  const [syllableGap, setSyllableGap] = useState(12);
  const [paperTheme, setPaperTheme] = useState(PAPER_THEMES[1]);
  const [fontFamily, setFontFamily] = useState("Noto Sans Malayalam");
  const [focusMode, setFocusMode] = useState(false);
  const [revealedCount, setRevealedCount] = useState(1);

  const [difficultUnits, setDifficultUnits] = useState([]);
  const [completedCount, setCompletedCount] = useState(0);
  const [exerciseStartTime, setExerciseStartTime] = useState(Date.now());
  const [audioLoading, setAudioLoading] = useState(false);
  const [activeSyllable, setActiveSyllable] = useState("");
  const [error, setError] = useState("");

  const normalizedRole = (profile?.role || "").trim().toLowerCase();
  const isStudentAccount = normalizedRole === "student";
  const isParentAccount = normalizedRole === "parent";
  const badge = getStudentBadge(completedCount);

  const loadUserWorkspace = async (userId, fallbackProfile = null) => {
    if (!userId) return;

    try {
      const [profRes, attRes, diffRes] = await Promise.all([
        fetch(`${API_BASE}/profile?user_id=${encodeURIComponent(userId)}`),
        fetch(`${API_BASE}/attempts?user_id=${encodeURIComponent(userId)}`),
        fetch(`${API_BASE}/difficult-units?user_id=${encodeURIComponent(userId)}`),
      ]);

      let resolvedProf = fallbackProfile;
      if (profRes.ok) {
        const profData = await profRes.json();
        resolvedProf = profData.profile || fallbackProfile;
      }

      if (resolvedProf) {
        setProfile(resolvedProf);
        if (resolvedProf.font_size) setFontSize(Number(resolvedProf.font_size));
        if (resolvedProf.font_family) setFontFamily(resolvedProf.font_family);
        if (resolvedProf.paper_theme) {
          const matchedTheme = PAPER_THEMES.find((t) => t.id === resolvedProf.paper_theme);
          if (matchedTheme) setPaperTheme(matchedTheme);
        }
      }

      if (attRes.ok) {
        const attData = await attRes.json();
        setCompletedCount((attData.attempts || []).filter((a) => a.status === "completed").length);
      } else {
        setCompletedCount(0);
      }

      if (diffRes.ok) {
        const diffData = await diffRes.json();
        setDifficultUnits(diffData.units || []);
      } else {
        setDifficultUnits([]);
      }
    } catch {
      if (fallbackProfile) {
        setProfile(fallbackProfile);
      }
    }
  };

  // Restore active user session on reload
  useEffect(() => {
    const initSession = async () => {
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        if (data?.session?.user) {
          const u = { id: data.session.user.id, email: data.session.user.email };
          setActiveUser(u);
          await loadUserWorkspace(u.id);
          setAuthChecked(true);
          return;
        }
      }

      const savedLocal = localStorage.getItem(LOCAL_SESSION_KEY);
      if (savedLocal) {
        try {
          const parsed = JSON.parse(savedLocal);
          if (parsed?.user?.id) {
            setActiveUser(parsed.user);
            setProfile(parsed.profile);
            await loadUserWorkspace(parsed.user.id, parsed.profile);
          }
        } catch {
          localStorage.removeItem(LOCAL_SESSION_KEY);
        }
      }
      setAuthChecked(true);
    };

    initSession();

    if (!supabase) return;
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (newSession?.user) {
        const u = { id: newSession.user.id, email: newSession.user.email };
        setActiveUser(u);
        loadUserWorkspace(u.id);
      }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const handleLoginSuccess = ({ user, profile: loggedProfile }) => {
    setActiveUser(user);
    setProfile(loggedProfile);
    setSelectedStudent(null);
    setActiveTab("reader");
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify({ user, profile: loggedProfile }));
    loadUserWorkspace(user.id, loggedProfile);
  };

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(LOCAL_SESSION_KEY);
    setActiveUser(null);
    setProfile(null);
    setSelectedStudent(null);
    setCompletedCount(0);
    setDifficultUnits([]);
    setActiveTab("reader");
  };

  const saveVisualPreference = async (updates) => {
    if (!activeUser?.id) return;
    try {
      await fetch(`${API_BASE}/profile`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: activeUser.id, ...updates }),
      });
    } catch {
      // Ignore offline error
    }
  };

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
      setRevealedCount(1);
      setExerciseStartTime(Date.now());

      const syllableTexts = data.words.flatMap((w) => w.syllables.map((s) => s.text));
      prefetchMalayalamAudio([textToSplit, ...syllableTexts]);
    } catch (err) {
      setError(err.message);
    }
  };

  const fetchExercises = () => {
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
  };

  useEffect(() => {
    if (activeUser && !isParentAccount) {
      fetchExercises();
    }
  }, [level, activeUser, isParentAccount]);

  const playAudio = async (spokenText, slow = false) => {
    if (!spokenText?.trim()) return;
    setAudioLoading(true);
    setActiveSyllable(spokenText);
    setError("");
    try {
      await playMalayalamAudio(spokenText, slow, () => setActiveSyllable(""));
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

  const flagDifficult = async (grapheme) => {
    if (!activeUser?.id) return;
    const res = await fetch(`${API_BASE}/difficult-units`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: activeUser.id, grapheme }),
    });
    if (res.ok) {
      loadUserWorkspace(activeUser.id);
    }
  };

  const clearDifficultUnit = async (grapheme) => {
    if (!activeUser?.id) return;
    await fetch(`${API_BASE}/difficult-units`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: activeUser.id, grapheme }),
    });
    loadUserWorkspace(activeUser.id);
  };

  const markFluentAndNext = async () => {
    const timeTakenSec = Math.max(1, Math.round((Date.now() - exerciseStartTime) / 1000));
    const currentExercise = exercises[currentIndex];

    if (activeUser?.id && currentExercise?.exercise_id) {
      await fetch(`${API_BASE}/attempts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: activeUser.id,
          exercise_id: currentExercise.exercise_id,
          accuracy_score: 100,
          time_taken_sec: timeTakenSec,
          status: "completed",
        }),
      });
      loadUserWorkspace(activeUser.id);
    }

    if (exercises.length > 0) {
      const nextIdx = (currentIndex + 1) % exercises.length;
      handleSelectExercise(nextIdx);
    }
  };

  const handleOpenWordInReader = (word) => {
    setCustomText(word);
    segmentText(word);
    setActiveTab("reader");
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#FDF6E3] flex items-center justify-center text-sm font-semibold text-blue-950">
        Loading VAYANAMITRA...
      </div>
    );
  }

  // Dedicated Login Page so every user enters their own isolated space
  if (!activeUser) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  // Dedicated Parent Progress Portal (no student reading workspace or games)
  if (isParentAccount) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <nav className="bg-white border-b border-slate-200 px-6 py-4">
          <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-blue-950 tracking-tight">
                VAYANAMITRA
              </h1>
              <p className="text-xs text-slate-500">
                Parent Progress Portal • {profile?.full_name || activeUser.email}
              </p>
            </div>
            <div className="flex items-center gap-2.5 text-xs font-semibold">
              <span className="text-slate-600 hidden sm:inline">{activeUser.email}</span>
              <button
                onClick={handleSignOut}
                className="px-3.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 transition"
              >
                Switch User / Sign Out
              </button>
            </div>
          </div>
        </nav>
        <main className="max-w-5xl mx-auto p-6">
          <ParentDashboard parentUser={activeUser} />
        </main>
      </div>
    );
  }

  const totalSyllables = segmented
    ? segmented.words.reduce((acc, w) => acc + w.syllables.length, 0)
    : 0;

  let runningSyllableCounter = 0;

  const navBtnClass = (tabId) =>
    `px-3 py-1.5 rounded-lg transition ${
      activeTab === tabId
        ? "bg-blue-900 text-white shadow-sm"
        : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
    }`;

  const displayName = profile?.full_name || activeUser.email;
  const dashboardUserId =
    !isStudentAccount && selectedStudent?.user_id
      ? selectedStudent.user_id
      : activeUser.id;
  const dashboardDisplayName =
    !isStudentAccount && selectedStudent?.full_name
      ? selectedStudent.full_name
      : displayName;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navigation Bar */}
      <nav className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="max-w-6xl mx-auto space-y-3">
          {/* Brand & Personal Space Account Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold text-blue-950 tracking-tight">VAYANAMITRA</h1>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-950 border border-blue-200">
                  {displayName}&apos;s Space
                </span>
                {isStudentAccount && (
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${badge.style}`}>
                    {badge.label}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Personal Malayalam Reading Workspace • {profile?.role || "student"}
                {profile?.grade_level && profile.grade_level !== "N/A" && isStudentAccount
                  ? ` (${profile.grade_level})`
                  : ""}
                {!isStudentAccount && selectedStudent
                  ? ` • Viewing: ${selectedStudent.full_name}`
                  : ""}
              </p>
            </div>

            <div className="flex items-center gap-2.5 text-xs font-semibold">
              <span className="text-slate-600 hidden sm:inline">{activeUser.email}</span>
              <button
                onClick={handleSignOut}
                className="px-3.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 transition"
              >
                Switch User / Sign Out
              </button>
            </div>
          </div>

          {/* Categorized Module Navigation */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center bg-slate-100 p-1 rounded-xl gap-1">
              <span className="px-2 text-[10px] font-bold uppercase text-slate-400">Read:</span>
              <button onClick={() => setActiveTab("daily")} className={navBtnClass("daily")}>
                Daily Plan
              </button>
              <button onClick={() => setActiveTab("reader")} className={navBtnClass("reader")}>
                Word Reader
              </button>
              <button onClick={() => setActiveTab("aksharamala")} className={navBtnClass("aksharamala")}>
                Aksharamala
              </button>
              <button onClick={() => setActiveTab("flashcards")} className={navBtnClass("flashcards")}>
                Flashcards
              </button>
              <button onClick={() => setActiveTab("story")} className={navBtnClass("story")}>
                Story Mode
              </button>
              <button onClick={() => setActiveTab("comprehension")} className={navBtnClass("comprehension")}>
                Comprehension
              </button>
            </div>

            <div className="flex flex-wrap items-center bg-slate-100 p-1 rounded-xl gap-1">
              <span className="px-2 text-[10px] font-bold uppercase text-slate-400">Practice:</span>
              <button onClick={() => setActiveTab("quiz")} className={navBtnClass("quiz")}>
                Syllable Game
              </button>
              <button onClick={() => setActiveTab("match")} className={navBtnClass("match")}>
                Word Match
              </button>
              <button onClick={() => setActiveTab("sentence_builder")} className={navBtnClass("sentence_builder")}>
                Sentence Builder
              </button>
              <button onClick={() => setActiveTab("rhymes")} className={navBtnClass("rhymes")}>
                Rhymes
              </button>
              <button onClick={() => setActiveTab("dictation")} className={navBtnClass("dictation")}>
                Dictation
              </button>
              <button onClick={() => setActiveTab("speak")} className={navBtnClass("speak")}>
                Speak Check
              </button>
            </div>

            <div className="flex flex-wrap items-center bg-slate-100 p-1 rounded-xl gap-1">
              <button
                onClick={() => setActiveTab("revision")}
                className={`${navBtnClass("revision")} flex items-center gap-1.5`}
              >
                <span>Revision Drill</span>
                {difficultUnits.length > 0 && (
                  <span className="bg-rose-600 text-white text-[10px] px-1.5 py-0.2 rounded-full">
                    {difficultUnits.length}
                  </span>
                )}
              </button>
              {!isStudentAccount && (
                <button onClick={() => setActiveTab("exercises")} className={navBtnClass("exercises")}>
                  Exercise Studio
                </button>
              )}
              <button onClick={() => setActiveTab("connections")} className={navBtnClass("connections")}>
                Connections
              </button>
              <button onClick={() => setActiveTab("dashboard")} className={navBtnClass("dashboard")}>
                My Progress &amp; Reports
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto p-6 space-y-6">
        {activeTab === "daily" ? (
          <DailySession
            userId={activeUser.id}
            difficultUnits={difficultUnits}
            onFlagDifficult={flagDifficult}
            onProgressSaved={() => loadUserWorkspace(activeUser.id)}
          />
        ) : activeTab === "connections" ? (
          <ConnectionsPanel
            currentUserId={activeUser.id}
            userRole={profile?.role || "student"}
            connectCode={profile?.connect_code}
            selectedStudentId={selectedStudent?.user_id}
            onSelectStudent={(student) => {
              setSelectedStudent(student);
              setActiveTab("dashboard");
            }}
          />
        ) : activeTab === "dashboard" ? (
          <div className="space-y-4">
            {!isStudentAccount && selectedStudent && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-blue-950">
                  Viewing progress for connected student: {selectedStudent.full_name} ({selectedStudent.email})
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab("connections")}
                  className="font-bold text-blue-800 underline"
                >
                  Switch Student
                </button>
              </div>
            )}
            <ProgressDashboard
              currentUserId={dashboardUserId}
              userRole={profile?.role || "student"}
              userFullName={dashboardDisplayName}
            />
          </div>
        ) : activeTab === "exercises" && !isStudentAccount ? (
          <ExerciseManager exercises={exercises} onExercisesUpdated={fetchExercises} />
        ) : activeTab === "quiz" ? (
          <SyllableQuiz
            userId={activeUser.id}
            onProgressSaved={() => loadUserWorkspace(activeUser.id)}
          />
        ) : activeTab === "match" ? (
          <WordMatchGame
            userId={activeUser.id}
            onProgressSaved={() => loadUserWorkspace(activeUser.id)}
          />
        ) : activeTab === "sentence_builder" ? (
          <SentenceBuilder
            userId={activeUser.id}
            onPracticeInReader={handleOpenWordInReader}
            onProgressSaved={() => loadUserWorkspace(activeUser.id)}
          />
        ) : activeTab === "revision" ? (
          <RevisionTrainer
            difficultUnits={difficultUnits}
            onMarkMastered={clearDifficultUnit}
            onPracticeInReader={handleOpenWordInReader}
          />
        ) : activeTab === "story" ? (
          <StoryReader userId={activeUser.id} onFlagDifficult={flagDifficult} />
        ) : activeTab === "comprehension" ? (
          <SentenceComprehension
            userId={activeUser.id}
            onPracticeInReader={handleOpenWordInReader}
            onProgressSaved={() => loadUserWorkspace(activeUser.id)}
          />
        ) : activeTab === "rhymes" ? (
          <RhymeTrainer
            userId={activeUser.id}
            onPracticeInReader={handleOpenWordInReader}
            onProgressSaved={() => loadUserWorkspace(activeUser.id)}
          />
        ) : activeTab === "aksharamala" ? (
          <AksharamalaChart onFlagDifficult={flagDifficult} />
        ) : activeTab === "flashcards" ? (
          <FlashcardTrainer onFlagDifficult={flagDifficult} />
        ) : activeTab === "speak" ? (
          <SpeechPractice
            userId={activeUser.id}
            onFlagDifficult={flagDifficult}
            onProgressSaved={() => loadUserWorkspace(activeUser.id)}
          />
        ) : activeTab === "dictation" ? (
          <DictationTrainer
            userId={activeUser.id}
            onFlagDifficult={flagDifficult}
            onProgressSaved={() => loadUserWorkspace(activeUser.id)}
          />
        ) : (
          <>
            {/* Level Filter & Exercise Selector */}
            <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase text-slate-500">Practice Level:</span>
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

                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-full">
                    My Completed: {completedCount}
                  </span>
                  <span className="bg-rose-50 text-rose-800 border border-rose-200 px-2.5 py-1 rounded-full">
                    My Flagged: {difficultUnits.length}
                  </span>
                </div>
              </div>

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

              {/* Per-User Saved Dyslexia Visual Comfort Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-slate-100">
                <div>
                  <label className="text-xs font-semibold text-slate-600">
                    Font Size: {fontSize}px
                  </label>
                  <input
                    type="range"
                    min="26"
                    max="56"
                    value={fontSize}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setFontSize(val);
                      saveVisualPreference({ font_size: val });
                    }}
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

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Typeface
                  </label>
                  <select
                    value={fontFamily}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFontFamily(val);
                      saveVisualPreference({ font_family: val });
                    }}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700"
                  >
                    <option value="Noto Sans Malayalam">Noto Sans Malayalam</option>
                    <option value="Manjari">Manjari (Rounded)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Paper Tint
                  </label>
                  <div className="flex gap-1.5">
                    {PAPER_THEMES.map((theme) => (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => {
                          setPaperTheme(theme);
                          saveVisualPreference({ paper_theme: theme.id });
                        }}
                        style={{ backgroundColor: theme.bg }}
                        title={theme.label}
                        className={`w-7 h-7 rounded-lg border ${
                          paperTheme.id === theme.id
                            ? "ring-2 ring-blue-800 border-blue-800"
                            : "border-slate-300"
                        }`}
                      />
                    ))}
                  </div>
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
              <section
                style={{ backgroundColor: paperTheme.bg, fontFamily }}
                className="rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      Tap syllable to hear audio
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setFocusMode(!focusMode);
                        setRevealedCount(1);
                      }}
                      className={`text-xs font-semibold px-3 py-1 rounded-full border transition ${
                        focusMode
                          ? "bg-indigo-700 text-white border-indigo-700"
                          : "bg-white/80 text-slate-700 border-slate-300 hover:bg-white"
                      }`}
                    >
                      {focusMode ? "Step-by-Step: ON" : "Step-by-Step: OFF"}
                    </button>
                  </div>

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
                      className="flex flex-wrap items-center p-4 rounded-2xl bg-white/80 border border-slate-200"
                      style={{ gap: `${syllableGap}px` }}
                    >
                      {w.syllables.map((syl) => {
                        runningSyllableCounter += 1;
                        const isHidden = focusMode && runningSyllableCounter > revealedCount;
                        return (
                          <div key={syl.index} className="flex flex-col items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isHidden}
                              onClick={() => playAudio(syl.text, false)}
                              style={
                                isHidden
                                  ? { fontSize: `${fontSize}px` }
                                  : {
                                      backgroundColor: syl.bg,
                                      color: syl.textColor,
                                      borderColor: syl.border,
                                      fontSize: `${fontSize}px`,
                                    }
                              }
                              className={`px-3.5 py-1.5 rounded-xl border-2 font-bold leading-snug transition ${
                                isHidden
                                  ? "bg-slate-200/70 text-transparent border-dashed border-slate-300 select-none"
                                  : "hover:scale-105 cursor-pointer"
                              } ${activeSyllable === syl.text ? "ring-4 ring-blue-300" : ""}`}
                            >
                              {syl.text}
                            </button>
                            {!isHidden && (
                              <button
                                type="button"
                                onClick={() => flagDifficult(syl.text)}
                                className="text-[11px] text-slate-500 hover:text-rose-700 font-medium"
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

                {focusMode && revealedCount < totalSyllables && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setRevealedCount((c) => c + 1)}
                      className="px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold"
                    >
                      Reveal Next Syllable ({revealedCount}/{totalSyllables}) &rarr;
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200/80">
                  <button
                    onClick={() =>
                      handleSelectExercise(
                        (currentIndex - 1 + exercises.length) % Math.max(exercises.length, 1)
                      )
                    }
                    className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-100"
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
                    {displayName}&apos;s Flagged Letters / Conjuncts (Click to practice, ✓ to mark mastered)
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab("revision")}
                    className="text-xs font-semibold text-blue-900 underline"
                  >
                    Open Revision Trainer &rarr;
                  </button>
                </div>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  {difficultUnits.map((item) => (
                    <div
                      key={item.grapheme}
                      className="flex items-center gap-1.5 bg-white border border-rose-300 text-rose-950 px-3 py-1 rounded-lg"
                    >
                      <button
                        onClick={() => playAudio(item.grapheme, true)}
                        className="text-lg font-bold hover:text-blue-800"
                        title="Click to hear pronunciation"
                      >
                        {item.grapheme}
                      </button>
                      <span className="text-xs bg-rose-100 text-rose-800 px-1.5 py-0.5 rounded font-semibold">
                        {item.error_count}×
                      </span>
                      <button
                        onClick={() => clearDifficultUnit(item.grapheme)}
                        className="text-xs text-slate-400 hover:text-emerald-700 pl-1 font-bold"
                        title="Mark as mastered"
                      >
                        ✓
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}