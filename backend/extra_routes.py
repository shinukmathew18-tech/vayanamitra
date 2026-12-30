import random
from flask import Blueprint, jsonify, request

extra_bp = Blueprint("extra_routes", __name__)

# Curated Malayalam syllable quiz bank (used as reliable default / fallback)
QUIZ_BANK = [
    {
        "id": "q-1",
        "level": "word",
        "word": "വിദ്യാലയം",
        "syllables": ["വി", "ദ്യാ", "ല", "യം"],
        "meaning": "School",
        "hint": "കുട്ടികൾ പഠിക്കാൻ പോകുന്ന സ്ഥലം",
    },
    {
        "id": "q-2",
        "level": "word",
        "word": "പുസ്തകം",
        "syllables": ["പു", "സ്ത", "കം"],
        "meaning": "Book",
        "hint": "വായിക്കാൻ ഉപയോഗിക്കുന്ന വസ്തു",
    },
    {
        "id": "q-3",
        "level": "word",
        "word": "മഴവില്ല്",
        "syllables": ["മ", "ഴ", "വി", "ല്ല്"],
        "meaning": "Rainbow",
        "hint": "മഴയ്ക്ക് ശേഷം ആകാശത്ത് കാണുന്ന ഏഴ് നിറങ്ങൾ",
    },
    {
        "id": "q-4",
        "level": "word",
        "word": "പൂമ്പാറ്റ",
        "syllables": ["പൂം", "പാ", "റ്റ"],
        "meaning": "Butterfly",
        "hint": "പൂക്കളിൽ പറന്നു നടക്കുന്ന നിറമുള്ള പ്രാണി",
    },
    {
        "id": "q-5",
        "level": "word",
        "word": "നക്ഷത്രം",
        "syllables": ["ന", "ക്ഷ", "ത്രം"],
        "meaning": "Star",
        "hint": "രാത്രിയിൽ ആകാശത്ത് മിന്നുന്നത്",
    },
    {
        "id": "q-6",
        "level": "word",
        "word": "കേരളം",
        "syllables": ["കേ", "ര", "ളം"],
        "meaning": "Kerala",
        "hint": "നമ്മുടെ സംസ്ഥാനം",
    },
    {
        "id": "q-7",
        "level": "word",
        "word": "സന്തോഷം",
        "syllables": ["സ", "ന്തോ", "ഷം"],
        "meaning": "Happiness",
        "hint": "നല്ല കാര്യങ്ങൾ നടക്കുമ്പോൾ തോന്നുന്ന വികാരം",
    },
    {
        "id": "q-8",
        "level": "word",
        "word": "വിദ്യാർത്ഥി",
        "syllables": ["വി", "ദ്യാ", "ർത്ഥി"],
        "meaning": "Student",
        "hint": "സ്കൂളിൽ പഠിക്കുന്ന കുട്ടി",
    },
    {
        "id": "q-9",
        "level": "word",
        "word": "താമര",
        "syllables": ["താ", "മ", "ര"],
        "meaning": "Lotus",
        "hint": "കുളത്തിൽ വിരിയുന്ന നമ്മുടെ ദേശീയ പുഷ്പം",
    },
    {
        "id": "q-10",
        "level": "word",
        "word": "ആകാശം",
        "syllables": ["ആ", "കാ", "ശം"],
        "meaning": "Sky",
        "hint": "നമുക്ക് മുകളിൽ നീലനിറത്തിൽ കാണുന്നത്",
    },
    {
        "id": "q-11",
        "level": "word",
        "word": "കുടുംബം",
        "syllables": ["കു", "ടും", "ബം"],
        "meaning": "Family",
        "hint": "അച്ഛൻ, അമ്മ, മക്കൾ എന്നിവർ ചേർന്നത്",
    },
    {
        "id": "q-12",
        "level": "word",
        "word": "അധ്യാപകൻ",
        "syllables": ["അ", "ധ്യാ", "പ", "കൻ"],
        "meaning": "Teacher",
        "hint": "നമ്മളെ പഠിപ്പിക്കുന്ന ആൾ",
    },
    {
        "id": "q-13",
        "level": "sentence",
        "word": "മഴ പെയ്യുന്നു",
        "syllables": ["മഴ", "പെയ്യുന്നു"],
        "meaning": "It is raining",
        "hint": "മേഘങ്ങളിൽ നിന്ന് വെള്ളം വീഴുന്നു",
    },
    {
        "id": "q-14",
        "level": "sentence",
        "word": "കുട്ടി വായിക്കുന്നു",
        "syllables": ["കുട്ടി", "വായിക്കുന്നു"],
        "meaning": "The child is reading",
        "hint": "പുസ്തകം നോക്കി പഠിക്കുന്നു",
    },
    {
        "id": "q-15",
        "level": "sentence",
        "word": "സൂര്യൻ ഉദിക്കുന്നു",
        "syllables": ["സൂര്യൻ", "ഉദിക്കുന്നു"],
        "meaning": "The sun rises",
        "hint": "രാവിലെ കിഴക്കുദിക്കുന്നത്",
    },
]

