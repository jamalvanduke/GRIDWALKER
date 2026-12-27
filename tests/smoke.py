"""Plays the main paths in a phone-sized browser. Run: python3 tests/smoke.py"""
import functools, http.server, pathlib, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f"http://localhost:{server.server_port}/index.html"
errors = []

with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"])
    def page(**k):
        cx = b.new_context(viewport={"width": 390, "height": 700}, **k)
        pg = cx.new_page(); pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(400); return cx, pg

    # Walk to a Hexling, skip the search, debug it, receive Bits
    cx, pg = page()
    pg.mouse.click(351, 329); pg.wait_for_selector("#ar.on"); pg.click("#aSkip")
    pg.evaluate("()=>{const B=gridwalkers.B;B.en.forEach(e=>{e.hp=1;e.st=9});B.p.c=B.en[0].c;gridwalkers.held.shot=1}")
    pg.wait_for_selector("#res.on"); assert "debugged" in pg.inner_text("#rt")
    assert pg.evaluate("gridwalkers.S.bits.conelet") >= 9
    pg.click("#rb"); print("ok  walk, battle, Bits")

    # Forge, then upgrade
    pg.evaluate("gridwalkers.S.bits.conelet=80"); pg.click("#bAlb")
    pg.click("#beasts [data-k=conelet][data-a=forge]"); pg.click("#beasts [data-k=conelet][data-a=up]")
    assert pg.evaluate("[gridwalkers.S.bits.conelet,gridwalkers.S.own.conelet,gridwalkers.S.lv.conelet]") == [0, 1, 2]
    pg.reload(); assert pg.evaluate("gridwalkers.S.lv.conelet") == 2
    cx.close(); print("ok  forge, upgrade, save")

    # Camera runs in the encounter and stops on the map
    cx, pg = page(permissions=["camera"])
    pg.click("#bAR"); pg.wait_for_function("document.getElementById('tip').textContent.startsWith('AR camera on')")
    pg.mouse.click(351, 329); pg.wait_for_selector("#ar.on"); pg.wait_for_function("document.getElementById('vid').videoWidth>0")
    pg.click("#aBack"); assert pg.evaluate("document.getElementById('vid').srcObject===null")
    cx.close(); print("ok  camera")

    # 40 m north is two tiles up
    at = lambda m: {"latitude": -33.9 + m / 110574, "longitude": 18.5, "accuracy": 8}
    cx, pg = page(permissions=["geolocation"], geolocation=at(0))
    pg.click("#bGPS"); pg.wait_for_timeout(600)
    for m in (10, 20, 30, 40): cx.set_geolocation(at(m)); pg.wait_for_timeout(500)
    pg.wait_for_timeout(800); assert pg.evaluate("[gridwalkers.W.x,gridwalkers.W.y]") == [20, 18]
    cx.close(); print("ok  GPS")
    b.close()
assert not errors, errors
print("All passed")
