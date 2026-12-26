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
export const LINEE={valle:{n:"Nepi – Castel Sant'Elia – Civita Castellana",c:'#e0303c'},
 cse:{n:"San Lorenzo – Castel Sant'Elia",c:'#3fbf5f',st:['San Lorenzo',"Castel Sant'Elia"],p:[[-2000,-620],[-1900,-620],[-1780,-620],[-1650,-617],[-1520,-560],[-1400,-420],[-1280,-220],[-1200,20],[-1190,400],[-1220,800],[-1270,1200],[-1330,1600],[-1342,1950],[-1350,2170],[-1270,2325],[-1150,2355],[-1030,2310],[-800,2166]],acc:['valle',1,-26,240]},
 civ:{n:'San Lorenzo – Civita Castellana',c:'#4a93e0',st:['San Lorenzo','Civita Castellana'],p:[[-2000,-646],[-1900,-646],[-1780,-646],[-1610,-648],[-1450,-735],[-1320,-800],[-1160,-940],[-1000,-1100],[-840,-1260],[-680,-1420],[-520,-1580],[-280,-1660],[-40,-1740],[120,-1900],[280,-2060],[400,-2260],[480,-2500],[640,-2660],[880,-2740],[1120,-2820],[1280,-2980],[1520,-3020],[1760,-2980],[1880,-2780],[2040,-2620],[2240,-2500],[2480,-2540],[2720,-2540],[2920,-2660]]},
 nepi:{n:'San Lorenzo – Nepi',c:'#f0a030',st:['San Lorenzo','Nepi'],p:[[-1650,-672],[-1750,-672],[-1880,-672],[-1990,-670],[-2140,-605],[-2320,-480],[-2520,-370],[-2680,-220],[-2760,20],[-2840,260],[-2920,500],[-3000,740],[-3160,900],[-3280,1100],[-3360,1340],[-3440,1580],[-3480,1820],[-3500,2050],[-3445,2240],[-3345,2350]],acc:['valle',0,-26,200]},
 aer:{n:"Aeroporto – Castel Sant'Elia",c:'#9a5fd0',st:['Aeroporto',"Castel Sant'Elia"],p:[[244,2663],[409,2603],[564,2547],[800,2462],[1000,2398],[1180,2330],[1310,2230],[1355,2110],[1300,1990],[1190,1905],[1050,1890],[920,1945],[780,2015],[640,2066],[480,2106],[300,2122]],acc:['valle',1,26,240,-1]}};
// ferrovia vera Roma–Civita Castellana–Viterbo, da OpenStreetMap
export const ROMANORD='6461,-12 6488,-158 6465,-536 6411,-750 6353,-878 6246,-959 6108,-1040 5928,-1309 5868,-1472 5749,-1595 5703,-1733 5728,-1909 5703,-2040 5656,-2206 5640,-2426 5628,-2660 5544,-2803 5448,-2939 5355,-3039 5345,-3173 5220,-3243 5101,-3175 4955,-3165 4807,-3137 4662,-3032 4528,-2995 4406,-3166 4469,-3307 4584,-3382 4691,-3508 4731,-3647 4813,-3773 4989,-3906 5104,-3998 5119,-4178 5082,-4305 4937,-4355 4802,-4283 4607,-4224 4264,-4192 3999,-4092 3922,-3980 3962,-3820 3934,-3670 3830,-3566 3692,-3650 3579,-3815 3447,-3845 3407,-3710 3413,-3556 3372,-3422 3416,-3277 3393,-3145 3312,-3031 3181,-2962 3189,-2820 3256,-2703 3154,-2615 3037,-2686 2960,-2812 2902,-2947 2573,-3039 2405,-3096 2232,-3162 2103,-3209 1879,-3283 1690,-3311 1483,-3321 1300,-3331 1002,-3345 504,-3373 340,-3390 -26,-3545 -240,-3637 -384,-3669 -521,-3692 -835,-3807 -1108,-3915 -1243,-3970 -1590,-4111 -1842,-4213 -1975,-4243'.split(' ').map(p=>p.split(',').map(Number));
LINEE.valle.p=[[-5300,2900],[-4500,2660],[-3800,2470],[-3350,2398],[-3080,2398],[-2900,2405],[-2790,2408],[-2705,2436],[-2635,2490],[-2578,2556],[-2500,2622],[-2400,2650],[-2250,2664],[-2100,2672],[-1950,2690],[-1650,2670],[-1350,2540],[-1050,2350],[-780,2185],[-520,2115],[-250,2110],[40,2120],[280,2085],[520,2070],[720,1990],[920,1870],[1110,1720],[1260,1540],[1440,1390],[1610,1250],[1730,1070],[1830,860],[1980,700],[2200,600],[2400,500],[2560,320],[2690,120],[2840,-60],[3000,-220],[3130,-400],[3270,-570],[3420,-780],[3600,-1050],[3740,-1400],[3780,-1720],[3680,-1960],[3460,-1945],[3200,-1885],[2960,-1880],[2760,-1935],[2600,-1965],[2450,-1995],[2352,-2075],[2314,-2200],[2316,-2330],[2340,-2425],[2400,-2487],[2480,-2514]];LINEE.valle.acc=['civ',1,26,200];
export const track={ds:2,x:[],y:[],z:[],tx:[],tz:[],n:0};
function buildTrack(TP,track){ // Catmull-Rom centripeta ricampionata ogni 2 m
 const P=TP.map(p=>p.slice()),pts=[];P.unshift([2*P[0][0]-P[1][0],2*P[0][1]-P[1][1]]);const L=P.length;P.push([2*P[L-1][0]-P[L-2][0],2*P[L-1][1]-P[L-2][1]]);
 for(let i=1;i<P.length-2;i++){const[a,b,c,d]=[P[i-1],P[i],P[i+1],P[i+2]],q=(u,v)=>Math.sqrt(Math.hypot(u[0]-v[0],u[1]-v[1])),t1=q(a,b),t2=t1+q(b,c),t3=t2+q(c,d);
  for(let k=0;k<200;k++){const t=t1+(t2-t1)*k/200,o=[];for(const m of[0,1]){const A1=(t1-t)/t1*a[m]+t/t1*b[m],A2=(t2-t)/(t2-t1)*b[m]+(t-t1)/(t2-t1)*c[m],A3=(t3-t)/(t3-t2)*c[m]+(t-t2)/(t3-t2)*d[m],B1=(t2-t)/t2*A1+t/t2*A2,B2=(t3-t)/(t3-t1)*A2+(t-t1)/(t3-t1)*A3;o.push((t2-t)/(t2-t1)*B1+(t-t1)/(t2-t1)*B2)}pts.push(o)}}
 let acc=0,next=0;const T=track;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);while(next<=acc+l){const f=(next-acc)/l;T.x.push(lerp(a[0],b[0],f));T.z.push(lerp(a[1],b[1],f));next+=T.ds}acc+=l}
 for(let pass=0;pass<30;pass++)for(const k of['x','z']){const o=T[k].slice();for(let i=4;i<o.length-4;i++)T[k][i]=(o[i-4]+2*o[i]+o[i+4])/4}
 T.n=T.x.length;T.len=(T.n-1)*T.ds;for(let i=0;i<T.n;i++){const a=Math.max(0,i-1),b=Math.min(T.n-1,i+1),dx=T.x[b]-T.x[a],dz=T.z[b]-T.z[a],l=Math.hypot(dx,dz);T.tx.push(dx/l);T.tz.push(dz/l)}}
export function at(s,off=0,up=0,o={}){const T=track,f=clamp(s/T.ds,0,T.n-1.001),i=f|0,t=f-i,L=k=>T[k][i]+(T[k][i+1]-T[k][i])*t;const ex=s-clamp(s,0,T.len);o.tx=L('tx');o.tz=L('tz');o.x=L('x')-o.tz*off+o.tx*ex;o.z=L('z')+o.tx*off+o.tz*ex;o.y=L('y')+up;return o}
const vicino=(T,x,z)=>{let b=1e18,k=0;for(let i=0;i<T.n;i+=14){const d=(T.x[i]-x)**2+(T.z[i]-z)**2;if(d<b){b=d;k=i}}for(let i=Math.max(0,k-14),e=Math.min(T.n-1,k+14);i<=e;i++){const d=(T.x[i]-x)**2+(T.z[i]-z)**2;if(d<b){b=d;k=i}}return[b,k]};
// tutte le linee stanno nello stesso mondo; "track" punta a quella in uso
export const TR={},NOMI=Object.keys(LINEE),STATIONS=[],tunnel=[0,0];
{const nuova=()=>({ds:2,x:[],y:[],z:[],tx:[],tz:[],n:0}),s=(t,a,b)=>vicino(t,a,b)[1]*2,off=(t,s,o)=>{const i=clamp(Math.round(s/2),0,t.n-1);return[t.x[i]-t.tz[i]*o,t.z[i]+t.tx[i]*o]};
 // ogni linea entra nella stazione unica del paese correndo di fianco al binario dell'altra
 const fai=(k,ref)=>{const L=LINEE[k],p=L.p.slice();let c=null;if(L.acc){const[,,o,d,v=1]=L.acc;for(let u=-d;u<=165;u+=36.5)p.push(off(ref.t,ref.s+u*v,o));p.push(off(ref.t,ref.s+165*v,o));c=off(ref.t,ref.s,o)}const t=nuova();buildTrack(p,t);return{t,c}};
 const civ=fai('civ').t,valle=fai('valle',{t:civ,s:civ.len-165}),V=valle.t,sn=s(V,-3080,2396),sc=s(V,-330,2110),cse=fai('cse',{t:V,s:sc}),nepi=fai('nepi',{t:V,s:sn}),aer=fai('aer',{t:V,s:sc});
 const mk=(k,t,st)=>{TR[k]={k,t,tun:[0,0],st:st.map(([n,s],i)=>({n,s,k:i}))}},CS="Castel Sant'Elia",CC='Civita Castellana',SL='San Lorenzo';
 mk('valle',V,[['Nepi',sn],[CS,sc],[CC,s(V,...valle.c)]]);mk('cse',cse.t,[[SL,175],[CS,s(cse.t,...cse.c)]]);mk('civ',civ,[[SL,175],[CC,civ.len-165]]);mk('nepi',nepi.t,[[SL,175],['Nepi',s(nepi.t,...nepi.c)]]);mk('aer',aer.t,[['Aeroporto',175],[CS,s(aer.t,...aer.c)]])}
