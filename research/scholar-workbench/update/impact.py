"""Plan revalidation across two complete, same-scope edition inventories. No writes to corpora."""
import argparse
import calendar
import datetime as dt
import gzip
import hashlib
import json
import re
from collections import defaultdict
from pathlib import Path


def packed(value):
    return json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(',', ':'))


def fingerprint(value):
    return hashlib.sha256(packed(value).encode()).hexdigest()


def read(path):
    if path.suffix == '.jsonl':
        return [json.loads(line) for line in path.read_text().splitlines() if line.strip()]
    if path.suffix == '.gz':
        return json.loads(gzip.decompress(path.read_bytes()))
    return json.loads(path.read_text())


def source_rows(obj):
    if isinstance(obj, dict):
        if not isinstance(obj.get('posts'),list):
            raise ValueError('expected a complete inventory, not a delta')
        if obj.get('count',len(obj['posts'])) != len(obj['posts']):
            raise ValueError('incomplete export count')
        return obj['posts']
    if not isinstance(obj,list):
        raise ValueError('expected inventory rows')
    return obj


def inventory(path, sources):
    obj = read(path)
    rows = source_rows(obj)
    if isinstance(obj,dict) and isinstance(obj.get('sources'),list) and not set(sources) <= set(obj['sources']):
        raise ValueError('selected source missing from export declaration')
    by_slug = {}
    for r in rows:
        if r['source'] not in sources:
            continue
        slug = r['slug']
        if slug in by_slug:
            raise ValueError('duplicate edition slug: '+slug)
        body = r.get('content')
        h = hashlib.sha256(body.encode()).hexdigest() if body is not None else r.get('sha256') or r.get('contentHash','')
        if not re.fullmatch(r'[0-9a-f]{16}|[0-9a-f]{64}',h) or (body is not None and not body.strip()):
            raise ValueError('missing body fingerprint or empty body: '+slug)
        by_slug[slug] = {'hash':h,'title':r['title'],'date':r.get('date') or '', 'source':r['source'],
                         'byline':r.get('authorScope') or r.get('author') or ''}
    return by_slug


def collect_dependencies(obj, slugs, concepts):
    if isinstance(obj,list):
        for item in obj:
            collect_dependencies(item,slugs,concepts)
    elif isinstance(obj,dict):
        for key,value in obj.items():
            if key in ('slug','from','to') and isinstance(value,str):
                slugs.add(value)
            if key in ('a','b','conceptId','refId') and isinstance(value,str):
                concepts.add(value)
            if key == 'conceptIds' and isinstance(value,list):
                concepts.update(v for v in value if isinstance(v,str))
            if key in ('parents','closestExisting') and isinstance(value,list):
                concepts.update(v['id'] for v in value if isinstance(v,dict) and v.get('id'))
            if key in ('url','href','anchor') and isinstance(value,str):
                m = re.search(r'(?:^https://center\.study)?/post/([^/#?\s]+)',value)
                if m:
                    slugs.add(m[1])
            collect_dependencies(value,slugs,concepts)


def strike_deps(ref):
    tag,*parts = ref
    if tag=='m' and len(parts)==3:
        return {parts[1]},{parts[0]}
    if tag=='p' and len(parts)==4:
        return {parts[2]},set(parts[:2])
    if tag=='t' and len(parts)==3:
        return set(parts[:2]),set()
    raise ValueError('unknown strike key: '+str(ref))


def index_record(records, group, key, obj, more_concepts=()):
    slugs,concepts=set(),set(more_concepts)
    collect_dependencies(obj,slugs,concepts)
    if group == 'claim-review' and obj.get('ref'):
        more_slugs,more_terms = strike_deps(obj['ref'])
        slugs.update(more_slugs); concepts.update(more_terms)
    identifier = group+':'+packed(key)
    if identifier in records:
        raise ValueError('duplicate derived key: '+identifier)
    records[identifier] = {'docs':sorted(slugs),'terms':sorted(concepts),'hash':fingerprint(obj)}


# Each mapped assertion is keyed by its identity and its literal evidence. Compatible
# duplicate rows originate in merged reader batches and have identical dependencies.
TABLES = [('concepts','concept',('id',)),('mentions','mention',('conceptId','slug','role','sentence')),
          ('references','reference',('refId','slug','stance','sentence')),
          ('concept-links','concept-link',('a','b','slug','kind','sentence')),
          ('text-links','text-link',('from','to','kind','sentence'))]


