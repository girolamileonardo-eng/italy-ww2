// SOCCORSI — suoni WebAudio generati (nessun file esterno), stile metro.js:
// contesto creato al primo gesto, tutto protetto: senza AudioContext o con
// autoplay bloccato non crasha mai, semplicemente resta muto finché non si sblocca.
// Volume moderato, cala con la distanza dall'ascoltatore (giocatore), con pan stereo.
//
// Collegamento:
//   import {creaSuoniSoccorsi} from './soccorsi-suoni.js';
//   const suoni = creaSuoniSoccorsi();
//   suoni.collegaGesto();                 // sblocco al primo click/tasto
//   suoni.setListener(giocatore.x, giocatore.z, yaw);
//   suoni.sirenaAmbulanza(idMezzo, x, z); // start (o aggiorna posizione se già attiva)
//   suoni.sirenaPompieri(idMezzo, x, z);
//   suoni.fermaSirena(idMezzo);
//   suoni.campana(x,z); suoni.portone(x,z); suoni.serranda(x,z);
//   suoni.pompa(id,x,z); suoni.fermaPompa(id);
//   suoni.getto(id,x,z); suoni.fermaGetto(id);
//   suoni.elicottero(id,x,z); suoni.fermaElicottero(id);
//   suoni.tromba(x,z); suoni.bipMonitor(x,z);
//   ogni frame: suoni.aggiorna({idMezzo:{x,z}, ...})  // posizioni sorgenti attive

