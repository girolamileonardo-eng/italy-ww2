// Boniland — citta' dell'intelligenza artificiale, moderna, a 800 m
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
    emissiveMap: op.emap ?? null,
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
  if (d > 0) b.box('accento', Math.min(w - 0.5, 2.6), 0.2, 0.26, 0, 0.24, prof - 0.2); // fioriera
  if (d === 2) {
    b.box(matSoletta, 0.18, 0.5, 0.7, -w / 2 + 0.35, -0.42, 0.35);
    b.box(matSoletta, 0.18, 0.5, 0.7, w / 2 - 0.35, -0.42, 0.35);
    const nf = Math.max(3, Math.round(w / 0.85));
    for (let i = 0; i < nf; i++)
      b.box('accento', 0.17, 0.17, 0.17, -w / 2 + 0.45 + (i * (w - 0.9)) / Math.max(1, nf - 1), 0.42, prof - 0.2, i * 0.7);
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
function bandiera(b, q, x, y, z, k = 'accento', kAsta = 'scuro', h = 3.6) {
  b.cyl(kAsta, 0.045, 0.06, h, 8, x, y + h / 2, z);
  b.box(k, 1.55, 0.92, 0.05, x + 0.82, y + h - 0.62, z);
  if (det(q) > 0) b.box('cornice', 1.55, 0.3, 0.06, x + 0.82, y + h - 0.62, z);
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

// ---- Materiali condivisi Boniland: vetro a griglia, metallo, luce fredda ----
// Texture vetro 512: gradiente verticale, celle con variazione deterministica,
// qualche finestra accesa ciano/bianca, fascia marcapiano scura a ogni riga,
// riflesso diagonale morbido. La stessa texture fa da emissiveMap: le celle
// chiare brillano appena, senza trasformare la torre in una lampada.
const texVetro = (base, luce, accesa) => texCanvas(512, 512, (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, luce); grad.addColorStop(0.45, base); grad.addColorStop(1, base);
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  const cw = w / 6, ch = h / 8;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) {
    const v = ((i * 37 + j * 61 + i * j * 7) % 11) / 10; // pseudo-casuale stabile
    g.globalAlpha = 0.35 + v * 0.5;
    g.fillStyle = v > 0.82 ? accesa : v > 0.55 ? luce : base;
    g.fillRect(i * cw + 3, j * ch + 3, cw - 6, ch - 14);
    g.globalAlpha = 0.5; g.fillStyle = '#16262f'; // marcapiano
    g.fillRect(i * cw + 3, (j + 1) * ch - 10, cw - 6, 7);
  }
  g.globalAlpha = 0.16; g.fillStyle = '#ffffff'; // riflesso diagonale
  g.beginPath(); g.moveTo(w * 0.08, h); g.lineTo(w * 0.52, 0); g.lineTo(w * 0.78, 0); g.lineTo(w * 0.34, h); g.closePath(); g.fill();
  g.globalAlpha = 0.1;
  g.beginPath(); g.moveTo(w * 0.62, h); g.lineTo(w * 0.98, 0); g.lineTo(w, 0); g.lineTo(w * 0.8, h); g.closePath(); g.fill();
  g.globalAlpha = 1; g.strokeStyle = 'rgba(16,30,42,0.9)'; g.lineWidth = 4;
  for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(i * cw, 0); g.lineTo(i * cw, h); g.stroke(); }
  for (let j = 0; j <= 8; j++) { g.beginPath(); g.moveTo(0, j * ch); g.lineTo(w, j * ch); g.stroke(); }
}, 3, 6);
const tVetro = texVetro('#4d7fa3', '#9fc9e2', '#d9f4ff');
const tVetro2 = texVetro('#3d857d', '#93cfc2', '#dcfff2');
const tVetro3 = texVetro('#55679f', '#a3b2dd', '#e8eeff');
const MATS = {
  vetro: mat(0x9fc6dd, { r: 0.12, m: 0.65, env: 1.05, map: tVetro, emap: tVetro, e: 0x274b5e, ei: 0.5 }),
  vetro2: mat(0xa8d8cf, { r: 0.11, m: 0.65, env: 1.05, map: tVetro2, emap: tVetro2, e: 0x1f4d46, ei: 0.5 }),
  vetro3: mat(0xb9c4e8, { r: 0.13, m: 0.6, env: 1.0, map: tVetro3, emap: tVetro3, e: 0x2c3860, ei: 0.5 }),
  metallo: mat(0x93a3b1, { r: 0.3, m: 0.85, env: 0.9 }),
  cornice: mat(0xe8edf1, { r: 0.55 }),
  bianco: mat(0xf6f9fb, { r: 0.38 }),
  scuro: mat(0x1f2c38, { r: 0.65, m: 0.25 }),
  accento: mat(0x19c8e8, { r: 0.25, e: 0x0b8fb2, ei: 1.15 }),
  verde: mat(0x3f9e57, { r: 0.95 }),
  legno: mat(0xa9743f, { r: 0.75 }),
  fiore: mat(0xe85d9e, { r: 0.6, e: 0x7d1f4c, ei: 0.45 }),
  solare: mat(0x1d3a63, { r: 0.16, m: 0.7, env: 1.1, e: 0x0c1e38, ei: 0.6 }),
};

// Ingresso torre: portale a doppia altezza con cornice luminosa, bussola
// girevole in vetro (media/alta), pensilina a costole su pilastri snelli,
// insegna generica, gradinata larga. Facciata +Z a z=zf.
function ingressoTorre(b, q, zf, w = 6) {
  const d = det(q);
  b.box('metallo', w + 0.7, 5.6, 0.35, 0, 2.8, zf - 0.08); // portale
  b.box('vetro', w - 0.5, 5.0, 0.14, 0, 2.5, zf + 0.1);
  b.box('accento', w + 0.95, 0.22, 0.2, 0, 5.72, zf + 0.02); // cornice luminosa
  if (d > 0) {
    b.box('accento', 0.18, 5.6, 0.2, -w / 2 - 0.42, 2.8, zf + 0.02);
    b.box('accento', 0.18, 5.6, 0.2, w / 2 + 0.42, 2.8, zf + 0.02);
  }
  if (d > 0) {
    for (let i = -2; i <= 2; i++) if (i !== 0)
      b.box('metallo', 0.11, 5.0, 0.1, i * (w / 5), 2.5, zf + 0.19); // montanti vetrata
    b.box('metallo', w - 0.5, 0.11, 0.1, 0, 3.55, zf + 0.19); // traverso
    // bussola girevole: cilindro vetrato con croce interna
    const s = seg(q, 18, 12, 8);
    b.cyl('vetro', 1.05, 1.05, 3.1, s, 0, 1.55, zf + 0.85);
    b.cyl('metallo', 1.14, 1.14, 0.16, s, 0, 3.18, zf + 0.85);
    if (d === 2) {
      b.box('metallo', 1.9, 2.9, 0.07, 0, 1.45, zf + 0.85);
      b.box('metallo', 0.07, 2.9, 1.9, 0, 1.45, zf + 0.85);
    }
  } else {
    b.box('metallo', 0.14, 3.4, 0.12, 0, 1.7, zf + 0.2); // montante centrale leggera
  }
  // pensilina a costole con bordo luminoso
  b.box('metallo', w + 2.2, 0.18, 2.9, 0, 5.05, zf + 1.35);
  b.box('accento', w + 2.2, 0.1, 0.12, 0, 4.98, zf + 2.82);
  if (d > 0) {
    const n = d === 2 ? 7 : 5;
    for (let i = 0; i < n; i++)
      b.box('metallo', 0.12, 0.3, 2.9, -w / 2 - 0.9 + (i * (w + 1.8)) / (n - 1), 5.28, zf + 1.35);
    for (const sx of [-1, 1]) {
      b.cyl('metallo', 0.08, 0.1, 4.95, 8, sx * (w / 2 + 0.85), 2.47, zf + 2.55);
      b.cyl('metallo', 0.2, 0.26, 0.22, 8, sx * (w / 2 + 0.85), 0.11, zf + 2.55);
    }
    insegna(b, q, 0, 6.45, zf + 0.15, Math.min(w, 6.4), 'metallo', 'accento');
  }
  b.box('cornice', w + 3.2, 0.22, 3.9, 0, 0.11, zf + 1.85); // gradinata
  if (d > 0) b.box('cornice', w + 4.2, 0.12, 4.7, 0, 0.06, zf + 2.2);
}

// Anello orizzontale economico: toro con pochi segmenti radiali (il helper
// toro() ne usa troppi per anelli grandi: centinaia di triangoli in piu').
function anello(b, k, R, t, x, y, z, tub = 24, rad = 5) {
  b.push(x, y, z, 0, Math.PI / 2);
  b.add(new THREE.TorusGeometry(R, t, rad, tub), k);
  b.pop();
}

