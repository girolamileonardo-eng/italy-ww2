// Mezzi del Giro libero: auto, camion, autobus, velivoli (disegni originali) e carri del gioco Italy WW2.
// Convenzione: davanti = +X, a terra y=0, sinistra = -Z.
import {immagine} from './immagini.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {pronte,montaAuto} from './auto.js';
import {FORME} from './forme-auto.js';
import {monta as montaE,misure,pezzi} from './esterni.js';
const EST={eli:'elicottero_civile',elim:'elicottero_militare',aereo:'aereo_piccolo',jet:'aereo_linea',bus:'autobus',furg:'furgone',camion:'camion',casso:'cava_giallo',truppa:'camion_truppa',tir:'tir_motrice',moto:'moto',tratt:'trattore',scuola:'pulmino',motoscafo:'motoscafo',offshore:'motoscafo_sportivo',gommone:'gommone',motoacqua:'moto_acqua',yacht:'yacht_20m',megayacht:'yacht_45m',vela:'barca_vela',catam:'catamarano',pesch:'peschereccio',traghetto:'traghetto_auto',aliscafo:'aliscafo',ambu:'ambulanza',aps:'aps',autobotte:'autobotte',autoscala:'autoscala',fuorivf:'fuoristrada_vf',eliamb:'eliambulanza'};
// stesso mezzo, vernici diverse
const VAR={camion:['camion','camion_rosso','camion_bianco'],casso:['cava_giallo','cava_bianco'],tir:['tir_motrice','tir_blu','tir_bianco']};
export const aereiFermi=()=>pezzi('aereo_linea','media');

const C=h=>new THREE.Color(h);
const NERO=0x17191b,GOMMA=0x1b1b1c,CROMO=0xc9cdd1,VETRO=0x1d2a33,FARO=0xf4f1df,STOP=0xb01218,GRIGIO=0x5b6064;

function tinta(g,hex){
  if(g.index)g=g.toNonIndexed();
  for(const k in g.attributes)if(!['position','normal'].includes(k))g.deleteAttribute(k);
  const c=C(hex),n=g.attributes.position.count,a=new Float32Array(n*3);
  for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}
  g.setAttribute('color',new THREE.BufferAttribute(a,3));return g;
}
class Pezzi{
  constructor(){this.v=[];this.p=[]}
  add(g,hex){(hex==='v'?this.v:this.p).push(tinta(g,hex==='v'?0xffffff:hex));return this}
  box(hex,l,h,w,x,y,z,rz=0,ry=0){const g=new THREE.BoxGeometry(l,h,w);g.rotateZ(rz);g.rotateY(ry);g.translate(x,y,z);return this.add(g,hex)}
  // sagoma laterale estrusa in larghezza, con bordi smussati
  sag(hex,pts,w,o={}){
    const s=new THREE.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));
    const b=o.b??.07,g=new THREE.ExtrudeGeometry(s,{depth:w-2*b,bevelEnabled:b>0,bevelSize:b*.8,bevelThickness:b,bevelSegments:2,curveSegments:10});
    g.translate(0,0,-(w-2*b)/2);
    if(o.rastr){const a=g.attributes.position;for(let i=0;i<a.count;i++){const y=a.getY(i);if(y>o.y0)a.setZ(i,a.getZ(i)*(1-o.rastr*(y-o.y0)))}g.computeVertexNormals()}
    return this.add(g,hex)}
  cil(hex,r,l,x,y,z,ax='z',seg=16,r2=r){const g=new THREE.CylinderGeometry(r,r2,l,seg);if(ax=='z')g.rotateX(Math.PI/2);if(ax=='x')g.rotateZ(-Math.PI/2);g.translate(x,y,z);return this.add(g,hex)}
  fine(){return{v:this.v.length?mergeGeometries(this.v):null,p:this.p.length?mergeGeometries(this.p):null}}
}
// contorno inferiore con passaruota tondi
function fondo(x0,x1,y,ruote,R){
  const P=[[x0,y]];
  for(const w of ruote){const a0=Math.PI-Math.asin(Math.min(.99,Math.max(-.99,(y-w.y)/R)));const a1=Math.PI-a0;
    for(let i=0;i<=9;i++){const a=a0+(a1-a0)*i/9;P.push([w.x+Math.cos(a)*R,w.y+Math.sin(a)*R])}}
  P.push([x1,y]);return P}