// le quattro stazioni uniche: binari che ci arrivano e lati esterni dove può stare l'ingresso
export const STAZ=[{n:'Nepi',m:[['valle',0],['nepi',1]],l:[['valle',0,1],['nepi',1,-1]]},{n:"Castel Sant'Elia",m:[['valle',1],['cse',1],['aer',1]],l:[['cse',1,-1],['aer',1,-1]]},{n:'Civita Castellana',m:[['civ',1],['valle',2]],l:[['valle',2,1],['civ',1,-1]]},{n:'San Lorenzo',m:[['civ',0],['cse',0],['nepi',0]],l:[['cse',0,1],['nepi',0,1]]},{n:'Aeroporto',m:[['aer',0]],l:[['aer',0,1]]}];
export function usa(k){const L=TR[k];for(const q in L.t)track[q]=L.t[q];tunnel[0]=L.tun[0];tunnel[1]=L.tun[1];STATIONS.length=0;STATIONS.push(...L.st);usa.k=k}
usa('valle');
export function nearestS(x,z){let b=1e18,s=0,l='';for(const k of NOMI){const[d,i]=vicino(TR[k].t,x,z);if(d<b){b=d;s=i*2;l=k}}return{s,d:Math.sqrt(b),k:l}}
export const vicSt=(n,m)=>TR[n.k].st.some(s=>Math.abs(s.s-n.s)<m);
export const H=new Float32Array(NX*NZ),NAT=new Float32Array(NX*NZ),CARVE=new Float32Array(NX*NZ),TD=new Float32Array(NX*NZ).fill(999);
const samp=A=>(x,z)=>{const u=clamp((x-X0)/CELL,0,NX-1.001),v=clamp((z-Z0)/CELL,0,NZ-1.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*NX+i;return(A[k]*(1-f)+A[k+1]*f)*(1-g)+(A[k+NX]*(1-f)+A[k+NX+1]*f)*g};
export const hAt=samp(H),natAt=samp(NAT),carveAt=samp(CARVE),tdAt=samp(TD);
export const inside=(x,z)=>x>X0&&z>Z0&&x<X0+(NX-1)*CELL&&z<Z0+(NZ-1)*CELL;
const TOWN=new Float32Array(NX*NZ),WOOD=new Uint8Array(NX*NZ);
function blur(A,w,h,r,n=2){let s=A,t=new Float32Array(A.length);for(let p=0;p<n;p++){for(let j=0;j<h;j++){let a=0;for(let i=-r;i<=r;i++)a+=s[j*w+clamp(i,0,w-1)];for(let i=0;i<w;i++){t[j*w+i]=a/(2*r+1);a+=s[j*w+Math.min(w-1,i+r+1)]-s[j*w+Math.max(0,i-r)]}}const u=new Float32Array(A.length);for(let i=0;i<w;i++){let a=0;for(let j=-r;j<=r;j++)a+=t[clamp(j,0,h-1)*w+i];for(let j=0;j<h;j++){u[j*w+i]=a/(2*r+1);a+=t[Math.min(h-1,j+r+1)*w+i]-t[Math.max(0,j-r)*w+i]}}s=u}return s}
export function buildTerrain(){
 const T=track;for(let j=0,k=0;j<NZ;j++)for(let i=0;i<NX;i++,k++)H[k]=REAL.h(X0+i*CELL,Z0+j*CELL);
 // profondità rispetto al pianoro circostante
 const q=8,w=Math.ceil(NX/q),h=Math.ceil(NZ/q),lo=new Float32Array(w*h),mx=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)lo[j*w+i]=H[Math.min(NZ-1,j*q)*NX+Math.min(NX-1,i*q)];const R=6;for(let j=0;j<h;j++)for(let i=0;i<w;i++){let m=-1e9;for(let b=-R;b<=R;b++)for(let a=-R;a<=R;a++)if(a*a+b*b<=R*R)m=Math.max(m,lo[clamp(j+b,0,h-1)*w+clamp(i+a,0,w-1)]);mx[j*w+i]=m}const mb=blur(mx,w,h,2);
 // le pareti di tufo: nei tratti ripidi il pendio diventa rupe e gradone (il rilievo a 14 m le smussa)
 const src=H.slice();for(let j=1,k;j<NZ-1;j++)for(let i=1;i<NX-1;i++){k=j*NX+i;const sl=Math.hypot(src[k+1]-src[k-1],src[k+NX]-src[k-NX])/(2*CELL),u=smooth(.15,.28,sl);if(u>0){const x=X0+i*CELL,z=Z0+j*CELL,st=26,o=noise(x*.004,z*.004)*20+(noise(x*.03,z*.03)-.5)*7,v=(src[k]+o)/st,f=Math.floor(v),t=v-f;const s=t<.55?t*.36:t<.72?lerp(.2,.93,(t-.55)/.17):lerp(.93,1,(t-.72)/.28);H[k]=lerp(src[k],(f+s)*st-o,u*.6)}}
 for(let j=0,k=0;j<NZ;j++)for(let i=0;i<NX;i++,k++){const u=Math.min(w-1.01,i/q),v=Math.min(h-1.01,j/q),a=u|0,b=v|0,f=u-a,g=v-b,n=b*w+a;CARVE[k]=Math.max(0,(mb[n]*(1-f)+mb[n+1]*f)*(1-g)+(mb[n+w]*(1-f)+mb[n+w+1]*f)*g-H[k]-7)}
 // forre: orlo netto, pareti ripide, fondo più basso (il rilievo pubblico le arrotonda)
 {const mn=new Float32Array(w*h),R=3;for(let j=0;j<h;j++)for(let i=0;i<w;i++){let m=1e9;for(let b=-R;b<=R;b++)for(let a=-R;a<=R;a++)if(a*a+b*b<=R*R+1)m=Math.min(m,lo[clamp(j+b,0,h-1)*w+clamp(i+a,0,w-1)]);mn[j*w+i]=m}const mm=blur(mn,w,h,2),V=new Float32Array(NX*NZ).fill(999);for(const q of RUPI)for(const p of q.p)eachCell(p[0],p[1],230,(k,d)=>{if(d<V[k])V[k]=d});
  for(let j=0,k=0;j<NZ;j++)for(let i=0;i<NX;i++,k++){const u=Math.min(w-1.01,i/q),v=Math.min(h-1.01,j/q),a=u|0,b=v|0,f=u-a,g=v-b,n=b*w+a,L=(mm[n]*(1-f)+mm[n+1]*f)*(1-g)+(mm[n+w]*(1-f)+mm[n+w+1]*f)*g,P=CARVE[k]>0?CARVE[k]+H[k]+7:0,D=P-L;if(!P||D<20)continue;const T=smooth(.28,.64,(H[k]-L)/D+(noise(i*.35,j*.35)-.5)*.12),t=L-D*.16*(1-T)+D*T;H[k]=lerp(H[k],Math.min(t,P),.85*smooth(20,38,D)*smooth(140,230,V[k]));CARVE[k]=Math.max(0,P-H[k]-7)}}
 for(const b of REAL.b){const x=b.p.reduce((a,p)=>a+p[0],0)/b.p.length,z=b.p.reduce((a,p)=>a+p[1],0)/b.p.length;b.x=x;b.z=z;eachCell(x,z,34,(k,d)=>{TOWN[k]=Math.min(1.2,TOWN[k]+.62*(1-d/35))})}
 {const c=document.createElement('canvas');c.width=NX;c.height=NZ;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#f00';for(const p of REAL.wood){g.beginPath();p.forEach((v,i)=>{const a=(v[0]-X0)/CELL,b=(v[1]-Z0)/CELL;i?g.lineTo(a,b):g.moveTo(a,b)});g.fill()}const d=g.getImageData(0,0,NX,NZ).data;for(let i=0;i<WOOD.length;i++)WOOD[i]=d[i*4]}
 {const h0=REAL.h(-572,1935);eachCell(-480,1925,130,k=>{const x=X0+k%NX*CELL,z=Z0+(k/NX|0)*CELL,b=inBorgo(x,z);if(b==0||x>-590&&x<-548&&z>1905&&z<1992)H[k]=Math.max(H[k],h0-Math.max(0,x+555)*.022);TOWN[k]=Math.max(TOWN[k],b>=0||x>-592&&x<-548&&z>1905&&z<1990?1:0)})}
 for(const q of RUPI)for(let i=1;i<q.p.length;i++){const[a,b]=[q.p[i-1],q.p[i]],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);q.sg??=Math.sign(((q.c[0]-a[0])*dz-(q.c[1]-a[1])*dx))}
 {const best=new Map();for(const q of RUPI){for(let i=1;i<q.p.length;i++){const[a,b]=[q.p[i-1],q.p[i]],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);eachCell((a[0]+b[0])/2,(a[1]+b[1])/2,l/2+150,k=>{const x=X0+k%NX*CELL,z=Z0+(k/NX|0)*CELL,t=((x-a[0])*dx+(z-a[1])*dz)/(l*l),u=clamp(t,0,1),d=Math.hypot(x-a[0]-dx*u,z-a[1]-dz*u);const o=best.get(k);if(o&&o[0]<=d)return;const side=Math.sign((x-a[0])*dz-(z-a[1])*dx)*(q.c[0]!=null?q.sg:1),end=(i==1&&t<0||i==q.p.length-1&&t>1)?smooth(60,0,d):1;best.set(k,[d,side,q.d*end])})}}
  for(const[k,[d,s,D]]of best)if(s<0)H[k]-=D*smooth(0,7,d)*(1-smooth(35,150,d));else H[k]+=1.5*(1-smooth(0,30,d))}
 autostrada();aggiusta();sgombra();accessi();basi();forra();liscia();stradeNelTerreno();liscia(3);stradeNelTerreno();cigli();cercaCampi();
 for(const[x,z,r]of[[-275,1985,27],[2814,-2225,34],[2600,-2330,56],[-2540,2846,44],...AUTO.rots.map(o=>[o.c.x,o.c.z,o.R+7])]){let s=0,n=0;eachCell(x,z,r*.7,k=>{s+=H[k];n++});const h=s/n;eachCell(x,z,r*1.6,(k,d)=>{H[k]=lerp(h,H[k],smooth(r,r*1.6,d))})}
 NAT.set(H);
 // livelletta: segue il terreno, taglia i dossi e scavalca i fossi
 for(const kk of NOMI){usa(kk);const T=track;let y=[];for(let i=0;i<T.n;i++)y.push(REAL.h(T.x[i],T.z[i]));for(let p=0;p<3;p++){const o=new Array(T.n),R=105,pre=[0];for(let i=0;i<T.n;i++)pre.push(pre[i]+y[i]);for(let i=0;i<T.n;i++){const r=Math.min(R,i,T.n-1-i);o[i]=(pre[i+r+1]-pre[i-r])/(2*r+1)}y=o}T.y=TR[kk].t.y=y.map(v=>v+3.2);}
 // in stazione tutti i binari stanno alla stessa quota
 for(const S of STAZ){const P=S.m.map(([k,i])=>({t:TR[k].t,c:TR[k].st[i].s}));const y0=P.reduce((a,p)=>a+p.t.y[Math.min(p.t.n-1,p.c/2|0)],0)/P.length*(S.n=='Aeroporto'?0:1)+(S.n=='Aeroporto'?AERO.y+.6:0);for(const p of P)for(let i=0;i<p.t.n;i++){const d=Math.abs(i*2-p.c);if(d<620)p.t.y[i]=lerp(y0,p.t.y[i],smooth(170,620,d))}S.y=y0}
 {const T=TR.aer.t,P=TR.aer.st.map(s=>s.s),G0=.045*2,n=T.n;for(let g=0;g<2;g++){const up=T.y.slice(),lo=T.y.slice();for(let i=1;i<n;i++){up[i]=Math.min(up[i],up[i-1]+G0);lo[i]=Math.max(lo[i],lo[i-1]-G0)}for(let i=n-2;i>=0;i--){up[i]=Math.min(up[i],up[i+1]+G0);lo[i]=Math.max(lo[i],lo[i+1]-G0)}const y=up.map((u,i)=>P.some(s=>Math.abs(s-i*2)<175)?T.y[i]:P.reduce((v,s)=>{const c=T.y[Math.min(n-1,Math.round(s/2))],e=Math.max(0,Math.abs(s-i*2)-175)*G0/2;return clamp(v,c-e,c+e)},(u+lo[i])/2));for(let i=0;i<n;i++){const R=Math.min(30,i,n-1-i);let s=0;for(let k=-R;k<=R;k++)s+=y[i+k];T.y[i]=P.some(s=>Math.abs(s-i*2)<175)?y[i]:s/(2*R+1)}}}
 incroci();cavalcavia();const SOTTO=new Set();for(const q of INCR)if(q.t=='u')eachCell(q.x,q.z,19,k=>SOTTO.add(k));
 for(const kk of NOMI){usa(kk);const T=track,TL=new Float32Array(NX*NZ).fill(999);
 const TY=new Float32Array(NX*NZ);for(let i=0;i<T.n;i+=2)eachCell(T.x[i],T.z[i],72,(k,d)=>{if(d<TL[k]){TL[k]=d;TY[k]=T.y[i]}});
 let best=0,a=-1;tunnel[0]=tunnel[1]=0;for(let i=0;i<=T.n;i++){const on=i<T.n&&natAt(T.x[i],T.z[i])>T.y[i]+11.5;if(on&&a<0)a=i;if(!on&&a>=0){if(i-a>best&&i-a>25){best=i-a;tunnel[0]=a*2;tunnel[1]=(i-1)*2}a=-1}}
 const mid=at((tunnel[0]+tunnel[1])/2,0,0),half=(tunnel[1]-tunnel[0])/2;
 for(let k=0;k<H.length;k++)if(TL[k]<71){const d=TL[k],ty=TY[k]-.75;let h=H[k];const i=k%NX,j=(k/NX)|0,x=X0+i*CELL,z=Z0+j*CELL,inT=((x-mid.x)*mid.tx+(z-mid.z)*mid.tz);
  if(half>0&&Math.hypot(x-mid.x,z-mid.z)<half+80&&Math.abs(inT)<half){if(d<12)h=ty}
  else{const e=Math.max(0,d-13);if(h>ty)h=Math.min(h,ty+e*1.15);else if(ty-h<7.5&&!SOTTO.has(k))h=Math.max(h,ty-e*.6)}H[k]=h}
  TR[kk].tun=[tunnel[0],tunnel[1]];for(let k=0;k<TL.length;k++)if(TL[k]<TD[k])TD[k]=TL[k]}
 // terrapieno e piazzale: in stazione niente vuoti tra i binari e niente scalini all'ingresso
 for(const S of STAZ){const D=new Map();for(const[k,i]of S.m){usa(k);const c=TR[k].st[i].s;for(let s=c-150;s<=c+150;s+=6){const p=at(s),e=smooth(105,150,Math.abs(s-c))*7;eachCell(p.x,p.z,60,(q,d)=>{d+=e*4;if(d<(D.get(q)??99))D.set(q,d)})}}
  for(const[q,d]of D){const ty=S.y-.75;if(d<17)H[q]=ty;else H[q]=Math.max(H[q],ty-(d-17)*.55)}
  eachCell(S.x,S.z,72,(q,d)=>{if((D.get(q)??99)<13)return;H[q]=lerp(S.y-.6,H[q],smooth(30,70,d))})}
 rampe();autoQuote();
 // l'erba non copre mai la massicciata
 for(const k of NOMI){const L=TR[k],T=L.t;for(let i=0;i<T.n;i+=3){const s=i*2;if(L.tun[1]&&s>L.tun[0]-4&&s<L.tun[1]+4)continue;eachCell(T.x[i],T.z[i],13.5,(q,d)=>{const y=T.y[i]-(d<9?.34:.5);if(H[q]>y)H[q]=y})}}
 usa('valle');
}
// quota esatta della maglia disegnata (stessi triangoli del terreno fitto)
export function suolo(x,z){const u=clamp((x-X0)/CELL,0,NX-1.001),v=clamp((z-Z0)/CELL,0,NZ-1.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*NX+i,a=H[k],b=H[k+1],c=H[k+NX],e=H[k+NX+1];return f+g<1?a+f*(b-a)+g*(c-a):e+(1-f)*(c-e)+(1-g)*(b-e)}
// il tracciato si sposta di lato dove correrebbe sopra una strada o addosso alle case (percorso di costo minimo)
function aggiusta(){const Q=24,RS=new Map(),BS=new Map(),kk=(x,z)=>Math.floor(x/Q)*100003+Math.floor(z/Q),put=(M,x,z,v)=>{const k=kk(x,z);let l=M.get(k);if(!l)M.set(k,l=[]);l.push(v)},vic=(M,x,z,f)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const l=M.get(kk(x+i*Q,z+j*Q));if(l)for(const v of l)f(v,Math.hypot(v[0]-x,v[1]-z))}};
 const linea=(M,p,w,st)=>{for(let i=1;i<p.length;i++){const[a,b]=[p[i-1],p[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.1)continue;const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;for(let s=0;s<l;s+=st)put(M,a[0]+ux*s,a[1]+uz*s,[a[0]+ux*s,a[1]+uz*s,ux,uz,w])}};
 for(const q of REAL.roads)linea(RS,q.p,q.w,6);linea(RS,ROMANORD,10,6);for(const b of REAL.b)linea(BS,[...b.p,b.p[0]],0,7);
 const altri=new Map(),NO=12,PO=5,PS=12;for(const k of['valle','civ','cse','nepi','aer']){const L=TR[k],t=L.t,m=Math.floor((t.n-1)/PS)+1,W=2*NO+1,D=new Float32Array(m*W).fill(1e9),P=new Int8Array(m*W);
  for(let j=0;j<m;j++){const i=j*PS,s=i*2,fisso=j<3||j>m-4||L.st.some(o=>Math.abs(o.s-s)<340),h0=REAL.h(t.x[i],t.z[i]);for(let a=0;a<W;a++){const o=(a-NO)*PO;if(fisso&&o)continue;const x=t.x[i]-t.tz[i]*o,z=t.z[i]+t.tx[i]*o;let c=Math.abs(o)*.07;if(!fisso){c+=Math.abs(REAL.h(x,z)-h0)*.9;let cr=0,cb=0,cl=0;vic(RS,x,z,(v,d)=>{const R=v[4]/2+12;if(d<R&&Math.abs(v[2]*t.tx[i]+v[3]*t.tz[i])>.72)cr=Math.max(cr,1.3-d/R)});vic(BS,x,z,(v,d)=>{if(d<19)cb=Math.max(cb,1.2-d/19)});vic(altri,x,z,(v,d)=>{if(d<24)cl=Math.max(cl,1.2-d/24)});c+=cr*60+cb*60+cl*60}
    let b=1e9,q=0;if(!j)b=0;else for(let e=-1;e<2;e++)if(a+e>=0&&a+e<W){const v=D[(j-1)*W+a+e]+(e?9:0);if(v<b){b=v;q=e}}D[j*W+a]=b+c;P[j*W+a]=q}}
  let a=NO,o=new Array(m);for(let j=m-1;j>=0;j--){o[j]=(a-NO)*PO;a+=P[j*W+a]}for(let v=0;v<3;v++)o=o.map((_,j)=>{let s=0,n=0;for(let e=-2;e<=2;e++)if(j+e>=0&&j+e<m){s+=o[j+e];n++}return s/n});
  const cen=L.st.map(s=>{const i=Math.min(t.n-1,s.s/2|0);return[t.x[i],t.z[i]]}),pt=[];for(let i=0;i<t.n;i++){const f=Math.min(m-1.001,i/PS),j=f|0,v=lerp(o[j],o[Math.min(m-1,j+1)],f-j);pt.push([t.x[i]-t.tz[i]*v,t.z[i]+t.tx[i]*v])}
  const T={ds:2,x:[],y:[],z:[],tx:[],tz:[],n:0};let acc=0,nx=0;for(let i=1;i<pt.length;i++){const A=pt[i-1],B=pt[i],l=Math.hypot(B[0]-A[0],B[1]-A[1]);while(nx<=acc+l){const f=(nx-acc)/l;T.x.push(lerp(A[0],B[0],f));T.z.push(lerp(A[1],B[1],f));nx+=2}acc+=l}
  T.n=T.x.length;T.len=(T.n-1)*2;for(let i=0;i<T.n;i++){const A=Math.max(0,i-1),B=Math.min(T.n-1,i+1),dx=T.x[B]-T.x[A],dz=T.z[B]-T.z[A],l=Math.hypot(dx,dz);T.tx.push(dx/l);T.tz.push(dz/l)}
  L.t=T;L.st.forEach((s,i)=>s.s=vicino(T,...cen[i])[1]*2);for(let i=0;i<T.n;i+=3)put(altri,T.x[i],T.z[i],[T.x[i],T.z[i]])}usa('valle')}
