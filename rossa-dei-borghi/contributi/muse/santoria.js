// Santoria — citta' di mare
// Modelli per La Rossa dei Borghi (contributi/muse). File autonomo: nessun
// file condiviso, helper duplicati di proposito in ogni file citta'.
// Formato: MODELLI = { nome: { crea(qualita), larghezza, profondita, altezza } }
// qualita: 'alta' | 'media' | 'leggera'. Metri, Y in alto, base a y=0,
// centrato in x=0/z=0, facciata principale verso +Z.
// Geometrie unite per materiale (mergeGeometries): max 6 mesh per modello.
// Dettaglio pensato per leggersi a 20-80 m: elementi grandi, contrasti
// geometrici (righe, persiane, parapetti pieni, file di tegole), niente
// micro-dettaglio invisibile. Niente luci, niente timer, niente marchi.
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
  // Spicchio di cono (per ombrelloni a spicchi colorati geometrici).
  spicchio(k, r, h, s, thetaStart, thetaLen, x = 0, y = 0, z = 0) {
    this.push(x, y, z);
    this.add(new THREE.CylinderGeometry(0.02, r, h, s, 1, false, thetaStart, thetaLen), k);
    this.pop();
  }
  sfera(k, r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, s = 10) {
    this.push(x, y, z); this.add(new THREE.SphereGeometry(r, s, Math.max(4, Math.round(s * 0.7))).scale(sx, sy, sz), k); this.pop();
  }
  toro(k, R, t, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 16, arco = Math.PI * 2) {
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.TorusGeometry(R, t, 6, s, arco), k); this.pop();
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

// Finestra GRANDE e leggibile: vetro scuro luminoso in rilievo, telaio
// bianco spesso, davanzale sporgente, persiane colorate evidenti con
// lamelle. (x,y,z) centro sulla superficie, ry orienta la normale (0=+Z).
function finestra(b, q, x, y, z, w, h, ry = 0, op = {}) {
  const d = det(q);
  b.push(x, y, z, ry);
  if (d === 0) {
    b.box('vetro', w, h, 0.16, 0, 0, 0.05);
    if (!op.persiane) b.box('cornice', w + 0.5, 0.22, 0.38, 0, -h / 2 - 0.11, 0.12); // davanzale
    if (op.persiane) {
      b.box(op.persiane, w * 0.58, h + 0.18, 0.13, -w / 2 - w * 0.36, 0, 0.06);
      b.box(op.persiane, w * 0.58, h + 0.18, 0.13, w / 2 + w * 0.36, 0, 0.06);
    }
  } else if (op.semplice) {
    // fianchi/retro: vetro grande, davanzale, persiane evidenti
    b.box('cornice', w + 0.44, h + 0.44, 0.2, 0, 0, 0.02);
    b.box('vetro', w, h, 0.14, 0, 0, 0.12);
    b.box('cornice', w + 0.66, 0.24, 0.48, 0, -h / 2 - 0.3, 0.16);
    if (op.persiane) {
      b.box(op.persiane, w * 0.58, h + 0.22, 0.14, -w / 2 - w * 0.38, 0, 0.1);
      b.box(op.persiane, w * 0.58, h + 0.22, 0.14, w / 2 + w * 0.38, 0, 0.1);
    }
  } else {
    b.box('cornice', w + 0.36, h + 0.36, 0.24, 0, 0, 0.03); // telaio bianco spesso
    b.box('vetro', w, h, 0.16, 0, 0, 0.14); // vetro in rilievo
    b.box('cornice', 0.13, h, 0.1, 0, 0, 0.24); // montante centrale spesso
    if (d === 2) b.box('cornice', w, 0.13, 0.1, 0, h * 0.18, 0.24); // traversa
    b.box('cornice', w + 0.7, 0.24, 0.52, 0, -h / 2 - 0.32, 0.18); // davanzale sporgente
    b.box('cornice', w + 0.8, 0.34, 0.46, 0, h / 2 + 0.4, 0.14); // architrave grande
    if (op.persiane) {
      const kp = op.persiane, pw = w * 0.54;
      for (const s of [-1, 1]) {
        b.box(kp, pw, h + 0.26, 0.15, s * (w / 2 + pw / 2 + 0.2), 0, 0.11);
        if (d === 2) b.box(kp, pw - 0.14, 0.18, 0.12, s * (w / 2 + pw / 2 + 0.2), 0, 0.22); // lamella centrale
      }
    }
    if (op.fioriera && d === 2) {
      b.box(op.fioriera, w + 0.4, 0.36, 0.52, 0, -h / 2 - 0.62, 0.28);
      b.box('verde', w + 0.2, 0.32, 0.44, 0, -h / 2 - 0.32, 0.28);
      for (let i = 0; i < 3; i++)
        b.box(op.fiori || 'cornice', 0.32, 0.32, 0.32, -w / 3 + i * (w / 3), -h / 2 - 0.12, 0.3, i * 0.8);
    }
  }
  b.pop();
}

// Portale d'ingresso vero: colonne, trabeazione, frontone, pensilina a
// righe, scalinata larga, lanterne grandi, porta doppia con vetri. Base y=0,
// (x,z) sul filo facciata.
function portale(b, q, x, z, op = {}) {
  const d = det(q), kPorta = op.porta || 'verde', kTenda = op.tenda || 'verde';
  b.push(x, 0, z);
  if (d === 0) { // leggera: portale in silhouette, pochi pezzi grandi
    b.box('cornice', 4.0, 0.35, 1.6, 0, 0.17, 0.8);
    b.box('scuro', 2.35, 3.15, 0.22, 0, 2.28, 0.02);
    for (const s of [-1, 1]) {
      b.box(kPorta, 1.02, 3.0, 0.16, s * 0.54, 2.22, 0.12);
      b.box('vetro', 0.66, 1.25, 0.1, s * 0.54, 2.95, 0.22);
      b.box('cornice', 0.55, 3.9, 0.55, s * 1.72, 2.3, 0.62);
    }
    b.box('cornice', 4.35, 0.48, 1.35, 0, 4.85, 0.45);
    b.tetto2(op.frontone || 'cornice', 4.5, 0.85, 1.3, 0, 5.09, 0.45, Math.PI / 2);
    b.pop(); return;
  }
  // scalinata larga a tre gradini
  b.box('cornice', 4.3, 0.24, 1.6, 0, 0.12, 0.8);
  b.box('cornice', 3.8, 0.24, 1.25, 0, 0.36, 0.62);
  b.box('cornice', 3.3, 0.24, 0.95, 0, 0.6, 0.47);
  // porta doppia grande con vetri e maniglie
  b.box('scuro', 2.35, 3.15, 0.22, 0, 2.28, 0.02);
  for (const s of [-1, 1]) {
    b.box(kPorta, 1.02, 3.0, 0.16, s * 0.54, 2.22, 0.12);
    b.box('vetro', 0.66, 1.25, 0.1, s * 0.54, 2.95, 0.22);
    b.box(kPorta, 0.66, 0.85, 0.08, s * 0.54, 1.55, 0.22);
    if (d === 2) b.sfera('cornice', 0.11, s * 0.16, 2.1, 0.3, 1, 1, 1, 7);
  }
  b.box('vetro', 2.0, 0.5, 0.12, 0, 4.02, 0.1); // sopraluce
  // colonne con base e capitello
  for (const s of [-1, 1]) {
    b.box('cornice', 0.62, 0.5, 0.62, s * 1.72, 0.95, 0.62);
    b.cyl('cornice', 0.27, 0.31, 2.55, seg(q, 14, 11, 8), s * 1.72, 2.48, 0.62);
    b.box('cornice', 0.68, 0.34, 0.68, s * 1.72, 3.92, 0.62);
  }
  b.box('cornice', 4.35, 0.44, 1.35, 0, 4.3, 0.45); // trabeazione
  b.tetto2(op.frontone || 'cornice', 4.5, 0.8, 1.3, 0, 4.52, 0.45, Math.PI / 2);
  b.box(op.frontone || 'cornice', 4.5, 0.2, 1.42, 0, 4.55, 0.45); // gronda frontone
  // pensilina a righe geometriche tra le colonne
  if (d > 0) {
    const n = 5;
    for (let i = 0; i < n; i++)
      b.box(i % 2 ? 'cornice' : kTenda, 3.5 / n, 0.1, 1.35, -1.75 + ((i + 0.5) * 3.5) / n, 3.95, 0.72, 0, 0.34);
  }
  // lanterne grandi ai lati
  for (const s of [-1, 1]) lanterna(b, q, s * 2.55, 3.1, 0.1);
  b.pop();
}

// Lanterna da ingresso GRANDE: braccio, vetro luminoso, cappello a cono.
function lanterna(b, q, x, y, z) {
  const d = det(q);
  b.box('scuro', 0.1, 0.1, 0.85, x, y + 0.62, z + 0.4);
  b.box('vetro', 0.5, 0.72, 0.5, x, y, z + 0.78);
  b.box('scuro', 0.62, 0.12, 0.62, x, y - 0.42, z + 0.78);
  b.cono('scuro', 0.55, 0.45, seg(q, 10, 8, 6), x, y + 0.58, z + 0.78);
  if (d === 2) b.sfera('scuro', 0.11, x, y + 0.9, z + 0.78, 1, 1, 1, 7);
}

// Balcone profondo e leggibile: soletta spessa con mensole, parapetto
// pieno colorato con corrimano bianco OPPURE ringhiera a pali spessi,
// fioriera grande con fiori grandi. (x,y,z) sul filo facciata, y = piano.
function balcone(b, q, x, y, z, w, prof = 1.5, ry = 0, op = {}) {
  const d = det(q);
  const kPar = op.parapetto || 'cornice', kFior = op.fioriera || 'tetto', kFiori = op.fiori || 'cornice';
  b.push(x, y, z, ry);
  b.box('cornice', w, 0.28, prof, 0, -0.14, prof / 2); // soletta spessa
  if (d === 0) {
    b.box(kPar, w, 0.95, 0.18, 0, 0.47, prof - 0.1); // parapetto pieno
    b.pop(); return;
  }
  b.box(op.bordo || 'scuro', w, 0.18, 0.16, 0, -0.34, prof - 0.06); // bordo scuro sotto
  if (d === 2) for (const sx of [-w / 2 + 0.45, w / 2 - 0.45])
    b.box('cornice', 0.32, 0.8, 1.0, sx, -0.66, 0.48); // mensole grandi
  if (op.tipo === 'ringhiera') {
    const alt = 1.08;
    b.box('cornice', w, 0.18, 0.22, 0, alt, prof - 0.1); // corrimano bianco spesso
    const n = Math.max(3, Math.round(w / (d === 2 ? 0.45 : 0.75)));
    for (let i = 0; i <= n; i++)
      b.box('scuro', 0.1, alt, 0.1, -w / 2 + 0.12 + (i * (w - 0.24)) / n, alt / 2, prof - 0.1);
    for (const s of [-1, 1]) b.box(kPar, 0.16, 0.85, prof - 0.15, s * (w / 2 - 0.09), 0.48, prof / 2);
  } else {
    b.box(kPar, w, 0.82, 0.2, 0, 0.41, prof - 0.1); // parapetto pieno colorato
    b.box('cornice', w + 0.18, 0.22, 0.4, 0, 0.93, prof - 0.1); // corrimano bianco
    for (const s of [-1, 1]) {
      b.box(kPar, 0.2, 0.82, prof - 0.15, s * (w / 2 - 0.1), 0.41, prof / 2);
      if (d === 2) b.box('cornice', 0.36, 1.2, 0.36, s * (w / 2 - 0.13), 0.6, prof - 0.13); // pilastrino
    }
  }
  // fioriera grande: cassetta, siepe, fiori grandi a scatola
  const fw = Math.min(w - 0.8, 2.8);
  b.box(kFior, fw, 0.38, 0.54, 0, 1.16, prof - 0.13);
  b.box('verde', fw - 0.15, 0.36, 0.46, 0, 1.5, prof - 0.13);
  const nf = d === 2 ? 5 : 2;
  for (let i = 0; i < nf; i++)
    b.box(kFiori, 0.3, 0.3, 0.3, -fw / 2 + ((i + 0.5) * fw) / nf, 1.76, prof - 0.06, i * 0.9);
  b.pop();
}

