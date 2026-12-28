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

// ---- Materiali condivisi Oliland: intonaci caldi, pietra del castello ----
// Le mappe sono chiare (quasi bianche): il colore del materiale da' il tono,
// cosi' la texture aggiunge grana senza scurire il doppio.
const texIntonaco = () => texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#f6f0e4'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { // macchie morbide e velature verticali
    g.fillStyle = `rgba(${190 + (i * 37) % 40},${165 + (i * 23) % 35},130,0.10)`;
    g.beginPath(); g.ellipse((i * 67) % w, (i * 113) % h, 26 + (i * 29) % 46, 16 + (i * 17) % 30, 0, 0, 7); g.fill();
  }
  for (let i = 0; i < 3400; i++) {
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(110,80,50,0.09)';
    g.fillRect(Math.random() * w, Math.random() * h, 2.5, 2.5);
  }
  g.fillStyle = 'rgba(120,90,60,0.07)';
  for (let x = 8; x < w; x += 42) g.fillRect(x, 0, 3, h); // giunti pannelli
}, 2, 2);
const texPietra = texCanvas(512, 512, (g, w, h) => {
  g.fillStyle = '#6f6355'; g.fillRect(0, 0, w, h); // malta
  const rh = 46;
  for (let r = 0; r * rh < h; r++) {
    let x = r % 2 ? -56 : 0;
    while (x < w) {
      const bw = 84 + ((r * 31 + x * 7) % 44);
      const v = 150 + ((r * 17 + x * 3) % 44);
      g.fillStyle = `rgb(${v + 26},${v + 10},${v - 16})`;
      g.fillRect(x + 3, r * rh + 3, bw - 6, rh - 6);
      g.fillStyle = 'rgba(255,246,225,0.35)'; g.fillRect(x + 3, r * rh + 3, bw - 6, 5); // luce sopra
      g.fillStyle = 'rgba(50,38,26,0.38)'; g.fillRect(x + 3, r * rh + rh - 9, bw - 6, 6); // ombra sotto
      for (let i = 0; i < 46; i++) {
        g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(60,45,30,0.12)';
        g.fillRect(x + 5 + Math.random() * (bw - 12), r * rh + 5 + Math.random() * (rh - 12), 3, 3);
      }
      x += bw;
    }
  }
}, 3, 2);
const texTegole = texCanvas(384, 384, (g, w, h) => {
  g.fillStyle = '#e8c9b4'; g.fillRect(0, 0, w, h);
  const rh = 42, cw = 36;
  for (let r = 0; r * rh < h + rh; r++) for (let c = -1; c * cw < w + cw; c++) {
    const x = c * cw + (r % 2 ? cw / 2 : 0), y = r * rh;
    const v = 196 + ((r * 29 + c * 13) % 34);
    g.fillStyle = `rgb(${v + 30},${v - 28},${v - 74})`;
    g.beginPath(); g.arc(x + cw / 2, y + rh, cw / 2 - 2, Math.PI, 0); g.fill();
    g.fillRect(x + 2, y + rh / 2, cw - 4, rh / 2);
    g.fillStyle = 'rgba(90,40,20,0.35)'; g.fillRect(x + 2, y + rh - 5, cw - 4, 5);
    g.fillStyle = 'rgba(255,235,215,0.4)'; g.fillRect(x + cw / 2 - 3, y + 6, 6, rh - 12);
  }
}, 4, 3);
const texLegno = texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#e2c9a8'; g.fillRect(0, 0, w, h);
  for (let p = 0; p < 4; p++) {
    g.fillStyle = `rgba(150,105,60,${0.10 + (p % 3) * 0.05})`;
    g.fillRect(0, p * 64, w, 64);
    g.fillStyle = 'rgba(80,50,25,0.55)'; g.fillRect(0, p * 64, w, 3);
    for (let i = 0; i < 22; i++) {
      g.strokeStyle = `rgba(120,78,40,${0.16 + (i % 4) * 0.06})`;
      g.beginPath();
      const y = p * 64 + 6 + ((i * 37) % 54);
      g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 3, w * 0.7, y - 3, w, y + 2); g.stroke();
    }
  }
}, 2, 2);
const MATS = {
  muro1: mat(0xf2e3c2, { map: texIntonaco() }),
  muro2: mat(0xe8b48f, { map: texIntonaco() }),
  muro3: mat(0xdfe8dd, { map: texIntonaco() }),
  muro4: mat(0xf0cfd8, { map: texIntonaco() }),
  pietra: mat(0xd9cdb6, { map: texPietra, r: 0.95 }),
  cornice: mat(0xf7f1e2, { r: 0.75 }),
  vetro: mat(0x87b5c9, { r: 0.15, m: 0.4, env: 1.1 }),
  scuro: mat(0x3a3128, { r: 0.85 }),
  tetto: mat(0xb85c34, { map: texTegole, r: 0.9 }),
  accento: mat(0x2e7d6b, { r: 0.6 }),
  legno: mat(0x9a6c40, { map: texLegno, r: 0.85 }),
  verde: mat(0x4a8f4f, { r: 0.95 }),
  luce: mat(0xffe2b0, { r: 0.4, e: 0xffc978, ei: 0.95 }), // solo fermata (mesh in piu')
};