// nessuna strada passa in mezzo ai binari di una stazione
function sgombra(){const Z=STAZ.map(S=>{const[k,i]=S.m[0],T=TR[k].t,q=Math.min(T.n-1,TR[k].st[i].s/2|0),x=T.x[q],z=T.z[q],tx=T.tx[q],tz=T.tz[q];let a=0,b=0;for(const[k2,i2]of S.m){const U=TR[k2].t,j=Math.min(U.n-1,TR[k2].st[i2].s/2|0),v=-(U.x[j]-x)*tz+(U.z[j]-z)*tx;a=Math.min(a,v);b=Math.max(b,v)}return{x,z,tx,tz,a:a-14,b:b+14}}),den=(x,z)=>Z.some(q=>{const dx=x-q.x,dz=z-q.z,u=dx*q.tx+dz*q.tz,v=-dx*q.tz+dz*q.tx;return Math.abs(u)<132&&v>q.a&&v<q.b});
 const N=[];for(const r of REAL.roads){if(!Z.some(q=>r.p.some((p,i)=>i&&Math.hypot((p[0]+r.p[i-1][0])/2-q.x,(p[1]+r.p[i-1][1])/2-q.z)<200+Math.hypot(p[0]-r.p[i-1][0],p[1]-r.p[i-1][1])/2))){N.push(r);continue}let c=[];const fine=()=>{if(c.length>1)N.push({...r,p:c});c=[]};r.p.forEach((p,i)=>{if(i){const a=r.p[i-1],l=Math.hypot(p[0]-a[0],p[1]-a[1]),n=Math.ceil(l/6);for(let j=1;j<n;j++){const q=[a[0]+(p[0]-a[0])*j/n,a[1]+(p[1]-a[1])*j/n];if(den(...q))fine();else c.push(q)}}if(den(...p))fine();else c.push(p)});fine()}REAL.roads.length=0;REAL.roads.push(...N)}
