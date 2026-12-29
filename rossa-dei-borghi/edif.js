// Edifici di Boniland, Oliland e Santoria: modelli di Antigravity (ext/gemini-edifici.js).
// Un solo materiale con le cinque tavole in una pila, istanze, quattro livelli di dettaglio.
import * as THREE from 'three';
import {MODELLI} from './ext/gemini-edifici.js';
export {MODELLI};
// stessa macchina per ogni famiglia di modelli: palazzi delle città, aeroporti
export function fabbrica(MODELLI,nome){let TX=null,MT=null;const IND=new Map(),TAV=[],N=1024;
const strato=m=>{let i=IND.get(m);if(i===undefined){IND.set(m,i=TAV.length);TAV.push(m)}return i};
const mucchio=()=>({P:[],N:[],U:[],C:[],S:[]});
const geo=o=>{const g=new THREE.BufferGeometry();for(const[n,a,k]of[['position',o.P,3],['normal',o.N,3],['uv',o.U,2],['color',o.C,3],['strato',o.S,1]])g.setAttribute(n,new THREE.Float32BufferAttribute(a,k));return g};
const cache={};
// livelli: 0 alta, 1 media, 2 lontana (dalla media: muri, tetti e finestre, senza le minuzie), 3 leggera
const forma=(n,l)=>cache[n+l]??=(()=>{const o=mucchio(),gr=MODELLI[n].crea(['alta','media','media','leggera'][l]),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();gr.updateMatrixWorld(true);
 gr.traverse(m=>{if(!m.isMesh)return;const g=m.geometry.clone().applyMatrix4(m.matrixWorld),A=g.attributes,ix=g.index,M=Array.isArray(m.material)?m.material:[m.material],gg=g.groups.length?g.groups:[{start:0,count:ix?ix.count:A.position.count,materialIndex:0}];
  for(const G of gg){const mt=M[G.materialIndex||0],s=strato(mt),ve=mt.roughness<.2,lu=!!mt.emissiveMap;for(let i=G.start;i<G.start+G.count;i+=3){const v=[0,1,2].map(k=>ix?ix.getX(i+k):i+k);a.fromBufferAttribute(A.position,v[0]);b.fromBufferAttribute(A.position,v[1]).sub(a);c.fromBufferAttribute(A.position,v[2]).sub(a);
   if(l==2){const ar=b.cross(c).length()/2,ny=A.normal.getY(v[0]);if(ar<(ve?.5:.42)||ny<-.6)continue}
   for(const k of v){const nx=A.normal.getX(k),ny=A.normal.getY(k),nz=A.normal.getZ(k),f=l==2&&ve?.12:0;o.P.push(A.position.getX(k)+nx*f,A.position.getY(k),A.position.getZ(k)+nz*f);o.N.push(nx,ny,nz);o.U.push(A.uv.getX(k),A.uv.getY(k));A.color?o.C.push(A.color.getX(k),A.color.getY(k),A.color.getZ(k)):o.C.push(1,1,1);o.S.push(s+(lu?.2:ve?.1:0))}}}});return geo(o)})();
const materiale=(W,q)=>{if(MT)return MT;MT=new THREE.MeshLambertMaterial({vertexColors:true,emissive:new THREE.Color('#ffd79a'),emissiveIntensity:.05});MT.userData.k=.85;(W.wins??=[]).push(MT);return MT};
const tavole=q=>{const n=q.lite?512:N,D=new Uint8Array(n*n*4*TAV.length),c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d',{willReadFrequently:true});
 TAV.forEach((m,i)=>{g.save();g.translate(0,n);g.scale(1,-1);if(m.map)g.drawImage(m.map.image,0,0,n,n);else{g.fillStyle='#4a6c80';g.fillRect(0,0,n,n)}g.restore();D.set(g.getImageData(0,0,n,n).data,i*n*n*4)});
 const t=new THREE.DataArrayTexture(D,n,n,TAV.length);t.format=THREE.RGBAFormat;t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=q.lite?2:6;t.needsUpdate=true;TX=t;
 MT.onBeforeCompile=s=>{s.uniforms.pila={value:TX};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float strato;varying float vSt;varying vec2 vU9;varying vec3 vN9,vW9;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSt=strato;vU9=uv;').replace('#include <fog_vertex>','#include <fog_vertex>\nvN9=transformedNormal;vW9=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray pila;varying float vSt;varying vec2 vU9;varying vec3 vN9,vW9;')
  .replace('#include <map_fragment>','float st9=floor(vSt+.02),qu9=fract(vSt+.02);bool ve9=qu9>.07&&qu9<.17,lu9=qu9>.17;vec3 tx9=texture(pila,vec3(vU9,st9)).rgb;diffuseColor*=vec4(tx9*1.18,1.);')
  // di notte si accende qualche finestra; di giorno il vetro riflette il cielo
  .replace('#include <emissivemap_fragment>','if(lu9)totalEmissiveRadiance*=tx9*1.6;else if(ve9){vec3 k9=floor(vW9/vec3(3.4,3.3,3.4)+.03);totalEmissiveRadiance*=step(.62,fract(sin(dot(k9,vec3(12.99,78.23,37.72)))*4375.5));}else totalEmissiveRadiance*=0.;')
  .replace('#include <opaque_fragment>',`if(ve9){vec3 n9=normalize(vN9),v9=normalize(vViewPosition),r9=inverseTransformDirection(reflect(-v9,n9),viewMatrix);float f9=pow(1.-max(dot(n9,v9),0.),4.);vec3 o9=vec3(.75,.82,.9);
#ifdef USE_FOG
o9=fogColor;
#endif
outgoingLight=mix(outgoingLight,mix(o9*.42,mix(o9,o9*vec3(.45,.62,.92),smoothstep(0.,.6,r9.y)),smoothstep(-.05,.08,r9.y)),.22+.5*f9);}
#include <opaque_fragment>`)};MT.customProgramCacheKey=()=>'edif'+TAV.length};
function edifici(W,q,vd=3800){const L=[];return{L,
 // r: dove guarda la facciata; a,k,b: scala in larghezza, altezza, profondità
 metti(n,x,y,z,r,a=1,k=1,b=1,g=1){L.push({n,x,y,z,r,a,k,b,g})},
 fine(){if(!L.length)return;const mat=materiale(W,q),gr=new THREE.Group(),F={},M=new THREE.Matrix4(),Q=new THREE.Quaternion(),U=new THREE.Vector3(0,1,0),P=new THREE.Vector3(),S=new THREE.Vector3();gr.name=nome;let cx=0,cz=0,R=0;
  for(const v of L){M.compose(P.set(v.x,v.y,v.z),Q.setFromAxisAngle(U,v.r),S.set(v.a,v.k,v.b));v.m=M.toArray();cx+=v.x/L.length;cz+=v.z/L.length;(F[v.n]??={c:0}).c++}for(const v of L)R=Math.max(R,Math.hypot(v.x-cx,v.z-cz));
  for(const n in F)F[n].m=[0,1,2,3].map(i=>{const m=new THREE.InstancedMesh(forma(n,i),mat,F[n].c);m.count=0;m.visible=false;m.frustumCulled=false;m.castShadow=i<3;m.receiveShadow=true;m.userData.fermo=0;m.userData.no=1;m.userData.vd=0;m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(F[n].c*3).fill(1),3);gr.add(m);return m});
  if(!TX){for(const n in MODELLI)if(TAV.length<5)forma(n,1);tavole(q)}W.grp.add(gr);
  const D=q.lite?[0,60,330]:[42,130,620];let ux=1e9,uy=0,uz=0;const v0=W.vista;(W.rase??=[]).push((x,z,R)=>{let n=0;for(let i=L.length-1;i>=0;i--)if((L[i].x-x)**2+(L[i].z-z)**2<R*R){L.splice(i,1);n++}if(n)ux=1e9;return n});
  W.vista=(c,modo)=>{v0(c,modo);if((c.x-ux)**2+(c.y-uy)**2+(c.z-uz)**2<49)return;ux=c.x;uy=c.y;uz=c.z;const via=Math.hypot(c.x-cx,c.z-cz)-R>vd,f=W.taglio||1;if(via&&!gr.visible)return;gr.visible=!via;if(via)return;
   for(const n in F)for(const m of F[n].m)m.count=0;for(const v of L){const d=Math.hypot(v.x-c.x,Math.max(0,c.y-v.y-12),v.z-c.z);if(d>vd)continue;const m=F[v.n].m[d<D[0]*f?0:d<D[1]*f?1:d<D[2]*f?2:3],i=m.count++;m.instanceMatrix.array.set(v.m,i*16);m.instanceColor.setXYZ(i,v.g,v.g,v.g)}
   for(const n in F)for(const m of F[n].m){m.visible=m.count>0;if(m.count)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true}};
  gr.userData.F=F;return gr}}}
return edifici}
export const edifici=fabbrica(MODELLI,'edifici');