// ---------- automobili
function auto(o){
  const b=new Pezzi(),{L,W,H,r,pa,pp}=o,x0=-L/2,x1=L/2,yb=o.yb??.24,R=r*1.13,ru=[{x:pp,y:r},{x:pa,y:r}];
  // corpo: fondo con passaruota, muso, cofano, cintura, coda
  b.sag('v',[...fondo(x0+.05,x1-.05,yb,ru,R),[x1,yb+.18],[x1-.02,o.muso-.12],[x1-.14,o.muso],[o.pb,o.cint-.03],[o.lun0,o.cint+.02],[x0+.16,o.coda],[x0+.02,o.coda-.12],[x0,yb+.2]],W,{b:.1,rastr:.1,y0:.75});
  // abitacolo: vetri scuri con tetto e montanti in tinta
  const V=[[o.pb-.05,o.cint-.06],[o.tet1,H-.09],[o.tet0,H-.07],[o.lun0+.05,o.cint-.04]];
  b.sag(VETRO,V,W*.9,{b:.06,rastr:.26,y0:o.cint-.1});
  b.sag('v',[[o.tet1+.1,H-.1],[o.tet1-.02,H-.02],[(o.tet0+o.tet1)/2,H],[o.tet0+.02,H-.03],[o.tet0-.1,H-.11]],W*.9*(1-.26*(H-o.cint)),{b:.05});
  const zt=W*.45*(1-.24*(H-o.cint)*.5)-.01,mont=(xa,ya,xb,yb2,l)=>{for(const s of[-1,1]){const dx=xb-xa,dy=yb2-ya,g=new THREE.BoxGeometry(Math.hypot(dx,dy),l,.05);g.rotateX(s*.13);g.rotateZ(Math.atan2(dy,dx));g.translate((xa+xb)/2,(ya+yb2)/2,s*zt);b.add(g,'v')}};
  mont(o.pb-.03,o.cint-.04,o.tet1,H-.08,.07);mont(o.lun0+.08,o.cint,o.tet0,H-.08,o.suv?.2:.13);mont(o.mont,o.cint-.04,o.mont-.05,H-.08,.08);
  // paraurti, prese d'aria, fari
  b.box(NERO,.1,.14,W*.86,x1-.02,yb+.1,0);b.box(NERO,.1,.16,W*.86,x0+.02,yb+.1,0);b.box(NERO,o.pa-o.pp-2*R,.07,W*.97,(o.pa+o.pp)/2,yb+.03,0);
  b.box(NERO,.06,.17,W*.42,x1-.005,o.muso-.24,0);for(let i=0;i<3;i++)b.box(CROMO,.07,.012,W*.4,x1,o.muso-.29+i*.05,0);
  for(const s of[-1,1]){
    b.box(FARO,.16,.09,W*.2,x1-.1,o.muso-.13,s*W*.36,0,s*.22);b.box(NERO,.12,.12,W*.22,x1-.12,o.muso-.13,s*W*.355,0,s*.22);
    b.box(STOP,.12,.1,W*.26,x0+.07,o.coda-.16,s*W*.33,0,-s*.12);
    b.box('v',.13,.13,.2,o.pb-.32,o.cint+.07,s*(W/2+.07));b.box(NERO,.3,.03,.03,o.mont+.35,o.cint-.13,s*(W/2-.02));b.box(NERO,.3,.03,.03,o.mont-.6,o.cint-.13,s*(W/2-.02));
    b.box(0x2a2c2e,.012,.5,.012,o.mont,o.cint-.35,s*(W/2+.001));b.cil(CROMO,.04,.14,x0+.02,yb+.05,s*W*.3,'x',10)}
  b.box(0xf2f2ee,.02,.1,.42,x0-.01,o.coda-.36,0);b.box(0xf2f2ee,.02,.1,.42,x1+.03,yb+.12,0);
  if(o.barre)for(const s of[-1,1])b.box(NERO,1.5,.05,.05,(o.tet0+o.tet1)/2,H+.03,s*W*.33);
  if(o.sirena){b.box(0x1c4fd6,.22,.13,.5,o.tet1-.5,H+.08,-.3);b.box(0x1c4fd6,.22,.13,.5,o.tet1-.5,H+.08,.3);b.box(NERO,.26,.05,1.2,o.tet1-.5,H+.02,0);for(const s of[-1,1])b.box(0xf4f6f8,2.4,.24,.02,-.1,o.cint-.3,s*(W/2+.006))}
  if(o.taxi)b.box(0xf6f3e4,.2,.16,.55,(o.tet0+o.tet1)/2,H+.09,0);
  return{...b.fine(),ruote:ru.flatMap(w=>[-1,1].map(s=>({x:w.x,y:r,z:s*(W/2-.13),r,l:.24,st:w.x>0}))),L,W,H}}

function ruota(r,l){
  const b=new Pezzi();
  const t=new THREE.TorusGeometry(r-.07,.085,8,20);t.scale(1,1,l/.17);b.add(t,GOMMA);
  b.cil(0x2b2c2e,r*.72,l*.7,0,0,0,'z',18);b.cil(0x9fa4a8,r*.2,l*.92,0,0,0,'z',10);
  for(let i=0;i<5;i++){const g=new THREE.BoxGeometry(r*.68,r*.17,l*.86);g.translate(r*.36,0,0);g.rotateZ(i*Math.PI*.4);b.add(g,0xa8adb2)}
  return b.fine().p}

// ---------- mezzi pesanti
function cabina(b,o){ // cabina avanzata: x1 davanti
  const{x1,W,H,l=2.2,y0=.55}=o,x0=x1-l;
  b.sag('v',[[x0,y0],[x1-.05,y0],[x1,y0+.3],[x1-.04,H*.52],[x1-.28,H-.12],[x1-.6,H],[x0,H]],W,{b:.07});
  b.sag(VETRO,[[x1-.015,H*.53],[x1-.245,H-.32],[x1-.3,H-.32],[x1-.12,H*.53]],W*.9,{b:.03});
  for(const s of[-1,1]){b.box(VETRO,l*.42,H*.24,.03,x1-l*.36,H*.68,s*(W/2+.005));b.box(FARO,.08,.18,.42,x1,y0+.32,s*(W/2-.34));b.box(NERO,.12,.5,.26,x1+.1,H*.72,s*(W/2+.2));b.box(NERO,.5,.08,.35,x1-l*.5,y0+.02,s*(W/2-.12))}
  b.box(NERO,.07,H*.2,W*.62,x1+.005,H*.36,0);for(let i=0;i<4;i++)b.box(CROMO,.08,.02,W*.58,x1+.01,H*.29+i*.13,0);b.box(NERO,.18,.28,W,x1-.02,y0+.08,0)}
const assi=(xs,r,W,l=.3)=>xs.flatMap((x,i)=>[-1,1].map(s=>({x,y:r,z:s*(W/2-l/2-.03),r,l,st:i==0})));

