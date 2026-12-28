// Interno della stazione — La Rossa dei Borghi (contributi/gemini)
// 11 modelli (PIANO.md + regole AEROPORTO.md): atrio_stazione, biglietteria,
// biglietteria_automatica, tornelli, tabellone_treni, sottopasso, scala_mobile,
// edicola, bar_stazione, sala_attesa, panchina_binario.
// Metri, Y in alto, pavimento piano a y = 0, centro x = 0 / z = 0, fronte verso +Z.
// Pareti modulari: parete_nord/sud/est/ovest. Porte automatiche: anta_sx/dx.
// Tabellone: schermo + userData.scrivi(righe). Ogni modello esporta punti.
// Max 8 mesh statiche, niente luci, nessun marchio o azienda reale.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DET = { alta: 2, media: 1, leggera: 0 };
const det = q => (q in DET ? DET[q] : 1);
const seg = (q, a, m, l) => (q === 'alta' ? a : q === 'leggera' ? l : m);

// ============================================================================
// TEXTURE PROCEDURALI IN CANVAS (condivise, max 1024x1024)
// ============================================================================
function texCanvas(w, h, draw, ripX = 1, ripY = 1) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(ripX, ripY);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const TEX = {
  travertino: texCanvas(512, 512, (g, w, h) => {
    g.fillStyle = '#ddd5c7'; g.fillRect(0, 0, w, h);
    const n = 4, s = w / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        g.fillStyle = (x + y) % 2 === 0 ? '#e1d9cb' : '#d6cebf';
        g.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
      }
    }
    g.strokeStyle = 'rgba(95,86,74,0.30)'; g.lineWidth = 3;
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke();
      g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke();
    }
  }, 6, 5),

  piastrelle: texCanvas(512, 256, (g, w, h) => {
    g.fillStyle = '#e5e2db'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(110,105,98,0.28)'; g.lineWidth = 2;
    for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.fillStyle = '#a81826'; g.fillRect(0, h * 0.20, w, h * 0.08);
  }, 3, 1),

  legno: texCanvas(512, 256, (g, w, h) => {
    g.fillStyle = '#7c4c27'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      g.fillStyle = y % 32 === 0 ? 'rgba(255,215,170,0.08)' : 'rgba(0,0,0,0.08)';
      g.fillRect(0, y, w, 12);
    }
  }, 2, 1),

  riviste: texCanvas(512, 512, (g, w, h) => {
    g.fillStyle = '#dcd7ce'; g.fillRect(0, 0, w, h);
    const cols = ['#c42632', '#265c96', '#dca02d', '#2e7c52', '#7a3f8c', '#d1652a', '#26384d'];
    for (let r = 0; r < 5; r++) {
      const y = 24 + r * 96;
      g.fillStyle = '#3c4048'; g.fillRect(8, y + 72, w - 16, 10);
      for (let i = 0; i < 8; i++) {
        g.fillStyle = cols[(r * 3 + i) % cols.length];
        g.fillRect(18 + i * 60, y + 6, 48, 66);
        g.fillStyle = '#f8f6f0';
        g.fillRect(24 + i * 60, y + 14, 36, 12);
      }
    }
  }),

  insegnaBiglietti: texCanvas(512, 128, (g, w, h) => {
    g.fillStyle = '#9c1422'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f5f0e6';
    g.font = 'bold 52px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('BIGLIETTERIA', w / 2, h / 2 + 2);
  }),

  insegnaEdicola: texCanvas(512, 128, (g, w, h) => {
    g.fillStyle = '#1b4a3e'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f3d16c';
    g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('EDICOLA  •  LIBRI', w / 2, h / 2 + 2);
  }),

  insegnaBar: texCanvas(512, 128, (g, w, h) => {
    g.fillStyle = '#382214'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#edc16e';
    g.font = 'bold 48px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('BAR  STAZIONE', w / 2, h / 2 + 2);
  }),

  schermoKiosk: texCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#14304d'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b41928'; g.fillRect(0, 0, w, 46);
    g.fillStyle = '#ffffff'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center';
    g.fillText('BIGLIETTI', w / 2, 32);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = '#255c8a'; g.fillRect(24, 68 + i * 54, w - 48, 40);
      g.fillStyle = '#ffdf78'; g.fillRect(34, 80 + i * 54, 110, 14);
    }
  }),

  binariCartello: texCanvas(512, 128, (g, w, h) => {
    g.fillStyle = '#142a46'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffcf48'; g.fillRect(0, h - 12, w, 12);
    g.fillStyle = '#ffffff'; g.font = 'bold 50px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('BINARI  1 - 4  →', w / 2, h / 2 - 4);
  }),
};