# Dyslexia-friendly orthography (similar Malayalam letter/spelling) pairs
ORTHOGRAPHY_BANK = [
    {
        "id": "orth-1",
        "correct": "മഴ",
        "wrong": "മള",
        "options": ["മഴ", "മള"],
        "target_pair": "ഴ / ള",
        "meaning": "Rain",
        "tip": "'ഴ' നാവ് വളച്ച് ഉച്ചരിക്കുന്ന അക്ഷരമാണ് (മഴ).",
    },
    {
        "id": "orth-2",
        "correct": "കള്ളൻ",
        "wrong": "കല്ലൻ",
        "options": ["കള്ളൻ", "കല്ലൻ"],
        "target_pair": "ള്ള / ല്ല",
        "meaning": "Thief",
        "tip": "'ള്ള' കടുപ്പമുള്ള 'ള'യുടെ ഇരട്ടിപ്പാണ്.",
    },
    {
        "id": "orth-3",
        "correct": "മരം",
        "wrong": "മറം",
        "options": ["മരം", "മറം"],
        "target_pair": "ര / റ",
        "meaning": "Tree",
        "tip": "ഇളം ഉച്ചാരണത്തിന് 'ര' ഉപയോഗിക്കുക (മരം).",
    },
    {
        "id": "orth-4",
        "correct": "മല",
        "wrong": "മള",
        "options": ["മല", "മള"],
        "target_pair": "ല / ള",
        "meaning": "Mountain / Hill",
        "tip": "'ല' മൃദുവായി ഉച്ചരിക്കണം (മല).",
    },
    {
        "id": "orth-5",
        "correct": "വല",
        "wrong": "പല",
        "options": ["വല", "പല"],
        "target_pair": "വ / പ",
        "meaning": "Net",
        "tip": "'വ'യ്ക്ക് വലതുവശം തുറന്ന ചെറിയ വളവാണ് (വല).",
    },
    {
        "id": "orth-6",
        "correct": "നദി",
        "wrong": "തദി",
        "options": ["നദി", "തദി"],
        "target_pair": "ന / ത",
        "meaning": "River",
        "tip": "'ന'യ്ക്ക് താഴെ രണ്ട് വളവുകൾ ഉണ്ട് (നദി).",
    },
    {
        "id": "orth-7",
        "correct": "കണ്ണ്",
        "wrong": "കന്ന്",
        "options": ["കണ്ണ്", "കന്ന്"],
        "target_pair": "ണ്ണ / ന്ന",
        "meaning": "Eye",
        "tip": "കാണാൻ ഉപയോഗിക്കുന്ന അവയവത്തിന് 'ണ്ണ' ഉപയോഗിക്കുക.",
    },
    {
        "id": "orth-8",
        "correct": "പൂച്ച",
        "wrong": "പുച്ച",
        "options": ["പൂച്ച", "പുച്ച"],
        "target_pair": "ൂ / ു",
        "meaning": "Cat",
        "tip": "നീട്ടി ഉച്ചരിക്കുന്ന 'പൂ' ചിഹ്നമാണ് വേണ്ടത്.",
    },
    {
        "id": "orth-9",
        "correct": "ആന",
        "wrong": "അന",
        "options": ["ആന", "അന"],
        "target_pair": "ആ / അ",
        "meaning": "Elephant",
        "tip": "നീട്ടി ഉച്ചരിക്കുന്ന 'ആ' കൊണ്ട് തുടങ്ങണം.",
    },
    {
        "id": "orth-10",
        "correct": "കുട്ടി",
        "wrong": "കൂട്ടി",
        "options": ["കുട്ടി", "കൂട്ടി"],
        "target_pair": "ു / ൂ",
        "meaning": "Child",
        "tip": "ഹ്രസ്വമായി 'കു' എന്ന് ഉച്ചരിക്കണം.",
    },
    {
        "id": "orth-11",
        "correct": "പഴം",
        "wrong": "പലം",
        "options": ["പഴം", "പലം"],
        "target_pair": "ഴ / ല",
        "meaning": "Fruit / Banana",
        "tip": "'ഴ' കൃത്യമായി ഉച്ചരിച്ച് എഴുതുക (പഴം).",
    },
    {
        "id": "orth-12",
        "correct": "അമ്മ",
        "wrong": "അമ",
        "options": ["അമ്മ", "അമ"],
        "target_pair": "മ്മ / മ",
        "meaning": "Mother",
        "tip": "ഇരട്ടിപ്പ് 'മ്മ' ഉപയോഗിക്കണം.",
    },
]


