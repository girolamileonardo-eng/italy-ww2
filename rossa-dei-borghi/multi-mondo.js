// Sincronizzazione del mondo, capozona, interpolazione, passeggeri, guerra, treni e minimappa
// per il multigiocatore di "Il Regno dei 3 Comuni". Zero allocazioni nel ciclo per fotogramma.
import * as THREE from 'three';
import { codificaGioc, codificaMezzo, codificaZona } from './multi-rete.js';

const ang = (a) => {
  let r = (a + Math.PI) % (Math.PI * 2);
  return r < 0 ? r + Math.PI : r - Math.PI;
};
const lerpAng = (a, b, t) => a + ang(b - a) * t;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// I tipi di mezzo sono quelli veri del gioco, nello stesso ordine per tutti (stessa versione = stesso elenco)
let TIPI_MEZZI = [];
const TIPO_IDX = new Map();
const COL_NESSUNO = 0xfffffffe;

const POSE = ['fermo', 'cammina', 'corre', 'mira', 'mira', 'pugno', 'calcio', 'fermo', 'moto', 'fermo'];
const NOMI_INTERNI = ['', 'metro', 'stazione', 'aeroporto', 'locale'];

function idInterno(L) {
  const g = L.giu?.();
  if (!g) return 0;
  if (g === L.metro) return 1;
  if (g === L.stazioneInt) return 2;
  if (g === L.aeroInt) return 3;
  return 4;
}

// Crea uno sprite leggero sopra la testa dell'amico (nome + barra vita + stato pausa)
function creaEtichetta(nome, col) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 76;
  const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(2.2, 0.65, 1);
  sp.frustumCulled = false;

  let ulNome = '', ulHp = -1, ulPausa = null;
  const aggiorna = (n, hp, pausa) => {
    const h = Math.max(0, Math.min(100, Math.round(hp)));
    if (n === ulNome && h === ulHp && pausa === ulPausa) return;
    ulNome = n; ulHp = h; ulPausa = pausa;
    ctx.clearRect(0, 0, 256, 76);
    ctx.fillStyle = 'rgba(20, 10, 12, 0.78)';
    ctx.fillRect(10, 6, 236, 62);
    ctx.strokeStyle = col;
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 6, 236, 62);
    ctx.fillStyle = '#fff6e6';
    ctx.font = '700 28px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pausa ? n + ' (pausa)' : n, 128, 28);
    // Barra vita
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(26, 48, 204, 12);
    ctx.fillStyle = h < 35 ? '#e04848' : col;
    ctx.fillRect(26, 48, Math.round(204 * (h / 100)), 12);
    tex.needsUpdate = true;
  };
  aggiorna(nome, 100, false);
  return { sp, aggiorna, dispose() { tex.dispose(); mat.dispose(); } };
}

