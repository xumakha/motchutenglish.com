"""Kiểm tra dữ liệu chi tiết từ điển (application/views/spage/library/dictionary-details/<chữ>.json).

    python tools/seo/dictionary-details/check.py            # kiểm tra tất cả shard, in lỗi, exit 1 nếu có lỗi
    python tools/seo/dictionary-details/check.py --priority # ghi priority.txt: thứ tự nên điền (từ thông dụng trước)
    python tools/seo/dictionary-details/check.py --status   # đã điền bao nhiêu từ trong mỗi nhóm ưu tiên

Schema: xem tools/codex-prompts/dictionary-details.md và example-aunt.json.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
LIB = ROOT / "application/views/spage/library"
OUT = LIB / "dictionary-details"
HERE = Path(__file__).resolve().parent

POS = {"noun", "verb", "adjective", "adverb", "pronoun", "preposition", "conjunction", "determiner",
       "exclamation", "phrasal verb", "modal verb", "idiom", "phrase", "number", "abbreviation", "prefix", "suffix"}
LEVELS = {"A1", "A2", "B1", "B2", "C1", "C2"}
KEYS = {"ipa", "syllables", "level", "pronunciation_tips", "senses", "forms", "collocations", "idioms",
        "usage_notes", "confusables", "synonyms", "antonyms", "related"}
IPA = re.compile(r"^/[^/<>]+/$")


def dictionary() -> dict:
    return json.loads((LIB / "dictionary.json").read_text(encoding="utf-8"))


def shard_of(slug: str) -> str:
    return slug[0] if re.match(r"[a-z]", slug) else "0"


def text_ok(value, field: str, errors: list, limit: int = 400) -> bool:
    if not isinstance(value, str) or not value.strip():
        errors.append(f"{field}: phải là chuỗi khác rỗng")
        return False
    if "<" in value or ">" in value:
        errors.append(f"{field}: không được chứa HTML/< >")
    if len(value) > limit:
        errors.append(f"{field}: dài quá {limit} ký tự")
    return True


def check_entry(slug: str, entry, words: dict) -> list[str]:
    e: list[str] = []
    if not isinstance(entry, dict):
        return ["phải là object"]
    for key in set(entry) - KEYS:
        e.append(f"khóa lạ: {key}")
    ipa = entry.get("ipa")
    if not isinstance(ipa, dict) or not (ipa.get("uk") or ipa.get("us")):
        e.append("ipa: cần ít nhất uk hoặc us")
    else:
        for accent in ("uk", "us"):
            if ipa.get(accent) and not IPA.match(ipa[accent]):
                e.append(f"ipa.{accent}: phải có dạng /.../")
    if "level" in entry and entry["level"] not in LEVELS:
        e.append("level: A1–C2")
    if "syllables" in entry:
        text_ok(entry["syllables"], "syllables", e, 80)
    senses = entry.get("senses")
    if not isinstance(senses, list) or not senses:
        e.append("senses: cần ít nhất 1 nghĩa")
        senses = []
    total_examples = 0
    for i, sense in enumerate(senses):
        f = f"senses[{i}]"
        if not isinstance(sense, dict):
            e.append(f"{f}: phải là object"); continue
        if sense.get("pos") not in POS:
            e.append(f"{f}.pos: phải thuộc {sorted(POS)}")
        text_ok(sense.get("vi"), f"{f}.vi", e, 160)
        for key in ("definition", "pattern"):
            if key in sense:
                text_ok(sense[key], f"{f}.{key}", e, 300)
        for j, ex in enumerate(sense.get("examples") or []):
            if not isinstance(ex, dict):
                e.append(f"{f}.examples[{j}]: phải là object"); continue
            text_ok(ex.get("en"), f"{f}.examples[{j}].en", e, 200)
            text_ok(ex.get("vi"), f"{f}.examples[{j}].vi", e, 250)
            total_examples += 1
    if total_examples < 2:
        e.append("cần ít nhất 2 câu ví dụ (tổng các nghĩa)")
    for key, fields in (("forms", ("label", "form")), ("collocations", ("en", "vi")), ("idioms", ("en", "vi")), ("confusables", ("word", "note"))):
        items = entry.get(key, [])
        if not isinstance(items, list):
            e.append(f"{key}: phải là mảng"); continue
        for j, item in enumerate(items):
            if not isinstance(item, dict):
                e.append(f"{key}[{j}]: phải là object"); continue
            for field in fields:
                text_ok(item.get(field), f"{key}[{j}].{field}", e, 250)
            if key == "forms" and item.get("ipa") and not IPA.match(item["ipa"]):
                e.append(f"forms[{j}].ipa: phải có dạng /.../")
    for key in ("pronunciation_tips", "usage_notes", "synonyms", "antonyms", "related"):
        items = entry.get(key, [])
        if not isinstance(items, list):
            e.append(f"{key}: phải là mảng chuỗi"); continue
        for j, item in enumerate(items):
            text_ok(item, f"{key}[{j}]", e, 400)
    return e


def priority(words: dict) -> list[str]:
    html = (LIB / "1000-tu-vung-tieng-anh-thong-dung.html").read_text(encoding="utf-8")
    order = list(dict.fromkeys(s for s in re.findall(r'href="/tu-dien/([a-z0-9-]+)"', html) if s in words))
    seen = set(order)
    topic: list[str] = []
    for page in sorted(LIB.glob("tu-vung__*.html")):
        for s in re.findall(r'href="/tu-dien/([a-z0-9-]+)"', page.read_text(encoding="utf-8")):
            if s in words and s not in seen:
                seen.add(s); topic.append(s)
    rest = sorted(s for s in words if s not in seen)
    return order + topic + rest


def main() -> int:
    words = dictionary()
    if "--priority" in sys.argv:
        slugs = priority(words)
        (HERE / "priority.txt").write_text("\n".join(slugs) + "\n", encoding="utf-8")
        print(f"priority.txt: {len(slugs)} từ")
        return 0
    filled: dict[str, dict] = {}
    errors = 0
    for path in sorted(OUT.glob("*.json")):
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            print(f"{path.name}: JSON lỗi: {exc}"); errors += 1; continue
        if not isinstance(data, dict):
            print(f"{path.name}: phải là object {{slug: entry}}"); errors += 1; continue
        for slug, entry in data.items():
            problems = []
            if slug not in words:
                problems.append("slug không có trong dictionary.json")
            elif shard_of(slug) != path.stem:
                problems.append(f"phải nằm trong {shard_of(slug)}.json")
            problems += check_entry(slug, entry, words)
            for p in problems:
                print(f"{path.name} › {slug}: {p}")
            errors += bool(problems)
            filled[slug] = entry
    if "--status" in sys.argv:
        slugs = priority(words)
        first = slugs[:1000]
        print(f"Đã điền {len(filled)}/{len(words)} từ; trong 1000 từ ưu tiên đầu: {sum(s in filled for s in first)}/{len(first)}")
    print(f"{len(filled)} từ, {errors} từ có lỗi")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
