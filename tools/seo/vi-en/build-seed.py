"""Tạo seed cho trang Việt→Anh (/tu-dien-viet-anh/<slug>) từ danh sách mục tiêu + dữ liệu sẵn có trên site.

Đầu vào: tools/seo/vi-en/targets.csv (từ KEYWORD-SEO-PLAN: term_vi, total_volume, keyword_variants,
existing_en_dictionary_slugs, proposed_url, priority), dictionary.json, các trang /tu-vung/* (IPA, từ loại, ví dụ).
Đầu ra: tools/seo/vi-en/seed-<priority>.json, sắp theo lượng tìm kiếm giảm dần.
Chạy: python tools/seo/vi-en/build-seed.py P1
"""
import collections, csv, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[3]
LIB = ROOT / 'application/views/spage/library'
HERE = pathlib.Path(__file__).parent
priority = sys.argv[1] if len(sys.argv) > 1 else 'P1'

index = json.loads((LIB / 'index.json').read_text(encoding='utf-8'))
dictionary = json.loads((LIB / 'dictionary.json').read_text(encoding='utf-8'))
card = re.compile(r'<h3 class="wrap"><a class="bold" href="/tu-dien/([a-z0-9-]+)" lang="en">[^<]*</a><span>([^<]*)</span></h3>'
                  r'<p><span class="small bold">([^<]*?) · </span>[^<]*</p><div><p class="small subtle"><span lang="en">([^<]*)</span><span>([^<]*)</span>')
known = collections.defaultdict(lambda: {'ipa': '', 'pos': '', 'examples': [], 'topics': []})
for path, page in index.items():
    if not path.startswith('/tu-vung/'):
        continue
    for slug, ipa, pos, en, vi in card.findall((LIB / page['file']).read_text(encoding='utf-8')):
        d = known[slug]
        d['ipa'] = d['ipa'] or ipa
        d['pos'] = d['pos'] or pos
        if [en, vi] not in d['examples']:
            d['examples'].append([en, vi])
        if path not in d['topics']:
            d['topics'].append(path)

seed = []
for row in csv.DictReader((HERE / 'targets.csv').open(encoding='utf-8-sig')):
    if row['priority'] != priority:
        continue
    slugs = [s.strip() for s in row['existing_en_dictionary_slugs'].split('|') if s.strip()]
    seed.append({
        'slug': row['proposed_url'].rsplit('/', 1)[-1],
        'vi': row['term_vi'],
        'volume': int(row['total_volume'] or 0),
        'variants': [v.strip() for v in row['keyword_variants'].split('|') if v.strip()],
        'candidates': [{
            'slug': s, 'en': dictionary[s][0], 'meaning': dictionary[s][1],
            **({k: known[s][k] for k in ('ipa', 'pos', 'examples', 'topics')} if s in known else {}),
        } for s in slugs if s in dictionary],
    })
seed.sort(key=lambda x: -x['volume'])
out = HERE / f'seed-{priority}.json'
out.write_text(json.dumps(seed, ensure_ascii=False, indent=1), encoding='utf-8')
print(f'{len(seed)} terms -> {out.name}; with site IPA: {sum(1 for s in seed if any(c.get("ipa") for c in s["candidates"]))}')
