// Oliland — citta' moderna ai piedi di un castello
// Modelli per La Rossa dei Borghi (contributi/muse). File autonomo: nessun
// file condiviso, helper duplicati di proposito in ogni file citta'.
// Formato: MODELLI = { nome: { crea(qualita), larghezza, profondita, altezza } }
// qualita: 'alta' | 'media' | 'leggera'. Metri, Y in alto, base a y=0,
// centrato in x=0/z=0, facciata principale verso +Z.
// Geometrie unite per materiale (mergeGeometries): max 6 mesh per modello.
// Dettaglio pensato per leggersi a 20-80 m: finestre grandi con telaio
// chiaro spesso, persiane e tende colorate, marcapiani e cornicioni
// sporgenti, portali con pensilina, balconi profondi con parapetto pieno,
// logge ad arco, bow-window, terrazze con pergole e alberi, insegne e
// vetrine grandi. Niente micro-dettaglio invisibile sul retro.
// Niente luci, niente timer, niente marchi o attivita' reali.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DET = { alta: 2, media: 1, leggera: 0 };
const det = q => (q in DET ? DET[q] : 1);
const seg = (q, a, m, l) => (q === 'alta' ? a : q === 'leggera' ? l : m);

// Texture disegnata su canvas (max 1024). Fuori dal browser (test Node)
// restituisce null: i materiali restano a tinta unita, i colori saturi e
// i contrasti geometrici devono quindi leggersi anche senza texture.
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
// Ogni modello passa la sua palette (max 6 chiavi = max 6 mesh), cosi'
// ogni palazzina ha colori saturi propri con le stesse chiavi semantiche.
// push/pop applicano trasformazioni annidate (posizione + rotazioni).
class B {
  constructor(mats) { this.mats = mats || MATS; this.parts = new Map(); this.stack = [new THREE.Matrix4()]; }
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
  sfera(k, r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, s = 10) {
    this.push(x, y, z); this.add(new THREE.SphereGeometry(r, s, Math.max(4, Math.round(s * 0.72))).scale(sx, sy, sz), k); this.pop();
  }
  toro(k, R, t, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 16, arco = Math.PI * 2) {
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.TorusGeometry(R, t, Math.max(4, Math.min(7, Math.round(s / 2))), s, arco), k); this.pop();
  }
  // Tetto a due falde: prisma triangolare, colmo lungo Z, base a y.
  tetto2(k, w, h, d, x = 0, y = 0, z = 0, ry = 0) {
    const forma = new THREE.Shape();
    forma.moveTo(-w / 2, 0); forma.lineTo(w / 2, 0); forma.lineTo(0, h); forma.closePath();
    const g = new THREE.ExtrudeGeometry(forma, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d / 2);
    this.push(x, y, z, ry); this.add(g, k); this.pop();
  }
  // Arco a conci grossi alternati (leggibile da lontano, economico):
  // semicerchio di blocchi radiali, centro in (x,y,z), facciata +Z.
  arco(k1, k2, r, spess, prof, x, y, z, ry = 0, n = 9) {
    this.push(x, y, z, ry);
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (i + 0.5) / n;
      const tang = 2 * Math.PI * r / n * 0.94;
      this.box(i % 2 ? k2 : k1, tang, spess, prof, Math.cos(a) * r, Math.sin(a) * r, 0, 0, 0, a - Math.PI / 2);
    }
    this.pop();
  }
  build() {
    const interno = new THREE.Group();
    for (const [chiave, geos] of this.parts) {
      const mesh = new THREE.Mesh(mergeGeometries(geos, false), this.mats[chiave]);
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

// Finestra GRANDE e contrastata su una parete: (x,y,z) centro sulla
// superficie, ry orienta la normale uscente (0 = +Z). Vetro scuro
// arretrato, telaio chiaro spesso in rilievo, davanzale sporgente,
// architrave, persiane larghe colorate, tenda interna evidente.
// In leggera: pannello persiane unico dietro il vetro (3 scatole).
function finestra(b, q, x, y, z, w, h, ry = 0, op = {}) {
  const d = det(q), buio = op.buio || 'scuro', vetro = op.vetro || 'vetro';
  b.push(x, y, z, ry);
  if (d === 0) {
    if (op.soloVetro) { b.box(vetro, w, h, 0.1, 0, 0, 0.05); b.pop(); return; }
    if (op.persiane) b.box(op.persiane, w + 1.05, h + 0.24, 0.1, 0, 0.02, 0.0);
    else b.box('cornice', w + 0.36, h + 0.36, 0.12, 0, 0, 0.02);
    b.box(vetro, w, h, 0.09, 0, 0.02, 0.08);
    b.pop(); return;
  }
  b.box('cornice', w + 0.38, h + 0.38, 0.2, 0, 0, 0.03); // telaio chiaro spesso
  b.box(vetro, w, h, 0.09, 0, 0, 0.1);
  if (!op.semplice) {
    if (op.tenda) {
      b.box(op.tenda, w * 0.96, h * 0.3, 0.05, 0, h * 0.34, 0.15);
      if (d === 2) b.box(op.tenda, w * 0.34, h * 0.7, 0.05, -w * 0.3, -h * 0.08, 0.15);
    }
    if (d === 2) b.box('cornice', w * 0.13, h * 0.5, 0.04, w * 0.26, 0.05, 0.16, 0, 0, 0.42); // riflesso
    b.box('cornice', 0.11, h, 0.08, 0, 0, 0.14); // montante spesso
    if (d === 2) b.box('cornice', w, 0.11, 0.08, 0, h * 0.16, 0.14);
    b.box('cornice', w + 0.7, 0.28, 0.36, 0, h / 2 + 0.32, 0.08); // architrave
  }
  b.box('cornice', w + 0.66, 0.19, 0.44, 0, -h / 2 - 0.26, 0.13); // davanzale sporgente
  if (op.persiane) {
    const pw = Math.max(0.42, w * 0.47);
    for (const sg of [-1, 1]) {
      b.box(op.persiane, pw, h + 0.3, 0.1, sg * (w / 2 + 0.24 + pw / 2), 0, 0.06);
      if (d === 2 && !op.semplice) for (const fy of [-0.26, 0.26])
        b.box(buio, pw * 0.86, 0.08, 0.05, sg * (w / 2 + 0.24 + pw / 2), fy * h, 0.13);
    }
  }
  if (op.fioriera) {
    b.box(op.fioriera, w + 0.36, 0.38, 0.48, 0, -h / 2 - 0.55, 0.2);
    const nf = d === 2 ? 4 : 3;
    for (let i = 0; i < nf; i++) {
      const fx = -w / 2 + (i + 0.5) * w / nf;
      if (d === 2) b.sfera(op.foglie || 'verde', 0.22, fx, -h / 2 - 0.32, 0.22, 1.15, 0.8, 1, 6); else b.box(op.foglie || 'verde', 0.42, 0.34, 0.42, fx, -h / 2 - 0.32, 0.22, 0.6);
      if (d === 2) b.box(op.fiori || 'accento', 0.2, 0.2, 0.2, fx + 0.13, -h / 2 - 0.16, 0.3, 0.6);
    }
  }
  b.pop();
}

// Portale d'ingresso grande: doppia anta con vetri, pilastri, trabeazione,
// scalinata larga. Base a y=0, (x,z) sul filo facciata.
function porta(b, q, x, z, w, h, ry = 0, matPorta = 'accento', buio = 'scuro') {
  const d = det(q);
  b.push(x, 0, z, ry);
  b.box('cornice', w + 0.55, h + 0.35, 0.24, 0, (h + 0.35) / 2, 0.02); // cornice portale
  if (d > 0) b.box(buio, w + 0.14, h + 0.1, 0.18, 0, h / 2, 0.08);
  for (const s of [-1, 1]) {
    b.box(matPorta, w / 2 - 0.04, h, 0.12, s * w / 4, h / 2, 0.13); // anta
    if (d > 0) {
      b.box('vetro', w * 0.3, h * 0.42, 0.06, s * w / 4, h * 0.7, 0.2); // vetro anta
      b.box('cornice', w * 0.34, 0.09, 0.05, s * w / 4, h * 0.7, 0.22);
      b.box(matPorta, w * 0.32, h * 0.26, 0.06, s * w / 4, h * 0.24, 0.2); // pannello basso
      b.sfera('cornice', 0.085, s * 0.18, h * 0.47, 0.26, 1, 1, 1, 8); // maniglia
      b.box('cornice', 0.44, h + 0.35, 0.42, s * (w / 2 + 0.42), (h + 0.35) / 2, 0.12); // pilastro
      if (d === 2) {
        b.box('cornice', 0.62, 0.34, 0.54, s * (w / 2 + 0.42), 0.17, 0.14);
        b.box('cornice', 0.62, 0.3, 0.54, s * (w / 2 + 0.42), h + 0.32, 0.14);
      }
    }
  }
  if (d > 0) b.box('cornice', w + 1.55, 0.34, 0.55, 0, h + 0.62, 0.14); // trabeazione
  // scalinata larga a tre gradini (due in leggera)
  b.box('cornice', w + 1.7, 0.16, 1.35, 0, 0.08, 0.78);
  if (d > 0) b.box('cornice', w + 1.25, 0.16, 0.95, 0, 0.24, 0.58);
  if (d > 0) b.box('cornice', w + 0.8, 0.16, 0.6, 0, 0.4, 0.4);
  b.pop();
}

// Balcone profondo: soletta spessa con fascia colorata, parapetto pieno
// con corrimano spesso e barre grosse, fioriera grande con fiori.
// (x,y,z) sul filo facciata, y = quota pavimento balcone.
function balcone(b, q, x, y, z, w, prof = 1.5, ry = 0, op = {}) {
  const d = det(q), kFiori = op.fiori || 'accento', kFoglie = op.foglie || 'verde';
  b.push(x, y, z, ry);
  b.box('cornice', w, 0.26, prof, 0, -0.13, prof / 2); // soletta spessa
  if (d === 0) {
    b.box('accento', w, 0.9, 0.15, 0, 0.45, prof - 0.08); // parapetto pieno colorato
    b.pop(); return;
  }
  b.box('accento', w + 0.06, 0.2, 0.1, 0, -0.12, prof - 0.02); // fascia frontale
  b.box('cornice', w, 0.52, 0.15, 0, 0.26, prof - 0.08); // parapetto pieno basso
  if (d === 2) for (const sg of [-1, 1]) b.box('cornice', 0.15, 0.52, prof, sg * (w / 2 - 0.08), 0.26, prof / 2);
  b.box('accento', w + 0.14, 0.15, 0.26, 0, 1.07, prof - 0.08); // corrimano spesso
  const passo = d === 2 ? 0.62 : 0.95, n = Math.max(2, Math.round(w / passo));
  for (let i = 0; i <= n; i++)
    b.box('accento', 0.09, 0.55, 0.09, -w / 2 + 0.12 + i * (w - 0.24) / n, 0.8, prof - 0.08);
  if (d === 2) for (const sg of [-1, 1]) // mensole grosse sotto la soletta
    b.box('cornice', 0.26, 0.66, 0.85, sg * (w / 2 - 0.42), -0.55, 0.45, 0, 0.35);
  // fioriera grande sul parapetto, foglie e fiori evidenti
  b.box('accento', w * 0.74, 0.36, 0.42, 0, 0.74, prof - 0.32);
  const nf = d === 2 ? 4 : 2;
  for (let i = 0; i < nf; i++) {
    const fx = -w * 0.3 + i * (w * 0.6) / Math.max(1, nf - 1);
    if (d === 2) b.sfera(kFoglie, 0.26, fx, 1.02, prof - 0.32, 1.15, 0.85, 1, 6); else b.box(kFoglie, 0.5, 0.42, 0.5, fx, 1.02, prof - 0.32, 0.6);
    if (d === 2) b.box(kFiori, 0.22, 0.22, 0.22, fx + 0.16, 1.18, prof - 0.22, 0.6);
  }
  b.pop();
}

// Cornicione perimetrale grande a quota y su rettangolo w x d, con fascia
// colorata sotto (opzionale) per staccare il tetto dalla facciata.
function cornicione(b, k, w, d, y, sporg = 0.45, alt = 0.42, kFascia = null) {
  b.box(k, w + 2 * sporg, alt, sporg + 0.1, 0, y, d / 2 + sporg / 2);
  b.box(k, w + 2 * sporg, alt, sporg + 0.1, 0, y, -d / 2 - sporg / 2);
  b.box(k, sporg + 0.1, alt, d, -w / 2 - sporg / 2, y, 0);
  b.box(k, sporg + 0.1, alt, d, w / 2 + sporg / 2, y, 0);
  if (kFascia) {
    b.box(kFascia, w + 2 * sporg * 0.7, 0.18, 0.24, 0, y - alt / 2 - 0.09, d / 2 + sporg * 0.35);
    b.box(kFascia, 0.24, 0.18, d, -w / 2 - sporg * 0.35, y - alt / 2 - 0.09, 0);
    b.box(kFascia, 0.24, 0.18, d, w / 2 + sporg * 0.35, y - alt / 2 - 0.09, 0);
  }
}

// Lampione con base, palo, lanterna grande e cappello. Base a y=0.
function lampione(b, q, x, z, kPalo = 'scuro', kLuce = 'cornice', h = 3.6) {
  const s = seg(q, 9, 8, 6);
  if (det(q) > 0) b.cyl(kPalo, 0.2, 0.3, 0.55, s, x, 0.28, z);
  b.cyl(kPalo, 0.07, 0.1, h - 0.5, s, x, 0.5 + (h - 0.5) / 2, z);
  b.sfera(kLuce, 0.3, x, h + 0.08, z, 1, 1.18, 1, s);
  b.cono(kPalo, 0.48, 0.42, s, x, h + 0.52, z);
  if (det(q) === 2) b.sfera(kPalo, 0.1, x, h + 0.8, z, 1, 1, 1, 6);
}
// Lanterna a muro grande con braccio (ai lati dei portali).
function lanterna(b, q, x, y, z, kPalo = 'scuro', kLuce = 'cornice') {
  b.box(kPalo, 0.1, 0.1, 0.7, x, y + 0.42, z + 0.3);
  b.sfera(kLuce, 0.27, x, y, z + 0.58, 1, 1.2, 1, seg(q, 8, 7, 6));
  b.cono(kPalo, 0.44, 0.38, seg(q, 8, 7, 6), x, y + 0.42, z + 0.58);
}
// Insegna generica grande senza marchi: pannello, bordo e barre-lettera.
function insegna(b, q, x, y, z, w, k = 'accento', kBarre = 'cornice', ry = 0, h = 1.15) {
  const d = det(q);
  b.push(x, y, z, ry);
  if (d > 0) b.box(kBarre, w + 0.24, h + 0.24, 0.18, 0, 0, -0.02); // bordo chiaro
  b.box(k, w, h, 0.2, 0, 0, 0.02);
  const n = d === 0 ? 2 : Math.max(3, Math.round(w / 1.5));
  for (let i = 0; i < n; i++)
    b.box(kBarre, 0.92, h * 0.44, 0.08, -w / 2 + (i + 0.5) * w / n, 0.08, 0.15);
  if (d > 0) b.box(kBarre, w * 0.72, 0.13, 0.08, 0, -h * 0.32, 0.15); // riga secondaria
  if (d === 2) for (let i = 0; i < Math.max(4, Math.round(w / 1.1)); i++)
    b.sfera(kBarre, 0.09, -w / 2 + 0.45 + i * (w - 0.9) / Math.max(3, Math.round(w / 1.1) - 1), -h / 2 - 0.28, 0.06, 1, 1, 1, 6);
  b.pop();
}
// Siepe alta in fioriera rettangolare, con fiori in alta.
function siepe(b, q, x, z, w, kFoglie = 'verde', kVaso = 'cornice', kFiori = null) {
  const d = det(q);
  b.box(kVaso, w, 0.62, 0.95, x, 0.31, z);
  if (d > 0) b.box('accento', w + 0.08, 0.15, 1.0, x, 0.67, z);
  if (d === 0) { b.box(kFoglie, w * 0.94, 0.72, 0.85, x, 1.0, z); return; }
  const n = d === 2 ? Math.max(3, Math.round(w / 1.05)) : 3;
  for (let i = 0; i < n; i++) {
    const fx = x - w / 2 + (i + 0.5) * w / n;
    if (d === 2) b.sfera(kFoglie, 0.58, fx, 1.08, z, 1.25, 0.88, 1, 8);
    else b.box(kFoglie, 0.95, 0.78, 0.9, fx, 1.08, z, 0.5);
    if (d === 2 && kFiori) b.box(kFiori, 0.26, 0.26, 0.26, fx + 0.22, 1.42, z + 0.26, 0.6);
  }
}
// Albero in vaso grande: vaso, tronco e chioma ampia a tre sfere.
function alberoVaso(b, q, x, z, scala = 1, kFoglie = 'verde', kTronco = 'scuro') {
  const d = det(q), s = seg(q, 10, 7, 7);
  b.cyl('cornice', 0.62 * scala, 0.48 * scala, 0.78 * scala, 9, x, 0.39 * scala, z);
  b.cyl('accento', 0.66 * scala, 0.66 * scala, 0.18 * scala, 9, x, 0.82 * scala, z);
  b.cyl(kTronco, 0.11 * scala, 0.17 * scala, 1.9 * scala, 7, x, 0.8 * scala + 0.95 * scala, z);
  b.sfera(kFoglie, 1.12 * scala, x, 3.35 * scala, z, 1, 1.1, 1, s);
  if (d > 0) {
    b.sfera(kFoglie, 0.74 * scala, x + 0.74 * scala, 2.85 * scala, z + 0.2 * scala, 1, 1, 1, s);
    b.sfera(kFoglie, 0.66 * scala, x - 0.7 * scala, 2.95 * scala, z - 0.16 * scala, 1, 1, 1, s);
  }
}
// Comignolo grande con cappello a quota base y.
function comignolo(b, q, x, y, z, k = 'cornice', kCappello = 'scuro') {
  if (det(q) === 0) { b.box(kCappello, 0.95, 2.1, 0.95, x, y + 1.05, z); return; }
  b.box(k, 0.85, 1.9, 0.85, x, y + 0.95, z);
  b.box(kCappello, 1.2, 0.3, 1.2, x, y + 2.02, z);
  if (det(q) > 0) b.box(k, 0.58, 0.42, 0.58, x, y + 2.36, z);
}
// Antenna TV generica a quota base y (solo media/alta).
function antenna(b, q, x, y, z, k = 'scuro') {
  if (det(q) === 0) return;
  b.cyl(k, 0.045, 0.06, 2.7, 6, x, y + 1.35, z);
  b.box(k, 1.45, 0.08, 0.08, x, y + 2.45, z);
  b.box(k, 1.1, 0.08, 0.08, x, y + 2.02, z, Math.PI / 2);
  if (det(q) === 2) b.box(k, 0.82, 0.08, 0.08, x, y + 1.62, z);
}
// Bandiera grande e colorata su asta, base a y: drappo con fascia chiara
// leggibile da lontano.
function bandiera(b, q, x, y, z, k = 'tetto', kAsta = 'legno', h = 3.8, scala = 1) {
  b.cyl(kAsta, 0.055, 0.075, h, seg(q, 8, 7, 6), x, y + h / 2, z);
  const fw = 2.35 * scala, fh = 1.3 * scala;
  b.box(k, fw, fh, 0.07, x + fw / 2 + 0.06, y + h - fh / 2 - 0.18, z);
  b.box('cornice', fw, fh * 0.34, 0.09, x + fw / 2 + 0.06, y + h - fh / 2 - 0.18, z);
  if (det(q) > 0) b.box(k, fw * 0.4, fh * 0.62, 0.1, x + fw * 0.24, y + h - fh / 2 - 0.18, z);
  if (det(q) > 0) b.sfera(k, 0.14, x, y + h + 0.12, z, 1, 1, 1, 6);
}

// ---- Texture a forte contrasto (scala giusta, giunti scuri evidenti) ----
// Le mappe sono chiare: il colore saturo del materiale da' il tono.
const texIntonaco = () => texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#f8f2e6'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 22; i++) {
    g.fillStyle = `rgba(${185 + (i * 37) % 45},${150 + (i * 23) % 40},105,0.16)`;
    g.beginPath(); g.ellipse((i * 67) % w, (i * 113) % h, 30 + (i * 29) % 48, 18 + (i * 17) % 32, 0, 0, 7); g.fill();
  }
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(100,70,40,0.13)';
    g.fillRect(Math.random() * w, Math.random() * h, 3, 3);
  }
  g.fillStyle = 'rgba(105,75,45,0.20)';
  for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 4, h); // giunti pannelli
  for (let y = 0; y < h; y += 86) g.fillRect(0, y, w, 4);
}, 2, 2);
const texPietra = texCanvas(512, 512, (g, w, h) => {
  g.fillStyle = '#463a2e'; g.fillRect(0, 0, w, h); // malta scura: forte contrasto
  const rh = 64;
  for (let r = 0; r * rh < h; r++) {
    let x = r % 2 ? -70 : 0;
    while (x < w) {
      const bw = 104 + ((r * 31 + x * 7) % 52);
      const v = 158 + ((r * 17 + x * 3) % 58);
      g.fillStyle = `rgb(${v + 34},${v + 14},${v - 22})`;
      g.fillRect(x + 4, r * rh + 4, bw - 8, rh - 8);
      g.fillStyle = 'rgba(255,248,228,0.5)'; g.fillRect(x + 4, r * rh + 4, bw - 8, 7);
      g.fillStyle = 'rgba(42,30,20,0.5)'; g.fillRect(x + 4, r * rh + rh - 12, bw - 8, 8);
      g.fillStyle = 'rgba(42,30,20,0.35)'; g.fillRect(x + bw - 11, r * rh + 4, 7, rh - 8);
      for (let i = 0; i < 60; i++) {
        g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.13)' : 'rgba(55,40,26,0.16)';
        g.fillRect(x + 6 + Math.random() * (bw - 14), r * rh + 6 + Math.random() * (rh - 14), 4, 4);
      }
      x += bw;
    }
  }
}, 3, 2);
const texTegole = texCanvas(384, 384, (g, w, h) => {
  g.fillStyle = '#d9b294'; g.fillRect(0, 0, w, h);
  const rh = 56, cw = 48;
  for (let r = 0; r * rh < h + rh; r++) for (let c = -1; c * cw < w + cw; c++) {
    const x = c * cw + (r % 2 ? cw / 2 : 0), y = r * rh;
    const v = 188 + ((r * 29 + c * 13) % 42);
    g.fillStyle = `rgb(${v + 38},${v - 34},${v - 86})`;
    g.beginPath(); g.arc(x + cw / 2, y + rh, cw / 2 - 2, Math.PI, 0); g.fill();
    g.fillRect(x + 2, y + rh / 2, cw - 4, rh / 2);
    g.fillStyle = 'rgba(80,32,16,0.5)'; g.fillRect(x + 2, y + rh - 7, cw - 4, 7);
    g.fillStyle = 'rgba(255,238,218,0.5)'; g.fillRect(x + cw / 2 - 4, y + 7, 8, rh - 14);
  }
}, 3, 2);
const texLegno = texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#e6cda6'; g.fillRect(0, 0, w, h);
  for (let p = 0; p < 4; p++) {
    g.fillStyle = `rgba(145,98,54,${0.14 + (p % 3) * 0.07})`;
    g.fillRect(0, p * 64, w, 64);
    g.fillStyle = 'rgba(70,42,20,0.7)'; g.fillRect(0, p * 64, w, 4);
    for (let i = 0; i < 20; i++) {
      g.strokeStyle = `rgba(110,70,34,${0.22 + (i % 4) * 0.07})`;
      g.beginPath();
      const y = p * 64 + 7 + ((i * 37) % 52);
      g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 3, w * 0.7, y - 3, w, y + 2); g.stroke();
    }
  }
}, 2, 2);

