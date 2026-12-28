import './render/plain.js'; // first: it decides how every canvas is drawn
import { ST, CR, MAXLV, pw as scale, describe, cost, low } from '../core/content.js';
import { TICK, LANES, DECK_MIN, DECK_MAX, COPIES, CAPTURE_COST,catchOdds, overdrawPrice, canOverdraw, createBattle, step,chipCooldown} from '../core/battle.js';
import { isOld, migrate } from '../core/migrate.js';
import { ULT, ultimaOf, bodyUltima, earned } from '../core/ultimas.js';
import { FRAMES } from './render3d/frames.js';
import { DENSITY, CRAFT_COST, TRADE_SIZE, RARE_SIZE, DAILY_GOAL_M, hexlingFor, travel, onFoot, startCharge, tradeOffer, legalDeck, STARTER_OWN, STARTER_DECK, roll, rareRoll, spendBits } from '../core/world.js';
import { snap, toTile, fromTile, query, buildStreets, zoneAt, safeAt, nearestRoad, pack, unpack } from '../core/streets.js';
import { spr, icon, setHero, botKey, LOOKS, HERO } from './render/art.js';
import { FIGURE } from './config.js';
import { onPainted, settle, liveHero, mapHero, heroLevel, mapHexling, tendHexlings } from './render/hero.js';
import { SETS, SLOTS, SLOT_NAMES, STOCK, loadout, partName, nextPart } from '../core/parts.js';
import { joinDuel, findDuels, view, mirror } from './duel.js';
import { createTraining, train, lesson, skip as skipLesson, LESSONS } from '../core/training.js';
import { GOALS, nextGoal, goalsDone } from '../core/goals.js';
import { toCode, fromCode } from '../core/backup.js';
import { TOWNS } from '../core/places.js';
import { createExplain } from './explain.js';
import { lookUp, SPOTS, CHAPTERS, script as inWords } from './help.js';
import { createSettings, DEFAULTS, PACES, loud } from './settings.js';
import { createBuzz, createWake, watchForUpdate } from './comfort.js';
import { wantsVault, newQuests, tidy, happened, wanted, QUESTS, STAMPS, STILLFRAME } from '../core/quests.js';
import { createJournal, headline } from './journal.js';
import { createNetworkView } from './dungeon.js';
import { createLock } from './lock.js';
import { createSound } from './sound.js';
import { ground, scenery, setNight } from './render/scene.js';
import { camera, sky, haze, post, turned, radar, tower, dataNode, cubes, dial, terminal } from './render/overworld.js';
import { paintBattle, paintHud } from './render/battle.js';
{
const $=i=>document.getElementById(i),TAU=Math.PI*2,rnd=n=>Math.random()*n,ri=n=>Math.floor(rnd(n)),pick=a=>a[ri(a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Less motion: asked for by the phone or in Settings. Everything reads it once, so changing it reloads the game.
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches||(()=>{try{return!!JSON.parse(localStorage.getItem('gridwalkers')).set.calm}catch{return false}})(),INK='#33121f';
document.documentElement.classList.toggle('calm',calm);
// ---------- Rules
// Painted portraits, for the places a Hexling is shown large. Sprites are used everywhere else.
const painted=k=>`app/art/${k}.webp`;
const fresh=()=>({v:1,streets:0,hero:null,frame:'runner',parts:{...STOCK},ownP:{stock:[...SLOTS]},own:{...STARTER_OWN},deck:[...STARTER_DECK],deckv:3,ult:'',champ:0,xp:0,m:0,seen:{},got:{},fights:0,wins:0,secs:0,boost:0,snd:1,ar:0,bits:{},bug:{},lv:{},energy:0,day:'',today:0,traderDay:'',traderUntil:0,net:{},
 trained:0,spun:0,forged:0,decked:0,decks:[],slot:0,place:null,news:{},q:newQuests(),set:{...DEFAULTS}});
const lvl=k=>S.lv[k]||1,upc=k=>cost(k)*lvl(k),pw=(k,d,l=lvl(k))=>scale(d,l),desc=(k,l=lvl(k))=>describe(k,l);
let S=fresh();const hot=window.claude?.hot;
function load(d){try{const j=d?.v?d:JSON.parse(localStorage.getItem('gridwalkers')||'null');if(j?.v===1){let q=j;if(ST.hexwall&&isOld(j)){if(!localStorage.getItem('gridwalkers-before-roster'))localStorage.setItem('gridwalkers-before-roster',JSON.stringify(j));q=migrate(j)}S={...fresh(),...q,q:tidy(q.q)};if(!q.deckv){/* a save from before deck building gets the extra starter cards once */for(const[k,n]of Object.entries(STARTER_OWN))S.own[k]=Math.max(S.own[k]||0,n);if(S.deck.join()=='dart,bollard,puddle,espresso,lamp,sweep')S.deck=[...STARTER_DECK]/* never changed it */}if((q.deckv||1)<3){/* Overclock and Fresh hand arrived with the redesigned starter deck */for(const k of['overclock','reroute'])S.own[k]=Math.max(S.own[k]||0,STARTER_OWN[k]);if(S.deck.join()=='dart,dart,bollard,puddle,puddle,espresso,lamp,lamp,sweep,roadworks')S.deck=[...STARTER_DECK];S.deckv=3}S.deck=legalDeck(S.deck,S.own,DECK_MIN,DECK_MAX,COPIES);S.parts=loadout(S.parts);S.ownP={...S.ownP,stock:[...SLOTS]};S.set={...DEFAULTS,...S.set};if(!Number.isFinite(S.place?.la+S.place?.lo))S.place=null}}catch{}}
let frozen=false;/* a save code has just been loaded: nothing may write over it */
function save(){if(!frozen)try{localStorage.setItem('gridwalkers',JSON.stringify(S))}catch{}}
load(hot?.data);hot?.snapshot?.(()=>S);setHero(S.hero);
const level=()=>1+Math.floor(S.xp/60);
const buzz=createBuzz(()=>S.set.buzz),audio=createSound(),sound=(name,o)=>{audio.play(name,o);buzz(name,o)};
for(const e of['pointerdown','keydown'])addEventListener(e,()=>audio.unlock(),{capture:true});
// In the Android app battles turn the screen sideways; a browser tab cannot, and asks the player instead.
function orientation(s){window.Capacitor?.Plugins?.ScreenOrientation?.lock({orientation:s=='boot'||s=='fight'?'landscape':'portrait'}).catch(()=>{})}
orientation('map');
let scr='map',sure=0;
const lock=createLock($('lock'),{calm,sound:(hit,n,all)=>sound(all?'lockPerfect':hit?'lockHit':'lockMiss',{ring:n})});
// One-time help for a brand new player: S.coach holds what has not been shown yet.
const COACH={hi:['Ready for the Grid?','I’m Dee. I keep the Workshop, and I can show you how to fight. It takes about two minutes, and nothing can go wrong.','Train with Dee'],
 fight:['How to fight','Step off the glowing warning tiles. Tap Scripts and the Blaster to attack; hold the Blaster to charge it. A Script hits harder while a Hexling is aiming or stunned. Fighting fills the Ultima button: when it glows gold, tap it for your ultimate attack. When a Hexling is dazed, get in its lane, throw the Debug Script and tap each ring as the gold reaches the pointer.']};
let coaching=null;function coach(k){if(!coaching&&S.coach?.[k]){coaching=k;$('coachT').textContent=COACH[k][0];$('coachP').textContent=COACH[k][1];$('coachOk').textContent=COACH[k][2]||'Got it';$('coachNo').hidden=!COACH[k][2];$('coach').hidden=false}return !!coaching}
const coached=()=>{const k=coaching;delete S.coach[k];coaching=null;$('coach').hidden=true;save();return k};
$('coachOk').onclick=()=>{if(coached()=='hi')startTraining()};
$('coachNo').onclick=()=>{coached();explain.show(WELCOME,{long:true})};
const WELCOME=['Tap anything','A note like this one explains whatever you touch. Stop it here, or in the Menu.'];
const SCREENS=['map','vault','stop','ar','boot','fight','book','alb','trade','duel','hero','garage','net','journal','guide','places','where','opts'];
function show(s){scr=s;holdOff();explain.hide();if(s=='fight')audio.music(B?.m&&(B.m.kind=='depot'||B.m.boss)?'boss':'battle');else if(s=='hero')audio.music('title');else if(s!='ar'&&s!='boot')audio.music('map');sure=0;lock.close();$('reset').textContent='Reset progress';audio.setEnabled(!!S.snd);if(coaching){coaching=null;$('coach').hidden=true}orientation(s);$('bot').classList.remove('open');for(const i of SCREENS)$(i).classList.toggle('on',i==s);document.body.dataset.scr=s;if(s!='map')try{if(!history.state?.inside)history.pushState({inside:1},'')}catch{}/* so the phone's Back button returns to the map */
 for(const[k,i]of[['book','book'],['alb','alb'],['garage','garage']])if(s==i)delete S.news[k];if(s=='map'){VAULT=null;stepsDone();hud();camOff();if(VIEW.ar)camOn().catch(()=>{})}if(s!='duel'&&s!='fight')leaveDuel();if(s=='hero')heroSheet();if(s=='garage')garage();else closeBay();if(s=='net')networks.render();if(s=='book')book();if(s=='alb')album();if(s=='trade'){$('tr').textContent='';tradeSheet()}if(s=='journal'){delete S.news.quest;journal.open()}if(s=='guide')guideSheet();if(s=='places')placesSheet();if(s=='where')whereSheet();if(s=='opts')optsSheet()}
// The phone's Back button: out of a screen to the map, and never out of a battle by accident.
addEventListener('popstate',()=>{if(scr=='map')return;const stay=()=>{try{history.pushState({inside:1},'')}catch{}};
 if($('res').classList.contains('on')){stay();return void $('rb').click()}if(scr=='fight'){stay();return hold()}if(scr=='boot'||scr=='hero'&&!S.hero)return stay();if(scr=='ar')return $('aBack').click();sound('back');show('map')});
function fit(cv){const r=devicePixelRatio>2?2:devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;if(cv.width!=Math.round(w*r)||cv.height!=Math.round(h*r)){cv.width=Math.round(w*r);cv.height=Math.round(h*r)}const c=cv.getContext('2d');c.setTransform(r,0,0,r,0,0);return[c,w,h]}
// ---------- City
// REAL holds a grid built from OpenStreetMap; without it the invented city is used.
let REAL=null;
const N=41,T=78,road=(x,y)=>x>=0&&y>=0&&x<N&&y<N&&(REAL?REAL.road[y*N+x]==1:x%4==0||y%4==0),hsh=(x,y)=>{let n=Math.imul(x*374761+y*668265+1013,1274126177);n^=n>>>15;return(n>>>0)/4294967296};
const W={x:20,y:20,path:[],goal:null,mobs:[],flip:1,face:'b',dir:[0,-1],t:0};
const KI=[];for(let y=4;y<N;y+=8)for(let x=4;x<N;x+=8)KI.push({kind:'kiosk',x,y:y+2,cd:0});
KI.push({kind:'kiosk',x:18,y:20,cd:0},{kind:'shop',x:16,y:22,cd:0},{kind:'vault',x:24,y:18,cd:0});const DEP={kind:'depot',x:28,y:20};
const blockAt=(x,y)=>REAL?(REAL.water[y*N+x]?.95:REAL.park[y*N+x]?.1:.5):hsh(Math.floor(x/4)+50,Math.floor(y/4)+50);
function zone(x,y){if(REAL)return zoneAt(REAL,x,y);const near=[-2,2].flatMap(i=>[-2,2].map(j=>blockAt(x+i,y+j)));return near.some(b=>b>.88)?'water':near.some(b=>b<.18)?'park':x%4==0&&y%4==0?'crossing':'street'}
function spawn(x,y,k=hexlingFor(zone(x,y),Math.random())){W.mobs.push({kind:'mob',k,x,y,ph:rnd(6)})}
spawn(22,20,'hexwall');spawn(20,17,'hextether');spawn(19,24,'hexburst');
let gps=null;const near=(a,b=W)=>Math.hypot(a.x-b.x,a.y-b.y);
function refill(){W.mobs=W.mobs.filter(m=>near(m)<13);let g=0;while(W.mobs.length<9&&g++<80){const x=clamp(Math.round(W.x)+ri(19)-9,0,N-1),y=clamp(Math.round(W.y)+ri(19)-9,0,N-1);if(road(x,y)&&safe(x,y)&&near({x,y})>3&&free(x,y)&&Math.random()<DENSITY[zone(x,y)])spawn(x,y)}lure()}
// Whatever an open quest is waiting for is always somewhere close.
function lure(){for(const k of wanted(S.q))if(!W.mobs.some(m=>m.k==k)){const p=spot();if(!p)return;if(W.mobs.length>8)W.mobs.splice(W.mobs.indexOf([...W.mobs].sort((a,b)=>near(b)-near(a))[0]),1);spawn(p.x,p.y,k)}}
const safe=(x,y)=>!REAL||safeAt(REAL,x,y);
const free=(x,y)=>![...KI,DEP,...W.mobs].some(m=>near(m,{x,y})<1.5);
function route(tx,ty){const sx=Math.round(W.x),sy=Math.round(W.y),k=(x,y)=>y*N+x,from=new Map([[k(sx,sy),-1]]),q=[[sx,sy]];for(let i=0;i<q.length;i++){const[x,y]=q[i];if(x==tx&&y==ty)break;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])if(road(x+a,y+b)&&!from.has(k(x+a,y+b))){from.set(k(x+a,y+b),k(x,y));q.push([x+a,y+b])}}
 const p=[];let c=k(tx,ty);if(!from.has(c))return[];while(c!=-1){p.unshift([c%N,Math.floor(c/N)]);c=from.get(c)}return p}
// A free road tile a few steps from the walker.
function spot(){for(let i=0;i<60;i++){const x=clamp(Math.round(W.x)+ri(9)-4,0,N-1),y=clamp(Math.round(W.y)+ri(9)-4,0,N-1);if(road(x,y)&&safe(x,y)&&near({x,y})>1.5&&free(x,y))return{x,y}}}
let TR=null;const today=()=>new Date().toLocaleDateString('en-CA');
function trader(){if(Date.now()>=S.traderUntil)TR=null;else if(!TR){const p=KI.filter(o=>o.kind=='kiosk').sort((a,b)=>near(a)-near(b))[0];if(p)TR={kind:'trader',x:p.x,y:p.y,at:p}}return TR}
// Every metre walked, by GPS or by tapping, passes through here.
function walked(d){const r=travel(S,d,today(),Date.now());quest({t:'walk',n:d});for(let i=0;i<r.spawns;i++){const p=spot();if(p)spawn(p.x,p.y)}
 if(r.trader){TR=null;trader();save();tip(`Daily target reached: a Script Trader has set up at a nearby Data Node for 15 minutes.`);sound('notify')}}
const targets=()=>{const tr=trader();return[...W.mobs,...KI.filter(o=>o!=tr?.at),...terminals(),DEP,tr].filter(Boolean)};
// ---------- Wi-Fi Terminals: joining a Wi-Fi network while walking with GPS leaves a Terminal at that spot.
// Only the fact of being on Wi-Fi is read, never the network's name. The list stays on this device.
const TERM_GAP_M=100,TERM_MAX=50,TERM_REST=30*60*1000,onWifi=()=>navigator.connection?.type=='wifi';
const offset=([la,lo],[fa,fo])=>[(lo-fo)*111320*Math.cos(fa*DEG),(la-fa)*110574]; // metres east and north
function markWifi(){if(!gps?.here)return;if(!onWifi())return void(gps.wifi=false);if(gps.wifi)return;gps.wifi=true;
 if((S.terms||[]).some(o=>Math.hypot(...offset([o.la,o.lo],gps.here))<TERM_GAP_M))return;
 S.terms=[...(S.terms||[]),{la:+gps.here[0].toFixed(4),lo:+gps.here[1].toFixed(4),cd:0}].slice(-TERM_MAX);save();tip('Wi-Fi found. A Terminal is now marked here.');sound('notify')}
navigator.connection?.addEventListener?.('change',markWifi);
// Terminals close enough to draw. They only show while GPS says where you are.
function terminals(){if(!gps?.here)return[];return(S.terms||[]).map(o=>{let x,y;if(REAL)[x,y]=toTile([o.la,o.lo],AREA.c,N);else{const[e,n]=offset([o.la,o.lo],gps.here);x=W.x+e/20;y=W.y-n/20}return{kind:'term',x,y,ref:o,cd:o.cd>Date.now()?W.t+1:0}}).filter(o=>near(o)<14)}
// Jacking in: grid energy back to full and a Hexling answers, once per half hour.
function jackIn(g){const o=g.ref,wait=o.cd-Date.now();if(wait>0)return tip(`This Terminal is cooling down for ${Math.ceil(wait/60000)} min.`);
 o.cd=Date.now()+TERM_REST;S.energy=100;const p=spot();if(p)spawn(p.x,p.y);save();hud();tip('Jacked in. Grid Energy is full, and something answered.');sound('notify')}
// One place decides where the walker goes, so a GPS feed can replace taps later.
function walkTo(tx,ty,goal=null){tx=clamp(Math.round(tx),0,N-1);ty=clamp(Math.round(ty),0,N-1);if(!road(tx,ty)&&REAL)[tx,ty]=nearestRoad(REAL,tx,ty);if(!road(tx,ty)){let b=9;for(let j=-2;j<3;j++)for(let i=-2;i<3;i++)if(road(tx+i,ty+j)&&Math.hypot(i,j)<b){b=Math.hypot(i,j);W.g=[tx+i,ty+j]}[tx,ty]=W.g}W.path=route(tx,ty);W.goal=goal}
const tip=t=>$('tip').textContent=t;
// Explains whatever is tapped until it is switched off. In a battle the note goes in the message line, and only when that has nothing newer to say.
let tipped='';
const explain=createExplain($('explain'),{on:()=>S.set.explain,where:()=>scr,off(){S.set.explain=0;save();hud();tip('Explanations are off. Turn them on again in the Menu.')},
 find(el,x,y){if($('res').classList.contains('on')||coaching||paused||lock.open||B?.T)return null;return el==$('bc')?arenaNote(x,y):el==$('mc')?null/* choose() knows what was tapped */:lookUp(el,S,B)},
 battle(t){if(!B||B.T||paused||$('msg').textContent&&$('msg').textContent!=tipped&&performance.now()-noteAt<2400)return false;msg(tipped=t);return true}});
// What stands at a point of the battle screen.
function arenaNote(x,y){if(!B||B.over)return null;const w=innerWidth,p=B.p,r=$('ram').getBoundingClientRect();
 if(r.width&&y>r.top-6&&y<r.bottom+6&&x>r.left&&x<r.right)return['RAM Bar','pays for Scripts, and refills by itself.'];
 if(y<56&&x<w*.5)return['Your Digitar',`${Math.max(0,Math.ceil(p.hp))} of ${p.max} health. The small bars are the armour of its head, arms and legs.`];
 if(x<w/2)return['Your side','step on any blue tile. Cracked ones break behind you.'];
 const e=B.en.filter(e=>!e.clone).sort((a,b)=>Math.abs(b.c-a.c))[0];if(!e)return null;if(!e.k)return['Your rival','the other player’s Digitar.'];
 return[e.boss?'The giant '+CR[e.k].n:CR[e.k].n,low(e)?'it is dazed. Get in its lane and throw the Debug Script.':e.wind?'it is about to attack. A Script that hits now cancels it.':CR[e.k].d]}
const distText=()=>`${Math.round(S.m)} m walked\nToday ${Math.min(DAILY_GOAL_M,Math.round(S.day==today()?S.today:0))}/${DAILY_GOAL_M} m`;
function hud(){const n=Math.round(S.energy);$('lv').textContent=level();$('dist').textContent=distText();$('en').textContent=`Grid Energy: ${n}%`;$('enbar').style.width=n+'%';$('bits').textContent=Object.values(S.bits).reduce((a,b)=>a+b,0).toLocaleString('en-US');$('bSnd').textContent='Sound: '+(S.snd?'on':'off');$('bAR').textContent='AR camera: '+(S.ar?'on':'off');$('bAR').setAttribute('aria-pressed',!!S.ar);$('bExplain').textContent='Explain taps: '+(S.set.explain?'on':'off');$('bExplain').setAttribute('aria-pressed',!!S.set.explain);
 for(const[id,k]of[['bBook','book'],['bAlb','alb'],['bGarage','garage'],['bQuest','quest']])$(id).classList.toggle('new',!!S.news[k]);$('bMenu').classList.toggle('new',!!(S.news.garage||S.news.quest));nextUp();avatar()}
// The button on the map: how to fight comes first, then the story, then whatever first steps are left.
let ahead='guide';function nextUp(){const g=S.set.goals&&S.hero&&nextGoal(S),s=S.set.goals&&S.hero&&!(g&&(g.id=='train'||g.id=='win'))&&headline(S.q),[a,b]=s||['NEXT STEP',g?.n];ahead=s?'journal':'guide';$('goal').hidden=!s&&!g;if(!b)return;$('goal').firstElementChild.textContent=a;$('goal').lastElementChild.textContent=b}
// Tells the quests what happened. Returns lines for the result card; on the map it says so itself.
function quest(e){const done=happened(S.q,e);if(!done.length){if(e.t!='walk')nextUp();return[]}
 const last=done.at(-1),ready=done.find(d=>d.ready);if(ready)S.news.quest=1;if(scr=='map'){hud();tip(ready?`“${QUESTS[ready.id].n}” is ready to finish. Tap READY, or open the Journal.`:`${QUESTS[last.id].n}: ${last.need.say}. Done.`);sound('notify')}
 return done.map(d=>[`${QUESTS[d.id].n}: ${d.need.say}`,d.ready?'Done. Finish it in your Journal.':'Done.'])}
// A first step just done is worth a word, once.
let steps=goalsDone(S);function stepsDone(){const now=goalsDone(S),fresh=now.filter(k=>!steps.includes(k));steps=now;if(!fresh.length||!S.set.goals)return;const n=nextGoal(S);tip(`Done: ${GOALS.find(g=>g.id==fresh.at(-1)).n}. ${n?`Next: ${n.n}.`:'That was the last of the first steps. The streets are yours.'}`);sound('notify')}
// The courier's face, cut from the standing sprite.
function avatar(){const c=$('face').getContext('2d');c.clearRect(0,0,96,96);const feet={kai:349,lin:334,alex:339,marcus:363,chloe:331}[settle(S.hero).model];spr(c,'wren',48,feet,300,{flat:1})}
onPainted(avatar);
// The banner that appears when a Hexling is within reach.
let found=null;
function detect(){const m=W.mobs.filter(o=>near(o)<=REACH).sort((a,b)=>near(a)-near(b))[0]||null;if(m==found)return;found=m;$('detect').hidden=!m;if(m)sound('detect');if(m)$('detect').textContent=`${CR[m.k].n} Detected - Tap to Enter the Grid`}
$('detect').onclick=()=>{if(found)arrive(found)};
$('ava').onclick=()=>show('hero');
$('bTrader').onclick=()=>{if(trader()){SHOP=false;return show('trade')}tip(`No Script Trader yet. Walk ${DAILY_GOAL_M} m in a day and one sets up at a Data Node.`)};
function arrive(g){if(g.sort)quest({t:'kind',kind:g.sort});if(g.kind=='shop')quest({t:'shop'});if(g.kind=='trader'||g.kind=='shop'){SHOP=g.kind=='shop';return show('trade')}if(g.kind=='vault')return openVault(g);if(g.kind=='term')return jackIn(g);if(g.kind!='kiosk')return meet(g);openPost(g)}
const spotNote=m=>explain.show((SPOTS[m?.kind]||SPOTS.street)(m),{rest:m?0:25000});
const SPOT={kiosk:'Data Node',shop:'Workshop',term:'Terminal',vault:'Relay Vault',trader:'Script Trader',depot:'Tram depot'};
const spotName=m=>m.kind=='mob'?CR[m.k].n:m.name?`${m.name}: ${SPOT[m.kind]}`:SPOT[m.kind];
// Draws whatever stands at a spot, feet on (0, 0).
function drawSpot(c,m,t,tall,lift,way){if((m.kind=='mob'||m.kind=='depot')&&way!==undefined){c.save();c.translate(0,-4);c.fillStyle='#14081c55';c.beginPath();c.ellipse(0,4,tall*.4*FIGURE,tall*.13*FIGURE,0,0,TAU);c.fill();const ok=mapHexling(c,m,{to:way,near:near(m)<REACH,k:tall/76});c.restore();if(ok)return}
 if(m.kind=='kiosk')return dataNode(c,t+m.y,!(m.cd>W.t));if(m.kind=='vault')return tower(c,t,!(m.cd>W.t));if(m.kind=='shop')return cubes(c,t);if(m.kind=='term')return terminal(c,t,!(m.cd>W.t));if(m.kind=='mob'||m.kind=='depot')tall*=FIGURE;spr(c,m.k||(m.kind=='trader'?'kiosk':m.kind),0,lift,tall,{px:tall/2})}
// ---------- Relay Vaults: three battles in a row, health carried over, a rare script at the end
let VAULT=null,SHOP=false;
const still=()=>wantsVault(S.q);
function openVault(v){VAULT={post:v,stage:0,hp:null,next:false};show('vault');const wait=v.cd>W.t;$('vt').textContent=still()?'The Stillframe':spotName(v);$('vd').textContent=wait?`Sealed. It opens again in ${Math.ceil((v.cd-W.t)/60)} min.`:(still()?'The counter, the forecourt, the shutter. Each is harder than the last. ':'Three chambers, each harder than the last. ')+'Your health carries over. Clear all three for a rare script.';$('venter').disabled=wait}
function chamber(){const v=VAULT.post;VAULT.next=false;startFight({kind:'mob',k:still()?STILLFRAME[VAULT.stage]:hexlingFor(zone(v.x,v.y),Math.random()),x:v.x,y:v.y,vault:true});msg(still()?['The counter.','The forecourt.','The shutter.'][VAULT.stage]:`Chamber ${VAULT.stage+1} of 3.`)}
$('venter').onclick=chamber;
// ---------- Networks: a Relay Vault is also a way in to a map the Digitar explores
let backTo=null;const networks=createNetworkView($('net'),{state:()=>S,save,show,fight:startFight,say:()=>sound('tap')});$('vnet').onclick=()=>networks.open('sluice');
// Called after a battle inside a vault; returns the line to add to the result.
function vaultResult(b){if(b.lost){VAULT=null;return ' The vault threw you out.'}if(VAULT.stage<2){VAULT.stage++;VAULT.hp=b.p.hp;VAULT.next=true;$('rb').textContent=`Chamber ${VAULT.stage+1}`;return ''}
 S.champ++;told.push(...quest({t:'vault'}));const k=rareRoll(Math.random());S.own[k]=(S.own[k]||0)+1;VAULT.post.cd=W.t+600;VAULT=null;return ` Vault cleared! Rare script: ${ST[k].n}.`}
function stepMap(dt){W.t+=dt;let go=dt*3.2;W.mv=W.path.length>0;
 VIEW.th+=ang((VIEW.compass??0)+VIEW.turn-VIEW.th)*Math.min(1,dt*8);
 if(REAL&&gps?.t){const dx=gps.t[0]-W.x,dy=gps.t[1]-W.y,d=Math.hypot(dx,dy);if(d>.02){const k=Math.min(1,dt*2.5+dt*.4/d);W.x+=dx*k;W.y+=dy*k;W.mv=true;heading(dx,dy)}else{W.x=gps.t[0];W.y=gps.t[1]}W.path=[]}
 while(go>0&&W.path.length){const[x,y]=W.path[0],d=Math.hypot(x-W.x,y-W.y);heading(x-W.x,y-W.y);if(d<=go){W.x=x;W.y=y;go-=d;if(!gps)walked(d*20);W.path.shift()}else{W.x+=(x-W.x)/d*go;W.y+=(y-W.y)/d*go;if(!gps)walked(go*20);go=0}}
 if(W.goal&&near(W.goal)<.8){const g=W.goal;W.goal=null;W.path=[[Math.round(W.x),Math.round(W.y)]];arrive(g);if(scr!='map')return}
 if(W.mv&&!W.path.length){save();refill()}if(W.mv)$('dist').textContent=distText();else edge()}
// The camera's facing (degrees clockwise from north): from the compass when there is one, plus any dragging.
const VIEW={th:0,turn:0,compass:null,ar:false,zoom:clamp(S.set.zoom||1,.8,1.5)};
// Which way the courier looks, as seen on screen.
function heading(dx,dy){if(Math.hypot(dx,dy)<.01)return;W.dir=[dx,dy];const[u,v]=turned(dx,dy,VIEW.th*DEG_);const was=[W.face??'b',W.flip||1];if(Math.abs(u)>Math.abs(v)*(was[0]=='s'?.8:1.25)/* hold a view near the diagonals */){W.flip=u>0?1:-1;W.face='s'}else{W.flip=1;W.face=v>0?'':'b'}if(W.face!=was[0]||W.flip!=was[1]){W.was=was;W.turnAt=W.t}}
const DEG_=Math.PI/180;
// Which way a Hexling faces on the screen: at you when you are close, else slowly looking about.
function mobWay(m,th){const d=near(m),ph=m.ph||0;let x=W.x-m.x,y=W.y-m.y;if(d>4.5){const a=ph*7+(calm?0:Math.sin(W.t*.25+ph)*1.6);x=Math.sin(a);y=Math.cos(a)}const[u,v]=turned(x,y,th);return Math.atan2(u,v)}
let cam=null,shown=[];const street=document.createElement('canvas'),REACH=2.5;
function drawMap(){const[c,w,h]=fit($('mc'));if(!w)return;$('needle').style.transform=`rotate(${-VIEW.th}deg)`;const t=calm?0:W.t,hour=new Date().getHours(),th=VIEW.th*DEG_;setNight(hour>=19||hour<6);if(VIEW.ar)return drawNav(c,w,h,t,th);cam=camera(w,h,VIEW.zoom);
 // ---- the ground, painted flat
 const res=1,gw=Math.ceil(cam.uMax*2*res),gh=Math.ceil((cam.vNear-cam.vFar)*res);if(street.width!=gw||street.height!=gh){street.width=gw;street.height=gh}
 const g=street.getContext('2d');g.setTransform(res,0,0,res,0,0);g.fillStyle='#17697a';g.fillRect(0,0,gw,gh);
 g.translate(cam.uMax,-cam.vFar);g.rotate(-th);g.translate(-W.x*T,-W.y*T);const at=(x,y)=>[x*T,y*T],inside=(x,y)=>x>=0&&y>=0&&x<N&&y<N;
 const corners=[[-cam.uMax,cam.vFar],[cam.uMax,cam.vFar],[-cam.uMax,cam.vNear],[cam.uMax,cam.vNear]].map(([u,v])=>turned(u/T,v/T,-th)),xs=corners.map(p=>p[0]+W.x),ys=corners.map(p=>p[1]+W.y),x0=Math.floor(Math.min(...xs)-.5),x1=Math.ceil(Math.max(...xs)+.5),y0=Math.floor(Math.min(...ys)-.5),y1=Math.ceil(Math.max(...ys)+.5);
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(inside(x,y))ground(g,...at(x,y),T,x,y,road(x,y),blockAt(x,y),hsh(x,y),t,{l:road(x-1,y),r:road(x+1,y),u:road(x,y-1),d:road(x,y+1),x:REAL?REAL.cross[y*N+x]:x%4==0&&y%4==0});
 if(W.path.length){g.strokeStyle='#ffd23f';g.lineWidth=8;g.lineCap='round';g.setLineDash([2,16]);g.lineDashOffset=-t*30;g.beginPath();g.moveTo(...at(W.x,W.y));for(const p of W.path)g.lineTo(...at(...p));g.stroke();g.setLineDash([])}
 // the range you can reach, with a radar pulse running out to it
 {const[a,b]=at(W.x,W.y),pulse=calm?1:t*.6%1;const ring=(r,col,width,alpha)=>{g.strokeStyle=col;g.lineWidth=width;g.globalAlpha=alpha;g.beginPath();g.arc(a,b,r*T,0,TAU);g.stroke()};g.fillStyle='#5ff0ff';g.globalAlpha=.1;g.beginPath();g.arc(a,b,REACH*T,0,TAU);g.fill();ring(REACH,'#8ffaf2',6,.9);ring(REACH*1.28,'#7fb6ff',3,.6);ring(REACH*1.5,'#c99bff',3,.45);ring(.45,'#8ffaf2',5,.9);dial(g,a,b,REACH*T);g.strokeStyle='#8ffaf2';g.globalAlpha=(1-pulse)*.6;g.lineWidth=10;g.beginPath();g.arc(a,b,pulse*REACH*T,0,TAU);g.stroke();g.globalAlpha=1}
 sky(c,cam,hour,t);cam.lay(c,street,res);haze(c,cam,hour);
 // ---- everything that stands up, far things first
 const up=[],put=(x,y,draw,front)=>{const[u,v]=turned((x-W.x)*T,(y-W.y)*T,th);if(v<cam.vFar||v>cam.vNear+T)return;const[X,Y,s]=cam.project(u,v);if(X<-T*s||X>w+T*s)return;up.push({v,draw(){c.save();c.translate(X,Y);c.scale(s,s);if(front&&v>T*.2&&Math.abs(u)<T*1.2)c.globalAlpha=.45;draw(c);c.restore()}})};
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(inside(x,y)&&!road(x,y)){put(x,y+.3,c=>scenery(c,0,-T*.3,T,blockAt(x,y),hsh(x,y),t),1)}
 shown=[];
 for(const m of [...targets(),{kind:'me',x:W.x,y:W.y}]){const bob=calm?0:Math.sin(W.t*4+(m.ph||0));
  if(m.kind=='me'){const k=calm?1:Math.min(1,(W.t-(W.turnAt??-9))/.22),[face,flip]=k<.5?W.was:[W.face??'b',W.flip||1],key='wren'+face+(W.mv&&!calm?1:''),way=(x,y)=>{const[u,v]=turned(x,y,th);return Math.atan2(u,v)},
    near1=W.mobs.reduce((a,b)=>near(b)<(a?near(a):REACH*1.6)?b:a,null);put(m.x,m.y,c=>{c.fillStyle='#14081c55';c.beginPath();c.ellipse(0,0,34*FIGURE,12*FIGURE,0,0,TAU);c.fill();
    if(mapHero(c,settle(S.hero),125.4*FIGURE,{to:way(...W.dir),walk:W.mv,eye:near1?way(near1.x-W.x,near1.y-W.y):null,calm}))return;c.scale(flip*(.3+.7*Math.abs(2*k-1))/* a turn narrows the figure, then opens on the new view */,1);spr(c,key,0,0,112*FIGURE,{t:W.t})})}
  else{const[u,v]=turned((m.x-W.x)*T,(m.y-W.y)*T,th);if(v<cam.vFar||v>cam.vNear)continue;const[X,Y,s]=cam.project(u,v),tall=m.kind=='depot'?96:76;shown.push({m,X,Y,s,v});
   put(m.x,m.y,c=>drawSpot(c,m,t,tall,m.kind=='mob'&&bob>.4?-3:0,mobWay(m,th)),m.kind!='mob')}}
 up.sort((a,b)=>a.v-b.v);for(const o of up)o.draw();tendHexlings(calm);
 for(const{m,X,Y,s}of shown){if(s<.6||X<0||X>w)continue;const n=spotName(m).toUpperCase();c.font='800 11px Figtree,sans-serif';c.textAlign='center';const tw=c.measureText(n).width+14,y=Y+6*s;
  // a label never covers you: it moves aside of your figure
  const[mx,my]=cam.project(0,0),x=y+19>my-104*FIGURE&&y<my+4&&Math.abs(X-mx)<tw/2+26?mx+(X<mx?-1:1)*(tw/2+28):X;c.fillStyle='#1d3a52e0';c.strokeStyle='#8fe9ff';c.lineWidth=1;c.beginPath();c.roundRect(x-tw/2,y,tw,19,5);c.fill();c.stroke();c.fillStyle='#fff';c.fillText(n,x,y+14)}
 tracker();detect()}
// The three Hexlings closest to you, tappable.
let trackerKey='';
function tracker(){const list=W.mobs.slice().sort((a,b)=>near(a)-near(b)).slice(0,3),key=list.map(m=>m.k+m.x+','+m.y+':'+Math.round(near(m))).join();if(key==trackerKey)return;trackerKey=key;
 $('near').innerHTML=list.map((m,i)=>`<button data-i="${i}" aria-label="${CR[m.k].n}, ${Math.round(near(m))*20} metres"><img src="${icon(m.k)}" alt=""><small>${Math.round(near(m))*20} m</small></button>`).join('');$('near').list=list}
$('near').onclick=e=>{const b=e.target.closest('button');if(b){const m=$('near').list[+b.dataset.i];choose(m,m.x,m.y)}};
const COMPASS=['north','north-east','east','south-east','south','south-west','west','north-west'];
const wayTo=m=>`${Math.round(near(m)*20)} m ${COMPASS[Math.round(((Math.atan2(m.x-W.x,W.y-m.y)/DEG_+360)%360)/45)%8]}`;
function choose(hit,x,y){spotNote(hit);if(gps){if(!hit)return tip('GPS is moving you. Walk towards a Hexling, then tap it.');if(near(hit)>REACH)return tip(`${spotName(hit)} is ${wayTo(hit)} of you. Walk closer, then tap it.`);return arrive(hit)}
 if(!hit){tip('Tap a Hexling to battle, a Data Node for scripts, a Workshop to trade and forge, or a Relay Vault.');return walkTo(x,y)}
 tip(hit.kind=='mob'?`Walking to ${CR[hit.k].n}.`:hit.kind=='depot'?'A giant Hex-Wall is here. It is tough: bring a good toolkit.':`Walking to the ${SPOT[hit.kind]}.`);walkTo(hit.x,hit.y,hit)}
// a drag turns the map; a tap chooses
// two fingers, or a mouse wheel, bring the map closer or further away
let touch=null,pinch=null;const fingers=new Map(),gap=()=>{const[a,b]=[...fingers.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])||1},zoomTo=z=>{VIEW.zoom=S.set.zoom=clamp(z,.8,1.5)};
$('mc').addEventListener('wheel',e=>{e.preventDefault();if(!VIEW.ar)zoomTo(VIEW.zoom*Math.exp(-e.deltaY*.0012))},{passive:false});
$('mc').addEventListener('pointerdown',e=>{$('bot').classList.remove('open');fingers.set(e.pointerId,[e.clientX,e.clientY]);if(fingers.size==2&&!VIEW.ar){pinch={d:gap(),z:VIEW.zoom};touch=null;return}if(fingers.size>2)return;touch={x:e.clientX,y:e.clientY,last:e.clientX,drag:false};try{e.target.setPointerCapture(e.pointerId)}catch{}});
$('mc').addEventListener('pointermove',e=>{if(fingers.has(e.pointerId))fingers.set(e.pointerId,[e.clientX,e.clientY]);if(pinch&&fingers.size>1)return zoomTo(pinch.z*gap()/pinch.d);if(!touch)return;if(Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>10)touch.drag=true;if(touch.drag)VIEW.turn=ang(VIEW.turn-(e.clientX-touch.last)*.4);touch.last=e.clientX});
$('mc').addEventListener('pointercancel',e=>{fingers.delete(e.pointerId);touch=pinch=null});
$('mc').addEventListener('pointerup',e=>{fingers.delete(e.pointerId);if(pinch){pinch=null;touch=null;return save()}const was=touch;touch=null;if(!was||was.drag||!cam&&!VIEW.ar)return;const r=e.target.getBoundingClientRect(),X=e.clientX-r.left,Y=e.clientY-r.top;
 // the nearest standing thing under the finger wins; otherwise walk to that spot on the ground
 const hit=shown.filter(o=>Math.abs(X-o.X)<40*o.s&&Y>o.Y-105*o.s&&Y<o.Y+26*o.s).sort((a,b)=>b.v-a.v)[0];
 if(VIEW.ar){if(hit)choose(hit.m,hit.m.x,hit.m.y);return}const[u,v]=turned(...cam.unproject(X,Y),-VIEW.th*DEG_);choose(hit?.m,W.x+u/T,W.y+v/T)});
