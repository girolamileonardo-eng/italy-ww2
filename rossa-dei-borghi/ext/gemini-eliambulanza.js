// Eliambulanza 118 bimotore leggero — La Rossa dei Borghi (contributi/gemini)
// Lunghezza totale 11.5 m (fusoliera 10.0 m), larghezza 2.4 m (rotore 10.2 m), altezza 3.45 m.
// Metri, Y verso l'alto, muso verso +X, base pattini a y = 0, centro x = 0 / z = 0.
// Livrea: gialla (#F2C500), ventre bianco, fascia rossa (#C8102E), 118 e croce azzurra (dritti su entrambi i lati!).
// Pezzi separati con perno al posto giusto: rotore, rotore_coda, portellone_s, portellone_d.
// Max 5 materiali condivisi con vertexColors. Limiti: alta <= 12.000, media <= 4.000, leggera <= 300.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DET = { alta: 2, media: 1, leggera: 0 };
const det = q => (q in DET ? DET[q] : 1);

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function texCanvas(w, h, draw, isLinear = false) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = isLinear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const TEX = {
  // 1) Livrea eliambulanza 118 (1024x512):
  // Top (v 0.5..1.0): Pannello fiancata giallo #F2C500 + fascia rossa #C8102E + ventre bianco + "118" + croce azzurra + "ELIAMBULANZA"
  // Bottom (v 0.0..0.5): Vernice aeronautica neutra con sottili rivetti/pannelli (tintabile via vertexColors!)
  livrea: texCanvas(1024, 512, (g) => {
    const r = rng(951);
    // Metà alta: fascia completa fiancata
    g.fillStyle = '#f2c500'; g.fillRect(0, 0, 1024, 146);
    g.fillStyle = '#c8102e'; g.fillRect(0, 146, 1024, 46);
    g.fillStyle = '#f4f4f2'; g.fillRect(0, 192, 1024, 64);
    // Croce azzurra soccorso + 118 nero + ELIAMBULANZA bianco sulla fascia rossa!
    g.fillStyle = '#1882d4';
    g.fillRect(210, 26, 36, 98); g.fillRect(178, 56, 100, 36);
    g.fillStyle = '#14171c'; g.font = 'bold 88px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('118', 512, 78);
    g.fillStyle = '#1882d4';
    g.fillRect(778, 26, 36, 98); g.fillRect(746, 56, 100, 36);
    g.fillStyle = '#ffffff'; g.font = 'bold 30px sans-serif';
    g.fillText('ELIAMBULANZA  •  SOCCORSO AEREO', 512, 170);

    // Metà bassa: lamiera aeronautica neutra con sottili linee pannello (tintabile in giallo/bianco/rosso!)
    g.fillStyle = '#f2f2f0'; g.fillRect(0, 256, 1024, 256);
    g.strokeStyle = 'rgba(40,44,50,0.16)'; g.lineWidth = 2;
    for (let x = 128; x < 1024; x += 128) { g.beginPath(); g.moveTo(x, 256); g.lineTo(x, 512); g.stroke(); }
    for (let i = 0; i < 240; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(30,28,24,0.035)' : 'rgba(255,255,255,0.04)';
      g.fillRect(r() * 1020, 256 + r() * 252, 3 + r() * 8, 2 + r() * 5);
    }
  }),
  livreaRough: texCanvas(512, 512, (g) => { g.fillStyle = 'rgb(76,76,76)'; g.fillRect(0, 0, 512, 512); }, true),
  metallo: texCanvas(512, 512, (g) => {
    g.fillStyle = '#adb6c0'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 3) { g.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(20,24,30,0.06)'; g.fillRect(0, y, 512, 1.5); }
  }),
};

const MATS = {
  fus:   new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.livrea, roughnessMap: TEX.livreaRough, roughness: 1.0, metalness: 0.22, vertexColors: true }),
  met:   new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.metallo, roughness: 0.34, metalness: 0.78, vertexColors: true }),
  scuro: new THREE.MeshStandardMaterial({ color: 0x22262c, roughness: 0.78, metalness: 0.14, vertexColors: true }),
  vetro: new THREE.MeshStandardMaterial({ color: 0x1a2e3c, roughness: 0.06, metalness: 0.30, transparent: true, opacity: 0.44, vertexColors: true }),
  luci:  new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0.10, emissive: 0x201810, emissiveIntensity: 0.35, vertexColors: true }),
};

const UV = {
  fiancata: [0.01, 0.515, 0.99, 0.990],
  lamiera:  [0.01, 0.015, 0.99, 0.485],
};