// Palette per modello (max 6 materiali): colori saturi e distinti.
// vetro = blu notte scuro e riflettente, cornice = bianco caldo.
const vetroScuro = () => mat(0x14324e, { r: 0.16, m: 0.4, env: 1.25 });
const corniceChiara = () => mat(0xfff4df, { r: 0.72 });
const PAL = {
  terrazzi: { // ocra satura, accento verde acqua
    muro: mat(0xf0b04a, { map: texIntonaco() }), cornice: corniceChiara(),
    vetro: vetroScuro(), scuro: mat(0x33261c, { r: 0.85 }),
    accento: mat(0x14957f, { r: 0.55 }), verde: mat(0x2e8f3e, { r: 0.95 }),
  },
  logge: { // terracotta, persiane verde bosco, tetto rosso
    muro: mat(0xd06a3e, { map: texIntonaco() }), cornice: corniceChiara(),
    vetro: vetroScuro(), scuro: mat(0x35241a, { r: 0.85 }),
    accento: mat(0x1e7a4a, { r: 0.55 }), tetto: mat(0xa83220, { map: texTegole, r: 0.9 }),
  },
  finestre: { // menta satura, persiane corallo, tetto mattone
    muro: mat(0x8fd0b8, { map: texIntonaco() }), cornice: corniceChiara(),
    vetro: vetroScuro(), scuro: mat(0x2c5a38, { r: 0.9 }),
    accento: mat(0xd64533, { r: 0.55 }), tetto: mat(0x93391f, { map: texTegole, r: 0.9 }),
  },
  scalini: { // rosa saturo, accento viola, verde terrazze
    muro: mat(0xe893ae, { map: texIntonaco() }), cornice: corniceChiara(),
    vetro: vetroScuro(), scuro: mat(0x3a2733, { r: 0.85 }),
    accento: mat(0x9668b8, { r: 0.55 }), verde: mat(0x2e8f3e, { r: 0.95 }),
  },
  castello: {
    pietra: mat(0xdccdb2, { map: texPietra, r: 0.95 }), cornice: mat(0xf3e8d2, { r: 0.8 }),
    vetro: vetroScuro(), scuro: mat(0x2e2620, { r: 0.85 }),
    tetto: mat(0xa83220, { map: texTegole, r: 0.9 }), legno: mat(0x8a5a30, { map: texLegno, r: 0.85 }),
  },
  fermata: {
    accento: mat(0x0d7a6a, { r: 0.5 }), cornice: corniceChiara(),
    vetro: mat(0x9fd4e8, { r: 0.12, m: 0.3, env: 1.2, tr: true, op: 0.45, doppio: true }),
    scuro: mat(0x2c3438, { r: 0.8 }), legno: mat(0xa06a38, { map: texLegno, r: 0.85 }),
    luce: mat(0xffe2b0, { r: 0.4, e: 0xffc978, ei: 1.0 }),
  },
  negozioTenda: { // giallo caldo, tenda e insegna verdi, tetto rosso
    muro: mat(0xeab54d, { map: texIntonaco() }), cornice: corniceChiara(),
    vetro: vetroScuro(),
    accento: mat(0x17704a, { r: 0.55 }), tetto: mat(0xa83220, { map: texTegole, r: 0.9 }),
    luce: mat(0xffe9bd, { r: 0.35, e: 0xffd98f, ei: 0.6 }),
  },
  negozioAngolo: { // arancio, tenda e insegna verde acqua, tetto rosso
    muro: mat(0xd97c3f, { map: texIntonaco() }), cornice: corniceChiara(),
    vetro: vetroScuro(),
    accento: mat(0x0f6e63, { r: 0.55 }), tetto: mat(0x9c3a1e, { map: texTegole, r: 0.9 }),
    luce: mat(0xffe9bd, { r: 0.35, e: 0xffd98f, ei: 0.6 }),
  },
};
const MATS = PAL.terrazzi; // fallback del costruttore

