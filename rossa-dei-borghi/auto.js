// Automobili: un modello vero (CarConcept di Eric Chadwick per Khronos/DGG, CC BY 4.0, senza marchi) alleggerito a tre livelli
// e rimodellato per ottenere coupé, berline, SUV, familiari e utilitarie. La vernice riflette il cielo.
import * as THREE from 'three';
const DIR=import.meta.url;let D=null,PR=null,LITE=0,FINE=1;
export const pronte=()=>!!D;
export async function caricaAuto(q={}){LITE=q.lite?1:0;FINE=q.shadow||!q.lite?1:0;return PR??=(async()=>{const[J,B]=await Promise.all([fetch(new URL('./auto.json',DIR)).then(r=>r.json()),fetch(new URL('./auto.bin',DIR)).then(r=>r.arrayBuffer())]);
 const L=l=>({n:l.n,p:new Int16Array(B,l.p,l.n*4),q:new Int8Array(B,l.q,l.n*4),c:new Uint8Array(B,l.c,l.n*4),x:new Uint16Array(B,l.x,l.i)});return D={corpo:J.corpo.map(L),ruota:J.ruota.map(L)}})()}
const MAT={};
export function vernice(col,nero=0,liv=null){return MAT[col+'|'+nero+(liv?liv.k:'')]??=(()=>{const m=new THREE.MeshLambertMaterial({vertexColors:true}),T={value:new THREE.Color(col)};m.defines={LUC:1};m.onBeforeCompile=s=>{s.uniforms.uT=T;s.uniforms.uN={value:nero};if(liv){s.uniforms.uL={value:liv.t};s.uniforms.uD={value:new THREE.Vector4(liv.L,liv.W,liv.H,0)}}
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vNm;varying vec3 vPo,vNo;').replace('#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\nvNm=transformedNormal;vPo=position;vNo=normal;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uT;uniform float uN;varying vec3 vNm;varying vec3 vPo,vNo;'+(liv?'uniform sampler2D uL;uniform vec4 uD;':''))
 .replace('#include <color_fragment>','float cl=vColor.a;if(cl>.86&&cl<.94)cl=uN>.5?.8:1.;vec3 cb=pow(vColor.rgb,vec3(2.2));bool luce=cl>.2&&cl<.6;diffuseColor.rgb=cl>.9?uT:cb;'+(liv?`if(cl>.9){float u9=vPo.x/uD.x+.5;vec4 l9;if(vNo.y>.62&&abs(vNo.z)<.75)l9=texture2D(uL,vec2(u9*.5,.5*(.5-vPo.z/uD.y)));else if(vPo.z>0.)l9=texture2D(uL,vec2(u9*.5,.5+.5*vPo.y/uD.z));else l9=texture2D(uL,vec2(1.-u9*.5,.5+.5*vPo.y/uD.z));diffuseColor.rgb=mix(diffuseColor.rgb,l9.rgb,l9.a);}`:''))
 .replace('#include <opaque_fragment>',`{vec3 N=normalize(vNm),V=normalize(vViewPosition);float nv=max(dot(N,V),0.),fr=pow(1.-nv,5.);
 vec3 R=inverseTransformDirection(reflect(-V,N),viewMatrix);vec3 oz=vec3(.75,.82,.9);
 #ifdef USE_FOG
 oz=fogColor;
 #endif
 vec3 su=mix(oz*1.05,oz*vec3(.34,.52,.86),smoothstep(.0,.75,R.y)),giu=oz*vec3(.2,.19,.17),am=mix(giu,su,smoothstep(-.06,.05,R.y));
 if(cl>.6){float k=cl>.9?.055+.6*fr:.1+.7*fr;if(cb.r>.3&&cl<.9)k=.55;outgoingLight=mix(outgoingLight,am,k);
 #if NUM_DIR_LIGHTS>0
 vec3 H=normalize(directionalLights[0].direction+V);outgoingLight+=directionalLights[0].color*(pow(max(dot(N,H),0.),420.)*.9+pow(max(dot(N,H),0.),40.)*.035);
 #endif
 }else if(luce)outgoingLight=outgoingLight*.5+cb*.75;}
 #include <opaque_fragment>`)};m.customProgramCacheKey=()=>'auto'+(liv?'L':'');return m})()}
