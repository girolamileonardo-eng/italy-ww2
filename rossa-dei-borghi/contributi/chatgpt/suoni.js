// Rossa dei Borghi — audio procedurale, senza risorse esterne.
// giri, gas e volume: 0..1; velocita: m/s; distanza: metri.
// Il chiamante sblocca AudioContext con resume() durante un gesto utente.
const clamp = (n, min=0, max=1) => Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));
const MOTORI = {
  // frequenza base, escursione, forma, armonica, rumore, filtro, pulsazione
  auto:       [31,105,'triangle','sawtooth',.16,1050,0],
  sportiva:   [43,220,'sawtooth','triangle',.13,1800,0],
  camion:     [22,62,'triangle','square',.30,700,0],
  moto:       [42,185,'sawtooth','square',.18,1900,0],
  treno:      [27,95,'triangle','sawtooth',.55,1100,7],
  tram:       [48,190,'sine','triangle',.40,1600,0],
  elicottero: [24,22,'triangle','sawtooth',.55,1300,15],
  aereo_elica:[32,85,'triangle','sawtooth',.46,1550,26],
  jet:        [55,125,'sine','triangle',.85,3400,0],
  motoscafo:  [35,125,'sawtooth','triangle',.48,1250,0],
  traghetto:  [18,45,'triangle','square',.48,620,4],
  carro:      [24,72,'triangle','square',.58,650,9]
};
const AMBIENTI = {
  // filtro, frequenza, Q, intensità, pulsazione, profondità
  mare:      ['lowpass',650,.6,.34,.19,.15],
  citta:     ['bandpass',380,.65,.16,.13,.06],
  stazione:  ['bandpass',520,.65,.21,.38,.07],
  aeroporto: ['lowpass',1200,.65,.18,.11,.08],
  bosco:     ['highpass',2200,.65,.12,.31,.06],
  neve:      ['lowpass',450,.55,.09,.16,.035],
  pioggia:   ['highpass',1350,.55,.29,.49,.035],
  vento:     ['bandpass',270,.65,.29,.24,.14]
};
export const TIPI_MOTORE = Object.freeze(Object.keys(MOTORI));
export const TIPI_AMBIENTE = Object.freeze(Object.keys(AMBIENTI));
export const TIPI_SUONO = Object.freeze(['clacson','clacson_treno','sirena_nave','porta_treno','annuncio','passo','freno','urto','gabbiano','campana','moneta','missione_ok','missione_no','sparo','esplosione']);

