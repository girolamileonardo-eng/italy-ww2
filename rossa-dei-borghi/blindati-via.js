// La ferrovia del fronte: un binario militare che esce dallo scalo della stazione di Castel Sant'Elia, sale sul pianoro lungo i binari per San Lorenzo
// e poi gira attorno al paese dietro le due linee del fronte, prima quella verso Nepi e poi quella verso Civita.
import * as G from './geo.js';
import {R as REAL} from './real.js';
const VIA=[[-1335,2068],[-1288,2032],[-1210,2047],[-1150,2055],[-1085,2038],[-1042,1990],[-1027,1930],[-1026,1860],[-1026,1780],[-1022,1690],[-1010,1590],[-965,1510],[-885,1468],[-780,1452],[-650,1445],[-520,1448],[-400,1458],[-290,1460],[-200,1430],[-120,1388],[-60,1361],[0,1343],[60,1337],[130,1360],[200,1420],[300,1510],[400,1600],[490,1700],[520,1780]];
const ip=Math.hypot,lim=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{const t=lim((v-a)/(b-a),0,1);return t*t*(3-2*t)};
// x,z,y = testa della rotaia; pr = tratto con binario proprio (altrove si corre sul binario della ferrovia vera)
export const FRO={n:0,ds:2,len:0,x:[],z:[],y:[],tx:[],tz:[],pr:[],pb:[],ok:0};
export const atF=(s,o={})=>{const f=lim(s/2,0,FRO.n-1.001),i=f|0,t=f-i,L=k=>FRO[k][i]+(FRO[k][i+1]-FRO[k][i])*t;o.x=L('x');o.y=L('y');o.z=L('z');o.tx=L('tx');o.tz=L('tz');o.pr=FRO.pr[i];return o};
export const vicinoF=(x,z,da=0)=>{let b=1e18,j=0;for(let i=da>>1&~1;i<FRO.n;i+=2){const d=(FRO.x[i]-x)**2+(FRO.z[i]-z)**2;if(d<b){b=d;j=i}}return{d:Math.sqrt(b),s:j*2}};
export function posaVia(){const{H}=G.STATO().ARR,{CELL,NX,NZ,X0,Z0}=G,T=G.TR.cse.t,P=[],IC=2184,IM=2085,IU=1662;
 // scalo accanto alla stazione, scambio, salita sul binario di monte
 for(let i=IC;i>=IU;i--){const o=-2.2-10.8*sm(IM,2142,i);P.push([T.x[i]-T.tz[i]*o,T.z[i]+T.tx[i]*o])}
 const n0=P.length,Q=[P[n0-24],P[n0-1],...VIA];
 for(let i=1;i<Q.length-1;i++){const a=Q[i-1],b=Q[i],c=Q[i+1],d=Q[i+2]||[2*c[0]-b[0],2*c[1]-b[1]],l=ip(c[0]-b[0],c[1]-b[1]),n=Math.max(2,Math.round(l/2)),t1=Math.sqrt(ip(b[0]-a[0],b[1]-a[1])),t2=t1+Math.sqrt(l),t3=t2+Math.sqrt(ip(d[0]-c[0],d[1]-c[1]));
  for(let k=1;k<=n;k++){const t=t1+(t2-t1)*k/n,r=[];for(const e of[0,1]){const A=(t1-t)/t1*a[e]+t/t1*b[e],B=(t2-t)/(t2-t1)*b[e]+(t-t1)/(t2-t1)*c[e],D=(t3-t)/(t3-t2)*c[e]+(t-t2)/(t3-t2)*d[e],E=(t2-t)/t2*A+t/t2*B,F=(t3-t)/(t3-t1)*B+(t-t1)/(t3-t1)*D;r.push((t2-t)/(t2-t1)*E+(t-t1)/(t2-t1)*F)}P.push(r)}}
 for(let g=0;g<130;g++)for(const v of[0,1]){let p=P[n0-9][v];for(let i=n0-8;i<P.length-1;i++){const q=P[i][v];P[i][v]=q*.5+(p+P[i+1][v])*.25;p=q}}
 // passo costante di due metri
 const c=[0];for(let i=1;i<P.length;i++)c.push(c[i-1]+ip(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const F=FRO,n=F.n=Math.floor(c[c.length-1]/2);F.len=(n-1)*2;for(let i=0,j=1;i<n;i++){while(c[j]<i*2)j++;const f=(i*2-c[j-1])/(c[j]-c[j-1]||1);F.x[i]=P[j-1][0]+(P[j][0]-P[j-1][0])*f;F.z[i]=P[j-1][1]+(P[j][1]-P[j-1][1])*f}
 const cd=[];for(let i=0;i<n;i++){const a=Math.max(0,i-2),b=Math.min(n-1,i+2),l=ip(F.x[b]-F.x[a],F.z[b]-F.z[a])||1;F.tx[i]=(F.x[b]-F.x[a])/l;F.tz[i]=(F.z[b]-F.z[a])/l;const[d,j]=G.viciniA('cse',F.x[i],F.z[i]);cd[i]=[Math.sqrt(d),j]}
 let ie=0;for(let i=0;i<n;i++)if(cd[i][0]<2.6)ie=i;for(let i=0;i<n;i++){F.pr[i]=i<ie&&cd[i][0]<2.6?0:1;F.pb[i]=cd[i][0]>7.4?1:0}
 // livelletta: segue il binario vero finché gli sta accanto, poi il terreno, con pendenza massima del 4%
 const y=[];for(let i=0;i<n;i++)y[i]=i<=ie+22?T.y[cd[i][1]]:G.hAt(F.x[i],F.z[i])+.3;const f0=ie+22;for(let g=0;g<4;g++){const p=[0];for(const v of y)p.push(p[p.length-1]+v);for(let i=f0;i<n;i++){const r=Math.min(24,i-f0+1,n-1-i);y[i]=(p[i+r+1]-p[i-r])/(2*r+1)}}
 for(let g=0;g<80;g++)for(let i=f0;i<n-1;i++){const d=y[i+1]-y[i];if(Math.abs(d)>.08){const e=(Math.abs(d)-.08)*Math.sign(d)/2;if(i>f0)y[i]+=e;y[i+1]-=e}}
 F.y=y;F.ie=ie;
 // il terreno si spiana sotto i binari: così le strade li attraversano a raso
 /* lontano dalle strade la massicciata sta un po' più alta del prato, così si vede anche da lontano */const ds=new Float32Array(n).fill(99);for(const r of REAL.roads){if(!r.p.some(q=>q[0]>-1450&&q[0]<700&&q[1]>1200&&q[1]<2350))continue;for(let k=1;k<r.p.length;k++){const[a,b]=[r.p[k-1],r.p[k]],m=Math.max(1,Math.ceil(ip(b[0]-a[0],b[1]-a[1])/5));for(let j=0;j<=m;j++){const x=a[0]+(b[0]-a[0])*j/m,z=a[1]+(b[1]-a[1])*j/m;for(let i=0;i<n;i+=3){const d=ip(F.x[i]-x,F.z[i]-z)-r.w/2;if(d<ds[i])ds[i]=d}}}}for(let i=0;i<n;i++)if(i%3)ds[i]=ds[i-i%3];
 const N=new Map();for(let i=0;i<n;i++){if(!F.pr[i])continue;const x=F.x[i],z=F.z[i],R=42;for(let b=Math.ceil((z-R-Z0)/CELL);b<=(z+R-Z0)/CELL;b++)for(let a=Math.ceil((x-R-X0)/CELL);a<=(x+R-X0)/CELL;a++){const d=ip(X0+a*CELL-x,Z0+b*CELL-z),k=b*NX+a;if(d>R||a<1||b<1||a>NX-2||b>NZ-2)continue;const o=N.get(k);if(!o||d<o[0])N.set(k,[d,y[i]-.24-.4*sm(18,40,ds[i])])}}
 for(const[k,[d,v]]of N){const x=X0+k%NX*CELL,z=Z0+(k/NX|0)*CELL,e=Math.sqrt(G.viciniA('cse',x,z)[0]);if(e<10.5)continue;const t=v,q=Math.max(0,d-11);let h=H[k];if(h>t)h=Math.min(h,t+q*.75);else h=Math.max(h,t-q*.5);H[k]=H[k]+(h-H[k])*sm(10.5,14,e)}
 F.ok=1;return[n,ie]}
