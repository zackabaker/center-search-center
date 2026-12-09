"""Run the impact planner through both CLI entry points on a tiny two-edition archive."""
import json
from pathlib import Path
from random import Random
import subprocess
import sys
from tempfile import TemporaryDirectory


def dump(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.suffix=='.jsonl':
        path.write_text(''.join(json.dumps(row)+'\n' for row in data))
    else:
        path.write_text(json.dumps(data))


def check(root):
    def invoke(*args):
        subprocess.run([sys.executable,str(Path(__file__).with_name('impact.py')),*map(str,args)],check=True)
    archive=root/'posts.json'
    graph=root/'map'
    workbench=root/'workbench'
    quote='The office requires singularized succession.'
    docs=[
      {'slug':'office','title':'Office','date':'May 2022','source':'gablog','content':quote},
      {'slug':'reply','title':'A reply','date':'Jul 2023','source':'gablog','content':'The office determines its successor.'},
      {'slug':'removed','title':'Aside','date':'Aug 2023','source':'gablog','content':'Another independent case.'}]
    dump(archive,docs)
    dump(graph/'texts.jsonl',[])
    dump(graph/'concepts.jsonl',[{'id':'succession','name':'singularized succession','spellings':['singular succession'],
                                'firstUse':{'slug':'office','date':'May 2022','sentence':quote}}])
    dump(graph/'mentions.jsonl',[{'conceptId':'succession','slug':'office','role':'defines','sentence':quote}])
    dump(graph/'text-links.jsonl',[{'from':'reply','to':'office','kind':'returns to','sentence':docs[1]['content']},
                                   {'from':'office','to':'removed','kind':'cites','sentence':quote}])
    dump(graph/'concept-links.jsonl',[])
    dump(graph/'references.jsonl',[])
    dump(graph/'merges.json',{})
    dump(graph/'struck.json',[])
    dump(workbench/'echoes/echoes.json',{'pairs':[{'id':'e01','left':{'slug':'office'},'right':{'slug':'reply'}}]})
    dump(workbench/'discovery/hypotheses.json',{'hypotheses':[{'id':'h01','witnesses':[{'slug':'office'}]}],'candidates':[]})
    dump(workbench/'readings/candidates.json',{'candidates':[{'id':'r01','parents':[{'id':'succession'}],'witnesses':[{'slug':'office'}]}]})
    dump(workbench/'readings/challenges.json',{'challenges':[{'hypothesisId':'h01','evidence':[{'slug':'office'}]}]})
    def snap(name):
        out=root/(name+'.json')
        invoke('snapshot','--inventory',archive,'--map-dir',graph,'--workbench',workbench,'--sources','gablog','--out',out)
        return out
    def diff(a,b):
        out=root/'plan.json'
        invoke('plan',a,b,'--new-bodies',archive,'--out',out)
        return json.loads(out.read_text())
    old=snap('before')
    # Input ordering and serialization differences alone cannot create membership changes.
    Random(2).shuffle(docs); dump(archive,docs)
    no_change=diff(old,snap('same'))
    assert not any(no_change[k] for k in ['direct','global','added','changed','removedFromInventory','possibleEarlierAttestations'])
    docs=[p for p in docs if p['slug']!='removed']
    next(p for p in docs if p['slug']=='office')['content']='This revised paragraph removes the cited wording.'
    docs.extend([{'slug':'backfill','title':'Older text','date':'Oct 2019','source':'gablog','content':'We propose singular succession.'},
                 {'slug':'distractor','title':'Unrelated text','date':'Aug 2012','source':'gablog','content':'This earlier note discusses cooking.'}])
    dump(archive,docs)
    edited=snap('edited')
    changed=diff(old,edited)
    fallback=root/'without-bodies.json'
    invoke('plan',old,edited,'--out',fallback)
    coarse=json.loads(fallback.read_text())['possibleEarlierAttestations']
    assert coarse['distractor']['basis']=='date-compatible; text unavailable'
    assert changed['sourceWork']['extractAndCheck']==['backfill','distractor','office']
    assert changed['sourceWork']['retireFromScopedProducts']==['removed']
    assert changed['removedFromInventory']==['removed'] and changed['changed']==[{'slug':'office','fields':['body']}]
    assert changed['possibleEarlierAttestations']=={'backfill':{'basis':'dated wording match','conceptIds':['succession']}}
    direct=changed['direct']
    for prefix in ['mention','echo','hypothesis','candidate-reading','challenge']:
        assert any(key.startswith(prefix+':') and 'edition-text:office' in reasons for key,reasons in direct.items()),prefix
    links=[k for k in direct if k.startswith('text-link:')]; assert len(links)==2
    assert any('"reply","office"' in k for k in links) and any('"office","removed"' in k for k in links)
    assert {'origin-audit','text-links','echo-index','discovery-and-readings','release'} <= changed['global'].keys()
    before_controls=snap('before-controls')
    dump(graph/'merges.json',{'old-alias':'succession'})
    dump(graph/'struck.json',[{'ref':['m','old-alias','office','defines'],'why':'Review conflict'}])
    controls=snap('after-controls')
    altered=diff(before_controls,controls)
    assert altered['changedMergeIds']==['old-alias'] and altered['changedStrikes']==[['m','old-alias','office','defines']]
    assert any('controlled-concept:succession' in rs for rs in altered['direct'].values())
    assert 'map-controls' in altered['global']
    restored=diff(controls,before_controls)
    assert restored['changedStrikes']==altered['changedStrikes'] and 'map-controls' in restored['global']
    return {'noopDirect':len(no_change['direct']),'noopGlobal':len(no_change['global']),
            'backfillConcepts':changed['possibleEarlierAttestations']['backfill']['conceptIds'],
            'incomingAndOutgoingLinks':len(links),'changedDirect':len(direct),'changedGlobal':sorted(changed['global']),
            'deletion':changed['removedFromInventory'],'mergeAndStrikeDirect':len(altered['direct']),'restoredStrikeRevalidated':True}


if __name__=='__main__':
    with TemporaryDirectory() as d:
        print(json.dumps(check(Path(d)),indent=2))
