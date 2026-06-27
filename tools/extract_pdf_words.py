import json
import re
import sys
from pathlib import Path

from pypdf import PdfReader


JP_RE = re.compile(r"[\u3040-\u30ff\u3400-\u9fff〜]")


def is_entry_number(token, expected):
    return token == str(expected)


def split_entry(tokens):
    split_at = None
    for index, token in enumerate(tokens):
        if JP_RE.search(token):
            split_at = index
            break
    if split_at is None:
        return " ".join(tokens), ""

    if split_at > 0 and tokens[split_at - 1] in {"(", "（"}:
        split_at -= 1

    expression = normalize_expression(tokens[:split_at])
    meaning = normalize_meaning(tokens[split_at:])
    return expression, meaning


def normalize_expression(tokens):
    text = " ".join(tokens)
    replacements = {
        " （ ": " (",
        "（ ": "(",
        " ）": ")",
        "( ": "(",
        " )": ")",
        "[ ": "[",
        " ]": "]",
        " / ": "/",
    }
    for old, new in replacements.items():
        text = text.replace(old, new)
    return re.sub(r"\s+", " ", text).strip()


def normalize_meaning(tokens):
    text = "".join(tokens)
    text = text.replace("（", "(").replace("）", ")")
    text = text.replace("･", "・")
    return text.strip()


def extract_entries(pdf_path):
    reader = PdfReader(str(pdf_path))
    tokens = []
    for page in reader.pages:
        text = page.extract_text() or ""
        tokens.extend(line.strip() for line in text.splitlines() if line.strip())

    entries = []
    expected = 1
    index = 0
    while expected <= 10000:
        while index < len(tokens) and not is_entry_number(tokens[index], expected):
            index += 1
        if index >= len(tokens):
            break

        start = index + 1
        next_index = start
        next_expected = expected + 1
        while next_index < len(tokens) and not is_entry_number(tokens[next_index], next_expected):
            next_index += 1

        entry_tokens = tokens[start:next_index]
        word, meaning = split_entry(entry_tokens)
        if word and meaning:
            unit_start = ((expected - 1) // 100) * 100 + 1
            unit_end = min(unit_start + 99, 1700)
            entries.append(
                {
                    "no": expected,
                    "word": word,
                    "meaning": meaning,
                    "example": "",
                    "unit": f"{unit_start:03d}-{unit_end:03d}",
                    "phonetic": "",
                }
            )

        if next_index >= len(tokens):
            break
        index = next_index
        expected = next_expected

    return entries


def write_outputs(entries, output_dir):
    output_dir.mkdir(parents=True, exist_ok=True)
    js_path = output_dir / "passtan2-words.js"
    csv_path = output_dir / "passtan2-words.csv"

    js = "window.PASSTAN2_WORDS = "
    js += json.dumps(entries, ensure_ascii=False, indent=2)
    js += ";\n"
    js_path.write_text(js, encoding="utf-8")

    def csv_cell(value):
        return '"' + str(value).replace('"', '""') + '"'

    rows = [["no", "word", "meaning", "example", "unit", "phonetic"]]
    rows.extend([entry[key] for key in rows[0]] for entry in entries)
    csv_path.write_text("\n".join(",".join(csv_cell(cell) for cell in row) for row in rows), encoding="utf-8")

    return js_path, csv_path


def main():
    if len(sys.argv) != 3:
        raise SystemExit("usage: extract_pdf_words.py input.pdf output_dir")
    entries = extract_entries(Path(sys.argv[1]))
    js_path, csv_path = write_outputs(entries, Path(sys.argv[2]))
    print(f"entries={len(entries)}")
    print(f"js={js_path}")
    print(f"csv={csv_path}")
    for entry in entries[:3] + entries[-3:]:
        print(f"{entry['no']}: {entry['word']} => {entry['meaning']}")


if __name__ == "__main__":
    main()
