"""Rebuild the standalone origin panel from an origin-audit snapshot and its matching post cache."""
import argparse
import calendar
import datetime
import gzip
import hashlib
import html
import json
import re
from pathlib import Path

CASES = {
    'originary-debt': ('A 2017 match falls inside “originary debt-free condition.” In April 2023 Katz describes an originary debt that can never be repaid, seven months before the mapped passage.',
                      'How does a debt that cannot be repaid differ from the debt-free starting point Katz attributes to Graeber? Compare the July 2017 and April 2023 passages.'),
    'singularized-succession': ('Katz calls singularized succession a model in April 2021. The map points to a spring 2023 paper that Katz wrote with Zack Baker.',
                      'How does a model for appropriating power in 2021 become a way to identify institutional responsibility in the coauthored paper?'),
    'political-correctness': ('The registered alias “PC” occurs in a list of household purchases. A June 2009 paragraph uses the full political term in a discussion of language.',
                      'What does Katz’s account of victimary claims in 2009 add to the 2012 formula about moral competition?'),
    'central-intelligence': ('In 2009 a “central intelligence” issues an imperative. By 2021 the passage concerns the coordination of interoperable practices. The reviewer left their continuity open.',
                      'Whose intelligence is imagined in each passage, and what work does an imperative do in coordinating people?'),
    'negative-ostensive': ('A November 2007 passage already places the negative ostensive between imperative and declarative. The 2018 map passage attributes the term to Gans.',
                      'How does Katz’s early description of the grammatical transition compare with the later account of the absent object?'),
    'the-passion': ('In 2006 “the passion” describes the intensity of a sparagmos. The 2018 passage concerns Girard’s reading of the Passion of Christ.',
                      'What would count as an earlier use of the Passion in Girard’s sense? Use the 2006 false match to specify an exclusion rule.'),
}
MONTHS = list(calendar.month_abbr)
STRIP = re.compile(r'Thanks for reading (?:Center Study Center|GA Newsletter)|reader-supported publication|^Subscribe$|^Share$')


def interval(value):
    m=re.fullmatch(r'(?:(\w+) )?(?:(\d{1,2}), )?(\d{4})',value)
    month,day,year=m.groups();year=int(year)
    month=month[:3] if month else ''
    if month in MONTHS[1:]:
        n=MONTHS.index(month)
        return [datetime.date(year,n,int(day or 1)).isoformat(),datetime.date(year,n,int(day or calendar.monthrange(year,n)[1])).isoformat()]
    # Mirror the audit's year-wide conservative bounds for season or year labels.
    return [f'{year}-01-01',f'{year}-12-31']


def build(audit, posts):
    post={p['slug']:p for p in posts}
    results=[]
    for cid,(finding,prompt) in CASES.items():
        c=next(r for r in audit['records'] if r['conceptId']==cid)
        rev=c['review']
        reviews={(r['slug'],r['paragraph'],r['matchedText']):r for r in [rev]+rev.get('additionalWitnesses',[])}
        first=c['mapFirstUse']; ref=post[first['slug']]
        assert hashlib.sha256(ref['content'].encode()).hexdigest()==c['mapEvidence']['bodyHash']
        pnum=c['mapEvidence']['paragraph']
        paragraph=[x for x in re.split(r'\n\n+',ref['content']) if x.strip() and not STRIP.search(x)][pnum-1]
        words=first['sentence'].split()
        m=re.search(r'\s+'.join(re.escape(w) for w in words),paragraph)
        assert m, (cid,ref['slug'])
        def passage(p,n,q,kind,detail):
            return dict(title=p['title'],date=p['date'],period=interval(p['date']),source=p['source'],n=n,quote=q,
                        url='https://center.study/post/'+p['slug']+'#p-'+str(n),kind=kind,detail=detail)
        rows={'word':None,'sense':None,'open':None,'map':passage(ref,pnum,m[0],'Map attestation','The passage recorded under first use in this archive-map edition.')}
        for hit in c['earlierEvidence']:
            p=post[hit['slug']]
            assert hashlib.sha256(p['content'].encode()).hexdigest()==hit['bodyHash']
            a,b=hit['excerptSpan'];q=p['content'][a:b];assert q==hit['excerpt'] and hit['matchedText'] in q
            r=reviews.get((p['slug'],hit['paragraph'],hit['matchedText']))
            if rows['word'] is None:
                why=(r['rationale'] if r else 'The audit matches this wording. Its meaning awaits review.')
                rows['word']=passage(p,hit['paragraph'],q,'Registered spelling' if hit['matchMode']=='registered-spelling' else 'Literal wording',why)
            if r and r['status']=='same-sense' and not rows['sense']:
                rows['sense']=passage(p,hit['paragraph'],q,'Reviewed same sense',r['rationale'])
            elif (not r or r['status']=='sense-undecided') and not rows['open']:
                why=r['rationale'] if r else 'This additional passage contains matching wording. Its relationship to the mapped sense has not been adjudicated.'
                rows['open']=passage(p,hit['paragraph'],q,'Review left open' if r else 'Awaiting sense review',why)
        results.append(dict(id=cid,name=c['name'],finding=finding,prompt=prompt,rows=rows))
    return results


def main():
    parse=argparse.ArgumentParser()
    parse.add_argument('--audit',required=True,type=Path);parse.add_argument('--cache',required=True,type=Path)
    parse.add_argument('--template',type=Path,default=Path(__file__).with_name('origins.html'))
    parse.add_argument('--out',type=Path,default=Path(__file__).with_name('origins.html'))
    args=parse.parse_args()
    audit=json.loads(gzip.decompress(args.audit.read_bytes())) if args.audit.suffix=='.gz' else json.loads(args.audit.read_text())
    posts=json.loads(args.cache.read_text());posts=posts if isinstance(posts,list) else posts['posts']
    data=json.dumps(build(audit,posts),ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    markup=args.template.read_text()
    start='<script id="archive-data" type="application/json">'
    before,rest=markup.split(start,1);_old,after=rest.split('</script>',1)
    args.out.write_text(before+start+data+'</script>'+after)
if __name__=='__main__':main()
