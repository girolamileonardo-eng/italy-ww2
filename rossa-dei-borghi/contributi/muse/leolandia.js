// Leolandia — cittadina di montagna innevata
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

// ---- Materiali condivisi Leolandia: legno, pietra, neve, luce calda ----
const texLegno = texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#8a5c33'; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 8; r++) {
    g.fillStyle = r % 2 ? '#7d522c' : '#96683a';
    g.fillRect(0, r * 32, w, 30);
    g.fillStyle = 'rgba(50,30,12,0.55)';
    g.fillRect(0, r * 32 + 29, w, 3);
    for (let i = 0; i < 26; i++) {
      g.fillStyle = 'rgba(60,36,14,0.25)';
      g.fillRect(Math.random() * w, r * 32 + 4 + Math.random() * 22, 18 + Math.random() * 40, 2);
    }
  }
}, 2, 2);
const texPietra = texCanvas(512, 512, (g, w, h) => {
  g.fillStyle = '#6f6a61'; g.fillRect(0, 0, w, h);
  const rh = 44;
  for (let r = 0; r < h / rh; r++) {
    let x = r % 2 ? -55 : 0;
    while (x < w) {
      const bw = 82 + ((r * 29 + x * 7) % 42);
      const v = 104 + ((r * 19 + x) % 34);
      g.fillStyle = `rgb(${v + 8},${v + 2},${v - 8})`;
      g.fillRect(x + 3, r * rh + 3, bw - 6, rh - 6);
      x += bw;
    }
  }
}, 3, 2);
const MATS = {
  legno: mat(0xa97a4b, { map: texLegno, r: 0.9 }),
  pietra: mat(0x9a948a, { map: texPietra, r: 0.95 }),
  neve: mat(0xf6fafd, { r: 0.92 }),
  cornice: mat(0xf3ead8, { r: 0.8 }),
  vetro: mat(0xffd9a0, { r: 0.2, m: 0.25, e: 0xcc7f2e, ei: 0.55 }),
  scuro: mat(0x3d2c1e, { r: 0.9 }),
  muro: mat(0xf0e2c8, { r: 0.9 }),
  accento: mat(0xb03a30, { r: 0.6 }),
  metallo: mat(0x5c666e, { r: 0.4, m: 0.75 }),
  verde: mat(0x2e5d3a, { r: 0.95 }),
};