def snapshot(inventory_path, map_dir, workbench, sources, origins=None):
    docs = inventory(inventory_path,sources)
    records = {}
    origin_claims = {}
    inputs = []
    def add(group,key,row,more=()):
        index_record(records,group,key,row,more)
    for stem,group,fields in TABLES:
        path=map_dir/(stem+'.jsonl')
        for row in read(path):
            if group=='concept' and row.get('firstUse'):
                claim=row['firstUse']
                origin_claims[row['id']]={'slug':claim['slug'],'date':claim.get('date') or '', 'spellings':[row['name']]+row.get('spellings',[])}
            key = row['id'] if group=='concept' else [row.get(f) for f in fields[:-1]]+[fingerprint(row[fields[-1]])[:16]]
            ident = group+':'+packed(key)
            if ident in records and records[ident]['hash']==fingerprint(row):
                continue
            add(group,key,row,[row['id']] if group=='concept' else [])
    files = {'echo':'echoes/echoes.json','discovery':'discovery/hypotheses.json','candidate-reading':'readings/candidates.json',
             'reading':'readings/succession.json','challenge':'readings/challenges.json','claim-review':'skeptic/claim-reviews.jsonl',
             'overlay':'coverage/overlay.json','byline-exception':'coverage/edition-exceptions.json','title-gap':'coverage/title-gaps.json'}
    if origins is None:
        snapshots=sorted((workbench/'origins').glob('origins-*.json.gz'))
        origins=snapshots[-1] if snapshots else None
    for name,location in files.items():
        path=workbench/location
        if not path.is_file():
            continue
        inputs.append(name)
        data=read(path)
        if name=='echo': bundles=[('echo',data['pairs'])]
        elif name=='discovery': bundles=[('path',data['candidates']),('hypothesis',data['hypotheses'])]
        elif name=='candidate-reading': bundles=[(name,data['candidates'])]
        elif name=='challenge': bundles=[(name,data['challenges'])]
        elif name=='reading': bundles=[(name,[data])]
        elif name=='overlay':
            bundles=[('overlay-'+k, v) for k,v in data.items() if isinstance(v,list) and all(isinstance(r,dict) for r in v)]
        elif isinstance(data,list): bundles=[(name,data)]
        else: bundles=[(name,[data])]
        for group,rows in bundles:
            for row in rows:
                key=row.get('id') or row.get('hypothesisId')
                if not key:
                    key=fingerprint(row)
                add(group,key,row,[key] if group=='overlay-concepts' else [])
    if origins:
        inputs.append('origin')
        for row in read(origins)['records']:
            add('origin',row['conceptId'],row,[row['conceptId']])
    return {'version':1,'sources':sorted(sources),'documents':docs,'records':records,'originClaims':origin_claims,'coveredProducts':sorted(inputs),
            'merges':read(map_dir/'merges.json'),'strikes':{packed(r['ref']):fingerprint(r) for r in read(map_dir/'struck.json')}}


def changed_keys(old,new):
    return {k for k in old.keys()|new.keys() if old.get(k)!=new.get(k)}


def dates(value):
    m = re.fullmatch(r'(?:([A-Za-z]+) +)?(?:(\d{1,2}), *)?(\d{4})',value)
    if not m:
        return None
    month,day,year=m.groups()
    year=int(year)
    months=list(calendar.month_abbr)
    if month and month[:3] in months:
        n=months.index(month[:3])
        return dt.date(year,n,int(day or 1)),dt.date(year,n,int(day or calendar.monthrange(year,n)[1]))
    return dt.date(year,1,1),dt.date(year,12,31)


def backdated_candidates(old,new,slugs,new_bodies):
    claims={**old['originClaims'],**new['originClaims']}
    candidates={}
    for slug in sorted(slugs):
        doc=new['documents'][slug]
        when=dates(doc['date'])
        if not when:
            continue
        text=None
        if slug in new_bodies:
            body=new_bodies[slug]
            if not hashlib.sha256(body.encode()).hexdigest().startswith(doc['hash']):
                raise ValueError('changed source does not match new inventory: '+slug)
            text=' '.join(body.casefold().split())
        matches=[]
        for cid,claim in sorted(claims.items()):
            previous=dates(claim['date'])
            if not previous or when[1]>=previous[0] or claim['slug']==slug:
                continue
            spellings=[' '.join(s.casefold().split()) for s in claim['spellings'] if s.strip()]
            if text is None or any(s in text and re.search(r'(?<!\w)'+re.escape(s)+r'(?!\w)',text) for s in spellings):
                matches.append(cid)
        if matches:
            candidates[slug]={'basis':'dated wording match' if text is not None else 'date-compatible; text unavailable',
                              'conceptIds':matches}
    return candidates


