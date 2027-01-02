// Le littorine blindate Li.Bli. 42 Ansaldo-Fossati (1942): modello rifatto dalle fotografie e dal disegno dei due fronti,
// 13,50 m per 2,42, torrette da 47/32 del carro M, quattro mitragliatrici Breda 38 in giunto sferico, mortai o mitragliera da 20 al centro.
// Corrono sulla ferrovia del fronte (blindati-via.js): in guerra combattono da sole, il capo ci sale e le guida.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {FRO as F,atF,vicinoF} from './blindati-via.js';
const ip=Math.hypot,lim=(v,a,b)=>v<a?a:v>b?b:v,ang=a=>Math.atan2(Math.sin(a),Math.cos(a)),PI=Math.PI;
const W2=1.21,YB=.36,YS=.78,YC=2.67,YR=2.97,XT=3.72,ZT=.23;
// ---------------- modello
const FERRO=[.05,.052,.055],NERO=[.012,.012,.013],VETRO=[.75,.74,.66],LEGNO=[.2,.13,.07];
class Lamiere{constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.q=[]}
 tri(a,b,c,k){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=ip(...n)||1;for(const p of[a,b,c]){this.p.push(...p);this.n.push(n[0]/l,n[1]/l,n[2]/l);const h=.74+.26*lim((p[1]-.3)/1.6,0,1);k?this.c.push(k[0],k[1],k[2]):this.c.push(h,h,h);this.u.push(k?-9:0,0)}}
 // faccia piana qualsiasi: il verso si sceglie guardando da che parte sta il centro del mezzo
 f(pts,k,fuori=[0,1.5,0]){const a=pts[0],b=pts[1],c=pts[2],n=[(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])],m=[0,1,2].map(i=>pts.reduce((s,p)=>s+p[i],0)/pts.length-fuori[i]);if(n[0]*m[0]+n[1]*m[1]+n[2]*m[2]<0)pts=pts.slice().reverse();for(let i=1;i<pts.length-1;i++)this.tri(pts[0],pts[i],pts[i+1],k)}
 geo(g,k){g=g.index?g.toNonIndexed():g;const P=g.attributes.position,a=[[],[],[]],N=g.attributes.normal;for(let i=0;i<P.count;i++){this.p.push(P.getX(i),P.getY(i),P.getZ(i));this.n.push(N.getX(i),N.getY(i),N.getZ(i));const h=.74+.26*lim((P.getY(i)-.3)/1.6,0,1);k?this.c.push(...k):this.c.push(h,h,h);this.u.push(k?-9:0,0)}return this}
 box(l,h,w,x,y,z,k,ry=0,rz=0,rx=0){const g=new THREE.BoxGeometry(l,h,w);g.rotateX(rx);g.rotateZ(rz);g.rotateY(ry);g.translate(x,y,z);return this.geo(g,k)}
 cil(r0,r1,l,ax,x,y,z,k,n=14){const g=new THREE.CylinderGeometry(r1,r0,l,n);if(ax=='x')g.rotateZ(-PI/2);if(ax=='z')g.rotateX(PI/2);g.translate(x,y,z);return this.geo(g,k)}
 // l'altra metà è la stessa girata di mezzo giro: davanti e dietro sono uguali
 gira(){const n=this.p.length;for(let i=0;i<n;i+=3){this.p.push(-this.p[i],this.p[i+1],-this.p[i+2]);this.n.push(-this.n[i],this.n[i+1],-this.n[i+2]);this.c.push(this.c[i],this.c[i+1],this.c[i+2])}const m=this.u.length;for(let i=0;i<m;i++)this.u.push(this.u[i]);return this}
 // la mimetica passa da una lamiera all'altra: si proietta sui tre lati
 fine(dx=0,dz=0){const g=new THREE.BufferGeometry(),K=1/6.4,U=new Float32Array(this.u.length);for(let i=0;i<U.length/2;i++){const x=this.p[i*3]+dx,y=this.p[i*3+1],z=this.p[i*3+2]+dz,nx=Math.abs(this.n[i*3]),ny=Math.abs(this.n[i*3+1]),nz=Math.abs(this.n[i*3+2]);if(this.u[i*2]<-5){U[i*2]=-9;U[i*2+1]=.5;continue}const s=Math.sign(z)||1;if(nz>=nx&&nz>=ny){U[i*2]=x*K+(s>0?.37:0);U[i*2+1]=y*K}else if(ny>=nx){U[i*2]=x*K;U[i*2+1]=(y+W2-z)*K+.13}else{U[i*2]=(x+(W2-z))*K;U[i*2+1]=y*K}}
  // i triangoli a cavallo fra due proiezioni non esistono: ogni triangolo ha la sua normale
  g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));return g}}
