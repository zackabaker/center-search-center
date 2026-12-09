"""Archive map, step 1: seed concepts, text table, and reader batches.

usage: python3 scripts/map/prepare.py WORKDIR [--trial N]
Writes WORKDIR/seed.json, WORKDIR/titles.json, WORKDIR/batch-XX.json.
Core layer only (Katz/Bouvard); chronological, so later texts can refer back.
"""
import hashlib, json, re, sys, os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CORE = {'substack', 'gablog', 'pdf', 'book'}
MONTHS = {m: i for i, m in enumerate('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(), 1)}

def date_key(d):
    m = re.match(r'(?:([A-Z][a-z]{2})\w*\s+)?(?:\d{1,2},\s*)?(\d{4})', d or '')
    return (int(m.group(2)), MONTHS.get(m.group(1) or '', 0)) if m else (9999, 0)

def load_posts():
    d = json.load(open(f'{ROOT}/src/data/posts-cache.json'))
    return d if isinstance(d, list) else d.get('posts', [])

def seed():
    out, seen = [], set()
    def add(i, name, kind='concept'):
        k = re.sub(r'[^a-z]', '', name.lower())
        if k and k not in seen:
            seen.add(k); out.append({'id': i, 'name': name, 'kind': kind})
    g = json.load(open(f'{ROOT}/src/data/guide/concept-glossary.json'))
    ts = open(f'{ROOT}/src/data/guide/concepts.ts').read()
    names = {}
    for sl, ti in re.findall(r'"slug":\s*"([^"]+)",\s*"title":\s*"([^"]+)"', ts): names.setdefault(sl, ti)  # first = the concept's own title
    for cid in g: add(cid, names.get(cid, cid.replace('-', ' ').capitalize()))
    gl = open(f'{ROOT}/src/data/guide/glossary.ts').read()
    for term, slug in re.findall(r'\{ term: "([^"]+)", slug: "([^"]+)"', gl): add(slug, term)
    return out

if __name__ == '__main__':
    work = sys.argv[1]; os.makedirs(work, exist_ok=True)
    trial = int(sys.argv[sys.argv.index('--trial') + 1]) if '--trial' in sys.argv else 0
    posts = [p for p in load_posts() if p['source'] in CORE]
    posts.sort(key=lambda p: date_key(p.get('date')))
    json.dump(seed(), open(f'{work}/seed.json', 'w'), ensure_ascii=False, indent=1)
    json.dump([{'slug': p['slug'], 'title': p['title'], 'date': p.get('date') or ''} for p in posts],
              open(f'{work}/titles.json', 'w'), ensure_ascii=False, indent=0)
    pick = posts
    if trial:
        mid = [p for p in posts if 700 <= len(p['content'].split()) <= 4500]
        step = len(mid) / trial
        pick = [mid[int(i * step)] for i in range(trial)]
    # Batches by length (about 28,000 words each), one folder per batch with a
    # manifest and one plain-text file per text, so a reader opens them one at a time.
    budget, batches, cur, words = 28000, [], [], 0
    for p in pick:
        w = len(p['content'].split())
        if cur and words + w > budget: batches.append(cur); cur, words = [], 0
        cur.append(p); words += w
    if cur: batches.append(cur)
    for b, rows in enumerate(batches):
        d = f'{work}/b{b:02d}'; os.makedirs(d, exist_ok=True)
        man = []
        for i, p in enumerate(rows):
            open(f'{d}/t{i:02d}.txt', 'w').write(p['content'])
            man.append({'slug': p['slug'], 'title': p['title'], 'date': p.get('date') or '', 'words': len(p['content'].split()), 'file': f'{d}/t{i:02d}.txt'})
        json.dump(man, open(f'{d}/manifest.json', 'w'), ensure_ascii=False, indent=1)
    print(len(posts), 'core texts;', len(pick), 'picked;', len(batches), 'batches;', len(seed()), 'seed concepts')
