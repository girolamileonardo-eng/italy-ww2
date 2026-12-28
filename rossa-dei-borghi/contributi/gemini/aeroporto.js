// Aeroporto dove si entra a piedi — La Rossa dei Borghi (contributi/gemini)
// 14 modelli (AEROPORTO.md): atrio, banco_checkin, nastro_bagagli, controllo_sicurezza,
// sala_imbarco, gate, finger, ritiro_bagagli, bar, negozio, panchina_attesa,
// tabellone_voli, torre_controllo, carrello_bagagli.
// Metri, Y in alto, pavimento piano a y = 0, centro x = 0 / z = 0, fronte verso +Z.
// Pareti modulari separate: parete_nord, parete_sud, parete_est, parete_ovest.
// Porte automatiche: anta_sx, anta_dx. Schermo tabellone: schermo + userData.scrivi(righe).
// Ogni modello esporta punti: { ... }. Max 8 mesh statiche per modello, niente luci.
// Nessuna compagnia, negozio o marchio reale: tutto di fantasia.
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
  pavimento: texCanvas(512, 512, (g, w, h) => {
    g.fillStyle = '#d5d8dc'; g.fillRect(0, 0, w, h);
    const n = 4, s = w / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        g.fillStyle = (x + y) % 2 === 0 ? '#d8dbe0' : '#cfd3d8';
        g.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
      }
    }
    g.strokeStyle = 'rgba(90,98,108,0.32)'; g.lineWidth = 3;
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke();
      g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke();
    }
  }, 6, 6),

  legno: texCanvas(512, 256, (g, w, h) => {
    g.fillStyle = '#7e4a25'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      g.fillStyle = y % 32 === 0 ? 'rgba(255,210,160,0.08)' : 'rgba(0,0,0,0.08)';
      g.fillRect(0, y, w, 12);
    }
    g.strokeStyle = 'rgba(35,18,8,0.22)'; g.lineWidth = 2;
    for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  }, 2, 1),

  nastro: texCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#22262b'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#171a1e';
    for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 5);
    g.fillStyle = '#d4a32c';
    g.fillRect(0, 0, 12, h); g.fillRect(w - 12, 0, 12, h);
  }, 1, 4),

  insegnaCheckin: texCanvas(512, 128, (g, w, h) => {
    g.fillStyle = '#0f2836'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1f8a5b'; g.fillRect(0, 0, w, 14);
    g.fillStyle = '#f2f7f4';
    g.font = 'bold 58px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('CHECK-IN', w / 2, h / 2 + 6);
  }),

  insegnaGate: texCanvas(512, 128, (g, w, h) => {
    g.fillStyle = '#15345c'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e2b238'; g.fillRect(0, h - 14, w, 14);
    g.fillStyle = '#ffffff';
    g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('IMBARCO  A1', w / 2, h / 2 - 4);
  }),

  insegnaBar: texCanvas(512, 128, (g, w, h) => {
    g.fillStyle = '#332116'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e5b869';
    g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('CAFFÈ DEI BORGHI', w / 2, h / 2 + 2);
  }),

  insegnaNegozio: texCanvas(512, 128, (g, w, h) => {
    g.fillStyle = '#1b3556'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f3d479';
    g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('GALLERIA BORGHI', w / 2, h / 2 + 2);
  }),

  scaffali: texCanvas(512, 512, (g, w, h) => {
    g.fillStyle = '#e6e1d8'; g.fillRect(0, 0, w, h);
    const cols = ['#b8333a', '#2b5d94', '#d99a30', '#3d7c58', '#6a4b82', '#c76430'];
    for (let row = 0; row < 5; row++) {
      const y = 32 + row * 94;
      g.fillStyle = '#6c492c'; g.fillRect(10, y + 66, w - 20, 12);
      for (let i = 0; i < 12; i++) {
        g.fillStyle = cols[(row * 5 + i) % cols.length];
        const bh = 38 + ((i * 19 + row * 11) % 24);
        g.fillRect(22 + i * 39, y + 66 - bh, 26, bh);
      }
    }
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
  pavimento:    mat(0xffffff, { r: 0.42, m: 0.08, map: TEX.pavimento }),
  intonaco:     mat(0xe6e8eb, { r: 0.72, m: 0.04 }),
  cemento:      mat(0xb8bec6, { r: 0.76, m: 0.06 }),
  legno:        mat(0xffffff, { r: 0.58, m: 0.04, map: TEX.legno }),
  blu_banco:    mat(0x1b365d, { r: 0.36, m: 0.22 }),
  metallo:      mat(0xc8cfd8, { r: 0.28, m: 0.78 }),
  scuro:        mat(0x282d34, { r: 0.60, m: 0.25 }),
  nastro:       mat(0xffffff, { r: 0.78, m: 0.08, map: TEX.nastro }),
  vetro:        mat(0x7aa8c4, { r: 0.08, m: 0.25, tr: true, op: 0.36 }),
  vetro_scuro:  mat(0x0c1926, { r: 0.07, m: 0.74 }),
  luce:         mat(0xfffcf2, { r: 0.20, m: 0.05, e: 0xfff6dd, ei: 1.15 }),
  verde_luce:   mat(0x22a66d, { r: 0.30, m: 0.10, e: 0x1fc47c, ei: 0.75 }),
  insegna_chk:  mat(0xffffff, { r: 0.3, m: 0.1, map: TEX.insegnaCheckin, e: 0x337755, ei: 0.45 }),
  insegna_gate: mat(0xffffff, { r: 0.3, m: 0.1, map: TEX.insegnaGate, e: 0x335588, ei: 0.45 }),
  insegna_bar:  mat(0xffffff, { r: 0.3, m: 0.1, map: TEX.insegnaBar, e: 0x553311, ei: 0.35 }),
  insegna_neg:  mat(0xffffff, { r: 0.3, m: 0.1, map: TEX.insegnaNegozio, e: 0x224466, ei: 0.35 }),
  scaffali:     mat(0xffffff, { r: 0.62, m: 0.05, map: TEX.scaffali }),
  rosso_acc:    mat(0xb8202c, { r: 0.36, m: 0.20 }),
};

// ============================================================================
// BUILDER (unisce per materiale -> <= 8 mesh statiche, base sempre a y = 0!)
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
    if (k === 'scuro' || k === 'vetro' || k === 'vetro_scuro' || k === 'nastro') return 'scuro';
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
  sfera(k, r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, s = 10) {
    const ss = this.d === 0 ? Math.min(6, s) : s;
    this.push(x, y, z);
    this.add(new THREE.SphereGeometry(r, ss, Math.max(4, Math.round(ss * 0.65))).scale(sx, sy, sz), k);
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

// Helper: crea una parete rimovibile con nome (parete_nord / sud / est / ovest)
function creaParete(nome, q, buildFn) {
  const g = new THREE.Group();
  g.name = nome;
  const b = new Builder(q);
  buildFn(b);
  b.build(g);
  return g;
}

// Helper: crea una coppia di ante automatiche scorrevoli (anta_sx, anta_dx) in un varco largo wVarco, alto hVarco
function aggiungiPorteAutomatiche(gruppo, q, x, z, wVarco, hVarco, ry = 0) {
  const wAnta = wVarco / 2;
  const creaAnta = (nome, sx) => {
    const ag = new THREE.Group();
    ag.name = nome;
    const dx = sx * (wAnta / 2);
    const cos = Math.cos(ry), sin = Math.sin(ry);
    ag.position.set(x + dx * cos, hVarco / 2, z - dx * sin);
    ag.rotation.y = ry;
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
// 1. ATRIO — Modulo 24 × 24 m, alto 9 m (stile aeroporto-interno.jpg!)
// ============================================================================
function creaAtrio(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'intonaco');
  const W = 24, D = 24, H = 9;

  // Pavimento piano calpestabile a y = 0 (spessore verso l'alto solo 0.02 m -> base esatta 0.00!)
  b.box('pavimento', W, 0.04, D, 0, 0.02, 0);

  // 4 grandi pilastri cilindrici strutturali in cemento agli angoli interni (stile aeroporto-interno.jpg!)
  const colSeg = seg(q, 14, 10, 6);
  for (const sx of [-9.5, 9.5]) {
    for (const sz of [-9.5, 9.5]) {
      b.cyl('cemento', 0.58, 0.62, H - 0.8, colSeg, sx, (H - 0.8) / 2, sz);
      if (d >= 1) b.cyl('metallo', 0.68, 0.68, 0.25, colSeg, sx, 0.14, sz);
    }
  }

  // Copertura a graticcio luminoso (travi rientrate di 0.35 m dai bordi così non sporgono fuori!)
  const nTravi = d === 0 ? 4 : 7;
  for (let i = 0; i < nTravi; i++) {
    const pos = -11.2 + i * (22.4 / (nTravi - 1));
    b.box('intonaco', W - 0.6, 0.55, 0.34, 0, H - 0.32, pos);
    b.box('intonaco', 0.34, 0.55, D - 0.6, pos, H - 0.32, 0);
  }
  b.box('luce', W - 0.8, 0.08, D - 0.8, 0, H - 0.06, 0);
  b.build(g);

  // Pareti rimovibili sui 4 lati (spigoli sfalsati di 0.24 m per ZERO z-fighting agli angoli!)
  g.add(creaParete('parete_nord', q, pb => {
    pb.box('intonaco', W, H, 0.24, 0, H / 2, -D / 2 + 0.12);
    pb.box('legno', W - 2.4, 3.2, 0.08, 0, 3.6, -D / 2 + 0.28);
  }));
  g.add(creaParete('parete_sud', q, pb => {
    pb.box('vetro', 9.6, H - 0.4, 0.10, -7.0, H / 2, D / 2 - 0.08);
    pb.box('vetro', 9.6, H - 0.4, 0.10, +7.0, H / 2, D / 2 - 0.08);
    pb.box('vetro', 4.4, H - 3.4, 0.10, 0, 3.3 + (H - 3.4) / 2, D / 2 - 0.08);
    for (const mx of [-11.82, -7.0, -2.1, 2.1, 7.0, 11.82]) pb.box('metallo', 0.18, H, 0.22, mx, H / 2, D / 2 - 0.11);
    pb.box('metallo', 4.4, 0.24, 0.26, 0, 3.32, D / 2 - 0.13);
  }));
  aggiungiPorteAutomatiche(g, q, 0, D / 2 - 0.12, 4.0, 3.2, 0);

  for (const [nome, sx] of [['parete_est', 1], ['parete_ovest', -1]]) {
    g.add(creaParete(nome, q, pb => {
      pb.box('vetro', 0.10, H - 0.4, D - 0.6, sx * (W / 2 - 0.08), H / 2, 0);
      for (const mz of [-11.55, -6.0, 0, 6.0, 11.55]) pb.box('metallo', 0.22, H, 0.18, sx * (W / 2 - 0.11), H / 2, mz);
      pb.box('metallo', 0.22, 0.18, D - 0.52, sx * (W / 2 - 0.11), 3.6, 0);
    }));
  }
  return g;
}

// ============================================================================
// 2. BANCO_CHECKIN — Banco check-in con bilancia, nastro bagagli, monitor, insegna
// ============================================================================
function creaBancoCheckin(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'blu_banco');

  // Corpo principale banco check-in (blu scuro + piano in metallo/legno)
  b.box('blu_banco', 2.2, 1.05, 1.10, -0.55, 0.525, 0);
  b.box('metallo', 2.26, 0.07, 1.18, -0.55, 1.07, 0);
  b.box('legno', 1.95, 0.72, 0.06, -0.55, 0.54, 0.57); // pannello frontale elegante

  // Bilancia + nastro trasporto bagagli integrato sul fianco destro (+X)
  b.box('metallo', 1.15, 0.32, 1.35, 1.15, 0.16, 0.05);
  b.box('nastro', 1.05, 0.06, 1.25, 1.15, 0.34, 0.05);
  b.box('scuro', 0.08, 0.52, 1.15, 0.56, 0.56, 0.02); // paratia divisoria

  // Monitor addetto + tastiera + stampante carte d'imbarco + schermo peso
  b.box('scuro', 0.52, 0.34, 0.05, -0.55, 1.34, -0.18, 0.15, 0, 0);
  b.box('scuro', 0.08, 0.20, 0.08, -0.55, 1.18, -0.20);
  if (d >= 1) {
    b.box('scuro', 0.42, 0.04, 0.18, -0.55, 1.12, -0.02);
    b.box('intonaco', 0.28, 0.16, 0.24, 0.15, 1.18, -0.10);
    b.box('verde_luce', 0.26, 0.14, 0.04, 0.62, 1.18, 0.42); // display peso kg
  }

  // Portale superiore con insegna luminosa "CHECK-IN" (stile aeroporto-interno.jpg!)
  b.cyl('metallo', 0.045, 0.045, 2.55, 8, -1.58, 1.275, -0.46);
  b.cyl('metallo', 0.045, 0.045, 2.55, 8, +1.64, 1.275, -0.46);
  b.box('scuro', 3.35, 0.48, 0.18, 0.03, 2.58, -0.46);
  b.box('insegna_chk', 3.20, 0.40, 0.05, 0.03, 2.58, -0.35);

  b.build(g);
  return g;
}

// ============================================================================
// 3. NASTRO_BAGAGLI — Modulo nastro trasportatore bagagli (4.0 m)
// ============================================================================
function creaNastroBagagli(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'metallo');

  b.box('metallo', 4.0, 0.18, 1.05, 0, 0.42, 0);
  b.box('nastro', 3.96, 0.06, 0.88, 0, 0.53, 0);
  // Sponde laterali di contenimento + piedini di appoggio a y = 0
  for (const s of [-1, 1]) {
    b.box('metallo', 4.0, 0.16, 0.06, 0, 0.58, s * 0.50);
    for (const px of [-1.75, 0, 1.75]) {
      b.box('scuro', 0.10, 0.36, 0.10, px, 0.18, s * 0.42);
    }
  }
  if (d >= 1) {
    // Rulli di estremità
    b.cyl('scuro', 0.07, 0.07, 0.90, 8, -1.96, 0.48, 0, 0, Math.PI / 2, 0);
    b.cyl('scuro', 0.07, 0.07, 0.90, 8, +1.96, 0.48, 0, 0, Math.PI / 2, 0);
  }
  b.build(g);
  return g;
}

// ============================================================================
// 4. CONTROLLO_SICUREZZA — Portale metal detector + scanner raggi X + rulliera
// ============================================================================
function creaControlloSicurezza(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'cemento');

  // Portale metal detector (passaggio libero >= 1.2 m × 2.45 m!)
  b.box('intonaco', 0.24, 2.55, 0.72, -1.55, 1.275, 0);
  b.box('intonaco', 0.24, 2.55, 0.72, -0.15, 1.275, 0);
  b.box('intonaco', 1.64, 0.28, 0.74, -0.85, 2.62, 0);
  b.box('verde_luce', 1.15, 0.10, 0.05, -0.85, 2.62, 0.39); // barra luce via libera

  // Macchina raggi X bagagli a mano + tunnel + rulliere ingresso/uscita
  b.box('cemento', 1.35, 1.48, 2.05, 1.15, 0.74, 0);
  b.box('blu_banco', 1.38, 0.26, 2.08, 1.15, 1.36, 0);
  b.box('scuro', 0.88, 0.66, 2.12, 1.15, 0.98, 0); // bocca tunnel con tendine piombo
  // Rulliere entrata (+Z) e uscita (-Z) con vaschette portaoggetti
  b.box('metallo', 0.92, 0.12, 4.6, 1.15, 0.68, 0);
  b.box('nastro', 0.82, 0.04, 4.55, 1.15, 0.76, 0);
  for (const sz of [-2.1, -1.2, 1.2, 2.1]) {
    b.box('scuro', 0.08, 0.64, 0.08, 0.76, 0.32, sz);
    b.box('scuro', 0.08, 0.64, 0.08, 1.54, 0.32, sz);
  }
  if (d >= 1) {
    // Vaschette grigie + postazione operatore con schermo raggi X
    b.box('scuro', 0.52, 0.10, 0.38, 1.15, 0.82, 1.75);
    b.box('scuro', 0.52, 0.10, 0.38, 1.15, 0.82, -1.65);
    b.box('blu_banco', 0.72, 0.95, 0.85, 2.25, 0.475, -0.2);
    b.box('scuro', 0.55, 0.38, 0.06, 2.25, 1.22, -0.2, -0.4, 0, 0);
  }
  b.build(g);
  return g;
}

