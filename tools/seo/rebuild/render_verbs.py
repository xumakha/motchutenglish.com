"""Dựng lại trang động từ có quy tắc / bất quy tắc / phrasal verb từ dữ kiện + nội dung viết mới.

Vào: tools/seo/rebuild/verbs-facts.json (dữ kiện) + tools/seo/rebuild/content/{regular,irregular,phrasal}-*.json (nội dung mới)
Ra:  application/views/spage/library/<nhóm>__<slug>.html và sidecar tools/seo/pages/<nhóm>__<slug>.json (title, description)
Chỉ ghi những từ đã có nội dung mới. Chạy: python tools/seo/rebuild/render_verbs.py [regular|irregular|phrasal ...]
"""
from __future__ import annotations

import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
HERE = Path(__file__).resolve().parent
LIB = ROOT / "application/views/spage/library"
SIDECARS = ROOT / "tools/seo/pages"
FEEDBACK = ('<section class="rounded panel bordered"><p class="bold ui-heading" id="page-feedback-heading">Nội dung này có hữu ích với bạn không?</p>'
            '<p class="small subtle">Nội dung được biên soạn với sự hỗ trợ của AI và được kiểm tra lại, nhưng vẫn có thể có sai sót. '
            'Nếu bạn thấy chỗ nào chưa đúng, vui lòng <a href="/lien-he">báo cho chúng tôi</a> để chúng tôi sửa sớm nhất.</p></section>')
SPEAKER = ('<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M11 5 6 9H3v6h3l5 4V5Z"/>'
           '<path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>')


def e(s) -> str:
    return html.escape(str(s), quote=True)


def en(s) -> str:
    return f'<span lang="en">{e(s)}</span>'


def say(text: str) -> str:
    return f'<button type="button" class="speak-word" data-say="{e(text)}" aria-label="Nghe: {e(text)}" title="Nghe phát âm">{SPEAKER}</button>'


def cap(s: str) -> str:
    return s[:1].upper() + s[1:]


def load(kind: str) -> dict:
    data = {}
    for f in sorted((HERE / "content").glob(f"{kind}-*.json")):
        if f.name.endswith(".input.json"):
            continue
        data.update(json.loads(f.read_text(encoding="utf-8")))
    return data


def neighbours(keys: list[str], slug: str, n: int = 8) -> list[str]:
    # Chọn ổn định nhưng xáo trộn theo từng trang (không liệt kê theo ABC như bảng cũ).
    import hashlib
    others = [k for k in keys if k != slug]
    others.sort(key=lambda k: hashlib.md5(f"{slug}:{k}".encode()).hexdigest())
    return others[:n]


def blank(sentence: str, word: str, hint: str) -> str | None:
    pattern = re.compile(rf"\b{re.escape(word)}\b", re.I)
    if not pattern.search(sentence):
        return None
    return pattern.sub(f"____ ({hint})", sentence, count=1)


def example_list(items: list[tuple[str, str, str]]) -> str:
    rows = "".join(
        f'<li class="rounded white">{say(s)}<p><span class="small bold">{e(label)}</span><br>{en(s)}<br><span class="subtle">{e(vi)}</span></p></li>'
        for label, s, vi in items)
    return f'<ul class="verb-examples">{rows}</ul>'


def faq(items: list[tuple[str, str]]) -> str:
    body = "".join(f'<div class="rounded white"><dt class="bold">{e(q)}</dt><dd class="subtle">{e(a)}</dd></div>' for q, a in items)
    return f'<section id="hoi-dap"><h2>Câu hỏi thường gặp</h2><dl>{body}</dl></section>'


def quiz(items: list[tuple[str, str]]) -> str:
    if not items:
        return ""
    body = "".join(f'<li><span lang="en">{e(q)}</span><details><summary>Xem đáp án</summary><p lang="en" class="bold">{e(a)}</p></details></li>' for q, a in items)
    return f'<section id="tu-kiem-tra"><h2>Tự kiểm tra nhanh</h2><p class="subtle">Điền dạng đúng của động từ trong ngoặc, rồi mở đáp án để so.</p><ol class="verb-quiz">{body}</ol></section>'


def chips(title: str, links: list[tuple[str, str, str]], more: tuple[str, str] | None = None) -> str:
    items = "".join(f'<li><a class="rounded white" href="{e(h)}"><span class="bold" lang="en">{e(a)}</span><span class="small subtle">{e(b)}</span></a></li>' for h, a, b in links)
    tail = f'<p><a class="bold" href="{e(more[0])}">{e(more[1])}</a></p>' if more else ""
    return f'<section><h2>{e(title)}</h2><ul class="grid cols-4">{items}</ul>{tail}</section>'


def mistake_block(m: dict | None) -> str:
    if not m or not m.get("wrong"):
        return ""
    return ('<div class="rounded yellow verb-mistake"><p class="bold">Lỗi hay gặp</p>'
            f'<p><span class="small bold">Sai:</span> <s lang="en">{e(m["wrong"])}</s></p>'
            f'<p><span class="small bold">Đúng:</span> <strong lang="en">{e(m["right"])}</strong></p>'
            f'<p class="small subtle">{e(m["why"])}</p></div>')


def colloc_block(items: list[dict]) -> str:
    if not items:
        return ""
    body = "".join(f'<li class="rounded white">{say(c["en"])}<span><span class="bold" lang="en">{e(c["en"])}</span><span class="small subtle">{e(c["vi"])}</span></span></li>' for c in items)
    return f'<ul class="grid cols-2 verb-collocations">{body}</ul>'


