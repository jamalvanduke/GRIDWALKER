"""Plays the main paths in a phone-sized browser. Run: python3 tests/smoke.py"""
import functools, http.server, pathlib, socket, subprocess, threading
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

# Weakens the Hexlings and taps the blaster until the battle ends. Holding the button charges it and does not repeat.
def win(pg): pg.evaluate("""()=>{const G=gridwalkers,t=setInterval(()=>{const B=G.B;if(!B||B.over||!B.en.length){G.held.shot=0;return clearInterval(t)}
  B.en.forEach(e=>{e.hp=1;e.st=9});B.p.c=B.en[0].c;G.held.shot=!G.held.shot},140)}""")

with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"])
    def menu(pg, sel):
        if not pg.is_visible(sel): pg.click("#bMenu")
        pg.click(sel)
    def page(**k):
        cx = b.new_context(viewport={"width": 390, "height": 700}, **k)
        cx.add_init_script(RETURNING)
        pg = cx.new_page(); pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(400); return cx, pg

    # A new player makes a courier, then fits a part won in battle
    cx = b.new_context(viewport={"width": 390, "height": 700}); pg = cx.new_page(); pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(URL); pg.wait_for_selector("#hero.on"); pg.fill("#hname", "Ada"); pg.click("#heroOpts [data-v=chloe]"); pg.click("#heroDone")
    assert pg.is_visible("#coach"); pg.click("#coachOk")
    pg.wait_for_selector("#map.on"); assert pg.evaluate("[gridwalkers.S.hero.name,gridwalkers.S.hero.model]") == ["Ada", "chloe"]
    pg.evaluate("gridwalkers.startFight({kind:'mob',k:'hexwall',x:22,y:20})")
    pg.wait_for_selector("#coach:not([hidden])"); pg.click("#coachOk")
    # the Ultima button shows its meter, and fires once full
    assert "Full Throttle" in pg.inner_text("#ult") and "0%" in pg.inner_text("#ult")
    pg.evaluate("gridwalkers.B.p.um=1"); pg.wait_for_selector("#ult.ready"); pg.click("#ult")
    pg.wait_for_function("gridwalkers.B.p.haste>0&&gridwalkers.B.p.um<1")
    win(pg)
    pg.wait_for_selector("#res.on"); assert "New Digitar part" in pg.inner_text("#rp") and "New Ultima: Second Wind" in pg.inner_text("#rp"); pg.click("#rb")
    menu(pg, "#bAlb"); pg.wait_for_function("document.querySelector('#beasts img.painted')?.naturalWidth>0"); pg.click("#alb .back")
    menu(pg, "#bGarage"); pg.click("#frames [data-frame=voltpup]"); assert pg.evaluate("gridwalkers.S.frame") == "voltpup"; pg.click("#slots [data-set=hexwall]")
    assert "hexwall" in pg.evaluate("Object.values(gridwalkers.S.parts)")
    # the body's own Ultima, a won one, and one still locked
    assert pg.get_attribute("#ultimas [data-ult='']", "aria-pressed") == "true" and "Live Wire" in pg.inner_text("#ultimas [data-ult='']")
    assert pg.is_disabled("#ultimas [data-ult=encore]"); pg.click("#ultimas [data-ult=secondwind]"); assert pg.evaluate("gridwalkers.S.ult") == "secondwind"
    cx.close(); print("ok  courier, part drop, garage, Ultima")

    # A save from before the five couriers still loads, armour model and all
    cx = b.new_context(viewport={"width": 390, "height": 700}); cx.add_init_script("""if(!localStorage.gridwalkers)localStorage.gridwalkers='{"v":1,"xp":30,"hero":{"name":"Old","model":"strider","coat":"#ffb52e","skin":"#c98a63"}}'""")
    pg = cx.new_page(); pg.on("pageerror", lambda e: errors.append(str(e))); pg.goto(URL); pg.wait_for_selector("#map.on"); pg.wait_for_timeout(400)
    assert pg.evaluate("[gridwalkers.S.hero.name,gridwalkers.S.xp]") == ["Old", 30]
    pg.click("#ava"); pg.wait_for_selector("#hero.on"); assert pg.evaluate("document.querySelector('#heroOpts [data-k=model][aria-pressed=true]').dataset.v") == "chloe"
    pg.click("#heroDone"); pg.wait_for_selector("#map.on"); assert pg.evaluate("gridwalkers.S.hero.model") == "chloe"; cx.close(); print("ok  old save")

    # Walk to a Hexling, skip the search, debug it, receive Bits
    cx, pg = page()
    pg.wait_for_timeout(200); pg.mouse.click(*pg.evaluate("gridwalkers.screenOf(22,20).slice(0,2)")); pg.wait_for_selector("#ar.on"); pg.click("#aSkip"); pg.wait_for_function("gridwalkers.B")
    win(pg)
    pg.wait_for_selector("#res.on"); assert "deleted" in pg.inner_text("#rt").lower()
    assert pg.evaluate("gridwalkers.S.bits.hexwall") >= 9
    pg.click("#rb"); print("ok  walk, battle, Bits")

    # Forge, then upgrade
    pg.evaluate("gridwalkers.S.bits.hexwall=80"); menu(pg, "#bAlb")
    pg.click("#beasts [data-k=hexwall][data-a=forge]"); pg.click("#beasts [data-k=hexwall][data-a=up]")
    assert pg.evaluate("[gridwalkers.S.bits.hexwall,gridwalkers.S.own.hexwall,gridwalkers.S.lv.hexwall]") == [0, 1, 2]
    pg.reload(); assert pg.evaluate("gridwalkers.S.lv.hexwall") == 2
    cx.close(); print("ok  forge, upgrade, save")

    # Camera runs in the encounter and stops on the map
    cx, pg = page(permissions=["camera"])
    menu(pg, "#bAR"); pg.wait_for_function("document.getElementById('tip').textContent.startsWith('AR camera on')")
    pg.wait_for_timeout(200); pg.mouse.click(*pg.evaluate("gridwalkers.screenOf(22,20).slice(0,2)")); pg.wait_for_selector("#ar.on"); pg.wait_for_function("document.getElementById('vid').videoWidth>0")
    pg.click("#aBack"); assert pg.evaluate("document.getElementById('vid').srcObject===null")
    cx.close(); print("ok  camera")

    # 40 m north is two tiles up
    at = lambda m: {"latitude": -33.9 + m / 110574, "longitude": 18.5, "accuracy": 8}
    cx, pg = page(permissions=["geolocation"], geolocation=at(0))
    menu(pg, "#bGPS"); pg.wait_for_timeout(600)
    before = pg.evaluate("gridwalkers.S.m || 0")
    for m in (10, 20, 30, 40): pg.wait_for_timeout(3000); cx.set_geolocation(at(m))  # walking pace
    pg.wait_for_timeout(800); assert pg.evaluate("[gridwalkers.W.x,gridwalkers.W.y]") == [20, 18]
    walked = pg.evaluate("gridwalkers.S.m || 0"); assert walked - before >= 35
    cx.set_geolocation(at(140)); pg.wait_for_timeout(800)  # 100 m in a moment: a car
    assert pg.evaluate("gridwalkers.S.m || 0") == walked
    cx.close(); print("ok  GPS")
    # real streets: the map service is faked, so nothing leaves the machine
    lat0, lon0 = -33.90087, 18.50093                      # not round, so it must not appear in the request
    cx, pg = page(permissions=["geolocation"], geolocation={"latitude": lat0, "longitude": lon0, "accuracy": 8})
    def way(tags, *pts): return {"type": "way", "tags": tags, "geometry": [{"lat": lat0 + n / 111320, "lon": lon0 + e / 92000} for e, n in pts]}
    town = {"elements": [way({"highway": "residential"}, (-400, 0), (400, 0)), way({"highway": "footway"}, (0, -400), (0, 400))]}
    sent = []
    def overpass(route): sent.append(route.request.post_data); route.fulfill(json=town, headers={"Access-Control-Allow-Origin": "*"})
    pg.route("https://overpass-api.de/**", overpass)
    menu(pg, "#bStreets"); assert "OpenStreetMap" in pg.inner_text("#tip") and not sent
    menu(pg, "#bStreets"); menu(pg, "#bGPS"); pg.wait_for_selector("#osm:not([hidden])")
    assert len(sent) == 1 and "33.90087" not in sent[0] and "18.50093" not in sent[0]
    menu(pg, "#bStreets"); assert pg.is_hidden("#osm"); cx.close(); print("ok  real streets")
    # joining Wi-Fi while GPS is on leaves a Terminal there; jacking in fills the energy
    cx, pg = page(permissions=["geolocation"], geolocation={"latitude": -33.90087, "longitude": 18.50093, "accuracy": 5})
    pg.evaluate("Object.defineProperty(navigator,'connection',{configurable:true,value:{type:'wifi'}})")
    menu(pg, "#bGPS"); pg.wait_for_function("gridwalkers.S.terms?.length==1")
    pg.evaluate("(()=>{const W=gridwalkers.W;gridwalkers.walkTo(W.x,W.y,{kind:'term',x:W.x,y:W.y,ref:gridwalkers.S.terms[0]})})()")
    pg.wait_for_function("gridwalkers.S.energy==100&&gridwalkers.S.terms[0].cd>Date.now()"); cx.close(); print("ok  wi-fi terminal")
    # live map: the compass turns it, and the AR view shows things in their real directions
    cx, pg = page(permissions=["camera"])
    pg.evaluate("dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute',{alpha:270,beta:0,gamma:0,absolute:true}))")
    pg.wait_for_function("Math.abs(gridwalkers.VIEW.th-90)<1")
    east = pg.evaluate("gridwalkers.screenOf(gridwalkers.W.x+2,gridwalkers.W.y)"); me = pg.evaluate("gridwalkers.screenOf(gridwalkers.W.x,gridwalkers.W.y)")
    assert east[1] < me[1] - 30 and abs(east[0] - me[0]) < 5        # facing east, east is straight ahead
    pg.click("#bView"); pg.wait_for_function("document.body.classList.contains('cam')")
    pg.wait_for_timeout(300); pg.click("#bView"); assert pg.evaluate("!document.body.classList.contains('cam')"); cx.close(); print("ok  compass and AR view")
    # a Signal Post: walk up, spin, collect
    cx, pg = page()
    before = pg.evaluate("Object.values(gridwalkers.S.own).reduce((a,b)=>a+b,0)")
    pg.evaluate("gridwalkers.walkTo(18,20,{kind:'kiosk',x:18,y:20,cd:0})"); pg.wait_for_selector("#stop.on", timeout=15000)
    pg.click("#disc"); assert pg.evaluate("Object.values(gridwalkers.S.own).reduce((a,b)=>a+b,0)") > before
    assert pg.is_disabled("#disc"); cx.close(); print("ok  signal post")
    # a Workshop trades and forges; a Relay Vault is three battles in a row
    cx, pg = page()
    pg.evaluate("gridwalkers.S.bits.hexwall=40; gridwalkers.walkTo(16,22,{kind:'shop',x:16,y:22})"); pg.wait_for_selector("#trade.on", timeout=15000)
    assert pg.inner_text("#th") == "Workshop" and pg.is_hidden("#trare")
    pg.click("#forge [data-k=hexwall]"); assert pg.evaluate("gridwalkers.S.own.hexwall") == 1; pg.click("#trade .back")
    pg.evaluate("gridwalkers.walkTo(24,18,{kind:'vault',x:24,y:18,cd:0})"); pg.wait_for_selector("#vault.on", timeout=25000); pg.click("#venter")
    for n in (1, 2, 3):
        pg.wait_for_selector("#fight.on")
        win(pg)
        pg.wait_for_selector("#res.on", timeout=30000); text = pg.inner_text("#rp"); pg.click("#rb")
    assert "Vault cleared" in text and pg.is_visible("#mc"); cx.close(); print("ok  workshop, relay vault")
    # Leaving a battle takes two taps, counts as a loss and keeps the Hexling
    cx, pg = page()
    pg.evaluate("gridwalkers.startFight(gridwalkers.W.mobs[0])"); pg.wait_for_selector("#fight.on"); n = pg.evaluate("[gridwalkers.W.mobs.length,gridwalkers.S.wins]")
    pg.click("#quit"); pg.wait_for_function("document.querySelector('#quit').textContent=='Tap again to leave'"); assert pg.evaluate("!!gridwalkers.B")
    pg.click("#quit"); pg.wait_for_selector("#res.on"); assert "left the battle" in pg.inner_text("#rt")
    pg.click("#rb"); assert pg.is_visible("#mc") and pg.evaluate("[gridwalkers.W.mobs.length,gridwalkers.S.wins]") == n; cx.close(); print("ok  leave a battle")
    # Capture Chip tames a dazed Hexling and gives its chip; walking unlocks the Chip Trader
    cx, pg = page()
    pg.evaluate("gridwalkers.startFight({kind:'mob',k:'hexwall',x:22,y:20})")
    pg.evaluate("()=>{const t=setInterval(()=>{const B=gridwalkers.B;if(!B||B.over||!B.en.length)return clearInterval(t);B.p.ch=6;B.en[0].hp=1;B.en[0].st=9;B.p.c=B.en[0].c;gridwalkers.capture()},300)}")  # it can break free
    pg.wait_for_selector("#lock:not([hidden])", timeout=10000)
    pg.evaluate("()=>{setInterval(()=>{const s=gridwalkers.lock.state;if(s&&!s.resting&&s.t>.9)gridwalkers.lock.tap()},100)}")
    pg.wait_for_selector("#res.on"); assert "debugged" in pg.inner_text("#rt").lower()
    assert pg.evaluate("gridwalkers.S.own.hexwall") == 1; pg.click("#rb")
    pg.evaluate("()=>{gridwalkers.walked(600);gridwalkers.S.own.dart=4}")
    pg.wait_for_timeout(300); assert pg.evaluate("gridwalkers.S.traderUntil>Date.now()&&gridwalkers.S.energy==100")
    menu(pg, "#bBook"); assert 8 <= pg.evaluate("gridwalkers.S.deck.length") <= 12 and pg.locator("#deck button").count() >= 5; cx.close(); print("ok  capture, travel rewards")
    # a Relay Vault is also a way into a network: play the whole Sluice on screen, reloading halfway
    cx, pg = page()
    pg.evaluate("gridwalkers.walkTo(24,18,{kind:'vault',x:24,y:18,cd:0})"); pg.wait_for_selector("#vault.on", timeout=25000); pg.click("#vnet")
    def walk(*rooms):
        for room in rooms:
            pg.click(f"#net [data-go={room}]")
            if pg.is_visible("#netFight"):
                pg.click("#netFight"); pg.wait_for_selector("#fight.on"); win(pg)
                pg.wait_for_selector("#res.on", timeout=30000); pg.click("#rb"); pg.wait_for_selector("#net.on")
    walk("intake", "spillway"); assert "needs a key" in pg.inner_text("#net .note")
    walk("pump", "valve", "pump", "intake", "spillway", "control"); pg.click("#netSwitch"); walk("spillway", "gallery")
    pg.reload(); assert pg.evaluate("gridwalkers.S.net.sluice.at") == "gallery"
    pg.evaluate("gridwalkers.walkTo(24,18,{kind:'vault',x:24,y:18,cd:0})"); pg.wait_for_selector("#vault.on", timeout=25000); pg.click("#vnet")
    walk("overflow", "gallery", "pipe", "sump", "pump", "intake", "spillway", "gallery", "weir", "floodgate")
    assert pg.evaluate("gridwalkers.S.net.sluice.done") and "Network cleared" in pg.inner_text("#net .note")
    assert pg.evaluate("[gridwalkers.S.own.gust,gridwalkers.S.own.hexwall]") == [2, 1]  # a starter has one gust already
    pg.click("#netLeave"); pg.wait_for_selector("#map.on"); cx.close(); print("ok  network")
    # The 3D battle. A software renderer gets the flat battle instead: its frames take seconds and can crash the tab.
    cx, pg = page()
    pg.evaluate("gridwalkers.startFight({kind:'mob',k:'hexwall',x:22,y:20})"); pg.wait_for_selector("#fight.on"); pg.wait_for_timeout(1500)
    soft = pg.evaluate("(()=>{const g=document.createElement('canvas').getContext('webgl2'),i=g&&g.getExtension('WEBGL_debug_renderer_info');return !g||/swiftshader|llvmpipe|software|basic render/i.test(g.getParameter(i.UNMASKED_RENDERER_WEBGL))})()")
    assert pg.is_hidden("#b3") == soft and pg.evaluate("!gridwalkers.deep") == soft
    cx.close(); print("ok  flat battle on a software renderer" if soft else "ok  3D battle on the graphics chip")
    # ...so the 3D battle is also forced once, in a browser of its own, to keep its code under test
    b3 = p.chromium.launch(); cx = b3.new_context(viewport={"width": 844, "height": 390}); cx.add_init_script(RETURNING + ";localStorage.setItem('gridwalkers-3d','1')")
    pg = cx.new_page(); pg.on("pageerror", lambda e: errors.append(str(e))); pg.goto(URL); pg.wait_for_function("window.gridwalkers&&gridwalkers.deep", timeout=30000)
    pg.evaluate("gridwalkers.startFight({kind:'mob',k:'hexecho',x:22,y:20})"); pg.wait_for_selector("#fight.deep", timeout=30000)
    assert pg.is_visible("#b3")
    win(pg)
    pg.wait_for_selector("#res.on", timeout=90000); b3.close(); print("ok  3D battle")
    # two players duel through the local server until one of them wins
    with socket.socket() as free: free.bind(("127.0.0.1", 0)); port = free.getsockname()[1]  # so two test runs never share a room
    srv = subprocess.Popen(["node", str(ROOT / "tools" / "serve.js"), str(port)], stdout=subprocess.PIPE, text=True)
    try:
        assert srv.stdout.readline(), "the duel server did not start"
        def player():
            cx = b.new_context(viewport={"width": 844, "height": 390}); cx.add_init_script(RETURNING); pg = cx.new_page()
            pg.on("pageerror", lambda e: errors.append(str(e)))
            pg.goto(f"http://localhost:{port}"); pg.wait_for_selector("#bDuel:not([hidden])", state="attached")
            menu(pg, "#bDuel"); pg.fill("#room", "smoke"); pg.click("#join"); return pg
        one, two = player(), player()
        for pg in (one, two): pg.wait_for_function("gridwalkers.B&&gridwalkers.B.duel")
        one.evaluate("setInterval(()=>gridwalkers.held.shot=!gridwalkers.held.shot,140)")  # taps the blaster
        one.wait_for_selector("#ult.ready", timeout=45000); one.click("#ult")  # and fires the Ultima once it has charged
        for pg in (one, two): pg.wait_for_function("!gridwalkers.B||gridwalkers.B.fx.some(f=>f.ult)", timeout=5000)
        for pg in (one, two): pg.wait_for_selector("#res.on", timeout=45000)
        assert "won" in one.inner_text("#rt").lower() and "lost" in two.inner_text("#rt").lower()
        print("ok  duel")
    finally:
        srv.terminate()
    b.close()
assert not errors, errors
print("All passed")