// Palazzina parametrica moderna: zoccolo bugnato, marcapiani sporgenti,
// cantonali, portale con pensilina e lanterne, finestre grandi con
// persiane/tende, e per stile: balconi profondi, logge ad arco,
// bow-window centrale, o terrazze a scalini con pergole.
function palazzina(q, op) {
  const b = new B(op.palette), d = det(q);
  const { w, dep, piani, stile } = op;
  const hp = 3.05, H = piani * hp + 0.9;
  const kFoglie = op.kFoglie, kFiori = op.kFiori;
  const spread = w / 2 - 2.55;
  const colonneX = stile === 'finestre' ? [-spread, spread] : [-spread, 0, spread];
  const zPorta = stile === 'finestre' ? dep / 2 + 1.1 : dep / 2;

  // --- corpo ---
  if (stile === 'scalini') {
    for (let p = 0; p < piani; p++) {
      const arretra = p * 1.2;
      b.box('muro', w, hp, dep - arretra, 0, 0.9 + p * hp + hp / 2, -arretra / 2);
    }
  } else {
    b.box('muro', w, piani * hp, dep, 0, 0.9 + piani * hp / 2, 0);
  }
  if (stile === 'finestre') // bow-window centrale sporgente a tutta altezza
    b.box('muro', 3.7, piani * hp, 1.6, 0, 0.9 + piani * hp / 2, dep / 2 + 0.3);
  if (stile === 'balconi') // torrette d'angolo frontali
    for (const s of [-1, 1])
      b.box('muro', 1.7, piani * hp, 1.8, s * (w / 2 - 0.85), 0.9 + piani * hp / 2, dep / 2 - 0.55);

  // --- zoccolo bugnato: fondo scuro + blocchi chiari con giunti evidenti ---
  b.box('scuro', w + 0.44, 0.95, dep + 0.44, 0, 0.48, 0);
  if (d === 0) {
    b.box('accento', w + 0.6, 0.55, dep + 0.6, 0, 0.75, 0);
  } else {
    for (const [ry, len] of [[0, w], [Math.PI, w], [Math.PI / 2, dep], [-Math.PI / 2, dep]]) {
      if (d === 1 && ry !== 0) continue; // media: bugnato solo sul fronte
      b.push(0, 0, 0, ry);
      const n = Math.max(3, Math.floor(len / 2.1)), bw = len / n;
      for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) {
        const x = -len / 2 + (i + 0.5) * bw + (r ? bw * 0.24 : -bw * 0.1);
        if (x > len / 2 - bw * 0.3) continue;
        b.box('cornice', bw - 0.14, 0.4, 0.2, x, 0.27 + r * 0.47, (ry === 0 || ry === Math.PI ? dep : w) / 2 + 0.26);
      }
      b.pop();
    }
    b.box('accento', w + 0.62, 0.18, dep + 0.62, 0, 1.0, 0); // cordolo colorato
  }

  // --- cantonali larghi con capitello (non sugli scalini: terrazze) ---
  if (stile !== 'scalini') for (const s of [-1, 1]) {
    b.box('cornice', 0.85, piani * hp, 0.26, s * (w / 2 - 0.42), 0.9 + piani * hp / 2, dep / 2 + 0.05);
    if (d > 0) b.box('cornice', 0.26, piani * hp, 0.85, s * (w / 2 + 0.05), 0.9 + piani * hp / 2, dep / 2 - 0.42);
    if (d > 0) b.box('accento', 0.95, 0.34, 0.34, s * (w / 2 - 0.42), H - 0.35, dep / 2 + 0.08);
  }

  // --- marcapiani sporgenti a ogni piano + fascia colorata frontale ---
  for (let p = 0; p < piani; p++) {
    const y = 0.9 + (p + 1) * hp - 0.12;
    const arretra = stile === 'scalini' ? p * 1.2 : 0;
    b.box('cornice', w + 0.52, 0.34, dep - arretra + 0.52, 0, y, -arretra / 2);
    if (d > 0) b.box('accento', w + 0.56, 0.15, 0.16, 0, y - 0.25, dep / 2 - arretra + 0.27);
    if (stile === 'finestre') b.box('cornice', 4.15, 0.34, 2.05, 0, y, dep / 2 + 0.3);
  }

  // --- finestre frontali, balconi/logge/terrazze ---
  for (let p = 0; p < piani; p++) {
    const base = 0.9 + p * hp;
    const zf = stile === 'scalini' ? dep / 2 - p * 1.2 : dep / 2;
    for (const x of colonneX) {
      if (p === 0 && x === 0) continue; // portale
      const portaFin = stile !== 'finestre' && p > 0;
      const fw = portaFin ? (stile === 'logge' ? 2.15 : 1.75) : 1.5, fh = portaFin ? 2.5 : p === 0 ? 1.95 : 1.85;
      const fy = portaFin ? base + 1.5 : base + 1.82;
      finestra(b, q, x, fy, zf, fw, fh, 0, {
        persiane: 'accento', soloVetro: stile === 'logge' && p > 0, semplice: stile === 'logge' && d === 1,
        tenda: d === 2 && (p + Math.round(x)) % 2 === 0 ? 'muro' : null,
        fioriera: p === 0 && d > 0 ? 'accento' : null, foglie: kFoglie, fiori: kFiori,
      });
      if (portaFin && stile === 'balconi')
        balcone(b, q, x, base + 0.22, zf, x === 0 ? 3.5 : 3.1, 1.55, 0, { foglie: kFoglie, fiori: kFiori });
      if (portaFin && stile === 'logge') {
        // loggia ad arco: soletta, colonne grosse, arco a conci, parapetto
        const zl = zf + 1.55;
        balcone(b, q, x, base + 0.22, zf, 3.7, 1.55, 0, { foglie: kFoglie, fiori: kFiori });
        for (const s of [-1, 1]) {
          b.box('accento', 0.38, hp - 0.55, 0.38, x + s * 1.62, base + (hp - 0.55) / 2 + 0.22, zl - 0.2);
          if (d === 2) {
            b.box('accento', 0.56, 0.3, 0.56, x + s * 1.62, base + hp - 0.62, zl - 0.2); // capitello
            b.box('accento', 0.56, 0.3, 0.56, x + s * 1.62, base + 0.42, zl - 0.2); // base
          }
        }
        if (d > 0) b.arco('cornice', 'accento', 1.62, 0.42, 0.4, x, base + hp - 1.95, zl - 0.2, 0, d === 2 ? 9 : 6);
        b.box('accento', 3.7, 0.34, 0.4, x, base + hp - 0.28, zl - 0.2); // trave sopra l'arco
        if (d === 2) b.sfera(kFoglie, 0.34, x - 1.15, base + 0.75, zl - 0.45, 1.2, 0.9, 1, 6);
      }
      if (stile === 'finestre' && p > 0) // balconcino francese profondo
        balcone(b, q, x, base + 0.72, zf, 2.5, 0.62, 0, { foglie: kFoglie, fiori: kFiori });
    }
    if (stile === 'finestre') { // finestre del bow-window: fronte e fianchi
      if (p > 0) finestra(b, q, 0, base + 1.82, dep / 2 + 1.1, 1.7, 1.95, 0,
        { persiane: 'accento', tenda: d > 0 ? 'muro' : null });
      if (d > 0) for (const s of [-1, 1])
        finestra(b, q, s * 1.85, base + 1.82, dep / 2 + 0.3, 0.95, 1.7, s * Math.PI / 2, { persiane: 'accento', semplice: true });
    }
    if (stile === 'balconi' && d === 2) // finestrelle delle torrette d'angolo
      for (const s of [-1, 1])
        finestra(b, q, s * (w / 2 - 0.85), base + 1.85, dep / 2 + 0.35, 0.85, 1.5, 0, { persiane: 'accento', semplice: true });
    if (stile === 'scalini' && p > 0) {
      // terrazza: parapetto pieno, siepe con fiori, pergola, alberi in vaso
      const yT = base + 0.05, zBordo = dep / 2 - (p - 1) * 1.2 + 0.1;
      b.box('accento', w - 0.4, 0.55, 0.18, 0, yT + 0.28, zBordo);
      b.box('cornice', w - 0.3, 0.16, 0.3, 0, yT + 0.64, zBordo);
      if (d > 0) {
        b.box('cornice', w - 1.6, 0.5, 0.75, 0, yT + 0.25, zf + 0.62); // fioriera lunga
        const n = d === 2 ? 7 : 5;
        for (let i = 0; i < n; i++) {
          const fx = -w / 2 + 1.3 + i * (w - 2.6) / (n - 1);
          if (d === 2) b.sfera(kFoglie, 0.42, fx, yT + 0.72, zf + 0.62, 1.2, 0.85, 1, 7);
          else b.box(kFoglie, 0.8, 0.62, 0.75, fx, yT + 0.72, zf + 0.62, 0.5);
          if (d === 2) b.box(kFiori, 0.26, 0.26, 0.26, fx + 0.24, yT + 1.0, zf + 0.82, 0.6);
        }
        // pergola sulla terrazza: pali e travi colorate
        for (const s of [-1, 1]) b.box('accento', 0.2, 2.35, 0.2, s * (w / 2 - 1.1), yT + 1.18, zBordo - 0.25);
        const nb = d === 2 ? 6 : 4;
        for (let i = 0; i < nb; i++)
          b.box(i % 2 ? 'cornice' : 'accento', 0.24, 0.14, 1.5, -w / 2 + 1.1 + i * (w - 2.2) / (nb - 1), yT + 2.42, zBordo - 0.75);
        b.box('accento', w - 1.9, 0.18, 0.24, 0, yT + 2.3, zBordo - 0.25);
      }
      if (d === 2) { // alberello in vaso, lati alternati
        const xa = (p % 2 ? 1 : -1) * (w / 2 - 1.7);
        b.push(xa, yT, zf + 0.62); alberoVaso(b, q, 0, 0, 0.62, kFoglie, 'scuro'); b.pop();
      }
    }
    // finestre laterali grandi; retro niente (micro invisibile)
    if (d === 2) for (const s of [-1, 1]) {
      finestra(b, q, s * w / 2, base + 1.82, dep / 6, 1.35, 1.8, s * Math.PI / 2, { persiane: 'accento' });
      finestra(b, q, s * w / 2, base + 1.82, -dep / 3.2, 1.2, 1.65, s * Math.PI / 2, { semplice: true });
    } else if (d === 1 && p > 0) for (const s of [-1, 1])
      finestra(b, q, s * w / 2, base + 1.82, dep / 6, 1.35, 1.8, s * Math.PI / 2, { semplice: true });
  }

  // --- portale con pensilina, lanterne, targa, alberi e lampioni ---
  porta(b, q, 0, zPorta, 2.15, 2.85, 0, 'accento');
  if (d > 0) {
    b.box('accento', 4.1, 0.2, stile === 'finestre' ? 1.25 : 1.6, 0, 3.72, zPorta + (stile === 'finestre' ? 0.55 : 0.72)); // pensilina grande
    b.box('cornice', 4.1, 0.16, 0.14, 0, 3.58, zPorta + (stile === 'finestre' ? 1.14 : 1.48));
    for (const s of [-1, 1]) {
      b.box('cornice', 0.18, 0.7, 0.9, s * 1.75, 3.28, zPorta + 0.42, 0, 0.3); // mensole
      lanterna(b, q, s * 1.95, 2.75, zPorta + 0.1);
    }
    b.box('accento', 0.62, 0.62, 0.1, 1.95, 1.95, zPorta + 0.08); // targa civica generica
    b.box('cornice', 0.4, 0.4, 0.11, 1.95, 1.95, zPorta + 0.09);
  } else b.box('accento', 3.6, 0.18, 1.4, 0, 3.55, zPorta + 0.65);
  if (d === 2) {
    for (const s of [-1, 1]) {
      alberoVaso(b, q, s * 3.25, dep / 2 + 0.98, 0.92, kFoglie, 'scuro');
      lampione(b, q, s * (w / 2 - 0.95), dep / 2 + 1.35, 'scuro', 'cornice', 3.6);
    }
  } else if (d === 1) {
    alberoVaso(b, q, -3.25, dep / 2 + 0.98, 0.92, kFoglie, 'scuro');
    siepe(b, q, 3.25, dep / 2 + 1.0, 2.2, kFoglie, 'cornice', kFiori);
  } else {
    siepe(b, q, -3.25, dep / 2 + 1.0, 2.2, kFoglie, 'cornice');
  }

  // --- tetto ---
  if (op.tetto === 'falde') {
    const hT = op.altezzaTetto || 2.6;
    cornicione(b, 'cornice', w, dep, H - 0.05, 0.48, 0.48, d > 0 ? 'accento' : null);
    b.tetto2('tetto', dep + 1.25, hT, w + 1.25, 0, H + 0.18, 0, Math.PI / 2);
    if (d > 0) b.box('tetto', w + 1.35, 0.26, 0.5, 0, H + 0.18 + hT + 0.06, 0); // colmo
    if (d > 0) { // grondaia grossa e pluviali
      b.cyl('scuro', 0.13, 0.13, w + 1.0, 8, 0, H + 0.02, dep / 2 + 0.6, 0, 0, Math.PI / 2);
      if (d === 2) for (const s of [-1, 1]) b.cyl('scuro', 0.1, 0.1, H - 0.8, 8, s * (w / 2 - 0.55), (H - 0.8) / 2 + 0.4, dep / 2 + 0.6);
    }
    // abbaini grandi sulla falda frontale
    const abbaini = d === 2 ? [-spread, spread] : [0];
    for (const x of abbaini) {
      if (stile === 'finestre' && x === 0) continue;
      b.box('muro', 1.7, 1.8, 1.5, x, H + 0.85, dep / 4 + 0.45);
      b.tetto2('tetto', 2.0, 0.85, 2.0, x, H + 1.75, dep / 4 + 0.45);
      finestra(b, q, x, H + 0.9, dep / 4 + 1.2, 1.0, 1.3, 0, { persiane: d > 0 ? 'accento' : null });
    }
    if (stile === 'finestre') // cappello piramidale del bow-window
      b.cono('tetto', 2.75, 1.5, 4, 0, H + 0.55, dep / 2 + 0.3, Math.PI / 4);
    comignolo(b, q, -w / 4, H + hT - 1.45, 0, 'cornice', 'scuro');
    if (d === 2) comignolo(b, q, w / 3.2, H + hT - 1.5, -dep / 5, 'cornice', 'scuro');
    if (d > 0) antenna(b, q, w / 4, H + hT - 1.7, 0, 'scuro');
  } else {
    // tetto piano: cornicione, parapetto con copertina colorata, attico,
    // pergola grande a strisce, alberi, comignolo
    const arretraTop = stile === 'scalini' ? (piani - 1) * 1.2 : 0;
    const zc = -arretraTop / 2, dc = dep - arretraTop;
    b.push(0, 0, zc); cornicione(b, 'cornice', w, dc, H - 0.02, 0.48, 0.48, d > 0 ? 'accento' : null); b.pop();
    if (d === 0) { // parapetto come lastra piena con copertina colorata
      b.box('muro', w - 0.6, 0.8, dc - 0.6, 0, H + 0.6, zc);
      b.box('accento', w - 0.35, 0.2, dc - 0.35, 0, H + 1.08, zc);
    } else for (const s of [-1, 1]) {
      b.box('muro', w - 0.5, 0.85, 0.3, 0, H + 0.62, zc + s * (dc / 2 - 0.35));
      b.box('accento', w - 0.3, 0.18, 0.48, 0, H + 1.12, zc + s * (dc / 2 - 0.35));
      b.box('muro', 0.3, 0.85, dc - 0.5, s * (w / 2 - 0.35), H + 0.62, zc);
      b.box('accento', 0.48, 0.18, dc - 0.3, s * (w / 2 - 0.35), H + 1.12, zc);
    }
    if (stile === 'balconi') for (const s of [-1, 1]) { // cappelli torrette
      if (d > 0) b.box('accento', 2.1, 0.3, 2.2, s * (w / 2 - 0.85), H + 0.32, dep / 2 - 0.55);
      b.cono('accento', 1.55, 1.15, 4, s * (w / 2 - 0.85), H + 1.02, dep / 2 - 0.55, Math.PI / 4);
    }
    // attico arretrato con finestre (non in leggera)
    if (d > 0) {
      b.box('muro', w * 0.52, 1.9, dc * 0.44, -w * 0.14, H + 1.15, zc - dc * 0.18);
      b.box('cornice', w * 0.52 + 0.5, 0.28, dc * 0.44 + 0.5, -w * 0.14, H + 2.22, zc - dc * 0.18);
      for (const dx of [-1.6, 1.6])
        finestra(b, q, -w * 0.14 + dx, H + 1.2, zc - dc * 0.18 + dc * 0.22, 1.15, 1.3, 0, { persiane: 'accento', semplice: d === 1 });
    }
    // pergola grande sul tetto
    const px = w * 0.24, pz = zc + dc * 0.16;
    for (const dx of [-2.3, 2.3]) for (const dz of [-1.7, 1.7])
      b.box('accento', 0.24, 2.5, 0.24, px + dx, H + 1.45, pz + dz);
    const nb = d === 2 ? 7 : d === 1 ? 5 : 3;
    for (let i = 0; i < nb; i++)
      b.box(i % 2 ? 'cornice' : 'accento', 5.6, 0.16, 0.42, px, H + 2.82, pz - 1.9 + i * 3.8 / Math.max(1, nb - 1));
    if (d > 0) {
      b.box('accento', 5.6, 0.2, 0.28, px, H + 2.62, pz + 1.7);
      b.box('accento', 5.6, 0.2, 0.28, px, H + 2.62, pz - 1.7);
      b.push(w / 2 - 1.7, H + 0.2, zc + dc / 2 - 1.5); alberoVaso(b, q, 0, 0, 0.62, kFoglie, 'scuro'); b.pop();
      if (d === 2) { b.push(0, H + 0.2, 0); siepe(b, q, -w / 2 + 2.5, zc + dc / 2 - 1.3, 3.2, kFoglie, 'cornice', kFiori); b.pop(); }
    }
    comignolo(b, q, w / 3, H + 0.2, zc - dc / 3.2, 'cornice', 'scuro');
    if (d > 0) antenna(b, q, -w / 3, H + 0.2, zc - dc / 3.2, 'scuro');
  }
  return b.build();
}

