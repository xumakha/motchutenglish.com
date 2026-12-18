"""Gộp các file tools/seo/pages/*.json (title/description/file của trang mới hoặc trang được tối ưu) vào index.json.

Chạy: python tools/seo/merge-pages.py   (rồi python tools/seo/stamp-updated.py)
Mỗi file: {"path": "/x/y", "title": "...", "description": "...", "file": "x__y.html"}
"""
import json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LIB = ROOT / 'application/views/spage/library'
INDEX = LIB / 'index.json'
raw = INDEX.read_bytes()
pages = json.loads(raw.decode('utf-8'))
problems, merged = [], 0
for side in sorted((ROOT / 'tools/seo/pages').glob('*.json')):
    d = json.loads(side.read_text(encoding='utf-8'))
    path, file = d['path'], d['file']
    if not (LIB / file).is_file():
        problems.append(f'{side.name}: missing {file}'); continue
    if len(d['title']) > 60: problems.append(f'{path}: title {len(d["title"])} chars')
    if len(d['description']) > 155: problems.append(f'{path}: description {len(d["description"])} chars')
    entry = pages.get(path, {})
    entry.update({'title': d['title'], 'description': d['description'], 'file': file})
    pages[path] = entry
    merged += 1
text = json.dumps(pages, ensure_ascii=False, indent=2) + '\n'
INDEX.write_bytes((text.replace('\n', '\r\n') if b'\r\n' in raw else text).encode('utf-8'))
print(f'merged {merged}'); [print('WARN', p) for p in problems]
sys.exit(1 if any('missing' in p for p in problems) else 0)
