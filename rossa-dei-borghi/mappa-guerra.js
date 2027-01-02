// La battaglia sulla mappa: i nemici sempre in rosso, i nostri in verde, le trincee in chiaro, e una freccia rossa che porta dal nemico più vicino.
export function creaMappaGuerra({L,io,pos,lite}){
 const ip=Math.hypot,ROSSO='#ff2020',VERDE='#3fe06a';let tv=0,vic=null;
 const nem=f=>f>=0&&L.al(f)!==L.al(io.fz),col=f=>nem(f)?ROSSO:VERDE;
 const lati=()=>(L.fronti||[]).filter(f=>L.fronteVivo?.(f)).map(f=>f.lati.find(s=>nem(s.fz))).filter(Boolean);
 const vicino=()=>{const ora=performance.now();if(ora-tv<400)return vic;tv=ora;vic=null;if(!L.guerra)return null;const p=pos();let bd=1e9;const v=(x,z)=>{const d=ip(x-p.x,z-p.z);if(d<bd){bd=d;vic={x,z,d}}};for(const k of L.es?.campo?.vicini?.car||[])if(!k.mor)v(k.x,k.z);for(const m of L.mezzi)if(!m.rott&&nem(m.fz))v(m.p.x,m.p.z);for(const n of L.omini)if(n.hp>0&&!n.via&&!n.in&&nem(n.fz))v(n.x,n.z);for(const m of L.es?.masse||[])if(nem(m.fz))for(const k of m.car)if(!k.mor)v(k.x,k.z);if(!vic){const K=L.es?.campo?.K||[];for(let i=0;i<K.length;i+=7)if(!K[i].mor)v(K[i].x,K[i].z)}if(!vic)for(const s of lati())v(s.x,s.z);return vic};
 // X,Z: dal mondo al foglio; s: punti del foglio per metro; R: raggio visibile attorno a cx,cz; u: grandezza di un punto
 const disegna=(g,X,Z,s,R,cx,cz,u,tutto)=>{if(!L.guerra)return;const dentro=(x,z,m=0)=>Math.abs(x-cx)<R+m&&Math.abs(z-cz)<R+m;
  // zone dei nemici: un campo rosso dietro ogni fronte
  for(const q of lati()){const W=(a,d)=>[X(q.x-q.uz*a-q.ux*d),Z(q.z+q.ux*a-q.uz*d)];g.fillStyle='rgba(255,40,40,.2)';g.beginPath();[[-330,10],[330,10],[330,430],[-330,430]].forEach(([a,d],i)=>g[i?'lineTo':'moveTo'](...W(a,d)));g.closePath();g.fill()}
  const t=Math.max(u*.8,20*s);g.fillStyle='rgba(63,224,106,.42)';g.beginPath();let n=0;for(const j of L.arm?.T?.values()||[])if(j.n>0&&dentro(j.x,j.z,20)&&n++<900)g.rect(X(j.x)-t/2,Z(j.z)-t/2,t,t);g.fill();
  // tutte le fortezze della linea: tre file di trincee, i cannoni e il castello che le segnala
  for(const f of L.fronti||[]){if(!L.fronteVivo?.(f))continue;const q=f.lati.find(z=>!nem(z.fz));if(!q)continue;const W=(a,d)=>[X(q.x-q.uz*a-q.ux*d),Z(q.z+q.ux*a-q.uz*d)];if(f!==L.fort?.fronte||!L.fort.stato.pronta){const w=lite?170:430;g.strokeStyle='#ffe9a8';g.lineWidth=Math.max(u*1.1,2.6*s);g.beginPath();for(const d of[6,52,94]){g.moveTo(...W(-w,d));g.lineTo(...W(w,d))}g.stroke();g.strokeStyle='#3fe06a';g.setLineDash([u*1.5,u*1.5]);g.beginPath();for(const d of[24,74,116,138]){g.moveTo(...W(-w,d));g.lineTo(...W(w,d))}g.stroke();g.setLineDash([])}}
  L.fort?.mappa?.(g,X,Z,s,u);
  const r=Math.max(u*(tutto?1.3:1.5),4*s),K=L.es?.campo?.K||[],P=[];for(const k of K)if(!k.mor&&dentro(k.x,k.z))P.push(k);const mx=tutto?4000:lite?350:800,st=Math.max(1,Math.ceil(P.length/mx));g.fillStyle=ROSSO;g.beginPath();for(let i=0;i<P.length;i+=st)g.rect(X(P[i].x)-r/2,Z(P[i].z)-r/2,r,r);for(const m of L.es?.masse||[])if(nem(m.fz)&&m!==L.es.campo?.vicini)for(const k of m.car)if(!k.mor&&dentro(k.x,k.z))g.rect(X(k.x)-r/2,Z(k.z)-r/2,r,r);g.fill();
  const giro=(x,z,c,q)=>{g.fillStyle='#000';g.beginPath();g.arc(X(x),Z(z),q+u*.45,0,7);g.fill();g.fillStyle=c;g.beginPath();g.arc(X(x),Z(z),q,0,7);g.fill()};
  for(const f of[0,1]){for(const m of L.mezzi)if(!m.rott&&m.fz>=0&&m.guida!==io&&(nem(m.fz)?1:0)===f&&dentro(m.p.x,m.p.z))giro(m.p.x,m.p.z,col(m.fz),u*1.9);for(const o of L.omini)if(o.fz>=0&&o!==io&&o.hp>0&&!o.via&&(nem(o.fz)?1:0)===f&&dentro(o.x,o.z))giro(o.x,o.z,col(o.fz),u*1.1)}};
 const fortezze=()=>L.guerra?(L.fronti||[]).filter(f=>L.fronteVivo?.(f)).map(f=>{const q=f.lati.find(z=>!nem(z.fz));return q&&{x:q.x-q.ux*72,z:q.z-q.uz*72,n:f.n}}).filter(Boolean):[];
 return{disegna,fortezze,vicino,nem,col}}