// Castello in pietra: mastio con torrette e stendardi, quattro torri tonde
// con tetti conici e bandiere grandi, mura con merli grossi e contrafforti,
// porta ad arco a conci con saracinesca, ponte con parapetti e lampioni.
function castello(q) {
  const b = new B(PAL.castello), d = det(q), s = seg(q, 22, 14, 7);
  b.box('pietra', 26, 1.2, 20, 0, 0.6, 0); // basamento
  b.box('cornice', 26.6, 0.36, 20.6, 0, 1.32, 0); // cordolo chiaro
  // mura perimetrali (fronte con varco centrale per la porta)
  b.box('pietra', 9.3, 7, 1.7, -8.35, 4.7, 8.6);
  b.box('pietra', 9.3, 7, 1.7, 8.35, 4.7, 8.6);
  b.box('pietra', 7.4, 2.4, 1.7, 0, 7.0, 8.6); // sopra la porta
  b.box('pietra', 26, 7, 1.7, 0, 4.7, -8.6);
  b.box('pietra', 1.7, 7, 15.5, -12.2, 4.7, 0);
  b.box('pietra', 1.7, 7, 15.5, 12.2, 4.7, 0);
  // camminamento con fascia chiara sotto i merli
  b.box('cornice', 26.4, 0.42, 0.7, 0, 8.35, 9.25);
  if (d > 0) {
    b.box('cornice', 26.4, 0.42, 0.7, 0, 8.35, -9.25);
    for (const sx of [-1, 1]) b.box('cornice', 0.7, 0.42, 17.4, sx * 12.85, 8.35, 0);
  }
  // merli GROSSI e leggibili su tutto il perimetro
  {
    const passo = d === 2 ? 2.05 : d === 1 ? 3.4 : 5.8;
    for (let x = -12.2; x <= 12.21; x += passo) {
      if (Math.abs(x) > 3.9) b.box('pietra', 1.35, 1.35, 0.65, x, 9.2, 9.2);
      b.box('pietra', 1.35, 1.35, 0.65, x, 9.2, -9.2);
    }
    for (let z = -7.2; z <= 7.21; z += passo) {
      b.box('pietra', 0.65, 1.35, 1.35, -12.8, 9.2, z);
      b.box('pietra', 0.65, 1.35, 1.35, 12.8, 9.2, z);
    }
    if (d === 2) for (let x = -11.2; x <= 11.21; x += 2.05) // mensole sotto i merli
      if (Math.abs(x) > 3.9) b.box('cornice', 0.45, 0.6, 0.55, x, 7.75, 9.55);
  }
  // contrafforti a gradoni sul fronte, tra porta e torri
  if (d > 0) for (const sx of [-1, 1]) for (const fx of d === 2 ? [5.6, 9.4] : [7.5]) {
    b.box('pietra', 1.5, 4.6, 1.1, sx * fx, 3.5, 9.55);
    b.box('pietra', 1.3, 2.2, 0.85, sx * fx, 6.6, 9.42);
    b.box('cornice', 1.6, 0.3, 1.2, sx * fx, 5.9, 9.55);
  }
  // feritoie contrastate nelle mura frontali: cornice chiara + fessura scura
  if (d > 0) for (const sx of [-1, 1]) for (const fx of d === 2 ? [7.5, 11.0] : [9.2]) {
    b.box('cornice', 0.85, 1.9, 0.3, sx * fx, 6.1, 9.5);
    b.box('scuro', 0.42, 1.55, 0.34, sx * fx, 6.1, 9.54);
    b.box('vetro', 0.2, 1.3, 0.36, sx * fx, 6.1, 9.56);
  }
  // porta ad arco grande: conci alternati, battenti, saracinesca a grata
  b.box('scuro', 4.9, 6.0, 0.6, 0, 3.6, 8.4);
  b.arco('cornice', 'pietra', 2.55, 0.75, 0.65, 0, 5.85, 9.5, 0, d === 0 ? 5 : d === 1 ? 8 : 11);
  for (const sx of [-1, 1]) b.box('cornice', 0.75, 5.9, 0.65, sx * 2.55, 3.15, 9.5); // piedritti
  b.box('legno', 2.15, 5.0, 0.24, -1.12, 3.3, 8.78);
  b.box('legno', 2.15, 5.0, 0.24, 1.12, 3.3, 8.78);
  if (d > 0) for (const x of [-1.12, 1.12]) {
    for (let i = 0; i < 3; i++) b.box('scuro', 2.15, 0.22, 0.1, x, 1.7 + i * 1.65, 8.95);
    if (d === 2) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++)
      b.sfera('scuro', 0.11, x - 0.68 + j * 0.68, 1.25 + i * 1.35, 8.98, 1, 1, 0.6, 7); // borchie grosse
    b.toro('scuro', 0.3, 0.07, x > 0 ? 0.42 : -0.42, 3.2, 9.02, 0, 0, 0, 12); // anello
  }
  if (d > 0) { // saracinesca: barre grosse con punte, davanti ai battenti
    const passo = d === 2 ? 0.52 : 0.78;
    for (let x = -2.05; x <= 2.06; x += passo) {
      b.box('scuro', 0.15, 5.3, 0.15, x, 3.65, 9.28);
      b.cono('scuro', 0.15, 0.55, 6, x, 0.78, 9.28, 0, Math.PI);
    }
    for (const y of [1.5, 3.1, 4.7, 5.95]) b.box('scuro', 4.5, 0.19, 0.17, 0, y, 9.28);
    b.box('scuro', 5.1, 0.45, 0.6, 0, 6.45, 9.15); // cassonetto
  }
  // scudo generico sopra l'arco + stendardi ai lati della porta
  b.box('tetto', 1.35, 1.6, 0.22, 0, 7.55, 9.52);
  if (d > 0) {
    b.box('cornice', 0.85, 1.1, 0.24, 0, 7.55, 9.54);
    b.box('tetto', 0.42, 0.62, 0.26, 0, 7.55, 9.56);
  }
  if (d > 0) for (const sx of [-1, 1]) {
    b.cyl('legno', 0.06, 0.06, 2.6, 6, sx * 3.9, 7.6, 9.62, 0, 0, Math.PI / 2); // asta orizzontale
    b.box('tetto', 1.15, 2.5, 0.1, sx * 3.9, 6.15, 9.62); // stendardo lungo
    b.box('cornice', 1.15, 0.5, 0.12, sx * 3.9, 6.75, 9.63);
    b.cono('tetto', 0.58, 0.85, 4, sx * 3.9, 4.48, 9.62, Math.PI / 4); // punta stendardo
    lanterna(b, q, sx * 3.35, 4.9, 9.45, 'scuro', 'cornice');
  }
  // ponte con parapetti pieni, assi e lampioni
  b.box('cornice', 7.0, 0.4, 3.0, 0, 0.2, 10.35);
  if (d > 0) {
    for (const sx of [-1, 1]) {
      b.box('pietra', 0.55, 1.0, 3.0, sx * 3.2, 0.7, 10.35);
      b.box('cornice', 0.75, 0.22, 3.15, sx * 3.2, 1.3, 10.35);
      lampione(b, q, sx * 4.25, 11.35, 'scuro', 'cornice', 3.4);
    }
    if (d === 2) for (let i = 0; i < 5; i++)
      b.box('legno', 5.8, 0.09, 0.4, 0, 0.45, 9.35 + i * 0.55);
  }
  // mastio centrale: cantonali, finestre grandi con persiane, stendardi,
  // merli, torrette d'angolo con coni, tetto a falde, bandiera grande
  b.box('pietra', 10.5, 17, 9.5, 0, 9.7, -3.5);
  if (d > 0) for (const sx of [-1, 1]) {
    b.box('cornice', 0.85, 17, 0.35, sx * 4.95, 9.7, 1.3);
    b.box('cornice', 0.35, 17, 0.85, sx * 5.3, 9.7, 0.95);
    if (d === 2) {
      b.box('cornice', 10.9, 0.4, 0.4, 0, 10.2, 1.35); // fasce marcapiano mastio
      b.box('cornice', 10.9, 0.4, 0.4, 0, 14.6, 1.35);
    }
  }
  b.box('cornice', 11.6, 0.8, 10.6, 0, 18.6, -3.5);
  if (d > 0) for (let x = -5.0; x <= 5.01; x += d === 2 ? 2.0 : 3.35)
    b.box('pietra', 1.15, 1.1, 0.55, x, 19.5, 1.55); // merli mastio
  b.tetto2('tetto', 11.0, 4.7, 12.0, 0, 19.0, -3.5, Math.PI / 2);
  if (d > 0) b.box('tetto', 12.1, 0.34, 0.55, 0, 23.82, -3.5); // colmo
  if (d > 0) for (const sx of [-1, 1]) { // torrette sugli angoli frontali del mastio
    b.cyl('pietra', 1.05, 1.2, 6.5, seg(q, 14, 11, 8), sx * 5.15, 16.2, 1.15);
    b.cyl('cornice', 1.28, 1.28, 0.45, seg(q, 14, 11, 8), sx * 5.15, 19.6, 1.15);
    b.cono('tetto', 1.5, 2.5, seg(q, 14, 11, 8), sx * 5.15, 21.05, 1.15);
    if (d > 0) {
      b.box('scuro', 0.4, 1.25, 0.3, sx * 5.15, 17.6, 2.18);
      b.box('vetro', 0.22, 1.0, 0.32, sx * 5.15, 17.6, 2.2);
    }
  }
  if (d > 0) for (let p = 0; p < 3; p++) for (const x of d === 2 ? [-2.9, 0, 2.9] : [-2.9, 2.9])
    finestra(b, q, x, 7.2 + p * 4.4, 1.25, 1.25, 2.1, 0,
      { persiane: 'legno', semplice: d === 1, tenda: p === 2 && x === 0 ? 'tetto' : null });
  else for (const x of [-2.9, 2.9]) finestra(b, q, x, 11.6, 1.25, 1.25, 2.1, 0, { persiane: 'legno' });
  if (d === 2) { // feritoie laterali mastio e porta interna
    for (const sx of [-1, 1]) for (const y of [6.5, 11, 15.5]) {
      b.box('cornice', 0.3, 1.9, 0.85, sx * 5.3, y, -3.5);
      b.box('scuro', 0.34, 1.55, 0.42, sx * 5.34, y, -3.5);
    }
    b.box('cornice', 2.2, 3.3, 0.35, 0, 2.85, 1.3);
    b.box('legno', 1.7, 3.0, 0.2, 0, 2.7, 1.42);
    b.arco('cornice', 'pietra', 1.05, 0.42, 0.4, 0, 4.35, 1.42, 0, 7);
  }
  if (d === 2) for (const sx of [-1, 1]) { // stendardi lunghi sul mastio
    b.box('tetto', 1.25, 4.6, 0.1, sx * 4.35, 13.4, 1.42);
    b.box('cornice', 1.25, 0.65, 0.12, sx * 4.35, 14.9, 1.44);
    b.cono('tetto', 0.64, 1.0, 4, sx * 4.35, 10.62, 1.42, Math.PI / 4);
  }
  bandiera(b, q, 0, 23.55, -3.5, 'tetto', 'legno', d === 0 ? 3.4 : 4.15, 1.25);
  // torri tonde angolari: anelli, feritoie grandi, cono evidente, bandiera
  for (const [x, z, h, fronte] of [[-11.4, 8, 13.5, 1], [11.4, 8, 15, 1], [-11.4, -8, 12, 0], [11.4, -8, 12.5, 0]]) {
    b.cyl('pietra', 2.55, 3.0, h, s, x, 1.2 + h / 2, z);
    b.cyl('cornice', 3.05, 3.05, 0.7, s, x, 1.2 + h + 0.32, z); // anello sotto il cono
    if (d > 0) b.cyl('cornice', 2.85, 2.95, 0.5, s, x, 1.2 + h * 0.55, z); // anello intermedio
    b.cono('tetto', 3.45, 4.6, s, x, 1.2 + h + 2.95, z);
    if (d > 0) b.sfera('cornice', 0.24, x, 1.2 + h + 5.35, z, 1, 1, 1, 6); // pomo
    if (d > 0) {
      const dirZ = fronte ? 1 : -1, dirX = x > 0 ? 1 : -1;
      for (const dy of d === 2 ? [-2.8, -6.6] : [-3.4]) {
        if (h + dy < 4.5) continue;
        b.box('cornice', 0.85, 1.9, 0.35, x, 1.2 + h + dy, z + dirZ * 2.55);
        b.box('scuro', 0.42, 1.55, 0.38, x, 1.2 + h + dy, z + dirZ * 2.6);
        b.box('vetro', 0.2, 1.3, 0.4, x, 1.2 + h + dy, z + dirZ * 2.62);
        if (d === 2) {
          b.box('cornice', 0.35, 1.9, 0.85, x + dirX * 2.55, 1.2 + h + dy - 1.9, z);
          b.box('scuro', 0.38, 1.55, 0.42, x + dirX * 2.6, 1.2 + h + dy - 1.9, z);
        }
      }
    }
    if (d === 2 || (d === 1 && fronte) || (d === 0 && fronte)) bandiera(b, q, x, 1.2 + h + 5.1, z, 'tetto', 'legno', 2.9, 0.85);
  }
  // pozzo nel cortile, grande, con tetto e secchio
  if (d > 0) {
    const px = 5.8, pz = 3.6, sp = seg(q, 16, 12, 8);
    b.cyl('pietra', 1.3, 1.45, 1.15, sp, px, 1.78, pz);
    b.cyl('cornice', 1.45, 1.45, 0.26, sp, px, 2.42, pz);
    b.cyl('scuro', 1.05, 1.05, 0.16, sp, px, 2.5, pz);
    for (const sx of [-1, 1]) b.box('legno', 0.22, 2.7, 0.22, px + sx * 1.2, 2.55, pz);
    b.cyl('legno', 0.11, 0.11, 2.6, 8, px, 3.75, pz, 0, 0, Math.PI / 2);
    b.tetto2('tetto', 2.5, 1.1, 3.5, px, 4.05, pz, Math.PI / 2);
    if (d === 2) {
      b.cyl('scuro', 0.035, 0.035, 1.0, 6, px, 3.2, pz);
      b.box('legno', 0.52, 0.55, 0.52, px, 2.55, pz);
    }
  }
  // edifici interni bassi con finestre e porte grandi
  if (d > 0) {
  b.box('pietra', 6.5, 4.6, 4.5, -7.6, 3.5, -4.5);
  b.tetto2('tetto', 5.4, 2.0, 7.4, -7.6, 5.8, -4.5, Math.PI / 2);
  b.box('pietra', 5.5, 4.0, 4.2, 7.8, 3.2, -4.8);
  b.tetto2('tetto', 5.1, 1.8, 6.4, 7.8, 5.2, -4.8, Math.PI / 2);
  if (d > 0) {
    finestra(b, q, -8.9, 4.0, -2.25, 1.1, 1.6, 0, { persiane: 'legno' });
    finestra(b, q, 8.9, 3.7, -2.7, 1.1, 1.6, 0, { persiane: 'legno' });
    for (const [x, z] of [[-6.2, -2.22], [6.7, -2.68]]) {
      b.box('cornice', 1.55, 2.8, 0.24, x, 2.6, z);
      b.box('legno', 1.25, 2.55, 0.16, x, 2.48, z + 0.07);
      b.sfera('scuro', 0.09, x + 0.42, 2.45, z + 0.18, 1, 1, 1, 6);
    }
    comignolo(b, q, -9.3, 6.7, -4.5, 'pietra', 'scuro');
    comignolo(b, q, 9.2, 6.1, -4.8, 'pietra', 'scuro');
  }
  }
  return b.build();
}

