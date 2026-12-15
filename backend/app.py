import os
import unicodedata
from datetime import datetime, timezone
from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
from services.pdf_report import build_progress_pdf
from services.quiz_generator import build_syllable_puzzle
from services.supabase_client import get_supabase
from services.syllable_segmenter import segment_text
from services.tts_service import synthesize_malayalam

load_dotenv()

app = Flask(__name__)
CORS(app)

DEFAULT_EXERCISES = [
    {"exercise_id": 1, "level": "letter", "malayalam_text": "അ ആ ഇ ഈ ഉ ഊ", "difficulty_tag": "vowels"},
    {"exercise_id": 2, "level": "letter", "malayalam_text": "ക ഖ ഗ ഘ ങ", "difficulty_tag": "consonants"},
    {"exercise_id": 3, "level": "word", "malayalam_text": "കമലം", "difficulty_tag": "simple_word"},
    {"exercise_id": 4, "level": "word", "malayalam_text": "മഴവില്ല്", "difficulty_tag": "chillu_word"},
    {"exercise_id": 5, "level": "word", "malayalam_text": "വിദ്യാലയം", "difficulty_tag": "conjunct_word"},
    {"exercise_id": 6, "level": "word", "malayalam_text": "നമസ്കാരം", "difficulty_tag": "conjunct_word"},
    {"exercise_id": 7, "level": "word", "malayalam_text": "ചന്ദ്രക്കല", "difficulty_tag": "conjunct_word"},
    {"exercise_id": 8, "level": "sentence", "malayalam_text": "കുട്ടികൾ പുസ്തകം വായിക്കുന്നു.", "difficulty_tag": "sentence_basic"},
]

DEMO_DASHBOARD = {
    "student": {
        "user_id": "demo-student",
        "full_name": "Arjun Nair (Sample Student)",
        "email": "arjun.student@vayanamitra.edu",
        "grade_level": "Class 4",
        "mode": "Demo Preview Data",
    },
    "summary": {
        "completed_count": 7,
        "avg_accuracy": 91.4,
        "total_time_sec": 148,
        "difficult_count": 4,
    },
    "level_breakdown": {"letter": 2, "word": 4, "sentence": 1},
    "difficult_units": [
        {"grapheme": "ദ്യാ", "error_count": 4},
        {"grapheme": "സ്കാ", "error_count": 3},
        {"grapheme": "ന്ദ്ര", "error_count": 2},
        {"grapheme": "ല്ല്", "error_count": 1},
    ],
    "attempts": [
        {
            "attempt_id": 101,
            "accuracy_score": 95,
            "time_taken_sec": 18,
            "status": "completed",
            "reading_exercises": {"level": "word", "malayalam_text": "വിദ്യാലയം"},
        },
        {
            "attempt_id": 102,
            "accuracy_score": 88,
            "time_taken_sec": 24,
            "status": "completed",
            "reading_exercises": {"level": "word", "malayalam_text": "നമസ്കാരം"},
        },
        {
            "attempt_id": 103,
            "accuracy_score": 92,
            "time_taken_sec": 31,
            "status": "completed",
            "reading_exercises": {"level": "sentence", "malayalam_text": "കുട്ടികൾ പുസ്തകം വായിക്കുന്നു."},
        },
        {
            "attempt_id": 104,
            "accuracy_score": 100,
            "time_taken_sec": 14,
            "status": "completed",
            "reading_exercises": {"level": "letter", "malayalam_text": "അ ആ ഇ ഈ ഉ ഊ"},
        },
    ],
}


def _collect_dashboard_data(user_id: str | None) -> dict:
    sb = get_supabase()
    if not sb or not user_id or user_id == "demo-student":
        return DEMO_DASHBOARD

    user_res = sb.table("users").select("*").eq("user_id", user_id).execute()
    student = (
        user_res.data[0]
        if user_res.data
        else {"user_id": user_id, "full_name": "Student", "email": "", "grade_level": "N/A"}
    )
    student["mode"] = "Live Supabase Data"

    att_res = (
        sb.table("reading_attempts")
        .select("*, reading_exercises(level, malayalam_text, difficulty_tag)")
        .eq("user_id", user_id)
        .order("attempted_at", desc=True)
        .execute()
    )
    attempts = att_res.data or []

    diff_res = (
        sb.table("difficult_units")
        .select("*")
        .eq("user_id", user_id)
        .order("error_count", desc=True)
        .execute()
    )
    difficult_units = diff_res.data or []

    completed = [a for a in attempts if a.get("status") == "completed"]
    avg_acc = (
        round(sum(float(a.get("accuracy_score", 100)) for a in completed) / len(completed), 1)
        if completed
        else 0.0
    )
    total_time = sum(int(a.get("time_taken_sec", 0)) for a in attempts)

    level_counts = {"letter": 0, "word": 0, "sentence": 0}
    for a in completed:
        lvl = (a.get("reading_exercises") or {}).get("level")
        if lvl in level_counts:
            level_counts[lvl] += 1

    return {
        "student": student,
        "summary": {
            "completed_count": len(completed),
            "avg_accuracy": avg_acc,
            "total_time_sec": total_time,
            "difficult_count": len(difficult_units),
        },
        "level_breakdown": level_counts,
        "difficult_units": difficult_units,
        "attempts": attempts,
    }


