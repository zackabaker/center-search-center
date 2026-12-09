"""Render the intellectual interlocutors panel from the Center Study archive."""
import argparse
import collections
import html
import json
import re
from pathlib import Path

p=argparse.ArgumentParser()
p.add_argument('--repo',type=Path,required=True)
p.add_argument('--output',type=Path,required=True)
opts=p.parse_args()
data=opts.repo/'src/data'
def table(name):
    return [json.loads(l) for l in (data/'map'/f'{name}.jsonl').read_text().splitlines()]
targets={x['id']:x for x in table('concepts') if x['kind'] in ('person','work')}
posts={p['slug']:p for p in json.loads((data/'posts-cache.json').read_text())}
raw=(data/'ga_context.txt').read_text().split('<generative_anthropology_blog>',1)[1].split('</generative_anthropology_blog>',1)[0]
handles=collections.defaultdict(set)
for item in re.split(r'(?m)^Title: ',raw)[1:]:
    match=re.search(r'(?m)^Author: (.+)$',item.partition('Article: ')[0])
    handles[html.unescape(item.splitlines()[0].strip())].add(match[1].strip() if match else '')
eligible={s:p for s,p in posts.items() if p['source']=='substack' or (p['source']=='gablog' and handles[p['title']]=={'adam'})}
strip=re.compile(r'Thanks for reading (?:Center Study Center|GA Newsletter)|reader-supported publication|^Subscribe$|^Share$')
paragraphs={s:[v for v in re.split(r'\n\n+',p['content']) if v.strip() and not strip.search(v)] for s,p in eligible.items()}
stats=collections.Counter(); doclist=[]; docidx={}; items=[]; targetlist=[];targetidx={}
stances=['builds on','argues with','discusses']
for row in table('references'):
    slug=row['slug'];ref=row['refId']
    if slug not in eligible:continue
    stats['scoped']+=1
    post=eligible[slug]; target=targets[ref]; quote=row['sentence']
    hits=[(i+1,quote) for i,v in enumerate(paragraphs[slug]) if quote in v]
    if not hits:
        pat=re.compile(r'\s+'.join(map(re.escape,quote.split())))
        hits=[(i+1,v[m.start():m.end()]) for i,v in enumerate(paragraphs[slug]) for m in pat.finditer(v)]
    if len(hits)!=1:
        stats['unmatched' if not hits else 'ambiguous']+=1;continue
    para,exact=hits[0];assert exact in paragraphs[slug][para-1]
    if slug not in docidx:
        docidx[slug]=len(doclist); doclist.append([slug,post['title'],post['date'],post['source']])
    if ref not in targetidx:
        targetidx[ref]=len(targetlist);targetlist.append([ref,target['name'],target['kind']])
    items.append([targetidx[ref],docidx[slug],stances.index(row['stance']),para,exact])
stats['anchored']=len(items)
print('Input:',len(eligible),'eligible texts.',dict(stats))
for target in ['p-eric-gans','p-rene-girard','p-anna-wierzbicka','w-the-origin-of-language']:
    if target not in targetidx:continue
    subset=[r for r in items if r[0]==targetidx[target]]
    print(target,collections.Counter(stances[r[2]] for r in subset),collections.Counter((doclist[r[1]][2][-4:],stances[r[2]]) for r in subset).most_common(5))
data_json=json.dumps({'papers':doclist,'targets':targetlist,'records':items,'strict':len(eligible),'stats':stats},ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
tpl=Path(__file__).with_suffix('.template.html').read_text()
opts.output.write_text(tpl.replace('/*DATA*/',data_json))