// piante del muso a tre quote: base, sommità
const MB=[[5.95,W2],[6.62,.56],[6.74,0]],MT=[[5.62,W2],[6.22,.5],[6.34,0]],YH=2.1;
const muso=(j,t)=>[MB[j][0]+(MT[j][0]-MB[j][0])*t,YS+(YH-YS)*t,MB[j][1]+(MT[j][1]-MB[j][1])*t];
function scafo(contraerea){const L=new Lamiere(),sz=(p,s)=>[p[0],p[1],p[2]*s];
 for(const s of[-1,1]){const z=W2*s;
  L.f([[0,YB,z],[5.15,YB,z],[5.15,2.15,z],[5.05,YC,z],[0,YC,z]]);// fianco
  L.f([[5.15,YB,z],[5.95,YB,z],[5.95,YS,z],sz(muso(0,1),s),[5.15,2.17,z]]);
  for(const j of[0,1]){const a=MB[j],b=MB[j+1];L.f([[a[0],YB,a[1]*s],[b[0],YB,b[1]*s],[b[0],YS,b[1]*s],[a[0],YS,a[1]*s]]);L.f([sz(muso(j,0),s),sz(muso(j+1,0),s),sz(muso(j+1,1),s),sz(muso(j,1),s)])}
  // il rialzo centrale coi fianchi a spiovente
  L.f([[0,YC,z],[2.45,YC,z],[2.18,YR,.93*s],[0,YR,.93*s]],0,[0,2.5,0])}
 L.f([[5.12,2.17,-W2],[5.12,2.17,W2],muso(0,1),muso(1,1),muso(2,1),sz(muso(1,1),-1),sz(muso(0,1),-1)]);// cofano
 L.f([[5.15,2.15,-W2],[5.15,2.15,W2],[5.05,YC,W2],[5.05,YC,-W2]]);
 L.f([[2.45,YC,-W2],[5.05,YC,-W2],[5.05,YC,W2],[2.45,YC,W2]]);
 L.f([[2.45,YC,-W2],[2.45,YC,W2],[2.18,YR,.93],[2.18,YR,-.93]],0,[0,2.7,0]);
 L.f([[0,YR,-.93],[2.18,YR,-.93],[2.18,YR,.93],[0,YR,.93]]);
 L.f([[0,YB+.04,-W2+.03],[5.9,YB+.04,-W2+.03],[6.6,YB+.04,0],[5.9,YB+.04,W2-.03],[0,YB+.04,W2-.03]],NERO);
 // griglie del radiatore: due pannelli di lamelle
 for(const s of[-1,1])for(let i=0;i<18;i++){const P=(t,e,o)=>{const p=muso(2,t),q=muso(1,t);return[p[0]+(q[0]-p[0])*e+o,p[1],(p[2]+(q[2]-p[2])*e)*s]},t=.02+i*.0525,u=t+.047,a=P(u,.1,.004),b=P(u,.92,.004),c=P(t,.92,.05),d=P(t,.1,.05),f=[2,a[1]+.4,0];L.f([a,b,c,d],0,f);L.f([d,c,P(t,.92,0),P(t,.1,0)],NERO,[2,a[1]+3,0]);L.f([a,d,P(t,.1,0)],0,[6.4,a[1],s*.3]);L.f([b,c,P(t,.92,0)],0,[6.4,a[1],s*.3])}
 for(const s of[-1,1]){// cornici delle griglie
  for(const e of[.07,.95]){const a=[],N=6;for(let i=0;i<=N;i++){const t=i/N*.96,p=muso(2,t),q=muso(1,t);a.push([p[0]+(q[0]-p[0])*e,p[1],(p[2]+(q[2]-p[2])*e)*s])}for(let i=0;i<N;i++){const A=a[i],B=a[i+1],l=ip(B[0]-A[0],B[1]-A[1]);const g=new THREE.BoxGeometry(.05,l*1.02,.035);g.rotateZ(Math.atan2(-(B[0]-A[0]),B[1]-A[1]));g.translate((A[0]+B[0])/2+.02,(A[1]+B[1])/2,A[2]);L.geo(g)}}}
 {const p=muso(2,.2);L.box(.05,.52,.3,p[0]+.045,p[1]+.02,0,0,0,.29);L.box(.02,.11,.17,p[0]+.078,p[1]+.05,0,FERRO,0,.29);L.box(.04,.03,.08,p[0]+.045,p[1]+.27,0,FERRO)}
 // respingenti nelle loro carenature, fari, gancio
 for(const s of[-1,1]){L.cil(.2,.11,.62,'x',6.42,1.07,.89*s);L.cil(.075,.075,.3,'x',6.75,1.07,.89*s,FERRO);L.cil(.175,.165,.05,'x',6.9,1.07,.89*s,FERRO,20);L.cil(.115,.125,.34,'x',6.06,1.57,.84*s,0,16);L.cil(.1,.1,.02,'x',6.235,1.57,.84*s,VETRO,16);
  // sportelli dei piloti: feritoia incorniciata e visiera alzata
  L.box(.03,.27,.62,5.115,2.42,.8*s,0,0,.19);L.box(.02,.14,.46,5.135,2.4,.8*s,NERO,0,.19);L.box(.03,.13,.5,5.24,2.545,.8*s,0,0,-1.15);for(const v of[-.27,.27])L.cil(.028,.028,.07,'z',5.12,2.56,.8*s+v,FERRO,8);L.box(.05,.05,.12,5.14,2.29,.8*s,FERRO)}
 L.box(.05,.2,.05,5.12,2.42,.12,FERRO);
 // porta sul fianco sinistro, dietro la camera di combattimento anteriore
 {const z=-W2-.012;L.box(.7,1.72,.024,4.28,1.62,z);L.box(.03,1.76,.04,3.93,1.62,z,FERRO);for(const y of[1.05,1.65,2.2])L.box(.14,.05,.05,3.95,y,z-.012,FERRO);L.box(.16,.035,.05,4.52,1.55,z-.02,FERRO);L.box(.24,.1,.03,4.28,2.2,z-.01,0);L.box(.16,.025,.02,4.28,2.2,z-.028,NERO);L.box(.62,.045,.24,4.28,.46,-W2-.1,FERRO);L.box(.035,.5,.035,4.72,1.6,z-.05,FERRO)}
 // sportelli di manutenzione, feritoie e giunti delle lamiere
 for(const s of[-1,1]){const z=s*(W2+.008);L.box(5.1,.07,.018,2.55,1.02,z);for(const x of[.02,1.62,2.45,3.7,5.1])if(!(s<0&&x>3.6&&x<4.6))L.box(.075,2.27,.016,x,1.51,z);L.box(5.05,.06,.018,2.5,YC-.04,z);L.box(.075,1.6,.016,5.9,1.18,z);
  for(const x of[.62,3.15]){L.box(.5,.42,.02,x,.72,z);L.box(.09,.03,.04,x+.16,.72,z,FERRO)}
  L.box(.2,.09,.03,2.9,2.24,z);L.box(.14,.022,.036,2.9,2.24,z,NERO);if(s>0){L.box(.3,.24,.025,4.2,2.2,z);L.box(.2,.03,.035,4.2,2.2,z,NERO)}
  // arco della ruota
  const R=.74,X=4.98;for(let i=0;i<14;i++){const a=(i+.5)/14*PI;L.box(R*PI/14*1.06,.05,.02,X+Math.cos(a)*R,YB+Math.sin(a)*R,z,0,0,a+PI/2)}
  // mitragliatrice Breda 38 nel giunto sferico
  const xm=1.12;L.cil(.27,.27,.03,'z',xm,2.24,z,NERO,22);{const g=new THREE.TorusGeometry(.27,.028,6,24);g.translate(xm,2.24,z+s*.01);L.geo(g)}{const g=new THREE.SphereGeometry(.17,14,10);g.translate(xm,2.24,s*W2);L.geo(g,FERRO)}L.cil(.045,.04,.34,'z',xm,2.24,s*(W2+.26),FERRO,10);L.cil(.016,.016,.24,'z',xm,2.24,s*(W2+.52),FERRO,8)}
 // tetto: botola quadrata, apertura tonda per il mortaio, piastra degli scarichi
 L.box(.56,.05,.6,1.32,YR+.025,0);L.box(.42,.035,.44,1.32,YR+.06,0);L.cil(.05,.05,.03,'y',1.32,YR+.09,0,FERRO,10);for(const v of[-.2,.2])L.box(.1,.05,.07,1.06,YR+.05,v,FERRO);
 L.cil(.23,.23,.035,'y',1.78,YR+.018,-.56,0,22);L.cil(.19,.19,.012,'y',1.78,YR+.042,-.56,NERO,22);L.cil(.07,.05,.12,'y',.5,YR+.06,.6,FERRO,10);L.cil(.05,.05,.1,'y',.72,YR+.05,.62,FERRO,10);
 // ruote e carrelli, quasi nascosti dalle corazze
 for(const x of[2.75,4.98])for(const s of[-1,1]){L.cil(.45,.45,.1,'z',x,.45,s*.74,FERRO,22);L.cil(.49,.49,.03,'z',x,.45,s*.68,NERO,22)}for(const x of[2.75,4.98])L.cil(.07,.07,1.5,'z',x,.45,0,FERRO,8);L.box(3,.16,1.1,3.86,.52,0,NERO);
 L.box(.3,.12,.12,6.72,.62,0,FERRO);
 L.gira();
 if(contraerea){// versione M43: la vasca circolare della mitragliera Breda da 20/65
  const g=new THREE.CylinderGeometry(1.02,.94,.62,28,1,true);g.translate(0,YR+.31,0);L.geo(g);const h=new THREE.CylinderGeometry(.97,.9,.6,28,1,true);h.scale(-1,1,1);h.translate(0,YR+.31,0);{const n=h.toNonIndexed(),A=n.attributes.position;for(let i=0;i<A.count;i+=3){const a=[0,1,2].map(j=>[A.getX(i+j),A.getY(i+j),A.getZ(i+j)]);L.f(a,[.16,.15,.12],[a[0][0]*2,a[0][1],a[0][2]*2])}}
  const t=new THREE.TorusGeometry(1.03,.035,6,36);t.rotateX(PI/2);t.translate(0,YR+.62,0);L.geo(t);const u=new THREE.TorusGeometry(.985,.025,6,36);u.rotateX(PI/2);u.translate(0,YR+.3,0);L.geo(u)}
 else{// versione M42: il cassone corazzato fra le due bocche dei mortai
  const a=.62,b=.36,c=.5,d=.27,y0=YR,y1=YR+.33,B=[[-a,-b],[a,-b],[a,b],[-a,b]],T=[[-c,-d],[c,-d],[c,d],[-c,d]];for(let i=0;i<4;i++){const j=(i+1)%4;L.f([[B[i][0],y0,B[i][1]],[B[j][0],y0,B[j][1]],[T[j][0],y1,T[j][1]],[T[i][0],y1,T[i][1]]],0,[0,YR,0])}L.f(T.map(p=>[p[0],y1,p[1]]));L.box(.62,.03,.3,0,y1+.015,0);L.box(.2,.1,.02,.57,y0+.17,0,NERO,PI/2)}
 // l'antenna a telaio che gira tutt'attorno al tetto
 {const y=3.52,X=2.5,Z=1.42,r=.45,C=new THREE.CurvePath(),P=[];for(const[cx,cz,a0]of[[X-r,Z-r,0],[-X+r,Z-r,1],[-X+r,-Z+r,2],[X-r,-Z+r,3]])for(let i=0;i<=5;i++){const a=(a0+i/5)*PI/2;P.push(new THREE.Vector3(cx+Math.cos(a)*r,y,cz+Math.sin(a)*r))}const cu=new THREE.CatmullRomCurve3(P,true,'centripetal');L.geo(new THREE.TubeGeometry(cu,72,.022,5,true),FERRO);
  const asta=(a,b,r=.024)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b);L.geo(new THREE.TubeGeometry(new THREE.LineCurve3(A,B),1,r,5),FERRO)};for(const s of[-1,1])for(const x of[-2.05,-.72,.72,2.05]){asta([x*.95,YC+.08,1.12*s],[x,y,Z*s]);asta([x*.95,YR,.82*s],[x*.98,y-.22,1.27*s],.016)}}
 return L}
