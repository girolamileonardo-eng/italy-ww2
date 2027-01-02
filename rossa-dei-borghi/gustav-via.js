// La ferrovia del Gustav: due binari affiancati, quattro rotaie, da Castel Sant'Elia a ogni paese. Rilevato dove è bassa, viadotto dove è alta.
import * as THREE from 'three';
import * as G from './geo.js';
import {LINEE} from './gustav-linee.js';
const ip=Math.hypot,DS=LINEE.ds,S=[],LI=[];/* S: campioni [x,y,z,tx,tz,g]; LI: linee come elenco di campioni */
{const un=v=>{let a=0;return v.map(d=>a+=d)};for(const l of LINEE.l){const x=un(l.x),z=un(l.z),y=un(l.y),I=l.da>=0?LI[l.da].i.slice(0,l.pre):[];for(let i=0;i<x.length;i++){I.push(S.length);S.push([x[i]/10,y[i]/20,z[i]/10,1,0,0])}LI.push({k:l.k,i:I,pre:l.pre,len:(I.length-1)*DS})}
 for(const l of LI)l.i.forEach((a,j)=>{if(j<l.pre)return;const p=S[l.i[Math.max(0,j-1)]],q=S[l.i[Math.min(l.i.length-1,j+1)]],m=ip(q[0]-p[0],q[2]-p[2])||1;S[a][3]=(q[0]-p[0])/m;S[a][4]=(q[2]-p[2])/m})}
export const LINE=LI,PASSO=DS;
export const comune=(a,b)=>{const A=LI[a].i,B=LI[b].i;let n=0;while(n<A.length&&n<B.length&&A[n]===B[n])n++;return(n-1)*DS};
export const inL=(l,s,o={})=>{const I=LI[l].i,f=Math.max(0,Math.min(I.length-1.001,s/DS)),i=f|0,t=f-i,a=S[I[i]],b=S[I[i+1]],L=k=>a[k]+(b[k]-a[k])*t;o.x=L(0);o.y=L(1);o.z=L(2);o.tx=L(3);o.tz=L(4);return o};
const gri=new Map(),ck=(x,z)=>Math.floor(x/16)*4096+Math.floor(z/16);S.forEach((s,i)=>{const k=ck(s[0],s[2]);let v=gri.get(k);if(!v)gri.set(k,v=[]);v.push(i)});
export const presso=(x,z,R=16)=>{let b=null,bd=R*R;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const k of gri.get(ck(x+i*16,z+j*16))||[]){const s=S[k],d=(s[0]-x)**2+(s[2]-z)**2;if(d<bd){bd=d;b=s}}return b&&{s:b,d:Math.sqrt(bd)}};
// piano di calpestio dell'impalcato
export const quota=(x,z,y)=>{const q=presso(x,z,9);if(!q)return-1e9;const s=q.s,l=-(x-s[0])*s[4]+(z-s[2])*s[3];if(Math.abs(l)>4.8)return-1e9;const h=s[1]-.2;return y===undefined||y>h-2.3?h:-1e9};
// prima di costruire il mondo: dove la linea è bassa il terreno si alza dolcemente, così le strade la attraversano a raso
export function alzaVia(){const{H}=G.STATO().ARR,{CELL,NX,NZ,X0,Z0}=G,N=new Map();for(const s of S){const g=G.hAt(s[0],s[2]);if(s[1]-g>3)continue;const R=18;for(let b=Math.ceil((s[2]-R-Z0)/CELL);b<=(s[2]+R-Z0)/CELL;b++)for(let a=Math.ceil((s[0]-R-X0)/CELL);a<=(s[0]+R-X0)/CELL;a++){if(a<1||b<1||a>NX-2||b>NZ-2)continue;const d=ip(X0+a*CELL-s[0],Z0+b*CELL-s[2]);if(d>R)continue;const k=b*NX+a,v=s[1]-.36-Math.max(0,d-7)*.28,o=N.get(k);if(o===undefined||v>o)N.set(k,v)}}
 for(const[k,v]of N){const x=X0+k%NX*CELL,z=Z0+(k/NX|0)*CELL;if(v<=H[k]||G.nearestS(x,z).d<12||G.distAuto(x,z)<24)continue;H[k]=v}}
