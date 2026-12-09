"""Build the offline Returning Passages panel. Use --help for inputs."""
import argparse
import hashlib
import json
import re
from pathlib import Path

WORD = re.compile(r"[^\W\d_]+(?:['’][^\W\d_]+)*")
STRIP = re.compile(r"Thanks for reading Center Study Center|Thanks for reading GA Newsletter|reader-supported publication|^Subscribe$|^Share$")
CASES = [
    ("echo-2da8fba0f1dac0eab8c8", False, "The Anyown", "Reworking", "A conclusion becomes a writing constraint",
     "Part I ends with an argument about money. Part II repeats that paragraph, then gives three instructions for translating it. The rewrite follows in §34.",
     "What does turning an account of fiat money into commands ask the reader to do?",
     (20, 33), ("The economic argument", "The rule for rewriting"), (None, 34)),
    ("echo-133cfac433dc7cc7eb1b", True, "High Point paper", "Reprinted passage", "A revision keeps its opening",
     "Katz invites readers to challenge the first conference draft. The revised post identifies changes elsewhere in the paper, including the ending. This opening survives.",
     "Which commitment does the unchanged opening let Katz preserve while revising his account of a computer writing novels?",
     (1, 1), ("First invitation to readers", "The revision note"), (-1, -1)),
    ("echo-79b94eec89b6df5036f3", True, "Lincoln’s address", "Shared quotation", "One quotation serves two arguments",
     "Both essays quote Lincoln’s Second Inaugural Address. Read Katz’s first sentence after each quotation to see how the same words support two different questions.",
     "How does the use of Lincoln change between the account of repayment in 2014 and the suggestion in 2015 that the civil war might continue?",
     (13, 5), ("The 2014 interpretation", "The 2015 interpretation"), (11, 3)),
    ("echo-7c6104e7f509d3b6df83", True, "The imperative gap", "Textual echo", "The same gap acquires a mechanism",
     "In 2018 the gap names what the issuer of a command could not foresee. In 2019 Katz explains what other commands can supply to the person carrying it out. Verbal recurrence alone leaves the path of influence open.",
     "Does the 2019 passage name a mechanism for the 2018 gap, or does it give a different account of what the gap contains?",
     (7, 7), ("The condition of obedience", "The enabling commands"), (None, None)),
]
def load(args):
    checks = json.loads(args.echoes.read_text())
    source = json.loads(args.posts.read_text())
    by = {p['slug']:p for p in (source if isinstance(source,list) else source['posts'])}
    pairs = {p['id']:p for p in checks['pairs']}
    all_cases = []
    for key,reverse,short,kind,title,comment,question,context_nums,roles,extra in CASES:
        raw = pairs[key]
        sides = []
        for ix,side in enumerate(('right','left') if reverse else ('left','right')):
            ref = raw[side]
            p = by[ref['slug']]
            body = p['content']
            assert hashlib.sha256(body.encode()).hexdigest() == ref['bodySha256']
            pars = [v for v in re.split(r'\n\n+',body) if v.strip() and not STRIP.search(v)]
            n = ref['paragraph']; para=pars[n-1]; a,b=ref['startInParagraph'],ref['endInParagraph']
            assert para[a:b] == ref['exact']
            words=[m.group().casefold().replace("’", "'") for m in WORD.finditer(ref['exact'])]
            assert len(words)==raw['words']
            anchor=lambda i:'https://center.study/post/'+p['slug']+'#p-'+str(i)
            context=context_nums[ix]; following=extra[ix]
            if following == -1: following=len(pars)
            sides.append(dict(title=p['title'],date=p['date'],slug=p['slug'],n=n,total=len(pars),url=anchor(n),
                              before=para[:a],exact=para[a:b],after=para[b:],words=words,
                              context=dict(n=context,text=pars[context-1],url=anchor(context),role=roles[ix]),
                              extra=dict(n=following,text=pars[following-1],url=anchor(following)) if following else None))
        assert sides[0]['words']==sides[1]['words']
        for s in sides: del s['words']
        all_cases.append(dict(id=key,name=short,kind=kind,title=title,note=comment,question=question,words=raw['words'],sides=sides))
    return dict(cases=all_cases,coverage=checks['coverage'])
if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--echoes',type=Path,required=True)
    ap.add_argument('--posts',type=Path,required=True)
    ap.add_argument('--template',type=Path,default=Path(__file__).with_name('echoes.template.html'))
    ap.add_argument('--output',type=Path,default=Path(__file__).with_name('echoes.html'))
    args=ap.parse_args(); data=json.dumps(load(args),ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    args.output.write_text(args.template.read_text().replace('__ECHO_DATA__',data))
