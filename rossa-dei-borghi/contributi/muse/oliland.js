// Oliland — citta' moderna ai piedi di un castello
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

// ---- Materiali condivisi Oliland: intonaci caldi, pietra del castello ----
const texIntonaco = tono => texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = tono; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(90,60,30,0.06)';
    g.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  }
}, 2, 2);
const texPietra = texCanvas(512, 512, (g, w, h) => {
  g.fillStyle = '#8d8272'; g.fillRect(0, 0, w, h);
  const rh = 42;
  for (let r = 0; r < h / rh; r++) {
    let x = r % 2 ? -50 : 0;
    while (x < w) {
      const bw = 78 + ((r * 31 + x * 7) % 40);
      const v = 118 + ((r * 17 + x) % 36);
      g.fillStyle = `rgb(${v + 22},${v + 8},${v - 14})`;
      g.fillRect(x + 3, r * rh + 3, bw - 6, rh - 6);
      x += bw;
    }
  }
}, 3, 2);
const MATS = {
  muro1: mat(0xf2e3c2, { map: texIntonaco('#f2e3c2') }),
  muro2: mat(0xe8b48f, { map: texIntonaco('#e8b48f') }),
  muro3: mat(0xdfe8dd, { map: texIntonaco('#dfe8dd') }),
  muro4: mat(0xf0cfd8, { map: texIntonaco('#f0cfd8') }),
  pietra: mat(0xb8ab96, { map: texPietra, r: 0.95 }),
  cornice: mat(0xf7f1e2, { r: 0.75 }),
  vetro: mat(0x87b5c9, { r: 0.15, m: 0.4 }),
  scuro: mat(0x3a3128, { r: 0.85 }),
  tetto: mat(0xa8542f, { r: 0.9 }),
  accento: mat(0x2e7d6b, { r: 0.6 }),
  legno: mat(0x7d5230, { r: 0.85 }),
  verde: mat(0x4a8f4f, { r: 0.95 }),
};

