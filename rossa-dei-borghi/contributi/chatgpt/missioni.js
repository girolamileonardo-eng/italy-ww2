// Rossa dei Borghi — motore di missioni indipendente dalla grafica.
// Coordinate e r in metri; dt in secondi, velocita in m/s, danni cumulativi 0..1.
// disponibili(x,z) restituisce indici dell'elenco; inizia(i) restituisce boolean.
// Le catene sono per mezzo: la prima missione di ciascuna è già sbloccata.
// aggiorna() restituisce un array di stringhe nell'ordine degli eventi.
// stato().ultimo contiene esito e premio da accreditare UNA volta su 'consegnato'.
const VELOCITA = {piedi:1.6,auto:17,autobus:13,treno:24,barca:12,aereo:55,elicottero:32};
const ALIAS = {
  auto:['auto','sportiva','berlina','ammiraglia','suv','familiare','utilitaria','pattuglia','taxi','furgone'],
  autobus:['autobus','pulmino','bus'],
  treno:['treno','treno_merci','treno_regionale','treno_veloce','tram'],
  barca:['barca','motoscafo','traghetto','yacht','vela','barca_vela','barca_pesca','gommone'],
  aereo:['aereo','jet','aereo_elica','aereo_linea','aereo_privato'],
  elicottero:['elicottero'],piedi:['piedi','a_piedi','pedone']
};
const norm = v=>String(v??'').trim().toLowerCase().replace(/\s+/g,'_');
const oknum = Number.isFinite;
const clamp = (x,a,b)=>Math.max(a,Math.min(b,x));
function categoria(v){
  if(v==null||v==='')return 'piedi';
  if(typeof v==='object')v=v.tipo??v.categoria??v.mezzo;
  const k=norm(v);return Object.keys(ALIAS).find(c=>ALIAS[c].includes(k))||k;
}
function punto(v){
  return v&&oknum(v.x)&&oknum(v.z)?{x:v.x,z:v.z,r:oknum(v.r)&&v.r>0?v.r:15}:null;
}
const copia = x=>JSON.parse(JSON.stringify(x));
export function creaMissioni(elenco, luoghi) {
  if(!Array.isArray(elenco)||!luoghi||typeof luoghi!=='object')throw new TypeError('Elenco e luoghi non validi');
  const punti=Object.create(null);
  for(const [nome,val] of Object.entries(luoghi))punti[nome]=punto(val);
  const missioni=elenco.map((m,i)=>{
    const mezzo=categoria(m?.mezzo),da=punti[m?.da],a=punti[m?.a];
    const valido=!!(m&&typeof m.titolo==='string'&&da&&a&&VELOCITA[mezzo]&&oknum(m.premio)&&m.premio>=0);
    const distanza=valido?Math.hypot(a.x-da.x,a.z-da.z):0;
    const limite=valido?Math.ceil(45+1.9*Math.max(0,distanza-da.r-a.r)/VELOCITA[mezzo]):0;
    return {i,titolo:m?.titolo??'',testo:m?.testo??'',da:m?.da,a:m?.a,mezzo,premio:valido?Math.round(m.premio):0,origine:da,destinazione:a,valido,limite,precedente:null};
  });
  const antecedenti={};
  for(const m of missioni)if(m.valido){m.precedente=antecedenti[m.mezzo]??null;antecedenti[m.mezzo]=m.i;}
  let completate=new Set(),attiva=null,ultimo=null;
  const sbloccata=m=>m?.valido&&!completate.has(m.i)&&(m.precedente===null||completate.has(m.precedente));
  const dentro=(p,x,z)=>p&&oknum(x)&&oknum(z)&&Math.hypot(x-p.x,z-p.z)<=p.r;
  const pubblica=m=>({i:m.i,titolo:m.titolo,testo:m.testo,da:m.da,a:m.a,mezzo:m.mezzo,premio:m.premio,limite:m.limite});
  function disponibili(x,z){
    if(attiva||!oknum(x)||!oknum(z))return [];
    return missioni.filter(m=>sbloccata(m)&&dentro(m.origine,x,z)).map(m=>m.i);
  }
  function inizia(i){
    if(attiva||!Number.isInteger(i)||!sbloccata(missioni[i]))return false;
    const m=missioni[i];
    attiva={i,fase:'partenza',tempo:0,limite:m.limite,danniCarico:0,ultimoDanno:null,partenzaDaEmettere:true};
    ultimo=null;return true;
  }
  function termina(esito,motivo){
    const a=attiva,m=missioni[a.i];
    const premio=esito==='consegnata'?Math.round(m.premio*(1-.8*a.danniCarico)):0;
    if(esito==='consegnata')completate.add(m.i);
    ultimo={i:m.i,esito,motivo,premio,danniCarico:a.danniCarico,tempo:a.tempo};
    attiva=null;return ultimo;
  }
  function aggiorna(dt,giocatore={}){
    if(!attiva||!oknum(dt)||dt<0)return [];
    const e=[],a=attiva,m=missioni[a.i],g=giocatore||{};
    if(a.partenzaDaEmettere){e.push('partenza');a.partenzaDaEmettere=false;}
    const tempoPre=a.tempo;a.tempo=Math.min(a.limite,a.tempo+dt);
    if(Math.floor(a.tempo)!==Math.floor(tempoPre))e.push('tempo');
    if(a.tempo>=a.limite){termina('fallita','tempo');e.push('fallita');return e;}
    const mezzoGiusto=categoria(g.mezzo)===m.mezzo;
    const fermo=oknum(g.velocita)&&Math.abs(g.velocita)<=(m.mezzo==='piedi'?2.5:2);
    const dano=oknum(g.danni)?clamp(g.danni,0,1):null;
    if(a.fase==='partenza'){
      if(mezzoGiusto&&fermo&&dentro(m.origine,g.x,g.z)){
        a.fase='raccolto';a.ultimoDanno=dano;e.push('raccolto');
      }
      return e; // mai raccogliere e consegnare nello stesso aggiornamento
    }
    if(mezzoGiusto&&dano!==null){
      if(a.ultimoDanno!==null)a.danniCarico=clamp(a.danniCarico+Math.max(0,dano-a.ultimoDanno),0,1);
      a.ultimoDanno=dano;
    }else if(!mezzoGiusto){a.ultimoDanno=null;}
    if(a.danniCarico>=1){termina('fallita','carico');e.push('fallita');return e;}
    if(mezzoGiusto&&fermo&&dentro(m.destinazione,g.x,g.z)){
      termina('consegnata','arrivo');e.push('consegnato');
    }
    return e;
  }
  function annulla(){
    if(!attiva)return false;termina('annullata','annullata');return true;
  }
  function stato(){
    return {attiva:attiva?{...pubblica(missioni[attiva.i]),...copia(attiva),rimanente:Math.max(0,attiva.limite-attiva.tempo)}:null,
      ultimo:ultimo?copia(ultimo):null,completate:[...completate].sort((a,b)=>a-b),
      sbloccate:missioni.filter(sbloccata).map(m=>m.i),
      elenco:missioni.map(m=>({...pubblica(m),valida:m.valido,completata:completate.has(m.i),sbloccata:sbloccata(m)}))};
  }
  // Nessun premio viene ri-emesso dopo carica. Il gioco salva anche il suo portafoglio.
  function salva(){return copia({versione:1,completate:[...completate],attiva,ultimo});}
  function carica(dati){
    if(typeof dati==='string'){try{dati=JSON.parse(dati);}catch{return false;}}
    if(!dati||dati.versione!==1||!Array.isArray(dati.completate))return false;
    const c=new Set(dati.completate);
    for(const i of c){const m=missioni[i];if(!Number.isInteger(i)||!m?.valido||(m.precedente!==null&&!c.has(m.precedente)))return false;}
    let a=null;
    if(dati.attiva!=null){
      const v=dati.attiva,m=missioni[v.i];
      if(!Number.isInteger(v.i)||!m?.valido||c.has(v.i)||(m.precedente!==null&&!c.has(m.precedente))||!['partenza','raccolto'].includes(v.fase)||!oknum(v.tempo)||v.tempo<0||v.tempo>=m.limite||!oknum(v.danniCarico)||v.danniCarico<0||v.danniCarico>=1||
         (v.ultimoDanno!==null&&(!oknum(v.ultimoDanno)||v.ultimoDanno<0||v.ultimoDanno>1)))return false;
      a={i:v.i,fase:v.fase,tempo:v.tempo,limite:m.limite,danniCarico:v.danniCarico,ultimoDanno:v.ultimoDanno,partenzaDaEmettere:!!v.partenzaDaEmettere};
    }
    completate=c;attiva=a;ultimo=null;return true;
  }
  return {disponibili,inizia,aggiorna,annulla,stato,salva,carica};
}

