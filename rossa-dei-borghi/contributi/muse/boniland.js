// Boniland — citta' dell'intelligenza artificiale, moderna, a 800 m
// Modelli per La Rossa dei Borghi (contributi/muse). File autonomo: nessun
// file condiviso, helper duplicati di proposito in ogni file citta'.
// Formato: MODELLI = { nome: { crea(qualita), larghezza, profondita, altezza } }
// qualita: 'alta' | 'media' | 'leggera'. Metri, Y in alto, base a y=0,
// centrato in x=0/z=0, facciata principale verso +Z.
// Geometrie unite per materiale (mergeGeometries): max 6 mesh per modello.
// Niente luci, niente timer, niente marchi o attivita' reali.
//
// Lettura a distanza (20-80 m): vetro saturo e scuro contro pinne e fasce
// di piano bianche spesse e sporgenti, bande luminose ciano grandi, corone
// con anelli/pinne/beacon grossi, ingressi con pensilina, lanterne e
// insegna leggibili, plaza con alberi, siepi e lampioni di grande taglia.
// Niente micro-dettaglio: i triangoli vanno a sagoma, facciata, cima, base.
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
  sfera(k, r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, s = 12) {
    this.push(x, y, z); this.add(new THREE.SphereGeometry(r, s, Math.max(4, Math.round(s * 0.72))).scale(sx, sy, sz), k); this.pop();
  }
  build() {
    const interno = new THREE.Group();
    for (const [chiave, geos] of this.parts) {
      const mesh = new THREE.Mesh(mergeGeometries(geos, false), MATS[chiave]);
      mesh.castShadow = true; mesh.receiveShadow = true;
      interno.add(mesh);
    }
    // Centratura esatta: centro del bounding box su x=0/z=0 e base a y=0,
    // anche con pensiline, gradini e plaza sporgenti sul fronte.
    const bb = new THREE.Box3().setFromObject(interno);
    const centro = bb.getCenter(new THREE.Vector3());
    interno.position.set(-centro.x, -bb.min.y, -centro.z);
    const gruppo = new THREE.Group();
    gruppo.add(interno);
    return gruppo;
  }
}

// Anello orizzontale economico (toro con pochi segmenti radiali).
function anello(b, k, R, t, x, y, z, tub = 24, rad = 5) {
  b.push(x, y, z, 0, Math.PI / 2);
  b.add(new THREE.TorusGeometry(R, t, rad, tub), k);
  b.pop();
}
// Cuore decorativo generico estruso, centro in (x,y,z), facciata +Z.
function cuore(b, q, x, y, z, scala = 1, k = 'accento') {
  const f = new THREE.Shape();
  f.moveTo(0, -0.55);
  f.bezierCurveTo(-1.05, 0.12, -0.62, 0.95, 0, 0.42);
  f.bezierCurveTo(0.62, 0.95, 1.05, 0.12, 0, -0.55);
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.16, bevelEnabled: false, curveSegments: seg(q, 12, 8, 5) });
  g.scale(scala, scala, 1);
  b.push(x, y, z); b.add(g, k); b.pop();
}

// ---- Materiali Boniland: vetro saturo scuro, bianco strutturale, ciano ----
// Texture vetro 512 a contrasto forte: celle grandi alternate scure/chiare,
// finestre accese quasi bianche, griglia spessa, marcapiano scuro marcato.
// Ripetizione bassa (2x3): le celle restano grandi e leggibili da lontano.
// Il colore del materiale e' saturo: anche senza texture il vetro si legge.
const texVetro = (chiaro, scuro, accesa) => texCanvas(512, 512, (g, w, h) => {
  g.fillStyle = scuro; g.fillRect(0, 0, w, h);
  const cw = w / 5, ch = h / 7;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) {
    const v = ((i * 37 + j * 61 + i * j * 13) % 12) / 11;
    g.fillStyle = v > 0.78 ? accesa : v > 0.42 ? chiaro : scuro;
    g.fillRect(i * cw + 5, j * ch + 5, cw - 10, ch - 22);
    g.fillStyle = 'rgba(8,20,32,0.95)'; // marcapiano spesso
    g.fillRect(i * cw + 5, (j + 1) * ch - 16, cw - 10, 11);
    if (v > 0.42) { // riflesso nella cella chiara
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.beginPath();
      g.moveTo(i * cw + 12, (j + 1) * ch - 22); g.lineTo(i * cw + cw * 0.55, j * ch + 6);
      g.lineTo(i * cw + cw * 0.8, j * ch + 6); g.lineTo(i * cw + cw * 0.38, (j + 1) * ch - 22);
      g.closePath(); g.fill();
    }
  }
  g.strokeStyle = 'rgba(240,248,255,0.95)'; g.lineWidth = 9; // montanti chiari spessi
  for (let i = 0; i <= 5; i++) { g.beginPath(); g.moveTo(i * cw, 0); g.lineTo(i * cw, h); g.stroke(); }
  g.lineWidth = 6;
  for (let j = 0; j <= 7; j++) { g.beginPath(); g.moveTo(0, j * ch); g.lineTo(w, j * ch); g.stroke(); }
}, 2, 3);
const tVetro = texVetro('#8fc8e8', '#1c4a6e', '#eafcff');
const tVetro2 = texVetro('#7fe0cc', '#0d5c50', '#eafff6');
const tVetro3 = texVetro('#a8a4f0', '#2c2a72', '#f2efff');
const MATS = {
  vetro: mat(0x35a3de, { r: 0.14, m: 0.55, env: 1.1, map: tVetro, emap: tVetro, e: 0x1d4a66, ei: 0.65 }),
  vetro2: mat(0x0fbfa8, { r: 0.14, m: 0.55, env: 1.1, map: tVetro2, emap: tVetro2, e: 0x0a4d42, ei: 0.65 }),
  vetro3: mat(0x8b84f5, { r: 0.15, m: 0.5, env: 1.05, map: tVetro3, emap: tVetro3, e: 0x2a2870, ei: 0.65 }),
  metallo: mat(0xc9d8e4, { r: 0.32, m: 0.7, env: 0.95 }),
  cornice: mat(0xf4f7f9, { r: 0.5 }),
  bianco: mat(0xffffff, { r: 0.35 }),
  scuro: mat(0x16222e, { r: 0.6, m: 0.3 }),
  accento: mat(0x00cfff, { r: 0.22, e: 0x0099cc, ei: 1.35 }),
  verde: mat(0x17a34a, { r: 0.95, flat: true }),
  legno: mat(0xc07a35, { r: 0.72 }),
  fiore: mat(0xff2e88, { r: 0.55, e: 0x8f1450, ei: 0.55 }),
  giallo: mat(0xffbe0b, { r: 0.55, e: 0x8a6400, ei: 0.4 }),
  solare: mat(0x1d4e8a, { r: 0.16, m: 0.7, env: 1.1, e: 0x0d2c5e, ei: 0.7 }),
};

// Insegna generica senza marchi: pannello luminoso grande e barre bianche
// che suggeriscono una scritta, leggibile da lontano.
function insegna(b, q, x, y, z, w, ry = 0) {
  const d = det(q);
  b.push(x, y, z, ry);
  b.box('accento', w, 1.15, 0.22, 0, 0, 0);
  b.box('cornice', w + 0.3, 0.2, 0.3, 0, 0.68, 0);
  b.box('cornice', w + 0.3, 0.2, 0.3, 0, -0.68, 0);
  const n = d === 2 ? Math.max(4, Math.round(w / 1.25)) : 3;
  for (let i = 0; i < n; i++)
    b.box('cornice', 0.78, 0.52, 0.1, -w / 2 + ((i + 0.5) * w) / n, 0, 0.14);
  b.pop();
}

// Ingresso torre grande e leggibile: portale bianco a doppia altezza con
// cornice luminosa spessa, vetrata con montanti grossi, pensilina sporgente
// su colonne con globi luminosi sotto, insegna sopra, lanterne ai lati,
// fioriere verdi e gradinata larga. Facciata +Z a z=zf.
function ingressoTorre(b, q, zf, w = 6) {
  const d = det(q);
  b.box('cornice', w + 1.8, 6.6, 0.55, 0, 3.3, zf - 0.05); // portale bianco
  b.box('vetro', w, 5.7, 0.3, 0, 2.85, zf + 0.28); // vetrata
  b.box('accento', w + 0.5, 0.38, 0.34, 0, 5.95, zf + 0.3); // cornice luminosa
  b.box('accento', 0.38, 5.9, 0.34, -w / 2 - 0.28, 2.95, zf + 0.3);
  b.box('accento', 0.38, 5.9, 0.34, w / 2 + 0.28, 2.95, zf + 0.3);
  const nMont = d === 2 ? 4 : d === 1 ? 2 : 1;
  for (let i = 0; i < nMont; i++) {
    const x = nMont === 1 ? 0 : -w / 2 + ((i + 1) * w) / (nMont + 1);
    b.box('cornice', 0.26, 5.7, 0.2, x, 2.85, zf + 0.45);
  }
  b.box('cornice', w, 0.26, 0.2, 0, 4.1, zf + 0.45); // traverso
  if (d > 0) { // bussola girevole vetrata davanti al portale
    const s = seg(q, 16, 10, 8);
    b.cyl('vetro', 1.25, 1.25, 3.4, s, 0, 1.7, zf + 1.15);
    b.cyl('cornice', 1.38, 1.38, 0.28, s, 0, 3.52, zf + 1.15);
    b.box('accento', 0.24, 3.4, 0.24, 0, 1.7, zf + 2.42);
    if (d === 2) {
      b.box('cornice', 2.2, 3.2, 0.1, 0, 1.6, zf + 1.15);
      b.box('cornice', 0.1, 3.2, 2.2, 0, 1.6, zf + 1.15);
    }
  }
  // pensilina sporgente con bordo luminoso e globi sotto
  b.box('cornice', w + 3.6, 0.38, 4.4, 0, 6.15, zf + 2.0);
  b.box('accento', w + 3.6, 0.42, 0.3, 0, 6.05, zf + 4.22);
  if (d > 0) {
    const nRib = d === 2 ? 6 : 4;
    for (let i = 0; i < nRib; i++)
      b.box('metallo', 0.2, 0.34, 4.4, -w / 2 - 1.5 + (i * (w + 3)) / (nRib - 1), 6.5, zf + 2.0);
    for (const sx of [-1, 1]) {
      if (d === 2) {
        b.cyl('cornice', 0.19, 0.23, 5.95, 12, sx * (w / 2 + 1.45), 2.97, zf + 3.85);
        b.cyl('metallo', 0.36, 0.44, 0.3, 12, sx * (w / 2 + 1.45), 0.15, zf + 3.85);
      } else {
        b.box('cornice', 0.44, 5.95, 0.44, sx * (w / 2 + 1.45), 2.97, zf + 3.85);
        b.box('metallo', 0.8, 0.3, 0.8, sx * (w / 2 + 1.45), 0.15, zf + 3.85);
      }
    }
    const nGlobi = d === 2 ? 4 : 3;
    for (let i = 0; i < nGlobi; i++)
      b.sfera('accento', 0.3, -w / 2 - 0.6 + (i * (w + 1.2)) / (nGlobi - 1), 5.72, zf + 3.7, 1, 1, 1, seg(q, 10, 7, 6));
    insegna(b, q, 0, 7.55, zf + 0.35, Math.min(w + 1.4, 8.6));
  } else {
    for (const sx of [-1, 1]) b.box('cornice', 0.42, 5.95, 0.42, sx * (w / 2 + 1.45), 2.97, zf + 3.85);
    b.box('accento', w + 1.2, 0.9, 0.26, 0, 7.3, zf + 0.3); // insegna semplificata
  }
  // lanterne a pilastro e fioriere ai lati del percorso
  if (d > 0) for (const sx of [-1, 1]) {
    b.box('cornice', 0.55, 3.7, 0.55, sx * (w / 2 + 2.6), 1.85, zf + 3.5);
    b.sfera('accento', 0.46, sx * (w / 2 + 2.6), 4.15, zf + 3.5, 1, 1.1, 1, seg(q, 11, 7, 6));
    b.cono('metallo', 0.62, 0.5, seg(q, 11, 7, 6), sx * (w / 2 + 2.6), 4.85, zf + 3.5);
    b.box('verde', 2.4, 1.05, 1.35, sx * (w / 2 + 2.5), 0.52, zf + 0.9);
    if (d === 2) for (let i = 0; i < 3; i++)
      b.sfera('accento', 0.2, sx * (w / 2 + 2.5) - 0.75 + i * 0.75, 1.18, zf + 0.9, 1, 0.8, 1, 7);
  }
  // gradinata larga con filo luminoso
  b.box('cornice', w + 4.6, 0.34, 5.2, 0, 0.17, zf + 2.4);
  if (d > 0) {
    b.box('cornice', w + 5.8, 0.18, 6.2, 0, 0.09, zf + 2.8);
    b.box('accento', w + 4.6, 0.12, 0.22, 0, 0.36, zf + 4.95);
  }
}