// ============================================================================
// 5. SALA_IMBARCO — Modulo 24 × 18 m, alto 8 m con pareti rimovibili
// ============================================================================
function creaSalaImbarco(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'intonaco');
  const W = 24, D = 18, H = 8;

  b.box('pavimento', W, 0.04, D, 0, 0.02, 0);
  const colSeg = seg(q, 14, 10, 6);
  for (const sx of [-9.5, 9.5]) {
    for (const sz of [-6.8, 6.8]) {
      b.cyl('cemento', 0.48, 0.52, H - 0.7, colSeg, sx, (H - 0.7) / 2, sz);
    }
  }
  // Soffitto luminoso a travi (rientrate di 0.30 m per non sporgere dalle pareti!)
  const nX = d === 0 ? 4 : 6;
  for (let i = 0; i < nX; i++) {
    const px = -11.2 + i * (22.4 / (nX - 1));
    b.box('intonaco', 0.34, 0.50, D - 0.6, px, H - 0.30, 0);
  }
  for (const pz of [-8.2, -2.8, 2.8, 8.2]) b.box('intonaco', W - 0.6, 0.50, 0.34, 0, H - 0.30, pz);
  b.box('luce', W - 0.8, 0.08, D - 0.8, 0, H - 0.06, 0);
  b.build(g);

  // Pareti rimovibili sui 4 lati (sfalsate agli angoli per zero z-fighting!)
  g.add(creaParete('parete_nord', q, pb => {
    pb.box('vetro', W - 0.6, H - 0.4, 0.10, 0, H / 2, -D / 2 + 0.08);
    for (const mx of [-11.6, -6.0, 0, 6.0, 11.6]) pb.box('metallo', 0.18, H, 0.22, mx, H / 2, -D / 2 + 0.11);
    pb.box('metallo', W - 0.52, 0.18, 0.22, 0, 3.2, -D / 2 + 0.11);
  }));
  g.add(creaParete('parete_sud', q, pb => {
    pb.box('intonaco', 9.25, H, 0.24, -7.125, H / 2, D / 2 - 0.12);
    pb.box('intonaco', 9.25, H, 0.24, +7.125, H / 2, D / 2 - 0.12);
    pb.box('intonaco', 5.0, H - 3.4, 0.24, 0, 3.4 + (H - 3.4) / 2, D / 2 - 0.12);
  }));
  for (const [nome, sx] of [['parete_est', 1], ['parete_ovest', -1]]) {
    g.add(creaParete(nome, q, pb => {
      pb.box('intonaco', 0.24, H, D, sx * (W / 2 - 0.12), H / 2, 0);
      pb.box('legno', 0.08, 2.8, D - 2.2, sx * (W / 2 - 0.26), 2.8, 0);
    }));
  }
  return g;
}

