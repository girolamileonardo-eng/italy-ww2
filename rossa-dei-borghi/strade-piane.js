// Raddrizza i tratti di strada rimasti storti (di traverso o troppo ripidi) dopo che rupi, fossi e città hanno modificato il terreno.
// Lavora sulla griglia delle quote prima che nasca il mondo; binari, aeroporti, ponti e autostrade non si toccano.
import {R as REAL} from './real.js';
import * as G from './geo.js';
const{CELL,NX,NZ,X0,Z0}=G;
export function raddrizza(){const{ARR,RAD}=G.STATO(),H=ARR.H,B=new Uint8Array(NX*NZ),hAt=G.hAt,cl=(v,a,b)=>v<a?a:v>b?b:v;
 const celle=(x,z,r,f)=>{const i0=Math.max(0,Math.ceil((x-r-X0)/CELL)),i1=Math.min(NX-1,Math.floor((x+r-X0)/CELL)),j0=Math.max(0,Math.ceil((z-r-Z0)/CELL)),j1=Math.min(NZ-1,Math.floor((z+r-Z0)/CELL));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=Math.hypot(X0+i*CELL-x,Z0+j*CELL-z);if(d<=r)f(j*NX+i,d)}};
 for(const k in RAD.TR){const t=RAD.TR[k].t;for(let i=0;i<t.n;i+=2)celle(t.x[i],t.z[i],15,q=>{if(Math.abs(t.y[i]-H[q])<7)B[q]=1})}
 const storto=(P,i)=>{const p=P[i],a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l,w=Math.max(1.3,p[2]);return Math.abs(hAt(p[0]-tz*w,p[1]+tx*w)-hAt(p[0]+tz*w,p[1]-tx*w))/(2*w)>.13||Math.abs(hAt(b[0],b[1])-hAt(a[0],a[1]))/l>.27};
 let fatti=0;
 for(let giro=0;giro<3;giro++){const SW=new Float32Array(H.length),SY=new Float32Array(H.length),D=new Float32Array(H.length).fill(99);let n=0;
  for(const r of REAL.roads){if(r.br||r.sotto||r.aut)continue;const P=[];for(let i=1;i<r.p.length;i++){const[a,b]=[r.p[i-1],r.p[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.ceil(l/2));for(let j=0;j<m;j++)P.push([a[0]+(b[0]-a[0])*j/m,a[1]+(b[1]-a[1])*j/m,r.w*.38])}P.push([...r.p[r.p.length-1],r.w*.38]);
   const S=P.map((p,i)=>G.inside(p[0],p[1])&&!G.inAero(p[0],p[1],4)&&storto(P,i)?1:0);if(!S.some(v=>v))continue;
   // tratto storto più i raccordi prima e dopo, lunghi quanto serve per non superare il 20%
   const M=new Uint8Array(P.length),amp=14+giro*10;S.forEach((v,i)=>{if(v){n++;for(let k=Math.max(0,i-amp);k<=Math.min(P.length-1,i+amp);k++)M[k]=1}});
   for(let i=0;i<P.length;i++){if(!M[i])continue;let e=i;while(e+1<P.length&&M[e+1])e++;const L=e-i+1;let y=[];for(let k=i;k<=e;k++)y.push(hAt(P[k][0],P[k][1]));
    const y0=y[0],y1=y[L-1];for(let t=0;t<3;t++){const c=[0];for(const v of y)c.push(c[c.length-1]+v);y=y.map((_,k)=>{const q=Math.min(9,k,L-1-k);return(c[k+q+1]-c[k-q])/(2*q+1)})}
    const g=Math.max(.2,Math.abs(y1-y0)/(2*(L-1)||1)*1.05)*2;for(let t=0;t<40;t++){let mosso=0;for(let k=1;k<L;k++){const d=y[k]-y[k-1];if(Math.abs(d)>g){const c=(Math.abs(d)-g)/2*Math.sign(d);if(k<L-1)y[k]-=c;if(k>1)y[k-1]+=c;mosso=1}}if(!mosso)break}
    for(let k=i;k<=e;k++){const p=P[k];celle(p[0],p[1],r.w/2+19,(q,d)=>{if(B[q])return;const u=Math.max(0,d-r.w/2),w=1/(1+u*u*u*.05);SW[q]+=w;SY[q]+=w*y[k-i];if(u<D[q])D[q]=u})}i=e}}
  for(let q=0;q<H.length;q++)if(SW[q]){const u=cl((D[q]-9)/9,0,1),f=u*u*(3-2*u);H[q]=SY[q]/SW[q]*(1-f)+H[q]*f}
  if(!giro)fatti=n;if(!n)break;fatti=[fatti,n]}
  // rifinitura congiunta: su tutte le strade attorno ai tratti storti si impone carreggiata in piano e pendenza massima, a piccoli passi
  const Z=new Map(),cz=(x,z)=>Math.floor(x/16)*8192+Math.floor(z/16),PP=[];
  for(const r of REAL.roads){if(r.br||r.sotto||r.aut)continue;const P=[];for(let i=1;i<r.p.length;i++){const[a,b]=[r.p[i-1],r.p[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.ceil(l/2));for(let j=0;j<m;j++)P.push([a[0]+(b[0]-a[0])*j/m,a[1]+(b[1]-a[1])*j/m,r.w*.38])}P.push([...r.p[r.p.length-1],r.w*.38]);PP.push(P);P.forEach((p,i)=>{if(G.inside(p[0],p[1])&&!G.inAero(p[0],p[1],4)&&storto(P,i))for(let a=-3;a<4;a++)for(let b=-3;b<4;b++)Z.set(cz(p[0]+a*16,p[1]+b*16),1)})}
  const nodo=(x,z)=>{const u=(x-X0)/CELL,v=(z-Z0)/CELL,a=u|0,b=v|0,f=u-a,g=v-b,k=b*NX+a;return[k,k+1,k+NX,k+NX+1,(1-f)*(1-g),f*(1-g),(1-f)*g,f*g]},T=[],P2=[];
  for(const P of PP){let pr=null;P.forEach((p,i)=>{if(!G.inside(p[0],p[1])||!Z.has(cz(p[0],p[1]))){pr=null;return}const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l,w=p[2]*1.25,c=nodo(p[0],p[1]);T.push([nodo(p[0]-tz*w,p[1]+tx*w),nodo(p[0]+tz*w,p[1]-tx*w),2*w*.03]);if(pr&&i%2==0){const d=Math.hypot(p[0]-pr[0],p[1]-pr[1]);if(d>1)T.push([c,pr[2],d*.2]);pr=[p[0],p[1],c]}else if(!pr)pr=[p[0],p[1],c]})}
  const h=n=>H[n[0]]*n[4]+H[n[1]]*n[5]+H[n[2]]*n[6]+H[n[3]]*n[7],nn=new Map();
  for(let t=0;t<260;t++)for(const[a,b,mx]of T){const d=h(a)-h(b),e=Math.abs(d)-mx;if(e<=0)continue;const W={};for(let j=0;j<4;j++){if(!B[a[j]])W[a[j]]=(W[a[j]]||0)+a[4+j];if(!B[b[j]])W[b[j]]=(W[b[j]]||0)-b[4+j]}let z=0;for(const k in W)z+=W[k]*W[k];if(z<.02)continue;const q=-Math.sign(d)*e*.8/Math.max(z,.12);for(const k in W)H[k]+=q*W[k]}
 return fatti}
// Cavalcavia sulla ferrovia: i terrapieni delle rampe, che le correzioni di sopra avevano spianato lasciando uno scalino di 4-5 metri.
export function rampeCavalcavia(){const{ARR,RAD}=G.STATO(),H=ARR.H,HC=G.HC,PC=G.PC,Lc=G.Lc;let n=0;
 for(const q of RAD.INCR){if(q.t!='c')continue;const Y=new Map();
  for(const r of REAL.roads){if(r.br||r.sotto||r.aut)continue;for(let i=1;i<r.p.length;i++){const[a,b]=[r.p[i-1],r.p[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.ceil(l/2));for(let j=0;j<=m;j++){const x=a[0]+(b[0]-a[0])*j/m,z=a[1]+(b[1]-a[1])*j/m,d=Math.hypot(x-q.x,z-q.z);if(d>125||d<Lc-3||!G.inside(x,z)||d<60&&Math.abs(((x-q.x)*q.ux+(z-q.z)*q.uz)/d)<.5)continue;const y=q.ty+HC-.1-Math.max(0,d-Lc)*PC-(d<Lc+14?.4:0);if(y<G.hAt(x,z)-.2&&d>40)continue;
   const R=r.w/2+17,i0=Math.max(0,Math.ceil((x-R-X0)/CELL)),i1=Math.min(NX-1,Math.floor((x+R-X0)/CELL)),j0=Math.max(0,Math.ceil((z-R-Z0)/CELL)),j1=Math.min(NZ-1,Math.floor((z+R-Z0)/CELL));for(let v=j0;v<=j1;v++)for(let u=i0;u<=i1;u++){const X=X0+u*CELL,Z=Z0+v*CELL,e=Math.max(0,Math.hypot(X-x,Z-z)-r.w/2-CELL*.75);if(Math.abs((X-q.x)*q.ux+(Z-q.z)*q.uz)<Lc-4||G.nearestS(X,Z).d<13.5)continue;const k=v*NX+u,h=y-e*.62;if(h>(Y.get(k)??-1e9))Y.set(k,h)}}}}
  for(const[k,h]of Y)if(h>H[k]){H[k]=h;n++}}return n}
