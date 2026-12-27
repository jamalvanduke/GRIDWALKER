import { ST, CR, MAXLV, pw as scale, describe, cost, low } from '../core/content.js';
import { TICK, createBattle, step } from '../core/battle.js';
import { spr, icon } from './render/art.js';
{
const $=i=>document.getElementById(i),TAU=Math.PI*2,rnd=n=>Math.random()*n,ri=n=>Math.floor(rnd(n)),pick=a=>a[ri(a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,INK='#33121f';
// ---------- Rules
const fresh=()=>({v:1,own:{dart:3,bollard:1,puddle:1,espresso:1,lamp:1,sweep:1,roadworks:1},deck:['dart','dart','dart','bollard','puddle','espresso','lamp','sweep'],xp:0,m:0,seen:{},got:{},fights:0,wins:0,secs:0,boost:0,snd:1,ar:0,bits:{},bug:{},lv:{}});
const lvl=k=>S.lv[k]||1,upc=k=>cost(k)*lvl(k),pw=(k,d,l=lvl(k))=>scale(d,l),desc=(k,l=lvl(k))=>describe(k,l);
let S=fresh();const hot=window.claude?.hot;
function load(d){try{const j=d?.v?d:JSON.parse(localStorage.getItem('gridwalkers')||'null');if(j?.v===1){S={...fresh(),...j};S.deck=S.deck.filter(k=>ST[k]);if(S.deck.length<4)S.deck=fresh().deck}}catch{}}
function save(){try{localStorage.setItem('gridwalkers',JSON.stringify(S))}catch{}}
load(hot?.data);hot?.snapshot?.(()=>S);
const level=()=>1+Math.floor(S.xp/60);
let AC;function beep(f,t=.08,ty='square',v=.04){if(!S.snd)return;try{AC=AC||new (window.AudioContext||webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime;o.type=ty;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(f*.6,n+t);g.gain.setValueAtTime(v,n);g.gain.linearRampToValueAtTime(0,n+t);o.connect(g).connect(AC.destination);o.start();o.stop(n+t)}catch{}}
let scr='map';function show(s){scr=s;for(const i of['map','ar','fight','book','alb'])$(i).classList.toggle('on',i==s);if(s=='map'){hud();camOff()}if(s=='book')book();if(s=='alb')album()}
function fit(cv){const r=devicePixelRatio>2?2:devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;if(cv.width!=Math.round(w*r)||cv.height!=Math.round(h*r)){cv.width=Math.round(w*r);cv.height=Math.round(h*r)}const c=cv.getContext('2d');c.setTransform(r,0,0,r,0,0);return[c,w,h]}
// ---------- City
const N=41,T=78,road=(x,y)=>x>=0&&y>=0&&x<N&&y<N&&(x%4==0||y%4==0),hsh=(x,y)=>{let n=Math.imul(x*374761+y*668265+1013,1274126177);n^=n>>>15;return(n>>>0)/4294967296};
const W={x:20,y:20,path:[],goal:null,mobs:[],flip:1,t:0};
const KI=[];for(let y=4;y<N;y+=8)for(let x=4;x<N;x+=8)KI.push({kind:'kiosk',x,y:y+2,cd:0});
KI.push({kind:'kiosk',x:18,y:20,cd:0});const DEP={kind:'depot',x:28,y:20};
function spawn(x,y,k){if(!k){let t=rnd(18);for(k in CR){t-=CR[k].w;if(t<0&&CR[k].w)break}if(!CR[k].w)k='conelet'}W.mobs.push({kind:'mob',k,x,y,ph:rnd(6)})}
spawn(22,20,'conelet');spawn(20,17,'postling');spawn(19,24,'metermite');
let gps=null;const near=(a,b=W)=>Math.hypot(a.x-b.x,a.y-b.y);
function refill(){W.mobs=W.mobs.filter(m=>near(m)<13);let g=0;while(W.mobs.length<9&&g++<80){const x=clamp(Math.round(W.x)+ri(19)-9,0,N-1),y=clamp(Math.round(W.y)+ri(19)-9,0,N-1);if(road(x,y)&&near({x,y})>3&&![...KI,DEP,...W.mobs].some(m=>near(m,{x,y})<1.5))spawn(x,y)}}
function route(tx,ty){const sx=Math.round(W.x),sy=Math.round(W.y),k=(x,y)=>y*N+x,from=new Map([[k(sx,sy),-1]]),q=[[sx,sy]];for(let i=0;i<q.length;i++){const[x,y]=q[i];if(x==tx&&y==ty)break;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])if(road(x+a,y+b)&&!from.has(k(x+a,y+b))){from.set(k(x+a,y+b),k(x,y));q.push([x+a,y+b])}}
 const p=[];let c=k(tx,ty);if(!from.has(c))return[];while(c!=-1){p.unshift([c%N,Math.floor(c/N)]);c=from.get(c)}return p}
// One place decides where the walker goes, so a GPS feed can replace taps later.
function walkTo(tx,ty,goal=null){tx=clamp(Math.round(tx),0,N-1);ty=clamp(Math.round(ty),0,N-1);if(!road(tx,ty)){let b=9;for(let j=-2;j<3;j++)for(let i=-2;i<3;i++)if(road(tx+i,ty+j)&&Math.hypot(i,j)<b){b=Math.hypot(i,j);W.g=[tx+i,ty+j]}[tx,ty]=W.g}W.path=route(tx,ty);W.goal=goal}
const tip=t=>$('tip').textContent=t;
function hud(){$('lv').textContent=`Level ${level()}`;$('dist').textContent=`${Math.round(S.m)} m`;$('bSnd').textContent='Sound: '+(S.snd?'on':'off');$('bAR').textContent='AR camera: '+(S.ar?'on':'off');$('bAR').setAttribute('aria-pressed',!!S.ar)}
function arrive(g){if(g.kind!='kiosk')return meet(g);
 if(g.cd>W.t)return tip(`This kiosk restocks in ${Math.ceil(g.cd-W.t)} s.`);g.cd=W.t+60;const k=pick(['dart','bollard','puddle','espresso','lamp','sweep','roadworks','gust']);S.own[k]=(S.own[k]||0)+1;S.boost=1;save();beep(700,.2,'triangle');tip(`Kiosk: you got ${ST[k].n}. Your next battle starts with extra charge.`)}
function stepMap(dt){W.t+=dt;let go=dt*3.2;W.mv=W.path.length>0;while(go>0&&W.path.length){const[x,y]=W.path[0],d=Math.hypot(x-W.x,y-W.y);if(Math.abs(x-W.x)>.01)W.flip=x>W.x?1:-1;if(d<=go){W.x=x;W.y=y;go-=d;if(!gps)S.m+=d*20;W.path.shift()}else{W.x+=(x-W.x)/d*go;W.y+=(y-W.y)/d*go;if(!gps)S.m+=go*20;go=0}}
 if(W.goal&&near(W.goal)<.8){const g=W.goal;W.goal=null;W.path=[[Math.round(W.x),Math.round(W.y)]];arrive(g);if(scr!='map')return}
 if(W.mv&&!W.path.length){save();refill()}if(W.mv)$('dist').textContent=`${Math.round(S.m)} m`}
const COL=['#e98074','#fff3ea','#d9566a','#f2a65a','#5aa7ad','#fbd9cc'];
let cam={};
function drawMap(){const[c,w,h]=fit($('mc')),ox=w/2-W.x*T,oy=h*.47-W.y*T;cam={ox,oy};c.fillStyle='#17697a';c.fillRect(0,0,w,h);
 const x0=Math.floor(-ox/T-.5),x1=Math.ceil((w-ox)/T+.5),y0=Math.floor(-oy/T-.5),y1=Math.ceil((h-oy)/T+1);const at=(x,y)=>[ox+x*T,oy+y*T];
 const block=(x,y)=>hsh(Math.floor(x/4)+50,Math.floor(y/4)+50);
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(x<0||y<0||x>=N||y>=N)continue;const[a,b]=at(x,y),r=road(x,y),bl=block(x,y);c.fillStyle=r?'#fbe3d8':bl<.18?'#9cc48a':bl>.88?'#8fd3d6':'#f0a998';c.fillRect(a-T/2,b-T/2,T+1,T+1);
  if(r){c.fillStyle='#e9b9a8';if(x%4==0&&y%4==0){for(let i=-2;i<3;i++)c.fillRect(a+i*13-4,b-T/2+3,8,9)}else if(x%4==0)c.fillRect(a-2,b-12,4,24);else c.fillRect(a-12,b-2,24,4)}}
 if(W.path.length){c.strokeStyle='#b52f55';c.lineWidth=6;c.lineCap='round';c.setLineDash([2,14]);c.beginPath();c.moveTo(...at(W.x,W.y));for(const p of W.path)c.lineTo(...at(...p));c.stroke();c.setLineDash([])}
 const tags=[],things=[...W.mobs,...KI,DEP,{kind:'me',x:W.x,y:W.y}].filter(m=>m.x>x0-1&&m.x<x1+1&&m.y>y0-1&&m.y<y1+1);
 for(let y=y0;y<=y1;y++){for(let x=x0;x<=x1;x++){if(x<0||y<0||x>=N||y>=N||road(x,y))continue;const[a,b]=at(x,y),bl=block(x,y),r=hsh(x,y);
   if(bl<.18){if(r<.6){c.fillStyle='#33121f22';c.beginPath();c.ellipse(a+8,b+22,22,8,0,0,TAU);c.fill();c.fillStyle='#7c3f2a';c.fillRect(a-4,b,8,22);c.fillStyle='#4c8a5b';c.beginPath();c.arc(a,b-10,24,0,TAU);c.fill();c.fillStyle='#6fae72';c.beginPath();c.arc(a-6,b-16,14,0,TAU);c.fill()}}
   else if(bl>.88){c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.moveTo(a-16,b+r*20-10);c.quadraticCurveTo(a-8,b+r*20-17,a,b+r*20-10);c.quadraticCurveTo(a+8,b+r*20-3,a+16,b+r*20-10);c.stroke()}
   else{const H=12+r*26,s=T/2-6,col=COL[Math.floor(r*997)%6];c.fillStyle='#33121f22';c.fillRect(a-s+8,b+s-6,2*s,12);c.fillStyle=col;c.fillRect(a-s,b-s-H+12,2*s,2*s-12);c.fillStyle='#33121f38';c.fillRect(a-s,b+s-H,2*s,H);c.fillStyle=col;c.globalAlpha=.55;c.fillRect(a-s,b+s-H,2*s,H);c.globalAlpha=1;c.fillStyle='#fff6';c.fillRect(a-s,b-s-H+12,2*s,4);c.fillStyle='#ffe9a8';for(let i=0;i<4;i++)c.fillRect(a-s+8+i*15,b+s-H+6,8,Math.min(10,H-9));c.fillStyle='#33121f30';if(r>.5)c.fillRect(a-10,b-H-4,20,14)}}
  for(const m of things)if(Math.round(m.y)==y){const[a,b]=at(m.x,m.y),bob=calm?1:1+Math.sin(W.t*4+(m.ph||0))*.04;
   if(m.kind=='me'){c.strokeStyle='#17697a';c.lineWidth=4;c.beginPath();c.ellipse(a,b+18,30,12,0,0,TAU);c.stroke();c.save();c.translate(a,0);c.scale(W.flip,1);spr(c,'wren',0,b+18-(W.mv&&!calm?Math.abs(Math.sin(W.t*11))*6:0),78);c.restore()}
   else{spr(c,m.k||m.kind,a,b+14,m.kind=='depot'?96:70,{sq:m.kind=='mob'?bob:1});c.globalAlpha=1;tags.push(()=>{const n=m.kind=='mob'?CR[m.k].n:m.kind=='kiosk'?(m.cd>W.t?'Restocking':'Kiosk'):'Tram depot';c.font='800 13px Figtree,sans-serif';c.textAlign='center';const tw=c.measureText(n).width+14;c.fillStyle=m.kind=='mob'?INK:'#17697a';c.beginPath();c.roundRect(a-tw/2,b+21,tw,20,7);c.fill();c.fillStyle='#fff';c.fillText(n,a,b+35)})}}}for(const f of tags)f()}
$('mc').addEventListener('pointerdown',e=>{const r=e.target.getBoundingClientRect(),x=(e.clientX-r.left-cam.ox)/T,y=(e.clientY-r.top-cam.oy)/T;let hit=null,b=.75;for(const m of[...W.mobs,...KI,DEP]){const d=Math.hypot(m.x-x,m.y-y);if(d<b){b=d;hit=m}}if(gps){if(!hit)return tip('GPS is moving you. Walk towards a Hexling, then tap it.');if(near(hit)>2.5)return tip(`${Math.round(near(hit)*20)} m away. Walk closer, then tap it.`);return arrive(hit)}if(hit){tip(hit.kind=='mob'?`Walking to ${CR[hit.k].n}.`:hit.kind=='depot'?'The Tramipede is here. It is tough: bring a good deck.':'Walking to the kiosk.');walkTo(hit.x,hit.y,hit)}else{tip('Tap a Hexling to battle, or a kiosk for abilities. The tram depot is east of the start.');walkTo(x,y)}});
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
 catch(e){S.ar=0;tip(e.name=='NotFoundError'?'No camera found on this device. You can still drag to look around.':'No camera access here. The Claude app blocks it, so open this page in your phone’s browser. You can still drag to look around.')}save();hud()};
