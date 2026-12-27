import { ST, CR, MAXLV, pw as scale, describe, cost, low } from '../core/content.js';
import { TICK, LANES, FOLDER, CAPTURE_COST, createBattle, step } from '../core/battle.js';
import { DENSITY, CRAFT_COST, TRADE_SIZE, DAILY_GOAL_M, hexlingFor, travel, startCharge, tradeOffer, roll, spendBits } from '../core/world.js';
import { spr, icon } from './render/art.js';
import { joinDuel, view } from './duel.js';
{
const $=i=>document.getElementById(i),TAU=Math.PI*2,rnd=n=>Math.random()*n,ri=n=>Math.floor(rnd(n)),pick=a=>a[ri(a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,INK='#33121f';
// ---------- Rules
const fresh=()=>({v:1,own:{dart:3,bollard:1,puddle:1,espresso:1,lamp:1,sweep:1,roadworks:1},deck:['dart','bollard','puddle','espresso','lamp','sweep'],xp:0,m:0,seen:{},got:{},fights:0,wins:0,secs:0,boost:0,snd:1,ar:0,bits:{},bug:{},lv:{},energy:0,day:'',today:0,traderDay:'',traderUntil:0});
const lvl=k=>S.lv[k]||1,upc=k=>cost(k)*lvl(k),pw=(k,d,l=lvl(k))=>scale(d,l),desc=(k,l=lvl(k))=>describe(k,l);
let S=fresh();const hot=window.claude?.hot;
function load(d){try{const j=d?.v?d:JSON.parse(localStorage.getItem('gridwalkers')||'null');if(j?.v===1){S={...fresh(),...j};S.deck=[...new Set(S.deck.filter(k=>ST[k]))].slice(0,FOLDER);if(!S.deck.length)S.deck=fresh().deck}}catch{}}
function save(){try{localStorage.setItem('gridwalkers',JSON.stringify(S))}catch{}}
load(hot?.data);hot?.snapshot?.(()=>S);
const level=()=>1+Math.floor(S.xp/60);
let AC;function beep(f,t=.08,ty='square',v=.04){if(!S.snd)return;try{AC=AC||new (window.AudioContext||webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime;o.type=ty;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(f*.6,n+t);g.gain.setValueAtTime(v,n);g.gain.linearRampToValueAtTime(0,n+t);o.connect(g).connect(AC.destination);o.start();o.stop(n+t)}catch{}}
// In the Android app battles turn the screen sideways; a browser tab cannot, and asks the player instead.
function orientation(s){window.Capacitor?.Plugins?.ScreenOrientation?.lock({orientation:s=='boot'||s=='fight'?'landscape':'portrait'}).catch(()=>{})}
orientation('map');
let scr='map';function show(s){scr=s;orientation(s);for(const i of['map','ar','boot','fight','book','alb','trade','duel'])$(i).classList.toggle('on',i==s);if(s=='map'){hud();camOff()}if(s!='duel'&&s!='fight')leaveDuel();if(s=='book')book();if(s=='alb')album();if(s=='trade'){$('tr').textContent='';tradeSheet()}}
function fit(cv){const r=devicePixelRatio>2?2:devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;if(cv.width!=Math.round(w*r)||cv.height!=Math.round(h*r)){cv.width=Math.round(w*r);cv.height=Math.round(h*r)}const c=cv.getContext('2d');c.setTransform(r,0,0,r,0,0);return[c,w,h]}
// ---------- City
const N=41,T=78,road=(x,y)=>x>=0&&y>=0&&x<N&&y<N&&(x%4==0||y%4==0),hsh=(x,y)=>{let n=Math.imul(x*374761+y*668265+1013,1274126177);n^=n>>>15;return(n>>>0)/4294967296};
const W={x:20,y:20,path:[],goal:null,mobs:[],flip:1,t:0};
const KI=[];for(let y=4;y<N;y+=8)for(let x=4;x<N;x+=8)KI.push({kind:'kiosk',x,y:y+2,cd:0});
KI.push({kind:'kiosk',x:18,y:20,cd:0});const DEP={kind:'depot',x:28,y:20};
const blockAt=(x,y)=>hsh(Math.floor(x/4)+50,Math.floor(y/4)+50);
function zone(x,y){const near=[-2,2].flatMap(i=>[-2,2].map(j=>blockAt(x+i,y+j)));return near.some(b=>b>.88)?'water':near.some(b=>b<.18)?'park':x%4==0&&y%4==0?'crossing':'street'}
function spawn(x,y,k=hexlingFor(zone(x,y),Math.random())){W.mobs.push({kind:'mob',k,x,y,ph:rnd(6)})}
spawn(22,20,'conelet');spawn(20,17,'postling');spawn(19,24,'metermite');
let gps=null;const near=(a,b=W)=>Math.hypot(a.x-b.x,a.y-b.y);
function refill(){W.mobs=W.mobs.filter(m=>near(m)<13);let g=0;while(W.mobs.length<9&&g++<80){const x=clamp(Math.round(W.x)+ri(19)-9,0,N-1),y=clamp(Math.round(W.y)+ri(19)-9,0,N-1);if(road(x,y)&&near({x,y})>3&&free(x,y)&&Math.random()<DENSITY[zone(x,y)])spawn(x,y)}}
const free=(x,y)=>![...KI,DEP,...W.mobs].some(m=>near(m,{x,y})<1.5);
function route(tx,ty){const sx=Math.round(W.x),sy=Math.round(W.y),k=(x,y)=>y*N+x,from=new Map([[k(sx,sy),-1]]),q=[[sx,sy]];for(let i=0;i<q.length;i++){const[x,y]=q[i];if(x==tx&&y==ty)break;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])if(road(x+a,y+b)&&!from.has(k(x+a,y+b))){from.set(k(x+a,y+b),k(x,y));q.push([x+a,y+b])}}
 const p=[];let c=k(tx,ty);if(!from.has(c))return[];while(c!=-1){p.unshift([c%N,Math.floor(c/N)]);c=from.get(c)}return p}
// A free road tile a few steps from the walker.
function spot(){for(let i=0;i<60;i++){const x=clamp(Math.round(W.x)+ri(9)-4,0,N-1),y=clamp(Math.round(W.y)+ri(9)-4,0,N-1);if(road(x,y)&&near({x,y})>1.5&&free(x,y))return{x,y}}}
let TR=null;const today=()=>new Date().toLocaleDateString('en-CA');
function trader(){if(Date.now()>=S.traderUntil)TR=null;else if(!TR){const p=spot();if(p)TR={kind:'trader',...p}}return TR}
// Every metre walked, by GPS or by tapping, passes through here.
function walked(d){const r=travel(S,d,today(),Date.now());for(let i=0;i<r.spawns;i++){const p=spot();if(p)spawn(p.x,p.y)}
 if(r.trader){TR=null;trader();save();tip(`Daily target reached: a Chip Trader is nearby for 15 minutes.`);beep(880,.4,'triangle',.08)}}
const targets=()=>[...W.mobs,...KI,DEP,trader()].filter(Boolean);
// One place decides where the walker goes, so a GPS feed can replace taps later.
function walkTo(tx,ty,goal=null){tx=clamp(Math.round(tx),0,N-1);ty=clamp(Math.round(ty),0,N-1);if(!road(tx,ty)){let b=9;for(let j=-2;j<3;j++)for(let i=-2;i<3;i++)if(road(tx+i,ty+j)&&Math.hypot(i,j)<b){b=Math.hypot(i,j);W.g=[tx+i,ty+j]}[tx,ty]=W.g}W.path=route(tx,ty);W.goal=goal}
const tip=t=>$('tip').textContent=t;
const distText=()=>`${Math.round(S.m)} m walked\nEnergy ${Math.round(S.energy)}%\nToday ${Math.min(DAILY_GOAL_M,Math.round(S.day==today()?S.today:0))}/${DAILY_GOAL_M} m`;
function hud(){$('lv').textContent=`Level ${level()}`;$('dist').textContent=distText();$('bSnd').textContent='Sound: '+(S.snd?'on':'off');$('bAR').textContent='AR camera: '+(S.ar?'on':'off');$('bAR').setAttribute('aria-pressed',!!S.ar)}
function arrive(g){if(g.kind=='trader')return show('trade');if(g.kind!='kiosk')return meet(g);
 if(g.cd>W.t)return tip(`This kiosk restocks in ${Math.ceil(g.cd-W.t)} s.`);g.cd=W.t+60;const k=pick(['dart','bollard','puddle','espresso','lamp','sweep','roadworks','gust']);S.own[k]=(S.own[k]||0)+1;S.boost=1;save();beep(700,.2,'triangle');tip(`Kiosk: you got ${ST[k].n}. Your next battle starts with extra charge.`)}
function stepMap(dt){W.t+=dt;let go=dt*3.2;W.mv=W.path.length>0;while(go>0&&W.path.length){const[x,y]=W.path[0],d=Math.hypot(x-W.x,y-W.y);if(Math.abs(x-W.x)>.01)W.flip=x>W.x?1:-1;if(d<=go){W.x=x;W.y=y;go-=d;if(!gps)walked(d*20);W.path.shift()}else{W.x+=(x-W.x)/d*go;W.y+=(y-W.y)/d*go;if(!gps)walked(go*20);go=0}}
 if(W.goal&&near(W.goal)<.8){const g=W.goal;W.goal=null;W.path=[[Math.round(W.x),Math.round(W.y)]];arrive(g);if(scr!='map')return}
 if(W.mv&&!W.path.length){save();refill()}if(W.mv)$('dist').textContent=distText()}
const COL=['#e98074','#fff3ea','#d9566a','#f2a65a','#5aa7ad','#fbd9cc'];
let cam={};
function drawMap(){const[c,w,h]=fit($('mc')),ox=w/2-W.x*T,oy=h*.47-W.y*T;cam={ox,oy};c.fillStyle='#17697a';c.fillRect(0,0,w,h);
 const x0=Math.floor(-ox/T-.5),x1=Math.ceil((w-ox)/T+.5),y0=Math.floor(-oy/T-.5),y1=Math.ceil((h-oy)/T+1);const at=(x,y)=>[ox+x*T,oy+y*T];
 const block=blockAt;
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(x<0||y<0||x>=N||y>=N)continue;const[a,b]=at(x,y),r=road(x,y),bl=block(x,y);c.fillStyle=r?'#fbe3d8':bl<.18?'#9cc48a':bl>.88?'#8fd3d6':'#f0a998';c.fillRect(a-T/2,b-T/2,T+1,T+1);
  if(r){c.fillStyle='#e9b9a8';if(x%4==0&&y%4==0){for(let i=-2;i<3;i++)c.fillRect(a+i*13-4,b-T/2+3,8,9)}else if(x%4==0)c.fillRect(a-2,b-12,4,24);else c.fillRect(a-12,b-2,24,4)}}
 if(W.path.length){c.strokeStyle='#b52f55';c.lineWidth=6;c.lineCap='round';c.setLineDash([2,14]);c.beginPath();c.moveTo(...at(W.x,W.y));for(const p of W.path)c.lineTo(...at(...p));c.stroke();c.setLineDash([])}
 const tags=[],things=[...targets(),{kind:'me',x:W.x,y:W.y}].filter(m=>m.x>x0-1&&m.x<x1+1&&m.y>y0-1&&m.y<y1+1);
 for(let y=y0;y<=y1;y++){for(let x=x0;x<=x1;x++){if(x<0||y<0||x>=N||y>=N||road(x,y))continue;const[a,b]=at(x,y),bl=block(x,y),r=hsh(x,y);
   if(bl<.18){if(r<.6){c.fillStyle='#33121f22';c.beginPath();c.ellipse(a+8,b+22,22,8,0,0,TAU);c.fill();c.fillStyle='#7c3f2a';c.fillRect(a-4,b,8,22);c.fillStyle='#4c8a5b';c.beginPath();c.arc(a,b-10,24,0,TAU);c.fill();c.fillStyle='#6fae72';c.beginPath();c.arc(a-6,b-16,14,0,TAU);c.fill()}}
   else if(bl>.88){c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.moveTo(a-16,b+r*20-10);c.quadraticCurveTo(a-8,b+r*20-17,a,b+r*20-10);c.quadraticCurveTo(a+8,b+r*20-3,a+16,b+r*20-10);c.stroke()}
   else{const H=12+r*26,s=T/2-6,col=COL[Math.floor(r*997)%6];c.fillStyle='#33121f22';c.fillRect(a-s+8,b+s-6,2*s,12);c.fillStyle=col;c.fillRect(a-s,b-s-H+12,2*s,2*s-12);c.fillStyle='#33121f38';c.fillRect(a-s,b+s-H,2*s,H);c.fillStyle=col;c.globalAlpha=.55;c.fillRect(a-s,b+s-H,2*s,H);c.globalAlpha=1;c.fillStyle='#fff6';c.fillRect(a-s,b-s-H+12,2*s,4);c.fillStyle='#ffe9a8';for(let i=0;i<4;i++)c.fillRect(a-s+8+i*15,b+s-H+6,8,Math.min(10,H-9));c.fillStyle='#33121f30';if(r>.5)c.fillRect(a-10,b-H-4,20,14)}}
  for(const m of things)if(Math.round(m.y)==y){const[a,b]=at(m.x,m.y),bob=calm?1:1+Math.sin(W.t*4+(m.ph||0))*.04;
   if(m.kind=='me'){c.strokeStyle='#17697a';c.lineWidth=4;c.beginPath();c.ellipse(a,b+18,30,12,0,0,TAU);c.stroke();c.save();c.translate(a,0);c.scale(W.flip,1);spr(c,'wren',0,b+18-(W.mv&&!calm?Math.abs(Math.sin(W.t*11))*6:0),78);c.restore()}
   else{spr(c,m.k||(m.kind=='trader'?'kiosk':m.kind),a,b+14,m.kind=='depot'?96:70,{sq:m.kind=='mob'?bob:1});c.globalAlpha=1;tags.push(()=>{const n=m.kind=='mob'?CR[m.k].n:m.kind=='kiosk'?(m.cd>W.t?'Restocking':'Kiosk'):m.kind=='trader'?'Chip Trader':'Tram depot';c.font='800 13px Figtree,sans-serif';c.textAlign='center';const tw=c.measureText(n).width+14;c.fillStyle=m.kind=='mob'?INK:'#17697a';c.beginPath();c.roundRect(a-tw/2,b+21,tw,20,7);c.fill();c.fillStyle='#fff';c.fillText(n,a,b+35)})}}}for(const f of tags)f()}
$('mc').addEventListener('pointerdown',e=>{const r=e.target.getBoundingClientRect(),x=(e.clientX-r.left-cam.ox)/T,y=(e.clientY-r.top-cam.oy)/T;let hit=null,b=.75;for(const m of targets()){const d=Math.hypot(m.x-x,m.y-y);if(d<b){b=d;hit=m}}if(gps){if(!hit)return tip('GPS is moving you. Walk towards a Hexling, then tap it.');if(near(hit)>2.5)return tip(`${Math.round(near(hit)*20)} m away. Walk closer, then tap it.`);return arrive(hit)}if(hit){tip(hit.kind=='mob'?`Walking to ${CR[hit.k].n}.`:hit.kind=='depot'?'The Tramipede is here. It is tough: bring a good folder.':hit.kind=='trader'?'Walking to the Chip Trader.':'Walking to the kiosk.');walkTo(hit.x,hit.y,hit)}else{tip('Tap a Hexling to battle, or a kiosk for chips. The tram depot is east of the start.');walkTo(x,y)}});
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
$('bAR').onclick=async()=>{if(S.ar){S.ar=0;save();hud();return tip('AR camera off. Hexlings appear in the painted city.')}
 tip('Asking for your camera. Nothing is recorded or sent anywhere.');
 for(const E of[window.DeviceOrientationEvent,window.DeviceMotionEvent])try{E?.requestPermission?.().catch(()=>{})}catch{}
 S.ar=1;save();                                             // allowing the camera may reload the page, so remember the wish first
 try{if(window.claude?.use){const p=await Promise.race([claude.use('permissions'),new Promise(r=>setTimeout(r,2500,null))]);await p?.request?.(['camera','motion'])}}catch{}
 try{await camOn();if(scr=='map')camOff();S.ar=1;tip('AR camera on. Walk to a Hexling, then look around to find it.')}
 catch(e){S.ar=0;tip(e.name=='NotFoundError'?'No camera found on this device. You can still drag to look around.':'Camera access is blocked. Allow the camera for this site in your browser settings. You can still drag to look around.')}save();hud()};
let E=null;
function meet(m){const k=m.k||'tramipede',v=look();E={m,k,yaw:v.yaw+(Math.random()<.5?-1:1)*(45+rnd(50)),pitch:v.pitch-9,lock:0,t:0};L.vx=0;S.seen[k]=1;show('ar');$('at').textContent=`${CR[k].n} is close. Look around to find it.`;beep(420,.2,'triangle');
 if(S.ar)camOn().catch(()=>{if(E)$('at').textContent='The camera didn’t start. Drag to look around instead.'})}
// Selecting a Hexling boots into a terminal, then battle leaves AR for a flat grid.
function engage(){const{m,k}=E;E=null;camOff();show('boot');const lines=['> link established',`> target: ${CR[k].n.toLowerCase()}.hex`,`> terminal energy ${Math.round(S.energy)}%`,'> jack in'];const el=$('boot-log');el.textContent='';
 const gap=calm?60:280;lines.forEach((t,i)=>setTimeout(()=>{el.textContent+=t+'\n';beep(300+i*140,.06)},i*gap));setTimeout(()=>{if(scr=='boot')startFight(m)},lines.length*gap+200)}
$('aSkip').onclick=()=>E&&engage();$('aBack').onclick=()=>{E=null;tip('You slipped away. Tap a Hexling to try again.');show('map')};
// Painted street that turns with you when there is no camera
function pano(c,w,h,yaw,hy){c.fillStyle='#f08a72';c.fillRect(0,0,w,h);const pp=w/48,at=(d)=>w/2+ang(d-yaw)*pp;c.fillStyle='#ffd9a0';c.beginPath();c.arc(at(18),hy-60,Math.min(80,w*.19),0,TAU);c.fill();
 for(const[col,k,b,st]of[['#e2705f',7,0,6],['#c94f58',3,6,7.5]]){c.fillStyle=col;for(let d=0;d<360;d+=st){const x=at(d);if(x<-120||x>w+120)continue;const H=40+hsh(d*2,k)*110;c.fillRect(x-st*pp*.46,hy+b-H,st*pp*.92,H+12);if(hsh(d*2,k+1)>.6)c.fillRect(x-3,hy+b-H-16,6,18)}}
 c.fillStyle='#f3d2c3';c.fillRect(0,hy+8,w,h);c.fillStyle='#e9b9a8';for(let d=0;d<360;d+=9){const x=at(d);if(x>-200&&x<w+200){c.beginPath();c.moveTo(x-3,hy+8);c.lineTo(x+3,hy+8);c.lineTo(w/2+(x-w/2)*3+9,h);c.lineTo(w/2+(x-w/2)*3-9,h);c.fill()}}}
function stepAR(dt){E.t+=dt;const v=look(),dx=ang(E.yaw-v.yaw),dy=E.pitch-v.pitch;if(Math.abs(dx)<8&&Math.abs(dy)<16){if(!E.lock){$('at').textContent=`Found ${CR[E.k].n}! Hold steady.`;beep(700,.1,'triangle')}E.lock+=dt/1.1;if(E.lock>=1)engage()}else{if(E.lock)$('at').textContent=`Lost it. ${CR[E.k].n} is to your ${dx<0?'left':'right'}.`;E.lock=0;if(E.t>2.5&&!E.h){E.h=1;$('at').textContent=(L.on?'Turn with your phone':'Drag the view')+`. It’s to your ${dx<0?'left':'right'}.`}}}
function drawAR(){const[c,w,h]=fit($('ac'));if(!w)return;c.clearRect(0,0,w,h);const v=look(),pp=w/48,dx=ang(E.yaw-v.yaw),x=w/2+dx*pp,hy=h*.42+(v.pitch-(E.pitch+9))*pp*.8,y=hy+h*.22,s=Math.min(w*.5,h*.3)*(E.k=='tramipede'?1.3:1);
 if(!document.body.classList.contains('cam'))pano(c,w,h,v.yaw,hy);
 if(x>-s&&x<w+s){c.strokeStyle='#ffd23f';c.lineWidth=5;c.setLineDash([12,9]);c.lineDashOffset=calm?0:-E.t*20;c.beginPath();c.ellipse(x,y,s*.58,s*.17,0,0,TAU);c.stroke();c.setLineDash([]);spr(c,E.k,x,y-(calm?0:Math.abs(Math.sin(E.t*3))*10),s,{sq:calm?1:1+Math.sin(E.t*6)*.03});
  if(E.lock>0){c.strokeStyle='#fff';c.lineWidth=9;c.lineCap='round';c.beginPath();c.arc(x,y-s*.5,s*.72,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,E.lock));c.stroke()}}
 else{const d=Math.sign(dx),a=d>0?w-42:42;c.fillStyle='#ffd23f';c.strokeStyle=INK;c.lineWidth=4;c.lineJoin='round';c.beginPath();c.moveTo(a+d*22,h*.45);c.lineTo(a-d*14,h*.45-26);c.lineTo(a-d*14,h*.45+26);c.closePath();c.fill();c.stroke()}}
