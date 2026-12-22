#!/usr/bin/env python3
"""Checks that need no network: numbering, menu targets, game IDs, local links, new-tab rule.
Usage: python scripts/check_site.py [repo_root]   (exit 1 when something is wrong)"""
import pathlib, re, sys
from html.parser import HTMLParser
from urllib.parse import urlparse, unquote
ROOT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.').resolve(); bad = []
PAGES = ['index.html', '2.bread_mobile.html', '3.ultrasonic_theater.html', 'games/mode-c/index.html', 'games/microbe-go/index.html', 'games/heroes/index.html']
GAMES = {'A': '2.bread_mobile.html', 'B': '3.ultrasonic_theater.html', 'C': 'games/mode-c/index.html', 'D': 'games/microbe-go/index.html', 'E': 'games/heroes/index.html'}

class P(HTMLParser):
    def __init__(s): super().__init__(); s.ids = []; s.links = []; s.res = []
    def handle_starttag(s, t, a):
        a = dict(a)
        if a.get('id'): s.ids.append(a['id'])
        if t == 'a' and a.get('href'): s.links.append((a['href'], a))
        for k in ('src', 'poster'):
            if a.get(k): s.res.append(a[k])
        if t == 'link' and a.get('href') and a.get('rel') not in ('preconnect', 'dns-prefetch', 'canonical'): s.res.append(a['href'])
doc = {}
for f in PAGES:
    t = (ROOT / f).read_text(encoding='utf8'); p = P(); p.feed(re.sub(r'<script(?![^>]*\bsrc=)[^>]*>.*?</script>', '', t, flags=re.S)); doc[f] = (t, p)
    for i in {i for i in p.ids if p.ids.count(i) > 1}: bad.append(f'{f}: id "{i}" used twice')
home = doc['index.html'][0]
sec = re.findall(r'<section[^>]*\bid="([\w-]+)"[^>]*\bdata-no="(\d+)"', home); print('sections', sec)
for i, (k, n) in enumerate(sec, 1):
    if int(n) != i: bad.append(f'section #{k} is number {n}, should be {i:02d}')
for name, pat in (('menu', r'class="mn" href="#([\w-]+)"><b>(\d+)</b>'), ('dock', r'<a href="#([\w-]+)" data-s="[\w-]+"[^>]*><b>(\d+)</b>')):
    L = re.findall(pat, home); print(name, L)
    for k, n in L:
        if (k, n) not in sec: bad.append(f'{name}: #{k} is labelled {n}, page says {dict(sec).get(k)}')
    if name == 'menu' and L != sec: bad.append('menu order differs from page order')
cut = [m.start() for m in re.finditer(r'<section[^>]*\bdata-no=', home)] + [home.index('<footer')]
for (k, n), a, b in zip(sec, cut, cut[1:]):
    seq = re.findall(r'>\s*' + n + r'-([0-9A-Z]+)\s*[<|]', re.sub(r'<!--.*?-->', '', home[a:b], flags=re.S)); seq = list(dict.fromkeys(seq))
    if not seq: continue
    want = [chr(65 + i) for i in range(len(seq))] if seq[0].isalpha() else [str(i + 1) for i in range(len(seq))]
    print(f'{n} #{k}', seq)
    if [s.lstrip('0') for s in seq] != want: bad.append(f'#{k}: sub-numbers {seq}')
for g, f in GAMES.items():
    t = doc[f][0]; m = re.search(r'href="([^"]+)"[^>]*>(?:(?!</a>).)*06-' + g + r'\b', home, re.S)
    if not m or m.group(1).split('#')[0].rstrip('/') not in (f, f.replace('/index.html', '')): bad.append(f'game {g}: home card does not open {f} ({m and m.group(1)})')
    if not re.search(r'遊戲\s*' + g + r'(?![A-Za-z])|class="id"[^>]*>(?:<b>)?' + g + '<', t): bad.append(f'game {g}: {f} does not show its ID')
for f, (t, p) in doc.items():
    base = (ROOT / f).parent
    for h, a in p.links:
        u = urlparse(h)
        if u.scheme in ('http', 'https'):
            if a.get('target') != '_blank' or 'noopener' not in (a.get('rel') or ''): bad.append(f'{f}: external link without new tab / noopener: {h}')
            continue
        if u.scheme: continue
        q = (base / unquote(u.path)).resolve() if u.path else ROOT / f
        if q.is_dir(): q = q / 'index.html'
        if not q.exists(): bad.append(f'{f}: broken link {h}'); continue
        if u.fragment and q.suffix == '.html':
            ids = re.findall(r'\bid="([^"]+)"', q.read_text(encoding='utf8'))
            if u.fragment not in ids: bad.append(f'{f}: no anchor {h}')
    for r in p.res:
        u = urlparse(r)
        if not u.scheme and u.path and not (base / unquote(u.path)).resolve().exists(): bad.append(f'{f}: missing file {r}')
print('\n'.join('FAIL ' + b for b in bad) or 'site check passed'); sys.exit(bool(bad))