// ---------- Compass
function compass(e){let h=e.webkitCompassHeading;if(h==null){if(!e.absolute||e.alpha==null)return;h=360-e.alpha;
  // held upright, the direction the back of the phone faces matters, not the top edge
  if(Math.abs(e.beta||0)>45){const a=e.alpha*DEG,b=e.beta*DEG,g=(e.gamma||0)*DEG;h=Math.atan2(-(Math.cos(a)*Math.sin(g)+Math.cos(g)*Math.sin(a)*Math.sin(b)),-(Math.sin(a)*Math.sin(g)-Math.cos(a)*Math.cos(g)*Math.sin(b)))/DEG}}
 VIEW.compass=(h+360)%360}
addEventListener('deviceorientationabsolute',compass);addEventListener('deviceorientation',e=>{if(e.webkitCompassHeading!=null||e.absolute)compass(e)});
const askCompass=()=>{try{window.DeviceOrientationEvent?.requestPermission?.().catch(()=>{})}catch{}};
$('bNorth').onclick=()=>{VIEW.turn=0;sound('tap')};
// ---------- AR navigation: the camera, with everything nearby in its real direction
function setView(ar){VIEW.ar=ar;$('bView').querySelector('span').textContent=ar?'Map':'Scanner';$('bView').setAttribute('aria-pressed',ar);document.body.classList.toggle('arnav',ar)}
$('bView').onclick=async()=>{if(VIEW.ar){setView(false);camOff();return}askCompass();setView(true);
 try{await camOn();tip('AR view. Turn to look around. Stay aware of traffic.')}catch{tip('No camera, so showing directions on a plain background. Drag to look around.')}};