let dr=null;$('ac').addEventListener('pointerdown',e=>{dr=[e.clientX,e.clientY];try{e.target.setPointerCapture(e.pointerId)}catch{}});
$('ac').addEventListener('pointermove',e=>{if(!dr)return;const pp=e.target.clientWidth/48;L.yaw-=(e.clientX-dr[0])/pp;L.pitch=clamp(L.pitch+(e.clientY-dr[1])/pp*.5,-14,14);dr=[e.clientX,e.clientY]});
addEventListener('pointerup',()=>dr=null);addEventListener('pointercancel',()=>dr=null);
document.addEventListener('visibilitychange',()=>{if(document.hidden)camOff();else if(S.ar&&scr=='ar')camOn().catch(()=>{})});
// ---------- GPS: only offered when the game runs on its own secure site
if(window===top&&isSecureContext&&navigator.geolocation)$('bGPS').hidden=false;
const setGps=on=>{$('bGPS').textContent='Walk with GPS: '+(on?'on':'off');$('bGPS').setAttribute('aria-pressed',!!on)};
$('bGPS').onclick=()=>{if(gps){navigator.geolocation.clearWatch(gps.id);gps=null;setGps(0);return tip('GPS off. Tap a street to walk.')}
 gps={};setGps(1);tip('Finding you. Stay aware of traffic and look up while you walk.');
 gps.id=navigator.geolocation.watchPosition(({coords:q})=>{if(!gps||q.accuracy>45)return;if(!gps.a){gps.a=[q.latitude,q.longitude];gps.o=[Math.round(W.x),Math.round(W.y)];gps.l=[0,0];return tip('GPS ready. 20 m on foot is one tile in the city.')}
  const ex=(q.longitude-gps.a[1])*111320*Math.cos(q.latitude*DEG),no=(q.latitude-gps.a[0])*110574,d=Math.hypot(ex-gps.l[0],no-gps.l[1]);if(d<6)return;gps.l=[ex,no];if(d<=200)walked(d);
  const wr=v=>((v%40)+40)%40,x=wr(gps.o[0]+ex/20),y=wr(gps.o[1]-no/20);if(Math.hypot(x-W.x,y-W.y)>12){W.x=Math.round(x/4)*4;W.y=Math.round(y);W.path=[];refill()}else walkTo(x,y);hud()},
  e=>{if(e.code==1){gps=null;setGps(0);tip('Location is blocked. Allow it in your browser to walk with GPS.')}else tip('No GPS signal yet. Try outdoors.')},{enableHighAccuracy:true,maximumAge:2000})};
