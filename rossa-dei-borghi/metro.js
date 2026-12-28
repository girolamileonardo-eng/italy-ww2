// Metropolitana di Castel Sant'Elia: Piazza – Stazione ferroviaria – Aeroporto dei Tre Comuni, tutta sotto terra.
// PASSO 3: persone, suoni, dettagli. Treno con interno, porte, salita, viaggio e discesa in tutte e 3 le fermate, nei due sensi.
// Parti tenute com'erano: posto, FE, calcolo di P e Y, at(s,o), galleria, ingresso in superficie.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {STAZ,suolo,hAt,clamp,lerp,smooth} from './geo.js';
import {DISEGNI} from './ext/muse-insegne.js';
import {bocca,fora} from './bocche.js';
export function costruisciMetro({W,addSol,quad,LU,L,io,msg,mob,K}){
 const no=g=>g.index?g.toNonIndexed():g,col=(g,c)=>{g=no(g);for(const k of Object.keys(g.attributes))if(k!='position'&&k!='normal')g.deleteAttribute(k);const n=g.attributes.position.count,a=new Float32Array(n*3),t=new THREE.Color(c);for(let i=0;i<n;i++)a.set([t.r,t.g,t.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
 const vl=new THREE.MeshLambertMaterial({vertexColors:true,side:2}),vb=new THREE.MeshBasicMaterial({vertexColors:true,side:2,fog:false});
 // ingressi: il posto libero più vicino alla piazza e alle due stazioni
 const posto=(x,z,R0=0)=>{for(let R=R0;R<60;R+=2)for(let k=0;k<16;k++){const a=k*Math.PI/8,o={x:x+Math.cos(a)*R,z:z+Math.sin(a)*R},y=suolo(o.x,o.z);let ok=1;for(const[u,v]of[[0,0],[3.4,0],[-3.4,0],[0,3.4],[0,-3.4],[3,3],[-3,-3],[3,-3],[-3,3]]){if(Math.abs(suolo(o.x+u,o.z+v)-y)>1||L.spingi({x:o.x+u,z:o.z+v},.7,y+.6)){ok=0;break}}if(ok)return[o.x,o.z]}return[x,z]},sf=STAZ.find(s=>s.n=="Castel Sant'Elia"),ae=STAZ.find(s=>s.n=='Aeroporto');
 const FE=[{n:"Piazza di Castel Sant'Elia",b:'PIAZZA',p:posto(-572,1957)},{n:'Stazione ferroviaria',b:'STAZIONE FERROVIARIA',p:posto(sf.x+Math.cos(sf.a)*-9,sf.z+Math.sin(sf.a)*9,4)},{n:'Aeroporto dei Tre Comuni',b:'AEROPORTO',p:posto(ae.x+Math.cos(ae.a)*-9,ae.z+Math.sin(ae.a)*9,4)}];
 for(const f of FE)f.y=suolo(...f.p);
 // galleria: curva dolce fra le tre fermate, sempre sotto il terreno
 const[a,b,c]=FE.map(f=>f.p),es=(p,q,d)=>{const l=Math.hypot(p[0]-q[0],p[1]-q[1]);return[p[0]+(p[0]-q[0])/l*d,p[1]+(p[1]-q[1])/l*d]},cu=new THREE.CatmullRomCurve3([es(a,b,70),a,b,c,es(c,b,70)].map(p=>new THREE.Vector3(p[0],0,p[1])),false,'centripetal'),n=Math.round(cu.getLength()),P=cu.getSpacedPoints(n).map(p=>[p.x,0,p.z]);for(const f of FE){let d=1e9;P.forEach((p,i)=>{const e=Math.hypot(p[0]-f.p[0],p[2]-f.p[1]);if(e<d){d=e;f.s=i}})}
 let Y=P.map((p,i)=>{let m=1e9;for(let k=-3;k<=3;k++){const e=P[clamp(i+k*6,0,n)];m=Math.min(m,hAt(e[0],e[2]))}return m-17});for(let g=0;g<2;g++){for(let i=1;i<=n;i++)Y[i]=Math.min(Y[i],Y[i-1]+.09);for(let i=n-1;i>=0;i--)Y[i]=Math.min(Y[i],Y[i+1]+.09)}for(let v=0;v<3;v++)Y=Y.map((_,i)=>{let s=0,k=0;for(let e=-14;e<=14;e++)if(Y[i+e]!==undefined){s+=Y[i+e];k++}return s/k});for(const f of FE){const yf=Y[f.s];Y=Y.map((y,i)=>lerp(yf,y,smooth(38,90,Math.abs(i-f.s))))}P.forEach((p,i)=>p[1]=Y[i]);
 const at=(s,o=0)=>{s=clamp(s,0,n-.001);const i=s|0,f=s-i,A=P[i],B=P[i+1],dx=B[0]-A[0],dz=B[2]-A[2],l=Math.hypot(dx,dz)||1;return{x:lerp(A[0],B[0],f)-dz/l*o,y:lerp(A[1],B[1],f),z:lerp(A[2],B[2],f)+dx/l*o,tx:dx/l,tz:dz/l}};
 // variante senza allocazioni per passo(): scrive in out
 const atIn=(s,o,out)=>{s=clamp(s,0,n-.001);const i=s|0,f=s-i,A=P[i],B=P[i+1],dx=B[0]-A[0],dz=B[2]-A[2],l=Math.hypot(dx,dz)||1;out.x=lerp(A[0],B[0],f)-dz/l*o;out.y=lerp(A[1],B[1],f);out.z=lerp(A[2],B[2],f)+dx/l*o;out.tx=dx/l;out.tz=dz/l;return out};
 // piega una geometria diritta (x lungo binario, y alto, z di lato) lungo la linea attorno a s0
 const piega=(g,s0)=>{const p=g.attributes.position,q0=at(s0);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),q=at(s0+x,z);p.setXYZ(i,q.x,q0.y+y,q.z)}g.computeVertexNormals();return g};
 const G=new THREE.Group();G.visible=false;W.grp.add(G);G.userData.fermo=0;const agg=(g,m,grp)=>{const o=new THREE.Mesh(g,m);o.userData.vd=0;o.userData.fermo=0;o.userData.no=1;(grp||G).add(o);return o};
 const striscia=(sez,s0,s1,passo,cf)=>{const V=[],K=[],I=[],k=sez.length,N=Math.max(1,Math.ceil((s1-s0)/passo)),t=new THREE.Color();for(let i=0;i<=N;i++){const q=at(s0+(s1-s0)*i/N);sez.forEach(([o,h,c])=>{V.push(q.x-q.tz*o,q.y+h,q.z+q.tx*o);t.set(c);const f=cf?cf(i):1;K.push(t.r*f,t.g*f,t.b*f)});if(i)for(let j=0;j<k-1;j++){const e=(i-1)*k+j;I.push(e,e+1,e+k,e+1,e+k+1,e+k)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setIndex(I);return g};
 // galleria (come prima) + cavi lungo le pareti; i tronchi si accendono solo entro 200 m dal giocatore
 const HA=34,tubo=[];for(let i=0;i<=14;i++){const e=-.62+i/14*(Math.PI+1.24);tubo.push([-Math.cos(e)*2.7,1.75+Math.sin(e)*2.45,i<2||i>12?'#565b63':'#8f949c'])}tubo.push([-2.2,.3,'#2a2c30']);
 const GAL=[],tr=[[0,FE[0].s-HA],[FE[0].s+HA,FE[1].s-HA],[FE[1].s+HA,FE[2].s-HA],[FE[2].s+HA,n]];
 for(const[s0,s1]of tr)for(let s=s0;s<s1-1;s+=100){const e=Math.min(s1,s+100),
  m=agg(mergeGeometries([striscia(tubo,s,e,4,i=>i%3?.8:1.15),
   striscia([[-2.52,2.35,'#26282c'],[-2.5,2.28,'#26282c'],[-2.5,2.05,'#454a51'],[-2.52,1.98,'#26282c'],[2.52,1.98,'#26282c'],[2.5,2.05,'#33363b'],[2.5,2.28,'#26282c'],[2.52,2.35,'#26282c']],s,e,8),
   striscia([[-2.62,1.62,'#3a3d42'],[-2.42,1.78,'#565a60'],[-2.3,1.62,'#3a3d42'],[-2.42,1.44,'#2c2e33'],[2.42,1.44,'#2c2e33'],[2.3,1.62,'#3a3d42'],[2.42,1.78,'#565a60'],[2.62,1.62,'#3a3d42']],s,e,8),
   striscia([[1.78,.55,'#4a4d52'],[2.55,.55,'#5d6066'],[2.62,.18,'#33363b']],s,e,8)]),vb);
  GAL.push({m,s0:s,s1:e})}
 {const lu=new THREE.InstancedMesh(new THREE.BoxGeometry(2.3,.17,.12),new THREE.MeshBasicMaterial({color:0xfff2cc,fog:false}),Math.ceil(n/9)*2+4),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),U=new THREE.Vector3(0,1,0),S1=new THREE.Vector3(1,1,1);let k=0;for(let s=5;s<n;s+=9)for(const o of[-2.4,2.4]){if(FE.some(f=>Math.abs(f.s-s)<HA))continue;const q=at(s,o);lu.setMatrixAt(k++,M.compose(new THREE.Vector3(q.x,q.y+2.7,q.z),Q.setFromAxisAngle(U,Math.atan2(-q.tz,q.tx)),S1))}lu.count=k;lu.frustumCulled=false;lu.userData.fermo=0;lu.userData.vd=0;lu.userData.no=1;G.add(lu)}
const cart=(R,w,h,bg,fg='#fff')=>{const c=document.createElement('canvas');c.width=1024;c.height=Math.max(64,Math.round(1024*h/w));const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';let f=c.height*.78/R.length;do g.font=`800 ${f--}px "Barlow Condensed",sans-serif`;while(Math.max(...R.map(t=>g.measureText(t).width))>c.width*.94);R.forEach((t,i)=>g.fillText(t,c.width/2,c.height*(.11+.78*(i+.5)/R.length)));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return new THREE.MeshBasicMaterial({map:t,fog:false})};

 // ================= texture disegnate su canvas (512, ripetute, con sporco) =================
 const rng=s=>{let a=s|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
 const tela=(w,h,disegna)=>{const c=document.createElement('canvas');c.width=w;c.height=h;disegna(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
 // macchie morbide che si ripetono senza cuciture (disegnate anche ai bordi opposti)
 const macchie=(g,r,n,colore,aMax,rMax)=>{for(let i=0;i<n;i++){const x=r()*512,y=r()*512,rad=20+r()*rMax;for(const dx of[-512,0,512])for(const dy of[-512,0,512]){const gr=g.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,rad);gr.addColorStop(0,colore.replace('A',(aMax*(.4+r()*.6)).toFixed(3)));gr.addColorStop(1,colore.replace('A','0'));g.fillStyle=gr;g.fillRect(x+dx-rad,y+dy-rad,rad*2,rad*2)}}};
 const grana=(g,r,n,alfa)=>{for(let i=0;i<n;i++){const v=r();g.fillStyle=v<.5?`rgba(40,38,34,${alfa*r()})`:`rgba(255,255,250,${alfa*r()})`;g.fillRect(r()*512,r()*512,1.6,1.6)}};
 // piastrelle bianche 20x10 cm: la texture copre 2x2 m (10 colonne, 20 righe), fughe grigie, toni diversi, sporco
 const texPiastrelle=tela(512,512,g=>{const r=rng(11);g.fillStyle='#8f8c84';g.fillRect(0,0,512,512);
  for(let j=0;j<20;j++)for(let i=0;i<10;i++){const x=i*51.2+(j%2?25.6:0),y=j*25.6,v=.9+r()*.1,warm=r()*.05;
   g.fillStyle=`rgb(${218*v|0},${215*v-warm*40|0},${206*v-warm*70|0})`;
   for(const dx of[-512,0]){g.fillRect(x+dx+1.5,y+1.5,48.2,22.6);
    const gr=g.createLinearGradient(x+dx,y,x+dx,y+25.6);gr.addColorStop(0,'rgba(255,255,255,.20)');gr.addColorStop(.5,'rgba(255,255,255,0)');gr.addColorStop(1,'rgba(70,66,58,.16)');g.fillStyle=gr;g.fillRect(x+dx+1.5,y+1.5,48.2,22.6)}}
  macchie(g,r,26,'rgba(96,88,72,A)',.10,120);macchie(g,r,14,'rgba(60,58,54,A)',.08,70);grana(g,r,2600,.10)});
 // graniglia del pavimento: fondo grigio caldo, sassolini chiari e scuri
 const texGraniglia=tela(512,512,g=>{const r=rng(23);g.fillStyle='#7c7a74';g.fillRect(0,0,512,512);
  const toni=['#a9a59b','#5d5c57','#c9c4b8','#8a7f72','#4c4d4a','#b7b0a2','#6e6257'];
  for(let i=0;i<5200;i++){g.fillStyle=toni[r()*toni.length|0];g.globalAlpha=.55+r()*.45;const x=r()*512,y=r()*512,s=1.5+r()*4.5;g.beginPath();g.ellipse(x,y,s,s*(.5+r()*.7),r()*3,0,7);g.fill()}
  g.globalAlpha=1;macchie(g,r,20,'rgba(52,50,46,A)',.13,130);macchie(g,r,10,'rgba(210,204,190,A)',.08,90);grana(g,r,1800,.12)});
 // cemento con casseri: pannelli, fori dei distanziatori, colature
 const texCemento=tela(512,512,g=>{const r=rng(37);g.fillStyle='#9a978f';g.fillRect(0,0,512,512);
  for(let j=0;j<4;j++)for(let i=0;i<2;i++){const v=.92+r()*.13;g.fillStyle=`rgb(${154*v|0},${151*v|0},${143*v|0})`;g.fillRect(i*256+2,j*128+2,252,124);
   const gr=g.createLinearGradient(0,j*128,0,j*128+128);gr.addColorStop(0,'rgba(255,255,255,.10)');gr.addColorStop(1,'rgba(60,58,52,.14)');g.fillStyle=gr;g.fillRect(i*256+2,j*128+2,252,124)}
  g.strokeStyle='rgba(70,68,62,.55)';g.lineWidth=3;for(let j=0;j<=4;j++){g.beginPath();g.moveTo(0,j*128);g.lineTo(512,j*128);g.stroke()}for(let i=0;i<=2;i++){g.beginPath();g.moveTo(i*256,0);g.lineTo(i*256,512);g.stroke()}
  for(let j=0;j<4;j++)for(let i=0;i<2;i++)for(const[dx,dy]of[[42,32],[214,32],[42,96],[214,96]]){const x=i*256+dx,y=j*128+dy;g.fillStyle='rgba(66,64,58,.45)';g.beginPath();g.arc(x,y,4,0,7);g.fill();g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.arc(x,y+4,5,0,Math.PI);g.fill()}
  for(let i=0;i<26;i++){const x=r()*512,y=r()*300,l=60+r()*200,gr=g.createLinearGradient(0,y,0,y+l);gr.addColorStop(0,`rgba(84,80,70,${.10+r()*.12})`);gr.addColorStop(1,'rgba(84,80,70,0)');g.fillStyle=gr;g.fillRect(x,y,3+r()*9,l)}
  macchie(g,r,22,'rgba(80,76,66,A)',.11,120);grana(g,r,3200,.10)});
 // acciaio spazzolato
 const texAcciaio=tela(512,512,g=>{const r=rng(41);g.fillStyle='#a8abad';g.fillRect(0,0,512,512);
  for(let i=0;i<900;i++){const y=r()*512;g.strokeStyle=r()<.5?`rgba(255,255,255,${.05+r()*.13})`:`rgba(70,74,78,${.05+r()*.13})`;g.lineWidth=1;g.beginPath();g.moveTo(0,y);g.lineTo(512,y+(r()-.5)*3);g.stroke()}
  macchie(g,r,12,'rgba(90,92,94,A)',.10,110);grana(g,r,700,.06)});
 // granito dei gradini: scuro, puntinato chiaro
 const texGranito=tela(512,512,g=>{const r=rng(53);g.fillStyle='#8f8e89';g.fillRect(0,0,512,512);
  const toni=['#8d8b86','#3f3e3c','#b5b1a8','#6d6a64','#2f2e2c'];
  for(let i=0;i<6500;i++){g.fillStyle=toni[r()*toni.length|0];g.globalAlpha=.5+r()*.5;g.fillRect(r()*512,r()*512,1.5+r()*3,1.5+r()*3)}
  g.globalAlpha=1;macchie(g,r,14,'rgba(40,39,37,A)',.14,110);grana(g,r,1200,.10)});
 // pietrisco della fossa
 const texPietrisco=tela(512,512,g=>{const r=rng(67);g.fillStyle='#3d3c3a';g.fillRect(0,0,512,512);
  const toni=['#4a4844','#242322','#58544e','#3a3835','#605b53'];
  for(let i=0;i<900;i++){const x=r()*512,y=r()*512,s=7+r()*17;g.fillStyle=toni[r()*toni.length|0];g.beginPath();g.ellipse(x,y,s,s*(.55+r()*.5),r()*3,0,7);g.fill();
   g.fillStyle='rgba(255,255,255,.10)';g.beginPath();g.ellipse(x-s*.25,y-s*.3,s*.55,s*.3,r()*3,0,7);g.fill()}
  macchie(g,r,16,'rgba(20,19,18,A)',.2,120)});
 // striscia gialla a rilievo: bottoni
 const texTattile=tela(256,256,g=>{const r=rng(71);g.fillStyle='#c99a1e';g.fillRect(0,0,256,256);
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){const x=32+i*64,y=32+j*64,gr=g.createRadialGradient(x-7,y-8,2,x,y,24);gr.addColorStop(0,'#e8c355');gr.addColorStop(.75,'#c99a1e');gr.addColorStop(1,'#9a7414');g.fillStyle=gr;g.beginPath();g.arc(x,y,23,0,7);g.fill()}
  macchie(g,r,10,'rgba(90,70,30,A)',.16,80);grana(g,r,900,.12)});
 // legno delle panchine
 const texLegno=tela(512,512,g=>{const r=rng(83);g.fillStyle='#8a6a4c';g.fillRect(0,0,512,512);
  for(let i=0;i<130;i++){const y=r()*512;g.strokeStyle=r()<.6?`rgba(70,48,28,${.12+r()*.25})`:`rgba(214,182,140,${.10+r()*.2})`;g.lineWidth=1+r()*2.4;g.beginPath();g.moveTo(0,y);for(let x=0;x<=512;x+=64)g.lineTo(x,y+Math.sin(x*.02+i)*3);g.stroke()}
  for(let i=0;i<7;i++){const x=r()*512,y=r()*512;g.strokeStyle='rgba(64,42,24,.5)';for(let k=1;k<4;k++){g.beginPath();g.ellipse(x,y,k*5,k*3.2,0,0,7);g.stroke()}}
  macchie(g,r,10,'rgba(60,42,26,A)',.12,100)});

 const testoIn=(g,t,x,y,maxW,px,peso=800)=>{let f=px;g.font=`${peso} ${f}px "Barlow Condensed",Arial,sans-serif`;
  while(g.measureText(t).width>maxW&&f>8)g.font=`${peso} ${--f}px "Barlow Condensed",Arial,sans-serif`;
  g.fillText(t,x,y);return f};
 // vernice del treno: grana fine, colature leggere, sporco in basso (il colore lo danno i vertici)
 const texVernice=tela(512,512,g=>{const r=rng(97);g.fillStyle='#e8e6e0';g.fillRect(0,0,512,512);
  for(let i=0;i<700;i++){const x=r()*512;g.strokeStyle=r()<.5?`rgba(120,118,110,${.04+r()*.08})`:`rgba(255,255,255,${.05+r()*.1})`;
   g.beginPath();g.moveTo(x,r()*200);g.lineTo(x+(r()-.5)*4,300+r()*212);g.stroke()}
  for(let i=0;i<40;i++){const x=r()*512,y=380+r()*132,l=30+r()*90,gr=g.createLinearGradient(0,y,0,y+l);
   gr.addColorStop(0,`rgba(88,82,72,${.08+r()*.14})`);gr.addColorStop(1,'rgba(88,82,72,0)');g.fillStyle=gr;g.fillRect(x,y,2+r()*7,l)}
  macchie(g,r,18,'rgba(96,90,78,A)',.09,100);grana(g,r,2400,.07)});
 // binario in galleria visto dall'alto: pietrisco, traversine, rotaie lucide (ripetuto lungo s)
 const texBinario=tela(512,512,g=>{const r=rng(103);g.fillStyle='#37352f';g.fillRect(0,0,512,512);
  const toni=['#45423c','#242320','#524e46','#3a3833'];
  for(let i=0;i<800;i++){const x=r()*512,y=r()*512,ss=6+r()*15;g.fillStyle=toni[r()*toni.length|0];
   g.beginPath();g.ellipse(x,y,ss,ss*.6,r()*3,0,7);g.fill()}
  for(let j=0;j<4;j++){const y=j*128+18;g.fillStyle='#4c3d2e';g.fillRect(70,y,372,64);
   g.fillStyle='rgba(255,240,210,.10)';g.fillRect(70,y,372,7);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(70,y+56,372,8);
   for(let i=0;i<60;i++){g.strokeStyle=`rgba(30,22,14,${.15+r()*.3})`;const yy=y+4+r()*56;
    g.beginPath();g.moveTo(74,yy);g.lineTo(438,yy+(r()-.5)*4);g.stroke()}}
  for(const x of[146,366]){g.fillStyle='#2c2c2e';g.fillRect(x-13,0,26,512);
   const gr=g.createLinearGradient(x-13,0,x+13,0);gr.addColorStop(0,'#55585c');gr.addColorStop(.45,'#d7dade');gr.addColorStop(.6,'#a9adb2');gr.addColorStop(1,'#3c3e40');
   g.fillStyle=gr;g.fillRect(x-8,0,16,512)}
  macchie(g,r,14,'rgba(18,17,15,A)',.18,110)});
 // atlante treno (materiale base): mappa linea, display, avvisi, bianco per le luci
 const texAtlante=(()=>{const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');
  g.fillStyle='#f4f1e8';g.fillRect(0,0,1024,512);
  // mappa sopra le porte: fascia 0..512 x 0..128
  g.fillStyle='#ece7da';g.fillRect(0,0,512,128);g.strokeStyle='#8e2a2a';g.lineWidth=9;
  g.beginPath();g.moveTo(46,66);g.lineTo(466,66);g.stroke();g.fillStyle='#33302a';g.textAlign='center';g.textBaseline='middle';
  FE.forEach((f,i)=>{const x=46+420*i/2;g.fillStyle='#ece7da';g.beginPath();g.arc(x,66,17,0,7);g.fill();
   g.strokeStyle='#8e2a2a';g.lineWidth=6;g.stroke();g.fillStyle='#33302a';
   testoIn(g,f.b,x,104,190,25);testoIn(g,'M',x,67,40,30)});
  testoIn(g,'METROPOLITANA',256,24,420,30);
  // display frontale: 512..1024 x 0..128
  g.fillStyle='#1d2126';g.fillRect(512,0,512,128);g.fillStyle='#ffb84d';
  testoIn(g,'METROPOLITANA',768,64,470,64);
  // avvisi e pubblicita' interna: 0..512 x 128..384
  g.fillStyle='#28503f';g.fillRect(0,128,256,256);g.fillStyle='#f2f5f0';
  testoIn(g,'USCITA',128,190,220,54);testoIn(g,'↑',128,268,120,90);
  g.fillStyle='#8e2a2a';g.fillRect(256,128,256,256);g.fillStyle='#f6ecec';
  testoIn(g,'NON',384,196,220,58);testoIn(g,'SPORGERSI',384,262,230,52);testoIn(g,'DAL TRENO',384,322,220,44);
  // pannello pulsanti porta: 512..768 x 128..384
  g.fillStyle='#3c4046';g.fillRect(512,128,256,256);g.fillStyle='#57b06a';
  g.beginPath();g.arc(640,226,44,0,7);g.fill();g.fillStyle='#e8f2e8';testoIn(g,'◄ ►',640,228,90,44);
  g.fillStyle='#c8ccd0';testoIn(g,'APERTURA',640,322,220,36);
  // bianco sporco per luci e strisce: 768..1024 x 128..384 ; resto grigio
  g.fillStyle='#fff6e0';g.fillRect(768,128,256,256);g.fillStyle='#8b8e91';g.fillRect(0,384,1024,128);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t})();
 const std=(map,rough,metal,tinta)=>new THREE.MeshStandardMaterial({map,roughness:rough,metalness:metal||0,vertexColors:true,color:tinta||0xffffff,side:2});
 const MAT={
  piastrelle:std(texPiastrelle,.35), piastrelleRosse:std(texPiastrelle,.4,0,0x7e3535),
  graniglia:std(texGraniglia,.5,0,0xcfccc2), granigliaChiara:std(texGraniglia,.5,0,0xbdb8aa),
  cemento:std(texCemento,.85), cementoScuro:std(texCemento,.9,0,0x7d7f82),
  acciaio:std(texAcciaio,.4,.8,0xb4b8ba), acciaioScuro:std(texAcciaio,.5,.7,0x64686e),
  granito:std(texGranito,.55), pietrisco:std(texPietrisco,.95),
  giallo:std(texTattile,.7,0,0xbf9a3e), legno:std(texLegno,.65),
  nero:new THREE.MeshStandardMaterial({color:0x2c2e30,roughness:.6,vertexColors:true,side:2}),
  rosso:new THREE.MeshStandardMaterial({color:0x8e2a2a,roughness:.45,vertexColors:true,side:2}),
  plastica:new THREE.MeshStandardMaterial({color:0x46525c,roughness:.6,vertexColors:true,side:2}),
  vetro:new THREE.MeshStandardMaterial({color:0x8fa8b0,roughness:.12,metalness:.1,transparent:true,opacity:.18,side:2}),
  lampada:new THREE.MeshBasicMaterial({color:0xfff1d6,fog:false}),
  treno:std(texVernice,.42,.18), binario:std(texBinario,.9),
  trenoBase:new THREE.MeshBasicMaterial({map:texAtlante,vertexColors:true,fog:false,side:2}),
  luceGiorno:new THREE.MeshBasicMaterial({color:0xf4f8ff,fog:false}),
 };
 // luce sottoterra: emisfero basso + 4 punti nella stazione del giocatore
 G.add(new THREE.HemisphereLight(0xcfd6de,0x4a4238,.7));
 // luce diffusa solo per la metropolitana (accesa insieme al gruppo)
 G.add(new THREE.HemisphereLight(0xfff0dc,0xa89f90,2.5));
 const LUCI=[0,1,2,3].map(i=>{const p=new THREE.PointLight(i<3?0xffe3ba:0xeaf2ff,i<3?34:75,46,1.9);G.add(p);return p});

 // letto del binario in galleria: pietrisco, traversine e rotaie in texture, un solo mesh per tutta la linea
 {const V=[],UV=[],K=[],I=[],N=Math.ceil(n/4);
  for(let i=0;i<=N;i++){const ss=Math.min(n,i*4),q=at(ss);
   for(const o of[-1.7,1.7]){V.push(q.x-q.tz*o,q.y+.02,q.z+q.tx*o);UV.push(o<0?0:1,ss/2.6);K.push(.62,.62,.62)}}
  for(let i=0;i<N;i++){const e=i*2;I.push(e,e+2,e+1,e+1,e+2,e+3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));
  g.setIndex(I);g.computeVertexNormals();const m=agg(g,MAT.binario);m.frustumCulled=false}
 // passerella laterale e tubi in galleria, uniti ai tronchi
  // ================= costruzione stazione (coordinate locali: x lungo binario, z lato banchina, y dal piano ferro) =================
 // raccoglitore: geometrie dritte per materiale, poi unite e piegate lungo la linea
 const raccogli=()=>{const m=new Map();return{
  add(key,g,omb){g=no(g);for(const k of Object.keys(g.attributes))if(k!='position'&&k!='normal'&&k!='uv')g.deleteAttribute(k);
   if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
   const p=g.attributes.position,nm=g.attributes.normal,a=new Float32Array(p.count*3);
   for(let i=0;i<p.count;i++){const f=omb?omb(p.getX(i),p.getY(i),p.getZ(i),nm.getX(i),nm.getY(i),nm.getZ(i)):1;
    if(Array.isArray(f))a.set(f,i*3);else a[i*3]=a[i*3+1]=a[i*3+2]=clamp(f,.45,1.05)}
   g.setAttribute('color',new THREE.BufferAttribute(a,3));
   if(!m.has(key))m.set(key,[]);m.get(key).push(g)},
  finisci(s0,grp){for(const[key,lista]of m){const g=mergeGeometries(lista);piega(g,s0);agg(g,MAT[key],grp)}},
  finisciLocale(grp){for(const[key,lista]of m)agg(mergeGeometries(lista),MAT[key],grp)},
  geometria(key){return mergeGeometries(m.get(key))}}};
 // scala UV di una scatola: densità texture costante (tw = metri coperti da una ripetizione)
 const uvScatola=(g,l,h,w,tw)=>{const uv=g.attributes.uv,facce=[[w,h],[w,h],[l,w],[l,w],[l,h],[l,h]];
  for(let f=0;f<6;f++)for(let i=0;i<4;i++){const k=f*4+i;uv.setXY(k,uv.getX(k)*facce[f][0]/tw,uv.getY(k)*facce[f][1]/tw)}return g};
 // ombreggiatura morbida vicino al pavimento (y0) e al soffitto (y1)
 const ombraMuri=(y0,y1)=>(x,y)=>.62+.38*smooth(y0,y0+1.1,y)-.18*smooth(y1-1.2,y1,y);
 const ombraPav=(z0,z1)=>(x,y,z)=>.78+.22*smooth(0,.9,Math.min(z-z0,z1-z));
 let C=null; // raccoglitore della stazione in costruzione
 const B=(key,l,h,w,x,y,z,o={})=>{const sx=o.sx||Math.max(1,Math.round(l/2)),g=new THREE.BoxGeometry(l,h,w,sx,o.sy||1,o.sz||1);
  uvScatola(g,l,h,w,o.tw||2);if(o.rx)g.rotateX(o.rx);if(o.rz)g.rotateZ(o.rz);if(o.ry)g.rotateY(o.ry);
  g.translate(x,y+h/2,z);C.add(key,g,o.omb);return g};
 const PL=(key,w,h,x,y,z,o={})=>{const g=new THREE.PlaneGeometry(w,h,o.sx||Math.max(1,Math.round(w/2)),o.sy||Math.max(1,Math.round(h/1.5)));
  const uv=g.attributes.uv,tw=o.tw||2;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/tw,uv.getY(i)*h/tw);
  if(o.rx)g.rotateX(o.rx);if(o.rz)g.rotateZ(o.rz);if(o.ry)g.rotateY(o.ry);g.translate(x,y,z);C.add(key,g,o.omb);return g};
 const CY=(key,r,h,x,y,z,o={})=>{const g=new THREE.CylinderGeometry(r,o.r2??r,h,o.seg||16,1,!!o.aperta);
  const uv=g.attributes.uv,tw=o.tw||2;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*2*Math.PI*r/tw,uv.getY(i)*h/tw);
  if(o.rx)g.rotateX(o.rx);if(o.rz)g.rotateZ(o.rz);g.translate(x,y+h/2,z);C.add(key,g,o.omb);return g};
 // tubo fra due punti (corrimano, pali): almeno 12 lati
 const TB=(key,r,x0,y0,z0,x1,y1,z1,col)=>{const d=new THREE.Vector3(x1-x0,y1-y0,z1-z0),l=d.length(),
  g=new THREE.CylinderGeometry(r,r,l,14);g.translate(0,l/2,0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));
  g.translate(x0,y0,z0);C.add(key,g,col?()=>col:undefined);return g};
 // striscia locale (volta, profili): sezione [[z,y],...] estrusa lungo x con suddivisione ogni 2 m
 const profilo=(key,sez,x0,x1,o={})=>{const V=[],UV=[],I=[],k=sez.length,N=Math.max(1,Math.ceil((x1-x0)/2));let arco=[0];
  for(let j=1;j<k;j++)arco.push(arco[j-1]+Math.hypot(sez[j][0]-sez[j-1][0],sez[j][1]-sez[j-1][1]));
  for(let i=0;i<=N;i++){const x=x0+(x1-x0)*i/N;sez.forEach(([z,y],j)=>{V.push(x,y,z);UV.push(x/(o.tw||2),arco[j]/(o.tw||2))});
   if(i)for(let j=0;j<k-1;j++){const e=(i-1)*k+j;I.push(e,e+k,e+1,e+1,e+k,e+k+1)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));g.setIndex(I);g.computeVertexNormals();C.add(key,g,o.omb);return g};
 // cartelli con canvas: piani singoli (texture propria), orientati nel sistema locale poi piegati
 const cartelli=[]; // {geo,mat} da piegare con la stazione
 const CART=(mat,w,h,x,y,z,ry=0,rx=0)=>{const g=new THREE.PlaneGeometry(w,h);if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);g.translate(x,y,z);cartelli.push({g,mat})};
 const telaTesto=(w,h,disegna)=>{const c=document.createElement('canvas');c.width=w;c.height=h;disegna(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  return new THREE.MeshBasicMaterial({map:t,fog:false,side:2})};
 // materiali cartelli condivisi
 const matUscita=telaTesto(512,128,(g,w,h)=>{g.fillStyle='#256b43';g.fillRect(0,0,w,h);g.fillStyle='#f2f5f0';
  g.textAlign='center';g.textBaseline='middle';testoIn(g,'USCITA  ↑',w/2,h/2+2,w*.92,84)});
 // quello che si vede fuori dalla porta: cielo, case del borgo, marciapiede
 const matStrada=telaTesto(512,544,(g,w,h)=>{const c=g.createLinearGradient(0,0,0,h*.6);c.addColorStop(0,'#7fb0dc');c.addColorStop(1,'#dbe8ee');g.fillStyle=c;g.fillRect(0,0,w,h);
  [['#d9b98c',0,150,190],['#c79a72',150,120,235],['#e2cda4',270,140,175],['#b98563',410,102,215]].forEach(([k,x,l,a],i)=>{const y=h*.72-a;g.fillStyle=k;g.fillRect(x,y,l,a);g.fillStyle='#9a5438';g.fillRect(x-4,y-12,l+8,14);
   for(let r=0;r<2;r++)for(let j=0;j<2;j++){const X=x+l*(.2+j*.4),Y=y+26+r*72;g.fillStyle='#3f5a44';g.fillRect(X-9,Y,l*.2+18,38);g.fillStyle='#34424c';g.fillRect(X,Y,l*.2,38)}});
  g.fillStyle='#8f8a82';g.fillRect(0,h*.72,w,h*.1);g.fillStyle='#5b5c5e';g.fillRect(0,h*.82,w,h*.18);g.fillStyle='#e9e6dc';for(let x=10;x<w;x+=90)g.fillRect(x,h*.9,50,6)});
 const matMappa=telaTesto(1024,512,(g,w,h)=>{g.fillStyle='#ece7da';g.fillRect(0,0,w,h);g.strokeStyle='#8e2a2a';g.lineWidth=14;
  g.beginPath();g.moveTo(90,h*.52);g.lineTo(w-90,h*.52);g.stroke();g.fillStyle='#33302a';g.textAlign='center';
  testoIn(g,'METROPOLITANA',w/2,58,w*.8,54);FE.forEach((f,i)=>{const x=90+(w-180)*i/2;
   g.fillStyle='#ece7da';g.beginPath();g.arc(x,h*.52,26,0,7);g.fill();g.strokeStyle='#8e2a2a';g.lineWidth=9;g.stroke();
   g.fillStyle='#33302a';testoIn(g,f.b,x,h*.52+86,300,40);testoIn(g,'M',x,h*.52+3,60,44)});
  g.fillStyle='#6b675c';testoIn(g,'Piazza · Stazione ferroviaria · Aeroporto dei Tre Comuni',w/2,h-42,w*.94,34,600)});
 const matOrologio=telaTesto(256,256,(g,w,h)=>{g.fillStyle='#f0eee6';g.beginPath();g.arc(128,128,124,0,7);g.fill();
  g.fillStyle='#2c2e30';for(let i=0;i<12;i++){const a=i*Math.PI/6;g.save();g.translate(128+Math.sin(a)*104,128-Math.cos(a)*104);g.rotate(a);g.fillRect(-4,-13,8,26);g.restore()}
  g.strokeStyle='#2c2e30';g.lineCap='round';g.lineWidth=13;g.beginPath();g.moveTo(128,128);g.lineTo(128+52,128-58);g.stroke();
  g.lineWidth=9;g.beginPath();g.moveTo(128,128);g.lineTo(128-18,128-92);g.stroke();g.fillStyle='#8e2a2a';g.beginPath();g.arc(128,128,10,0,7);g.fill()});
 const matSchermo=telaTesto(256,320,(g,w,h)=>{g.fillStyle='#22303c';g.fillRect(0,0,w,h);g.fillStyle='#dce8ee';g.textAlign='center';
  testoIn(g,'BIGLIETTI',w/2,52,w*.9,44);g.fillStyle='#8e2a2a';g.fillRect(28,92,w-56,64);g.fillStyle='#fff';testoIn(g,'Corsa semplice',w/2,126,w*.84,36);
  g.fillStyle='#3c5468';g.fillRect(28,176,w-56,64);g.fillStyle='#dce8ee';testoIn(g,'Giornaliero',w/2,210,w*.84,36);
  g.fillStyle='#9fb4c0';testoIn(g,'Tocca per iniziare',w/2,h-34,w*.9,30,600)});
 const matPoster=DISEGNI.manifesto.citta.map(cit=>{const c=document.createElement('canvas');c.width=512;c.height=768;
  DISEGNI.manifesto.disegna(c.getContext('2d'),512,768,{citta:cit});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  return new THREE.MeshBasicMaterial({map:t,fog:false})});
 const matNome=FE.map(f=>telaTesto(1024,160,(g,w,h)=>{g.fillStyle='#28503f';g.fillRect(0,0,w,h);
  g.fillStyle='#8e2a2a';g.fillRect(0,h-18,w,18);g.fillStyle='#f2f5f0';g.textAlign='center';g.textBaseline='middle';
  testoIn(g,f.b,w/2,h/2-8,w*.94,104)}));
 const matDir=telaTesto(1024,192,(g,w,h)=>{g.fillStyle='#2b2e33';g.fillRect(0,0,w,h);g.fillStyle='#f2f0e8';
  g.textAlign='center';g.textBaseline='middle';testoIn(g,'Uscita ↑    ·    Binario 1',w/2,h/2,w*.94,92)});

 // ---- una stazione: guscio, banchina, atrio, scale, tornelli, dettagli ----
 const SG=[],FLAP=[]; // gruppi stazione, ante tornelli per stazione
 const costruisciStazione=(f,idx)=>{
  C=raccogli();cartelli.length=0;
  const grp=new THREE.Group();grp.visible=false;G.add(grp);SG.push(grp);
  const ombB=ombraMuri(1,3.6),ombA=ombraMuri(4.4,7.8);
  // fossa e binario: pietrisco, traversine, rotaie, canalina cavi, drenaggio
  PL('pietrisco',68,4.75,0,0,0.675,{rx:-Math.PI/2,tw:3,omb:(x,y,z)=>.55+.3*smooth(-3.2,-1,z)});
  for(let x=-33.7;x<=33.7;x+=.65)B('legno',.24,.13,2.3,x,.02,0,{tw:1,omb:()=>.5});
  for(const s of[-1,1]){B('acciaio',68,.17,.075,0,.15,s*.72,{tw:2});B('acciaioScuro',68,.05,.14,0,.1,s*.72,{tw:2})}
  B('cementoScuro',68,.22,.5,0,0,-2.85,{omb:()=>.7});            // canalina
  B('nero',68,.06,.3,0,.01,1.28,{omb:()=>.6});                    // drenaggio
  B('acciaioScuro',68,.09,.16,0,.24,-1.25,{tw:2,omb:()=>.7});    // terza rotaia coperta
  // banchina: pavimento graniglia, fronte, linea bianca, striscia gialla a rilievo
  PL('graniglia',68,5.95,0,1,4.525,{rx:-Math.PI/2,omb:ombraPav(1.55,7.5)});
  B('cementoScuro',68,1,.12,0,0,1.49,{omb:(x,y)=>.5+.4*y});
  PL('granigliaChiara',68,.16,0,1.012,1.78,{rx:-Math.PI/2,tw:2});
  B('giallo',68,.025,.4,0,1,2.13,{tw:.4});
  // parete dietro il binario (z=-3,2) e parete banchina (z=7,5, con varco scala x -1,5..1,5)
  PL('cemento',68,3.9,0,1.65,-3.2,{omb:ombraMuri(0,3.6)});
  B('piastrelleRosse',68,.3,.06,0,2.55,-3.16,{omb:()=>.9});
  for(const[x0,x1]of[[-34,-1.5],[1.5,34]]){const w=x1-x0,cx=(x0+x1)/2;
   PL('piastrelle',w,2.6,cx,2.3,7.5,{ry:Math.PI,omb:ombB});
   B('piastrelleRosse',w,.3,.06,cx,2.55,7.46,{omb:()=>.95});
   B('granito',w,.18,.08,cx,1,7.46,{omb:()=>.8})}                 // zoccolo
  // volta: arco da parete a parete, colmo y=5,2, costole ogni 4 m, strisce luce
  const sez=[];for(let i=0;i<=16;i++){const t=i/16,z=lerp(-3.2,7.5,t);sez.push([z,3.6+1.6*Math.sin(t*Math.PI)**.8])}
  // sopra la scala la volta si apre: da lì sale il vano fino all'atrio
  const yV=z=>3.6+1.6*Math.sin(clamp((z+3.2)/10.7,0,1)*Math.PI)**.8,ZV=5.2,YV=yV(ZV),yS=z=>lerp(YV,7.8,(z-ZV)/(10.5-ZV)),ombV=(x,y)=>.52+.46*smooth(3.6,5.2,y);
  for(const[a,b]of[[-34,-1.5],[1.5,34]])profilo('cemento',sez,a,b,{tw:3,omb:ombV});
  profilo('cemento',[...sez.filter(q=>q[0]<ZV-.05),[ZV,YV]],-1.5,1.5,{tw:3,omb:ombV});
  for(let x=-32;x<=32;x+=4)profilo('cemento',(x?sez:[...sez.filter(q=>q[0]<ZV-.05),[ZV,YV]]).map(([z,y])=>[z,y-.06]),x-.1,x+.1,{tw:3,omb:()=>.8});
  for(let x=-28;x<=28;x+=8){B('acciaioScuro',3.6,.09,.34,x,4.86,4.6,{omb:()=>.8});
   B('lampada',3.4,.05,.24,x,4.8,4.6);TB('acciaioScuro',.025,x-1.4,4.95,4.6,x-1.4,5.35,4.6);TB('acciaioScuro',.025,x+1.4,4.95,4.6,x+1.4,5.35,4.6)}
  // testate x=±34 con portale galleria
  for(const sx of[-1,1]){const sh=new THREE.Shape();
   sh.moveTo(-3.2,-.2);sh.lineTo(7.5,-.2);sh.lineTo(7.5,3.6);
   for(let i=1;i<=12;i++){const t=i/12;sh.lineTo(lerp(7.5,-3.2,t),3.6+1.6*Math.sin(t*Math.PI)**.8)}
   const ho=new THREE.Path();ho.absellipse(0,1.75,2.75,2.5,0,Math.PI*2,true);sh.holes.push(ho);
   const g=new THREE.ShapeGeometry(sh,24);const uv=g.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/3,uv.getY(i)/3);
   g.rotateY(-Math.PI/2);g.translate(sx*34,0,0);C.add('cemento',g,(x,y)=>.55+.4*smooth(0,3,y));
   const anello=new THREE.TorusGeometry(2.72,.14,10,40);anello.scale(1,.92,1);anello.rotateY(Math.PI/2);
   anello.translate(sx*33.9,1.75,0);C.add('cementoScuro',anello,()=>.75)}
  // colonne in banchina con fascia rossa e base
  for(const x of[-25.5,-17,-8.5,8.5,17,25.5]){CY('piastrelle',.34,2.9,x,1,5.6,{seg:20,tw:2,omb:ombB});
   CY('piastrelleRosse',.355,.3,x,2.55,5.6,{seg:20,tw:2});CY('granito',.42,.22,x,1,5.6,{seg:20,tw:1})}
  // ---- scala 1: banchina (z=4,5,y=1) -> atrio (z=10,5,y=4,4), 20 gradini da 17 cm, larga 3 m ----
  for(let i=0;i<20;i++){const z=4.5+i*.3,y=1+i*.17;
   B('granito',3,.17,.32,0,y,z+.15,{tw:1.2,omb:(x,yy,zz,nx,ny)=>ny>.5?1:.68});
   B('nero',3,.02,.07,0,y+.17,z+.05,{tw:1,omb:()=>.85})}          // antisdrucciolo
  for(const s of[-1,1]){ // guance laterali del vano scala + corrimano acciaio
   const parete=(pt,om)=>{const sh=new THREE.Shape();pt.forEach(([z,y],i)=>i?sh.lineTo(z,y):sh.moveTo(z,y));const g=new THREE.ShapeGeometry(sh),uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/2,uv.getY(i)/2);g.rotateY(-Math.PI/2);g.translate(s*1.5,0,0);C.add('piastrelle',g,om)};
   const cur=[];for(let i=0;i<=10;i++){const z=lerp(ZV,7.5,i/10);cur.push([z,yV(z)])}
   parete([[4.5,1],[7.5,1],[7.5,2.87],[4.5,1.17]],()=>.7);                              // fianco sotto i gradini
   parete([[7.5,1],[10.5,1],[10.5,7.8],[7.5,yS(7.5)]],(x,y)=>.65+.35*smooth(1,4.4,y));  // vano fra banchina e atrio
   parete([...cur,[7.5,yS(7.5)]],()=>.85);                                              // vano sopra la volta
   TB('acciaio',.035,s*1.32,1.95,4.35,s*1.32,5.35,10.35);
   for(let i=0;i<=4;i++){const z=4.6+i*1.45,y=1+(z-4.5)/6*3.4;TB('acciaio',.022,s*1.32,y,z,s*1.32,y+.92,z)}}
  profilo('cemento',[[ZV,YV],[10.5,7.8]],-1.5,1.5,{tw:3,omb:()=>.72}); // soffitto parallelo alla scala, 3,3 m sopra i gradini
  B('lampada',2.2,.05,.3,0,yS(8.6)-.14,8.6);
  for(const s of[-1,1])B('cemento',7.5,1.15,3,s*5.25,3.3,9,{tw:3,omb:()=>.65});
  // ---- atrio: x -9..9, z 10,5..18, pavimento y=4,4, soffitto y=7,8 ----
  PL('granigliaChiara',18,7.5,0,4.4,14.25,{rx:-Math.PI/2,omb:ombraPav(10.5,18)});
  PL('cemento',18,7.5,0,7.8,14.25,{rx:Math.PI/2,tw:3,omb:()=>.72});
  for(let x=-7.5;x<=7.5;x+=3)B('cemento',.38,.22,7.5,x,7.58,14.25,{omb:()=>.72}); // travi
  for(const x of[-6,0,6])for(const z of[12.3,16.2]){B('acciaioScuro',2.4,.08,.6,x,7.36,z);B('lampada',2.25,.05,.48,x,7.3,z)}
  // pareti atrio: sud z=10,5 con varco scala, nord z=18, ovest x=-9, est x=9 con varco scala 2
  for(const[x0,x1]of[[-9,-1.5],[1.5,9]])PL('piastrelle',x1-x0,3.4,(x0+x1)/2,6.1,10.5,{omb:ombA});
  PL('piastrelle',18,3.4,0,6.1,18,{ry:Math.PI,omb:ombA});
  PL('piastrelle',7.5,3.4,-9,6.1,14.25,{ry:Math.PI/2,omb:ombA});
  PL('piastrelle',3,3.4,9,6.1,12,{ry:-Math.PI/2,omb:ombA});
  PL('piastrelle',1.5,3.4,9,6.1,17.25,{ry:-Math.PI/2,omb:ombA});
  PL('piastrelle',3,1.1,9,7.25,15,{ry:-Math.PI/2,omb:ombA});
  B('piastrelleRosse',18,.3,.06,0,6.35,17.96);B('piastrelleRosse',.06,.3,7.5,-8.96,6.35,14.25);
  B('granito',18,.18,.08,0,4.4,17.95);B('granito',.08,.18,7.5,-8.95,4.4,14.25);
  // ---- tornelli: 4 passaggi da 0,9 m a z=13, corpi acciaio, ante vetro che si aprono, recinzione vetro ai lati ----
  const passaggi=[-1.77,-.59,.59,1.77],ante=[];
  for(let i=0;i<5;i++){const x=-2.36+i*1.18;
   B('acciaio',.28,1.02,1.1,x,4.4,13,{tw:1,omb:(xx,y)=>.75+.25*smooth(4.4,5.4,y)});
   B('nero',.3,.06,1.12,x,5.42,13,{tw:1});
   B('lampada',.16,.03,.16,x,5.48,12.62)}                          // spia luminosa
  for(const s of[-1,1]){B('vetro',6.4,1.05,.04,s*5.75,4.45,13,{tw:2});B('acciaio',6.4,.06,.07,s*5.75,5.5,13,{tw:2});
   for(let x=3;x<=8.6;x+=1.4)CY('acciaio',.03,1.1,s*x,4.4,13,{seg:12,tw:.5})}
  for(const px of passaggi)ante.push({px,ap:0}); // ante vetro: un solo InstancedMesh per stazione
  {const g=new THREE.BoxGeometry(.86,.78,.03);g.translate(.43,0,0);
   const im=new THREE.InstancedMesh(g,MAT.vetro,passaggi.length);
   im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);im.frustumCulled=false;
   im.userData.fermo=0;im.userData.vd=0;im.userData.no=1;grp.add(im);ante.mesh=im}
  FLAP.push(ante);
  {const gx=7.45,gz=16.75; // gabbiotto: telaio acciaio, vetri, bancone, tetto
   B('acciaioScuro',2.3,.14,1.7,gx,6.78,gz,{tw:1});B('graniglia',2.3,.1,1.7,gx,4.4,gz,{omb:()=>.9});
   B('legno',2.1,.06,.5,gx,5.42,gz-.72,{tw:1});
   for(const dx of[-1.08,1.08])for(const dz of[-.78,.78])CY('acciaio',.045,2.38,gx+dx,4.4,gz+dz,{seg:12,tw:.5});
   B('vetro',2.16,1.5,.04,gx,5.45,gz-.78,{tw:2});B('vetro',.04,1.5,1.56,gx-1.08,5.45,gz,{tw:2});
   B('piastrelle',2.16,1.05,.08,gx,4.4,gz-.78,{tw:2,omb:ombA});B('piastrelle',.08,1.05,1.56,gx-1.08,4.4,gz,{tw:2,omb:ombA});
   B('piastrelle',2.16,2.38,.08,gx,4.4,gz+.78,{tw:2,omb:ombA});B('piastrelle',.08,2.38,1.56,gx+1.08,4.4,gz,{tw:2,omb:ombA});
   CART(matSchermo,.62,.8,gx-.5,6.15,gz-.81,Math.PI)}
  // validatori e biglietterie automatiche (lato non pagato)
  for(const x of[-6.2,-4.6]){B('acciaio',1.05,1.85,.55,x,4.4,17.62,{tw:1,omb:ombA});
   B('nero',.8,.06,.06,x,5.02,17.32);CART(matSchermo,.72,.95,x,5.62,17.33,Math.PI)}
  for(const x of[-3.4,3.4]){CY('acciaio',.09,1.05,x,4.4,13.9,{seg:14,tw:.6});B('nero',.24,.1,.3,x,5.45,13.9,{rz:.3})}
  // ---- scala 2: atrio (x=9,y=4,4) -> strada (x=21,y=10,4), 36 gradini, pianerottolo a metà, larga 3 m ----
  const gradino=(x,y)=>{B('granito',.32,.17,3,x,y,15,{tw:1.2,omb:(xx,yy,zz,nx,ny)=>ny>.5?1:.68});
   B('nero',.07,.02,3,x-.1,y+.17,15,{tw:1,omb:()=>.85})};
  for(let i=0;i<18;i++)gradino(9.15+i*.3,4.4+i*(3/18));
  B('graniglia',1.5,.18,3,15,7.22,15,{omb:()=>.95});              // pianerottolo
  for(let i=0;i<18;i++)gradino(15.9+i*.3,7.4+i*(3/18));
  PL('granigliaChiara',2.2,3,22.1,10.4,15,{rx:-Math.PI/2,omb:()=>1}); // sbarco in cima
  for(const s of[-1,1]){const z=15+s*1.5; // pareti corridoio scala 2
   PL('piastrelle',14.5,3.4,16.25,6.1,z,{ry:s>0?Math.PI:0,omb:ombA});
   const sh=new THREE.Shape();sh.moveTo(9,7.8);sh.lineTo(23.2,13.8);sh.lineTo(23.2,7.8);sh.closePath();
   const g=new THREE.ShapeGeometry(sh);const uv=g.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/2,uv.getY(i)/2);
   g.translate(0,0,z);C.add('cemento',g,()=>.78);
   TB('acciaio',.035,9.2,5.35,z-s*.18,14.4,8.35,z-s*.18);
   TB('acciaio',.035,15.7,8.35,z-s*.18,21.2,11.35,z-s*.18);
   for(let i=0;i<=5;i++){const x=9.5+i*2.3,y=4.4+clamp((x-9)/12,0,1)*6;TB('acciaio',.022,x,y,z-s*.18,x,y+.92,z-s*.18)}}
  PL('cemento',15.4,3.2,16.1,10.8,15,{rx:-Math.PI/2,rz:Math.atan2(6,14.2),tw:3,omb:()=>.75}); // soffitto inclinato
  B('lampada',2.4,.05,.3,12,8.6,15);B('lampada',2.4,.05,.3,18,11.4,15);
  for(const s of[-1,1])B('piastrelleRosse',13.6,.3,.06,15.6,7.55,15+s*1.44,{rz:Math.atan2(6,13.6),omb:()=>.9});
  // in cima: luce chiara del giorno (apertura luminosa) e cartello uscita
  // porta vera: due ante di vetro col telaio, maniglioni e la strada che si vede fuori
  CART(matStrada,3.1,3.3,23.42,12.05,15,-Math.PI/2);
  B('acciaioScuro',.2,3.4,.2,23.2,10.4,13.5);B('acciaioScuro',.2,3.4,.2,23.2,10.4,16.5);B('acciaioScuro',.2,.2,3.2,23.2,13.6,15);
  B('acciaioScuro',.14,.12,2.9,23.2,12.75,15);B('acciaio',.3,.03,2.9,23.1,10.4,15);
  for(const s of[-1,1]){const z=15+s*.71; // anta: montanti, traversi, vetro, maniglione
   for(const e of[-1,1])B('acciaioScuro',.07,2.35,.09,23.2,10.42,z+e*.65);
   for(const y of[10.42,12.66])B('acciaioScuro',.07,.1,1.38,23.2,y,z);
   B('vetro',.03,2.2,1.24,23.2,10.5,z,{tw:2});TB('acciaio',.024,23.08,11.42,z-.5,23.08,11.42,z+.5);
   for(const e of[-.45,.45])TB('acciaio',.016,23.08,11.42,z+e,23.18,11.42,z+e)}
  CART(matUscita,1.7,.42,22.9,13.15,15,-Math.PI/2);
  // ---- dettagli banchina: panchine, cestini, nome ogni 8 m, manifesti, mappa, orologio, segnali ----
  for(const x of[-24,-10,10,24]){ // panchina: doghe legno, gambe acciaio
   for(let i=0;i<3;i++)B('legno',3.2,.05,.16,x,1.44,6.78+i*.19,{tw:1.4});
   for(let i=0;i<2;i++)B('legno',3.2,.14,.05,x,1.72+i*.24,7.28,{tw:1.4,rx:-.16});
   for(const s of[-1,1]){B('acciaioScuro',.08,.44,.62,x+s*1.42,1,6.98,{tw:.8});B('acciaioScuro',.08,.75,.08,x+s*1.42,1.44,7.3,{tw:.8,rx:-.16})}}
  for(const x of[-17,17]){CY('acciaio',.3,.72,x,1,7.05,{seg:18,tw:.8,omb:ombB});CY('nero',.26,.05,x,1.72,7.05,{seg:18,tw:.8})}
  for(let x=-28;x<=28;x+=8)CART(matNome[idx],3.4,.53,x,3.12,7.44,Math.PI);       // nome fermata ogni 8 m
  for(let x=-24;x<=24;x+=16)CART(matNome[idx],3.4,.53,x,3.12,-3.14,0);           // anche oltre il binario
  [-26,-10,10,26].forEach((x,i)=>{B('acciaioScuro',1.34,1.94,.06,x,1.28,7.45,{tw:1});
   CART(matPoster[(idx+i)%matPoster.length],1.2,1.8,x,2.25,7.41,Math.PI)});     // 4 manifesti da insegne.js
  for(const x of[-18,18]){B('acciaioScuro',1.94,1.14,.06,x,1.62,7.45,{tw:1});CART(matMappa,1.8,.9,x,2.19,7.41,Math.PI)}
  CART(matMappa,2.7,1.35,-8.93,6.25,14.25,Math.PI/2);                            // mappa grande in atrio
  B('acciaioScuro',.06,1.5,2.85,-8.97,5.5,14.25,{tw:1});
  // orologio a doppia faccia appeso sopra la banchina
  CY('acciaioScuro',.42,.12,0,3.35,4.6,{seg:24,tw:.8,rz:Math.PI/2});
  CART(matOrologio,.78,.78,-.07,3.77,4.6,-Math.PI/2);CART(matOrologio,.78,.78,.07,3.77,4.6,Math.PI/2);
  TB('acciaioScuro',.03,0,4.19,4.6,0,5.1,4.6);
  for(const x of[-16,16]){CART(matDir,2.6,.49,x+.015,3.55,4.6,Math.PI/2);CART(matDir,2.6,.49,x-.015,3.55,4.6,-Math.PI/2);
   TB('acciaioScuro',.025,x,3.8,4.6,x,4.9,4.6)}                                  // cartelli appesi
  CART(matUscita,1.7,.42,0,YV-.3,ZV-.03,Math.PI);B('nero',1.78,.5,.03,0,YV-.55,ZV);                                   // uscita sopra scala 1
  CART(matUscita,1.7,.42,8.93,6.95,15,-Math.PI/2);                               // uscita verso scala 2
  CART(matUscita,1.7,.42,-4,6.9,10.56,0);
  for(const x of[-20,20]){B('nero',.55,.32,.22,x,3.05,7.32,{rx:.35});}            // altoparlanti
  for(const[x,z,ry]of[[-32.5,7.15,.6],[32.5,7.15,-.6],[-8.6,17.6,.8],[8.6,11,2.4]]){ // telecamere
   B('nero',.34,.13,.13,x,(z>10?7.35:3.3),z,{ry});CY('nero',.045,.08,x+Math.sin(ry)*.2,(z>10?7.3:3.25),z-Math.cos(ry)*.2,{seg:12,rx:Math.PI/2})}
  for(const[x,y,z]of[[-2.3,1,7.12],[2.3,1,7.12],[3.1,4.4,12.2],[-8.55,4.4,16.8]]){ // estintori
   CY('rosso',.09,.52,x,y,z,{seg:14,tw:.5});CY('nero',.03,.12,x,y+.52,z,{seg:10,tw:.3});
   B('nero',.05,.16,.05,x+.07,y+.48,z,{rz:.5})}
  // cavi e canaline in stazione, segnali luminosi ai portali
  B('acciaioScuro',68,.14,.3,0,3.05,-3.02,{omb:()=>.7});
  for(const dy of[0,.12])TB('nero',.028,-34,3.28+dy,-3.05,34,3.28+dy,-3.05);
  for(const sx of[-1,1]){B('nero',.18,.62,.18,sx*32.8,1,-2.2);
   CY('lampada',.055,.05,sx*32.8,1.42,-2.2,{seg:12,rz:Math.PI/2});
   B('rosso',.2,.1,.2,sx*32.8,1.62,-2.2)}
  C.finisci(f.s,grp);
  {const perMat=new Map();for(const{g,mat}of cartelli){if(!perMat.has(mat))perMat.set(mat,[]);perMat.get(mat).push(g)}
   for(const[mat,lista]of perMat){const g=mergeGeometries(lista);piega(g,f.s);agg(g,mat,grp)}}
  // in superficie: foro nel terreno e scala vera (bocche.js), lontano da strade e lampioni
  {const[x,z,ry]=[[-575.4,1966,-Math.PI/2],[-333,2046,Math.PI],[437,2636,0]][FE.indexOf(f)];let y=-1e9;for(const u of[-4,0,4])for(const v of[-1.5,1.5])y=Math.max(y,suolo(x+u*Math.cos(ry)+v*Math.sin(ry),z-u*Math.sin(ry)+v*Math.cos(ry)));const b=bocca({W,addSol,quad,f:{x,y:y+.04,z,ry,nome:f.b}});f.ux=b.x;f.uz=b.z;f.a=b.a;LU.push({c:'staz',n:'Metro: '+f.n,x:b.x,z:b.z,a:b.a+Math.PI})}
 };
 FE.forEach(costruisciStazione);fora(W.grp);


 // ================= treno: 3 carrozze da 17 m, porte doppie, interno completo =================
 const COL={};for(const[n,c]of Object.entries({crema:0xd9d6cf,cremaInt:0xe3ded2,grigio:0x6b6e72,grigioCh:0x9a9da0,
  scuro:0x33363b,nero:0x222428,rosso:0x8e2a2a,giallo:0xd9a520,sedile:0x7e3535,sedile2:0x46525c,
  pavimento:0x4c4f52,tetto:0x8b8e91,acciaioT:0xb4b8ba,caldo:0xfff1d6,luceRossa:0xd43a2e}))
  {const t=new THREE.Color(c);COL[n]=[t.r,t.g,t.b]}
 const tinta=(c,f)=>[c[0]*f,c[1]*f,c[2]*f];
 const PORTE=[-22.8,-17.3,-11.8,-5.5,0,5.5,11.8,17.3,22.8]; // centri porte nel sistema stazione
 const ATLANTE=(reg,w,h,x,y,z,ry=0,rx=0,col=COL.crema)=>{const g=new THREE.PlaneGeometry(w,h),uv=g.attributes.uv;
  const[u0,v1,u1,v0]=[reg[0]/1024,1-reg[1]/512,reg[2]/1024,1-reg[3]/512];
  for(let i=0;i<uv.count;i++)uv.setXY(i,lerp(u0,u1,uv.getX(i)),lerp(v0,v1,uv.getY(i)));
  if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);g.translate(x,y,z);C.add('trenoBase',g,()=>col)};
 const REG={mappa:[0,0,512,128],display:[512,0,1024,128],uscita:[0,128,256,384],
  non:[256,128,512,384],pulsante:[512,128,768,384],bianco:[768,128,1024,384]};
 const BIANCO=(l,h,w,x,y,z,col,o={})=>{const g=new THREE.BoxGeometry(l,h,w),uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,lerp(.78,.98,uv.getX(i)),lerp(.32,.68,uv.getY(i)));
  if(o.rz)g.rotateZ(o.rz);if(o.rx)g.rotateX(o.rx);g.translate(x,y+h/2,z);C.add('trenoBase',g,()=>col)};
 const RUOTA=(x,z)=>{const g=new THREE.CylinderGeometry(.42,.42,.14,20);g.rotateX(Math.PI/2);g.translate(x,.42,z);
  C.add('treno',g,()=>COL.nero);
  const d=new THREE.CylinderGeometry(.2,.2,.16,16);d.rotateX(Math.PI/2);d.translate(x,.42,z);
  C.add('treno',d,()=>COL.grigio)};
 const TRG=new THREE.Group();TRG.visible=false;G.add(TRG);
 const CAR=[],CAR_M=[new THREE.Matrix4(),new THREE.Matrix4(),new THREE.Matrix4()];
 const costruisciCarrozza=ci=>{
  C=raccogli();const grp=new THREE.Group();TRG.add(grp);CAR.push(grp);
  const cabL=ci===0,cabR=ci===2;
  // telaio, sottocassa, pavimento
  B('treno',16.7,.42,2.3,0,.5,0,{omb:()=>COL.scuro,tw:2});
  for(const bx of[-3.4,0,3.4])B('treno',2.2,.4,1.7,bx,.18,0,{omb:()=>COL.nero,tw:1.5});
  B('graniglia',17,.1,2.72,0,.92,0,{omb:()=>.5,tw:1.6});
  for(const dc of[-5.5,0,5.5])for(const s of[-1,1])
   B('treno',1.44,.018,.2,dc,1.005,s*1.2,{omb:()=>COL.giallo,tw:.5});
  // pareti laterali con finestre e porte
  const tratti=[[-8.5,-6.2],[-4.8,-.7],[.7,4.8],[6.2,8.5]];
  for(const s of[-1,1]){
   B('treno',17,.5,.09,0,.5,s*1.355,{omb:()=>tinta(COL.grigio,.85),tw:2});       // gonna
   for(const[x0,x1]of tratti){const l=x1-x0,cx=(x0+x1)/2;
    B('treno',l,.87,.09,cx,.55,s*1.355,{omb:()=>tinta(COL.crema,.92),tw:2});     // sottofinestra
    B('treno',l,.22,.105,cx,1.42,s*1.355,{omb:()=>COL.rosso,tw:2});             // fascia rossa
    B('treno',l,.56,.09,cx,2.52,s*1.355,{omb:()=>COL.crema,tw:2});              // sopra finestra
    B('treno',l,.64,.04,cx,1.0,s*1.29,{omb:()=>COL.cremaInt,tw:2});             // rivestimento interno
    B('treno',l,.48,.04,cx,2.52,s*1.29,{omb:()=>COL.cremaInt,tw:2});
    PL('vetro',l-.1,.86,cx,2.08,s*1.345,{tw:2});                                // vetrata continua
    const nb=Math.max(1,Math.round(l/1.35));
    for(let i=0;i<=nb;i++)B('treno',.2,.9,.1,x0+l*i/nb,1.62,s*1.355,{omb:()=>COL.crema,tw:1});
    B('treno',l,.07,.11,cx,1.6,s*1.355,{omb:()=>COL.scuro,tw:2});               // guarnizione bassa
    B('treno',l,.07,.11,cx,2.48,s*1.355,{omb:()=>COL.scuro,tw:2})}
   for(const dc of[-5.5,0,5.5]){
    B('treno',1.5,.2,.09,dc,2.9,s*1.355,{omb:()=>COL.crema,tw:1.5});            // sopra porta
    B('treno',1.46,.07,.12,dc,2.86,s*1.355,{omb:()=>COL.scuro,tw:1.5});         // guarnizione
    for(const e of[-1,1])B('treno',.07,1.92,.12,dc+e*.72,1.0,s*1.355,{omb:()=>COL.scuro,tw:.6});
    ATLANTE(REG.mappa,1.56,.39,dc,2.68,s*1.26,s>0?Math.PI:0);                   // mappa sopra porta
    ATLANTE(REG.pulsante,.3,.3,dc+.95,1.72,s*1.26,s>0?Math.PI:0)}               // pulsante apertura
   // sedili sagomati lungo le pareti, fra le porte
   for(const[x0,x1]of tratti){const l=x1-x0,cx=(x0+x1)/2,n=Math.max(1,Math.floor(l/.58));
    B('treno',l,.34,.1,cx,1.0,s*1.2,{omb:()=>COL.scuro,tw:1.5});
    for(let i=0;i<n;i++){const x=cx-l/2+.29+i*.58,col=i%2?COL.sedile:COL.sedile2;
     B('treno',.54,.15,.47,x,1.34,s*1.03,{omb:()=>col,tw:.8});
     CY('treno',.075,.54,x,1.41,s*.81,{seg:12,rz:Math.PI/2,tw:.6,omb:()=>tinta(col,1.12)});
     B('treno',.54,.66,.13,x,1.46,s*1.25,{rx:s*.1,omb:()=>tinta(col,.94),tw:.8});
     CY('treno',.06,.54,x,2.1,s*1.29,{seg:12,rz:Math.PI/2,tw:.6,omb:()=>tinta(col,1.1)})}
    for(const e of[-1,1]){B('vetro',.04,.82,.55,cx+e*(l/2-.02),1.45,s*1.02,{tw:1}); // schermo fine panca
     TB('treno',.025,cx+e*(l/2-.02),2.32,s*.78,cx+e*(l/2-.02),2.32,s*1.28,COL.acciaioT)}}
   // pali gialli alle porte e corrimano sopra i sedili
   for(const dc of[-5.5,0,5.5])for(const e of[-1,1])
    CY('treno',.03,2.28,dc+e*.98,1.0,s*.94,{seg:14,tw:.5,omb:()=>COL.giallo});
   TB('treno',.026,-8.1,2.66,s*1.08,8.1,2.66,s*1.08,COL.giallo)}
  for(const px of[-2.75,2.75])CY('treno',.032,2.3,px,1.0,0,{seg:14,tw:.5,omb:()=>COL.giallo});
  // tetto curvo, soffitto, luci, canaline, corrimano a soffitto per le maniglie
  const arco=[];for(let i=0;i<=12;i++){const t=i/12;arco.push([lerp(-1.42,1.42,t),3.02+.58*Math.sin(t*Math.PI)**.75])}
  profilo('treno',arco,-8.5,8.5,{tw:2.4,omb:()=>COL.tetto});
  PL('treno',16.9,2.62,0,3.3,0,{rx:Math.PI/2,tw:2,omb:()=>COL.cremaInt});
  for(const s of[-1,1]){BIANCO(13.5,.045,.52,0,3.19,s*.62,COL.caldo);
   B('treno',13.5,.09,.34,0,3.3,s*.62,{omb:()=>COL.grigioCh,tw:2});
   B('treno',17,.05,.62,0,3.13,s*1.28,{rx:s*.62,omb:()=>COL.cremaInt,tw:2});
   TB('treno',.026,-8,3.02,s*.55,8,3.02,s*.55,COL.giallo);
   for(const px of[-6,-2,2,6])TB('treno',.02,px,3.02,s*.55,px,3.3,s*.55,COL.giallo)}
  for(const bx of[-3.6,3.6]){B('treno',3.3,.3,1.55,bx,3.5,0,{omb:()=>COL.grigio,tw:1.6});
   for(let i=0;i<5;i++)B('treno',.08,.34,1.3,bx-1.3+i*.65,3.5,0,{omb:()=>COL.scuro,tw:.8})}
  // testate: cabina arrotondata fuori, soffietto di passaggio dentro
  for(const e of[-1,1]){const cab=(e<0&&cabL)||(e>0&&cabR),ry=e>0?Math.PI/2:-Math.PI/2;
   for(const s of[-1,1])CY('treno',.3,2.55,e*8.38,.5,s*1.14,{seg:16,tw:1.4,omb:()=>COL.crema});
   const cap=new THREE.Shape();cap.moveTo(-1.42,3.02);
   for(let i=1;i<=12;i++){const t=i/12;cap.lineTo(lerp(-1.42,1.42,t),3.02+.58*Math.sin(t*Math.PI)**.75)}
   cap.lineTo(1.42,2.9);cap.lineTo(-1.42,2.9);cap.closePath();
   const cg=new THREE.ShapeGeometry(cap,8),cuv=cg.attributes.uv;
   for(let i=0;i<cuv.count;i++)cuv.setXY(i,cuv.getX(i)/2.4,cuv.getY(i)/2.4);
   cg.rotateY(ry);cg.translate(e*8.5,0,0);C.add('treno',cg,()=>COL.crema);
   if(cab){
    B('treno',.14,.95,2.5,e*8.48,.5,0,{omb:()=>tinta(COL.crema,.92),tw:2});
    B('treno',.15,.22,2.5,e*8.48,1.42,0,{omb:()=>COL.rosso,tw:2});
    B('treno',.3,.62,2.3,e*8.52,.14,0,{rz:e*.22,omb:()=>COL.scuro,tw:1.6});      // muso inclinato basso
    PL('vetro',2.15,.92,e*8.56,2.38,0,{ry,tw:2});                               // parabrezza
    B('treno',.08,1.0,.1,e*8.54,1.9,0,{omb:()=>COL.scuro,tw:.6});
    B('treno',.06,.7,.045,e*8.6,1.95,.45,{rz:e*.5,omb:()=>COL.nero,tw:.4});     // tergicristallo
    ATLANTE(REG.display,1.8,.45,e*8.57,3.14,0,ry);
    for(const s of[-1,1]){B('treno',.1,.34,.62,e*8.53,1.06,s*.92,{omb:()=>COL.scuro,tw:.8});
     const f=new THREE.CylinderGeometry(.115,.115,.07,18);f.rotateZ(Math.PI/2);f.translate(e*8.6,1.24,s*.8);
     const fuv=f.attributes.uv;for(let i=0;i<fuv.count;i++)fuv.setXY(i,lerp(.78,.98,fuv.getX(i)),lerp(.32,.68,fuv.getY(i)));
     C.add('trenoBase',f,()=>COL.caldo);                                        // faro
     const t2=new THREE.CylinderGeometry(.07,.07,.07,14);t2.rotateZ(Math.PI/2);t2.translate(e*8.6,1.24,s*1.08);
     const tuv=t2.attributes.uv;for(let i=0;i<tuv.count;i++)tuv.setXY(i,lerp(.78,.98,tuv.getX(i)),lerp(.32,.68,tuv.getY(i)));
     C.add('trenoBase',t2,()=>COL.luceRossa)}                                   // luce rossa
    B('treno',.5,.22,.3,e*8.72,.42,0,{omb:()=>COL.nero,tw:.8});                 // gancio
    B('treno',.1,1.9,2.6,e*8.42,1.0,0,{omb:()=>COL.cremaInt,tw:2})}             // parete cabina interna
   else{
    for(const s of[-1,1])B('treno',.1,2.05,.78,e*8.46,1.0,s*1.0,{omb:()=>COL.cremaInt,tw:1.6});
    B('treno',.1,.95,1.3,e*8.46,2.98,0,{omb:()=>COL.cremaInt,tw:1.6});
    for(let k=0;k<3;k++){const d=.1+k*.09;                                      // soffietto a coste
     B('treno',.07,.14,1.42,e*(8.52+d),2.92,0,{omb:()=>tinta(COL.scuro,1-k*.12),tw:.8});
     for(const s of[-1,1])B('treno',.07,2.0,.14,e*(8.52+d),.98,s*.66,{omb:()=>tinta(COL.scuro,1-k*.12),tw:.8})}
    B('treno',.55,.07,1.3,e*8.68,.93,0,{omb:()=>COL.pavimento,tw:1});           // pedana passaggio
    ATLANTE(e>0?REG.uscita:REG.non,.66,.66,e*8.4,2.15,.95,e>0?-Math.PI/2:Math.PI/2)}}
  // carrelli: telaio, ruote, assi, molle, motore
  for(const bx of[-5.9,5.9]){
   B('treno',2.7,.34,1.95,bx,.34,0,{omb:()=>COL.nero,tw:1.6});
   B('treno',1.3,.5,1.1,bx,.3,0,{omb:()=>COL.scuro,tw:1.2});
   for(const dx of[-.95,.95]){TB('treno',.07,bx+dx,.42,-.85,bx+dx,.42,.85,COL.scuro);
    for(const s of[-1,1]){RUOTA(bx+dx,s*.72);
     CY('treno',.1,.34,bx+dx,.62,s*.95,{seg:12,tw:.5,omb:()=>COL.grigio})}}}
  C.finisciLocale(grp);return grp};
 for(let i=0;i<3;i++)costruisciCarrozza(i);
 // ante delle porte: geometria unica, 36 istanze; vetro anta separato
 const antaGeo=(()=>{C=raccogli();
  B('treno',.68,.42,.055,0,0,0,{omb:()=>tinta(COL.crema,.92),tw:1});
  B('treno',.68,.22,.06,0,.42,0,{omb:()=>COL.rosso,tw:1});
  B('treno',.68,.3,.055,0,.64,0,{omb:()=>COL.crema,tw:1});
  B('treno',.68,.38,.055,0,1.54,0,{omb:()=>COL.crema,tw:1});
  for(const e of[-1,1]){B('treno',.11,.62,.06,e*.285,.94,0,{omb:()=>COL.crema,tw:.6});
   B('treno',.035,1.92,.07,e*.335,0,0,{omb:()=>COL.scuro,tw:.4})}
  B('treno',.68,.06,.07,0,1.86,0,{omb:()=>COL.scuro,tw:.8});
  return C.geometria('treno')})();
 const antaVetroGeo=new THREE.PlaneGeometry(.46,.58);antaVetroGeo.translate(0,1.25,0);
 const ANTE=new THREE.InstancedMesh(antaGeo,MAT.treno,36);
 const ANTEV=new THREE.InstancedMesh(antaVetroGeo,MAT.vetro,36);
 for(const im of[ANTE,ANTEV]){im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  im.frustumCulled=false;im.userData.fermo=0;im.userData.vd=0;im.userData.no=1;TRG.add(im)}
 // maniglie appese che oscillano: 36 istanze
 const manigliaGeo=(()=>{C=raccogli();
  B('treno',.04,.3,.016,0,-.3,0,{omb:()=>COL.scuro,tw:.4});
  const t=new THREE.TorusGeometry(.078,.02,10,20);t.scale(1,1.3,1);t.translate(0,-.42,0);
  const uv=t.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.3,uv.getY(i)*.3);
  C.add('treno',t,()=>COL.giallo);return C.geometria('treno')})();
 const MANIGLIE=new THREE.InstancedMesh(manigliaGeo,MAT.treno,36);
 MANIGLIE.instanceMatrix.setUsage(THREE.DynamicDrawUsage);MANIGLIE.frustumCulled=false;
 MANIGLIE.userData.fermo=0;MANIGLIE.userData.vd=0;MANIGLIE.userData.no=1;TRG.add(MANIGLIE);
 const MAN_POS=[];for(let i=0;i<3;i++)for(const s of[-1,1])for(const x of[-7,-4.2,-1.4,1.4,4.2,7])
  MAN_POS.push([i,x,s*.55]);
 // stato del treno e sua grafica (posizioni carrozze, ante, maniglie) senza allocazioni
 const TR={s:FE[1].s,dir:1,fase:'aperte',t:0,v:0,ap:1,fermata:1,prossima:2,bip:0,acc:0,tempo:0};
 const graficaTreno=()=>{
  for(let i=0;i<3;i++){atIn(TR.s+(i-1)*17.3,0,tmp);
   CAR[i].position.set(tmp.x,tmp.y,tmp.z);CAR[i].rotation.y=Math.atan2(-tmp.tz,tmp.tx);
   _q.setFromAxisAngle(_su,CAR[i].rotation.y);_v.copy(CAR[i].position);
   CAR_M[i].compose(_v,_q,_uno)}
  let k=0;
  for(let i=0;i<3;i++)for(const s of[-1,1])for(const dc of[-5.5,0,5.5])for(const l of[-1,1]){
   _v.set(dc+l*(.35+TR.ap*.66),1.0,s*(1.37+TR.ap*.07));_q.identity();
   _m2.compose(_v,_q,_uno);_m.multiplyMatrices(CAR_M[i],_m2);
   ANTE.setMatrixAt(k,_m);ANTEV.setMatrixAt(k,_m);k++}
  ANTE.instanceMatrix.needsUpdate=true;ANTEV.instanceMatrix.needsUpdate=true;
  const osc=clamp(-TR.acc*.055,-.34,.34);
  MAN_POS.forEach((p,j)=>{const a=osc+Math.sin(TR.tempo*2.2+j*1.7)*.028*(TR.v>1?1:.25);
   _v.set(p[1],3.02,p[2]);_q.setFromAxisAngle(_asseZ,a);_m2.compose(_v,_q,_uno);
   _m.multiplyMatrices(CAR_M[p[0]],_m2);MANIGLIE.setMatrixAt(j,_m)});
  MANIGLIE.instanceMatrix.needsUpdate=true};
 const _asseZ=new THREE.Vector3(0,0,1);
 // bip di chiusura con WebAudio (creato al primo gesto dell'utente)
 let AC=null,rumG=null,rumF=null,ambG=null,freG=null,freO=null;
 const audioPronto=()=>{try{if(typeof window==='undefined')return;
  if(!AC){AC=new (window.AudioContext||window.webkitAudioContext)();
   const buf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=buf.getChannelData(0);
   let ult=0;for(let i=0;i<d.length;i++){const b=Math.random()*2-1;ult=(ult+.02*b)/1.02;d[i]=ult*3.2}
   const src=AC.createBufferSource();src.buffer=buf;src.loop=true;
   rumF=AC.createBiquadFilter();rumF.type='lowpass';rumF.frequency.value=380;
   rumG=AC.createGain();rumG.gain.value=0;
   const ambF=AC.createBiquadFilter();ambF.type='lowpass';ambF.frequency.value=200;
   ambG=AC.createGain();ambG.gain.value=0;
   src.connect(rumF).connect(rumG).connect(AC.destination);
   src.connect(ambF).connect(ambG).connect(AC.destination);src.start();
   freO=AC.createOscillator();freO.type='sine';freO.frequency.value=2300;
   freG=AC.createGain();freG.gain.value=0;freO.connect(freG).connect(AC.destination);freO.start()}
  if(AC.state==='suspended')AC.resume()}catch(e){}};
 const tonoAnnuncio=()=>{if(!AC)return;try{const t=AC.currentTime;
  [659,880].forEach((f,k)=>{const o=AC.createOscillator(),g=AC.createGain();
   o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t+k*.16);
   g.gain.exponentialRampToValueAtTime(.07,t+k*.16+.03);
   g.gain.exponentialRampToValueAtTime(.0001,t+k*.16+.15);
   o.connect(g).connect(AC.destination);o.start(t+k*.16);o.stop(t+k*.16+.17)})}catch(e){}};
 const msgA=(t,x,sec)=>{tonoAnnuncio();msg(t,x,sec)};
 const suoni=(u)=>{if(!AC||!rumG)return;try{const t=AC.currentTime;
   let vol=0;
   if(u.dentro)vol=.035+Math.min(.13,TR.v*.006);
   else if(u.y<1.1&&u.z<7.5){const dist=Math.abs(TR.s-FE[u.i].s);
    vol=TR.fase==='arriva'?clamp(.16-dist*.002,0,.16):trenoFermoQui(u)?.03:0}
   rumG.gain.setTargetAtTime(vol,t,.25);
   rumF.frequency.setTargetAtTime(320+TR.v*26,t,.3);
   ambG.gain.setTargetAtTime(u.dentro?.004:.016,t,.5);
   const frena=TR.fase==='arriva'&&TR.v>1.2&&TR.v<7&&(u.dentro||u.i===TR.fermata);
   freG.gain.setTargetAtTime(frena?.006:0,t,.15);
   if(frena)freO.frequency.setTargetAtTime(1900+TR.v*90,t,.2)}catch(e){}};
 const bip=()=>{if(!AC)return;try{const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;
  o.frequency.value=880;o.type='sine';g.gain.setValueAtTime(.0001,t);
  g.gain.exponentialRampToValueAtTime(.14,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.16);
  o.connect(g).connect(AC.destination);o.start(t);o.stop(t+.18)}catch(e){}};
 // ================= camminata: rettangoli e rampe nel sistema della stazione (raggio corpo 0,3 già sottratto) =================
 const ZONE=[
  // banchina (il blocco scala centrale è escluso; dalla banchina non si cade in fossa)
  {x0:-33.6,x1:-1.85,z0:1.9,z1:7.15,y:1},{x0:1.85,x1:33.6,z0:1.9,z1:7.15,y:1},
  {x0:-1.85,x1:1.85,z0:1.9,z1:4.35,y:1},
  // scala 1 (rampa lungo z) e atrio lato pagato
  {x0:-1.18,x1:1.18,z0:4.35,z1:10.55,y0:1,y1:4.4,asse:'z'},
  {x0:-8.65,x1:8.65,z0:10.5,z1:12.38,y:4.4},
  // passaggi tornelli (i corpi restano fuori dalle zone)
  ...[-1.77,-.59,.59,1.77].map(px=>({x0:px-.42,x1:px+.42,z0:12.3,z1:13.7,y:4.4})),
  // atrio lato non pagato
  {x0:-8.65,x1:8.95,z0:13.62,z1:17.65,y:4.4},
  // scala 2: rampa, pianerottolo, rampa, sbarco in cima
  {x0:8.9,x1:14.55,z0:13.85,z1:16.15,y0:4.4,y1:7.4,asse:'x'},
  {x0:14.4,x1:15.75,z0:13.85,z1:16.15,y:7.4},
  {x0:15.6,x1:21.15,z0:13.85,z1:16.15,y0:7.4,y1:10.4,asse:'x'},
  {x0:21,x1:22.85,z0:13.85,z1:16.15,y:10.4},
 ];
 const OSTACOLI=[ // colonne, cestini, validatori, biglietterie: {x,z,r} (raggio corpo aggiunto nel controllo)
  ...[-25.5,-17,-8.5,8.5,17,25.5].map(x=>({x,z:5.6,r:.36})),
  {x:-17,z:7.05,r:.32},{x:17,z:7.05,r:.32},
  {x:-3.4,z:13.9,r:.14},{x:3.4,z:13.9,r:.14},{x:7.45,z:16.75,r:1.15},
 ];
 const suoloStazione=(x,z)=>{let y=null;
  for(const zn of ZONE){if(x<zn.x0||x>zn.x1||z<zn.z0||z>zn.z1)continue;
   const yy=zn.asse?lerp(zn.y0,zn.y1,zn.asse=='z'?(z-zn.z0)/(zn.z1-zn.z0):(x-zn.x0)/(zn.x1-zn.x0)):zn.y;
   if(y===null||yy>y)y=yy}
  return y};
 const libero=(x,z)=>{if(suoloStazione(x,z)===null)return false;
  for(const o of OSTACOLI){const dx=x-o.x,dz=z-o.z,rr=o.r+.3;if(dx*dx+dz*dz<rr*rr)return false}
  return true};
 // ================= agganci col gioco =================
 const S=L.metro={gruppo:G,su:null,via:P.filter((_,i)=>i%8==0).map(p=>[p[0],p[2]]),FE,len:n,s:FE[0].s,Y},
  vic=()=>io.in?-1:FE.findIndex(f=>Math.hypot(f.ux-io.x,f.uz-io.z)<3.2);
 S.vicino=vic;S.treno=TR;
 const tmp={x:0,y:0,z:0,tx:1,tz:0},_m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_v=new THREE.Vector3(),_su=new THREE.Vector3(0,1,0),_uno=new THREE.Vector3(1,1,1),_m2=new THREE.Matrix4(),_q2=new THREE.Quaternion(),_v2=new THREE.Vector3();
 const posizionaLuci=i=>{const f=FE[i],dove=[[-16,4.55,4.6],[16,4.55,4.6],[0,7.1,14.4],[22,12.6,15]];
  dove.forEach((d,k)=>{atIn(f.s+d[0],d[2],tmp);LUCI[k].position.set(tmp.x,tmp.y+d[1],tmp.z)})};
 const inViaggio=()=>TR.fase==='viaggia'||TR.fase==='arriva';
 const trenoFermoQui=u=>TR.fermata===u.i&&Math.abs(TR.s-FE[u.i].s)<.01&&(TR.fase==='aperte'||TR.fase==='chiude');
 // suolo dentro il treno (coordinate locali treno/stazione quando e' fermo): corridoio, vestiboli, ponti porta
 const suoloTreno=(x,z,porteAperte)=>{
  if(Math.abs(x)<=25.2&&Math.abs(z)<=.82)return 1;
  for(const dc of PORTE){if(Math.abs(x-dc)<=.55&&Math.abs(z)<=1.28)return 1;
   if(porteAperte&&Math.abs(x-dc)<=.42&&z>=.82&&z<=2.05)return 1}
  return null};
 const ostacoloTreno=(x,z)=>{
  for(const px of[-20.05,-14.55,-2.75,2.75,14.55,20.05]){const dx=x-px;if(dx*dx+z*z<.015)return true}
  for(const dc of PORTE)for(const e of[-1,1])for(const s of[-1,1]){
   const dx=x-(dc+e*.98),dz=z-s*.94;if(dx*dx+dz*dz<.02)return true}
  return false};
 const liberoTreno=(x,z)=>suoloTreno(x,z,false)!==null&&!ostacoloTreno(x,z);
 const suoloDinamico=(x,z,u)=>{const y=suoloStazione(x,z);if(y!==null)return y;
  return trenoFermoQui(u)?suoloTreno(x,z,TR.ap>.65):null};
 const liberoDinamico=(x,z,u)=>libero(x,z)||
  (trenoFermoQui(u)&&suoloTreno(x,z,TR.ap>.65)!==null&&!ostacoloTreno(x,z));
 const sincronizza=()=>{const u=S.su;
  if(u.dentro&&inViaggio()){atIn(TR.s+u.td,u.tl,tmp);io.x=tmp.x;io.z=tmp.z;io.y=tmp.y+1;
   u.tx=tmp.tx;u.tz=tmp.tz;S.s=TR.s+u.td}
  else{const f=FE[u.i];atIn(f.s+u.x,u.z,tmp);
   io.x=tmp.x;io.z=tmp.z;io.y=tmp.y+u.y;u.tx=tmp.tx;u.tz=tmp.tz;S.s=f.s+u.x}
  io.yaw=L.cy;io.v=0;io.vy=0};
 // il treno arriva sempre entro 20 s da chi aspetta in banchina: se e' lontano riparte dalla galleria
 const riposizionaArrivo=i=>{
  TR.dir=i===0?-1:i===2?1:(TR.s<FE[i].s?1:-1);
  const spazio=TR.dir>0?FE[i].s-32:n-32-FE[i].s,D=clamp(Math.min(75,spazio),40,75);
  TR.s=FE[i].s-TR.dir*D;TR.fermata=i;TR.fase='arriva';TR.t=0;TR.ap=0;
  TR.v=Math.min(19,Math.sqrt(2*.8*D)+3)};
 const dirEff=()=>TR.fermata===0?1:TR.fermata===2?-1:TR.dir;
 const capolinea=()=>dirEff()>0?FE[2].b:FE[0].b;
 const aggiornaTreno=(dt,u)=>{
  TR.tempo+=dt;TR.t+=dt;const vPrec=TR.v;
  if(TR.fase==='arriva'){
   const d=(FE[TR.fermata].s-TR.s)*TR.dir;
   TR.v=Math.min(22,.55+Math.sqrt(2*.8*Math.max(d,0)));
   if(d<=TR.v*dt+.02){TR.s=FE[TR.fermata].s;TR.v=0;TR.fase='aperte';TR.t=0;TR.ap=0;
    if(u.dentro){u.i=TR.fermata;u.x=u.td;u.z=u.tl;u.y=1;
     SG.forEach((g,j)=>g.visible=j===u.i);posizionaLuci(u.i);
     msgA(FE[u.i].n,FE[u.i].n+', si scende a '+(TR.dir>0?'destra':'sinistra')+'.',4)}
    else if(u.i===TR.fermata&&u.y<1.1&&u.z<7.5)
     msgA(FE[u.i].n,'Treno per '+capolinea()+'. Sali camminando.',3.5)}
   else TR.s+=TR.dir*TR.v*dt}
  else if(TR.fase==='aperte'){
   TR.ap=Math.min(1,TR.t);
   // se il giocatore sta ancora scendendo, il treno lo aspetta in banchina
   if(TR.fermata===u.i&&!u.dentro&&!(u.y<1.1&&u.z<7.5)&&TR.t>8)TR.t=8;
   if(TR.t>=11){TR.fase='chiude';TR.t=0;TR.bip=0;
    if(trenoFermoQui(u)&&u.z>.82&&u.z<1.95&&PORTE.some(dc=>Math.abs(u.x-dc)<.8)){
     u.z=u.z<1.38?.78:1.98;u.dentro=u.z<1.38}}}              // mai a meta' nella porta
  else if(TR.fase==='chiude'){
   TR.ap=Math.max(0,1-TR.t);
   while(TR.bip<3&&TR.t>=TR.bip*.33){if(u.dentro||u.i===TR.fermata)bip();TR.bip++}
   if(TR.t>=1){TR.ap=0;
    if(TR.fermata===0)TR.dir=1;else if(TR.fermata===2)TR.dir=-1;  // capolinea: inverte
    TR.prossima=TR.fermata+TR.dir;TR.fase='viaggia';TR.t=0;TR.v=0;
    if(u.dentro){u.td=u.x;u.tl=u.z;atIn(TR.s+u.td,u.tl,tmp);u.ang=Math.atan2(-tmp.tz,tmp.tx);
     msgA('Prossima fermata: '+FE[TR.prossima].n,'',3.5)}}}
  else{ // viaggia
   TR.v=Math.min(22,TR.v+1.2*dt);TR.s+=TR.dir*TR.v*dt;
   const d=(FE[TR.prossima].s-TR.s)*TR.dir;
   if(d<=TR.v*TR.v/1.6+2){TR.fase='arriva';TR.fermata=TR.prossima;TR.t=0}}
  TR.acc=dt>0?(TR.v-vPrec)/dt:0;
  // attesa massima 20 s in banchina
  if(!u.dentro&&u.y<1.1&&u.z<7.5&&!(TR.fermata===u.i&&(TR.fase==='aperte'||TR.fase==='chiude'||TR.fase==='arriva'))
   &&Math.abs(TR.s-FE[u.i].s)>26)riposizionaArrivo(u.i);
  TRG.visible=u.dentro||Math.abs(TR.s-FE[u.i].s)<280;
  if(u.dentro&&inViaggio())SG[u.i].visible=Math.abs(TR.s-FE[u.i].s)<130;
  graficaTreno()};
 S.entra=i=>{if(S.su||!FE[i])return;const f=FE[i];audioPronto();
  S.su={i,k:i,x:22.2,z:15,y:10.4,tx:1,tz:0,dentro:false,td:0,tl:0,ang:0};
  SG.forEach((g,j)=>g.visible=j===i);G.visible=true;L.zoom=0;posizionaLuci(i);
  if(!(TR.fermata===i&&Math.abs(TR.s-f.s)<.01&&(TR.fase==='aperte'||TR.fase==='chiude')))
   riposizionaArrivo(i);
  TRG.visible=true;graficaTreno();
  atIn(f.s+22.2,15,tmp);L.cy=Math.atan2(tmp.tz,-tmp.tx);L.cp=-.14; // guarda giu' per le scale
  sincronizza();msgA(f.n,'Scendi le scale, passa i tornelli e raggiungi la banchina.',3.5)};
 const esci=()=>{const f=FE[S.su.i];S.su=null;svuotaPersone();G.visible=false;SG.forEach(g=>g.visible=false);
  io.x=f.ux;io.z=f.uz;io.y=suolo(io.x,io.z)+.1;io.vy=0;L.dist=null;L.cy=f.a;L.cp=-.12;
  msgA(f.n,f===FE[1]?'Sei davanti alla stazione: da qui partono i treni.':f===FE[2]?"Sei all'aeroporto: voli e treni a due passi.":'Sei in piazza.',4)};
 const inCima=u=>!u.dentro&&u.x>20.9&&u.z>13.5&&u.z<16.5;
 S.usa=()=>{audioPronto();if(S.su&&inCima(S.su))esci()};
 S.testo=()=>{const u=S.su;
  if(!u)return vic()>=0?(mob?'':'E: ')+'scendi in metropolitana':'';
  if(inCima(u))return (mob?'':'E: ')+'esci in strada';
  if(u.dentro)return trenoFermoQui(u)?'Scendi camminando, se e\u2019 la tua fermata':'';
  if(u.y<1.1&&u.z<7.5){
   if(trenoFermoQui(u)&&TR.fase==='aperte')return 'Treno per '+capolinea()+': sali camminando';
   if(TR.fermata===u.i&&TR.fase==='arriva')return 'Treno in arrivo per '+capolinea();
   if(trenoFermoQui(u)&&TR.fase==='chiude')return 'Porte in chiusura'}
  return ''};

 // ================= persone (passo 3): 12 in stazione, 8 nel treno, righe preallocate =================
 const PERS=[],RIGHE=[];
 for(let i=0;i<20;i++){const treno=i>=12;
  PERS.push({tipo:i%9+1,clip:i%4?'fermo':'parla',fase:(i*.37)%1,
   stato:treno?'treno':(i<8?'attesa':i<10?'seduta':'cammina'),
   x:treno?0:-26+i*6.4,z:treno?0:(i<8?3.1+(i%3)*.9:6.55),y:1,dir:-Math.PI/2,
   tx:0,tz:0,td:treno?-19+(i-12)*5.4:0,tl:treno?(i%2?.58:-.58):0,dest:(i+1)%3,verso:1});
  RIGHE.push([i%9+1,0,0,0,0,null,null,1])}
 const svuotaPersone=()=>{if(L.F&&L.F.strati)L.F.strati.metro=[]};
 const muoviVerso=(p,dt,vel)=>{const dx=p.tx-p.x,dz=p.tz-p.z,d=Math.hypot(dx,dz);
  if(d<.12){p.clip=p.tipo%3?'fermo':'parla';return true}
  p.clip='cammina';p.dir=Math.atan2(dz,dx);
  const passo=Math.min(d,vel*dt);p.x+=dx/d*passo;p.z+=dz/d*passo;return false};
 const aggiornaPersone=(dt,u)=>{
  const stVis=u.dentro&&inViaggio()?TR.prossima:u.i;
  const porteQui=TR.fermata===stVis&&TR.fase==='aperte'&&TR.ap>.7;
  for(const p of PERS){
   if(p.stato==='attesa'||p.stato==='seduta'){
    if(porteQui&&p.stato==='attesa'&&p.tipo%2){p.stato='sale';
     p.tx=PORTE.reduce((m,dc)=>Math.abs(dc-p.x)<Math.abs(m-p.x)?dc:m,PORTE[0]);p.tz=2.6}
    else p.dir=-Math.PI/2}
   else if(p.stato==='cammina'){ // avanti e indietro in banchina/atrio
    if(Math.abs(p.x-p.tx)<.2||!p.tx){p.verso*=-1;p.tx=p.verso>0?24:-24;p.tz=p.tipo%2?5.9:11.6;p.y=p.tz>10?4.4:1}
    muoviVerso(p,dt,1.25)}
   else if(p.stato==='sale'){
    if(p.z>2.7){if(muoviVerso(p,dt,1.35))p.tz=2.6}
    else{p.tx=p.x;p.tz=.55;if(muoviVerso(p,dt,1.35)){p.stato='treno';p.td=p.x;p.tl=.55;
     p.dest=stVis===0?2:stVis===2?0:(p.tipo%2?2:0);p.clip='fermo'}}}
   else if(p.stato==='treno'){
    if(TR.fase==='aperte'&&TR.ap>.7&&p.dest===TR.fermata&&TR.fermata===stVis){
     p.x=p.td;p.z=p.tl;p.stato='scende';p.tx=PORTE.reduce((m,dc)=>Math.abs(dc-p.x)<Math.abs(m-p.x)?dc:m,PORTE[0]);p.tz=3.3}
    else p.dir=p.tipo%2?0:Math.PI}
   else if(p.stato==='scende'){
    if(Math.abs(p.x-p.tx)>.15&&p.z<1.4){const tz0=p.tz;p.tz=p.z;muoviVerso(p,dt,1.35);p.tz=tz0}
    else if(muoviVerso(p,dt,1.35)){p.stato='attesa';p.y=1;p.clip='fermo'}}}
  if(!L.F||!L.F.riga)return;
  L.F.strati=L.F.strati||{};
  let k=0;
  for(const p of PERS){const r=RIGHE[k++];
   const dur=L.F.durata?L.F.durata(p.tipo,p.clip):1;
   p.fase=(p.fase+dt/Math.max(dur,.01))%1;
   let lx,lz,ly;
   if(p.stato==='treno'){atIn(TR.s+p.td,p.tl,tmp);lx=p.td;lz=p.tl;ly=1}
   else{atIn(FE[stVis].s+p.x,p.z,tmp);lx=p.x;lz=p.z;ly=p.y}
   const dx=Math.cos(p.dir),dz=Math.sin(p.dir);
   r[0]=p.tipo;r[1]=tmp.x;r[2]=tmp.y+ly;r[3]=tmp.z;
   r[4]=Math.atan2(dx*tmp.tz+dz*tmp.tx,dx*tmp.tx-dz*tmp.tz);
   r[5]=L.F.riga(p.tipo,p.clip,p.fase);r[6]=null;r[7]=1}
  RIGHE.length=PERS.length;L.F.strati.metro=RIGHE};
 S.passo=(dt,mx,my)=>{const u=S.su;if(!u)return false;
  if(io.hp<=0){S.su=null;svuotaPersone();G.visible=false;SG.forEach(g=>g.visible=false);return false}
  dt=Math.min(dt,.05);
  aggiornaTreno(dt,u);aggiornaPersone(dt,u);suoni(u);
  const cavalca=u.dentro&&inViaggio();
  if(cavalca){atIn(TR.s+u.td,u.tl,tmp);
   const ang=Math.atan2(-tmp.tz,tmp.tx);let dAng=ang-u.ang;
   while(dAng>Math.PI)dAng-=2*Math.PI;while(dAng<-Math.PI)dAng+=2*Math.PI;
   L.cy+=dAng;u.ang=ang}                                     // la camera gira con la carrozza
  else atIn(FE[u.i].s+u.x,u.z,tmp);
  const c=Math.cos(L.cy),s=Math.sin(L.cy);
  let wx=c*my+s*mx,wz=-s*my+c*mx;const wl=Math.hypot(wx,wz);
  if(wl>0){wx/=Math.max(1,wl);wz/=Math.max(1,wl);
   const vel=(K&&K.shift)?5.5:3.2;
   let dx=(wx*tmp.tx+wz*tmp.tz)*vel*dt,dz=(-wx*tmp.tz+wz*tmp.tx)*vel*dt;
   const passi=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.08));dx/=passi;dz/=passi;
   for(let i=0;i<passi;i++){ // prima x poi z: se fuori zona annulla solo quell'asse
    let mosso=false;
    if(cavalca){if(liberoTreno(u.td+dx,u.tl)){u.td+=dx;mosso=true}
     if(liberoTreno(u.td,u.tl+dz)){u.tl+=dz;mosso=true}
     if(!mosso)for(const sg of[1,-1]){ // scivola di lato attorno a un palo
      if(liberoTreno(u.td-dz*sg,u.tl+dx*sg)){u.td-=dz*sg;u.tl+=dx*sg;break}}}
    else{if(liberoDinamico(u.x+dx,u.z,u)){u.x+=dx;mosso=true}
     if(liberoDinamico(u.x,u.z+dz,u)){u.z+=dz;mosso=true}
     if(!mosso)for(const sg of[1,-1]){
      if(liberoDinamico(u.x-dz*sg,u.z+dx*sg,u)){u.x-=dz*sg;u.z+=dx*sg;break}}}}}
  if(cavalca)u.y=1;
  else{u.y=suoloDinamico(u.x,u.z,u)??u.y;
   if(trenoFermoQui(u)){if(u.z<1.32&&Math.abs(u.x)<25.6)u.dentro=true;
    else if(u.z>1.6)u.dentro=false}}
  if(!u.dentro&&u.x>22.74&&u.z>13.5&&u.z<16.5&&my>0){esci();return true}      // si spinge la porta e si esce
  // ante tornelli: si aprono da sole quando arrivi
  {const ante=FLAP[u.i];
   ante.forEach((a,k)=>{const vicino=!u.dentro&&Math.abs(u.z-13)<1.7&&Math.abs(u.x-a.px)<.75;
    a.ap=clamp(a.ap+(vicino?dt*2.6:-dt*1.8),0,1);
    atIn(FE[u.i].s+a.px-.45,13,tmp);
    _q.setFromAxisAngle(_su,Math.atan2(-tmp.tz,tmp.tx)-a.ap*1.85);
    _v.set(tmp.x,tmp.y+4.92,tmp.z);ante.mesh.setMatrixAt(k,_m.compose(_v,_q,_uno))});
   ante.mesh.instanceMatrix.needsUpdate=true}
  // luci dentro il treno quando ci sei sopra
  if(u.dentro){const base=inViaggio()?TR.s+u.td:FE[u.i].s+u.x;
   atIn(base-5,0,tmp);LUCI[0].position.set(tmp.x,tmp.y+2.85,tmp.z);
   atIn(base+5,0,tmp);LUCI[1].position.set(tmp.x,tmp.y+2.85,tmp.z)}
  // galleria solo entro 200 m
  const ps=u.dentro&&inViaggio()?TR.s+u.td:FE[u.i].s+u.x;
  for(const g of GAL)g.m.visible=g.s1>ps-200&&g.s0<ps+200;
  sincronizza();return true};
 S.camera=C=>{const k=Math.cos(L.cp);
  C.position.set(io.x,io.y+1.65,io.z);
  C.lookAt(io.x+Math.cos(L.cy)*k,C.position.y+Math.sin(L.cp),io.z-Math.sin(L.cy)*k);
  if(C.fov!=68){C.fov=68;C.updateProjectionMatrix()}C.updateMatrixWorld()};
}