// Siepe/albero/lampione da plaza in versione economica: stessa lettura
// visiva degli helper comuni ma con segmenti tarati sui limiti triangoli
// delle torri (siepe() e albero() in alta costano 700-1400 tri l'una).
function siepePlaza(b, q, x, z, w) {
  const d = det(q);
  b.box('cornice', w, 0.5, 0.85, x, 0.25, z);
  const n = d === 2 ? 5 : 4;
  for (let i = 0; i < n; i++)
    b.sfera('verde', 0.46, x - w / 2 + ((i + 0.5) * w) / n, 0.78, z, 1.25, 0.78, 0.95, seg(q, 9, 7, 6));
}
function alberoPlaza(b, q, x, z, scala = 1) {
  const d = det(q);
  b.cyl('metallo', 0.09 * scala, 0.14 * scala, 1.7 * scala, 7, x, 0.85 * scala, z);
  b.sfera('verde', 0.95 * scala, x, 2.35 * scala, z, 1, 1.08, 1, seg(q, 10, 7, 6));
  if (d > 0) {
    b.sfera('verde', 0.6 * scala, x + 0.6 * scala, 1.95 * scala, z + 0.16 * scala, 1, 1, 1, seg(q, 8, 6, 6));
    if (d === 2) b.sfera('verde', 0.52 * scala, x - 0.56 * scala, 2.05 * scala, z - 0.14 * scala, 1, 1, 1, 8);
  }
}
function lampionePlaza(b, q, x, z, h = 4.2) {
  b.cyl('metallo', 0.15, 0.21, 0.5, 8, x, 0.25, z);
  b.cyl('metallo', 0.055, 0.075, h - 0.4, 7, x, 0.4 + (h - 0.4) / 2, z);
  b.sfera('accento', 0.21, x, h + 0.05, z, 1, 1.15, 1, seg(q, 10, 8, 6));
  b.cono('metallo', 0.34, 0.3, 8, x, h + 0.38, z);
}

// Panchina integrata da plaza: seduta in pietra chiara, fianchi metallici.
// Materiali cornice/metallo: non aggiunge mesh alle torri.
function panchinaPlaza(b, q, x, z, ry = 0) {
  const d = det(q);
  b.push(x, 0, z, ry);
  b.box('cornice', 2.6, 0.16, 0.62, 0, 0.48, 0);
  if (d > 0) b.box('cornice', 2.6, 0.42, 0.12, 0, 0.82, -0.3, 0, -0.14);
  for (const sx of [-1.05, 1.05]) b.box('metallo', 0.12, 0.44, 0.55, sx, 0.22, 0);
  if (d === 2) b.box('accento', 2.6, 0.07, 0.07, 0, 0.34, 0.32);
  b.pop();
}

// Plaza d'ingresso: pavimentazione, guida luminosa centrale, siepi, alberi,
// lampioni e panchine ai lati del percorso. z0 = filo facciata, si sviluppa
// verso +Z per prof metri. In leggera tutto e' semplificato a volumi pieni.
function plaza(b, q, z0, larg, prof = 6.5) {
  const d = det(q), zc = z0 + prof / 2;
  b.box('cornice', larg, 0.18, prof, 0, 0.09, zc);
  b.box('accento', 0.28, 0.06, prof - 0.6, -1.7, 0.2, zc); // guide luminose
  b.box('accento', 0.28, 0.06, prof - 0.6, 1.7, 0.2, zc);
  if (d === 0) {
    for (const sx of [-1, 1])
      b.box('verde', larg / 2 - 2.6, 0.75, 1.0, sx * (larg / 4 + 1.1), 0.55, z0 + prof - 0.9);
    return;
  }
  for (const sx of [-1, 1]) {
    siepePlaza(b, q, sx * (larg / 4 + 1.2), z0 + prof - 1.0, larg / 2 - 3.2);
    alberoPlaza(b, q, sx * (larg / 2 - 1.7), z0 + 1.9, 1.25);
    lampionePlaza(b, q, sx * 2.6, z0 + prof - 0.7, 4.2);
    panchinaPlaza(b, q, sx * (larg / 2 - 2.2), z0 + prof - 2.6, sx * -Math.PI / 2);
    if (d === 2) {
      alberoPlaza(b, q, sx * (larg / 2 - 1.7), z0 + prof - 2.4, 1.0);
      for (let i = 0; i < 3; i++) { // dissuasori con banda luminosa
        b.cyl('metallo', 0.11, 0.13, 0.75, 10, sx * (2.6 + i * 2.4), 0.55, z0 + prof - 0.35);
        b.cyl('accento', 0.12, 0.12, 0.1, 10, sx * (2.6 + i * 2.4), 0.78, z0 + prof - 0.35);
      }
    }
  }
}

// Campo di pannelli solari inclinati su supporti, a quota base y.
// kPannello va scelto tra i materiali gia' usati dal modello (max 6 mesh).
function pannelliSolari(b, q, x, y, z, colonne, righe, kPannello, ry = 0) {
  const d = det(q);
  if (d === 0) { // leggera: un solo piano inclinato
    b.push(x, y, z, ry);
    b.box(kPannello, colonne * 1.9, 0.12, righe * 1.5, 0, 0.55, 0, 0, -0.42);
    b.box('metallo', colonne * 1.9, 0.5, 0.18, 0, 0.25, -righe * 0.55);
    b.pop();
    return;
  }
  b.push(x, y, z, ry);
  for (let r = 0; r < righe; r++) for (let c = 0; c < colonne; c++) {
    const px = (c - (colonne - 1) / 2) * 1.95, pz = (r - (righe - 1) / 2) * 1.85;
    b.box(kPannello, 1.8, 0.09, 1.45, px, 0.62, pz, 0, -0.42);
    b.box('metallo', 0.09, 0.55, 0.09, px - 0.7, 0.27, pz - 0.45);
    b.box('metallo', 0.09, 0.3, 0.09, px + 0.7, 0.15, pz + 0.45);
    if (d === 2) b.box('metallo', 1.8, 0.05, 0.08, px, 0.68, pz, 0, -0.42);
  }
  b.pop();
}

// Scalinata larga dal bordo del podio/deck d'ingresso (quota topY, fronte
// a zFronte) giu' verso la plaza: tre gradini con filo luminoso.
function scalinata(b, q, zFronte, larg, topY) {
  for (let i = 0; i < 3; i++) {
    const h = (topY * (3 - i)) / 4;
    b.box('cornice', larg, h, 0.72, 0, h / 2, zFronte + 0.36 + i * 0.72);
    if (det(q) > 0) b.box('accento', larg, 0.07, 0.1, 0, h - 0.04, zFronte + 0.68 + i * 0.72);
  }
}

// Ringhiera rettangolare perimetrale a quota base y su rettangolo w x dep
// centrato in (cx,cz): corrimano + pali (fitti in alta, radi in media).
function ringhiera(b, q, cx, y, cz, w, dep, k = 'metallo') {
  const d = det(q);
  if (d === 0) return;
  b.box(k, w, 0.08, 0.08, cx, y + 1.0, cz + dep / 2);
  b.box(k, w, 0.08, 0.08, cx, y + 1.0, cz - dep / 2);
  b.box(k, 0.08, 0.08, dep, cx - w / 2, y + 1.0, cz);
  b.box(k, 0.08, 0.08, dep, cx + w / 2, y + 1.0, cz);
  const passo = d === 2 ? 2.3 : 5.0;
  const nx = Math.max(2, Math.round(w / passo)), nz = Math.max(2, Math.round(dep / passo));
  for (let i = 0; i <= nx; i++) {
    const x = cx - w / 2 + (i * w) / nx;
    b.box(k, 0.06, 1.0, 0.06, x, y + 0.5, cz + dep / 2);
    b.box(k, 0.06, 1.0, 0.06, x, y + 0.5, cz - dep / 2);
  }
  for (let i = 1; i < nz; i++) {
    const z = cz - dep / 2 + (i * dep) / nz;
    b.box(k, 0.06, 1.0, 0.06, cx - w / 2, y + 0.5, z);
    b.box(k, 0.06, 1.0, 0.06, cx + w / 2, y + 0.5, z);
  }
}

