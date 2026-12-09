from pathlib import Path
import argparse, json, hashlib, re
parser=argparse.ArgumentParser(description='Verify the ten editorial evidence selections against their published bodies.')
parser.add_argument('--edition',type=Path,required=True)
parser.add_argument('--repo',type=Path,default=Path('.'))
parser.add_argument('--out',type=Path,required=True)
args=parser.parse_args()
D=args.out; D.mkdir(parents=True,exist_ok=True)
root=args.repo/'src/data/map'
docs=json.loads(args.edition.read_text())['added']
concepts={x['id']:x['name'] for x in map(json.loads, (root/'concepts.jsonl').read_text().splitlines())}
draft={'parahost':'Parahost','inaug':'Inaug','rehearsal':'Rehearsal','linguistic-programming':'Linguistic programming','languagemaxxing':'Languagemaxxing','metascene':'Metascene','data-tributarianism':'Data tributarianism'}
by={p['slug']:p for p in docs}
O={k:[] for k in ('texts','concepts','mentions','conceptLinks','textLinks','gaps','editionExceptions')}
for p in docs:
 c=p['content'];h=hashlib.sha256(c.encode()).hexdigest(); assert h==p['sha256']
 O['texts'].append(dict(slug=p['slug'],title=p['title'],date=p['date'],source=p['source'],layer='core',contentHash=h[:16],sha256=h,authorScope='Bouvard Substack publication',originalUrl=p['url']))
def anchor(slug,k,first,last=None):
 c=by[slug]['content']
 pars=[m for m in re.finditer(r'(?s)(?:^|(?<=\n\n))([^\n].*?)(?=\n\n|$)',c) if m[1].strip() and not any(re.search(p,m[1]) for p in [r'Thanks for reading Center Study Center',r'Thanks for reading GA Newsletter',r'reader-supported publication',r'^Subscribe$',r'^Share$'])]
 p=pars[k-1];s=p[1];i=s.index(first);j=s.index(last,i)+len(last) if last else i+len(first);a=p.start(1)+i;b=p.start(1)+j
 assert c[a:b]==s[i:j] and len(s[i:j].split())>=5
 return dict(slug=slug,sentence=c[a:b],paragraph=k,anchor=f'p-{k}',startCp=a,endCp=b,sourceSha256=by[slug]['sha256'])
def row(k,start,end,mentions=(),links=(),refs=()):
 ev=anchor(slug,k,start,end)
 for id,role in mentions: 
  assert id in concepts or id in draft,id
  O['mentions'].append(dict(conceptId=id,role=role,**ev))
 for a,b,kind,note in links:
  assert a in concepts or a in draft,a
  assert b in concepts or b in draft,b
  O['conceptLinks'].append(dict(a=a,b=b,kind=kind,how='stated',qualification=note,**ev))
 for target,kind,how in refs:O['textLinks'].append(dict({'from':slug,'to':target},kind=kind,how=how,**ev))
