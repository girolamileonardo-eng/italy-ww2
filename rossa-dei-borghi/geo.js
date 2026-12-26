// Territorio: coordinate ricalcate da OpenStreetMap (unità "pixel" di mappa, 7.81 m l'una), scala 1:1.
import {R as REAL} from './real.js';
export const S=7.81, X=p=>(p-800)*S, Z=p=>(p-220)*S;
export const CELL=8, NX=16*96+1, NZ=12*96+1, X0=X(60), Z0=Z(-380);
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const smooth=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
export {lerp,clamp};
export function rng(seed){let a=seed|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const PERM=new Float32Array(65536);{const r=rng(77);for(let i=0;i<65536;i++)PERM[i]=r()}
export function noise(x,z){const i=Math.floor(x),j=Math.floor(z);let f=x-i,g=z-j;f=f*f*(3-2*f);g=g*g*(3-2*g);
 const a=i&255,b=(i+1)&255,c=(j&255)<<8,d=((j+1)&255)<<8;return lerp(lerp(PERM[a|c],PERM[b|c],f),lerp(PERM[a|d],PERM[b|d],f),g)}
export const fbm=(x,z)=>noise(x,z)*.53+noise(x*2.1+9,z*2.1)*.27+noise(x*4.3,z*4.3+7)*.13+noise(x*8.7,z*8.7)*.07;

// fiumi e fossi: [x,y,profondità,mezza larghezza]
export const RIVERS=[];export const ROADS=[];
// linea ferroviaria del gioco
const TP=[[-5300,2900],[-4500,2660],[-3800,2470],[-3350,2400],[-3000,2395],[-2840,2415],[-2722,2446],[-2640,2503],[-2575,2568],[-2500,2622],[-2400,2650],[-2250,2664],[-2100,2672],[-1950,2690],[-1650,2670],[-1350,2540],[-1050,2350],[-780,2185],[-520,2115],[-250,2110],[50,2130],[330,2050],[640,1850],[900,1570],[1180,1230],[1480,830],[1780,380],[2080,-60],[2330,-500],[2500,-950],[2590,-1400],[2600,-1800],[2592,-2060],[2592,-2215]];
export const track={ds:2,x:[],y:[],z:[],tx:[],tz:[],n:0};
function buildTrack(){ // Catmull-Rom centripeta ricampionata ogni 2 m
 const P=TP.map(p=>p.slice()),pts=[];P.unshift([2*P[0][0]-P[1][0],2*P[0][1]-P[1][1]]);const L=P.length;P.push([2*P[L-1][0]-P[L-2][0],2*P[L-1][1]-P[L-2][1]]);
 for(let i=1;i<P.length-2;i++){const[a,b,c,d]=[P[i-1],P[i],P[i+1],P[i+2]],q=(u,v)=>Math.sqrt(Math.hypot(u[0]-v[0],u[1]-v[1])),t1=q(a,b),t2=t1+q(b,c),t3=t2+q(c,d);
  for(let k=0;k<200;k++){const t=t1+(t2-t1)*k/200,o=[];for(const m of[0,1]){const A1=(t1-t)/t1*a[m]+t/t1*b[m],A2=(t2-t)/(t2-t1)*b[m]+(t-t1)/(t2-t1)*c[m],A3=(t3-t)/(t3-t2)*c[m]+(t-t2)/(t3-t2)*d[m],B1=(t2-t)/t2*A1+t/t2*A2,B2=(t3-t)/(t3-t1)*A2+(t-t1)/(t3-t1)*A3;o.push((t2-t)/(t2-t1)*B1+(t-t1)/(t2-t1)*B2)}pts.push(o)}}
 let acc=0,next=0;const T=track;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);while(next<=acc+l){const f=(next-acc)/l;T.x.push(lerp(a[0],b[0],f));T.z.push(lerp(a[1],b[1],f));next+=T.ds}acc+=l}
 for(let pass=0;pass<30;pass++)for(const k of['x','z']){const o=T[k].slice();for(let i=4;i<o.length-4;i++)T[k][i]=(o[i-4]+2*o[i]+o[i+4])/4}
 T.n=T.x.length;T.len=(T.n-1)*T.ds;for(let i=0;i<T.n;i++){const a=Math.max(0,i-1),b=Math.min(T.n-1,i+1),dx=T.x[b]-T.x[a],dz=T.z[b]-T.z[a],l=Math.hypot(dx,dz);T.tx.push(dx/l);T.tz.push(dz/l)}}