// Fermata dell'autobus: tetto evidente con fascia e bordo luminoso, vetrate
// con telaio spesso, panca a doghe visibile, cartello grande con bus
// generico, pannello orari, cestino, piattaforma con bordo colorato.
function fermata(q) {
  const b = new B(PAL.fermata), d = det(q);
  b.box('cornice', 6.9, 0.3, 2.6, 0, 0.15, 0); // piattaforma
  b.box('accento', 6.9, 0.14, 0.22, 0, 0.34, 1.22); // bordo piattaforma
  if (d > 0) b.box('luce', 6.5, 0.06, 0.5, 0, 0.32, 0.82); // striscia tattile chiara
  for (const x of [-3.05, 3.05]) {
    b.cyl('accento', 0.11, 0.14, 2.7, seg(q, 12, 10, 7), x, 1.62, -0.92);
    if (d > 0) b.cyl('scuro', 0.24, 0.3, 0.34, seg(q, 12, 10, 7), x, 0.42, -0.92);
    if (d === 2) b.cyl('accento', 0.055, 0.055, 1.5, 7, x, 2.62, -0.38, 0, 0.92); // puntone
  }
  // tetto inclinato spesso con fascia colorata e bordo luminoso
  b.box('accento', 7.1, 0.22, 2.85, 0, 3.08, 0, 0, 0.07);
  b.box('cornice', 7.1, 0.34, 0.16, 0, 2.98, 1.4);
  b.box('luce', 7.14, 0.13, 0.12, 0, 2.86, 1.42);
  if (d > 0) {
    b.box('luce', 7.14, 0.1, 0.1, 0, 3.24, -1.4);
    for (const sx of [-1, 1]) b.box('cornice', 0.16, 0.3, 2.9, sx * 3.52, 3.08, 0);
  }
  if (d === 2) for (const x of [-2.3, 0, 2.3])
    b.sfera('luce', 0.15, x, 2.9, 0.15, 1, 0.75, 1, 9); // luci sotto il tetto
  // cartello sul fronte del tetto: pannello con bus generico grande
  if (d > 0) {
  b.box('cornice', 2.5, 0.78, 0.14, 0, 3.34, 1.26);
  b.box('accento', 2.3, 0.62, 0.16, 0, 3.34, 1.28);
  b.box('cornice', 1.05, 0.4, 0.18, -0.45, 3.38, 1.29); // sagoma bus
  b.box('vetro', 0.9, 0.17, 0.19, -0.45, 3.47, 1.29);
  if (d > 0) for (const dx of [-0.78, -0.12])
    b.cyl('scuro', 0.1, 0.1, 0.2, 10, dx, 3.2, 1.29, 0, Math.PI / 2);
  b.box('cornice', 0.78, 0.2, 0.18, 0.68, 3.34, 1.29); // barra scritta generica
  }
  // vetrate posteriori e laterali con telaio spesso (vetro trasparente)
  b.box('vetro', 6.2, 1.95, 0.07, 0, 1.55, -1.0);
  b.box('vetro', 0.07, 1.95, 1.9, -3.22, 1.55, -0.08);
  if (d > 0) b.box('vetro', 0.07, 1.95, 1.9, 3.22, 1.55, -0.08);
  for (const x of [-3.1, -1.05, 1.05, 3.1]) b.box('accento', 0.14, 2.05, 0.14, x, 1.55, -1.0);
  b.box('accento', 6.35, 0.16, 0.16, 0, 2.56, -1.0);
  b.box('accento', 6.35, 0.16, 0.16, 0, 0.56, -1.0);
  if (d > 0) for (const sx of [-1, 1]) {
    b.box('accento', 0.14, 0.16, 1.95, sx * 3.22, 2.56, -0.08);
    b.box('accento', 0.14, 2.05, 0.14, sx * 3.22, 1.55, 0.82);
  }
  // pannello orari grande a destra, mappa generica a sinistra in alta
  if (d > 0) {
    b.box('accento', 1.25, 1.7, 0.1, 2.35, 1.68, -0.93);
    b.box('cornice', 1.1, 1.55, 0.11, 2.35, 1.68, -0.92);
    b.box('accento', 1.1, 0.36, 0.12, 2.35, 2.28, -0.92);
    for (let i = 0; i < 4; i++) {
      b.box('scuro', 0.72, 0.09, 0.12, 2.5, 1.92 - i * 0.28, -0.92);
      b.box(i % 2 ? 'accento' : 'luce', 0.17, 0.17, 0.12, 2.02, 1.92 - i * 0.28, -0.92);
    }
    if (d === 2) {
      b.box('accento', 1.25, 1.7, 0.1, -2.35, 1.68, -0.93);
      b.box('cornice', 1.1, 1.55, 0.11, -2.35, 1.68, -0.92);
      b.box('accento', 0.85, 0.12, 0.12, -2.35, 2.05, -0.92, 0, 0, 0.5);
      b.box('accento', 0.75, 0.12, 0.12, -2.5, 1.6, -0.92, 0, 0, -0.7);
      for (const [x, y] of [[-2.68, 2.2], [-2.35, 1.85], [-2.62, 1.35], [-2.05, 1.15]])
        b.sfera('luce', 0.1, x, y, -0.88, 1, 1, 0.55, 8);
    }
  }
  // panca a doghe spesse con schienale e divisori, davanti alle vetrate
  if (d > 0) {
    for (let i = 0; i < 3; i++) b.box('legno', 3.9, 0.12, 0.2, -0.55, 0.85, -0.68 + i * 0.24);
    for (let i = 0; i < 2; i++) b.box('legno', 3.9, 0.22, 0.1, -0.55, 1.25 + i * 0.36, -0.84 - i * 0.05, 0, -0.14);
  } else {
    b.box('legno', 3.9, 0.16, 0.68, -0.55, 0.85, -0.45);
    b.box('legno', 3.9, 0.5, 0.12, -0.55, 1.32, -0.8, 0, -0.14);
  }
  for (const x of [-2.25, 1.15]) b.box('accento', 0.16, 0.55, 0.62, x, 0.57, -0.45);
  if (d > 0) for (const x of [-1.85, -0.55, 0.75]) {
    b.box('accento', 0.09, 0.4, 0.62, x, 1.08, -0.45);
    b.box('accento', 0.12, 0.09, 0.68, x, 1.3, -0.45);
  }
  // cestino grande accanto alla panca
  b.cyl('accento', 0.36, 0.3, 0.82, seg(q, 14, 11, 8), 2.05, 0.72, 0.42);
  if (d > 0) b.cyl('scuro', 0.33, 0.33, 0.1, seg(q, 14, 11, 8), 2.05, 1.16, 0.42);
  if (d > 0) b.toro('cornice', 0.36, 0.05, 2.05, 1.14, 0.42, Math.PI / 2, 0, 0, seg(q, 16, 12, 8));
  // palina con cartello grande e leggibile (bus generico, senza marchi)
  b.cyl('accento', 0.07, 0.09, 3.3, 8, 3.55, 1.65, 0.85);
  b.cyl('accento', 0.26, 0.34, 0.36, seg(q, 12, 9, 7), 3.55, 0.18, 0.85);
  b.box('accento', 1.3, 1.3, 0.1, 3.55, 2.92, 0.85);
  b.box('cornice', 1.1, 1.1, 0.11, 3.55, 2.92, 0.86);
  b.box('accento', 0.78, 0.46, 0.12, 3.55, 3.03, 0.87); // sagoma bus
  b.box('vetro', 0.66, 0.19, 0.13, 3.55, 3.13, 0.87);
  if (d > 0) {
    for (const dx of [-0.24, 0.24]) b.cyl('scuro', 0.1, 0.1, 0.13, 10, 3.55 + dx, 2.77, 0.87, 0, Math.PI / 2);
    b.box('scuro', 0.74, 0.12, 0.12, 3.55, 2.49, 0.87);
  }
  if (d === 2) b.sfera('luce', 0.12, 3.55, 3.72, 0.85, 1, 1, 1, 9);
  return b.build();
}