function drawNav(c,w,h,t,th){c.clearRect(0,0,w,h);const FOV=35;
 if(!document.body.classList.contains('cam')){const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#3a2a55');g.addColorStop(.52,'#f2a65a');g.addColorStop(.53,'#6b4659');g.addColorStop(1,'#33121f');c.fillStyle=g;c.fillRect(0,0,w,h)}
 const list=targets().map(m=>{const dx=m.x-W.x,dy=m.y-W.y,d=Math.hypot(dx,dy);return{m,d,rel:ang(Math.atan2(dx,-dy)/DEG-VIEW.th)}}).filter(o=>o.d<=12).sort((a,b)=>b.d-a.d);
 shown=[];for(const{m,d,rel}of list){if(Math.abs(rel)>FOV+8)continue;const X=w/2+rel/FOV*w/2,s=clamp(2.4/(1+d*.4),.5,1.5),Y=h*(.5+.22/(1+d*.35));shown.push({m,X,Y,s,v:-d});
  c.save();c.translate(X,Y);c.scale(s,s);drawSpot(c,m,t,m.kind=='depot'?110:90,calm?0:Math.sin(W.t*3+(m.ph||0))*4,d<6?0:Math.sin((m.ph||0)*7+(calm?0:W.t*.25))*.9);c.restore();
  const n=`${spotName(m)}  ${Math.round(d*20)} m`;c.font='800 12px Figtree,sans-serif';c.textAlign='center';const tw=c.measureText(n).width+14;c.fillStyle=d<=REACH?'#17697a':INK;c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.roundRect(X-tw/2,Y+6,tw,19,9);c.fill();c.stroke();c.fillStyle='#fff';c.fillText(n,X,Y+20)}
 // nothing in sight: point to the closest Hexling
 const next=list.filter(o=>o.m.kind=='mob').at(-1);if(next&&Math.abs(next.rel)>FOV+8){const right=next.rel>0,X=right?w-26:26;c.fillStyle='#ffd23f';c.strokeStyle=INK;c.lineWidth=3;c.beginPath();c.moveTo(X+(right?14:-14),h*.5);c.lineTo(X-(right?10:-10),h*.5-18);c.lineTo(X-(right?10:-10),h*.5+18);c.closePath();c.fill();c.stroke()}
 tendHexlings(calm);radar(c,58,150,42,list.map(o=>[o.m.x-W.x,o.m.y-W.y,o.m.kind=='mob'?'#ff6a8a':o.m.kind=='kiosk'?'#8ffaf2':'#ffd23f']),th);tracker()}
const screenOf=(x,y)=>cam.project(...turned((x-W.x)*T,(y-W.y)*T,VIEW.th*DEG_));
$('bMenu').onclick=()=>{const o=$('bot').classList.toggle('open');$('bMenu').setAttribute('aria-expanded',o);sound('tap')};
// ---------- Data Nodes: swipe or tap the disc to collect
let atPost=null;
function openPost(p){atPost=p;show('stop');const wait=p.cd>W.t;$('disc').classList.remove('spin');$('disc').disabled=wait;$('got').textContent=wait?`Recharging. Ready in ${Math.ceil(p.cd-W.t)} s.`:'Swipe or tap the disc to spin it.'}
function spin(){const p=atPost;if(!p||p.cd>W.t)return;p.cd=W.t+60;$('disc').disabled=true;void $('disc').offsetWidth;$('disc').classList.add('spin');
 const got=Array.from({length:Math.random()<.25?2:1},()=>pick(Object.keys(ST).filter(k=>!CR[k])));for(const k of got)S.own[k]=(S.own[k]||0)+1;S.boost=1;S.spun++;S.news.book=1;const done=quest({t:'node',at:`${p.x},${p.y}`});save();sound('pickup');
 $('got').textContent=`You got ${got.map(k=>ST[k].n).join(' and ')}. Your next battle starts with extra charge.${done.length?` ${done[0].join('. ')}`:''}`;tip($('got').textContent)}
$('disc').onclick=spin;$('disc').addEventListener('pointerup',e=>{if(e.pointerType!='mouse')spin()});
// ---------- AR: camera, phone orientation, look-around search
const DEG=Math.PI/180,ang=d=>((d+540)%360+360)%360-180;
const L={yaw:0,pitch:0,sy:null,sp:0,p0:0,on:0};           // drag offset + smoothed sensor heading
const look=()=>({yaw:L.yaw+(L.on?L.sy:0),pitch:L.pitch+(L.on?L.sp-L.p0:0)});
function orient(e){if(e.alpha==null||e.beta==null)return;const a=e.alpha*DEG,b=e.beta*DEG,g=(e.gamma||0)*DEG,sa=Math.sin(a),ca=Math.cos(a),sb=Math.sin(b),cb=Math.cos(b),sg=Math.sin(g),cg=Math.cos(g);
 const x=-(ca*sg+cg*sa*sb),y=-(sa*sg-ca*cg*sb),z=-(cb*cg),h=Math.atan2(x,y)/DEG,p=Math.asin(clamp(z,-1,1))/DEG;
 if(!L.on){L.on=1;L.sy=h;L.sp=L.p0=p}else{L.sy=ang(L.sy+ang(h-L.sy)*.3);L.sp+=(p-L.sp)*.3}}
addEventListener('deviceorientation',orient);
let stream=null,camN=0;
function camOff(){camN++;document.body.classList.remove('cam');if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}$('vid').srcObject=null}
async function camOn(){const n=++camN;if(!navigator.mediaDevices?.getUserMedia)throw Error('none');const st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280}}});if(n!=camN){st.getTracks().forEach(t=>t.stop());return}
 stream=st;$('vid').srcObject=st;$('vid').play().catch(()=>{});document.body.classList.add('cam')}
