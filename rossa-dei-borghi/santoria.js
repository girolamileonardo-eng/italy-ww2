// Santoria: città sul mare in onore di Santoro. Porto, faro, spiaggia, isola con fortezza, idroscalo.
// Tutti i personaggi sono grandi e ciccioni, come chiesto da Leonardo.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {SAN,suolo,rng,clamp,lerp} from './geo.js';

export function costruisciSantoria({W,addSol,LU,L,io,q}){
 const C=SAN,y=C.y,r=rng(2027),TAU=Math.PI*2,no=g=>g.index?g.toNonIndexed():g;
 const met=(g,mt,x=0,yy=0,z=0,ry=0,vd=1400,om=true)=>{const o=new THREE.Mesh(g,mt);o.position.set(x,yy,z);o.rotation.y=ry;o.castShadow=om;o.receiveShadow=true;o.userData.vd=vd;W.grp.add(o);return o};
 const vc=new THREE.MeshLambertMaterial({vertexColors:true,side:2});
 const col=(g,c)=>{g=no(g);for(const k of Object.keys(g.attributes))if(k!='position'&&k!='normal')g.deleteAttribute(k);
  const n=g.attributes.position.count,a=new Float32Array(n*3),t=new THREE.Color(c);
  for(let i=0;i<n;i++)a.set([t.r,t.g,t.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
 const B=()=>{const G=[],o={G,
  box:(c,l,h,p,x,yy,z,ry=0)=>{G.push(col(new THREE.BoxGeometry(l,h,p).rotateY(ry).translate(x,yy+h/2,z),c));return o},
  cil:(c,a,b,h,x,yy,z,n=14)=>{G.push(col(new THREE.CylinderGeometry(a,b,h,n).translate(x,yy+h/2,z),c));return o},
  cono:(c,a,h,x,yy,z,n=14)=>{G.push(col(new THREE.ConeGeometry(a,h,n).translate(x,yy+h/2,z),c));return o},
  palla:(c,a,x,yy,z,sx=1,sy=1,sz=1)=>{G.push(col(new THREE.SphereGeometry(a,12,9).scale(sx,sy,sz).translate(x,yy,z),c));return o},
  toro:(c,R,a,x,yy,z)=>{G.push(col(new THREE.TorusGeometry(R,a,8,36).rotateX(Math.PI/2).translate(x,yy,z),c));return o},
  fine:()=>mergeGeometries(G)};return o};
 const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
 const pann=(R,w,h,x,yy,z,ry,bg='#0d4a63',fg='#fff')=>{
  const t=cv(512,Math.max(32,Math.round(512*h/w)),(g,a,b)=>{g.fillStyle=bg;g.fillRect(0,0,a,b);g.fillStyle=fg;
   g.textAlign='center';g.textBaseline='middle';let f=b*.76/R.length;
   do g.font=`800 ${f--}px "Barlow Condensed",sans-serif`;while(Math.max(...R.map(t=>g.measureText(t).width))>a*.9);
   R.forEach((t,i)=>g.fillText(t,a/2,b*(.12+.76*(i+.5)/R.length)))});
  const mt=new THREE.MeshLambertMaterial({side:2,map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.35});
  const o=met(new THREE.PlaneGeometry(w,h),mt,x,yy,z,ry,Math.max(360,w*42),false);o.userData.no=1;return o};
 const quad=(x,z,ry,l,p)=>{const c=Math.cos(ry),s=Math.sin(ry);
  return[[-l/2,-p/2],[l/2,-p/2],[l/2,p/2],[-l/2,p/2]].map(([u,v])=>[x+u*c+v*s,z-u*s+v*c])};
 const solido=(x,z,l,p,top,ry=0)=>addSol(quad(x,z,ry,l,p),top);

 // ---------- mare ----------
 const mareMt=new THREE.MeshLambertMaterial({color:0x1b7fa8,transparent:true,opacity:.84});
 const mare=met(new THREE.PlaneGeometry(2600,2400).rotateX(-Math.PI/2),mareMt,-7950,C.mare,3750,0,6000,false);
 mare.userData.no=1;mare.userData.fermo=0;
 const mare2=met(new THREE.PlaneGeometry(2400,900).rotateX(-Math.PI/2),mareMt,-6700,C.mare,4550,0,6000,false);
 mare2.userData.no=1;mare2.userData.fermo=0;

 // ---------- edifici del lungomare e del centro ----------
 const facc=(base,vetro)=>{const f=on=>cv(256,256,(g,w,h)=>{const rr=rng(base.length*31+base.charCodeAt(1));
   g.fillStyle=on?'#000':base;g.fillRect(0,0,w,h);
   for(let j=0;j<6;j++)for(let i=0;i<6;i++){const acc=rr()<.3;
    g.fillStyle=on?(acc?'#ffe2a8':'#000'):(acc?'#cfe4e2':vetro);
    if(!on||acc)g.fillRect(i*w/6+5,j*h/6+7,w/6-10,h/6-16)}
   if(!on){g.fillStyle='rgba(255,255,255,.55)';for(let j=0;j<6;j++)g.fillRect(0,j*h/6,w,3)}});
  const a=f(0),e=f(1);for(const t of[a,e])t.wrapS=t.wrapT=THREE.RepeatWrapping;
  const mt=new THREE.MeshLambertMaterial({map:a,emissiveMap:e,emissive:0xffffff,emissiveIntensity:.05});
  mt.userData.k=1.6;(W.wins??=[]).push(mt);return mt};
 const FA=['#f2e3c2','#f6c9a0','#e8a7a0','#bcd8c8','#f4f0e2','#a8c8dc'].map(c=>facc(c,'#33505e'));
 const fondi=FA.map(()=>[]),tetti=B(),base=B();
 const uvS=g=>{g=no(g);const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;
  for(let i=0;i<p.count;i++){const x=p.getX(i),yy=p.getY(i),z=p.getZ(i);
   if(Math.abs(n.getY(i))>.7)u.setXY(i,.002,.004);else u.setXY(i,(Math.abs(n.getX(i))>Math.abs(n.getZ(i))?z:x)/24,yy/24)}return g};
 const palazzo=(x,z,l,p,h)=>{const mt=(r()*FA.length)|0;
  fondi[mt].push(uvS(new THREE.BoxGeometry(l,h,p).translate(x,y+h/2,z)));
  tetti.box(0xb4552f,l+1.2,1.6,p+1.2,x,y+h,z).box(0x9c4526,l*.55,2.2,p*.55,x,y+h+1.4,z);
  base.box(0xe8e2d2,l+1,.9,p+1,x,y-.2,z);solido(x,z,l,p,y+h)};
 const libero=(x,z)=>Math.hypot(x-C.x,z-C.z)>105&&Math.abs(z-3700)>26&&Math.abs(z-3400)>22&&Math.abs(z-3860)>22
  &&Math.abs(x+7120)>30&&Math.abs(x+6850)>24&&Math.abs(x+6600)>24&&Math.abs(x+6400)>22
  &&Math.hypot(x+6600,z-3500)>80&&Math.hypot(x+6850,z-3350)>60;
 for(let x=-7040;x<=-6320;x+=52)for(let z=3300;z<=4000;z+=58){
  const bx=x+(r()-.5)*14,bz=z+(r()-.5)*16;if(!libero(bx,bz)||r()<.16)continue;
  const vicinoMare=clamp((bx+7120)/500,0,1);
  palazzo(bx,bz,24+r()*14,22+r()*12,15+r()*22+vicinoMare*16)}
 fondi.forEach((G,i)=>{if(G.length)met(mergeGeometries(G),FA[i],0,0,0,0,2600)});
 met(tetti.fine(),vc,0,0,0,0,2200);met(base.fine(),vc,0,0,0,0,1200,false);

 // ---------- piazza con la statua di Santoro ----------
 const pz=B();
 pz.cil(0xe6ddc8,52,54,.5,C.x,y,C.z,40).cil(0xd8cdb2,34,36,.55,C.x,y+.45,C.z,36)
   .cil(0xcbbfa2,15,17,.6,C.x,y+.95,C.z,28);
 // piedistallo e statua: Santoro grande e ciccione, braccia aperte verso il mare
 pz.box(0x9a8f78,11,3,11,C.x,y+1.4,C.z).box(0xb2a68c,8.6,4.5,8.6,C.x,y+4.4,C.z)
   .box(0x8a7f68,10,.8,10,C.x,y+8.9,C.z);
 const sy=y+9.7;
 pz.cil(0x7d7462,1.5,2.1,5.5,C.x-1.7,sy,C.z,10).cil(0x7d7462,1.5,2.1,5.5,C.x+1.7,sy,C.z,10) // gambe
   .palla(0x8d8270,4.6,C.x,sy+8.6,C.z,1.05,1.12,.92)                                     // pancia
   .palla(0x8d8270,3.4,C.x,sy+13.2,C.z,1.15,.8,.9)                                       // petto
   .palla(0xa29882,2.15,C.x,sy+17.2,C.z,1,1.12,.95)                                      // testa
   .palla(0x6d6454,1.5,C.x,sy+16.1,C.z-1.5,1,.75,.7)                                     // barba
   .cono(0x1f7fa8,2.5,2.6,C.x,sy+18.6,C.z,14)                                            // cappello da marinaio
   .cil(0x8d8270,.95,1.15,7.5,C.x-5.6,sy+10.5,C.z,9).cil(0x8d8270,.95,1.15,7.5,C.x+5.6,sy+10.5,C.z,9) // braccia
   .palla(0xa29882,1.15,C.x-6.4,sy+18.2,C.z).palla(0xa29882,1.15,C.x+6.4,sy+18.2,C.z);   // mani
 met(pz.fine(),vc,0,0,0,0,3200);solido(C.x,C.z,12,12,y+30);
 pann(['SANTORO'],13,2.2,C.x,y+6.6,C.z+4.45,0,'#0d4a63','#ffd98a');
 pann(['SANTORIA'],34,5,C.x,y+24,C.z-58,0,'#0d4a63','#ffd98a');
 LU.push({c:'citta',n:'Santoria, Piazza Santoro',x:C.x,z:C.z+42,a:Math.PI});
 LU.push({c:'mon',n:'Statua di Santoro',x:C.x+18,z:C.z+30,a:Math.PI*.75});

 // ---------- porto, banchine, gru, container, idroscalo ----------
 const po=B();
 po.box(0xb9b2a2,560,2.2,46,-6780,C.mare-1.2,4102)                 // banchina sud
   .box(0xb9b2a2,44,2.2,300,-7145,C.mare-1.2,3950)                 // banchina ovest
   .box(0x8f887a,560,.7,3,-6780,C.mare+.9,4126);
 const cont=[0xc23b2e,0x1f6fb4,0x2e8b57,0xe08a1a,0x7a4a9e];
 for(let i=0;i<26;i++){const x=-7000+r()*460,z=4086+(r()<.5?0:26);
  po.box(cont[(r()*cont.length)|0],12,5.2,5,x,C.mare+1+(r()<.3?5.2:0),z,r()<.5?0:Math.PI/2)}
 for(const gx of[-6960,-6680]){ // gru da carico
  po.box(0xd8dde0,2.2,34,2.2,gx-11,C.mare+1,4096).box(0xd8dde0,2.2,34,2.2,gx+11,C.mare+1,4096)
    .box(0x1f7fa8,30,2.6,3,gx,C.mare+34,4096).box(0x1f7fa8,3,2.2,44,gx,C.mare+36,4118)
    .box(0x33505e,.35,20,.35,gx,C.mare+16,4136).box(cont[(r()*5)|0],11,4.8,4.6,gx,C.mare+11,4136)}
 // molo del faro
 po.box(0xa8a08e,190,2,13,-7260,C.mare-1,4080);
 met(po.fine(),vc,0,0,0,0,2200);
 solido(-6780,4102,560,46,C.mare+8);solido(-7145,3950,44,300,C.mare+8);
 pann(['PORTO DI SANTORIA'],30,3.4,-6780,y+9,4076,0,'#0d4a63','#ffd98a');
 LU.push({c:'citta',n:'Porto di Santoria',x:-6780,z:4062,a:Math.PI});
 // idroscalo: pontile e idrovolante ormeggiato
 const id=B();
 id.box(0x8a6a44,70,1,9,-7240,C.mare+.2,3820);
 const ix=-7290,iz=3820,iy=C.mare+1.6;
 id.cil(0xf2f0e8,1.7,2.3,17,ix,iy,iz,12).box(0x1f7fa8,15,.5,3.4,ix,iy+3.6,iz)
   .box(0x1f7fa8,4.5,.4,9,ix,iy+3.4,iz+8.6).box(0xc23b2e,.5,4.2,3.6,ix,iy+3.2,iz+9.4)
   .cil(0xd8dde0,.62,.62,11,ix-5.6,iy-1.7,iz,9).cil(0xd8dde0,.62,.62,11,ix+5.6,iy-1.7,iz,9)
   .box(0x33505e,3.4,1.5,.3,ix,iy+2.5,iz-6.4);
 met(id.fine(),vc,0,0,0,0,1600);
 pann(['IDROSCALO'],15,2.2,-7195,y+5,3820,-Math.PI/2,'#0d4a63','#ffd98a');
 LU.push({c:'citta',n:'Idroscalo di Santoria',x:-7195,z:3820,a:-Math.PI/2});

 // ---------- faro ----------
 const fa=B(),fx=-7345,fz=4080;
 fa.cil(0xe8e2d2,7.5,9,7,fx,C.mare,fz,18);
 for(let i=0;i<5;i++)fa.cil(i%2?0xf2f0e8:0xc23b2e,4.6-i*.32,5-i*.32,7.4,fx,C.mare+7+i*7.4,fz,18);
 fa.cil(0x33505e,4.4,4.4,1.2,fx,C.mare+44,fz,18).cil(0xffe9a8,2.7,2.7,4.4,fx,C.mare+45.2,fz,14)
   .cono(0x33505e,4.6,4.6,fx,C.mare+49.6,fz,18);
 met(fa.fine(),vc,0,0,0,0,4200);solido(fx,fz,15,15,C.mare+54);
 const fascio=met(new THREE.ConeGeometry(16,190,18,1,true).rotateZ(Math.PI/2).translate(95,0,0),
  new THREE.MeshBasicMaterial({color:0xfff2b0,transparent:true,opacity:.16,depthWrite:false,side:2}),
  fx,C.mare+47.4,fz,0,4200,false);
 fascio.userData.no=1;fascio.userData.fermo=0;
 LU.push({c:'mon',n:'Faro di Santoria',x:-7195,z:4080,a:-Math.PI/2});

 // ---------- spiaggia: ombrelloni e asciugamani ----------
 const sp=B(),umb=[0xe04a3a,0xf2b90f,0x1f9db4,0xf27ab0,0x2e8b57,0xf4f0e2];
 for(let i=0;i<70;i++){const x=-7215+r()*55,z=3220+r()*620,yy=Math.max(C.mare+.4,suolo(x,z)+.15);
  sp.cil(0xe8e2d2,.09,.09,3.1,x,yy,z,6).cono(umb[(r()*umb.length)|0],2.5,1.15,x,yy+2.7,z,10)
    .box(umb[(r()*umb.length)|0],3.4,.14,1.7,x+2.6,yy+.05,z+1,r()*3)}
 met(sp.fine(),vc,0,0,0,0,1100,false);
 LU.push({c:'citta',n:'Spiaggia di Santoria',x:-7145,z:3560,a:-Math.PI/2});

 // ---------- barche ormeggiate ----------
 const ba=B();
 const scafo=(x,z,ry,c,l=13)=>{const cs=Math.cos(ry),sn=Math.sin(ry),P=(u,v)=>[x+u*cs+v*sn,z-u*sn+v*cs];
  let[a,b]=P(0,0);ba.box(c,l,2.4,l*.34,a,C.mare-.7,b,ry);
  [a,b]=P(l*.58,0);ba.box(c,l*.34,2,2.2,a,C.mare-.5,b,ry);
  [a,b]=P(-l*.1,0);ba.box(0xf4f0e2,l*.42,2.6,l*.26,a,C.mare+1.5,b,ry);
  [a,b]=P(-l*.1,0);ba.box(0x33505e,l*.44,.9,l*.28,a,C.mare+3.2,b,ry);
  [a,b]=P(l*.22,0);ba.cil(0x8a6a44,.16,.16,l*.95,a,C.mare+1.4,b,7)};
 for(let i=0;i<14;i++)scafo(-7060+i*46,4168+(i%2)*26,Math.PI/2+(r()-.5)*.24,cont[(r()*5)|0],11+r()*7);
 for(let i=0;i<7;i++)scafo(-7205,3840+i*42,0,cont[(r()*5)|0],10+r()*6);
 met(ba.fine(),vc,0,0,0,0,1600);

 // ---------- isola con la fortezza ----------
 const iso=B(),[ixx,izz]=C.isola,iy2=C.y+11;
 iso.cil(0xcbbfa2,150,168,7,ixx,iy2-4,izz,26);
 for(let i=0;i<10;i++){const a=i/10*TAU,x=ixx+Math.cos(a)*128,z=izz+Math.sin(a)*128;
  iso.cil(0xb2a68c,13,15,34,x,iy2,z,14).cono(0x9c4526,15.5,11,x,iy2+34,z,14);
  const a2=(i+.5)/10*TAU,x2=ixx+Math.cos(a2)*128,z2=izz+Math.sin(a2)*128;
  iso.box(0xbfb198,82,22,9,x2,iy2,z2,-a2+Math.PI/2)}
 iso.box(0xd8cdb2,64,44,64,ixx,iy2,izz).box(0x9c4526,70,7,70,ixx,iy2+44,izz)
   .cil(0xb2a68c,17,19,58,ixx,iy2,izz,16).cono(0x1f7fa8,20,17,ixx,iy2+58,izz,16)
   .cil(0xe8e2d2,.35,.35,22,ixx,iy2+72,izz,7).box(0xc23b2e,11,6.4,.35,ixx+5.6,iy2+86,izz)
   .box(0x33505e,13,19,2,ixx+128,iy2,izz);
 met(iso.fine(),vc,0,0,0,0,4200);solido(ixx,izz,90,90,iy2+76);
 LU.push({c:'mon',n:'Fortezza di Santoria',x:ixx+150,z:izz,a:Math.PI});

 // ---------- personaggi: tutti grandi e ciccioni ----------
 const ge=B();
 const ciccione=(x,z,ry,vestito,pelle=0xe6bd9c,cappello)=>{
  const cs=Math.cos(ry),sn=Math.sin(ry),P=(u,v)=>[x+u*cs+v*sn,z-u*sn+v*cs],yy=suolo(x,z);
  let[a,b]=P(-.34,0);ge.cil(0x33505e,.3,.36,1.05,a,yy,b,8);
  [a,b]=P(.34,0);ge.cil(0x33505e,.3,.36,1.05,a,yy,b,8);
  ge.palla(vestito,.92,x,yy+1.72,z,1.08,1.14,.94);                 // pancia grande
  ge.palla(vestito,.72,x,yy+2.55,z,1.18,.78,.92);                  // petto largo
  ge.palla(pelle,.47,x,yy+3.42,z,1,1.1,.95);                       // testa
  [a,b]=P(-1.02,.1);ge.cil(pelle,.24,.3,1.55,a,yy+1.55,b,8);       // braccia grosse
  [a,b]=P(1.02,.1);ge.cil(pelle,.24,.3,1.55,a,yy+1.55,b,8);
  if(cappello!==undefined)ge.cil(cappello,.62,.68,.34,x,yy+3.78,z,12).cil(cappello,.42,.5,.42,x,yy+4.05,z,12)};
 const vestiti=[0x1f6fb4,0xc23b2e,0xf2b90f,0x2e8b57,0xf27ab0,0xf4f0e2,0xe08a1a];
 const pelli=[0xd9a583,0xe6bd9c,0xc68f6d,0xa9764f];
 const metti=(x,z,ry,cappello)=>ciccione(x,z,ry,vestiti[(r()*vestiti.length)|0],pelli[(r()*pelli.length)|0],cappello);
 for(let i=0;i<16;i++){const a=r()*TAU,rr2=24+r()*34;metti(C.x+Math.cos(a)*rr2,C.z+Math.sin(a)*rr2,r()*TAU,r()<.6?0xf4f0e2:undefined)}
 for(let i=0;i<14;i++)metti(-7040+r()*520,4068+(r()-.5)*16,r()*TAU,0x1f6fb4);            // marinai al porto
 for(let i=0;i<16;i++)metti(-7195+r()*40,3260+r()*560,-Math.PI/2+(r()-.5),r()<.7?0xf2b90f:undefined); // bagnanti
 for(let i=0;i<12;i++)metti(-7095+(r()-.5)*8,3260+r()*720,r()*TAU,r()<.5?0xf4f0e2:undefined);        // lungomare
 for(let i=0;i<8;i++)metti(-6640+r()*90,3445+(r()-.5)*14,r()*TAU,0x33505e);              // stazione
 met(ge.fine(),vc,0,0,0,0,900);

 // ---------- insegne e luoghi ----------
 pann(['SANTORIA'],26,4.2,-7120,y+13,3700,-Math.PI/2,'#0d4a63','#ffd98a');
 pann(['STAZIONE · PORTO'],20,2.6,-6600,y+8,3452,0,'#0d4a63','#ffd98a');
 LU.push({c:'citta',n:'Santoria, lungomare',x:-7100,z:3700,a:-Math.PI/2});
 LU.push({c:'citta',n:'Santoria, centro',x:C.x+90,z:C.z,a:Math.PI});

 const S=L.santoria={nome:(x,z)=>Math.hypot(x-C.x,z-C.z)<C.R+180
   ?'Santoria<small>città sul mare · in onore di Santoro</small>':''};
 let tt=0;
 S.tutto=dt=>{tt+=dt;const vic=Math.hypot(io.x-C.x,io.z-C.z)<2600;
  mare.visible=mare2.visible=fascio.visible=vic;if(!vic)return;
  fascio.rotation.y=tt*.55;
  mare.position.y=C.mare+Math.sin(tt*.8)*.14;mare2.position.y=C.mare+Math.sin(tt*.8+1.3)*.14};
 S.tutto(0);
 return S;
}
