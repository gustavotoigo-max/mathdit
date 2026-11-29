#!/usr/bin/env python3
"""Monta o app em dist/: um index.html com tudo embutido + arquivos do PWA."""
import base64, os, shutil
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
DIST = os.path.join(ROOT, 'dist')
NM = os.path.join(ROOT, '..', 'libs', 'node_modules')

def rd(p): return open(p, encoding='utf-8').read()
def safe(js): return js.replace('</script', '<\\/script').replace('\ufffd', '\\ufffd')

FONTS = [
    ('NRoboto', 400, 'normal', '@fontsource/roboto/files/roboto-latin-400-normal.woff2'),
    ('NRoboto', 700, 'normal', '@fontsource/roboto/files/roboto-latin-700-normal.woff2'),
    ('NRoboto', 400, 'italic', '@fontsource/roboto/files/roboto-latin-400-italic.woff2'),
    ('NMerri', 400, 'normal', '@fontsource/merriweather/files/merriweather-latin-400-normal.woff2'),
    ('NMerri', 700, 'normal', '@fontsource/merriweather/files/merriweather-latin-700-normal.woff2'),
    ('NCaveat', 400, 'normal', '@fontsource/caveat/files/caveat-latin-400-normal.woff2'),
    ('NCaveat', 700, 'normal', '@fontsource/caveat/files/caveat-latin-700-normal.woff2'),
    ('NMarker', 400, 'normal', '@fontsource/permanent-marker/files/permanent-marker-latin-400-normal.woff2'),
    ('NDancing', 400, 'normal', '@fontsource/dancing-script/files/dancing-script-latin-400-normal.woff2'),
    ('NMono', 400, 'normal', '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2'),
]
font_css = ''
for fam, w, st, path in FONTS:
    b64 = base64.b64encode(open(os.path.join(NM, path), 'rb').read()).decode()
    font_css += f"@font-face{{font-family:'{fam}';font-weight:{w};font-style:{st};font-display:swap;src:url(data:font/woff2;base64,{b64}) format('woff2')}}\n"

html = rd(os.path.join(SRC, 'index.html'))
html = html.replace('/*__FONTS__*/', font_css)
html = html.replace('/*__PDFJS__*/', safe(rd(os.path.join(NM, 'pdfjs-dist/build/pdf.min.js'))))
html = html.replace('/*__PDFWORKER__*/', safe(rd(os.path.join(NM, 'pdfjs-dist/build/pdf.worker.min.js'))))
html = html.replace('/*__PDFLIB__*/', safe(rd(os.path.join(NM, 'pdf-lib/dist/pdf-lib.min.js'))))
html = html.replace('/*__MATHJAX__*/', safe(rd(os.path.join(NM, 'mathjax/es5/tex-svg-full.js'))))
app = rd(os.path.join(SRC, 'app.js')).replace('/*__PANELS__*/', rd(os.path.join(SRC, 'panels.js')))
html = html.replace('/*__APP__*/', safe(app))

os.makedirs(DIST, exist_ok=True)
open(os.path.join(DIST, 'index.html'), 'w', encoding='utf-8').write(html)
for f in ('sw.js', 'manifest.webmanifest', 'solver-worker.js', 'solver.py'):
    shutil.copy(os.path.join(SRC, f), os.path.join(DIST, f))

# Motor matemático (Pyodide + SymPy)
PY = os.path.join(DIST, 'py'); os.makedirs(PY, exist_ok=True)
for f in ('pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'):
    shutil.copy(os.path.join(NM, 'pyodide', f), os.path.join(PY, f))
WH = os.path.join(ROOT, '..', 'wheels')
for f in ('mpmath-1.3.0-py3-none-any.whl', 'sympy-1.14.0-py3-none-any.whl', 'antlr4_python3_runtime-4.11.1-py3-none-any.whl'):
    shutil.copy(os.path.join(WH, f), os.path.join(PY, f))

# Ícones
def icon(size, maskable=False):
    S = 4 * size
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    bg = (23, 25, 30, 255)
    if maskable: d.rectangle([0, 0, S, S], fill=bg); k = 0.62
    else: d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=bg); k = 0.78
    u = S * k / 84; ox = (S - 84 * u) / 2; oy = (S - 84 * u) / 2
    P = lambda x, y: (ox + x * u, oy + y * u)
    d.rounded_rectangle([*P(14, 6), *P(66, 74)], radius=int(6 * u), fill=(255, 255, 255, 255))
    d.polygon([P(54, 6), P(66, 18), P(54, 18)], fill=(223, 227, 232, 255))
    for (x0, y0, x1, y1, c) in [(22, 22, 52, 26, (195, 200, 207)), (22, 32, 58, 36, (195, 200, 207)), (20, 40, 60, 49, (255, 214, 10)), (22, 42.5, 56, 46.5, (154, 161, 171)), (22, 56, 48, 60, (195, 200, 207))]:
        d.rounded_rectangle([*P(x0, y0), *P(x1, y1)], radius=int(2 * u), fill=c + (255,))
    d.polygon([P(60, 50), P(74, 36), P(80, 42), P(66, 56), P(58, 58)], fill=(255, 43, 214, 255))
    return im.resize((size, size), Image.LANCZOS)

icon(192).save(os.path.join(DIST, 'icon-192.png'))
icon(512).save(os.path.join(DIST, 'icon-512.png'))
icon(512, True).save(os.path.join(DIST, 'icon-maskable.png'))
print('ok', os.path.getsize(os.path.join(DIST, 'index.html')) // 1024, 'KB')
