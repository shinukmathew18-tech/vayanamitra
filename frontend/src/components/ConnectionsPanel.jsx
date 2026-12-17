import { useEffect, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

export default function ConnectionsPanel({
  currentUserId,
  userRole,
  connectCode,
  onSelectStudent,
  selectedStudentId,
}) {
  const [connections, setConnections] = useState([]);
  const [identifier, setIdentifier] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const isStudent = userRole === "student";

  const fetchConnections = async () => {
    if (!currentUserId) return;
    try {
      const res = await fetch(
        `${API_BASE}/links?user_id=${encodeURIComponent(currentUserId)}&role=${encodeURIComponent(
          userRole || "student"
        )}`
      );
      const data = await res.json();
      if (res.ok) {
        setConnections(data.connections || []);
      }
    } catch {
      setError("Could not load connections from Flask backend.");
    }
  };

  useEffect(() => {
    fetchConnections();
  }, [currentUserId, userRole]);

  const handleConnect = async (e) => {
    e.preventDefault();
    if (!identifier.trim()) return;
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const res = await fetch(`${API_BASE}/links`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          observer_id: currentUserId,
          student_identifier: identifier.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not connect student.");

      setMessage(data.message || "Connected successfully!");
      setIdentifier("");
      await fetchConnections();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (linkId) => {
    setError("");
    setMessage("");
    try {
      const res = await fetch(`${API_BASE}/links`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ link_id: linkId }),
      });
      if (!res.ok) throw new Error("Failed to remove connection.");
      setMessage("Connection removed.");
      await fetchConnections();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCopyCode = async () => {
    if (!connectCode) return;
    try {
      await navigator.clipboard.writeText(connectCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-bold text-blue-950">
            {isStudent
              ? "My Connected Parents & Teachers"
              : userRole === "parent"
              ? "My Connected Children"
              : "My Connected Students"}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isStudent
              ? "Share your Connect Code or email with your parent or teacher so they can track your reading progress."
              : "Connect a student using their email address or Connect Code (e.g. VM-A1B2C)."}
          </p>
        </div>

        {isStudent && connectCode && (
          <div className="flex items-center gap-2 bg-amber-50 border border-amber-300 px-3.5 py-2 rounded-xl">
            <span className="text-[11px] font-bold text-amber-800 uppercase">Connect Code:</span>
            <span className="text-sm font-black tracking-wider text-blue-950">{connectCode}</span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="ml-1 px-2.5 py-1 rounded-lg bg-amber-200 hover:bg-amber-300 text-amber-950 text-[11px] font-bold transition"
            >
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
        )}
      </div>

      {/* Parent / Teacher Connect Form */}
      {!isStudent && (
        <form onSubmit={handleConnect} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="Enter student email or Connect Code (e.g. VM-12AB3)"
            className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-800"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 disabled:opacity-50 text-white text-xs font-bold transition"
          >
            {loading ? "Connecting..." : "+ Connect Student"}
          </button>
        </form>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
          {error}
        </div>
      )}

      {message && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          {message}
        </div>
      )}

      {/* Connections List */}
      {connections.length === 0 ? (
        <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-center text-xs font-semibold text-slate-500">
          {isStudent
            ? "No parents or teachers connected yet."
            : "No students connected yet. Enter a student's email or Connect Code above."}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {connections.map((conn) => {
            const isSelected = selectedStudentId && selectedStudentId === conn.user_id;
            return (
              <div
                key={conn.link_id}
                className={`p-4 rounded-2xl border flex items-center justify-between gap-3 transition ${
                  isSelected
                    ? "bg-blue-50 border-blue-500 ring-2 ring-blue-100"
                    : "bg-slate-50/70 border-slate-200"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 truncate">
                      {conn.full_name}
                    </span>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                      {isStudent ? conn.relationship : conn.grade_level || "Student"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-0.5">{conn.email}</p>
                </div>

                {!isStudent && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onSelectStudent && (
                      <button
                        type="button"
                        onClick={() => onSelectStudent(conn)}
                        className="px-3 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-950 text-white text-[11px] font-bold transition"
                      >
                        {isSelected ? "Viewing" : "View Progress"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemove(conn.link_id)}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold border border-rose-200 transition"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}