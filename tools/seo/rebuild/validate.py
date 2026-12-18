"""Kiểm tra fragment HTML trong application/views/spage/library/ sau khi viết lại.

    python tools/seo/rebuild/validate.py file1.html [file2.html ...]
    python tools/seo/rebuild/validate.py --all

Kiểm tra: thẻ đóng/mở cân bằng; không <script>/<style>/style=""; đúng 1 <h1> và là heading đầu tiên;
không nhảy cấp heading (h2 -> h4); không có <button> trong heading; id không trùng;
link nội bộ (href="/...") trỏ tới trang có trong index.json hoặc route đã biết.
Exit 1 nếu có lỗi.
"""
from __future__ import annotations

import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
LIB = ROOT / "application/views/spage/library"
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
KNOWN = re.compile(r"^/(?:$|tu-dien(?:/[a-z0-9-]+)?$|login|dang-ky|tai-khoan(?:/.*)?$|dieu-khoan$|bao-mat$|assets/|hoc/|on-tap)")


class Check(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.stack: list[str] = []
        self.errors: list[str] = []
        self.headings: list[int] = []
        self.ids: set[str] = set()
        self.links: list[str] = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("script", "style") or "style" in a:
            self.errors.append(f"không dùng <{tag}> / style=\"\"")
        if a.get("id"):
            if a["id"] in self.ids:
                self.errors.append(f"id trùng: {a['id']}")
            self.ids.add(a["id"])
        if tag == "a" and (a.get("href") or "").startswith("/"):
            self.links.append(a["href"])
        if re.fullmatch(r"h[1-6]", tag):
            self.headings.append(int(tag[1]))
        if tag == "button" and any(re.fullmatch(r"h[1-6]", t) for t in self.stack):
            self.errors.append("có <button> nằm trong heading")
        if tag not in VOID:
            self.stack.append(tag)

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        if not self.stack or self.stack[-1] != tag:
            self.errors.append(f"thẻ đóng </{tag}> không khớp (đang mở: {self.stack[-3:]})")
            if tag in self.stack:
                while self.stack and self.stack.pop() != tag:
                    pass
            return
        self.stack.pop()


def check(path: Path, pages: set[str]) -> list[str]:
    p = Check()
    p.feed(path.read_text(encoding="utf-8"))
    p.close()
    errors = list(p.errors)
    if p.stack:
        errors.append(f"thẻ chưa đóng: {p.stack}")
    if p.headings.count(1) != 1:
        errors.append(f"cần đúng 1 <h1> (đang có {p.headings.count(1)})")
    elif p.headings[0] != 1:
        errors.append("<h1> phải là heading đầu tiên")
    prev = 1
    for level in p.headings[1:]:
        if level > prev + 1:
            errors.append(f"nhảy cấp heading h{prev} -> h{level}")
            break
        prev = level
    for href in p.links:
        target = href.split("#")[0].split("?")[0].rstrip("/") or "/"
        if target not in pages and not KNOWN.match(target):
            errors.append(f"link không tồn tại: {href}")
    return errors


def main() -> int:
    index = json.loads((LIB / "index.json").read_text(encoding="utf-8"))
    pages = set(index)
    files = sorted(LIB.glob("*.html")) if sys.argv[1:] == ["--all"] else [LIB / Path(a).name for a in sys.argv[1:]]
    bad = 0
    for f in files:
        errors = check(f, pages)
        if errors:
            bad += 1
            print(f.name)
            for e in dict.fromkeys(errors):
                print("   -", e)
    print(f"{len(files)} file, {bad} file có lỗi")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