const COL = {
  giallo:  [0.96, 0.79, 0.06],
  bianco:  [0.95, 0.95, 0.94],
  rosso:   [0.82, 0.09, 0.17],
  azzurro: [0.12, 0.52, 0.86],
  argento: [0.84, 0.87, 0.90],
  scuro:   [0.24, 0.27, 0.31],
  faro:    [1.00, 0.98, 0.88],
};

// ============================================================================
// BUILDER CON FUSOLIERA A SEZIONI ELLITTICHE REALI (LOFT AERODINAMICO!)
// ============================================================================
function makeLoftTube(sections, radSeg = 16) {
  // sections: array di { x, yCenter, ry, rz } dal muso (+X) alla coda (-X)
  const positions = [], uvs = [], indices = [];
  const nS = sections.length;
  for (let i = 0; i < nS; i++) {
    const s = sections[i];
    const u = i / (nS - 1);
    for (let j = 0; j <= radSeg; j++) {
      const a = (j / radSeg) * Math.PI * 2;
      const py = s.yCenter + Math.sin(a) * s.ry;
      const pz = Math.cos(a) * s.rz;
      positions.push(s.x, py, pz);
      uvs.push(u, j / radSeg);
    }
  }
  const stride = radSeg + 1;
  for (let i = 0; i < nS - 1; i++) {
    for (let j = 0; j < radSeg; j++) {
      const a = i * stride + j, b = a + 1, c = (i + 1) * stride + j, d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function finalizeGeo(geo, mat4, uvRect = null, tint = null, colorFn = null) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.applyMatrix4(mat4);
  if (!g.attributes.normal) g.computeVertexNormals();
  const pos = g.attributes.position, nor = g.attributes.normal, n = pos.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (uvRect) {
    const [u0, v0, u1, v1] = uvRect, uv = g.attributes.uv;
    for (let i = 0; i < n; i++) {
      uv.setXY(i, u0 + Math.max(0, Math.min(1, uv.getX(i))) * (u1 - u0), v0 + Math.max(0, Math.min(1, uv.getY(i))) * (v1 - v0));
    }
  }
  const cols = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), ny = nor.getY(i);
    const c = colorFn ? colorFn(x, y, z, ny) : (tint || [1, 1, 1]);
    const ao = ny < -0.4 ? 0.86 : 1.0;
    cols[i * 3] = Math.min(1, c[0] * ao);
    cols[i * 3 + 1] = Math.min(1, c[1] * ao);
    cols[i * 3 + 2] = Math.min(1, c[2] * ao);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  for (const k of Object.keys(g.attributes)) {
    if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color') g.deleteAttribute(k);
  }
  return g;
}

class Builder {
  constructor(q = 'media') {
    this.q = q; this.d = det(q); this.parts = new Map(); this.stack = [new THREE.Matrix4()];
  }
  top() { return this.stack[this.stack.length - 1]; }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz));
    m.setPosition(x, y, z);
    this.stack.push(new THREE.Matrix4().multiplyMatrices(this.top(), m));
  }
  pop() { this.stack.pop(); }
  add(geo, k, uvRect = null, tint = null, colorFn = null) {
    const g = finalizeGeo(geo, this.top(), uvRect, tint, colorFn);
    if (!this.parts.has(k)) this.parts.set(k, []);
    this.parts.get(k).push(g);
  }
  box(k, w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, uv = null, tint = null) {
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.BoxGeometry(w, h, d), k, uv, tint); this.pop();
  }
  cyl(k, rt, rb, h, s = 12, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, uv = null, tint = null) {
    const ss = this.d === 0 ? Math.min(5, s) : (this.d === 1 ? Math.max(6, Math.round(s * 0.6)) : s);
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.CylinderGeometry(rt, rb, h, ss), k, uv, tint); this.pop();
  }
  strut(k, ax, ay, az, bx, by, bz, r = 0.035, s = 6, uv = null, tint = null) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz);
    if (len < 0.01) return;
    const dir = new THREE.Vector3(dx, dy, dz).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const geo = new THREE.CylinderGeometry(r, r, len, this.d === 0 ? 4 : s);
    geo.applyQuaternion(quat); geo.translate((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
    this.add(geo, k, uv, tint);
  }
  decal(k, w, h, x, y, z, ry, uv, tint = null) {
    this.push(x, y, z, ry); this.add(new THREE.PlaneGeometry(w, h), k, uv, tint); this.pop();
  }
  buildMesh(name = '') {
    const mergedPerMat = [], mats = [];
    for (const [k, geos] of this.parts) {
      if (!geos.length) continue;
      mergedPerMat.push(mergeGeometries(geos, false));
      mats.push(MATS[k]);
    }
    if (!mergedPerMat.length) return null;
    const finalGeo = mergedPerMat.length === 1 ? mergedPerMat[0] : mergeGeometries(mergedPerMat, true);
    const mesh = new THREE.Mesh(finalGeo, mats.length === 1 ? mats[0] : mats);
    if (name) mesh.name = name;
    mesh.castShadow = true; mesh.receiveShadow = true;
    return mesh;
  }
}

