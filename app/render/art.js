// Sprites are drawn as shapes, [fill, path] lists with feet at 0,0 and about 100 units tall,
// then turned into pixel art once: hard edges, three tones and a one pixel outline.
import { POSE } from './poses.js';
import { botShapes, paintedBot, onBotPainted } from './bot.js';
import { SLOTS } from '../../core/parts.js';
import{hasPainting,paintedHero,onPainted,settle,MODELS,COLOURS}from'./hero.js';
const TAU=Math.PI*2,INK='#33121f';
const O=(x,y,r,q=r)=>`M${x-r} ${y}a${r} ${q} 0 1 0 ${2*r} 0a${r} ${q} 0 1 0 ${-2*r} 0Z`;
const R=(x,y,w,h,r=3)=>`M${x+r} ${y}h${w-2*r}q${r} 0 ${r} ${r}v${h-2*r}q0 ${r} ${-r} ${r}h${2*r-w}q${-r} 0 ${-r} ${-r}v${2*r-h}q0 ${-r} ${r} ${-r}Z`;
const eyes=(x,y,r=7)=>[['#fff',O(-x,y,r)+O(x,y,r)],[INK,O(-x+1,y+1,r*.4)+O(x-1,y+1,r*.4)]];
// The hero's look. The player picks these when creating a character.
export const LOOKS={
 model:MODELS,
 ...COLOURS,
 style:['bun','short','long','spikes'],
 gear:['band','cap','goggles','none']};
export const HERO={...settle(),style:'short',gear:'none'};
const darker=h=>'#'+[1,3,5].map(i=>Math.round(parseInt(h.slice(i,i+2),16)*.82).toString(16).padStart(2,'0')).join('');
let H;
const HAIR={
 bun:{back:O(13,-94,10),front:'M-20 -68Q-25 -96 0 -94Q25 -96 20 -68Q17 -78 9 -82Q-1 -72 -17 -76Q-19 -73 -20 -68Z',rear:O(-12,-94,10),tail:O(-13,-91,10),side:'M-18 -63Q-26 -96 2 -93Q22 -93 20 -76Q10 -82 6 -73Q2 -62 -6 -62Q-13 -56 -18 -63Z'},
 short:{back:'',front:'M-20 -72Q-23 -93 0 -93Q23 -93 20 -72Q16 -84 0 -82Q-16 -84 -20 -72Z',rear:'',tail:'',side:'M-18 -66Q-25 -93 2 -92Q22 -92 20 -76Q8 -84 2 -76Q-4 -62 -18 -66Z'},
 long:{back:'M-21 -76Q-31 -38 -22 -30Q-10 -40 -12 -58L12 -58Q10 -40 22 -30Q31 -38 21 -76Z',front:'M-21 -62Q-27 -96 0 -94Q27 -96 21 -62Q18 -78 9 -82Q-1 -72 -17 -76Z',rear:'M-21 -72Q-28 -40 -18 -32Q0 -42 18 -32Q28 -40 21 -72Z',tail:'M-10 -84Q-36 -66 -26 -30Q-12 -40 -10 -58Z',side:'M-18 -52Q-28 -96 2 -93Q22 -93 20 -76Q10 -82 6 -73Q2 -58 -6 -54Z'},
 spikes:{back:'',front:'M-20 -68L-28 -86L-17 -85L-19 -101L-6 -93L2 -108L10 -93L23 -99L18 -84L29 -82L20 -68Q14 -82 0 -81Q-14 -82 -20 -68Z',rear:'M-20 -82L-19 -101L-6 -93L2 -108L10 -93L23 -99L18 -82Z',tail:'M-14 -84L-30 -90L-18 -96L-24 -104L-4 -94Z',side:'M-18 -66L-27 -84L-16 -84L-18 -100L-4 -93L4 -107L11 -92L24 -94L20 -76Q8 -84 2 -76Q-4 -62 -18 -66Z'}};
