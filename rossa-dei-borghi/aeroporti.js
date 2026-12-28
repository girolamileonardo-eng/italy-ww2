// Aeroporti visti da fuori: atrio in vetro, sale d'imbarco, passerelle e torre di Antigravity (ext/gemini-aeroporto.js),
// con hangar, insegne e un aereo di linea al pontile. Stesso sistema a istanze e livelli dei palazzi.
import * as THREE from 'three';
import {fabbrica} from './edif.js';
import {MODELLI} from './ext/gemini-aeroporto.js';
import {aereiFermi} from './mezzi.js';
const pezzi=fabbrica(MODELLI,'aeroporti'),TAV={};
const tela=(w,h,f)=>{const v=document.createElement('canvas');v.width=w;v.height=h;f(v.getContext('2d',{willReadFrequently:true}));const t=new THREE.CanvasTexture(v);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=6;return t};
// lamiera ondulata per la volta e facciata con le porte scorrevoli
const lamiera=()=>TAV.l??=(t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})(tela(128,128,g=>{g.fillStyle='#aeb9bf';g.fillRect(0,0,128,128);for(let x=0;x<128;x+=16){g.fillStyle='#8f9ba2';g.fillRect(x,0,5,128);g.fillStyle='#c6d0d5';g.fillRect(x+7,0,4,128)}g.fillStyle='#7d888e';g.fillRect(0,0,128,2)}));
const porte=()=>TAV.p??=tela(512,256,g=>{g.fillStyle='#9aa6ad';g.fillRect(0,0,512,256);for(let x=0;x<512;x+=12){g.fillStyle='#87939a';g.fillRect(x,0,3,256)}g.fillStyle='#5f6b73';g.fillRect(52,86,408,170);for(let i=0;i<6;i++){const x=58+i*67;g.fillStyle='#b9c3c8';g.fillRect(x,92,62,164);for(let y=100;y<250;y+=9){g.fillStyle='#a3aeb4';g.fillRect(x+2,y,58,2)}g.fillStyle='#33464f';g.fillRect(x+9,112,44,22);g.fillStyle='#d8b13a';g.fillRect(x,244,62,5)}g.fillStyle='#4a5860';g.fillRect(52,82,408,6)});
export const insegna=(W,testo,l,x,y,z,r,h=2.6)=>{const g=new THREE.Group(),t=tela(1024,Math.max(48,Math.round(1024*h/l)),c=>{const w=1024,k=c.canvas.height;c.fillStyle='#12304f';c.fillRect(0,0,w,k);c.strokeStyle='#d9b23c';c.lineWidth=k*.05;c.strokeRect(k*.06,k*.06,w-k*.12,k*.88);c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';let f=k*.7;do{c.font=`700 ${f}px "Barlow Condensed",sans-serif`;f-=1}while(c.measureText(testo).width>w-k*.7);c.fillText(testo,w/2,k*.54)}),m=new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.12});m.userData.k=.5;(W.wins??=[]).push(m);
 const p=new THREE.Mesh(new THREE.PlaneGeometry(l,h),m);p.position.z=.13;const f=new THREE.Mesh(new THREE.BoxGeometry(l+.3,h+.3,.22),W.mats.ferro);g.add(p,f);for(let u=-l/2+1.5;u<=l/2-1.4;u+=(l-3)/Math.max(2,Math.round(l/9))){const a=new THREE.Mesh(new THREE.BoxGeometry(.16,3.4,.16),W.mats.ferro);a.position.set(u,-h/2-1.6,-.1);g.add(a)}g.position.set(x,y,z);g.rotation.y=r;g.traverse(o=>{o.userData.vd=1200});W.grp.add(g);return g};
const hangar=(W,Q,A,u,v,R,L)=>{const g=new THREE.Group(),t=lamiera(),c=new THREE.CylinderGeometry(R,R,L,28,1,true,-Math.PI/2,Math.PI).rotateX(-Math.PI/2),uv=c.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i)*L/4,uv.getX(i)*R*.8);
 const s=new THREE.Shape();s.absarc(0,0,R-.15,0,Math.PI);const e=new THREE.ShapeGeometry(s,24),E=e.attributes.uv,P=e.attributes.position;for(let i=0;i<E.count;i++)E.setXY(i,P.getX(i)/(2*R)+.5,P.getY(i)/R);const mt=new THREE.MeshLambertMaterial({map:t,side:2}),mp=new THREE.MeshLambertMaterial({map:porte(),side:2});
 const V=new THREE.Mesh(c,mt);g.add(V);for(const k of[-1,1]){const f=new THREE.Mesh(e,mp);f.position.z=k*(L/2-.4);if(k<0)f.rotation.y=Math.PI;g.add(f);const b=new THREE.Mesh(new THREE.TorusGeometry(R,.28,6,28,Math.PI),W.mats.ferro);b.position.z=k*L/2;g.add(b)}
 const[x,z]=Q(u,v);g.position.set(x,A.y,z);g.rotation.y=-A.a;g.traverse(o=>{o.castShadow=o.receiveShadow=true;o.userData.vd=1600});W.grp.add(g)};