// incroci tra binari e strade: a raso con le sbarre, strada sul ponte, oppure strada sotto il viadotto
export const INCR=[];
function incroci(){for(const k of NOMI){const T=TR[k].t,M=new Map(),c=(x,z)=>Math.floor(x/16)*100003+Math.floor(z/16);for(let i=0;i<T.n;i+=2){const q=c(T.x[i],T.z[i]);let l=M.get(q);if(!l)M.set(q,l=[]);l.push(i)}
  const lat=(x,z)=>{let b=196,j=-1;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const i of M.get(c(x+u*16,z+v*16))||[]){const d=(T.x[i]-x)**2+(T.z[i]-z)**2;if(d<b){b=d;j=i}}return j<0?null:[-(x-T.x[j])*T.tz[j]+(z-T.z[j])*T.tx[j],j]};
  for(const r of REAL.roads){if(r.br)continue;for(let i=1;i<r.p.length;i++){const[a,b]=[r.p[i-1],r.p[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.2)continue;const n=Math.ceil(l/4);let pr=null;for(let j=0;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n,e=lat(x,z);if(e&&pr&&e[0]*pr[0]<=0&&Math.abs(e[0]-pr[0])<9){const f=Math.abs(pr[0])/(Math.abs(pr[0])+Math.abs(e[0])||1),X=lerp(pr[2],x,f),Z=lerp(pr[3],z,f),s=e[1]*2,ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,ty=T.y[e[1]],dy=hAt(X,Z)-ty,t=dy>5.6?'o':dy<-6.3?'u':'l',g=INCR.find(q=>q.k==k&&Math.hypot(q.x-X,q.z-Z)<13);if(g){if(r.w>g.w)Object.assign(g,{w:r.w,ux,uz})}else if(inside(X,Z)&&!TR[k].st.some(o=>Math.abs(o.s-s)<128))INCR.push({k,s,x:X,z:Z,ux,uz,w:r.w,ty,t,sn:Math.abs(ux*T.tz[e[1]]-uz*T.tx[e[1]])})}pr=e&&[...e,x,z]}}}}}
