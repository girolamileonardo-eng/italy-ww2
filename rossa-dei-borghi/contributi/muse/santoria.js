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
function balcone(b, q, x, y, z, w, prof = 1.1, ry = 0, matSoletta = 'cornice', matRinghiera = 'metallo', matFioriera = 'accento', matFiori = 'accento') {
  const d = det(q);
  b.push(x, y, z, ry);
  b.box(matSoletta, w, 0.18, prof, 0, -0.09, prof / 2);
  const alt = 1.0;
  b.box(matRinghiera, w, 0.07, 0.07, 0, alt, prof - 0.04);
  if (d > 0) { // in leggera resta il solo corrimano frontale
    b.box(matRinghiera, 0.07, 0.07, prof, -w / 2 + 0.04, alt, prof / 2);
    b.box(matRinghiera, 0.07, 0.07, prof, w / 2 - 0.04, alt, prof / 2);
  }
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
  if (d > 0) b.box(matFioriera, Math.min(w - 0.5, 2.6), 0.2, 0.26, 0, 0.24, prof - 0.2); // fioriera
  if (d === 2) {
    b.box(matSoletta, 0.18, 0.5, 0.7, -w / 2 + 0.35, -0.42, 0.35);
    b.box(matSoletta, 0.18, 0.5, 0.7, w / 2 - 0.35, -0.42, 0.35);
    const nf = Math.max(3, Math.round(w / 0.85));
    for (let i = 0; i < nf; i++)
      b.box(matFiori, 0.17, 0.17, 0.17, -w / 2 + 0.45 + (i * (w - 0.9)) / Math.max(1, nf - 1), 0.42, prof - 0.2, i * 0.7);
  }
  b.pop();
}

// Gronda/cornicione perimetrale a quota y su rettangolo w x d.
// La fascia secondaria arretrata e' un dettaglio da alta qualita'.
function cornicione(b, k, w, d, y, sporg = 0.28, alt = 0.26, q = 'alta') {
  b.box(k, w + 2 * sporg, alt, sporg, 0, y, d / 2 + sporg / 2 - 0.02);
  b.box(k, w + 2 * sporg, alt, sporg, 0, y, -d / 2 - sporg / 2 + 0.02);
  b.box(k, sporg, alt, d, -w / 2 - sporg / 2 + 0.02, y, 0);
  b.box(k, sporg, alt, d, w / 2 + sporg / 2 - 0.02, y, 0);
  if (det(q) !== 2) return;
  const s2 = sporg * 0.55; // fascia secondaria arretrata
  b.box(k, w + 2 * s2, alt * 0.55, s2, 0, y - alt * 0.78, d / 2 + s2 / 2 - 0.02);
  b.box(k, w + 2 * s2, alt * 0.55, s2, 0, y - alt * 0.78, -d / 2 - s2 / 2 + 0.02);
  b.box(k, s2, alt * 0.55, d, -w / 2 - s2 / 2 + 0.02, y - alt * 0.78, 0);
  b.box(k, s2, alt * 0.55, d, w / 2 + s2 / 2 - 0.02, y - alt * 0.78, 0);
}

// Lampione con base, palo, lanterna e cappello. Base a y=0.
function lampione(b, q, x, z, kPalo = 'scuro', kLuce = 'cornice', h = 3.4) {
  const d = det(q), s = seg(q, 12, 9, 6);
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
// Siepe in fioriera rettangolare.
function siepe(b, q, x, z, w, kFoglie = 'accento', kVaso = 'cornice') {
  const d = det(q);
  b.box(kVaso, w, 0.5, 0.85, x, 0.25, z);
  const n = d === 2 ? Math.max(3, Math.round(w / 0.85)) : d === 1 ? 3 : 2;
  for (let i = 0; i < n; i++)
    b.sfera(kFoglie, 0.46, x - w / 2 + ((i + 0.5) * w) / n, 0.78, z, 1.2, 0.78, 0.95, seg(q, 11, 9, 7));
}
// Alberello con tronco e chioma a tre sfere.
function albero(b, q, x, z, scala = 1, kFoglie = 'accento', kTronco = 'scuro') {
  const d = det(q), s = seg(q, 13, 10, 7);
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
function bandiera(b, q, x, y, z, k = 'accento', kAsta = 'scuro', h = 3.6, kStriscia = 'cornice') {
  b.cyl(kAsta, 0.045, 0.06, h, 8, x, y + h / 2, z);
  b.box(k, 1.55, 0.92, 0.05, x + 0.82, y + h - 0.62, z);
  if (det(q) > 0) b.box(kStriscia, 1.55, 0.3, 0.06, x + 0.82, y + h - 0.62, z);
  if (det(q) === 2) b.sfera(k, 0.1, x, y + h + 0.1, z, 1, 1, 1, 8);
}
// Cuore decorativo generico estruso, centro in (x,y,z), facciata +Z.
function cuore(b, q, x, y, z, scala = 1, k = 'accento') {
  const f = new THREE.Shape();
  f.moveTo(0, -0.55);
  f.bezierCurveTo(-1.05, 0.12, -0.62, 0.95, 0, 0.42);
  f.bezierCurveTo(0.62, 0.95, 1.05, 0.12, 0, -0.55);
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.16, bevelEnabled: false, curveSegments: seg(q, 14, 9, 5) });
  g.scale(scala, scala, 1);
  b.push(x, y, z); b.add(g, k); b.pop();
}

