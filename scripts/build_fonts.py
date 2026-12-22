#!/usr/bin/env python3
"""Rebuild the subset web fonts used by the home page and the games.

Needs: pip install fonttools brotli
Sources (SIL OFL 1.1), put them in one folder:
  NotoSansTC_wght.ttf      github.com/google/fonts/tree/main/ofl/notosanstc
  Archivo_wdth,wght.ttf    github.com/google/fonts/tree/main/ofl/archivo
Usage: python scripts/build_fonts.py <font_folder>
Run it again after adding Chinese text to a heading, otherwise the new character
falls back to the phone's own typeface (still readable, only a different look).
"""
import pathlib, re, subprocess, sys, tempfile
ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = pathlib.Path(sys.argv[1])
OUT = ROOT / 'assets' / 'fonts'; OUT.mkdir(parents=True, exist_ok=True)
FILES = ['index.html', '2.bread_mobile.html', '3.ultrasonic_theater.html', 'games/mode-c/index.html', 'games/microbe-go/index.html', 'games/heroes/index.html', 'src/heroes', 'src/sonic', 'src/bread', 'src/microbe', 'src/line', 'assets/js/site.js']

def strip(t):
    t = re.sub(r'<style.*?</style>|/\*.*?\*/|<!--.*?-->', '', t, flags=re.S)
    return re.sub(r'(?m)^\s*//.*$', '', t)

PUNCT = '，。、；：！？「」『』（）《》—…／·'

def cjk_of(names, skip_body=False):
    chars = set()
    for f in names:
        p = ROOT / f
        for q in ([p] if p.is_file() else sorted(p.rglob('*.js')) if p.is_dir() else []):
            t = strip(q.read_text(encoding='utf8'))
            if skip_body:   # running text uses the phone's own typeface, only headings need the web font
                t = re.sub(r'<script.*?</script>|<head>.*?</head>|<p class="(?:tx|lead rv|cap|ft-no|ft-c)".*?</p>|<span class="gd">.*?</span>|<h3>[^<]*</h3><p>.*?</p>|<small.*?</small>|(?:alt|aria-label)="[^"]*"', lambda m: re.sub(r'<p>.*?</p>', '', m.group(0)) if m.group(0).startswith('<h3') else '', t, flags=re.S)
            chars |= set(t)
    return ''.join(sorted(c for c in chars if ord(c) > 0x2E7F and c not in PUNCT)) + PUNCT

SETS = {'thu-tc-display': cjk_of(['index.html', 'assets/js/site.js'], True), 'thu-tc-games': cjk_of(FILES[1:-1])}
latin = ''.join(chr(c) for c in range(0x20, 0x7F)) + '×–—·°₂µ→←↑↓©±²³αβ−≥≤℃½…“”‘’'

def run(*a): subprocess.run([sys.executable, '-m', *a], check=True)
with tempfile.TemporaryDirectory() as t:
    v = f'{t}/tc.ttf'
    run('fontTools.varLib.instancer', str(SRC / 'NotoSansTC_wght.ttf'), 'wght=500:900', '-o', v, '-q')
    for name, text in SETS.items():
        run('fontTools.subset', v, f'--text={text}', '--flavor=woff2', '--layout-features=', f'--output-file={OUT}/{name}.woff2')
        print(name, len(text), 'characters')
    run('fontTools.subset', str(SRC / 'Archivo_wdth,wght.ttf'), f'--text={latin}', '--flavor=woff2', '--layout-features=kern,tnum,lnum,liga', f'--output-file={OUT}/thu-latin.woff2')
for f in sorted(OUT.glob('*.woff2')): print(f.name, f.stat().st_size)
