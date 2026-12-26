// Case vere: pianta da OpenStreetMap, alzate con facciate, tetti e mura.
import * as THREE from 'three';
import {hAt,vicSt,nearestS,rng,clamp,STATIONS,BORGO,inBorgo,inAccesso,STAZ} from './geo.js';
import {R,obb,areaS,inPoly} from './real.js';
import {roofG} from './monuments.js';
// centri antichi: x, z, raggio x, raggio z, quota di case in tufo a vista
const OLD=[[-2230,2820,480,170,.42],[-430,1890,330,125,.55],[2900,-2350,360,190,.22]];
const PAL=[[0xf0cf9a,0xe9b98c,0xf3e2c0,0xdba679,0xead2a6],[0xe8906a,0xf0dcc0,0xe9b45c,0xd98b86,0xefe8da,0xe8bb98,0xf0d79a,0xcfc3b2,0xf3ebdc,0xe7a77c],[0xf2b56e,0xf3dcae,0xeeb98a,0xf7ecd2,0xe7a06a,0xf4e6cf]],NEW=[0xf6efe0,0xf1e2c6,0xd98f68,0xeed9b8,0xcf7f58,0xf4e9dc,0xe9d3b6,0xe0a27c,0xf3e6c8,0xc98a6a];
export function buildTowns({std,grp,W,TX}){
 const r=rng(5),B={},rot={basilica:0,duomo:0},F={},pick=a=>a[r()*a.length|0];
 for(const f of[1,2,3,4])for(const s of[0,1]){const t=TX.facade(f,s,f*2+s+3);const m=F[f+'|'+s]=std({map:t.map,emissiveMap:t.em,emissive:0xffffff,emissiveIntensity:.05,vertexColors:true});W.wins.push(m)}
 F.ind=std({map:TX.concrete(),vertexColors:true});F.roof=std({map:TX.tiles(),vertexColors:true});F.piatto=std({map:TX.concrete(),vertexColors:true,color:0xc9a58c});F.ch=std({map:TX.plaster(),vertexColors:true});F.mura=std({map:TX.tufa([134,110,86],37),vertexColors:true,side:2});
 let cur=null;W.edifici=[];W.fissi=[];W.lotti={};
 const add=(k,x,z,pos,nor,uv,c)=>{const key=k+'#'+Math.floor(x/420)+'#'+Math.floor(z/420),o=B[key]??={k,p:[],n:[],u:[],c:[]};if(cur)cur.parti.push([key,o.p.length/3,pos.length/3]);for(const v of pos)o.p.push(v);for(const v of nor)o.n.push(v);for(const v of uv)o.u.push(v);for(let i=0;i<pos.length/3;i++)o.c.push(c.r,c.g,c.b)};
 const addG=(k,x,z,g,c)=>{if(g.index)g=g.toNonIndexed();add(k,x,z,g.attributes.position.array,g.attributes.normal.array,g.attributes.uv.array,c)};
 const face=(o,t)=>{const s=((t[0]-o.x)*o.c+(t[1]-o.z)*o.s)<0?-1:1;return Math.atan2(o.c*s,o.s*s)};
 let n=0;const LIGHT=new THREE.Color(0xd8cfbf),DARK=new THREE.Color(0x2b2825);
 // le schiere disegnate come un blocco unico tornano case singole, ognuna con altezza e colore suoi
 const SRC=[];for(const b of R.b){const A=Math.abs(areaS(b.p)),old=OLD.some(q=>((b.x-q[0])/q[2])**2+((b.z-q[1])/q[3])**2<1);if(!old||b.n||A<150||/church|cathedral|chapel|monastery/.test(b.k)){SRC.push(b);continue}const o=obb(b.p);if(A/o.A<.7||o.L<15||o.W>24){SRC.push(b);continue}const n=Math.max(2,Math.round(o.L/(8+r()*3)));let e=-o.L/2;for(let i=0;i<n;i++){const f=i==n-1?o.L/2:e+o.L/n*(.85+r()*.3),W=o.W/2*(A/o.A>.92?1:.95),ju=(r()-.5)*.7,P=[[e,-W+ju],[f,-W+ju],[f,W],[e,W]].map(([u,v])=>[o.x+u*o.c-v*o.s,o.z+u*o.s+v*o.c]);SRC.push({p:P,n:'',k:'yes',f:0,x:P.reduce((a,v)=>a+v[0],0)/4,z:P.reduce((a,v)=>a+v[1],0)/4,ax:[o.c,o.s]});e=f}}
 // borgo di Castel Sant'Elia: isolati fitti tra i vicoli, case strette addossate
 {const seg=(x,z,W)=>R.roads.some(q=>{for(let i=1;i<q.p.length;i++){const a=q.p[i-1],b=q.p[i];if(Math.min(a[0],b[0])>x+12||Math.max(a[0],b[0])<x-12||Math.min(a[1],b[1])>z+12||Math.max(a[1],b[1])<z-12)continue;const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);if(Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<W+Math.min(q.w,5)/2)return true}return false}),have=R.b.filter(b=>b.x>-620&&b.x<-300&&b.z>1820&&b.z<2010);
  BORGO.forEach((P,n)=>{const an=n?.05:.09,c=Math.cos(an),s=Math.sin(an),cx=n?-440:-480,cz=n?1880:1946,W=8.6,D=9.4;for(let j=-9;j<9;j++)for(let i=-20;i<21;i++){const alley=n?(j%2?1.5:0):0,u=i*W+(Math.floor(i/3))*2.4+(j%2?3:0),v=j*D+Math.floor(j/2)*3.4+alley,x=cx+u*c-v*s,z=cz+u*s+v*c;if(!inPoly(P,x,z)||r()<.05||W2(x,z))continue;const w=W*(.92+r()*.12),d=D*(.92+r()*.16),Q=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([a,b])=>[x+a*c-b*s,z+a*s+b*c]);if(seg(x,z,3.7)||have.some(b=>Math.hypot(b.x-x,b.z-z)<7||inPoly(b.p,x,z)||Q.some(q=>inPoly(b.p,q[0],q[1]))))continue;const tr=r()<.5;SRC.push({p:Q,n:'',k:'yes',f:n?(r()<.5?2:3):(r()<.35?2:r()<.8?3:4),x,z,ax:tr?[c,s]:[-s,c],bg:1})}})}
 function W2(x,z){return Math.hypot(x+528,z-1965)<17||x<-549&&z>1905}
 for(const b of SRC){cur=null;const A=Math.abs(areaS(b.p));if(A<14)continue;const o=obb(b.p);if(b.ax&&Math.abs(o.c*b.ax[0]+o.s*b.ax[1])<.7){[o.L,o.W]=[o.W,o.L];[o.c,o.s]=[-o.s,o.c]}
  if(/Basilica di Sant'Elia/.test(b.n)){rot.basilica=face(o,[-345,1968]);W.fissi.push(b.p);continue}
  if(/Santa Maria Maggiore/.test(b.n)){rot.duomo=face(o,[2860,-2300]);W.fissi.push(b.p);continue}
  if(/Rocca dei Borgia|Mastio|Acquedotto/.test(b.n)||Math.hypot(o.x-2600,o.z+2330)<45&&A>2500||W.near(b.x,b.z)&&A<3000){if(b.n||A>2500)W.fissi.push(b.p);continue}
  // si toglie solo ciò che sta sui binari
  const t=nearestS(b.x,b.z);let dm=1e9;if(t.d<90)for(const v of b.p)dm=Math.min(dm,nearestS(v[0],v[1]).d);if(dm<(vicSt(t,125)?13:15)||t.d<14||inAccesso(b.x,b.z,4))continue;
  let ol=-1;OLD.forEach((q,i)=>{if(((b.x-q[0])/q[2])**2+((b.z-q[1])/q[3])**2<1)ol=i});
  const ch=/church|cathedral|chapel|basilica|monastery/.test(b.k)||/Chiesa|^San |^Santa |Basilica|Monastero/.test(b.n),ind=!ch&&(/industrial|warehouse|retail|commercial|supermarket|greenhouse/.test(b.k)||(A>1100||A>420&&b.x>1350&&b.x<2500&&b.z>-1500&&b.z<950)&&ol<0);
  let lo=1e9,hi=-1e9;for(const v of b.p){const h=hAt(v[0],v[1]);lo=Math.min(lo,h);hi=Math.max(hi,h)}
  let f=b.f||(A<38?1:ol>=0?(r()<.3?2:r()<.75?3:4):A>240?(r()<.5?4:3):r()<.65?2:3);f=clamp(f,1,4);const tuf=ol==1?(r()<(b.bg||inBorgo(b.x,b.z)>=0?.5:.1)?1:0):ol>=0&&r()<OLD[ol][4]?1:0;
  let H=ch?clamp(6+Math.sqrt(A)*.28,8,15):ind?7.5:f*3.05+r()*.5;if(!ch&&A<38)H=2.9;
  const base=lo-1.5,top=Math.min(hi,lo+3)+H,k=ch?'ch':ind?'ind':f+'|'+tuf,c=new THREE.Color(ind?0xe4e0d8:tuf?pick([0xffffff,0xe9d2b4,0xd8c0a0]):ch?pick([0xf6ead0,0xf2dcb0,0xffffff]):ol>=0?pick(PAL[ol]):pick(NEW));
  cur={p:b.p,x:b.x,z:b.z,top:top+(ind?0:.6),lo,H,A,ch,ind,ol,parti:[],hp:Math.min(480,45+A*.75)};W.edifici.push(cur);
  if(/Santa Maria Assunta/.test(b.n)&&b.x<-2300)c.set(0xd8ad86);
  const p=areaS(b.p)>0?b.p:b.p.slice().reverse(),P=[],N=[],U=[];
  for(let i=0;i<p.length;i++){const a=p[i],d=p[(i+1)%p.length],dx=d[0]-a[0],dz=d[1]-a[1],l=Math.hypot(dx,dz);if(l<.05)continue;const nx=dz/l,nz=-dx/l;let u0=0,u1=l,v1=top-base;const plain=ch||ind;if(!plain){const m=Math.round(l/2.6);if(m){u0=(r()*4|0)*.25;u1=u0+m*.25}else{u0=.002;u1=.02}v1=1}
   const q=(ya,yb,va,vb)=>{P.push(a[0],ya,a[1],a[0],yb,a[1],d[0],yb,d[1],a[0],ya,a[1],d[0],yb,d[1],d[0],ya,d[1]);for(let j=0;j<6;j++)N.push(nx,0,nz);U.push(u0,va,u0,vb,u1,vb,u0,va,u1,vb,u1,va)},y0=plain?base:top-H;q(y0,top,0,v1);if(y0>base+.05)q(base,y0,.004,.012)}
  if(ol>=0&&!ch&&!ind&&A>260){let q=0;for(let i=0;i<P.length;){let j=i,len=0;while(j<P.length&&len<11){const dx=P[j+6]-P[j],dz=P[j+8]-P[j+2];len+=Math.hypot(dx,dz)*.5;j+=18}const cc=new THREE.Color(tuf?pick([0xffffff,0xe9d2b4,0xd8c0a0]):pick(PAL[ol]));add(k,b.x,b.z,P.slice(i,j),N.slice(i,j),U.slice(i/3*2,j/3*2),cc);i=j}n++}
  else{add(k,b.x,b.z,P,N,U,c);n++}
  if(ind){ // capannoni: fascia colorata e portoni
   const fc=new THREE.Color(pick([0x2f5f9a,0xa83232,0x3b7a4a,0x5b6670,0xc07a2a])),pd=new THREE.Color(0x59626a),Qd=(a,d,nx,nz,u,w,y0,y1,q)=>{const l=Math.hypot(d[0]-a[0],d[1]-a[1]),e=.06,X=v=>a[0]+(d[0]-a[0])*v/l+nx*e,Z=v=>a[1]+(d[1]-a[1])*v/l+nz*e;add('ch',b.x,b.z,[X(u),y0,Z(u),X(u),y1,Z(u),X(w),y1,Z(w),X(u),y0,Z(u),X(w),y1,Z(w),X(w),y0,Z(w)],[nx,0,nz,nx,0,nz,nx,0,nz,nx,0,nz,nx,0,nz,nx,0,nz],[0,0,0,1,1,1,0,0,1,1,1,0],q)};
   for(let i=0;i<p.length;i++){const a=p[i],d=p[(i+1)%p.length],l=Math.hypot(d[0]-a[0],d[1]-a[1]);if(l<3)continue;const nx=(d[1]-a[1])/l,nz=-(d[0]-a[0])/l;Qd(a,d,nx,nz,0,l,top-1.3,top-.35,fc);for(let u=5;u<l-7;u+=13){const m=[a[0]+(d[0]-a[0])*(u+2)/l,a[1]+(d[1]-a[1])*(u+2)/l],y=hAt(m[0],m[1]);if(top-y>4.6)Qd(a,d,nx,nz,u,u+4,y-.2,y+3.9,pd);if(top-y>5.8)Qd(a,d,nx,nz,u+5.5,u+11,top-2.9,top-1.9,DARK)}}}
  if(/Santa Maria Assunta/.test(b.n)&&b.x<-2300){let m=null;for(let i=0;i<p.length;i++){const a=p[i],d=p[(i+1)%p.length],l=Math.hypot(d[0]-a[0],d[1]-a[1]),nx=(d[1]-a[1])/l,nz=-(d[0]-a[0])/l,x=(a[0]+d[0])/2,z=(a[1]+d[1])/2,q=(-2398-x)*nx+(2774-z)*nz;if(q>0&&l>9&&(!m||l>m.l))m={l,x,z,nx,nz}}if(m)rot.nepi={...m,top,y:hAt(m.x+m.nx*2,m.z+m.nz*2)}}
  // balconi in ferro sulle facciate lunghe
  if(!ch&&!ind&&f>1&&H>5){let m=0;for(let i=0;i<p.length&&m<2;i++){const a=p[i],d=p[(i+1)%p.length],l=Math.hypot(d[0]-a[0],d[1]-a[1]);if(l<6||r()>.4)continue;m++;const ux=(d[0]-a[0])/l,uz=(d[1]-a[1])/l,ry=-Math.atan2(uz,ux),fl=1+(r()*(f-1)|0),c0=2.6*(Math.floor(r()*Math.floor(l/2.6-.01))+.5)*l/(Math.round(l/2.6)*2.6),y=top-H+fl*(H/f)+.12,bx=a[0]+ux*c0+uz*.55,bz=a[1]+uz*c0-ux*.55,w=Math.min(2.5,l*.4);const box=(W1,H1,D1,dx,dy,dz,q)=>addG('ch',b.x,b.z,new THREE.BoxGeometry(W1,H1,D1).translate(dx,dy,dz).rotateY(ry).translate(bx,y,bz),q);box(w,.16,1.1,0,0,0,LIGHT);box(w,.05,.05,0,1,-.52,DARK);for(let e=0;e<=6;e++)box(.03,.95,.03,(e/6-.5)*w,.5,-.52,DARK);for(const e of[-1,1])box(.04,.05,1.05,e*w/2,1,0,DARK)}}
  const rc=new THREE.Color().setHSL(.055,.12+r()*.16,.74+r()*.22);
  if(!ind&&A/o.A>.7&&o.W<26){ // tetto a due falde
   const h=clamp(o.W*(ch?.3:.19),.7,5),g=roofG(o.W,h,o.L,.42);g.rotateY(Math.atan2(o.c,o.s));g.translate(o.x,top,o.z);addG('roof',b.x,b.z,g,rc);
   for(const s of[-1,1]){const w=o.W/2-.02,e=s*(o.L/2-.02),at=a=>[o.x+e*o.c-a*o.s,o.z+e*o.s+a*o.c],a=at(-w),d=at(w),m=at(0),v=[[a[0],top,a[1]],[m[0],top+h,m[1]],[d[0],top,d[1]]];if(s<0)v.reverse();add(k,b.x,b.z,v.flat(),[o.c*s,0,o.s*s,o.c*s,0,o.s*s,o.c*s,0,o.s*s],ch?[0,0,o.W/2,h,o.W,0]:[.003,.004,.01,.01,.015,.004],c)}
   if(!ch&&A>45&&r()<.8)addG('ch',b.x,b.z,new THREE.BoxGeometry(.7,1.5,.8).translate(o.x+(r()-.5)*o.W*.4,top+h+.1,o.z+(r()-.5)*o.W*.4),rc)}
  else{ // piante irregolari: copertura che segue il perimetro, con gronda
   const sh=p.map(v=>new THREE.Vector2(v[0],v[1])),P2=[],N2=[],U2=[];for(const q of THREE.ShapeUtils.triangulateShape(sh,[])){let a=q.map(i=>[sh[i].x,top+.28,sh[i].y]);if((a[1][0]-a[0][0])*(a[2][2]-a[0][2])-(a[1][2]-a[0][2])*(a[2][0]-a[0][0])>0)a=[a[0],a[2],a[1]];for(const v of a){P2.push(...v);N2.push(0,1,0);U2.push(v[0]*o.c+v[2]*o.s,-v[0]*o.s+v[2]*o.c)}}add(ind?'piatto':'roof',b.x,b.z,P2,N2,U2,rc);
   for(let i=0;i<p.length;i++){const a=p[i],d=p[(i+1)%p.length],dx=d[0]-a[0],dz=d[1]-a[1],l=Math.hypot(dx,dz);if(l<.05)continue;const nx=dz/l,nz=-dx/l,e=.32,v=[[a[0]+nx*e,top-.05,a[1]+nz*e],[a[0]+nx*e,top+.28,a[1]+nz*e],[d[0]+nx*e,top+.28,d[1]+nz*e],[d[0]+nx*e,top-.05,d[1]+nz*e],[a[0],top+.28,a[1]],[d[0],top+.28,d[1]]],no=[];for(let j=0;j<6;j++)no.push(nx,0,nz);for(let j=0;j<6;j++)no.push(0,1,0);add('roof',b.x,b.z,[v[0],v[1],v[2],v[0],v[2],v[3],v[1],v[4],v[5],v[1],v[5],v[2]].flat(),no,[0,0,0,.3,l,.3,0,0,l,.3,l,0,0,0,0,.3,l,.3,0,0,l,.3,l,0],rc)}}
  if(ch&&A>150){ // campanile
   const s=clamp(Math.sqrt(A)*.18,3,5.5),h=H+9+r()*4,x=o.x+(o.L/2-s*.4)*o.c-(o.W/2+s*.35)*o.s,z=o.z+(o.L/2-s*.4)*o.s+(o.W/2+s*.35)*o.c,ry=-Math.atan2(o.s,o.c),y=hAt(x,z)-1;addG('ch',b.x,b.z,new THREE.BoxGeometry(s,h+1,s).rotateY(ry).translate(x,y+(h+1)/2,z),c);addG('roof',b.x,b.z,new THREE.ConeGeometry(s*.8,2.6,4).rotateY(Math.PI/4+ry).translate(x,y+h+2.2,z),rc);for(let q=0;q<4;q++)addG('ch',b.x,b.z,new THREE.BoxGeometry(s*.34,2.6,.15).translate(0,0,s/2+.02).rotateY(ry+q*Math.PI/2).translate(x,y+h-2.2,z),new THREE.Color(0x15120f))}}
 // mura urbane
 cur=null;
 W.mura=[];for(const w of R.walls){if(w[0][0]>-700&&w[0][0]<-400)continue;const h=w[0][0]<-1500?10:w[0][0]<1000?7:6,one=new THREE.Color(1,1,1);let u0=0;for(let i=1;i<w.length;i++){const a=w[i-1],d=w[i],l=Math.hypot(d[0]-a[0],d[1]-a[1]);if(l<.5)continue;const m=Math.ceil(l/8),nx=-(d[1]-a[1])/l,nz=(d[0]-a[0])/l;for(let j=0;j<m;j++){const A=[a[0]+(d[0]-a[0])*j/m,a[1]+(d[1]-a[1])*j/m],D=[a[0]+(d[0]-a[0])*(j+1)/m,a[1]+(d[1]-a[1])*(j+1)/m],x=(A[0]+D[0])/2,z=(A[1]+D[1])/2;if(nearestS(x,z).d<14||STAZ.some(S=>Math.hypot(S.x-x,S.z-z)<150)||!R.b.some(b=>Math.abs(b.x-x)<45&&Math.abs(b.z-z)<45)){u0+=l/m;continue}const ya=hAt(A[0],A[1]),yd=hAt(D[0],D[1]),P=[],N=[],U=[],Q=(v,n,uv)=>{for(const k of[0,1,2,0,2,3]){P.push(...v[k]);N.push(...n);U.push(...uv[k])}},u1=u0+l/m;
   for(const s of[1,-1]){const o=1.25*s,e=2.3*s,v=[[A[0]+nx*e,ya-5,A[1]+nz*e],[D[0]+nx*e,yd-5,D[1]+nz*e],[D[0]+nx*o,yd+h,D[1]+nz*o],[A[0]+nx*o,ya+h,A[1]+nz*o]],q=[[u0,0],[u1,0],[u1,h+5],[u0,h+5]];if(s<0){v.reverse();q.reverse()}Q(v,[nx*s,.07,nz*s],q)}
   Q([[A[0]+nx*1.25,ya+h,A[1]+nz*1.25],[D[0]+nx*1.25,yd+h,D[1]+nz*1.25],[D[0]-nx*1.25,yd+h,D[1]-nz*1.25],[A[0]-nx*1.25,ya+h,A[1]-nz*1.25]],[0,1,0],[[u0,0],[u1,0],[u1,2.5],[u0,2.5]]);add('mura',x,z,P,N,U,one);W.mura.push({x,z,a:A,b:D,top:Math.max(ya,yd)+h});u0=u1}}}
 for(const key in B){const o=B[key],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(o.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(o.c,3));const m=new THREE.Mesh(g,F[o.k]);m.castShadow=m.receiveShadow=true;grp.add(m);W.lotti[key]=m}
 return{n,rot}}