export const MODELLI = {
  // 1) Rastremato: tre tronchi di piramide a base quadrata che si stringono,
  // pinne d'angolo che seguono la rastremazione, montanti di facciata,
  // fasce di piano a ogni qualita', corona con elisuperficie generica,
  // campo solare e antenna. Plaza d'ingresso con siepi, alberi e lampioni.
  grattacielo_rastremato: {
    larghezza: 24.44, profondita: 30.82, altezza: 90.69,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('cornice', 24, 1.2, 24, 0, 0.6, 0); // podio
      b.box('metallo', 24.4, 0.35, 24.4, 0, 1.35, 0); // bordo podio
      const tratti = [[11.5, 10.2, 28, 1.2], [10.2, 8.9, 28, 29.2], [8.9, 7.4, 24, 57.2]];
      const semilato = y => 11.5 - (y - 1.2) * (4.1 / 80); // rastremazione continua
      for (const [rb, rt, h, y0] of tratti)
        b.cyl('vetro', rt * Math.SQRT2, rb * Math.SQRT2, h, 4, 0, y0 + h / 2, 0, Math.PI / 4);
      // fasce di piano che seguono la rastremazione (anche in leggera)
      const passo = d === 2 ? 4 : d === 1 ? 7 : 13.3;
      for (let y = 1.2 + passo; y < 80.5; y += passo) {
        const w = semilato(y) * 2 + 0.34;
        b.box('metallo', w, d === 0 ? 0.42 : 0.3, w, 0, y, 0);
      }
      // giunti luminosi tra i tre tronchi
      for (const y of [29.2, 57.2]) {
        const w = semilato(y) * 2 + 0.5;
        b.box('accento', w, 0.3, w, 0, y, 0);
      }
      // pinne d'angolo: lame radiali inclinate come le facce
      const incl = Math.atan(4.1 / 80);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        b.push(sx * 9.45, 41.2, sz * 9.45, Math.atan2(sx, sz));
        if (d === 2) { // tre segmenti con collari luminosi ai giunti
          for (const [y0, h] of [[1.2, 28], [29.2, 28], [57.2, 24]]) {
            const ym = y0 + h / 2, off = (semilato(ym) - 9.45) * Math.SQRT2;
            b.box('metallo', 0.42, h + 0.4, 1.5, 0, ym - 41.2, off + 0.35, 0, -incl);
          }
          b.box('accento', 0.5, 0.34, 1.6, 0, 29.2 - 41.2, (semilato(29.2) - 9.45) * Math.SQRT2 + 0.35, 0, -incl);
          b.box('accento', 0.5, 0.34, 1.6, 0, 57.2 - 41.2, (semilato(57.2) - 9.45) * Math.SQRT2 + 0.35, 0, -incl);
        } else {
          b.box('metallo', d === 0 ? 0.55 : 0.42, 80.6, 1.4, 0, 0, 0.32, 0, -incl);
        }
        b.pop();
      }
      // montanti verticali di facciata, tratto per tratto
      const nMont = d === 2 ? 5 : d === 1 ? 3 : 1;
      for (const [rb, rt, h, y0] of tratti) {
        const ym = y0 + h / 2, semi = semilato(ym);
        for (let f = 0; f < 4; f++) {
          b.push(0, 0, 0, (f * Math.PI) / 2);
          for (let i = 0; i < nMont; i++) {
            const fx = nMont === 1 ? 0 : -0.72 + (i * 1.44) / (nMont - 1);
            if (f === 0 && y0 < 2 && Math.abs(fx) < 0.3) continue; // sopra l'ingresso
            b.box('metallo', 0.3, h - 0.6, 0.42, fx * semi, ym, semi + 0.08, 0, -incl);
          }
          b.pop();
        }
      }
      // corona tecnica: parapetto, elisuperficie, solare, volume tecnico
      b.box('accento', 15.9, 0.35, 15.9, 0, 81.3, 0);
      b.box('metallo', 15.6, 1.3, 15.6, 0, 82.1, 0);
      b.box('cornice', 14.6, 0.28, 14.6, 0, 82.9, 0);
      const sEli = seg(q, 28, 20, 12);
      b.cyl('metallo', 4.6, 4.6, 0.18, sEli, -2.6, 83.12, -1.8); // elisuperficie generica
      if (d > 0) {
        anello(b, 'accento', 4.05, 0.09, -2.6, 83.24, -1.8, seg(q, 32, 24, 16), 5);
        b.box('cornice', 0.42, 0.08, 2.5, -3.45, 83.24, -1.8); // H generica
        b.box('cornice', 0.42, 0.08, 2.5, -1.75, 83.24, -1.8);
        b.box('cornice', 1.7, 0.08, 0.42, -2.6, 83.24, -1.8);
      }
      pannelliSolari(b, q, 4.6, 83.05, 3.4, 2, 2, 'solare', -0.5);
      b.box('metallo', 3.4, 1.9, 2.6, 5.2, 84.0, -4.6); // volume tecnico
      if (d > 0) {
        b.box('accento', 3.5, 0.22, 2.7, 5.2, 84.55, -4.6);
        for (let i = 0; i < 3; i++) b.box('metallo', 0.5, 1.1, 0.14, 4.3 + i * 0.9, 83.9, -3.24);
      }
      ringhiera(b, q, 0, 83.05, 0, 14.2, 14.2);
      // antenna d'angolo con faro
      b.cyl('metallo', 0.09, 0.18, 7.2, 6, 6.4, 86.6, 6.4);
      b.sfera('accento', 0.34, 6.4, 90.35, 6.4, 1, 1, 1, seg(q, 12, 9, 7));
      if (d === 2) { b.box('metallo', 1.7, 0.09, 0.09, 6.4, 88.6, 6.4); b.box('metallo', 0.09, 0.09, 1.3, 6.4, 87.5, 6.4); }
      b.push(0, 1.2, 0); // ingresso a quota podio
      ingressoTorre(b, q, 11.35, 7);
      b.pop();
      scalinata(b, q, 15.15, 8, 1.42);
      plaza(b, q, 12.0, 22, 6.6);
      return b.build();
    },
  },
  // 2) A gradoni: quattro volumi arretrati, terrazze giardino con ringhiere,
  // alberi, pergola e panchine, montanti e fasce di piano su ogni volume,
  // copertura con campo solare, volume tecnico e piccola turbina eolica.
  grattacielo_gradoni: {
    larghezza: 26.78, profondita: 29.39, altezza: 71.17,
    crea(q) {
      const b = new B(), d = det(q);
      const gradoni = [[26, 22, 18, 0], [21, 18, 16, 18], [16, 14.5, 16, 34], [11, 11, 14, 50]];
      gradoni.forEach(([w, dep, h, y0], i) => {
        const cz = -i * 1.1, zf = cz + dep / 2;
        b.box(i % 2 ? 'vetro2' : 'vetro', w, h, dep, 0, y0 + h / 2, cz);
        b.box('cornice', w + 0.7, 0.55, dep + 0.7, 0, y0 + h + 0.27, cz); // soletta terrazza
        b.box('accento', w + 0.78, 0.16, dep + 0.78, 0, y0 + h - 0.12, cz); // filo luminoso
        // fasce di piano perimetrali (anche in leggera, semplificate)
        const passo = d === 2 ? 4 : d === 1 ? 8 : 9;
        for (let y = y0 + passo; y < y0 + h - 0.5; y += passo)
          b.box('metallo', w + 0.3, d === 0 ? 0.4 : 0.28, dep + 0.3, 0, y, cz);
        // montanti verticali sul fronte e sui fianchi
        const nMont = d === 2 ? Math.round(w / 2.6) : d === 1 ? Math.round(w / 4.4) : 2;
        for (let k = 0; k < nMont; k++) {
          const x = nMont === 2 ? (k ? 1 : -1) * (w / 2 - 0.25) : -w / 2 + 0.6 + (k * (w - 1.2)) / (nMont - 1);
          if (i === 0 && Math.abs(x) < 4.6) continue; // portale d'ingresso
          b.box('metallo', 0.34, h - 0.4, 0.4, x, y0 + h / 2, zf + 0.06);
        }
        if (d > 0) for (const sx of [-1, 1]) {
          const nF = d === 2 ? 4 : 2;
          for (let k = 0; k < nF; k++)
            b.box('metallo', 0.4, h - 0.4, 0.34, sx * (w / 2 + 0.06), y0 + h / 2, cz - dep / 2 + 1 + (k * (dep - 2)) / (nF - 1));
        }
        if (i < 3) { // terrazza giardino sul bordo libero
          const yt = y0 + h + 0.55;
          b.box('verde', w - 1.4, 0.55, 1.7, 0, yt + 0.27, zf - 0.55);
          b.box('verde', 1.5, 0.55, dep - 2, -w / 2 + 0.95, yt + 0.27, cz);
          b.box('verde', 1.5, 0.55, dep - 2, w / 2 - 0.95, yt + 0.27, cz);
          if (d === 0) {
            b.box('verde', 1.3, 1.6, 1.3, -w / 2 + 1.6, yt + 1.1, zf - 0.7);
            b.box('verde', 1.3, 1.6, 1.3, w / 2 - 1.6, yt + 1.1, zf - 0.7);
          } else {
            const nC = d === 2 ? Math.round(w / 3.1) : Math.round(w / 4.6);
            for (let k = 0; k < nC; k++) {
              const x = -w / 2 + 1.2 + (k * (w - 2.4)) / Math.max(1, nC - 1);
              b.sfera('verde', 0.58, x, yt + 0.85, zf - 0.55, 1.15, 0.78, 1, seg(q, 9, 6, 6));
              if (d === 2 && k % 2 === 0)
                b.sfera('accento', 0.14, x + 0.4, yt + 1.18, zf - 0.35, 1, 0.8, 1, 6); // fiori luminosi
            }
            ringhiera(b, q, 0, yt, cz, w + 0.3, dep + 0.3);
            b.push(0, yt, 0); // alberi di terrazza sollevati a quota soletta
            alberoPlaza(b, q, -w / 2 + 1.8, zf - 0.8, 0.95);
            if (d === 2 && i === 0) alberoPlaza(b, q, w / 2 - 1.8, zf - 0.8, 0.8);
            b.pop();
          }
        }
      });
      // pergola sulla prima terrazza (media/alta)
      if (d > 0) {
        const yt = 18.55;
        for (const sx of [-1, 1]) for (const z of [10.5, 8.7])
          b.box('metallo', 0.16, 2.6, 0.16, sx * 6.2, yt + 1.3, z);
        const nTravi = d === 2 ? 9 : 5;
        for (let k = 0; k < nTravi; k++)
          b.box('metallo', 0.14, 0.14, 2.7, -6.2 + (k * 12.4) / (nTravi - 1), yt + 2.68, 9.6);
        b.box('verde', 12.8, 0.28, 1.0, 0, yt + 2.85, 10.25);
        b.push(0, yt, 0);
        panchinaPlaza(b, q, -3.4, 9.35); panchinaPlaza(b, q, 3.4, 9.35);
        b.pop();
      }
      // copertura: solare, volume tecnico, turbina, antenna
      b.box('accento', 11.4, 0.3, 11.4, 0, 63.85, -3.3);
      pannelliSolari(b, q, -2.4, 64.55, -5.6, 3, 1, 'vetro');
      b.box('metallo', 4.2, 2.3, 3.4, 2.6, 65.7, -4.4); // volume tecnico
      if (d > 0) {
        b.box('accento', 4.3, 0.22, 3.5, 2.6, 66.45, -4.4);
        for (let k = 0; k < 3; k++) b.box('vetro2', 0.7, 1.2, 0.12, 1.4 + k * 1.2, 65.5, -2.64);
      }
      ringhiera(b, q, 0, 64.55, -3.3, 10.6, 10.6);
      // piccola turbina eolica generica
      b.cyl('metallo', 0.09, 0.15, 4.6, 8, -3.6, 66.85, -1.2);
      b.sfera('metallo', 0.3, -3.6, 69.15, -1.2, 1, 1, 1.5, seg(q, 12, 9, 7));
      const nPale = d === 0 ? 2 : 3;
      for (let k = 0; k < nPale; k++) {
        const a = (k * 2 * Math.PI) / 3 + 0.5;
        b.box('cornice', 0.34, 2.1, 0.07, -3.6 + Math.sin(a) * 1.15, 69.15 + Math.cos(a) * 1.15, -0.72, 0, 0, -a);
      }
      b.sfera('accento', 0.2, -3.6, 69.15, -0.68, 1, 1, 1, seg(q, 10, 8, 6));
      ingressoTorre(b, q, 11, 8);
      plaza(b, q, 11.4, 24, 6.6);
      return b.build();
    },
  },
  // 3) Elicoidale: piani quadrati ruotati progressivamente (twist a segmenti)
  // con montanti d'angolo che disegnano l'elica, solette di piano a ogni
  // qualita', bande luminose che salgono ruotando, corona ruotata con
  // solare e antenna. Podio circolare a gradini e plaza sul fronte.
  grattacielo_elicoidale: {
    larghezza: 26.0, profondita: 29.6, altezza: 81.97,
    crea(q) {
      const b = new B(), d = det(q);
      const n = seg(q, 18, 13, 7), H = 72, w = 17, hs = H / n;
      b.cyl('cornice', 12.3, 13.0, 0.7, seg(q, 28, 20, 10), 0, 0.35, 0); // gradino podio
      b.cyl('cornice', 11.3, 12.0, 0.8, seg(q, 28, 20, 10), 0, 1.05, 0);
      anello(b, 'accento', 11.65, 0.09, 0, 1.42, 0, seg(q, 36, 26, 14), 4);
      for (let i = 0; i < n; i++) {
        const y0 = 1.45 + i * hs, ang = (i / (n - 1)) * 0.85;
        b.box('vetro3', w, hs + 0.06, w, 0, y0 + hs / 2, 0, ang);
        // soletta di piano ruotata col segmento (anche in leggera)
        b.box(i % 4 === 3 ? 'accento' : 'metallo', w + 0.5, d === 0 ? 0.4 : 0.3, w + 0.5, 0, y0 + hs, 0, ang);
        // montanti d'angolo: quattro lame che seguono la torsione
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const lx = sx * (w / 2 + 0.1), lz = sz * (w / 2 + 0.1);
          const x = lx * Math.cos(ang) + lz * Math.sin(ang);
          const z = -lx * Math.sin(ang) + lz * Math.cos(ang);
          b.box('metallo', 0.55, hs + 0.35, 0.55, x, y0 + hs / 2, z, ang + Math.PI / 4);
        }
        // montanti di facciata (fronte/retro ruotati col segmento)
        if (d > 0) {
          const nMont = d === 2 ? 5 : 3;
          for (const faccia of [0, Math.PI]) {
            b.push(0, 0, 0, ang + faccia);
            for (let k = 0; k < nMont; k++) {
              const x = -w / 2 + 1.6 + (k * (w - 3.2)) / (nMont - 1);
              if (i === 0 && faccia === 0 && Math.abs(x) < 3.4) continue;
              b.box('metallo', 0.28, hs - 0.5, 0.36, x, y0 + hs / 2, w / 2 + 0.05);
            }
            b.pop();
          }
        }
      }
      // corona ruotata come l'ultimo segmento
      b.push(0, 0, 0, 0.85);
      b.box('accento', 12.6, 0.35, 12.6, 0, 73.65, 0);
      b.box('metallo', 12, 2.3, 12, 0, 74.9, 0);
      b.box('cornice', 11.2, 0.26, 11.2, 0, 76.15, 0);
      pannelliSolari(b, q, -2.2, 76.3, -2.4, 3, 2, 'vetro3', 0.4);
      b.box('metallo', 3.0, 1.7, 2.4, 3.6, 77.1, 3.2); // volume tecnico
      if (d > 0) b.box('accento', 3.1, 0.2, 2.5, 3.6, 77.7, 3.2);
      ringhiera(b, q, 0, 76.3, 0, 10.8, 10.8);
      if (d === 0) b.box('metallo', 0.16, 5.2, 0.16, -4.4, 78.9, 4.4);
      else b.cyl('metallo', 0.08, 0.16, 5.2, 6, -4.4, 78.9, 4.4);
      b.sfera('accento', 0.32, -4.4, 81.65, 4.4, 1, 1, 1, seg(q, 12, 9, 5));
      if (d === 2) b.box('metallo', 1.5, 0.09, 0.09, -4.4, 80.2, 4.4);
      b.pop();
      b.push(0, 1.45, 0);
      ingressoTorre(b, q, 8.55, 6);
      b.pop();
      scalinata(b, q, 12.35, 7.5, 1.67);
      plaza(b, q, 10.2, 21, 6.4);
      return b.build();
    },
  },
  // 4) Ad aletta a V: due ali vetrate angolate con pinne di estremita',
  // montanti e fasce di piano, ponti vetrati verso la spina centrale,
  // coperture con solare e fari di punta, plaza con vasca riflettente.
  grattacielo_aletta: {
    larghezza: 33.32, profondita: 26.6, altezza: 77.35,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('cornice', 30, 1.2, 20, 0, 0.6, 0);
      b.box('metallo', 30.4, 0.32, 20.4, 0, 1.32, 0);
      for (const s of [-1, 1]) {
        b.push(s * 7.6, 0, 0.8, s * -0.42);
        b.box('vetro', 15, 66, 7.5, 0, 34.2, 0);
        // fasce di piano (anche in leggera)
        for (let y = 9.45; y < 66; y += d === 2 ? 5.5 : d === 1 ? 11 : 16.5)
          b.box('metallo', 15.4, d === 0 ? 0.42 : 0.3, 7.9, 0, y, 0);
        // montanti verticali sul fronte dell'ala
        const nMont = d === 2 ? 7 : d === 1 ? 4 : 2;
        for (let k = 0; k < nMont; k++) {
          const x = nMont === 2 ? (k ? 1 : -1) * 6.8 : -6.6 + (k * 13.2) / (nMont - 1);
          b.box('metallo', 0.34, 65, 0.42, x, 34.2, 3.82);
          if (d === 2) b.box('metallo', 0.34, 65, 0.42, x, 34.2, -3.82);
        }
        // pinna di estremita' e filo luminoso sul bordo esterno
        b.box('metallo', 0.5, 68.5, 8.6, s * 7.75, 35.4, 0);
        b.box('accento', 0.24, 64, 0.24, s * 7.75, 34.2, 4.42);
        // copertura ala: parapetto, solare, faro di punta
        b.box('metallo', 15.6, 1.1, 8.1, 0, 67.75, 0);
        b.box('accento', 15.7, 0.24, 8.2, 0, 67.15, 0);
        pannelliSolari(b, q, -s * 2.2, 68.3, 0, 4, 2, 'vetro2', s * 0.42);
        b.sfera('accento', 0.34, s * 7.75, 70.1, 0, 1, 1, 1, seg(q, 12, 9, 7));
        if (d > 0) b.cyl('metallo', 0.07, 0.1, 1.1, 6, s * 7.75, 69.5, 0);
        ringhiera(b, q, 0, 68.3, 0, 15.0, 7.6);
        b.pop();
        // ponti vetrati ala-spina
        const ponti = d === 2 ? [18, 34, 50] : d === 1 ? [26, 46] : [36];
        for (const y of ponti) {
          b.push(s * 4.4, y, 1.6, s * -0.42);
          b.box('vetro2', 6.4, 2.6, 3.2, 0, 0, 0);
          b.box('metallo', 6.6, 0.3, 3.5, 0, 1.45, 0);
          b.box('accento', 6.6, 0.18, 0.18, 0, -1.4, 1.66);
          b.pop();
        }
      }
      // spina centrale piu' alta, con fasce e lama luminosa
      b.box('vetro2', 5.5, 70, 9, 0, 36.2, -1.5);
      for (let y = 12; y < 70; y += d === 2 ? 7 : d === 1 ? 14 : 23)
        b.box('metallo', 5.85, d === 0 ? 0.4 : 0.28, 9.35, 0, y, -1.5);
      b.box('accento', 0.5, 64, 0.5, 0, 35.2, 3.15); // lama luminosa frontale
      if (d > 0) {
        b.box('accento', 0.24, 58, 0.24, -2.85, 33, 3.05);
        b.box('accento', 0.24, 58, 0.24, 2.85, 33, 3.05);
      }
      b.box('metallo', 6.4, 1.3, 9.8, 0, 71.85, -1.5);
      b.box('accento', 6.5, 0.26, 9.9, 0, 71.1, -1.5);
      b.box('metallo', 3.2, 1.8, 4.5, 0, 73.4, -3.4); // volume tecnico spina
      b.cyl('metallo', 0.08, 0.15, 4.6, 6, 0, 74.6, 0.8);
      b.sfera('accento', 0.3, 0, 77.05, 0.8, 1, 1, 1, seg(q, 12, 9, 7));
      b.push(0, 1.2, 0);
      ingressoTorre(b, q, 5.6, 5);
      b.pop();
      scalinata(b, q, 10.2, 7, 1.32);
      plaza(b, q, 9.8, 27, 6.6);
      // vasca riflettente ai lati del percorso (media/alta)
      if (d > 0) for (const sx of [-1, 1]) {
        b.box('cornice', 6.4, 0.5, 3.4, sx * 7.4, 0.42, 12.6);
        b.box('vetro2', 5.9, 0.14, 2.9, sx * 7.4, 0.66, 12.6);
        if (d === 2) for (let k = -1; k <= 1; k++) {
          b.cyl('metallo', 0.06, 0.08, 0.8, 8, sx * 7.4 + k * 1.9, 1.05, 12.6);
          b.sfera('accento', 0.16, sx * 7.4 + k * 1.9, 1.55, 12.6, 1, 1.25, 1, 9);
        }
      }
      return b.build();
    },
  },
  // 5) Cilindrico: fusto tondo con costole verticali radiali, anelli di
  // piano a ogni qualita', terrazze anulari verdi, cupola a costole con
  // lanterna, anello solare in copertura e plaza sul fronte.
  grattacielo_cilindrico: {
    larghezza: 23.67, profondita: 29.5, altezza: 79.85,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 30, 20, 10);
      b.cyl('cornice', 11.2, 11.9, 0.75, s, 0, 0.37, 0); // podio a gradini
      b.cyl('cornice', 10.7, 11.3, 0.75, s, 0, 1.1, 0);
      anello(b, 'accento', 11.0, 0.09, 0, 1.5, 0, seg(q, 36, 26, 12), 4);
      b.cyl('vetro2', 9.2, 10, 64, s, 0, 33.45, 0);
      // anelli di piano (anche in leggera)
      const anelli = d === 2 ? 13 : d === 1 ? 8 : 4;
      for (let i = 1; i <= anelli; i++) {
        const y = 1.45 + (i * 64) / (anelli + 0.6);
        const r = 10 - ((y - 1.45) / 64) * 0.8 + 0.24;
        b.cyl(i === Math.round(anelli / 2) ? 'accento' : 'metallo', r, r, d === 0 ? 0.5 : 0.36, seg(q, 24, 16, 10), 0, y, 0);
      }
      // costole verticali radiali, inclinate come il fusto; quella frontale
      // e' la striscia luminosa che segna l'ingresso
      const nCostole = d === 2 ? 24 : d === 1 ? 16 : 8;
      const incl = Math.atan(0.8 / 64);
      for (let k = 0; k < nCostole; k++) {
        const a = (k / nCostole) * Math.PI * 2;
        b.push(0, 0, 0, a);
        b.box(k === 0 ? 'accento' : 'metallo', k === 0 ? 0.55 : 0.34, 63.5, 0.55, 0, 33.45, 9.72, 0, -incl);
        b.pop();
      }
      // terrazze anulari verdi con ringhiera (media/alta)
      if (d > 0) for (const y of d === 2 ? [22.5, 43.5] : [33]) {
        const r = 10 - ((y - 1.45) / 64) * 0.8;
        b.cyl('cornice', r + 1.15, r + 1.3, 0.42, s, 0, y, 0);
        anello(b, 'verde', r + 0.72, 0.34, 0, y + 0.42, 0, seg(q, 30, 22, 12), 5);
        anello(b, 'metallo', r + 1.12, 0.06, 0, y + 1.25, 0, seg(q, 30, 22, 12), 4);
        if (d === 2) for (let k = 0; k < 18; k++) {
          const a = (k / 18) * Math.PI * 2;
          b.box('metallo', 0.07, 1.05, 0.07, Math.sin(a) * (r + 1.12), y + 0.72, Math.cos(a) * (r + 1.12));
        }
      }
      // sommita': rastremazione, anello solare, cupola a costole, lanterna
      b.cyl('metallo', 6.6, 9.2, 4.4, s, 0, 67.65, 0);
      b.cyl('accento', 9.35, 9.35, 0.34, s, 0, 65.62, 0);
      if (d > 0) for (let k = 0; k < (d === 2 ? 10 : 6); k++) {
        const a = (k / (d === 2 ? 10 : 6)) * Math.PI * 2 + 0.3;
        b.push(Math.sin(a) * 7.9, 68.6, Math.cos(a) * 7.9, a);
        b.box('vetro', 2.4, 0.1, 1.7, 0, 0.35, 0, 0, -0.5); // pannello solare radiale
        b.box('metallo', 0.1, 0.7, 0.1, -0.9, 0, -0.5);
        b.box('metallo', 0.1, 0.35, 0.1, 0.9, -0.15, 0.5);
        b.pop();
      }
      b.sfera('vetro', 6.5, 0, 69.9, 0, 1, 0.56, 1, seg(q, 22, 16, 10)); // cupola
      if (d > 0) {
        const nC = d === 2 ? 12 : 8;
        for (let k = 0; k < nC; k++) {
          const a = (k / nC) * Math.PI * 2;
          b.push(0, 69.9, 0, a);
          b.box('metallo', 0.26, 0.3, 2.9, 0, 3.65, 2.0, 0, 0.18); // costola cupola, 2 segmenti
          b.box('metallo', 0.26, 0.3, 3.3, 0, 2.45, 4.75, 0, 0.61);
          b.pop();
        }
        anello(b, 'accento', 5.1, 0.1, 0, 71.55, 0, seg(q, 28, 20, 12), 5);
      }
      b.cyl('vetro', 1.15, 1.35, 1.7, seg(q, 16, 12, 9), 0, 74.15, 0); // lanterna
      b.cono('metallo', 1.65, 1.15, seg(q, 16, 12, 9), 0, 75.55, 0);
      b.cyl('metallo', 0.07, 0.13, 3.6, 6, 0, 77.6, 0);
      b.sfera('accento', 0.3, 0, 79.55, 0, 1, 1, 1, seg(q, 12, 9, 5));
      b.push(0, 1.47, 0);
      ingressoTorre(b, q, 9.75, 6.5);
      b.pop();
      scalinata(b, q, 13.55, 8, 1.69);
      plaza(b, q, 11.2, 21, 6.4);
      return b.build();
    },
  },
  // Pensilina del tram: banchina con percorso tattile, tetto curvo in vetro
  // con costole metalliche, vetrate laterali e posteriore, panca a doghe con
  // divisori, pannello orari, cartelli leggibili e striscia luminosa sotto
  // il tetto. Facciata (lato binario) verso +Z.
  pensilina_tram: {
    larghezza: 12.5, profondita: 3.94, altezza: 3.58,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('cornice', 12, 0.35, 3.6, 0, 0.17, 0); // banchina
      b.box('metallo', 12, 0.12, 0.18, 0, 0.3, 1.78); // bordo banchina
      b.box('accento', 12, 0.07, 0.3, 0, 0.38, 1.42); // linea di sicurezza
      // percorso tattile: fascia chiara con borchie in rilievo
      b.box('bianco', 11.6, 0.05, 0.42, 0, 0.37, 0.95);
      if (d > 0) {
        const nB = d === 2 ? 24 : 14;
        for (let i = 0; i < nB; i++) for (const dz of [-0.11, 0.11]) {
          const x = -5.5 + (i * 11) / (nB - 1);
          if (d === 2) b.cyl('metallo', 0.045, 0.055, 0.045, 6, x, 0.42, 0.95 + dz);
          else b.box('metallo', 0.09, 0.045, 0.09, x, 0.42, 0.95 + dz);
        }
      }
      if (d === 2) for (let i = 0; i < 10; i++) // griglia di scolo sul retro
        b.box('metallo', 0.7, 0.04, 0.12, -5 + i * 1.1, 0.37, -1.55);
      // colonne con piastra di base e controventi
      for (const x of [-5.2, -1.75, 1.75, 5.2]) {
        b.cyl('metallo', 0.09, 0.1, 2.75, seg(q, 12, 10, 6), x, 1.72, -1.25);
        if (d > 0) b.cyl('metallo', 0.2, 0.24, 0.12, seg(q, 12, 10, 6), x, 0.41, -1.25);
        if (d === 2) b.box('metallo', 0.07, 1.5, 0.07, x, 2.75, -0.85, 0, 0.62);
      }
      // tetto curvo: settore di cilindro aperto + costole che lo seguono
      b.push(0, 1.0, 0, 0, 0, Math.PI / 2);
      b.add(new THREE.CylinderGeometry(2.4, 2.4, 12.4, seg(q, 24, 16, 9), 1, true, 0.7, 1.74), 'vetro');
      b.pop();
      const nCostole = d === 2 ? 7 : d === 1 ? 5 : 3;
      const nSeg = d === 2 ? 7 : d === 1 ? 5 : 2;
      for (let c = 0; c < nCostole; c++) {
        const x = -6.05 + (c * 12.1) / (nCostole - 1);
        for (let k = 0; k < nSeg; k++) {
          const th = 0.78 + ((k + 0.5) * 1.58) / nSeg;
          b.box('metallo', 0.11, 0.14, 1.58 * 2.42 / nSeg + 0.06,
            x, 1.0 + 2.44 * Math.sin(th), 2.44 * Math.cos(th), 0, -th - Math.PI / 2);
        }
      }
      b.box('metallo', 12.5, 0.18, 0.26, 0, 2.58, 1.84); // travi di bordo
      b.box('metallo', 12.5, 0.18, 0.26, 0, 2.58, -1.84);
      b.box('accento', 11.8, 0.09, 0.16, 0, 3.3, 0); // striscia luminosa sotto tetto
      if (d === 2) for (let i = 0; i < 6; i++)
        b.sfera('accento', 0.09, -5 + i * 2, 3.18, 0, 1, 0.7, 1, 9); // faretti
      // vetrata posteriore con montanti e pannello orari generico
      b.box('vetro', 11.4, 1.95, 0.06, 0, 1.5, -1.52);
      b.box('metallo', 11.5, 0.12, 0.12, 0, 2.52, -1.52);
      if (d > 0) for (const x of [-3.8, 0, 3.8])
        b.box('metallo', 0.1, 1.95, 0.1, x, 1.5, -1.5);
      if (d > 0) {
        b.box('bianco', 1.25, 1.6, 0.09, -4.5, 1.72, -1.44);
        b.box('accento', 1.25, 0.34, 0.1, -4.5, 2.35, -1.44);
        const nRighe = d === 2 ? 5 : 3;
        for (let i = 0; i < nRighe; i++)
          b.box('metallo', 0.95 - (i % 2) * 0.25, 0.08, 0.1, -4.5, 1.98 - i * 0.24, -1.44);
        // mappa di linea generica: percorso luminoso con fermate
        b.box('bianco', 1.25, 1.6, 0.09, 4.5, 1.72, -1.44);
        b.box('accento', 0.14, 1.25, 0.1, 4.28, 1.68, -1.44, 0, 0, 0.32);
        if (d === 2) for (let i = 0; i < 4; i++)
          b.sfera('metallo', 0.075, 4.08 + i * 0.14, 1.18 + i * 0.34, -1.42, 1, 1, 0.5, 8);
      }
      // vetrate laterali con telaio
      for (const sx of [-1, 1]) {
        b.box('vetro', 0.06, 1.95, 2.5, sx * 5.95, 1.5, -0.35);
        b.box('metallo', 0.12, 2.15, 0.12, sx * 5.95, 1.5, 0.92);
        if (d > 0) b.box('metallo', 0.12, 0.12, 2.6, sx * 5.95, 2.52, -0.35);
        if (d === 2) b.box('accento', 0.08, 0.14, 2.5, sx * 5.95, 1.85, -0.35);
      }
      // panca a doghe con schienale e divisori bracciolo
      const nDoghe = d === 2 ? 4 : 3;
      for (let i = 0; i < nDoghe; i++)
        b.box('legno', 6.4, 0.09, 0.13, 0, 0.88, -1.18 + i * (0.52 / nDoghe));
      if (d > 0) for (let i = 0; i < (d === 2 ? 3 : 2); i++)
        b.box('legno', 6.4, 0.15, 0.07, 0, 1.18 + i * 0.24, -1.32 - i * 0.045, 0, -0.18);
      for (const x of d === 0 ? [-2.9, 2.9] : [-2.9, 0, 2.9]) b.box('metallo', 0.14, 0.55, 0.55, x, 0.62, -0.95);
      const nDiv = d === 2 ? 3 : d === 1 ? 2 : 0;
      for (let i = 0; i < nDiv; i++) {
        const x = nDiv === 1 ? 0 : -2.15 + (i * 4.3) / (nDiv - 1);
        b.box('metallo', 0.08, 0.42, 0.08, x, 1.12, -0.72);
        b.box('legno', 0.1, 0.07, 0.62, x, 1.36, -0.98);
      }
      // cartello sospeso bifacciale sotto il tetto (media/alta)
      if (d > 0) {
        b.box('metallo', 0.07, 0.55, 0.07, -3.4, 3.05, 0.9);
        b.box('accento', 1.7, 0.62, 0.09, -3.4, 2.48, 0.9);
        b.box('bianco', 1.35, 0.2, 0.11, -3.4, 2.58, 0.9);
        b.box('bianco', 0.9, 0.14, 0.11, -3.4, 2.32, 0.9);
      }
      // palina con cartello generico leggibile: pannello, T stilizzata, banda
      b.cyl('metallo', 0.06, 0.07, 3.3, seg(q, 10, 8, 6), 5.75, 1.65, 1.25);
      if (d > 0) b.cyl('metallo', 0.16, 0.2, 0.14, 10, 5.75, 0.07, 1.25);
      b.box('accento', 1.0, 1.05, 0.09, 5.75, 3.05, 1.25);
      b.box('bianco', 0.72, 0.2, 0.11, 5.75, 3.32, 1.25); // barra della T
      b.box('bianco', 0.2, 0.55, 0.11, 5.75, 2.98, 1.25); // asta della T
      if (d > 0) b.box('bianco', 0.6, 0.13, 0.11, 5.75, 2.66, 1.25);
      if (d === 2) for (const sx of [-1, 1]) { // dissuasori agli estremi
        b.cyl('metallo', 0.1, 0.12, 0.8, 10, sx * 5.7, 0.4, 1.55);
        b.cyl('accento', 0.11, 0.11, 0.12, 10, sx * 5.7, 0.66, 1.55);
      }
      return b.build();
    },
  },
  // Robot di servizio: corpo ovoidale, visiera espressiva con occhi, sorriso
  // e guance, dischi-orecchia, schermo sul petto con barre e cuore, zaino,
  // braccia articolate con mani a pinza (alta), base con ruote e luci.
  robot_servizio: {
    larghezza: 1.56, profondita: 1.13, altezza: 2.27,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 18, 13, 6);
      // base mobile: gonna, ruote laterali, paraurti e luce frontale
      b.cyl('scuro', 0.36, 0.43, 0.3, s, 0, 0.17, 0);
      if (d > 0) anello(b, 'accento', 0.4, 0.035, 0, 0.34, 0, seg(q, 20, 16, 10), 5);
      else b.cyl('accento', 0.42, 0.44, 0.07, 6, 0, 0.3, 0);
      for (const lato of [-1, 1]) {
        b.cyl('scuro', 0.17, 0.17, 0.11, seg(q, 16, 12, 6), lato * 0.42, 0.17, 0, 0, 0, Math.PI / 2);
        if (d > 0) b.cyl('metallo', 0.08, 0.08, 0.13, seg(q, 12, 9, 6), lato * 0.42, 0.17, 0, 0, 0, Math.PI / 2);
      }
      if (d > 0) b.box('metallo', 0.62, 0.14, 0.1, 0, 0.16, 0.42); // paraurti
      if (d > 0) b.box('accento', 0.4, 0.07, 0.06, 0, 0.3, 0.44); // luce frontale
      // corpo e zaino
      b.sfera('bianco', 0.42, 0, 0.88, 0, 1, 1.25, 0.88, s);
      b.box('bianco', 0.52, 0.66, 0.24, 0, 0.95, -0.42); // zaino
      if (d > 0) b.box('accento', 0.54, 0.12, 0.26, 0, 1.18, -0.42);
      if (d === 2) for (let i = 0; i < 3; i++)
        b.box('metallo', 0.34, 0.06, 0.05, 0, 0.82 + i * 0.14, -0.55); // griglia zaino
      // schermo sul petto con barre di stato e cuore
      if (d > 0) b.box('scuro', 0.48, 0.4, 0.07, 0, 0.95, 0.35);
      b.box('accento', 0.4, 0.32, 0.06, 0, 0.95, 0.38);
      const nBarre = d === 2 ? 3 : d === 1 ? 2 : 1;
      for (let i = 0; i < nBarre; i++)
        b.box('bianco', 0.26 - i * 0.06, 0.055, 0.05, -0.05 + i * 0.03, 1.04 - i * 0.11, 0.41);
      if (d > 0) cuore(b, q, 0.13, 0.86, 0.4, 0.16, 'bianco');
      if (d === 2) b.box('fiore', 0.12, 0.12, 0.05, -0.3, 0.68, 0.33, 0.6); // distintivo
      // collo e testa
      if (d > 0) anello(b, 'metallo', 0.2, 0.055, 0, 1.36, 0, seg(q, 18, 14, 10), 5);
      b.sfera('bianco', 0.31, 0, 1.58, 0, 1.1, 0.94, 0.96, s);
      b.sfera('scuro', 0.25, 0, 1.59, 0.1, 1.06, 0.74, 0.82, s); // visiera
      b.sfera('accento', 0.058, -0.105, 1.63, 0.31, 1, 1.55, 0.5, seg(q, 10, 8, 4)); // occhi
      b.sfera('accento', 0.058, 0.105, 1.63, 0.31, 1, 1.55, 0.5, seg(q, 10, 8, 4));
      if (d > 0) {
        b.box('accento', 0.11, 0.035, 0.04, 0, 1.47, 0.325); // sorriso
        b.box('accento', 0.07, 0.035, 0.04, -0.085, 1.5, 0.315, 0, 0, 0.55);
        b.box('accento', 0.07, 0.035, 0.04, 0.085, 1.5, 0.315, 0, 0, -0.55);
        b.sfera('fiore', 0.055, -0.2, 1.5, 0.26, 1, 0.75, 0.45, seg(q, 9, 7, 5)); // guance
        b.sfera('fiore', 0.055, 0.2, 1.5, 0.26, 1, 0.75, 0.45, seg(q, 9, 7, 5));
      }
      for (const lato of [-1, 1]) { // dischi-orecchia con centro luminoso
        b.cyl('metallo', 0.13, 0.13, 0.09, seg(q, 16, 12, 6), lato * 0.36, 1.58, 0, 0, 0, Math.PI / 2);
        if (d > 0) b.cyl('accento', 0.06, 0.06, 0.11, seg(q, 12, 9, 6), lato * 0.37, 1.58, 0, 0, 0, Math.PI / 2);
      }
      // antenna con sfera luminosa
      if (d === 0) b.box('metallo', 0.05, 0.22, 0.05, 0.17, 1.95, 0);
      else {
        b.cyl('metallo', 0.022, 0.03, 0.36, 6, 0.17, 2.0, 0);
        b.sfera('accento', 0.055, 0.17, 2.21, 0, 1, 1, 1, seg(q, 10, 8, 6));
      }
      for (const lato of [-1, 1]) { // braccia articolate
        if (d === 0) b.box('metallo', 0.17, 0.17, 0.17, lato * 0.43, 1.16, 0);
        else b.sfera('metallo', 0.115, lato * 0.43, 1.16, 0, 1, 1, 1, seg(q, 14, 10, 6));
        b.cyl('bianco', 0.075, 0.088, 0.46, seg(q, 12, 9, 5), lato * 0.54, 0.92, 0.04, 0, 0.22, lato * 0.32);
        if (d > 0) b.sfera('metallo', 0.09, lato * 0.62, 0.68, 0.1, 1, 1, 1, seg(q, 12, 9, 6)); // gomito
        b.cyl('bianco', 0.065, 0.075, 0.34, seg(q, 12, 9, 5), lato * 0.64, 0.5, 0.16, 0, 0.45, lato * 0.18);
        if (d === 2) { // mano a pinza: palmo e due dita curve approssimate
          b.sfera('metallo', 0.085, lato * 0.67, 0.34, 0.24, 1, 0.85, 1, 12);
          b.cono('metallo', 0.045, 0.2, 8, lato * 0.62, 0.22, 0.3, 0, 0.5, lato * 0.5);
          b.cono('metallo', 0.045, 0.2, 8, lato * 0.73, 0.22, 0.3, 0, 0.5, lato * -0.5);
        } else if (d === 1) {
          b.sfera('metallo', 0.09, lato * 0.67, 0.33, 0.24, 1, 0.9, 1, 9);
        } else {
          b.box('metallo', 0.15, 0.15, 0.15, lato * 0.67, 0.33, 0.24);
        }
      }
      return b.build();
    },
  },
  // Panchina moderna: doghe in legno con fronte a cascata, fianchi curvi
  // approssimati a segmenti, braccioli in legno su supporti metallici,
  // divisore centrale, bulloni a vista (alta) e targhetta generica.
  panchina: {
    larghezza: 2.2, profondita: 0.96, altezza: 1.19,
    crea(q) {
      const b = new B(), d = det(q);
      // seduta a doghe con ultima doga frontale inclinata a cascata
      const doghe = d === 2 ? 5 : d === 1 ? 4 : 3;
      for (let i = 0; i < doghe; i++)
        b.box('legno', 2.2, 0.055, 0.105, 0, 0.47, -0.26 + i * (0.52 / doghe));
      b.box('legno', 2.2, 0.05, 0.14, 0, 0.42, 0.31, 0, 0.55);
      // schienale a doghe con inclinazione crescente (profilo curvo)
      const nSch = d === 2 ? 4 : d === 1 ? 3 : 2;
      for (let i = 0; i < nSch; i++)
        b.box('legno', 2.2, 0.13, 0.045, 0, 0.66 + i * 0.155, -0.335 - i * 0.038, 0, -0.13 - i * 0.07);
      // fianchi curvi: piede, gamba inclinata, montante schienale, bracciolo
      for (const x of [-1.02, 1.02]) {
        b.box('metallo', 0.09, 0.09, 0.78, x, 0.07, 0.02); // piede
        b.box('scuro', 0.13, 0.05, 0.2, x, 0.025, 0.34); // piedini
        b.box('scuro', 0.13, 0.05, 0.2, x, 0.025, -0.3);
        b.box('metallo', 0.09, 0.52, 0.11, x, 0.3, 0.24, 0, 0.28); // gamba frontale inclinata
        b.box('metallo', 0.09, 0.5, 0.11, x, 0.3, -0.24, 0, -0.18); // gamba posteriore
        b.box('metallo', 0.09, 0.72, 0.1, x, 0.78, -0.4, 0, -0.2); // montante schienale
        if (d > 0) {
          b.box('metallo', 0.08, 0.34, 0.08, x, 0.58, 0.18, 0, 0.35); // supporto bracciolo
          b.box('legno', 0.13, 0.06, 0.66, x, 0.72, -0.05); // bracciolo in legno
          b.box('legno', 0.13, 0.06, 0.2, x, 0.69, 0.32, 0, 0.5); // punta bracciolo curva
        }
      }
      // traversa sotto seduta e divisore centrale
      if (d > 0) b.box('metallo', 1.95, 0.07, 0.07, 0, 0.4, 0.05);
      if (d > 0) {
        b.box('metallo', 0.07, 0.3, 0.07, 0, 0.62, 0.14, 0, 0.3);
        b.box('legno', 0.11, 0.06, 0.58, 0, 0.79, -0.08);
        b.box('metallo', 0.07, 0.34, 0.07, 0, 0.63, -0.3, 0, -0.2);
      }
      if (d === 2) {
        // bulloni a vista sulle doghe, in corrispondenza dei fianchi
        for (const x of [-1.02, 1.02]) {
          for (let i = 0; i < doghe; i++)
            b.cyl('scuro', 0.028, 0.028, 0.03, 8, x, 0.51, -0.26 + i * (0.52 / doghe));
          for (let i = 0; i < nSch; i++)
            b.cyl('scuro', 0.028, 0.028, 0.03, 8, x, 0.66 + i * 0.155, -0.3 - i * 0.038, 0, Math.PI / 2 - 0.13 - i * 0.07);
        }
        b.box('accento', 0.42, 0.11, 0.03, 0, 0.97, -0.415, 0, -0.34); // targhetta generica
      }
      return b.build();
    },
  },
  // Aiuola: bordo in pietra a blocchi, cespugli, fiori di tre colori,
  // ciuffi d'erba, alberello ricco a sinistra e fontanella a destra.
  aiuola: {
    larghezza: 4.98, profondita: 2.43, altezza: 3.99,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('scuro', 4.5, 0.42, 2.15, 0, 0.21, 0); // cassone / terra
      b.box('scuro', 4.25, 0.14, 1.9, 0, 0.47, 0);
      // bordo in pietra: blocchi segmentati (lunghi in leggera)
      if (d === 0) {
        b.box('cornice', 4.85, 0.52, 0.3, 0, 0.26, 1.02);
        b.box('cornice', 4.85, 0.52, 0.3, 0, 0.26, -1.02);
        b.box('cornice', 0.3, 0.52, 1.75, -2.28, 0.26, 0);
        b.box('cornice', 0.3, 0.52, 1.75, 2.28, 0.26, 0);
      } else {
        const nB = d === 2 ? 9 : 6;
        for (let i = 0; i < nB; i++) {
          const x = -2.16 + (i * 4.32) / (nB - 1);
          b.box('cornice', 0.5, 0.52, 0.3, x, 0.26, 1.02, (i % 2 ? 0.03 : -0.03));
          b.box('cornice', 0.5, 0.52, 0.3, x, 0.26, -1.02, (i % 2 ? -0.03 : 0.03));
        }
        const nL = d === 2 ? 4 : 3;
        for (let i = 0; i < nL; i++) {
          const z = -0.72 + (i * 1.44) / (nL - 1);
          b.box('cornice', 0.3, 0.52, 0.5, -2.28, 0.26, z);
          b.box('cornice', 0.3, 0.52, 0.5, 2.28, 0.26, z);
        }
        if (d === 2) for (const sx of [-1, 1]) for (const sz of [-1, 1])
          b.sfera('cornice', 0.21, sx * 2.28, 0.62, sz * 1.02, 1, 0.85, 1, 10); // sfere d'angolo
      }
      // cespugli in due file, lasciando spazio ad albero e fontanella
      const posti = d === 2
        ? [[-2.0, 0.58], [-1.15, 0.62], [-0.3, 0.58], [0.55, 0.62], [2.0, 0.58],
           [-2.0, -0.62], [-0.35, -0.6], [0.5, -0.64], [1.35, -0.6], [2.05, -0.58]]
        : d === 1
          ? [[-1.9, 0.6], [-0.7, 0.62], [0.5, 0.6], [1.95, 0.58], [-1.2, -0.62], [0.1, -0.6], [1.7, -0.62]]
          : [[-1.85, 0.6], [-0.35, 0.62], [0.75, -0.62], [1.95, -0.6]];
      for (const [x, z] of posti)
        b.sfera('verde', 0.4, x, 0.8, z, 1.18, 0.78, 1, seg(q, 9, 7, 6));
      // fiori di tre colori su steli (cubetti in leggera)
      const colori = ['fiore', 'accento', 'cornice'];
      const nFiori = d === 2 ? 20 : d === 1 ? 11 : 4;
      for (let i = 0; i < nFiori; i++) {
        const x = -2.05 + ((i * 53) % 41) / 10;
        const z = (i % 2 ? 0.66 : -0.68) + ((i * 29) % 10) / 60;
        if (Math.abs(x - 1.5) < 0.75 && Math.abs(z) < 0.9) continue; // fontanella
        if (d === 0) b.box(colori[i % 3], 0.16, 0.16, 0.16, x, 1.02, z, i * 0.7);
        else {
          if (d === 2) b.cyl('verde', 0.02, 0.025, 0.34, 5, x, 0.88, z);
          b.sfera(colori[i % 3], 0.1, x, d === 2 ? 1.1 : 1.04, z, 1, 0.82, 1, seg(q, 7, 6, 5));
        }
      }
      if (d === 2) for (let i = 0; i < 16; i++) { // ciuffi d'erba
        const x = -2.1 + ((i * 41) % 42) / 10, z = i % 2 ? 0.3 : -0.32;
        if (Math.abs(x - 1.5) < 0.8) continue;
        b.cono('verde', 0.11, 0.42, 6, x, 0.72, z);
      }
      // alberello a sinistra: tronco con rami e chioma a piu' sfere
      const tx = -1.35;
      b.cyl('legno', 0.07, 0.13, 1.85, seg(q, 10, 8, 6), tx, 1.4, -0.1);
      if (d > 0) {
        b.cyl('legno', 0.04, 0.06, 0.85, 7, tx + 0.3, 2.15, -0.05, 0, 0, -0.7);
        b.cyl('legno', 0.04, 0.06, 0.8, 7, tx - 0.28, 2.2, -0.16, 0, 0.3, 0.65);
        b.cyl('cornice', 0.34, 0.4, 0.22, seg(q, 14, 10, 7), tx, 0.6, -0.1); // anello alla base
      }
      b.sfera('verde', 0.88, tx, 2.95, -0.1, 1, 1.06, 1, seg(q, 13, 10, 7));
      if (d > 0) {
        b.sfera('verde', 0.56, tx + 0.66, 2.55, 0.08, 1, 1, 1, seg(q, 12, 9, 7));
        b.sfera('verde', 0.52, tx - 0.6, 2.65, -0.28, 1, 1, 1, seg(q, 12, 9, 7));
      }
      if (d === 2) {
        b.sfera('verde', 0.44, tx + 0.15, 3.55, -0.32, 1, 1, 1, 11);
        for (let i = 0; i < 7; i++) // frutti/fiori nella chioma
          b.sfera(i % 2 ? 'fiore' : 'accento', 0.09,
            tx + Math.sin(i * 2.4) * 0.78, 2.75 + ((i * 37) % 10) / 14, -0.1 + Math.cos(i * 2.4) * 0.72,
            1, 1, 1, 7);
      }
      // fontanella a destra: vasca, acqua luminosa, colonna e coppa
      const fx = 1.5, sF = seg(q, 16, 12, 8);
      b.cyl('cornice', 0.78, 0.88, 0.52, sF, fx, 0.72, 0);
      b.cyl('accento', 0.68, 0.68, 0.09, sF, fx, 0.96, 0); // acqua
      b.cyl('cornice', 0.13, 0.2, 0.85, seg(q, 12, 9, 6), fx, 1.35, 0);
      if (d > 0) {
        b.cyl('cornice', 0.42, 0.2, 0.24, sF, fx, 1.86, 0); // coppa superiore
        b.cyl('accento', 0.36, 0.36, 0.07, sF, fx, 1.97, 0);
        b.sfera('accento', 0.13, fx, 2.18, 0, 1, 1.35, 1, seg(q, 10, 8, 6)); // zampillo
        if (d === 2) for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2 + 0.4;
          b.box('accento', 0.06, 0.72, 0.06, fx + Math.sin(a) * 0.5, 1.55, Math.cos(a) * 0.5, 0, Math.cos(a) * 0.35, -Math.sin(a) * 0.35);
        }
      } else {
        b.sfera('accento', 0.14, fx, 1.92, 0, 1, 1.3, 1, 7);
      }
      return b.build();
    },
  },
};
