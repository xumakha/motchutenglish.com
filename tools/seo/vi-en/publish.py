"""Xuất bản trang Việt→Anh: gộp tools/seo/vi-en/batches/*.json -> application/views/spage/library/vi-en.json.

Mỗi batch là danh sách mục:
{"slug": "tu-lanh", "vi": "tủ lạnh", "answers": [{"en": "fridge", "slug": "fridge"?, "ipa_uk": "frɪdʒ", "ipa_us": "frɪdʒ"?, "pos": "danh từ", "note": "..."}],
 "summary": "1–2 câu", "examples": [["EN", "VI"], ...>=3], "collocations": [["EN", "VI"], ...], "forms": "..."?,
 "topic": "/tu-vung/..."?, "faq": [["Câu hỏi?", "Trả lời."], ...]}
Cổng chất lượng (kế hoạch SEO §4): có IPA + ít nhất 3 câu ví dụ, nếu không thì không xuất bản.
Nội dung hiển thị trên trang /tu-dien/<từ tiếng Anh> (URL /tu-dien-viet-anh/<slug> chỉ còn chuyển 301 về đó).
Nếu không đáp án nào có trong dictionary.json, đáp án đầu tiên được thêm vào dictionary.json để có trang chứa nội dung.
Chạy: python tools/seo/vi-en/publish.py
"""
import datetime, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[3]
LIB = ROOT / 'application/views/spage/library'
HERE = pathlib.Path(__file__).parent
dictionary = json.loads((LIB / 'dictionary.json').read_text(encoding='utf-8'))
index = json.loads((LIB / 'index.json').read_text(encoding='utf-8'))
out_file = LIB / 'vi-en.json'
old = json.loads(out_file.read_text(encoding='utf-8')) if out_file.exists() else {}
today = datetime.date.today().isoformat()

published, rejected, added_words = {}, [], []
for batch in sorted((HERE / 'batches').glob('*.json')):
    for e in json.loads(batch.read_text(encoding='utf-8')):
        slug = e.get('slug', '')
        why = []
        if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', slug): why.append('slug')
        answers = [a for a in e.get('answers', []) if a.get('en')]
        if not answers: why.append('no answer')
        elif not (answers[0].get('ipa_uk') or answers[0].get('ipa')): why.append('no IPA')
        examples = [x for x in e.get('examples', []) if isinstance(x, list) and len(x) == 2 and all(x)]
        if len(examples) < 3: why.append(f'{len(examples)} examples')
        if why:
            rejected.append(f'{batch.name}:{slug or e.get("vi")}: {", ".join(why)}'); continue
        for a in answers:
            if not a.get('slug') or a['slug'] not in dictionary:
                guess = re.sub(r'[^a-z0-9]+', '-', a['en'].lower()).strip('-')
                a['slug'] = guess if guess in dictionary else ''
        if not any(a['slug'] for a in answers):
            new_slug = re.sub(r'[^a-z0-9]+', '-', re.sub(r'^the\s+', '', answers[0]['en'].lower())).strip('-')
            if new_slug:
                dictionary[new_slug] = [re.sub(r'^the\s+', '', answers[0]['en']), e['vi']]
                added_words.append(new_slug)
                answers[0]['slug'] = new_slug
        if slug in published:
            rejected.append(f'{batch.name}:{slug}: trùng slug với "{published[slug]["vi"]}" (đặt slug khác, vd thêm hậu tố)'); continue
        entry = {
            'vi': e['vi'], 'answers': answers, 'summary': e.get('summary', ''), 'examples': examples[:6],
            'collocations': [x for x in e.get('collocations', []) if isinstance(x, list) and len(x) == 2][:10],
            'forms': e.get('forms', ''), 'topic': e.get('topic', '') if e.get('topic', '') in index else '',
            'faq': [x for x in e.get('faq', []) if isinstance(x, list) and len(x) == 2][:5],
        }
        prev = old.get(slug)
        entry['updated'] = prev['updated'] if prev and {k: v for k, v in prev.items() if k != 'updated'} == entry else today
        published[slug] = entry
out_file.write_text(json.dumps(published, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
if added_words:
    ordered = dict(sorted(dictionary.items()))
    text = json.dumps(ordered, ensure_ascii=False, indent=2).replace('\n', '\r\n') + '\r\n'
    (LIB / 'dictionary.json').write_bytes(text.encode('utf-8'))
    print('thêm vào dictionary.json:', ', '.join(added_words))
print(f'published {len(published)} pages, rejected {len(rejected)}')
for r in rejected[:50]: print('  reject', r)
