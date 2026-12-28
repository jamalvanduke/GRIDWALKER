"""Plays the main paths in a phone-sized browser. Run: python3 tests/smoke.py
With no words after it, everything runs, a few scenes at a time. Name scenes to run only those: python3 tests/smoke.py gps duel"""
import functools, http.server, pathlib, socket, subprocess, sys, threading, time
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
ROOT = pathlib.Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128 # with the usual 5, a busy machine refuses some files
    def handle_error(self, request, address): # a page that closes early is no fault; printing it while the script ends could hang the script
        if not isinstance(sys.exc_info()[1], ConnectionError): super().handle_error(request, address)
URL = ""
errors = []
# a player who has already made a courier, so tests start on the map
RETURNING = """if(!localStorage.gridwalkers)localStorage.gridwalkers='{"v":1,"hero":{"name":"Wren"}}'"""

# Weakens the Hexlings and taps the blaster until the battle ends. Holding the button charges it and does not repeat.
def win(pg): pg.evaluate("""()=>{const G=gridwalkers,t=setInterval(()=>{const B=G.B;if(!B||B.over||!B.en.length){G.held.shot=0;return clearInterval(t)}
  B.en.forEach(e=>{e.hp=1;e.st=9});B.p.c=B.en[0].c;G.held.shot=!G.held.shot},140)}""")
def menu(pg, sel):
    if not pg.is_visible(sel): pg.click("#bMenu")
    pg.click(sel)

p = b = None
def new(init=RETURNING, size=(390, 700), url=None, **k):
    cx = b.new_context(viewport={"width": size[0], "height": size[1]}, **k)
    if init: cx.add_init_script(init)
    pg = cx.new_page(); pg.set_default_timeout(20000); pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(url or URL); pg.wait_for_function("window.gridwalkers"); pg.wait_for_timeout(400); return cx, pg # on a busy machine the game takes a moment to start
page = new
SCENES = {}
def scene(f): SCENES[f.__name__] = f; return f

@scene
def courier():
    # A new player makes a courier, then fits a part won in battle
    cx, pg = new(None); pg.wait_for_selector("#hero.on"); pg.fill("#hname", "Ada"); pg.click("#heroOpts [data-v=chloe]"); pg.click("#heroDone")
    pg.wait_for_selector("#coach:not([hidden])"); pg.click("#coachNo")  # no training for this one
    pg.wait_for_selector("#map.on"); assert pg.evaluate("[gridwalkers.S.hero.name,gridwalkers.S.hero.model]") == ["Ada", "chloe"]
    pg.evaluate("gridwalkers.startFight({kind:'mob',k:'hexwall',x:22,y:20})")
    pg.wait_for_selector("#coach:not([hidden])"); pg.click("#coachOk")
    # the Ultima button shows its meter, and fires once full
    assert "Full Throttle" in pg.inner_text("#ult") and "0%" in pg.inner_text("#ult")
    pg.evaluate("gridwalkers.B.p.um=1"); pg.wait_for_selector("#ult.ready"); pg.click("#ult")
    pg.wait_for_function("gridwalkers.B.p.haste>0&&gridwalkers.B.p.um<1")
    win(pg)
    pg.wait_for_selector("#res.on"); pg.wait_for_timeout(100); assert "New Digitar part" in pg.inner_text("#rp") and "New Ultima: Second Wind" in pg.inner_text("#rp"); pg.click("#rb")
    menu(pg, "#bAlb"); pg.wait_for_function("document.querySelector('#beasts img.painted')?.naturalWidth>0"); pg.click("#alb .back")
    menu(pg, "#bGarage"); pg.click("#frames [data-frame=voltpup]"); assert pg.evaluate("gridwalkers.S.frame") == "voltpup"; pg.click("#slots [data-set=hexwall]")
    assert "hexwall" in pg.evaluate("Object.values(gridwalkers.S.parts)")
    # the body's own Ultima, a won one, and one still locked
    assert pg.get_attribute("#ultimas [data-ult='']", "aria-pressed") == "true" and "Live Wire" in pg.inner_text("#ultimas [data-ult='']")
    assert pg.is_disabled("#ultimas [data-ult=encore]"); pg.click("#ultimas [data-ult=secondwind]"); assert pg.evaluate("gridwalkers.S.ult") == "secondwind"
    cx.close(); print("ok  courier, part drop, garage, Ultima")

