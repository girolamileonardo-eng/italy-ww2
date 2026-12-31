// Carabinieri e polizia: collega il cervello degli inseguimenti (ext/chatgpt-ricercato.js) al gioco vero.
// Strade vere, pattuglie che si guidano e si rubano, stelle, arresto davanti alla caserma. Il gioco resta libero: tasto per spegnerla.
import * as THREE from 'three';
import {creaRicercato} from './ext/chatgpt-ricercato.js';
import {creaSirene} from './ext/chatgpt-sirene.js';
import {CITTA,SAN,LEO,GUG,AERO,AERO2,AERO3,AERO4,AERO5} from './geo.js';
const MOD={cc_berlina:'cc_berl',cc_suv:'cc_ab43',cc_utilitaria:'cc_city',cc_fuoristrada:'cc_ab43',cc_moto:'cc_berl',cc_furgone:'cc_ab43',cc_elicottero:'eli',ps_berlina:'polizia',ps_suv:'ps_suv',ps_moto:'polizia',ps_furgone:'ps_suv',ps_stradale:'polizia',ps_supersportiva:'polizia',ps_elicottero:'eli'};
// quanto pesa ogni cosa: le stelle salgono piano, una per volta, sommando i punti
const PESO={eccesso_velocita:.5,urto_auto:.5,urto_agente:1.2,furto_auto:.7,investimento:1.3,sparo:.6,esplosione:1.8,aggressione:.8,edificio_crollato:1.8},SOGLIA=[0,1,3.2,6.5,11,17];
export function creaPolizia({nuovo,metti,L,W,C,io,msg,mob,grafo,suE,spingi,suolo,terra,vede,territorio,mezzo,togli,posa,giraRuote,cella,audioA,puff,store}){
 // ---------- strade: punti ogni otto metri, per trovare subito la più vicina
 const GR=new Map(),kk=(x,z)=>Math.floor(x/40)*8192+Math.floor(z/40);
 for(const e of grafo.e){if(e.sotto||e.l<4||L.libera(e).muro)continue;for(let s=0;s<=e.l;s+=8){const p=suE(e,s,1);let a=GR.get(kk(p.x,p.z));if(!a)GR.set(kk(p.x,p.z),a=[]);a.push({x:p.x,z:p.z,e,s,yaw:Math.atan2(-p.tz,p.tx)})}}
 const punto=(x,z,R=6)=>{let b=null,bd=1e9;const i0=Math.floor(x/40),j0=Math.floor(z/40);for(let r=0;r<=R;r++){for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;const a=GR.get((i0+i)*8192+j0+j);if(a)for(const p of a){const d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;b=p}}}if(b&&bd<(r*40)**2)break}return b};
 const altro=(e,n)=>e.a===n?e.b:e.a;
 // cammino minimo fra due punti della rete
 const cerca=(A,B,max=1500)=>{if(A.e===B.e)return[[A,B]];const D=new Map(),P=new Map(),Q=[],fatti=new Set(),h=n=>Math.hypot(n.x-B.x,n.z-B.z),su=x=>{let i=Q.push(x)-1;while(i){const j=i-1>>1;if(Q[j][0]<=Q[i][0])break;[Q[i],Q[j]]=[Q[j],Q[i]];i=j}},giu=()=>{const t=Q[0],u=Q.pop();if(Q.length){Q[0]=u;let i=0;for(;;){let j=2*i+1;if(j>=Q.length)break;if(j+1<Q.length&&Q[j+1][0]<Q[j][0])j++;if(Q[i][0]<=Q[j][0])break;[Q[i],Q[j]]=[Q[j],Q[i]];i=j}}return t};
  for(const[n,d]of[[A.e.a,A.s],[A.e.b,A.e.l-A.s]])if(!(D.get(n)<=d)){D.set(n,d);su([d+h(n),n])}
  let meglio=null,mh=1e9,k=0;while(Q.length&&k++<max){const[,n]=giu();if(fatti.has(n))continue;fatti.add(n);if(h(n)<mh){mh=h(n);meglio=n}if(n===B.e.a||n===B.e.b){meglio=n;break}for(const e of n.e){if(e.sotto)continue;const m=altro(e,n),v=D.get(n)+e.l+(L.libera(e).muro?900:0);if(v<(D.get(m)??1e9)){D.set(m,v);P.set(m,[n,e]);su([v+h(m),m])}}}
  const R=[];let n=meglio;while(P.has(n)){const[p,e]=P.get(n);R.unshift([e,p]);n=p}return{da:n,R,fine:meglio}};
 const largo=e=>Math.min(1.5,Math.max(.4,e.w/4-.2)),tratto=(o,e,s0,s1)=>{const d=s1>=s0?1:-1,n=Math.max(1,Math.ceil(Math.abs(s1-s0)/7)),la=S.st>1?.35:largo(e);for(let i=1;i<=n;i++){const s=s0+(s1-s0)*i/n,p=suE(e,d>0?s:e.l-s,d);o.push({x:p.x-p.tz*la,z:p.z+p.tx*la})}};
 const S={st:0,on:store?.get('polizia',1)!==0,ref:null};
 const suVia=(x,z)=>{const p=punto(x,z,1);if(!p)return 9;let b=1e9;const P=p.e.p;for(let i=1;i<P.length;i++){const a=P[i-1],c=P[i],dx=c[0]-a[0],dz=c[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));b=Math.min(b,Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z))}return b};
 const rete={
  stradaVicina:(x,z)=>{const p=punto(x,z);return p&&{x:p.x,z:p.z,yaw:p.yaw}},
  percorso:(a,b)=>{const P=[],me=S.p;const A=punto(a.x,a.z),B=punto(b.x,b.z);if(!A||!B)return P;
   if(me&&Math.hypot(a.x-me.x,a.z-me.z)<48&&S.visto&&diritto(a,me))return[{x:me.x,z:me.z}];
   const r=cerca(A,B);if(Array.isArray(r))tratto(P,A.e,A.s,B.s);else{const primo=r.da===A.e.a;tratto(P,A.e,A.s,primo?0:A.e.l);for(const[e,n]of r.R)tratto(P,e,e.a===n?0:e.l,e.a===n?e.l:0);if(r.fine===B.e.a)tratto(P,B.e,0,B.s);else if(r.fine===B.e.b)tratto(P,B.e,B.e.l,B.s)}
   if(me&&S.visto&&Math.hypot(B.x-me.x,B.z-me.z)<40)P.push({x:me.x,z:me.z});return P},
  libero:(x,z)=>{if(S.p){const d=Math.hypot(x-S.p.x,z-S.p.z);if(d<(io.in?3.1:2))return false}const o={x,z};if(spingi(o,1,terra(x,z)+.5)&&suVia(x,z)>1.4)return false;for(const m of L.mezzi)if(!m.pol&&m!==io.in&&(m.fermo||m.rott)&&Math.abs(m.p.x-x)<2&&Math.abs(m.p.z-z)<2)return false;return true}};
 const diritto=(a,b)=>{const d=Math.hypot(a.x-b.x,a.z-b.z);for(let t=2;t<d-3;t+=2){const o={x:a.x+(b.x-a.x)*t/d,z:a.z+(b.z-a.z)*t/d};if(spingi(o,1.1,terra(o.x,o.z)+.5)||Math.abs(suolo(o.x+1,o.z)-suolo(o.x-1,o.z))>1.3)return false}return true};
 // ---------- sedi: le tre stazioni vere dei Carabinieri; la Polizia sta nelle città inventate e agli aeroporti
 const sedi=[],sede=(nome,corpo,x,z)=>{const p=punto(x,z,14);if(!p)return;let r=null;for(let d=3;d<16&&!r;d+=1.5)for(const s of[1,-1]){const X=p.x+Math.sin(p.yaw)*d*s,Z=p.z+Math.cos(p.yaw)*d*s;if(!spingi({x:X,z:Z},.8,terra(X,Z)+.4)&&Math.hypot(X-x,Z-z)<60+Math.hypot(p.x-x,p.z-z)){r={x:X,z:Z,s};break}}r??={x:p.x,z:p.z,s:1};sedi.push({nome,corpo,x:p.x,z:p.z,yaw:p.yaw,posti_auto:[{x:0,z:0},{x:9,z:0},{x:-9,z:0},{x:18,z:0}],rilascio:{x:0,z:0},fuori:r})};
 sede('stazione dei Carabinieri di Castel Sant\'Elia','carabinieri',-724,1706);sede('stazione dei Carabinieri di Nepi','carabinieri',-3076,3261);sede('compagnia dei Carabinieri di Civita Castellana','carabinieri',3113,-3291);
 const zone=[];for(const[n,o,R]of[['questura di Boniland',CITTA.bon,900],['commissariato di Oliland',CITTA.oli,850],['commissariato di Santoria',SAN,900],['commissariato di Leolandia',LEO.citta,700],['commissariato di Gugghiland',GUG,900]])if(o){zone.push({x:o.x,z:o.z,R});sede(n,'polizia',o.x+30,o.z+30)}
 for(const a of[AERO,AERO2,AERO3,AERO4,AERO5])if(a?.ok){zone.push({x:a.x,z:a.z,R:420});sede("posto di polizia dell'aeroporto",'polizia',a.x,a.z)}
 const corpoZona=(x,z)=>zone.some(c=>Math.hypot(c.x-x,c.z-z)<c.R)?'polizia':'carabinieri';
 const V=new THREE.Vector3(),visibile=(x,z,g)=>{const d=Math.hypot(x-g.x,z-g.z);if(d<130)return true;if(d>420)return false;const y=terra(x,z)+1.3;V.set(x-C.position.x,y-C.position.y,z-C.position.z);const l=V.length();V.divideScalar(l);C.getWorldDirection(D);if(V.dot(D)<.55)return false;return vede(C.position,{x,y,z})},D=new THREE.Vector3();
 const vedeU=(u,g)=>{const y=S.p.y+1.3;return vede({x:u.x,y:terra(u.x,u.z)+1.5,z:u.z},{x:g.x,y,z:g.z})};
 const crea=()=>creaRicercato({rete,caserme:sedi,seme:Date.now()&65535,opzioni:{corpoZona,visibile,vede:vedeU,raggio:7.5}});let R=crea();const UN=new Map();
 // ---------- reati: valgono solo se qualcuno vede
 const ult={},testimone=(x,z,r)=>{for(const u of UN.values())if(Math.hypot(u.p.x-x,u.p.z-z)<r*1.6)return true;for(const n of L.omini)if(n!==io&&n.hp>0&&!n.via&&Math.hypot(n.x-x,n.z-z)<r)return true;for(const m of L.mezzi)if(m.ai&&!m.rott&&Math.hypot(m.p.x-x,m.p.z-z)<r)return true;return false};
 let caldo=0;const reato=(t,x,z)=>{if(!S.on||S.trucco||L.guerra||performance.now()<(S.tregua||0)||L.capo||!L.pronto||L.fine>0)return;const n=performance.now();if(n-(ult[t]||-1e9)<3500)return;if(!testimone(x,z,t=='esplosione'||t=='edificio_crollato'?260:t=='sparo'?90:45))return;ult[t]=n;caldo+=PESO[t];const s=S.st;if(s<5&&caldo>=SOGLIA[s+1]){caldo=Math.min(caldo,SOGLIA[s+1]+.6);R.livello(s+1,{x,z})}else if(s)R.livello(s,{x,z});else if(n-(S.avv||-1e9)>20000){S.avv=n;msg('Ti hanno visto','Per ora lasciano correre: non esagerare.',3)}};
 // ---------- scritte e stelle sullo schermo
 const el=document.createElement('div');el.id='lst';el.innerHTML='<b></b><i></i>';document.getElementById('lib').append(el);const sty=document.createElement('style');sty.textContent='#lst{right:max(18px,env(safe-area-inset-right));top:104px;text-align:right;font-size:15px;opacity:0;transition:opacity .3s}#lst.si{opacity:1}#lst b{display:block;font-size:30px;letter-spacing:3px;line-height:1;color:#ffd34d}#lst b s{color:#ffffff40;text-decoration:none}#lst.no b{animation:lst 1s steps(2) infinite}#lst i{font-style:normal}@keyframes lst{50%{opacity:.35}}';document.head.append(sty);
 let hud='';const mostra=(s)=>{const t=s.stelle?'★'.repeat(s.stelle)+'<s>'+'★'.repeat(5-s.stelle)+'</s>|'+(s.visto?'Ti hanno visto':'Ti cercano'):'';if(t===hud)return;hud=t;const[a,b]=t.split('|');el.className=(s.stelle?'si':'')+(s.visto?'':' no');if(t){el.children[0].innerHTML=a;el.children[1].textContent=b}};
 let SI=null;const sirene=()=>{const A=audioA();if(!A)return null;if(!SI)try{SI=creaSirene(A.c,A.m)}catch{SI=0}return SI};
 const chi=c=>c=='polizia'?'La polizia':'I carabinieri';
 const eventi=E=>{for(const e of E){if(e.tipo=='stella_su'){if(e.stelle==1)msg(chi(corpoZona(io.x,io.z))+(corpoZona(io.x,io.z)=='polizia'?' ti cerca':' ti cercano'),'Fermati per una multa, oppure scappa e nasconditi.',4)}
   else if(e.tipo=='multa'){io.soldi=Math.max(0,io.soldi-e.multa);msg('Controllo concluso',e.multa?'Hai pagato una multa di '+e.multa+' €.':'Te la cavi con un avvertimento.',4);S.pace=8}
   else if(e.tipo=='arrestato'){io.soldi=Math.max(0,io.soldi-e.multa);let b=null,bd=1e9;for(const s of sedi){const d=Math.hypot(s.x-io.x,s.z-io.z);if(d<bd){bd=d;b=s}}for(const[id,m]of UN){togli(m);UN.delete(id)}R=crea();S.st=0;if(b){const f=b.fuori;L.vai({x:f.x,z:f.z,a:b.yaw});L.inCella?.()}S.pace=25;msg('Arrestato','Sei in cella: '+(b?b.nome:'caserma')+'. Multa pagata, '+e.multa+' €. '+(mob?'Tocca il pulsante per uscire dal carcere.':'Premi E per uscire dal carcere.'),9);SI?.fermaTutto?.();break}
   else if(e.tipo=='posto_di_blocco')blocco(e);else if(e.tipo=='elicottero')msg('Elicottero in volo','Ti cercano anche dal cielo.',3);else if(e.tipo=='pulito'&&S.st>0)msg('Li hai seminati','Nessuno ti cerca più.',3)}};
 // posto di blocco: due auto di traverso e un varco
 const BL=[];const blocco=b=>{for(const m of BL.splice(0))togli(m);const p=punto(b.x,b.z);if(!p||p.e.w<4)return;const co=corpoZona(b.x,b.z),nx=Math.sin(p.yaw),nz=Math.cos(p.yaw);for(const s of p.e.w>7?[-1,1]:[-1]){const u=s*Math.max(1.4,p.e.w/2-1.1),m=mezzo(co=='polizia'?'polizia':'cc_berl',p.x+nx*u,p.z+nz*u,p.yaw+Math.PI/2,{});m.pol=-1;m.fermo=false;BL.push(m)}};
 // ---------- mezzi delle pattuglie
 let T=0;
 S.muovi=(m,dt)=>{if(m.pol===-1||m.pol===-2){m.lampeggia?.(1,T);return}const u=m.u;if(!u)return;const x0=m.p.x,z0=m.p.z,k=1-Math.exp(-dt*9);m.p.x+=(u.x-m.p.x)*k;m.p.z+=(u.z-m.p.z)*k;let w=Math.atan2(Math.sin(u.yaw-m.yaw),Math.cos(u.yaw-m.yaw));m.yaw+=w*Math.min(1,dt*6);const v=Math.hypot(m.p.x-x0,m.p.z-z0)/Math.max(dt,.001);m.v=v;m.st=Math.max(-.5,Math.min(.5,w));
  if(m.t=='eli'){const g=suolo(m.p.x,m.p.z)+48;m.p.y+=(g-m.p.y)*Math.min(1,dt*.8);m.g.rotation.set(0,m.yaw,-.06);if(m.rot)m.rot.rotation.y+=dt*26;if(m.cod)m.cod.rotation.z+=dt*30;m.terra=false}else{posa(m,dt);giraRuote(m,v*dt,m.st)}m.lampeggia?.(u.lampeggianti,T)};
 S.rubata=m=>{if(m.pol>0)R.distruggi(m.pol),UN.delete(m.pol);const i=BL.indexOf(m);if(i>=0)BL.splice(i,1);m.pol=0;m.u=null;reato('furto_auto',m.p.x,m.p.z)};
 S.via=(a,b)=>{const P=[],A=punto(a.x,a.z,14),B=punto(b.x,b.z,14);if(!A||!B)return P;const r=cerca(A,B,14000);if(Array.isArray(r))tratto(P,A.e,A.s,B.s);else{const primo=r.da===A.e.a;tratto(P,A.e,A.s,primo?0:A.e.l);for(const[e,n]of r.R)tratto(P,e,e.a===n?0:e.l,e.a===n?e.l:0);if(r.fine===B.e.a)tratto(P,B.e,0,B.s);else if(r.fine===B.e.b)tratto(P,B.e,B.e.l,B.s)}return P};S.suVia=suVia;S.punto=punto;S.sirene=sirene;
 S.reato=reato;S.R=()=>R;S.UN=UN;S.sedi=sedi;S.rete=rete;
 S.spegni=v=>{S.on=v;if(!v)for(const a of AG.splice(0))a.n.via=1;store?.set?.('polizia',v?1:0);if(!v){for(const[id,m]of UN){togli(m);UN.delete(id)}for(const m of BL.splice(0))togli(m);R=crea();S.st=0;mostra({stelle:0});SI?.fermaTutto?.()}msg(v?'Polizia attiva':'Polizia spenta',v?'Occhio a quello che fai.':'Puoi fare quello che vuoi: nessuno ti ferma.',3)};
 // trucco: mai ricercato
 S.gugghi=()=>{S.trucco=!S.trucco;store?.set?.('gugghi',S.trucco?1:0);caldo=0;if(S.trucco){R.azzera();S.st=0;mostra({stelle:0})}return S.trucco};S.trucco=!!store?.get('gugghi',0);
 // agenti a piedi: scendono dall'auto ferma, corrono da te e ti fermano; se scappi tornano a bordo
 const AG=[],DV={polizia:{v:0x24487a,g:0x5b6672,c:0x24487a},carabinieri:{v:0x141a2b,g:0x141a2b,c:0x141a2b}},tn=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]};
 const agenti=dt=>{const p=L.pos(),io9=io.in;for(const k of UN.values()){const u=k.u;if(!u||k.t=='eli'||k.ag||!S.st||!S.visto||Math.abs(k.v||0)>1.2||Math.hypot(k.p.x-p.x,k.p.z-p.z)>15||Math.abs(k.p.y-p.y)>3.5||AG.length>5)continue;k.ag=1;const sx=Math.sin(k.yaw),cz=Math.cos(k.yaw);
   for(const l of[-1,1]){const o={x:k.p.x+sx*l*(k.W/2+.55),z:k.p.z+cz*l*(k.W/2+.55)},x0=o.x,z0=o.z;spingi(o,.35,k.p.y+.4);if(Math.hypot(o.x-x0,o.z-z0)>1.4)continue;const{x,z}=o;const d=DV[u.corpo]||DV.carabinieri,n=metti(nuovo({fz:-1,x,z,y:terra(x,z,k.p.y+1),yaw:k.yaw,c:{...d,p:0xd9a583}}));if(!n)continue;n.soc=1;n.pol=1;n.lung=false;n.pt=10;n.ptf=-1;n.pf=Math.random();n.sc=1;n.tn=tn(d.v);AG.push({n,k,l})}}
  for(let i=AG.length-1;i>=0;i--){const{n,k,l}=AG[i],vivo=L.mezzi.includes(k)&&!k.rott&&k.u,dk=vivo?Math.hypot(k.p.x-p.x,k.p.z-p.z):99,torna=!S.st||!S.visto||dk>24||io9&&Math.abs(io9.v)>4;if(n.hp<=0||n.via||!L.omini.includes(n)){AG.splice(i,1);if(!AG.some(a=>a.k===k))k.ag=0;continue}
   const s=Math.sin(k.yaw),c=Math.cos(k.yaw),tx=torna?k.p.x+s*l*(k.W/2+.3):p.x+l*Math.sin(L.cy||0)*1.1,tz=torna?k.p.z+c*l*(k.W/2+.3):p.z+l*Math.cos(L.cy||0)*1.1,dx=tx-n.x,dz=tz-n.z,d=Math.hypot(dx,dz),st=torna?.9:io9?io9.W/2+1.2:1.15;
   if(torna&&(d<st+.5||!vivo||d>60)){n.via=1;AG.splice(i,1);if(!AG.some(a=>a.k===k))k.ag=0;continue}
   const v=d>st&&(torna||io9||Math.hypot(n.x-p.x,n.z-p.z)>1.3)?Math.min(5.6,d*2.2+1):0;n.vs=v;if(v){n.x+=dx/d*Math.min(d,v*dt);n.z+=dz/d*Math.min(d,v*dt);spingi(n,.32,n.y)}n.yaw=Math.atan2(-(v?dz:p.z-n.z),v?dx:p.x-n.x)}};S.AG=AG;
 let cr=0,vp=0,at=0;
 S.inGuerra=()=>{const auto=[...UN.values(),...BL.splice(0)].filter(m=>L.mezzi.includes(m)&&!m.rott),uomini=AG.splice(0).map(a=>a.n).filter(n=>n.hp>0&&!n.via&&L.omini.includes(n));UN.clear();S.scarta();return{auto,uomini}};
 S.scarta=()=>{for(const m of UN.values())if(L.mezzi.includes(m))togli(m);UN.clear();for(const m of BL.splice(0))togli(m);for(const a of AG.splice(0))a.n.via=1;R=crea();S.st=0;S.visto=false;caldo=0;SI?.fermaTutto?.()};S.corpoZona=corpoZona;
 S.passo=dt=>{T+=dt;if(L.guerra){/* in guerra nessuno è ricercato: le pattuglie passano all'esercito del loro paese (forze.js) */S.tregua=performance.now()+9e4;if(S.st||UN.size||AG.length||BL.length)S.scarta();mostra({stelle:0});cr=L.crolli||0;vp=0;return}if(!S.on)return;const p=L.pos(),su=!!(L.giu?.()||L.tram?.su||L.volo?.su||L.citta?.su||L.leo?.giro||L.leo?.sc);S.p={x:p.x,y:p.y,z:p.z};const m=io.in,v=m?Math.abs(m.v):io.v||0;
  // guida spericolata e urti
  if(m&&!L.guerra){if(vp-v>5&&m.p)for(const o of L.mezzi)if(o!==m&&!o.rott&&Math.hypot(o.p.x-m.p.x,o.p.z-m.p.z)<(o.L+m.L)/2+1.2){reato(o.pol?'urto_agente':'urto_auto',m.p.x,m.p.z);break}
   if(v>31&&m.terra&&m.t!='aereo'&&m.t!='eli'&&m.t!='barca'&&!S.st)for(const u of UN.values())if(u.t!='eli'&&Math.hypot(u.p.x-p.x,u.p.z-p.z)<60){reato('eccesso_velocita',p.x,p.z);break}}
  vp=m?v:0;if((L.crolli||0)>cr){if(performance.now()-(S.colpo||-1e9)<5000)reato('edificio_crollato',p.x,p.z);cr=L.crolli}
  if(S.pace>0)S.pace-=dt;
  agenti(dt);at+=dt;if(at<.033)return;const h=Math.min(at,.12);at=0;
  eventi(R.aggiorna(h,{x:p.x,z:p.z,yaw:m?m.yaw:io.yaw||L.cy,velocita:v,mezzo:m?m.k+(m.id??=Math.random()):'piedi',nascosto:su||io.hp<=0||S.pace>0,guerra:!!L.guerra||su&&!R.stato().stelle,soldi:io.soldi}));
  const s=R.stato();if(s.stelle<S.st)caldo=Math.min(caldo,SOGLIA[s.stelle]);if(!s.stelle)caldo=Math.max(0,caldo-h*.012);S.st=s.stelle;S.visto=s.visto;mostra(s);
  const vivi=new Set();for(const u of R.unita()){vivi.add(u.id);let k=UN.get(u.id);if(k&&(k.rott||!L.mezzi.includes(k))){if(k.rott){R.distruggi(u.id);reato('urto_agente',k.p.x,k.p.z)}UN.delete(u.id);if(k.rott){k.pol=0;continue}k=null}
   if(!k){k=mezzo(MOD[u.modello]||'cc_berl',u.x,u.z,u.yaw,{col:/elicottero/.test(u.modello)?(u.corpo=='polizia'?0x3f86c9:0x0b1428):undefined});k.pol=u.id;if(k.t=='eli'){k.p.y=suolo(u.x,u.z)+60}UN.set(u.id,k)}k.u=u}
  for(const[id,k]of UN)if(!vivi.has(id)){if(L.mezzi.includes(k)&&!k.rott)togli(k);UN.delete(id)}
  for(let i=BL.length-1;i>=0;i--){const b=BL[i];if(!L.mezzi.includes(b)||!S.st&&Math.hypot(b.p.x-p.x,b.p.z-p.z)>120){if(L.mezzi.includes(b))togli(b);BL.splice(i,1)}}
  const A=[...UN].some(([,k])=>k.u?.sirena)||SI?sirene():null;if(A){for(const[id,k]of UN)A.imposta(id,{corpo:k.u.corpo,distanza:Math.hypot(k.p.x-p.x,k.p.z-p.z),velocitaRelativa:0,attiva:!!k.u.sirena});for(const id of S.si||[])if(!UN.has(id))A.ferma(id);S.si=[...UN.keys()];let eh=1e9;for(const k of UN.values())if(k.t=='eli')eh=Math.hypot(k.p.x-p.x,k.p.z-p.z,48);A.elicottero?.(eh)}
 };
 return S}
