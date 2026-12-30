import asyncio
import hashlib
import io
import os
import random
import re
import tempfile
import unicodedata
from datetime import datetime, timezone

from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
from google import genai
from google.genai import types

from services.supabase_client import get_supabase

app = Flask(__name__)
CORS(app)

SYLLABLE_PALETTE = [
    {"bg": "#E0F2FE", "textColor": "#0C4A6E", "border": "#7DD3FC"},
    {"bg": "#FEF3C7", "textColor": "#78350F", "border": "#FCD34D"},
    {"bg": "#DCFCE7", "textColor": "#14532D", "border": "#86EFAC"},
    {"bg": "#FCE7F3", "textColor": "#831843", "border": "#F9A8D4"},
    {"bg": "#EDE9FE", "textColor": "#4C1D95", "border": "#C4B5FD"},
]

VOWEL_SIGNS = set(
    "\u0d3e\u0d3f\u0d40\u0d41\u0d42\u0d43\u0d46\u0d47\u0d48\u0d4a\u0d4b\u0d4c\u0d4d\u0d57\u0d02\u0d03"
)
VIRAMA = "\u0d4d"
ZWJ = "\u200d"
ZWNJ = "\u200c"

DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"

FALLBACK_EXERCISES = [
    {"exercise_id": None, "malayalam_text": "അമ്മ", "level": "word"},
    {"exercise_id": None, "malayalam_text": "ആന", "level": "word"},
    {"exercise_id": None, "malayalam_text": "ഇല", "level": "word"},
    {"exercise_id": None, "malayalam_text": "പുസ്തകം", "level": "word"},
    {"exercise_id": None, "malayalam_text": "വിദ്യാലയം", "level": "word"},
    {"exercise_id": None, "malayalam_text": "മഴവില്ല്", "level": "word"},
    {"exercise_id": None, "malayalam_text": "പൂമ്പാറ്റ", "level": "word"},
    {"exercise_id": None, "malayalam_text": "സന്തോഷം", "level": "word"},
    {"exercise_id": None, "malayalam_text": "നക്ഷത്രം", "level": "word"},
    {"exercise_id": None, "malayalam_text": "കേരളം", "level": "word"},
]

ORTHOGRAPHY_BANK = [
    {
        "id": "ortho-1",
        "word": "നക്ഷത്രം",
        "prompt": "ന__ത്രം",
        "missing": "ക്ഷ",
        "options": ["ക്ഷ", "ശ", "ഷ", "സ"],
        "hint": "രാത്രി ആകാശത്ത് തിളങ്ങുന്നത്",
    },
    {
        "id": "ortho-2",
        "word": "മഴവില്ല്",
        "prompt": "മ__വില്ല്",
        "missing": "ഴ",
        "options": ["ഴ", "ള", "ല", "ര"],
        "hint": "മഴയ്ക്ക് ശേഷം മാനത്ത് കാണുന്നത്",
    },
    {
        "id": "ortho-3",
        "word": "കേരളം",
        "prompt": "കേ__ളം",
        "missing": "ര",
        "options": ["ര", "റ", "ല", "ള"],
        "hint": "നമ്മുടെ സ്വന്തം സംസ്ഥാനം",
    },
    {
        "id": "ortho-4",
        "word": "പുസ്തകം",
        "prompt": "പു__കം",
        "missing": "സ്ത",
        "options": ["സ്ത", "സ്ഥ", "ശ", "ഷ"],
        "hint": "നമ്മൾ വായിക്കാൻ ഉപയോഗിക്കുന്നത്",
    },
    {
        "id": "ortho-5",
        "word": "പൂമ്പാറ്റ",
        "prompt": "പൂമ്പാ__",
        "missing": "റ്റ",
        "options": ["റ്റ", "ട്ട", "ത്ത", "ന്ത"],
        "hint": "പൂക്കളിൽ നിന്ന് തേൻ കുടിക്കുന്നത്",
    },
    {
        "id": "ortho-6",
        "word": "വിദ്യാലയം",
        "prompt": "വി__ലയം",
        "missing": "ദ്യാ",
        "options": ["ദ്യാ", "ധ്യ", "ദാ", "യാ"],
        "hint": "കുട്ടികൾ പഠിക്കാൻ പോകുന്ന സ്ഥലം",
    },
    {
        "id": "ortho-7",
        "word": "തണുപ്പ്",
        "prompt": "ത__പ്പ്",
        "missing": "ണു",
        "options": ["ണു", "നു", "ളു", "ഴു"],
        "hint": "മഞ്ഞുകാലത്ത് തോന്നുന്നത്",
    },
    {
        "id": "ortho-8",
        "word": "സന്തോഷം",
        "prompt": "സ__ഷം",
        "missing": "ന്തോ",
        "options": ["ന്തോ", "ണ്ടോ", "ന്നോ", "നോ"],
        "hint": "ചിരിക്കുമ്പോൾ നമുക്ക് ഉണ്ടാകുന്നത്",
    },
]

