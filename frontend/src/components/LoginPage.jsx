import { useState } from "react";
import { playMalayalamAudio } from "../lib/audioPlayer";
import { supabase } from "../lib/supabase";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

/* --- Built-in Modern Animated Cartoon Characters --- */

function PeekingStarBuddy() {
  return (
    <svg viewBox="0 0 120 75" className="w-28 h-20 drop-shadow-md select-none" aria-hidden="true">
      {/* Bouncy Ears / Tufts */}
      <circle cx="34" cy="24" r="11" fill="#F97316" />
      <circle cx="86" cy="24" r="11" fill="#F97316" />
      {/* Round Head */}
      <ellipse cx="60" cy="48" rx="38" ry="30" fill="#FB923C" />
      <ellipse cx="60" cy="54" rx="28" ry="20" fill="#FFF7ED" />
      {/* Cute Eyes */}
      <circle cx="46" cy="42" r="6" fill="#0F172A" />
      <circle cx="48" cy="40" r="2.2" fill="#FFFFFF" />
      <circle cx="74" cy="42" r="6" fill="#0F172A" />
      <circle cx="76" cy="40" r="2.2" fill="#FFFFFF" />
      {/* Rosy Cheeks */}
      <ellipse cx="34" cy="50" rx="5.5" ry="3.2" fill="#FDA4AF" />
      <ellipse cx="86" cy="50" rx="5.5" ry="3.2" fill="#FDA4AF" />
      {/* Happy Smile */}
      <path d="M51 50 Q60 60 69 50" fill="none" stroke="#9A3412" strokeWidth="3.2" strokeLinecap="round" />
      {/* Little Paws Holding Card Edge */}
      <ellipse cx="30" cy="68" rx="10" ry="7" fill="#FB923C" stroke="#C2410C" strokeWidth="2" />
      <ellipse cx="90" cy="68" rx="10" ry="7" fill="#FB923C" stroke="#C2410C" strokeWidth="2" />
    </svg>
  );
}

function RobotRunnerSvg() {
  return (
    <svg viewBox="0 0 90 100" className="w-16 h-18 sm:w-20 sm:h-22 drop-shadow-lg" aria-hidden="true">
      {/* Antenna */}
      <line x1="45" y1="8" x2="45" y2="20" stroke="#0EA5E9" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="45" cy="7" r="5" fill="#FACC15" />
      {/* Head */}
      <rect x="20" y="20" width="50" height="34" rx="14" fill="#38BDF8" stroke="#0369A1" strokeWidth="3" />
      <rect x="27" y="27" width="36" height="20" rx="8" fill="#0F172A" />
      {/* Glowing Eyes */}
      <circle cx="38" cy="37" r="4" fill="#4ADE80" />
      <circle cx="52" cy="37" r="4" fill="#4ADE80" />
      {/* Body */}
      <rect x="28" y="56" width="34" height="24" rx="10" fill="#0284C7" stroke="#0369A1" strokeWidth="2.5" />
      <circle cx="45" cy="68" r="5" fill="#FDE047" />
      {/* Arms */}
      <line x1="26" y1="62" x2="14" y2="54" stroke="#0284C7" strokeWidth="6" strokeLinecap="round" className="vm-arm-swing" />
      <line x1="64" y1="62" x2="76" y2="70" stroke="#0284C7" strokeWidth="6" strokeLinecap="round" />
      {/* Legs */}
      <rect x="33" y="80" width="8" height="14" rx="4" fill="#0F172A" />
      <rect x="49" y="80" width="8" height="14" rx="4" fill="#0F172A" />
    </svg>
  );
}

function DinoRunnerSvg() {
  return (
    <svg viewBox="0 0 90 100" className="w-16 h-18 sm:w-20 sm:h-22 drop-shadow-lg" aria-hidden="true">
      {/* Spikes */}
      <circle cx="28" cy="28" r="5" fill="#FACC15" />
      <circle cx="22" cy="40" r="5" fill="#FACC15" />
      <circle cx="22" cy="54" r="5" fill="#FACC15" />
      {/* Tail */}
      <path d="M26 68 Q10 66 8 54" fill="none" stroke="#22C55E" strokeWidth="9" strokeLinecap="round" />
      {/* Body & Head */}
      <ellipse cx="46" cy="62" rx="22" ry="22" fill="#22C55E" stroke="#15803D" strokeWidth="2.5" />
      <ellipse cx="50" cy="36" rx="24" ry="20" fill="#4ADE80" stroke="#15803D" strokeWidth="2.5" />
      <ellipse cx="50" cy="66" rx="13" ry="13" fill="#DCFCE7" />
      {/* Eyes & Grin */}
      <circle cx="46" cy="32" r="4.5" fill="#0F172A" />
      <circle cx="47.5" cy="30.5" r="1.6" fill="#FFFFFF" />
      <circle cx="62" cy="32" r="4.5" fill="#0F172A" />
      <circle cx="63.5" cy="30.5" r="1.6" fill="#FFFFFF" />
      <path d="M46 42 Q55 48 64 41" fill="none" stroke="#14532D" strokeWidth="2.5" strokeLinecap="round" />
      {/* Feet */}
      <ellipse cx="38" cy="86" rx="8" ry="5" fill="#16A34A" />
      <ellipse cx="56" cy="86" rx="8" ry="5" fill="#16A34A" />
    </svg>
  );
}

