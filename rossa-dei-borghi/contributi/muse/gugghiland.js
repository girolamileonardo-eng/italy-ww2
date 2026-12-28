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
  t.anisotropy = 8;
  return t;
}
function mat(colore, op = {}) {
  return new THREE.MeshStandardMaterial({
    color: colore, roughness: op.r ?? 0.85, metalness: op.m ?? 0,
    map: op.map ?? null, transparent: !!op.tr, opacity: op.op ?? 1,
    side: op.doppio ? THREE.DoubleSide : THREE.FrontSide,
    emissive: op.e ?? 0x000000, emissiveIntensity: op.ei ?? 1,
    envMapIntensity: op.env ?? 0.65, flatShading: !!op.flat,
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
    const interno = new THREE.Group();
    for (const [chiave, geos] of this.parts) {
      const mesh = new THREE.Mesh(mergeGeometries(geos, false), MATS[chiave]);
      mesh.castShadow = true; mesh.receiveShadow = true;
      interno.add(mesh);
    }
    // Centratura esatta: centro del bounding box su x=0/z=0 e base a y=0,
    // anche con balconi, portici, insegne e gradini sporgenti sul fronte.
    const bb = new THREE.Box3().setFromObject(interno);
    const centro = bb.getCenter(new THREE.Vector3());
    interno.position.set(-centro.x, -bb.min.y, -centro.z);
    const gruppo = new THREE.Group();
    gruppo.add(interno);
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
    if (d === 2) {
      b.box('cornice', w, 0.06, 0.05, 0, h * 0.12, 0.03);
      b.box('cornice', w + 0.52, 0.16, 0.3, 0, h / 2 + 0.24, 0.06); // architrave
      b.box('cornice', w * 0.16, h * 0.92, 0.02, -w * 0.2, 0, 0.035, 0, 0, 0.5); // riflesso
    }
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
function porta(b, q, x, z, w, h, ry = 0, matPorta = 'accento', matCornice = 'cornice') {
  const d = det(q);
  b.push(x, 0, z, ry);
  b.box(matCornice, w + 0.3, h + 0.18, 0.16, 0, (h + 0.18) / 2, 0);
  b.box('scuro', w + 0.06, h + 0.04, 0.1, 0, h / 2, 0.03);
  b.box(matPorta, w, h, 0.08, 0, h / 2, 0.05);
  if (d === 2) {
    b.box(matPorta, w * 0.68, h * 0.34, 0.04, 0, h * 0.72, 0.1);
    b.box(matPorta, w * 0.68, h * 0.34, 0.04, 0, h * 0.28, 0.1);
  }
  if (d > 0) {
    b.sfera('scuro', 0.055, w / 2 - 0.16, h * 0.48, 0.14, 1, 1, 1, 8);
    b.box(matCornice, w + 0.62, 0.2, 0.34, 0, h + 0.32, 0.06); // architrave porta
  }
  if (d === 2) {
    b.box(matCornice, 0.2, h + 0.2, 0.3, -w / 2 - 0.28, (h + 0.2) / 2, 0.05); // pilastri
    b.box(matCornice, 0.2, h + 0.2, 0.3, w / 2 + 0.28, (h + 0.2) / 2, 0.05);
    b.box('scuro', w * 0.42, 0.09, 0.05, 0, h * 0.3, 0.12); // buca delle lettere
    b.box(matCornice, w + 0.85, 0.12, 0.85, 0, 0.06, 0.48); // secondo gradino
  }
  b.box(matCornice, w + 0.5, 0.14, 0.55, 0, 0.07, 0.3); // gradino
  b.pop();
}

// Balcone: soletta, ringhiera (pali fitti in alta, radi in media, solo
// corrimano in leggera), mensole in alta. (x,y,z) sul filo facciata.
function balcone(b, q, x, y, z, w, prof = 1.1, ry = 0, matSoletta = 'cornice', matRinghiera = 'cornice') {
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
  if (d > 0) b.box('accento', Math.min(w - 0.5, 2.6), 0.2, 0.26, 0, 0.24, prof - 0.2); // fioriera
  if (d === 2) {
    b.box(matSoletta, 0.18, 0.5, 0.7, -w / 2 + 0.35, -0.42, 0.35);
    b.box(matSoletta, 0.18, 0.5, 0.7, w / 2 - 0.35, -0.42, 0.35);
    const nf = Math.max(3, Math.round(w / 0.85));
    for (let i = 0; i < nf; i++) {
      b.box('accento', 0.17, 0.17, 0.17, -w / 2 + 0.45 + (i * (w - 0.9)) / Math.max(1, nf - 1), 0.42, prof - 0.2, i * 0.7);
      if (i < nf - 1) b.sfera('cornice', 0.1, -w / 2 + 0.45 + ((i + 0.5) * (w - 0.9)) / Math.max(1, nf - 1), 0.4, prof - 0.2, 1, 0.8, 1, 7);
    }
  }
  b.pop();
}

// Gronda/cornicione perimetrale a quota y su rettangolo w x d.
function cornicione(b, k, w, d, y, sporg = 0.28, alt = 0.26) {
  b.box(k, w + 2 * sporg, alt, sporg, 0, y, d / 2 + sporg / 2 - 0.02);
  b.box(k, w + 2 * sporg, alt, sporg, 0, y, -d / 2 - sporg / 2 + 0.02);
  b.box(k, sporg, alt, d, -w / 2 - sporg / 2 + 0.02, y, 0);
  b.box(k, sporg, alt, d, w / 2 + sporg / 2 - 0.02, y, 0);
  const s2 = sporg * 0.55; // fascia secondaria arretrata
  b.box(k, w + 2 * s2, alt * 0.55, s2, 0, y - alt * 0.78, d / 2 + s2 / 2 - 0.02);
  b.box(k, w + 2 * s2, alt * 0.55, s2, 0, y - alt * 0.78, -d / 2 - s2 / 2 + 0.02);
  b.box(k, s2, alt * 0.55, d, -w / 2 - s2 / 2 + 0.02, y - alt * 0.78, 0);
  b.box(k, s2, alt * 0.55, d, w / 2 + s2 / 2 - 0.02, y - alt * 0.78, 0);
}

// Lampione con base, palo, lanterna e cappello. Base a y=0.
function lampione(b, q, x, z, kPalo = 'scuro', kLuce = 'cornice', h = 3.4) {
  const d = det(q), s = seg(q, 11, 8, 6);
  b.cyl(kPalo, 0.16, 0.22, 0.5, s, x, 0.25, z);
  b.cyl(kPalo, 0.055, 0.075, h - 0.4, s, x, 0.4 + (h - 0.4) / 2, z);
  b.sfera(kLuce, 0.21, x, h + 0.05, z, 1, 1.15, 1, s);
  b.cono(kPalo, 0.34, 0.3, s, x, h + 0.38, z);
  if (d === 2) b.sfera(kPalo, 0.07, x, h + 0.58, z, 1, 1, 1, 8);
}
// Insegna generica senza marchi: pannello e barre che suggeriscono scritte.
function insegna(b, q, x, y, z, w, k = 'accento', kBarre = 'cornice', ry = 0) {
  const d = det(q);
  b.push(x, y, z, ry);
  b.box(k, w, 0.8, 0.16, 0, 0, 0);
  b.box(kBarre, w + 0.18, 0.12, 0.2, 0, 0.46, 0);
  if (d > 0) {
    const n = Math.max(3, Math.round(w / 1.35));
    for (let i = 0; i < n; i++)
      b.box(kBarre, 0.72, 0.3, 0.06, -w / 2 + ((i + 0.5) * w) / n, 0, 0.11);
  }
  if (d === 2) for (let i = 0; i < Math.max(4, Math.round(w / 0.9)); i++)
    b.sfera(kBarre, 0.055, -w / 2 + 0.4 + i * ((w - 0.8) / Math.max(3, Math.round(w / 0.9) - 1)), -0.52, 0.05, 1, 1, 1, 7);
  b.pop();
}
// Siepe in fioriera rettangolare (ry ruota l'asse lungo, fiorellini in alta).
function siepe(b, q, x, z, w, kFoglie = 'accento', kVaso = 'cornice', ry = 0) {
  const d = det(q);
  b.push(x, 0, z, ry);
  b.box(kVaso, w, 0.5, 0.85, 0, 0.25, 0);
  b.box(kFoglie, w - 0.15, 0.16, 0.7, 0, 0.56, 0);
  const n = d === 2 ? Math.max(3, Math.round(w / 1.05)) : d === 1 ? Math.max(2, Math.round(w / 1.7)) : 2;
  for (let i = 0; i < n; i++) {
    const fx = -w / 2 + ((i + 0.5) * w) / n;
    b.sfera(kFoglie, 0.46, fx, 0.82, 0, 1.2, 0.78, 0.95, seg(q, 9, 8, 6));
    if (d === 2) b.sfera(kVaso, 0.09, fx + 0.18, 1.08, 0.22, 1, 0.8, 1, 6);
  }
  b.pop();
}
// Alberello con tronco e chioma a tre sfere.
function albero(b, q, x, z, scala = 1, kFoglie = 'accento', kTronco = 'scuro') {
  const d = det(q), s = seg(q, 12, 9, 7);
  b.cyl(kTronco, 0.09 * scala, 0.14 * scala, 1.7 * scala, 8, x, 0.85 * scala, z);
  b.sfera(kFoglie, 0.95 * scala, x, 2.35 * scala, z, 1, 1.08, 1, s);
  if (d > 0) {
    b.sfera(kFoglie, 0.62 * scala, x + 0.62 * scala, 1.95 * scala, z + 0.18 * scala, 1, 1, 1, s);
    b.sfera(kFoglie, 0.55 * scala, x - 0.58 * scala, 2.05 * scala, z - 0.15 * scala, 1, 1, 1, s);
  }
}
// Comignolo con cappello a quota base y.
function comignolo(b, q, x, y, z, k = 'cornice', kCappello = 'scuro') {
  b.box(k, 0.7, 1.7, 0.7, x, y + 0.85, z);
  b.box(kCappello, 0.98, 0.24, 0.98, x, y + 1.82, z);
  if (det(q) === 2) b.box(k, 0.5, 0.35, 0.5, x, y + 2.1, z);
}
// Antenna TV generica a quota base y.
function antenna(b, q, x, y, z, k = 'scuro') {
  if (det(q) === 0) return;
  b.cyl(k, 0.035, 0.05, 2.6, 6, x, y + 1.3, z);
  b.box(k, 1.25, 0.06, 0.06, x, y + 2.35, z);
  b.box(k, 0.95, 0.06, 0.06, x, y + 1.95, z, Math.PI / 2);
  if (det(q) === 2) b.box(k, 0.7, 0.06, 0.06, x, y + 1.6, z);
}
// Bandiera generica su asta, base a y.
function bandiera(b, q, x, y, z, k = 'accento', kAsta = 'scuro', h = 3.6) {
  b.cyl(kAsta, 0.045, 0.06, h, 6, x, y + h / 2, z);
  b.box(k, 1.55, 0.92, 0.05, x + 0.82, y + h - 0.62, z);
  if (det(q) > 0) b.box('cornice', 1.55, 0.3, 0.06, x + 0.82, y + h - 0.62, z);
  if (det(q) === 2) b.sfera(k, 0.1, x, y + h + 0.1, z, 1, 1, 1, 7);
}
// Cuore decorativo generico estruso, centro in (x,y,z), facciata +Z (ry opzionale).
function cuore(b, q, x, y, z, scala = 1, k = 'accento', ry = 0) {
  const f = new THREE.Shape();
  f.moveTo(0, -0.55);
  f.bezierCurveTo(-1.05, 0.12, -0.62, 0.95, 0, 0.42);
  f.bezierCurveTo(0.62, 0.95, 1.05, 0.12, 0, -0.55);
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.16, bevelEnabled: false, curveSegments: seg(q, 12, 8, 5) });
  g.scale(scala, scala, 1);
  b.push(x, y, z, ry); b.add(g, k); b.pop();
}
// Ghirlanda rosa da porta: anello, fiorellini bianchi e fiocchetto in basso.
function ghirlanda(b, q, x, y, z, r = 0.36) {
  b.toro('accento', r, r * 0.3, x, y, z, 0, 0, 0, seg(q, 16, 12, 8));
  const n = det(q) === 2 ? 8 : 5;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.4;
    b.sfera('cornice', r * 0.2, x + Math.cos(a) * r, y + Math.sin(a) * r, z + r * 0.24, 1, 1, 0.7, 6);
  }
  b.sfera('accento', r * 0.24, x, y - r * 1.18, z + r * 0.2, 1.5, 0.75, 0.6, 8);
}
// Stendardo verticale appeso a un'asta: drappo rosa, cuore bianco, punta.
// (x,y,z) centro dell'asta, facciata +Z; il drappo scende sotto y.
function stendardo(b, q, x, y, z, scala = 1, ry = 0) {
  const d = det(q);
  b.push(x, y, z, ry);
  if (d === 0) b.box('scuro', 1.7 * scala, 0.09 * scala, 0.09 * scala, 0, 0, 0);
  else b.cyl('scuro', 0.045 * scala, 0.045 * scala, 1.7 * scala, 7, 0, 0, 0, 0, 0, Math.PI / 2);
  b.box('accento', 1.25 * scala, 1.9 * scala, 0.07, 0, -1.05 * scala, 0.03);
  b.cono('accento', 0.62 * scala, 0.75 * scala, 4, 0, -2.35 * scala, 0.03, Math.PI / 4, Math.PI);
  if (d === 0) b.box('cornice', 0.55 * scala, 0.55 * scala, 0.09, 0, -0.95 * scala, 0.05, Math.PI / 4);
  else {
    cuore(b, q, 0, -0.95 * scala, 0.07, 0.42 * scala, 'cornice');
    b.box('cornice', 1.25 * scala, 0.2 * scala, 0.09, 0, -0.22 * scala, 0.04);
  }
  if (d === 2) for (const s of [-1, 1]) {
    b.sfera('cornice', 0.09 * scala, s * 0.88 * scala, 0, 0, 1, 1, 1, 8);
    b.box('cornice', 0.09 * scala, 0.5 * scala, 0.05, s * 0.5 * scala, -2.15 * scala, 0.03);
  }
  b.pop();
}
// Lanterna da parete: mensola, gabbia scura, luce rosa chiara, cappello.
function lanterna(b, q, x, y, z, ry = 0, scala = 1) {
  const d = det(q);
  b.push(x, y, z, ry);
  b.box('scuro', 0.09 * scala, 0.09 * scala, 0.55 * scala, 0, 0.42 * scala, 0.24 * scala);
  b.cyl('scuro', 0.03 * scala, 0.03 * scala, 0.3 * scala, 6, 0, 0.28 * scala, 0.48 * scala);
  b.cono('tetto', 0.3 * scala, 0.26 * scala, seg(q, 9, 8, 6), 0, 0.16 * scala, 0.48 * scala);
  b.sfera('cornice', 0.17 * scala, 0, -0.12 * scala, 0.48 * scala, 1, 1.2, 1, seg(q, 10, 8, 6));
  if (d > 0) {
    b.cyl('scuro', 0.2 * scala, 0.16 * scala, 0.09 * scala, seg(q, 10, 8, 6), 0, -0.36 * scala, 0.48 * scala);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      b.box('scuro', 0.035 * scala, 0.48 * scala, 0.035 * scala, Math.cos(a) * 0.18 * scala, -0.1 * scala, 0.48 * scala + Math.sin(a) * 0.18 * scala);
    }
  }
  b.pop();
}
// Scudo generico rosa con cuore bianco, centro in (x,y,z), facciata +Z.
function scudo(b, q, x, y, z, scala = 1) {
  const f = new THREE.Shape();
  f.moveTo(-0.62, 0.72); f.lineTo(0.62, 0.72); f.lineTo(0.62, -0.05);
  f.bezierCurveTo(0.62, -0.55, 0.3, -0.82, 0, -0.95);
  f.bezierCurveTo(-0.3, -0.82, -0.62, -0.55, -0.62, -0.05);
  f.closePath();
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.14, bevelEnabled: false, curveSegments: seg(q, 10, 7, 4) });
  g.scale(scala, scala, 1);
  b.push(x, y, z); b.add(g, 'accento'); b.pop();
  if (det(q) > 0) {
    const g2 = new THREE.ExtrudeGeometry(f, { depth: 0.1, bevelEnabled: false, curveSegments: seg(q, 10, 7, 4) });
    g2.scale(scala * 0.74, scala * 0.74, 1);
    b.push(x, y + 0.06 * scala, z + 0.1); b.add(g2, 'cornice'); b.pop();
  } else b.box('cornice', 0.5 * scala, 0.5 * scala, 0.08, x, y + 0.05 * scala, z + 0.14, Math.PI / 4);
  if (det(q) > 0) cuore(b, q, x, y + 0.08 * scala, z + 0.2, 0.34 * scala, 'accento');
  if (det(q) === 2) for (const s of [-1, 1])
    b.sfera('cornice', 0.09 * scala, x + s * 0.72 * scala, y + 0.78 * scala, z + 0.08, 1, 1, 0.7, 8);
}
// Sentiero di lastre rosa chiare dal fronte (z0) in avanti, bordi in alta.
function sentiero(b, q, z0, lunghezza, w = 1.9) {
  const d = det(q), n = d === 2 ? 5 : d === 1 ? 4 : 3;
  for (let i = 0; i < n; i++) {
    const z = z0 + ((i + 0.5) * lunghezza) / n;
    b.box('cornice', w, 0.13, (lunghezza / n) * 0.78, (i % 2 ? 0.09 : -0.09), 0.065, z);
    if (d === 2) b.box('accento', w * 0.55, 0.05, 0.16, 0, 0.15, z);
  }
  if (d > 0) for (const s of [-1, 1])
    b.box('accento', 0.16, 0.2, lunghezza, s * (w / 2 + 0.22), 0.1, z0 + lunghezza / 2);
}

