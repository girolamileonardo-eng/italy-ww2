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
  const d = det(q), kc = op.cornice || 'cornice';
  b.push(x, y, z, ry);
  if (d === 0) {
    b.box(kc, w + 0.18, h + 0.18, 0.12, 0, 0, 0);
    b.box(op.vetro || 'vetro', w, h, 0.05, 0, 0, 0.015);
  } else {
    b.box(op.sfondo || 'scuro', w + 0.14, h + 0.14, 0.1, 0, 0, -0.02);
    b.box(op.vetro || 'vetro', w, h, 0.04, 0, 0, 0.0);
    const t = 0.09;
    b.box(kc, w + 2 * t, t, 0.12, 0, h / 2 + t / 2, 0.02);
    b.box(kc, w + 2 * t, t, 0.12, 0, -h / 2 - t / 2, 0.02);
    b.box(kc, t, h, 0.12, -w / 2 - t / 2, 0, 0.02);
    b.box(kc, t, h, 0.12, w / 2 + t / 2, 0, 0.02);
    b.box(kc, w + 0.34, 0.09, 0.24, 0, -h / 2 - 0.13, 0.05); // davanzale
    b.box(kc, 0.06, h, 0.05, 0, 0, 0.03); // montante verticale
    if (d === 2) {
      b.box(kc, w, 0.06, 0.05, 0, h * 0.12, 0.03);
      b.box(kc, w + 0.52, 0.16, 0.3, 0, h / 2 + 0.24, 0.06); // architrave
      b.box(kc, w * 0.16, h * 0.92, 0.02, -w * 0.2, 0, 0.035, 0, 0, 0.5); // riflesso
    }
    if (op.persiane && d === 2) {
      const kp = op.persiane;
      b.box(kp, w * 0.52, h + 0.1, 0.05, -w / 2 - w * 0.3, 0, 0.04);
      b.box(kp, w * 0.52, h + 0.1, 0.05, w / 2 + w * 0.3, 0, 0.04);
      if (op.cuore) { // cuore intagliato generico sulle persiane
        cuore(b, q, -w / 2 - w * 0.3, 0.05, 0.07, 0.2, op.cuore);
        cuore(b, q, w / 2 + w * 0.3, 0.05, 0.07, 0.2, op.cuore);
      }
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
    const passo = d === 2 ? 0.44 : 0.95;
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
  if (d > 0) b.box('neve', w, 0.07, 0.16, 0, alt + 0.07, prof - 0.04); // neve sul corrimano
  if (d === 2) {
    b.box(matSoletta, 0.18, 0.5, 0.7, -w / 2 + 0.35, -0.42, 0.35);
    b.box(matSoletta, 0.18, 0.5, 0.7, w / 2 - 0.35, -0.42, 0.35);
    const nf = Math.max(3, Math.round(w / 1.15));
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
  const d = det(q), s = seg(q, 12, 9, 5);
  if (d > 0) b.cyl(kPalo, 0.16, 0.22, 0.5, s, x, 0.25, z);
  b.cyl(kPalo, 0.055, 0.075, h - 0.4, s, x, 0.4 + (h - 0.4) / 2, z);
  b.sfera(kLuce, 0.21, x, h + 0.05, z, 1, 1.15, 1, s);
  b.cono(kPalo, 0.34, 0.3, s, x, h + 0.38, z);
  if (d === 2) b.sfera(kPalo, 0.07, x, h + 0.58, z, 1, 1, 1, 8);
}
// Insegna generica senza marchi: pannello e barre che suggeriscono scritte.
function insegna(b, q, x, y, z, w, k = 'accento', kBarre = 'cornice', ry = 0, rx = 0) {
  const d = det(q);
  b.push(x, y, z, ry, rx);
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
// Bandiera generica su asta, base a y. ry orienta il drappo (0 = +X).
function bandiera(b, q, x, y, z, k = 'accento', kAsta = 'scuro', h = 3.6, ry = 0, kStriscia = 'cornice') {
  b.push(x, y, z, ry);
  b.cyl(kAsta, 0.045, 0.06, h, 8, 0, h / 2, 0);
  b.box(k, 1.55, 0.92, 0.05, 0.82, h - 0.62, 0);
  if (det(q) > 0) b.box(kStriscia, 1.55, 0.3, 0.06, 0.82, h - 0.62, 0);
  if (det(q) === 2) b.sfera(k, 0.1, 0, h + 0.1, 0, 1, 1, 1, 6);
  b.pop();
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

// ---- Helper locali Leolandia: neve, ghiaccio, legna, sci ----
// Fila di ghiaccioli appesi a quota y, da (x0,z0) a (x1,z1), lunghezze varie.
function ghiaccioli(b, q, x0, z0, x1, z1, y, n) {
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const lung = 0.34 + 0.3 * Math.abs(Math.sin(i * 2.39 + x0));
    b.cono('neve', 0.055, lung, 4, x0 + (x1 - x0) * t, y - lung / 2, z0 + (z1 - z0) * t, 0, Math.PI);
  }
}
// Cumulo di neve schiacciato alla base (centro x,z, raggio r).
function cumulo(b, q, x, z, r = 1.0, y = 0, s = 0) {
  b.sfera('neve', r, x, y + r * 0.42, z, 1, 0.42, 0.85, s || seg(q, 10, 8, 6));
}
// Lanterna a muro: staffa, cappello, vetro caldo. (x,y,z) sul muro, ry normale.
function lanterna(b, q, x, y, z, ry = 0, k = 'scuro') {
  const d = det(q), s = seg(q, 9, 8, 6);
  b.push(x, y, z, ry);
  if (d > 0) b.box(k, 0.07, 0.07, 0.42, 0, 0.34, 0.2); // staffa
  b.cono(k, 0.3, 0.24, s, 0, 0.3, 0.38);
  b.cyl('vetro', 0.17, 0.2, 0.42, s, 0, 0.0, 0.38);
  if (d > 0) b.cyl(k, 0.22, 0.16, 0.09, s, 0, -0.26, 0.38);
  if (d === 2) b.sfera('neve', 0.2, 0, 0.44, 0.38, 1, 0.45, 1, 7); // neve sul cappello
  b.pop();
}
// Paio di sci appoggiati al muro con bastoncini. Base in (x,z), ry normale muro.
function sci(b, q, x, z, ry = 0, k = 'accento', kBast = 'scuro') {
  b.push(x, 0, z, ry);
  for (const dx of [-0.14, 0.14]) {
    b.box(k, 0.13, 1.85, 0.045, dx, 0.9, 0.34, 0, -0.3);
    b.box(k, 0.13, 0.34, 0.045, dx, 0.15, 0.62, 0, -0.95); // punta rialzata
    if (det(q) === 2) b.box(kBast, 0.15, 0.09, 0.1, dx, 0.78, 0.42, 0, -0.3); // attacco
  }
  if (det(q) > 0) for (const dx of [0.42, 0.56]) {
    b.cyl(kBast, 0.022, 0.022, 1.45, 5, dx, 0.7, 0.36, 0, -0.28);
    b.box(kBast, 0.09, 0.16, 0.09, dx, 1.4, 0.16); // impugnatura
  }
  b.pop();
}
// Sentiero di lastre di pietra dal punto (x,z) verso +Z locale, ry orienta.
function sentiero(b, q, x, z, ry = 0, n = 3, k = 'pietra') {
  const d = det(q);
  b.push(x, 0, z, ry);
  const nn = d === 0 ? Math.min(n, 2) : n;
  for (let i = 0; i < nn; i++) {
    const dx = (i % 2 ? 0.22 : -0.22);
    b.box(k, 1.05, 0.13, 0.72, dx, 0.065, i * 0.85);
    if (d === 2) b.box('neve', 0.7, 0.05, 0.42, dx - 0.12, 0.15, i * 0.85 - 0.08); // neve sulla lastra
  }
  b.pop();
}
// Fumo statico discreto sopra un comignolo: puffi di neve che salgono e derivano.
function fumo(b, x, y, z, deriva = 1) {
  const puffi = [[0, 0.28, 0.3], [0.3, 0.68, 0.4], [0.68, 1.1, 0.52], [1.12, 1.52, 0.64]];
  for (const [dx, dy, r] of puffi)
    b.sfera('neve', r, x + dx * deriva, y + dy, z, 1.15, 0.72, 1, 9);
}
// Legnaia: tronchi impilati con testate chiare e manto di neve sopra.
// (x,z) centro pila, ry orienta le testate verso la normale locale +Z.
function legnaia(b, q, x, z, ry = 0, righe = 3, colonne = 4) {
  const d = det(q), s = seg(q, 8, 7, 6);
  b.push(x, 0, z, ry);
  for (let r = 0; r < righe; r++) for (let i = 0; i < colonne; i++) {
    const lx = -((colonne - 1) * 0.34) / 2 + i * 0.34 + (r % 2) * 0.15;
    b.cyl('legno', 0.15, 0.15, 1.15, s, lx, 0.32 + r * 0.3, 0, 0, Math.PI / 2);
    if (d === 2) b.cyl('neve', 0.115, 0.115, 0.04, 7, lx, 0.32 + r * 0.3, 0.59, 0, Math.PI / 2);
  }
  b.box('neve', colonne * 0.34 + 0.5, 0.18, 1.45, 0, 0.32 + righe * 0.3 + 0.12, 0);
  b.pop();
}
// Panchina con schienale: seduta a doghe, gambe in metallo, neve sulla seduta.
function panchina(b, q, x, z, ry = 0) {
  const d = det(q);
  b.push(x, 0, z, ry);
  if (d === 0) {
    b.box('metallo', 1.7, 0.46, 0.5, 0, 0.23, 0);
    b.box('legno', 2.0, 0.09, 0.58, 0, 0.5, 0);
    b.box('legno', 2.0, 0.42, 0.08, 0, 0.85, -0.28, 0, -0.16);
  } else {
    for (const dx of [-0.85, 0.85]) b.box('metallo', 0.09, 0.48, 0.55, dx, 0.24, 0);
    for (let i = 0; i < 3; i++) b.box('legno', 2.0, 0.07, 0.16, 0, 0.5, -0.2 + i * 0.2);
    for (let i = 0; i < 2; i++) b.box('legno', 2.0, 0.15, 0.06, 0, 0.78 + i * 0.26, -0.3 - i * 0.05, 0, -0.16);
    for (const dx of [-0.85, 0.85]) b.box('metallo', 0.08, 0.62, 0.08, dx, 0.78, -0.3, 0, -0.16);
    b.box('neve', 1.9, 0.06, 0.5, 0, 0.57, 0.02);
  }
  b.pop();
}
// Pupazzo di neve generico con sciarpa rossa, facciata +Z locale.
function pupazzo(b, x, z, ry = 0) {
  b.push(x, 0, z, ry);
  b.sfera('neve', 0.58, 0, 0.48, 0, 1, 0.85, 1, 11);
  b.sfera('neve', 0.42, 0, 1.18, 0, 1, 0.92, 1, 11);
  b.sfera('neve', 0.3, 0, 1.78, 0, 1, 1, 1, 10);
  b.toro('accento', 0.3, 0.075, 0, 1.52, 0, Math.PI / 2, 0, 0, 14); // sciarpa
  b.box('accento', 0.16, 0.42, 0.05, 0.22, 1.28, 0.34, 0, 0.15, 0.1);
  b.cono('accento', 0.07, 0.42, 7, 0, 1.76, 0.42, 0, Math.PI / 2); // naso
  for (const sx of [-1, 1]) {
    b.sfera('scuro', 0.04, sx * 0.11, 1.88, 0.27, 1, 1, 1, 6);
    b.cyl('legno', 0.035, 0.045, 0.95, 6, sx * 0.62, 1.38, 0, 0, 0, sx * 1.05); // braccia rametto
  }
  for (let i = 0; i < 3; i++) b.sfera('scuro', 0.045, 0, 1.32 - i * 0.22, 0.4 - i * 0.03, 1, 1, 1, 6);
  b.pop();
}
// Stella decorativa estrusa, centro (x,y,z), facciata +Z.
function stella(b, x, y, z, r = 0.55, k = 'vetro') {
  const f = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
    if (i === 0) f.moveTo(px, py); else f.lineTo(px, py);
  }
  f.closePath();
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.14, bevelEnabled: false });
  g.translate(0, 0, -0.07);
  b.push(x, y, z); b.add(g, k); b.pop();
}