// dove c'è spazio per le rampe il passaggio a livello diventa un cavalcavia
export const HC=7.5,PC=.082,Lc=15;
function cavalcavia(){for(const q of INCR){if(q.t!='l'||q.sn<.5||q.w<4.5)continue;let ok=!STAZ.some(S=>Math.hypot(S.x-q.x,S.z-q.z)<190);const R=[];if(ok)for(const r of REAL.roads){let v=0;for(let i=1;i<r.p.length;i++){const[a,b]=[r.p[i-1],r.p[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=Math.ceil(l/8);for(let j=0;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n,d=Math.hypot(x-q.x,z-q.z);if(d<108)R.push([x,z,d,Math.abs(((x-q.x)*q.ux+(z-q.z)*q.uz)/(d||1))])}}}
  // le altre strade nel raggio della rampa la impediscono, i prolungamenti della stessa strada no
  if(ok&&R.some(p=>p[2]>12&&p[2]<78&&p[3]<.86))ok=0;if(ok&&R.some(p=>p[2]>20&&p[2]<92&&REAL.b.some(b=>Math.abs(b.x-p[0])<13&&Math.abs(b.z-p[1])<13)))ok=0;if(ok)for(const k of NOMI)if(k!==q.k&&vicino(TR[k].t,q.x,q.z)[0]<112)ok=0;if(ok&&ROMANORD.some(p=>Math.hypot(p[0]-q.x,p[1]-q.z)<115))ok=0;if(ok&&INCR.some(o=>o!==q&&Math.hypot(o.x-q.x,o.z-q.z)<125))ok=0;if(ok)q.t='c'}}
// ai passaggi a livello la strada sale o scende dolcemente fino alla quota dei binari
function rampe(){const L=INCR.filter(q=>q.t=='l'||q.t=='c'),SW=new Float32Array(NX*NZ),SY=new Float32Array(NX*NZ),D=new Float32Array(NX*NZ).fill(99);for(const r of REAL.roads){if(r.br)continue;for(let i=1;i<r.p.length;i++){const[a,b]=[r.p[i-1],r.p[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/5));for(let j=0;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;let q=null,bd=74,c0=null,cd=112;for(const c of L){const d=Math.hypot(c.x-x,c.z-z);if(c.t=='c'){if(d<cd){cd=d;c0=c}}else if(d<bd){bd=d;q=c}}if(c0&&!q){bd=cd;q=c0}if(!q||!inside(x,z))continue;if(q.t=='c'&&bd<Lc-1)continue;const nt=natAt(x,z),y=q.t=='c'?Math.max(nt,q.ty+HC-.1-(bd-Lc)*PC):lerp(q.ty-.32,NAT[0]!==undefined?natAt(x,z):hAt(x,z),smooth(8,72,bd));eachCell(x,z,r.w/2+11,(k,d)=>{const e=Math.max(0,d-r.w/2),w=1/(1+e*e);SW[k]+=w;SY[k]+=w*y;if(e<D[k])D[k]=e})}}}
 for(let k=0;k<H.length;k++)if(SW[k])H[k]=lerp(SY[k]/SW[k],H[k],smooth(5,11,D[k]))}
// ingresso e strada d'accesso di ogni stazione: dal piazzale alla strada vera più comoda
function accessi(){for(const S of STAZ){let best=null;for(const[k,i,sd]of S.l){usa(k);const s=TR[k].st[i].s+4,e=at(s,sd*33),c=at(s),ed=at(s,sd*19);let co0=0;for(const b of REAL.b){const d=Math.hypot(b.x-ed.x,b.z-ed.z);if(d<34)co0+=18}
   const V=[];for(const q of REAL.roads){if(q.br||q.acc)continue;for(const v of q.p){const l=Math.hypot(v[0]-e.x,v[1]-e.z);if(l<900&&inside(v[0],v[1]))V.push([l+(q.w<4?60:0)+Math.max(0,Math.abs(hAt(v[0],v[1])-hAt(e.x,e.z))-l*.1)*9,v,l])}}
   V.sort((a,b)=>a[0]-b[0]);for(const[co,v,l]of V.slice(0,40)){let ok=1,pen=0;for(let u=12;u<l&&ok;u+=9){const x=e.x+(v[0]-e.x)*u/l,z=e.z+(v[1]-e.z)*u/l;if(nearestS(x,z).d<17)ok=0;else for(const b of REAL.b)if(Math.abs(b.x-x)<9&&Math.abs(b.z-z)<9)pen+=14}if(ok&&(!best||co0+co+pen<best.co))best={co:co0+co+pen,k,i,sd,e:{x:e.x,z:e.z},c:{x:c.x,z:c.z},v}}
   if(!best)S.ris??={k,i,sd,e:{x:e.x,z:e.z},c:{x:c.x,z:c.z}}}
  best??=S.ris;Object.assign(S,{k:best.k,i:best.i,sd:best.sd,x:best.e.x,z:best.e.z,a:Math.atan2(-(best.c.z-best.e.z),best.c.x-best.e.x)});S.acc=[[best.e.x,best.e.z]];if(best.v){S.acc.push(best.v);REAL.roads.push({w:S.n=='Aeroporto'?9:5,p:S.acc.map(p=>p.slice()),br:false,acc:1})}}usa('valle')}
export const inAccesso=(x,z,m)=>inAuto(x,z,m)||STAZ.some(S=>{if(Math.hypot(x-S.x,z-S.z)<22+m)return true;for(let i=1;i<S.acc.length;i++){const[a,b]=[S.acc[i-1],S.acc[i]],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);if(Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<m+3)return true}return false});
// ogni strada vera riceve una livelletta dolce: niente gradoni sotto le ruote
function stradeNelTerreno(){const SW=new Float32Array(NX*NZ),SY=new Float32Array(NX*NZ),D=new Float32Array(NX*NZ).fill(99);
 for(const q of[...REAL.roads,{w:6,p:ROMANORD,lu:1}]){if(q.br)continue;const P=[];for(let i=1;i<q.p.length;i++){const[a,b]=[q.p[i-1],q.p[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/5));for(let j=0;j<n;j++)P.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n])}P.push(q.p[q.p.length-1]);if(!P.some(p=>inside(p[0],p[1])))continue;
  let y=P.map(p=>hAt(p[0],p[1]));for(let t=0;t<2;t++)y=y.map((_,i)=>{const r=Math.min(q.lu?26:6,i,y.length-1-i);let s=0;for(let k=-r;k<=r;k++)s+=y[i+k];return s/(2*r+1)});
  P.forEach((p,i)=>{if(!inside(p[0],p[1]))return;eachCell(p[0],p[1],q.w/2+12,(k,d)=>{const e=Math.max(0,d-q.w/2),w=1/(1+e*e);SW[k]+=w;SY[k]+=w*y[i];if(e<D[k])D[k]=e})})}
 for(let k=0;k<H.length;k++)if(SW[k])H[k]=lerp(SY[k]/SW[k],H[k],smooth(6,12,D[k]))}
// aeroporto ed eliporto: il campo libero più piano, lontano da case, strade, fossi e binari
export const AERO={x:460,z:2744,a:8*Math.PI/9,y:0,L:1050,W:150,ok:0},ELIP={x:0,z:0,y:0,ok:0};
export const inAero=(x,z,m=0)=>{if(inBase(x,z,m))return true;const c=Math.cos(AERO.a),s=Math.sin(AERO.a),u=(x-AERO.x)*c+(z-AERO.z)*s,v=-(x-AERO.x)*s+(z-AERO.z)*c;return AERO.ok&&Math.abs(u)<AERO.L/2+m&&Math.abs(v)<AERO.W/2+m||ELIP.ok&&Math.hypot(x-ELIP.x,z-ELIP.z)<30+m};
// Ponte Clementino: il rilievo pubblico spiana la gola del Rio Maggiore; qui tornano i cigli in quota e il fondo vero
export const PONTE={ok:0};
function forra(){let q=null;for(const r of REAL.roads){if(!r.br)continue;const a=r.p[0],c=r.p[r.p.length-1],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l>45&&Math.hypot((a[0]+c[0])/2-2965,(a[1]+c[1])/2+2550)<150&&(!q||l>q.l))q={a,c,l}}if(!q)return;const{a,c,l}=q,ux=(c[0]-a[0])/l,uz=(c[1]-a[1])/l,F=110,h0=hAt(a[0]-ux*F,a[1]-uz*F),h1=hAt(c[0]+ux*F,c[1]+uz*F),yd=Math.max(h0,h1,hAt(...a)+20),src=H.slice();Object.assign(PONTE,{ok:1,a,c,l,y:yd});
 eachCell((a[0]+c[0])/2,(a[1]+c[1])/2,l/2+F+60,k=>{const X=X0+k%NX*CELL-a[0],Z=Z0+(k/NX|0)*CELL-a[1],s=X*ux+Z*uz,v=Math.abs(-X*uz+Z*ux);if(s<-F||s>l+F)return;if(s>4&&s<l-4){const t=yd-33*Math.min(smooth(2,17,s),smooth(l-2,l-17,s));H[k]=lerp(Math.min(src[k],t),src[k],smooth(70,170,v))}else{const o=s<l/2?-s:s-l,T=lerp(yd,s<l/2?h0:h1,smooth(20,F,o));H[k]=lerp(Math.max(src[k],T),src[k],smooth(o>0?26:14,s<l/2?90:62,v))}})}