// Palazzina parametrica: piani, balconi/logge, tetto piano o a falde.
function palazzina(q, op) {
  const b = new B(), d = det(q);
  const { w, dep, piani, muro, stile } = op;
  const hp = 3.05, H = piani * hp + 0.9;
  const xPorta = stile === 'scalini' ? -w / 4 : 0;
  const kFoglie = stile === 'balconi' || stile === 'scalini' ? 'verde' : 'accento';
  b.box('cornice', w + 0.5, 0.9, dep + 0.5, 0, 0.45, 0); // zoccolo
  if (d > 0) { // bugnato dello zoccolo e cantonali d'angolo
    for (const y of [0.3, 0.62]) {
      b.box('cornice', w + 0.64, 0.1, 0.12, 0, y, dep / 2 + 0.27);
      if (d === 2) {
        b.box('cornice', w + 0.64, 0.1, 0.12, 0, y, -dep / 2 - 0.27);
        for (const s of [-1, 1]) b.box('cornice', 0.12, 0.1, dep + 0.64, s * (w / 2 + 0.27), y, 0);
      }
    }
    if (d === 2) for (let x = -w / 2 + 0.8; x < w / 2; x += 1.55)
      b.box('cornice', 0.1, 0.86, 0.1, x, 0.45, dep / 2 + 0.28); // giunti verticali
    const altC = stile === 'scalini' ? hp : H - 0.9; // frontale scalini: solo piano terra
    for (const s of [-1, 1]) {
      b.box('cornice', 0.6, altC, 0.2, s * (w / 2 - 0.12), 0.9 + altC / 2, dep / 2 + 0.04);
      b.box('cornice', 0.2, altC, 0.6, s * (w / 2 + 0.04), 0.9 + altC / 2, dep / 2 - 0.12);
      if (d === 2) {
        b.box('cornice', 0.6, H - 0.9, 0.2, s * (w / 2 - 0.12), 0.9 + (H - 0.9) / 2, -dep / 2 - 0.04);
        // bugne alternate sporgenti sui cantonali frontali
        for (let y = 1.35, i = 0; y < 0.9 + altC - 0.3; y += 0.95, i++)
          b.box('cornice', i % 2 ? 0.78 : 0.62, 0.36, 0.3, s * (w / 2 - 0.12), y, dep / 2 + 0.08);
      }
    }
  } else if (stile !== 'balconi') { // leggera: soli cantonali frontali
    for (const s of [-1, 1]) b.box('cornice', 0.6, H - 0.9, 0.2, s * (w / 2 - 0.12), 0.9 + (H - 0.9) / 2, dep / 2 + 0.04);
  }
  if (stile === 'scalini') {
    for (let p = 0; p < piani; p++) {
      const arretra = p * 1.15;
      b.box(muro, w, hp, dep - arretra, 0, 0.9 + p * hp + hp / 2, -arretra / 2);
      b.box('cornice', w + 0.4, 0.28, dep - arretra + 0.4, 0, 0.9 + (p + 1) * hp + 0.1, -arretra / 2);
      if (p > 0) { // terrazza: siepe, ringhiera sul bordo, alberi in vaso
        const yT = 0.9 + p * hp + 0.24, zBordo = dep / 2 - (p - 1) * 1.15 + 0.05;
        b.box('verde', w - 1.4, 0.55, 0.8, 0, 0.9 + p * hp + 0.42, dep / 2 - arretra + 0.55);
        b.box('cornice', w - 0.5, 0.07, 0.07, 0, yT + 0.95, zBordo);
        if (d > 0) {
          const passo = d === 2 ? 1.15 : 2.3, n = Math.round((w - 1) / passo);
          for (let i = 0; i <= n; i++)
            b.box('cornice', 0.055, 0.95, 0.055, -w / 2 + 0.5 + (i * (w - 1)) / n, yT + 0.48, zBordo);
          b.box('cornice', w - 0.5, 0.05, 0.05, 0, yT + 0.14, zBordo);
        }
        if (d === 2) {
          for (let i = 0; i < 5; i++)
            b.sfera('verde', 0.42, -w / 2 + 1.6 + i * ((w - 3.2) / 4), 0.9 + p * hp + 0.82, dep / 2 - arretra + 0.55, 1.25, 0.8, 0.95, 9);
          if (p === 1 || p === 3) { // alberello in vaso, lati alternati
            const xa = (p === 1 ? 1 : -1) * (w / 2 - 1.15), za = dep / 2 - arretra + 0.62;
            b.cyl('cornice', 0.42, 0.32, 0.6, 10, xa, yT + 0.3, za);
            b.push(xa, yT + 0.55, za); albero(b, q, 0, 0, 0.72, 'verde', 'scuro'); b.pop();
          }
        }
      }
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
      if (portaFinestra && stile === 'balconi') {
        balcone(b, q, x, y - 1.18, zf, 2.3, 1.15, 0, 'cornice', 'cornice');
        if (d === 2) { // vaso con alberello su ogni terrazzo
          b.cyl('cornice', 0.27, 0.2, 0.44, 9, x - 0.84, y - 0.96, zf + 0.8);
          b.sfera('verde', 0.36, x - 0.84, y - 0.42, zf + 0.8, 1, 0.95, 1, 9);
          b.sfera('verde', 0.24, x + 0.86, y - 0.72, zf + 0.84, 1, 0.9, 1, 8);
        }
      }
      if (portaFinestra && stile === 'logge') {
        if (d > 0) {
          b.box('cornice', 0.22, hp - 0.2, 0.22, x - 1.25, y - 0.2, zf + 1.05);
          b.box('cornice', 0.22, hp - 0.2, 0.22, x + 1.25, y - 0.2, zf + 1.05);
          b.box('cornice', 2.7, 0.24, 1.3, x, y + 1.32, zf + 0.55);
          balcone(b, q, x, y - 1.18, zf, 2.5, 1.1, 0, 'cornice', 'cornice');
                    if (d === 2) {
            for (const s of [-1, 1]) b.box('cornice', 0.42, 0.24, 0.42, x + s * 1.25, y + 1.06, zf + 1.05); // capitelli
            b.sfera('accento', 0.34, x - 0.25, y - 0.62, zf + 0.82, 1.3, 0.85, 0.95, 9);
            b.sfera('accento', 0.3, x + 0.78, y - 0.66, zf + 0.82, 1.2, 0.85, 0.95, 8);
            b.box('scuro', 0.05, 0.4, 0.05, x, y + 1.0, zf + 0.62); // lampada appesa
            b.sfera('cornice', 0.13, x, y + 0.72, zf + 0.62, 1, 1.1, 1, 7);
          }
        } else { // leggera: soletta, pilastri e architrave semplice
          b.box('cornice', 2.6, 0.16, 1.15, x, y - 1.22, zf + 0.55);
          b.box('cornice', 0.18, hp - 0.35, 0.18, x - 1.22, y - 0.18, zf + 1.0);
          b.box('cornice', 0.18, hp - 0.35, 0.18, x + 1.22, y - 0.18, zf + 1.0);
          b.box('cornice', 2.75, 0.28, 0.34, x, y + 1.28, zf + 1.0);
        }
      }
      if (stile === 'finestre' && d > 0 && p > 0) { // balconcino alla francese
        b.box('cornice', 1.8, 0.07, 0.07, x, y - 0.28, zf + 0.34);
        b.box('cornice', 1.8, 0.06, 0.06, x, y - 0.92, zf + 0.34);
        const n = d === 2 ? 7 : 4;
        for (let i = 0; i <= n; i++)
          b.box('cornice', 0.05, 0.68, 0.05, x - 0.84 + (i * 1.68) / n, y - 0.6, zf + 0.34);
      }
      if (stile === 'finestre' && d === 2 && p === 0) // inferriata piano terra
        for (let i = 0; i < 5; i++) b.box('scuro', 0.05, 1.5, 0.05, x - 0.44 + i * 0.22, y, zf + 0.16);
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
  porta(b, q, xPorta, dep / 2, 1.5, 2.5, 0, 'accento');
  if (d > 0) { // pensilina ingresso e numero civico generico
    b.box('cornice', 2.6, 0.16, 1.1, xPorta, 2.95, dep / 2 + 0.5);
    b.box('accento', 0.42, 0.42, 0.06, xPorta + 1.25, 2.1, dep / 2 + 0.05);
    if (d === 2) for (const s of [-1, 1]) // mensole pensilina
      b.box('cornice', 0.14, 0.55, 0.7, xPorta + s * 1.1, 2.62, dep / 2 + 0.32);
  }
  // Arredo ingresso: lampioni, siepi in fioriera, alberi in vaso.
  const fiorieraIngresso = (x, z) => {
    b.box('cornice', 1.9, 0.52, 0.8, x, 0.26, z);
    const n = d === 2 ? 2 : 2;
    for (let i = 0; i < n; i++)
      b.sfera(kFoglie, 0.44, x - 0.45 + i * 0.9, 0.78, z, 1.25, 0.8, 0.95, seg(q, 9, 9, 7));
  };
  if (d === 2) {
    for (const s of [-1, 1]) {
      lampione(b, q, xPorta + s * 3.35, dep / 2 + 1.3, 'scuro', 'cornice', 3.25);
      fiorieraIngresso(xPorta + s * 2.1, dep / 2 + 0.85);
    }
    const xa = stile === 'scalini' ? w / 2 - 1.0 : -(w / 2 - 0.7);
    b.cyl('cornice', 0.58, 0.46, 0.72, 10, xa, 0.36, dep / 2 + 1.05);
    b.cyl('scuro', 0.1, 0.15, 1.8, 8, xa, 1.55, dep / 2 + 1.05);
    b.sfera(kFoglie, 1.0, xa, 3.15, dep / 2 + 1.05, 1, 1.08, 1, 11);
    b.sfera(kFoglie, 0.64, xa + 0.62, 2.72, dep / 2 + 1.23, 1, 1, 1, 9);
    b.sfera(kFoglie, 0.56, xa - 0.58, 2.82, dep / 2 + 0.9, 1, 1, 1, 9);
    if (stile === 'finestre') {
      b.cyl('cornice', 0.58, 0.46, 0.72, 11, w / 2 - 0.7, 0.36, dep / 2 + 1.05);
      b.push(w / 2 - 0.7, 0.68, dep / 2 + 1.05); albero(b, q, 0, 0, 0.92, kFoglie, 'scuro'); b.pop();
    }
  } else if (d === 1 && (stile === 'finestre' || stile === 'scalini')) {
    for (const s of [-1, 1]) {
      lampione(b, q, xPorta + s * 3.35, dep / 2 + 1.3, 'scuro', 'cornice', 3.25);
      fiorieraIngresso(xPorta + s * 2.1, dep / 2 + 0.85);
    }
    if (stile === 'finestre') albero(b, q, -(w / 2 - 0.7), dep / 2 + 1.05, 0.95, kFoglie, 'scuro');
  } else if (d === 1) { // media terrazzi/logge: arredo ridotto (budget)
    if (stile === 'balconi') lampione(b, q, xPorta - 3.35, dep / 2 + 1.3, 'scuro', 'cornice', 3.25);
    fiorieraIngresso(xPorta + 2.1, dep / 2 + 0.85);
  } else if (stile === 'finestre' || stile === 'scalini') { // leggera con spazio
    lampione(b, q, xPorta - 3.35, dep / 2 + 1.3, 'scuro', 'cornice', 3.25);
    siepe(b, q, xPorta + 2.2, dep / 2 + 0.85, 1.9, kFoglie, 'cornice');
    if (stile === 'finestre') for (let p = 1; p < piani; p++)
      b.box('cornice', w + 0.2, 0.18, 0.14, 0, 0.9 + p * hp - 0.05, dep / 2 + 0.05); // marcapiani
  }
  if (d === 2) { // dentelli sotto il cornicione frontale
    const zD = stile === 'scalini' ? dep / 2 - (piani - 1) * 1.15 + 0.32 : dep / 2 + 0.3;
    for (let x = -w / 2 + 0.45; x < w / 2 - 0.2; x += 0.85)
      b.box('cornice', 0.3, 0.26, 0.22, x, H - 0.52, zD);
  }
  if (d > 0 && stile !== 'scalini' && (d === 2 || stile === 'finestre')) {
    // grondaia frontale e pluviali agli angoli
    b.cyl('scuro', 0.09, 0.09, w + 0.5, 8, 0, H - 0.28, dep / 2 + 0.42, 0, 0, Math.PI / 2);
    for (const s of [-1, 1])
      b.cyl('scuro', 0.07, 0.07, H - 1.1, 8, s * (w / 2 - 0.35), (H - 1.1) / 2 + 0.35, dep / 2 + 0.42);
  }
  const yTetto = H;
  if (op.tetto === 'falde') {
    const hT = op.altezzaTetto || 2.4;
    cornicione(b, 'cornice', w, dep, yTetto - 0.1);
    b.tetto2('tetto', dep + 1.1, hT, w + 1.1, 0, yTetto, 0, Math.PI / 2);
    if (d > 0) b.box('tetto', w + 1.2, 0.22, 0.42, 0, yTetto + hT + 0.05, 0); // colmo
    comignolo(b, q, -w / 4, yTetto + hT - 1.35, 0, 'cornice', 'scuro');
    if (d > 0) antenna(b, q, w / 4, yTetto + hT - 1.6, 0, 'scuro');
    if (d === 2) for (const x of [-w / 4, w / 4]) { // abbaini sulla falda frontale
      b.box(muro, 1.35, 1.55, 1.25, x, yTetto + 0.72, dep / 4 + 0.35);
      b.tetto2('tetto', 1.55, 0.68, 1.7, x, yTetto + 1.5, dep / 4 + 0.35);
      finestra(b, q, x, yTetto + 0.78, dep / 4 + 0.98, 0.78, 1.05, 0);
    }
    if (d === 1 && stile === 'finestre') { // un abbaino anche in media
      b.box(muro, 1.35, 1.55, 1.25, 0, yTetto + 0.72, dep / 4 + 0.35);
      b.tetto2('tetto', 1.55, 0.68, 1.7, 0, yTetto + 1.5, dep / 4 + 0.35);
      finestra(b, q, 0, yTetto + 0.78, dep / 4 + 0.98, 0.78, 1.05, 0);
    }
  } else {
    cornicione(b, 'cornice', w, dep, yTetto - 0.05, 0.4, 0.4);
    b.box('cornice', w - 0.6, 0.9, dep - 0.6, 0, yTetto + 0.45, 0); // parapetto/attico
    if (d > 0) { // pergola sul tetto (fitta in alta, rada in media)
      for (const x of [-w / 4, w / 4]) for (const z of [-dep / 4, dep / 4])
        b.box('accento', 0.16, 2.2, 0.16, x, yTetto + 1.9, z);
      const nb = d === 2 ? 6 : 3;
      for (let i = 0; i < nb; i++)
        b.box('accento', w / 2 + 0.8, 0.1, 0.24, 0, yTetto + 3.05, -dep / 4 + (i * (dep / 2)) / Math.max(1, nb - 1));
    }
    comignolo(b, q, w / 3, yTetto + 0.5, -dep / 4, 'cornice', 'scuro');
    if (d > 0) antenna(b, q, -w / 3, yTetto + 0.4, -dep / 4, 'scuro');
    if (d === 2) {
      for (const x of [-w / 5, w / 5]) finestra(b, q, x, yTetto + 0.48, (dep - 0.6) / 2, 1.0, 0.66, 0);
      // alberello e siepe sul tetto piano
      b.cyl('cornice', 0.5, 0.4, 0.65, 11, w / 2 - 1.5, yTetto + 1.22, dep / 4);
      b.cyl('scuro', 0.07, 0.1, 0.9, 8, w / 2 - 1.5, yTetto + 1.95, dep / 4);
      b.sfera(kFoglie, 0.68, w / 2 - 1.5, yTetto + 2.5, dep / 4, 1, 1.05, 1, 10);
      b.sfera(kFoglie, 0.45, w / 2 - 2.05, yTetto + 2.18, dep / 4 + 0.2, 1, 1, 1, 8);
      b.box('cornice', 3.4, 0.5, 0.8, -w / 2 + 2.4, yTetto + 1.15, dep / 4);
      for (let i = 0; i < 3; i++)
        b.sfera(kFoglie, 0.44, -w / 2 + 1.3 + i * 1.1, yTetto + 1.66, dep / 4, 1.25, 0.8, 0.95, 10);
    }
    if (d === 1 && stile === 'scalini') finestra(b, q, 0, yTetto + 0.48, (dep - 0.6) / 2, 1.0, 0.66, 0);
  }
  return b.build();
}

export const MODELLI = {
  palazzina_terrazzi: {
    larghezza: 14.8, profondita: 13.4, altezza: 16.3,
    crea: q => palazzina(q, { w: 14, dep: 11, piani: 4, muro: 'muro1', stile: 'balconi', colonne: 3, tetto: 'piano' }),
  },
  palazzina_logge: {
    larghezza: 16.2, profondita: 13.6, altezza: 16.7,
    crea: q => palazzina(q, { w: 15, dep: 11, piani: 4, muro: 'muro2', stile: 'logge', colonne: 3, tetto: 'falde', altezzaTetto: 2.6 }),
  },
  palazzina_finestre: {
    larghezza: 13.2, profondita: 12.5, altezza: 13.9,
    crea: q => palazzina(q, { w: 12, dep: 10, piani: 3, muro: 'muro3', stile: 'finestre', colonne: 4, tetto: 'falde', altezzaTetto: 2.8 }),
  },
  palazzina_scalini: {
    larghezza: 14.8, profondita: 14.4, altezza: 16.3,
    crea: q => palazzina(q, { w: 14, dep: 12, piani: 4, muro: 'muro4', stile: 'scalini', colonne: 3, tetto: 'piano' }),
  },
  // Castello in pietra: mastio, quattro torri tonde, mura merlate, porta
  // ad arco con saracinesca, pozzo nel cortile e bandiere sulle torri.
  castello_pietra: {
    larghezza: 29.3, profondita: 22.8, altezza: 27.8,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 24, 16, 10);
      b.box('pietra', 26, 1.2, 20, 0, 0.6, 0); // basamento roccioso squadrato
      if (d > 0) b.box('cornice', 26.5, 0.32, 20.5, 0, 1.28, 0); // cordolo del basamento
      // mura perimetrali (fronte con varco centrale)
      b.box('pietra', 9.5, 7, 1.6, -8.25, 4.7, 8.6);
      b.box('pietra', 9.5, 7, 1.6, 8.25, 4.7, 8.6);
      b.box('pietra', 7, 2.6, 1.6, 0, 6.9, 8.6); // sopra la porta
      b.box('pietra', 26, 7, 1.6, 0, 4.7, -8.6);
      b.box('pietra', 1.6, 7, 15.6, -12.2, 4.7, 0);
      b.box('pietra', 1.6, 7, 15.6, 12.2, 4.7, 0);
      if (d > 0) { // camminamento e fascia sotto i merli
        b.box('cornice', 26.3, 0.3, 0.5, 0, 8.32, 9.3);
        b.box('cornice', 26.3, 0.3, 0.5, 0, 8.32, -9.3);
        for (const sx of [-1, 1]) b.box('cornice', 0.5, 0.3, 17.2, sx * 12.85, 8.32, 0);
      }
      { // merli su tutto il perimetro (radi e semplici in leggera)
        const passo = d === 2 ? 1.65 : d === 1 ? 2.5 : 4.4;
        const mw = d === 0 ? 1.25 : 0.95;
        for (let x = -12; x <= 12.01; x += passo) {
          if (Math.abs(x) > 3.6) b.box('pietra', mw, 1.0, 0.5, x, 8.95, 9.15);
          b.box('pietra', mw, 1.0, 0.5, x, 8.95, -9.15);
        }
        for (let z = -7; z <= 7.01; z += passo) {
          b.box('pietra', 0.5, 1.0, mw, -12.75, 8.95, z);
          b.box('pietra', 0.5, 1.0, mw, 12.75, 8.95, z);
        }
        if (d === 2) for (let x = -11.2; x <= 11.21; x += 1.65) // mensole sotto i merli frontali
          if (Math.abs(x) > 3.6) b.box('cornice', 0.34, 0.5, 0.4, x, 7.85, 9.45);
      }
      // porta ad arco con battenti in legno, borchie e saracinesca a grata
      b.box('scuro', 4.4, 5.6, 0.5, 0, 3.4, 8.45);
      b.toro('cornice', 2.2, 0.34, 0, 5.6, 9.45, 0, 0, 0, seg(q, 20, 14, 9), Math.PI);
      b.box('legno', 1.95, 4.6, 0.22, -1.02, 3.1, 8.75);
      b.box('legno', 1.95, 4.6, 0.22, 1.02, 3.1, 8.75);
      if (d > 0) for (const x of [-1.02, 1.02]) {
        for (let i = 0; i < 3; i++) b.box('scuro', 1.95, 0.16, 0.08, x, 1.6 + i * 1.5, 8.9);
        if (d === 2) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++)
          b.sfera('scuro', 0.075, x - 0.62 + j * 0.62, 1.15 + i * 1.25, 8.92, 1, 1, 0.6, 7); // borchie
      }
      if (d === 2) { // saracinesca a grata davanti ai battenti
        for (let x = -1.8; x <= 1.81; x += 0.45) {
          b.box('scuro', 0.11, 4.9, 0.11, x, 3.35, 9.18);
          b.cono('scuro', 0.11, 0.42, 6, x, 0.72, 9.18, 0, Math.PI); // punta in basso
        }
        for (const y of [1.35, 2.75, 4.15, 5.55]) b.box('scuro', 4.0, 0.14, 0.13, 0, y, 9.18);
        b.box('scuro', 4.5, 0.34, 0.5, 0, 6.05, 9.05); // cassonetto della grata
      }
      if (d > 0) cuore(b, q, 0, 7.35, 9.42, 0.62, 'tetto'); // stemma generico sopra l'arco
      // lanterne ai lati della porta
      for (const sx of [-1, 1]) {
        if (d === 0) { b.box('scuro', 0.3, 0.5, 0.3, sx * 3.3, 4.7, 9.55); continue; }
        b.box('scuro', 0.1, 0.1, 0.85, sx * 3.3, 5.35, 9.65);
        b.cyl('scuro', 0.035, 0.035, 0.42, 6, sx * 3.3, 5.12, 10.0);
        b.sfera('cornice', 0.27, sx * 3.3, 4.62, 10.0, 1, 1.2, 1, seg(q, 12, 9, 7));
        b.cono('scuro', 0.42, 0.36, seg(q, 12, 9, 7), sx * 3.3, 5.05, 10.0);
      }
      // soglia/ponte con parapetti, assi e lampioni
      b.box('cornice', 6.4, 0.35, 2.6, 0, 0.18, 10.2);
      if (d > 0) {
        for (const sx of [-1, 1]) {
          b.box('pietra', 0.45, 0.85, 2.6, sx * 2.95, 0.62, 10.2);
          b.box('cornice', 0.6, 0.18, 2.75, sx * 2.95, 1.12, 10.2);
          lampione(b, q, sx * 3.85, 11.15, 'scuro', 'cornice', 3.1);
        }
        if (d === 2) for (let i = 0; i < 5; i++)
          b.box('legno', 5.2, 0.07, 0.34, 0, 0.4, 9.25 + i * 0.48); // assi del ponte
      }
      // mastio centrale con cantonali, feritoie e finestre
      b.box('pietra', 10, 17, 9, 0, 9.7, -3.5);
      if (d > 0) for (const sx of [-1, 1]) {
        b.box('cornice', 0.7, 17, 0.3, sx * 4.75, 9.7, 1.05);
        b.box('cornice', 0.3, 17, 0.7, sx * 5.05, 9.7, 0.75);
      }
      b.box('cornice', 11, 0.7, 10, 0, 18.55, -3.5);
      if (d > 0) for (let x = -4.8; x <= 4.81; x += d === 2 ? 1.6 : 2.4) // merli del mastio
        b.box('pietra', 0.85, 0.85, 0.45, x, 19.3, 1.15);
      b.tetto2('tetto', 10.4, 4.6, 11.4, 0, 18.9, -3.5, Math.PI / 2);
      if (d > 0) b.box('tetto', 11.5, 0.3, 0.5, 0, 23.6, -3.5); // colmo
      if (d > 0) for (let p = 0; p < 3; p++) for (const x of [-2.6, 0, 2.6])
        finestra(b, q, x, 7 + p * 4.4, 1.0, 0.95, 1.7, 0);
      if (d === 2) { // feritoie laterali del mastio e porta interna
        for (const sx of [-1, 1]) for (const y of [6.5, 11, 15.5]) {
          b.box('scuro', 0.3, 1.5, 0.45, sx * 5.02, y, -3.5);
          b.box('vetro', 0.14, 1.25, 0.26, sx * 5.12, y, -3.5);
        }
        b.box('legno', 1.5, 2.7, 0.18, 0, 2.55, 1.06);
        b.box('cornice', 2.1, 0.3, 0.4, 0, 4.05, 1.1);
        b.sfera('scuro', 0.09, 0.5, 2.5, 1.2, 1, 1, 1, 8);
      }
      if (d > 0) bandiera(b, q, 0, 23.3, -3.5, 'tetto', 'legno', d === 2 ? 4.3 : 3.4);
      // torri tonde angolari con anelli, feritoie, tetto conico e bandiera
      for (const [x, z, h, fronte] of [[-11.4, 8, 13.5, 1], [11.4, 8, 15, 1], [-11.4, -8, 12, 0], [11.4, -8, 12.5, 0]]) {
        b.cyl('pietra', 2.5, 2.9, h, s, x, 1.2 + h / 2, z);
        b.cyl('cornice', 2.98, 2.98, 0.65, s, x, 1.2 + h + 0.3, z);
        if (d > 0) b.cyl('cornice', 2.72, 2.82, 0.4, s, x, 1.2 + h * 0.55, z); // anello intermedio
        b.cono('tetto', 3.25, 4.2, s, x, 1.2 + h + 2.7, z);
        if (d > 0) { // feritoie a due quote, fronte e fianco esterno
          const dirZ = fronte ? 1 : -1, dirX = x > 0 ? 1 : -1;
          for (const dy of [-2.6, -6.2]) {
            if (h + dy < 4) continue;
            b.box('scuro', 0.46, 1.35, 0.32, x, 1.2 + h + dy, z + dirZ * 2.48);
            b.box('vetro', 0.28, 1.1, 0.14, x, 1.2 + h + dy, z + dirZ * 2.6);
            if (d === 2) {
              b.box('scuro', 0.32, 1.35, 0.46, x + dirX * 2.48, 1.2 + h + dy - 1.8, z);
              b.box('vetro', 0.14, 1.1, 0.28, x + dirX * 2.6, 1.2 + h + dy - 1.8, z);
            }
          }
        }
        if (d === 2 || (d === 1 && fronte)) // bandiere: tutte in alta, frontali in media
          bandiera(b, q, x, 1.2 + h + 4.55, z, 'tetto', 'legno', 2.7);
      }
      // pozzo nel cortile con tetto, corda e secchio
      if (d > 0) {
        const px = 5.6, pz = 3.4, sp = seg(q, 18, 12, 8);
        b.cyl('pietra', 1.15, 1.3, 1.05, sp, px, 1.72, pz);
        b.cyl('scuro', 0.92, 0.92, 0.18, sp, px, 2.28, pz);
        b.cyl('cornice', 1.28, 1.28, 0.22, sp, px, 2.32, pz);
        for (const sx of [-1, 1]) b.box('legno', 0.18, 2.5, 0.18, px + sx * 1.05, 2.45, pz);
        b.cyl('legno', 0.09, 0.09, 2.3, 8, px, 3.55, pz, 0, 0, Math.PI / 2);
        b.tetto2('tetto', 2.1, 0.95, 3.1, px, 3.85, pz, Math.PI / 2);
        if (d === 2) {
          b.cyl('scuro', 0.03, 0.03, 0.95, 6, px, 3.05, pz);
          b.box('legno', 0.42, 0.45, 0.42, px, 2.42, pz); // secchio
          b.box('legno', 1.7, 0.14, 0.5, px - 2.2, 1.75, pz + 0.9); // panca
          b.box('pietra', 0.3, 0.55, 0.45, px - 2.85, 1.48, pz + 0.9);
          b.box('pietra', 0.3, 0.55, 0.45, px - 1.55, 1.48, pz + 0.9);
        }
      }
      // edifici interni bassi con porte, finestre e comignoli
      b.box('pietra', 6.5, 4.6, 4.5, -7.6, 3.5, -4.5);
      b.tetto2('tetto', 5.2, 1.9, 7.2, -7.6, 5.8, -4.5, Math.PI / 2);
      b.box('pietra', 5.5, 4.0, 4.2, 7.8, 3.2, -4.8);
      b.tetto2('tetto', 4.9, 1.7, 6.2, 7.8, 5.2, -4.8, Math.PI / 2);
      if (d > 0) {
        finestra(b, q, -8.9, 3.9, -2.25, 0.9, 1.3, 0);
        finestra(b, q, 8.9, 3.6, -2.7, 0.9, 1.3, 0);
        for (const [x, z] of [[-6.2, -2.22], [6.7, -2.68]]) { // porte interne
          b.box('cornice', 1.35, 2.5, 0.2, x, 2.45, z);
          b.box('legno', 1.05, 2.25, 0.14, x, 2.32, z + 0.06);
          b.sfera('scuro', 0.07, x + 0.34, 2.3, z + 0.16, 1, 1, 1, 7);
        }
        comignolo(b, q, -9.3, 6.6, -4.5, 'pietra', 'scuro');
        comignolo(b, q, 9.2, 6.0, -4.8, 'pietra', 'scuro');
        if (d === 2) { // botti e casse nel cortile
          for (const [x, z] of [[-4.6, 4.6], [-3.8, 5.2], [8.9, 1.2]]) {
            b.cyl('legno', 0.42, 0.42, 0.95, 12, x, 1.68, z);
            b.toro('scuro', 0.43, 0.045, x, 1.95, z, Math.PI / 2, 0, 0, 14);
          }
          b.box('legno', 0.95, 0.95, 0.95, -5.4, 1.68, 5.0, 0.4);
          b.box('legno', 0.75, 0.75, 0.75, -5.3, 2.52, 5.05, -0.25);
        }
      }
      return b.build();
    },
  },
  // Fermata dell'autobus: pensilina con bordo luminoso, panca con divisori,
  // palina con cartello leggibile, pannello orari, percorso tattile, cestino.
  fermata_autobus: {
    larghezza: 7.4, profondita: 2.6, altezza: 3.5,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('cornice', 6.5, 0.28, 2.4, 0, 0.14, 0); // piattaforma
      b.box('accento', 6.5, 0.1, 0.14, 0, 0.3, 1.16); // bordo piattaforma
      // percorso tattile frontale: striscia e, in alta, borchie in rilievo
      b.box('luce', 6.2, 0.045, 0.42, 0, 0.3, 0.82);
      if (d === 2) for (let x = -2.85; x <= 2.86; x += 0.475) for (const dz of [-0.11, 0.11])
        b.cyl('luce', 0.055, 0.07, 0.05, 8, x, 0.34, 0.82 + dz);
      for (const x of [-2.9, 2.9]) b.cyl('accento', 0.08, 0.1, 2.55, seg(q, 12, 10, 6), x, 1.55, -0.85);
      if (d === 2) for (const x of [-2.9, 2.9]) // puntoni tetto-pali
        b.cyl('accento', 0.04, 0.04, 1.15, 6, x, 2.55, -0.45, 0, 0.85);
      b.box('accento', 6.8, 0.16, 2.5, 0, 2.92, 0, 0, 0.07); // tetto inclinato
      b.box('luce', 6.84, 0.09, 0.1, 0, 2.86, 1.24); // bordo luminoso frontale
      if (d > 0) {
        b.box('luce', 6.84, 0.07, 0.08, 0, 2.99, -1.24);
        for (const sx of [-1, 1]) b.box('luce', 0.08, 0.07, 2.5, sx * 3.4, 2.93, 0);
      }
      if (d === 2) for (const x of [-2.2, 0, 2.2]) // luci sotto il tetto
        b.sfera('luce', 0.11, x, 2.78, 0.1, 1, 0.75, 1, 10);
      if (d > 0) { // vetri posteriori e laterali con telaio
        b.box('vetro', 5.9, 1.75, 0.06, 0, 1.45, -0.95);
        b.box('vetro', 0.06, 1.75, 1.7, -3.05, 1.45, -0.1);
        if (d === 2) b.box('vetro', 0.06, 1.75, 1.7, 3.05, 1.45, -0.1);
        for (const x of [-2.95, -1.0, 1.0, 2.95]) b.box('accento', 0.09, 1.85, 0.1, x, 1.45, -0.95);
        b.box('accento', 6.0, 0.09, 0.1, 0, 2.36, -0.95);
        b.box('accento', 6.0, 0.09, 0.1, 0, 0.55, -0.95);
      }
      if (d > 0) { // pannello orari a destra, mappa generica a sinistra in alta
        b.box('accento', 1.06, 1.46, 0.07, 2.3, 1.62, -0.9);
        b.box('cornice', 0.94, 1.34, 0.08, 2.3, 1.62, -0.89);
        b.box('accento', 0.94, 0.3, 0.09, 2.3, 2.14, -0.89);
        for (let i = 0; i < 4; i++) {
          b.box('scuro', 0.62, 0.07, 0.09, 2.42, 1.84 - i * 0.24, -0.89);
          b.box(i % 2 ? 'accento' : 'luce', 0.14, 0.14, 0.09, 1.98, 1.84 - i * 0.24, -0.89);
        }
        if (d === 2) {
          b.box('accento', 1.06, 1.46, 0.07, -2.3, 1.62, -0.9);
          b.box('cornice', 0.94, 1.34, 0.08, -2.3, 1.62, -0.89);
          b.box('accento', 0.7, 0.09, 0.09, -2.3, 1.95, -0.89, 0, 0, 0.5); // tracciato generico
          b.box('accento', 0.62, 0.09, 0.09, -2.42, 1.55, -0.89, 0, 0, -0.7);
          for (const [x, y] of [[-2.58, 2.08], [-2.3, 1.78], [-2.55, 1.32], [-2.05, 1.15]])
            b.sfera('luce', 0.075, x, y, -0.86, 1, 1, 0.55, 8);
        }
      }
      // panca a doghe con divisori/braccioli
      if (d > 0) {
        for (let i = 0; i < 3; i++) b.box('legno', 3.6, 0.09, 0.15, -0.5, 0.78, -0.72 + i * 0.19);
        for (let i = 0; i < 2; i++) b.box('legno', 3.6, 0.16, 0.08, -0.5, 1.12 + i * 0.3, -0.86 - i * 0.045, 0, -0.14);
      } else b.box('legno', 3.6, 0.12, 0.55, -0.5, 0.78, -0.55);
      for (const x of [-2.0, 1.0]) b.box('accento', 0.12, 0.5, 0.5, x, 0.53, -0.55);
      if (d > 0) for (const x of [-1.7, -0.5, 0.7]) { // divisori panca
        b.box('accento', 0.07, 0.34, 0.52, x, 0.99, -0.55);
        b.box('accento', 0.09, 0.07, 0.56, x, 1.18, -0.55);
      }
      // cestino accanto alla panca
      b.cyl('accento', 0.3, 0.25, 0.68, seg(q, 14, 10, 7), 1.95, 0.62, 0.35);
      b.cyl('scuro', 0.27, 0.27, 0.08, seg(q, 14, 10, 7), 1.95, 0.98, 0.35);
      if (d > 0) b.toro('cornice', 0.3, 0.04, 1.95, 0.97, 0.35, Math.PI / 2, 0, 0, seg(q, 16, 12, 8));
      // palina con cartello grande e leggibile (bus generico, senza marchi)
      b.cyl('accento', 0.055, 0.07, 3.05, 8, 3.45, 1.52, 0.75);
      b.cyl('accento', 0.2, 0.26, 0.3, seg(q, 12, 9, 7), 3.45, 0.15, 0.75);
      b.box('accento', 0.98, 0.98, 0.08, 3.45, 2.82, 0.75);
      b.box('cornice', 0.82, 0.82, 0.09, 3.45, 2.82, 0.76);
      b.box('accento', 0.58, 0.34, 0.1, 3.45, 2.9, 0.77); // sagoma bus
      b.box('vetro', 0.5, 0.14, 0.11, 3.45, 2.97, 0.77);
      if (d > 0) {
        for (const dx of [-0.18, 0.18]) b.cyl('scuro', 0.075, 0.075, 0.11, 10, 3.45 + dx, 2.7, 0.77, 0, Math.PI / 2);
        b.box('scuro', 0.56, 0.09, 0.1, 3.45, 2.48, 0.77); // barra scritta generica
      }
      if (d === 2) b.sfera('luce', 0.09, 3.45, 3.42, 0.75, 1, 1, 1, 9); // luce palina
      return b.build();
    },
  },
  // Negozio con vetrina a ripiani e merce generica, tenda a righe con
  // bordo smerlato e insegna generica (senza marchi).
  negozio_tenda: {
    larghezza: 11.6, profondita: 11.0, altezza: 11.2,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('muro1', 10, 7.6, 8.5, 0, 3.8, 0);
      b.box('cornice', 10.35, 0.75, 8.85, 0, 0.38, 0); // zoccolo
      if (d > 0) for (const sx of [-1, 1]) { // cantonali
        b.box('cornice', 0.55, 7.6, 0.2, sx * 4.82, 3.8, 4.3);
        b.box('cornice', 0.2, 7.6, 0.55, sx * 5.05, 3.8, 4.07);
        if (d === 2) for (let y = 1.2, i = 0; y < 7.3; y += 0.95, i++)
          b.box('cornice', i % 2 ? 0.72 : 0.58, 0.36, 0.28, sx * 4.82, y, 4.34);
      }
      cornicione(b, 'cornice', 10, 8.5, 7.7, 0.35, 0.4);
      if (d === 2) for (let x = -4.6; x < 4.7; x += 0.72) // dentelli
        b.box('cornice', 0.32, 0.26, 0.24, x, 7.22, 4.52);
      b.tetto2('legno', 9.4, 1.7, 10.9, 0, 7.9, 0, Math.PI / 2);
      if (d > 0) {
        b.box('legno', 11.0, 0.2, 0.42, 0, 9.66, 0); // colmo
        comignolo(b, q, -3.1, 8.75, 0, 'cornice', 'scuro');
        antenna(b, q, 3.3, 8.55, 0, 'scuro');
        b.cyl('scuro', 0.09, 0.09, 10.4, 8, 0, 7.48, 4.62, 0, 0, Math.PI / 2); // grondaia
        for (const sx of [-1, 1])
          b.cyl('scuro', 0.07, 0.07, 7.1, 8, sx * 4.55, 3.9, 4.62);
      } else comignolo(b, q, -3.1, 8.75, 0, 'cornice', 'scuro');
      // vetrina incassata: fondo, vetro arretrato, ripiani e merce generica
      b.box('legno', 7.6, 3.1, 0.25, -0.7, 1.95, 4.18);
      b.box('vetro', 7.2, 2.8, 0.06, -0.7, 1.95, 4.3);
      b.box('legno', 7.9, 0.28, 0.4, -0.7, 3.62, 4.34);
      b.box('legno', 7.9, 0.5, 0.4, -0.7, 0.45, 4.34);
      for (const sx of [-1, 1]) b.box('legno', 0.24, 3.1, 0.4, -0.7 + sx * 3.82, 1.95, 4.34);
      if (d > 0) for (let i = 1; i < 4; i++) b.box('legno', 0.13, 2.8, 0.1, -4.15 + i * 1.72, 1.95, 4.52);
      if (d > 0) { // ripiani con merce: scatole, barattoli, sfere
        const ripiani = d === 2 ? [0.95, 1.75, 2.55] : [1.15, 2.2];
        const chiavi = ['accento', 'cornice', 'muro1', 'scuro'];
        ripiani.forEach((y, r) => {
          b.box('legno', 7.1, 0.09, 0.34, -0.7, y, 4.42);
          const n = d === 2 ? 9 : 6;
          for (let i = 0; i < n; i++) {
            const x = -3.95 + i * (6.5 / (n - 1)) + (r % 2) * 0.18, k = chiavi[(i + r) % 4];
            if ((i + r) % 3 === 0) b.cyl(k, 0.17, 0.17, 0.52, 10, x, y + 0.31, 4.42);
            else if ((i + r) % 3 === 1) b.box(k, 0.44, 0.56, 0.3, x, y + 0.33, 4.42, (i % 2) * 0.16);
            else b.sfera(k, 0.25, x, y + 0.3, 4.42, 1, 1.05, 0.8, 9);
          }
        });
        if (d === 2) { // insegna interna luminosa generica e casse a terra
          b.box('cornice', 1.7, 0.5, 0.08, -0.7, 3.18, 4.46);
          b.box('accento', 1.3, 0.22, 0.09, -0.7, 3.18, 4.47);
          b.box('legno', 0.8, 0.8, 0.8, 2.55, 0.4, 5.05, 0.35);
          b.box('legno', 0.62, 0.62, 0.62, 2.5, 1.1, 5.0, -0.2);
        }
      }
      porta(b, q, 3.9, 4.25, 1.25, 2.7, 0, 'legno');
      if (d > 0) b.box('vetro', 0.72, 1.15, 0.06, 3.9, 1.95, 4.38); // vetro porta
      insegna(b, q, 0, 4.55, 4.4, 8.6, 'accento', 'cornice');
      // tenda a strisce con mantovana smerlata sul bordo frontale
      const strisce = d === 2 ? 11 : d === 1 ? 9 : 7;
      for (let i = 0; i < strisce; i++) {
        const x = -4.3 + (i + 0.5) * (8.6 / strisce), k = i % 2 ? 'cornice' : 'accento';
        b.box(k, 8.6 / strisce, 0.09, 1.9, x, 3.86, 5.05, 0, 0.42);
        b.box(k, 8.6 / strisce, 0.42, 0.07, x, 3.32, 5.88); // mantovana
        if (d > 0) b.sfera(k, 0.21, x, 3.12, 5.88, 1.15, 0.72, 0.4, 8); // smerlo
      }
      if (d > 0) for (const x of [-4.2, 4.2]) b.cyl('legno', 0.045, 0.045, 1.9, 6, x, 3.42, 5.55, 0, 0.9);
      for (const x of [-3.2, 0, 3.2])
        finestra(b, q, x, 6.15, 4.25, 1.15, 1.5, 0,
          { persiane: d === 2 ? 'accento' : null, fioriera: d === 2 ? 'accento' : null });
      if (d > 0) for (const s of [-1, 1]) {
        finestra(b, q, s * 5, 6.15, 0, 1.1, 1.45, s * Math.PI / 2);
        if (d === 2) finestra(b, q, s * 5, 6.15, -2.6, 1.1, 1.45, s * Math.PI / 2);
      }
      // davanti: siepi in fioriera e lampione
      if (d === 2) {
        siepe(b, q, -3.3, 5.55, 2.7, 'accento', 'cornice');
        siepe(b, q, 0.6, 5.55, 2.3, 'accento', 'cornice');
        lampione(b, q, 5.75, 5.3, 'scuro', 'cornice', 3.3);
      } else if (d === 1) {
        siepe(b, q, -3.0, 5.55, 2.7, 'accento', 'cornice');
        lampione(b, q, 5.75, 5.3, 'scuro', 'cornice', 3.3);
      } else siepe(b, q, -3.0, 5.55, 2.2, 'accento', 'cornice');
      return b.build();
    },
  },
  // Negozio d'angolo con vetrine a ripiani su due lati, tende, insegna a
  // bandiera generica sull'angolo e arredo davanti a entrambe le facciate.
  negozio_angolo: {
    larghezza: 12.4, profondita: 11.6, altezza: 12.2,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('muro2', 9.5, 8.6, 9.5, 0, 4.3, 0);
      b.box('cornice', 9.85, 0.75, 9.85, 0, 0.38, 0); // zoccolo
      b.box('cornice', 10.3, 0.5, 10.3, 0, 4.05, 0); // fascia marcapiano
      if (d > 0) for (const [x, z] of [[-4.62, 4.78], [4.78, -4.62]]) {
        b.box('cornice', 0.55, 8.6, 0.2, x, 4.3, z);
        b.box('cornice', 0.2, 8.6, 0.55, z, 4.3, x);
      }
      cornicione(b, 'cornice', 9.5, 9.5, 8.7, 0.4, 0.45);
      if (d === 2) for (let x = -4.4; x < 4.5; x += 0.72) {
        b.box('cornice', 0.32, 0.26, 0.24, x, 8.18, 5.02);
        b.box('cornice', 0.24, 0.26, 0.32, 5.02, 8.18, x);
      }
      b.box('legno', 8.6, 0.7, 8.6, 0, 9.25, 0); // tetto piano ribassato
      if (d > 0) { // parapetto tetto, comignolo, antenna, volume tecnico
        for (const s of [-1, 1]) {
          b.box('cornice', 9.1, 0.55, 0.28, 0, 9.15, s * 4.45);
          b.box('cornice', 0.28, 0.55, 9.1, s * 4.45, 9.15, 0);
        }
        comignolo(b, q, -2.9, 9.55, -2.6, 'cornice', 'scuro');
        antenna(b, q, 2.9, 9.55, -2.8, 'scuro');
        if (d === 2) {
          b.box('cornice', 1.9, 1.05, 1.5, 2.4, 10.1, 1.6);
          b.cyl('scuro', 0.34, 0.34, 0.85, 12, -2.6, 10.0, 1.8);
          b.cono('scuro', 0.52, 0.42, 12, -2.6, 10.62, 1.8);
        }
      } else comignolo(b, q, -2.9, 9.55, -2.6, 'cornice', 'scuro');
      for (const ry of [0, Math.PI / 2]) {
        b.push(0, 0, 0, ry);
        b.box('legno', 7.4, 3.2, 0.25, -0.6, 1.95, 4.68);
        b.box('vetro', 7.0, 2.9, 0.06, -0.6, 1.95, 4.8);
        b.box('legno', 7.7, 0.3, 0.42, -0.6, 3.68, 4.84);
        b.box('legno', 7.7, 0.5, 0.42, -0.6, 0.45, 4.84);
        for (const sx of [-1, 1]) b.box('legno', 0.24, 3.2, 0.42, -0.6 + sx * 3.72, 1.95, 4.84);
        if (d > 0) for (let i = 1; i < 4; i++) b.box('legno', 0.13, 2.9, 0.1, -3.95 + i * 1.68, 1.95, 5.02);
        if (d > 0) { // ripiani e merce generica in vetrina
          const ripiani = d === 2 ? [1.0, 1.82, 2.64] : [1.25, 2.3];
          const chiavi = ['cornice', 'accento', 'scuro', 'muro2'];
          ripiani.forEach((y, r) => {
            b.box('legno', 6.9, 0.09, 0.34, -0.6, y, 4.92);
            const n = d === 2 ? 8 : 5;
            for (let i = 0; i < n; i++) {
              const x = -3.75 + i * (6.3 / (n - 1)) + (r % 2) * 0.16, k = chiavi[(i + r) % 4];
              if ((i + r) % 3 === 0) b.box(k, 0.46, 0.58, 0.3, x, y + 0.34, 4.92, (i % 2) * 0.14);
              else if ((i + r) % 3 === 1) b.cyl(k, 0.18, 0.18, 0.54, 10, x, y + 0.32, 4.92);
              else b.sfera(k, 0.26, x, y + 0.31, 4.92, 1, 1.05, 0.8, 9);
            }
          });
        }
        insegna(b, q, -0.6, 4.68, 4.9, 7.9, 'accento', 'cornice');
        if (d > 0) { // tendina a strisce sopra la vetrina
          const strisce = d === 2 ? 10 : 8;
          for (let i = 0; i < strisce; i++) {
            const x = -4.35 + (i + 0.5) * (7.5 / strisce), k = i % 2 ? 'cornice' : 'accento';
            b.box(k, 7.5 / strisce, 0.08, 1.35, x, 3.92, 5.42, 0, 0.45);
            b.box(k, 7.5 / strisce, 0.34, 0.07, x, 3.5, 6.02);
            if (d === 2) b.sfera(k, 0.19, x, 3.34, 6.02, 1.15, 0.7, 0.4, 8);
          }
        }
        for (const x of [-3.1, -0.6, 1.9])
          finestra(b, q, x, 6.7, 4.75, 1.2, 1.7, 0,
            { persiane: d === 2 ? 'accento' : null, fioriera: d === 2 ? 'accento' : null });
        b.pop();
      }
      if (d === 2) for (const ry of [Math.PI, -Math.PI / 2]) { // finestre retro in alta
        b.push(0, 0, 0, ry);
        for (const x of [-2.4, 0.6]) finestra(b, q, x, 6.7, 4.75, 1.15, 1.6, 0);
        b.pop();
      }
      porta(b, q, 3.55, 4.75, 1.3, 2.8, 0, 'accento');
      if (d > 0) {
        b.box('vetro', 0.78, 1.25, 0.06, 3.55, 2.0, 4.88);
        b.box('cornice', 2.1, 0.14, 1.0, 3.55, 3.12, 5.2); // pensilina porta
      }
      // insegna a bandiera generica sull'angolo, con braccio e lampadine
      b.cyl('legno', 0.05, 0.05, 1.8, 6, 4.95, 4.3, 4.95, 0, Math.PI / 2, Math.PI / 4);
      if (d > 0) b.toro('legno', 0.42, 0.045, 4.98, 3.98, 4.98, 0, Math.PI / 4, 0, 10, Math.PI / 2);
      b.box('accento', 1.25, 1.25, 0.1, 5.55, 3.62, 5.55, Math.PI / 4);
      b.box('cornice', 0.78, 0.78, 0.12, 5.55, 3.62, 5.55, Math.PI / 4);
      b.box('accento', 0.42, 0.42, 0.13, 5.55, 3.62, 5.55, Math.PI / 4);
      if (d === 2) for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        b.sfera('cornice', 0.07, 5.55 + Math.cos(a) * 0.52 * Math.SQRT1_2, 3.62 + Math.sin(a) * 0.52,
          5.55 - Math.cos(a) * 0.52 * Math.SQRT1_2, 1, 1, 1, 7);
      }
      // siepi davanti alle due facciate e lampione d'angolo
      if (d === 2) {
        siepe(b, q, -3.1, 5.85, 2.8, 'accento', 'cornice');
        b.push(5.85, 0, -3.1, Math.PI / 2); siepe(b, q, 0, 0, 2.8, 'accento', 'cornice'); b.pop();
        lampione(b, q, 6.15, 6.15, 'scuro', 'cornice', 3.3);
        b.cyl('cornice', 0.5, 0.4, 0.65, 11, -5.35, 0.33, 5.5);
        b.sfera('accento', 0.62, -5.35, 1.18, 5.5, 1, 0.95, 1, 10);
      } else if (d === 1) {
        siepe(b, q, -3.1, 5.85, 2.8, 'accento', 'cornice');
        lampione(b, q, 6.15, 6.15, 'scuro', 'cornice', 3.3);
      } else siepe(b, q, -3.1, 5.85, 2.2, 'accento', 'cornice');
      return b.build();
    },
  },
};
