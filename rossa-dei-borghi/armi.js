// Armi in mano: ogni arma ha il suo modello e il suo modo di tenerla. Origine all'impugnatura, canna verso +x.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const col=(g,h)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const c=new THREE.Color(h),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
const sc=(l,a,p,x,y,z,h,r=0)=>col(new THREE.BoxGeometry(l,a,p).rotateZ(r).translate(x,y,z),h);
const tu=(r,l,x,y,z,h,r2=r,n=10,ap=false)=>col(new THREE.CylinderGeometry(r2,r,l,n,1,ap).rotateZ(-Math.PI/2).translate(x,y,z),h);
const NERO=0x1d1f22,FERRO=0x3b3f45,LEGNO=0x5b3820,LEGNO2=0x452814,VERDE=0x4c5a34,GOMMA=0x2a2a2a;
const M={
 // 1 pistola
 1:()=>[sc(.235,.04,.032,.085,.058,0,FERRO),sc(.2,.026,.028,.08,.026,0,NERO),sc(.05,.13,.03,-.012,-.028,0,LEGNO2,-.22),sc(.05,.008,.012,.05,-.012,0,NERO),sc(.008,.03,.012,.073,.002,0,NERO),tu(.009,.03,.212,.058,0,NERO),sc(.012,.014,.008,.19,.083,0,NERO),sc(.012,.014,.022,-.022,.083,0,NERO)],
 // 2 mitra: corto, caricatore lungo dritto davanti al grilletto, calcio in legno
 2:()=>[tu(.028,.34,.2,.055,0,FERRO),tu(.021,.2,.45,.055,0,NERO),tu(.012,.06,.57,.055,0,NERO),sc(.044,.24,.026,.24,-.085,0,NERO,.08),sc(.2,.055,.045,.14,.01,0,LEGNO),sc(.05,.12,.036,-.005,-.045,0,LEGNO2,-.3),sc(.27,.075,.04,-.17,.005,0,LEGNO,.14),sc(.02,.13,.045,-.305,-.018,0,NERO),sc(.012,.03,.01,.5,.085,0,NERO),sc(.03,.02,.02,.08,.09,0,NERO)],
 // 3 fucile a pompa: canna grossa, serbatoio sotto, astina scorrevole
 3:()=>[tu(.02,.62,.5,.062,0,NERO),tu(.017,.5,.44,.022,0,FERRO),tu(.034,.19,.42,.022,0,LEGNO,.034,10),sc(.24,.075,.044,.08,.042,0,FERRO),sc(.05,.1,.036,-.03,-.03,0,LEGNO,-.5),sc(.33,.085,.042,-.22,-.012,0,LEGNO,.16),sc(.022,.125,.046,-.385,-.04,0,GOMMA),sc(.012,.016,.01,.8,.09,0,0xd8b25a)],
 // 4 fucile di precisione: lungo, cannocchiale, bipiede chiuso
 4:()=>[tu(.014,.72,.68,.062,0,NERO,.012),tu(.02,.07,1.06,.062,0,FERRO),sc(.62,.06,.044,.25,.03,0,LEGNO),sc(.24,.05,.04,.08,.062,0,FERRO),sc(.05,.12,.036,-.015,-.045,0,LEGNO2,-.35),sc(.36,.1,.042,-.23,-.005,0,LEGNO,.1),sc(.022,.13,.046,-.41,-.02,0,GOMMA),tu(.022,.26,.12,.135,0,NERO),tu(.032,.07,.275,.135,0,NERO,.036),tu(.028,.05,-.02,.135,0,NERO),sc(.02,.05,.02,.06,.1,0,FERRO),sc(.02,.05,.02,.19,.1,0,FERRO),sc(.05,.06,.03,.13,-.02,0,NERO),sc(.012,.012,.07,.03,.07,.05,FERRO),sc(.26,.012,.012,.66,.035,.02,FERRO),sc(.26,.012,.012,.66,.035,-.02,FERRO)],
 // 5 lanciarazzi: tubo grosso sulla spalla, scudo svasato, razzo che spunta
 5:()=>[tu(.062,1.3,.02,.14,0,VERDE,.062,14,true),tu(.057,1.28,.02,.14,0,0x15170f,.057,12),tu(.066,.16,-.7,.14,0,VERDE,.105,14,true).rotateY(0),tu(.07,.04,.62,.14,0,NERO),tu(.07,.04,-.3,.14,0,NERO),tu(.045,.16,.74,.14,0,0x8a2f22),col(new THREE.ConeGeometry(.045,.13,12).rotateZ(-Math.PI/2).translate(.885,.14,0),0xb23a28),sc(.045,.13,.034,0,.02,0,NERO,-.15),sc(.04,.12,.034,.3,.025,0,LEGNO2),sc(.012,.1,.05,.22,.24,-.05,NERO),sc(.012,.07,.03,-.05,.23,-.05,NERO),sc(.16,.05,.07,-.12,.06,0,GOMMA)],
 // 6 bomba a mano
 6:()=>[col(new THREE.SphereGeometry(.05,10,8).scale(1,1.25,1),0x46532f),...[-.022,0,.022].map(y=>tu(.0515-Math.abs(y)*.25,.007,0,0,0,0x333d22).rotateZ(Math.PI/2).translate(0,y,0)),col(new THREE.CylinderGeometry(.017,.02,.035,8).translate(0,.075,0),0xa8a294),sc(.012,.09,.018,.035,.05,0,0xa8a294,.25),col(new THREE.TorusGeometry(.016,.003,5,12).translate(-.03,.082,0),0xd8d2c0)]};