function FoxRunnerSvg() {
  return (
    <svg viewBox="0 0 90 100" className="w-16 h-18 sm:w-20 sm:h-22 drop-shadow-lg" aria-hidden="true">
      {/* Fluffy Tail */}
      <path d="M24 68 Q8 54 16 40 Q26 48 30 62 Z" fill="#F97316" stroke="#C2410C" strokeWidth="2" />
      <circle cx="16" cy="43" r="4.5" fill="#FFFFFF" />
      {/* Ears */}
      <polygon points="30,30 26,12 42,24" fill="#F97316" stroke="#C2410C" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="60,30 64,12 48,24" fill="#F97316" stroke="#C2410C" strokeWidth="2" strokeLinejoin="round" />
      {/* Head */}
      <ellipse cx="45" cy="38" rx="22" ry="18" fill="#FB923C" stroke="#C2410C" strokeWidth="2.5" />
      <path d="M25 40 Q45 58 65 40 Q55 48 45 48 Q35 48 25 40 Z" fill="#FFF7ED" />
      {/* Eyes & Nose */}
      <circle cx="38" cy="35" r="3.8" fill="#0F172A" />
      <circle cx="52" cy="35" r="3.8" fill="#0F172A" />
      <circle cx="45" cy="43" r="3.2" fill="#0F172A" />
      {/* Body */}
      <ellipse cx="45" cy="68" rx="18" ry="17" fill="#F97316" stroke="#C2410C" strokeWidth="2.5" />
      <ellipse cx="45" cy="70" rx="10" ry="11" fill="#FFF7ED" />
      {/* Feet */}
      <ellipse cx="37" cy="86" rx="7" ry="5" fill="#7C2D12" />
      <ellipse cx="53" cy="86" rx="7" ry="5" fill="#7C2D12" />
    </svg>
  );
}

function BunnyRunnerSvg() {
  return (
    <svg viewBox="0 0 90 100" className="w-16 h-18 sm:w-20 sm:h-22 drop-shadow-lg" aria-hidden="true">
      {/* Tall Ears */}
      <ellipse cx="36" cy="20" rx="6" ry="16" transform="rotate(-12 36 20)" fill="#F472B6" stroke="#BE185D" strokeWidth="2" />
      <ellipse cx="54" cy="20" rx="6" ry="16" transform="rotate(12 54 20)" fill="#F472B6" stroke="#BE185D" strokeWidth="2" />
      <ellipse cx="36" cy="21" rx="3" ry="10" transform="rotate(-12 36 21)" fill="#FCE7F3" />
      <ellipse cx="54" cy="21" rx="3" ry="10" transform="rotate(12 54 21)" fill="#FCE7F3" />
      {/* Head */}
      <circle cx="45" cy="44" r="19" fill="#F9A8D4" stroke="#BE185D" strokeWidth="2.5" />
      <circle cx="39" cy="42" r="3.6" fill="#0F172A" />
      <circle cx="51" cy="42" r="3.6" fill="#0F172A" />
      <circle cx="45" cy="48" r="2.5" fill="#BE185D" />
      {/* Body */}
      <ellipse cx="45" cy="72" rx="17" ry="16" fill="#F472B6" stroke="#BE185D" strokeWidth="2.5" />
      <ellipse cx="45" cy="74" rx="10" ry="10" fill="#FCE7F3" />
      {/* Feet */}
      <ellipse cx="37" cy="88" rx="8" ry="4.5" fill="#FFFFFF" stroke="#BE185D" strokeWidth="2" />
      <ellipse cx="53" cy="88" rx="8" ry="4.5" fill="#FFFFFF" stroke="#BE185D" strokeWidth="2" />
    </svg>
  );
}

