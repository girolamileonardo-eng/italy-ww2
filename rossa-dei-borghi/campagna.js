// La campagna: cinque guerre, una più grande dell'altra. Si passa alla successiva vincendo.
// 1 Castel Sant'Elia contro Nepi e Civita · 2 Nepi accerchiata da tutti · 3 Nepi e Boniland · 4 tutti contro Castel Sant'Elia e Civita, dietro le trincee · 5 Nepi ci riprova e viene rasa al suolo
export const STADI={
 2:{nem:{carri:500,uomini:500},noi:{carri:400,uomini:1000},chi:'Nepi',tit:'NEPI SI RIBELLA!',cont:'CONTROFFENSIVA!',
  txt:'500 carri e 500 soldati chiusi in un cerchio di trincee intorno alla città. Civita è con noi, e gli alleati la attaccano da ogni confine: Santoria, Boniland, Leolandia, San Lorenzo.',vinta:'L\'armata di Nepi è distrutta, dopo una guerra durissima.',ostili:[]},
 3:{nem:{carri:700,uomini:2500},noi:{carri:500,uomini:1800},chi:'Nepi e Boniland',corto:'Nepi+Boniland',tit:'BONILAND PASSA CON NEPI!',cont:'CONTROFFENSIVA!',
  txt:'Il loro fronte abbraccia Nepi e Boniland, dai monti all\'aeroporto. 500 uomini partono da Castel Sant\'Elia, altri da San Lorenzo, Civita e Leolandia.',vinta:'Nepi e Boniland chiedono la resa.',ostili:['bon']},
 4:{nem:{carri:3000,uomini:4000},noi:{carri:2500,uomini:3000},chi:'Nepi e tutti gli alleati',corto:'Tutti gli altri',tit:'TUTTI CONTRO DI NOI!',cont:'LE TRINCEE HANNO TENUTO!',
  txt:'Santoria, Boniland, Leolandia, Oliland e Gugghiland sono passati con Nepi. Restano Castel Sant\'Elia, San Lorenzo e Civita: 3000 uomini nelle trincee lungo il confine.',vinta:'Castel Sant\'Elia e Civita Castellana hanno vinto contro tutti.',ostili:['bon','oli','leo','san','gug']},
 5:{nem:{carri:100,uomini:500},noi:{carri:4500,uomini:6000},chi:'Nepi',tit:'NEPI CI RIPROVA!',cont:'BOMBARDAMENTO SU NEPI!',
  txt:'500 uomini tentano di invadere Castel Sant\'Elia. Rispondono tutti: 6000 soldati e 4500 carri, da ogni paese del mondo. Di Nepi non resterà niente.',vinta:'Nepi è stata rasa al suolo: restano solo macerie e terra bruciata.',ostili:[]}};