@scene
def old_save():
    # A save from before the five couriers still loads, armour model and all
    cx, pg = new("""if(!localStorage.gridwalkers)localStorage.gridwalkers='{"v":1,"xp":30,"hero":{"name":"Old","model":"strider","coat":"#ffb52e","skin":"#c98a63"}}'""")
    pg.wait_for_selector("#map.on")
    assert pg.evaluate("[gridwalkers.S.hero.name,gridwalkers.S.xp]") == ["Old", 30]
    pg.click("#ava"); pg.wait_for_selector("#hero.on"); assert pg.evaluate("document.querySelector('#heroOpts [data-k=model][aria-pressed=true]').dataset.v") == "chloe"
    pg.click("#heroDone"); pg.wait_for_selector("#map.on"); assert pg.evaluate("gridwalkers.S.hero.model") == "chloe"; cx.close(); print("ok  old save")

@scene
def battle():
    # Walk to a Hexling, skip the search, delete it, receive Bits; then forge and upgrade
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

@scene
def camera():
    # Camera runs in the encounter and stops on the map
    cx, pg = page(permissions=["camera"])
    menu(pg, "#bAR"); pg.wait_for_function("document.getElementById('tip').textContent.startsWith('AR camera on')")
    pg.wait_for_timeout(200); pg.mouse.click(*pg.evaluate("gridwalkers.screenOf(22,20).slice(0,2)")); pg.wait_for_selector("#ar.on"); pg.wait_for_function("document.getElementById('vid').videoWidth>0")
    pg.click("#aBack"); assert pg.evaluate("document.getElementById('vid').srcObject===null")
    cx.close(); print("ok  camera")

@scene
def gps():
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

@scene
def real_streets():
    # The map service is faked, so nothing leaves the machine
    lat0, lon0 = -33.90087, 18.50093                      # not round, so it must not appear in the request
    cx, pg = page(permissions=["geolocation"], geolocation={"latitude": lat0, "longitude": lon0, "accuracy": 8})
    def way(tags, *pts): return {"type": "way", "tags": tags, "geometry": [{"lat": lat0 + n / 111320, "lon": lon0 + e / 92000} for e, n in pts]}
    town = {"elements": [way({"highway": "residential"}, (-400, 0), (400, 0)), way({"highway": "footway"}, (0, -400), (0, 400))]}
    sent = []
    def overpass(route): sent.append(route.request.post_data); route.fulfill(json=town, headers={"Access-Control-Allow-Origin": "*"})
    pg.route("https://overpass-api.de/**", overpass)
    menu(pg, "#bStreets"); assert "OpenStreetMap" in pg.inner_text("#where") and not sent
    pg.click("#whereGps"); pg.wait_for_selector("#osm:not([hidden])")
    assert len(sent) == 1 and "33.90087" not in sent[0] and "18.50093" not in sent[0]
    menu(pg, "#bStreets"); pg.click("#whereOff"); assert pg.is_hidden("#osm"); cx.close(); print("ok  real streets with GPS")