// ---- Materiali condivisi Gugghiland: tutto rosa, medievale e moderno ----
const texRosa = tono => texCanvas(512, 512, (g, w, h) => {
  g.fillStyle = tono; g.fillRect(0, 0, w, h);
  // damasco tenue a cuoricini sfalsati, come carta da parati rosa
  const cuoreTex = (cx, cy, s, stile) => {
    g.fillStyle = stile; g.beginPath();
    g.moveTo(cx, cy + s * 0.55);
    g.bezierCurveTo(cx - s * 1.05, cy - s * 0.12, cx - s * 0.62, cy - s * 0.95, cx, cy - s * 0.42);
    g.bezierCurveTo(cx + s * 0.62, cy - s * 0.95, cx + s * 1.05, cy - s * 0.12, cx, cy + s * 0.55);
    g.fill();
  };
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
    const cx = c * (w / 6) + (r % 2 ? w / 12 : w / 24), cy = r * (h / 6) + h / 12;
    cuoreTex(cx, cy, 21, 'rgba(255,255,255,0.16)');
    cuoreTex(cx + w / 12, cy + h / 12, 13, 'rgba(170,60,115,0.13)');
  }
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(160,60,110,0.06)';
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
      g.fillStyle = 'rgba(255,240,248,0.35)'; // luce sul bordo superiore del blocco
      g.fillRect(x + 3, r * rh + 3, bw - 6, 4);
      g.fillStyle = 'rgba(120,45,85,0.30)'; // ombra sotto il blocco, malta rosa scura
      g.fillRect(x + 3, r * rh + rh - 8, bw - 6, 5);
      for (let i = 0; i < 7; i++) {
        g.fillStyle = i % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(140,55,100,0.10)';
        g.fillRect(x + 6 + ((i * 37 + r * 13) % Math.max(8, bw - 14)), r * rh + 7 + ((i * 19) % (rh - 14)), 4, 3);
      }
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
  g.globalAlpha = 0.35; g.fillStyle = '#ffffff'; // riflesso diagonale sul vetro rosa
  g.beginPath(); g.moveTo(w * 0.08, h); g.lineTo(w * 0.52, 0); g.lineTo(w * 0.78, 0); g.lineTo(w * 0.34, h); g.fill();
  g.globalAlpha = 0.2;
  g.beginPath(); g.moveTo(w * 0.62, h); g.lineTo(w * 0.94, 0); g.lineTo(w, 0); g.lineTo(w * 0.8, h); g.fill();
  g.globalAlpha = 1; g.strokeStyle = 'rgba(120,30,80,0.85)'; g.lineWidth = 3;
  for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(i * cw, 0); g.lineTo(i * cw, h); g.stroke(); }
  for (let j = 0; j <= 8; j++) { g.beginPath(); g.moveTo(0, j * ch); g.lineTo(w, j * ch); g.stroke(); }
}, 3, 6);
// Tegole rosa: file sfalsate con ombra, tinta chiara da moltiplicare col tetto.
const texTetto = texCanvas(512, 512, (g, w, h) => {
  g.fillStyle = '#e8d3dd'; g.fillRect(0, 0, w, h);
  const rh = 46, tw = 52;
  for (let r = 0; r < h / rh + 1; r++) {
    const off = r % 2 ? -tw / 2 : 0;
    for (let x = off; x < w; x += tw) {
      const v = 218 + ((r * 23 + x * 3) % 30);
      g.fillStyle = `rgb(${v},${v - 34},${v - 14})`;
      g.beginPath();
      g.moveTo(x + 2, r * rh); g.lineTo(x + tw - 2, r * rh);
      g.lineTo(x + tw - 2, r * rh + rh - 12);
      g.quadraticCurveTo(x + tw / 2, r * rh + rh + 8, x + 2, r * rh + rh - 12);
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(110,35,75,0.45)';
      g.fillRect(x + 2, r * rh + rh - 9, tw - 4, 5);
      g.fillStyle = 'rgba(255,255,255,0.28)';
      g.fillRect(x + 6, r * rh + 3, 7, rh - 18);
    }
  }
}, 4, 3);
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
  tetto: mat(0xc23a7d, { r: 0.85, map: texTetto }),
  accento: mat(0xe7549c, { r: 0.55, e: 0x8a1f56, ei: 0.35 }),
  fiore: mat(0xffb7d5, { r: 0.65, e: 0xa03a6e, ei: 0.22 }),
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
  b.box('accento', w + 0.52, 0.2, dep + 0.52, 0, 0.8, 0); // fascia rosa sullo zoccolo
  for (let p = 1; p < piani; p++) // marcapiano tra un piano e l'altro
    b.box('cornice', w + 0.22, 0.2, dep + 0.22, 0, 0.7 + p * hp, 0);
  if (d === 2) { // angolari a bugnato alternato
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      if (variante === 'torretta' && sx > 0 && sz > 0) continue;
      for (let y = 1.25, i = 0; y < H - 0.55; y += 1.05, i++)
        b.box('cornice', i % 2 ? 0.62 : 0.48, 0.62, i % 2 ? 0.48 : 0.62, sx * (w / 2 - 0.04), y, sz * (dep / 2 - 0.04));
    }
  } else if (d === 1) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    if (variante === 'torretta' && sx > 0 && sz > 0) continue;
    b.box('cornice', 0.42, H - 1.0, 0.42, sx * (w / 2 - 0.05), 0.7 + (H - 1.0) / 2, sz * (dep / 2 - 0.05));
  }
  for (let p = 0; p < piani; p++) {
    const y = 0.7 + p * hp + 1.72;
    const colonne = op.colonne;
    for (let c = 0; c < colonne; c++) {
      const x = -w / 2 + ((c + 0.5) * w) / colonne;
      if (p === 0 && Math.abs(x) < 1.2) continue; // porta centrale
      if (variante === 'bovindo' && p > 0 && c === Math.floor(colonne / 2)) continue;
      finestra(b, q, x, y, dep / 2, 1.1, 1.5, 0,
        { persiane: d === 2 ? 'accento' : null, fioriera: d === 2 && p > 0 ? 'accento' : null, fiori: 'accento' });
      if (variante === 'balconi' && p > 0) {
        balcone(b, q, x, y - 0.85, dep / 2, 2.1, 1.05, 0, 'cornice', 'cornice');
        if (d === 2) b.box('accento', 2.35, 0.09, 1.0, x, y + 1.12, dep / 2 + 0.42, 0, -0.48); // tendina rosa
      }
    }
    if (d > 0) for (const s of [-1, 1]) for (let i = 0; i < 2; i++)
      finestra(b, q, s * w / 2, y, -dep / 4 + i * dep / 2, 1.0, 1.4, s * Math.PI / 2);
    if (d === 2) for (let c = 0; c < colonne; c++)
      finestra(b, q, -w / 2 + ((c + 0.5) * w) / colonne, y, -dep / 2, 1.05, 1.4, Math.PI);
  }
  const zPorta = variante === 'bovindo' ? dep / 2 + 1.05 : dep / 2;
  porta(b, q, 0, zPorta, 1.35, 2.45, 0, 'accento');
  if (d === 2) ghirlanda(b, q, 0, 1.82, zPorta + 0.2, 0.37);
  // cuori decorativi in facciata, posizione per variante
  if (variante === 'bovindo') {
    cuore(b, q, 0, 3.98, dep / 2 + 1.02, 0.5);
    if (d > 0) for (const s of [-1, 1]) cuore(b, q, s * 2.2, 2.65, dep / 2 - 0.02, 0.3);
  } else if (variante === 'portico') {
    cuore(b, q, 0, 5.18, dep / 2 - 0.02, 0.55);
    cuore(b, q, 0, 3.42, dep / 2 + 2.16, 0.38);
  } else {
    cuore(b, q, 0, variante === 'balconi' ? 3.55 : 3.95, dep / 2 - 0.02, 0.52);
    if (d > 0) for (const s of [-1, 1]) cuore(b, q, s * 1.78, 2.72, dep / 2 - 0.02, 0.3);
  }
  // sentiero di lastre, siepi rosa e lampioni rosa davanti all'ingresso
  const zSent = zPorta + (variante === 'portico' ? 2.35 : 0.85);
  sentiero(b, q, zSent, 2.9);
  if (d > 0) { // alberello rosa in giardino, a lato del sentiero
    b.box('accento', 1.25, 0.55, 1.25, -(w / 2 - 0.6), 0.28, zSent + 1.15);
    b.push(-(w / 2 - 0.6), 0.4, zSent + 1.15); albero(b, q, 0, 0, 0.9, 'accento', 'scuro'); b.pop();
  }
  for (const s of [-1, 1]) {
    if (d === 0) {
      b.box('cornice', 0.85, 0.5, 2.7, s * 2.05, 0.25, zSent + 1.45);
      b.box('accento', 0.8, 0.72, 2.65, s * 2.05, 0.82, zSent + 1.45);
    } else {
      siepe(b, q, s * 2.05, zSent + 1.45, 2.7, 'accento', 'cornice', Math.PI / 2);
      lampione(b, q, s * 3.15, zSent + 2.8, 'accento', 'cornice', 3.15);
    }
    if (d > 0 && variante !== 'portico') { // vasi fioriti ai lati della porta
      b.box('accento', 0.72, 0.62, 0.72, s * 2.25, 0.31, dep / 2 + 0.62);
      b.sfera('accento', 0.45, s * 2.25, 0.92, dep / 2 + 0.62, 1, 0.82, 1, seg(q, 11, 9, 7));
      if (d === 2) for (const [dx, dz] of [[-0.22, 0.15], [0.24, 0.1], [0, -0.24]])
        b.sfera('cornice', 0.11, s * 2.25 + dx, 1.18, dep / 2 + 0.62 + dz, 1, 0.8, 1, 7);
    }
  }
  if (variante === 'bovindo') { // bovindo centrale a due piani con tettino
    b.box('cornice', 2.95, 0.7, 1.45, 0, 0.35, dep / 2 + 0.5);
    b.box(muro, 2.6, 5.6, 1.1, 0, 3.5, dep / 2 + 0.5);
    b.box('cornice', 2.9, 0.3, 1.42, 0, 6.42, dep / 2 + 0.5);
    b.box('accento', 2.78, 0.18, 1.28, 0, 3.62, dep / 2 + 0.5);
    finestra(b, q, 0, 5.45, dep / 2 + 1.05, 1.5, 1.7, 0,
      { fioriera: d === 2 ? 'accento' : null, fiori: 'cornice' });
    if (d > 0) { finestra(b, q, -1.3, 4.0, dep / 2 + 0.5, 0.8, 1.4, -Math.PI / 2); finestra(b, q, 1.3, 4.0, dep / 2 + 0.5, 0.8, 1.4, Math.PI / 2); }
    if (d === 2) for (const s of [-1, 1]) lanterna(b, q, s * 1.55, 3.1, dep / 2 + 0.95);
    b.cono('tetto', 2.15, 1.5, 4, 0, 7.05, dep / 2 + 0.5, Math.PI / 4);
    b.sfera('accento', 0.17, 0, 7.92, dep / 2 + 0.5, 1, 1, 1, seg(q, 10, 8, 6));
  }
  if (variante === 'torretta') { // torretta d'angolo con cono
    const s = seg(q, 18, 12, 9);
    b.cyl(muro, 1.85, 2.0, H + 1.6, s, w / 2 - 0.4, (H + 1.6) / 2, dep / 2 - 0.4);
    b.cyl('cornice', 2.18, 2.28, 0.75, s, w / 2 - 0.4, 0.38, dep / 2 - 0.4);
    if (d > 0) b.cyl('accento', 1.97, 1.97, 0.32, s, w / 2 - 0.4, H + 0.75, dep / 2 - 0.4);
    b.cyl('cornice', 2.1, 2.1, 0.45, s, w / 2 - 0.4, H + 1.8, dep / 2 - 0.4);
    b.cono('tetto', 2.45, 3.1, s, w / 2 - 0.4, H + 3.55, dep / 2 - 0.4);
    if (d > 0) for (let p = 0; p < piani; p++)
      finestra(b, q, w / 2 - 0.4, 0.7 + p * hp + 1.72, dep / 2 + 1.42, 0.85, 1.35, 0,
        { fioriera: d === 2 && p > 0 ? 'accento' : null, fiori: 'cornice' });
    if (d === 2) for (const a of [-0.85, 0.85]) // finestrelle laterali della torretta
      finestra(b, q, w / 2 - 0.4 + Math.sin(a) * 1.86, 5.6, dep / 2 - 0.4 + Math.cos(a) * 1.86, 0.7, 1.15, a);
    bandiera(b, q, w / 2 - 0.4, H + 4.95, dep / 2 - 0.4, 'accento', 'scuro', 1.95);
  }
  if (variante === 'portico') { // portico d'ingresso con colonnine, lanterne e tettoia
    for (const x of [-1.9, 1.9]) {
      b.cyl('cornice', 0.13, 0.15, 2.9, seg(q, 12, 10, 7), x, 1.45, dep / 2 + 1.7);
      b.box('accento', 0.42, 0.22, 0.42, x, 2.72, dep / 2 + 1.7); // capitello rosa
      b.box('cornice', 0.44, 0.3, 0.44, x, 0.32, dep / 2 + 1.7); // base
      if (d > 0) lanterna(b, q, x, 2.62, dep / 2 + 1.62);
    }
    b.box('cornice', 4.5, 0.3, 0.38, 0, 2.86, dep / 2 + 1.7); // trave
    b.tetto2('tetto', 4.9, 1.15, 2.5, 0, 2.95, dep / 2 + 0.95, 0);
    b.box('cornice', 4.6, 0.24, 2.3, 0, 0.12, dep / 2 + 0.95);
    if (d > 0) for (const x of [-2.6, 2.6]) {
      b.box('accento', 0.65, 0.55, 0.65, x, 0.28, dep / 2 + 0.7);
      b.sfera('accento', 0.42, x, 0.85, dep / 2 + 0.7, 1, 0.85, 1, seg(q, 11, 9, 7));
      if (d === 2) b.sfera('cornice', 0.13, x + 0.2, 1.12, dep / 2 + 0.85, 1, 0.8, 1, 7);
    }
  }
  cornicione(b, 'cornice', w, dep, H - 0.05, 0.32, 0.3);
  if (op.tetto === 'mansarda') {
    b.cono('tetto', Math.hypot(w, dep) / 2 + 0.35, 3.0, 4, 0, H + 1.5, 0, Math.PI / 4);
    if (d > 0) for (const x of [-w / 4, w / 4]) { // abbaini
      b.box(muro, 1.15, 1.35, 0.9, x, H + 0.85, dep / 2 - 0.55);
      finestra(b, q, x, H + 0.9, dep / 2 - 0.08, 0.75, 1.0, 0);
      b.tetto2('tetto', 1.45, 0.65, 1.15, x, H + 1.55, dep / 2 - 0.55, 0);
    }
    if (d > 0) comignolo(b, q, -w / 3.2, H + 0.75, -dep / 5, 'cornice', 'tetto');
    if (d > 0) bandiera(b, q, 0, H + 2.85, 0, 'accento', 'scuro', 1.55);
  } else {
    b.tetto2('tetto', op.colmoLungoZ ? w + 1.0 : dep + 1.0, op.altezzaTetto || 2.7, op.colmoLungoZ ? dep + 1.0 : w + 1.0, 0, H, 0, op.colmoLungoZ ? 0 : Math.PI / 2);
    if (d > 0) comignolo(b, q, w / 4, H + (op.altezzaTetto || 2.7) * 0.42, 0, 'cornice', 'tetto');
    if (d === 2) {
      comignolo(b, q, -w / 3.4, H + (op.altezzaTetto || 2.7) * 0.3, -dep / 6, 'cornice', 'tetto');
      const altT = op.altezzaTetto || 2.7; // finiali rosa alle estremita' del colmo
      if (op.colmoLungoZ) for (const s of [-1, 1]) b.sfera('accento', 0.19, 0, H + altT + 0.12, s * (dep / 2 + 0.35), 1, 1, 1, 9);
      else for (const s of [-1, 1]) b.sfera('accento', 0.19, s * (w / 2 + 0.35), H + altT + 0.12, 0, 1, 1, 1, 9);
    }
  }
  return b.build();
}