# ---------------- Động từ có quy tắc ----------------
ED_RULE = {
    "ɪd": "Động từ kết thúc bằng âm /t/ hoặc /d/ nên đuôi -ed tách thành một âm tiết riêng, đọc /ɪd/ (giống “ít”). Cùng kiểu: wanted, needed, decided.",
    "t": "Động từ kết thúc bằng âm vô thanh (/p/, /k/, /f/, /s/, /ʃ/, /tʃ/, /θ/) nên -ed đọc nhẹ thành /t/, không thêm âm tiết. Cùng kiểu: helped, looked, washed.",
    "d": "Động từ kết thúc bằng nguyên âm hoặc âm hữu thanh nên -ed đọc /d/, dính liền vào âm trước, không thêm âm tiết. Cùng kiểu: played, opened, lived.",
}


def spelling(base: str, past: str) -> str:
    if base.endswith("e") and past == base + "d":
        return f"{cap(base)} đã có sẵn chữ e ở cuối, nên chỉ cần thêm -d: {base} → {past}."
    if base.endswith("y") and past == base[:-1] + "ied":
        return f"Trước y là phụ âm, nên đổi y thành i rồi thêm -ed: {base} → {past}."
    if past == base + base[-1] + "ed":
        return f"Từ kết thúc bằng một nguyên âm + một phụ âm và trọng âm rơi vào âm cuối, nên gấp đôi phụ âm cuối: {base} → {past}."
    if past == base + "ed":
        return f"Giữ nguyên gốc và thêm -ed: {base} → {past}."
    return f"Dạng quá khứ viết là {past}."


def render_regular(slug: str, f: dict, c: dict, all_facts: dict) -> tuple[str, dict]:
    base, past, ing, s3, vi = f["base"], f["v2"], f["ing"], f["s3"], f["vi"]
    ipa_base, ipa_past = c["ipa"]["base"], c["ipa"]["past"]
    ex = {x["form"]: x for x in c["examples"]}
    labels = {"past": "Quá khứ đơn", "perfect": "Hoàn thành / bị động", "ing": "Dạng -ing"}
    examples = [(labels.get(x["form"], x["form"]), x["en"], x["vi"]) for x in c["examples"]]
    quiz_items = []
    for form, word in (("past", past), ("perfect", past)):
        if form in ex and (q := blank(ex[form]["en"], word, base)):
            quiz_items.append((q, ex[form]["en"]))
    same = [k for k, v in all_facts.items() if v["ed"] == f["ed"]]
    related = [(f"/dong-tu-co-quy-tac/{k}", f'{all_facts[k]["base"]} → {all_facts[k]["v2"]}', all_facts[k]["vi"]) for k in neighbours(same, slug)]
    keys = list(all_facts)
    nxt = keys[(keys.index(slug) + 1) % len(keys)]
    first = ex.get("past", c["examples"][0])
    parts = [
        f'<div><h1>Quá khứ của <span lang="en">{e(base)}</span>: {en(past)}</h1>'
        f'<p><strong lang="en">{e(cap(base))}</strong> mang nghĩa “{e(vi)}” và theo đúng luật thêm -ed, nên cả hai cột quá khứ chỉ có một dạng: '
        f'<strong lang="en">{e(past)}</strong> <span lang="en">{e(ipa_past)}</span> {say(past)}</p></div>',
        '<section><h2>Bảng chia nhanh</h2><dl class="grid cols-3 verb-forms">'
        f'<div class="rounded white"><dt class="small subtle">Nguyên mẫu (V1)</dt><dd class="bold" lang="en">{e(base)} <span class="subtle">{e(ipa_base)}</span></dd></div>'
        f'<div class="rounded white"><dt class="small subtle">Quá khứ đơn (V2)</dt><dd class="bold" lang="en">{e(past)}</dd></div>'
        f'<div class="rounded white"><dt class="small subtle">Quá khứ phân từ (V3)</dt><dd class="bold" lang="en">{e(past)}</dd></div>'
        f'<div class="rounded white"><dt class="small subtle">Dạng -ing</dt><dd class="bold" lang="en">{e(ing)}</dd></div>'
        f'<div class="rounded white"><dt class="small subtle">Ngôi thứ ba số ít</dt><dd class="bold" lang="en">{e(s3)}</dd></div>'
        f'<div class="rounded white"><dt class="small subtle">Đuôi -ed đọc là</dt><dd class="bold">/{e(f["ed"])}/</dd></div></dl>'
        f'<p class="subtle">{e(spelling(base, past))}</p></section>',
        f'<section><h2>Đọc <span lang="en">{e(past)}</span> sao cho đúng?</h2>'
        f'<p>{e(ED_RULE.get(f["ed"], ""))}</p>'
        f'<p class="wrap align-center">{say(base)} {en(base)} <span class="subtle">{e(ipa_base)}</span> → {say(past)} {en(past)} <span class="subtle">{e(ipa_past)}</span></p>'
        '<p class="small subtle">Luyện thêm: <a href="/bai-tap-tieng-anh/phat-am-ed">bài tập phát âm -ed</a>.</p></section>',
        f'<section><h2>Câu ví dụ với <span lang="en">{e(base)}</span></h2>{example_list(examples)}'
        f'<p class="subtle">Ôn lại: <a href="/ngu-phap-tieng-anh/cac-thi/qua-khu-don">quá khứ đơn</a> · <a href="/ngu-phap-tieng-anh/cac-thi/hien-tai-hoan-thanh">hiện tại hoàn thành</a> · <a href="/ngu-phap-tieng-anh/cau-bi-dong/cau-bi-dong-co-ban">câu bị động</a>.</p></section>',
        f'<section><h2>Mẹo dùng <span lang="en">{e(base)}</span></h2><p>{e(c["tip"])}</p>{colloc_block(c.get("collocations", []))}{mistake_block(c.get("mistake"))}</section>',
        quiz(quiz_items),
        faq([
            (f"{cap(base)} chia quá khứ thế nào?", f'Chỉ cần nhớ một dạng "{past}" cho cả quá khứ đơn lẫn phân từ, chẳng hạn: {first["en"]} ({first["vi"]})'),
            (f"{cap(past)} đọc là gì?", f"{cap(past)} đọc là {ipa_past}; đuôi -ed phát âm /{f['ed']}/."),
            (f"{cap(base)} thêm -ing và -s viết thế nào?", f'Dạng -ing là "{ing}", ngôi thứ ba số ít là "{s3}".'),
        ]),
        chips(f"Động từ cũng đọc đuôi -ed là /{f['ed']}/", related, ("/dong-tu-co-quy-tac", "Xem bảng động từ có quy tắc →")),
        f'<nav class="wrap bold"><a href="/dong-tu-bat-quy-tac">Động từ bất quy tắc</a><a href="/dong-tu-co-quy-tac/{e(nxt)}">Tiếp: quá khứ của {e(all_facts[nxt]["base"])} →</a></nav>',
        FEEDBACK,
    ]
    meta = {"title": f"Quá khứ của {base} là gì? V2, V3 và cách đọc {past}",
            "description": f'{cap(base)} ({vi}) là động từ có quy tắc: V2 = V3 = {past} {ipa_past}, đuôi -ed đọc /{f["ed"]}/. Có câu ví dụ, cụm từ hay gặp và bài tự kiểm tra.'}
    return "\n".join(p for p in parts if p) + "\n", meta