// ============================================================================
// 6. GATE — Porta d'imbarco con banco addetto, insegna e porte automatiche (anta_sx/dx)
// ============================================================================
function creaGate(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'blu_banco');

  // Portale imbarco con passaggio libero largo 2.8 m × alto 2.65 m
  b.box('metallo', 0.22, 3.35, 0.30, -1.52, 1.675, -0.65);
  b.box('metallo', 0.22, 3.35, 0.30, +1.52, 1.675, -0.65);
  b.box('blu_banco', 3.55, 0.65, 0.34, 0, 3.05, -0.65);
  b.box('insegna_gate', 3.25, 0.48, 0.05, 0, 3.05, -0.46);

  // Banco addetto gate sul lato sinistro con lettore carte d'imbarco e monitor
  b.box('blu_banco', 1.45, 1.05, 0.88, -2.35, 0.525, 0.55);
  b.box('metallo', 1.52, 0.07, 0.94, -2.35, 1.08, 0.55);
  b.box('scuro', 0.45, 0.32, 0.05, -2.35, 1.32, 0.42);
  if (d >= 1) {
    // Lettore ottico carte d'imbarco con spia verde
    b.box('scuro', 0.24, 0.18, 0.24, -1.78, 1.18, 0.72);
    b.box('verde_luce', 0.18, 0.04, 0.18, -1.78, 1.28, 0.72);
  }
  b.build(g);

  // Porte automatiche apribili (varco largo 2.8 m × alto 2.65 m!)
  aggiungiPorteAutomatiche(g, q, 0, -0.65, 2.8, 2.65, 0);
  return g;
}

