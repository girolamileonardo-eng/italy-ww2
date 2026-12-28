// Metropolitana di Castel Sant'Elia: Piazza – Stazione ferroviaria – Aeroporto dei Tre Comuni, tutta sotto terra.
// PASSO 1: stazione, scale, atrio e tornelli, con camminata completa in prima persona. Niente treno per ora.
// Parti tenute com'erano: posto, FE, calcolo di P e Y, at(s,o), galleria, ingresso in superficie.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {STAZ,suolo,hAt,clamp,lerp,smooth} from '../../geo.js';
import {DISEGNI} from './insegne.js';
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
 const HA=34,tubo=[];for(let i=0;i<=14;i++){const e=-.62+i/14*(Math.PI+1.24);tubo.push([-Math.cos(e)*2.7,1.75+Math.sin(e)*2.45,i<2||i>12?'#3b3e44':'#5d6168'])}tubo.push([-2.2,.3,'#2a2c30']);
 const GAL=[],tr=[[0,FE[0].s-HA],[FE[0].s+HA,FE[1].s-HA],[FE[1].s+HA,FE[2].s-HA],[FE[2].s+HA,n]];
 for(const[s0,s1]of tr)for(let s=s0;s<s1-1;s+=100){const e=Math.min(s1,s+100),
  m=agg(mergeGeometries([striscia(tubo,s,e,4,i=>i%3?.8:1.15),
   striscia([[-2.52,2.35,'#26282c'],[-2.5,2.28,'#26282c'],[-2.5,2.05,'#33363b'],[-2.52,1.98,'#26282c'],[2.52,1.98,'#26282c'],[2.5,2.05,'#33363b'],[2.5,2.28,'#26282c'],[2.52,2.35,'#26282c']],s,e,8)]),vb);
  GAL.push({m,s0:s,s1:e})}
 {const lu=new THREE.InstancedMesh(new THREE.BoxGeometry(1.6,.12,.1),new THREE.MeshBasicMaterial({color:0xfff2cc,fog:false}),Math.ceil(n/12)*2+4),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),U=new THREE.Vector3(0,1,0),S1=new THREE.Vector3(1,1,1);let k=0;for(let s=6;s<n;s+=12)for(const o of[-2.4,2.4]){if(FE.some(f=>Math.abs(f.s-s)<HA))continue;const q=at(s,o);lu.setMatrixAt(k++,M.compose(new THREE.Vector3(q.x,q.y+2.7,q.z),Q.setFromAxisAngle(U,Math.atan2(-q.tz,q.tx)),S1))}lu.count=k;lu.frustumCulled=false;lu.userData.fermo=0;lu.userData.vd=0;lu.userData.no=1;G.add(lu)}
 {const rotaie=[];for(const o of[-.72,.72])for(let s=0;s<n;s+=200)rotaie.push(striscia([[o-.05,.36,'#c9ccd1'],[o+.05,.36,'#c9ccd1']],s,Math.min(n,s+200),6));
  agg(mergeGeometries(rotaie),vb)}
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
 const texGranito=tela(512,512,g=>{const r=rng(53);g.fillStyle='#7d7c78';g.fillRect(0,0,512,512);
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
  vetro:new THREE.MeshStandardMaterial({color:0xbdd3d8,roughness:.12,metalness:.1,transparent:true,opacity:.32,side:2}),
  lampada:new THREE.MeshBasicMaterial({color:0xfff1d6,fog:false}),
  luceGiorno:new THREE.MeshBasicMaterial({color:0xf4f8ff,fog:false}),
 };
 // luce sottoterra: emisfero basso + 4 punti nella stazione del giocatore
 G.add(new THREE.HemisphereLight(0xcfd6de,0x4a4238,.55));
 const LUCI=[0,1,2,3].map(i=>{const p=new THREE.PointLight(i<3?0xffe3ba:0xeaf2ff,i<3?34:75,46,1.9);G.add(p);return p});

 // ================= costruzione stazione (coordinate locali: x lungo binario, z lato banchina, y dal piano ferro) =================
 // raccoglitore: geometrie dritte per materiale, poi unite e piegate lungo la linea
 const raccogli=()=>{const m=new Map();return{
  add(key,g,omb){g=no(g);for(const k of Object.keys(g.attributes))if(k!='position'&&k!='normal'&&k!='uv')g.deleteAttribute(k);
   if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
   const p=g.attributes.position,nm=g.attributes.normal,a=new Float32Array(p.count*3);
   for(let i=0;i<p.count;i++){const f=omb?omb(p.getX(i),p.getY(i),p.getZ(i),nm.getX(i),nm.getY(i),nm.getZ(i)):1;a[i*3]=a[i*3+1]=a[i*3+2]=clamp(f,.45,1.05)}
   g.setAttribute('color',new THREE.BufferAttribute(a,3));
   if(!m.has(key))m.set(key,[]);m.get(key).push(g)},
  finisci(s0,grp){for(const[key,lista]of m){const g=mergeGeometries(lista);piega(g,s0);agg(g,MAT[key],grp)}}}};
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
 const TB=(key,r,x0,y0,z0,x1,y1,z1)=>{const d=new THREE.Vector3(x1-x0,y1-y0,z1-z0),l=d.length(),
  g=new THREE.CylinderGeometry(r,r,l,14);g.translate(0,l/2,0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));
  g.translate(x0,y0,z0);C.add(key,g);return g};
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
 const testoIn=(g,t,x,y,maxW,px,peso=800)=>{let f=px;g.font=`${peso} ${f}px "Barlow Condensed",Arial,sans-serif`;
  while(g.measureText(t).width>maxW&&f>8)g.font=`${peso} ${--f}px "Barlow Condensed",Arial,sans-serif`;
  g.fillText(t,x,y);return f};
 // materiali cartelli condivisi
 const matUscita=telaTesto(512,128,(g,w,h)=>{g.fillStyle='#256b43';g.fillRect(0,0,w,h);g.fillStyle='#f2f5f0';
  g.textAlign='center';g.textBaseline='middle';testoIn(g,'USCITA  ↑',w/2,h/2+2,w*.92,84)});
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
  PL('piastrelle',3,.9,0,3.15,7.5,{ry:Math.PI,omb:ombB});        // sopra il varco scala
  // volta: arco da parete a parete, colmo y=5,2, costole ogni 4 m, strisce luce
  const sez=[];for(let i=0;i<=16;i++){const t=i/16,z=lerp(-3.2,7.5,t);sez.push([z,3.6+1.6*Math.sin(t*Math.PI)**.8])}
  profilo('cemento',sez,-34,34,{tw:3,omb:(x,y,z)=>.52+.46*smooth(3.6,5.2,y)});
  for(let x=-32;x<=32;x+=4)profilo('cemento',sez.map(([z,y])=>[z,y-.06]),x-.1,x+.1,{tw:3,omb:()=>.8});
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
   const sh=new THREE.Shape();sh.moveTo(4.2,1);sh.lineTo(10.5,4.4);sh.lineTo(10.5,7.8);sh.lineTo(7.5,7.8);sh.lineTo(7.5,3.6);sh.lineTo(4.2,1);
   const g=new THREE.ShapeGeometry(sh);const uv=g.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/2,uv.getY(i)/2);
   g.rotateY(-Math.PI/2);g.translate(s*1.5,0,0);C.add('piastrelle',g,(x,y)=>.65+.35*smooth(1,4.4,y));
   TB('acciaio',.035,s*1.32,1.95,4.35,s*1.32,5.35,10.35);
   for(let i=0;i<=4;i++){const z=4.6+i*1.45,y=1+(z-4.5)/6*3.4;TB('acciaio',.022,s*1.32,y,z,s*1.32,y+.92,z)}}
  TB('acciaio',.035,0,1.95,4.35,0,5.35,10.35);                    // corrimano centrale
  for(let i=0;i<=4;i++){const z=4.6+i*1.45,y=1+(z-4.5)/6*3.4;TB('acciaio',.022,0,y,z,0,y+.92,z)}
  PL('cemento',3.4,6.9,0,5.65,7.5,{rx:Math.PI/2-Math.atan2(3.4,6),omb:()=>.7}); // soffitto inclinato vano scala
  B('lampada',2.2,.05,.3,0,6.1,8.6);
  for(const s of[-1,1])B('cemento',7.5,1.15,3,s*5.25,3.3,9,{tw:3,omb:()=>.65});
  // ---- atrio: x -9..9, z 10,5..18, pavimento y=4,4, soffitto y=7,8 ----
  PL('granigliaChiara',18,7.5,0,4.4,14.25,{rx:-Math.PI/2,omb:ombraPav(10.5,18)});
  PL('cemento',18,7.5,0,7.8,14.25,{rx:Math.PI/2,tw:3,omb:()=>.72});
  for(let x=-7.5;x<=7.5;x+=3)B('cemento',.38,.22,7.5,x,7.58,14.25,{omb:()=>.72}); // travi
  for(const x of[-6,0,6])for(const z of[12.3,16.2]){B('acciaioScuro',2.4,.08,.6,x,7.36,z);B('lampada',2.25,.05,.48,x,7.3,z)}
  // pareti atrio: sud z=10,5 con varco scala, nord z=18, ovest x=-9, est x=9 con varco scala 2
  for(const[x0,x1]of[[-9,-1.5],[1.5,9]])PL('piastrelle',x1-x0,3.4,(x0+x1)/2,6.1,10.5,{omb:ombA});
  PL('piastrelle',3,1,0,7.3,10.5,{omb:ombA});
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
  for(const px of passaggi){ // anta vetro incernierata al corpo di sinistra
   const g=new THREE.BoxGeometry(.86,.78,.03);g.translate(.43,0,0);
   const q=at(f.s+px-.45,13),ry=Math.atan2(-q.tz,q.tx);
   const m=new THREE.Mesh(g,MAT.vetro);m.position.set(q.x,q.y+4.92,q.z);m.rotation.y=ry;
   m.userData.fermo=0;m.userData.vd=0;m.userData.no=1;grp.add(m);ante.push({m,ry,px,ap:0})}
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
  PL('luceGiorno',3,3.2,23.35,12,15,{ry:-Math.PI/2});
  B('acciaioScuro',.1,3.2,.09,23.28,10.4,15);B('acciaioScuro',.1,.09,3,23.28,12.05,15);
  B('acciaioScuro',.18,3.3,.18,23.15,10.4,13.55);B('acciaioScuro',.18,3.3,.18,23.15,10.4,16.45);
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
  CART(matUscita,1.7,.42,0,3.32,7.42,Math.PI);                                   // uscita sopra scala 1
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
  // in superficie: scala, pensilina di vetro, palo con la M (come prima)
  const[x,z]=f.p,q=at(f.s),ry=Math.atan2(-q.tz,q.tx),B2=[],bx=(k,l,h,w,u,y,v)=>B2.push(col(new THREE.BoxGeometry(l,h,w).translate(u,y+h/2,v),k));bx(0x8e9298,5.4,.12,3.2,0,0,0);bx(0x15171a,4.2,.06,2,.2,.1,0);[0x7d8187,0x696d73,0x55595f,0x42464b,0x303338,0x212327].forEach((k,i)=>bx(k,.52,.05,2,-1.7+i*.6,.14,0));for(const s of[-1,1]){bx(0x9fd0c0,4.8,1.1,.08,.1,.1,s*1.25);bx(0x2f6b45,4.9,.1,.14,.1,1.2,s*1.25);for(const u of[-2.2,2.3])bx(0x2f6b45,.12,2.7,.12,u,.1,s*1.25)}bx(0x9fd0c0,.08,1.1,2.4,2.35,.1,0);bx(0x2f6b45,5.4,.16,3.1,.05,2.8,0);bx(0x2f6b45,.14,4.6,.14,-2.9,0,1.6);const o=new THREE.Mesh(mergeGeometries(B2),vl);o.position.set(x,f.y,z);o.rotation.y=ry;o.castShadow=true;o.userData.vd=500;W.grp.add(o);
  const cs=Math.cos(ry),sn=Math.sin(ry),X=(u,v)=>[x+u*cs+v*sn,z-u*sn+v*cs],pn=(R,w,h,u,y,v,r9,bg)=>{const m=cart(R,w,h,bg);m.side=2;const e=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m),t=X(u,v);e.position.set(t[0],f.y+y,t[1]);e.rotation.y=ry+r9;e.userData.vd=420;e.userData.no=1;W.grp.add(e)};pn(['M'],1.5,1.5,-2.9,4.4,1.6,0,'#1f7a3a');pn(['M'],1.5,1.5,-2.9,4.4,1.6,Math.PI/2,'#1f7a3a');for(const s of[-1,1])pn(['METRO · '+f.b],4.8,.5,.05,3.2,s*1.58,s>0?0:Math.PI,'#1f7a3a');
  for(const s of[-1,1]){const A=X(-2.3,s*1.25),D=X(2.4,s*1.25);addSol(quad(A[0],A[1],D[0],D[1],.12),f.y+1.3)}const v=X(-3.8,0);f.ux=v[0];f.uz=v[1];f.a=ry;LU.push({c:'staz',n:'Metro: '+f.n,x:v[0],z:v[1],a:ry});
 };
 FE.forEach(costruisciStazione);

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
 const S=L.metro={su:null,via:P.filter((_,i)=>i%8==0).map(p=>[p[0],p[2]]),FE,len:n,s:FE[0].s,Y},
  vic=()=>io.in?-1:FE.findIndex(f=>Math.hypot(f.ux-io.x,f.uz-io.z)<4.8||Math.hypot(f.p[0]-io.x,f.p[1]-io.z)<4.4);
 S.vicino=vic;
 const tmp={x:0,y:0,z:0,tx:1,tz:0};
 const posizionaLuci=i=>{const f=FE[i],dove=[[-16,4.55,4.6],[16,4.55,4.6],[0,7.1,14.4],[22,12.6,15]];
  dove.forEach((d,k)=>{atIn(f.s+d[0],d[2],tmp);LUCI[k].position.set(tmp.x,tmp.y+d[1],tmp.z)})};
 const sincronizza=()=>{const u=S.su,f=FE[u.i];atIn(f.s+u.x,u.z,tmp);
  io.x=tmp.x;io.z=tmp.z;io.y=tmp.y+u.y;io.yaw=L.cy;io.v=0;io.vy=0;u.tx=tmp.tx;u.tz=tmp.tz;S.s=f.s+u.x};
 S.entra=i=>{if(S.su||!FE[i])return;const f=FE[i];
  S.su={i,k:i,x:22.2,z:15,y:10.4,tx:1,tz:0};
  SG.forEach((g,j)=>g.visible=j===i);G.visible=true;L.zoom=0;posizionaLuci(i);
  atIn(f.s+22.2,15,tmp);L.cy=Math.atan2(tmp.tz,-tmp.tx);L.cp=-.14; // guarda giù per le scale
  sincronizza();msg(f.n,'Scendi le scale, passa i tornelli e raggiungi la banchina.',3.5)};
 const esci=()=>{const f=FE[S.su.i];S.su=null;G.visible=false;SG.forEach(g=>g.visible=false);
  io.x=f.ux;io.z=f.uz;io.y=suolo(io.x,io.z)+.1;io.vy=0;L.dist=null;L.cy=f.a+Math.PI;L.cp=-.12;
  msg(f.n,f===FE[1]?'Sei davanti alla stazione: da qui partono i treni.':f===FE[2]?"Sei all'aeroporto: voli e treni a due passi.":'Sei in piazza.',4)};
 const inCima=u=>u.x>20.9&&u.z>13.5&&u.z<16.5;
 S.usa=()=>{if(S.su&&inCima(S.su))esci()};
 S.testo=()=>S.su?(inCima(S.su)?(mob?'':'E: ')+'esci in strada':'')
  :vic()>=0?(mob?'':'E: ')+'scendi in metropolitana':'';
 S.passo=(dt,mx,my)=>{const u=S.su;if(!u)return false;
  if(io.hp<=0){S.su=null;G.visible=false;SG.forEach(g=>g.visible=false);return false}
  dt=Math.min(dt,.05);
  // direzione mondo -> sistema stazione (la linea curva: tangente nel punto del giocatore)
  atIn(FE[u.i].s+u.x,u.z,tmp);
  const c=Math.cos(L.cy),s=Math.sin(L.cy);
  let wx=c*my+s*mx,wz=-s*my+c*mx;const wl=Math.hypot(wx,wz);
  if(wl>0){wx/=Math.max(1,wl);wz/=Math.max(1,wl);
   const vel=(K&&K.shift)?5.5:3.2;
   let dx=(wx*tmp.tx+wz*tmp.tz)*vel*dt,dz=(-wx*tmp.tz+wz*tmp.tx)*vel*dt;
   const passi=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.08));dx/=passi;dz/=passi;
   for(let i=0;i<passi;i++){ // prima x poi z: se fuori zona annulla solo quell'asse (scivoli lungo i muri)
    if(libero(u.x+dx,u.z))u.x+=dx;
    if(libero(u.x,u.z+dz))u.z+=dz}}
  u.y=suoloStazione(u.x,u.z)??u.y;
  // ante tornelli: si aprono da sole quando arrivi
  for(const a of FLAP[u.i]){const vicino=Math.abs(u.z-13)<1.7&&Math.abs(u.x-a.px)<.75;
   a.ap=clamp(a.ap+(vicino?dt*2.6:-dt*1.8),0,1);a.m.rotation.y=a.ry-a.ap*1.85}
  // galleria solo entro 200 m
  const ps=FE[u.i].s+u.x;
  for(const g of GAL)g.m.visible=g.s1>ps-200&&g.s0<ps+200;
  sincronizza();return true};
 S.camera=C=>{const k=Math.cos(L.cp);
  C.position.set(io.x,io.y+1.65,io.z);
  C.lookAt(io.x+Math.cos(L.cy)*k,C.position.y+Math.sin(L.cp),io.z-Math.sin(L.cy)*k);
  if(C.fov!=68){C.fov=68;C.updateProjectionMatrix()}C.updateMatrixWorld()};
}