export function creaCampagna(o){const{L,FZ,grafo,suolo,inside,territorio,libero2,CITTA,LEO,SAN,GUG,store}=o,ip=Math.hypot;
 L.stadio=Math.max(1,Math.min(5,store?.get('stadio',0)||0));
 const LG={nepi:{x:FZ[0].x,z:FZ[0].z},cse:{x:FZ[1].x,z:FZ[1].z},civ:{x:FZ[2].x,z:FZ[2].z},bon:CITTA.bon,oli:CITTA.oli,leo:LEO.citta,san:SAN,gug:GUG,aer:{x:-4680,z:1243},monti:{x:CITTA.bon.x-1500,z:CITTA.bon.z-700}};L.LG=LG;
 const slor=()=>({x:L.base?.x??-1780,z:L.base?.z??-520});
 // celle occupate dalle strade: niente trincee sull'asfalto
 let ST=null;const strada=(x,z)=>{if(!ST){ST=new Set();for(const e of grafo.e){if(e.sotto)continue;for(let i=1;i<e.p.length;i++){const a=e.p[i-1],b=e.p[i],l=ip(b[0]-a[0],b[1]-a[1]),n=Math.ceil(l/5);for(let k=0;k<=n;k++)ST.add(Math.floor((a[0]+(b[0]-a[0])*k/n)/7)+','+Math.floor((a[1]+(b[1]-a[1])*k/n)/7))}}}const i=Math.floor(x/7),j=Math.floor(z/7);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(ST.has((i+a)+','+(j+b)))return true;return false};
 const vicinaStrada=(x,z)=>{for(const n of grafo.n)if(Math.abs(n.x-x)<130&&Math.abs(n.z-z)<130&&n.e.some(e=>e.w>=4&&!e.cieca))return true;return false};
 // il confine: l'involucro dei territori, percorso a passi di 13 metri, con la direzione verso l'esterno
 const confine=E=>{const P=[];for(const e of E)for(let i=0;i<40;i++){const a=i/40*6.2832;P.push([e.x+Math.cos(a)*e.rx,e.z+Math.sin(a)*e.rz])}P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const g=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),A=[],B=[];for(const p of P){while(A.length>1&&g(A.at(-2),A.at(-1),p)<=0)A.pop();A.push(p)}for(const p of P.reverse()){while(B.length>1&&g(B.at(-2),B.at(-1),p)<=0)B.pop();B.push(p)}A.pop();B.pop();const H=A.concat(B),R=[];let av=0;
  for(let i=0;i<H.length;i++){const a=H[i],b=H[(i+1)%H.length],l=ip(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/l,tz=(b[1]-a[1])/l;for(;av<l;av+=13){const x=a[0]+tx*av,z=a[1]+tz*av;R.push({x,z,nx:tz,nz:-tx})}av-=l}return R};
 const el=(q,rx,rz)=>({x:q.x,z:q.z,rx,rz});
 const pezzo=(R,verso,dentro,fuori,n,presi)=>{let b=null,bs=-1e9;R.map(r=>[ip(r.x-verso.x,r.z-verso.z),r]).sort((a,b)=>a[0]-b[0]).slice(0,110).forEach(([d,r],k)=>{if(presi.some(f=>ip(f.cx-r.x,f.cz-r.z)<(R.length<400?270:430)))return;for(const D of[170,140]){const Q={x:r.x+r.nx*D,z:r.z+r.nz*D};if(!inside(Q.x+r.nx*90,Q.z+r.nz*90)||territorio(Q.x,Q.z)>=0&&territorio(Q.x,Q.z)!==fuori)continue;const a=suolo(r.x,r.z),c=suolo(Q.x,Q.z),m=suolo((r.x+Q.x)/2,(r.z+Q.z)/2);if(Math.abs(a-c)>30||m<Math.min(a,c)-16)continue;let v=0,w=0;for(const u of[-70,-40,-15,15,40,70]){if(libero2(r.x-r.nz*u,r.z+r.nx*u,2.6))v++;if(libero2(Q.x-r.nz*u,Q.z+r.nx*u,2.6))w++}if(v<3||w<3)continue;const s=(v+w)*2.2-k*.16-Math.abs(a-c)*.15+(vicinaStrada(Q.x,Q.z)?5:0)+(vicinaStrada(r.x,r.z)?3:0);if(s>bs){bs=s;b={r,Q}}}});
  if(!b)return null;const{r,Q}=b,I={fz:dentro,x:r.x,z:r.z,ux:r.nx,uz:r.nz},O={fz:fuori,x:Q.x,z:Q.z,ux:-r.nx,uz:-r.nz},N=L.al(dentro)===1?I:O,A=N===I?O:I;return{n,a:Math.atan2(-N.uz,N.ux),x:N.x-N.ux*16,z:N.z-N.uz*16,cx:(r.x+Q.x)/2,cz:(r.z+Q.z)/2,mio:1,on:0,fisso:dentro,lati:[N,A]}};
 const memo={};
 // prepara la guerra di questo stadio: confine, fronti e spedizioni
 const piano=st=>{if(memo[st])return memo[st];const F=[],M={confine:[],fronti:F,sped:[]},add=(R,v,d,f,n,id)=>{const q=pezzo(R,v,d,f,n,F);if(q){q.id=id;F.push(q)}},SL=slor();
  const porta=(a,n,id)=>{const f=L.frontiDi(a).find(f=>f.lati.some(s=>s.fz===0));if(f){f.n=n;f.id=id;F.push(f)}};
  if(st===5){const P=piano(2);return memo[5]=P}if(st===2||st===3){const R=M.confine=confine(st===2?[el(FZ[0],FZ[0].rx*1.12+40,FZ[0].rz*1.12+40)]:[el(FZ[0],FZ[0].rx*1.12+40,FZ[0].rz*1.12+40),el(CITTA.bon,CITTA.bon.R+190,CITTA.bon.R+190)]);M.fz=0;
   porta(1,'Castel Sant\'Elia – Nepi','cse');porta(2,'Civita Castellana – Nepi','civ');add(R,SL,0,1,'San Lorenzo','slo');add(R,LG.san,0,1,'Santoria','san');
   if(st===2){add(R,LG.bon,0,1,'Boniland','bon');add(R,LG.leo,0,1,'Leolandia','leo');add(R,LG.gug,0,1,'Gugghiland','gug')}
   else{add(R,LG.aer,0,1,'Aeroporto di Boniland','aer');add(R,CITTA.bon.porta?.c||LG.bon,0,1,'Sotto Boniland','sot');add(R,LG.monti,0,1,'Monti di Boniland','mon');add(R,LG.leo,0,1,'Leolandia','leo')}
   const a=id=>F.find(f=>f.id===id)?id:F[0]?.id,S=M.sped;S.push(['San Lorenzo',SL,1,a('cse')],['San Lorenzo, seconda colonna',SL,1,a('slo')],['San Lorenzo, terza colonna',SL,1,a('civ')],['Castel Sant\'Elia',LG.cse,1,a('cse')],['Civita Castellana',LG.civ,2,a('civ')],['Santoria',LG.san,1,a('san')],['Leolandia',LG.leo,1,a('leo')],['Oliland',LG.oli,1,a(st===2?'leo':'aer')],['Gugghiland',LG.gug,1,a(st===2?'gug':'cse')]);
   if(st===2)S.push(['Boniland',LG.bon,1,a('bon')]);else S.push(['Leolandia, seconda colonna',LG.leo,1,a('sot')],['Civita Castellana, seconda colonna',LG.civ,2,a('slo')]);
   M.nemici=[['Armata di Nepi',LG.nepi,'cse'],['Armata di Nepi',LG.nepi,'civ']];if(st===3)M.nemici.push(['Armata di Boniland',LG.bon,'slo'])}
  else{const R=M.confine=confine([el(FZ[1],FZ[1].rx*1.1+30,FZ[1].rz*1.1+30),el(SL,330,330),el(FZ[2],FZ[2].rx*1.1+30,FZ[2].rz*1.1+30)]);M.fz=1;
   porta(1,'Castel Sant\'Elia – Nepi','nepi');add(R,LG.san,1,0,'Santoria','san');add(R,LG.bon,1,0,'Boniland','bon');add(R,LG.leo,1,0,'Leolandia','leo');add(R,{x:(SL.x+FZ[2].x)/2,z:(SL.z+FZ[2].z)/2-900},1,0,'Trincee fra San Lorenzo e Civita','mez');add(R,LG.oli,2,0,'Oliland','oli');add(R,LG.gug,2,0,'Gugghiland','gug');add(R,{x:2200,z:900},1,0,'Trincee fra Castel Sant\'Elia e Civita','val');
   const a=id=>F.find(f=>f.id===id)?id:F[0]?.id;M.sped=[['Castel Sant\'Elia',LG.cse,1,a('nepi')],['San Lorenzo',SL,1,a('leo')],['San Lorenzo, seconda colonna',SL,1,a('bon')],['San Lorenzo, terza colonna',SL,1,a('mez')],['Castel Sant\'Elia, seconda colonna',LG.cse,1,a('san')],['Civita Castellana',LG.civ,2,a('oli')],['Civita Castellana, seconda colonna',LG.civ,2,a('gug')]];
   M.nemici=[['Armata di Nepi',LG.nepi,'cse'],['Armata di Santoria',LG.san,'cse'],['Armata di Boniland',LG.bon,'slo'],['Armata di Leolandia',LG.leo,'slo'],['Armata di Oliland',LG.oli,'civ'],['Armata di Gugghiland',LG.gug,'civ']]}
  return memo[st]=M};
 L.strada9=strada;
 return{piano,strada,
  // chi ha già Nepi occupata da una partita di prima riparte dalla rivolta
  inizio(){const st=!L.presidi[0]||!L.presidi[2]?1:Math.max(2,L.stadio);L.st=STADI[st]||null;L.nst=st;L.totale=st>1?1:0;L.ally2=L.totale;L.piano=L.totale?piano(st):null;return st},
  vinta(){if(L.nst<5)L.stadio=L.nst+1;if(L.nst===5)L.rasa?.concludi();store?.set('stadio',L.stadio)},
  dacapo(){L.stadio=1;store?.set('stadio',1);store?.set('raso',0);L.presidi.fill(0);store?.set('presidi',[0,0,0]);L.totale=L.ally2=0}}}