// ============================================================================
// MATERIALI CONDIVISI
// ============================================================================
function mat(colore, op = {}) {
  return new THREE.MeshStandardMaterial({
    color: colore,
    roughness: op.r ?? 0.55,
    metalness: op.m ?? 0.12,
    map: op.map ?? null,
    transparent: !!op.tr,
    opacity: op.op ?? 1,
    side: op.doppio ? THREE.DoubleSide : THREE.FrontSide,
    emissive: op.e ?? 0x000000,
    emissiveIntensity: op.ei ?? 1,
  });
}

const MATS = {
  pavimento:     mat(0xffffff, { r: 0.45, m: 0.06, map: TEX.travertino }),
  intonaco:      mat(0xe7dfd1, { r: 0.74, m: 0.04 }),
  piastrelle:    mat(0xffffff, { r: 0.48, m: 0.08, map: TEX.piastrelle }),
  rosso_fs:      mat(0xa81624, { r: 0.34, m: 0.22 }),
  legno:         mat(0xffffff, { r: 0.58, m: 0.04, map: TEX.legno }),
  metallo:       mat(0xc6cdd6, { r: 0.28, m: 0.78 }),
  scuro:         mat(0x282c33, { r: 0.62, m: 0.24 }),
  vetro:         mat(0x7ca6c2, { r: 0.08, m: 0.25, tr: true, op: 0.36 }),
  luce:          mat(0xfffaf0, { r: 0.20, m: 0.05, e: 0xfff3d4, ei: 1.15 }),
  verde_luce:    mat(0x1ea368, { r: 0.30, m: 0.10, e: 0x22c87e, ei: 0.80 }),
  giallo_bordo:  mat(0xe0b12e, { r: 0.50, m: 0.08 }),
  riviste:       mat(0xffffff, { r: 0.64, m: 0.04, map: TEX.riviste }),
  insegna_bigl:  mat(0xffffff, { r: 0.3, m: 0.1, map: TEX.insegnaBiglietti, e: 0x551118, ei: 0.4 }),
  insegna_edic:  mat(0xffffff, { r: 0.3, m: 0.1, map: TEX.insegnaEdicola, e: 0x16382c, ei: 0.4 }),
  insegna_bar:   mat(0xffffff, { r: 0.3, m: 0.1, map: TEX.insegnaBar, e: 0x442810, ei: 0.4 }),
  schermo_kiosk: mat(0xffffff, { r: 0.2, m: 0.1, map: TEX.schermoKiosk, e: 0x4477aa, ei: 0.55 }),
  cartello_bin:  mat(0xffffff, { r: 0.3, m: 0.1, map: TEX.binariCartello, e: 0x223855, ei: 0.4 }),
};

// ============================================================================
// BUILDER (base esatta a y = 0, mergeGeometries per materiale)
// ============================================================================
function normalizeGeo(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  for (const k of Object.keys(g.attributes)) {
    if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
  }
  return g;
}

