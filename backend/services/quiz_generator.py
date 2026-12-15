import random
import unicodedata
from services.syllable_segmenter import HIGHLIGHT_PALETTE, segment_word

DISTRACTOR_SYLLABLES = [
    "ക", "മ", "ല", "വി", "ദ്യാ", "ന", "സ്കാ", "രം",
    "ച", "ന്ദ്ര", "പ", "ഴ", "കു", "ട്ടി", "പു", "സ്ത",
    "മ്മ", "ള്ള", "ണ്", "ല്", "ർ", "ത്ത", "പ്പ", "ക്ക",
]


def build_syllable_puzzle(exercise: dict) -> dict:
    raw_text = unicodedata.normalize("NFC", exercise.get("malayalam_text", "").strip())
    # Pick a single focus word if the exercise is a multi-word sentence
    tokens = [t.strip(".,!?।") for t in raw_text.split() if t.strip(".,!?।")]
    target_word = max(tokens, key=len) if tokens else raw_text

    correct_syllables = segment_word(target_word)
    distractor_pool = [s for s in DISTRACTOR_SYLLABLES if s not in correct_syllables]
    num_distractors = min(3, len(distractor_pool))
    distractors = random.sample(distractor_pool, num_distractors)

    combined = correct_syllables + distractors
    random.shuffle(combined)

    tiles = []
    for idx, syl in enumerate(combined):
        palette = HIGHLIGHT_PALETTE[idx % len(HIGHLIGHT_PALETTE)]
        tiles.append({
            "tile_id": f"tile-{idx}-{syl}",
            "text": syl,
            "bg": palette["bg"],
            "textColor": palette["text"],
            "border": palette["border"],
        })

    return {
        "exercise_id": exercise.get("exercise_id"),
        "level": exercise.get("level", "word"),
        "target_word": target_word,
        "expected_syllables": correct_syllables,
        "tiles": tiles,
    }