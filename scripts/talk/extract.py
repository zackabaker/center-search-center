"""One-off: read the talk page's <P> and <H2> blocks into src/data/talk-intro.json
as plain editable text, and give each block a stable key in the page source.
Inline links become [text](#n), pointing at that block's own link table;
<em> becomes *text*, <strong> becomes **text**. No wording is changed."""
import re, json, html, sys
F = 'src/app/intro-center-study-zack-baker/page.tsx'
s = open(F).read()
start = s.index('export default function IntroPage')
head, body = s[:start], s[start:]

def attrs(tag):
    out = {}
    for k, v in re.findall(r'(\w+)=(?:"([^"]*)"|\{[^}]*\})', tag):
        if v: out[k] = html.unescape(v)
    return out

def to_text(jsx, links):
    x = jsx
    # JSX drops whitespace that contains a line break when it touches a tag.
    x = re.sub(r'>[ \t]*\n\s*', '>', x)
    x = re.sub(r'\s*\n[ \t]*<', '<', x)
    x = re.sub(r'\}[ \t]*\n\s*', '}', x)
    x = re.sub(r'\s*\n[ \t]*\{', '{', x)
    x = re.sub(r'<sup[^>]*>.*?</sup>', '', x, flags=re.S)
    x = x.replace("{' '}", '\x00')
    def link(m):
        tag, at, inner = m.group(1), attrs(m.group(2)), m.group(3)
        kind = {'TermLink': 'term', 'Q': 'q', 'Link': 'link', 'a': 'a'}[tag]
        keep = {k: at[k] for k in ('href', 'defKey', 'title', 'slug', 'q', 'target') if k in at}
        links.append({'kind': kind, **keep})
        return f'[{inner}](#{len(links)})'
    x = re.sub(r'<(TermLink|Q|Link|a)\b([^>]*)>(.*?)</\1>', link, x, flags=re.S)
    x = re.sub(r'<em>(.*?)</em>', r'*\1*', x, flags=re.S)
    x = re.sub(r'<strong>(.*?)</strong>', r'**\1**', x, flags=re.S)
    assert '<' not in x and '{' not in x, x[:300]
    x = re.sub(r'\s+', ' ', x).replace(' \x00', '\x00').replace('\x00 ', '\x00').replace('\x00', ' ')
    x = re.sub(r'\[ +', '[', x); x = re.sub(r' +\]', ']', x)
    return html.unescape(x).strip()

blocks, n = [], {'p': 0, 'h': 0}
def repl(m):
    tag, inner = m.group(1), m.group(2)
    kind = 'p' if tag == 'P' else 'h'
    n[kind] += 1
    k = f'{kind}{n[kind]:02d}'
    links = []
    blocks.append({'id': k, 'kind': 'p' if kind == 'p' else 'h2', 'text': to_text(inner, links), 'links': links})
    return f'<{tag} k="{k}">{inner}</{tag}>'
# slides and figures, kept as markers so the editor can show where each block sits
def mark(m):
    blocks.append({'id': f's{len(blocks)}', 'kind': 'marker', 'text': m.group(0)})
    return m.group(0)
out, pos = [], 0
for m in re.finditer(r'<(P|H2)>(.*?)</\1>|<Slide n=\{(\d+)\} alt="([^"]*)" />|<(AttentionLevels|TitleSlide) />|<blockquote|<ul className="text-gray-800', body, flags=re.S):
    out.append(body[pos:m.start()])
    if m.group(1): out.append(repl(m))
    else:
        label = (f'Slide {m.group(3)}: {html.unescape(m.group(4))}' if m.group(3) else
                 'Figure' if m.group(5) else 'Quoted passage (fixed)' if m.group(0).startswith('<blockquote') else 'List (fixed)')
        blocks.append({'id': f'm{len(blocks)}', 'kind': 'marker', 'text': label})
        out.append(m.group(0))
    pos = m.end()
out.append(body[pos:])
json.dump({'blocks': blocks}, open('src/data/talk-intro.json', 'w'), ensure_ascii=False, indent=1)
if '--write' in sys.argv: open(F, 'w').write(head + ''.join(out))
print(n, len(blocks), sum(len(b.get('links', [])) for b in blocks))