@scene
def town():
    # Real streets without GPS: pick a town, walk it, come back to it, search for another. Both services are faked.
    cx, pg = page(); sent, asked = [], []
    def overpass(route):
        q = route.request.post_data; sent.append(q)
        import re, urllib.parse
        s, w, n, e = map(float, re.search(r"\((-?[\d.]+),(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)\)", urllib.parse.unquote(q)).groups()); la, lo = (s + n) / 2, (w + e) / 2
        way = lambda *pts: {"type": "way", "tags": {"highway": "residential"}, "geometry": [{"lat": a, "lon": o} for a, o in pts]}
        route.fulfill(json={"elements": [way((la, w), (la, e)), way((s, lo), (n, lo))]}, headers={"Access-Control-Allow-Origin": "*"})
    def search(route):
        asked.append(route.request.url)
        route.fulfill(json=[{"display_name": "<img src=x onerror=alert(1)>, Overberg, South Africa", "lat": "-34.03", "lon": "19.20"}, {"display_name": "Broken", "lat": "x", "lon": None}], headers={"Access-Control-Allow-Origin": "*"})
    pg.route("https://overpass-api.de/**", overpass); pg.route("https://nominatim.openstreetmap.org/**", search)
    menu(pg, "#bStreets"); assert pg.locator("#towns button").count() >= 20 and not sent
    pg.click("#towns button >> text=Clarens"); pg.wait_for_selector("#osm:not([hidden])"); assert len(sent) == 1 and pg.is_visible("#mc")
    assert pg.evaluate("gridwalkers.S.place.n") == "Clarens" and "Clarens" in pg.inner_text("#tip") and not pg.evaluate("!!gridwalkers.gps")
    x = pg.evaluate("gridwalkers.W.x"); pg.evaluate("gridwalkers.walkTo(gridwalkers.W.x+2,gridwalkers.W.y)"); pg.wait_for_function(f"gridwalkers.W.x>={x + 2}", timeout=15000)
    # the next streets load when you stop near the edge, and what you can see stays put
    pg.evaluate("gridwalkers.walkTo(35,gridwalkers.W.y)"); pg.wait_for_function("gridwalkers.W.x>31", timeout=30000); pg.wait_for_function("Math.abs(gridwalkers.W.x-20)<8", timeout=30000); assert len(sent) == 2
    # it is still there next time, without asking again
    pg.reload(); pg.wait_for_selector("#osm:not([hidden])"); assert len(sent) == 2
    menu(pg, "#bStreets"); pg.fill("#findText", "greyton"); assert not asked; pg.click("#findForm button"); pg.wait_for_selector("#found button")
    assert len(asked) == 1 and pg.locator("#found button").count() == 1 and pg.locator("#found img").count() == 0 and "<img" in pg.inner_text("#found")
    pg.click("#found button"); pg.wait_for_function("gridwalkers.S.place.la==-34.03"); pg.wait_for_timeout(500); assert len(sent) == 3
    menu(pg, "#bStreets"); pg.click("#whereOff"); assert pg.is_hidden("#osm") and pg.evaluate("[gridwalkers.S.streets,gridwalkers.S.place]") == [0, None]
    cx.close(); print("ok  real streets without GPS")

@scene
def wifi():
    # Joining Wi-Fi while GPS is on leaves a Terminal there; jacking in fills the energy
    cx, pg = page(permissions=["geolocation"], geolocation={"latitude": -33.90087, "longitude": 18.50093, "accuracy": 5})
    pg.evaluate("Object.defineProperty(navigator,'connection',{configurable:true,value:{type:'wifi'}})")
    menu(pg, "#bGPS"); pg.wait_for_function("gridwalkers.S.terms?.length==1")
    pg.evaluate("(()=>{const W=gridwalkers.W;gridwalkers.walkTo(W.x,W.y,{kind:'term',x:W.x,y:W.y,ref:gridwalkers.S.terms[0]})})()")
    pg.wait_for_function("gridwalkers.S.energy==100&&gridwalkers.S.terms[0].cd>Date.now()"); cx.close(); print("ok  wi-fi terminal")

@scene
def compass():
    # The compass turns the live map, and the AR view shows things in their real directions
    cx, pg = page(permissions=["camera"])
    pg.evaluate("dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute',{alpha:270,beta:0,gamma:0,absolute:true}))")
    pg.wait_for_function("Math.abs(gridwalkers.VIEW.th-90)<1")
    east = pg.evaluate("gridwalkers.screenOf(gridwalkers.W.x+2,gridwalkers.W.y)"); me = pg.evaluate("gridwalkers.screenOf(gridwalkers.W.x,gridwalkers.W.y)")
    assert east[1] < me[1] - 30 and abs(east[0] - me[0]) < 5        # facing east, east is straight ahead
    pg.click("#bView"); pg.wait_for_function("document.body.classList.contains('cam')")
    pg.wait_for_timeout(300); pg.click("#bView"); assert pg.evaluate("!document.body.classList.contains('cam')"); cx.close(); print("ok  compass and AR view")

@scene
def signal_post():
    # A Data Node: walk up, spin, collect
    cx, pg = page()
    before = pg.evaluate("Object.values(gridwalkers.S.own).reduce((a,b)=>a+b,0)")
    pg.evaluate("gridwalkers.walkTo(18,20,{kind:'kiosk',x:18,y:20,cd:0})"); pg.wait_for_selector("#stop.on", timeout=15000)
    pg.click("#disc"); assert pg.evaluate("Object.values(gridwalkers.S.own).reduce((a,b)=>a+b,0)") > before
    assert pg.is_disabled("#disc"); cx.close(); print("ok  data node")