// Palazzina parametrica: piani, balconi/logge, tetto piano o a falde.
function palazzina(q, op) {
  const b = new B(), d = det(q);
  const { w, dep, piani, muro, stile } = op;
  const hp = 3.05, H = piani * hp + 0.9;
  b.box('cornice', w + 0.5, 0.9, dep + 0.5, 0, 0.45, 0); // zoccolo
  if (stile === 'scalini') {
    for (let p = 0; p < piani; p++) {
      const arretra = p * 1.15;
      b.box(muro, w, hp, dep - arretra, 0, 0.9 + p * hp + hp / 2, -arretra / 2);
      b.box('cornice', w + 0.4, 0.28, dep - arretra + 0.4, 0, 0.9 + (p + 1) * hp + 0.1, -arretra / 2);
      if (p > 0 && d > 0) b.box('verde', w - 1.4, 0.55, 0.8, 0, 0.9 + p * hp + 0.42, dep / 2 - arretra + 0.55);
    }
  } else {
    b.box(muro, w, piani * hp, dep, 0, 0.9 + (piani * hp) / 2, 0);
  }
  const colonne = op.colonne;
  for (let p = 0; p < piani; p++) {
    const y = 0.9 + p * hp + 1.75;
    const zf = stile === 'scalini' ? dep / 2 - p * 1.15 : dep / 2;
    for (let c = 0; c < colonne; c++) {
      const x = colonne === 1 ? 0 : -w / 2 + (w / (colonne - 1)) * c * 0.78 + w * 0.11;
      const portaFinestra = stile !== 'finestre' && p > 0;
      if (p === 0 && c === Math.floor(colonne / 2) && stile !== 'scalini') continue; // ingresso
      finestra(b, q, x, y, zf, portaFinestra ? 1.5 : 1.15, portaFinestra ? 2.25 : 1.45, 0,
        { persiane: d === 2 && p > 0 ? 'accento' : null, fioriera: d === 2 && stile === 'finestre' ? 'accento' : null });
      if (portaFinestra && stile === 'balconi') balcone(b, q, x, y - 1.18, zf, 2.3, 1.15, 0, 'cornice', 'cornice');
      if (portaFinestra && stile === 'logge' && d > 0) {
        b.box('cornice', 0.22, hp - 0.2, 0.22, x - 1.25, y - 0.2, zf + 1.05);
        b.box('cornice', 0.22, hp - 0.2, 0.22, x + 1.25, y - 0.2, zf + 1.05);
        b.box('cornice', 2.7, 0.24, 1.3, x, y + 1.32, zf + 0.55);
        balcone(b, q, x, y - 1.18, zf, 2.5, 1.1, 0, 'cornice', 'cornice');
      }
    }
    if (d > 0) { // finestre laterali e retro
      for (const s of [-1, 1]) for (let i = 0; i < 2; i++)
        finestra(b, q, s * w / 2, y, -dep / 4 + i * dep / 2, 1.05, 1.4, s * Math.PI / 2);
      if (d === 2) for (let c = 0; c < colonne; c++) {
        const x = colonne === 1 ? 0 : -w / 2 + (w / (colonne - 1)) * c * 0.78 + w * 0.11;
        finestra(b, q, x, y, -dep / 2, 1.1, 1.4, Math.PI);
      }
    }
    if (d > 0 && stile !== 'scalini') b.box('cornice', w + 0.24, 0.2, dep + 0.24, 0, 0.9 + (p + 1) * hp - 0.05, 0); // marcapiano
  }
  porta(b, q, stile === 'scalini' ? -w / 4 : 0, dep / 2, 1.5, 2.5, 0, 'accento');
  if (d > 0) { // pensilina ingresso e numero civico generico
    b.box('cornice', 2.6, 0.16, 1.1, stile === 'scalini' ? -w / 4 : 0, 2.95, dep / 2 + 0.5);
    b.box('accento', 0.42, 0.42, 0.06, (stile === 'scalini' ? -w / 4 : 0) + 1.25, 2.1, dep / 2 + 0.05);
  }
  const yTetto = H;
  if (op.tetto === 'falde') {
    cornicione(b, 'cornice', w, dep, yTetto - 0.1);
    b.tetto2('tetto', dep + 1.1, op.altezzaTetto || 2.4, w + 1.1, 0, yTetto, 0, Math.PI / 2);
    if (d === 2) { b.box('tetto', dep + 1.2, 0.22, 0.4, 0, yTetto + (op.altezzaTetto || 2.4) + 0.05, 0); b.box('cornice', 0.7, 1.6, 0.7, w / 4, yTetto + 1.6, 0); }
  } else {
    cornicione(b, 'cornice', w, dep, yTetto - 0.05, 0.4, 0.4);
    b.box('cornice', w - 0.6, 0.9, dep - 0.6, 0, yTetto + 0.45, 0); // parapetto/attico
    if (d === 2 && stile === 'balconi') { // pergola sul tetto
      for (const x of [-w / 4, w / 4]) for (const z of [-dep / 4, dep / 4])
        b.box('accento', 0.16, 2.2, 0.16, x, yTetto + 1.9, z);
      for (let i = 0; i < 6; i++) b.box('accento', w / 2 + 0.8, 0.1, 0.24, 0, yTetto + 3.05, -dep / 4 + i * dep / 10);
    }
  }
  return b.build();
}