// Tenda da sole a RIGHE GEOMETRICHE grandi (colore/bianco), mantovana a
// righe, bracci. (x,y,z) sul filo facciata, y quota di attacco.
function tenda(b, x, y, z, w, k, ry = 0, prof = 1) {
  b.push(x, y, z, ry);
  const n = 6;
  for (let i = 0; i < n; i++)
    b.box(i % 2 ? 'cornice' : k, w / n, 0.1, 1.45 * prof, -w / 2 + ((i + 0.5) * w) / n, 0, 0.66 * prof, 0, 0.52);
  b.box(k, w, 0.44, 0.09, 0, -0.56 * prof, 1.28 * prof); // mantovana
  b.box('cornice', w, 0.16, 0.1, 0, -0.82 * prof, 1.28 * prof);
  for (const s of [-1, 1]) b.box('scuro', 0.08, 0.08, 1.4 * prof, s * (w / 2 - 0.1), -0.28 * prof, 0.62 * prof, 0, 0.52);
  b.pop();
}

// Panni stesi GRANDI e colorati su filo spesso. (x,y,z) centro del filo.
function panni(b, x, y, z, w, colori, ry = 0) {
  b.push(x, y, z, ry);
  b.cyl('scuro', 0.035, 0.035, w + 0.5, 6, 0, 0, 0, 0, 0, Math.PI / 2);
  const alt = [1.25, 0.9, 1.4, 1.0, 1.15, 0.85];
  const n = Math.max(3, Math.round(w / 1.15));
  for (let i = 0; i < n; i++) {
    const h = alt[i % alt.length], cw = w / n - 0.16;
    const cx = -w / 2 + ((i + 0.5) * w) / n;
    b.box(colori[i % colori.length], cw, h, 0.07, cx, -h / 2 - 0.05, 0, (i % 2 ? 0.09 : -0.07));
  }
  b.pop();
}

// Siepe grande in fioriera con fiori, davanti a palazzo/terrazza.
function siepeFronte(b, q, x, z, w, yBase = 0, kFiori = 'cornice') {
  const d = det(q);
  b.box('cornice', w, 0.62, 0.95, x, yBase + 0.31, z);
  if (d === 0) { b.box('verde', w - 0.15, 0.85, 0.8, x, yBase + 1.05, z); return; }
  b.box('scuro', w + 0.1, 0.16, 1.02, x, yBase + 0.68, z);
  const n = d === 2 ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const sx = x - w / 2 + ((i + 0.5) * w) / n;
    b.sfera('verde', 0.55, sx, yBase + 1.12, z, 1.2, 0.82, 0.95, seg(q, 8, 7, 6));
    if (d === 2) b.box(kFiori, 0.3, 0.3, 0.3, sx + 0.22, yBase + 1.45, z + 0.3, i * 0.9);
  }
}

// Alberello in vaso grande: tronco spesso, chioma a tre sfere basse.
function albero(b, q, x, z, scala = 1) {
  const d = det(q), s = seg(q, 9, 8, 6);
  b.cyl('cornice', 0.62 * scala, 0.78 * scala, 0.85 * scala, seg(q, 12, 10, 8), x, 0.42 * scala, z);
  b.cyl('scuro', 0.16 * scala, 0.24 * scala, 1.9 * scala, 8, x, 1.55 * scala, z);
  b.sfera('verde', 1.25 * scala, x, 3.15 * scala, z, 1, 1.05, 1, s);
  if (d > 0) {
    b.sfera('verde', 0.85 * scala, x + 0.85 * scala, 2.6 * scala, z + 0.25 * scala, 1, 1, 1, s);
    if (d === 2) b.sfera('verde', 0.75 * scala, x - 0.8 * scala, 2.75 * scala, z - 0.2 * scala, 1, 1, 1, s);
  }
}
// Cornicione GRANDE a due fasce sporgenti + mensole (alta).
function cornicione(b, q, w, dep, y) {
  b.box('cornice', w + 0.95, 0.42, dep + 0.95, 0, y, 0);
  if (det(q) === 0) return;
  b.box('cornice', w + 0.55, 0.34, dep + 0.55, 0, y - 0.38, 0);
  if (det(q) === 2) {
    const n = Math.max(3, Math.round(w / 2.4));
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / n;
      b.box('cornice', 0.34, 0.5, 0.6, x, y - 0.78, dep / 2 + 0.18);
      b.box('cornice', 0.34, 0.5, 0.6, x, y - 0.78, -dep / 2 - 0.18);
    }
  }
}

// Comignolo grande con cappello a quota base y.
function comignolo(b, q, x, y, z, k = 'cornice', kCappello = 'tetto') {
  b.box(k, 0.95, 1.7, 0.95, x, y + 0.85, z);
  if (det(q) > 0) b.box(kCappello, 1.3, 0.32, 1.3, x, y + 1.85, z);
  if (det(q) === 2) b.cyl('scuro', 0.3, 0.36, 0.5, 9, x, y + 2.2, z);
}
// Antenna spessa o bandiera sul tetto.
function antenna(b, q, x, y, z) {
  if (det(q) === 0) return;
  b.cyl('scuro', 0.06, 0.09, 2.2, 7, x, y + 1.1, z);
  b.box('scuro', 1.7, 0.1, 0.1, x, y + 2.0, z);
  b.box('scuro', 1.3, 0.1, 0.1, x, y + 1.6, z, Math.PI / 2);
  if (det(q) === 2) b.box('scuro', 0.95, 0.1, 0.1, x, y + 1.25, z);
}
function bandiera(b, q, x, y, z, k = 'tetto', kAsta = 'scuro', h = 4.2) {
  b.cyl(kAsta, 0.07, 0.1, h, 8, x, y + h / 2, z);
  b.box(k, 2.1, 1.25, 0.08, x + 1.1, y + h - 0.85, z);
  b.box('cornice', 2.1, 0.42, 0.1, x + 1.1, y + h - 0.85, z);
  if (det(q) === 2) b.sfera(k, 0.16, x, y + h + 0.16, z, 1, 1, 1, 8);
}

// ---- Materiali Santoria: colori saturi da borgo di mare, contrasti forti ----
// Intonaco: velature verticali marcate e grana, fascia d'ombra in basso.
const texIntonaco = tono => texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = tono; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) {
    g.fillStyle = i % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(90,50,20,0.09)';
    g.fillRect((i * w) / 14, 0, w / 28, h);
  }
  for (let i = 0; i < 3200; i++) {
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.13)' : 'rgba(80,45,15,0.12)';
    g.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  }
  const grad = g.createLinearGradient(0, h * 0.8, 0, h);
  grad.addColorStop(0, 'rgba(70,40,15,0)');
  grad.addColorStop(1, 'rgba(70,40,15,0.28)');
  g.fillStyle = grad; g.fillRect(0, h * 0.8, w, h * 0.2);
}, 2, 2);
// Tegole: file di coppi con ombra forte sotto ogni fila.
const texTegole = texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#b23a1e'; g.fillRect(0, 0, w, h);
  const righe = 6, cols = 8;
  for (let r = 0; r < righe; r++) {
    const y = (r * h) / righe;
    for (let c = 0; c < cols; c++) {
      const x = (c * w) / cols + (r % 2 ? w / (2 * cols) : 0);
      const grad = g.createLinearGradient(x, 0, x + w / cols, 0);
      grad.addColorStop(0, 'rgba(70,20,8,0.55)');
      grad.addColorStop(0.45, 'rgba(255,170,110,0.35)');
      grad.addColorStop(1, 'rgba(70,20,8,0.55)');
      g.fillStyle = grad;
      g.fillRect(x % w, y, w / cols, h / righe);
    }
    g.fillStyle = 'rgba(60,15,5,0.75)';
    g.fillRect(0, y + h / righe - 7, w, 7); // ombra della fila
    g.fillStyle = 'rgba(255,190,140,0.35)';
    g.fillRect(0, y, w, 3);
  }
}, 4, 3);
// Legno a tavole: assi con fughe scure e venature, per pedane e banchina.
const texLegno = texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#b07a42'; g.fillRect(0, 0, w, h);
  const assi = 6;
  for (let i = 0; i < assi; i++) {
    const y = (i * h) / assi;
    g.fillStyle = i % 2 ? 'rgba(255,215,160,0.16)' : 'rgba(90,50,20,0.16)';
    g.fillRect(0, y, w, h / assi);
    g.fillStyle = 'rgba(55,30,10,0.85)';
    g.fillRect(0, y, w, 4); // fuga tra le assi
    for (let v = 0; v < 7; v++) {
      g.strokeStyle = 'rgba(95,55,25,0.4)'; g.lineWidth = 1.6;
      g.beginPath();
      const yy = y + 8 + v * 5;
      g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + 3, w * 0.7, yy - 3, w, yy + 2); g.stroke();
    }
  }
}, 2, 2);
// Paglia: fili dorati fitti e fasce orizzontali d'ombra (strati del tetto).
const texPaglia = texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#dfae54'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    g.strokeStyle = ['rgba(140,90,25,0.65)', 'rgba(255,230,160,0.7)', 'rgba(175,120,45,0.65)'][i % 3];
    g.lineWidth = 2.2;
    const x = Math.random() * w, y = Math.random() * h, a = Math.PI / 2 + (Math.random() - 0.5) * 0.7;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 42, y + Math.sin(a) * 42); g.stroke();
  }
  for (let r = 0; r < 4; r++) {
    g.fillStyle = 'rgba(110,70,20,0.45)';
    g.fillRect(0, (r * h) / 4 + h / 4 - 8, w, 8);
  }
}, 3, 3);
// Pietra a blocchi grandi con fughe scure, per banchina e basamento faro.
const texPietra = texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#c4b9a4'; g.fillRect(0, 0, w, h);
  const righe = 4;
  for (let r = 0; r < righe; r++) {
    const y = (r * h) / righe, off = r % 2 ? w / 4 : 0;
    for (let c = -1; c < 3; c++) {
      const x = off + (c * w) / 2;
      g.fillStyle = ['rgba(255,252,240,0.22)', 'rgba(85,72,52,0.2)', 'rgba(255,255,255,0.08)'][(r + c + 4) % 3];
      g.fillRect(x + 3, y + 3, w / 2 - 6, h / righe - 6);
    }
    g.fillStyle = 'rgba(65,55,40,0.8)'; g.fillRect(0, y, w, 5);
  }
  for (let i = 0; i < 1200; i++) {
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(65,55,40,0.14)';
    g.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  }
}, 3, 2);
const MATS = {
  muro1: mat(0xffb81e, { map: texIntonaco('#ffb81e') }), // giallo sole carico
  muro2: mat(0xff5a36, { map: texIntonaco('#ff5a36') }), // corallo vivo
  muro3: mat(0x1fae9d, { map: texIntonaco('#1fae9d') }), // verde acqua carico
  muro4: mat(0xff7d9c, { map: texIntonaco('#ff7d9c') }), // rosa carico
  muro5: mat(0x2f8fe0, { map: texIntonaco('#2f8fe0') }), // azzurro mare carico
  cornice: mat(0xfffaf0, { r: 0.7 }),
  vetro: mat(0x155e7d, { r: 0.15, m: 0.35, e: 0x0d3a52, ei: 0.85 }), // vetro scuro luminoso
  scuro: mat(0x2e3942, { r: 0.8 }),
  tetto: mat(0xc2401f, { map: texTegole, r: 0.92 }), // tegole terracotta
  accento: mat(0x0b7d8c, { r: 0.55 }), // petrolio vivo
  verde: mat(0x1e9450, { r: 0.9 }), // persiane, siepi, cupola
  legno: mat(0xb07a42, { map: texLegno, r: 0.85 }),
  pietra: mat(0xc4b9a4, { map: texPietra, r: 0.95 }),
  metallo: mat(0x5a666f, { r: 0.38, m: 0.75 }),
  paglia: mat(0xdfae54, { map: texPaglia, r: 1 }),
  bianco: mat(0xfdfdf6, { r: 0.6 }),
  rosso: mat(0xd81f36, { r: 0.55 }), // faro, salvagente, scafo, spicchi
};