const GEAR={
 band:{front:[['#ffd23f','M-20 -80Q0 -92 20 -80L19 -75Q0 -86 -19 -75Z']],rear:[['#ffd23f','M-20 -79Q0 -68 20 -79L19 -73Q0 -62 -19 -73Z']],side:[['#ffd23f','M-18 -80Q0 -93 19 -80L18 -75Q0 -87 -17 -74Z']]},
 cap:{front:[['#e8503a','M-21 -79Q-20 -99 0 -99Q20 -99 21 -79Q0 -88 -21 -79ZM-4 -85Q14 -88 30 -78Q14 -76 -4 -80Z']],rear:[['#e8503a','M-21 -72Q-23 -99 0 -99Q23 -99 21 -72Q0 -80 -21 -72Z']],side:[['#e8503a','M-19 -79Q-18 -99 1 -99Q19 -98 20 -81L34 -76Q18 -73 8 -80Q-6 -86 -19 -79Z']]},
 goggles:{front:[['#4b4a63','M-21 -82Q0 -90 21 -82L20 -78Q0 -85 -20 -78Z'],['#8fd3d6',O(-8,-83,6,5)+O(8,-83,6,5)]],rear:[['#4b4a63','M-20 -79Q0 -70 20 -79L19 -73Q0 -64 -19 -73Z']],side:[['#4b4a63','M-18 -81Q0 -90 19 -83L19 -78Q0 -85 -17 -75Z'],['#8fd3d6',O(12,-83,6,5)]]},
 none:{front:[],rear:[],side:[]}};
const gear=view=>GEAR[H.gear][view];
// Wren the courier. l and r lift the left and right boot for the walk cycle.
function wren(l,r){return[
 [H.legs,`M-13 -22H-2V${-4-l}H-13ZM2 -22H13V${-4-r}H2Z`],
 [INK,`M-16 ${-6-l}h15v7h-15ZM1 ${-6-r}h13q4 1 4 7h-17Z`],
 [H.sleeve,'M-21 -46Q-36 -36 -31 -20Q-27 -17 -23 -21Q-24 -33 -15 -39ZM21 -46Q36 -36 31 -20Q27 -17 23 -21Q24 -33 15 -39Z'],
 [H.skin,O(-27,-18,5.5)+O(27,-18,5.5)],
 [H.coat,'M-21 -19Q-24 -52 0 -56Q24 -52 21 -19Q0 -10 -21 -19Z'],
 ['#fff3ea','M-4 -48H4V-17H-4Z'],
 ['#7c3f2a','M-18 -47L-11 -52L22 -26L16 -21Z'],
 [H.bag,'M10 -31Q22 -36 31 -32L34 -15Q24 -9 13 -12Z'],['#ffd23f','M18 -26h9v7h-9Z'],
 [H.scarf,'M-17 -56Q0 -46 17 -56Q21 -48 14 -45Q0 -38 -15 -45Q-20 -50 -17 -56ZM-12 -47Q-24 -40 -30 -30Q-18 -31 -7 -43Z'],
 [H.hair,HAIR[H.style].back],
 [H.skin,O(0,-71,19)],
 [H.hair,HAIR[H.style].front],
 ...gear('front'),
 ['#fff',O(-7,-68,4.6,5.6)+O(7,-68,4.6,5.6)],[INK,O(-6,-67,2.8,3.6)+O(8,-67,2.8,3.6)],['#fff',O(-5,-69,1.3)+O(9,-69,1.3)],
 ['#f08a72',O(-13,-61,3.5,2)+O(13,-61,3.5,2)],
 [0,'M-4 -59Q0 -56 4 -59']]}