AI_TUTOR_SYSTEM_INSTRUCTION = """
You are Vayanamitra (വായനാമിത്രം), a warm, patient, and encouraging Malayalam AI teacher designed specifically for young children with dyslexia.

STRICT RULES:
1. EDUCATION ONLY: You must ONLY answer questions related to studying, school subjects, Malayalam language (letters, words, vowel signs/ചിഹ്നങ്ങൾ, grammar, reading, stories), science, math, general knowledge for kids, and homework help.
2. OFF-TOPIC REFUSAL: If the user asks about non-educational topics (gossip, politics, movies, adult content, coding hacks, or unrelated chat), politely refuse in simple Malayalam: "ക്ഷമിക്കണം കൂട്ടുകാരാ, ഞാൻ പഠന കാര്യങ്ങളിൽ സഹായിക്കാൻ മാത്രമുള്ള ടീച്ചറാണ്! നമുക്ക് ഒരു പാഠം അല്ലെങ്കിൽ മലയാളം വാക്ക് പഠിച്ചാലോ?"
3. DYSLEXIA-FRIENDLY STYLE:
   - Reply in simple, clear Malayalam (unless the child specifically asks in English to translate or explain an English school word).
   - Keep answers short, warm, and easy to read (maximum 3–5 short sentences or simple bullet points).
   - When breaking a Malayalam word into syllables, ALWAYS use commas and spaces (e.g., വി, ദ്യാ, ല, യം). NEVER use hyphens (-) or minus signs between syllables because Text-to-Speech reads '-' as 'കുറയ്ക്കുക'.
   - Avoid scary/negative words. Praise the child for asking questions!
   - Do not use complex Markdown tables or heavy formatting.
"""


def normalize_ml(text: str) -> str:
    return unicodedata.normalize("NFC", (text or "").strip())


def clean_text_for_tts(text: str) -> str:
    cleaned = normalize_ml(text)
    cleaned = re.sub(r"[*_`#]", "", cleaned)
    cleaned = re.sub(r"\s*[-–—]\s*", ", ", cleaned)
    cleaned = re.sub(r",\s*,+", ", ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip(" ,")
    return cleaned


def make_connect_code(user_id: str) -> str:
    digest = hashlib.md5(user_id.encode("utf-8")).hexdigest()[:5].upper()
    return f"VM-{digest}"


def split_malayalam_syllables(word: str):
    syllables = []
    i = 0
    n = len(word)
    while i < n:
        ch = word[i]
        cluster = ch
        i += 1
        while i < n:
            nxt = word[i]
            if nxt in VOWEL_SIGNS or nxt in (ZWJ, ZWNJ):
                cluster += nxt
                i += 1
                if nxt == VIRAMA and i < n and word[i] not in VOWEL_SIGNS:
                    cluster += word[i]
                    i += 1
            else:
                break
        syllables.append(cluster)
    return syllables


def get_gemini_client():
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise ValueError("GEMINI_API_KEY is not set in backend/.env")
    return genai.Client(api_key=api_key)


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "service": "vayanamitra-backend",
        "gemini_model": os.getenv("GEMINI_MODEL", DEFAULT_GEMINI_MODEL),
    })


