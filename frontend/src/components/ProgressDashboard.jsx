import { useEffect, useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

export default function ProgressDashboard({
  currentUserId,
  userRole = "student",
  userFullName = "Student",
}) {
  const isEducatorOrParent = userRole === "teacher" || userRole === "parent";
  const [students, setStudents] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(currentUserId || "");
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSelectedUserId(currentUserId || "");
  }, [currentUserId]);

  useEffect(() => {
    if (!isEducatorOrParent) return;
    fetch(`${API_BASE}/students`)
      .then((res) => res.json())
      .then((data) => {
        const list = data.students || [];
        setStudents(list);
        if (!selectedUserId && list.length > 0) {
          setSelectedUserId(list[0].user_id);
        }
      })
      .catch(() => {});
  }, [isEducatorOrParent]);

  useEffect(() => {
    const targetId = isEducatorOrParent ? selectedUserId : currentUserId;
    if (!targetId) return;

    setLoading(true);
    fetch(`${API_BASE}/dashboard?user_id=${encodeURIComponent(targetId)}`)
      .then((res) => res.json())
      .then((data) => {
        setDashboard(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [selectedUserId, currentUserId, isEducatorOrParent]);

  const activeTargetId = isEducatorOrParent ? selectedUserId : currentUserId;

  const handleDownloadPdf = () => {
    if (!activeTargetId) return;
    window.open(
      `${API_BASE}/report/pdf?user_id=${encodeURIComponent(activeTargetId)}`,
      "_blank"
    );
  };

  if (loading || !dashboard) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        Loading {userFullName}&apos;s personal progress report...
      </div>
    );
  }

  const { student, summary, level_breakdown, difficult_units, attempts } = dashboard;
  const maxLevelCount = Math.max(
    level_breakdown?.letter || 0,
    level_breakdown?.word || 0,
    level_breakdown?.sentence || 0,
    1
  );

  return (
    <div className="space-y-6">
      {/* Header & PDF Export */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-blue-950">
            {isEducatorOrParent
              ? "Student Progress & Clinical Reading Report"
              : `${student?.full_name || userFullName}'s Personal Progress Menu`}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {student?.full_name || userFullName} • {student?.grade_level || "Class 4"} •{" "}
            <span className="font-semibold text-blue-900">{student?.mode}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isEducatorOrParent && students.length > 0 && (
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800"
            >
              {students.map((st) => (
                <option key={st.user_id} value={st.user_id}>
                  {st.full_name} ({st.grade_level})
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold transition"
          >
            Download PDF Report
          </button>
        </div>
      </section>

      {/* Summary Metric Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <span className="text-xs font-bold uppercase text-slate-400">Completed Exercises</span>
          <p className="text-3xl font-bold text-emerald-700 mt-1">{summary.completed_count}</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <span className="text-xs font-bold uppercase text-slate-400">Average Accuracy</span>
          <p className="text-3xl font-bold text-blue-950 mt-1">{summary.avg_accuracy}%</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <span className="text-xs font-bold uppercase text-slate-400">Practice Time</span>
          <p className="text-3xl font-bold text-indigo-800 mt-1">{summary.total_time_sec}s</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <span className="text-xs font-bold uppercase text-slate-400">Flagged Units</span>
          <p className="text-3xl font-bold text-rose-700 mt-1">{summary.difficult_count}</p>
        </div>
      </section>

      {/* Level Breakdown & Flagged Units */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-800">Completed Exercises by Level</h3>
          {[
            { label: "Letters (അക്ഷരങ്ങൾ)", count: level_breakdown?.letter || 0, color: "bg-blue-600" },
            { label: "Words (വാക്കുകൾ)", count: level_breakdown?.word || 0, color: "bg-emerald-600" },
            { label: "Sentences (വാചകങ്ങൾ)", count: level_breakdown?.sentence || 0, color: "bg-amber-500" },
          ].map((row) => (
            <div key={row.label} className="space-y-1">
              <div className="flex justify-between text-xs font-semibold text-slate-700">
                <span>{row.label}</span>
                <span>{row.count}</span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  style={{ width: `${Math.round((row.count / maxLevelCount) * 100)}%` }}
                  className={`h-full ${row.color} rounded-full transition-all`}
                />
              </div>
            </div>
          ))}
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-800">
            Personal Difficult Letters &amp; Conjuncts
          </h3>
          {difficult_units.length === 0 ? (
            <p className="text-xs text-slate-500">
              No difficult graphemes flagged yet in this workspace.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2.5">
              {difficult_units.map((u) => (
                <span
                  key={u.grapheme}
                  className="px-3.5 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-950 text-lg font-bold flex items-center gap-2"
                >
                  <span>{u.grapheme}</span>
                  <span className="text-xs bg-rose-200/80 text-rose-900 px-1.5 py-0.5 rounded">
                    {u.error_count}×
                  </span>
                </span>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Activity Log */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
        <h3 className="text-sm font-bold text-slate-800">Recent Reading Activity</h3>
        {attempts.length === 0 ? (
          <p className="text-xs text-slate-500">
            No completed exercises yet. Practice any reading or game module to record your first score!
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {attempts.slice(0, 10).map((att, idx) => (
              <div
                key={att.attempt_id || idx}
                className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 font-bold uppercase text-[10px] text-slate-700">
                    {att.reading_exercises?.level || "word"}
                  </span>
                  <span className="text-base font-bold text-slate-900">
                    {att.reading_exercises?.malayalam_text || "Practice Exercise"}
                  </span>
                </div>
                <div className="flex items-center gap-3 font-semibold">
                  <span className="text-emerald-700">Accuracy: {att.accuracy_score}%</span>
                  <span className="text-slate-500">{att.time_taken_sec}s</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}