export function creaMondo({ S, L, W, G, C, rete, suAvviso, getTrenoInfo }) {
  // Mappa amici remoti: num -> stato interpolato + sprite + treno remoto
  const amici = new Map();
  // Mappa mezzi remoti: mgId -> { m, buf: [], lastT, ownerNum, mezzoNum }
  const mezziRem = new Map();
  // Mappa omini di zona remoti: key -> { o, tx, ty, tz, tyaw, lastT }
  const ominiRem = new Map();
  // Mezzi locali con mgId assegnato
  let contMezzi = 1;
  let contOmini = 1;

  TIPI_MEZZI = L.mgTipi || [];
  TIPI_MEZZI.forEach((k, i) => TIPO_IDX.set(k, i));
  const cessati = new Map(); // mezzi passati di mano: i pacchetti in ritardo non li fanno riapparire
  const _figure = [];
  const _bersagli = [];
  let tMiei = 0, giroZona = 0, giroMiei = 0, tMira = 0, firmaGuerra = '', attesaT = 0;

  let fuocoAmico = false;
  let capoZona = true;
  let capoZonaNum = 0;

  // Timer invio (15 Hz giocatore/mezzo, 1 Hz se fermo, 8 Hz zona, 0.5 Hz capozona, 1.5 s guerra)
  let tInvGioc = 0;
  let ulGesto = 0;
  let tInvZona = 0;
  let tCapoZ = 0;
  let tGuerra = 0;
  let ulPos = { x: 0, y: 0, z: 0, yaw: 0, inM: null };

  // Oggetti riutilizzati per zero allocazioni nel ciclo
  const _giocD = {
    inMezzo: false, inTreno: false, pausa: false, mira: false, trenoDir: 1,
    posa: 0, ar: 0, fz: 1, hp: 100, x: 0, y: 0, z: 0, yaw: 0, pit: 0, vx: 0, vz: 0,
    interno: 0, trenoLinea: 0, mezzoNum: -1, trenoS: 0, mezzoOwner: 0, fase: 0,
  };
  const _mezzoD = {
    rott: false, fz: -1, pol: false, soc: false, col: 0xcccccc,
    x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, v: 0, st: 0, tor: 0, alz: 0, gir: 0, hpPct: 100, vy: 0,
    pilotaNum: 0, passNum: 0,
  };
  const _zMezzi = [];
  const _zOmini = [];

  // Contenitore 3D per etichette amici (non tocca la scena quando fuori dal multigiocatore)
  const grpMulti = new THREE.Group();
  grpMulti.name = 'multigiocatore';
  S.add(grpMulti);

  const assicuraAmico = (g) => {
    let a = amici.get(g.num);
    if (!a) {
      const et = creaEtichetta(g.nome, g.col);
      grpMulti.add(et.sp);
      a = {
        num: g.num, peerId: g.peerId, nome: g.nome, col: g.col, fz: g.fz,
        x: 0, y: 0, z: 0, yaw: 0, pit: 0, vx: 0, vz: 0,
        hp: 100, ar: 0, posa: 0, mira: false, pausa: false, interno: 0,
        inMezzo: false, inTreno: false, trenoLinea: 0, trenoS: 0, trenoDir: 1,
        mezzoOwner: 0, mezzoNum: -1, fase: 0,
        buf: [], lastRx: 0, et,
        trenoMesh: null,
        hasPos: false,
        om: { mgAmico: g.num, x: 0, y: -999, z: 0, yaw: 0, v: 0, vx: 0, vz: 0, hp: 100, giu: 0, mira: 0, pit: 0, calc: 0, pug: 0, arm: 0, fz: g.fz, ptf: g.fz, pt: ((g.num * 2) % 9) + 1, pf: 0, sc: 1, c: {} },
      };
      amici.set(g.num, a);
    } else {
      a.nome = g.nome; a.col = g.col; a.peerId = g.peerId; a.fz = g.fz;
    }
    return a;
  };

  const rimuoviAmico = (num) => {
    const a = amici.get(num);
    if (!a) return;
    grpMulti.remove(a.et.sp);
    a.et.dispose();
    if (a.trenoMesh) { grpMulti.remove(a.trenoMesh); a.trenoMesh = null; }
    // Se ero passeggero sul suo mezzo, scendi subito
    if (L.mgPass && L.mgPass.pilotaNum === num) scendiPasseggero();
    // Rimuovi eventuali mezzi/omini remoti posseduti da questo giocatore
    pulisciRemotiDi(num);
    amici.delete(num);
  };

  const pulisciRemotiDi = (ownerNum) => {
    for (const [id, rec] of mezziRem) {
      if (rec.ownerNum === ownerNum) {
        eliminaMezzoRem(id, rec);
      }
    }
    for (const [id, rec] of ominiRem) {
      if (rec.ownerNum === ownerNum) {
        if (rec.o) rec.o.via = 1;
        ominiRem.delete(id);
      }
    }
  };

  const eliminaMezzoRem = (id, rec) => {
    const m = rec.m;
    if (m) {
      if (L.mgPass?.mezzo === m) scendiPasseggero();
      const idx = L.mezzi.indexOf(m);
      if (idx >= 0) L.mezzi.splice(idx, 1);
      m.g?.parent?.remove(m.g);
      if (m.rim?.g) m.rim.g.parent?.remove(m.rim.g);
    }
    mezziRem.delete(id);
  };

  // ---------------- PASSEGGERI ----------------
  const saliPasseggero = (m) => {
    if (!m || !m.mgRemoto || m.rott || L.io.in || L.mgPass) return false;
    if (m.torre && m.mgPassNum && m.mgPassNum !== rete.mioNum) { suAvviso?.('Il posto al cannone è già occupato'); return false; }
    L.mgPass = { mezzo: m, pilotaNum: m.mgPilota || m.mgOwner, mgId: m.mgId };
    rete.broadcastSicuro({ t: 'pass', mgId: m.mgId, su: 1, num: rete.mioNum });
    suAvviso?.(m.torre
      ? 'Sei al cannone del carro! Punta col mouse e spara col clic. E per scendere.'
      : 'Sei salito come passeggero. Puoi sparare con pistola o mitra. E per scendere.');
    return true;
  };

  const scendiPasseggero = () => {
    const ps = L.mgPass;
    if (!ps) return;
    const m = ps.mezzo;
    L.mgPass = null;
    rete.broadcastSicuro({ t: 'pass', mgId: ps.mgId, su: 0, num: rete.mioNum });
    if (m && m.p) {
      const o = { x: m.p.x - Math.sin(m.yaw) * (m.W / 2 + 1.1), z: m.p.z - Math.cos(m.yaw) * (m.W / 2 + 1.1) };
      L.spingi?.(o, 0.4, m.p.y);
      L.io.x = o.x;
      L.io.z = o.z;
      L.io.y = L.terra ? L.terra(o.x, o.z, m.p.y + 1) : m.p.y;
      L.io.vy = 0;
    }
  };

  // ---------------- INTERPOLAZIONE ----------------
  const pushSnap = (buf, snap) => {
    buf.push(snap);
    if (buf.length > 8) buf.shift();
  };

  const campiona = (buf, nowMs) => {
    const n = buf.length;
    if (!n) return null;
    const tRender = nowMs - 120; // 120 ms di ritardo per movimento fluido senza scatti
    if (n === 1 || tRender <= buf[0].ts) return { a: buf[0], b: buf[0], f: 0, extra: 0 };
    if (tRender >= buf[n - 1].ts) {
      const extra = Math.min(0.25, (tRender - buf[n - 1].ts) / 1000); // max 250 ms estrapolazione
      return { a: buf[n - 1], b: buf[n - 1], f: 0, extra };
    }
    for (let i = n - 2; i >= 0; i--) {
      if (buf[i].ts <= tRender) {
        const dt = Math.max(1, buf[i + 1].ts - buf[i].ts);
        return { a: buf[i], b: buf[i + 1], f: clamp((tRender - buf[i].ts) / dt, 0, 1), extra: 0 };
      }
    }
    return { a: buf[0], b: buf[0], f: 0, extra: 0 };
  };

  // ---------------- RICEZIONE PACCHETTI BINARI ----------------
  const suStatoGioc = (pkt) => {
    const g = rete.giocatori.get(pkt.num);
    if (!g || pkt.num === rete.mioNum) return;
    const a = assicuraAmico(g);
    g.pausa = pkt.pausa;
    g.fz = pkt.fz;
    const now = performance.now();
    a.lastRx = now;
    a.hp = pkt.hp;
    a.ar = pkt.ar;
    a.posa = pkt.posa;
    a.mira = pkt.mira;
    a.pausa = pkt.pausa;
    a.interno = pkt.interno;
    a.inMezzo = pkt.inMezzo;
    a.inTreno = pkt.inTreno;
    a.trenoLinea = pkt.trenoLinea;
    a.trenoS = pkt.trenoS;
    a.trenoDir = pkt.trenoDir;
    a.mezzoOwner = pkt.mezzoOwner;
    a.mezzoNum = pkt.mezzoNum;
    a.fase = pkt.fase;
    a.hasPos = true;
    pushSnap(a.buf, {
      ts: now, x: pkt.x, y: pkt.y, z: pkt.z,
      yaw: pkt.yaw, pit: pkt.pit, vx: pkt.vx, vz: pkt.vz, ix: pkt.ix, iy: pkt.iy, iz: pkt.iz,
    });
  };

  const assicuraMezzoRem = (mgId, ownerNum, mezzoNum, tipoIdx, col, fz, x, y, z, yaw, pol, soc) => {
    const ces = cessati.get(mgId);
    if (ces) { if (performance.now() - ces < 5000) return null; cessati.delete(mgId); }
    let rec = mezziRem.get(mgId);
    // un viaggio rapido o una pulizia può averlo tolto dalla scena: si ricrea
    if (rec && !rec.m.g.parent) { eliminaMezzoRem(mgId, rec); rec = null; }
    if (!rec) {
      const k = TIPI_MEZZI[tipoIdx] || 'suv';
      if (!L.mezzo) return null;
      // l'auto parcheggiata che il mio amico ha appena preso qui non deve restare doppia
      for (const q of L.mezzi.slice()) if (q.fermo && !q.mgRemoto && !q.guida && q.k === k && Math.hypot(q.p.x - x, q.p.z - z) < 7) L.mgTogli?.(q);
      const m = L.mezzo(k, x, z, yaw, { fz, col: col === COL_NESSUNO ? undefined : col });
      if (!m) return null;
      m.mgId = mgId;
      m.mgOwner = ownerNum;
      m.mgRemoto = true;
      m.mgPilota = 0;
      m.ai = null;
      m.fermo = false;
      m.pol = !!pol;
      m.soc = !!soc;
      m.p.set(x, y, z);
      m.g.position.set(x, y, z);
      if (k === 'truppa' && fz === 1) m.su9 = L.uominiSu?.(10);
      rec = { m, buf: [], lastT: performance.now(), ownerNum, mezzoNum };
      mezziRem.set(mgId, rec);
    }
    return rec;
  };

  const suStatoMezzo = (pkt) => {
    if (pkt.ownerNum === rete.mioNum) return;
    const mgId = pkt.ownerNum + ':' + pkt.mezzoNum;
    const rec = assicuraMezzoRem(
      mgId, pkt.ownerNum, pkt.mezzoNum, pkt.tipoIdx, pkt.col, pkt.fz,
      pkt.x, pkt.y, pkt.z, pkt.yaw, pkt.pol, pkt.soc
    );
    if (!rec) return;
    const now = performance.now();
    rec.lastT = now;
    rec.m.mgPilota = pkt.pilotaNum;
    rec.m.mgPassNum = pkt.passNum;
    if (pkt.rott && !rec.m.rott) L.mgBrucia?.(rec.m);
    rec.m.rott = pkt.rott;
    rec.zona = false;
    rec.m.hp = (pkt.hpPct / 100) * (rec.m.hp0 || 100);
    pushSnap(rec.buf, {
      ts: now, x: pkt.x, y: pkt.y, z: pkt.z,
      yaw: pkt.yaw, pitch: pkt.pitch, roll: pkt.roll,
      v: pkt.v, vy: pkt.vy, st: pkt.st, tor: pkt.tor, alz: pkt.alz, gir: pkt.gir,
    });
  };

  const suStatoZona = (pkt) => {
    if (!pkt.plotone && (capoZona || pkt.ownerNum !== capoZonaNum)) return;
    const now = performance.now();
    // Aggiorna mezzi di zona
    for (const zm of pkt.mezzi) {
      const mgId = pkt.ownerNum + ':' + zm.id;
      const rec = assicuraMezzoRem(mgId, pkt.ownerNum, zm.id, zm.tipoIdx, zm.col, zm.fz, zm.x, zm.y, zm.z, zm.yaw, zm.pol, false);
      if (!rec) continue;
      rec.lastT = now;
      rec.zona = true;
      if (zm.rott && !rec.m.rott) L.mgBrucia?.(rec.m);
      rec.m.rott = zm.rott;
      rec.m.mgAi = zm.ai;
      pushSnap(rec.buf, {
        ts: now, x: zm.x, y: zm.y, z: zm.z,
        yaw: zm.yaw, pitch: 0, roll: 0, v: zm.v, vy: 0, st: 0, tor: 0, alz: 0, gir: 0,
      });
    }
    // Aggiorna omini di zona (solo se abbiamo L.omini)
    for (const zo of pkt.omini) {
      const key = pkt.ownerNum + ':' + zo.id;
      let rec = ominiRem.get(key);
      if (!rec) {
        // Riusa un omino libero in L.omini se presente
        const o = L.mgMetti?.({ fz: zo.fz, arm: zo.arm ? 1 : 0, x: zo.x, y: zo.y, z: zo.z, yaw: zo.yaw, mira: 0 });
        if (!o) continue;
        o.mgRemoto = true;
        o.mgId = key;
        o.fz = zo.fz;
        o.arm = zo.arm ? 1 : 0;
        o.hp = zo.hp;
        o.x = zo.x; o.y = zo.y; o.z = zo.z; o.yaw = zo.yaw;
        o.ai = null; o.sch = null; o.seg = 0; o.meta = null;
        rec = { o, plo: pkt.plotone, ownerNum: pkt.ownerNum, tx: zo.x, ty: zo.y, tz: zo.z, tyaw: zo.yaw, lastT: now };
        ominiRem.set(key, rec);
      }
      {const e = Math.max(60, now - rec.lastT) / 1000, vv = Math.hypot(zo.x - rec.tx, zo.z - rec.tz) / e; rec.v = (rec.v || 0) * 0.5 + Math.min(7, vv) * 0.5;}
      rec.lastT = now;
      rec.tx = zo.x; rec.ty = zo.y; rec.tz = zo.z; rec.tyaw = zo.yaw;
      rec.o.hp = zo.hp;
      rec.o.fz = zo.fz;
      rec.o.arm = zo.arm ? 1 : 0;
      rec.o.mira = zo.mira ? 1 : 0;
      rec.o.giu = zo.giu ? Math.max(0.5, rec.o.giu || 0.5) : 0;
    }
  };

  // ---------------- EVENTI SICURI ----------------
  const suEvento = (fromNum, msg) => {
    const t = msg.t;
    if (t === 'regole') {
      fuocoAmico = !!msg.fuocoAmico;
      return;
    }
    if (t === 'clima') {
      if (['giorno', 'tramonto', 'notte'].includes(msg.ora)) W.setOra?.(msg.ora);
      if (['sereno', 'pioggia', 'neve', 'nebbia'].includes(msg.tempo)) W.setTempo?.(msg.tempo);
      return;
    }
    if (t === 'gustav') { if (!(msg.on || msg.v) || (isFinite(msg.x) && isFinite(msg.z))) L.gustav?.eco(msg); return; }
    if (t === 'atomica') { if (typeof msg.id === 'string') L.atom?.lancia(msg.id, true); return; }
    if (t === 'guerra') {
      const on = !!msg.on;
      // la guerra che comincia: stesso avvio di chi gioca da solo (contatori, colonne, avvisi)
      if (on && !L.guerra) {
        if (msg.stadio >= 1 && msg.stadio <= 10) { L.stadio = msg.stadio | 0; L.finita = 0; if (L.stadio > 5) L.rigio?.rasoSubito?.(); }
        if (Array.isArray(msg.presidi) && L.presidi) for (let i = 0; i < 3; i++) L.presidi[i] = msg.presidi[i] && !msg.arresi?.[i] ? 1 : 0;
        L.mgNoNet = true;
        try { L.comanda?.(); } finally { L.mgNoNet = false; }
      }
      if (Array.isArray(msg.perdite) && msg.perdite.length === 3) {
        for (let i = 0; i < 3; i++) {
          const v = Number(msg.perdite[i]);
          if (Number.isFinite(v) && v >= 0 && v <= 50000) L.perdite[i] = v;
        }
      }
      if (Array.isArray(msg.arresi) && msg.arresi.length === 3 && L.arresi) {
        for (let i = 0; i < 3; i++) {
          const prev = L.arresi[i];
          const next = msg.arresi[i] ? 1 : 0;
          if (next && !prev && L.gu?.resa) {
            L.gu.resa(i);
          } else {
            L.arresi[i] = next;
          }
        }
      }
      if (Array.isArray(msg.presidi) && msg.presidi.length === 3 && L.presidi) {
        for (let i = 0; i < 3; i++) L.presidi[i] = msg.presidi[i] ? 1 : 0;
      }
      if (!on && L.guerra) { L.mgNoNet = true; try { L.comanda?.(); } finally { L.mgNoNet = false; } }
      return;
    }
    if (t === 'perdita' && rete.sonoCapo) {
      const fz = Number(msg.fz) | 0;
      const n = clamp(Number(msg.n) || 1, 1, 10);
      if (L.guerra && fz >= 0 && fz <= 2 && !L.arresi?.[fz]) {
        if (L.totale) { L.es?.giu(fz === 2 ? 1 : fz, n > 1); if (fz === 0 && L.perdite[0] >= L.soglia(0)) L.gu?.resa?.(0); }
        else if (L.es && L.st && fz !== 1) { L.es.giu(fz, n > 1); if (L.perdite[fz] >= L.soglia(fz)) L.gu?.resa?.(fz); }
        else if (fz === 1) L.perdite[1] = Math.min((L.perdite[1] || 0) + n * 0.25, 360); // Castel Sant'Elia vince sempre
        else {
          L.perdite[fz] = (L.perdite[fz] || 0) + n;
          if (L.perdite[fz] >= (L.soglia?.(fz) || 800)) L.gu?.resa?.(fz);
        }
        inviaStatoGuerra();
      }
      return;
    }
    if (t === 'boom') {
      const x = Number(msg.x), y = Number(msg.y), z = Number(msg.z);
      const r = clamp(Number(msg.r) || 5, 1, 20);
      if (Number.isFinite(x + y + z) && Math.abs(x) < 30000 && Math.abs(z) < 30000) {
        // Effetto visivo/sonoro senza ricalcolare doppio danno
        const dan = clamp(Number(msg.dan) || 0, 0, 400);
        L.mgEco = true;
        try { L.boom?.(x, y, z, r, dan, null); } finally { L.mgEco = false; }
      }
      return;
    }
    if (t === 'sparo') {
      const ox = Number(msg.ox), oy = Number(msg.oy), oz = Number(msg.oz);
      const dx = Number(msg.dx), dy = Number(msg.dy), dz = Number(msg.dz);
      if (!Number.isFinite(ox + oy + oz + dx + dy + dz)) return;
      const dist = Math.hypot(ox - C.position.x, oz - C.position.z);
      if (dist < 450) {
        L.mgSparo?.(ox, oy, oz, dx, dy, dz, msg.tipo === 'cannone' ? 'cannone' : 'colpo');
      }
      return;
    }
    if (t === 'dannoGioc') {
      if (Number(msg.targetNum) !== rete.mioNum) return;
      if (!msg.nemico && !fuocoAmico) return;
      const dan = clamp(Number(msg.dan) || 0, 0, 120);
      if (dan > 0 && L.io.hp > 0) {
        L.mgNoNet = true;
        try { L.mgFerisciIo?.(dan); } finally { L.mgNoNet = false; }
        if (!msg.nemico) suAvviso?.((rete.giocatori.get(fromNum)?.nome || 'Un amico') + ' ti ha colpito!');
      }
      return;
    }
    if (t === 'dannoMezzo') {
      const m = L.mezzi?.find(x => x.mgId === msg.mgId);
      if (!m || m.mgRemoto) return;
      if (m.guida === L.io && L.guerra) return; // In guerra il mezzo del giocatore è indistruttibile
      const dan = clamp(Number(msg.dan) || 0, 0, 200);
      if (dan > 0) {
        L.mgColpisciMezzo?.(m, dan);
      }
      return;
    }
    if (t === 'prendi') {
      // Contesa mezzo: risponde il capozona (o il proprietario)
      const m = L.mezzi?.find(x => x.mgId === msg.mgId);
      if (!m || m.mgRemoto) return; // risponde solo chi ha davvero quel mezzo
      const libero = !m.guida && !m.mgPilota && !m.rott && !(m.fz >= 0 && m.ai);
      if (libero) {
        rete.broadcastSicuro({ t: 'okPrendi', mgId: msg.mgId, chi: fromNum });
        // da adesso è suo: qui sparisce e torna subito come mezzo guidato da lui
        cessati.set(msg.mgId, performance.now());
        L.mgTogli?.(m);
      } else {
        rete.broadcastSicuro({ t: 'okPrendi', mgId: msg.mgId, chi: m?.mgPilota || (m?.guida === L.io ? rete.mioNum : 0) });
      }
      return;
    }
    if (t === 'okPrendi') {
      if (L.mgAttesaMezzo && L.mgAttesaMezzo.mgId === msg.mgId) {
        const m = L.mgAttesaMezzo.m;
        L.mgAttesaMezzo = null;
        if (Number(msg.chi) === rete.mioNum && m && !m.rott) {
          mezziRem.delete(msg.mgId);
          cessati.set(msg.mgId, performance.now());
          m.mgRemoto = false;
          m.mgPilota = 0;
          m.mgAi = false;
          m.mgOwner = rete.mioNum;
          m.mgNum = 0;
          m.mgId = null;
          L.mgNoNet = true;
          try { L.entraIn?.(m); } finally { L.mgNoNet = false; }
        } else if (m && !m.rott) {
          if (m.mgPilota) saliPasseggero(m);
          else suAvviso?.('Questo mezzo è occupato');
        }
      } else {
        const rec = mezziRem.get(msg.mgId);
        if (rec && Number(msg.chi) && !rec.m.mgPilota) { eliminaMezzoRem(msg.mgId, rec); cessati.set(msg.mgId, performance.now()); }
      }
      return;
    }
    if (t === 'cannonePass') {
      // Il passeggero sul mio carro armato comanda la torretta e il cannone
      const m = L.io.in;
      if (m && m.torre && m.mgId === msg.mgId) {
        m.mgPassNum = fromNum;
        if (Number.isFinite(msg.tor)) m.tor = clamp(Number(msg.tor), -Math.PI, Math.PI);
        if (Number.isFinite(msg.alz)) m.alz = clamp(Number(msg.alz), -0.25, 0.65);
        if (msg.spara) L.mgSparaCarro?.(m);
      }
      return;
    }
    if (t === 'pass') {
      const m = L.mezzi?.find(x => x.mgId === msg.mgId);
      if (m && !m.mgRemoto) m.mgPassNum = msg.su ? fromNum : 0;
      return;
    }
    if (t === 'chiedeGuerra') {
      if (rete.sonoCapo) {
        suAvviso?.((rete.giocatori.get(fromNum)?.nome || 'Un amico') + (L.guerra ? ' chiede la pace' : ' vuole la battaglia'));
        L.comanda?.();
      }
      return;
    }
    if (t === 'dannoOmino') {
      const n = L.omini?.find(o => o.mgNum && (rete.mioNum + ':' + o.mgNum) === msg.id && !o.via);
      const a = amici.get(fromNum);
      if (n && n !== L.io && !n.mgRemoto && n.hp > 0) L.mgFerisci?.(n, clamp(Number(msg.dan) || 0, 0, 400), a?.om || null, !!msg.mani);
      return;
    }
    if (t === 'colpito') {
      const g = rete.giocatori.get(Number(msg.num));
      if (g) suAvviso?.(g.nome + ' è stato colpito');
      return;
    }
  };

  // ---------------- CAPOZONA (450 m con 60 m di isteresi -> 420 / 480 m) ----------------
  const aggiornaCapoZona = () => {
    const mio = L.pos ? L.pos() : L.io;
    let bestNum = rete.mioNum;
    const soglia = capoZona ? 420 : 480;
    for (const a of amici.values()) {
      if (!a.hasPos || a.num >= rete.mioNum) continue;
      const d = Math.hypot(a.x - mio.x, a.z - mio.z);
      if (d < soglia && a.num < bestNum) bestNum = a.num;
    }
    const nuovo = bestNum === rete.mioNum;
    capoZonaNum = bestNum;
    if (nuovo !== capoZona) {
      capoZona = nuovo;
      L.mgCapoZona = capoZona;
      if (capoZona) {
        // Riprendo il comando della mia zona: pulisco i mezzi/omini di zona remoti
        for (const [id, rec] of mezziRem) {
          if (rec.zona) eliminaMezzoRem(id, rec);
        }
        for (const [id, rec] of ominiRem) {
          if (rec.plo) continue;
          if (rec.o) rec.o.via = 1;
          ominiRem.delete(id);
        }
      } else {
        // Cedo la zona: elimino traffico/omini locali non guidati così non ci sono doppioni
        for (const m of (L.mezzi || []).slice()) {
          if (m.mgRemoto || m.guida === L.io || m.mio || m.plo || m.fermo || m.pol || m.soc) continue;
          const idx = L.mezzi.indexOf(m);
          if (idx >= 0) L.mezzi.splice(idx, 1);
          m.g?.parent?.remove(m.g);
        }
        for (const n of L.omini || []) {
          if (n !== L.io && !n.mgRemoto && !n.plo) n.via = 1;
        }
      }
    }
    L.mgCapoZona = capoZona;
  };

  // ---------------- INVIO STATO ----------------
  const inviaStatoGuerra = () => {
    if (!rete.sonoCapo) return;
    rete.broadcastSicuro({
      t: 'guerra',
      on: !!L.guerra,
      stadio: L.nst || L.stadio || 1,
      perdite: L.perdite ? L.perdite.slice(0, 3) : [0, 0, 0],
      arresi: L.arresi ? L.arresi.slice(0, 3) : [0, 0, 0],
      presidi: L.presidi ? L.presidi.slice(0, 3) : [0, 0, 0],
    });
  };

  const statoInizialeCapo = () => ({
    regole: { fuocoAmico },
    crateri: (L.atom?.fatti || []).map((q) => q.id),
    clima: { ora: W.ora || 'giorno', tempo: W.tempo || 'sereno' },
    guerra: {
      on: !!L.guerra,
      stadio: L.nst || L.stadio || 1,
      perdite: L.perdite ? L.perdite.slice(0, 3) : [0, 0, 0],
      arresi: L.arresi ? L.arresi.slice(0, 3) : [0, 0, 0],
      presidi: L.presidi ? L.presidi.slice(0, 3) : [0, 0, 0],
    },
  });

  const applicaStatoIniziale = (st) => {
    if (!st) return;
    if (st.regole) fuocoAmico = !!st.regole.fuocoAmico;
    if (st.clima) suEvento(rete.capoNum, { t: 'clima', ...st.clima });
    if (Array.isArray(st.crateri)) L.atom?.subito(st.crateri.filter((x) => typeof x === 'string').slice(0, 8));
    if (st.guerra) suEvento(rete.capoNum, { t: 'guerra', ...st.guerra });
  };

  const inviaMioStato = () => {
    const io = L.io;
    if (!io) return;
    const p = L.pos ? L.pos() : io;
    const m = io.in;
    const inTreno = G.mode === 'drive';
    const tr = inTreno ? getTrenoInfo?.() : null;

    if (m && !m.mgId) {
      m.mgOwner = rete.mioNum;
      m.mgNum = contMezzi++;
      m.mgId = rete.mioNum + ':' + m.mgNum;
    }

    let posa = 0;
    if (io.hp <= 0 || io.giu > 0.1) posa = 7;
    else if (L.mgPass) posa = 9;
    else if (m && m.t === 'moto') posa = 8;
    else if (io.calc > 0) posa = 6;
    else if (io.pug > 0) posa = 5;
    else if (io.sp > 0.2) posa = 4;
    else if (io.mira > 0.5) posa = 3;
    else if (io.v > 4.5) posa = 2;
    else if (io.v > 0.3) posa = 1;

    const d = _giocD;
    d.inMezzo = !!m;
    d.inTreno = inTreno;
    d.pausa = document.hidden;
    d.mira = io.mira > 0.4;
    d.trenoDir = tr?.dir ?? 1;
    d.posa = posa;
    d.ar = io.ar || 0;
    d.fz = io.fz ?? 1;
    d.hp = io.hp ?? 100;
    {const D9 = L.giu?.(); d.ix = D9 ? C.position.x : 0; d.iy = D9 ? C.position.y - 1.62 : 0; d.iz = D9 ? C.position.z : 0;}
    d.x = tr ? tr.x : (m ? m.p.x : p.x);
    d.y = tr ? tr.y : (m ? m.p.y : p.y);
    d.z = tr ? tr.z : (m ? m.p.z : p.z);
    d.yaw = tr ? tr.yaw : (m ? m.yaw : (L.giu?.() ? L.cy : io.yaw));
    d.pit = io.pit || 0;
    d.vx = m ? Math.cos(m.yaw) * (m.v || 0) : Math.cos(io.dir || io.yaw) * (io.v || 0);
    d.vz = m ? -Math.sin(m.yaw) * (m.v || 0) : -Math.sin(io.dir || io.yaw) * (io.v || 0);
    d.interno = idInterno(L);
    d.trenoLinea = tr?.lineaIdx ?? 0;
    d.trenoS = tr?.s ?? 0;
    d.mezzoOwner = m ? (m.mgOwner || rete.mioNum) : (L.mgPass ? L.mgPass.pilotaNum : 0);
    d.mezzoNum = m ? (m.mgNum || 0) : -1;
    d.fase = ((io.ph || 0) % (Math.PI * 2)) / (Math.PI * 2);

    const bufG = codificaGioc(rete.prossimoSeq(), rete.mioNum, d);
    rete.broadcastVeloce(bufG);

    if (m && !m.mgRemoto) inviaMezzo(m, rete.mioNum);
  };

  // un mezzo mio, guidato o lasciato lì: stato completo a chi è vicino
  const inviaMezzo = (m, pilota) => {
    if (!m.mgNum) { m.mgOwner = rete.mioNum; m.mgNum = contMezzi++; m.mgId = rete.mioNum + ':' + m.mgNum; }
    {
      const md = _mezzoD;
      md.rott = !!m.rott;
      md.fz = m.fz ?? -1;
      md.pol = !!m.pol;
      md.soc = !!m.soc;
      md.col = m.col ?? COL_NESSUNO;
      md.x = m.p.x; md.y = m.p.y; md.z = m.p.z;
      md.yaw = m.yaw || 0; md.pitch = m.pitch || 0; md.roll = m.roll || 0;
      md.v = m.v || 0; md.vy = m.vy || 0; md.st = m.st || 0;
      md.tor = m.tor || 0; md.alz = m.alz || 0; md.gir = m.gir || 0;
      md.hpPct = m.hp0 ? (m.hp / m.hp0) * 100 : 100;
      md.pilotaNum = pilota;
      md.passNum = m.mgPassNum || 0;
      const tipoIdx = TIPO_IDX.get(m.k) ?? 0;
      const bufM = codificaMezzo(rete.prossimoSeq(), m.mgOwner || rete.mioNum, m.mgNum || 1, tipoIdx, md);
      rete.broadcastVeloce(bufM, (destNum) => {
        const a = amici.get(destNum);
        return !a || !a.hasPos || Math.hypot(a.x - m.p.x, a.z - m.p.z) <= 500;
      });
    }
  };

  const dVicino = (x, z) => {
    let b = 1e9;
    for (const a of amici.values()) if (a.hasPos) b = Math.min(b, Math.hypot(a.x - x, a.z - z));
    return b;
  };

  // mezzi miei lasciati in giro, pattuglie e soccorsi che seguono me: li mando io, chiunque comandi la zona
  const inviaMiei = () => {
    giroMiei++;
    let n = 0;
    for (const m of L.mezzi || []) {
      if (m.mgRemoto || m.guida === L.io || !(m.mio || m.plo || m.pol || m.soc)) continue;
      if (Math.abs(m.v || 0) < 0.2 && giroMiei % 8) continue;
      if (dVicino(m.p.x, m.p.z) > 500) continue;
      inviaMezzo(m, 0);
      if (++n >= 18) break;
    }
  };

  // il mio plotone viaggia con me, chiunque comandi la zona
  const _plo = [];
  const inviaPlotone = () => {
    if (!L.plo?.on || !amici.size) return;
    _plo.length = 0;
    for (const u of L.plo.U) {
      const o = u.n;
      if (!o || o.via || dVicino(o.x, o.z) > 400) continue;
      if (!o.mgNum) o.mgNum = contOmini++;
      _plo.push({ id: o.mgNum, fz: o.fz ?? -1, arm: true, giu: false, mira: o.mira > 0.5, hp: 90, x: o.x, y: o.y, z: o.z, yaw: o.yaw || 0 });
    }
    if (_plo.length) rete.broadcastVeloce(codificaZona(rete.prossimoSeq(), rete.mioNum, [], _plo, 1));
  };

  const inviaZona = () => {
    if (!capoZona || !amici.size) return;
    const mio = L.pos ? L.pos() : L.io;
    // Verifica se c'è almeno un amico vicino entro 450 m
    let vicini = false;
    for (const a of amici.values()) {
      if (a.hasPos && Math.hypot(a.x - mio.x, a.z - mio.z) <= 500) { vicini = true; break; }
    }
    if (!vicini) return;

    _zMezzi.length = 0;
    for (const m of L.mezzi || []) {
      if (m.mgRemoto || m.guida === L.io || m.mio || m.plo || m.fermo || m.pol || m.soc) continue;
      if (Math.hypot(m.p.x - mio.x, m.p.z - mio.z) > 420) continue;
      if (!m.mgNum) { m.mgOwner = rete.mioNum; m.mgNum = contMezzi++; m.mgId = rete.mioNum + ':' + m.mgNum; }
      _zMezzi.push({
        id: m.mgNum, tipoIdx: TIPO_IDX.get(m.k) ?? 0, rott: !!m.rott, fz: m.fz ?? -1, pol: !!m.pol, ai: !!m.ai,
        x: m.p.x, y: m.p.y, z: m.p.z, yaw: m.yaw || 0, v: m.v || 0, col: m.col ?? COL_NESSUNO, d: dVicino(m.p.x, m.p.z),
      });
    }

    _zOmini.length = 0;
    for (const o of L.omini || []) {
      if (o === L.io || o.via || o.in || o.mgRemoto || o.plo) continue;
      if (Math.hypot(o.x - mio.x, o.z - mio.z) > 320) continue;
      if (!o.mgNum) o.mgNum = contOmini++;
      _zOmini.push({
        id: o.mgNum, fz: o.fz ?? -1, arm: !!o.arm, giu: o.giu > 0.1, mira: o.mira > 0.5,
        hp: o.hp || 0, x: o.x, y: o.y, z: o.z, yaw: o.yaw || 0, d: dVicino(o.x, o.z),
      });
    }

    // i più vicini agli amici a ogni giro, gli altri a turno: così passa anche una battaglia intera
    _zMezzi.sort((a, b) => a.d - b.d);
    _zOmini.sort((a, b) => a.d - b.d);
    giroZona++;
    const pezzi = Math.max(1, Math.ceil(_zMezzi.length / 28), Math.ceil(_zOmini.length / 32));
    for (let q = 0; q < pezzi && q < 5; q++) {
      if (q && (giroZona + q) % 2) continue;
      const buf = codificaZona(rete.prossimoSeq(), rete.mioNum, _zMezzi.slice(q * 28, q * 28 + 28), _zOmini.slice(q * 32, q * 32 + 32));
      rete.broadcastVeloce(buf, (destNum) => {
        const a = amici.get(destNum);
        return a && a.hasPos && Math.hypot(a.x - mio.x, a.z - mio.z) <= 500;
      });
    }
  };

  // ---------------- PASSO OGNI FOTOGRAMMA (obiettivo < 2 ms) ----------------
  const passo = (dt) => {
    if (!rete.connesso) return;
    const now = performance.now();

    // 1. Invii periodici (invio immediato se cambia il mezzo guidato!)
    const p = L.pos ? L.pos() : L.io;
    const cambioMezzo = (L.io?.in || null) !== ulPos.inM;
    // anche da fermi un gesto (pugno, calcio, mira, cambio d'arma) parte subito, e così la sua fine
    const gI = L.io, gesto = (gI.pug > 0 ? 1 : 0) + (gI.calc > 0 ? 2 : 0) + (gI.mira > 0.4 ? 4 : 0) + (gI.giu > 0.1 ? 8 : 0) + (gI.ar || 0) * 16;
    const fermo = !(gesto & 3) && gesto === ulGesto && !cambioMezzo && Math.hypot((p.x || 0) - ulPos.x, (p.z || 0) - ulPos.z) < 0.05 && Math.abs((L.io?.yaw || 0) - ulPos.yaw) < 0.03;
    const periodoG = cambioMezzo ? 0 : (fermo ? 1.0 : (1 / 15));
    tInvGioc += dt;
    if (tInvGioc >= periodoG) {
      tInvGioc = 0;
      ulGesto = gesto;
      ulPos.x = p.x || 0; ulPos.y = p.y || 0; ulPos.z = p.z || 0; ulPos.yaw = L.io?.yaw || 0; ulPos.inM = L.io?.in || null;
      inviaMioStato();
    }

    tCapoZ += dt;
    if (tCapoZ >= 0.5) { tCapoZ = 0; aggiornaCapoZona(); }

    tInvZona += dt;
    if (tInvZona >= 0.125) { tInvZona = 0; inviaZona(); inviaPlotone(); if (amici.size) inviaMiei(); }
    if (rete.sonoCapo) {
      const f9 = (L.guerra ? 1 : 0) + '|' + (L.arresi || []).join('') + '|' + (L.presidi || []).join('');
      if (f9 !== firmaGuerra) { firmaGuerra = f9; inviaStatoGuerra(); }
    }
    if (L.mgAttesaMezzo) { attesaT += dt; if (attesaT > 2) { attesaT = 0; L.mgAttesaMezzo = null; } } else attesaT = 0;

    if (rete.sonoCapo && L.guerra) {
      tGuerra += dt;
      if (tGuerra >= 1.5) { tGuerra = 0; inviaStatoGuerra(); }
    }

    // 2. Aggiorna passeggero locale se su un mezzo remoto
    if (L.mgPass) {
      const m = L.mgPass.mezzo;
      if (!m || m.rott || !L.mezzi.includes(m)) {
        scendiPasseggero();
      } else {
        const c = Math.cos(m.yaw), s = -Math.sin(m.yaw);
        L.io.x = m.p.x - s * 0.45;
        L.io.y = m.p.y + 0.4;
        L.io.z = m.p.z + c * 0.45;
        L.io.vy = 0;
        if (m.torre) {
          // Passeggero sul carro: punta la torretta e invia gli angoli al pilota
          const w = ang(L.cy - m.yaw);
          m.tor = w;
          m.alz = clamp(L.cp + 0.05, -0.2, 0.6);
          if (m.torre) m.torre.rotation.y = m.tor;
          if (m.canna) m.canna.rotation.z = m.alz;
          tMira += dt;
          if (tMira > 0.1) { tMira = 0; rete.broadcastSicuro({ t: 'cannonePass', mgId: L.mgPass.mgId, tor: m.tor, alz: m.alz }); }
        }
      }
    }

    // 3. Interpola e disegna gli amici (strato L.F.strati.amici + etichette <= 120 m)
    const mioInt = idInterno(L);
    _figure.length = 0;
    _bersagli.length = 0;
    const mioP = L.pos ? L.pos() : L.io;
    for (const a of amici.values()) {
      const smp = campiona(a.buf, now);
      if (smp) {
        const { a: s0, b: s1, f, extra } = smp;
        a.x = s0.x + (s1.x - s0.x) * f + s1.vx * extra;
        a.y = s0.y + (s1.y - s0.y) * f;
        a.z = s0.z + (s1.z - s0.z) * f + s1.vz * extra;
        a.yaw = lerpAng(s0.yaw, s1.yaw, f);
        a.pit = s0.pit + (s1.pit - s0.pit) * f;
      }
      const vicinoP = Math.hypot(a.x - mioP.x, a.z - mioP.z);
      const stessoSpazio = a.interno === mioInt && (!mioInt || vicinoP < 80);
      let px = a.x, py = a.y, pz = a.z;
      if (mioInt && stessoSpazio && smp) {
        const { a: s0, b: s1, f } = smp;
        px = s0.ix + (s1.ix - s0.ix) * f; py = s0.iy + (s1.iy - s0.iy) * f; pz = s0.iz + (s1.iz - s0.iz) * f;
      }
      const dist = Math.hypot(px - C.position.x, pz - C.position.z);
      const visibile = a.hasPos && stessoSpazio && dist < 450;

      // Etichetta sopra la testa fino a 120 m
      a.et.sp.visible = visibile && dist <= 120;
      if (a.et.sp.visible) {
        a.et.aggiorna((L.capo ? '♛ ' : '') + a.nome, a.hp, a.pausa);
        a.et.sp.position.set(px, py + (a.inMezzo || a.posa === 9 ? 3.1 : 2.25), pz);
      }

      // La persona passa per lo stesso disegno di tutte le altre: cammina, corre, mira, tiene l'arma, cade
      {
        const o = a.om, ve = smp ? Math.hypot(smp.b.vx, smp.b.vz) : 0, ds = Math.hypot(px - o.x, pz - o.z);
        o.x = px; o.y = py; o.z = pz; o.yaw = a.yaw; o.pit = a.pit; o.hp = a.hp; o.fz = o.ptf = a.fz;
        o.v = mioInt ? Math.min(6, ds / Math.max(dt, 0.01)) * 0.5 + (o.v || 0) * 0.5 : ve;
        o.arm = a.ar > 0 ? 1 : 0;
        o.ar = a.ar;
        o.mira = a.posa === 3 || a.posa === 4 ? 1 : 0;
        o.giu = a.posa === 7 ? Math.min(1, (o.giu || 0) + dt) : 0;
        o.calc = a.posa === 6 ? Math.max(0.05, (o.calc || 0.55) - dt) : 0;
        o.pug = a.posa === 5 ? (o.pug > 0.03 ? Math.max(0.02, o.pug - dt) : 0.42) : 0;
        if (visibile && !a.inMezzo && !a.inTreno && a.posa !== 9) {
          _figure.push(o);
          if (!mioInt && a.hp > 0 && a.posa !== 7) _bersagli.push(o);
        }
      }

      // Treno guidato remoto sul binario giusto
      if (a.hasPos && a.inTreno && stessoSpazio) {
        if (!a.trenoMesh) {
          const tg = new THREE.Group();
          const matR = new THREE.MeshStandardMaterial({ color: 0xc4101f, roughness: 0.35, metalness: 0.3 });
          const matV = new THREE.MeshStandardMaterial({ color: 0x1a2632, roughness: 0.15, metalness: 0.6 });
          const cassa = new THREE.Mesh(new THREE.BoxGeometry(36, 3.6, 3.0), matR);
          cassa.position.y = 2.2;
          const fascia = new THREE.Mesh(new THREE.BoxGeometry(34, 1.1, 3.06), matV);
          fascia.position.y = 2.6;
          tg.add(cassa, fascia);
          grpMulti.add(tg);
          a.trenoMesh = tg;
        }
        a.trenoMesh.visible = true;
        a.trenoMesh.position.set(a.x, a.y, a.z);
        a.trenoMesh.rotation.y = a.yaw;
      } else if (a.trenoMesh) {
        a.trenoMesh.visible = false;
      }
    }

    const m0 = (r) => !!r.m.g.parent;
    // 4. Interpola mezzi remoti e pulisce quelli scaduti (> 6 s senza pacchetti)
    for (const [id, rec] of mezziRem) {
      if (now - rec.lastT > 6000 || !m0(rec)) {
        eliminaMezzoRem(id, rec);
        continue;
      }
      const smp = campiona(rec.buf, now);
      if (!smp) continue;
      const { a: s0, b: s1, f, extra } = smp;
      const m = rec.m;
      const vx = Math.cos(s1.yaw) * s1.v;
      const vz = -Math.sin(s1.yaw) * s1.v;
      m.p.x = s0.x + (s1.x - s0.x) * f + vx * extra;
      m.p.y = s0.y + (s1.y - s0.y) * f + (s1.vy || 0) * extra;
      m.p.z = s0.z + (s1.z - s0.z) * f + vz * extra;
      m.yaw = lerpAng(s0.yaw, s1.yaw, f);
      m.pitch = lerpAng(s0.pitch, s1.pitch, f);
      m.roll = lerpAng(s0.roll, s1.roll, f);
      m.v = s0.v + (s1.v - s0.v) * f;
      m.st = s0.st + (s1.st - s0.st) * f;
      if (!(L.mgPass?.mezzo === m && m.torre)) {
        m.tor = lerpAng(s0.tor, s1.tor, f);
        m.alz = s0.alz + (s1.alz - s0.alz) * f;
      }
      m.gir = s0.gir + (s1.gir - s0.gir) * f;
      // il traffico viaggia senza inclinazione: la prende dalla strada di chi guarda
      if (rec.zona && !m.rott) { m.pitch = rec.pi || 0; m.roll = rec.ro || 0; if (((rec.gi = (rec.gi || 0) + 1) & 1) && Math.hypot(m.p.x - C.position.x, m.p.z - C.position.z) < 160) L.mgAssetto?.(m, dt * 2); rec.pi = m.pitch; rec.ro = m.roll; }
      if (!m.rott) L.mgRuote?.(m, dt);
      m.g.rotation.set(m.roll, m.yaw, m.pitch);
      if (m.torre) m.torre.rotation.y = m.tor;
      if (m.canna) m.canna.rotation.z = m.alz;
      if (m.rot) m.rot.rotation.y += (m.gir || 0) * 34 * dt;
      if (m.cod) m.cod.rotation.z += (m.gir || 0) * 40 * dt;
    }

    // 5. Interpola omini di zona remoti
    const kOm = Math.min(1, dt * 10);
    for (const [id, rec] of ominiRem) {
      if (now - rec.lastT > 4000 || rec.o.via) {
        if (rec.o) rec.o.via = 1;
        ominiRem.delete(id);
        continue;
      }
      const o = rec.o;
      o.x += (rec.tx - o.x) * kOm;
      o.y += (rec.ty - o.y) * kOm;
      o.z += (rec.tz - o.z) * kOm;
      o.yaw = lerpAng(o.yaw, rec.tyaw, kOm);
      o.v = now - rec.lastT > 700 ? 0 : (rec.v || 0) < 0.25 ? 0 : rec.v;
      // chi spara laggiù si vede e si sente anche qui
      if (o.mira && o.arm && o.hp > 0) {
        rec.sp = (rec.sp ?? Math.random() * 1.2) - dt;
        if (rec.sp <= 0) { rec.sp = 0.5 + Math.random() * 1.3; const c9 = Math.cos(o.yaw), s9 = -Math.sin(o.yaw); L.mgSparo?.(o.x + c9 * 0.95, o.y + 1.45, o.z + s9 * 0.95, c9 + (Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.04, s9 + (Math.random() - 0.5) * 0.06, 'colpo'); }
      }
    }
  };

  // ---------------- MINIMAPPA E MAPPA GRANDE ----------------
  const disegnaSuMinimappa = (g, p, MK, z, cy) => {
    if (!rete.connesso || !amici.size) return;
    const R = 212 / z;
    for (const a of amici.values()) {
      if (!a.hasPos) continue;
      let u = (a.x - p.x) * MK;
      let v = (a.z - p.z) * MK;
      const l = Math.hypot(u, v);
      const fuori = l > R;
      if (fuori) { u *= R / l; v *= R / l; }
      g.save();
      g.translate(u, v);
      if (fuori) {
        // Freccia sul bordo verso l'amico fuori dal cerchio
        g.rotate(Math.atan2(v, u));
        g.fillStyle = a.col;
        g.strokeStyle = '#14080a';
        g.lineWidth = 2.5 / z;
        g.beginPath();
        g.moveTo(14 / z, 0);
        g.lineTo(-8 / z, 8 / z);
        g.lineTo(-8 / z, -8 / z);
        g.closePath();
        g.fill();
        g.stroke();
      } else {
        g.rotate(Math.PI / 2 - cy);
        g.fillStyle = a.col;
        g.strokeStyle = '#fff6e6';
        g.lineWidth = 2.5 / z;
        g.beginPath();
        g.arc(0, 0, 12 / z, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = '#14080a';
        g.font = `800 ${15 / z}px "Barlow Condensed", sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText((a.nome[0] || '?').toUpperCase(), 0, 1 / z);
      }
      g.restore();
    }
  };

  const disegnaSuMappaGrande = (g, X1, Z1) => {
    if (!rete.connesso || !amici.size) return;
    for (const a of amici.values()) {
      if (!a.hasPos) continue;
      const x = X1(a.x), y = Z1(a.z);
      g.save();
      g.fillStyle = a.col;
      g.strokeStyle = '#fff6e6';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(x, y, 12, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#14080a';
      g.font = '800 15px "Barlow Condensed", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText((a.nome[0] || '?').toUpperCase(), x, y + 1);
      g.restore();
    }
  };

  // ---------------- VAI DA LUI (~6 m, punto libero e a terra) ----------------
  const vaiDa = (num) => {
    const a = amici.get(num);
    if (!a || !a.hasPos) return false;
    let bx = a.x + 6, bz = a.z;
    for (let i = 0; i < 12; i++) {
      const ang0 = (i / 12) * Math.PI * 2;
      const tx = a.x + Math.cos(ang0) * 6;
      const tz = a.z + Math.sin(ang0) * 6;
      const o = { x: tx, z: tz };
      const gy = L.terra ? L.terra(tx, tz) : a.y;
      if (!L.spingi?.(o, 0.7, gy + 0.5)) { bx = o.x; bz = o.z; break; }
    }
    const dir = Math.atan2(-(a.z - bz), a.x - bx);
    L.vai?.({ x: bx, z: bz, a: dir });
    return true;
  };

  const distanzaDaPeer = (peerId) => {
    const p = L.pos ? L.pos() : L.io;
    for (const a of amici.values()) {
      if (a.peerId === peerId && a.hasPos) return Math.hypot(a.x - p.x, a.z - p.z);
    }
    return 0;
  };

  const posGiocatore = (num) => {
    const a = amici.get(num);
    return a?.hasPos ? { x: a.x, y: a.y, z: a.z, yaw: a.yaw } : null;
  };

  const pulisciTutto = () => {
    scendiPasseggero();
    for (const num of [...amici.keys()]) rimuoviAmico(num);
    for (const [id, rec] of mezziRem) eliminaMezzoRem(id, rec);
    for (const [id, rec] of ominiRem) { if (rec.o) rec.o.via = 1; ominiRem.delete(id); }
    _figure.length = 0; _bersagli.length = 0; cessati.clear(); firmaGuerra = '';
    capoZona = true;
    L.mgCapoZona = true;
  };

  return {
    figure: _figure,
    bersagli: _bersagli,
    amici,
    mezziRem,
    ominiRem,
    assicuraAmico,
    rimuoviAmico,
    suStatoGioc,
    suStatoMezzo,
    suStatoZona,
    suEvento,
    statoInizialeCapo,
    applicaStatoIniziale,
    inviaStatoGuerra,
    saliPasseggero,
    scendiPasseggero,
    disegnaSuMinimappa,
    disegnaSuMappaGrande,
    vaiDa,
    distanzaDaPeer,
    posGiocatore,
    passo,
    pulisciTutto,
    get fuocoAmico() { return fuocoAmico; },
    set fuocoAmico(v) {
      fuocoAmico = !!v;
      if (rete.sonoCapo) rete.broadcastSicuro({ t: 'regole', fuocoAmico });
    },
    get capoZona() { return capoZona; },
  };
}