function camion(){const b=new Pezzi(),L=8.2,W=2.45,H=2.9,r=.48;b.box(NERO,L-.5,.2,1,-.1,.72,0);cabina(b,{x1:L/2,W,H});b.box(0xe9e7e1,5.55,2.3,W,-1.25,2.05,0);for(let i=0;i<6;i++)for(const s of[-1,1])b.box(0xd3d1ca,.04,2.2,.02,-3.7+i,2.05,s*(W/2+.01));for(const s of[-1,1])b.box(STOP,.05,.14,.4,-L/2+.02,.85,s*.95);b.box(NERO,.1,.16,W,-L/2+.1,.62,0);return{...b.fine(),ruote:[...assi([2.7],r,W),...assi([-2.1],r,W,.46)],L,W,H:3.2}}
function cassone(){const b=new Pezzi(),L=7.6,W=2.45,r=.5;b.box(NERO,L-.5,.22,1,-.1,.78,0);cabina(b,{x1:L/2,W,H:2.95});const c=0x8a6a2f;b.box(c,4.9,.14,W,-1.3,1.1,0);for(const s of[-1,1])b.box(c,4.9,.95,.1,-1.3,1.6,s*(W/2-.05));b.box(c,.1,1.25,W,1.15,1.75,0);b.box(c,.1,.95,W,-3.75,1.6,0);b.box(0x9b8a6c,4.6,.5,W-.25,-1.3,1.5,0);return{...b.fine(),ruote:[...assi([2.5],r,W),...assi([-1.5,-2.65],r,W,.46)],L,W,H:2.95}}
function motrice(){const b=new Pezzi(),L=6.1,W=2.5,r=.52;b.box(NERO,L-.4,.24,1,-.1,.8,0);cabina(b,{x1:L/2,W,H:3.55,l:2.35});b.sag('v',[[.75,3.5],[2.4,3.5],[1.5,3.95],[.75,4]],W*.88,{b:.05});b.cil(0x2c2f31,.55,.16,-1.55,1.05,0,'y',18);for(const s of[-1,1]){b.cil(0xb9bec3,.32,1.1,-.1,.72,s*.92,'x',14);b.cil(CROMO,.09,2.3,.58,2.6,s*1.05,'y',10)}return{...b.fine(),ruote:[...assi([2.05],r,W),...assi([-1.25,-2.4],r,W,.5)],L,W,H:4,gancio:-1.55}}
function rimorchio(){const b=new Pezzi(),L=12.8,W=2.52,r=.5;b.box(NERO,L-1,.25,1.1,0,1.02,0);b.box(0xf0efec,L,2.72,W,0,2.52,0);for(const s of[-1,1]){b.box(0xb3131f,L-.4,.42,.02,0,1.75,s*(W/2+.012));b.box(0x2a4d8f,L-.4,.12,.02,0,1.4,s*(W/2+.012));for(let i=0;i<13;i++)b.box(0xd9d7d2,.03,2.6,.025,-6+i,2.52,s*(W/2+.004));b.box(NERO,3.4,.5,.05,.4,.72,s*1.1);b.box(STOP,.05,.16,.45,-L/2-.01,1,s*.95)}b.box(CROMO,.03,2.5,.04,-L/2-.02,2.5,0);return{...b.fine(),ruote:assi([-3.1,-4.35,-5.6],r,W,.42),L,W,H:3.9,perno:5.2}}
function bus(o={}){const b=new Pezzi(),L=o.L??11.8,W=2.5,H=3.1,r=.49,ru=[{x:-L*.24,y:r},{x:L*.3,y:r}];b.sag('v',[...fondo(-L/2,L/2-.05,.34,ru,r*1.14),[L/2,.6],[L/2-.03,1.4],[L/2-.2,H-.1],[L/2-.35,H],[-L/2+.12,H],[-L/2,H-.15]],W,{b:.08});b.sag(VETRO,[[L/2+.012,1.2],[L/2-.13,H-.42],[L/2-.3,H-.42],[L/2-.2,1.2]],W*.93,{b:.03});const n=Math.round((L-2)/1.35);for(const s of[-1,1]){for(let i=0;i<n;i++)b.box(VETRO,1.2,1.02,.03,-L/2+1.05+i*1.35,1.93,s*(W/2+.006));b.box(o.fascia??0xf2efe6,L-.3,.22,.02,0,1.18,s*(W/2+.006));b.box(FARO,.07,.17,.4,L/2,.78,s*.92);b.box(STOP,.05,.3,.16,-L/2-.02,.95,s*1.08);b.box(NERO,.1,.42,.2,L/2+.14,2.5,s*(W/2+.1))}for(const x of[L/2-1.05,.3])b.box(0x0f1417,1.15,2.2,.04,x,1.52,W/2+.012);b.box(0x14181b,.05,.3,1.7,L/2-.09,H-.24,0);b.box(0xffb52e,.055,.16,1.3,L/2-.075,H-.24,0);b.box(0xdad8d2,2.6,.24,1.6,-1.4,H+.1,0);b.box(VETRO,.04,.9,W*.8,-L/2-.02,2.1,0);return{...b.fine(),ruote:[...assi([L*.3],r,W),...assi([-L*.24],r,W,.46)],L,W,H:3.2}}
function furgone(){const b=new Pezzi(),L=5.6,W=2.02,H=2.45,r=.35,ru=[{x:-1.75,y:r},{x:1.75,y:r}];b.sag('v',[...fondo(-L/2,L/2-.05,.32,ru,r*1.14),[L/2,.62],[L/2-.08,1.02],[L/2-.75,1.25],[L/2-1.45,2.2],[L/2-1.8,H],[-L/2+.08,H],[-L/2,H-.15]],W,{b:.08});b.sag(VETRO,[[L/2-.72,1.27],[L/2-1.4,2.18],[L/2-1.5,2.18],[L/2-.9,1.27]],W*.9,{b:.04});for(const s of[-1,1]){b.sag(VETRO,[[L/2-1.02,1.3],[L/2-1.5,2.08],[L/2-2.25,2.08],[L/2-2.25,1.3]],.03,{b:0});const g=b.p[b.p.length-1];g.translate(0,0,s*(W/2+.005));b.box(FARO,.22,.2,.32,L/2-.15,.95,s*.78);b.box(STOP,.05,.4,.13,-L/2-.01,1.2,s*.92);b.box(0x9fa3a6,2.6,.02,.02,-1.1,1.35,s*(W/2+.01))}b.box(NERO,.1,.2,W*.95,L/2-.02,.45,0);b.box(NERO,.07,.16,W*.55,L/2-.03,.8,0);return{...b.fine(),ruote:assi([1.75,-1.75],r,W,.24),L,W,H}}
function trattore(){const b=new Pezzi(),W=2;b.box('v',1.9,.75,.8,.85,1.25,0);b.box(NERO,.06,.6,.7,1.82,1.25,0);b.box(FARO,.05,.16,.6,1.86,1.4,0);b.box(NERO,2.6,.3,.5,.3,.8,0);b.box(VETRO,1.2,1.15,1.3,-.75,2,0);b.box('v',1.45,.1,1.5,-.75,2.62,0);b.box(NERO,1.2,.35,1.3,-.75,1.25,0);b.cil(NERO,.05,1.1,1.1,2.1,.3,'y',8);const ru=[];for(const s of[-1,1]){b.box('v',1.3,.08,.45,-.95,1.72,s*.95);ru.push({x:1.35,y:.45,z:s*.78,r:.45,l:.3,st:true},{x:-.95,y:.85,z:s*.95,r:.85,l:.48,st:false})}return{...b.fine(),ruote:ru,L:3.9,W:2.2,H:2.7}}
function moto(){const b=new Pezzi(),r=.32;b.box('v',.62,.26,.26,.08,.82,0);b.box(NERO,.62,.12,.24,-.42,.82,0);b.box(NERO,.45,.36,.26,.02,.5,0);b.box('v',.3,.3,.24,.52,.82,0,-.5);b.box(FARO,.05,.16,.16,.68,.85,0);b.cil(NERO,.025,.72,.4,1.06,0,'z',8);for(const s of[-1,1]){const g=new THREE.CylinderGeometry(.03,.03,.72,8);g.rotateZ(.42);g.translate(.58,.62,s*.1);b.add(g,CROMO);b.box(GRIGIO,.6,.05,.04,-.42,.35,s*.1)}b.cil(CROMO,.05,.7,-.42,.42,.16,'x',10);b.box(STOP,.05,.08,.14,-.76,.84,0);return{...b.fine(),ruote:[{x:.72,y:r,z:0,r,l:.13,st:true},{x:-.68,y:r,z:0,r,l:.16,st:false}],L:2.1,W:.75,H:1.1,due:1}}

