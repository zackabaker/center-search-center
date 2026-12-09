"""Find distinctive repeated wording across attributable GABlog and Substack posts.
Run from the repo root. Results are leads for close reading.
"""
import argparse
from collections import Counter, defaultdict
from hashlib import blake2b, sha256
import html
from itertools import combinations
import json
from pathlib import Path
import re
WORD = re.compile("[^\\W\\d_]+(?:['’][^\\W\\d_]+)*", re.UNICODE)
STRIP = re.compile('Thanks for reading Center Study Center|Thanks for reading GA Newsletter|reader-supported publication|^Subscribe$|^Share$')

def eligible(repo, delta):
    source = json.loads((repo / 'src/data/posts-cache.json').read_text())
    rows = source if isinstance(source, list) else source['posts']
    posts = {p['slug']: p for p in rows}
    posts.update(((p['slug'], p) for p in delta['changed'] + delta['added']))
    raw = (repo / 'src/data/ga_context.txt').read_text().split('<generative_anthropology_blog>', 1)[1].split('</generative_anthropology_blog>', 1)[0]
    handles = defaultdict(set)
    for entry in re.split('(?m)^Title: ', raw)[1:]:
        title = html.unescape(entry.splitlines()[0].strip())
        match = re.search('(?m)^Author: (.+)$', entry.partition('Article: ')[0])
        handles[title].add(match[1].strip() if match else '')
    return [p for (_, p) in sorted(posts.items()) if p['source'] == 'substack' and p['slug'] not in delta['missingFromExport'] or (p['source'] == 'gablog' and handles[p['title']] == {'adam'} and (p.get('author') in (None, 'Adam Katz')))]

def mine(posts):
    (paragraphs, postings, docfreq) = ([], {}, Counter())
    for (doc, post) in enumerate(posts):
        seen = set()
        pars = [s for s in re.split('\\n\\n+', post['content']) if s.strip() and (not STRIP.search(s))]
        for (number, raw) in enumerate(pars, 1):
            matches = list(WORD.finditer(raw))
            words = tuple((m[0].casefold().replace('’', "'") for m in matches))
            seen.update(words)
            if len(words) < 10:
                continue
            k = len(paragraphs)
            paragraphs.append((doc, number, raw, [(m.start(), m.end()) for m in matches], words))
            for pos in range(len(words) - 6):
                fingerprint = int.from_bytes(blake2b(' '.join(words[pos:pos + 7]).encode(), digest_size=8).digest(), 'big')
                if fingerprint % 4:
                    continue
                entries = postings.setdefault(fingerprint, [])
                if len(entries) <= 9:
                    entries.append((k, pos))
        docfreq.update(seen)
    candidates = {}
    for entries in postings.values():
        if not 2 <= len(entries) <= 9:
            continue
        for ((i, x), (j, y)) in combinations(entries, 2):
            (p, q) = (paragraphs[i], paragraphs[j])
            if p[0] == q[0] or p[4][x:x + 7] != q[4][y:y + 7]:
                continue
            (left, right) = (0, 7)
            while left < x and left < y and (p[4][x - left - 1] == q[4][y - left - 1]):
                left += 1
            while x + right < len(p[4]) and y + right < len(q[4]) and (p[4][x + right] == q[4][y + right]):
                right += 1
            if right + left < 10:
                continue
            rare = len({w for w in p[4][x - left:x + right] if docfreq[w] <= len(posts) / 10})
            if rare >= 2:
                candidates[i, x - left, j, y - left] = (right + left, rare)
    hashes = {p['slug']: sha256(p['content'].encode()).hexdigest() for p in posts}

    def witness(k, pos, n):
        (doc, num, raw, spans, _) = paragraphs[k]
        p = posts[doc]
        start = spans[pos][0]
        end = spans[pos + n - 1][1]
        return {'slug': p['slug'], 'title': p['title'], 'date': p['date'], 'paragraph': num, 'source': p['source'], 'url': 'https://center.study/post/' + p['slug'] + '#p-' + str(num), 'exact': raw[start:end], 'startInParagraph': start, 'endInParagraph': end, 'bodySha256': hashes[p['slug']]}
    pairs = []
    seen = set()
    for ((i, x, j, y), (n, rare)) in sorted(candidates.items(), key=lambda c: (-min(c[1][0], 35), -min(c[1][1], 8), c[0])):
        key = (paragraphs[i][0], paragraphs[j][0])
        if key in seen:
            continue
        seen.add(key)
        if len(pairs) >= 120:
            continue
        (a, b) = (witness(i, x, n), witness(j, y, n))
        digest = sha256((a['url'] + '|' + a['exact'] + '|' + b['url']).encode()).hexdigest()[:20]
        pairs.append({'id': 'echo-' + digest, 'words': n, 'distinctiveWords': rare, 'left': a, 'right': b})
    return {'schemaVersion': 1, 'coverage': {'eligiblePosts': len(posts), 'candidatePassagePairs': len(candidates), 'distinctPostPairs': len(seen), 'displayedPairs': len(pairs)}, 'pairs': pairs, 'method': 'Deterministic one-quarter sample of 7-word seeds, expanded within both canonical paragraphs; at least 10 matching tokens, including two distinct words in at most a tenth of posts. Seeds occurring over nine times are skipped. One excerpt per pair of posts, first 120 by capped length and distinctiveness. Offsets are Unicode code points within the indicated paragraph. Shared wording can reflect quotation, a repeated formula or reprinting; ordering carries no assertion of influence.'}
if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--repo', type=Path, default=Path.cwd())
    cli.add_argument('--delta', type=Path, required=True)
    cli.add_argument('--out', type=Path, required=True)
    args = cli.parse_args()
    result = mine(eligible(args.repo, json.loads(args.delta.read_text())))
    args.out.write_text(json.dumps(result, ensure_ascii=False, indent=1) + '\n')
    print(result['coverage'])
