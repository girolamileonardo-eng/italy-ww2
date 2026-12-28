// Santoria — citta' di mare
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

// ---- Materiali condivisi Santoria: intonaci colorati, mare, legno chiaro ----
const texIntonaco = tono => texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = tono; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2200; i++) {
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(80,50,20,0.06)';
    g.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  }
}, 2, 2);
const texRighe = texCanvas(256, 128, (g, w, h) => {
  for (let i = 0; i < 12; i++) {
    g.fillStyle = i % 2 ? '#fdf6ec' : '#e2543e';
    g.fillRect((i * w) / 12, 0, w / 12, h);
  }
}, 1, 1);
const MATS = {
  muro1: mat(0xf6c453, { map: texIntonaco('#f6c453') }), // giallo sole
  muro2: mat(0xef8354, { map: texIntonaco('#ef8354') }), // arancio corallo
  muro3: mat(0x7fc8bc, { map: texIntonaco('#7fc8bc') }), // verde acqua
  muro4: mat(0xf2a7bb, { map: texIntonaco('#f2a7bb') }), // rosa confetto
  muro5: mat(0x8fb8dd, { map: texIntonaco('#8fb8dd') }), // azzurro mare
  cornice: mat(0xfffaf0, { r: 0.72 }),
  vetro: mat(0x9fd4e8, { r: 0.14, m: 0.4 }),
  scuro: mat(0x37424a, { r: 0.8 }),
  tetto: mat(0xb5502f, { r: 0.9 }),
  accento: mat(0x1f7a8c, { r: 0.6 }),
  legno: mat(0xa9743f, { r: 0.85 }),
  pietra: mat(0xb9b0a0, { r: 0.95 }),
  metallo: mat(0x4c565e, { r: 0.4, m: 0.75 }),
  tela: mat(0xffffff, { map: texRighe, r: 0.85, doppio: true }),
  paglia: mat(0xd9b36c, { r: 1 }),
  bianco: mat(0xfdfdf8, { r: 0.65 }),
};

