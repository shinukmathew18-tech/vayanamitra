import os
import unicodedata
from datetime import datetime, timezone
from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
from links_routes import register_link_routes
from services.orthography_generator import build_orthography_drill
from services.pdf_report import build_progress_pdf
from services.quiz_generator import build_syllable_puzzle
from services.supabase_client import get_supabase
from services.syllable_segmenter import segment_text
from services.tts_service import synthesize_malayalam

load_dotenv()

app = Flask(__name__)
CORS(app)

_initial_supabase = get_supabase()
if _initial_supabase:
    register_link_routes(app, _initial_supabase)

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

# Per-user isolated fallback store (used only if Supabase keys are offline)
_LOCAL_USER_SPACES: dict[str, dict] = {}


def _get_local_space(user_id: str) -> dict:
    if user_id not in _LOCAL_USER_SPACES:
        _LOCAL_USER_SPACES[user_id] = {
            "profile": {
                "user_id": user_id,
                "full_name": "Student",
                "email": "",
                "role": "student",
                "grade_level": "Class 4",
                "paper_theme": "cream",
                "font_size": 38,
                "font_family": "Noto Sans Malayalam",
            },
            "attempts": [],
            "difficult_units": [],
        }
    return _LOCAL_USER_SPACES[user_id]


def _collect_dashboard_data(user_id: str) -> dict:
    sb = get_supabase()
    if sb:
        user_res = sb.table("users").select("*").eq("user_id", user_id).execute()
        student = (
            user_res.data[0]
            if user_res.data
            else {"user_id": user_id, "full_name": "Student", "email": "", "grade_level": "N/A"}
        )
        student["mode"] = "Isolated Supabase Workspace"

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
    else:
        space = _get_local_space(user_id)
        student = dict(space["profile"])
        student["mode"] = "Isolated Local Workspace"
        attempts = space["attempts"]
        difficult_units = space["difficult_units"]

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


@app.route("/api/profile", methods=["GET", "POST", "PATCH"])
def handle_profile():
    sb = get_supabase()
    data = request.get_json(silent=True) or {}
    user_id = request.args.get("user_id") or data.get("user_id")
    if not user_id:
        return jsonify({"error": "user_id is required"}), 400

    if request.method == "GET":
        if sb:
            res = sb.table("users").select("*").eq("user_id", user_id).execute()
            if res.data:
                return jsonify({"profile": res.data[0]}), 200
            return jsonify({"profile": None}), 200
        return jsonify({"profile": _get_local_space(user_id)["profile"]}), 200

    # Upsert or update personal workspace profile & visual preferences
    allowed_fields = {
        "full_name",
        "email",
        "role",
        "grade_level",
        "paper_theme",
        "font_size",
        "font_family",
    }
    updates = {k: v for k, v in data.items() if k in allowed_fields and v is not None}

    if sb:
        existing = sb.table("users").select("*").eq("user_id", user_id).execute()
        if existing.data:
            res = sb.table("users").update(updates).eq("user_id", user_id).execute()
        else:
            insert_payload = {"user_id": user_id, **updates}
            res = sb.table("users").insert(insert_payload).execute()
        return jsonify({"profile": res.data[0] if res.data else updates}), 200

    space = _get_local_space(user_id)
    space["profile"].update(updates)
    return jsonify({"profile": space["profile"]}), 200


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

    if request.method == "GET":
        user_id = request.args.get("user_id")
        if not user_id:
            return jsonify({"error": "user_id is required"}), 400
        if sb:
            res = (
                sb.table("reading_attempts")
                .select("*, reading_exercises(level, malayalam_text, difficulty_tag)")
                .eq("user_id", user_id)
                .order("attempted_at", desc=True)
                .execute()
            )
            return jsonify({"attempts": res.data or []}), 200
        return jsonify({"attempts": _get_local_space(user_id)["attempts"]}), 200

    data = request.get_json(silent=True) or {}
    user_id = data.get("user_id")
    exercise_id = data.get("exercise_id")
    if not user_id or not exercise_id:
        return jsonify({"error": "user_id and exercise_id are required"}), 400

    payload = {
        "user_id": user_id,
        "exercise_id": exercise_id,
        "accuracy_score": data.get("accuracy_score", 100.0),
        "time_taken_sec": data.get("time_taken_sec", 0),
        "status": data.get("status", "completed"),
    }

    if sb:
        res = sb.table("reading_attempts").insert(payload).execute()
        return jsonify({"attempt": res.data[0] if res.data else payload}), 201

    space = _get_local_space(user_id)
    ex_meta = next((e for e in DEFAULT_EXERCISES if e["exercise_id"] == exercise_id), {})
    local_record = {
        **payload,
        "attempt_id": len(space["attempts"]) + 1,
        "attempted_at": datetime.now(timezone.utc).isoformat(),
        "reading_exercises": {
            "level": ex_meta.get("level", "word"),
            "malayalam_text": ex_meta.get("malayalam_text", ""),
            "difficulty_tag": ex_meta.get("difficulty_tag", "custom"),
        },
    }
    space["attempts"].insert(0, local_record)
    return jsonify({"attempt": local_record}), 201


