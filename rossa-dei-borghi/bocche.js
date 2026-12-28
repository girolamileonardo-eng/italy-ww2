// Entrate della metropolitana: foro vero nel terreno, scala che scende, pareti piastrellate, ringhiera di vetro, totem.
// Sistema locale: +u verso il fondo della scala, v di lato, y=0 a terra.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const U0=-3.75,NG=24,PA=.31,AL=.172,U1=U0+NG*PA,LV=1.4,FO=NG*AL,U2=U1+5.2;
export const FORI=[];
const tela=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
let MT=null;const materiali=()=>MT??=(()=>{let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
 const pietra=tela(512,512,(g,w,h)=>{g.fillStyle='#b9b4a9';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){g.fillStyle=['rgba(70,66,60,.35)','rgba(255,252,244,.4)','rgba(120,112,100,.35)'][r()*3|0];const d=1+r()*2.4;g.fillRect(r()*w,r()*h,d,d)}}),
 piastre=tela(512,512,(g,w,h)=>{g.fillStyle='#a9a599';g.fillRect(0,0,w,h);for(let j=0;j<16;j++)for(let i=0;i<8;i++){const v=226+r()*22|0;g.fillStyle=`rgb(${v},${v-3},${v-10})`;g.fillRect(i*64+(j%2?32:0)+1.5,j*32+1.5,61,29);if(j%2&&i==7)g.fillRect(-32+1.5,j*32+1.5,61,29)}});
 return{pietra:new THREE.MeshLambertMaterial({map:pietra,vertexColors:true,emissive:0x1c1a17}),piastre:new THREE.MeshLambertMaterial({map:piastre,vertexColors:true,emissive:0x3a352c}),ferro:new THREE.MeshLambertMaterial({vertexColors:true}),
  vetro:new THREE.MeshLambertMaterial({color:0xbfe0dc,transparent:true,opacity:.28,side:2,depthWrite:false}),luce:new THREE.MeshBasicMaterial({color:0xfff0cf,fog:false})}})();