// ---- Materiali condivisi Leolandia: legno, pietra, neve, luce calda ----
// Pseudo-casuale deterministico per le texture (stesso disegno a ogni carico).
const rnd = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const texLegno = texCanvas(512, 512, (g, w, h) => {
  // Tronchi/tavole orizzontali: luce in alto, ombra sotto, venature e nodi.
  g.fillStyle = '#6e4725'; g.fillRect(0, 0, w, h);
  const rh = 64;
  for (let r = 0; r < h / rh; r++) {
    const y = r * rh, tono = 0.9 + rnd(r * 3.1) * 0.25;
    const grad = g.createLinearGradient(0, y, 0, y + rh);
    grad.addColorStop(0, `rgb(${168 * tono | 0},${116 * tono | 0},${70 * tono | 0})`);
    grad.addColorStop(0.55, `rgb(${138 * tono | 0},${92 * tono | 0},${52 * tono | 0})`);
    grad.addColorStop(1, `rgb(${96 * tono | 0},${62 * tono | 0},${34 * tono | 0})`);
    g.fillStyle = grad; g.fillRect(0, y, w, rh - 4);
    g.fillStyle = 'rgba(38,22,9,0.85)'; g.fillRect(0, y + rh - 5, w, 5);
    g.fillStyle = 'rgba(255,225,180,0.28)'; g.fillRect(0, y + 2, w, 3);
    for (let i = 0; i < 34; i++) { // venature
      const n = r * 100 + i;
      g.fillStyle = `rgba(70,42,16,${0.12 + rnd(n) * 0.22})`;
      g.fillRect(rnd(n + 1) * w, y + 6 + rnd(n + 2) * (rh - 16), 30 + rnd(n + 3) * 110, 2);
    }
    for (let i = 0; i < 3; i++) { // nodi
      const n = r * 40 + i, kx = rnd(n + 5) * w, ky = y + 14 + rnd(n + 6) * (rh - 28);
      g.fillStyle = 'rgba(58,34,13,0.8)';
      g.beginPath(); g.ellipse(kx, ky, 7, 4.5, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(90,56,24,0.6)'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(kx, ky, 12, 7.5, 0, 0, 7); g.stroke();
    }
    const giunto = ((r % 3) * 173 + 60) % w; // giunto verticale sfalsato
    g.fillStyle = 'rgba(40,24,10,0.7)'; g.fillRect(giunto, y, 4, rh - 4);
  }
}, 2, 2);
const texPietra = texCanvas(512, 512, (g, w, h) => {
  g.fillStyle = '#5d574e'; g.fillRect(0, 0, w, h);
  const rh = 52;
  for (let r = 0; r < h / rh; r++) {
    let x = r % 2 ? -62 : 0, i = 0;
    while (x < w) {
      const n = r * 31 + i * 7;
      const bw = 92 + rnd(n) * 52, v = 102 + rnd(n + 1) * 42;
      const caldo = rnd(n + 2) * 14 - 4;
      g.fillStyle = `rgb(${v + caldo | 0},${v + caldo * 0.5 | 0},${v - 10 | 0})`;
      g.fillRect(x + 4, r * rh + 4, bw - 8, rh - 8);
      g.fillStyle = 'rgba(255,250,238,0.30)'; g.fillRect(x + 4, r * rh + 4, bw - 8, 4);
      g.fillStyle = 'rgba(30,26,20,0.35)'; g.fillRect(x + 4, r * rh + rh - 9, bw - 8, 5);
      for (let s = 0; s < 26; s++) { // granulosita'
        const m = n * 13 + s;
        g.fillStyle = rnd(m) > 0.5 ? 'rgba(255,248,232,0.16)' : 'rgba(28,24,18,0.20)';
        g.fillRect(x + 6 + rnd(m + 1) * (bw - 14), r * rh + 6 + rnd(m + 2) * (rh - 14), 3, 3);
      }
      x += bw; i++;
    }
  }
}, 3, 2);
const texNeve = texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#f4f9fd'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = rnd(i) > 0.6 ? 'rgba(255,255,255,0.9)' : 'rgba(178,205,232,0.35)';
    g.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 2, 2);
  }
  for (let i = 0; i < 26; i++) { // lievi ondulazioni azzurrine
    g.fillStyle = 'rgba(190,214,240,0.16)';
    g.beginPath(); g.ellipse(rnd(i + 9) * w, rnd(i + 10) * h, 26 + rnd(i) * 40, 7, 0.3, 0, 7); g.fill();
  }
}, 2, 2);
const texIntonaco = texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#f0e2c8'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = rnd(i + 40) > 0.5 ? 'rgba(255,250,238,0.25)' : 'rgba(196,170,128,0.20)';
    g.fillRect(rnd(i + 41) * w, rnd(i + 42) * h, 3, 3);
  }
}, 3, 3);
const MATS = {
  legno: mat(0xb98a5c, { map: texLegno, r: 0.9 }),
  pietra: mat(0xa39b8e, { map: texPietra, r: 0.95 }),
  neve: mat(0xf6fafd, { map: texNeve, r: 0.92, e: 0x2a3d55, ei: 0.16 }),
  cornice: mat(0xf3ead8, { r: 0.8 }),
  vetro: mat(0xffd9a0, { r: 0.2, m: 0.25, e: 0xcc7f2e, ei: 0.55 }),
  scuro: mat(0x3d2c1e, { r: 0.9 }),
  muro: mat(0xf0e2c8, { map: texIntonaco, r: 0.9 }),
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
  if (d > 0) for (const sx of [-1, 1]) for (const sz of [-1, 1]) // pali d'angolo
    b.box('scuro', 0.26, pianiLegno * hp, 0.26, sx * (w - 0.3) / 2, hBase + (pianiLegno * hp) / 2, sz * (dep - 0.3) / 2);
  const colonne = op.colonne;
  const fin = { cornice: 'neve', persiane: d === 2 ? 'neve' : null, cuore: 'scuro' };
  for (let c = 0; c < colonne; c++) {
    const x = -w / 2 + ((c + 0.5) * w) / colonne;
    if (Math.abs(x) > 1.1) finestra(b, q, x, 1.62, dep / 2, 1.0, 1.25, 0, fin);
  }
  porta(b, q, 0, dep / 2, 1.3, 2.35, 0, 'scuro', 'neve');
  if (variante === 'portico') lanterna(b, q, 2.2, 2.25, dep / 2 + 1.55, 0, 'scuro');
  else lanterna(b, q, 1.42, 2.25, dep / 2, 0, 'scuro');
  if (d === 2 && variante !== 'portico') cuore(b, q, 0, 3.05, dep / 2 - 0.12, 0.34, 'accento');
  if (d === 2) sci(b, q, variante === 'portico' ? -2.45 : -1.62, dep / 2 + (variante === 'portico' ? 1.6 : 0.05), 0, 'accento', 'scuro');
  sentiero(b, q, 0, dep / 2 + 1.05, 0, 2, 'pietra');
  if (d > 0) lampione(b, q, w / 2 - 0.9, dep / 2 + 1.5, 'scuro', 'vetro', 3.0);
  for (let p = 0; p < pianiLegno; p++) {
    const y = hBase + p * hp + 1.62;
    for (let c = 0; c < colonne; c++) {
      const x = -w / 2 + ((c + 0.5) * w) / colonne;
      finestra(b, q, x, y, (dep - 0.3) / 2, 1.15, 1.45, 0, fin);
    }
    if (variante !== 'largo' || p === 0) {
      balcone(b, q, 0, y - 0.82, (dep - 0.3) / 2, w - 1.6, 1.25, 0, 'legno', 'legno');
      if (d === 2) { // cumuli di neve sulla soletta del balcone e saette
        cumulo(b, q, -(w - 1.6) / 2 + 0.75, (dep - 0.3) / 2 + 0.85, 0.62, y - 0.82);
        cumulo(b, q, (w - 1.6) / 2 - 0.75, (dep - 0.3) / 2 + 0.85, 0.55, y - 0.82);
        ghiaccioli(b, q, -(w - 2.2) / 2, (dep - 0.3) / 2 + 1.2, (w - 2.2) / 2, (dep - 0.3) / 2 + 1.2, y - 1.0, 9);
        for (const sx of [-1, 1])
          b.box('scuro', 0.15, 1.25, 0.15, sx * (w / 2 - 1.15), y - 1.42, (dep - 0.3) / 2 + 0.52, 0, 0.72);
      }
    }
    if (d > 0) for (const s of [-1, 1]) for (let i = 0; i < 2; i++)
      finestra(b, q, s * (w - 0.3) / 2, y, -dep / 4 + i * dep / 2, 1.0, 1.35, s * Math.PI / 2, { cornice: 'neve' });
    if (d === 2) for (let c = 0; c < colonne; c++)
      finestra(b, q, -w / 2 + ((c + 0.5) * w) / colonne, y, -(dep - 0.3) / 2, 1.05, 1.35, Math.PI, { cornice: 'neve' });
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
  b.tetto2('neve', op.colmoLungoZ ? w + 2.48 : dep + 2.48, hTetto - 0.08, op.colmoLungoZ ? dep + 2.48 : w + 2.48, 0, H + 0.2, 0, op.colmoLungoZ ? 0 : Math.PI / 2);
  if (d > 0) { // puntoni di gronda e comignolo in pietra
    const n = d === 2 ? 7 : 5;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + 0.6 + (i * (w - 1.2)) / (n - 1);
      b.box('legno', 0.16, 0.16, 1.15, x, H - 0.28, dep / 2 + 0.55, 0, 0.5);
    }
    b.box('pietra', 0.75, 2.0, 0.75, w / 4, H + hTetto * 0.66, 0);
    b.box('neve', 0.98, 0.24, 0.98, w / 4, H + hTetto * 0.66 + 1.1, 0);
    if (d === 2) fumo(b, w / 4, H + hTetto * 0.66 + 1.22, 0);
    // grondaia frontale e pluviale d'angolo
    if (!op.colmoLungoZ) {
      b.cyl('scuro', 0.1, 0.1, w + 1.7, seg(q, 9, 7, 6), 0, H - 0.12, dep / 2 + 1.08, 0, 0, Math.PI / 2);
      b.cyl('scuro', 0.06, 0.06, H - 0.2, 6, w / 2 + 0.72, (H - 0.2) / 2, dep / 2 + 1.08);
    }
  }
  if (d === 2) { // ghiaccioli sotto le gronde
    if (op.colmoLungoZ) {
      ghiaccioli(b, q, w / 2 + 1.05, -dep / 2 + 0.4, w / 2 + 1.05, dep / 2 - 0.4, H - 0.05, 13);
      ghiaccioli(b, q, -w / 2 - 1.05, -dep / 2 + 0.4, -w / 2 - 1.05, dep / 2 - 0.4, H - 0.05, 13);
    } else {
      ghiaccioli(b, q, -w / 2 + 0.3, dep / 2 + 1.05, w / 2 - 0.3, dep / 2 + 1.05, H - 0.05, 15);
      ghiaccioli(b, q, -w / 2 + 0.3, -dep / 2 - 1.05, w / 2 - 0.3, -dep / 2 - 1.05, H - 0.05, 11);
    }
  }
  if (variante === 'abbaini' && d > 0) for (const x of [-w / 4, w / 4]) {
    b.box('legno', 1.25, 1.45, 1.0, x, H + 1.0, dep / 2 - 0.75);
    finestra(b, q, x, H + 1.05, dep / 2 - 0.22, 0.8, 1.05, 0, fin);
    b.tetto2('scuro', 1.7, 0.78, 1.45, x, H + 1.72, dep / 2 - 0.75, 0);
    b.tetto2('neve', 1.82, 0.76, 1.57, x, H + 1.76, dep / 2 - 0.75, 0);
    if (d === 2) ghiaccioli(b, q, x - 0.65, dep / 2 - 0.12, x + 0.65, dep / 2 - 0.12, H + 1.72, 5);
  }
  if (d > 0) legnaia(b, q, -w / 2 - 0.55, -0.65, -Math.PI / 2, d === 2 ? 4 : 3, d === 2 ? 5 : 4);
  if (d === 2) pupazzo(b, -w / 2 + 1.75, dep / 2 + 1.55, 0.35);
  // cumuli di neve alla base
  cumulo(b, q, -w / 2 + 0.9, dep / 2 + 0.55, 1.15);
  cumulo(b, q, w / 2 - 0.8, dep / 2 + 0.5, 0.95);
  if (d > 0) {
    cumulo(b, q, -w / 2 - 0.1, dep / 2 - 1.4, 0.85);
    cumulo(b, q, w / 2 + 0.05, -dep / 2 + 1.2, 0.95);
    cumulo(b, q, -2.6, dep / 2 + 0.45, 0.7);
  }
  return b.build();
}

