// Gugghiland — citta' tutta rosa, medievale e moderna
// Modelli per La Rossa dei Borghi (contributi/muse). File autonomo: nessun
// file condiviso, helper duplicati di proposito in ogni file citta'.
// Formato: MODELLI = { nome: { crea(qualita), larghezza, profondita, altezza } }
// qualita: 'alta' | 'media' | 'leggera'. Metri, Y in alto, base a y=0,
// centrato in x=0/z=0, facciata principale verso +Z.
// Geometrie unite per materiale (mergeGeometries): max 6 mesh per modello.
// Niente luci, niente timer, niente marchi o attivita' reali.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DET = { alta: 2, media: 1, leggera: 0 };
const det = q => (q in DET ? DET[q] : 1);
const seg = (q, a, m, l) => (q === 'alta' ? a : q === 'leggera' ? l : m);

// Texture disegnata su canvas (max 1024). Fuori dal browser (test Node)
// restituisce null: i materiali restano a tinta unita.
function texCanvas(w, h, disegna, ripX = 1, ripY = 1) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  disegna(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(ripX, ripY);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function mat(colore, op = {}) {
  return new THREE.MeshStandardMaterial({
    color: colore, roughness: op.r ?? 0.85, metalness: op.m ?? 0,
    map: op.map ?? null, transparent: !!op.tr, opacity: op.op ?? 1,
    side: op.doppio ? THREE.DoubleSide : THREE.FrontSide,
    emissive: op.e ?? 0x000000, emissiveIntensity: op.ei ?? 1,
  });
}

// Costruttore: accumula geometrie per chiave materiale e le unisce.
// push/pop applicano trasformazioni annidate (posizione + rotazioni).
class B {
  constructor() { this.parts = new Map(); this.stack = [new THREE.Matrix4()]; }
  top() { return this.stack[this.stack.length - 1]; }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz));
    m.setPosition(x, y, z);
    this.stack.push(new THREE.Matrix4().multiplyMatrices(this.top(), m));
  }
  pop() { this.stack.pop(); }
  add(geo, chiave) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(this.top());
    if (!this.parts.has(chiave)) this.parts.set(chiave, []);
    this.parts.get(chiave).push(g);
  }
  box(k, w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.BoxGeometry(w, h, d), k); this.pop();
  }
  cyl(k, rt, rb, h, s = 12, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.CylinderGeometry(rt, rb, h, s), k); this.pop();
  }
  cono(k, r, h, s = 12, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.ConeGeometry(r, h, s), k); this.pop();
  }
  sfera(k, r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, s = 14) {
    this.push(x, y, z); this.add(new THREE.SphereGeometry(r, s, Math.max(4, Math.round(s * 0.72))).scale(sx, sy, sz), k); this.pop();
  }
  toro(k, R, t, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 20, arco = Math.PI * 2) {
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.TorusGeometry(R, t, Math.max(4, Math.min(8, Math.round(s / 2))), s, arco), k); this.pop();
  }
  // Tetto a due falde: prisma triangolare, colmo lungo Z, base a y.
  tetto2(k, w, h, d, x = 0, y = 0, z = 0, ry = 0) {
    const forma = new THREE.Shape();
    forma.moveTo(-w / 2, 0); forma.lineTo(w / 2, 0); forma.lineTo(0, h); forma.closePath();
    const g = new THREE.ExtrudeGeometry(forma, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d / 2);
    this.push(x, y, z, ry); this.add(g, k); this.pop();
  }
  build() {
    const gruppo = new THREE.Group();
    for (const [chiave, geos] of this.parts) {
      const mesh = new THREE.Mesh(mergeGeometries(geos, false), MATS[chiave]);
      mesh.castShadow = true; mesh.receiveShadow = true;
      gruppo.add(mesh);
    }
    return gruppo;
  }
}

// Finestra incassata su una parete: (x,y,z) centro sulla superficie,
// ry orienta la normale uscente (0 = +Z). Telaio in rilievo, vetro arretrato,
// davanzale; montanti solo media/alta, persiane solo alta.
function finestra(b, q, x, y, z, w, h, ry = 0, op = {}) {
  const d = det(q);
  b.push(x, y, z, ry);
  if (d === 0) {
    b.box('cornice', w + 0.18, h + 0.18, 0.12, 0, 0, 0);
    b.box(op.vetro || 'vetro', w, h, 0.05, 0, 0, 0.015);
  } else {
    b.box('scuro', w + 0.14, h + 0.14, 0.1, 0, 0, -0.02);
    b.box(op.vetro || 'vetro', w, h, 0.04, 0, 0, 0.0);
    const t = 0.09;
    b.box('cornice', w + 2 * t, t, 0.12, 0, h / 2 + t / 2, 0.02);
    b.box('cornice', w + 2 * t, t, 0.12, 0, -h / 2 - t / 2, 0.02);
    b.box('cornice', t, h, 0.12, -w / 2 - t / 2, 0, 0.02);
    b.box('cornice', t, h, 0.12, w / 2 + t / 2, 0, 0.02);
    b.box('cornice', w + 0.34, 0.09, 0.24, 0, -h / 2 - 0.13, 0.05); // davanzale
    b.box('cornice', 0.06, h, 0.05, 0, 0, 0.03); // montante verticale
    if (d === 2) b.box('cornice', w, 0.06, 0.05, 0, h * 0.12, 0.03);
    if (op.persiane && d === 2) {
      const kp = op.persiane;
      b.box(kp, w * 0.52, h + 0.1, 0.05, -w / 2 - w * 0.3, 0, 0.04);
      b.box(kp, w * 0.52, h + 0.1, 0.05, w / 2 + w * 0.3, 0, 0.04);
    }
    if (op.fioriera && d === 2) {
      b.box(op.fioriera, w + 0.2, 0.22, 0.3, 0, -h / 2 - 0.3, 0.12);
      for (let i = -1; i <= 1; i++) b.sfera(op.fiori || 'accento', 0.13, i * w * 0.32, -h / 2 - 0.14, 0.14, 1, 0.75, 1, 8);
    }
  }
  b.pop();
}

