// Voli di linea fra gli aeroporti: rullaggio, decollo, viaggio e atterraggio visti dal vero.
import * as THREE from 'three';
import {CITTA,hAt as hT,suolo,clamp,lerp,smooth} from './geo.js';
// quota da scavalcare: il terreno e, sulle città nuove, anche i palazzi
const hAt=(x,z)=>{const h=hT(x,z);for(const k in CITTA){const C=CITTA[k];if(Math.hypot(x-C.x,z-C.z)<C.R+150)return h+(k=='bon'?300:80)}return h};
export function costruisciVoli({L,io,msg,mob,crea,grp,scali}){
 const V=(A,u,v)=>[A.x+u*Math.cos(A.a)-v*Math.sin(A.a),A.z+u*Math.sin(A.a)+v*Math.cos(A.a)],ang=a=>Math.atan2(Math.sin(a),Math.cos(a)),PV=-32;
 // rotta fra due piste: si prova ogni verso di decollo e di atterraggio e si tiene la più dolce, sempre sopra i monti
 const memo=new Map(),rotta=(a,b)=>{const k=a+'>'+b;if(memo.has(k))return memo.get(k);const A=scali[a].A,B=scali[b].A;let best=null;
  for(const d of[1,-1])for(const e of[1,-1])for(const TM of[1.15,1.7,2.4]){const G=[],h=(A.Lv||A.L)/2-90,c=[Math.cos(A.a)*d,Math.sin(A.a)*d],f=[Math.cos(B.a)*e,Math.sin(B.a)*e],p0=V(A,-h*d,PV),p1=V(A,h*d,PV),q0=V(B,-((B.Lv||B.L)/2-150)*e,PV),q1=V(B,((B.Lv||B.L)/2-230)*e,PV),S1=1100,S2=2300,P=[p1[0]+c[0]*S1,p1[1]+c[1]*S1],Q=[q0[0]-f[0]*S2,q0[1]-f[1]*S2],l=Math.hypot(Q[0]-P[0],Q[1]-P[1]),T=Math.max(2600,l*1.15)*TM/1.15;
   const N=Math.max(90,Math.round(l*1.3/40));let ul=0,L1=0,cu=0,up=0,pr=null,pd=null;const M=[];for(let i=0;i<=N;i++){const t=i/N,t2=t*t,t3=t2*t,w=[2*t3-3*t2+1,t3-2*t2+t,3*t2-2*t3,t3-t2],x=w[0]*P[0]+w[1]*T*c[0]+w[2]*Q[0]+w[3]*T*f[0],z=w[0]*P[1]+w[1]*T*c[1]+w[2]*Q[1]+w[3]*T*f[1];if(pr){const s=Math.hypot(x-pr[0],z-pr[1]),y=Math.atan2(z-pr[1],x-pr[0]);L1+=s;if(pd!=null)cu=Math.max(cu,Math.abs(ang(y-pd))/s);pd=y}pr=[x,z];M.push([x,z,L1]);up=Math.max(up,hAt(x,z))}
   for(const[o,g,n,S]of[[p1,c,1,S1],[q0,f,-1,S2]])for(let s=200;s<=S;s+=100){const h=hAt(o[0]+g[0]*s*n,o[1]+g[1]*s*n);up=Math.max(up,h-60);ul=Math.max(ul,h-(n>0?A.y:B.y)-20)}
   const co=L1+cu*9e5+ul*70+Math.max(0,up-350)*30+(M.some(p=>p[0]<-11500||p[0]>9500||p[1]<-9000||p[1]>8000)?9000:0);if(!best||co<best.co)best={co,p0,p1,q0,q1,P,Q,M,L1,up,S1,S2,A,B}}
  const r=best,pt=[],put=(x,z,y,v)=>pt.push([x,z,y,v]),linea=(a,b,n,f)=>{for(let i=pt.length?1:0;i<=n;i++){const t=i/n;put(lerp(a[0],b[0],t),lerp(a[1],b[1],t),...f(t))}};const ya=r.A.y+.1,yb=r.B.y+.1,yl=ya+150,yp=yb+175,cr=Math.max(r.up+260,Math.max(ya,yb)+480);
  linea(r.p0,r.p1,60,t=>[t<.72?ya:ya+((t-.72)/.28)**2*34,Math.sqrt(2*3.4*Math.max(.6,t*880))]);linea(r.p1,r.P,30,t=>[lerp(ya+34,yl,t),lerp(78,96,t)]);
  for(const[x,z,s]of r.M.slice(1)){const t=s/r.L1,su=smooth(0,.36,t),gi=smooth(.52,1,t);put(x,z,lerp(lerp(yl,cr,su),yp,gi),lerp(lerp(96,150,smooth(0,.3,t)),84,smooth(.62,1,t)))}
  linea(r.Q,r.q0,50,t=>[t<.9?lerp(yp,yb+7,t/.9):yb+7*(1-(t-.9)/.1)**2,lerp(84,66,t)]);linea(r.q0,r.q1,40,t=>[yb,Math.max(3,66*Math.sqrt(1-t*.997))]);
  // campioni a passo costante, tornanti ammorbiditi
  const arc=[0];for(let i=1;i<pt.length;i++)arc.push(arc[i-1]+Math.hypot(pt[i][0]-pt[i-1][0],pt[i][1]-pt[i-1][1]));const D=10,n=Math.floor(arc[arc.length-1]/D),R=[];for(let i=0,j=1;i<=n;i++){const s=i*D;while(j<arc.length-1&&arc[j]<s)j++;const f=clamp((s-arc[j-1])/(arc[j]-arc[j-1]||1),0,1);R.push([0,1,2,3].map(k=>lerp(pt[j-1][k],pt[j][k],f)))}
  const media=(k,w)=>{const o=R.map(v=>v[k]);for(let i=0;i<=n;i++){const m=Math.min(w,i,n-i);let s=0;for(let e=-m;e<=m;e++)s+=o[i+e];R[i][k]=s/(2*m+1)}};for(const[k,w]of[[0,7],[1,7],[0,7],[1,7],[2,6],[3,6]])media(k,w);
  // il suolo resta sempre lontano
  const g0=(r.p1[0]-r.p0[0]),da=Math.ceil((2*((r.A.Lv||r.A.L)/2-90)+300)/D),fi=n-Math.ceil(1100/D);for(let i=da;i<fi;i++){const e=Math.min(i-da,fi-i)*D,mi=Math.min(110,6+e*.085);R[i][2]=Math.max(R[i][2],hAt(R[i][0],R[i][1])+mi)}
  {const g=.13*D;for(let i=da+1;i<n;i++)R[i][2]=Math.max(R[i][2],R[i-1][2]-g);for(let i=n-1;i>=0;i--)R[i][2]=Math.max(R[i][2],R[i+1][2]-g);const u=R.map(v=>v[2]);for(let i=da-6;i<fi+30&&i<n;i++){const m=Math.min(14,i,n-i);let s=0;for(let e=-m;e<=m;e++)s+=u[i+e];R[i][2]=Math.max(i>fi?0:hAt(R[i][0],R[i][1])+20,s/(2*m+1))}for(let i=0;i<n/2;i++)R[i][2]=Math.min(R[i][2],ya+Math.max(0,i*D-(2*((r.A.Lv||r.A.L)/2-90))*.7)*.15);const yq=r.B.y+.1,i0=n-Math.floor(((r.B.Lv||r.B.L)-380)/D);for(let i=da;i<i0;i++){const d=(i0-i)*D;R[i][2]=Math.min(R[i][2],Math.max(yq+(d<300?d*d*.09/600:d*.09-13.5),d>900?hAt(R[i][0],R[i][1])+18:0))}for(let i=i0;i<=n;i++)R[i][2]=yq;}const o={R,n,D};memo.set(k,o);return o};
 const m=crea('jet');m.g.visible=false;grp.add(m.g);m.g.traverse(o=>{o.frustumCulled=false});
 const S=L.volo={su:0,g:m.g,v:0,att:0,riposo:12,rotta,scali};let F=null,banco=0;
 const punto=(R,s)=>{const f=clamp(s/R.D,0,R.n-.001),i=f|0,t=f-i,a=R.R[i],b=R.R[Math.min(R.n,i+1)];return[0,1,2,3].map(k=>lerp(a[k],b[k],t))};
 const posa=dt=>{const R=F.R,p=punto(R,F.s),a=punto(R,F.s-14),b=punto(R,F.s+14),c=punto(R,F.s+70),y=Math.atan2(-(b[1]-a[1]),b[0]-a[0]),y2=Math.atan2(-(c[1]-p[1]),c[0]-p[0]),pi=Math.atan2(b[2]-a[2],28),aria=p[2]>suolo(p[0],p[1])+3;S.yaw=y;S.v=p[3];const w=aria?clamp(-ang(y2-y)*2.6,-.55,.55):0;banco+=(w-banco)*(dt?1-Math.exp(-dt*1.6):1);F.pi=dt?F.pi+(pi+(aria&&F.s>R.n*R.D-3200?.05:0)-F.pi)*(1-Math.exp(-dt*2.5)):pi;m.g.position.set(p[0],p[2],p[1]);m.g.rotation.set(banco,y,F.pi);S.quota=Math.max(0,p[2]-hT(p[0],p[1]))};
 S.vicino=()=>{if(io.in)return-1;return scali.findIndex(s=>{const p=V(s.A,0,52);const t=V(s.A,0,116);return Math.hypot(p[0]-io.x,p[1]-io.z)<34||!!s.A.gr&&Math.hypot(t[0]-io.x,t[1]-io.z)<34})};
 S.testo=()=>S.su?(F.s>900&&!mob?'E: salta il viaggio · volo per '+scali[F.b].n:mob?'':'Volo per '+scali[F.b].n):S.vicino()>=0?(mob?'':'E: ')+'voli di linea: scegli dove andare':'';
 S.parti=(a,b,mio=1)=>{F={a,b,s:0,R:rotta(a,b),pi:0,t:mio?2.2:4};banco=0;m.g.visible=true;S.su=mio?1:0;S.att=mio?0:1;posa(0);if(mio){L.dist=null;L.cy=S.yaw+.5;L.cp=-.16;S.w=S.yaw;msg('Volo per '+scali[b].n,'Allacciate le cinture: si parte da '+scali[a].n+'.',5)}};
 const arriva=()=>{const b=F.b;if(S.su){S.su=0;const p=V(scali[b].A,-6,scali[b].A.gr?113:46);io.x=p[0];io.z=p[1];io.y=suolo(...p)+.15;io.v=io.vy=0;L.cy=-scali[b].A.a-Math.PI/2+Math.PI;L.cp=-.08;L.dist=null;msg('Sei arrivato: '+scali[b].n,"Sei davanti all'aerostazione. Da qui partono anche gli altri voli.",5)}F=null;S.att=0;m.g.visible=false;S.riposo=25};
 S.salta=()=>{if(S.su&&F.s>900)arriva();return true};
 // vero = il giocatore è a bordo
 S.passo=()=>{if(!S.su)return false;if(io.hp<=0){S.su=0;return false}const p=m.g.position;io.x=p.x;io.y=p.y;io.z=p.z;io.v=io.vy=0;L.cy+=ang(S.yaw-S.w);S.w=S.yaw;io.yaw=S.yaw;return true};
 S.tutto=dt=>{if(!F){if((S.riposo-=dt)<0&&scali.length>1){const a=Math.random()*scali.length|0,b=(a+1+(Math.random()*(scali.length-1)|0))%scali.length;S.parti(a,b,0)}return}
  if(F.t>0){F.t-=dt;return}const v=punto(F.R,F.s)[3];F.s+=v*dt;if(F.s>=F.R.n*F.R.D-3){posa(dt);arriva();return}posa(dt)}}