export function creaArmi({grp,C,L,MAX}){
 const G={},I={},mat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),lv={1:1.12,2:1.08,3:1.04,4:1.02,5:1,6:1.15};
 for(const k in M){G[k]=mergeGeometries(M[k]());G[k].scale(lv[k],lv[k],lv[k]);const n=k==2||k==4?MAX:12,m=new THREE.InstancedMesh(G[k],mat,n);m.frustumCulled=false;m.castShadow=true;m.count=0;m.visible=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);I[k]=m;grp.add(m)}
 // pugno chiuso, al posto della mano aperta quando si stringe un'arma o si fa a botte
 const PEL=0xd8a684,PU=mergeGeometries([col(new THREE.BoxGeometry(.075,.082,.05).translate(-.004,0,0),PEL),...[-.03,-.01,.01,.03].map(y=>col(new THREE.CapsuleGeometry(.0118,.03,2,5).rotateX(Math.PI/2).translate(.036,y,0),0xdcab8a)),col(new THREE.CapsuleGeometry(.0125,.036,2,5).rotateZ(1.1).translate(.012,.043,.014),0xdcab8a),col(new THREE.CylinderGeometry(.026,.03,.06,7).rotateZ(Math.PI/2).translate(-.05,0,0),PEL)]),IP=new THREE.InstancedMesh(PU,mat,140);IP.frustumCulled=false;IP.count=0;IP.visible=false;grp.add(IP);let np=0;
 const X=new THREE.Vector3(1,0,0),D=new THREE.Vector3(),P=new THREE.Vector3(),U=new THREE.Vector3(1,1,1),Q=new THREE.Quaternion(),A=new THREE.Matrix4();
 // vista in prima persona (interni e spalle al muro): arma o pugni davanti agli occhi
 const V=new THREE.Group();V.visible=false;grp.add(V);const vm={};for(const k in G){vm[k]=new THREE.Mesh(G[k],mat);vm[k].visible=false;vm[k].frustumCulled=false;V.add(vm[k])}
 const pelle=0xe2b698,pg=mergeGeometries([col(new THREE.BoxGeometry(.1,.085,.08),pelle),...[-.03,-.01,.01,.03].map(z=>col(new THREE.CapsuleGeometry(.0135,.028,3,6).translate(.047,.012,z),0xe6bea2)),col(new THREE.CapsuleGeometry(.014,.04,3,6).rotateX(1.2).translate(.03,-.035,-.01),0xe6bea2),col(new THREE.CylinderGeometry(.036,.045,.16,10).rotateZ(Math.PI/2).translate(-.12,0,0),pelle),col(new THREE.CylinderGeometry(.045,.058,1,12).rotateZ(Math.PI/2).translate(-.68,0,0),0x7fa3c4)]);
 const pu=[1,-1].map(()=>{const m=new THREE.Mesh(pg,mat);m.visible=false;m.frustumCulled=false;V.add(m);return m});V.traverse(o=>o.layers.enable(1));let lato=0,p0=0,ond=0;
 const vista=dt=>{const io=L.io;if(io.pug>p0+.01)lato^=1;p0=io.pug||0;const p=L.prima;if(p)io.gua=Math.max(0,(io.gua||0)-dt);
  const si=p&&!io.in&&!L.mgPass&&io.hp>0&&!L.zoom&&!L.volo?.su&&!L.tram?.su&&!L.citta?.su&&!L.metro?.su&&!(L.stato&&L.stato!='libero');V.visible=!!si;if(!si)return;V.position.copy(C.position);V.quaternion.copy(C.quaternion);V.rotateY(Math.PI/2);ond+=dt*(io.v||0)*2.6;const b=Math.sin(ond)*.012*Math.min(1,io.v||0),ar=io.ar;
  for(const k in vm){const m=vm[k],s=k==ar&&!(k==6&&io.lan>.12&&io.lan<.36);m.visible=s;if(!s)continue;const r=Math.min(1,(io.ric||0)*6)*.05,giu=io.rica>0?.16:0;m.position.set((k==5?.62:k==1?.62:k==6?.6:.5)-r,-.2-giu+b-(k==5?.06:0),k==5?.3:.19);m.rotation.set(0,k==5?.02:.05,(giu?-.5:0)+r*1.2)}
  const pugni=!ar&&(io.gua>0||io.pug>0);pu.forEach((m,i)=>{m.visible=pugni;if(!pugni)return;const t=lato==i&&io.pug>0?1-Math.min(1,io.pug/.42):0,f=Math.sin(Math.min(1,t*1.15)*Math.PI),z=i?-1:1;m.position.set(.62+f*.34,-.2+f*.11+b*z,z*(.2-f*.15));m.rotation.set(z*.5*(1-f),z*(.35-f*.1),.6-f*.16)})};
 let c={};
 return{inizio(){c={};np=0},
  pugno(B,h,d,pelle){if(np>=140)return;Q.setFromUnitVectors(X,D.set(d[0],d[1],d[2]));A.compose(P.set(h[0]+d[0]*.055,h[1]+d[1]*.055,h[2]+d[2]*.055),Q,U).premultiply(B);IP.setMatrixAt(np++,A)},
  // R mano destra, dir verso della canna, B corpo
  metti(k,B,R,dir,su=0){const m=I[k];if(!m)return;const i=c[k]||0;if(i>=m.instanceMatrix.count)return;c[k]=i+1;Q.setFromUnitVectors(X,D.copy(dir).normalize());A.compose(P.set(R[0],R[1]+su,R[2]),Q,U).premultiply(B);m.setMatrixAt(i,A)},
  fine(){IP.count=np;IP.visible=np>0;if(np)IP.instanceMatrix.needsUpdate=true;for(const k in I){const m=I[k];m.count=c[k]||0;m.visible=m.count>0;if(m.count)m.instanceMatrix.needsUpdate=true}},vista,I}}
