// Territorio: coordinate ricalcate da OpenStreetMap (unità "pixel" di mappa, 7.81 m l'una), scala 1:1.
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
export const RIVERS=[
 {n:'Treja',w:9,p:[[1260,960,70,190],[1225,810,75,190],[1240,750,78,190],[1255,690,80,190],[1235,620,82,190],[1245,550,82,190],[1205,490,84,190],[1190,400,85,190],[1180,340,85,190],[1130,300,86,200],[1135,240,86,200],[1165,200,86,210],[1220,185,84,230],[1247,122,82,240],[1282,52,80,240],[1310,0,78,230],[1316,-78,76,220],[1306,-128,74,220],[1362,-153,70,260],[1360,-175,68,280],[1412,-208,64,330],[1482,-248,58,380],[1507,-333,52,420],[1602,-313,48,460],[1760,-380,44,500]]},
 {n:'Suppentonia',w:5,p:[[405,622,3,60],[432,616,6,70],[440,615,46,95],[500,626,56,105],[560,600,68,120],[620,585,76,150],[700,545,82,175],[760,514,84,185],[820,492,84,175],[880,472,84,170],[960,427,85,170],[1030,387,86,170],[1090,337,86,180],[1130,300,86,200]]},
 {n:'Falisco',w:3.5,p:[[250,545,2,50],[380,546,12,60],[450,538,30,75],[520,543,46,90],[575,565,60,105],[620,585,76,150]]},
 {n:'Rio Vicano',w:4,p:[[60,425,6,60],[300,430,12,70],[420,440,18,80],[560,430,30,95],[640,402,40,105],[690,380,46,110],[760,357,54,115],[820,322,60,120],[890,290,64,125],[940,252,66,125],[982,200,68,125],[985,140,70,125],[1012,82,72,125],[1062,37,72,120],[1142,3,74,120],[1222,-30,74,120],[1316,-60,76,160]]},
 {n:'Rio Maggiore',w:4.5,p:[[400,10,14,80],[622,20,30,100],[760,-5,40,110],[862,-40,46,110],[982,-75,48,95],[1042,-97,50,80],[1122,-113,50,66],[1182,-119,50,62],[1222,-136,56,75],[1272,-146,66,110],[1306,-128,74,200]]},
 {n:'Tre Ponti',w:3,p:[[500,230,16,80],[640,200,30,100],[740,190,40,110],[850,215,52,110],[940,252,66,120]]},
 {n:'Cerreto',w:4,p:[[560,900,30,110],[640,810,46,130],[720,745,58,150],[850,690,68,160],[960,640,74,160],[1040,585,78,160],[1085,480,80,160],[1150,440,84,170],[1190,400,85,190]]},
 {n:'Filissano',w:3,p:[[760,960,30,100],[815,800,46,120],[850,690,68,140]]},
 {n:'Mola',w:3,p:[[1560,560,30,110],[1400,440,46,130],[1300,330,60,140],[1250,250,72,150],[1220,185,84,170]]}
];
export const ROADS=[
 [[60,880],[100,830],[165,740],[270,682],[330,634],[395,574],[452,560],[466,520],[465,470],[440,410],[395,375],[385,250],[370,180],[350,130],[370,115],[570,150],[680,80],[740,50],[925,40],[950,0],[987,-108],[1022,-200],[1102,-288],[1252,-448]],
 [[466,520],[510,540],[600,520],[690,468],[722,445],[790,432],[880,402],[925,362],[962,335],[988,295],[1015,225],[1035,150],[1080,92],[1100,78]],
 [[452,560],[470,598],[440,680],[395,750],[385,900]],
 [[1085,-448],[1512,-368],[1352,-158],[1342,-98],[1392,-58],[1482,2],[1532,142],[1642,302]],
 [[1180,-105],[1184,-140],[1190,-190],[1160,-235],[1102,-288],[1010,-420]],[[1190,-190],[1090,-190],[990,-205],[800,-240],[640,-250]],
 [[722,445],[680,400],[670,380],[790,300],[820,240]],[[330,634],[250,560],[150,520],[60,500]],[[465,470],[380,470],[300,500],[120,500]]
];
// linea ferroviaria del gioco
const TP=[[196,730],[300,662],[372,610],[430,584],[490,575],[540,574],[590,571],[640,560],[684,537],[716,506],[748,478],[790,457],[838,440],[890,417],[938,376],[972,335],[1003,280],[1028,215],[1052,150],[1090,95],[1145,55],[1198,18],[1230,-26],[1232,-62],[1204,-82],[1165,-83],[1140,-81]];
export const track={ds:2,x:[],y:[],z:[],tx:[],tz:[],n:0};
function buildTrack(){ // Catmull-Rom centripeta ricampionata ogni 2 m
 const P=TP.map(p=>[X(p[0]),Z(p[1])]),pts=[];P.unshift([2*P[0][0]-P[1][0],2*P[0][1]-P[1][1]]);const L=P.length;P.push([2*P[L-1][0]-P[L-2][0],2*P[L-1][1]-P[L-2][1]]);
 for(let i=1;i<P.length-2;i++){const[a,b,c,d]=[P[i-1],P[i],P[i+1],P[i+2]],q=(u,v)=>Math.sqrt(Math.hypot(u[0]-v[0],u[1]-v[1])),t1=q(a,b),t2=t1+q(b,c),t3=t2+q(c,d);
  for(let k=0;k<200;k++){const t=t1+(t2-t1)*k/200,o=[];for(const m of[0,1]){const A1=(t1-t)/t1*a[m]+t/t1*b[m],A2=(t2-t)/(t2-t1)*b[m]+(t-t1)/(t2-t1)*c[m],A3=(t3-t)/(t3-t2)*c[m]+(t-t2)/(t3-t2)*d[m],B1=(t2-t)/t2*A1+t/t2*A2,B2=(t3-t)/(t3-t1)*A2+(t-t1)/(t3-t1)*A3;o.push((t2-t)/(t2-t1)*B1+(t-t1)/(t2-t1)*B2)}pts.push(o)}}
 let acc=0,next=0;const T=track;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);while(next<=acc+l){const f=(next-acc)/l;T.x.push(lerp(a[0],b[0],f));T.z.push(lerp(a[1],b[1],f));next+=T.ds}acc+=l}
 for(let pass=0;pass<30;pass++)for(const k of['x','z']){const o=T[k].slice();for(let i=4;i<o.length-4;i++)T[k][i]=(o[i-4]+2*o[i]+o[i+4])/4}
 T.n=T.x.length;T.len=(T.n-1)*T.ds;for(let i=0;i<T.n;i++){const a=Math.max(0,i-1),b=Math.min(T.n-1,i+1),dx=T.x[b]-T.x[a],dz=T.z[b]-T.z[a],l=Math.hypot(dx,dz);T.tx.push(dx/l);T.tz.push(dz/l)}}