// Tenda da sole inclinata con mantovana bianca e bracci laterali.
// (x,y,z) sul filo facciata, y quota di attacco; ry orienta la facciata.
function tenda(b, x, y, z, w, k, ry = 0, prof = 1) {
  b.push(x, y, z, ry);
  b.box(k, w, 0.07, 1.22 * prof, 0, 0, 0.56 * prof, 0, 0.5); // telo inclinato
  b.box('cornice', w, 0.27, 0.06, 0, -0.36 * prof, 1.1 * prof); // mantovana
  b.box(k, w, 0.09, 0.07, 0, -0.53 * prof, 1.1 * prof);
  for (const s of [-1, 1]) b.box('scuro', 0.05, 0.05, 1.15 * prof, s * (w / 2 - 0.09), -0.2 * prof, 0.55 * prof, 0, 0.5);
  b.pop();
}
// Panni stesi generici colorati su un filo. (x,y,z) centro del filo.
function panni(b, x, y, z, w, colori, ry = 0) {
  b.push(x, y, z, ry);
  b.cyl('scuro', 0.02, 0.02, w, 5, 0, 0, 0, 0, 0, Math.PI / 2); // filo
  const alt = [0.88, 0.64, 0.98, 0.72, 0.82, 0.6];
  const n = Math.max(3, Math.round(w / 0.95));
  for (let i = 0; i < n; i++) {
    const h = alt[i % alt.length], cw = w / n - 0.14;
    const cx = -w / 2 + ((i + 0.5) * w) / n;
    b.box(colori[i % colori.length], cw, h, 0.05, cx, -h / 2 - 0.04, 0, (i % 2 ? 0.07 : -0.05));
    b.box('scuro', 0.07, 0.12, 0.07, cx - cw / 2 + 0.08, -0.05, 0); // mollette
    b.box('scuro', 0.07, 0.12, 0.07, cx + cw / 2 - 0.08, -0.05, 0);
  }
  b.pop();
}
// Lanterna da ingresso a parete: braccio, vetro, cappello. z sul filo muro.
function lanternaIngresso(b, q, x, y, z) {
  const d = det(q);
  if (d === 2) {
    b.box('scuro', 0.06, 0.06, 0.48, x, y + 0.42, z + 0.22); // braccio
    b.box('scuro', 0.05, 0.3, 0.05, x, y + 0.26, z + 0.42); // tirante
    b.box('scuro', 0.36, 0.06, 0.36, x, y - 0.27, z + 0.42); // base
  }
  b.box('vetro', 0.3, 0.44, 0.3, x, y, z + 0.42);
  b.cono('scuro', 0.32, 0.26, 7, x, y + 0.36, z + 0.42);
}
// Siepe in fioriera davanti a un palazzo o su una terrazza (base a yBase).
// Sfere solo in alta, blocco con ciuffo in media, blocco in leggera.
function siepeFronte(b, q, x, z, w, yBase = 0, kFoglie = 'verde') {
  const d = det(q);
  b.box('cornice', w, 0.5, 0.82, x, yBase + 0.25, z); // fioriera
  if (d === 2) {
    for (let i = 0; i < 3; i++)
      b.sfera(kFoglie, 0.45, x - w / 2 + ((i + 0.5) * w) / 3, yBase + 0.74, z, 1.18, 0.76, 0.92, 9);
  } else if (d === 1) {
    b.box(kFoglie, w - 0.12, 0.52, 0.66, x, yBase + 0.72, z);
    b.sfera(kFoglie, 0.42, x, yBase + 0.92, z, 1.7, 0.62, 0.85, 6);
  } else {
    b.box(kFoglie, w - 0.08, 0.62, 0.72, x, yBase + 0.78, z);
  }
}
// Palma piccola in vaso: tronco inclinato a segmenti, fronde a lama, noci.
function palma(b, x, z, scala = 1, kVaso = 'accento') {
  b.cyl(kVaso, 0.42 * scala, 0.52 * scala, 0.62 * scala, 10, x, 0.31 * scala, z);
  let px = x, py = 0.55 * scala;
  for (let i = 0; i < 3; i++) {
    b.cyl('legno', 0.09 * scala, 0.12 * scala, 1.05 * scala, 8, px + 0.09 * scala, py + 0.5 * scala, z, 0, 0, -0.18);
    px += 0.18 * scala; py += 0.98 * scala;
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.4;
    b.push(px, py + 0.12 * scala, z, a);
    b.box('verde', 1.95 * scala, 0.06, 0.36 * scala, 0.92 * scala, -0.2 * scala, 0, 0, 0, -0.44);
    b.pop();
  }
  b.sfera('paglia', 0.16 * scala, px - 0.14 * scala, py - 0.08 * scala, z + 0.1 * scala, 1, 1, 1, 6);
  b.sfera('paglia', 0.14 * scala, px + 0.16 * scala, py - 0.12 * scala, z - 0.08 * scala, 1, 1, 1, 6);
}

// ---- Materiali condivisi Santoria: intonaci colorati, mare, legno chiaro ----
// Intonaco: grana fine, velature verticali e una fascia d'ombra in basso,
// cosi' le grandi pareti colorate non risultano piatte.
const texIntonaco = tono => texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = tono; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { // velature
    g.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(90,55,25,0.045)';
    g.fillRect((i * w) / 26, 0, w / 52, h);
  }
  for (let i = 0; i < 2600; i++) { // grana
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(80,50,20,0.07)';
    g.fillRect(Math.random() * w, Math.random() * h, 2.5, 2.5);
  }
  const grad = g.createLinearGradient(0, h * 0.82, 0, h);
  grad.addColorStop(0, 'rgba(70,45,20,0)');
  grad.addColorStop(1, 'rgba(70,45,20,0.16)');
  g.fillStyle = grad; g.fillRect(0, h * 0.82, w, h * 0.18);
}, 2, 2);
// Tela a righe corallo/bianco con cucitura e ombra su ogni striscia.
const texRighe = texCanvas(256, 128, (g, w, h) => {
  for (let i = 0; i < 12; i++) {
    const x = (i * w) / 12;
    g.fillStyle = i % 2 ? '#fdf6ec' : '#e2543e';
    g.fillRect(x, 0, w / 12, h);
    g.fillStyle = 'rgba(120,40,25,0.22)';
    g.fillRect(x, 0, 2, h); // cucitura
    g.fillStyle = 'rgba(255,255,255,0.14)';
    g.fillRect(x + w / 36, 0, w / 36, h); // luce sulla piega
  }
}, 1, 1);
// Legno chiaro con venature e nodi, per pedane, casse e barche.
const texLegno = texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#a9743f'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 34; i++) {
    g.strokeStyle = i % 3 ? 'rgba(90,55,25,0.35)' : 'rgba(230,190,140,0.3)';
    g.lineWidth = 1 + (i % 3);
    g.beginPath();
    const y = (i * h) / 34 + Math.sin(i * 2.7) * 3;
    g.moveTo(0, y);
    g.bezierCurveTo(w * 0.3, y + 4, w * 0.7, y - 4, w, y + 2);
    g.stroke();
  }
  for (let i = 0; i < 5; i++) { // nodi
    const x = 30 + i * 48, y = 40 + ((i * 67) % 170);
    g.strokeStyle = 'rgba(80,48,20,0.55)'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(x, y, 7, 4.5, 0.3, 0, Math.PI * 2); g.stroke();
  }
}, 1, 1);
// Paglia: fili dorati incrociati per il tetto del bar.
const texPaglia = texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#d9b36c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) {
    g.strokeStyle = ['rgba(150,105,40,0.5)', 'rgba(245,220,160,0.55)', 'rgba(180,135,60,0.5)'][i % 3];
    g.lineWidth = 1.6;
    const x = Math.random() * w, y = Math.random() * h, a = Math.PI / 2 + (Math.random() - 0.5) * 0.9;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 34, y + Math.sin(a) * 34); g.stroke();
  }
}, 3, 3);
// Pietra a blocchi con fughe, per banchina e basamento del faro.
const texPietra = texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#b9b0a0'; g.fillRect(0, 0, w, h);
  const righe = 5;
  for (let r = 0; r < righe; r++) {
    const y = (r * h) / righe, off = r % 2 ? w / 6 : 0;
    for (let c = -1; c < 4; c++) {
      const x = off + (c * w) / 3;
      g.fillStyle = ['rgba(255,252,240,0.13)', 'rgba(90,80,65,0.12)', 'rgba(255,255,255,0.05)'][(r + c + 4) % 3];
      g.fillRect(x + 2, y + 2, w / 3 - 4, h / righe - 4);
    }
    g.fillStyle = 'rgba(80,70,55,0.5)'; g.fillRect(0, y, w, 2.5);
  }
  for (let i = 0; i < 900; i++) {
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(70,60,45,0.09)';
    g.fillRect(Math.random() * w, Math.random() * h, 2.5, 2.5);
  }
}, 3, 2);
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
  accento: mat(0x1f7a8c, { r: 0.6 }), // petrolio
  verde: mat(0x2f7d4f, { r: 0.92 }), // persiane, siepi, palme
  legno: mat(0xa9743f, { map: texLegno, r: 0.85 }),
  pietra: mat(0xb9b0a0, { map: texPietra, r: 0.95 }),
  metallo: mat(0x4c565e, { r: 0.4, m: 0.75 }),
  tela: mat(0xffffff, { map: texRighe, r: 0.85, doppio: true }),
  paglia: mat(0xd9b36c, { map: texPaglia, r: 1 }),
  bianco: mat(0xfdfdf8, { r: 0.65 }),
};

