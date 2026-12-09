"""Archive map: a 2-D place for every core text, clustered by meaning.

Each text's vector is the mean of its passage embeddings (vectors/).
  --refit   lay out every text afresh with t-SNE (seeded and started from the
            two principal axes, so the same data gives the same picture).
  default   keep every stored position; a text with no position yet is placed
            at the weighted middle of its five nearest neighbours in meaning,
            so adding a post never moves the others.
Plain Python (no numpy), so it runs anywhere the build runs. A refit takes a
few minutes.
"""
import array, json, math, os, random, sys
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
n = len(slugs)

def text_vec(idx):
    v = [0.0] * dim
    for i in idx:
        chunk = vec[i * dim:(i + 1) * dim]
        for j in range(dim): v[j] += chunk[j]
    m = math.sqrt(sum(x * x for x in v)) or 1.0
    return [x / m for x in v]
X = [text_vec(rows[s]) for s in slugs]
dot = lambda a, b: sum(x * y for x, y in zip(a, b))

def pca2(C):
    axes = []
    for _ in range(2):
        a = [1.0 / math.sqrt(dim)] * dim
        for _ in range(200):
            proj = [dot(r, a) for r in C]
            b = [sum(p * r[j] for p, r in zip(proj, C)) for j in range(dim)]
            for e in axes:
                d = dot(b, e); b = [x - d * y for x, y in zip(b, e)]
            m = math.sqrt(dot(b, b)); b = [x / m for x in b]
            done = 1 - abs(dot(a, b)) < 1e-10
            a = b
            if done: break
        if max(a, key=abs) < 0: a = [-x for x in a]
        axes.append(a)
    return axes

def tsne(X, perplexity=30.0, iters=600):
    D = [[0.0] * n for _ in range(n)]
    for i in range(n):
        for j in range(i + 1, n):
            d = max(0.0, 2 - 2 * dot(X[i], X[j])); D[i][j] = D[j][i] = d
    P = [[0.0] * n for _ in range(n)]
    target = math.log(perplexity)
    for i in range(n):
        lo, hi, beta = 0.0, float('inf'), 1.0
        for _ in range(60):
            p = [math.exp(-D[i][j] * beta) if j != i else 0.0 for j in range(n)]
            s = sum(p) or 1e-12
            H = math.log(s) + beta * sum(D[i][j] * p[j] for j in range(n)) / s
            if abs(H - target) < 1e-4: break
            if H > target: lo = beta; beta = beta * 2 if hi == float('inf') else (beta + hi) / 2
            else: hi = beta; beta = (beta + lo) / 2
        for j in range(n): P[i][j] = p[j] / s
    for i in range(n):
        for j in range(i + 1, n):
            v = max((P[i][j] + P[j][i]) / (2 * n), 1e-12); P[i][j] = P[j][i] = v
    mean = [sum(r[j] for r in X) / n for j in range(dim)]
    C = [[x - m for x, m in zip(r, mean)] for r in X]
    axes = pca2(C)
    Y = [[dot(c, axes[0]), dot(c, axes[1])] for c in C]
    sd = math.sqrt(sum(y[0] ** 2 for y in Y) / n) or 1.0
    Y = [[y[0] / sd * 1e-2, y[1] / sd * 1e-2] for y in Y]
    V = [[0.0, 0.0] for _ in range(n)]
    for it in range(iters):
        ex = 4.0 if it < 100 else 1.0
        mom = 0.5 if it < 150 else 0.8
        num = [[0.0] * n for _ in range(n)]; Z = 0.0
        for i in range(n):
            yi = Y[i]; ni = num[i]
            for j in range(i + 1, n):
                dx = yi[0] - Y[j][0]; dy = yi[1] - Y[j][1]
                q = 1.0 / (1.0 + dx * dx + dy * dy); ni[j] = q; num[j][i] = q; Z += 2 * q
        for i in range(n):
            gx = gy = 0.0; yi = Y[i]; Pi = P[i]; ni = num[i]
            for j in range(n):
                if j == i: continue
                q = ni[j]; m = (ex * Pi[j] - q / Z) * q
                gx += m * (yi[0] - Y[j][0]); gy += m * (yi[1] - Y[j][1])
            V[i][0] = mom * V[i][0] - 200.0 * 4 * gx; V[i][1] = mom * V[i][1] - 200.0 * 4 * gy
        for i in range(n): Y[i][0] += V[i][0]; Y[i][1] += V[i][1]
        if it % 100 == 0: print('  layout step', it, flush=True)
    return Y

old = json.load(open(OUT)).get('texts', {}) if os.path.exists(OUT) else {}
if '--refit' in sys.argv or not old:
    random.seed(7)
    Y = tsne(X)
    for k in (0, 1):
        c = sum(y[k] for y in Y) / n
        s = max(abs(y[k] - c) for y in Y) or 1.0
        for y in Y: y[k] = (y[k] - c) / s
    P = {s: [round(Y[i][0], 4), round(Y[i][1], 4)] for i, s in enumerate(slugs)}
    note = 'laid out afresh'
else:
    P = {s: old[s] for s in slugs if s in old}
    idx = {s: i for i, s in enumerate(slugs)}
    placed = [s for s in slugs if s in old]
    new = [s for s in slugs if s not in old]
    for s in new:
        sims = sorted(((dot(X[idx[s]], X[idx[t]]), t) for t in placed), reverse=True)[:5]
        w = sum(max(a, 0.0) ** 4 for a, _ in sims) or 1.0
        P[s] = [round(sum(max(a, 0.0) ** 4 * old[t][k] for a, t in sims) / w, 4) for k in (0, 1)]
    note = f'{len(new)} new placed among neighbours, the rest kept'
json.dump({'method': 't-SNE on mean passage embeddings, perplexity 30, PCA start; new texts placed among 5 nearest', 'texts': P}, open(OUT, 'w'))
print(len(P), 'texts;', note)
