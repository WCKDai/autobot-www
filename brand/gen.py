"""Generates every brand asset from brand/kit.json into public/brand/<key>/:
symbol (on paper, on ink), wordmark (on paper, on ink), app icon (1024), favicon.

    python brand/gen.py          (needs fonttools and brotli: pip install fonttools brotli)
"""
import json, os, shutil
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
kit = json.load(open(os.path.join(ROOT, "brand/kit.json")))
N = kit["neutrals"]
font = instancer.instantiateVariableFont(TTFont(os.path.join(ROOT, "public/fonts/jetbrains-mono-latin.woff2")), {"wght": 560})
gs, cmap, upm = font.getGlyphSet(), font.getBestCmap(), font["head"].unitsPerEm

def text_path(text, x0, base, size=30.0):
    sc, pen, x = size / upm, SVGPathPen(gs), x0
    for ch in text:
        g = cmap[ord(ch)]
        gs[g].draw(TransformPen(pen, (sc, 0, 0, -sc, x, base)))
        x += gs[g].width * sc
    return pen.getCommands(), x

def runs(rows, px, ox, oy, fill):
    out = []
    for y, row in enumerate(rows):
        x = 0
        while x < len(row):
            if row[x] != "#":
                x += 1; continue
            x2 = x
            while x2 < len(row) and row[x2] == "#": x2 += 1
            out.append(f'<rect x="{ox + x * px:g}" y="{oy + y * px:g}" width="{(x2 - x) * px:g}" height="{px:g}" fill="{fill}"/>')
            x = x2
    return "".join(out)

def svg(w, h, body, label, view=None, rendering="crispEdges"):
    v = view or f"0 0 {w} {h}"
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{v}" role="img" aria-label="{label}" shape-rendering="{rendering}"><title>{label}</title>{body}</svg>\n'

def vector(out, b):
    """A brand with a vector `symbol` (one flat path, its own paper and ink colors) instead of its pixel glyph:
    the same files, drawn from the path. Omnie's octopus; every other brand keeps the glyph."""
    s, name = b["symbol"], b["name"].lower()
    vb = float(s["viewBox"].split()[2])
    def mark(size, x, y, fill):
        return f'<path transform="translate({x:g} {y:g}) scale({size / vb:g})" d="{s["d"]}" fill="{fill}" shape-rendering="geometricPrecision"/>'
    for mode, col, ink in (("paper", s["paper"], N["ink"]), ("ink", s["ink"], N["bone"])):
        open(f"{out}/symbol-{mode}.svg", "w").write(svg(96, 96, mark(96, 0, 0, col), b["name"], rendering="geometricPrecision"))
        d, end = text_path(name, 28 + 10, 33)
        open(f"{out}/wordmark-{mode}.svg", "w").write(svg(int(end + 2), 44, mark(28, 0, 8, col) + f'<path d="{d}" fill="{ink}" shape-rendering="geometricPrecision"/>', b["name"], rendering="geometricPrecision"))
    # App icon: like the app's own, the light mark on the dark ground, flat (no gradient), full bleed.
    open(f"{out}/icon.svg", "w").write(svg(1024, 1024, f'<rect width="1024" height="1024" fill="{s["paper"]}"/>' + mark(680, 172, 172, s["ink"]), b["name"], rendering="geometricPrecision"))
    fav = (f'<style>path{{fill:{s["paper"]}}}@media (prefers-color-scheme: dark){{path{{fill:{s["ink"]}}}}}</style>'
           + mark(16, 0, 0, s["paper"]))
    open(f"{out}/favicon.svg", "w").write(svg(16, 16, fav, b["name"], rendering="geometricPrecision"))
    # Social preview: the dark ground, the mark, the name and the domain.
    og = f'<rect width="1200" height="630" fill="{s["paper"]}"/>' + mark(200, 96, 110, s["ink"])
    nd, _ = text_path(name, 96, 430, 76)
    og += f'<path d="{nd}" fill="{s["ink"]}" shape-rendering="geometricPrecision"/>'
    dd, _ = text_path(b["domain"], 96, 500, 28)
    og += f'<path d="{dd}" fill="{N["ash"]}" shape-rendering="geometricPrecision"/>'
    open(f"{out}/og.svg", "w").write(svg(1200, 630, og, b["name"], rendering="geometricPrecision"))
    # The motif, when the symbol has one (Omnie's curl): on paper and on ink, at its own proportions, 96 px tall.
    if "curl" in s:
        c = s["curl"]
        cw, ch = (float(v) for v in c["viewBox"].split()[2:])
        for mode, col in (("paper", s["paper"]), ("ink", s["ink"])):
            body = f'<path d="{c["d"]}" fill="{col}" shape-rendering="geometricPrecision"/>'
            open(f"{out}/curl-{mode}.svg", "w").write(svg(round(96 * cw / ch), 96, body, f'{b["name"]} curl', c["viewBox"], rendering="geometricPrecision"))