# ---------------- Động từ bất quy tắc ----------------
GROUP = {
    "AAA": ("Ba dạng giống nhau", "V1, V2, V3 viết y hệt nhau, chỉ khác thì của câu."),
    "ABB": ("V2 trùng V3", "Chỉ cần nhớ một dạng quá khứ dùng chung cho V2 và V3."),
    "ABC": ("Ba dạng khác nhau", "Mỗi dạng một kiểu; nên học thành cụm ba từ và đọc to vài lần."),
    "ABA": ("V3 trùng V1", "Quá khứ đơn đổi dạng, nhưng quá khứ phân từ quay về giống nguyên mẫu."),
}


def render_irregular(slug: str, f: dict, c: dict, all_facts: dict) -> tuple[str, dict]:
    base, v2, v3, ing, s3, vi = f["base"], f["v2"], f["v3"], f["ing"], f["s3"], f["vi"]
    ipa = c["ipa"]
    ex = {x["form"]: x for x in c["examples"]}
    labels = {"v2": f"V2 · {v2}", "v3": f"V3 · {v3}", "base": f"V1 · {base}"}
    examples = [(labels.get(x["form"], x["form"]), x["en"], x["vi"]) for x in c["examples"]]
    quiz_items = []
    for form, word in (("v2", v2.split(" / ")[0]), ("v3", v3.split(" / ")[0])):
        if form in ex and (q := blank(ex[form]["en"], word, base)):
            quiz_items.append((q, ex[form]["en"]))
    gname, gdesc = GROUP.get(f["group"], ("", ""))
    same = [k for k, v in all_facts.items() if v["group"] == f["group"]]
    related = [(f"/dong-tu-bat-quy-tac/{k}", f'{all_facts[k]["base"]} – {all_facts[k]["v2"]} – {all_facts[k]["v3"]}', all_facts[k]["vi"]) for k in neighbours(same, slug)]
    keys = list(all_facts)
    nxt = keys[(keys.index(slug) + 1) % len(keys)]
    first = ex.get("v2", c["examples"][0])
    third = ex.get("v3", c["examples"][-1])
    parts = [
        f'<div><h1>V2, V3 của <span lang="en">{e(base)}</span>: {en(v2)} – {en(v3)}</h1>'
        f'<p><strong lang="en">{e(cap(base))}</strong> mang nghĩa “{e(vi)}” và không theo luật thêm -ed. Khi kể chuyện đã xảy ra, ta dùng '
        f'<strong lang="en">{e(v2)}</strong>; sau have/has/had hoặc trong câu bị động, ta dùng <strong lang="en">{e(v3)}</strong>.</p></div>',
        '<section><h2>Ba dạng cần nhớ</h2><dl class="grid cols-3 verb-forms">'
        f'<div class="rounded white"><dt class="small subtle">V1 · nguyên mẫu</dt><dd class="bold" lang="en">{say(base)} {e(base)} <span class="subtle">{e(ipa.get("base", ""))}</span></dd></div>'
        f'<div class="rounded white"><dt class="small subtle">V2 · quá khứ đơn</dt><dd class="bold" lang="en">{say(v2)} {e(v2)} <span class="subtle">{e(ipa.get("v2", ""))}</span></dd></div>'
        f'<div class="rounded white"><dt class="small subtle">V3 · quá khứ phân từ</dt><dd class="bold" lang="en">{say(v3)} {e(v3)} <span class="subtle">{e(ipa.get("v3", ""))}</span></dd></div></dl>'
        f'<p class="subtle">Dạng -ing: <strong lang="en">{e(ing)}</strong> · ngôi thứ ba số ít: <strong lang="en">{e(s3)}</strong></p></section>',
        f'<section><h2>Mẹo nhớ</h2><p class="rounded blue"><strong>Nhóm “{e(gname)}”.</strong> {e(gdesc)}</p><p>{e(c.get("memory", ""))}</p></section>',
        f'<section><h2><span lang="en">{e(cap(base))}</span> trong câu</h2>{example_list(examples)}'
        f'<p class="subtle">Ôn lại: <a href="/ngu-phap-tieng-anh/cac-thi/qua-khu-don">quá khứ đơn</a> · <a href="/ngu-phap-tieng-anh/cac-thi/hien-tai-hoan-thanh">hiện tại hoàn thành</a> · <a href="/ngu-phap-tieng-anh/cau-bi-dong/cau-bi-dong-co-ban">câu bị động</a>.</p></section>',
        f'<section><h2>Cách dùng và cụm từ hay gặp</h2><p>{e(c["tip"])}</p>{colloc_block(c.get("collocations", []))}{mistake_block(c.get("mistake"))}</section>',
        quiz(quiz_items),
        faq([
            (f"Quá khứ của {base} là gì?", f'Dạng quá khứ đơn là "{v2}", chẳng hạn: {first["en"]} ({first["vi"]})'),
            (f"V3 của {base} là gì?", f'Dạng phân từ là "{v3}", dùng sau have/has/had hoặc trong câu bị động: {third["en"]} ({third["vi"]})'),
            (f"{cap(base)} thuộc nhóm bất quy tắc nào?", f"{cap(base)} – {v2} – {v3} thuộc nhóm “{gname}”: {gdesc}"),
        ]),
        chips(f"Động từ cùng nhóm “{gname}”", related, ("/dong-tu-bat-quy-tac", "Xem bảng động từ bất quy tắc →")),
        f'<nav class="wrap bold"><a href="/dong-tu-co-quy-tac">Động từ có quy tắc</a><a href="/dong-tu-bat-quy-tac/{e(nxt)}">Tiếp: V2, V3 của {e(all_facts[nxt]["base"])} →</a></nav>',
        FEEDBACK,
    ]
    meta = {"title": f"V2, V3 của {base}: {v2} – {v3} (cách dùng, ví dụ)",
            "description": f'{cap(base)} ({vi}) là động từ bất quy tắc: {base} – {v2} – {v3}. Phát âm, mẹo nhớ, câu ví dụ có dịch và bài tự kiểm tra.'}
    return "\n".join(p for p in parts if p) + "\n", meta