// Porta vera con telaio, pannello arretrato, maniglia e gradino. Base a y=0.
function porta(b, q, x, z, w, h, ry = 0, matPorta = 'legno', matCornice = 'cornice') {
  const d = det(q);
  b.push(x, 0, z, ry);
  b.box(matCornice, w + 0.3, h + 0.18, 0.16, 0, (h + 0.18) / 2, 0);
  b.box('scuro', w + 0.06, h + 0.04, 0.1, 0, h / 2, 0.03);
  b.box(matPorta, w, h, 0.08, 0, h / 2, 0.05);
  if (d === 2) {
    b.box(matPorta, w * 0.68, h * 0.34, 0.04, 0, h * 0.72, 0.1);
    b.box(matPorta, w * 0.68, h * 0.34, 0.04, 0, h * 0.28, 0.1);
  }
  if (d > 0) b.sfera('scuro', 0.055, w / 2 - 0.16, h * 0.48, 0.14, 1, 1, 1, 8);
  b.box(matCornice, w + 0.5, 0.14, 0.55, 0, 0.07, 0.3); // gradino
  b.pop();
}

// Balcone: soletta, ringhiera (pali fitti in alta, radi in media, solo
// corrimano in leggera), mensole in alta. (x,y,z) sul filo facciata.
function balcone(b, q, x, y, z, w, prof = 1.1, ry = 0, matSoletta = 'cornice', matRinghiera = 'metallo') {
  const d = det(q);
  b.push(x, y, z, ry);
  b.box(matSoletta, w, 0.18, prof, 0, -0.09, prof / 2);
  const alt = 1.0;
  b.box(matRinghiera, w, 0.07, 0.07, 0, alt, prof - 0.04);
  b.box(matRinghiera, 0.07, 0.07, prof, -w / 2 + 0.04, alt, prof / 2);
  b.box(matRinghiera, 0.07, 0.07, prof, w / 2 - 0.04, alt, prof / 2);
  if (d > 0) {
    b.box(matRinghiera, w, 0.05, 0.05, 0, 0.12, prof - 0.04);
    const passo = d === 2 ? 0.32 : 0.95;
    const n = Math.max(2, Math.round(w / passo));
    for (let i = 0; i <= n; i++)
      b.box(matRinghiera, 0.045, alt, 0.045, -w / 2 + 0.06 + (i * (w - 0.12)) / n, alt / 2, prof - 0.04);
    const ns = Math.max(1, Math.round(prof / passo));
    for (let i = 1; i <= ns; i++) {
      b.box(matRinghiera, 0.045, alt, 0.045, -w / 2 + 0.04, alt / 2, (i * prof) / (ns + 0.5));
      b.box(matRinghiera, 0.045, alt, 0.045, w / 2 - 0.04, alt / 2, (i * prof) / (ns + 0.5));
    }
  }
  if (d === 2) {
    b.box(matSoletta, 0.18, 0.5, 0.7, -w / 2 + 0.35, -0.42, 0.35);
    b.box(matSoletta, 0.18, 0.5, 0.7, w / 2 - 0.35, -0.42, 0.35);
  }
  b.pop();
}

// Gronda/cornicione perimetrale a quota y su rettangolo w x d.
function cornicione(b, k, w, d, y, sporg = 0.28, alt = 0.26) {
  b.box(k, w + 2 * sporg, alt, sporg, 0, y, d / 2 + sporg / 2 - 0.02);
  b.box(k, w + 2 * sporg, alt, sporg, 0, y, -d / 2 - sporg / 2 + 0.02);
  b.box(k, sporg, alt, d, -w / 2 - sporg / 2 + 0.02, y, 0);
  b.box(k, sporg, alt, d, w / 2 + sporg / 2 - 0.02, y, 0);
}