// Vetrina grande e luminosa: fondo chiaro acceso, telaio spesso, ripiani
// con merce generica grande e colorata ben visibile, zoccolo colorato.
// (x,z) centro sul filo facciata, facciata +Z.
function vetrina(b, q, x, z, w) {
  const d = det(q);
  b.push(x, 0, z);
  b.box('luce', w, 3.15, 0.14, 0, 2.05, 0.02); // fondo luminoso
  b.box('accento', w + 0.5, 0.34, 0.42, 0, 3.78, 0.14); // traversa alta
  b.box('accento', w + 0.5, 0.72, 0.42, 0, 0.36, 0.14); // zoccolo colorato
  if (d > 0) b.box('cornice', w + 0.54, 0.14, 0.46, 0, 0.78, 0.14);
  for (const s of [-1, 1]) b.box('accento', 0.32, 3.3, 0.42, s * (w / 2 + 0.1), 2.05, 0.14);
  if (d > 0) for (let i = 1; i < 4; i++)
    b.box('accento', 0.16, 3.0, 0.16, -w / 2 + i * w / 4, 2.1, 0.24); // montanti
  b.box('cornice', w - 0.3, 0.16, 0.12, 0, 3.52, 0.2); // striscia luminosa interna
  const ripiani = d === 2 ? [1.12, 1.98, 2.84] : d === 1 ? [1.35, 2.45] : [1.6];
  const chiavi = ['accento', 'tetto', 'cornice', 'luce', 'muro'];
  ripiani.forEach((y, r) => {
    b.box('accento', w - 0.25, 0.11, 0.42, 0, y, 0.2); // ripiano
    const n = d === 2 ? 8 : d === 1 ? 6 : 3;
    for (let i = 0; i < n; i++) {
      const mx = -w / 2 + 0.55 + i * (w - 1.1) / (n - 1) + (r % 2) * 0.14;
      const k = chiavi[(i + r * 2) % chiavi.length];
      if ((i + r) % 3 === 0) b.cyl(k, 0.23, 0.23, 0.68, 8, mx, y + 0.4, 0.2); // barattolo
      else if ((i + r) % 3 === 1) b.box(k, 0.58, 0.72, 0.38, mx, y + 0.42, 0.2, (i % 2) * 0.14); // scatola
      else b.sfera(k, 0.33, mx, y + 0.38, 0.2, 1, 1.08, 0.85, 7); // sfera merce
      if (d === 2) b.box('cornice', 0.34, 0.2, 0.05, mx, y + 0.48, 0.42); // etichetta generica
    }
  });
  b.pop();
}
// Tenda da sole grande a righe larghe con mantovana smerlata.
// (x,y,z) centro sul filo facciata a quota attacco.
function tendaSole(b, q, x, y, z, w) {
  const d = det(q), strisce = d === 2 ? 9 : d === 1 ? 7 : 4;
  for (let i = 0; i < strisce; i++) {
    const sx = x - w / 2 + (i + 0.5) * w / strisce, k = i % 2 ? 'cornice' : 'accento';
    b.box(k, w / strisce, 0.1, 2.15, sx, y, z + 0.92, 0, 0.42);
    b.box(k, w / strisce, 0.55, 0.08, sx, y - 0.72, z + 1.85); // mantovana
    if (d === 2) b.sfera(k, 0.27, sx, y - 1.0, z + 1.85, 1.2, 0.72, 0.42, 6); else if (d === 1) b.box(k, 0.42, 0.3, 0.16, sx, y - 1.02, z + 1.85, 0.5); // smerlo
  }
  if (d > 0) for (const s of [-1, 1])
    b.cyl('accento', 0.055, 0.055, 2.2, 7, x + s * (w / 2 - 0.15), y - 0.55, z + 1.22, 0, 0.95);
}

