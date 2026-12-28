// Gugghiland — citta' tutta rosa, medievale e moderna.
// Modelli per La Rossa dei Borghi (contributi/muse). File autonomo: nessun
// file condiviso, helper duplicati di proposito in ogni file citta'.
// Formato: MODELLI = { nome: { crea(qualita), larghezza, profondita, altezza } }
// qualita: 'alta' | 'media' | 'leggera'. Metri, Y in alto, base a y=0,
// centrato in x=0/z=0, facciata principale verso +Z.
// Dettaglio pensato per leggersi a 20-80 m: rosa saturi e distinti contro
// bianco, finestre grandi con persiane fucsia e fioriere, cuori grandi in
// facciata e sui tetti, portali con pensilina, lanterne e scalinate,
// balconi profondi, merli e stendardi grossi, pannelli alternati geometrici
// sui grattacieli. Niente micro-dettaglio invisibile.
// Geometrie unite per materiale (mergeGeometries): max 6 mesh per modello.
// Niente luci, niente timer, niente marchi o attivita' reali.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DET = { alta: 2, media: 1, leggera: 0 };
const det = q => (q in DET ? DET[q] : 1);
const seg = (q, a, m, l) => (q === 'alta' ? a : q === 'leggera' ? l : m);

// Texture disegnata su canvas (max 1024). Basi quasi bianche: la mappa
// moltiplica il colore del materiale, quindi disegna solo il motivo e non
// deve scurire la tinta. Fuori dal browser (test Node) restituisce null.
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
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.CylinderGeometry(rt, rb, h, Math.min(s, 24)), k); this.pop();
  }
  // Cilindro aperto: per fasce/anelli/corpi con cappello, niente tappi sprecati.
  cylA(k, rt, rb, h, s = 12, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.CylinderGeometry(rt, rb, h, Math.min(s, 24), 1, true), k); this.pop();
  }
  cono(k, r, h, s = 12, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.ConeGeometry(r, h, Math.min(s, 20)), k); this.pop();
  }
  sfera(k, r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, s = 11) {
    const w = Math.min(s, 12);
    this.push(x, y, z);
    this.add(new THREE.SphereGeometry(r, w, Math.max(4, Math.min(8, Math.round(w * 0.72)))).scale(sx, sy, sz), k);
    this.pop();
  }
  toro(k, R, t, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 18, arco = Math.PI * 2) {
    this.push(x, y, z, ry, rx, rz);
    this.add(new THREE.TorusGeometry(R, t, Math.max(4, Math.min(7, Math.round(s / 3))), s, arco), k);
    this.pop();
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

// Fascia perimetrale sporgente (marcapiano, cornicione, zoccolo): una
// lastra sola, si legge come banda continua da lontano.
function fascia(b, k, w, dep, y, sporg = 0.3, alt = 0.32) {
  b.box(k, w + 2 * sporg, alt, dep + 2 * sporg, 0, y, 0);
}

// Cuore decorativo estruso, centro in (x,y,z), facciata +Z (ry opzionale).
// La forma e' larga circa 2*scala e alta circa 1.3*scala.
function cuore(b, q, x, y, z, scala = 1, k = 'accento', ry = 0) {
  const f = new THREE.Shape();
  f.moveTo(0, -0.62);
  f.bezierCurveTo(-1.08, 0.1, -0.64, 0.98, 0, 0.44);
  f.bezierCurveTo(0.64, 0.98, 1.08, 0.1, 0, -0.62);
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.18, bevelEnabled: false, curveSegments: seg(q, 11, 6, 4) });
  g.scale(scala, scala, 1);
  b.push(x, y, z, ry); b.add(g, k); b.pop();
}
// Cuore grande con contorno contrastante dietro: si stacca da qualsiasi
// fondo (bianco su tetto fucsia, magenta con bordo bianco sul muro rosa).
function cuoreB(b, q, x, y, z, scala, k = 'accento', kBordo = 'cornice', ry = 0) {
  if (det(q) > 0) cuore(b, q, x - Math.sin(ry) * 0.07, y, z - Math.cos(ry) * 0.07, scala * 1.22, kBordo, ry);
  cuore(b, q, x, y, z, scala, k, ry);
}

// Finestra GRANDE e leggibile: pannello persiane fucsia, telaio bianco
// spesso in rilievo, vetro scuro, croce di montanti, davanzale sporgente,
// architrave e fioriera con fiori bianchi grossi.
// (x,y,z) centro sulla superficie, ry orienta la normale uscente (0 = +Z).
// op.semplice: versione leggera per fianchi/retro. op.persiane/fioriera: chiavi o null.
function finestra(b, q, x, y, z, w, h, ry = 0, op = {}) {
  const d = det(q);
  b.push(x, y, z, ry);
  if (op.persiane !== null) b.box(op.persiane || 'accento', w + 1.25, h + 0.2, 0.1, 0, 0, -0.01);
  b.box('cornice', w + 0.34, h + 0.34, 0.18, 0, 0, 0.05); // telaio bianco spesso
  b.box(op.vetro || 'vetro', w, h, 0.1, 0, 0, 0.1); // vetro scuro in rilievo
  if (d === 0) { b.pop(); return; }
  if (!op.semplice || d === 2) b.box('cornice', 0.1, h, 0.06, 0, 0, 0.17); // montante verticale
  if (!op.semplice) b.box('cornice', w, 0.1, 0.06, 0, h * 0.14, 0.17);
  b.box('cornice', w + 0.62, 0.2, 0.5, 0, -h / 2 - 0.24, 0.14); // davanzale sporgente
  if (!op.semplice) {
    b.box('accento', w + 0.7, 0.26, 0.34, 0, h / 2 + 0.3, 0.08); // architrave fucsia
    if (d === 2) b.box('cornice', w * 0.2, h * 0.8, 0.04, -w * 0.22, 0, 0.16, 0, 0, 0.42); // riflesso
    if (d === 2 && op.tende) for (const s of [-1, 1]) // tende bianche agli angoli alti
      b.box('cornice', w * 0.3, h * 0.52, 0.05, s * w * 0.33, h * 0.22, 0.16, 0, 0, s * -0.16);
    if (op.persiane !== null && d === 2) for (const s of [-1, 1]) // stecche delle persiane
      for (const fy of [-0.28, 0.28])
        b.box('cornice', w * 0.42, 0.09, 0.05, s * (w / 2 + 0.32), fy * h, 0.06);
  }
  if (op.fioriera && !op.semplice) {
    b.box(op.fioriera, w + 0.42, 0.36, 0.52, 0, -h / 2 - 0.58, 0.2); // fioriera grossa
    const nf = d === 2 ? 5 : 3;
    for (let i = 0; i < nf; i++) // fiori bianchi grossi, cubi ruotati = ciuffi
      b.box('cornice', 0.27, 0.27, 0.27, -w / 2 + (i * w) / (nf - 1), -h / 2 - 0.32, 0.24, i * 0.8);
  }
  b.pop();
}

// Portale d'ingresso grande: telaio bianco, battenti magenta con riquadri,
// sopraluce in vetro, pilastri, pensilina fucsia su mensole, lanterne ai
// lati e scalinata larga. Base a y=0, (x,z) sul filo facciata.
function porta(b, q, x, z, w, h, ry = 0, matPorta = 'accento') {
  const d = det(q);
  b.push(x, 0, z, ry);
  b.box('cornice', w + 0.72, h + 0.4, 0.22, 0, (h + 0.4) / 2, 0.02); // telaio portale
  b.box(matPorta, w, h, 0.14, 0, h / 2, 0.1); // battenti
  b.box('vetro', w * 0.78, h * 0.2, 0.08, 0, h * 0.86, 0.18); // sopraluce
  if (d > 0) {
    b.box('scuro', 0.09, h * 0.72, 0.06, 0, h * 0.4, 0.19); // fessura tra i battenti
    for (const s of [-1, 1]) {
      b.box('cornice', w * 0.34, h * 0.3, 0.06, s * w * 0.24, h * 0.58, 0.18); // riquadri bianchi
      b.box('cornice', w * 0.34, h * 0.22, 0.06, s * w * 0.24, h * 0.2, 0.18);
      b.box('scuro', 0.09, 0.42, 0.09, s * 0.17, h * 0.44, 0.24); // maniglioni
      b.box('cornice', 0.34, h + 0.5, 0.42, s * (w / 2 + 0.52), (h + 0.5) / 2, 0.08); // pilastri
      b.box('accento', 0.5, 0.3, 0.56, s * (w / 2 + 0.52), h + 0.42, 0.08); // capitelli
    }
  }
  // pensilina fucsia inclinata con fascia bianca sul bordo
  b.box('tetto', w + 1.9, 0.16, 1.45, 0, h + 0.78, 0.62, 0, -0.34);
  b.box('cornice', w + 1.9, 0.3, 0.14, 0, h + 0.56, 1.28);
  if (d > 0) for (const s of [-1, 1]) {
    b.box('scuro', 0.14, 0.14, 1.05, s * (w / 2 + 0.62), h + 0.42, 0.55, 0, -0.5); // mensole
    lanterna(b, q, s * (w / 2 + 1.05), h - 0.15, 0.1, 0, 1.35);
  }
  // scalinata larga a tre gradini
  b.box('cornice', w + 1.7, 0.18, 1.75, 0, 0.09, 0.95);
  if (d > 0) b.box('cornice', w + 1.25, 0.18, 1.25, 0, 0.27, 0.72);
  b.box('accento', w + 1.85, 0.1, 0.24, 0, 0.05, 1.86); // bordo fucsia dell'ultimo gradino
  b.pop();
}

// Balcone profondo e leggibile: soletta spessa con fascia fucsia,
// ringhiera bianca a montanti grossi, fioriera lunga con fiori bianchi,
// mensole. (x,y,z) sul filo facciata, y = quota del pavimento.
function balcone(b, q, x, y, z, w, prof = 1.45, ry = 0) {
  const d = det(q);
  b.push(x, y, z, ry);
  b.box('cornice', w, 0.3, prof, 0, -0.15, prof / 2); // soletta spessa
  b.box('accento', w + 0.08, 0.34, 0.16, 0, -0.15, prof - 0.02); // fascia fucsia
  if (d === 0) {
    b.box('cornice', w, 0.16, 0.16, 0, 1.02, prof - 0.1); // corrimano
    b.box('accento', w - 0.2, 0.72, 0.1, 0, 0.55, prof - 0.1); // parapetto pieno
    b.pop(); return;
  }
  b.box('cornice', w, 0.15, 0.15, 0, 1.05, prof - 0.09); // corrimano grosso
  b.box('cornice', w, 0.11, 0.11, 0, 0.16, prof - 0.09);
  const n = Math.max(4, Math.round(w / (d === 2 ? 0.52 : 0.72)));
  for (let i = 0; i <= n; i++)
    b.box('cornice', 0.1, 1.05, 0.1, -w / 2 + 0.1 + (i * (w - 0.2)) / n, 0.53, prof - 0.09);
  for (const s of [-1, 1]) {
    b.box('cornice', 0.15, 0.15, prof, s * (w / 2 - 0.09), 1.05, prof / 2);
    b.box('cornice', 0.1, 1.05, 0.1, s * (w / 2 - 0.09), 0.53, prof * 0.45);
    if (d === 2) b.box('cornice', 0.26, 0.62, 0.95, s * (w / 2 - 0.42), -0.6, 0.42); // mensole
  }
  b.box('accento', w - 0.55, 0.34, 0.44, 0, 0.82, prof - 0.3); // fioriera lunga
  const nf = Math.max(4, Math.round(w / (d === 2 ? 0.55 : 0.8)));
  for (let i = 0; i < nf; i++)
    b.box('cornice', 0.3, 0.3, 0.3, -w / 2 + 0.55 + (i * (w - 1.1)) / (nf - 1), 1.1, prof - 0.3, i * 0.75);
  b.pop();
}