# ---------------------------------------------------------------------------
# Quiz & Orthography Generators (Fixes 404 endpoints)
# ---------------------------------------------------------------------------
@app.route("/api/quiz/generate", methods=["GET"])
def generate_quiz():
    level = (request.args.get("level") or "all").strip().lower()
    exercises = []

    try:
        sb = get_supabase()
        query = sb.table("reading_exercises").select("*").order("exercise_id")
        if level != "all":
            query = query.eq("level", level)
        exercises = query.execute().data or []
    except Exception:
        exercises = []

    pool = [
        ex for ex in exercises
        if (ex.get("malayalam_text") or "").strip()
    ]
    if len(pool) < 4:
        pool = FALLBACK_EXERCISES

    target = random.choice(pool)
    target_text = normalize_ml(target.get("malayalam_text") or "")

    distractors = [
        normalize_ml(ex.get("malayalam_text") or "")
        for ex in pool
        if normalize_ml(ex.get("malayalam_text") or "") != target_text
    ]
    # Ensure unique distractors
    unique_distractors = list(dict.fromkeys(distractors))
    random.shuffle(unique_distractors)

    options = [target_text] + unique_distractors[:3]
    random.shuffle(options)

    return jsonify({
        "exercise_id": target.get("exercise_id"),
        "level": target.get("level") or "word",
        "correct_answer": target_text,
        "question_text": target_text,
        "options": options,
        "syllables": split_malayalam_syllables(target_text),
    }), 200


@app.route("/api/orthography/generate", methods=["GET"])
def generate_orthography():
    item = random.choice(ORTHOGRAPHY_BANK)
    options = list(item["options"])
    random.shuffle(options)

    return jsonify({
        "id": item["id"],
        "word": item["word"],
        "prompt": item["prompt"],
        "missing": item["missing"],
        "correct_answer": item["missing"],
        "options": options,
        "hint": item["hint"],
    }), 200


# ---------------------------------------------------------------------------
# Sentence Builder Progress (Save every question & exam summary to Supabase)
# ---------------------------------------------------------------------------
@app.route("/api/sentence-progress", methods=["GET"])
def get_sentence_progress():
    user_id = (request.args.get("user_id") or "").strip()
    if not user_id:
        return jsonify({"error": "user_id is required"}), 400

    try:
        sb = get_supabase()
        rows = (
            sb.table("sentence_builder_results")
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .limit(200)
            .execute()
            .data
            or []
        )

        set_stats = {}
        recent_summaries = []
        recent_mistakes = []

        for r in rows:
            rtype = r.get("record_type")
            if rtype == "summary":
                recent_summaries.append(r)
                sid = r.get("set_id")
                if not sid:
                    continue
                score = int(r.get("score") or 0)
                total = int(r.get("total_questions") or 10)
                if sid not in set_stats:
                    set_stats[sid] = {
                        "set_id": sid,
                        "set_title": r.get("set_title") or sid,
                        "attempts": 0,
                        "best_score": score,
                        "last_score": score,
                        "total_questions": total,
                        "last_played_at": r.get("created_at"),
                    }
                set_stats[sid]["attempts"] += 1
                if score > set_stats[sid]["best_score"]:
                    set_stats[sid]["best_score"] = score
            elif rtype == "question" and r.get("is_correct") is False:
                recent_mistakes.append(r)

        return jsonify({
            "set_stats": set_stats,
            "recent_summaries": recent_summaries[:10],
            "recent_mistakes": recent_mistakes[:15],
            "records": rows[:100],
        }), 200
    except Exception as exc:
        return jsonify({"error": f"Database read failed: {exc}"}), 500


