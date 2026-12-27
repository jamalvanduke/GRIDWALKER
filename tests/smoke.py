"""Plays the main paths in a phone-sized browser. Run: python3 tests/smoke.py"""
import functools, http.server, pathlib, subprocess, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f"http://localhost:{server.server_port}/index.html"
errors = []
# a player who has already made a courier, so tests start on the map
RETURNING = """if(!localStorage.gridwalkers)localStorage.gridwalkers='{"v":1,"hero":{"name":"Wren"}}'"""

with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"])
    def page(**k):
        cx = b.new_context(viewport={"width": 390, "height": 700}, **k)
        cx.add_init_script(RETURNING)
        pg = cx.new_page(); pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(400); return cx, pg

    # A new player makes a courier, then fits a part won in battle
    cx = b.new_context(viewport={"width": 390, "height": 700}); pg = cx.new_page(); pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(URL); pg.wait_for_selector("#hero.on"); pg.fill("#hname", "Ada"); pg.click("#heroOpts [data-v=spikes]"); pg.click("#heroDone")
    pg.wait_for_selector("#map.on"); assert pg.evaluate("[gridwalkers.S.hero.name,gridwalkers.S.hero.style]") == ["Ada", "spikes"]
    pg.evaluate("gridwalkers.startFight({kind:'mob',k:'conelet',x:22,y:20})")
    pg.evaluate("()=>{const B=gridwalkers.B;B.en.forEach(e=>{e.hp=1;e.st=9});B.p.c=B.en[0].c;gridwalkers.held.shot=1}")
    pg.wait_for_selector("#res.on"); assert "New robot part" in pg.inner_text("#rp"); pg.click("#rb")
    pg.click("#bAlb"); pg.wait_for_function("document.querySelector('#beasts img.painted')?.naturalWidth>0"); pg.click("#alb .back")
    pg.click("#bGarage"); pg.click("#slots [data-set=conelet]")
    assert "conelet" in pg.evaluate("Object.values(gridwalkers.S.parts)"); cx.close(); print("ok  courier, part drop, garage")

    # Walk to a Hexling, skip the search, debug it, receive Bits
    cx, pg = page()
    pg.mouse.click(351, 329); pg.wait_for_selector("#ar.on"); pg.click("#aSkip"); pg.wait_for_function("gridwalkers.B")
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
    # real streets: the map service is faked, so nothing leaves the machine
    lat0, lon0 = -33.90087, 18.50093                      # not round, so it must not appear in the request
    cx, pg = page(permissions=["geolocation"], geolocation={"latitude": lat0, "longitude": lon0, "accuracy": 8})
    def way(tags, *pts): return {"type": "way", "tags": tags, "geometry": [{"lat": lat0 + n / 111320, "lon": lon0 + e / 92000} for e, n in pts]}
    town = {"elements": [way({"highway": "residential"}, (-400, 0), (400, 0)), way({"highway": "footway"}, (0, -400), (0, 400))]}
    sent = []
    def overpass(route): sent.append(route.request.post_data); route.fulfill(json=town, headers={"Access-Control-Allow-Origin": "*"})
    pg.route("https://overpass-api.de/**", overpass)
    pg.click("#bStreets"); assert "OpenStreetMap" in pg.inner_text("#tip") and not sent
    pg.click("#bStreets"); pg.click("#bGPS"); pg.wait_for_selector("#osm:not([hidden])")
    assert len(sent) == 1 and "33.90087" not in sent[0] and "18.50093" not in sent[0]
    pg.click("#bStreets"); assert pg.is_hidden("#osm"); cx.close(); print("ok  real streets")
    # Capture Chip tames a dazed Hexling and gives its chip; walking unlocks the Chip Trader
    cx, pg = page()
    pg.evaluate("gridwalkers.startFight({kind:'mob',k:'conelet',x:22,y:20})")
    pg.evaluate("()=>{const B=gridwalkers.B;B.p.ch=6;B.en[0].hp=1;B.en[0].st=9;B.p.c=B.en[0].c;gridwalkers.capture()}")
    pg.wait_for_selector("#res.on"); assert "tamed" in pg.inner_text("#rt")
    assert pg.evaluate("gridwalkers.S.own.conelet") == 1; pg.click("#rb")
    pg.evaluate("()=>{gridwalkers.walked(600);gridwalkers.S.own.dart=4}")
    pg.wait_for_timeout(300); assert pg.evaluate("gridwalkers.S.traderUntil>Date.now()&&gridwalkers.S.energy==100")
    pg.click("#bBook"); assert pg.locator("#deck button").count() == 6; cx.close(); print("ok  capture, travel rewards")
    # two players duel through the local server until one of them wins
    port = 8231
    srv = subprocess.Popen(["node", str(ROOT / "tools" / "serve.js"), str(port)], stdout=subprocess.PIPE, text=True)
    try:
        srv.stdout.readline()
        def player():
            cx = b.new_context(viewport={"width": 844, "height": 390}); cx.add_init_script(RETURNING); pg = cx.new_page()
            pg.on("pageerror", lambda e: errors.append(str(e)))
            pg.goto(f"http://localhost:{port}"); pg.wait_for_selector("#bDuel:visible")
            pg.click("#bDuel"); pg.fill("#room", "smoke"); pg.click("#join"); return pg
        one, two = player(), player()
        for pg in (one, two): pg.wait_for_function("gridwalkers.B&&gridwalkers.B.duel")
        one.keyboard.down(" ")
        for pg in (one, two): pg.wait_for_selector("#res.on", timeout=45000)
        assert "won" in one.inner_text("#rt") and "lost" in two.inner_text("#rt")
        print("ok  duel")
    finally:
        srv.terminate()
    b.close()
assert not errors, errors
print("All passed")