$('bAR').onclick=async()=>{$('bot').classList.remove('open');if(S.ar){S.ar=0;save();hud();return tip('AR camera off. Hexlings appear in the painted city.')}
 tip('Asking for your camera. Nothing is recorded or sent anywhere.');
 for(const E of[window.DeviceOrientationEvent,window.DeviceMotionEvent])try{E?.requestPermission?.().catch(()=>{})}catch{}
 S.ar=1;save();                                             // allowing the camera may reload the page, so remember the wish first
 try{if(window.claude?.use){const p=await Promise.race([claude.use('permissions'),new Promise(r=>setTimeout(r,2500,null))]);await p?.request?.(['camera','motion'])}}catch{}
 try{await camOn();if(scr=='map')camOff();S.ar=1;tip('AR camera on. Walk to a Hexling, then look around to find it.')}
 catch(e){S.ar=0;tip(e.name=='NotFoundError'?'No camera found on this device. You can still drag to look around.':'Camera access is blocked. Allow the camera for this site in your browser settings. You can still drag to look around.')}save();hud()};
let E=null;
function meet(m){camOff();const k=m.k||'hexwall',v=look();if(S.set.skip){S.seen[k]=1;E={m,k};return engage()}E={m,k,yaw:v.yaw+(Math.random()<.5?-1:1)*(45+rnd(50)),pitch:v.pitch-9,lock:0,t:0};L.vx=0;S.seen[k]=1;show('ar');setTimeout(()=>deep?.expect(k,m),400);/* built while you look around, so the battle opens at once */$('at').textContent=`${CR[k].n} is close. Look around to find it.`;sound('detect');
 if(S.ar)camOn().catch(()=>{if(E)$('at').textContent='The camera didn’t start. Drag to look around instead.'})}
// Selecting a Hexling boots into the Grid, then battle leaves AR for a flat grid.
function engage(){const{m,k}=E;E=null;camOff();show('boot');const lines=['> link established',`> target: ${CR[k].n.toLowerCase()}.hex`,`> grid energy ${Math.round(S.energy)}%`,'> jack in'];const el=$('boot-log');el.textContent='';$('boot-face').src=painted(k);$('boot-name').textContent=CR[k].n;
 const gap=calm?60:280;lines.forEach((t,i)=>setTimeout(()=>{el.textContent+=t+'\n';sound('boot',{i})},i*gap));setTimeout(()=>{if(scr=='boot')startFight(m)},lines.length*gap+200)}
$('aSkip').onclick=()=>E&&engage();$('aBack').onclick=()=>{E=null;tip('You slipped away. Tap a Hexling to try again.');show('map')};
// Painted street that turns with you when there is no camera
function pano(c,w,h,yaw,hy){const sky=c.createLinearGradient(0,0,0,hy+8);sky.addColorStop(0,'#7c2f63');sky.addColorStop(.55,'#d9566a');sky.addColorStop(1,'#ffb07a');c.fillStyle=sky;c.fillRect(0,0,w,h);const pp=w/48,at=(d)=>w/2+ang(d-yaw)*pp;c.fillStyle='#ffd9a0';c.beginPath();c.arc(at(18),hy-60,Math.min(80,w*.19),0,TAU);c.fill();
 for(const[col,k,b,st]of[['#e2705f',7,0,6],['#c94f58',3,6,7.5]]){c.fillStyle=col;for(let d=0;d<360;d+=st){const x=at(d);if(x<-120||x>w+120)continue;const H=40+hsh(d*2,k)*110;c.fillStyle=col;c.fillRect(x-st*pp*.46,hy+b-H,st*pp*.92,H+12);c.fillStyle='#ffe9a8';for(let i=0;i<3;i++)for(let j=14;j<H-6;j+=20)if(hsh(d+i,j+k)>.55)c.fillRect(x-st*pp*.3+i*st*pp*.22,hy+b-H+j-6,st*pp*.12,8);c.fillStyle=col;if(hsh(d*2,k+1)>.6)c.fillRect(x-3,hy+b-H-16,6,18)}}
 c.fillStyle='#f3d2c3';c.fillRect(0,hy+8,w,h);c.fillStyle='#e9b9a8';for(let d=0;d<360;d+=9){const x=at(d);if(x>-200&&x<w+200){c.beginPath();c.moveTo(x-3,hy+8);c.lineTo(x+3,hy+8);c.lineTo(w/2+(x-w/2)*3+9,h);c.lineTo(w/2+(x-w/2)*3-9,h);c.fill()}}}
function stepAR(dt){E.t+=dt;const v=look(),dx=ang(E.yaw-v.yaw),dy=E.pitch-v.pitch;if(Math.abs(dx)<8&&Math.abs(dy)<16){if(!E.lock){$('at').textContent=`Found ${CR[E.k].n}! Hold steady.`;sound('scanLock')}E.lock+=dt/1.1;if(E.lock>=1)engage()}else{if(E.lock)$('at').textContent=`Lost it. ${CR[E.k].n} is to your ${dx<0?'left':'right'}.`;E.lock=0;if(E.t>2.5&&!E.h){E.h=1;$('at').textContent=(L.on?'Turn with your phone':'Drag the view')+`. It’s to your ${dx<0?'left':'right'}.`}}}
function drawAR(){const[c,w,h]=fit($('ac'));if(!w)return;c.clearRect(0,0,w,h);const v=look(),pp=w/48,dx=ang(E.yaw-v.yaw),x=w/2+dx*pp,hy=h*.42+(v.pitch-(E.pitch+9))*pp*.8,y=hy+h*.22,s=Math.min(w*.5,h*.3)*(E.m.kind=='depot'?1.3:1),z=s*FIGURE;
 if(!document.body.classList.contains('cam'))pano(c,w,h,v.yaw,hy);
 if(x>-s*.4&&x<w+s*.4){c.strokeStyle='#ffd23f';c.lineWidth=5;c.setLineDash([12,9]);c.lineDashOffset=calm?0:-E.t*20;c.beginPath();c.ellipse(x,y,z*.58,z*.17,0,0,TAU);c.stroke();c.setLineDash([]);c.save();c.translate(x,y);const solid=(E.m.kind=='mob'||E.m.kind=='depot')&&mapHexling(c,E.m,{to:-dx*DEG,near:E.t>1.5,k:s/76});c.restore();if(solid)tendHexlings(calm);else spr(c,E.k,x,y-(calm?0:Math.abs(Math.sin(E.t*3))*10),z,{sq:calm?1:1+Math.sin(E.t*6)*.03});
  if(E.lock>0){c.strokeStyle='#fff';c.lineWidth=9;c.lineCap='round';c.beginPath();c.arc(x,y-z*.5,z*.72,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,E.lock));c.stroke()}}
 else{const d=Math.sign(dx),a=d>0?w-42:42;c.fillStyle='#ffd23f';c.strokeStyle=INK;c.lineWidth=4;c.lineJoin='round';c.beginPath();c.moveTo(a+d*22,h*.45);c.lineTo(a-d*14,h*.45-26);c.lineTo(a-d*14,h*.45+26);c.closePath();c.fill();c.stroke()}}
let dr=null;$('ac').addEventListener('pointerdown',e=>{dr=[e.clientX,e.clientY];try{e.target.setPointerCapture(e.pointerId)}catch{}});
$('ac').addEventListener('pointermove',e=>{if(!dr)return;const pp=e.target.clientWidth/48;L.yaw-=(e.clientX-dr[0])/pp;L.pitch=clamp(L.pitch+(e.clientY-dr[1])/pp*.5,-14,14);dr=[e.clientX,e.clientY]});
addEventListener('pointerup',()=>dr=null);addEventListener('pointercancel',()=>dr=null);
document.addEventListener('visibilitychange',()=>{if(document.hidden)camOff();else if(S.ar&&scr=='ar'||VIEW.ar&&scr=='map')camOn().catch(()=>{})});
// ---------- GPS: only offered when the game runs on its own secure site
if(window===top&&isSecureContext&&navigator.geolocation)$('bGPS').hidden=false;
if(window===top)$('bStreets').hidden=false; // real streets need a connection, not GPS
const setGps=on=>{$('bGPS').textContent='Walk with GPS: '+(on?'on':'off');$('bGPS').setAttribute('aria-pressed',!!on)};
function setStreets(){$('bStreets').textContent='Real streets: '+(!S.streets?'off':gps||!S.place?'on':S.place.n);$('bStreets').setAttribute('aria-pressed',!!S.streets);$('osm').hidden=!REAL}
// Kiosks and the depot sit on fixed tiles of the invented city, so they move to the nearest real street.
// On real streets the Data Nodes stand at public landmarks, when enough are mapped.
const HOME=KI.map(o=>[o.x,o.y,'','',o.kind]),DHOME=[DEP.x,DEP.y];
function useMap(grid,x,y){REAL=grid;const marks=grid?.marks?.length>=3?grid.marks:null;
 // a landmark becomes a Relay Vault, a Workshop or a Data Node, in that order of turn
 KI.length=0;(marks||HOME).forEach(([hx,hy,name,sort,kind],i)=>{const[a,b]=grid?nearestRoad(grid,hx,hy,true):[hx,hy];KI.push({kind:kind||['vault','shop','kiosk','kiosk'][i%4],x:a,y:b,cd:0,name,sort})});
 [DEP.x,DEP.y]=grid?nearestRoad(grid,...DHOME,true):DHOME;
 [W.x,W.y]=grid?nearestRoad(grid,x,y):[20,20];W.path=[];W.goal=null;W.mobs=[];TR=null;for(let i=0;i<3;i++){const p=spot();if(p)spawn(p.x,p.y)}refill();setStreets();hud()}
// The area on the map now. Areas already fetched are kept on the phone for a month, so they load at once and are not asked for twice.
const MAPS={},AREA={key:null,c:null,busy:false,tried:0},KEPT='gridwalkers-maps-2',MONTH=30*864e5;
try{localStorage.removeItem('gridwalkers-maps')/* kept before safe places were known */}catch{}
function keep(key,grid){try{const all=JSON.parse(localStorage.getItem(KEPT)||'{}');if(!grid)return all[key]&&Date.now()-all[key].at<MONTH?unpack(all[key].g):null;
  all[key]={at:Date.now(),g:pack(grid)};for(const k of Object.keys(all).sort((a,b)=>all[b].at-all[a].at).slice(12))delete all[k];localStorage.setItem(KEPT,JSON.stringify(all))}catch{}return null}
// Only the rounded centre of an area leaves the phone, and only while real streets are on: the area you are in with GPS,
// or without it the town you picked. `here` is a position; `arrive` says you have just come to a picked town.
async function loadStreets(here,arrive=false){const c=snap(...here),key=c.join(),byGps=!!gps,place=S.place;if(AREA.busy||REAL&&AREA.key==key)return;AREA.busy=true;
 try{if(MAPS[key]===undefined)MAPS[key]=keep(key);if(MAPS[key]===null){if(!byGps)tip(arrive?`Fetching the streets of ${place.n}.`:'Fetching the next streets.');const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:new URLSearchParams({data:query(c,N)}),signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(r.status);MAPS[key]=buildStreets((await r.json()).elements,c,N)||false;if(MAPS[key])keep(key,MAPS[key])}
  if(!S.streets||!!gps!=byGps||!byGps&&S.place!=place)return;/* changed while it loaded */
  if(!MAPS[key]){if(byGps)return tip('Too few mapped streets here. Keeping the invented city.');if(REAL)return tip('No more mapped streets that way.');S.place=null;S.streets=0;save();setStreets();return tip(`Too few mapped streets in ${place.n}. Try another place.`)}
  // Hexlings you can still see stay where they are when the next piece of the map takes over
  const was=REAL&&AREA.c&&{mobs:W.mobs,at:toTile(AREA.c,c,N).map(v=>Math.round(v-(N-1)/2))};
  AREA.key=key;AREA.c=c;const at=toTile(byGps?gps.here:here,c,N);useMap(MAPS[key],...at);
  if(was){const stay=was.mobs.map(m=>({...m,x:m.x+was.at[0],y:m.y+was.at[1]})).filter(m=>road(m.x,m.y)&&safe(m.x,m.y));W.mobs=[...stay,...W.mobs.filter(m=>stay.every(o=>near(o,m)>1.5))].slice(0,9)}
  if(byGps){gps.t=at;[W.x,W.y]=at;tip('Your streets are on the map. Stay aware of traffic.')}else if(arrive)tip(`These are the streets of ${place.n}. Tap one to walk.`);else tip('Tap a street to walk. Tap a Hexling to meet it.')}
 catch{if(gps||S.place)tip('Couldn’t fetch the map. Keeping what you have; it will try again.')}
 finally{AREA.busy=false;AREA.tried=Date.now()}}
const loadPlace=()=>{if(S.streets&&S.place&&!gps){AREA.key=null;loadStreets([S.place.la,S.place.lo],true)}};
// Without GPS the next streets are fetched when you stop near the edge of these.
function edge(){if(gps||!S.streets||!S.place||AREA.busy||W.path.length)return;if(!REAL){if(Date.now()-AREA.tried>30000)loadPlace();return}
 if(Math.max(Math.abs(W.x-20),Math.abs(W.y-20))>12&&Date.now()-AREA.tried>8000)loadStreets(fromTile([W.x,W.y],AREA.c,N))}