for key, b in kit["brands"].items():
    out = os.path.join(ROOT, "public/brand", key)
    os.makedirs(out, exist_ok=True)
    open(f"{out}/source.json", "w").write(json.dumps(b, indent=2) + "\n")
    open(f"{out}/mask.txt", "w").write("\n".join(b["glyph"]) + "\n")
    if "symbol" in b:
        vector(out, b)
        continue
    g, w = b["glyph"], len(b["glyph"][0])
    name = b["name"].lower()
    for mode, col, ink in (("paper", b["onPaper"], N["ink"]), ("ink", b["onInk"], N["bone"])):
        open(f"{out}/symbol-{mode}.svg", "w").write(svg(w * 16, 96, runs(g, 1, 0, 0, col), b["name"], f"0 0 {w} 6"))
        px, base = 4, 33
        d, end = text_path(name, w * px + 10, base)
        W = int(end + 2)
        body = runs(g, px, 0, base - 6 * px, col) + f'<path d="{d}" fill="{ink}" shape-rendering="geometricPrecision"/>'
        open(f"{out}/wordmark-{mode}.svg", "w").write(svg(W, 44, body, b["name"]))
    # App icon: the colored letter on white, one cell size for every brand so they sit together
    # (each glyph six cells tall, centered on the same line; only the widths differ).
    cell = 1024 / 12
    icon = '<rect width="1024" height="1024" fill="#FFFFFF"/>' + runs(g, cell, (1024 - w * cell) / 2, (1024 - 6 * cell) / 2, b["onPaper"])
    open(f"{out}/icon.svg", "w").write(svg(1024, 1024, icon, b["name"]))
    # Favicon: the letter on a transparent ground, its on-ink color in a dark browser.
    fx = (16 - w * 2) / 2
    fav = (f'<style>rect{{fill:{b["onPaper"]}}}@media (prefers-color-scheme: dark){{rect{{fill:{b["onInk"]}}}}}</style>'
           + runs(g, 2, fx, 2, b["onPaper"]))
    open(f"{out}/favicon.svg", "w").write(svg(16, 16, fav, b["name"]))
    # Social preview, 1200 × 630: white, the letter large, the name and the domain.
    px = 30
    og = '<rect width="1200" height="630" fill="#FFFFFF"/>' + runs(g, px, 96, 150, b["onPaper"])
    nd, _ = text_path(name, 96, 430, 76)
    og += f'<path d="{nd}" fill="{N["ink"]}" shape-rendering="geometricPrecision"/>'
    dd, _ = text_path(b["domain"], 96, 500, 28)
    og += f'<path d="{dd}" fill="{N["muted"]}" shape-rendering="geometricPrecision"/>'
    open(f"{out}/og.svg", "w").write(svg(1200, 630, og, b["name"]))
print("brand assets:", ", ".join(kit["brands"]))
for key in ("polykrom", "axit"):
    shutil.copyfile(os.path.join(ROOT, "public/brand", key, "favicon.svg"), os.path.join(ROOT, "public/projects", key + ".svg"))
web = open(os.path.join(ROOT, "brand/web.css")).read()
for key, value in kit["web"].items():
    web = web.replace("{{" + key + "}}", value)
if "{{" in web:
    raise ValueError("unresolved web token")
open(os.path.join(ROOT, "public/brand/web.css"), "w").write(web)