// chiodature: file di teste tonde lungo i giunti
function chiodi(){const P=[],r=.017,met=(x,y,z,n)=>{const u=Math.abs(n[1])>.9?[1,0,0]:[0,1,0],a=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]],l=ip(...a);for(let i=0;i<3;i++)a[i]/=l;const b=[n[1]*a[2]-n[2]*a[1],n[2]*a[0]-n[0]*a[2],n[0]*a[1]-n[1]*a[0]],Q=[0,1,2,3].map(k=>{const c=Math.cos(k*PI/2)*r,s=Math.sin(k*PI/2)*r;return[x+a[0]*c+b[0]*s,y+a[1]*c+b[1]*s,z+a[2]*c+b[2]*s]}),T=[x+n[0]*r*.8,y+n[1]*r*.8,z+n[2]*r*.8];for(let k=0;k<4;k++)P.push([Q[k],Q[(k+1)%4],T])};
 const riga=(a,b,n,p=.115)=>{const l=ip(b[0]-a[0],b[1]-a[1],b[2]-a[2]),N=Math.max(1,Math.round(l/p));for(let i=0;i<=N;i++){const t=i/N;met(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,n)}};
 for(const s of[-1,1]){const z=s*(W2+.018),n=[0,0,s];riga([0,1.02,z],[5.1,1.02,z],n);riga([0,YC-.04,z],[5,YC-.04,z],n);riga([.05,YB+.05,z],[5.9,YB+.05,z],n,.16);for(const x of[.02,1.62,2.45,3.7,5.1])if(!(s<0&&x>3.6&&x<4.6))riga([x,.45,z],[x,YC-.12,z],n);riga([5.9,.45,z],[5.9,1.9,z],n);
  const m=[Math.cos(.79)*.96,.25,s*Math.sin(.79)*.96];for(const j of[0,1]){const a=muso(j,.02),b=muso(j,.98);riga([a[0]+(j?.02:-.02),a[1],(a[2]+(j?.05:-.05))*s],[b[0]+(j?.02:-.02),b[1],(b[2]+(j?.05:-.05))*s],m)}{const a=muso(0,0),b=muso(1,0);riga([a[0],YS-.05,a[2]*s],[b[0],YS-.05,b[2]*s],m);riga([a[0],YS+.05,a[2]*s],[b[0],YS+.05,b[2]*s],m);const c=muso(0,.97),d=muso(1,.97);riga([c[0]+.01,c[1],c[2]*s],[d[0]+.01,d[1],d[2]*s],m)}
  riga([0,YR,.88*s],[2.12,YR,.88*s],[0,1,0]);riga([2.5,YC,1.15*s],[5,YC,1.15*s],[0,1,0]);riga([.02,YC+.05,1.17*s],[2.35,YC+.05,1.17*s],[0,.74,.67*s])}
 for(const y of[2.2,2.62]){const x=5.155-(y-2.15)*.19;riga([x,y,-1.12],[x,y,1.12],[.98,.18,0])}riga([4.98,YC,-1.1],[4.98,YC,1.1],[0,1,0]);riga([2.12,YR,-.85],[2.12,YR,.85],[0,1,0]);riga([0,YR,-.85],[0,YR,.85],[0,1,0]);riga([5.2,2.17,-1.1],[5.2,2.17,1.1],[0,1,0]);
 const L=new Lamiere();for(const t of P){L.tri(...t)}L.gira();return L}
// tre mimetiche, dalle fotografie: chiazze chiare sullo scuro, macchie grandi sfumate, scaglie con i bordi chiari
function mimetica(k){const n=1024,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d');let r=k*977+5;const R=()=>(r=r*16807%2147483647)/2147483647,V='#6c7450',B='#77603f',S='#cdba8a';
 const macchia=(x,y,a,b,col,sf,rot)=>{const N=9,P=[];for(let i=0;i<N;i++){const t=i/N*6.283,q=.68+R()*.55;P.push([Math.cos(t)*a*q,Math.sin(t)*b*q])}g.fillStyle=col;g.shadowColor=col;g.shadowBlur=sf;for(const dx of[-n,0,n])for(const dy of[-n,0,n]){if(x+dx<-a*2||x+dx>n+a*2||y+dy<-b*2||y+dy>n+b*2)continue;g.save();g.translate(x+dx,y+dy);g.rotate(rot);g.beginPath();for(let i=0;i<N;i++){const p=P[i],q=P[(i+1)%N],m=[(p[0]+q[0])/2,(p[1]+q[1])/2];i?g.quadraticCurveTo(p[0],p[1],m[0],m[1]):g.moveTo(m[0],m[1])}{const p=P[0],q=P[1];g.quadraticCurveTo(p[0],p[1],(p[0]+q[0])/2,(p[1]+q[1])/2)}g.fill();g.restore()}g.shadowBlur=0};
 if(k==0){g.fillStyle=V;g.fillRect(0,0,n,n);for(let i=0;i<26;i++)macchia(R()*n,R()*n,60+R()*70,45+R()*50,B,14,R()*3);for(let j=0;j<8;j++)for(let i=0;i<8;i++)macchia((i+.5*(j%2)+.2+R()*.5)*n/8,(j+.2+R()*.6)*n/8,15+R()*14,20+R()*20,S,4,(R()-.5)*1.2)}
 else if(k==1){g.fillStyle=V;g.fillRect(0,0,n,n);for(let i=0;i<20;i++)macchia(R()*n,R()*n,70+R()*70,70+R()*90,B,26,R()*3);for(let j=0;j<6;j++)for(let i=0;i<6;i++)macchia((i+.5*(j%2)+R()*.6)*n/6,(j+R()*.7)*n/6,24+R()*22,32+R()*34,S,22,(R()-.5)*1.3)}
 else{// scaglie irregolari separate da righe di sabbia
  const P=[];for(let j=0;j<9;j++)for(let i=0;i<9;i++)P.push([(i+.15+R()*.7)/9,(j+.15+R()*.7)/9,R()]);const D=g.createImageData(n,n),A=D.data,h=t=>[parseInt(t.slice(1,3),16),parseInt(t.slice(3,5),16),parseInt(t.slice(5,7),16)],cv=h(V),cb=h(B),cs=h(S),cc=[150,142,98];for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n+.018*Math.sin(y*.049)+.012*Math.sin(x*.0614+y*.0245),v=y/n+.018*Math.sin(x*.043)+.01*Math.sin(y*.0798);let a=9,b=9,q=0;const ci=Math.floor(u*9),cj=Math.floor(v*9);for(let e=-2;e<=2;e++)for(let f=-1;f<=1;f++){const ii=ci+f,jj=cj+e,p=P[((jj%9+9)%9)*9+(ii%9+9)%9],dx=(p[0]+Math.floor(ii/9)-u)*1.35,dy=(p[1]+Math.floor(jj/9)-v)*.8,d=Math.hypot(dx,dy);if(d<a){b=a;a=d;q=p[2]}else if(d<b)b=d}const w=lim((b-a-.006)/.006,0,1),o=q<.42?cv:q<.78?cb:cc,z=(y*n+x)*4;for(let i=0;i<3;i++)A[z+i]=cs[i]+(o[i]-cs[i])*w;A[z+3]=255}g.putImageData(D,0,0)}
 // sporco, colature di ruggine e polvere
 for(let i=0;i<5200;i++){const v=R()<.5?0:255;g.fillStyle=`rgba(${v},${v},${v*.8|0},${R()*.07})`;g.fillRect(R()*n,R()*n,1+R()*3,1+R()*3)}for(let i=0;i<60;i++){const x=R()*n,y=R()*n,l=20+R()*70,q=g.createLinearGradient(0,y,0,y+l);q.addColorStop(0,'rgba(64,34,16,.3)');q.addColorStop(1,'rgba(64,34,16,0)');g.fillStyle=q;g.fillRect(x,y,1.5+R()*2.5,l)}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const MATM=[],matM=k=>MATM[k]??=(()=>{const m=new THREE.MeshPhongMaterial({map:mimetica(k),vertexColors:true,specular:0x1c1c18,shininess:18,side:2});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','if(vMapUv.x>-8.){vec4 tm=texture2D(map,vMapUv);diffuseColor*=tm;}').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.075;')};return m})();