// Palazzo colorato parametrico, sagome diverse: balconi, logge ad arco,
// torretta con cupola, terrazze a scalini, bovindo vetrato. Fianchi e retro
// trattati come la facciata (finestre grandi, persiane, marcapiano, lesene)
// perche' in gioco si gira intorno. Max 6 materiali per palazzo.
function palazzo(q, op) {
  const b = new B(), d = det(q);
  const { w, dep, piani, muro, variante } = op;
  const hp = 3.15, H = piani * hp + 1.0;
  const acc = op.accento; // 'verde' oppure 'accento'
  // zoccolo alto bianco con fascia scura
  b.box('cornice', w + 0.7, 1.0, dep + 0.7, 0, 0.5, 0);
  b.box('scuro', w + 0.85, 0.28, dep + 0.85, 0, 1.05, 0);
  if (variante === 'scalini') {
    for (let p = 0; p < piani; p++) {
      const arr = p * 1.35;
      b.box(muro, w, hp, dep - arr, 0, 1.0 + p * hp + hp / 2, -arr / 2);
      // terrazza: soletta sporgente + parapetto pieno frontale
      b.box('cornice', w + 0.6, 0.34, dep - arr + 0.6, 0, 1.0 + (p + 1) * hp + 0.1, -arr / 2);
      if (p > 0) {
        const zt = dep / 2 - arr + 0.32, yt = 1.0 + p * hp + 0.32;
        b.box(acc, w - 0.4, 0.72, 0.2, 0, yt + 0.36, zt);
        if (d > 0) b.box('cornice', w - 0.2, 0.2, 0.38, 0, yt + 0.82, zt);
        if (d === 2) for (let i = 0; i < 4; i++)
          b.box(i % 2 ? 'cornice' : 'verde', 0.44, 0.44, 0.44, -w / 2 + 1.9 + i * ((w - 3.8) / 3), yt + 1.12, zt, i * 0.8);
      }
    }
  } else {
    b.box(muro, w, piani * hp, dep, 0, 1.0 + (piani * hp) / 2, 0);
  }
  // lesene verticali bianche: angoli + tra le colonne, fronte e fianchi
  const colonne = op.colonne;
  if (variante !== 'scalini' && d > 0) {
    for (let c = 0; c <= colonne; c++) {
      const x = -w / 2 + (c * w) / colonne;
      b.box('cornice', 0.42, piani * hp, 0.26, x, 1.0 + (piani * hp) / 2, dep / 2 + 0.05);
      if (d === 2) b.box('cornice', 0.42, piani * hp, 0.26, x, 1.0 + (piani * hp) / 2, -dep / 2 - 0.05);
    }
    for (const s of [-1, 1]) for (const zz of [-dep / 2, 0, dep / 2])
      b.box('cornice', 0.26, piani * hp, 0.42, s * (w / 2 + 0.05), 1.0 + (piani * hp) / 2, zz);
  }
  for (let p = 0; p < piani; p++) {
    const y = 1.0 + p * hp + 1.85;
    const zf = variante === 'scalini' ? dep / 2 - p * 1.35 : dep / 2;
    // fascia marcapiano bianca sporgente a ogni piano
    if (variante !== 'scalini')
      b.box('cornice', w + 0.42, 0.3, dep + 0.42, 0, 1.0 + (p + 1) * hp - 0.05, 0);
    for (let c = 0; c < colonne; c++) {
      const x = -w / 2 + ((c + 0.5) * w) / colonne;
      if (p === 0 && Math.abs(x) < 1.6) continue; // portale centrale
      if (variante === 'bovindo' && c === Math.floor(colonne / 2) && p > 0) continue;
      if (variante === 'torretta' && c === colonne - 1) continue; // torretta d'angolo
      const pf = p > 0 && variante !== 'finestre';
      const pers = op.persiane[(p + c) % 3 === 0 ? 1 : 0];
      if (p === 0) {
        // vetrina / finestra grande del piano terra con tenda a righe
        finestra(b, q, x, y - 0.15, zf, 1.85, 2.35, 0, { persiane: null });
        if (d > 0) tenda(b, x, y + 1.55, zf + 0.1, 2.9, acc);
      } else {
        finestra(b, q, x, y, zf, pf ? 1.55 : 1.3, pf ? 2.45 : 1.8, 0,
          { persiane: pers, fioriera: d === 2 && op.fioriera && pf ? op.fiorieraBalcone : null, fiori: op.fiori });
      }
      if (pf && variante === 'balconi') {
        balcone(b, q, x, y - 1.32, zf, 3.15, 1.55, 0,
          { tipo: (p + c) % 2 ? 'ringhiera' : 'pieno', parapetto: acc, fioriera: op.fiorieraBalcone, fiori: op.fiori, bordo: 'scuro' });
        if (d === 2) tenda(b, x, y + 1.72, zf + 0.12, 3.0, acc);
      }
      if (pf && (variante === 'scalini' || variante === 'torretta') && d === 2)
        tenda(b, x, y + 1.72, zf + 0.12, 2.85, acc);
      if (pf && variante === 'logge') {
        // loggia ad arco grande: pilastri spessi, arco a segmenti, parapetto
        const zl = zf + 1.45;
        for (const s of [-1, 1]) {
          b.box('cornice', 0.42, hp + 0.1, 0.42, x + s * 1.5, y - 0.25, zl);
          if (d > 0) b.box(acc, 0.55, 0.4, 0.55, x + s * 1.5, y + 1.28, zl); // capitello colorato
        }
        if (d === 0) {
          b.box('cornice', 3.5, 0.55, 0.45, x, y + 1.75, zl);
        } else {
          for (let i = 0; i < 5; i++) { // arco a tutto sesto a segmenti spessi
            const a = (i / 4) * Math.PI;
            b.box(acc, 0.95, 0.42, 0.45, x + Math.cos(a) * 1.5, y + 1.05 + Math.sin(a) * 1.05, zl, 0, 0, a + Math.PI / 2);
          }
          b.box('cornice', 0.5, 0.95, 0.52, x, y + 2.25, zl); // chiave d'arco bianca
        }
        if (d > 0) b.box('cornice', 3.45, 0.34, 1.85, x, y + 2.42, zf + 0.72); // soffitto loggia
        balcone(b, q, x, y - 1.32, zf, 3.3, 1.5, 0,
          { tipo: 'pieno', parapetto: acc, fioriera: op.fiorieraBalcone, fiori: op.fiori, bordo: 'scuro' });
        if (d === 2 && p === piani - 1) panni(b, x, y - 0.05, zl + 0.35, 2.7, op.panni);
      }
    }
    // fianchi: finestre grandi con persiane come in facciata
    const nSide = d === 0 ? 0 : 2;
    for (const s of [-1, 1]) for (let i = 0; i < nSide; i++) {
      const zz = nSide === 1 ? 0 : -dep / 4 + i * dep / 2;
      if (variante === 'torretta' && s > 0 && zz > 0) continue;
      finestra(b, q, s * w / 2, y, zz, 1.35, 2.0, s * Math.PI / 2,
        { semplice: true, persiane: d > 0 ? op.persiane[(p + i) % 3 === 0 ? 1 : 0] : null });
      if (d === 2 && p > 0 && i === 0 && variante !== 'scalini')
        tenda(b, s * w / 2, y + 1.55, zz, 2.3, acc, s * Math.PI / 2, 0.85);
    }
    // retro in alta: finestre semplici con persiane
    if (d === 2) for (let c = 0; c < colonne; c++)
      finestra(b, q, -w / 2 + ((c + 0.5) * w) / colonne, y, -dep / 2, 1.3, 1.9, Math.PI,
        { semplice: true, persiane: op.persiane[c % 3 === 0 ? 1 : 0] });
  }
  // panni stesi grandi, posizione secondo la variante
  if (d === 2 && variante === 'balconi') {
    panni(b, -w / 4 - 0.3, 1.0 + 2 * hp + 1.7, dep / 2 + 1.85, 5.2, op.panni);
    panni(b, w / 4 + 0.3, 1.0 + 3 * hp + 1.7, dep / 2 + 1.85, 5.2, op.panni);
  }
  if (d === 2 && variante === 'scalini')
    panni(b, 0, 1.0 + 3 * hp + 1.55, dep / 2 - 3 * 1.35 + 1.7, 5.8, op.panni);
  if (d === 2 && variante === 'torretta')
    panni(b, -1.6, H - 0.75, dep / 2 + 0.75, 6.4, op.panni);
  if (d === 2 && variante === 'bovindo')
    panni(b, w / 2 + 0.65, H - 1.9, -0.6, 5.8, op.panni, Math.PI / 2);
  if (d === 2) { // grondaie verticali agli angoli frontali + targa civica
    for (const s of [-1, 1]) {
      if (variante === 'scalini') { // sui fianchi, la fronte arretra a scalini
        b.cyl('scuro', 0.09, 0.09, H - 0.6, 7, s * (w / 2 + 0.32), (H - 0.6) / 2 + 0.4, dep / 2 - 0.4);
      } else {
        b.cyl('scuro', 0.09, 0.09, H - 0.6, 7, s * (w / 2 - 0.35), (H - 0.6) / 2 + 0.4, dep / 2 + 0.32);
        b.cyl('scuro', 0.09, 0.09, 0.7, 7, s * (w / 2 - 0.35), 0.55, dep / 2 + 0.55, 0, 0.7);
      }
    }
    b.box(acc, 0.85, 0.65, 0.12, 2.35, 2.9, dep / 2 + 0.18); // targa colorata
    b.box('cornice', 0.6, 0.4, 0.08, 2.35, 2.9, dep / 2 + 0.26);
  }
  // ingresso: portale vero (sul bovindo se presente), siepi, albero
  const zPorta = variante === 'bovindo' ? dep / 2 + 1.45 : dep / 2;
  portale(b, q, 0, zPorta, { porta: acc, tenda: acc, frontone: op.frontone });
  for (const s of [-1, 1])
    siepeFronte(b, q, s * (variante === 'bovindo' ? 3.0 : 3.35), dep / 2 + (variante === 'bovindo' ? 1.9 : 1.05), 2.6, 0, op.fiori);
  if (d > 0) albero(b, q, op.alberoX * (w / 2 - 1.9), dep / 2 + 0.35, 0.92);
  if (variante === 'bovindo') {
    // bovindo vetrato grande con fasce bianche a ogni piano
    b.box(muro, 3.5, piani * hp - 0.2, 1.55, 0, 1.0 + (piani * hp - 0.2) / 2, dep / 2 + 0.72);
    for (let p = 1; p < piani; p++) {
      const y = 1.0 + p * hp + 1.85;
      b.box('cornice', 3.85, 0.36, 1.9, 0, 1.0 + p * hp - 0.05, dep / 2 + 0.72);
      finestra(b, q, 0, y, dep / 2 + 1.5, 2.15, 2.35, 0,
        { persiane: op.persiane[p % 3 === 0 ? 1 : 0], fioriera: d === 2 ? op.fiorieraBalcone : null, fiori: op.fiori });
      if (d === 2) tenda(b, 0, y + 1.72, dep / 2 + 1.62, 2.9, acc);
      if (d > 0) for (const s of [-1, 1]) {
        finestra(b, q, s * 1.75, y, dep / 2 + 0.72, 1.0, 1.9, s * Math.PI / 2, { semplice: true, persiane: null });
        if (d === 2) tenda(b, s * 1.75, y + 1.5, dep / 2 + 0.72, 1.5, acc, s * Math.PI / 2, 0.8);
      }
    }
    b.box('cornice', 4.1, 0.4, 2.2, 0, H - 0.1, dep / 2 + 0.72);
    b.cono('tetto', 2.85, 2.1, 4, 0, H + 1.05, dep / 2 + 0.72, Math.PI / 4);
    b.sfera('verde', 0.3, 0, H + 2.25, dep / 2 + 0.72, 1, 1, 1, 9);
  }
  if (variante === 'torretta') {
    // torretta d'angolo grande: anelli bianchi, finestre su tre lati, cupola
    const s = seg(q, 18, 13, 9), tx = w / 2 - 0.55, tz = dep / 2 - 0.55;
    b.cyl(muro, 2.35, 2.6, H + 2.4, s, tx, (H + 2.4) / 2, tz);
    if (d > 0) for (let p = 1; p <= piani; p++) {
      const yy = 1.0 + p * hp - 0.05;
      const rr = 2.6 - (yy / (H + 2.4)) * 0.25 + 0.14;
      b.cyl('cornice', rr, rr, 0.4, s, tx, yy, tz);
    }
    b.cyl('cornice', 2.75, 2.75, 0.55, s, tx, H + 2.62, tz);
    b.sfera('verde', 2.6, tx, H + 2.85, tz, 1, 0.85, 1, seg(q, 14, 11, 8)); // cupola rame ossidato
    if (d === 2) for (let i = 0; i < 8; i++) { // costoloni della cupola
      const a = (i / 8) * Math.PI * 2;
      b.box('cornice', 0.22, 2.0, 0.22, tx + Math.sin(a) * 2.05, H + 3.7, tz + Math.cos(a) * 2.05, a, 0.62, 0);
    }
    if (d === 0) { // leggera: anello e due finestre sulla torretta
      b.cyl('cornice', 2.72, 2.72, 0.42, s, tx, H + 0.4, tz);
      for (const yy of [5.6, 11.9]) {
        b.box('vetro', 1.05, 1.9, 0.2, tx, yy, tz + 2.42);
        b.box('cornice', 1.45, 0.24, 0.45, tx, yy - 1.05, tz + 2.45);
      }
    }
    b.cyl('scuro', 0.07, 0.1, 1.3, 7, tx, H + 5.35, tz);
    b.sfera('verde', 0.3, tx, H + 6.15, tz, 1, 1, 1, 9);
    if (d > 0) for (let p = 0; p < piani; p++) {
      const y = 1.0 + p * hp + 1.85, r = 2.6 - ((y) / (H + 2.4)) * 0.25;
      finestra(b, q, tx, y, tz + r - 0.12, 1.25, 2.15, 0, { semplice: true, persiane: 'tetto' });
      finestra(b, q, tx + r - 0.12, y, tz, 1.25, 2.15, Math.PI / 2, { semplice: true, persiane: 'tetto' });
      if (d === 2 && p > 0) tenda(b, tx, y + 1.5, tz + r + 0.02, 1.7, acc, 0, 0.6);
    }
  }
  cornicione(b, q, w, dep, H - 0.02);
  if (op.tetto === 'falde') {
    const altT = op.altezzaTetto || 2.7, larg = dep + 1.3, lung = w + 1.3;
    b.tetto2('tetto', larg, altT, lung, 0, H + 0.15, 0, Math.PI / 2);
    // file di tegole geometriche sulle due falde + linea d'ombra
    const ang = Math.atan2(altT, larg / 2);
    const nFile = d === 2 ? 5 : d === 1 ? 4 : 1;
    for (let i = 0; i < nFile; i++) {
      const t = (i + 0.5) / nFile;
      const yy = H + 0.15 + t * altT, zz = (larg / 2) * (1 - t);
      for (const s of [-1, 1]) {
        b.box('tetto', lung + 0.15, 0.2, (larg / 2) / nFile + 0.55, 0, yy + 0.1, s * zz, 0, s * ang);
        if (d > 0) b.box('scuro', lung + 0.15, 0.14, 0.22, 0, yy - 0.08, s * (zz + 0.42), 0, s * ang);
      }
    }
    b.cyl('tetto', 0.34, 0.34, lung + 0.2, seg(q, 10, 8, 6), 0, H + 0.15 + altT + 0.12, 0, 0, 0, Math.PI / 2); // colmo
    b.box('cornice', lung + 0.2, 0.3, 0.4, 0, H + 0.18, larg / 2 + 0.05); // gronda bianca
    b.box('cornice', lung + 0.2, 0.3, 0.4, 0, H + 0.18, -larg / 2 - 0.05);
    comignolo(b, q, -w / 4, H + altT * 0.45, 0, 'cornice', 'tetto');
    if (d === 2) comignolo(b, q, w / 3, H + altT * 0.45, -dep / 5, 'cornice', 'tetto');
    antenna(b, q, w / 4, H + altT * 0.3, -dep / 6);
  } else if (op.tetto === 'mansarda') {
    b.cono('tetto', Math.hypot(w, dep) / 2 + 0.45, 3.1, 4, 0, H + 1.55, 0, Math.PI / 4);
    b.box('cornice', w + 1.1, 0.36, dep + 1.1, 0, H + 0.18, 0); // gronda mansarda
    if (d > 0) for (const x of [-w / 4 - 0.4, w / 4 + 0.4]) {
      // abbaini grandi con finestre e tettino
      b.box(muro, 1.7, 1.95, 1.35, x, H + 1.15, dep / 2 - 0.75);
      finestra(b, q, x, H + 1.25, dep / 2 - 0.05, 1.05, 1.45, 0, { semplice: true, persiane: null });
      b.tetto2('tetto', 2.15, 0.95, 1.75, x, H + 2.12, dep / 2 - 0.75, 0);
      if (d === 2) tenda(b, x, H + 2.25, dep / 2 + 0.02, 1.6, acc, 0, 0.7);
    }
    comignolo(b, q, -w / 3, H + 1.4, -dep / 4, 'cornice', 'tetto');
    antenna(b, q, w / 4, H + 0.8, -dep / 6);
  } else {
    // tetto piano: parapetto pieno, attico, pergola a travi spesse, vasi
    b.box('cornice', w + 0.3, 0.95, 0.35, 0, H + 0.55, dep / 2 - 0.05);
    b.box('cornice', w + 0.3, 0.95, 0.35, 0, H + 0.55, -dep / 2 + 0.05);
    b.box('cornice', 0.35, 0.95, dep + 0.3, -w / 2 + 0.05, H + 0.55, 0);
    b.box('cornice', 0.35, 0.95, dep + 0.3, w / 2 - 0.05, H + 0.55, 0);
    b.box(acc, w + 0.55, 0.24, 0.55, 0, H + 1.12, dep / 2 - 0.05); // corrimano colorato
    b.box(acc, w + 0.55, 0.24, 0.55, 0, H + 1.12, -dep / 2 + 0.05);
    b.box(muro, w * 0.52, 2.5, dep * 0.5, -w / 6, H + 1.25, -dep / 6); // attico
    if (d > 0) {
      finestra(b, q, -w / 6 - 1.5, H + 1.45, -dep / 6 + dep * 0.25, 1.25, 1.7, 0, { semplice: true, persiane: 'verde' });
      finestra(b, q, -w / 6 + 1.5, H + 1.45, -dep / 6 + dep * 0.25, 1.25, 1.7, 0, { semplice: true, persiane: 'verde' });
      b.box('cornice', w * 0.52 + 0.7, 0.35, dep * 0.5 + 0.7, -w / 6, H + 2.65, -dep / 6);
      b.box(acc, w * 0.52 + 0.4, 0.3, dep * 0.5 + 0.4, -w / 6, H + 0.35, -dep / 6);
    }
    if (d > 0) { // pergola con travi spesse e telo a righe parziale
      const px = w / 4 + 0.6, pz = dep / 5;
      for (const dx of [-2.3, 2.3]) for (const dz of [-1.9, 1.9])
        b.box(acc, 0.26, 2.7, 0.26, px + dx, H + 1.35, pz + dz);
      const nTravi = d === 2 ? 6 : 4;
      for (let i = 0; i < nTravi; i++)
        b.box('cornice', 5.6, 0.22, 0.34, px, H + 2.85, pz - 2.1 + (i * 4.2) / (nTravi - 1));
      b.box('scuro', 0.26, 0.26, 4.6, px - 2.3, H + 2.62, pz);
      b.box('scuro', 0.26, 0.26, 4.6, px + 2.3, H + 2.62, pz);
    }
    if (d === 2) {
      siepeFronte(b, q, -w / 3, dep / 2 - 1.25, 3.0, H + 0.15, op.fiori);
      siepeFronte(b, q, w / 3, dep / 2 - 1.25, 3.0, H + 0.15, op.fiori);
      bandiera(b, q, -w / 2 + 1.3, H + 0.15, -dep / 2 + 1.3, acc, 'scuro', 3.5);
    }
    comignolo(b, q, w / 2 - 1.8, H + 0.15, -dep / 2 + 1.8, 'cornice', acc);
    antenna(b, q, -w / 6, H + 2.8, -dep / 6);
  }
  return b.build();
}

