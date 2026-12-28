// Attrezzature di soccorso VF e 118 — La Rossa dei Borghi (contributi/gemini)
// 9 modelli (<= 800 triangoli ciascuno in alta, max 4 materiali condivisi con vertexColors):
//   barella, manichetta_arrotolata, manichetta_stesa, lancia, estintore,
//   cono, transenna, cesoie, borsa_medica.
// Metri, Y verso l'alto, base a y = 0, centro x = 0 / z = 0, fronte +Z (barella asse lunghezza X).
// Niente luci Three.js, niente timer, niente marchi reali.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DET = { alta: 2, media: 1, leggera: 0 };
const det = q => (q in DET ? DET[q] : 1);

function texCanvas(w, h, draw) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const TEX = {
  // Atlante attrezzature (512x512, 4 quadranti):
  // Q_TL: Bande rifrangenti bianche/rosse (transenna + cono)
  // Q_TR: Tessuto tecnico / borsa medica con croce bianca/azzurra e banda rifrangente
  // Q_BL: Tessuto manichetta antincendio intrecciato con leggere striature d'uso
  // Q_BR: Superficie tecnica neutra satinata con leggera usura (tintabile via vertexColors!)
  attr: texCanvas(512, 512, (g) => {
    // Q_TL: Bande oblique bianco/rosso transenna
    g.fillStyle = '#f2f2f0'; g.fillRect(0, 0, 256, 256);
    g.save(); g.beginPath(); g.rect(0, 0, 256, 256); g.clip();
    g.fillStyle = '#d42028';
    for (let x = -256; x < 512; x += 64) {
      g.beginPath(); g.moveTo(x, 256); g.lineTo(x + 32, 256); g.lineTo(x + 128, 0); g.lineTo(x + 96, 0); g.closePath(); g.fill();
    }
    g.restore();
    // Q_TR: Borsa medica rossa con banda rifrangente gialla + croce bianca
    g.fillStyle = '#c81828'; g.fillRect(256, 0, 256, 256);
    g.fillStyle = '#f0c824'; g.fillRect(256, 176, 256, 28);
    g.fillStyle = '#ffffff'; g.fillRect(364, 46, 40, 108); g.fillRect(330, 80, 108, 40);
    // Q_BL: Tessuto intrecciato manichetta bianca/crema con usura
    g.fillStyle = '#e2dfd6'; g.fillRect(0, 256, 256, 256);
    for (let y = 256; y < 512; y += 8) {
      g.fillStyle = y % 16 === 0 ? 'rgba(50,45,38,0.12)' : 'rgba(255,255,255,0.12)';
      g.fillRect(0, y, 256, 3);
    }
    // Q_BR: Neutro satinato (tintabile in rosso, giallo, arancio, blu, bianco!)
    g.fillStyle = '#ededeb'; g.fillRect(256, 256, 256, 256);
    for (let y = 256; y < 512; y += 16) {
      g.fillStyle = 'rgba(30,28,24,0.04)'; g.fillRect(256, y, 256, 4);
    }
  }),
};

const MATS = {
  attr:  new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.attr, roughness: 0.56, metalness: 0.08, vertexColors: true }),
  met:   new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.30, metalness: 0.80, vertexColors: true }),
  gomma: new THREE.MeshStandardMaterial({ color: 0x22262c, roughness: 0.86, metalness: 0.06, vertexColors: true }),
};

const UV = {
  bande:   [0.015, 0.515, 0.485, 0.985],
  borsa:   [0.515, 0.515, 0.985, 0.985],
  tela:    [0.015, 0.015, 0.485, 0.485],
  neutro:  [0.515, 0.015, 0.985, 0.485],
};

const COL = {
  rosso:   [0.84, 0.10, 0.16],
  giallo:  [0.95, 0.78, 0.08],
  arancio: [0.95, 0.34, 0.08],
  bianco:  [0.96, 0.96, 0.95],
  argento: [0.85, 0.88, 0.91],
  ottone:  [0.82, 0.66, 0.30],
  scuro:   [0.24, 0.27, 0.30],
  blu:     [0.14, 0.42, 0.78],
};