// ---------- Battle
let B=null,queue=[],acc=0;const held={};
function startFight(m){const boss=m.kind=='depot';camOff();
 B=createBattle({seed:crypto.getRandomValues(new Uint32Array(1))[0],kind:boss?'tramipede':m.k,level:level(),deck:S.deck,levels:S.lv,charge:S.boost?Math.max(5,startCharge(S.energy)):startCharge(S.energy)});
 Object.assign(B,{m,fx:[],sh:0});queue=[];acc=0;for(const o of[B.p,...B.en]){o.x=o.c;o.y=o.r;o.fl=0}
 for(const e of B.en)S.seen[e.k]=1;S.boost=0;S.energy=0;save();for(const k in held)held[k]=0;show('fight');hand();msg(boss?'The Tramipede! Find the one safe lane.':`${CR[m.k].n}! ${CR[m.k].d.split('. ').pop()}`);beep(300,.25,'sawtooth')}
const msg=t=>$('msg').textContent=t;
function hand(){$('hand').innerHTML=B.p.folder.map((k,i)=>`<button class="card" data-i="${i}"><img src="${icon(k)}" alt=""><span>${ST[k].n}<small>${ST[k].c} energy${lvl(k)>1?`, L${lvl(k)}`:''}</small></span></button>`).join('')}
$('chg').innerHTML='<i><b></b></i>'.repeat(6);
const fx=(x,y,s,c='#fff')=>B.fx.push({x,y,s,c,t:0});
const spill=(e,n)=>{fx(e.c,e.r+.5,`+${n} Bits`,'#8fd3d6');for(let i=0;i<n;i++)B.fx.push({bit:1,x:e.c,y:e.r,a:rnd(TAU),v:.5+rnd(1.2),t:0,col:pick(['#ffd23f','#8fd3d6','#fff'])})};
// Screen and sound react to what the rules report; they never change the battle.
const SHOW={
 moved:()=>beep(220,.03,'sine',.05),
 played:v=>{msg(desc(v.card)+'.');beep(620,.12,'triangle',.07)},
 noCharge:v=>msg(v.card=='capture'?`Capture Chip needs ${CAPTURE_COST} energy.`:`${ST[v.card].n} needs ${ST[v.card].c} energy.`),
 noTarget:()=>msg('No dazed Hexling in your lane.'),
 hit:v=>{const e=B.en.find(o=>o.id==v.id);if(e)e.fl=.12;fx(v.c,v.r,v.d);beep(480,.05)},
 down:v=>{spill(v,v.bits);if(v.caught)beep(880,.35,'triangle',.08)},
 heal:v=>fx(B.p.c,B.p.r,`+${v.d}`,'#ffd23f'),
 hurt:v=>{B.p.fl=.15;B.sh=.25;fx(B.p.c,B.p.r,v.d,'#ff8a72');beep(130,.18,'sawtooth',.07)},
 beam:v=>B.fx.push({cells:v.cells,col:v.col,t:0}),
 dazed:()=>msg('It’s dazed! Get in its lane and use the Capture Chip.'),
 thrown:()=>beep(520,.03,'square',.02),
 blocked:()=>beep(160,.05),
 attack:()=>beep(200,.1,'triangle')};