@app.route("/api/health", methods=["GET"])
def health():
    sb = get_supabase()
    return jsonify({
        "status": "ok",
        "project": "VAYANAMITRA",
        "database": "connected" if sb else "fallback_local",
    }), 200


@app.route("/api/exercises", methods=["GET", "POST"])
def handle_exercises():
    sb = get_supabase()

    if request.method == "GET":
        level = request.args.get("level")
        if sb:
            query = sb.table("reading_exercises").select("*").order("exercise_id")
            if level and level != "all":
                query = query.eq("level", level)
            res = query.execute()
            return jsonify({"exercises": res.data or []}), 200

        items = (
            [e for e in DEFAULT_EXERCISES if e["level"] == level]
            if level and level != "all"
            else DEFAULT_EXERCISES
        )
        return jsonify({"exercises": items}), 200

    data = request.get_json(silent=True) or {}
    level = data.get("level", "word").strip().lower()
    malayalam_text = unicodedata.normalize("NFC", data.get("malayalam_text", "").strip())
    difficulty_tag = data.get("difficulty_tag", "custom").strip() or "custom"

    if level not in ("letter", "word", "sentence"):
        return jsonify({"error": "Level must be letter, word, or sentence."}), 400
    if not malayalam_text:
        return jsonify({"error": "Malayalam text is required."}), 400

    if sb:
        res = (
            sb.table("reading_exercises")
            .insert({
                "level": level,
                "malayalam_text": malayalam_text,
                "difficulty_tag": difficulty_tag,
            })
            .execute()
        )
        return jsonify({"exercise": res.data[0] if res.data else None}), 201

    new_id = max((e["exercise_id"] for e in DEFAULT_EXERCISES), default=0) + 1
    new_item = {
        "exercise_id": new_id,
        "level": level,
        "malayalam_text": malayalam_text,
        "difficulty_tag": difficulty_tag,
    }
    DEFAULT_EXERCISES.append(new_item)
    return jsonify({"exercise": new_item}), 201


@app.route("/api/exercises/<int:exercise_id>", methods=["DELETE"])
def delete_exercise(exercise_id: int):
    sb = get_supabase()
    if sb:
        sb.table("reading_exercises").delete().eq("exercise_id", exercise_id).execute()
        return jsonify({"deleted": exercise_id}), 200

    global DEFAULT_EXERCISES
    DEFAULT_EXERCISES = [e for e in DEFAULT_EXERCISES if e["exercise_id"] != exercise_id]
    return jsonify({"deleted": exercise_id}), 200


@app.route("/api/segment", methods=["POST"])
def segment():
    data = request.get_json(silent=True) or {}
    text = data.get("text", "")
    if not text.strip():
        return jsonify({"error": "Please enter Malayalam text."}), 400
    return jsonify(segment_text(text)), 200


@app.route("/api/tts", methods=["POST"])
def tts():
    data = request.get_json(silent=True) or {}
    text = data.get("text", "")
    slow = bool(data.get("slow", False))
    if not text.strip():
        return jsonify({"error": "No Malayalam text provided."}), 400

    audio_stream = synthesize_malayalam(text, slow=slow)
    return send_file(audio_stream, mimetype="audio/mpeg", as_attachment=False)


