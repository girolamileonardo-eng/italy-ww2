// Modelli fatti da Antigravity (ext/gemini-*.js): qui vengono uniti in poche mesh, con tre livelli di dettaglio e i pezzi mobili separati.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {MODELLI as MEZ} from './ext/gemini-mezzi.js';
import {MODELLI as BAR} from './ext/gemini-barche.js';
const M={...MEZ,...BAR},C={},MOBILI=/^(ruota|rotore|elica|radar|timone|portellone|portone)/;let LITE=0,FINE=1;
export const imposta=q=>{LITE=q.lite?1:0;FINE=!LITE||q.shadow?1:0};
export const ha=n=>!!M[n];export const aggiungi=o=>Object.assign(M,o);
// materiali leggeri: tutto ciò che non ha texture finisce in un materiale solo, col colore nei vertici e la lucentezza nell'alfa
let MV=null;const MT=new Map();
const lucido=m=>{m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vNm;').replace('#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\nvNm=transformedNormal;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vNm;').replace('#include <color_fragment>','float lz=vColor.a;diffuseColor.rgb*=vColor.rgb;')
 .replace('#include <opaque_fragment>',`{vec3 N=normalize(vNm),V=normalize(vViewPosition);if(!gl_FrontFacing)N=-N;float fr=pow(1.-max(dot(N,V),0.),5.);vec3 R=inverseTransformDirection(reflect(-V,N),viewMatrix),oz=vec3(.75,.82,.9);
#ifdef USE_FOG
oz=fogColor;
#endif
vec3 am=mix(oz*.19,mix(oz*1.05,oz*vec3(.34,.52,.86),smoothstep(0.,.75,R.y)),smoothstep(-.06,.05,R.y));if(lz>.98)outgoingLight=diffuseColor.rgb*1.1;else{outgoingLight=mix(outgoingLight,am,lz*(.09+.7*fr));
#if NUM_DIR_LIGHTS>0
vec3 H=normalize(directionalLights[0].direction+V);outgoingLight+=directionalLights[0].color*lz*(pow(max(dot(N,H),0.),260.)*.8+pow(max(dot(N,H),0.),36.)*.04);
#endif
}}
#include <opaque_fragment>`)};m.customProgramCacheKey=()=>'ext'+(m.map?1:0);return m};
const lz=m=>(m.emissive&&m.emissiveIntensity>0&&m.emissive.getHex()>0x222222)?1:Math.min(.95,m.transparent?.9:Math.max(0,1-(m.roughness??.7)*1.15)+(m.metalness||0)*.15);
const unisci=(rad,salta)=>{const V=[],T=new Map();rad.updateMatrixWorld(true);const inv=rad.matrixWorld.clone().invert();rad.traverse(o=>{if(!o.isMesh)return;if(Array.isArray(o.material)&&o.geometry.groups.length>1){/* più materiali in una mesh: la divido */const G=o.geometry.index?o.geometry.toNonIndexed():o.geometry;for(const g of o.geometry.groups){const q=new THREE.BufferGeometry();for(const a in G.attributes){const A=G.attributes[a];q.setAttribute(a,new THREE.BufferAttribute(A.array.slice(g.start*A.itemSize,(g.start+g.count)*A.itemSize),A.itemSize,A.normalized))}const w=new THREE.Mesh(q,o.material[g.materialIndex]);w.matrixAutoUpdate=false;w.name='';o.add(w);w.updateMatrixWorld(true)}o.geometry=new THREE.BufferGeometry();return}if(!o.geometry.attributes.position)return;if(salta)for(let p=o;p&&p!==rad;p=p.parent)if(MOBILI.test(p.name))return;const m=Array.isArray(o.material)?o.material[0]:o.material;let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));const n=g.attributes.position.count,k=new Float32Array(n*4),vc=m.vertexColors&&g.attributes.color,c=m.transparent&&!m.map?new THREE.Color(0x0a0f14):m.color,l=lz(m);for(let i=0;i<n;i++){k[i*4]=c.r*(vc?vc.getX(i):1);k[i*4+1]=c.g*(vc?vc.getY(i):1);k[i*4+2]=c.b*(vc?vc.getZ(i):1);k[i*4+3]=l}for(const a of Object.keys(g.attributes))if(!['position','normal',m.map?'uv':'-'].includes(a))g.deleteAttribute(a);if(!g.attributes.normal)g.computeVertexNormals();g.setAttribute('color',new THREE.BufferAttribute(k,4));if(m.map){(T.get(m.map)||T.set(m.map,[]).get(m.map)).push(g)}else V.push(g)});
 const o=[];if(V.length)o.push([mergeGeometries(V),MV??=lucido(new THREE.MeshLambertMaterial({vertexColors:true,side:2}))]);for(const[t,G]of T){let m=MT.get(t);if(!m)MT.set(t,m=lucido(new THREE.MeshLambertMaterial({vertexColors:true,map:t,side:2})));o.push([mergeGeometries(G),m])}return o};
function modello(n){return C[n]??=(()=>{const Q=(FINE?['alta','media','leggera']:['media','leggera']).map(q=>{const g=M[n].crea(q),f=unisci(g,1),mob=[];g.traverse(o=>{if(!MOBILI.test(o.name))return;for(let p=o.parent;p;p=p.parent)if(MOBILI.test(p.name))return;const w=new THREE.Vector3();o.getWorldPosition(w);mob.push({nome:o.name,p:w,parti:unisci(o,0)})});return{f,mob}});return Q})()}
const mesh=(P,x)=>{const g=new THREE.Group();for(const[q,m]of P){const o=new THREE.Mesh(q,m);o.castShadow=true;o.receiveShadow=x;g.add(o)}return g};
// aggiunge il modello al gruppo g; restituisce i pezzi mobili
export function monta(g,n,dist=[0,28,95]){const Q=modello(n),D=FINE?(LITE?[0,dist[1]*.5,dist[2]*.55]:dist):[0,dist[2]*.4],l=new THREE.LOD(),R={};Q.forEach((q,i)=>l.addLevel(mesh(q.f,false),D[i],.08));g.add(l);
 for(const a of Q[0].mob){const p=new THREE.Group(),o=new THREE.LOD();p.position.copy(a.p);Q.forEach((q,i)=>{const b=q.mob.find(e=>e.nome==a.nome);if(b)o.addLevel(mesh(b.parti,false),D[i],.08)});p.add(o);g.add(p);R[a.nome]={p,o,x:a.p.x,y:a.p.y,z:a.p.z}}return R}
// tutto in un pezzo, senza livelli: per copie ferme e vagoni
export function pezzi(n,q='media'){const g=M[n].crea(q);return unisci(g,0)}
const FM={};
// un vagone fermo sulle sue ruote, con i tre livelli (si può clonare)
export function vagone(n,dist=[0,45,150]){const Q=FM[n]??=(FINE?['alta','media','leggera']:['media','leggera']).map(q=>pezzi(n,q)),D=FINE?(LITE?[0,dist[1]*.6,dist[2]*.6]:dist):[0,dist[2]*.4],l=new THREE.LOD();Q.forEach((q,i)=>l.addLevel(mesh(q,i==0),D[i],.05));return l}
export const misure=n=>M[n];
