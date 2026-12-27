// Il territorio già pronto: monti, strade e binari calcolati una volta sola e spediti insieme al gioco.
// "foto" impacchetta lo stato appena calcolato, "apri" lo rimette al suo posto. Se il file manca si ricalcola tutto.
import {R as REAL} from './real.js';
import * as G from './geo.js';
const SALTA=new Set(['bl','bn','bo']),GR=[['H',.02,3],['NAT',.02,3],['CARVE',.05,2],['TD',.05,2],['TOWN',.005,2],['WOOD',1,2]];
const zz=async(b,C)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new C('gzip'))).arrayBuffer());
export async function foto(chiave){
 const {ARR,RAD}=G.STATO(),roots={...RAD,REAL},N=[],ID=new Map(),F=[],fun=[];
 const pool=a=>{const o=F.length;let m=0,int=1;for(const v of a){if(!(Math.abs(v)<=m))m=Math.abs(v);if(!Number.isInteger(v))int=0}const k=int?1:m<=1.5?1e5:1e3;let p=0;for(const v of a){const q=Math.round(v*k);F.push(q-p);p=q}return[o,a.length,k]};
 const val=(v,p)=>{if(v===null||typeof v=='string'||typeof v=='boolean')return v;if(typeof v=='number')return Number.isInteger(v)?v:Number.isFinite(v)?+v.toPrecision(9):{f:String(v)};if(v===undefined)return{u:1};if(typeof v=='function'){fun.push(p);return{u:2}}return{r:nodo(v,p)}};
 const nodo=(v,p)=>{let id=ID.get(v);if(id!==undefined)return id;id=N.length;ID.set(v,id);N.push(0);let n;
  const num=a=>a.length>11&&a.every(q=>typeof q=='number'&&Number.isFinite(q));
  if(ArrayBuffer.isView(v))n=['t',v.constructor.name,...pool(v)];
  else if(Array.isArray(v)){const altri=Object.keys(v).length!==v.length;if(altri)fun.push(p+' (array con campi)');n=num(v)?['n',...pool(v)]:['a',v.map((q,i)=>val(q,p+'.'+i))]}
  else if(v instanceof Set){const a=[...v];n=num(a)?['s',...pool(a)]:['S',a.map(q=>val(q,p+'{}'))]}
  else if(v instanceof Map){n=['m',[...v].map(([k,q])=>[val(k,p+'{k}'),val(q,p+'{v}')])]}
  else{if(Object.getPrototypeOf(v)!==Object.prototype)fun.push(p+' (classe)');n=['o'];for(const k in v){if(SALTA.has(k)||typeof v[k]=='function'){if(typeof v[k]=='function'&&p.includes('.'))fun.push(p+'.'+k);continue}n.push(k,val(v[k],p+'.'+k))}}
  N[id]=n;return id};
 const R={};for(const k in roots)R[k]=nodo(roots[k],k);
 const js=new TextEncoder().encode(JSON.stringify({chiave,R,N,nf:F.length})),nF=F.length,PF=new Uint8Array(nF*4),L=G.NX*G.NZ,pez=[new Uint32Array([js.length]),js,new Uint8Array((4-js.length%4)%4)];
 // numeri dei tracciati: differenze a 1/2000, un piano di byte alla volta
 for(let i=0;i<nF;i++){const d=F[i],z=(d<0?-2*d-1:2*d);if(!(z<4294967296))throw Error('numero fuori scala '+d);PF[i]=z&255;PF[nF+i]=z>>>8&255;PF[2*nF+i]=z>>>16&255;PF[3*nF+i]=z>>>24}pez.push(PF);
 for(const[k,st,nb]of GR){const A=ARR[k],P=new Uint8Array(L*nb),B=k=='NAT'?ARR.H:null;let pr=0;for(let i=0;i<L;i++){const q=B?Math.round(A[i]/st)-Math.round(B[i]/st):Math.round(A[i]/st),d=q-pr;pr=q;const z=d<0?-2*d-1:2*d;if(z>=2**(8*nb))throw Error('fuori scala '+k+' '+z);P[i]=z&255;if(nb>1)P[L+i]=z>>8&255;if(nb>2)P[2*L+i]=z>>16&255}pez.push(P)}
 const tot=pez.reduce((a,p)=>a+p.byteLength,0),b=new Uint8Array(tot);let o=0;for(const p of pez){b.set(new Uint8Array(p.buffer,p.byteOffset,p.byteLength),o);o+=p.byteLength}
 return{b:await zz(b,CompressionStream),grezzo:tot,nodi:N.length,numeri:F.length,json:js.length,fun:[...new Set(fun)]}}
export async function apri(chiave){
 if(!chiave||typeof DecompressionStream=='undefined')return false;let b;
 try{const r=await fetch(new URL('./mondo-'+chiave+'.bin',import.meta.url));if(!r.ok)return false;b=await zz(await r.arrayBuffer(),DecompressionStream)}catch{return false}
 const nj=new Uint32Array(b.buffer,0,1)[0],J=JSON.parse(new TextDecoder().decode(b.subarray(4,4+nj)));if(J.chiave!==chiave)return false;
 let o=4+nj+(4-nj%4)%4;const nF=J.nf,o0=o,leggi=(i,n,k)=>{const a=new Float64Array(n);let p=0;for(let j=0;j<n;j++,i++){const z=(b[o0+i]|b[o0+nF+i]<<8|b[o0+2*nF+i]<<16|b[o0+3*nF+i]<<24)>>>0;p+=z&1?-((z+1)/2):z/2;a[j]=p/k}return a};o+=nF*4;const{ARR,RAD}=G.STATO(),L=G.NX*G.NZ,roots={...RAD,REAL},I=new Array(J.N.length);
 for(const[k,st,nb]of GR){const A=ARR[k],P=b.subarray(o,o+L*nb),B=k=='NAT'?ARR.H:null;o+=L*nb;let pr=0;for(let i=0;i<L;i++){let z=P[i];if(nb>1)z|=P[L+i]<<8;if(nb>2)z|=P[2*L+i]<<16;pr+=z&1?-(z+1>>1):z>>1;A[i]=(B?Math.round(B[i]/st)+pr:pr)*st}}
 const TI={Float32Array,Float64Array,Uint8Array,Int8Array,Uint16Array,Int16Array,Uint32Array,Int32Array};
 for(const k in J.R)I[J.R[k]]=roots[k];
 J.N.forEach((n,i)=>{const w=I[i];if(n[0]=='t')I[i]=new TI[n[1]](leggi(n[2],n[3],n[4]));else if(n[0]=='n'){const a=Array.from(leggi(n[1],n[2],n[3]));if(w){w.length=0;for(const v of a)w.push(v)}else I[i]=a}else if(n[0]=='s')I[i]=new Set(leggi(n[1],n[2],n[3]));else if(!w)I[i]=n[0]=='a'?[]:n[0]=='S'?new Set:n[0]=='m'?new Map:{};else if(n[0]=='a')w.length=0;else if(n[0]=='m'||n[0]=='S')w.clear()});
 const val=v=>v===null||typeof v!='object'?v:'r'in v?I[v.r]:'f'in v?Number(v.f):undefined;
 J.N.forEach((n,i)=>{const w=I[i];if(n[0]=='a')for(const v of n[1])w.push(val(v));else if(n[0]=='S')for(const v of n[1])w.add(val(v));else if(n[0]=='m')for(const[k,v]of n[1])w.set(val(k),val(v));else if(n[0]=='o')for(let j=1;j<n.length;j+=2)w[n[j]]=val(n[j+1])});
 G.STATO().fine();return true}
