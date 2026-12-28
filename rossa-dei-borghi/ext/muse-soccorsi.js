// Soccorsi — logica pura (niente three.js, niente DOM, niente Math.random).
// Metri e secondi. creaSoccorsi({rete, sedi, seme, paese, onEvento})
// rete.percorso(x0,z0,x1,z1) -> [[x,z],...] lungo le strade
// rete.libero(x,z,r) -> bool
// sedi: [{tipo:'ospedale'|'118'|'vf', x,z, nome?, paese?, posti:[{x,z,yaw}], uscita:{x,z,yaw}, risveglio?{x,z}}]

export const FRASI_RADIO = {
  "118": [
    "Centrale 118, ambulanza in partenza per {paese}, ricevuto.",
    "Qui equipaggio, stiamo arrivando a {paese}, preparate la barella.",
    "Centrale, ferito cosciente a {paese}, parametri stabili.",
    "Ambulanza per {paese}: traffico intenso, chiediamo precedenza.",
    "Centrale 118, sul posto a {paese}, iniziamo la valutazione.",
    "Equipaggio a centrale: serve automedica a {paese}.",
    "Trasportiamo il ferito da {paese} al pronto soccorso.",
    "Centrale, codice giallo da {paese}, tempo stimato dieci minuti.",
    "Qui 118, strada libera verso {paese}, sirena accesa.",
    "Centrale, paziente caricato a {paese}, battenti chiusi.",
    "Ambulanza rientra da {paese}, mezzo di nuovo disponibile.",
    "Centrale 118, secondo equipaggio richiesto a {paese}.",
    "Qui equipaggio, ossigeno somministrato, si parte da {paese}.",
    "Centrale, incidente a {paese}: due feriti, uno incastrato.",
    "Ambulanza in attesa a distanza di sicurezza da {paese}.",
    "Centrale, area sicura a {paese}, ci avviciniamo ora.",
    "Qui 118, defibrillatore pronto, arriviamo a {paese}.",
    "Centrale, monitor collegato, tracciato regolare da {paese}.",
    "Equipaggio a centrale: barella fuori, soccorso in corso a {paese}.",
    "Centrale 118, elisoccorso richiesto per {paese}.",
    "Ambulanza al pronto soccorso con paziente da {paese}.",
    "Qui equipaggio, consegna paziente da {paese} completata, rientriamo.",
    "Centrale, zaino e bombola a bordo, pronti per {paese}.",
    "118 per {paese}: confermate il punto esatto dell'incidente.",
    "Centrale, ferito stabilizzato a {paese}, si riparte piano.",
    "Equipaggio a centrale: famiglia avvisata, partiamo da {paese}.",
    "Centrale 118, mezzo fermo in postazione per {paese}, equipaggio pronto.",
    "Qui ambulanza, manovra di parcheggio completata a {paese}.",
    "Centrale, codice rosso da {paese}, massima urgenza.",
    "Equipaggio a centrale: intervento chiuso a {paese}, grazie a tutti."
  ],
  vf: [
    "Sala operativa, prima partenza in uscita per {paese}.",
    "Qui APS, sirena accesa, direzione {paese}, ricevuto.",
    "Sala operativa, sul posto a {paese}, ricognizione in corso.",
    "Caposquadra a centrale: incendio confermato a {paese}.",
    "APS per {paese}: manichetta stesa, acqua in pressione.",
    "Sala operativa, fuoco sotto controllo a {paese}.",
    "Qui vigili, persona incastrata a {paese}, cesoie in azione.",
    "Centrale, serve autobotte di supporto a {paese}.",
    "APS rientra da {paese}, attrezzatura da ripristinare.",
    "Sala operativa, autoscala richiesta a {paese}.",
    "Qui caposquadra, coni posizionati, area protetta a {paese}.",
    "Centrale, fumo residuo a {paese}, bonifica in corso.",
    "Vigili per {paese}: confermate se ci sono bombole sul posto.",
    "Sala operativa, serranda aperta, naspo in funzione a {paese}.",
    "Qui APS, cannone orientato, getto sul focolaio di {paese}.",
    "Centrale, incendio spento a {paese}, resta solo fumo.",
    "Caposquadra a sala: squadra completa, si rientra da {paese}.",
    "Sala operativa, gruppo faro acceso, area illuminata a {paese}.",
    "Qui vigili, divaricatore pronto, estrazione in corso a {paese}.",
    "Centrale, seconda APS richiesta con urgenza a {paese}.",
    "APS in caserma da {paese}, portone in chiusura.",
    "Sala operativa, campana suonata per {paese}, squadra in rimessa.",
    "Qui caposquadra, mezzo di traverso a protezione a {paese}.",
    "Centrale, traffico deviato, lavoriamo sicuri a {paese}.",
    "Vigili a sala: serbatoio pieno, pronti per {paese}.",
    "Sala operativa, intervento chiuso a {paese}, rientro senza sirena.",
    "Qui APS, manichetta arrotolata, si riparte da {paese}.",
    "Centrale, crollo segnalato a {paese}, partiamo con le cesoie.",
    "Caposquadra a centrale: nessun ferito a {paese}, solo danni.",
    "Sala operativa, tutti i mezzi rientrati da {paese}, caserma operativa."
  ]
};