// ============================================================================
// 7. FINGER — Tunnel telescopico d'imbarco calpestabile fino all'aereo (16 m)
// ============================================================================
function creaFinger(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'intonaco');

  // Ponte tunnel sospeso calpestabile a quota porta aereo (y = 3.20 m, luce interna 2.55 m × 2.55 m!)
  const yP = 3.20;
  b.box('pavimento', 15.2, 0.24, 2.85, 0, yP - 0.12, 0); // pavimento interno calpestabile
  b.box('intonaco', 15.2, 0.24, 2.95, 0, yP + 2.68, 0);  // soffitto
  b.box('luce', 14.2, 0.06, 0.55, 0, yP + 2.54, 0);      // fascia luminosa soffitto
  for (const s of [-1, 1]) {
    b.box('intonaco', 15.2, 0.95, 0.16, 0, yP + 0.48, s * 1.40); // fascia bassa pareti
    b.box('vetro', 14.4, 1.62, 0.08, 0, yP + 1.74, s * 1.40);    // ampie vetrate laterali
    if (d >= 1) b.cyl('metallo', 0.03, 0.03, 14.6, 6, 0, yP + 0.95, s * 1.28, 0, 0, Math.PI / 2); // corrimano
  }
  // Soffietto flessibile di aggancio all'aereo (estremità +X)
  b.box('scuro', 0.95, 2.85, 2.98, 7.65, yP + 1.28, 0);

  // Colonna telescopica di sostegno con carrello gommato appoggiato esattamente a y = 0!
  b.cyl('cemento', 0.42, 0.46, yP - 0.55, 10, 4.2, (yP + 0.35) / 2, 0);
  b.box('scuro', 0.65, 0.38, 2.45, 4.2, 0.42, 0);
  for (const s of [-1, 1]) {
    b.cyl('scuro', 0.38, 0.38, 0.32, seg(q, 14, 10, 6), 4.2, 0.38, s * 1.28, 0, Math.PI / 2, 0);
  }
  // Rotonda di snodo lato terminal (-X) poggiata a terra fino a y = 0 (+0.18 m più alta del tetto ponte -> ZERO z-fighting!)
  b.cyl('cemento', 1.65, 1.65, yP + 2.98, seg(q, 14, 10, 6), -7.4, (yP + 2.98) / 2, 0);
  b.build(g);
  return g;
}

