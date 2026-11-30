import unicodedata

VIRAMA = "\u0D4D"  # ് (candrakkala)
CHILLU_CHARS = {"\u0D7A", "\u0D7B", "\u0D7C", "\u0D7D", "\u0D7E", "\u0D7F"}
DEPENDENT_SIGNS = (
    set(chr(cp) for cp in range(0x0D3E, 0x0D4D))
    | {"\u0D02", "\u0D03", "\u0D57", "\u0D3B", "\u0D3C"}
)

HIGHLIGHT_PALETTE = [
    {"bg": "#DBEAFE", "text": "#1E3A8A", "border": "#93C5FD"},  # Soft Blue
    {"bg": "#DCFCE7", "text": "#14532D", "border": "#86EFAC"},  # Soft Green
    {"bg": "#FEF3C7", "text": "#78350F", "border": "#FCD34D"},  # Soft Amber
    {"bg": "#FCE7F3", "text": "#831843", "border": "#F9A8D4"},  # Soft Rose
]


def is_consonant(ch: str) -> bool:
    return 0x0D15 <= ord(ch) <= 0x0D39


def is_independent_vowel(ch: str) -> bool:
    cp = ord(ch)
    return (0x0D05 <= cp <= 0x0D14) or (0x0D60 <= cp <= 0x0D61)


def segment_word(word: str) -> list[str]:
    word = unicodedata.normalize("NFC", word.strip())
    if not word:
        return []

    syllables: list[str] = []
    current = ""
    i, n = 0, len(word)

    while i < n:
        ch = word[i]

        if not (0x0D00 <= ord(ch) <= 0x0D7F):
            if current:
                syllables.append(current)
                current = ""
            syllables.append(ch)
            i += 1
            continue

        if is_independent_vowel(ch):
            if current:
                syllables.append(current)
            current = ch
            i += 1
            while i < n and word[i] in DEPENDENT_SIGNS:
                current += word[i]
                i += 1
            continue

        if is_consonant(ch):
            if current and not current.endswith(VIRAMA):
                syllables.append(current)
                current = ""
            current += ch
            i += 1
            while i < n:
                nxt = word[i]
                if nxt == VIRAMA:
                    current += nxt
                    i += 1
                    if i < n and is_consonant(word[i]):
                        current += word[i]
                        i += 1
                    else:
                        break
                elif nxt in DEPENDENT_SIGNS:
                    current += nxt
                    i += 1
                else:
                    break
            continue

        if ch in CHILLU_CHARS:
            current = (current + ch) if current else ch
            i += 1
            continue

        current += ch
        i += 1

    if current:
        syllables.append(current)
    return syllables


def segment_text(text: str) -> dict:
    normalized = unicodedata.normalize("NFC", text.strip())
    words_output = []

    for token in normalized.split():
        parts = segment_word(token)
        styled = [
            {
                "index": idx,
                "text": syl,
                "bg": HIGHLIGHT_PALETTE[idx % len(HIGHLIGHT_PALETTE)]["bg"],
                "textColor": HIGHLIGHT_PALETTE[idx % len(HIGHLIGHT_PALETTE)]["text"],
                "border": HIGHLIGHT_PALETTE[idx % len(HIGHLIGHT_PALETTE)]["border"],
            }
            for idx, syl in enumerate(parts)
        ]
        words_output.append({
            "word": token,
            "syllable_count": len(styled),
            "syllables": styled,
        })

    return {
        "original": normalized,
        "word_count": len(words_output),
        "words": words_output,
    }