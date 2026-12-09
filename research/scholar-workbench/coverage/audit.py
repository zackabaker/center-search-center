from pathlib import Path
import argparse, collections, html, re, json
from functools import lru_cache
parser=argparse.ArgumentParser(description="Audit titled concept omissions and archive editions")
parser.add_argument("--repo",type=Path,default=Path("."))
parser.add_argument("--out",type=Path,required=True)
args=parser.parse_args()
out=args.out; out.mkdir(parents=True,exist_ok=True);root=args.repo;dat=root/'src/data/map'
def read(f): return [json.loads(l) for l in (dat/(f+'.jsonl')).read_text().splitlines()]
texts=read('texts'); concepts=read('concepts'); mentions=read('mentions'); pairs=read('concept-links')
src={p['slug']:p for p in json.loads((root/'src/data/posts-cache.json').read_text())}
index={(p['slug'],p['conceptId']) for p in mentions}
struck={(d['ref'][2],d['ref'][1]):d['why'] for d in json.loads((dat/'struck.json').read_text()) if d['ref'][0]=='m'}
raw=(root/'src/data/ga_context.txt').read_text().split('<generative_anthropology_blog>',1)[1].split('</generative_anthropology_blog>',1)[0]
authors=collections.defaultdict(set)
for e in re.split(r'(?m)^Title: ',raw)[1:]:
 handle=re.search(r'(?m)^Author: ([^\n]+)$',e.partition('Article: ')[0]); authors[html.unescape(e.splitlines()[0].strip())].add(handle[1].strip() if handle else '')
def paras(body):
 result=[];offset=0
 for s in re.split(r'\n\n+',body):
  i=body.find(s,offset);offset=i+len(s)
  if s.strip() and not re.search('Thanks for reading (?:Center Study Center|GA Newsletter)|reader-supported publication|^Subscribe$|^Share$',s):result.append((i,s))
 return result
# Scientific title-word audit uses only spelled concept names (and declared spelling aliases).
# Split on hyphens only for title matching. Require the same actual spelling in the body.
@lru_cache(maxsize=None)
def pattern(name):
 tokens=re.findall(r'[^\W_]+',name.casefold(),re.U)
 if len(tokens)==1 and len(tokens[0])<4: return
 if not tokens: return
 return re.compile(r'(?<!\w)'+r'[\W_]+'.join(map(re.escape,tokens))+r'(?!\w)',re.I)
candidates=[];pair_states=collections.Counter(); editions=[]
for t in texts:
 p=src[t['slug']];s=p['slug'];byline=p.get('author');strong=''
 if p['source']=='gablog':
  v=authors.get(p['title']); assert v and len(v)==1,(s,v)
  if v!={'adam'}:strong='non-adam-gablog';byline=next(iter(v))
 elif p['source']=='book':
  strong='whole-work' if s=='anthropomorphics-book' else 'chapter';byline='Adam Katz'
 elif s in ['the-origin-of-language','there-is-no-economy-pdf','why-generative-anthropology']:
  strong={'the-origin-of-language':'work-with-distinct-editor-introduction','there-is-no-economy-pdf':'jointly-authored','why-generative-anthropology':'guest-author'}[s]
 if strong:
  editions.append(dict(slug=s,title=p['title'],classification=strong,byline=byline,source=p['source']))
 if p['source'] not in ('substack','gablog') or strong:continue
 ps=paras(p['content'])
 for c in concepts:
  if c['kind'] in ['work','person'] or (s,c['id']) in index: continue
  for label in [c['name'],*c.get('spellings',[])]:
   pat=pattern(label)
   if not pat or not pat.search(p['title']):continue
   evidence=[]
   for para,(off,body) in enumerate(ps,1):
    m=pat.search(body)
    if not m:continue
    start=off+m.start();end=off+m.end();assert p['content'][start:end]==m[0]
    evidence.append(dict(paragraph=para,anchor=f'p-{para}',startCp=start,endCp=end,literal=m[0],context=body[max(0,m.start()-80):m.end()+110]))
   if not evidence:continue
   reason=struck.get((s,c['id']))
   k='prior-strike' if reason else 'candidate'
   candidates.append(dict(slug=s,title=p['title'],date=p['date'],source=p['source'],conceptId=c['id'],name=c['name'],alias=label,matchesInParagraphs=len(evidence),firstOccurrence=evidence[0],status=k,previousStrike=reason));pair_states[k]+=1;break
candidates.sort(key=lambda x:(x['status']!='candidate',not x['alias'].lower()==x['title'].lower(),-len(x['alias'].split()),-x['matchesInParagraphs'],x['slug']))
# Verify overlap between full book and each chapter, independent of segmentation.
full=src['anthropomorphics-book']['content']
tok=lambda txt: re.findall(r'\w+',txt.casefold())
ft=tok(full); fw={tuple(ft[i:i+10]) for i in range(len(ft)-9)}
for r in editions:
 if r['classification']=='chapter':
  t=tok(src[r['slug']]['content']); ws={tuple(t[i:i+10]) for i in range(len(t)-9)}
  r['distinctChapter10grams']=len(ws);r['alsoInWholeBook']=len(ws&fw);r['sharedFraction']=round(len(ws&fw)/len(ws),5)
 if r['slug']=='the-origin-of-language':r['scopeNote']='The original book is credited to Eric Gans; the edition includes a separately credited introduction by Adam Katz. Attribute passages by section.'
 if r['slug']=='why-generative-anthropology':r['byline']='Peter Goldman, guest columnist';r['scopeNote']='The archived body explicitly identifies this as Peter’s introduction, transmitted in an Eric Gans Chronicle.'
 if r['slug']=='there-is-no-economy-pdf':r['scopeNote']='Retain both credited coauthors; joint authorship cannot assign individual sentences.'
stats={"hardCriteria":"The candidate's exact catalogued name or declared spelling, case and separator insensitive, occurs as a whole phrase in both title and body of a strict-scope GABlog/Substack text, with no mapped mention for this concept and slug. Prior struck rows are separate. A lexical match alone does not establish an interpretive role.","gaps":candidates,"counts":pair_states}
(out/'title-gaps.json').write_text(json.dumps(stats,ensure_ascii=False,indent=1));(out/'edition-exceptions.json').write_text(json.dumps(editions,ensure_ascii=False,indent=1))
print('gaps',pair_states,'slugs',len({g['slug'] for g in candidates}));print('examples',[(g['name'],g['title']) for g in candidates[:25]])
print('editions',collections.Counter(x['classification'] for x in editions));print('byline',collections.Counter(x['byline'] for x in editions if x['classification']=='non-adam-gablog'));print('shared',[(r['slug'],r['sharedFraction']) for r in editions if r['classification']=='chapter'])