// ============================================================================
// 8. RITIRO_BAGAGLI — Nastro circolare / ovale di riconsegna bagagli (10 × 4.2 m)
// ============================================================================
function creaRitiroBagagli(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'metallo');

  // Basamento ovale + nastro a lamelle inclinato continuo
  b.box('metallo', 6.4, 0.52, 4.10, 0, 0.26, 0);
  b.cyl('metallo', 2.05, 2.05, 0.52, seg(q, 16, 12, 8), -3.2, 0.26, 0);
  b.cyl('metallo', 2.05, 2.05, 0.52, seg(q, 16, 12, 8), +3.2, 0.26, 0);

  // Nastro scuro sopraelevato
  b.box('nastro', 6.2, 0.14, 3.82, 0, 0.56, 0);
  b.cyl('nastro', 1.91, 1.91, 0.14, seg(q, 16, 12, 8), -3.2, 0.56, 0);
  b.cyl('nastro', 1.91, 1.91, 0.14, seg(q, 16, 12, 8), +3.2, 0.56, 0);

  // Isola centrale rialzata in acciaio e blu con colonna segnaletica luminosa
  b.box('blu_banco', 5.2, 0.72, 1.85, 0, 0.92, 0);
  b.cyl('blu_banco', 0.92, 0.92, 0.72, 12, -2.6, 0.92, 0);
  b.cyl('blu_banco', 0.92, 0.92, 0.72, 12, +2.6, 0.92, 0);
  b.cyl('metallo', 0.34, 0.38, 2.25, 10, 0, 2.25, 0);
  b.cyl('luce', 0.56, 0.56, 0.36, 12, 0, 3.25, 0);
  // Qualche valigia colorata di fantasia già sul nastro in alta/media!
  if (d >= 1) {
    b.box('rosso_acc', 0.65, 0.42, 0.28, 1.8, 0.84, 1.45, 0.2, 0, 0);
    b.box('blu_banco', 0.58, 0.38, 0.26, -2.1, 0.82, -1.42, -0.3, 0, 0);
  }
  b.build(g);
  return g;
}