// Albero da plaza grande: tronco grosso, chioma a sfere grandi sfaccettate.
function alberoPlaza(b, q, x, z, scala = 1.45) {
  const d = det(q);
  if (d === 1) b.box('metallo', 0.34 * scala, 2.1 * scala, 0.34 * scala, x, 1.05 * scala, z);
  else b.cyl('metallo', 0.16 * scala, 0.24 * scala, 2.1 * scala, 7, x, 1.05 * scala, z);
  b.sfera('verde', 1.25 * scala, x, 3.15 * scala, z, 1, 1.05, 1, seg(q, 9, 7, 5));
  if (d > 0) {
    b.sfera('verde', 0.82 * scala, x + 0.85 * scala, 2.55 * scala, z + 0.25 * scala, 1, 1, 1, seg(q, 8, 6, 5));
    if (d === 2) b.sfera('verde', 0.72 * scala, x - 0.8 * scala, 2.7 * scala, z - 0.2 * scala, 1, 1, 1, 8);
  }
}
// Lampione da plaza: palo grosso, globo luminoso grande, cappello.
function lampionePlaza(b, q, x, z, h = 4.8) {
  const d = det(q);
  if (d === 0) {
    b.box('metallo', 0.24, h, 0.24, x, h / 2, z);
    b.box('accento', 0.85, 0.95, 0.85, x, h + 0.35, z);
    return;
  }
  if (d === 1) {
    b.box('metallo', 0.55, 0.6, 0.55, x, 0.3, z);
    b.box('metallo', 0.22, h - 0.5, 0.22, x, 0.5 + (h - 0.5) / 2, z);
  } else {
    b.cyl('metallo', 0.24, 0.32, 0.6, 9, x, 0.3, z);
    b.cyl('metallo', 0.1, 0.14, h - 0.5, 8, x, 0.5 + (h - 0.5) / 2, z);
  }
  b.sfera('accento', 0.44, x, h + 0.3, z, 1, 1.12, 1, seg(q, 10, 7, 6));
  b.cono('metallo', 0.66, 0.55, seg(q, 10, 7, 6), x, h + 0.95, z);
  if (d === 2) b.sfera('accento', 0.14, x, h + 1.32, z, 1, 1, 1, 8);
}
// Panchina da plaza chunky con schienale e striscia luminosa.
function panchinaPlaza(b, q, x, z, ry = 0) {
  const d = det(q);
  b.push(x, 0, z, ry);
  b.box('cornice', 3.1, 0.24, 0.85, 0, 0.58, 0);
  b.box('cornice', 3.1, 0.75, 0.2, 0, 1.1, -0.42, 0, -0.16);
  b.box('accento', 3.1, 0.14, 0.14, 0, 0.4, 0.45);
  for (const sx of [-1.3, 1.3]) b.box('metallo', 0.2, 0.55, 0.75, sx, 0.27, 0);
  if (d === 2) b.box('verde', 3.1, 0.34, 0.4, 0, 1.62, -0.52);
  b.pop();
}
// Siepe grande in fioriera bianca con sfere e fiori luminosi.
function siepePlaza(b, q, x, z, w) {
  const d = det(q);
  b.box('cornice', w, 0.65, 1.15, x, 0.32, z);
  b.box('verde', w - 0.25, 0.85, 0.95, x, 1.0, z);
  if (d > 0) {
    const n = d === 2 ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const px = x - w / 2 + ((i + 0.5) * w) / n;
      b.sfera('verde', 0.62, px, 1.55, z, 1.2, 0.82, 1, seg(q, 7, 5, 5));
      if (d === 2 && i % 2 === 0) b.sfera('accento', 0.19, px + 0.35, 1.92, z + 0.3, 1, 0.8, 1, 6);
    }
  }
}
// Plaza d'ingresso: pavimentazione con bordi e guide luminose larghe,
// siepi, alberi grandi, lampioni e panchine ai lati del percorso.
function plaza(b, q, z0, larg, prof = 7) {
  const d = det(q), zc = z0 + prof / 2;
  b.box('cornice', larg, 0.2, prof, 0, 0.1, zc);
  b.box('metallo', larg, 0.26, 0.4, 0, 0.13, z0 + prof - 0.2);
  b.box('accento', 0.5, 0.1, prof - 0.8, -2.1, 0.24, zc);
  b.box('accento', 0.5, 0.1, prof - 0.8, 2.1, 0.24, zc);
  if (d === 0) {
    for (const sx of [-1, 1]) {
      b.box('verde', larg / 2 - 3.4, 1.25, 1.3, sx * (larg / 4 + 1.4), 0.72, z0 + prof - 1.15);
      b.box('metallo', 0.34, 2.2, 0.34, sx * (larg / 2 - 2.0), 1.1, z0 + 1.8);
      b.sfera('verde', 1.65, sx * (larg / 2 - 2.0), 3.6, z0 + 1.8, 1, 1.05, 1, 5);
      lampionePlaza(b, q, sx * 3.4, z0 + prof - 0.9, 4.4);
    }
    return;
  }
  for (const sx of [-1, 1]) {
    siepePlaza(b, q, sx * (larg / 4 + 1.5), z0 + prof - 1.15, larg / 2 - 3.6);
    alberoPlaza(b, q, sx * (larg / 2 - 2.1), z0 + 2.1, 1.5);
    lampionePlaza(b, q, sx * 3.4, z0 + prof - 0.85, 4.8);
    panchinaPlaza(b, q, sx * (larg / 2 - 2.6), z0 + prof - 3.1, sx * -Math.PI / 2);
    if (d === 2) {
      alberoPlaza(b, q, sx * (larg / 2 - 2.1), z0 + prof - 3.4, 1.15);
      for (let i = 0; i < 3; i++) { // dissuasori grossi con banda luminosa
        b.cyl('metallo', 0.17, 0.2, 0.95, 9, sx * (3.4 + i * 2.9), 0.67, z0 + prof - 0.45);
        b.cyl('accento', 0.185, 0.185, 0.18, 9, sx * (3.4 + i * 2.9), 0.95, z0 + prof - 0.45);
      }
    }
  }
}

// Campo di pannelli solari grandi con cornice bianca, a quota base y.
function pannelliSolari(b, q, x, y, z, colonne, righe, kPannello, ry = 0) {
  const d = det(q);
  b.push(x, y, z, ry);
  if (d === 0) {
    b.box('cornice', colonne * 2.1, 0.16, righe * 1.8, 0, 0.72, 0, 0, -0.42);
    b.box(kPannello, colonne * 2.0, 0.14, righe * 1.65, 0, 0.82, 0, 0, -0.42);
    b.box('metallo', colonne * 2.1, 0.7, 0.24, 0, 0.35, -righe * 0.6);
    b.pop();
    return;
  }
  for (let r = 0; r < righe; r++) for (let c = 0; c < colonne; c++) {
    const px = (c - (colonne - 1) / 2) * 2.15, pz = (r - (righe - 1) / 2) * 2.0;
    b.box('cornice', 2.05, 0.12, 1.7, px, 0.78, pz, 0, -0.42);
    b.box(kPannello, 1.9, 0.13, 1.55, px, 0.86, pz, 0, -0.42);
    if (d === 2) b.box('metallo', 0.14, 0.75, 0.14, px, 0.37, pz - 0.4);
    if (d === 2) b.box('accento', 1.9, 0.08, 0.12, px, 1.12, pz - 0.62, 0, -0.42);
  }
  b.pop();
}
// Scalinata larga con guance laterali e filo luminoso sui gradini.
function scalinata(b, q, zFronte, larg, topY) {
  for (let i = 0; i < 3; i++) {
    const h = (topY * (3 - i)) / 4;
    b.box('cornice', larg, h, 0.85, 0, h / 2, zFronte + 0.42 + i * 0.85);
    if (det(q) > 0) b.box('accento', larg, 0.12, 0.18, 0, h - 0.05, zFronte + 0.8 + i * 0.85);
  }
  if (det(q) > 0) for (const sx of [-1, 1])
    b.box('metallo', 0.35, topY + 0.55, 2.9, sx * (larg / 2 + 0.18), (topY + 0.55) / 2, zFronte + 1.35, 0, 0.32);
}
// Ringhiera perimetrale con corrimano grosso a quota base y.
function ringhiera(b, q, cx, y, cz, w, dep, k = 'metallo') {
  const d = det(q);
  if (d === 0) return;
  b.box(k, w, 0.14, 0.14, cx, y + 1.1, cz + dep / 2);
  b.box(k, w, 0.14, 0.14, cx, y + 1.1, cz - dep / 2);
  b.box(k, 0.14, 0.14, dep, cx - w / 2, y + 1.1, cz);
  b.box(k, 0.14, 0.14, dep, cx + w / 2, y + 1.1, cz);
  b.box('accento', w, 0.09, 0.09, cx, y + 0.62, cz + dep / 2);
  const passo = d === 2 ? 3.4 : 8.0;
  const nx = Math.max(2, Math.round(w / passo)), nz = Math.max(2, Math.round(dep / passo));
  for (let i = 0; i <= nx; i++) {
    const x = cx - w / 2 + (i * w) / nx;
    b.box(k, 0.1, 1.1, 0.1, x, y + 0.55, cz + dep / 2);
    b.box(k, 0.1, 1.1, 0.1, x, y + 0.55, cz - dep / 2);
  }
  for (let i = 1; i < nz; i++) {
    const z = cz - dep / 2 + (i * dep) / nz;
    b.box(k, 0.1, 1.1, 0.1, cx - w / 2, y + 0.55, z);
    b.box(k, 0.1, 1.1, 0.1, cx + w / 2, y + 0.55, z);
  }
}
// Beacon di cima: asta grossa e sfera luminosa grande.
function beacon(b, q, x, y, z, h = 5) {
  if (det(q) === 0) b.box('metallo', 0.3, h, 0.3, x, y + h / 2, z);
  else b.cyl('metallo', 0.13, 0.24, h, 8, x, y + h / 2, z);
  b.sfera('accento', 0.55, x, y + h + 0.45, z, 1, 1, 1, seg(q, 11, 8, 6));
  if (det(q) === 2) {
    b.box('metallo', 2.2, 0.14, 0.14, x, y + h - 1.2, z);
    b.box('accento', 0.3, 0.3, 0.3, x - 1.1, y + h - 1.2, z);
    b.box('accento', 0.3, 0.3, 0.3, x + 1.1, y + h - 1.2, z);
  }
}