function finalizeGeo(geo, mat4, uvRect = null, tint = null) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.applyMatrix4(mat4);
  if (!g.attributes.normal) g.computeVertexNormals();
  const pos = g.attributes.position, nor = g.attributes.normal, n = pos.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (uvRect) {
    const [u0, v0, u1, v1] = uvRect, uv = g.attributes.uv;
    for (let i = 0; i < n; i++) {
      uv.setXY(i, u0 + Math.max(0, Math.min(1, uv.getX(i))) * (u1 - u0), v0 + Math.max(0, Math.min(1, uv.getY(i))) * (v1 - v0));
    }
  }
  const tr = tint ? tint[0] : 1, tg = tint ? tint[1] : 1, tb = tint ? tint[2] : 1;
  const cols = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const ao = nor.getY(i) < -0.4 ? 0.84 : 1.0;
    cols[i * 3] = Math.min(1, tr * ao);
    cols[i * 3 + 1] = Math.min(1, tg * ao);
    cols[i * 3 + 2] = Math.min(1, tb * ao);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  for (const k of Object.keys(g.attributes)) {
    if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color') g.deleteAttribute(k);
  }
  return g;
}

class Builder {
  constructor(q = 'media') {
    this.q = q; this.d = det(q); this.parts = new Map(); this.stack = [new THREE.Matrix4()];
  }
  top() { return this.stack[this.stack.length - 1]; }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz));
    m.setPosition(x, y, z);
    this.stack.push(new THREE.Matrix4().multiplyMatrices(this.top(), m));
  }
  pop() { this.stack.pop(); }
  add(geo, k, uvRect = null, tint = null) {
    const g = finalizeGeo(geo, this.top(), uvRect, tint);
    if (!this.parts.has(k)) this.parts.set(k, []);
    this.parts.get(k).push(g);
  }
  box(k, w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, uv = null, tint = null) {
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.BoxGeometry(w, h, d), k, uv, tint); this.pop();
  }
  cyl(k, rt, rb, h, s = 10, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, uv = null, tint = null) {
    const ss = this.d === 0 ? Math.min(6, s) : (this.d === 1 ? Math.max(6, Math.round(s * 0.7)) : s);
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.CylinderGeometry(rt, rb, h, ss), k, uv, tint); this.pop();
  }
  strut(k, ax, ay, az, bx, by, bz, r = 0.018, s = 6, uv = null, tint = null) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz);
    if (len < 0.005) return;
    const dir = new THREE.Vector3(dx, dy, dz).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const geo = new THREE.CylinderGeometry(r, r, len, this.d === 0 ? 4 : s);
    geo.applyQuaternion(quat); geo.translate((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
    this.add(geo, k, uv, tint);
  }
  buildMesh(name = '') {
    const mergedPerMat = [], mats = [];
    for (const [k, geos] of this.parts) {
      if (!geos.length) continue;
      mergedPerMat.push(mergeGeometries(geos, false));
      mats.push(MATS[k]);
    }
    if (!mergedPerMat.length) return null;
    const finalGeo = mergedPerMat.length === 1 ? mergedPerMat[0] : mergeGeometries(mergedPerMat, true);
    const mesh = new THREE.Mesh(finalGeo, mats.length === 1 ? mats[0] : mats);
    if (name) mesh.name = name;
    mesh.castShadow = true; mesh.receiveShadow = true;
    return mesh;
  }
}

// 1. BARELLA CON RUOTE (1.96 x 0.62 x 0.92 m, telaio giallo/alluminio, materassino arancio, spondine e 4 ruote!)
function creaBarella(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  // Telaio a forbice X con 4 ruote piroettanti + telaio superiore + materassino ergonomico arancio + cinture!
  const sW = d === 2 ? 10 : 6;
  for (const wx of [-0.68, 0.68]) for (const wz of [-0.24, 0.24]) {
    b.cyl('gomma', 0.075, 0.075, 0.036, sW, wx, 0.075, wz, 0, Math.PI / 2, 0);
    if (d >= 1) b.cyl('met', 0.04, 0.04, 0.042, sW, wx, 0.075, wz, 0, Math.PI / 2, 0, null, COL.argento);
  }
  // Gambe incrociate a X su entrambi i lati + barra asse
  for (const sz of [-0.24, 0.24]) {
    b.strut('met', -0.68, 0.10, sz,  0.68, 0.72, sz, 0.020, 5, null, COL.argento);
    b.strut('met',  0.68, 0.10, sz, -0.68, 0.72, sz, 0.020, 5, null, COL.argento);
    b.cyl('met', 0.018, 0.018, 1.92, 6, 0, 0.74, sz * 1.15, 0, 0, Math.PI / 2, null, COL.giallo); // longherone giallo
  }
  // Materassino arancio 118 con testata leggermente rialzata + cuscino + 2 cinture nere + spondine laterali!
  b.box('attr', 1.38, 0.08, 0.52, -0.22, 0.79, 0, 0, 0, 0, UV.neutro, COL.arancio);
  b.box('attr', 0.52, 0.08, 0.52,  0.68, 0.87, 0, 0, 0, 0.30, UV.neutro, COL.arancio);
  if (d >= 1) {
    for (const cx of [-0.45, 0.12]) b.box('gomma', 0.06, 0.09, 0.54, cx, 0.80, 0);
    for (const sz of [-0.29, 0.29]) {
      b.cyl('met', 0.012, 0.012, 0.96, 5, -0.05, 0.92, sz, 0, 0, Math.PI / 2, null, COL.giallo);
      b.cyl('met', 0.012, 0.012, 0.18, 5, -0.45, 0.83, sz, 0, 0, 0, null, COL.giallo);
      b.cyl('met', 0.012, 0.012, 0.18, 5,  0.35, 0.83, sz, 0, 0, 0, null, COL.giallo);
    }
  }
  g.add(b.buildMesh('barella'));
  return g;
}