// ---------- velivoli
function elicottero(mil){const b=new Pezzi();const g=new THREE.SphereGeometry(1,22,16);g.scale(2.35,1.15,1.05);g.translate(.4,1.65,0);b.add(g,'v');const v=new THREE.SphereGeometry(1,20,14,0,6.3,0,2);v.rotateZ(-.95);v.scale(1.75,1,1.03);v.translate(1.06,1.78,0);b.add(v,VETRO);
  const t=new THREE.CylinderGeometry(.16,.52,5.2,12);t.rotateZ(Math.PI/2-.05);t.translate(-4,1.95,0);b.add(t,'v');b.box('v',.95,1.35,.1,-6.55,2.6,0,-.3);b.box('v',.6,.07,1.9,-5.6,2.1,0);b.box('v',1.7,.5,.75,-.2,2.85,0);b.cil(NERO,.1,.65,0,3.3,0,'y',10);b.box(NERO,.5,.3,.35,-1.1,2.85,.35);b.box(NERO,.5,.3,.35,-1.1,2.85,-.35);
  for(const s of[-1,1]){b.cil(GRIGIO,.055,3.7,.35,.12,s*1.12,'x',8);for(const x of[-.7,1.3]){const q=new THREE.CylinderGeometry(.045,.045,.95,8);q.rotateX(-s*.42);q.translate(x,.5,s*.93);b.add(q,GRIGIO)}b.box(NERO,.012,1.05,.02,.1,1.6,s*1.05);if(mil){b.box(GRIGIO,.5,.08,1.1,.1,1.25,s*1.35);b.cil(NERO,.2,1.5,.2,1.08,s*1.75,'x',12)}else b.box(0xc4101f,2.8,.14,.02,-3.9,1.98,s*.35)}
  const ro=new Pezzi();for(let i=0;i<4;i++){const q=new THREE.BoxGeometry(5.4,.035,.3);q.translate(2.85,0,0);q.rotateY(i*Math.PI/2);ro.add(q,0x232527)}ro.cil(NERO,.24,.22,0,0,0,'y',12);const co=new Pezzi();for(let i=0;i<2;i++)co.box(0x232527,1.75,.13,.03,0,0,0,i*Math.PI/2);
  return{...b.fine(),ruote:[],L:9,W:2.4,H:3.3,rot:{g:ro.fine().p,p:[0,3.62,0]},cod:{g:co.fine().p,p:[-6.55,2.65,.18]}}}
function aereo(){const b=new Pezzi();b.sag('v',[[-4,1.25],[-3.9,1.75],[-1.2,2.05],[-.7,2.1],[1.05,1.75],[2.6,1.6],[2.75,1.25],[2.4,.85],[0,.75],[-1.5,.9]],1.12,{b:.16});b.sag(VETRO,[[-1.35,1.95],[-.85,2.32],[.35,2.32],[1.1,1.75]],1.04,{b:.07});b.box('v',1.45,.14,10.4,.1,2.42,0);b.box(0x1f4aa0,1.46,.15,1.2,.1,2.42,4.6);b.box(0x1f4aa0,1.46,.15,1.2,.1,2.42,-4.6);b.box('v',.85,.08,3.3,-3.65,1.5,0);b.sag('v',[[-4.25,1.5],[-4.35,3],[-3.75,3],[-2.9,1.6]],.1,{b:.02});b.cil(CROMO,.14,.35,2.85,1.35,0,'x',12,.06);
  for(const s of[-1,1]){const g=new THREE.CylinderGeometry(.04,.04,2.1,8);g.rotateX(s*1.02);g.translate(.15,1.75,s*1.35);b.add(g,'v');b.box(0x1f4aa0,5.4,.12,.02,-.7,1.35,s*.565);const h=new THREE.CylinderGeometry(.04,.04,1,8);h.rotateX(-s*.75);h.translate(.2,.62,s*.72);b.add(h,GRIGIO)}b.box(GRIGIO,.06,.6,.06,2.1,.6,0);
  const e=new Pezzi();e.box(0x222426,.05,1.95,.15,0,0,0);return{...b.fine(),ruote:[{x:.2,y:.24,z:-1.05,r:.24,l:.16},{x:.2,y:.24,z:1.05,r:.24,l:.16},{x:2.1,y:.22,z:0,r:.22,l:.14,st:true}],L:7.4,W:3,H:2.6,eli:{g:e.fine().p,p:[3.02,1.35,0]}}}
function jet(){const b=new Pezzi(),L=26;const pr=[[0,-13],[.35,-12.6],[1.1,-9],[1.65,-5.5],[1.72,0],[1.72,7],[1.55,9.6],[1.05,11.6],[.4,12.8],[0,13]].map(p=>new THREE.Vector2(p[0],p[1]));const g=new THREE.LatheGeometry(pr,26);g.rotateZ(-Math.PI/2);g.translate(0,3.1,0);b.add(g,'v');const al=(x,y,l,co,cp,fr,s,h=.24)=>{const q=new THREE.BoxGeometry(1,1,1),a=q.attributes.position;for(let i=0;i<a.count;i++){const t=a.getZ(i)*s>0?1:0,c=t?cp:co;a.setXYZ(i,x+a.getX(i)*c-t*fr,y+a.getY(i)*h*(t?.5:1)+t*l*.07,s*(.8+t*l))}q.computeVertexNormals();if(s<0){const n=q.index.array;for(let i=0;i<n.length;i+=3){const k=n[i];n[i]=n[i+1];n[i+1]=k}}q.computeVertexNormals();b.add(q,'v')};
  for(const s of[-1,1]){al(1,2.4,12,4.6,1.5,4.4,s);al(-10.8,4,4.3,2.3,1,1.7,s,.16);b.cil('v',.78,3.4,2.4,1.55,s*4.4,'x',18,.62);b.cil(NERO,.66,.05,4.12,1.55,s*4.4,'x',18);b.box('v',2,.8,.2,1.6,2.1,s*4.4);for(let i=0;i<17;i++)b.box(VETRO,.3,.42,.04,7.6-i*.9,3.6,s*1.68);b.box(0x1f4aa0,22,.2,.03,-.2,2.95,s*1.72);b.box(GRIGIO,.2,1.6,.2,-.6,1.2,s*2.1)}
  b.sag(0x1f4aa0,[[-12.4,4.2],[-13.2,8.6],[-11.4,8.6],[-8.2,4.5]],.26,{b:.05});b.box(VETRO,.9,.5,2,11.1,3.75,0,-.5);b.box(GRIGIO,.16,1.8,.16,9.4,1.1,0);
  return{...b.fine(),ruote:[...[-1,1].map(s=>({x:-.6,y:.5,z:s*2.1,r:.5,l:.5})),{x:9.4,y:.38,z:0,r:.38,l:.36,st:true}],L,W:4,H:5}}
