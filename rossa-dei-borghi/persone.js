// Persone vere: modelli con scheletro (Microsoft Rocketbox, licenza MIT) alleggeriti a tre livelli e animati dalla scheda video,
// così centinaia di persone camminano con poche chiamate di disegno.
import {mosse} from './mosse.js';
import {immagine} from './immagini.js';
import * as THREE from 'three';
import {macchia} from './auto.js';
const DIR=import.meta.url;
export const SOLDATO=10,GIOCATORE=0,CIVILI=[1,2,3,4,5,6,7,8,9];
const COM=`attribute vec4 sj,sw,aF;uniform sampler2D uA;uniform vec2 uD;varying vec3 vT;
vec4 osso(float b,float k){return texture2D(uA,vec2((b*3.+k+.5)/uD.x,(aF.x+.5)/uD.y));}
vec4 r0,r1,r2;void pelle(){r0=osso(sj.x,0.)*sw.x+osso(sj.y,0.)*sw.y;r1=osso(sj.x,1.)*sw.x+osso(sj.y,1.)*sw.y;r2=osso(sj.x,2.)*sw.x+osso(sj.y,2.)*sw.y;
#ifdef FINE
r0+=osso(sj.z,0.)*sw.z+osso(sj.w,0.)*sw.w;r1+=osso(sj.z,1.)*sw.z+osso(sj.w,1.)*sw.w;r2+=osso(sj.z,2.)*sw.z+osso(sj.w,2.)*sw.w;
#else
float t=1./max(.01,sw.x+sw.y);r0*=t;r1*=t;r2*=t;
#endif
}`;
export async function caricaPersone(q){
 const[J,B]=await Promise.all([fetch(new URL('./persone.json',DIR)).then(r=>r.json()),fetch(new URL('./persone.bin',DIR)).then(r=>r.arrayBuffer())]);
 const gr=new THREE.Group();gr.name='persone';const LIM=q.lite?(q.shadow?[7,26,1]:[0,22,1]):[13,42,1],CAPI=[24,90,320];
 const tipi=J.persone.map((p,t)=>{
  let D9;try{D9=mosse(p,B)}catch(e){console.error('mosse',e);D9=new Uint16Array(B,p.a,p.H*p.B*12)}const A=new THREE.DataTexture(D9,p.B*3,p.H,THREE.RGBAFormat,THREE.HalfFloatType);A.minFilter=A.magFilter=THREE.LinearFilter;A.needsUpdate=true;
  const map=immagine(new URL('./pers-'+t+'.webp',DIR).href,'#7d6a5c');map.flipY=false;map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=q.lite?1:4;
  const tocca=(m,fine,ombra)=>{m.defines={...(m.defines||{}),...(fine?{FINE:1}:{})};m.onBeforeCompile=s=>{s.uniforms.uA={value:A};s.uniforms.uD={value:new THREE.Vector2(p.B*3,p.H)};
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+COM).replace('#include <beginnormal_vertex>','pelle();vec3 nn=normal;vec3 objectNormal=normalize(vec3(dot(r0.xyz,nn),dot(r1.xyz,nn),dot(r2.xyz,nn)));').replace('#include <begin_vertex>',(ombra?'pelle();':'')+'vec4 pp=vec4(position/16000.,1.);vec3 transformed=vec3(dot(r0,pp),dot(r1,pp),dot(r2,pp));vT=aF.yzw;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vT;');
   if(!ombra)s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
if(vT.x>=0.&&!(vMapUv.x>.5&&vMapUv.y<.5)){float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));${t==SOLDATO?'diffuseColor.rgb=vT*(.35+l*2.6);':'if(vMapUv.y<.5)diffuseColor.rgb*=vT;'}}`)};m.customProgramCacheKey=()=>'pers'+(fine?1:0)+(ombra?1:0)+(t==SOLDATO?1:0);return m};
  const liv=p.liv.map((l,k)=>{const g=new THREE.BufferGeometry(),ib=(o,n,T)=>new T(B,o,n);
   g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(ib(l.p,l.n*4,Int16Array)).filter((v,i)=>i%4<3),3));
   g.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(ib(l.nn,l.n*4,Int8Array),4),3,0,true));
   g.setAttribute('uv',new THREE.BufferAttribute(ib(l.uv,l.n*2,Uint16Array),2,true));g.setAttribute('sj',new THREE.BufferAttribute(ib(l.j,l.n*4,Uint8Array),4));g.setAttribute('sw',new THREE.BufferAttribute(ib(l.w,l.n*4,Uint8Array),4,true));g.setIndex(new THREE.BufferAttribute(ib(l.x,l.i,Uint16Array),1));
   const n=k==2&&t==SOLDATO?1500:CAPI[k],f=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);f.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aF',f);
   const m=new THREE.InstancedMesh(g,tocca(new THREE.MeshLambertMaterial({map,alphaTest:.45,side:k<2?THREE.DoubleSide:THREE.FrontSide}),k==0),n);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.count=0;m.castShadow=k<2&&q.shadow>0;m.receiveShadow=k==0;m.visible=false;
   if(m.castShadow)m.customDepthMaterial=tocca(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,alphaTest:0}),false,true);gr.add(m);return{m,f,n}});
  return{p,liv}});
 const OMB=new THREE.InstancedMesh(...macchia(),q.lite?50:110);OMB.count=0;OMB.frustumCulled=false;OMB.renderOrder=1;gr.add(OMB);const M2=new THREE.Matrix4();
 const strati={},M=new THREE.Matrix4(),Qn=new THREE.Quaternion(),E=new THREE.Euler(),P3=new THREE.Vector3(),S3=new THREE.Vector3(),FU=new THREE.Frustum(),PM=new THREE.Matrix4(),SF=new THREE.Sphere(new THREE.Vector3(),1.3);
 const F={gr,tipi,strati,
  // riga dell'animazione per una persona: clip e fase (in cicli, oppure secondi per le pose da fermo)
  riga(t,k,fase){const c=tipi[t].p.clip[k]||tipi[t].p.clip.fermo;fase-=Math.floor(fase);return c[0]+fase*c[1]},
  durata(t,k){const c=tipi[t].p.clip[k]||tipi[t].p.clip.fermo;return c[1]/c[2]},
  passo(t,corre){return tipi[t].p.passo[corre?1:0]},mani(t,r){return tipi[t].p.mani[Math.round(r)]||tipi[t].p.mani[0]},
  // una voce: [tipo, x, y, z, direzione, riga, tinta|null, scala, caduta]
  // colpire chi non è un personaggio completo: viaggiatori, passanti, gente dentro stazioni, metro, aeroporti e negozi
  sparo(ox,oy,oz,dx,dy,dz,max,largo=.36,solo){let b=null,bt=max;for(const s in strati){if(s=='omini'||solo&&s!=solo||F.no?.(s))continue;for(const v of strati[s]){const K=v[10]||v;if(K.giu||K.duro)continue;const ux=v[1]-ox,uz=v[3]-oz,h2=dx*dx+dz*dz||1e-6,t=(ux*dx+uz*dz)/h2;if(t<.15||t>bt)continue;const e=Math.hypot(ux-dx*t,uz-dz*t),y=oy+dy*t;if(e<largo&&y>v[2]-.05&&y<v[2]+1.95){bt=t;b=v}}}if(b)F.cade(b);return b&&{t:bt,x:b[1],y:b[2],z:b[3]}},
  // pugni e calci: chi è a portata davanti a te vola indietro, dopo qualche secondo si rialza, al quarto colpo resta giù
  mena(ox,oy,oz,dx,dz,r,f){let b=null,bd=r;const l=Math.hypot(dx,dz)||1;for(const s in strati){if(s=='omini'||F.no?.(s))continue;for(const v of strati[s]){if((v[10]||v).giu||Math.abs(v[2]-oy)>1.6)continue;const ux=v[1]-ox,uz=v[3]-oz,d=Math.hypot(ux,uz);if(d<bd&&(ux*dx+uz*dz)/(l*Math.max(d,.01))>.45){bd=d;b=v}}}
   if(b){const K=b[10]||b;K.botte=(K.botte||0)+f;F.cade(b,K.botte>=4?0:3.6+Math.random()*2,dx/l*f*.75,dz/l*f*.75)}return b},
  scoppio(x,y,z,r){let n=0;for(const s in strati)if(s!='omini'&&!F.no?.(s))for(const v of strati[s])if(!(v[10]||v).giu&&!(v[10]||v).duro&&Math.hypot(v[1]-x,v[2]+.9-y,v[3]-z)<r){F.cade(v);n++}return n},
  cade(v,dura=0,px=0,pz=0){(v[10]||v).giu={t:performance.now(),dura,px,pz,x:v[1],y:v[2],z:v[3],a:px||pz?Math.atan2(pz,-px):v[4],r:F.riga(v[0],'fermo',.3)}},
  disegna(C){PM.multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse);FU.setFromProjectionMatrix(PM);for(const T of tipi)for(const l of T.liv)l.c=0;const zo=(C.fov||60)/60;let no=0;
   for(const s in strati)for(const v of strati[s]){if(F.via&&F.via(s,v[1],v[3]))continue;const K9=v[10]||v;if(K9.giu){const G9=K9.giu,e=(performance.now()-G9.t)/1000;const D9=G9.dura||150;if(e>D9)K9.giu=null;else{const c9=Math.min(1,e*2.6,(D9-e)*1.6),s9=Math.min(1,e*2.4),u9=1-(1-s9)**2;v[1]=G9.x+(G9.px||0)*u9;v[2]=G9.y+c9*.14;v[3]=G9.z+(G9.pz||0)*u9;v[4]=G9.a;v[5]=G9.r;v[8]=c9*1.5}}else if(v[8]&&s!='omini'&&s!='moto'&&s!='truppa')v[8]=0;const dx=v[1]-C.position.x,dy=v[2]-C.position.y,dz=v[3]-C.position.z,d=Math.sqrt(dx*dx+dy*dy+dz*dz)*zo;SF.center.set(v[1],v[2]+.9,v[3]);if(d>30&&!FU.intersectsSphere(SF))continue;let k=d<LIM[0]?0:d<LIM[1]?1:2;const T=tipi[v[0]];while(k<2&&T.liv[k].c>=T.liv[k].n)k++;const l=T.liv[k];if(l.c>=l.n)continue;const i=l.c++;
    if(d<34&&!v[8]&&no<OMB.instanceMatrix.count)OMB.setMatrixAt(no++,M2.makeScale(.95,1,.95).setPosition(v[1],v[2]+.035,v[3]));E.set(K9.giu?0:v[11]||0,v[4],v[8]||0,'YZX');M.compose(P3.set(v[1],v[2],v[3]),Qn.setFromEuler(E),S3.setScalar(v[7]||1));if(v[9])M.scale(S3.set(v[9],1,v[9]*.94));M.toArray(l.m.instanceMatrix.array,i*16);const a=l.f.array,c=v[6];a[i*4]=v[5];a[i*4+1]=c?c[0]:-1;a[i*4+2]=c?c[1]:0;a[i*4+3]=c?c[2]:0}
   OMB.count=no;OMB.instanceMatrix.needsUpdate=true;for(const T of tipi)for(const l of T.liv){l.m.count=l.c;l.m.visible=l.c>0;if(l.c){l.m.instanceMatrix.needsUpdate=true;l.f.needsUpdate=true}}}};
 return F}
// ---- viaggiatori sulle banchine: camminano, aspettano, parlano, salgono sul treno
const pick=a=>a[Math.random()*a.length|0],ran=(a,b)=>a+Math.random()*(b-a);
export function viaggiatori(F,W,q){
 const N=q.lite?(q.shadow?13:7):20,R=q.lite?170:240;let tt=0;
 const dove=(b,u,v)=>{const n=b.p.length-1,f=Math.max(0,Math.min(n-1e-3,u/b.L*n)),i=f|0,t=f-i,A=b.p[i],B=b.p[i+1],o=v-7;return[A[0]+(B[0]-A[0])*t+(A[3]+(B[3]-A[3])*t)*o,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t+(A[4]+(B[4]-A[4])*t)*o]};
 const nasci=(b,v)=>{v.t=pick(CIVILI);v.u=v.u??ran(8,b.L-8);v.v=ran(5.7,9);v.f=Math.random();v.att=ran(0,14);v.par=0;v.vel=ran(1.05,1.55);v.tu=v.u;v.tv=v.v;v.via=0;v.yaw=ran(0,6.28);v.sc=ran(.95,1.04);return v};
 const popola=b=>{b.g=[];for(let i=0;i<N;i++){const v=nasci(b,{});if(i%5==1&&b.g.length){const a=b.g[i-1];v.u=v.tu=Math.min(b.L-3,a.u+.85);v.v=v.tv=a.v+ran(-.2,.2);v.att=a.att=ran(12,40);v.par=a.par=1;const A=dove(b,a.u,a.v),B=dove(b,v.u,v.v);a.yaw=Math.atan2(-(B[2]-A[2]),B[0]-A[0]);v.yaw=a.yaw+Math.PI}b.g.push(v)}};
 return function passo(dt,C){tt+=dt;const out=F.strati.staz=[];for(const b of W.pianali||[]){const dx=b.x-C.position.x,dz=b.z-C.position.z;if(dx*dx+dz*dz>(R+b.L/2)**2){b.g=null;continue}if(!b.g)popola(b);
   if(b.apre>0)b.apre-=dt;
   for(const v of b.g){if(v.via){v.via-=dt;if(v.via<=0){nasci(b,v);v.u=pick([2,b.L-2]);v.v=ran(6,9);v.tu=ran(12,b.L-12);v.tv=ran(5.8,9);v.att=0}continue}
    // porte aperte: chi è vicino al binario sale
    if(b.apre>0&&!v.sale&&!v.par&&Math.random()<dt*.35){v.sale=1;v.att=0;v.tu=Math.round((v.u-4)/12.8)*12.8+4;v.tv=4.1}
    if(v.sale&&b.apre<=0){v.sale=0;v.tv=ran(5.8,8.5)}
    let k='fermo',fa;if(v.att>0){v.att-=dt;k=v.par?'parla':'fermo';v.f+=dt/F.durata(v.t,k);if(v.att<=0){v.par=0;v.tu=Math.max(4,Math.min(b.L-4,v.u+ran(-45,45)));v.tv=ran(5.8,9)}}
    else{const du=v.tu-v.u,dv=v.tv-v.v,d=Math.hypot(du,dv);if(d<.15){if(v.sale){v.sale=0;v.via=ran(15,40);continue}v.att=ran(4,22);v.par=0}else{const s=Math.min(d,v.vel*dt);v.u+=du/d*s;v.v+=dv/d*s;v.f+=s/F.passo(v.t);const A=dove(b,v.u,v.v),B=dove(b,v.u+du/d,v.v+dv/d),y=Math.atan2(-(B[2]-A[2]),B[0]-A[0]);v.yaw+=Math.atan2(Math.sin(y-v.yaw),Math.cos(y-v.yaw))*Math.min(1,dt*7);k='cammina'}}
    const p=dove(b,v.u,v.v);out.push([v.t,p[0],p[1],p[2],v.yaw,F.riga(v.t,k,v.f),null,v.sc,0,0,v])}}}}
