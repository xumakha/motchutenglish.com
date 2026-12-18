"""Build the /bai-viet section from tools/articles/src/*.json.

Each source file:
{
  "slug": "cach-dung-too-va-enough",
  "category": "tu-vung" | "ngu-phap" | "giao-tiep" | "viet",
  "level": "A1" | "A2" | "B1" | "B2",
  "title": "...", "description": "...",
  "intro": "<p>...</p>",
  "sections": [{"title": "...", "html": "..."}],
  "cta": {"href": "/...", "label": "..."}           (optional)
}

Writes the article pages, /bai-viet, /bai-viet/chu-de/*, and updates index.json
and articles.json. Internal links that point nowhere are unwrapped.

Run: python tools/articles/build.py            (writes the site)
     python tools/articles/build.py --check    (validates sources only)
"""
from __future__ import annotations

import html
import os
import json
import math
import random
import re
import sys
import unicodedata
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[2]
SRC = Path(__file__).resolve().parent / 'src'
LIB = Path(os.environ.get('ARTICLES_LIB') or ROOT / 'application/views/spage/library')
PER_PAGE = 24

CATS = {
    'tu-vung': ('Từ vựng', '📚', '/assets/spage/library/1f4da.svg', 'blue',
                'Bài viết từ vựng tiếng Anh', 'Từ vựng theo chủ đề, có phiên âm, ví dụ và mẹo nhớ.'),
    'ngu-phap': ('Ngữ pháp', '🧩', '/assets/spage/library/1f9e9.svg', '',
                 'Bài viết ngữ pháp tiếng Anh', 'Ngữ pháp giải thích bằng tiếng Việt, đi từ ví dụ đến quy tắc.'),
    'giao-tiep': ('Giao tiếp', '💬', '/assets/spage/library/1f4ac.svg', '',
                  'Bài viết giao tiếp tiếng Anh', 'Mẫu câu dùng được ngay và cách tự luyện nói, luyện nghe.'),
    'viet': ('Luyện viết', '✍️', '/assets/spage/270d.svg', 'yellow',
             'Bài viết luyện viết tiếng Anh', 'Dàn ý, câu mẫu và bài viết tham khảo từ dễ đến khó.'),
    'doc-hieu': ('Đọc hiểu', '📖', '/assets/spage/library/1f4d6.svg', '',
                 'Bài viết đọc hiểu tiếng Anh', ''),
}
LEVELS = {'A1': 'Mới bắt đầu', 'A2': 'Sơ cấp', 'B1': 'Trung cấp', 'B2': 'Trung cao cấp'}
ALLOWED_TAGS = {'p', 'h3', 'h4', 'ul', 'ol', 'li', 'strong', 'em', 'a', 'br', 'table', 'thead', 'tbody',
                'tr', 'th', 'td', 'blockquote', 'details', 'summary', 'span', 'code', 'mark', 's'}


def slugify(text: str) -> str:
    text = text.replace('đ', 'd').replace('Đ', 'D')
    text = unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', text).strip('-')[:60] or 'muc'


def emoji(char: str, src: str) -> str:
    return f'<img alt="{char}" loading="lazy" src="{src}"/>'


def words(markup: str) -> int:
    return len(re.sub(r'<[^>]+>', ' ', markup).split())