// Lanterna da parete grande: mensola, cappello fucsia, globo bianco grosso.
function lanterna(b, q, x, y, z, ry = 0, scala = 1) {
  const d = det(q);
  b.push(x, y, z, ry);
  b.box('scuro', 0.11 * scala, 0.11 * scala, 0.72 * scala, 0, 0.52 * scala, 0.3 * scala);
  b.cylA('scuro', 0.035 * scala, 0.035 * scala, 0.34 * scala, 6, 0, 0.36 * scala, 0.62 * scala);
  b.cono('tetto', 0.4 * scala, 0.34 * scala, seg(q, 10, 7, 6), 0, 0.22 * scala, 0.62 * scala);
  b.sfera('cornice', 0.24 * scala, 0, -0.14 * scala, 0.62 * scala, 1, 1.18, 1, seg(q, 10, 7, 6));
  if (d > 0) {
    b.cyl('scuro', 0.26 * scala, 0.2 * scala, 0.11 * scala, seg(q, 10, 7, 6), 0, -0.46 * scala, 0.62 * scala);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      b.box('scuro', 0.045 * scala, 0.6 * scala, 0.045 * scala,
        Math.cos(a) * 0.23 * scala, -0.12 * scala, 0.62 * scala + Math.sin(a) * 0.23 * scala);
    }
  }
  b.pop();
}

// Lampione rosa con globo bianco grande e cappello fucsia. Base a y=0.
function lampione(b, q, x, z, h = 3.6) {
  const d = det(q), s = seg(q, 10, 7, 6);
  b.cyl('accento', 0.2, 0.28, 0.55, s, x, 0.28, z);
  b.cylA('accento', 0.07, 0.095, h - 0.4, s, x, 0.4 + (h - 0.4) / 2, z);
  b.sfera('cornice', 0.3, x, h + 0.08, z, 1, 1.15, 1, s);
  b.cono('tetto', 0.46, 0.4, s, x, h + 0.52, z);
  if (d === 2) b.sfera('accento', 0.1, x, h + 0.8, z, 1, 1, 1, 8);
}
// Insegna generica senza marchi: pannello magenta, cuore bianco, barre.
function insegna(b, q, x, y, z, w, ry = 0) {
  const d = det(q);
  b.push(x, y, z, ry);
  b.box('cornice', w + 0.3, 1.15, 0.18, 0, 0, -0.03);
  b.box('accento', w, 0.92, 0.2, 0, 0, 0.03);
  if (d > 0) cuore(b, q, 0, 0.02, 0.14, 0.34, 'cornice');
  else b.box('cornice', 0.5, 0.5, 0.1, 0, 0, 0.16, Math.PI / 4);
  if (d > 0) for (const s of [-1, 1]) for (let i = 0; i < 2; i++)
    b.box('cornice', w * 0.16, 0.34, 0.08, s * (w * 0.24 + i * w * 0.2), 0, 0.15);
  b.pop();
}
// Siepe rosa in fioriera bianca: blocco compatto, fiori bianchi grossi.
function siepe(b, q, x, z, w, ry = 0) {
  const d = det(q);
  b.push(x, 0, z, ry);
  b.box('cornice', w, 0.58, 0.95, 0, 0.29, 0);
  b.box('accento', w - 0.12, 0.78, 0.82, 0, 0.95, 0);
  if (d > 0) b.box('accento', w - 0.5, 0.34, 0.6, 0, 1.42, 0);
  if (d > 0) {
    const n = Math.max(3, Math.round(w / (d === 2 ? 0.85 : 1.25)));
    for (let i = 0; i < n; i++)
      b.box('cornice', 0.3, 0.3, 0.3, -w / 2 + ((i + 0.5) * w) / n, 1.62, (i % 2 ? 0.14 : -0.14), i * 0.8);
  }
  b.pop();
}
// Alberello rosa: tronco scuro, chioma magenta a tre sfere, fiori bianchi.
function albero(b, q, x, z, scala = 1) {
  const d = det(q), s = seg(q, 10, 7, 6);
  b.cylA('scuro', 0.11 * scala, 0.17 * scala, 1.9 * scala, 7, x, 0.95 * scala, z);
  b.sfera('accento', 1.12 * scala, x, 2.75 * scala, z, 1, 1.05, 1, s);
  if (d > 0) {
    b.sfera('accento', 0.74 * scala, x + 0.74 * scala, 2.25 * scala, z + 0.2 * scala, 1, 1, 1, s);
    if (d === 2) b.sfera('accento', 0.66 * scala, x - 0.7 * scala, 2.4 * scala, z - 0.16 * scala, 1, 1, 1, s);
    if (d === 2) for (const [dx, dy, dz] of [[-0.55, 3.25, 0.55], [0.5, 3.45, 0.45], [0.05, 2.7, 1.0], [-0.95, 2.6, 0.35]])
      b.box('cornice', 0.3 * scala, 0.3 * scala, 0.3 * scala, x + dx * scala, dy * scala, z + dz * scala, dx * 2);
  }
}
// Comignolo bianco grosso con cappello fucsia, base a quota y.
function comignolo(b, q, x, y, z) {
  b.box('cornice', 0.92, 2.0, 0.92, x, y + 1.0, z);
  b.box('accento', 1.06, 0.3, 1.06, x, y + 1.55, z);
  b.box('tetto', 1.24, 0.3, 1.24, x, y + 2.12, z);
  if (det(q) === 2) b.cyl('cornice', 0.24, 0.3, 0.55, 8, x, y + 2.5, z);
}
// Bandiera rosa grande su asta, striscia e cuore bianchi, base a y.
function bandiera(b, q, x, y, z, h = 3.8) {
  b.cylA('scuro', 0.05, 0.07, h, 6, x, y + h / 2, z);
  b.box('accento', 2.05, 1.2, 0.07, x + 1.08, y + h - 0.72, z);
  b.box('cornice', 2.05, 0.4, 0.09, x + 1.08, y + h - 0.72, z);
  if (det(q) > 0) b.box('accento', 0.42, 0.42, 0.11, x + 1.08, y + h - 0.72, z, Math.PI / 4);
  if (det(q) === 2) b.sfera('accento', 0.13, x, y + h + 0.12, z, 1, 1, 1, 8);
}
// Ghirlanda grande: anello magenta, fiori bianchi grossi, fiocco in basso.
function ghirlanda(b, q, x, y, z, r = 0.52) {
  b.toro('accento', r, r * 0.34, x, y, z, 0, 0, 0, seg(q, 16, 10, 8));
  const n = det(q) === 2 ? 8 : 5;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.4;
    b.box('cornice', r * 0.42, r * 0.42, r * 0.3, x + Math.cos(a) * r, y + Math.sin(a) * r, z + r * 0.3, a);
  }
  b.box('accento', r * 0.85, r * 0.45, r * 0.3, x, y - r * 1.3, z + r * 0.25, 0, 0, 0.0);
  b.box('cornice', r * 0.34, r * 0.34, r * 0.34, x, y - r * 1.3, z + r * 0.42, Math.PI / 4);
}
// Festone appeso sotto il cornicione: arco magenta con fiori bianchi.
function festone(b, q, x, y, z, r = 1.15) {
  b.toro('accento', r, 0.17, x, y, z, 0, 0, Math.PI, seg(q, 14, 9, 8), Math.PI);
  if (det(q) === 2) for (let i = 0; i < 5; i++) {
    const a = Math.PI + (i / 4) * Math.PI;
    b.box('cornice', 0.34, 0.34, 0.3, x + Math.cos(a) * r, y + Math.sin(a) * r, z + 0.1, i * 0.7);
  }
  if (det(q) === 2) cuore(b, q, x, y - r - 0.28, z + 0.02, 0.3, 'accento');
}
// Stendardo verticale grande: drappo magenta, cuore bianco grosso, punta.
// (x,y,z) centro dell'asta, facciata +Z; il drappo scende sotto y.
function stendardo(b, q, x, y, z, scala = 1.25, ry = 0) {
  const d = det(q);
  b.push(x, y, z, ry);
  b.cylA('scuro', 0.06 * scala, 0.06 * scala, 2.1 * scala, 6, 0, 0, 0, 0, 0, Math.PI / 2);
  b.box('accento', 1.55 * scala, 2.35 * scala, 0.09, 0, -1.3 * scala, 0.04);
  if (d === 0) { b.box('cornice', 0.78 * scala, 0.78 * scala, 0.12, 0, -1.3 * scala, 0.08, Math.PI / 4); b.pop(); return; }
  b.cono('accento', 0.78 * scala, 0.95 * scala, 4, 0, -2.92 * scala, 0.04, Math.PI / 4, Math.PI);
  b.box('cornice', 1.55 * scala, 0.3 * scala, 0.11, 0, -0.28 * scala, 0.05);
  b.box('cornice', 1.55 * scala, 0.24 * scala, 0.11, 0, -2.32 * scala, 0.05);
  cuore(b, q, 0, -1.28 * scala, 0.1, 0.55 * scala, 'cornice');
  if (d === 2) for (const s of [-1, 1])
    b.sfera('cornice', 0.12 * scala, s * 1.08 * scala, 0, 0, 1, 1, 1, 8);
  b.pop();
}
// Scudo generico magenta con cuore bianco grande, centro in (x,y,z), +Z.
function scudo(b, q, x, y, z, scala = 1.2) {
  const f = new THREE.Shape();
  f.moveTo(-0.66, 0.76); f.lineTo(0.66, 0.76); f.lineTo(0.66, -0.05);
  f.bezierCurveTo(0.66, -0.58, 0.32, -0.88, 0, -1.0);
  f.bezierCurveTo(-0.32, -0.88, -0.66, -0.58, -0.66, -0.05);
  f.closePath();
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.16, bevelEnabled: false, curveSegments: seg(q, 10, 6, 4) });
  g.scale(scala, scala, 1);
  b.push(x, y, z); b.add(g, det(q) === 0 ? 'accento' : 'cornice'); b.pop();
  if (det(q) === 0) { b.box('cornice', 0.6 * scala, 0.6 * scala, 0.12, x, y + 0.08 * scala, z + 0.18, Math.PI / 4); return; }
  const g2 = new THREE.ExtrudeGeometry(f, { depth: 0.14, bevelEnabled: false, curveSegments: seg(q, 10, 6, 4) });
  g2.scale(scala * 0.82, scala * 0.82, 1);
  b.push(x, y + 0.05 * scala, z + 0.12); b.add(g2, 'accento'); b.pop();
  if (det(q) > 0) cuore(b, q, x, y + 0.1 * scala, z + 0.26, 0.46 * scala, 'cornice');
  else b.box('cornice', 0.55 * scala, 0.55 * scala, 0.12, x, y + 0.08 * scala, z + 0.28, Math.PI / 4);
}
// Sentiero largo di lastre bianche con bordi magenta e cuori incisi.
function sentiero(b, q, z0, lunghezza, w = 2.5) {
  const d = det(q), n = d === 2 ? 4 : d === 1 ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const z = z0 + ((i + 0.5) * lunghezza) / n;
    b.box('cornice', w, 0.16, (lunghezza / n) * 0.8, 0, 0.08, z);
    if (d > 0) b.box('accento', 0.5, 0.5, 0.08, 0, 0.19, z, 0, -Math.PI / 2, Math.PI / 4);
  }
  if (d > 0) for (const s of [-1, 1])
    b.box('accento', 0.22, 0.26, lunghezza, s * (w / 2 + 0.28), 0.13, z0 + lunghezza / 2);
}