const cartello=(R,w,h,bg,fg='#ffffff')=>new THREE.MeshBasicMaterial({map:tela(1024,Math.round(1024*h/w),(g,a,b)=>{g.fillStyle=bg;g.fillRect(0,0,a,b);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';let f=b*.72;do g.font=`800 ${f--}px "Barlow Condensed",Arial,sans-serif`;while(g.measureText(R).width>a*.9);g.fillText(R,a/2,b*.54)})});
// f: {x,y,z,ry,nome}. Restituisce il punto davanti alla scala
export function bocca({W,addSol,quad,f}){const M=materiali(),B={pietra:[],piastre:[],ferro:[],vetro:[],luce:[]},c=new THREE.Color();
 // scatola con la texture in scala vera; om scurisce verso il basso
 const bx=(k,l,h,w,u,y,v,co=0xffffff,om)=>{const g=new THREE.BoxGeometry(l,h,w).toNonIndexed(),p=g.attributes.position,n=g.attributes.normal,t=g.attributes.uv,K=new Float32Array(p.count*3);g.translate(u,y+h/2,v);c.set(co);for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i));t.setXY(i,(ax>.5?Z:X)/1.6,(ay>.5?Z:Y)/1.6);const q=om?om(X,Y):1;K.set([c.r*q,c.g*q,c.b*q],i*3)}g.setAttribute('color',new THREE.BufferAttribute(K,3));B[k].push(g)};
 const buio=(X,Y)=>X>U1-.2?1:Math.max(.55,1+Y*.09);
 // gradini con il bordo chiaro
 for(let i=0;i<NG;i++){const y=-(i+1)*AL,u=U0+(i+.5)*PA;bx('pietra',PA+.02,.5,LV*2,u,y-.5+AL,0,0xd9d4c8,buio);bx('ferro',.06,.012,LV*2-.1,u+PA/2-.04,y+AL,0,0xf0c94a)}
 // pareti della scala e del corridoio, fascia rossa, soffitto, fondo
 for(const s of[-1,1]){bx('piastre',U1-U0+.2,FO+.27,.2,(U0+U1+.2)/2,-FO-.3,s*(LV+.1),0xffffff,buio);bx('piastre',U2-U1-.2,3.05,.2,(U1+.2+U2)/2,-FO-.3,s*(LV+.1),0xffffff,buio);bx('ferro',U2-U1,.16,.02,(U1+U2)/2,-FO+1.5,s*(LV-.01),0x9b2a2e);
  // corrimano inclinato
  const L=Math.hypot(NG*PA,FO),a=Math.atan2(FO,NG*PA);for(const h of[.9]){const g=new THREE.CylinderGeometry(.028,.028,L,10).rotateZ(Math.PI/2-a).translate((U0+U1)/2,-FO/2+h,s*(LV-.1)).toNonIndexed();g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(.62),3));B.ferro.push(g)}for(let i=1;i<NG;i+=6)bx('ferro',.03,.03,.12,U0+i*PA,-i*AL+.86,s*(LV-.05),0x9a9da0)}
 bx('pietra',U2-U1,.2,LV*2,(U1+U2)/2,-FO-.2,0,0xc9c4b8);bx('piastre',.2,3.1,LV*2,U2+.1,-FO-.2,0);bx('pietra',U2-U1-.22,.25,LV*2+.4,(U1+.22+U2)/2,-FO+2.75,0,0xb5b0a5);bx('piastre',.2,FO-2.75,LV*2,U1+.1,-FO+2.75,0);
 for(const u of[U1+1.2,U1+3.4])bx('luce',.9,.05,.22,u,-FO+2.69,0);
 // a terra: cordolo di pietra, muretto, vetro e corrimano su tre lati
 const lu=U1-U0+.35,um=(U0+U1+.35)/2;for(const s of[-1,1]){const v=s*(LV+.2);bx('pietra',lu+.3,.62,.3,um,-.35,v,0xcfcabd);bx('vetro',lu-.1,.72,.02,um,.27,v);bx('ferro',lu+.2,.06,.09,um,1,v,0x3b4045);for(let i=0;i<=4;i++)bx('ferro',.05,.76,.05,U0+.05+i*(lu-.1)/4,.27,v,0x3b4045)}
 bx('pietra',.3,.62,LV*2+.7,U1+.35,-.35,0,0xcfcabd);bx('vetro',.02,.72,LV*2+.3,U1+.35,.27,0);bx('ferro',.09,.06,LV*2+.5,U1+.35,1,0,0x3b4045);
 // soglia davanti alla scala e dissuasori: passano le persone, non le auto
 bx('pietra',2.6,.5,LV*2+1.6,U0-1.3,-.465,0,0xc6c1b5);for(const v of[-.5,.5,-LV-.2,LV+.2])bx('ferro',.14,.85,.14,U0-.45,.03,v,0x3b4045);
 // portale con il nome, in fondo alla scala, e totem
 for(const s of[-1,1])bx('ferro',.1,2.75,.1,U1+.35,0,s*(LV+.2),0x3b4045);bx('ferro',.12,.62,LV*2+.6,U1+.35,2.15,0,0x8e2529);bx('ferro',.16,3.7,.16,U0-.45,0,LV+.75,0x3b4045);
 const gr=new THREE.Group();gr.position.set(f.x,f.y,f.z);gr.rotation.y=f.ry;for(const k in B)if(B[k].length){const G=B[k].map(g=>{if(k=='vetro'||k=='luce')g.deleteAttribute('color');return g}),m=new THREE.Mesh(mergeGeometries(G),M[k]);m.castShadow=k=='pietra'||k=='ferro';m.receiveShadow=k!='luce'&&k!='vetro';m.userData.vd=k=='pietra'||k=='ferro'?600:350;m.userData.no=1;gr.add(m)}
 const piano=(R,w,h,u,y,v,r,bg)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),cartello(R,w,h,bg));m.position.set(u,y,v);m.rotation.y=r;m.userData.vd=500;m.userData.no=1;gr.add(m)};
 piano('METRO · '+f.nome,LV*2+.4,.5,U1+.35-.065,2.46,0,-Math.PI/2,'#8e2529');piano('METRO · '+f.nome,LV*2+.4,.5,U1+.35+.065,2.46,0,Math.PI/2,'#8e2529');piano('BINARI →',1.7,.5,U2-.01,-FO+1.95,0,-Math.PI/2,'#1d2228');
 const mm=cartello('M',1,1,'#a3252b'),cu=new THREE.Mesh(new THREE.BoxGeometry(1.05,1.05,1.05),mm);cu.position.set(U0-.45,4.1,LV+.75);cu.castShadow=true;cu.userData.vd=900;cu.userData.no=1;gr.add(cu);
 W.grp.add(gr);gr.updateMatrixWorld(true);
 const cs=Math.cos(f.ry),sn=Math.sin(f.ry),X=(u,v)=>[f.x+u*cs+v*sn,f.z-u*sn+v*cs],sol=(u0,v0,u1,v1,h)=>{const a=X(u0,v0),b=X(u1,v1);addSol(quad(a[0],a[1],b[0],b[1],.13),f.y+h)};
 for(const s of[-1,1])sol(U0-.1,s*(LV+.2),U1+.4,s*(LV+.2),1.5);sol(U1+.35,-LV-.2,U1+.35,LV+.2,1.5);for(const v of[-.5,.5,-LV-.2,LV+.2])sol(U0-.5,v,U0-.4,v,1.4);sol(U0-.5,LV+.75,U0-.4,LV+.75,4);
 FORI.push({x:f.x,z:f.z,y:f.y,cs,sn});const m=X(U0-2.1,0);return{x:m[0],z:m[1],a:f.ry+Math.PI,gr}}