// ---- Materiali condivisi Gugghiland: tutto rosa, medievale e moderno ----
const texRosa = tono => texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = tono; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2000; i++) {
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(160,60,110,0.07)';
    g.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  }
}, 2, 2);
const texPietraRosa = texCanvas(512, 512, (g, w, h) => {
  g.fillStyle = '#c98aa8'; g.fillRect(0, 0, w, h);
  const rh = 42;
  for (let r = 0; r < h / rh; r++) {
    let x = r % 2 ? -50 : 0;
    while (x < w) {
      const bw = 78 + ((r * 31 + x * 7) % 40);
      const v = 196 + ((r * 17 + x) % 34);
      g.fillStyle = `rgb(${v},${v - 62},${v - 38})`;
      g.fillRect(x + 3, r * rh + 3, bw - 6, rh - 6);
      x += bw;
    }
  }
}, 3, 2);
const texVetroRosa = texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#c95f92'; g.fillRect(0, 0, w, h);
  const cw = w / 6, ch = h / 8;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) {
    const v = ((i * 7 + j * 13) % 5) / 5;
    g.fillStyle = v > 0.7 ? '#ffd9ea' : '#e58bb4';
    g.globalAlpha = 0.6 + v * 0.4;
    g.fillRect(i * cw + 2, j * ch + 2, cw - 4, ch - 4);
  }
  g.globalAlpha = 1; g.strokeStyle = 'rgba(120,30,80,0.85)'; g.lineWidth = 3;
  for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(i * cw, 0); g.lineTo(i * cw, h); g.stroke(); }
  for (let j = 0; j <= 8; j++) { g.beginPath(); g.moveTo(0, j * ch); g.lineTo(w, j * ch); g.stroke(); }
}, 3, 6);
const MATS = {
  muro1: mat(0xf7c3d9, { map: texRosa('#f7c3d9') }),
  muro2: mat(0xf29ec4, { map: texRosa('#f29ec4') }),
  muro3: mat(0xfbdce9, { map: texRosa('#fbdce9') }),
  muro4: mat(0xef8fb8, { map: texRosa('#ef8fb8') }),
  pietra: mat(0xe3a8c2, { map: texPietraRosa, r: 0.95 }),
  vetroRosa: mat(0xf0a8c8, { r: 0.18, m: 0.5, map: texVetroRosa }),
  cornice: mat(0xfff2f7, { r: 0.7 }),
  vetro: mat(0xbfe0f2, { r: 0.15, m: 0.35 }),
  scuro: mat(0x5a2c44, { r: 0.85 }),
  tetto: mat(0xc23a7d, { r: 0.85 }),
  accento: mat(0xe7549c, { r: 0.55, e: 0x8a1f56, ei: 0.35 }),
  pelliccia: mat(0xb98a5e, { r: 1 }),
  crema: mat(0xf3e2c8, { r: 1 }),
  marrone: mat(0x8a5f3d, { r: 0.95 }),
};