const assi=A=>{const c=Math.cos(A.a),s=Math.sin(A.a);return(u,v)=>[A.x+u*c-v*s,A.z+u*s+v*c]};
const linea=(W,A,Q,pos)=>{for(const e of aereiFermi()){const I=new THREE.InstancedMesh(e[0],e[1],pos.length);pos.forEach(([u,v],i)=>{const[x,z]=Q(u,v);I.setMatrixAt(i,new THREE.Matrix4().makeRotationY(-A.a-Math.PI/2).setPosition(x,A.y+.1,z))});I.computeBoundingSphere();I.castShadow=true;I.userData.vd=2200;I.userData.no=1;W.grp.add(I)}};
// i quattro aeroporti regionali
export function aeroporto({W,q,A,nome,addSol}){const Q=assi(A),E=pezzi(W,q,3000),r=-A.a,m=(n,u,v,g=r,...s)=>{const[x,z]=Q(u,v);E.metti(n,x,A.y,z,g,...s)},pol=(a,b,c,d,h)=>addSol([Q(a,b),Q(c,b),Q(c,d),Q(a,d)],A.y+h);
 m('atrio',0,68);m('sala_imbarco',24.4,66);m('sala_imbarco',-24.4,66);m('torre_controllo',50,68);m('finger',24.4,48.8,r+Math.PI/2);m('gate',0,55.1,r+Math.PI);E.fine();
 linea(W,A,Q,[[24.4,24]]);for(const u of[-80,-116])hangar(W,Q,A,u,68,13,24);
 for(const[v,g]of[[57,r+Math.PI],[79,r]]){const[x,z]=Q(0,v);insegna(W,nome,30,x,A.y+11.4,z,g)}
 pol(-36.6,56.6,36.6,75.4,9);pol(-12,75,12,80,9);pol(45,63,55,73,27);pol(22.2,54,26.6,56.8,6);pol(22.2,8,26.6,39,5);for(const u of[-80,-116])pol(u-13,56,u+13,80,12)}
// l'Internazionale: grande atrio al centro, sale e atri in fila, otto passerelle
export function internazionale({W,q,A,addSol,posti}){const Q=assi(A),E=pezzi(W,q,4200),r=-A.a,m=(n,u,v,g=r,...s)=>{const[x,z]=Q(u,v);E.metti(n,x,A.y,z,g,...s)},P=24.5;
 for(let i=0;i<22;i++)m('sala_imbarco',(i-10.5)*P,71);m('atrio',0,95,r,2,1.7,1.25);for(let i=0;i<10;i++)for(const k of[-1,1])m(i<5?'atrio':'sala_imbarco',k*(24.5+P/2+i*P),i<5?92:89);
 for(const u of posti)m('finger',u,53.8,r+Math.PI/2);m('torre_controllo',330,86,r,1.9,2.1,1.9);E.fine();for(const u of[470,590])hangar(W,Q,A,u,82,34,70)}