// Palazzo colorato parametrico: balconi, logge ad arco, torretta, scalini, bovindo.
function palazzo(q, op) {
  const b = new B(), d = det(q);
  const { w, dep, piani, muro, variante } = op;
  const hp = 3.1, H = piani * hp + 0.8;
  b.box('cornice', w + 0.5, 0.8, dep + 0.5, 0, 0.4, 0);
  if (variante === 'scalini') {
    for (let p = 0; p < piani; p++) {
      const arr = p * 1.25;
      b.box(muro, w, hp, dep - arr, 0, 0.8 + p * hp + hp / 2, -arr / 2);
      b.box('cornice', w + 0.45, 0.3, dep - arr + 0.45, 0, 0.8 + (p + 1) * hp + 0.12, -arr / 2);
      if (p > 0 && d > 0) balcone(b, q, 0, 0.8 + p * hp + 0.28, dep / 2 - arr + 0.1, w - 2.0, 1.05, 0, 'cornice', 'accento');
    }
  } else {
    b.box(muro, w, piani * hp, dep, 0, 0.8 + (piani * hp) / 2, 0);
  }
  const colonne = op.colonne;
  for (let p = 0; p < piani; p++) {
    const y = 0.8 + p * hp + 1.78;
    const zf = variante === 'scalini' ? dep / 2 - p * 1.25 : dep / 2;
    for (let c = 0; c < colonne; c++) {
      const x = -w / 2 + ((c + 0.5) * w) / colonne;
      if (p === 0 && Math.abs(x) < 1.25) continue;
      if (variante === 'bovindo' && c === Math.floor(colonne / 2) && p > 0) continue;
      const pf = p > 0 && variante !== 'finestre';
      finestra(b, q, x, y, zf, pf ? 1.45 : 1.15, pf ? 2.3 : 1.55, 0,
        { persiane: d === 2 ? 'accento' : null, fioriera: d === 2 && variante === 'finestre' ? 'accento' : null, fiori: 'accento' });
      if (pf && variante === 'balconi')
        balcone(b, q, x, y - 1.22, zf, 2.35, (p + c) % 2 ? 1.35 : 1.05, 0, 'cornice', 'accento');
      if (pf && variante === 'logge') {
        // loggia ad arco: pilastri, arco a tutto sesto, parapetto
        b.box('cornice', 0.24, hp - 0.15, 0.24, x - 1.28, y - 0.22, zf + 1.12);
        b.box('cornice', 0.24, hp - 0.15, 0.24, x + 1.28, y - 0.22, zf + 1.12);
        if (d === 0) b.box('cornice', 2.85, 0.34, 0.3, x, y + 1.72, zf + 1.12);
        else b.toro('cornice', 1.28, 0.17, x, y + 0.72, zf + 1.12, 0, 0, 0, seg(q, 18, 12, 8), Math.PI);
        b.box('cornice', 2.85, 0.26, 1.4, x, y + 2.12, zf + 0.58);
        balcone(b, q, x, y - 1.22, zf, 2.6, 1.18, 0, 'cornice', 'cornice');
      }
    }
    if (d > 0) for (const s of [-1, 1]) for (let i = 0; i < 2; i++)
      finestra(b, q, s * w / 2, y, -dep / 4 + i * dep / 2, 1.05, 1.45, s * Math.PI / 2);
    if (d === 2) for (let c = 0; c < colonne; c++)
      finestra(b, q, -w / 2 + ((c + 0.5) * w) / colonne, y, -dep / 2, 1.1, 1.45, Math.PI);
    if (d > 0 && variante !== 'scalini') b.box('cornice', w + 0.26, 0.22, dep + 0.26, 0, 0.8 + (p + 1) * hp - 0.06, 0);
  }
  porta(b, q, 0, dep / 2, 1.5, 2.6, 0, 'accento');
  if (d > 0) b.box('cornice', 2.7, 0.17, 1.15, 0, 3.05, dep / 2 + 0.52);
  if (variante === 'bovindo') {
    b.box(muro, 2.9, piani * hp - 0.4, 1.25, 0, 0.8 + (piani * hp - 0.4) / 2, dep / 2 + 0.55);
    for (let p = 1; p < piani; p++)
      finestra(b, q, 0, 0.8 + p * hp + 1.78, dep / 2 + 1.18, 1.7, 1.9, 0);
    if (d > 0) for (let p = 1; p < piani; p++) {
      finestra(b, q, -1.45, 0.8 + p * hp + 1.78, dep / 2 + 0.55, 0.85, 1.5, -Math.PI / 2);
      finestra(b, q, 1.45, 0.8 + p * hp + 1.78, dep / 2 + 0.55, 0.85, 1.5, Math.PI / 2);
    }
    b.cono('tetto', 2.35, 1.7, 4, 0, H + 0.55, dep / 2 + 0.55, Math.PI / 4);
  }
  if (variante === 'torretta') {
    const s = seg(q, 18, 12, 9);
    b.cyl(muro, 2.0, 2.2, H + 2.2, s, w / 2 - 0.5, (H + 2.2) / 2, dep / 2 - 0.5);
    b.cyl('cornice', 2.3, 2.3, 0.5, s, w / 2 - 0.5, H + 2.45, dep / 2 - 0.5);
    b.sfera('accento', 2.25, w / 2 - 0.5, H + 2.7, dep / 2 - 0.5, 1, 0.82, 1, s); // cupola
    if (d > 0) for (let p = 0; p < piani; p++)
      finestra(b, q, w / 2 - 0.5, 0.8 + p * hp + 1.78, dep / 2 + 1.52, 0.9, 1.45, 0);
    if (d === 2) { b.cyl('scuro', 0.05, 0.07, 1.7, 6, w / 2 - 0.5, H + 5.15, dep / 2 - 0.5); b.sfera('accento', 0.2, w / 2 - 0.5, H + 6.1, dep / 2 - 0.5, 1, 1, 1, 10); }
  }
  cornicione(b, 'cornice', w, dep, H - 0.05, 0.38, 0.38);
  if (op.tetto === 'falde') {
    b.tetto2('tetto', dep + 1.15, op.altezzaTetto || 2.6, w + 1.15, 0, H, 0, Math.PI / 2);
    if (d > 0) { b.box('cornice', 0.65, 1.6, 0.65, -w / 4, H + (op.altezzaTetto || 2.6) * 0.7, 0); b.box('tetto', 0.9, 0.2, 0.9, -w / 4, H + (op.altezzaTetto || 2.6) * 0.7 + 0.9, 0); }
  } else if (op.tetto === 'mansarda') {
    b.cono('tetto', Math.hypot(w, dep) / 2 + 0.3, 3.1, 4, 0, H + 1.55, 0, Math.PI / 4);
    if (d > 0) for (const x of [-w / 4, w / 4]) {
      b.box(muro, 1.2, 1.4, 0.95, x, H + 0.9, dep / 2 - 0.6);
      finestra(b, q, x, H + 0.95, dep / 2 - 0.1, 0.8, 1.05, 0);
      b.tetto2('tetto', 1.5, 0.68, 1.2, x, H + 1.62, dep / 2 - 0.6, 0);
    }
  } else {
    b.box('cornice', w - 0.7, 0.95, dep - 0.7, 0, H + 0.47, 0); // attico
    if (d === 2) { // pergola in terrazza
      for (const x of [-w / 4, w / 4]) for (const z of [-dep / 4, dep / 4])
        b.box('accento', 0.15, 2.15, 0.15, x, H + 2.0, z);
      for (let i = 0; i < 6; i++) b.box('accento', w / 2 + 0.7, 0.09, 0.24, 0, H + 3.12, -dep / 4 + i * dep / 10);
    }
  }
  return b.build();
}