// altezza dei gradini sotto i piedi; null se il punto è fuori dal foro
export function gradino(x,z){for(let i=0;i<FORI.length;i++){const f=FORI[i],dx=x-f.x,dz=z-f.z;if(dx*dx+dz*dz>40)continue;const u=dx*f.cs-dz*f.sn,v=dx*f.sn+dz*f.cs;if(u<U0||u>U1+.2||Math.abs(v)>LV)continue;return{i,y:f.y-Math.min(FO,(u-U0)/PA*AL),giu:(u-U0)/(U1-U0)}}return null}
// buca davvero il terreno: chi sta sopra la scala (prato, asfalto, marciapiedi) non viene disegnato in quel rettangolo
export function fora(radice,q){const rc=new THREE.Raycaster(),mt=new Set(),mie=new Set(Object.values(materiali())),giu=new THREE.Vector3(0,-1,0),o=new THREE.Vector3(),bb=new THREE.Box3(),L=[];radice.updateMatrixWorld(true);
 radice.traverse(m=>{if(!m.isMesh||!m.material||mie.has(m.material)||m.isInstancedMesh)return;m.geometry.boundingBox||m.geometry.computeBoundingBox();bb.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);for(const f of FORI)if(bb.min.x<f.x+6&&bb.max.x>f.x-6&&bb.min.z<f.z+6&&bb.max.z>f.z-6&&bb.max.y>f.y-3&&bb.min.y<f.y+1.2){L.push(m);break}});
 for(const f of FORI)for(let i=0;i<=8;i++)for(const v of[-1.3,-.6,0,.6,1.3]){const u=U0+.1+(U1-U0-.1)*i/8;o.set(f.x+u*f.cs+v*f.sn,f.y+1.1,f.z-u*f.sn+v*f.cs);rc.set(o,giu);rc.far=5;for(const h of rc.intersectObjects(L,false)){const m=h.object.material;(Array.isArray(m)?m:[m]).forEach(e=>e.isMeshLambertMaterial||e.isMeshStandardMaterial||e.isMeshPhongMaterial?mt.add(e):0)}}
 const n=v=>Number(v).toFixed(4),cod='\n{vec3 pB=cameraPosition+(-vViewPosition)*mat3(viewMatrix);'+FORI.map(f=>`{vec2 d=pB.xz-vec2(${n(f.x)},${n(f.z)});if(abs(d.x)<7.&&abs(d.y)<7.){float u=d.x*${n(f.cs)}-d.y*${n(f.sn)},v=d.x*${n(f.sn)}+d.y*${n(f.cs)};if(u>${n(U0)}&&u<${n(U1+.3)}&&abs(v)<${n(LV+.1)}&&pB.y>${n(f.y-6)}&&pB.y<${n(f.y+1.1)})discard;}}`).join('')+'}\n';
 for(const m of mt){const v=m.onBeforeCompile,k=m.customProgramCacheKey?.bind(m);const ck=k?k():'';m.onBeforeCompile=function(s,r){v?.call(this,s,r);s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_fragment>',cod+'#include <clipping_planes_fragment>')};m.customProgramCacheKey=()=>'foro|'+ck;m.needsUpdate=true}
 return mt.size}
