// La scorta del Battaglione Barbarigo: 20 uomini del capo (gli altri 980 e i 500 carri sono in battaglione.js), invincibili come lui, che lo seguono dappertutto e gli coprono le spalle.
// A piedi camminano attorno a lui; se sale su un mezzo si dividono in gruppi e montano sullo stesso genere di mezzo: carro con carri, autoblindo con autoblindo, auto con auto, moto con moto.
export function creaPlotone(o){const{L,FZ,io,suolo,terra,mezzo,togli,posa,giraRuote,nuovo,metti,spingi,ran,pos,msg,suono,puff,vede,nemici,spara,pallottola,razzo,mare,C,lite,V3}=o;
 const N=20,ARMI=[2,2,4,2,3,2,5,2,4,2,2,3,2,4,2,5,2,2,4,2],lim=(v,a,b)=>Math.max(a,Math.min(b,v)),ang=a=>Math.atan2(Math.sin(a),Math.cos(a)),ip=Math.hypot;
 const CARRI=['p40','m15','sem','m13','l6','m11','l3'],AUTO=['suv','berl','fam','ammi','city','sport'],BARCHE=['motoscafo','gommone','offshore','motoscafo'];
 let U=[],G=[],on=0,capo=null,T=[],tot=0,H=[],th=0,chiuso=0,dir=0,fuoco=0,tmp=0,via=[],vecchi=[],scende=0;
 // colpirli non serve a niente: anche quando sono disegnati in sella o sul cassone restano su
 const duro=q=>Object.defineProperty(q,'giu',{get:()=>null,set(){},enumerable:true});
 const fam=m=>m.t=='carro'?(m.d.ruote?m.k:'carro'):m.t=='moto'?'moto':m.t=='eli'?'eli':m.t=='aereo'?'aereo':m.t=='barca'?'barca':m.t=='camion'?'camion':'auto';
 // quanti mezzi e quanti uomini su ognuno
 const fila=m=>{const f=fam(m),d=(a,n)=>{const r=a.slice(0,n);for(let i=0;r.length<n;i++)r.push(a[i%a.length]);return r},altri=a=>[...a.filter(k=>k!==m.k),m.k];
  if(f=='ab'||f=='as42')return d([m.k],lite?5:7);if(f=='carro')return d(['p40'],lite?5:7);if(f=='auto')return d(altri(AUTO).filter(k=>AUTO.includes(k)),5);if(f=='moto')return d(['moto'],lite?8:12);if(f=='camion')return['truppa','truppa'];
  if(f=='eli')return d(['elim'],lite?3:4);if(f=='aereo')return d([m.k],lite?2:3);return d(BARCHE,4)};
 const guida=()=>{const m=io.in||L.mgPass?.mezzo;return m&&!m.rott?m:null};
 const occupato=()=>!!(L.giu?.()||L.tram?.su||L.volo?.su||L.citta?.su||L.leo?.sc||L.leo?.giro||io.in?.bin||io.hp<=0);
 // ---- chi è il nemico adesso: i soldati in guerra, chi il capo ha attaccato, la polizia quando lo cerca
 const ostile=(q,ora)=>{if(q.plo||q===io||q===capo||q.mgAmico||q.guida===io||q.mgPilota)return false;if(q.odio>ora&&q.fz!==io.fz)return true;if(q.fz>=0)return q.fz!==io.fz&&(nemici(io.fz,q.fz)||L.ost[q.fz]>0);if(q.pol)return(L.pol?.st||0)>0;return q.rab>0};
 const cerca=()=>{const p=pos(),ora=performance.now();H=[];for(const n of L.omini)if(n.hp>0&&!n.via&&!n.in&&ip(n.x-p.x,n.z-p.z)<230&&ostile(n,ora))H.push(n);for(const m of L.mezzi)if(!m.rott&&ip(m.p.x-p.x,m.p.z-p.z)<300&&ostile(m,ora))H.push(m)};
 const px=q=>q.p?q.p.x:q.x,py=q=>q.p?q.p.y:q.y,pz=q=>q.p?q.p.z:q.z,vivo=q=>q&&!q.via&&!q.rott&&!(q.hp<=0);
 const mira=(x,y,z,max,anti)=>{let b=null,bd=max;for(const q of H){if(!vivo(q))continue;const d=ip(px(q)-x,pz(q)-z)*(q.p?(anti?.75:1.4):1)+(q.mir9||0);if(d<bd){bd=d;b=q}}return b};
 const linea=(x,y,z,q)=>vede({x,y,z},{x:px(q),y:py(q)+1.2,z:pz(q)});
 // ---- il sentiero lasciato dal capo: i mezzi ci passano sopra uno dietro l'altro
 const agg=(x,z,y)=>{const u=T[T.length-1];T.push({x,z,y,c:u?u.c+ip(x-u.x,z-u.z):0});tot=T[T.length-1].c;if(T.length>900&&tot-T[300].c>420)T.splice(0,250)};
 const punto=s=>{let a=0,b=T.length-1;if(b<1){const q=T[0];return{x:q.x,z:q.z,y:q.y,tx:Math.cos(dir),tz:-Math.sin(dir)}}if(s>=T[b].c)a=b-1;else if(s<=T[0].c)b=1;else while(b-a>1){const m=a+b>>1;T[m].c<=s?a=m:b=m}if(b-a>1)b=a+1;const A=T[a],B=T[b],l=B.c-A.c||1,u=lim((s-A.c)/l,0,1);return{x:A.x+(B.x-A.x)*u,z:A.z+(B.z-A.z)*u,y:A.y+(B.y-A.y)*u,tx:(B.x-A.x)/l,tz:(B.z-A.z)/l}};
 // dietro il mezzo del capo si cerca un tratto libero, per far comparire subito la fila
 const semina=m=>{T=[];tot=0;const acqua=m.t=='barca',R=acqua?3:1.7;let x=m.p.x,z=m.p.z,y=m.p.y,h=m.yaw+Math.PI;const P=[[x,z,y]];for(let i=0;i<80;i++){let ok=0;for(const a of[0,.22,-.22,.45,-.45,.75,-.75]){const X=x+Math.cos(h+a)*3,Z=z-Math.sin(h+a)*3;if(acqua){if(suolo(X,Z)>mare-1.3)continue}else{const g=terra(X,Z,y+1.2);if(Math.abs(g-y)>.95||spingi({x:X,z:Z},R,g+.5)||L.mezzi.some(q=>q!==m&&!q.plo&&!q.ai&&ip(q.p.x-X,q.p.z-Z)<q.L*.5+1.6))continue;y=g}x=X;z=Z;h+=a;P.push([x,z,y]);ok=1;break}if(!ok)break}for(const q of P.reverse())agg(...q)};
 const traccia=(m)=>{if(!T.length)return semina(m);const u=T[T.length-1],dx=m.p.x-u.x,dz=m.p.z-u.z,d=ip(dx,dz);if(d>60)return semina(m);if(d<1.4)return;const v=T[T.length-2];if(v&&T.length>3&&dx*(u.x-v.x)+dz*(u.z-v.z)<0&&ip(m.p.x-v.x,m.p.z-v.z)<d+2.5){T.pop();tot=v.c;return}agg(m.p.x,m.p.z,m.p.y)};
 // ---- uomini
 const posto=(q,r=.45)=>{spingi(q,r,terra(q.x,q.z,pos().y+1)+.5);return q};
 const nasce=(u,x,z,y,yaw)=>{const q=posto({x,z});let n=nuovo({fz:io.fz,arm:1,x:q.x,z:q.z,y:terra(q.x,q.z,y+1.2),yaw});n.plo=1;n.ar=u.ar;n.pt=10;n.ptf=io.fz;n.pf=Math.random();n.sc=.97+Math.random()*.07;n.u=u;
  if(!metti(n)){let b=null,bd=0;const p=pos();for(const w of L.omini)if(w!==io&&w.fz<0&&!w.soc&&!w.mgRemoto){const d=ip(w.x-p.x,w.z-p.z);if(d>bd){bd=d;b=w}}if(!b)return;b.via=1;if(!metti(n))return}u.n=n;u.su=0;u.lon=0};
 // riappare dietro la telecamera, mai davanti agli occhi
 const vicinoA=u=>{const p=pos(),a=(L.cy||0)+Math.PI+ran(-.9,.9),r=ran(7,13);nasce(u,p.x+Math.cos(a)*r,p.z-Math.sin(a)*r,p.y,L.cy||0)};
 const spari=n=>{if(n){n.via=1;n.plo=0}};
 const slot=(i,p,cb)=>{if(cb!==null){const a=cb+(i%2?1:-1)*(.38+(i>>1)*.27),r=i%4<2?4.6:7.4;return[p.x+Math.cos(a)*r,p.z-Math.sin(a)*r]}const riga=i/4|0,col=i%4-1.5,b=2.6+riga*1.9,l=col*1.75+(riga%2?.4:-.4),c=Math.cos(dir),s=-Math.sin(dir);return[p.x-c*b-s*l,p.z-s*b+c*l]};
 let cbt=null;
 const uomo=(n,dt)=>{const u=n.u;n.giu=0;n.kd=0;n.vx=n.vz=n.vy=0;n.fz=io.fz;n.ph+=n.v*dt*3.1;const p=pos();
  if(n.cong){n.cong-=dt;const d=ip(n.x-p.x,n.z-p.z);if(n.cong<=0||d>55){spari(n);return}n.mira=0;va(n,n.x+Math.cos(n.fy)*9,n.z-Math.sin(n.fy)*9,5.2,dt);return}
  if(!u||u.n!==n){spari(n);return}
  // chi deve salire corre al suo mezzo
  if(u.v&&!u.su){const m=u.v.m;if(m){u.ts=(u.ts||0)+dt;const d=ip(m.p.x-n.x,m.p.z-n.z);if(d<m.L*.5+1.3||u.ts>3.2||d>45){u.su=1;u.n=null;spari(n);return}n.mira=0;va(n,m.p.x,m.p.z,7.5,dt);return}if(ip(p.x-n.x,p.z-n.z)>28){u.su=1;u.n=null;spari(n);return}}
  // mira e fuoco
  u.t-=dt;if(u.t<=0){u.t=ran(.35,.7);u.tg=mira(n.x,n.y,n.z,95);u.ved=u.tg&&linea(n.x,n.y+1.5,n.z,u.tg)}const q=vivo(u.tg)?u.tg:null;let gira=null;
  if(q&&u.ved){const dx=px(q)-n.x,dz=pz(q)-n.z,d=ip(dx,dz),Y=py(q)+1.15;gira=Math.atan2(-dz,dx);n.mira=Math.min(1,n.mira+dt*5);n.pit=Math.atan2(Y-n.y-1.45,d);n.ric-=dt;if(n.ric<=0&&n.mira>.8&&Math.abs(ang(gira-n.yaw))<.25){const c=Math.cos(n.yaw),s=-Math.sin(n.yaw),O=V3(n.x+c*.95,n.y+1.45,n.z+s*.95),e=n.ar==4?.008:.03,D=V3(px(q)-O.x+ran(-e,e)*d,Y-O.y+ran(-e,e)*d,pz(q)-O.z+ran(-e,e)*d).normalize();
    if(n.ar==5){if(d>9){n.ric=ran(3.5,5.5);razzo(O,D.multiplyScalar(75),3.6,90,n,n);suono('cannone',ip(O.x-C.position.x,O.z-C.position.z),3)}else n.ric=.5}
    else{n.raf=(n.raf||0)+1;const dan=n.ar==4?38:n.ar==3?26:11;n.ric=n.ar==4?ran(1.1,1.7):n.ar==3?ran(.8,1.1):n.raf%5?.12:ran(.6,1.3);pallottola(O,D,120,dan,n,n);puff(O.x,O.y,O.z,{T:.06,s:.25,s2:.4,c:[1,.8,.4],a:1,add:1});suono('colpo',ip(O.x-C.position.x,O.z-C.position.z),1)}}}
  else n.mira=Math.max(0,n.mira-dt*2);
  if(chiuso){n.v=0;suolo9(n,dt);return}
  const[X,Z]=slot(u.i,p,cbt),d=ip(X-n.x,Z-n.z),dp=ip(p.x-n.x,p.z-n.z);u.fer=d<(u.fer?1.7:.55);
  if(d>13||Math.abs(p.y-n.y)>7)u.lon=(u.lon||0)+dt;else u.lon=0;
  if(dp>75||u.lon>6){const c=Math.cos(L.cy),s=-Math.sin(L.cy),dav=(n.x-C.position.x)*c+(n.z-C.position.z)*s>0;if(dp>45||!dav||u.lon>14){spari(n);u.n=null;if(u.lon<14||p.y<suolo(p.x,p.z)+30)vicinoA(u);return}}
  if(u.fer){n.v=0;if(gira===null){const w=cbt!==null?Math.atan2(-(n.z-p.z),n.x-p.x):dir;n.yaw+=ang(w-n.yaw)*Math.min(1,dt*3)}}else va(n,X,Z,Math.min(d>5?9:5,1.1+d*1.5),dt,gira!==null);
  if(gira!==null)n.yaw+=ang(gira-n.yaw)*Math.min(1,dt*10);suolo9(n,dt)};
 const suolo9=(n,dt)=>{const g=terra(n.x,n.z,n.y+.6);n.y+=(g-n.y)*Math.min(1,dt*14)};
 const va=(n,X,Z,v,dt,solo)=>{const dx=X-n.x,dz=Z-n.z,d=ip(dx,dz)||1;n.v=v;v=Math.min(v,d/dt);let tx=dx/d,tz=dz/d;if(n.gir9>0){n.gir9-=dt;const a=n.lat>0?1.25:-1.25,c=Math.cos(a),s=Math.sin(a);[tx,tz]=[tx*c-tz*s,tx*s+tz*c]}const x0=n.x,z0=n.z;n.x+=tx*v*dt;n.z+=tz*v*dt;const h=spingi(n,.35,n.y+.3);if(h&&ip(n.x-x0,n.z-z0)<v*dt*.45&&!(n.gir9>0)){n.gir9=ran(.5,1.1);n.lat=Math.random()<.5?1:-1}if(!solo)n.yaw+=ang(Math.atan2(-tz,tx)-n.yaw)*Math.min(1,dt*9);suolo9(n,dt)};
 // ---- mezzi
 const lascia=v=>{const m=v.m;v.m=null;if(!m||!m.plo)return;m.plo=0;m.ai=null;m.su9=null;m.pil=null;m.v=0;vecchi.push(m);while(vecchi.length>9){const w=vecchi.shift();if(L.mezzi.includes(w)&&w.guida!==io&&!w.mio)togli(w)}};
 const LU={carro:5.6,ab:5.2,as42:5.2,auto:4.5,moto:2.2,camion:7,barca:8};
 const crea=(v,x,z,y,yaw)=>{const m=mezzo(v.k,x,z,yaw,{fz:io.fz,ai:{plo:v}});m.plo=1;m.p.y=y;m.v=0;m.tor=0;m.alz=0;v.m=m;v.v=0;v.x=x;v.z=z;m.g.rotation.set(0,yaw,0);if(m.t=='moto')m.pil=duro({t:10,c:0x4a4f35});if(v.k=='truppa')m.su9=L.uominiSu(10).map(duro);return m};
 const sale=m=>{const f=fam(m),K=fila(m),riprendi=capo9===m&&T.length&&ip(T[T.length-1].x-m.p.x,T[T.length-1].z-m.p.z)<14;for(const u of U){u.v=null;u.ts=0}
  const pro=G.filter(v=>v.m&&v.f===f&&L.mezzi.includes(v.m)&&v.m!==m&&ip(v.m.p.x-m.p.x,v.m.p.z-m.p.z)<90);for(const v of G)if(!pro.includes(v))lascia(v);
  if(!riprendi&&f!='eli'&&f!='aereo')semina(m);const nu=[];for(const v of pro.slice(0,K.length)){nu.push(v);const i=K.indexOf(v.k);K.splice(i<0?0:i,1)}for(const v of pro.slice(nu.length))lascia(v);
  const p=riprendi?null:1;G=nu.concat(K.map(k=>({k,f,m:null,s:0,v:0,lat:0,lt:0,ox:0,oz:0,att:0,t:ran(0,.5)})));
  if(p)for(const v of nu){v.ri=1;v.lat=v.lt=0}
  // a gruppi: tre o quattro per mezzo
  let i=0;for(const u of U){u.v=G[i++%G.length];if(!u.n)u.su=1}
  capo9=m};
 let capo9=null;
 const scendi=()=>{scende=0;let i=0;for(const u of U){const v=u.v,m=v?.m;u.v=null;if(!u.su||u.n)continue;u.su=0;i++;if(m&&(m.t=='eli'||m.t=='aereo'?m.p.y<terra(m.p.x,m.p.z)+2:true)&&m.t!='barca'){const l=i%2?1:-1,a=ran(-.4,.4)*m.L;nasce(u,m.p.x+Math.cos(m.yaw)*a-Math.sin(m.yaw)*l*(m.W/2+.9),m.p.z-Math.sin(m.yaw)*a-Math.cos(m.yaw)*l*(m.W/2+.9),m.p.y,m.yaw)}else vicinoA(u)}for(const v of G)if(v.m){if(v.m.pil)v.m.pil=null;v.m.su9=null;v.m.v=0;v.v=0}};
 const spara9=(v,m,dt)=>{m.ric=Math.max(0,(m.ric||0)-dt);v.t-=dt;const aria=v.f=='eli'||v.f=='aereo',R=m.t=='carro'?230:aria?280:120;if(v.t<=0){v.t=ran(.5,.9);v.tg=mira(m.p.x,m.p.y,m.p.z,R,m.t=='carro'||aria);v.ved=v.tg&&linea(m.p.x,m.p.y+2,m.p.z,v.tg);v.mf=0}
  const q=vivo(v.tg)?v.tg:null;if(!q){if(m.torre)m.tor-=m.tor*Math.min(1,dt);return}const x=px(q),z=pz(q),y=py(q)+1.1,dx=x-m.p.x,dz=z-m.p.z,d=ip(dx,dz),w=Math.atan2(-dz,dx);
  if(m.torre){if(m.d.fisso){if(Math.abs(v.v)<.8)m.yaw+=lim(ang(w-m.yaw),-dt*.7,dt*.7);m.tor=lim(ang(w-m.yaw),-.25,.25)}else m.tor+=lim(ang(w-m.yaw-m.tor),-dt*1.6,dt*1.6);m.alz=lim(Math.atan2(y-m.p.y-2+(m.d.r>3?d*d*4/(2*190*190):d*d*4/(2*240*240)),d)-m.pitch*Math.cos(m.tor),-.2,.45);if(v.ved&&m.ric<=0&&Math.abs(ang(w-m.yaw-m.tor))<.04){v.mi=(v.mi||0)+dt;if(v.mi>.35){v.mi=0;spara(m,m)}}return}
  if(!v.ved||m.ric>0)return;const nx=dx/d,nz=dz/d;if(v.f=='eli'){m.ric=ran(1.3,2.2);v.la=-(v.la||1);const c=Math.cos(m.yaw),s=-Math.sin(m.yaw),O=V3(m.p.x+c*1.6-s*1.75*v.la,m.p.y+.9,m.p.z+s*1.6+c*1.75*v.la),D=V3(x-O.x+ran(-1.5,1.5),y-O.y,z-O.z+ran(-1.5,1.5)).normalize();razzo(O,D.multiplyScalar(120),4.5,100,m,m);suono('cannone',ip(O.x-C.position.x,O.z-C.position.z),3);return}
  v.raf=(v.raf||0)+1;m.ric=v.raf%6?.1:ran(.5,1.1);const O=V3(m.p.x+nx*(m.W*.5+.5),m.p.y+Math.min(m.H*.8,1.5)+(aria?-.6:0),m.p.z+nz*(m.W*.5+.5)),e=aria?.02:.03,D=V3(x-O.x+ran(-e,e)*d,y-O.y+ran(-e,e)*d,z-O.z+ran(-e,e)*d).normalize();pallottola(O,D,R+10,aria?16:12,m,m);puff(O.x,O.y,O.z,{T:.06,s:.25,s2:.45,c:[1,.8,.4],a:1,add:1});suono('colpo',ip(O.x-C.position.x,O.z-C.position.z),1)};
 const investi=(m,v,dt)=>{const c=Math.cos(m.yaw),s=-Math.sin(m.yaw),V=Math.abs(v);for(const n of L.omini){if(n===io||n.plo||n.hp<=0||n.via||n.in||n.mgRemoto||Math.abs(n.y-m.p.y)>3)continue;const dx=n.x-m.p.x,dz=n.z-m.p.z,u=dx*c+dz*s,w=-dx*s+dz*c;if(Math.abs(u)>m.L/2+3+V*.9||Math.abs(w)>m.W/2+.9)continue;if(H.includes(n)){if(V>3&&Math.abs(u)<m.L/2+.3&&Math.abs(w)<m.W/2+.2){L.ferisci9(n,V*14,m);n.vy=3}}else{const q=(w<0?-1:1)*7*dt;n.x-=s*q;n.z+=c*q}}};
 // posti in combattimento: i carri si aprono a ventaglio accanto al capo
 const VEN=[[-8,3],[8,3],[-16,9],[16,9],[-8,14],[8,14],[0,20]];
 let coda=0;const terraMezzi=(m,dt)=>{const vL=m?m.v||0:0,batt=H.length&&(!m||Math.abs(vL)<4);let acc=m?m.L/2+(m.t=='carro'?7:0):3,vv=0;/* il primo carro lascia spazio alla telecamera */for(let j=0;j<G.length;j++){const v=G[j],q=v.m;const l=q?q.L:LU[v.f]||5;acc+=l/2+2.6+Math.min(13,Math.abs(vL)*.32);let st=tot-acc;acc+=l/2;
   if(!q){if(!m)continue;v.att+=dt;if(st<T[0].c)continue;const p=punto(st),o=L.mezzi.find(a=>a!==m&&ip(a.p.x-p.x,a.p.z-p.z)<l*.5+a.L*.45);if(o&&!(v.att>3&&o.ai&&o.fz<0&&!o.pol&&!o.soc)&&!vecchi.includes(o))continue;if(o)togli(o);crea(v,p.x,p.z,p.y,Math.atan2(-p.tz,p.tx));v.s=st;v.v=lim(vL,0,40);continue}
   if(q.guida===io||!L.mezzi.includes(q)){if(q.guida===io){q.plo=0;q.ai=null;q.su9=null;q.pil=null}v.m=null;continue}
   if(v.ri){const p=punto(st);v.s=st;v.ox=q.p.x-p.x;v.oz=q.p.z-p.z;v.ri=0}
   let lt=0;if(batt&&(v.f=='carro'||v.f=='ab'||v.f=='as42')&&VEN[j]){v.tv=(v.tv||0)-dt;if(v.tv<=0){v.tv=1.2;const[a,b]=VEN[j],B=(m?m.L/2:2)+b,p=punto(tot-B),x=p.x-p.tz*a,z=p.z+p.tx*a,g=terra(x,z,p.y+1.5);v.ok=v.ban>performance.now()?0:Math.abs(g-p.y)<2.2&&!spingi({x,z},q.W*.5+.5,g+.5)&&!spingi({x:p.x-p.tz*a*.5,z:p.z+p.tx*a*.5},q.W*.5+.3,g+.5)&&!L.mezzi.some(w=>w!==q&&!w.plo&&ip(w.p.x-x,w.p.z-z)<w.L*.5+2.5)}if(v.ok){lt=VEN[j][0];st=tot-(m?m.L/2:2)-VEN[j][1]}}
   if(!m){if(!batt||!v.ok)st=v.s}
   const e=st-v.s,vt=Math.abs(e)<.25&&Math.abs(vL)<.3?0:lim((m?vL:0)+e*1.1,-7,m?Math.max(10,Math.abs(vL)*1.35+6):6);v.v+=lim(vt-v.v,-22*dt,16*dt);v.s=Math.max(T[0].c,v.s+v.v*dt);v.lat+=lim(lt-v.lat,-3.2*dt,3.2*dt);const of=ip(v.ox,v.oz);if(of){const k=Math.max(0,of-7*dt)/of;v.ox*=k;v.oz*=k}
   const p=punto(v.s),x0=q.p.x,z0=q.p.z,D={x:p.x-p.tz*v.lat+v.ox,z:p.z+p.tx*v.lat+v.oz};if(Math.abs(v.lat)>1.5&&spingi(D,q.W*.5,q.p.y+.5)){v.ban=performance.now()+6e3;v.ok=0}q.p.x=D.x;q.p.z=D.z;const dx=q.p.x-x0,dz=q.p.z-z0,mv=ip(dx,dz);
   if(mv>dt*.5){let w=Math.abs(v.lat)<.2&&!of?Math.atan2(-p.tz,p.tx):Math.atan2(-dz,dx);if(dx*Math.cos(q.yaw)-dz*Math.sin(q.yaw)<0&&!(Math.abs(v.lat)<.2&&!of))w+=Math.PI;const a=ang(w-q.yaw);q.yaw+=a*Math.min(1,dt*(3+Math.abs(v.v)*.5));q.st=lim(a,-.5,.5)}else q.st=0;q.v=v.v;
   if(Math.abs(v.lat)>1){if(Math.abs(terra(q.p.x,q.p.z,p.y+1.5)-p.y)>2.6){v.ban=performance.now()+8e3;v.ok=0;v.lat-=lim(v.lat,-6*dt,6*dt)}}else if(v.f!='barca'){/* sul sentiero si rimette a posto solo dove c'è davvero un piano: da un dirupo si cade */const g9=terra(q.p.x,q.p.z,p.y+1.5);if(Math.abs(g9-p.y)<1.6&&(q.p.y<g9-.8||q.p.y>g9+6)||q.p.y<suolo(q.p.x,q.p.z)-.8&&g9-p.y<1.6)q.p.y=g9}q.slx=q.slz=0;posa(q,dt);giraRuote(q,mv*Math.sign(v.v||1),q.st);if(q.due)q.g.rotation.x=q.roll-lim((q.st||0)*Math.abs(v.v)*.12,-.6,.6);if(Math.abs(v.v)>1&&v.f!='barca')investi(q,v.v,dt);spara9(v,q,dt)}coda=acc};
 const ariaMezzi=(m,dt)=>{const el=G[0]?.f=='eli';if(m){v0.x=Math.cos(m.yaw)*m.v;v0.z=-Math.sin(m.yaw)*m.v;v0.y=m.vy||0}else v0.x=v0.y=v0.z=0;const R=m||{p:pos(),yaw:dir,ter:0,L:12,W:12},su=m?m.p.y>m.ter+1.6:false,c=Math.cos(R.yaw),s=-Math.sin(R.yaw);
  G.forEach((v,j)=>{const l=(j%2?1:-1)*((j>>1)+1),b=el?(j>>1)*13+11:((j>>1)+1)*(R.L*1.25+6),w=el?l*13:(j%2?1:-1)*(R.W*.9+4)*((j>>1)+1),X=R.p.x-c*b-s*w,Z=R.p.z-s*b+c*w;let q=v.m;
   if(!q){if(!m)return;const lib=!spingi({x:X,z:Z},el?4:6,terra(X,Z,m.p.y+2)+.5)&&Math.abs(suolo(X,Z)-suolo(m.p.x,m.p.z))<3;if(su||!lib)q=crea(v,X-c*50,Z-s*50,Math.max(m.p.y+(su?0:28),terra(X-c*50,Z-s*50)+22),m.yaw);else q=crea(v,X,Z,terra(X,Z),m.yaw);q.vx=v0.x;q.vz=v0.z;q.vy=0;q.gir=.3}
   if(q.guida===io||!L.mezzi.includes(q)){if(q.guida===io){q.plo=0;q.ai=null}v.m=null;return}
   const g=terra(q.p.x,q.p.z);if(!m){v.tx??=q.p.x;v.tz??=q.p.z}else{v.tx=X;v.tz=Z}
   const tx=v.tx,tz=v.tz,gt=terra(tx,tz),scendeQ=!su&&ip(q.p.x-tx,q.p.z-tz)<9,lib=scendeQ&&(v.lb??=!spingi({x:tx,z:tz},el?3.4:5,suolo(tx,tz)+.5))||!m&&scendeQ;if(su)v.lb=undefined;
   const ty=su?Math.max(R.p.y+(j%2?1.5:3),gt+9,g+(el?7:0)):lib||!el?gt:gt+20,k=1.5,d=2.4;if(!el&&!su){// in pista: rullano dietro
     }
   const F=(p,t,ve,vl,a)=>lim((t-p)*k+(vl-ve)*d,-a,a),am=el?16:45;q.vx+=F(q.p.x,tx,q.vx,v0.x,am)*dt;q.vz+=F(q.p.z,tz,q.vz,v0.z,am)*dt;q.vy+=F(q.p.y,ty,q.vy,su?v0.y:0,14)*dt;if(!su&&!lib&&el)q.vy=Math.max(q.vy,-6);q.p.x+=q.vx*dt;q.p.z+=q.vz*dt;q.p.y+=q.vy*dt;
   const h=terra(q.p.x,q.p.z,q.p.y+2.5);if(q.p.y<h){q.p.y=h;q.vy=Math.max(0,q.vy)}q.ter=h;const terraF=q.p.y<h+.15,V=ip(q.vx,q.vz);
   const yw=m&&V>4?Math.atan2(-q.vz,q.vx):R.yaw,a=ang((el&&V<14?R.yaw:yw)-q.yaw);if(!terraF||V>1)q.yaw+=a*Math.min(1,dt*2.5);q.v=V;const fermo=!su&&terraF&&V<.5;q.gir=lim((q.gir||0)+(fermo&&!m?-.25:.6)*dt,0,1);
   q.pin=(q.pin||0)+((terraF?0:el?-V*.0045:m?.pin||0)-(q.pin||0))*Math.min(1,dt*3);q.rin1=(q.rin1||0)+((terraF?0:el?lim(-a*.5,-.25,.25):m?.rin1||0)-(q.rin1||0))*Math.min(1,dt*3);q.g.rotation.set(q.rin1,q.yaw,q.pin);if(q.rot)q.rot.rotation.y+=q.gir*34*dt;if(q.cod)q.cod.rotation.z+=q.gir*40*dt;if(q.eli)q.eli.rotation.x+=(m?45:4)*dt;if(terraF&&!el)giraRuote(q,V*dt,0);if(!terraF||H.length)spara9(v,q,dt)})};
 const v0={x:0,y:0,z:0};
 // i mezzi lasciati spariscono appena non li guardi più, così non restano in mezzo alla strada
 const pulisci=()=>{const c=Math.cos(L.cy),s=-Math.sin(L.cy);for(let i=vecchi.length-1;i>=0;i--){const m=vecchi[i];if(!L.mezzi.includes(m)||m.mio||m.guida){vecchi.splice(i,1);continue}const dx=m.p.x-C.position.x,dz=m.p.z-C.position.z,d=ip(dx,dz);if(d>150||(dx*c+dz*s)<d*.35&&d>m.L*.6+3){togli(m);vecchi.splice(i,1)}}};
 const passo=dt=>{if(!on){if(vecchi.length&&(th-=dt)<=0){th=.5;pulisci()}if(!via.length)return}via=via.filter(n=>!n.via&&n.cong>0);if(!on)return;chiuso=occupato();th-=dt;if(th<=0){th=.25;cerca();fuoco=H.length?1:0;pulisci()}
  for(const v of G)if(v.m)v.m.fz=io.fz;
  if(chiuso)return;const p=pos();if(io.v>1&&!io.in)dir+=ang((io.vx9??io.yaw)-dir)*Math.min(1,dt*2.5);if(io.in)dir=io.in.yaw;
  // in combattimento i 20 si mettono a scudo dalla parte del nemico più vicino al capo
  tmp-=dt;if(tmp<=0){tmp=.6;const q=mira(p.x,p.y,p.z,95);const w=q?Math.atan2(-(pz(q)-p.z),px(q)-p.x):null;cbt=w===null?null:cbt===null||Math.abs(ang(w-cbt))>.5?w:cbt}
  const m=guida();if(m!==capo){const pr=capo;capo=m;if(m)sale(m);else{scende=.7;if(pr&&(pr.t=='eli'||pr.t=='aereo'))for(const v of G){v.tx=undefined;v.tz=undefined;v.lb=undefined;if(v.m){v.tx=v.m.p.x;v.tz=v.m.p.z}}}}
  if(!m&&scende>0&&(scende-=dt)<=0)scendi();
  if(!m&&G.length&&G.every(v=>!v.m||ip(v.m.p.x-p.x,v.m.p.z-p.z)>140)){for(const v of G)lascia(v);G=[]}
  if(G.length){if(G[0].f=='eli'||G[0].f=='aereo')ariaMezzi(m,dt);else{if(m)traccia(m);if(T.length)terraMezzi(m,dt)}}
  let na=0;for(const u of U){if(u.n&&(u.n.via||u.n.u!==u||!L.omini.includes(u.n)))u.n=null;if(!u.n&&!u.su&&!u.v&&!(scende>0)&&na<4){na++;vicinoA(u)}else if(!u.n&&!u.su&&u.v)u.su=1}
  for(let i=0;i<U.length;i++){const a=U[i].n;if(!a)continue;for(let j=i+1;j<U.length;j++){const b=U[j].n;if(!b)continue;const dx=b.x-a.x,dz=b.z-a.z,d=ip(dx,dz);if(d<.7&&d>.001){const f=(.7-d)*.5*Math.min(1,dt*8)/d;a.x-=dx*f;a.z-=dz*f;b.x+=dx*f;b.z+=dz*f}}const dx=a.x-p.x,dz=a.z-p.z,d=ip(dx,dz);if(!m&&d<1&&d>.001){const f=(1-d)*Math.min(1,dt*8)/d;a.x+=dx*f;a.z+=dz*f}}};
 // solo il capo può farli fuori, a freddo: nel mezzo di uno scontro i suoi colpi li attraversano
 const fine=()=>{if(!U.length&&!L.bat?.n){for(const v of G)lascia(v);G=[];on=0;capo=null;T=[];cbt=null;H=[];msg('Battaglione eliminato','Premi'+(o.mob?' Barbarigo':' B')+' per chiamarne un altro.',3)}};
 const colpito=(n,d)=>{if(H.length||L.guerra)return;n.hp-=d*1.5;n.col=.25;if(n.hp>0)return;n.plo=0;n.giu=.01;n.morto=0;n.mira=0;const u=n.u;n.u=null;U=U.filter(q=>q!==u);fine()};
 const mezzoColpito=(m,d)=>{if(H.length||L.guerra)return false;m.hp-=d;if(m.hp>0)return false;m.plo=0;m.su9=null;m.pil=null;const v=G.find(v=>v.m===m);if(v){U=U.filter(u=>!(u.v===v&&u.su));G=G.filter(q=>q!==v);for(const u of U)if(u.v===v)u.v=G.length?G[u.i%G.length]:null;fine()}return true};
 const congeda=()=>{on=0;L.bat?.congeda();for(const v of G)lascia(v);G=[];const p=pos();for(const u of U)if(u.n){const n=u.n;n.cong=ran(6,9);n.fy=Math.atan2(-(n.z-p.z),n.x-p.x)+ran(-.4,.4);n.u=null;via.push(n)}U=[];capo=null;T=[];cbt=null;H=[]};
 // tasto B: chiama, riunisce chi è rimasto indietro, oppure in pace congeda
 const chiama=()=>{if(occupato())return msg('Il Barbarigo ti aspetta fuori','Esci all\'aperto per chiamarlo.',3);suono('clacson',0,1);const n9=L.bat?.n||0;if(L.bat)L.bat.mancano9=L.bat.mancano;L.bat?.chiama();if(!on){on=1;dir=io.in?io.in.yaw:io.yaw||L.cy||0;U=Array.from({length:N},(_,i)=>({i,ar:ARMI[i],n:null,v:null,su:0,t:ran(0,.5),lon:0}));capo=null;capo9=null;if(guida())for(const u of U)u.su=1;th=0;return msg('Battaglione Barbarigo agli ordini!',guida()?'1000 uomini montano sui loro mezzi e 500 carri P26/40 ti seguono.':'1000 uomini e 500 carri P26/40 ti seguono ovunque. Se sali su un carro, ci montano anche loro: 1500 carri.',5)}
  if(U.length<N||n9<980||L.bat?.mancano9){const ci=new Set(U.map(u=>u.i)),m=guida();for(let i=0;i<N;i++)if(!ci.has(i))U.push({i,ar:ARMI[i],n:null,v:null,su:m?1:0,t:ran(0,.5),lon:0});if(m){capo=null;capo9=null}return msg('Rinforzi','Il Battaglione Barbarigo è di nuovo al completo: 1000 uomini e 500 carri.',2.5)}
  const p=pos(),lon=U.filter(u=>u.n?ip(u.n.x-p.x,u.n.z-p.z)>22:!u.su),mL=G.some(v=>v.m&&ip(v.m.p.x-p.x,v.m.p.z-p.z)>130);if(lon.length||mL||H.length||L.guerra){for(const u of lon){if(u.n&&!u.v){spari(u.n);u.n=null}}if(mL&&guida()){for(const v of G)lascia(v);G=[];capo=null;capo9=null}return L.bat?.riunisci(),msg('Barbarigo riunito','I tuoi 1000 uomini e i 500 carri sono con te.',2.5)}
  congeda();msg('Battaglione congedato','Premi di nuovo'+(o.mob?' Barbarigo':' B')+' quando ti serve.',3)};
 // viaggio rapido: gli uomini e i mezzi ricompaiono vicino all'arrivo
 const salta=()=>{if(!on)return;L.bat?.salta();for(const v of G)v.m=null;G=[];capo=null;capo9=null;T=[];for(const u of U){u.n=null;u.v=null;u.su=0}};
 return{colpito,mezzoColpito,get fuoco(){return H.length},passo,uomo,chiama,salta,congeda,get on(){return on},get U(){return U},get G(){return G},get H(){return H},get T(){return T},get tot(){return tot},get coda(){return coda},get cbt(){return cbt},get capo(){return capo},get chiuso(){return chiuso},punto,fam,ult9:null}}