// Palazzo colorato parametrico: balconi, logge ad arco, torretta, scalini,
// bovindo. Dettagli da borgo di mare: tende da sole e panni stesi in alta,
// lanterne d'ingresso e siepi davanti da media, albero in alta, comignoli
// e antenne sul tetto, persiane in due colori alternati (solo alta).
// Ogni palazzo usa al massimo 6 materiali (6 mesh).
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
      if (p > 0 && d > 0) balcone(b, q, 0, 0.8 + p * hp + 0.28, dep / 2 - arr + 0.1, w - 2.0, 1.05, 0, 'cornice', op.ringhiera, op.fiorieraBalcone, op.fiori);
      if (p >= 2 && d === 2) { // siepi agli angoli delle terrazze a scalini
        siepeFronte(b, q, -w / 2 + 1.55, dep / 2 - arr + 0.62, 2.1, 0.8 + p * hp + 0.28);
        siepeFronte(b, q, w / 2 - 1.55, dep / 2 - arr + 0.62, 2.1, 0.8 + p * hp + 0.28);
      }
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
        {
          persiane: d === 2 ? op.persiane[(p + c) % 3 === 0 ? 1 : 0] : null,
          fioriera: d === 2 && op.fioriera && pf ? op.fiorieraBalcone : null,
          fiori: op.fiori,
        });
      if (pf && variante === 'balconi') {
        balcone(b, q, x, y - 1.22, zf, 2.35, (p + c) % 2 ? 1.35 : 1.05, 0, 'cornice', op.ringhiera, op.fiorieraBalcone, op.fiori);
        if (d === 2) tenda(b, x, y + 1.55, zf + 0.04, 2.55, op.tenda);
      }
      if (pf && (variante === 'scalini' || variante === 'torretta') && d === 2)
        tenda(b, x, y + 1.55, zf + 0.04, 2.4, op.tenda);
      if (pf && variante === 'logge') {
        // loggia ad arco: pilastri, arco a tutto sesto, parapetto
        b.box('cornice', 0.24, hp - 0.15, 0.24, x - 1.28, y - 0.22, zf + 1.12);
        b.box('cornice', 0.24, hp - 0.15, 0.24, x + 1.28, y - 0.22, zf + 1.12);
        if (d === 0) { // leggera: architrave semplice con chiave centrale
          b.box('cornice', 2.95, 0.36, 0.32, x, y + 1.7, zf + 1.12);
          b.box('cornice', 0.34, 0.62, 0.36, x, y + 1.62, zf + 1.12); // chiave
        } else {
          b.toro('cornice', 1.28, 0.17, x, y + 0.72, zf + 1.12, 0, 0, 0, seg(q, 18, 12, 8), Math.PI);
          if (d === 2) b.box('cornice', 0.36, 0.72, 0.4, x, y + 1.95, zf + 1.12); // chiave d'arco
        }
        b.box('cornice', 2.85, 0.26, 1.4, x, y + 2.12, zf + 0.58);
        balcone(b, q, x, y - 1.22, zf, 2.6, 1.18, 0, 'cornice', 'cornice', op.fiorieraBalcone, op.fiori);
        if (d === 2 && p === piani - 1) panni(b, x, y - 0.18, zf + 1.34, 2.25, op.panni);
      }
    }
    if (d > 0) for (const s of [-1, 1]) for (let i = 0; i < 2; i++)
      finestra(b, q, s * w / 2, y, -dep / 4 + i * dep / 2, 1.05, 1.45, s * Math.PI / 2);
    if (d === 2) for (let c = 0; c < colonne; c++)
      finestra(b, q, -w / 2 + ((c + 0.5) * w) / colonne, y, -dep / 2, 1.1, 1.45, Math.PI);
    if (d > 0 && variante !== 'scalini') b.box('cornice', w + 0.26, 0.22, dep + 0.26, 0, 0.8 + (p + 1) * hp - 0.06, 0);
  }
  // Panni stesi in alta, posizione secondo la variante
  if (d === 2 && variante === 'balconi') {
    panni(b, -w / 4 - 0.4, 0.8 + 2 * hp + 1.56, dep / 2 + 1.52, 4.6, op.panni);
    panni(b, w / 4 + 0.4, 0.8 + 3 * hp + 1.56, dep / 2 + 1.52, 4.6, op.panni);
  }
  if (d === 2 && variante === 'scalini')
    panni(b, 0, 0.8 + 3 * hp + 1.32, dep / 2 - 3 * 1.25 + 1.32, 5.2, op.panni);
  if (d === 2 && variante === 'torretta')
    panni(b, -1.4, H - 0.62, dep / 2 + 0.55, 6.2, op.panni);
  if (d === 2 && variante === 'bovindo')
    panni(b, w / 2 + 0.42, H - 1.7, -0.6, 5.4, op.panni, Math.PI / 2);
  // Ingresso: porta (sul bovindo se presente), pensilina, lanterne, siepi
  const zPorta = variante === 'bovindo' ? dep / 2 + 1.18 : dep / 2;
  porta(b, q, 0, zPorta, 1.5, 2.6, 0, op.porta);
  if (d > 0) b.box('cornice', 2.7, 0.17, 1.15, 0, 3.05, zPorta + 0.52);
  if (d > 0) for (const s of [-1, 1])
    lanternaIngresso(b, q, s * (variante === 'bovindo' ? 1.18 : 1.5), 2.62, zPorta);
  for (const s of [-1, 1])
    siepeFronte(b, q, s * (variante === 'bovindo' ? 2.62 : 2.85), dep / 2 + (variante === 'bovindo' ? 1.55 : 0.82), 2.3);
  if (d === 2) // alberello davanti, lato alternato per palazzo
    albero(b, q, op.alberoX * (w / 2 - 1.75), dep / 2 + 0.5, 0.92, 'verde', 'scuro');
  if (variante === 'bovindo') {
    b.box(muro, 2.9, piani * hp - 0.4, 1.25, 0, 0.8 + (piani * hp - 0.4) / 2, dep / 2 + 0.55);
    for (let p = 1; p < piani; p++) {
      finestra(b, q, 0, 0.8 + p * hp + 1.78, dep / 2 + 1.18, 1.7, 1.9, 0,
        { persiane: d === 2 ? op.persiane[p % 3 === 0 ? 1 : 0] : null, fioriera: d === 2 ? op.fiorieraBalcone : null, fiori: op.fiori });
      if (d === 2) tenda(b, 0, 0.8 + p * hp + 3.05, dep / 2 + 1.22, 2.15, op.tenda);
    }
    if (d > 0) for (let p = 1; p < piani; p++) {
      finestra(b, q, -1.45, 0.8 + p * hp + 1.78, dep / 2 + 0.55, 0.85, 1.5, -Math.PI / 2);
      finestra(b, q, 1.45, 0.8 + p * hp + 1.78, dep / 2 + 0.55, 0.85, 1.5, Math.PI / 2);
      if (d === 2) {
        tenda(b, -1.45, 0.8 + p * hp + 2.82, dep / 2 + 0.55, 1.25, op.tenda, -Math.PI / 2, 0.8);
        tenda(b, 1.45, 0.8 + p * hp + 2.82, dep / 2 + 0.55, 1.25, op.tenda, Math.PI / 2, 0.8);
      }
    }
    b.cono('tetto', 2.35, 1.7, 4, 0, H + 0.55, dep / 2 + 0.55, Math.PI / 4);
  }
  if (variante === 'torretta') {
    const s = seg(q, 18, 12, 9);
    b.cyl(muro, 2.0, 2.2, H + 2.2, s, w / 2 - 0.5, (H + 2.2) / 2, dep / 2 - 0.5);
    b.cyl('cornice', 2.3, 2.3, 0.5, s, w / 2 - 0.5, H + 2.45, dep / 2 - 0.5);
    b.sfera('verde', 2.25, w / 2 - 0.5, H + 2.7, dep / 2 - 0.5, 1, 0.82, 1, s); // cupola in rame ossidato
    if (d > 0) for (let p = 0; p < piani; p++) {
      finestra(b, q, w / 2 - 0.5, 0.8 + p * hp + 1.78, dep / 2 + 1.52, 0.9, 1.45, 0);
      if (d === 2 && p > 0) tenda(b, w / 2 - 0.5, 0.8 + p * hp + 2.82, dep / 2 + 1.56, 1.35, op.tenda, 0, 0.45);
    }
    if (d === 2) { b.cyl('scuro', 0.05, 0.07, 1.7, 6, w / 2 - 0.5, H + 5.15, dep / 2 - 0.5); b.sfera('verde', 0.2, w / 2 - 0.5, H + 6.1, dep / 2 - 0.5, 1, 1, 1, 10); }
  }
  cornicione(b, 'cornice', w, dep, H - 0.05, 0.38, 0.38, q);
  if (op.tetto === 'falde') {
    const altT = op.altezzaTetto || 2.6;
    b.tetto2('tetto', dep + 1.15, altT, w + 1.15, 0, H, 0, Math.PI / 2);
    comignolo(b, q, -w / 4, H + altT * 0.42, 0, 'cornice', 'tetto');
    antenna(b, q, w / 4, H + altT * 0.25, -dep / 6);
  } else if (op.tetto === 'mansarda') {
    b.cono('tetto', Math.hypot(w, dep) / 2 + 0.3, 3.1, 4, 0, H + 1.55, 0, Math.PI / 4);
    if (d > 0) for (const x of [-w / 4, w / 4]) {
      b.box(muro, 1.2, 1.4, 0.95, x, H + 0.9, dep / 2 - 0.6);
      finestra(b, q, x, H + 0.95, dep / 2 - 0.1, 0.8, 1.05, 0);
      b.tetto2('tetto', 1.5, 0.68, 1.2, x, H + 1.62, dep / 2 - 0.6, 0);
      if (d === 2) tenda(b, x, H + 1.72, dep / 2 - 0.06, 1.15, op.tenda, 0, 0.7);
    }
    comignolo(b, q, -w / 3, H + 1.15, -dep / 4, 'cornice', 'tetto');
    antenna(b, q, w / 4, H + 0.6, -dep / 6);
  } else {
    b.box('cornice', w - 0.7, 0.95, dep - 0.7, 0, H + 0.47, 0); // attico
    if (d > 0) { // pergola in terrazza, slats fitti in alta
      for (const x of [-w / 4, w / 4]) for (const z of [-dep / 4, dep / 4])
        b.box(op.ringhiera, 0.15, 2.15, 0.15, x, H + 2.0, z);
      const nSlat = d === 2 ? 6 : 4;
      for (let i = 0; i < nSlat; i++)
        b.box(op.ringhiera, w / 2 + 0.7, 0.09, 0.24, 0, H + 3.12, -dep / 4 + (i * dep) / (2 * (nSlat - 1)));
    }
    if (d === 2) { // siepi sul bordo della terrazza
      siepeFronte(b, q, -w / 4, dep / 2 - 1.15, 2.2, H + 0.95);
      siepeFronte(b, q, w / 4, dep / 2 - 1.15, 2.2, H + 0.95);
    }
    comignolo(b, q, -w / 2 + 1.7, H + 0.95, -dep / 2 + 1.7, 'cornice', op.tenda);
    antenna(b, q, w / 2 - 1.7, H + 0.95, -dep / 2 + 1.7);
  }
  return b.build();
}