class Builder {
  constructor(q = 'media', primaryLeggera = null) {
    this.q = q;
    this.d = det(q);
    this.primaryLeggera = primaryLeggera;
    this.parts = new Map();
    this.stack = [new THREE.Matrix4()];
  }
  top() { return this.stack[this.stack.length - 1]; }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz));
    m.setPosition(x, y, z);
    this.stack.push(new THREE.Matrix4().multiplyMatrices(this.top(), m));
  }
  pop() { this.stack.pop(); }
  _key(k) {
    if (this.d !== 0 || !this.primaryLeggera) return k;
    if (k === 'scuro' || k === 'vetro') return 'scuro';
    return this.primaryLeggera;
  }
  add(geo, k) {
    const kk = this._key(k);
    const g = normalizeGeo(geo);
    g.applyMatrix4(this.top());
    if (!this.parts.has(kk)) this.parts.set(kk, []);
    this.parts.get(kk).push(g);
  }
  box(k, w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    this.push(x, y, z, ry, rx, rz);
    this.add(new THREE.BoxGeometry(w, h, d), k);
    this.pop();
  }
  cyl(k, rt, rb, h, s = 12, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    const ss = this.d === 0 ? Math.min(6, s) : s;
    this.push(x, y, z, ry, rx, rz);
    this.add(new THREE.CylinderGeometry(rt, rb, h, ss), k);
    this.pop();
  }
  build(gruppo = new THREE.Group()) {
    for (const [k, geos] of this.parts) {
      if (!geos.length) continue;
      const mesh = new THREE.Mesh(mergeGeometries(geos, false), MATS[k]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      gruppo.add(mesh);
    }
    return gruppo;
  }
}

function creaParete(nome, q, buildFn) {
  const g = new THREE.Group();
  g.name = nome;
  const b = new Builder(q);
  buildFn(b);
  b.build(g);
  return g;
}

function aggiungiPorteAutomatiche(gruppo, q, x, z, wVarco, hVarco) {
  const wAnta = wVarco / 2;
  const creaAnta = (nome, sx) => {
    const ag = new THREE.Group();
    ag.name = nome;
    ag.position.set(x + sx * (wAnta / 2), hVarco / 2, z);
    const ab = new Builder(q);
    ab.box('vetro', wAnta - 0.10, hVarco - 0.14, 0.04, 0, 0, 0);
    ab.box('metallo', wAnta, 0.08, 0.07, 0, hVarco / 2 - 0.04, 0);
    ab.box('metallo', wAnta, 0.10, 0.07, 0, -hVarco / 2 + 0.05, 0);
    ab.box('metallo', 0.06, hVarco, 0.07, -wAnta / 2 + 0.03, 0, 0);
    ab.box('metallo', 0.06, hVarco, 0.07, +wAnta / 2 - 0.03, 0, 0);
    ab.build(ag);
    return ag;
  };
  gruppo.add(creaAnta('anta_sx', -1));
  gruppo.add(creaAnta('anta_dx', +1));
}

