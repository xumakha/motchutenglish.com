"""Tách DỮ KIỆN (không lấy câu văn) của 3 nhóm trang động từ để dựng lại bằng khung + nội dung mới.

Ra: tools/seo/rebuild/verbs-facts.json
  regular:   {slug: {base, v2, v3, ing, s3, vi, ed}}            ed = "ɪd" | "t" | "d"
  irregular: {slug: {base, v2, v3, ing, s3, vi, group}}          group = AAA | ABB | ABC | ABA
  phrasal:   {slug: {phrase, base, level, synonym, senses[], separable}}  separable = True/False/None
Chạy: python tools/seo/rebuild/extract_verbs.py
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
LIB = ROOT / "application/views/spage/library"


def text(s: str) -> str:
    return html.unescape(re.sub(r"<[^>]+>", "", s)).strip()


def forms(t: str) -> list[str]:
    row = re.search(r'<tbody class="bold" lang="en"><tr>(.*?)</tr>', t, re.S).group(1)
    return [text(c) for c in re.findall(r"<td>(.*?)</td>", row, re.S)]


def meaning(t: str) -> str:
    return text(re.search(r"nghĩa là “(.*?)”", t, re.S).group(1))


GROUPS = {"A-A-A": "AAA", "A-B-B": "ABB", "A-B-C": "ABC", "A-B-A": "ABA"}


def main() -> None:
    out = {"regular": {}, "irregular": {}, "phrasal": {}}
    for f in sorted(LIB.glob("dong-tu-co-quy-tac__*.html")):
        t = f.read_text(encoding="utf-8")
        base, v2, v3, ing, s3 = forms(t)
        ed = text(re.search(r"đuôi -ed đọc là <strong><span>(.*?)</span>", t).group(1))
        out["regular"][f.stem.split("__")[1]] = {"base": base, "v2": v2, "v3": v3, "ing": ing, "s3": s3, "vi": meaning(t), "ed": ed}
    for f in sorted(p for p in LIB.glob("dong-tu-bat-quy-tac__*.html") if p.stem != "dong-tu-bat-quy-tac__ban-in"):
        t = f.read_text(encoding="utf-8")
        base, v2, v3, ing, s3 = forms(t)
        g = re.search(r"Nhóm: <strong>.*?\((A-[AB]-[ABC])\)", t)
        out["irregular"][f.stem.split("__")[1]] = {"base": base, "v2": v2, "v3": v3, "ing": ing, "s3": s3, "vi": meaning(t),
                                                  "group": GROUPS[g.group(1)] if g else None}
    for f in sorted(LIB.glob("phrasal-verb__*.html")):
        t = f.read_text(encoding="utf-8")
        intro = re.search(r'<span class="bold" lang="en">(.*?)</span> là phrasal verb.*?<strong lang="en">(.*?)</strong>(.*?)</p>', t, re.S)
        level = re.search(r"trình độ (A1|A2|B1|B2|C1|C2)", intro.group(3))
        syn = re.search(r'gần nghĩa với <strong lang="en">(.*?)</strong>', intro.group(3))
        senses = [text(s) for s in re.findall(r'<li class="rounded white"><p class="bold">\d+\. (.*?)</p>', t, re.S)]
        use = re.search(r'id="use-heading">Cách dùng</h2><p>(.*?)</p>', t, re.S)
        use = text(use.group(1)) if use else ""
        separable = True if use.startswith("Tách được") else False if use.startswith("Không tách") else None
        out["phrasal"][f.stem.split("__")[1]] = {"phrase": text(intro.group(1)), "base": text(intro.group(2)),
                                                "level": level.group(1) if level else None, "synonym": text(syn.group(1)) if syn else None,
                                                "senses": senses, "separable": separable}
    # Sửa lỗi chính tả có sẵn trong dữ liệu cũ.
    for slug, ing in {"babysit": "babysitting", "forbid": "forbidding", "quit": "quitting"}.items():
        if slug in out["irregular"]:
            out["irregular"][slug]["ing"] = ing
    target = Path(__file__).with_name("verbs-facts.json")
    target.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print({k: len(v) for k, v in out.items()}, "->", target.name)


if __name__ == "__main__":
    main()
