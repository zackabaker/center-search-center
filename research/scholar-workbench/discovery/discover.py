#!/usr/bin/env python3
"""Mine dated combinations of the archive map's retained relations. Stdlib only.

Run after the Center Study posts cache and archive map are generated:
  python3 discover.py --repo /path/to/center-search-center --output hypotheses.json
Only records whose source body matches the map snapshot and whose quote is
found in that body may supply a witness. An editor supplies the interpretive
questions in CARDS. Reruns fail if a cited edge or its open-path status changes.
"""
import argparse
import hashlib
import html
import itertools
import json
import re
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path
from urllib.parse import quote

CARDS = [
    dict(id="money-media-technology", type="open_path",
         title="When does money act as a medium, and when as a technology?",
         question="Does the ledger shorten an exchange that money, as a circulating sign, can keep open?",
         hypothesis="A financial instrument might have two functions in Katz’s later vocabulary. Recording discharges a particular obligation, while circulating the record lets new parties interpret and extend it.",
         alternative="Katz may be changing his definition of media. In 2020 the distinction looks untenable to him; in 2026 he gives media and technology opposite temporal aims. A ledger’s continuing use does not establish two functions in a single transaction.",
         test="Compare a payment that closes an account with the same record used to extend new credit. Identify which imperative ends, who can reopen it and whether the two functions belong to the same object.",
         conceptIds=["money","media","technology"],
         evidence=[("earlier","money-and-capital-as-media-and-power","money","is a kind of","media"),
                   ("later","scenic-design-practices","media","is the same as","technology"),
                   ("check","media-technology-and-originary-grammar","technology","is opposed to","media"),
                   ("check","perfecting-the-imperative-and-imperative-exchange-originary-fintech","money","is used with","perfecting-the-imperative")]),
    dict(id="debt-deferral-predicate", type="predicate_change",
         title="Does deferral produce debt, or can a debt itself defer?",
         question="What changes between the May 2025 account of the origin of debt and the October description of credit and debt as modes of deferral?",
         hypothesis="The direction of explanation may turn back on itself. An initial act of restraint makes an obligation possible; recognizing the obligation can then become a practice of further restraint.",
         alternative="The May and October passages may operate at different levels. A genealogy of debt and a classification of credit instruments can both hold, even if Katz never proposes a feedback loop.",
         test="Read the May and October passages beside the July discussion of measurement. Look for a named act of repayment, forgiveness or enforcement that produces a second identifiable deferral.",
         conceptIds=["debt-and-credit","deferral"],
         evidence=[("earlier","tokenizing-deferrality","debt-and-credit","follows from","deferral"),
                   ("later","ve-ortexicality-post-axial-age-morality","debt-and-credit","is a kind of","deferral"),
                   ("check","measuring-deferral","debt-and-credit","is used with","deferral"),
                   ("check","deferral-debt-and-the-idiom","debt-and-credit","follows from","deferral")]),
    dict(id="differend-measurement", type="open_path",
         title="Can idioms measure what cannot be judged on a common scale?",
         question="When a differend gives rise to a new idiom, what could count as a good fit without erasing one party’s injury?",
         hypothesis="A new idiom could supply a local measure of fit even if the two prior idioms share no standard of judgment. This reading makes the invention of a measure a possible response to an injustice.",
         alternative="The 2022 passage explicitly draws on Lyotard. The language of fit in 2023 may concern the internal grammar of an idiom, while the 2026 essay preserves the incommensurability of the disputants.",
         test="Follow one dispute across the essays. Identify whose injury the new idiom can articulate and whether either party accepts its measure. A failure to articulate one side would weigh against the reading.",
         conceptIds=["differend","idiom","measurement"],
         evidence=[("earlier","idiomatic-intelligence-as-register","idiom","follows from","differend"),
                   ("later","fit-to-measure","idiom","is a kind of","measurement"),
                   ("check","idiom-and-the-differend","differend","is used with","idiom"),
                   ("check","flipping-the-conference","differend","is used with","idiom")]),
    dict(id="credit-succession-direction", type="predicate_change",
         title="Does orderly succession underwrite credit, or does credit underwrite succession?",
         question="Are these reciprocal mechanisms, or two readings of the same expectation that obligations will survive a change of ruler?",
         hypothesis="Katz may distinguish an institutional guarantee from a political effect. Expected succession makes credit believable; functioning credit may then help a successor secure cooperation.",
         alternative="A common expectation of continuity could explain both observations. The 2026 passage also names juridical enforcement, so succession alone may explain neither the enforceability nor the value of a claim.",
         test="Compare a disputed succession with intact credit and an orderly transfer during a credit interruption. Identify whose promise survives and which office or court can make it good.",
         conceptIds=["debt-and-credit","succession"],
         evidence=[("earlier","on-credit-and-the-idiom","debt-and-credit","follows from","succession"),
                   ("later","credit-and-succession","succession","is used with","debt-and-credit"),
                   ("check","perfecting-the-imperative-and-imperative-exchange-originary-fintech","debt-and-credit","is used with","succession"),
                   ("check","originary-debt-credit-succession","debt-and-credit","is used with","succession")]),
]

