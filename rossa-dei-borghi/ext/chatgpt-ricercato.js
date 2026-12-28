// Uso: creaRicercato({rete,caserme,seme,opzioni}); segnala solo reati realmente avvenuti.
// Chiamare aggiorna(dt,giocatore) e consumare gli eventi una volta. Yaw Three.js: muso +X.
// Caserme: posti_auto e rilascio locali; opzioni.visibile(x,z,giocatore) facoltativa.
const DUR=[0,15,20,28,38,50], NUM=[2,1,3,5,5,6];
const REATI={eccesso_velocita:1,semaforo_rosso:1,urto_auto:1,urto_agente:2,furto_auto:2,investimento:3,sparo:3,esplosione:4,aggressione:2,fuga_posto_blocco:2,edificio_crollato:5};
const finite=(v,d=0)=>Number.isFinite(v)?Math.max(-1e7,Math.min(1e7,v)):d;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const ang=(a)=>Math.atan2(Math.sin(a),Math.cos(a));
const point=(p)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
export function creaRicercato({rete,caserme=[],seme=1,opzioni={}}={}){
 let seed=seme>>>0,stelle=0,calore=0,visto=false,tempoRicerca=0,raggioRicerca=0,guerra=false,id=0,arresto=0,resa=false,mezzo,blocco=null,attesaBlocco=0,portafoglio=0;
 const lista=[],eventi=[],ultima={x:0,z:0},g={x:0,z:0,yaw:0,velocita:0,nascosto:false,mezzo:null};
 const basi=caserme.filter(c=>point(c)&&['carabinieri','polizia'].includes(c.corpo));
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const emit=(tipo,d={})=>eventi.push({tipo,...d});
 function lineaLibera(a,b){const d=dist(a,b);for(let t=5;t<d-2;t+=5)if(!libera(a.x+(b.x-a.x)*t/d,a.z+(b.z-a.z)*t/d))return false;return true;}
 const libera=(x,z)=>!!rete.libero(x,z);
 const strada=(x,z)=>{const s=rete.stradaVicina(x,z);return point(s)?s:null;};
 function vicino(p,corpo){let best=null,d=Infinity;for(const b of basi){if(corpo&&b.corpo!==corpo)continue;const n=dist(b,p);if(n<d){best=b;d=n;}}return best;}
 function corpoZona(){const c=opzioni.corpoZona?.(g.x,g.z);return c==='carabinieri'||c==='polizia'?c:vicino(g)?.corpo;}
 function locale(b,p={x:0,z:0}){let a=finite(b.yaw),x=finite(p.x),z=finite(p.z);return {x:b.x+x*Math.cos(a)+z*Math.sin(a),z:b.z-x*Math.sin(a)+z*Math.cos(a),yaw:a+finite(p.yaw)};}
 function visibile(x,z){if(opzioni.visibile)return !!opzioni.visibile(x,z,g);return Math.hypot(x-g.x,z-g.z)<250;}
 function modifica(n){n=clamp(n,0,5);while(stelle<n){stelle++;emit('stella_su',{stelle});}while(stelle>n){stelle--;emit('stella_giu',{stelle});}calore=stelle; if(!stelle){visto=false;tempoRicerca=0;raggioRicerca=0;arresto=0;resa=false;blocco=null;emit('pulito');}}
 function segnala(tipo,p={}){if(opzioni.polizia==='spenta'||guerra||!Object.hasOwn(REATI,tipo)||p.visto===false)return false;
  modifica(Math.min(5,Math.max(REATI[tipo],stelle+1)));ultima.x=finite(p.x,g.x);ultima.z=finite(p.z,g.z);tempoRicerca=0;raggioRicerca=0;if(!visto)emit('visto');visto=true;return true;}
 function modello(c,i,heli){const pre=c==='carabinieri'?'cc_':'ps_';if(heli)return pre+'elicottero';if(i===4)return pre+'moto';return pre+(i%3===0?'berlina':i%3===1?'suv':pre==='cc_'?'utilitaria':'berlina');}
 function spawn(b,i,heli=false){
  if(!b)return false;let p=locale(b,b.posti_auto?.[i%(b.posti_auto?.length||1)]||{});
  if(heli){p={x:g.x+320,z:g.z,yaw:0};}
  else if(dist(b,g)>600||visibile(p.x,p.z)||lista.some(u=>dist(u,p)<4)||!libera(p.x,p.z)){
   p=null;for(let j=0;j<20;j++){const a=rand()*Math.PI*2,r=270+rand()*180,s=strada(g.x+Math.cos(a)*r,g.z+Math.sin(a)*r);if(s&&dist(s,g)>250&&!visibile(s.x,s.z)&&libera(s.x,s.z)&&!lista.some(u=>dist(u,s)<5)){p=s;break;}}
  }if(!p)return false;
  const u={id:++id,corpo:b.corpo,modello:modello(b.corpo,i,heli),x:p.x,z:p.z,yaw:finite(p.yaw),velocita:0,sirena:false,lampeggianti:false,stato:'servizio',agenti:heli?0:1,aria:heli,base:b,via:[],indice:0,ricalcola:0,fermo:0,tx:p.x,tz:p.z,ritiro:false};
  lista.push(u);emit('unita_partita',{id:u.id,modello:u.modello,corpo:u.corpo,x:u.x,z:u.z});if(heli)emit('elicottero',{id:u.id});return true;
 }
 function destinazione(u,x,z){u.tx=x;u.tz=z;u.indice=0;u.ricalcola=1.6+rand();const s=strada(x,z);const path=s&&rete.percorso(u,s);u.via=Array.isArray(path)?path:[];}
 function muovi(u,dt,x,z,max){
  if(u.aria){const a=Math.atan2(-(z-u.z),x-u.x),d=Math.hypot(x-u.x,z-u.z);u.yaw=a;u.velocita=Math.min(max,d/dt);u.x+=Math.cos(a)*u.velocita*dt;u.z-=Math.sin(a)*u.velocita*dt;return;}
  u.ricalcola-=dt;if(u.ricalcola<=0&&(Math.hypot(x-u.tx,z-u.tz)>6||u.indice>=u.via.length))destinazione(u,x,z);
  while(u.indice<u.via.length&&(!point(u.via[u.indice])||dist(u,u.via[u.indice])<1.6))u.indice++;
  const p=u.via[u.indice];if(!p){u.velocita=0;u.fermo+=dt;}else{
   const a=Math.atan2(-(p.z-u.z),p.x-u.x),delta=ang(a-u.yaw),d=dist(u,p);
   u.yaw+=clamp(delta,-2.5*dt,2.5*dt);let v=Math.min(max,d/dt,Math.abs(delta)>.75?4:Math.abs(delta)>.25?9:max);
   for(const o of lista){if(o===u||o.aria)continue;const dx=o.x-u.x,dz=o.z-u.z;if(dx*Math.cos(u.yaw)-dz*Math.sin(u.yaw)>0&&Math.hypot(dx,dz)<5)v=Math.min(v,1);}
   u.velocita=clamp(v,u.velocita-12*dt,u.velocita+6*dt);const step=Math.min(d,u.velocita*dt),nx=u.x+Math.cos(u.yaw)*step,nz=u.z-Math.sin(u.yaw)*step;
   if(libera(nx,nz)&&!lista.some(o=>o!==u&&!o.aria&&Math.hypot(o.x-nx,o.z-nz)<2.1)){u.x=nx;u.z=nz;u.fermo=step>.05?0:u.fermo+dt;}else{u.velocita=0;u.fermo+=dt;}
  }
  // Manovra di disimpegno sul posto, senza teletrasporto.
  if(u.fermo>3){u.fermo=0;u.ricalcola=0;u.via=[];u.indice=0;for(let j=0;j<8;j++){const a=u.yaw+Math.PI+j*Math.PI/4,nx=u.x+Math.cos(a)*.5,nz=u.z-Math.sin(a)*.5;if(libera(nx,nz)&&!lista.some(o=>o!==u&&!o.aria&&Math.hypot(o.x-nx,o.z-nz)<2.1)){u.x=nx;u.z=nz;u.yaw=a;break;}}}
 }
 function chiudi(arrestato){const b=vicino(g);const multa=Math.min(portafoglio,stelle===1?45:stelle*35);if(arrestato)emit('arrestato',{multa,rilascio:b?locale(b,b.rilascio):{x:g.x,z:g.z,yaw:g.yaw}});else emit('multa',{euro:multa,multa,testo:'Accosta! Controllo concluso.'});modifica(0);}
 function passo(dt){
  if(opzioni.polizia==='spenta')return;
  const c=corpoZona(),base=vicino(g,c);
  if(guerra){for(let i=lista.length-1;i>=0;i--){const u=lista[i];u.sirena=u.lampeggianti=false;u.stato='ritiro';muovi(u,dt,u.base.x,u.base.z,12);if(dist(u,u.base)<8||!visibile(u.x,u.z))lista.splice(i,1);}return;}
  for(let i=lista.length-1;i>=0;i--){const u=lista[i];if(u.corpo!==c||(u.aria&&stelle<5)||(!u.aria&&lista.filter(v=>!v.aria&&!v.ritiro).length>NUM[stelle]))u.ritiro=true;if((u.ritiro&&!visibile(u.x,u.z))||dist(u,g)>950||(stelle&&dist(u,g)>420&&!visibile(u.x,u.z)&&g.velocita>8))lista.splice(i,1);}
  let n=0,heli=false;for(const u of lista)if(!u.ritiro){if(u.aria)heli=true;else n++;}
  if(n<NUM[stelle])spawn(base,n);if(stelle===5&&!heli)spawn(base,6,true);
  let osservato=false;for(const u of lista)if(!u.ritiro&&dist(g,u)<(u.aria?180:visto?95:65)&&!g.nascosto&&(u.aria||(opzioni.vede?opzioni.vede(u,g):lineaLibera(u,g)))){osservato=true;break;}
  if(stelle){if(osservato){if(!visto)emit('visto',{testo:stelle===1?'Fermo! Accosta!':'Fermo! Polizia!'});visto=true;ultima.x=g.x;ultima.z=g.z;tempoRicerca=0;raggioRicerca=0;}else{if(visto)emit('perso');visto=false;tempoRicerca+=dt;if(tempoRicerca<7&&!g.nascosto&&lista.some(u=>dist(u,g)<240)){ultima.x=g.x;ultima.z=g.z;}raggioRicerca=Math.min(500,35+tempoRicerca*3);if(tempoRicerca>=DUR[stelle]){modifica(stelle-1);tempoRicerca=0;}}}
  if(stelle>=4){attesaBlocco-=dt;if(blocco&&dist(blocco,g)>500)blocco=null;if(!blocco&&attesaBlocco<=0){attesaBlocco=5;for(let j=0;j<12;j++){const d=260+rand()*115,s=strada(g.x+Math.cos(g.yaw)*d,g.z-Math.sin(g.yaw)*d);if(s&&dist(s,g)>=150&&dist(s,g)<=400&&!visibile(s.x,s.z)){blocco={x:s.x,z:s.z,yaw:finite(s.yaw),varco:3.5};emit('posto_di_blocco',{...blocco});break;}}}}else blocco=null;
  let agente=false;
  for(const u of lista){
   const attiva=stelle>0&&!u.ritiro,dd=dist(g,u);u.sirena=attiva&&stelle>=2&&!u.aria;u.lampeggianti=attiva;
   if(u.ritiro){u.stato='ritiro';muovi(u,dt,u.base.x,u.base.z,12);continue;}
   if(!attiva){u.stato='servizio';if(u.ricalcola<=0||Math.hypot(u.tx-u.x,u.tz-u.z)<8){const a=rand()*Math.PI*2;destinazione(u,g.x+Math.cos(a)*220,g.z+Math.sin(a)*220);}muovi(u,dt,u.tx,u.tz,9);continue;}
   u.stato=visto?(stelle===1?'alt':'inseguimento'):'ricerca';
   if(!u.aria&&dd<(opzioni.raggio||2.5)&&(g.velocita<1||g.mezzo==='piedi'||g.mezzo==null)){agente=true;u.velocita=0;u.stato='alt';continue;}
   if(u.aria){muovi(u,dt,ultima.x,ultima.z,40);continue;}
   let x=ultima.x,z=ultima.z;
   if(!visto&&tempoRicerca>=7){const a=u.id*2.399+tempoRicerca*.035;x+=Math.cos(a)*raggioRicerca;z+=Math.sin(a)*raggioRicerca;}
   else if(stelle>=3&&g.velocita>4){const s=u.id%2?1:-1;x+=Math.cos(g.yaw)*9+Math.sin(g.yaw)*s*3;z-=Math.sin(g.yaw)*9-Math.cos(g.yaw)*s*3;}
   muovi(u,dt,x,z,visto||tempoRicerca<7?clamp(g.velocita+7,17,50):13);
  }
  if(stelle&&agente&&(visto||resa)){arresto+=dt;if(arresto>=3)chiudi(stelle>1);}else arresto=0;
 }
 function aggiorna(dt,p={}){
  if(!Number.isFinite(dt)||dt<0)return [];
  g.x=finite(p.x,g.x);g.z=finite(p.z,g.z);g.yaw=finite(p.yaw,g.yaw);g.velocita=clamp(Math.abs(finite(p.velocita)),0,150);g.nascosto=!!p.nascosto;g.mezzo=p.mezzo;guerra=!!p.guerra;portafoglio=Math.max(0,finite(p.soldi??p.euro,portafoglio));
  if(!guerra&&stelle&&!visto&&mezzo!==undefined&&mezzo!==g.mezzo)tempoRicerca+=DUR[stelle]*.35;mezzo=g.mezzo;
  let r=Math.min(dt,60);while(r>1e-8){const s=Math.min(.1,r);passo(s);r-=s;}return eventi.splice(0);
 }
 function unita(){return lista.map(({id,corpo,modello,x,z,yaw,velocita,sirena,lampeggianti,stato,agenti})=>({id,corpo,modello,x,z,yaw,velocita,sirena,lampeggianti,stato,agenti}));}
 function stato(){return {stelle,calore,visto,ultimaPosizione:{...ultima},tempoRicerca,raggioRicerca,blocco:blocco&&{...blocco}};}
 function paga(euro){if(stelle!==1||!Number.isFinite(euro)||euro<0)return false;portafoglio=euro;resa=true;return true;}
 function azzera(){if(stelle)modifica(0);}
 function distruggi(id){const i=lista.findIndex(u=>u.id===id);if(i<0)return false;lista.splice(i,1);return true;}
 return {livello(n,p={}){if(opzioni.polizia==='spenta'||guerra)return;if(n>stelle)modifica(n);ultima.x=finite(p.x,g.x);ultima.z=finite(p.z,g.z);tempoRicerca=0;raggioRicerca=0;visto=true;},segnala,aggiorna,unita,stato,arrendi(){resa=true;},paga,azzera,distruggi};
}