buildTrack();
export function at(s,off=0,up=0,o={}){const T=track,f=clamp(s/T.ds,0,T.n-1.001),i=f|0,t=f-i,L=k=>T[k][i]+(T[k][i+1]-T[k][i])*t;const ex=s-clamp(s,0,T.len);o.tx=L('tx');o.tz=L('tz');o.x=L('x')-o.tz*off+o.tx*ex;o.z=L('z')+o.tx*off+o.tz*ex;o.y=L('y')+up;return o}
export function nearestS(x,z){let b=1e18,k=0;for(let i=0;i<track.n;i+=2){const d=(track.x[i]-x)**2+(track.z[i]-z)**2;if(d<b){b=d;k=i}}return{s:k*2,d:Math.sqrt(b)}}
const sP=(a,b)=>nearestS(a,b).s;
export const STATIONS=[{n:'Nepi',s:sP(-3080,2396)},{n:"Castel Sant'Elia",s:sP(-330,2110)},{n:'Civita Castellana',s:track.len-165}];
export const H=new Float32Array(NX*NZ),NAT=new Float32Array(NX*NZ),CARVE=new Float32Array(NX*NZ),TD=new Float32Array(NX*NZ).fill(999);
const samp=A=>(x,z)=>{const u=clamp((x-X0)/CELL,0,NX-1.001),v=clamp((z-Z0)/CELL,0,NZ-1.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*NX+i;return(A[k]*(1-f)+A[k+1]*f)*(1-g)+(A[k+NX]*(1-f)+A[k+NX+1]*f)*g};
export const hAt=samp(H),natAt=samp(NAT),carveAt=samp(CARVE),tdAt=samp(TD);
export const inside=(x,z)=>x>X0&&z>Z0&&x<X0+(NX-1)*CELL&&z<Z0+(NZ-1)*CELL;
export let tunnel=[0,0];
const TOWN=new Float32Array(NX*NZ),WOOD=new Uint8Array(NX*NZ);
function blur(A,w,h,r,n=2){let s=A,t=new Float32Array(A.length);for(let p=0;p<n;p++){for(let j=0;j<h;j++){let a=0;for(let i=-r;i<=r;i++)a+=s[j*w+clamp(i,0,w-1)];for(let i=0;i<w;i++){t[j*w+i]=a/(2*r+1);a+=s[j*w+Math.min(w-1,i+r+1)]-s[j*w+Math.max(0,i-r)]}}const u=new Float32Array(A.length);for(let i=0;i<w;i++){let a=0;for(let j=-r;j<=r;j++)a+=t[clamp(j,0,h-1)*w+i];for(let j=0;j<h;j++){u[j*w+i]=a/(2*r+1);a+=t[Math.min(h-1,j+r+1)*w+i]-t[Math.max(0,j-r)*w+i]}}s=u}return s}
export function buildTerrain(){
 const T=track;for(let j=0,k=0;j<NZ;j++)for(let i=0;i<NX;i++,k++)H[k]=REAL.h(X0+i*CELL,Z0+j*CELL);
 // profondità rispetto al pianoro circostante
 const q=8,w=Math.ceil(NX/q),h=Math.ceil(NZ/q),lo=new Float32Array(w*h),mx=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)lo[j*w+i]=H[Math.min(NZ-1,j*q)*NX+Math.min(NX-1,i*q)];const R=6;for(let j=0;j<h;j++)for(let i=0;i<w;i++){let m=-1e9;for(let b=-R;b<=R;b++)for(let a=-R;a<=R;a++)if(a*a+b*b<=R*R)m=Math.max(m,lo[clamp(j+b,0,h-1)*w+clamp(i+a,0,w-1)]);mx[j*w+i]=m}const mb=blur(mx,w,h,2);
 // le pareti di tufo: nei tratti ripidi il pendio diventa rupe e gradone (il rilievo a 14 m le smussa)
 const src=H.slice();for(let j=1,k;j<NZ-1;j++)for(let i=1;i<NX-1;i++){k=j*NX+i;const sl=Math.hypot(src[k+1]-src[k-1],src[k+NX]-src[k-NX])/(2*CELL),u=smooth(.15,.28,sl);if(u>0){const x=X0+i*CELL,z=Z0+j*CELL,st=26,o=noise(x*.004,z*.004)*20+(noise(x*.03,z*.03)-.5)*7,v=(src[k]+o)/st,f=Math.floor(v),t=v-f;const s=t<.55?t*.36:t<.72?lerp(.2,.93,(t-.55)/.17):lerp(.93,1,(t-.72)/.28);H[k]=lerp(src[k],(f+s)*st-o,u*.6)}}
 for(let j=0,k=0;j<NZ;j++)for(let i=0;i<NX;i++,k++){const u=Math.min(w-1.01,i/q),v=Math.min(h-1.01,j/q),a=u|0,b=v|0,f=u-a,g=v-b,n=b*w+a;CARVE[k]=Math.max(0,(mb[n]*(1-f)+mb[n+1]*f)*(1-g)+(mb[n+w]*(1-f)+mb[n+w+1]*f)*g-H[k]-7)}
 for(const b of REAL.b){const x=b.p.reduce((a,p)=>a+p[0],0)/b.p.length,z=b.p.reduce((a,p)=>a+p[1],0)/b.p.length;b.x=x;b.z=z;eachCell(x,z,34,(k,d)=>{TOWN[k]=Math.min(1.2,TOWN[k]+.62*(1-d/35))})}
 {const c=document.createElement('canvas');c.width=NX;c.height=NZ;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#f00';for(const p of REAL.wood){g.beginPath();p.forEach((v,i)=>{const a=(v[0]-X0)/CELL,b=(v[1]-Z0)/CELL;i?g.lineTo(a,b):g.moveTo(a,b)});g.fill()}const d=g.getImageData(0,0,NX,NZ).data;for(let i=0;i<WOOD.length;i++)WOOD[i]=d[i*4]}
 {const h0=REAL.h(-572,1935);eachCell(-480,1925,130,k=>{const x=X0+k%NX*CELL,z=Z0+(k/NX|0)*CELL,b=inBorgo(x,z);if(b==0||x>-590&&x<-548&&z>1905&&z<1992)H[k]=Math.max(H[k],h0-Math.max(0,x+555)*.022);TOWN[k]=Math.max(TOWN[k],b>=0||x>-592&&x<-548&&z>1905&&z<1990?1:0)})}
 for(const q of RUPI)for(let i=1;i<q.p.length;i++){const[a,b]=[q.p[i-1],q.p[i]],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);q.sg??=Math.sign(((q.c[0]-a[0])*dz-(q.c[1]-a[1])*dx))}
 {const best=new Map();for(const q of RUPI){for(let i=1;i<q.p.length;i++){const[a,b]=[q.p[i-1],q.p[i]],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);eachCell((a[0]+b[0])/2,(a[1]+b[1])/2,l/2+150,k=>{const x=X0+k%NX*CELL,z=Z0+(k/NX|0)*CELL,t=((x-a[0])*dx+(z-a[1])*dz)/(l*l),u=clamp(t,0,1),d=Math.hypot(x-a[0]-dx*u,z-a[1]-dz*u);const o=best.get(k);if(o&&o[0]<=d)return;const side=Math.sign((x-a[0])*dz-(z-a[1])*dx)*(q.c[0]!=null?q.sg:1),end=(i==1&&t<0||i==q.p.length-1&&t>1)?smooth(60,0,d):1;best.set(k,[d,side,q.d*end])})}}
  for(const[k,[d,s,D]]of best)if(s<0)H[k]-=D*smooth(0,7,d)*(1-smooth(35,150,d));else H[k]+=1.5*(1-smooth(0,30,d))}
 for(const[x,z,r]of[[-275,1985,27],[2814,-2225,34],[2600,-2330,56],[-2540,2846,44]]){let s=0,n=0;eachCell(x,z,r*.7,k=>{s+=H[k];n++});const h=s/n;eachCell(x,z,r*1.6,(k,d)=>{H[k]=lerp(h,H[k],smooth(r,r*1.6,d))})}
 NAT.set(H);
 // livelletta: segue il terreno, taglia i dossi e scavalca i fossi
 let y=[];for(let i=0;i<T.n;i++)y.push(REAL.h(T.x[i],T.z[i]));for(let p=0;p<3;p++){const o=new Array(T.n),R=105,pre=[0];for(let i=0;i<T.n;i++)pre.push(pre[i]+y[i]);for(let i=0;i<T.n;i++){const r=Math.min(R,i,T.n-1-i);o[i]=(pre[i+r+1]-pre[i-r])/(2*r+1)}y=o}T.y=y.map(v=>v+3.2);
 const TY=new Float32Array(NX*NZ);for(let i=0;i<T.n;i+=2)eachCell(T.x[i],T.z[i],72,(k,d)=>{if(d<TD[k]){TD[k]=d;TY[k]=T.y[i]}});
 let best=0,a=-1;tunnel[0]=tunnel[1]=0;for(let i=0;i<=T.n;i++){const on=i<T.n&&natAt(T.x[i],T.z[i])>T.y[i]+11.5;if(on&&a<0)a=i;if(!on&&a>=0){if(i-a>best&&i-a>25){best=i-a;tunnel[0]=a*2;tunnel[1]=(i-1)*2}a=-1}}
 const mid=at((tunnel[0]+tunnel[1])/2,0,0),half=(tunnel[1]-tunnel[0])/2;
 for(let k=0;k<H.length;k++)if(TD[k]<71){const d=TD[k],ty=TY[k]-.75;let h=H[k];const i=k%NX,j=(k/NX)|0,x=X0+i*CELL,z=Z0+j*CELL,inT=((x-mid.x)*mid.tx+(z-mid.z)*mid.tz);
  if(half>0&&Math.hypot(x-mid.x,z-mid.z)<half+80&&Math.abs(inT)<half){if(d<12)h=ty}
  else{const e=Math.max(0,d-13);if(h>ty)h=Math.min(h,ty+e*1.15);else if(ty-h<7.5)h=Math.max(h,ty-e*.6)}H[k]=h}
}
export function eachCell(x,z,r,f){const i0=Math.max(0,Math.ceil((x-r-X0)/CELL)),i1=Math.min(NX-1,Math.floor((x+r-X0)/CELL)),j0=Math.max(0,Math.ceil((z-r-Z0)/CELL)),j1=Math.min(NZ-1,Math.floor((z+r-Z0)/CELL));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=Math.hypot(X0+i*CELL-x,Z0+j*CELL-z);if(d<=r)f(j*NX+i,d)}}
export const TOWNS=[];
// ciglio delle rupi, ricalcato da mappa e foto: salto in metri, punto interno (lato alto), tracciato
// borgo vecchio di Castel Sant'Elia, dalla foto aerea: la mappa libera non ne riporta le case
const pw=(a,b)=>[-516+(a-684)*.47,1903.5+(b-440)*.47];
export const BORGO=[[[600,447],[690,455],[790,470],[900,490],[910,545],[880,592],[800,602],[700,618],[604,612]].map(p=>pw(...p)),[[602,328],[760,318],[1000,330],[1092,345],[1012,425],[950,468],[850,462],[780,440],[604,425]].map(p=>pw(...p))];
const inP=(p,x,z)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!=(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])r=!r;return r};
export const inBorgo=(x,z)=>BORGO.findIndex(p=>inP(p,x,z));
export const RUPI=[
 {d:20,c:[-430,1840],p:[[-1010,2150],[-900,2125],[-790,2078],[-722,2052],[-660,2030],[-612,2003],[-575,1995],[-530,1996],[-480,1994],[-436,1983],[-406,1962],[-398,1934],[-372,1918],[-330,1910],[-282,1908],[-248,1922],[-222,1958],[-182,2012],[-130,2042],[-85,2068],[0,2072],[55,2052],[115,2018],[190,1965],[270,1905],[360,1850]]},
 {d:17,c:[-2250,2830],p:[[-2590,2945],[-2540,2938],[-2440,2958],[-2340,2952],[-2235,2938],[-2185,2918],[-2130,2902],[-2075,2872],[-1980,2838],[-1905,2856],[-1850,2830],[-1790,2802],[-1735,2765]]},
 {d:12,c:[-2250,2800],p:[[-2370,2722],[-2280,2712],[-2180,2702],[-2080,2722],[-1950,2762],[-1860,2752],[-1760,2732]]},
 {d:22,c:[2900,-2330],p:[[2655,-2225],[2740,-2168],[2815,-2148],[2900,-2165],[2985,-2182],[3130,-2198],[3230,-2232],[3340,-2262],[3440,-2290]]},
 {d:22,c:[2900,-2350],p:[[2560,-2392],[2650,-2408],[2740,-2470],[2790,-2525],[2850,-2528],[2900,-2512]]},{d:20,c:[2950,-2350],p:[[3035,-2498],[3140,-2488],[3260,-2492],[3400,-2482],[3520,-2490]]},
 {d:18,c:[2500,-1500],p:[[3150,-1900],[3420,-1880],[3530,-1990],[3520,-2060],[3600,-2090],[3760,-2065]],s:1}];
const town=samp(TOWN);export const townAt=(x,z)=>Math.min(1,town(x,z));
export function forestAt(x,z){const i=Math.round((x-X0)/CELL),j=Math.round((z-Z0)/CELL),wd=i>=0&&j>=0&&i<NX&&j<NZ&&WOOD[j*NX+i]>100?1:0,c=carveAt(x,z);return Math.max(wd,smooth(8,20,c)*.85)*(1-Math.min(1,townAt(x,z)*1.8))}