class Site:
    def __init__(self) -> None:
        self.index = json.loads((LIB / 'index.json').read_text(encoding='utf-8'))
        self.dictionary = json.loads((LIB / 'dictionary.json').read_text(encoding='utf-8'))
        self.problems: list[str] = []

    def valid(self, href: str) -> bool:
        path = href.split('#')[0].split('?')[0].rstrip('/') or '/'
        if path.startswith('/tu-dien/'):
            return path[len('/tu-dien/'):] in self.dictionary
        return path in self.index or path in {'/', '/tu-dien', '/tim-kiem', '/login', '/register'}

    def clean(self, slug: str, markup: str) -> str:
        for tag in set(re.findall(r'</?([a-zA-Z0-9]+)', markup)):
            if tag.lower() not in ALLOWED_TAGS:
                self.problems.append(f'{slug}: tag <{tag}> not allowed')

        def link(m: re.Match) -> str:
            attrs, inner = m.group(1), m.group(2)
            href = re.search(r'href="([^"]*)"', attrs)
            href = href.group(1) if href else ''
            if href.startswith('/') and self.valid(href):
                return m.group(0)
            if not href.startswith('/'):
                self.problems.append(f'{slug}: external link removed {href}')
            lang = ' lang="en"' if 'lang="en"' in attrs else ''
            return f'<span{lang}>{inner}</span>' if lang else inner
        markup = re.sub(r'<a\b([^>]*)>(.*?)</a>', link, markup, flags=re.S)

        used: set[str] = set()

        def h3(m: re.Match) -> str:
            if 'id=' in m.group(1):
                return m.group(0)
            base = slugify(re.sub(r'<[^>]+>', '', m.group(2)))
            ident, n = base, 2
            while ident in used:
                ident, n = f'{base}-{n}', n + 1
            used.add(ident)
            return f'<h3 id="{ident}"{m.group(1)}>{m.group(2)}</h3>'
        return re.sub(r'<h3\b([^>]*)>(.*?)</h3>', h3, markup, flags=re.S)


def load(site: Site) -> list[dict]:
    articles = []
    for file in sorted(SRC.glob('*.json')):
        a = json.loads(file.read_text(encoding='utf-8'))
        assert a['slug'] == file.stem, file
        assert a['category'] in CATS and a['level'] in LEVELS, file
        assert 2 <= len(a['sections']) <= 12, file
        a['intro'] = site.clean(a['slug'], a['intro'])
        seen = set()
        for s in a['sections']:
            s['id'] = slugify(s['title'])
            while s['id'] in seen:
                s['id'] += '-2'
            seen.add(s['id'])
            s['html'] = site.clean(a['slug'], s['html'])
        a['path'] = '/bai-viet/' + a['slug']
        a['minutes'] = max(3, math.ceil((words(a['intro']) + sum(words(s['html']) for s in a['sections'])) / 200))
        articles.append(a)
    # Publication order: a fixed shuffle, newest first, roughly one article a day.
    random.Random(20261218).shuffle(articles)
    start = datetime(2026, 12, 18, 7, 30, tzinfo=timezone.utc)
    for i, a in enumerate(articles):
        when = start - timedelta(days=i, hours=(i * 7) % 11)
        a['published'] = when.isoformat()
        a['date'] = (when + timedelta(hours=7)).strftime('%d/%m/%Y')
    return articles


def card(a: dict) -> str:
    name, _, _, color, *_ = CATS[a['category']]
    return (f'<li><a class="rounded panel bordered white" href="{a["path"]}"><span class="align-center{" " + color if color else ""}">'
            f'<span class="small bold">{a["level"]}</span></span><span><span class="small bold">{name}</span>'
            f'<span class="bold">{html.escape(a["title"])}</span><span class="align-center small"> {a["minutes"]} phút đọc</span></span></a></li>')


def toc(a: dict, tag: str) -> str:
    items = ''.join(f'<li><a class="rounded small subtle" href="#{s["id"]}"><span class="bold">{i}.</span>'
                    f'<span>{html.escape(s["title"])}</span></a></li>' for i, s in enumerate(a['sections'], 1))
    if tag == 'details':
        return f'<details class="rounded panel bordered white"><summary class="align-center bold">Trong bài này</summary><div><ol>{items}</ol></div></details>'
    return f'<nav class="rounded panel bordered white"><p class="align-center bold"> Trong bài này</p><ol>{items}</ol></nav>'


