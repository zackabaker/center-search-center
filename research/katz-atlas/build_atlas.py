#!/usr/bin/env python3
"""Build the Katz lexical pilot from the Center Study working tree. Python 3.9+.

Example (from the project root): python3 research/katz-atlas/build_atlas.py --repo . --output /tmp/atlas.json
Default: run the same parseAllContent() used by the site's prebuild (npm ci required).
For a generated snapshot, pass --posts /path/to/posts-cache.json or a Center Study
download JSON envelope. Keep the raw GABlog author inventory available in --repo.

Initial pilot checkpoint (working snapshot measured December 8, 2026):
Raw ga_context.txt SHA-256: bd5c2823972426803c2e385b8bd3f94b0498bb1f2aebc23b8a42202bac3bb451
Scoped canonical SHA-256: 3cf010c773e95189d3a4c68c58d13caa271f0a356c0a86fde009ff3396692734
601 posts (420 GABlog and 181 Substack), latest July 1, 2026. 1,262,123 tokens,
12,925 windows, 41 lexical families, 591 observed pairs. The working raw file
included two additional posts beyond its Git HEAD, 88f42ad. Reruns against a
later public download or a different raw corpus can legitimately differ.
The rawSha256 output fingerprints the local raw byline file. scopedCanonicalSha256
fingerprints all selected post titles, dates, slugs, sources and bodies.
"""
import argparse
import hashlib
import html
import itertools
import json
import re
import subprocess
from collections import Counter, defaultdict
from pathlib import Path

# Each family is intentionally narrow and auditable. Ordinary senses are possible.
# IDs are those of src/data/guide/concepts.ts. No inferred/embedding matches.
ALIASES = {
    "the-center": "center|centers|centre|centres",
    "originary-scene": "originary scene|originary scenes",
    "deferral": "deferral|deferrals|deferrality",
    "ostensive-imperative-declarative": "ostensive|ostensives|imperative|imperatives|declarative|declaratives",
    "the-sacred": "sacred|sacrality",
    "nomos": "nomos",
    "succession": "succession|successions",
    "the-juridical": "juridical",
    "debt-and-credit": "debt|debts|credit",
    "scenic-design": "scenic design|scenic designs",
    "anthropomorphics": "anthropomorphics",
    "resentment-victimary": "resentment|resentments|victimary",
    "pointman-uninsurable": "pointman|pointmen|point man|point men|uninsurable",
    "originary-grammar": "originary grammar",
    "big-man": "big man|big men",
    "mimesis": "mimesis|mimetic",
    "sparagmos": "sparagmos",
    "desire": "desire|desires",
    "omnicentrism": "omnicentrism|omnicentric",
    "the-sign": "sign|signs",
    "attentionality": "attentionality",
    "ritual": "ritual|rituals",
    "idiom": "idiom|idioms",
    "katechon": "katechon|katechontic",
    "idiomclining": "idiomclining|idiomcline|idiomclines",
    "scapegoating": "scapegoat|scapegoats|scapegoating",
    "sovereignty": "sovereignty|sovereignties",
    "power": "power|powers",
    "money": "money",
    "media": "media",
    "technology": "technology|technologies",
    "event": "event|events",
    "charisma": "charisma",
    "narrative": "narrative|narratives",
    "capital": "capital",
    "firstness": "firstness",
    "market": "market|markets",
    "disciplinarity": "disciplinarity",
    "justice": "justice",
    "liberalism": "liberalism",
    "center-study": "center study|centre study",
}
WORD = re.compile(r"[^\W\d_]+(?:['’][^\W\d_]+)*", re.UNICODE)
URL = re.compile(r"https?://[^\s)\]>]+", re.IGNORECASE)
GAP = re.compile(r"[\s‐‑-]+")
WINDOW = 100