// le due spalle del ponte finiscono alla stessa quota, con la strada che ci arriva in piano
function cigli(){if(!PONTE.ok)return;const{a,c,l,y}=PONTE,ux=(c[0]-a[0])/l,uz=(c[1]-a[1])/l;for(const[p,sg]of[[a,-1],[c,1]])eachCell(p[0]+ux*sg*16,p[1]+uz*sg*16,46,k=>{const X=X0+k%NX*CELL-p[0],Z=Z0+(k/NX|0)*CELL-p[1],o=(X*ux+Z*uz)*sg,v=Math.abs(-X*uz+Z*ux);if(o<-9||o>46||v>22)return;H[k]=lerp(y,H[k],Math.max(smooth(18,46,o),smooth(9,22,v)))})}
// nei centri antichi il suolo tra le case è lastricato e regolare: si tolgono le gobbe, non le rupi
export const ANTICHI=[[-2230,2820,480,170],[-430,1890,330,125],[2900,-2350,360,190]];
function liscia(n=9){for(const[x,z,rx,rz]of ANTICHI){const K=[];eachCell(x,z,Math.max(rx,rz)*1.1,k=>{const X=X0+k%NX*CELL,Z=Z0+(k/NX|0)*CELL,e=((X-x)/rx)**2+((Z-z)/rz)**2;if(e<1.15&&TOWN[k]>.35)K.push(k)});for(let t=0;t<n;t++){const v=K.map(k=>{const a=H[k-1],b=H[k+1],c=H[k-NX],d=H[k+NX],m=(a+b+c+d)/4,sl=Math.max(Math.abs(a-b),Math.abs(c-d))/(2*CELL);return lerp(H[k],m,.7*(1-smooth(.22,.5,sl)))});K.forEach((k,i)=>H[k]=v[i])}}}
export const paese=(x,z)=>TOWN[clamp(Math.round((z-Z0)/CELL),0,NZ-1)*NX+clamp(Math.round((x-X0)/CELL),0,NX-1)];
// base militare di San Lorenzo ed elibasi dei tre comuni: il posto più piano, lontano da case, strade e binari
export const BASI=[];
export const inBase=(x,z,m=0)=>BASI.some(b=>{const c=Math.cos(b.a),s=Math.sin(b.a),dx=x-b.x,dz=z-b.z;return Math.abs(dx*c+dz*s)<b.L/2+m&&Math.abs(-dx*s+dz*c)<b.W/2+m});
function basi(){const O=new Uint8Array(NX*NZ),seg=(p,r)=>{for(let i=1;i<p.length;i++){const[a,b]=[p[i-1],p[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/8));for(let j=0;j<=n;j++)eachCell(a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n,r,k=>O[k]=1)}},at2=(x,z)=>{const i=Math.round((x-X0)/CELL),j=Math.round((z-Z0)/CELL);return i<2||j<2||i>NX-3||j>NZ-3?-1:j*NX+i};
 for(const b of REAL.b)eachCell(b.x,b.z,18,k=>O[k]=1);for(const q of REAL.roads)seg(q.p,11);seg(ROMANORD,30);seg(AUTO.p,42);for(const w of REAL.water)seg(w.p,22);for(const l of NOMI){const t=TR[l].t;for(let i=0;i<t.n;i+=4)eachCell(t.x[i],t.z[i],28,k=>O[k]=1)}for(const S of STAZ)eachCell(S.x,S.z,60,k=>O[k]=1);
 for(const[n,t,cx,cz,r0,r1,L0,W0,fz]of[['Base militare di San Lorenzo','mil',-1800,-560,150,1500,250,170,1],['Base elicotteri di Nepi','eli',-2230,2820,350,1700,66,56,0],["Base elicotteri di Castel Sant'Elia",'eli',-480,1840,260,1500,66,56,1],['Base elicotteri di Civita Castellana','eli',2900,-2350,420,1900,66,56,2]]){let best=null;for(const f of t=='mil'?[1,.8,.62]:[1,.8]){const L=L0*f,W=W0*f;for(let x=cx-r1;x<=cx+r1;x+=28)for(let z=cz-r1;z<=cz+r1;z+=28){const D=Math.hypot(x-cx,z-cz);if(D<r0||D>r1)continue;const k0=at2(x,z);if(k0<0||O[k0])continue;for(let q=0;q<6;q++){const a=q*Math.PI/6,c=Math.cos(a),s=Math.sin(a);let lo=1e9,hi=-1e9,ok=1;for(let i=0;i<=8&&ok;i++)for(let j=0;j<=6;j++){const u=(i/8-.5)*(L+16),v=(j/6-.5)*(W+16),k=at2(x+u*c-v*s,z+u*s+v*c);if(k<0||O[k]){ok=0;break}lo=Math.min(lo,H[k]);hi=Math.max(hi,H[k])}if(!ok)continue;const sc=(hi-lo)*(t=='mil'?26:22)+D*.5;if(!best||sc<best.sc)best={sc,x,z,a,L,W}}}if(best)break}
  if(!best)continue;const B={n,t,fz,x:best.x,z:best.z,a:best.a,L:best.L,W:best.W};BASI.push(B);const c=Math.cos(B.a),s=Math.sin(B.a),V=[];eachCell(B.x,B.z,Math.hypot(B.L,B.W)/2+60,k=>{const X=X0+k%NX*CELL-B.x,Z=Z0+(k/NX|0)*CELL-B.z,u=X*c+Z*s,v=-X*s+Z*c;V.push([k,Math.hypot(Math.max(0,Math.abs(u)-B.L/2-6),Math.max(0,Math.abs(v)-B.W/2-6))])});let S=0,m=0;for(const[k,d]of V)if(!d){S+=H[k];m++}B.y=S/m;for(const[k,d]of V){H[k]=lerp(B.y,H[k],smooth(0,46,d));if(d<14)O[k]=1}
  // strada di accesso dal cancello alla strada più vicina: il cancello sta sul lato lungo che guarda la strada
  let co=null;for(const q of REAL.roads){if(q.br)continue;for(const v of q.p){for(const sg of[-1,1]){const gx=B.x-s*sg*(B.W/2+3),gz=B.z+c*sg*(B.W/2+3),l=Math.hypot(v[0]-gx,v[1]-gz),fr=((v[0]-gx)*-s*sg+(v[1]-gz)*c*sg)/(l||1);if(l>1400||l<4||fr<.12||!inside(v[0],v[1]))continue;const w=l+(1-fr)*60;if(co&&w>=co.w)continue;let ok=1;for(let u=10;u<l-6&&ok;u+=10){const x=gx+(v[0]-gx)*u/l,z=gz+(v[1]-gz)*u/l;if(nearestS(x,z).d<14||REAL.b.some(b=>Math.abs(b.x-x)<11&&Math.abs(b.z-z)<11))ok=0}if(ok)co={w,sg,g:[gx,gz],v}}}}
  B.sg=co?co.sg:1;if(co){const q=[B.x-s*co.sg*(B.W/2-8),B.z+c*co.sg*(B.W/2-8)];REAL.roads.push({w:t=='mil'?6:4.5,p:[q,co.g,co.v],br:false,acc:1})}}}
function cercaCampi(){const O=new Uint8Array(NX*NZ),seg=(p,r)=>{for(let i=1;i<p.length;i++){const[a,b]=[p[i-1],p[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/8));for(let j=0;j<=n;j++)eachCell(a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n,r,k=>O[k]=1)}};
 for(const b of REAL.b)eachCell(b.x??b.p[0][0],b.z??b.p[0][1],26,k=>O[k]=1);for(const q of REAL.roads)seg(q.p,16);seg(ROMANORD,40);seg(AUTO.p,42);for(const w of REAL.water)seg(w.p,40);for(const l of NOMI){const t=TR[l].t;for(let i=0;i<t.n;i+=4)eachCell(t.x[i],t.z[i],75,k=>O[k]=1)}
 for(const b of BASI)eachCell(b.x,b.z,Math.hypot(b.L,b.W)/2+30,k=>O[k]=1);const at2=(x,z)=>{const i=Math.round((x-X0)/CELL),j=Math.round((z-Z0)/CELL);return i<2||j<2||i>NX-3||j>NZ-3?-1:j*NX+i};
 let B=1e9;AERO.ok=1;
 if(AERO.ok){const c=Math.cos(AERO.a),s=Math.sin(AERO.a),V=[];eachCell(AERO.x,AERO.z,640,k=>{const X=X0+k%NX*CELL-AERO.x,Z=Z0+(k/NX|0)*CELL-AERO.z,u=X*c+Z*s,v=-X*s+Z*c,d=Math.hypot(Math.max(0,Math.abs(u)-AERO.L/2-12),Math.max(0,Math.abs(v)-AERO.W/2-6));V.push([k,d])});let t=0,n=0;for(const[k,d]of V)if(d==0){t+=H[k];n++}AERO.y=t/n;for(const[k,d]of V)if(d<80)H[k]=lerp(AERO.y,H[k],smooth(0,80,d))}
 B=1e9;for(let x=-1500;x<700;x+=30)for(let z=900;z<2300;z+=30){let lo=1e9,hi=-1e9,bad=0;for(let u=-28;u<=28;u+=14)for(let v=-28;v<=28;v+=14){const k=at2(x+u,z+v);bad+=O[k]+(WOOD[k]>100?1:0);lo=Math.min(lo,H[k]);hi=Math.max(hi,H[k])}if(bad)continue;const sc=(hi-lo)*30+Math.hypot(x+480,z-1840)/6;if(sc<B){B=sc;Object.assign(ELIP,{x,z,ok:1})}}
 if(ELIP.ok){ELIP.y=hAt(ELIP.x,ELIP.z);eachCell(ELIP.x,ELIP.z,46,(k,d)=>H[k]=lerp(ELIP.y,H[k],smooth(24,46,d)))}}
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

