import { useState } from "react";
import { supabase } from "../lib/supabase";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

export default function LoginPage({ onLoginSuccess }) {
  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("student");
  const [gradeLevel, setGradeLevel] = useState("Class 4");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const syncProfileToBackend = async (userObj) => {
    try {
      await fetch(`${API_BASE}/profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userObj),
      });
    } catch {
      // Ignore if backend is starting up
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);

    try {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) {
        throw new Error("Please enter your email and password.");
      }

      if (supabase) {
        if (mode === "signup") {
          if (!fullName.trim()) {
            throw new Error("Please enter your full name.");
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
            await supabase.from("users").upsert(newProfile);
            await syncProfileToBackend(newProfile);

            if (data.session) {
              onLoginSuccess({ user: data.user, profile: newProfile });
              return;
            }
          }
          setInfo("Account created! Please check your email to confirm, or sign in now.");
          setMode("login");
        } else {
          const { data, error: signInError } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
          if (signInError) throw signInError;

          const { data: prof } = await supabase
            .from("users")
            .select("*")
            .eq("user_id", data.user.id)
            .single();

          const resolvedProfile = prof || {
            user_id: data.user.id,
            full_name: cleanEmail.split("@")[0],
            email: cleanEmail,
            role: "student",
            grade_level: "Class 4",
          };
          await syncProfileToBackend(resolvedProfile);
          onLoginSuccess({ user: data.user, profile: resolvedProfile });
        }
      } else {
        // Isolated per-user local workspace if Supabase frontend env keys are not yet configured
        const deterministicId = `local-${btoa(cleanEmail).replace(/[^a-zA-Z0-9]/g, "").slice(0, 16)}`;
        const localProfile = {
          user_id: deterministicId,
          full_name:
            mode === "signup" && fullName.trim()
              ? fullName.trim()
              : cleanEmail.split("@")[0],
          email: cleanEmail,
          role,
          grade_level: role === "student" ? gradeLevel : "N/A",
        };
        await syncProfileToBackend(localProfile);
        onLoginSuccess({
          user: { id: deterministicId, email: cleanEmail },
          profile: localProfile,
        });
      }
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDF6E3] flex items-center justify-center p-6">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-5 bg-white rounded-3xl shadow-md border border-amber-200 overflow-hidden">
        {/* Left Brand & Personal Space Overview */}
        <div className="lg:col-span-2 bg-blue-950 text-white p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider bg-blue-900 text-amber-300 px-3 py-1 rounded-full">
              വായനാമിത്രം • VAYANAMITRA
            </span>
            <h1 className="text-2xl font-bold leading-snug">
              Personal Malayalam Reading Space
            </h1>
            <p className="text-xs text-blue-100 leading-relaxed">
              Every student, parent, and teacher signs into their own private workspace with individual syllable progress, saved visual comfort settings, and personalized revision drills.
            </p>
          </div>

          <div className="space-y-2.5 text-xs text-blue-100 border-t border-blue-900 pt-5">
            <div className="flex items-center gap-2">
              <span className="text-amber-300 font-bold">✓</span>
              <span>Separate Student Progress &amp; Badges</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-amber-300 font-bold">✓</span>
              <span>Private Flagged Letters &amp; Revision Queue</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-amber-300 font-bold">✓</span>
              <span>Teacher &amp; Parent PDF Report Portal</span>
            </div>
          </div>
        </div>

        {/* Right Sign-In / Sign-Up Form */}
        <div className="lg:col-span-3 p-8 sm:p-10 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-blue-950">
                {mode === "login" ? "Sign In to Your Space" : "Create Your Personal Space"}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {mode === "login"
                  ? "Enter your credentials to load your personal reading dashboard."
                  : "Register a dedicated account for a student, parent, or teacher."}
              </p>
            </div>
          </div>

          {/* Mode Toggle Tabs */}
          <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`py-2 rounded-lg transition ${
                mode === "login"
                  ? "bg-white text-blue-950 shadow-sm"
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
              className={`py-2 rounded-lg transition ${
                mode === "signup"
                  ? "bg-white text-blue-950 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
              {error}
            </div>
          )}

          {info && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium">
              {info}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Devananda K."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-900"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Account Role
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-800"
                    >
                      <option value="student">Student (Learner Space)</option>
                      <option value="parent">Parent (Monitor Child)</option>
                      <option value="teacher">Teacher (Class &amp; Studio)</option>
                    </select>
                  </div>

                  {role === "student" && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Class / Grade
                      </label>
                      <select
                        value={gradeLevel}
                        onChange={(e) => setGradeLevel(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-800"
                      >
                        <option value="Class 1">Class 1</option>
                        <option value="Class 2">Class 2</option>
                        <option value="Class 3">Class 3</option>
                        <option value="Class 4">Class 4</option>
                        <option value="Class 5">Class 5</option>
                        <option value="Class 6">Class 6</option>
                      </select>
                    </div>
                  )}
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@vayanamitra.edu"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-900"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-blue-900 hover:bg-blue-950 disabled:opacity-50 text-white text-sm font-bold shadow-sm transition"
            >
              {loading
                ? "Opening Your Workspace..."
                : mode === "login"
                ? "Enter My Learning Space →"
                : "Create My Account & Enter →"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}