# ---------------- Phrasal verb ----------------
def render_phrasal(slug: str, f: dict, c: dict, all_facts: dict, all_content: dict) -> tuple[str, dict]:
    phrase, base = f["phrase"], f["base"]
    senses = c["senses"]
    meanings = "; ".join(s["vi"] for s in senses)
    verb, _, particle = phrase.partition(" ")
    sep = c.get("separable")
    if sep:
        placement = (f'<p>Tân ngữ là danh từ thì đứng giữa hay sau đều được; là đại từ (it, them, me…) thì <strong>bắt buộc đứng giữa</strong>: '
                     f'<span lang="en">{e(verb)} it {e(particle)}</span>, không nói <s lang="en">{e(phrase)} it</s>.</p>')
    elif sep is False:
        placement = (f'<p>Cụm này luôn đi liền thành một khối; tân ngữ, kể cả it hay them, đặt phía sau: '
                     f'<span lang="en">{e(phrase)} it</span>.</p>')
    else:
        placement = ""
    items = "".join(
        f'<li class="rounded white"><p class="bold">{i}. {e(s["vi"])}</p><div class="wrap">{say(s["example"]["en"])}<p>{en(s["example"]["en"])}<br><span class="subtle">{e(s["example"]["vi"])}</span></p></div></li>'
        for i, s in enumerate(senses, 1))
    similar = c.get("similar") or []
    opp = c.get("opposite")
    rel_words = ""
    if similar or opp:
        bits = [f'<li><span class="small subtle">Gần nghĩa:</span> ' + ", ".join(f'<strong lang="en">{e(x["en"])}</strong> ({e(x["vi"])})' for x in similar) + "</li>"] if similar else []
        if opp:
            bits.append(f'<li><span class="small subtle">Trái nghĩa:</span> <strong lang="en">{e(opp["en"])}</strong> ({e(opp["vi"])})</li>')
        rel_words = f'<ul>{"".join(bits)}</ul>'
    same_base = [k for k, v in all_facts.items() if v["base"] == base]
    family = [(f"/phrasal-verb/{k}", all_facts[k]["phrase"], (all_content.get(k, {}).get("senses") or [{"vi": "; ".join(all_facts[k]["senses"][:1])}])[0]["vi"])
              for k in neighbours(same_base, slug, 6)]
    ex1 = senses[0]["example"]
    parts = [
        f'<div><h1><span lang="en">{e(cap(phrase))}</span> nghĩa là gì?</h1>'
        f'<p><strong lang="en">{e(cap(phrase))}</strong> {say(phrase)} là cụm động từ (phrasal verb) với <span lang="en">{e(base)}</span>, trình độ {e(f.get("level") or "")}, nghĩa là: {e(meanings)}. {e(c.get("summary", ""))}</p></div>',
        f'<section><h2>Các nghĩa và câu ví dụ</h2><ol class="verb-senses">{items}</ol></section>',
        f'<section><h2>Đặt tân ngữ ở đâu?</h2>{placement}<p class="rounded blue"><span class="small bold">Cấu trúc:</span> <span lang="en">{e(c.get("pattern", ""))}</span></p>'
        f'<p>{e(c.get("note", ""))}</p>{mistake_block(c.get("mistake"))}</section>',
        f'<section><h2>Từ gần nghĩa, trái nghĩa</h2>{rel_words}</section>' if rel_words else "",
        faq([
            (f"{cap(phrase)} là gì?", f"{c.get('summary', '')} Câu mẫu: {ex1['en']} ({ex1['vi']})".strip()),
            (f"{cap(phrase)} có tách ra được không?",
             f"Được. Với đại từ thì bắt buộc tách: {verb} it {particle}." if sep else f"Cụm này giữ nguyên một khối, nên nói {phrase} it chứ không chen it vào giữa." if sep is False else f"Xem cấu trúc: {c.get('pattern', '')}"),
            (f"Từ nào gần nghĩa với {phrase}?", ", ".join(f"{x['en']} ({x['vi']})" for x in similar) or f"Có thể dùng các cách diễn đạt khác tùy ngữ cảnh: {meanings}."),
        ]),
        chips(f"Phrasal verb khác với {base}", family, ("/phrasal-verb", "Xem tất cả phrasal verb →")) if family else "",
        FEEDBACK,
    ]
    meta = {"title": f"{cap(phrase)} là gì? Nghĩa, cách dùng và ví dụ",
            "description": f"{cap(phrase)}: {meanings}. Câu ví dụ có dịch, cách đặt tân ngữ, từ gần nghĩa và lỗi hay gặp khi dùng {phrase}."}
    return "\n".join(p for p in parts if p) + "\n", meta


