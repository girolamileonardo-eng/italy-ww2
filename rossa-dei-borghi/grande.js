// La Centrale di Civita Castellana e l'aeroporto internazionale: volte di vetro, atrio, aerostazione, torre e aerei in sosta.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CENT,AERO5,AEROPORTO,suolo} from './geo.js';
export function costruisciGrande({W,addSol,LU,crea}){const vc=new THREE.MeshLambertMaterial({vertexColors:true,side:2}),no=g=>g.index?g.toNonIndexed():g;
 const col=(g,c)=>{g=no(g);for(const k of Object.keys(g.attributes))if(k!='position'&&k!='normal')g.deleteAttribute(k);const n=g.attributes.position.count,a=new Float32Array(n*3),t=new THREE.Color(c);for(let i=0;i<n;i++)a.set([t.r,t.g,t.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
 const met=(G,x,y,z,ry=0,vd=5000,om=true)=>{const o=new THREE.Mesh(mergeGeometries(G),vc);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=om;o.receiveShadow=true;o.userData.vd=vd;o.userData.no=1;W.grp.add(o);return o};
 const box=(G,c,l,h,p,x,y,z)=>G.push(col(new THREE.BoxGeometry(l,h,p).translate(x,y+h/2,z),c)),cil=(G,c,a,b,h,x,y,z,n=14)=>G.push(col(new THREE.CylinderGeometry(a,b,h,n).translate(x,y+h/2,z),c));
 const cart=(R,w,h,x,y,z,ry,bg='#12386b',fg='#fff')=>{const c=document.createElement('canvas');c.width=1024;c.height=Math.max(48,Math.round(1024*h/w));const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';let f=c.height*.78/R.length;do g.font=`800 ${f--}px "Barlow Condensed",sans-serif`;while(Math.max(...R.map(t=>g.measureText(t).width))>c.width*.93);R.forEach((t,i)=>g.fillText(t,c.width/2,c.height*(.11+.78*(i+.5)/R.length)));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshLambertMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.3}));m.position.set(x,y,z);m.rotation.y=ry;m.userData.no=1;m.userData.vd=Math.max(500,w*30);W.grp.add(m);return m};
 const sol=(x0,z0,x1,z1,top)=>addSol([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],top);
 // ================= CENTRALE =================
 {const y=CENT.y,X0=6757,X1=6921,Z0=-1235,Z1=-832,G=[];
  // tre grandi volte: arcate bianche, correnti e strisce di copertura
  const N=3,w=(X1-X0)/N,hb=11,R=w/2,F=.62,P=[];for(let k=0;k<=14;k++){const a=Math.PI*k/14;P.push([-Math.cos(a)*R,hb+Math.sin(a)*R*F])}
  for(let v=0;v<N;v++){const cx=X0+w*(v+.5)-CENT.x;for(let z=Z0;z<=Z1+1;z+=22.4)for(let k=1;k<P.length;k++){const[a,b]=P[k-1],[c,d]=P[k],l=Math.hypot(c-a,d-b);G.push(col(new THREE.BoxGeometry(l+.2,.9,.7).rotateZ(Math.atan2(d-b,c-a)).translate(cx+(a+c)/2,(b+d)/2,z-CENT.z),0xf3f5f6))}
   for(let k=1;k<P.length;k++){const[a,b]=P[k-1],[c,d]=P[k],l=Math.hypot(c-a,d-b),pan=[1,2,6,7,8,9,13,14].includes(k);const g=new THREE.BoxGeometry(pan?l*.94:.3,.16,Z1-Z0).rotateZ(Math.atan2(d-b,c-a)).translate(cx+(a+c)/2,(b+d)/2+.5,(Z0+Z1)/2-CENT.z);G.push(col(g,pan?(k>5&&k<10?0xbfe0ec:0x8fa3ad):0xf3f5f6))}}
  // colonne fra i binari
  for(let v=0;v<=N;v++)for(let z=Z0;z<=Z1+1;z+=22.4){const x=X0+w*v-CENT.x;cil(G,0xe3e7e9,.55,.75,hb+.6,x,0,z-CENT.z,10);if(v&&v<N)addSol([[x+CENT.x-.7,z-.7],[x+CENT.x+.7,z-.7],[x+CENT.x+.7,z+.7],[x+CENT.x-.7,z+.7]],y+hb)}
  // paraurti in testa ai binari
  for(let i=0;i<6;i++)for(const s of[-2.2,2.2]){box(G,0xc4232c,2.6,1.3,.8,6774+26*i+s-CENT.x,.2,-831.5-CENT.z)}
  // pavimento fra i binari
  for(let i=0;i<=6;i++){const a=i?6774+26*i-26+4.6:X0-2,b=i<6?6774+26*i-4.6:X1+2;box(G,0xaaa59a,b-a,.34,Z1-Z0+10,(a+b)/2-CENT.x,0,(Z0+Z1)/2-CENT.z)}
  met(G,CENT.x,y,CENT.z);
  // palazzo di testa con l'atrio centrale aperto
  const H=[],zf=-764,dz=46,hh=24;for(const s of[-1,1]){box(H,0xe9dfc8,86,hh,dz,s*58,0,zf-CENT.z);box(H,0xcdbf9f,88,1.6,dz+2,s*58,hh,zf-CENT.z);box(H,0xb8a985,87,2.4,dz+1,s*58,0,zf-CENT.z);for(const f of[-1,1])for(let i=0;i<13;i++){const x=s*58-39+i*6.5,z=zf-CENT.z+f*(dz/2+.05);box(H,0x35505f,3.2,6.4,.3,x,3.2,z);box(H,0xf6efdd,4,.5,.6,x,9.7,z);box(H,0x35505f,2.8,3.6,.3,x,12.2,z);box(H,0x35505f,2.8,3.6,.3,x,18,z);box(H,0xf6efdd,.9,hh-2.4,.7,x+3.25,2.4,z)}
   sol(CENT.x+s*58-43,zf-dz/2,CENT.x+s*58+43,zf+dz/2,y+hh)}
  // arco d'ingresso, soffitto dell'atrio, orologio
  for(const f of[-1,1]){const z=zf-CENT.z+f*(dz/2-.6);for(let k=0;k<12;k++){const a=Math.PI*(k+.5)/12;H.push(col(new THREE.BoxGeometry(4.3,2.6,1.4).rotateZ(a+Math.PI/2).translate(Math.cos(a)*15,16+Math.sin(a)*15,z),0xf6efdd))}box(H,0xf6efdd,3,17,1.6,-15.6,0,z);box(H,0xf6efdd,3,17,1.6,15.6,0,z);}
  box(H,0xe9dfc8,32,3,dz,0,31.5,zf-CENT.z);for(const s of[-1,1])box(H,0xe9dfc8,1.2,14,dz,s*15.6,17,zf-CENT.z);
  {const o=new THREE.CylinderGeometry(3.4,3.4,.5,32).rotateX(Math.PI/2);H.push(col(o.clone().translate(0,37.5,zf-CENT.z+dz/2-.2),0xffffff));H.push(col(new THREE.BoxGeometry(.35,2.4,.2).translate(0,38.5,zf-CENT.z+dz/2+.15),0x1b242b),col(new THREE.BoxGeometry(1.9,.35,.2).translate(.8,37.5,zf-CENT.z+dz/2+.15),0x1b242b));box(H,0xcdbf9f,12,9,3,0,33.5,zf-CENT.z+dz/2-2)}
  // biglietterie e panchine
  for(const s of[-1,1])for(let i=0;i<3;i++){box(H,0x12386b,5,2.6,1.4,s*11,0,zf-CENT.z-12+i*11);box(H,0xffd34d,5,.4,1.5,s*11,2.6,zf-CENT.z-12+i*11)}
  met(H,CENT.x,y,CENT.z);
  cart(['CIVITA CASTELLANA CENTRALE'],64,5.4,CENT.x-58,y+27.6,zf+dz/2+.4,0,'#8f1c25');cart(['CIVITA CASTELLANA CENTRALE'],64,5.4,CENT.x+58,y+27.6,zf+dz/2+.4,0,'#8f1c25');
  cart(['PARTENZE · TUTTE LE DESTINAZIONI',"NEPI · CASTEL SANT'ELIA · SAN LORENZO",'LEOLANDIA · BONILAND · OLILAND','AEROPORTO INTERNAZIONALE'],22,7,CENT.x,y+22,zf-dz/2-.6,Math.PI,'#10161b','#ffd34d');cart(['PARTENZE · TUTTE LE DESTINAZIONI',"NEPI · CASTEL SANT'ELIA · SAN LORENZO",'LEOLANDIA · BONILAND · OLILAND','AEROPORTO INTERNAZIONALE'],22,7,CENT.x,y+22,zf+dz/2+.6,0,'#10161b','#ffd34d');
  // piano dei viaggiatori fra atrio e binari, e piazza davanti
  const S=[];box(S,0xc9c2b2,232,.16,38,0,0,-806-CENT.z);box(S,0xc9c2b2,32,.18,dz+6,0,0,zf-CENT.z);box(S,0xd6cfbf,210,.14,22,0,0,-729-CENT.z);met(S,CENT.x,y,CENT.z,0,1500,false);
  CENT.hall=[{x:CENT.x,z:-800,r:75},{x:CENT.x,z:-742,r:34}];LU.push({c:'citta',n:'Centrale: atrio e piazza della stazione',x:CENT.x,z:-734,a:Math.PI/2})}
 // ================= AEROPORTO INTERNAZIONALE =================
 {const A=AERO5,y=A.y,G=[],c=Math.cos(A.a),s=Math.sin(A.a),Q=(u,v)=>[A.x+u*c-v*s,A.z+u*s+v*c];
  // seconda pista e raccordi
  const strip=(w,l,u,v,k,h)=>{const g=new THREE.BoxGeometry(l,h,w).translate(u,h/2,v);G.push(col(g,k))};strip(40,A.L-60,0,-128,0x4a4b4f,.1);for(let u=-A.L/2+90;u<A.L/2-80;u+=60)strip(1,28,u,-128,0xf0eee6,.13);for(const o of[-18,18])strip(.7,A.L-80,0,-128+o,0xf0eee6,.13);for(const u of[-900,-450,0,450,900])strip(74,24,u,-80,0x5b5d61,.09);strip(64,1500,0,22,0x6c6e72,.08);for(const u of[-620,-300,300,620])strip(26,24,u,-14,0x5b5d61,.09);
  // aerostazione: corpo centrale con tetto a onda e due moli
  const V=82,D=40;box(G,0xf1f4f5,560,3,D+8,0,0,V);box(G,0x3f6f86,552,11,D,0,3,V);for(let u=-272;u<=272;u+=8)for(const f of[-1,1])box(G,0xf1f4f5,.5,11,.5,u,3,V+f*(D/2+.2));box(G,0xf1f4f5,556,.8,D+3,0,8.2,V);
  for(let i=0;i<14;i++){const u=-273+i*42,g=new THREE.CylinderGeometry(24,24,D+22,14,1,false,-.95,1.9).rotateX(-Math.PI/2).translate(u,-5.2,V);G.push(col(g,i%2?0xdfe7ea:0xf8fafb))}
  // pontili d'imbarco
  for(let i=0;i<8;i++){const u=-245+i*70;box(G,0xc9d2d6,4,3.4,19,u,4.2,V-D/2-9);cil(G,0x9aa5ab,1,1,4.2,u,0,V-D/2-16);cart([String(i+1)],2.6,2.6,...(([x,z])=>[x,y+9.6,z])(Q(u,V-D/2-8)),-A.a+Math.PI,'#ffd34d','#1b1d20')}
  // stazione interna: galleria coperta dai binari alle partenze
  for(let v=109;v<172;v+=9){for(const o of[-5,5])if(Math.abs(v-120)>9)box(G,0xe3e7e9,.5,6.4,.5,o,0,v)}box(G,0x9fc9d8,13,.35,68,0,6.4,140);box(G,0xf1f4f5,13.6,.5,1,0,6.6,173.5);
  // torre di controllo
  cil(G,0xe9edef,4.2,6.2,54,330,0,V+4,18);cil(G,0x24363f,10,7,6,330,54,V+4,18);cil(G,0xf1f4f5,10.6,10.6,1.2,330,60,V+4,18);cil(G,0xc4232c,.3,.4,14,330,61,V+4,6);
  // hangar
  for(const u of[470,590])G.push(col(new THREE.CylinderGeometry(34,34,70,20,1,false,-Math.PI/2,Math.PI).rotateX(-Math.PI/2).translate(u,0,V),0xb7c3c9));
  met(G,A.x,y,A.z,-A.a,6000);const pol=(u0,v0,u1,v1,h)=>addSol([Q(u0,v0),Q(u1,v0),Q(u1,v1),Q(u0,v1)],y+h);pol(-278,V-D/2,278,V+D/2,16);pol(324,V-2,336,V+10,54);for(const u of[470,590])pol(u-33,V-34,u+33,V+34,26);
  // insegna verso la stazione e verso la pista
  {const[x,z]=Q(0,V+D/2+7);cart(['AEROPORTO INTERNAZIONALE DEI BORGHI'],120,7,x,y+21,z,-A.a,'#12386b');const[p,q]=Q(0,V-D/2-7);cart(['AEROPORTO INTERNAZIONALE DEI BORGHI'],120,7,p,y+21,q,-A.a+Math.PI,'#12386b')}
  {const[x,z]=Q(0,174.6);cart(['PARTENZE E ARRIVI'],12,1.5,x,y+7.9,z,-A.a,'#ffd34d','#1b1d20')}
  LU.push({c:'aereo',n:AEROPORTO,x:Q(-30,V+D/2+16)[0],z:Q(-30,V+D/2+16)[1],a:Math.PI*1});
  // aerei di linea ai pontili
  {const j=crea('jet');j.g.updateMatrixWorld(true);const g0=new THREE.Matrix4().copy(j.g.matrixWorld).invert(),M=new Map();j.g.traverse(o=>{if(!o.isMesh||!o.geometry||o.isInstancedMesh)return;const g=no(o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(g0,o.matrixWorld));for(const k of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(k))g.deleteAttribute(k);const m=Array.isArray(o.material)?o.material[0]:o.material,k=m.uuid+Object.keys(g.attributes).sort().join();let e=M.get(k);if(!e)M.set(k,e={m,G:[]});e.G.push(g)});const pos=[0,1,2,5,6,7].map(i=>[-245+i*70,V-D/2-33]);for(const e of M.values()){const I=new THREE.InstancedMesh(mergeGeometries(e.G),e.m,pos.length);pos.forEach(([u,v],i)=>{const[x,z]=Q(u,v);I.setMatrixAt(i,new THREE.Matrix4().makeRotationY(-A.a-Math.PI/2).setPosition(x,y+.1,z))});I.computeBoundingSphere();I.castShadow=true;I.userData.vd=2200;I.userData.no=1;W.grp.add(I)}for(const[u,v]of pos)pol(u-2.2,v-13,u+2.2,v+13,5)}}
}