export const MODELLI = {
  palazzo_giallo_balconi: {
    larghezza: 14.6, profondita: 12.4, altezza: 16.1,
    crea: q => palazzo(q, { w: 13.5, dep: 10.5, piani: 4, muro: 'muro1', variante: 'balconi', colonne: 3, tetto: 'falde', altezzaTetto: 2.7 }),
  },
  palazzo_corallo_logge: {
    larghezza: 15.3, profondita: 12.7, altezza: 13.3,
    crea: q => palazzo(q, { w: 14.5, dep: 11, piani: 3, muro: 'muro2', variante: 'logge', colonne: 3, tetto: 'piano' }),
  },
  palazzo_acqua_torretta: {
    larghezza: 13.8, profondita: 12.4, altezza: 19.5,
    crea: q => palazzo(q, { w: 11.5, dep: 10, piani: 4, muro: 'muro3', variante: 'torretta', colonne: 3, tetto: 'falde', altezzaTetto: 2.5 }),
  },
  palazzo_rosa_scalini: {
    larghezza: 14.3, profondita: 13.5, altezza: 16.4,
    crea: q => palazzo(q, { w: 13.5, dep: 12, piani: 4, muro: 'muro4', variante: 'scalini', colonne: 3, tetto: 'piano' }),
  },
  palazzo_azzurro_bovindo: {
    larghezza: 9.8, profondita: 12.1, altezza: 19.4,
    crea: q => palazzo(q, { w: 9, dep: 9.5, piani: 5, muro: 'muro5', variante: 'bovindo', colonne: 3, tetto: 'mansarda' }),
  },
  // Faro a strisce bianche e rosse con galleria e lanterna.
  faro: {
    larghezza: 8.2, profondita: 8.2, altezza: 24,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 24, 16, 10);
      b.cyl('pietra', 3.6, 4.1, 1.6, s, 0, 0.8, 0); // basamento
      const strisce = 6, hTorre = 16.5;
      for (let i = 0; i < strisce; i++) {
        const y0 = 1.6 + (i * hTorre) / strisce;
        const rb = 2.35 - i * 0.14, rt = 2.35 - (i + 1) * 0.14;
        b.cyl(i % 2 ? 'accento' : 'bianco', rt, rb, hTorre / strisce + 0.03, s, 0, y0 + hTorre / (2 * strisce), 0);
      }
      porta(b, q, 0, 2.28, 1.15, 2.3, 0, 'scuro', 'bianco');
      if (d > 0) for (let i = 0; i < 3; i++) {
        const y = 5.2 + i * 4.6, r = 2.35 - ((y - 1.6) / hTorre) * 0.84;
        b.box('scuro', 0.62, 1.0, 0.3, 0, y, r - 0.05);
        b.box('vetro', 0.44, 0.82, 0.12, 0, y, r + 0.08);
        if (d === 2) b.box('bianco', 0.85, 0.14, 0.34, 0, y + 0.58, r + 0.02);
      }
      b.cyl('metallo', 2.35, 2.05, 0.55, s, 0, 18.38, 0); // galleria
      if (d > 0) {
        const n = d === 2 ? 18 : 12;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          b.box('metallo', 0.06, 0.95, 0.06, Math.sin(a) * 2.22, 19.1, Math.cos(a) * 2.22, a);
        }
        b.toro('metallo', 2.22, 0.05, 0, 19.58, 0, Math.PI / 2, 0, 0, s);
      }
      b.cyl('vetro', 1.25, 1.25, 1.9, s, 0, 19.6, 0); // lanterna
      if (d > 0) for (let i = 0; i < (d === 2 ? 8 : 6); i++) {
        const a = (i / (d === 2 ? 8 : 6)) * Math.PI * 2;
        b.box('metallo', 0.11, 1.9, 0.11, Math.sin(a) * 1.26, 19.6, Math.cos(a) * 1.26, a);
      }
      b.sfera('bianco', 0.62, 0, 19.6, 0, 1, 1.25, 1, seg(q, 16, 12, 9)); // ottica
      b.cono('accento', 1.75, 1.7, s, 0, 21.4, 0);
      b.cyl('metallo', 0.05, 0.08, 1.5, 7, 0, 22.9, 0);
      if (d === 2) b.sfera('accento', 0.2, 0, 23.75, 0, 1, 1, 1, 10);
      if (d === 2) for (const [x, z, r] of [[-3.1, 2.2, 0.75], [3.3, 1.6, 0.6], [2.6, -2.9, 0.85]])
        b.sfera('pietra', r, x, r * 0.62, z, 1.25, 0.65, 1, 10); // scogli
      return b.build();
    },
  },
  // Bar sulla spiaggia: chiosco in legno, tetto di paglia, terrazza, sgabelli.
  bar_spiaggia: {
    larghezza: 10.9, profondita: 10.2, altezza: 5.9,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('legno', 10, 0.32, 8, 0, 0.16, 0); // pedana
      if (d > 0) for (let i = 0; i < 7; i++) b.box('scuro', 10, 0.05, 0.09, 0, 0.34, -3.4 + i * 1.13);
      b.box('legno', 6.4, 2.9, 3.6, 0, 1.77, -1.7); // chiosco
      b.box('scuro', 5.6, 1.55, 0.22, 0, 2.15, 0.12); // apertura banco
      b.box('vetro', 5.2, 1.3, 0.08, 0, 2.2, 0.2);
      b.box('legno', 6.1, 0.16, 0.95, 0, 1.32, 0.55); // bancone
      if (d > 0) for (let i = 0; i < 4; i++) b.box('accento', 0.14, 1.3, 0.1, -2.35 + i * 1.57, 2.2, 0.26);
      if (d === 2) for (let i = 0; i < 5; i++) // bottiglie generiche sul ripiano
        b.cyl('accento', 0.07, 0.09, 0.42, 8, -2.1 + i * 1.05, 2.62, 0.05);
      b.box('accento', 5.4, 0.75, 0.16, 0, 3.62, 0.18); // insegna generica
      if (d > 0) for (let i = 0; i < 5; i++) b.box('legno', 0.66, 0.3, 0.06, -1.95 + i * 0.98, 3.62, 0.29);
      // tetto di paglia a padiglione molto sporgente
      b.cono('paglia', 6.1, 1.9, 4, 0, 4.55, -1.55, Math.PI / 4);
      b.box('paglia', 8.7, 0.22, 6.4, 0, 3.68, -1.55);
      if (d === 2) b.sfera('paglia', 0.42, 0, 5.62, -1.55, 1, 0.75, 1, 10);
      for (const x of [-4.35, 4.35]) b.cyl('legno', 0.11, 0.13, 3.55, seg(q, 12, 10, 7), x, 1.95, 1.25);
      // sgabelli e tavolini con ombrellino
      for (let i = 0; i < 4; i++) {
        const x = -2.4 + i * 1.6;
        b.cyl('accento', 0.34, 0.34, 0.12, seg(q, 14, 10, 8), x, 0.98, 1.45);
        b.cyl('legno', 0.07, 0.09, 0.68, 8, x, 0.62, 1.45);
      }
      for (const x of [-3.9, 3.9]) {
        b.cyl('legno', 0.62, 0.62, 0.09, seg(q, 16, 12, 9), x, 1.02, 2.9);
        b.cyl('legno', 0.06, 0.08, 0.72, 8, x, 0.66, 2.9);
        b.cyl('legno', 0.045, 0.045, 2.3, 7, x, 2.1, 2.9);
        b.cono('tela', 1.45, 0.62, seg(q, 16, 12, 8), x, 3.35, 2.9);
        if (d > 0) for (const dx of [-1.05, 1.05]) {
          b.box('legno', 0.55, 0.09, 0.55, x + dx, 0.62, 2.9);
          b.box('legno', 0.55, 0.62, 0.09, x + dx * 1.18, 0.95, 2.9, 0, 0, dx > 0 ? -0.12 : 0.12);
        }
      }
      return b.build();
    },
  },
  // Ombrellone a righe con sdraio.
  ombrellone: {
    larghezza: 4.1, profondita: 3.6, altezza: 3.1,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 20, 14, 9);
      b.cyl('legno', 0.045, 0.055, 2.55, 9, -0.55, 1.27, 0, 0, 0, 0.1); // palo inclinato
      b.cono('tela', 1.8, 0.72, s, -0.68, 2.62, 0);
      b.sfera('accento', 0.11, -0.68, 3.05, 0, 1, 0.8, 1, 9);
      if (d > 0) { // stecche sotto la tela
        const n = d === 2 ? 8 : 6;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          b.cyl('legno', 0.022, 0.022, 1.72, 5, -0.68 + Math.sin(a) * 0.82, 2.42, Math.cos(a) * 0.82, a, Math.PI / 2 - 0.36);
        }
      }
      if (d === 2) for (let i = 0; i < 8; i++) { // frangia
        const a = (i / 8) * Math.PI * 2 + 0.39;
        b.sfera('tela', 0.17, -0.68 + Math.sin(a) * 1.72, 2.3, Math.cos(a) * 1.72, 1, 0.55, 1, 8);
      }
      // sdraio in legno e tela
      b.push(0.85, 0, 0.25, -0.35);
      b.box('tela', 0.72, 0.06, 1.15, 0, 0.42, 0.28, 0, 0.1);
      b.box('tela', 0.72, 0.06, 0.95, 0, 0.78, -0.62, 0, -0.72);
      for (const x of [-0.36, 0.36]) {
        b.box('legno', 0.07, 0.07, 1.9, x, 0.34, 0, 0, 0.06);
        b.box('legno', 0.07, 0.62, 0.07, x, 0.31, 0.78, 0, 0.25);
        b.box('legno', 0.07, 0.85, 0.07, x, 0.42, -0.82, 0, -0.4);
      }
      if (d > 0) b.box('accento', 0.5, 0.14, 0.34, 0, 1.08, -0.86, 0, -0.72); // cuscino
      b.pop();
      if (d === 2) { b.cyl('accento', 0.3, 0.24, 0.42, 12, 0.15, 0.21, 1.0); b.toro('accento', 0.3, 0.035, 0.15, 0.45, 1.0, 0, 0, 0, 14, Math.PI); } // secchiello
      return b.build();
    },
  },
  // Barca a vela: scafo a segmenti, albero, vela, boma, timone.
  barca: {
    larghezza: 2.7, profondita: 7.5, altezza: 7.3,
    crea(q) {
      const b = new B(), d = det(q);
      // scafo: segmenti che si stringono verso prua (+Z) e poppa
      const sezioni = [[-3.1, 1.55], [-2.0, 2.25], [-0.6, 2.55], [0.9, 2.4], [2.2, 1.85], [3.25, 0.55]];
      for (let i = 0; i < sezioni.length - 1; i++) {
        const [z0, w0] = sezioni[i], [z1, w1] = sezioni[i + 1];
        const w = (w0 + w1) / 2, len = z1 - z0;
        b.box('accento', w, 0.95, len + 0.06, 0, 0.62, (z0 + z1) / 2);
        b.box('cornice', w + 0.1, 0.2, len + 0.06, 0, 1.12, (z0 + z1) / 2); // falchetta
        b.box('bianco', w - 0.34, 0.1, len - 0.05, 0, 1.16, (z0 + z1) / 2); // coperta
      }
      b.box('accento', 0.16, 0.75, 1.15, 0, 0.4, -0.2); // chiglia
      b.box('legno', 0.12, 0.95, 0.55, 0, 0.55, -3.35, 0, 0.18); // timone
      if (d > 0) { // pozzetto e panche
        b.box('scuro', 1.7, 0.14, 2.3, 0, 1.2, -1.55);
        b.box('legno', 1.7, 0.12, 0.42, 0, 1.34, -2.35);
        b.box('legno', 1.7, 0.12, 0.42, 0, 1.34, -0.8);
        b.cyl('legno', 0.05, 0.05, 1.25, 7, 0, 1.45, -2.95, 0, 1.15); // barra
      }
      b.cyl('legno', 0.07, 0.1, 6.1, seg(q, 12, 10, 7), 0, 4.15, 0.75); // albero
      b.cyl('legno', 0.05, 0.05, 3.3, 8, 0, 1.95, -0.75, 0, Math.PI / 2 - 0.05); // boma
      // vela maestra triangolare (estrusa sottile)
      const vela = new THREE.Shape();
      vela.moveTo(0, 0); vela.lineTo(0, 5.15); vela.lineTo(-3.05, 0.18); vela.closePath();
      const gv = new THREE.ExtrudeGeometry(vela, { depth: 0.045, bevelEnabled: false });
      b.push(0.03, 2.0, 0.72, Math.PI / 2); b.add(gv, 'bianco'); b.pop();
      // fiocco
      const fiocco = new THREE.Shape();
      fiocco.moveTo(0, 0); fiocco.lineTo(0, 4.3); fiocco.lineTo(2.35, 0.1); fiocco.closePath();
      const gf = new THREE.ExtrudeGeometry(fiocco, { depth: 0.04, bevelEnabled: false });
      b.push(-0.03, 1.65, 0.8, -Math.PI / 2); b.add(gf, 'tela'); b.pop();
      if (d > 0) { // sartiame
        b.cyl('scuro', 0.018, 0.018, 6.6, 5, 0, 4.35, 1.95, 0, 0.42);
        b.cyl('scuro', 0.018, 0.018, 6.9, 5, 0, 4.3, -1.35, 0, -0.62);
        for (const s of [-1, 1]) b.cyl('scuro', 0.018, 0.018, 6.1, 5, s * 0.62, 4.25, 0.72, 0, 0, s * 0.21);
        b.box('accento', 0.85, 0.5, 0.05, 0.45, 7.05, 0.75); // bandierina generica
      }
      if (d === 2) { // salvagente appeso e parabordi
        b.toro('accento', 0.34, 0.11, 1.02, 1.55, -1.6, 0, Math.PI / 2, 0, 16);
        for (const z of [-1.9, -0.2, 1.4]) b.sfera('bianco', 0.17, 1.32, 0.82, z, 0.75, 1.25, 0.75, 10);
      }
      return b.build();
    },
  },
  // Banchina con bitte, cime, lampione, casse e salvagente.
  banchina: {
    larghezza: 13, profondita: 4.5, altezza: 5.4,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 16, 12, 5);
      b.box('pietra', 13, 0.75, 4.4, 0, 1.55, 0); // piano banchina
      b.box('legno', 13, 0.22, 0.5, 0, 1.98, 2.05); // bordo in legno
      for (let x = -6; x <= 6; x += d === 0 ? 4 : 2.4) // pali di fondazione
        b.cyl('legno', 0.19, 0.22, 2.0, seg(q, 12, 10, 5), x, 0.98, 1.95);
      if (d > 0) for (let x = -6; x <= 6; x += 2.4)
        b.cyl('legno', 0.17, 0.2, 1.9, seg(q, 12, 10, 6), x, 0.95, -1.95);
      // bitte in metallo con cima avvolta
      for (const x of [-5.2, -1.75, 1.75, 5.2]) {
        b.cyl('metallo', 0.17, 0.23, 0.62, s, x, 2.24, 1.72);
        b.cyl('metallo', 0.3, 0.3, 0.2, s, x, 2.6, 1.72);
        if (d > 0) b.toro('scuro', 0.24, 0.06, x, 2.38, 1.72, Math.PI / 2, 0, 0, s);
      }
      if (d === 2) { // cima che unisce due bitte, in catenaria approssimata
        for (let i = 0; i < 7; i++) {
          const t = i / 6, x = -1.75 + t * 3.5, y = 2.52 - Math.sin(t * Math.PI) * 0.42;
          b.cyl('scuro', 0.04, 0.04, 0.62, 6, x, y, 1.72, 0, 0, Math.PI / 2 - Math.cos(t * Math.PI) * 0.5);
        }
      }
      // lampione portuale
      b.cyl('metallo', 0.09, 0.13, 3.1, s, -4.6, 3.45, -1.55);
      b.cyl('metallo', 0.07, 0.07, 1.15, 8, -4.6, 5.02, -1.05, 0, Math.PI / 2 - 0.35);
      b.sfera('vetro', 0.24, -4.6, 4.92, -0.55, 1, 0.85, 1, s);
      b.cono('metallo', 0.38, 0.3, s, -4.6, 5.22, -0.55);
      // casse e barili
      b.box('legno', 1.15, 1.15, 1.15, 4.7, 2.5, -1.25, 0.25);
      b.box('legno', 0.9, 0.9, 0.9, 4.55, 3.5, -1.3, -0.15);
      if (d > 0) {
        b.box('scuro', 1.2, 0.14, 1.2, 4.7, 2.5, -1.25, 0.25);
        for (const x of [3.15, 6.05]) {
          b.cyl('legno', 0.42, 0.42, 1.05, s, x, 2.45, -1.35);
          b.toro('metallo', 0.44, 0.045, x, 2.75, -1.35, Math.PI / 2, 0, 0, s);
          b.toro('metallo', 0.44, 0.045, x, 2.15, -1.35, Math.PI / 2, 0, 0, s);
        }
      }
      // salvagente su paletto
      b.cyl('legno', 0.07, 0.09, 1.7, seg(q, 8, 7, 5), 0.2, 2.78, -1.6);
      b.toro('accento', 0.42, 0.14, 0.2, 3.55, -1.6, 0, 0, 0, s);
      if (d > 0) for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.78;
        b.box('pietra', 0.3, 0.3, 0.3, 0.2 + Math.sin(a) * 0.42, 3.55 + Math.cos(a) * 0.42, -1.6, a);
      }
      if (d === 2) { // rete da pesca arrotolata e gavitello
        b.toro('scuro', 0.55, 0.16, -2.6, 2.12, -1.35, Math.PI / 2, 0, 0, 16);
        b.sfera('accento', 0.3, -3.6, 2.2, -1.2, 1, 0.9, 1, 12);
      }
      return b.build();
    },
  },
};