@scene
def workshop():
    # A Workshop trades and forges
    cx, pg = page()
    pg.evaluate("gridwalkers.S.bits.hexwall=40; gridwalkers.walkTo(16,22,{kind:'shop',x:16,y:22})"); pg.wait_for_selector("#trade.on", timeout=15000)
    assert pg.inner_text("#th") == "Workshop" and pg.is_hidden("#trare")
    pg.click("#forge [data-k=hexwall]"); assert pg.evaluate("gridwalkers.S.own.hexwall") == 1; pg.click("#trade .back")
    cx.close(); print("ok  workshop")

@scene
def vault():
    # A Relay Vault is three battles in a row
    cx, pg = page()
    pg.evaluate("gridwalkers.walkTo(24,18,{kind:'vault',x:24,y:18,cd:0})"); pg.wait_for_selector("#vault.on", timeout=25000); pg.click("#venter")
    for n in (1, 2, 3):
        pg.wait_for_selector("#fight.on")
        win(pg)
        pg.wait_for_selector("#res.on", timeout=30000); text = pg.inner_text("#rp"); pg.click("#rb")
    assert "Vault cleared" in text and pg.is_visible("#mc"); cx.close(); print("ok  relay vault")

@scene
def leave():
    # A battle can be paused, resumed and left. Leaving counts as a loss, keeps the Hexling and offers another try.
    cx, pg = page()
    pg.evaluate("gridwalkers.startFight(gridwalkers.W.mobs[0])"); pg.wait_for_selector("#fight.on"); n = pg.evaluate("[gridwalkers.W.mobs.length,gridwalkers.S.wins]")
    assert pg.is_hidden("#quit"); pg.click("#pause"); pg.wait_for_selector("#hold:not([hidden])"); assert pg.locator("#holdHand div").count() == 4
    t = pg.evaluate("gridwalkers.B.t"); pg.wait_for_timeout(500); assert pg.evaluate("gridwalkers.B.t") == t  # nothing moves
    pg.click("#holdPace [data-v=slow]"); assert pg.evaluate("gridwalkers.S.set.pace") == "slow"; pg.click("#goOn"); pg.wait_for_function(f"gridwalkers.B.t>{t}")
    pg.keyboard.press("Escape"); assert pg.is_visible("#hold"); pg.keyboard.press("Escape"); assert pg.is_hidden("#hold")
    pg.go_back(); pg.wait_for_selector("#hold:not([hidden])"); assert pg.evaluate("!!gridwalkers.B")  # the phone's Back button pauses
    pg.click("#holdQuit"); pg.wait_for_selector("#res.on"); assert "left the battle" in pg.inner_text("#rt")
    pg.click("#rAgain"); pg.wait_for_selector("#fight.on"); assert pg.evaluate("!!gridwalkers.B") and pg.is_hidden("#res")
    pg.click("#pause"); pg.click("#holdQuit"); pg.wait_for_selector("#res.on"); pg.click("#rb")
    assert pg.is_visible("#mc") and pg.evaluate("[gridwalkers.W.mobs.length,gridwalkers.S.wins]") == n; cx.close(); print("ok  pause, leave, try again")

@scene
def explain():
    # Tapping anything explains it until that is switched off, and the tap still does its job
    cx, pg = page(); box = "#explain:not([hidden])"
    pg.click("#dist"); pg.wait_for_selector(box); assert "Distance" in pg.inner_text("#explain")
    pg.mouse.click(*pg.evaluate("gridwalkers.screenOf(20,19).slice(0,2)")); pg.wait_for_function("document.querySelector('#explain b').textContent=='Street'"); assert pg.evaluate("gridwalkers.W.path.length||gridwalkers.W.mv||gridwalkers.W.y!=20")
    pg.click("#bBook"); pg.wait_for_selector("#book.on"); pg.click("#deck button >> nth=0"); pg.wait_for_selector(box); assert "RAM" in pg.inner_text("#explain p"); pg.click("#book .back")
    pg.evaluate("gridwalkers.startFight({kind:'mob',k:'hexwall',x:22,y:20})"); pg.wait_for_selector("#fight.on"); pg.wait_for_timeout(3200); pg.evaluate("gridwalkers.B.en[0].st=99")
    pg.click("#shot"); pg.wait_for_function("document.querySelector('#msg').textContent.startsWith('Blaster:')", timeout=8000); assert pg.is_hidden("#explain")
    pg.click("#pause"); pg.click("#holdQuit"); pg.click("#rb"); pg.wait_for_selector("#map.on"); pg.wait_for_timeout(450)
    pg.click("#dist"); pg.wait_for_selector(box); pg.click("#explain button"); assert pg.is_hidden("#explain") and pg.evaluate("gridwalkers.S.set.explain") == 0
    pg.click("#dist"); pg.wait_for_timeout(200); assert pg.is_hidden("#explain"); pg.reload(); pg.wait_for_selector("#map.on"); pg.click("#dist"); pg.wait_for_timeout(200); assert pg.is_hidden("#explain")
    menu(pg, "#bExplain"); assert pg.evaluate("gridwalkers.S.set.explain") == 1 and pg.is_visible("#explain"); cx.close(); print("ok  explain taps, and off again")