buildTrack();
export function at(s,off=0,up=0,o={}){const T=track,f=clamp(s/T.ds,0,T.n-1.001),i=f|0,t=f-i,L=k=>T[k][i]+(T[k][i+1]-T[k][i])*t;const ex=s-clamp(s,0,T.len);o.tx=L('tx');o.tz=L('tz');o.x=L('x')-o.tz*off+o.tx*ex;o.z=L('z')+o.tx*off+o.tz*ex;o.y=L('y')+up;return o}
export function nearestS(x,z){let b=1e18,k=0;for(let i=0;i<track.n;i+=2){const d=(track.x[i]-x)**2+(track.z[i]-z)**2;if(d<b){b=d;k=i}}return{s:k*2,d:Math.sqrt(b)}}
const sP=(a,b)=>nearestS(X(a),Z(b)).s;
export const STATIONS=[{n:'Nepi',s:sP(392,599)},{n:"Castel Sant'Elia",s:sP(757,472)},{n:'Civita Castellana',s:track.len-165}];
export const HILL={x:X(1040),z:Z(182),r:215,h:34};
// spianate per i monumenti: [x,y,raggio m, quota rispetto alla campagna]
export const PADS=[[473,596,48,0],[764,499,46,-50],[790,474,26,-8],[1094,-74,75,0],[1186,-59,34,0],[506,556,24,0]];

