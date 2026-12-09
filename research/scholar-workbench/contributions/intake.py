"""Check a Reading Desk export against a local edition and write an immutable review packet."""
import argparse
import base64
import gzip
import hashlib
import json
import os
import re
import sys
import tempfile
from pathlib import Path
from urllib.parse import quote


EXPORT_KIND = "Center Study reader-authored reading"
PACKET_KIND = "Center Study scholarly review packet"
SOURCE_FIELDS = ("sourceId", "slug", "title", "author", "source", "date", "paragraph",
                 "quotation", "url", "bodySha256", "start", "end")
STRIP = re.compile(r"Thanks for reading Center Study Center|Thanks for reading GA Newsletter|reader-supported publication|^Subscribe$|^Share$")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def load_json(data):
    def unique(pairs):
        result = {}
        for key, value in pairs:
            require(key not in result, f"Repeated JSON key {key!r}")
            result[key] = value
        return result
    return json.loads(data, object_pairs_hook=unique)


def identifier(payload):
    encoded = json.dumps(payload, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False)
    return "sha256:" + sha(encoded.encode())


def string(obj, name, required=True):
    value = obj.get(name)
    require(isinstance(value, str) and (not required or value.strip()), f"Invalid {name}")
    return value


def indexed(rows, name):
    result = {}
    require(isinstance(rows, list), f"Invalid {name} list")
    for row in rows:
        slug = string(row, "slug")
        require(slug not in result, f"Duplicate slug in {name}: {slug}")
        result[slug] = row
    return result


def paragraph_at(body, start, end):
    index = 0
    for match in re.finditer(r"(^|\n\n+)([\s\S]*?)(?=\n\n+|\Z)", body):
        text = match[2]
        if text.strip() and not STRIP.search(text):
            index += 1
            if match.start(2) <= start and end <= match.end(2):
                return index, text, match.start(2)
    raise ValueError("A cited span falls outside one rendered paragraph")


def read_desk(raw):
    match = re.search(rb'<script\b[^>]*\bid="payload"[^>]*>([^<]+)</script>', raw)
    require(match, "Missing Reading Desk snapshot payload")
    return load_json(gzip.decompress(base64.b64decode(match[1].strip(), validate=True)))


def resolve(pin, desk, base, additions, unavailable):
    sid = string(pin, "sourceId")
    slug = string(pin, "slug")
    e = desk["evidence"].get(sid)
    t = desk["texts"].get(slug)
    require(e and t and e.get("id") == sid and e.get("slug") == slug, f"Unknown or mismatched source {sid}")
    require(slug not in unavailable, f"Source removed or changed in the edition delta: {slug}")
    source = additions.get(slug) if t.get("supplement") else base.get(slug)
    require(source and isinstance(source.get("content"), str), f"Missing canonical body: {slug}")
    body = source["content"]
    h = sha(body.encode())
    require(h == t.get("bodyHash") == pin.get("bodySha256"), f"Stale source body: {slug}")
    require(not t.get("contentHash") or h.startswith(t["contentHash"]), f"Map revision mismatch: {slug}")
    if t.get("supplement"):
        require(source.get("sha256") == h, f"Edition delta hash mismatch: {slug}")
    require(source.get("title") == t.get("title") and source.get("source") == t.get("source")
            and (source.get("date") or "") == (t.get("date") or ""), f"Source metadata mismatch: {slug}")
    start, end, para = (pin.get(k) for k in ("start", "end", "paragraph"))
    require(all(type(n) is int for n in (start,end,para)) and 0 <= start < end <= len(body) and para > 0,
            f"Unresolved bounds/paragraph: {sid}")
    require((start,end,para) == (e.get("bodyStart"),e.get("bodyEnd"),e.get("paragraph")), f"Moved source: {sid}")
    raw = body[start:end]
    require(raw == pin.get("quotation") == e.get("quote"), f"Quotation mismatch: {sid}")
    n, paragraph, offset = paragraph_at(body,start,end)
    require(n == para and paragraph == desk["paragraphs"].get(f"{slug}#p-{para}"), f"Paragraph mismatch: {sid}")
    require((start-offset,end-offset) == (e.get("start"),e.get("end")), f"Paragraph offsets mismatch: {sid}")
    url = "https://center.study/post/" + quote(slug, safe="-_.!~*'()") + f"#p-{para}"
    expected = {"title":t.get("title") or slug, "author":t.get("author") or "", "source":t.get("source") or "",
                "date":t.get("date") or "", "url":url}
    require(all(pin.get(k) == v for k,v in expected.items()), f"Pin metadata or URL was edited: {sid}")
    return {key: pin[key] for key in SOURCE_FIELDS}