function barca(o){const b=new Pezzi(),{L,W}=o;
 b.sag('v',[[-L/2,-.55],[L/2-.4,-.55],[L/2,.15],[L/2-.9,.75],[-L/2+.2,.75]],W,{b:.12});
 b.box(0xf4f0e2,L*.62,.18,W*.86,-L*.08,.82,0);
 if(o.trag){b.box(0xf6f5f0,L*.58,2.5,W*.8,-L*.12,2.1,0);b.box(VETRO,L*.6,.95,W*.82,-L*.12,2.75,0);
  b.box('v',L*.66,.35,W*.9,-L*.12,3.55,0);b.cil(NERO,.42,3.4,-L*.34,5.2,0,'y',12);b.box(0xc23b2e,2.6,1.5,.12,-L*.42,5.6,0)}
 else{b.sag(VETRO,[[L*.08,.9],[L*.3,1.75],[L*.02,1.8],[-L*.16,.95]],W*.72,{b:.05});
  b.box(NERO,L*.34,.5,W*.62,-L*.3,1.05,0);b.box(0xe8e2d2,L*.3,.22,W*.58,-L*.3,1.4,0);
  for(const s of[-1,1])b.cil(NERO,.3,1.15,-L/2-.25,.25,s*W*.24,'y',10)}
 return{...b.fine(),ruote:[],L,W,H:o.trag?7:2.1}}
function pattino(){return null}

