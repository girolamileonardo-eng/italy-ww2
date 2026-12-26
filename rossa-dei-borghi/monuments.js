// Monumenti modellati a mano: Acquedotto e Rocca (Nepi), Basilica e Santuario (Castel Sant'Elia), Forte, Duomo e Ponte Clementino (Civita)
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {hAt,rng,at,nearestS} from './geo.js';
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
 {id:'acquedotto',n:'Acquedotto di Nepi',x:-2660,z:2550,h:14,r:104,a:1.95,el:.3,t:"Gli archi del Cinquecento, su progetto di Antonio da Sangallo il Giovane, si attaccano alle mura: due ordini, oltre venti metri."},
 {id:'rocca',n:'Rocca dei Borgia',x:-2540,z:2846,h:9,r:118,a:-1.25,el:.2,t:'La fortezza di Nepi, legata a papa Alessandro VI e a sua figlia Lucrezia, con il mastio al centro.'},
 {id:'nepi',n:'Nepi, il centro storico',x:-2230,z:2810,h:0,r:430,a:.35,el:.42,t:'La pianta vera del borgo, casa per casa, sullo sperone tra i due fossi.'},
 {id:'piazza',n:'Piazza Regina Margherita',x:-555,z:1948,h:9.5,r:44,a:-1.3,el:.0,t:"L'ingresso al borgo di Castel Sant'Elia: la porta, le mura con i merli e la torre dell'orologio."},
 {id:'paese',n:"Castel Sant'Elia",x:-400,z:1905,h:-4,r:300,a:.32,el:.13,t:'Il paese sopra la rupe, visto dalla valle Suppentonia, dove passa la linea.'},
 {id:'basilica',n:"Basilica di Sant'Elia",x:-271,z:1987,h:6,r:80,a:-.75,el:.24,t:"Romanica, dell'XI secolo, sotto il paese e con la rupe alle spalle."},
 {id:'santuario',n:'Santuario ad Rupes',x:-20,z:2030,h:-4,r:210,a:.1,el:.12,t:'Sul ciglio della rupe. Alla grotta si scende per 144 gradini scavati nel tufo da fra Giuseppe Rodio, in 14 anni.'},
 {id:'soratte',n:'Monte Soratte',x:-900,z:2300,h:95,r:60,a:-1.62,el:.03,look:[10410,2426,420],t:'691 metri, isolato sulla valle del Tevere: si vede da tutta la linea, con la sua sagoma vera.'},
 {id:'civita',n:'Civita Castellana, il centro storico',x:2880,z:-2330,h:-10,r:520,a:-.15,el:.36,t:'La città sullo sperone di tufo tra il Rio Maggiore e il Rio Filetto.'},
 {id:'duomo',n:'Duomo di Civita Castellana',x:2814,z:-2225,h:9,r:95,a:0,el:.42,t:'Il portico del 1210 è opera dei Cosmati, marmorari romani: colonne antiche, marmo bianco e mosaico.'},
 {id:'ponte',n:'Ponte Clementino',x:2965,z:-2550,h:-6,r:150,a:-1.4,el:.12,t:'Voluto da papa Clemente XI nel 1709: circa 40 metri di altezza e 90 di lunghezza sopra il Rio Maggiore.'},
 {id:'forte',n:'Forte Sangallo',x:2600,z:-2330,h:14,r:140,a:-.55,el:.3,t:"Disegnato da Antonio da Sangallo il Vecchio, con il mastio ottagonale al centro. Oggi è il museo dell'Agro Falisco. Il capolinea è qui davanti."}];