export const MODELLI = {
  // 1) Rastremato: tre tronchi di piramide in vetro blu saturo, pinne
  // d'angolo e di facciata bianche spesse, fasce di piano bianche sporgenti,
  // giunti luminosi, corona con grande anello, elisuperficie con cerchio,
  // campo solare, piloni con globi e beacon. Plaza con alberi e siepi.
  grattacielo_rastremato: {
    larghezza: 24.54, profondita: 31.45, altezza: 91.33,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('cornice', 24, 1.2, 24, 0, 0.6, 0); // podio
      b.box('accento', 24.5, 0.4, 24.5, 0, 1.3, 0); // bordo luminoso podio
      const tratti = [[11.5, 10.2, 28, 1.2], [10.2, 8.9, 28, 29.2], [8.9, 7.4, 24, 57.2]];
      const semilato = y => 11.5 - (y - 1.2) * (4.1 / 80);
      for (const [rb, rt, h, y0] of tratti)
        b.cyl('vetro', rt * Math.SQRT2, rb * Math.SQRT2, h, 4, 0, y0 + h / 2, 0, Math.PI / 4);
      // fasce di piano bianche sporgenti (anche in leggera, piu' spesse)
      const passo = d === 2 ? 5.6 : d === 1 ? 8 : 13.3;
      for (let y = 1.2 + passo; y < 80.5; y += passo) {
        const w = semilato(y) * 2 + 0.75;
        b.box('cornice', w, d === 0 ? 0.85 : 0.55, w, 0, y, 0);
      }
      for (const y of [29.2, 57.2]) { // giunti luminosi tra i tronchi
        const w = semilato(y) * 2 + 0.95;
        b.box('accento', w, 0.55, w, 0, y, 0);
      }
      // pinne d'angolo bianche spesse, inclinate come le facce
      const incl = Math.atan(4.1 / 80);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        b.push(sx * 9.45, 41.2, sz * 9.45, Math.atan2(sx, sz));
        b.box('cornice', d === 0 ? 0.95 : 0.8, 81, 1.9, 0, 0, 0.45, 0, -incl);
        if (d > 0) b.box('accento', 0.34, 78, 0.34, 0, 0, 1.45, 0, -incl); // filo luminoso
        b.pop();
      }
      // pinne verticali di facciata, tratto per tratto
      const nMont = d === 2 ? 5 : d === 1 ? 3 : 1;
      if (d === 0) for (let f = 0; f < 4; f++) {
        b.push(0, 0, 0, (f * Math.PI) / 2);
        if (f !== 0) b.box('cornice', 0.85, 79, 0.95, 0, 41.2, 9.75, 0, -incl);
        b.pop();
      }
      for (const [rb, rt, h, y0] of tratti) {
        if (d === 0) break;
        const ym = y0 + h / 2, semi = semilato(ym);
        for (let f = 0; f < 4; f++) {
          b.push(0, 0, 0, (f * Math.PI) / 2);
          for (let i = 0; i < nMont; i++) {
            const fx = nMont === 1 ? 0 : -0.7 + (i * 1.4) / (nMont - 1);
            if (f === 0 && y0 < 2 && Math.abs(fx) < 0.3) continue;
            b.box('cornice', 0.62, h - 0.4, 0.85, fx * semi, ym, semi + 0.18, 0, -incl);
          }
          b.pop();
        }
      }
      // corona: anello grande, parapetto, elisuperficie con cerchio, solare
      b.box('accento', 16.4, 0.55, 16.4, 0, 81.45, 0);
      b.box('cornice', 15.8, 1.7, 15.8, 0, 82.55, 0);
      b.box('metallo', 14.8, 0.35, 14.8, 0, 83.55, 0);
      if (d > 0) anello(b, 'accento', 9.6, 0.42, 0, 84.6, 0, seg(q, 36, 26, 14), 6);
      const sEli = seg(q, 24, 16, 9);
      b.cyl('metallo', 4.9, 4.9, 0.24, sEli, -2.7, 83.85, -1.9);
      if (d > 0) {
        anello(b, 'accento', 4.25, 0.17, -2.7, 84.02, -1.9, seg(q, 32, 24, 14), 5);
        b.cyl('cornice', 0.85, 0.85, 0.14, seg(q, 16, 12, 8), -2.7, 84.0, -1.9); // cerchio centrale
      }
      pannelliSolari(b, q, 4.7, 83.72, 3.6, 2, 2, 'solare', -0.5);
      b.box('cornice', 3.8, 2.4, 3.0, 5.3, 84.9, -4.7); // volume tecnico
      b.box('accento', 3.95, 0.4, 3.15, 5.3, 85.75, -4.7);
      if (d > 0) for (let i = 0; i < 3; i++)
        b.box('vetro', 0.75, 1.5, 0.18, 4.25 + i * 1.05, 84.75, -3.12);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { // piloni d'angolo corona
        b.box('cornice', 0.7, 3.4, 0.7, sx * 7.1, 85.3, sz * 7.1);
        if (d > 0) b.sfera('accento', 0.52, sx * 7.1, 87.35, sz * 7.1, 1, 1, 1, seg(q, 10, 7, 6));
        else b.box('accento', 0.8, 0.8, 0.8, sx * 7.1, 87.35, sz * 7.1);
      }
      if (d === 2) {
        for (let k = 0; k < 8; k++) { // luci perimetrali elisuperficie
          const a = (k / 8) * Math.PI * 2;
          b.sfera('accento', 0.22, -2.7 + Math.sin(a) * 4.55, 84.05, -1.9 + Math.cos(a) * 4.55, 1, 0.8, 1, 7);
        }
        for (const [rb, rt, h, y0] of tratti) { // bande scure alternate tra le pinne
          const ym = y0 + h / 2, semi = semilato(ym);
          for (let f = 0; f < 4; f++) {
            b.push(0, 0, 0, (f * Math.PI) / 2);
            for (const fx of [-0.35, 0.35]) {
              if (f === 0 && y0 < 2) continue;
              b.box('solare', 2.6, h - 1.4, 0.22, fx * semi, ym, semi + 0.1, 0, -incl);
            }
            b.pop();
          }
        }
        b.push(0, 1.2, 0);
        alberoPlaza(b, q, -10.2, 10.2, 1.25);
        alberoPlaza(b, q, 10.2, 10.2, 1.25);
        b.pop();
      }
      ringhiera(b, q, 0, 83.72, 0, 14.4, 14.4);
      beacon(b, q, 0, 83.72, 0, 6.2);
      b.push(0, 1.2, 0);
      ingressoTorre(b, q, 11.3, 7.5);
      b.pop();
      scalinata(b, q, 15.6, 9, 1.42);
      plaza(b, q, 12.2, 22.5, 7);
      return b.build();
    },
  },
  // 2) A gradoni: quattro volumi vetro blu/verde acqua arretrati, solette
  // bianche spesse, terrazze giardino con siepi alte, alberi grandi e
  // pergola, pinne di facciata e bande vetrate alternate, copertura con
  // solare, disco luminoso e turbina eolica grande.
  grattacielo_gradoni: {
    larghezza: 27.24, profondita: 30.1, altezza: 75.01,
    crea(q) {
      const b = new B(), d = det(q);
      const gradoni = [[26, 22, 18, 0], [21, 18, 16, 18], [16, 14.5, 16, 34], [11, 11, 14, 50]];
      gradoni.forEach(([w, dep, h, y0], i) => {
        const cz = -i * 1.1, zf = cz + dep / 2;
        b.box(i % 2 ? 'vetro2' : 'vetro', w, h, dep, 0, y0 + h / 2, cz);
        b.box('cornice', w + 1.1, 0.85, dep + 1.1, 0, y0 + h + 0.42, cz); // soletta
        b.box('accento', w + 1.2, 0.34, dep + 1.2, 0, y0 + h - 0.28, cz); // filo luminoso
        const passo = d === 2 ? 4.5 : d === 1 ? 8 : 12;
        for (let y = y0 + passo; y < y0 + h - 0.6; y += passo)
          b.box('cornice', w + 0.55, d === 0 ? 0.7 : 0.5, dep + 0.55, 0, y, cz);
        // bande verticali alternate in vetro opposto sul fronte
        if (d > 0) {
          const nBande = d === 2 ? 4 : 3;
          for (let k = 0; k < nBande; k++) {
            const x = -w / 2 + ((k + 0.5) * w) / nBande;
            if (i === 0 && Math.abs(x) < 5.4) continue;
            b.box(i % 2 ? 'vetro' : 'vetro2', 2.3, h - 1.2, 0.3, x, y0 + h / 2, zf + 0.14);
          }
        }
        // pinne bianche di facciata e fianchi
        const nMont = d === 2 ? Math.round(w / 3.2) : d === 1 ? Math.round(w / 5.2) : 2;
        for (let k = 0; k < nMont; k++) {
          const x = nMont === 2 ? (k ? 1 : -1) * (w / 2 - 0.35) : -w / 2 + 0.7 + (k * (w - 1.4)) / (nMont - 1);
          if (i === 0 && Math.abs(x) < 5.2) continue;
          b.box('cornice', 0.62, h - 0.3, 0.8, x, y0 + h / 2, zf + 0.22);
        }
        if (d > 0) for (const sx of [-1, 1]) {
          const nF = d === 2 ? 4 : 2;
          for (let k = 0; k < nF; k++)
            b.box('cornice', 0.8, h - 0.3, 0.62, sx * (w / 2 + 0.22), y0 + h / 2, cz - dep / 2 + 1.2 + (k * (dep - 2.4)) / (nF - 1));
        }
        if (i < 3) { // terrazza giardino: siepi alte, alberi, ringhiera
          const yt = y0 + h + 0.85;
          b.box('verde', w - 1.2, 1.15, 2.1, 0, yt + 0.57, zf - 0.65);
          if (d > 0) {
            b.box('verde', 1.9, 1.15, dep - 2, -w / 2 + 1.15, yt + 0.57, cz);
            b.box('verde', 1.9, 1.15, dep - 2, w / 2 - 1.15, yt + 0.57, cz);
          }
          if (d === 0) {
            b.box('metallo', 0.4, 2.0, 0.4, -(w / 2 - 2.1), yt + 1.0, zf - 0.8);
            b.sfera('verde', 1.55, -(w / 2 - 2.1), yt + 3.1, zf - 0.8, 1, 1.05, 1, 5);
            b.box('verde', 2.6, 2.2, 2.6, w / 2 - 2.1, yt + 1.6, zf - 0.8);
          } else {
            const nC = d === 2 ? Math.round(w / 4.2) : Math.round(w / 6);
            for (let k = 0; k < nC; k++) {
              const x = -w / 2 + 1.6 + (k * (w - 3.2)) / Math.max(1, nC - 1);
              b.sfera('verde', 0.85, x, yt + 1.45, zf - 0.65, 1.2, 0.82, 1, seg(q, 8, 6, 6));
              if (d === 2 && k % 2 === 0)
                b.sfera('accento', 0.24, x + 0.55, yt + 1.95, zf - 0.3, 1, 0.8, 1, 7);
            }
            ringhiera(b, q, 0, yt, cz, w + 0.7, dep + 0.7);
            b.push(0, yt, 0);
            alberoPlaza(b, q, -w / 2 + 2.3, zf - 1.0, 1.15);
            if (d === 2) alberoPlaza(b, q, w / 2 - 2.3, zf - 1.0, 1.0);
            b.pop();
          }
        }
      });
      if (d === 2) gradoni.forEach(([w, dep, h, y0], i) => {
        for (const sx of [-1, 1])
          b.box('accento', 0.3, h - 1.0, 0.3, sx * (w / 2 + 0.18), y0 + h / 2, -i * 1.1 + dep / 2 + 0.18);
      });
      // pergola grande sulla prima terrazza
      if (d > 0) {
        const yt = 18.85;
        for (const sx of [-1, 1]) for (const z of [10.6, 8.4])
          b.box('cornice', 0.34, 3.1, 0.34, sx * 6.6, yt + 1.55, z);
        const nTravi = d === 2 ? 8 : 5;
        for (let k = 0; k < nTravi; k++)
          b.box('cornice', 0.26, 0.26, 3.2, -6.6 + (k * 13.2) / (nTravi - 1), yt + 3.2, 9.5);
        b.box('verde', 13.6, 0.55, 1.5, 0, yt + 3.5, 10.2);
        b.box('accento', 13.6, 0.2, 0.2, 0, yt + 2.95, 11.05);
        b.push(0, yt, 0);
        panchinaPlaza(b, q, -3.6, 9.3); panchinaPlaza(b, q, 3.6, 9.3);
        b.pop();
      }
      // copertura: solare, volume tecnico con disco luminoso, turbina grande
      b.box('accento', 11.8, 0.5, 11.8, 0, 64.15, -3.3);
      pannelliSolari(b, q, -2.5, 64.85, -5.8, 3, 1, 'vetro');
      b.box('cornice', 4.8, 2.9, 3.8, 2.7, 66.3, -4.5);
      b.box('accento', 4.95, 0.42, 3.95, 2.7, 67.25, -4.5);
      if (d > 0) {
        b.cyl('accento', 1.3, 1.3, 0.3, seg(q, 20, 14, 8), 2.7, 66.2, -2.5, 0, Math.PI / 2);
        b.cyl('cornice', 0.5, 0.5, 0.34, seg(q, 14, 10, 8), 2.7, 66.2, -2.48, 0, Math.PI / 2);
      }
      ringhiera(b, q, 0, 64.85, -3.3, 11, 11);
      if (d === 0) b.box('cornice', 0.55, 6.4, 0.55, -3.8, 68.0, -1.1); // turbina grande
      else b.cyl('cornice', 0.24, 0.4, 6.4, 9, -3.8, 68.0, -1.1);
      if (d === 0) b.box('cornice', 0.95, 0.95, 1.4, -3.8, 71.2, -1.1);
      else b.sfera('cornice', 0.55, -3.8, 71.2, -1.1, 1, 1, 1.5, seg(q, 11, 8, 6));
      for (let k = 0; k < 3; k++) {
        const a = (k * 2 * Math.PI) / 3 + 0.5;
        b.box('cornice', 0.72, 3.9, 0.16, -3.8 + Math.sin(a) * 2.05, 71.2 + Math.cos(a) * 2.05, -0.3, 0, 0, -a);
        if (d > 0) b.box('accento', 0.76, 0.85, 0.18, -3.8 + Math.sin(a) * 3.7, 71.2 + Math.cos(a) * 3.7, -0.3, 0, 0, -a);
      }
      if (d === 0) b.box('accento', 0.7, 0.7, 0.7, -3.8, 71.2, -0.22);
      else b.sfera('accento', 0.42, -3.8, 71.2, -0.22, 1, 1, 1, seg(q, 10, 8, 6));
      ingressoTorre(b, q, 11, 8.5);
      plaza(b, q, 11.5, 24.5, 7);
      return b.build();
    },
  },
  // 3) Elicoidale: piani quadrati in vetro viola ruotati progressivamente,
  // solette bianche spesse sporgenti (luminose ogni quattro), lame d'angolo
  // bianche che disegnano l'elica, pinne di facciata, corona con anello
  // luminoso grande, pinna vela e beacon. Podio circolare e plaza.
  grattacielo_elicoidale: {
    larghezza: 26.01, profondita: 30.3, altezza: 83.98,
    crea(q) {
      const b = new B(), d = det(q);
      const n = seg(q, 18, 13, 6), H = 72, w = 17, hs = H / n;
      b.cyl('cornice', 12.4, 13.1, 0.75, seg(q, 26, 18, 9), 0, 0.37, 0);
      b.cyl('cornice', 11.4, 12.1, 0.85, seg(q, 26, 18, 9), 0, 1.12, 0);
      if (d > 0) anello(b, 'accento', 11.85, 0.2, 0, 1.52, 0, seg(q, 34, 24, 12), 5);
      for (let i = 0; i < n; i++) {
        const y0 = 1.55 + i * hs, ang = (i / (n - 1)) * 0.85;
        b.box('vetro3', w, hs + 0.08, w, 0, y0 + hs / 2, 0, ang);
        const luminosa = i % 4 === 3;
        b.box(luminosa ? 'accento' : 'cornice', w + 1.0, luminosa ? 0.75 : (d === 0 ? 0.7 : 0.55), w + 1.0, 0, y0 + hs, 0, ang);
        // lame d'angolo bianche (in leggera solo le due frontali)
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          if (d === 0 && sz < 0) continue;
          const lx = sx * (w / 2 + 0.22), lz = sz * (w / 2 + 0.22);
          const x = lx * Math.cos(ang) + lz * Math.sin(ang);
          const z = -lx * Math.sin(ang) + lz * Math.cos(ang);
          b.box('cornice', 0.95, hs + 0.5, 0.95, x, y0 + hs / 2, z, ang + Math.PI / 4);
          if (d === 2 && luminosa) b.sfera('accento', 0.34, x, y0 + hs, z, 1, 1, 1, 8);
        }
        if (d > 0) { // pinne di facciata ruotate col segmento
          const nMont = d === 2 ? 5 : 3;
          for (const faccia of [0, Math.PI]) {
            b.push(0, 0, 0, ang + faccia);
            for (let k = 0; k < nMont; k++) {
              const x = -w / 2 + 1.8 + (k * (w - 3.6)) / (nMont - 1);
              if (i === 0 && faccia === 0 && Math.abs(x) < 3.8) continue;
              b.box('cornice', 0.55, hs - 0.4, 0.75, x, y0 + hs / 2, w / 2 + 0.18);
            }
            b.pop();
          }
        }
      }
      // corona ruotata come l'ultimo segmento, con anello e pinna vela
      b.push(0, 0, 0, 0.85);
      b.box('accento', 13.2, 0.6, 13.2, 0, 73.9, 0);
      b.box('cornice', 12.4, 2.7, 12.4, 0, 75.5, 0);
      b.box('metallo', 11.6, 0.35, 11.6, 0, 77.0, 0);
      if (d > 0) anello(b, 'accento', 8.6, 0.4, 0, 78.1, 0, seg(q, 34, 24, 12), 6);
      pannelliSolari(b, q, -2.3, 77.18, -2.5, 3, 2, 'vetro3', 0.4);
      b.box('cornice', 3.4, 2.1, 2.8, 3.8, 78.2, 3.4);
      b.box('accento', 3.55, 0.38, 2.95, 3.8, 79.0, 3.4);
      b.box('cornice', 0.55, 6.4, 3.6, -4.6, 80.2, 4.2, 0, 0, 0.18); // pinna vela
      b.box('accento', 0.6, 6.4, 0.5, -5.15, 80.2, 5.85, 0, 0, 0.18);
      ringhiera(b, q, 0, 77.18, 0, 11.2, 11.2);
      beacon(b, q, 4.6, 77.18, -4.6, 5.4);
      b.pop();
      b.push(0, 1.55, 0);
      ingressoTorre(b, q, 8.55, 6.5);
      b.pop();
      scalinata(b, q, 12.7, 8, 1.77);
      plaza(b, q, 10.4, 21.5, 6.8);
      return b.build();
    },
  },
  // 4) Ad aletta a V: due ali vetrate blu angolate con pinne di estremita'
  // bianche alte sopra la copertura, controventi a X sul fronte, ponti
  // vetrati grandi verso la spina verde acqua con lama luminosa larga,
  // coperture con solare e fari di punta, plaza con vasche e fontane.
  grattacielo_aletta: {
    larghezza: 34.14, profondita: 27.25, altezza: 78.91,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('cornice', 30, 1.2, 20, 0, 0.6, 0);
      b.box('accento', 30.5, 0.4, 20.5, 0, 1.32, 0);
      for (const s of [-1, 1]) {
        b.push(s * 7.6, 0, 0.8, s * -0.42);
        b.box('vetro', 15, 66, 7.5, 0, 34.2, 0);
        for (let y = 9.7; y < 66; y += d === 2 ? 5.5 : d === 1 ? 11 : 22)
          b.box('cornice', 15.7, d === 0 ? 0.85 : 0.6, 8.2, 0, y, 0);
        const nMont = d === 2 ? 7 : d === 1 ? 4 : 2;
        for (let k = 0; k < nMont; k++) {
          const x = nMont === 2 ? (k ? 1 : -1) * 6.7 : -6.6 + (k * 13.2) / (nMont - 1);
          b.box('cornice', 0.62, 65, 0.85, x, 34.2, 3.95);
          if (d === 2) b.box('cornice', 0.62, 65, 0.85, x, 34.2, -3.95);
        }
        if (d > 0) { // controventi a X bianchi sul fronte dell'ala
          const nX = d === 2 ? 3 : 2;
          for (let k = 0; k < nX; k++) {
            const yc = 16 + k * 19, xc = s * 2.2;
            b.box('cornice', 0.5, 15.5, 0.5, xc, yc, 4.15, 0, 0, 0.62);
            b.box('cornice', 0.5, 15.5, 0.5, xc, yc, 4.15, 0, 0, -0.62);
            b.sfera('accento', 0.42, xc, yc, 4.3, 1, 1, 1, seg(q, 10, 7, 6));
          }
        }
        // pinna di estremita' alta con filo luminoso grosso
        b.box('cornice', 0.85, 72, 9.4, s * 7.85, 37.2, 0);
        b.box('vetro2', 0.3, 58, 6.8, s * 8.35, 35.2, 0); // pannello sulla pinna
        if (d > 0) for (const y of [18, 34, 50]) b.box('accento', 0.34, 0.55, 7.2, s * 8.38, y, 0);
        b.box('accento', 0.45, 68, 0.45, s * 7.85, 35.2, 4.85);
        if (d > 0) b.box('accento', 0.45, 68, 0.45, s * 7.85, 35.2, -4.85);
        b.sfera('accento', 0.6, s * 7.85, 73.9, 0, 1, 1, 1, seg(q, 12, 9, 6));
        // copertura ala
        b.box('cornice', 16.0, 1.5, 8.5, 0, 67.95, 0);
        if (d > 0) b.box('accento', 16.1, 0.45, 8.6, 0, 67.05, 0);
        if (d > 0) pannelliSolari(b, q, -s * 2.2, 68.7, 0, 4, 2, 'vetro2', s * 0.42);
        else b.box('vetro2', 9, 0.5, 5.5, -s * 2.2, 69.1, 0, 0, -0.3);
        ringhiera(b, q, 0, 68.7, 0, 15.4, 8.0);
        b.pop();
        // ponti vetrati grandi ala-spina con cornice luminosa
        const ponti = d === 2 ? [18, 34, 50] : d === 1 ? [26, 46] : [36];
        for (const y of ponti) {
          b.push(s * 4.4, y, 1.6, s * -0.42);
          b.box('vetro2', 6.8, 3.4, 3.8, 0, 0, 0);
          b.box('cornice', 7.1, 0.5, 4.1, 0, 1.95, 0);
          if (d > 0) b.box('cornice', 7.1, 0.5, 4.1, 0, -1.95, 0);
          b.box('accento', 7.1, 0.4, 0.35, 0, 0, 2.0);
          if (d > 0) for (let k = -2; k <= 2; k++) {
            if (d === 1 && Math.abs(k) === 2) continue;
            b.box('cornice', 0.34, 3.4, 0.3, k * 1.35, 0, 1.95);
          }
          b.pop();
        }
      }
      // spina centrale verde acqua piu' alta, lama luminosa larga
      b.box('vetro2', 5.8, 70, 9, 0, 36.2, -1.5);
      for (let y = 12.2; y < 70; y += d === 2 ? 7 : d === 1 ? 14 : 23)
        b.box('cornice', 6.3, d === 0 ? 0.8 : 0.55, 9.5, 0, y, -1.5);
      b.box('accento', 1.0, 66, 0.7, 0, 35.2, 3.25);
      for (const sx of [-1, 1]) b.box('cornice', 0.65, 66, 0.8, sx * 2.75, 35.2, 3.1);
      b.box('cornice', 6.8, 1.7, 10.2, 0, 72.05, -1.5);
      b.box('accento', 6.95, 0.5, 10.35, 0, 71.05, -1.5);
      if (d > 0) anello(b, 'accento', 4.6, 0.38, 0, 73.6, -1.5, seg(q, 28, 20, 12), 6);
      if (d > 0) b.box('cornice', 3.6, 2.3, 4.8, 0, 74.05, -3.6);
      beacon(b, q, 0, 72.9, 1.2, 4.6);
      b.push(0, 1.2, 0);
      ingressoTorre(b, q, 5.6, 5.5);
      b.pop();
      scalinata(b, q, 10.4, 7.5, 1.42);
      plaza(b, q, 10.0, 27.5, 7);
      // vasche riflettenti con fontane ai lati del percorso
      if (d > 0) for (const sx of [-1, 1]) {
        b.box('cornice', 7.2, 0.75, 3.9, sx * 8.0, 0.55, 13.2);
        b.box('vetro2', 6.6, 0.22, 3.3, sx * 8.0, 0.95, 13.2);
        b.box('accento', 7.3, 0.2, 4.0, sx * 8.0, 0.98, 13.2);
        for (let k = -1; k <= 1; k++) {
          if (d === 1 && k !== 0) continue;
          b.cyl('cornice', 0.14, 0.2, 1.1, 8, sx * 8.0 + k * 2.1, 1.45, 13.2);
          b.sfera('accento', 0.34, sx * 8.0 + k * 2.1, 2.3, 13.2, 1, 1.35, 1, seg(q, 10, 7, 6));
        }
      }
      return b.build();
    },
  },
  // 5) Cilindrico: fusto tondo verde acqua con costole bianche spesse,
  // anelli di piano bianchi sporgenti, terrazze anulari verdi con alberi,
  // sommita' con pannelli solari radiali grandi, cupola blu a costole
  // bianche con anello luminoso, lanterna e beacon. Plaza sul fronte.
  grattacielo_cilindrico: {
    larghezza: 24.0, profondita: 30.2, altezza: 81.7,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 24, 16, 9);
      b.cyl('cornice', 11.3, 12.0, 0.8, s, 0, 0.4, 0);
      b.cyl('cornice', 10.8, 11.4, 0.8, s, 0, 1.18, 0);
      if (d > 0) anello(b, 'accento', 11.15, 0.22, 0, 1.6, 0, seg(q, 34, 24, 12), 5);
      b.cyl('vetro2', 9.2, 10, 64, s, 0, 33.55, 0);
      // anelli di piano bianchi sporgenti (anche in leggera)
      const anelli = d === 2 ? 12 : d === 1 ? 8 : 4;
      for (let i = 1; i <= anelli; i++) {
        const y = 1.55 + (i * 64) / (anelli + 0.6);
        const r = 10 - ((y - 1.55) / 64) * 0.8 + 0.42;
        const mezzo = i === Math.round(anelli / 2);
        b.cyl(mezzo ? 'accento' : 'cornice', r, r, mezzo ? 0.85 : (d === 0 ? 0.8 : 0.6), seg(q, 22, 14, 8), 0, y, 0);
      }
      // costole verticali bianche spesse; la frontale e' luminosa e larga
      const nCostole = d === 2 ? 20 : d === 1 ? 14 : 8;
      const incl = Math.atan(0.8 / 64);
      for (let k = 0; k < nCostole; k++) {
        const a = (k / nCostole) * Math.PI * 2;
        b.push(0, 0, 0, a);
        b.box(k === 0 ? 'accento' : 'cornice', k === 0 ? 1.0 : 0.62, 63.5, 0.95, 0, 33.55, 9.85, 0, -incl);
        b.pop();
      }
      // terrazze anulari verdi con alberi e ringhiera luminosa
      if (d > 0) for (const y of d === 2 ? [22.5, 43.5] : [33]) {
        const r = 10 - ((y - 1.55) / 64) * 0.8;
        b.cyl('cornice', r + 1.5, r + 1.7, 0.6, s, 0, y, 0);
        anello(b, 'verde', r + 0.95, 0.55, 0, y + 0.62, 0, seg(q, 30, 22, 12), 6);
        anello(b, 'accento', r + 1.48, 0.11, 0, y + 1.55, 0, seg(q, 30, 22, 12), 4);
        const nAlberi = d === 2 ? 6 : 4;
        for (let k = 0; k < nAlberi; k++) {
          const a = (k / nAlberi) * Math.PI * 2 + 0.45;
          const tx = Math.sin(a) * (r + 0.85), tz = Math.cos(a) * (r + 0.85);
          b.box('metallo', 0.36, 2.1, 0.36, tx, y + 1.35, tz);
          b.sfera('verde', 1.3, tx, y + 3.4, tz, 1, 1.05, 1, seg(q, 9, 7, 6));
        }
        if (d === 2) for (let k = 0; k < 14; k++) {
          const a = (k / 14) * Math.PI * 2;
          b.box('metallo', 0.11, 1.3, 0.11, Math.sin(a) * (r + 1.48), y + 0.9, Math.cos(a) * (r + 1.48));
          if (k % 2 === 0) b.sfera('accento', 0.24, Math.sin(a) * (r + 0.95), y + 1.3, Math.cos(a) * (r + 0.95), 1, 0.8, 1, 7);
        }
      }
      // sommita': rastremazione, solare radiale grande, cupola a costole
      b.cyl('cornice', 6.7, 9.3, 4.6, s, 0, 67.85, 0);
      b.cyl('accento', 9.55, 9.55, 0.6, s, 0, 65.8, 0);
      if (d > 0) for (let k = 0; k < (d === 2 ? 10 : 6); k++) {
        const a = (k / (d === 2 ? 10 : 6)) * Math.PI * 2 + 0.3;
        b.push(Math.sin(a) * 8.1, 68.9, Math.cos(a) * 8.1, a);
        b.box('cornice', 2.9, 0.16, 2.1, 0, 0.42, 0, 0, -0.5);
        b.box('vetro', 2.7, 0.17, 1.95, 0, 0.52, 0, 0, -0.5);
        b.box('metallo', 0.16, 0.95, 0.16, -1.0, 0, -0.55);
        b.box('metallo', 0.16, 0.45, 0.16, 1.0, -0.2, 0.55);
        b.pop();
      }
      b.sfera('vetro', 6.6, 0, 70.1, 0, 1, 0.58, 1, seg(q, 20, 14, 9)); // cupola
      if (d > 0) {
        const nC = d === 2 ? 12 : 8;
        for (let k = 0; k < nC; k++) {
          const a = (k / nC) * Math.PI * 2;
          b.push(0, 70.1, 0, a);
          b.box('cornice', 0.45, 0.5, 3.2, 0, 3.8, 2.1, 0, 0.18);
          b.box('cornice', 0.45, 0.5, 3.7, 0, 2.55, 5.0, 0, 0.61);
          b.pop();
        }
        anello(b, 'accento', 5.3, 0.24, 0, 71.85, 0, seg(q, 30, 22, 12), 6);
      }
      b.cyl('vetro', 1.45, 1.7, 2.1, seg(q, 15, 11, 8), 0, 74.6, 0); // lanterna
      b.cono('cornice', 2.05, 1.5, seg(q, 15, 11, 8), 0, 76.4, 0);
      beacon(b, q, 0, 76.9, 0, 3.4);
      b.push(0, 1.55, 0);
      ingressoTorre(b, q, 9.8, 7);
      b.pop();
      scalinata(b, q, 13.9, 8.5, 1.77);
      plaza(b, q, 11.4, 21.5, 6.8);
      return b.build();
    },
  },
  // Pensilina del tram: banchina con linea di sicurezza e percorso tattile
  // giallo, tetto curvo in vetro con fascia bianca, costole grosse e fascia
  // insegna luminosa sul fronte, vetrate con telai bianchi spessi, panca a
  // doghe grosse, pannelli orari/mappa grandi, cartello sospeso e palina
  // con T stilizzata grande. Facciata (lato binario) verso +Z.
  pensilina_tram: {
    larghezza: 12.9, profondita: 4.47, altezza: 3.92,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('cornice', 12, 0.38, 3.9, 0, 0.19, 0); // banchina
      b.box('metallo', 12, 0.22, 0.3, 0, 0.32, 1.88); // bordo banchina
      b.box('accento', 12, 0.1, 0.5, 0, 0.42, 1.45); // linea di sicurezza
      b.box('giallo', 11.6, 0.08, 0.55, 0, 0.41, 0.82); // percorso tattile
      if (d > 0) {
        const nB = d === 2 ? 12 : 8;
        for (let i = 0; i < nB; i++)
          b.cyl('metallo', 0.09, 0.1, 0.07, 7, -5.3 + (i * 10.6) / (nB - 1), 0.47, 0.82);
      }
      // colonne bianche grosse con base e controventi
      for (const x of [-5.2, -1.75, 1.75, 5.2]) {
        if (d === 0) b.box('cornice', 0.36, 2.85, 0.36, x, 1.8, -1.3);
        else b.cyl('cornice', 0.17, 0.19, 2.85, seg(q, 12, 10, 7), x, 1.8, -1.3);
        if (d > 0) b.cyl('metallo', 0.34, 0.4, 0.22, seg(q, 12, 10, 7), x, 0.48, -1.3);
        if (d === 2) b.box('metallo', 0.13, 1.9, 0.13, x, 2.95, -0.78, 0, 0.66);
        if (d > 0) b.sfera('accento', 0.2, x, 3.32, -1.3, 1, 1, 1, seg(q, 10, 8, 6));
      }
      // tetto curvo: settore vetrato + fascia bianca superiore + costole
      b.push(0, 0.95, 0, 0, 0, Math.PI / 2);
      b.add(new THREE.CylinderGeometry(2.55, 2.55, 12.5, seg(q, 22, 15, 9), 1, true, 0.68, 1.78), 'vetro');
      b.add(new THREE.CylinderGeometry(2.68, 2.68, 12.5, seg(q, 22, 15, 9), 1, true, 1.18, 0.78), 'cornice');
      b.pop();
      const nCostole = d === 2 ? 7 : d === 1 ? 5 : 2;
      const nSeg = d === 2 ? 6 : d === 1 ? 4 : 2;
      for (let c = 0; c < nCostole; c++) {
        const x = -6.1 + (c * 12.2) / (nCostole - 1);
        const grossa = c === 0 || c === nCostole - 1;
        for (let k = 0; k < nSeg; k++) {
          const th = 0.74 + ((k + 0.5) * 1.66) / nSeg;
          b.box('cornice', grossa ? 0.3 : 0.18, 0.24, (1.66 * 2.62) / nSeg + 0.08,
            x, 0.95 + 2.62 * Math.sin(th), 2.62 * Math.cos(th), 0, -th - Math.PI / 2);
        }
      }
      // fascia insegna luminosa sul fronte con barre bianche e disco centrale
      b.box('accento', 12.6, 0.8, 0.34, 0, 2.72, 1.98);
      b.box('cornice', 12.7, 0.2, 0.42, 0, 3.22, 1.98);
      b.box('metallo', 12.6, 0.34, 0.4, 0, 2.62, -1.98);
      if (d > 0) {
        for (let i = 0; i < 7; i++) {
          const x = -5.1 + i * 1.7;
          if (Math.abs(x) < 0.9) continue;
          b.box('cornice', 1.05, 0.42, 0.14, x, 2.72, 2.18);
        }
        b.cyl('cornice', 0.52, 0.52, 0.2, seg(q, 18, 14, 9), 0, 2.72, 2.16, 0, Math.PI / 2);
        b.cyl('accento', 0.3, 0.3, 0.24, seg(q, 14, 11, 8), 0, 2.72, 2.17, 0, Math.PI / 2);
      }
      b.box('accento', 11.8, 0.14, 0.26, 0, 3.42, 0); // striscia luminosa sotto tetto
      if (d > 0) for (let i = 0; i < 5; i++)
        b.sfera('accento', 0.17, -4.8 + i * 2.4, 3.24, 0.55, 1, 0.85, 1, seg(q, 9, 7, 6));
      // vetrata posteriore con telaio bianco grosso e linea di percorso
      b.box('vetro', 11.5, 2.05, 0.1, 0, 1.55, -1.58);
      b.box('cornice', 11.7, 0.24, 0.24, 0, 2.66, -1.58);
      b.box('cornice', 11.7, 0.24, 0.24, 0, 0.48, -1.58);
      for (const x of [-5.7, -2.85, 0, 2.85, 5.7])
        if (d > 0 || Math.abs(x) > 5) b.box('cornice', 0.22, 2.2, 0.22, x, 1.55, -1.55);
      if (d > 0) {
        b.box('accento', 0.3, 1.7, 0.14, 3.1, 1.6, -1.48, 0, 0, 0.5); // percorso luminoso
        if (d === 2) for (let i = 0; i < 4; i++)
          b.sfera('cornice', 0.14, 2.68 + i * 0.28, 0.98 + i * 0.42, -1.44, 1, 1, 0.55, 8);
        // pannello orari e mappa grandi
        b.box('cornice', 1.7, 2.0, 0.14, -4.35, 1.72, -1.46);
        b.box('accento', 1.7, 0.48, 0.16, -4.35, 2.48, -1.46);
        for (let i = 0; i < (d === 2 ? 4 : 3); i++)
          b.box('metallo', 1.3 - (i % 2) * 0.35, 0.14, 0.16, -4.35, 1.98 - i * 0.36, -1.46);
        b.box('cornice', 1.7, 2.0, 0.14, 4.35, 1.72, -1.46);
        b.box('giallo', 1.7, 0.48, 0.16, 4.35, 2.48, -1.46);
        b.box('accento', 0.24, 1.35, 0.16, 4.12, 1.55, -1.44, 0, 0, 0.38);
        b.box('accento', 0.24, 1.1, 0.16, 4.62, 1.5, -1.44, 0, 0, -0.3);
      }
      // vetrate laterali con telaio grosso e banda luminosa
      for (const sx of [-1, 1]) {
        b.box('vetro', 0.1, 2.05, 2.7, sx * 6.0, 1.55, -0.3);
        b.box('cornice', 0.24, 2.25, 0.24, sx * 6.0, 1.55, 1.08);
        if (d > 0) b.box('cornice', 0.24, 0.24, 2.85, sx * 6.0, 2.66, -0.3);
        b.box('accento', 0.16, 0.3, 2.7, sx * 6.0, 1.95, -0.3);
      }
      // panca a doghe grosse con schienale alto e divisori
      const nDoghe = d === 2 ? 4 : 3;
      for (let i = 0; i < nDoghe; i++)
        b.box('legno', 7.2, 0.13, 0.2, 0, 0.92, -1.22 + i * (0.66 / nDoghe));
      for (let i = 0; i < (d === 0 ? 1 : 2); i++)
        b.box('legno', 7.2, 0.3, 0.11, 0, 1.32 + i * 0.44, -1.38 - i * 0.07, 0, -0.16);
      for (const x of d === 0 ? [-3.2, 3.2] : [-3.2, 0, 3.2])
        b.box('metallo', 0.24, 0.62, 0.8, x, 0.62, -0.95);
      if (d > 0) for (const x of [-1.8, 1.8]) {
        b.box('metallo', 0.14, 0.55, 0.14, x, 1.2, -0.62);
        b.box('legno', 0.18, 0.11, 0.85, x, 1.52, -0.92);
      }
      // cartello sospeso bifacciale grande
      if (d > 0) {
        b.box('metallo', 0.12, 0.7, 0.12, -3.6, 3.15, 0.95);
        b.box('accento', 2.3, 0.85, 0.14, -3.6, 2.55, 0.95);
        b.box('cornice', 1.8, 0.3, 0.18, -3.6, 2.7, 0.95);
        b.box('cornice', 1.25, 0.22, 0.18, -3.6, 2.34, 0.95);
      }
      // palina con cartello T grande
      if (d === 0) b.box('metallo', 0.22, 3.5, 0.22, 5.85, 1.75, 1.35);
      else b.cyl('metallo', 0.1, 0.12, 3.5, seg(q, 11, 9, 7), 5.85, 1.75, 1.35);
      if (d > 0) b.cyl('metallo', 0.28, 0.34, 0.24, 11, 5.85, 0.12, 1.35);
      b.box('accento', 1.4, 1.45, 0.14, 5.85, 3.2, 1.35);
      b.box('cornice', 1.0, 0.3, 0.18, 5.85, 3.58, 1.35); // barra della T
      b.box('cornice', 0.3, 0.8, 0.18, 5.85, 3.08, 1.35); // asta della T
      b.box('giallo', 0.9, 0.2, 0.18, 5.85, 2.66, 1.35);
      if (d === 2) for (const sx of [-1, 1]) { // fioriere alle estremita' della banchina
        b.box('legno', 1.5, 0.55, 0.8, sx * 5.15, 0.65, 0.75);
        b.box('giallo', 1.35, 0.4, 0.65, sx * 5.15, 1.08, 0.75);
        for (let i = 0; i < 3; i++)
          b.sfera('accento', 0.16, sx * 5.15 - 0.45 + i * 0.45, 1.36, 0.75, 1, 0.85, 1, 7);
      }
      if (d === 2) for (const sx of [-1, 1]) { // dissuasori grossi agli estremi
        b.cyl('metallo', 0.16, 0.19, 0.95, 10, sx * 5.75, 0.48, 1.62);
        b.cyl('giallo', 0.175, 0.175, 0.2, 10, sx * 5.75, 0.78, 1.62);
      }
      return b.build();
    },
  },
  // Robot di servizio grande e leggibile: testa grossa con visiera, occhi
  // luminosi grandi, sorriso e guance, dischi-orecchia, schermo sul petto
  // con cuore giallo, un braccio alzato in saluto e uno abbassato, base
  // larga con ruote grandi e anello luminoso.
  robot_servizio: {
    larghezza: 1.94, profondita: 1.28, altezza: 2.55,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 15, 12, 6);
      b.cyl('scuro', 0.46, 0.55, 0.36, s, 0, 0.2, 0); // base larga
      if (d > 0) anello(b, 'accento', 0.52, 0.055, 0, 0.4, 0, seg(q, 22, 16, 10), 6);
      else b.box('accento', 1.05, 0.12, 1.05, 0, 0.36, 0);
      for (const lato of [-1, 1]) { // ruote grandi con mozzo giallo
        b.cyl('scuro', 0.23, 0.23, 0.15, seg(q, 15, 12, 5), lato * 0.5, 0.23, 0, 0, 0, Math.PI / 2);
        if (d > 0) b.cyl('metallo', 0.12, 0.12, 0.17, seg(q, 12, 9, 6), lato * 0.5, 0.23, 0, 0, 0, Math.PI / 2);
        if (d > 0) b.cyl('giallo', 0.055, 0.055, 0.19, 9, lato * 0.5, 0.23, 0, 0, 0, Math.PI / 2);
      }
      b.box('metallo', 0.78, 0.2, 0.14, 0, 0.2, 0.5); // paraurti
      b.box('accento', 0.56, 0.11, 0.09, 0, 0.36, 0.53); // luce frontale
      // corpo e zaino
      b.sfera('bianco', 0.47, 0, 0.95, 0, 1, 1.22, 0.9, s);
      b.box('accento', 0.82, 0.16, 0.72, 0, 0.52, 0); // cintura luminosa
      b.box('bianco', 0.6, 0.78, 0.28, 0, 1.02, -0.47); // zaino
      if (d > 0) b.box('accento', 0.62, 0.18, 0.3, 0, 1.3, -0.47);
      if (d === 2) for (let i = 0; i < 3; i++)
        b.sfera('giallo', 0.07, -0.18 + i * 0.18, 0.95, -0.63, 1, 1, 0.6, 8);
      // schermo sul petto grande con barre e cuore
      b.box('scuro', 0.6, 0.52, 0.1, 0, 1.02, 0.38);
      b.box('accento', 0.52, 0.44, 0.09, 0, 1.02, 0.42);
      const nBarre = d === 2 ? 3 : d === 1 ? 2 : 1;
      for (let i = 0; i < nBarre; i++)
        b.box('bianco', 0.32 - i * 0.07, 0.075, 0.06, -0.07 + i * 0.035, 1.14 - i * 0.14, 0.47);
      if (d > 0) cuore(b, q, 0.16, 0.9, 0.45, 0.21, 'giallo');
      else b.box('giallo', 0.2, 0.2, 0.07, 0.14, 0.92, 0.47, 0.6);
      if (d === 2) b.box('fiore', 0.16, 0.16, 0.07, -0.36, 0.72, 0.36, 0.6); // distintivo
      // collo e testa grossa
      if (d > 0) anello(b, 'metallo', 0.25, 0.075, 0, 1.46, 0, seg(q, 18, 14, 9), 6);
      b.sfera('bianco', 0.38, 0, 1.72, 0, 1.12, 0.96, 0.98, s);
      b.box('accento', 0.5, 0.13, 0.5, 0, 2.05, 0); // striscia sulla testa
      b.sfera('scuro', 0.31, 0, 1.73, 0.12, 1.08, 0.76, 0.84, seg(q, 14, 11, 6)); // visiera
      if (d === 0) {
        b.box('accento', 0.17, 0.28, 0.09, -0.135, 1.79, 0.38); // occhi grandi
        b.box('accento', 0.17, 0.28, 0.09, 0.135, 1.79, 0.38);
      } else {
        b.sfera('accento', 0.088, -0.135, 1.79, 0.37, 1, 1.55, 0.55, seg(q, 11, 9, 6));
        b.sfera('accento', 0.088, 0.135, 1.79, 0.37, 1, 1.55, 0.55, seg(q, 11, 9, 6));
      }
      if (d > 0) {
        b.box('accento', 0.16, 0.05, 0.05, 0, 1.58, 0.39); // sorriso
        b.box('accento', 0.1, 0.05, 0.05, -0.12, 1.62, 0.38, 0, 0, 0.55);
        b.box('accento', 0.1, 0.05, 0.05, 0.12, 1.62, 0.38, 0, 0, -0.55);
        b.sfera('fiore', 0.08, -0.26, 1.6, 0.3, 1, 0.75, 0.5, seg(q, 9, 7, 5)); // guance
        b.sfera('fiore', 0.08, 0.26, 1.6, 0.3, 1, 0.75, 0.5, seg(q, 9, 7, 5));
      }
      for (const lato of [-1, 1]) { // dischi-orecchia grandi
        if (d === 0) {
          b.box('accento', 0.14, 0.38, 0.38, lato * 0.44, 1.72, 0);
        } else {
          b.cyl('metallo', 0.18, 0.18, 0.12, seg(q, 15, 12, 7), lato * 0.44, 1.72, 0, 0, 0, Math.PI / 2);
          b.cyl('accento', 0.09, 0.09, 0.14, seg(q, 12, 9, 6), lato * 0.45, 1.72, 0, 0, 0, Math.PI / 2);
        }
      }
      // antenna con sfera gialla grande
      if (d === 0) b.box('metallo', 0.07, 0.3, 0.07, 0.2, 2.14, 0);
      else b.cyl('metallo', 0.03, 0.045, 0.42, 7, 0.2, 2.2, 0);
      if (d === 0) b.box('giallo', 0.2, 0.2, 0.2, 0.2, 2.34, 0);
      else b.sfera('giallo', 0.095, 0.2, 2.46, 0, 1, 1, 1, seg(q, 11, 9, 5));
      // braccia grosse: destro alzato in saluto, sinistro abbassato
      for (const lato of [-1, 1]) {
        const alzato = lato > 0;
        if (d === 0) b.box('metallo', 0.24, 0.24, 0.24, lato * 0.5, 1.26, 0);
        else b.sfera('metallo', 0.16, lato * 0.5, 1.26, 0, 1, 1, 1, seg(q, 13, 10, 6));
        if (alzato) {
          b.cyl('bianco', 0.105, 0.12, 0.52, seg(q, 12, 9, 5), lato * 0.66, 1.5, 0.05, 0, 0.15, lato * -0.55);
          if (d > 0) b.sfera('metallo', 0.125, lato * 0.79, 1.72, 0.1, 1, 1, 1, seg(q, 12, 9, 6));
          b.cyl('bianco', 0.09, 0.105, 0.42, seg(q, 12, 9, 5), lato * 0.82, 1.95, 0.14, 0, 0.2, lato * 0.25);
          if (d === 0) b.box('metallo', 0.26, 0.26, 0.26, lato * 0.88, 2.2, 0.18);
          else b.sfera('metallo', 0.13, lato * 0.88, 2.2, 0.18, 1, 0.95, 1, seg(q, 12, 9, 6));
          if (d === 2) {
            b.cono('metallo', 0.06, 0.26, 8, lato * 0.82, 2.38, 0.22, 0, 0.3, lato * 0.45);
            b.cono('metallo', 0.06, 0.26, 8, lato * 0.96, 2.38, 0.22, 0, 0.3, lato * -0.45);
          }
        } else {
          b.cyl('bianco', 0.105, 0.12, 0.52, seg(q, 12, 9, 5), lato * 0.62, 1.0, 0.05, 0, 0.22, lato * 0.35);
          if (d > 0) b.sfera('metallo', 0.125, lato * 0.71, 0.76, 0.12, 1, 1, 1, seg(q, 12, 9, 6));
          b.cyl('bianco', 0.09, 0.105, 0.4, seg(q, 12, 9, 5), lato * 0.74, 0.55, 0.2, 0, 0.45, lato * 0.2);
          if (d === 0) b.box('metallo', 0.26, 0.26, 0.26, lato * 0.78, 0.36, 0.28);
          else b.sfera('metallo', 0.13, lato * 0.78, 0.36, 0.28, 1, 0.95, 1, seg(q, 12, 9, 6));
          if (d === 2) {
            b.cono('metallo', 0.06, 0.26, 8, lato * 0.72, 0.2, 0.34, 0, 0.5, lato * 0.5);
            b.cono('metallo', 0.06, 0.26, 8, lato * 0.86, 0.2, 0.34, 0, 0.5, lato * -0.5);
          }
        }
      }
      return b.build();
    },
  },
  // Panchina moderna chunky: doghe in legno spesse, schienale a doghe larghe,
  // fianchi bianchi grossi, braccioli in legno, divisore centrale e fioriere
  // integrate alle estremita' con verde e fiori grandi.
  panchina: {
    larghezza: 2.52, profondita: 1.47, altezza: 1.83,
    crea(q) {
      const b = new B(), d = det(q);
      const doghe = d === 2 ? 4 : 3;
      for (let i = 0; i < doghe; i++)
        b.box('legno', 1.58, 0.1, 0.17, 0, 0.5, -0.27 + i * (0.58 / doghe));
      b.box('legno', 1.58, 0.09, 0.2, 0, 0.44, 0.36, 0, 0.55); // fronte a cascata
      b.box('accento', 1.58, 0.09, 0.09, 0, 0.36, 0.42); // striscia luminosa
      const nSch = d === 2 ? 3 : 2;
      for (let i = 0; i < nSch; i++)
        b.box('legno', 1.58, 0.24, 0.08, 0, 0.74 + i * 0.27, -0.37 - i * 0.055, 0, -0.15 - i * 0.06);
      b.box('accento', 1.58, 0.09, 0.1, 0, 0.74 + nSch * 0.27, -0.37 - nSch * 0.055, 0, -0.3);
      for (const x of [-0.72, 0.72]) { // fianchi bianchi grossi e braccioli
        b.box('cornice', 0.17, 0.14, 0.92, x, 0.09, 0.02); // piede
        b.box('cornice', 0.17, 0.58, 0.2, x, 0.34, 0.3, 0, 0.24); // gamba frontale
        b.box('cornice', 0.17, 0.58, 0.2, x, 0.34, -0.28, 0, -0.16); // gamba posteriore
        b.box('cornice', 0.17, 0.95, 0.18, x, 0.92, -0.47, 0, -0.2); // montante schienale
        if (d > 0) {
          b.box('metallo', 0.13, 0.42, 0.13, x, 0.66, 0.22, 0, 0.32);
          b.box('legno', 0.2, 0.1, 0.82, x, 0.86, -0.04); // bracciolo
          b.box('legno', 0.2, 0.1, 0.26, x, 0.82, 0.42, 0, 0.5);
        }
      }
      if (d > 0) { // traversa e divisore centrale
        b.box('metallo', 1.4, 0.11, 0.11, 0, 0.42, 0.05);
        b.box('metallo', 0.11, 0.4, 0.11, 0, 0.7, 0.16, 0, 0.3);
        b.box('legno', 0.16, 0.09, 0.72, 0, 0.92, -0.08);
        b.box('metallo', 0.11, 0.44, 0.11, 0, 0.72, -0.34, 0, -0.2);
      }
      if (d === 2) {
        b.box('cornice', 2.3, 0.14, 1.25, 0, 0.07, 0.05); // base in pietra
        b.box('verde', 1.58, 0.3, 0.34, 0, 1.52, -0.62); // verde sullo schienale
        for (let i = 0; i < 5; i++)
          b.sfera(i % 2 ? 'fiore' : 'accento', 0.11, -0.64 + i * 0.32, 1.74, -0.62, 1, 0.85, 1, 7);
      }
      // fioriere integrate alle estremita' con verde e fiori grandi
      for (const sx of [-1, 1]) {
        const x = sx * 0.98;
        b.box('cornice', 0.42, 0.62, 1.0, x, 0.31, 0);
        b.box('accento', 0.46, 0.12, 1.04, x, 0.66, 0);
        b.sfera('verde', 0.34, x, 0.95, -0.22, 0.85, 0.9, 1.15, seg(q, 10, 8, 6));
        b.sfera('verde', 0.3, x, 0.9, 0.28, 0.85, 0.85, 1, seg(q, 10, 8, 6));
        const nF = d === 2 ? 4 : d === 1 ? 3 : 2;
        for (let i = 0; i < nF; i++) {
          const fz = -0.38 + (i * 0.76) / Math.max(1, nF - 1);
          if (d === 0) b.box('fiore', 0.2, 0.2, 0.2, x, 1.18, fz, i * 0.7);
          else b.sfera(i % 2 ? 'fiore' : 'accento', 0.13, x + (i % 2 ? 0.1 : -0.1), 1.22, fz, 1, 0.85, 1, seg(q, 9, 7, 6));
        }
      }
      return b.build();
    },
  },
  // Aiuola ricca: bordo in pietra a blocchi grandi con sfere d'angolo,
  // cespugli grossi, fiori grandi rosa/gialli/ciano, ciuffi d'erba,
  // alberello con chioma grande e frutti, fontanella grande con coppa,
  // acqua luminosa e getti ad arco.
  aiuola: {
    larghezza: 5.45, profondita: 2.64, altezza: 4.59,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('scuro', 4.5, 0.5, 2.15, 0, 0.25, 0); // cassone / terra
      b.box('scuro', 4.25, 0.18, 1.9, 0, 0.56, 0);
      if (d === 0) {
        b.box('cornice', 4.9, 0.66, 0.36, 0, 0.33, 1.04);
        b.box('cornice', 4.9, 0.66, 0.36, 0, 0.33, -1.04);
        b.box('cornice', 0.36, 0.66, 1.75, -2.3, 0.33, 0);
        b.box('cornice', 0.36, 0.66, 1.75, 2.3, 0.33, 0);
      } else {
        const nB = d === 2 ? 7 : 5;
        for (let i = 0; i < nB; i++) {
          const x = -2.1 + (i * 4.2) / (nB - 1);
          b.box('cornice', 0.66, 0.66, 0.36, x, 0.33, 1.04, i % 2 ? 0.025 : -0.025);
          b.box('cornice', 0.66, 0.66, 0.36, x, 0.33, -1.04, i % 2 ? -0.025 : 0.025);
        }
        for (let i = 0; i < 3; i++) {
          const z = -0.68 + i * 0.68;
          b.box('cornice', 0.36, 0.66, 0.66, -2.3, 0.33, z);
          b.box('cornice', 0.36, 0.66, 0.66, 2.3, 0.33, z);
        }
        for (const sx of [-1, 1]) for (const sz of [-1, 1])
          b.sfera('cornice', 0.28, sx * 2.3, 0.78, sz * 1.04, 1, 0.88, 1, seg(q, 9, 7, 6));
        b.box('accento', 1.15, 0.42, 0.12, 0, 0.36, 1.24); // targhetta generica
        b.box('cornice', 0.8, 0.16, 0.14, 0, 0.36, 1.25);
      }
      // cespugli grossi in due file
      const posti = d === 2
        ? [[-2.0, 0.6], [-1.1, 0.64], [-0.2, 0.6], [0.7, 0.64], [2.05, 0.6],
           [-2.0, -0.64], [-0.3, -0.62], [0.6, -0.66], [1.4, -0.62], [2.1, -0.6]]
        : d === 1
          ? [[-1.95, 0.62], [-0.7, 0.64], [0.55, 0.62], [2.0, 0.6], [-1.25, -0.64], [0.1, -0.62], [1.75, -0.64]]
          : [[-1.9, 0.62], [-0.3, 0.64], [0.8, -0.64]];
      for (const [x, z] of posti)
        b.sfera('verde', 0.52, x, 0.98, z, 1.18, 0.82, 1, seg(q, 8, 7, 6));
      // fiori grandi di tre colori
      const colori = ['fiore', 'giallo', 'accento'];
      const nFiori = d === 2 ? 18 : d === 1 ? 10 : 5;
      for (let i = 0; i < nFiori; i++) {
        const x = -2.1 + ((i * 53) % 42) / 10;
        const z = (i % 2 ? 0.68 : -0.7) + ((i * 29) % 10) / 70;
        if (Math.abs(x - 1.55) < 0.8 && Math.abs(z) < 0.95) continue;
        if (d === 0) b.box(colori[i % 3], 0.26, 0.26, 0.26, x, 1.32, z, i * 0.7);
        else {
          if (d === 2) b.box('verde', 0.07, 0.42, 0.07, x, 1.12, z);
          b.sfera(colori[i % 3], 0.175, x, d === 2 ? 1.42 : 1.34, z, 1, 0.85, 1, seg(q, 7, 7, 5));
          if (d === 2 && i % 2 === 0) b.sfera('cornice', 0.07, x, 1.52, z + 0.1, 1, 0.8, 1, 5);
        }
      }
      if (d === 2) for (let i = 0; i < 10; i++) { // ciuffi d'erba grossi
        const x = -2.15 + ((i * 41) % 43) / 10, z = i % 2 ? 0.32 : -0.34;
        if (Math.abs(x - 1.55) < 0.85) continue;
        b.cono('verde', 0.19, 0.62, 7, x, 0.92, z);
      }
      // alberello a sinistra con chioma grande e frutti
      const tx = -1.4;
      b.cyl('scuro', 0.11, 0.19, 2.2, seg(q, 10, 8, 6), tx, 1.65, -0.1);
      if (d > 0) {
        b.cyl('scuro', 0.06, 0.09, 1.05, 7, tx + 0.38, 2.5, -0.04, 0, 0, -0.7);
        b.cyl('scuro', 0.06, 0.09, 1.0, 7, tx - 0.36, 2.55, -0.18, 0, 0.3, 0.65);
        b.cyl('cornice', 0.46, 0.54, 0.3, seg(q, 14, 10, 7), tx, 0.72, -0.1);
        anello(b, 'accento', 0.5, 0.07, tx, 0.9, -0.1, seg(q, 18, 13, 9), 5);
      }
      b.sfera('verde', 1.05, tx, 3.35, -0.1, 1, 1.06, 1, seg(q, 11, 9, 7));
      if (d > 0) {
        b.sfera('verde', 0.68, tx + 0.8, 2.92, 0.1, 1, 1, 1, seg(q, 9, 8, 6));
        b.sfera('verde', 0.62, tx - 0.72, 3.05, -0.32, 1, 1, 1, seg(q, 9, 8, 6));
      }
      if (d === 2) {
        b.sfera('verde', 0.54, tx + 0.18, 4.05, -0.36, 1, 1, 1, 9);
        for (let i = 0; i < 7; i++)
          b.sfera(i % 2 ? 'fiore' : 'giallo', 0.13,
            tx + Math.sin(i * 2.4) * 0.94, 3.1 + ((i * 37) % 10) / 13, -0.1 + Math.cos(i * 2.4) * 0.86,
            1, 1, 1, 6);
      }
      // fontanella grande a destra: vasca, acqua, colonna, coppa, getti
      const fx = 1.55, sF = seg(q, 16, 12, 9);
      b.cyl('cornice', 0.95, 1.08, 0.68, sF, fx, 0.88, 0);
      if (d > 0) anello(b, 'accento', 0.97, 0.1, fx, 1.24, 0, seg(q, 24, 17, 10), 6);
      b.cyl('accento', 0.84, 0.84, 0.14, sF, fx, 1.18, 0); // acqua
      b.cyl('cornice', 0.18, 0.28, 1.05, seg(q, 12, 9, 7), fx, 1.68, 0);
      if (d > 0) {
        b.cyl('cornice', 0.58, 0.28, 0.34, sF, fx, 2.32, 0); // coppa superiore
        b.cyl('accento', 0.5, 0.5, 0.11, sF, fx, 2.47, 0);
        b.sfera('accento', 0.2, fx, 2.78, 0, 1, 1.4, 1, seg(q, 11, 8, 6)); // zampillo
        b.sfera('giallo', 0.11, fx, 3.12, 0, 1, 1, 1, seg(q, 9, 7, 6));
        if (d === 2) for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2 + 0.4;
          b.box('accento', 0.1, 0.95, 0.1, fx + Math.sin(a) * 0.66, 1.9, Math.cos(a) * 0.66, 0, Math.cos(a) * 0.38, -Math.sin(a) * 0.38);
        }
      } else {
        b.sfera('accento', 0.22, fx, 2.42, 0, 1, 1.35, 1, 7);
      }
      return b.build();
    },
  },
};