// ---- Materiali Gugghiland: rosa saturi e distinti, bianco a contrasto ----
// Le texture hanno base quasi bianca e disegnano solo il motivo: il colore
// del materiale resta quello vero, senza scurimenti da moltiplicazione.
const texRosa = texCanvas(512, 512, (g, w, h) => {
  g.fillStyle = '#fff7fa'; g.fillRect(0, 0, w, h);
  const cuoreTex = (cx, cy, s, stile) => {
    g.fillStyle = stile; g.beginPath();
    g.moveTo(cx, cy + s * 0.55);
    g.bezierCurveTo(cx - s * 1.05, cy - s * 0.12, cx - s * 0.62, cy - s * 0.95, cx, cy - s * 0.42);
    g.bezierCurveTo(cx + s * 0.62, cy - s * 0.95, cx + s * 1.05, cy - s * 0.12, cx, cy + s * 0.55);
    g.fill();
  };
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
    const cx = c * (w / 5) + (r % 2 ? w / 10 : w / 20), cy = r * (h / 5) + h / 10;
    cuoreTex(cx, cy, 30, 'rgba(255,255,255,0.55)');
    cuoreTex(cx + w / 10, cy + h / 10, 19, 'rgba(190,40,110,0.20)');
  }
}, 2, 2);
const texPietraRosa = texCanvas(512, 512, (g, w, h) => {
  g.fillStyle = '#b84a7e'; g.fillRect(0, 0, w, h); // malta rosa scura, giunti leggibili
  const rh = 64;
  for (let r = 0; r < h / rh; r++) {
    let x = r % 2 ? -70 : 0;
    while (x < w) {
      const bw = 118 + ((r * 31 + x * 7) % 46);
      const v = 246 + ((r * 17 + x) % 9);
      g.fillStyle = `rgb(${v},${v - 26},${v - 8})`;
      g.fillRect(x + 5, r * rh + 5, bw - 10, rh - 10);
      g.fillStyle = 'rgba(255,255,255,0.65)';
      g.fillRect(x + 5, r * rh + 5, bw - 10, 6);
      g.fillStyle = 'rgba(150,45,95,0.35)';
      g.fillRect(x + 5, r * rh + rh - 13, bw - 10, 7);
      x += bw;
    }
  }
}, 3, 2);
const texVetroRosa = texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#ffeef6'; g.fillRect(0, 0, w, h);
  const cw = w / 4, ch = h / 6;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) {
    const v = ((i * 7 + j * 13) % 5) / 5;
    g.fillStyle = v > 0.7 ? '#ffffff' : '#ffd7e9';
    g.fillRect(i * cw + 3, j * ch + 3, cw - 6, ch - 6);
  }
  g.globalAlpha = 0.5; g.fillStyle = '#ffffff'; // riflesso diagonale
  g.beginPath(); g.moveTo(w * 0.08, h); g.lineTo(w * 0.52, 0); g.lineTo(w * 0.78, 0); g.lineTo(w * 0.34, h); g.fill();
  g.globalAlpha = 1; g.strokeStyle = 'rgba(140,25,85,0.9)'; g.lineWidth = 5;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * cw, 0); g.lineTo(i * cw, h); g.stroke(); }
  for (let j = 0; j <= 6; j++) { g.beginPath(); g.moveTo(0, j * ch); g.lineTo(w, j * ch); g.stroke(); }
}, 3, 6);
// Tegole: file sfalsate chiare con ombra forte, tinta dal materiale tetto.
const texTetto = texCanvas(512, 512, (g, w, h) => {
  g.fillStyle = '#fdf2f7'; g.fillRect(0, 0, w, h);
  const rh = 58, tw = 64;
  for (let r = 0; r < h / rh + 1; r++) {
    const off = r % 2 ? -tw / 2 : 0;
    for (let x = off; x < w; x += tw) {
      const v = 244 + ((r * 23 + x * 3) % 11);
      g.fillStyle = `rgb(${v},${v - 30},${v - 12})`;
      g.beginPath();
      g.moveTo(x + 3, r * rh); g.lineTo(x + tw - 3, r * rh);
      g.lineTo(x + tw - 3, r * rh + rh - 15);
      g.quadraticCurveTo(x + tw / 2, r * rh + rh + 10, x + 3, r * rh + rh - 15);
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(120,20,70,0.55)';
      g.fillRect(x + 3, r * rh + rh - 11, tw - 6, 7);
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.fillRect(x + 8, r * rh + 4, 9, rh - 22);
    }
  }
}, 4, 3);
const MATS = {
  muro1: mat(0xff9ec4, { map: texRosa }), // rosa carico
  muro2: mat(0xff7eb0, { map: texRosa }), // rosa forte
  muro3: mat(0xffa8cc, { map: texRosa }), // rosa pastello
  muro4: mat(0xff85b5, { map: texRosa }), // rosa acceso
  pietra: mat(0xf7a8c8, { map: texPietraRosa, r: 0.95 }), // pietra rosa
  vetroRosa: mat(0xff8fbc, { r: 0.2, m: 0.45, map: texVetroRosa }), // pannelli rosa
  cornice: mat(0xfff6fa, { r: 0.65 }), // bianco rosato
  vetro: mat(0x1e3a5c, { r: 0.14, m: 0.4, e: 0x0d2242, ei: 0.5 }), // vetro scuro blu
  scuro: mat(0x6b2145, { r: 0.85 }), // prugna scuro
  tetto: mat(0xe83e8c, { r: 0.8, map: texTetto }), // fucsia
  accento: mat(0xf43f8e, { r: 0.5, e: 0xa4135c, ei: 0.3 }), // magenta luminoso
  fiore: mat(0xffc7e0, { r: 0.65, e: 0xa03a6e, ei: 0.25 }),
  pelliccia: mat(0xc98d5f, { r: 1 }),
  crema: mat(0xffe9c9, { r: 1 }),
  marrone: mat(0x9a6538, { r: 0.95 }),
};