function gpsOff(){navigator.geolocation.clearWatch(gps.id);gps=null;setGps(0);if(REAL){AREA.key=null;useMap(null)}loadPlace();setStreets()}
$('bGPS').onclick=()=>{if(gps){gpsOff();return tip('GPS off. Tap a street to walk.')}
 $('bot').classList.remove('open');askCompass();if(REAL){AREA.key=null;useMap(null)}/* a town picked by hand gives way to where you are */gps={};setGps(1);setStreets();tip('Finding you. Stay aware of traffic and look up while you walk.');
 gps.id=navigator.geolocation.watchPosition(({coords:q})=>{if(!gps||q.accuracy>45)return;gps.here=[q.latitude,q.longitude];markWifi();
  if(!gps.a){gps.a=[q.latitude,q.longitude];gps.o=[Math.round(W.x),Math.round(W.y)];gps.l=[0,0];gps.at=Date.now();if(S.streets)loadStreets(gps.here);return tip('GPS ready. 20 m on foot is one tile.')}
  const ex=(q.longitude-gps.a[1])*111320*Math.cos(q.latitude*DEG),no=(q.latitude-gps.a[0])*110574,d=Math.hypot(ex-gps.l[0],no-gps.l[1]);if(d<6)return;gps.l=[ex,no];const secs=(Date.now()-gps.at)/1000;gps.at=Date.now();if(d<=200){if(onFoot(d,secs))walked(d);else tip('Moving too fast to count. Walk to earn distance.')}
  let x,y;
  if(REAL){[x,y]=toTile(gps.here,AREA.c,N);gps.t=[x,y];if(Math.max(Math.abs(x-20),Math.abs(y-20))>12&&Date.now()-AREA.tried>20000)loadStreets(gps.here);if(Math.hypot(x-W.x,y-W.y)>12){W.x=x;W.y=y;refill()}return hud()}
  else{const wr=v=>((v%40)+40)%40;x=wr(gps.o[0]+ex/20);y=wr(gps.o[1]-no/20);if(S.streets&&Date.now()-AREA.tried>20000)loadStreets(gps.here)}
  if(Math.hypot(x-W.x,y-W.y)>12){[W.x,W.y]=[Math.round(x/4)*4,Math.round(y)];W.path=[];refill()}else walkTo(x,y);hud()},
  e=>{if(e.code==1){gpsOff();tip('Location is blocked. Allow it in your browser to walk with GPS.')}else tip('No GPS signal yet. Try outdoors.')},{enableHighAccuracy:true,maximumAge:2000})};
// ---------- Real streets: the screen says what is sent and where, and nothing is until you choose there
$('bStreets').onclick=()=>show('where');
function whereSheet(){$('whereNow').textContent=!S.streets?'Now: the invented city.':gps?'Now: the streets around you.':S.place?`Now: ${S.place.n}.`:'Now: waiting for GPS.';$('whereOff').hidden=!S.streets;$('whereGps').hidden=$('bGPS').hidden;$('found').textContent='';
 $('towns').innerHTML=TOWNS.map((t,i)=>`<button data-i="${i}" aria-pressed="${!!S.streets&&S.place?.n==t.n}"><b>${t.n}</b><small>${t.p}</small></button>`).join('')}
