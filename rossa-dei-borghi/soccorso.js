// 118 e Vigili del Fuoco: mette nel mondo sedi, mezzi, squadre, incendi. Modelli e logica di Muse, caserma e altri mezzi di Antigravity.
import * as THREE from 'three';
import {aggiungi,monta,pezzi} from './esterni.js';
import {MODELLI as MU} from './ext/muse-soccorsi-modelli.js';
import {MODELLI as MG} from './ext/gemini-soccorsi.js';
import {MODELLI as MC} from './ext/gemini-caserma.js';
import {MODELLI as ME} from './ext/gemini-eliambulanza.js';
import {MODELLI as MA} from './ext/gemini-attrezzature.js';
import {creaSoccorsi} from './ext/muse-soccorsi.js';
import {CITTA,hAt} from './geo.js';
aggiungi({...MU,...MG,...MC,...ME,...MA});
const KM={ambulanza:'ambu',automedica:'automed',aps:'aps',autobotte:'autobotte',autoscala:'autoscala',fuoristrada_vf:'fuorivf',gruppo_faro:'fuorivf',eliambulanza:'eliamb'},VF=/aps|autob|autos|fuori|faro/;
// luci blu: punti sul tetto di ogni mezzo
const LAM={ambu:[[1.08,2.72,-.55],[1.08,2.72,.55],[-2.45,2.7,-.8],[-2.45,2.7,.8]],aps:[[2.45,3.05,-.8],[2.45,3.05,.8],[-2.9,3.2,-1]],autobotte:[[3.1,3.05,-.7],[3.1,3.05,.7]],autoscala:[[4,3.05,-.7],[4,3.05,.7]],fuorivf:[[.3,2.25,-.4],[.3,2.25,.4]]};
let SPR=null;const alone=()=>SPR??=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(170,205,255,1)');r.addColorStop(.2,'rgba(70,130,255,.7)');r.addColorStop(1,'rgba(20,60,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthWrite:false,blending:THREE.AdditiveBlending})})();
const SEDI=[];
// ---------- edifici: lotto in piano con basamento, rampa verso la strada, muri solidi
export function costruisciSedi({W,L,addSol,LU,q,terra}){const via=[];for(const e of L.grafo.e){if(e.sotto||e.w<3)continue;for(let i=1;i<e.p.length;i++){const a=e.p[i-1],b=e.p[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/3));for(let k=0;k<n;k++)via.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n,e.w])}}
 const base=new THREE.MeshLambertMaterial({color:0x8f8b82}),asf=new THREE.MeshLambertMaterial({color:0x4b4d50,side:2});
 // w,d: lotto; fr: +1 se la facciata del modello guarda +Z, -1 se guarda -Z
 const posa=(n,x,z,ry0,w,d,fr,muri,o)=>{const ry=fr>0?ry0:ry0+Math.PI,cs=Math.cos(ry),sn=Math.sin(ry),X=(u,v)=>[x+u*cs+v*sn,z-u*sn+v*cs];let y=-1e9,lo=1e9;for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){const h=hAt(...X(w/2*i/4,d/2*j/4));y=Math.max(y,h);lo=Math.min(lo,h)}y+=.06;
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;g.userData.vd=1500;const parti=monta(g,n,[0,70,260]);const b=new THREE.Mesh(new THREE.BoxGeometry(w+.6,y-lo+1.2,d+.6).translate(0,-(y-lo+1.2)/2-.02,0),base);b.receiveShadow=true;b.userData.no=1;g.add(b);g.traverse(m=>{m.receiveShadow=true;if(m!==g){m.userData.vd=0;m.userData.fermo=0}});g.userData.fermo=0;W.grp.add(g);
  for(const[u0,v0,u1,v1,h]of muri){const p=[X(u0,v0),X(u1,v0),X(u1,v1),X(u0,v1)];addSol(p,y+h)}
  // rampa: dall'uscita alla strada più vicina
  const eu=o.uscita.x,ev=fr*d/2,E=X(eu,ev);let R=null,rd=1e9;for(const p of via){const e=(p[0]-E[0])**2+(p[1]-E[1])**2;if(e<rd){rd=e;R=p}}rd=Math.sqrt(rd);if(R&&rd<70){const n9=Math.max(2,Math.ceil(rd/2)),P=[],I=[],ux=(R[0]-E[0])/rd,uz=(R[1]-E[1])/rd,l=o.larga||4;for(let i=0;i<=n9;i++){const t=i/n9,cx=E[0]+(R[0]-E[0])*t,cz=E[1]+(R[1]-E[1])*t;for(const s of[-1,1]){const X1=cx-uz*l*s,Z1=cz+ux*l*s;P.push(X1,Math.max(hAt(X1,Z1)+.07,i==0?y:-1e9),Z1)}if(i)I.push(i*2-2,i*2-1,i*2,i*2-1,i*2+1,i*2)}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setIndex(I);G.computeVertexNormals();const m=new THREE.Mesh(G,asf);m.receiveShadow=true;m.userData.vd=700;m.userData.no=1;W.grp.add(m)}
  const M=(p)=>{const[a,c]=X(p.x,p.z);return{x:a,z:c,yaw:-((p.yaw||0)+ry)}},s={tipo:o.tipo,nome:o.nome,paese:o.paese,x,z,y,ry,w,d,parti,posti:o.posti.map(M),uscita:M(o.uscita),risveglio:M(o.risveglio||o.uscita)};if(R)s.strada={x:R[0],z:R[1]};if(o.eli)s.eli=M(o.eli);if(o.faro)s.faro=M(o.faro);SEDI.push(s);const f=X(eu,ev+fr*2);LU.push({c:'uff',n:o.nome,x:f[0],z:f[1],a:0});return s};
 const PS=MU.pronto_soccorso,OS=MU.ospedale,P8=MU.postazione_118,CA=MC.caserma_vf,mPS=[[-11,0,11,10,7],[-12.9,11.5,12.9,11.9,1]],mOS=[[-30,-2,30,16,17.5]],m8=[[-6.6,.4,2.2,4.8,3.6]],
  // rimessa aperta davanti: solo i muri sul retro e sui fianchi
  mCA=[[-20.2,-18.2,8.2,-17.8,6.4],[-20.2,-18,-19.8,-4,6.4],[7.8,-18,8.2,-4,6.4],[8.2,-17,24,-5,7.6],[-26.3,-.3,-20.7,5.3,14],[-30,-22.5,30,-22.1,1],[-30,-22.5,-29.4,22.5,1],[29.4,-22.5,30,22.5,1],[-30,21.9,-6.4,22.5,1],[6.4,21.9,30,22.5,1]],
  v9=CA.posti_mezzi.map(p=>({...p}));
 posa('pronto_soccorso',3679,-2448,-2.992,26,24,-1,mPS,{tipo:'ospedale',nome:'Pronto soccorso di Civita Castellana',paese:'Civita Castellana',posti:PS.posti,uscita:PS.uscita,risveglio:PS.risveglio});
 posa('postazione_118',-2677,2919,1.338,14,10,-1,m8,{tipo:'118',nome:'Postazione 118 di Nepi',paese:'Nepi',posti:P8.posti,uscita:P8.uscita,larga:3});
 posa('caserma_vf',3478,-4314,1.232,60,45,1,mCA,{tipo:'vf',nome:'Vigili del Fuoco di Civita Castellana',paese:'Civita Castellana',posti:v9,uscita:{x:0,z:21,yaw:-Math.PI/2},larga:5,faro:{x:18,z:4,yaw:-Math.PI/2}});
 posa('ospedale',-3732,-5064,-1.859,70,48,-1,mOS,{tipo:'ospedale',nome:'Ospedale di Oliland',paese:'Oliland',posti:OS.posti,uscita:OS.uscita,risveglio:OS.risveglio,larga:4,eli:{x:-22,z:-14,yaw:0}});
 posa('caserma_vf',-7232,132,-1.653,60,45,1,mCA,{tipo:'vf',nome:'Vigili del Fuoco di Boniland',paese:'Boniland',posti:v9,uscita:{x:0,z:21,yaw:-Math.PI/2},larga:5});
 // via alberi, lampioni e cartelli finiti dentro i lotti
 {const M=new THREE.Matrix4(),Z=new THREE.Matrix4().makeScale(0,0,0),p=new THREE.Vector3();W.grp.updateMatrixWorld(true);W.grp.traverse(o=>{if(!o.isInstancedMesh||!o.count)return;let t=0;for(let i=0;i<o.count;i++){o.getMatrixAt(i,M);p.setFromMatrixPosition(M).applyMatrix4(o.matrixWorld);for(const s of SEDI){const dx=p.x-s.x,dz=p.z-s.z;if(dx*dx+dz*dz>2200)continue;const cs=Math.cos(s.ry),sn=Math.sin(s.ry),u=dx*cs-dz*sn,v=dx*sn+dz*cs;if(Math.abs(u)<s.w/2+1&&Math.abs(v)<s.d/2+1&&p.y>s.y-6&&p.y<s.y+9){Z.setPosition(p.x,-900,p.z);o.setMatrixAt(i,Z);t=1;break}}}if(t)o.instanceMatrix.needsUpdate=true})}
 return SEDI}
