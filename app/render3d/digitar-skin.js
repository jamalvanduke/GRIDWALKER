// The Digitar's surface: one PBR material that reads cloth, painted plate, soft armour and visor from the vertices,
// with painted detail maps, worn edges, a rim light and a "broken part" look.
import * as THREE from '../vendor/three/three.module.min.js';

const SIZE = 256, LAYERS = 4;
let maps = null;
/** Four tiling layers (cloth, plate, soft armour, visor): normal in RG, roughness in B, shade in A. */
function detail() {
  if (maps) return maps;
  const data = new Uint8Array(SIZE * SIZE * 4 * LAYERS), cv = document.createElement('canvas'); cv.width = cv.height = SIZE;
  const c = cv.getContext('2d', { willReadFrequently: true }); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const paint = [
    () => { // cloth: small quilted hexagons
      c.fillStyle = '#555'; c.fillRect(0, 0, SIZE, SIZE); const w = SIZE / 8;
      for (let y = -1; y < 9; y++) for (let x = -1; x < 9; x++) { const g = c.createRadialGradient(0, 0, 1, 0, 0, w * .62); g.addColorStop(0, '#dcdcdc'); g.addColorStop(.75, '#b0b0b0'); g.addColorStop(1, '#555'); c.save(); c.translate((x + (y & 1) / 2 + .5) * w, (y + .5) * w); c.fillStyle = g; c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo(Math.sin(k * Math.PI / 3) * w * .54, Math.cos(k * Math.PI / 3) * w * .6); c.fill(); c.restore(); }
    },
    () => { // plate: seams, fasteners and scratches
      c.fillStyle = '#b4b4b4'; c.fillRect(0, 0, SIZE, SIZE); c.strokeStyle = '#3c3c3c'; c.lineWidth = 5; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(0, 60); c.lineTo(80, 60); c.lineTo(108, 88); c.lineTo(228, 88); c.lineTo(SIZE, 60); c.moveTo(180, 88); c.lineTo(180, 200); c.lineTo(150, 230); c.lineTo(150, SIZE); c.moveTo(150, 0); c.lineTo(150, 20); c.stroke();
      c.fillStyle = '#484848'; for (const [x, y] of [[24, 84], [204, 112], [204, 180], [126, 226]]) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }
      c.lineWidth = 1; for (let i = 0; i < 46; i++) { c.strokeStyle = rnd() < .5 ? '#8f8f8f' : '#d0d0d0'; c.beginPath(); const x = rnd() * SIZE, y = rnd() * SIZE, a = rnd() * 7, l = 6 + rnd() * 26; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
    },
    () => { // soft armour: ribs
      for (let y = 0; y < SIZE; y++) { const k = (y % 32) / 32, v = Math.round(k < .14 ? 50 : 150 + 70 * Math.sin((k - .14) / .86 * Math.PI)); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(0, y, SIZE, 1); }
    },
    () => { c.fillStyle = '#c8c8c8'; c.fillRect(0, 0, SIZE, SIZE); }
  ];
  const strength = [2.2, 2.6, 2.4, 0], byte = v => Math.max(0, Math.min(255, v));
  paint.forEach((draw, L) => {
    draw(); const px = c.getImageData(0, 0, SIZE, SIZE).data, H = (x, y) => px[(((y + SIZE) % SIZE) * SIZE + (x + SIZE) % SIZE) * 4] / 255;
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const i = ((L * SIZE + y) * SIZE + x) * 4, h = H(x, y), k = strength[L], grit = Math.sin(x * .049) * Math.sin(y * .0736 + 1.3) * .5 + .5;
      data[i] = byte(128 + (H(x - 1, y) - H(x + 1, y)) * k * 127); data[i + 1] = byte(128 + (H(x, y - 1) - H(x, y + 1)) * k * 127); data[i + 2] = byte(105 + grit * 60 + (rnd() - .5) * 22 + (1 - h) * 40); data[i + 3] = byte(120 + Math.min(1, h * 1.35) * 135);
    }
  });
  maps = new THREE.DataArrayTexture(data, SIZE, SIZE, LAYERS); maps.wrapS = maps.wrapT = THREE.RepeatWrapping; maps.magFilter = THREE.LinearFilter; maps.minFilter = THREE.LinearMipmapLinearFilter; maps.generateMipmaps = true; maps.anisotropy = 4; maps.needsUpdate = true;
  return maps;
}

