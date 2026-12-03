import os
import unicodedata
from datetime import datetime, timezone
from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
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


@app.route("/api/health", methods=["GET"])
def health():
    sb = get_supabase()
    return jsonify({
        "status": "ok",
        "project": "VAYANAMITRA",
        "database": "connected" if sb else "fallback_local"
    }), 200


@app.route("/api/exercises", methods=["GET"])
def get_exercises():
    level = request.args.get("level")
    sb = get_supabase()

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


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 5000)), debug=True)