// ============================================================================
// 1. ATRIO_STAZIONE — Modulo 24 × 18 m, alto 9 m con pareti rimovibili e porte automatiche
// ============================================================================
function creaAtrioStazione(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'intonaco');
  const W = 24, D = 18, H = 9;

  b.box('pavimento', W, 0.04, D, 0, 0.02, 0);
  // 4 pilastri in pietra/acciaio
  const colSeg = seg(q, 12, 8, 6);
  for (const sx of [-9.4, 9.4]) {
    for (const sz of [-6.8, 6.8]) {
      b.cyl('intonaco', 0.46, 0.50, H - 0.8, colSeg, sx, (H - 0.8) / 2, sz);
    }
  }
  // Capriate reticolari leggere in acciaio scuro + lucernario emissivo (rientrate dai bordi!)
  const nTr = d === 0 ? 2 : 5;
  for (let i = 0; i < nTr; i++) {
    const px = -10.5 + i * (21.0 / (nTr - 1));
    b.box('scuro', 0.30, 0.45, D - 0.9, px, H - 0.36, 0);
  }
  if (d >= 1) {
    for (const pz of [-8.0, 0, 8.0]) b.box('scuro', W - 0.9, 0.40, 0.30, 0, H - 0.32, pz);
  }
  b.box('luce', W - 0.4, 0.14, D - 0.4, 0, H - 0.08, 0);
  b.build(g);

  // Parete Nord (-Z, verso i binari): vetrata panoramica con varco centrale largo 5.0 m × alto 3.4 m
  g.add(creaParete('parete_nord', q, pb => {
    const hW = H - 0.16;
    pb.box('vetro', 9.2, hW, 0.10, -7.1, hW / 2, -D / 2 + 0.08);
    pb.box('vetro', 9.2, hW, 0.10, +7.1, hW / 2, -D / 2 + 0.08);
    pb.box('vetro', 5.0, hW - 3.5, 0.10, 0, 3.5 + (hW - 3.5) / 2, -D / 2 + 0.08);
    for (const mx of [-11.5, -2.55, 2.55, 11.5]) pb.box('scuro', 0.18, hW - 0.04, 0.22, mx, (hW - 0.04) / 2, -D / 2 + 0.11);
    pb.box('cartello_bin', 4.4, 0.52, 0.12, 0, 3.72, -D / 2 + 0.24);
  }));
  // Parete Sud (+Z, ingresso città): muratura calda con portale ingresso automatico largo 4.0 m × alto 3.2 m
  g.add(creaParete('parete_sud', q, pb => {
    const hW = H - 0.16;
    pb.box('intonaco', 9.75, hW, 0.24, -7.125, hW / 2, D / 2 - 0.12);
    pb.box('intonaco', 9.75, hW, 0.24, +7.125, hW / 2, D / 2 - 0.12);
    pb.box('intonaco', 4.5, hW - 3.2, 0.24, 0, 3.2 + (hW - 3.2) / 2, D / 2 - 0.12);
    pb.box('rosso_fs', 4.8, 0.36, 0.34, 0, 3.38, D / 2 - 0.12);
  }));
  aggiungiPorteAutomatiche(g, q, 0, D / 2 - 0.12, 4.0, 3.2);

  for (const [nome, sx] of [['parete_est', 1], ['parete_ovest', -1]]) {
    g.add(creaParete(nome, q, pb => {
      const hW = H - 0.16;
      pb.box('intonaco', 0.24, hW, D - 0.48, sx * (W / 2 - 0.12), hW / 2, 0);
      pb.box('rosso_fs', 0.08, 0.45, D - 1.2, sx * (W / 2 - 0.26), 3.6, 0);
    }));
  }
  return g;
}

// ============================================================================
// 2. BIGLIETTERIA — Sportelli biglietteria con vetri divisori e insegna rossa
// ============================================================================
function creaBiglietteria(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'intonaco');

  // Bancone doppio sportello + fascia rossa ferroviaria
  b.box('intonaco', 4.4, 1.02, 1.15, 0, 0.51, 0);
  b.box('rosso_fs', 4.44, 0.22, 1.18, 0, 0.16, 0);
  b.box('metallo', 4.48, 0.07, 1.24, 0, 1.05, 0);

  // Parete vetrata antisfondamento + montanti + testata luminosa "BIGLIETTERIA"
  b.box('vetro', 4.2, 1.32, 0.06, 0, 1.74, 0.48);
  for (const mx of [-2.16, 0, 2.16]) b.box('metallo', 0.10, 1.48, 0.10, mx, 1.78, 0.48);
  b.box('rosso_fs', 4.5, 0.52, 0.26, 0, 2.74, 0.45);
  b.box('insegna_bigl', 4.2, 0.42, 0.05, 0, 2.74, 0.60);

  if (d >= 1) {
    // 2 postazioni addetti (monitor + vaschetta passasoldi)
    for (const sx of [-1.05, 1.05]) {
      b.box('scuro', 0.48, 0.34, 0.05, sx, 1.32, -0.15);
      b.box('scuro', 0.38, 0.04, 0.26, sx, 1.10, 0.50);
    }
  }
  b.build(g);
  return g;
}

// ============================================================================
// 3. BIGLIETTERIA_AUTOMATICA — Totem self-service ferroviario
// ============================================================================
function creaBiglietteriaAutomatica(q = 'media') {
  const g = new THREE.Group();
  const b = new Builder(q, 'rosso_fs');

  b.box('scuro', 0.88, 0.16, 0.68, 0, 0.08, 0);        // zoccolo a y = 0
  b.box('rosso_fs', 0.86, 1.88, 0.62, 0, 1.08, -0.02); // scocca principale
  b.box('metallo', 0.72, 1.38, 0.08, 0, 1.18, 0.28);   // mascherina frontale
  b.box('schermo_kiosk', 0.56, 0.52, 0.05, 0, 1.44, 0.33); // touchscreen illuminato
  b.box('scuro', 0.52, 0.16, 0.14, 0, 0.72, 0.32);     // vano ritiro biglietto
  b.box('luce', 0.76, 0.12, 0.16, 0, 2.04, 0.26);      // tettuccio luminoso
  b.build(g);
  return g;
}