@app.route("/api/attempts", methods=["GET", "POST"])
def handle_attempts():
    sb = get_supabase()
    if not sb:
        return jsonify({"error": "Supabase is not configured in backend/.env"}), 503

    if request.method == "GET":
        user_id = request.args.get("user_id")
        if not user_id:
            return jsonify({"error": "user_id is required"}), 400
        res = (
            sb.table("reading_attempts")
            .select("*, reading_exercises(level, malayalam_text, difficulty_tag)")
            .eq("user_id", user_id)
            .order("attempted_at", desc=True)
            .execute()
        )
        return jsonify({"attempts": res.data or []}), 200

    data = request.get_json(silent=True) or {}
    payload = {
        "user_id": data.get("user_id"),
        "exercise_id": data.get("exercise_id"),
        "accuracy_score": data.get("accuracy_score", 100.0),
        "time_taken_sec": data.get("time_taken_sec", 0),
        "status": data.get("status", "completed"),
    }
    if not payload["user_id"] or not payload["exercise_id"]:
        return jsonify({"error": "user_id and exercise_id are required"}), 400

    res = sb.table("reading_attempts").insert(payload).execute()
    return jsonify({"attempt": res.data[0] if res.data else payload}), 201


@app.route("/api/difficult-units", methods=["GET", "POST", "DELETE"])
def handle_difficult_units():
    sb = get_supabase()
    if not sb:
        return jsonify({"error": "Supabase is not configured in backend/.env"}), 503

    if request.method == "GET":
        user_id = request.args.get("user_id")
        if not user_id:
            return jsonify({"error": "user_id is required"}), 400
        res = (
            sb.table("difficult_units")
            .select("*")
            .eq("user_id", user_id)
            .order("error_count", desc=True)
            .execute()
        )
        return jsonify({"units": res.data or []}), 200

    data = request.get_json(silent=True) or {}
    user_id = data.get("user_id")
    grapheme = unicodedata.normalize("NFC", data.get("grapheme", "").strip())
    if not user_id or not grapheme:
        return jsonify({"error": "user_id and grapheme are required"}), 400

    if request.method == "DELETE":
        sb.table("difficult_units").delete().eq("user_id", user_id).eq("grapheme", grapheme).execute()
        return jsonify({"deleted": grapheme}), 200

    existing = (
        sb.table("difficult_units")
        .select("*")
        .eq("user_id", user_id)
        .eq("grapheme", grapheme)
        .execute()
    )
    if existing.data:
        new_count = existing.data[0]["error_count"] + 1
        res = (
            sb.table("difficult_units")
            .update({
                "error_count": new_count,
                "last_practiced": datetime.now(timezone.utc).isoformat(),
            })
            .eq("unit_id", existing.data[0]["unit_id"])
            .execute()
        )
    else:
        res = (
            sb.table("difficult_units")
            .insert({"user_id": user_id, "grapheme": grapheme, "error_count": 1})
            .execute()
        )
    return jsonify({"unit": res.data[0] if res.data else None}), 200


@app.route("/api/students", methods=["GET"])
def list_students():
    sb = get_supabase()
    students = []
    if sb:
        res = (
            sb.table("users")
            .select("user_id, full_name, email, grade_level")
            .eq("role", "student")
            .execute()
        )
        students = res.data or []
    students.append({
        "user_id": "demo-student",
        "full_name": "Arjun Nair (Sample Student)",
        "email": "arjun.student@vayanamitra.edu",
        "grade_level": "Class 4",
    })
    return jsonify({"students": students}), 200


@app.route("/api/dashboard", methods=["GET"])
def get_dashboard():
    user_id = request.args.get("user_id") or "demo-student"
    return jsonify(_collect_dashboard_data(user_id)), 200


@app.route("/api/report/pdf", methods=["GET"])
def export_pdf_report():
    user_id = request.args.get("user_id") or "demo-student"
    dash = _collect_dashboard_data(user_id)
    pdf_stream = build_progress_pdf(
        student_info=dash["student"],
        summary=dash["summary"],
        difficult_units=dash["difficult_units"],
        attempts=dash["attempts"],
    )
    return send_file(
        pdf_stream,
        mimetype="application/pdf",
        as_attachment=True,
        download_name="VAYANAMITRA_Progress_Report.pdf",
    )


@app.route("/api/quiz/generate", methods=["GET"])
def generate_quiz():
    level = request.args.get("level", "word")
    sb = get_supabase()

    if sb:
        query = sb.table("reading_exercises").select("*")
        if level and level != "all":
            query = query.eq("level", level)
        res = query.execute()
        pool = res.data or DEFAULT_EXERCISES
    else:
        pool = (
            [e for e in DEFAULT_EXERCISES if e["level"] == level]
            if level and level != "all"
            else DEFAULT_EXERCISES
        )

    word_pool = [e for e in pool if len(e["malayalam_text"].split()) <= 3] or pool
    puzzles = [build_syllable_puzzle(ex) for ex in word_pool]
    return jsonify({"puzzles": puzzles}), 200


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 5000)), debug=True)