def article_page(a: dict, articles: list[dict]) -> str:
    name, char, icon, *_ = CATS[a['category']]
    body = a['intro'] + '\n' + '\n'.join(f'<h2 id="{s["id"]}">{html.escape(s["title"])}</h2>\n{s["html"]}' for s in a['sections'])
    if a.get('cta'):
        body += f'\n<p><a href="{a["cta"]["href"]}">{html.escape(a["cta"]["label"])}</a></p>'
    same = [b for b in articles if b['category'] == a['category'] and b is not a]
    rng = random.Random(a['slug'])
    related = rng.sample(same, min(4, len(same)))
    share = quote('https://motchutenglish.com' + a['path'], safe='')
    return (
        f'<article><div class="wrap align-center"><a href="/bai-viet/chu-de/{a["category"]}"><span class="align-center small bold">'
        f'{emoji(char, icon)} {name}</span></a><span class="align-center small bold white">{a["level"]} · {LEVELS[a["level"]]}</span>'
        f'<span class="align-center small bold white subtle"> {a["minutes"]} phút đọc</span></div>'
        f'<h1 class="bold">{html.escape(a["title"])}</h1><p class="subtle">{html.escape(a["description"])}</p>'
        f'<p class="align-center small bold"><time datetime="{a["published"]}">{a["date"]}</time></p>'
        f'<div class="grid"><div>{toc(a, "details")}<div class="rounded panel bordered white"><div>{body}</div></div>'
        f'<p class="rounded muted small subtle"><span>{emoji("💡", "/assets/spage/library/1f4a1.svg")}</span><span>'
        f'Thấy chỗ nào chưa đúng hoặc muốn có thêm ví dụ? <a class="bold" href="/lien-he">Nhắn cho Một Chút English</a> nhé.</span></p>'
        f'<section class="align-center rounded center"><span>{emoji("✨", "/assets/spage/library/2728.svg")}</span><div class="align-center">'
        f'<h2 class="bold" id="share-h">Chia sẻ bài này {emoji("💌", "/assets/spage/library/1f48c.svg")}</h2>'
        f'<p class="small subtle">Gửi cho bạn bè, người thân cùng biết nhé.</p></div><div class="align-center"><span>'
        f'<a class="align-center rounded bold" href="https://www.facebook.com/sharer/sharer.php?u={share}&amp;hashtag=%23MotChutEnglish">'
        f'<span>Chia sẻ lên Facebook</span></a></span></div></section></div>{toc(a, "nav")}</div>'
        + (f'<section><h2 class="bold" id="more-articles-h">{emoji("📚", "/assets/spage/library/1f4da.svg")} Đọc tiếp về {name.lower()}</h2>'
           f'<ul class="grid cols-2">{"".join(card(b) for b in related)}</ul></section>' if related else '')
        + '</article>\n' + FEEDBACK
    )


FEEDBACK = ('<section class="rounded panel bordered"><h2 class="bold" id="page-feedback-heading">Nội dung này có hữu ích với bạn không?</h2>'
            '<p class="small subtle">Nội dung được biên soạn với sự hỗ trợ của AI và được kiểm tra lại, nhưng vẫn có thể có sai sót. '
            'Nếu bạn thấy chỗ nào chưa đúng, vui lòng <a href="/lien-he">báo cho chúng mình</a> để chúng mình sửa sớm nhất.</p></section>')