export const MODELLI = {
  casa_rosa_bovindo: {
    larghezza: 11.1, profondita: 14.0, altezza: 13.2,
    crea: q => casaRosa(q, { w: 10, dep: 8.5, piani: 3, muro: 'muro1', variante: 'bovindo', colonne: 3, tetto: 'falde', altezzaTetto: 2.9 }),
  },
  casa_rosa_torretta: {
    larghezza: 12.0, profondita: 13.0, altezza: 16.8,
    crea: q => casaRosa(q, { w: 9.5, dep: 8.5, piani: 3, muro: 'muro2', variante: 'torretta', colonne: 3, tetto: 'falde', altezzaTetto: 2.6, colmoLungoZ: true }),
  },
  casa_rosa_balconi: {
    larghezza: 12.2, profondita: 13.9, altezza: 14.3,
    crea: q => casaRosa(q, { w: 11.5, dep: 9, piani: 3, muro: 'muro3', variante: 'balconi', colonne: 3, tetto: 'mansarda' }),
  },
  casa_rosa_portico: {
    larghezza: 12.1, profondita: 14.0, altezza: 10.3,
    crea: q => casaRosa(q, { w: 11, dep: 8, piani: 2, muro: 'muro4', variante: 'portico', colonne: 4, tetto: 'falde', altezzaTetto: 3.1 }),
  },
  // Castello rosa: mastio con torri, mura merlate, bandiere rosa.
  castello_rosa: {
    larghezza: 28.1, profondita: 21.6, altezza: 25.9,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 16, 12, 8);
      b.box('pietra', 25, 1.1, 19, 0, 0.55, 0);
      b.box('pietra', 9, 6.5, 1.5, -8, 4.35, 8.1);
      b.box('pietra', 9, 6.5, 1.5, 8, 4.35, 8.1);
      b.box('pietra', 7, 2.4, 1.5, 0, 6.4, 8.1);
      b.box('pietra', 25, 6.5, 1.5, 0, 4.35, -8.1);
      b.box('pietra', 1.5, 6.5, 14.7, -11.7, 4.35, 0);
      b.box('pietra', 1.5, 6.5, 14.7, 11.7, 4.35, 0);
      { // merli su tutte le mura; in leggera semplificati e piu' radi
        const passo = d === 2 ? 1.9 : d === 1 ? 2.9 : 7.0;
        for (let x = -11.5; x <= 11.5; x += passo) {
          if (Math.abs(x) > 3.4) b.box('cornice', 0.9, 0.95, 0.45, x, 8.05, 8.6);
          b.box('cornice', 0.9, 0.95, 0.45, x, 8.05, -8.6);
        }
        for (let z = -6.5; z <= 6.5; z += passo) {
          b.box('cornice', 0.45, 0.95, 0.9, -12.2, 8.05, z);
          b.box('cornice', 0.45, 0.95, 0.9, 12.2, 8.05, z);
        }
      }
      if (d > 0) { // camminamento e contrafforti delle mura frontali
        b.box('cornice', 25.3, 0.35, 1.9, 0, 7.75, 8.1);
        b.box('cornice', 25.3, 0.35, 1.9, 0, 7.75, -8.1);
        for (const x of [-10, -5.2, 5.2, 10]) {
          b.box('pietra', 0.95, 6.6, 0.95, x, 3.6, 8.95);
          b.cono('tetto', 0.78, 1.0, 4, x, 7.35, 8.95, Math.PI / 4);
        }
        if (d === 2) for (const x of [-8, 8]) finestra(b, q, x, 5.6, 8.85, 0.85, 1.3, 0);
      }
      // stendardi rosa sulle mura frontali e lanterne ai lati della porta
      for (const x of [-7.4, 7.4]) stendardo(b, q, x, 7.55, 9.0, d === 2 ? 1.18 : 1.05);
      if (d > 0) for (const s of [-1, 1]) lanterna(b, q, s * 3.05, 4.9, 8.85, 0, 1.25);
      b.box('scuro', 4.2, 5.2, 0.5, 0, 3.2, 7.95);
      b.toro('cornice', 2.1, 0.32, 0, 5.2, 8.9, 0, 0, 0, seg(q, 16, 12, 6), Math.PI);
      b.box('accento', 1.85, 4.3, 0.22, -0.97, 2.9, 8.25);
      b.box('accento', 1.85, 4.3, 0.22, 0.97, 2.9, 8.25);
      if (d > 0) for (const x of [-0.97, 0.97]) b.sfera('cornice', 0.11, x * 0.35, 2.9, 8.45, 1, 1, 1, 8);
      if (d === 2) for (const bx of [-1.55, -0.55, 0.55, 1.55]) for (const by of [1.5, 2.9, 4.3])
        b.sfera('cornice', 0.09, bx, by, 8.42, 1, 1, 0.6, 7); // borchie dei battenti
      if (d > 0) { // saracinesca a grata calata sulla meta' superiore della porta
        const n = d === 2 ? 9 : 6;
        for (let i = 0; i < n; i++) b.box('scuro', 0.12, 2.5, 0.12, -1.8 + (i * 3.6) / (n - 1), 4.35, 8.55);
        for (const y of [3.25, 4.35, 5.45]) b.box('scuro', 3.95, 0.13, 0.13, 0, y, 8.55);
        if (d === 2) for (let i = 0; i < n; i++)
          b.cono('scuro', 0.11, 0.34, 6, -1.8 + (i * 3.6) / (n - 1), 2.95, 8.55, 0, Math.PI);
      }
      scudo(b, q, 0, 6.95, 9.05, 0.72);
      b.box('cornice', 6.2, 0.32, 2.6, 0, 0.16, 9.7);
      // mastio
      b.box('pietra', 9.5, 15.5, 8.5, 0, 8.85, -3.2);
      b.box('cornice', 10.5, 0.65, 9.5, 0, 16.9, -3.2);
      b.tetto2('tetto', 9.9, 4.4, 10.9, 0, 17.2, -3.2, Math.PI / 2);
      if (d > 0) for (let p = 0; p < 3; p++) for (const x of d === 2 ? [-2.5, 0, 2.5] : [0])
        finestra(b, q, x, 6.4 + p * 4.1, 1.05, 0.95, 1.65, 0);
      if (d === 1) for (const x of [-2.5, 2.5]) finestra(b, q, x, 10.5, 1.05, 0.95, 1.65, 0);
      if (d === 2) for (let p = 0; p < 3; p++) for (const sx of [-1, 1])
        finestra(b, q, sx * 4.75, 6.4 + p * 4.1, -3.2, 0.9, 1.5, sx * Math.PI / 2);
      if (d > 0) cuore(b, q, 0, 12.6, 1.02, 0.78); // grande cuore sul mastio
      if (d === 2) for (const s of [-1, 1]) stendardo(b, q, s * 3.85, 13.4, 1.15, 0.95);
      if (d > 0) comignolo(b, q, 2.9, 18.4, -0.5, 'pietra', 'tetto');
      bandiera(b, q, 0, 21.3, -3.2, 'accento', 'scuro', 4.4);
      for (const [x, z, h] of [[-10.9, 7.5, 12.5], [10.9, 7.5, 14], [-10.9, -7.5, 11.5], [10.9, -7.5, 12]]) {
        b.cyl('pietra', 2.4, 2.75, h, s, x, 1.1 + h / 2, z);
        b.cyl('cornice', 2.85, 2.85, 0.6, s, x, 1.1 + h + 0.3, z);
        b.cono('tetto', 3.15, 4.3, s, x, 1.1 + h + 2.75, z);
        if (d > 0) b.cyl('cornice', 2.95, 3.15, 0.85, s, x, 1.5, z); // zoccolo della torre
        if (d > 0) {
          b.box('scuro', 0.4, 1.2, 0.3, x, 1.1 + h - 2.4, z + 2.35);
          b.box('vetro', 0.25, 0.95, 0.12, x, 1.1 + h - 2.4, z + 2.48);
          if (d === 2) b.cyl('accento', 2.58, 2.58, 0.4, s, x, 1.1 + h - 0.55, z); // fascia rosa
          bandiera(b, q, x, 1.1 + h + 5.35, z, 'accento', 'scuro', 2.7);
        }
      }
      b.box('pietra', 6, 4.2, 4.2, -7.3, 3.2, -4.2);
      b.tetto2('tetto', 4.9, 1.8, 6.7, -7.3, 5.3, -4.2, Math.PI / 2);
      b.box('pietra', 5.2, 3.8, 4, 7.5, 3.0, -4.5);
      b.tetto2('tetto', 4.7, 1.6, 5.9, 7.5, 4.9, -4.5, Math.PI / 2);
      if (d > 0) { finestra(b, q, -7.3, 3.6, -2.1, 0.9, 1.25, 0); finestra(b, q, 7.5, 3.4, -2.5, 0.9, 1.25, 0); }
      // pozzo rosa nel cortile, con pali, tettino e secchio
      {
        const px = -6.6, pz = 4.3, sp = seg(q, 14, 10, 8);
        b.cyl('pietra', 1.15, 1.3, 1.05, sp, px, 1.62, pz);
        if (d > 0) {
          b.cyl('scuro', 0.95, 0.95, 0.18, sp, px, 2.12, pz);
          b.cyl('cornice', 1.32, 1.32, 0.22, sp, px, 2.2, pz);
        }
        if (d > 0) {
          for (const s of [-1, 1]) b.cyl('scuro', 0.09, 0.11, 2.5, 8, px + s * 1.15, 2.35, pz);
          b.cyl('scuro', 0.07, 0.07, 2.5, 8, px, 3.35, pz, 0, 0, Math.PI / 2);
          b.tetto2('tetto', 3.3, 1.15, 2.6, px, 3.75, pz, 0);
          b.box('accento', 0.52, 0.55, 0.52, px, 2.75, pz); // secchio rosa
          if (d === 2) cuore(b, q, px, 1.62, pz + 1.24, 0.34, 'accento');
        } else b.cono('tetto', 1.7, 1.1, sp, px, 3.1, pz);
      }
      if (d > 0) { // cortile: albero rosa, siepi e lampioni
        albero(b, q, 6.8, 4.4, 1.15, 'accento', 'scuro');
        b.cyl('cornice', 1.0, 1.15, 0.55, seg(q, 14, 11, 8), 6.8, 1.38, 4.4);
        siepe(b, q, -6.6, 6.9, 3.8, 'accento', 'cornice');
        if (d === 2) siepe(b, q, 6.8, 6.9, 3.8, 'accento', 'cornice');
        lampione(b, q, -3.4, 6.2, 'accento', 'cornice', 3.3);
        lampione(b, q, 3.4, 6.2, 'accento', 'cornice', 3.3);
      }
      return b.build();
    },
  },
  // Torre delle mura rosa con tratto di muro merlato.
  torre_mura: {
    larghezza: 14.4, profondita: 10.3, altezza: 21.0,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 18, 13, 9);
      b.cyl('pietra', 2.7, 3.15, 12.5, s, 0, 6.25, 0);
      b.cyl('cornice', 3.3, 3.5, 0.85, s, 0, 0.43, 0); // zoccolo
      if (d > 0) b.cyl('accento', 2.86, 2.86, 0.42, s, 0, 11.85, 0); // fascia rosa
      b.cyl('cornice', 3.25, 3.25, 0.7, s, 0, 12.85, 0);
      { // merli in anello, semplificati in leggera
        const n = d === 2 ? 14 : d === 1 ? 10 : 8;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          b.box('cornice', 0.85, 0.9, 0.4, Math.sin(a) * 3.05, 13.65, Math.cos(a) * 3.05, a);
        }
      }
      if (d === 2) for (let i = 0; i < 7; i++) { // mensole sotto la corona
        const a = (i / 7) * Math.PI * 2 + 0.22;
        b.box('pietra', 0.42, 0.85, 0.42, Math.sin(a) * 2.95, 12.05, Math.cos(a) * 2.95, a);
      }
      b.cono('tetto', 3.45, 4.4, s, 0, 15.9, 0);
      bandiera(b, q, 0, 17.75, 0, 'accento', 'scuro', 3.0);
      for (const lato of [-1, 1]) { // tratti di muro ai lati
        b.box('pietra', 4.6, 6.8, 1.5, lato * 4.9, 3.4, 0);
        const nm = d === 2 ? 3 : d === 1 ? 3 : 2;
        for (let i = 0; i < nm; i++)
          b.box('cornice', 0.9, 0.9, 0.45, lato * (d === 0 ? 4.15 + i * 1.6 : 3.6 + i * 1.45), 7.25, 0.5);
        b.box('cornice', 4.6, 0.4, 1.9, lato * 4.9, 6.95, 0);
        stendardo(b, q, lato * 4.9, 6.55, 0.88, 0.95);
        if (d > 0) { // feritoia e contrafforte sul tratto di muro
          b.box('scuro', 0.42, 1.25, 0.3, lato * 6.15, 4.6, 0.78);
          b.box('vetro', 0.26, 1.0, 0.14, lato * 6.15, 4.6, 0.9);
          b.box('pietra', 0.85, 5.4, 0.85, lato * 3.55, 2.7, 0.95);
          b.cono('tetto', 0.7, 0.9, 4, lato * 3.55, 5.85, 0.95, Math.PI / 4);
        }
      }
      porta(b, q, 0, 2.95, 1.25, 2.4, 0, 'accento');
      if (d === 2) ghirlanda(b, q, 0, 1.78, 3.16, 0.34);
      cuore(b, q, 0, 3.85, 2.88, 0.46);
      if (d > 0) for (const lato of [-1, 1]) lanterna(b, q, lato * 1.62, 3.15, 2.52, lato * 0.5, 1.1);
      sentiero(b, q, 3.75, 2.9);
      for (const lato of [-1, 1]) {
        if (d === 0) {
          b.box('cornice', 0.85, 0.5, 2.6, lato * 2.05, 0.25, 5.1);
          b.box('accento', 0.8, 0.72, 2.55, lato * 2.05, 0.82, 5.1);
        } else {
          siepe(b, q, lato * 2.05, 5.1, 2.6, 'accento', 'cornice', Math.PI / 2);
          lampione(b, q, lato * 3.3, 6.45, 'accento', 'cornice', 3.2);
        }
      }
      if (d > 0) for (const y of [5.6, 9.2]) {
        b.box('scuro', 0.45, 1.35, 0.35, 0, y, 2.72);
        b.box('vetro', 0.28, 1.1, 0.14, 0, y, 2.86);
      }
      if (d === 2) for (const a of [-0.9, 0.9]) {
        b.box('scuro', 0.45, 1.35, 0.35, Math.sin(a) * 2.72, 7.4, Math.cos(a) * 2.72, a);
        b.box('vetro', 0.28, 1.1, 0.14, Math.sin(a) * 2.86, 7.4, Math.cos(a) * 2.86, a);
      }
      if (d > 0) { // finestra vera con balconcino in alto
        finestra(b, q, 0, 10.65, 2.68, 0.95, 1.5, 0, { fioriera: d === 2 ? 'accento' : null, fiori: 'cornice' });
        balcone(b, q, 0, 9.78, 2.62, 1.9, 0.85, 0, 'cornice', 'cornice');
      }
      return b.build();
    },
  },
  // Porta delle mura: arco tra due torrette, saracinesca, stemma generico.
  porta_mura: {
    larghezza: 17.8, profondita: 9.4, altezza: 17.5,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 18, 13, 9);
      for (const lato of [-1, 1]) {
        b.cyl('pietra', 2.35, 2.65, 10.5, s, lato * 5.4, 5.25, 0);
        b.cyl('cornice', 2.85, 3.05, 0.8, s, lato * 5.4, 0.4, 0); // zoccolo
        if (d > 0) b.cyl('accento', 2.5, 2.5, 0.4, s, lato * 5.4, 9.85, 0); // fascia rosa
        b.cyl('cornice', 2.8, 2.8, 0.6, s, lato * 5.4, 10.8, 0);
        b.cono('tetto', 3.0, 3.9, s, lato * 5.4, 13.05, 0);
        bandiera(b, q, lato * 5.4, 14.65, 0, 'accento', 'scuro', 2.65);
        if (d > 0) { b.box('scuro', 0.4, 1.2, 0.32, lato * 5.4, 8.2, 2.3); b.box('vetro', 0.25, 0.95, 0.14, lato * 5.4, 8.2, 2.44); }
        if (d === 2) {
          finestra(b, q, lato * 5.4, 5.4, 2.48, 0.85, 1.35, 0, { fioriera: 'accento', fiori: 'cornice' });
          lanterna(b, q, lato * 3.55, 6.1, 1.35, 0, 1.15);
        }
        b.box('pietra', 2.6, 6.8, 1.5, lato * 7.6, 3.4, 0); // muro laterale
        b.box('cornice', 0.9, 0.9, 0.45, lato * 7.6, 7.25, 0.5); // merlo anche in leggera
        stendardo(b, q, lato * 7.6, 6.55, 0.88, 0.9);
      }
      b.box('pietra', 8.6, 4.4, 2.6, 0, 8.6, 0); // corpo sopra l'arco
      b.box('pietra', 2.2, 6.4, 2.6, -3.2, 3.2, 0);
      b.box('pietra', 2.2, 6.4, 2.6, 3.2, 3.2, 0);
      b.box('scuro', 4.3, 6.4, 0.4, 0, 3.2, -0.9); // fondo del passaggio
      b.toro('cornice', 2.15, 0.36, 0, 6.4, 1.35, 0, 0, 0, seg(q, 18, 13, 9), Math.PI);
      b.box('cornice', 9.4, 0.55, 3.3, 0, 11.05, 0);
      for (let x = -4; x <= 4; x += d === 2 ? 1.6 : d === 1 ? 2.7 : 4.0)
        b.box('cornice', 0.9, 0.9, 0.45, x, 11.75, 1.35); // merli, radi in leggera
      { // saracinesca a grata con punte, catene e argano (semplificata in leggera)
        const n = d === 2 ? 9 : d === 1 ? 7 : 5;
        for (let i = 0; i < n; i++) b.box('scuro', 0.12, 5.2, 0.12, -1.8 + (i * 3.6) / (n - 1), 3.75, 0.95);
        for (let i = 0; i < (d === 0 ? 2 : 3); i++) b.box('scuro', 3.95, 0.13, 0.13, 0, 1.7 + i * 2.05, 0.95);
        if (d > 0) for (let i = 0; i < n; i++)
          b.cono('scuro', 0.12, 0.38, 6, -1.8 + (i * 3.6) / (n - 1), 0.95, 0.95, 0, Math.PI);
        if (d === 2) {
          for (const lato of [-1, 1]) // catene diagonali
            b.cyl('scuro', 0.045, 0.045, 2.6, 6, lato * 1.55, 6.9, 1.0, 0, 0, lato * 0.5);
          b.cyl('scuro', 0.34, 0.34, 1.5, 10, 3.15, 2.2, 1.55, 0, 0, Math.PI / 2); // argano
          b.box('pietra', 0.5, 1.9, 0.7, 3.15, 0.95, 1.55);
          b.sfera('accento', 0.17, 3.95, 2.2, 1.55, 1, 1, 1, 8);
        }
      }
      finestra(b, q, 0, 9.3, 1.3, 1.1, 1.6, 0);
      if (d > 0) { finestra(b, q, -2.9, 9.3, 1.3, 0.85, 1.3, 0); finestra(b, q, 2.9, 9.3, 1.3, 0.85, 1.3, 0); }
      scudo(b, q, 0, 7.3, 1.5, 1.05); // scudo generico rosa col cuore
      if (d > 0) for (const lato of [-1, 1]) lanterna(b, q, lato * 2.75, 5.7, 1.35, 0, 1.15);
      b.box('cornice', 7.5, 0.3, 4.6, 0, 0.15, 0.6); // soglia
      sentiero(b, q, 3.1, 3.0, 2.6);
      for (const lato of [-1, 1]) {
        if (d === 0) {
          b.box('cornice', 0.85, 0.5, 2.7, lato * 2.55, 0.25, 4.6);
          b.box('accento', 0.8, 0.72, 2.65, lato * 2.55, 0.82, 4.6);
        } else {
          siepe(b, q, lato * 2.55, 4.6, 2.7, 'accento', 'cornice', Math.PI / 2);
          lampione(b, q, lato * 3.9, 6.0, 'accento', 'cornice', 3.3);
        }
      }
      return b.build();
    },
  },
  // Grattacielo rosa a gradoni con corona luminosa.
  grattacielo_rosa_gradoni: {
    larghezza: 24.9, profondita: 27.8, altezza: 59.6,
    crea(q) {
      const b = new B(), d = det(q);
      const gradoni = [[24, 20, 20, 0], [19, 16.5, 17, 20], [14, 13, 15, 37]];
      gradoni.forEach(([w, dep, h, y0], i) => {
        const zc = -i * 0.9;
        b.box('vetroRosa', w, h, dep, 0, y0 + h / 2, zc);
        b.box('cornice', w + 0.7, 0.6, dep + 0.7, 0, y0 + h + 0.3, zc);
        b.box('accento', w + 0.85, 0.3, dep + 0.85, 0, y0 + h - 0.55, zc);
        // fasce di piano su tutto il perimetro, anche in leggera
        const passoF = d === 2 ? 2.6 : d === 1 ? 3.4 : 5.0;
        for (let y = y0 + passoF; y < y0 + h - 1; y += passoF)
          b.box('cornice', w + 0.26, 0.24, dep + 0.26, 0, y, zc);
        // montanti verticali su fronte, retro e fianchi
        const passoM = d === 2 ? 2.4 : d === 1 ? 3.4 : 6.0;
        for (let fx = -w / 2 + passoM / 2; fx < w / 2; fx += passoM) {
          b.box('cornice', 0.34, h - 0.8, 0.34, fx, y0 + h / 2, zc + dep / 2 + 0.08);
          if (d > 0) b.box('cornice', 0.34, h - 0.8, 0.34, fx, y0 + h / 2, zc - dep / 2 - 0.08);
        }
        if (d > 0) for (let fz = -dep / 2 + passoM / 2; fz < dep / 2; fz += passoM)
          for (const sx of [-1, 1])
            b.box('cornice', 0.34, h - 0.8, 0.34, sx * (w / 2 + 0.08), y0 + h / 2, zc + fz);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) // pilastri d'angolo rosa
          b.box('accento', 0.55, h, 0.55, sx * (w / 2 - 0.1), y0 + h / 2, zc + sz * (dep / 2 - 0.1));
      });
      // terrazze sui gradoni: parapetti, alberi rosa e siepi
      const terrazze = [[20.6, 8.7, [-8.5, -4.2, 4.2, 8.5]], [37.6, 6.1, [-6.5, 6.5]]];
      for (const [ty, tz, xs] of terrazze) {
        b.box('cornice', xs[xs.length - 1] * 2 + 3.4, 0.85, 0.3, 0, ty + 0.42, tz + 1.15);
        if (d > 0) for (const x of d === 2 ? xs : [xs[0], xs[xs.length - 1]]) {
          b.box('accento', 1.5, 0.7, 1.5, x, ty + 0.35, tz);
          b.push(x, ty + 0.55, tz); albero(b, q, 0, 0, 0.95, 'accento', 'scuro'); b.pop();
        } else for (const x of xs) b.box('accento', 1.4, 1.1, 1.4, x, ty + 0.55, tz);
      }
      // corona: volume tecnico, piramide rosa, antenna e bandiera
      b.box('cornice', 8, 2.6, 8, 0, 53.9, -1.8);
      b.box('accento', 8.5, 0.4, 8.5, 0, 52.75, -1.8);
      b.cono('tetto', 5.6, 3.6, 4, 0, 57.0, -1.8, Math.PI / 4);
      if (d > 0) {
        antenna(b, q, 2.6, 55.9, -3.6, 'scuro');
        bandiera(b, q, -4.6, 52.6, 2.6, 'accento', 'scuro', 3.4);
        if (d === 2) for (const x of [-5.4, 5.4]) {
          b.box('accento', 1.4, 0.7, 1.4, x, 52.95, 3.4);
          b.push(x, 53.15, 3.4); albero(b, q, 0, 0, 0.85, 'accento', 'scuro'); b.pop();
        }
      }
      if (d === 2) b.sfera('accento', 0.42, 0, 59.2, -1.8, 1, 1, 1, 10);
      // ingresso con plaza: piattaforma, siepi rosa, lampioni, cuore grande
      b.box('cornice', 17, 0.35, 7.5, 0, 0.18, 13.4);
      b.box('accento', 17.4, 0.22, 7.9, 0, 0.11, 13.4);
      b.box('scuro', 7.4, 5.2, 0.35, 0, 2.6, 9.9);
      b.box('vetro', 6.6, 4.5, 0.14, 0, 2.25, 10.08);
      if (d > 0) for (const x of [-2.2, 0, 2.2]) b.box('scuro', 0.18, 4.5, 0.2, x, 2.25, 10.14);
      b.box('cornice', 9.6, 0.28, 2.8, 0, 5.55, 11.1); // pensilina
      if (d > 0) for (const x of [-4.2, 4.2]) b.cyl('accento', 0.14, 0.16, 5.4, 9, x, 2.7, 12.2);
      insegna(b, q, 0, 6.6, 10.25, 7.6, 'accento', 'cornice');
      cuore(b, q, 0, 9.6, 10.14, 1.65); // cuore grande sulla facciata
      if (d > 0) for (const s of [-1, 1]) cuore(b, q, s * 5.6, 9.6, 10.14, 0.8);
      for (const s of [-1, 1]) {
        if (d === 0) {
          b.box('cornice', 5.6, 0.55, 1.0, s * 5.4, 0.62, 15.6);
          b.box('accento', 5.5, 0.8, 0.95, s * 5.4, 1.25, 15.6);
        } else {
          siepe(b, q, s * 5.4, 15.6, 5.6, 'accento', 'cornice');
          siepe(b, q, s * 8.0, 12.6, 4.6, 'accento', 'cornice', Math.PI / 2);
          lampione(b, q, s * 3.4, 16.2, 'accento', 'cornice', 3.8);
          lampione(b, q, s * 7.6, 10.6, 'accento', 'cornice', 3.8);
        }
      }
      if (d > 0) { // scultura a cuore nella plaza
        b.box('cornice', 1.5, 1.1, 1.5, 0, 0.9, 14.6);
        cuore(b, q, 0, 1.95, 14.45, 0.95);
      }
      return b.build();
    },
  },
  // Grattacielo rosa cilindrico con anelli e guglia.
  grattacielo_rosa_cilindro: {
    larghezza: 22.0, profondita: 27.3, altezza: 64.6,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 28, 20, 12);
      b.cyl('cornice', 10.4, 11.0, 1.0, s, 0, 0.5, 0); // podio
      b.cyl('accento', 10.15, 10.15, 0.45, s, 0, 1.2, 0);
      b.cyl('vetroRosa', 8.4, 9.2, 50, s, 0, 26.3, 0);
      // fasce di piano ad anello, anche in leggera, una rosa ogni tre
      const anelli = d === 2 ? 12 : d === 1 ? 8 : 5;
      for (let i = 1; i <= anelli; i++) {
        const y = 1.3 + (i * 50) / (anelli + 0.5);
        const r = 9.2 - ((y - 1.3) / 50) * 0.8 + 0.22;
        b.cyl(i % 3 === 0 ? 'accento' : 'cornice', r, r, 0.44, s, 0, y, 0);
      }
      // montanti verticali tutto intorno
      const nm = d === 2 ? 18 : d === 1 ? 14 : 8;
      for (let i = 0; i < nm; i++) {
        const a = (i / nm) * Math.PI * 2;
        b.box(i % 3 === 0 ? 'accento' : 'cornice', 0.36, 49.4, 0.36,
          Math.sin(a) * 8.88, 26.3, Math.cos(a) * 8.88, a);
      }
      // terrazza corona con parapetto ad anello e alberi rosa
      b.cyl('cornice', 9.15, 9.15, 0.55, s, 0, 51.55, 0);
      b.toro('accento', 8.95, 0.17, 0, 52.75, 0, Math.PI / 2, 0, 0, seg(q, 28, 22, 14));
      if (d > 0) {
        const na = d === 2 ? 6 : 3;
        for (let i = 0; i < na; i++) {
          const a = (i / na) * Math.PI * 2 + 0.5;
          const x = Math.sin(a) * 7.55, z = Math.cos(a) * 7.55;
          b.box('accento', 1.35, 0.65, 1.35, x, 52.15, z, a);
          b.push(x, 52.35, z); albero(b, q, 0, 0, 0.85, 'accento', 'scuro'); b.pop();
        }
        bandiera(b, q, 6.4, 51.85, 5.6, 'accento', 'scuro', 3.6);
        antenna(b, q, -4.6, 53.9, -3.4, 'scuro');
      }
      b.cono('tetto', 8.2, 7.5, s, 0, 55.6, 0);
      b.cyl('cornice', 0.12, 0.3, 4.6, 8, 0, 61.6, 0);
      if (d === 2) b.sfera('accento', 0.42, 0, 64.15, 0, 1, 1, 1, 10);
      // ingresso con plaza: piattaforma, siepi rosa, lampioni, cuore grande
      b.box('cornice', 16, 0.35, 7.0, 0, 0.18, 12.6);
      b.box('accento', 16.4, 0.22, 7.4, 0, 0.11, 12.6);
      b.box('scuro', 6.8, 5.0, 0.35, 0, 2.5, 9.0);
      b.box('vetro', 6.0, 4.3, 0.14, 0, 2.15, 9.18);
      if (d > 0) for (const x of [-2, 0, 2]) b.box('scuro', 0.18, 4.3, 0.2, x, 2.15, 9.24);
      b.box('cornice', 9.0, 0.28, 2.7, 0, 5.35, 10.1); // pensilina
      if (d > 0) for (const x of [-4.0, 4.0]) b.cyl('accento', 0.14, 0.16, 5.2, 9, x, 2.6, 11.1);
      insegna(b, q, 0, 6.4, 9.35, 7.2, 'accento', 'cornice');
      cuore(b, q, 0, 9.4, 9.02, 1.55); // cuore grande sulla facciata
      if (d > 0) for (const lato of [-1, 1]) { const a = lato * 0.68;
        cuore(b, q, Math.sin(a) * 8.95, 9.4, Math.cos(a) * 8.95, 0.8, 'accento', a); }
      for (const lato of [-1, 1]) {
        if (d === 0) {
          b.box('cornice', 5.2, 0.55, 1.0, lato * 5.1, 0.62, 14.9);
          b.box('accento', 5.1, 0.8, 0.95, lato * 5.1, 1.25, 14.9);
        } else {
          siepe(b, q, lato * 5.1, 14.9, 5.2, 'accento', 'cornice');
          siepe(b, q, lato * 7.5, 11.9, 4.4, 'accento', 'cornice', Math.PI / 2);
          lampione(b, q, lato * 3.3, 15.5, 'accento', 'cornice', 3.8);
          lampione(b, q, lato * 7.2, 9.9, 'accento', 'cornice', 3.8);
        }
      }
      if (d > 0) { // scultura a cuore nella plaza
        b.box('cornice', 1.5, 1.1, 1.5, 0, 0.9, 13.9);
        cuore(b, q, 0, 1.95, 13.75, 0.95);
      }
      return b.build();
    },
  },
  // Orsetto di peluche con fiocco rosa (generico, nessun personaggio esistente).
  orsetto_peluche: {
    larghezza: 1.4, profondita: 1.2, altezza: 2.2,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 13, 10, 5), s2 = seg(q, 12, 10, 4);
      b.sfera('pelliccia', 0.52, 0, 0.78, 0, 1, 1.12, 0.88, s); // corpo
      b.sfera('crema', 0.36, 0, 0.72, 0.3, 0.92, 1.12, 0.62, s); // pancia
      b.sfera('pelliccia', 0.44, 0, 1.72, 0, 1, 0.95, 0.92, s); // testa
      for (const lato of [-1, 1]) { // orecchie con interno rosa chiaro
        b.sfera('pelliccia', 0.17, lato * 0.34, 2.08, 0, 1, 1, 0.55, s2);
        if (d > 0) b.sfera('fiore', 0.1, lato * 0.34, 2.08, 0.08, 1, 1, 0.4, seg(q, 9, 7, 6));
      }
      b.sfera('crema', 0.22, 0, 1.58, 0.34, 1.15, 0.78, 0.8, s); // muso
      b.sfera('scuro', 0.075, 0, 1.66, 0.52, 1.25, 0.8, 0.7, seg(q, 9, 7, 4)); // naso
      if (d > 0) b.box('scuro', 0.035, 0.13, 0.03, 0, 1.53, 0.53);
      b.sfera('scuro', 0.06, -0.17, 1.86, 0.38, 1, 1, 0.6, seg(q, 9, 7, 4)); // occhi
      b.sfera('scuro', 0.06, 0.17, 1.86, 0.38, 1, 1, 0.6, seg(q, 9, 7, 4));
      if (d > 0) for (const lato of [-1, 1]) // guance rosa
        b.sfera('fiore', 0.095, lato * 0.3, 1.66, 0.36, 1, 0.7, 0.4, seg(q, 9, 7, 6));
      for (const lato of [-1, 1]) { // braccia e gambe seduto, cuscinetti rosa
        b.sfera('pelliccia', 0.19, lato * 0.55, 0.95, 0.12, 0.75, 1.45, 0.75, s2);
        b.sfera('pelliccia', 0.24, lato * 0.4, 0.18, 0.42, 0.95, 0.72, 1.35, s2);
        if (d > 0) {
          b.sfera('crema', 0.15, lato * 0.4, 0.2, 0.68, 0.95, 0.62, 0.5, seg(q, 11, 9, 6));
          b.sfera('fiore', 0.085, lato * 0.4, 0.18, 0.74, 1, 0.75, 0.45, seg(q, 8, 7, 6)); // cuscinetto zampa
          b.sfera('fiore', 0.07, lato * 0.6, 0.72, 0.26, 0.8, 1, 0.5, seg(q, 8, 7, 6)); // cuscinetto mano
          const nd = d === 2 ? 3 : 2; // ditini sopra il cuscinetto
          for (let i = 0; i < nd; i++)
            b.sfera('fiore', 0.042, lato * 0.4 + (i - (nd - 1) / 2) * 0.11, 0.36, 0.7, 1, 1, 0.55, seg(q, 7, 5, 5));
        }
      }
      // cuciture da peluche: trattini scuri su pancia, fronte e braccia
      const cuc = (x, y, z, rz = 0) => b.box('marrone', 0.032, 0.085, 0.025, x, y, z, 0, 0, rz);
      if (d === 2) {
        for (let i = 0; i < 5; i++) cuc(0, 0.42 + i * 0.17, 0.53 - Math.abs(i - 2) * 0.035);
        for (let i = 0; i < 3; i++) cuc(0, 1.98 + i * 0.11, 0.4 - i * 0.055);
        for (const lato of [-1, 1]) for (let i = 0; i < 3; i++)
          cuc(lato * (0.58 + i * 0.015), 0.82 + i * 0.16, 0.27, lato * 0.35);
      } else if (d === 1) for (let i = 0; i < 3; i++) cuc(0, 0.55 + i * 0.2, 0.52 - Math.abs(i - 1) * 0.03);
      else cuc(0, 0.72, 0.53);
      if (d > 0) cuore(b, q, 0, 1.0, 0.44, 0.2, 'accento'); // cuoricino sul petto
      // fiocco rosa sul collo: ali, nodo chiaro, code e pois
      b.sfera('accento', 0.17, -0.19, 1.34, 0.42, 1.45, 0.72, 0.45, seg(q, 11, 9, 4));
      b.sfera('accento', 0.17, 0.19, 1.34, 0.42, 1.45, 0.72, 0.45, seg(q, 11, 9, 4));
      b.sfera('fiore', 0.1, 0, 1.34, 0.47, 1, 1, 0.7, seg(q, 9, 7, 4));
      b.box('accento', 0.13, 0.34, 0.05, -0.1, 1.08, 0.44, 0, 0, 0.25); // code anche in media/leggera
      b.box('accento', 0.13, 0.34, 0.05, 0.1, 1.08, 0.44, 0, 0, -0.25);
      if (d === 2) for (const lato of [-1, 1]) for (const dx of [0.1, 0.27])
        b.sfera('fiore', 0.04, lato * dx, 1.38, 0.5, 1, 1, 0.5, 6); // pois sulle ali
      return b.build();
    },
  },
  // Renna con corna ramificate, collare rosa e campanello.
  renna: {
    larghezza: 1.3, profondita: 2.6, altezza: 3.0,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 15, 11, 5);
      b.sfera('marrone', 0.52, 0, 1.18, -0.1, 0.82, 0.92, 1.65, s); // corpo
      b.sfera('crema', 0.42, 0, 1.0, 0.1, 0.72, 0.78, 1.35, seg(q, 13, 9, 4)); // ventre chiaro
      // gualdrappa rosa sulla schiena: cupola, lembi laterali, bordo e cuori
      if (d === 0) b.box('accento', 0.82, 0.3, 1.05, 0, 1.52, -0.18);
      else b.sfera('accento', 0.52, 0, 1.38, -0.18, 0.88, 0.62, 1.05, seg(q, 13, 9, 5));
      for (const lato of [-1, 1]) {
        b.box('accento', 0.07, 0.44, 0.88, lato * 0.45, 1.16, -0.18);
        if (d > 0) b.box('cornice', 0.09, 0.1, 0.92, lato * 0.45, 0.92, -0.18); // bordo chiaro
        if (d > 0) cuore(b, q, lato * 0.47, 1.18, -0.18, 0.17, 'fiore', lato * Math.PI / 2);
        if (d === 2) for (let i = 0; i < 4; i++) // frangia
          b.box('cornice', 0.05, 0.16, 0.09, lato * 0.45, 0.8, -0.52 + i * 0.23);
      }
      if (d > 0) { // finimenti: cinghia sul petto e sottopancia
        b.toro('scuro', 0.47, 0.04, 0, 1.16, 0.42, 0, 0, 0, seg(q, 16, 12, 8));
        b.box('scuro', 0.09, 0.07, 1.15, 0, 0.72, -0.05);
        b.box('accento', 0.34, 0.42, 0.09, 0, 1.12, 0.78, 0, 0.25); // pettorale rosa
        if (d === 2) cuore(b, q, 0, 1.14, 0.84, 0.13, 'fiore');
      }
      b.cyl('marrone', 0.21, 0.27, 0.72, seg(q, 12, 10, 4), 0, 1.58, 0.68, 0, 0.62); // collo
      b.sfera('marrone', 0.3, 0, 1.98, 0.95, 0.82, 0.92, 1.12, s); // testa
      b.sfera('crema', 0.19, 0, 1.88, 1.22, 0.85, 0.75, 1.0, seg(q, 12, 10, 4)); // muso
      b.sfera('accento', 0.085, 0, 1.94, 1.42, 1, 0.9, 0.8, seg(q, 9, 8, 4)); // naso rosa
      b.sfera('scuro', 0.05, -0.16, 2.08, 1.14, 1, 1, 0.6, seg(q, 8, 7, 4)); // occhi
      b.sfera('scuro', 0.05, 0.16, 2.08, 1.14, 1, 1, 0.6, seg(q, 8, 7, 4));
      if (d > 0) for (const lato of [-1, 1]) {
        b.sfera('fiore', 0.07, lato * 0.22, 1.94, 1.16, 1, 0.75, 0.5, seg(q, 8, 6, 5)); // guance
        if (d === 2) b.box('scuro', 0.1, 0.025, 0.03, lato * 0.19, 2.15, 1.16, 0, 0, lato * -0.5); // ciglia
      }
      for (const lato of [-1, 1]) { // orecchie con interno rosa
        b.sfera('marrone', 0.13, lato * 0.3, 2.14, 0.82, 1.25, 0.55, 0.7, seg(q, 10, 8, 4));
        if (d > 0) b.sfera('fiore', 0.08, lato * 0.32, 2.14, 0.88, 1.15, 0.45, 0.5, seg(q, 8, 6, 5));
        // corna: asta principale, rami e punte in alta
        if (d === 0) b.box('crema', 0.07, 0.85, 0.07, lato * 0.2, 2.55, 0.78, 0, -0.28, lato * -0.38);
        else b.cyl('crema', 0.028, 0.045, 0.85, seg(q, 7, 6, 4), lato * 0.2, 2.55, 0.78, 0, -0.28, lato * -0.38);
        if (d > 0) {
          b.cyl('crema', 0.02, 0.032, 0.42, 6, lato * 0.3, 2.62, 0.92, 0, 0.75, lato * -0.5);
          b.cyl('crema', 0.018, 0.03, 0.38, 6, lato * 0.42, 2.82, 0.72, 0, -0.5, lato * -0.85);
        }
        if (d === 2) {
          b.cyl('crema', 0.015, 0.025, 0.3, 6, lato * 0.16, 2.42, 1.0, 0, 1.05, lato * -0.2);
          b.cyl('crema', 0.012, 0.02, 0.26, 6, lato * 0.38, 2.9, 0.62, 0, -0.9, lato * -0.4);
          b.cono('fiore', 0.035, 0.12, 6, lato * 0.36, 2.98, 0.66, 0, -0.28, lato * -0.38); // punta rosa
        }
      }
      for (const [x, z] of [[-0.24, 0.48], [0.24, 0.48], [-0.24, -0.72], [0.24, -0.72]]) {
        b.cyl('marrone', 0.085, 0.07, 0.95, seg(q, 10, 8, 4), x, 0.5, z);
        b.box('scuro', 0.17, 0.13, 0.24, x, 0.065, z + 0.03); // zoccolo anche in leggera
        if (d === 2) b.box('fiore', 0.18, 0.07, 0.25, x, 0.16, z + 0.03); // calzino rosa
      }
      b.sfera('crema', 0.17, 0, 1.44, -0.97, 0.9, 0.95, 0.7, seg(q, 10, 8, 4)); // coda
      if (d > 0) { // fiocchetto sulla coda
        b.sfera('accento', 0.075, -0.09, 1.58, -1.0, 1.4, 0.7, 0.5, seg(q, 8, 6, 5));
        b.sfera('accento', 0.075, 0.09, 1.58, -1.0, 1.4, 0.7, 0.5, seg(q, 8, 6, 5));
      }
      b.toro('accento', 0.3, 0.055, 0, 1.68, 0.72, 1.05, 0, 0, seg(q, 16, 12, 4)); // collare rosa
      if (d === 2) for (let i = 0; i < 7; i++) { // borchie del collare
        const a = -0.9 + i * 0.3;
        b.sfera('cornice', 0.032, Math.sin(a) * 0.31, 1.68 - Math.cos(a) * 0.28, 0.72 + Math.cos(a) * 0.13, 1, 1, 1, 6);
      }
      // campanello curato: anellino, sfera chiara e fessura
      if (d > 0) b.toro('scuro', 0.055, 0.016, 0, 1.52, 0.94, 0, 0, 0, seg(q, 12, 10, 6));
      b.sfera('cornice', 0.095, 0, 1.38, 0.94, 1, 1.12, 1, seg(q, 11, 8, 4));
      if (d > 0) b.box('scuro', 0.11, 0.028, 0.04, 0, 1.33, 1.02);
      if (d === 2) for (const lato of [-1, 1]) // redini sottili dal collare al muso
        b.cyl('scuro', 0.014, 0.014, 0.85, 5, lato * 0.24, 1.82, 1.02, 0, 1.15, lato * 0.18);
      return b.build();
    },
  },
};
