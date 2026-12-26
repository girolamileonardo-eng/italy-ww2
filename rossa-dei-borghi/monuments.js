// Monumenti modellati a mano: Acquedotto e Rocca (Nepi), Basilica e Santuario (Castel Sant'Elia), Forte, Duomo e Ponte Clementino (Civita)
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {X,Z,hAt,rng} from './geo.js';
const M4=()=>new THREE.Matrix4(),Q=new THREE.Quaternion(),V=(x,y,z)=>new THREE.Vector3(x,y,z),UP=V(0,1,0);
export class Builder{constructor(m){this.m=m;this.g={};this.base=M4()}
 at(x,y,z,ry=0){this.base=M4().compose(V(x,y,z),Q.clone().setFromAxisAngle(UP,ry),V(1,1,1));return this}
 add(mat,g,x=0,y=0,z=0,ry=0){if(g.index)g=g.toNonIndexed();for(const k in g.attributes)if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);g.applyMatrix4(M4().compose(V(x,y,z),Q.clone().setFromAxisAngle(UP,ry),V(1,1,1)));g.applyMatrix4(this.base);(this.g[mat]??=[]).push(g);return this}
 box(mat,w,h,d,x=0,y=0,z=0,ry=0){return this.add(mat,boxG(w,h,d),x,y+h/2,z,ry)}
 cyl(mat,r1,r0,h,x=0,y=0,z=0,seg=20,ry=0){const g=new THREE.CylinderGeometry(r1,r0,h,seg,1);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*6.28*r0,u.getY(i)*h);return this.add(mat,g,x,y+h/2,z,ry)}
 cone(mat,r,h,x,y,z,seg=16){const g=new THREE.ConeGeometry(r,h,seg);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*6.28*r,u.getY(i)*h*1.3);return this.add(mat,g,x,y+h/2,z)}
 gable(mat,wall,w,h,d,x,y,z,ry=0,ov=.6){this.add(mat,roofG(w,h,d,ov),x,y,z,ry);const s=new THREE.Shape([new THREE.Vector2(-w/2,0),new THREE.Vector2(w/2,0),new THREE.Vector2(0,h)]);const g=new THREE.ExtrudeGeometry(s,{depth:d-.02,bevelEnabled:false});g.translate(0,0,-d/2+.01);return this.add(wall,g,x,y,z,ry)}
 ext(mat,shape,depth,x=0,y=0,z=0,ry=0){const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:14});g.translate(0,0,-depth/2);return this.add(mat,g,x,y,z,ry)}
 build(){const G=new THREE.Group();for(const k in this.g){const m=new THREE.Mesh(mergeGeometries(this.g[k]),this.m[k]);m.castShadow=m.receiveShadow=true;G.add(m)}return G}}
export function boxG(w,h,d){const g=new THREE.BoxGeometry(w,h,d),u=g.attributes.uv,D=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let i=0;i<24;i++){const q=D[i>>2];u.setXY(i,u.getX(i)*q[0],u.getY(i)*q[1])}return g}
export function roofG(w,h,d,ov){const p=[],n=[],u=[],hw=w/2+ov,hd=d/2+ov,e=-h*ov/(w/2),l=Math.hypot(hw,h-e),t=.22;const quad=(a,b,c,dd,U)=>{const A=V(...a),B=V(...b),C=V(...c),N=B.clone().sub(A).cross(C.clone().sub(A)).normalize();for(const[v,k]of[[a,0],[b,1],[c,2],[a,0],[c,2],[dd,3]]){p.push(...v);n.push(N.x,N.y,N.z);u.push(...U[k])}};
 for(const s of[1,-1]){const a=[s*hw,e+t,s*hd],b=[s*hw,e+t,-s*hd],c=[0,h+t,-s*hd],f=[0,h+t,s*hd];quad(a,b,c,f,[[0,0],[2*hd,0],[2*hd,l],[0,l]]);quad([s*hw,e,s*hd],[s*hw,e,-s*hd],b,a,[[0,0],[2*hd,0],[2*hd,.2],[0,.2]]);const i=x=>[x[0],x[1]-t,x[2]];quad(i(f),i(c),i(b),i(a),[[0,0],[0,.1],[.1,.1],[.1,0]]);for(const q of[[a,f],[c,b]])quad(i(q[0]),q[0],q[1],i(q[1]),[[0,0],[0,.2],[l,.2],[l,0]])}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));return g}