export function creaSuoniSoccorsi(opzioni = {}) {
  let AC = null, master = null, rumoreBuf = null, gestoCollegato = false;
  const ascoltatore = { x: 0, z: 0, yaw: 0 };
  const voci = new Map(); // id -> {tipo,x,z,gain,pan,nodi[],timer,ferma()}
  const volumeMaster = Math.min(1, Math.max(0, opzioni.volume ?? 0.55));

  const pronto = () => { // crea/riprende il contesto; false se impossibile (mai eccezioni)
    try {
      if (typeof window === 'undefined') return false;
      if (!AC) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return false;
        AC = new Ctx();
        const comp = AC.createDynamicsCompressor();
        comp.threshold.value = -18; comp.ratio.value = 6;
        master = AC.createGain(); master.gain.value = volumeMaster;
        master.connect(comp).connect(AC.destination);
        rumoreBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
        const d = rumoreBuf.getChannelData(0); let ult = 0;
        for (let i = 0; i < d.length; i++) { const b = Math.random() * 2 - 1; ult = (ult + .02 * b) / 1.02; d[i] = ult * 3.0; }
      }
      if (AC.state === 'suspended') AC.resume();
      return AC.state !== 'closed';
    } catch (e) { return false; }
  };

  // guadagno da distanza: pieno entro ~8 m, poi cala dolce, muto oltre ~260 m
  const guadagnoDistanza = (x, z) => {
    const dx = x - ascoltatore.x, dz = z - ascoltatore.z, d = Math.hypot(dx, dz);
    if (d > 260) return 0;
    return 1 / (1 + Math.pow(Math.max(0, d - 6) / 26, 1.7));
  };
  const panDi = (x, z) => {
    const dx = x - ascoltatore.x, dz = z - ascoltatore.z, d = Math.hypot(dx, dz) || 1;
    // destra dell'ascoltatore: (sin(yaw), cos(yaw)) come in metro.js
    return Math.max(-.85, Math.min(.85, (dx * Math.sin(ascoltatore.yaw) + dz * Math.cos(ascoltatore.yaw)) / d));
  };

  // uscita spaziale per una voce/one-shot: gain(distanza) -> pan -> master
  const uscita = (x, z, livello) => {
    const g = AC.createGain(); g.gain.value = livello * guadagnoDistanza(x, z);
    let nodo = g;
    if (AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = panDi(x, z); g.connect(p); nodo = p; }
    nodo.connect(master);
    return { gain: g, pan: nodo === g ? null : nodo, livello };
  };
  const aggiornaUscita = (v) => {
    if (!AC || !v.gain) return;
    const t = AC.currentTime;
    v.gain.gain.setTargetAtTime(v.livello * guadagnoDistanza(v.x, v.z), t, .08);
    if (v.pan) v.pan.pan.setTargetAtTime(panDi(v.x, v.z), t, .08);
  };

  const osc = (tipo, freq, dest, gainVal) => {
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = tipo; o.frequency.value = freq; g.gain.value = gainVal ?? 1;
    o.connect(g).connect(dest); o.start();
    return { o, g };
  };
  const rumore = (dest, tipoFiltro, freq, q, gainVal) => {
    const s = AC.createBufferSource(); s.buffer = rumoreBuf; s.loop = true;
    const f = AC.createBiquadFilter(); f.type = tipoFiltro; f.frequency.value = freq; f.Q.value = q ?? .8;
    const g = AC.createGain(); g.gain.value = gainVal ?? 1;
    s.connect(f).connect(g).connect(dest); s.start();
    return { s, f, g };
  };
  const registra = (id, tipo, x, z, out, nodi, timer) => {
    ferma(id, true);
    const v = { id, tipo, x, z, ...out, nodi, timer: timer || null };
    voci.set(id, v); return v;
  };
  function ferma(id, immediato) {
    const v = voci.get(id); if (!v) return;
    voci.delete(id);
    try {
      if (v.timer) clearInterval(v.timer);
      const t = AC ? AC.currentTime : 0;
      if (v.gain && !immediato) v.gain.gain.setTargetAtTime(0, t, .12);
      const stopAt = t + (immediato ? 0 : .45);
      (v.nodi || []).forEach(n => { try { (n.o || n.s || n).stop(stopAt); } catch (e) {} });
    } catch (e) {}
  }
  // se la voce esiste già aggiorna solo posizione e ritorna true
  const sposta = (id, x, z) => { const v = voci.get(id); if (!v) return false; v.x = x; v.z = z; aggiornaUscita(v); return true; };

  // ---- sirene bitonali italiane: alternanza netta di due frequenze (LFO quadra) ----
  function sirena(id, tipo, x, z) {
    if (sposta(id, x, z)) return;
    if (!pronto()) return;
    try {
      const amb = tipo === 'ambulanza';
      const out = uscita(x, z, amb ? .16 : .20);
      const filtro = AC.createBiquadFilter(); filtro.type = 'lowpass';
      filtro.frequency.value = amb ? 2600 : 1700; filtro.Q.value = .6; filtro.connect(out.gain);
      const base = amb ? 800 : 515, salto = amb ? 155 : 105; // amb 645/955 Hz, pompieri 410/620 Hz
      const nodi = [];
      const principale = osc(amb ? 'square' : 'sawtooth', base, filtro, amb ? .5 : .42); nodi.push(principale);
      const armonica = osc('sine', base * 2, filtro, .16); nodi.push(armonica);
      const lfo = AC.createOscillator(); lfo.type = 'square'; lfo.frequency.value = amb ? 1.45 : .92;
      const lfoG = AC.createGain(); lfoG.gain.value = salto;
      lfo.connect(lfoG); lfoG.connect(principale.o.frequency);
      const lfoG2 = AC.createGain(); lfoG2.gain.value = salto * 2;
      lfo.connect(lfoG2); lfoG2.connect(armonica.o.frequency);
      lfo.start(); nodi.push({ o: lfo });
      registra(id, 'sirena-' + tipo, x, z, out, nodi);
    } catch (e) {}
  }

  // ---- one-shot generico con inviluppo ----
  function colpo(x, z, livello, costruisci) {
    if (!pronto()) return;
    try { costruisci(uscita(x, z, livello).gain, AC.currentTime); } catch (e) {}
  }
  const inviluppo = (g, t, picco, attacco, durata) => {
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(.0002, picco), t + attacco);
    g.gain.exponentialRampToValueAtTime(.0001, t + durata);
  };

  const api = {
    sblocca: () => pronto(),
    collegaGesto() {
      if (gestoCollegato || typeof window === 'undefined' || !window.addEventListener) return;
      gestoCollegato = true;
      const vai = () => pronto();
      window.addEventListener('pointerdown', vai, { passive: true });
      window.addEventListener('keydown', vai);
      window.addEventListener('touchstart', vai, { passive: true });
    },
    setListener(x, z, yaw) { ascoltatore.x = x || 0; ascoltatore.z = z || 0; if (yaw != null) ascoltatore.yaw = yaw; voci.forEach(aggiornaUscita); },
    aggiornaListener(x, z, yaw) { api.setListener(x, z, yaw); },
    setDistanza(id, distanza) { const v = voci.get(id); if (v) { v.x = ascoltatore.x + distanza; v.z = ascoltatore.z; aggiornaUscita(v); } },
    aggiorna(posizioni) { // {id:{x,z}} oppure Map; sposta le voci attive e ricalcola volumi
      if (!posizioni) { voci.forEach(aggiornaUscita); return; }
      const it = posizioni instanceof Map ? posizioni.entries() : Object.entries(posizioni);
      for (const [id, p] of it) if (p) sposta(id, p.x, p.z);
    },
    attive: () => [...voci.keys()],

    sirenaAmbulanza: (id, x, z) => sirena(id, 'ambulanza', x, z),
    sirenaPompieri: (id, x, z) => sirena(id, 'pompieri', x, z),
    fermaSirena: (id) => ferma(id),

    tromba(x, z, durata = .9) { // tromba bitonale ad aria (due note gravi insieme)
      colpo(x, z, .30, (dest, t) => {
        [349, 440].forEach(f => {
          const o = AC.createOscillator(), g = AC.createGain(), fl = AC.createBiquadFilter();
          o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .94, t);
          o.frequency.exponentialRampToValueAtTime(f, t + .07);
          fl.type = 'lowpass'; fl.frequency.value = 1400;
          inviluppo(g, t, .5, .05, durata);
          o.connect(fl).connect(g).connect(dest); o.start(t); o.stop(t + durata + .05);
        });
      });
    },
    campana(x, z, colpi = 3) { // campana caserma: parziali inarmoniche, colpi ripetuti
      colpo(x, z, .34, (dest, t) => {
        for (let k = 0; k < colpi; k++) {
          const tk = t + k * .55;
          [[659, .55, 1.6], [1319, .28, 1.1], [1976, .14, .7], [2637, .07, .45]].forEach(([f, a, dur]) => {
            const o = AC.createOscillator(), g = AC.createGain();
            o.type = 'sine'; o.frequency.value = f;
            inviluppo(g, tk, a, .008, dur);
            o.connect(g).connect(dest); o.start(tk); o.stop(tk + dur + .05);
          });
        }
      });
    },
    portone(x, z, apertura = true) { // portone sezionale: motore, rotelle, tonfo finale
      colpo(x, z, .26, (dest, t) => {
        const dur = 2.6;
        const r = rumore(dest, 'lowpass', 240, .7, 0); inviluppo(r.g, t, .8, .25, dur); r.s.stop(t + dur + .1);
        const m = AC.createOscillator(), mg = AC.createGain();
        m.type = 'sawtooth'; m.frequency.setValueAtTime(apertura ? 72 : 88, t);
        m.frequency.linearRampToValueAtTime(apertura ? 96 : 68, t + dur);
        const mf = AC.createBiquadFilter(); mf.type = 'lowpass'; mf.frequency.value = 420;
        inviluppo(mg, t, .16, .2, dur);
        m.connect(mf).connect(mg).connect(dest); m.start(t); m.stop(t + dur + .1);
        for (let k = 0; k < 7; k++) { // scatti delle sezioni
          const tk = t + .3 + k * .32, s = AC.createBufferSource(); s.buffer = rumoreBuf;
          const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900 + k * 90; f.Q.value = 4;
          const g = AC.createGain(); inviluppo(g, tk, .25, .01, .12);
          s.connect(f).connect(g).connect(dest); s.start(tk); s.stop(tk + .15);
        }
        const tonfo = AC.createOscillator(), tg = AC.createGain();
        tonfo.type = 'sine'; tonfo.frequency.setValueAtTime(74, t + dur);
        tonfo.frequency.exponentialRampToValueAtTime(42, t + dur + .25);
        inviluppo(tg, t + dur, .7, .01, .35);
        tonfo.connect(tg).connect(dest); tonfo.start(t + dur); tonfo.stop(t + dur + .4);
      });
    },
    serranda(x, z) { // serranda avvolgibile del vano: lamelle metalliche che scorrono
      colpo(x, z, .22, (dest, t) => {
        const dur = 1.5;
        const r = rumore(dest, 'bandpass', 2100, .9, 0); inviluppo(r.g, t, .55, .12, dur); r.s.stop(t + dur + .1);
        for (let k = 0; k < 11; k++) {
          const tk = t + k * .13, s = AC.createBufferSource(); s.buffer = rumoreBuf;
          const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600 + (k % 3) * 500; f.Q.value = 6;
          const g = AC.createGain(); inviluppo(g, tk, .3, .008, .09);
          s.connect(f).connect(g).connect(dest); s.start(tk); s.stop(tk + .12);
        }
      });
    },
    bipMonitor(x, z) { // bip monitor multiparametrico
      colpo(x, z, .14, (dest, t) => {
        const o = AC.createOscillator(), g = AC.createGain();
        o.type = 'sine'; o.frequency.value = 880;
        inviluppo(g, t, .8, .012, .16);
        o.connect(g).connect(dest); o.start(t); o.stop(t + .2);
      });
    },
    monitor(id, x, z) { // bip ripetuto ogni secondo (barella/ambulanza ferma)
      if (sposta(id, x, z)) return;
      if (!pronto()) return;
      const out = uscita(x, z, 1); // il bip usa la sua uscita a distanza
      const v = registra(id, 'monitor', x, z, out, []);
      const bip = () => { if (voci.get(id) === v) api.bipMonitor(v.x, v.z); };
      bip(); v.timer = setInterval(bip, 1000);
    },
    fermaMonitor: (id) => ferma(id),

    pompa(id, x, z) { // motopompa: motore grave + ronzio idraulico
      if (sposta(id, x, z)) return;
      if (!pronto()) return;
      try {
        const out = uscita(x, z, .24), nodi = [];
        nodi.push(osc('sawtooth', 86, out.gain, .30));
        nodi.push(osc('square', 172, out.gain, .10));
        const r = rumore(out.gain, 'bandpass', 520, 1.1, .55); nodi.push(r);
        const lfo = AC.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 7.5;
        const lg = AC.createGain(); lg.gain.value = 130; lfo.connect(lg).connect(r.f.frequency); lfo.start();
        nodi.push({ o: lfo });
        registra(id, 'pompa', x, z, out, nodi);
      } catch (e) {}
    },
    fermaPompa: (id) => ferma(id),
    getto(id, x, z) { // getto d'acqua della lancia: fruscio acuto modulato
      if (sposta(id, x, z)) return;
      if (!pronto()) return;
      try {
        const out = uscita(x, z, .20), nodi = [];
        const r = rumore(out.gain, 'bandpass', 2900, .55, .9); nodi.push(r);
        nodi.push(rumore(out.gain, 'highpass', 5200, .7, .35));
        const lfo = AC.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 3.1;
        const lg = AC.createGain(); lg.gain.value = 700; lfo.connect(lg).connect(r.f.frequency); lfo.start();
        nodi.push({ o: lfo });
        registra(id, 'getto', x, z, out, nodi);
      } catch (e) {}
    },
    fermaGetto: (id) => ferma(id),
    elicottero(id, x, z) { // rotore: battito grave a ~12 Hz + turbina
      if (sposta(id, x, z)) return;
      if (!pronto()) return;
      try {
        const out = uscita(x, z, .30), nodi = [];
        const chop = AC.createGain(); chop.gain.value = .55; chop.connect(out.gain);
        const r = rumore(chop, 'lowpass', 420, .8, .95); nodi.push(r);
        nodi.push(osc('sine', 54, chop, .55));
        nodi.push(osc('triangle', 108, chop, .22));
        const lfo = AC.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 12.4;
        const lg = AC.createGain(); lg.gain.value = .42; lfo.connect(lg).connect(chop.gain); lfo.start();
        nodi.push({ o: lfo });
        nodi.push(rumore(out.gain, 'bandpass', 3400, 2.2, .05)); // fischio turbina
        registra(id, 'elicottero', x, z, out, nodi);
      } catch (e) {}
    },
    fermaElicottero: (id) => ferma(id),
    ferma: (id) => ferma(id),
    fermaTutto() { [...voci.keys()].forEach(id => ferma(id)); },
    distruggi() { api.fermaTutto(); try { if (AC) AC.close(); } catch (e) {} AC = null; master = null; },
  };
  return api;
}

export const SuoniSoccorsi = creaSuoniSoccorsi;
export default creaSuoniSoccorsi;