// Negozio con vetrina luminosa, tenda a righe, insegna grande generica,
// ingresso evidente con pensilina e lanterne, finestre con persiane.
function negozioTenda(q) {
  const b = new B(PAL.negozioTenda), d = det(q);
  b.box('muro', 10, 7.6, 8.5, 0, 3.8, 0);
  b.box('accento', 10.4, 0.8, 8.9, 0, 0.4, 0); // zoccolo scuro
  b.box('accento', 10.44, 0.18, 8.94, 0, 0.88, 0);
  for (const s of [-1, 1]) { // cantonali larghi
    b.box('cornice', 0.8, 7.6, 0.26, s * 4.72, 3.8, 4.3);
    b.box('cornice', 0.26, 7.6, 0.8, s * 5.05, 3.8, 3.97);
    if (d > 0) b.box('accento', 0.9, 0.34, 0.36, s * 4.72, 7.15, 4.33);
  }
  b.box('cornice', 10.5, 0.36, 9.0, 0, 5.32, 0); // marcapiano tra negozio e casa
  b.box('accento', 10.54, 0.16, 0.18, 0, 5.06, 4.52);
  cornicione(b, 'cornice', 10, 8.5, 7.72, 0.48, 0.48, 'accento');
  b.tetto2('tetto', 9.9, 1.9, 11.4, 0, 7.95, 0, Math.PI / 2);
  b.box('tetto', 11.5, 0.26, 0.5, 0, 9.92, 0); // colmo
  if (d > 0) {
    b.cyl('accento', 0.13, 0.13, 10.6, 8, 0, 7.62, 4.78, 0, 0, Math.PI / 2); // grondaia
    for (const s of [-1, 1]) b.cyl('accento', 0.1, 0.1, 7.0, 8, s * 4.62, 3.9, 4.78);
    // abbaino grande sulla falda
    b.box('muro', 1.7, 1.7, 1.5, 0, 8.55, 2.35);
    b.tetto2('tetto', 2.0, 0.8, 2.0, 0, 9.4, 2.35);
    finestra(b, q, 0, 8.6, 3.1, 1.0, 1.25, 0, { persiane: 'accento', buio: 'accento' });
  }
  comignolo(b, q, -3.2, 8.65, 0, 'cornice', 'accento');
  if (d > 0) antenna(b, q, 3.4, 8.5, 0, 'accento');
  vetrina(b, q, -0.85, 4.25, 7.3);
  porta(b, q, 3.85, 4.25, 1.55, 3.1, 0, 'accento', 'accento');
  if (d > 0) {
    b.box('accento', 2.5, 0.18, 1.35, 3.85, 3.95, 4.9); // pensilina ingresso
    lanterna(b, q, 2.75, 3.15, 4.35, 'accento', 'cornice');
    lanterna(b, q, 4.95, 3.15, 4.35, 'accento', 'cornice');
    if (d === 2) { // casse della merce davanti alla vetrina
      b.box('accento', 0.95, 0.95, 0.95, -4.35, 0.48, 5.35, 0.35);
      b.box('tetto', 0.72, 0.72, 0.72, -4.3, 1.3, 5.3, -0.2);
    }
  }
  insegna(b, q, -0.4, 4.8, 4.42, 9.2, 'accento', 'cornice', 0, 1.05);
  tendaSole(b, q, -0.85, 3.98, 4.25, 8.3);
  for (const x of [-3.4, 0, 3.4])
    finestra(b, q, x, 6.55, 4.25, 1.4, 1.85, 0,
      { persiane: 'accento', buio: 'accento', semplice: d === 1, tenda: d === 2 ? 'muro' : null,
        fioriera: d > 0 ? 'accento' : null, foglie: 'accento', fiori: 'tetto' });
  if (d > 0) for (const s of [-1, 1]) {
    finestra(b, q, s * 5, 6.55, 0.6, 1.3, 1.75, s * Math.PI / 2, { persiane: 'accento', buio: 'accento' });
    if (d === 2) finestra(b, q, s * 5, 6.55, -2.6, 1.2, 1.65, s * Math.PI / 2, { buio: 'accento' });
  }
  if (d === 2) {
    siepe(b, q, -3.2, 5.9, 3.0, 'accento', 'cornice', 'tetto');
    siepe(b, q, 0.7, 5.9, 2.5, 'accento', 'cornice', 'tetto');
    lampione(b, q, 5.55, 5.5, 'accento', 'cornice', 3.6);
    alberoVaso(b, q, -5.15, 5.4, 0.85, 'accento', 'accento');
  } else if (d === 1) {
    siepe(b, q, -3.0, 5.9, 3.0, 'accento', 'cornice', 'tetto');
    lampione(b, q, 5.55, 5.5, 'accento', 'cornice', 3.6);
  } else siepe(b, q, -3.0, 5.9, 2.5, 'accento', 'cornice');
  return b.build();
}