const COL=[0xb3131f,0xf1f1ee,0x15171a,0x9aa0a6,0x1c3a66,0x2f5d46,0x7b1e2a,0xc9c3b4,0x3d6f9e];
// nome, tipo, forma, vel. massima (km/h), accelerazione, sterzo, vita, massa, colori
export const LISTA={
  suv:{n:'Serpe Q, SUV sportivo',t:'auto',f:()=>auto({L:4.69,W:1.95,H:1.67,r:.38,pa:1.42,pp:-1.4,muso:1.02,cint:1.08,coda:1.16,pb:1.02,tet1:.25,tet0:-1.35,lun0:-1.95,mont:-.42,yb:.32,suv:1}),v:255,a:9,st:1,hp:130,m:1.9,col:[0x8c0f1a,0x15171a,0xf1f1ee,0x1c3a66,0x9aa0a6]},
  berl:{n:'Serpe G, berlina sportiva',t:'auto',f:()=>auto({L:4.64,W:1.87,H:1.44,r:.35,pa:1.44,pp:-1.4,muso:.86,cint:.94,coda:1.04,pb:1.05,tet1:.12,tet0:-.95,lun0:-1.7,mont:-.45,yb:.22}),v:300,a:12,st:1.12,hp:110,m:1.5,col:[0xb3131f,0x15171a,0x2f5d46,0xf1f1ee,0x1c3a66]},
  ammi:{n:'Stoccarda 500, ammiraglia tedesca',t:'auto',f:()=>auto({L:5.05,W:1.92,H:1.48,r:.36,pa:1.52,pp:-1.5,muso:.92,cint:.98,coda:1.05,pb:1.1,tet1:.2,tet0:-1.1,lun0:-1.88,mont:-.5,yb:.23}),v:270,a:10,st:.98,hp:125,m:1.9,col:[0x15171a,0x9aa0a6,0xe9e9e6,0x23303f]},
  sport:{n:'Freccia 12, granturismo',t:'auto',f:()=>auto({L:4.55,W:1.98,H:1.2,r:.36,pa:1.35,pp:-1.28,muso:.74,cint:.84,coda:.95,pb:.95,tet1:.1,tet0:-.6,lun0:-1.5,mont:-.5,yb:.16}),v:340,a:16,st:1.2,hp:95,m:1.4,col:[0xc4101f,0xf2b90f,0x15171a]},
  city:{n:'Pulce, utilitaria',t:'auto',f:()=>auto({L:3.55,W:1.63,H:1.49,r:.29,pa:1.13,pp:-1.15,muso:.84,cint:.95,coda:1.02,pb:.92,tet1:.35,tet0:-1.1,lun0:-1.52,mont:-.35,yb:.2}),v:165,a:5.5,st:1.15,hp:80,m:1,col:COL},
  fam:{n:'Tuscia, familiare',t:'auto',f:()=>auto({L:4.5,W:1.8,H:1.47,r:.32,pa:1.36,pp:-1.34,muso:.86,cint:.95,coda:1.05,pb:1.05,tet1:.2,tet0:-1.75,lun0:-2.05,mont:-.4,yb:.21,barre:1}),v:195,a:6.5,st:1,hp:95,m:1.4,col:COL},
  polizia:{n:'Pantera della Polizia',t:'auto',f:()=>auto({L:4.64,W:1.87,H:1.44,r:.35,pa:1.44,pp:-1.4,muso:.86,cint:.94,coda:1.04,pb:1.05,tet1:.12,tet0:-.95,lun0:-1.7,mont:-.45,yb:.22,sirena:1}),v:285,a:11.5,st:1.12,hp:130,m:1.6,col:[0x3f86c9]},
  ps_suv:{n:'SUV della Polizia',t:'auto',v:255,a:9.5,st:1.05,hp:150,m:1.9,col:[0x3f86c9]},
  cc_berl:{n:'Gazzella dei Carabinieri',t:'auto',v:285,a:11.5,st:1.12,hp:130,m:1.6,col:[0x0b1428]},
  cc_suv:{n:'SUV dei Carabinieri',t:'auto',v:255,a:9.5,st:1.05,hp:150,m:1.9,col:[0x0b1428]},
  cc_city:{n:'Utilitaria dei Carabinieri',t:'auto',v:175,a:6.5,st:1.15,hp:95,m:1,col:[0x0b1428]},
  automed:{n:'Automedica 118',t:'auto',v:240,a:9,st:1.05,hp:130,m:1.9,col:[0xf4f4f1]},
  ambu:{n:'Ambulanza 118',t:'auto',v:165,a:6,st:.9,hp:170,m:3,col:[0xffffff]},
  aps:{n:'Autopompa dei pompieri',t:'camion',v:125,a:4.4,st:.65,hp:300,m:12,col:[0xffffff]},
  autobotte:{n:'Autobotte dei pompieri',t:'camion',v:110,a:3.6,st:.6,hp:300,m:14,col:[0xffffff]},
  autoscala:{n:'Autoscala dei pompieri',t:'camion',v:110,a:3.4,st:.55,hp:300,m:13,col:[0xffffff]},
  fuorivf:{n:'Fuoristrada dei pompieri',t:'auto',v:150,a:6,st:1,hp:170,m:2.4,col:[0xffffff]},
  eliamb:{n:'Eliambulanza 118',t:'eli',v:270,a:12,st:1,hp:140,m:3,col:[0xffffff]},
  moto:{n:'Vespro 900, motocicletta',t:'moto',f:moto,v:260,a:13,st:1.45,hp:50,m:.3,col:[0xc4101f,0x15171a,0x1c3a66]},
  furg:{n:'Furgone',t:'auto',f:furgone,v:165,a:5,st:.85,hp:130,m:2.4,col:[0xf1f1ee,0x9aa0a6,0x1c3a66]},
  camion:{n:'Camion',t:'camion',f:camion,v:130,a:3.6,st:.6,hp:220,m:9,col:[0xd9d6cc,0x1f5fae,0xb3131f]},
  truppa:{n:'Camion militare',t:'camion',f:cassone,v:120,a:4.2,st:.65,hp:300,m:9,col:[0x545c3c]},
  casso:{n:'Camion con cassone',t:'camion',f:cassone,v:120,a:3.6,st:.6,hp:240,m:12,col:[0xe08a1a,0xf1f1ee]},
  tir:{n:'TIR con rimorchio',t:'camion',f:motrice,rim:rimorchio,v:140,a:3.2,st:.62,hp:280,m:20,col:[0xb3131f,0x1f4aa0,0xf1f1ee]},
  bus:{n:'Autobus di linea',t:'camion',f:()=>bus(),v:125,a:3.3,st:.55,hp:240,m:12,col:[0x1f5fae,0x2a7f86]},
  scuola:{n:'Pulmino',t:'camion',f:()=>bus({L:7.6,fascia:0x222222}),v:130,a:4,st:.72,hp:180,m:6,col:[0xf0b71e]},
  tratt:{n:'Trattore',t:'auto',f:trattore,v:60,a:3,st:1,hp:150,m:4,col:[0x2f7d3a,0xc4101f]},
  eli:{n:'Elicottero',t:'eli',f:()=>elicottero(0),v:260,a:12,st:1,hp:130,m:2,col:[0xf1f1ee,0x1c3a66]},
  elim:{n:'Elicottero armato',t:'eli',f:()=>elicottero(1),v:290,a:14,st:1,hp:220,m:4,col:[0x4b5638],razzi:1},
  aereo:{n:'Aereo da turismo',t:'aereo',f:aereo,v:310,a:9,st:1,hp:90,m:1,vs:23,col:[0xf6f5f0]},
  motoscafo:{n:"Motoscafo di Santoria",t:'barca',v:75,a:5,st:1.1,hp:90,m:1.6,col:[0xffffff]},
  offshore:{n:"Saetta, motoscafo sportivo",t:'barca',v:130,a:9,st:1.15,hp:90,m:1.8,col:[0xffffff]},
  gommone:{n:"Gommone",t:'barca',v:70,a:6,st:1.3,hp:70,m:0.8,col:[0xffffff]},
  motoacqua:{n:"Moto d'acqua",t:'barca',v:105,a:9,st:1.6,hp:50,m:0.4,col:[0xffffff]},
  yacht:{n:"Yacht Brezza, 20 metri",t:'barca',v:55,a:2.6,st:0.75,hp:220,m:18,col:[0xffffff]},
  megayacht:{n:"Yacht Imperiale, 45 metri",t:'barca',v:42,a:1.5,st:0.5,hp:420,m:60,col:[0xffffff]},
  vela:{n:"Barca a vela",t:'barca',v:28,a:1.4,st:0.8,hp:120,m:6,col:[0xffffff]},
  catam:{n:"Catamarano",t:'barca',v:32,a:1.6,st:0.75,hp:140,m:8,col:[0xffffff]},
  pesch:{n:"Peschereccio",t:'barca',v:30,a:1.5,st:0.7,hp:180,m:14,col:[0xffffff]},
  traghetto:{n:"Traghetto per la Fortezza",t:'barca',v:38,a:1.4,st:0.45,hp:420,m:80,col:[0xffffff]},
  aliscafo:{n:"Aliscafo",t:'barca',v:85,a:3,st:0.6,hp:240,m:24,col:[0xffffff]},
  jet:{n:'Jet di linea regionale',t:'aereo',f:jet,v:760,a:14,st:.6,hp:260,m:25,vs:48,col:[0xf6f5f0]},
  m13:{n:'M13/40',t:'carro',v:48,a:4,st:1,hp:420,m:14,dan:70,ric:1.9,r:4.5},m15:{n:'M15/42',t:'carro',v:52,a:4,st:1,hp:450,m:15,dan:78,ric:1.7,r:4.5},m11:{n:'M11/39',t:'carro',v:45,a:4,st:1,hp:380,m:11,dan:60,ric:2,r:4},
  p40:{n:'P26/40',t:'carro',v:55,a:3.6,st:.9,hp:640,m:26,dan:120,ric:2.5,r:6.5},sem:{n:'Semovente 75/18',t:'carro',v:48,a:4,st:1,hp:460,m:14,dan:135,ric:2.6,r:7,fisso:1},l6:{n:'L6/40',t:'carro',v:58,a:5,st:1.3,hp:300,m:7,dan:18,ric:.26,r:2},l3:{n:'L3/35',t:'carro',v:58,a:5,st:1.4,hp:220,m:3,dan:9,ric:.11,r:0,fisso:1},
  ab:{n:'Autoblinda AB 41',t:'carro',v:95,a:6,st:1.1,hp:280,m:7,dan:18,ric:.26,r:2,ruote:1},ab43:{n:'Autoblinda AB 43',t:'carro',v:90,a:6.4,st:1.1,hp:300,m:8,dan:70,ric:1.7,r:4.2,ruote:1},cc_ab43:{n:'Autoblindo AB 43 dei Carabinieri',t:'carro',v:110,a:7.5,st:1.15,hp:420,m:8,dan:90,ric:1.4,r:4.6,ruote:1},as42:{n:'Camionetta AS42 Sahariana',t:'carro',v:110,a:7,st:1.2,hp:200,m:5,dan:18,ric:.26,r:2,ruote:1}};