export const MODELLI = {
  chalet_balcone: {
    larghezza: 12.5, profondita: 12.0, altezza: 13.7,
    crea: q => chalet(q, { w: 10, dep: 8.5, pianiLegno: 2, colonne: 3, variante: 'balcone', altezzaTetto: 3.1 }),
  },
  chalet_torre: {
    larghezza: 11.5, profondita: 12.0, altezza: 16.7,
    crea: q => chalet(q, { w: 9, dep: 8.5, pianiLegno: 3, colonne: 3, variante: 'torre', altezzaTetto: 3.3, colmoLungoZ: true }),
  },
  chalet_largo: {
    larghezza: 15.0, profondita: 12.6, altezza: 11.0,
    crea: q => chalet(q, { w: 12.5, dep: 9, pianiLegno: 1, colonne: 4, variante: 'portico', altezzaTetto: 3.4 }),
  },
  chalet_abbaini: {
    larghezza: 12.5, profondita: 12.0, altezza: 14.2,
    crea: q => chalet(q, { w: 10, dep: 8.5, pianiLegno: 2, colonne: 3, variante: 'abbaini', altezzaTetto: 3.9 }),
  },
  // Albergo di montagna: intonaco, balconi in legno ininterrotti, insegna.
  albergo_montagna: {
    larghezza: 20.6, profondita: 15.0, altezza: 16.7,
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
          finestra(b, q, x, y, dep / 2, 1.25, 1.6, 0, { cornice: 'neve', persiane: d === 2 ? 'legno' : null });
        }
        if (p > 0) balcone(b, q, 0, y - 0.92, dep / 2, w - 1.4, 1.3, 0, 'legno', 'legno');
        if (d > 0) for (const s of [-1, 1]) for (let i = 0; i < (d === 2 ? 3 : 1); i++)
          finestra(b, q, s * w / 2, y, d === 2 ? -dep / 3 + i * dep / 3 : 0, 1.1, 1.5, s * Math.PI / 2, { cornice: 'neve' });
        if (d === 2) for (let c = 0; c < 6; c++)
          finestra(b, q, -w / 2 + ((c + 0.5) * w) / 6, y, -dep / 2, 1.15, 1.5, Math.PI, { cornice: 'neve' });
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
      // bordo rosso dell'insegna
      b.box('accento', 6.7, 0.14, 0.24, 0, 5.04, dep / 2 + 0.12);
      b.box('accento', 6.7, 0.14, 0.24, 0, 4.06, dep / 2 + 0.12);
      if (d > 0) for (const sx of [-1, 1]) b.box('accento', 0.14, 1.12, 0.24, sx * 3.28, 4.55, dep / 2 + 0.12);
      if (d > 0) for (let i = 0; i < 6; i++) b.box('neve', 0.62, 0.34, 0.06, -2.55 + i * 1.02, 4.55, dep / 2 + 0.25);
      // lanterne d'ingresso appese al portico e tappeto
      lanterna(b, q, -2.2, 3.05, dep / 2 + 1.55, 0, 'scuro');
      lanterna(b, q, 2.2, 3.05, dep / 2 + 1.55, 0, 'scuro');
      if (d > 0) b.box('accento', 2.4, 0.06, 2.6, 0, 0.33, dep / 2 + 1.2);
      if (d === 2) {
        // bandiere ai lati dell'ingresso, drappo verso l'esterno
        bandiera(b, q, -4.7, 0, dep / 2 + 2.35, 'accento', 'scuro', 4.4, Math.PI, 'neve');
        bandiera(b, q, 4.7, 0, dep / 2 + 2.35, 'accento', 'scuro', 4.4, 0, 'neve');
        sci(b, q, 3.62, dep / 2 + 1.35, 0.35, 'accento', 'scuro');
        ghiaccioli(b, q, -w / 2 + 0.6, dep / 2 + 1.12, w / 2 - 0.6, dep / 2 + 1.12, H - 0.05, 17);
        ghiaccioli(b, q, -3.4, dep / 2 + 2.62, 3.4, dep / 2 + 2.62, 3.32, 9);
        cumulo(b, q, -w / 2 + 1.1, dep / 2 + 0.55, 1.2, 0, 7);
        cumulo(b, q, w / 2 - 1.1, dep / 2 + 0.55, 1.05, 0, 7);
        cumulo(b, q, -5.6, dep / 2 + 0.45, 0.8, 0, 7);
        cumulo(b, q, 5.9, dep / 2 + 0.45, 0.72, 0, 7);
      }
      b.tetto2('scuro', dep + 2.4, 3.6, w + 2.4, 0, H, 0, Math.PI / 2);
      b.tetto2('neve', dep + 2.58, 3.52, w + 2.58, 0, H + 0.2, 0, Math.PI / 2);
      if (d > 0) for (const x of [-6, 0, 6]) { // abbaini curati
        b.box('muro', 1.3, 1.5, 1.05, x, H + 1.05, dep / 2 - 0.8);
        finestra(b, q, x, H + 1.1, dep / 2 - 0.24, 0.85, 1.1, 0,
          { cornice: 'neve', persiane: d === 2 ? 'legno' : null });
        b.tetto2('scuro', 1.75, 0.8, 1.5, x, H + 1.78, dep / 2 - 0.8, 0);
        b.tetto2('neve', 1.87, 0.78, 1.62, x, H + 1.82, dep / 2 - 0.8, 0);
        if (d === 2) ghiaccioli(b, q, x - 0.7, dep / 2 - 0.05, x + 0.7, dep / 2 - 0.05, H + 1.78, 5);
      }
      if (d === 2) { b.box('scuro', 0.8, 2.2, 0.8, -7.5, H + 2.2, 0); b.box('neve', 1.05, 0.24, 1.05, -7.5, H + 3.42, 0); }
      return b.build();
    },
  },
  // Stazione della funivia: vetrata, tetto a falde, fune e cabina.
  stazione_funivia: {
    larghezza: 15.8, profondita: 26.2, altezza: 16.6,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 18, 14, 9);
      b.box('pietra', 14, 2.2, 10, 0, 1.1, -4);
      b.box('legno', 13.4, 4.6, 9.4, 0, 4.5, -4);
      // grande vetrata frontale con montanti in legno (semplificati in leggera)
      b.box('vetro', 11.6, 3.9, 0.14, 0, 4.55, 0.78);
      b.box('legno', 12.2, 0.35, 0.3, 0, 6.65, 0.8);
      b.box('legno', 12.2, 0.35, 0.3, 0, 2.45, 0.8);
      const nMont = d === 0 ? 2 : 6;
      for (let i = 0; i <= nMont; i++) b.box('legno', 0.2, 3.9, 0.18, -5.8 + (i * 11.6) / nMont, 4.55, 0.86);
      b.box('legno', 11.6, 0.16, 0.16, 0, 4.55, 0.88);
      if (d > 0) for (const rx of (d === 2 ? [-3.9, -0.6, 2.9] : [-2.8, 2.2])) // riflessi sulla vetrata
        b.box('neve', 0.34, 3.1, 0.03, rx, 4.6, 0.87, 0, 0, 0.42);
      for (const lato of [-1, 1]) { // vetrate laterali
        b.box('vetro', 0.14, 3.4, 6.5, lato * 6.72, 4.6, -4);
        if (d > 0) for (let i = 0; i <= 3; i++) b.box('legno', 0.18, 3.4, 0.2, lato * 6.78, 4.6, -7.2 + i * 2.15);
      }
      // porta d'ingresso a due ante vetrate nella base in pietra
      b.box('legno', 2.5, 0.22, 0.24, 0, 2.42, 1.0);
      for (const sx of [-1, 1]) b.box('legno', 0.22, 2.1, 0.24, sx * 1.14, 1.38, 1.0);
      if (d === 0) b.box('vetro', 2.05, 1.95, 0.1, 0, 1.35, 1.02);
      else for (const sx of [-1, 1]) {
        b.box('vetro', 0.98, 1.95, 0.1, sx * 0.53, 1.35, 1.02);
        b.box('legno', 0.98, 0.5, 0.12, sx * 0.53, 0.62, 1.04);
        b.sfera('metallo', 0.06, sx * 0.14, 1.35, 1.14, 1, 1, 1, 6);
      }
      if (d > 0) { lanterna(b, q, -1.85, 2.05, 1.0, 0, 'metallo'); lanterna(b, q, 1.85, 2.05, 1.0, 0, 'metallo'); }
      // orologio generico in facciata, appeso alla trave della vetrata
      if (d > 0) b.box('metallo', 0.12, 0.55, 0.12, 0, 6.55, 0.95);
      b.cyl('metallo', 0.78, 0.78, 0.12, seg(q, 20, 16, 8), 0, 5.82, 0.94, 0, Math.PI / 2);
      b.cyl('neve', 0.68, 0.68, 0.14, seg(q, 20, 16, 8), 0, 5.82, 0.95, 0, Math.PI / 2);
      b.box('metallo', 0.09, 0.52, 0.05, 0.1, 5.98, 1.04, 0, 0, -0.5); // lancette
      b.box('metallo', 0.07, 0.42, 0.05, -0.14, 5.74, 1.04, 0, 0, 1.15);
      if (d === 2) for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        b.box('metallo', 0.09, 0.18, 0.04, Math.sin(a) * 0.55, 5.82 + Math.cos(a) * 0.55, 1.03, 0, 0, -a);
      }
      // insegna grande generica montata sulla falda frontale
      insegna(b, q, 0, 8.05, 0.45, 8.2, 'accento', 'neve', 0, -0.53);
      if (d > 0) for (const sx of [-1, 1]) b.box('metallo', 0.12, 0.12, 0.7, sx * 3.2, 7.72, 0.35, 0, -0.53);
      // tetto a falde con neve, colmo lungo X
      b.tetto2('legno', 11.6, 3.4, 15.6, 0, 6.8, -4, Math.PI / 2);
      b.tetto2('neve', 11.78, 3.32, 15.78, 0, 7.0, -4, Math.PI / 2);
      // struttura di uscita fune: pilone e braccio
      b.box('metallo', 0.55, 5.6, 0.55, -2.6, 8.6, 0.4);
      b.box('metallo', 0.55, 5.6, 0.55, 2.6, 8.6, 0.4);
      b.box('metallo', 6.2, 0.5, 0.7, 0, 11.55, 0.4);
      if (d > 0) { // ruota di rinvio
        b.toro('metallo', 1.05, 0.13, 0, 10.7, 0.4, 0, Math.PI / 2, 0, seg(q, 22, 16, 12));
        for (let i = 0; i < (d === 2 ? 4 : 2); i++) b.box('metallo', 0.1, 2.0, 0.1, 0, 10.7, 0.4, 0, 0, (i * Math.PI) / 4);
      }
      if (d > 0) { // comignolo, antenna, ghiaccioli di gronda
        comignolo(b, q, -5.6, 9.35, -4, 'pietra', 'metallo');
        if (d === 2) fumo(b, -5.6, 11.65, -4, -1);
        antenna(b, q, 5.8, 9.85, -4, 'metallo');
        if (d === 2) ghiaccioli(b, q, -7.2, 1.72, 7.2, 1.72, 6.72, 17);
      }
      // funi verso +Z in salita e due cabine appese
      const inclinazione = 0.32;
      for (const x of [-1.15, 1.15])
        b.cyl('metallo', 0.035, 0.035, 17, 6, x, 13.9, 8.2, 0, Math.PI / 2 - inclinazione);
      for (const [cz, cy] of [[7.9, 9.55], [12.2, 10.97]]) {
        b.cyl('metallo', 0.09, 0.09, 1.7, 8, 0, cy + 2.0, cz - 0.3, 0, 0.32); // braccio
        b.box('metallo', 1.5, 0.35, 0.8, 0, cy + 1.3, cz); // carrello
        b.box('accento', 2.3, 2.15, 2.1, 0, cy, cz); // cabina
        b.box('vetro', 2.36, 0.95, 2.16, 0, cy + 0.4, cz); // fascia vetrata
        b.box('neve', 2.5, 0.22, 2.3, 0, cy + 1.17, cz);
        if (d > 0) {
          b.box('metallo', 0.1, 1.1, 0.08, 0, cy - 0.25, cz + 1.08); // linea porta
          b.box('neve', 1.3, 0.4, 0.06, 0, cy - 0.7, cz + 1.07); // pannello generico
          b.box('neve', 0.3, 0.85, 0.03, -0.55, cy + 0.4, cz + 1.1, 0, 0, 0.42); // riflesso
        }
      }
      // pilone di linea a traliccio con braccio e ruote, in fondo alla fune
      {
        const pz = 14.2;
        if (d === 0) {
          for (const sx of [-1, 1]) b.box('metallo', 0.34, 15.8, 0.34, sx * 1.45, 7.9, pz, 0, 0, sx * 0.055);
          b.box('metallo', 4.8, 0.45, 0.6, 0, 15.55, pz);
        } else {
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
            b.box('metallo', 0.3, 15.8, 0.3, sx * 1.45, 7.9, pz + sz * 0.75, 0, -sz * 0.045, sx * 0.055);
            b.box('pietra', 0.9, 0.7, 0.9, sx * 1.9, 0.35, pz + sz * 1.1);
          }
          for (const y of [3.5, 7, 10.5, 13.8]) {
            const wdt = 3.7 - y * 0.085, dep2 = 2.2 - y * 0.055;
            for (const sz of [-1, 1]) b.box('metallo', wdt, 0.16, 0.16, 0, y, pz + sz * dep2 / 2);
            for (const sx of [-1, 1]) b.box('metallo', 0.16, 0.16, dep2, sx * wdt / 2, y, pz);
          }
          if (d === 2) for (const y of [5.2, 8.8, 12.2]) for (const sz of [-1, 1]) {
            b.box('metallo', 0.12, 4.4, 0.12, 0, y, pz + sz * (1.1 - y * 0.028), 0, 0, 0.44);
            b.box('metallo', 0.12, 4.4, 0.12, 0, y, pz + sz * (1.1 - y * 0.028), 0, 0, -0.44);
          }
          b.box('metallo', 4.8, 0.45, 0.6, 0, 15.55, pz); // braccio
          b.box('neve', 4.8, 0.16, 0.66, 0, 15.85, pz);
          for (const sx of [-1, 1]) {
            b.toro('metallo', 0.38, 0.09, sx * 1.15, 15.12, pz, 0, Math.PI / 2, 0, seg(q, 16, 12, 10));
            b.box('metallo', 0.14, 1.5, 0.14, sx * 1.7, 14.85, pz, 0, 0, sx * 0.6); // puntone
          }
          if (d === 2) { // piattaforma di manutenzione, ringhiera e scala
            b.box('metallo', 3.0, 0.12, 1.7, 0, 14.55, pz);
            b.box('metallo', 3.0, 0.07, 0.07, 0, 15.45, pz + 0.82);
            for (const sx of [-1.45, 0, 1.45]) b.box('metallo', 0.07, 0.9, 0.07, sx, 15.0, pz + 0.82);
            for (const sx of [-0.28, 0.28]) b.box('metallo', 0.07, 14.4, 0.07, sx, 7.2, pz - 1.05, 0, 0.035);
            for (let i = 0; i < 12; i++) b.box('metallo', 0.56, 0.06, 0.06, 0, 0.9 + i * 1.18, pz - 1.05 + i * 0.04);
          }
          cumulo(b, q, -2.5, pz + 0.9, 0.95, 0, 8);
          cumulo(b, q, 2.6, pz - 0.7, 0.85, 0, 8);
        }
      }
      // banchina, recinzione completa con varco centrale e sentiero
      b.box('pietra', 12, 0.35, 4.6, 0, 0.17, 2.6);
      {
        const passo = d === 2 ? 0.95 : d === 1 ? 1.43 : 2.85;
        for (let x = -5.7; x <= 5.71; x += passo)
          if (Math.abs(x) > 1.1) b.box('legno', 0.11, 1.05, 0.11, x, 0.87, 4.75);
        for (const sx of [-1, 1]) {
          b.box('legno', 4.45, 0.1, 0.1, sx * 3.48, 1.36, 4.75);
          if (d > 0) {
            b.box('legno', 4.45, 0.09, 0.09, sx * 3.48, 0.88, 4.75);
            b.box('neve', 4.45, 0.07, 0.15, sx * 3.48, 1.45, 4.75);
            b.box('legno', 0.18, 1.25, 0.18, sx * 1.28, 0.97, 4.75); // pali del varco
            b.box('neve', 0.3, 0.12, 0.3, sx * 1.28, 1.65, 4.75);
          }
          b.box('legno', 0.1, 0.1, 3.8, sx * 5.7, 1.36, 2.85); // ritorni laterali
          if (d > 0) {
            b.box('legno', 0.09, 0.09, 3.8, sx * 5.7, 0.88, 2.85);
            for (let z = 1.0; z <= 4.76; z += passo) b.box('legno', 0.11, 1.05, 0.11, sx * 5.7, 0.87, z);
          }
        }
      }
      sentiero(b, q, 0, 5.45, 0, 3, 'pietra');
      panchina(b, q, -4.1, 3.55, 0);
      panchina(b, q, 4.1, 3.55, 0);
      lampione(b, q, -5.5, 4.15, 'metallo', 'vetro', 3.2);
      lampione(b, q, 5.5, 4.15, 'metallo', 'vetro', 3.2);
      if (d === 2) for (const sx of [-5.5, 5.5]) b.sfera('neve', 0.3, sx, 3.72, 4.15, 1, 0.45, 1, 8);
      if (d > 0) {
        bandiera(b, q, -5.9, 0, 3.1, 'accento', 'metallo', 5.0, Math.PI, 'neve');
        bandiera(b, q, 5.9, 0, 3.1, 'accento', 'metallo', 5.0, 0, 'neve');
        siepe(b, q, -3.3, 1.6, 1.9, 'neve', 'legno');
        siepe(b, q, 3.3, 1.6, 1.9, 'neve', 'legno');
        // sciera: rastrelliera con paia di sci
        b.box('legno', 1.9, 0.12, 0.12, -5.05, 1.55, 1.5);
        for (const sx of [-5.9, -4.2]) b.box('legno', 0.12, 1.6, 0.12, sx, 0.8, 1.5);
        sci(b, q, -5.45, 1.55, 0, 'accento', 'metallo');
        sci(b, q, -4.65, 1.55, 0, 'legno', 'metallo');
        // tabellone generico e cestino
        for (const sx of [-0.6, 0.6]) b.box('legno', 0.1, 1.5, 0.1, 5.05 + sx, 0.75, 1.25);
        b.box('legno', 1.6, 1.15, 0.1, 5.05, 1.85, 1.25);
        b.box('neve', 1.7, 0.12, 0.24, 5.05, 2.48, 1.25);
        for (let i = 0; i < 3; i++) b.box('neve', 1.25, 0.14, 0.04, 5.05, 2.15 - i * 0.32, 1.32);
        b.cyl('metallo', 0.3, 0.24, 0.75, seg(q, 10, 8, 6), 2.0, 0.72, 4.25);
        if (d === 2) b.cyl('neve', 0.32, 0.32, 0.1, 10, 2.0, 1.14, 4.25);
      }
      cumulo(b, q, -6.3, 1.35, 1.05, 0, seg(q, 9, 8, 4));
      cumulo(b, q, 6.3, 1.35, 0.95, 0, seg(q, 9, 8, 4));
      if (d > 0) {
        cumulo(b, q, -5.1, 4.45, 0.65, 0.3, 8);
        cumulo(b, q, 5.15, 4.45, 0.6, 0.3, 8);
        cumulo(b, q, -1.7, 6.4, 0.75, 0, 8);
        cumulo(b, q, 1.75, 7.3, 0.68, 0, 8);
      }
      return b.build();
    },
  },
  // Baita: pietra sotto, legno sopra, legnaia e portico piccolo.
  baita: {
    larghezza: 9.2, profondita: 9.7, altezza: 9.7,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('pietra', 7, 2.5, 6, 0, 1.25, 0);
      b.box('legno', 6.7, 2.5, 5.7, 0, 3.75, 0);
      if (d > 0) b.box('scuro', 7.15, 0.24, 6.15, 0, 2.55, 0);
      if (d > 0) for (const sx of [-1, 1]) for (const sz of [-1, 1]) // pali d'angolo
        b.box('scuro', 0.24, 2.5, 0.24, sx * 3.35, 3.75, sz * 2.85);
      const fin = { cornice: 'neve', persiane: d === 2 ? 'neve' : null, cuore: 'scuro' };
      porta(b, q, -1.6, 3.0, 1.15, 2.2, 0, 'scuro', 'neve');
      lanterna(b, q, -0.58, 2.1, 3.0, 0, 'scuro');
      if (d === 2) {
        cuore(b, q, -1.6, 2.78, 2.92, 0.3, 'accento');
        sci(b, q, -2.72, 3.05, 0, 'accento', 'scuro');
        // slitta appoggiata accanto al sentiero
        b.push(2.55, 0, 4.15, 0.5);
        for (let i = 0; i < 4; i++) b.box('legno', 0.16, 0.06, 1.5, -0.36 + i * 0.24, 0.34, 0);
        for (const sx of [-0.42, 0.42]) {
          b.box('scuro', 0.07, 0.07, 1.65, sx, 0.06, 0);
          b.box('scuro', 0.07, 0.3, 0.07, sx, 0.2, -0.55);
          b.box('scuro', 0.07, 0.3, 0.07, sx, 0.2, 0.55);
          b.box('scuro', 0.07, 0.07, 0.5, sx, 0.16, 0.95, 0, -0.6);
        }
        b.box('neve', 0.85, 0.07, 1.1, 0, 0.4, -0.1);
        b.pop();
      }
      finestra(b, q, 1.7, 1.55, 3.0, 1.0, 1.15, 0, fin);
      finestra(b, q, -1.6, 4.15, 2.85, 1.05, 1.25, 0, fin);
      finestra(b, q, 1.7, 4.15, 2.85, 1.05, 1.25, 0, fin);
      balcone(b, q, 0, 3.35, 2.85, 5.6, 1.05, 0, 'legno', 'legno');
      if (d === 2) {
        cumulo(b, q, -2.15, 3.62, 0.55, 3.35);
        cumulo(b, q, 2.2, 3.62, 0.48, 3.35);
        ghiaccioli(b, q, -2.5, 3.86, 2.5, 3.86, 3.18, 9);
      }
      if (d > 0) for (const s of [-1, 1]) finestra(b, q, s * 3.35, 4.15, 0, 0.95, 1.2, s * Math.PI / 2, { cornice: 'neve' });
      b.tetto2('scuro', 7.6, 2.5, 8.6, 0, 5.0, 0, Math.PI / 2);
      b.tetto2('neve', 7.78, 2.42, 8.78, 0, 5.18, 0, Math.PI / 2);
      if (d > 0) {
        b.box('pietra', 0.65, 1.8, 0.65, 2.1, 6.6, 0);
        b.box('neve', 0.88, 0.22, 0.88, 2.1, 7.6, 0);
        if (d === 2) fumo(b, 2.1, 7.72, 0);
        // grondaia e pluviale
        b.cyl('scuro', 0.09, 0.09, 8.2, seg(q, 9, 7, 6), 0, 4.9, 3.72, 0, 0, Math.PI / 2);
        b.cyl('scuro', 0.055, 0.055, 4.8, 6, -3.95, 2.4, 3.72);
        if (d === 2) {
          ghiaccioli(b, q, -3.9, 3.68, 3.9, 3.68, 4.92, 13);
          ghiaccioli(b, q, -3.9, -3.68, 3.9, -3.68, 4.92, 9);
        }
        // legnaia sotto la gronda laterale, con tettoia
        legnaia(b, q, 3.95, -0.8, Math.PI / 2, d === 2 ? 4 : 3, 5);
        b.box('legno', 1.55, 0.1, 2.5, 4.0, 1.98, -0.8, 0, 0, -0.16);
        b.box('neve', 1.55, 0.12, 2.5, 4.0, 2.08, -0.8, 0, 0, -0.16);
        for (const dz of [-1.85, 0.25]) b.box('legno', 0.12, 1.85, 0.12, 4.62, 0.92, dz);
        lampione(b, q, 3.35, 3.95, 'scuro', 'vetro', 2.9);
      }
      b.box('pietra', 3.4, 0.26, 1.6, -1.6, 0.13, 3.7);
      sentiero(b, q, -1.6, 4.6, 0, 2, 'pietra');
      if (d === 2) pupazzo(b, -3.25, 4.55, 0.3);
      cumulo(b, q, -3.1, 3.45, 0.95);
      cumulo(b, q, 3.15, 3.3, 0.85);
      if (d > 0) {
        cumulo(b, q, -3.45, -2.6, 0.9);
        cumulo(b, q, 0.6, 3.5, 0.62);
      }
      return b.build();
    },
  },
  // Abete innevato a strati.
  abete_innevato: {
    larghezza: 5, profondita: 5, altezza: 10.2,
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
      const yCima = 1.55 + strati * 1.42 + 0.35;
      b.cono('neve', 0.42, 1.0, s, 0, yCima, 0);
      // cumuli di neve attorno alla base
      cumulo(b, q, -1.55, 1.15, 0.72, 0.12, seg(q, 9, 8, 6));
      cumulo(b, q, 1.6, 0.95, 0.62, 0.12, seg(q, 9, 8, 6));
      if (d > 0) cumulo(b, q, 0.35, -1.75, 0.8, 0.12, 8);
      if (d > 0) { // pigne e palline rosse generiche sui rami
        const nPigne = d === 2 ? 14 : 6, nPalle = d === 2 ? 22 : 7;
        for (let i = 0; i < nPigne; i++) {
          const a = i * 2.4, r = 1.6 - (i % 4) * 0.36;
          b.sfera('legno', 0.11, Math.sin(a) * r, 2.35 + (i % 5) * 1.18, Math.cos(a) * r, 0.8, 1.3, 0.8, 7);
        }
        for (let i = 0; i < nPalle; i++) {
          const t = i / nPalle, a = i * 2.62, r = 1.95 - t * 1.25;
          b.sfera('accento', 0.13, Math.sin(a) * r, 2.15 + t * 5.3, Math.cos(a) * r, 1, 1, 1, 7);
        }
      }
      if (d === 2) {
        // ghirlande rosse attorno a due strati e stella luminosa in cima
        b.toro('accento', 1.62, 0.055, 0, 3.15, 0, Math.PI / 2 + 0.1, 0, 0, 18);
        b.toro('accento', 1.12, 0.05, 0, 5.35, 0, Math.PI / 2 - 0.08, 0, 0, 16);
        b.toro('accento', 0.72, 0.045, 0, 7.3, 0, Math.PI / 2 + 0.07, 0, 0, 14);
        stella(b, 0, yCima + 0.62, 0, 0.58, 'vetro');
        // pacchetti generici ai piedi dell'albero
        b.box('accento', 0.62, 0.48, 0.62, -1.05, 0.42, 1.45, 0.4);
        b.box('neve', 0.66, 0.1, 0.16, -1.05, 0.68, 1.45, 0.4);
        b.box('legno', 0.5, 0.4, 0.5, 1.15, 0.38, 1.5, -0.3);
        b.box('accento', 0.54, 0.09, 0.14, 1.15, 0.6, 1.5, -0.3);
      }
      return b.build();
    },
  },
};