const RUNNING_CHARACTERS = [
  {
    id: "robot",
    name: "Robo",
    greeting: "ഹായ് കൂട്ടുകാരേ! മലയാളം പഠിക്കാൻ തയ്യാറാണോ?",
    Render: RobotRunnerSvg,
    runDuration: "14s",
    delay: "0s",
    direction: "ltr",
  },
  {
    id: "dino",
    name: "Dino",
    greeting: "നമുക്ക് ചാടിച്ചാടി വാക്കുകൾ വായിക്കാം!",
    Render: DinoRunnerSvg,
    runDuration: "17s",
    delay: "-5s",
    direction: "rtl",
  },
  {
    id: "fox",
    name: "Foxy",
    greeting: "കഥകൾ വായിച്ച് നമുക്ക് മിടുക്കരാകാം!",
    Render: FoxRunnerSvg,
    runDuration: "15s",
    delay: "-9s",
    direction: "ltr",
  },
  {
    id: "bunny",
    name: "Bunny",
    greeting: "നല്ല കുട്ടിയായി വേഗം ലോഗിൻ ചെയ്യൂ!",
    Render: BunnyRunnerSvg,
    runDuration: "13s",
    delay: "-2s",
    direction: "rtl",
  },
];

const FLOATING_LETTERS = [
  { char: "അ", className: "top-[12%] left-[8%] bg-amber-300/90 text-amber-950", delay: "0s" },
  { char: "ആ", className: "top-[24%] right-[10%] bg-pink-300/90 text-pink-950", delay: "1.2s" },
  { char: "ക", className: "top-[48%] left-[5%] bg-sky-300/90 text-sky-950", delay: "0.7s" },
  { char: "മ", className: "top-[55%] right-[6%] bg-emerald-300/90 text-emerald-950", delay: "1.8s" },
  { char: "ഴ", className: "top-[16%] left-[24%] bg-purple-300/90 text-purple-950 hidden md:flex", delay: "2.2s" },
  { char: "ല", className: "top-[36%] right-[19%] bg-orange-300/90 text-orange-950 hidden md:flex", delay: "0.4s" },
];

const ROLE_OPTIONS = [
  { id: "student", label: "Student", emoji: "🎒" },
  { id: "parent", label: "Parent", emoji: "🦸" },
  { id: "teacher", label: "Teacher", emoji: "🍎" },
];