export const MODELLI = {
  palazzo_giallo_balconi: {
    larghezza: 14.6, profondita: 12.7, altezza: 16.6,
    crea: q => palazzo(q, { w: 13.5, dep: 10.5, piani: 4, muro: 'muro1', variante: 'balconi', colonne: 3, tetto: 'falde', altezzaTetto: 2.7, persiane: ['verde', 'tetto'], porta: 'verde', tenda: 'verde', panni: ['cornice', 'vetro', 'tetto', 'verde', 'muro1'], ringhiera: 'scuro', fiorieraBalcone: 'tetto', fiori: 'cornice', alberoX: -1 }),
  },
  palazzo_corallo_logge: {
    larghezza: 15.3, profondita: 12.8, altezza: 13.7,
    crea: q => palazzo(q, { w: 14.5, dep: 11, piani: 3, muro: 'muro2', variante: 'logge', colonne: 3, tetto: 'piano', persiane: ['verde', 'accento'], porta: 'accento', tenda: 'accento', panni: ['cornice', 'vetro', 'accento', 'muro2'], ringhiera: 'accento', fiorieraBalcone: 'accento', fiori: 'cornice', alberoX: 1 }),
  },
  palazzo_acqua_torretta: {
    larghezza: 13.8, profondita: 12.7, altezza: 19.5,
    crea: q => palazzo(q, { w: 11.5, dep: 10, piani: 4, muro: 'muro3', variante: 'torretta', colonne: 3, tetto: 'falde', altezzaTetto: 2.5, persiane: ['verde', 'tetto'], porta: 'verde', tenda: 'verde', panni: ['cornice', 'vetro', 'tetto', 'muro3'], ringhiera: 'scuro', fiorieraBalcone: 'tetto', fiori: 'cornice', fioriera: true, alberoX: -1 }),
  },
  palazzo_rosa_scalini: {
    larghezza: 14.3, profondita: 13.7, altezza: 16.8,
    crea: q => palazzo(q, { w: 13.5, dep: 12, piani: 4, muro: 'muro4', variante: 'scalini', colonne: 3, tetto: 'piano', persiane: ['accento', 'verde'], porta: 'accento', tenda: 'accento', panni: ['cornice', 'vetro', 'accento', 'muro4'], ringhiera: 'accento', fiorieraBalcone: 'accento', fiori: 'cornice', alberoX: 1 }),
  },
  palazzo_azzurro_bovindo: {
    larghezza: 9.8, profondita: 12.2, altezza: 19.8,
    crea: q => palazzo(q, { w: 9, dep: 9.5, piani: 5, muro: 'muro5', variante: 'bovindo', colonne: 3, tetto: 'mansarda', persiane: ['verde', 'tetto'], porta: 'verde', tenda: 'verde', panni: ['cornice', 'vetro', 'tetto', 'muro5'], ringhiera: 'scuro', fiorieraBalcone: 'tetto', fiori: 'cornice', fioriera: true, alberoX: -1 }),
  },
  // Faro a strisce bianche e rosse con galleria, lanterna e casetta
  // del guardiano alla base.
  faro: {
    larghezza: 8.2, profondita: 8.2, altezza: 24,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 24, 16, 10);
      b.cyl('pietra', 3.6, 4.1, 1.6, s, 0, 0.8, 0); // basamento
      const strisce = 6, hTorre = 16.5;
      for (let i = 0; i < strisce; i++) {
        const y0 = 1.6 + (i * hTorre) / strisce;
        const rb = 2.35 - i * 0.14, rt = 2.35 - (i + 1) * 0.14;
        b.cyl(i % 2 ? 'tetto' : 'bianco', rt, rb, hTorre / strisce + 0.03, s, 0, y0 + hTorre / (2 * strisce), 0);
        if (d > 0 && i > 0) // anello scuro tra le strisce, le rende leggibili
          b.cyl('metallo', rb + 0.045, rb + 0.045, 0.1, s, 0, y0, 0);
      }
      porta(b, q, 0, 2.28, 1.15, 2.3, 0, 'scuro', 'bianco');
      // gradini in pietra e sentiero verso il fronte
      b.box('pietra', 1.7, 0.5, 0.85, 0, 0.55, 3.05);
      b.box('pietra', 1.95, 0.28, 0.8, 0, 0.2, 3.55);
      if (d > 0) {
        lanternaIngresso(b, q, 1.08, 2.55, 2.0);
        b.box('pietra', 1.5, 0.1, 0.7, 0, 0.05, 3.72);
      }
      if (d > 0) for (let i = 0; i < 3; i++) {
        const y = 5.2 + i * 4.6, r = 2.35 - ((y - 1.6) / hTorre) * 0.84;
        b.box('scuro', 0.62, 1.0, 0.3, 0, y, r - 0.05);
        b.box('vetro', 0.44, 0.82, 0.12, 0, y, r + 0.08);
        b.box('bianco', 0.85, 0.13, 0.36, 0, y - 0.58, r + 0.02); // davanzale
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
      } else { // leggera: corrimano a toro e sei pali semplificati
        b.toro('metallo', 2.22, 0.055, 0, 19.58, 0, Math.PI / 2, 0, 0, 8);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          b.box('metallo', 0.07, 0.95, 0.07, Math.sin(a) * 2.22, 19.1, Math.cos(a) * 2.22, a);
        }
      }
      b.cyl('vetro', 1.25, 1.25, 1.9, s, 0, 19.6, 0); // lanterna
      if (d > 0) for (let i = 0; i < (d === 2 ? 8 : 6); i++) {
        const a = (i / (d === 2 ? 8 : 6)) * Math.PI * 2;
        b.box('metallo', 0.11, 1.9, 0.11, Math.sin(a) * 1.26, 19.6, Math.cos(a) * 1.26, a);
      }
      b.sfera('bianco', 0.62, 0, 19.6, 0, 1, 1.25, 1, seg(q, 16, 12, 9)); // ottica
      if (d > 0) b.toro('tetto', 0.64, 0.07, 0, 19.6, 0, Math.PI / 2, 0, 0, seg(q, 16, 12, 8));
      b.cono('tetto', 1.75, 1.7, s, 0, 21.4, 0);
      b.cyl('metallo', 0.05, 0.08, 1.5, 7, 0, 22.9, 0);
      if (d === 2) b.sfera('tetto', 0.2, 0, 23.75, 0, 1, 1, 1, 10);
      // Casetta del guardiano appoggiata al basamento, fronte a sinistra
      b.push(-2.72, 0, 2.02);
      b.box('bianco', 2.45, 2.05, 2.1, 0, 1.02, 0);
      b.box('pietra', 2.65, 0.35, 2.3, 0, 0.17, 0); // zoccolo
      b.tetto2('tetto', 2.95, 1.05, 2.55, 0, 2.05, 0, Math.PI / 2);
      b.box('scuro', 0.78, 1.55, 0.1, -0.55, 0.95, 1.06); // porta casetta
      b.box('scuro', 0.72, 0.85, 0.1, 0.62, 1.35, 1.06); // finestra
      b.box('vetro', 0.56, 0.69, 0.06, 0.62, 1.35, 1.12);
      if (d > 0) {
        b.box('bianco', 0.95, 0.12, 0.22, 0.62, 0.86, 1.1); // davanzale
        b.box('pietra', 0.42, 0.95, 0.42, 0.78, 3.05, -0.45); // comignolo
        b.box('scuro', 0.56, 0.14, 0.56, 0.78, 3.58, -0.45);
        b.box('vetro', 0.5, 0.65, 0.06, -1.24, 1.35, 0.2, Math.PI / 2); // finestra laterale
      }
      b.pop();
      if (d > 0) bandiera(b, q, -3.85, 0, 3.55, 'tetto', 'metallo', 3.1, 'bianco');
      if (d > 0) for (const [x, z, r] of [[3.0, 1.85, 0.62], [2.55, -2.7, 0.85], [-3.1, -1.95, 0.7]])
        b.sfera('pietra', r, x, r * 0.6, z, 1.25, 0.65, 1, seg(q, 11, 9, 7)); // scogli
      if (d === 2) b.sfera('pietra', 0.45, 3.45, 0.27, -0.55, 1.2, 0.62, 1, 10);
      return b.build();
    },
  },
  // Bar sulla spiaggia (arredo): chiosco in legno, tetto di paglia,
  // terrazza con sgabelli e tavolini. Leggera snella (<=500 triangoli):
  // sgabelli e tavolini semplificati, dettagli solo in media/alta.
  bar_spiaggia: {
    larghezza: 11.0, profondita: 10.2, altezza: 5.9,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('legno', 10, 0.32, 8, 0, 0.16, 0); // pedana
      if (d > 0) for (let i = 0; i < 7; i++) b.box('scuro', 10, 0.05, 0.09, 0, 0.34, -3.4 + i * 1.13);
      b.box('legno', 6.4, 2.9, 3.6, 0, 1.77, -1.7); // chiosco
      b.box('scuro', 5.6, 1.55, 0.22, 0, 2.15, 0.12); // apertura banco
      b.box('legno', 6.1, 0.16, 0.95, 0, 1.32, 0.55); // bancone
      b.box('accento', 6.1, 0.34, 0.08, 0, 0.92, 0.16); // fascia colorata sotto il banco
      if (d > 0) {
        for (let i = 0; i < 4; i++) b.box('accento', 0.14, 1.3, 0.1, -2.35 + i * 1.57, 2.2, 0.26);
        b.box('legno', 5.4, 0.12, 0.5, 0, 2.42, 0.02); // ripiano interno
        for (const s of [-1, 1]) b.box('scuro', 0.18, 2.9, 0.18, s * 3.14, 1.77, 0.06); // montanti angolo
        b.box('scuro', 0.1, 1.9, 0.95, -3.22, 1.55, -1.7); // porta laterale
        b.box('accento', 0.08, 0.85, 0.85, 3.22, 2.15, -1.7); // finestrella laterale
        b.box('scuro', 0.06, 0.68, 0.68, 3.27, 2.15, -1.7);
      }
      if (d > 0) { // bottiglie generiche colorate sul ripiano
        const colori = ['accento', 'verde', 'paglia'];
        const n = d === 2 ? 7 : 5;
        for (let i = 0; i < n; i++)
          b.cyl(colori[i % 3], 0.07, 0.09, 0.42, 8, -2.25 + i * (4.5 / (n - 1)), 2.69, 0.05);
      }
      insegna(b, q, 0, 3.62, 0.18, 5.4, 'accento', 'paglia'); // insegna generica
      // tetto di paglia a padiglione molto sporgente
      b.cono('paglia', 6.1, 1.9, 4, 0, 4.55, -1.55, Math.PI / 4);
      b.box('paglia', 8.7, 0.22, 6.4, 0, 3.68, -1.55);
      if (d === 2) {
        b.sfera('paglia', 0.42, 0, 5.62, -1.55, 1, 0.75, 1, 10);
        for (let i = 0; i < 9; i++) // frangia di paglia sul bordo frontale
          b.box('paglia', 0.55, 0.34, 0.12, -3.9 + i * 0.98, 3.45, 1.62, 0, 0.18);
      }
      for (const x of [-4.35, 4.35]) { // pali del tetto
        if (d === 0) b.box('legno', 0.17, 3.55, 0.17, x, 1.95, 1.25);
        else b.cyl('legno', 0.11, 0.13, 3.55, seg(q, 12, 10, 7), x, 1.95, 1.25);
      }
      // sgabelli al bancone, sedute alternate petrolio/verde
      for (let i = 0; i < 4; i++) {
        const x = -2.4 + i * 1.6;
        b.cyl(i % 2 ? 'verde' : 'accento', 0.34, 0.34, 0.12, seg(q, 14, 10, 6), x, 0.98, 1.45);
        if (d === 0) b.box('legno', 0.14, 0.68, 0.14, x, 0.62, 1.45);
        else b.cyl('legno', 0.07, 0.09, 0.68, 8, x, 0.62, 1.45);
      }
      // tavolini con ombrellino a righe e sedie
      for (const x of [-3.9, 3.9]) {
        b.cyl('legno', 0.62, 0.62, 0.09, seg(q, 16, 12, 7), x, 1.02, 2.9);
        if (d === 0) {
          b.box('legno', 0.13, 0.72, 0.13, x, 0.66, 2.9);
          b.box('legno', 0.09, 2.3, 0.09, x, 2.1, 2.9);
        } else {
          b.cyl('legno', 0.06, 0.08, 0.72, 8, x, 0.66, 2.9);
          b.cyl('legno', 0.045, 0.045, 2.3, 7, x, 2.1, 2.9);
          b.sfera('accento', 0.1, x, 3.78, 2.9, 1, 0.85, 1, 8); // puntale ombrellino
        }
        b.cono('tela', 1.45, 0.62, seg(q, 16, 12, 7), x, 3.35, 2.9);
        if (d > 0) for (const dx of [-1.05, 1.05]) {
          b.box('legno', 0.55, 0.09, 0.55, x + dx, 0.62, 2.9);
          b.box('legno', 0.55, 0.62, 0.09, x + dx * 1.18, 0.95, 2.9, 0, 0, dx > 0 ? -0.12 : 0.12);
          for (const dz of [-0.22, 0.22]) b.box('legno', 0.07, 0.58, 0.07, x + dx, 0.33, 2.9 + dz);
        }
      }
      // fioriere verdi agli angoli frontali della pedana
      for (const s of [-1, 1]) {
        if (d === 0 && s > 0) continue;
        const x = s * 4.25;
        b.box('legno', 1.7, 0.46, 0.72, x, 0.55, 3.58);
        if (d === 2) for (let i = 0; i < 3; i++)
          b.sfera('verde', 0.4, x - 0.55 + i * 0.55, 0.95, 3.58, 1.15, 0.75, 0.9, 9);
        else b.box('verde', 1.58, 0.5, 0.62, x, 0.98, 3.58);
      }
      if (d > 0) { // menu generico a cavalletto, casse e barile
        b.push(3.62, 0.32, 1.28, -0.42);
        b.box('legno', 0.95, 1.35, 0.08, 0, 0.72, 0, 0, -0.16);
        b.box('scuro', 0.8, 1.18, 0.05, 0, 0.74, 0.05, 0, -0.16);
        b.box('accento', 0.62, 0.18, 0.06, 0, 1.16, 0.1, 0, -0.16); // titolo
        for (let i = 0; i < 4; i++)
          b.box('paglia', 0.58 - (i % 2) * 0.16, 0.07, 0.06, -0.04, 0.9 - i * 0.2, 0.1, 0, -0.16);
        b.box('legno', 0.95, 1.35, 0.08, 0, 0.72, -0.34, 0, 0.3); // retro cavalletto
        b.pop();
        b.box('legno', 1.05, 1.05, 1.05, -3.95, 0.85, -0.55, 0.22); // casse
        b.box('scuro', 1.1, 0.16, 1.1, -3.95, 0.85, -0.55, 0.22);
        if (d === 2) {
          b.box('legno', 0.82, 0.82, 0.82, -3.85, 1.78, -0.6, -0.14);
          b.box('scuro', 0.87, 0.13, 0.87, -3.85, 1.78, -0.6, -0.14);
        }
        b.cyl('legno', 0.44, 0.44, 1.05, seg(q, 14, 11, 8), 4.25, 0.85, -1.35); // barile
        b.toro('scuro', 0.46, 0.045, 4.25, 1.12, -1.35, Math.PI / 2, 0, 0, seg(q, 14, 11, 8));
        b.toro('scuro', 0.46, 0.045, 4.25, 0.58, -1.35, Math.PI / 2, 0, 0, seg(q, 14, 11, 8));
        // tavola da surf a righe appoggiata al chiosco
        const tavola = new THREE.Shape();
        tavola.moveTo(0, 0);
        tavola.bezierCurveTo(0.34, 0.25, 0.36, 1.5, 0, 2.35);
        tavola.bezierCurveTo(-0.36, 1.5, -0.34, 0.25, 0, 0);
        const gt = new THREE.ExtrudeGeometry(tavola, { depth: 0.07, bevelEnabled: false, curveSegments: seg(q, 12, 8, 5) });
        b.push(3.02, 0.32, 0.52, 0.55, -0.2); b.add(gt, 'tela'); b.pop();
        b.push(3.02, 0.32, 0.52, 0.55, -0.2);
        b.box('accento', 0.16, 1.85, 0.04, 0, 1.08, 0.09);
        b.pop();
      }
      if (d === 2) { // filo di lucine tra i pali frontali
        const punti = [];
        for (let i = 0; i <= 8; i++) {
          const t = i / 8;
          punti.push([-4.35 + t * 8.7, 3.52 - Math.sin(t * Math.PI) * 0.58, 1.32]);
        }
        for (let i = 0; i < 8; i++) {
          const [x0, y0] = punti[i], [x1, y1] = punti[i + 1];
          const len = Math.hypot(x1 - x0, y1 - y0);
          b.cyl('scuro', 0.022, 0.022, len, 5, (x0 + x1) / 2, (y0 + y1) / 2, 1.32, 0, 0, Math.PI / 2 - Math.atan2(y1 - y0, x1 - x0));
        }
        for (const [x, y] of punti) {
          b.box('scuro', 0.09, 0.14, 0.09, x, y - 0.08, 1.32); // portalampada
          b.sfera('paglia', 0.13, x, y - 0.27, 1.32, 1, 1.15, 1, 6); // lampadina calda
        }
        b.push(0, 0.32, 0); palma(b, 3.68, -3.18, 0.82); b.pop(); // palma in vaso
      }
      return b.build();
    },
  },
  // Ombrellone a righe con sdraio.
  ombrellone: {
    larghezza: 4.2, profondita: 3.6, altezza: 3.1,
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
      for (const x of [-0.44, 0.44]) b.box('legno', 0.08, 0.06, 0.85, x, 0.66, 0.05); // braccioli
      b.box('legno', 0.8, 0.07, 0.07, 0, 0.3, 0.82); // traversa poggiapiedi
      if (d === 2) b.box('accento', 0.56, 0.05, 0.7, 0, 0.95, -0.72, 0, -0.72); // asciugamano sullo schienale
      b.pop();
      // telo a terra a righe sotto la sdraio, con frange in media/alta
      b.push(0.45, 0, 0.35, -0.35);
      b.box('tela', 2.0, 0.05, 1.45, 0, 0.03, 0);
      if (d > 0) for (const s of [-1, 1]) b.box('accento', 0.16, 0.04, 1.45, s * 1.07, 0.03, 0);
      b.pop();
      // borsa da spiaggia verde con manico in legno
      b.push(-0.5, 0, 1.25, 0.4);
      b.box('verde', 0.58, 0.44, 0.3, 0, 0.24, 0);
      if (d > 0) {
        b.box('tela', 0.6, 0.14, 0.32, 0, 0.38, 0);
        b.toro('legno', 0.2, 0.035, 0, 0.48, 0, 0, 0, 0, 8, Math.PI);
      }
      b.pop();
      if (d > 0) { // libro sul telo
        b.box('bianco', 0.42, 0.06, 0.3, 0.0, 0.09, 0.78, 0.5);
        b.box('accento', 0.44, 0.03, 0.32, 0.0, 0.05, 0.78, 0.5);
      }
      if (d === 2) { // palla da spiaggia e secchiello con paletta
        b.sfera('bianco', 0.42, 1.24, 0.42, 1.05, 1, 1, 1, 14);
        b.toro('accento', 0.36, 0.07, 1.24, 0.42, 1.05, 0, 0.65, 0, 12);
        b.toro('tela', 0.37, 0.06, 1.24, 0.42, 1.05, Math.PI / 2, 0.65, 0, 12);
        b.cyl('accento', 0.3, 0.24, 0.42, 12, 0.55, 0.21, 1.28);
        b.toro('accento', 0.3, 0.035, 0.55, 0.45, 1.28, 0, 0, 0, 14, Math.PI);
        b.box('legno', 0.09, 0.42, 0.05, 0.88, 0.26, 0.72, 0.4, 0, 0.7); // paletta
        b.box('verde', 0.24, 0.2, 0.05, 1.02, 0.16, 0.78, 0.4, 0, 0.7);
      }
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
        for (const s of [-1, 1]) // fascia bianca lungo lo scafo
          b.box('cornice', 0.06, 0.24, len + 0.04, s * (w / 2 + 0.015), 0.86, (z0 + z1) / 2);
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
      }
      b.box('accento', 0.85, 0.5, 0.05, 0.45, 7.05, 0.75); // bandierina generica
      if (d > 0) b.box('cornice', 0.85, 0.17, 0.06, 0.45, 7.05, 0.75);
      if (d > 0) { // parabordi anche in media, con cima di sostegno
        for (const z of [-1.9, -0.2, 1.4]) {
          b.sfera('bianco', 0.17, 1.32, 0.82, z, 0.75, 1.25, 0.75, seg(q, 10, 8, 6));
          b.box('scuro', 0.04, 0.42, 0.04, 1.26, 1.12, z);
        }
        // lanterna di poppa su paletto
        b.cyl('legno', 0.045, 0.055, 0.95, 7, 0, 1.62, -3.02);
        b.box('cornice', 0.26, 0.34, 0.26, 0, 2.24, -3.02);
        b.cono('scuro', 0.27, 0.22, 7, 0, 2.52, -3.02);
        b.box('scuro', 0.3, 0.06, 0.3, 0, 2.05, -3.02);
        // cassa nel pozzetto con cinghia
        b.box('legno', 0.64, 0.56, 0.64, 0.48, 1.62, -1.58, 0.18);
        b.box('scuro', 0.68, 0.12, 0.68, 0.48, 1.62, -1.58, 0.18);
      }
      if (d === 2) { // salvagente, cuciture delle vele, cima d'ormeggio
        b.toro('accento', 0.34, 0.11, 1.02, 1.55, -1.6, 0, Math.PI / 2, 0, 16);
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.78;
          b.box('bianco', 0.14, 0.24, 0.24, 1.02, 1.55 + Math.cos(a) * 0.34, -1.6 + Math.sin(a) * 0.34, 0, a);
        }
        for (const t of [0.2, 0.42, 0.64, 0.84]) { // cuciture orizzontali randa
          const y = 2.0 + t * 5.15, len = 3.05 * (1 - t);
          for (const sx of [-0.085, 0.085])
            b.box('scuro', 0.025, 0.04, len, sx, y, 0.72 - len / 2);
        }
        for (const t of [0.3, 0.55, 0.8]) { // cuciture fiocco
          const y = 1.65 + t * 4.3, len = 2.35 * (1 - t);
          for (const sx of [-0.08, 0.08])
            b.box('scuro', 0.025, 0.04, len, sx, y, 0.8 + len / 2);
        }
        b.toro('scuro', 0.3, 0.09, -0.45, 1.28, 1.9, Math.PI / 2, 0, 0, 12); // cima arrotolata
        b.box('legno', 0.5, 0.42, 0.5, -0.5, 1.55, -2.2, -0.12); // seconda cassa
      }
      return b.build();
    },
  },
  // Banchina con bitte, cime, lampione, casse e salvagente.
  banchina: {
    larghezza: 13, profondita: 4.5, altezza: 5.4,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 13, 11, 5);
      b.box('pietra', 13, 0.75, 4.4, 0, 1.55, 0); // piano banchina
      b.box('legno', 13, 0.22, 0.5, 0, 1.98, 2.05); // bordo in legno
      for (let x = -6; x <= 6; x += d === 0 ? 4 : 2.4) // pali di fondazione
        b.cyl('legno', 0.19, 0.22, 2.0, seg(q, 10, 9, 5), x, 0.98, 1.95);
      if (d > 0) for (let x = -6; x <= 6; x += 2.4)
        b.cyl('legno', 0.17, 0.2, 1.9, seg(q, 10, 9, 6), x, 0.95, -1.95);
      // bitte in metallo con cima avvolta
      for (const x of [-5.2, -1.75, 1.75, 5.2]) {
        b.cyl('metallo', 0.17, 0.23, 0.62, s, x, 2.24, 1.72);
        b.cyl('metallo', 0.3, 0.3, 0.2, s, x, 2.6, 1.72);
        if (d > 0) b.toro('scuro', 0.24, 0.06, x, 2.38, 1.72, Math.PI / 2, 0, 0, seg(q, 12, 10, 5));
      }
      if (d > 0) { // cime tra le bitte, in catenaria approssimata
        const coppie = d === 2 ? [[-5.2, -1.75], [-1.75, 1.75]] : [[-1.75, 1.75]];
        for (const [xa, xb] of coppie) for (let i = 0; i < 7; i++) {
          const t = i / 6, x = xa + t * (xb - xa), y = 2.52 - Math.sin(t * Math.PI) * 0.42;
          b.cyl('scuro', 0.04, 0.04, 0.62, 5, x, y, 1.72, 0, 0, Math.PI / 2 - Math.cos(t * Math.PI) * 0.5);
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
          b.toro('metallo', 0.44, 0.045, x, 2.75, -1.35, Math.PI / 2, 0, 0, seg(q, 12, 10, 8));
          b.toro('metallo', 0.44, 0.045, x, 2.15, -1.35, Math.PI / 2, 0, 0, seg(q, 12, 10, 8));
        }
      }
      // salvagente su paletto
      b.cyl('legno', 0.07, 0.09, 1.7, seg(q, 8, 7, 5), 0.2, 2.78, -1.6);
      b.toro('accento', 0.42, 0.14, 0.2, 3.55, -1.6, 0, 0, 0, seg(q, 14, 11, 5));
      if (d > 0) for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.78;
        b.box('pietra', 0.3, 0.3, 0.3, 0.2 + Math.sin(a) * 0.42, 3.55 + Math.cos(a) * 0.42, -1.6, a);
      }
      // etichette generiche sulle casse
      b.box('vetro', 0.52, 0.36, 0.05, 4.95, 2.62, -0.72, 0.25);
      if (d > 0) {
        b.box('accento', 0.4, 0.3, 0.05, 4.72, 3.58, -0.9, -0.15);
        b.box('vetro', 0.34, 0.1, 0.06, 4.95, 2.62, -0.7, 0.25);
        // cartello generico sul retro della banchina
        b.cyl('legno', 0.06, 0.08, 1.9, 7, -1.35, 2.85, -1.72);
        b.box('accento', 1.25, 0.72, 0.09, -1.35, 3.62, -1.72);
        for (let i = 0; i < 3; i++) b.box('vetro', 0.24, 0.34, 0.05, -1.72 + i * 0.37, 3.62, -1.66);
        // rete da pesca arrotolata e gavitello, anche in media
        b.toro('scuro', 0.55, 0.16, -2.6, 2.12, -1.35, Math.PI / 2, 0, 0, seg(q, 14, 11, 8));
        b.sfera('accento', 0.3, -3.6, 2.2, -1.2, 1, 0.9, 1, seg(q, 12, 10, 8));
        b.box('vetro', 0.3, 0.14, 0.3, -3.6, 2.42, -1.2); // fascia del gavitello
      }
      if (d === 2) { // gabbiano fermo sulle casse, secchio e cima arrotolata
        b.push(4.55, 4.05, -1.3, 0.35);
        b.sfera('pietra', 0.34, 0, 0.38, 0, 0.85, 0.78, 1.3, 10); // corpo
        b.sfera('pietra', 0.19, 0, 0.72, 0.34, 1, 1, 1, 8); // testa
        b.cono('scuro', 0.07, 0.3, 6, 0, 0.68, 0.62, 0, Math.PI / 2); // becco
        for (const sgn of [-1, 1]) {
          b.box('pietra', 0.34, 0.07, 0.72, sgn * 0.3, 0.48, -0.08, 0, 0, sgn * -0.28); // ali
          b.box('scuro', 0.05, 0.05, 0.05, sgn * 0.13, 0.78, 0.46); // occhi
          b.cyl('scuro', 0.025, 0.025, 0.3, 5, sgn * 0.11, 0.05, 0.05); // zampe
        }
        b.box('pietra', 0.3, 0.06, 0.42, 0, 0.42, -0.52, 0, 0.35); // coda
        b.pop();
        b.cyl('metallo', 0.3, 0.24, 0.48, 11, -4.15, 2.16, 0.9); // secchio
        b.toro('scuro', 0.42, 0.11, 2.9, 2.03, 0.75, Math.PI / 2, 0, 0, 12); // cima arrotolata
      }
      return b.build();
    },
  },
};
