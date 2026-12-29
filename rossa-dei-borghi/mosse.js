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
 const nc=14,np=10,nx=PIU(p),out=new Uint16Array((H+nc+np+1+nx)*N*12);out.set(src);const riga=(r,f)=>{for(let b=0;b<N;b++){const m=f(b,mm[b]);for(let i=0;i<12;i++)out[(r*N+b)*12+i]=a(m[i])}};
 const gr=Math.PI/180,anca=[0,.93*h],gin=[.02,.5*h],sp=[0,1.42*h],go=[-.01,1.14*h];
 const CA=[[0,0,0,0],[.22,-32,-85,18],[.45,88,-12,-28],[.6,80,-20,-22],[1,0,0,0]],PU=[[0,30,95,35,100],[.25,5,125,40,100],[.5,92,4,20,110],[.68,84,16,24,108],[1,30,95,35,100]];
 for(let i=0;i<nc;i++){const[t,k,b9]=mis(CA,i/(nc-1));riga(H+i,(b,m)=>{if(G.co.includes(b))return ruota(m,...anca,t*gr);if(G.ti.includes(b)||G.pi.includes(b))return ruota(ruota(m,...gin,k*gr),...anca,t*gr);for(const s of[0,1]){if(G.om[s].includes(b))return ruota(m,...sp,(s?-b9:b9)*gr);if(G.av[s].includes(b))return ruota(ruota(m,...go,45*Math.sin(i/(nc-1)*Math.PI)*gr),...sp,(s?-b9:b9)*gr)}return m})}
 for(let i=0;i<np;i++){const[d1,d2,l1,l2]=mis(PU,i/(np-1));riga(H+nc+i,(b,m)=>{for(const s of[0,1]){const[o,e]=s?[d1,d2]:[l1,l2];if(G.om[s].includes(b))return ruota(m,...sp,o*gr);if(G.av[s].includes(b))return ruota(ruota(m,...go,e*gr),...sp,o*gr)}return m})}
 // in sella: busto avanti, ginocchia strette al serbatoio, mani al manubrio. L'origine resta ai piedi della posa in piedi
 {const LE=-36*gr,col=[0,1.5*h],apri=(m,t)=>{const k=Math.cos(t),s=Math.sin(t),o=m.slice();for(let j=0;j<4;j++){const Y=m[4+j]-(j==3?anca[1]:0),Z=m[8+j];o[4+j]=k*Y-s*Z+(j==3?anca[1]:0);o[8+j]=s*Y+k*Z}return o},su=(m,p)=>{const x=p[0]-anca[0],y=p[1]-anca[1],o=m.slice();o[3]+=Math.cos(LE)*x-Math.sin(LE)*y-x;o[7]+=Math.sin(LE)*x+Math.cos(LE)*y-y;return o},alti=new Set(),co=new Set(),ti=new Set();C.forEach((v,b)=>{if(!v)return;const y=v[1]/h,z=Math.abs(v[2]/h);if(y<.86&&z<.24&&z>.02){if(y>.55)co.add(b);else ti.add(b)}});C.forEach((v,b)=>{if(v&&v[1]/h>1.5&&Math.abs(v[2]/h)<.14)alti.add(b)});
  riga(H+nc+np,(b,m)=>{const gz=ti.has(b);if(gz||co.has(b)){const z=C[b]?C[b][2]:0;let r=gz?ruota(m,...gin,-90*gr):m;r=ruota(r,...anca,66*gr);return apri(r,(z>0?-1:1)*9*gr)}for(const q of[0,1]){if(G.om[q].includes(b))return su(ruota(m,...sp,46*gr),sp);if(G.av[q].includes(b))return su(ruota(ruota(m,...go,16*gr),...sp,46*gr),sp)}if(alti.has(b))return su(ruota(m,...col,-8*gr),col);return C[b]&&C[b][1]/h<.8?m:ruota(m,...anca,LE)});
  p.sella={anca:anca[1],testa:su([1,0,0,0,0,1,0,1.66*h,0,0,1,0],col).filter((_,i)=>i==3||i==7)}}
 p.clip.moto=[H+nc+np,0,1];p.clip.calcio=[H,nc-1,24];p.clip.pugno=[H+nc,np-1,24];p.H=H+nc+np+1;while(p.mani&&p.mani.length<p.H)p.mani.push(p.mani[r0]||p.mani[0]);p.G9=G;impugna(p,src,out,H+nc+np+1,N,C,G,h,mm,r0);p.H+=nx;return out}

// Pose con le armi: le braccia si piegano per portare le mani dove serve (spalla, gomito, mano) e restano attaccate al busto mentre si cammina o si corre.
const PC=.15,ARMI=[ // nome, basi, mano destra, mano sinistra
 ['fuc',['fermo','cammina','corre'],[.17,1.06,.17],[.45,1.15,.0]],
 ['baz',['fermo','cammina','corre'],[.17,1.27,.27],[.42,1.3,.2]],
 ['pis',['fermo','cammina'],[.54,1.44,.17],[.49,1.4,.12]],
 ['mirx',['fermo','cammina'],[.19,1.35,.14],[.44,1.36,.02]],
 ['gua',['fermo','cammina'],[.29,1.45,.2],[.36,1.47,-.17]]],
 GR=[.29,1.45,.2],GL=[.36,1.47,-.17],AZ=12,
 PD=[[0,...GR],[.18,.06,1.4,.4],[.32,.42,1.53,.42],[.46,.62,1.52,.14],[.6,.58,1.5,.1],[1,...GR]],PS=[[0,...GL],[.18,.08,1.4,-.4],[.32,.42,1.53,-.42],[.46,.62,1.52,-.12],[.6,.58,1.5,-.08],[1,...GL]],
 LA=[[0,.05,1.0,.26],[.3,-.28,1.62,.3],[.52,.4,1.75,.2],[.7,.55,1.3,.12],[1,.05,.92,.26]];
