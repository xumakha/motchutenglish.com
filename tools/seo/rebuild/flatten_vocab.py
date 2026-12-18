"""Chuyển trang chủ đề từ vựng /tu-vung/<chủ đề> về dạng một danh sách từ phẳng (không chia mục, không câu ví dụ).

    python tools/seo/rebuild/flatten_vocab.py [--dry] tu-vung__bien-dao-que-huong.html ...
    python tools/seo/rebuild/flatten_vocab.py [--dry] --all

Giữ: H1, danh sách từ (thẻ H3 từ + IPA, nghĩa, từ loại, link /tu-dien), chủ đề liên quan, câu hỏi thường gặp, khối góp ý.
Bỏ: các mục con, câu ví dụ, phần "nhớ lại từ".
"""
import re
import sys
from pathlib import Path

LIB = Path(__file__).resolve().parents[3] / "application/views/spage/library"
CARD = re.compile(r'<h3 class="wrap">(.*?)</h3>\s*<p>(.*?)</p>', re.S)


def flatten(path: Path, dry: bool) -> str:
    s = path.read_text(encoding="utf-8")
    nl = "\r\n" if "\r\n" in s else "\n"
    h1 = re.search(r"<h1[^>]*>.*?</h1>", s, re.S)
    if not h1:
        return f"{path.name}: no h1"
    cards, seen = [], set()
    for head, meaning in CARD.findall(s):
        key = re.sub(r"<[^>]+>", "", head).strip().lower()
        if key in seen:
            continue
        seen.add(key)
        meaning = meaning.strip()
        # "danh từ · nghĩa" (kiểu cũ) → "nghĩa (danh từ)"
        m = re.match(r'<span class="small bold">([^<]+?)\s*·\s*</span>(.*)$', meaning, re.S)
        if m:
            meaning = f'{m.group(2).strip()} <span class="subtle small">({m.group(1).strip()})</span>'
        cards.append(f'<li class="rounded white"><h3 class="wrap">{head}</h3><p>{meaning}</p></li>')
    if len(cards) < 5:
        return f"{path.name}: only {len(cards)} cards, skipped"
    topic = re.sub(r"<[^>]+>", "", h1.group(0)).strip()
    topic_name = re.sub(r"^(?:\d+\s+)?(?:từ vựng\s+)?(?:từ\s+)?tiếng Anh\s+(?:về|theo)\s+", "", topic, flags=re.I)
    intro = (f"<p>{len(cards)} từ vựng tiếng Anh về {topic_name[:1].lower() + topic_name[1:]}, có phiên âm, nghĩa tiếng Việt và nút nghe phát âm. "
             f"Bấm vào một từ để xem ví dụ và cách dùng.</p>")
    tail = []
    more = re.search(r'<section><h2 id="more-heading".*?</section>', s, re.S)
    if more:
        tail.append(more.group(0).replace("Chọn chủ đề tiếp theo", "Chủ đề liên quan"))
    faq = re.search(r'<section id="hoi-dap">.*?</section>', s, re.S)
    if faq:
        tail.append(faq.group(0))
    fb = re.search(r'<section class="rounded panel bordered">.*?</section>', s, re.S)
    if fb:
        tail.append(fb.group(0))
    out = nl.join([
        h1.group(0),
        intro,
        f'<section><h2 class="bold" id="words-heading">Danh sách {len(cards)} từ</h2><ul class="grid cols-3 vocab-list">',
        nl.join(cards),
        "</ul></section>",
        *tail,
    ]) + nl
    if not dry:
        path.write_text(out, encoding="utf-8", newline="")
    return f"{path.name}: {len(cards)} words, {len(s)} -> {len(out)} bytes"


if __name__ == "__main__":
    args = sys.argv[1:]
    dry = "--dry" in args
    args = [a for a in args if a != "--dry"]
    files = sorted(LIB.glob("tu-vung__*.html")) if args == ["--all"] else [LIB / a for a in args]
    for f in files:
        print(flatten(f, dry))