export default function LoginPage({ onLoginSuccess }) {
  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [activeBubble, setActiveBubble] = useState(null); // { id, text }
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("student");
  const [gradeLevel, setGradeLevel] = useState("Class 4");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const handleCharacterClick = (char) => {
    setActiveBubble({ id: char.id, text: char.greeting });
    playMalayalamAudio(char.greeting, false).catch(() => {});
    setTimeout(() => {
      setActiveBubble((prev) => (prev?.id === char.id ? null : prev));
    }, 2800);
  };

  // Read the authoritative profile from Flask (uses service_role, bypasses RLS)
  const fetchProfileFromBackend = async (userId) => {
    const res = await fetch(`${API_BASE}/profile?user_id=${encodeURIComponent(userId)}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.profile || null;
  };

  // Used ONLY during signup to create a brand-new profile row
  const createProfileInBackend = async (userObj) => {
    const res = await fetch(`${API_BASE}/profile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userObj),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || "Could not create user profile.");
    }
    return data.profile || userObj;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);

    try {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) {
        throw new Error("ഇമെയിലും പാസ്‌വേഡും നൽകുക!");
      }

      if (supabase) {
        if (mode === "signup") {
          if (!fullName.trim()) {
            throw new Error("നിങ്ങളുടെ പേര് നൽകുക!");
          }
          const { data, error: signUpError } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
          });
          if (signUpError) throw signUpError;

          if (data?.user) {
            const newProfile = {
              user_id: data.user.id,
              full_name: fullName.trim(),
              email: cleanEmail,
              role,
              grade_level: role === "student" ? gradeLevel : "N/A",
            };
            const savedProfile = await createProfileInBackend(newProfile);

            if (data.session) {
              onLoginSuccess({ user: data.user, profile: savedProfile });
              return;
            }
          }
          setInfo("അക്കൗണ്ട് തയ്യാറായി! ഇനി സൈൻ ഇൻ ചെയ്യാം.");
          setMode("login");
        } else {
          // SIGN IN: authenticate first, then READ the real profile from Flask
          // NEVER overwrite role or fallback to 'student' on login
          const { data, error: signInError } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
          if (signInError) throw signInError;

          const existingProfile = await fetchProfileFromBackend(data.user.id);
          if (!existingProfile) {
            throw new Error(
              "No profile found in public.users for this account. Please contact admin or create the row in Supabase."
            );
          }

          onLoginSuccess({ user: data.user, profile: existingProfile });
        }
      } else {
        const deterministicId = `local-${btoa(cleanEmail).replace(/[^a-zA-Z0-9]/g, "").slice(0, 16)}`;
        if (mode === "signup") {
          const localProfile = {
            user_id: deterministicId,
            full_name: fullName.trim() || cleanEmail.split("@")[0],
            email: cleanEmail,
            role,
            grade_level: role === "student" ? gradeLevel : "N/A",
          };
          const saved = await createProfileInBackend(localProfile);
          onLoginSuccess({
            user: { id: deterministicId, email: cleanEmail },
            profile: saved,
          });
        } else {
          const existingProfile = await fetchProfileFromBackend(deterministicId);
          if (!existingProfile) {
            throw new Error("Account not found. Please create a new account first.");
          }
          onLoginSuccess({
            user: { id: deterministicId, email: cleanEmail },
            profile: existingProfile,
          });
        }
      }
    } catch (err) {
      setError(err.message || "ഇമെയിലും പാസ്‌വേഡും വീണ്ടും പരിശോധിക്കൂ.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-gradient-to-br from-indigo-500 via-sky-400 to-emerald-300 flex items-center justify-center p-4 pb-28">
      <style>{`
        @keyframes vmRunLTR {
          0% { transform: translateX(-18vw); }
          100% { transform: translateX(112vw); }
        }
        @keyframes vmRunRTL {
          0% { transform: translateX(112vw); }
          100% { transform: translateX(-18vw); }
        }
        @keyframes vmHop {
          0%, 100% { transform: translateY(0) rotate(-3deg); }
          50% { transform: translateY(-16px) rotate(3deg); }
        }
        @keyframes vmBigJump {
          0% { transform: translateY(0) scale(1); }
          35% { transform: translateY(-56px) scale(1.22) rotate(-8deg); }
          65% { transform: translateY(-10px) scale(1.1) rotate(6deg); }
          100% { transform: translateY(0) scale(1); }
        }
        @keyframes vmFloatLetter {
          0%, 100% { transform: translateY(0) rotate(-4deg); }
          50% { transform: translateY(-16px) rotate(5deg); }
        }
        @keyframes vmPeekWave {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(-6px) rotate(3deg); }
        }
        .vm-run-ltr {
          animation: vmRunLTR linear infinite;
        }
        .vm-run-rtl {
          animation: vmRunRTL linear infinite;
        }
        .vm-hop {
          animation: vmHop 0.7s ease-in-out infinite;
        }
        .vm-big-jump {
          animation: vmBigJump 0.7s cubic-bezier(0.28, 0.84, 0.42, 1);
        }
        .vm-float-letter {
          animation: vmFloatLetter 4s ease-in-out infinite;
        }
        .vm-peek {
          animation: vmPeekWave 2.4s ease-in-out infinite;
        }
      `}</style>

      {/* Modern glowing background blobs */}
      <div className="fixed -top-20 -left-20 w-80 h-80 bg-yellow-300/40 rounded-full blur-3xl pointer-events-none" />
      <div className="fixed top-20 right-10 w-72 h-72 bg-pink-400/35 rounded-full blur-3xl pointer-events-none" />

      {/* Floating Modern Malayalam Letter Badges */}
      {FLOATING_LETTERS.map((item) => (
        <button
          key={item.char}
          type="button"
          onClick={() => playMalayalamAudio(item.char, false).catch(() => {})}
          style={{ animationDelay: item.delay }}
          title={`കേൾക്കാം: ${item.char}`}
          className={`fixed ${item.className} vm-float-letter w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border-2 border-white/80 shadow-lg flex items-center justify-center text-2xl sm:text-3xl font-black cursor-pointer hover:scale-125 active:scale-95 transition-transform z-10`}
        >
          {item.char}
        </button>
      ))}

      {/* Single Modern Glassmorphic Login Card */}
      <div className="relative z-20 w-full max-w-md mt-12">
        {/* Cute Mascot Peeking Over the Login Card */}
        <div
          onClick={() => {
            const msg = "ഹലോ കൂട്ടുകാരേ! വായനാമിത്രത്തിലേക്ക് സ്വാഗതം!";
            setActiveBubble({ id: "peek", text: msg });
            playMalayalamAudio(msg, false).catch(() => {});
            setTimeout(() => setActiveBubble((p) => (p?.id === "peek" ? null : p)), 2800);
          }}
          className="absolute -top-16 left-1/2 -translate-x-1/2 z-30 cursor-pointer vm-peek flex flex-col items-center"
          title="Tap me!"
        >
          {activeBubble?.id === "peek" && (
            <div className="mb-1 px-3 py-1 rounded-full bg-white text-blue-950 text-xs font-extrabold shadow-lg border-2 border-amber-400 whitespace-nowrap">
              {activeBubble.text}
            </div>
          )}
          <PeekingStarBuddy />
        </div>

        <div className="bg-white/90 backdrop-blur-xl rounded-[2rem] border-2 border-white shadow-[0_20px_50px_rgba(15,23,42,0.22)] p-6 sm:p-8 pt-10 space-y-4">
          <div className="text-center space-y-1">
            <span className="inline-block bg-gradient-to-r from-orange-500 to-amber-500 text-white text-[11px] font-black uppercase tracking-widest px-3.5 py-1 rounded-full shadow-sm">
              വായനാമിത്രം • VAYANAMITRA
            </span>
            <h1 className="text-2xl font-black text-slate-900 pt-1">
              {mode === "login" ? "വായന തുടങ്ങാം!" : "പുതിയ അക്കൗണ്ട്"}
            </h1>
            <p className="text-xs font-semibold text-slate-500">
              താഴെ ഓടി നടക്കുന്ന കൂട്ടുകാരിൽ തൊട്ടു നോക്കൂ!
            </p>
          </div>

          {/* Mode Toggle */}
          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-2xl">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`py-2 rounded-xl text-xs font-extrabold transition ${
                mode === "login"
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError("");
              }}
              className={`py-2 rounded-xl text-xs font-extrabold transition ${
                mode === "signup"
                  ? "bg-white text-emerald-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              New Account
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              {error}
            </div>
          )}

          {info && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
              {info}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === "signup" && (
              <>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="നിങ്ങളുടെ പേര് (Full Name)"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400"
                />

                <div className="grid grid-cols-3 gap-2">
                  {ROLE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRole(opt.id)}
                      className={`py-2 rounded-xl border text-xs font-extrabold transition ${
                        role === opt.id
                          ? "bg-sky-50 border-sky-500 text-sky-900"
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <span className="mr-1">{opt.emoji}</span>
                      {opt.label}
                    </button>
                  ))}
                </div>

                {role === "student" && (
                  <select
                    value={gradeLevel}
                    onChange={(e) => setGradeLevel(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-400"
                  >
                    {["Class 1", "Class 2", "Class 3", "Class 4", "Class 5", "Class 6"].map(
                      (cls) => (
                        <option key={cls} value={cls}>
                          {cls}
                        </option>
                      )
                    )}
                  </select>
                )}
              </>
            )}

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Address"
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400"
            />

            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min. 6 characters)"
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-sky-400"
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-orange-500 via-amber-500 to-orange-500 hover:brightness-105 disabled:opacity-50 text-white text-sm font-black shadow-[0_6px_0_#c2410c] active:translate-y-1 active:shadow-[0_2px_0_#c2410c] transition-all"
            >
              {loading
                ? "തുറക്കുന്നു..."
                : mode === "login"
                ? "Start Reading 🚀"
                : "Create Account & Play 🎉"}
            </button>
          </form>
        </div>
      </div>

      {/* Bottom Green Running Track with Animated Characters */}
      <div className="fixed bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-emerald-600 to-emerald-400 border-t-4 border-emerald-200/70 z-10 pointer-events-none" />

      {RUNNING_CHARACTERS.map((char) => {
        const CharSvg = char.Render;
        const isJumping = activeBubble?.id === char.id;
        return (
          <div
            key={char.id}
            style={{
              animationDuration: char.runDuration,
              animationDelay: char.delay,
              animationPlayState: isJumping ? "paused" : "running",
            }}
            className={`fixed bottom-5 left-0 z-30 ${
              char.direction === "ltr" ? "vm-run-ltr" : "vm-run-rtl"
            }`}
          >
            <button
              type="button"
              onClick={() => handleCharacterClick(char)}
              title={`Tap ${char.name}!`}
              className="flex flex-col items-center cursor-pointer focus:outline-none select-none"
            >
              {isJumping && (
                <div className="mb-1 px-3 py-1 rounded-2xl bg-white border-2 border-amber-400 shadow-xl text-blue-950 text-[11px] font-extrabold whitespace-nowrap">
                  {char.greeting}
                </div>
              )}
              <div className={isJumping ? "vm-big-jump" : "vm-hop"}>
                <div className={char.direction === "rtl" ? "-scale-x-100" : ""}>
                  <CharSvg />
                </div>
              </div>
            </button>
          </div>
        );
      })}
    </div>
  );
}