// 2. MANICHETTA ARROTOLATA (0.48 x 0.48 x 0.14 m, rotolo in tela bianca/crema con raccordi UNI in ottone!)
function creaManichettaArrotolata(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const s = d === 2 ? 16 : (d === 1 ? 10 : 6);
  // Rotolo doppio avvolto appoggiato in verticale su y = 0 + foro centrale + 2 raccordi UNI in ottone!
  b.cyl('attr', 0.23, 0.23, 0.11, s, 0, 0.23, 0, 0, Math.PI / 2, 0, UV.tela, COL.bianco);
  if (d >= 1) {
    b.cyl('gomma', 0.07, 0.07, 0.116, Math.min(10, s), 0, 0.23, 0, 0, Math.PI / 2, 0);
    b.cyl('met', 0.045, 0.045, 0.09, 8, 0.20, 0.36, 0, 0, 0, -0.5, null, COL.ottone);
    b.cyl('met', 0.055, 0.055, 0.03, 8, 0.22, 0.40, 0, 0, 0, -0.5, null, COL.ottone);
    b.box('attr', 0.48, 0.025, 0.125, 0, 0.23, 0, 0, 0, 0, UV.neutro, COL.rosso); // cinghia chiusura rossa
  }
  g.add(b.buildMesh('manichetta_arrotolata'));
  return g;
}

// 3. MANICHETTA STESA (6.0 x 0.25 x 0.09 m, tubazione ondulata a terra con raccordi UNI alle due estremità!)
function creaManichettaStesa(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const pts = [
    [-2.95, 0.038, 0.0], [-1.8, 0.038, 0.18], [-0.5, 0.038, -0.14],
    [0.9, 0.038, 0.16], [2.1, 0.038, -0.10], [2.95, 0.038, 0.0]
  ];
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2])));
  const geo = new THREE.TubeGeometry(curve, d === 2 ? 22 : (d === 1 ? 12 : 6), 0.038, d === 2 ? 8 : 5, false);
  b.add(geo, 'attr', UV.tela, COL.bianco);
  // Raccordi metallici UNI in ottone alle due estremità
  for (const ex of [-2.96, 2.96]) {
    b.cyl('met', 0.048, 0.048, 0.10, 8, ex, 0.048, 0, 0, 0, Math.PI / 2, null, COL.ottone);
  }
  g.add(b.buildMesh('manichetta_stesa'));
  return g;
}

// 4. LANCIA ANTINCENDIO (0.62 x 0.14 x 0.24 m, corpo alluminio/rosso, ugello regolabile, impugnatura pistola, valvola leva)
function creaLancia(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const s = d === 2 ? 12 : 6;
  b.cyl('met', 0.036, 0.042, 0.10, s, -0.24, 0.12, 0, 0, 0, Math.PI / 2, null, COL.ottone); // raccordo UNI
  b.cyl('attr', 0.038, 0.038, 0.28, s, -0.04, 0.12, 0, 0, 0, Math.PI / 2, UV.neutro, COL.rosso); // corpo lancia
  b.cyl('gomma', 0.056, 0.044, 0.14, s,  0.18, 0.12, 0, 0, 0, Math.PI / 2); // testa regolatrice frazionamento
  if (d >= 1) {
    b.box('gomma', 0.05, 0.12, 0.04, -0.02, 0.06, 0, 0, 0, -0.22); // impugnatura a pistola appoggiata a y = 0
    b.box('met', 0.14, 0.03, 0.08, -0.06, 0.19, 0, 0, 0, 0.35, null, COL.argento); // leva apertura acqua
  }
  g.add(b.buildMesh('lancia'));
  return g;
}

