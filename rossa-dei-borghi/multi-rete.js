// Rete WebRTC a maglia con PeerJS 1.5.5 per "Il Regno dei 3 Comuni"
// Due canali per ogni coppia: veloce (non affidabile, binario DataView) e sicuro (affidabile, JSON).
import { caricaPeerJS } from './lib/peerjs/index.js';

export const COLORI = ['#57c06a', '#4aa3ff', '#ff9a3d', '#b07cff'];
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // niente O, 0, I, 1, L
const PREFISSO = 'regno3c-';
const MAX_GIOC = 4;

// Punto unico per la configurazione di rete e futuri server TURN (nessuna chiave nel codice)
export const RETE = {
  host: '0.peerjs.com',
  port: 443,
  path: '/',
  secure: true,
  iceServers: null, // null = configurazione ICE predefinita di PeerJS; in futuro [{ urls, username, credential }]
};

// Override opzionale da URL solo per prove locali (?peerHost=127.0.0.1&peerPort=9000&peerPath=/&peerSecure=0)
function opzioniPeer() {
  const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
  const host = q?.get('peerHost') || RETE.host;
  const port = q?.get('peerPort') ? Number(q.get('peerPort')) : RETE.port;
  const path = q?.get('peerPath') || RETE.path;
  const secure = q?.has('peerSecure') ? q.get('peerSecure') !== '0' : RETE.secure;
  const opt = { host, port, path, secure, debug: 0 };
  if (RETE.iceServers) opt.config = { iceServers: RETE.iceServers };
  return opt;
}

export function generaCodice() {
  let s = '';
  for (let i = 0; i < 5; i++) s += ALFABETO[(Math.random() * ALFABETO.length) | 0];
  return s;
}

export function pulisciCodice(c) {
  return String(c || '').toUpperCase().replace(/[^A-Z2-9]/g, '').replace(/[OIL01]/g, '').slice(0, 5);
}

export function pulisciNome(n) {
  const s = String(n || '').replace(/[\r\n\t<>]/g, '').trim().slice(0, 14);
  return s || 'Giocatore';
}

// ============================================================================
// CODIFICA / DECODIFICA BINARIA (DataView) — zero allocazioni per fotogramma
// ============================================================================
// Tipi pacchetto binario: 1 = stato giocatore, 2 = stato mezzo guidato, 3 = batch zona (traffico+omini)
export const PKT_GIOC = 1;
export const PKT_MEZZO = 2;
export const PKT_ZONA = 3;