// Casa rosa parametrica: varianti bovindo, torretta, balconi, portico.
// Finestre grandi con persiane e fioriere, cuore in facciata e cuore
// bianco enorme sul tetto, festoni sotto il cornicione, giardino davanti.
function casaRosa(q, op) {
  const b = new B(), d = det(q);
  const { w, dep, piani, muro, variante } = op;
  const hp = 3.15, H = 0.85 + piani * hp;
  // zoccolo prugna con fascia magenta, corpo, marcapiano bianchi sporgenti
  b.box('scuro', w + 0.55, 0.85, dep + 0.55, 0, 0.43, 0);
  b.box(muro, w, piani * hp, dep, 0, 0.85 + (piani * hp) / 2, 0);
  fascia(b, 'accento', w, dep, 0.95, 0.36, 0.3);
  for (let p = 1; p < piani; p++) fascia(b, 'cornice', w, dep, 0.85 + p * hp, 0.3, 0.34);
  // lesene bianche larghe agli angoli con capitelli magenta
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    if (variante === 'torretta' && sx > 0 && sz > 0) continue;
    b.box('cornice', 0.62, piani * hp - 0.2, 0.62, sx * (w / 2 - 0.08), 0.85 + (piani * hp) / 2, sz * (dep / 2 - 0.08));
    if (d > 0) b.box('accento', 0.8, 0.34, 0.8, sx * (w / 2 - 0.08), H - 0.42, sz * (dep / 2 - 0.08));
  }
  const colonne = op.colonne;
  for (let p = 0; p < piani; p++) {
    const y = 0.85 + p * hp + 1.82;
    for (let c = 0; c < colonne; c++) {
      const x = -w / 2 + ((c + 0.5) * w) / colonne;
      if (p === 0 && Math.abs(x) < w / colonne * 0.75) continue; // portale centrale
      if (variante === 'bovindo' && p > 0 && c === Math.floor(colonne / 2)) continue;
      const conBalcone = variante === 'balconi' && p > 0;
      finestra(b, q, x, y, dep / 2, 1.4, 1.95, 0, {
        persiane: conBalcone ? null : 'accento',
        fioriera: d > 0 && !conBalcone ? 'accento' : null,
        tende: true,
      });
      if (conBalcone) {
        balcone(b, q, x, y - 1.12, dep / 2, 2.75, 1.5, 0);
        // tendina a strisce magenta/bianco sopra la finestra del balcone
        b.box('cornice', 2.5, 0.13, 0.95, x, y + 1.26, dep / 2 + 0.4, 0, -0.4);
        if (d === 2) for (const dx of [-0.82, 0, 0.82])
          b.box('accento', 0.42, 0.15, 0.97, x + dx, y + 1.27, dep / 2 + 0.4, 0, -0.4);
      }
    }
    if (d > 0) for (const s of [-1, 1]) for (let i = 0; i < 2; i++)
      finestra(b, q, s * w / 2, y, -dep / 4 + i * dep / 2, 1.25, 1.8, s * Math.PI / 2,
        { semplice: d === 1 });
    if (d === 2) for (let c = 0; c < colonne; c++)
      finestra(b, q, -w / 2 + ((c + 0.5) * w) / colonne, y, -dep / 2, 1.25, 1.8, Math.PI, { semplice: true });
  }
  if (d === 2) { // cuoricini magenta tra le finestre dei piani superiori
    for (let p = 1; p < piani; p++) for (let c = 0; c < colonne - 1; c++) {
      if (variante === 'bovindo' && c === 0) continue;
      cuore(b, q, -w / 2 + ((c + 1) * w) / colonne, 0.85 + p * hp + 1.82, dep / 2 + 0.04, 0.3, 'accento');
    }
    if (variante !== 'portico') for (const sx of [-1, 1]) { // fioriere lunghe alla base
      const fx = sx * (w / 4 + 0.55), fw = w / 2 - 2.4;
      b.box('accento', fw, 0.55, 0.7, fx, 0.42, dep / 2 + 0.62);
      for (let i = 0; i < 5; i++)
        b.box('cornice', 0.34, 0.34, 0.34, fx - fw / 2 + ((i + 0.5) * fw) / 5, 0.88, dep / 2 + 0.62, i * 0.8);
    }
  }
  const zPorta = variante === 'bovindo' ? dep / 2 + 1.35 : dep / 2;
  porta(b, q, 0, zPorta, 1.75, 2.85);
  if (d > 0) ghirlanda(b, q, 0, 2.05, zPorta + 0.24, 0.5);
  // cuore magenta grande sopra il portale (sul bovindo se c'e')
  if (variante !== 'portico') cuoreB(b, q, 0, 3.62, zPorta + 1.48, 0.6); // cuore sulla pensilina
  // festoni con fiori sotto il cornicione, sul fronte
  if (d > 0 && variante !== 'bovindo') {
    const nf = variante === 'portico' ? 4 : 3;
    for (let i = 0; i < nf; i++)
      festone(b, q, -w / 2 + ((i + 0.5) * w) / nf, H - 0.32, dep / 2 + 0.18, w / nf / 2 - 0.18);
  }
  // giardino: sentiero largo, siepi fiorite, lampioni, alberello, vasi
  const zSent = zPorta + (variante === 'portico' ? 2.9 : 2.1);
  sentiero(b, q, zSent, 3.1);
  for (const s of [-1, 1]) {
    siepe(b, q, s * 2.45, zSent + 1.55, 3.0, Math.PI / 2);
    if (d > 0) lampione(b, q, s * 3.7, zSent + 3.0, 3.5);
    if (d > 0 && variante !== 'portico') { // vasi con topiaria ai lati del portale
      b.box('accento', 0.9, 0.75, 0.9, s * 2.85, 0.38, dep / 2 + 0.85);
      b.sfera('accento', 0.58, s * 2.85, 1.25, dep / 2 + 0.85, 1, 0.92, 1, seg(q, 10, 7, 6));
      if (d === 2) for (const [dx, dz] of [[-0.3, 0.25], [0.32, 0.18], [0, -0.35]])
        b.box('cornice', 0.3, 0.3, 0.3, s * 2.85 + dx, 1.62, dep / 2 + 0.85 + dz, dx * 3);
    }
  }
  if (d > 0) { // alberello rosa in fioriera, a lato del sentiero
    b.box('accento', 1.55, 0.65, 1.55, -(w / 2 - 0.85), 0.33, zSent + 1.3);
    b.push(-(w / 2 - 0.85), 0.5, zSent + 1.3); albero(b, q, 0, 0, 1.05); b.pop();
    if (d === 2) {
      b.box('accento', 1.55, 0.65, 1.55, w / 2 - 0.85, 0.33, zSent + 1.3);
      b.push(w / 2 - 0.85, 0.5, zSent + 1.3); albero(b, q, 0, 0, 0.92); b.pop();
    }
  }
  if (variante === 'bovindo') { // bovindo centrale a due piani con piramide
    b.box('scuro', 3.7, 0.85, 1.85, 0, 0.43, dep / 2 + 0.68);
    b.box(muro, 3.35, 5.95, 1.35, 0, 3.82, dep / 2 + 0.68);
    fascia(b, 'accento', 3.35, 1.35, 4.0, 0.22, 0.34);
    b.push(0, 0, dep / 2 + 0.68); fascia(b, 'cornice', 3.35, 1.35, 6.85, 0.34, 0.4); b.pop();
    finestra(b, q, 0, 5.72, dep / 2 + 1.36, 1.85, 2.1, 0, { fioriera: d > 0 ? 'accento' : null });
    if (d > 0) {
      finestra(b, q, -1.68, 5.72, dep / 2 + 0.68, 0.95, 1.7, -Math.PI / 2, { semplice: d === 1 });
      finestra(b, q, 1.68, 5.72, dep / 2 + 0.68, 0.95, 1.7, Math.PI / 2, { semplice: d === 1 });
      for (const s of [-1, 1]) lanterna(b, q, s * 1.95, 3.6, dep / 2 + 1.2, 0, 1.3);
    }
    b.cono('tetto', 2.75, 2.1, 4, 0, 8.1, dep / 2 + 0.68, Math.PI / 4);
    cuoreB(b, q, 0, 7.85, dep / 2 + 2.02, 0.72, 'cornice', 'accento'); // cuore bianco sulla piramide
    if (d > 0) b.sfera('accento', 0.22, 0, 9.32, dep / 2 + 0.68, 1, 1, 1, 8);
  }
  if (variante === 'torretta') { // torretta d'angolo con cono fucsia
    const s = seg(q, 18, 13, 9), tx = w / 2 - 0.35, tz = dep / 2 - 0.35;
    b.cylA(muro, 2.05, 2.25, H + 1.9, s, tx, (H + 1.9) / 2, tz);
    b.cyl('scuro', 2.45, 2.6, 0.9, s, tx, 0.45, tz);
    b.cylA('accento', 2.22, 2.22, 0.45, s, tx, H + 0.95, tz);
    b.cyl('cornice', 2.42, 2.42, 0.55, s, tx, H + 2.05, tz);
    b.cono('tetto', 2.85, 3.9, s, tx, H + 4.25, tz);
    cuoreB(b, q, tx, H + 3.55, tz + 1.85, 0.95, 'cornice', 'accento'); // cuore bianco sul cono
    for (let p = 0; p < piani; p++)
      finestra(b, q, tx, 0.85 + p * hp + 1.82, tz + 2.02, 1.05, 1.7, 0,
        { fioriera: d > 0 && p > 0 ? 'accento' : null, semplice: p === 0 });
    if (d === 2) for (const a of [-0.95, 0.95])
      finestra(b, q, tx + Math.sin(a) * 2.08, 6.1, tz + Math.cos(a) * 2.08, 0.85, 1.45, a, { semplice: true });
    bandiera(b, q, tx, H + 5.9, tz, 2.3);
  }
  if (variante === 'portico') { // portico con colonne, fregio a cuori, tettoia
    for (const x of [-2.35, 2.35]) {
      b.cyl('cornice', 0.19, 0.22, 3.5, seg(q, 12, 9, 7), x, 1.75, dep / 2 + 2.15);
      b.box('accento', 0.58, 0.34, 0.58, x, 3.32, dep / 2 + 2.15);
      b.box('accento', 0.6, 0.4, 0.6, x, 0.2, dep / 2 + 2.15);
      if (d > 0) lanterna(b, q, x, 3.05, dep / 2 + 2.02, 0, 1.35);
    }
    b.box('cornice', 5.7, 0.42, 0.5, 0, 3.68, dep / 2 + 2.15); // trave
    b.box('accento', 5.7, 0.52, 0.34, 0, 3.18, dep / 2 + 2.15); // fregio magenta
    if (d > 0) for (const x of [-1.75, 0, 1.75]) cuore(b, q, x, 3.18, dep / 2 + 2.34, 0.24, 'cornice');
    b.tetto2('tetto', 6.3, 1.5, 3.3, 0, 3.85, dep / 2 + 1.15, 0);
    cuoreB(b, q, 0, 4.55, dep / 2 + 2.62, 0.66, 'cornice', 'accento'); // cuore bianco sulla tettoia
    b.box('cornice', 5.9, 0.26, 3.0, 0, 0.13, dep / 2 + 1.15);
  }
  // cornicione grosso: fascia magenta + lastra bianca sporgente
  fascia(b, 'accento', w, dep, H - 0.28, 0.34, 0.3);
  fascia(b, 'cornice', w, dep, H + 0.08, 0.52, 0.42);
  if (op.tetto === 'mansarda') {
    b.cono('tetto', Math.hypot(w, dep) / 2 + 0.55, 3.6, 4, 0, H + 2.05, 0, Math.PI / 4);
    cuoreB(b, q, 0, H + 1.95, dep / 2 + 1.05, 1.28, 'cornice', 'accento'); // cuore bianco enorme
    if (d > 0) for (const x of [-w / 3.1, w / 3.1]) { // abbaini grandi
      b.box(muro, 1.55, 1.75, 1.15, x, H + 1.05, dep / 2 - 0.72);
      finestra(b, q, x, H + 1.12, dep / 2 - 0.12, 1.0, 1.35, 0, { fioriera: d === 2 ? 'accento' : null, semplice: d === 1 });
      b.cono('tetto', 1.35, 0.95, 4, x, H + 2.35, dep / 2 - 0.72, Math.PI / 4);
    }
    if (d > 0) comignolo(b, q, -w / 3.4, H + 1.15, -dep / 5);
    bandiera(b, q, 0, H + 3.7, 0, 2.1);
  } else {
    const altT = op.altezzaTetto || 3.0, lungoZ = !!op.colmoLungoZ;
    b.tetto2('tetto', (lungoZ ? w : dep) + 1.5, altT, (lungoZ ? dep : w) + 1.5, 0, H + 0.25, 0, lungoZ ? 0 : Math.PI / 2);
    // colmo bianco grosso e finiali magenta alle estremita'
    if (lungoZ) b.cylA('cornice', 0.2, 0.2, dep + 1.6, 8, 0, H + 0.25 + altT, 0, 0, Math.PI / 2);
    else b.cylA('cornice', 0.2, 0.2, w + 1.6, 8, 0, H + 0.25 + altT, 0, 0, 0, Math.PI / 2);
    if (d > 0) {
      const ex = lungoZ ? 0 : w / 2 + 0.72, ez = lungoZ ? dep / 2 + 0.72 : 0;
      for (const s of [-1, 1]) b.sfera('accento', 0.3, s * ex, H + 0.35 + altT, s * ez, 1, 1, 1, 9);
    }
    // cuore bianco enorme sulla falda frontale (o sul timpano)
    cuoreB(b, q, variante === 'torretta' ? -w / 3.1 : 0, H + altT * 0.5, dep / 2 + 0.95, 1.3, 'cornice', 'accento');
    if (d > 0) for (const x of [-w / 3.2, w / 3.2]) { // abbaini sulla falda
      if (variante === 'torretta' && x > 0) continue;
      b.box(muro, 1.45, 1.6, 1.05, x, H + 0.95, dep / 2 - 0.62);
      finestra(b, q, x, H + 1.0, dep / 2 - 0.06, 0.95, 1.3, 0, { fioriera: d === 2 ? 'accento' : null, semplice: d === 1 });
      b.tetto2('tetto', 1.85, 0.8, 1.45, x, H + 1.78, dep / 2 - 0.62, 0);
    }
    if (d > 0) comignolo(b, q, w / 4.2, H + altT * 0.38, -dep / 6);
    if (d === 2) comignolo(b, q, -w / 3.6, H + altT * 0.3, -dep / 4.5);
  }
  return b.build();
}

