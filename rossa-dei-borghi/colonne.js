// Colonne degli alleati: in guerra ogni paese amico di Castel Sant'Elia manda due spedizioni, una al fronte di Nepi e una a quello di Civita.
// Marciano incolonnate sulle strade vere. Lontano dal giocatore sono solo un conto, vicino diventano mezzi veri che si vedono, combattono e si distruggono.
export function creaColonne(o){const{L,FZ,io,grafo,suolo,terra,territorio,mezzo,togli,posa,giraRuote,nuovo,metti,spingi,ran,pos,msg,bersaglio,C,lite,viaVicina,suE}=o;
 const CSE=1,VEL=13,PASSO=15,TETTO=lite?16:32,SOLD=10;
 // in testa un'autoblinda, poi soprattutto P26/40 e autoblindo, con i camion della truppa in mezzo
 const FILA=['ab','p40','p40','truppa','ab','p40','truppa','p40','ab','p40'],FILAB=['ab','p40','p40','truppa','p40','ab','truppa','p40','p40','ab','truppa','p40','sem','p40','truppa','ab'];
 // guerra totale: da San Lorenzo e dalle città alleate colonne più pesanti, da Nepi colonne di soli carri con un po' di truppa
 const FILAT=['p40','p40','ab','p40','truppa','p40','m15','truppa','p40','p40','truppa','sem','p40','truppa','p40','ab','truppa','p40'],FILAN=['p40','m15','p40','m13','truppa','p40','sem','p40','m13','truppa','p40','m15','p40','m13'],invaso=[0,0,0];let coda=[];
 const colonne=[];let attive=0,fatte=0,modo='',tn=0,tr=0,tc=0;L.colonne=colonne;
 const angolo=a=>Math.atan2(Math.sin(a),Math.cos(a)),lim=(v,a,b)=>Math.max(a,Math.min(b,v));
 // tutte le strade verso un fronte in un colpo solo, partendo dall'arrivo; si evitano i paesi nemici, i vicoli e gli archi bassi
 const strade=(f,i,s=f.lati.find(q=>q.fz===CSE))=>{const n0=f?f.lati.find(q=>q!==s):{x:1e9,z:1e9},ax=s.x-s.ux*30,az=s.z-s.uz*30;let A=null,bd=1e9;for(const n of grafo.n){if(!n.e.some(e=>e.w>=4&&!e.cieca))continue;const d=(n.x-ax)**2+(n.z-az)**2+((n.x-s.x)*s.ux+(n.z-s.z)*s.uz>12?1e5:0);if(d<bd){bd=d;A=n}}
  const costo=e=>{if(e.vietata)return 1e9;if(e.cc?.[i]!==undefined)return e.cc[i];const m=e.p[e.p.length>>1],t=territorio(m[0],m[1]);let k=e.w>=6?.8:e.w>=4?1.1:3.5;if(e.aut)k=.6;if(f&&(t===0||t===2&&!L.ally2))k*=7;if(Math.hypot(m[0]-n0.x,m[1]-n0.z)<150)k*=15;return(e.cc??={})[i]=e.l*k};
  const D=new Map([[A,0]]),P=new Map(),Q=[[0,A]],fatti=new Set();
  const su=x=>{let k=Q.push(x)-1;while(k){const j=k-1>>1;if(Q[j][0]<=Q[k][0])break;[Q[k],Q[j]]=[Q[j],Q[k]];k=j}},giu=()=>{const t=Q[0],u=Q.pop();if(Q.length){Q[0]=u;let k=0;for(;;){let j=2*k+1;if(j>=Q.length)break;if(j+1<Q.length&&Q[j+1][0]<Q[j][0])j++;if(Q[k][0]<=Q[j][0])break;[Q[k],Q[j]]=[Q[j],Q[k]];k=j}}return t};
  while(Q.length){const[d,n]=giu();if(fatti.has(n))continue;fatti.add(n);for(const e of n.e){const c=costo(e);if(c>=1e9)continue;const m=e.a===n?e.b:e.a,v=d+c;if(v<(D.get(m)??1e18)){D.set(m,v);P.set(m,[n,e]);su([v,m])}}}
  return{A,D,P}};
 const via=(S,l)=>{let b=null,bd=1e9;for(const n of S.D.keys()){const d=(n.x-l.x)**2+(n.z-l.z)**2;if(d<bd&&n.e.some(e=>e.w>=4)){bd=d;b=n}}const E=[];let n=b;while(n&&n!==S.A){const q=S.P.get(n);if(!q)return null;E.push([q[1],q[1].a===n?1:-1]);n=q[0]}return E};
 const prepara=()=>{fatte=1;const v=L.totale?'t'+L.nst:'g';if(v===modo)return;modo=v;coda=[];colonne.length=0;if(L.totale)return preparaT();for(const i of[0,2]){const f=(L.fronti||[]).find(f=>f.lati.some(s=>s.fz===i)&&f.lati.some(s=>s.fz===CSE));if(f)traccia(f,i,o.luoghi(),undefined,()=>({fz:CSE,i,nem:f.lati.find(s=>s.fz===i)}))}};
 const traccia=(f,i,luoghi,s,dati)=>{let S=null,vie=null;{
   for(let g=0;g<14;g++){S=strade(f,i,s);vie=luoghi.map(l=>via(S,l));let no=0;for(const E of vie)for(const[e]of E||[])if(!e.vietata&&!e.aut){const l=L.libera(e);if(l.h<3||l.w<2){e.vietata=1;no++}}if(!no)break}
   luoghi.forEach((l,k)=>{const E=vie[k];if(!E||E.length<2)return;const X=[],Z=[],W=[],A=[];for(const[e,d]of E){const p=d>0?e.p:[...e.p].reverse(),la=e.la??lim(e.w/4,.9,2.8);for(let j=X.length?1:0;j<p.length;j++){X.push(p[j][0]);Z.push(p[j][1]);W.push(e.w);A.push(la)}}
    // punti fitti e corsia di destra, con le curve smussate
    const x=[],z=[],w=[];for(let j=1;j<X.length;j++){const dx=X[j]-X[j-1],dz=Z[j]-Z[j-1],q=Math.hypot(dx,dz)||1e-6,n=Math.max(1,Math.round(q/3));for(let t=0;t<n;t++){const u=t/n,a=A[j];x.push(X[j-1]+dx*u-dz/q*a);z.push(Z[j-1]+dz*u+dx/q*a);w.push(W[j])}}
    for(let r=0;r<3;r++)for(let j=1;j<x.length-1;j++){x[j]=(x[j-1]+2*x[j]+x[j+1])/4;z[j]=(z[j-1]+2*z[j]+z[j+1])/4}
    const c=[0];for(let j=1;j<x.length;j++)c.push(c[j-1]+Math.hypot(x[j]-x[j-1],z[j]-z[j-1]));
    colonne.push({da:l.n,base:l.base,f,x,z,w,c,l:c[c.length-1],v:[],stato:'ferma',att:0,e:E[0][0],...dati(l)})})}};
 // le strade della guerra totale: le spedizioni previste dal piano, una destinazione alla volta per non bloccare il gioco
 const preparaT=()=>{const Z=L.piano;Z.fronti.forEach(f=>{const da=Z.sped.filter(s=>s[3]===f.id).map(([n,l,fz])=>({n,x:l.x,z:l.z,fz,base:/San Lorenzo/.test(n)}));if(da.length)coda.push(()=>traccia(f,'t'+L.nst+f.id,da,f.lati[0],l=>({fz:l.fz,i:0,a:'fronte '+f.n,nem:f.lati[1],fila:/^(San L|Civ|Cas)/.test(l.n)?FILAT:FILA})))});
  const D={cse:[L.casaF[1],1,FZ[1].n],civ:[L.casaF[2],2,FZ[2].n],slo:[{x:L.base?.x??-1780,z:L.base?.z??-520},1,'San Lorenzo']};for(const k in D){const da=Z.nemici.filter(n=>n[2]===k).map(([n,l])=>({n,x:l.x,z:l.z}));const[c,v,n]=D[k];if(da.length)coda.push(()=>traccia(null,'n'+k,da,{x:c.x,z:c.z,ux:0,uz:0},()=>({fz:0,i:0,a:n,nem:{x:c.x,z:c.z},verso:v,fila:FILAN})))}};
 const punto=(k,s)=>{s=lim(s,0,k.l-.01);let a=0,b=k.c.length-1;while(b-a>1){const m=a+b>>1;k.c[m]<=s?a=m:b=m}const q=k.c[b]-k.c[a]||1,u=(s-k.c[a])/q;return{x:k.x[a]+(k.x[b]-k.x[a])*u,z:k.z[a]+(k.z[b]-k.z[a])*u,tx:(k.x[b]-k.x[a])/q,tz:(k.z[b]-k.z[a])/q,w:k.w[a]}};
 const parte=k=>{const q=k.fila||(k.base?FILAB:FILA),n=q.length;k.v=q.map((t,j)=>({k,t,s:(k.i||L.totale&&/seconda|terza/.test(k.da)?/terza/.test(k.da)?-n*PASSO-40:-25:Math.min(k.l*.3,(n-1)*PASSO))-j*PASSO,v:0,m:null,fine:0,su:t=='truppa'?Array.from({length:SOLD},(_,a)=>({u:-3.3+(a>>1)*1.0,w:a%2?.55:-.55,f:Math.random(),y:ran(-.35,.35)})):null}));k.stato='marcia';k.vista=0;k.arr=0;k.T=(k.base?45:60)+(colonne.indexOf(k)*17)%80;if(k.fz===0)k.T=130};
 // la guerra è finita: chi è in marcia si ferma, chi è vicino a una strada si mette di pattuglia
 const ronda=m=>{let b=null,bd=26;for(const e of grafo.e){if(e.w<4.5||e.l<12||e.sotto||e.cieca||e.vietata)continue;for(let s=0;s<=e.l;s+=9){const p=L.suE(e,s,1),d=Math.hypot(p.x-m.p.x,p.z-m.p.z);if(d<bd){bd=d;b=[e,s,p]}}}m.sch=null;m.tor=m.tor||0;if(!b){m.ai={posto:1};return}const[e,s,p]=b,dir=p.tx*Math.cos(m.yaw)-p.tz*Math.sin(m.yaw)>=0?1:-1;m.v=Math.min(Math.abs(m.v),5);m.ai={e,s:dir>0?s:e.l-s,dir,sfila:1}};
 const congeda=f=>{for(const m of L.mezzi)if(L.al(m.fz)===CSE&&m.sch&&(!f||m.sch===f)&&!m.rott&&m.guida!==io){if(m.t=='camion')m.sch=null;else ronda(m)}for(const n of L.omini)if(n!==io&&L.al(n.fz)===CSE&&n.sch&&(!f||n.sch===f)&&n.hp>0){n.sch=null;n.meta=0;n.tg=null}};L.congeda=congeda;
 const ferma=k=>{for(const v of k.v){const m=vivo(v);if(m){if(m.fz===0)togli(m);else if(m.ai?.col)ronda(m);v.m=null}}k.v=[];k.stato='ferma'};
 const vivo=v=>{const m=v.m;if(!m)return null;if(m.rott||m.guida){v.fine=2;v.m=null;return null}if(!m.g.parent){v.m=null;return null}return m};
 // arrivo al fronte: i carri si aprono e attaccano, dai camion scende la truppa
 const arriva=v=>{const k=v.k,N=k.nem,m=vivo(v);if(v.fine)return;v.fine=1;k.arr++;if(m)m.v=Math.min(v.v,6);
  if(!L.mg?.ospite?.()&&!L.totale)L.perdite[k.i]+=v.su?4:3;if(k.fz===0){if(k.arr===1&&v.s>k.l-320)msg('IL NEMICO È ALLE PORTE!','La loro colonna è arrivata a '+k.a+'. Torna a difenderla.',6);if(!m){invaso[k.verso]=Math.min(60,invaso[k.verso]+(v.su?7:1));return}}if(!m)return;
  const meta=()=>[N.x+ran(-32,32),N.z+ran(-32,32)];if(!v.su){m.ai=k.fz===0?{posto:1}:{meta:meta(),att:0};m.sch=k.f}
  else{m.ai=null;const c=Math.cos(m.yaw),s=-Math.sin(m.yaw);v.su.forEach((q,a)=>{if(q.giu||q.via)return;const sg=a%2?1:-1,p={x:m.p.x+c*(q.u*1.5)-s*sg*2.4,z:m.p.z+s*(q.u*1.5)+c*sg*2.4};spingi(p,.45,suolo(p.x,p.z)+.5);metti(nuovo({fz:k.fz,arm:1,x:p.x,z:p.z,y:terra(p.x,p.z,m.p.y+1),yaw:m.yaw,meta:meta(),att:ran(0,1.5),sch:k.f}))});m.su9=null}
  v.m=null;if(k.arr===1&&k.fz!==0)msg('Arrivano i rinforzi!','La colonna di '+k.da+' è al '+(k.a||'fronte di '+FZ[k.i].n)+'.',4)};
 const muovi=(m,dt)=>{const v=m.ai.col;if(v.m!==m){m.ai=null;return}const k=v.k,p=punto(k,v.s),p2=punto(k,v.s+5),x0=m.p.x,z0=m.p.z;m.p.x=p.x;m.p.z=p.z;const w=Math.atan2(-(p.tz+p2.tz),p.tx+p2.tx),d=angolo(w-m.yaw);m.yaw+=d*Math.min(1,dt*6);m.st=lim(d,-.5,.5);m.v=v.v;m.tor=(m.tor||0)*(1-dt);posa(m,dt);giraRuote(m,Math.hypot(m.p.x-x0,m.p.z-z0),m.st)};
 const passo=dt=>{if(coda.length&&attive&&(tc-=dt)<=0){tc=.25;const n=colonne.length;coda.shift()();for(const k of colonne.slice(n))if(!L.arresi[k.i])parte(k)}const g=!!L.guerra;if(g&&!attive){prepara();attive=1;invaso.fill(0);for(const k of colonne)if(!L.arresi[k.i])parte(k)}else if(!g&&attive){attive=0;for(const k of colonne)ferma(k)}if(!attive)return;
  const P=pos();tn-=dt;const giro=tn<=0;if(giro)tn=.3;
  // un carro che combatte e scivola in una trincea torna sul terreno
  if(giro)for(const m of L.mezzi)if((m.sch||m.col9)&&m!==io.in&&!m.ai?.col&&!(m.cad&&!m.cad.fine)){const g=terra(m.p.x,m.p.z,m.p.y+1);if(g-m.p.y>1.1){m.p.y=g;m.vy=0;m.v=0}}let vivi=0,viviN=0;for(const k of colonne)for(const v of k.v)if(vivo(v))k.fz===0?viviN++:vivi++;if(giro)for(const m of L.mezzi)if(m.sch&&L.al(m.fz)===CSE&&m.fz>0&&!m.rott)vivi++;
  for(const k of colonne){if(L.arresi[k.i]){if(k.v.length)ferma(k);continue}
   if(k.stato=='attesa'){if((k.att-=dt)<=0)parte(k);continue}if(k.stato!='marcia')continue;
   const veri=k.v.some(v=>v.m);let vic=1e9;for(const v of k.v)if(!v.fine){const q=punto(k,v.s);vic=Math.min(vic,Math.hypot(q.x-P.x,q.z-P.z))}
   // lontano il viaggio è accelerato; entro 700 metri da te la colonna va già a passo di marcia, così non arriva mai di corsa
   const Vv=vic<700?VEL:Math.min(Math.max(VEL,k.l/k.T),VEL+(vic-700)*.7);let pre=null,resta=0;
   for(const v of k.v){if(v.fine)continue;resta++;const m=vivo(v);if(v.fine)continue;const p=punto(k,v.s);let vm=veri?lim(4+p.w*1.5,8,VEL):Vv;
    if(veri){const q=punto(k,v.s+13),cu=Math.abs(angolo(Math.atan2(q.tz,q.tx)-Math.atan2(p.tz,p.tx)));vm*=lim(1.25-cu*.75,.45,1);vm=Math.min(vm,Math.max(5,(k.l-v.s)*.09))}
    if(pre)vm=Math.min(vm*1.2,Math.max(0,pre.v+(pre.s-v.s-PASSO)*.9));
    if(m){let ost=null;const c=p.tx,s=p.tz,fr=(x,z,l,o)=>{const dx=x-p.x,dz=z-p.z,u=dx*c+dz*s,w=Math.abs(-dx*s+dz*c);if(u>0&&u<m.L/2+l+3+v.v*1.1&&w<2.1){const q=Math.max(0,(u-m.L/2-l-2)*1.1);if(q<vm){vm=q;ost=o}}};
     for(const a of L.mezzi)if(a!==m&&a!==v.ign&&a.ai?.col?.k!==k&&Math.abs(a.p.y-m.p.y)<4&&!(a.ai?.col&&Math.cos(a.yaw-m.yaw)<.5))fr(a.p.x,a.p.z,a.L/2,a);for(const n of L.omini)if(n.hp>0&&!n.in&&!n.via&&Math.abs(n.y-m.p.y)<4){
      // chi è a piedi in mezzo alla strada si fa da parte
      if(n!==io&&(n.fz===CSE||n.fz<0)){const dx=n.x-p.x,dz=n.z-p.z,u=dx*c+dz*s,w=-dx*s+dz*c;if(u>-2&&u<m.L/2+6+v.v*1.2&&Math.abs(w)<2.4){const q=(w<0?-1:1)*7*dt;n.x-=s*q;n.z+=c*q;continue}}
      fr(n.x,n.z,.3,n)}
     // chi intralcia la colonna: i rottami e le auto dei civili lasciano libera la strada, il giocatore no
     if(ost&&v.v<9){v.blo=(v.blo||0)+dt;if(ost.p&&ost!==io.in&&!ost.mio&&ost.guida!==io){const lon=Math.hypot(ost.p.x-P.x,ost.p.z-P.z)>60;if(v.blo>(lon?.5:2)){if((lon||ost.rott)&&!ost.pol&&!ost.soc&&!ost.ai?.col&&!ost.sch)togli(ost);else v.ign=ost;v.blo=0}}}else v.blo=0;
     if((k.l-v.s<300||k.fz===0)&&giro&&(bersaglio(m.p.x,m.p.y,m.p.z,k.fz,135,1)||v.blo>2.5&&k.l-v.s<300)){arriva(v);continue}}
    if(veri){v.v=Math.min(v.v,VEL*1.2);v.v+=lim(vm-v.v,-12*dt,3.5*dt)}else v.v=vm;v.s+=v.v*dt;pre=v;
    if(v.s>=k.l-6){arriva(v);continue}
    if(giro){const q=punto(k,v.s),d=Math.hypot(q.x-P.x,q.z-P.z);if(!v.m&&d<370&&L.mgCapoZona!==false&&(k.fz===0?viviN<(lite?8:14):vivi<TETTO+(L.totale?lite?4:8:0))&&v.s>=0&&!L.mezzi.some(a=>a.ai?.col?.k!==k&&Math.hypot(a.p.x-q.x,a.p.z-q.z)<7)){const a=mezzo(v.t,q.x,q.z,Math.atan2(-q.tz,q.tx),{fz:k.fz,ai:{col:v,e:k.e,s:0,dir:1}});a.col9=1;a.su9=v.su;v.m=a;v.v=Math.min(v.v,VEL);a.v=v.v;v.blo=0;k.fz===0?viviN++:vivi++}
     else if(v.m&&d>470){togli(v.m);v.m=null}
     if(v.m&&!k.vista&&d<110){k.vista=1;msg(k.fz===0?'Colonna nemica!':'Colonna di '+k.da,'Va '+(k.fz===0?'verso ':'al ')+(k.a||'fronte di '+FZ[k.i].n)+'.',4)}}}
   if(!resta){k.stato='attesa';k.att=k.fz===0?35:L.totale?70:50;k.v=[]}}
  };
 const truppa=tinta=>{const F=L.F;if(!F)return;const o=F.strati.truppa=[];for(const m of L.mezzi){const su=m.su9;if(!su||m.rott||m.guida||(m.p.x-C.position.x)**2+(m.p.z-C.position.z)**2>44000)continue;const q=m.g.quaternion;for(const s of su){if(s.via)continue;s.duro=m.fz===L.io.fz&&!!L.guerra;if(s.giu&&(s.giu.dura||150)>5){s.giu.dura=4;s.col=1}if(s.col&&!s.giu){s.via=1;continue}
   const t=o.length;o.push([10,0,0,0,m.yaw+s.y,F.riga(10,'fermo',s.f),tinta[m.fz]||tinta[1],1,0,0,s]);const V=V3t.set(s.u,1.18,s.w).applyQuaternion(q);o[t][1]=m.p.x+V.x;o[t][2]=m.p.y+V.y;o[t][3]=m.p.z+V.z}}};
 const V3t=C.position.clone();
 L.uominiSu=n=>Array.from({length:n},(_,a)=>({u:-3.3+(a>>1)*1.0,w:a%2?.55:-.55,f:Math.random(),y:ran(-.35,.35)}));
 const testa=k=>{const v=k.v.find(v=>!v.fine);return v&&k.stato=='marcia'?{...punto(k,v.s),s:v.s,vera:!!v.m}:null};
 // il richiamo: ripartono subito tutte le colonne già arrivate o in attesa
 const richiama=()=>{let n=0;for(const k of colonne)if(k.fz!==0&&!L.arresi[k.i]&&k.stato!=='marcia'){parte(k);n++}return n};
 // chi è entrato in paese mentre eri lontano: carri e fanti di Nepi nelle strade
 const dentro=(i,p,ns,nt)=>{if(i>=0&&!(invaso[i]>0)||L.arresi[0])return;const e=viaVicina(p.x,p.z,70,230,4);if(!e)return;const s=suE(e,ran(0,e.l),1);if(nt<(lite?4:7)&&L.libera(e).h>=3&&L.libera(e).w>=2&&!L.mezzi.some(m=>Math.hypot(m.p.x-s.x,m.p.z-s.z)<10)){mezzo(['p40','m13','m15'][Math.random()*3|0],s.x,s.z,Math.atan2(-s.tz,s.tx),{fz:0,ai:{posto:1}});if(i>=0)invaso[i]--}
  if(ns<(lite?10:20))for(let k=0;k<4;k++){const q={x:s.x+ran(-3,3),z:s.z+ran(-3,3)};spingi(q,.5,suolo(q.x,q.z)+.5);metti(nuovo({fz:0,arm:1,x:q.x,z:q.z,y:terra(q.x,q.z,suolo(q.x,q.z)+1),yaw:ran(0,6)}));if(i>=0)invaso[i]--}};
 return{passo,muovi,truppa,testa,punto,colonne,richiama,dentro,invaso,
  // un punto a lato della strada, poco avanti alla colonna, per vederla passare
  vedi:k=>{const t=testa(k);if(!t)return null;const p=punto(k,Math.min(k.l-20,t.s+110)),q={x:p.x-p.tz*7,z:p.z+p.tx*7};spingi(q,.6,suolo(q.x,q.z)+.5);return{x:q.x,z:q.z,a:Math.atan2(p.tz,-p.tx)}}}}