// ============================================================================
// 4. TORNELLI — Batteria di 3 tornelli di accesso ai binari con varchi vetrati
// ============================================================================
function creaTornelli(q = 'media') {
  const g = new THREE.Group();
  const b = new Builder(q, 'metallo');

  // 4 colonnine in acciaio (2 varchi standard da 0.85 m + 1 varco largo accessibile da 1.20 m!)
  const xs = [-1.60, -0.55, 0.50, 1.90];
  for (const x of xs) {
    b.box('metallo', 0.24, 0.96, 1.38, x, 0.48, 0);
    b.box('scuro', 0.26, 0.08, 1.40, x, 0.98, 0);
    b.box('verde_luce', 0.14, 0.04, 0.20, x, 1.03, 0.48); // lettore contactless verde
  }
  // Alette in vetro parzialmente aperte nei varchi
  for (const [gx, w] of [[-1.075, 0.74], [-0.025, 0.74], [1.20, 1.04]]) {
    b.box('vetro', w, 0.84, 0.04, gx, 0.54, 0);
  }
  b.build(g);
  return g;
}

// ============================================================================
// 5. TABELLONE_TRENI — Tabellone partenze con mesh 'schermo' e userData.scrivi(righe)
// ============================================================================
function creaTabelloneTreni(q = 'media') {
  const g = new THREE.Group();
  const b = new Builder(q, 'scuro');

  b.box('scuro', 5.6, 2.45, 0.26, 0, 2.65, 0);
  for (const sx of [-2.3, 2.3]) {
    b.cyl('metallo', 0.08, 0.09, 1.48, 8, sx, 0.74, 0);
    b.box('metallo', 0.46, 0.06, 0.68, sx, 0.03, 0);
  }
  b.build(g);

  let canvas = null, ctx = null, tex = null;
  if (typeof document !== 'undefined') {
    canvas = document.createElement('canvas');
    canvas.width = 1024; canvas.height = 512;
    ctx = canvas.getContext('2d');
    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  const scrivi = righe => {
    if (!ctx || !tex) return;
    const w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#0e1116'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#9e1422'; ctx.fillRect(0, 0, w, 76);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('ORA   TRENO     DESTINAZIONE      BIN', 32, 40);
    const lista = Array.isArray(righe) && righe.length ? righe : [
      '09:15  AV 104    BONILAND           1',
      '09:28  REG 215   NEPI               2',
      '09:42  ALP 308   LEOLANDIA          3',
      '10:00  AV 412    SANTORIA MARE      1',
      '10:18  REG 501   OLILAND            4',
    ];
    ctx.font = 'bold 38px monospace';
    lista.slice(0, 6).forEach((riga, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#ffd048' : '#f4e8c4';
      ctx.fillText(String(riga), 32, 124 + idx * 66);
    });
    tex.needsUpdate = true;
  };
  scrivi();

  const schermoMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, map: tex, roughness: 0.25, metalness: 0.1,
    emissive: 0xffb830, emissiveMap: tex, emissiveIntensity: 0.62,
  });
  const schermo = new THREE.Mesh(new THREE.PlaneGeometry(5.28, 2.15), schermoMat);
  schermo.name = 'schermo';
  schermo.position.set(0, 2.65, 0.15);
  g.add(schermo);
  g.userData.scrivi = scrivi;
  return g;
}