export const MODELLI = {
  casa_rosa_bovindo: {
    larghezza: 12.02, profondita: 16.16, altezza: 14.25,
    crea: q => casaRosa(q, { w: 10, dep: 8.5, piani: 3, muro: 'muro1', variante: 'bovindo', colonne: 3, tetto: 'falde', altezzaTetto: 3.1 }),
  },
  casa_rosa_torretta: {
    larghezza: 12.71, profondita: 15.08, altezza: 18.75,
    crea: q => casaRosa(q, { w: 9.5, dep: 8.5, piani: 3, muro: 'muro2', variante: 'torretta', colonne: 3, tetto: 'falde', altezzaTetto: 2.9, colmoLungoZ: true }),
  },
  casa_rosa_balconi: {
    larghezza: 12.58, profondita: 15.61, altezza: 16.35,
    crea: q => casaRosa(q, { w: 11.5, dep: 9, piani: 3, muro: 'muro3', variante: 'balconi', colonne: 3, tetto: 'mansarda' }),
  },
  casa_rosa_portico: {
    larghezza: 13.02, profondita: 15.11, altezza: 11.18,
    crea: q => casaRosa(q, { w: 11, dep: 8, piani: 2, muro: 'muro4', variante: 'portico', colonne: 4, tetto: 'falde', altezzaTetto: 3.3 }),
  },
  // Castello rosa: mastio con cuore enorme, torri con coni fucsia e cuori
  // bianchi, mura con merli grossi, stendardi grandi, porta con saracinesca.
  castello_rosa: {
    larghezza: 28.7, profondita: 23.99, altezza: 26.75,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 16, 12, 7);
      b.box('pietra', 25.4, 1.1, 19.4, 0, 0.55, 0);
      if (d > 0) b.box('accento', 25.7, 0.32, 19.7, 0, 1.12, 0); // fascia magenta alla base delle mura
      b.box('pietra', 9, 6.6, 1.6, -8, 4.4, 8.1);
      b.box('pietra', 9, 6.6, 1.6, 8, 4.4, 8.1);
      b.box('pietra', 7.2, 2.6, 1.6, 0, 6.55, 8.1);
      b.box('pietra', 25, 6.6, 1.6, 0, 4.4, -8.1);
      b.box('pietra', 1.6, 6.6, 14.6, -11.7, 4.4, 0);
      b.box('pietra', 1.6, 6.6, 14.6, 11.7, 4.4, 0);
      // camminamento bianco sporgente e merli GROSSI su tutte le mura
      b.box('cornice', 25.6, 0.5, 2.2, 0, 7.95, 8.1);
      b.box('cornice', 25.6, 0.5, 2.2, 0, 7.95, -8.1);
      if (d > 0) {
        b.box('cornice', 2.2, 0.5, 15.2, -11.7, 7.95, 0);
        b.box('cornice', 2.2, 0.5, 15.2, 11.7, 7.95, 0);
      }
      {
        const passo = d === 2 ? 2.35 : d === 1 ? 3.1 : 5.8;
        for (let x = -11.6; x <= 11.6; x += passo) {
          if (Math.abs(x) > 3.6) b.box('cornice', 1.25, 1.25, 0.55, x, 8.8, 8.75);
          b.box('cornice', 1.25, 1.25, 0.55, x, 8.8, -8.75);
        }
        if (d > 0) for (let z = -6.4; z <= 6.4; z += passo) {
          b.box('cornice', 0.55, 1.25, 1.25, -12.35, 8.8, z);
          b.box('cornice', 0.55, 1.25, 1.25, 12.35, 8.8, z);
        }
      }
      if (d > 0) { // contrafforti con cappelli fucsia e finestre sulle mura
        for (const x of [-10.2, -5.4, 5.4, 10.2]) {
          b.box('pietra', 1.15, 7.0, 1.15, x, 3.6, 9.05);
          b.cono('tetto', 0.95, 1.3, 4, x, 7.75, 9.05, Math.PI / 4);
        }
        for (const x of [-8, 8]) finestra(b, q, x, 5.9, 8.92, 1.05, 1.6, 0, { semplice: d === 1 });
      }
      // stendardi grandi con cuore sulle mura frontali, lanterne alla porta
      for (const x of [-7.6, 7.6]) stendardo(b, q, x, 7.9, 9.25, 1.45);
      if (d > 0) for (const sx of [-1, 1]) lanterna(b, q, sx * 3.3, 5.2, 8.95, 0, 1.6);
      // porta grande: arco bianco grosso, battenti magenta borchiati, saracinesca
      b.box('scuro', 4.6, 5.6, 0.5, 0, 3.35, 7.9);
      b.toro('cornice', 2.35, 0.45, 0, 5.55, 8.95, 0, 0, 0, seg(q, 18, 13, 7), Math.PI);
      if (d > 0) for (const sx of [-1, 1]) b.box('cornice', 0.7, 5.6, 0.6, sx * 2.45, 2.8, 8.85);
      b.box('accento', 2.05, 4.7, 0.24, -1.06, 3.05, 8.3);
      b.box('accento', 2.05, 4.7, 0.24, 1.06, 3.05, 8.3);
      if (d > 0) for (const bx of [-1.6, -0.55, 0.55, 1.6]) for (const by of [1.6, 3.05, 4.5])
        b.box('cornice', 0.3, 0.3, 0.16, bx, by, 8.48, Math.PI / 4); // borchie grosse
      if (d > 0) { // saracinesca a barre grosse calata sulla meta' superiore
        const n = d === 2 ? 8 : 6;
        for (let i = 0; i < n; i++) b.box('scuro', 0.17, 2.7, 0.17, -1.85 + (i * 3.7) / (n - 1), 4.55, 8.68);
        for (const y of [3.35, 4.55, 5.75]) b.box('scuro', 4.1, 0.19, 0.19, 0, y, 8.68);
        if (d === 2) for (let i = 0; i < n; i++)
          b.cono('scuro', 0.15, 0.45, 6, -1.85 + (i * 3.7) / (n - 1), 3.0, 8.68, 0, Math.PI);
      }
      scudo(b, q, 0, 7.35, 9.15, 1.05);
      if (d === 2) { // ponte levatoio a doghe con catene davanti alla porta
        for (let i = 0; i < 5; i++)
          b.box('scuro', 0.92, 0.16, 3.1, -1.9 + i * 0.95, 0.3, 11.35, 0, 0.1);
        for (const sx of [-1, 1]) {
          b.box('cornice', 0.24, 0.24, 3.1, sx * 2.35, 0.42, 11.35, 0, 0.1);
          b.cylA('scuro', 0.05, 0.05, 5.6, 6, sx * 2.3, 3.4, 10.9, 0, 0.85);
        }
      }
      b.box('cornice', 7.0, 0.34, 3.0, 0, 0.17, 9.9);
      if (d > 0) b.box('accento', 7.3, 0.14, 0.4, 0, 0.07, 11.45);
      // mastio con finestre grandi, cuore enorme e tetto fucsia
      b.box('pietra', 9.8, 15.6, 8.8, 0, 8.9, -3.2);
      if (d > 0) {
        b.push(0, 0, -3.2);
        fascia(b, 'accento', 9.8, 8.8, 5.6, 0.3, 0.42);
        fascia(b, 'accento', 9.8, 8.8, 11.4, 0.3, 0.42);
        b.pop();
      }
      b.box('cornice', 11.0, 0.75, 10.0, 0, 17.05, -3.2);
      b.tetto2('tetto', 10.4, 4.8, 11.6, 0, 17.4, -3.2, Math.PI / 2);
      if (d > 0) b.cylA('cornice', 0.24, 0.24, 11.8, 8, 0, 22.2, -3.2, 0, Math.PI / 2);
      cuoreB(b, q, 0, 13.7, 1.3, 1.55); // cuore magenta enorme sul mastio
      if (d > 0) cuoreB(b, q, 0, 19.6, 1.95, 0.95, 'cornice', 'accento'); // cuore bianco sul tetto
      if (d > 0) for (let p = 0; p < 3; p++) for (const x of [-2.7, 2.7])
        finestra(b, q, x, 6.6 + p * 4.3, 1.22, 1.15, 1.9, 0, { semplice: d !== 2 });
      if (d === 2) for (let p = 0; p < 3; p++) for (const sx of [-1, 1])
        finestra(b, q, sx * 4.92, 6.6 + p * 4.3, -3.2, 1.05, 1.8, sx * Math.PI / 2, { semplice: true });
      if (d === 2) for (const sx of [-1, 1]) stendardo(b, q, sx * 4.15, 14.6, 1.35, 1.15);
      if (d === 2) for (const sx of [-1, 1]) { // torrette agli angoli del mastio
        b.cylA('pietra', 0.88, 0.98, 4.6, 10, sx * 4.85, 16.9, 1.15);
        b.cylA('cornice', 1.08, 1.08, 0.4, 10, sx * 4.85, 19.25, 1.15);
        b.cono('tetto', 1.28, 2.0, 10, sx * 4.85, 20.45, 1.15);
        b.sfera('accento', 0.16, sx * 4.85, 21.6, 1.15, 1, 1, 1, 8);
      }
      if (d > 0) comignolo(b, q, 3.1, 19.2, -0.6);
      bandiera(b, q, 0, 21.9, -3.2, 4.6);
      // quattro torri d'angolo con coni fucsia, cuori bianchi e bandiere
      for (const [x, z, h] of [[-10.9, 7.5, 12.8], [10.9, 7.5, 14.3], [-10.9, -7.5, 11.8], [10.9, -7.5, 12.3]]) {
        b.cylA('pietra', 2.55, 2.95, h, s, x, 1.1 + h / 2, z);
        if (d > 0) {
          b.cyl('scuro', 3.15, 3.35, 0.95, s, x, 1.55, z);
          b.cylA('accento', 2.72, 2.72, 0.5, s, x, 1.1 + h - 0.7, z);
        }
        b.cylA('cornice', 3.05, 3.05, 0.7, s, x, 1.1 + h + 0.35, z);
        b.cono('tetto', 3.45, 4.8, s, x, 1.1 + h + 3.1, z);
        if (z > 0) cuoreB(b, q, x, 1.1 + h + 2.35, z + 2.18, 1.0, 'cornice', 'accento');
        if (d > 0) finestra(b, q, x, 1.1 + h - 3.1, z + 2.52, 0.95, 1.6, 0, { semplice: d !== 2 });
        if (d > 0) bandiera(b, q, x, 1.1 + h + 5.15, z, 2.9);
      }
      // edifici del cortile con tetti fucsia e finestre
      b.box('pietra', 6.2, 4.4, 4.4, -7.3, 3.3, -4.2);
      b.tetto2('tetto', 5.3, 2.1, 7.0, -7.3, 5.5, -4.2, Math.PI / 2);
      b.box('pietra', 5.4, 4.0, 4.2, 7.5, 3.1, -4.5);
      b.tetto2('tetto', 5.1, 1.9, 6.2, 7.5, 5.1, -4.5, Math.PI / 2);
      if (d > 0) {
        finestra(b, q, -7.3, 3.8, -1.98, 1.1, 1.5, 0, { fioriera: d === 2 ? 'accento' : null });
        finestra(b, q, 7.5, 3.6, -2.38, 1.1, 1.5, 0, { fioriera: d === 2 ? 'accento' : null });
        cuoreB(b, q, -7.3, 6.35, -1.15, 0.55, 'cornice', 'accento');
        cuoreB(b, q, 7.5, 5.95, -1.55, 0.5, 'cornice', 'accento');
      }
      // pozzo rosa nel cortile con tettino, secchio e cuore
      if (d > 0) {
        const px = -6.6, pz = 4.3, sp = seg(q, 14, 10, 8);
        b.cyl('pietra', 1.3, 1.45, 1.15, sp, px, 1.68, pz);
        {
          b.cyl('scuro', 1.05, 1.05, 0.2, sp, px, 2.28, pz);
          b.cyl('cornice', 1.5, 1.5, 0.26, sp, px, 2.38, pz);
          for (const sx of [-1, 1]) b.cylA('scuro', 0.11, 0.13, 2.7, 7, px + sx * 1.3, 2.5, pz);
          b.cylA('scuro', 0.09, 0.09, 2.8, 7, px, 3.6, pz, 0, 0, Math.PI / 2);
          b.tetto2('tetto', 3.8, 1.35, 3.0, px, 4.0, pz, 0);
          b.box('accento', 0.62, 0.65, 0.62, px, 2.95, pz);
          cuore(b, q, px, 1.7, pz + 1.38, 0.42, 'accento');
        }
      }
      if (d > 0) { // cortile: albero rosa, siepi fiorite, lampioni
        b.cyl('cornice', 1.15, 1.3, 0.6, seg(q, 14, 10, 8), 6.8, 1.4, 4.4);
        b.push(6.8, 1.55, 4.4); albero(b, q, 0, 0, 1.25); b.pop();
        siepe(b, q, -6.6, 6.9, 4.2);
        if (d === 2) siepe(b, q, 6.8, 6.9, 4.2);
        lampione(b, q, -3.6, 6.2, 3.6);
        lampione(b, q, 3.6, 6.2, 3.6);
      }
      return b.build();
    },
  },
  // Torre delle mura rosa: cono fucsia con cuore bianco, corona di merli
  // grossi, balconcino fiorito, tratti di muro con stendardi grandi.
  torre_mura: {
    larghezza: 16.1, profondita: 11.61, altezza: 21.8,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 18, 13, 9);
      b.cylA('pietra', 2.85, 3.35, 12.8, s, 0, 6.4, 0);
      b.cyl('scuro', 3.55, 3.75, 0.95, s, 0, 0.48, 0);
      b.cylA('accento', 3.02, 3.02, 0.5, s, 0, 12.05, 0);
      b.cylA('accento', 3.28, 3.28, 0.42, s, 0, 4.6, 0); // fascia magenta a meta' torre
      b.cyl('cornice', 3.5, 3.5, 0.75, s, 0, 13.15, 0);
      { // merli grossi in anello
        const n = d === 2 ? 12 : d === 1 ? 10 : 8;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          b.box('cornice', 1.15, 1.15, 0.5, Math.sin(a) * 3.28, 14.1, Math.cos(a) * 3.28, a);
        }
      }
      if (d === 2) for (let i = 0; i < 8; i++) { // mensole sotto la corona
        const a = (i / 8) * Math.PI * 2 + 0.2;
        b.box('pietra', 0.5, 0.95, 0.5, Math.sin(a) * 3.12, 12.35, Math.cos(a) * 3.12, a);
      }
      b.cono('tetto', 3.75, 4.9, s, 0, 16.35, 0);
      cuoreB(b, q, 0, 15.55, 2.45, 1.18, 'cornice', 'accento'); // cuore bianco sul cono
      bandiera(b, q, 0, 18.35, 0, 3.2);
      for (const lato of [-1, 1]) { // tratti di muro merlati ai lati
        b.box('pietra', 4.9, 7.0, 1.6, lato * 5.05, 3.5, 0);
        b.box('cornice', 5.1, 0.5, 2.1, lato * 5.05, 7.2, 0);
        const nm = d === 0 ? 2 : 3;
        for (let i = 0; i < nm; i++)
          b.box('cornice', 1.2, 1.2, 0.55, lato * (d === 0 ? 4.3 + i * 1.9 : 3.75 + i * 1.85), 8.05, 0.55);
        stendardo(b, q, lato * 5.05, 6.9, 0.98, 1.3);
        if (d > 0) {
          finestra(b, q, lato * 6.5, 4.9, 0.82, 0.9, 1.45, 0, { semplice: d === 1 });
          b.box('pietra', 1.0, 5.8, 1.0, lato * 3.65, 2.9, 1.05);
          b.cono('tetto', 0.85, 1.1, 4, lato * 3.65, 6.35, 1.05, Math.PI / 4);
        }
      }
      porta(b, q, 0, 3.12, 1.5, 2.7);
      if (d > 0) ghirlanda(b, q, 0, 1.95, 3.38, 0.46);
      cuoreB(b, q, 0, 4.55, 3.02, 0.66); // cuore magenta sopra la porta
      sentiero(b, q, 4.6, 3.2);
      for (const lato of [-1, 1]) {
        siepe(b, q, lato * 2.5, 6.0, 3.0, Math.PI / 2);
        if (d > 0) lampione(b, q, lato * 3.85, 7.4, 3.5);
      }
      // finestre vere con persiane e fioriere, balconcino in alto
      finestra(b, q, 0, 7.6, 2.92, 1.1, 1.8, 0, { fioriera: d > 0 ? 'accento' : null, semplice: d === 0 });
      if (d > 0) {
        finestra(b, q, 0, 10.95, 2.82, 1.15, 1.85, 0, { fioriera: 'accento' });
        balcone(b, q, 0, 9.85, 2.72, 2.3, 1.15, 0);
      }
      if (d === 2) for (const a of [-0.95, 0.95])
        finestra(b, q, Math.sin(a) * 2.95, 9.0, Math.cos(a) * 2.95, 0.9, 1.5, a, { semplice: true });
      if (d === 2) for (let i = 0; i < 8; i++) // rampicante fiorito sulla torre
        b.box(i % 2 ? 'cornice' : 'accento', 0.42, 0.42, 0.3,
          -2.35 + i * 0.24, 1.1 + i * 0.72, 2.62 - i * 0.1, i * 0.8);
      return b.build();
    },
  },
  // Porta delle mura: arco grande tra due torrette con coni fucsia e cuori
  // bianchi, saracinesca a barre grosse, scudo grande, stendardi e lanterne.
  porta_mura: {
    larghezza: 18.8, profondita: 10.56, altezza: 18.5,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 18, 13, 7);
      for (const lato of [-1, 1]) {
        b.cylA('pietra', 2.5, 2.85, 10.8, s, lato * 5.5, 5.4, 0);
        if (d > 0) {
          b.cyl('scuro', 3.05, 3.25, 0.9, s, lato * 5.5, 0.45, 0);
          b.cylA('accento', 2.66, 2.66, 0.48, s, lato * 5.5, 10.1, 0);
          b.cylA('accento', 2.82, 2.82, 0.4, s, lato * 5.5, 4.4, 0);
        }
        b.cylA('cornice', 3.0, 3.0, 0.68, s, lato * 5.5, 11.1, 0);
        b.cono('tetto', 3.3, 4.4, s, lato * 5.5, 13.6, 0);
        cuoreB(b, q, lato * 5.5, 12.85, 2.1, 0.98, 'cornice', 'accento');
        bandiera(b, q, lato * 5.5, 15.35, 0, 2.9);
        if (d > 0) finestra(b, q, lato * 5.5, 8.3, 2.48, 1.0, 1.65, 0, { semplice: d !== 2 });
        if (d > 0) finestra(b, q, lato * 5.5, 5.6, 2.62, 1.05, 1.7, 0, { fioriera: 'accento', semplice: d === 1 });
        b.box('pietra', 2.9, 7.0, 1.6, lato * 7.85, 3.5, 0); // muro laterale
        b.box('cornice', 3.1, 0.5, 2.1, lato * 7.85, 7.2, 0);
        b.box('cornice', 1.2, 1.2, 0.55, lato * 7.85, 8.05, 0.55);
        stendardo(b, q, lato * 7.85, 6.9, 0.98, 1.25);
      }
      b.box('pietra', 8.8, 4.6, 2.8, 0, 8.8, 0); // corpo sopra l'arco
      b.box('pietra', 2.3, 6.6, 2.8, -3.25, 3.3, 0);
      b.box('pietra', 2.3, 6.6, 2.8, 3.25, 3.3, 0);
      b.box('scuro', 4.4, 6.6, 0.4, 0, 3.3, -0.95); // fondo del passaggio
      b.toro('cornice', 2.25, 0.48, 0, 6.55, 1.45, 0, 0, 0, seg(q, 18, 13, 7), Math.PI);
      if (d > 0) for (const lato of [-1, 1]) b.box('cornice', 0.72, 6.6, 0.62, lato * 2.5, 3.3, 1.35);
      b.box('accento', 9.3, 0.45, 3.3, 0, 11.0, 0); // fascia magenta sotto i merli
      b.box('cornice', 9.7, 0.6, 3.6, 0, 11.5, 0);
      for (let x = -4.2; x <= 4.2; x += d === 2 ? 1.7 : d === 1 ? 2.8 : 4.2)
        b.box('cornice', 1.2, 1.2, 0.55, x, 12.4, 1.45); // merli grossi
      { // saracinesca a barre grosse con punte
        const n = d === 2 ? 8 : d === 1 ? 7 : 5;
        for (let i = 0; i < n; i++) b.box('scuro', 0.18, 5.6, 0.18, -1.9 + (i * 3.8) / (n - 1), 3.9, 1.0);
        for (let i = 0; i < (d === 0 ? 2 : 3); i++) b.box('scuro', 4.15, 0.2, 0.2, 0, 1.8 + i * 2.1, 1.0);
        if (d > 0) for (let i = 0; i < n; i++)
          b.cono('scuro', 0.16, 0.48, 6, -1.9 + (i * 3.8) / (n - 1), 0.88, 1.0, 0, Math.PI);
        if (d === 2) {
          for (const lato of [-1, 1]) // catene diagonali
            b.cylA('scuro', 0.06, 0.06, 2.9, 6, lato * 1.65, 7.15, 1.1, 0, 0, lato * 0.5);
          b.cyl('scuro', 0.42, 0.42, 1.7, 10, 3.35, 2.3, 1.7, 0, 0, Math.PI / 2); // argano
          b.box('pietra', 0.6, 2.0, 0.85, 3.35, 1.0, 1.7);
          b.sfera('accento', 0.22, 4.3, 2.3, 1.7, 1, 1, 1, 8);
        }
      }
      finestra(b, q, 0, 9.65, 1.42, 1.3, 1.95, 0, { fioriera: d > 0 ? 'accento' : null });
      if (d > 0) for (const lato of [-1, 1])
        finestra(b, q, lato * 3.05, 9.65, 1.42, 1.05, 1.65, 0, { semplice: d === 1 });
      scudo(b, q, 0, 7.55, 1.62, 1.3); // scudo grande col cuore
      if (d > 0) for (const lato of [-1, 1]) lanterna(b, q, lato * 2.95, 5.9, 1.45, 0, 1.5);
      if (d === 2) for (const lato of [-1, 1]) for (let i = 0; i < 7; i++) // rampicante sui muri laterali
        b.box(i % 2 ? 'cornice' : 'accento', 0.42, 0.42, 0.3,
          lato * (8.85 - i * 0.22), 1.0 + i * 0.78, 0.95, i * 0.8);
      b.box('cornice', 8.2, 0.32, 5.2, 0, 0.16, 0.7); // soglia
      if (d > 0) b.box('accento', 8.5, 0.14, 0.4, 0, 0.07, 3.35);
      sentiero(b, q, 3.6, 3.3, 3.0);
      for (const lato of [-1, 1]) {
        siepe(b, q, lato * 2.95, 5.2, 3.1, Math.PI / 2);
        if (d > 0) lampione(b, q, lato * 4.4, 6.8, 3.6);
      }
      return b.build();
    },
  },
  // Grattacielo rosa a gradoni: pannelli rosa/fucsia alternati geometrici
  // su fondo vetro scuro, fasce di piano bianche sporgenti, pilastri
  // d'angolo magenta, cuore bianco enorme in cima, ingresso con plaza.
  grattacielo_rosa_gradoni: {
    larghezza: 24.95, profondita: 28.98, altezza: 60.3,
    crea(q) {
      const b = new B(), d = det(q);
      const gradoni = [[24, 20, 20, 0], [19, 16.5, 17, 20], [14, 13, 15, 37]];
      gradoni.forEach(([w, dep, h, y0], gi) => {
        const zc = -gi * 0.9;
        b.box('vetroRosa', w, h, dep, 0, y0 + h / 2, zc); // corpo rosa carico
        // pannelli verticali alternati rosa carico / magenta, sporgenti
        const passoP = d === 2 ? 2.45 : d === 1 ? 3.1 : 5.4;
        let ip = 0;
        for (let fx = -w / 2 + passoP / 2; fx < w / 2 - 0.4; fx += passoP, ip++) {
          const k = ip % 2 ? 'accento' : 'vetro';
          b.box(k, passoP - 0.55, h - 1.1, 0.34, fx, y0 + h / 2, zc + dep / 2 + 0.1);
          if (d > 0) b.box(k, passoP - 0.55, h - 1.1, 0.34, fx, y0 + h / 2, zc - dep / 2 - 0.1);
        }
        if (d > 0) {
          ip = 0;
          for (let fz = -dep / 2 + passoP / 2; fz < dep / 2 - 0.4; fz += passoP, ip++)
            for (const sx of [-1, 1])
              b.box(ip % 2 ? 'vetro' : 'accento', 0.34, h - 1.1, passoP - 0.55,
                sx * (w / 2 + 0.1), y0 + h / 2, zc + fz);
        }
        // fasce di piano bianche sporgenti su tutto il perimetro, anche leggera
        const passoF = d === 2 ? 3.35 : d === 1 ? 4.25 : 6.7;
        for (let y = y0 + passoF; y < y0 + h - 0.8; y += passoF)
          b.box('cornice', w + 0.55, 0.42, dep + 0.55, 0, y, zc);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) // pilastri d'angolo magenta grossi
          b.box('accento', 0.85, h, 0.85, sx * (w / 2 - 0.15), y0 + h / 2, zc + sz * (dep / 2 - 0.15));
        // corona del gradone: fascia magenta + lastra bianca
        b.box('accento', w + 0.95, 0.5, dep + 0.95, 0, y0 + h - 0.55, zc);
        b.box('cornice', w + 0.8, 0.65, dep + 0.8, 0, y0 + h + 0.32, zc);
      });
      // terrazze sui gradoni: parapetti bianchi, alberi rosa in fioriera
      const terrazze = [[20.65, 8.85, [-8.8, -4.4, 4.4, 8.8]], [37.65, 6.25, [-6.8, 6.8]]];
      for (const [ty, tz, xs] of terrazze) {
        b.box('cornice', xs[xs.length - 1] * 2 + 3.8, 1.0, 0.36, 0, ty + 0.5, tz + 1.25);
        if (d > 0) b.box('accento', xs[xs.length - 1] * 2 + 3.8, 0.3, 0.42, 0, ty + 1.1, tz + 1.25);
        if (d > 0) for (const x of d === 2 ? xs : [xs[0], xs[xs.length - 1]]) {
          b.box('accento', 1.8, 0.85, 1.8, x, ty + 0.43, tz);
          b.push(x, ty + 0.7, tz); albero(b, q, 0, 0, 1.15); b.pop();
        } else for (const x of xs) b.box('accento', 1.7, 1.5, 1.7, x, ty + 0.75, tz);
      }
      if (d === 2) for (const [w, dep, h, y0] of gradoni) // diamanti bianchi sui pannelli
        for (let y = y0 + 5.2; y < y0 + h - 2; y += 6.7)
          for (let fx = -w / 2 + 2.45; fx < w / 2 - 1; fx += 4.9)
            b.box('cornice', 0.78, 0.78, 0.22, fx, y, dep / 2 + 0.32 - (y0 === 0 ? 0 : y0 === 20 ? 0.9 : 1.8), Math.PI / 4);
      // cuore bianco enorme sul gradone alto e corona con piramide fucsia
      cuoreB(b, q, 0, 45.8, 4.95, 2.85, 'cornice', 'accento');
      b.box('cornice', 8.6, 2.8, 8.6, 0, 53.9, -1.8);
      b.box('accento', 9.1, 0.55, 9.1, 0, 52.7, -1.8);
      b.cono('tetto', 6.1, 4.1, 4, 0, 57.35, -1.8, Math.PI / 4);
      cuoreB(b, q, 0, 56.9, 1.55, 1.15, 'cornice', 'accento');
      if (d > 0) {
        bandiera(b, q, -5.2, 52.6, 3.0, 3.8);
        if (d === 2) for (const x of [-5.8, 5.8]) {
          b.box('accento', 1.7, 0.85, 1.7, x, 53.0, 3.6);
          b.push(x, 53.25, 3.6); albero(b, q, 0, 0, 1.0); b.pop();
        }
      }
      b.sfera('accento', 0.55, 0, 59.75, -1.8, 1, 1, 1, seg(q, 10, 8, 6));
      // ingresso con plaza: portale bianco enorme, pensilina magenta, cuore
      b.box('accento', 18.4, 0.3, 8.6, 0, 0.15, 14.2);
      b.box('cornice', 17.8, 0.4, 8.0, 0, 0.38, 14.2);
      b.box('cornice', 9.6, 6.4, 0.6, 0, 3.2, 10.05); // portale bianco
      b.box('vetro', 8.2, 5.5, 0.4, 0, 2.75, 10.3); // vetrata scura
      if (d > 0) for (const x of [-2.75, 0, 2.75]) b.box('cornice', 0.34, 5.5, 0.3, x, 2.75, 10.48);
      b.box('accento', 11.6, 0.5, 3.6, 0, 6.85, 11.5); // pensilina magenta spessa
      b.box('cornice', 11.6, 0.34, 0.3, 0, 6.55, 13.25);
      if (d > 0) for (const x of [-5.2, 5.2]) b.cyl('accento', 0.24, 0.28, 6.6, 9, x, 3.3, 12.8);
      insegna(b, q, 0, 8.15, 10.35, 9.2);
      cuoreB(b, q, 0, 12.9, 10.4, 2.05); // cuore magenta grande in facciata
      if (d > 0) for (const sx of [-1, 1]) cuoreB(b, q, sx * 7.4, 12.6, 10.35, 0.95);
      for (const sx of [-1, 1]) {
        siepe(b, q, sx * 6.2, 16.9, 6.4);
        if (d > 0) {
          siepe(b, q, sx * 8.9, 13.4, 5.2, Math.PI / 2);
          lampione(b, q, sx * 3.9, 17.6, 4.4);
          lampione(b, q, sx * 8.4, 11.2, 4.4);
        }
      }
      if (d > 0) { // scultura a cuore grande nella plaza, con fontana in alta
        if (d === 2) {
          b.cylA('accento', 2.35, 2.5, 0.65, 16, 0, 0.9, 15.6);
          b.cyl('vetro', 2.1, 2.1, 0.18, 16, 0, 1.24, 15.6);
        }
        b.box('cornice', 2.0, 1.4, 2.0, 0, 1.05, 15.6);
        cuoreB(b, q, 0, 2.75, 15.45, 1.25);
      }
      return b.build();
    },
  },
  // Grattacielo rosa cilindrico: strisce verticali rosa/fucsia alternate,
  // anelli bianchi sporgenti, cuore bianco enorme, guglia fucsia, plaza.
  grattacielo_rosa_cilindro: {
    larghezza: 22.4, profondita: 28.7, altezza: 65.68,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 26, 20, 12);
      b.cyl('cornice', 10.6, 11.2, 1.1, s, 0, 0.55, 0); // podio
      b.cylA('accento', 10.35, 10.35, 0.55, s, 0, 1.35, 0);
      b.cylA('vetroRosa', 8.5, 9.3, 50, s, 0, 26.4, 0); // corpo rosa carico
      // strisce verticali alternate rosa carico / magenta tutto intorno
      const nm = d === 2 ? 18 : d === 1 ? 14 : 9;
      for (let i = 0; i < nm; i++) {
        const a = (i / nm) * Math.PI * 2;
        b.box(i % 2 ? 'accento' : 'vetro', 2.35, 49.2, 0.4,
          Math.sin(a) * 8.95, 26.4, Math.cos(a) * 8.95, a);
      }
      // anelli bianchi sporgenti, uno magenta ogni tre, anche in leggera
      const anelli = d === 2 ? 11 : d === 1 ? 8 : 5;
      for (let i = 1; i <= anelli; i++) {
        const y = 1.4 + (i * 50) / (anelli + 0.5);
        const r = 9.3 - ((y - 1.4) / 50) * 0.8 + 0.34;
        b.cylA(i % 3 === 0 ? 'accento' : 'cornice', r, r, 0.62, s, 0, y, 0);
      }
      cuoreB(b, q, 0, 42.8, 9.15, 2.7, 'cornice', 'accento'); // cuore bianco enorme
      if (d > 0) for (const lato of [-1, 1]) {
        const a = lato * 0.78;
        cuoreB(b, q, Math.sin(a) * 9.05, 42.5, Math.cos(a) * 9.05, 1.05, 'cornice', 'accento', a);
      }
      if (d === 2) for (const y of [16, 27, 36, 49]) // diamanti bianchi sulle strisce
        for (let i = -2; i <= 2; i++) {
          const a = i * 0.45;
          b.box('cornice', 0.78, 0.78, 0.22, Math.sin(a) * 9.22, y, Math.cos(a) * 9.22, a, 0, Math.PI / 4);
        }
      // corona: terrazza con parapetto ad anello, alberi rosa, guglia
      b.cyl('cornice', 9.35, 9.35, 0.7, s, 0, 51.75, 0);
      b.toro('accento', 9.1, 0.24, 0, 53.0, 0, Math.PI / 2, 0, 0, seg(q, 26, 20, 13));
      if (d > 0) {
        const na = d === 2 ? 6 : 3;
        for (let i = 0; i < na; i++) {
          const a = (i / na) * Math.PI * 2 + 0.5;
          const x = Math.sin(a) * 7.7, z = Math.cos(a) * 7.7;
          b.box('accento', 1.65, 0.8, 1.65, x, 52.5, z, a);
          b.push(x, 52.7, z); albero(b, q, 0, 0, 1.0); b.pop();
        }
        bandiera(b, q, 6.7, 52.1, 5.9, 3.9);
      }
      b.cono('tetto', 8.5, 8.0, s, 0, 56.1, 0);
      cuoreB(b, q, 0, 55.2, 4.6, 1.1, 'cornice', 'accento');
      b.cylA('cornice', 0.16, 0.36, 5.0, 8, 0, 62.2, 0);
      cuoreB(b, q, 0, 65.15, 0.1, 0.72); // cuore in cima alla guglia
      // ingresso con plaza
      b.box('accento', 17.4, 0.3, 8.2, 0, 0.15, 13.4);
      b.box('cornice', 16.8, 0.4, 7.6, 0, 0.38, 13.4);
      b.box('cornice', 9.0, 6.1, 0.6, 0, 3.05, 9.15);
      b.box('vetro', 7.6, 5.2, 0.4, 0, 2.6, 9.4);
      if (d > 0) for (const x of [-2.55, 0, 2.55]) b.box('cornice', 0.34, 5.2, 0.3, x, 2.6, 9.58);
      b.box('accento', 10.8, 0.5, 3.4, 0, 6.55, 10.6);
      b.box('cornice', 10.8, 0.34, 0.3, 0, 6.25, 12.25);
      if (d > 0) for (const x of [-4.8, 4.8]) b.cyl('accento', 0.24, 0.28, 6.3, 9, x, 3.15, 11.9);
      insegna(b, q, 0, 7.85, 9.5, 8.6);
      cuoreB(b, q, 0, 12.5, 9.35, 1.95);
      if (d > 0) for (const lato of [-1, 1]) {
        const a = lato * 0.72;
        cuoreB(b, q, Math.sin(a) * 9.2, 12.2, Math.cos(a) * 9.2, 0.9, 'accento', 'cornice', a);
      }
      for (const lato of [-1, 1]) {
        siepe(b, q, lato * 5.9, 16.1, 6.0);
        if (d > 0) {
          siepe(b, q, lato * 8.4, 12.7, 5.0, Math.PI / 2);
          lampione(b, q, lato * 3.8, 16.8, 4.4);
          lampione(b, q, lato * 7.9, 10.5, 4.4);
        }
      }
      if (d > 0) {
        if (d === 2) {
          b.cylA('accento', 2.35, 2.5, 0.65, 16, 0, 0.9, 14.9);
          b.cyl('vetro', 2.1, 2.1, 0.18, 16, 0, 1.24, 14.9);
        }
        b.box('cornice', 2.0, 1.4, 2.0, 0, 1.05, 14.9);
        cuoreB(b, q, 0, 2.75, 14.75, 1.25);
      }
      return b.build();
    },
  },
  // Orsetto di peluche GRANDE e leggibile: muso crema enorme, occhi e naso
  // grossi, fiocco rosa enorme, cuscinetti, cuciture evidenti.
  // (generico, nessun personaggio esistente)
  orsetto_peluche: {
    larghezza: 1.97, profondita: 1.73, altezza: 3.15,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 13, 10, 5), s2 = seg(q, 12, 9, 4);
      b.sfera('pelliccia', 0.74, 0, 1.08, 0, 1, 1.1, 0.88, s); // corpo
      b.sfera('crema', 0.52, 0, 0.98, 0.42, 0.92, 1.12, 0.62, s); // pancia crema grande
      b.sfera('pelliccia', 0.62, 0, 2.42, 0, 1, 0.95, 0.92, s); // testa grande
      for (const lato of [-1, 1]) { // orecchie grandi con interno rosa
        b.sfera('pelliccia', 0.25, lato * 0.48, 2.92, 0, 1, 1, 0.55, s2);
        if (d > 0) b.sfera('fiore', 0.15, lato * 0.48, 2.92, 0.11, 1, 1, 0.4, seg(q, 9, 7, 4));
      }
      b.sfera('crema', 0.33, 0, 2.2, 0.48, 1.18, 0.8, 0.8, seg(q, 13, 10, 4)); // muso crema enorme
      b.sfera('scuro', 0.115, 0, 2.32, 0.74, 1.3, 0.82, 0.72, seg(q, 10, 8, 4)); // naso grosso
      if (d > 0) b.box('scuro', 0.05, 0.2, 0.04, 0, 2.12, 0.76); // bocca
      for (const lato of [-1, 1]) { // occhi grossi con riflesso crema
        b.sfera('scuro', 0.092, lato * 0.24, 2.62, 0.53, 1, 1, 0.62, seg(q, 10, 8, 4));
        if (d > 0) b.sfera('crema', 0.032, lato * 0.21, 2.67, 0.59, 1, 1, 0.5, 6);
        if (d > 0) b.sfera('fiore', 0.14, lato * 0.43, 2.32, 0.5, 1, 0.72, 0.42, seg(q, 9, 7, 4)); // guance
      }
      for (const lato of [-1, 1]) { // braccia e gambe seduto, cuscinetti rosa grossi
        b.sfera('pelliccia', 0.27, lato * 0.78, 1.32, 0.16, 0.75, 1.45, 0.75, s2);
        b.sfera('pelliccia', 0.34, lato * 0.56, 0.26, 0.58, 0.95, 0.72, 1.35, s2);
        if (d > 0) b.sfera('crema', 0.22, lato * 0.56, 0.28, 0.94, 0.95, 0.64, 0.5, seg(q, 11, 8, 5));
        b.sfera('fiore', 0.13, lato * 0.56, 0.26, 1.02, 1, 0.78, 0.45, seg(q, 9, 7, 4)); // cuscinetto
        if (d > 0) {
          b.sfera('fiore', 0.1, lato * 0.84, 0.98, 0.36, 0.8, 1, 0.5, seg(q, 8, 7, 5)); // cuscinetto mano
          const nd = d === 2 ? 3 : 2; // ditini sopra il cuscinetto
          for (let i = 0; i < nd; i++)
            b.sfera('fiore', 0.062, lato * 0.56 + (i - (nd - 1) / 2) * 0.16, 0.52, 0.98, 1, 1, 0.55, seg(q, 7, 6, 5));
        }
      }
      // cuciture evidenti: trattini marrone grossi su pancia e fronte
      const cuc = (x, y, z, rz = 0) => b.box('marrone', 0.05, 0.14, 0.04, x, y, z, 0, 0, rz);
      if (d === 2) {
        for (let i = 0; i < 5; i++) cuc(0, 0.58 + i * 0.24, 0.75 - Math.abs(i - 2) * 0.05);
        for (const lato of [-1, 1]) for (let i = 0; i < 3; i++)
          cuc(lato * (0.82 + i * 0.02), 1.12 + i * 0.24, 0.38, lato * 0.35);
      } else if (d === 1) for (let i = 0; i < 4; i++) cuc(0, 0.68 + i * 0.26, 0.74 - Math.abs(i - 1.5) * 0.04);
      else cuc(0, 1.0, 0.76);
      if (d > 0) cuore(b, q, 0, 1.42, 0.62, 0.3, 'accento'); // cuore sul petto
      else b.box('accento', 0.42, 0.42, 0.12, 0, 1.42, 0.72, Math.PI / 4);
      // fiocco rosa ENORME sul collo: ali, nodo chiaro, code lunghe, pois
      b.sfera('accento', 0.26, -0.3, 1.9, 0.58, 1.5, 0.74, 0.46, seg(q, 11, 9, 4));
      b.sfera('accento', 0.26, 0.3, 1.9, 0.58, 1.5, 0.74, 0.46, seg(q, 11, 9, 4));
      b.sfera('fiore', 0.15, 0, 1.9, 0.66, 1, 1, 0.72, seg(q, 10, 8, 4));
      if (d > 0) { // code del fiocco
        b.box('accento', 0.2, 0.52, 0.07, -0.15, 1.52, 0.62, 0, 0, 0.28);
        b.box('accento', 0.2, 0.52, 0.07, 0.15, 1.52, 0.62, 0, 0, -0.28);
      } else b.box('accento', 0.46, 0.52, 0.07, 0, 1.52, 0.62);
      if (d === 2) for (const lato of [-1, 1]) for (const dx of [0.16, 0.42])
        b.sfera('fiore', 0.062, lato * dx, 1.97, 0.7, 1, 1, 0.5, 6); // pois sulle ali
      return b.build();
    },
  },
  // Renna GRANDE e leggibile: palchi enormi, muso crema, naso rosa grosso,
  // gualdrappa magenta evidente con cuore, finimenti, zoccoli grossi.
  renna: {
    larghezza: 1.74, profondita: 3.3, altezza: 4.06,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 14, 10, 5);
      b.sfera('marrone', 0.66, 0, 1.5, -0.12, 0.84, 0.94, 1.68, s); // corpo
      if (d > 0) b.sfera('crema', 0.54, 0, 1.26, 0.12, 0.74, 0.8, 1.38, seg(q, 12, 9, 4)); // ventre
      // gualdrappa magenta evidente: cupola, lembi laterali, bordo, cuori
      if (d === 0) b.box('accento', 1.05, 0.34, 1.35, 0, 1.98, -0.22);
      else b.sfera('accento', 0.66, 0, 1.76, -0.22, 0.9, 0.64, 1.08, seg(q, 12, 9, 4));
      for (const lato of [-1, 1]) {
        b.box('accento', 0.09, 0.62, 1.15, lato * 0.57, 1.46, -0.22);
        if (d > 0) b.box('cornice', 0.11, 0.15, 1.2, lato * 0.57, 1.12, -0.22); // bordo bianco
        if (d > 0) cuore(b, q, lato * 0.6, 1.5, -0.22, 0.26, 'fiore', lato * Math.PI / 2);
        else b.box('fiore', 0.1, 0.4, 0.4, lato * 0.62, 1.5, -0.22, 0, 0, Math.PI / 4);
        if (d === 2) for (let i = 0; i < 4; i++) // frangia bianca
          b.box('cornice', 0.07, 0.24, 0.13, lato * 0.57, 0.94, -0.68 + i * 0.31);
      }
      if (d > 0) { // finimenti: cinghia sul petto, pettorale magenta col cuore
        b.toro('scuro', 0.6, 0.055, 0, 1.46, 0.55, 0, 0, 0, seg(q, 16, 12, 8));
        b.box('accento', 0.48, 0.58, 0.11, 0, 1.42, 1.0, 0, 0.25);
        cuore(b, q, 0, 1.45, 1.08, 0.19, 'fiore');
      }
      b.cylA('marrone', 0.27, 0.35, 0.92, seg(q, 12, 9, 5), 0, 2.0, 0.86, 0, 0.62); // collo
      b.sfera('marrone', 0.39, 0, 2.52, 1.2, 0.84, 0.94, 1.14, s); // testa
      b.sfera('crema', 0.25, 0, 2.38, 1.56, 0.88, 0.78, 1.02, seg(q, 12, 9, 4)); // muso crema
      b.sfera('accento', 0.12, 0, 2.47, 1.82, 1, 0.92, 0.82, seg(q, 10, 8, 4)); // naso rosa grosso
      for (const lato of [-1, 1]) {
        b.sfera('scuro', 0.07, lato * 0.21, 2.66, 1.45, 1, 1, 0.62, seg(q, 9, 7, 4)); // occhi grossi
        if (d > 0) {
          b.sfera('crema', 0.026, lato * 0.19, 2.7, 1.5, 1, 1, 0.5, 6);
          b.sfera('fiore', 0.095, lato * 0.29, 2.46, 1.47, 1, 0.75, 0.5, seg(q, 8, 6, 5)); // guance
          if (d === 2) b.box('scuro', 0.14, 0.035, 0.04, lato * 0.25, 2.76, 1.47, 0, 0, lato * -0.5); // ciglia
        }
        // orecchie con interno rosa
        b.sfera('marrone', 0.17, lato * 0.39, 2.74, 1.04, 1.3, 0.55, 0.72, seg(q, 10, 8, 4));
        if (d > 0) b.sfera('fiore', 0.105, lato * 0.42, 2.74, 1.12, 1.18, 0.45, 0.5, seg(q, 8, 6, 5));
        // palchi ENORMI: asta spessa e rami lunghi in crema
        if (d === 0) {
          b.box('crema', 0.1, 1.25, 0.1, lato * 0.3, 3.35, 0.98, 0, -0.3, lato * -0.42);
          b.box('crema', 0.08, 0.62, 0.08, lato * 0.48, 3.5, 1.14, 0, 0.8, lato * -0.55);
        } else {
          b.cyl('crema', 0.04, 0.065, 1.25, seg(q, 8, 7, 5), lato * 0.3, 3.35, 0.98, 0, -0.3, lato * -0.42);
          b.cyl('crema', 0.03, 0.048, 0.66, 6, lato * 0.44, 3.42, 1.18, 0, 0.8, lato * -0.55);
          b.cyl('crema', 0.027, 0.044, 0.6, 6, lato * 0.62, 3.72, 0.9, 0, -0.55, lato * -0.9);
        }
        if (d === 2) {
          b.cyl('crema', 0.022, 0.036, 0.46, 6, lato * 0.22, 3.12, 1.28, 0, 1.1, lato * -0.2);
          b.cyl('crema', 0.018, 0.03, 0.4, 6, lato * 0.56, 3.86, 0.78, 0, -0.95, lato * -0.45);
          b.cono('fiore', 0.05, 0.18, 6, lato * 0.54, 3.98, 0.82, 0, -0.3, lato * -0.42); // punta rosa
        }
      }
      for (const [x, z] of [[-0.31, 0.62], [0.31, 0.62], [-0.31, -0.92], [0.31, -0.92]]) {
        b.cylA('marrone', 0.125, 0.105, 1.22, seg(q, 10, 8, 4), x, 0.64, z);
        b.box('scuro', 0.23, 0.18, 0.32, x, 0.09, z + 0.04); // zoccolo grosso
        if (d === 2) b.box('fiore', 0.24, 0.1, 0.33, x, 0.23, z + 0.04); // calzino rosa
      }
      b.sfera('crema', 0.23, 0, 1.84, -1.24, 0.92, 0.98, 0.72, seg(q, 10, 8, 4)); // coda
      if (d > 0) for (const lato of [-1, 1]) // fiocchetto sulla coda
        b.sfera('accento', 0.1, lato * 0.12, 2.02, -1.28, 1.45, 0.72, 0.52, seg(q, 8, 6, 5));
      b.toro('accento', 0.39, 0.075, 0, 2.14, 0.92, 1.05, 0, 0, seg(q, 16, 12, 5)); // collare grosso
      if (d === 2) for (let i = 0; i < 7; i++) { // borchie bianche del collare
        const a = -0.9 + i * 0.3;
        b.box('cornice', 0.09, 0.09, 0.09, Math.sin(a) * 0.4, 2.14 - Math.cos(a) * 0.36, 0.92 + Math.cos(a) * 0.17, a);
      }
      // campanello grande bianco con fessura
      if (d > 0) b.toro('scuro', 0.075, 0.022, 0, 1.92, 1.2, 0, 0, 0, seg(q, 12, 10, 6));
      b.sfera('cornice', 0.135, 0, 1.74, 1.2, 1, 1.12, 1, seg(q, 11, 8, 4));
      if (d > 0) b.box('scuro', 0.16, 0.04, 0.05, 0, 1.66, 1.31);
      if (d === 2) for (const lato of [-1, 1]) // redini dal collare al muso
        b.cylA('scuro', 0.02, 0.02, 1.1, 5, lato * 0.31, 2.3, 1.3, 0, 1.15, lato * 0.18);
      return b.build();
    },
  },
};