def listing(path: str, articles: list[dict]) -> str:
    current = path.rsplit('/', 1)[-1] if '/chu-de/' in path else ''
    if current:
        name, char, icon, _, title, lead = CATS[current]
    else:
        char, icon = '📚', '/assets/spage/library/1f4da.svg'
        title = 'Bài viết học tiếng Anh'
        lead = 'Bài mới mỗi ngày: từ vựng có phiên âm, ngữ pháp dễ hiểu, mẫu câu giao tiếp và luyện viết, từ A1 đến B1.'
    tabs = [('', '✨', '/assets/spage/library/2728.svg', 'Tất cả')] + [(k, v[1], v[2], v[0]) for k, v in CATS.items()]
    nav = ''.join(
        f'<li><a class="align-center panel small bold{"" if k == current else " bordered white subtle"}" '
        f'href="/bai-viet{"/chu-de/" + k if k else ""}">{emoji(c, i)} {n}</a></li>' for k, c, i, n in tabs)
    out = (f'<div><p>{emoji(char, icon)}</p><h1 class="bold">{title}</h1><p class="subtle">{lead}</p></div>\n'
           f'<nav class="overflow"><ul>{nav}</ul></nav>\n')
    if not articles:
        return out + ('<div class="align-center rounded panel center"><span>' + emoji('📝', '/assets/spage/library/1f4dd.svg') +
                      '</span><p class="bold">Bài viết đầu tiên đang được soạn</p><p class="small subtle">Trong lúc chờ, vào học vài phút cho vui nhé!</p></div>\n' + FEEDBACK)
    first, rest = articles[0], articles[1:PER_PAGE]
    cname, _, _, color, *_ = CATS[first['category']]
    out += (f'<a class="rounded panel bordered white article-feature" href="{first["path"]}"><span><span class="wrap align-center small bold">'
            f'<span>{emoji("🆕", "/assets/spage/library/1f195.svg")} Mới nhất</span><span{" class=" + chr(34) + color + chr(34) if color else ""}>{cname}</span>'
            f'<span class="muted">{first["level"]}</span></span><span class="bold">{html.escape(first["title"])}</span>'
            f'<span class="subtle">{html.escape(first["description"])}</span><span class="align-center small bold">'
            f'<span class="align-center">Đọc ngay </span><span class="align-center"> {first["minutes"]} phút</span></span></span></a>\n')
    out += f'<ul class="grid cols-2 cols-3">{"".join(card(a) for a in rest)}</ul>\n'
    pages = math.ceil(len(articles) / PER_PAGE)
    if pages > 1:
        out += (f'<nav class="align-center"><span class="small bold subtle">Trang 1/{pages}</span>'
                f'<a class="align-center panel bordered white small bold" href="{path}?trang=2">Sau </a></nav>\n')
    return out + FEEDBACK


def main() -> int:
    site = Site()
    articles = load(site)
    if '--check' in sys.argv:
        for a in articles:
            print(f"{a['slug']}: {a['minutes']} phút, {len(a['sections'])} mục")
        for p in site.problems:
            print('note:', p)
        return 0
    articles.sort(key=lambda a: a['published'], reverse=True)
    old = {k for k in site.index if k.startswith('/bai-viet/') and '/chu-de/' not in k}
    new = {a['path'] for a in articles}
    if old - new:
        print('Missing articles (not rebuilt):', *sorted(old - new), sep='\n  ')
    for a in articles:
        file = 'bai-viet__' + a['slug'] + '.html'
        (LIB / file).write_text(article_page(a, articles), encoding='utf-8', newline='\n')
        site.index[a['path']] = {'title': a['title'], 'description': a['description'], 'file': file}
    catalog = {}
    for path, items in [('/bai-viet', articles)] + [
            (f'/bai-viet/chu-de/{k}', [a for a in articles if a['category'] == k]) for k in CATS]:
        catalog[path] = [{'path': a['path'], 'title': a['title'], 'description': a['description'], 'published': a['published'],
                          'category': a['category'], 'level': a['level'], 'minutes': a['minutes']} for a in items]
        (LIB / site.index[path]['file']).write_text(listing(path, items), encoding='utf-8', newline='\n')
    for name, data in (('articles.json', catalog), ('index.json', site.index)):
        eol = '\r\n' if b'\r\n' in (LIB / name).read_bytes()[:400] else '\n'
        (LIB / name).write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline=eol)
    for p in site.problems:
        print('note:', p)
    print(f'built {len(articles)} articles')
    return 0


if __name__ == '__main__':
    sys.exit(main())
