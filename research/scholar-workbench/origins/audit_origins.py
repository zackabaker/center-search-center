"""Audit wording before the map's recorded first use. Python 3, standard library.

Example (repo root): python3 PATH/audit_origins.py --repo . --out /tmp/origins.json
"""
import argparse
import calendar
import datetime as dt
import gzip
import hashlib
import html
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

VERSION = 'katz-wording-audit/1.0'
MONTHS = {m: n for n, m in enumerate(calendar.month_abbr) if n}
# Keep in sync with src/lib/post-paragraphs.ts for stable reader anchors.
STRIP = re.compile(r'Thanks for reading (?:Center Study Center|GA Newsletter)|reader-supported publication|^Subscribe$|^Share$')
TOKEN = re.compile(r'\S+')
SENTENCE_BREAK = re.compile(r'(?<=[.!?])\s+(?=[“"‘(A-Z])')

def digest(data):
    return hashlib.sha256(data).hexdigest()

def normalized(value):
    return ' '.join(value.casefold().split())

def date_interval(value):
    """Order disjoint date intervals only; a named season retains year-wide bounds."""
    if not value:
        return None
    found = re.fullmatch(r'(?:([A-Za-z]+)\s+)?(?:(\d{1,2}),\s*)?(\d{4})', value)
    if not found:
        raise ValueError('unrecognized date ' + value)
    month, day, year = found.groups()
    year = int(year)
    if month and month[:3] in MONTHS:
        month_number = MONTHS[month[:3]]
        a = dt.date(year, month_number, int(day or 1))
        b = a if day else dt.date(year, month_number, calendar.monthrange(year, month_number)[1])
        return a, b, 'day' if day else 'month'
    return dt.date(year, 1, 1), dt.date(year, 12, 31), 'season' if month else 'year'

def read_jsonl(path):
    return [json.loads(line) for line in path.read_text().splitlines() if line.strip()]

def title_key(title):
    return normalized(html.unescape(title))

def bylines(raw):
    text = raw.split('<generative_anthropology_blog>', 1)[1].split('</generative_anthropology_blog>', 1)[0]
    by_title = defaultdict(set)
    for entry in re.split(r'(?m)^Title: ', text)[1:]:
        title = title_key(entry.splitlines()[0])
        who = re.search(r'(?m)^Author:[ \t]*(.*?)\s*$', entry.partition('Article: ')[0])
        by_title[title].add(who.group(1) if who else '')
    return by_title

def byline(post, authors):
    source, title = post['source'], post['title']
    if source == 'gablog':
        names = authors.get(title_key(title), set())
        if names == {'adam'}:
            return 'Katz', 'adam'
        if not names or '' in names or len(names) > 1:
            return 'unresolved', ' / '.join(sorted(names))
        return 'other byline', next(iter(names))
    if source == 'substack':
        return 'Katz', 'Dennis Bouvard (publication byline)'
    if source == 'book':
        return 'Katz', 'Adam Katz (Anthropomorphics)'
    name = post.get('author') or ''
    if not name:
        m = re.search(r'\((Adam Katz|Eric Gans|Peter Goldman)\)\s*$', title, re.I)
        name = m.group(1) if m else ''
    if not name:
        return 'unresolved', ''
    if 'Katz' in name:
        return ('coauthored' if ('&' in name or ' and ' in name) else 'Katz'), name
    return 'other byline', name

def paragraph_spans(content):
    pos = 0
    paragraphs = []
    for sep in re.finditer(r'\n\n+', content):
        text = content[pos:sep.start()]
        if text.strip() and not STRIP.search(text):
            paragraphs.append((pos, text, normalized(text)))
        pos = sep.end()
    text = content[pos:]
    if text.strip() and not STRIP.search(text):
        paragraphs.append((pos, text, normalized(text)))
    return paragraphs

def original_span(text, start, end):
    """Map whitespace-collapsed casefolded code points to literal positions."""
    pos, first, last = 0, None, None
    for match in TOKEN.finditer(text):
        if pos:
            pos += 1
        if pos > end:
            break
        for ix, char in enumerate(match.group(), match.start()):
            next_pos = pos + len(char.casefold())
            if first is None and pos <= start < next_pos:
                first = ix
            if pos < end <= next_pos:
                last = ix + 1
                return first, last
            pos = next_pos
    raise ValueError((start, end, text[:60], first, last))

def excerpt(text, lo, hi):
    begin, finish = 0, len(text)
    for split in SENTENCE_BREAK.finditer(text):
        if split.end() <= lo:
            begin = split.end()
        elif split.start() >= hi:
            finish = split.start()
            break
    # Bound extremely long sentences; every excerpt remains a contiguous slice.
    if finish - begin > 620:
        begin = max(begin, lo - 220)
        finish = min(finish, hi + 290)
        if begin and begin < lo:
            delim = re.search(r'\s', text[begin:lo])
            if delim:
                begin += delim.end()
        if finish < len(text) and finish > hi:
            delim = list(re.finditer(r'\s', text[hi:finish]))
            if delim:
                finish = hi + delim[-1].start()
    return begin, finish