// Chalet: base in pietra, piani in legno, tetto largo con neve, balcone.
function chalet(q, op) {
  const b = new B(), d = det(q);
  const { w, dep, pianiLegno, variante } = op;
  const hBase = 2.7, hp = 2.85, H = hBase + pianiLegno * hp;
  b.box('pietra', w, hBase, dep, 0, hBase / 2, 0);
  b.box('legno', w - 0.3, pianiLegno * hp, dep - 0.3, 0, hBase + (pianiLegno * hp) / 2, 0);
  if (d > 0) for (let p = 0; p <= pianiLegno; p++) // travi marcapiano sporgenti
    b.box('scuro', w + 0.15, 0.24, dep + 0.15, 0, hBase + p * hp - 0.05, 0);
  const colonne = op.colonne;
  for (let c = 0; c < colonne; c++) {
    const x = -w / 2 + ((c + 0.5) * w) / colonne;
    if (Math.abs(x) > 1.1) finestra(b, q, x, 1.62, dep / 2, 1.0, 1.25, 0, { persiane: d === 2 ? 'neve' : null });
  }
  porta(b, q, 0, dep / 2, 1.3, 2.35, 0, 'scuro');
  for (let p = 0; p < pianiLegno; p++) {
    const y = hBase + p * hp + 1.62;
    for (let c = 0; c < colonne; c++) {
      const x = -w / 2 + ((c + 0.5) * w) / colonne;
      finestra(b, q, x, y, (dep - 0.3) / 2, 1.15, 1.45, 0, { persiane: d === 2 ? 'neve' : null });
    }
    if (variante !== 'largo' || p === 0)
      balcone(b, q, 0, y - 0.82, (dep - 0.3) / 2, w - 1.6, 1.25, 0, 'legno', 'legno');
    if (d > 0) for (const s of [-1, 1]) for (let i = 0; i < 2; i++)
      finestra(b, q, s * (w - 0.3) / 2, y, -dep / 4 + i * dep / 2, 1.0, 1.35, s * Math.PI / 2);
    if (d === 2) for (let c = 0; c < colonne; c++)
      finestra(b, q, -w / 2 + ((c + 0.5) * w) / colonne, y, -(dep - 0.3) / 2, 1.05, 1.35, Math.PI);
  }
  if (variante === 'portico') {
    for (const x of [-2.2, 2.2]) b.cyl('legno', 0.13, 0.15, 2.65, seg(q, 12, 10, 7), x, 1.32, dep / 2 + 1.55);
    b.box('legno', 5.6, 0.18, 2.3, 0, 2.78, dep / 2 + 0.85, 0, 0.22);
    b.box('neve', 5.6, 0.16, 2.3, 0, 2.92, dep / 2 + 0.85, 0, 0.22);
    b.box('pietra', 5.2, 0.26, 2.2, 0, 0.13, dep / 2 + 0.8);
  }
  if (variante === 'torre') { // balcone d'angolo che gira sul fianco
    balcone(b, q, w / 2 - 0.15, hBase + hp + 0.8, 0, dep - 2.2, 1.15, Math.PI / 2, 'legno', 'legno');
  }
  // tetto a falde molto sporgente: tavolato scuro + manto di neve
  const hTetto = op.altezzaTetto || 3.0;
  b.tetto2('scuro', op.colmoLungoZ ? w + 2.3 : dep + 2.3, hTetto, op.colmoLungoZ ? dep + 2.3 : w + 2.3, 0, H, 0, op.colmoLungoZ ? 0 : Math.PI / 2);
  b.tetto2('neve', op.colmoLungoZ ? w + 2.05 : dep + 2.05, hTetto - 0.28, op.colmoLungoZ ? dep + 2.05 : w + 2.05, 0, H + 0.3, 0, op.colmoLungoZ ? 0 : Math.PI / 2);
  if (d > 0) { // puntoni di gronda e comignolo in pietra
    const n = d === 2 ? 7 : 5;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + 0.6 + (i * (w - 1.2)) / (n - 1);
      b.box('legno', 0.16, 0.16, 1.15, x, H - 0.28, dep / 2 + 0.55, 0, 0.5);
    }
    b.box('pietra', 0.75, 2.0, 0.75, w / 4, H + hTetto * 0.66, 0);
    b.box('neve', 0.98, 0.24, 0.98, w / 4, H + hTetto * 0.66 + 1.1, 0);
  }
  if (variante === 'abbaini' && d > 0) for (const x of [-w / 4, w / 4]) {
    b.box('legno', 1.25, 1.45, 1.0, x, H + 1.0, dep / 2 - 0.75);
    finestra(b, q, x, H + 1.05, dep / 2 - 0.22, 0.8, 1.05, 0);
    b.tetto2('neve', 1.6, 0.7, 1.35, x, H + 1.75, dep / 2 - 0.75, 0);
  }
  if (d === 2) { // legnaia laterale
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++)
      b.cyl('legno', 0.14, 0.14, 1.15, 8, -w / 2 - 0.55, 0.32 + r * 0.3, -1.2 + i * 0.34 + (r % 2) * 0.15, 0, 0, Math.PI / 2);
    b.box('neve', 1.3, 0.18, 1.9, -w / 2 - 0.55, 1.28, -0.65);
  }
  return b.build();
}

