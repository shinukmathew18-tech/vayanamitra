import { useEffect, useRef, useState } from "react";
import Chart from "chart.js/auto";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

function formatDuration(totalSec = 0) {
  const sec = Math.max(0, Math.round(Number(totalSec) || 0));
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  if (mins === 0) return `${rem}s`;
  return `${mins}m ${rem}s`;
}

function formatDate(isoStr) {
  if (!isoStr) return "—";
  try {
    return new Date(isoStr).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

export default function ParentDashboard({ userId, studentName = "Student", role = "student" }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  const barCanvasRef = useRef(null);
  const lineCanvasRef = useRef(null);
  const barChartRef = useRef(null);
  const lineChartRef = useRef(null);

  const fetchDashboard = async () => {
    if (!userId) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/dashboard?user_id=${encodeURIComponent(userId)}`);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to load dashboard data.");
      }
      setData(json);
    } catch (err) {
      setError(err.message || "Could not connect to backend (port 5000).");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [userId]);

  // Render / update Chart.js charts whenever dashboard data changes
  useEffect(() => {
    if (!data) return;

    // 1. Bar Chart: Activity Breakdown by Level
    if (barChartRef.current) {
      barChartRef.current.destroy();
      barChartRef.current = null;
    }
    if (barCanvasRef.current) {
      const breakdown = data.level_breakdown || { letter: 0, word: 0, sentence: 0 };
      barChartRef.current = new Chart(barCanvasRef.current, {
        type: "bar",
        data: {
          labels: ["Letters", "Words", "Sentences / Exams"],
          datasets: [
            {
              label: "Completed Activities",
              data: [
                breakdown.letter || 0,
                breakdown.word || 0,
                breakdown.sentence || 0,
              ],
              backgroundColor: ["#38BDF8", "#34D399", "#818CF8"],
              borderRadius: 10,
              maxBarThickness: 56,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: { stepSize: 1, precision: 0 },
              grid: { color: "rgba(148, 163, 184, 0.2)" },
            },
            x: {
              grid: { display: false },
            },
          },
        },
      });
    }

    // 2. Line Chart: Sentence Builder Exam Accuracy Trend
    if (lineChartRef.current) {
      lineChartRef.current.destroy();
      lineChartRef.current = null;
    }
    const summaries = [...(data.sentence_summaries || [])].reverse();
    if (lineCanvasRef.current && summaries.length > 0) {
      lineChartRef.current = new Chart(lineCanvasRef.current, {
        type: "line",
        data: {
          labels: summaries.map((s, idx) => `${(s.set_id || `S${idx + 1}`).toUpperCase()}`),
          datasets: [
            {
              label: "Accuracy (%)",
              data: summaries.map((s) => Math.round(Number(s.accuracy_score) || 0)),
              borderColor: "#1E3A8A",
              backgroundColor: "rgba(30, 58, 138, 0.12)",
              pointBackgroundColor: "#1E3A8A",
              pointRadius: 5,
              borderWidth: 3,
              fill: true,
              tension: 0.3,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
          },
          scales: {
            y: {
              beginAtZero: true,
              max: 100,
              ticks: { callback: (val) => `${val}%` },
              grid: { color: "rgba(148, 163, 184, 0.2)" },
            },
            x: {
              grid: { display: false },
            },
          },
        },
      });
    }

    return () => {
      if (barChartRef.current) {
        barChartRef.current.destroy();
        barChartRef.current = null;
      }
      if (lineChartRef.current) {
        lineChartRef.current.destroy();
        lineChartRef.current = null;
      }
    };
  }, [data]);

  const handleDownloadPdf = async () => {
    if (!userId) return;
    setDownloading(true);
    try {
      const res = await fetch(`${API_BASE}/report/pdf?user_id=${encodeURIComponent(userId)}`);
      if (!res.ok) throw new Error("PDF generation failed.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `vayanamitra_report_${userId.slice(0, 8)}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || "Could not download PDF report.");
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center text-sm font-bold text-slate-600">
        Loading progress dashboard...
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 rounded-3xl border border-rose-200 p-6 text-center space-y-3">
        <p className="text-sm font-bold text-rose-800">⚠️ {error}</p>
        <button
          type="button"
          onClick={fetchDashboard}
          className="px-4 py-2 rounded-xl bg-blue-900 text-white text-xs font-bold hover:bg-blue-950"
        >
          Retry
        </button>
      </div>
    );
  }

  const summary = data?.summary || {};
  const attempts = data?.attempts || [];
  const sentenceSummaries = data?.sentence_summaries || [];
  const difficultUnits = data?.difficult_units || [];

  return (
    <section className="bg-[#FDF6E3] rounded-3xl border-2 border-slate-200 p-6 space-y-6 shadow-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-blue-950">
            {role === "student" ? "My Progress & Reports" : `${studentName}'s Progress Dashboard`}
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-slate-600 mt-0.5">
            Real-time reading accuracy, Sentence Builder exam scores, and flagged difficult letters.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={fetchDashboard}
            className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-extrabold hover:bg-slate-100"
          >
            ↻ Refresh
          </button>
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadPdf}
            className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 disabled:opacity-60 text-white text-xs font-extrabold"
          >
            {downloading ? "Generating PDF..." : "⬇ Download PDF Report"}
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1">
          <p className="text-[11px] font-bold text-slate-500 uppercase">Completed</p>
          <p className="text-2xl font-black text-blue-950">{summary.completed_count ?? 0}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1">
          <p className="text-[11px] font-bold text-slate-500 uppercase">Reading Acc.</p>
          <p className="text-2xl font-black text-emerald-700">{summary.avg_accuracy ?? 0}%</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1">
          <p className="text-[11px] font-bold text-slate-500 uppercase">Sentence Exams</p>
          <p className="text-2xl font-black text-indigo-700">
            {summary.sentence_exams_taken ?? 0}
            <span className="text-xs font-bold text-slate-400 ml-1">
              ({summary.sentence_avg_accuracy ?? 0}%)
            </span>
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1">
          <p className="text-[11px] font-bold text-slate-500 uppercase">Time Spent</p>
          <p className="text-2xl font-black text-amber-700">
            {formatDuration(summary.total_time_sec)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1 col-span-2 lg:col-span-1">
          <p className="text-[11px] font-bold text-slate-500 uppercase">Difficult Units</p>
          <p className="text-2xl font-black text-rose-700">{summary.difficult_count ?? 0}</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <h3 className="text-sm font-black text-blue-950">📊 Activity Breakdown by Level</h3>
          <div className="h-56">
            <canvas ref={barCanvasRef} />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <h3 className="text-sm font-black text-blue-950">
            📈 Sentence Builder Accuracy Trend
          </h3>
          {sentenceSummaries.length > 0 ? (
            <div className="h-56">
              <canvas ref={lineCanvasRef} />
            </div>
          ) : (
            <div className="h-56 flex items-center justify-center text-xs font-semibold text-slate-400 border-2 border-dashed border-slate-200 rounded-xl">
              Complete a Sentence Builder exam to see the trend chart.
            </div>
          )}
        </div>
      </div>

      {/* Sentence Builder Exam Results Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <h3 className="text-sm font-black text-blue-950">📝 Sentence Builder Exam Results</h3>
        {sentenceSummaries.length === 0 ? (
          <p className="text-xs font-semibold text-slate-500">
            No Sentence Builder exams completed yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                  <th className="py-2 pr-3 font-bold">Set</th>
                  <th className="py-2 px-3 font-bold">Score</th>
                  <th className="py-2 px-3 font-bold">Accuracy</th>
                  <th className="py-2 px-3 font-bold">Time</th>
                  <th className="py-2 pl-3 font-bold">Date</th>
                </tr>
              </thead>
              <tbody>
                {sentenceSummaries.slice(0, 10).map((s) => (
                  <tr key={s.id} className="border-b border-slate-100 last:border-b-0 font-semibold">
                    <td className="py-2.5 pr-3 text-slate-800">{s.set_title || s.set_id}</td>
                    <td className="py-2.5 px-3 text-blue-900 font-black">
                      {s.score}/{s.total_questions}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          Number(s.accuracy_score) >= 80
                            ? "bg-emerald-100 text-emerald-800"
                            : Number(s.accuracy_score) >= 50
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {Math.round(Number(s.accuracy_score) || 0)}%
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{formatDuration(s.time_taken_sec)}</td>
                    <td className="py-2.5 pl-3 text-slate-400">{formatDate(s.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Flagged Difficult Units & Recent Reading Attempts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <h3 className="text-sm font-black text-rose-900">⚠️ Flagged Difficult Letters / Units</h3>
          {difficultUnits.length === 0 ? (
            <p className="text-xs font-semibold text-slate-500">
              No difficult units flagged yet.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {difficultUnits.map((u) => (
                <span
                  key={u.id || u.grapheme}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-950 text-sm font-bold"
                >
                  {u.grapheme}
                  <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-rose-200/80 text-rose-900">
                    {u.error_count || 1}×
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <h3 className="text-sm font-black text-blue-950">🕒 Recent Reading Activity</h3>
          {attempts.length === 0 ? (
            <p className="text-xs font-semibold text-slate-500">
              No reading attempts recorded yet.
            </p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {attempts.slice(0, 12).map((a) => {
                const ex = a.reading_exercises || {};
                return (
                  <div
                    key={a.attempt_id || `${a.exercise_id}-${a.attempted_at}`}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold"
                  >
                    <span className="text-slate-800 truncate max-w-[55%]">
                      {ex.malayalam_text || `Exercise #${a.exercise_id}`}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 font-bold">
                        {a.accuracy_score ?? 100}%
                      </span>
                      <span className="text-slate-500">{formatDuration(a.time_taken_sec)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}