const NOISE = `
float dh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float dn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

export function armourMaterial(rival) {
  const u = {
    uMap: { value: detail() }, uBroken: { value: new THREE.Vector4() }, uTime: { value: 0 }, uHit: { value: 0 }, uPower: { value: 1 }, uCharge: { value: 0 },
    uRimA: { value: new THREE.Color(rival ? '#ff5a68' : '#5cc4ff') }, uRimB: { value: new THREE.Color(rival ? '#6aa8ff' : '#ff6a8a') }, uStudio: { value: 1.15 }
  };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: .3 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMat;attribute vec3 aInfo;varying vec4 vMat;varying vec3 vInfo;varying vec2 vDuv;varying vec3 vBind;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat=aMat;vInfo=aInfo;vDuv=uv;vBind=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray;uniform sampler2DArray uMap;uniform vec4 uBroken;uniform float uTime,uHit,uPower,uCharge,uStudio;uniform vec3 uRimA,uRimB;
varying vec4 vMat;varying vec3 vInfo;varying vec2 vDuv;varying vec3 vBind;${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
int slot=int(vInfo.y+.5);float broke=slot==0?0.:uBroken[slot-1];
float lay=floor(vMat.w+.5);vec4 tx=texture(uMap,vec3(vDuv*(lay<.5?9.:lay<1.5?4.:7.),min(lay,3.)));
float shade=tx.a*vInfo.z,wear=0.,crackle=0.,burn=0.;
if(lay>4.5){float cell=dh(vec3(floor(vDuv*vec2(62.,62.)),3.)),gone=smoothstep(.38,1.,vInfo.x);if(cell<gone*1.15)discard;burn=smoothstep(.35,.0,cell-gone)*smoothstep(.2,.6,vInfo.x)+step(.9,cell)*.5;shade=.75+.25*cell;}
if(lay>.5&&lay<1.5){float fw=fwidth(vInfo.x)+.0008;
 shade*=1.-.55*(1.-smoothstep(0.,.0022+fw,abs(vInfo.x-.0125)));
 wear=1.-smoothstep(.0015,.0052+fw,vInfo.x);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.35+.06,wear*.7);}
if(broke>.5){float n=dn(vBind*26.),n2=dn(vBind*vec3(60.,48.,60.)+7.);
 if(lay>.5&&lay<1.5&&n<.36)discard;
 crackle=(1.-smoothstep(.02,.07,abs(n2-.5)))*(1.-smoothstep(.4,.62,n));
 float g=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(vec3(g)*.42,diffuseColor.rgb*.3,.3);shade*=.5+.5*n2;}
diffuseColor.rgb*=shade;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vMat.y*(.55+tx.b*.9)-wear*.12+broke*.25,.06,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMat.x*(1.-broke*.4);')
      .replace('#include <normal_fragment_maps>', `