const LM=id=>LANDMARKS.find(l=>l.id==id);
export function buildMonuments(m,rot){const G=new THREE.Group(),r=rng(4),put=b=>{const g=b.build();G.add(g);return g};
 {// Acquedotto di Nepi: due ordini, piloni intonacati con cantonali di tufo, ghiere e cornici, sommità in piano
  const pts=[[-2742,2443],[-2640,2575],[-2645,2632]],cg=hAt(-2640,2575),top=Math.max(cg+22.5,hAt(-2715,2475)+7),yS=top-11.4;
  const ring=(r,w,d)=>{const s=new THREE.Shape();s.absarc(0,0,r+w,0,Math.PI,false);s.lineTo(-r,0);s.absarc(0,0,r,Math.PI,0,true);s.lineTo(r+w,0);const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:16});g.translate(0,0,-d/2);return g};
  for(let k=0;k<2;k++){const[a,c]=[pts[k],pts[k+1]],L=Math.hypot(c[0]-a[0],c[1]-a[1]),dx=(c[0]-a[0])/L,dz=(c[1]-a[1])/L,b=new Builder(m).at((a[0]+c[0])/2,0,(a[1]+c[1])/2,-Math.atan2(dz,dx)),bays=[],W=9.4;
   const u=(p,q)=>{const n=Math.max(1,Math.round((q-p)/W));for(let i=0;i<n;i++)bays.push([p+(q-p)*i/n,p+(q-p)*(i+1)/n,0])};
   u(0,L);
   const gy=s=>{let g=1e9;for(const o of[-3.4,0,3.4])g=Math.min(g,hAt(a[0]+dx*s-dz*o,a[1]+dz*s+dx*o));return g};
   const wallX=(x,w,y0,y1,t,h)=>{const s=new THREE.Shape();s.moveTo(-w/2-.02,y0);s.lineTo(w/2+.02,y0);s.lineTo(w/2+.02,y1);s.lineTo(-w/2-.02,y1);s.lineTo(-w/2-.02,y0);for(const[hx,hw,hy,sp]of h){const p=new THREE.Path(),r=hw/2;p.moveTo(hx-r,hy);p.lineTo(hx+r,hy);p.lineTo(hx+r,sp);p.absarc(hx,sp,r,0,Math.PI,false);p.lineTo(hx-r,hy);s.holes.push(p);b.add('acqT',ring(r,.62,t+.16),x+hx,sp,0)}b.ext('acqI',s,t,x,0,0)};
   const pier=(x,w,d,y0,y1)=>{b.box('acqI',w,y1-y0,d,x,y0,0);let n=0;for(let y=y0+(y1-y0)%.5;y<y1-.2;y+=.5,n++)for(const sx of[-1,1])for(const sz of[-1,1]){const lw=n%2?.95:.55,ld=n%2?.55:.95;b.box('acqT',lw,.44,.07,x+sx*(w/2-lw/2+.03),y,sz*(d/2+.01));b.box('acqT',.07,.44,ld,x+sx*(w/2+.01),y,sz*(d/2-ld/2+.03))}};
   const band=(x,w,d,y,h=.38)=>b.box('acqT',w,h,d,x,y,0);
   for(const[p,q,rail]of bays){const x=(p+q)/2-L/2,w=q-p,g=Math.max(gy(p+1.5),gy((p+q)/2),gy(q-1.5)),lo=Math.min(gy(p),gy((p+q)/2),gy(q))-3,ow=rail?14:w*.6,cr=yS-1.15,sp=cr-ow/2;
    if(k&&cr-g>2.6)wallX(x,w,lo,yS,3.9,[[0,ow,g-.6,Math.max(sp,g+.2)]]);else b.box('acqI',w,yS-lo,3.9,x,lo,0);
    const n=rail?2:1,uw=rail?5.4:w*.56,us=top-2.1-uw/2,yb=Math.max(yS,g+.4);wallX(x,w,yS,top,2.7,us-yb>.4?Array.from({length:n},(_,i)=>[(i-(n-1)/2)*w/n,uw,yb+.02,us]):[]);if(rail)pier(x,2.7,3.9,yS,top-3.2);
    band(x,w,4.4,yS-.2,.42)}
   const P=[...bays.map(v=>v[0]),L];P.forEach((e,i)=>{if(k&&!i)return;const x=e-L/2,G=gy(e)-3,big=!i||i==P.length-1?.6:0,w=3.5+big;if(yS-G>4){pier(x,w,5.8+big,G,yS);band(x,w+.5,6.4+big,Math.max(G+3.6,yS-5));band(x,w+.6,6.5+big,yS-.25,.5);b.box('acqI',w+.7,3.9,6.6+big,x,G,0)}pier(x,2.9+big,4.5+big,Math.max(yS,G),top-3.1);band(x,3.3+big,5+big,top-6.6);for(const z of[-1,1]){const c=new THREE.BoxGeometry(2.9+big,.3,2.4);c.rotateX(z*.95);b.add('acqT',c,x,top-2.4,z*1.75)}});
   b.box('acqT',L+3,.4,3.3,0,top-1.05,0);b.box('acqI',L+3,1,2.9,0,top-.02,0);b.box('acqT',L+3,.28,3.2,0,top+.95,0);put(b)}}

 {// Rocca dei Borgia: torrioni a scarpa con cordone, cortine basse, cime smangiate, mastio quadrato
  const T=[[-2574,2814,8.6,15],[-2526,2803,7.2,13.5],[-2504,2876,7.6,14],[-2556,2884,10,16]],b=new Builder(m).at(0,0,0),bz=T.reduce((s,t)=>s+hAt(t[0],t[1]),0)/4-1;
  const jag=(x,z,y,R)=>{const n=Math.round(R*4.2);for(let i=0;i<n;i++){const a=i/n*6.283,h=.35+r()*1.5;b.box('rocca',1.15,h,1.3,x+Math.sin(a)*(R-.6),y-.1,z+Math.cos(a)*(R-.6),a)}};
  for(const[x,z,R,H]of T){const y=Math.min(bz,hAt(x,z)-1),h=H+bz-y;b.cyl('rocca',R,R*1.42,h*.6,x,y,z,36);b.cyl('acqT',R+.35,R+.35,.55,x,y+h*.6,z,36);b.cyl('rocca',R*.99,R,h*.4,x,y+h*.6+.4,z,36);jag(x,z,y+h+.4,R)}
  const prof=new THREE.Shape([[-1.6,-4],[3.6,-4],[1.7,5.6],[1.6,9.4],[-1.6,9.4]].map(p=>new THREE.Vector2(...p))),C=[T.reduce((s,t)=>s+t[0],0)/4,T.reduce((s,t)=>s+t[1],0)/4];
  for(let i=0;i<4;i++){const p=T[i],q=T[(i+1)%4],L=Math.hypot(q[0]-p[0],q[1]-p[1]),mx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2,tx=(q[0]-p[0])/L,tz=(q[1]-p[1])/L;let ox=tz,oz=-tx;if(ox*(mx-C[0])+oz*(mz-C[1])<0){ox=-ox;oz=-oz}const ry=Math.atan2(-oz,ox);b.ext('rocca',prof,L,mx,bz,mz,ry);b.box('acqT',.5,.4,L,mx+ox*1.75,bz+5.5,mz+oz*1.75,ry);for(let k=0;k<L/2.1;k++){const o=(k+.5)*2.1-L/2;if(r()<.88)b.box('rocca',2.6,.3+r()*1.7,2.15,mx+tx*o,bz+9.3,mz+tz*o,ry)}
   if(i==3){const g=door;const a=new THREE.Shape();a.moveTo(-1.6,0);a.lineTo(1.6,0);a.lineTo(1.6,3);a.absarc(0,3,1.6,0,Math.PI,false);b.ext('buio',a,.6,mx+ox*3.0,bz+.6,mz+oz*3.0,Math.atan2(ox,oz))}}
  const x=-2525,z=2862,y=bz;b.box('rocca',10.5,8,10.5,x,y-3,z,.3);b.box('rocca',9.2,22,9.2,x,y,z,.3);for(let i=0;i<16;i++){const s=i>>2,o=(i%4-1.5)*2.3,[u,v]=[[o,4.1],[4.1,o],[o,-4.1],[-4.1,o]][s];b.box('rocca',2.2,.6+r()*2.6,1.4,x+u*Math.cos(.3)+v*Math.sin(.3),y+21.9,z-u*Math.sin(.3)+v*Math.cos(.3),.3+(s%2)*1.5708)}for(let k=0;k<4;k++)for(const h of[8,15]){const a=.3+k*1.5708;b.box('buio',1,1.9,.3,x+Math.sin(a)*4.6,y+h,z+Math.cos(a)*4.6,a)}put(b)}

 {// Basilica di Sant'Elia: tufo bruno, tetti in lastre di pietra, facciata a spioventi continui, portali di marmo
  const x=LM('basilica').x,z=LM('basilica').z,b=new Builder(m).at(x,hAt(x,z)-.6,z,rot.basilica);b.box('pietra',9.8,10.6,30,0,0,0);b.gable('lastre','pietra',9.8,3,30,0,10.6,0);
  for(const s of[-1,1]){b.box('pietra',4.7,5.8,30,s*7.2,0,0);const g=new THREE.BoxGeometry(5.6,.3,30.8);g.rotateZ(-s*.4);b.add('lastre',g,s*7.2,7,0);for(let i=0;i<7;i++){b.box('buio',.12,1.5,.5,s*9.56,3,-12+i*4);b.box('buio',.12,1.5,.55,s*4.92,8.3,-12+i*4);b.box('marmo',.1,.25,1,s*4.96,9.9,-12+i*4)}}
  const f=new THREE.Shape([[-9.8,-1],[9.8,-1],[9.8,6.3],[5.2,9.7],[0,13.9],[-5.2,9.7],[-9.8,6.3]].map(p=>new THREE.Vector2(...p)));b.ext('pietra',f,1.2,0,0,15.2);for(let i=-4;i<=4;i++){b.box('pietra',.42,.7,.4,i*1.1,12.4-Math.abs(i)*.88,15.95)}
  for(const s of[-1,1]){const g=new THREE.BoxGeometry(12.2,.3,1.7);g.rotateZ(-s*.665);b.add('lastre',g,s*4.9,10.2,15.2)}
  b.box('pietra',22,10.4,7.4,0,0,-15.5);b.gable('lastre','pietra',7.4,2.6,22,0,10.4,-15.5,Math.PI/2);b.cyl('pietra',4,4,7.4,0,0,-19.4,24);b.cone('lastre',4.5,1.8,0,7.4,-19.4,24);for(const s of[-1,1]){b.cyl('pietra',2,2,5,s*7.6,0,-19.3,16);b.cone('lastre',2.4,1.3,s*7.6,5,-19.3,16)}
  door(b,'marmo',3.9,3.7,0,0,15.95);door(b,'buio',2.3,3.5,0,0,16.1);b.box('marmo',2.2,1.1,.3,0,6.3,15.95);for(const s of[-1,1]){door(b,'marmo',2.4,2.4,s*7,0,15.95);door(b,'buio',1.4,2.3,s*7,0,16.1);door(b,'marmo',1.5,1.9,s*1.9,8.2,15.95);door(b,'buio',.8,1.7,s*1.9,8.3,16.1)}
  b.box('selciato',40,.7,20,0,-.25,26);b.box('pietra',14,2.6,.7,17,0,15);b.box('tufo',42,2.4,1,0,-1.2,36);put(b)}

 {// Castel Sant'Elia: porta del borgo, mura merlate e torre dell'orologio su Piazza Regina Margherita
  const x=-555,z=1948,y=hAt(-559,z)-.1,b=new Builder(m).at(x,y,z,-Math.PI/2+.05),S='castel';
  const merlo=(px,py,pz,w=.92,h=1.55,t=.62)=>{const s=new THREE.Shape([[-w/2,0],[w/2,0],[w/2,h],[w*.22,h*.86],[0,h*.62],[-w*.22,h*.86],[-w/2,h]].map(p=>new THREE.Vector2(...p)));b.ext(S,s,t,px,py,pz)};
  const arco=(w,h,d,ow,sp,px,pz)=>{const s=new THREE.Shape(),q=ow/2;s.moveTo(-w/2,-3);s.lineTo(-q,-3);s.lineTo(-q,sp);s.absarc(0,sp,q,Math.PI,0,true);s.lineTo(q,-3);s.lineTo(w/2,-3);s.lineTo(w/2,h);s.lineTo(-w/2,h);b.ext(S,s,d,px,0,pz)};
  // corpo della porta
  arco(5.4,6.3,3.2,3,2.25,0,0);{const s=new THREE.Shape();s.absarc(0,0,1.95,0,Math.PI,false);s.lineTo(-1.5,0);s.absarc(0,0,1.5,Math.PI,0,true);b.ext('acqT',s,.12,0,2.25,1.62)}
  for(const s of[-1,1]){b.box('acqT',.4,2.25,.12,s*1.72,0,1.62);const o=new THREE.CylinderGeometry(.36,.36,.14,18);o.rotateX(Math.PI/2);o.scale(1,1.35,1);b.add('marmo',o,s*1.75,5.05,1.66)}b.box('marmo',1.35,.62,.12,0,4.95,1.62);
  // mura con beccatelli e merli a coda di rondine
  for(const s of[-1,1]){b.box(S,5.9,8.6,1.5,s*5.65,-3,0);for(let i=0;i<9;i++){b.box(S,.3,.55,.35,s*(3.05+i*.68),4.75,.88)}b.box(S,6,.3,1.95,s*5.65,5.3,.1);for(let i=0;i<5;i++)merlo(s*(3.35+i*1.28),5.6,.5)}
  for(let i=0;i<8;i++)b.box(S,.3,.55,.3,-2.4+i*.686,5.4,1.7);b.box(S,5.6,.3,3.7,0,5.95,.1);for(const s of[-1,1])merlo(s*2.3,6.3,1.5,.8,1.4);
  // muri bassi con copertina di coppi: a nord verso la strada, a sud verso il belvedere
  for(const[a,c,h]of[[-31,-8.6,5],[8.6,36,4.2]]){const L=c-a;b.box(S,L,h+3,1.1,(a+c)/2,-3,-.1);b.gable('coppi',S,1.5,.4,L,(a+c)/2,h,-.1,Math.PI/2,.12)}
  // torre: primo corpo con l'orologio, cella con bifore, coronamento merlato
  b.box(S,4.3,4.6,4.1,0,6.2,-.9);b.box('acqT',4.75,.28,4.55,0,10.55,-.9);b.box(S,5,.34,4.8,0,10.8,-.9);b.box(S,3.15,3.9,3.05,0,11.1,-.9);for(let i=0;i<5;i++)for(const s of[-1,1]){b.box(S,.28,.4,.28,-1.5+i*.75,14.75,-.9+s*1.62);b.box(S,.28,.4,.28,s*1.68,14.75,-2.35+i*.72)}b.box(S,3.75,.36,3.65,0,15.1,-.9);for(let i=0;i<4;i++)for(const s of[-1,1]){b.box(S,.5,.72,.4,-1.5+i,15.46,-.9+s*1.62);b.box(S,.4,.72,.5,s*1.68,15.46,-2.4+i)}
  const fin=(w,h,px,py,pz,ry)=>{const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h);s.absarc(0,h,w/2,0,Math.PI,false);const g=new THREE.ExtrudeGeometry(s,{depth:.12,bevelEnabled:false,curveSegments:10});g.translate(0,0,-.06);return b.add('buio',g,px,py,pz,ry)};
  for(let k=0;k<4;k++){const ry=k*Math.PI/2,c=Math.cos(ry),s=Math.sin(ry),D=k%2?1.6:1.55;for(const o of[-.36,.36])fin(.58,1.5,o*c+D*s,11.85,-.9-o*s+D*c,ry);b.box('marmo',.12,1.55,.16,(D+.02)*s,11.85,-.9+(D+.02)*c,ry);b.box('acqT',1.7,.16,.3,(D)*s,11.6,-.9+D*c,ry)}
  for(const s of[0,-1]){const zc=s?-3.02:1.22,d=s?-1:1;const o=(R,mt,e)=>{const g=new THREE.CylinderGeometry(R,R,.1,30);g.rotateX(Math.PI/2);b.add(mt,g,0,8.65,zc+d*e)};o(.98,'acqT',0);o(.84,'marmo',.05);for(let i=0;i<12;i++){const t=new THREE.BoxGeometry(.07,.17,.05);t.translate(0,.68,0);t.rotateZ(i*Math.PI/6);b.add('buio',t,0,8.65,zc+d*.13)}for(const[l,a]of[[.42,-.95],[.62,.3]]){const t=new THREE.BoxGeometry(.075,l,.05);t.translate(0,l/2,0);t.rotateZ(a);b.add('buio',t,0,8.65,zc+d*.15)}}
  for(const px of[-1.1,1.1])b.box('buio',.35,.9,.1,px,7,1.18);put(b);
  // chiesa del borgo e campanile in mattoni
  const c=new Builder(m).at(-524,hAt(-524,1966)-1,1966,.06);c.box('intonaco',15,10,26,0,0,0);c.gable('coppi','intonaco',15,3,26,0,10,0);for(let i=0;i<4;i++)for(const s of[-1,1])c.box('buio',.12,1.6,.9,s*7.52,7,-9+i*6);put(c);
  const t=new Builder(m).at(-537,hAt(-537,1961)-1,1961,.06);t.box('mattoni',3.7,17,3.7,0,0,0);t.box('acqT',4.1,.3,4.1,0,12.2,0);for(let k=0;k<4;k++){const ry=k*Math.PI/2,s=new THREE.Shape();s.moveTo(-.6,0);s.lineTo(.6,0);s.lineTo(.6,2);s.absarc(0,2,.6,0,Math.PI,false);const g=new THREE.ExtrudeGeometry(s,{depth:.14,bevelEnabled:false});g.translate(0,0,-.07);t.add('buio',g,Math.sin(ry)*1.84,13,Math.cos(ry)*1.84,ry)}t.box('acqT',4.3,.35,4.3,0,16.8,0);{const g=new THREE.ConeGeometry(3,1.3,4);g.rotateY(Math.PI/4);t.add('coppi',g,0,17.8,0)}t.cyl('ferro',.04,.05,1.6,0,18.3,0,6);put(t);
  {const P=[],I=[],x0=-598,x1=-556.2,z0=1909,z1=1991,nx=21,nz=41;for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const X=x0+(x1-x0)*i/nx,Z=z0+(z1-z0)*j/nz;P.push(X,hAt(X,Z)+.07,Z)}for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*(nx+1)+i;I.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(P.filter((_,i)=>i%3!=1),2));g.setIndex(I);g.computeVertexNormals();const o=new THREE.Mesh(g,m.asfalto);o.receiveShadow=true;G.add(o)}
  {const l=new Builder(m).at(0,0,0);for(let zz=1916.5;zz<1990;zz+=2.9)if(Math.abs(zz-1948)>4)l.box('marmo',4.6,.03,.11,-561.6,hAt(-561.6,zz)+.08,zz);for(let i=0;i<6;i++)l.box('marmo',.5,.03,3.2,-586+i*1,hAt(-583,1951)+.09,1951);put(l)}
  // piazza: auto in sosta e lampioni
  const a=new Builder(m).at(0,0,0),col=['rosso','bianco','ferro','bianco','vetro','ferro','rosso','bianco'];let q=0;for(let zz=1918;zz<1988;zz+=2.9){if(Math.abs(zz-1948)<5||r()<.14)continue;const xx=-561.5,yy=hAt(xx,zz)+.05,mt=col[q++%8],an=.04+(r()-.5)*.1;{const ex=(M,P,w)=>{const s=new THREE.Shape();s.moveTo(...P[0]);s.splineThru(P.slice(1).map(p=>new THREE.Vector2(...p)));const g=new THREE.ExtrudeGeometry(s,{depth:w-.16,bevelEnabled:true,bevelSize:.07,bevelThickness:.08,bevelSegments:2,curveSegments:16});g.translate(0,0,-(w-.16)/2);a.add(M,g,xx,yy,zz,an)};ex(mt,[[-1.95,.28],[-2,.62],[-1.86,.9],[-1.1,1],[0,1.02],[1.55,.98],[1.95,.88],[2,.5],[1.92,.28],[0,.26],[-1.95,.28]],1.66);ex('vetro',[[-1.25,.9],[-.55,1.4],[.2,1.47],[1.05,1.42],[1.7,.95],[0,.9],[-1.25,.9]],1.42);a.box(mt,1.25,.06,1.3,xx+.3,yy+1.46,zz,an);for(const v of[-.55,.55]){a.box('marmo',.06,.14,.3,xx-1.98,yy+.66,zz+v,an);a.box('rosso',.06,.14,.26,xx+1.98,yy+.72,zz+v,an)}}for(const u of[-1.25,1.25])for(const v of[-.72,.72]){const w=new THREE.CylinderGeometry(.31,.31,.2,12);w.rotateX(Math.PI/2);a.add('buio',w,xx+u,yy+.31,zz+v)}}
  put(a).name='autoPiazza';const la=new Builder(m).at(0,0,0);
  for(const[xx,zz]of[[-588,1950],[-586,1968],[-583,1986],[-566,1989],[-590,1930]]){const yy=hAt(xx,zz);la.cyl('ferro',.07,.14,3.6,xx,yy,zz,8);la.box('vetro',.34,.45,.34,xx,yy+3.6,zz);la.cone('ferro',.32,.25,xx,yy+4.05,zz,6)}put(la)}
 {// Duomo di Civita Castellana: mattone bruno, rosone, campanile romanico a sinistra, portico cosmatesco su gradinata
  const x=LM('duomo').x,z=LM('duomo').z,b=new Builder(m).at(x,hAt(x,z)-1,z,rot.duomo);b.box('mattone',21,14.5,44,0,0,-6);b.gable('coppi','mattone',21,5.4,44,0,14.5,-6);for(const s of[-1,1]){b.box('mattone',8,9.5,40,s*14,0,-8);const g=new THREE.BoxGeometry(9.2,.3,40.6);g.rotateZ(-s*.32);b.add('coppi',g,s*14,11,-8)}
  for(let i=0;i<8;i++)b.box('selciato',42-i*.2,.2,12-i*.75,0,1+i*.2,23.5-i*.38);
  for(const s of[-1,1]){for(let i=0;i<6;i++){const q=s*(5.6+i*2.75);b.cyl('marmo',.3,.36,3.9,q,2.6,24.2,14);b.box('marmo',.9,.4,.9,q,6.5,24.2);b.box('marmo',.8,.3,.8,q,2.5,24.2)}b.box('marmo',16,.9,1.1,s*12.2,6.9,24.2);b.box('mosaico',15.8,.38,1.16,s*12.2,7.8,24.2);b.box('marmo',16.2,.5,1.4,s*12.2,8.2,24.2);b.box('marmo',2,8.6,1.8,s*3.7,2.4,24.2);const g=new THREE.BoxGeometry(16.6,.3,8.2);g.rotateX(.24);b.add('muschio',g,s*12.2,9.6,20.6)}
  const a=new THREE.Shape();a.moveTo(-4.8,0);a.lineTo(-2.8,0);a.lineTo(-2.8,.4);a.absarc(0,.4,2.8,Math.PI,0,true);a.lineTo(2.8,0);a.lineTo(4.8,0);a.lineTo(4.8,4.4);a.lineTo(-4.8,4.4);b.ext('marmo',a,2,0,10.6,24.2);b.box('mosaico',9.2,.5,2.1,0,14.2,24.2);b.box('marmo',10.4,.6,2.6,0,15,24.2);
  door(b,'marmo',4,4,0,2.4,16.1);door(b,'buio',2.6,3.8,0,2.4,16.3);for(const o of[-8,8])door(b,'buio',2.2,3,o,2.4,16.1);disc(b,'marmo',2,0,14.6,16.1);disc(b,'buio',1.55,0,14.6,16.3);for(let i=0;i<8;i++){const t=new THREE.BoxGeometry(.16,1.6,.2);t.translate(0,.8,0);t.rotateZ(i*Math.PI/4);b.add('marmo',t,0,14.6,16.5)}
  campanile(b,6.6,27,-15,0,11,'mattone');b.box('selciato',50,.5,22,0,.1,38);put(b)}
 {// Ponte Clementino: due ordini di arcate
  const x=2965,za=-2498,zc=-2602,L=za-zc,cz=(za+zc)/2,top=Math.min(hAt(x,za+6),hAt(x,zc-6))+.6,fl=hAt(x,cz);const D=top-fl,b=new Builder(m).at(x,fl,cz,Math.PI/2);
  b.ext('tufo',arcade(L,D*.46,7,7,14,D*.46-13.5),11);b.ext('tufo',arcade(L,D*.54,7,5.4,0,D*.54-12.5),9.4,0,D*.46,0);b.box('marmo',L,.7,11.8,0,D*.46-.3,0);b.box('selciato',L+24,.8,9.4,0,D-.7,0);for(const s of[-1,1]){b.box('tufo',L+16,1.5,.7,0,D,s*4.7);b.box('marmo',L+16,.25,.9,0,D+1.5,s*4.7)}for(let i=1;i<7;i++)b.box('tufo',5,D*.4,14,-L/2+i*L/7,-12,0);put(b)}
 {// Forte Sangallo: mura a scarpa brune, cordone di travertino, mastio ottagonale chiaro
  const x=LM('forte').x,z=LM('forte').z,b=new Builder(m).at(x,hAt(x,z)-1,z,.12),R=44,P=[];for(let i=0;i<5;i++){const a=i/5*6.283+Math.PI/2+.63;P.push([Math.cos(a)*R,Math.sin(a)*R])}
  const prof=new THREE.Shape([[-4.6,-7],[7.4,-7],[4.2,9.6],[4,15],[-4.6,15]].map(p=>new THREE.Vector2(...p)));
  for(let i=0;i<5;i++){const p=P[i],q=P[(i+1)%5],L=Math.hypot(q[0]-p[0],q[1]-p[1]),mx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2,n=Math.hypot(mx,mz),ox=mx/n,oz=mz/n,ry=Math.atan2(-oz,ox);
   b.ext('forte',prof,L,mx,0,mz,ry);b.box('marmo',.9,.7,L,mx+ox*4.3,9.4,mz+oz*4.3,ry);b.box('forte',2.2,1.5,L,mx+ox*3.2,15,mz+oz*3.2,ry);b.box('mastio',2.5,.3,L,mx+ox*3.2,16.5,mz+oz*3.2,ry);for(let k=0;k<3;k++){const o=(k-1)*L*.24;b.box('buio',.5,1.1,1.3,mx+ox*4.1-oz*o,11.7,mz+oz*4.1+ox*o,ry)}
   b.box('intonaco',9,9,L-24,mx-ox*9,0,mz-oz*9,ry);b.gable('coppi','intonaco',9,2.2,L-24,mx-ox*9,9,mz-oz*9,ry);
   const g=i%2?5:32,ro=-Math.atan2(p[1],p[0])+Math.PI/2;b.cyl('forte',10,14.4,16.6,p[0]*1.03,-7,p[1]*1.03,g,ro);b.cyl('forte',9.9,10,5.6,p[0]*1.03,9.6,p[1]*1.03,g,ro);b.cyl('marmo',10.6,10.6,.75,p[0]*1.03,9.3,p[1]*1.03,g,ro);b.cyl('marmo',10.3,10.3,.35,p[0]*1.03,16.4,p[1]*1.03,g,ro);b.cyl('forte',10,10,1.3,p[0]*1.03,15.1,p[1]*1.03,g,ro);b.cyl('forte',9.5,9.5,.3,p[0]*1.03,16.55,p[1]*1.03,g,ro);b.box('marmo',2,3.4,.5,p[0]*1.25,11,p[1]*1.25,ro)}
  const o8=Math.PI/8;b.cyl('mastio',15,16.4,20,0,0,0,8,o8);b.cyl('marmo',15.7,15.7,.8,0,20,0,8,o8);b.cyl('mastio',15,15,5.6,0,20.8,0,8,o8);b.cyl('marmo',16,15.4,1,0,26.4,0,8,o8);b.cyl('mastio',13.6,13.6,2.6,0,27.4,0,8,o8);b.cyl('marmo',14,14,.4,0,30,0,8,o8);b.cyl('mastio',13.3,13.3,.3,0,30.2,0,8,o8);b.cone('coppi',12.6,2.4,0,30.4,0,8);
  for(let k=0;k<8;k++){const a=k/8*6.283+o8;for(let j=0;j<9;j++)b.box('marmo',j%2?2:1.4,1.1,1,Math.sin(a)*15.1,14+j*1.35,Math.cos(a)*15.1,a);const c=a+o8;for(const[y,h]of[[16,2],[22.6,1.8]])b.box('buio',1.2,h,.4,Math.sin(c)*14.2,y,Math.cos(c)*14.2,c)}
  b.cyl('ferro',.1,.14,8,0,30,0,8);put(b)}
 return G}