// Negozio d'angolo: vetrine luminose e tende su due lati, insegne grandi,
// insegna a bandiera sull'angolo, ingresso evidente, tetto con parapetto.
function negozioAngolo(q) {
  const b = new B(PAL.negozioAngolo), d = det(q);
  b.box('muro', 9.5, 8.6, 9.5, 0, 4.3, 0);
  b.box('accento', 9.9, 0.8, 9.9, 0, 0.4, 0);
  b.box('accento', 9.94, 0.18, 9.94, 0, 0.88, 0);
  b.box('cornice', 10.0, 0.38, 10.0, 0, 5.35, 0); // marcapiano
  if (d > 0) b.box('cornice', 10.0, 0.32, 10.0, 0, 7.55, 0);
  for (const [x, z] of [[-4.55, 4.8], [4.8, -4.55]]) { // cantonali
    b.box('cornice', 0.8, 8.6, 0.26, x, 4.3, z);
    if (d > 0) b.box('cornice', 0.26, 8.6, 0.8, z, 4.3, x);
  }
  cornicione(b, 'cornice', 9.5, 9.5, 8.72, 0.48, 0.48, d > 0 ? 'accento' : null);
  b.box('tetto', 8.7, 0.75, 8.7, 0, 9.3, 0); // tetto piano ribassato rosso
  if (d === 0) b.box('accento', 9.3, 0.22, 9.3, 0, 9.05, 0); // copertina parapetto
  if (d > 0) {
    for (const s of [-1, 1]) {
      b.box('cornice', 9.2, 0.6, 0.3, 0, 9.2, s * 4.5);
      b.box('accento', 9.2, 0.18, 0.46, 0, 9.58, s * 4.5);
      b.box('cornice', 0.3, 0.6, 9.2, s * 4.5, 9.2, 0);
      b.box('accento', 0.46, 0.18, 9.2, s * 4.5, 9.58, 0);
    }
    comignolo(b, q, -2.9, 9.6, -2.6, 'cornice', 'accento');
    antenna(b, q, 2.9, 9.35, -2.8, 'accento');
    if (d === 2) {
      b.box('cornice', 2.1, 1.15, 1.7, 2.4, 10.2, 1.6); // volume tecnico
      b.box('accento', 2.3, 0.2, 1.9, 2.4, 10.86, 1.6);
      b.cyl('accento', 0.38, 0.38, 0.95, 12, -2.6, 10.1, 1.8);
      b.cono('accento', 0.58, 0.48, 12, -2.6, 10.8, 1.8);
    }
  } else comignolo(b, q, -2.9, 9.6, -2.6, 'cornice', 'accento');
  for (const ry of [0, Math.PI / 2]) {
    b.push(0, 0, 0, ry);
    vetrina(b, q, -0.7, 4.75, 7.0);
    insegna(b, q, -0.7, 4.82, 4.92, 8.2, 'accento', 'cornice', 0, 1.05);
    tendaSole(b, q, -0.7, 4.0, 4.75, 7.9);
    for (const x of d === 0 ? [-3.3, -0.7] : [-3.3, -0.7, 1.9])
      finestra(b, q, x, 6.6, 4.75, 1.35, 1.8, 0,
        { persiane: 'accento', buio: 'accento', semplice: d === 1, tenda: d === 2 ? 'muro' : null,
          fioriera: d > 0 ? 'accento' : null, foglie: 'accento', fiori: 'tetto' });
    b.pop();
  }
  if (d === 2) for (const ry of [Math.PI, -Math.PI / 2]) {
    b.push(0, 0, 0, ry);
    for (const x of [-2.5, 0.7]) finestra(b, q, x, 6.6, 4.75, 1.3, 1.75, 0, { buio: 'accento' });
    b.pop();
  }
  porta(b, q, 3.6, 4.75, 1.6, 3.2, 0, 'accento', 'accento');
  if (d > 0) {
    b.box('accento', 2.6, 0.18, 1.4, 3.6, 4.05, 5.42); // pensilina ingresso
    lanterna(b, q, 2.45, 3.25, 4.85, 'accento', 'cornice');
  }
  // insegna a bandiera grande sull'angolo, con braccio e lampadine
  b.box('accento', 0.12, 0.12, 2.2, 5.05, 4.55, 5.05, Math.PI / 4);
  b.box('accento', 1.65, 1.65, 0.12, 5.75, 3.75, 5.75, Math.PI / 4);
  b.box('cornice', 1.15, 1.15, 0.14, 5.75, 3.75, 5.75, Math.PI / 4);
  if (d > 0) b.box('tetto', 0.62, 0.62, 0.16, 5.75, 3.75, 5.75, Math.PI / 4);
  if (d === 2) for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    b.sfera('cornice', 0.1, 5.75 + Math.cos(a) * 0.72 * Math.SQRT1_2, 3.75 + Math.sin(a) * 0.72,
      5.75 - Math.cos(a) * 0.72 * Math.SQRT1_2, 1, 1, 1, 6);
  }
  if (d === 2) {
    siepe(b, q, -3.2, 6.05, 3.1, 'accento', 'cornice', 'tetto');
    b.push(6.05, 0, -3.2, Math.PI / 2); siepe(b, q, 0, 0, 3.1, 'accento', 'cornice', 'tetto'); b.pop();
    lampione(b, q, 6.1, 6.1, 'accento', 'cornice', 3.6);
    alberoVaso(b, q, -5.3, 5.65, 0.85, 'accento', 'accento');
  } else if (d === 1) {
    siepe(b, q, -3.2, 6.05, 3.1, 'accento', 'cornice', 'tetto');
    lampione(b, q, 6.1, 6.1, 'accento', 'cornice', 3.6);
  } else siepe(b, q, -3.2, 6.35, 2.5, 'accento', 'cornice');
  return b.build();
}

export const MODELLI = {
  palazzina_terrazzi: {
    larghezza: 15.1, profondita: 13.5, altezza: 16.2,
    crea: q => palazzina(q, { w: 14, dep: 11, piani: 4, stile: 'balconi', tetto: 'piano',
      palette: PAL.terrazzi, kFoglie: 'verde', kFiori: 'cornice' }),
  },
  palazzina_logge: {
    larghezza: 16.4, profondita: 13.6, altezza: 16.9,
    crea: q => palazzina(q, { w: 15, dep: 11, piani: 4, stile: 'logge', tetto: 'falde', altezzaTetto: 2.6,
      palette: PAL.logge, kFoglie: 'accento', kFiori: 'tetto' }),
  },
  palazzina_finestre: {
    larghezza: 13.4, profondita: 13.2, altezza: 14.0,
    crea: q => palazzina(q, { w: 12, dep: 10, piani: 3, stile: 'finestre', tetto: 'falde', altezzaTetto: 2.8,
      palette: PAL.finestre, kFoglie: 'scuro', kFiori: 'accento' }),
  },
  palazzina_scalini: {
    larghezza: 15.1, profondita: 14.5, altezza: 16.2,
    crea: q => palazzina(q, { w: 14, dep: 12, piani: 4, stile: 'scalini', tetto: 'piano',
      palette: PAL.scalini, kFoglie: 'verde', kFiori: 'cornice' }),
  },
  castello_pietra: {
    larghezza: 29.6, profondita: 23.4, altezza: 28.0,
    crea: q => castello(q),
  },
  fermata_autobus: {
    larghezza: 7.8, profondita: 2.9, altezza: 3.8,
    crea: q => fermata(q),
  },
  negozio_tenda: {
    larghezza: 12.3, profondita: 11.4, altezza: 11.3,
    crea: q => negozioTenda(q),
  },
  negozio_angolo: {
    larghezza: 13.3, profondita: 12.1, altezza: 12.2,
    crea: q => negozioAngolo(q),
  },
};
