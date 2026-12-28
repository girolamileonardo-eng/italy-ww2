// Calcio e pugno per tutte le persone: si parte dalla posa ferma e si ruotano gamba e braccia,
// aggiungendo righe nuove alla tabella delle ossa (3 righe di matrice per osso, mezza precisione).
import * as THREE from 'three';
const da=THREE.DataUtils.fromHalfFloat,a=THREE.DataUtils.toHalfFloat;
const mis=(P,t)=>{t=Math.max(0,Math.min(1,t));for(let i=1;i<P.length;i++)if(t<=P[i][0]){const[u,...x]=P[i-1],[v,...y]=P[i],k=(t-u)/(v-u||1),s=k*k*(3-2*k);return x.map((e,j)=>e+(y[j]-e)*s)}return P[P.length-1].slice(1)};
export function mosse(p,B){const H=p.H,N=p.B,L=p.liv[0],src=new Uint16Array(B,p.a,H*N*12),r0=p.clip.fermo[0],M=b=>{const o=r0*N*12+b*12;return Array.from(src.subarray(o,o+12),da)};
 // a che cosa appartiene ogni osso: centro dei punti che muove, nella posa ferma
 const pos=new Int16Array(B,L.p,L.n*4),J=new Uint8Array(B,L.j,L.n*4),W=new Uint8Array(B,L.w,L.n*4),c=Array.from({length:N},()=>[0,0,0,0]),mm=[...Array(N)].map((_,b)=>M(b));
 for(let i=0;i<L.n;i++)for(let k=0;k<4;k++){const w=W[i*4+k];if(w<120)continue;const b=J[i*4+k],m=mm[b];if(!m)continue;const x=pos[i*4]/16000,y=pos[i*4+1]/16000,z=pos[i*4+2]/16000;for(let r=0;r<3;r++)c[b][r]+=m[r*4]*x+m[r*4+1]*y+m[r*4+2]*z+m[r*4+3];c[b][3]++}
 let alto=0;const C=c.map(v=>v[3]?[v[0]/v[3],v[1]/v[3],v[2]/v[3]]:null);for(const v of C)if(v)alto=Math.max(alto,v[1]);const h=alto/1.62; // 1,62 m: centro della testa di un adulto
 const G={co:[],ti:[],pi:[],om:[[],[]],av:[[],[]]};
 C.forEach((v,b)=>{if(!v)return;const y=v[1]/h,z=v[2]/h,s=z>0?0:1;if(y<.86&&Math.abs(z)<.24&&z<-.02&&y>.55)G.co.push(b);else if(y<=.55&&z<-.02&&Math.abs(z)<.24)(y>.16?G.ti:G.pi).push(b);else if(Math.abs(z)>.15&&y>.6&&y<1.5)(y>1.17?G.om:G.av)[s].push(b)});
 const ruota=(m,x,y,t)=>{const k=Math.cos(t),s=Math.sin(t),o=m.slice();for(let j=0;j<4;j++){const X=m[j]-(j==3?x:0),Y=m[4+j]-(j==3?y:0);o[j]=k*X-s*Y+(j==3?x:0);o[4+j]=s*X+k*Y+(j==3?y:0)}return o};
 const nc=14,np=10,out=new Uint16Array((H+nc+np+1)*N*12);out.set(src);const riga=(r,f)=>{for(let b=0;b<N;b++){const m=f(b,mm[b]);for(let i=0;i<12;i++)out[(r*N+b)*12+i]=a(m[i])}};
 const gr=Math.PI/180,anca=[0,.93*h],gin=[.02,.5*h],sp=[0,1.42*h],go=[-.01,1.14*h];
 const CA=[[0,0,0,0],[.22,-32,-85,18],[.45,88,-12,-28],[.6,80,-20,-22],[1,0,0,0]],PU=[[0,30,95,35,100],[.25,5,125,40,100],[.5,92,4,20,110],[.68,84,16,24,108],[1,30,95,35,100]];
 for(let i=0;i<nc;i++){const[t,k,b9]=mis(CA,i/(nc-1));riga(H+i,(b,m)=>{if(G.co.includes(b))return ruota(m,...anca,t*gr);if(G.ti.includes(b)||G.pi.includes(b))return ruota(ruota(m,...gin,k*gr),...anca,t*gr);for(const s of[0,1]){if(G.om[s].includes(b))return ruota(m,...sp,(s?-b9:b9)*gr);if(G.av[s].includes(b))return ruota(ruota(m,...go,45*Math.sin(i/(nc-1)*Math.PI)*gr),...sp,(s?-b9:b9)*gr)}return m})}
 for(let i=0;i<np;i++){const[d1,d2,l1,l2]=mis(PU,i/(np-1));riga(H+nc+i,(b,m)=>{for(const s of[0,1]){const[o,e]=s?[d1,d2]:[l1,l2];if(G.om[s].includes(b))return ruota(m,...sp,o*gr);if(G.av[s].includes(b))return ruota(ruota(m,...go,e*gr),...sp,o*gr)}return m})}
 // in sella: busto avanti, ginocchia strette al serbatoio, mani al manubrio. L'origine resta ai piedi della posa in piedi
 {const LE=-36*gr,col=[0,1.5*h],apri=(m,t)=>{const k=Math.cos(t),s=Math.sin(t),o=m.slice();for(let j=0;j<4;j++){const Y=m[4+j]-(j==3?anca[1]:0),Z=m[8+j];o[4+j]=k*Y-s*Z+(j==3?anca[1]:0);o[8+j]=s*Y+k*Z}return o},su=(m,p)=>{const x=p[0]-anca[0],y=p[1]-anca[1],o=m.slice();o[3]+=Math.cos(LE)*x-Math.sin(LE)*y-x;o[7]+=Math.sin(LE)*x+Math.cos(LE)*y-y;return o},alti=new Set(),co=new Set(),ti=new Set();C.forEach((v,b)=>{if(!v)return;const y=v[1]/h,z=Math.abs(v[2]/h);if(y<.86&&z<.24&&z>.02){if(y>.55)co.add(b);else ti.add(b)}});C.forEach((v,b)=>{if(v&&v[1]/h>1.5&&Math.abs(v[2]/h)<.14)alti.add(b)});
  riga(H+nc+np,(b,m)=>{const gz=ti.has(b);if(gz||co.has(b)){const z=C[b]?C[b][2]:0;let r=gz?ruota(m,...gin,-90*gr):m;r=ruota(r,...anca,66*gr);return apri(r,(z>0?-1:1)*9*gr)}for(const q of[0,1]){if(G.om[q].includes(b))return su(ruota(m,...sp,46*gr),sp);if(G.av[q].includes(b))return su(ruota(ruota(m,...go,16*gr),...sp,46*gr),sp)}if(alti.has(b))return su(ruota(m,...col,-8*gr),col);return C[b]&&C[b][1]/h<.8?m:ruota(m,...anca,LE)});
  p.sella={anca:anca[1],testa:su([1,0,0,0,0,1,0,1.66*h,0,0,1,0],col).filter((_,i)=>i==3||i==7)}}
 p.clip.moto=[H+nc+np,0,1];p.clip.calcio=[H,nc-1,24];p.clip.pugno=[H+nc,np-1,24];p.H=H+nc+np+1;while(p.mani&&p.mani.length<p.H)p.mani.push(p.mani[r0]||p.mani[0]);p.G9=G;return out}