// Side view, facing right. s is the stride: -1, 0 or 1.
function wrenSide(s){const f=s*9,up=s?0:0;return[
 [H.legs,`M${-6-f} -24H${3-f}L${2-f} -4H${-8-f}Z`],[INK,`M${-9-f} -6h13q4 1 4 7h-17Z`],
 [H.legs,`M${-5+f} -24H${5+f}L${5+f} -4H${-4+f}Z`],[INK,`M${-6+f} -6h13q4 1 4 7h-17Z`],
 [H.coat,'M-13 -19Q-17 -52 1 -56Q17 -52 14 -19Q0 -12 -13 -19Z'],
 [H.bag,'M-27 -38Q-18 -44 -8 -40L-7 -17Q-18 -12 -27 -20Z'],['#ffd23f','M-22 -30h9v8h-9Z'],
 ['#7c3f2a','M-9 -52L-3 -55L-11 -38L-17 -40Z'],
 [H.sleeve,`M-4 -47Q5 -48 6 -40L${9-f*.8} -23Q${5-f*.8} -18 ${1-f*.8} -22L-5 -38Z`],[H.skin,O(5-f*.8,-19,5.5)],
 [H.scarf,'M-13 -56Q0 -46 14 -56Q17 -48 11 -46Q0 -40 -11 -46ZM-10 -49Q-24 -44 -32 -34Q-20 -34 -7 -44Z'],
 [H.hair,HAIR[H.style].tail],[H.skin,O(1,-71,18)],[H.skin,O(19,-68,3.5)],
 [H.hair,HAIR[H.style].side],
 ...gear('side'),
 ['#fff',O(11,-69,3.8,5.2)],[INK,O(12,-68,2.4,3.4)],['#fff',O(13,-70,1.1)],['#f08a72',O(10,-61,3.5,2)],[0,'M12 -58Q15 -56 18 -59']]}
function wrenBack(l=0,r=0){return[
 [H.legs,`M-13 -22H-2V${-4-l}H-13ZM2 -22H13V${-4-r}H2Z`],
 [INK,`M-16 ${-6-l}h15v7h-15ZM1 ${-6-r}h15v7h-15Z`],
 [H.sleeve,'M-21 -46Q-36 -36 -31 -20Q-27 -17 -23 -21Q-24 -33 -15 -39ZM21 -46Q36 -36 31 -20Q27 -17 23 -21Q24 -33 15 -39Z'],
 [H.skin,O(-27,-18,5.5)+O(27,-18,5.5)],
 [H.coat,'M-21 -19Q-24 -52 0 -56Q24 -52 21 -19Q0 -10 -21 -19Z'],
 ['#7c3f2a','M-19 -52L-12 -55L10 -28L4 -23Z'],
 [H.bag,'M-6 -36Q10 -42 26 -36L29 -12Q10 -5 -4 -11Z'],['#ffd23f','M4 -27h12v8h-12Z'],
 [H.scarf,'M-17 -56Q0 -46 17 -56Q21 -48 14 -45Q0 -38 -15 -45Q-20 -50 -17 -56Z'],
 [H.hair,O(0,-72,20)],[H.hair,HAIR[H.style].rear],
 ...gear('rear')]}