export const H=new Float32Array(NX*NZ),NAT=new Float32Array(NX*NZ),CARVE=new Float32Array(NX*NZ),TD=new Float32Array(NX*NZ).fill(999);
export function plain(x,z){const px=x/S+800,py=z/S+220;let h=193.6-.0338*px+.0831*py;h+=(fbm(x*.0011+40,z*.0011+40)-.5)*34+(fbm(x*.006,z*.006)-.5)*7;return h}
const samp=A=>(x,z)=>{const u=clamp((x-X0)/CELL,0,NX-1.001),v=clamp((z-Z0)/CELL,0,NZ-1.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*NX+i;return(A[k]*(1-f)+A[k+1]*f)*(1-g)+(A[k+NX]*(1-f)+A[k+NX+1]*f)*g};
export const hAt=samp(H),natAt=samp(NAT),carveAt=samp(CARVE),tdAt=samp(TD);
export const inside=(x,z)=>x>X0&&z>Z0&&x<X0+(NX-1)*CELL&&z<Z0+(NZ-1)*CELL;
export let tunnel=[0,0];
export function buildTerrain(){
 const T=track,raw=[];for(let i=0;i<T.n;i++)raw.push(plain(T.x[i],T.z[i]));
 let y=raw;for(let p=0;p<3;p++){const o=new Array(T.n),R=70;const pre=[0];for(let i=0;i<T.n;i++)pre.push(pre[i]+y[i]);for(let i=0;i<T.n;i++){const r=Math.min(R,i,T.n-1-i);o[i]=(pre[i+r+1]-pre[i-r])/(2*r+1)}y=o}
 T.y=y.map(v=>v+1.6);
 const warp=new Float32Array(NX*NZ);
 for(let j=0,k=0;j<NZ;j++)for(let i=0;i<NX;i++,k++){const x=X0+i*CELL,z=Z0+j*CELL;const d=Math.hypot(x-HILL.x,z-HILL.z);H[k]=plain(x,z)+(d<HILL.r?HILL.h*(.5+.5*Math.cos(d/HILL.r*Math.PI)):0);warp[k]=(noise(x*.016,z*.016)-.5)*46+(noise(x*.05+5,z*.05)-.5)*20}
 for(const R of RIVERS)for(let q=1;q<R.p.length;q++){const A=R.p[q-1],B=R.p[q],ax=X(A[0]),az=Z(A[1]),bx=X(B[0]),bz=Z(B[1]),W=Math.max(A[3],B[3])*1.3+40,dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz;
  const i0=clamp(Math.floor((Math.min(ax,bx)-W-X0)/CELL),0,NX-1),i1=clamp(Math.ceil((Math.max(ax,bx)+W-X0)/CELL),0,NX-1),j0=clamp(Math.floor((Math.min(az,bz)-W-Z0)/CELL),0,NZ-1),j1=clamp(Math.ceil((Math.max(az,bz)+W-Z0)/CELL),0,NZ-1);
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=X0+i*CELL,z=Z0+j*CELL,t=clamp(((x-ax)*dx+(z-az)*dz)/l2,0,1);let d=Math.hypot(x-ax-dx*t,z-az-dz*t);const w=lerp(A[3],B[3],t);if(d>w*1.3+40)continue;const k=j*NX+i;d=Math.max(0,d+warp[k]*smooth(.12,.5,d/w)*Math.min(1,w/110));const u=d/w;
   const p=u<.1?0:u<.7?.5*((u-.1)/.6)**1.25:u<.86?.5+.43*smooth(.7,.86,u):.93+.07*smooth(.86,1.25,u);const c=lerp(A[2],B[2],t)*(1-p);if(c>CARVE[k])CARVE[k]=c}}
 for(let k=0;k<H.length;k++)H[k]-=CARVE[k];
 for(const[a,b,r,dh]of PADS){const x=X(a),z=Z(b),h=plain(x,z)+dh;eachCell(x,z,r*1.7,(k,d)=>{H[k]=lerp(h,H[k],smooth(r,r*1.7,d))})}
 NAT.set(H);
 const TY=new Float32Array(NX*NZ);for(let i=0;i<T.n;i+=2)eachCell(T.x[i],T.z[i],72,(k,d)=>{if(d<TD[k]){TD[k]=d;TY[k]=T.y[i]}});
 let a=-1,b=-1;for(let i=0;i<T.n;i++)if(natAt(T.x[i],T.z[i])>T.y[i]+11.5){if(a<0)a=i;b=i}tunnel[0]=a*2;tunnel[1]=b*2;
 const m=at((a+b),0,0),half=(b-a);
 for(let k=0;k<H.length;k++)if(TD[k]<71){const d=TD[k],ty=TY[k]-.75;let h=H[k];const i=k%NX,j=(k/NX)|0,x=X0+i*CELL,z=Z0+j*CELL;const inT=((x-m.x)*m.tx+(z-m.z)*m.tz);
  if(Math.abs(inT)<half&&a>0){if(d<12)h=ty}
  else{const e=Math.max(0,d-14);if(h>ty)h=Math.min(h,ty+e*.85);else if(ty-h<7.5)h=Math.max(h,ty-e*.5)}H[k]=h}
}
export function eachCell(x,z,r,f){const i0=Math.max(0,Math.ceil((x-r-X0)/CELL)),i1=Math.min(NX-1,Math.floor((x+r-X0)/CELL)),j0=Math.max(0,Math.ceil((z-r-Z0)/CELL)),j1=Math.min(NZ-1,Math.floor((z+r-Z0)/CELL));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=Math.hypot(X0+i*CELL-x,Z0+j*CELL-z);if(d<=r)f(j*NX+i,d)}}
// centri abitati: [x,y,rx,ry,densità,antico]
export const TOWNS=[[508,577,62,27,1,1],[395,655,62,42,.42,0],[756,450,72,31,1,1],[1172,-74,112,40,1,1],[1165,-232,115,82,.5,0],[1012,300,22,34,.25,0],[1062,110,24,40,.22,0]];
export function townAt(x,z,old){const px=x/S+800,py=z/S+220;let m=0;for(const t of TOWNS){if(old&&!t[5])continue;const q=((px-t[0])/t[2])**2+((py-t[1])/t[3])**2;if(q<1)m=Math.max(m,t[4]*smooth(1,.75,q))}return m}
export function forestAt(x,z){const c=carveAt(x,z);let f=smooth(5,16,c);f=Math.max(f,smooth(.6,.68,fbm(x*.0016+3,z*.0016+80)));const px=x/S+800;if(px>1330&&z>Z(20)&&z<Z(420))f=Math.max(f,smooth(.4,.5,fbm(x*.002,z*.002)));return f*(1-Math.min(1,townAt(x,z)*2.5)*(c<8?1:.2))}
