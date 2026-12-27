"""Draws the Android launcher icons: python tools/icon.py (needs playwright and pillow)."""
import io, pathlib
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
RES = pathlib.Path(__file__).parent.parent / "android-app/res"
G = '<path d="M80 11H26L11 26V74L26 89H69V55H42" fill="none" stroke-miterlimit="6" stroke-width="%s" %s/>'
depth = "".join(f'<g transform="translate({k*.75} {k*.95})">{G % (24.5, f"""stroke="{c}" """)}</g>' for k, c in
                [(i, "#070d1a" if i > 9 else "#16294a" if i > 2 else "#3d6ba3") for i in range(11, 0, -1)])
wave = "M-20 53" + "".join(f"q9 {-4 if i % 3 == 0 else 6} 18 0" for i in range(8)) + "V120H-20Z"
DEFS = """<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#5d8db5"/><stop offset=".45" stop-color="#a9cde6"/><stop offset="1" stop-color="#fbfeff"/></linearGradient>
<linearGradient id="l" x2="0" y2="1"><stop stop-color="#39404d"/><stop offset=".45" stop-color="#7d8698"/><stop offset="1" stop-color="#e6edf6"/></linearGradient>
<linearGradient id="b" x2="0" y2="1"><stop stop-color="#0a1730"/><stop offset=".6" stop-color="#12386a"/><stop offset="1" stop-color="#071022"/></linearGradient>
<radialGradient id="g"><stop stop-color="#fff"/><stop offset=".25" stop-color="#7fd0ff" stop-opacity=".8"/><stop offset="1" stop-color="#3f8fff" stop-opacity="0"/></radialGradient>
<radialGradient id="h"><stop stop-color="#4fb8ff" stop-opacity=".55"/><stop offset="1" stop-color="#4fb8ff" stop-opacity="0"/></radialGradient>
<mask id="m" maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="140">""" + G % (22, 'stroke="#fff"') + "</mask></defs>"
LETTER = f'<g transform="translate(53 53) scale(.45) skewX(-9) translate(-45 -50)">{depth}{G % (25, """stroke="#eef8ff" """)}<g mask="url(#m)"><rect x="-20" y="-1" width="140" height="60" fill="url(#s)"/><path d="{wave}" fill="url(#l)"/></g></g><circle cx="67" cy="33" r="6.5" fill="url(#g)"/><path d="M56 33L67 32.4L78 33L67 33.6ZM67 26.5L67.6 33L67 39.5L66.4 33Z" fill="#fff"/>'
# the battle grid: your blue half, the red half, and the bright line between them
def line(x1, y1, x2, y2, c, w=.9): return f'<path d="M{x1} {y1}L{x2} {y2}" stroke="{c}" stroke-width="{w}"/>'
floor = "".join(line(54 + i * 7, 64, 54 + i * 26, 112, "#3fc8ff" if i < 0 else "#ff4a5e") for i in range(-7, 8) if i)
floor += "".join(line(-10, y, 54, y, "#3fc8ff") + line(54, y, 118, y, "#ff4a5e") for y in (64, 69, 76.5, 88, 104)) + line(54, 64, 54, 112, "#f4f0ff", 2)
BACK = f'<rect width="108" height="108" fill="url(#b)"/><g opacity=".8">{floor}</g><circle cx="54" cy="56" r="50" fill="url(#h)"/>'
svg = lambda body, view, px: f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}" width="{px}" height="{px}">{DEFS}{body}</svg>'
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 1080, "height": 1080})
    def shot(body, view):
        pg.set_content(f'<style>*{{margin:0}}svg{{display:block}}</style>{svg(body, view, 1080)}')
        return Image.open(io.BytesIO(pg.screenshot(omit_background=True))).convert("RGBA")
    # the launcher adds only a plain colour behind an adaptive icon, so the grid is part of the foreground
    fore = shot(BACK + LETTER, "0 0 108 108"); full = shot(BACK + LETTER, "18 18 72 72"); b.close()
def cut(im, radius):
    m = Image.new("L", im.size); ImageDraw.Draw(m).rounded_rectangle([0, 0, im.width - 1, im.height - 1], radius, fill=255)
    out = im.copy(); out.putalpha(m); return out
for name, k in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
    d = RES / f"mipmap-{name}"
    for f, im, dp in (("ic_launcher_foreground", fore, 108), ("ic_launcher", cut(full, 210), 48), ("ic_launcher_round", cut(full, 540), 48)):
        im.resize((int(dp * k),) * 2, Image.LANCZOS).save(d / f"{f}.png", optimize=True)