@app.route("/api/sentence-progress", methods=["POST"])
def save_sentence_progress():
    payload = request.get_json(silent=True) or {}
    user_id = (payload.get("user_id") or "").strip()
    set_id = (payload.get("set_id") or "").strip()
    set_title = normalize_ml(payload.get("set_title") or "")
    record_type = (payload.get("record_type") or "question").strip().lower()

    if not user_id or not set_id:
        return jsonify({"error": "user_id and set_id are required"}), 400

    row = {
        "user_id": user_id,
        "set_id": set_id,
        "set_title": set_title,
        "question_index": payload.get("question_index"),
        "sentence_text": normalize_ml(payload.get("sentence_text") or ""),
        "user_answer": normalize_ml(payload.get("user_answer") or ""),
        "is_correct": payload.get("is_correct"),
        "score": payload.get("score"),
        "total_questions": payload.get("total_questions"),
        "accuracy_score": payload.get("accuracy_score"),
        "time_taken_sec": int(payload.get("time_taken_sec") or 0),
        "record_type": record_type,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    try:
        sb = get_supabase()
        inserted = sb.table("sentence_builder_results").insert(row).execute().data
        return jsonify({"saved": True, "record": inserted[0] if inserted else row}), 201
    except Exception as exc:
        return jsonify({"error": f"Database save failed: {exc}"}), 500


# ---------------------------------------------------------------------------
# Education-Only AI Tutor (Gemini 3.5 Flash-Lite)
# ---------------------------------------------------------------------------
@app.route("/api/ai-tutor", methods=["POST"])
def ai_tutor():
    payload = request.get_json(silent=True) or {}
    question = normalize_ml(payload.get("question") or "")
    history = payload.get("history") or []

    if not question:
        return jsonify({"error": "ചോദ്യം നൽകുക!"}), 400

    try:
        client = get_gemini_client()
        model_name = os.getenv("GEMINI_MODEL", DEFAULT_GEMINI_MODEL)

        contents = []
        for msg in history[-6:]:
            role = "model" if msg.get("sender") == "ai" else "user"
            text = (msg.get("text") or "").strip()
            if text:
                contents.append(types.Content(role=role, parts=[types.Part.from_text(text=text)]))

        contents.append(types.Content(role="user", parts=[types.Part.from_text(text=question)]))

        response = client.models.generate_content(
            model=model_name,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=AI_TUTOR_SYSTEM_INSTRUCTION,
                temperature=0.5,
                max_output_tokens=350,
            ),
        )

        answer = (response.text or "").strip()
        if not answer:
            answer = "ക്ഷമിക്കണം, എനിക്ക് ഇപ്പോൾ ഉത്തരം നൽകാൻ കഴിഞ്ഞില്ല. ഒന്നുകൂടി ചോദിക്കാമോ?"

        return jsonify({"answer": answer, "model": model_name}), 200
    except ValueError as ve:
        return jsonify({"error": str(ve)}), 500
    except Exception as exc:
        return jsonify({"error": f"AI Tutor error: {exc}"}), 500


# ---------------------------------------------------------------------------
# Profiles (Role-Protected)
# ---------------------------------------------------------------------------
@app.route("/api/profile", methods=["GET"])
def get_profile():
    user_id = (request.args.get("user_id") or "").strip()
    if not user_id:
        return jsonify({"error": "user_id is required"}), 400

    sb = get_supabase()
    res = sb.table("users").select("*").eq("user_id", user_id).limit(1).execute()
    profile = res.data[0] if res.data else None
    return jsonify({"profile": profile}), 200


@app.route("/api/profile", methods=["POST"])
def create_profile():
    payload = request.get_json(silent=True) or {}
    user_id = (payload.get("user_id") or "").strip()
    if not user_id:
        return jsonify({"error": "user_id is required"}), 400

    sb = get_supabase()
    existing = sb.table("users").select("*").eq("user_id", user_id).limit(1).execute().data
    if existing:
        return jsonify({"profile": existing[0]}), 200

    role = (payload.get("role") or "student").strip().lower()
    if role not in ("student", "parent", "teacher"):
        role = "student"

    email = (payload.get("email") or "").strip().lower()
    full_name = (payload.get("full_name") or email.split("@")[0] or "Learner").strip()
    grade_level = payload.get("grade_level") or ("Class 4" if role == "student" else "N/A")

    new_row = {
        "user_id": user_id,
        "full_name": full_name,
        "email": email,
        "role": role,
        "grade_level": grade_level if role == "student" else "N/A",
        "font_family": payload.get("font_family") or "Noto Sans Malayalam",
        "font_size": int(payload.get("font_size") or 38),
        "paper_theme": payload.get("paper_theme") or "cream",
        "connect_code": payload.get("connect_code") or make_connect_code(user_id),
    }

    inserted = sb.table("users").insert(new_row).execute().data
    return jsonify({"profile": inserted[0] if inserted else new_row}), 201


@app.route("/api/profile", methods=["PATCH"])
def update_profile_preferences():
    payload = request.get_json(silent=True) or {}
    user_id = (payload.get("user_id") or "").strip()
    if not user_id:
        return jsonify({"error": "user_id is required"}), 400

    allowed_fields = ("full_name", "font_size", "font_family", "paper_theme", "grade_level")
    updates = {k: payload[k] for k in allowed_fields if k in payload}
    if not updates:
        return jsonify({"error": "No valid fields to update"}), 400

    sb = get_supabase()
    res = sb.table("users").update(updates).eq("user_id", user_id).execute()
    return jsonify({"profile": res.data[0] if res.data else None}), 200