const GG={};
// k: 0-1 versione M42 coi mortai, 2 versione M43 con la mitragliera contraerea
export function creaLittorina(crea,k=0,lite=0){const g=new THREE.Group();g.rotation.order='YZX';const M=matM(k),aa=k==2,sc=GG['s'+aa]??=scafo(aa).fine(),ch=GG.ch??=chiodi().fine(),met=(q,p,om=true)=>{const o=new THREE.Mesh(q,M);o.castShadow=om;o.receiveShadow=true;p.add(o);return o};
 met(sc,g);const riv=met(ch,g,false);
 // torrette del carro M13/40, ridipinte come lo scafo
 GG.t??=(()=>{const c=crea('m13'),U=(q,dy)=>{const L=new Lamiere(),b=q.clone();L.geo(b);if(q.attributes.color){}return L.fine(.3,.2)};let to=null,ca=null;c.torre.children.forEach(o=>{if(o.isMesh)to=o.geometry});c.canna.children.forEach(o=>{if(o.isMesh)ca=o.geometry});to.computeBoundingBox();return{to:U(to),ca:U(ca),y0:to.boundingBox.min.y,b:to.boundingBox,cp:c.canna.position.clone(),boc:c.boc}})();
 // il proiettore sul tetto della torretta
 GG.f??=(()=>{const L=new Lamiere(),b=GG.t.b,y=b.max.y;L.cil(.03,.03,.16,'y',.12,y+.04,-.42,FERRO,8);L.cil(.12,.17,.2,'x',.16,y+.21,-.42,0,16);L.cil(.155,.155,.02,'x',.265,y+.21,-.42,VETRO,16);L.cil(.045,.045,.2,'y',.1,y+.05,.3,FERRO,8);return L.fine()})();
 const tor=s=>{const T=new THREE.Group(),c=new THREE.Group();T.position.set(XT*s,YC-GG.t.y0-.02,ZT*s);c.position.copy(GG.t.cp);T.add(c);g.add(T);met(GG.t.to,T);met(GG.f,T);met(GG.t.ca,c);return[T,c]};
 const[t1,c1]=tor(1),[t2,c2]=tor(-1);t2.rotation.y=PI;let ma=null;
 if(aa){GG.ma??=(()=>{const L=new Lamiere();L.cil(.2,.12,.35,'y',0,.18,0,FERRO);L.box(.7,.14,.14,.05,.5,0,FERRO);L.cil(.03,.022,1.3,'x',1,.53,0,FERRO,8);L.cil(.045,.045,.12,'x',1.66,.53,0,FERRO,8);L.box(.12,.3,.08,.1,.72,0,NERO);L.box(.3,.05,.3,-.35,.3,0,FERRO);return L.fine()})();ma=met(GG.ma,g);ma.position.y=YR+.1}
 return{g,t1,c1,t2,c2,riv,ma}}
// ---------------- ferrovia: binario, traverse, passaggi a livello, paraurti
export function posaBinari({W,L,addSol,quad,suolo,terra,lite}){if(!F.ok)return;const std=W.std,m=W.mats,p={};
 const met=(g,mt,vd=1100,om=false)=>{const o=new THREE.Mesh(g,mt);o.castShadow=om;o.receiveShadow=true;o.userData.vd=vd;W.grp.add(o);return o};
 const striscia=(sez,a,b,v=1,uu)=>{const P=[],U=[],I=[],k=sez.length,N=Math.max(1,Math.ceil((b-a)/3));for(let i=0;i<=N;i++){const s=a+(b-a)*i/N;atF(s,p);sez.forEach(([o,h],j)=>{P.push(p.x-p.tz*o,p.y+h,p.z+p.tx*o);U.push(uu?uu(o):j,s/v)});if(i)for(let j=0;j<k-1;j++){const c=(i-1)*k+j;I.push(c,c+1,c+k,c+1,c+k+1,c+k)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g};
 const pietre=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');let r=31;const R=()=>(r=r*16807%2147483647)/2147483647;g.fillStyle='#6b645b';g.fillRect(0,0,512,512);for(let i=0;i<5200;i++){const v=70+R()*105;g.fillStyle=`rgb(${v*1.05|0},${v|0},${v*.92|0})`;g.beginPath();g.ellipse(R()*512,R()*512,3+R()*6,2+R()*4,R()*3,0,7);g.fill()}for(let i=0;i<900;i++){const v=R();g.fillStyle=`rgba(${70+v*40|0},${48+v*24|0},26,.18)`;g.fillRect(200+R()*112,R()*512,3,6)}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t})();
 const mb=std({map:pietre,color:0xcabfae,side:2}),ma=std({color:0xb9b4aa,side:2,metalness:.4,roughness:.35}),mr=std({color:0x553a2a,side:2}),ml=std({color:0x4a3626}),GA=.72,tr=[];
 let a=-1;const T=[];for(let i=0;i<=F.n;i++){const v=i<F.n&&F.pr[i];if(v&&a<0)a=i;if(!v&&a>=0){T.push([a*2,Math.min(F.len,i*2)]);a=-1}}
 for(const[a,b]of T)for(let s=a;s<b;s+=160){const e=Math.min(b,s+160);{let u=s;while(u<e&&!F.pb[u>>1])u+=2;let w=e;while(w>u&&!F.pb[Math.min(F.n-1,w>>1)])w-=2;if(w>u+2)met(striscia([[-3.5,-1.05],[-1.75,-.15],[1.75,-.15],[3.5,-1.05]],u,w,3.4,o=>(o+3.5)/3.4),mb);}
  const R=[],S=[];for(const o of[-GA,GA]){R.push(striscia([[o-.036,0],[o+.036,0]],s,e));S.push(striscia([[o-.07,-.15],[o-.036,0]],s,e),striscia([[o+.036,0],[o+.07,-.15]],s,e))}met(mergeGeometries(R),ma,1500);met(mergeGeometries(S),mr,400);
  const M=[],mx=new THREE.Matrix4(),q=new THREE.Quaternion(),U=new THREE.Vector3(0,1,0),V=new THREE.Vector3(1,1,1);for(let u=s;u<e;u+=.75){atF(u,p);q.setFromAxisAngle(U,Math.atan2(-p.tz,p.tx));M.push(mx.compose(new THREE.Vector3(p.x,p.y-.13,p.z),q,V).clone())}const I=new THREE.InstancedMesh(new THREE.BoxGeometry(.24,.14,2.5),ml,M.length);M.forEach((x,i)=>I.setMatrixAt(i,x));I.receiveShadow=true;I.userData.vd=lite?160:340;W.grp.add(I)}
 // passaggi a livello: tavolato fra le rotaie e croce di Sant'Andrea
 const PL=[];for(const e of L.grafo.e){if(e.sotto||e.p.every(q=>q[0]<-1450||q[0]>650||q[1]<1200||q[1]>2300))continue;for(let s=0;s<e.l;s+=1){const q=L.suE(e,s,1),v=vicinoF(q.x,q.z);if(v.d<2.3&&F.pr[v.s/2|0]&&!PL.some(o=>Math.abs(o.s-v.s)<9))PL.push({s:v.s,w:e.w,q})}}
 F.PL=PL;const leg=std({color:0x5d4a36}),bia=std({color:0xe9e6dd}),ros=std({color:0xb3221c});
 for(const c of PL){for(const[o,l]of[[0,1.16],[-1.2,.78],[1.2,.78]]){atF(c.s,p);const g=new THREE.BoxGeometry(c.w+2.4,.12,l),b=met(g,leg,300);b.position.set(p.x-p.tz*o,p.y-.075,p.z+p.tx*o);b.rotation.y=Math.atan2(-p.tz,p.tx)}
  for(const s of[-1,1]){const t=c.q,x=t.x+t.tx*6*s-t.tz*(c.w/2+1.2)*s,z=t.z+t.tz*6*s+t.tx*(c.w/2+1.2)*s,y=suolo(x,z),G9=new THREE.Group();const add=(g,mt,yy,rz=0)=>{const o=new THREE.Mesh(g,mt);o.position.y=yy;o.rotation.z=rz;o.castShadow=true;G9.add(o)};add(new THREE.CylinderGeometry(.05,.05,3,7),bia,1.5);for(const r of[.7,-.7]){add(new THREE.BoxGeometry(1.25,.17,.05),bia,2.7,r);add(new THREE.BoxGeometry(.3,.175,.056),ros,2.7,r)}G9.position.set(x,y,z);G9.rotation.y=Math.atan2(t.tx*s,t.tz*s);G9.traverse(o=>o.userData.vd=350);W.grp.add(G9)}}
 // paraurti di traversine e sacchi di sabbia ai due capi
 for(const[s,v]of[[1.5,-1],[F.len-1.5,1]]){atF(s,p);const G9=new THREE.Group(),add=(l,h,w,x,y,z,mt,rz=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(l,h,w),mt);o.position.set(x,y,z);o.rotation.z=rz;o.castShadow=o.receiveShadow=true;G9.add(o)};for(const z of[-.72,.72]){add(.28,1.5,.28,.2,.6,z,ml);add(1.9,.2,.2,1,.5,z,ml,-.68)}add(.3,.36,2.6,0,1.07,0,ros);for(const z of[-.8,0,.8])add(.32,.37,.34,0,1.07,z,bia);G9.position.set(p.x,p.y,p.z);G9.rotation.y=Math.atan2(-p.tz*v,p.tx*v);G9.traverse(o=>o.userData.vd=500);W.grp.add(G9)}
 // niente alberi sulla linea
 {const Z=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<F.n;i+=3)if(F.pr[i])for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const t of W.tronchi?.[(Math.floor(F.x[i]/16)+a)+'|'+(Math.floor(F.z[i]/16)+b)]||[])if(!t.giu&&ip(t.x-F.x[i],t.z-F.z[i])<5.5){t.giu=1;t.a.setMatrixAt(t.i,Z);t.a.instanceMatrix.needsUpdate=true}}
 const q=atF(30,{});L.LU.push({c:'mil',n:'Treni blindati: scalo della stazione',x:q.x+q.tz*4.5,z:q.z-q.tx*4.5,a:0})}