@extra_bp.route("/api/quiz/generate", methods=["GET"])
def generate_quiz():
    level = (request.args.get("level") or "all").strip().lower()
    try:
        count = int(request.args.get("count", 8))
    except ValueError:
        count = 8
    count = max(1, min(count, len(QUIZ_BANK)))

    if level == "all":
        pool = list(QUIZ_BANK)
    else:
        pool = [item for item in QUIZ_BANK if item["level"] == level]
        if not pool:
            pool = list(QUIZ_BANK)

    random.shuffle(pool)
    selected = pool[:count]

    questions = []
    for item in selected:
        shuffled_syllables = list(item["syllables"])
        if len(shuffled_syllables) > 1:
            random.shuffle(shuffled_syllables)
            if shuffled_syllables == item["syllables"]:
                shuffled_syllables = shuffled_syllables[1:] + shuffled_syllables[:1]

        questions.append(
            {
                "id": item["id"],
                "level": item["level"],
                "word": item["word"],
                "malayalam_text": item["word"],
                "syllables": item["syllables"],
                "shuffled_syllables": shuffled_syllables,
                "meaning": item["meaning"],
                "hint": item["hint"],
            }
        )

    return jsonify({"level": level, "count": len(questions), "questions": questions}), 200


@extra_bp.route("/api/orthography/generate", methods=["GET"])
def generate_orthography():
    try:
        count = int(request.args.get("count", 8))
    except ValueError:
        count = 8
    count = max(1, min(count, len(ORTHOGRAPHY_BANK)))

    pool = list(ORTHOGRAPHY_BANK)
    random.shuffle(pool)
    selected = pool[:count]

    items = []
    for entry in selected:
        options = list(entry["options"])
        random.shuffle(options)
        items.append(
            {
                "id": entry["id"],
                "correct": entry["correct"],
                "wrong": entry["wrong"],
                "options": options,
                "target_pair": entry["target_pair"],
                "meaning": entry["meaning"],
                "tip": entry["tip"],
            }
        )

    return jsonify({"count": len(items), "items": items, "questions": items}), 200