const ART={
 hexchrono:[['#6fd8ea','M-18 -58L-62 -100L-52 -40L-20 -34ZM18 -58L62 -100L52 -40L20 -34Z'],['#8b909d',O(0,-40,24,30)],['#8b909d','M-22 -72L-26 -98L0 -86L26 -98L22 -72Q0 -54 -22 -72Z'],['#7ff5ff',O(-9,-74,6)+O(9,-74,6)],['#0d3a4a',O(0,-42,13)],['#7ff5ff',R(-1.5,-52,3,11,1)+R(-1,-43,10,3,1)]],
 hextether:[[0,'M-24 -20L-50 0M24 -20L50 0M-22 -28L-54 -16M22 -28L54 -16'],['#51457c','M-8 -34Q-46 -96 4 -104L8 -92Q-20 -84 8 -36Z'],['#8fa0ae','M2 -108L34 -112L24 -98L36 -84L4 -90Z'],['#51457c',O(0,-26,28,18)],['#22c274','M-26 -16L-50 -12L-34 2ZM26 -16L50 -12L34 2Z'],['#6affc0',O(-9,-24,5,4)+O(9,-24,5,4)]],
 hexwall:[['#8a4434',R(-48,-104,96,102)],['#ff7a1a',O(0,-46,40,46)],['#7d3020',O(0,-46,32,36)],['#7d3020','M-28 -66L-34 -90L-14 -78ZM28 -66L34 -90L14 -78Z'],['#b0483a',O(0,-34,14,10)],['#ffd23f',O(-13,-54,5)+O(13,-54,5)],['#ead8b0','M-18 -24L-26 -46L-12 -28ZM18 -24L26 -46L12 -28Z']],
 hexecho:[['#1fc9bf','M20 -24Q58 -30 50 -74Q34 -62 14 -36Z'],['#e0408c','M-18 0L-22 -44H22L18 0H8L4 -18H-4L-8 0Z'],['#e0408c','M-24 -62L-30 -100L-10 -82H10L30 -100L24 -62L0 -40Z'],['#d9f2f4','M-18 -58L0 -40L18 -58L6 -52H-6Z'],['#a8fff8','M-18 -70L-5 -64L-16 -61ZM18 -70L5 -64L16 -61Z']],
 hexburst:[[0,'M-24 -56Q-34 -30 -24 0M-10 -56Q-2 -30 -10 4M10 -56Q2 -30 10 4M24 -56Q34 -30 24 0'],['#9db4dd','M-40 -54Q-40 -106 0 -106Q40 -106 40 -54Q20 -44 0 -54Q-20 -44 -40 -54Z'],['#ffd23f','M-4 -92H12L4 -74H14L-8 -46L-2 -66H-12Z']],
 kiosk:[['#fff3ea','M-34 0V-56H34V0Z'],['#17697a','M-26 -20V-48H26V-20Z'],['#ffd23f','M-20 -44H-6V-26H-20Z'],['#f7bfb2','M-2 -44H8V-26H-2Z'],['#e8503a','M12 -44H22V-26H12Z'],['#b52f55','M-42 -54L-34 -78H34L42 -54Q31 -44 21 -54Q10 -44 0 -54Q-10 -44 -21 -54Q-31 -44 -42 -54Z']],
 depot:[['#b52f55','M-60 0V-62Q0 -104 60 -62V0Z'],[INK,'M-36 0V-50Q0 -70 36 -50V0Z'],['#ffd23f','M-28 -70H28V-58H-28Z']],
 // plain ability art
 dart:[['#fff','M-40 -30L42 -84L10 -14L-6 -36Z'],['#8fd3d6','M42 -84L-6 -36L-10 -8L4 -24Z']],
 bollard:[['#4b4a63','M-20 -6V-76Q-20 -92 0 -92Q20 -92 20 -76V-6Z'],['#ffd23f','M-20 -66H20V-50H-20Z'],['#33121f','M-30 -10H30V0H-30Z']],
 sweep:[['#ffb52e','M-44 -20Q0 -84 44 -20Q0 -52 -44 -20Z'],['#e8503a','M-30 -4Q0 -44 30 -4Q0 -24 -30 -4Z']],
 lamp:[['#ffd23f','M-14 -66L-40 0H40L14 -66Z'],['#17697a','M-22 -64Q-20 -92 0 -92Q20 -92 22 -64Z']],
 puddle:[['#2391a0',O(0,-26,44,20)],['#8fd3d6',O(-10,-30,18,7)],['#2391a0','M10 -58Q22 -80 24 -90Q36 -66 28 -56Q18 -50 10 -58Z']],
 espresso:[['#fff','M-32 -54H24V-24Q20 -6 -4 -6Q-28 -6 -32 -24Z'],[0,'M24 -46Q44 -46 38 -30Q34 -22 22 -24M-14 -64Q-22 -74 -12 -86M6 -64Q-2 -74 8 -86'],['#7c3f2a',O(-4,-54,28,7)]],
 roadworks:[['#ffb52e','M0 -94L46 -10H-46Z'],[INK,'M-5 -66H5L3 -36H-3Z'],[INK,O(0,-24,5)]],
 gust:[[0,'M-42 -64H14Q34 -64 30 -80Q22 -92 12 -80M-42 -44H36M-30 -24H18Q38 -24 32 -6Q22 4 14 -8']],
 overclock:[['#e8503a','M8 -100L-32 -44H-4L-16 -2L34 -62H6L22 -100Z'],['#ffd23f','M6 -84L-14 -52H6L0 -28L20 -54H0L10 -84Z']],
 reroute:[['#17697a','M-42 -78H-6V-22H-42Z'],['#ffd23f','M6 -78H42V-22H6Z'],['#8fd3d6','M-20 -100L8 -88L-20 -74ZM20 0L-8 -12L20 -26Z']]
};
// (Re)draws the hero in the chosen colours and styles.
export function setHero(look){
 const pick={...HERO,...settle(look)};
 H={model:pick.model,skin:pick.skin,hair:pick.hair,style:pick.style,gear:pick.gear,coat:pick.coat,sleeve:darker(pick.coat),legs:'#17697a',scarf:pick.coat=='#e8503a'?'#2391a0':'#e8503a',bag:'#b52f55'};
 Object.assign(ART,{wren:wren(0,0),wren1:wren(7,0),wren2:wren(0,7),wrenb:wrenBack(),wrenb1:wrenBack(7,0),wrenb2:wrenBack(0,7),wrens:wrenSide(0),wrens1:wrenSide(1),wrens2:wrenSide(-1)});
 for(const id in BAKED)if(id.startsWith('wren'))delete BAKED[id];
 delete IC.wren;
}
// The robot is registered as a sprite the first time each combination is needed.
const BOTS={};
export function botKey(parts,broken=[],frame=''){const k=`bot|${SLOTS.map(s=>parts[s]).join()}|${broken.join()}|${frame}`;if(!ART[k]){ART[k]=botShapes(parts,broken,frame);BOTS[k]=[{...parts},[...broken],frame]}return k}
// The painted robot replaces the drawn one as soon as every painting it needs is in.
onBotPainted(()=>{for(const k in IC)if(k.startsWith('bot|'))delete IC[k]});
const FLASH=new WeakMap();
const flash=(im,col='#fff')=>{let m=FLASH.get(im);if(!m)FLASH.set(im,m={});let v=m[col];if(v)return v;v=m[col]=document.createElement('canvas');v.width=im.width;v.height=im.height;const c=v.getContext('2d');c.drawImage(im,0,0);c.globalCompositeOperation='source-in';c.fillStyle=col;c.fillRect(0,0,v.width,v.height);return v};
function robot(c,bot,u,o){const[act,amount=1]=(o.pose||'').split('*'),[sx,sy,lean]=POSE.bot[act]?.all||[1,1,0],n=+amount,k=100*u/bot.unit;
 c.transform(1+(sx-1)*n,0,-lean*n,(1+(sy-1)*n)*(o.sq||1),0,0);c.drawImage(o.white?flash(bot.image):o.ghost?flash(bot.image,o.ghost):bot.image,-bot.x*k,-bot.y*k,bot.image.width*k,bot.image.height*k)}
