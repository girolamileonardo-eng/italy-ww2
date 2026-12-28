// Interni dei locali — La Rossa dei Borghi (contributi/muse)
// Otto interni camminabili (bar, forno, alimentari, farmacia, negozio, officina,
// banca/poste, caserma/pronto soccorso) in un gruppo unico a (0,-600,-1500),
// costruiti pigri alla prima entrata, massimo 3 in memoria (LRU, dispose vero).
// Agganci come stazione-interno.js: costruisciInterni({W,L,io,msg,mob,K}) -> L.interni
// Pezzi approvati montati, non rifatti: gemini/stazione.js (bar_stazione, edicola,
// biglietteria), gemini/aeroporto.js (banco_checkin, negozio). Texture canvas da
// muse/insegne.js (insegna interna) e muse/dettagli.js (vetrina). L'ambulanza di
// muse/soccorsi-modelli.js non e' importata: 186 draw call, fuori budget in un interno.
// Persone: niente pupazzi qui, solo righe L.F.strati.interni nel formato stazione.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {MODELLI as STAZ} from './gemini-stazione.js';
import {MODELLI as AERO} from './gemini-aeroporto.js';
import {DISEGNI as INS} from './muse-insegne.js';
import {DISEGNI as DET} from './muse-dettagli.js';

const ATTIVI=8; // gruppi attivi (copie stage: 2, 4, 6)
const GRUPPI=[
 {id:'bar',       tipi:['BAR','GELATERIA'], w:8,  d:10, h:3.2},
 {id:'forno',     tipi:['FORNO','PIZZERIA'], w:8,  d:10, h:3.2},
 {id:'alimentari',tipi:['ALIMENTARI','MACELLERIA','FIORI','TABACCHI','EDICOLA'], w:10, d:12, h:3.3},
 {id:'farmacia',  tipi:['FARMACIA','PARRUCCHIERE'], w:8, d:10, h:3.2},
 {id:'negozio',   tipi:['ABBIGLIAMENTO','CERAMICHE','ELETTRONICA','CARTOLERIA','FERRAMENTA','ARMERIA','NEGOZIO'], w:10, d:12, h:3.3},
 {id:'officina',  tipi:['OFFICINA'], w:12, d:14, h:3.5},
 {id:'banca',     tipi:['BANCA','POSTE'], w:10, d:12, h:3.4},
 {id:'pubblici',  tipi:['CASERMA','PRONTO SOCCORSO'], w:12, d:14, h:3.4}];
const TIPO2G={}; GRUPPI.forEach((g,i)=>g.tipi.forEach(t=>TIPO2G[t]=i));
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const rng=s=>{let a=s|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const hash=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)};