// parete ad archi: L lunghezza, top altezza, n campate, pier larghezza pila, base profondità; secondo ordine opzionale
export function arcade(L,top,n,pier,base,spring,up){const s=new THREE.Shape(),b=L/n;s.moveTo(-L/2,-base);for(let i=0;i<n;i++){const x0=-L/2+i*b,a=x0+pier/2,c=x0+b-pier/2,r=(c-a)/2;s.lineTo(a,-base);s.lineTo(a,spring);s.absarc((a+c)/2,spring,r,Math.PI,0,true);s.lineTo(c,-base)}s.lineTo(L/2,-base);s.lineTo(L/2,top);s.lineTo(-L/2,top);if(up){const m=n*up.k,bb=L/m,r=(bb-up.pier)/2;for(let i=0;i<m;i++){const cx=-L/2+(i+.5)*bb,h=new THREE.Path();h.moveTo(cx-r,up.y);h.lineTo(cx+r,up.y);h.lineTo(cx+r,up.y+up.h);h.absarc(cx,up.y+up.h,r,0,Math.PI,false);h.lineTo(cx-r,up.y);s.holes.push(h)}}return s}
const disc=(b,mat,r,x,y,z)=>{const g=new THREE.CylinderGeometry(r,r,.3,28);g.rotateX(Math.PI/2);b.add(mat,g,x,y,z)};
const door=(b,mat,w,h,x,y,z)=>{const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h);s.absarc(0,h,w/2,0,Math.PI,false);s.lineTo(-w/2,0);b.ext(mat,s,.3,x,y,z)};
const merli=(b,mat,L,x,y,z,ry)=>{const n=Math.max(2,Math.round(L/2.6));for(let i=0;i<n;i+=1){const o=(i+.5)/n*L-L/2;b.box(mat,1.35,1.5,.8,x+Math.cos(ry)*o,y,z-Math.sin(ry)*o,ry)}};
const campanile=(b,w,h,x,y,z,mat='tufo')=>{b.box(mat,w,h,w,x,y,z);for(let k=0;k<3;k++){const yy=y+h*(.45+k*.18);b.box('marmo',w+.5,.4,w+.5,x,yy-1,z);for(const r of[0,1])for(const s of[-1,1])for(const o of[-w*.2,w*.2]){r?b.box('buio',.12,2.6,w*.2,x+s*(w/2+.02),yy,z+o):b.box('buio',w*.2,2.6,.12,x+o,yy,z+s*(w/2+.02))}}b.box('marmo',w+.8,.5,w+.8,x,y+h,z);const g=new THREE.ConeGeometry(w*.78,3.4,4);g.rotateY(Math.PI/4);b.add('coppi',g,x,y+h+2.2,z)};
export const LANDMARKS=[
 {id:'acquedotto',n:'Acquedotto di Nepi',p:[424,561],h:12,r:150,a:.5,el:.26,t:"Gli archi del Cinquecento su progetto di Antonio da Sangallo il Giovane: portavano l'acqua fin dentro la città."},
 {id:'rocca',n:'Rocca dei Borgia',p:[473,596],h:14,r:125,a:2.5,el:.36,t:'La fortezza di Nepi, legata a papa Alessandro VI e a sua figlia Lucrezia. Il treno le passa accanto.'},
 {id:'viadotto',n:'Viadotto della Suppentonia',p:[645,556],h:10,r:330,a:1.15,el:.2,t:'Il pezzo inventato più spettacolare della linea: quasi 800 metri di arcate sopra la forra, tra Nepi e Castel Sant\'Elia.'},
 {id:'basilica',n:"Basilica di Sant'Elia",p:[764,499],h:6,r:74,a:.95,el:.2,t:"Romanica, dell'XI secolo, appoggiata su un ripiano della valle Suppentonia sotto il paese. Dal treno: guarda in basso a destra."},
 {id:'santuario',n:'Santuario ad Rupes',p:[790,474],h:6,r:95,a:2.1,el:.16,t:"Alla grotta si scende per 144 gradini scavati nel tufo da un eremita, fra Giuseppe Rodio, in 14 anni."},
 {id:'duomo',n:'Duomo di Civita Castellana',p:[1186,-59],h:9,r:78,a:2.72,el:.36,t:'Il portico del 1210 è opera dei Cosmati, marmorari romani: colonne antiche, marmo bianco e mosaico.'},
 {id:'ponte',n:'Ponte Clementino',p:[1186,-119],h:-6,r:140,a:1.97,el:.1,t:'Voluto da papa Clemente XI nel 1709: circa 40 metri di altezza e 90 di lunghezza sopra il Rio Maggiore.'},
 {id:'forte',n:'Forte Sangallo',p:[1094,-74],h:14,r:135,a:1.9,el:.3,t:'Disegnato da Antonio da Sangallo il Vecchio, con il mastio ottagonale al centro. Oggi è il museo dell\'Agro Falisco. Il capolinea è qui davanti.'}];