const IC={};
const PC={},p2=d=>PC[d]||(PC[d]=new Path2D(d));
// A pose taken part of the way, or a little past it.
function blend(how,k){if(!how||k==1)return how;const near=(v,rest)=>rest+(v-rest)*k;return{all:how.all&&[near(how.all[0],1),near(how.all[1],1),near(how.all[2],0)],parts:how.parts?.map(([l,dx=0,dy=0,deg=0,x=0,y=0,g=1])=>[l,dx*k,dy*k,deg*k,x,y,near(g,1)])}}
// Drawn sprites are baked large, then scaled down smoothly.
const BW=150,BH=136,OX=75,OY=125,U=2.4,BAKED={};
const tone=(h,to,k)=>{const n=h.length<5?[...h.slice(1)].map(x=>parseInt(x+x,16)):[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));return`rgb(${n.map((v,i)=>Math.round(v+(to[i]-v)*k)).join()})`};
function bake(k,white,pose=''){const id=`${k}:${white?1:0}:${pose}`;if(BAKED[id])return BAKED[id];const[act,amount=1]=pose.split('*'),how=blend(POSE[k.split('|')[0]]?.[act],+amount);
 const v=document.createElement('canvas');v.width=BW*U;v.height=BH*U;const c=v.getContext('2d');c.scale(U,U);c.translate(OX,OY);c.lineJoin=c.lineCap='round';c.strokeStyle=INK;
 if(how?.all){const[sx,sy,lean]=how.all;c.transform(sx,0,-lean,sy,0,0)}
 const each=draw=>ART[k].forEach(([f,d,up],i)=>{c.save();if(up)c.translate(0,up);
  for(const[layers,dx=0,dy=0,deg=0,x=0,y=0,grow=1]of how?.parts||[])if(layers.includes(i)){c.translate(dx+x,dy+y);c.rotate(deg*Math.PI/180);c.scale(grow,grow);c.translate(-x,-y)}
  draw(f,p2(d));c.restore()});
 each((f,p)=>{c.lineWidth=6;c.stroke(p)});
 each((f,p)=>{if(f){if(white){c.fillStyle='#fff';c.fill(p)}else if(f==INK||f=='#fff'){c.fillStyle=f;c.fill(p)}
   else{c.save();c.clip(p);c.fillStyle=tone(f,[51,18,61],.34);c.fill(p);c.translate(-6,-6);c.fillStyle=f;c.fill(p);const sun=c.createLinearGradient(0,-105,0,0);sun.addColorStop(0,'#fff8');sun.addColorStop(.65,'#fff0');c.fillStyle=sun;c.fill(p);c.restore()}}
  c.lineWidth=f?1.8:3;c.stroke(p)});
 return BAKED[id]=v}