export const MODELLI = {
  palazzina_terrazzi: {
    larghezza: 14.8, profondita: 12.5, altezza: 16.2,
    crea: q => palazzina(q, { w: 14, dep: 11, piani: 4, muro: 'muro1', stile: 'balconi', colonne: 3, tetto: 'piano' }),
  },
  palazzina_logge: {
    larghezza: 16.1, profondita: 12.8, altezza: 15.9,
    crea: q => palazzina(q, { w: 15, dep: 11, piani: 4, muro: 'muro2', stile: 'logge', colonne: 3, tetto: 'falde', altezzaTetto: 2.6 }),
  },
  palazzina_finestre: {
    larghezza: 13.1, profondita: 11.6, altezza: 13,
    crea: q => palazzina(q, { w: 12, dep: 10, piani: 3, muro: 'muro3', stile: 'finestre', colonne: 4, tetto: 'falde', altezzaTetto: 2.8 }),
  },
  palazzina_scalini: {
    larghezza: 14.8, profondita: 13.4, altezza: 14,
    crea: q => palazzina(q, { w: 14, dep: 12, piani: 4, muro: 'muro4', stile: 'scalini', colonne: 3, tetto: 'piano' }),
  },
  // Castello in pietra: mastio, due torri tonde, mura merlate, porta ad arco.
  castello_pietra: {
    larghezza: 29.3, profondita: 22.8, altezza: 27.6,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 20, 14, 10);
      b.box('pietra', 26, 1.2, 20, 0, 0.6, 0); // basamento roccioso squadrato
      // mura perimetrali (fronte con varco centrale)
      b.box('pietra', 9.5, 7, 1.6, -8.25, 4.7, 8.6);
      b.box('pietra', 9.5, 7, 1.6, 8.25, 4.7, 8.6);
      b.box('pietra', 7, 2.6, 1.6, 0, 6.9, 8.6); // sopra la porta
      b.box('pietra', 26, 7, 1.6, 0, 4.7, -8.6);
      b.box('pietra', 1.6, 7, 15.6, -12.2, 4.7, 0);
      b.box('pietra', 1.6, 7, 15.6, 12.2, 4.7, 0);
      if (d > 0) { // merli
        const passo = d === 2 ? 1.7 : 2.6;
        for (let x = -12; x <= 12; x += passo) {
          if (Math.abs(x) > 3.6) b.box('pietra', 0.95, 1.0, 0.5, x, 8.7, 9.15);
          b.box('pietra', 0.95, 1.0, 0.5, x, 8.7, -9.15);
        }
        for (let z = -7; z <= 7; z += passo) {
          b.box('pietra', 0.5, 1.0, 0.95, -12.75, 8.7, z);
          b.box('pietra', 0.5, 1.0, 0.95, 12.75, 8.7, z);
        }
      }
      // porta ad arco con battenti in legno e saracinesca decorativa
      b.box('scuro', 4.4, 5.6, 0.5, 0, 3.4, 8.45);
      b.toro('cornice', 2.2, 0.34, 0, 5.6, 9.45, 0, 0, 0, seg(q, 18, 12, 8), Math.PI);
      b.box('legno', 1.95, 4.6, 0.22, -1.02, 3.1, 8.75);
      b.box('legno', 1.95, 4.6, 0.22, 1.02, 3.1, 8.75);
      if (d > 0) for (const x of [-1.02, 1.02]) for (let i = 0; i < 3; i++)
        b.box('scuro', 1.95, 0.16, 0.08, x, 1.6 + i * 1.5, 8.9);
      b.box('cornice', 6.4, 0.35, 2.6, 0, 0.18, 10.2); // soglia/ponte
      // mastio centrale
      b.box('pietra', 10, 17, 9, 0, 9.7, -3.5);
      b.box('cornice', 11, 0.7, 10, 0, 18.55, -3.5);
      b.tetto2('tetto', 10.4, 4.6, 11.4, 0, 18.9, -3.5, Math.PI / 2);
      if (d > 0) for (let p = 0; p < 3; p++) for (const x of [-2.6, 0, 2.6])
        finestra(b, q, x, 7 + p * 4.4, 1.0, 0.95, 1.7, 0);
      if (d === 2) { // bandiera generica senza stemma
        b.cyl('legno', 0.06, 0.08, 4.4, 8, 0, 25.4, -3.5);
        b.box('tetto', 2.3, 1.25, 0.06, 1.2, 26.9, -3.5);
      }
      // torri tonde angolari con tetto conico
      for (const [x, z, h] of [[-11.4, 8, 13.5], [11.4, 8, 15], [-11.4, -8, 12], [11.4, -8, 12.5]]) {
        b.cyl('pietra', 2.5, 2.85, h, s, x, 1.2 + h / 2, z);
        b.cyl('cornice', 2.95, 2.95, 0.65, s, x, 1.2 + h + 0.3, z);
        b.cono('tetto', 3.25, 4.2, s, x, 1.2 + h + 2.7, z);
        if (d > 0) { b.box('scuro', 0.42, 1.25, 0.3, x, 1.2 + h - 2.6, z + 2.45); b.box('vetro', 0.26, 1.0, 0.12, x, 1.2 + h - 2.6, z + 2.58); }
      }
      // edifici interni bassi visibili dal cortile
      b.box('pietra', 6.5, 4.6, 4.5, -7.6, 3.5, -4.5);
      b.tetto2('tetto', 5.2, 1.9, 7.2, -7.6, 5.8, -4.5, Math.PI / 2);
      b.box('pietra', 5.5, 4.0, 4.2, 7.8, 3.2, -4.8);
      b.tetto2('tetto', 4.9, 1.7, 6.2, 7.8, 5.2, -4.8, Math.PI / 2);
      if (d > 0) { finestra(b, q, -7.6, 3.9, -2.25, 0.9, 1.3, 0); finestra(b, q, 7.8, 3.6, -2.7, 0.9, 1.3, 0); }
      return b.build();
    },
  },
  // Fermata dell'autobus: pensilina, panca, palina, pannello.
  fermata_autobus: {
    larghezza: 7.3, profondita: 2.5, altezza: 3.2,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('cornice', 6.5, 0.28, 2.4, 0, 0.14, 0);
      for (const x of [-2.9, 2.9]) b.cyl('accento', 0.08, 0.08, 2.55, seg(q, 12, 10, 6), x, 1.55, -0.85);
      b.box('accento', 6.8, 0.16, 2.5, 0, 2.92, 0, 0, 0.07); // tetto inclinato
      b.box('cornice', 6.8, 0.22, 0.14, 0, 2.78, 1.22);
      if (d > 0) {
        b.box('vetro', 5.9, 1.75, 0.06, 0, 1.45, -0.95);
        b.box('vetro', 0.06, 1.75, 1.7, -3.05, 1.45, -0.1);
        b.box('cornice', 1.0, 1.4, 0.08, 2.35, 1.65, -0.88);
        b.box('accento', 1.0, 0.28, 0.09, 2.35, 2.18, -0.88);
        if (d === 2) for (let i = 0; i < 4; i++) b.box('scuro', 0.78, 0.07, 0.09, 2.35, 1.85 - i * 0.24, -0.88);
      }
      b.box('legno', 3.6, 0.12, 0.55, -0.5, 0.78, -0.55);
      if (d > 0) b.box('legno', 3.6, 0.45, 0.1, -0.5, 1.22, -0.85, 0, -0.14);
      for (const x of [-2.0, 1.0]) b.box('accento', 0.12, 0.5, 0.5, x, 0.53, -0.55);
      b.cyl('accento', 0.055, 0.055, 3.0, 8, 3.45, 1.5, 0.75); // palina
      b.box('accento', 0.8, 0.8, 0.07, 3.45, 2.78, 0.75);
      b.box('cornice', 0.55, 0.3, 0.08, 3.45, 2.82, 0.75);
      if (d === 2) { b.box('scuro', 0.16, 0.16, 0.09, 3.32, 2.62, 0.75); b.box('scuro', 0.16, 0.16, 0.09, 3.58, 2.62, 0.75); }
      return b.build();
    },
  },
  // Negozio con vetrina e tenda a righe (insegna generica, senza marchi).
  negozio_tenda: {
    larghezza: 10.9, profondita: 11, altezza: 9.6,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('muro1', 10, 7.6, 8.5, 0, 3.8, 0);
      cornicione(b, 'cornice', 10, 8.5, 7.7, 0.35, 0.4);
      b.tetto2('legno', 9.4, 1.7, 10.9, 0, 7.9, 0, Math.PI / 2);
      // vetrina incassata con montanti
      b.box('legno', 7.6, 3.1, 0.25, -0.7, 1.85, 4.18);
      b.box('vetro', 7.2, 2.8, 0.1, -0.7, 1.85, 4.32);
      b.box('legno', 7.9, 0.28, 0.34, -0.7, 3.52, 4.3);
      b.box('legno', 7.9, 0.42, 0.34, -0.7, 0.21, 4.3);
      if (d > 0) for (let i = 0; i <= 4; i++) b.box('legno', 0.13, 2.8, 0.12, -4.15 + i * 1.72, 1.85, 4.4);
      if (d === 2) for (let i = 0; i < 3; i++) b.box('accento', 0.85, 0.85, 0.5, -3.2 + i * 2.2, 0.85, 4.05); // merce generica in vetrina
      porta(b, q, 3.9, 4.25, 1.25, 2.7, 0, 'legno');
      // insegna generica e tenda a strisce
      b.box('accento', 8.6, 0.85, 0.22, 0, 4.35, 4.36);
      if (d > 0) for (let i = 0; i < 5; i++) b.box('cornice', 0.95, 0.3, 0.06, -3.1 + i * 1.55, 4.35, 4.5);
      const strisce = d === 2 ? 9 : d === 1 ? 7 : 5;
      for (let i = 0; i < strisce; i++)
        b.box(i % 2 ? 'cornice' : 'accento', 8.6 / strisce, 0.09, 1.9, -4.3 + (i + 0.5) * (8.6 / strisce), 3.78, 5.05, 0, 0.42);
      if (d > 0) for (const x of [-4.2, 4.2]) b.cyl('legno', 0.045, 0.045, 1.9, 6, x, 3.35, 5.55, 0, 0.9);
      for (const x of [-3.2, 0, 3.2]) finestra(b, q, x, 6.15, 4.25, 1.15, 1.5, 0, { fioriera: d === 2 ? 'accento' : null });
      if (d > 0) for (const s of [-1, 1]) finestra(b, q, s * 5, 6.15, 0, 1.1, 1.45, s * Math.PI / 2);
      return b.build();
    },
  },
  // Negozio d'angolo con vetrine su due lati e insegna a bandiera.
  negozio_angolo: {
    larghezza: 11, profondita: 11, altezza: 9.6,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('muro2', 9.5, 8.6, 9.5, 0, 4.3, 0);
      b.box('cornice', 10.3, 0.5, 10.3, 0, 4.05, 0); // fascia marcapiano
      cornicione(b, 'cornice', 9.5, 9.5, 8.7, 0.4, 0.45);
      b.box('legno', 8.6, 0.7, 8.6, 0, 9.25, 0); // tetto piano ribassato
      for (const ry of [0, Math.PI / 2]) {
        b.push(0, 0, 0, ry);
        b.box('legno', 7.4, 3.2, 0.25, -0.6, 1.9, 4.68);
        b.box('vetro', 7.0, 2.9, 0.1, -0.6, 1.9, 4.82);
        b.box('legno', 7.7, 0.3, 0.36, -0.6, 3.62, 4.8);
        b.box('legno', 7.7, 0.45, 0.36, -0.6, 0.22, 4.8);
        if (d > 0) for (let i = 0; i <= 4; i++) b.box('legno', 0.13, 2.9, 0.12, -3.95 + i * 1.68, 1.9, 4.9);
        b.box('accento', 7.9, 0.7, 0.2, -0.6, 4.62, 4.86); // insegna generica
        for (const x of [-3.1, -0.6, 1.9]) finestra(b, q, x, 6.7, 4.75, 1.2, 1.7, 0, { persiane: d === 2 ? 'accento' : null });
        b.pop();
      }
      porta(b, q, 3.55, 4.75, 1.3, 2.8, 0, 'accento');
      // insegna a bandiera generica sull'angolo
      b.cyl('legno', 0.05, 0.05, 1.7, 6, 4.85, 4.15, 4.85, 0, Math.PI / 2, Math.PI / 4);
      b.box('accento', 1.15, 1.15, 0.1, 5.45, 3.55, 5.45, Math.PI / 4);
      b.box('cornice', 0.7, 0.7, 0.12, 5.45, 3.55, 5.45, Math.PI / 4);
      if (d === 2) { b.box('accento', 0.8, 0.7, 0.8, -4.6, 0.35, 5.2); b.sfera('accento', 0.55, -4.6, 1.05, 5.2, 1, 0.9, 1, 10); }
      return b.build();
    },
  },
};
