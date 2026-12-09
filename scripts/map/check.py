"""Archive map, step 2: the check. Code only, no model.

usage: python3 scripts/map/check.py WORKDIR
Reads WORKDIR/readers-*.json (reader output: {"texts": [...]}), keeps only
records whose sentence is an exact substring of the text's whitespace-collapsed
content, resolves concepts to ids, and writes the tables to src/data/map/.
Records are merged by text: re-reading a text replaces that text's records.
"""
import glob, hashlib, json, os, re, sys, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from prepare import ROOT, CORE, date_key, load_posts, seed

OUT = f'{ROOT}/src/data/map'
ROLES = ['coins', 'defines', 'works out', 'applies', 'revises', 'sets aside']
LINK_KINDS = {'continues', 'returns to', 'revises', 'answers', 'cites'}
PAIR_KINDS = {'is a kind of', 'is the same as', 'follows from', 'is opposed to', 'replaces', 'is used with'}

def flat(s): return re.sub(r'\s+', ' ', s).strip()
def key(s): return re.sub(r'[^a-z0-9]', '', s.lower())
def slugify(s): return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
def read_jsonl(p): return [json.loads(l) for l in open(p)] if os.path.exists(p) else []
def write_jsonl(p, rows):
    with open(p, 'w') as f:
        for r in rows: f.write(json.dumps(r, ensure_ascii=False) + '\n')