let E=null;
function meet(m){const k=m.k||'tramipede',v=look();E={m,k,yaw:v.yaw+(Math.random()<.5?-1:1)*(45+rnd(50)),pitch:v.pitch-9,lock:0,t:0};L.vx=0;S.seen[k]=1;show('ar');$('at').textContent=`${CR[k].n} is close. Look around to find it.`;beep(420,.2,'triangle');
 if(S.ar)camOn().catch(()=>{if(E)$('at').textContent='The camera didn’t start. Drag to look around instead.'})}
const engage=()=>{const m=E.m;E=null;startFight(m)};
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
document.addEventListener('visibilitychange',()=>{if(document.hidden)camOff();else if(S.ar&&(scr=='ar'||scr=='fight'))camOn().catch(()=>{})});
// ---------- GPS: only offered when the game runs on its own secure site
if(window===top&&isSecureContext&&navigator.geolocation)$('bGPS').hidden=false;
const setGps=on=>{$('bGPS').textContent='Walk with GPS: '+(on?'on':'off');$('bGPS').setAttribute('aria-pressed',!!on)};
$('bGPS').onclick=()=>{if(gps){navigator.geolocation.clearWatch(gps.id);gps=null;setGps(0);return tip('GPS off. Tap a street to walk.')}
 gps={};setGps(1);tip('Finding you. Stay aware of traffic and look up while you walk.');
 gps.id=navigator.geolocation.watchPosition(({coords:q})=>{if(!gps||q.accuracy>45)return;if(!gps.a){gps.a=[q.latitude,q.longitude];gps.o=[Math.round(W.x),Math.round(W.y)];gps.l=[0,0];return tip('GPS ready. 20 m on foot is one tile in the city.')}
  const ex=(q.longitude-gps.a[1])*111320*Math.cos(q.latitude*DEG),no=(q.latitude-gps.a[0])*110574,d=Math.hypot(ex-gps.l[0],no-gps.l[1]);if(d<6)return;S.m+=d;gps.l=[ex,no];
  const wr=v=>((v%40)+40)%40,x=wr(gps.o[0]+ex/20),y=wr(gps.o[1]-no/20);if(Math.hypot(x-W.x,y-W.y)>12){W.x=Math.round(x/4)*4;W.y=Math.round(y);W.path=[];refill()}else walkTo(x,y);hud()},
  e=>{if(e.code==1){gps=null;setGps(0);tip('Location is blocked. Allow it in your browser to walk with GPS.')}else tip('No GPS signal yet. Try outdoors.')},{enableHighAccuracy:true,maximumAge:2000})};
