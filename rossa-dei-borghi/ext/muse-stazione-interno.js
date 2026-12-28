// Interno delle stazioni dei treni — La Rossa dei Borghi (contributi/muse)
// Un solo interno per tutte le stazioni, a quota y=-600: portone, atrio con volta,
// biglietteria e macchinette a sinistra, edicola e bar a destra, tabellone al centro,
// tornelli, sala d'attesa, sottopasso con scala mobile, banchina con tettoia, due
// binari e un treno fermo con le porte aperte. I pezzi 3D approvati di
// contributi/gemini/stazione.js sono montati, non rifatti.
// Agganci come la metro: costruisciStazioneInterno({W,L,io,msg,mob,K}) -> L.stazioneInt
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {MODELLI} from './gemini-stazione.js';

export function costruisciStazioneInterno({W,L,io,msg,mob,K}){
 const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
 const rng=s=>{let a=s|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
 const G=new THREE.Group(); G.position.y=-600; G.visible=false; G.userData.fermo=0; G.add(new THREE.HemisphereLight(0xfff4e2,0x9a8f80,1.8)); W.grp.add(G);
 const segna=o=>{o.traverse(m=>{m.userData.vd=0;m.userData.fermo=0;m.userData.no=1});return o};

 // ---------- texture canvas ----------
 const tela=(w,h,disegna)=>{if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=w;c.height=h;disegna(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
 const macchie=(g,r,n,col,aMax,rMax)=>{for(let i=0;i<n;i++){const x=r()*512,y=r()*512,rad=24+r()*rMax;
  for(const dx of[-512,0,512])for(const dy of[-512,0,512]){const gr=g.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,rad);
   gr.addColorStop(0,col.replace('A',(aMax*(.4+r()*.6)).toFixed(3)));gr.addColorStop(1,col.replace('A','0'));
   g.fillStyle=gr;g.fillRect(x+dx-rad,y+dy-rad,rad*2,rad*2)}}};
 const texPav=tela(512,512,g=>{const r=rng(31);g.fillStyle='#6e6a62';g.fillRect(0,0,512,512);
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){const v=.88+r()*.16,warm=r()*.06;
   g.fillStyle=(i+j)%2?`rgb(${196*v|0},${188*v-warm*30|0},${172*v-warm*60|0})`:`rgb(${158*v|0},${152*v|0},${140*v|0})`;
   g.fillRect(i*128+2,j*128+2,124,124);
   const gr=g.createLinearGradient(i*128,j*128,i*128,j*128+128);gr.addColorStop(0,'rgba(255,255,255,.14)');gr.addColorStop(1,'rgba(60,56,48,.18)');
   g.fillStyle=gr;g.fillRect(i*128+2,j*128+2,124,124)}
  macchie(g,r,22,'rgba(80,74,62,A)',.12,120);
  for(let i=0;i<2200;i++){g.fillStyle=r()<.5?'rgba(50,47,42,.12)':'rgba(255,252,244,.10)';g.fillRect(r()*512,r()*512,1.6,1.6)}});
 const texMuro=tela(512,512,g=>{const r=rng(47);g.fillStyle='#c9b797';g.fillRect(0,0,512,512);
  for(let i=0;i<9000;i++){g.fillStyle=r()<.5?`rgba(120,100,74,${.05+r()*.09})`:`rgba(255,246,226,${.05+r()*.09})`;g.fillRect(r()*512,r()*512,2,2)}
  macchie(g,r,18,'rgba(110,92,66,A)',.10,130);macchie(g,r,10,'rgba(70,60,46,A)',.08,80);
  const gr=g.createLinearGradient(0,400,0,512);gr.addColorStop(0,'rgba(60,50,38,0)');gr.addColorStop(1,'rgba(60,50,38,.28)');g.fillStyle=gr;g.fillRect(0,400,512,112)});
 const texAsf=tela(512,512,g=>{const r=rng(59);g.fillStyle='#55534f';g.fillRect(0,0,512,512);
  for(let i=0;i<7000;i++){const v=60+r()*70;g.fillStyle=`rgba(${v|0},${v|0},${v*.96|0},.5)`;g.fillRect(r()*512,r()*512,2.2,2.2)}
  macchie(g,r,20,'rgba(30,29,27,A)',.16,120);macchie(g,r,8,'rgba(190,185,170,A)',.07,90)});
 const texBal=tela(512,512,g=>{const r=rng(71);g.fillStyle='#3a3835';g.fillRect(0,0,512,512);
  const toni=['#4c4a45','#2a2926','#5c574e','#403d38'];
  for(let i=0;i<800;i++){const x=r()*512,y=r()*512,s=8+r()*18;g.fillStyle=toni[r()*4|0];
   g.beginPath();g.ellipse(x,y,s,s*(.55+r()*.5),r()*3,0,7);g.fill();
   g.fillStyle='rgba(255,255,255,.09)';g.beginPath();g.ellipse(x-s*.25,y-s*.3,s*.5,s*.28,r()*3,0,7);g.fill()}});
 const matTex=(t,rx,ry,col=0xffffff)=>{if(!t)return new THREE.MeshLambertMaterial({color:col});
  const tt=t.clone();tt.needsUpdate=true;tt.repeat.set(rx,ry);return new THREE.MeshLambertMaterial({map:tt,color:col})};

 // ---------- geometrie unite per materiale, colori per vertice con ombreggiatura/AO ----------
 const vl=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
 const vb=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false});
 const vetro=new THREE.MeshLambertMaterial({color:0x9fc4d4,transparent:true,opacity:.32,side:THREE.DoubleSide});
 const noIdx=g=>g.index?g.toNonIndexed():g;
 const colora=(g,c,aoY=null)=>{g=noIdx(g);for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);
  const p=g.attributes.position,n=g.attributes.normal,cnt=p.count,a=new Float32Array(cnt*3),t=new THREE.Color(c);
  for(let i=0;i<cnt;i++){const ny=n.getY(i);let f=ny>.6?1.06:ny<-.6?.55:.86;
   if(aoY!==null)f*=clamp(.45+.55*(p.getY(i)-aoY)/1.1,.45,1); // scurisce verso il pavimento
   a.set([t.r*f,t.g*f,t.b*f],i*3)}
  g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
 const liste={sol:[],bas:[],vet:[]};
 const B=(lista,c,w,h,d,x,y,z,ry=0,rx=0,rz=0,ao=null)=>{const g=new THREE.BoxGeometry(w,h,d);
  if(rz)g.rotateZ(rz);if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);g.translate(x,y,z);
  liste[lista].push(colora(g,c,ao));return g};
 const CY=(lista,c,r0,r1,h,seg,x,y,z,ry=0,rx=0,rz=0)=>{const g=new THREE.CylinderGeometry(r0,r1,h,seg);
  if(rz)g.rotateZ(rz);if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);g.translate(x,y,z);
  liste[lista].push(colora(g,c));return g};
 const piano=(mat,w,d,x,y,z,ry=0,rx=-Math.PI/2)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),mat);
  m.rotation.order='YXZ';m.rotation.y=ry;m.rotation.x=rx;m.position.set(x,y,z);segna(m);G.add(m);return m};
 const muro=(mat,w,h,x,y,z,ry)=>piano(mat,w,h,x,y,z,ry,0);

 // insegne canvas (mai specchiate: piano rivolto verso chi legge)
 const insegna=(testo,w,h,x,y,z,ry,bg='#17365d',fg='#fff')=>{
  const t=tela(1024,Math.max(64,Math.round(1024*h/w)),(g,cw,ch)=>{g.fillStyle=bg;g.fillRect(0,0,cw,ch);
   g.strokeStyle=fg;g.lineWidth=6;g.strokeRect(8,8,cw-16,ch-16);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
   let f=ch*.52;g.font=`800 ${f}px Arial,sans-serif`;while(g.measureText(testo).width>cw*.92&&f>10)g.font=`800 ${--f}px Arial,sans-serif`;
   g.fillText(testo,cw/2,ch/2+2)});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,fog:false}));
  m.position.set(x,y,z);m.rotation.y=ry;segna(m);G.add(m);
  B('sol',0x2c2f33,w+.12,h+.12,.07,x-Math.sin(ry)*.05,y,z-Math.cos(ry)*.05,ry);return m};

 // ---------- monta i pezzi approvati Gemini ----------
 const monta=(nome,x,y,z,ry=0,q='media')=>{const o=MODELLI[nome].crea(q);o.position.set(x,y,z);o.rotation.y=ry;segna(o);G.add(o);return o};
 monta('atrio_stazione',0,0,0,0,'alta');
 const tabellone=monta('tabellone_treni',0,0,-5.6,0,'alta');
 monta('biglietteria',-11.15,0,2.6,Math.PI/2,'alta');
 monta('biglietteria_automatica',-11.45,0,-2.6,Math.PI/2);
 monta('biglietteria_automatica',-11.45,0,-3.9,Math.PI/2);
 monta('edicola',9.55,0,4.6,-Math.PI/2,'alta');
 monta('bar_stazione',9.85,0,-2.2,-Math.PI/2,'alta');
 monta('tornelli',0,0,-12,0,'alta');
 monta('sala_attesa',-17.6,0,-16,Math.PI/2,'media');
 monta('sottopasso',0,-3.6,-34,0,'media');
 monta('scala_mobile',2.2,-3.6,-24.4,Math.PI,'media');   // scende verso il sottopasso
 monta('scala_mobile',2.2,-3.6,-44.4,0,'media');          // risale verso la banchina
 for(const bx of[-21,-10.5,10.5,21])monta('panchina_binario',bx,0,-50.3,Math.PI,'media');

 // ---------- concorso oltre l'atrio (z -9..-20) e sala d'attesa ----------
 piano(matTex(texPav,12,6),24,11.4,0,.015,-14.6);
 piano(matTex(texMuro,12,3),24,11.4,0,5.6,-14.6,0,Math.PI/2);            // soffitto
 for(let i=0;i<5;i++)B('sol',0x8a7a5e,24,.28,.34,0,5.42,-10.4-i*2.3);     // travi
 for(const lx of[-7,0,7])for(const lz of[-11.5,-17.5]){                  // plafoniere
  CY('sol',0x3a3d40,.05,.05,.5,6,lx,5.2,lz);CY('bas',0xffe9bd,.34,.5,.3,10,lx,4.85,lz)}
 muro(matTex(texMuro,6,3),11.4,5.6,12,2.8,-14.6,-Math.PI/2);             // parete est
 muro(matTex(texMuro,4,3),8.2,5.6,-12,2.8,-11.6,Math.PI/2);              // ovest, prima della porta sala
 muro(matTex(texMuro,2,3),3.4,5.6,-12,2.8,-18.9,Math.PI/2);              // ovest, dopo la porta
 B('sol',0xc9b797,.3,2.4,2.6,-12,4.4,-16);                                // architrave porta sala
 muro(matTex(texMuro,12,3),24,5.6,0,2.8,-20.2,0);                        // fondo nord (apertura scale coperta sotto)
 B('sol',0x2e4a66,7.4,3.4,.18,0,1.7,-20.05);                              // imbocco scale scuro
 insegna('BINARI 1 · 2  ↓',5.4,.85,0,4.15,-19.9,0);
 insegna("SALA D'ATTESA",3.6,.7,-11.8,3.1,-16,Math.PI/2);
 insegna('BIGLIETTERIA',3.8,.7,-11.55,3.35,2.6,Math.PI/2);
 insegna('BAR',1.8,.7,11.55,3.6,-2.2,-Math.PI/2,'#5d2a17');
 insegna('EDICOLA',2.4,.7,11.55,3.7,4.6,-Math.PI/2,'#1e4d38');
 insegna('USCITA',2.6,.75,0,4.6,8.72,Math.PI,'#1e5c34');
 // recinzione ai lati dei tornelli
 for(const s of[-1,1]){B('sol',0x9aa0a6,9.6,.06,.06,s*6.7,1.02,-12);B('sol',0x9aa0a6,9.6,.05,.05,s*6.7,.55,-12);
  for(let i=0;i<6;i++)CY('sol',0x7d838a,.035,.035,1.05,6,s*(2.1+i*1.85),.52,-12);
  B('vet',0x9fc4d4,9.6,.5,.03,s*6.7,.72,-12)}
 // ante tornelli animate (vetro proprio, leggermente sfalsate da quelle del modello)
 const ante=[];
 for(const cx of[-1.08,0,1.08])for(const s of[-1,1]){
  const piv=new THREE.Group();piv.position.set(cx+s*.43,0,-11.94);G.add(piv);
  const a=new THREE.Mesh(new THREE.BoxGeometry(.4,.68,.025),vetro);a.position.set(-s*.2,.62,0);segna(a);piv.add(a);
  const lamp=new THREE.Mesh(new THREE.BoxGeometry(.16,.1,.05),new THREE.MeshBasicMaterial({color:0x2fae4e,fog:false}));
  lamp.position.set(cx,1.18,-11.9);segna(lamp);G.add(lamp);
  ante.push({piv,s,cx,ap:0})}

 // ---------- scale fisse + vani scala ----------
 const gradini=(cx,z0,z1,y0,y1)=>{const n=24,dz=(z1-z0)/n,dy=(y1-y0)/n;
  for(let i=0;i<n;i++)B('sol',i%2?0x8d8578:0x9a9284,2.3,Math.abs(dy)+.1,Math.abs(dz)+.03,cx,y0+dy*(i+.5)-.05,z0+dz*(i+.5));
  const lung=Math.hypot(z1-z0,y1-y0),ang=Math.atan2(y1-y0,z1-z0);
  for(const s of[-1,1])B('sol',0xb08d3e,.06,.06,lung,cx+s*1.12,(y0+y1)/2+.95,(z0+z1)/2,0,-ang)};
 gradini(-2.2,-20,-28.8,0,-3.6);
 gradini(-2.2,-40,-48.8,-3.6,0);
 // pareti e soffitti dei vani scala/sottopasso (niente vuoti)
 for(const s of[-1,1]){
  muro(matTex(texMuro,5,3),9.6,7.4,s*3.55,-.4,-24.4,s>0?-Math.PI/2:Math.PI/2);
  muro(matTex(texMuro,5,3),9.6,7.4,s*3.55,-.4,-44.4,s>0?-Math.PI/2:Math.PI/2)}
 piano(matTex(texMuro,4,5),7.4,9.6,0,3.32,-24.4,0,Math.PI/2);
 piano(matTex(texMuro,4,5),7.4,9.6,0,3.32,-44.4,0,Math.PI/2);
 B('sol',0x6b6257,.18,1.05,8.8,0,-1.25,-24.4,0,-Math.atan2(3.6,8.8));     // divisorio centrale discesa
 B('sol',0x6b6257,.18,1.05,8.8,0,-1.25,-44.4,0,Math.atan2(3.6,8.8));
 for(const lz of[-22,-26.8,-42,-46.8])CY('bas',0xfff0c8,.3,.42,.24,8,0,3.05,lz);
 insegna('SOTTOPASSO',3,.65,0,2.7,-28.6,0);
 insegna('BINARIO 1 · 2',3.4,.65,0,2.7,-40.2,Math.PI);
 // gradini scala mobile in movimento (bande istanziate sopra i gradini del modello)
 const bande=new THREE.InstancedMesh(new THREE.BoxGeometry(1.02,.045,.3),
  new THREE.MeshLambertMaterial({color:0x4a4e54}),36);
 bande.frustumCulled=false;segna(bande);G.add(bande);

 // ---------- banchina, tettoia, binari, treno, fondale ----------
 piano(matTex(texAsf,30,3),64,4.6,0,.02,-50.4);                          // banchina
 B('sol',0xd8d2c4,64,.06,.5,0,.05,-51.95);                                // striscia chiara bordo
 B('sol',0xc9a227,64,.065,.22,0,.055,-51.55);                             // linea gialla
 piano(matTex(texBal,32,6),90,13,0,-1.05,-58.5);                         // pietrisco
 for(const tz of[-54.6,-59.8]){                                           // due binari
  for(const s of[-.75,.75])B('sol',0xb9bec4,90,.14,.09,0,-.82,tz+s);
  for(let x=-44;x<=44;x+=.85)B('sol',0x4c3d2c,.26,.09,2.3,x,-.95,tz)}
 B('sol',0x7a7264,64,1.1,.5,0,-.55,-52.35);                               // faccia banchina
 // tettoia
 for(let x=-27;x<=27;x+=6.75){CY('sol',0x37503f,.11,.13,4.6,8,x,2.3,-49.2);
  B('sol',0x37503f,.09,.09,3.4,x,4.35,-50.6,0,.5);B('sol',0x37503f,.09,.09,3.4,x,4.35,-47.9,0,-.5)}
 B('sol',0x5d6b62,60,.14,5.6,0,5.05,-49.9,0,.1);
 B('sol',0x46534b,60,.3,.16,0,4.62,-52.55);
 for(let x=-26;x<=26;x+=4)B('bas',0xfff0c8,1.5,.07,.22,x,4.78,-50.6);
 const targaNome=insegna('STAZIONE',7,1,0,4.05,-52.5,0,'#17365d');
 // orologio a doppia faccia con l'ora vera
 const orologio=new THREE.Group();orologio.position.set(0,3.6,-50.4);G.add(orologio);
 {const cassa=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.16,24).rotateX(Math.PI/2),
   new THREE.MeshLambertMaterial({color:0x2c2f33}));segna(cassa);orologio.add(cassa);
  for(const s of[1,-1]){const q=new THREE.Mesh(new THREE.CircleGeometry(.55,24),
    new THREE.MeshBasicMaterial({color:0xf6f1e2,fog:false}));
   q.position.z=s*.085;if(s<0)q.rotation.y=Math.PI;segna(q);orologio.add(q)}}
 const lancette=[];
 for(const s of[1,-1])for(const[lun,lar,col]of[[.34,.055,0x222222],[.48,.035,0x222222],[.5,.014,0xb03030]]){
  const piv=new THREE.Group();piv.position.z=s*.1;orologio.add(piv);
  const l=new THREE.Mesh(new THREE.BoxGeometry(lar,lun,.012),new THREE.MeshBasicMaterial({color:col,fog:false}));
  l.position.y=lun/2-.06;segna(l);piv.add(l);lancette.push(piv)}
 CY('sol',0x2c2f33,.04,.04,1.1,6,0,4.75,-50.4);
 // treno fermo: 3 carrozze, porte aperte, interno illuminato
 const treno=new THREE.Group();treno.position.set(0,0,-54.6);G.add(treno);
 {const TL={sol:[],bas:[]};const save=liste.sol; // riusa i builder su liste locali
  const Bs=(c,w,h,d,x,y,z,ry=0)=>{const g=new THREE.BoxGeometry(w,h,d);if(ry)g.rotateY(ry);g.translate(x,y,z);TL.sol.push(colora(g,c))};
  const Bb=(c,w,h,d,x,y,z)=>{const g=new THREE.BoxGeometry(w,h,d);g.translate(x,y,z);TL.bas.push(colora(g,c))};
  for(let car=0;car<3;car++){const cx=-19+car*19;
   Bs(0x2e5f7a,18.4,2.5,2.9,cx,1.95,0);                                  // cassa
   Bs(0xd8dde2,18.4,.85,2.92,cx,1.15,0);                                 // fascia bassa chiara
   Bs(0xc9a227,18.4,.16,2.94,cx,1.62,0);                                 // filetto
   Bs(0x3c4147,18.2,.35,2.6,cx,3.35,0);                                  // tetto
   for(let i=0;i<7;i++){const wx=cx-7.5+i*2.5;                           // finestre illuminate
    if(i===1||i===5)continue;                                            // vani porta
    Bs(0x22303a,1.34,.92,.04,wx,2.5,1.45);Bb(0xffe6b0,1.2,.78,.06,wx,2.5,1.47)}
   for(const dx of[cx-5,cx+5]){                                          // porte aperte
    Bs(0x1c242c,1.7,2.2,.1,dx,1.85,1.42);Bb(0xfff0c8,1.5,2.05,.05,dx,1.85,1.38);
    Bs(0x2e5f7a,.82,2.15,.09,dx-.95,1.85,1.5);Bs(0x2e5f7a,.82,2.15,.09,dx+.95,1.85,1.5);
    Bb(0xffe6b0,.55,.8,.05,dx-.95,2.4,1.55);Bb(0xffe6b0,.55,.8,.05,dx+.95,2.4,1.55);
    Bs(0x8a929a,1.7,.14,.5,dx,.68,1.55)}                                 // predellino
   for(let i=0;i<6;i++)Bs(0x7a3b3b,1.1,.85,.5,cx-6.5+i*2.6,1.35,.45);     // sedili intravisti
   for(const bx of[cx-6.8,cx+6.8]){Bs(0x24262a,3.4,.7,2.2,bx,.15,0);      // carrelli
    for(const s of[-.75,.75])for(const wx of[-1.1,1.1]){
     const g=new THREE.CylinderGeometry(.42,.42,.12,14);g.rotateX(Math.PI/2);g.translate(bx+wx,-.4,s);TL.sol.push(colora(g,0x33363b))}}
   Bs(0x24262a,18.4,.5,2.5,cx,.45,0)}
  Bs(0x2e5f7a,.4,2.6,2.9,28.6,1.95,0);Bb(0xffe6b0,.1,.5,.5,28.85,2.2,.8);Bb(0xffe6b0,.1,.5,.5,28.85,2.2,-.8);
  const m1=new THREE.Mesh(mergeGeometries(TL.sol),vl),m2=new THREE.Mesh(mergeGeometries(TL.bas),vb);
  segna(m1);segna(m2);treno.add(m1,m2)}
 // fondale: cielo, colline, alberi, recinzione
 {const cielo=tela(64,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);
   gr.addColorStop(0,'#7fb2dd');gr.addColorStop(.65,'#c4dcee');gr.addColorStop(1,'#eef0e2');
   g.fillStyle=gr;g.fillRect(0,0,w,h)});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(220,55),new THREE.MeshBasicMaterial({map:cielo,fog:false}));
  m.position.set(0,16,-86);segna(m);G.add(m)}
 for(let i=0;i<9;i++){const x=-72+i*18,h=7+((i*37)%5);
  CY('bas',i%2?0x6d8262:0x7d9270,.5,13,h,7,x,h/2-1,-76-(i%3)*3)}
 for(let x=-40;x<=40;x+=4.7){CY('sol',0x5c4630,.09,.12,1.6,6,x,.2,-64);
  CY('bas',0x4e6e42,.2,1.15,2.6,7,x,2.2,-64)}
 B('sol',0x8a929a,90,.05,.05,0,.9,-62.6);B('sol',0x8a929a,90,.05,.05,0,.45,-62.6);
 for(let x=-44;x<=44;x+=3.6)CY('sol',0x7d838a,.03,.03,1.05,5,x,.5,-62.6);
 // chiusure laterali banchina/atrio: niente vuoti ai bordi
 for(const s of[-1,1]){muro(matTex(texMuro,3,3),6,7,s*31.5,2,-50.4,s>0?-Math.PI/2:Math.PI/2);
  muro(matTex(texMuro,6,4),19,10,s*12.4,4.4,0,s>0?-Math.PI/2:Math.PI/2)}
 for(const s of[-1,1])piano(matTex(texAsf,10,4),22.5,8.8,s*14.8,-.03,-44.4); // suolo ai lati del vano risalita
 // luci proprie
 G.add(new THREE.HemisphereLight(0xfff2dd,0x5c554a,.95));
 for(const[x,y,z,i]of[[0,6.4,0,900],[-8,4.6,-14.6,260],[8,4.6,-14.6,260],[0,2.4,-34,200],
   [-14,4.4,-50.4,420],[14,4.4,-50.4,420],[0,4.4,-50.4,420],[-17.6,3.6,-16,240]]){
  const p=new THREE.PointLight(0xffe8c4,i,42,1.9);p.position.set(x,y,z);G.add(p)}
 // unisci le liste proprie
 for(const[k,mat]of[['sol',vl],['bas',vb],['vet',vetro]])
  if(liste[k].length){const m=new THREE.Mesh(mergeGeometries(liste[k]),mat);segna(m);G.add(m)}

 // ---------- zone calpestabili e ostacoli ----------
 const ZONE=[ // [x0,x1,z0,z1,y]  (y null = rampa)
  [-11.5,11.5,-8.55,8.55,0],[-2.85,2.85,-12.9,-8.55,0],[-11.5,11.5,-19.9,-12.9,0],
  [-22.3,-11.4,-21.7,-10.3,0],[-3.35,3.35,-28.8,-19.9,null],[-2.05,2.05,-40,-28.8,-3.6],
  [-3.35,3.35,-48.8,-40,null],[-30,30,-51.7,-48.8,0]];
 const suolo=(x,z)=>{for(const[a,b,c,d,y]of ZONE)if(x>=a&&x<=b&&z>=c&&z<=d){
   if(y!==null)return y;
   return z>-40?-3.6*clamp((-19.9-z)/8.9,0,1):-3.6+3.6*clamp((-40-z)/8.8,0,1)}return null};
 const OST=[ // [x,z,mezzoX,mezzoZ]
  [0,-5.6,2.9,.45],[-11.15,2.6,.75,2.35],[-11.45,-2.6,.5,.55],[-11.45,-3.9,.5,.55],
  [9.55,4.6,1.85,2.45],[9.85,-2.2,1.85,2.75],[-12,-11.6,.25,4.1],[-12,-18.9,.25,1.7],
  [-7.2,2.8,1.5,.55],[7.2,2.8,1.5,.55],[-7.2,-3.2,1.5,.55],[7.2,-3.2,1.5,.55],
  [-1.62,-12,.05,.75],[-.54,-12,.05,.75],[.54,-12,.05,.75],[1.62,-12,.05,.75],
  [-6.7,-12,4.9,.14],[6.7,-12,4.9,.14],
  [-17.6,-19.2,1.6,.6],[-17.6,-12.8,1.6,.6],
  [-21,-50.3,1.65,.45],[-10.5,-50.3,1.65,.45],[10.5,-50.3,1.65,.45],[21,-50.3,1.65,.45],
  [0,-24.4,.16,4.4],[0,-44.4,.16,4.4]];
 for(let x=-27;x<=27;x+=6.75)OST.push([x,-49.2,.2,.2]);
 const libero=(x,z,r=.32)=>{if(suolo(x,z)===null)return false;
  for(const[a,b,hx,hz]of OST){const cx=clamp(x,a-hx,a+hx),cz=clamp(z,b-hz,b+hz);
   if((x-cx)*(x-cx)+(z-cz)*(z-cz)<r*r)return false}return true};

 // ---------- persone ----------
 const PERS=[],RIGHE=[],rP=rng(97);
 const colori=[0x8a4a3a,0x3a5a7a,0x5a7a4a,0x7a6a3a,0x6a3a5e,0x4a4a52,0xa06a4a,0x3e6e6a];
 const fallback=new THREE.Group();G.add(fallback);
 const personaMesh=i=>{const L2=[];
  const add=(g,c,x,y,z,rz=0)=>{if(rz)g.rotateZ(rz);g.translate(x,y,z);L2.push(colora(g,c))};
  add(new THREE.CylinderGeometry(.16,.21,.72,8),colori[i%8],0,1.06,0);
  add(new THREE.SphereGeometry(.145,10,8),0xd9a986,0,1.62,0);
  add(new THREE.CylinderGeometry(.15,.15,.1,8),colori[(i+3)%8],0,1.74,0);
  add(new THREE.BoxGeometry(.13,.72,.15),0x3c4048,-.1,.36,0);
  add(new THREE.BoxGeometry(.13,.72,.15),0x34383f,.1,.36,0);
  add(new THREE.BoxGeometry(.09,.58,.1),colori[i%8],-.27,1.05,0,.12);
  add(new THREE.BoxGeometry(.09,.58,.1),colori[i%8],.27,1.05,0,-.12);
  if(i%3===0)add(new THREE.BoxGeometry(.42,.55,.16),0x6e4a2e,.42,.42,.05);
  const m=new THREE.Mesh(mergeGeometries(L2),vl);segna(m);fallback.add(m);return m};
 // copioni: tappe [x,z,attesa,clip] in anello, su corsie libere
 const copioni=[
  [[-4,6.5,0],[-4,-6,2,'fermo'],[-1.08,-10.6,0],[-1.08,-14,0],[-1,-18,0],[-2.2,-24,0],[-1,-34,0],[-2.2,-44,0],[-6,-50,6,'fermo'],[-24,-50,0],[-6,-50,4,'fermo']],
  [[5,6.8,0],[3,-1,3,'parla'],[1.08,-10.6,0],[1.08,-14.5,0],[6,-17,2,'fermo'],[1.08,-14.5,0],[1.08,-10.6,0],[3,-1,2,'parla']],
  [[-8.6,2.6,14,'fermo'],[-8.6,4.4,10,'fermo'],[-5,6,0],[-5,-6,3,'fermo']],
  [[-8.6,1.2,12,'fermo'],[-8.6,3.4,9,'fermo'],[-6,6.5,0]],
  [[7.1,-2.2,16,'parla'],[7.1,-.4,10,'fermo'],[4,3,0],[4,7,2,'fermo']],
  [[7.0,4.6,13,'fermo'],[7.0,6.4,8,'fermo'],[3.5,7.2,0]],
  [[-2.2,-6.6,7,'fermo'],[2.4,-6.6,7,'fermo'],[0,-1,2,'parla']],
  [[-14.5,-16,20,'seduta'],[-14.5,-13.5,0],[-8,-15,3,'fermo'],[-14.5,-16,0]],
  [[-19,-18.5,24,'seduta'],[-19,-13.5,0],[-9,-16,2,'fermo']],
  [[14,-50.9,18,'fermo'],[24,-50.9,8,'fermo'],[5,-50.9,10,'fermo']],
  [[-14,-50.9,15,'fermo'],[-25,-50.9,9,'fermo'],[-4,-50.9,8,'fermo']],
  [[18,-50.2,0],[5,-50.2,0],[5,-52.6,30,'fermo']],           // sale sul treno e resta a bordo
  [[-18,-50.2,0],[-5,-50.2,0],[-5,-52.6,30,'fermo']],
  [[-6,7.4,0],[-6,-7,0],[-2.6,-10.8,0],[0,-12,0],[0,-18.5,4,'fermo'],[0,-12,0],[2.6,-10.8,0],[6,-7,0],[6,7.4,2,'fermo']],
  [[8.8,7.4,0],[8.8,-6.5,3,'fermo'],[4,-9.8,0],[4,-18,5,'fermo']],
  [[-9.8,7.4,0],[-9.8,-6.8,4,'parla'],[-4.5,-9.8,0],[-4.5,-18,4,'fermo']],
  [[0,-34,0],[0,-44,0],[8,-50.6,12,'fermo'],[8,-44,0],[0,-34,0],[0,-24,0],[0,-16,3,'fermo']],
  [[1,-34,0],[1,-24,0],[3,-16,4,'parla'],[1,-24,0],[1,-34,0],[1,-44,0],[-9,-50.6,10,'fermo']],
  [[-20.5,-14.5,18,'seduta'],[-14,-14.5,0],[-7,-14.5,3,'fermo']],
  [[-8.6,5.6,11,'fermo'],[-8.6,2.6,13,'fermo'],[-4,7,0]],
  [[7.1,-3.8,14,'parla'],[5,-7,0],[5,2,3,'fermo']],
  [[26,-50.9,12,'fermo'],[12,-50.9,6,'fermo'],[12,-52.6,26,'fermo']],
  [[-26,-50.9,10,'fermo'],[-12,-50.9,7,'fermo'],[-12,-52.6,26,'fermo']],
  [[2.2,-6.6,8,'fermo'],[-3,-1,2,'parla'],[-3,6.8,0],[2.2,6.8,0]]];
 for(let i=0;i<copioni.length;i++){const c=copioni[i];
  PERS.push({tipo:i%9+1,clip:'fermo',fase:rP(),tappe:c,k:i%c.length,att:rP()*4,
   x:c[0][0],z:c[0][1],y:suolo(c[0][0],c[0][1])??0,dir:0,mesh:personaMesh(i),vel:1.05+rP()*.35});
  RIGHE.push([i%9+1,0,0,0,0,null,null,1])}
 const aggiornaPersone=dt=>{
  for(const p of PERS){
   if(p.att>0){p.att-=dt;p.clip=p.tappe[p.k][3]||'fermo'}
   else{const t=p.tappe[(p.k+1)%p.tappe.length],dx=t[0]-p.x,dz=t[1]-p.z,d=Math.hypot(dx,dz);
    if(d<.14){p.k=(p.k+1)%p.tappe.length;p.att=t[2]||0;p.clip=t[3]||'fermo'}
    else{p.clip='cammina';p.dir=Math.atan2(-dz,dx);
     const s=Math.min(d,p.vel*dt),nx=p.x+dx/d*s,nz=p.z+dz/d*s;
     if(libero(nx,nz,.22)||suolo(nx,nz)!==null&&Math.abs((suolo(nx,nz)??0)-p.y)<1.2){p.x=nx;p.z=nz}
     else{p.k=(p.k+1)%p.tappe.length;p.att=1}}}
   const sy=suolo(p.x,p.z);if(sy!==null)p.y+=(sy-p.y)*Math.min(1,dt*7);
   p.fase=(p.fase+dt/(L.F&&L.F.durata?Math.max(L.F.durata(p.tipo,p.clip),.01):1))%1;
   p.mesh.position.set(p.x,p.y+(p.clip==='cammina'?Math.abs(Math.sin(p.fase*12.56))*.035:0),p.z);
   p.mesh.rotation.y=p.dir-Math.PI/2;
   p.mesh.rotation.x=p.clip==='seduta'?.5:0;
   if(p.clip==='seduta')p.mesh.position.y=p.y+.18}
  const usaStrati=!!(L.F&&L.F.riga);
  fallback.visible=!usaStrati;
  if(usaStrati){L.F.strati=L.F.strati||{};let k=0;
   for(const p of PERS){const r=RIGHE[k++];
    r[0]=p.tipo;r[1]=p.x;r[2]=-600+p.y;r[3]=p.z;r[4]=p.dir;
    r[5]=L.F.riga(p.tipo,p.clip,p.fase);r[6]=null;r[7]=1}
   RIGHE.length=PERS.length;L.F.strati.stazione=RIGHE}
  else if(L.F&&L.F.strati)L.F.strati.stazione=[]};

 // ---------- suoni generati ----------
 let AC=null,master=null,brusio=null,musicaT=0,annuncioT=18;
 const audio=()=>{if(AC||S.muto)return;try{
   AC=new(window.AudioContext||window.webkitAudioContext)();
   master=AC.createGain();master.gain.value=.5;master.connect(AC.destination);
   const len=AC.sampleRate*2,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);
   let v=0;for(let i=0;i<len;i++){v=v*.94+(Math.random()*2-1)*.06;d[i]=v*2.4}
   const src=AC.createBufferSource();src.buffer=buf;src.loop=true;
   const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=520;
   brusio=AC.createGain();brusio.gain.value=.05;src.connect(f);f.connect(brusio);brusio.connect(master);src.start();
  }catch(e){AC=null}};
 const tono=(f0,f1,dur,vol=.12,tipo='sine',quando=0)=>{if(!AC||S.muto)return;try{
   const t=AC.currentTime+quando,o=AC.createOscillator(),g=AC.createGain();
   o.type=tipo;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(f1,1),t+dur);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.02);
   g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.05)}catch(e){}};
 const annuncio=()=>{tono(880,880,.16,.07);tono(659,659,.22,.07,'sine',.2);
  for(let i=0;i<7;i++)tono(180+((i*53)%90),150,.13,.028,'sawtooth',.55+i*.17)}; // voce lontana stilizzata
 const suoni=dt=>{if(!AC)return;if(master)master.gain.value=S.muto?0:.5;
  annuncioT-=dt;if(annuncioT<0){annuncioT=34+rP()*30;annuncio()}
  musicaT-=dt;if(musicaT<0){musicaT=4.8;const base=[262,294,330,349][(rP()*4)|0];
   [1,1.25,1.5].forEach((m,i)=>tono(base*m,base*m,4.4,.016,'triangle',i*.12))}};

 // ---------- stato e API ----------
 const S=L.stazioneInt={gruppo:G,su:null,muto:false,alTreno:null};
 let stazioneCorrente=null;
 const sincronizza=()=>{const u=S.su;if(!u)return;
  io.x=u.x;io.z=u.z;io.y=-600+u.y;io.yaw=L.cy;io.v=0;io.vy=0};
 S.entra=st=>{if(S.su||!st)return;stazioneCorrente=st;audio();if(AC&&AC.state==='suspended')AC.resume();
  S.su={n:st.n,x:0,z:7.1,y:0};G.visible=true;L.cy=Math.PI/2;L.cp=-.05;
  // targa col nome della stazione sulla tettoia
  const t=tela(1024,146,(g,w,h)=>{g.fillStyle='#17365d';g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=6;
   g.strokeRect(8,8,w-16,h-16);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
   let f=84;g.font=`800 ${f}px Arial,sans-serif`;
   while(g.measureText(String(st.n).toUpperCase()).width>w*.92&&f>14)g.font=`800 ${--f}px Arial,sans-serif`;
   g.fillText(String(st.n).toUpperCase(),w/2,h/2+2)});
  if(targaNome.material.map)targaNome.material.map.dispose();
  targaNome.material.map=t;targaNome.material.needsUpdate=true;
  sincronizza();msg(st.n,'Atrio: biglietteria a sinistra, bar ed edicola a destra, binari oltre i tornelli.',4)};
 const esci=()=>{const st=stazioneCorrente;S.su=null;G.visible=false;
  if(L.F&&L.F.strati)L.F.strati.stazione=[];
  if(st&&st.uscita){io.x=st.uscita.x;io.z=st.uscita.z;io.y=st.uscita.y??st.y??0;L.cy=st.uscita.a??L.cy}
  io.vy=0;msg(st?st.n:'Stazione','Sei uscito in strada.',3)};
 S.partenze=righe=>{if(!Array.isArray(righe))return;
  const fmt=righe.slice(0,7).map(r=>typeof r==='string'?r:
   `${r.ora||'--:--'} ${String(r.destinazione||'').toUpperCase().padEnd(20).slice(0,20)} ${r.ritardo?('+'+r.ritardo+' min'):''} BIN ${r.binario??'-'}`);
  if(tabellone.userData.scrivi)tabellone.userData.scrivi(fmt)};
 S.partenze([{ora:'09:15',destinazione:'Boniland',binario:1},{ora:'09:28',destinazione:'Oliland',binario:2,ritardo:5},
  {ora:'09:42',destinazione:'Leolandia',binario:1},{ora:'10:00',destinazione:'Santoria Porto',binario:2},
  {ora:'10:18',destinazione:'Civita Castellana',binario:1},{ora:'10:35',destinazione:'Nepi',binario:2}]);
 const vicino=(x,z,r)=>S.su&&Math.hypot(S.su.x-x,S.su.z-z)<r;
 S.usa=()=>{const u=S.su;if(!u)return;audio();
  if(u.z>6.4&&Math.abs(u.x)<2.6)return esci();
  if(vicino(7.2,-2.2,2.6)){ // bar
   if((io.soldi??0)>=1.5){io.soldi-=1.5;io.hp=Math.min(100,(io.hp??100)+8);
    tono(1200,900,.12,.06);msg('Bar della stazione','Caffè preso: -1,50 €, ti senti meglio.',3)}
   else msg('Bar della stazione','Un caffè costa 1,50 €: non ti bastano i soldi.',3);return}
  if(vicino(7.2,4.6,2.6)){ // edicola
   if((io.soldi??0)>=1.2){io.soldi-=1.2;tono(700,500,.1,.05);
    msg('Edicola','Giornale comprato: "Sagra del tufo, tutto esaurito". -1,20 €',3.5)}
   else msg('Edicola','Il giornale costa 1,20 €: non ti bastano i soldi.',3);return}
  if(u.z<-48.8){if(S.alTreno){tono(880,880,.15,.07);S.alTreno(u.n)}
   else msg(u.n,'Il treno è fermo al binario 1, porte aperte.',3)}};
 S.testo=()=>{const u=S.su;if(!u)return'';
  const e=mob?'':'E: ';
  if(u.z>6.4&&Math.abs(u.x)<2.6)return e+'esci in strada';
  if(vicino(7.2,-2.2,2.6))return e+'caffè al bar (1,50 €)';
  if(vicino(7.2,4.6,2.6))return e+'giornale in edicola (1,20 €)';
  if(u.z<-48.8)return e+'sali sul treno';
  if(Math.abs(u.z+12)<2&&Math.abs(u.x)<3)return 'Tornelli: passa pure';
  if(u.z<-19.9&&u.z>-40)return 'Sottopasso per i binari';
  return ''};
 let tempo=0;
 S.passo=(dt,mx,my)=>{const u=S.su;if(!u)return false;
  if(io.hp<=0){S.su=null;G.visible=false;if(L.F&&L.F.strati)L.F.strati.stazione=[];return false}
  dt=Math.min(dt,.05);tempo+=dt;
  const c=Math.cos(L.cy),s=Math.sin(L.cy);
  let wx=c*my+s*mx,wz=-s*my+c*mx;const wl=Math.hypot(wx,wz);
  if(wl>0){wx/=Math.max(1,wl);wz/=Math.max(1,wl);
   const vel=(K&&K.shift)?5.4:3.1;let dx=wx*vel*dt,dz=wz*vel*dt;
   const passi=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.07));dx/=passi;dz/=passi;
   for(let i=0;i<passi;i++){let mx2=false,mz2=false;
    if(libero(u.x+dx,u.z)){u.x+=dx;mx2=true}
    if(libero(u.x,u.z+dz)){u.z+=dz;mz2=true}
    if((Math.abs(dx)>.004&&!mx2)||(Math.abs(dz)>.004&&!mz2))for(const sg of[1,-1]){
     const px=u.x-dz*sg-dx*.6,pz=u.z+dx*sg-dz*.6;
     if(libero(px,pz)){u.x=px;u.z=pz;break}}}}
  const sy=suolo(u.x,u.z);if(sy!==null)u.y+=(sy-u.y)*Math.min(1,dt*9);
  // ante tornelli
  for(const a of ante){const vic=Math.abs(u.z+12)<1.6&&Math.abs(u.x-a.cx)<.8;
   a.ap=clamp(a.ap+(vic?dt*3:-dt*2),0,1);a.piv.rotation.y=-a.s*a.ap*1.5}
  // bande scala mobile: salgono verso la banchina, scendono verso il sottopasso
  {const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),V=new THREE.Vector3(),U=new THREE.Vector3(1,1,1);
   let k=0;
   for(const[dir,zc]of[[-1,-24.4],[1,-44.4]])for(let i=0;i<18;i++){
    const f=((i/18+tempo*.055)%1),zz=zc+dir*(4.4-f*8.8),yy=-3.6+f*3.6+.16;
    E.set(dir*Math.atan2(3.6,8.8),0,0);Q.setFromEuler(E);V.set(2.2,yy,zz);
    bande.setMatrixAt(k++,M.compose(V,Q,U))}
   bande.instanceMatrix.needsUpdate=true}
  // orologio: ora vera
  {const ora=new Date(),hh=ora.getHours()%12+ora.getMinutes()/60,mm=ora.getMinutes()+ora.getSeconds()/60,ss=ora.getSeconds();
   const ang=[-hh/12*6.283,-mm/60*6.283,-ss/60*6.283];
   lancette.forEach((p,i)=>p.rotation.z=ang[i%3])}
  aggiornaPersone(dt);suoni(dt);sincronizza();return true};
 S.camera=C=>{const k=Math.cos(L.cp);
  C.position.set(io.x,io.y+1.65,io.z);
  C.lookAt(io.x+Math.cos(L.cy)*k,C.position.y+Math.sin(L.cp),io.z-Math.sin(L.cy)*k);
  if(C.fov!==68){C.fov=68;C.updateProjectionMatrix()}C.updateMatrixWorld()};
 return S;
}