def load_inputs(repo, posts_path):
    raw = (repo / "src/data/ga_context.txt").read_bytes()
    text = raw.decode()
    gablog = text.split("<generative_anthropology_blog>", 1)[1].split("</generative_anthropology_blog>", 1)[0]
    handles = defaultdict(list)
    for entry in re.split(r"(?m)^Title: ", gablog)[1:]:
        title = html.unescape(entry.splitlines()[0].strip())
        match = re.search(r"(?m)^Author: ([^\n]+)$", entry.partition("Article: ")[0])
        handles[title].append(match.group(1).strip() if match else "")
    if posts_path:
        parsed = json.loads(posts_path.read_text(encoding="utf-8"))
        if isinstance(parsed, dict):
            rows = parsed.get("posts")
            if not isinstance(rows, list) or parsed.get("count", len(rows)) != len(rows):
                raise ValueError("Invalid Center Study download envelope.")
            parsed = rows
        if not isinstance(parsed, list):
            raise ValueError("Expected a posts array or Center Study download envelope.")
    else:
        code = """const {parseAllContent} = require('./src/lib/parse-raw-sources.ts');
        process.stdout.write(JSON.stringify(parseAllContent().filter(p => ['gablog','substack'].includes(p.source))));"""
        parsed = json.loads(subprocess.check_output(["node", "--import", "tsx", "-e", code], cwd=repo))
    posts = []
    selected_titles = []
    for post in parsed:
        if post["source"] == "gablog":
            authors = set(handles.get(post["title"], []))
            if not authors or ("adam" in authors and len(authors) > 1):
                raise ValueError(f"Missing or ambiguous GABlog title/author join: {post['title']}")
            if authors != {"adam"} or (post.get("author") and post["author"] != "Adam Katz"):
                continue
            selected_titles.append(post["title"])
        elif post["source"] == "substack":
            if post.get("author") and post["author"] not in {"Adam Katz", "Dennis Bouvard"}:
                continue
        else:
            continue
        posts.append(post)
    expected = Counter({title: authors.count("adam") for title, authors in handles.items() if "adam" in authors})
    if Counter(selected_titles) != expected:
        raise ValueError("Parsed corpus did not match the raw GABlog adam byline inventory.")
    concept_file = (repo / "src/data/guide/concepts.ts").read_text()
    catalog, _ = json.JSONDecoder().raw_decode(concept_file.split("export const CONCEPTS: Concept[] = ", 1)[1].lstrip())
    ids = {concept["slug"] for concept in catalog}
    if not ALIASES.keys() <= ids:
        raise ValueError("Alias dictionary contains a concept missing from the repository.")
    return raw, posts, catalog


def alias_index():
    by_first = defaultdict(list)
    for concept, aliases in ALIASES.items():
        for alias in aliases.split("|"):
            words = alias.split()
            by_first[words[0]].append((words, concept))
    for choices in by_first.values():
        choices.sort(key=lambda pair: -len(pair[0]))
    return by_first


def matches(body, words, by_first):
    folded = [re.sub(r"['’]s$", "", match.group().casefold()) for match in words]
    i = 0
    while i < len(words):
        for phrase, concept in by_first.get(folded[i], ()):
            end = i + len(phrase)
            if folded[i:end] != phrase:
                continue
            if not all(GAP.fullmatch(body[words[k].end():words[k + 1].start()]) for k in range(i, end - 1)):
                continue
            yield (concept, i, end - 1)
            i = end
            break
        else:
            i += 1


def witness(body, words, slug, left, right):
    # Separate distant matching spans explicitly; each displayed fragment is a
    # literal substring, each offset locates it in the canonical read model.
    a, b = left
    c, d = right
    if a > c:
        a, b, c, d = c, d, a, b
    if d - a + 1 <= 18:
        pad = (22 - (d - a + 1)) // 2
        spans = [(max(0, a - pad), min(len(words) - 1, d + pad))]
    else:
        spans = [(max(0, a - 4), min(len(words) - 1, b + 4)), (max(0, c - 4), min(len(words) - 1, d + 4))]
    intervals = [(words[i].start(), words[j].end()) for i, j in spans]
    return {"slug": slug, "offset": intervals[0][0],
            "quote": " […] ".join(body[start:end] for start, end in intervals),
            "spans": intervals}


def nominate(bucket, key, rank, example_factory):
    if key not in bucket or rank < bucket[key][0]:
        bucket[key] = (rank, example_factory())