function creaEliambulanza(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);

  // ==========================================================================
  // 1) FUSOLIERA AERODINAMICA LOFTATA (10.0 m da X = +4.8 muso a X = -5.2 coda)
  // Colorazione nativa bicolore tramite vertexColors: gialla sopra, fascia rossa a y = 1.15..1.38, ventre bianco sotto!
  // ==========================================================================
  const livreaFn = (x, y) => {
    if (x < -1.8) return y < 1.50 ? COL.bianco : (y < 1.66 ? COL.rosso : COL.giallo);
    if (y < 1.06) return COL.bianco;
    if (y < 1.24) return COL.rosso;
    return COL.giallo;
  };
  const radS = d === 2 ? 18 : (d === 1 ? 10 : 5);
  const fullSecs = [
    { x:  4.80, yCenter: 1.08, ry: 0.04, rz: 0.04 },
    { x:  4.52, yCenter: 1.12, ry: 0.34, rz: 0.48 },
    { x:  3.92, yCenter: 1.32, ry: 0.64, rz: 0.86 },
    { x:  3.10, yCenter: 1.54, ry: 0.88, rz: 1.06 },
    { x:  2.10, yCenter: 1.62, ry: 0.96, rz: 1.10 },
    { x:  0.60, yCenter: 1.62, ry: 0.96, rz: 1.10 },
    { x: -0.60, yCenter: 1.60, ry: 0.92, rz: 1.02 },
    { x: -1.45, yCenter: 1.66, ry: 0.66, rz: 0.68 },
    { x: -2.25, yCenter: 1.72, ry: 0.36, rz: 0.34 },
    { x: -3.70, yCenter: 1.76, ry: 0.25, rz: 0.22 },
    { x: -5.15, yCenter: 1.78, ry: 0.18, rz: 0.15 },
    { x: -5.25, yCenter: 1.78, ry: 0.04, rz: 0.04 },
  ];
  const secs = d === 0
    ? [fullSecs[0], fullSecs[3], fullSecs[6], fullSecs[8], fullSecs[10]]
    : fullSecs;
  b.add(makeLoftTube(secs, radS), 'fus', UV.lamiera, null, livreaFn);

  // Carena bimotore superiore (doppie turbine con prese d'aria e scarichi inclinati!)
  if (d >= 1) {
    const engSecs = [
      { x:  2.35, yCenter: 2.52, ry: 0.06, rz: 0.16 },
      { x:  1.80, yCenter: 2.66, ry: 0.34, rz: 0.64 },
      { x:  0.15, yCenter: 2.66, ry: 0.36, rz: 0.66 },
      { x: -1.15, yCenter: 2.56, ry: 0.24, rz: 0.44 },
      { x: -1.65, yCenter: 2.46, ry: 0.06, rz: 0.16 },
    ];
    b.add(makeLoftTube(engSecs, d === 2 ? 12 : 8), 'fus', UV.lamiera, COL.giallo);
    // 2 Prese d'aria anteriori + 2 ugelli di scarico posteriori in metallo scuro
    for (const sz of [-0.36, 0.36]) {
      b.cyl('scuro', 0.16, 0.18, 0.28, 8, 2.02, 2.68, sz, 0, 0, Math.PI / 2);
      b.cyl('met', 0.14, 0.17, 0.42, 8, -1.35, 2.58, sz, 0, 0, Math.PI / 2, null, COL.scuro);
    }
  } else {
    b.box('fus', 2.8, 0.48, 1.0, 0.6, 2.68, 0, 0, 0, 0, UV.lamiera, COL.giallo);
  }

  // Deriva verticale di coda (con anello Fenestron / alloggio rotore coda!) + stabilizzatori orizzontali con alette!
  b.box('fus', 1.10, 1.85, 0.16, -4.95, 2.25, 0, 0, 0, 0.32, UV.lamiera, COL.giallo);
  b.box('fus', 0.82, 0.44, 0.18, -5.25, 3.05, 0, 0, 0, 0.32, UV.lamiera, COL.rosso);
  b.box('fus', 0.68, 0.08, 2.45, -3.95, 1.76, 0, 0, 0, 0, UV.lamiera, COL.giallo);
  if (d >= 1) {
    for (const sz of [-1.22, 1.22]) b.box('fus', 0.72, 0.56, 0.07, -3.95, 1.82, sz, 0, 0, 0.18, UV.lamiera, COL.rosso);
  }

  // Cupola vetrata che segue la pelle della fusoliera, 4 cm fuori, con i montanti
  {
    const xs = [2.0, 2.5, 3.0, 3.5, 3.92, 4.2, 4.42], A0 = 0.16, A1 = Math.PI - 0.16;
    const sez = x => { for (let i = 0; i < secs.length - 1; i++) { const p = secs[i], n = secs[i + 1]; if (x <= p.x && x >= n.x) { const t = (p.x - x) / (p.x - n.x); return [p.yCenter + (n.yCenter - p.yCenter) * t, p.ry + (n.ry - p.ry) * t, p.rz + (n.rz - p.rz) * t]; } } return [1.6, 0.9, 1]; };
    const guscio = (a0, a1, X, fuori, na) => {
      const pos = [], idx = [];
      X.forEach(x => { const [y, ry, rz] = sez(x); for (let j = 0; j <= na; j++) { const a = a0 + (a1 - a0) * j / na; pos.push(x + fuori * 0.6, y + Math.sin(a) * (ry + fuori), Math.cos(a) * (rz + fuori)); } });
      for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < na; j++) { const p = i * (na + 1) + j, n = p + na + 1; idx.push(p, p + 1, n, p + 1, n + 1, n); }
      const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(idx); o.computeVertexNormals(); return o;
    };
    b.add(guscio(A0, A1, xs, 0.045, d === 0 ? 6 : 16), 'vetro');
    if (d >= 1) {
      b.add(guscio(Math.PI / 2 - 0.045, Math.PI / 2 + 0.045, xs, 0.06, 2), 'scuro');
      for (const s of [-1, 1]) b.add(guscio(Math.PI / 2 + s * 0.86 - 0.04, Math.PI / 2 + s * 0.86 + 0.04, xs, 0.06, 2), 'scuro');
      b.add(guscio(A0, A1, [1.94, 2.02], 0.06, 16), 'scuro');
    }
  }

  // Vetri panoramici cabina piloti (inclinati lungo la curva del muso!) + faro d'atterraggio!
  if (d >= 1) {
    // Finestrini anteriori cabina piloti (lati +Z e -Z) + scritte 118 + croce azzurra sui fianchi posteriori!
    for (const s of [-1, 1]) {
      // Decal 118 + croce azzurra + ELIAMBULANZA DRITTI su entrambi i lati della coda/fianco (mai specchiati!)
      b.decal('fus', 1.95, 0.58, -0.55, 1.48, s * 1.07, s > 0 ? 0 : Math.PI, UV.fiancata);
      // Luce di navigazione laterale (rossa a sinistra -Z, verde a destra +Z) + faro anteriore
      b.cyl('luci', 0.05, 0.05, 0.10, 6, -3.95, 1.82, s * 1.28, 0, Math.PI / 2, 0, null, s < 0 ? COL.rosso : [0.16, 0.88, 0.32]);
    }
    b.cyl('luci', 0.11, 0.12, 0.08, 8, 4.46, 0.90, 0, 0, 0, Math.PI / 2, null, COL.faro);
    // Antenne VHF sotto la coda + tagliacavi sopra il muso
    if (d === 2) {
      b.strut('scuro', 3.45, 2.28, 0, 3.15, 2.62, 0, 0.018, 4);
      b.strut('scuro', -2.8, 1.42, 0, -3.3, 1.02, 0, 0.014, 4);
    }
  }

  // Pattini d'atterraggio curvi appoggiati ESATTAMENTE a y = 0!
  for (const sz of [-1.05, 1.05]) {
    b.cyl('met', 0.055, 0.055, 4.15, 8, 1.25, 0.055, sz, 0, 0, Math.PI / 2, null, COL.scuro);
    if (d >= 1) {
      b.strut('met', 3.32, 0.055, sz, 3.82, 0.36, sz, 0.052, 6, null, COL.scuro); // punta ricurva anteriore!
      b.strut('met', 2.45, 0.055, sz, 2.25, 0.88, sz * 0.68, 0.048, 6, null, COL.scuro);
      b.strut('met', 0.05, 0.055, sz, 0.15, 0.88, sz * 0.68, 0.048, 6, null, COL.scuro);
      b.box('met', 1.65, 0.04, 0.18, 1.25, 0.24, sz * 0.96, 0, 0, 0, null, COL.argento); // predellino salita
    } else {
      b.box('met', 0.10, 0.78, 0.10, 2.2, 0.45, sz * 0.85, 0, 0, 0, null, COL.scuro);
      b.box('met', 0.10, 0.78, 0.10, 0.2, 0.45, sz * 0.85, 0, 0, 0, null, COL.scuro);
    }
  }
  // Albero fisso del rotore
  b.cyl('met', 0.11, 0.13, 0.44, 10, 1.05, 3.08, 0, 0, 0, 0, null, COL.scuro);
  g.add(b.buildMesh('fusoliera_eliambulanza'));

  // ==========================================================================
  // 2) PORTELLONI SCORREVOLI SEPARATI: portellone_s (-Z) e portellone_d (+Z)!
  // ==========================================================================
  const creaPortellone = (nome, side) => {
    const bp = new Builder(q);
    bp.box('fus', 1.55, 1.18, 0.08, 0, 0, 0, 0, 0, 0, UV.lamiera, COL.giallo);
    if (d >= 1) {
      bp.box('fus', 1.56, 0.18, 0.09, 0, -0.34, 0, 0, 0, 0, UV.lamiera, COL.rosso);
      bp.box('fus', 1.56, 0.18, 0.09, 0, -0.52, 0, 0, 0, 0, UV.lamiera, COL.bianco);
      bp.box('vetro', 1.08, 0.56, 0.10, 0, 0.20, 0);
      bp.box('scuro', 0.18, 0.04, 0.06, 0.58, -0.14, side * 0.05); // maniglia
      // Croce azzurra e 118 sul portellone (DRITTI su entrambi i lati!)
      bp.decal('fus', 1.44, 0.42, 0, -0.34, side * 0.052, side > 0 ? 0 : Math.PI, UV.fiancata);
    }
    const m = bp.buildMesh(nome);
    m.position.set(1.05, 1.54, side * 1.09);
    return m;
  };
  g.add(creaPortellone('portellone_s', -1));
  g.add(creaPortellone('portellone_d',  1));

  // ==========================================================================
  // 3) ROTORE PRINCIPALE SEPARATO (rotore, perno al centro dell'albero x = 1.05, y = 3.34, z = 0!)
  // ==========================================================================
  const br = new Builder(q);
  if (d === 0) {
    br.box('scuro', 10.2, 0.04, 0.26, 0, 0.02, 0);
    br.box('scuro', 0.26, 0.04, 10.2, 0, 0.02, 0);
  } else {
    br.cyl('met', 0.24, 0.28, 0.18, 12, 0, 0, 0, 0, 0, 0, null, COL.scuro);
    const nPale = 4, rPala = 5.10;
    for (let i = 0; i < nPale; i++) {
      const a = (i / nPale) * Math.PI * 2 + Math.PI / 4;
      br.push(0, 0.02, 0, a);
      br.box('scuro', rPala, 0.032, 0.26, rPala * 0.5, 0, 0);
      br.box('fus', 0.42, 0.036, 0.27, rPala - 0.26, 0, 0, 0, 0, 0, UV.lamiera, COL.giallo);
      br.box('met', 0.45, 0.09, 0.12, 0.35, 0, 0, 0, 0, 0, null, COL.argento);
      br.pop();
    }
  }
  const mRot = br.buildMesh('rotore');
  mRot.position.set(1.05, 3.34, 0);
  g.add(mRot);

  // ==========================================================================
  // 4) ROTORE DI CODA SEPARATO (rotore_coda, perno al centro x = -5.08, y = 2.48, z = 0.20!)
  // ==========================================================================
  const bt = new Builder(q);
  bt.cyl('met', 0.11, 0.11, 0.14, 8, 0, 0, 0, 0, Math.PI / 2, 0, null, COL.argento);
  for (let i = 0; i < (d === 0 ? 2 : 4); i++) {
    const a = (i / (d === 0 ? 2 : 4)) * Math.PI * 2;
    bt.push(0, 0, 0.04, 0, 0, a);
    bt.box('scuro', 0.85, 0.09, 0.025, 0.42, 0, 0);
    if (d >= 1) bt.box('fus', 0.16, 0.095, 0.03, 0.78, 0, 0, 0, 0, 0, UV.lamiera, COL.rosso);
    bt.pop();
  }
  const mTail = bt.buildMesh('rotore_coda');
  mTail.position.set(-5.08, 2.48, 0.18);
  g.add(mTail);

  return g;
}

export const MODELLI = {
  eliambulanza: { crea: creaEliambulanza, larghezza: 2.40, profondita: 2.40, lunghezza: 11.50, altezza: 3.45 },
};
