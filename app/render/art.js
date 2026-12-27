// Sprites are drawn as shapes, [fill, path] lists with feet at 0,0 and about 100 units tall,
// then turned into pixel art once: hard edges, three tones and a one pixel outline.
import { POSE } from './poses.js';
import { botShapes, paintedBot, onBotPainted } from './bot.js';
import { SLOTS } from '../../core/parts.js';
import{hasPainting,paintedHero,onPainted,MODELS}from'./hero.js';
const TAU=Math.PI*2,INK='#33121f';
const O=(x,y,r,q=r)=>`M${x-r} ${y}a${r} ${q} 0 1 0 ${2*r} 0a${r} ${q} 0 1 0 ${-2*r} 0Z`;
const R=(x,y,w,h,r=3)=>`M${x+r} ${y}h${w-2*r}q${r} 0 ${r} ${r}v${h-2*r}q0 ${r} ${-r} ${r}h${2*r-w}q${-r} 0 ${-r} ${-r}v${2*r-h}q0 ${-r} ${r} ${-r}Z`;
const eyes=(x,y,r=7)=>[['#fff',O(-x,y,r)+O(x,y,r)],[INK,O(-x+1,y+1,r*.4)+O(x-1,y+1,r*.4)]];
// The hero's look. The player picks these when creating a character.
export const LOOKS={
 model:MODELS,
 skin:['#8d5a3b','#5f3b28','#c98a63','#e8b48a','#f6d3b0'],
 hair:['#33121f','#7c3f2a','#e8900f','#b52f55','#2391a0','#cfd8e3'],
 style:['bun','short','long','spikes'],
 coat:['#ffb52e','#e8503a','#2391a0','#6fae72','#7c5cbf','#fff3ea'],
 gear:['band','cap','goggles','none']};