// 5. ESTINTORE (0.20 x 0.20 x 0.58 m, bombola rossa con base gomma, valvola ottone, manometro, leva e tubo erogatore!)
function creaEstintore(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const s = d === 2 ? 14 : (d === 1 ? 10 : 6);
  b.cyl('gomma', 0.084, 0.088, 0.04, s, 0, 0.02, 0);
  b.cyl('attr', 0.082, 0.082, 0.36, s, 0, 0.22, 0, 0, 0, 0, UV.neutro, COL.rosso);
  b.cyl('attr', 0.032, 0.082, 0.06, s, 0, 0.43, 0, 0, 0, 0, UV.neutro, COL.rosso);
  b.cyl('met', 0.024, 0.028, 0.06, 8, 0, 0.49, 0, 0, 0, 0, null, COL.ottone);
  if (d >= 1) {
    // Leva erogazione + maniglia + tubo nero laterale con ugello conico!
    b.box('gomma', 0.12, 0.018, 0.024, -0.06, 0.53, 0, 0, 0, -0.22);
    b.box('met', 0.11, 0.016, 0.022, -0.055, 0.49, 0, 0, 0, 0.1, null, COL.argento);
    b.strut('gomma', 0.02, 0.49, 0, 0.10, 0.42, 0, 0.012, 5);
    b.strut('gomma', 0.10, 0.42, 0, 0.10, 0.12, 0, 0.012, 5);
    b.cyl('gomma', 0.026, 0.016, 0.09, 8, 0.10, 0.10, 0);
    // Etichetta bianca frontale
    b.cyl('attr', 0.084, 0.084, 0.14, s, 0, 0.24, 0, 0, 0, 0, UV.neutro, COL.bianco);
  }
  g.add(b.buildMesh('estintore'));
  return g;
}

// 6. CONO STRADALE (0.36 x 0.36 x 0.72 m, base pesante nera, cono arancio fluo con 2 bande bianche rifrangenti!)
function creaCono(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const s = d === 2 ? 14 : (d === 1 ? 10 : 6);
  b.box('gomma', 0.36, 0.045, 0.36, 0, 0.0225, 0);
  b.cyl('attr', 0.036, 0.145, 0.66, s, 0, 0.375, 0, 0, 0, 0, UV.neutro, COL.arancio);
  if (d >= 1) {
    // 2 Fasce bianche rifrangenti vere attorno al cono
    b.cyl('attr', 0.072, 0.092, 0.11, s, 0, 0.46, 0, 0, 0, 0, UV.neutro, COL.bianco);
    b.cyl('attr', 0.104, 0.122, 0.10, s, 0, 0.26, 0, 0, 0, 0, UV.neutro, COL.bianco);
  }
  g.add(b.buildMesh('cono'));
  return g;
}

// 7. TRANSENNA STRADALE (2.0 x 0.54 x 1.08 m, telaio tubolare zincato + tavola rifrangente a bande bianco/rosse!)
function creaTransenna(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  // Due gambe a cavalletto + traverse orizzontali + pannello superiore a bande bianco/rosse!
  for (const sx of [-0.88, 0.88]) {
    b.box('met', 0.045, 0.04, 0.54, sx, 0.02, 0, 0, 0, 0, null, COL.argento);
    b.cyl('met', 0.022, 0.022, 1.04, 8, sx, 0.54, 0, 0, 0, 0, null, COL.argento);
  }
  b.cyl('met', 0.022, 0.022, 1.80, 8, 0, 1.05, 0, 0, 0, Math.PI / 2, null, COL.argento);
  b.cyl('met', 0.018, 0.018, 1.80, 8, 0, 0.24, 0, 0, 0, Math.PI / 2, null, COL.argento);
  b.box('attr', 1.86, 0.26, 0.04, 0, 0.82, 0, 0, 0, 0, UV.bande);
  if (d >= 1) {
    for (let x = -0.6; x <= 0.61; x += 0.30) b.cyl('met', 0.010, 0.010, 0.46, 6, x, 0.47, 0, 0, 0, 0, null, COL.argento);
  }
  g.add(b.buildMesh('transenna'));
  return g;
}