def previous(path, scholar):
    obj = load_json(path.read_bytes())
    claimed = obj.pop("packetId", None)
    require(obj.get("kind") == PACKET_KIND and obj.get("schemaVersion") == 1 and identifier(obj) == claimed,
            "Superseded packet has an invalid ID or schema")
    require(obj.get("contributor") == scholar and type(obj.get("version")) is int and obj["version"] >= 1,
            "Only the same named contributor can supersede their packet")
    return claimed, obj["version"] + 1


def build(notebook, desk_raw, posts_raw, delta_raw, scholar, parent=None):
    require(isinstance(scholar,str) and scholar.strip(), "Missing contributor attribution")
    scholar = scholar.strip()
    r = load_json(notebook)
    require(r.get("kind") == EXPORT_KIND and type(r.get("schemaVersion")) is int and r["schemaVersion"] == 1,
            "Expected a v1 Reading Desk JSON export")
    pins = r.get("pins")
    require(isinstance(pins,list) and pins, "The reading has no pinned sources")
    desk = read_desk(desk_raw)
    require(desk.get("schema") == 1, "Unknown desk snapshot schema")
    edition = {"mapDate":desk["mapDate"],"mappedTexts":desk["mappedCount"],"extensionTexts":desk["supplement"]}
    require(identifier(r.get("edition")) == identifier(edition), "The notebook and desk editions differ")
    posts = load_json(posts_raw)
    base = indexed(posts["posts"] if isinstance(posts,dict) else posts, "post cache")
    delta = load_json(delta_raw)
    additions = indexed(delta["added"], "edition delta")
    supplement = {slug for slug,t in desk["texts"].items() if t.get("supplement")}
    require(set(additions) == supplement and len(supplement) == edition["extensionTexts"],
            "Desk extension and edition delta disagree")
    unavailable = set()
    for key in ("changed", "missingFromExport"):
        entries = delta.get(key, [])
        require(isinstance(entries,list), f"Invalid delta {key}")
        for item in entries:
            target = item if isinstance(item,str) else string(item,"slug")
            require(target, f"Missing slug in {key}")
            unavailable.add(target)
    citations, annotations, ids = [], [], set()
    for pin in pins:
        c = resolve(pin,desk,base,additions,unavailable)
        sid = c["sourceId"]
        require(sid not in ids, f"Repeated pin {sid}")
        ids.add(sid)
        citations.append(c)
        annotations.append({"sourceId":sid,"annotation":string(pin,"annotation",False),
                            "caption":string(pin,"caption",False),"pinnedAt":string(pin,"pinnedAt",False)})
    comparison = r.get("compare")
    require(isinstance(comparison,list) and len(comparison)==2 and all(isinstance(s,str) and (not s or s in ids) for s in comparison),
            "Comparison references an unpinned source")
    supersedes,version = previous(parent,scholar) if parent else (None,1)
    packet = {"kind":PACKET_KIND,"schemaVersion":1,"version":version,"supersedes":supersedes,
              "contributor":scholar,"readingId":string(r,"id"),"title":string(r,"title"),"exportedAt":string(r,"exportedAt"),
              "edition":edition,"deskSha256":sha(desk_raw),"deltaSha256":sha(delta_raw),"citations":citations,
              "reading":{"notes":string(r,"notes",False),"annotations":annotations,"compare":comparison}}
    return {"packetId":identifier(packet), **packet}


def write_new(output, packet):
    # Hard-link a fully written file in the same directory; never replace a prior version.
    tmp = None
    try:
        with tempfile.NamedTemporaryFile(dir=output.parent,delete=False,mode="w",encoding="utf-8") as handle:
            tmp = Path(handle.name)
            json.dump(packet,handle,ensure_ascii=False,indent=2)
            handle.write("\n")
            handle.flush()
            os.fsync(handle.fileno())
        os.link(tmp,output)
    finally:
        if tmp is not None:
            tmp.unlink(missing_ok=True)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("notebook",type=Path)
    for name in ("workbench","posts","delta","output"):
        parser.add_argument("--"+name,type=Path,required=True)
    parser.add_argument("--contributor",required=True)
    parser.add_argument("--supersedes",type=Path,help="Previous packet from this contributor")
    args=parser.parse_args()
    try:
        packet=build(args.notebook.read_bytes(),args.workbench.read_bytes(),args.posts.read_bytes(),args.delta.read_bytes(),
                     args.contributor,args.supersedes)
        write_new(args.output,packet)
    except (ValueError, KeyError, TypeError, AttributeError, OSError, EOFError) as exc:
        print(f"Intake failed: {exc}",file=sys.stderr)
        return 1
    print(f"Verified {len(packet['citations'])} citations. Version {packet['version']}, {packet['packetId']}")
    return 0


if __name__=="__main__":
    sys.exit(main())