def plan(old,new,new_bodies=None):
    if old['version']!=1 or new['version']!=1 or old['sources']!=new['sources']:
        raise ValueError('incompatible snapshot version or corpus scope')
    before,after=old['documents'],new['documents']
    added,removed=set(after)-set(before),set(before)-set(after)
    changed=[]
    for slug in sorted(before.keys() & after.keys()):
        a,b=before[slug],after[slug]
        # The Fable inventory stores a 16-hex prefix. Use all available shared bits.
        fields=[k for k in ('title','date','source','byline') if a[k]!=b[k]]
        if not (a['hash'].startswith(b['hash']) or b['hash'].startswith(a['hash'])):
            fields.append('body')
        if fields: changed.append({'slug':slug,'fields':fields})
    docs=added|removed|{x['slug'] for x in changed}
    merges=changed_keys(old['merges'],new['merges'])
    terms=set(merges)
    # Include both ends of changed mappings and aliases in all reachable chains.
    for state in (old,new):
        terms.update(state['merges'][k] for k in merges if k in state['merges'])
    strikes=changed_keys(old['strikes'],new['strikes'])
    control_docs=set()
    for k in strikes:
        ds,cs=strike_deps(json.loads(k))
        control_docs.update(ds); terms.update(cs)
    touched=True
    while touched:
        prior=len(terms)
        for state in (old,new):
            for a,b in state['merges'].items():
                if a in terms or b in terms: terms.update((a,b))
        touched=len(terms)!=prior
    reasons=defaultdict(set)
    for state in (old,new):
        for key,d in state['records'].items():
            for slug in docs.intersection(d['docs']): reasons[key].add('edition-text:'+slug)
            for slug in control_docs.intersection(d['docs']): reasons[key].add('strike-in-text:'+slug)
            for term in terms.intersection(d['terms']): reasons[key].add('controlled-concept:'+term)
    record_deltas=changed_keys(old['records'],new['records'])
    for key in record_deltas: reasons[key].add('derived-record-changed')
    inputs_changed = old['coveredProducts']!=new['coveredProducts']
    global_tasks={}
    if docs or terms or strikes or record_deltas or inputs_changed:
        global_tasks['origin-audit']='Re-evaluate chronological candidate sets, including earlier backfills, date changes and lost first witnesses. Review applicable spellings and edition membership.'
        global_tasks['discovery-and-readings']='Recompute concept adjacency, path rankings and candidate sets; recheck support and counterevidence for hypotheses, challenges, blind pairs and editorial readings.'
        global_tasks['release']='Regenerate coverage, denominators and navigation. Verify referenced passages and previous editorial decisions before publishing a coherent edition.'
    if docs or record_deltas or inputs_changed:
        global_tasks['echo-index']='Refresh token postings for changed membership and recompute cross-document matches and ranked examples; a new pair can displace an unchanged ranked pair.'
    if terms or strikes or record_deltas or inputs_changed:
        global_tasks['map-controls']='Reapply merge and strike rules, preserve editorial tombstones, resolve redirects, recompute counts, and reconsider exposed or suppressed edges.'
    if docs:
        global_tasks['search-and-time-index']='Update lexical and paragraph indexes, time bins and corpus-wide denominators. If semantic neighborhoods are published, rescore affected searches against the new edition.'
        global_tasks['text-links']='Re-evaluate incoming as well as outgoing candidates: newly available or renamed titles can resolve formerly unlinked references in older texts.'
    recut=added|{row['slug'] for row in changed if {'date','body','byline','source'}.intersection(row['fields'])}
    possible_origins=backdated_candidates(old,new,recut,new_bodies or {})
    source_work={'extractAndCheck':sorted(added|{r['slug'] for r in changed if 'body' in r['fields']}),
                 'metadataReview':sorted(r['slug'] for r in changed if set(r['fields'])-{'body'}),
                 'retireFromScopedProducts':sorted(removed)}
    return {'version':1,'sourceWork':source_work,'possibleEarlierAttestations':possible_origins,'added':sorted(added),'changed':changed,'removedFromInventory':sorted(removed),'changedMergeIds':sorted(merges),
            'changedStrikes':[json.loads(k) for k in sorted(strikes)],'coveredProductsBefore':old['coveredProducts'],
            'coveredProductsAfter':new['coveredProducts'],'direct':{k:sorted(v) for k,v in sorted(reasons.items())},
            'global':global_tasks,'readOnly':True}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    sub=parser.add_subparsers(required=True,dest='command')
    snap=sub.add_parser('snapshot',help='Capture dependencies for a complete inventory within the declared sources.')
    snap.add_argument('--inventory',required=True,type=Path)
    snap.add_argument('--map-dir',default=Path('src/data/map'),type=Path)
    snap.add_argument('--workbench',default=Path('research/scholar-workbench'),type=Path)
    snap.add_argument('--origins',type=Path)
    snap.add_argument('--sources',required=True,help='Comma-separated source IDs covered in full, e.g. gablog,substack.')
    snap.add_argument('--out',required=True,type=Path)
    diff=sub.add_parser('plan')
    diff.add_argument('before',type=Path); diff.add_argument('after',type=Path); diff.add_argument('--out',type=Path,required=True)
    diff.add_argument('--new-bodies',type=Path,help='Optional new full edition JSON or JSONL. For affected documents, test dated candidates against actual wording.')
    a=parser.parse_args()
    if a.command=='plan':
        bodies={p['slug']:p['content'] for p in source_rows(read(a.new_bodies)) if isinstance(p.get('content'),str)} if a.new_bodies else {}
        result=plan(read(a.before),read(a.after),bodies)
    else: result=snapshot(a.inventory,a.map_dir,a.workbench,sorted(set(a.sources.split(','))),a.origins)
    a.out.write_text(packed(result)+'\n')

if __name__=='__main__':
    main()