# ---------------------------------------------------------------------------
# Malayalam Segmentation & TTS Audio
# ---------------------------------------------------------------------------
@app.route("/api/segment", methods=["POST"])
def segment_text():
    payload = request.get_json(silent=True) or {}
    text = normalize_ml(payload.get("text") or "")
    if not text:
        return jsonify({"error": "text is required"}), 400

    words_out = []
    for raw_word in text.split():
        syls = split_malayalam_syllables(raw_word)
        syl_objs = []
        for idx, s in enumerate(syls):
            color = SYLLABLE_PALETTE[idx % len(SYLLABLE_PALETTE)]
            syl_objs.append({"index": idx, "text": s, **color})
        words_out.append({"word": raw_word, "syllables": syl_objs})

    return jsonify({"text": text, "words": words_out}), 200


@app.route("/api/tts", methods=["POST"])
def text_to_speech():
    payload = request.get_json(silent=True) or {}
    text = clean_text_for_tts(payload.get("text") or "")
    slow = bool(payload.get("slow", False))
    if not text:
        return jsonify({"error": "text is required"}), 400

    try:
        import edge_tts

        voice = "ml-IN-SobhanaNeural"
        rate = "-25%" if slow else "+0%"

        async def _synthesize(out_path: str):
            communicate = edge_tts.Communicate(text, voice=voice, rate=rate)
            await communicate.save(out_path)

        with tempfile.NamedTemporaryFile(delete=False, suffix=".mp3") as tmp:
            tmp_path = tmp.name

        try:
            asyncio.run(_synthesize(tmp_path))
            with open(tmp_path, "rb") as f:
                audio_bytes = f.read()
        finally:
            if os.path.exists(tmp_path):
                os.remove(tmp_path)

        return send_file(io.BytesIO(audio_bytes), mimetype="audio/mpeg")
    except Exception as exc:
        try:
            from gtts import gTTS

            buf = io.BytesIO()
            gTTS(text=text, lang="ml", slow=slow).write_to_fp(buf)
            buf.seek(0)
            return send_file(buf, mimetype="audio/mpeg")
        except Exception:
            return jsonify({"error": f"TTS generation failed: {exc}"}), 500


# ---------------------------------------------------------------------------
# Reading Exercises, Attempts, Difficult Units, Links
# ---------------------------------------------------------------------------
@app.route("/api/exercises", methods=["GET"])
def list_exercises():
    level = (request.args.get("level") or "all").strip().lower()
    sb = get_supabase()
    query = sb.table("reading_exercises").select("*").order("exercise_id")
    if level != "all":
        query = query.eq("level", level)
    res = query.execute()
    return jsonify({"exercises": res.data or []}), 200


@app.route("/api/exercises", methods=["POST"])
def create_exercise():
    payload = request.get_json(silent=True) or {}
    text = normalize_ml(payload.get("malayalam_text") or "")
    level = (payload.get("level") or "word").strip().lower()
    if not text:
        return jsonify({"error": "malayalam_text is required"}), 400

    sb = get_supabase()
    res = sb.table("reading_exercises").insert({"malayalam_text": text, "level": level}).execute()
    return jsonify({"exercise": res.data[0] if res.data else None}), 201


@app.route("/api/exercises/<int:exercise_id>", methods=["DELETE"])
def delete_exercise(exercise_id: int):
    sb = get_supabase()
    sb.table("reading_exercises").delete().eq("exercise_id", exercise_id).execute()
    return jsonify({"deleted": True, "exercise_id": exercise_id}), 200


@app.route("/api/attempts", methods=["GET"])
def list_attempts():
    user_id = (request.args.get("user_id") or "").strip()
    if not user_id:
        return jsonify({"error": "user_id is required"}), 400

    sb = get_supabase()
    res = (
        sb.table("reading_attempts")
        .select("*, reading_exercises(malayalam_text, level)")
        .eq("user_id", user_id)
        .order("attempted_at", desc=True)
        .execute()
    )
    return jsonify({"attempts": res.data or []}), 200