for(const l of LANDMARKS){l.x=X(l.p[0]);l.z=Z(l.p[1])}
export function buildMonuments(m){const G=new THREE.Group(),r=rng(4),put=b=>{const g=b.build();G.add(g);return g};
 {// Acquedotto
  const a=[396,573],c=[454,549],xa=X(a[0]),za=Z(a[1]),xc=X(c[0]),zc=Z(c[1]),L=Math.hypot(xc-xa,zc-za),ry=-Math.atan2(zc-za,xc-xa),cx=(xa+xc)/2,cz=(za+zc)/2;let top=-1e9;for(let i=0;i<=20;i++)top=Math.max(top,hAt(xa+(xc-xa)*i/20,za+(zc-za)*i/20));
  const b=new Builder(m).at(cx,top,cz,ry);b.ext('tufo',arcade(L,20.5,34,3.6,34,8.2,{k:1,pier:5.6,y:14,h:2.2}),4);b.box('tufo',L,.8,5.2,0,12.4,0);b.box('tufo',L,.8,5,0,20.5,0);for(let i=0;i<=34;i++)b.box('tufo',2.4,11,5.6,-L/2+i*L/34,-24,0).box('tufo',2.2,24,5,-L/2+i*L/34,-13,0);put(b)}
 {// Rocca dei Borgia
  const x=X(473),z=Z(596),y=hAt(x,z)-1,b=new Builder(m).at(x,y,z,.35),q=21;
  for(const[sx,sz,h]of[[-1,-1,19],[1,-1,15],[1,1,18],[-1,1,10]]){b.cyl('tufo',6.4,7.8,h*.55,sx*q,0,sz*q,24);b.cyl('tufo',6.3,6.3,h*.45,sx*q,h*.55,sz*q,24);b.cyl('tufo',6.9,6.9,.7,sx*q,h*.55,sz*q,24);if(h>16)for(let i=0;i<12;i++){const a=i/12*6.283;b.box('tufo',1.5,1.5,1,sx*q+Math.sin(a)*6,h,sz*q+Math.cos(a)*6,a)}}
  for(let i=0;i<4;i++){const ry=i*Math.PI/2,nx=Math.sin(ry),nz=Math.cos(ry);for(let k=0;k<8;k++){const o=(k-3.5)*4.4,h=8+r()*5-(i==0&&k>2&&k<6?6:0);b.box('tufo',4.5,h,2.6,nx*q+nz*o,0,nz*q-nx*o,ry)}}
  b.box('tufo',13,24,13,-3,0,-2);for(const s of[0,1,2,3])merli(b,'tufo',13,-3+[0,6,0,-6][s],24,-2+[6,0,-6,0][s],s*Math.PI/2);for(let i=0;i<5;i++)b.box('buio',1.2,2.2,.2,-7+i*2,7+(i%3)*5,4.55);b.box('tufo',10,6,8,9,0,8);put(b)}
 {// Duomo di Nepi con campanile
  const x=X(506),z=Z(556),b=new Builder(m).at(x,hAt(x,z)-1,z,2.7);b.box('intonaco',14,13,34,0,0,0);b.gable('coppi','intonaco',14,4,34,0,13,0);b.box('marmo',16,8,5,0,0,18);b.gable('coppi','marmo',16,2.4,5,0,8,18);for(const o of[-4.6,0,4.6])door(b,'buio',2.8,3.6,o,0,20.6);disc(b,'buio',1.5,0,11.4,17.1);campanile(b,6,30,11,0,-8);put(b)}
 {// Basilica di Sant'Elia: tufo bruno, tetti in lastre di pietra, facciata a spioventi continui, portali di marmo
  const x=X(764),z=Z(499),b=new Builder(m).at(x,hAt(x,z)-.6,z,.55);b.box('pietra',9.8,10.6,30,0,0,0);b.gable('lastre','pietra',9.8,3,30,0,10.6,0);
  for(const s of[-1,1]){b.box('pietra',4.7,5.8,30,s*7.2,0,0);const g=new THREE.BoxGeometry(5.6,.3,30.8);g.rotateZ(-s*.4);b.add('lastre',g,s*7.2,7,0);for(let i=0;i<7;i++){b.box('buio',.12,1.5,.5,s*9.56,3,-12+i*4);b.box('buio',.12,1.5,.55,s*4.92,8.3,-12+i*4);b.box('marmo',.1,.25,1,s*4.96,9.9,-12+i*4)}}
  const f=new THREE.Shape([[-9.8,-1],[9.8,-1],[9.8,6.3],[5.2,9.7],[0,13.9],[-5.2,9.7],[-9.8,6.3]].map(p=>new THREE.Vector2(...p)));b.ext('pietra',f,1.2,0,0,15.2);for(let i=-4;i<=4;i++){b.box('pietra',.42,.7,.4,i*1.1,12.4-Math.abs(i)*.88,15.95)}
  for(const s of[-1,1]){const g=new THREE.BoxGeometry(12.2,.3,1.7);g.rotateZ(-s*.665);b.add('lastre',g,s*4.9,10.2,15.2)}
  b.box('pietra',22,10.4,7.4,0,0,-15.5);b.gable('lastre','pietra',7.4,2.6,22,0,10.4,-15.5,Math.PI/2);b.cyl('pietra',4,4,7.4,0,0,-19.4,24);b.cone('lastre',4.5,1.8,0,7.4,-19.4,24);for(const s of[-1,1]){b.cyl('pietra',2,2,5,s*7.6,0,-19.3,16);b.cone('lastre',2.4,1.3,s*7.6,5,-19.3,16)}
  door(b,'marmo',3.9,3.7,0,0,15.95);door(b,'buio',2.3,3.5,0,0,16.1);b.box('marmo',2.2,1.1,.3,0,6.3,15.95);for(const s of[-1,1]){door(b,'marmo',2.4,2.4,s*7,0,15.95);door(b,'buio',1.4,2.3,s*7,0,16.1);door(b,'marmo',1.5,1.9,s*1.9,8.2,15.95);door(b,'buio',.8,1.7,s*1.9,8.3,16.1)}
  b.box('selciato',40,.7,20,0,-.25,26);b.box('pietra',14,2.6,.7,17,0,15);b.box('tufo',42,2.4,1,0,-1.2,36);put(b)}
 {// Santuario ad Rupes sul ciglio
  const x=X(790),z=Z(474),b=new Builder(m).at(x,hAt(x,z)-1,z,2.4);b.box('tufo',26,16,42,0,-15,0);b.box('intonaco',13,14,30,0,0,0);b.gable('coppi','intonaco',13,3.6,30,0,14,0);b.box('marmo',13.8,.7,1,0,8.6,15);for(const o of[-6.2,-2.2,2.2,6.2])b.box('marmo',.9,14,.8,o,0,15.1);door(b,'marmo',3.6,4.2,0,0,15.1);door(b,'buio',2.6,3.9,0,0,15.3);disc(b,'marmo',1.9,0,11.3,15.1);disc(b,'buio',1.4,0,11.3,15.3);campanile(b,4.4,22,-9,0,-9,'intonaco');b.box('intonaco',9,9,24,11,0,-2);b.gable('coppi','intonaco',9,2.4,24,11,9,-2);for(let i=0;i<6;i++)for(const y of[2,5.6])b.box('buio',.12,1.7,1,15.56,y,-12+i*4);put(b)}
 {// Duomo di Civita Castellana: mattone bruno, rosone, campanile romanico a sinistra, portico cosmatesco su gradinata
  const x=X(1186),z=Z(-59),b=new Builder(m).at(x,hAt(x,z)-1,z,2.86);b.box('mattone',21,14.5,44,0,0,-6);b.gable('coppi','mattone',21,5.4,44,0,14.5,-6);for(const s of[-1,1]){b.box('mattone',8,9.5,40,s*14,0,-8);const g=new THREE.BoxGeometry(9.2,.3,40.6);g.rotateZ(-s*.32);b.add('coppi',g,s*14,11,-8)}
  for(let i=0;i<8;i++)b.box('selciato',42-i*.2,.2,12-i*.75,0,1+i*.2,23.5-i*.38);
  for(const s of[-1,1]){for(let i=0;i<6;i++){const q=s*(5.6+i*2.75);b.cyl('marmo',.3,.36,3.9,q,2.6,24.2,14);b.box('marmo',.9,.4,.9,q,6.5,24.2);b.box('marmo',.8,.3,.8,q,2.5,24.2)}b.box('marmo',16,.9,1.1,s*12.2,6.9,24.2);b.box('mosaico',15.8,.38,1.16,s*12.2,7.8,24.2);b.box('marmo',16.2,.5,1.4,s*12.2,8.2,24.2);b.box('marmo',2,8.6,1.8,s*3.7,2.4,24.2);const g=new THREE.BoxGeometry(16.6,.3,8.2);g.rotateX(.24);b.add('muschio',g,s*12.2,9.6,20.6)}
  const a=new THREE.Shape();a.moveTo(-4.8,0);a.lineTo(-2.8,0);a.lineTo(-2.8,.4);a.absarc(0,.4,2.8,Math.PI,0,true);a.lineTo(2.8,0);a.lineTo(4.8,0);a.lineTo(4.8,4.4);a.lineTo(-4.8,4.4);b.ext('marmo',a,2,0,10.6,24.2);b.box('mosaico',9.2,.5,2.1,0,14.2,24.2);b.box('marmo',10.4,.6,2.6,0,15,24.2);
  door(b,'marmo',4,4,0,2.4,16.1);door(b,'buio',2.6,3.8,0,2.4,16.3);for(const o of[-8,8])door(b,'buio',2.2,3,o,2.4,16.1);disc(b,'marmo',2,0,14.6,16.1);disc(b,'buio',1.55,0,14.6,16.3);for(let i=0;i<8;i++){const t=new THREE.BoxGeometry(.16,1.6,.2);t.translate(0,.8,0);t.rotateZ(i*Math.PI/4);b.add('marmo',t,0,14.6,16.5)}
  campanile(b,6.6,27,-15,0,11,'mattone');b.box('selciato',50,.5,22,0,.1,38);put(b)}
 {// Ponte Clementino: due ordini di arcate
  const x=X(1186),za=Z(-105),zc=Z(-133),L=za-zc,cz=(za+zc)/2,top=Math.min(hAt(x,za+6),hAt(x,zc-6))+.6,fl=hAt(x,cz);const D=top-fl,b=new Builder(m).at(x,fl,cz,Math.PI/2);
  b.ext('tufo',arcade(L,D*.46,7,7,14,D*.46-13.5),11);b.ext('tufo',arcade(L,D*.54,7,5.4,0,D*.54-12.5),9.4,0,D*.46,0);b.box('marmo',L,.7,11.8,0,D*.46-.3,0);b.box('selciato',L+24,.8,9.4,0,D-.7,0);for(const s of[-1,1]){b.box('tufo',L+16,1.5,.7,0,D,s*4.7);b.box('marmo',L+16,.25,.9,0,D+1.5,s*4.7)}for(let i=1;i<7;i++)b.box('tufo',5,D*.4,14,-L/2+i*L/7,-12,0);put(b)}
 {// Forte Sangallo: mura a scarpa brune, cordone di travertino, mastio ottagonale chiaro
  const x=X(1094),z=Z(-74),b=new Builder(m).at(x,hAt(x,z)-1,z,.12),R=44,P=[];for(let i=0;i<5;i++){const a=i/5*6.283+Math.PI/2+.63;P.push([Math.cos(a)*R,Math.sin(a)*R])}
  const prof=new THREE.Shape([[-4.6,-7],[7.4,-7],[4.2,9.6],[4,15],[-4.6,15]].map(p=>new THREE.Vector2(...p)));
  for(let i=0;i<5;i++){const p=P[i],q=P[(i+1)%5],L=Math.hypot(q[0]-p[0],q[1]-p[1]),mx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2,n=Math.hypot(mx,mz),ox=mx/n,oz=mz/n,ry=Math.atan2(-oz,ox);
   b.ext('forte',prof,L,mx,0,mz,ry);b.box('marmo',.9,.7,L,mx+ox*4.3,9.4,mz+oz*4.3,ry);b.box('forte',2.2,1.5,L,mx+ox*3.2,15,mz+oz*3.2,ry);b.box('mastio',2.5,.3,L,mx+ox*3.2,16.5,mz+oz*3.2,ry);for(let k=0;k<3;k++){const o=(k-1)*L*.24;b.box('buio',.5,1.1,1.3,mx+ox*4.1-oz*o,11.7,mz+oz*4.1+ox*o,ry)}
   b.box('intonaco',9,9,L-24,mx-ox*9,0,mz-oz*9,ry);b.gable('coppi','intonaco',9,2.2,L-24,mx-ox*9,9,mz-oz*9,ry);
   const g=i%2?5:32,ro=-Math.atan2(p[1],p[0])+Math.PI/2;b.cyl('forte',10,14.4,16.6,p[0]*1.03,-7,p[1]*1.03,g,ro);b.cyl('forte',9.9,10,5.6,p[0]*1.03,9.6,p[1]*1.03,g,ro);b.cyl('marmo',10.6,10.6,.75,p[0]*1.03,9.3,p[1]*1.03,g,ro);b.cyl('marmo',10.3,10.3,.35,p[0]*1.03,16.4,p[1]*1.03,g,ro);b.cyl('forte',10,10,1.3,p[0]*1.03,15.1,p[1]*1.03,g,ro);b.cyl('forte',9.5,9.5,.3,p[0]*1.03,16.55,p[1]*1.03,g,ro);b.box('marmo',2,3.4,.5,p[0]*1.25,11,p[1]*1.25,ro)}
  const o8=Math.PI/8;b.cyl('mastio',15,16.4,20,0,0,0,8,o8);b.cyl('marmo',15.7,15.7,.8,0,20,0,8,o8);b.cyl('mastio',15,15,5.6,0,20.8,0,8,o8);b.cyl('marmo',16,15.4,1,0,26.4,0,8,o8);b.cyl('mastio',13.6,13.6,2.6,0,27.4,0,8,o8);b.cyl('marmo',14,14,.4,0,30,0,8,o8);b.cyl('mastio',13.3,13.3,.3,0,30.2,0,8,o8);b.cone('coppi',12.6,2.4,0,30.4,0,8);
  for(let k=0;k<8;k++){const a=k/8*6.283+o8;for(let j=0;j<9;j++)b.box('marmo',j%2?2:1.4,1.1,1,Math.sin(a)*15.1,14+j*1.35,Math.cos(a)*15.1,a);const c=a+o8;for(const[y,h]of[[16,2],[22.6,1.8]])b.box('buio',1.2,h,.4,Math.sin(c)*14.2,y,Math.cos(c)*14.2,c)}
  b.cyl('ferro',.1,.14,8,0,30,0,8);put(b)}
 return G}