function goPlace(p){S.streets=1;S.place={n:p.n,la:p.la,lo:p.lo};save();if(gps)gpsOff();else loadPlace();setStreets();show('map')}
$('towns').onclick=e=>{const b=e.target.closest('button');if(b)goPlace(TOWNS[+b.dataset.i])};
$('whereGps').onclick=()=>{S.streets=1;S.place=null;save();show('map');if(!gps)$('bGPS').click();else if(gps.here)loadStreets(gps.here);setStreets()};
$('whereOff').onclick=()=>{S.streets=0;S.place=null;save();AREA.key=null;if(REAL)useMap(null);setStreets();show('map');tip('Real streets off.')};
// A search is sent only when you press the button, one at a time. The answers are other people's words, so they are shown as plain text.
let places=[];
$('findForm').onsubmit=async e=>{e.preventDefault();const q=$('findText').value.trim(),go=$('findForm').lastElementChild,out=$('found');if(q.length<2||go.disabled)return;go.disabled=true;out.textContent='Searching.';$('findText').blur();
 try{const r=await fetch('https://nominatim.openstreetmap.org/search?'+new URLSearchParams({q,format:'jsonv2',limit:6,'accept-language':navigator.language||'en'}),{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error(r.status);
  places=(await r.json()).map(o=>{const[n,...rest]=String(o.display_name||'').split(', ');return{n:n.slice(0,28),p:rest.slice(0,3).join(', ').slice(0,80),la:+o.lat,lo:+o.lon}}).filter(o=>o.n&&Number.isFinite(o.la+o.lo));
  out.textContent=places.length?'':'Nothing found. Try a town or suburb.';for(const[i,o]of places.entries()){const b=document.createElement('button'),n=document.createElement('b'),p=document.createElement('small');b.dataset.i=i;n.textContent=o.n;p.textContent=o.p;b.append(n,p);out.append(b)}}
 catch{out.textContent='The search didn’t answer. Try again in a moment, or pick a town below.'}setTimeout(()=>go.disabled=false,1100)};
$('found').onclick=e=>{const b=e.target.closest('button');if(b)goPlace(places[+b.dataset.i])};
setStreets();
// ---------- Battle
let B=null,queue=[],acc=0,again=null;const held={};
// The practice fight: an ordinary battle, stepped through its lessons.
function startTraining(){camOff();const T=createTraining({seed:1+ri(1e6),parts:S.parts,ultima:ultimaOf(S)});B=T.B;B.p.frame=S.frame;Object.assign(B,{T,m:{kind:'train',k:'hexchrono'},fx:[],sh:0,zone:'crossing'});queue=[];acc=0;for(const o of[B.p,...B.en]){o.x=o.c;o.y=o.r;o.fl=0}
 for(const k in held)held[k]=0;if(S.coach)delete S.coach.fight;show('fight');hand();msg('');sound('battleStart')}
const PRAISE=['Good.','That’s it.','Nicely done.','Just like that.'];
function lessonCard(){const T=B.T,el=$('lesson');el.hidden=!T||B.over;$('fight').classList.toggle('training',!!T);if(!T)return void delete $('fight').dataset.teach;
 const L=lesson(T),t=`${T.i+1} of ${LESSONS.length}: ${L.n}`,p=T.rest?PRAISE[T.i%PRAISE.length]:T.oops||L.say,n=L.goal>1?'●'.repeat(T.count)+'○'.repeat(L.goal-T.count):'',mark=T.rest?'':L.mark(B);
 if(el.children[0].textContent!=t)el.children[0].textContent=t;if(el.children[1].textContent!=p)el.children[1].textContent=p;if(el.children[2].textContent!=n)el.children[2].textContent=n;el.classList.toggle('good',!!T.rest);el.classList.toggle('oops',!T.rest&&!!T.oops);$('fight').dataset.teach=mark}
function endTraining(b){const first=!S.trained;S.trained=1;S.seen.hexchrono=1;if(first){S.bits.hexchrono=(S.bits.hexchrono||0)+40;S.news.alb=1}save();
 result('hexchrono','Training done!',[['You know every button now',S.wins?'':'The streets are full of Hexlings to try them on.'],...(first?[['+40 Hex-Chrono Bits','A gift from Dee. Forge its Script under Crafting.']]:[])],{won:true})}
function startFight(m){const boss=m.kind=='depot'||!!m.boss;camOff();
 B=createBattle({seed:m.seed??crypto.getRandomValues(new Uint32Array(1))[0],kind:boss?'hexwall':m.k,boss,level:m.level??level()+(m.vault?VAULT.stage:0),stage:m.stage??level()+(m.vault?VAULT.stage:0),deck:S.deck,levels:S.lv,parts:S.parts,ultima:ultimaOf(S),charge:m.charge??(S.boost?Math.max(5,startCharge(S.energy)):startCharge(S.energy))});if(m.hp!=null)B.p.hp=Math.min(B.p.max,m.hp);
 if(m.vault&&VAULT.hp!=null)B.p.hp=VAULT.hp;
 B.p.frame=S.frame;Object.assign(B,{m,fx:[],sh:0,zone:boss?'depot':m.zone??zone(Math.round(m.x),Math.round(m.y))});queue=[];acc=0;for(const o of[B.p,...B.en]){o.x=o.c;o.y=o.r;o.fl=0}
 for(const e of B.en)S.seen[e.k]=1;if(!m.net){S.boost=0;S.energy=0}save();for(const k in held)held[k]=0;show('fight');hand();msg(boss?'The giant Hex-Wall! Watch for the charge.':`${CR[m.k].n}! ${CR[m.k].d.split('. ').pop()}`);sound('battleStart')}
const msg=t=>$('msg').textContent=t;
const handKey=()=>B.p.folder?.join()+'/'+B.p.pile?.at(-1);
function hand(){B.shown=handKey();const next=B.p.pile?.at(-1);$('hand').innerHTML=(B.p.folder||[]).map((k,i)=>`<button class="card" data-i="${i}" data-k="${k}"><img src="${icon(k)}" alt=""><span>${ST[k].n}<small>${ST[k].c} energy${ST[k].hp?`, ${ST[k].hp} health`:''}${lvl(k)>1?`, L${lvl(k)}`:''}</small></span></button>`).join('')+`<div class="next" aria-label="Next Script">${next?`<img src="${icon(next)}" alt=""><span>Next</span>`:'<span>Shuffle</span>'}</div>`}
const fx=(x,y,s,c='#fff')=>B.fx.push({x,y,s,c,t:0});
const spill=(e,n)=>{fx(e.c,e.r+.5,`+${n} Bits`,'#8fd3d6');for(let i=0;i<n;i++)B.fx.push({bit:1,x:e.c,y:e.r,a:rnd(TAU),v:.5+rnd(1.2),t:0,col:pick(['#ffd23f','#8fd3d6','#fff'])})};
// Screen and sound react to what the rules report; they never change the battle.
const SHOW={
 moved:()=>{},
 played:v=>{msg(`${ST[v.card].n}: ${desc(v.card).replace(/^[\w-]+\. /,'')}.`);B.cast=.3;B.skill=0;B.fx.push({name:ST[v.card].n,x:0,y:0,t:0});B.fx.push({use:v.card,l:B.p.c,r:B.p.r,t:0})},
 cooling:v=>msg(`${ST[v.card].n} is still recharging.`),
 bonus:v=>{msg(v.kind=='counter'?'Counter! Half again the damage, and its attack is cancelled.':'Combo! Half again the damage, and it wakes up.');B.fx.push({name:v.kind=='counter'?'COUNTER!':'COMBO!',x:v.c,y:v.r,t:0})},
 overdraw:v=>{msg(`Overdraw: ${v.d} health paid for the missing RAM.`)},
 noCharge:v=>msg(v.card=='capture'?`Debug Script needs ${CAPTURE_COST} RAM.`:`${ST[v.card].n} needs ${ST[v.card].c} RAM.`),
 noTarget:()=>msg('No dazed Hexling in your lane.'),
 hit:v=>{const e=B.en.find(o=>o.id==v.id);if(e)e.fl=.12;B.fx.push({spark:1,x:v.c,y:v.r,t:0});fx(v.c,v.r,v.d)},
 down:v=>{if(v.clone)return;spill(v,v.bits);B.fx.push({die:v.k,caught:v.caught,x:v.c,y:v.r,t:0});if(!v.caught)B.fx.push({boom:1,x:v.c,y:v.r,t:0});},
 heal:v=>{if(!v.side)fx(B.p.c,B.p.r,`+${v.d}`,'#ffd23f')},
 hurt:v=>{B.p.fl=.15;B.sh=.25;fx(B.p.c,B.p.r,v.d,'#ff8a72')},
 beam:v=>{const u=B.fx.findLast(f=>f.use);if(u&&!u.at&&u.t==0)u.at=v.cells;B.fx.push({cells:v.cells,col:v.col,t:0})},
 dazed:()=>msg('It’s dazed! Get in its lane and use the Debug Script.'),
 skill:v=>{msg(`${partName(B.p.bot[v.slot].set,v.slot)}: ${ST[v.card].n}.`);B.cast=.4;B.skill=.4;B.fx.push({name:ST[v.card].n,x:0,y:0,t:0});B.fx.push({use:v.card,l:B.p.c,r:B.p.r,t:0})},
 broke:v=>{if(!v.slot)return msg('It broke free! Weaken it or stun it and try again.');msg(`Your ${partName(v.set,v.slot).toLowerCase()} broke!`);B.sh=.35;B.fx.push({boom:1,x:B.p.c,y:B.p.r,t:0})},
 thrown:()=>{B.cast=.16},
 status:v=>{if(v.id===0)msg(v.kind=='freeze'?'Frozen!':'Stunned!')},
 pull:v=>{if(v.id===0)msg('Hooked!')},
 fork:()=>{},decoy:()=>{},
 pop:v=>{if(!v.gone)msg('Decoy hit! It strikes back.')},
 fire:()=>{},jam:()=>{},
 blocked:()=>{},
 windup:v=>{},
 interrupt:()=>{msg('Interrupted! Its attack was cancelled.')},
 crack:()=>{},
 break:()=>{},
 capture:()=>{B.cast=.3;msg('Debug Script away!')},
 attack:()=>{},
 // Ultimas and the effects that came with the new Scripts
 ultready:v=>{if(v.side)return;msg(`Ultima ready! Tap the gold button for ${ULT[v.card].n}.`)},
 ultima:v=>{if(v.side)msg(`Rival's Ultima: ${ULT[v.card].n}!`);else msg(`${ULT[v.card].n}: ${ULT[v.card].d}.`);B.cast=.5;B.skill=.5;B.sh=.2;B.fx.push({ult:ULT[v.card].n,col:ULT[v.card].col,x:0,y:0,t:0})},
 ultfire:v=>{B.sh=.4;B.fx.push({use:v.card,l:v.side?B.en[0]?.c??1:B.p.c,r:v.side?B.en[0]?.r??1:B.p.r,at:v.cells,t:0})},
 ultmark:v=>{B.fx.push({mark:[v.c,v.r],time:v.time,x:v.c,y:v.r,t:0})},
 ultEmpty:v=>{if(!v.side)msg('The Ultima is still charging. Hit Hexlings to fill it.')},
 ultNone:v=>{if(!v.side)msg('Encore has nothing to repeat. Play a Script first.')},
 noHealth:v=>msg(`${ST[v.card].n} needs more than ${ST[v.card].hp} health.`),
 guarded:v=>{if(!v.side)msg('Bollard guard: half damage!')},
 shielded:()=>{},
 refund:v=>{if(!v.side)fx(B.p.c,B.p.r,'+1 RAM','#ffd23f')},
 overclock:v=>{if(!v.side){fx(B.p.c,B.p.r,`-${ST.overclock.hp} HP +3 RAM`,'#ffd23f')}},
 reroute:v=>{}};
function play(i){if(B&&!B.over)queue.push({play:i})}
// Screen directions to board directions: you are on the left, lanes run top to bottom.
function move(dx,dy){if(B&&!B.over)queue.push({move:[dy,B.duel?.side?dx:-dx]})}
// The Debug Script opens the capture lock; the battle waits, then the throw carries how many rings were locked.
function capture(){if(!B||B.over||lock.open)return;const prey=B.duel?null:B.en.find(e=>e.k&&!e.clone&&!e.held&&e.c==B.p.c&&low(e));
 if(!prey||B.p.ch<CAPTURE_COST||B.p.sure>0)return void queue.push({capture:true});/* the rules say why it cannot be thrown; after Clean Catch it needs no lock */
 held.shot=0;queue=[];msg('');lock.start((h,m)=>catchOdds(prey,h,m),hits=>queue=[{capture:true,hits}])}
// How fast a battle runs: 1 is full speed. It slows both sides, the scripts and the animations alike, so the balance stays the same.
// Duels run at full speed, because both phones have to keep the same time.
const pace=()=>PACES[S.set.pace]||PACES.normal;
function stepFight(dt){for(const f of B.fx)f.t+=dt;B.fx=B.fx.filter(f=>f.t<(f.cells?.28:f.spark?.2:f.die?.9:f.ult?1.3:f.mark?f.time:.8));B.sh=Math.max(0,B.sh-dt);B.cast=Math.max(0,(B.cast||0)-dt);B.skill=Math.max(0,(B.skill||0)-dt);
 for(acc+=dt;acc>=TICK&&!B.done;acc-=TICK)for(const v of B.T?train(B.T,{actions:queue.splice(0),shot:!!held.shot}):step(B,{actions:queue.splice(0),shot:!!held.shot})){deep?.event(v,B);if(v.type!='ultready'&&v.type!='ultima'||!v.side)sound(v.type,v);SHOW[v.type]?.(v)}
 for(const o of[...B.en,...B.fork])if(o.x===undefined){o.x=o.c;o.y=o.r;o.fl=0} // copies and decoys join mid-battle
 const ease=1-Math.exp(-dt*26);for(const o of[B.p,...B.en,...B.fork]){o.x+=(o.c-o.x)*ease;o.y+=(o.r-o.y)*ease;o.fl=Math.max(0,o.fl-dt)}
 if(B.done)finish()}
// A battle can wait, a duel cannot. Leaving is on the pause card; it counts as a loss and the Hexling stays where it was.
// Leaving a duel takes two taps, so a stray thumb cannot do it.
let paused=false;
function hold(){if(!B||B.over||B.duel||lock.open||scr!='fight'||paused)return;paused=true;held.shot=0;queue=[];audio.play('chargeStop');explain.hide();const T=B.T;$('holdT').textContent=T?'Training paused':'Paused';$('holdQuit').textContent=T?'Leave training':'Leave battle';$('holdSkip').hidden=!T||T.i>=LESSONS.length-1;
 $('holdHand').innerHTML=B.p.folder.map(k=>{const[n,d]=inWords(k,S);return`<div><img src="${icon(k)}" alt=""><p><b>${n}</b> ${d}</p></div>`}).join('');holdOptions();$('hold').hidden=false;$('goOn').focus()}
function holdOptions(){$('holdPace').innerHTML=[['slow','Slow'],['normal','Normal'],['fast','Fast']].map(([v,n])=>`<button data-v="${v}" aria-pressed="${S.set.pace==v}">${n}</button>`).join('');$('holdExplain').textContent='Explain taps: '+(S.set.explain?'on':'off')}
function holdOff(){paused=false;$('hold').hidden=true}
$('pause').onclick=hold;$('goOn').onclick=()=>{holdOff();sound('tap')};
$('holdPace').onclick=e=>{const v=e.target.dataset.v;if(v){S.set.pace=v;save();holdOptions();sound('tap')}};
$('holdExplain').onclick=()=>{S.set.explain=S.set.explain?0:1;save();holdOptions();sound('tap')};
$('holdSkip').onclick=()=>{if(B?.T)skipLesson(B.T);holdOff()};
$('holdQuit').onclick=()=>{if(!B)return;holdOff();if(B.T){B=null;show('map');return tip('Train with Dee any time: Menu, How to play.')}B.lost=B.left=true;finish()};
let leaving=0;
function quitButton(){const el=$('quit'),on=performance.now()<leaving,label=on?'Tap again to leave':'Leave';el.hidden=!!B.over||!B.duel;$('pause').hidden=!!B.over||!!B.duel;if(el.textContent!=label){el.textContent=label;el.classList.toggle('sure',on)}}
$('quit').onclick=()=>{if(!B?.duel||B.over)return;if(performance.now()>=leaving){leaving=performance.now()+3000;return}
 leaving=0;leaveDuel();endDuel('You left the duel','Your rival wins this one. Duels do not change your scripts or Bits.')};
// What a new level brings, so a harder fight does not come as a surprise.
const LEVELUP={3:'Hexlings now strike whole rows and crack the ground.',5:'Hexlings now use fire, freezes and copies.',7:'Hexlings are at full strength, and a second one may join in.'};
let told=[];/* what the last battle did for the quests */
function finish(){const b=B;if(b.T){B=null;return endTraining(b)}told=[];const had0=Object.keys(ULT).filter(k=>earned(S,k)),k=b.m.k||'hexwall',rows=[];B=null;S.fights++;S.secs+=b.t;let t,up=false;
 if(b.lost){t=b.left?'You left the battle':'Signal lost';rows.push([b.left?'You are back on the street':'You were knocked back to the street',b.m.vault?'':'The Hexling is still there.'])}
 else{S.wins++;if(b.m.kind=='depot'||b.m.boss)S.champ++;const L=level(),had={...S.bits};let xp=0;
  for(const[q,c,n]of b.won){xp+=(b.m.kind=='depot'?90:20)+(c?15:0);S.bits[q]=(S.bits[q]||0)+n;if(c){S.got[q]=(S.got[q]||0)+1;S.own[q]=(S.own[q]||0)+1;S.news.book=1;if(S.deck.length<DECK_MAX&&!S.deck.includes(q))S.deck.push(q)}else S.bug[q]=(S.bug[q]||0)+1;told.push(...quest({t:'beat',k:q,debugged:!!c}))}if(b.m.kind=='depot'||b.m.boss)told.push(...quest({t:'boss'}));
  S.xp+=xp;up=level()>L;const cg=b.won.filter(w=>w[1]),ks=[...new Set(b.won.map(w=>w[0]))];t=b.won.map(w=>`${CR[w[0]].n} ${w[1]?'debugged':'deleted'}`).join(', ')+'!';
  for(const q of ks){const n=S.bits[q],c=cost(q),can=n>=c;if(can&&(had[q]||0)<c)S.news.alb=1;rows.push([`+${n-(had[q]||0)} ${CR[q].n} Bits`,can?`Enough to forge ${ST[q].n} under Crafting.`:`${n} of ${c} to forge its Script.`])}
  for(const w of cg)rows.push([`New Script: ${ST[w[0]].n}`,S.deck.includes(w[0])?'It is in your Toolkit.':'Your Toolkit is full. Swap it in under Scripts.']);
  for(const[q]of b.won){const slot=nextPart(S.ownP,q,Math.random());if(slot){(S.ownP[q]??=[]).push(slot);S.news.garage=1;rows.push([`New Digitar part: ${partName(q,slot)}`,'Fit it in the garage.'])}}
  rows.push([`+${xp} XP`,`Level ${level()}: ${Math.floor(S.xp%60)} of 60 to the next.`,S.xp%60/60]);if(up)rows.push([`You reached level ${level()}!`,`8 more health. ${LEVELUP[level()]||''}`]);
  if(!cg.length&&!Object.keys(S.got).length)rows.push(['Tip',`Throw the Debug Script at a dazed Hexling to catch it: twice the Bits, and its Script.`]);
  W.mobs=W.mobs.filter(m=>m!=b.m);refill()}
 $('rb').textContent='Back to map';if(b.m.vault&&VAULT){const line=vaultResult(b);if(line)rows.unshift([line.trim(),''])}
 backTo=b.m.net?'net':null;if(backTo){const line=networks.finish(b);if(b.lost)rows.length=0;if(line)rows.unshift([line,'']);$('rb').textContent='Back to the network'}
 for(const u of Object.keys(ULT))if(earned(S,u)&&!had0.includes(u)){S.news.garage=1;rows.push([`New Ultima: ${ULT[u].n}`,'Fit it in the garage.'])}
 rows.unshift(...told);save();result(k,t,rows,{won:!b.lost,retry:b.lost&&!b.m.vault&&!b.m.net?b.m:null});if(up)sound('levelUp')}
// The card after a battle. rows: [what, a note, how full a bar is]. All of it is the game's own words.
function result(k,t,rows,{won,retry=null}={}){again=retry;audio.music(won?'victory':'defeat');$('ri').src=`app/art/cut/${k}.webp`;$('ri').className='painted';$('rt').textContent=t;
 $('rp').innerHTML=rows.map(([n,d,bar])=>`<div class="won-row"><b>${n}</b>${d?`<small>${d}</small>`:''}${bar===undefined?'':`<div class="bar"><i style="width:${Math.round(bar*100)}%"></i></div>`}</div>`).join('');
 $('rAgain').hidden=!retry;$('rb').classList.toggle('go',!retry);explain.hide();$('res').classList.toggle('won',!!won);$('res').classList.add('on');(retry?$('rAgain'):$('rb')).focus()}
$('rAgain').onclick=()=>{const m=again;$('res').classList.remove('on');if(m)startFight(m)};
$('rb').onclick=()=>{$('res').classList.remove('on');$('map').style.pointerEvents='none';setTimeout(()=>$('map').style.pointerEvents='',400);/* a double tap must not walk */if(VAULT?.next)return chamber();if(backTo){backTo=null;return show('net')}tip('Tap a street to walk. Tap a Hexling to meet it.');show('map')};
// The battle is laid out on a small grid of units and painted at the screen's full resolution.
const stage=document.createElement('canvas');
// The 3D battle sits behind the flat canvas, which then only paints the HUD. Without WebGL 2 the flat battle stays.
let deep=null,deepB=null,drawn=0;
import('./render3d/stage.js').then(m=>{deep=m.createStage($('b3'),{calm});$('b3').hidden=false}).catch(e=>console.warn('No 3D battle:',e.message));
// Returns where each fighter's head is, for the tags. `open` is the height that no control covers.
function drawDeep(dpr){if(deepB!=B){deep.clear();deepB=B;drawn=performance.now()}const n=performance.now(),dt=paused?0:Math.min(.05,(n-drawn)/1000)*(B.duel?1:pace());drawn=n;
 const v=$('b3'),top=v.getBoundingClientRect().top,controls=Math.min(...['ram','dp'].map(id=>$(id).getBoundingClientRect().top));deep.draw(B,dt,v.clientWidth,v.clientHeight,dpr,Math.round(controls-top)-9);/* the tiles end above every control */return deep.heads(B)}
// The message line steps aside once it has been read.
let noted='',noteAt=0;function note(){lessonCard();const el=$('msg'),t=performance.now();if(el.textContent!=noted){noted=el.textContent;noteAt=t}el.classList.toggle('read',t-noteAt>(noted==tipped?5200:2600))}
function drawFight(){const[c,w,h]=fit($('bc'));if(!w)return;const dpr=c.getTransform().a,p=B.p,solid=!!deep?.ready;$('b3').hidden=!solid;$('fight').classList.toggle('deep',solid);$('fight').classList.toggle('over',!!B.over);note();
 for(const u of[...B.en,...(B.fork||[])])if(!Number.isFinite(u.x+u.y+(u.fl??NaN))){u.x=u.c;u.y=u.r;u.fl=0} // clones and decoys join mid-battle, with no place on the screen yet
 let heads;if(solid)try{heads=drawDeep(devicePixelRatio||1)}catch(e){setTimeout(()=>{throw e});/* still reported, but the battle goes on flat */deep=null;$('b3').hidden=true;$('fight').classList.remove('deep');return}
 if(solid){const r=$('ram');c.clearRect(0,0,w,h);paintHud(c,B,w,h,{calm,heads,bar:r.getBoundingClientRect()})}
 else{const px=Math.max(1,Math.floor(Math.min(w/248,h/130)*dpr))/dpr,sw=Math.ceil(w/px),sh=Math.ceil(h/px),k=px*dpr,cw=Math.ceil(sw*k),ch=Math.ceil(sh*k);if(stage.width!=cw||stage.height!=ch){stage.width=cw;stage.height=ch}
  const g=stage.getContext('2d');g.setTransform(k,0,0,k,0,0);paintBattle(g,B,sw,sh,{calm,ahead:B.over?0:acc});c.drawImage(stage,0,0,cw/dpr,ch/dpr)}
 if(B.shown!==handKey())hand();const opening=!B.duel&&B.en.some(e=>e.k&&!e.clone&&(e.wind||e.st>.15));[...$('hand').querySelectorAll('button')].forEach((b,i)=>{const k=p.folder[i],left=Math.max(0,p.cool[k]||0),owe=!left&&overdrawPrice(p,k)>0&&canOverdraw(p,k)?`-${overdrawPrice(p,k)} HP`:'';b.style.opacity=left?.55:p.ch>=ST[k].c?1:owe?.8:.55;if(b.dataset.over!==owe)b.dataset.over=owe;b.classList.toggle('hot',opening&&!left&&!ST[k].quiet);if(ST[k].hp&&p.hp<=ST[k].hp)b.style.opacity=.45;
  b.style.setProperty('--cool',left/chipCooldown(k));const t=left?Math.ceil(left)+'s':'';if(b.dataset.cool!==t)b.dataset.cool=t});
 const gun=$('shot'),hold=Math.max(0,Math.min(1,p.hold||0));gun.style.setProperty('--hold',hold.toFixed(3));gun.classList.toggle('full',hold>=1);
 const prey=B.duel?null:B.en.filter(low).sort((a,b)=>(b.c==B.p.c)-(a.c==B.p.c)||a.hp-b.hp)[0],odds=prey?lock.open?'':/* the ring shows it now, and changes it */`${p.sure>0?100:Math.round(catchOdds(prey)*100)}%`:'2 RAM';ultButton();quitButton();$('cat').disabled=!prey;if($('cat').dataset.o!=odds){$('cat').dataset.o=odds;$('cat').firstElementChild.innerHTML=`Debug Script<br>${odds}`}partButton($('pHead'),'head');partButton($('pArm'),'larm')}
// The one Ultima button: its meter, and gold when it can be fired.
function ultButton(){const el=$('ult'),p=B.p;el.hidden=!p.ult;if(!p.ult)return;const ready=p.um>=1,state=ready?'TAP TO FIRE':`charging ${Math.floor(p.um*100)}%`,label=`<span>Ultima: ${ULT[p.ult].n}<small>${state}</small></span>`;
 if(el.label!=label)el.innerHTML=el.label=label;el.style.setProperty('--um',p.um.toFixed(3));el.classList.toggle('ready',ready&&!B.over)}
$('ult').addEventListener('pointerdown',e=>{e.preventDefault();if(B&&!B.over)queue.push({ultima:true})});
function partButton(el,slot){const q=B.p.bot?.[slot];el.hidden=!q;if(!q)return;
 const state=!q.armor?'broken':q.uses===0?'used up':q.uses!==undefined?`${q.uses} left`:q.wait>0?`${Math.ceil(q.wait)} s`:'ready',label=`<span>${ST[q.use].n}<small>${slot=='larm'?'Arm':SLOT_NAMES[slot]}, ${state}</small></span>`;
 if(el.label!=label)el.innerHTML=el.label=label;el.disabled=!q.armor||q.uses===0;el.style.opacity=q.wait>0&&q.armor?.55:''}
for(const[id,part]of[['pHead','head'],['pArm','larm']])$(id).addEventListener('pointerdown',e=>{e.preventDefault();if(B&&!B.over)queue.push({part})});
// ---------- Duel: the same screen, fed by the server's battle and our prediction of it
let D=null;
function leaveDuel(){if(D){D.leave();D=null}}
findDuels().then(found=>{if(found)$('bDuel').hidden=false});
$('bDuel').onclick=()=>{$('ds').textContent='';show('duel')};
$('join').onclick=()=>{const code=$('room').value.trim();if(!/^[a-z0-9]{1,12}$/i.test(code))return $('ds').textContent='Use 1 to 12 letters or numbers.';leaveDuel();
 D=joinDuel(code,S.deck,ultimaOf(S),{waiting:()=>$('ds').textContent=`Waiting for the other player in room ${code}.`,
  start(){B={duel:D,zone:'crossing',fx:[],sh:0,t:0,over:false,en:[],tel:[],pr:[],blk:[],pos:{}};queue=[];acc=0;for(const k in held)held[k]=0;syncDuel(0);show('fight');hand();msg('Duel! Drain their health.');sound('battleStart')},
  events:duelEvents,
  over(won){endDuel(won?'You won the duel!':'You lost the duel.','Duels do not change your scripts or Bits.')},
  lost(why){if(B?.duel)endDuel('Duel ended',why);else $('ds').textContent=why}})};
function endDuel(t,x){again=null;$('rAgain').hidden=true;$('rb').classList.add('go');$('rb').textContent='Back to map';audio.music(/won|win/i.test(t)?'victory':'defeat');B=null;D=null;$('ri').src=icon('dart');$('ri').className='';$('rt').textContent=t;$('rp').textContent=x;$('res').classList.add('on');$('rb').focus()}
// Own moves and scripts are reported at once by the prediction; damage only by the server.
const OWN=['moved','overdraw','played','skill','cast','noCharge','cooling','thrown','charged','ultima','ultEmpty','ultNone','noHealth','overclock','reroute'];
function duelEvents(list,server){if(!B?.duel)return;
 for(const e of list){const v=mirror(e,B.duel.side),own=v.side===0&&OWN.includes(v.type);if(own==server)continue;deep?.event(v,B);
  if(v.type=='beam')B.fx.push({cells:v.cells,col:v.col,t:0});
  else if(v.type=='hit'||v.type=='hurt'){const mine=v.type=='hurt',u=mine?B.p:B.en[0];if(!u)continue;u.fl=.15;if(mine)B.sh=.25;fx(u.c,u.r,v.d,mine?'#ff8a72':'#fff');sound(v.type,v)}
  else if(own||['crack','break','status','pull','decoy','pop','ultready','ultfire','ultmark','guarded','shielded','refund'].includes(v.type)){if(v.type!='ultready'||own)sound(v.type,v);SHOW[v.type]?.(v)}}}
function syncDuel(dt){const d=B.duel,w=view(d.client.state,d.side),ease=1-Math.exp(-dt*26);
 const keep=(u,k)=>{if(!u)return u;const o=B.pos[k]||(B.pos[k]={x:u.c,y:u.r,fl:0});o.x+=(u.c-o.x)*ease;o.y+=(u.r-o.y)*ease;o.fl=Math.max(0,o.fl-dt);return Object.assign(o,u)};
 B.p=keep(w.me,'me')||B.p;const f=keep(w.foe,'foe');B.en=f?[f]:[];B.tel=w.tel;B.pr=w.pr;B.blk=w.blk;B.tiles=w.tiles;B.off=w.off;B.fork=w.fork.map(f=>keep(f,'f'+f.id));B.t+=dt}
function stepDuel(dt){for(const f of B.fx)f.t+=dt;B.fx=B.fx.filter(f=>f.t<(f.cells?.28:f.spark?.2:f.die?.9:f.ult?1.3:f.mark?f.time:.8));B.sh=Math.max(0,B.sh-dt);B.cast=Math.max(0,(B.cast||0)-dt);
 for(acc+=dt;acc>=TICK&&B?.duel;acc-=TICK)B.duel.send({actions:queue.splice(0),shot:!!held.shot});if(B?.duel)syncDuel(dt)}
// ---------- Input
$('dp').innerHTML=[['Up',0,-1,'M12 4L21 18H3Z'],['Left',-1,0,'M4 12L18 3V21Z'],['Down',0,1,'M12 20L3 6H21Z'],['Right',1,0,'M20 12L6 21V3Z']].map(([n,x,y,d])=>`<button aria-label="${n}" data-x="${x}" data-y="${y}"><svg viewBox="0 0 24 24"><path d="${d}" fill="currentColor"/></svg></button>`).join('');
$('dp').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b){e.preventDefault();move(+b.dataset.x,+b.dataset.y)}});
$('hand').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b){e.preventDefault();play(+b.dataset.i)}});
$('cat').addEventListener('pointerdown',e=>{e.preventDefault();capture()});
for(const k of['shot']){const b=$(k);b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}held[k]=1});for(const v of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(v,()=>held[k]=0)}
let sw=null;$('bc').addEventListener('pointerdown',e=>sw=[e.clientX,e.clientY]);
$('bc').addEventListener('pointermove',e=>{if(!sw)return;const x=e.clientX-sw[0],y=e.clientY-sw[1];if(Math.max(Math.abs(x),Math.abs(y))>30){Math.abs(x)>Math.abs(y)?move(Math.sign(x),0):move(0,Math.sign(y));sw=[e.clientX,e.clientY]}});
addEventListener('pointerup',()=>sw=null);addEventListener('contextmenu',e=>e.preventDefault());
const DIR={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
addEventListener('keydown',e=>{const d=DIR[e.key];if($('res').classList.contains('on'))return;if(scr=='fight'){if((e.key=='Escape'||e.key=='p')&&!e.repeat&&!lock.open){paused?holdOff():hold();return e.preventDefault()}if(paused)return;if(lock.open){if((e.key==' '||e.key=='c')&&!e.repeat)lock.tap();e.preventDefault();return}if(d&&!e.repeat)move(...d);if(e.key==' ')held.shot=1;if(e.key=='c'&&!e.repeat)capture();if(e.key=='q'&&!e.repeat)queue.push({part:'head'});if(e.key=='e'&&!e.repeat)queue.push({part:'larm'});if(e.key=='r'&&!e.repeat)queue.push({ultima:true});if('123456'.includes(e.key))play(e.key-1);if(d||e.key==' ')e.preventDefault()}else if(scr=='ar'&&d){e.preventDefault();L.yaw+=d[0]*5;L.pitch=clamp(L.pitch-d[1]*4,-14,14)}else if(scr=='map'&&d&&!gps&&!W.path.length){e.preventDefault();const x=Math.round(W.x)+d[0],y=Math.round(W.y)+d[1];if(road(x,y))walkTo(x,y,targets().find(m=>m.x==x&&m.y==y)||null)}});
addEventListener('keyup',e=>{if(e.key==' ')held.shot=0});
addEventListener('blur',()=>held.shot=0);
// ---------- Courier creator and Digitar garage
// Five people to choose from, then their colours. Picking someone brings their own colours back.
const LABELS={model:'Courier',coat:'Outfit',hair:'Hair',skin:'Skin'},WORDS={kai:'Kai',lin:'Lin',alex:'Alex',marcus:'Marcus',chloe:'Chloe'},FACE=v=>`<span style="display:block;margin:0 -12px;font-size:13px"><img src="app/art/model/${v}-face.webp" alt="" width="52" height="52" style="display:block;margin:0 auto 3px;border-radius:8px">${WORDS[v]}</span>`;
let draft=null,heroTurn=-.35,heroDrag=null;
{const v=$('heroView');v.style.cssText='height:min(48vh,400px);touch-action:pan-y;cursor:grab';v.setAttribute('role','img');v.setAttribute('aria-label','Your courier. Drag to turn');
 v.onpointerdown=e=>{heroDrag=[e.clientX,heroTurn];v.setPointerCapture(e.pointerId)};v.onpointermove=e=>{if(heroDrag)heroTurn=heroDrag[1]+(e.clientX-heroDrag[0])*.012};v.onpointerup=v.onpointercancel=()=>heroDrag=null}
function heroSheet(){$('heroCode').hidden=!!S.hero;heroTurn=-.35;draft={...HERO,name:'Wren',...S.hero,...settle(S.hero)};$('hname').value=draft.name;heroOptions()}
function heroOptions(){setHero(draft);$('heroOpts').innerHTML=Object.keys(LABELS).map(k=>`<h2>${LABELS[k]}</h2><div class="picks" ${k=='model'?'style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px"':''}>${LOOKS[k].map((v,i)=>`<button data-k="${k}" data-v="${v}" aria-pressed="${draft[k]==v}" ${v[0]=='#'?`style="background:${v}" aria-label="${LABELS[k]} ${i+1}"`:''}>${WORDS[v]?FACE(v):''}</button>`).join('')}</div>`).join('')}
$('heroOpts').onclick=e=>{const b=e.target.closest('button');if(!b)return;draft[b.dataset.k]=b.dataset.v;if(b.dataset.k=='model')Object.assign(draft,settle({model:b.dataset.v}));sound('tap');heroOptions()};
$('heroDone').onclick=()=>{if(!S.hero)S.coach={hi:1,fight:1};S.hero={...draft,name:$('hname').value.trim().slice(0,12)||'Wren'};setHero(S.hero);save();show('map')};
const stat=(slot,set)=>{const q=SETS[set][slot];return slot=='head'?`${ST[q.use].n}, ${q.uses} uses a battle`:slot=='larm'?`${ST[q.use].n}, every ${q.cd} s`:slot=='rarm'?`${q.dmg} damage, ${(1/q.cd).toFixed(1)} shots a second${q.spread?', three lanes':''}`:`${q.hp>0?'+':''}${q.hp} health, ${q.mv<.2?'quick':q.mv>.2?'heavy':'normal'} steps`};
// The Digitar's body. The garage shows it in 3D; without WebGL 2 the painted robot stays.
let bay=null,bayDead=false,bayAt=0;
function openBay(){if(bay||bayDead)return;bayDead=true;const cv=document.createElement('canvas');cv.id='bay';cv.className='preview';
 import('./render3d/bay.js').then(m=>{if(scr!='garage'){bayDead=false;return}bay=m.createBay(cv,{calm});$('botView').hidden=true;$('botView').after(cv);
  let x=null;cv.onpointerdown=e=>{x=e.clientX;cv.setPointerCapture(e.pointerId)};cv.onpointermove=e=>{if(x!==null){bay.turn((e.clientX-x)*.012);x=e.clientX}};cv.onpointerup=cv.onpointercancel=()=>x=null}).catch(e=>console.warn('No 3D garage:',e.message))}
function closeBay(){if(!bay)return;bay.dispose();bay=null;bayDead=false;$('bay').remove();$('botView').hidden=false}
function frames(){$('frames').innerHTML=FRAMES.map(f=>`<button data-frame="${f.id}" aria-pressed="${S.frame==f.id}"><b>${f.name}</b><small>${f.desc}. Ultima: ${ULT[bodyUltima(f.id)].n}</small></button>`).join('');ultimas()}
// One Ultima at a time: the body's own, or one of the four won in play.
function ultimas(){const now=ultimaOf(S),own=bodyUltima(S.frame),card=(k,pick,off,note)=>`<button data-ult="${pick}" aria-pressed="${now==k}" ${off?'disabled':''}><b>${ULT[k].n}</b><small>${ULT[k].d}. ${note}</small></button>`;
 $('ultimas').innerHTML=card(own,'',false,now==own?'Your body’s own. Fitted':'Your body’s own')+Object.keys(ULT).filter(k=>ULT[k].unlock).map(k=>{const have=earned(S,k);return card(k,k,!have,have?now==k?'Fitted':'Won':`Locked. To win it: ${ULT[k].how}`)}).join('')}
$('ultimas').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;S.ult=b.dataset.ult;save();ultimas();sound('tap')};
$('frames').onclick=e=>{const b=e.target.closest('button');if(!b)return;S.frame=b.dataset.frame;save();frames();bay?.act('win');sound('tap')};
function garage(){openBay();frames();$('slots').innerHTML=SLOTS.map(slot=>`<h2>${SLOT_NAMES[slot]}</h2><div class="grid">${Object.keys(SETS).filter(set=>S.ownP[set]?.includes(slot)).map(set=>`<button data-slot="${slot}" data-set="${set}" aria-pressed="${S.parts[slot]==set}"><b>${partName(set,slot)}</b><small>${stat(slot,set)}${S.parts[slot]==set?'. Fitted':''}</small></button>`).join('')}</div>`).join('')}
$('slots').onclick=e=>{const b=e.target.closest('button');if(!b)return;S.parts[b.dataset.slot]=b.dataset.set;save();garage();sound('tap')};
$('bGarage').onclick=()=>show('garage');$('editHero').onclick=()=>show('hero');
function preview(t){if(scr=='garage'&&bay){const v=$('bay'),dt=Math.min(.05,(t-bayAt)/1000||0);bayAt=t;if(v.clientWidth)bay.draw(S.frame,S.parts,dt,v.clientWidth,v.clientHeight,devicePixelRatio||1);return}const[c,w,h]=fit($(scr=='hero'?'heroView':'botView'));if(!w)return;c.clearRect(0,0,w,h);const beat=calm?0:Math.floor(t/220)%4,pose=['','b*.5','b','b*.5'][beat];
 if(scr=='hero')liveHero(c,draft||HERO,w,h,t/1000,heroTurn);else spr(c,botKey(S.parts),w/2,h-18,h*.82,{px:56,pose})}