# ---------------- Trang tổng hợp ----------------
def spelling_kind(base: str, past: str) -> str:
    if base.endswith("e") and past == base + "d":
        return "d"
    if base.endswith("y") and past == base[:-1] + "ied":
        return "ied"
    if past == base + base[-1] + "ed":
        return "double"
    return "ed"


def write_page(name: str, path: str, markup: str, title: str, description: str) -> None:
    (LIB / f"{name}.html").write_text(markup, encoding="utf-8")
    (SIDECARS / f"{name}.json").write_text(json.dumps({"path": path, "file": f"{name}.html", **clip({"title": title, "description": description})}, ensure_ascii=False, indent=2), encoding="utf-8")


def hub_regular(facts: dict, content: dict) -> None:
    verbs = dict(sorted(facts.items()))
    by_kind: dict[str, list[str]] = {}
    for k, v in verbs.items():
        by_kind.setdefault(spelling_kind(v["base"], v["v2"]), []).append(k)
    by_sound: dict[str, list[str]] = {}
    for k, v in verbs.items():
        by_sound.setdefault(v["ed"], []).append(k)
    link = lambda k: f'<a href="/dong-tu-co-quy-tac/{e(k)}" lang="en">{e(verbs[k]["base"])} → {e(verbs[k]["v2"])}</a>'
    sample = lambda ks, n=6: ", ".join(link(k) for k in ks[:n])
    rules = [
        ("ed", "Đa số: giữ nguyên và thêm -ed", "Không có gì đặc biệt ở cuối từ thì cứ thêm -ed. Kể cả khi tận cùng là y mà đứng trước là nguyên âm (play, enjoy), y vẫn được giữ."),
        ("d", "Đã có e ở cuối: chỉ thêm -d", "Tránh viết hai chữ e liền nhau: like → liked chứ không phải likeed."),
        ("ied", "Phụ âm + y: đổi y thành i, rồi thêm -ed", "Chỉ đổi khi ngay trước y là phụ âm: study → studied, nhưng stay → stayed."),
        ("double", "Một nguyên âm + một phụ âm, trọng âm ở cuối: gấp đôi phụ âm", "Gặp nhiều ở từ một âm tiết như stop, plan; với từ hai âm tiết chỉ gấp đôi khi trọng âm rơi vào âm cuối (prefer → preferred, nhưng visit → visited)."),
    ]
    rule_html = "".join(
        f'<div class="rounded white"><h3>{e(t)}</h3><p>{e(d)}</p><p class="small">Ví dụ: {sample(by_kind.get(k, []))}</p></div>'
        for k, t, d in rules if by_kind.get(k))
    sounds = [
        ("t", "/t/", "sau âm vô thanh /p/, /k/, /f/, /s/, /ʃ/, /tʃ/, /θ/"),
        ("d", "/d/", "sau nguyên âm và các âm hữu thanh còn lại"),
        ("ɪd", "/ɪd/", "sau /t/ và /d/, thêm hẳn một âm tiết"),
    ]
    sound_html = "".join(
        f'<li class="rounded white"><p class="bold">Đọc {e(lbl)}: {e(when)}</p><p class="small">{" · ".join(link(k) for k in by_sound.get(snd, [])[:8])}</p></li>'
        for snd, lbl, when in sounds)
    rows = "".join(
        f'<tr><td><a class="bold" href="/dong-tu-co-quy-tac/{e(k)}" lang="en">{e(v["base"])}</a></td>'
        f'<td class="small subtle" lang="en">{e(content.get(k, {}).get("ipa", {}).get("base", ""))}</td>'
        f'<td class="bold" lang="en">{e(v["v2"])}</td><td>/{e(v["ed"])}/</td><td class="small">{e(v["vi"])}</td></tr>'
        for k, v in verbs.items())
    pick = [k for k in list(verbs)[3::37]][:5]
    quiz_items = "".join(f'<li><span lang="en">{e(verbs[k]["v2"])}</span>: đọc đuôi -ed là gì?<details><summary>Xem đáp án</summary><p class="bold">/{e(verbs[k]["ed"])}/</p></details></li>' for k in pick)
    markup = "\n".join([
        '<div><h1>Động từ có quy tắc: viết và đọc đuôi -ed</h1>'
        f'<p>Động từ có quy tắc tạo quá khứ bằng cách thêm <strong>-ed</strong>, và dạng này dùng chung cho cả V2 lẫn V3. Bạn chỉ cần nắm 4 cách viết và 3 cách đọc bên dưới là chia được hầu hết động từ. Trang này có {len(verbs)} động từ hay gặp, mỗi từ có trang riêng với phiên âm, câu ví dụ và bài tự kiểm tra.</p>'
        '<p class="small subtle">Động từ không thêm -ed (go → went…) nằm ở <a href="/dong-tu-bat-quy-tac">bảng động từ bất quy tắc</a>.</p></div>',
        f'<section><h2>Cách viết dạng -ed</h2><div class="grid cols-2">{rule_html}</div></section>',
        '<section><h2>Đuôi -ed đọc là /t/, /d/ hay /ɪd/?</h2>'
        '<p>Cách đọc phụ thuộc vào <strong>âm cuối</strong> của động từ gốc, không phụ thuộc chữ cái. Mẹo: đặt tay lên cổ họng khi đọc âm cuối; nếu cổ không rung (âm vô thanh) thì -ed đọc /t/, rung thì đọc /d/. Riêng từ kết thúc bằng âm /t/ hoặc /d/ thì phải thêm âm tiết /ɪd/ cho dễ đọc.</p>'
        f'<ul class="grid cols-3 verb-senses">{sound_html}</ul>'
        '<p class="small">Luyện tai: <a href="/bai-tap-tieng-anh/phat-am-ed">bài tập phát âm -ed</a>.</p></section>',
        f'<section><h2>Bảng {len(verbs)} động từ có quy tắc (A–Z)</h2><p class="subtle">Gõ vào ô tìm kiếm phía trên để lọc nhanh theo tiếng Anh hoặc tiếng Việt.</p>'
        f'<div class="overflow rounded white"><table><thead class="small subtle"><tr><th>Động từ</th><th>Phiên âm</th><th>V2 = V3</th><th>Đọc -ed</th><th>Nghĩa</th></tr></thead><tbody>{rows}</tbody></table></div></section>',
        f'<section><h2>Thử sức: đọc đuôi -ed</h2><ol class="verb-quiz">{quiz_items}</ol></section>',
        faq([
            ("Động từ có quy tắc là gì?", "Là động từ tạo V2 và V3 bằng cách thêm -ed (hoặc -d), ví dụ work → worked. V2 và V3 của chúng luôn giống nhau."),
            ("Làm sao biết một động từ có quy tắc hay bất quy tắc?", "Không có dấu hiệu nhìn từ bên ngoài; cách nhanh nhất là học thuộc khoảng 100 động từ bất quy tắc thông dụng, những từ còn lại gần như đều thêm -ed."),
            ("Vì sao wanted đọc /ɪd/ còn worked đọc /t/?", "Want kết thúc bằng âm /t/ nên cần thêm âm tiết /ɪd/; work kết thúc bằng /k/ vô thanh nên -ed đọc nhẹ thành /t/."),
            ("Khi nào gấp đôi phụ âm cuối?", "Khi từ kết thúc bằng một nguyên âm + một phụ âm và trọng âm nằm ở âm tiết cuối: stop → stopped, plan → planned, prefer → preferred."),
        ]),
        FEEDBACK,
    ]) + "\n"
    write_page("dong-tu-co-quy-tac", "/dong-tu-co-quy-tac", markup, "Động từ có quy tắc: cách thêm -ed, cách đọc -ed + bảng A–Z",
               f"Bốn cách viết -ed, ba cách đọc /t/, /d/, /ɪd/ kèm mẹo nhớ, và bảng {len(verbs)} động từ có quy tắc có phiên âm, nghĩa, bài tự kiểm tra.")