// curva monotona per punti
const curva=(X,Y)=>{const n=X.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((Y[i+1]-Y[i])/(X[i+1]-X[i]));for(let i=0;i<n;i++)m.push(i==0?d[0]:i==n-1?d[n-2]:2/(1/d[i-1]+1/d[i]));return x=>{let i=0;while(i<n-2&&x>X[i+1])i++;const h=X[i+1]-X[i],t=(x-X[i])/h;if(t<0)return Y[0]+(x-X[0])*m[0];if(t>1)return Y[n-1]+(x-X[n-1])*m[n-1];const a=t*t,b=a*t;return(2*b-3*a+1)*Y[i]+(b-2*a+t)*h*m[i]+(-2*b+3*a)*Y[i+1]+(b-a)*h*m[i+1]}};
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const XA=1.248,XP=-1.552,X0=-2.178,X1=2.178,RB=.384,YC=.8,YT=1.149,WB=2.13;
// o: L,W,H,r,pa,pp come nelle vecchie auto; cint = altezza cintura; coda = quanto il lunotto si raddrizza; naso
function sagoma(o){const k=o.r/RB,A=.44,fx=curva([X0,XP-A,XP+A,XA-A,XA+A,X1],[-o.L/2,o.pp-A*k,o.pp+A*k,o.pa-A*k,o.pa+A*k,o.L/2]),B=o.cint??YC*k,g=o.gr??0;
 return(x,y,z)=>{const h=Math.max(0,(y-YC)/(YT-YC));let X=fx(x),Y=y<YC?y*(B/YC)*(1)+0:B+(y-YC)*(o.H-B)/(YT-YC);
  // attorno alle ruote il passaruota resta tondo
  if(y<.97){const w=Math.max(1-sm(.4,.68,Math.abs(x-XA)),1-sm(.4,.68,Math.abs(x-XP)))*sm(.5,.88,Math.abs(z));const T=B+(.97-YC)*(o.H-B)/(YT-YC);Y=Y*(1-w)+w*(y*k+(T-.97*k)*sm(.62,.97,y))}
  X-=(o.coda||0)*sm(.3,1,h)*sm(.25,-1.0,x);X+=(o.par||0)*h*sm(-.6,.9,x);if(o.dietro)Y+=o.dietro*sm(.55,YC,y)*sm(-.6,-1.9,x)*(1-h*.6);if(o.cofano)Y+=o.cofano*sm(.45,YC,y)*sm(.5,1.3,x)*(1-Math.min(1,h));
  return[X,Y,z*(o.W/WB)*(1-(o.str||0)*h)]}}
function geo(l,f){const n=l.n,P=new Float32Array(n*3),N=new Float32Array(n*3),e=.01;for(let i=0;i<n;i++){const x=l.p[i*4+2]/1e4-.2385,y=l.p[i*4+1]/1e4,z=-l.p[i*4]/1e4,a=l.q[i*4+2],b=l.q[i*4+1],c=-l.q[i*4];if(!f){P.set([x+.2385,y,z],i*3);const q=Math.hypot(a,b,c)||1;N.set([a/q,b/q,c/q],i*3);continue}
  const o=f(x,y,z);P.set(o,i*3);const u=f(x+e,y,z),v=f(x,y+e,z),w=f(x,y,z+e),J=[[u[0]-o[0],v[0]-o[0],w[0]-o[0]],[u[1]-o[1],v[1]-o[1],w[1]-o[1]],[u[2]-o[2],v[2]-o[2],w[2]-o[2]]],C=(r,s)=>{const r1=(r+1)%3,r2=(r+2)%3,s1=(s+1)%3,s2=(s+2)%3;return J[r1][s1]*J[r2][s2]-J[r1][s2]*J[r2][s1]};
  const q=[0,1,2].map(r=>C(r,0)*a+C(r,1)*b+C(r,2)*c),d=Math.hypot(...q)||1;N.set([q[0]/d,q[1]/d,q[2]/d],i*3)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(l.c,4,true));g.setIndex(new THREE.BufferAttribute(l.x,1));g.computeBoundingSphere();return g}
const FO={},RG={};
const livelli=()=>FINE?[0,1,2]:[1,2];
export function formaAuto(k,o){return FO[k]??=(()=>{const f=sagoma(o);return{liv:livelli().map(i=>geo(D.corpo[i],f)),ruote:[[o.pp,0],[o.pa,1]].flatMap(([x,st])=>[-1,1].map(s=>({x,y:o.r,z:s*(o.W/2-.135*o.r/RB-.035),r:o.r,st:!!st,s}))),L:o.L,W:o.W,H:o.H}})()}
const ruote=()=>{if(!RG.a){for(const[k,s]of[['a',1],['b',-1]])RG[k]=livelli().map(i=>{const g=geo(D.ruota[i]);if(s<0)g.rotateY(Math.PI);return g})}return RG};
// ombra morbida a terra, sotto auto e persone
let OG,OM;export function macchia(){if(!OM){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,4,32,32,32);g.addColorStop(0,'rgba(0,0,0,.72)');g.addColorStop(.55,'rgba(0,0,0,.5)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);OM=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-30});OG=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)}return[OG,OM]}
// dove cambia il dettaglio (metri)
export function montaAuto(g,k,o,col){const F=formaAuto(k,o),m=vernice(col,o.nero,o.liv?.(o)),R=ruote(),DI=FINE?(LITE?[0,13,45]:[0,24,75]):[0,22],lod=(gs)=>{const l=new THREE.LOD();gs.forEach((q,i)=>{const e=new THREE.Mesh(q,m);e.castShadow=true;e.receiveShadow=false;l.addLevel(e,DI[i],.08)});return l};
 g.add(lod(F.liv));const om=new THREE.Mesh(...macchia());om.scale.set(o.L*1.12,1,o.W*1.35);om.position.y=.05;om.userData.ombra=1;om.renderOrder=1;g.add(om);return{F,ruote:F.ruote.map(w=>{const p=new THREE.Group(),r=lod(w.s>0?R.b:R.a);r.scale.setScalar(w.r/RB);p.position.set(w.x,w.y,w.z);p.add(r);g.add(p);return{p,o:r,r:w.r,st:w.st}})}}