export const HERO={model:'vanguard',skin:'#c98a63',hair:'#33121f',style:'bun',coat:'#ffb52e',gear:'band'};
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
 conelet:[[0,'M-28 -8L-44 1M28 -8L44 1M-17 -5L-22 3M17 -5L22 3'],['#c93a3a',O(0,-18,36,16)],['#ff8a3d','M-25 -25L-7 -88Q0 -95 7 -88L25 -25Q0 -15 -25 -25Z'],['#fff3ea','M-19 -46L-13 -65Q0 -58 13 -65L19 -46Q0 -38 -19 -46Z'],['#e8503a','M-34 -24q-20 -6 -16 -28q9 2 9 12q5 -9 13 -6q4 16 -6 22Z'],['#e8503a','M34 -24q20 -6 16 -28q-9 2 -9 12q-5 -9 -13 -6q-4 16 6 22Z'],...eyes(11,-17)],
 metermite:[[0,'M-8 -14L-32 0M8 -14L32 0M-8 -24L-36 -14M8 -24L36 -14M-10 -88Q-16 -104 -28 -104M10 -88Q16 -104 28 -104'],['#bfe4e2','M-10 -40Q-52 -62 -46 -26Q-28 -16 -10 -32Z'],['#bfe4e2','M10 -40Q52 -62 46 -26Q28 -16 10 -32Z'],['#6d7f92','M-9 -48H9L12 -10Q0 -2 -12 -10Z'],['#8fa3b5','M-27 -48V-70Q-27 -94 0 -94Q27 -94 27 -70V-48Q0 -38 -27 -48Z'],['#ffd23f','M-20 -68Q-18 -87 0 -87Q18 -87 20 -68Z'],...eyes(10,-73,6),[INK,'M-9 -58H9V-53H-9Z']],
 hydratoad:[['#b52f55','M-38 0Q-52 -18 -28 -26L-16 -2Z'],['#b52f55','M38 0Q52 -18 28 -26L16 -2Z'],['#dd3f4e','M-30 -2V-56Q-30 -76 0 -76Q30 -76 30 -56V-2Q0 6 -30 -2Z'],['#ffd23f',O(-35,-40,9,12)+O(35,-40,9,12)],['#ffd23f','M-12 -74V-86H12V-74Z'],['#dd3f4e',O(-20,-74,12)+O(20,-74,12)],...eyes(20,-75,8),['#7c1f3c','M-23 -48Q0 -36 23 -48Q18 -22 0 -22Q-18 -22 -23 -48Z'],['#f7bfb2','M-10 -26Q0 -36 10 -26Q0 -20 -10 -26Z']],
 postling:[['#fff3ea','M-16 -50Q-66 -98 -56 -46Q-54 -36 -40 -34Q-60 -14 -38 -10Q-22 -10 -14 -28Z'],['#fff3ea','M16 -50Q66 -98 56 -46Q54 -36 40 -34Q60 -14 38 -10Q22 -10 14 -28Z'],[0,'M-8 -78Q-14 -98 -26 -98M8 -78Q14 -98 26 -98'],['#2391a0','M-22 -8V-60Q-22 -82 0 -82Q22 -82 22 -60V-8Q0 0 -22 -8Z'],['#17697a','M-15 -44H15V-36H-15Z'],['#fff','M-10 -40H10V-24H-10Z'],[0,'M-10 -40L0 -31L10 -40'],...eyes(9,-58,7)],
 signalynx:[[0,'M24 -14Q54 -14 44 -44'],['#4b4a63','M-26 0Q-34 -30 -20 -56H20Q34 -30 26 0Z'],['#4b4a63','M-28 -60L-36 -100L-14 -86H14L36 -100L28 -60Q0 -42 -28 -60Z'],['#ffd23f',O(-12,-70,7)+O(12,-70,7)],[INK,'M-14 -76h4v12h-4ZM10 -76h4v12h-4Z'],['#f7bfb2','M-4 -60H4L0 -55Z'],['#ff5a4a',O(0,-41,7)],['#ffb52e',O(0,-25,7)],['#8fd3d6',O(0,-9,7)]],
 tramipede:[[0,'M-46 -10L-62 2M46 -10L62 2M-34 -6L-46 6M34 -6L46 6M-18 -4L-22 7M18 -4L22 7M-14 -100L-34 -118M14 -100L34 -118M-40 -118H-24M24 -118H40'],['#fff3ea','M-48 -8V-78Q-48 -102 0 -102Q48 -102 48 -78V-8Q0 4 -48 -8Z'],['#b52f55','M-48 -36Q0 -26 48 -36V-8Q0 4 -48 -8Z'],['#8fd3d6','M-39 -46V-74Q-39 -86 -4 -87V-42Z'],['#8fd3d6','M39 -46V-74Q39 -86 4 -87V-42Z'],[INK,O(-19,-62,8)+O(19,-62,8)],['#fff',O(-16,-65,3)+O(22,-65,3)],['#ffd23f',O(-35,-22,7)+O(35,-22,7)],[INK,'M-18 -22Q0 -12 18 -22L12 -12L6 -17L0 -11L-6 -17L-12 -12Z']],
 kiosk:[['#fff3ea','M-34 0V-56H34V0Z'],['#17697a','M-26 -20V-48H26V-20Z'],['#ffd23f','M-20 -44H-6V-26H-20Z'],['#f7bfb2','M-2 -44H8V-26H-2Z'],['#e8503a','M12 -44H22V-26H12Z'],['#b52f55','M-42 -54L-34 -78H34L42 -54Q31 -44 21 -54Q10 -44 0 -54Q-10 -44 -21 -54Q-31 -44 -42 -54Z']],
 depot:[['#b52f55','M-60 0V-62Q0 -104 60 -62V0Z'],[INK,'M-36 0V-50Q0 -70 36 -50V0Z'],['#ffd23f','M-28 -70H28V-58H-28Z']],
 // the newer Hexlings, until their paintings load
 voltpug:[['#5b6270',O(0,-28,34,24)],['#8fa3b5',R(-26,-12,12,12)+R(14,-12,12,12)],['#8fa3b5',O(0,-62,26,22)],['#33121f','M-30 -76L-40 -58L-22 -66ZM30 -76L40 -58L22 -66Z'],...eyes(11,-64,7),[INK,O(0,-52,6,4)],[0,'M-10 -82L-18 -102M10 -82L18 -102'],['#ffd23f',O(-18,-102,5)+O(18,-102,5)],['#ffd23f','M-6 -38L6 -38L-2 -26H6L-8 -10L-2 -24H-10Z']],
 glitchsprout:[[0,'M-14 -14L-22 0M14 -14L22 0M0 -12V0M-26 -38L-42 -28M26 -38L42 -28M0 -66Q-6 -84 4 -92'],['#6fae72',O(0,-38,28,30)],['#8effa0','M0 -68Q-26 -90 -30 -68Q-12 -58 0 -68ZM0 -68Q26 -90 30 -68Q12 -58 0 -68Z'],['#f7a8d0',R(-6,-108,12,12)+R(-18,-96,12,12)+R(6,-96,12,12)+R(-6,-84,12,12)],['#ffd23f',R(-6,-96,12,12)],...eyes(10,-40,8)],
 driftshell:[['#cfeff5','M-20 -52Q-66 -92 -52 -40ZM20 -52Q66 -92 52 -40Z'],['#8fa3b5','M-40 -18Q-34 -66 0 -66Q34 -66 40 -18Z'],['#2fb3c0','M-14 -52H14L22 -38L14 -24H-14L-22 -38Z'],['#8fa3b5',R(-38,-16,18,14)+R(20,-16,18,14)],['#cfd8e3',O(0,-22,18,16)],...eyes(8,-24,5)],
 voidphantom:[['#4b2e74','M-26 -62Q-30 -20 -6 -4Q-2 -18 8 -12Q6 -26 26 -30V-62Z'],['#4b2e74','M-24 -56L-46 -30L-30 -32L-36 -16L-18 -40ZM24 -56L46 -30L30 -32L36 -16L18 -40Z'],['#33121f','M-24 -62L-28 -104L-10 -86H10L28 -104L24 -62Q0 -48 -24 -62Z'],['#f0a8ff','M-18 -76L-4 -68L-16 -66ZM18 -76L4 -68L16 -66Z'],['#b56cff',R(32,-62,7,7)+R(40,-78,5,5)+R(-44,-64,6,6)]],
 pyrocore:[['#5a3a34',R(-30,-26,22,26)+R(8,-26,22,26)],['#5a3a34','M-36 -72H36L28 -22H-28Z'],['#5a3a34',R(-52,-70,18,42)+R(34,-70,18,42)],['#ff7a2f',O(0,-48,13)],['#ffd23f',O(0,-48,6)],['#5a3a34','M-20 -72L-24 -96L-8 -88L0 -100L8 -88L24 -96L20 -72Z'],['#ffd23f','M-13 -84L-3 -80L-12 -78ZM13 -84L3 -80L12 -78Z']],
 sonarfinch:[[0,'M-10 -20L-14 0M10 -20L14 0M0 -74V-92'],['#2fb3c0','M-18 -54L-58 -88L-50 -46L-22 -34ZM18 -54L58 -88L50 -46L22 -34Z'],['#eef6f8',O(0,-38,24,24)],['#eef6f8',O(0,-66,18,16)],['#cfd8e3',O(0,-96,13,8)],['#ffd23f','M-6 -62H6L0 -52Z'],...eyes(8,-69,5),['#7ff5ff',O(0,-36,7)]],
 // plain ability art
 dart:[['#fff','M-40 -30L42 -84L10 -14L-6 -36Z'],['#8fd3d6','M42 -84L-6 -36L-10 -8L4 -24Z']],
 bollard:[['#4b4a63','M-20 -6V-76Q-20 -92 0 -92Q20 -92 20 -76V-6Z'],['#ffd23f','M-20 -66H20V-50H-20Z'],['#33121f','M-30 -10H30V0H-30Z']],
 sweep:[['#ffb52e','M-44 -20Q0 -84 44 -20Q0 -52 -44 -20Z'],['#e8503a','M-30 -4Q0 -44 30 -4Q0 -24 -30 -4Z']],
 lamp:[['#ffd23f','M-14 -66L-40 0H40L14 -66Z'],['#17697a','M-22 -64Q-20 -92 0 -92Q20 -92 22 -64Z']],
 puddle:[['#2391a0',O(0,-26,44,20)],['#8fd3d6',O(-10,-30,18,7)],['#2391a0','M10 -58Q22 -80 24 -90Q36 -66 28 -56Q18 -50 10 -58Z']],
 espresso:[['#fff','M-32 -54H24V-24Q20 -6 -4 -6Q-28 -6 -32 -24Z'],[0,'M24 -46Q44 -46 38 -30Q34 -22 22 -24M-14 -64Q-22 -74 -12 -86M6 -64Q-2 -74 8 -86'],['#7c3f2a',O(-4,-54,28,7)]],
 roadworks:[['#ffb52e','M0 -94L46 -10H-46Z'],[INK,'M-5 -66H5L3 -36H-3Z'],[INK,O(0,-24,5)]],
 gust:[[0,'M-42 -64H14Q34 -64 30 -80Q22 -92 12 -80M-42 -44H36M-30 -24H18Q38 -24 32 -6Q22 4 14 -8']]
};
// (Re)draws the hero in the chosen colours and styles.
export function setHero(look){
 const pick={};for(const k in LOOKS)pick[k]=LOOKS[k].includes(look?.[k])?look[k]:HERO[k];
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
const PAINT={},SILHOUETTE={},TALL={conelet:108,metermite:112,hydratoad:110,postling:112,signalynx:118,tramipede:128,voltpug:88,glitchsprout:100,driftshell:74,voidphantom:122,pyrocore:114,sonarfinch:112};
for(const k in TALL){const im=new Image();im.onload=()=>{PAINT[k]=im;delete IC[k]};im.src=`app/art/cut/${k}.webp`}
const silhouette=k=>{if(SILHOUETTE[k])return SILHOUETTE[k];const im=PAINT[k],v=document.createElement('canvas');v.width=im.width;v.height=im.height;const c=v.getContext('2d');c.drawImage(im,0,0);c.globalCompositeOperation='source-in';c.fillStyle='#fff';c.fillRect(0,0,v.width,v.height);return SILHOUETTE[k]=v};
// A painting cannot move its limbs, so the whole body squashes, stretches and leans.
const SWAY={b:[1.015,.975,0],wind:[1.09,.9,-.09],strike:[.93,1.08,.16]};
function painting(c,k,u,o){const im=PAINT[k],h=TALL[k]*u,w=h*im.width/im.height,[act,amount=1]=(o.pose||'').split('*'),[sx,sy,lean]=SWAY[act]||[1,1,0],n=+amount,q=o.sq||1;
 c.transform(1+(sx-1)*n,0,lean*n,(1+(sy-1)*n)*q,0,0);c.drawImage(o.white?silhouette(k):im,-w/2,-h+4*u,w,h)}

// The courier is painted too, when there is a painting for the chosen look.
// One painting cannot move its arms, so each pose leans, bobs and stretches the whole body:
// [width, height, lean, step back, lift]. The courier is only ever on the map and in the creator: it breathes and leans
// into a walk. Fighting is the Digitar's job (see bot.js).
const STANCE={wind:[1.09,.9,-.09,0,0],strike:[.93,1.08,.16,4,0],b:[1.015,.975,0,0,0]};
function courier(c,o,stride,u,q){const[act,amount=1]=(o.pose||'').split('*'),n=+amount,[sx,sy,lean,back,lift]=STANCE[act]||(stride?[1,1,.07,0,stride==1?3:0]:[1,1,0,0,0]),
 breath=o.flat||act||stride||typeof performance=='undefined'?0:Math.sin(performance.now()/420)*.014;
 c.translate(back*n*u,-lift*n*u);c.transform(1+(sx-1)*n-breath*.5,0,-lean*n,(1+(sy-1)*n+breath)*q,0,0)}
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
 if(/^wren[bs]?[12]?$/.test(k)&&hasPainting(H)){const[,view,stride]=k.match(/^wren([bs]?)([12]?)$/);courier(c,o,+stride||0,u,q);paintedHero(c,H,view=='b'?'back':view=='s'?'side':'front',+stride||0,HEIGHT*u)}
 else if(BOTS[k]&&(bot=paintedBot(...BOTS[k])))robot(c,bot,u,o);
 else if(PAINT[k])painting(c,k,u,o);else c.drawImage(bake(k,o.white,o.pose),-OX*u,-OY*u*q,BW*u,BH*u*q);c.restore()}
// Chip art, where there is a painting for the chip.
const CARD={};
if(typeof Image!='undefined')for(const k of['dart','bollard','puddle','espresso','lamp','sweep','roadworks','gust']){const im=new Image();im.onload=()=>{CARD[k]=im.src};im.src=`app/art/chip/${k}.webp`}
function icon(k){if(CARD[k])return CARD[k];if(IC[k])return IC[k];const v=document.createElement('canvas');v.width=v.height=208;const c=v.getContext('2d'),big=k=='tramipede'||k=='depot';spr(c,k,104,big?190:196,PAINT[k]?165:big?160:176,{flat:1});const url=v.toDataURL();return TALL[k]&&!PAINT[k]?url:IC[k]=url}
setHero(HERO);
export {spr,icon,TALL};