// Casa rosa parametrica con varianti: bovindo, torretta, balconi, portico.
function casaRosa(q, op) {
  const b = new B(), d = det(q);
  const { w, dep, piani, muro, variante } = op;
  const hp = 3.0, H = piani * hp + 0.7;
  b.box('cornice', w + 0.45, 0.7, dep + 0.45, 0, 0.35, 0);
  b.box(muro, w, piani * hp, dep, 0, 0.7 + (piani * hp) / 2, 0);
  for (let p = 0; p < piani; p++) {
    const y = 0.7 + p * hp + 1.72;
    const colonne = op.colonne;
    for (let c = 0; c < colonne; c++) {
      const x = -w / 2 + ((c + 0.5) * w) / colonne;
      if (p === 0 && Math.abs(x) < 1.2) continue; // porta centrale
      if (variante === 'bovindo' && p > 0 && c === Math.floor(colonne / 2)) continue;
      finestra(b, q, x, y, dep / 2, 1.1, 1.5, 0,
        { persiane: d === 2 ? 'accento' : null, fioriera: d === 2 && p > 0 ? 'accento' : null, fiori: 'accento' });
      if (variante === 'balconi' && p > 0) balcone(b, q, x, y - 0.85, dep / 2, 2.1, 1.05, 0, 'cornice', 'cornice');
    }
    if (d > 0) for (const s of [-1, 1]) for (let i = 0; i < 2; i++)
      finestra(b, q, s * w / 2, y, -dep / 4 + i * dep / 2, 1.0, 1.4, s * Math.PI / 2);
    if (d === 2) for (let c = 0; c < colonne; c++)
      finestra(b, q, -w / 2 + ((c + 0.5) * w) / colonne, y, -dep / 2, 1.05, 1.4, Math.PI);
  }
  porta(b, q, 0, dep / 2, 1.35, 2.45, 0, 'accento');
  if (variante === 'bovindo') { // bovindo centrale a due piani con tettino
    b.box(muro, 2.6, 5.6, 1.1, 0, 3.5, dep / 2 + 0.5);
    finestra(b, q, 0, 2.45, dep / 2 + 1.05, 1.5, 1.7, 0);
    finestra(b, q, 0, 5.45, dep / 2 + 1.05, 1.5, 1.7, 0);
    if (d > 0) { finestra(b, q, -1.3, 4.0, dep / 2 + 0.5, 0.8, 1.4, -Math.PI / 2); finestra(b, q, 1.3, 4.0, dep / 2 + 0.5, 0.8, 1.4, Math.PI / 2); }
    b.cono('tetto', 2.15, 1.5, 4, 0, 7.05, dep / 2 + 0.5, Math.PI / 4);
  }
  if (variante === 'torretta') { // torretta d'angolo con cono
    const s = seg(q, 18, 12, 9);
    b.cyl(muro, 1.85, 2.0, H + 1.6, s, w / 2 - 0.4, (H + 1.6) / 2, dep / 2 - 0.4);
    b.cyl('cornice', 2.1, 2.1, 0.45, s, w / 2 - 0.4, H + 1.8, dep / 2 - 0.4);
    b.cono('tetto', 2.45, 3.1, s, w / 2 - 0.4, H + 3.55, dep / 2 - 0.4);
    if (d > 0) for (let p = 0; p < piani; p++)
      finestra(b, q, w / 2 - 0.4, 0.7 + p * hp + 1.72, dep / 2 + 1.42, 0.85, 1.35, 0);
    if (d === 2) b.sfera('accento', 0.24, w / 2 - 0.4, H + 5.25, dep / 2 - 0.4, 1, 1, 1, 10);
  }
  if (variante === 'portico') { // portico d'ingresso con colonnine e tettoia
    for (const x of [-1.9, 1.9]) b.cyl('cornice', 0.13, 0.15, 2.9, seg(q, 12, 10, 7), x, 1.45, dep / 2 + 1.7);
    b.tetto2('tetto', 4.9, 1.15, 2.5, 0, 2.95, dep / 2 + 0.95, 0);
    b.box('cornice', 4.6, 0.24, 2.3, 0, 0.12, dep / 2 + 0.95);
    if (d === 2) for (const x of [-2.6, 2.6]) { b.box('accento', 0.65, 0.55, 0.65, x, 0.28, dep / 2 + 0.7); b.sfera('accento', 0.42, x, 0.85, dep / 2 + 0.7, 1, 0.85, 1, 10); }
  }
  cornicione(b, 'cornice', w, dep, H - 0.05, 0.32, 0.3);
  if (op.tetto === 'mansarda') {
    b.cono('tetto', Math.hypot(w, dep) / 2 + 0.35, 3.0, 4, 0, H + 1.5, 0, Math.PI / 4);
    if (d > 0) for (const x of [-w / 4, w / 4]) { // abbaini
      b.box(muro, 1.15, 1.35, 0.9, x, H + 0.85, dep / 2 - 0.55);
      finestra(b, q, x, H + 0.9, dep / 2 - 0.08, 0.75, 1.0, 0);
      b.tetto2('tetto', 1.45, 0.65, 1.15, x, H + 1.55, dep / 2 - 0.55, 0);
    }
  } else {
    b.tetto2('tetto', op.colmoLungoZ ? w + 1.0 : dep + 1.0, op.altezzaTetto || 2.7, op.colmoLungoZ ? dep + 1.0 : w + 1.0, 0, H, 0, op.colmoLungoZ ? 0 : Math.PI / 2);
    if (d > 0) { // comignolo con cappello
      b.box('cornice', 0.65, 1.7, 0.65, w / 4, H + (op.altezzaTetto || 2.7) * 0.72, 0);
      b.box('tetto', 0.9, 0.22, 0.9, w / 4, H + (op.altezzaTetto || 2.7) * 0.72 + 0.95, 0);
    }
  }
  return b.build();
}