def build(repo, posts_path):
    raw, selected, catalog = load_inputs(repo, posts_path)
    concepts = [{"id": c["slug"], "label": c["title"], "aliases": ALIASES[c["slug"]].split("|")}
                for c in catalog if c["slug"] in ALIASES]
    by_first = alias_index()
    posts, all_evidence, edges = [], defaultdict(dict), {}
    input_hash = hashlib.sha256()
    total_windows = 0
    for p in sorted(selected, key=lambda p: p["slug"]):
        slug, body = p["slug"], p["content"]
        input_hash.update(json.dumps([slug, p["title"], p["source"], p["date"], body], ensure_ascii=False).encode() + b"\n")
        year_match = re.search(r"\b(?:19|20)\d{2}\b", p.get("date") or "")
        year = int(year_match.group()) if year_match else None
        slice_key = (str(year or "undated"), p["source"])
        # Mask instead of deleting URLs to preserve code-point offsets into body.
        words = list(WORD.finditer(URL.sub(lambda m: " " * len(m.group()), body)))
        windows = defaultdict(lambda: defaultdict(list))
        counts = Counter()
        for concept, start, end in matches(body, words, by_first):
            counts[concept] += 1
            if start // WINDOW == end // WINDOW:
                windows[start // WINDOW][concept].append((start, end))
            nominate(all_evidence[concept], slice_key, (start, slug),
                     lambda: witness(body, words, slug, (start, end), (start, end)))
        posts.append({"slug": slug, "title": p["title"], "source": p["source"], "date": p["date"],
                      "year": year, "tokens": len(words), "mentions": dict(sorted(counts.items()))})
        total_windows += (len(words) + WINDOW - 1) // WINDOW
        for grouped in windows.values():
            for a, b in itertools.combinations(sorted(grouped), 2):
                edge = edges.setdefault((a, b), {"postSlugs": set(), "byYear": Counter(), "windows": 0, "examples": {}})
                edge["windows"] += 1
                if slug not in edge["postSlugs"]:
                    edge["postSlugs"].add(slug)
                    edge["byYear"][str(year or "undated")] += 1
                x, y = min(itertools.product(grouped[a], grouped[b]), key=lambda pair: abs(pair[0][0] - pair[1][0]))
                rank = (abs(x[0] - y[0]), min(x[0], y[0]), slug)
                nominate(edge["examples"], slice_key, rank, lambda: witness(body, words, slug, x, y))

    def samples(bucket):
        return [value[1] for _, value in sorted(bucket.items())]
    pairs = [{"a": a, "b": b, "posts": len(d["postSlugs"]), "windows": d["windows"],
              "postSlugs": sorted(d["postSlugs"]), "byYear": dict(sorted(d["byYear"].items())),
              "examples": samples(d["examples"])} for (a, b), d in sorted(edges.items())]
    summary = {"posts": len(posts), "tokens": sum(p["tokens"] for p in posts),
               "windows": total_windows, "concepts": len(concepts), "pairs": len(pairs),
               "bySource": dict(Counter(p["source"] for p in posts)), "zeroTokenPosts": sum(p["tokens"] == 0 for p in posts)}
    return {"schemaVersion": 1,
            "scope": "All GABlog posts with raw handle adam, plus posts from the Dennis Bouvard Substack in this indexed snapshot. Authorship is at the post level. Posts can contain quotations, reposts or link notices.",
            "method": {"windowTokens": WINDOW, "words": "Unicode letter sequences with internal apostrophes; URLs and standalone numerals excluded. Counts use parsed post bodies only. Case and terminal possessives ignored for matching. Longest matching alias wins; a single occurrence belongs to one family. Fixed consecutive 100-word windows include the shorter last window. A match crossing a boundary counts toward the concept only.",
                       "edge": "A pair is supported by a post if both distinct families occur in the same window at least once. Pairs have no direction or semantic label. Examples show the closest match in each year and venue. Bracketed ellipses join separately anchored excerpts.",
                       "offsets": "Zero-based Unicode code-point intervals [start,end) into the parsed canonical body. Posting intervals are coarse on GABlog; compare by year.",
                       "rawSha256": hashlib.sha256(raw).hexdigest(), "scopedCanonicalSha256": input_hash.hexdigest()},
            "concepts": concepts, "posts": posts, "pairs": pairs,
            "evidence": {c["id"]: samples(all_evidence[c["id"]]) for c in concepts}, "summary": summary}


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--repo", type=Path, default=Path.cwd())
    args.add_argument("--posts", type=Path, help="Use an already generated posts cache.")
    args.add_argument("--output", type=Path, required=True)
    opt = args.parse_args()
    atlas = build(opt.repo.resolve(), opt.posts)
    opt.output.write_text(json.dumps(atlas, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(json.dumps(atlas["summary"], indent=2))