// vernice blu dell'Arma con un po' di sporco, e la scritta per i fianchi
const bluCC=()=>{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');let r=77;const R=()=>(r=r*16807%2147483647)/2147483647;g.fillStyle='#31498f';g.fillRect(0,0,512,512);for(let i=0;i<70;i++){g.fillStyle=`rgba(${R()<.5?'10,18,44':'50,72,124'},${.05+R()*.08})`;g.beginPath();g.ellipse(R()*512,R()*512,20+R()*70,14+R()*40,R()*3,0,7);g.fill()}for(let i=0;i<2600;i++){g.fillStyle=`rgba(${R()<.5?'0,0,0':'190,180,150'},${R()*.09})`;g.fillRect(R()*512,R()*512,1+R()*2,1+R()*2)}return new THREE.CanvasTexture(c)};
let SCR=null;const scrittaCC=()=>SCR??=(()=>{const c=document.createElement('canvas');c.width=1024;c.height=160;const g=c.getContext('2d');g.fillStyle='#f4f5f2';g.font='800 128px Arial, Helvetica, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('CARABINIERI',512,86,1000);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return new THREE.MeshLambertMaterial({map:t,transparent:true,alphaTest:.25,polygonOffset:true,polygonOffsetFactor:-2,side:THREE.DoubleSide})})();
// copie alleggerite dello stesso modello, per disegnarne centinaia: 0 da vicino, 1 da lontano
export const lodCarro=(k,l)=>{const c=CARRI?.[k];return c?.L?{...c.L[l],tp:c.tp,mat:matCarro(c.tex)}:null};
// ---------- carri: geometrie vere del gioco Italy WW2 (carri.bin)
let CARRI=null;const TEX={};
export async function caricaCarri(){if(CARRI)return CARRI;const[m,b]=await Promise.all([fetch('carri.json?v=137').then(r=>r.json()),fetch('carri.bin?v=137').then(r=>r.arrayBuffer())]);
  const geo=o=>{const v=o.v,g=new THREE.BufferGeometry(),p=new Int16Array(b,o.p,v*3),P=new Float32Array(v*3),u=new Int16Array(b,o.u,v*2),U=new Float32Array(v*2);for(let i=0;i<v*3;i++)P[i]=p[i]/2000;for(let i=0;i<v*2;i++)U[i]=u[i]/4096;const c=new Uint8Array(b,o.c,v*3),K=new Float32Array(v*3);for(let i=0;i<v*3;i++)K[i]=c[i]/200;
    g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(b,o.n,v*3),3,true));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setAttribute('color',new THREE.BufferAttribute(K,3));g.setIndex(new THREE.BufferAttribute(v>65535?new Uint32Array(b,o.x,o.i):new Uint16Array(b,o.x,o.i),1));return g};
  for(const k in m){const o=m[k];o.G={};for(const q of['scafo','torre','canna'])o.G[q]=o[q]?.c?geo(o[q].c):null;o.R=o.ruote.map(w=>({g:geo(w.g.c),pos:w.pos,r:w.r}));if(o.lod)o.L=o.lod.map(l=>({corpo:geo(l.corpo),torre:geo(l.torre)}))}/* l'autoblindo dei Carabinieri è la stessa AB43, dipinta di blu */m.cc_ab43={...m.ab43,tex:'cc'};CARRI=m;for(const k in m)matCarro(m[k].tex);return m}
const matCarro=t=>TEX[t]??=(()=>{const x=t=='cc'?bluCC():immagine('mim-'+t+'.jpg',{it1:'#7d7350',it3:'#756a45',it43:'#79724e',itg:'#4f5540'}[t]||'#6f6a4c');x.wrapS=x.wrapT=THREE.RepeatWrapping;x.colorSpace=THREE.SRGBColorSpace;x.flipY=true;const m=new THREE.MeshLambertMaterial({map:x,vertexColors:true});
  // le parti senza mimetica hanno uv oltre 7: colore pieno
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','if(vMapUv.x<7.){vec4 tm=texture2D(map,vMapUv);diffuseColor*=tm;}')};return m})();

const CACHE={},matV={},matP=new THREE.MeshLambertMaterial({vertexColors:true}),bruciato=new THREE.MeshLambertMaterial({color:0x1b1a19}),cingM=new THREE.MeshLambertMaterial({color:0x4a4640}),RU={};
const vern=c=>matV[c]??=new THREE.MeshPhongMaterial({color:c,specular:0x555555,shininess:70});
const forma=k=>CACHE[k]??=LISTA[k].f(),formaR=k=>CACHE[k+'r']??=LISTA[k].rim();
function monta(g,f,col){const mk=(q,m)=>{if(!q)return;const o=new THREE.Mesh(q,m);o.castShadow=true;g.add(o);return o};mk(f.v,vern(col));mk(f.p,matP);return f.ruote.map(w=>{const key=w.r+'|'+w.l,o=new THREE.Mesh(RU[key]??=ruota(w.r,w.l),matP),p=new THREE.Group();p.position.set(w.x,w.y,w.z);p.add(o);g.add(p);return{p,o,r:w.r,st:w.st}})}
// barra blu sul tetto: due lampade che si alternano quando la sirena è accesa
const LMS=new THREE.MeshLambertMaterial({color:0x1746b8,emissive:0x0b2f9a,emissiveIntensity:.25}),LMA=new THREE.MeshBasicMaterial({color:0x5b9bff}),LAL=()=>LAL.m??=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(120,170,255,.9)');r.addColorStop(.25,'rgba(60,120,255,.4)');r.addColorStop(1,'rgba(20,60,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthWrite:false,blending:THREE.AdditiveBlending})})();
function lampeggianti(m,g,k){const y=m.H,x=k.includes('city')?-.05:-.22,b=new Pezzi();b.box(NERO,.24,.05,1.12,x,y+.0,0);b.box(0xe9ecec,.16,.09,.2,x,y+.05,0);const o=new THREE.Mesh(b.fine().p,matP);g.add(o);const G=new THREE.BoxGeometry(.2,.11,.36),H=0;
  m.lam=[-1,1].map(s=>{const l=new THREE.Mesh(G,LMS),a=new THREE.Sprite(LAL());a.scale.set(1.7,1.3,1);l.position.set(x,y+.1,s*.33);a.visible=false;l.add(a);g.add(l);return{l,a}});m.lampeggia=(on,t)=>m.lam.forEach((e,i)=>{const f=on&&((t*2.6+i*.5)%1)<.5&&((t*21)%1)<.72;e.l.material=f?LMA:LMS;e.a.visible=!!f})}
// scritte sui fianchi e sulla torretta, striscia rossa e lampeggianti blu
const allestisciCC=(m,g)=>{const M=scrittaCC();for(const s of[-1,1]){const o=new THREE.Mesh(new THREE.PlaneGeometry(1.3,.24),M);o.position.set(...SCC.p);o.position.z*=s;o.rotation.set(-SCC.i*s,s>0?0:Math.PI,0,'YXZ');if(s<0)o.rotation.set(-SCC.i,Math.PI,0,'YXZ');else o.rotation.set(-SCC.i,0,0);g.add(o)}
  const y=SCC.l,b=new Pezzi();b.box(0xe9ecec,.12,.08,.62,0,0,0);const q=new THREE.Mesh(b.fine().p,matP);q.position.set(-.35,y,0);m.torre.add(q);const G=new THREE.BoxGeometry(.17,.12,.24);m.lam=[-1,1].map(s=>{const l=new THREE.Mesh(G,LMS),a=new THREE.Sprite(LAL());a.scale.set(1.7,1.3,1);l.position.set(-.35,y+.09,s*.19);a.visible=false;l.add(a);m.torre.add(l);return{l,a}});m.lampeggia=(on,t)=>m.lam.forEach((e,i)=>{const f=on&&((t*2.6+i*.5)%1)<.5&&((t*21)%1)<.72;e.l.material=f?LMA:LMS;e.a.visible=!!f})},SCC={p:[.12,1.47,.785],i:.24,l:.6};