export function posaLinee({W,C,grp,suolo,lite}){for(const s of S)s[5]=Math.min(suolo(s[0]-s[4]*4,s[2]+s[3]*4),suolo(s[0],s[2]),suolo(s[0]+s[4]*4,s[2]-s[3]*4));
 const mat=new THREE.MeshLambertMaterial({vertexColors:true,side:2}),TR=[],PL=40,CO=[.36,.345,.31],GH=[.2,.18,.155],FE=[.34,.33,.33],RU=[.13,.075,.045];
 const fa=(I,a,b)=>{const P=[],K=[],X=[],v=(x,y,z,c,l)=>{P.push(x,y,z);K.push(c[0]*l,c[1]*l,c[2]*l)},nas=(sez,c)=>{const n0=P.length/3,m=sez(0,S[I[a]]).length;for(let i=a;i<=b;i++){const s=S[I[i]],l=.9+.2*((i*37%11)/11);for(const[o,h]of sez(i,s))v(s[0]-s[4]*o,s[1]+h,s[2]+s[3]*o,c,l);if(i>a)for(let j=0;j<m-1;j++){const k=n0+(i-a-1)*m+j;X.push(k,k+1,k+m,k+1,k+m+1,k+m)}}};
  const alto=s=>s[1]-s[5]>3.3;nas((i,s)=>{const e=alto(s)?0:1,h=Math.max(.8,s[1]-s[5]+.6);return[[-4.75-(e?h*1.3:0),e?-h:-1.9],[-4.75,-.24],[-3.9,-.2],[3.9,-.2],[4.75,-.24],[4.75+(e?h*1.3:0),e?-h:-1.9]]},GH);
  // impalcato in calcestruzzo con i parapetti e i piloni
  let via=0;for(let i=a;i<=b;i++)if(alto(S[I[i]]))via=1;if(via){nas((i,s)=>{const e=alto(s)?0:-.9;return[[-4.8,-1.9+e],[-4.95,-1.9+e],[-4.95,.35+e],[-4.7,.35+e],[-4.7,-.2+e]]},CO);nas((i,s)=>{const e=alto(s)?0:-.9;return[[4.8,-1.9+e],[4.95,-1.9+e],[4.95,.35+e],[4.7,.35+e],[4.7,-.2+e]]},CO);nas((i,s)=>{const e=alto(s)?0:-.9;return[[-4.8,-1.9+e],[4.8,-1.9+e]]},CO);
   for(let i=Math.ceil(a/6)*6;i<b;i+=6){const s=S[I[i]];if(!alto(s))continue;const h=s[1]-1.9,g=s[5]-2,H=h-g,q=1+H*.012,n=P.length/3;for(const[y,w,l]of[[g,3.1*q,1.3*q],[h-Math.min(3,H*.4),3.1,1.3],[h,4.6,1.7]])for(const[e,f]of[[1,1],[1,-1],[-1,-1],[-1,1]])v(s[0]+s[3]*l*e-s[4]*w*f,y,s[2]+s[4]*l*e+s[3]*w*f,CO,e*f>0?.82:1);for(let r=0;r<2;r++)for(let e=0;e<4;e++){const A=n+r*4+e,B=n+r*4+(e+1)%4;X.push(A,B,A+4,B,B+4,A+4)}}}
  for(const t of[-2.05,2.05])for(const r of[-.72,.72]){const o=t+r;nas(()=>[[o-.06,-.19],[o-.045,-.02],[o-.04,0]],RU);nas(()=>[[o-.04,0],[o+.04,0]],FE);nas(()=>[[o+.04,0],[o+.045,-.02],[o+.06,-.19]],RU)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setIndex(X);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.visible=false;grp.add(m);m.updateMatrixWorld(true);return m};
 for(const l of LI)for(let a=Math.max(0,l.pre-1);a<l.i.length-1;a+=PL){const b=Math.min(l.i.length-1,a+PL),c=S[l.i[(a+b)>>1]];TR.push({I:l.i,a,b,x:c[0],z:c[2],m:null,t:null})}
 // paraurti ai capolinea
 const tg=new THREE.BoxGeometry(.26,.15,6.9),tm=new THREE.MeshLambertMaterial({color:0x4a3626}),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),U=new THREE.Vector3(0,1,0),V=new THREE.Vector3(),O=new THREE.Vector3(1,1,1);
 {const g=new THREE.BoxGeometry(1.4,1.7,8),r=new THREE.MeshLambertMaterial({color:0xa32018});for(const[s,v]of LI.map(l=>[S[l.i.at(-1)],1]).concat([[S[LI[0].i[0]],-1]])){const m=new THREE.Mesh(g,r);m.position.set(s[0]+s[3]*v*.5,s[1]+.7,s[2]+s[4]*v*.5);m.rotation.y=Math.atan2(-s[4],s[3]);m.castShadow=true;grp.add(m)}}
 const tra=q=>{const n=Math.floor((q.b-q.a)*DS/.82),I=new THREE.InstancedMesh(tg,tm,n);for(let i=0;i<n;i++){const f=q.a+(i*.82)/DS,j=f|0,t=f-j,a=S[q.I[j]],b=S[q.I[Math.min(q.I.length-1,j+1)]];I.setMatrixAt(i,M.compose(V.set(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-.17,a[2]+(b[2]-a[2])*t),Q.setFromAxisAngle(U,Math.atan2(-a[4],a[3])),O))}I.receiveShadow=true;grp.add(I);I.updateMatrixWorld(true);return I};
 // niente alberi sulla linea
 {const Z=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<S.length;i++){const s=S[i];if(s[1]-s[5]>16)continue;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const t of W.tronchi?.[(Math.floor(s[0]/16)+a)+'|'+(Math.floor(s[2]/16)+b)]||[])if(!t.giu&&ip(t.x-s[0],t.z-s[2])<7.5){t.giu=1;t.a.setMatrixAt(t.i,Z);t.a.instanceMatrix.needsUpdate=true}}}
 const V1=lite?2300:5200,V2=lite?170:380;let t=0;return dt=>{if((t-=dt)>0)return;t=.3;let n=0;const x=C.position.x,z=C.position.z;for(const q of TR){const d=ip(q.x-x,q.z-z)-120;if(d<V1){if(!q.m){if(n++>(lite?3:6)&&d>300)continue;q.m=fa(q.I,q.a,q.b)}q.m.visible=true}else if(q.m){q.m.visible=false;if(d>V1+1500){grp.remove(q.m);q.m.geometry.dispose();q.m=null}}if(d<V2){q.t??=tra(q);q.t.visible=true}else if(q.t){q.t.visible=false;if(d>V2+400){grp.remove(q.t);q.t.dispose();q.t=null}}}}}
// per le mappe
export const disegno=LI.map(l=>{const o=[];for(let i=Math.max(0,l.pre-1);i<l.i.length;i+=6)o.push([S[l.i[i]][0],S[l.i[i]][2]]);const e=S[l.i.at(-1)];o.push([e[0],e[2]]);return o});