const f16Ang = (a) => {
  let r = ((a % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
  return Math.max(-32767, Math.min(32767, Math.round((r / Math.PI) * 32767)));
};
const u16Ang = (v) => (v / 32767) * Math.PI;
const clampI16 = (v) => Math.max(-32767, Math.min(32767, Math.round(v)));
const clampI32 = (v) => Math.max(-2147483640, Math.min(2147483640, Math.round(v)));

// Buffer pre-allocato per pacchetto giocatore (40 byte)
const BUF_G = new ArrayBuffer(52); // 40 byte + posizione dentro gli interni
const DV_G = new DataView(BUF_G);

export function codificaGioc(seq, num, d) {
  const dv = DV_G;
  dv.setUint8(0, PKT_GIOC);
  dv.setUint16(1, seq & 0xffff, true);
  dv.setUint8(3, num & 0xff);
  const fl = (d.inMezzo ? 1 : 0) | (d.inTreno ? 2 : 0) | (d.pausa ? 4 : 0) | (d.mira ? 8 : 0) | (d.trenoDir < 0 ? 16 : 0);
  dv.setUint8(4, fl);
  dv.setUint8(5, (d.posa | 0) & 0xff);
  dv.setUint8(6, ((d.ar | 0) & 0x0f) | (((d.fz | 0) & 0x03) << 4));
  dv.setUint8(7, Math.max(0, Math.min(100, Math.round(d.hp || 0))));
  dv.setInt32(8, clampI32((d.x || 0) * 100), true);
  dv.setInt32(12, clampI32((d.y || 0) * 100), true);
  dv.setInt32(16, clampI32((d.z || 0) * 100), true);
  dv.setInt16(20, f16Ang(d.yaw || 0), true);
  dv.setInt16(22, f16Ang(d.pit || 0), true);
  dv.setInt16(24, clampI16((d.vx || 0) * 100), true);
  dv.setInt16(26, clampI16((d.vz || 0) * 100), true);
  dv.setUint8(28, (d.interno | 0) & 0xff);
  dv.setUint8(29, (d.trenoLinea | 0) & 0xff);
  dv.setInt16(30, clampI16(d.mezzoNum ?? -1), true);
  dv.setFloat32(32, Number.isFinite(d.trenoS) ? d.trenoS : 0, true);
  dv.setInt16(36, clampI16((d.mezzoOwner ?? 0)), true);
  dv.setUint16(38, Math.max(0, Math.min(65535, Math.round((d.fase || 0) * 1000))), true);
  dv.setFloat32(40, d.ix || 0, true); dv.setFloat32(44, d.iy || 0, true); dv.setFloat32(48, d.iz || 0, true);
  return BUF_G;
}

export function decodificaGioc(dv) {
  if (dv.byteLength < 52) return null;
  const fl = dv.getUint8(4);
  const arFz = dv.getUint8(6);
  const x = dv.getInt32(8, true) / 100;
  const y = dv.getInt32(12, true) / 100;
  const z = dv.getInt32(16, true) / 100;
  if (!Number.isFinite(x + y + z) || Math.abs(x) > 30000 || Math.abs(z) > 30000 || Math.abs(y) > 5000) return null;
  return {
    tipo: PKT_GIOC,
    seq: dv.getUint16(1, true),
    num: dv.getUint8(3),
    inMezzo: !!(fl & 1),
    inTreno: !!(fl & 2),
    pausa: !!(fl & 4),
    mira: !!(fl & 8),
    trenoDir: (fl & 16) ? -1 : 1,
    posa: dv.getUint8(5),
    ar: arFz & 0x0f,
    fz: (arFz >> 4) & 0x03,
    hp: dv.getUint8(7),
    x, y, z,
    ix: dv.getFloat32(40, true) || 0, iy: dv.getFloat32(44, true) || 0, iz: dv.getFloat32(48, true) || 0,
    yaw: u16Ang(dv.getInt16(20, true)),
    pit: u16Ang(dv.getInt16(22, true)),
    vx: dv.getInt16(24, true) / 100,
    vz: dv.getInt16(26, true) / 100,
    interno: dv.getUint8(28),
    trenoLinea: dv.getUint8(29),
    mezzoNum: dv.getInt16(30, true),
    trenoS: dv.getFloat32(32, true),
    mezzoOwner: dv.getInt16(36, true),
    fase: dv.getUint16(38, true) / 1000,
  };
}

// Buffer pre-allocato per pacchetto mezzo guidato (44 byte)
const BUF_M = new ArrayBuffer(44);
const DV_M = new DataView(BUF_M);

export function codificaMezzo(seq, ownerNum, mezzoNum, tipoIdx, d) {
  const dv = DV_M;
  dv.setUint8(0, PKT_MEZZO);
  dv.setUint16(1, seq & 0xffff, true);
  dv.setUint8(3, ownerNum & 0xff);
  dv.setUint16(4, mezzoNum & 0xffff, true);
  dv.setUint8(6, tipoIdx & 0xff);
  const fl = (d.rott ? 1 : 0) | (((d.fz + 1) & 0x07) << 1) | (d.pol ? 16 : 0) | (d.soc ? 32 : 0);
  dv.setUint8(7, fl);
  dv.setUint32(8, (d.col >>> 0), true);
  dv.setInt32(12, clampI32((d.x || 0) * 100), true);
  dv.setInt32(16, clampI32((d.y || 0) * 100), true);
  dv.setInt32(20, clampI32((d.z || 0) * 100), true);
  dv.setInt16(24, f16Ang(d.yaw || 0), true);
  dv.setInt16(26, f16Ang(d.pitch || 0), true);
  dv.setInt16(28, f16Ang(d.roll || 0), true);
  dv.setInt16(30, clampI16((d.v || 0) * 100), true);
  dv.setInt16(32, clampI16((d.st || 0) * 10000), true);
  dv.setInt16(34, f16Ang(d.tor || 0), true);
  dv.setInt16(36, f16Ang(d.alz || 0), true);
  dv.setUint8(38, Math.max(0, Math.min(255, Math.round((d.gir || 0) * 255))));
  dv.setUint8(39, Math.max(0, Math.min(100, Math.round(d.hpPct ?? 100))));
  dv.setInt16(40, clampI16((d.vy || 0) * 100), true);
  dv.setUint8(42, (d.pilotaNum || 0) & 0xff);
  dv.setUint8(43, (d.passNum || 0) & 0xff);
  return BUF_M;
}

export function decodificaMezzo(dv) {
  if (dv.byteLength < 44) return null;
  const fl = dv.getUint8(7);
  const x = dv.getInt32(12, true) / 100;
  const y = dv.getInt32(16, true) / 100;
  const z = dv.getInt32(20, true) / 100;
  if (!Number.isFinite(x + y + z) || Math.abs(x) > 30000 || Math.abs(z) > 30000 || Math.abs(y) > 5000) return null;
  return {
    tipo: PKT_MEZZO,
    seq: dv.getUint16(1, true),
    ownerNum: dv.getUint8(3),
    mezzoNum: dv.getUint16(4, true),
    tipoIdx: dv.getUint8(6),
    rott: !!(fl & 1),
    fz: ((fl >> 1) & 0x07) - 1,
    pol: !!(fl & 16),
    soc: !!(fl & 32),
    col: dv.getUint32(8, true),
    x, y, z,
    yaw: u16Ang(dv.getInt16(24, true)),
    pitch: u16Ang(dv.getInt16(26, true)),
    roll: u16Ang(dv.getInt16(28, true)),
    v: dv.getInt16(30, true) / 100,
    st: dv.getInt16(32, true) / 10000,
    tor: u16Ang(dv.getInt16(34, true)),
    alz: u16Ang(dv.getInt16(36, true)),
    gir: dv.getUint8(38) / 255,
    hpPct: dv.getUint8(39),
    vy: dv.getInt16(40, true) / 100,
    pilotaNum: dv.getUint8(42),
    passNum: dv.getUint8(43),
  };
}

// Buffer pre-allocato per batch traffico + omini di zona (max 28 mezzi × 22B + 32 omini × 16B + 8B = 1136 byte)
const BUF_Z = new ArrayBuffer(1200);
const DV_Z = new DataView(BUF_Z);

export function codificaZona(seq, ownerNum, mezzi, omini, plotone = 0) {
  const dv = DV_Z;
  const nm = Math.min(28, mezzi.length);
  const no = Math.min(32, omini.length);
  dv.setUint8(0, PKT_ZONA);
  dv.setUint16(1, seq & 0xffff, true);
  dv.setUint8(3, ownerNum & 0xff);
  dv.setUint8(4, nm);
  dv.setUint8(5, no);
  dv.setUint16(6, plotone, true); // 1 = plotone personale di chi manda
  let off = 8;
  for (let i = 0; i < nm; i++) {
    const m = mezzi[i];
    dv.setUint16(off, m.id & 0xffff, true);
    dv.setUint8(off + 2, m.tipoIdx & 0xff);
    dv.setUint8(off + 3, (m.rott ? 1 : 0) | (((m.fz + 1) & 0x07) << 1) | (m.pol ? 16 : 0) | (m.ai ? 32 : 0));
    dv.setInt32(off + 4, clampI32(m.x * 100), true);
    dv.setInt16(off + 8, clampI16(m.y * 10), true);
    dv.setInt32(off + 10, clampI32(m.z * 100), true);
    dv.setInt16(off + 14, f16Ang(m.yaw), true);
    dv.setInt16(off + 16, clampI16(m.v * 100), true);
    dv.setUint32(off + 18, m.col >>> 0, true);
    off += 22;
  }
  for (let i = 0; i < no; i++) {
    const o = omini[i];
    dv.setUint16(off, o.id & 0xffff, true);
    dv.setUint8(off + 2, ((o.fz + 1) & 0x07) | ((o.arm ? 1 : 0) << 3) | ((o.giu ? 1 : 0) << 4) | ((o.mira ? 1 : 0) << 5));
    dv.setUint8(off + 3, Math.max(0, Math.min(100, Math.round(o.hp || 0))));
    dv.setInt32(off + 4, clampI32(o.x * 100), true);
    dv.setInt16(off + 8, clampI16(o.y * 10), true);
    dv.setInt32(off + 10, clampI32(o.z * 100), true);
    dv.setInt16(off + 14, f16Ang(o.yaw), true);
    off += 16;
  }
  return BUF_Z.slice(0, off);
}

export function decodificaZona(dv) {
  if (dv.byteLength < 8) return null;
  const nm = dv.getUint8(4);
  const no = dv.getUint8(5);
  if (nm > 28 || no > 32 || dv.byteLength < 8 + nm * 22 + no * 16) return null;
  const mezzi = [];
  let off = 8;
  for (let i = 0; i < nm; i++) {
    const fl = dv.getUint8(off + 3);
    const x = dv.getInt32(off + 4, true) / 100;
    const y = dv.getInt16(off + 8, true) / 10;
    const z = dv.getInt32(off + 10, true) / 100;
    if (Number.isFinite(x + y + z) && Math.abs(x) < 30000 && Math.abs(z) < 30000) {
      mezzi.push({
        id: dv.getUint16(off, true),
        tipoIdx: dv.getUint8(off + 2),
        rott: !!(fl & 1),
        fz: ((fl >> 1) & 0x07) - 1,
        pol: !!(fl & 16),
        ai: !!(fl & 32),
        x, y, z,
        yaw: u16Ang(dv.getInt16(off + 14, true)),
        v: dv.getInt16(off + 16, true) / 100,
        col: dv.getUint32(off + 18, true),
      });
    }
    off += 22;
  }
  const omini = [];
  for (let i = 0; i < no; i++) {
    const fl = dv.getUint8(off + 2);
    const x = dv.getInt32(off + 4, true) / 100;
    const y = dv.getInt16(off + 8, true) / 10;
    const z = dv.getInt32(off + 10, true) / 100;
    if (Number.isFinite(x + y + z) && Math.abs(x) < 30000 && Math.abs(z) < 30000) {
      omini.push({
        id: dv.getUint16(off, true),
        fz: (fl & 0x07) - 1,
        arm: !!(fl & 8),
        giu: !!(fl & 16),
        mira: !!(fl & 32),
        hp: dv.getUint8(off + 3),
        x, y, z,
        yaw: u16Ang(dv.getInt16(off + 14, true)),
      });
    }
    off += 16;
  }
  return { tipo: PKT_ZONA, plotone: dv.getUint16(6, true) === 1, seq: dv.getUint16(1, true), ownerNum: dv.getUint8(3), mezzi, omini };
}

// ============================================================================
// CLASSE RETE A MAGLIA
// ============================================================================
export function creaRete(cb) {
  let peer = null;
  let peerStanza = null; // peer secondario se un ex-client diventa capo e riapre il codice stanza
  let codice = '';
  let mioNum = 0;
  let capoNum = 0;
  let mioNome = 'Giocatore';
  let mioFz = 1;
  let connesso = false;
  let chiudendo = false;
  let proxNum = 2;
  let seqOut = 1;
  let bytesInSec = 0;
  let bpsOut = 0;
  let lastBpsT = performance.now();

  // Mappa giocatori: num -> { num, peerId, nome, col, fz, ping, mic, cam, pausa }
  const giocatori = new Map();
  // Connessioni per peerId: peerId -> { num, sicuro, veloce, seqIn: {}, pingT }
  const conns = new Map();
  // Storico posizioni per chi rientra con lo stesso nome (solo sul capo)
  const storico = new Map();

  let timerPing = null;
  let timerRic = null;
  let ricScad = 0;

  const versioneLocale = () => Number(window.VERSIONE || 0);

  const contaByte = (n) => {
    bytesInSec += n;
    const now = performance.now();
    if (now - lastBpsT >= 1000) {
      bpsOut = Math.round((bytesInSec * 1000) / (now - lastBpsT));
      bytesInSec = 0;
      lastBpsT = now;
    }
  };

  const colorePerNum = (num) => COLORI[(Math.max(1, num) - 1) % COLORI.length];

  const inviaSicuro = (peerId, msg) => {
    const c = conns.get(peerId);
    if (!c?.sicuro?.open) return false;
    try { c.sicuro.send(msg); return true; } catch { return false; }
  };

  const broadcastSicuro = (msg, escludiPeerId = null) => {
    for (const [pid, c] of conns) {
      if (pid === escludiPeerId) continue;
      if (c.sicuro?.open) { try { c.sicuro.send(msg); } catch {} }
    }
  };

  const inviaVeloce = (peerId, buf) => {
    const c = conns.get(peerId);
    if (!c?.veloce?.open) return false;
    try {
      c.veloce.send(buf);
      contaByte(buf.byteLength || 0);
      return true;
    } catch { return false; }
  };

  const broadcastVeloce = (buf, filtroPeer = null) => {
    for (const [pid, c] of conns) {
      if (filtroPeer && !filtroPeer(c.num, pid)) continue;
      if (c.veloce?.open) {
        try {
          c.veloce.send(buf);
          contaByte(buf.byteLength || 0);
        } catch {}
      }
    }
  };

  const registraConn = (dc) => {
    const pid = dc.peer;
    let c = conns.get(pid);
    if (!c) { c = { num: 0, sicuro: null, veloce: null, seqIn: {}, pingT: 0 }; conns.set(pid, c); }
    const isVeloce = dc.label === 'v';
    if (isVeloce) { const v0 = c.veloce; c.veloce = dc; c.seqIn = {}; c.lastV = performance.now(); if (v0 && v0 !== dc) { try { v0.close(); } catch {} } }
    else c.sicuro = dc;

    dc.on('open', () => {
      if (!isVeloce && c.num === 0 && mioNum > 0 && pid !== PREFISSO + codice) {
        // Handshake fra pari nella maglia
        inviaSicuro(pid, { t: 'pari', num: mioNum, nome: mioNome, fz: mioFz });
      }
    });

    dc.on('data', (raw) => {
      if (isVeloce) {
        gestisciBinario(pid, c, raw);
      } else {
        gestisciSicuro(pid, c, raw);
      }
    });

    dc.on('close', () => {
      if (isVeloce) { if (c.veloce === dc) c.veloce = null; }
      else { if (c.sicuro === dc) c.sicuro = null; }
      if (!c.sicuro && !c.veloce) gestisciCadutaPeer(pid);
    });

    dc.on('error', () => {
      // Gestito da close
    });
  };

  const connettiAPeer = (pid, numAtteso = 0) => {
    if (!peer || !pid || pid === peer.id || pid === peerStanza?.id) return;
    let c = conns.get(pid);
    if (c && (c.sicuro || c.veloce)) { if (numAtteso) c.num = numAtteso; return; }
    c = { num: numAtteso, sicuro: null, veloce: null, seqIn: {}, pingT: 0 };
    conns.set(pid, c);
    try {
      const ds = peer.connect(pid, { label: 's', reliable: true, serialization: 'json' });
      const dv = peer.connect(pid, { label: 'v', reliable: false, serialization: 'raw' });
      registraConn(ds);
      registraConn(dv);
    } catch {}
  };

  const gestisciBinario = (pid, c, raw) => {
    let ab = null;
    if (raw instanceof ArrayBuffer) ab = raw;
    else if (ArrayBuffer.isView(raw)) ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
    else return;
    if (ab.byteLength < 4) return;
    c.lastV = performance.now();
    const dv = new DataView(ab);
    const tipo = dv.getUint8(0);
    const seq = dv.getUint16(1, true);
    // Scarta pacchetti vecchi (wrap-around 16 bit)
    const prev = c.seqIn[tipo];
    if (prev !== undefined) {
      const diff = (seq - prev + 65536) & 0xffff;
      if (diff === 0 || diff > 32768) return;
    }
    c.seqIn[tipo] = seq;

    if (tipo === PKT_GIOC) {
      const pkt = decodificaGioc(dv);
      if (pkt) cb.suStatoGioc?.(pkt, pid);
    } else if (tipo === PKT_MEZZO) {
      const pkt = decodificaMezzo(dv);
      if (pkt) cb.suStatoMezzo?.(pkt, pid);
    } else if (tipo === PKT_ZONA) {
      const pkt = decodificaZona(dv);
      if (pkt) cb.suStatoZona?.(pkt, pid);
    }
  };

  const gestisciSicuro = (pid, c, msg) => {
    if (!msg || typeof msg !== 'object' || typeof msg.t !== 'string') return;
    const t = msg.t;

    if (t === 'ping') {
      inviaSicuro(pid, { t: 'pong', ts: Number(msg.ts) || 0 });
      return;
    }
    if (t === 'pong') {
      c.lastSeen = performance.now();
      const rtt = Math.max(1, Math.min(9999, Math.round(performance.now() - (Number(msg.ts) || 0))));
      const g = giocatori.get(c.num);
      if (g) { g.ping = rtt; cb.suLista?.(listaGiocatori()); }
      return;
    }

    // Handshake client -> capo
    if (t === 'ciao' && mioNum === capoNum && connesso) {
      const v = Number(msg.v || 0);
      if (versioneLocale() && v && v !== versioneLocale()) {
        inviaSicuro(pid, { t: 'rifiuto', motivo: 'versione', testo: 'Ricarica la pagina: hai una versione diversa' });
        setTimeout(() => { try { c.sicuro?.close(); c.veloce?.close(); } catch {} }, 250);
        return;
      }
      const nome = pulisciNome(msg.nome);
            for (const [k, q] of giocatori) if (q.peerId === pid) { storico.set(nome.toLowerCase(), { num: k, pos: cb.posGiocatore?.(k) || null, ts: Date.now() }); giocatori.delete(k); cb.suEsce?.(q); }
      if (giocatori.size >= MAX_GIOC) {
        inviaSicuro(pid, { t: 'rifiuto', motivo: 'piena', testo: 'Stanza piena' });
        setTimeout(() => { try { c.sicuro?.close(); c.veloce?.close(); } catch {} }, 250);
        return;
      }
      const vecchio = storico.get(nome.toLowerCase());
      // Scegli slot colore libero (1..4) o numero progressivo
      let num = vecchio && !giocatori.has(vecchio.num) ? vecchio.num : 0;
      if (!num) {
        for (let k = 1; k <= 4; k++) if (!giocatori.has(k)) { num = k; break; }
        if (!num) num = proxNum++;
      }
      const g = {
        num,
        peerId: pid,
        nome,
        col: colorePerNum(num),
        fz: Math.max(0, Math.min(2, Number(msg.fz) | 0)),
        ping: 0,
        mic: false,
        cam: false,
        pausa: false,
      };
      c.num = num;
      giocatori.set(num, g);
      const statoIniz = cb.statoInizialeCapo?.() || {};
      inviaSicuro(pid, {
        t: 'benvenuto',
        num,
        capoNum,
        codice,
        lista: listaGiocatori(),
        posVecchia: vecchio?.pos || null,
        ...statoIniz,
      });
      broadcastSicuro({ t: 'entra', gioc: g }, pid);
      cb.suEntra?.(g);
      cb.suLista?.(listaGiocatori());
      return;
    }

    if (t === 'rifiuto') {
      const testo = String(msg.testo || 'Accesso rifiutato');
      cb.suErrore?.(testo, msg.motivo);
      chiudi();
      return;
    }

    if (t === 'benvenuto' && (!connesso || rientro)) {
      const eraRientro = !!rientro;
      fermaRientro();
      const num = Number(msg.num) | 0;
      if (num < 1 || num > 16) return;
      mioNum = num;
      capoNum = Number(msg.capoNum) | 0 || 1;
      connesso = true;
      fermaRiconnessione();
      giocatori.clear();
      if (Array.isArray(msg.lista)) {
        for (const g of msg.lista) {
          if (!g || !Number.isFinite(g.num)) continue;
          const clean = {
            num: g.num | 0,
            peerId: String(g.peerId || ''),
            nome: pulisciNome(g.nome),
            col: colorePerNum(g.num | 0),
            fz: Math.max(0, Math.min(2, Number(g.fz) | 0)),
            ping: 0,
            mic: !!g.mic,
            cam: !!g.cam,
            pausa: !!g.pausa,
          };
          giocatori.set(clean.num, clean);
          if (clean.num === capoNum) c.num = capoNum;
        }
      }
      // Apri collegamenti a maglia verso gli altri giocatori già presenti (escluso capo e me)
      for (const g of giocatori.values()) {
        if (g.num !== mioNum && g.num !== capoNum && g.peerId) {
          connettiAPeer(g.peerId, g.num);
        }
      }
      if (eraRientro) { for (const g of giocatori.values()) if (g.num !== mioNum) cb.suEntra?.(g); }
      cb.suConnesso?.({ codice, mioNum, capoNum, posVecchia: eraRientro ? null : msg.posVecchia || null, stato: msg });
      cb.suLista?.(listaGiocatori());
      return;
    }

    if (t === 'pari') {
      const num = Number(msg.num) | 0;
      if (num >= 1 && num <= 16) {
        c.num = num;
        if (!giocatori.has(num)) {
          giocatori.set(num, {
            num, peerId: pid, nome: pulisciNome(msg.nome),
            col: colorePerNum(num), fz: Math.max(0, Math.min(2, Number(msg.fz) | 0)),
            ping: 0, mic: false, cam: false, pausa: false,
          });
          cb.suLista?.(listaGiocatori());
        }
      }
      return;
    }

    if (t === 'entra' && msg.gioc && Number.isFinite(msg.gioc.num)) {
      const g0 = msg.gioc;
      const g = {
        num: g0.num | 0,
        peerId: String(g0.peerId || ''),
        nome: pulisciNome(g0.nome),
        col: colorePerNum(g0.num | 0),
        fz: Math.max(0, Math.min(2, Number(g0.fz) | 0)),
        ping: 0, mic: !!g0.mic, cam: !!g0.cam, pausa: false,
      };
      if (g.num !== mioNum) {
        giocatori.set(g.num, g);
        if (g.peerId && g.num > mioNum) connettiAPeer(g.peerId, g.num);
        cb.suEntra?.(g);
        cb.suLista?.(listaGiocatori());
      }
      return;
    }

    if (t === 'esce') {
      const num = Number(msg.num) | 0;
      rimuoviGiocatore(num);
      return;
    }

    if (t === 'nuovoCapo') {
      const nc = Number(msg.num) | 0;
      if (nc >= 1 && giocatori.has(nc)) {
        capoNum = nc;
        cb.suNuovoCapo?.(capoNum);
        cb.suLista?.(listaGiocatori());
      }
      return;
    }

    if (t === 'media') {
      const g = giocatori.get(c.num);
      if (g) {
        if (typeof msg.mic === 'boolean') g.mic = msg.mic;
        if (typeof msg.cam === 'boolean') g.cam = msg.cam;
        cb.suMediaStato?.(g.num, g.mic, g.cam);
        cb.suLista?.(listaGiocatori());
      }
      return;
    }

    if (t === 'fz') {
      const g = giocatori.get(c.num);
      if (g) {
        g.fz = Math.max(0, Math.min(2, Number(msg.fz) | 0));
        cb.suLista?.(listaGiocatori());
      }
      return;
    }

    // Altri eventi di gioco validati dal modulo mondo / UI
    cb.suEvento?.(c.num, msg, pid);
  };

  const rimuoviGiocatore = (num) => {
    const g = giocatori.get(num);
    if (!g || num === mioNum) return;
    // Salva posizione per eventuale rientro con lo stesso nome
    const pos = cb.posGiocatore?.(num);
    if (pos) storico.set(g.nome.toLowerCase(), { num, pos, ts: Date.now() });
    giocatori.delete(num);
    const c = conns.get(g.peerId);
    if (c) {
      try { c.sicuro?.close(); } catch {}
      try { c.veloce?.close(); } catch {}
      conns.delete(g.peerId);
    }
    cb.suEsce?.(g);
    cb.suLista?.(listaGiocatori());
    if (num === capoNum) eleggiNuovoCapo();
  };

  const gestisciCadutaPeer = (pid) => {
    const c = conns.get(pid);
    if (!c) return;
    const num = c.num;
    conns.delete(pid);
    if (chiudendo) return;
    // è caduto il capo senza salutare: prima di eleggerne un altro si prova a rientrare
    if (num && num === capoNum && num !== mioNum && !rientro) { tentaRientro(num); return; }
    if (num && giocatori.has(num)) {
      rimuoviGiocatore(num);
    }
  };

  let rientro = null;
  const fermaRientro = () => { if (rientro) { clearInterval(rientro.timer); rientro = null; } };
  const tentaRientro = (num) => {
    const idCapo = PREFISSO + codice, fine = Date.now() + 14000;
    cb.suStatoRete?.('riconnessione', 'Linea caduta: provo a ricollegarmi…');
    const prova = () => {
      if (chiudendo || !connesso) return fermaRientro();
      if (Date.now() > fine) { fermaRientro(); rimuoviGiocatore(num); return; }
      try { if (peer?.disconnected && !peer.destroyed) peer.reconnect(); } catch {}
      const v = conns.get(idCapo);
      if (v?.sicuro?.open) { inviaSicuro(idCapo, { t: 'ciao', nome: mioNome, v: versioneLocale(), fz: mioFz }); return; }
      if (v) { try { v.sicuro?.close(); v.veloce?.close(); } catch {} conns.delete(idCapo); }
      connettiAPeer(idCapo, num);
      conns.get(idCapo)?.sicuro?.on('open', () => inviaSicuro(idCapo, { t: 'ciao', nome: mioNome, v: versioneLocale(), fz: mioFz }));
    };
    rientro = { timer: setInterval(prova, 3500) };
    prova();
  };

  const eleggiNuovoCapo = async () => {
    if (chiudendo || !connesso) return;
    const nums = [...giocatori.keys()].sort((a, b) => a - b);
    if (!nums.length) return;
    const nuovo = nums[0];
    capoNum = nuovo;
    cb.suNuovoCapo?.(capoNum);
    cb.suLista?.(listaGiocatori());
    if (capoNum === mioNum) {
      broadcastSicuro({ t: 'nuovoCapo', num: mioNum });
      // Prova a riaprire il codice stanza regno3c-CODICE così eventuali nuovi amici possono ancora entrare
      try {
        const Peer = await caricaPeerJS();
        const idStanza = PREFISSO + codice;
        if (peer?.id !== idStanza && !peerStanza) {
          setTimeout(() => {
            if (chiudendo || capoNum !== mioNum) return;
            try {
              const p2 = new Peer(idStanza, opzioniPeer());
              peerStanza = p2;
              p2.on('connection', (dc) => registraConn(dc));
              p2.on('call', (call) => cb.suChiamata?.(call));
              p2.on('error', () => {});
            } catch {}
          }, 1500);
        }
      } catch {}
    }
  };

  const avviaRiconnessione = () => {
    if (chiudendo || timerRic) return;
    ricScad = Date.now() + 30000;
    if (![...conns.values()].some((c) => c.sicuro?.open)) cb.suStatoRete?.('riconnessione', 'Connessione persa: riprovo per 30 secondi…');
    timerRic = setInterval(() => {
      if (chiudendo) return fermaRiconnessione();
      if (Date.now() > ricScad && [...conns.values()].some((c) => c.sicuro?.open)) ricScad = Date.now() + 30000; // gli amici sono ancora collegati: si continua a giocare
      if (Date.now() > ricScad) {
        fermaRiconnessione();
        cb.suStatoRete?.('caduta', 'Connessione persa: impossibile ricollegarsi dopo 30 secondi.');
        chiudi();
        return;
      }
      try {
        if (peer && peer.disconnected && !peer.destroyed) peer.reconnect();
        if (mioNum !== capoNum) {
          const idCapo = PREFISSO + codice;
          const c = conns.get(idCapo);
          if (!c || !c.sicuro?.open) {
            connettiAPeer(idCapo, capoNum);
            setTimeout(() => {
              inviaSicuro(idCapo, { t: 'ciao', nome: mioNome, v: versioneLocale(), fz: mioFz });
            }, 600);
          }
        }
      } catch {}
    }, 2000);
  };

  const fermaRiconnessione = () => {
    if (timerRic) { clearInterval(timerRic); timerRic = null; }
  };

  const avviaPing = () => {
    if (timerPing) clearInterval(timerPing);
    timerPing = setInterval(() => {
      const ts = performance.now();
      for (const [pid, c] of [...conns.entries()]) {
        if (!c.lastSeen) c.lastSeen = ts;
        const pcSt = c.sicuro?.peerConnection?.iceConnectionState;
        if (pcSt === 'failed' || pcSt === 'closed' || (ts - c.lastSeen > 8000)) {
          gestisciCadutaPeer(pid);
          continue;
        }
        if (c.sicuro?.open) {
          inviaSicuro(pid, { t: 'ping', ts });
          // canale delle posizioni muto da troppo (gli altri mandano almeno una volta al secondo): lo riapre chi ha il numero più alto
          if (c.num && mioNum > c.num && ts - (c.lastV || ts) > 6000 && peer && !peer.disconnected) {
            c.lastV = ts;
            try { registraConn(peer.connect(pid, { label: 'v', reliable: false, serialization: 'raw' })); } catch {}
          } else if (!c.lastV) c.lastV = ts;
        }
      }
    }, 2500);
  };

  const listaGiocatori = () => [...giocatori.values()].sort((a, b) => a.num - b.num);

  // Crea una nuova stanza come capo
  const creaStanza = async (nome, fz = 1) => {
    chiudi();
    chiudendo = false;
    mioNome = pulisciNome(nome);
    mioFz = Math.max(0, Math.min(2, fz | 0));
    const Peer = await caricaPeerJS();

    const tenta = (tentativi) => new Promise((ok, err) => {
      const cod = generaCodice();
      const id = PREFISSO + cod;
      const p = new Peer(id, opzioniPeer());
      let aperto = false;
      p.on('open', () => {
        if (aperto) { fermaRiconnessione(); return; } // ricollegato al server d'incontro: la partita è rimasta com'era
        aperto = true;
        peer = p;
        codice = cod;
        mioNum = 1;
        capoNum = 1;
        connesso = true;
        giocatori.clear();
        giocatori.set(1, {
          num: 1, peerId: id, nome: mioNome, col: COLORI[0],
          fz: mioFz, ping: 0, mic: false, cam: false, pausa: false,
        });
        avviaPing();
        cb.suConnesso?.({ codice, mioNum, capoNum, posVecchia: null, stato: null });
        cb.suLista?.(listaGiocatori());
        ok({ codice, mioNum });
      });
      p.on('connection', (dc) => registraConn(dc));
      p.on('call', (call) => cb.suChiamata?.(call));
      p.on('disconnected', () => { if (!chiudendo) avviaRiconnessione(); });
      p.on('error', (e) => {
        if (!aperto && e?.type === 'unavailable-id' && tentativi > 0) {
          try { p.destroy(); } catch {}
          tenta(tentativi - 1).then(ok, err);
        } else if (!aperto) {
          try { p.destroy(); } catch {}
          err(new Error('Impossibile creare la stanza (' + (e?.type || 'rete') + ')'));
        } else if (!chiudendo && e?.type === 'network') {
          avviaRiconnessione();
        }
      });
    });

    return tenta(5);
  };

  // Entra in una stanza esistente con il codice
  const entraStanza = async (codRaw, nome, fz = 1) => {
    chiudi();
    chiudendo = false;
    const cod = pulisciCodice(codRaw);
    if (cod.length !== 5) throw new Error('Inserisci un codice stanza di 5 caratteri');
    mioNome = pulisciNome(nome);
    mioFz = Math.max(0, Math.min(2, fz | 0));
    codice = cod;
    const Peer = await caricaPeerJS();
    const mioId = PREFISSO + cod + '-' + Math.random().toString(36).slice(2, 7);
    const idCapo = PREFISSO + cod;

    return new Promise((ok, err) => {
      const p = new Peer(mioId, opzioniPeer());
      peer = p;
      let risolto = false;
      const timer = setTimeout(() => {
        if (!risolto) {
          risolto = true;
          chiudi();
          err(new Error('Stanza non trovata o non risponde'));
        }
      }, 12000);

      const suOk = cb.suConnesso;
      const suErr = cb.suErrore;
      const origOk = (info) => {
        if (!risolto) { risolto = true; clearTimeout(timer); ok(info); }
        suOk?.(info);
      };
      const origErr = (msg, mot) => {
        if (!risolto) { risolto = true; clearTimeout(timer); err(new Error(msg)); }
        suErr?.(msg, mot);
      };
      cb.suConnesso = origOk;
      cb.suErrore = origErr;

      p.on('open', () => {
        if (connesso) { fermaRiconnessione(); return; }
        connettiAPeer(idCapo, 1);
        const c = conns.get(idCapo);
        c?.sicuro?.on('open', () => {
          inviaSicuro(idCapo, { t: 'ciao', nome: mioNome, v: versioneLocale(), fz: mioFz });
        });
        avviaPing();
      });
      p.on('connection', (dc) => registraConn(dc));
      p.on('call', (call) => cb.suChiamata?.(call));
      p.on('disconnected', () => { if (!chiudendo && connesso) avviaRiconnessione(); });
      p.on('error', (e) => {
        if (!risolto && (e?.type === 'peer-unavailable' || e?.type === 'network' || e?.type === 'server-error')) {
          risolto = true;
          clearTimeout(timer);
          chiudi();
          err(new Error(e.type === 'peer-unavailable' ? 'Stanza non trovata: controlla il codice' : 'Errore di rete (' + e.type + ')'));
        } else if (connesso && !chiudendo && e?.type === 'network') {
          avviaRiconnessione();
        }
      });
    });
  };

  const chiudi = () => {
    chiudendo = true;
    fermaRientro();
    fermaRiconnessione();
    if (timerPing) { clearInterval(timerPing); timerPing = null; }
    if (connesso && mioNum) {
      broadcastSicuro({ t: 'esce', num: mioNum });
    }
    for (const c of conns.values()) {
      try { c.sicuro?.close(); } catch {}
      try { c.veloce?.close(); } catch {}
    }
    conns.clear();
    giocatori.clear();
    try { peerStanza?.destroy(); } catch {}
    peerStanza = null;
    try { peer?.destroy(); } catch {}
    peer = null;
    connesso = false;
    mioNum = 0;
    capoNum = 0;
    codice = '';
  };

  return {
    creaStanza,
    entraStanza,
    chiudi,
    inviaSicuro,
    broadcastSicuro,
    inviaVeloce,
    broadcastVeloce,
    prossimoSeq: () => { seqOut = (seqOut + 1) & 0xffff; return seqOut; },
    listaGiocatori,
    giocatori,
    conns,
    get peer() { return peer; },
    get codice() { return codice; },
    get mioNum() { return mioNum; },
    get capoNum() { return capoNum; },
    get sonoCapo() { return connesso && mioNum === capoNum; },
    get connesso() { return connesso; },
    get bpsOut() { return bpsOut; },
    impostaFz(fz) {
      mioFz = Math.max(0, Math.min(2, fz | 0));
      const g = giocatori.get(mioNum);
      if (g) g.fz = mioFz;
      broadcastSicuro({ t: 'fz', fz: mioFz });
    },
    impostaMediaStato(mic, cam) {
      const g = giocatori.get(mioNum);
      if (g) { g.mic = !!mic; g.cam = !!cam; }
      broadcastSicuro({ t: 'media', mic: !!mic, cam: !!cam });
    },
  };
}