function play(i){if(B&&!B.over)queue.push({play:i})}
// Screen directions to board directions: you are on the left, lanes run top to bottom.
function move(dx,dy){if(B&&!B.over)queue.push({move:[dy,B.duel?.side?dx:-dx]})}
function capture(){if(B&&!B.over)queue.push({capture:true})}
function stepFight(dt){for(const f of B.fx)f.t+=dt;B.fx=B.fx.filter(f=>f.t<(f.cells?.28:.8));B.sh=Math.max(0,B.sh-dt);
 for(acc+=dt;acc>=TICK&&!B.done;acc-=TICK)for(const v of step(B,{actions:queue.splice(0),shot:!!held.shot}))SHOW[v.type]?.(v);
 const ease=1-Math.exp(-dt*26);for(const o of[B.p,...B.en]){o.x+=(o.c-o.x)*ease;o.y+=(o.r-o.y)*ease;o.fl=Math.max(0,o.fl-dt)}
 if(B.done)finish()}
function finish(){const b=B;B=null;S.fights++;S.secs+=b.t;let t,x,k=b.m.k||'tramipede';if(b.lost){t='Signal lost';x='You were knocked back to the street. The Hexling is still there.'}else{S.wins++;const L=level(),had={...S.bits};let xp=0;for(const[q,c,n]of b.won){xp+=(q=='tramipede'?90:20)+(c?15:0);S.bits[q]=(S.bits[q]||0)+n;if(c){S.got[q]=(S.got[q]||0)+1;S.own[q]=(S.own[q]||0)+1;if(S.deck.length<FOLDER&&!S.deck.includes(q))S.deck.push(q)}else S.bug[q]=(S.bug[q]||0)+1}S.xp+=xp;const cg=b.won.filter(w=>w[1]),ks=[...new Set(b.won.map(w=>w[0]))];
  t=b.won.map(w=>`${CR[w[0]].n} ${w[1]?'tamed':'debugged'}`).join(', ')+'!';x=ks.map(q=>{const n=S.bits[q],c=cost(q);return `+${n-(had[q]||0)} ${CR[q].n} Bits (${n} of ${c}). `+(n>=c?`You can forge ${ST[q].n} in the Hexlings screen. `:'')}).join('')+(cg.length?cg.map(w=>`You got the ${ST[w[0]].n} chip. `).join(''):'Use the Capture Chip on a dazed Hexling to tame it and get its chip. ')+`${xp} XP in ${Math.round(b.t)} seconds.`+(level()>L?` You reached level ${level()}.`:'');W.mobs=W.mobs.filter(m=>m!=b.m);refill()}
 save();$('ri').src=icon(k);$('rt').textContent=t;$('rp').textContent=x;$('res').classList.add('on');$('rb').focus()}