// Painted cut-outs take the place of the drawn Hexlings as soon as they have loaded.
const PAINT={},SILHOUETTE={},TALL={hexchrono:124,hextether:122,hexwall:120,hexecho:104,hexburst:124};
for(const k in TALL){const im=new Image();im.onload=()=>{PAINT[k]=im;delete IC[k]};im.src=`app/art/cut/${k}.webp`}
const silhouette=k=>{if(SILHOUETTE[k])return SILHOUETTE[k];const im=PAINT[k],v=document.createElement('canvas');v.width=im.width;v.height=im.height;const c=v.getContext('2d');c.drawImage(im,0,0);c.globalCompositeOperation='source-in';c.fillStyle='#fff';c.fillRect(0,0,v.width,v.height);return SILHOUETTE[k]=v};
// A painting cannot move its limbs, so the whole body squashes, stretches and leans.
const SWAY={b:[1.015,.975,0],wind:[1.09,.9,-.09],strike:[.93,1.08,.16]};
function painting(c,k,u,o){const im=PAINT[k],h=TALL[k]*u,w=h*im.width/im.height,[act,amount=1]=(o.pose||'').split('*'),[sx,sy,lean]=SWAY[act]||[1,1,0],n=+amount,q=o.sq||1;
 c.transform(1+(sx-1)*n,0,lean*n,(1+(sy-1)*n)*q,0,0);c.drawImage(o.white?silhouette(k):im,-w/2,-h+4*u,w,h)}

const HEIGHT=112;onPainted(()=>delete IC.wren);