// ============================================================================
// 6. SOTTOPASSO — Galleria sottopasso pedonale calpestabile (largo 4.2 m, lungo 12 m)
// ============================================================================
function creaSottopasso(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'piastrelle');
  const W = 4.6, H = 3.2, D = 12.0;

  // Pavimento piano calpestabile a y = 0 + luce interna 4.0 m × 2.95 m!
  b.box('pavimento', W, 0.04, D, 0, 0.02, 0);
  b.box('intonaco', W, 0.26, D, 0, H - 0.13, 0);
  b.box('luce', 1.15, 0.06, D - 0.6, 0, H - 0.28, 0); // fascia luminosa continua
  for (const s of [-1, 1]) {
    b.box('piastrelle', 0.24, H - 0.26, D, s * (W / 2 - 0.12), (H - 0.26) / 2, 0);
    // Corrimano orizzontale lungo Z: rx = Math.PI/2 (NON ry!)
    if (d >= 1) b.cyl('metallo', 0.03, 0.03, D - 0.4, 6, s * (W / 2 - 0.30), 0.96, 0, 0, Math.PI / 2, 0);
  }
  // Cartelli luminosi di orientamento binari alle due imboccature
  b.box('cartello_bin', 2.4, 0.42, 0.10, 0, H - 0.56, D / 2 - 0.15);
  b.box('cartello_bin', 2.4, 0.42, 0.10, 0, H - 0.56, -D / 2 + 0.15, Math.PI, 0, 0);
  b.build(g);
  return g;
}

// ============================================================================
// 7. SCALA_MOBILE — Scala mobile in acciaio e vetro (dislivello 3.8 m)
// ============================================================================
function creaScalaMobile(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'metallo');

  // Pianerottoli inferiore (y=0) e superiore (y=3.8) + rampa inclinata a gradini (base esatta 0.00!)
  b.box('metallo', 1.65, 0.18, 1.45, 0, 0.09, 3.65);
  b.box('metallo', 1.65, 0.24, 1.45, 0, 3.68, -3.65);
  b.box('metallo', 1.62, 0.48, 6.20, 0, 1.96, 0, 0, 0.56, 0);
  // Gradini orizzontali calpestabili con bordo giallo di sicurezza!
  const nGrad = d === 0 ? 8 : 16;
  for (let i = 0; i < nGrad; i++) {
    const t = (i + 0.5) / nGrad;
    const gy = t * 3.72;
    const gz = 2.95 - t * 5.90;
    b.box('scuro', 1.18, 0.18, 0.36, 0, gy, gz);
    if (d >= 1) b.box('giallo_bordo', 1.18, 0.03, 0.05, 0, gy + 0.10, gz + 0.16);
  }
  // Balaustre in vetro + corrimano neri continui allineati lungo la rampa (rx = +0.56!)
  for (const s of [-1, 1]) {
    b.box('vetro', 0.05, 0.88, 6.20, s * 0.72, 2.52, 0, 0, 0.56, 0);
    b.box('scuro', 0.10, 0.08, 6.35, s * 0.72, 2.98, 0, 0, 0.56, 0);
    b.box('vetro', 0.05, 0.92, 1.35, s * 0.72, 0.62, 3.65);
    b.box('scuro', 0.10, 0.08, 1.40, s * 0.72, 1.10, 3.65);
    b.box('vetro', 0.05, 0.92, 1.35, s * 0.72, 4.22, -3.65);
    b.box('scuro', 0.10, 0.08, 1.40, s * 0.72, 4.70, -3.65);
  }
  b.build(g);
  return g;
}

// ============================================================================
// 8. EDICOLA — Chiosco edicola & libreria di stazione
// ============================================================================
function creaEdicola(q = 'media') {
  const g = new THREE.Group();
  const b = new Builder(q, 'scuro');

  b.box('pavimento', 4.6, 0.04, 3.2, 0, 0.02, 0);
  b.box('scuro', 4.6, 2.95, 0.20, 0, 1.475, -1.50);
  for (const s of [-1, 1]) b.box('scuro', 0.20, 2.95, 3.2, s * 2.20, 1.475, 0);
  b.box('scuro', 4.8, 0.48, 3.5, 0, 3.12, 0.10); // pensilina superiore
  b.box('insegna_edic', 4.3, 0.42, 0.08, 0, 3.12, 1.88);
  b.box('luce', 4.2, 0.06, 2.6, 0, 2.86, 0.05);

  // Scaffali riviste e giornali su parete di fondo + bancone cassa frontale
  b.box('riviste', 4.0, 2.35, 0.30, 0, 1.25, -1.25);
  b.box('legno', 2.4, 0.98, 0.72, -0.65, 0.49, 0.92);
  b.box('riviste', 1.45, 1.05, 0.42, 1.35, 0.56, 0.95, 0, -0.25, 0); // espositore inclinato quotidiani
  b.build(g);
  return g;
}