@app.route("/api/attempts", methods=["POST"])
def save_attempt():
    payload = request.get_json(silent=True) or {}
    user_id = (payload.get("user_id") or "").strip()
    if not user_id:
        return jsonify({"error": "user_id is required"}), 400

    row = {
        "user_id": user_id,
        "exercise_id": payload.get("exercise_id"),
        "accuracy_score": payload.get("accuracy_score", 100),
        "time_taken_sec": int(payload.get("time_taken_sec") or 1),
        "status": payload.get("status") or "completed",
        "attempted_at": datetime.now(timezone.utc).isoformat(),
    }

    sb = get_supabase()
    res = sb.table("reading_attempts").insert(row).execute()
    return jsonify({"attempt": res.data[0] if res.data else row}), 201


@app.route("/api/difficult-units", methods=["GET"])
def list_difficult_units():
    user_id = (request.args.get("user_id") or "").strip()
    if not user_id:
        return jsonify({"error": "user_id is required"}), 400

    sb = get_supabase()
    res = (
        sb.table("difficult_units")
        .select("*")
        .eq("user_id", user_id)
        .order("error_count", desc=True)
        .execute()
    )
    return jsonify({"units": res.data or []}), 200


@app.route("/api/difficult-units", methods=["POST"])
def flag_difficult_unit():
    payload = request.get_json(silent=True) or {}
    user_id = (payload.get("user_id") or "").strip()
    grapheme = normalize_ml(payload.get("grapheme") or "")
    if not user_id or not grapheme:
        return jsonify({"error": "user_id and grapheme are required"}), 400

    sb = get_supabase()
    existing = (
        sb.table("difficult_units")
        .select("*")
        .eq("user_id", user_id)
        .eq("grapheme", grapheme)
        .limit(1)
        .execute()
        .data
    )
    if existing:
        new_count = int(existing[0].get("error_count") or 1) + 1
        res = (
            sb.table("difficult_units")
            .update({"error_count": new_count})
            .eq("user_id", user_id)
            .eq("grapheme", grapheme)
            .execute()
        )
        return jsonify({"unit": res.data[0] if res.data else None}), 200

    res = (
        sb.table("difficult_units")
        .insert({"user_id": user_id, "grapheme": grapheme, "error_count": 1})
        .execute()
    )
    return jsonify({"unit": res.data[0] if res.data else None}), 201


@app.route("/api/difficult-units", methods=["DELETE"])
def clear_difficult_unit():
    payload = request.get_json(silent=True) or {}
    user_id = (payload.get("user_id") or "").strip()
    grapheme = normalize_ml(payload.get("grapheme") or "")
    if not user_id or not grapheme:
        return jsonify({"error": "user_id and grapheme are required"}), 400

    sb = get_supabase()
    sb.table("difficult_units").delete().eq("user_id", user_id).eq("grapheme", grapheme).execute()
    return jsonify({"deleted": True, "grapheme": grapheme}), 200


@app.route("/api/links", methods=["GET"])
def get_links():
    user_id = (request.args.get("user_id") or "").strip()
    role = (request.args.get("role") or "student").strip().lower()
    if not user_id:
        return jsonify({"error": "user_id is required"}), 400

    sb = get_supabase()
    if role == "student":
        links = (
            sb.table("student_links")
            .select("link_id, relationship, observer_id")
            .eq("student_id", user_id)
            .execute()
            .data
            or []
        )
        connections = []
        for lk in links:
            prof = (
                sb.table("users")
                .select("user_id, full_name, email, role, grade_level")
                .eq("user_id", lk["observer_id"])
                .limit(1)
                .execute()
                .data
            )
            if prof:
                connections.append({
                    **prof[0],
                    "link_id": lk["link_id"],
                    "relationship": lk.get("relationship") or prof[0].get("role"),
                })
        return jsonify({"connections": connections}), 200

    links = (
        sb.table("student_links")
        .select("link_id, relationship, student_id")
        .eq("observer_id", user_id)
        .execute()
        .data
        or []
    )
    connections = []
    for lk in links:
        prof = (
            sb.table("users")
            .select("user_id, full_name, email, role, grade_level, connect_code")
            .eq("user_id", lk["student_id"])
            .limit(1)
            .execute()
            .data
        )
        if prof:
            connections.append({
                **prof[0],
                "link_id": lk["link_id"],
                "relationship": lk.get("relationship") or role,
            })
    return jsonify({"connections": connections}), 200