export const MODELLI = {
  casa_rosa_bovindo: {
    larghezza: 11, profondita: 11, altezza: 12.9,
    crea: q => casaRosa(q, { w: 10, dep: 8.5, piani: 3, muro: 'muro1', variante: 'bovindo', colonne: 3, tetto: 'falde', altezzaTetto: 2.9 }),
  },
  casa_rosa_torretta: {
    larghezza: 12, profondita: 11.1, altezza: 15.2,
    crea: q => casaRosa(q, { w: 9.5, dep: 8.5, piani: 3, muro: 'muro2', variante: 'torretta', colonne: 3, tetto: 'falde', altezzaTetto: 2.6, colmoLungoZ: true }),
  },
  casa_rosa_balconi: {
    larghezza: 12.1, profondita: 11, altezza: 12.7,
    crea: q => casaRosa(q, { w: 11.5, dep: 9, piani: 3, muro: 'muro3', variante: 'balconi', colonne: 3, tetto: 'mansarda' }),
  },
  casa_rosa_portico: {
    larghezza: 12, profondita: 10.7, altezza: 10,
    crea: q => casaRosa(q, { w: 11, dep: 8, piani: 2, muro: 'muro4', variante: 'portico', colonne: 4, tetto: 'falde', altezzaTetto: 3.1 }),
  },
  // Castello rosa: mastio con torri, mura merlate, bandiere rosa.
  castello_rosa: {
    larghezza: 28.1, profondita: 21.6, altezza: 26,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 20, 14, 10);
      b.box('pietra', 25, 1.1, 19, 0, 0.55, 0);
      b.box('pietra', 9, 6.5, 1.5, -8, 4.35, 8.1);
      b.box('pietra', 9, 6.5, 1.5, 8, 4.35, 8.1);
      b.box('pietra', 7, 2.4, 1.5, 0, 6.4, 8.1);
      b.box('pietra', 25, 6.5, 1.5, 0, 4.35, -8.1);
      b.box('pietra', 1.5, 6.5, 14.7, -11.7, 4.35, 0);
      b.box('pietra', 1.5, 6.5, 14.7, 11.7, 4.35, 0);
      if (d > 0) {
        const passo = d === 2 ? 1.65 : 2.5;
        for (let x = -11.5; x <= 11.5; x += passo) {
          if (Math.abs(x) > 3.4) b.box('cornice', 0.9, 0.95, 0.45, x, 8.05, 8.6);
          b.box('cornice', 0.9, 0.95, 0.45, x, 8.05, -8.6);
        }
        for (let z = -6.5; z <= 6.5; z += passo) {
          b.box('cornice', 0.45, 0.95, 0.9, -12.2, 8.05, z);
          b.box('cornice', 0.45, 0.95, 0.9, 12.2, 8.05, z);
        }
      }
      b.box('scuro', 4.2, 5.2, 0.5, 0, 3.2, 7.95);
      b.toro('cornice', 2.1, 0.32, 0, 5.2, 8.9, 0, 0, 0, seg(q, 18, 12, 8), Math.PI);
      b.box('accento', 1.85, 4.3, 0.22, -0.97, 2.9, 8.25);
      b.box('accento', 1.85, 4.3, 0.22, 0.97, 2.9, 8.25);
      if (d > 0) for (const x of [-0.97, 0.97]) b.sfera('cornice', 0.11, x * 0.35, 2.9, 8.45, 1, 1, 1, 8);
      b.box('cornice', 6.2, 0.32, 2.6, 0, 0.16, 9.7);
      // mastio
      b.box('pietra', 9.5, 15.5, 8.5, 0, 8.85, -3.2);
      b.box('cornice', 10.5, 0.65, 9.5, 0, 16.9, -3.2);
      b.tetto2('tetto', 9.9, 4.4, 10.9, 0, 17.2, -3.2, Math.PI / 2);
      if (d > 0) for (let p = 0; p < 3; p++) for (const x of [-2.5, 0, 2.5])
        finestra(b, q, x, 6.4 + p * 4.1, 1.05, 0.95, 1.65, 0);
      if (d === 2) {
        b.cyl('scuro', 0.06, 0.08, 4.2, 8, 0, 23.6, -3.2);
        b.box('accento', 2.2, 1.2, 0.06, 1.15, 25.1, -3.2);
        b.sfera('cornice', 0.17, 0, 25.85, -3.2, 1, 1, 1, 10);
      }
      for (const [x, z, h] of [[-10.9, 7.5, 12.5], [10.9, 7.5, 14], [-10.9, -7.5, 11.5], [10.9, -7.5, 12]]) {
        b.cyl('pietra', 2.4, 2.75, h, s, x, 1.1 + h / 2, z);
        b.cyl('cornice', 2.85, 2.85, 0.6, s, x, 1.1 + h + 0.3, z);
        b.cono('tetto', 3.15, 4.3, s, x, 1.1 + h + 2.75, z);
        if (d > 0) { b.box('scuro', 0.4, 1.2, 0.3, x, 1.1 + h - 2.4, z + 2.35); b.box('vetro', 0.25, 0.95, 0.12, x, 1.1 + h - 2.4, z + 2.48); }
        if (d === 2) b.box('accento', 1.15, 0.7, 0.05, x + 0.6, 1.1 + h + 4.6, z);
      }
      b.box('pietra', 6, 4.2, 4.2, -7.3, 3.2, -4.2);
      b.tetto2('tetto', 4.9, 1.8, 6.7, -7.3, 5.3, -4.2, Math.PI / 2);
      b.box('pietra', 5.2, 3.8, 4, 7.5, 3.0, -4.5);
      b.tetto2('tetto', 4.7, 1.6, 5.9, 7.5, 4.9, -4.5, Math.PI / 2);
      if (d > 0) { finestra(b, q, -7.3, 3.6, -2.1, 0.9, 1.25, 0); finestra(b, q, 7.5, 3.4, -2.5, 0.9, 1.25, 0); }
      return b.build();
    },
  },
  // Torre delle mura rosa con tratto di muro merlato.
  torre_mura: {
    larghezza: 14.4, profondita: 7, altezza: 20.5,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 20, 14, 10);
      b.cyl('pietra', 2.7, 3.15, 12.5, s, 0, 6.25, 0);
      b.cyl('cornice', 3.25, 3.25, 0.7, s, 0, 12.85, 0);
      if (d > 0) for (let i = 0; i < (d === 2 ? 12 : 8); i++) {
        const a = (i / (d === 2 ? 12 : 8)) * Math.PI * 2;
        b.box('cornice', 0.85, 0.9, 0.4, Math.sin(a) * 3.05, 13.65, Math.cos(a) * 3.05, a);
      }
      b.cono('tetto', 3.45, 4.4, s, 0, 15.9, 0);
      if (d === 2) { b.cyl('scuro', 0.05, 0.07, 2.6, 8, 0, 19.2, 0); b.box('accento', 1.5, 0.85, 0.05, 0.8, 20.1, 0); }
      for (const lato of [-1, 1]) { // tratti di muro ai lati
        b.box('pietra', 4.6, 6.8, 1.5, lato * 4.9, 3.4, 0);
        if (d > 0) for (let i = 0; i < 3; i++)
          b.box('cornice', 0.9, 0.9, 0.45, lato * (3.6 + i * 1.45), 7.25, 0.5);
        b.box('cornice', 4.6, 0.4, 1.9, lato * 4.9, 6.95, 0);
      }
      porta(b, q, 0, 2.95, 1.25, 2.4, 0, 'accento');
      if (d > 0) for (const y of [5.6, 9.2]) {
        b.box('scuro', 0.45, 1.35, 0.35, 0, y, 2.72);
        b.box('vetro', 0.28, 1.1, 0.14, 0, y, 2.86);
      }
      if (d === 2) for (const a of [-0.9, 0.9]) {
        b.box('scuro', 0.45, 1.35, 0.35, Math.sin(a) * 2.72, 7.4, Math.cos(a) * 2.72, a);
        b.box('vetro', 0.28, 1.1, 0.14, Math.sin(a) * 2.86, 7.4, Math.cos(a) * 2.86, a);
      }
      return b.build();
    },
  },
  // Porta delle mura: arco tra due torrette, saracinesca, stemma generico.
  porta_mura: {
    larghezza: 17.8, profondita: 6, altezza: 15,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 18, 12, 9);
      for (const lato of [-1, 1]) {
        b.cyl('pietra', 2.35, 2.65, 10.5, s, lato * 5.4, 5.25, 0);
        b.cyl('cornice', 2.8, 2.8, 0.6, s, lato * 5.4, 10.8, 0);
        b.cono('tetto', 3.0, 3.9, s, lato * 5.4, 13.05, 0);
        if (d > 0) { b.box('scuro', 0.4, 1.2, 0.32, lato * 5.4, 8.2, 2.3); b.box('vetro', 0.25, 0.95, 0.14, lato * 5.4, 8.2, 2.44); }
        b.box('pietra', 2.6, 6.8, 1.5, lato * 7.6, 3.4, 0); // muro laterale
        if (d > 0) b.box('cornice', 0.9, 0.9, 0.45, lato * 7.6, 7.25, 0.5);
      }
      b.box('pietra', 8.6, 4.4, 2.6, 0, 8.6, 0); // corpo sopra l'arco
      b.box('pietra', 2.2, 6.4, 2.6, -3.2, 3.2, 0);
      b.box('pietra', 2.2, 6.4, 2.6, 3.2, 3.2, 0);
      b.box('scuro', 4.3, 6.4, 0.4, 0, 3.2, -0.9); // fondo del passaggio
      b.toro('cornice', 2.15, 0.36, 0, 6.4, 1.35, 0, 0, 0, seg(q, 20, 14, 10), Math.PI);
      b.box('cornice', 9.4, 0.55, 3.3, 0, 11.05, 0);
      if (d > 0) for (let x = -4; x <= 4; x += d === 2 ? 1.6 : 2.7)
        b.box('cornice', 0.9, 0.9, 0.45, x, 11.75, 1.35);
      if (d > 0) { // saracinesca a grata
        const n = d === 2 ? 7 : 5;
        for (let i = 0; i < n; i++) b.box('scuro', 0.11, 5.4, 0.11, -1.8 + (i * 3.6) / (n - 1), 3.6, 0.95);
        for (let i = 0; i < 3; i++) b.box('scuro', 3.9, 0.11, 0.11, 0, 1.6 + i * 2.0, 0.95);
      }
      finestra(b, q, 0, 9.3, 1.3, 1.1, 1.6, 0);
      if (d > 0) { finestra(b, q, -2.9, 9.3, 1.3, 0.85, 1.3, 0); finestra(b, q, 2.9, 9.3, 1.3, 0.85, 1.3, 0); }
      b.box('accento', 1.25, 1.55, 0.16, 0, 7.35, 1.42); // scudo generico rosa
      b.box('cornice', 0.75, 1.0, 0.18, 0, 7.35, 1.44);
      b.box('cornice', 7.5, 0.3, 4.6, 0, 0.15, 0.6); // soglia
      return b.build();
    },
  },
  // Grattacielo rosa a gradoni con corona luminosa.
  grattacielo_rosa_gradoni: {
    larghezza: 24.9, profondita: 23.2, altezza: 59.5,
    crea(q) {
      const b = new B(), d = det(q);
      const gradoni = [[24, 20, 20, 0], [19, 16.5, 17, 20], [14, 13, 15, 37]];
      gradoni.forEach(([w, dep, h, y0], i) => {
        b.box('vetroRosa', w, h, dep, 0, y0 + h / 2, -i * 0.9);
        b.box('cornice', w + 0.7, 0.6, dep + 0.7, 0, y0 + h + 0.3, -i * 0.9);
        if (d > 0) { b.box('accento', w + 0.85, 0.28, dep + 0.85, 0, y0 + h - 0.5, -i * 0.9);
          for (let fx = -w / 2 + 2; fx < w / 2; fx += 3.2) b.box('cornice', 0.32, h - 1, 0.32, fx, y0 + h / 2, dep / 2 - i * 0.9 + 0.1); }
      });
      b.box('cornice', 8, 2.6, 8, 0, 53.9, -1.8);
      b.cono('tetto', 5.6, 3.6, 4, 0, 57.0, -1.8, Math.PI / 4);
      if (d === 2) b.sfera('accento', 0.4, 0, 59.15, -1.8, 1, 1, 1, 10);
      b.box('scuro', 7, 4.8, 0.3, 0, 2.4, 9.9);
      b.box('vetro', 6.2, 4.1, 0.12, 0, 2.05, 10.05);
      b.box('cornice', 9, 0.25, 2.4, 0, 5.15, 10.9);
      b.box('cornice', 10, 0.26, 3.2, 0, 0.13, 11.2);
      return b.build();
    },
  },
  // Grattacielo rosa cilindrico con anelli e guglia.
  grattacielo_rosa_cilindro: {
    larghezza: 21.2, profondita: 22.4, altezza: 64.6,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 28, 18, 12);
      b.cyl('cornice', 10, 10.6, 1.3, s, 0, 0.65, 0);
      b.cyl('vetroRosa', 8.4, 9.2, 50, s, 0, 26.3, 0);
      const anelli = d === 2 ? 8 : d === 1 ? 5 : 2;
      for (let i = 1; i <= anelli; i++) {
        const y = 1.3 + (i * 50) / (anelli + 0.5);
        const r = 9.2 - ((y - 1.3) / 50) * 0.8 + 0.2;
        b.cyl('cornice', r, r, 0.42, s, 0, y, 0);
      }
      b.cyl('accento', 8.65, 8.65, 0.5, s, 0, 51.6, 0);
      b.cono('tetto', 8.2, 7.5, s, 0, 55.6, 0);
      b.cyl('cornice', 0.12, 0.3, 4.6, 8, 0, 61.6, 0);
      if (d === 2) b.sfera('accento', 0.42, 0, 64.15, 0, 1, 1, 1, 10);
      b.box('scuro', 6.4, 4.6, 0.3, 0, 2.3, 9.0);
      b.box('vetro', 5.6, 3.9, 0.12, 0, 1.95, 9.15);
      b.box('cornice', 8.2, 0.25, 2.3, 0, 4.9, 9.9);
      b.box('cornice', 9.2, 0.26, 3.1, 0, 0.13, 10.2);
      return b.build();
    },
  },
  // Orsetto di peluche con fiocco rosa (generico, nessun personaggio esistente).
  orsetto_peluche: {
    larghezza: 1.4, profondita: 1.2, altezza: 2.2,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 14, 11, 6), s2 = seg(q, 14, 11, 5);
      b.sfera('pelliccia', 0.52, 0, 0.78, 0, 1, 1.12, 0.88, s); // corpo
      b.sfera('crema', 0.36, 0, 0.72, 0.3, 0.92, 1.12, 0.62, s); // pancia
      b.sfera('pelliccia', 0.44, 0, 1.72, 0, 1, 0.95, 0.92, s); // testa
      for (const lato of [-1, 1]) { // orecchie con interno rosa
        b.sfera('pelliccia', 0.17, lato * 0.34, 2.08, 0, 1, 1, 0.55, s2);
        if (d > 0) b.sfera('accento', 0.1, lato * 0.34, 2.08, 0.08, 1, 1, 0.4, seg(q, 10, 8, 6));
      }
      b.sfera('crema', 0.22, 0, 1.58, 0.34, 1.15, 0.78, 0.8, s); // muso
      b.sfera('scuro', 0.075, 0, 1.66, 0.52, 1.25, 0.8, 0.7, seg(q, 10, 8, 4)); // naso
      if (d > 0) b.box('scuro', 0.035, 0.13, 0.03, 0, 1.53, 0.53);
      b.sfera('scuro', 0.06, -0.17, 1.86, 0.38, 1, 1, 0.6, seg(q, 10, 8, 4)); // occhi
      b.sfera('scuro', 0.06, 0.17, 1.86, 0.38, 1, 1, 0.6, seg(q, 10, 8, 4));
      if (d === 2) { b.sfera('accento', 0.09, -0.3, 1.66, 0.36, 1, 0.7, 0.4, 10); b.sfera('accento', 0.09, 0.3, 1.66, 0.36, 1, 0.7, 0.4, 10); }
      for (const lato of [-1, 1]) { // braccia e gambe seduto
        b.sfera('pelliccia', 0.19, lato * 0.55, 0.95, 0.12, 0.75, 1.45, 0.75, s2);
        b.sfera('pelliccia', 0.24, lato * 0.4, 0.18, 0.42, 0.95, 0.72, 1.35, s2);
        if (d > 0) b.sfera('crema', 0.15, lato * 0.4, 0.2, 0.68, 0.95, 0.62, 0.5, seg(q, 12, 9, 6));
      }
      // fiocco rosa sul collo: due ali e nodo
      b.sfera('accento', 0.17, -0.19, 1.34, 0.42, 1.45, 0.72, 0.45, seg(q, 12, 9, 5));
      b.sfera('accento', 0.17, 0.19, 1.34, 0.42, 1.45, 0.72, 0.45, seg(q, 12, 9, 5));
      b.sfera('accento', 0.1, 0, 1.34, 0.47, 1, 1, 0.7, seg(q, 10, 8, 4));
      if (d === 2) { b.box('accento', 0.13, 0.34, 0.05, -0.1, 1.08, 0.44, 0, 0, 0.25); b.box('accento', 0.13, 0.34, 0.05, 0.1, 1.08, 0.44, 0, 0, -0.25); }
      return b.build();
    },
  },
  // Renna con corna ramificate, collare rosa e campanello.
  renna: {
    larghezza: 1.1, profondita: 2.5, altezza: 2.9,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 16, 12, 6);
      b.sfera('marrone', 0.52, 0, 1.18, -0.1, 0.82, 0.92, 1.65, s); // corpo
      if (d > 0) b.sfera('crema', 0.42, 0, 1.02, 0.12, 0.72, 0.78, 1.35, s); // ventre
      b.cyl('marrone', 0.21, 0.27, 0.72, seg(q, 12, 10, 6), 0, 1.58, 0.68, 0, 0.62); // collo
      b.sfera('marrone', 0.3, 0, 1.98, 0.95, 0.82, 0.92, 1.12, s); // testa
      b.sfera('crema', 0.19, 0, 1.88, 1.22, 0.85, 0.75, 1.0, seg(q, 12, 10, 5)); // muso
      b.sfera('accento', 0.085, 0, 1.94, 1.42, 1, 0.9, 0.8, seg(q, 10, 8, 4)); // naso rosa
      b.sfera('scuro', 0.05, -0.16, 2.08, 1.14, 1, 1, 0.6, seg(q, 8, 7, 4));
      b.sfera('scuro', 0.05, 0.16, 2.08, 1.14, 1, 1, 0.6, seg(q, 8, 7, 4));
      for (const lato of [-1, 1]) { // orecchie
        b.sfera('marrone', 0.13, lato * 0.3, 2.14, 0.82, 1.25, 0.55, 0.7, seg(q, 10, 8, 5));
        // corna: asta principale e rami
        b.cyl('crema', 0.028, 0.045, 0.85, seg(q, 7, 6, 5), lato * 0.2, 2.55, 0.78, 0, -0.28, lato * -0.38);
        if (d > 0) {
          b.cyl('crema', 0.02, 0.032, 0.42, 6, lato * 0.3, 2.62, 0.92, 0, 0.75, lato * -0.5);
          b.cyl('crema', 0.018, 0.03, 0.38, 6, lato * 0.42, 2.82, 0.72, 0, -0.5, lato * -0.85);
        }
        if (d === 2) b.cyl('crema', 0.015, 0.025, 0.3, 6, lato * 0.16, 2.42, 1.0, 0, 1.05, lato * -0.2);
      }
      for (const [x, z] of [[-0.24, 0.48], [0.24, 0.48], [-0.24, -0.72], [0.24, -0.72]]) {
        b.cyl('marrone', 0.085, 0.07, 0.95, seg(q, 10, 8, 5), x, 0.5, z);
        if (d > 0) b.box('scuro', 0.17, 0.13, 0.24, x, 0.065, z + 0.03); // zoccolo
      }
      b.sfera('crema', 0.16, 0, 1.42, -0.95, 0.9, 0.9, 0.7, seg(q, 10, 8, 4)); // coda
      b.toro('accento', 0.3, 0.055, 0, 1.68, 0.72, 1.05, 0, 0, seg(q, 18, 14, 6)); // collare rosa
      if (d > 0) b.sfera('crema', 0.09, 0, 1.4, 0.92, 1, 1.1, 1, 10); // campanello
      return b.build();
    },
  },
};