// A scanned-in Hexling: light rings on the ground, a cyan edge and tint, and thin scan lines.
const HOLO={};
function holoArt(k){if(HOLO[k])return HOLO[k];const im=PAINT[k],pad=Math.round(im.width*.14),v=document.createElement('canvas');v.width=im.width+2*pad;v.height=im.height+2*pad;const c=v.getContext('2d');
 c.shadowColor='#38e1ff';c.shadowBlur=pad*.8;c.drawImage(im,pad,pad);c.drawImage(im,pad,pad);c.shadowBlur=0;
 c.globalCompositeOperation='source-atop';c.fillStyle='#38e1ff52';c.fillRect(0,0,v.width,v.height);c.fillStyle='#04263a55';for(let y=0;y<v.height;y+=Math.max(3,im.height/90))c.fillRect(0,y,v.width,Math.max(1,im.height/300));
 return HOLO[k]={v,pad}}
function hologram(c,k,s,t){const wave=.5+.5*Math.sin(t*3),ringed=(r,a,w)=>{c.globalAlpha=a;c.lineWidth=w;c.beginPath();c.ellipse(0,0,r,r*.34,0,0,TAU);c.stroke()};
 c.fillStyle='#38e1ff33';c.beginPath();c.ellipse(0,0,s*.46,s*.16,0,0,TAU);c.fill();c.strokeStyle='#8ff0ff';ringed(s*.46,.9,Math.max(1,s*.018));ringed(s*(.52+wave*.1),.55*(1-wave)+.15,Math.max(1,s*.012));c.globalAlpha=1;
 if(!PAINT[k]){spr(c,k,0,0,s,{flat:1});return}
 const{v,pad}=holoArt(k),im=PAINT[k],h=TALL[k]*s/100,px=h/im.height,lift=s*.05+wave*s*.03;
 c.drawImage(v,-(im.width/2+pad)*px,-h+4*s/100-pad*px-lift,v.width*px,v.height*px)}
// s: size on screen of 100 units.
function spr(c,k,x,y,s,o={}){const u=s/100,q=o.sq||1;let bot;c.save();c.translate(x,y);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 if(o.holo!==undefined&&o.holo!==false){hologram(c,k,s,+o.holo||0);c.restore();return}
 if(!o.flat){c.fillStyle='#14081c55';c.beginPath();c.ellipse(0,0,s*.36,s*.1,0,0,TAU);c.fill()}
 if(o.flip)c.scale(-1,1);
 if(/^wren[bs]?[12]?$/.test(k)&&hasPainting(H)){const[,view,stride]=k.match(/^wren([bs]?)([12]?)$/);paintedHero(c,H,view=='b'?'back':view=='s'?'side':'front',HEIGHT*u,{walk:!!stride,t:o.t,flat:o.flat})}
 else if(BOTS[k]&&(bot=paintedBot(...BOTS[k])))robot(c,bot,u,o);
 else if(PAINT[k])painting(c,k,u,o);else c.drawImage(bake(k,o.white,o.pose),-OX*u,-OY*u*q,BW*u,BH*u*q);c.restore()}
// Chip art, where there is a painting for the chip.
const CARD={};
if(typeof Image!='undefined')for(const k of['dart','bollard','puddle','espresso','lamp','sweep','roadworks','gust','hexchrono','hextether','hexwall','hexecho','hexburst']){const im=new Image();im.onload=()=>{CARD[k]=im.src};im.src=`app/art/chip/${k}.webp`}
function icon(k){if(CARD[k])return CARD[k];if(IC[k])return IC[k];const v=document.createElement('canvas');v.width=v.height=208;const c=v.getContext('2d'),big=k=='hexwall'||k=='depot';spr(c,k,104,big?190:196,PAINT[k]?165:big?160:176,{flat:1});const url=v.toDataURL();return TALL[k]&&!PAINT[k]?url:IC[k]=url}
setHero(HERO);
export {spr,icon,TALL};