// ---------- in funzione
export function creaSoccorso({L,W,C,io,msg,mob,terra,suolo,spingi,mezzo,togli,posa,giraRuote,nuovo,metti,puff,grp}){const P=L.pol,S={};
 const vicinoIo=(x,z,r)=>{const p=L.pos();return Math.hypot(p.x-x,p.z-z)<r};
 const rete={percorso:(x0,z0,x1,z1)=>P.via({x:x0,z:z0},{x:x1,z:z1}).map(p=>[p.x,p.z]),libero:(x,z,r)=>{if(!vicinoIo(x,z,350))return true;if(P.suVia(x,z)<2.2||SEDI.some(s=>Math.hypot(s.x-x,s.z-z)<45)){const m=io.in;return!(m&&Math.hypot(m.p.x-x,m.p.z-z)<3)}return!spingi({x,z},1,terra(x,z)+.6)}};
 const R=creaSoccorsi({rete,sedi:SEDI,seme:Date.now()&65535,lontano:(x,z)=>!vicinoIo(x,z,330)});S.R=R;const UN=new Map(),OM=new Map(),SC=new Map(),RIP=[];
 // ---------- chiamate
 const pa=(x,z)=>{const c=[["Castel Sant'Elia",-600,1850],['Nepi',-2900,3000],['Civita Castellana',3000,-2700],['Boniland',CITTA.bon.x,CITTA.bon.z],['Oliland',CITTA.oli.x,CITTA.oli.z]];return c.sort((a,b)=>Math.hypot(a[1]-x,a[2]-z)-Math.hypot(b[1]-x,b[2]-z))[0][0]};
 S.evento=e=>{if(L.guerra||!L.pronto||Math.abs(e.x)>12000)return;R.evento({...e,paese:pa(e.x,e.z)})};
 let avv=-1e9;R.on('partenza',e=>{const s=R.scene().find(s=>s.id===e.incidente);if(!s||!vicinoIo(s.x,s.z,500)||performance.now()-avv<9000)return;avv=performance.now();msg(VF.test(e.tipo)?'Vigili del Fuoco in arrivo':'118 in arrivo',e.frase,3.5)});
 R.on('spento',e=>{const s=R.scene().find(s=>s.id===e.incidente);if(s&&vicinoIo(s.x,s.z,250))msg('Incendio spento','I pompieri stanno bonificando la zona.',3)});
 // ---------- mezzi: esistono davvero solo vicino a te, e si possono prendere
 const crea=u=>{const k=KM[u.tipo],m=mezzo(k,u.x,u.z,-u.yaw,{});m.soc=u.id;m.u=u;const s=SEDI.find(s=>Math.hypot(s.x-u.x,s.z-u.z)<45);if(s)m.p.y=s.y+.1;if(m.t!='eli')posa(m,0);if(LAM[k])m.lz=LAM[k].map(p=>{const a=new THREE.Sprite(alone());a.position.set(...p);a.scale.set(1.5,1.2,1);a.visible=false;m.g.add(a);return a});return m};
 let T=0;S.muovi=(m,dt)=>{const u=m.u;if(!u)return;const fermo=u.stato=='pronto'&&Math.hypot(m.p.x-u.x,m.p.z-u.z)<.03;
  m.lampeggia?.(u.luci,T);if(m.lz)m.lz.forEach((a,i)=>a.visible=!!u.luci&&((T*2.4+i*.5)%1)<.5);
  if(m.t=='eli'){const g=suolo(u.x,u.z),alt=/viaggio|rientro|uscita/.test(u.stato)&&Math.hypot(u.x-(u.tx??1e9),u.z-(u.tz??1e9))>1?46:0,k=1-Math.exp(-dt*3);m.p.x+=(u.x-m.p.x)*k;m.p.z+=(u.z-m.p.z)*k;const y=terra(m.p.x,m.p.z,m.p.y+1);m.p.y+=(Math.max(y,g+alt)-m.p.y)*Math.min(1,dt*.7);m.yaw=-u.yaw;m.g.rotation.set(0,m.yaw,0);const f=u.stato!='pronto'?1:0;m.gir9=(m.gir9||0)+(f-(m.gir9||0))*Math.min(1,dt*.6);if(m.rot)m.rot.rotation.y+=dt*28*m.gir9;if(m.cod)m.cod.rotation.z+=dt*34*m.gir9;return}
  if(fermo){m.v=0;return}const x0=m.p.x,z0=m.p.z,k=1-Math.exp(-dt*10);if(Math.hypot(u.x-x0,u.z-z0)>60){m.p.x=u.x;m.p.z=u.z;m.p.y=terra(u.x,u.z)}m.p.x+=(u.x-m.p.x)*k;m.p.z+=(u.z-m.p.z)*k;const w=Math.atan2(Math.sin(-u.yaw-m.yaw),Math.cos(-u.yaw-m.yaw));m.yaw+=w*Math.min(1,dt*5);const v=Math.hypot(m.p.x-x0,m.p.z-z0)/Math.max(dt,.001);m.v=v;m.st=Math.max(-.5,Math.min(.5,w));posa(m,dt);giraRuote(m,v*dt*(u.stato=='parcheggio'?-1:1),m.st)};
 S.guidata=m=>{R.distruggi(m.soc);RIP.push([m.soc,T+240]);UN.delete(m.soc);m.soc=0;m.u=null;if(m.lz)m.lz.forEach(a=>a.visible=false);P.reato('furto_auto',m.p.x,m.p.z)};
 // ---------- squadre (la divisa è un colore sopra il modello in uniforme)
 const TIN={vf:[.09,.11,.19],san:[.95,.27,.05]};
 const DIV={vf:{v:0x1b2130,g:0x1b2130,p:0xd9a884,c:0xb51420},san:{v:0xe85f16,g:0xe85f16,p:0xd9a884,c:0x3a2a20}};
 const squadre=()=>{const vivi=new Set();for(const p of R.persone()){const u=UN.get(p.unita)?.u;if(!u||!(p.azione=='corre'||u.stato=='lavoro')||!vicinoIo(p.x,p.z,170))continue;vivi.add(p.id);let n=OM.get(p.id);if(n&&(n.hp<=0||!L.omini.includes(n)))continue;if(!n){n=metti(nuovo({fz:-1,x:p.x,z:p.z,y:terra(p.x,p.z),yaw:-p.yaw,c:VF.test(u.tipo)?DIV.vf:DIV.san}));if(!n)continue;n.soc=1;n.lung=false;n.pt=10;n.ptf=-1;n.pf=Math.random();n.sc=1;n.tn=VF.test(u.tipo)?TIN.vf:TIN.san;n.tipo=VF.test(u.tipo)?'elmo':'capo';OM.set(p.id,n)}const o={x:p.x,z:p.z};spingi(o,.3,n.y+.4);const d=Math.hypot(o.x-n.x,o.z-n.z);n.vs=Math.min(5,d/.05);n.x=o.x;n.z=o.z;n.yaw=-p.yaw}
  for(const[id,n]of OM)if(!vivi.has(id)){n.via=1;OM.delete(id)}};
 // ---------- fuoco, fumo, acqua, coni
 const cono=()=>{const g=new THREE.Group();for(const[a,m]of pezzi('cono','media'))g.add(new THREE.Mesh(a,m));return g},ran=(a,b)=>a+Math.random()*(b-a);
 const scene=dt=>{const vivi=new Set();for(const s of R.scene()){if(!vicinoIo(s.x,s.z,420))continue;vivi.add(s.id);let c=SC.get(s.id);if(!c)SC.set(s.id,c={g:[],y:terra(s.x,s.z)});
   if(!c.g.length&&s.coni.length)for(const k of s.coni){const o={x:k.x,z:k.z};if(spingi(o,.3,c.y+.4))continue;const g=cono();g.position.set(k.x,terra(k.x,k.z),k.z);grp.add(g);c.g.push(g)}
   if(s.fuoco>.02&&Math.random()<dt*(14+22*s.fuoco)){const f=Math.random()<.55;puff(s.x+ran(-1.4,1.4),c.y+ran(.3,1.4),s.z+ran(-1.4,1.4),f?{vy:ran(1.5,3.6),T:ran(.4,.9),s:.7+s.fuoco,s2:.3,c:[1,ran(.4,.7),.12],a:.9,add:.8}:{vy:ran(2,4),vx:.7,T:ran(1.6,3.2),s:1,s2:3.6,c:[.16,.15,.15],a:.6})}
   else if(s.fumo&&!s.risolto&&Math.random()<dt*5)puff(s.x+ran(-1,1),c.y+1,s.z+ran(-1,1),{vy:1.6,vx:.5,T:2.6,s:.8,s2:3,c:[.75,.75,.75],a:.35});
   if(s.fuoco>.02)for(const[,m]of UN){const u=m.u;if(u.incidente!==s.id||u.stato!='lavoro'||!VF.test(u.tipo)||!/aps|autob/.test(u.tipo))continue;const n=Math.random()<dt*70?1:0;if(!n)continue;const H=m.p.y+2.9,dx=s.x-m.p.x,dz=s.z-m.p.z,d=Math.hypot(dx,dz)||1,t=d/15,vy=(c.y+.8-H+.5*9*t*t)/t;puff(m.p.x,H,m.p.z,{vx:dx/t+ran(-.5,.5),vz:dz/t+ran(-.5,.5),vy:vy+ran(-.3,.3),T:t,s:.18,s2:.7,c:[.82,.92,1],a:.75,g:9})}}
  for(const[id,c]of SC)if(!vivi.has(id)){for(const g of c.g)grp.remove(g);SC.delete(id)}};
 let at=0,cura=0;S.passo=dt=>{T+=dt;scene(dt);at+=dt;if(at<.05)return;const h=Math.min(at,.12);at=0;R.aggiorna(h,{});for(let i=RIP.length-1;i>=0;i--)if(T>RIP[i][1]){R.ripristina(RIP[i][0]);RIP.splice(i,1)}
  const vivi=new Set();for(const u of R.unita()){if(u.stato=='distrutto'||u.stato=='guidato'||!vicinoIo(u.x,u.z,u.sirena?420:260))continue;vivi.add(u.id);let m=UN.get(u.id);if(m&&(m.rott||!L.mezzi.includes(m))){UN.delete(u.id);if(m.rott){m.soc=0;R.distruggi(u.id);RIP.push([u.id,T+180]);continue}m=null}if(!m){m=crea(u);UN.set(u.id,m)}m.u=u}
  for(const[id,m]of UN)if(!vivi.has(id)){if(L.mezzi.includes(m)&&!m.rott)togli(m);UN.delete(id)}
  S.blocchi=R.scene().filter(s=>!s.risolto&&s.coni.length&&vicinoIo(s.x,s.z,400));
  squadre();
  // portoni della caserma: si alzano quando la squadra parte
  for(const s of SEDI)if(s.tipo=='vf'&&vicinoIo(s.x,s.z,300))s.posti.forEach((p,i)=>{const o=s.parti['portone_'+(i+1)];if(!o)return;const u=R.unita().find(u=>u.posto.x===p.x&&u.posto.z===p.z);const via=!u||u.stato!='pronto'||vicinoIo(p.x,p.z,13)?1:0;o.t=(o.t||0)+Math.max(-h*.5,Math.min(h*.6,via-(o.t||0)));o.p.position.y=o.y+o.t*3.9});
  if(io.hp>0&&io.hp<100&&!io.in){cura-=h;for(const s of SEDI)if(s.tipo!='vf'&&vicinoIo(s.risveglio.x,s.risveglio.z,7)){io.hp=Math.min(100,io.hp+h*30);if(cura<=0){cura=8;msg('Pronto soccorso','Ti stanno medicando.',2)}}}
  const A=P.sirene?.();if(A){const s=new Set();for(const[id,m]of UN)if(m.u.sirena){const p=L.pos();s.add('s'+id);A.imposta('s'+id,{corpo:VF.test(m.u.tipo)?'pompieri':'ambulanza',distanza:Math.hypot(m.p.x-p.x,m.p.z-p.z),velocitaRelativa:0,attiva:true})}for(const i of S.si||[])if(!s.has(i))A.ferma(i);S.si=s}};
 S.UN=UN;S.sedi=SEDI;return S}
