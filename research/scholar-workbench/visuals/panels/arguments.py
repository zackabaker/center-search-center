"""Render the three evidence maps. Inputs are frozen evidence bundles and canonical bodies.
Use --work for the directory containing readings + discovery; --challenges may
point at a separately staged readings/challenges.json. No network is required.
"""
import argparse,json,re,hashlib
from pathlib import Path

# Path boxes are editorial readings; quoted wording only appears in the witness inspector.
CASES=[
{"name":"Succession","question":"Is prolonging a command the same as choosing a successor?",
 "premise":["su:identity","One process, two names","Katz connects future obedience to succession, then explains what the technological formulation lets him do."],
 "result":"The July example gives prolongation an observable test: someone can authenticate an event record. That alone leaves the identity of a successor open. June’s locally explicit equivalence still needs a further premise to travel to every institutional setting.",
 "readings":[
   {"title":"One process of transmission","claim":"A command endures through those who inherit and carry it forward. Political and technical succession could be two instances of that process.",
    "for":["su:unanticipated","Future practitioners inherit","Katz explicitly brings perfecting the imperative and succession together even where the practitioners cannot know their successors."],
    "limit":["su:test","A record can endure","Katz calls authentication prolongation. The paragraph specifies a technical success and leaves succession to another part of the essay."],
    "test":"Find the new holder of authority in the authenticated-event example. Identify the clause that makes the transfer necessary to the record’s survival."},
   {"title":"Convergence under conditions","claim":"The political and technical descriptions converge when a trace of authority can guide later action. Each description can retain a separate test of success.",
    "for":["cv:verifiable:1","A disputed handover leaves a trail","A claimant can use a juridical trail to justify a contested break. This case connects preserved information with a claim about authority."],
    "limit":["su:identity","The June essay equates them","An account of two processes must explain the strength of Katz’s own wording and the semicolon that gives his reason for changing idioms."],
    "test":"Compare a succession with an unusable documentary trail and a durable archive under the same officeholder. State exactly what succeeds in each case."}]},
{"name":"The differend","question":"Can a new idiom measure an injustice between incompatible idioms?",
 "premise":["dv:idiom-and-the-differend","A judgment can preserve both idioms","Katz imagines the parties’ incompatible ways of speaking becoming accessible as a still-unused precedent."],
 "result":"The land-deed example establishes a procedural opening: a court could hear oral traditions as evidence. It provides no instance of the disputants subsequently accepting the same measure of justice.",
 "readings":[
   {"title":"A new common measure","claim":"A new idiom might let disputants judge a case by a standard neither previously possessed.",
    "for":["map:fit-to-measure","An idiom can measure fit","Katz treats an idiom as a measure and considers whether fit might work across different spaces. The proposal remains conditional."],
    "limit":["ch:differend:0","The court excludes a claim","A community’s account of belonging to land can be intelligible to its members while remaining inadmissible to the court."],
    "test":"Identify the judgment, both parties and a criterion they each recognize. Giving evidence a hearing establishes just one step."},
   {"title":"An objection survives","claim":"Recording the losing idiom may let a later reader reopen the issue while leaving the parties’ standards of judgment different.",
    "for":["ch:differend:1","Oral testimony can gain standing","Katz proposes giving oral traditions and exchange practices credibility. A change in admissibility has a concrete institutional meaning."],
    "limit":["dv:false-positive","A settlement can also set a precedent","An amount can dispose of a claim and guide future cases. A record of an outcome cannot by itself show that the rejected idiom survived."],
    "test":"Locate the unresolved claim in a judgment and track a later reader or court using its actual wording. Distinguish that act from merely citing the award."}]},
{"name":"Money & ledger","question":"What does a ledger settle when a record of three cows begins to circulate?",
 "premise":["ch:money:0","One inscription enters another exchange","Katz describes an entry copied to an envelope that can promise a subsequent delivery to someone else."],
 "result":"The same record can issue a promise to a second counterparty. The paragraph never says that entering the first delivery discharges the original debtor. An interpretation of settlement needs evidence for that additional step.",
 "readings":[
   {"title":"A transfer closes, a record travels","claim":"Recording a delivery might close one obligation and leave a sign that can circulate independently.",
    "for":["ch:money:2","A diversion is registered","Katz distinguishes diverting resources from registering the diversion. Registration could make a completed transfer inspectable, though this passage does not specify discharge."],
    "limit":["ch:money:1","Writing creates a debt","The next paragraph assigns the inscription a prospective obligation. A dated entry establishes neither delivery nor cancellation by itself."],
    "test":"Find the words that extinguish a specific debtor’s obligation. Compare when the entry was made with when delivery, forgiveness or payment occurred."},
   {"title":"The entry extends a claim","claim":"An inscription lets a claim pass between counterparties. Its capacity to promise a future delivery accounts for the example without presuming a settlement.",
    "for":["ch:money:1","The written token comes due","Katz explicitly links writing to a future debt. The proposed mechanism predicts a further party who can demand performance."],
    "limit":["map:media-technology-and-originary-grammar","Some exchanges are shortened","Katz elsewhere gives technology the aim of shortening an imperative exchange. A reading purely in terms of extension must explain which part becomes shorter."],
    "test":"Track the token after its second holder receives it. Identify the promised performance, who may demand it, and whether an earlier creditor retains a claim."}]}
]

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--work",type=Path,required=True)
    ap.add_argument("--posts",type=Path,required=True)
    ap.add_argument("--delta",type=Path,required=True)
    ap.add_argument("--challenges",type=Path)
    ap.add_argument("--output",type=Path,required=True)
    args=ap.parse_args();work=args.work
    read=lambda f:json.loads(f.read_bytes())
    source=read(args.posts);rows=source if isinstance(source,list) else source["posts"]
    texts={x["slug"]:x for x in rows};texts.update({x["slug"]:x for x in read(args.delta)["added"]})
    rd=work/"readings";su=read(rd/"succession.json");cand=read(rd/"candidates.json")["candidates"]
    ch=read(args.challenges or rd/"challenges.json")["challenges"]
    disc=read(work/"discovery/hypotheses.json")["hypotheses"]
    items={"su:"+r["id"]:r for r in su["passages"]}
    for c in cand:
        if c["id"]=="editorial-verifiable-handover":
            for i,r in enumerate(c["witnesses"]):items["cv:verifiable:"+str(i)]=r
        elif c["id"]=="editorial-surviving-objection":
            items["dv:idiom-and-the-differend"]=c["witnesses"][0]
            items["dv:false-positive"]=c["falsePositives"][0]
    for c in ch:
        for i,r in enumerate(c["evidence"]):items["ch:"+c["hypothesisId"].split("-")[0]+":"+str(i)]=r
    for c in disc:
        for w in c["witnesses"]:items["map:"+w["slug"]]=w
    pins={}
    for case in CASES:
        for key,*_ in [case["premise"],*[r[s] for r in case["readings"] for s in ("for","limit")]]:
            w=items[key];p=texts[w["slug"]];body=p["content"]
            if w.get("bodySha256"):assert hashlib.sha256(body.encode()).hexdigest()==w["bodySha256"]
            ps=[v for v in re.split(r"\n\n+",body) if v.strip() and not re.search(r"Thanks for reading (?:Center Study Center|GA Newsletter)|reader-supported publication|^Subscribe$|^Share$",v)]
            para=ps[int(w["paragraph"])-1];q=w["quote"];assert para.count(q)==1,(key,q)
            # Extend supplied highlights to the complete grammatical sentence.
            start=para.index(q);end=start+len(q)
            for boundary in re.finditer(r'(?<=[.!?])\s+(?=[^a-z])',para[:start+1]): start=boundary.end()
            if not any(m.end()==start for m in re.finditer(r'(?<=[.!?])\s+(?=[^a-z])',para[:start+1])): start=0
            close=re.search(r'[.!?][”’"\']?(?=\s|$)',para[end-1:])
            end=end-1+close.end() if close else len(para)
            passage=para[start:end].strip();assert q in passage
            pins[key]={"title":p["title"],"date":p["date"],"source":p["source"],"paragraph":w["paragraph"],"quote":passage,
                      "url":"https://center.study/post/"+p["slug"]+"#p-"+str(w["paragraph"]),"editionHash":hashlib.sha256(body.encode()).hexdigest()}
    payload=json.dumps({"cases":CASES,"pins":pins},ensure_ascii=False,separators=(",",":")).replace("<","\\u003c")
    args.output.write_text(Path(__file__).with_name("arguments.template.html").read_text().replace("__DATA__",payload))

if __name__=="__main__":main()
