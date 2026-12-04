import { useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000/api";

export default function ExerciseManager({ exercises, onExercisesUpdated }) {
  const [level, setLevel] = useState("word");
  const [malayalamText, setMalayalamText] = useState("");
  const [difficultyTag, setDifficultyTag] = useState("conjunct_word");
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const handlePreview = async () => {
    if (!malayalamText.trim()) return;
    const res = await fetch(`${API_BASE}/segment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: malayalamText }),
    });
    if (res.ok) {
      setPreview(await res.json());
    }
  };

  const handleAddExercise = async (e) => {
    e.preventDefault();
    if (!malayalamText.trim()) return;
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch(`${API_BASE}/exercises`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          level,
          malayalam_text: malayalamText,
          difficulty_tag: difficultyTag,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add exercise");

      setMalayalamText("");
      setPreview(null);
      setMessage("Exercise added to student practice library.");
      onExercisesUpdated?.();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (exerciseId) => {
    await fetch(`${API_BASE}/exercises/${exerciseId}`, { method: "DELETE" });
    onExercisesUpdated?.();
  };

  return (
    <div className="space-y-6">
      {/* Add New Graded Exercise Form */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-blue-950">
            Teacher &amp; Parent Exercise Studio
          </h2>
          <p className="text-xs text-slate-500">
            Create custom graded Malayalam letters, conjunct words, or sentences for student practice.
          </p>
        </div>

        {message && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium px-3.5 py-2.5 rounded-xl">
            {message}
          </div>
        )}

        <form onSubmit={handleAddExercise} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Exercise Level
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="letter">Letter (അക്ഷരങ്ങൾ)</option>
                <option value="word">Word (വാക്കുകൾ)</option>
                <option value="sentence">Sentence (വാചകങ്ങൾ)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Focus Tag (e.g., conjunct_word, chillu)
              </label>
              <input
                type="text"
                value={difficultyTag}
                onChange={(e) => setDifficultyTag(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Malayalam Reading Content
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                required
                value={malayalamText}
                onChange={(e) => setMalayalamText(e.target.value)}
                placeholder="ഉദാ: സ്വാതന്ത്ര്യം, മഴവില്ല്, കുട്ടികൾ കളിക്കുന്നു..."
                className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-lg"
              />
              <button
                type="button"
                onClick={handlePreview}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Preview Syllables
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold"
              >
                {saving ? "Saving..." : "+ Add Exercise"}
              </button>
            </div>
          </div>
        </form>

        {/* Live Syllable Segmentation Preview */}
        {preview && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
            <span className="text-[11px] font-bold uppercase text-slate-500">
              Syllable Split Preview:
            </span>
            <div className="flex flex-wrap gap-3">
              {preview.words.map((w, idx) => (
                <div key={idx} className="flex gap-1.5">
                  {w.syllables.map((s) => (
                    <span
                      key={s.index}
                      style={{ backgroundColor: s.bg, color: s.textColor, borderColor: s.border }}
                      className="px-2.5 py-1 rounded-lg border text-lg font-bold"
                    >
                      {s.text}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Existing Graded Exercise Library */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 overflow-x-auto">
        <h3 className="text-sm font-bold text-slate-800 mb-3">
          Active Practice Library ({exercises.length} Exercises)
        </h3>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 uppercase">
              <th className="py-2 pr-4">Level</th>
              <th className="py-2 pr-4">Malayalam Text</th>
              <th className="py-2 pr-4">Tag</th>
              <th className="py-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {exercises.map((ex) => (
              <tr key={ex.exercise_id}>
                <td className="py-2.5 pr-4 capitalize font-semibold text-blue-900">{ex.level}</td>
                <td className="py-2.5 pr-4 text-base font-bold text-slate-900">
                  {ex.malayalam_text}
                </td>
                <td className="py-2.5 pr-4 text-slate-500">{ex.difficulty_tag}</td>
                <td className="py-2.5 text-right">
                  <button
                    onClick={() => handleDelete(ex.exercise_id)}
                    className="text-rose-600 hover:text-rose-800 font-semibold"
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}