export const MODELLI = {
  chalet_balcone: {
    larghezza: 12.3, profondita: 10.8, altezza: 11.7,
    crea: q => chalet(q, { w: 10, dep: 8.5, pianiLegno: 2, colonne: 3, variante: 'balcone', altezzaTetto: 3.1 }),
  },
  chalet_torre: {
    larghezza: 11.3, profondita: 10.8, altezza: 14.7,
    crea: q => chalet(q, { w: 9, dep: 8.5, pianiLegno: 3, colonne: 3, variante: 'torre', altezzaTetto: 3.3, colmoLungoZ: true }),
  },
  chalet_largo: {
    larghezza: 14.8, profondita: 12.1, altezza: 9,
    crea: q => chalet(q, { w: 12.5, dep: 9, pianiLegno: 1, colonne: 4, variante: 'portico', altezzaTetto: 3.4 }),
  },
  chalet_abbaini: {
    larghezza: 12.3, profondita: 10.8, altezza: 12.3,
    crea: q => chalet(q, { w: 10, dep: 8.5, pianiLegno: 2, colonne: 3, variante: 'abbaini', altezzaTetto: 3.9 }),
  },
  // Albergo di montagna: intonaco, balconi in legno ininterrotti, insegna.
  albergo_montagna: {
    larghezza: 20.4, profondita: 14.9, altezza: 16.6,
    crea(q) {
      const b = new B(), d = det(q);
      const w = 18, dep = 11, piani = 4, hp = 3.0, H = 1.0 + piani * hp;
      b.box('scuro', w + 0.6, 1.0, dep + 0.6, 0, 0.5, 0);
      b.box('muro', w, piani * hp, dep, 0, 1.0 + (piani * hp) / 2, 0);
      for (let p = 0; p < piani; p++) {
        const y = 1.0 + p * hp + 1.7;
        for (let c = 0; c < 6; c++) {
          const x = -w / 2 + ((c + 0.5) * w) / 6;
          if (p === 0 && (c === 2 || c === 3)) continue; // hall
          finestra(b, q, x, y, dep / 2, 1.25, 1.6, 0, { persiane: d === 2 ? 'legno' : null });
        }
        if (p > 0) balcone(b, q, 0, y - 0.92, dep / 2, w - 1.4, 1.3, 0, 'legno', 'legno');
        if (d > 0) for (const s of [-1, 1]) for (let i = 0; i < (d === 2 ? 3 : 1); i++)
          finestra(b, q, s * w / 2, y, d === 2 ? -dep / 3 + i * dep / 3 : 0, 1.1, 1.5, s * Math.PI / 2);
        if (d === 2) for (let c = 0; c < 6; c++)
          finestra(b, q, -w / 2 + ((c + 0.5) * w) / 6, y, -dep / 2, 1.15, 1.5, Math.PI);
        if (d > 0) b.box('legno', w + 0.25, 0.22, dep + 0.25, 0, 1.0 + (p + 1) * hp - 0.08, 0);
      }
      // hall vetrata e portico d'ingresso
      b.box('scuro', 5.6, 2.9, 0.25, 0, 2.45, dep / 2 - 0.02);
      b.box('vetro', 5.2, 2.6, 0.1, 0, 2.35, dep / 2 + 0.12);
      if (d > 0) for (let i = -2; i <= 2; i++) b.box('legno', 0.14, 2.6, 0.1, i * 1.3, 2.35, dep / 2 + 0.19);
      for (const x of [-3.1, 3.1]) b.cyl('legno', 0.15, 0.17, 3.3, seg(q, 12, 10, 7), x, 1.65, dep / 2 + 2.0);
      b.box('legno', 7.6, 0.22, 2.9, 0, 3.55, dep / 2 + 1.25, 0, 0.18);
      b.box('neve', 7.6, 0.2, 2.9, 0, 3.72, dep / 2 + 1.25, 0, 0.18);
      b.box('scuro', 7.2, 0.3, 3.0, 0, 0.15, dep / 2 + 1.2);
      b.box('legno', 6.4, 0.85, 0.2, 0, 4.55, dep / 2 + 0.12); // insegna generica
      if (d > 0) for (let i = 0; i < 6; i++) b.box('neve', 0.62, 0.34, 0.06, -2.55 + i * 1.02, 4.55, dep / 2 + 0.25);
      b.tetto2('scuro', dep + 2.4, 3.6, w + 2.4, 0, H, 0, Math.PI / 2);
      b.tetto2('neve', dep + 2.15, 3.32, w + 2.15, 0, H + 0.3, 0, Math.PI / 2);
      if (d > 0) for (const x of [-6, 0, 6]) { // abbaini
        b.box('muro', 1.3, 1.5, 1.05, x, H + 1.05, dep / 2 - 0.8);
        finestra(b, q, x, H + 1.1, dep / 2 - 0.24, 0.85, 1.1, 0);
        b.tetto2('neve', 1.65, 0.72, 1.4, x, H + 1.82, dep / 2 - 0.8, 0);
      }
      if (d === 2) { b.box('scuro', 0.8, 2.2, 0.8, -7.5, H + 2.2, 0); b.box('neve', 1.05, 0.24, 1.05, -7.5, H + 3.42, 0); }
      return b.build();
    },
  },
  // Stazione della funivia: vetrata, tetto a falde, fune e cabina.
  stazione_funivia: {
    larghezza: 15.6, profondita: 26.1, altezza: 16.6,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 18, 14, 9);
      b.box('pietra', 14, 2.2, 10, 0, 1.1, -4);
      b.box('legno', 13.4, 4.6, 9.4, 0, 4.5, -4);
      // grande vetrata frontale con montanti in legno
      b.box('vetro', 11.6, 3.9, 0.14, 0, 4.55, 0.78);
      b.box('legno', 12.2, 0.35, 0.3, 0, 6.65, 0.8);
      b.box('legno', 12.2, 0.35, 0.3, 0, 2.45, 0.8);
      if (d > 0) for (let i = 0; i <= 6; i++) b.box('legno', 0.2, 3.9, 0.18, -5.8 + i * 1.93, 4.55, 0.86);
      if (d === 2) b.box('legno', 11.6, 0.16, 0.16, 0, 4.55, 0.88);
      for (const lato of [-1, 1]) { // vetrate laterali
        b.box('vetro', 0.14, 3.4, 6.5, lato * 6.72, 4.6, -4);
        if (d > 0) for (let i = 0; i <= 3; i++) b.box('legno', 0.18, 3.4, 0.2, lato * 6.78, 4.6, -7.2 + i * 2.15);
      }
      b.box('legno', 3.2, 0.8, 0.18, 0, 7.35, 0.82); // insegna generica
      if (d > 0) for (let i = 0; i < 4; i++) b.box('neve', 0.5, 0.32, 0.06, -1.15 + i * 0.77, 7.35, 0.94);
      // tetto a falde con neve, colmo lungo X
      b.tetto2('legno', 11.6, 3.4, 15.6, 0, 6.8, -4, Math.PI / 2);
      b.tetto2('neve', 11.3, 3.12, 15.3, 0, 7.1, -4, Math.PI / 2);
      // struttura di uscita fune: pilone e braccio
      b.box('metallo', 0.55, 5.6, 0.55, -2.6, 8.6, 0.4);
      b.box('metallo', 0.55, 5.6, 0.55, 2.6, 8.6, 0.4);
      b.box('metallo', 6.2, 0.5, 0.7, 0, 11.55, 0.4);
      if (d === 2) { // ruota di rinvio
        b.toro('metallo', 1.05, 0.13, 0, 10.7, 0.4, 0, Math.PI / 2, 0, 22);
        for (let i = 0; i < 4; i++) b.box('metallo', 0.1, 2.0, 0.1, 0, 10.7, 0.4, 0, 0, (i * Math.PI) / 4);
      }
      // funi verso +Z in salita e cabina appesa
      const inclinazione = 0.32;
      for (const x of [-1.15, 1.15])
        b.cyl('metallo', 0.035, 0.035, 17, 6, x, 13.9, 8.2, 0, Math.PI / 2 - inclinazione);
      b.cyl('metallo', 0.09, 0.09, 1.7, 8, 0, 11.55, 7.6, 0, 0.32); // braccio cabina
      b.box('metallo', 1.5, 0.35, 0.8, 0, 10.85, 7.9); // carrello
      b.box('accento', 2.3, 2.15, 2.1, 0, 9.55, 7.9); // cabina
      b.box('vetro', 2.36, 0.95, 2.16, 0, 9.95, 7.9); // fascia vetrata
      b.box('neve', 2.5, 0.22, 2.3, 0, 10.72, 7.9);
      if (d > 0) { b.box('metallo', 0.1, 1.1, 0.08, 0, 9.3, 8.98); b.box('neve', 1.3, 0.4, 0.06, 0, 8.85, 8.97); }
      // banchina e recinzione
      b.box('pietra', 12, 0.35, 4.6, 0, 0.17, 2.6);
      if (d > 0) for (let x = -5.5; x <= 5.5; x += 1.57) b.box('legno', 0.11, 1.0, 0.11, x, 0.85, 4.75);
      if (d > 0) b.box('legno', 11.4, 0.1, 0.1, 0, 1.32, 4.75);
      const g = b.build();
      const esterno = new THREE.Group();
      g.position.z = -3.2; // centra stazione + funi sull'origine
      esterno.add(g);
      return esterno;
    },
  },
  // Baita: pietra sotto, legno sopra, legnaia e portico piccolo.
  baita: {
    larghezza: 9, profondita: 8.3, altezza: 7.7,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('pietra', 7, 2.5, 6, 0, 1.25, 0);
      b.box('legno', 6.7, 2.5, 5.7, 0, 3.75, 0);
      if (d > 0) b.box('scuro', 7.15, 0.24, 6.15, 0, 2.55, 0);
      porta(b, q, -1.6, 3.0, 1.15, 2.2, 0, 'scuro');
      finestra(b, q, 1.7, 1.55, 3.0, 1.0, 1.15, 0, { persiane: d === 2 ? 'neve' : null });
      finestra(b, q, -1.6, 4.15, 2.85, 1.05, 1.25, 0, { persiane: d === 2 ? 'neve' : null });
      finestra(b, q, 1.7, 4.15, 2.85, 1.05, 1.25, 0, { persiane: d === 2 ? 'neve' : null });
      balcone(b, q, 0, 3.35, 2.85, 5.6, 1.05, 0, 'legno', 'legno');
      if (d > 0) for (const s of [-1, 1]) finestra(b, q, s * 3.35, 4.15, 0, 0.95, 1.2, s * Math.PI / 2);
      b.tetto2('scuro', 7.6, 2.5, 8.6, 0, 5.0, 0, Math.PI / 2);
      b.tetto2('neve', 7.35, 2.24, 8.35, 0, 5.28, 0, Math.PI / 2);
      if (d > 0) {
        b.box('pietra', 0.65, 1.8, 0.65, 2.1, 6.6, 0);
        b.box('neve', 0.88, 0.22, 0.88, 2.1, 7.6, 0);
        // legnaia sotto la gronda laterale
        for (let r = 0; r < (d === 2 ? 4 : 3); r++) for (let i = 0; i < 5; i++)
          b.cyl('legno', 0.15, 0.15, 1.2, 8, 3.95, 0.35 + r * 0.32, -1.5 + i * 0.36 + (r % 2) * 0.16, 0, 0, Math.PI / 2);
        b.box('neve', 1.4, 0.18, 2.4, 3.95, 1.75, -0.8);
      }
      b.box('pietra', 3.4, 0.26, 1.6, -1.6, 0.13, 3.7);
      return b.build();
    },
  },
  // Abete innevato a strati.
  abete_innevato: {
    larghezza: 5, profondita: 5, altezza: 9.5,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 16, 12, 8);
      b.cyl('neve', 2.3, 2.5, 0.35, s, 0, 0.17, 0); // cumulo di neve
      b.cyl('legno', 0.16, 0.24, 1.6, 9, 0, 0.95, 0);
      const strati = d === 2 ? 5 : d === 1 ? 4 : 3;
      for (let i = 0; i < strati; i++) {
        const t = i / strati;
        const r = 2.15 * (1 - t * 0.72), y = 1.55 + i * 1.42, h = 2.3 - t * 0.7;
        b.cono('verde', r, h, s, 0, y + h / 2, 0);
        b.cono('neve', r * 0.82, h * 0.62, s, 0, y + h * 0.72, 0); // neve sui rami
      }
      b.cono('neve', 0.42, 1.0, s, 0, 1.55 + strati * 1.42 + 0.35, 0);
      if (d === 2) for (let i = 0; i < 8; i++) { // pigne/decorazioni generiche
        const a = i * 2.4, r = 1.55 - (i % 3) * 0.42;
        b.sfera('legno', 0.11, Math.sin(a) * r, 2.4 + (i % 4) * 1.25, Math.cos(a) * r, 0.8, 1.3, 0.8, 8);
      }
      return b.build();
    },
  },
};