const righe=(p,b)=>b=='fermo'?1:p.clip[b][1]+1;
const PIU=p=>ARMI.reduce((s,a)=>s+a[1].reduce((q,b)=>q+righe(p,b),0),0)+AZ*3;
function impugna(p,src,out,r,N,C,G,h,mm,r0){const M4=THREE.Matrix4,V=THREE.Vector3,mat=q=>new M4().set(...q,0,0,0,1),leggi=(q,b)=>{const o=q*N*12+b*12;return mat(Array.from(src.subarray(o,o+12),da))};
 let petto=0,bd=1e9;C.forEach((v,b)=>{if(!v||Math.abs(v[2]/h)>.1)return;const d=Math.abs(v[1]/h-1.3);if(d<bd){bd=d;petto=b}});const T0=mat(mm[petto]).invert(),m0=p.mani[r0]||p.mani[0];
 // braccio s (0 destro, 1 sinistro) con la mano in T: matrici per parte alta e avambraccio
 const braccio=(s,T)=>{const z=s?-1:1,S=new V(-.02*h,1.42*h,z*.19*h),E=new V(-.01*h,1.15*h,z*.235*h),Hn=new V(...m0.slice(s*3,s*3+3)),a=E.distanceTo(S),b=Hn.distanceTo(E),t=new V(T[0]*h,T[1]*h,T[2]*h),d=t.clone().sub(S);let l=d.length();const mx=(a+b)*.995;d.normalize();if(l>mx){l=mx;t.copy(S).addScaledVector(d,l)}const x=(a*a-b*b+l*l)/(2*l),y=Math.sqrt(Math.max(0,a*a-x*x)),g=new V(-.25,-1,z*.55);g.addScaledVector(d,-g.dot(d)).normalize();const E2=S.clone().addScaledVector(d,x).addScaledVector(g,y);
  const giro=(da9,u,v,a9)=>new M4().makeTranslation(a9.x,a9.y,a9.z).multiply(new M4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(u.normalize(),v.normalize()))).multiply(new M4().makeTranslation(-da9.x,-da9.y,-da9.z));
  return{dir:t.clone().sub(E2).normalize(),om:giro(S,E.clone().sub(S),E2.clone().sub(S),S),av:giro(E,Hn.clone().sub(E),t.clone().sub(E2),E2),t}};
 const lato=G.om.map((o,s)=>[new Set(o),new Set(G.av[s])]);
 const scrivi=(rb,R,Lf)=>{const P=leggi(rb,petto).multiply(T0),br=[R&&braccio(0,R),Lf&&braccio(1,Lf)];for(let b=0;b<N;b++){let m=null;for(const s of[0,1]){if(!br[s])continue;const k=lato[s][0].has(b)?br[s].om:lato[s][1].has(b)?br[s].av:null;if(k){m=P.clone().multiply(k);/* la mano aperta si chiude: al suo posto c'è il pugno */if(C[b]&&C[b][1]/h<.9)m.multiply(new M4().makeTranslation(m0[s*3],m0[s*3+1],m0[s*3+2])).multiply(new M4().makeScale(.12,.12,.12)).multiply(new M4().makeTranslation(-m0[s*3],-m0[s*3+1],-m0[s*3+2]));m.multiply(mat(mm[b]));break}}if(!m)m=leggi(rb,b);const e=m.elements,q=[e[0],e[4],e[8],e[12],e[1],e[5],e[9],e[13],e[2],e[6],e[10],e[14]];for(let i=0;i<12;i++)out[(r*N+b)*12+i]=a(q[i])}
  const mn=(p.mani[rb]||p.mani[0]).slice();for(const s of[0,1])if(br[s]){const v=br[s].t.clone().applyMatrix4(P);mn.splice(s*3,3,v.x,v.y,v.z);const w=br[s].dir.clone().transformDirection(P);(mn.dir??=[])[s]=[w.x,w.y,w.z]}p.mani[r++]=mn};
 for(const[n,basi,R,Lf]of ARMI)for(const b of basi){const k=n+'_'+b[0]+(b=='corre'?'r':''),c=p.clip[b],q=righe(p,b),i=r;for(let j=0;j<q;j++)scrivi(c[0]+j,R,Lf);p.clip[k]=[i,q-1,c[2]]}
 const az=(k,f)=>{p.clip[k]=[r,AZ-1,24];for(let i=0;i<AZ;i++)scrivi(r0,...f(i/(AZ-1)))};
 az('pugnoD',t=>[mis(PD,t),GL]);az('pugnoS',t=>[GR,mis(PS,t)]);az('lancia',t=>[mis(LA,t),null]);
 p.clip.mira=p.clip.mirx_f;p.clip.miracam=p.clip.mirx_c}