$('rb').onclick=()=>{$('res').classList.remove('on');tip('Tap a street to walk. Tap a Hexling to meet it.');show('map')};
// Board rows run left to right (yours are the left three), board lanes top to bottom.
function drawFight(){const[c,w,h]=fit($('bc'));if(!w)return;const tw=Math.min((w-16)/6,(h-90)/LANES/.92,120),th=tw*.92,gx=(w-tw*6)/2,gy=Math.max(52,(h-th*LANES)/2+18);
 const X=r=>gx+(5.5-r)*tw,Y=l=>gy+(l+.78)*th;
 c.clearRect(0,0,w,h);c.fillStyle='#0f1d26';c.fillRect(0,0,w,h);c.strokeStyle='#8fd3d61f';c.lineWidth=1;for(let x=(B.t*12)%32;x<w;x+=32){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke()}for(let y=0;y<h;y+=32){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
 if(B.sh>0&&!calm)c.translate(rnd(8)-4,rnd(6)-3);
 const cell=(l,r,col,a=1,n=2)=>{c.globalAlpha=a;c.fillStyle=col;c.beginPath();c.roundRect(gx+(5-r)*tw+n,gy+l*th+n,tw-2*n,th-2*n,7);c.fill();c.globalAlpha=1};
 for(let l=0;l<LANES;l++)for(let r=0;r<6;r++){cell(l,r,r<3?'#b52f55':'#17697a');cell(l,r,r<3?'#3a1a2c':'#12333d',1,5)}
 for(const t of B.tel){const k=1-t.t/t.m;for(const[l,r]of t.cells){cell(l,r,'#ffd23f',.3+k*.6,5);cell(l,r,'#e8503a',k,5+(1-k)*tw*.3)}}
 for(const f of B.fx)if(f.cells)for(const[l,r]of f.cells)cell(l,r,f.col,.85*(1-f.t/.28));
 const all=[...B.en.map(e=>({z:e.x,f(){if(!e.k){spr(c,'wren',X(e.y),Y(e.x),tw*.86,{white:e.fl>0,back:1});const bw=tw*.72,bx=X(e.y)-bw/2,by=Y(e.x)+4;c.fillStyle=INK;c.fillRect(bx-2,by-2,bw+4,11);c.fillStyle='#e8503a';c.fillRect(bx,by,bw*Math.max(0,e.hp/e.max),7);return}const big=e.k=='tramipede'?1.05:.82;spr(c,e.k,X(e.y),Y(e.x),tw*big,{white:e.fl>0,sq:calm||e.st>0?1:1+Math.sin(B.t*5+e.max)*.04});
   const bw=tw*.72,bx=X(e.y)-bw/2,by=Y(e.x)+4;c.fillStyle=INK;c.fillRect(bx-2,by-2,bw+4,11);c.fillStyle=low(e)?'#ffd23f':'#fff';c.fillRect(bx,by,bw*Math.max(0,e.hp/e.max),7);
   if(e.st>0||low(e)){c.strokeStyle='#ffd23f';c.lineWidth=4;c.beginPath();c.ellipse(X(e.y),Y(e.x)-tw*big*1.02,tw*.24,tw*.07,0,B.t*4%TAU,B.t*4%TAU+4.6);c.stroke()}}})),
  ...B.blk.map(b=>({z:b.c-.1,f(){spr(c,'bollard',X(2.55),Y(b.c),tw*.5)}})),
  {z:B.p.x,f(){if(B.p.inv>0&&B.p.fl<=0&&Math.floor(B.t*16)%2)c.globalAlpha=.45;spr(c,'wren',X(B.p.y),Y(B.p.x),tw*.86,{white:B.p.fl>0});c.globalAlpha=1}},
  ...B.pr.map(q=>({...q,y:q.y+q.v*(B.over?0:acc)})).map(s=>({z:s.c+.1,f(){const a=X(s.y),b=Y(s.c)-th*.3;if(s.k=='ball'){c.fillStyle='#ffd23f';c.strokeStyle=INK;c.lineWidth=3;c.beginPath();c.arc(a,b,6,0,TAU);c.fill();c.stroke()}else if(s.k=='letter'){c.fillStyle='#fff';c.strokeStyle=INK;c.lineWidth=3;c.beginPath();c.rect(a-11,b-7,22,14);c.fill();c.moveTo(a-11,b-7);c.lineTo(a,b+2);c.lineTo(a+11,b-7);c.stroke()}else spr(c,s.k,a,b+12,tw*.45,{flat:1})}}))].sort((a,b)=>a.z-b.z);for(const o of all)o.f();
 for(const f of B.fx)if(f.bit&&!calm){const k=f.t/.8,a=X(f.y)+Math.cos(f.a)*f.v*tw*k,b=Y(f.x)-tw*.4+Math.sin(f.a)*f.v*tw*.5*k-Math.sin(k*Math.PI)*tw*.4,z=9*(1-k*.6);c.fillStyle=INK;c.fillRect(a-z/2-2,b-z/2-2,z+4,z+4);c.fillStyle=f.col;c.fillRect(a-z/2,b-z/2,z,z)}
 c.textAlign='center';c.lineJoin='round';for(const f of B.fx)if(!f.cells&&!f.bit){c.globalAlpha=1-Math.max(0,f.t-.4)/.4;c.font=`${Math.round(tw*.3)}px "Bowlby One",Impact,sans-serif`;c.lineWidth=6;c.strokeStyle=INK;const a=X(f.y),b=Y(f.x)-tw*.6-f.t*34;c.strokeText(f.s,a,b);c.fillStyle=f.c;c.fillText(f.s,a,b);c.globalAlpha=1}
 const p=B.p,bw=Math.min(w-24,300);c.fillStyle=INK;c.beginPath();c.roundRect(12,10,bw,28,10);c.fill();c.fillStyle='#8fd3d6';c.beginPath();c.roundRect(16,14,Math.max(0.1,(bw-8)*p.hp/p.max),20,7);c.fill();c.textAlign='left';c.font='800 15px Figtree,sans-serif';c.fillStyle=p.hp/p.max>.3?INK:'#fff';c.fillText(`Wren  ${Math.max(0,p.hp)} / ${p.max}`,24,29.5);
 $('chg').querySelectorAll('b').forEach((b,i)=>b.style.width=clamp(p.ch-i,0,1)*100+'%');[...$('hand').children].forEach((b,i)=>b.style.opacity=p.ch>=ST[p.folder[i]].c?1:.55);
 $('cat').disabled=!!B.duel||!B.en.some(low)}
// ---------- Duel: the same screen, fed by the server's battle and our prediction of it
let D=null;
function leaveDuel(){if(D){D.leave();D=null}}
fetch('duel-info').then(r=>r.ok&&r.json()).then(j=>{if(j?.duels)$('bDuel').hidden=false}).catch(()=>{});
$('bDuel').onclick=()=>{$('ds').textContent='';show('duel')};
$('join').onclick=()=>{const code=$('room').value.trim();if(!/^[a-z0-9]{1,12}$/i.test(code))return $('ds').textContent='Use 1 to 12 letters or numbers.';leaveDuel();
 D=joinDuel(code,S.deck,{waiting:()=>$('ds').textContent=`Waiting for the other player in room ${code}.`,
  start(){B={duel:D,fx:[],sh:0,t:0,over:false,en:[],tel:[],pr:[],blk:[],pos:{}};queue=[];acc=0;for(const k in held)held[k]=0;syncDuel(0);show('fight');hand();msg('Duel! Drain their health.');beep(300,.25,'sawtooth')},
  events:duelEvents,
  over(won){endDuel(won?'You won the duel!':'You lost the duel.','Duels do not change your chips or Bits.')},
  lost(why){if(B?.duel)endDuel('Duel ended',why);else $('ds').textContent=why}})};
function endDuel(t,x){B=null;D=null;$('ri').src=icon('dart');$('rt').textContent=t;$('rp').textContent=x;$('res').classList.add('on');$('rb').focus()}
// Own moves and chips are reported at once by the prediction; damage only by the server.
function duelEvents(list,server){if(!B?.duel)return;const side=B.duel.side,flip=cells=>side?cells.map(([c,r])=>[c,5-r]):cells;
 for(const v of list){if(server){if(v.type=='beam')B.fx.push({cells:flip(v.cells),col:v.col,t:0});
   else if(v.type=='hit'||v.type=='hurt'){const mine=side?v.type=='hit':v.type=='hurt',u=mine?B.p:B.en[0];if(!u)continue;u.fl=.15;if(mine)B.sh=.25;fx(u.c,u.r,v.d,mine?'#ff8a72':'#fff');beep(mine?130:480,mine?.18:.05)}}
  else if(v.side==side&&['moved','played','noCharge','thrown'].includes(v.type))SHOW[v.type](v)}}
function syncDuel(dt){const d=B.duel,w=view(d.client.state,d.side),ease=1-Math.exp(-dt*26);
 const keep=(u,k)=>{if(!u)return u;const o=B.pos[k]||(B.pos[k]={x:u.c,y:u.r,fl:0});o.x+=(u.c-o.x)*ease;o.y+=(u.r-o.y)*ease;o.fl=Math.max(0,o.fl-dt);return Object.assign(o,u)};
 B.p=keep(w.me,'me')||B.p;const f=keep(w.foe,'foe');B.en=f?[f]:[];B.tel=w.tel;B.pr=w.pr;B.blk=w.blk;B.t+=dt}
function stepDuel(dt){for(const f of B.fx)f.t+=dt;B.fx=B.fx.filter(f=>f.t<(f.cells?.28:.8));B.sh=Math.max(0,B.sh-dt);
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
addEventListener('keydown',e=>{const d=DIR[e.key];if($('res').classList.contains('on'))return;if(scr=='fight'){if(d&&!e.repeat)move(...d);if(e.key==' ')held.shot=1;if(e.key=='c'&&!e.repeat)capture();if('123456'.includes(e.key))play(e.key-1);if(d||e.key==' ')e.preventDefault()}else if(scr=='ar'&&d){e.preventDefault();L.yaw+=d[0]*5;L.pitch=clamp(L.pitch-d[1]*4,-14,14)}else if(scr=='map'&&d&&!gps&&!W.path.length){e.preventDefault();const x=Math.round(W.x)+d[0],y=Math.round(W.y)+d[1];if(road(x,y))walkTo(x,y,targets().find(m=>m.x==x&&m.y==y)||null)}});
addEventListener('keyup',e=>{if(e.key==' ')held.shot=0});
addEventListener('blur',()=>held.shot=0);
// ---------- Sheets
const face=(k,x)=>`<img src="${icon(k)}" alt=""><b>${ST[k].n}</b><small>${CR[k]?`Level ${lvl(k)}. `:''}${ST[k].c} energy. ${desc(k)}${x}</small>`;
function book(){$('dh').textContent=`Chip folder, ${S.deck.length} of ${FOLDER}. Tap to remove`;$('deck').innerHTML=S.deck.map((k,i)=>`<button data-i="${i}" ${S.deck.length<=1?'disabled':''}>${face(k,'.')}</button>`).join('');$('own').innerHTML=Object.keys(ST).filter(k=>S.own[k]).map(k=>{const inn=S.deck.includes(k);return`<button data-k="${k}" ${inn||S.deck.length>=FOLDER?'disabled':''}>${face(k,`. You own ${S.own[k]}${inn?', in folder':''}`)}</button>`}).join('');
 const total=Object.values(S.bits).reduce((a,b)=>a+b,0);$('craft').innerHTML=Object.keys(ST).filter(k=>!CR[k]).map(k=>`<button data-k="${k}" ${total<CRAFT_COST?'disabled':''}>${face(k,`. Craft for ${CRAFT_COST} Bits`)}</button>`).join('');$('ch').textContent=`Craft a chip. You have ${total} Bits`}
$('deck').onclick=e=>{const b=e.target.closest('button');if(b&&S.deck.length>1){S.deck.splice(+b.dataset.i,1);save();book()}};
$('own').onclick=e=>{const b=e.target.closest('button');if(b&&S.deck.length<FOLDER&&!S.deck.includes(b.dataset.k)){S.deck.push(b.dataset.k);save();book()}};
$('craft').onclick=e=>{const b=e.target.closest('button');if(!b||!spendBits(S.bits,CRAFT_COST))return;const k=b.dataset.k;S.own[k]=(S.own[k]||0)+1;save();book();beep(1040,.3,'triangle',.08)};
function tradeSheet(){const give=tradeOffer(S.own,S.deck);$('tg').textContent=give?`Give ${give.map(k=>ST[k].n).join(', ')} for one random chip.`:`You need ${TRADE_SIZE} spare chips. Spares are copies beyond the one in your folder.`;$('tgo').disabled=!give}
$('tgo').onclick=()=>{const give=tradeOffer(S.own,S.deck);if(!give)return;for(const k of give)S.own[k]--;const k=roll(Math.random());S.own[k]=(S.own[k]||0)+1;save();tradeSheet();$('tr').textContent=`You rolled: ${ST[k].n}.`;beep(880,.35,'triangle',.08)};
function album(){$('nums').innerHTML=[[S.fights,'battles'],[S.fights?Math.round(S.secs/S.fights)+' s':'0 s','average battle'],[Object.values(S.got).reduce((a,b)=>a+b,0),'caught'],[Math.round(S.m)+' m','walked']].map(([a,b])=>`<div><div class="big">${a}</div>${b}</div>`).join('');
 $('beasts').innerHTML=Object.keys(CR).map(k=>`<div class="beast ${S.seen[k]?'':'no'}"><img src="${icon(k)}" alt=""><b>${S.seen[k]?CR[k].n:'Not met yet'}</b><small>${S.seen[k]?CR[k].d+` Debugged ${S.bug[k]||0}, caught ${S.got[k]||0}.`:'Keep walking to find it.'}</small>${S.seen[k]?`<div class="bar"><i style="width:${Math.min(100,(S.bits[k]||0)/cost(k)*100)}%"></i></div><small><b>${S.bits[k]||0} of ${cost(k)} Bits</b><br>${ST[k].n}${S.own[k]?`, level ${lvl(k)}, ${S.own[k]} chip${S.own[k]>1?'s':''}`:''}: ${desc(k)}.</small><button class="go" data-k="${k}" data-a="forge" ${(S.bits[k]||0)<cost(k)?'disabled':''}>${S.own[k]?'Forge another':'Forge chip'}<br><small>${cost(k)} Bits</small></button>${S.own[k]?lvl(k)>=MAXLV?'<small><b>Top level reached</b></small>':`<button class="go up" data-k="${k}" data-a="up" ${(S.bits[k]||0)<upc(k)?'disabled':''}>Upgrade to level ${lvl(k)+1}<br><small>${upc(k)} Bits, ${pw(k,+ST[k].d.match(/\d+(?= damage)/)[0],lvl(k)+1)} damage</small></button>`:''}`:''}</div>`).join('')}
$('beasts').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k,up=b.dataset.a=='up',c=up?upc(k):cost(k);if((S.bits[k]||0)<c||up&&(!S.own[k]||lvl(k)>=MAXLV))return;S.bits[k]-=c;let t;
 if(up){S.lv[k]=lvl(k)+1;t=`${ST[k].n} is now level ${lvl(k)}: ${desc(k)}.`}else{S.own[k]=(S.own[k]||0)+1;t=`Forged ${ST[k].n}! `;if(S.deck.includes(k))t+='The spare can be traded.';else if(S.deck.length<FOLDER){S.deck.push(k);t+='It’s in your folder.'}else t+='Open Chips and remove one to make room for it.'}
 save();album();beep(up?1040:880,.35,'triangle',.08);$('cm').textContent=t;$('cm').scrollIntoView({block:'center'})};
$('bBook').onclick=()=>show('book');$('bAlb').onclick=()=>show('alb');$('bSnd').onclick=()=>{S.snd=S.snd?0:1;save();hud();beep(600)};
document.querySelectorAll('.back').forEach(b=>b.onclick=()=>show('map'));
let sure=0;$('reset').onclick=e=>{if(!sure){sure=1;e.target.textContent='Tap again to erase everything';return}sure=0;e.target.textContent='Reset progress';S=fresh();save();album()};
// ---------- Battles are played sideways on a phone. A browser tab cannot turn the screen, so ask, and wait.
const phoneUpright=matchMedia('(orientation:portrait) and (pointer:coarse)');let upright=0;
$('upright').onclick=()=>upright=1;
// ---------- Loop
let last=0;function frame(n){const dt=Math.min(.05,(n-last)/1000||0);last=n;if(scr=='map'){stepMap(dt);if(scr=='map')drawMap()}else if(scr=='ar'&&E){stepAR(dt);if(E)drawAR()}else if(scr=='fight'&&B){const wait=phoneUpright.matches&&!upright;$('turn').hidden=!wait;if(B.duel)stepDuel(dt);else if(wait){held.shot=0;queue=[]}else stepFight(dt);if(B)drawFight()}requestAnimationFrame(frame)}
refill();hud();requestAnimationFrame(frame);
window.gridwalkers={get B(){return B},get S(){return S},W,held,play,move,capture,walkTo,walked,startFight,DEP,low,look,get E(){return E},get gps(){return gps},get D(){return D}};
}
