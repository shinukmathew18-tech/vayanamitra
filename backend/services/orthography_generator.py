import random
import unicodedata

CONFUSABLE_CHAR_MAP = {
    "ന": "ത",
    "ത": "ന",
    "പ": "വ",
    "വ": "പ",
    "ര": "റ",
    "റ": "ര",
    "ള": "ഴ",
    "ഴ": "ള",
    "ഞ": "ണ",
    "ണ": "ഞ",
}

MATRA_SWAPS = {
    "ാ": "",
    "ീ": "ി",
    "ി": "ീ",
    "ൂ": "ു",
    "ു": "ൂ",
    "േ": "െ",
    "െ": "േ",
    "ോ": "ൊ",
    "ൊ": "ോ",
}


def _generate_minimal_pair_distractors(word: str) -> tuple[list[str], str]:
    clean = unicodedata.normalize("NFC", word.strip())
    distractors: set[str] = set()
    rule_hint = "Pay close attention to vowel signs (ചിഹ്നങ്ങൾ) and letter shapes."

    # 1. Generate vowel-sign (matra) length/omission variations
    for idx, ch in enumerate(clean):
        if ch in MATRA_SWAPS:
            swapped = clean[:idx] + MATRA_SWAPS[ch] + clean[idx + 1 :]
            if swapped and swapped != clean:
                distractors.add(swapped)
                rule_hint = "Check long vs. short vowel signs (ദീർഘം / ഹ്രസ്വം)."

    # 2. Generate visually confusable consonant variations
    for idx, ch in enumerate(clean):
        if ch in CONFUSABLE_CHAR_MAP:
            swapped = clean[:idx] + CONFUSABLE_CHAR_MAP[ch] + clean[idx + 1 :]
            if swapped and swapped != clean:
                distractors.add(swapped)
                if len(distractors) == 1:
                    rule_hint = f"Watch out for visually similar letters ({ch} / {CONFUSABLE_CHAR_MAP[ch]})."

    # 3. Fallback variations if the word is very short
    fallback_suffixes = ["ം", "ൻ", "ൽ", "കൾ"]
    for suf in fallback_suffixes:
        if len(distractors) >= 3:
            break
        candidate = clean[:-1] + suf if len(clean) > 2 else clean + suf
        if candidate != clean:
            distractors.add(candidate)

    chosen_distractors = list(distractors)[:3]
    while len(chosen_distractors) < 3:
        chosen_distractors.append(clean + "ം" * (len(chosen_distractors) + 1))

    return chosen_distractors, rule_hint


def build_orthography_drill(exercises: list[dict]) -> list[dict]:
    items = []
    for ex in exercises:
        raw_text = unicodedata.normalize("NFC", ex.get("malayalam_text", "").strip())
        tokens = [t.strip(".,!?।") for t in raw_text.split() if t.strip(".,!?।")]
        if not tokens:
            continue
        target_word = max(tokens, key=len)
        if len(target_word) < 2:
            continue

        distractors, rule_hint = _generate_minimal_pair_distractors(target_word)
        options = [target_word] + distractors
        random.shuffle(options)

        items.append({
            "exercise_id": ex.get("exercise_id"),
            "level": ex.get("level", "word"),
            "target_word": target_word,
            "options": options,
            "rule_hint": rule_hint,
        })

    return items