def hub_irregular(facts: dict, content: dict) -> None:
    verbs = dict(sorted(facts.items()))
    top = [k for k in (HERE / "irregular-top.txt").read_text(encoding="utf-8").split() if k in verbs][:20]
    gname = lambda g: GROUP.get(g, ("", ""))[0]
    rows = "".join(
        f'<tr><td><a class="bold" href="/dong-tu-bat-quy-tac/{e(k)}" lang="en">{e(v["base"])}</a></td>'
        f'<td class="bold" lang="en">{e(v["v2"])}</td><td class="bold" lang="en">{e(v["v3"])}</td>'
        f'<td class="small">{e(v["vi"])}</td><td class="small subtle">{e(gname(v["group"]))}</td></tr>'
        for k, v in verbs.items())
    chips_html = "".join(f'<li><a class="rounded white" href="/dong-tu-bat-quy-tac/{e(k)}"><span class="bold" lang="en">{e(verbs[k]["base"])} – {e(verbs[k]["v2"])} – {e(verbs[k]["v3"])}</span><span class="small subtle">{e(verbs[k]["vi"])}</span></a></li>' for k in top)
    groups = "".join(
        f'<div class="rounded white"><h3>{e(GROUP[g][0])} <span class="small subtle">({sum(1 for v in verbs.values() if v["group"] == g)} từ)</span></h3><p>{e(GROUP[g][1])}</p>'
        f'<p class="small" lang="en">{", ".join(e(v["base"] + "–" + v["v2"] + "–" + v["v3"]) for v in [x for x in verbs.values() if x["group"] == g][:5])}</p></div>'
        for g in ("AAA", "ABB", "ABA", "ABC"))
    markup = "\n".join([
        '<div><h1>Bảng động từ bất quy tắc tiếng Anh (V1, V2, V3)</h1>'
        f'<p>Động từ bất quy tắc là những động từ <strong>không thêm -ed</strong> khi chia quá khứ, nên phải nhớ từng dạng: go – went – gone, buy – bought – bought. Bảng dưới gồm {len(verbs)} động từ hay gặp, xếp A–Z, kèm nghĩa và nhóm để dễ học. Bấm vào một động từ để nghe phát âm và xem câu ví dụ.</p>'
        '<p><a class="bold" href="/dong-tu-bat-quy-tac/ban-in">In bảng động từ bất quy tắc (khổ A4) →</a></p></div>',
        f'<section><h2>20 động từ nên thuộc trước</h2><p class="subtle">Nhóm này xuất hiện trong hầu hết câu giao tiếp hằng ngày; thuộc chúng trước sẽ thấy tiến bộ nhanh nhất.</p><ul class="grid cols-4">{chips_html}</ul></section>',
        f'<section><h2>Học theo 4 nhóm hình dạng</h2><p>Thay vì học vẹt cả bảng, hãy gom động từ theo cách ba dạng thay đổi. Mỗi nhóm có “mẫu” riêng nên nhớ một từ sẽ kéo theo cả nhóm.</p><div class="grid cols-2">{groups}</div></section>',
        f'<section><h2>Bảng đầy đủ {len(verbs)} động từ (A–Z)</h2><p class="subtle">Dùng ô tìm kiếm phía trên để lọc theo tiếng Anh hoặc nghĩa tiếng Việt.</p>'
        f'<div class="overflow rounded white"><table><thead class="small subtle"><tr><th>V1</th><th>V2</th><th>V3</th><th>Nghĩa</th><th>Nhóm</th></tr></thead><tbody>{rows}</tbody></table></div></section>',
        '<section><h2>Mẹo học bảng động từ bất quy tắc</h2><ul>'
        '<li>Mỗi ngày học 5–7 từ, đọc to cả cụm ba dạng và đặt một câu của riêng bạn với V2.</li>'
        '<li>Học theo vần: sing – sang – sung, ring – rang – rung, drink – drank – drunk.</li>'
        '<li>Ôn lại sau 1 ngày, 3 ngày, 7 ngày; dùng nút ☆ trên trang từng động từ để đưa vào lịch ôn tập.</li>'
        '<li>Chơi <a href="/tro-choi-hoc-tieng-anh">trò chơi học tiếng Anh</a> để ôn mà không thấy chán.</li></ul></section>',
        faq([
            ("Có bao nhiêu động từ bất quy tắc?", "Tiếng Anh có khoảng 200 động từ bất quy tắc còn được dùng, nhưng chỉ chừng 100 từ xuất hiện thường xuyên; bảng này gom những từ bạn sẽ gặp nhiều nhất."),
            ("V2 và V3 khác nhau thế nào?", "V2 dùng cho thì quá khứ đơn (I saw her yesterday). V3 đứng sau have/has/had hoặc trong câu bị động (I have seen it; It was seen)."),
            ("Học thuộc bảng động từ bất quy tắc nhanh bằng cách nào?", "Chia theo 4 nhóm hình dạng, học theo vần, đọc to và đặt câu; ôn lại theo lịch giãn cách thay vì học dồn một lần."),
            ("Got hay gotten mới đúng?", "Cả hai đều đúng: tiếng Anh Anh dùng got, tiếng Anh Mỹ thường dùng gotten cho V3 (have gotten)."),
        ]),
        FEEDBACK,
    ]) + "\n"
    write_page("dong-tu-bat-quy-tac", "/dong-tu-bat-quy-tac", markup, "Bảng động từ bất quy tắc tiếng Anh: V1, V2, V3 có nghĩa",
               f"Bảng {len(verbs)} động từ bất quy tắc xếp A–Z với V1, V2, V3, nghĩa tiếng Việt, 4 nhóm dễ nhớ, 20 từ nên học trước và bản in A4.")
    blocks = []
    for g in ("AAA", "ABB", "ABA", "ABC"):
        rows_g = "".join(f'<tr><td class="bold" lang="en">{e(v["base"])}</td><td class="small">{e(v["vi"])}</td><td lang="en">{e(v["v2"])}</td><td lang="en">{e(v["v3"])}</td></tr>'
                         for v in verbs.values() if v["group"] == g)
        blocks.append(f'<section><h2>{e(GROUP[g][0])}</h2><table class="print-verbs"><thead class="small subtle"><tr><th>V1</th><th>Nghĩa</th><th>V2</th><th>V3</th></tr></thead><tbody>{rows_g}</tbody></table></section>')
    printable = "\n".join([
        f'<div><h1>Bảng {len(verbs)} động từ bất quy tắc (bản in A4)</h1><p class="subtle">Gom theo 4 nhóm hình dạng để ôn dễ hơn; trong mỗi nhóm xếp A–Z. In bằng Ctrl + P (trên điện thoại: Chia sẻ → In). Bản có ví dụ và phát âm: <a href="/dong-tu-bat-quy-tac">bảng động từ bất quy tắc</a>.</p></div>',
        *blocks,
        FEEDBACK,
    ]) + "\n"
    write_page("dong-tu-bat-quy-tac__ban-in", "/dong-tu-bat-quy-tac/ban-in", printable, f"Bảng {len(verbs)} động từ bất quy tắc bản in A4 (PDF)",
               f"Bảng {len(verbs)} động từ bất quy tắc gọn trong một trang để in: nguyên mẫu, quá khứ đơn, quá khứ phân từ và nghĩa tiếng Việt, xếp A–Z.")