// ================= autostrada dei tre comuni: Nepi – Castel Sant'Elia/Aeroporto – Civita Castellana =================
// tracciato proprio, sempre a quota diversa da strade e binari; "aerP" sono le coordinate dell'aeroporto (u lungo la pista, v verso il paese)
export const aerP=(u,v)=>[AERO.x+u*Math.cos(AERO.a)-v*Math.sin(AERO.a),AERO.z+u*Math.sin(AERO.a)+v*Math.cos(AERO.a)];
export const AUTO={ok:0,hw:11.3,U:225,rots:[],p:[[-2955,3862],[-2800,3872],[-2560,3832],[-2250,3680],[-1900,3480],[-1500,3270],[-1100,3060],[-700,2845],[-350,2705],[-196,2695],aerP(500,270),aerP(330,270),aerP(160,270),aerP(0,270),aerP(-160,270),aerP(-330,270),[980,2262],[1150,2150],[1400,1920],[1700,1630],[2000,1330],[2210,1080],[2310,850],[2325,620],[2290,400],[2272,180],[2290,-40],[2340,-260],[2420,-480],[2520,-740],[2592,-930],[2628,-1035]],R:[],ponte:null};
const HA=new Map(),ck=(x,z)=>Math.floor(x/40)*4096+Math.floor(z/40);
const inAuto=(x,z,m=0)=>{const R=17+m;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const p of HA.get(ck(x+i*40,z+j*40))||[])if((p[0]-x)**2+(p[1]-z)**2<R*R)return true;return false};
export const distAuto=(x,z)=>{let b=1e18;if(AUTO.M)for(let i=0;i<AUTO.M.n;i+=20)b=Math.min(b,(AUTO.M.x[i]-x)**2+(AUTO.M.z[i]-z)**2);return Math.sqrt(b)};
export const suM=(T,s,o=0)=>{const f=clamp(s/2,0,T.n-1.001),i=f|0,t=f-i,x=lerp(T.x[i],T.x[i+1],t),z=lerp(T.z[i],T.z[i+1],t),tx=lerp(T.tx[i],T.tx[i+1],t),tz=lerp(T.tz[i],T.tz[i+1],t);return{x:x-tz*o,z:z+tx*o,y:T.y?.length?lerp(T.y[i],T.y[i+1],t):0,tx,tz}};
function autostrada(){const nuova=()=>({ds:2,x:[],y:[],z:[],tx:[],tz:[],n:0}),M=AUTO.M=nuova();buildTrack(AUTO.p,M);const RR=REAL.roads;
 // le strade vere arrivano come spezzate: ogni spigolo diventa una curva, più ampia sulle provinciali
 {const C=new Map(),kk=p=>Math.round(p[0]*2)+','+Math.round(p[1]*2);for(const r of RR)r.p.forEach((p,i)=>C.set(kk(p),(C.get(kk(p))||0)+(i&&i<r.p.length-1?1:2)));
  for(const r of RR){if(r.br||r.p.length<3)continue;const m=r.w>=6?26:r.w>=5?9:5,Q=[r.p[0]];for(let i=1;i<r.p.length-1;i++){const a=r.p[i-1],b=r.p[i],c=r.p[i+1],l1=Math.hypot(a[0]-b[0],a[1]-b[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]);if(C.get(kk(b))>1||l1<1||l2<1){Q.push(b);continue}const co=((b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]))/l1/l2;if(co>.995){Q.push(b);continue}const t=Math.min(m,l1*.48,l2*.48),A=[b[0]+(a[0]-b[0])*t/l1,b[1]+(a[1]-b[1])*t/l1],D=[b[0]+(c[0]-b[0])*t/l2,b[1]+(c[1]-b[1])*t/l2],n=t>12?6:t>5?4:3;for(let k=0;k<=n;k++){const u=k/n,v=1-u;Q.push([v*v*A[0]+2*u*v*b[0]+u*u*D[0],v*v*A[1]+2*u*v*b[1]+u*u*D[1]])}}Q.push(r.p[r.p.length-1]);r.p=Q}}
 // rotatoria su una strada esistente: i rami si fermano sull'anello
 const rotonda=(x,z,R=22)=>{const B=[],N=[];for(const r of RR){if(r.br||!r.p.some((p,i)=>i&&Math.hypot((p[0]+r.p[i-1][0])/2-x,(p[1]+r.p[i-1][1])/2-z)<R+Math.hypot(p[0]-r.p[i-1][0],p[1]-r.p[i-1][1])/2)){N.push(r);continue}const D=[r.p[0]];for(let i=1;i<r.p.length;i++){const[a,b]=[r.p[i-1],r.p[i]],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/3));for(let k=1;k<=n;k++)D.push(k==n?b:[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}const f=p=>Math.hypot(p[0]-x,p[1]-z)>R,su=(a,b)=>{let u=0,v=1;for(let k=0;k<14;k++){const m=(u+v)/2;f([a[0]+(b[0]-a[0])*m,a[1]+(b[1]-a[1])*m])==f(a)?u=m:v=m}const q=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];B.push(q);return q};let c=f(D[0])?[D[0]]:[];for(let i=1;i<D.length;i++){const u=f(D[i-1]),v=f(D[i]);if(u&&!v){c.push(su(D[i-1],D[i]));N.push({...r,p:c});c=[]}else if(!u&&v)c=[su(D[i-1],D[i]),D[i]];else if(v)c.push(D[i])}if(c.length>1)N.push({...r,p:c})}RR.length=0;for(const r of N)RR.push(r);
  const P=[];for(let k=0;k<24;k++){const q=[x+Math.cos(k*Math.PI/12)*R,z+Math.sin(k*Math.PI/12)*R];if(!B.some(b=>Math.hypot(b[0]-q[0],b[1]-q[1])<3))P.push(q)}P.push(...B);P.sort((a,b)=>Math.atan2(a[1]-z,a[0]-x)-Math.atan2(b[1]-z,b[0]-x));P.push(P[0].slice());RR.push({w:8,p:P,br:false,aut:1,rot:1});const o={c:{x,z},P,R};AUTO.rots.push(o);return o},
 // punto in cui, tirando dritto, si incontra la strada
 dritto=(x,z,tx,tz,L=420)=>{let b=null;for(const r of RR){if(r.br||r.w<6||r.aut)continue;for(let i=1;i<r.p.length;i++){const[a,c]=[r.p[i-1],r.p[i]],dx=c[0]-a[0],dz=c[1]-a[1],D=tx*dz-tz*dx;if(Math.abs(D)<1e-6)continue;const s=((a[0]-x)*dz-(a[1]-z)*dx)/D,u=((a[0]-x)*tz-(a[1]-z)*tx)/D;if(s>45&&s<L&&u>=0&&u<=1&&(!b||s<b.s))b={s,q:[x+tx*s,z+tz*s]}}}return b?.q},
 // raccordo a curva ampia fra due direzioni
 curva=(...P)=>{const T=nuova();buildTrack(P,T);const p=[];for(let i=0;i<T.n;i+=4)p.push([T.x[i],T.z[i]]);p[0]=P[0];p.push(P[P.length-1]);return p};
 // innesto su una strada vera: un vertice nuovo nel punto più vicino
 const innesta=(x,z,w)=>{let b=null,bd=1e9;for(const r of RR){if(r.br||r.w<w)continue;for(let i=1;i<r.p.length;i++){const[a,c]=[r.p[i-1],r.p[i]],dx=c[0]-a[0],dz=c[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1),px=a[0]+dx*t,pz=a[1]+dz*t,d=Math.hypot(px-x,pz-z);if(d<bd){bd=d;b={r,i,t,q:[px,pz]}}}}if(!b)return null;const{r,i,t,q}=b;if(t<.02||t>.98)return r.p[t<.5?i-1:i].slice();r.p.splice(i,0,q);return q.slice()};
 const nv=(R,x,z)=>R.P.slice(0,-1).reduce((a,p)=>Math.hypot(p[0]-x,p[1]-z)<Math.hypot(a[0]-x,a[1]-z)?p:a);
 AUTO.capi=[0,1].map(e=>{const k=e?M.n-1:0,v=e?1:-1,a=[M.x[k],M.z[k]],q=dritto(...a,M.tx[k]*v,M.tz[k]*v)||innesta(...a,6);if(q&&Math.hypot(q[0]-a[0],q[1]-a[1])<700){const R=rotonda(...q,24);RR.push({w:13,p:[a,nv(R,...a)],br:false,acc:1,aut:1});return q}});
 // svincolo a rombo: due rotatorie unite da una strada che passa sotto
 const c0=aerP(AUTO.U,270),sc=AUTO.sc=vicino(M,...c0)[1]*2,rot=s=>{const c=suM(M,sc,s*62),t0=Math.atan2(c.tz,c.tx),P=[];for(let k=0;k<=16;k++){const a=t0+(k%16)*Math.PI/8;P.push([c.x+Math.cos(a)*22,c.z+Math.sin(a)*22])}RR.push({w:8,p:P,br:false,aut:1,rot:1});const o={c,P,R:22};AUTO.rots.push(o);return o},S=rot(1),N=rot(-1);
 AUTO.rot=[N,S];
 RR.push({w:10,p:[nv(N,S.c.x,S.c.z),nv(S,N.c.x,N.c.z)],br:false,aut:1,sotto:1});
 // a sud: aeroporto, stazione e piazzale degli aerei
 {const U=AUTO.U,arco=(u,v,R,a0,a1,n=12)=>Array.from({length:n+1},(_,k)=>{const a=a0+(a1-a0)*k/n;return aerP(u+Math.cos(a)*R,v+Math.sin(a)*R)}),q=nv(S,...aerP(U,100));RR.push({w:10,p:[q,...arco(U-82,179,82,0,-Math.PI/2),aerP(-2,97),aerP(-108,97),...arco(-108,65,32,-Math.PI/2+Math.PI,Math.PI,8).slice(1).map(p=>p),aerP(-140,42)],br:false,aut:1})}
 // a nord: il ponte sulla forra fino a Castel Sant'Elia
 {const b=[384,1868],l=Math.hypot(b[0]-N.c.x,b[1]-N.c.z),ux=(b[0]-N.c.x)/l,uz=(b[1]-N.c.z)/l,a=[N.c.x+ux*98,N.c.z+uz*98],q=dritto(...b,ux,uz)||innesta(...b,6);RR.push({w:10,p:[nv(N,...a),a],br:false,aut:1});RR.push({w:10,p:[a,b],br:true,aut:1,forra:1});if(q){const R=rotonda(...q,22);AUTO.rotC=R;RR.push({w:10,p:[b,nv(R,...b)],br:false,aut:1})}AUTO.ponte={a,b}}
 // le quattro rampe: da/verso il bordo della carreggiata
 for(const[lato,v]of[[1,-1],[1,1],[-1,1],[-1,-1]]){const R0=lato>0?S:N,P=[[330,13.7],[290,13.7],[245,13.8],[200,16],[150,25],[105,39],[65,53],[38,60]].map(([d,o])=>{const p=suM(M,sc+v*d,lato*o);return[p.x,p.z]}),e=nv(R0,...P[P.length-1]);P.push(e);const T=nuova();buildTrack(P,T);T.x[T.n-1]=e[0];T.z[T.n-1]=e[1];AUTO.R.push({T,lato,v,sM:sc+v*330,e,hw:3.1})}
 for(const T of[M,...AUTO.R.map(r=>r.T)])for(let i=0;i<T.n;i+=6){const k=ck(T.x[i],T.z[i]);let l=HA.get(k);if(!l)HA.set(k,l=[]);l.push([T.x[i],T.z[i]])}AUTO.ok=1}
