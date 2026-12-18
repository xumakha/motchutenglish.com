"""Đo mức trùng nội dung của các trang thư viện so với bản sao gốc từ spage.vn (commit 3f6cd5b).

Mức trùng = tỉ lệ cụm 6 từ liên tiếp (shingle) của trang hiện tại còn nằm nguyên trong bản gốc.
Mục tiêu: mỗi trang <= 20%. Trang mới (không có trong bản gốc) tính là 0%.

    python tools/seo/originality/check.py                 # tổng hợp theo nhóm + ghi report.csv
    python tools/seo/originality/check.py path1.html ...   # chỉ in mức trùng các file chỉ định
"""
from __future__ import annotations

import csv
import html
import re
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
LIB = "application/views/spage/library"
BASE = "3f6cd5b"
N = 6
# Phần khung lặp lại trên mọi trang (không tính).
BOILER = re.compile(r'<section class="rounded panel bordered"><p class="bold ui-heading" id="page-feedback-heading">.*?</section>', re.S)


def words(markup: str) -> list[str]:
    markup = BOILER.sub(" ", markup)
    markup = re.sub(r"<(script|style)\b.*?</\1>", " ", markup, flags=re.S)
    text = html.unescape(re.sub(r"<[^>]+>", " ", markup)).lower()
    return re.findall(r"[\w’']+", text)


def shingles(tokens: list[str]) -> set[tuple[str, ...]]:
    return {tuple(tokens[i:i + N]) for i in range(len(tokens) - N + 1)}


def originals(names: list[str]) -> dict[str, str]:
    spec = "".join(f"{BASE}:{LIB}/{n}\n" for n in names).encode()
    out = subprocess.run(["git", "cat-file", "--batch"], input=spec, capture_output=True, cwd=ROOT, check=True).stdout
    result, pos = {}, 0
    for name in names:
        header_end = out.index(b"\n", pos)
        header = out[pos:header_end].split()
        if header[-1] == b"missing":
            pos = header_end + 1
            continue
        size = int(header[2])
        result[name] = out[header_end + 1:header_end + 1 + size].decode("utf-8", "replace")
        pos = header_end + 1 + size + 1
    return result


def overlap(current: str, original: str | None) -> tuple[float, int]:
    cur = shingles(words(current))
    if not cur or original is None:
        return 0.0, len(cur)
    return len(cur & shingles(words(original))) / len(cur), len(cur)


def group(name: str) -> str:
    stem = name[:-5]
    first = stem.split("__")[0]
    return first + ("/*" if "__" in stem else "")


def main() -> int:
    lib = ROOT / LIB
    names = [Path(a).name for a in sys.argv[1:]] or sorted(p.name for p in lib.glob("*.html"))
    orig = originals(names)
    rows = []
    for name in names:
        ratio, size = overlap((lib / name).read_text(encoding="utf-8"), orig.get(name))
        rows.append((name, group(name), round(ratio * 100, 1), size))
    if sys.argv[1:]:
        for name, _, pct, size in rows:
            print(f"{pct:5.1f}%  {name}  ({size} cụm)")
        return 0
    with open(Path(__file__).with_name("report.csv"), "w", newline="", encoding="utf-8") as f:
        csv.writer(f).writerows([("file", "group", "overlap_pct", "shingles"), *sorted(rows, key=lambda r: -r[2])])
    by = defaultdict(list)
    for row in rows:
        by[row[1]].append(row)
    print(f"{'nhóm':45} {'trang':>5} {'TB trùng':>8} {'>20%':>5}")
    for g, items in sorted(by.items(), key=lambda kv: -sum(r[2] * r[3] for r in kv[1])):
        avg = sum(r[2] for r in items) / len(items)
        print(f"{g:45} {len(items):5} {avg:7.1f}% {sum(r[2] > 20 for r in items):5}")
    total = len(rows)
    print(f"\nTổng {total} trang; {sum(r[2] > 20 for r in rows)} trang trùng >20%; TB {sum(r[2] for r in rows) / total:.1f}%")
    return 0


if __name__ == "__main__":
    sys.exit(main())
