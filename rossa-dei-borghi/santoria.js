// Santoria: città sul mare in onore di Santoro. Porto, faro, spiaggia, isola con fortezza, idroscalo.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {edifici,MODELLI as ME} from './edif.js';
import {mare as mare0} from './mare.js';
import {pianta} from './verde.js';
import {pezzi,misure} from './esterni.js';
import {nearestS,SAN,suolo,rng,clamp,lerp} from './geo.js';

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
 const MA=mare0(C.mare,suolo,[-8900,2500,-5900,4950],q),mareMt=MA.m;
 // un mare solo, fino all'orizzonte: dove il terreno è più alto lo copre la terra
 const mare=met(new THREE.PlaneGeometry(27000,28000).rotateX(-Math.PI/2),mareMt,-18500,C.mare,16100,0,0,false);
 mare.userData.no=1;mare.userData.fermo=0;mare.receiveShadow=false;mare.castShadow=false;

 // ---------- edifici del lungomare e del centro ----------
 const ED=edifici(W,q,3000),rE=rng(515),solidi0=[];
 const libero=(x,z,l=30,p=24)=>{const a=l/2+3,b=p/2+3;if(Math.hypot(x-C.x,z-C.z)<62+Math.max(l,p)/2||Math.hypot(x+6400,z-3885)<34+l/2+3||x+a>-6345||z+b>4056||z-b<3240)return false;
  for(const[w,P]of C.vie)for(let i=1;i<P.length;i++){const[x0,z0]=P[i-1],[x1,z1]=P[i],n=Math.ceil(Math.hypot(x1-x0,z1-z0)/6);for(let k=0;k<=n;k++){const u=x0+(x1-x0)*k/n,v=z0+(z1-z0)*k/n;if(Math.abs(u-x)<a+w/2+1.5&&Math.abs(v-z)<b+w/2+1.5)return false}}
  for(const u of[-l/2,0,l/2])for(const v of[-p/2,p/2])if(nearestS(x+u,z+v).d<9)return false;
  return Math.abs(suolo(x-a,z-b)-y)<1.2&&Math.abs(suolo(x+a,z+b)-y)<1.2&&!solidi0.some(e=>Math.abs(e.x-x)<(e.l+l)/2+7&&Math.abs(e.z-z)<(e.p+p)/2+9)};
 const casa=(x,z,l,p,h,o={})=>{const e={x,z,l,p,h,y:y-.05,...o};solidi0.push(e);solido(x,z,l,p,y+h);
  const u=rE(),gr=.9+rE()*.16;
  // alberghi verso il mare; in centro case basse su due file, schiena contro schiena, così ogni via ha una facciata
  if(o.giro){const n=Math.max(1,Math.round(p/21)),w=p/n;for(let i=0;i<n;i++){const t='santoria_albergo_'+((i+(u*2|0))%2?'a':'b'),T=ME[t];ED.metti(t,x,y-.05,z-p/2+w*(i+.5),-Math.PI/2,w/T.larghezza,Math.max(.9,Math.min(1.15,h/T.altezza)),l/T.profondita*.97,gr)}return}
  const n=Math.max(1,Math.round(l/10.5)),w=l/n;for(let i=0;i<n;i++)for(const v of[1,-1]){const t='santoria_casa_'+['bianca','azzurra','pesca','gialla'][rE()*4|0],T=ME[t];ED.metti(t,x-l/2+w*(i+.5),y-.05,z+v*p/4,v>0?0:Math.PI,w/T.larghezza,.94+rE()*.2,p/2/T.profondita,.9+rE()*.16)}};
 // alberghi sul lungomare, case accostate in centro
 for(let z=3262;z<4040;z+=6){const p=30+r()*16;if(libero(-7082,z,18,p)){casa(-7082,z,18,p,18+r()*9,{intero:1,giro:1});z+=p}}
 for(let z=3262;z<=4040;z+=8)for(let x=-7050;x<=-6350;x+=7){const l=20+r()*22,p=13+r()*4;if(libero(x,z,l,p)&&r()>.05)casa(x,z,l,p,10+r()*10)}
 // sulla spiaggia: stabilimenti, ristoranti e capanni dei pescatori
 for(const[t,z]of[['santoria_stabilimento',3330],['santoria_ristorante_mare',3450],['santoria_stabilimento',3570],['santoria_ristorante_mare',3690],['santoria_capanno_pescatori',3270],['santoria_capanno_pescatori',3755]]){const T=ME[t],x=-7146,g=Math.max(...[-6,0,6].flatMap(a=>[-8,0,8].map(b=>suolo(x+a,z+b))));ED.metti(t,x,g-.1,z,-Math.PI/2);solido(x,z,T.profondita,T.larghezza,g+T.altezza)}
 ED.fine();W.edSan=ED;
 // viali: palme sul lungomare, alberi e lampioni lungo le strade
 {const PA=[],AL=[],LA=[],PC=[],occ=(x,z)=>solidi0.some(e=>Math.abs(e.x-x)<e.l/2+1.6&&Math.abs(e.z-z)<e.p/2+1.6)||C.vie.some(([w,P])=>P.some((p,i)=>{if(!i)return 0;const q0=P[i-1],dx=p[0]-q0[0],dz=p[1]-q0[1],L2=dx*dx+dz*dz,t=clamp(((x-q0[0])*dx+(z-q0[1])*dz)/L2,0,1);return Math.hypot(q0[0]+dx*t-x,q0[1]+dz*t-z)<w/2+1.1}));
  for(const[w,P]of C.vie)for(let i=1;i<P.length;i++){const[x0,z0]=P[i-1],[x1,z1]=P[i],L0=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/L0,uz=(z1-z0)/L0,co=x0==x1&&x0==-7110;for(let d=7,k=0;d<L0-5;d+=co?9:12,k++)for(const s of[-1,1]){const o=w/2+2.1,x=x0+ux*d-uz*o*s,z=z0+uz*d+ux*o*s;if(occ(x,z))continue;const yy=suolo(x,z);if(k%3==2)LA.push([x,yy,z,Math.atan2(-ux,-uz)+Math.PI/2]);else(co?PA:AL).push([x,yy-.05,z,r()*6.28,.85+r()*.4]);if(co&&k%3==0&&s>0)PC.push([x-1.6,yy,z+3,-Math.PI/2])}}
  for(let i=0;i<26;i++){const a=i/26*TAU;PA.push([C.x+Math.cos(a)*48,y+.4,C.z+Math.sin(a)*48,a,1.1])}
  for(let i=0;i<220&&AL.length<(q.lite?230:420);i++){const x=-7060+r()*700,z=3260+r()*780;if(!occ(x,z)&&Math.hypot(x-C.x,z-C.z)>56&&Math.hypot(x+6400,z-3885)>32)AL.push([x,suolo(x,z)-.05,z,r()*6.28,.8+r()*.6])}
  for(let i=0;i<34;i++){const a=r()*TAU,d=176+r()*60,x=C.isola[0]+Math.cos(a)*d,z=C.isola[1]+Math.sin(a)*d,g=suolo(x,z);if(g>C.mare+1.5)PA.push([x,g-.05,z,a,.9+r()*.5])}
  for(const[t,l,v]of[['palma',PA,900],['albero',AL,700],['lampione',LA,420],['panchina',PC,220]]){const Z={};for(const e of l)(Z[Math.floor(e[0]/140)+'|'+Math.floor(e[2]/140)]??=[]).push(e);for(const k in Z){const o=pianta(t,Z[k]);o.userData.vd=v+(q.lite?-150:200);W.grp.add(o)}}}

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
 // marina: pontili di legno a pettine davanti alla spiaggia, con barche vere; alcune si guidano (ormeggi)
 const OR=[],FE={};{const W1=B(),pal=(x,z,l,p)=>{W1.box(0x8a6d4c,l,.25,p,x,C.mare+.75,z);for(let u=-l/2+1;u<=l/2;u+=6)for(const v of[-p/2+.2,p/2-.2])W1.cil(0x5d4a36,.16,.16,3.6,x+u,C.mare-2.2,z+v,6);addSol(quad(x,z,0,l,p),C.mare+1)},ferma=(k,x,z,ry)=>(FE[k]??=[]).push([x,z,ry]);
  for(const[z0,n]of[[3300,9],[3420,9],[3560,8]]){let xr=-7200;while(suolo(xr,z0)>C.mare+.2&&xr>-7330)xr-=2;const L0=n*15+10;pal(xr-L0/2+10,z0,L0+24,3.2);for(let i=0;i<n;i++)for(const s of[-1,1]){const x=xr-16-i*15,gr=i>=n-2,k=gr?['yacht_20m','catamarano','yacht_20m'][(r()*3)|0]:['motoscafo','barca_vela','motoscafo_sportivo','gommone','peschereccio','barca_vela','motoscafo'][(r()*7)|0],g=misure(k),z=z0+s*(1.6+g.lunghezza/2+1.2);if(suolo(x,z)>C.mare-1.2||r()<.1)continue;const gu={motoscafo:'motoscafo',motoscafo_sportivo:'offshore',gommone:'gommone',yacht_20m:'yacht',barca_vela:'vela',catamarano:'catam',peschereccio:'pesch'}[k];if((i+(s>0))%4==1&&!OR.some(o=>o[0]==gu&&Math.abs(o[2]-z)<60))OR.push([gu,x,z,s*Math.PI/2*-1]);else ferma(k,x,z,s*Math.PI/2*-1)}
   LU.push({c:'citta',n:'Marina di Santoria, pontile '+(z0==3300?1:z0==3420?2:3),x:xr+6,z:z0+4,a:-Math.PI/2})}
  OR.push(['motoacqua',-7262,3490,Math.PI],['motoacqua',-7262,3498,Math.PI],['megayacht',-7440,3700,Math.PI*.9],['traghetto',-6840,4152,0],['aliscafo',-6930,4146,0],['motoscafo',-7000,4140,0]);
  ferma('yacht_45m',-7520,3480,2.6);ferma('barca_vela',-7600,3850,.8);ferma('barca_vela',-7700,3560,2.2);ferma('traghetto_auto',-6650,4152,0);ferma('peschereccio',-6560,4142,0);ferma('peschereccio',-6530,4142,0);
  met(W1.fine(),vc,0,0,0,0,1400);const m4=new THREE.Matrix4();for(const k in FE)for(const[g,mt]of pezzi(k,'media')){const o=new THREE.InstancedMesh(g,mt,FE[k].length);FE[k].forEach(([x,z,a],i)=>o.setMatrixAt(i,m4.makeRotationY(a).setPosition(x,C.mare+.02,z)));o.castShadow=true;o.computeBoundingSphere();o.userData.vd=/yacht|traghetto/.test(k)?2400:1500;o.userData.no=1;W.grp.add(o)}
  for(const k in FE)for(const[x,z,a]of FE[k]){const g=misure(k);addSol(quad(x,z,a,g.lunghezza*.92,g.larghezza*.9),C.mare+1.4)}}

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

 // ---------- gente vera, bella grossa: passeggia sul lungomare, in piazza, al porto e in spiaggia ----------
 const gente=[],GI=[[C.x,C.z,20,50,18],[-6780,4066,4,60,12],[-7180,3500,4,120,12],[-7180,3760,4,90,8],[-7101,3420,2,60,10],[-7101,3800,2,60,10],[-6352,3640,3,30,8]];
 for(const[cx,cz,a0,a1,n]of GI)for(let i=0;i<n;i++)gente.push({cx,cz,a0,a1,t:1+(r()*9|0),f:r(),att:r()*9,x:0,z:0,ya:r()*6,k:'fermo'});
 const mira=g=>{const a=r()*TAU,d=g.a0+r()*(g.a1-g.a0);if(g.a0<10)return[g.cx+(r()-.5)*g.a0*2,g.cz+(r()-.5)*g.a1*2];return[g.cx+Math.cos(a)*d,g.cz+Math.sin(a)*d]};
 for(const g of gente){[g.x,g.z]=mira(g);g.m=[g.x,g.z]}
 const passeggio=dt=>{const F=L.F;if(!F)return;const o=F.strati.santoria=[];for(const g of gente){if((g.x-io.x)**2+(g.z-io.z)**2>200*200)continue;let k='fermo';if(g.att>0){g.att-=dt;g.f+=dt/F.durata(g.t,'fermo');if(g.att<=0)g.m=mira(g)}else{const dx=g.m[0]-g.x,dz=g.m[1]-g.z,d=Math.hypot(dx,dz);if(d<.3)g.att=2+r()*12;else{const v=Math.min(d,1.1*dt),w=Math.atan2(-dz,dx)-g.ya;g.x+=dx/d*v;g.z+=dz/d*v;g.f+=v/F.passo(g.t);g.ya+=Math.atan2(Math.sin(w),Math.cos(w))*Math.min(1,dt*6);k='cammina'}}o.push([g.t,g.x,Math.max(suolo(g.x,g.z),Math.hypot(g.x-C.x,g.z-C.z)<54?y+.5:-1e9)+.04,g.z,g.ya,F.riga(g.t,k,g.f),null,1.04,0,1.42,g])}};

 // ---------- insegne e luoghi ----------
 pann(['SANTORIA'],26,4.2,-7120,y+13,3700,-Math.PI/2,'#0d4a63','#ffd98a');
 pann(['STAZIONE · PORTO'],14,2,-6345,y+4.6,3664,-Math.PI/2,'#0d4a63','#ffd98a');
 LU.push({c:'citta',n:'Santoria, lungomare',x:-7100,z:3700,a:-Math.PI/2});
 LU.push({c:'citta',n:'Santoria, centro',x:C.x+90,z:C.z,a:Math.PI});

 const S=L.santoria={ormeggi:OR,case:solidi0,nome:(x,z)=>Math.hypot(x-C.x,z-C.z)<C.R+180||Math.hypot(x-C.isola[0],z-C.isola[1])<340
   ?'Santoria<small>città sul mare · in onore di Santoro</small>':''};
 let tt=0;
 S.tutto=dt=>{tt+=dt;const vic=Math.hypot(io.x-C.x,io.z-C.z)<2600;
  fascio.visible=vic;
  fascio.rotation.y=tt*.55;
  mare.position.y=C.mare+Math.sin(tt*.8)*.1;MA.t.value=tt;if(vic)passeggio(dt)};
 S.tutto(0);
 return S;
}