const TIPI_EVENTO = ["scontro","ribaltamento","investimento","esplosione","incendio","crollo","aereo","treno","annegamento","sparatoria"];
const VEL = { ambulanza:22, automedica:24, aps:19, autobotte:16, autoscala:15, fuoristrada_vf:20, eliambulanza:55, gruppo_faro:17 };
const SQUADRA = { ambulanza:2, automedica:2, aps:5, autobotte:2, autoscala:3, fuoristrada_vf:2, eliambulanza:3, gruppo_faro:2 };
const VF = new Set(["aps","autobotte","autoscala","fuoristrada_vf","gruppo_faro"]);
const SAN = new Set(["ambulanza","automedica","eliambulanza"]);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const dist=(x0,z0,x1,z1)=>Math.hypot(x1-x0,z1-z0);
const angDiff=(a,b)=>{let d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d;};

export function creaSoccorsi(opzioni={}) {
  const rete = opzioni.rete || { percorso:(x0,z0,x1,z1)=>[[x0,z0],[x1,z1]], libero:()=>true };
  const sedi = opzioni.sedi || [];
  let seme = (opzioni.seme==null?123456789:opzioni.seme)>>>0 || 1;
  const rnd=()=>{ seme=(seme+0x6D2B79F5)>>>0; let t=seme; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; };
  const rr=(a,b)=>a+rnd()*(b-a);
  const paeseDefault = opzioni.paese || "Civita Castellana";

  let tempo=0, prossimoId=1, prossimoInc=1, prossimoPersona=1;
  let unitaArr=[], incidenti=[], personeArr=[], codaRadio=[];
  const ascoltatori={};
  let spariFino=-1e9, giocatoreMortoSegnalato=false;

  function emetti(nome,dati){
    const e=Object.assign({nome,tempo},dati||{});
    if(opzioni.onEvento) opzioni.onEvento(e);
    (ascoltatori[nome]||[]).slice().forEach(cb=>cb(e));
    (ascoltatori["*"]||[]).slice().forEach(cb=>cb(e));
    return e;
  }
  function frase(tipoMezzo,paese){
    const lista = VF.has(tipoMezzo)?FRASI_RADIO.vf:FRASI_RADIO["118"];
    return lista[Math.floor(rnd()*lista.length)].replace("{paese}",paese||paeseDefault);
  }

  // ---- flotta: mezzi sempre pronti e visibili nei posti ----
  const ROTAZIONE={ ospedale:["ambulanza","automedica","ambulanza","ambulanza"],
                    "118":["ambulanza","automedica","ambulanza"],
                    vf:["aps","aps","autobotte","autoscala","fuoristrada_vf","gruppo_faro","aps"] };
  sedi.forEach((sede,si)=>{
    const posti=sede.posti&&sede.posti.length?sede.posti:[{x:sede.x,z:sede.z,yaw:0}];
    posti.forEach((p,i)=>{
      const tipo=(ROTAZIONE[sede.tipo]||["ambulanza"])[i%(ROTAZIONE[sede.tipo]||["ambulanza"]).length];
      unitaArr.push(nuovaUnita(tipo,sede,si,p,i));
    });
  });
  // eliambulanza sulla piazzola ospedale, gruppo faro in caserma (se non già nei posti)
  const osp=sedi.find(s=>s.tipo==="ospedale"), cas=sedi.find(s=>s.tipo==="vf");
  if(osp && !unitaArr.some(u=>u.tipo==="eliambulanza"))
    {const oe=sedi.find(s=>s.eli)||osp;unitaArr.push(nuovaUnita("eliambulanza",oe,sedi.indexOf(oe),oe.eli||{x:oe.x+24,z:oe.z+10,yaw:0},99));}
  if(cas && !unitaArr.some(u=>u.tipo==="gruppo_faro"))
    unitaArr.push(nuovaUnita("gruppo_faro",cas,sedi.indexOf(cas),cas.faro||{x:cas.x+18,z:cas.z+8,yaw:0},98));

  function nuovaUnita(tipo,sede,si,posto,indice){
    return { id:prossimoId++, tipo, sede:si, sedeTipo:sede.tipo, paese:sede.paese||sede.nome||paeseDefault,
      posto:{x:posto.x,z:posto.z,yaw:posto.yaw||0}, indicePosto:indice,
      x:posto.x,z:posto.z,yaw:posto.yaw||0,v:0,sterzo:0,scostamento:0,
      stato:"pronto", luci:false, sirena:false, portone:0, serranda:0, battenti:0,
      percorso:null, punto:0, meta:null, faseT:0, incidente:null, ruolo:null,
      bloccatoDa:0, bloccoEpisodio:0, attesaSpari:false, conFerito:false, lavoroFatto:false };
  }
  function creaSquadra(u){
    personeArr=personeArr.filter(p=>p.unita!==u.id);
    const n=SQUADRA[u.tipo]||2, sede=sedi[u.sede];
    for(let i=0;i<n;i++){
      personeArr.push({ id:prossimoPersona++, unita:u.id,
        ruolo: VF.has(u.tipo)?(i===0?"caposquadra":i===1?"autista":"vigile"):(i===0?"soccorritore":"autista"),
        x:sede.x+rr(-4,4), z:sede.z+rr(-4,4), yaw:0, azione:"corre", porta:null, fase:rnd()*6 });
    }
  }

  function gravitaDi(e){
    let g = e.forza==null?null:clamp(Math.round(e.forza),0,4);
    if(e.tipo==="aereo"||e.tipo==="treno") g=4;
    else if(e.tipo==="esplosione"||e.tipo==="crollo") g=Math.max(g==null?3:g,3);
    else if(e.fuoco) g=Math.max(g==null?3:g,3);
    else if(g==null) g=(e.feriti||0)>1?2:(e.feriti||0)===1?1:0;
    if((e.feriti||0)>1) g=Math.max(g,2);
    if(e.incastrati) g=Math.max(g,2);
    return clamp(g,0,4);
  }
  function mezziRichiesti(inc){
    const g=inc.gravita; let lista=[];
    if(g===0) lista=[];
    else if(g===1) lista=["ambulanza"];
    else if(g===2) lista=["ambulanza","automedica","aps"];
    else if(g===3) lista=["ambulanza","ambulanza","aps","aps","autobotte"];
    else lista=["ambulanza","ambulanza","automedica","aps","aps","autobotte","autoscala","eliambulanza","gruppo_faro","fuoristrada_vf"];
    if(inc.fuoco>0 && !lista.some(t=>VF.has(t))) lista.push("aps");
    if(inc.feriti>0 && !lista.some(t=>SAN.has(t))) lista.unshift("ambulanza");
    if(inc.incastrati>0 && !lista.includes("aps")) lista.push("aps");
    if(inc.tipo==="annegamento" && !lista.includes("fuoristrada_vf")) lista.push("fuoristrada_vf");
    return lista;
  }

  function evento(e={}){
    const tipo=TIPI_EVENTO.includes(e.tipo)?e.tipo:"scontro";
    const x=+e.x||0, z=+e.z||0;
    // stesso incidente entro 40 m e 60 s: aggiorna
    let inc=incidenti.find(i=>!i.risolto && tempo-i.ultimoEvento<=60 && dist(i.x,i.z,x,z)<=40);
    if(inc){
      inc.ultimoEvento=tempo;
      inc.feriti=Math.max(inc.feriti,e.feriti||0);
      inc.morti=Math.max(inc.morti,e.morti||0);
      inc.incastrati=Math.max(inc.incastrati,e.incastrati||0);
      if(e.fuoco) inc.fuoco=Math.max(inc.fuoco,typeof e.fuoco==="number"?e.fuoco:1);
      const g=gravitaDi(Object.assign({},e,{tipo:inc.tipo,feriti:inc.feriti,fuoco:inc.fuoco,incastrati:inc.incastrati}));
      if(g>inc.gravita){ inc.gravita=g; inc.daAssegnare=mezziRichiesti(inc).slice(inc.assegnati.length); }
      return inc.id;
    }
    inc={ id:prossimoInc++, tipo, x, z, paese:e.paese||paeseDefault,
      feriti:e.feriti||0, morti:e.morti||0, incastrati:e.incastrati||0,
      fuoco:e.fuoco?(typeof e.fuoco==="number"?clamp(e.fuoco,0,1):1):(tipo==="incendio"||tipo==="esplosione"?1:0),
      fumo:false, creato:tempo, ultimoEvento:tempo, chiamataA:tempo+rr(3,8), chiamato:false,
      gravita:0, assegnati:[], daAssegnare:[], risolto:false, coni:[], manichette:[],
      giocatore:!!e.giocatore, spariFino:tipo==="sparatoria"?tempo+rr(5,20):-1e9, arrivoPrimo:null };
    inc.gravita=gravitaDi(Object.assign({},e,{tipo,fuoco:inc.fuoco}));
    if(inc.gravita===0){ inc.risolto=true; incidenti.push(inc); return inc.id; }
    inc.daAssegnare=mezziRichiesti(inc);
    incidenti.push(inc);
    return inc.id;
  }
  function chiama(x,z){ return evento({tipo:"scontro",x,z,forza:2,feriti:1,giocatore:true}); }

  const fuori=()=>unitaArr.filter(u=>u.stato!=="pronto"&&u.stato!=="distrutto"&&u.stato!=="guidato").length;
  function assegna(inc){
    while(inc.daAssegnare.length && fuori()<8){
      const tipo=inc.daAssegnare[0];
      let cand=unitaArr.filter(u=>u.tipo===tipo&&u.stato==="pronto")
        .sort((a,b)=>dist(a.x,a.z,inc.x,inc.z)-dist(b.x,b.z,inc.x,inc.z))[0];
      if(!cand){ // ripiego: ambulanza per automedica/eli, aps per altri vf
        const alt=tipo==="automedica"||tipo==="eliambulanza"?"ambulanza":VF.has(tipo)?"aps":null;
        if(alt) cand=unitaArr.filter(u=>u.tipo===alt&&u.stato==="pronto")
          .sort((a,b)=>dist(a.x,a.z,inc.x,inc.z)-dist(b.x,b.z,inc.x,inc.z))[0];
      }
      if(!cand) break; // resta in coda
      inc.daAssegnare.shift();
      cand.incidente=inc.id; cand.ruolo=tipo; cand.lavoroFatto=false; cand.conFerito=false;
      cand.stato="allarme"; cand.faseT=0; cand.luci=true;
      inc.assegnati.push(cand.id);
      creaSquadra(cand);
      emetti("partenza",{unita:cand.id,tipo:cand.tipo,incidente:inc.id,frase:frase(cand.tipo,inc.paese),campana:VF.has(cand.tipo)});
    }
  }

  function percorsoVerso(u,tx,tz){
    if(u.tipo==="eliambulanza"){ u.percorso=[[u.x,u.z],[tx,tz]]; }
    else {
      let p=null;
      try{ p=rete.percorso(u.x,u.z,tx,tz); }catch(err){ p=null; }
      if(!p||p.length<2) p=[[u.x,u.z],[tx,tz]];
      u.percorso=p.map(q=>[+q[0],+q[1]]);
      const ultimo=u.percorso[u.percorso.length-1];
      if(dist(ultimo[0],ultimo[1],tx,tz)>0.5) u.percorso.push([tx,tz]);
    }
    u.punto=1; u.meta={x:tx,z:tz};
  }
  function muovi(u,dt,velMax,retromarcia){
    // segue il percorso con frenata in curva; ritorna true se arrivato
    if(!u.percorso||u.punto>=u.percorso.length){ u.v=0; return true; }
    // lontano dal giocatore il viaggio si abbrevia, senza mai comparire di colpo in vista
    if(opzioni.lontano && !retromarcia){ let resto=(u.tipo==="eliambulanza"?380:620)*dt;
      while(resto>0 && u.punto<u.percorso.length-1 && opzioni.lontano(u.x,u.z)){
        const q=u.percorso[u.punto], dd=dist(u.x,u.z,q[0],q[1]);
        if(dd>resto){ u.x+=(q[0]-u.x)/dd*resto; u.z+=(q[1]-u.z)/dd*resto; u.yaw=Math.atan2(q[1]-u.z,q[0]-u.x); resto=0; }
        else { u.x=q[0]; u.z=q[1]; u.punto++; resto-=dd; const n=u.percorso[u.punto]; u.yaw=Math.atan2(n[1]-u.z,n[0]-u.x); u.v=Math.max(u.v,velMax*0.8); } } }
    let target=u.percorso[u.punto];
    let d=dist(u.x,u.z,target[0],target[1]);
    while(d<1.2 && u.punto<u.percorso.length-1){ u.punto++; target=u.percorso[u.punto]; d=dist(u.x,u.z,target[0],target[1]); }
    const dir=Math.atan2(target[1]-u.z,target[0]-u.x);
    // frenata curve: guarda il punto dopo
    let velDes=velMax;
    if(u.punto<u.percorso.length-1){
      const n=u.percorso[u.punto+1];
      const dir2=Math.atan2(n[1]-target[1],n[0]-target[0]);
      const curva=Math.abs(angDiff(dir2,dir));
      if(curva>0.25) velDes=Math.min(velDes, Math.max(4, 14-curva*7) + d*0.55);
    }
    const distMeta=dist(u.x,u.z,u.meta.x,u.meta.z);
    velDes=Math.min(velDes, Math.max(1.2, distMeta*0.45));
    // ostacolo davanti: bloccato
    if(u.tipo!=="eliambulanza" && !retromarcia){
      const ax=u.x+Math.cos(dir)*4.5, az=u.z+Math.sin(dir)*4.5;
      let libero=true; try{ libero=rete.libero(ax,az,1.6); }catch(err){ libero=true; }
      if(!libero){
        u.bloccatoDa+=dt; u.bloccoEpisodio+=dt; velDes=0;
        if(u.bloccatoDa>=4){ // retromarcia e strada nuova
          u.bloccatoDa=0; u.statoPrima=u.stato; u.stato="sblocco"; u.faseT=0;
          u.percorso=[[u.x,u.z],[u.x-Math.cos(u.yaw)*7,u.z-Math.sin(u.yaw)*7]];
          u.punto=1; u.metaSblocco=u.meta; u.meta={x:u.percorso[1][0],z:u.percorso[1][1]};
          return false;
        }
      } else { u.bloccatoDa=0; }
    }
    const accel=velDes>u.v?2.6:5.5;
    u.v+=clamp(velDes-u.v,-accel*dt,accel*dt);
    if(u.v<0)u.v=0;
    const passo=Math.min(Math.max(d,.05),u.v*dt);
    // sorpasso: scostamento laterale dolce in viaggio veloce
    u.scostamento = u.v>10 ? Math.sin(tempo*0.35+u.id)*0.9 : u.scostamento*0.95;
    const latX=-Math.sin(dir)*u.scostamento, latZ=Math.cos(dir)*u.scostamento;
    if(d<=Math.max(passo,0.6) && u.punto>=u.percorso.length-1){
      u.x=u.meta.x; u.z=u.meta.z; u.v=0; u.scostamento=0; return true;
    }
    const nx=u.x+Math.cos(dir)*passo, nz=u.z+Math.sin(dir)*passo;
    u.x=nx+ (latX-(u._latX||0)); u.z=nz+(latZ-(u._latZ||0));
    u._latX=latX; u._latZ=latZ;
    const yawDes=retromarcia?dir+Math.PI:dir;
    const dy=angDiff(yawDes,u.yaw);
    u.sterzo=clamp(dy*1.4,-0.6,0.6);
    u.yaw+=clamp(dy,-1.5*dt*(0.4+u.v*0.06),1.5*dt*(0.4+u.v*0.06));
    return false;
  }

  function puntoArrivo(u,inc){
    // 8-15 m prima dell'incidente, mezzo di traverso a protezione
    const d=rr(8,15), a=Math.atan2(inc.z-u.z,inc.x-u.x);
    return { x:inc.x-Math.cos(a)*d, z:inc.z-Math.sin(a)*d, yaw:a+Math.PI/2 };
  }
  function aggiornaPersone(u,inc,dt){
    const ps=personeArr.filter(p=>p.unita===u.id);
    ps.forEach((p,i)=>{
      p.fase+=dt*4;
      if(u.stato==="allarme"){
        p.azione="corre"; p.porta=null;
        const tx=u.x+Math.cos(u.yaw+Math.PI/2)*(i%2?1.6:-1.6), tz=u.z+Math.sin(u.yaw+Math.PI/2)*(i%2?1.6:-1.6);
        const d=dist(p.x,p.z,tx,tz);
        if(d>0.4){ p.x+=(tx-p.x)/d*Math.min(d,4.5*dt); p.z+=(tz-p.z)/d*Math.min(d,4.5*dt); p.yaw=Math.atan2(tz-p.z,tx-p.x); }
        else p.azione="sale";
      } else if(u.stato==="lavoro"&&inc){
        const a=(i/Math.max(1,ps.length))*Math.PI*2+u.id;
        let tx,tz;
        if(VF.has(u.tipo)){ tx=inc.x+Math.cos(a)*3.2; tz=inc.z+Math.sin(a)*3.2;
          p.azione=inc.incastrati>0&&i<2?"cesoie":(inc.fuoco>0?"manichetta":"lavora");
          p.porta=inc.incastrati>0&&i<2?"cesoie":(inc.fuoco>0?"manichetta":"estintore");
        } else { tx=inc.x+Math.cos(a)*1.8; tz=inc.z+Math.sin(a)*1.8;
          p.azione=i===0?"barella":"soccorre"; p.porta=i===0?"barella":"zaino"; }
        const d=dist(p.x,p.z,tx,tz);
        if(d>0.3){ p.x+=(tx-p.x)/d*Math.min(d,3.6*dt); p.z+=(tz-p.z)/d*Math.min(d,3.6*dt); p.yaw=Math.atan2(tz-p.z,tx-p.x); }
        else p.yaw=Math.atan2(inc.z-p.z,inc.x-p.x);
      } else {
        p.azione=u.stato==="pronto"?"riposo":"a_bordo"; p.porta=null;
        p.x=u.x+Math.cos(u.yaw)*(i-1)*0.8; p.z=u.z+Math.sin(u.yaw)*(i-1)*0.8; p.yaw=u.yaw;
      }
    });
  }

  function aggiornaUnita(u,dt,ctx){
    const inc=incidenti.find(i=>i.id===u.incidente);
    const sede=sedi[u.sede];
    u.faseT+=dt;
    switch(u.stato){
      case "pronto": u.v=0; u.luci=false; u.sirena=false; u.portone=Math.max(0,u.portone-dt); break;
      case "allarme": { // campana, squadra corre, portone si alza, luci, esce
        u.portone=clamp(u.faseT/2.5,0,1); u.luci=true;
        if(u.faseT>=rr0(u,3.2)){
          const uscita=sede.uscita||{x:sede.x,z:sede.z,yaw:u.yaw};
          percorsoVerso(u,uscita.x,uscita.z); u.stato="uscita"; u.faseT=0;
        } break; }
      case "uscita":
        if(muovi(u,dt,5)){ u.sirena=true; u.stato="viaggio"; u.faseT=0;
          if(inc){ const pa=puntoArrivo(u,inc); u.puntoProtezione=pa; percorsoVerso(u,pa.x,pa.z); } }
        break;
      case "viaggio": {
        if(inc&&inc.tipo==="sparatoria"&&SAN.has(u.tipo)){
          const sparano = tempo<Math.max(inc.spariFino,spariFino);
          const dInc=dist(u.x,u.z,inc.x,inc.z);
          if(sparano&&dInc<=80){ u.v=0; u.attesaSpari=true; break; }
          if(!sparano&&tempo-Math.max(inc.spariFino,spariFino)<15&&dInc<=80&&u.attesaSpari){ u.v=0; break; }
          u.attesaSpari=false;
        }
        if(muovi(u,dt,VEL[u.tipo]||18)){
          u.stato="lavoro"; u.faseT=0; u.sirena=false; u.luci=true;
          if(u.puntoProtezione) u.yaw=u.puntoProtezione.yaw;
          if(inc){
            if(inc.arrivoPrimo==null) inc.arrivoPrimo=tempo-inc.creato;
            if(!inc.coni.length) for(let i=0;i<6;i++){ const a=i/6*Math.PI*2;
              inc.coni.push({x:inc.x+Math.cos(a)*7,z:inc.z+Math.sin(a)*7}); }
            if(VF.has(u.tipo)) inc.manichette.push({x0:u.x,z0:u.z,x1:inc.x,z1:inc.z});
            emetti("arrivo",{unita:u.id,tipo:u.tipo,incidente:inc.id,frase:frase(u.tipo,inc.paese)});
          }
        } break; }
      case "lavoro": {
        u.serranda=VF.has(u.tipo)?clamp(u.faseT/2,0,1):0;
        u.battenti=SAN.has(u.tipo)?clamp(u.faseT/1.5,0,1):0;
        let durata = VF.has(u.tipo)? rr0(u,14) : rr0(u,16);
        if(inc&&inc.fuoco>0&&VF.has(u.tipo)) durata=1e9; // resta finché è spento
        if(inc&&inc.incastrati>0&&VF.has(u.tipo)) durata=rr0(u,24);
        if(inc&&inc.incastrati>0&&SAN.has(u.tipo)&&!inc.estratti) durata=1e9; // aspetta i pompieri
        if(u.faseT>=durata&&!u.lavoroFatto){
          u.lavoroFatto=true;
          if(inc&&VF.has(u.tipo)&&inc.incastrati>0&&!inc.estratti){ inc.estratti=true; inc.incastrati=0; }
          if(inc&&SAN.has(u.tipo)){
            u.conFerito=inc.feriti>0||inc.giocatore;
            if(inc.feriti>0) inc.feriti--;
            emetti("soccorso",{unita:u.id,tipo:u.tipo,incidente:inc.id,frase:frase(u.tipo,inc.paese),giocatore:inc.giocatore});
          }
          u.serranda=0; u.battenti=0;
          // rientro: ambulanza con ferito al pronto soccorso, altri a casa
          if(SAN.has(u.tipo)&&u.conFerito&&u.tipo!=="eliambulanza"&&osp){
            const ps=osp.uscita||{x:osp.x,z:osp.z};
            percorsoVerso(u,ps.x,ps.z); u.stato="al_ps"; u.sirena=true;
          } else { percorsoVerso(u,(sede.uscita||sede).x,(sede.uscita||sede).z); u.stato="rientro"; u.sirena=false; }
          u.faseT=0;
        } break; }
      case "al_ps":
        if(muovi(u,dt,VEL[u.tipo]||18)){ u.stato="scarico"; u.faseT=0; u.sirena=false; u.battenti=1; }
        break;
      case "scarico":
        if(u.faseT>=6){ u.conFerito=false; u.battenti=0;
          percorsoVerso(u,(sede.uscita||sede).x,(sede.uscita||sede).z); u.stato="rientro"; u.faseT=0; }
        break;
      case "rientro":
        if(muovi(u,dt,(VEL[u.tipo]||18)*0.75)){
          // retromarcia nel posto
          u.percorso=[[u.x,u.z],[u.posto.x,u.posto.z]]; u.punto=1; u.meta={x:u.posto.x,z:u.posto.z};
          u.stato="parcheggio"; u.faseT=0;
        } break;
      case "parcheggio":
        if(muovi(u,dt,2.2,true)||u.faseT>25){
          u.x=u.posto.x; u.z=u.posto.z; u.yaw=u.posto.yaw; u.v=0;
          u.stato="pronto"; u.luci=false; u.sirena=false; u.portone=0; u.serranda=0;
          const incId=u.incidente; u.incidente=null; u.ruolo=null;
          personeArr=personeArr.filter(p=>p.unita!==u.id);
          emetti("rientro",{unita:u.id,tipo:u.tipo,incidente:incId,frase:frase(u.tipo,u.paese)});
        } break;
      case "sblocco":
        if(muovi(u,dt,2.5,true)||u.faseT>6){
          const meta=u.metaSblocco; u.stato=u.statoPrima||"viaggio"; u.faseT=0;
          if(meta) percorsoVerso(u,meta.x,meta.z);
        } break;
      case "guidato": case "distrutto": u.v=0; break;
    }
    aggiornaPersone(u,inc,dt);
  }
  // durata stabile per unità/fase (niente jitter a ogni passo)
  function rr0(u,base){ return base*(0.85+((u.id*37)%30)/100); }

  function aggiorna(dt,ctx={}){
    dt=clamp(+dt||0,0,1); tempo+=dt;
    const eventiPrima=tempo;
    if(ctx.spari) spariFino=tempo+1;
    let risveglio=null;
    const g=ctx.giocatore;
    if(g&&(g.morto||g.hp<=0)){
      if(!giocatoreMortoSegnalato){
        giocatoreMortoSegnalato=true;
        let best=null,bd=1e18;
        sedi.filter(s=>s.tipo==="ospedale").forEach(s=>{ const d=dist(g.x||0,g.z||0,s.x,s.z); if(d<bd){bd=d;best=s;} });
        if(best) risveglio=best.risveglio||best.uscita||{x:best.x,z:best.z};
        emetti("risveglio",{x:risveglio&&risveglio.x,z:risveglio&&risveglio.z});
      }
    } else giocatoreMortoSegnalato=false;

    incidenti.forEach(inc=>{
      if(inc.risolto) return;
      if(!inc.chiamato&&tempo>=inc.chiamataA){
        inc.chiamato=true;
        emetti("chiamata",{incidente:inc.id,tipo:inc.tipo,x:inc.x,z:inc.z,gravita:inc.gravita,
          frase:frase(inc.fuoco>0?"aps":"ambulanza",inc.paese)});
        assegna(inc);
      } else if(inc.chiamato&&inc.daAssegnare.length) assegna(inc); // coda
      // fuoco cala quando i pompieri lavorano: spento in 15-40 s, resta fumo
      const vfLavoro=unitaArr.some(u=>u.incidente===inc.id&&VF.has(u.tipo)&&u.stato==="lavoro");
      if(inc.fuoco>0&&vfLavoro){
        if(!inc.durataSpegnimento) inc.durataSpegnimento=rr(15,40);
        inc.fuoco=Math.max(0,inc.fuoco-dt/inc.durataSpegnimento);
        if(inc.fuoco===0&&!inc.spentoSegnalato){ inc.spentoSegnalato=true; inc.fumo=true;
          emetti("spento",{incidente:inc.id,frase:frase("aps",inc.paese)}); }
      }
      // risolto quando tutti gli assegnati hanno finito e rientrano / sono rientrati
      if(inc.chiamato&&!inc.daAssegnare.length&&inc.assegnati.length){
        const attivi=unitaArr.filter(u=>u.incidente===inc.id&&
          ["allarme","uscita","viaggio","lavoro","sblocco"].includes(u.stato));
        if(!attivi.length&&inc.fuoco<=0){ inc.risolto=true; inc.risoltoA=tempo; }
      }
    });
    unitaArr.forEach(u=>aggiornaUnita(u,dt,ctx));
    // pulizia incidenti vecchi risolti
    if(incidenti.length>60) incidenti=incidenti.filter(i=>!i.risolto||tempo-i.risoltoA<120);
    return { tempo, risveglio };
  }

  function distruggi(id){
    const u=unitaArr.find(x=>x.id===id); if(!u) return false;
    const inc=incidenti.find(i=>i.id===u.incidente);
    u.stato="distrutto"; u.v=0; u.sirena=false;
    if(inc&&!inc.risolto){ inc.daAssegnare.unshift(u.ruolo||u.tipo); if(inc.chiamato) assegna(inc); }
    u.incidente=null;
    return true;
  }
  function ripristina(id){ const u=unitaArr.find(x=>x.id===id); if(!u)return; u.x=u.posto.x;u.z=u.posto.z;u.yaw=u.posto.yaw;u.v=0;u.stato='pronto';u.incidente=null;u.luci=u.sirena=false; }
  function guida(id){ const u=unitaArr.find(x=>x.id===id); if(!u||u.stato==="distrutto")return false;
    u.stato="guidato"; u.sirena=false; return true; }
  function lasciaGuida(id){ const u=unitaArr.find(x=>x.id===id); if(!u||u.stato!=="guidato")return false;
    const sede=sedi[u.sede]; percorsoVerso(u,(sede.uscita||sede).x,(sede.uscita||sede).z);
    u.stato="rientro"; u.incidente=null; return true; }

  return {
    evento, chiama, aggiorna, distruggi, ripristina, guida, lasciaGuida,
    on(nome,cb){ (ascoltatori[nome]=ascoltatori[nome]||[]).push(cb); },
    off(nome,cb){ if(ascoltatori[nome]) ascoltatori[nome]=ascoltatori[nome].filter(c=>c!==cb); },
    unita(){ return unitaArr.map(u=>({ id:u.id,tipo:u.tipo,x:u.x,z:u.z,yaw:u.yaw,v:u.v,sterzo:u.sterzo,
      luci:u.luci,sirena:u.sirena,stato:u.stato,portone:u.portone,serranda:u.serranda,battenti:u.battenti,
      incidente:u.incidente,scostamento:u.scostamento,precedenza:u.sirena,posto:u.posto })); },
    persone(){ return personeArr.map(p=>({ id:p.id,ruolo:p.ruolo,x:p.x,z:p.z,yaw:p.yaw,azione:p.azione,porta:p.porta,unita:p.unita })); },
    scene(){ return incidenti.filter(i=>!i.risolto||tempo-(i.risoltoA||0)<60).map(i=>({
      id:i.id,x:i.x,z:i.z,tipo:i.tipo,gravita:i.gravita,fuoco:i.fuoco,fumo:i.fumo,feriti:i.feriti,
      morti:i.morti,incastrati:i.incastrati,coni:i.coni,manichette:i.manichette,risolto:i.risolto,
      inCoda:i.daAssegnare.length })); },
    salva(){ return JSON.stringify({ tempo,seme,prossimoId,prossimoInc,prossimoPersona,
      unita:unitaArr,incidenti,persone:personeArr }); },
    carica(json){ const s=typeof json==="string"?JSON.parse(json):json;
      tempo=s.tempo||0; seme=s.seme>>>0||1; prossimoId=s.prossimoId; prossimoInc=s.prossimoInc;
      prossimoPersona=s.prossimoPersona; unitaArr=s.unita; incidenti=s.incidenti; personeArr=s.persone; },
    get tempo(){ return tempo; }
  };
}
export default creaSoccorsi;
