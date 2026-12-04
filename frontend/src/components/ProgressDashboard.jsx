import { useEffect, useState } from "react";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

export default function ProgressDashboard({ currentUserId, userRole }) {
  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState(currentUserId || "demo-student");
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/students`)
      .then((res) => res.json())
      .then((data) => {
        const list = data.students || [];
        setStudents(list);
        if (currentUserId && userRole === "student") {
          setSelectedStudentId(currentUserId);
        } else if (list.length > 0 && !currentUserId) {
          setSelectedStudentId(list[0].user_id);
        }
      })
      .catch(() => {});
  }, [currentUserId, userRole]);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_BASE}/dashboard?user_id=${selectedStudentId}`)
      .then((res) => res.json())
      .then((data) => setDashboard(data))
      .finally(() => setLoading(false));
  }, [selectedStudentId]);

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const res = await fetch(`${API_BASE}/report/pdf?user_id=${selectedStudentId}`);
      if (!res.ok) throw new Error("Failed to generate PDF report");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "VAYANAMITRA_Progress_Report.pdf";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message);
    } finally {
      setDownloading(false);
    }
  };

  if (loading || !dashboard) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        Loading student analytics...
      </div>
    );
  }

  const { student, summary, level_breakdown, difficult_units, attempts } = dashboard;

  const difficultChartData = {
    labels: difficult_units.map((u) => u.grapheme),
    datasets: [
      {
        label: "Flag / Error Count",
        data: difficult_units.map((u) => u.error_count),
        backgroundColor: "#E11D48",
        borderRadius: 8,
      },
    ],
  };

  const levelChartData = {
    labels: ["Letter Level", "Word Level", "Sentence Level"],
    datasets: [
      {
        data: [
          level_breakdown.letter || 0,
          level_breakdown.word || 0,
          level_breakdown.sentence || 0,
        ],
        backgroundColor: ["#2563EB", "#10B981", "#F59E0B"],
        borderWidth: 2,
      },
    ],
  };

  return (
    <div className="space-y-6">
      {/* Header Controls & PDF Export */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h2 className="text-base font-bold text-blue-950">
              Parent &amp; Teacher Progress Dashboard
            </h2>
            <p className="text-xs text-slate-500">
              Data Source: <span className="font-semibold">{student?.mode}</span>
            </p>
          </div>

          {students.length > 0 && (
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
            >
              {students.map((st) => (
                <option key={st.user_id} value={st.user_id}>
                  {st.full_name} ({st.grade_level || "Student"})
                </option>
              ))}
            </select>
          )}
        </div>

        <button
          onClick={handleDownloadPdf}
          disabled={downloading}
          className="bg-blue-900 hover:bg-blue-950 disabled:opacity-60 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition"
        >
          {downloading ? "Generating PDF..." : "Download PDF Progress Report"}
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <span className="text-xs font-semibold text-slate-500">Exercises Completed</span>
          <p className="text-2xl font-bold text-blue-950 mt-1">{summary.completed_count}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <span className="text-xs font-semibold text-slate-500">Average Accuracy</span>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{summary.avg_accuracy}%</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <span className="text-xs font-semibold text-slate-500">Total Practice Time</span>
          <p className="text-2xl font-bold text-amber-700 mt-1">{summary.total_time_sec}s</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <span className="text-xs font-semibold text-slate-500">Flagged Units</span>
          <p className="text-2xl font-bold text-rose-700 mt-1">{summary.difficult_count}</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="text-sm font-bold text-slate-800 mb-3">
            Difficult Syllables &amp; Conjuncts (Error Frequency)
          </h3>
          {difficult_units.length > 0 ? (
            <Bar
              data={difficultChartData}
              options={{
                responsive: true,
                plugins: { legend: { display: false } },
                scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
              }}
            />
          ) : (
            <p className="text-xs text-slate-400 py-12 text-center">No flagged units yet.</p>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="text-sm font-bold text-slate-800 mb-3">
            Completed Practice Distribution by Level
          </h3>
          <div className="max-w-[240px] mx-auto">
            <Doughnut data={levelChartData} options={{ responsive: true }} />
          </div>
        </div>
      </div>

      {/* Recent Attempts Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 overflow-x-auto">
        <h3 className="text-sm font-bold text-slate-800 mb-3">Recent Reading Attempts</h3>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 uppercase">
              <th className="py-2 pr-4">Level</th>
              <th className="py-2 pr-4">Malayalam Text</th>
              <th className="py-2 pr-4">Accuracy</th>
              <th className="py-2 pr-4">Duration</th>
              <th className="py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {attempts.map((att, idx) => (
              <tr key={att.attempt_id || idx}>
                <td className="py-2.5 pr-4 capitalize font-semibold text-slate-700">
                  {att.reading_exercises?.level || "word"}
                </td>
                <td className="py-2.5 pr-4 text-base font-bold text-slate-900">
                  {att.reading_exercises?.malayalam_text || "—"}
                </td>
                <td className="py-2.5 pr-4 text-emerald-700 font-semibold">
                  {att.accuracy_score}%
                </td>
                <td className="py-2.5 pr-4 text-slate-600">{att.time_taken_sec}s</td>
                <td className="py-2.5 capitalize">{att.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}