// livelletta: colma le forre con i viadotti, scavalca strade e binari, pendenza massima 5%
function autoQuote(){const M=AUTO.M,n=M.n,hw=AUTO.hw,h=[],PR=new Uint8Array(NX*NZ);for(let i=0;i<n;i++)h.push(hAt(M.x[i],M.z[i]));
 const fin=(A,R,f)=>{const o=new Array(n);for(let i=0;i<n;i++){let v=A[i];for(let k=Math.max(0,i-R);k<=Math.min(n-1,i+R);k+=3)v=f(v,A[k]);o[i]=v}return o},med=(A,R)=>{const p=[0];for(const v of A)p.push(p[p.length-1]+v);return A.map((_,i)=>{const r=Math.min(R,i,n-1-i);return(p[i+r+1]-p[i-r])/(2*r+1)})};
 const ch=fin(fin(h,150,Math.max),150,Math.min);let y=med(med(h.map((v,i)=>lerp(v,ch[i],smooth(5,13,ch[i]-v))),45),45).map(v=>v+.5);
 const X=[],add=(i,q,dk)=>X.push([i,q,dk]);
 {const MP=new Map(),K=(x,z)=>Math.floor(x/32)*4096+Math.floor(z/32);for(let i=0;i<n;i+=2){const k=K(M.x[i],M.z[i]);let l=MP.get(k);if(!l)MP.set(k,l=[]);l.push(i)}const vic=(x,z)=>{let b=1e9,j=-1;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const i of MP.get(K(x+u*32,z+v*32))||[]){const d=Math.hypot(M.x[i]-x,M.z[i]-z);if(d<b){b=d;j=i}}return[b,j]};
  for(const r of REAL.roads){if(r.aut&&!r.sotto||r.br)continue;for(let i=1;i<r.p.length;i++){const[a,b]=[r.p[i-1],r.p[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.ceil(l/4));for(let k=0;k<=m;k++){const x=lerp(a[0],b[0],k/m),z=lerp(a[1],b[1],k/m),[d,j]=vic(x,z);if(j<0)continue;if(d<hw+r.w/2+2&&j>45&&j<n-46)add(j,hAt(x,z)+6.9,1);if(d<60)eachCell(x,z,r.w/2+7,q=>PR[q]=1)}}}
  for(const k of NOMI){const T=TR[k].t,tu=TR[k].tun;for(let i=0;i<T.n;i+=2){const[d,j]=vic(T.x[i],T.z[i]);if(j<0||d>hw+8)continue;const gal=tu[1]&&i*2>tu[0]&&i*2<tu[1];add(j,T.y[i]+(gal?11.6:9.2),gal?0:1);if(!gal)eachCell(T.x[i],T.z[i],15,q=>PR[q]=1)}}}
 const sale=(y,g)=>{const o=y.slice();for(let i=1;i<n;i++)o[i]=Math.max(o[i],o[i-1]-g);for(let i=n-2;i>=0;i--)o[i]=Math.max(o[i],o[i+1]-g);return o};
 {const g=.05*2,up=y.slice(),lo=sale(y,g);for(let i=1;i<n;i++)up[i]=Math.min(up[i],up[i-1]+g);for(let i=n-2;i>=0;i--)up[i]=Math.min(up[i],up[i+1]+g);y=up.map((u,i)=>(u+lo[i])/2)}
 for(const[i,q]of X)for(let k=Math.max(0,i-12);k<=Math.min(n-1,i+12);k++)y[k]=Math.max(y[k],q);y=med(sale(y,.045*2),14);for(const[i,q]of X)y[i]=Math.max(y[i],q-.5);y=med(y,5);
 for(let i=0;i<n;i++){const d=Math.min(i,n-1-i)*2,e=i<n/2?0:n-1,cp=AUTO.capi[e?1:0],y0=(cp?hAt(...cp):h[e])+.12;if(d<300)y[i]=lerp(y0+(y[i]-y0)*0,y[i],smooth(20,300,d))}
 M.y=y;M.dk=new Uint8Array(n);for(let i=0;i<n;i++){let v=y[i]-h[i]>6.5?1:0;if(!v&&i>40&&i<n-41)for(const o of[-9,0,9]){const s=suM(M,i*2,o);if(PR[cel(s.x,s.z)]&&y[i]-hAt(s.x,s.z)>3.5)v=1}M.dk[i]=v}
 {const d=M.dk.slice();for(let i=0;i<n;i++)if(d[i])for(let k=Math.max(0,i-5);k<=Math.min(n-1,i+5);k++)M.dk[k]=1}
 for(let i=0;i<40;i++)M.dk[i]=M.dk[n-1-i]=0; // gli imbocchi stanno su rilevato, in piano con la rotatoria
 for(const R of AUTO.R){const T=R.T,yr=hAt(...R.e)+.12;R.pr=[];for(let i=0;i<T.n;i++){const[,j]=vicino(M,T.x[i],T.z[i]),d=Math.abs(j*2-AUTO.sc);T.y.push(lerp(yr,y[j]-.03,smooth(24,235,d)))}T.dk=new Uint8Array(T.n)}
 // rilevati e trincee: il terreno segue la strada, tranne sotto i viadotti e sulle strade che passano sotto
 const F=new Map();for(const[T,w]of[[M,hw],...AUTO.R.map(r=>[r.T,r.hw])])for(let i=0;i<T.n;i+=2)eachCell(T.x[i],T.z[i],w+30,(k,d)=>{const e=Math.max(0,d-w-2.5),q=F.get(k)||[-1e9,1e9];if(!T.dk[i])q[0]=Math.max(q[0],T.y[i]-.3-e*.62);q[1]=Math.min(q[1],T.y[i]-(T.dk[i]?1.7:.3)+e*.95);F.set(k,q)});
 const V=new Map();for(const[T,w]of[[M,hw],...AUTO.R.map(r=>[r.T,r.hw])])for(let i=0;i<T.n;i+=2)eachCell(T.x[i],T.z[i],w+9,(k,d)=>{const o=V.get(k),y=T.y[i]-(T.dk[i]?1.7:.3);if(d<w+7&&(!o||y<o))V.set(k,y)});
 for(const[k,[a,b]]of F){let q=H[k];if(a>q&&!PR[k]&&TD[k]>24)q=a;if(b<q&&TD[k]>14)q=b;const v=V.get(k);if(v!==undefined&&q>v)q=v;H[k]=q}
 // tratto fra rotatoria e autostrada: perfettamente raccordato
 [0,1].forEach(e=>{const c=AUTO.capi[e];if(!c)return;const k=e?n-1:0,x0=M.x[k],z0=M.z[k],l=Math.hypot(c[0]-x0,c[1]-z0),W=new Map();for(let s=-4;s<=l-20;s+=3){const f=clamp(s/l,0,1),y=lerp(M.y[k]-.3,hAt(...c),f);eachCell(lerp(x0,c[0],s/l),lerp(z0,c[1],s/l),26,(q,d)=>{const o=W.get(q);if(!o||d<o[0])W.set(q,[d,y])})}for(const[q,[d,y]]of W)H[q]=lerp(y,H[q],smooth(14,26,d))})}
const cel=(x,z)=>clamp(Math.round((z-Z0)/CELL),0,NZ-1)*NX+clamp(Math.round((x-X0)/CELL),0,NX-1);