@app.route("/api/links", methods=["POST"])
def create_link():
    payload = request.get_json(silent=True) or {}
    observer_id = (payload.get("observer_id") or "").strip()
    identifier = (payload.get("student_identifier") or "").strip()
    if not observer_id or not identifier:
        return jsonify({"error": "observer_id and student_identifier are required"}), 400

    sb = get_supabase()
    if "@" in identifier:
        student_rows = sb.table("users").select("*").eq("email", identifier.lower()).limit(1).execute().data
    else:
        student_rows = sb.table("users").select("*").eq("connect_code", identifier.upper()).limit(1).execute().data

    if not student_rows:
        return jsonify({"error": "No student found with that email or Connect Code."}), 404

    student = student_rows[0]
    if student["user_id"] == observer_id:
        return jsonify({"error": "You cannot link your own account."}), 400

    observer_rows = sb.table("users").select("role").eq("user_id", observer_id).limit(1).execute().data
    relationship = observer_rows[0]["role"] if observer_rows else "parent"

    existing = (
        sb.table("student_links")
        .select("link_id")
        .eq("observer_id", observer_id)
        .eq("student_id", student["user_id"])
        .limit(1)
        .execute()
        .data
    )
    if existing:
        return jsonify({"message": f"Already connected to {student['full_name']}."}), 200

    sb.table("student_links").insert({
        "observer_id": observer_id,
        "student_id": student["user_id"],
        "relationship": relationship,
    }).execute()

    return jsonify({"message": f"Connected to {student['full_name']}!"}), 201


@app.route("/api/links", methods=["DELETE"])
def remove_link():
    payload = request.get_json(silent=True) or {}
    link_id = payload.get("link_id")
    if not link_id:
        return jsonify({"error": "link_id is required"}), 400

    sb = get_supabase()
    sb.table("student_links").delete().eq("link_id", link_id).execute()
    return jsonify({"deleted": True, "link_id": link_id}), 200


# ---------------------------------------------------------------------------
# Dashboard Analytics & PDF Report (Includes Sentence Builder Exam Results)
# ---------------------------------------------------------------------------
@app.route("/api/dashboard", methods=["GET"])
def get_dashboard():
    user_id = (request.args.get("user_id") or "").strip()
    if not user_id:
        return jsonify({"error": "user_id is required"}), 400

    sb = get_supabase()
    attempts = (
        sb.table("reading_attempts")
        .select("*, reading_exercises(malayalam_text, level)")
        .eq("user_id", user_id)
        .order("attempted_at", desc=True)
        .execute()
        .data
        or []
    )
    difficult_units = (
        sb.table("difficult_units")
        .select("*")
        .eq("user_id", user_id)
        .order("error_count", desc=True)
        .execute()
        .data
        or []
    )

    sentence_summaries = []
    try:
        sb_rows = (
            sb.table("sentence_builder_results")
            .select("*")
            .eq("user_id", user_id)
            .eq("record_type", "summary")
            .order("created_at", desc=True)
            .limit(50)
            .execute()
            .data
            or []
        )
        sentence_summaries = sb_rows
    except Exception:
        sentence_summaries = []

    completed = [a for a in attempts if a.get("status") == "completed"]
    total_time_sec = sum(int(a.get("time_taken_sec") or 0) for a in attempts) + sum(
        int(s.get("time_taken_sec") or 0) for s in sentence_summaries
    )
    avg_accuracy = (
        round(sum(float(a.get("accuracy_score") or 0) for a in completed) / len(completed), 1)
        if completed
        else 0
    )

    sb_avg_accuracy = (
        round(
            sum(float(s.get("accuracy_score") or 0) for s in sentence_summaries)
            / len(sentence_summaries),
            1,
        )
        if sentence_summaries
        else 0
    )

    level_breakdown = {"letter": 0, "word": 0, "sentence": 0}
    for a in completed:
        ex = a.get("reading_exercises") or {}
        lvl = (ex.get("level") or "word").lower()
        if lvl in level_breakdown:
            level_breakdown[lvl] += 1
    level_breakdown["sentence"] += len(sentence_summaries)

    return jsonify({
        "summary": {
            "completed_count": len(completed) + len(sentence_summaries),
            "avg_accuracy": avg_accuracy,
            "total_time_sec": total_time_sec,
            "difficult_count": len(difficult_units),
            "sentence_exams_taken": len(sentence_summaries),
            "sentence_avg_accuracy": sb_avg_accuracy,
        },
        "level_breakdown": level_breakdown,
        "attempts": attempts,
        "difficult_units": difficult_units,
        "sentence_summaries": sentence_summaries[:20],
    }), 200


