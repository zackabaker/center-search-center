"""Archive map, step 3: a fixed 2-D place for every core text.

Each text's vector is the mean of its passage embeddings (vectors/). The two
axes are the top two principal components of the core texts, computed once and
stored in positions.json; later runs project onto the stored axes, so adding a
post never moves the others. Pass --refit to recompute the axes.
Plain Python (no numpy), so it runs anywhere the build runs.
"""
import array, json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from prepare import ROOT, CORE, load_posts

OUT = f'{ROOT}/src/data/map/positions.json'
meta = json.load(open(f'{ROOT}/vectors/embeddings-meta.json'))
dim = meta.get('dim') or 384
vec = array.array('f'); vec.frombytes(open(f'{ROOT}/vectors/embeddings.f32.bin', 'rb').read())
core = {p['slug'] for p in load_posts() if p['source'] in CORE}
rows = {}
for i, c in enumerate(meta['chunks']):
    if c['slug'] in core: rows.setdefault(c['slug'], []).append(i)
slugs = sorted(rows)

def text_vec(idx):
    v = [0.0] * dim
    for i in idx:
        chunk = vec[i * dim:(i + 1) * dim]
        for j in range(dim): v[j] += chunk[j]
    n = math.sqrt(sum(x * x for x in v)) or 1.0
    return [x / n for x in v]
X = [text_vec(rows[s]) for s in slugs]
dot = lambda a, b: sum(x * y for x, y in zip(a, b))

old = json.load(open(OUT)) if os.path.exists(OUT) and '--refit' not in sys.argv else None
if old:
    mean, axes, scale = old['mean'], old['axes'], old['scale']
    C = [[x - m for x, m in zip(r, mean)] for r in X]
else:
    mean = [sum(r[j] for r in X) / len(X) for j in range(dim)]
    C = [[x - m for x, m in zip(r, mean)] for r in X]
    axes = []
    for _ in range(2):  # power iteration, deterministic start, deflated by earlier axes
        a = [1.0 / math.sqrt(dim)] * dim
        for _ in range(200):
            proj = [dot(r, a) for r in C]
            b = [sum(p * r[j] for p, r in zip(proj, C)) for j in range(dim)]
            for e in axes:
                d = dot(b, e); b = [x - d * y for x, y in zip(b, e)]
            n = math.sqrt(dot(b, b)); b = [x / n for x in b]
            done = 1 - abs(dot(a, b)) < 1e-10
            a = b
            if done: break
        if max(a, key=abs) < 0: a = [-x for x in a]  # fixed sign
        axes.append(a)
    scale = [max(abs(dot(r, a)) for r in C) for a in axes]  # each axis fills its own range
P = {s: [round(dot(C[i], axes[0]) / scale[0], 4), round(dot(C[i], axes[1]) / scale[1], 4)] for i, s in enumerate(slugs)}
json.dump({'mean': [round(v, 6) for v in mean], 'axes': [[round(v, 6) for v in a] for a in axes], 'scale': scale, 'texts': P}, open(OUT, 'w'))
print(len(slugs), 'texts placed;', 'axes kept' if old else 'axes fitted')