// ---------- Sheets
const face=(k,x)=>`<img src="${icon(k)}" alt=""><b>${ST[k].n}</b><small>${CR[k]?`Level ${lvl(k)}. `:''}${ST[k].c} RAM. ${desc(k)}${x}</small>`;
// ---------- The deck builder
const inDeck=k=>S.deck.filter(d=>d==k).length,SETUPS=['puddle','hexchrono','hexburst'],PAYOFFS=['lamp','roadworks','hextether'];
function deckNotes(){const n=S.deck.length,avg=S.deck.reduce((a,k)=>a+ST[k].c,0)/n,setups=S.deck.filter(k=>SETUPS.includes(k)).length,hitters=S.deck.filter(k=>!ST[k].quiet).length,payoffs=S.deck.filter(k=>PAYOFFS.includes(k)).length;
 const tip=hitters<3?'Few Scripts that hit: you will lean on the Blaster.':!setups?'No set-ups: add Puddle to make combos.':!payoffs?'No payoffs: add Lamp beam or Roadworks to cash in your set-ups.':avg>2.2?'An expensive deck: expect to pay health for RAM.':n>DECK_MIN+2?'A bigger deck draws your best Scripts less often.':'A lean deck: your best Scripts come round quickly.';
 return`Average cost ${avg.toFixed(1)}. Set-ups ${setups}, payoffs ${payoffs}, other Scripts ${n-setups-payoffs}. ${tip}`}
// Three Toolkits to switch between; `S.deck` is always the one in use.
function useDeck(i){S.decks[S.slot]=[...S.deck];S.slot=i;S.deck=legalDeck(S.decks[i]?.length?S.decks[i]:S.deck,S.own,DECK_MIN,DECK_MAX,COPIES);save();book();sound('tap')}
$('decks').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.slot)return useDeck(+b.dataset.slot);S.deck=legalDeck(STARTER_DECK,S.own,DECK_MIN,DECK_MAX,COPIES);save();book();sound('tap')};
function book(){$('decks').innerHTML=[0,1,2].map(i=>`<button data-slot="${i}" aria-pressed="${S.slot==i}">Toolkit ${i+1}</button>`).join('')+'<button>Starter deck</button>';$('dh').textContent=`Your deck: ${S.deck.length} Scripts (${DECK_MIN} to ${DECK_MAX}). ${S.deck.length>DECK_MIN?'Tap to remove a copy':'To swap one out, add its replacement first'}`;$('notes').textContent=deckNotes();
 $('deck').innerHTML=[...new Set(S.deck)].sort((a,b)=>ST[a].c-ST[b].c).map(k=>`<button data-k="${k}" ${S.deck.length<=DECK_MIN?'disabled':''}>${face(k,`. <b>×${inDeck(k)}</b>`)}</button>`).join('');
 $('own').innerHTML=Object.keys(ST).filter(k=>S.own[k]).map(k=>{const n=inDeck(k),most=Math.min(COPIES,S.own[k]);return`<button data-k="${k}" ${n>=most||S.deck.length>=DECK_MAX?'disabled':''}>${face(k,`. ${n} of ${most} in deck`)}</button>`}).join('');
 const total=Object.values(S.bits).reduce((a,b)=>a+b,0);$('craft').innerHTML=Object.keys(ST).filter(k=>!CR[k]).map(k=>`<button data-k="${k}" ${total<CRAFT_COST?'disabled':''}>${face(k,`. Craft for ${CRAFT_COST} Bits`)}</button>`).join('');$('ch').textContent=`Craft a script. You have ${total} Bits`}