// ============================================================================
// 9. BAR_STAZIONE — Bar caffetteria ferroviario con bancone, vetrina e sgabelli
// ============================================================================
function creaBarStazione(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'legno');

  b.box('legno', 5.2, 1.04, 1.05, 0, 0.52, 0.75);
  b.box('intonaco', 5.32, 0.08, 1.18, 0, 1.08, 0.75);
  b.box('vetro', 1.75, 0.58, 0.70, 1.45, 1.40, 0.75);
  b.box('metallo', 1.78, 0.06, 0.72, 1.45, 1.70, 0.75);

  b.box('legno', 5.2, 0.96, 0.72, 0, 0.48, -1.18);
  b.box('intonaco', 5.2, 2.95, 0.24, 0, 1.475, -1.60);
  b.box('riviste', 4.4, 1.25, 0.14, 0, 1.92, -1.44);
  b.box('insegna_bar', 4.2, 0.50, 0.10, 0, 3.00, -1.44);
  if (d >= 1) {
    b.box('metallo', 0.80, 0.50, 0.46, -1.1, 1.22, -1.12);
    for (const sx of [-1.95, -0.75, 0.45, 1.65]) {
      b.cyl('metallo', 0.035, 0.035, 0.72, 6, sx, 0.36, 1.65);
      b.cyl('metallo', 0.22, 0.22, 0.04, 8, sx, 0.02, 1.65);
      b.cyl('scuro', 0.20, 0.20, 0.08, 8, sx, 0.75, 1.65);
    }
  }
  b.build(g);
  return g;
}

// ============================================================================
// 10. SALA_ATTESA — Sala d'attesa modulare 12 × 10 m con pareti rimovibili e panche
// ============================================================================
function creaSalaAttesa(q = 'media') {
  const g = new THREE.Group();
  const b = new Builder(q, 'intonaco');
  const W = 12, D = 10, H = 4.5;

  b.box('pavimento', W, 0.04, D, 0, 0.02, 0);
  b.box('intonaco', W, 0.24, D, 0, H - 0.12, 0);
  b.box('luce', W - 1.4, 0.06, D - 1.4, 0, H - 0.26, 0);
  // Panche in legno perimetrali interne appoggiate al pavimento
  for (const s of [-1, 1]) {
    b.box('legno', 0.55, 0.46, 5.8, s * 5.2, 0.23, 0);
    b.box('legno', 0.08, 0.45, 5.8, s * 5.44, 0.66, 0);
  }
  b.build(g);

  // Pareti modulari rimovibili sui 4 lati (altezza H - 0.24 sotto la soletta tetto -> ZERO montanti sporgenti o shadow acne!)
  const hW = H - 0.24;
  g.add(creaParete('parete_nord', q, pb => {
    pb.box('vetro', W - 0.5, hW, 0.10, 0, hW / 2, -D / 2 + 0.08);
    for (const mx of [-5.5, -2.0, 2.0, 5.5]) pb.box('scuro', 0.14, hW - 0.04, 0.18, mx, (hW - 0.04) / 2, -D / 2 + 0.10);
  }));
  g.add(creaParete('parete_sud', q, pb => {
    pb.box('intonaco', 4.25, hW, 0.22, -3.625, hW / 2, D / 2 - 0.11);
    pb.box('intonaco', 4.25, hW, 0.22, +3.625, hW / 2, D / 2 - 0.11);
    pb.box('intonaco', 3.4, hW - 2.8, 0.22, 0, 2.8 + (hW - 2.8) / 2, D / 2 - 0.11);
  }));
  for (const [nome, sx] of [['parete_est', 1], ['parete_ovest', -1]]) {
    g.add(creaParete(nome, q, pb => {
      pb.box('intonaco', 0.22, hW, D - 0.44, sx * (W / 2 - 0.11), hW / 2, 0);
    }));
  }
  return g;
}