slug='tokenizing-succession'
row(1,'We can compress','occupancy of the center.',[('money','defines'),('options-on-succession','defines'),('scenic-design','applies')],[('money','options-on-succession','is the same as','A proposed definition of money within the essay’s model.')])
row(18,'We could, for now','a rightly predicted case outcome.',[('inaug','coins')])
slug='totally-datatized-tributarianism'
row(6,'But this formulation','uses we make of money.',[('money','works out'),('data','applies')],[('money','data','is a kind of','The claim includes both money and its uses.')])
row(11,'That data tributarianism','discussions of consumption.',[('data-tributarianism','works out'),('producerism','applies')],[('data-tributarianism','producerism','is a kind of','Specified as a producerist logic or grammar.')])
row(17,'The succession markets','the tributarian order.',[('prediction-market','applies'),('currency','works out')],refs=[('tokenizing-succession','cites','explicit')])
slug='rehearsal-and-metascene'
row(1,'My critique was very specific','post-literacy and post-Axial Age.',[('internal-scene-of-representation','works out')])
row(2,'what is happening on the internal scene','rehearsal for entering those other scenes.',[('rehearsal','works out')],[('internal-scene-of-representation','rehearsal','is used with','The activity on the internal scene is rehearsal insofar as it is separable from other scenes.')])
row(14,'You get someone thinking','rehearsal and scriptwriting process.',[('rehearsal','applies')])
slug='the-expectant-scene-and-the-parahost'
row(1,'I’ve used the term','within “planetary scale computation”',[('expectant-scene','revises'),('stack-of-scenes','revises')],[('expectant-scene','stack-of-scenes','replaces','Katz explicitly proposes compression and replacement while acknowledging earlier uses of expectant scene.')])
row(6,'“Centered Ordinality” is a concept','than a name for it.',[('centered-ordinality','revises')])
row(18,'I have arrived at “para-host,”','expedite the process?).',[('parahost','coins')])
slug='ritual-juridical-disciplinary'
row(6,'the juridical is the mark','having those judgments respected.',[('the-juridical','works out'),('big-man-revolution','applies')],[('the-juridical','big-man-revolution','is used with','Judging disputes marks the Big Man’s emergence and continuing authority.')])
row(9,'The disciplinary is undecidably','its scenic possibility.',[('disciplinarity','works out'),('ritual','works out')],[('disciplinarity','ritual','is used with','The account leaves the dependency explicitly undecidable.')])
row(10,'This is what makes','retrieval of the originary scene',[('originary-scene','applies')])
slug='language-apocalypse'
row(5,'My response to this','operating supersovereignly over them.',[('idiom','works out'),('anthropomorphics','works out')],[('anthropomorphics','idiom','is used with','Anthropomorphics is characterized by entering and steering other idioms.')])
row(18,'In theo-political terms','restrainer or Katechon.',[('katechon','applies'),('idiom','defines')],[('idiom','katechon','is the same as','Identity is explicitly restricted to theo-political terms.')])
slug='play-at-the-end-of-currency'
row(10,'I’ll address these problems','options on succession.',[('options-on-succession','works out'),('currency','works out')],refs=[('totally-datatized-tributarianism','returns to','explicit'),('tokenizing-succession','returns to','explicit')])
row(15,'Play and not games','precedes formalized games.',[('play','defines'),('mimesis','applies')],[('play','mimesis','is used with','Play involves mutable roles and precedes formalized games in this account.')])
row(18,'The debt to the center is meant','the originary form of ritual.',[('originary-debt','works out'),('sacrifice','defines')],[('sacrifice','ritual','is a kind of','Specifically the originary form of ritual.')])
slug='overlap-inscripture-discrete-ization'
row(1,'I’ve worked with the concept','for a while now.',[('overlapping','works out')])
row(10,'I’ve begun working','relative to what does not get inscribed.',[('inscripture','defines'),('inscription','works out')])
row(13,'A ritual is an inscription','the disciplinary space.',[('ritual','defines'),('disciplinary-space','defines')],[('ritual','inscription','is a kind of','A ritual is described as an inscription.'),('disciplinary-space','inscription','is a kind of','The disciplinary space is also an inscription.')])
slug='the-deferral-of-violence-ism'
row(1,'That deferral is productive','as thoroughly as it might.',[('deferral','works out'),('originary-hypothesis','works out')],[('deferral','originary-hypothesis','is used with','The productivity of deferral is constitutive of the hypothesis.')])
row(2,'Deferral is a response','converting grasping into gesture.',[('mimesis','applies')])
row(12,'The Katechon is an icon','(the “Restrainer”)',[('katechon','defines')],[('katechon','deferral','is used with','Katz calls the Katechon an icon of deferral.')])
row(13,'Justice is a very ancient','fundamental mode of deferral',[('justice','defines')],[('justice','deferral','is a kind of','Specifically a mode of deferral.')])
slug='linguistic-programming'
row(1,'One of my rules','extract, process and deploy them.',[('languagemaxxing','works out')])
row(3,'Work on an idiom','idioms across scenes.',[('idiom','works out'),('linguistic-programming','works out')],[('idiom','programming','is used with','The identity is asserted of working on an idiom, not of every idiom itself.')])
row(4,'Deferral is intrinsically','therefore programmatic.',[('deferral','works out'),('performativity','applies')],[('deferral','performativity','is used with','Prediction and performativity make deferral programmatic.')])
for id,n in draft.items():
 if any(m['conceptId']==id for m in O['mentions']): O['concepts'].append(dict(id=id,name=n,spellings=['para-host'] if id=='parahost' else [],kind='concept',seed=False,proposed=True))
O['review']='Source-checked close-reading proposals from one reader. Human editorial adjudication is pending. Sentence may contain a bounded clause; exact coordinates are half-open Unicode code points in the archived body.'

(D/'overlay.json').write_text(json.dumps(O,ensure_ascii=False,indent=1))
print({k:len(v) for k,v in O.items() if isinstance(v,list)})