// 8. CESOIE IDRAULICHE DA ESTRICAZIONE VF (0.78 x 0.24 x 0.22 m, corpo rosso/giallo, doppie lame inox curve, impugnatura D!)
function creaCesoie(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const s = d === 2 ? 10 : 6;
  b.cyl('attr', 0.068, 0.062, 0.34, s, -0.08, 0.068, 0, 0, 0, Math.PI / 2, UV.neutro, COL.rosso);
  b.box('met', 0.10, 0.11, 0.14, 0.12, 0.068, 0, 0, 0, 0, null, COL.scuro);
  b.box('met', 0.26, 0.036, 0.07, 0.28, 0.068,  0.065, -0.34, 0, 0, null, COL.argento);
  b.box('met', 0.26, 0.036, 0.07, 0.28, 0.068, -0.065,  0.34, 0, 0, null, COL.argento);
  if (d >= 1) {
    b.strut('gomma', -0.04, 0.115, -0.11, -0.04, 0.185, 0, 0.015, 5);
    b.strut('gomma', -0.04, 0.115,  0.11, -0.04, 0.185, 0, 0.015, 5);
    b.cyl('attr', 0.024, 0.024, 0.14, 8, -0.32, 0.068, 0, 0, 0, Math.PI / 2, UV.neutro, COL.giallo);
  }
  g.add(b.buildMesh('cesoie'));
  return g;
}

// 9. BORSA MEDICA 118 (0.54 x 0.30 x 0.34 m, borsa rossa rigida con croce bianca, banda rifrangente gialla, tasche laterali e manico!)
function creaBorsaMedica(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  // Corpo principale con texture croce bianca + banda gialla + 2 tasche laterali + coperchio + maniglia + piedini gomma!
  b.box('attr', 0.44, 0.28, 0.26, 0, 0.15, 0, 0, 0, 0, UV.borsa);
  b.box('attr', 0.45, 0.045, 0.27, 0, 0.30, 0, 0, 0, 0, UV.neutro, COL.rosso);
  if (d >= 1) {
    // Tasche laterali + cerniere nere + maniglia superiore + 4 piedini appoggio
    for (const sx of [-0.25, 0.25]) b.box('attr', 0.06, 0.22, 0.22, sx, 0.14, 0, 0, 0, 0, UV.neutro, COL.rosso);
    b.box('gomma', 0.45, 0.016, 0.275, 0, 0.275, 0); // zip
    b.strut('gomma', -0.10, 0.32, 0, -0.08, 0.37, 0, 0.014, 5);
    b.strut('gomma',  0.10, 0.32, 0,  0.08, 0.37, 0, 0.014, 5);
    b.strut('gomma', -0.08, 0.37, 0,  0.08, 0.37, 0, 0.016, 5);
    for (const fx of [-0.18, 0.18]) for (const fz of [-0.10, 0.10]) b.box('gomma', 0.04, 0.015, 0.04, fx, 0.0075, fz);
  }
  g.add(b.buildMesh('borsa_medica'));
  return g;
}

export const MODELLI = {
  barella:               { crea: creaBarella,               larghezza: 1.96, profondita: 0.62, lunghezza: 1.96, altezza: 0.96 },
  manichetta_arrotolata: { crea: creaManichettaArrotolata,  larghezza: 0.48, profondita: 0.14, lunghezza: 0.48, altezza: 0.48 },
  manichetta_stesa:      { crea: creaManichettaStesa,       larghezza: 6.00, profondita: 0.36, lunghezza: 6.00, altezza: 0.10 },
  lancia:                { crea: creaLancia,                larghezza: 0.62, profondita: 0.12, lunghezza: 0.62, altezza: 0.22 },
  estintore:             { crea: creaEstintore,             larghezza: 0.22, profondita: 0.20, lunghezza: 0.22, altezza: 0.56 },
  cono:                  { crea: creaCono,                  larghezza: 0.36, profondita: 0.36, lunghezza: 0.36, altezza: 0.72 },
  transenna:             { crea: creaTransenna,             larghezza: 2.00, profondita: 0.54, lunghezza: 0.54, altezza: 1.08 },
  cesoie:                { crea: creaCesoie,                larghezza: 0.78, profondita: 0.24, lunghezza: 0.78, altezza: 0.22 },
  borsa_medica:          { crea: creaBorsaMedica,           larghezza: 0.56, profondita: 0.28, lunghezza: 0.56, altezza: 0.38 },
};