// ---------- Battle
let B=null,queue=[],acc=0;const held={};
function startFight(m){const boss=m.kind=='depot';
 B=createBattle({seed:crypto.getRandomValues(new Uint32Array(1))[0],kind:boss?'tramipede':m.k,level:level(),deck:S.deck,levels:S.lv,boost:!!S.boost});
 Object.assign(B,{m,fx:[],sh:0,yaw0:look().yaw});queue=[];acc=0;for(const o of[B.p,...B.en]){o.x=o.c;o.y=o.r;o.fl=0}
 for(const e of B.en)S.seen[e.k]=1;S.boost=0;for(const k in held)held[k]=0;show('fight');hand();msg(boss?'The Tramipede! Find the one safe column.':`${CR[m.k].n}! ${CR[m.k].d.split('. ').pop()}`);beep(300,.25,'sawtooth')}
const msg=t=>$('msg').textContent=t;
function hand(){$('hand').innerHTML=B.p.hand.map((k,i)=>`<button class="card" data-i="${i}"><img src="${icon(k)}" alt=""><span>${ST[k].n}<small>${ST[k].c} charge${lvl(k)>1?`, L${lvl(k)}`:''}</small></span></button>`).join('')}
$('chg').innerHTML='<i><b></b></i>'.repeat(6);
const fx=(x,y,s,c='#fff')=>B.fx.push({x,y,s,c,t:0});
const spill=(e,n)=>{fx(e.c,e.r+.5,`+${n} Bits`,'#8fd3d6');for(let i=0;i<n;i++)B.fx.push({bit:1,x:e.c,y:e.r,a:rnd(TAU),v:.5+rnd(1.2),t:0,col:pick(['#ffd23f','#8fd3d6','#fff'])})};
// Screen and sound react to what the rules report; they never change the battle.
const SHOW={
 moved:()=>beep(220,.03,'sine',.05),
 played:v=>{msg(desc(v.card)+'.');beep(620,.12,'triangle',.07);hand()},
 noCharge:v=>msg(`${ST[v.card].n} needs ${ST[v.card].c} charge.`),
 hit:v=>{const e=B.en.find(o=>o.id==v.id);if(e)e.fl=.12;fx(v.c,v.r,v.d);beep(480,.05)},
 down:v=>{spill(v,v.bits);if(v.caught)beep(880,.35,'triangle',.08)},
 heal:v=>fx(B.p.c,B.p.r,`+${v.d}`,'#ffd23f'),
 hurt:v=>{B.p.fl=.15;B.sh=.25;fx(B.p.c,B.p.r,v.d,'#ff8a72');beep(130,.18,'sawtooth',.07)},
 beam:v=>B.fx.push({cells:v.cells,col:v.col,t:0}),
 catchStart:()=>msg('Hold on. Moving or getting hit breaks it.'),
 catchBroken:()=>msg('The hit broke your catch.'),
 dazed:()=>msg('It’s dazed! Stand in its column and hold Catch.'),
 thrown:()=>beep(520,.03,'square',.02),
 blocked:()=>beep(160,.05),
 attack:()=>beep(200,.1,'triangle')};