// ============================================================================
// 11. PANCHINA_BINARIO — Panchina da banchina in legno e ghisa con cestino integrato
// ============================================================================
function creaPanchinaBinario(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'legno');

  // Gambe in ghisa scura appoggiate esattamente a y = 0!
  for (const lx of [-1.05, 0, 1.05]) {
    b.box('scuro', 0.08, 0.44, 0.54, lx, 0.22, 0);
    b.box('scuro', 0.07, 0.50, 0.07, lx, 0.66, -0.24, 0, -0.18, 0);
  }
  // Doghe seduta e schienale in legno caldo
  for (const dz of [-0.14, 0.02, 0.18]) b.box('legno', 2.45, 0.05, 0.12, 0, 0.46, dz);
  for (const dy of [0.64, 0.80]) b.box('legno', 2.45, 0.11, 0.05, 0, dy, -0.22 - (dy - 0.64) * 0.18, 0, -0.18, 0);
  // Braccioli e cestino gettacarte in metallo integrato su un lato
  if (d >= 1) {
    for (const ax of [-1.18, 0, 1.18]) b.box('scuro', 0.05, 0.22, 0.42, ax, 0.56, 0.02);
    b.cyl('scuro', 0.18, 0.16, 0.66, 8, 1.56, 0.33, 0);
    b.cyl('metallo', 0.20, 0.20, 0.08, 8, 1.56, 0.68, 0);
  }
  b.build(g);
  return g;
}

// ============================================================================
// ESPORTAZIONE MODELLI (11 modelli con campo punti)
// ============================================================================
export const MODELLI = {
  atrio_stazione:          { crea: creaAtrioStazione,          larghezza: 24.0, profondita: 18.0, lunghezza: 18.0, altezza: 9.0, punti: { ingresso: [0, 7.6], centro: [0, 0] } },
  biglietteria:            { crea: creaBiglietteria,           larghezza:  4.5, profondita:  1.3, lunghezza:  1.3, altezza: 3.0, punti: { coda: [0, 1.8], addetto: [0, -1.0] } },
  biglietteria_automatica: { crea: creaBiglietteriaAutomatica, larghezza:  0.9, profondita:  0.8, lunghezza:  0.8, altezza: 2.1, punti: { coda: [0, 1.1] } },
  tornelli:                { crea: creaTornelli,               larghezza:  3.8, profondita:  1.4, lunghezza:  1.4, altezza: 1.1, punti: { ingresso: [0, 1.5], uscita: [0, -1.5] } },
  tabellone_treni:         { crea: creaTabelloneTreni,         larghezza:  5.6, profondita:  0.7, lunghezza:  0.7, altezza: 3.9, punti: { davanti: [0, 2.8] } },
  sottopasso:              { crea: creaSottopasso,             larghezza:  4.6, profondita: 12.0, lunghezza: 12.0, altezza: 3.2, punti: { ingresso: [0, 5.4], uscita: [0, -5.4] } },
  scala_mobile:            { crea: creaScalaMobile,            larghezza:  1.7, profondita:  8.8, lunghezza:  8.8, altezza: 4.8, punti: { basso: [0, 4.1], alto: [0, -4.1] } },
  edicola:                 { crea: creaEdicola,                larghezza:  4.8, profondita:  3.6, lunghezza:  3.6, altezza: 3.4, punti: { coda: [0, 2.1], addetto: [-0.6, -0.4] } },
  bar_stazione:            { crea: creaBarStazione,            larghezza:  5.4, profondita:  3.6, lunghezza:  3.6, altezza: 3.3, punti: { coda: [0, 2.2], addetto: [0, -0.3] } },
  sala_attesa:             { crea: creaSalaAttesa,             larghezza: 12.0, profondita: 10.0, lunghezza: 10.0, altezza: 4.5, punti: { ingresso: [0, 4.2], attesa: [0, 0] } },
  panchina_binario:        { crea: creaPanchinaBinario,        larghezza:  3.1, profondita:  0.7, lunghezza:  0.7, altezza: 0.9, punti: { seduta: [0, 0.35] } },
};