export function creaSuoni(ctx, uscita = ctx.destination) {
  // Un unico buffer condiviso, generato localmente. Nessun timer JavaScript.
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate*3), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  let seed = 19381;
  for (let i=0;i<samples.length;i++) {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    samples[i] = seed/2147483648-1;
  }
  const now = () => ctx.currentTime;
  const target = (p,v,t=.045) => {
    p.cancelScheduledValues(now());
    p.setTargetAtTime(v,now(),t);
  };
  function gruppo() {
    const nodi=[], sorgenti=[];
    const add = n => (nodi.push(n),n);
    const gain = (v=0) => {const n=add(ctx.createGain());n.gain.value=v;return n;};
    const osc = (tipo,f) => {const n=add(ctx.createOscillator());n.type=tipo;n.frequency.value=f;sorgenti.push(n);return n;};
    const rumore = () => {const n=add(ctx.createBufferSource());n.buffer=buffer;n.loop=true;sorgenti.push(n);return n;};
    const filtro = (tipo,f,q=.7) => {const n=add(ctx.createBiquadFilter());n.type=tipo;n.frequency.value=f;n.Q.value=q;return n;};
    let pulito=false;
    const pulisci = () => {if(pulito)return;pulito=true;for(const n of nodi){n.onended=null;try{n.disconnect();}catch{}}};
    const avvia = () => {for(const n of sorgenti)n.start(now());};
    function termina(t) {
      // L'ultimo onended libera anche filtri e gain, senza dipendere da setTimeout.
      let rimasti=sorgenti.length;
      if(!rimasti){pulisci();return;}
      for(const n of sorgenti){n.onended=()=>{if(--rimasti===0)pulisci();};try{n.stop(t);}catch{if(--rimasti===0)pulisci();}}
    }
    return {gain,osc,rumore,filtro,avvia,termina};
  }
  function continuo(g,master,regola) {
    let attivo=true;
    const ferma=()=>{if(!attivo)return;attivo=false;target(master.gain,0,.022);g.termina(now()+.16);};
    return {imposta(v={}){if(attivo)regola(v||{});},ferma};
  }
  function motore(tipo) {
    const p=MOTORI[tipo];
    if(!p) throw new RangeError('Motore sconosciuto: '+tipo);
    const [base,range,w1,w2,noise,cut,pulse]=p;
    const g=gruppo(), a=g.osc(w1,base), b=g.osc(w2,base*2.03);
    const ga=g.gain(.32),gb=g.gain(.11),n=g.rumore(),nf=g.filtro('lowpass',cut),gn=g.gain(noise);
    const f=g.filtro('lowpass',cut), master=g.gain(0);
    a.connect(ga).connect(f);b.connect(gb).connect(f);n.connect(nf).connect(gn).connect(f);
    f.connect(master).connect(uscita);
    // Con pulsazione: 11 nodi totali (9 senza). Modula il rumore, non il volume utente.
    if(pulse){const l=g.osc('sine',pulse),lg=g.gain(noise*.45);l.connect(lg).connect(gn.gain);}
    let s={giri:.15,gas:0,velocita:0,volume:0};
    g.avvia();
    return continuo(g,master,v=>{
      s={...s,...v};
      const r=clamp(s.giri), gas=clamp(s.gas), speed=clamp(s.velocita,0,180);
      const hz=base+range*r+Math.min(speed,75)*.12;
      target(a.frequency,hz);target(b.frequency,hz*(tipo==='tram'?3.02:2.03));
      target(f.frequency,Math.min(ctx.sampleRate*.45,cut*(.55+1.25*r+.45*gas)));
      target(nf.frequency,Math.min(ctx.sampleRate*.45,cut*(.7+speed/90)));
      target(ga.gain,.23+.17*gas);target(gb.gain,.065+.12*r);
      target(gn.gain,noise*(.55+.35*gas+.4*Math.min(speed/35,1)));
      target(master.gain,clamp(s.volume)*.43);
    });
  }
  function ambiente(tipo) {
    const p=AMBIENTI[tipo];if(!p)throw new RangeError('Ambiente sconosciuto: '+tipo);
    const [ft,hz,q,level,rate,depth]=p;
    const g=gruppo(),n=g.rumore(),f=g.filtro(ft,hz,q),shape=g.gain(level),master=g.gain(0);
    const l=g.osc('sine',rate),lg=g.gain(depth);
    n.connect(f).connect(shape).connect(master).connect(uscita);l.connect(lg).connect(shape.gain);
    // Ronzio elettrico distante in aeroporto/stazione, traffico basso in città.
    if(['aeroporto','stazione','citta'].includes(tipo)){
      const o=g.osc('triangle',tipo==='aeroporto'?82:55),og=g.gain(.025);o.connect(og).connect(master);
    }
    g.avvia();
    return continuo(g,master,v=>{if('volume'in v)target(master.gain,clamp(v.volume)*.64,.12);});
  }
  function suona(tipo,{volume=1,distanza=0}={}) {
    if(!TIPI_SUONO.includes(tipo))throw new RangeError('Suono sconosciuto: '+tipo);
    const vol=clamp(volume)/(1+Math.pow(clamp(distanza,0,100000)/28,1.35));
    if(vol===0)return;
    const g=gruppo(),t=now(),out=g.gain(vol*.65);out.connect(uscita);
    let dur=0;
    function inviluppo(p,start,len,peak,attack=.012){
      p.setValueAtTime(0,t);
      p.setValueAtTime(0,t+start);
      p.linearRampToValueAtTime(peak,t+start+Math.min(attack,len*.3));
      p.exponentialRampToValueAtTime(.0001,t+start+len-.006);
      p.linearRampToValueAtTime(0,t+start+len);
      dur=Math.max(dur,start+len);
    }
    function tono(hz,end,start,len,peak,w='sine',attack=.012){
      const o=g.osc(w,hz),a=g.gain(0);o.connect(a).connect(out);
      o.frequency.setValueAtTime(hz,t+start);
      o.frequency.exponentialRampToValueAtTime(Math.max(1,end),t+start+len);
      inviluppo(a.gain,start,len,peak,attack);
    }
    function soffio(ft,hz,end,start,len,peak,q=.7,attack=.012){
      const n=g.rumore(),f=g.filtro(ft,hz,q),a=g.gain(0);n.connect(f).connect(a).connect(out);
      f.frequency.setValueAtTime(hz,t+start);f.frequency.exponentialRampToValueAtTime(end,t+start+len);
      inviluppo(a.gain,start,len,peak,attack);
    }
    switch(tipo){
      case 'clacson': tono(385,378,0,.43,.33,'triangle',.025);tono(485,479,0,.43,.24,'square',.025);break;
      case 'clacson_treno': tono(165,160,0,1.18,.37,'triangle',.06);tono(221,217,0,1.18,.23,'sawtooth',.06);break;
      case 'sirena_nave': tono(87,75,0,1.65,.48,'triangle',.17);tono(174,151,0,1.65,.20,'sine',.17);break;
      case 'porta_treno': soffio('bandpass',1700,420,0,.55,.45);tono(350,170,.45,.16,.18,'triangle');break;
      case 'annuncio': tono(740,740,0,.8,.42);tono(1480,1480,0,.48,.12);break;
      case 'passo': soffio('lowpass',750,160,0,.18,.36);tono(105,50,0,.13,.24,'sine',.004);break;
      case 'freno': soffio('bandpass',2900,650,0,.85,.48,2,.07);break;
      case 'urto': soffio('lowpass',1250,150,0,.35,.53,.7,.004);tono(88,30,0,.3,.28);break;
      case 'gabbiano': tono(1250,820,0,.23,.25,'triangle');tono(1420,930,.24,.38,.28,'triangle');break;
      case 'campana': tono(440,438,0,1.9,.38);tono(1054,1049,0,1.32,.22);tono(1770,1762,0,.72,.10);break;
      case 'moneta': tono(1450,1900,0,.16,.32);tono(2450,1950,0,.22,.21);break;
      case 'missione_ok': tono(659,659,0,.24,.30);tono(1047,1047,.18,.44,.28);break;
      case 'missione_no': tono(220,154,0,.48,.36,'triangle');break;
      case 'sparo': soffio('highpass',3200,450,0,.19,.62,.7,.003);tono(130,42,0,.14,.27);break;
      case 'esplosione': soffio('lowpass',2300,80,0,1.6,.64,.7,.003);tono(95,25,0,.85,.32);break;
    }
    g.avvia();g.termina(t+dur+.025);
  }
  return {motore,ambiente,suona};
}