# Plays each lesson the way its text says to, through the same functions the buttons call.
PUPIL = """()=>{const G=gridwalkers;let n=0;window.seen=[];const t=setInterval(()=>{const B=G.B;if(!B||B.over||!G.lesson())return clearInterval(t);n++;const L=G.lesson(),p=B.p,e=B.en[0];if(seen.at(-1)!=L)seen.push(L);
  if(G.lock.open){const s=G.lock.state;if(s&&!s.resting&&s.t>.9)G.lock.tap();return}if(!e||document.querySelector('#lesson').classList.contains('good')){G.held.shot=0;return}
  const level=()=>{if(e.c!=p.c&&n%4==0)G.move(0,Math.sign(e.c-p.c));return e.c==p.c},side=()=>G.move(0,p.c==0?1:-1);
  if(L=='move'&&n%6==0)side();if(L=='dodge'&&B.tel.some(o=>o.cells.some(([c,r])=>c==p.c&&r==p.r)))side();if(L=='blaster')G.held.shot=level()&&n%6<2;if(L=='charge')G.held.shot=level()&&p.hold<1;
  if(L=='script'&&n%9==0)G.play(0);if(L=='combo'&&level()&&n%8==0)G.play(p.folder.indexOf(e.st>0?'lamp':'puddle'));if(L=='part')document.querySelector('#pArm').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));if(L=='ultima')document.querySelector('#ult').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));if(L=='debug'&&level()&&n%8==0)G.capture()},60)}"""

