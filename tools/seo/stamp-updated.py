"""Ghi ngày sửa nội dung thật ("updated": YYYY-MM-DD) cho từng trang trong index.json -> <lastmod> của sitemap.

Chạy lại sau mỗi lần sửa trang tĩnh:  python tools/seo/stamp-updated.py
- File có thay đổi chưa commit  -> ngày hôm nay.
- File không đổi                -> ngày của commit cuối cùng chạm tới file.
Không đóng dấu đồng loạt một ngày cho mọi URL (Google bỏ qua lastmod đồng loạt).
"""
import datetime, json, pathlib, subprocess

ROOT = pathlib.Path(__file__).resolve().parents[2]
LIB = ROOT / 'application/views/spage/library'
INDEX = LIB / 'index.json'

def git(*args):
    return subprocess.run(['git', *args], cwd=ROOT, capture_output=True, text=True, encoding='utf-8').stdout

dirty = {line[3:].strip().strip('"') for line in git('status', '--porcelain', '--', str(LIB)).splitlines()}
last = {}
current = None
for line in git('log', '--format=@%cs', '--name-only', '--', str(LIB)).splitlines():
    if line.startswith('@'):
        current = line[1:]
    elif line.strip() and current:
        last.setdefault(line.strip(), current)

today = datetime.date.today().isoformat()
raw = INDEX.read_bytes()
crlf = b'\r\n' in raw
pages = json.loads(raw.decode('utf-8'))
changed = 0
for path, page in pages.items():
    rel = 'application/views/spage/library/' + page['file']
    date = today if rel in dirty else last.get(rel)
    if date and page.get('updated') != date:
        page['updated'] = date
        changed += 1
text = json.dumps(pages, ensure_ascii=False, indent=2) + '\n'
if crlf:
    text = text.replace('\n', '\r\n')
INDEX.write_bytes(text.encode('utf-8'))
print(f'{changed} pages stamped; {len(pages)} total')