@app.route("/api/difficult-units", methods=["GET", "POST", "DELETE"])
def handle_difficult_units():
    sb = get_supabase()

    if request.method == "GET":
        user_id = request.args.get("user_id")
        if not user_id:
            return jsonify({"error": "user_id is required"}), 400
        if sb:
            res = (
                sb.table("difficult_units")
                .select("*")
                .eq("user_id", user_id)
                .order("error_count", desc=True)
                .execute()
            )
            return jsonify({"units": res.data or []}), 200
        return jsonify({"units": _get_local_space(user_id)["difficult_units"]}), 200

    data = request.get_json(silent=True) or {}
    user_id = data.get("user_id")
    grapheme = unicodedata.normalize("NFC", data.get("grapheme", "").strip())
    if not user_id or not grapheme:
        return jsonify({"error": "user_id and grapheme are required"}), 400

    if sb:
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

    space = _get_local_space(user_id)
    if request.method == "DELETE":
        space["difficult_units"] = [u for u in space["difficult_units"] if u["grapheme"] != grapheme]
        return jsonify({"deleted": grapheme}), 200

    for u in space["difficult_units"]:
        if u["grapheme"] == grapheme:
            u["error_count"] += 1
            return jsonify({"unit": u}), 200
    new_u = {"grapheme": grapheme, "error_count": 1}
    space["difficult_units"].append(new_u)
    return jsonify({"unit": new_u}), 200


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
    else:
        for uid, space in _LOCAL_USER_SPACES.items():
            prof = space["profile"]
            if prof.get("role") == "student":
                students.append({
                    "user_id": uid,
                    "full_name": prof.get("full_name", "Student"),
                    "email": prof.get("email", ""),
                    "grade_level": prof.get("grade_level", "Class 4"),
                })
    return jsonify({"students": students}), 200


@app.route("/api/dashboard", methods=["GET"])
def get_dashboard():
    user_id = request.args.get("user_id")
    if not user_id:
        return jsonify({"error": "user_id is required"}), 400
    return jsonify(_collect_dashboard_data(user_id)), 200


@app.route("/api/report/pdf", methods=["GET"])
def export_pdf_report():
    user_id = request.args.get("user_id")
    if not user_id:
        return jsonify({"error": "user_id is required"}), 400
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
        download_name=f"VAYANAMITRA_{dash['student'].get('full_name', 'Student')}_Report.pdf",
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


@app.route("/api/orthography/generate", methods=["GET"])
def generate_orthography():
    sb = get_supabase()
    if sb:
        res = sb.table("reading_exercises").select("*").neq("level", "letter").execute()
        pool = res.data or [e for e in DEFAULT_EXERCISES if e["level"] != "letter"]
    else:
        pool = [e for e in DEFAULT_EXERCISES if e["level"] != "letter"]

    drills = build_orthography_drill(pool)
    return jsonify({"drills": drills}), 200


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 5000)), debug=True)