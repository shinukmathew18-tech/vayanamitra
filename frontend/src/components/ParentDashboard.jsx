import { useEffect, useState } from "react";
import ConnectionsPanel from "./ConnectionsPanel";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

function formatDuration(totalSec = 0) {
  const sec = Math.max(0, Number(totalSec) || 0);
  const hours = Math.floor(sec / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const remSec = sec % 60;

  if (hours > 0) return `${hours} hr ${minutes} min`;
  if (minutes > 0) return `${minutes} min ${remSec} sec`;
  return `${remSec} sec`;
}

function formatDate(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function ParentDashboard({ parentUser }) {
  const [children, setChildren] = useState([]);
  const [selectedChild, setSelectedChild] = useState(null);
  const [dashData, setDashData] = useState(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDash, setLoadingDash] = useState(false);
  const [showManageLinks, setShowManageLinks] = useState(false);
  const [error, setError] = useState("");

  const fetchChildren = async () => {
    if (!parentUser?.id) return;
    setLoadingList(true);
    setError("");
    try {
      const res = await fetch(
        `${API_BASE}/links?user_id=${encodeURIComponent(parentUser.id)}&role=parent`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load linked children.");

      const list = data.connections || [];
      setChildren(list);

      if (list.length > 0) {
        setSelectedChild((prev) =>
          prev && list.some((c) => c.user_id === prev.user_id) ? prev : list[0]
        );
      } else {
        setSelectedChild(null);
        setDashData(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    fetchChildren();
  }, [parentUser?.id]);

  useEffect(() => {
    if (!selectedChild?.user_id) return;
    const loadChildProgress = async () => {
      setLoadingDash(true);
      setError("");
      try {
        const res = await fetch(
          `${API_BASE}/dashboard?user_id=${encodeURIComponent(selectedChild.user_id)}`
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load child progress.");
        setDashData(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingDash(false);
      }
    };
    loadChildProgress();
  }, [selectedChild?.user_id]);

  const summary = dashData?.summary || {
    completed_count: 0,
    avg_accuracy: 0,
    total_time_sec: 0,
    difficult_count: 0,
  };
  const levels = dashData?.level_breakdown || { letter: 0, word: 0, sentence: 0 };
  const attempts = dashData?.attempts || [];
  const completedAttempts = attempts.filter((a) => a.status === "completed");
  const difficultUnits = dashData?.difficult_units || [];

  // Unique newly learned words/letters from completed attempts
  const learnedItems = Array.from(
    new Map(
      completedAttempts
        .filter((a) => a.reading_exercises?.malayalam_text)
        .map((a) => [
          a.reading_exercises.malayalam_text,
          {
            text: a.reading_exercises.malayalam_text,
            level: a.reading_exercises.level,
            accuracy: a.accuracy_score,
          },
        ])
    ).values()
  );

  const handleDownloadPdf = () => {
    if (!selectedChild?.user_id) return;
    window.open(
      `${API_BASE}/report/pdf?user_id=${encodeURIComponent(selectedChild.user_id)}`,
      "_blank"
    );
  };

  if (loadingList) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm font-semibold text-slate-600">
        Loading your child&apos;s progress...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Bar: Child Selector & Manage Connection */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-blue-950">
            {selectedChild
              ? `${selectedChild.full_name} — Learning Overview`
              : "Connect Your Child"}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {selectedChild
              ? `${selectedChild.grade_level || "Student"} • ${selectedChild.email}`
              : "Enter your child's Connect Code or email to start tracking their reading progress."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {children.length > 1 && (
            <select
              value={selectedChild?.user_id || ""}
              onChange={(e) => {
                const found = children.find((c) => c.user_id === e.target.value);
                if (found) setSelectedChild(found);
              }}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-800 bg-slate-50"
            >
              {children.map((c) => (
                <option key={c.user_id} value={c.user_id}>
                  {c.full_name} ({c.grade_level || "Student"})
                </option>
              ))}
            </select>
          )}

          {selectedChild && (
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition"
            >
              Download PDF Report
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowManageLinks((s) => !s)}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-300 transition"
          >
            {showManageLinks ? "Hide Connections" : "+ Add / Manage Child"}
          </button>
        </div>
      </section>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
          {error}
        </div>
      )}

      {/* Show Connect Panel automatically if no child linked OR when toggled */}
      {(children.length === 0 || showManageLinks) && (
        <ConnectionsPanel
          currentUserId={parentUser.id}
          userRole="parent"
          selectedStudentId={selectedChild?.user_id}
          onSelectStudent={(student) => {
            setSelectedChild(student);
            setShowManageLinks(false);
            fetchChildren();
          }}
        />
      )}

      {/* Child Progress View */}
      {selectedChild && (
        loadingDash ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs font-semibold text-slate-500">
            Fetching reading activity for {selectedChild.full_name}...
          </div>
        ) : (
          <>
            {/* 4 Key Summary Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <p className="text-[11px] font-bold uppercase text-slate-500">Time Spent on App</p>
                <p className="text-2xl font-black text-blue-950 mt-1">
                  {formatDuration(summary.total_time_sec)}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">Total active reading time</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <p className="text-[11px] font-bold uppercase text-slate-500">Activities Completed</p>
                <p className="text-2xl font-black text-emerald-700 mt-1">
                  {summary.completed_count}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {levels.letter} letters • {levels.word} words • {levels.sentence} sentences
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <p className="text-[11px] font-bold uppercase text-slate-500">Average Accuracy</p>
                <p className="text-2xl font-black text-indigo-700 mt-1">
                  {summary.avg_accuracy}%
                </p>
                <p className="text-[11px] text-slate-400 mt-1">Across completed sessions</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <p className="text-[11px] font-bold uppercase text-slate-500">Needs Extra Practice</p>
                <p className="text-2xl font-black text-rose-700 mt-1">
                  {summary.difficult_count}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">Flagged letters / conjuncts</p>
              </div>
            </section>

            {/* Newly Learned Items & Difficult Units */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-blue-950">
                  What {selectedChild.full_name} Has Learned
                </h3>
                {learnedItems.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No completed exercises yet. Once your child finishes reading practice, newly learned letters and words will appear here.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {learnedItems.map((item) => (
                      <span
                        key={item.text}
                        className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-sm font-bold flex items-center gap-2"
                      >
                        <span>{item.text}</span>
                        <span className="text-[10px] uppercase font-bold text-emerald-700">
                          {item.level}
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </section>

              <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-rose-900">
                  Letters / Conjuncts Needing Help
                </h3>
                {difficultUnits.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No difficult letters flagged right now. Great job!
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {difficultUnits.map((u) => (
                      <span
                        key={u.grapheme}
                        className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-950 text-base font-bold flex items-center gap-2"
                      >
                        <span>{u.grapheme}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-800">
                          {u.error_count}×
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Recent Activity Log */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-blue-950">Recent Activities</h3>
              {attempts.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No activity recorded yet for {selectedChild.full_name}.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                        <th className="py-2 pr-3">Exercise</th>
                        <th className="py-2 px-3">Type</th>
                        <th className="py-2 px-3">Accuracy</th>
                        <th className="py-2 px-3">Time</th>
                        <th className="py-2 pl-3">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {attempts.slice(0, 15).map((a, idx) => (
                        <tr key={a.attempt_id || idx}>
                          <td className="py-2.5 pr-3 font-bold text-slate-900 text-sm">
                            {a.reading_exercises?.malayalam_text || `Exercise #${a.exercise_id}`}
                          </td>
                          <td className="py-2.5 px-3 capitalize text-slate-600">
                            {a.reading_exercises?.level || "word"}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-emerald-700">
                            {a.accuracy_score ?? 100}%
                          </td>
                          <td className="py-2.5 px-3 text-slate-600">
                            {formatDuration(a.time_taken_sec)}
                          </td>
                          <td className="py-2.5 pl-3 text-slate-500">
                            {formatDate(a.attempted_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )
      )}
    </div>
  );
}