$('deck').onclick=e=>{const b=e.target.closest('button');if(b&&S.deck.length>DECK_MIN){S.deck.splice(S.deck.lastIndexOf(b.dataset.k),1);S.decked=1;save();book()}};
$('own').onclick=e=>{const b=e.target.closest('button'),k=b?.dataset.k;if(k&&S.deck.length<DECK_MAX&&inDeck(k)<Math.min(COPIES,S.own[k])){S.deck.push(k);S.decked=1;save();book()}};
$('craft').onclick=e=>{const b=e.target.closest('button');if(!b||!spendBits(S.bits,CRAFT_COST))return;const k=b.dataset.k;S.own[k]=(S.own[k]||0)+1;S.forged++;quest({t:'forge'});save();book();sound('forge')};
const names=give=>give.map(k=>ST[k].n).join(', ');
// A Workshop trades and forges. The daily Script Trader also offers the rare trade.
function forgeList(){const total=Object.values(S.bits).reduce((a,b)=>a+b,0);$('forge').innerHTML=Object.keys(ST).map(k=>{const mine=CR[k],price=mine?cost(k):CRAFT_COST,have=mine?S.bits[k]||0:total;return`<button data-k="${k}" ${have<price?'disabled':''}>${face(k,`. Forge for ${price} ${mine?CR[k].n+' ':''}Bits (you have ${have})`)}</button>`}).join('')}
$('forge').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k;if(CR[k]){if((S.bits[k]||0)<cost(k))return;S.bits[k]-=cost(k)}else if(!spendBits(S.bits,CRAFT_COST))return;S.own[k]=(S.own[k]||0)+1;S.forged++;quest({t:'forge'});save();tradeSheet();$('tr').textContent=`Forged ${ST[k].n}.`;sound('forge')};
function tradeSheet(){$('th').textContent=SHOP?'Workshop':'Script Trader';$('trg').hidden=$('trare').hidden=SHOP;$('fh').hidden=$('forge').hidden=!SHOP;if(SHOP)forgeList();const give=tradeOffer(S.own,S.deck),rare=tradeOffer(S.own,S.deck,RARE_SIZE);$('tg').textContent=give?`Give ${names(give)} for one random script.`:`You need ${TRADE_SIZE} spare scripts. Spares are copies beyond the one in your toolkit.`;$('tgo').disabled=!give;
 $('trg').textContent=rare?`Or give ${names(rare)} for a rare Hexling script.`:`A rare Hexling script costs ${RARE_SIZE} spares.`;$('trare').disabled=!rare}
function trade(size,draw){const give=tradeOffer(S.own,S.deck,size);if(!give)return;for(const k of give)S.own[k]--;const k=draw(Math.random());S.own[k]=(S.own[k]||0)+1;save();tradeSheet();$('tr').textContent=`You rolled: ${ST[k].n}.`;sound('pickup')}
$('tgo').onclick=()=>trade(TRADE_SIZE,roll);$('trare').onclick=()=>trade(RARE_SIZE,rareRoll);
function album(){$('nums').innerHTML=[[S.fights,'battles'],[S.fights?Math.round(S.secs/S.fights)+' s':'0 s','average battle'],[Object.values(S.got).reduce((a,b)=>a+b,0),'caught'],[Math.round(S.m)+' m','walked']].map(([a,b])=>`<div><div class="big">${a}</div>${b}</div>`).join('');
 $('beasts').innerHTML=Object.keys(CR).map(k=>`<div class="beast ${S.seen[k]?'':'no'}" data-of="${k}"><img ${S.seen[k]?`class="painted" src="${painted(k)}"`:`class="painted" src="app/art/cut/${k}.webp"`} alt=""><b>${S.seen[k]?CR[k].n:'Not met yet'}</b><small>${S.seen[k]?CR[k].d+` Debugged ${S.bug[k]||0}, caught ${S.got[k]||0}.`:'Keep walking to find it.'}</small>${S.seen[k]?`<div class="bar"><i style="width:${Math.min(100,(S.bits[k]||0)/cost(k)*100)}%"></i></div><small><b>${S.bits[k]||0} of ${cost(k)} Bits</b><br>${ST[k].n}${S.own[k]?`, level ${lvl(k)}, ${S.own[k]} script${S.own[k]>1?'s':''}`:''}: ${desc(k)}.</small><button class="go" data-k="${k}" data-a="forge" ${(S.bits[k]||0)<cost(k)?'disabled':''}>${S.own[k]?'Forge another':'Forge script'}<br><small>${cost(k)} Bits</small></button>${S.own[k]?lvl(k)>=MAXLV?'<small><b>Top level reached</b></small>':`<button class="go up" data-k="${k}" data-a="up" ${(S.bits[k]||0)<upc(k)?'disabled':''}>Upgrade to level ${lvl(k)+1}<br><small>${upc(k)} Bits, ${pw(k,+ST[k].d.match(/\d+(?= damage)/)[0],lvl(k)+1)} damage</small></button>`:''}`:''}</div>`).join('')}
$('beasts').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k,up=b.dataset.a=='up',c=up?upc(k):cost(k);if((S.bits[k]||0)<c||up&&(!S.own[k]||lvl(k)>=MAXLV))return;S.bits[k]-=c;let t;
 if(up){S.lv[k]=lvl(k)+1;t=`${ST[k].n} is now level ${lvl(k)}: ${desc(k)}.`}else{S.own[k]=(S.own[k]||0)+1;S.forged++;quest({t:'forge'});t=`Forged ${ST[k].n}! `;if(S.deck.includes(k))t+='Add the extra copy in Scripts, or trade it.';else if(S.deck.length<DECK_MAX){S.deck.push(k);t+='It’s in your toolkit.'}else t+='Open Scripts and remove one to make room for it.'}
 save();album();sound(up?'levelUp':'forge');$('cm').textContent=t;$('cm').scrollIntoView({block:'center'})};
$('bBook').onclick=()=>show('book');$('bAlb').onclick=()=>show('alb');$('bSnd').onclick=()=>{S.snd=S.snd?0:1;audio.setEnabled(!!S.snd);save();hud();sound('tap')};
document.querySelectorAll('.back').forEach(b=>b.onclick=()=>{sound('back');show(S.hero?'map':'hero')});
// ---------- Help, places and settings
$('bGuide').onclick=()=>show('guide');$('goal').onclick=()=>show(ahead);$('bQuest').onclick=()=>show('journal');
const journal=createJournal($('jr'),{state:()=>S,save,today,say:sound,began:lure,
 reward({bits,script:k,part,stamp,title,energy}){const out=[];if(stamp)out.push(`Stamp: ${STAMPS[stamp]}`);if(title)out.push(`Title: ${title}`);if(k){S.own[k]=(S.own[k]||0)+1;S.news.book=1;out.push(`Script: ${ST[k].n}`)}
  const slot=part&&nextPart(S.ownP,part,Math.random());if(slot){(S.ownP[part]??=[]).push(slot);S.news.garage=1;out.push(`Digitar part: ${partName(part,slot)}`)}else if(part)bits??=[part,25];/* has them all */
  if(bits){S.bits[bits[0]]=(S.bits[bits[0]]||0)+bits[1];out.push(`+${bits[1]} ${CR[bits[0]].n} Bits`)}if(energy){S.energy=100;out.push('Grid Energy is full')}return out},
 go(need,stamps){if(need.t=='stamps')return stamps();if(need.t=='forge')return show('alb');show('map');if(need.t=='walk')return tip('Tap streets to walk, or turn on GPS in the Menu.');
  if(need.k)lure();const m=need.k?targets().filter(m=>m.kind=='mob'&&m.k==need.k).sort((a,b)=>near(a)-near(b))[0]:closest({beat:'mob',node:'kiosk',shop:'shop',boss:'depot',vault:'vault'}[need.t]);if(m)choose(m,m.x,m.y);else tip('None in reach right now. Walk a little and look again.')}});$('bPlaces').onclick=()=>show('places');$('bOpts').onclick=()=>show('opts');
$('bExplain').onclick=()=>{S.set.explain=S.set.explain?0:1;save();hud();if(S.set.explain)explain.show(WELCOME);else{explain.hide();tip('Explanations are off.')}};
$('train').onclick=startTraining;
$('chapters').innerHTML=CHAPTERS.map(([n,list])=>`<details><summary>${n}</summary><ul>${list.map(t=>`<li>${t}</li>`).join('')}</ul></details>`).join('');
function guideSheet(){const done=goalsDone(S);$('stepsT').textContent=`First steps: ${done.length} of ${GOALS.length}`;$('steps').innerHTML=GOALS.map(g=>{const ok=done.includes(g.id);return`<div class="step ${ok?'ok':''}"><i aria-hidden="true"></i><span><b>${g.n}</b><small>${ok?'Done':g.how}</small></span>${ok?'':`<button data-go="${g.go}">Show me</button>`}</div>`}).join('')}
const closest=kind=>targets().filter(m=>m.kind==kind).sort((a,b)=>(a.cd>W.t)-(b.cd>W.t)||near(a)-near(b))[0];
$('steps').onclick=e=>{const go=e.target.dataset.go;if(!go)return;if(go=='train')return startTraining();if(go=='book'||go=='alb'||go=='garage')return show(go);show('map');if(go=='walk')return tip(`${distText().split('\n')[1]}. Tap streets to walk, or turn on GPS in the Menu.`);const m=closest(go);if(m)choose(m,m.x,m.y);else tip('None in reach right now. Walk a little and look again.')};
// Everything around you, drawn as it stands on the map.
let around=[];
function placesSheet(){around=targets().sort((a,b)=>near(a)-near(b)).slice(0,20);$('spots').innerHTML=around.map((m,i)=>{const rest=m.kind=='term'?Math.max(0,m.ref.cd-Date.now())/1000:Math.max(0,(m.cd||0)-W.t);return`<button class="spot" data-i="${i}"><canvas width="96" height="96" aria-hidden="true"></canvas><span><b></b><small>${wayTo(m)}${rest?`. Ready in ${rest>90?Math.ceil(rest/60)+' min':Math.ceil(rest)+' s'}`:''}</small></span></button>`}).join('');
 $('spots').querySelectorAll('.spot').forEach((b,i)=>{const m=around[i],c=b.firstChild.getContext('2d');b.querySelector('b').textContent=spotName(m);/* landmarks are named by the map's makers */c.translate(48,88);c.scale(.86,.86);drawSpot(c,m,0,86,0)})}
$('spots').onclick=e=>{const b=e.target.closest('button');if(!b)return;const m=around[+b.dataset.i];show('map');choose(m,m.x,m.y)};
const settings=createSettings($('optList'),{set:()=>S.set,change(k){save();if(k=='calm')return location.reload();applySettings();sound('tap')}});
function applySettings(){audio.setLevels(loud(S.set.sfx),loud(S.set.music));document.body.classList.toggle('larger',!!S.set.big);$('fight').classList.toggle('lefty',!!S.set.lefty);if(!S.set.explain)explain.hide();hud()}
function optsSheet(){settings.draw();$('codeBox').hidden=true;$('codeSay').textContent='';sureCode=0}
// ---- save codes
let sureCode=0;const codeSay=t=>$('codeSay').textContent=t;
$('codeCopy').onclick=async()=>{save();const c=toCode(S);try{await navigator.clipboard.writeText(c);codeSay('Copied. Send it to yourself, then choose Use a save code on the other phone.')}catch{$('codeBox').hidden=false;$('code').value=c;$('code').select();codeSay('Copy the text above and send it to yourself.')}};
$('codeOpen').onclick=()=>{$('codeBox').hidden=false;$('code').value='';$('code').focus();codeSay('Paste the code into the box.')};
$('code').oninput=()=>{sureCode=0;$('codeUse').textContent='Load this code'};
$('codeUse').onclick=()=>{const s=fromCode($('code').value);if(!s)return codeSay('That is not a whole save code. Copy all of it, from GRID1 to the end.');if(S.hero&&!sureCode){sureCode=1;$('codeUse').textContent='Yes, replace my progress';return codeSay(`This code holds ${s.hero?.name||'a Courier'}, level ${1+Math.floor((s.xp||0)/60)}. It replaces the progress on this phone.`)}
 try{if(S.hero)localStorage.setItem('gridwalkers-before-code',JSON.stringify(S));localStorage.setItem('gridwalkers',JSON.stringify({...s,terms:S.terms,place:S.place,streets:S.streets}));frozen=true;location.reload()}catch{codeSay('This phone would not store it.')}};
$('heroCode').onclick=()=>{show('opts');$('codeOpen').click();$('codeBox').scrollIntoView({block:'center'})};
// ---- a screen that stays on, a battle that waits when you look away, and new versions
const wake=createWake(()=>S.set.awake&&(scr=='fight'||!!gps));setInterval(wake,2000);
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();hold()}wake()});
watchForUpdate(()=>$('newer').hidden=false);$('newer').onclick=()=>{save();location.reload()};
$('reset').onclick=e=>{if(!sure||Date.now()-sure<600){sure=sure||Date.now();e.target.textContent='Tap again to erase everything';return}sure=0;e.target.textContent='Reset progress';S={...fresh(),set:S.set};steps=goalsDone(S);AREA.key=null;if(REAL&&!gps)useMap(null);setStreets();save();setHero();show('hero')};
// ---------- Battles are played sideways on a phone. A browser tab cannot turn the screen, so ask, and wait.
const phoneUpright=matchMedia('(orientation:portrait) and (pointer:coarse)');let upright=0;
$('upright').onclick=()=>upright=1;
// ---------- Loop
let hum=0,stride=0;function feet(dt){// the blaster's charge loop, after a tap has had its chance, and the courier's footsteps
 const h=scr=='fight'&&B&&!B.over&&held.shot?hum+dt:0;if(h>.25&&hum<=.25)sound('chargeLoop');else if(!h&&hum>.25)sound('chargeStop');hum=h;
 if(scr=='map'&&W.mv){if((stride+=dt)>.294){stride=0;sound('step')}}else stride=.2}
let last=0;function frame(n){requestAnimationFrame(frame);/* first, so one bad frame cannot stop the game */const dt=Math.min(.05,(n-last)/1000||0);last=n;feet(dt);if(scr=='map'){coach('hi');stepMap(dt);if(scr=='map')drawMap()}else if(scr=='ar'&&E){stepAR(dt);if(E)drawAR()}else if(scr=='fight'&&B){const wait=phoneUpright.matches&&!upright;$('turn').hidden=!wait||!!B.duel;if(B.duel)stepDuel(dt);else if(wait||paused||coach('fight')){held.shot=0;if(!lock.open)queue=[]}else if(lock.open){held.shot=0;lock.step(dt)}else stepFight(dt*pace());if(B)drawFight()}else if(scr=='hero'||scr=='garage')preview(n)}
audio.setEnabled(!!S.snd);audio.music('map');applySettings();loadPlace();
refill();hud();if(!S.hero)show('hero');requestAnimationFrame(frame);
window.gridwalkers={show,heroLevel,lock,VIEW,get deep(){return deep},get B(){return B},get S(){return S},W,screenOf,held,play,move,capture,walkTo,walked,startFight,startTraining,hold,get paused(){return paused},get REAL(){return REAL},lesson:()=>B?.T&&lesson(B.T).id,DEP,low,look,get E(){return E},get gps(){return gps},get D(){return D}};
}
// A Hexling without a portrait yet shows its drawn figure instead of a broken picture.
addEventListener('error',e=>{const i=e.target,k=i.tagName=='IMG'&&i.getAttribute('src').match(/^app\/art\/(?:cut\/)?(\w+)\.webp$/)?.[1];if(k){i.className='';i.src=icon(k)}},true);
