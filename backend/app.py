import os
from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
from services.syllable_segmenter import segment_text
from services.tts_service import synthesize_malayalam

load_dotenv()

app = Flask(__name__)
CORS(app)

# Built-in fallback exercises before Supabase credentials are added
DEFAULT_EXERCISES = [
    {"exercise_id": 1, "level": "letter", "malayalam_text": "അ ആ ഇ ഈ ഉ ഊ", "difficulty_tag": "Vowels"},
    {"exercise_id": 2, "level": "letter", "malayalam_text": "ക ഖ ഗ ഘ ങ", "difficulty_tag": "Consonants"},
    {"exercise_id": 3, "level": "word", "malayalam_text": "കമലം", "difficulty_tag": "Simple Word"},
    {"exercise_id": 4, "level": "word", "malayalam_text": "മഴവില്ല്", "difficulty_tag": "Chillu Word"},
    {"exercise_id": 5, "level": "word", "malayalam_text": "വിദ്യാലയം", "difficulty_tag": "Conjunct Word"},
    {"exercise_id": 6, "level": "word", "malayalam_text": "നമസ്കാരം", "difficulty_tag": "Conjunct Word"},
    {"exercise_id": 7, "level": "word", "malayalam_text": "ചന്ദ്രക്കല", "difficulty_tag": "Conjunct Word"},
    {"exercise_id": 8, "level": "sentence", "malayalam_text": "കുട്ടികൾ പുസ്തകം വായിക്കുന്നു.", "difficulty_tag": "Basic Sentence"},
]


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "project": "VAYANAMITRA",
        "version": "1.0.0"
    }), 200


@app.route("/api/exercises", methods=["GET"])
def get_exercises():
    level = request.args.get("level")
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


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 5000)), debug=True)