function play(i){if(B&&!B.over)queue.push({play:i})}
function move(dx,dy){if(B&&!B.over)queue.push({move:[dx,dy]})}
function stepFight(dt){for(const f of B.fx)f.t+=dt;B.fx=B.fx.filter(f=>f.t<(f.cells?.28:.8));B.sh=Math.max(0,B.sh-dt);
 for(acc+=dt;acc>=TICK&&!B.done;acc-=TICK)for(const v of step(B,{actions:queue.splice(0),shot:!!held.shot,catch:!!held.cat}))SHOW[v.type]?.(v);
 const ease=1-Math.exp(-dt*22);for(const o of[B.p,...B.en]){o.x+=(o.c-o.x)*ease;o.y+=(o.r-o.y)*ease;o.fl=Math.max(0,o.fl-dt)}
 if(B.done)finish()}
function finish(){const b=B;B=null;S.fights++;S.secs+=b.t;let t,x,k=b.m.k||'tramipede';if(b.lost){t='Signal lost';x='You were knocked back to the street. The Hexling is still there.'}else{S.wins++;const L=level(),had={...S.bits};let xp=0;for(const[q,c,n]of b.won){xp+=(q=='tramipede'?90:20)+(c?15:0);S.bits[q]=(S.bits[q]||0)+n;if(c)S.got[q]=(S.got[q]||0)+1;else S.bug[q]=(S.bug[q]||0)+1}S.xp+=xp;const cg=b.won.filter(w=>w[1]),ks=[...new Set(b.won.map(w=>w[0]))];
  t=b.won.map(w=>`${CR[w[0]].n} ${w[1]?'caught':'debugged'}`).join(', ')+'!';x=ks.map(q=>{const n=S.bits[q],c=cost(q);return `+${n-(had[q]||0)} ${CR[q].n} Bits (${n} of ${c}). `+(n>=c?`You can forge ${ST[q].n} in the Hexlings screen. `:'')}).join('')+(cg.length?'':'Catching a dazed Hexling gives double Bits. ')+`${xp} XP in ${Math.round(b.t)} seconds.`+(level()>L?` You reached level ${level()}.`:'');W.mobs=W.mobs.filter(m=>m!=b.m);refill()}
 save();$('ri').src=icon(k);$('rt').textContent=t;$('rp').textContent=x;$('res').classList.add('on');$('rb').focus()}