@scene
def journal():
    # The story: taken on, played, finished; then a side quest, a note, a quiet sit and the stamp book
    cx, pg = new("""if(!localStorage.gridwalkers)localStorage.gridwalkers='{"v":1,"hero":{"name":"Wren","model":"lin"},"wins":3,"trained":1}'""")
    assert "First Signal" in pg.inner_text("#goal"); pg.click("#goal"); pg.wait_for_selector("#journal.on")
    assert "Every place has a signal" in pg.inner_text("#jr"); pg.click("#jr [data-do=start]")
    assert pg.evaluate("gridwalkers.W.mobs.some(m=>m.k=='hexecho')"), "the Hexling it asks for is near"
    pg.click("#jr [data-do=go] >> nth=1"); pg.wait_for_selector("#map.on"); assert "Walk 40 m" in pg.inner_text("#goal")
    pg.evaluate("()=>{const m=gridwalkers.W;m.mobs=[];gridwalkers.walkTo(m.x+4,m.y)}"); pg.wait_for_function("gridwalkers.S.q.open.p?.c[0]>=40")
    pg.evaluate("gridwalkers.startFight({kind:'mob',k:'hexecho',x:22,y:20})"); pg.wait_for_function("gridwalkers.B"); win(pg)
    pg.wait_for_selector("#res.on"); assert "Finish it in your Journal" in pg.inner_text("#rp"); pg.click("#rb"); pg.wait_for_selector("#map.on")
    assert "READY" in pg.inner_text("#goal"); had = pg.evaluate("gridwalkers.S.bits.hexecho"); pg.click("#goal"); pg.click("#jr [data-do=finish]")
    assert "+10 Hex-Echo Bits" in pg.inner_text("#jr") and pg.evaluate("gridwalkers.S.bits.hexecho") == had + 10
    pg.click("#jr [data-do=on]"); assert "I’m Kai" in pg.inner_text("#jr")  # the couriers you did not pick are the crew
    # a side quest by its easy way, which the landmark kind also counts for
    pg.click("#jr [data-tab=side]"); pg.click("#jr summary >> nth=1"); pg.click("#jr [data-id=s2][data-do=start]"); pg.click("#jr [data-do=tick]"); pg.click("#jr [data-do=go]")
    pg.evaluate("gridwalkers.S.q.main=12"); pg.evaluate("gridwalkers.show('journal')"); pg.click("#jr [data-tab=side]")
    pg.click("#jr summary:has-text('Market Morning')"); pg.click("#jr [data-id=s7][data-do=start]"); pg.fill("#jr textarea", "figs <b>bread</b>"); pg.click("#jr [data-do=note]")
    pg.click("#jr [data-do=finish]"); assert "Overclock" in pg.inner_text("#jr"); pg.click("#jr [data-do=on]")
    pg.click("#jr summary:has-text('Quiet Visitor')"); pg.click("#jr [data-id=s15][data-do=start]"); pg.click("#jr [data-do=wait]"); assert pg.inner_text("#jr output") in ("5:00", "4:59")
    pg.evaluate("gridwalkers.S.q.open.s15.c[0]-=3e5"); pg.wait_for_selector("#jr [data-id=s15][data-do=finish]"); pg.click("#jr [data-id=s15][data-do=finish]"); assert "Listened" in pg.inner_text("#jr")
    pg.click("#jr [data-tab=stamps]"); assert "figs <b>bread</b>" in pg.inner_text("#jr") and pg.locator("#jr .stamp.got").count() == 1
    pg.reload(); pg.wait_for_selector("#map.on"); assert pg.evaluate("[gridwalkers.S.q.stamps.quiet,gridwalkers.S.q.done.s7]") == [1, 1]
    # the last vault holds the Stillframe's three rooms
    pg.evaluate("gridwalkers.S.q.main=11"); pg.evaluate("gridwalkers.show('journal')"); pg.click("#jr [data-do=start]"); pg.click("#jr [data-do=tick]"); pg.click("#jr [data-do=go]")
    pg.wait_for_selector("#vault.on", timeout=30000); assert "Stillframe" in pg.inner_text("#vt"); pg.click("#venter"); pg.wait_for_function("gridwalkers.B?.en[0]?.k=='hexchrono'")
    cx.close(); print("ok  journal, story, side quests, stamps")

@scene
def training():
    # A new player accepts Dee's offer, plays all nine lessons and gets a gift; a first step is ticked off
    cx, pg = new(None, (844, 390)); pg.wait_for_selector("#hero.on"); pg.click("#heroDone"); pg.wait_for_selector("#coach:not([hidden])"); assert "Dee" in pg.inner_text("#coachP")
    pg.click("#coachOk"); pg.wait_for_selector("#fight.on"); pg.wait_for_selector("#lesson:not([hidden])"); assert "1 of 9" in pg.inner_text("#lesson") and pg.get_attribute("#fight", "data-teach") == "dp"
    pg.evaluate("gridwalkers.S.set.pace='fast'"); pg.evaluate(PUPIL); pg.wait_for_selector("#res.on", timeout=60000); assert len(pg.evaluate("seen")) == 9, pg.evaluate("seen")
    assert "Training done" in pg.inner_text("#rt") and "+40" in pg.inner_text("#rp") and pg.evaluate("[gridwalkers.S.trained,gridwalkers.S.bits.hexchrono,gridwalkers.S.fights,gridwalkers.S.wins]") == [1, 40, 0, 0]
    pg.click("#rb"); pg.wait_for_selector("#map.on"); assert "Win a battle" in pg.inner_text("#goal"); pg.click("#goal"); pg.wait_for_selector("#guide.on"); assert "1 of 9" in pg.inner_text("#stepsT")
    # again from the guide: lessons can be skipped, leaving is no loss, and the gift comes once
    pg.click("#train"); pg.wait_for_selector("#fight.on")
    for n in range(3): pg.click("#pause"); pg.click("#holdSkip")
    pg.wait_for_function("document.querySelector('#lesson b').textContent.startsWith('4 of 9')"); pg.click("#pause"); pg.click("#holdQuit"); pg.wait_for_selector("#map.on")
    assert pg.evaluate("[gridwalkers.S.bits.hexchrono,gridwalkers.S.fights,!!gridwalkers.B]") == [40, 0, False]; cx.close(); print("ok  training with Dee")