// ============================================================================
// 9. BAR — Caffetteria dell'aeroporto con bancone, vetrina, macchina caffè e sgabelli
// ============================================================================
function creaBar(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'legno');

  // Bancone principale in legno caldo + piano chiaro + zoccolo scuro
  b.box('legno', 5.4, 1.04, 1.05, 0, 0.52, 0.75);
  b.box('intonaco', 5.52, 0.08, 1.18, 0, 1.08, 0.75);
  b.box('scuro', 5.36, 0.12, 1.02, 0, 0.06, 0.75);

  // Vetrina refrigerata pasticceria in vetro sul lato destro
  b.box('vetro', 1.85, 0.62, 0.72, 1.55, 1.42, 0.75);
  b.box('metallo', 1.88, 0.06, 0.74, 1.55, 1.74, 0.75);

  // Retrobanco con macchina espresso cromata, scaffali e insegna luminosa "CAFFÈ DEI BORGHI"
  b.box('legno', 5.4, 0.96, 0.75, 0, 0.48, -1.25);
  b.box('intonaco', 5.4, 2.85, 0.24, 0, 1.425, -1.68);
  b.box('scaffali', 4.6, 1.25, 0.14, 0, 1.88, -1.52);
  b.box('insegna_bar', 4.4, 0.52, 0.10, 0, 2.95, -1.52);
  if (d >= 1) {
    b.box('metallo', 0.82, 0.52, 0.48, -1.2, 1.22, -1.20); // macchina caffè
    // 4 sgabelli alti davanti al bancone (base a y = 0)
    for (const sx of [-2.1, -0.9, 0.3, 1.5]) {
      b.cyl('metallo', 0.035, 0.035, 0.72, 6, sx, 0.36, 1.65);
      b.cyl('metallo', 0.22, 0.22, 0.04, 8, sx, 0.02, 1.65);
      b.cyl('scuro', 0.20, 0.20, 0.08, 8, sx, 0.75, 1.65);
    }
  }
  b.build(g);
  return g;
}

// ============================================================================
// 10. NEGOZIO — Boutique / Galleria commerciale aperta camminabile (6 × 4.5 m)
// ============================================================================
function creaNegozio(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'intonaco');

  // Pavimento + pareti laterali/fondo aperte sul fronte (+Z, varco largo 5.4 m!)
  b.box('pavimento', 6.0, 0.04, 4.5, 0, 0.02, 0);
  b.box('intonaco', 5.56, 3.08, 0.20, 0, 1.54, -2.15);
  for (const s of [-1, 1]) b.box('intonaco', 0.20, 3.08, 4.5, s * 2.9, 1.54, 0);
  b.box('intonaco', 6.0, 0.55, 4.5, 0, 3.35, 0);
  b.box('luce', 5.2, 0.06, 3.6, 0, 3.05, 0.10);

  // Scaffalature colorate su parete di fondo e fianchi + isola espositiva + cassa + insegna
  b.box('scaffali', 5.2, 2.35, 0.35, 0, 1.25, -1.85);
  for (const s of [-1, 1]) b.box('scaffali', 0.35, 2.20, 3.2, s * 2.60, 1.18, -0.35);
  b.box('blu_banco', 1.55, 0.96, 0.72, 1.45, 0.48, 0.85); // banco cassa
  if (d >= 1) {
    b.box('legno', 1.65, 0.88, 0.95, -0.85, 0.44, 0.15); // espositore centrale
    b.box('scuro', 0.42, 0.30, 0.05, 1.45, 1.18, 0.82);  // schermo cassa
  }
  b.box('insegna_neg', 4.8, 0.48, 0.10, 0, 3.35, 2.28);
  b.build(g);
  return g;
}