export function costruisciInterni({W,L,io,msg,mob,K}){
 const lite=!!(K&&K.lite);
 const G=new THREE.Group(); G.position.set(0,-600,-1500); G.visible=false; G.userData.fermo=0; W.grp.add(G);
 const segna=o=>{o.traverse(m=>{m.userData.vd=0;m.userData.fermo=0;m.userData.no=1});return o};

 // ---------- texture canvas (max 4 per locale, <=1024) ----------
 const tela=(w,h,disegna)=>{if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=w;c.height=h;
  disegna(c.getContext('2d',{willReadFrequently:true}),w,h);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
 const texPavimento=(stile,seme)=>tela(512,512,(g,w,h)=>{const r=rng(seme);
  if(stile==='legno'){g.fillStyle='#e8dcc8';g.fillRect(0,0,w,h);
   for(let j=0;j<6;j++){const v=.82+r()*.3;g.fillStyle=`rgb(${232*v|0},${214*v|0},${188*v|0})`;
    g.fillRect(0,j*86,w,84);
    for(let i=0;i<26;i++){g.strokeStyle=`rgba(150,118,80,${.12+r()*.2})`;g.lineWidth=1+r()*1.6;
     g.beginPath();const y=j*86+r()*84;g.moveTo(0,y);
     for(let x=0;x<=w;x+=64)g.lineTo(x,y+Math.sin(x/90+i)*2.4);g.stroke()}
    g.fillStyle='rgba(90,70,48,.55)';g.fillRect(0,j*86+84,w,2);
    g.fillRect(r()*w,j*86,2,84)}}
  else if(stile==='cemento'){g.fillStyle='#d8d5cf';g.fillRect(0,0,w,h);
   for(let i=0;i<9000;i++){const v=170+r()*70;g.fillStyle=`rgba(${v|0},${v*.98|0},${v*.94|0},.5)`;
    g.fillRect(r()*w,r()*h,2.2,2.2)}
   for(let i=0;i<16;i++){const x=r()*w,y=r()*h,rad=30+r()*110;
    const gr=g.createRadialGradient(x,y,0,x,y,rad);
    gr.addColorStop(0,`rgba(105,100,92,${.06+r()*.1})`);gr.addColorStop(1,'rgba(105,100,92,0)');
    g.fillStyle=gr;g.fillRect(x-rad,y-rad,rad*2,rad*2)}
   g.strokeStyle='rgba(90,86,80,.6)';g.lineWidth=3;
   g.beginPath();g.moveTo(256,0);g.lineTo(256,h);g.moveTo(0,256);g.lineTo(w,256);g.stroke()}
  else{g.fillStyle='#8f8a80';g.fillRect(0,0,w,h); // piastrelle
   for(let j=0;j<4;j++)for(let i=0;i<4;i++){const v=(i+j)%2?.9+r()*.14:1.02+r()*.12;
    g.fillStyle=`rgb(${238*v|0},${232*v|0},${218*v|0})`;g.fillRect(i*128+2,j*128+2,124,124);
    const gr=g.createLinearGradient(i*128,j*128,i*128,j*128+128);
    gr.addColorStop(0,'rgba(255,255,255,.16)');gr.addColorStop(1,'rgba(70,64,54,.16)');
    g.fillStyle=gr;g.fillRect(i*128+2,j*128+2,124,124)}
   for(let i=0;i<1600;i++){g.fillStyle=r()<.5?'rgba(80,74,64,.12)':'rgba(255,252,244,.1)';
    g.fillRect(r()*w,r()*h,1.6,1.6)}}});
 const texMuro=seme=>tela(512,512,(g,w,h)=>{const r=rng(seme);
  g.fillStyle='#f2ead9';g.fillRect(0,0,w,h);
  for(let i=0;i<8000;i++){g.fillStyle=r()<.5?`rgba(150,132,104,${.04+r()*.08})`:`rgba(255,250,238,${.05+r()*.08})`;
   g.fillRect(r()*w,r()*h,2,2)}
  for(let i=0;i<12;i++){const x=r()*w,y=r()*h,rad=40+r()*120;
   const gr=g.createRadialGradient(x,y,0,x,y,rad);
   gr.addColorStop(0,`rgba(140,120,92,${.05+r()*.07})`);gr.addColorStop(1,'rgba(140,120,92,0)');
   g.fillStyle=gr;g.fillRect(x-rad,y-rad,rad*2,rad*2)}
  const gr=g.createLinearGradient(0,h-90,0,h);gr.addColorStop(0,'rgba(80,68,50,0)');
  gr.addColorStop(1,'rgba(80,68,50,.22)');g.fillStyle=gr;g.fillRect(0,h-90,w,90)});
 const texInsegna=(nome,stile)=>tela(1024,256,g=>INS.insegna_negozio.disegna(g,1024,256,{nome,stile}));
 const texVetrina=(tipo,seme)=>tela(512,384,g=>DET.vetrina.disegna(g,512,384,{tipo,variante:seme%4}));

 // ---------- builder di un locale ----------
 function creaBuilder(cfg,tipo,nome,colore){
  const r=rng(hash(tipo)+11);
  const b={cfg,tipo,nome,colore: colore??cfg.accento, w:cfg.w, d:cfg.d, h:cfg.h,
   liste:{sol:[],bas:[],vet:[]}, ostacoli:[], dynOst:[], anim:[], porte:[],
   texUsate:[], usaPunti:[], percorso:[], commesso:null, clienti:[], gruppo:new THREE.Group(),
   r, q: lite?.45:1, seg: lite?6:9};
  b.vl=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  b.vb=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false});
  b.vetro=new THREE.MeshLambertMaterial({color:0xa8c8d8,transparent:true,opacity:.3,side:THREE.DoubleSide});
  const noIdx=g=>g.index?g.toNonIndexed():g;
  b.colora=(g,c,aoY=null)=>{g=noIdx(g);
   for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);
   const p=g.attributes.position,n=g.attributes.normal,cnt=p.count,a=new Float32Array(cnt*3),t=new THREE.Color(c);
   for(let i=0;i<cnt;i++){const ny=n.getY(i);let f=ny>.6?1.07:ny<-.6?.52:.87;
    if(aoY!==null)f*=clamp(.42+.58*(p.getY(i)-aoY)/1.15,.42,1);
    a.set([t.r*f,t.g*f,t.b*f],i*3)}
   g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
  const push=(lista,g,c,ao)=>{b.liste[lista].push(b.colora(g,c,ao))};
  b.B=(lista,c,w,h,d,x,y,z,ry=0,rx=0,rz=0,ao=null)=>{const g=new THREE.BoxGeometry(w,h,d);
   if(rz)g.rotateZ(rz);if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);g.translate(x,y,z);push(lista,g,c,ao)};
  b.CY=(lista,c,r0,r1,h,x,y,z,ry=0,rx=0,rz=0,seg=null)=>{const g=new THREE.CylinderGeometry(r0,r1,h,seg||b.seg);
   if(rz)g.rotateZ(rz);if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);g.translate(x,y,z);push(lista,g,c)};
  b.SP=(lista,c,rad,x,y,z,sx=1,sy=1,sz=1)=>{const g=new THREE.SphereGeometry(rad,lite?7:10,lite?5:8);
   g.scale(sx,sy,sz);g.translate(x,y,z);push(lista,g,c)};
  b.IC=(lista,c,rad,x,y,z,sy=1)=>{const g=new THREE.IcosahedronGeometry(rad,0);
   g.scale(1,sy,1);g.translate(x,y,z);push(lista,g,c)};
  b.CO=(lista,c,rad,h,x,y,z,rx=0,rz=0)=>{const g=new THREE.ConeGeometry(rad,h,b.seg);
   if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);g.translate(x,y,z);push(lista,g,c)};
  b.ost=(x,z,hx,hz)=>b.ostacoli.push([x,z,hx,hz]);
  b.off=(cx,cz,dx,dz,ry)=>[cx+dx*Math.cos(ry)+dz*Math.sin(ry),cz-dx*Math.sin(ry)+dz*Math.cos(ry)];
  // scatola in coordinate locali di un mobile ruotato ry (solo multipli di 90 gradi)
  b.LB=(lista,c,cx,cz,ry,dx,y,dz,w,h,d,ao=null)=>{const[x,z]=b.off(cx,cz,dx,dz,ry);
   b.B(lista,c,w,h,d,x,y,z,ry,0,0,ao)};
  b.ostR=(cx,cz,ry,hx,hz)=>{const s=Math.abs(Math.sin(ry))>.5;
   b.ost(cx,cz,s?hz:hx,s?hx:hz)};
  b.monta=(modello,x,z,ry=0,scala=1)=>{const o=modello.crea(lite?'bassa':'media');
   // le insegne dei pezzi di stazione e aeroporto prendono il nome del locale
   {const an=[...(function*(){for(const q of[STAZ,AERO])for(const k in q)if(q[k]===modello)yield q===STAZ?1:0})()][0],cl=new Map();
    const rif=m=>{if(!m.emissiveMap?.image?.width)return m;if(cl.has(m))return cl.get(m);const t=tela(1024,1024,g=>{g.drawImage(m.emissiveMap.image,0,0,1024,1024);
      const[W1,H1,ys]=an?[512,124,[128,256,384]]:[1024,148,[0,152,304,456]];for(const y of ys){g.fillStyle='#2a1a12';g.fillRect(0,y,W1,H1);g.strokeStyle='#d89b44';g.lineWidth=H1*.06;g.strokeRect(8,y+8,W1-16,H1-16);g.fillStyle='#f6e7c2';g.textAlign='center';g.textBaseline='middle';let f=H1*.5;do g.font=`bold ${f--}px serif`;while(g.measureText(b.nome).width>W1*.86&&f>12);g.fillText(b.nome,W1/2,y+H1*.53)}});
     t.wrapS=m.emissiveMap.wrapS;t.wrapT=m.emissiveMap.wrapT;t.flipY=m.emissiveMap.flipY;const n=m.clone();n.map=t;n.emissiveMap=t;b.texUsate?.push(t);cl.set(m,n);return n};
    o.traverse(m=>{if(m.isMesh)m.material=Array.isArray(m.material)?m.material.map(rif):rif(m.material)})}
   o.position.set(x,0,z);o.rotation.y=ry;if(scala!==1)o.scale.setScalar(scala);
   segna(o);b.gruppo.add(o);return o};
  b.pianoTex=(tex,tinta,w,d,x,y,z,ry=0,rx=-Math.PI/2,ripX=3,ripY=3)=>{
   // stessa texture condivisa: la ripetizione sta nelle UV, niente cloni GPU
   const geo=new THREE.PlaneGeometry(w,d),uv=geo.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*ripX,uv.getY(i)*ripY);
   const mat=tex?new THREE.MeshLambertMaterial({map:tex,color:tinta})
                :new THREE.MeshLambertMaterial({color:tinta});
   const m=new THREE.Mesh(geo,mat);
   m.rotation.order='YXZ';m.rotation.y=ry;m.rotation.x=rx;m.position.set(x,y,z);
   segna(m);b.gruppo.add(m);return m};
  return b;
 }

 // ---------- guscio comune: pavimento, pareti, vetrina, porta, fondale strada ----------
 function guscio(b,opt){
  const{w,d,h}=b, hw=w/2, hd=d/2, acc=b.colore;
  const texP=texPavimento(opt.pav,hash(b.tipo)), texM=texMuro(hash(b.tipo)+3);
  b.texBase=[texP,texM].filter(Boolean);
  b.pianoTex(texP,opt.pavTinta,w,d,0,.01,0,0,-Math.PI/2,w/2.2,d/2.2);
  b.pianoTex(texM,opt.soffitto,w,d,0,h,0,0,Math.PI/2,w/2.4,d/2.4);
  // pareti fondo e lati (intonaco) + zoccolo colorato + battiscopa
  b.pianoTex(texM,opt.muro,w,h,0,h/2,-hd,0,0,w/2.4,h/2.4);
  b.pianoTex(texM,opt.muro,d,h,-hw,h/2,0,Math.PI/2,0,d/2.4,h/2.4);
  b.pianoTex(texM,opt.muro,d,h,hw,h/2,0,-Math.PI/2,0,d/2.4,h/2.4);
  for(const[sx,sz,ww,dd]of[[0,-hd+.03,w,.06],[-hw+.03,0,.06,d],[hw-.03,0,.06,d]]){
   b.B('sol',opt.zoccolo,ww,1.05,dd,sx,.53,sz,0,0,0,0);
   b.B('sol',0x4a4238,ww,.12,dd===.06?.08:dd,sx,.06,sz);
   b.B('sol',acc,ww,.07,dd===.06?.09:dd,sx,1.09,sz)}
  // travi e plafoniere
  const nT=Math.max(2,Math.round(d/3));
  for(let i=0;i<nT;i++){const z=-hd+ (i+.5)*d/nT;
   b.B('sol',opt.trave,w,.16,.2,0,h-.09,z);
   for(const lx of[-w/4,w/4]){b.CY('sol',0x3a3d40,.025,.025,.34,lx,h-.32,z);
    b.CY('bas',0xffe9bd,.17,.3,.2,lx,h-.56,z);
    b.CY('sol',acc,.3,.17,.06,lx,h-.45,z)}}
  // parete frontale con porta centrale e due vetrine
  const fz=hd, muroC=opt.muro, portaW=1.24, vetW=(w-portaW)/2-.55;
  for(const s of[-1,1]){
   const cx=s*(portaW/2+.28+vetW/2);
   b.B('sol',muroC,.56,h,.18,s*(portaW/2+.28),h/2,fz);                 // pilastro porta
   b.B('sol',muroC,vetW,.5,.18,cx,.25,fz);                          // sotto vetrina
   b.B('sol',muroC,vetW,h-2.45,.18,cx,(h+2.45)/2,fz);              // sopra vetrina
   b.B('sol',muroC,.5,h,.18,s*(hw-.25),h/2,fz);                         // angolo
   b.B('vet',0xa8c8d8,vetW,1.95,.03,cx,1.47,fz);                    // vetro
   b.B('sol',acc,vetW+.1,.09,.24,cx,.52,fz);b.B('sol',acc,vetW+.1,.09,.24,cx,2.44,fz);
   b.B('sol',acc,.09,1.95,.24,cx-vetW/2,1.47,fz);b.B('sol',acc,.09,1.95,.24,cx+vetW/2,1.47,fz);
   b.B('sol',acc,.06,1.95,.1,cx,1.47,fz);                           // montante centrale
   b.B('sol',0x6e5a44,vetW,.05,.34,cx,.56,fz-.22)}                  // davanzale interno
  b.B('sol',muroC,portaW+.56,h-2.18,.18,0,(h+2.18)/2,fz);          // architrave porta
  b.B('sol',acc,portaW+.2,.1,.26,0,2.16,fz);
  // porta con maniglia, si apre avvicinandosi
  const piv=new THREE.Group();piv.position.set(-portaW/2,0,fz);b.gruppo.add(piv);
  {const L2=[];const add=(g,c,x,y,z)=>{g.translate(x,y,z);L2.push(b.colora(g,c))};
   add(new THREE.BoxGeometry(portaW,2.1,.07),acc,portaW/2,1.05,0);
   add(new THREE.BoxGeometry(portaW-.34,1.15,.09),0xbcd4de,portaW/2,1.42,0);
   add(new THREE.BoxGeometry(portaW-.2,.1,.1),0x3c3430,portaW/2,.32,0);
   add(new THREE.CylinderGeometry(.028,.028,.3,7).rotateZ(Math.PI/2),0xc9a227,portaW-.16,1.02,-.1);
   add(new THREE.SphereGeometry(.045,8,6),0xc9a227,portaW-.3,1.02,-.1);
   const m=new THREE.Mesh(mergeGeometries(L2),b.vl);segna(m);piv.add(m)}
  b.porte.push({piv,x:0,z:fz,ap:0,verso:1.85,principale:true});
  b.B('sol',0x7a3b34,1.7,.025,1.1,0,.03,fz-.75);                    // tappeto ingresso
  b.B('sol',0xc9a86a,1.5,.03,.12,0,.035,fz-1.22);b.B('sol',0xc9a86a,1.5,.03,.12,0,.035,fz-.28);
  // fondale strada fuori vetrina: marciapiede, strada, case, alberi, cielo
  const fz2=hd;
  b.B('sol',0x9a958c,w+16,.08,2.6,0,-.02,fz2+1.5);
  b.B('sol',0x55534f,w+20,.06,4.6,0,-.05,fz2+5.1);
  for(let x=-w/2-6;x<w/2+6;x+=2.2)b.B('bas',0xe8e2d2,1.1,.02,.16,x,0,fz2+5.1);
  b.B('sol',0x8a857c,w+16,.08,1.8,0,-.02,fz2+8.2);
  const caseC=[0xc9a284,0xb98d6e,0xd4b896,0xa87f66,0xc4a878];
  for(let i=0;i<6;i++){const cx=-w/2-4+i*(w+8)/5,hh=5.5+((i*37)%3),cc=caseC[i%5];
   b.B('sol',cc,4.6,hh,3,cx,hh/2,fz2+11);
   b.B('sol',0x8a4a38,5,.18,3.5,cx,hh+.35,fz2+11,0,0,.0);
   b.CO('sol',0x9a5540,3.4,1.3,cx,hh+.85,fz2+11);
   for(let fx=-1;fx<=1;fx++)for(let fy=0;fy<2;fy++)
    b.B('bas',(i+fx+fy)%3?0xffe2a8:0x9fc0d4,.72,1.05,.06,cx+fx*1.35,1.7+fy*2.1,fz2+9.46);
   b.B('sol',0x5c4630,.8,1.9,.08,cx,0.95,fz2+9.46)}
  for(let i=0;i<5;i++){const x=-w/2-2+i*(w+4)/4;
   b.CY('sol',0x5c4630,.09,.13,1.9,x,.95,fz2+8.6);
   b.IC('sol',i%2?0x4e6e42:0x5d7d4c,1.25,x,2.9,fz2+8.6,1.15);
   b.IC('sol',0x678a52,.85,x+.7,2.3,fz2+8.6,1);
   b.CY('sol',0x3c4048,.05,.05,3.4,x+1.6,1.7,fz2+2.6);
   b.SP('bas',0xfff0c8,.17,x+1.6,3.5,fz2+2.6)}
  // auto parcheggiata di passaggio (semplice, fuori vetrina)
  {const ax=w/4+1.2,az=fz2+3.6;
   b.B('sol',0x7a3b3b,3.9,.62,1.7,ax,.62,az);b.B('sol',0x8a4646,2.1,.55,1.55,ax-.15,1.18,az);
   b.B('bas',0x9fc0d4,1.95,.42,1.58,ax-.15,1.2,az);
   for(const dx of[-1.3,1.3])for(const dz of[-.82,.82])
    b.CY('sol',0x24262a,.34,.34,.2,ax+dx,.34,az+dz,0,Math.PI/2,0,10)}
  {const cielo=new THREE.Mesh(new THREE.PlaneGeometry(w+44,26),
    new THREE.MeshBasicMaterial({color:0x9fc4e2,fog:false}));
   cielo.position.set(0,9,fz2+17);cielo.rotation.y=Math.PI;segna(cielo);b.gruppo.add(cielo)}
  // insegna interna sul fondo (texture insegne.js) + vetrina dettagli su parete
  const tIns=texInsegna(b.nome,opt.stileIns||'legno');
  if(tIns){const mat=new THREE.MeshBasicMaterial({map:tIns,fog:false,
     color:new THREE.Color(acc).lerp(new THREE.Color(0xffffff),.45)});
   const m=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w-1.6,5.6),Math.min(w-1.6,5.6)/4),mat);
   m.position.set(opt.insX||0,2.62,-hd+.09);segna(m);b.gruppo.add(m);b.texUsate.push(tIns);
   b.B('sol',0x3c3430,Math.min(w-1.6,5.6)+.14,Math.min(w-1.6,5.6)/4+.14,.06,opt.insX||0,2.62,-hd+.04)}
  const tVet=texVetrina(opt.vetTipo||'alimentari',hash(b.tipo));
  if(tVet){const mat=new THREE.MeshBasicMaterial({map:tVet,fog:false,
     color:new THREE.Color(0xe8dcc4)});
   const m=new THREE.Mesh(new THREE.PlaneGeometry(1.7,1.28),mat);
   m.position.set(-hw+.08,1.85,hd-2.2);m.rotation.y=Math.PI/2;segna(m);b.gruppo.add(m);
   b.texUsate.push(tVet);b.B('sol',0x6e5138,.06,1.4,1.82,-hw+.04,1.85,hd-2.2)}
  // orologio, estintore, pianta, cestino
  b.CY('sol',0x2c2f33,.3,.3,.07,hw-.08,2.5,hd-2.2,0,0,Math.PI/2,14);
  b.CY('bas',0xf6f1e2,.26,.26,.08,hw-.09,2.5,hd-2.2,0,0,Math.PI/2,14);
  b.B('sol',0x222222,.03,.2,.02,hw-.14,2.56,hd-2.2,0,0,.5);
  b.B('sol',0xb03030,.02,.24,.02,hw-.14,2.5,hd-2.12,0,0,-1.1);
  b.CY('sol',0xb03030,.09,.1,.46,-hw+.42,.24,hd-.5);b.CY('sol',0x2c2f33,.025,.025,.14,-hw+.42,.53,hd-.5);
  b.CY('sol',0xa8643c,.3,.22,.42,hw-.55,.21,hd-.6);
  b.IC('sol',0x4e6e42,.48,hw-.55,.95,hd-.6,1.25);b.IC('sol',0x5d7d4c,.34,hw-.3,.75,hd-.45,1);
  b.CY('sol',0x6a6e74,.2,.16,.44,-hw+.55,.22,hd-1.5);
  b.ost(hw-.55,hd-.6,.36,.36);b.ost(-hw+.5,hd-.9,.34,.8);
  // luci proprie (niente ombre)
  b.gruppo.add(new THREE.HemisphereLight(0xfff2dd,0x6a5f4e,1.05));
  for(const z of[-d/4,d/4]){const p=new THREE.PointLight(0xffe8c4,60,26,1.8);
   p.position.set(0,h-.7,z);b.gruppo.add(p)}
 }

 // ---------- merce vera 3D e mobili ----------
 const PAL=[0xb0503c,0x3c6e8a,0x6e8a3c,0xc9a227,0x7a4a6e,0xd4762e,0x4a7a72,0xa03c50,0x546e9a,0x8a6a3c];
 function bottiglia(b,x,y,z,c,ry=0,s=1){b.CY('sol',c,.045*s,.05*s,.24*s,x,y+.12*s,z,0,0,0,7);
  b.CY('sol',c,.016*s,.04*s,.09*s,x,y+.285*s,z,0,0,0,7);
  b.CY('sol',0xc9a227,.018*s,.018*s,.035*s,x,y+.345*s,z,0,0,0,7);
  const[lx,lz]=b.off(x,z,0,.052*s,ry);b.B('bas',0xf2ead2,.055*s,.1*s,.008,lx,y+.12*s,lz,ry)}
 function scatola(b,x,y,z,w,h,d,c,ry=0){b.B('sol',c,w,h,d,x,y+h/2,z,ry,0,0,0);
  const[lx,lz]=b.off(x,z,0,d/2+.004,ry);
  b.B('bas',0xf6efdc,w*.72,h*.5,.008,lx,y+h/2,lz,ry);
  const[tx,tz]=b.off(x,z,0,d/2+.009,ry);
  b.B('sol',c,w*.5,h*.14,.006,tx,y+h*.62,tz,ry)}
 function barattolo(b,x,y,z,c,s=1){b.CY('sol',c,.05*s,.05*s,.13*s,x,y+.065*s,z,0,0,0,8);
  b.CY('sol',0xb9bec4,.052*s,.052*s,.025*s,x,y+.14*s,z,0,0,0,8)}
 function pane(b,x,y,z,c=0xc98d4e,ry=0,s=1){b.SP('sol',c,.13*s,x,y+.07*s,z,1.55,.62,.85);
  for(let i=-1;i<=1;i++){const[tx,tz]=b.off(x,z,i*.09*s,0,ry);
   b.B('sol',0xe8c898,.02,.015,.11*s,tx,y+.145*s,tz,ry,0,.5)}}
 function frutta(b,x,y,z,c,n=7){for(let i=0;i<n;i++){const a=i*2.4,rad=i?.11:0;
   b.IC('sol',c,.062,x+Math.cos(a)*rad,y+.06,z+Math.sin(a)*rad,.92);
   b.CY('sol',0x4e6e42,.008,.008,.05,x+Math.cos(a)*rad,y+.13,z+Math.sin(a)*rad,0,0,.3,5)}}
 function sedia(b,x,z,ry,c=0x6e5138){b.LB('sol',c,x,z,ry,0,.46,0,.44,.05,.42,0);
  b.LB('sol',c,x,z,ry,0,.78,-.2,.44,.6,.05);
  for(const dx of[-.18,.18])for(const dz of[-.17,.17])
   b.LB('sol',0x4a3826,x,z,ry,dx,.23,dz,.05,.46,.05)}
 function tavolino(b,x,z,c=0x8a6a4a,raggio=.42){b.CY('sol',c,raggio,raggio,.05,x,.74,z,0,0,0,12);
  b.CY('sol',0x3c4048,.04,.04,.72,x,.37,z,0,0,0,7);
  b.CY('sol',0x3c4048,.3,.34,.04,x,.02,z,0,0,0,10);b.ost(x,z,raggio,raggio)}
 function banco(b,x,z,w,ry,c,top=0xe8e0cc){ // bancone h 1,1
  b.LB('sol',c,x,z,ry,0,.53,0,w,1.06,.62,0);
  b.LB('sol',top,x,z,ry,0,1.09,0,w+.14,.06,.76);
  b.LB('sol',0x3c3430,x,z,ry,0,.07,.3,w,.14,.05);
  const n=Math.max(2,Math.round(w/1.1));
  for(let i=0;i<n;i++)b.LB('sol',new THREE.Color(c).multiplyScalar(.72).getHex(),x,z,ry,
   -w/2+(i+.5)*w/n,.55,.325,w/n-.16,.78,.03);
  b.ostR(x,z,ry,w/2+.05,.42);return[x,z]}
 function cassa(b,x,y,z,ry=0){b.LB('sol',0x3c4048,x,z,ry,0,y+.14,0,.42,.28,.4);
  b.LB('bas',0x9fd4a8,x,z,ry,0,y+.42,-.08,.34,.2,.03);
  b.LB('sol',0x2c2f33,x,z,ry,.3,y+.3,.05,.16,.34,.16);
  b.LB('bas',0xf6efdc,x,z,ry,.3,y+.5,.05,.1,.14,.02)}
 // scaffale a parete: ry orienta il fronte (+z locale verso la stanza)
 function scaffale(b,x,z,w,ry,livelli,c,riempi,alt=2.15){
  for(const dx of[-w/2+.04,w/2-.04])b.LB('sol',c,x,z,ry,dx,alt/2,-.16,.08,alt,.4,0);
  b.LB('sol',c,x,z,ry,0,alt+.03,-.16,w,.07,.44);
  b.LB('sol',new THREE.Color(c).multiplyScalar(.8).getHex(),x,z,ry,0,alt/2,-.35,w,alt,.04);
  for(let i=0;i<livelli;i++){const y=.18+i*(alt-.3)/Math.max(1,livelli-1||1);
   b.LB('sol',c,x,z,ry,0,y,-.16,w,.05,.42);
   if(riempi)riempi(y+.03,(dx,dz=.0)=>b.off(x,z,dx,dz-.16,ry),ry)}}
 function riempiScatole(b,w,seme){return(y,at,ry)=>{const r=rng(seme+y*100|0);
  const n=Math.max(3,Math.round(w/.34*b.q));
  for(let i=0;i<n;i++){const dx=-w/2+.25+i*(w-.5)/Math.max(1,n-1),[x,z]=at(dx);
   if(r()<.72)scatola(b,x,y,z,.2+r()*.09,.24+r()*.16,.2,PAL[(r()*10)|0],ry);
   else barattolo(b,x,y,z,PAL[(r()*10)|0],1.15)}}}
 function riempiBottiglie(b,w,seme){return(y,at,ry)=>{const r=rng(seme+y*77|0);
  const n=Math.max(4,Math.round(w/.22*b.q));
  for(let i=0;i<n;i++){const dx=-w/2+.18+i*(w-.36)/Math.max(1,n-1),[x,z]=at(dx);
   bottiglia(b,x,y,z,[0x3c5e3a,0x6e3a2e,0xc98d2e,0x7a2e3c,0x2e4a5e][(r()*5)|0],ry,.92+r()*.25)}}}
 function bancoFrigo(b,x,z,w,ry,contenuto){ // banco frigo/vetrina con vetro
  b.LB('sol',0xd8dde2,x,z,ry,0,.32,0,w,.64,.78,0);
  b.LB('sol',0x3c6e8a,x,z,ry,0,.08,.36,w,.16,.06);
  b.LB('vet',0xa8c8d8,x,z,ry,0,.92,.3,w,.52,.03);
  b.LB('vet',0xa8c8d8,x,z,ry,0,1.19,.05,w,.03,.55);
  b.LB('sol',0xb9bec4,x,z,ry,0,1.22,-.22,w,.06,.1);
  for(const dx of[-w/2+.05,w/2-.05])b.LB('sol',0xb9bec4,x,z,ry,dx,.92,.05,.08,.56,.6);
  b.LB('bas',0xfff4dc,x,z,ry,0,.66,-.05,w-.2,.03,.5);
  if(contenuto)contenuto((dx,dz)=>b.off(x,z,dx,dz,ry),ry);
  b.ostR(x,z,ry,w/2+.05,.48)}
 function pianta(b,x,z,s=1){b.CY('sol',0xa8643c,.26*s,.19*s,.4*s,x,.2*s,z);
  b.CY('sol',0x5c4630,.03*s,.04*s,.5*s,x,.6*s,z,0,0,0,6);
  b.IC('sol',0x4e6e42,.42*s,x,1.15*s,z,1.3);b.IC('sol',0x5d7d4c,.3*s,x+.25*s,.9*s,z+.1,1);
  b.ost(x,z,.3*s,.3*s)}

 // 1) BAR / GELATERIA
 function localeBar(b){const{w,d}=b,gel=b.tipo==='GELATERIA';
  guscio(b,{pav:gel?'piastrelle':'legno',pavTinta:gel?0xd8c8b8:0xa87f56,muro:gel?0xf0dcd8:0xe6d3ae,
   soffitto:0xe8dcc4,zoccolo:gel?0x8ab8c4:0x6e4a2e,trave:0x6e5138,stileIns:gel?'ceramica':'legno',
   vetTipo:gel?'gelateria':'bar'});
  // bancone gemini montato sul fondo (bar_stazione 5,4x3,6), fronte +z
  b.monta(STAZ.bar_stazione,-.7,-d/2+2.05,0);b.ost(-.7,-d/2+2.05,2.75,1.55);
  banco(b,2.95,-d/2+1.7,1.5,0,gel?0x8ab8c4:0x6e4a2e); // prolunga bancone
  if(gel){bancoFrigo(b,2.95,-d/2+2.9,2.2,0,(at,ry)=>{ // vaschette gelato
    const gusti=[0xf2d8e8,0x8a5a3c,0xf6efdc,0xa8d49a,0xf2c94c,0xd4768a,0x9fc4e2,0xe8a87c];
    gusti.forEach((c,i)=>{const[x,z]=at(-.88+(i%4)*.58,-.12+((i/4)|0)*.3);
     b.B('sol',0xb9bec4,.5,.1,.26,x,.72,z,ry);b.SP('sol',c,.2,x,.8,z,1.25,.4,.6);
     b.B('sol',0xf6efdc,.16,.09,.01,x,.86,z+.16,ry)})});
   for(let i=0;i<5;i++){const x=2.1+i*.42; // coni in vetrina
    b.CO('sol',0xd8a86a,.055,.17,x,1.32,-d/2+1.62,Math.PI);
    b.IC('sol',PAL[i*2],.06,x,1.44,-d/2+1.62)}}
  else{ // macchina caffe' supplementare + tazzine sul prolunga
   b.B('sol',0xb9bec4,.95,.52,.55,2.95,1.38,-d/2+1.62);
   b.B('sol',0x2c2f33,.95,.1,.55,2.95,1.68,-d/2+1.62);
   for(const dx of[-.24,.24]){b.CY('sol',0x8a929a,.05,.05,.12,2.95+dx,1.24,-d/2+1.86,0,0,0,7);
    b.CY('bas',0xf6efdc,.055,.04,.06,2.95+dx,1.15,-d/2+1.86,0,0,0,8);
    b.CY('sol',0x4a2e1e,.045,.045,.012,2.95+dx,1.185,-d/2+1.86,0,0,0,8)}
   b.CY('sol',0x8a929a,.02,.02,.3,3.48,1.3,-d/2+1.8,0,0,.5,6); // lancia vapore
   for(let i=0;i<4;i++)b.CY('bas',0xf6efdc,.05,.038,.055,2.55+i*.17,1.15,-d/2+2.02,0,0,0,8)}
  // mensole bottiglie parete destra, lavagna menu' sinistra
  scaffale(b,w/2-.42,-1.6,3.4,-Math.PI/2,3,gel?0xe8e0d4:0x6e5138,riempiBottiglie(b,3.4,41),2.3);
  b.ost(w/2-.42,-1.6,.3,1.75);
  b.B('sol',0x2e3a34,.06,1.5,2.1,-w/2+.1,1.95,-1.4);
  b.B('sol',0x6e5138,.08,1.62,2.22,-w/2+.05,1.95,-1.4);
  for(let i=0;i<6;i++){b.B('bas',0xf2ead2,.02,.035,1.1-(i%3)*.25,-w/2+.15,2.5-i*.2,-1.75);
   b.B('bas',0xf2c94c,.02,.035,.34,-w/2+.15,2.5-i*.2,-.78)}
  // tavolini e sgabelli
  for(const[x,z]of[[-2.7,.6],[2.7,.6],[-2.7,3.1],[2.7,3.1]]){
   tavolino(b,x,z,gel?0xe8e0d4:0x8a6a4a);
   for(const a of[.6,2.7,4.6]){const sx=x+Math.cos(a)*.72,sz=z+Math.sin(a)*.72;
    b.CY('sol',gel?0xd4768a:0x7a3b34,.21,.21,.07,sx,.62,sz,0,0,0,10);
    b.CY('sol',0x3c4048,.035,.035,.6,sx,.3,sz,0,0,0,6);
    b.CY('sol',0x3c4048,.2,.23,.04,sx,.02,sz,0,0,0,9);b.ost(sx,sz,.24,.24)}
   b.CY('bas',0xf6efdc,.05,.04,.06,x+.14,.79,z+.1,0,0,0,8);
   b.CY('sol',0x4a2e1e,.04,.04,.012,x+.14,.825,z+.1,0,0,0,8);
   b.CY('bas',0xe8e0cc,.11,.11,.015,x-.16,.775,z-.08,0,0,0,10);
   b.SP('sol',0xd8a86a,.07,x-.16,.8,z-.08,1.2,.45,.8)}
  // sgabelli al bancone
  for(const x of[-2.9,-1.95,.95,1.95]){
   b.CY('sol',gel?0x8ab8c4:0x8a3b34,.24,.24,.08,x,.78,-d/2+3.95,0,0,0,10);
   b.CY('sol',0x3c4048,.04,.04,.76,x,.38,-d/2+3.95,0,0,0,6);b.ost(x,-d/2+3.95,.27,.27)}
  pianta(b,-w/2+.7,-d/2+.8,.85);pianta(b,w/2-.7,2.2,.65);
  b.commesso={x:-.7,z:-d/2+1.15,dir:-Math.PI/2};
  b.clienti=[[-2.7,1.55],[0,1.9],[-.6,-d/2+4.7],[1.15,3.9]];
  b.usaPunti=[{x:-.4,z:-d/2+4.15,r:1.7,azione:'compra',
    testo:gel?'compra un gelato':'ordina al bancone'}];
  b.percorso=[[0,2.2],[0,-d/2+4.3]];
  b.frase=gel?'Gelati artigianali, coni e coppette.':'Caffè, cornetti e aperitivi al bancone.';
 }

 // 2) FORNO / PIZZERIA
 function localeForno(b){const{w,d}=b,piz=b.tipo==='PIZZERIA';
  guscio(b,{pav:'piastrelle',pavTinta:0xc4a284,muro:0xeeddc0,soffitto:0xe8dcc4,
   zoccolo:0xa8643c,trave:0x6e5138,stileIns:'legno',vetTipo:piz?'pizzeria':'forno'});
  // forno a legna sul fondo sinistra, bocca accesa
  const fx=-2.5,fz=-d/2+1.15;
  b.B('sol',0xb98a68,3.1,2.5,1.9,fx,1.25,fz,0,0,0,0);
  b.SP('sol',0xc49a76,1.45,fx,2.45,fz,1.08,.5,.66);
  for(let i=0;i<4;i++)b.B('sol',i%2?0xa87a58:0xc49a76,3.14,.09,1.94,fx,.45+i*.55,fz);
  b.B('sol',0x2c211a,1.5,1.05,.1,fx,1.32,fz+.96);                    // bocca
  b.CO('bas',0xff8a3c,.42,.95,fx,1.25,fz+.9,0,0);
  b.CO('bas',0xffc94c,.26,.7,fx+.25,1.18,fz+.92,0,.25);
  b.CO('bas',0xff6a2e,.2,.55,fx-.3,1.12,fz+.92,0,-.3);
  for(const dx of[-.4,0,.4])b.CY('sol',0x4a3424,.07,.08,.85,fx+dx,.92,fz+.9,0,Math.PI/2,.4,7);
  b.B('sol',0x8a6a4a,3.3,.14,.7,fx,.78,fz+1.15);                     // piano di lavoro
  b.CY('sol',0x8a929a,.16,.16,1.1,fx+1.15,3.0,fz-.4,0,0,0,9);       // canna fumaria
  b.ost(fx,fz+.3,1.65,1.25);
  const fiamme=b.liste.bas.length;
  b.anim.push((dt,t)=>{}); // fiamma: luce tremolante sotto
  const luceForno=new THREE.PointLight(0xff9a4c,26,9,1.9);
  luceForno.position.set(fx,1.5,fz+1.5);b.gruppo.add(luceForno);
  b.anim.push((dt,t)=>{luceForno.intensity=24+Math.sin(t*11)*4+Math.sin(t*23.7)*3});
  // banco pane/tranci
  banco(b,1.9,-d/2+1.55,3.6,0,0x8a5a34);
  bancoFrigo(b,1.9,-d/2+2.75,3.6,0,(at,ry)=>{
   for(let i=0;i<8;i++){const[x,z]=at(-1.5+(i%4)*1.0,-.14+((i/4)|0)*.3);
    if(piz){b.CY('sol',0xe8c898,.3,.3,.035,x,.7,z,0,0,0,12);
     b.CY('sol',0xd4762e,.26,.26,.02,x,.725,z,0,0,0,12);
     for(let k=0;k<5;k++)b.IC('sol',k%2?0xb0503c:0x6e8a3c,.045,
      x+Math.cos(k*2.2)*.14,.75,z+Math.sin(k*2.2)*.14,.5)}
    else pane(b,x,.68,z,[0xc98d4e,0xb87a3c,0xd8a86a][i%3],ry,1.05)}});
  cassa(b,3.35,1.12,-d/2+1.55);
  // scaffali pane / ingredienti parete destra e sinistra
  scaffale(b,w/2-.42,-.6,3.6,-Math.PI/2,4,0x8a6a4a,(y,at,ry)=>{
   const r=rng(y*91|0);const n=Math.round(7*b.q)+3;
   for(let i=0;i<n;i++){const[x,z]=at(-1.55+i*3.1/Math.max(1,n-1));
    if(piz&&i%3===0)barattolo(b,x,y,z,PAL[i%10],1.2);
    else pane(b,x,y,z,[0xc98d4e,0xb87a3c,0xd8a86a,0xa86a34][(r()*4)|0],ry,.95)}},2.35);
  b.ost(w/2-.42,-.6,.3,1.85);
  scaffale(b,-w/2+.42,1.2,2.8,Math.PI/2,3,0x8a6a4a,riempiScatole(b,2.8,53),2.1);
  b.ost(-w/2+.42,1.2,.3,1.45);
  // sacchi di farina e cassette
  for(const[x,z,ry]of[[-3.1,-d/2+3.1,.3],[-2.35,-d/2+3.25,-.2],[-2.75,-d/2+2.55,.9]]){
   b.SP('sol',0xdccbaa,.36,x,.28,z,1.05,.78,.82);
   b.CY('sol',0xc9b896,.09,.13,.16,x,.58,z,0,0,.2,7);
   b.B('bas',0xa8643c,.32,.22,.02,x,.34,z+.3,ry);b.ost(x,z,.4,.36)}
  for(let i=0;i<3;i++){const x=3.15,z=-d/2+3.6+i*.02;
   b.B('sol',0xa87f56,.78,.3,.55,x,.16+i*.32,z,0,0,0,0);
   for(let k=0;k<4;k++)pane(b,x-.24+(k%2)*.48,.32+i*.32,z-.12+((k/2)|0)*.26,0xd8a86a,0,.8)}
  b.ost(3.15,-d/2+3.6,.45,.34);
  // tavoli pizzeria / appoggio forno
  for(const[x,z]of[[-1.9,2.3],[1.9,2.3],[2.55,4.05]]){
   if(piz){b.CY('sol',0xf2ead2,.62,.62,.05,x,.76,z,0,0,0,14);
    b.CY('sol',0x8a6a4a,.05,.05,.74,x,.38,z,0,0,0,7);b.ost(x,z,.66,.66);
    b.CY('sol',0xe8c898,.3,.3,.03,x-.15,.8,z+.1,0,0,0,12);
    b.CY('sol',0xd4762e,.26,.26,.018,x-.15,.825,z+.1,0,0,0,12);
    bottiglia(b,x+.32,.79,z-.2,0x3c5e3a,0,.9);
    for(const a of[.4,2.5,4.4])sedia(b,x+Math.cos(a)*.95,z+Math.sin(a)*.95,-a+Math.PI/2,0x8a5a34)}
   else{tavolino(b,x,z,0x8a6a4a,.5);
    for(let k=0;k<3;k++)pane(b,x-.2+k*.2,.77,z+(k%2)*.16-.08,0xc98d4e,k,.75)}}
  pianta(b,-w/2+.7,4.2,.9);
  b.commesso={x:1.9,z:-d/2+.85,dir:-Math.PI/2};
  b.clienti=[[1.1,-d/2+4.0],[2.15,-d/2+4.0],[-1.2,3.2],[.4,1.2]];
  b.usaPunti=[{x:1.9,z:-d/2+3.7,r:1.6,azione:'compra',
    testo:piz?'ordina una pizza':'compra il pane'}];
  b.percorso=[[0,2.0],[.6,-d/2+4.1],[1.9,-d/2+3.75]];
  b.frase=piz?'Forno a legna acceso, pizze e tranci.':'Pane fresco dal forno a legna.';
 }

 // 3) ALIMENTARI / MACELLERIA / FIORI / TABACCHI / EDICOLA
 function localeAlimentari(b){const{w,d,tipo}=b;
  const conf={ALIMENTARI:{muro:0xe9e2c8,zoc:0x6e8a3c,pav:0xb8a888,vet:'alimentari'},
   MACELLERIA:{muro:0xf0e4e0,zoc:0xa03c44,pav:0xc4b4ac,vet:'macelleria'},
   FIORI:{muro:0xe4ecd8,zoc:0x5d7d4c,pav:0xb8a888,vet:'fiori'},
   TABACCHI:{muro:0xe6d8bc,zoc:0x546e9a,pav:0xa89880,vet:'tabacchi'},
   EDICOLA:{muro:0xe2e6ea,zoc:0x3c6e8a,pav:0xa8a49c,vet:'edicola'}}[tipo];
  guscio(b,{pav:'piastrelle',pavTinta:conf.pav,muro:conf.muro,soffitto:0xeee4cc,
   zoccolo:conf.zoc,trave:0x7a6248,stileIns:'smalto',vetTipo:conf.vet});
  const riempi = tipo==='FIORI' ? null : tipo==='EDICOLA' ? null :
   tipo==='TABACCHI' ? (y,at,ry)=>{const r=rng(y*131|0);
     for(let i=0;i<Math.round(16*b.q)+6;i++){const[x,z]=at(-1.7+i*.24);
      scatola(b,x,y,z,.15,.09,.05,PAL[(r()*10)|0],ry)}} :
   riempiScatole(b,3.8,67);
  const fiore=(x,y,z,c)=>{b.CY('sol',0x4e6e42,.012,.012,.42,x,y+.21,z,0,0,.12,4);
   b.IC('sol',c,.08,x+.05,y+.47,z,.85)};
  const mazzo=(x,y,z,seme)=>{const r=rng(seme);
   b.CY('sol',0x8a929a,.17,.13,.4,x,y+.2,z,0,0,0,9);
   for(let i=0;i<Math.round(5*b.q)+2;i++){const a=r()*6.28,rad=r()*.11;
    fiore(x+Math.cos(a)*rad,y+.38,z+Math.sin(a)*rad,
     [0xd4768a,0xf2c94c,0xb0503c,0xe8e0f2,0xf28a4c][(r()*5)|0])}};
  const giornali=(y,at,ry)=>{for(let i=0;i<Math.round(9*b.q)+4;i++){
    const[x,z]=at(-1.7+i*.4);
    b.B('bas',[0xf2ead2,0xe8eef2,0xf6e8d8,0xe2ecd8][i%4],.3,.42,.02,x,y+.22,z,ry,-.28);
    const[hx,hz]=b.off(x,z,0,.03,ry);
    b.B('sol',PAL[i%10],.26,.09,.012,hx,y+.36,hz,ry,-.28);
    b.B('sol',0x8a929a,.2,.16,.012,hx,y+.2,hz,ry,-.28)}};
  // scaffali laterali pieni
  for(const s of[-1,1]){
   scaffale(b,s*(w/2-.42),-.8,4.6,s<0?Math.PI/2:-Math.PI/2,4,0xd8d2c4,
    tipo==='FIORI'?(y,at)=>{for(let i=0;i<4;i++){const[x,z]=at(-1.65+i*1.1);mazzo(x,y,z,y*10+i+s*7)}}
     :tipo==='EDICOLA'?giornali:riempi,2.35);
   b.ost(s*(w/2-.42),-.8,.3,2.35)}
  // gondola centrale doppia faccia
  for(const s of[-1,1])scaffale(b,0,-.6+s*.24,3.6,s<0?Math.PI:0,3,0xcac2b0,
   tipo==='FIORI'?(y,at)=>{for(let i=0;i<4;i++){const[x,z]=at(-1.35+i*.9);mazzo(x,y,z,y*13+i+s)}}
    :tipo==='EDICOLA'?giornali:riempiScatole(b,3.6,71+s),1.65);
  b.ost(0,-.6,1.85,.55);
  // banco fondo: frigo macelleria/alimentari, banco fiori/tabacchi/edicola
  if(tipo==='MACELLERIA'||tipo==='ALIMENTARI'){
   bancoFrigo(b,-1.6,-d/2+1.5,4.6,0,(at,ry)=>{
    for(let i=0;i<10;i++){const[x,z]=at(-2+(i%5)*1.0,-.14+((i/5)|0)*.3);
     if(tipo==='MACELLERIA'){b.B('bas',0xf6efdc,.8,.03,.34,x,.69,z,ry);
      b.SP('sol',[0xc46a72,0xb0505e,0xd48a8a][i%3],.17,x,.76,z,1.7,.5,.85);
      b.B('bas',0xf2d8d8,.3,.02,.08,x,.82,z,ry)}
     else if(i%2)frutta(b,x,.68,z,[0xd4762e,0xb0503c,0xf2c94c][i%3],6);
     else scatola(b,x,.68,z,.34,.22,.3,PAL[i%10],ry)}});
   banco(b,2.9,-d/2+1.5,2.4,0,conf.zoc);cassa(b,3.5,1.12,-d/2+1.5);
   if(tipo==='MACELLERIA'){ // ganci e bilancia
    b.B('sol',0x8a929a,3.6,.05,.05,-1.6,2.5,-d/2+.55);
    for(let i=0;i<5;i++){const x=-3.1+i*.75;
     b.CY('sol',0x8a929a,.015,.015,.3,x,2.32,-d/2+.55,0,0,0,5);
     b.SP('sol',0xc46a72,.16,x,1.95,-d/2+.55,.8,1.5,.7)}
    b.B('sol',0xb9bec4,.5,.4,.45,2.2,1.32,-d/2+1.5);
    b.B('bas',0x9fd4a8,.34,.16,.03,2.2,1.44,-d/2+1.74)}}
  else{
   banco(b,0,-d/2+1.5,4.8,0,conf.zoc);cassa(b,1.7,1.12,-d/2+1.5);
   if(tipo==='FIORI')for(let i=0;i<4;i++)mazzo(-1.9+i*.85,1.12,-d/2+1.45,90+i);
   if(tipo==='TABACCHI'){for(let i=0;i<8;i++)scatola(b,-2+i*.34,1.12,-d/2+1.62,.2,.1,.06,PAL[i%10]);
    b.B('bas',0xf2c94c,.7,.5,.03,-1.6,2.1,-d/2+.12);
    b.B('sol',0x2c2f33,.5,.08,.035,-1.6,2.22,-d/2+.13);
    b.B('sol',0x2c2f33,.4,.06,.035,-1.6,2.02,-d/2+.13)}
   if(tipo==='EDICOLA'){for(let i=0;i<6;i++){
     b.B('bas',[0xf2ead2,0xe8eef2,0xf6e8d8][i%3],.34,.03,.46,-1.9+i*.52,1.14+i*.004,-d/2+1.5,0,0,(i%3-1)*.06);
     b.B('sol',PAL[i%10],.3,.035,.1,-1.9+i*.52,1.16,-d/2+1.34)}
    b.monta(STAZ.edicola,3.4,-d/2+2.0,0,.62);b.ost(3.4,-d/2+2.0,1.55,1.15)}}
  // cassette frutta / vasi / pacchi vicino ingresso
  for(let i=0;i<3;i++){const x=-3.4+i*0,z=2.6;
   b.B('sol',0xa87f56,.85,.32,.6,x,.17+i*.34,z,0,0,0,0);
   if(tipo==='FIORI')mazzo(x,.34+i*.34,z,120+i);
   else if(tipo==='EDICOLA')for(let k=0;k<3;k++)
     b.B('bas',0xf2ead2,.36,.05,.5,x-.22+k*.22,.36+i*.34,z,0,0,k*.1);
   else frutta(b,x,.34+i*.34,z,[0xd4762e,0x9ab84c,0xb0503c][i],8)}
  b.ost(-3.4,2.6,.5,.36);
  for(let i=0;i<2;i++){const x=3.5,z=2.4+i*.75;
   b.B('sol',0xb98a5e,.7,.45,.55,x,.23+i*.0,z,i*.3,0,0,0);b.ost(x,z,.42,.36)}
  pianta(b,w/2-.7,4.4,.9);
  b.commesso={x:tipo==='MACELLERIA'||tipo==='ALIMENTARI'?2.9:.4,z:-d/2+.8,dir:-Math.PI/2};
  b.clienti=[[-2.6,-.6],[2.6,-1.4],[-1.4,2.2],[1.6,-3.6]];
  b.usaPunti=[{x:tipo==='MACELLERIA'||tipo==='ALIMENTARI'?2.9:0,z:-d/2+2.5,r:1.7,
    azione:'compra',testo:'compra al banco'}];
  b.percorso=[[0,2.6],[2.6,-.6],[1.2,-2.4],[1.2,-3.4],
   [tipo==='MACELLERIA'||tipo==='ALIMENTARI'?2.9:0,-d/2+2.6]];
  b.frase={ALIMENTARI:'Scaffali pieni, banco frigo e cassa.',
   MACELLERIA:'Carni al banco frigo, tagli freschi.',FIORI:'Mazzi freschi e piante in vaso.',
   TABACCHI:'Tabacchi, valori bollati e ricariche.',EDICOLA:'Giornali e riviste del giorno.'}[tipo];
 }

 // 4) FARMACIA / PARRUCCHIERE
 function localeFarmacia(b){const{w,d}=b,par=b.tipo==='PARRUCCHIERE';
  guscio(b,{pav:'piastrelle',pavTinta:par?0xc8b8c4:0xbccfc2,muro:par?0xf0e2e8:0xe6f0e8,
   soffitto:0xf2eee2,zoccolo:par?0x9a6a8a:0x3c8a5a,trave:0xd8d2c4,
   stileIns:par?'vetro smerigliato':'smalto',vetTipo:par?'parrucchiere':'farmacia'});
  if(!par){ // croce verde luminosa sul fondo
   b.B('bas',0x2fae4e,.34,1.05,.1,2.9,2.45,-d/2+.14);
   b.B('bas',0x2fae4e,1.05,.34,.1,2.9,2.45,-d/2+.14);
   b.B('sol',0x2c2f33,1.2,1.2,.05,2.9,2.45,-d/2+.07)}
  // scaffali bianchi scatole / prodotti capelli
  for(const s of[-1,1]){
   scaffale(b,s*(w/2-.42),-1.2,3.8,s<0?Math.PI/2:-Math.PI/2,4,0xe8ecec,(y,at,ry)=>{
    const r=rng(y*149|0);const n=Math.round(11*b.q)+5;
    for(let i=0;i<n;i++){const[x,z]=at(-1.68+i*3.36/Math.max(1,n-1));
     if(i%4===3)bottiglia(b,x,y,z,par?PAL[i%10]:0x7ab8a8,ry,.8);
     else scatola(b,x,y,z,.17,.2+r()*.12,.14,
      par?PAL[(r()*10)|0]:[0xe8f0ee,0xb8d8cc,0x9fc4e2,0xf2d8d8][(r()*4)|0],ry)}},2.35);
   b.ost(s*(w/2-.42),-1.2,.3,1.95)}
  banco(b,0,-d/2+1.6,4.6,0,par?0x9a6a8a:0xe8ecec,par?0xf2e8ee:0x3c8a5a);
  cassa(b,1.6,1.12,-d/2+1.6);
  for(let i=0;i<5;i++)scatola(b,-1.8+i*.5,1.12,-d/2+1.75,.3,.2,.2,
   par?PAL[i*2]:[0xb8d8cc,0xe8f0ee,0x9fc4e2][i%3]);
  if(par){ // specchi e poltrone parete sinistra, lavatesta destra
   for(let i=0;i<3;i++){const z=-2.6+i*1.9;
    b.B('sol',0xc9a227,.07,1.5,1.1,-w/2+.12,1.75,z);
    b.B('bas',0xc4dde8,.04,1.36,.96,-w/2+.16,1.75,z);
    b.B('bas',0xe8f4fa,.02,.5,.2,-w/2+.19,2.05,z-.25,0,0,.4);
    b.B('sol',0x6e5138,.5,.06,1.0,-w/2+.42,1.0,z);
    for(let k=0;k<3;k++)bottiglia(b,-w/2+.42,1.03,z-.3+k*.3,PAL[k+i*3],Math.PI/2,.75);
    const px=-w/2+1.25;
    b.B('sol',0x7a3b54,.62,.16,.6,px,.58,z,0,0,0,0);
    b.B('sol',0x8a4662,.62,.75,.14,px+.3,1.0,z,0,0,-.14);
    b.CY('sol',0xb9bec4,.05,.05,.5,px,.28,z,0,0,0,7);
    b.CY('sol',0x8a929a,.32,.36,.05,px,.03,z,0,0,0,10);
    b.ost(px,z,.42,.38)}
   for(let i=0;i<2;i++){const z=.6+i*1.9,x=w/2-1.15;
    b.B('sol',0xe8ecec,.75,.55,.8,x,.72,z,0,0,0,0);              // lavatesta
    b.SP('sol',0xf6f8f8,.34,x-.1,1.02,z,1,.45,1.05);
    b.CY('sol',0xb9bec4,.025,.025,.3,x+.3,1.15,z,0,0,.6,6);
    b.B('sol',0x7a3b54,.6,.15,.58,x-.85,.55,z,0,0,.18);
    b.ost(x,z,.5,.48);b.ost(x-.85,z,.4,.36)}
   tavolino(b,1.8,3.2,0xe8e0d4,.45);
   for(let i=0;i<3;i++)b.B('bas',PAL[i*3],.3,.02,.42,1.65+i*.16,.78,3.1+i*.12,0,0,i*.4);
  }else{ // espositore centrale, bilancia, sedie attesa
   scaffale(b,0,-.4,2.6,0,3,0xe8ecec,riempiScatole(b,2.6,83),1.55);
   scaffale(b,0,-.88,2.6,Math.PI,3,0xe8ecec,riempiScatole(b,2.6,89),1.55);
   b.ost(0,-.64,1.35,.5);
   b.B('sol',0xd8dde2,.55,1.15,.5,3.1,.58,-d/2+1.6,0,0,0,0);
   b.B('bas',0x9fd4a8,.36,.22,.03,3.1,1.28,-d/2+1.87);
   b.ost(3.1,-d/2+1.6,.34,.32);
   for(let i=0;i<3;i++)sedia(b,-2.6+i*.85,3.4,Math.PI,0x3c8a5a);
   b.ost(-1.75,3.4,1.35,.3);
   pianta(b,3.2,3.5,.9)}
  b.commesso={x:-.6,z:-d/2+.9,dir:-Math.PI/2};
  b.clienti=par?[[-1.65,-.7],[1.25,1.55],[.6,-2.2]]:[[-2.2,-.4],[2.2,-1.6],[.8,2.4],[-1.2,2.55]];
  b.usaPunti=[{x:0,z:-d/2+2.6,r:1.7,azione:'compra',
    testo:par?'prenota un taglio':'chiedi al banco'}];
  b.percorso=[[0,2.4],[0,-d/2+2.7]];
  b.frase=par?'Specchi, poltrone e lavatesta.':'Scaffali bianchi e croce verde.';
 }

 // 5) NEGOZIO: abbigliamento / ceramiche / elettronica / cartoleria / ferramenta / armeria
 function localeNegozio(b){const{w,d,tipo}=b;
  const conf={ABBIGLIAMENTO:{muro:0xf0e6da,zoc:0x9a6a7a,vet:'abbigliamento'},
   CERAMICHE:{muro:0xece4d4,zoc:0xb06a4e,vet:'ceramiche'},
   ELETTRONICA:{muro:0xdfe6ec,zoc:0x3c5e7a,vet:'elettronica'},
   CARTOLERIA:{muro:0xf2ecd8,zoc:0xc9a227,vet:'cartoleria'},
   FERRAMENTA:{muro:0xe4e0d4,zoc:0x8a5a34,vet:'ferramenta'},
   ARMERIA:{muro:0xe2ddce,zoc:0x4e5e46,vet:'armeria'},
   NEGOZIO:{muro:0xeee6d8,zoc:0x7a6248,vet:'negozio'}}[tipo];
  guscio(b,{pav:tipo==='ABBIGLIAMENTO'||tipo==='CERAMICHE'?'legno':'piastrelle',
   pavTinta:0xa8895e,muro:conf.muro,soffitto:0xeee4cc,zoccolo:conf.zoc,
   trave:0x7a6248,stileIns:tipo==='CERAMICHE'?'ceramica':'smalto',vetTipo:conf.vet});
  const vestito=(x,y,z,c,ry)=>{ // capo appeso: spalle, corpo, maniche
   b.CY('sol',0x8a929a,.012,.012,.4,x,y+.02,z,ry,0,Math.PI/2,5);
   const[bx,bz]=b.off(x,z,0,.02,ry);
   b.B('sol',c,.42,.78,.09,bx,y-.42,bz,ry,0,0,0);
   for(const s of[-1,1]){const[mx,mz]=b.off(x,z,s*.27,.02,ry);
    b.B('sol',new THREE.Color(c).multiplyScalar(.85).getHex(),.11,.52,.08,mx,y-.3,mz,ry,0,s*.22)}};
  const vaso=(x,y,z,c,s=1)=>{b.CY('sol',c,.09*s,.13*s,.3*s,x,y+.15*s,z,0,0,0,9);
   b.CY('sol',c,.11*s,.085*s,.1*s,x,y+.34*s,z,0,0,0,9);
   b.CY('bas',0xf2ead2,.115*s,.115*s,.03*s,x,y+.22*s,z,0,0,0,9)};
  const attrezzo=(x,y,z,ry,i)=>{const[lx,lz]=b.off(x,z,0,.03,ry);
   if(i%4===0){b.B('sol',0xc9a227,.05,.34,.03,lx,y,lz,ry,0,.2);
    b.B('sol',0x8a929a,.16,.07,.045,lx,y+.19,lz,ry,0,.2)}        // martello
   else if(i%4===1){b.CY('sol',0xb0503c,.035,.035,.16,lx,y-.08,lz,0,0,.15,6);
    b.CY('sol',0xb9bec4,.012,.012,.2,lx+.03,y+.1,lz,0,0,.15,5)} // cacciavite
   else if(i%4===2){b.B('sol',0x8a929a,.05,.36,.025,lx,y,lz,ry,0,-.15);
    b.CY('sol',0x8a929a,.055,.055,.03,lx-.03,y+.2,lz,0,Math.PI/2,0,8)} // chiave
   else{b.B('sol',0xd4762e,.2,.16,.06,lx,y,lz,ry);               // trapano stilizzato
    b.CY('sol',0x2c2f33,.02,.02,.14,lx+.16,y+.03,lz,0,0,Math.PI/2,6)}};
  const riempiTipo=(y,at,ry)=>{const r=rng(y*167|0);
   if(tipo==='ABBIGLIAMENTO'){const n=Math.round(8*b.q)+4;
    for(let i=0;i<n;i++){const[x,z]=at(-1.9+i*3.8/Math.max(1,n-1));
     vestito(x,y+.62,z,PAL[(r()*10)|0],ry)}}
   else if(tipo==='CERAMICHE'){const n=Math.round(9*b.q)+4;
    for(let i=0;i<n;i++){const[x,z]=at(-1.9+i*3.8/Math.max(1,n-1));
     if(i%3===2){b.CY('sol',PAL[i%10],.16,.16,.03,x,y+.17,z,ry,Math.PI/2-.25,0,11);
      b.CY('bas',0xf6efdc,.11,.11,.035,x,y+.17,z+.01,ry,Math.PI/2-.25,0,11)}
     else vaso(x,y,z,[0xb06a4e,0x5d7d99,0x7d9271,0xc9a86a,0xa85a6a][(r()*5)|0],.85+r()*.4)}}
   else if(tipo==='ELETTRONICA'){const n=Math.round(7*b.q)+3;
    for(let i=0;i<n;i++){const[x,z]=at(-1.9+i*3.8/Math.max(1,n-1));
     scatola(b,x,y,z,.34,.26,.24,[0x2c3a46,0xe8ecec,0x3c5e7a][i%3],ry);
     const[sx,sz]=b.off(x,z,0,.13,ry);
     b.B('bas',[0x6ec4e8,0x9fd4a8,0xf2c94c][i%3],.24,.15,.01,sx,y+.14,sz,ry)}}
   else if(tipo==='CARTOLERIA'){const n=Math.round(14*b.q)+6;
    for(let i=0;i<n;i++){const[x,z]=at(-1.95+i*3.9/Math.max(1,n-1));
     b.B('sol',PAL[(r()*10)|0],.06,.3+r()*.1,.22,x,y+.16,z,ry,0,(r()-.5)*.1);
     b.B('bas',0xf6efdc,.065,.05,.2,x,y+.3,z,ry)}}
   else if(tipo==='FERRAMENTA'){const n=Math.round(10*b.q)+5;
    for(let i=0;i<n;i++){const[x,z]=at(-1.9+i*3.8/Math.max(1,n-1));
     if(i%3===2)barattolo(b,x,y,z,PAL[i%10],1.5);
     else attrezzo(x,y+.24,z,ry,i)}}
   else{const n=Math.round(8*b.q)+4; // armeria / generico: scatole e accessori
    for(let i=0;i<n;i++){const[x,z]=at(-1.9+i*3.8/Math.max(1,n-1));
     scatola(b,x,y,z,.3,.2,.18,[0x4e5e46,0x6e5138,0x3c4048][i%3],ry)}}};
  // scaffali/espositori laterali
  for(const s of[-1,1]){
   if(tipo==='ABBIGLIAMENTO'){ // stender con barra
    const x=s*(w/2-.75);
    for(const dz of[-2.1,2.1])b.CY('sol',0x8a929a,.035,.035,1.75,x,.88,-.8+dz,0,0,0,7);
    b.CY('sol',0xb9bec4,.025,.025,4.3,x,1.72,-.8,0,Math.PI/2,0,7);
    const r=rng(s*31+7);const n=Math.round(13*b.q)+6;
    for(let i=0;i<n;i++)vestito(x,1.7,-2.75+i*3.9/Math.max(1,n-1),PAL[(r()*10)|0],s<0?Math.PI/2:-Math.PI/2);
    b.ost(x,-.8,.4,2.2)}
   else{scaffale(b,s*(w/2-.42),-.8,4.4,s<0?Math.PI/2:-Math.PI/2,
     tipo==='CARTOLERIA'?4:3,conf.zoc,riempiTipo,2.3);
    b.ost(s*(w/2-.42),-.8,.3,2.25)}}
  // espositori centrali + manichini / vetrine chiuse a chiave
  if(tipo==='ABBIGLIAMENTO'){
   for(const[x,z,c]of[[-1.9,1.6,0xb0503c],[1.9,1.6,0x3c6e8a],[0,-2.6,0x6e8a3c]]){
    b.CY('sol',0x2c2f33,.3,.34,.06,x,.03,z,0,0,0,10);
    b.CY('sol',0x8a929a,.03,.03,.75,x,.42,z,0,0,0,6);
    b.CY('sol',c,.17,.24,.62,x,1.12,z,0,0,0,10);                  // busto manichino
    b.SP('sol',c,.2,x,1.42,z,1.25,.55,.7);                        // spalle
    b.CY('sol',0xd9c4ae,.045,.05,.12,x,1.58,z,0,0,0,7);
    b.SP('sol',0xd9c4ae,.105,x,1.74,z,.92,1.08,.95);              // testa
    b.B('sol',new THREE.Color(c).multiplyScalar(.7).getHex(),.4,.1,.3,x,.82,z);
    b.ost(x,z,.36,.32)}
   banco(b,0,-d/2+1.6,4.2,0,conf.zoc);
   for(let i=0;i<4;i++)b.B('sol',PAL[i*2+1],.55,.12,.4,-1.4+i*.75,1.18,-d/2+1.6,0,0,(i%2)*.05);
  }else if(tipo==='ARMERIA'||tipo==='ELETTRONICA'){
   for(const[x,z]of[[-2.2,.8],[2.2,.8]]){ // vetrina chiusa a chiave
    b.B('sol',0x3c3430,1.9,.85,.7,x,.43,z,0,0,0,0);
    b.B('vet',0xa8c8d8,1.9,.75,.7,x,1.24,z);
    b.B('sol',0x2c2f33,1.98,.07,.78,x,1.65,z);
    b.CY('sol',0xc9a227,.035,.035,.05,x,.95,z+.37,0,Math.PI/2,0,8); // serratura
    for(let i=0;i<4;i++){const ix=x-.66+i*.44;
     if(tipo==='ARMERIA'){b.B('sol',0x6e5138,.09,.09,.55,ix,1.05,z,0,0,0);
      b.CY('sol',0x2c2f33,.022,.022,.5,ix,1.12,z-.28,0,Math.PI/2,0,6)}
     else{b.B('sol',0x2c3a46,.26,.16,.05,ix,1.1,z,0,-.3);
      b.B('bas',0x6ec4e8,.22,.12,.055,ix,1.11,z+.01,0,-.3)}}
    b.ost(x,z,1.0,.42)}
   banco(b,0,-d/2+1.6,4.6,0,conf.zoc);
   if(tipo==='ARMERIA'){ // rastrelliera fondo dietro banco
    b.B('sol',0x4e4234,3.6,1.7,.12,0,1.55,-d/2+.35);
    for(let i=0;i<6;i++){const x=-1.45+i*.58;
     b.B('sol',0x6e5138,.09,.95,.07,x,1.35,-d/2+.46,0,0,.06);
     b.CY('sol',0x2c2f33,.02,.02,.85,x+.03,1.95,-d/2+.46,0,0,.06,6)}}
  }else{
   for(const[x,z]of[[-2.1,.9],[2.1,.9]]){
    b.B('sol',conf.zoc,2.0,.8,.85,x,.4,z,0,0,0,0);
    b.B('sol',0xe8e0cc,2.1,.06,.95,x,.83,z);
    for(let i=0;i<5;i++){const ix=x-.76+i*.38;
     if(tipo==='CERAMICHE')vaso(ix,.86,z+(i%2)*.3-.15,PAL[i*2],1.05);
     else if(tipo==='CARTOLERIA'){b.B('sol',PAL[i*2],.3,.06+i*.02,.42,ix,.9,z);
      b.B('bas',0xf6efdc,.26,.02,.36,ix,.94+i*.02,z)}
     else if(tipo==='FERRAMENTA')attrezzo(ix,1.05,z,0,i+1);
     else scatola(b,ix,.86,z,.3,.22,.24,PAL[i*2])}
    b.ost(x,z,1.08,.5)}
   banco(b,0,-d/2+1.6,4.6,0,conf.zoc)}
  cassa(b,1.7,1.12,-d/2+1.6);
  // negozio aeroporto montato come angolo fondo destra (solo generico/elettronica)
  if(tipo==='NEGOZIO'||tipo==='ELETTRONICA'){
   b.monta(AERO.negozio,3.35,-d/2+2.15,0,.58);b.ost(3.35,-d/2+2.15,1.8,1.4)}
  pianta(b,-w/2+.7,4.4,.9);pianta(b,w/2-.7,4.4,.8);
  b.commesso={x:-.8,z:-d/2+.9,dir:-Math.PI/2};
  b.clienti=[[-2.6,-2.2],[2.65,-1.75],[-1.4,2.9],[1.5,3.1]];
  b.usaPunti=[{x:0,z:-d/2+2.6,r:1.7,azione:'compra',testo:'compra alla cassa'}];
  b.percorso=[[0,3.0],[.95,-.6],[.7,-d/2+2.7]];
  b.frase={ABBIGLIAMENTO:'Stender, manichini e camerini in fondo.',
   CERAMICHE:'Vasi, piatti e ceramiche dipinte a mano.',
   ELETTRONICA:'Telefoni e accessori in vetrina chiusa.',
   CARTOLERIA:'Quaderni, penne e materiale per la scuola.',
   FERRAMENTA:'Attrezzi, vernici e minuteria.',
   ARMERIA:'Vetrine chiuse a chiave, vendita regolata.',
   NEGOZIO:'Espositori e scaffali pieni.'}[tipo];
 }

 // 6) OFFICINA
 function localeOfficina(b){const{w,d}=b;
  guscio(b,{pav:'cemento',pavTinta:0x8f8c84,muro:0xd8d4c4,soffitto:0xcac4b2,
   zoccolo:0x546e7a,trave:0x4a4e54,stileIns:'ferro battuto',vetTipo:'officina'});
  // macchie olio sul pavimento
  const r=b.r;
  for(let i=0;i<9;i++){const x=(r()-.5)*(w-3.5),z=-3.5+r()*6.5;
   b.CY('sol',0x4a4740,.22+r()*.34,.26+r()*.34,.012,x,.025,z,0,0,0,11);
   b.CY('sol',0x45423c,.12+r()*.18,.14+r()*.18,.014,x+.25,.026,z+.16,0,0,0,9)}
  // ponte sollevatore con auto sollevata (centro sinistra)
  const px=-2.6,pz=-1.6;
  for(const s of[-1,1]){b.B('sol',0x2e6e8a,.42,3.1,.55,px+s*1.75,1.55,pz,0,0,0,0);
   b.B('sol',0x245a72,.5,.18,.8,px+s*1.75,.09,pz);
   b.B('sol',0xf2c94c,.44,.22,.57,px+s*1.75,2.9,pz);
   for(const dz of[-.85,.85])b.B('sol',0xf2c94c,1.15,.09,.16,px+s*1.15,1.02,pz+dz,0,0,s*.06);
   b.ost(px+s*1.75,pz,.3,.4)}
  {const ay=1.55; // auto sollevata
   b.B('sol',0x8a3b34,1.78,.55,4.1,px,ay,pz,0,0,0,0);
   b.B('sol',0x9a4640,1.62,.5,2.1,px,ay+.5,pz-.15);
   b.B('bas',0x9fc0d4,1.64,.34,1.95,px,ay+.52,pz-.15);
   b.B('sol',0x2c2f33,1.8,.16,.3,px,ay-.22,pz+2.0);b.B('sol',0x2c2f33,1.8,.16,.3,px,ay-.22,pz-2.0);
   b.B('bas',0xfff0c8,.34,.14,.05,px-.58,ay+.08,pz+2.06);b.B('bas',0xfff0c8,.34,.14,.05,px+.58,ay+.08,pz+2.06);
   b.B('bas',0xb03030,.34,.12,.05,px-.58,ay+.08,pz-2.06);b.B('bas',0xb03030,.34,.12,.05,px+.58,ay+.08,pz-2.06);
   for(const dx of[-.82,.82])for(const dz of[-1.35,1.35]){
    b.CY('sol',0x1e2023,.33,.33,.22,px+dx,ay-.42,pz+dz,0,0,Math.PI/2,12);
    b.CY('sol',0xb9bec4,.17,.17,.24,px+dx,ay-.42,pz+dz,0,0,Math.PI/2,9)}
   b.B('sol',0x3c4048,1.3,.22,2.6,px,ay-.38,pz);                 // sottoscocca
   b.CY('sol',0x8a929a,.06,.06,2.2,px+.45,ay-.5,pz+.4,0,Math.PI/2,0,7)} // scarico
  b.ost(px,pz,1.0,2.15);
  // banco lavoro parete destra con attrezzi a parete
  banco(b,w/2-1.0,-2.2,4.4,-Math.PI/2,0x546e7a,0x8a6a4a);
  b.B('sol',0x6a5a44,.06,1.5,4.4,w/2-.12,2.05,-2.2);             // pannello forato
  for(let i=0;i<14;i++){const z=-4.1+i*.3,y=1.6+((i*7)%3)*.42;
   b.B('sol',PAL[i%10],.05,.3,.06,w/2-.2,y,z,0,0,(i%3-1)*.18);
   b.B('sol',0xb9bec4,.05,.12,.1,w/2-.2,y+.2,z)}
  for(let i=0;i<6;i++)scatola(b,w/2-1.0,1.12,-3.9+i*.68,.34,.2,.4,PAL[i*2],-Math.PI/2);
  b.CY('sol',0xb0503c,.16,.16,.5,w/2-1.05,1.37,-.6,0,0,0,9);     // morsa/olio
  // pneumatici impilati e scaffale ricambi sinistra
  for(const[x,z,n]of[[-w/2+1.0,2.2,4],[-w/2+1.0,3.35,3],[w/2-1.0,2.6,4]]){
   for(let i=0;i<n;i++){b.CY('sol',0x24262a,.36,.36,.24,x,.13+i*.25,z,0,0,0,13);
    b.CY('sol',0x4a4e54,.17,.17,.25,x,.13+i*.25,z,0,0,0,10)}
   b.ost(x,z,.42,.42)}
  scaffale(b,-w/2+.42,-4.4,3.6,Math.PI/2,4,0x546e7a,(y,at,ry)=>{
   for(let i=0;i<6;i++){const[x,z]=at(-1.5+i*.6);
    if(i%3===2)barattolo(b,x,y,z,PAL[i%10],1.6);
    else scatola(b,x,y,z,.42,.3,.34,[0x8a6a4a,0x546e7a,0xb0503c][i%3],ry)}},2.4);
  b.ost(-w/2+.42,-4.4,.3,1.85);
  // banco accettazione + attesa
  banco(b,2.6,-d/2+1.6,3.4,0,0x2e6e8a);cassa(b,3.6,1.12,-d/2+1.6);
  b.B('bas',0x9fd4a8,.5,.34,.03,1.8,1.42,-d/2+1.42,0,-.2);
  for(let i=0;i<3;i++)sedia(b,4.6,4.6-i*.85,-Math.PI/2,0x546e7a);
  b.ost(4.6,3.75,.3,1.3);
  // compressore, carrello attrezzi, fusti olio
  b.CY('sol',0xb0503c,.42,.42,1.25,3.4,.5,1.8,0,0,Math.PI/2,11);
  b.B('sol',0x3c4048,.5,.3,.4,3.4,1.05,1.8);b.ost(3.4,1.8,.75,.5);
  b.B('sol',0xb03030,.75,.95,.5,.6,.55,2.6,0,0,0,0);
  for(let i=0;i<3;i++)b.B('sol',0x8a929a,.68,.05,.44,.6,.32+i*.3,2.6);
  for(const dx of[-.3,.3])for(const dz of[-.18,.18])
   b.CY('sol',0x24262a,.07,.07,.05,.6+dx,.07,2.6+dz,0,0,Math.PI/2,8);
  b.ost(.6,2.6,.45,.32);
  for(let i=0;i<3;i++){const x=-4.6+i*.75;
   b.CY('sol',[0x2e6e8a,0x546e7a,0x8a5a34][i],.3,.3,.9,x,.45,-d/2+.75,0,0,0,11);
   b.CY('sol',0x2c2f33,.31,.31,.06,x,.93,-d/2+.75,0,0,0,11);b.ost(x,-d/2+.75,.35,.35)}
  // insegna servizi e calendario
  b.B('bas',0xf2ead2,.03,.85,.62,w/2-.1,2.2,1.2);
  b.B('sol',0xb0503c,.035,.2,.54,w/2-.11,2.5,1.2);
  b.commesso={x:1.6,z:-d/2+.9,dir:-Math.PI/2};
  b.clienti=[[2.6,-d/2+2.7],[4.1,3.8],[.2,-3.4]];
  b.usaPunti=[{x:2.6,z:-d/2+2.6,r:1.7,azione:'compra',testo:'parla con il meccanico'}];
  b.percorso=[[0,3.4],[1.4,-.5],[2.2,-3.6],[2.6,-d/2+2.7]];
  b.frase='Ponte sollevatore, attrezzi e pneumatici.';
 }

 // 7) BANCA / POSTE
 function localeBanca(b){const{w,d}=b,poste=b.tipo==='POSTE';
  guscio(b,{pav:'piastrelle',pavTinta:poste?0xd8c49a:0xb8c0c8,muro:poste?0xf2e8d2:0xe2e8ec,
   soffitto:0xf2eee2,zoccolo:poste?0xc9a227:0x2e4a66,trave:0xd8d2c4,
   stileIns:poste?'smalto':'marmo',vetTipo:poste?'poste':'banca'});
  // sportelli vetro sul fondo (biglietteria gemini montata a sinistra)
  b.monta(STAZ.biglietteria,-3.1,-d/2+1.15,0);b.ost(-3.1,-d/2+1.15,2.3,.75);
  for(let i=0;i<2;i++){const x=.4+i*2.6;
   banco(b,x,-d/2+1.35,2.3,0,poste?0xc9a86a:0x2e4a66);
   b.B('vet',0xa8c8d8,2.3,1.05,.04,x,1.68,-d/2+1.62);
   b.B('sol',0x8a929a,2.34,.07,.07,x,2.23,-d/2+1.62);
   for(const dx of[-1.12,1.12])b.B('sol',0x8a929a,.07,1.1,.07,x+dx,1.68,-d/2+1.62);
   b.B('sol',0x2c2f33,.62,.3,.03,x,1.28,-d/2+1.66);              // feritoia documenti
   b.B('bas',poste?0xf2c94c:0x6ec4e8,.8,.34,.03,x,2.5,-d/2+.14);
   b.B('sol',0x2c2f33,.5,.07,.035,x,2.5,-d/2+.16);
   cassa(b,x+.72,1.12,-d/2+1.3);
   for(let k=0;k<3;k++)b.B('bas',0xf6efdc,.3,.015,.42,x-.6+k*.34,1.13+k*.004,-d/2+1.42,0,0,k*.15)}
  // coda con cordoni
  const cordone=(x0,z0,x1,z1)=>{const n=15;
   for(let i=0;i<n;i++){const t=i/(n-1),x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;
    const sag=Math.sin(t*Math.PI)*-.14;
    b.SP('sol',poste?0xc9a227:0x7a2e3c,.052,x,.92+sag,z,1.7,.85,.85)}
   b.ost((x0+x1)/2,(z0+z1)/2,Math.max(Math.abs(x1-x0)/2,.09),Math.max(Math.abs(z1-z0)/2,.09));
   for(const[x,z]of[[x0,z0],[x1,z1]]){b.CY('sol',0xb9bec4,.035,.035,.92,x,.46,z,0,0,0,7);
    b.SP('sol',0xc9a227,.06,x,.96,z);b.CY('sol',0x8a929a,.19,.22,.04,x,.02,z,0,0,0,10);
    b.ost(x,z,.2,.2)}};
  cordone(-2.2,-1.4,2.2,-1.4);cordone(-2.2,.9,2.2,.9);
  cordone(-2.2,-1.4,-2.2,.9);
  // bancomat parete destra, cassaforte fondo, distributore numeri
  {const x=w/2-.55,z=-.6;
   b.B('sol',0x3c4a56,.75,1.75,.95,x,.88,z,0,0,0,0);
   b.B('bas',0x6ec4e8,.04,.52,.62,x-.4,1.32,z);
   b.B('bas',0xf6efdc,.04,.1,.3,x-.4,.92,z-.14);
   b.B('sol',0x2c2f33,.04,.06,.34,x-.4,.78,z+.12);
   for(let i=0;i<3;i++)b.B('bas',0xf2c94c,.03,.05,.05,x-.4,1.06-i*.1,z+.3);
   b.ost(x,z,.45,.55)}
  {const x=-w/2+.85,z=-d/2+.8; // cassaforte
   b.B('sol',0x3a4048,1.35,1.9,1.0,x,.95,z,0,0,0,0);
   b.CY('sol',0x4a525c,.52,.52,.1,x,1.05,z+.52,0,Math.PI/2,0,16);
   b.CY('sol',0xc9a227,.16,.16,.14,x,1.05,z+.56,0,Math.PI/2,0,10);
   for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;
    b.B('sol',0xc9a227,.05,.3,.05,x+Math.cos(a)*.16,1.05+Math.sin(a)*.16,z+.62,0,0,a)}
   b.B('bas',0xf2c94c,.4,.14,.03,x,1.72,z+.52);b.ost(x,z,.75,.58)}
  {const x=3.4,z=2.2; // totem numeri
   b.CY('sol',0x8a929a,.04,.04,1.25,x,.63,z,0,0,0,7);
   b.B('sol',poste?0xc9a227:0x2e4a66,.5,.62,.12,x,1.5,z,0,-.15);
   b.B('bas',0xf6efdc,.36,.4,.03,x,1.56,z+.07,0,-.15);
   b.B('sol',0xb03030,.24,.09,.035,x,1.66,z+.08,0,-.15);b.ost(x,z,.3,.3)}
  // sedie attesa e tavolino moduli / pacchi poste
  for(let i=0;i<4;i++)sedia(b,-3.6+i*.85,3.6,Math.PI,poste?0xc9a86a:0x2e4a66);
  b.ost(-2.3,3.6,1.75,.3);
  tavolino(b,3.5,3.7,0xd8d2c4,.5);
  for(let i=0;i<3;i++)b.B('bas',0xf6efdc,.3,.015,.42,3.35+i*.16,.78,3.6+i*.1,0,0,i*.3);
  if(poste)for(let i=0;i<4;i++){const x=-4.2+(i%2)*.85,z=-2.6+((i/2)|0)*.75;
   b.B('sol',0xb98a5e,.75,.5,.62,x,.26,z,i*.2,0,0,0);
   b.B('bas',0xf6efdc,.3,.02,.2,x,.52,z,i*.2);b.ost(x,z,.46,.4)}
  else{ // piante e quadro corsi
   pianta(b,-4.2,-2.6,.78);pianta(b,4.2,-3.4,.7);
   b.B('sol',0x2c2f33,.06,1.1,1.7,-w/2+.1,2.1,.6);
   b.B('bas',0x1e3a2e,.03,.96,1.56,-w/2+.15,2.1,.6);
   for(let i=0;i<5;i++)b.B('bas',i%2?0x9fd4a8:0xf2c94c,.035,.05,1.1-(i%3)*.28,-w/2+.17,2.42-i*.17,.42)}
  b.commesso={x:.4,z:-d/2+.75,dir:-Math.PI/2};
  b.clienti=[[-.8,-2.3],[.9,-2.3],[-2.8,3.0],[3.4,1.2]];
  b.usaPunti=[{x:.4,z:-d/2+2.45,r:1.6,azione:'compra',
    testo:poste?'vai allo sportello':'vai allo sportello'},
   {x:w/2-1.35,z:-.6,r:1.1,azione:'info',testo:'usa il bancomat',
    msg:'Bancomat: inserisci la carta e digita il PIN.'}];
  b.percorso=[[0,3.0],[2.75,1.7],[3.3,-.2],[2.9,-2.6],[.4,-d/2+2.5]];
  b.frase=poste?'Sportelli, pacchi e coda con i numeri.':'Sportelli vetro, bancomat e cassaforte.';
 }

 // 8) CASERMA / PRONTO SOCCORSO (distinti)
 function divisorio(b,x0,z0,x1,z1,portaA,alt=3.0){ // parete interna con vano porta
  const dx=x1-x0,dz=z1-z0,lung=Math.hypot(dx,dz),ry=Math.atan2(dx,dz)+Math.PI/2;
  const mx=(x0+x1)/2,mz=(z0+z1)/2;
  // due tratti + architrave; portaA = distanza del centro porta da (x0,z0)
  const tratti=[[0,portaA-.55],[portaA+.55,lung]];
  for(const[a,bb]of tratti){if(bb-a<.05)continue;const t=(a+bb)/2;
   const cx=x0+dx*t/lung,cz=z0+dz*t/lung;
   b.B('sol',0xe6ddc8,bb-a,alt,.16,cx,alt/2,cz,ry,0,0,0);
   b.B('sol',b.colore,bb-a,.09,.2,cx,1.09,cz,ry);
   b.ost(cx,cz,Math.abs(Math.cos(ry))*(bb-a)/2+.1,Math.abs(Math.sin(ry))*(bb-a)/2+.1)}
  const px=x0+dx*portaA/lung,pz=z0+dz*portaA/lung;
  b.B('sol',0xe6ddc8,1.1,alt-2.12,.16,px,(alt+2.12)/2,pz,ry);
  return{x:px,z:pz,ry};
 }
 function portaInterna(b,x,z,ry,c,bloccabile=false){
  const piv=new THREE.Group();piv.position.set(x-Math.cos(ry)*.52,0,z+Math.sin(ry)*.52);
  piv.rotation.y=ry;b.gruppo.add(piv);
  const L2=[];const add=(g,col,px,py,pz)=>{g.translate(px,py,pz);L2.push(b.colora(g,col))};
  add(new THREE.BoxGeometry(1.04,2.1,.06),c,.52,1.05,0);
  add(new THREE.BoxGeometry(.7,.8,.075),0xbcd4de,.52,1.5,0);
  add(new THREE.SphereGeometry(.045,8,6),0xc9a227,.92,1.02,-.08);
  const m=new THREE.Mesh(mergeGeometries(L2),b.vl);segna(m);piv.add(m);
  const p={piv,x,z,ap:0,verso:1.8,baseRy:ry,bloccabile};
  b.porte.push(p);
  if(bloccabile){const o=[x,z,Math.abs(Math.cos(ry))*.55+.06,Math.abs(Math.sin(ry))*.55+.06];
   b.dynOst.push({ost:o,porta:p});}
  return p;
 }
 function scrivania(b,x,z,ry,c=0x8a6a4a){b.LB('sol',c,x,z,ry,0,.74,0,1.6,.06,.8);
  for(const dx of[-.72,.72])b.LB('sol',new THREE.Color(c).multiplyScalar(.8).getHex(),x,z,ry,dx,.37,0,.5,.74,.72,0);
  b.LB('sol',0x2c2f33,x,z,ry,-.35,1.05,-.18,.55,.36,.04);        // monitor
  b.LB('bas',0x9fc4e2,x,z,ry,-.35,1.05,-.155,.5,.31,.02);
  b.LB('sol',0x3c4048,x,z,ry,-.35,.79,.12,.48,.03,.18);         // tastiera
  b.LB('bas',0xf6efdc,x,z,ry,.42,.78,.08,.3,.015,.42);
  b.LB('sol',0xb0503c,x,z,ry,.62,.83,-.2,.09,.12,.09);
  b.ostR(x,z,ry,.85,.46);
  const[sx,sz]=b.off(x,z,0,-.75,ry);sedia(b,sx,sz,ry,0x3c4048);b.ost(sx,sz,.3,.3)}
 function localePubblici(b){const{w,d}=b,ps=b.tipo==='PRONTO SOCCORSO';
  guscio(b,{pav:'piastrelle',pavTinta:ps?0xbccfc8:0xb8b0a0,muro:ps?0xe8f2ee:0xe9e2cc,
   soffitto:0xf2eee2,zoccolo:ps?0x2e7a8a:0x2e4a66,trave:0xd8d2c4,
   stileIns:'smalto',vetTipo:ps?'pronto soccorso':'caserma',insX:-2.6});
  if(ps){b.B('bas',0xb03030,.3,.95,.09,3.4,2.5,-d/2+.14);
   b.B('bas',0xb03030,.95,.3,.09,3.4,2.5,-d/2+.14)}
  // divisorio: sinistra accoglienza/attesa, destra stanze (cella / visita)
  const divX=1.2;
  divisorio(b,divX,-d/2,divX,1.6,4.4);                            // porta corridoio z=-2.6
  if(ps)divisorio(b,divX,-1.4,w/2,-1.4,2.2);                       // sala visita (caserma: sbarre)
  // accoglienza: banco check-in aeroporto montato / banco
  b.monta(AERO.banco_checkin,-2.9,-d/2+1.7,0,.92);b.ost(-2.9,-d/2+1.7,1.65,.75);
  banco(b,.1,-d/2+1.55,1.9,0,ps?0x2e7a8a:0x2e4a66);cassa(b,.65,1.12,-d/2+1.55);
  // scrivanie / bacheca / attesa
  scrivania(b,-4.3,-2.6,Math.PI/2);scrivania(b,-4.3,-.4,Math.PI/2);
  if(!ps){ // bacheca avvisi
   b.B('sol',0x6e5138,.07,1.5,2.4,-w/2+.12,1.95,2.6);
   b.B('sol',0xc9b896,.04,1.36,2.26,-w/2+.16,1.95,2.6);
   for(let i=0;i<8;i++)b.B('bas',[0xf6efdc,0xf2e8c8,0xe8eef2][i%3],.02,.34,.44,
    -w/2+.19,2.32-((i/4)|0)*.72,1.85+(i%4)*.52,0,0,(i%3-1)*.05);
   // armadietti e rastrelliera divise
   for(let i=0;i<4;i++){const x=-4.9+i*.78;
    b.B('sol',0x546e7a,.72,1.95,.5,x,.98,4.9,0,0,0,0);
    b.B('sol',0x3c525e,.6,.5,.03,x,1.55,5.16);
    b.CY('sol',0xc9a227,.03,.03,.05,x+.24,1.02,5.17,0,Math.PI/2,0,7)}
   b.ost(-3.7,4.9,1.65,.32);
   scaffale(b,-1.2,-d/2+.45,2.6,0,3,0x8a7a62,riempiScatole(b,2.6,97),2.0);
   b.ost(-1.2,-d/2+.45,1.35,.32);
  }else{ // sala attesa sedie a file, distributore, poster salute
   for(let f=0;f<2;f++)for(let i=0;i<4;i++)
    sedia(b,-4.4+i*.85,2.2+f*1.35,Math.PI,0x2e7a8a);
   b.ost(-3.1,2.2,1.8,.3);b.ost(-3.1,3.55,1.8,.3);
   b.B('sol',0xb03030,.95,1.9,.75,-5.2,.95,-.2,0,0,0,0);         // distributore
   b.B('bas',0xc4dde8,.6,1.05,.04,-5.2,1.32,.19);
   for(let i=0;i<6;i++)b.IC('sol',PAL[i*2],.07,-5.42+(i%3)*.22,1.05+((i/3)|0)*.5,.22,.9);
   b.ost(-5.2,-.2,.55,.45);
   b.B('bas',0xe8f2ee,.03,1.15,.85,-w/2+.12,2.0,-3.4);
   b.B('sol',0xb03030,.035,.5,.16,-w/2+.14,2.25,-3.4);
   b.B('sol',0xb03030,.035,.16,.5,-w/2+.14,2.25,-3.4);
   for(let i=0;i<3;i++)b.B('sol',0x2e7a8a,.035,.06,.62,-w/2+.14,1.82-i*.16,-3.4)}
  // corridoio destra verso stanze
  b.B('sol',ps?0x2e7a8a:0x2e4a66,2.6,.025,7.5,3.1,.03,1.6);      // passatoia corridoio
  b.B('bas',0xf6efdc,1.5,.5,.03,3.1,2.55,1.72);
  b.B('sol',0x2c2f33,1.1,.08,.035,3.1,2.55,1.74);
  for(const dx of[-.6,.6])b.CY('sol',0x4a4e54,.015,.015,b.h-2.8,3.1+dx,(b.h+2.8)/2,1.72,0,0,0,5);
  if(!ps){ // CELLA fondo destra: sbarre, branda, porta apribile
   const cx0=divX,cx1=w/2,cz0=-d/2,cz1=-1.4;
   // fronte sbarre a z=cz1 con porta sbarre
   for(let x=cx0+.25;x<cx1-.1;x+=.24){
    if(x>3.35&&x<4.45)continue;
    b.CY('sol',0x4a4e54,.028,.028,2.5,x,1.25,cz1,0,0,0,6)}
   b.B('sol',0x3c4048,cx1-cx0,.09,.09,(cx0+cx1)/2,2.52,cz1);
   b.B('sol',0x3c4048,cx1-cx0,.09,.09,(cx0+cx1)/2,.12,cz1);
   b.ost((cx0+3.35)/2,cz1,(3.35-cx0)/2,.12);b.ost((4.45+cx1)/2,cz1,(cx1-4.45)/2,.12);
   const piv=new THREE.Group();piv.position.set(3.35,0,cz1);b.gruppo.add(piv);
   {const L2=[];const add=(g,c,x,y,z)=>{g.translate(x,y,z);L2.push(b.colora(g,c))};
    for(let i=0;i<5;i++)add(new THREE.CylinderGeometry(.028,.028,2.4,6),0x4a4e54,.14+i*.22,1.3,0);
    add(new THREE.BoxGeometry(1.1,.09,.07),0x3c4048,.55,2.42,0);
    add(new THREE.BoxGeometry(1.1,.09,.07),0x3c4048,.55,.2,0);
    add(new THREE.BoxGeometry(.2,.3,.09),0x2c2f33,.95,1.15,0);   // serratura
    add(new THREE.SphereGeometry(.045,8,6),0xc9a227,.95,1.02,-.09);
    const m=new THREE.Mesh(mergeGeometries(L2),b.vl);segna(m);piv.add(m)}
   const portaCella={piv,x:3.9,z:cz1,ap:0,verso:-1.85,cella:true};
   b.porte.push(portaCella);
   b.dynOst.push({ost:[3.9,cz1,.58,.14],porta:portaCella});
   b.portaCella=portaCella;
   // branda, tavolino, lavandino, finestra sbarre
   b.B('sol',0x6a6e74,2.0,.12,.85,4.9,.5,-d/2+.75,0,0,0,0);
   b.B('sol',0x7a8a6a,1.95,.14,.8,4.9,.62,-d/2+.75);
   b.B('bas',0xf2ead2,.5,.13,.55,4.15,.72,-d/2+.75);
   b.B('sol',0x5d7d4c,1.1,.06,.82,5.35,.72,-d/2+.75);
   for(const dx of[-.9,.9])for(const dz of[-.35,.35])
    b.CY('sol',0x4a4e54,.035,.035,.5,4.9+dx,.25,-d/2+.75+dz,0,0,0,6);
   b.ost(4.9,-d/2+.75,1.05,.48);
   b.B('sol',0xd8dde2,.62,.5,.5,2.0,.62,-d/2+.55,0,0,0,0);
   b.SP('sol',0xf6f8f8,.24,2.0,.9,-d/2+.55,1,.4,.85);
   b.CY('sol',0xb9bec4,.022,.022,.26,2.0,1.05,-d/2+.38,0,0,.5,6);
   b.ost(2.0,-d/2+.55,.36,.3);
   tavolino(b,2.2,-3.2,0x8a929a,.4);sedia(b,2.2,-2.45,Math.PI,0x546e7a);
   b.B('bas',0x9fc4d4,1.15,1.0,.05,4.6,2.35,-d/2+.1);
   for(let i=0;i<5;i++)b.CY('sol',0x4a4e54,.024,.024,1.05,4.18+i*.21,2.35,-d/2+.14,0,0,0,6);
   b.B('sol',0x3c4048,1.3,.08,.08,4.6,2.9,-d/2+.14);
   // ufficio fronte destra: scrivanie
   scrivania(b,3.6,3.4,Math.PI);scrivania(b,5.0,5.2,-Math.PI/2);
   pianta(b,1.9,5.9,.9);
   b.puntoCella={x:3.9,z:-3.6};
   b.percorso=[[0,3.2],[-1.4,-4.1]];b.percorsoCella=[[2.4,2.5],[3.1,-.6],[3.9,-3.4]];
   b.usaPunti=[{x:-1.4,z:-d/2+2.85,r:1.8,azione:'compra',testo:'parla all\u2019accoglienza'}];
   b.commesso={x:-2.9,z:-d/2+.85,dir:-Math.PI/2};
   b.clienti=[[-2.2,-3.4],[3.6,2.2],[-1.6,3.4]];
   b.frase='Accoglienza, uffici e corridoio con la cella.';
  }else{ // SALA VISITA fondo destra: lettino, monitor, armadio medicinali
   const porta=portaInterna(b,3.4,-1.4,0,0x2e7a8a,true);
   b.portaVisita=porta;
   // lettino
   const lx=4.3,lz=-4.6;
   b.B('sol',0xd8dde2,.95,.16,2.15,lx,.78,lz,0,0,0,0);
   b.B('sol',0x9fc8d4,.88,.13,2.05,lx,.92,lz);
   b.B('bas',0xf6f8f8,.55,.13,.42,lx,1.02,lz-.78);
   b.B('sol',0x7ab8c4,.9,.1,.7,lx,1.0,lz-.72,0,.32);
   for(const dx of[-.4,.4])for(const dz of[-.95,.95])
    b.CY('sol',0x8a929a,.035,.035,.72,lx+dx,.36,lz+dz,0,0,0,6);
   b.B('sol',0xb9bec4,.8,.05,1.9,lx,.18,lz);
   b.ost(lx,lz,.55,1.12);
   b.puntoLettino={x:lx,z:lz,y:.98};
   // monitor con traccia ECG (animata: puntino che scorre)
   b.CY('sol',0x8a929a,.04,.04,1.35,5.35,.68,-5.6,0,0,0,7);
   b.CY('sol',0x6a6e74,.3,.34,.05,5.35,.03,-5.6,0,0,0,10);
   b.B('sol',0x2c2f33,.78,.56,.07,5.35,1.62,-5.6,0,0,0);
   b.B('bas',0x10241c,.68,.46,.03,5.35,1.62,-5.55);
   for(let i=0;i<9;i++){const ex=5.08+i*.068,ey=1.58+((i%4===2)?.16:(i%4===3)?-.07:0);
    b.B('bas',0x3ce88a,.055,.028,.035,ex,ey,-5.53,0,0,(i%4===2)?.7:0)}
   const punto=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),
    new THREE.MeshBasicMaterial({color:0x9dffc8,fog:false}));
   segna(punto);b.gruppo.add(punto);
   b.anim.push((dt,t)=>{const f=(t*.55)%1;
    punto.position.set(5.06+f*.58,1.58+((f*9%4)>1.8&&(f*9%4)<2.6?.15:0),-5.5)});
   b.ost(5.35,-5.6,.34,.3);
   // armadio medicinali vetro, carrello, paravento, lavandino
   scaffale(b,2.1,-d/2+.45,1.9,0,3,0xe8ecec,(y,at,ry)=>{
    for(let i=0;i<6;i++){const[x,z]=at(-.75+i*.3);
     scatola(b,x,y,z,.2,.24,.16,[0xe8f0ee,0xb8d8cc,0xf2d8d8][i%3],ry)}},2.15);
   b.B('vet',0xa8c8d8,1.9,1.9,.03,2.1,1.15,-d/2+.72);
   b.ost(2.1,-d/2+.45,1.0,.36);
   b.B('sol',0xd8dde2,.85,.75,.55,5.3,.5,-3.1,0,0,0,0);
   for(let i=0;i<3;i++)b.B('sol',0xb9bec4,.78,.04,.48,5.3,.32+i*.26,-3.1);
   for(let i=0;i<4;i++)barattolo(b,5.05+i*.17,.9,-3.1,PAL[i*2],.9);
   b.ost(5.3,-3.1,.5,.34);
   for(let i=0;i<3;i++){const px=1.85+(i%2)*.28,pz=-2.75-i*.78;
    b.B('sol',0x9fc8d4,.74,1.75,.04,px,.9,pz,Math.PI/2+(i-1)*.45,0,0,0);
    b.B('sol',0x8a929a,.78,.06,.06,px,1.8,pz,Math.PI/2+(i-1)*.45)}
   b.ost(1.95,-3.5,.42,1.3);
   b.B('sol',0xd8dde2,.7,.55,.55,5.45,.62,-d/2+.6,0,0,0,0);
   b.SP('sol',0xf6f8f8,.27,5.45,.92,-d/2+.6,1,.4,.85);
   b.ost(5.45,-d/2+.6,.4,.34);
   // ambulatorio fronte destra: scrivania e lettino secondario piccolo
   scrivania(b,4.2,3.6,Math.PI);
   pianta(b,2.0,5.9,.9);pianta(b,-5.3,5.6,.85);
   b.percorso=[[0,3.2],[-1.4,-4.1]];b.percorsoVisita=[[2.4,2.5],[3.1,-.6],[3.45,-2.6],[3.3,-3.8]];
   b.usaPunti=[{x:-1.4,z:-d/2+2.85,r:1.8,azione:'compra',testo:'parla all\u2019accettazione'}];
   b.commesso={x:-2.9,z:-d/2+.85,dir:-Math.PI/2};
   b.clienti=[[-3.6,1.4],[-2.2,2.9],[4.2,2.4]];
   b.frase='Accettazione, sala d\u2019attesa e sala visita.';
  }
 }

 const COSTRUTTORI=[localeBar,localeForno,localeAlimentari,localeFarmacia,
  localeNegozio,localeOfficina,localeBanca,localePubblici];
 const ACCENTI={BAR:0x6e4a2e,GELATERIA:0xd4768a,FORNO:0xa8643c,PIZZERIA:0xb0503c,
  ALIMENTARI:0x6e8a3c,MACELLERIA:0xa03c44,FIORI:0x5d7d4c,TABACCHI:0x546e9a,EDICOLA:0x3c6e8a,
  FARMACIA:0x3c8a5a,PARRUCCHIERE:0x9a6a8a,ABBIGLIAMENTO:0x9a6a7a,CERAMICHE:0xb06a4e,
  ELETTRONICA:0x3c5e7a,CARTOLERIA:0xc9a227,FERRAMENTA:0x8a5a34,ARMERIA:0x4e5e46,
  NEGOZIO:0x7a6248,OFFICINA:0x2e6e8a,BANCA:0x2e4a66,POSTE:0xc9a227,
  CASERMA:0x2e4a66,'PRONTO SOCCORSO':0x2e7a8a};

 function costruisciLocale(tipo,nome,colore){
  const gi=TIPO2G[tipo],cfg={...GRUPPI[gi],accento:ACCENTI[tipo]??0x7a6248};
  const b=creaBuilder(cfg,tipo,nome,colore);
  COSTRUTTORI[gi](b);
  for(const[k,mat]of[['sol',b.vl],['bas',b.vb],['vet',b.vetro]])
   if(b.liste[k].length){const m=new THREE.Mesh(mergeGeometries(b.liste[k]),mat);
    segna(m);b.gruppo.add(m)}
  b.gruppo.visible=false;G.add(b.gruppo);
  b.chiave=tipo+(lite?'|lite':'');
  return b;
 }
 function distruggi(b){
  b.gruppo.traverse(o=>{
   if(o.geometry)o.geometry.dispose();
   if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];
    for(const m of ms){if(m.map)m.map.dispose();m.dispose()}}});
  for(const t of b.texUsate||[])t.dispose();
  for(const t of b.texBase||[])t.dispose();
  G.remove(b.gruppo);
 }
 const cache=new Map(); // chiave -> locale, ordine LRU
 function ottieni(tipo,nome,colore){
  const chiave=tipo+(lite?'|lite':'');
  let b=cache.get(chiave);
  if(b){cache.delete(chiave);cache.set(chiave,b);
   if(nome&&nome!==b.nome){/* nome insegna resta quello della prima costruzione */}
   return b}
  b=costruisciLocale(tipo,nome,colore);
  cache.set(chiave,b);
  while(cache.size>3){const vecchia=cache.keys().next().value;
   if(vecchia===chiave)break;
   distruggi(cache.get(vecchia));cache.delete(vecchia)}
  return b;
 }

 // ---------- suoni generati leggeri ----------
 let AC=null,master=null,timerSuono=3;
 const audio=()=>{if(AC||S.muto||typeof window==='undefined')return;try{
   AC=new(window.AudioContext||window.webkitAudioContext)();
   master=AC.createGain();master.gain.value=.4;master.connect(AC.destination);
  }catch(e){AC=null}};
 const tono=(f0,f1,dur,vol=.1,tipo='sine',quando=0)=>{if(!AC||S.muto)return;try{
   const t=AC.currentTime+quando,o=AC.createOscillator(),g=AC.createGain();
   o.type=tipo;o.frequency.setValueAtTime(f0,t);
   o.frequency.exponentialRampToValueAtTime(Math.max(f1,1),t+dur);
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.015);
   g.gain.exponentialRampToValueAtTime(.0001,t+dur);
   o.connect(g);g.connect(master);o.start(t);o.stop(t+dur+.05)}catch(e){}};
 const rumore=(dur,vol,freq)=>{if(!AC||S.muto)return;try{
   const len=AC.sampleRate*dur,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);
   for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
   const src=AC.createBufferSource();src.buffer=buf;
   const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=freq;
   const g=AC.createGain();g.gain.value=vol;
   src.connect(f);f.connect(g);g.connect(master);src.start()}catch(e){}};
 const campanello=()=>{tono(1568,1568,.35,.05);tono(1175,1175,.5,.045,'sine',.14)};
 const suonoCompra=tipo=>{
  if(tipo==='BAR'||tipo==='GELATERIA'){rumore(.7,.05,900);tono(880,660,.18,.04,'triangle',.1)}
  else if(tipo==='OFFICINA'){tono(2200,1800,.07,.05,'square');tono(1700,1400,.07,.04,'square',.16)}
  else if(tipo==='PRONTO SOCCORSO')tono(1046,1046,.14,.05);
  else{tono(990,990,.1,.045);tono(1320,1320,.16,.04,'sine',.11)}}; // cassa
 const suoniAmbiente=(dt,tipo)=>{if(!AC)return;
  if(master)master.gain.value=S.muto?0:.4;
  timerSuono-=dt;if(timerSuono>0)return;
  if(tipo==='PRONTO SOCCORSO'){timerSuono=1.15;tono(1046,1046,.09,.028)}
  else if(tipo==='OFFICINA'){timerSuono=2.2+Math.random()*3;
   tono(1500+Math.random()*900,900,.06,.03,'square');
   if(Math.random()<.5)rumore(.25,.025,2400)}
  else if(tipo==='BAR'){timerSuono=5+Math.random()*5;rumore(.8,.02,700);
   tono(660,520,.15,.02,'triangle',.2)}
  else timerSuono=6};

 // ---------- persone: righe strati, niente pupazzi ----------
 let PERS=[],RIGHE=[];
 function preparaPersone(b){
  PERS=[];RIGHE=[];
  const r=rng(hash(b.tipo)+23);
  const nClienti=lite?Math.min(2,b.clienti.length):Math.min(b.clienti.length,1+(hash(b.tipo)%4));
  if(b.commesso)PERS.push({tipo:1+(hash(b.tipo)%9),clip:'parla',fase:r(),
   x:b.commesso.x,z:b.commesso.z,dir:b.commesso.dir,ancora:b.commesso,att:2+r()*3,commesso:true});
  for(let i=0;i<nClienti;i++){const p=b.clienti[i];
   PERS.push({tipo:1+((hash(b.tipo)+i*3)%9),clip:'fermo',fase:r(),
    x:p[0],z:p[1],dir:-Math.PI/2,ancora:{x:p[0],z:p[1]},att:r()*4,
    meta:null,vel:.55+r()*.3})}
  for(let i=0;i<PERS.length;i++)RIGHE.push([PERS[i].tipo,0,0,0,0,null,null,1]);
  scriviRighe();
 }
 function scriviRighe(){
  if(!L.F)return;
  L.F.strati=L.F.strati||{};
  PERS.forEach((p,i)=>{const r=RIGHE[i];if(!r)return;
   r[0]=p.tipo;r[1]=p.x;r[2]=-600;r[3]=-1500+p.z;r[4]=p.dir;
   r[5]=L.F.riga?L.F.riga(p.tipo,p.clip,p.fase):null;r[6]=null;r[7]=1});
  RIGHE.length=PERS.length;
  L.F.strati.interni=RIGHE;
 }
 function aggiornaPersone(dt,b){
  for(const p of PERS){
   p.fase=(p.fase+dt/(L.F&&L.F.durata?Math.max(L.F.durata(p.tipo,p.clip),.01):1))%1;
   if(p.commesso){p.clip=(Math.sin(p.fase*6.28)>.2)?'parla':'fermo';
    p.x=p.ancora.x+Math.sin(p.fase*12.56)*.16;continue}
   if(p.att>0){p.att-=dt;p.clip='fermo';continue}
   if(!p.meta){const a=(hash(b.tipo)+PERS.indexOf(p)*37)%628/100;
    p.meta={x:p.ancora.x+Math.cos(a)*.85,z:p.ancora.z+Math.sin(a)*.85};
    if(!libero(b,p.meta.x,p.meta.z,.24))p.meta={x:p.ancora.x,z:p.ancora.z}}
   const dx=p.meta.x-p.x,dz=p.meta.z-p.z,dist=Math.hypot(dx,dz);
   if(dist<.12){p.meta=null;p.att=2.5+((p.fase*97)%3);p.clip='fermo'}
   else{const nx=p.x+dx/dist*Math.min(dist,p.vel*dt),
         nz=p.z+dz/dist*Math.min(dist,p.vel*dt);
    const vicinoGiocatore=S.su&&Math.hypot(nx-S.su.x,nz-S.su.z)<.62;
    if(libero(b,nx,nz,.24)&&!vicinoGiocatore){p.x=nx;p.z=nz;p.clip='cammina';
     p.dir=Math.atan2(-dz,dx)}
    else{p.meta=null;p.att=1.2;p.clip='fermo'}}}
  scriviRighe();
 }

 // ---------- collisioni ----------
 function libero(b,x,z,r=.32,ox=null,oz=null){
  const hw=b.w/2,hd=b.d/2;
  const inPorta=Math.abs(x)<.58&&z>hd-.2&&z<hd+1.0;
  if(!inPorta&&(x<-hw+.18||x>hw-.18||z<-hd+.18||z>hd-.18))return false;
  for(const[a,bb,hx,hz]of b.ostacoli){const cx=clamp(x,a-hx,a+hx),cz=clamp(z,bb-hz,bb+hz);
   const d2=(x-cx)*(x-cx)+(z-cz)*(z-cz);
   if(d2<r*r){
    if(ox!==null){const px=clamp(ox,a-hx,a+hx),pz=clamp(oz,bb-hz,bb+hz);
     const o2=(ox-px)*(ox-px)+(oz-pz)*(oz-pz);
     if(o2<r*r&&o2<=d2+1e-6)continue} // dentro/vicino (lettino): lascia solo allontanarsi
    return false}}
  for(const d of b.dynOst){if(d.porta.ap>.55)continue;
   const[a,bb,hx,hz]=d.ost;const cx=clamp(x,a-hx,a+hx),cz=clamp(z,bb-hz,bb+hz);
   if((x-cx)*(x-cx)+(z-cz)*(z-cz)<r*r)return false}
  return true;
 }

 // ---------- stato e API ----------
 const S=L.interni={gruppo:G,su:null,muto:false,compra:null};
 let corrente=null,uscitaCorrente=null,tempo=0,portaSuonata=false;
 const sincronizza=()=>{const u=S.su;if(!u)return;
  io.x=u.x;io.z=-1500+u.z;io.y=-600+(u.y||0);io.yaw=L.cy;io.v=0;io.vy=0};
 const normalizzaTipo=t=>{let s=String(t??'').trim().toUpperCase()
   .replace(/\s+/g,' ');
  if(s==='NEGOZIO ABBIGLIAMENTO')s='ABBIGLIAMENTO';
  if(s==='PRONTO SOCCORSO'||s==='PRONTOSOCCORSO')s='PRONTO SOCCORSO';
  const gi=TIPO2G[s];
  if(gi===undefined||gi>=ATTIVI)return ATTIVI>=3?'ALIMENTARI':'BAR';
  return s};
 S.entra=(dati={})=>{
  if(S.su)return false;
  const tipo=normalizzaTipo(dati.tipo);
  const nome=dati.nome||(tipo.charAt(0)+tipo.slice(1).toLowerCase());
  const colore=typeof dati.colore==='number'?dati.colore:undefined;
  corrente=ottieni(tipo,nome,colore);
  uscitaCorrente=dati.uscita||{x:io.x,y:io.y,z:io.z,a:L.cy};
  corrente.gruppo.visible=true;G.visible=true;
  S.su={tipo,nome,x:0,z:corrente.d/2-1.05,y:0,gruppo:GRUPPI[TIPO2G[tipo]].id};
  L.cy=Math.PI/2;L.cp=-.04;portaSuonata=false;timerSuono=2.5;
  preparaPersone(corrente);
  audio();if(AC&&AC.state==='suspended')AC.resume();
  sincronizza();
  msg(nome,corrente.frase||'Benvenuto.',4);
  return true;
 };
 S.esci=()=>{
  if(!S.su)return false;
  const nome=S.su.nome;
  S.su=null;PERS=[];RIGHE=[];
  if(L.F&&L.F.strati)L.F.strati.interni=[];
  if(corrente)corrente.gruppo.visible=false;
  G.visible=false;
  if(master)master.gain.value=0;
  const u=uscitaCorrente;
  if(u){io.x=u.x;io.z=u.z;io.y=u.y??0;if(u.a!==undefined)L.cy=u.a}
  io.vy=0;corrente=null;uscitaCorrente=null;
  msg(nome,'Sei uscito in strada.',3);
  return true;
 };
 S.cella=()=>{
  if(S.su)S.esci();
  if(!S.entra({tipo:'CASERMA',nome:'Caserma',uscita:uscitaCorrente||{x:io.x,y:io.y,z:io.z,a:L.cy}}))return false;
  if(corrente.puntoCella){S.su.x=corrente.puntoCella.x;S.su.z=corrente.puntoCella.z;
   L.cy=-Math.PI/2;L.cp=-.04;S.su.carcere=true;sincronizza();
   msg('Sei in carcere',mob?'Tocca il pulsante per uscire subito, oppure vai verso le sbarre: la porta si apre da sola.':'Premi E per uscire subito, oppure vai verso le sbarre: la porta si apre da sola.',8)}
  return true;
 };
 S.lettino=()=>{
  if(S.su)S.esci();
  if(!S.entra({tipo:'PRONTO SOCCORSO',nome:'Pronto soccorso',uscita:uscitaCorrente||{x:io.x,y:io.y,z:io.z,a:L.cy}}))return false;
  if(corrente.puntoLettino){S.su.x=corrente.puntoLettino.x;S.su.z=corrente.puntoLettino.z;
   S.su.y=corrente.puntoLettino.y-.55;L.cy=-Math.PI/2;L.cp=.25;sincronizza();
   msg('Sala visita','Sei sul lettino: alzati e esci dalla porta quando vuoi.',4)}
  return true;
 };
 const puntoUso=()=>{if(!S.su||!corrente)return null;
  for(const p of corrente.usaPunti)
   if(Math.hypot(S.su.x-p.x,S.su.z-p.z)<p.r)return p;
  return null};
 const vicinoPorta=()=>S.su&&corrente&&Math.abs(S.su.x)<1.15&&S.su.z>corrente.d/2-1.25;
 S.usa=()=>{
  if(!S.su)return;audio();
  if(S.su.carcere||vicinoPorta())return S.esci();
  const p=puntoUso();if(!p)return;
  if(p.azione==='compra'){
   suonoCompra(S.su.tipo);
   if(typeof S.compra==='function')S.compra(S.su.tipo,S.su.nome);
   else msg(S.su.nome,'Il commesso ti accoglie al bancone.',3);
  }else{tono(880,660,.12,.05);msg(S.su.nome,p.msg||'Fatto.',3.5)}
 };
 S.testo=()=>{
  if(!S.su)return'';
  const e=mob?'':'E: ';
  if(S.su.carcere)return e+'esci dal carcere';
  if(vicinoPorta())return e+'esci in strada';
  const p=puntoUso();if(p)return e+p.testo;
  if(corrente.portaCella&&Math.hypot(S.su.x-corrente.portaCella.x,S.su.z-corrente.portaCella.z)<1.6)
   return 'Porta della cella: avvicinati per aprirla';
  if(corrente.portaVisita&&Math.hypot(S.su.x-corrente.portaVisita.x,S.su.z-corrente.portaVisita.z)<1.6)
   return 'Porta della sala visita: avvicinati per aprirla';
  return '';
 };
 S.passo=(dt,mx,my)=>{
  const u=S.su;if(!u||!corrente)return false;
  if(io.hp!==undefined&&io.hp<=0){S.esci();return false}
  dt=clamp(dt||0,0,.05);tempo+=dt;
  const c=Math.cos(L.cy),s=Math.sin(L.cy);
  let wx=c*my+s*mx,wz=-s*my+c*mx;const wl=Math.hypot(wx,wz);
  if(wl>0){wx/=Math.max(1,wl);wz/=Math.max(1,wl);
   const vel=(K&&K.shift)?5.2:3.0;
   let dx=wx*vel*dt,dz=wz*vel*dt;
   const passi=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.07));dx/=passi;dz/=passi;
   for(let i=0;i<passi;i++){let mx2=false,mz2=false;
    if(libero(corrente,u.x+dx,u.z,.32,u.x,u.z)){u.x+=dx;mx2=true}
    if(libero(corrente,u.x,u.z+dz,.32,u.x,u.z)){u.z+=dz;mz2=true}
    if((Math.abs(dx)>.004&&!mx2)||(Math.abs(dz)>.004&&!mz2))
     for(const sg of[1,-1]){const px=u.x-dz*sg-dx*.6,pz=u.z+dx*sg-dz*.6;
      if(libero(corrente,px,pz,.32,u.x,u.z)){u.x=px;u.z=pz;break}}}}
  if(u.y)u.y+=(0-u.y)*Math.min(1,dt*3.5); // scende dal lettino muovendosi
  // porte: si aprono avvicinandosi
  for(const p of corrente.porte){
   const vicino=Math.hypot(u.x-p.x,u.z-p.z)<1.75;
   const prima=p.ap;
   p.ap=clamp(p.ap+(vicino?dt*2.6:-dt*1.8),0,1);
   const ease=p.ap*p.ap*(3-2*p.ap);
   p.piv.rotation.y=(p.baseRy||0)+p.verso*ease;
   if(p.principale&&prima<.15&&p.ap>=.15&&!portaSuonata){campanello();portaSuonata=true}
   if(p.principale&&p.ap<.05)portaSuonata=false}
  for(const a of corrente.anim)a(dt,tempo);
  aggiornaPersone(dt,corrente);
  suoniAmbiente(dt,u.tipo);
  sincronizza();
  if(u.z>corrente.d/2+.55){S.esci();return false} // uscito a piedi dalla porta
  return true;
 };
 S.camera=C=>{const k=Math.cos(L.cp);
  C.position.set(io.x,io.y+1.65,io.z);
  C.lookAt(io.x+Math.cos(L.cy)*k,C.position.y+Math.sin(L.cp),io.z-Math.sin(L.cy)*k);
  if(C.fov!==68){C.fov=68;C.updateProjectionMatrix()}C.updateMatrixWorld()};
 S.inMemoria=()=>[...cache.keys()];
 S._locale=()=>corrente;
 S._libero=(x,z,r)=>corrente?libero(corrente,x,z,r):false;
 return S;
}