def match_phrase(line, pattern):
    needle, rex = pattern
    return rex.search(line) if needle in line else None

def locate(doc, pattern):
    for n, (offset, para, line) in enumerate(doc['paragraphs'], 1):
        match = match_phrase(line, pattern)
        if match:
            a, b = original_span(para, *match.span())
            start, end = excerpt(para, a, b)
            return {'paragraph': n, 'matchedText': para[a:b], 'excerpt': para[start:end],
                    'span': [offset+a, offset+b], 'excerptSpan': [offset+start, offset+end]}
    return None

def inspect_claim(doc, quote):
    if not doc or not quote:
        return {'status': 'no-text'}
    needle = ' '.join(quote.split())
    for n, (_offset, para, _line) in enumerate(doc['paragraphs'], 1):
        if needle in ' '.join(para.split()):
            return {'status': 'paragraph-verified', 'paragraph': n, 'bodyHash': doc['hash']}
    return {'status': 'cross-paragraph' if needle in ' '.join(doc['post']['content'].split()) else 'unverified', 'bodyHash': doc['hash']}

def run(repo, review_path, asof):
    files = {k: repo/'src/data'/v for k,v in {'concepts':'map/concepts.jsonl','texts':'map/texts.jsonl',
             'merges':'map/merges.json','cache':'posts-cache.json','raw':'ga_context.txt'}.items()}
    meta = {k: {'file': str(p.relative_to(repo)), 'sha256': digest(p.read_bytes())} for k,p in files.items()}
    raw = files['raw'].read_text()
    authors = bylines(raw)
    ga_source = raw.split('<generative_anthropology_blog>', 1)[1].split('</generative_anthropology_blog>', 1)[0]
    meta['raw'] = {'file': str(files['raw'].relative_to(repo)), 'slice': 'generative_anthropology_blog', 'sha256': digest(ga_source.encode())}
    cache = json.loads(files['cache'].read_text())
    cache = cache if isinstance(cache,list) else cache['posts']
    cache = {p['slug']:p for p in cache}
    texts = read_jsonl(files['texts'])
    concepts = read_jsonl(files['concepts'])
    reviews = json.loads(review_path.read_text()) if review_path else {}
    docs = []
    undated = []
    for t in texts:
        p = cache[t['slug']]
        body = p['content']
        hashval = digest(body.encode())
        if not hashval.startswith(t['contentHash']):
            raise ValueError('map and source differ: '+p['slug'])
        if (t.get('date') or '') != (p.get('date') or ''):
            raise ValueError('date changed: '+p['slug'])
        interval = date_interval(t['date'])
        if interval is None:
            undated.append(t['slug'])
        docs.append({'post':p,'interval':interval,'paragraphs':paragraph_spans(body),'norm':normalized(body),
                     'hash':hashval,'author':byline(p,authors)})
    docs.sort(key=lambda d:(d['interval'][:2] if d['interval'] else (dt.date.max,dt.date.max),d['post']['slug']))
    by_slug = {d['post']['slug']:d for d in docs}
    material = [[d['post']['slug'],d['post']['title'],d['post']['source'],d['post'].get('date'),d['post'].get('author'),d['hash']] for d in sorted(docs,key=lambda d:d['post']['slug'])]
    meta['cache'] = {'file': str(files['cache'].relative_to(repo)), 'slice':'mapped slug, title, source, date, explicit byline, full body SHA-256', 'sha256':digest(json.dumps(material,ensure_ascii=False,separators=(',',':')).encode())}
    records = []
    baseline_eligible = 0
    for c in concepts:
        claim = c.get('firstUse')
        if not claim:
            continue
        ref = by_slug.get(claim['slug'])
        interval = date_interval(claim.get('date'))
        variants = {}
        for s in [c['name']]+c['spellings']:
            n = normalized(s)
            if n:
                variants.setdefault(n,(s, re.compile(r'(?<!\w)' + re.escape(n) + r'(?!\w)')))
        eligible = bool(c.get('shown') and c.get('proposed') and len(c['name'].split())>=2 and interval)
        baseline_eligible += eligible
        hitlist = []
        baseline = False
        cross = []
        rv = reviews.get(c['id'],{})
        witnesses = [rv] + rv.get('additionalWitnesses',[]) if rv else []
        review_slugs = {item['slug'] for item in witnesses}
        for d in docs:
            earlier = d['interval'] and interval and d['interval'][1] < interval[0]
            if not earlier or d['post']['slug']==claim['slug']:
                continue
            for key,(spelling,rex) in variants.items():
                if not match_phrase(d['norm'],(key,rex)):
                    continue
                canonical = key == normalized(c['name'])
                mode = 'canonical-literal' if canonical else 'registered-spelling'
                if eligible and canonical and d['interval'][1].year < interval[0].year:
                    baseline = True
                loc = locate(d,(key,rex))
                if loc is None:
                    cross.append({'slug':d['post']['slug'],'spelling':spelling,'matchMode':mode})
                    continue
                p = d['post']
                hitlist.append(dict(slug=p['slug'],title=p['title'],source=p['source'],date=p['date'],
                               datePrecision=d['interval'][2],authorScope=d['author'][0],byline=d['author'][1],
                               bodyHash=d['hash'],spelling=spelling,matchMode=mode,**loc))
        # Keep at least one dated witness to each spelling and author class, and the reviewed witness.
        selected, groups = [],set()
        for h in hitlist:
            g = (h['spelling'],h['authorScope'])
            if g not in groups or len(selected)<3 or h['slug'] in review_slugs:
                selected.append(h)
            groups.add(g)
        for editorial in witnesses:
            match = next((h for h in selected if h['slug']==editorial['slug'] and h['paragraph']==editorial['paragraph']
                          and h['bodyHash']==editorial['bodyHash'] and h['matchedText']==editorial['matchedText']),None)
            if not match:
                raise ValueError('stale editorial review: '+c['id'])
            if editorial['status'] not in {'same-sense','wording-only','sense-undecided'}:
                raise ValueError('invalid review status: '+c['id'])
            if not editorial.get('rationale'):
                raise ValueError('missing review rationale: '+c['id'])
        records.append({'conceptId':c['id'],'name':c['name'],'spellings':c['spellings'],'mapFirstUse':claim,
                'mapEvidence':inspect_claim(ref,claim.get('sentence','')),'baselineEligible':eligible,'baseline57':baseline,
                'datePrecision':interval[2] if interval else 'undated',
                'earlierDocs':len({h['slug'] for h in hitlist}),'earlierKatzDocs':len({h['slug'] for h in hitlist if h['authorScope']=='Katz'}),
                'earlierEvidence':selected,'crossParagraphMatches':cross,
                'status':rv.get('status','sense-undecided') if hitlist else ('undated-map-attestation' if not interval else 'no-earlier-wording-found'),
                'review':rv or None})
    unknown = set(reviews) - {r['conceptId'] for r in records}
    if unknown: raise ValueError('unknown reviews: '+str(unknown))
    summary = {'mappedTexts':len(docs),'datedTexts':len(docs)-len(undated),'undatedTexts':len(undated),'mapConcepts':len(concepts),
           'withMapFirstUse':len(records),'baselineEligible':baseline_eligible,'baselineEarlier':sum(r['baseline57'] for r in records),
           'withEarlierWording':sum(bool(r['earlierDocs']) for r in records),'statusCounts':dict(Counter(r['status'] for r in records))}
    summary['conceptsReviewed'] = len(reviews)
    all_reviews = [w for rv in reviews.values() for w in [rv]+rv.get('additionalWitnesses',[])]
    summary['reviewedWitnesses'] = len(all_reviews)
    summary['reviewedWitnessStatuses'] = dict(Counter(w['status'] for w in all_reviews))
    return {'schemaVersion':VERSION,'asOf':asof,'inputs':meta,'summary':summary,
            'coverage':{'undatedTextSlugs':undated,'scope':'Version-matched map texts only, including texts by guests and coauthors. Byline scope identifies document attribution; quotations can have other speakers.',
            'reviewScope':'A reviewed status belongs to a specific cited witness and comparison with the recorded passage. It does not classify all earlier uses. Additional witnesses can have different verdicts. Reviews are agent editorial judgments, not human or author confirmations.',
            'method':'Earlier = the prior document’s latest plausible date precedes the earliest plausible map date. Season labels are conservatively bounded by calendar year. Equal or overlapping dates are unordered. Unanchored cross-paragraph matches are flagged separately. Search case-folds, collapses whitespace and requires word boundaries; registered spellings are explicit alternatives. Output retains earliest witnesses per spelling and author class, the first three hits, and the adjudicated witness. Counted texts can have multiple matches. No result establishes coinage, independent invention, or absence of an earlier outside source.',
            'offsetUnit':'0-based Unicode code points in posts-cache content, exclusive end; paragraph is the reader’s 1-based #p-N.'},
            'records':records}

if __name__ == '__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--repo',required=True,type=Path)
    ap.add_argument('--out',required=True,type=Path)
    ap.add_argument('--reviews',type=Path,default=Path(__file__).with_name('origin_reviews.json'))
    ap.add_argument('--as-of',default='2026-12-09')
    args=ap.parse_args()
    result=run(args.repo,args.reviews,args.as_of)
    encoded = (json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n').encode()
    if args.out.suffix == '.gz':
        with args.out.open('wb') as out, gzip.GzipFile(filename='', mode='wb', fileobj=out,mtime=0) as stream:
            stream.write(encoded)
    else:
        args.out.write_bytes(encoded)
    print(json.dumps(result['summary']))