@scene
def screens():
    # Every new screen opens, does its job, and the phone's Back button returns to the map
    cx, pg = page()
    menu(pg, "#bPlaces"); pg.wait_for_selector("#places.on"); assert pg.locator("#spots .spot").count() > 4 and " m " in pg.inner_text("#spots small >> nth=0"); pg.click("#spots .spot >> text=Data Node >> nth=0"); pg.wait_for_selector("#stop.on"); pg.click("#stop .back")  # your Courier walks there and opens it
    menu(pg, "#bGuide"); pg.click("#steps [data-go=kiosk]"); pg.wait_for_selector("#stop.on"); pg.click("#stop .back"); menu(pg, "#bGuide"); pg.click("#chapters summary >> nth=2"); assert "RAM" in pg.inner_text("#chapters"); pg.go_back(); pg.wait_for_selector("#map.on")
    # Toolkits
    pg.click("#bBook"); one = pg.evaluate("gridwalkers.S.deck.join()"); pg.click("#decks [data-slot='1']"); pg.click("#deck button >> nth=0"); two = pg.evaluate("gridwalkers.S.deck.join()"); assert one != two
    pg.click("#decks [data-slot='0']"); assert pg.evaluate("gridwalkers.S.deck.join()") == one; pg.click("#decks [data-slot='1']"); assert pg.evaluate("gridwalkers.S.deck.join()") == two; pg.click("#book .back")
    # settings
    menu(pg, "#bOpts"); pg.wait_for_selector("#opts.on"); pg.click("#optList [data-o=lefty]"); pg.click("#optList [data-o=big]"); assert pg.evaluate("document.body.classList.contains('larger')&&document.querySelector('#fight').classList.contains('lefty')")
    pg.click("#optList [data-o=calm]"); pg.wait_for_function("document.documentElement.classList.contains('calm')&&window.gridwalkers"); assert pg.evaluate("[gridwalkers.S.set.lefty,gridwalkers.S.set.big,gridwalkers.S.set.calm]") == [1, 1, 1]
    # two fingers or the wheel bring the map closer
    pg.wait_for_selector("#map.on"); pg.mouse.move(195, 350); pg.mouse.wheel(0, -300); pg.wait_for_function("gridwalkers.VIEW.zoom>1.2"); pg.mouse.wheel(0, 3000); pg.wait_for_function("gridwalkers.VIEW.zoom==.8")
    cx.close(); print("ok  places, guide, Toolkits, settings, zoom")

@scene
def save_code():
    # A save code moves progress to a new phone, and a wrong one changes nothing
    cx, pg = page(); pg.evaluate("Object.assign(gridwalkers.S,{xp:130,bits:{hexwall:33},terms:[{la:-33.9,lo:18.5,t:1,cd:0}]})"); pg.evaluate("Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>(window.copied=t,Promise.resolve())}})")
    menu(pg, "#bOpts"); pg.click("#codeCopy"); pg.wait_for_function("window.copied"); code = pg.evaluate("copied"); assert code.startswith("GRID1."); cx.close()
    cx, pg = new(None); pg.wait_for_selector("#hero.on"); pg.click("#heroCode"); pg.wait_for_selector("#codeBox:not([hidden])")
    pg.fill("#code", code[:-9]); pg.click("#codeUse"); assert "not a whole save code" in pg.inner_text("#codeSay"); pg.fill("#code", code)
    pg.click("#codeUse"); pg.wait_for_function("window.gridwalkers&&gridwalkers.S.hero?.name=='Wren'"); pg.wait_for_selector("#map.on")
    assert pg.evaluate("[gridwalkers.S.xp,gridwalkers.S.bits.hexwall,(gridwalkers.S.terms||[]).length]") == [130, 33, 0]  # places stay on the old phone
    # over progress it asks once more
    menu(pg, "#bOpts"); pg.click("#codeOpen"); pg.fill("#code", code); pg.click("#codeUse"); assert "replaces" in pg.inner_text("#codeSay") and pg.is_visible("#opts"); cx.close(); print("ok  save codes")