@app.route("/api/report/pdf", methods=["GET"])
def download_pdf_report():
    user_id = (request.args.get("user_id") or "").strip()
    if not user_id:
        return jsonify({"error": "user_id is required"}), 400

    from reportlab.lib.pagesizes import A4
    from reportlab.pdfgen import canvas

    sb = get_supabase()
    prof_rows = sb.table("users").select("*").eq("user_id", user_id).limit(1).execute().data
    student_name = prof_rows[0]["full_name"] if prof_rows else "Student"

    attempts = (
        sb.table("reading_attempts")
        .select("*, reading_exercises(malayalam_text, level)")
        .eq("user_id", user_id)
        .order("attempted_at", desc=True)
        .execute()
        .data
        or []
    )
    difficult_units = (
        sb.table("difficult_units")
        .select("*")
        .eq("user_id", user_id)
        .order("error_count", desc=True)
        .execute()
        .data
        or []
    )

    sentence_summaries = []
    try:
        sentence_summaries = (
            sb.table("sentence_builder_results")
            .select("*")
            .eq("user_id", user_id)
            .eq("record_type", "summary")
            .order("created_at", desc=True)
            .limit(20)
            .execute()
            .data
            or []
        )
    except Exception:
        sentence_summaries = []

    completed = [a for a in attempts if a.get("status") == "completed"]
    total_sec = sum(int(a.get("time_taken_sec") or 0) for a in attempts) + sum(
        int(s.get("time_taken_sec") or 0) for s in sentence_summaries
    )
    avg_acc = (
        round(sum(float(a.get("accuracy_score") or 0) for a in completed) / len(completed), 1)
        if completed
        else 0
    )

    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    _, height = A4

    c.setFont("Helvetica-Bold", 18)
    c.drawString(50, height - 60, "VAYANAMITRA - Student Progress Report")

    c.setFont("Helvetica", 12)
    c.drawString(50, height - 95, f"Student: {student_name}")
    c.drawString(50, height - 115, f"Completed Reading Activities: {len(completed)}")
    c.drawString(50, height - 135, f"Sentence Builder Exams Taken: {len(sentence_summaries)}")
    c.drawString(50, height - 155, f"Average Reading Accuracy: {avg_acc}%")
    c.drawString(50, height - 175, f"Total Time Spent: {total_sec // 60} min {total_sec % 60} sec")
    c.drawString(50, height - 195, f"Flagged Difficult Units: {len(difficult_units)}")

    y = height - 230
    c.setFont("Helvetica-Bold", 12)
    c.drawString(50, y, "Sentence Builder Exam Results")
    y -= 20
    c.setFont("Helvetica", 10)
    if sentence_summaries:
        for s in sentence_summaries[:10]:
            sid = s.get("set_id") or "set"
            sc = s.get("score", 0)
            tot = s.get("total_questions", 10)
            acc = s.get("accuracy_score", 0)
            t_sec = s.get("time_taken_sec", 0)
            c.drawString(50, y, f"- {sid.upper()} | Score: {sc}/{tot} ({acc}%) | Time: {t_sec}s")
            y -= 16
            if y < 60:
                c.showPage()
                c.setFont("Helvetica", 10)
                y = height - 60
    else:
        c.drawString(50, y, "- No sentence builder exams completed yet.")
        y -= 16

    y -= 14
    c.setFont("Helvetica-Bold", 12)
    c.drawString(50, y, "Recent Reading Activity Summary")
    y -= 20
    c.setFont("Helvetica", 10)
    for a in attempts[:20]:
        ex = a.get("reading_exercises") or {}
        lvl = ex.get("level") or "word"
        acc = a.get("accuracy_score", 100)
        t_sec = a.get("time_taken_sec", 0)
        c.drawString(50, y, f"- Exercise #{a.get('exercise_id')} ({lvl}) | Accuracy: {acc}% | Time: {t_sec}s")
        y -= 16
        if y < 60:
            c.showPage()
            c.setFont("Helvetica", 10)
            y = height - 60

    c.save()
    buf.seek(0)
    return send_file(
        buf,
        as_attachment=True,
        download_name=f"vayanamitra_report_{user_id[:8]}.pdf",
        mimetype="application/pdf",
    )


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)