// ============================================================================
// 11. PANCHINA_ATTESA — Fila da 4 sedute ergonomiche da aeroporto su barra inox
// ============================================================================
function creaPanchinaAttesa(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'metallo');

  // Trave portante orizzontale + 3 gambe ad arco appoggiate esattamente a y = 0!
  b.box('metallo', 2.75, 0.09, 0.10, 0, 0.38, 0);
  for (const lx of [-1.20, 0, 1.20]) {
    b.box('metallo', 0.08, 0.36, 0.56, lx, 0.20, 0);
    b.box('scuro', 0.12, 0.04, 0.62, lx, 0.02, 0);
  }
  // 4 sedute ergonomiche curve scure + braccioli in alluminio
  for (let i = 0; i < 4; i++) {
    const sx = -1.05 + i * 0.70;
    b.box('scuro', 0.54, 0.06, 0.48, sx, 0.45, 0.04, 0, -0.06, 0);
    b.box('scuro', 0.54, 0.48, 0.06, sx, 0.68, -0.20, 0, -0.18, 0);
  }
  if (d >= 1) {
    for (let i = 0; i < 5; i++) {
      const ax = -1.40 + i * 0.70;
      b.box('metallo', 0.05, 0.24, 0.42, ax, 0.58, 0);
    }
  }
  b.build(g);
  return g;
}

// ============================================================================
// 12. TABELLONE_VOLI — Grande tabellone partenze con mesh 'schermo' e userData.scrivi(righe)
// ============================================================================
function creaTabelloneVoli(q = 'media') {
  const g = new THREE.Group();
  const b = new Builder(q, 'scuro');

  // Struttura portante a pavimento/sospesa con base a y = 0 + cornice nera
  b.box('scuro', 5.8, 2.55, 0.28, 0, 2.65, 0);
  for (const sx of [-2.4, 2.4]) {
    b.cyl('metallo', 0.08, 0.09, 1.45, 8, sx, 0.725, 0);
    b.box('metallo', 0.48, 0.06, 0.72, sx, 0.03, 0); // piedi a y = 0!
  }
  b.build(g);

  // Schermo LED scrivibile dinamico di nome 'schermo' + funzione userData.scrivi(righe)!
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
    ctx.fillStyle = '#0f1216'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1b222c'; ctx.fillRect(0, 0, w, 78);
    ctx.fillStyle = '#ffcb47';
    ctx.font = 'bold 42px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('ORA   DESTINAZIONE        VOLO   USCITA', 34, 42);
    const lista = Array.isArray(righe) && righe.length ? righe : [
      '09:20  BONILAND           AB 101  A1',
      '09:35  OLILAND            AB 214  A2',
      '09:50  LEOLANDIA          AB 307  B1',
      '10:05  SANTORIA           AB 412  B3',
      '10:20  INTERNAZIONALE     AB 520  A4',
    ];
    ctx.font = 'bold 38px monospace';
    lista.slice(0, 6).forEach((riga, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#ffd257' : '#f4e6b8';
      ctx.fillText(String(riga), 34, 126 + idx * 66);
    });
    tex.needsUpdate = true;
  };
  scrivi();

  const schermoMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, map: tex, roughness: 0.25, metalness: 0.1,
    emissive: 0xffb830, emissiveMap: tex, emissiveIntensity: 0.65,
  });
  const schermo = new THREE.Mesh(new THREE.PlaneGeometry(5.45, 2.25), schermoMat);
  schermo.name = 'schermo';
  schermo.position.set(0, 2.65, 0.16);
  g.add(schermo);
  g.userData.scrivi = scrivi;
  return g;
}

// ============================================================================
// 13. TORRE_CONTROLLO — Torre di controllo aeroportuale panoramica (26 m)
// ============================================================================
function creaTorreControllo(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'cemento');
  const sCol = seg(q, 16, 12, 8);

  // Basamento tecnico + avancorpo portale ingresso rettangolare (ZERO compenetrazione porta!)
  b.cyl('cemento', 3.8, 4.1, 3.6, sCol, 0, 1.8, 0);
  b.box('cemento', 3.0, 3.1, 1.15, 0, 1.55, 3.78);
  b.box('vetro_scuro', 2.2, 2.6, 0.10, 0, 1.3, 4.38);
  // Fusto rastremato con vano ascensore verticale sporgente fuori dal cono (ZERO intaglio a V!)
  b.cyl('cemento', 2.15, 2.85, 16.4, sCol, 0, 11.8, 0);
  b.box('scuro', 1.35, 16.2, 1.25, 0, 11.7, -2.55);

  // Calice svasato superiore + ballatoio panoramico + sala controllo ottagonale vetrata inclinata!
  b.cyl('intonaco', 4.6, 2.25, 2.2, sCol, 0, 20.8, 0);
  b.cyl('vetro_scuro', 4.55, 3.85, 2.85, sCol, 0, 23.2, 0); // vetrate inclinate antiriflesso!
  b.cyl('intonaco', 4.85, 4.75, 0.55, sCol, 0, 24.8, 0);    // tetto sporgente
  if (d >= 1) {
    // Console radar centrale visibile/struttura tetto + cupola radar bianca + antenne
    b.sfera('intonaco', 0.85, 0, 25.65, 0, 1, 0.9, 1, 10);
    b.cyl('metallo', 0.06, 0.08, 2.4, 6, 1.8, 26.2, 0);
    b.cyl('metallo', 0.05, 0.07, 1.9, 6, -1.6, 25.9, 0.8);
    // Striscia luci segnalazione rossa
    b.cyl('rosso_acc', 4.88, 4.88, 0.14, sCol, 0, 24.92, 0);
  }
  b.build(g);
  return g;
}