@scene
def half_loaded():
    # One file of the game does not arrive: the player is told, and trying again works
    cx = b.new_context(viewport={"width": 390, "height": 700}); cx.add_init_script(RETURNING); pg = cx.new_page(); pg.route("**/core/quests.js", lambda r: r.abort())
    pg.goto(URL); pg.wait_for_selector("#noload:not([hidden])"); pg.unroute("**/core/quests.js"); pg.click("#noload button")
    pg.wait_for_function("window.gridwalkers"); assert pg.is_hidden("#noload"); cx.close(); print("ok  a file that did not arrive")

@scene
def capture():
    # The Debug Script tames a dazed Hexling and gives its Script; walking unlocks the Script Trader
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

@scene
def network():
    # A Relay Vault is also a way into a network: play the whole Sluice on screen, reloading halfway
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

@scene
def flat():
    # A software renderer gets the flat battle: 3D frames take seconds there and can crash the tab
    cx, pg = page()
    pg.evaluate("gridwalkers.startFight({kind:'mob',k:'hexwall',x:22,y:20})"); pg.wait_for_selector("#fight.on"); pg.wait_for_timeout(1500)
    soft = pg.evaluate("(()=>{const g=document.createElement('canvas').getContext('webgl2'),i=g&&g.getExtension('WEBGL_debug_renderer_info');return !g||/swiftshader|llvmpipe|software|basic render/i.test(g.getParameter(i.UNMASKED_RENDERER_WEBGL))})()")
    assert pg.is_hidden("#b3") == soft and pg.evaluate("!gridwalkers.deep") == soft
    cx.close(); print("ok  flat battle on a software renderer" if soft else "ok  3D battle on the graphics chip")

@scene
def deep():
    # ...so the 3D battle is also forced once, in a browser of its own, to keep its code under test
    b3 = p.chromium.launch(); cx = b3.new_context(viewport={"width": 844, "height": 390}); cx.add_init_script(RETURNING + ";localStorage.setItem('gridwalkers-3d','1')")
    pg = cx.new_page(); pg.on("pageerror", lambda e: errors.append(str(e))); pg.goto(URL); pg.wait_for_function("window.gridwalkers&&gridwalkers.deep", timeout=30000)
    pg.evaluate("gridwalkers.startFight({kind:'mob',k:'hexecho',x:22,y:20})"); pg.wait_for_selector("#fight.deep", timeout=30000)
    assert pg.is_visible("#b3")
    win(pg)
    pg.wait_for_selector("#res.on", timeout=90000); b3.close(); print("ok  3D battle")

@scene
def duel():
    # Two players duel through the local server until one of them wins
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
        ends = [pg.inner_text("#rt").lower() + " / " + pg.inner_text("#rp").lower()[:120] for pg in (one, two)]; assert "won" in ends[0] and "lost" in ends[1], ends
        print("ok  duel")
    finally:
        srv.terminate()

def play(names):
    global p, b, URL
    server = Server(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start(); URL = f"http://localhost:{server.server_port}/index.html"
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"])
        for name in names: SCENES[name](); sys.stdout.flush(); assert not errors, (name, errors)
        b.close()
    server.shutdown()

if __name__ == "__main__":
    names = sys.argv[1:]
    if unknown := [n for n in names if n not in SCENES]: sys.exit(f"No scene called {', '.join(unknown)}. There are: {', '.join(SCENES)}")
    if names: play(names); sys.exit()
    # The long scenes go first, one to a worker; the rest follow as workers come free. Five at a time keeps an ordinary computer from slowing the timed ones down.
    LONG = ["training", "network", "town", "deep", "vault", "gps", "duel"]
    queue = LONG + [n for n in SCENES if n not in LONG]; running, began, failed, start = {}, {}, [], time.time()
    LIMIT = 150 # seconds: a scene that takes longer is stuck, and counts as failed
    while queue or running:
        while queue and len(running) < 5:
            n = queue.pop(0); began[n] = time.time(); running[n] = subprocess.Popen([sys.executable, __file__, n], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace")
        for n, w in list(running.items()):
            if w.poll() is None:
                if time.time() - began[n] < LIMIT: continue
                w.kill(); w.wait(); print(f"{n} was stopped after {LIMIT} s", flush=True)
            text = w.stdout.read(); del running[n]; print(text.rstrip() if not w.returncode else f"FAILED  {n}\n{text}", flush=True)
            if w.returncode: failed.append(n)
        time.sleep(.1)
    if failed: sys.exit(f"Failed: {', '.join(failed)}")
    print(f"All passed ({len(SCENES)} scenes, {time.time() - start:.0f} s)")