# Literal-match control for the same focal pairs. Printed with all aliases in the output.
TERMS = {"money":["money"],"technology":["technology","technologies"],"differend":["differend","differends"],
         "measurement":["measurement","measurements"],"debt-and-credit":["debt","debts","credit"],
         "deferral":["deferral","deferrals","deferrality"],"succession":["succession","successions"]}
WORD = re.compile(r"[^\W\d_]+(?:['’][^\W\d_]+)*")
URL = re.compile(r"https?://[^\s)\]>]+",re.I)
STRIP = re.compile(r"Thanks for reading (?:Center Study Center|GA Newsletter)|reader-supported publication|^(?:Subscribe|Share)$")
def flat(s): return " ".join(s.split())
def sha(s): return hashlib.sha256(s.encode()).hexdigest()
def pair(a,b): return tuple(sorted((a,b)))
def ymd(s):
    for fmt in ("%b %d, %Y","%B %d, %Y","%b %Y","%B %Y","%Y"):
        try: return datetime.strptime(s,fmt).date().isoformat()
        except ValueError: pass
    return None

def build(repo):
    root = repo/"src/data"
    mdir = root/"map"
    def rows(name): return [json.loads(line) for line in (mdir/(name+".jsonl")).read_text().splitlines() if line.strip()]
    cx = {r["id"]:r["name"] for r in rows("concepts")}
    text_rows = rows("texts")
    posts = {r["slug"]:r for r in json.loads((root/"posts-cache.json").read_bytes())}
    raw = (root/"ga_context.txt").read_text().split("<generative_anthropology_blog>")[1].split("</generative_anthropology_blog>")[0]
    bylines = defaultdict(set)
    for entry in re.split("(?m)^Title: ", raw)[1:]:
        author = re.search(r"(?m)^Author: ([^\n]+)$", entry.partition("Article: ")[0])
        bylines[html.unescape(entry.splitlines()[0].strip())].add(author[1].strip() if author else None)
    docs = {}
    groups = {}
    # Conservatively count same-title works as one, even if edited across venues;
    # also collapse exact normalized body duplicates across differently titled records.
    parent = {}
    def find(x):
        while parent[x]!=x: x=parent[x]
        return x
    for t in text_rows:
        if t["source"] not in {"gablog","substack"}: continue
        if t["source"]=="gablog" and bylines[t["title"]]!={"adam"}: continue
        p = posts.get(t["slug"])
        if not p or sha(p["content"])[:16]!=t["contentHash"]:
            raise ValueError("Regenerate posts-cache for this map version: "+t["slug"])
        if p.get("author") and p["author"] not in {"Adam Katz","Dennis Bouvard"}: continue
        day = ymd(t["date"])
        if not day: continue
        slug = t["slug"]
        parent[slug] = slug
        for key in ("title:"+flat(t["title"]).casefold(),"body:"+sha(flat(p["content"]).casefold())):
            other = groups.setdefault(key, slug)
            parent[find(other)] = find(slug)
        docs[slug] = dict(t,day=day,body=flat(p["content"]),
                          paras=[flat(z) for z in re.split(r"\n\n+",p["content"]) if z.strip() and not STRIP.search(z)])
    for slug,d in docs.items(): d["workId"] = find(slug)
    whole = rows("concept-links")
    all_pairs = Counter(pair(r["a"],r["b"]) for r in whole)
    seen, bypair, lookup = set(),defaultdict(list),{}
    for r in whole:
        d = docs.get(r["slug"])
        if not d or r["how"]!="stated" or r["a"]==r["b"]: continue
        q = flat(r["sentence"])
        if not q or q not in d["body"]: continue
        edge_key = (r["slug"],r["a"],r["kind"],r["b"])
        record = dict(r, workId=d["workId"], day=d["day"], witnessId=sha(q.casefold())[:16])
        lookup.setdefault(edge_key, record)
        key = (d["workId"], r["a"], r["kind"],r["b"],record["witnessId"])
        if key in seen: continue
        seen.add(key)
        bypair[pair(r["a"],r["b"])].append(record)
    adjacent = defaultdict(set)
    for a,b in bypair: adjacent[a].add(b); adjacent[b].add(a)
    def independent(x,y):
        return x["workId"]!=y["workId"] and x["witnessId"]!=y["witnessId"] and x["day"]!=y["day"] and x["kind"]!=y["kind"]
    shifts = {ab for ab,ev in bypair.items() if any(independent(x,y) for x,y in itertools.combinations(ev,2))}
    wedges = set()
    for via,neighbors in adjacent.items():
        for a,b in itertools.combinations(sorted(neighbors),2):
            if (a,b) in all_pairs: continue
            if any(independent(x,y) for x in bypair[pair(a,via)] for y in bypair[pair(via,b)]):
                wedges.add((a,via,b))
    # Baseline uses the same dated, byline-filtered texts. Distinguish document-
    # level co-mention from a narrower fixed 100-word co-mention.
    word_stats = {ab:[set(),set()] for ab in [pair(c["conceptIds"][0],c["conceptIds"][-1]) for c in CARDS]}
    aliases = {w:cid for cid,terms in TERMS.items() for w in terms}
    for slug,d in docs.items():
        words = [re.sub(r"['’]s$","",w.casefold()) for w in WORD.findall(URL.sub(" ",d["body"]))]
        blocks = [{aliases[w] for w in words[i:i+100] if w in aliases} for i in range(0,len(words),100)]
        present = set().union(*blocks)
        for ab,(post_hits,window_hits) in word_stats.items():
            if set(ab)<=present: post_hits.add(slug)
            if any(set(ab)<=block for block in blocks): window_hits.add(slug)
    def cite(r,role):
        d=docs[r["slug"]]; q=flat(r["sentence"])
        idx=next((i+1 for i,p in enumerate(d["paras"]) if q in p), None)
        href="https://center.study/post/"+quote(r["slug"],safe="")+"?q="+quote(" ".join(q.split()[:8]),safe="")
        if idx: href+="#p-"+str(idx)
        return {"role":role,"a":r["a"],"b":r["b"],"kind":r["kind"],"quote":q,"href":href,
                "slug":r["slug"],"title":d["title"],"date":d["date"],"source":d["source"],"workId":d["workId"],
                "paragraph":idx,"witnessId":r["witnessId"]}
    cards=[]
    for spec in CARDS:
        card={k:v for k,v in spec.items() if k!="evidence"}
        ids=card["conceptIds"]; a,b=pair(ids[0],ids[-1]); cited=[]
        for role,slug,x,k,y in spec["evidence"]: cited.append((role,lookup[(slug,x,k,y)]))
        first,second=cited[0][1],cited[1][1]
        if not independent(first,second) or first["day"]>=second["day"]:
            raise ValueError("Main witnesses must have distinct works, passages, dates and predicates, ordered by date")
        if len({r["workId"] for _,r in cited})!=len(cited) or len({r["witnessId"] for _,r in cited})!=len(cited):
            raise ValueError("Case repeats a work or quoted witness")
        if card["type"]=="open_path":
            if (a,ids[1],b) not in wedges: raise ValueError("Missing path or newly indexed endpoint edge: "+card["id"])
        elif (a,b) not in shifts: raise ValueError("No predicate change: "+card["id"])
        lexical_docs,window_docs=word_stats[a,b]
        card["status"]="Inferred research hypothesis"
        card["witnesses"]=[cite(r,role) for role,r in cited]
        card["coverage"]={"works":len(cited),"years":sorted({int(r["day"][:4]) for _,r in cited}),
                          "directEdges":all_pairs[a,b],"directWorksInScope":len({r["workId"] for r in bypair.get((a,b),[])})}
        card["baselineData"]={"endpointIds":[a,b],"aliases":{a:TERMS[a],b:TERMS[b]},"documents":len(docs),
                              "bothInPost":len(lexical_docs),"bothWithin100Words":len(window_docs)}
        card["baseline"]=(f"Of {len(docs)} posts, {len(lexical_docs)} contain both endpoint word families and "
                          f"{len(window_docs)} place them in the same 100-word block. "
                          f"The retained map records {all_pairs[a,b]} direct endpoint relation{'s' if all_pairs[a,b]!=1 else ''} across all venues.")
        cards.append(card)
    # Surface fresh, uncatalogued candidates as the map grows. Each leg must be
    # backed by at least two works. Repeated sentences and works on opposite
    # legs cannot satisfy replication. Diversify the shortlist by middle node.
    eligible = []
    for left,via,right in sorted(wedges):
        legs = [bypair[pair(left,via)], bypair[pair(right,via)]]
        work_counts = [len({r["workId"] for r in leg}) for leg in legs]
        if min(work_counts)<2: continue
        candidates = []
        for x in legs[0]:
            for y in legs[1]:
                if not independent(x,y): continue
                # Require an additional distinct work/quote for each leg,
                # disjoint from the main witnesses and from one another.
                primary_works={x["workId"],y["workId"]}
                primary_quotes={x["witnessId"],y["witnessId"]}
                others=[[r for r in leg if r["workId"] not in primary_works and r["witnessId"] not in primary_quotes]
                        for leg in legs]
                backup=next(((l,r) for l in others[0] for r in others[1]
                             if l["workId"]!=r["workId"] and l["witnessId"]!=r["witnessId"]),None)
                if backup is None: continue
                semantic=sum(r["kind"]!="is used with" for r in (x,y))
                year_gap=abs(int(x["day"][:4])-int(y["day"][:4]))
                candidates.append((semantic,year_gap,x,y,*backup))
        if not candidates: continue
        semantic,gap,x,y,backup_x,backup_y=min(candidates,key=lambda v:(-v[0],-v[1],v[2]["slug"],v[3]["slug"]))
        # Rank first by weakest leg's document support; favor specific
        # predicates, low-degree mediators and then passages separated in time.
        rank=(-min(work_counts),-semantic,len(adjacent[via]),-gap,left,via,right)
        eligible.append((rank,work_counts,x,y,backup_x,backup_y))
    queue=[]; used_via=set()
    for rank,support,x,y,bx,by in sorted(eligible,key=lambda v:v[0]):
        left,via,right=rank[-3:]
        if via in used_via: continue
        used_via.add(via)
        queue.append({"id":"path-"+sha("|".join([left,via,right]))[:12],
                      "status":"Unreviewed machine-suggested path",
                      "conceptIds":[left,via,right],"labels":[cx[n] for n in (left,via,right)],
                      "directEdges":0,"legWorks":support,
                      "witnesses":[cite(x,"left"),cite(y,"right"),cite(bx,"left-replication"),cite(by,"right-replication")]})
        if len(queue)==8: break
    return {"schemaVersion":1,"scope":"Katz-attributed GABlog posts (raw handle adam) and Bouvard Substack posts in the map snapshot with matching canonical bodies. Publication attribution applies to host posts, including embedded quotations.",
            "method":"Enumerate all length-two concept paths and same-pair predicate changes in the retained, source-verified map. Open paths require no direct endpoint pair anywhere in the retained map. Compare different works, dates, quoted spans and predicates. Editors choose cases and supply readings, alternatives and tests; these are research proposals. Word counts exclude titles and URLs and use fixed nonoverlapping 100-word blocks. A missing edge describes this extraction only.",
            "summary":{"sourcePosts":len(docs),"sourceWorks":len({d["workId"] for d in docs.values()}),
                       "eligibleRelationWitnesses":len(seen),"eligiblePairs":len(bypair),
                       "openPaths":len(wedges),"changedPredicatePairs":len(shifts),"selectedCases":len(cards),
                       "openPathsWithReplicatedLegs":len(eligible),
                       "bySource":dict(Counter(d["source"] for d in docs.values())),
                       "latestDatedWork":max(d["day"] for d in docs.values()),
                       "retainedLinkFileSHA256":hashlib.sha256((mdir/"concept-links.jsonl").read_bytes()).hexdigest()},
            "conceptNames":{cid:cx[cid] for c in cards for cid in c["conceptIds"]},
            "candidateMethod":"Unreviewed open paths require four distinct works and four distinct quotations across two supported legs, and no directly annotated endpoint pair in any map venue. Rank by the weaker leg’s work count, number of non-associative main predicates, lower middle-node degree, and larger year gap. Keep one result per middle concept. Direction is given on each individual witness, not inferred across the path.",
            "candidates":queue,"hypotheses":cards}

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo",type=Path,required=True)
    parser.add_argument("--output",type=Path,required=True)
    args=parser.parse_args()
    data=build(args.repo)
    args.output.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":"))+"\n")
    print(json.dumps(data["summary"],indent=2))
    for c in data["hypotheses"]: print(c["id"],c["baseline"])