def hub_phrasal(facts: dict, content: dict) -> None:
    particles: dict[str, list[str]] = {}
    for k, v in facts.items():
        part = v["phrase"].split(" ", 1)[1] if " " in v["phrase"] else ""
        particles.setdefault(part.split(" ")[0], []).append(k)
    meaning = {
        "up": "hoàn tất, tăng lên, xuất hiện", "out": "ra ngoài, hết sạch, làm rõ", "off": "rời đi, tắt, tách ra", "on": "tiếp tục, bật, gắn vào",
        "down": "giảm, ghi lại, dừng hẳn", "in": "vào trong, tham gia", "away": "rời xa, cho đi", "back": "trở lại, lùi lại", "over": "qua, xem lại",
        "into": "va vào, chuyển thành", "after": "theo sau, chăm sóc", "through": "xuyên suốt, vượt qua", "for": "tìm kiếm, ủng hộ",
    }
    order = sorted(particles, key=lambda p: (-len(particles[p]), p))
    sections = []
    for p in order:
        items = "".join(
            f'<li><a class="rounded white" href="/phrasal-verb/{e(k)}"><span class="bold" lang="en">{e(facts[k]["phrase"])}</span>'
            f'<span class="small subtle">{e((content.get(k, {}).get("senses") or [{"vi": (facts[k]["senses"] or [""])[0]}])[0]["vi"])}</span></a></li>'
            for k in sorted(particles[p], key=lambda k: facts[k]["phrase"]))
        hint = f' <span class="small subtle">thường mang nghĩa {e(meaning[p])}</span>' if p in meaning else ""
        sections.append(f'<section><h3 id="tieu-tu-{e(p or "khac")}"><strong lang="en">… {e(p)}</strong>{hint}</h3><ul class="grid cols-4">{items}</ul></section>')
    nav = "".join(f'<a href="#tieu-tu-{e(p or "khac")}" lang="en">{e(p)}</a>' for p in order)
    markup = "\n".join([
        '<div><h1>Phrasal verb thông dụng: tra nghĩa theo tiểu từ</h1>'
        f'<p>Phrasal verb (cụm động từ) là động từ đi cùng một tiểu từ như <span lang="en">up, out, off</span>, tạo ra nghĩa mới: <span lang="en">give</span> là cho, nhưng <span lang="en">give up</span> là từ bỏ. Trang này gom {len(facts)} cụm hay gặp nhất, <strong>xếp theo tiểu từ</strong> để bạn thấy được “nghĩa chung” của up, out, off… và đoán nghĩa cụm mới dễ hơn.</p></div>',
        '<section><h2>Ba điều cần biết trước khi học</h2><ol>'
        '<li><strong>Tiểu từ thường gợi hướng:</strong> up hay mang ý hoàn tất hoặc tăng lên (eat up, turn up), out là ra ngoài hoặc hết (run out), off là tách ra hoặc tắt (switch off).</li>'
        '<li><strong>Có cụm tách được, có cụm không:</strong> nói turn it off (đại từ đứng giữa), nhưng look after it (không tách).</li>'
        '<li><strong>Học cả câu, không học từng chữ:</strong> mỗi trang cụm động từ có câu ví dụ, cấu trúc và lỗi hay gặp để bạn dùng đúng ngay.</li></ol></section>',
        f'<section><h2>{len(facts)} phrasal verb theo tiểu từ</h2><nav class="section-links" aria-label="Chọn tiểu từ">{nav}</nav>{"".join(sections)}</section>',
        faq([
            ("Phrasal verb là gì?", "Là cụm gồm động từ + tiểu từ (giới từ hoặc trạng từ) mang nghĩa mới, thường khác nghĩa động từ gốc, ví dụ look after = chăm sóc."),
            ("Làm sao biết phrasal verb có tách được không?", "Không có quy tắc tuyệt đối; hãy xem phần “Đặt tân ngữ ở đâu?” trên từng trang. Nếu tách được, đại từ (it, them) bắt buộc đứng giữa: pick it up."),
            ("Nên học phrasal verb theo cách nào?", "Học theo tiểu từ để nắm nghĩa chung, rồi học cả câu ví dụ và tự đặt câu; ôn lại vài ngày một lần."),
        ]),
        FEEDBACK,
    ]) + "\n"
    write_page("phrasal-verb", "/phrasal-verb", markup, "Phrasal verb thông dụng: nghĩa, ví dụ, xếp theo tiểu từ",
               f"{len(facts)} phrasal verb hay gặp xếp theo tiểu từ up, out, off, on…: nghĩa tiếng Việt, cách tách tân ngữ, câu ví dụ có dịch và mẹo học.")