$('rb').onclick=()=>{$('res').classList.remove('on');tip('Tap a street to walk. Tap a Hexling to meet it.');show('map')};
function drawFight(){const[c,w,h]=fit($('bc'));if(!w)return;const cam=document.body.classList.contains('cam'),v=look(),tw=Math.min((w-24)/4,(h-80)/6/.6,125),Hb=tw*3.6,yb=h-20,K=.35,far=1/(1+K),yh=yb-Hb/(1-far),cx=w/2+clamp(ang(B.yaw0-v.yaw)*w/48,-.09*w,.09*w);
 const sc=q=>1/(1+K*(6-q)/6),px=(u,q)=>cx+(u-2)*tw*sc(q),py=q=>yh+(yb-yh)*sc(q);
 c.clearRect(0,0,w,h);if(!cam)pano(c,w,h,v.yaw,yb-Hb-24);
 if(B.sh>0&&!calm)c.translate(rnd(8)-4,rnd(6)-3);
 const quad=(u0,q0,u1,q1)=>{c.beginPath();c.moveTo(px(u0,q0),py(q0));c.lineTo(px(u1,q0),py(q0));c.lineTo(px(u1,q1),py(q1));c.lineTo(px(u0,q1),py(q1));c.closePath()};
 c.globalAlpha=cam?.55:1;c.fillStyle=INK;quad(-.09,-.12,4.09,6.1);c.fill();c.fillRect(px(-.09,6.1),py(6.1)-1,px(4.09,6.1)-px(-.09,6.1),10);
 for(let r=0;r<6;r++)for(let q=0;q<4;q++){c.globalAlpha=cam?.72:1;c.fillStyle=r<3?((r+q)%2?'#74506b':'#69465f'):((r+q)%2?'#fbe3d8':'#f3d2c3');quad(q+.03,r+.04,q+.97,r+.96);c.fill()}
 c.globalAlpha=1;c.fillStyle='#fff3ea';for(let i=0;i<16;i++){quad(i/4+.03,2.95,i/4+.15,3.05);c.fill()}
 const cell=(q,r,col,a)=>{c.globalAlpha=a;c.fillStyle=col;quad(q+.03,r+.04,q+.97,r+.96);c.fill();c.globalAlpha=1};
 for(const t of B.tel){const k=1-t.t/t.m;for(const[q,r]of t.cells){cell(q,r,'#e8503a',.5+k*.35);c.strokeStyle=INK;c.lineWidth=3;const n=.08+k*.4;quad(q+n,r+n,q+1-n,r+1-n);c.stroke()}}
 for(const f of B.fx)if(f.cells)for(const[q,r]of f.cells)cell(q,r,f.col,.85*(1-f.t/.28));
 const Y=y=>py(y+.78);let Yv=5;const X=(x,y)=>px(x+.5,(y??Yv)+.78),Z=y=>tw*sc(y+.78);
 if(B.p.cat>0&&B.p.tg){c.strokeStyle='#ffd23f';c.lineWidth=6;c.beginPath();const n=14,a=[X(B.p.x,B.p.y),Y(B.p.y)-tw*.6],z=[X(B.p.tg.x,B.p.tg.y),Y(B.p.tg.y)-tw*.3];c.moveTo(...a);for(let i=1;i<=n;i++)c.lineTo(a[0]+(z[0]-a[0])*i/n+(i<n?Math.sin(i*2+B.t*20)*8:0),a[1]+(z[1]-a[1])*i/n);c.stroke()}
 const all=[...B.en.map(e=>({y:e.y,f(){const tw=Z(e.y),big=e.k=='tramipede'?1.05:.82;c.save();if(B.p.tg==e)c.globalAlpha=.75;spr(c,e.k,X(e.x,e.y),Y(e.y),tw*big,{white:e.fl>0,sq:calm||e.st>0?1:1+Math.sin(B.t*5+e.max)*.04});c.restore();
   const bw=tw*.72,bx=X(e.x,e.y)-bw/2,by=Y(e.y)+5;c.fillStyle=INK;c.fillRect(bx-2,by-2,bw+4,11);c.fillStyle=low(e)?'#ffd23f':'#fff';c.fillRect(bx,by,bw*Math.max(0,e.hp/e.max),7);
   if(e.st>0||low(e)){c.strokeStyle='#ffd23f';c.lineWidth=4;c.beginPath();c.ellipse(X(e.x,e.y),Y(e.y)-tw*big*1.02,tw*.24,tw*.07,0,B.t*4%TAU,B.t*4%TAU+4.6);c.stroke()}}})),
  ...B.blk.map(b=>({y:2.75,f(){spr(c,'bollard',X(b.c,2.4),Y(2.4),Z(2.4)*.5)}})),
  {y:B.p.y,f(){if(B.p.inv>0&&B.p.fl<=0&&Math.floor(B.t*16)%2)c.globalAlpha=.45;spr(c,'wren',X(B.p.x,B.p.y),Y(B.p.y),Z(B.p.y)*.86,{back:1,white:B.p.fl>0});c.globalAlpha=1}},
  ...B.pr.map(q=>({...q,y:q.y+q.v*(B.over?0:acc)})).map(s=>({y:s.y,f(){const tw=Z(s.y),a=X(s.c,s.y),b=Y(s.y)-tw*.25;if(s.k=='ball'){c.fillStyle='#ffd23f';c.strokeStyle=INK;c.lineWidth=3;c.beginPath();c.arc(a,b,7,0,TAU);c.fill();c.stroke()}else if(s.k=='letter'){c.fillStyle='#fff';c.strokeStyle=INK;c.lineWidth=3;c.beginPath();c.rect(a-12,b-8,24,16);c.fill();c.moveTo(a-12,b-8);c.lineTo(a,b+2);c.lineTo(a+12,b-8);c.stroke()}else spr(c,s.k,a,b+14,tw*.4,{flat:1})}}))].sort((a,b)=>a.y-b.y);for(const o of all)o.f();
 for(const f of B.fx)if(f.bit&&!calm){const k=f.t/.8,a=X(f.x,f.y)+Math.cos(f.a)*f.v*tw*k,b=Y(f.y)-tw*.4+Math.sin(f.a)*f.v*tw*.5*k-Math.sin(k*Math.PI)*tw*.4,z=9*(1-k*.6);c.fillStyle=INK;c.fillRect(a-z/2-2,b-z/2-2,z+4,z+4);c.fillStyle=f.col;c.fillRect(a-z/2,b-z/2,z,z)}
 c.textAlign='center';c.lineJoin='round';for(const f of B.fx)if(!f.cells&&!f.bit){c.globalAlpha=1-Math.max(0,f.t-.4)/.4;c.font=`${Math.round(tw*.27)}px "Bowlby One",Impact,sans-serif`;c.lineWidth=6;c.strokeStyle=INK;const a=X(f.x,f.y),b=Y(f.y)-tw*.7-f.t*34;c.strokeText(f.s,a,b);c.fillStyle=f.c;c.fillText(f.s,a,b);c.globalAlpha=1}
 const p=B.p,bw=Math.min(w-24,300);c.fillStyle=INK;c.beginPath();c.roundRect(12,10,bw,28,10);c.fill();c.fillStyle='#8fd3d6';c.beginPath();c.roundRect(16,14,Math.max(0.1,(bw-8)*p.hp/p.max),20,7);c.fill();c.textAlign='left';c.font='800 15px Figtree,sans-serif';c.fillStyle=p.hp/p.max>.3?INK:'#fff';c.fillText(`Wren  ${p.hp} / ${p.max}`,24,29.5);
 $('chg').querySelectorAll('b').forEach((b,i)=>b.style.width=clamp(B.p.ch-i,0,1)*100+'%');[...$('hand').children].forEach((b,i)=>b.style.opacity=B.p.ch>=ST[B.p.hand[i]].c?1:.55);
 $('cat').disabled=!B.en.some(low);$('cat').firstChild.style.height=B.p.cat*100+'%'}