def main(work):
    os.makedirs(OUT, exist_ok=True)
    posts = {p['slug']: p for p in load_posts()}
    content = {}
    def has(slug, sentence):
        if slug not in posts: return False
        c = content.get(slug) or content.setdefault(slug, flat(posts[slug]['content']))
        s = flat(sentence)
        return len(s.split()) >= 5 and s in c

    concepts = {c['id']: c for c in read_jsonl(f'{OUT}/concepts.jsonl')}
    for c in seed():
        concepts.setdefault(c['id'], {'id': c['id'], 'name': c['name'], 'spellings': [], 'kind': c['kind'], 'seed': True})
        concepts[c['id']]['name'] = c['name']
    by_key = {}
    for c in concepts.values():
        for n in [c['id'], c['name'], *c.get('spellings', [])]: by_key.setdefault(key(n), c['id'])

    ref_by_key = {key(c['name']): c['id'] for c in concepts.values() if c.get('kind') in ('person', 'work')}
    by_key = {k: v for k, v in by_key.items() if concepts[v].get('kind') not in ('person', 'work')}

    def concept_id(name, slug, sentence, create):
        k = key(name)
        if not k: return None
        if k in by_key: return by_key[k]
        if k.endswith('s') and k[:-1] in by_key: return by_key[k[:-1]]
        if not create or len(name) > 60: return None
        cid = slugify(name)
        concepts[cid] = {'id': cid, 'name': name.strip(), 'spellings': [], 'kind': 'idiom' if ' ' in name.strip() or '/' in name else 'concept', 'seed': False, 'proposed': True}
        by_key[k] = cid
        return cid

    read = []
    for f in sorted(glob.glob(f'{work}/readers-*.json')):
        d = json.load(open(f)); read += d.get('texts', []) if isinstance(d, dict) else d
    read = [t for t in read if t.get('slug') in posts]
    read.sort(key=lambda t: date_key(posts[t['slug']].get('date')))  # so first use is chronological
    redone = {t['slug'] for t in read}

    mentions = [m for m in read_jsonl(f'{OUT}/mentions.jsonl') if m['slug'] not in redone]
    tlinks = [l for l in read_jsonl(f'{OUT}/text-links.jsonl') if l['from'] not in redone]
    clinks = [l for l in read_jsonl(f'{OUT}/concept-links.jsonl') if l['slug'] not in redone]
    refs = [r for r in read_jsonl(f'{OUT}/references.jsonl') if r['slug'] not in redone]
    kept = dropped = 0; why = {}
    def drop(reason):
        nonlocal dropped; dropped += 1; why[reason] = why.get(reason, 0) + 1

    for t in read:
        slug = t['slug']
        for x in t.get('coinages', []):
            if not has(slug, x.get('sentence', '')): drop('coinage: sentence not in text'); continue
            cid = concept_id(x['name'], slug, x['sentence'], True)
            if not cid: drop('coinage: no usable name'); continue
            mentions.append({'conceptId': cid, 'slug': slug, 'role': 'coins', 'sentence': flat(x['sentence'])}); kept += 1
        for x in t.get('concepts', []):
            if x.get('role') not in ROLES: drop('mention: bad role'); continue
            if not has(slug, x.get('sentence', '')): drop('mention: sentence not in text'); continue
            cid = concept_id(x['concept'], slug, x['sentence'], True)
            if not cid: drop('mention: no usable concept'); continue
            if any(m['conceptId'] == cid and m['slug'] == slug and m['role'] == x['role'] for m in mentions): continue
            mentions.append({'conceptId': cid, 'slug': slug, 'role': x['role'], 'sentence': flat(x['sentence'])}); kept += 1
        for x in t.get('links', []):
            if x.get('kind') not in LINK_KINDS: drop('text link: bad kind'); continue
            if x.get('to') not in posts or x['to'] == slug: drop('text link: target not in archive'); continue
            if not has(slug, x.get('sentence', '')): drop('text link: sentence not in text'); continue
            tlinks.append({'from': slug, 'to': x['to'], 'how': x.get('how') if x.get('how') in ('explicit', 'stated') else 'stated', 'kind': x['kind'], 'sentence': flat(x['sentence'])}); kept += 1
        for x in t.get('pairs', []):
            if x.get('kind') not in PAIR_KINDS: drop('concept link: bad kind'); continue
            if not has(slug, x.get('sentence', '')): drop('concept link: sentence not in text'); continue
            a, b = concept_id(x['a'], slug, x['sentence'], False), concept_id(x['b'], slug, x['sentence'], False)
            if not a or not b or a == b: drop('concept link: concept not known'); continue
            clinks.append({'a': a, 'b': b, 'kind': x['kind'], 'slug': slug, 'how': 'stated', 'sentence': flat(x['sentence'])}); kept += 1

    # thinkers and works a text engages with: kept as concepts of kind person / work
        for x in t.get('references', []):
            if x.get('kind') not in ('person', 'work') or x.get('stance') not in ('builds on', 'argues with', 'discusses'): drop('reference: bad kind'); continue
            if not has(slug, x.get('sentence', '')): drop('reference: sentence not in text'); continue
            name = re.sub(r'\s+', ' ', x.get('name', '')).strip()
            k = key(name)
            if not k or len(name) > 120: drop('reference: no usable name'); continue
            rid = ref_by_key.get(k)
            if not rid:
                rid = ('p-' if x['kind'] == 'person' else 'w-') + slugify(name)
                ref_by_key[k] = rid
                concepts[rid] = {'id': rid, 'name': name, 'spellings': [], 'kind': x['kind'], 'seed': False}
                if x['kind'] == 'work' and x.get('author'): concepts[rid]['author'] = x['author'].strip()
            refs.append({'refId': rid, 'slug': slug, 'stance': x['stance'], 'sentence': flat(x['sentence'])}); kept += 1

    # first use and definition, from the records themselves (earliest by date)
    order = lambda m: date_key(posts[m['slug']].get('date'))
    for c in concepts.values(): c.pop('firstUse', None); c.pop('definition', None)
    for m in sorted(mentions, key=order):
        c = concepts.get(m['conceptId'])
        if not c: continue
        if 'firstUse' not in c and not c.get('seed'):
            c['firstUse'] = {'slug': m['slug'], 'date': posts[m['slug']].get('date') or '', 'sentence': m['sentence']}
        if m['role'] == 'defines' and 'definition' not in c:
            c['definition'] = {'slug': m['slug'], 'sentence': m['sentence']}
    used = {m['conceptId'] for m in mentions} | {l['a'] for l in clinks} | {l['b'] for l in clinks} | {r['refId'] for r in refs}
    in_texts = {}
    for m in mentions: in_texts.setdefault(m['conceptId'], set()).add(m['slug'])
    for r in refs: in_texts.setdefault(r['refId'], set()).add(r['slug'])
    concept_rows = [c for c in concepts.values() if c['id'] in used]
    for c in concept_rows:
        c['texts'] = len(in_texts.get(c['id'], ()))
        # a concept the readers proposed shows only once two texts work on it (owner, 2026-12-08)
        c['shown'] = bool(c.get('seed')) or c['texts'] >= 2

    old_texts = {t['slug']: t for t in read_jsonl(f'{OUT}/texts.jsonl')}
    for slug in redone:
        p = posts[slug]
        old_texts[slug] = {'slug': slug, 'title': p['title'], 'date': p.get('date') or '', 'source': p['source'],
                           'layer': 'core' if p['source'] in CORE else 'background',
                           'contentHash': hashlib.sha256(p['content'].encode()).hexdigest()[:16]}
    texts = sorted(old_texts.values(), key=lambda t: date_key(t['date']))

    write_jsonl(f'{OUT}/texts.jsonl', texts)
    write_jsonl(f'{OUT}/concepts.jsonl', sorted(concept_rows, key=lambda c: c['id']))
    write_jsonl(f'{OUT}/mentions.jsonl', mentions)
    write_jsonl(f'{OUT}/text-links.jsonl', tlinks)
    write_jsonl(f'{OUT}/concept-links.jsonl', clinks)
    write_jsonl(f'{OUT}/references.jsonl', refs)
    run = {'date': datetime.date.today().isoformat(), 'textsRead': len(redone), 'kept': kept, 'dropped': dropped, 'droppedWhy': why,
           'tables': {'texts': len(texts), 'concepts': len(concept_rows), 'mentions': len(mentions), 'textLinks': len(tlinks), 'conceptLinks': len(clinks), 'references': len(refs)}}
    with open(f'{OUT}/runs.jsonl', 'a') as f: f.write(json.dumps(run) + '\n')
    print(json.dumps(run, indent=1))

if __name__ == '__main__': main(sys.argv[1])