// ============================================================================
// 14. CARRELLO_BAGAGLI — Carrello portabagagli in acciaio con 3 ruote a y = 0
// ============================================================================
function creaCarrelloBagagli(q = 'media') {
  const g = new THREE.Group();
  const b = new Builder(q, 'metallo');
  const rR = 0.085;

  // Pianale inclinato portavaligie + paraurti anteriore in gomma
  b.box('metallo', 0.62, 0.04, 0.96, 0, 0.24, 0.02, 0, 0.06, 0);
  b.box('scuro', 0.66, 0.06, 0.10, 0, 0.20, 0.52);
  // Montanti inclinati + maniglione di spinta posteriore + cestello portaoggetti
  for (const s of [-1, 1]) {
    b.cyl('metallo', 0.018, 0.018, 0.94, 6, s * 0.28, 0.64, -0.40, 0.16, 0, 0);
  }
  b.cyl('scuro', 0.024, 0.024, 0.60, 8, 0, 1.06, -0.48, 0, 0, Math.PI / 2);
  b.box('metallo', 0.52, 0.18, 0.24, 0, 0.86, -0.34);

  // 3 ruote pivottanti (1 anteriore, 2 posteriori) con base esatta a y = 0.00!
  for (const [rx, rz] of [[0, 0.42], [-0.26, -0.36], [0.26, -0.36]]) {
    b.cyl('scuro', rR, rR, 0.045, seg(q, 10, 8, 6), rx, rR, rz, 0, 0, Math.PI / 2);
    b.box('metallo', 0.04, 0.12, 0.04, rx, rR + 0.09, rz);
  }
  b.build(g);
  return g;
}

// ============================================================================
// ESPORTAZIONE MODELLI (14 modelli con campo punti)
// ============================================================================
export const MODELLI = {
  atrio:               { crea: creaAtrio,               larghezza: 24.0, profondita: 24.0, lunghezza: 24.0, altezza:  9.0, punti: { ingresso: [0, 10.5], centro: [0, 0] } },
  banco_checkin:       { crea: creaBancoCheckin,        larghezza:  3.4, profondita:  1.4, lunghezza:  1.4, altezza:  2.8, punti: { coda: [-0.4, 1.8], addetto: [-0.5, -1.1] } },
  nastro_bagagli:      { crea: creaNastroBagagli,       larghezza:  4.0, profondita:  1.1, lunghezza:  1.1, altezza:  0.7, punti: { coda: [0, 1.3] } },
  controllo_sicurezza: { crea: creaControlloSicurezza,  larghezza:  4.4, profondita:  4.6, lunghezza:  4.6, altezza:  2.8, punti: { coda: [-0.85, 2.6], addetto: [2.25, -0.9] } },
  sala_imbarco:        { crea: creaSalaImbarco,         larghezza: 24.0, profondita: 18.0, lunghezza: 18.0, altezza:  8.0, punti: { ingresso: [0, 7.5], attesa: [0, 0] } },
  gate:                { crea: creaGate,                larghezza:  4.8, profondita:  2.1, lunghezza:  2.1, altezza:  3.4, punti: { coda: [0, 2.0], addetto: [-2.35, -0.3] } },
  finger:              { crea: creaFinger,              larghezza: 16.5, profondita:  3.3, lunghezza: 16.5, altezza:  6.0, punti: { ingresso: [-7.0, 0], uscita: [7.2, 0] } },
  ritiro_bagagli:      { crea: creaRitiroBagagli,       larghezza: 10.5, profondita:  4.2, lunghezza:  4.2, altezza:  3.5, punti: { coda: [0, 3.0] } },
  bar:                 { crea: creaBar,                 larghezza:  5.6, profondita:  3.8, lunghezza:  3.8, altezza:  3.2, punti: { coda: [0, 2.2], addetto: [0, -0.3] } },
  negozio:             { crea: creaNegozio,             larghezza:  6.0, profondita:  4.6, lunghezza:  4.6, altezza:  3.6, punti: { coda: [1.45, 2.1], addetto: [1.45, -0.1] } },
  panchina_attesa:     { crea: creaPanchinaAttesa,      larghezza:  2.9, profondita:  0.7, lunghezza:  0.7, altezza:  0.9, punti: { seduta: [0, 0.35] } },
  tabellone_voli:      { crea: creaTabelloneVoli,       larghezza:  5.8, profondita:  0.8, lunghezza:  0.8, altezza:  4.0, punti: { davanti: [0, 2.8] } },
  torre_controllo:     { crea: creaTorreControllo,      larghezza:  9.8, profondita:  9.8, lunghezza:  9.8, altezza: 27.4, punti: { ingresso: [0, 4.8], addetto: [0, 0] } },
  carrello_bagagli:    { crea: creaCarrelloBagagli,     larghezza:  0.7, profondita:  1.1, lunghezza:  1.1, altezza:  1.1, punti: { maniglia: [0, -0.8] } },
};