def clip(meta: dict) -> dict:
    t, d = meta["title"], meta["description"]
    if len(t) > 60:
        t = t.split(" (")[0] if len(t.split(" (")[0]) <= 60 else t[:59].rsplit(" ", 1)[0]
    if len(d) > 155:
        d = d[:154].rsplit(" ", 1)[0].rstrip(",;:") + "…"
    return {"title": t, "description": d}


def main() -> int:
    facts = json.loads((HERE / "verbs-facts.json").read_text(encoding="utf-8"))
    kinds = sys.argv[1:] or ["regular", "irregular", "phrasal"]
    prefix = {"regular": "dong-tu-co-quy-tac", "irregular": "dong-tu-bat-quy-tac", "phrasal": "phrasal-verb"}
    SIDECARS.mkdir(parents=True, exist_ok=True)
    for kind in kinds:
        content = load(kind)
        done = 0
        for slug, f in facts[kind].items():
            c = content.get(slug)
            if not c:
                continue
            if kind == "regular":
                markup, meta = render_regular(slug, f, c, facts[kind])
            elif kind == "irregular":
                markup, meta = render_irregular(slug, f, c, facts[kind])
            else:
                markup, meta = render_phrasal(slug, f, c, facts[kind], content)
            name = f"{prefix[kind]}__{slug}"
            (LIB / f"{name}.html").write_text(markup, encoding="utf-8")
            (SIDECARS / f"{name}.json").write_text(json.dumps({"path": f"/{prefix[kind]}/{slug}", "file": f"{name}.html", **clip(meta)}, ensure_ascii=False, indent=2), encoding="utf-8")
            done += 1
        print(f"{kind}: {done}/{len(facts[kind])} trang")
        if done == len(facts[kind]):
            {"regular": hub_regular, "irregular": hub_irregular, "phrasal": hub_phrasal}[kind](facts[kind], content)
            print(f"{kind}: đã dựng trang tổng hợp")
    return 0


if __name__ == "__main__":
    sys.exit(main())