if(lay<2.5){vec2 nt=(tx.rg*2.-1.)*.55;vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(vDuv),s1=dFdy(vDuv);
vec3 a1=cross(q1,normal),a0=cross(normal,q0),T=a1*s0.x+a0*s1.x,Bt=a1*s0.y+a0*s1.y;float dt2=max(dot(T,T),dot(Bt,Bt));float sc=dt2==0.?0.:inversesqrt(dt2);normal=normalize(normal+(T*nt.x+Bt*nt.y)*sc);}`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse*=.42;reflectedLight.indirectDiffuse*=.42;reflectedLight.directSpecular*=.35;reflectedLight.indirectSpecular*=.45;')
      .replace('#include <emissivemap_fragment>', `
{vec3 V=normalize(vViewPosition),N=normal,R=reflect(-V,N);float nv=max(dot(N,V),0.),fr=pow(1.-nv,3.);
vec3 base=diffuseColor.rgb;float gl=1.-roughnessFactor;
// painted wear: broad worn patches everywhere, and pale scuffs on the plates
if(lay<2.5){base*=.80+.44*(dn(vBind*10.)*.6+dn(vBind*27.)*.4);if(lay>.5&&lay<1.5)base=mix(base,base*1.45+.05,.5*smoothstep(.60,.72,dn(vBind*vec3(38.,13.,38.)+3.)));}
// the plates are a little uneven, lighter along the rim, darker towards the lower edge, and cut by thin seams
if(lay>.5&&lay<1.5){base*=mix(1.16,.90,smoothstep(.004,.034,vInfo.x));base=mix(base,base*vec3(.70,.74,.86),.4*smoothstep(.46,.60,dn(vBind*vec3(8.,4.5,8.)+11.)));
 float sy=abs(fract(vDuv.y/.085)-.5)*.085,sw=fwidth(vDuv.y);base*=1.-.5*(1.-smoothstep(.0012,.0012+sw*1.3,sy))*smoothstep(.012,.02,vInfo.x);}
// a small studio that travels with the fighter, painted in five flat values, cold in the shadow and warm in the light
float nl=dot(N,normalize(vec3(.30,.66,.58))),sky=N.y*.5+.5;
float band=.13+.16*smoothstep(-.34,-.22,nl)+.22*smoothstep(.0,.12,nl)+.26*smoothstep(.36,.48,nl)+.32*smoothstep(.66,.78,nl)+.08*nl;
vec3 lit=base*(band*mix(vec3(.80,.98,1.42),vec3(1.16,1.12,1.06),smoothstep(.2,.95,band))+sky*vec3(.035,.06,.11));
lit*=.74+.36*smoothstep(.1,1.75,vBind.y);
float bx=smoothstep(.86,.95,dot(R,normalize(vec3(.45,.72,.52)))),by=smoothstep(.62,.86,dot(R,normalize(vec3(-.55,.45,.15))));
vec3 f0=mix(vec3(.04),base+.08,metalnessFactor);
lit+=(bx*vec3(1.,1.04,1.1)*.55+by*uRimA*.22)*f0*gl*(1.3+fr);
float edge=smoothstep(.42,.80,1.-nv)*vInfo.z;
lit+=uRimA*edge*smoothstep(.0,.6,-N.x*.85+N.y*.45)*.55;
lit+=uRimB*edge*smoothstep(.3,.9,N.x*.9+N.y*.1)*.14;
totalEmissiveRadiance+=lit*uStudio;
float live=uPower*(1.-broke*(.75+.25*step(.45,dn(vec3(uTime*9.,float(slot),0.)))));
if(lay>4.5)totalEmissiveRadiance+=vec3(1.,.42,.1)*burn*1.1;
else if(lay>2.5){float sw=smoothstep(0.,.02,vInfo.x);float band=.62+.38*smoothstep(-.03,.02,-vDuv.y+vDuv.x*.25);float glint=(1.-smoothstep(0.,.006,abs(vDuv.x+vDuv.y*.7-.045)))*.55;
 totalEmissiveRadiance+=vColor.rgb*vMat.z*live*band*(.45+.55*sw)+vec3(.7,.95,1.)*glint*live*.8;}
else totalEmissiveRadiance+=vColor.rgb*vMat.z*live*(1.+uCharge*(slot==2?1.9:.8));
totalEmissiveRadiance+=vec3(1.,.36,.08)*crackle*(.7+.3*sin(uTime*7.+vBind.y*20.))*.9;
totalEmissiveRadiance+=vec3(1.,.5,.42)*uHit*(.10+edge*1.3);}`);
  };
  m.customProgramCacheKey = () => 'digitar';
  return { material: m, u };
}

/** Everything a frame is lit with: crystal, holograms, energy blades, sparks and hex panels, told apart by aMat.x. */
export function lightMaterial() {
  const u = { uTime: { value: 0 }, uPower: { value: 1 }, uFlare: { value: 0 }, uBroken: { value: new THREE.Vector4() } };
  const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, vertexColors: true, fog: false });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMat;attribute vec3 aInfo;varying vec3 vN,vP,vI,vB;varying vec4 vMat;varying vec2 vDuv;').replace('#include <project_vertex>', '#include <project_vertex>\nvN=transformedNormal;vP=-mvPosition.xyz;vMat=aMat;vI=aInfo;vDuv=uv;vB=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime,uPower,uFlare;uniform vec4 uBroken;varying vec3 vN,vP,vI,vB;varying vec4 vMat;varying vec2 vDuv;${NOISE}`)
      .replace('#include <color_fragment>', `
float kind=floor(vMat.x+.5),nv=abs(dot(normalize(vN),normalize(vP))),e=1.-nv,rim=1.-smoothstep(.0,.010,vI.x);vec3 col=vColor.rgb;float a=.5,g=1.;
if(kind<.5){float facet=.45+.55*fract(sin(floor(dot(normalize(vN),vec3(3.1,5.3,2.7))*2.))*43.7);g=.22+.6*e*e+rim*.75+facet*.45;a=.78;col=mix(col,vec3(.8,.97,1.),rim*.35+pow(e,4.)*.3);}
else if(kind<1.5){vec2 c=vDuv*34.;vec2 f=abs(fract(c)-.5);float line=step(.44,max(f.x,f.y))*step(.45,dh(vec3(floor(c),1.)));float sweep=smoothstep(.75,1.,sin(vDuv.y*16.-uTime*3.5));g=.30+rim*1.25+line*.55+sweep*.3+uFlare*.22;a=.25;g*=.72;col=mix(col,vec3(.75,.95,1.),line*.25);}
else if(kind<2.5){g=.9+rim*1.1+.18*sin(uTime*22.+vDuv.y*40.)+uFlare*.6;a=.85;col=mix(vec3(1.,.82,.45),col,smoothstep(.0,.014,vI.x))*1.15;}
else if(kind<3.5){float k=step(.42,dh(vec3(floor(uTime*13.),floor(vB.x*9.),floor(vB.z*7.+vB.y*3.))));g=k*(1.3+rim)+.12+uFlare*.4;a=.0;col=mix(col,vec3(1.),.15);}
else if(kind>4.5){g=.10+1.1*pow(e,2.2);a=.05+.22*e*e;}
else{rim=1.-smoothstep(.004,.014,vI.x);g=.14+rim*1.6+.18*sin(uTime*2.2-vB.y*9.)+uFlare*.7;a=.12;}
int sl=int(vI.y+.5);float live=uPower*(1.-.86*(sl==1?uBroken.x:sl==2?uBroken.y:sl==3?uBroken.z:sl==4?uBroken.w:0.));g*=vMat.z*live;diffuseColor=vec4(col*g,a*live);`)
      .replace('#include <premultiplied_alpha_fragment>', '');
  };
  m.customProgramCacheKey = () => 'digitar-light';
  return { material: m, u };
}

/** Blue echo of the body, brightest at its outline. */
export function ghostMaterial(colour) {
  const u = { uGhost: { value: 0 }, uCol: { value: new THREE.Color(colour) } };
  const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vN,vP;').replace('#include <project_vertex>', '#include <project_vertex>\nvN=transformedNormal;vP=-mvPosition.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGhost;uniform vec3 uCol;varying vec3 vN,vP;')
      .replace('#include <color_fragment>', 'float e=1.-abs(dot(normalize(vN),normalize(vP)));diffuseColor.rgb=uCol*(.10+1.1*e*e);diffuseColor.a=uGhost;');
  };
  m.customProgramCacheKey = () => 'digitar-ghost';
  return { material: m, u };
}