// ---------------- le sei littorine
export function creaBlindati(o){const{L,W,io,C,grp,crea,suolo,terra,ran,puff,fumo,suono,msg,mob,lite,V3,pallottola,vede,pos,proietto,scuoti,ferisci,entra,urti,blocca}=o;
 if(!F.ok)return null;const NC=6,N=[],LM=6.75,GAP=15.2,VM=118/3.6,D0={n:'Littorina blindata Li.Bli. 42',t:'carro',v:118,a:3.2,st:0,hp:9e9,m:39.5,dan:9999,ric:1.5,r:13};
 const p={},p2={},coda=[];let guer=false,fronti=[],tf=0,tm=0,cic=0,tmg=0;
 // posti di combattimento, sempre quelli: tre davanti a Nepi e tre davanti a Civita
 const PARK=()=>{const da=F.ie*2+60,a=vicinoF(-945,2175,da).s,b=vicinoF(-253,1338,da).s;return[a-46,a,a+46,b-46,b,b+46]};let PA=null;
 const posiz=(m,s)=>{const k=4.3;atF(s+k,p);atF(s-k,p2);let dx=p.x-p2.x,dy=p.y-p2.y,dz=p.z-p2.z;const l=ip(dx,dz)||1;m.p.set((p.x+p2.x)/2,(p.y+p2.y)/2,(p.z+p2.z)/2);m.yaw=Math.atan2(-dz,dx);m.pitch=Math.atan2(dy,l);m.roll=0;m.ter=m.p.y;m.s=s;m.g.rotation.set(0,m.yaw,m.pitch)};
 const nuovo=(i,s)=>{const M=creaLittorina(crea,[0,1,2][i%3],lite),m={k:'libli',d:D0,g:M.g,t:'carro',nome:D0.n,hp:D0.hp,hp0:D0.hp,v:0,yaw:0,vy:0,p:M.g.position,st:0,tor:0,alz:0,ric:0,terra:true,pitch:0,roll:0,ruote:[],bin:1,mio:1,fermo:1,fz:io.fz,ai:null,guida:null,i,torre:M.t1,canna:M.c1,M,L:13.5,W:2.42,H:3.2,boc:GG.t.boc,tor2:PI,alz2:0,rin2:0,r2:0,sf:1,tiro:ran(2,7),tg:null,s,v9:0};
  // colpi, urti ed esplosioni non le fanno niente
  Object.defineProperty(m,'rott',{get:()=>undefined,set(){}});grp.add(m.g);posiz(m,s);N.push(m);L.mezzi.push(m);return m};
 {const P=PARK();for(let i=0;i<NC;i++)nuovo(i,P[i])}
 // la littorina guidata da un amico in rete
 const REM=[];const remota=()=>{const M=creaLittorina(crea,0,lite),m={k:'libli',d:D0,g:M.g,t:'carro',nome:D0.n,hp:D0.hp,hp0:D0.hp,v:0,yaw:0,vy:0,p:M.g.position,st:0,tor:0,alz:0,ric:0,terra:true,pitch:0,roll:0,ruote:[],torre:M.t1,canna:M.c1,M,L:13.5,W:2.42,H:3.2,boc:GG.t.boc};REM.push(m);return m};
 // fin dove si può arrivare: i capolinea o l'orlo di un cratere
 let LIM=[LM+2.5,F.len-LM-2.5],nCr=-1;const limiti=()=>{const n=L.atom?.fatti?.length??(L.nelCratere?F.x.reduce((a,x,i)=>i%25?a:a+(L.nelCratere(x,F.z[i],1.12)?1:0),0):0);if(n===nCr)return;nCr=n;let b=[0,0],a=-1;for(let i=0;i<=F.n;i++){const v=i<F.n&&!L.nelCratere?.(F.x[i],F.z[i],1.12);if(v&&a<0)a=i;if(!v&&a>=0){if(i-a>b[1]-b[0])b=[a,i];a=-1}}LIM=[b[0]*2+LM+2.5,b[1]*2-LM-4];F.rotta=LIM[1]-LIM[0]<120};
 const fila=()=>N.slice().sort((a,b)=>a.s-b.s);
 // ---- dove devono stare: in guerra dietro ai fronti vivi, in pace ai loro posti
 const mete=()=>{const Q=fila();let G=(PA??=PARK()).slice();fronti=[];if(L.guerra){for(const f of L.fronti||[])if(L.fronteVivo?.(f)){const v=vicinoF(f.cx,f.cz,F.ie*2+60);if(v.d<620)fronti.push({f,s:v.s})}fronti.sort((a,b)=>a.s-b.s)}
  // non se ne vanno: chi ha vicino il capo a piedi resta fermo, e quella che lui ha appena lasciato lo aspetta dov'è
  if(!io.in?.bin){const P=pos();Q.forEach((m,i)=>{const d=ip(m.p.x-P.x,m.p.z-P.z);if(m.lasc&&d>500)m.lasc=0;if(d<70||m.lasc){G[i]=m.s;m.v9*=.5}})}
  G=G.map(v=>lim(v,LIM[0],LIM[1]));const gi=Q.findIndex(m=>m.guida===io);
  if(gi>=0){const c=Q[gi],avanti=c.v9*1.5+(c.sp9||0)*70;for(let i=gi+1;i<NC;i++)G[i]=Math.max(G[i],c.s+Math.max(0,avanti)+GAP*(i-gi)+4);for(let i=gi-1;i>=0;i--)G[i]=Math.min(G[i],c.s+Math.min(0,avanti)-GAP*(gi-i)-4)}
  for(let i=NC-1,mx=LIM[1];i>=0;i--){if(i===gi){mx=Q[i].s-GAP;continue}G[i]=Math.min(G[i],mx);mx=G[i]-GAP}for(let i=0,mn=LIM[0];i<NC;i++){if(i===gi){mn=Q[i].s+GAP;continue}if(G[i]<mn)G[i]=mn;mn=G[i]+GAP}
  Q.forEach((m,i)=>m.meta=G[i])};
 const avanza=(m,dt,vl)=>{// non si passa attraverso la littorina davanti
  let a=LIM[0],b=LIM[1];for(const q of N)if(q!==m){if(q.s>m.s)b=Math.min(b,q.s-GAP+1);else a=Math.max(a,q.s+GAP-1)}const s0=m.s;let s=m.s+m.v9*dt;if(s>b){s=Math.max(Math.min(s0,b),b);if(s0>b)s=s0;if(m.v9>0)m.v9=0}if(s<a){s=s0<a?s0:a;if(m.v9<0)m.v9=0}posiz(m,s);m.v=m.v9};
 // chi sta sui binari viene travolto
 const travolge=m=>{if(Math.abs(m.v9)<1.5)return;const c=Math.cos(m.yaw),s=-Math.sin(m.yaw);for(const q of L.mezzi.slice()){if(q.bin||q.guida===io||q.plo||q.t=='eli'||q.t=='aereo'||q.rott)continue;const dx=q.p.x-m.p.x,dz=q.p.z-m.p.z,u=dx*c+dz*s,w=-dx*s+dz*c;if(Math.abs(u)<m.L/2+q.L/2*.8&&Math.abs(w)<m.W/2+q.W/2&&Math.abs(q.p.y-m.p.y)<3){const nem=q.fz>=0&&L.al(q.fz)!==L.al(io.fz);if(nem||q.ai&&Math.abs(m.v9)>7&&m.guida===io)L.mgColpisci9(q,9999,m.guida===io?io:m);else{const k=Math.sign(w)||1;q.p.x+=-s*k*.35;q.p.z+=c*k*.35;if(q.ai?.e)q.ai.fuori=2}}}
  if(Math.abs(m.v9)>3)for(const n of L.omini){if(n===io||n.hp<=0||n.in||n.via)continue;const dx=n.x-m.p.x,dz=n.z-m.p.z,u=dx*c+dz*s,w=-dx*s+dz*c;if(Math.abs(u)<m.L/2+.3&&Math.abs(w)<m.W/2+.2&&Math.abs(n.y-m.p.y)<2.4){if(n.plo||n.fz===io.fz){const k=Math.sign(w)||1;n.x+=-s*k*.5;n.z+=c*k*.5}else ferisci(n,Math.abs(m.v9)*14,m.guida)}}};
 // ---- comandi del capo: avanti è sempre dalla parte dove sta guardando quando riparte
 const guida=(m,th,fr,dt)=>{if(Math.abs(m.v9)<.4&&th){const w=ang(L.cy-m.yaw);if(Math.abs(Math.cos(w))>.12)m.sf=(Math.cos(w)>0?1:-1)}const a=th*m.sf,v=m.v9;if(Math.sign(a)!==Math.sign(m.sp9||0))tf=0;m.sp9=a;if(a){m.v9+=Math.sign(a)*Math.sign(v)<0?a*9*dt:a*D0.a*(1-Math.min(1,(v/VM)**2))*dt}else m.v9-=Math.sign(v)*Math.min(Math.abs(v),1.1*dt);if(fr)m.v9-=Math.sign(m.v9)*Math.min(Math.abs(m.v9),9*dt);avanza(m,dt);travolge(m);
  // le due torrette seguono lo sguardo, il pezzo coperto dall'altra torretta tace
  m.ric=Math.max(0,m.ric-dt);const w=ang(L.cy-m.yaw),al=lim(L.cp+.05-m.pitch*Math.cos(w),-.2,.6);m.tor+=lim(ang(w-m.tor),-2.4*dt,2.4*dt);m.tor2+=lim(ang(w-m.tor2),-2.4*dt,2.4*dt);m.alz+=(al-m.alz)*Math.min(1,dt*8);m.alz2=m.alz};
 const boccaT=(m,q)=>{const t=q?m.M.t2:m.M.t1,c=q?m.M.c2:m.M.c1,a=m.yaw+(q?m.tor2:m.tor),e=(q?m.alz2:m.alz)+m.pitch*Math.cos(q?m.tor2:m.tor),yc=Math.cos(m.yaw),ys=-Math.sin(m.yaw),l=m.boc+GG.t.cp.x,cc=Math.cos(a),s=-Math.sin(a);return{o:V3(m.p.x+yc*t.position.x-ys*t.position.z+cc*l*Math.cos(e),m.p.y+t.position.y+GG.t.cp.y+Math.sin(e)*l+Math.sin(m.pitch)*t.position.x,m.p.z+ys*t.position.x+yc*t.position.z+s*l*Math.cos(e)),d:V3(cc*Math.cos(e),Math.sin(e),s*Math.cos(e))}};
 const libero=(m,q)=>{const a=q?m.tor2:m.tor;return q?Math.cos(a)<.9:Math.cos(a)>-.9};
 const colpo=(m,q,chi,ds)=>{const{o,d}=boccaT(m,q);if(ds)d.x+=ran(-ds,ds),d.z+=ran(-ds,ds),d.normalize();if(q)m.r2=.24;else m.rin2=.24;for(let i=0;i<10;i++)puff(o.x+d.x*i*.3,o.y+d.y*i*.3,o.z+d.z*i*.3,{vx:d.x*8,vy:d.y*8,vz:d.z*8,T:ran(.1,.26),s:1.1,s2:3,c:[1,.75,.3],a:1,add:.9});fumo(o.x,o.y,o.z,5,.7,[.6,.58,.55],2,1.6);suono('cannone',ip(o.x-C.position.x,o.z-C.position.z),chi===io?9:5);const g=chi===io;proietto({o,v:d.multiplyScalar(g?230:200),t:0,r:g?13:9,dan:g?9999:420,chi,io:m,g:4,sup:g,blin:g?1:0})};
 const spara=m=>{if(m.ric>0)return;m.ric=.25;scuoti(.5);const a=libero(m,0),b=libero(m,1);if(a)colpo(m,0,io);if(b)coda.push({t:a?.12:0,f:()=>m.guida===io&&colpo(m,1,io)})};
 // ---- la cannonata del capo: un macello. Tutto quello che c'è attorno salta in aria, e almeno venti carri anche lontano
 const nemM=m=>L.al(m.fz)!==L.al(io.fz);let ult=-9,ora=0;
 const macello=q=>{const vicino9=ora-ult<.6;if(!vicino9)ult=ora;const x=q.x,y=q.y,z=q.z,R=vicino9?120:330;
  // tre lampi, l'onda d'urto e una colonna di fumo
  for(let k=0;k<(vicino9?1:3);k++)coda.push({t:k*.09,f:()=>{const a=ran(0,6.28),r=k*9;L.boom(x+Math.cos(a)*r,y+.5,z+Math.sin(a)*r,k?16:20,9999,io)}});
  if(!vicino9){for(let i=0;i<(lite?26:54);i++){const a=i/(lite?26:54)*6.283,c=Math.cos(a),s=Math.sin(a);puff(x+c*8,y+1.5,z+s*8,{vx:c*88,vy:3,vz:s*88,T:1.7,s:9,s2:30,c:[.62,.54,.42],a:.6,d:.97})}for(let i=0;i<4;i++)puff(x+ran(-9,9),y+9+i*7,z+ran(-9,9),{vx:0,vy:12,vz:0,T:ran(.5,1.1),s:26,s2:74,c:[1,ran(.55,.8),.25],a:.95,add:.95,d:.97});for(let i=0;i<(lite?14:30);i++){const a=ran(0,6.283),v=ran(12,44);puff(x+Math.cos(a)*6,y+3,z+Math.sin(a)*6,{vx:Math.cos(a)*v,vy:ran(10,46),vz:Math.sin(a)*v,T:ran(.9,2.1),s:ran(5,9),s2:ran(18,30),c:i%3?[1,ran(.4,.7),.12]:[.2,.18,.16],a:.9,add:i%3?.8:0,d:.95,g:7})}for(let i=0;i<(lite?16:34);i++)puff(x+ran(-6,6),y+2+i*1.6,z+ran(-6,6),{vx:ran(-3,3),vy:16+i*1.7,vz:ran(-3,3),T:ran(4,8),s:12+i*.4,s2:36+i*1.1,c:i<9?[1,.5,.14]:[.2,.18,.165],a:.85,add:i<9?.6:0,d:.985});for(let i=0;i<(lite?4:7);i++){const a=i*1.05+ran(0,.6),r=ran(17,42);coda.push({t:.12+i*.07,f:()=>{const X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;L.voragine?.(X,Z,suolo(X,Z));L.boom(X,suolo(X,Z)+.6,Z,8,900,io)}})}scuoti(1.1)}
  // bersagli nemici, dal più vicino al più lontano
  const V=[];if(L.guerra&&L.es?.masse)for(const m of L.es.masse)if(nemM(m))for(const k of m.car)if(!k.mor)V.push({d:ip(k.x-x,k.z-z),x:k.x,y:k.y,z:k.z,k});
  for(const m of L.mezzi)if(!m.bin&&!m.rott&&m.guida!==io&&!m.plo&&(m.fz>=0&&nemM(m)&&(L.guerra||L.ost[m.fz]>0)||m.pol&&(L.pol?.st||0)>0))V.push({d:ip(m.p.x-x,m.p.z-z),x:m.p.x,y:m.p.y,z:m.p.z,m});
  V.sort((a,b)=>a.d-b.d);let n=0;V.forEach((v,i)=>{if(v.d>R&&(i>=24||v.d>3200))return;n++;coda.push({t:.1+Math.min(2.4,v.d/210)+ran(0,.12),f:()=>{if(v.k){if(v.k.mor)return;L.es.boom(v.k.x,v.k.y,v.k.z,1,io)}else if(L.mezzi.includes(v.m))L.mgColpisci9(v.m,99999,io);if(v.d<500)L.voragine?.(v.x,v.z,suolo(v.x,v.z))}})});
  for(const e of L.omini.slice()){if(e===io||e.plo||e.hp<=0||e.in||e.via||!(e.fz>=0&&nemM(e)&&(L.guerra||L.ost[e.fz]>0)))continue;const d=ip(e.x-x,e.z-z);if(d<R)coda.push({t:.1+d/210,f:()=>ferisci(e,9999,io)})}
  if(L.guerra){coda.push({t:.25,f:()=>L.F?.scoppio?.(x,y,z,R*.55)});/* i carri che mancano per arrivare a venti saltano nelle retrovie nemiche */const f=fronti.length?fronti.reduce((a,b)=>ip(a.f.cx-x,a.f.cz-z)<ip(b.f.cx-x,b.f.cz-z)?a:b).f:(L.fronti||[]).find(f=>L.fronteVivo?.(f));if(f){const a=f.lati.find(q=>L.al(q.fz)!==L.al(io.fz))||f.lati[1];for(let i=n;i<20;i++)coda.push({t:.4+(i-n)*.13+ran(0,.1),f:()=>{const u=ran(-150,150),v=ran(20,240),X=a.x-a.uz*u-a.ux*v,Z=a.z+a.ux*u-a.uz*v,Y=suolo(X,Z);for(let j=0;j<8;j++)puff(X,Y+1,Z,{vx:ran(-6,6),vy:ran(3,11),vz:ran(-6,6),T:ran(.4,.9),s:2.5,s2:7,c:[1,ran(.4,.7),.15],a:.9,add:.8});fumo(X,Y+2,Z,5,2.4,[.15,.14,.13],3,4);suono('boom',ip(X-C.position.x,Z-C.position.z),5);if(L.st)L.es.giu(a.fz,1);else if(L.perdite&&a.fz!==1&&!L.arresi?.[a.fz])L.perdite[a.fz]+=2}})}}};
 // ---- le littorine senza il capo: vanno al fronte, puntano e sparano
 const cerca=m=>{let b=null,bd=560;const pr=(x,y,z,k=1)=>{const d=ip(x-m.p.x,z-m.p.z)*k;if(d<bd){bd=d;b={x,y,z}}};if(L.es?.masse)for(const q of L.es.masse)if(nemM(q))for(const k of q.car)if(!k.mor&&Math.random()<.3)pr(k.x,k.y+1.2,k.z,ran(.6,1.3));for(const q of L.mezzi)if(!q.rott&&!q.bin&&q.fz>=0&&nemM(q))pr(q.p.x,q.p.y+1.2,q.p.z,.8);for(const n of L.omini)if(n.hp>0&&!n.via&&!n.in&&n.fz>=0&&nemM(n))pr(n.x,n.y+1,n.z,1.15);return b};
 const sola=(m,dt,vic)=>{const e=m.meta-m.s,vo=lim(e*.45,-24,24),vm=N.some(q=>q.guida===io)?Math.max(22,Math.abs(io.in?.v9||0)+4):22,v=lim(vo,-vm,vm);m.v9+=lim((Math.abs(e)<1?0:v)-m.v9,-3.5*dt,3.5*dt)*(vm>22?3:1);avanza(m,dt);if(vic)travolge(m);
  m.ric=Math.max(0,m.ric-dt);let w1=0,w2=PI,al=0;if(L.guerra&&vic){m.tiro-=dt;if((m.tc=(m.tc||0)-dt)<=0){m.tc=ran(.7,1.3);m.tg=cerca(m)}const T=m.tg;if(T){const dx=T.x-m.p.x,dz=T.z-m.p.z,d=ip(dx,dz);w1=w2=ang(Math.atan2(-dz,dx)-m.yaw);al=lim(Math.atan2(T.y-m.p.y-3+d*d*4/(2*200*200),d),-.2,.5);if(m.tiro<=0){const q=libero(m,0)&&Math.abs(ang(w1-m.tor))<.06?0:libero(m,1)&&Math.abs(ang(w2-m.tor2))<.06?1:-1;if(q>=0){m.tiro=ran(2.6,5.5);const b=boccaT(m,q);if(vede(b.o,{x:T.x,y:T.y+.6,z:T.z}))colpo(m,q,m,.012);else m.tiro=1}}}}
  m.tor+=lim(ang(w1-m.tor),-1.1*dt,1.1*dt);m.tor2+=lim(ang(w2-m.tor2),-1.1*dt,1.1*dt);m.alz+=(al-m.alz)*Math.min(1,dt*3);m.alz2=m.alz};
 // le quattro mitragliatrici dei fianchi sparano da sole sui nemici a portata
 const raffica=(m,O,X,Y,Z,dan,chi)=>{const D=ip(X-O.x,Z-O.z)||1,e=.016,d=V3(X-O.x+ran(-e,e)*D,Y-O.y+ran(-e,e)*D,Z-O.z+ran(-e,e)*D).normalize();const h=pallottola(O,d,420,dan,chi,m);if(L.guerra)L.F?.sparo?.(O.x,O.y,O.z,d.x,d.y,d.z,h.t+.4,.6);puff(O.x+d.x*.3,O.y+d.y*.3,O.z+d.z*.3,{T:.06,s:.3,s2:.7,c:[1,.8,.4],a:1,add:1});if((m.gt=(m.gt||0)+1)%2)for(let i=0;i<3;i++){const v=170;puff(O.x+d.x*(2+i*1.1),O.y+d.y*(2+i*1.1),O.z+d.z*(2+i*1.1),{vx:d.x*v,vy:d.y*v,vz:d.z*v,T:Math.min(1.3,h.t/v),s:.16,s2:.3,c:[1,.72,.25],a:1,add:1,d:1})}};
 const mitraglia=m=>{const c=Math.cos(m.yaw),s=-Math.sin(m.yaw),mio=m.guida===io;m.gi=(m.gi||0)+1;m.mt??=[null,null,null,null];let n=0;
  // ogni canna cerca il suo nemico dalla sua parte: uomini, camion, carri
  if(m.gi%7==1){const V=[];const pr=(x,y,z,o,k=1)=>{const dx=x-m.p.x,dz=z-m.p.z,d=ip(dx,dz);if(d<390)V.push({d,g:d*k,a:dx*c+dz*s,w:-dx*s+dz*c,x,y,z,o})};
   for(const q of L.omini)if(q!==io&&!q.plo&&q.hp>0&&!q.via&&!q.in&&q.fz>=0&&nemM(q)&&(L.guerra||L.ost[q.fz]>0))pr(q.x,q.y+1.1,q.z,q);
   if(L.guerra&&L.st&&L.es?.masse)for(const M of L.es.masse)if(nemM(M)){for(const q of M.uom||[])if(!q.K?.giu)pr(q.x,q.y+1.1,q.z,null);for(const k of M.car)if(!k.mor)pr(k.x,k.y+1.3,k.z,null,2.2)}
   if(L.guerra)for(const q of L.mezzi)if(!q.bin&&!q.rott&&q.fz>=0&&nemM(q))pr(q.p.x,q.p.y+1.2,q.p.z,null,q.t=='carro'?2.2:1);
   V.sort((a,b)=>a.g-b.g);for(let i=0;i<4;i++){const l=i&1?1:-1,u=i&2?1.12:-1.12,K=V.filter(v=>v.w*l>1&&Math.abs(v.a-u)<Math.abs(v.w)*5);m.mt[i]=K[Math.min(K.length-1,Math.floor(Math.random()*4))]||null}}
  for(let i=0;i<4;i++){const T=m.mt[i],l=i&1?1:-1,u=i&2?1.12:-1.12;if(!T||(m.gi+i*5)%23>15)continue;if(T.o&&(T.o.hp<=0||T.o.via)){m.mt[i]=null;continue}const O=V3(m.p.x+c*u-s*l*1.95,m.p.y+2.24,m.p.z+s*u+c*l*1.95);raffica(m,O,T.o?T.o.x:T.x,T.o?T.o.y+1.1:T.y,T.o?T.o.z:T.z,mio?60:18,m);n++}
  // tenendo premuto il fuoco, insieme ai cannoni sparano anche le mitragliatrici delle due torrette
  if(mio?m.fu9:L.guerra&&m.tg&&m.gi%30<16&&Math.abs(ang(Math.atan2(-(m.tg.z-m.p.z),m.tg.x-m.p.x)-m.yaw-m.tor))<.08)for(const q of[0,1])if(libero(m,q)){const{o,d}=boccaT(m,q);const k=V3(o.x-d.x*.9,o.y+.1,o.z-d.z*.9);raffica(m,k,k.x+d.x*160,k.y+d.y*160+.4,k.z+d.z*160,mio?60:18,mio?io:m);n++}
  if(n&&m.gi%2)suono('mitra',ip(m.p.x-C.position.x,m.p.z-C.position.z),1.3)};
 const passo=dt=>{ora+=dt;cic+=dt;for(let i=coda.length-1;i>=0;i--)coda[i].t-=dt;for(let i=0,n=0;i<coda.length&&n<5;)if(coda[i].t<=0){const c=coda.splice(i,1)[0];n++;try{c.f()}catch(e){console.error('blindati',e)}}else i++;
  if((tf-=dt)<=0){tf=.35;limiti();mete()}for(let i=REM.length-1;i>=0;i--){const m=REM[i];if(!m.g.parent){REM.splice(i,1);continue}m.M.t2.rotation.y=m.tor;m.M.c2.rotation.z=m.alz}if(F.rotta){for(const m of N)if(m.guida!==io){m.g.visible=false;const i=L.mezzi.indexOf(m);if(i>=0)L.mezzi.splice(i,1)}return}const P=pos();tmg-=dt;const mg=tmg<=0;if(mg)tmg=.1;
  for(const m of N){if(!L.mezzi.includes(m))L.mezzi.push(m);m.hp=m.hp0;m.fz=io.fz;const d=ip(m.p.x-P.x,m.p.z-P.z),vic=d<1100;if(m.guida===io&&io.in!==m){m.guida=null;m.sp9=0}if(m.guida===io){for(const q of N)q.lasc=0;m.lasc=1}else m.fu9=0;if(m.guida!==io)sola(m,dt,vic);if(mg&&d<700&&(L.guerra||m.guida===io))mitraglia(m);
   if(!F.rotta){const dc=ip(m.p.x-C.position.x,m.p.y-C.position.y,m.p.z-C.position.z)/(L.zoom?2.5:1);m.g.visible=dc<2600||m.guida===io;m.M.riv.visible=dc<(lite?28:70)}
   m.r2=Math.max(0,m.r2-dt*.7);m.M.t2.rotation.y=m.tor2;m.M.c2.rotation.z=m.alz2;m.M.c2.position.x=GG.t.cp.x-m.r2;if(m.M.ma){m.M.ma.rotation.y=m.tor}
   if(Math.abs(m.v9)>1&&vic&&Math.random()<dt*7){const c=Math.cos(m.yaw),s=-Math.sin(m.yaw);puff(m.p.x+c*.6,m.p.y+3.3,m.p.z+s*.6,{vy:1.4,T:ran(.7,1.5),s:.3,s2:1.3,c:[.2,.19,.18],a:.4})}}};
 // ---- I: si sale subito sulla littorina più vicina al fronte (in pace, sulla più vicina a te)
 const sali=()=>{if(F.rotta)return msg('Ferrovia distrutta','La linea del fronte è finita nel cratere.',4);if(io.in?.bin)return msg('Sei già a bordo',mob?'Leva avanti e indietro per muoverti, tieni premuto Fuoco per cannoni e mitragliatrici insieme.':'W avanti, S indietro, clic tenuto premuto per cannoni e mitragliatrici insieme.',3);if(io.hp<=0)return;const f=L.guerra&&fronti.length?fronti[(sali.k=((sali.k??-1)+1))%fronti.length]:null,P=pos();let b=null,bd=1e9;for(const m of N){const d=f?Math.abs(m.s-f.s):ip(m.p.x-P.x,m.p.z-P.z);if(d<bd){bd=d;b=m}}
  if(!b)return;L.vai({x:b.p.x,z:b.p.z,y:b.p.y,a:f?Math.atan2(-(f.f.cz-b.p.z),f.f.cx-b.p.x):b.yaw});if(!L.mezzi.includes(b))L.mezzi.push(b);const c9=L.cy;entra(b);L.cy=c9;b.v9=0;b.sf=1;b.tor=ang(L.cy-b.yaw);b.tor2=b.tor;L.dist=null;blocca?.();msg(D0.n,mob?'Leva avanti e indietro per correre sui binari, trascina per puntare i due cannoni, tieni premuto Fuoco per cannoni e mitragliatrici insieme.':'W e S per correre sui binari, mouse per puntare i due cannoni, clic tenuto premuto per cannoni e mitragliatrici insieme, E per scendere.',6)};
 return{N,passo,remota,guida,spara,macello,sali,F,PARK,dist:(x,z)=>vicinoF(x,z).d,get lim(){return LIM},get fronti(){return fronti},coda,mete}}