// ---------- Input
$('dp').innerHTML=[['Up',0,-1,1,2,'M12 4L21 18H3Z'],['Left',-1,0,2,1,'M4 12L18 3V21Z'],['Down',0,1,2,2,'M12 20L3 6H21Z'],['Right',1,0,2,3,'M20 12L6 21V3Z']].map(([n,x,y,r,c,d])=>`<button aria-label="${n}" data-x="${x}" data-y="${y}" style="grid-area:${r}/${c}"><svg viewBox="0 0 24 24"><path d="${d}" fill="currentColor"/></svg></button>`).join('');
$('dp').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b){e.preventDefault();move(+b.dataset.x,+b.dataset.y)}});
$('hand').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b){e.preventDefault();play(+b.dataset.i)}});
for(const k of['shot','cat']){const b=$(k);b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}held[k]=1;if(k=='cat'&&B&&!B.en.some(e=>e.c==B.p.c&&low(e)))msg('Stand in the dazed Hexling’s column first.')});for(const v of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(v,()=>held[k]=0)}
let sw=null;$('bc').addEventListener('pointerdown',e=>sw=[e.clientX,e.clientY]);
$('bc').addEventListener('pointermove',e=>{if(!sw)return;const x=e.clientX-sw[0],y=e.clientY-sw[1];if(Math.max(Math.abs(x),Math.abs(y))>30){Math.abs(x)>Math.abs(y)?move(Math.sign(x),0):move(0,Math.sign(y));sw=[e.clientX,e.clientY]}});
addEventListener('pointerup',()=>sw=null);addEventListener('contextmenu',e=>e.preventDefault());
const DIR={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
addEventListener('keydown',e=>{const d=DIR[e.key];if($('res').classList.contains('on'))return;if(scr=='fight'){if(d&&!e.repeat)move(...d);if(e.key==' ')held.shot=1;if(e.key=='c')held.cat=1;if('123'.includes(e.key))play(e.key-1);if(d||e.key==' ')e.preventDefault()}else if(scr=='ar'&&d){e.preventDefault();L.yaw+=d[0]*5;L.pitch=clamp(L.pitch-d[1]*4,-14,14)}else if(scr=='map'&&d&&!gps&&!W.path.length){e.preventDefault();const x=Math.round(W.x)+d[0],y=Math.round(W.y)+d[1];if(road(x,y))walkTo(x,y,[...W.mobs,...KI,DEP].find(m=>m.x==x&&m.y==y)||null)}});
addEventListener('keyup',e=>{if(e.key==' ')held.shot=0;if(e.key=='c')held.cat=0});
addEventListener('blur',()=>held.shot=held.cat=0);
// ---------- Sheets
const cnt=k=>S.deck.filter(d=>d==k).length,face=(k,x)=>`<img src="${icon(k)}" alt=""><b>${ST[k].n}</b><small>${CR[k]?`Level ${lvl(k)}. `:''}${ST[k].c} charge. ${desc(k)}${x}</small>`;
function book(){$('dh').textContent=`Battle deck, ${S.deck.length} of 8. Tap to remove`;$('deck').innerHTML=S.deck.map((k,i)=>`<button data-i="${i}" ${S.deck.length<=4?'disabled':''}>${face(k,'')}</button>`).join('');$('own').innerHTML=Object.keys(ST).filter(k=>S.own[k]).map(k=>{const f=S.own[k]-cnt(k);return`<button data-k="${k}" ${f<1||S.deck.length>7?'disabled':''}>${face(k,`. ${f} spare`)}</button>`}).join('')}
$('deck').onclick=e=>{const b=e.target.closest('button');if(b&&S.deck.length>4){S.deck.splice(+b.dataset.i,1);save();book()}};
$('own').onclick=e=>{const b=e.target.closest('button');if(b&&S.deck.length<8&&S.own[b.dataset.k]>cnt(b.dataset.k)){S.deck.push(b.dataset.k);save();book()}};
function album(){$('nums').innerHTML=[[S.fights,'battles'],[S.fights?Math.round(S.secs/S.fights)+' s':'0 s','average battle'],[Object.values(S.got).reduce((a,b)=>a+b,0),'caught'],[Math.round(S.m)+' m','walked']].map(([a,b])=>`<div><div class="big">${a}</div>${b}</div>`).join('');
 $('beasts').innerHTML=Object.keys(CR).map(k=>`<div class="beast ${S.seen[k]?'':'no'}"><img src="${icon(k)}" alt=""><b>${S.seen[k]?CR[k].n:'Not met yet'}</b><small>${S.seen[k]?CR[k].d+` Debugged ${S.bug[k]||0}, caught ${S.got[k]||0}.`:'Keep walking to find it.'}</small>${S.seen[k]?`<div class="bar"><i style="width:${Math.min(100,(S.bits[k]||0)/cost(k)*100)}%"></i></div><small><b>${S.bits[k]||0} of ${cost(k)} Bits</b><br>${ST[k].n}${S.own[k]?`, level ${lvl(k)}, ${S.own[k]} card${S.own[k]>1?'s':''}`:''}: ${desc(k)}.</small><button class="go" data-k="${k}" data-a="forge" ${(S.bits[k]||0)<cost(k)?'disabled':''}>${S.own[k]?'Forge another':'Forge card'}<br><small>${cost(k)} Bits</small></button>${S.own[k]?lvl(k)>=MAXLV?'<small><b>Top level reached</b></small>':`<button class="go up" data-k="${k}" data-a="up" ${(S.bits[k]||0)<upc(k)?'disabled':''}>Upgrade to level ${lvl(k)+1}<br><small>${upc(k)} Bits, ${pw(k,+ST[k].d.match(/\d+(?= damage)/)[0],lvl(k)+1)} damage</small></button>`:''}`:''}</div>`).join('')}
$('beasts').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k,up=b.dataset.a=='up',c=up?upc(k):cost(k);if((S.bits[k]||0)<c||up&&(!S.own[k]||lvl(k)>=MAXLV))return;S.bits[k]-=c;let t;
 if(up){S.lv[k]=lvl(k)+1;t=`${ST[k].n} is now level ${lvl(k)}: ${desc(k)}.`}else{S.own[k]=(S.own[k]||0)+1;t=`Forged ${ST[k].n}! `;if(S.deck.length<8){S.deck.push(k);t+='It’s in your deck.'}else t+='Open Abilities and remove a card to make room for it.'}
 save();album();beep(up?1040:880,.35,'triangle',.08);$('cm').textContent=t;$('cm').scrollIntoView({block:'center'})};
$('bBook').onclick=()=>show('book');$('bAlb').onclick=()=>show('alb');$('bSnd').onclick=()=>{S.snd=S.snd?0:1;save();hud();beep(600)};
document.querySelectorAll('.back').forEach(b=>b.onclick=()=>show('map'));
let sure=0;$('reset').onclick=e=>{if(!sure){sure=1;e.target.textContent='Tap again to erase everything';return}sure=0;e.target.textContent='Reset progress';S=fresh();save();album()};
// ---------- Loop
let last=0;function frame(n){const dt=Math.min(.05,(n-last)/1000||0);last=n;if(scr=='map'){stepMap(dt);if(scr=='map')drawMap()}else if(scr=='ar'&&E){stepAR(dt);if(E)drawAR()}else if(scr=='fight'&&B){stepFight(dt);if(B)drawFight()}requestAnimationFrame(frame)}
refill();hud();requestAnimationFrame(frame);
window.gridwalkers={get B(){return B},get S(){return S},W,held,play,move,walkTo,startFight,DEP,low,look,get E(){return E},get gps(){return gps}};
}