export function crea(k,col){
  const d=LISTA[k],g=new THREE.Group(),m={k,d,g,t:d.t,nome:d.n,hp:d.hp,hp0:d.hp,v:0,yaw:0,vy:0,p:g.position,st:0,tor:0,alz:0,ric:0,terra:true,pitch:0,roll:0};g.rotation.order='YZX';
  if(d.t=='carro'){const c=CARRI[k],M=matCarro(c.tex),mk=(q,pa)=>{if(!q)return;const o=new THREE.Mesh(q,M);o.castShadow=true;o.receiveShadow=true;pa.add(o)};mk(c.G.scafo,g);m.torre=new THREE.Group();m.torre.position.set(...c.tp);m.canna=new THREE.Group();m.canna.position.set(...c.cp);g.add(m.torre);m.torre.add(m.canna);mk(c.G.torre,m.torre);mk(c.G.canna,m.canna);m.boc=c.boc;
    m.ruote=[];const T=new THREE.Matrix4();m.rin=c.R.map(w=>{const I=new THREE.InstancedMesh(w.g,M,w.pos.length);w.pos.forEach((p,i)=>I.setMatrixAt(i,T.makeTranslation(...p)));I.frustumCulled=false;g.add(I);return{I,w}});
    if(c.cing){const P=c.cing.p,n=P.length,ps=[],ix=[];for(const s of[-1,1])for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=(b[1]-a[1])/l,ny=-(b[0]-a[0])/l,q=ps.length/3,e=i%2?.05:.025;for(const[o,z]of[[-.03,-1],[-.03,1],[e,1],[e,-1]])ps.push(P[i][0]+nx*o,P[i][1]+ny*o,s*c.cing.z+z*c.cing.w/2);const h=(i+1)%n,q2=q-i*4+h*4;for(let j=0;j<4;j++){const u=(j+1)%4;ix.push(q+j,q2+j,q+u,q+u,q2+j,q2+u)}}const B=new THREE.BufferGeometry();B.setAttribute('position',new THREE.Float32BufferAttribute(ps,3));B.setIndex(ix);B.computeVertexNormals();const o=new THREE.Mesh(B,cingM);cingM.side=THREE.DoubleSide;o.castShadow=true;g.add(o)}
    const bb=new THREE.Box3().setFromBufferAttribute(c.G.scafo.attributes.position);m.L=bb.max.x-bb.min.x;m.W=Math.max(bb.max.z-bb.min.z,c.cing?2*c.cing.z+c.cing.w:0);m.H=c.tp[1]+.6;if(k=='cc_ab43')allestisciCC(m,g)}
  else if(EST[k]){let gg=g;if(d.t=='barca'){gg=m.gal=new THREE.Group();gg.position.y=.6;g.add(gg)}const nv=VAR[k]?(col>=0&&col<VAR[k].length?col:Math.random()*VAR[k].length|0):0,n=VAR[k]?VAR[k][nv]:EST[k],R=montaE(gg,n),q=misure(n);m.col=nv;m.L=q.lunghezza;m.W=d.t=='aereo'?4:d.t=='eli'?2.6:q.larghezza;m.H=q.altezza;m.posto=q.posto;m.ruote=Object.keys(R).filter(a=>/^ruota/.test(a)).map(a=>({p:R[a].p,o:R[a].o,r:R[a].y,st:R[a].x>.5}));if(k=='moto')m.due=1;if(d.rim){const T=new THREE.Group(),Q=montaE(T,'tir_rimorchio'),z=misure('tir_rimorchio');T.rotation.order='YZX';m.rim={g:T,ruote:Object.keys(Q).filter(a=>/^ruota/.test(a)).map(a=>({p:Q[a].p,o:Q[a].o,r:Q[a].y})),perno:5.6,yaw:0,L:z.lunghezza,W:z.larghezza};m.gancio=-1.6}m.rot=R.rotore?.o;m.cod=R.rotore_coda?.o;m.eli=R.elica?.o}
  else if(FORME[k]&&pronte()){col??=d.col[Math.random()*d.col.length|0];m.col=col;const A=montaAuto(g,k,FORME[k],col);m.ruote=A.ruote;m.L=A.F.L;m.W=A.F.W;m.H=A.F.H;if(FORME[k].liv)lampeggianti(m,g,k)}
  else{const f=forma(k);col??=d.col[Math.random()*d.col.length|0];m.col=col;m.ruote=monta(g,f,col);m.L=f.L;m.W=f.W;m.H=f.H;m.due=f.due;const mo=q=>{if(!q)return;const o=new THREE.Mesh(q.g,matP);o.position.set(...q.p);o.castShadow=true;g.add(o);return o};m.rot=mo(f.rot);m.cod=mo(f.cod);m.eli=mo(f.eli);
    if(d.rim){const r=formaR(k),R=new THREE.Group();R.rotation.order='YZX';m.rim={g:R,ruote:monta(R,r,col),perno:r.perno,yaw:0,L:r.L,W:r.W};m.gancio=f.gancio}}
  return m}
const Tm=new THREE.Matrix4(),Qm=new THREE.Quaternion(),ZZ=new THREE.Vector3(0,0,1),Pm=new THREE.Vector3(),Sm=new THREE.Vector3(1,1,1);
export function giraRuote(m,ds,st){m.gr=(m.gr||0)-ds;for(const w of m.ruote){w.o.rotation.z=m.gr/w.r;if(w.st)w.p.rotation.y=st}if(m.rin)for(const{I,w}of m.rin){Qm.setFromAxisAngle(ZZ,m.gr/w.r);w.pos.forEach((p,i)=>I.setMatrixAt(i,Tm.compose(Pm.set(...p),Qm,Sm)));I.instanceMatrix.needsUpdate=true}if(m.rim)for(const w of m.rim.ruote)w.o.rotation.z=m.gr/w.r}
export function brucia(m){const f=o=>{if(o.isMesh&&!o.userData.ombra)o.material=bruciato};m.g.traverse(f);m.rim?.g.traverse(f)}