export const MODELLI = {
  palazzo_giallo_balconi: {
    larghezza: 15.8, profondita: 14.1, altezza: 17.4,
    crea: q => palazzo(q, { w: 13.5, dep: 10.5, piani: 4, muro: 'muro1', variante: 'balconi', colonne: 3, tetto: 'falde', altezzaTetto: 2.9, accento: 'verde', persiane: ['verde', 'tetto'], porta: 'verde', frontone: 'tetto', panni: ['cornice', 'vetro', 'tetto', 'verde', 'muro1'], fiorieraBalcone: 'tetto', fiori: 'cornice', alberoX: -1 }),
  },
  palazzo_corallo_logge: {
    larghezza: 16.8, profondita: 14.2, altezza: 15.4,
    crea: q => palazzo(q, { w: 14.5, dep: 11, piani: 3, muro: 'muro2', variante: 'logge', colonne: 3, tetto: 'piano', accento: 'accento', persiane: ['verde', 'accento'], porta: 'accento', frontone: 'accento', panni: ['cornice', 'vetro', 'accento', 'verde', 'muro2'], fiorieraBalcone: 'accento', fiori: 'cornice', alberoX: 1 }),
  },
  palazzo_acqua_torretta: {
    larghezza: 14.9, profondita: 13.7, altezza: 20.1,
    crea: q => palazzo(q, { w: 11.5, dep: 10, piani: 4, muro: 'muro3', variante: 'torretta', colonne: 3, tetto: 'falde', altezzaTetto: 2.7, accento: 'verde', persiane: ['verde', 'tetto'], porta: 'verde', frontone: 'tetto', panni: ['cornice', 'vetro', 'tetto', 'muro3'], fiorieraBalcone: 'tetto', fiori: 'cornice', fioriera: true, alberoX: -1 }),
  },
  palazzo_rosa_scalini: {
    larghezza: 14.5, profondita: 15.2, altezza: 18.6,
    crea: q => palazzo(q, { w: 13.5, dep: 12, piani: 4, muro: 'muro4', variante: 'scalini', colonne: 3, tetto: 'piano', accento: 'accento', persiane: ['accento', 'verde'], porta: 'accento', frontone: 'accento', panni: ['cornice', 'vetro', 'accento', 'verde', 'muro4'], fiorieraBalcone: 'accento', fiori: 'cornice', alberoX: 1 }),
  },
  palazzo_azzurro_bovindo: {
    larghezza: 11.3, profondita: 14.2, altezza: 20.6,
    crea: q => palazzo(q, { w: 9, dep: 9.5, piani: 5, muro: 'muro5', variante: 'bovindo', colonne: 3, tetto: 'mansarda', accento: 'verde', persiane: ['verde', 'tetto'], porta: 'verde', frontone: 'tetto', panni: ['cornice', 'vetro', 'tetto', 'muro5'], fiorieraBalcone: 'tetto', fiori: 'cornice', fioriera: true, alberoX: -1 }),
  },
  // Faro a strisce bianche e rosse larghe e sature, galleria con ringhiera
  // spessa, lanterna grande luminosa, casetta del guardiano evidente,
  // scogli grandi scuri.
  faro: {
    larghezza: 10.4, profondita: 9.0, altezza: 24.7,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 24, 16, 7);
      b.cyl('pietra', 3.7, 4.3, 1.7, s, 0, 0.85, 0); // basamento in pietra
      b.cyl('scuro', 3.85, 3.85, 0.35, s, 0, 1.85, 0); // fascia scura
      const strisce = 6, hTorre = 16.2, yBase = 2.0;
      for (let i = 0; i < strisce; i++) {
        const y0 = yBase + (i * hTorre) / strisce;
        const rb = 2.45 - i * 0.15, rt = 2.45 - (i + 1) * 0.15;
        b.cyl(i % 2 ? 'rosso' : 'bianco', rt, rb, hTorre / strisce + 0.04, s, 0, y0 + hTorre / (2 * strisce), 0);
        if (i > 0 && d > 0) // anello sporgente al confine tra strisce
          b.cyl('scuro', rb + 0.09, rb + 0.09, 0.22, s, 0, y0, 0);
      }
      // portale d'ingresso con gradini e lanterne
      b.box('scuro', 1.5, 2.7, 0.35, 0, 3.05, 2.28);
      b.box('rosso', 1.2, 2.45, 0.22, 0, 2.95, 2.42);
      b.box('vetro', 0.7, 0.9, 0.14, 0, 3.6, 2.56);
      b.box('bianco', 2.1, 0.4, 0.7, 0, 4.62, 2.35); // architrave
      b.box('pietra', 2.2, 0.55, 1.1, 0, 1.45, 3.0);
      b.box('pietra', 2.6, 0.35, 1.1, 0, 0.95, 3.45);
      b.box('pietra', 3.0, 0.3, 1.2, 0, 0.45, 3.85);
      if (d > 0) for (const sx of [-1, 1]) {
        b.box('scuro', 0.1, 0.1, 0.7, sx * 1.35, 4.15, 2.2);
        b.box('vetro', 0.46, 0.66, 0.46, sx * 1.35, 3.62, 2.5);
        b.cono('scuro', 0.5, 0.42, seg(q, 10, 8, 6), sx * 1.35, 4.15, 2.5);
      }
      // finestre grandi della torre con cornice bianca e davanzale
      if (d > 0) for (let i = 0; i < 3; i++) {
        const y = 6.4 + i * 4.4, r = 2.45 - ((y - yBase) / hTorre) * 0.9;
        b.box('bianco', 1.15, 1.7, 0.4, 0, y, r - 0.12);
        b.box('vetro', 0.82, 1.38, 0.3, 0, y, r + 0.02);
        b.box('bianco', 1.45, 0.24, 0.6, 0, y - 0.98, r + 0.02);
        b.box('rosso', 1.45, 0.3, 0.55, 0, y + 1.0, r + 0.0);
        if (d === 2) { // finestra anche sul fianco
          b.box('bianco', 0.4, 1.5, 1.0, r - 0.12, y + 2.1, 0);
          b.box('vetro', 0.3, 1.2, 0.72, r + 0.02, y + 2.1, 0);
        }
      }
      // galleria con mensole e ringhiera spessa
      const yGal = yBase + hTorre;
      b.cyl('scuro', 2.75, 2.15, 0.7, s, 0, yGal + 0.35, 0);
      if (d === 2) for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        b.box('scuro', 0.3, 0.85, 0.75, Math.sin(a) * 2.15, yGal - 0.35, Math.cos(a) * 2.15, a);
      }
      const nPali = d === 2 ? 18 : d === 1 ? 12 : 6;
      for (let i = 0; i < nPali; i++) {
        const a = (i / nPali) * Math.PI * 2;
        b.box('scuro', 0.11, 1.15, 0.11, Math.sin(a) * 2.58, yGal + 1.25, Math.cos(a) * 2.58, a);
      }
      b.toro('rosso', 2.58, 0.09, 0, yGal + 1.85, 0, Math.PI / 2, 0, 0, seg(q, 24, 16, 9)); // corrimano rosso spesso
      if (d > 0) b.toro('scuro', 2.58, 0.06, 0, yGal + 1.3, 0, Math.PI / 2, 0, 0, s);
      // lanterna grande luminosa con montanti spessi e ottica
      b.cyl('vetro', 1.45, 1.45, 2.3, s, 0, yGal + 1.85, 0);
      const nMont = d === 2 ? 8 : d === 1 ? 6 : 4;
      for (let i = 0; i < nMont; i++) {
        const a = (i / nMont) * Math.PI * 2;
        b.box('scuro', 0.18, 2.3, 0.18, Math.sin(a) * 1.47, yGal + 1.85, Math.cos(a) * 1.47, a);
      }
      b.sfera('bianco', 0.78, 0, yGal + 1.85, 0, 1, 1.3, 1, seg(q, 14, 11, 7)); // ottica
      if (d > 0) b.toro('rosso', 0.8, 0.11, 0, yGal + 1.85, 0, Math.PI / 2, 0, 0, seg(q, 16, 12, 8));
      b.cyl('scuro', 1.7, 1.7, 0.32, s, 0, yGal + 3.12, 0);
      b.cono('rosso', 2.05, 1.7, s, 0, yGal + 4.05, 0);
      b.cyl('scuro', 0.07, 0.1, 1.1, 7, 0, yGal + 5.35, 0);
      b.sfera('rosso', 0.27, 0, yGal + 6.05, 0, 1, 1, 1, 9);
      // casetta del guardiano evidente, fronte a sinistra
      b.push(-3.05, 0, 2.35, 0.35);
      b.box('bianco', 3.1, 2.7, 2.7, 0, 1.55, 0);
      b.box('pietra', 3.4, 0.5, 3.0, 0, 0.25, 0);
      b.box('rosso', 3.35, 0.35, 2.95, 0, 2.95, 0); // fascia rossa
      b.tetto2('rosso', 3.7, 1.45, 3.3, 0, 3.1, 0, Math.PI / 2);
      b.box('scuro', 0.95, 1.95, 0.16, -0.75, 1.25, 1.38); // porta
      b.box('vetro', 0.6, 0.7, 0.12, -0.75, 1.75, 1.48);
      b.box('bianco', 1.15, 1.25, 0.2, 0.8, 1.85, 1.38); // finestra con cornice
      b.box('vetro', 0.88, 0.98, 0.16, 0.8, 1.85, 1.5);
      if (d > 0) {
        b.box('rosso', 0.55, 1.25, 0.14, 0.8 - 0.85, 1.85, 1.42); // persiane rosse
        b.box('rosso', 0.55, 1.25, 0.14, 0.8 + 0.85, 1.85, 1.42);
      }
      if (d > 0) {
        b.box('pietra', 0.55, 1.3, 0.55, 1.0, 4.15, -0.6); // comignolo
        b.box('scuro', 0.75, 0.2, 0.75, 1.0, 4.9, -0.6);
        b.box('vetro', 0.14, 0.95, 0.85, -1.58, 1.85, 0.2);
        b.box('bianco', 1.3, 0.18, 0.4, 0.8, 1.12, 1.5); // davanzale
      }
      b.pop();
      if (d > 0) { // muretto in pietra, lampione, ancora appoggiata, casse
        for (let i = 0; i < 7; i++) {
          const a = -0.9 + i * 0.42;
          if (Math.abs(a) < 0.25) continue; // varco verso i gradini
          b.box('pietra', 1.35, 0.75, 0.45, Math.sin(a) * 4.35, 0.37, Math.cos(a) * 4.35, a);
        }
        b.cyl('scuro', 0.09, 0.13, 3.4, 9, 3.15, 1.7, 2.9);
        b.sfera('bianco', 0.34, 3.15, 3.65, 2.9, 1, 1.1, 1, 10);
        b.cono('rosso', 0.52, 0.45, 10, 3.15, 4.12, 2.9);
        b.push(2.55, 0.15, 3.35, -0.5, 0, 0.28); // ancora
        b.box('scuro', 0.18, 1.7, 0.18, 0, 0.85, 0);
        b.box('scuro', 1.0, 0.16, 0.16, 0, 1.45, 0);
        b.box('scuro', 1.25, 0.2, 0.2, 0, 0.18, 0);
        for (const sx of [-1, 1]) b.box('scuro', 0.55, 0.18, 0.18, sx * 0.72, 0.42, 0, 0, 0, sx * 0.7);
        b.toro('scuro', 0.26, 0.06, 0, 1.95, 0, 0, 0, 0, 10);
        b.pop();
        b.box('pietra', 0.95, 0.95, 0.95, -3.9, 0.47, 3.3, 0.3);
        b.box('rosso', 1.0, 0.2, 1.0, -3.9, 0.47, 3.3, 0.3);
      }
      if (d > 0) { // bandiera grande e scogli grandi scuri
        b.cyl('scuro', 0.07, 0.1, 4.4, 8, 3.35, 2.2, 3.3);
        b.box('rosso', 1.8, 1.15, 0.09, 4.3, 3.75, 3.3);
        b.box('bianco', 1.8, 0.38, 0.11, 4.3, 3.75, 3.3);
        for (const [x, z, r] of [[3.4, 1.6, 1.05], [2.9, -2.9, 1.3], [-3.5, -2.2, 1.15], [4.1, -0.7, 0.8]])
          b.sfera('scuro', r, x, r * 0.5, z, 1.3, 0.62, 1, seg(q, 10, 8, 7));
        b.sfera('pietra', 0.75, -4.0, 0.4, 0.6, 1.25, 0.6, 1, seg(q, 10, 8, 7));
      }
      return b.build();
    },
  },
  // Bar sulla spiaggia (arredo): chiosco bianco, tetto di paglia a strati
  // grande e sporgente, insegna grande, terrazza con tavolini a spicchi
  // rossi/bianchi, sgabelli colorati, lucine. Leggera <= 500 triangoli.
  bar_spiaggia: {
    larghezza: 12.7, profondita: 10.8, altezza: 7.8,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('legno', 10.2, 0.34, 8.2, 0, 0.17, 0); // pedana a tavole
      if (d > 0) for (let i = 0; i < 6; i++) // fughe scure tra le tavole
        b.box('accento', 10.2, 0.06, 0.14, 0, 0.36, -3.4 + i * 1.36);
      b.box('bianco', 6.6, 3.0, 3.7, 0, 1.84, -1.75); // chiosco bianco
      b.box('accento', 6.75, 0.5, 3.85, 0, 0.62, -1.75); // zoccolo petrolio
      b.box('accento', 5.8, 1.7, 0.24, 0, 2.3, 0.14); // apertura banco
      b.box('legno', 6.3, 0.2, 1.1, 0, 1.42, 0.62); // bancone
      b.box('rosso', 6.3, 0.42, 0.1, 0, 1.05, 0.2); // fascia rossa sotto il banco
      if (d > 0) {
        for (let i = 0; i < 4; i++) b.box('bianco', 0.18, 1.55, 0.12, -2.4 + i * 1.6, 2.35, 0.3);
        b.box('legno', 5.6, 0.14, 0.55, 0, 2.62, 0.05); // ripiano interno
        for (const s of [-1, 1]) {
          b.box('legno', 0.24, 3.0, 0.24, s * 3.24, 1.84, 0.12); // montanti angolo
          b.box('accento', 0.14, 1.15, 1.15, s * 3.34, 2.3, -1.75); // finestra laterale
          b.box('bianco', 0.1, 0.9, 0.9, s * 3.42, 2.3, -1.75);
        }
        const colori = ['rosso', 'verde', 'bianco', 'accento'];
        const n = d === 2 ? 8 : 6; // bottiglie grandi colorate
        for (let i = 0; i < n; i++) {
          const x = -2.45 + i * (4.9 / (n - 1));
          b.cyl(colori[i % 4], 0.11, 0.13, 0.58, 8, x, 2.98, 0.08);
          b.cyl(colori[i % 4], 0.045, 0.07, 0.24, 6, x, 3.38, 0.08);
        }
      }
      // insegna GRANDE rossa con barre bianche, sopra il banco
      b.box('rosso', 6.6, 1.1, 0.24, 0, 4.05, 2.02);
      b.box('bianco', 6.85, 0.2, 0.3, 0, 4.68, 2.02);
      b.box('bianco', 6.85, 0.2, 0.3, 0, 3.42, 2.02);
      if (d > 0) for (let i = 0; i < 5; i++)
        b.box('bianco', 0.85, 0.55, 0.1, -2.55 + i * 1.28, 4.05, 2.17);
      // tetto di paglia a padiglione a STRATI, molto sporgente
      b.box('paglia', 9.3, 0.34, 6.9, 0, 4.62, -1.5); // gronda paglia
      b.cono('paglia', 6.35, 1.55, 4, 0, 5.5, -1.5, Math.PI / 4);
      if (d > 0) {
        b.box('legno', 7.6, 0.22, 5.6, 0, 5.62, -1.5);
        b.cono('paglia', 4.6, 1.25, 4, 0, 6.15, -1.5, Math.PI / 4);
        b.box('legno', 5.2, 0.2, 3.9, 0, 6.32, -1.5);
        b.cono('paglia', 2.9, 1.05, 4, 0, 6.72, -1.5, Math.PI / 4);
        b.sfera('rosso', 0.42, 0, 7.42, -1.5, 1, 0.8, 1, 10); // puntale rosso
        const nFr = d === 2 ? 9 : 7; // frangia di paglia sul bordo frontale
        for (let i = 0; i < nFr; i++)
          b.box('paglia', 0.62, 0.55, 0.16, -4.3 + i * (8.6 / (nFr - 1)), 4.28, 1.98, 0, 0.22);
        if (d === 2) for (const s of [-1, 1]) for (let i = 0; i < 4; i++)
          b.box('paglia', 0.16, 0.55, 0.62, s * 4.68, 4.28, -4.2 + i * 1.7, 0, 0, s * -0.22);
      }
      for (const x of [-4.45, 4.45]) // pali del tetto
        b.cyl('legno', 0.15, 0.18, 4.35, seg(q, 12, 10, 6), x, 2.5, 1.55);
      // sgabelli grandi al bancone, sedute alternate rosso/petrolio
      for (let i = 0; i < 4; i++) {
        const x = -2.55 + i * 1.7;
        if (d === 0) b.box(i % 2 ? 'accento' : 'rosso', 0.8, 0.16, 0.8, x, 1.08, 1.75);
        else b.cyl(i % 2 ? 'accento' : 'rosso', 0.44, 0.44, 0.16, seg(q, 14, 11, 7), x, 1.08, 1.75);
        if (d === 0) b.box('legno', 0.18, 0.75, 0.18, x, 0.68, 1.75);
        else {
          b.cyl('legno', 0.09, 0.12, 0.75, 8, x, 0.68, 1.75);
          b.cyl('legno', 0.34, 0.38, 0.1, 10, x, 0.38, 1.75); // base
        }
      }
      // tavolini con ombrellino a spicchi rossi/bianchi e sedie
      for (const x of [-3.95, 3.95]) {
        b.cyl('bianco', 0.78, 0.78, 0.12, seg(q, 16, 12, 8), x, 1.12, 3.15);
        if (d > 0) b.box('rosso', 0.85, 0.1, 0.85, x, 1.2, 3.15, 0.4); // tovaglietta
        if (d === 0) {
          b.box('legno', 0.16, 0.8, 0.16, x, 0.72, 3.15);
          b.box('legno', 0.12, 2.5, 0.12, x, 2.35, 3.15);
          b.cono('rosso', 1.55, 0.75, 7, x, 3.8, 3.15);
          b.box('bianco', 1.5, 0.22, 1.5, x, 3.62, 3.15, 0.4);
        } else {
          b.cyl('legno', 0.08, 0.1, 0.8, 8, x, 0.72, 3.15);
          b.cyl('legno', 0.06, 0.06, 2.6, 7, x, 2.4, 3.15);
          for (let i = 0; i < 8; i++)
            b.spicchio(i % 2 ? 'bianco' : 'rosso', 1.65, 0.78, 2, (i / 8) * Math.PI * 2, Math.PI / 4, x, 3.85, 3.15);
          b.sfera('rosso', 0.15, x, 4.38, 3.15, 1, 0.9, 1, 8);
          for (const dx of [-1.25, 1.25]) { // sedie colorate
            b.box(dx < 0 ? 'accento' : 'rosso', 0.66, 0.12, 0.66, x + dx, 0.72, 3.15);
            b.box(dx < 0 ? 'accento' : 'rosso', 0.66, 0.8, 0.12, x + dx * 1.22, 1.1, 3.15, 0, 0, dx > 0 ? -0.14 : 0.14);
            for (const dz of [-0.26, 0.26]) b.box('legno', 0.09, 0.68, 0.09, x + dx, 0.36, 3.15 + dz);
          }
        }
      }
      // fioriere verdi grandi agli angoli frontali
      for (const s of [-1, 1]) {
        if (d === 0 && s > 0) continue;
        const x = s * 4.35;
        b.box('legno', 1.9, 0.58, 0.85, x, 0.62, 3.85);
        if (d === 2) for (let i = 0; i < 3; i++) {
          b.sfera('verde', 0.5, x - 0.62 + i * 0.62, 1.18, 3.85, 1.15, 0.78, 0.92, 9);
          b.box('rosso', 0.3, 0.3, 0.3, x - 0.4 + i * 0.62, 1.55, 4.05, i * 0.8);
        } else b.box('verde', 1.78, 0.62, 0.74, x, 1.2, 3.85);
      }
      if (d > 0) { // menu a cavalletto, casse, barile, tavola da surf a righe
        b.push(3.75, 0.34, 1.15, -0.45);
        b.box('legno', 1.15, 1.65, 0.1, 0, 0.88, 0, 0, -0.16);
        b.box('accento', 0.98, 1.45, 0.07, 0, 0.9, 0.07, 0, -0.16);
        b.box('rosso', 0.78, 0.3, 0.08, 0, 1.42, 0.12, 0, -0.16);
        for (let i = 0; i < 4; i++)
          b.box('bianco', 0.72 - (i % 2) * 0.2, 0.11, 0.08, -0.05, 1.08 - i * 0.26, 0.12, 0, -0.16);
        b.box('legno', 1.15, 1.65, 0.1, 0, 0.88, -0.42, 0, 0.3);
        b.pop();
        b.box('legno', 1.25, 1.25, 1.25, -4.1, 0.97, -0.6, 0.22); // casse
        b.box('accento', 1.32, 0.22, 1.32, -4.1, 0.97, -0.6, 0.22);
        if (d === 2) {
          b.box('legno', 0.98, 0.98, 0.98, -4.0, 2.08, -0.65, -0.14);
          b.box('rosso', 1.04, 0.18, 1.04, -4.0, 2.08, -0.65, -0.14);
        }
        b.cyl('legno', 0.54, 0.54, 1.25, seg(q, 14, 11, 8), 4.4, 0.97, -1.5); // barile
        b.toro('accento', 0.56, 0.07, 4.4, 1.32, -1.5, Math.PI / 2, 0, 0, seg(q, 14, 11, 8));
        b.toro('accento', 0.56, 0.07, 4.4, 0.62, -1.5, Math.PI / 2, 0, 0, seg(q, 14, 11, 8));
        // tavola da surf con righe geometriche appoggiata al chiosco
        const tavola = new THREE.Shape();
        tavola.moveTo(0, 0);
        tavola.bezierCurveTo(0.42, 0.3, 0.44, 1.8, 0, 2.85);
        tavola.bezierCurveTo(-0.44, 1.8, -0.42, 0.3, 0, 0);
        const gt = new THREE.ExtrudeGeometry(tavola, { depth: 0.09, bevelEnabled: false, curveSegments: seg(q, 12, 8, 5) });
        b.push(3.25, 0.34, 0.6, 0.55, -0.2); b.add(gt, 'bianco'); b.pop();
        b.push(3.25, 0.34, 0.6, 0.55, -0.2);
        b.box('rosso', 0.22, 2.25, 0.06, 0, 1.3, 0.11);
        b.box('accento', 0.62, 0.3, 0.06, 0, 0.75, 0.11);
        b.box('accento', 0.5, 0.3, 0.06, 0, 1.95, 0.11);
        b.pop();
      }
      if (d === 2) { // filo di lucine grandi tra i pali + palma in vaso
        const punti = [];
        for (let i = 0; i <= 8; i++) {
          const t = i / 8;
          punti.push([-4.45 + t * 8.9, 4.35 - Math.sin(t * Math.PI) * 0.7, 1.62]);
        }
        for (let i = 0; i < 8; i++) {
          const [x0, y0] = punti[i], [x1, y1] = punti[i + 1];
          const len = Math.hypot(x1 - x0, y1 - y0);
          b.cyl('accento', 0.03, 0.03, len, 5, (x0 + x1) / 2, (y0 + y1) / 2, 1.62, 0, 0, Math.PI / 2 - Math.atan2(y1 - y0, x1 - x0));
        }
        const colLuc = ['rosso', 'bianco', 'accento', 'verde'];
        punti.forEach(([x, y], i) => {
          b.box('legno', 0.12, 0.18, 0.12, x, y - 0.1, 1.62);
          b.sfera(colLuc[i % 4], 0.19, x, y - 0.36, 1.62, 1, 1.15, 1, 7);
        });
        // palma in vaso grande
        b.cyl('rosso', 0.55, 0.68, 0.8, 11, 3.85, 0.74, -3.35);
        let px = 3.85, py = 1.05;
        for (let i = 0; i < 3; i++) {
          b.cyl('legno', 0.13, 0.17, 1.25, 8, px + 0.12, py + 0.6, -3.35, 0, 0, -0.2);
          px += 0.24; py += 1.18;
        }
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.4;
          b.push(px, py + 0.15, -3.35, a);
          b.box('verde', 2.5, 0.09, 0.48, 1.18, -0.28, 0, 0, 0, -0.46);
          b.pop();
        }
        b.sfera('paglia', 0.22, px - 0.18, py - 0.1, -3.2, 1, 1, 1, 7);
        b.sfera('paglia', 0.19, px + 0.2, py - 0.14, -3.48, 1, 1, 1, 7);
      }
      return b.build();
    },
  },
  // Ombrellone GRANDE a spicchi rossi/bianchi geometrici, sdraio a righe,
  // telo a righe, borsa, palla, secchiello: tutto grande e colorato.
  ombrellone: {
    larghezza: 4.9, profondita: 4.4, altezza: 3.8,
    crea(q) {
      const b = new B(), d = det(q);
      b.cyl('legno', 0.07, 0.09, 2.95, seg(q, 11, 9, 7), -0.62, 1.47, 0, 0, 0, 0.1); // palo inclinato
      b.cyl('rosso', 0.34, 0.42, 0.35, seg(q, 12, 10, 8), -0.47, 0.17, 0); // base
      const nSp = d === 0 ? 8 : 10;
      for (let i = 0; i < nSp; i++)
        b.spicchio(i % 2 ? 'bianco' : 'rosso', 2.05, 0.85, 2, (i / nSp) * Math.PI * 2, (Math.PI * 2) / nSp, -0.77, 3.02, 0);
      b.sfera('accento', 0.17, -0.77, 3.58, 0, 1, 0.9, 1, 9); // puntale
      if (d > 0) { // stecche spesse sotto la tela + frangia a palline
        const n = d === 2 ? 10 : 8;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          b.cyl('legno', 0.035, 0.035, 1.95, 5, -0.77 + Math.sin(a) * 0.95, 2.78, Math.cos(a) * 0.95, a, Math.PI / 2 - 0.38);
          if (d === 2) b.sfera(i % 2 ? 'rosso' : 'bianco', 0.17, -0.77 + Math.sin(a) * 2.0, 2.58, Math.cos(a) * 2.0, 1, 0.75, 1, 8);
        }
      }
      // sdraio: telaio legno, tela a righe geometriche rosse/bianche
      b.push(0.95, 0, 0.3, -0.35);
      const nRighe = d === 0 ? 3 : 5;
      for (let i = 0; i < nRighe; i++) {
        const sx = -0.44 + i * (0.88 / (nRighe - 1));
        b.box(i % 2 ? 'bianco' : 'rosso', 0.88 / nRighe + 0.04, 0.08, 1.45, sx, 0.5, 0.38, 0, 0.1);
        b.box(i % 2 ? 'rosso' : 'bianco', 0.88 / nRighe + 0.04, 0.08, 1.2, sx, 0.95, -0.72, 0, -0.72);
      }
      for (const x of [-0.58, 0.58]) {
        b.box('legno', 0.1, 0.1, 2.3, x, 0.4, 0, 0, 0.06);
        b.box('legno', 0.1, 0.75, 0.1, x, 0.37, 0.95, 0, 0.25);
        b.box('legno', 0.1, 1.05, 0.1, x, 0.52, -0.98, 0, -0.4);
        b.box('legno', 0.12, 0.08, 1.0, x * 1.18, 0.8, 0.05); // braccioli
      }
      b.box('accento', 0.72, 0.2, 0.45, 0, 1.32, -0.98, 0, -0.72); // cuscino
      b.box('legno', 1.25, 0.1, 0.1, 0, 0.36, 1.0);
      if (d === 2) b.box('accento', 0.8, 0.07, 0.9, 0, 1.14, -0.84, 0, -0.72); // asciugamano
      b.pop();
      // telo a terra a righe petrolio/bianche
      b.push(0.5, 0, 0.45, -0.35);
      const nTelo = d === 0 ? 4 : 6;
      for (let i = 0; i < nTelo; i++)
        b.box(i % 2 ? 'bianco' : 'accento', 2.52 / nTelo, 0.06, 1.9, -1.26 + ((i + 0.5) * 2.52) / nTelo, 0.03, 0);
      b.pop();
      // borsa da spiaggia verde grande con righe e manico
      b.push(-0.65, 0, 1.5, 0.4);
      b.box('verde', 0.85, 0.62, 0.42, 0, 0.33, 0);
      b.box('bianco', 0.87, 0.2, 0.44, 0, 0.52, 0);
      b.box('rosso', 0.87, 0.14, 0.44, 0, 0.2, 0);
      if (d > 0) b.toro('legno', 0.3, 0.05, 0, 0.66, 0, 0, 0, 0, 10, Math.PI);
      b.pop();
      if (d > 0) { // libro grande sul telo
        b.box('accento', 0.62, 0.05, 0.46, -0.1, 0.07, 0.95, 0.5);
        b.box('bianco', 0.56, 0.09, 0.4, -0.1, 0.13, 0.95, 0.5);
      }
      if (d === 2) { // ombrellone chiuso piantato, infradito colorate
        b.push(-1.85, 0, -0.85, 0.3, 0, 0.16);
        b.cyl('legno', 0.05, 0.06, 2.5, 8, 0, 1.25, 0);
        b.cono('accento', 0.42, 1.9, 10, 0, 1.75, 0, 0, Math.PI);
        b.pop();
        for (const dx of [0, 0.42]) {
          b.box('rosso', 0.3, 0.09, 0.72, 0.15 + dx, 0.1, 1.85, 0.25 + dx);
          b.box('bianco', 0.12, 0.12, 0.3, 0.15 + dx, 0.18, 1.72, 0.25 + dx);
        }
      }
      if (d === 2) { // palla grande a fasce, secchiello e paletta
        b.sfera('bianco', 0.55, 1.55, 0.55, 1.3, 1, 1, 1, 14);
        b.toro('rosso', 0.47, 0.13, 1.55, 0.55, 1.3, 0, 0.65, 0, 14);
        b.toro('accento', 0.48, 0.12, 1.55, 0.55, 1.3, Math.PI / 2, 0.65, 0, 14);
        b.cyl('accento', 0.42, 0.33, 0.58, 13, 0.62, 0.29, 1.55);
        b.cyl('rosso', 0.44, 0.44, 0.14, 13, 0.62, 0.6, 1.55);
        b.toro('rosso', 0.42, 0.05, 0.62, 0.62, 1.55, 0, 0, 0, 14, Math.PI);
        b.box('legno', 0.13, 0.58, 0.07, 1.05, 0.36, 0.85, 0.4, 0, 0.7); // paletta
        b.box('verde', 0.36, 0.3, 0.07, 1.24, 0.2, 0.94, 0.4, 0, 0.7);
      }
      return b.build();
    },
  },
  // Barca a vela: scafo rosso evidente con fascia bianca, vele bianche
  // grandi con righe/cuciture spesse, bandiera a tre fasce, parabordi,
  // salvagente, lanterna di poppa.
  barca: {
    larghezza: 3.3, profondita: 8.1, altezza: 8.3,
    crea(q) {
      const b = new B(), d = det(q);
      // scafo a segmenti che si stringono e si rialzano verso prua (+Z)
      const sezioni = [[-3.2, 1.7, 0.72], [-2.1, 2.45, 0.6], [-0.6, 2.75, 0.56], [0.9, 2.6, 0.6], [2.3, 1.95, 0.78], [3.4, 0.6, 1.12]];
      for (let i = 0; i < sezioni.length - 1; i++) {
        const [z0, w0, y0] = sezioni[i], [z1, w1, y1] = sezioni[i + 1];
        const w = (w0 + w1) / 2, len = z1 - z0, ym = (y0 + y1) / 2;
        const incl = Math.atan2(y1 - y0, len);
        b.box('rosso', w, 1.05, len + 0.08, 0, ym, (z0 + z1) / 2, 0, -incl);
        if (d > 0) {
          b.box('scuro', w * 0.62, 0.5, len + 0.05, 0, ym - 0.62, (z0 + z1) / 2, 0, -incl); // fondo scuro
          for (const s of [-1, 1]) // fascia bianca spessa lungo lo scafo
            b.box('bianco', 0.1, 0.34, len + 0.06, s * (w / 2 + 0.02), ym + 0.28, (z0 + z1) / 2, 0, -incl);
        } else b.box('bianco', w + 0.06, 0.3, len + 0.06, 0, ym + 0.3, (z0 + z1) / 2, 0, -incl);
        b.box('legno', w + 0.18, 0.24, len + 0.08, 0, ym + 0.58, (z0 + z1) / 2, 0, -incl); // falchetta
        b.box('bianco', Math.max(0.3, w - 0.4), 0.12, len - 0.04, 0, ym + 0.66, (z0 + z1) / 2, 0, -incl); // coperta
      }
      b.box('scuro', 0.2, 0.85, 1.4, 0, 0.42, -0.2); // chiglia
      b.box('legno', 0.16, 1.15, 0.65, 0, 0.62, -3.5, 0, 0.18); // timone
      b.box('rosso', 0.5, 0.35, 0.9, 0, 1.78, 3.35, 0, -0.5); // muso di prua
      if (d > 0) { // pozzetto, panche, barra
        b.box('scuro', 1.95, 0.18, 2.6, 0, 1.32, -1.6);
        b.box('legno', 1.95, 0.16, 0.52, 0, 1.5, -2.5);
        b.box('legno', 1.95, 0.16, 0.52, 0, 1.5, -0.85);
        b.cyl('legno', 0.07, 0.07, 1.45, 8, 0, 1.62, -3.05, 0, 1.15);
        b.box('accento', 0.85, 0.5, 0.85, 0.5, 1.78, -1.65, 0.18); // cassa colorata
        b.box('bianco', 0.9, 0.16, 0.9, 0.5, 1.78, -1.65, 0.18);
      }
      b.cyl('legno', 0.1, 0.14, 6.6, seg(q, 12, 10, 7), 0, 4.5, 0.8); // albero spesso
      b.cyl('legno', 0.07, 0.07, 3.6, 8, 0, 2.15, -0.85, 0, Math.PI / 2 - 0.05); // boma
      // randa bianca grande con righe petrolio spesse su entrambe le facce
      const vela = new THREE.Shape();
      vela.moveTo(0, 0); vela.lineTo(0, 5.6); vela.lineTo(-3.35, 0.2); vela.closePath();
      const gv = new THREE.ExtrudeGeometry(vela, { depth: 0.06, bevelEnabled: false });
      b.push(0.04, 2.2, 0.78, Math.PI / 2); b.add(gv, 'bianco'); b.pop();
      // fiocco bianco con righe rosse
      const fiocco = new THREE.Shape();
      fiocco.moveTo(0, 0); fiocco.lineTo(0, 4.7); fiocco.lineTo(2.6, 0.12); fiocco.closePath();
      const gf = new THREE.ExtrudeGeometry(fiocco, { depth: 0.05, bevelEnabled: false });
      b.push(-0.04, 1.85, 0.88, -Math.PI / 2); b.add(gf, 'bianco'); b.pop();
      if (d > 0) {
        for (const t of [0.18, 0.4, 0.62, 0.82]) { // righe randa
          const y = 2.2 + t * 5.6, len = 3.35 * (1 - t) - 0.15;
          for (const sx of [-0.1, 0.1]) b.box('accento', 0.05, 0.16, len, sx, y, 0.78 - len / 2 - 0.05);
        }
        for (const t of [0.25, 0.5, 0.75]) { // righe fiocco
          const y = 1.85 + t * 4.7, len = 2.6 * (1 - t) - 0.12;
          for (const sx of [-0.09, 0.09]) b.box('rosso', 0.05, 0.15, len, sx, y, 0.88 + len / 2 + 0.04);
        }
        // sartiame spesso
        b.cyl('scuro', 0.03, 0.03, 6.4, 5, 0, 4.55, 2.0, 0, 0.42);
        b.cyl('scuro', 0.03, 0.03, 6.6, 5, 0, 4.5, -1.35, 0, -0.62);
        for (const s of [-1, 1]) b.cyl('scuro', 0.03, 0.03, 6.6, 5, s * 0.68, 4.6, 0.78, 0, 0, s * 0.21);
      }
      // bandiera grande a tre fasce in testa d'albero
      b.box('verde', 0.38, 0.78, 0.07, 0.22, 7.55, 0.8);
      b.box('bianco', 0.38, 0.78, 0.07, 0.6, 7.55, 0.8);
      b.box('rosso', 0.38, 0.78, 0.07, 0.98, 7.55, 0.8);
      if (d > 0) { // parabordi bianchi grandi, lanterna di poppa
        for (const z of [-2.0, -0.2, 1.5]) {
          b.sfera('bianco', 0.24, 1.45, 0.95, z, 0.8, 1.3, 0.8, seg(q, 11, 9, 7));
          b.box('scuro', 0.06, 0.55, 0.06, 1.38, 1.35, z);
        }
        b.cyl('legno', 0.06, 0.08, 1.15, 7, 0, 1.85, -3.15);
        b.box('bianco', 0.36, 0.48, 0.36, 0, 2.62, -3.15);
        b.cono('rosso', 0.38, 0.32, 8, 0, 3.02, -3.15);
        b.box('scuro', 0.42, 0.09, 0.42, 0, 2.36, -3.15);
      }
      if (d === 2) { // filo di bandierine colorate albero-prua e albero-poppa
        const colBand = ['rosso', 'bianco', 'accento', 'verde'];
        for (let i = 1; i <= 6; i++) {
          const t = i / 7;
          b.box(colBand[i % 4], 0.05, 0.42, 0.34, 0, 7.55 - t * 5.3, 0.8 + t * 2.45, 0, 0.45);
          b.box(colBand[(i + 2) % 4], 0.05, 0.42, 0.34, 0, 7.55 - t * 5.15, 0.8 - t * 3.6, 0, -0.55);
        }
        for (const z of [-1.2, 0.7]) // parabordi anche a sinistra
          b.sfera('bianco', 0.24, -1.45, 0.95, z, 0.8, 1.3, 0.8, 10);
      }
      if (d === 2) { // salvagente rosso/bianco, cima arrotolata, remo
        b.toro('rosso', 0.44, 0.16, 1.12, 1.75, -1.65, 0, Math.PI / 2, 0, 16);
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.78;
          b.box('bianco', 0.2, 0.34, 0.34, 1.12, 1.75 + Math.cos(a) * 0.44, -1.65 + Math.sin(a) * 0.44, 0, a);
        }
        b.toro('scuro', 0.4, 0.13, -0.55, 1.42, 2.0, Math.PI / 2, 0, 0, 13); // cima
        b.box('legno', 0.65, 0.55, 0.65, -0.55, 1.72, -2.3, -0.12); // seconda cassa
        b.cyl('legno', 0.045, 0.045, 2.6, 7, -0.95, 1.5, 0.4, 0, Math.PI / 2 - 0.12); // remo
        b.box('legno', 0.08, 0.34, 0.85, -0.95, 1.36, -0.95, 0, 0.12);
      }
      return b.build();
    },
  },
  // Banchina: tavolato evidente a listelli, bordo rosso, bitte grandi con
  // cime bianche spesse, lampione grande, salvagente rosso/bianco grande,
  // casse/barili, gabbiano bianco grande.
  banchina: {
    larghezza: 13.3, profondita: 4.9, altezza: 6.7,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 13, 11, 6);
      b.box('pietra', 13, 0.8, 4.5, 0, 1.6, 0); // piano in pietra
      // tavolato: listelli longitudinali alternati legno chiaro/scuro
      const nList = d === 0 ? 2 : 7;
      for (let i = 0; i < nList; i++)
        b.box(i % 2 ? 'bianco' : 'legno', 13, 0.14, 4.5 / nList - 0.09, 0, 2.07, -2.25 + ((i + 0.5) * 4.5) / nList);
      b.box('rosso', 13, 0.5, 0.28, 0, 1.85, 2.32); // bordo rosso frontale
      if (d > 0) b.box('legno', 13, 0.4, 0.3, 0, 1.8, -2.32);
      for (let x = -6; x <= 6; x += d === 0 ? 6 : 2.4) // pali grossi di fondazione
        b.cyl('legno', 0.26, 0.3, 2.1, seg(q, 11, 10, 6), x, 1.0, 2.0);
      if (d > 0) for (let x = -6; x <= 6; x += 2.4)
        b.cyl('legno', 0.23, 0.27, 2.0, seg(q, 11, 10, 6), x, 0.98, -2.0);
      // bitte grandi in metallo con cima bianca avvolta
      for (const x of [-5.2, -1.75, 1.75, 5.2]) {
        b.cyl('metallo', 0.26, 0.36, 0.85, s, x, 2.55, 1.75);
        if (d === 0) b.box('metallo', 0.85, 0.3, 0.85, x, 3.05, 1.75);
        else b.cyl('metallo', 0.44, 0.44, 0.3, s, x, 3.05, 1.75);
        if (d > 0) b.toro('bianco', 0.34, 0.11, x, 2.72, 1.75, Math.PI / 2, 0, 0, seg(q, 14, 12, 8));
      }
      if (d > 0) { // cime bianche spesse tra le bitte, in catenaria
        const coppie = d === 2 ? [[-5.2, -1.75], [-1.75, 1.75], [1.75, 5.2]] : [[-1.75, 1.75]];
        for (const [xa, xb] of coppie) for (let i = 0; i < 7; i++) {
          const t = i / 6, x = xa + t * (xb - xa), y = 2.95 - Math.sin(t * Math.PI) * 0.55;
          b.cyl('bianco', 0.065, 0.065, 0.68, 6, x, y, 1.75, 0, 0, Math.PI / 2 - Math.cos(t * Math.PI) * 0.55);
        }
      }
      // lampione portuale grande con cappello rosso
      b.cyl('metallo', 0.3, 0.42, 0.6, s, -4.7, 2.4, -1.6);
      b.cyl('metallo', 0.13, 0.18, 3.6, s, -4.7, 4.2, -1.6);
      if (d > 0) b.cyl('metallo', 0.09, 0.09, 1.5, 8, -4.7, 6.05, -1.0, 0, Math.PI / 2 - 0.35);
      if (d === 0) b.box('bianco', 0.62, 0.62, 0.62, -4.7, 5.9, -0.35);
      else b.sfera('bianco', 0.38, -4.7, 5.9, -0.35, 1, 0.9, 1, s);
      b.cono('rosso', 0.58, 0.48, s, -4.7, 6.38, -0.35);
      // casse grandi con etichette e barili con fasce
      b.box('legno', 1.45, 1.45, 1.45, 4.8, 2.85, -1.3, 0.25);
      if (d > 0) b.box('legno', 1.1, 1.1, 1.1, 4.62, 4.12, -1.35, -0.15);
      if (d > 0) b.box('bianco', 0.75, 0.52, 0.08, 5.12, 3.0, -0.52, 0.25); // etichetta
      if (d > 0) b.box('rosso', 0.6, 0.18, 0.09, 5.12, 3.12, -0.5, 0.25);
      if (d > 0) {
        b.box('accento', 1.52, 0.22, 1.52, 4.8, 2.85, -1.3, 0.25);
        b.box('rosso', 1.16, 0.18, 1.16, 4.62, 4.12, -1.35, -0.15);
        for (const x of [3.0, 6.15]) {
          b.cyl('legno', 0.55, 0.55, 1.35, s, x, 2.8, -1.45);
          b.toro('metallo', 0.57, 0.07, x, 3.2, -1.45, Math.PI / 2, 0, 0, seg(q, 14, 12, 8));
          b.toro('metallo', 0.57, 0.07, x, 2.4, -1.45, Math.PI / 2, 0, 0, seg(q, 14, 12, 8));
          b.cyl('rosso', 0.5, 0.5, 0.14, s, x, 3.53, -1.45); // coperchio rosso
        }
      }
      // salvagente GRANDE rosso/bianco su paletto
      b.cyl('legno', 0.1, 0.13, 2.2, seg(q, 9, 8, 6), 0.2, 3.2, -1.65);
      if (d > 0) b.box('rosso', 1.5, 0.34, 0.18, 0.2, 4.55, -1.65); // traversa
      b.toro('rosso', 0.62, 0.21, 0.2, 3.95, -1.55, 0, 0, 0, seg(q, 18, 14, 6));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.78;
        b.box('bianco', 0.44, 0.44, 0.46, 0.2 + Math.sin(a) * 0.62, 3.95 + Math.cos(a) * 0.62, -1.55, a);
      }
      if (d > 0) { // cartello grande, rete, gavitello
        b.cyl('legno', 0.09, 0.12, 2.5, 8, -1.7, 3.35, -1.8);
        b.box('accento', 1.7, 1.0, 0.14, -1.7, 4.45, -1.8);
        b.box('bianco', 1.85, 0.2, 0.18, -1.7, 5.05, -1.8);
        for (let i = 0; i < 3; i++) b.box('bianco', 0.36, 0.55, 0.08, -2.2 + i * 0.5, 4.45, -1.7);
        b.toro('accento', 0.72, 0.24, -2.9, 2.35, -1.4, Math.PI / 2, 0, 0, seg(q, 15, 12, 8)); // rete arrotolata
        b.sfera('rosso', 0.45, -4.0, 2.5, -1.25, 1, 0.92, 1, seg(q, 13, 11, 8)); // gavitello
        b.box('bianco', 0.5, 0.24, 0.5, -4.0, 2.82, -1.25);
      }
      if (d === 2) { // gabbiano bianco grande sulle casse, secchio, cima
        b.push(4.62, 4.67, -1.35, 0.35);
        b.sfera('bianco', 0.48, 0, 0.52, 0, 0.85, 0.78, 1.35, 12); // corpo
        b.sfera('bianco', 0.28, 0, 1.0, 0.48, 1, 1, 1, 10); // testa
        b.cono('rosso', 0.11, 0.45, 7, 0, 0.95, 0.88, 0, Math.PI / 2); // becco rosso
        for (const sgn of [-1, 1]) {
          b.box('bianco', 0.5, 0.1, 1.0, sgn * 0.42, 0.68, -0.1, 0, 0, sgn * -0.3); // ali
          b.box('metallo', 0.08, 0.08, 0.08, sgn * 0.19, 1.1, 0.64); // occhi
          b.cyl('rosso', 0.04, 0.04, 0.42, 5, sgn * 0.16, 0.08, 0.05); // zampe rosse
        }
        b.box('bianco', 0.44, 0.09, 0.6, 0, 0.6, -0.75, 0, 0.35); // coda
        b.pop();
        b.toro('bianco', 0.58, 0.16, 2.9, 2.28, 0.8, Math.PI / 2, 0, 0, 14); // cima arrotolata
      }
      return b.build();
    },
  },
};
