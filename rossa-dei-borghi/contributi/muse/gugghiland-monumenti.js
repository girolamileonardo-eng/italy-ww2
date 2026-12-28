// Gugghiland — monumenti: castello, mura, porta, torre e tre grattacieli.
// Formato: MODELLI = { nome: { crea(qualita), larghezza, profondita, altezza } }
// qualita: 'alta' | 'media' | 'leggera'. Metri, Y in alto, base a y=0,
// centrato in x=0/z=0, fronte principale verso +Z. crea() ritorna un
// THREE.Group: niente luci, niente scene, niente marchi/stemmi/persone.
// Solo 5 materiali CONDIVISI per tutto il file (creati una volta sola):
// pietra rosa a blocchi, ardesia a scandole, vetro rosato con finestre
// accese (emissiveMap), legno/ferro, crema/oro. Tutti vertexColors: la
// tinta cambia per pezzo, le geometrie sono unite per materiale
// (mergeGeometries), quindi al massimo 5 mesh per modello.
// Texture canvas <=1024, ognuna sulla propria tela. In Node senza document
// i materiali nascono senza texture (fallback per gli harness di conteggio).
// UV in metri (coordinate locali del pezzo / dimensione della piastrella):
// blocchi, scandole e finestre restano coerenti su pezzi di ogni taglia.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DET = { alta: 2, media: 1, leggera: 0 };
const det = q => (q in DET ? DET[q] : 1);
const S = (q, a, m, l) => (det(q) === 2 ? a : det(q) === 0 ? l : m);

// Indici materiale.
const PIETRA = 0, ARDESIA = 1, VETRO = 2, LEGNO = 3, CREMA = 4;
// Dimensione in metri della piastrella texture [u, v] per materiale.
const TILE = [[4, 4], [3, 3], [6.4, 3.2], [2, 2], [4, 4]];

// Tinte per pezzo (moltiplicano texture e colore materiale bianco).
const T = {
  pietra: 0xffffff, pietraChiara: 0xf6e3e9, pietraScura: 0xd8a9b6, pietraMedia: 0xeccdd6,
  ardesia: 0xffffff, ardesiaChiara: 0xc9d4f2, ardesiaScura: 0x93a2c2,
  vetro: 0xffffff, vetroRosa: 0xffd9e8, vetroChiaro: 0xfff0f5,
  legno: 0xffffff, legnoChiaro: 0xe0b98e, ferro: 0x4a4a52, ferroChiaro: 0x8b8b96,
  crema: 0xfff6ea, bianco: 0xffffff, oro: 0xf4c34d, bandiera: 0xd94f70,
  verde: 0x5da85f, verdeScuro: 0x3e7d44, rosso: 0xe23b3b,
  grigio: 0x9aa3b2, scuro: 0x3a3f4a, rosa: 0xf2a7c0,
};

// RNG deterministico per le texture (stesso disegno a ogni caricamento).
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// Texture su canvas dedicato. Fuori dal browser restituisce null.
function texCanvas(w, h, disegna) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  disegna(c.getContext('2d', { willReadFrequently: true }), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Pietra rosa: blocchi sfalsati con giunti veri, mai intonaco liscio.
// Piastrella 4x4 m: 8 corsi da 0,5 m, blocchi da 1 m sfalsati di mezzo.
const texPietra = texCanvas(512, 512, (g, w, h) => {
  const r = rng(7101);
  g.fillStyle = '#b98a96'; g.fillRect(0, 0, w, h); // giunti
  const tinte = ['#e9b7c4', '#e2a7b8', '#efc3cf', '#dda0b2', '#e7b0bf', '#f0c9d3'];
  const bh = h / 8, bw = w / 4;
  for (let row = 0; row < 8; row++) {
    const off = (row % 2) * bw / 2;
    for (let col = -1; col < 5; col++) {
      const x = col * bw + off, y = row * bh;
      g.fillStyle = tinte[Math.floor(r() * tinte.length)];
      g.fillRect(x + 3, y + 3, bw - 6, bh - 6);
      g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(x + 3, y + 3, bw - 6, 5);
      g.fillStyle = 'rgba(90,40,55,0.22)'; g.fillRect(x + 3, y + bh - 9, bw - 6, 6);
      g.fillStyle = 'rgba(120,60,75,0.16)';
      for (let i = 0; i < 14; i++) g.fillRect(x + 6 + r() * (bw - 12), y + 6 + r() * (bh - 12), 3, 2);
    }
  }
});

// Ardesia: scandole sfalsate blu-violetto. Piastrella 3x3 m.
const texArdesia = texCanvas(512, 512, (g, w, h) => {
  const r = rng(7202);
  g.fillStyle = '#3d4763'; g.fillRect(0, 0, w, h);
  const tinte = ['#5b6b8c', '#52638a', '#66769c', '#4c5b80', '#5f6f96'];
  const rh = h / 10, sw = w / 6;
  for (let row = 0; row < 10; row++) {
    const off = (row % 2) * sw / 2;
    for (let col = -1; col < 7; col++) {
      const x = col * sw + off, y = row * rh;
      g.fillStyle = tinte[Math.floor(r() * tinte.length)];
      g.fillRect(x + 2, y, sw - 4, rh - 3);
      g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(x + 2, y, sw - 4, 4);
      g.fillStyle = 'rgba(10,14,28,0.4)'; g.fillRect(x + 2, y + rh - 9, sw - 4, 6);
      g.fillStyle = 'rgba(220,230,255,0.10)';
      for (let i = 0; i < 6; i++) g.fillRect(x + 5 + r() * (sw - 10), y + 5 + r() * (rh - 14), 4, 2);
    }
  }
});

// Vetro rosato: piastrella 6,4x3,2 m = 4 campate x 1 piano. Alcune finestre
// accese: stessa griglia disegnata calda nella emissiveMap.
const ACCESE = (() => { const r = rng(7303); return [0, 1, 2, 3].map(() => r() < 0.3); })();
const texVetro = texCanvas(1024, 512, (g, w, h) => {
  const bw = w / 4;
  g.fillStyle = '#e9c3d2'; g.fillRect(0, 0, w, h); // montanti/solai chiari
  for (let i = 0; i < 4; i++) {
    const x = i * bw + 30, y = 42, pw = bw - 60, ph = h - 96;
    const grad = g.createLinearGradient(x, y, x + pw, y + ph);
    if (ACCESE[i]) { grad.addColorStop(0, '#ffd9a0'); grad.addColorStop(1, '#f2a65e'); }
    else { grad.addColorStop(0, '#9a5f7c'); grad.addColorStop(0.55, '#7a4a63'); grad.addColorStop(1, '#5f3a52'); }
    g.fillStyle = grad; g.fillRect(x, y, pw, ph);
    g.fillStyle = 'rgba(255,255,255,0.20)';
    g.beginPath();
    g.moveTo(x + pw * 0.12, y + ph); g.lineTo(x + pw * 0.48, y);
    g.lineTo(x + pw * 0.72, y); g.lineTo(x + pw * 0.36, y + ph);
    g.closePath(); g.fill();
    g.fillStyle = '#e9c3d2'; g.fillRect(x + pw / 2 - 5, y, 10, ph); // montante centrale
    g.fillRect(x, y + ph * 0.62, pw, 9); // traverso
  }
});
const texVetroAcceso = texCanvas(1024, 512, (g, w, h) => {
  const bw = w / 4;
  g.fillStyle = '#000000'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) {
    if (!ACCESE[i]) continue;
    const x = i * bw + 30, y = 42, pw = bw - 60, ph = h - 96;
    const grad = g.createLinearGradient(x, y, x, y + ph);
    grad.addColorStop(0, '#ffc98a'); grad.addColorStop(1, '#ff9a4d');
    g.fillStyle = grad; g.fillRect(x, y, pw, ph);
  }
});

// Legno: assi verticali con venature e nodi. Piastrella 2x2 m.
const texLegno = texCanvas(512, 512, (g, w, h) => {
  const r = rng(7404);
  g.fillStyle = '#4e3421'; g.fillRect(0, 0, w, h);
  const tinte = ['#7a5230', '#835a34', '#6f4a2a', '#8a6138'];
  const pw = w / 8;
  for (let i = 0; i < 8; i++) {
    const x = i * pw;
    g.fillStyle = tinte[Math.floor(r() * tinte.length)];
    g.fillRect(x + 2, 0, pw - 4, h);
    g.strokeStyle = 'rgba(50,30,15,0.35)'; g.lineWidth = 2;
    for (let v = 0; v < 4; v++) {
      const vx = x + 8 + r() * (pw - 16);
      g.beginPath(); g.moveTo(vx, 0);
      for (let y = 0; y <= h; y += 64) g.lineTo(vx + Math.sin(y * 0.02 + v) * 3, y);
      g.stroke();
    }
    if (r() < 0.6) {
      const kx = x + pw / 2, ky = 60 + r() * (h - 120);
      g.fillStyle = '#54381f';
      g.beginPath(); g.arc(kx, ky, Math.max(4, 7), 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(50,30,15,0.5)';
      g.beginPath(); g.arc(kx, ky, Math.max(4, 12), 0, Math.PI * 2); g.stroke();
    }
  }
});

// Crema: intonaco fine quasi bianco, si tinge per pezzo (oro, verde, rosa...).
const texCrema = texCanvas(512, 512, (g, w, h) => {
  const r = rng(7505);
  g.fillStyle = '#fff8ee'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(210,190,170,0.14)' : 'rgba(255,255,255,0.25)';
    g.fillRect(r() * w, r() * h, 3, 2);
  }
  g.fillStyle = 'rgba(200,180,160,0.20)';
  for (let i = 0; i <= 4; i++) { g.fillRect(i * w / 4 - 1, 0, 2, h); g.fillRect(0, i * h / 4 - 1, w, 2); }
});

// I 5 materiali condivisi, creati una volta sola per tutto il file.
const MATS = [
  new THREE.MeshStandardMaterial({ color: 0xffffff, map: texPietra, vertexColors: true, roughness: 0.95, metalness: 0, envMapIntensity: 0.55 }),
  new THREE.MeshStandardMaterial({ color: 0xffffff, map: texArdesia, vertexColors: true, roughness: 0.9, metalness: 0, envMapIntensity: 0.6 }),
  new THREE.MeshStandardMaterial({
    color: 0xffffff, map: texVetro, vertexColors: true, roughness: 0.28, metalness: 0.15,
    emissive: texVetroAcceso ? 0xff9a4d : 0x000000, emissiveMap: texVetroAcceso,
    emissiveIntensity: 0.65, envMapIntensity: 0.9,
  }),
  new THREE.MeshStandardMaterial({ color: 0xffffff, map: texLegno, vertexColors: true, roughness: 0.85, metalness: 0, envMapIntensity: 0.5 }),
  new THREE.MeshStandardMaterial({ color: 0xffffff, map: texCrema, vertexColors: true, roughness: 0.8, metalness: 0, envMapIntensity: 0.6 }),
];

// Controllo argomenti: niente NaN nelle geometrie.
function chk(...vals) {
  for (const v of vals) if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('argomento non finito: ' + v);
}
const coloreCache = new Map();
function rgb(tinta) {
  if (!coloreCache.has(tinta)) coloreCache.set(tinta, new THREE.Color(tinta));
  return coloreCache.get(tinta);
}

// Costruttore: accumula geometrie per materiale e le unisce (max 5 mesh).
// push/pop applicano trasformazioni annidate (posizione + rotazioni).
// Ogni pezzo riceve tinta vertex-color e UV in metri.
class B {
  constructor() { this.parts = [[], [], [], [], []]; this.stack = [new THREE.Matrix4()]; }
  top() { return this.stack[this.stack.length - 1]; }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    chk(x, y, z, ry, rx, rz);
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz));
    m.setPosition(x, y, z);
    this.stack.push(new THREE.Matrix4().multiplyMatrices(this.top(), m));
  }
  pop() { this.stack.pop(); }
  // opt: tile [tu,tv] | modo 'pos' (UV da coordinate locali+off) |
  //      modo 'scala' (UV esistenti scalate us/vs, traslate voff)
  add(geo, k, tinta, opt = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const pos = g.getAttribute('position'), nor = g.getAttribute('normal'), uv = g.getAttribute('uv');
    const tile = opt.tile || TILE[k];
    if ((opt.modo || 'pos') === 'pos') {
      const off = opt.off || [0, 0, 0];
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i) + off[0], py = pos.getY(i) + off[1], pz = pos.getZ(i) + off[2];
        const ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i));
        let u, v;
        if (ax >= ay && ax >= az) { u = pz; v = py; }
        else if (ay >= az) { u = px; v = pz; }
        else { u = px; v = py; }
        uv.setXY(i, u / tile[0], v / tile[1]);
      }
    } else {
      const us = opt.us ?? 1, vs = opt.vs ?? 1, voff = opt.voff ?? 0;
      chk(us, vs, voff);
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * us, uv.getY(i) * vs + voff);
    }
    const c = rgb(tinta), colori = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { colori[i * 3] = c.r; colori[i * 3 + 1] = c.g; colori[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(colori, 3));
    g.applyMatrix4(this.top());
    this.parts[k].push(g);
  }
  box(k, tinta, w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, tile) {
    chk(w, h, d);
    this.push(x, y, z, ry, rx, rz);
    this.add(new THREE.BoxGeometry(Math.max(w, 0.01), Math.max(h, 0.01), Math.max(d, 0.01)), k, tinta,
      { off: [x, y, z], tile });
    this.pop();
  }
  cyl(k, tinta, rt, rb, h, segm, x = 0, y = 0, z = 0, opt = {}) {
    chk(rt, rb, h);
    const s = Math.max(3, Math.min(28, Math.round(segm)));
    const tile = opt.tile || TILE[k];
    this.push(x, y, z, opt.ry || 0, opt.rx || 0, opt.rz || 0);
    this.add(new THREE.CylinderGeometry(Math.max(rt, 0.01), Math.max(rb, 0.01), Math.max(h, 0.01), s, 1, !!opt.aperto), k, tinta,
      { modo: 'scala', us: Math.PI * (rt + rb) / tile[0], vs: h / tile[1], voff: (y - h / 2) / tile[1], tile });
    this.pop();
  }
  cono(k, tinta, r, h, segm, x = 0, y = 0, z = 0, opt = {}) {
    chk(r, h);
    const s = Math.max(3, Math.min(28, Math.round(segm)));
    const tile = opt.tile || TILE[k];
    this.push(x, y, z, opt.ry || 0, opt.rx || 0, opt.rz || 0);
    this.add(new THREE.ConeGeometry(Math.max(r, 0.01), Math.max(h, 0.01), s, 1, !!opt.aperto), k, tinta,
      { modo: 'scala', us: 2 * Math.PI * r / tile[0], vs: Math.hypot(r, h) / tile[1], voff: (y - h / 2) / tile[1], tile });
    this.pop();
  }
  sfera(k, tinta, r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, segm = 10) {
    chk(r, sx, sy, sz);
    const s = Math.max(5, Math.min(16, Math.round(segm)));
    const tile = TILE[k];
    this.push(x, y, z);
    this.add(new THREE.SphereGeometry(Math.max(r, 0.01), s, Math.max(4, Math.round(s * 0.7))).scale(sx, sy, sz), k, tinta,
      { modo: 'scala', us: 2 * Math.PI * r / tile[0], vs: Math.PI * r / tile[1], voff: y / tile[1] });
    this.pop();
  }
  toro(k, tinta, R, t, x = 0, y = 0, z = 0, opt = {}) {
    chk(R, t);
    const tub = Math.max(6, Math.min(28, Math.round(opt.tub || 18)));
    const rad = Math.max(3, Math.min(8, Math.round(opt.rad || 5)));
    const tile = TILE[k];
    this.push(x, y, z, opt.ry || 0, opt.rx || 0, opt.rz || 0);
    this.add(new THREE.TorusGeometry(R, t, rad, tub, opt.arco ?? Math.PI * 2), k, tinta,
      { modo: 'scala', us: 2 * Math.PI * R / tile[0], vs: 2 * Math.PI * t / tile[1] });
    this.pop();
  }
  // Prisma a due falde: colmo lungo Z, base a y, fronte triangolare +Z.
  tetto2(k, tinta, w, h, d, x = 0, y = 0, z = 0, ry = 0) {
    chk(w, h, d);
    const f = new THREE.Shape();
    f.moveTo(-w / 2, 0); f.lineTo(w / 2, 0); f.lineTo(0, h); f.closePath();
    this.estrudi(k, tinta, f, d, x, y, z, ry, 1);
  }
  estrudi(k, tinta, forma, prof, x = 0, y = 0, z = 0, ry = 0, curveSeg = 8, tile, rx = 0, rz = 0) {
    chk(prof);
    const g = new THREE.ExtrudeGeometry(forma, { depth: Math.max(prof, 0.01), bevelEnabled: false, curveSegments: Math.max(1, curveSeg) });
    g.translate(0, 0, -prof / 2);
    this.push(x, y, z, ry, rx, rz);
    this.add(g, k, tinta, { off: [0, y, 0], tile });
    this.pop();
  }
  piano(k, tinta, forma, x = 0, y = 0, z = 0, ry = 0, curveSeg = 8, tile) {
    const g = new THREE.ShapeGeometry(forma, Math.max(1, curveSeg));
    this.push(x, y, z, ry);
    this.add(g, k, tinta, { off: [0, y, 0], tile });
    this.pop();
  }
  build() {
    const gruppo = new THREE.Group();
    for (let k = 0; k < 5; k++) {
      if (!this.parts[k].length) continue;
      const mesh = new THREE.Mesh(mergeGeometries(this.parts[k], false), MATS[k]);
      mesh.castShadow = true; mesh.receiveShadow = true;
      gruppo.add(mesh);
    }
    return gruppo;
  }
}

// Forma ad arco: rettangolo con semicerchio in cima, base a y=0.
function formaArco(w, h) {
  chk(w, h);
  const r = w / 2, cy = Math.max(h - r, 0.01);
  const f = new THREE.Shape();
  f.moveTo(-r, 0); f.lineTo(-r, cy);
  f.absarc(0, cy, Math.max(r, 0.01), Math.PI, 0, true);
  f.lineTo(r, 0); f.closePath();
  return f;
}

// Finestra ad arco: cornice in rilievo, vetro, davanzale, montanti.
// (x,y,z) base sulla superficie, ry orienta la normale uscente (0 = +Z).
function finestraArco(b, q, x, y, z, ry = 0, w = 1.3, h = 2.4, semplice = false, incasso = 0) {
  const d = det(q), cs = S(q, 5, 3, 3);
  b.push(x, y, z, ry);
  if (d === 1) b.piano(CREMA, T.crema, formaArco(w + 0.38, h + 0.2), 0, -0.06, 0.06 - incasso, 0, cs);
  else b.estrudi(CREMA, T.crema, formaArco(w + 0.38, h + 0.2), 0.18, 0, -0.06, 0.03 - incasso, 0, cs);
  b.piano(VETRO, T.vetroRosa, formaArco(w, h), 0, 0, 0.14 - incasso, 0, cs, [1.7, 1.7]);
  b.box(CREMA, T.bianco, w + 0.62, 0.18, 0.44, 0, -0.1, 0.12 - incasso);
  if ((d === 2 && !semplice) || (d === 1 && !semplice)) {
    b.box(LEGNO, T.ferro, 0.09, h - 0.15, 0.06, 0, h / 2, 0.18 - incasso);
    if (d === 2 && !semplice) {
      b.box(LEGNO, T.ferro, w - 0.1, 0.09, 0.06, 0, h * 0.55, 0.18 - incasso);
      b.box(CREMA, T.bianco, 0.34, 0.58, 0.26, 0, h + 0.12, 0.08 - incasso); // chiave d'arco
    }
  }
  b.pop();
}

// Feritoia: fessura scura con cornice. (x,y,z) centro sulla superficie.
function feritoia(b, q, x, y, z, ry = 0) {
  const d = det(q);
  b.push(x, y, z, ry);
  if (d === 1) b.box(CREMA, T.pietraChiara, 0.74, 1.42, 0.1, 0, 0, 0.01);
  b.box(LEGNO, T.ferro, 0.3, 1.15, 0.12, 0, 0, 0.03);
  if (d === 2) {
    b.box(CREMA, T.pietraChiara, 0.16, 1.4, 0.16, -0.29, 0, 0.03);
    b.box(CREMA, T.pietraChiara, 0.16, 1.4, 0.16, 0.29, 0, 0.03);
  }
  b.pop();
}

// Merli in linea da (x1,z1) a (x2,z2), base a y, passo regolare ancorato
// agli estremi: i centri cadono a mezzo passo dai bordi, cosi' moduli
// affiancati combaciano senza fessure e con lo stesso ritmo.
function merliLinea(b, x1, z1, x2, z2, y, passo = 2, w = 1.05, h = 0.9, prof = 0.62, tinta = T.pietra) {
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
  const n = Math.max(1, Math.round(len / passo));
  const ry = Math.atan2(-dz, dx);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    b.box(PIETRA, tinta, w, h, prof, x1 + dx * t, y + h / 2, z1 + dz * t, ry);
  }
  return n;
}

// Merli ad anello attorno a una torre.
function merliAnello(b, cx, cz, r, y, n, h = 0.85, prof = 0.55, tinta = T.pietra) {
  const w = Math.min(1.15, (2 * Math.PI * r / n) * 0.58);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    b.box(PIETRA, tinta, w, h, prof, cx + Math.cos(a) * r, y + h / 2, cz + Math.sin(a) * r, -a - Math.PI / 2);
  }
}

// Contrafforte a gradoni: (x,z) sul filo del muro, +Z locale verso fuori.
function contrafforte(b, q, x, z, ry, h, prof = 1.0, larg = 1.6) {
  const livelli = S(q, 3, 2, 1);
  b.push(x, 0, z, ry);
  for (let i = 0; i < livelli; i++) {
    const lh = h * (1 - i * 0.24), lp = prof * (1 - i * 0.3);
    b.box(PIETRA, i % 2 ? T.pietraMedia : T.pietra, larg, lh, lp + 0.15, 0, lh / 2, lp / 2 - 0.08);
  }
  if (det(q) === 2) b.box(CREMA, T.pietraChiara, larg + 0.18, 0.22, prof * 0.62, 0, h + 0.08, prof * 0.28, 0, -0.32);
  b.pop();
}

// Bandiera senza stemmi su asta con sfera dorata. Base asta a y, cima a y+h.
function bandiera(b, q, x, y, z, h = 4, dir = 1, w = 2.2) {
  const d = det(q);
  b.cyl(LEGNO, T.ferro, 0.055, 0.07, h, 6, x, y + h / 2, z, { aperto: true });
  if (d > 0) b.sfera(CREMA, T.oro, 0.16, x, y + h - 0.17, z, 1, 1, 1, S(q, 7, 6, 6));
  b.box(CREMA, T.bandiera, w, 1.15, 0.07, x + dir * (w / 2 + 0.07), y + h - 0.82, z, 0, 0, dir * -0.05);
  if (d > 0) b.box(CREMA, T.bianco, w, 0.34, 0.09, x + dir * (w / 2 + 0.07), y + h - 0.82, z, 0, 0, dir * -0.05);
}

// Lanterna da parete: mensola, cappello ardesia, vetro caldo.
function lanterna(b, q, x, y, z, ry = 0, s = 1) {
  const d = det(q);
  b.push(x, y, z, ry);
  b.box(LEGNO, T.ferro, 0.1 * s, 0.1 * s, 0.85 * s, 0, 0.55 * s, 0.38 * s);
  b.cono(ARDESIA, T.ardesia, 0.44 * s, 0.36 * s, S(q, 8, 7, 6), 0, 0.32 * s, 0.72 * s);
  b.box(VETRO, T.vetroChiaro, 0.42 * s, 0.56 * s, 0.42 * s, 0, -0.12 * s, 0.72 * s);
  if (d === 2) b.box(CREMA, T.oro, 0.16 * s, 0.16 * s, 0.16 * s, 0, 0.58 * s, 0.72 * s);
  b.pop();
}

// Torre con cono ardesia, sfera dorata e finestre ad arco sul lato `ang`
// (direzione uscente: offset (sin,cos), ry=ang). Ritorna la quota apice cono.
function torreCono(b, q, x, z, r, yBase, yCorpo, hCono, opt = {}) {
  const d = det(q), segm = opt.segm || S(q, 16, 9, 8);
  const ang = opt.ang ?? 0;
  if (d > 0) b.cyl(PIETRA, T.pietraScura, r * 1.02, r * 1.14, 2.4, segm, x, yBase + 1.2, z, { aperto: true });
  b.cyl(PIETRA, T.pietra, r, r * 1.03, yCorpo - yBase, segm, x, (yBase + yCorpo) / 2, z, { aperto: true });
  if (d > 0) {
    const nCornici = opt.cornici ?? (d === 2 ? 2 : 1);
    for (let i = 1; i <= nCornici; i++) {
      const cy = yBase + (yCorpo - yBase) * i / (nCornici + 0.6);
      b.cyl(CREMA, T.pietraChiara, r * 1.07, r * 1.07, 0.42, segm, x, cy, z, { aperto: true });
    }
  }
  b.cyl(CREMA, T.crema, r * 1.1, r * 1.05, 0.55, segm, x, yCorpo + 0.27, z, { aperto: d === 0 });
  if (opt.merli && d > 0) merliAnello(b, x, z, r * 1.02, yCorpo + 0.55, opt.merliN || S(q, 10, 7, 8), 0.8, 0.5);
  const yCono = yCorpo + (opt.merli && d > 0 ? 0.55 : 0.5);
  b.cono(ARDESIA, T.ardesia, r * 1.16, hCono, segm, x, yCono + hCono / 2, z);
  const apice = yCono + hCono;
  if (d > 0) b.sfera(CREMA, T.oro, Math.min(0.42, r * 0.11), x, apice + 0.12, z, 1, 1, 1, S(q, 7, 6, 6));
  if (opt.bandieraH) bandiera(b, q, x, apice - 1.6, z, opt.bandieraH, opt.dir ?? 1, opt.bandieraW ?? 2.1);
  if (d > 0 && opt.finestre) {
    const nf = d === 2 ? opt.finestre : Math.max(1, opt.finestre - 1);
    for (let i = 0; i < nf; i++) {
      const fy = yBase + (yCorpo - yBase) * (0.3 + 0.62 * (nf === 1 ? 0.5 : i / (nf - 1))) - 1.1;
      const a = ang + (i % 2 ? 0.5 : -0.15);
      finestraArco(b, q, x + Math.sin(a) * (r + 0.02), fy, z + Math.cos(a) * (r + 0.02), a, 1.05, 2.0, true);
    }
  }
  return apice;
}

// ---------------------------------------------------------------- CASTELLO
// 62x58 h72: piattaforma e scalinata frontale, corpo 30x26, cortile con
// mura basse e torrette d'angolo, 7 torri (4 d'angolo, centrale, 2 laterali).
function creaCastello(q) {
  const b = new B(), d = det(q);
  // Piattaforma e scalinata frontale (+Z, dentro l'impronta).
  b.box(PIETRA, T.pietraScura, 62, 2.2, 58, 0, 1.1, 0);
  if (d > 0) b.box(CREMA, T.pietraChiara, 60.6, 0.42, 56.6, 0, 2.32, 0);
  const nGradini = S(q, 6, 4, 2);
  for (let i = 0; i < nGradini; i++) {
    const t = i / nGradini;
    b.box(CREMA, i % 2 ? T.pietraChiara : T.crema, 11, 2.2 * (1 - t) + 0.2, 1.15, 0, (2.2 * (1 - t) + 0.2) / 2, 28.4 - i * 1.12);
  }
  if (d > 0) for (const s of [-1, 1]) { // guance scalinata + lanterne
    if (d === 2) b.box(PIETRA, T.pietra, 0.8, 1.0, 6.6, s * 5.9, 1.5, 25.2, 0, 0.24);
    lanterna(b, q, s * 6.6, 3.4, 27.6, 0, 1.1);
    b.cyl(PIETRA, T.pietraMedia, 0.22, 0.3, 2.6, S(q, 10, 8, 6), s * 6.6, 1.3, 27.6, { aperto: true });
  }
  // Mura di cortile basse (fronte con varco centrale per la scalinata).
  const yMuro = 2.2, hMuro = 3.1;
  const muro = (w, dep, x, z) => {
    b.box(PIETRA, T.pietra, w, hMuro, dep, x, yMuro + hMuro / 2, z);
    if (d === 2) b.box(CREMA, T.pietraChiara, w === dep ? w + 0.35 : w, 0.32, dep === w ? dep + 0.35 : dep + 0.35, x, yMuro + hMuro + 0.14, z);
  };
  muro(57.6, 1.25, 0, -27.7);                    // retro
  muro(1.25, 54.2, -29.7, 0); muro(1.25, 54.2, 29.7, 0); // fianchi
  muro(22.6, 1.25, -17.5, 27.7); muro(22.6, 1.25, 17.5, 27.7); // fronte, varco 12,4
  if (d > 0) {
    const passo = d === 2 ? 2.8 : 3.6, yMerli = yMuro + hMuro + 0.3;
    merliLinea(b, -28.4, -27.7, 28.4, -27.7, yMerli, passo, 1.0, 0.85, 0.6);
    merliLinea(b, -29.7, -26.4, -29.7, 26.4, yMerli, passo, 1.0, 0.85, 0.6);
    merliLinea(b, 29.7, -26.4, 29.7, 26.4, yMerli, passo, 1.0, 0.85, 0.6);
    merliLinea(b, -28.4, 27.7, -6.6, 27.7, yMerli, passo, 1.0, 0.85, 0.6);
    merliLinea(b, 6.6, 27.7, 28.4, 27.7, yMerli, passo, 1.0, 0.85, 0.6);
  }
  // Torrette agli angoli della piattaforma.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    if (d === 0) {
      b.cyl(PIETRA, T.pietra, 2.6, 2.8, 8.6, 6, sx * 27.8, 2.2 + 4.3, sz * 25.7, { aperto: true });
      b.cono(ARDESIA, T.ardesia, 3.1, 4.2, 6, sx * 27.8, 10.8 + 2.1, sz * 25.7, { aperto: true });
    } else {
      torreCono(b, q, sx * 27.6, sz * 25.6, 2.6, 2.2, 10.6, 4.4,
        { ang: Math.atan2(sx, sz), finestre: 1, merli: d === 2, merliN: 8, segm: S(q, 12, 8, 8), cornici: 1 });
    }
  }
  // Corpo centrale 30x26 (fronte z=10, retro z=-16), base sulla piattaforma.
  b.box(PIETRA, T.pietra, 30, 31.8, 26, 0, 2.2 + 15.9, -3);
  if (d > 0) b.box(PIETRA, T.pietraScura, 30.9, 2.0, 26.9, 0, 3.2, -3); // zoccolo
  for (const cy of (d === 0 ? [34] : d === 1 ? [11, 19, 34] : [11, 19, 27, 34])) // cornici marcapiano in rilievo
    b.box(CREMA, T.pietraChiara, 30.85, 0.55, 26.85, 0, cy, -3);
  if (d === 2) { // dentelli sotto la cornice alta, fronte e fianchi
    for (let x = -14.2; x <= 14.21; x += 1.8) b.box(CREMA, T.crema, 0.5, 0.55, 0.5, x, 33.35, 10.25);
    for (const sx of [-1, 1]) for (const sz of [10]) // bugnato angoli frontali
      for (let i = 0; i < 11; i++)
        b.box(CREMA, i % 2 ? T.pietraChiara : T.pietraMedia, 1.5, 1.05, 1.5, sx * 14.85, 4.8 + i * 2.72, sz + (sz > 0 ? -0.15 : 0.15));
  }
  // Tetto a due falde, abbaini sulle falde, camino.
  b.tetto2(ARDESIA, T.ardesia, 31.2, 7.2, 27.2, 0, 34.2, -3);
  if (d > 0) {
    const abbaini = [-10.5, 3.5];
    for (const s of [-1, 1]) for (const az of abbaini) {
      b.push(s * 10.6, 35.6, az, s * Math.PI / 2);
      b.box(PIETRA, T.pietraMedia, 2.3, 2.7, 2.1, 0, 1.35, 0);
      b.tetto2(ARDESIA, T.ardesiaScura, 2.8, 1.5, 2.5, 0, 2.7, 0);
      finestraArco(b, q, 0, 0.55, 1.06, 0, 1.0, 1.8, true);
      b.pop();
    }
    b.box(PIETRA, T.pietraMedia, 1.7, 4.6, 1.7, 6.2, 41.4, -9.5); // camino
    b.box(CREMA, T.crema, 2.1, 0.4, 2.1, 6.2, 43.8, -9.5);
    if (d === 2) for (const dx of [-0.42, 0.42])
      b.cyl(CREMA, T.rosa, 0.3, 0.36, 0.9, 9, 6.2 + dx, 44.4, -9.5, { aperto: true });
  }
  // Torri: 4 agli angoli del corpo (R4,6), 2 laterali, centrale alta (R6,5).
  const torriAngolo = [
    [-15, 10, 43, 9.5, -0.7], [15, 10, 46, 10, 0.7],
    [-15, -16, 40, 9, -2.4], [15, -16, 49, 10.5, 2.4],
  ];
  for (const [tx, tz, yCorpo, hCono, ang] of torriAngolo) {
    if (d === 0) {
      b.cyl(PIETRA, T.pietra, 4.6, 4.8, yCorpo - 2.2, 8, tx, (2.2 + yCorpo) / 2, tz, { aperto: true });
      b.cono(ARDESIA, T.ardesia, 5.3, hCono, 8, tx, yCorpo + hCono / 2, tz, { aperto: true });
    } else {
      torreCono(b, q, tx, tz, 4.6, 2.2, yCorpo, hCono,
        { ang, finestre: d === 2 ? 3 : 2, merli: true, bandieraH: tz > 0 ? 4.6 : 0, dir: Math.sign(tx) });
    }
  }
  for (const s of [-1, 1]) { // laterali nel cortile
    const yCorpo = s < 0 ? 37 : 41;
    if (d === 0) {
      b.cyl(PIETRA, T.pietra, 3.8, 4.0, yCorpo - 2.2, 6, s * 21.5, (2.2 + yCorpo) / 2, -3, { aperto: true });
      b.cono(ARDESIA, T.ardesia, 4.4, 8.5, 6, s * 21.5, yCorpo + 4.25, -3, { aperto: true });
    } else {
      torreCono(b, q, s * 21.5, -3, 3.8, 2.2, yCorpo, 8.5,
        { ang: s * Math.PI / 2, finestre: 2, merli: d === 2, bandieraH: 4.2, dir: s, cornici: 1 });
    }
  }
  // Centrale: cono apice a 68, bandiera con cima a 72 esatti.
  if (d === 0) {
    b.cyl(PIETRA, T.pietra, 6.5, 6.7, 53.8, 8, 0, 2.2 + 26.9, -3, { aperto: true });
    b.cono(ARDESIA, T.ardesia, 7.4, 12, 8, 0, 56 + 6, -3, { aperto: true });
    bandiera(b, q, 0, 66.5, -3, 5.5, 1, 2.6);
  } else {
    torreCono(b, q, 0, -3, 6.5, 18, 55.5, 12,
      { ang: 0, finestre: d === 2 ? 3 : 2, merli: true, bandieraH: 5.55, dir: 1, bandieraW: 2.8 });
    // torreCono: cono da 56, apice 68; asta da 66,4 -> cima 71,9; la sfera
    // dorata sull'apice resta sotto i 72 dichiarati.
  }
  // Portone ad arco in legno con ferri e borchie, fronte centrale.
  if (d === 0) {
    b.box(LEGNO, T.legno, 3.6, 5.6, 0.35, 0, 2.2 + 2.8, 10.15);
  } else {
    b.push(0, 2.2, 10);
    b.estrudi(CREMA, T.pietraChiara, formaArco(4.5, 6.3), 0.5, 0, 0, 0.12, 0, S(q, 9, 6, 5));
    b.estrudi(LEGNO, T.legno, formaArco(3.7, 5.7), 0.3, 0, 0, 0.3, 0, S(q, 9, 6, 5));
    b.box(LEGNO, T.ferro, 0.12, 5.0, 0.1, 0, 2.5, 0.5);
    for (const by of [1.1, 2.7, 4.3]) b.box(LEGNO, T.ferro, 3.5, 0.3, 0.1, 0, by, 0.5);
    if (d === 2) {
      for (const bx of [-1.1, 1.1]) for (const by of [1.1, 2.7, 4.3])
        b.cyl(CREMA, T.oro, 0.11, 0.11, 0.12, 6, bx, by, 0.58, { rx: Math.PI / 2, aperto: true });
      for (let i = 0; i < 7; i++) { // conci radiali dell'arco
        const a = Math.PI * (0.08 + 0.84 * i / 6);
        b.box(CREMA, i % 2 ? T.crema : T.pietraMedia, 0.72, 1.05, 0.42,
          Math.cos(a) * 2.62, 4.05 + Math.sin(a) * 2.62, 0.34, 0, 0, a - Math.PI / 2);
      }
    }
    lanterna(b, q, -3.3, 4.6, 0.1, 0, 1.3); lanterna(b, q, 3.3, 4.6, 0.1, 0, 1.3);
    b.pop();
  }
  // Balcone frontale con balaustra al piano della cornice y=19.
  if (d === 0) {
    b.box(CREMA, T.crema, 8, 1.3, 2.3, 0, 19.4, 11.1);
  } else {
    b.push(0, 19, 10);
    b.box(CREMA, T.pietraChiara, 8.4, 0.42, 2.5, 0, 0.1, 1.2);
    for (const mx of (d === 2 ? [-3.4, -1.15, 1.15, 3.4] : [-2.6, 2.6])) b.box(PIETRA, T.pietraMedia, 0.55, 1.15, 1.7, mx, -0.75, 0.8);
    const nBal = d === 2 ? 11 : 7;
    for (let i = 0; i <= nBal; i++)
      b.cyl(CREMA, T.bianco, 0.085, 0.11, 1.05, 6, -3.9 + 7.8 * i / nBal, 0.85, 2.32, { aperto: true });
    for (const s of [-1, 1]) for (let i = 1; i <= 3; i++)
      b.cyl(CREMA, T.bianco, 0.085, 0.11, 1.05, 6, s * 4.05, 0.85, 2.32 - i * 0.62, { aperto: true });
    b.box(CREMA, T.crema, 8.4, 0.18, 0.3, 0, 1.45, 2.32);
    b.box(CREMA, T.crema, 0.3, 0.18, 2.5, -4.05, 1.45, 1.2);
    b.box(CREMA, T.crema, 0.3, 0.18, 2.5, 4.05, 1.45, 1.2);
    finestraArco(b, q, 0, 0.3, 0.02, 0, 1.9, 3.6); // porta-finestra del balcone
    b.pop();
  }
  if (d > 0) {
    // Finestre ad arco: fronte, fianchi, retro.
    const piani = d === 2 ? [5.2, 13.2, 21.2, 28.6] : [5.2, 13.2, 21.2];
    for (const py of piani) {
      for (const wx of [-10.5, -5.4, 5.4, 10.5])
        finestraArco(b, q, wx, py, 10, 0, 1.45, 2.7, d === 1 || py > 20);
      if (py > 20) finestraArco(b, q, 0, py, 10, 0, 1.45, 2.7, true);
      for (const s of [-1, 1]) for (const wz of [-9, 3])
        finestraArco(b, q, s * 15, py, wz, s * Math.PI / 2, 1.35, 2.6, true);
      for (const wx of (d === 2 ? [-10.5, -3.5, 3.5, 10.5] : [-7.5, 7.5]))
        finestraArco(b, q, wx, py, -16, Math.PI, 1.35, 2.6, true);
    }
    // Contrafforti fronte e fianchi, merli sul cornicione frontale.
    for (const cx of [-13.2, 13.2]) contrafforte(b, q, cx, 10, 0, 13, 1.5, 1.9);
    for (const s of [-1, 1]) for (const cz of [-12.5, 6.5])
      contrafforte(b, q, s * 15, cz, s * Math.PI / 2, 11, 1.4, 1.8);
    merliLinea(b, -14.2, 10.1, 14.2, 10.1, 34.3, d === 2 ? 2.4 : 4.5, 1.0, 0.9, 0.6);
    // Cortile: lastre, alberelli, siepi, lanterne sulle mura.
    if (d === 2) {
      for (let x = -20; x <= 20.1; x += 5) b.box(CREMA, T.pietraChiara, 3.5, 0.14, 9, x, 2.6, 19.5);
      for (const [ax, az] of [[-24, 18], [24, 18]]) {
        b.cyl(LEGNO, T.legno, 0.16, 0.24, 2.2, 7, ax, 3.6, az, { aperto: true });
        b.sfera(CREMA, T.verde, 1.55, ax, 6.2, az, 1, 1.08, 1, 8);
        b.sfera(CREMA, T.verdeScuro, 1.05, ax + 0.95, 5.4, az + 0.3, 1, 1, 1, 7);
        b.box(CREMA, T.crema, 2.0, 0.65, 2.0, ax, 2.85, az);
      }
      for (const lx of [-21, -10.5, 10.5, 21]) lanterna(b, q, lx, 6.4, 26.9, Math.PI, 1.05);
      for (const sx of [-1, 1]) lanterna(b, q, sx * 28.9, 6.4, 0, -sx * Math.PI / 2, 1.05);
    } else {
      for (const [ax, az] of [[-24, 18], [24, 18]]) {
        b.cyl(LEGNO, T.legno, 0.16, 0.24, 2.2, 6, ax, 3.6, az, { aperto: true });
        b.sfera(CREMA, T.verde, 1.5, ax, 6.1, az, 1, 1.08, 1, 8);
        b.sfera(CREMA, T.verdeScuro, 1.0, ax + 0.9, 5.4, az + 0.3, 1, 1, 1, 7);
        b.box(CREMA, T.crema, 2.0, 0.65, 2.0, ax, 2.85, az);
      }
      for (const lx of [-21, -10.5, 10.5, 21]) lanterna(b, q, lx, 6.4, 26.9, Math.PI, 1.05);
    }
  }
  return b.build();
}

// ------------------------------------------------------------- PROFILO MURA
// Sezione comune di tratto e angolo, in coordinate locali: x lungo il muro
// (-L/2..L/2, facce terminali piatte), fronte +Z. Muro h10,2, cornice,
// cammino di ronda a y=11, parapetto fronte con merli fino a 12,9,
// parapetto retro piu' basso. Profondita' totale 3,6 (z da -1,8 a +1,8
// con i contrafforti). Merli a passo 2 ancorati ai bordi: in fila combaciano.
function profiloMura(b, q, L, contraffortiX, feritoieX, opt = {}) {
  const d = det(q);
  b.box(PIETRA, T.pietra, L, 10.2, 2.6, 0, 5.1, -0.25);           // muro
  b.box(PIETRA, T.pietraScura, L, 1.2, 3.15, 0, 0.6, -0.225);     // zoccolo
  b.box(CREMA, T.pietraChiara, L, 0.55, 3.35, 0, 10.48, -0.125);  // cornice
  b.box(CREMA, T.pietraMedia, L, 0.3, 2.7, 0, 10.85, -0.2);       // cammino di ronda
  b.box(PIETRA, T.pietra, L, 1.0, 0.65, 0, 11.5, 0.725);          // parapetto fronte
  b.box(PIETRA, T.pietraMedia, L, 0.85, 0.5, 0, 11.42, -1.55);    // parapetto retro
  merliLinea(b, -L / 2, 0.725, L / 2, 0.725, 12.0, 2, 1.05, 0.9, 0.65);
  if (d === 2 && opt.merliRetro !== false) merliLinea(b, -L / 2, -1.55, L / 2, -1.55, 11.85, 2, 0.95, 0.65, 0.5, T.pietraMedia);
  if (d > 0 && opt.copertine !== false) {
    // Copertine segmentate sul parapetto, allineate al passo dei merli.
    const nCop = Math.round(L / 2);
    for (let i = 0; i < nCop; i++)
      b.box(CREMA, T.crema, 1.88, 0.16, 0.82, -L / 2 + (i + 0.5) * (L / nCop), 12.06, 0.725);
  }
  if (d > 0) {
    // Dentelli sotto cornice (fronte; retro solo alta, passo largo).
    const passoD = d === 2 ? 1.1 : 2.0;
    for (let x = -L / 2 + passoD / 2; x < L / 2 - 0.3; x += passoD)
      b.box(CREMA, T.crema, 0.45, 0.52, 0.5, x, 9.92, 1.27);
    if (d === 2) for (let x = -L / 2 + 0.8; x < L / 2 - 0.3; x += 1.6)
      b.box(CREMA, T.crema, 0.45, 0.52, 0.42, x, 9.92, -1.33);
  }
  for (const cx of contraffortiX) contrafforte(b, q, cx, 1.05, 0, 8.6, 0.75, 1.7);
  for (const fx of feritoieX) {
    feritoia(b, q, fx, 6.9, 1.05, 0);
    if (d === 2) feritoia(b, q, fx, 3.6, 1.05, 0);
  }
  if (d === 2) {
    // Lastre del cammino, doccioni, nicchie ad arco sul retro (entro -1,8).
    for (let x = -L / 2 + 1.5; x < L / 2 - 0.3; x += 3)
      b.box(CREMA, T.pietraChiara, 0.2, 0.1, 2.35, x, 11.04, -0.2);
    for (const sx of contraffortiX)
      b.cyl(CREMA, T.pietraChiara, 0.14, 0.17, 0.8, 6, sx + 2.5, 9.55, 1.35, { aperto: true, rx: Math.PI / 2 - 0.25 });
    if (opt.nicchie !== false)
      for (const fx of feritoieX) finestraArco(b, q, fx, 3.4, -1.55, Math.PI, 1.15, 2.5, true, 0.12);
    else for (const fx of feritoieX) feritoia(b, q, fx, 4.6, -1.55, Math.PI);
    if (opt.extra) { // copertine retro e doccioni retro (solo tratto)
      const nCop = Math.round(L / 2);
      for (let i = 0; i < nCop; i++)
        b.box(CREMA, T.crema, 1.88, 0.16, 0.5, -L / 2 + (i + 0.5) * (L / nCop), 11.92, -1.55);
      for (const sx of contraffortiX)
        b.cyl(CREMA, T.pietraChiara, 0.14, 0.17, 0.7, 6, sx + 2.5, 9.55, -1.28, { aperto: true, rx: -Math.PI / 2 + 0.25 });
    }
  } else if (d === 1 && opt.feritoieRetro !== false) {
    for (const fx of feritoieX) feritoia(b, q, fx, 4.6, -1.55, Math.PI);
    if (opt.extra) for (let x = -L / 2 + 1.25; x < L / 2 - 0.3; x += 2.5)
      b.box(CREMA, T.crema, 0.45, 0.52, 0.42, x, 9.92, -1.58);
  }
}

// Profilo leggero: silhouette fedele, pochi pezzi.
function profiloMuraLeggero(b, L, merli, contraffortiX, retro = true) {
  b.box(PIETRA, T.pietra, L, 11, 2.6, 0, 5.5, -0.25);
  b.box(PIETRA, T.pietra, L, 1.0, 0.65, 0, 11.5, 0.725);
  if (retro) b.box(PIETRA, T.pietraMedia, L, 0.85, 0.5, 0, 11.42, -1.55);
  merliLinea(b, -L / 2, 0.725, L / 2, 0.725, 12.0, L / merli, 1.3, 0.9, 0.65);
  for (const cx of contraffortiX) b.box(PIETRA, T.pietraMedia, 1.7, 8.6, 1.15, cx, 4.3, 1.22);
}

// Mura tratto: modulo ripetibile 30x3,6 h12,9, estremita' piatte a x=+-15.
function creaMuraTratto(q) {
  const b = new B();
  if (det(q) === 0) profiloMuraLeggero(b, 30, 6, [-7.5, 7.5]);
  else profiloMura(b, q, 30, [-10, -5, 0, 5, 10], [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5], { extra: true });
  return b.build();
}

// Mura angolo: 18x18 h12,9, due bracci a L. Braccio orizzontale lungo X con
// fronte a z=+9 (estremita' piatta a x=-9), braccio verticale lungo Z con
// fronte a x=+9 (estremita' piatta a z=-9). Torretta all'angolo interno.
function creaMuraAngolo(q) {
  const b = new B(), d = det(q);
  if (d === 0) {
    b.push(0, 0, 7.2); profiloMuraLeggero(b, 18, 3, [-4], false); b.pop();
    b.push(7.2, 0, -1.8, Math.PI / 2); profiloMuraLeggero(b, 14.4, 2, [3.6], false); b.pop();
    b.cyl(PIETRA, T.pietra, 2.4, 2.6, 12.9, 6, 5.65, 6.45, 5.65, { aperto: true });
    return b.build();
  }
  b.push(0, 0, 7.2); profiloMura(b, q, 18, [-6, -2, 2, 6], [-8, -4, 0, 4], { copertine: false }); b.pop();
  b.push(7.2, 0, -1.8, Math.PI / 2); profiloMura(b, q, 14.4, [4.2, 0.2, -3.8], [6, 2.2, -1.8], { copertine: false, merliRetro: false, nicchie: false, feritoieRetro: false }); b.pop();
  // Raccordo d'angolo: parapetto e merli continui attorno allo spigolo.
  b.box(PIETRA, T.pietra, 0.65, 1.0, 2.6, 7.925, 11.5, 6.7);
  b.box(PIETRA, T.pietra, 1.05, 0.9, 0.65, 7.925, 12.45, 6.0, Math.PI / 2);
  if (d === 2) b.box(PIETRA, T.pietra, 1.15, 0.9, 0.65, 7.925, 12.45, 7.925, Math.PI / 4);
  // Torretta di rafforzo all'angolo interno (5,65, 5,65), merli fino a 12,9.
  const segm = S(q, 14, 10, 8);
  b.cyl(PIETRA, T.pietraScura, 2.45, 2.7, 2.2, segm, 5.65, 1.1, 5.65, { aperto: true });
  b.cyl(PIETRA, T.pietra, 2.4, 2.48, 11, segm, 5.65, 5.5, 5.65, { aperto: true });
  b.cyl(CREMA, T.pietraChiara, 2.62, 2.62, 0.45, segm, 5.65, 7.2, 5.65, { aperto: true });
  b.cyl(CREMA, T.crema, 2.66, 2.6, 0.5, segm, 5.65, 11.2, 5.65, { aperto: true });
  b.cyl(CREMA, T.pietraMedia, 2.45, 2.45, 0.25, segm, 5.65, 11.55, 5.65, { aperto: true });
  merliAnello(b, 5.65, 5.65, 2.28, 12.0, S(q, 10, 7, 8), 0.9, 0.55);
  feritoia(b, q, 5.65 - 1.72, 7.8, 5.65 - 1.72, -Math.PI / 4);
  if (d === 2) {
    feritoia(b, q, 5.65 - 1.72, 4.6, 5.65 - 1.72, -Math.PI / 4);
    finestraArco(b, q, 5.65 - 1.7, 8.6, 5.65 - 1.7, -Math.PI / 4, 0.95, 1.8, true);
  }
  return b.build();
}

// -------------------------------------------------------------- PORTA CITTA'
// 30x12 h34. Varco vero 6 m largo x 5 m alto (arco con imposta a y=2,
// chiave a y=5): nessuna geometria dentro |x|<3, 0<y<5. Soglia piana a
// y=0, portoni aperti rientranti in nicchie laterali (|x|>3,05).
function creaPorta(q) {
  const b = new B(), d = det(q);
  if (d === 0) {
    // Silhouette: due torri R6 (impronta esatta), blocchi laterali, arco.
    for (const s of [-1, 1]) {
      b.cyl(PIETRA, T.pietra, 6, 6, 24, 7, s * 9, 12, 0, { aperto: true });
      b.cono(ARDESIA, T.ardesia, 6, 10, 8, s * 9, 24 + 5, 0, { aperto: true });
      b.box(PIETRA, T.pietra, 6, 20, 6.4, s * 6, 10, 0);
    }
    b.box(PIETRA, T.pietra, 18, 14.4, 6.4, 0, 12.8, 0);
    const anello = new THREE.Shape(); // fascia d'arco sopra il varco
    anello.absarc(0, 0, 3.85, 0, Math.PI, false);
    anello.absarc(0, 0, 3.0, Math.PI, 0, true);
    anello.closePath();
    b.estrudi(CREMA, T.pietraChiara, anello, 6.6, 0, 2, 0, 0, 3);
    return b.build();
  }
  const segm = S(q, 15, 9, 8);
  // Facciate fronte/retro estruse con foro ad arco vero (6x5).
  const facciata = () => {
    const f = new THREE.Shape();
    f.moveTo(-9, 0); f.lineTo(9, 0); f.lineTo(9, 20); f.lineTo(-9, 20); f.closePath();
    const foro = new THREE.Path();
    foro.moveTo(-3, 0); foro.lineTo(-3, 2);
    foro.absarc(0, 2, 3, Math.PI, 0, true);
    foro.lineTo(3, 0); foro.closePath();
    f.holes.push(foro);
    return f;
  };
  b.estrudi(PIETRA, T.pietra, facciata(), 1.3, 0, 0, 2.55, 0, S(q, 8, 5, 5));
  b.estrudi(PIETRA, T.pietra, facciata(), 1.3, 0, 0, -2.55, 0, S(q, 8, 5, 5));
  // Strato centrale: nicchie laterali per i portoni aperti (fondo a |x|=3,8,
  // portone a |x|~3,2: fuori dal varco), volta a botte, riempimento sopra.
  for (const s of [-1, 1]) {
    b.box(PIETRA, T.pietra, 6, 20, 0.45, s * 6, 10, 1.675);     // spalla nicchia fronte
    b.box(PIETRA, T.pietra, 6, 20, 0.45, s * 6, 10, -1.675);    // spalla nicchia retro
    b.box(PIETRA, T.pietraMedia, 5.2, 5.8, 2.9, s * 6.4, 2.9, 0); // fondo nicchia
  }
  b.box(PIETRA, T.pietra, 18, 14.2, 3.8, 0, 12.9, 0); // sopra nicchie e volta
  const volta = new THREE.Shape();
  volta.absarc(0, 0, 3.75, 0, Math.PI, false);
  volta.absarc(0, 0, 3.0, Math.PI, 0, true);
  volta.closePath();
  b.estrudi(PIETRA, T.pietraMedia, volta, 3.8, 0, 2, 0, 0, S(q, 8, 5, 5));
  // Bugnato dell'arco: conci radiali (raggio interno 3,15: fuori dal varco).
  const nConci = d === 2 ? 9 : 5;
  for (const sz of (d === 2 ? [1, -1] : [1])) for (let i = 0; i < nConci; i++) {
    const a = Math.PI * (0.06 + 0.88 * i / (nConci - 1));
    b.box(CREMA, i % 2 ? T.crema : T.pietraMedia, 0.85, 1.25, 0.4,
      Math.cos(a) * 3.78, 2 + Math.sin(a) * 3.78, sz * 3.32, 0, 0, a - Math.PI / 2);
  }
  for (const s of [-1, 1]) b.box(CREMA, T.pietraChiara, 1.1, 0.7, 0.45, s * 3.55, 2.0, 3.3);
  // Portoni in legno aperti, appoggiati nelle nicchie interne.
  for (const s of [-1, 1]) {
    if (d === 2) {
      for (let i = 0; i < 4; i++)
        b.box(LEGNO, i % 2 ? T.legnoChiaro : T.legno, 0.16, 4.55, 0.64,
          s * 3.22, 2.32, -1.03 + i * 0.69);
    } else {
      b.box(LEGNO, T.legno, 0.16, 4.55, 2.75, s * 3.22, 2.32, 0);
    }
    for (const by of (d === 2 ? [0.9, 2.35, 3.8] : [2.35]))
      b.box(LEGNO, T.ferro, 0.08, 0.3, 2.75, s * 3.1, by, 0);
    if (d === 2) for (const bz of [-0.85, 0.85]) for (const by of [1.4, 3.3])
      b.cyl(CREMA, T.oro, 0.09, 0.09, 0.1, 6, s * 3.04, by, bz, { rz: Math.PI / 2, aperto: true });
  }
  // Soglie piane fuori dal varco, lanterne ai lati dell'arco.
  for (const sz of [1, -1]) b.box(CREMA, T.pietraChiara, 7.4, 0.14, 1.7, 0, 0.07, sz * 4.05);
  lanterna(b, q, -4.7, 6.6, 3.2, 0, 1.35); lanterna(b, q, 4.7, 6.6, 3.2, 0, 1.35);
  if (d === 2) { lanterna(b, q, -4.7, 6.6, -3.2, Math.PI, 1.35); lanterna(b, q, 4.7, 6.6, -3.2, Math.PI, 1.35); }
  // Corpo sopra l'arco: cornici, finestre, merli, bandiere.
  b.box(CREMA, T.pietraChiara, 18.5, 0.6, 7.1, 0, 9.2, 0);
  b.box(CREMA, T.pietraChiara, 18.5, 0.65, 7.1, 0, 20.3, 0);
  for (const wx of (d === 2 ? [-5.2, 0, 5.2] : [-5.2, 5.2]))
    finestraArco(b, q, wx, 12.2, 3.2, 0, 1.6, 3.1, true);
  if (d === 2) finestraArco(b, q, 0, 12.2, -3.2, Math.PI, 1.6, 3.1, true);
  if (d === 2) finestraArco(b, q, 0, 16.6, 3.2, 0, 1.25, 2.3, true);
  merliLinea(b, -8.6, 3.05, 8.6, 3.05, 20.62, d === 2 ? 2.8 : 3.0, 1.05, 0.95, 0.6);
  if (d === 2) {
    merliLinea(b, -8.6, -3.05, 8.6, -3.05, 20.62, 2.8, 1.05, 0.95, 0.6);
    for (let x = -7.7; x <= 7.71; x += 2.2)
      b.box(CREMA, T.crema, 0.48, 0.52, 0.48, x, 19.68, 3.32);
    bandiera(b, q, 0, 20.6, 0, 4.6, 1, 2.5);
  }
  // Torri laterali R5,5 con cornice R6 (impronta 30x12 esatta), cono, bandiera a 34.
  for (const s of [-1, 1]) {
    b.box(PIETRA, T.pietraScura, 12, 0.6, 12, s * 9, 0.3, 0); // plinto: impronta 30x12 esatta
    b.cyl(PIETRA, T.pietraScura, 5.65, 5.95, 2.6, segm, s * 9, 1.3, 0, { aperto: true });
    b.cyl(PIETRA, T.pietra, 5.5, 5.65, 24, segm, s * 9, 12, 0, { aperto: true });
    b.cyl(CREMA, T.crema, 6.0, 5.8, 0.65, segm, s * 9, 24.3, 0, { aperto: true, ry: Math.PI / 2 - Math.floor(segm / 4) * 2 * Math.PI / segm });
    merliAnello(b, s * 9, 0, 5.62, 24.62, S(q, 10, 5, 8), 0.85, 0.55);
    b.cono(ARDESIA, T.ardesia, 6.0, 7.9, segm, s * 9, 24.6 + 3.95, 0);
    if (d === 2) b.sfera(CREMA, T.oro, 0.4, s * 9, 32.62, 0, 1, 1, 1, 7);
    bandiera(b, q, s * 9, 30.4, 0, 3.6, s, 2.1); // cima asta a 34
    finestraArco(b, q, s * 9 + Math.sin(s * 0.55) * 5.52, 15.5, Math.cos(s * 0.55) * 5.52, s * 0.55, 1.1, 2.1, true);
    if (d === 2) feritoia(b, q, s * 9 + Math.sin(s * 0.2) * 5.55, 6.5, Math.cos(s * 0.2) * 5.55, s * 0.2);
  }
  return b.build();
}

// ------------------------------------------------------------------- TORRE
// 9,6x9,6 h30: R4,8 alla base scarpata e alle cornici, corona di merli,
// cono ardesia, bandiera con cima a 30.
function creaTorre(q) {
  const b = new B(), d = det(q);
  if (d === 0) {
    b.cyl(PIETRA, T.pietraScura, 4.8, 4.8, 3, 8, 0, 1.5, 0, { aperto: true });
    b.cyl(PIETRA, T.pietra, 4.55, 4.8, 18.6, 8, 0, 3 + 9.3, 0, { aperto: true });
    b.cyl(PIETRA, T.pietraMedia, 4.8, 4.8, 1.0, 8, 0, 22.1, 0, { aperto: true });
    b.cono(ARDESIA, T.ardesia, 4.8, 6.4, 8, 0, 22.6 + 3.2, 0);
    b.box(LEGNO, T.legno, 1.7, 3.3, 0.3, 0, 1.65, 4.55);
    b.box(VETRO, T.vetroRosa, 1.1, 1.9, 0.25, 0, 13.5, 4.5);
    b.box(LEGNO, T.ferro, 0.35, 1.2, 0.2, 0, 8.5, 4.62);
    bandiera(b, q, 0, 27, 0, 3, 1, 1.9);
    return b.build();
  }
  const segm = S(q, 20, 14, 8);
  b.cyl(PIETRA, T.pietraScura, 4.35, 4.8, 3.2, segm, 0, 1.6, 0, { aperto: true, ry: Math.PI / segm }); // scarpata
  b.cyl(PIETRA, T.pietra, 4.5, 4.62, 17.8, segm, 0, 3.2 + 8.9, 0, { aperto: true }); // fusto
  for (const cy of [7.4, 14.2])
    b.cyl(CREMA, T.pietraChiara, 4.72, 4.72, 0.5, segm, 0, cy, 0, { aperto: true });
  b.cyl(CREMA, T.crema, 4.8, 4.66, 0.65, segm, 0, 21.3, 0, { aperto: true, ry: Math.PI / segm }); // cornice corona
  if (d > 0) for (let i = 0; i < (d === 2 ? 18 : 12); i++) { // dentelli sotto corona
    const a = i / (d === 2 ? 18 : 12) * Math.PI * 2;
    b.box(CREMA, T.crema, 0.52, 0.55, 0.5, Math.cos(a) * 4.52, 20.68, Math.sin(a) * 4.52, -a - Math.PI / 2);
  }
  merliAnello(b, 0, 0, 4.42, 21.62, S(q, 18, 14, 8), 0.9, 0.58);
  b.cono(ARDESIA, T.ardesia, 4.8, 6.6, segm, 0, 22.0 + 3.3, 0); // apice 28,6
  b.sfera(CREMA, T.oro, 0.38, 0, 28.72, 0, 1, 1, 1, S(q, 7, 6, 6));
  bandiera(b, q, 0, 26.9, 0, 3.1, 1, 2.0); // cima asta a 30
  // Porta ad arco frontale con gradini e lanterna.
  b.push(0, 0, 4.3);
  b.estrudi(CREMA, T.pietraChiara, formaArco(2.5, 3.9), 0.45, 0, 0, 0.05, 0, S(q, 10, 7, 5));
  b.estrudi(LEGNO, T.legno, formaArco(1.85, 3.45), 0.28, 0, 0, 0.22, 0, S(q, 10, 7, 5));
  for (const by of [0.85, 1.9, 2.9]) b.box(LEGNO, T.ferro, 1.7, 0.26, 0.09, 0, by, 0.4);
  if (d === 2) for (const bx of [-0.62, 0, 0.62]) for (const by of [0.85, 1.9, 2.9])
    b.cyl(CREMA, T.oro, 0.09, 0.09, 0.1, 6, bx, by, 0.42, { rx: Math.PI / 2, aperto: true });
  b.box(CREMA, T.pietraChiara, 3.0, 0.22, 0.45, 0, 0.11, 0.1);
  b.pop();
  lanterna(b, q, 1.95, 3.5, 3.55, 0.45, 1.0);
  if (d === 2) lanterna(b, q, -1.95, 3.5, 3.55, -0.45, 1.0);
  // Finestre a spirale e feritoie.
  const livelli = d === 2 ? [[5.6, 0.7], [9.4, -0.6], [12.8, 0.25], [16.2, -0.85], [18.9, 0.55]]
    : [[6.2, 0.6], [11.5, -0.5], [16.8, 0.4]];
  for (const [fy, a] of livelli)
    finestraArco(b, q, Math.sin(a) * 4.38, fy, Math.cos(a) * 4.38, a, 1.15, 2.2, d === 1);
  for (const [fy, a] of [[8.2, 2.6], [13.6, -2.4], [18.2, 3.0]])
    feritoia(b, q, Math.sin(a) * 4.58, fy, Math.cos(a) * 4.58, a);
  if (d === 2) for (const [fy, a] of [[10.8, 1.7], [15.9, -1.8]])
    feritoia(b, q, Math.sin(a) * 4.58, fy, Math.cos(a) * 4.58, a);
  if (d === 1) {
    b.cyl(CREMA, T.pietraMedia, 4.66, 4.66, 0.34, segm, 0, 10.9, 0, { aperto: true });
    for (const [fy, a] of livelli)
      b.box(CREMA, T.bandiera, 1.35, 0.34, 0.36, Math.sin(a) * 4.52, fy - 0.32, Math.cos(a) * 4.52, a);
  }
  // Contrafforti diagonali.
  for (const a of [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4])
    contrafforte(b, q, Math.sin(a) * 4.35, Math.cos(a) * 4.35, a, 6.4, 0.55, 1.35);
  if (d === 2) { // anelli bugnati, fioriere, balconcino e abbaino sul cono
    for (const ry2 of [5.2, 10.9, 17.6])
      b.cyl(CREMA, T.pietraMedia, 4.66, 4.66, 0.34, segm, 0, ry2, 0, { aperto: true });
    for (const [fy, a] of livelli)
      b.box(CREMA, T.bandiera, 1.35, 0.34, 0.36, Math.sin(a) * 4.52, fy - 0.32, Math.cos(a) * 4.52, a);
    b.push(0, 15.1, 3.9);
    b.box(CREMA, T.pietraChiara, 3.2, 0.35, 1.7, 0, 0, 0);
    for (let i = 0; i <= 6; i++)
      b.cyl(CREMA, T.bianco, 0.07, 0.09, 0.95, 6, -1.45 + 2.9 * i / 6, 0.65, 0.78, { aperto: true });
    b.box(CREMA, T.crema, 3.2, 0.16, 0.24, 0, 1.18, 0.78);
    b.pop();
    b.push(0, 23.4, 3.35);
    b.box(PIETRA, T.pietraMedia, 1.5, 1.9, 1.5, 0, 0.95, 0);
    b.tetto2(ARDESIA, T.ardesiaScura, 1.9, 1.0, 1.8, 0, 1.9, 0);
    finestraArco(b, q, 0, 0.4, 0.76, 0, 0.85, 1.45, true);
    b.pop();
  }
  return b.build();
}

// -------------------------------------------------------- AIUTI GRATTACIELI
// Atrio a doppia altezza: vetrata, porte, pensilina su colonne, gradini.
// (zVetro) filo della vetrata; la pensilina sporge di `prof` verso +Z.
function atrio(b, q, w, zVetro, prof, yTop = 6.4, lanterne = true) {
  const d = det(q);
  b.box(VETRO, T.vetroChiaro, w, yTop, 0.22, 0, yTop / 2, zVetro, 0, 0, 0, [3.2, 3.2]);
  if (d > 0) {
    const nM = Math.round(w / (d === 2 ? 1.9 : 2.8));
    for (let i = 0; i <= nM; i++)
      b.box(CREMA, T.rosa, 0.16, yTop, 0.16, -w / 2 + w * i / nM, yTop / 2, zVetro + 0.14);
    b.box(CREMA, T.rosa, w, 0.22, 0.18, 0, yTop - 0.5, zVetro + 0.14);
    for (const dx of [-w / 4, 0, w / 4]) {
      b.box(LEGNO, T.ferro, 1.7, 3.1, 0.14, dx, 1.55, zVetro + 0.16);
      b.box(CREMA, T.oro, 0.09, 1.0, 0.09, dx + 0.62, 1.45, zVetro + 0.28);
    }
  }
  b.box(CREMA, T.crema, w + 2.2, 0.38, prof + 0.3, 0, yTop - 0.35, zVetro + prof / 2 - 0.05);
  b.box(CREMA, T.bandiera, w + 2.2, 0.34, 0.18, 0, yTop - 0.72, zVetro + prof + 0.02);
  if (d > 0) for (const s of [-1, 1]) {
    b.cyl(CREMA, T.rosa, 0.17, 0.2, yTop - 0.55, S(q, 9, 7, 6), s * (w / 2 + 0.7), (yTop - 0.55) / 2, zVetro + prof - 0.15, { aperto: true });
    if (lanterne) lanterna(b, q, s * (w / 2 + 1.5), 4.4, zVetro + 0.1, 0, 1.0);
  }
  b.box(CREMA, T.pietraChiara, w + 1.6, 0.2, prof + 0.2, 0, 0.1, zVetro + prof / 2 - 0.1);
  if (d === 2) b.box(CREMA, T.crema, w + 0.6, 0.2, prof, 0, 0.3, zVetro + prof / 2 - 0.15);
}

// Parapetto rettangolare con montanti e corrimano, base a y.
function parapettoRect(b, q, w, dep, y, passo = 1.7, cx = 0, cz = 0, ry = 0) {
  const d = det(q);
  b.push(cx, y, cz, ry);
  const lato = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(2, Math.round(len / passo));
    if (d === 1) { // media: pannello vetrato continuo + corrimano
      const ang = Math.atan2(-(z2 - z1), x2 - x1);
      b.box(VETRO, T.vetroRosa, len, 1.0, 0.12, (x1 + x2) / 2, 0.52, (z1 + z2) / 2, ang);
      b.box(CREMA, T.crema, len, 0.14, 0.22, (x1 + x2) / 2, 1.1, (z1 + z2) / 2, ang);
      return;
    }
    for (let i = 0; i <= n; i++)
      b.box(CREMA, T.rosa, 0.1, 1.08, 0.1, x1 + (x2 - x1) * i / n, 0.54, z1 + (z2 - z1) * i / n);
    const ang = Math.atan2(-(z2 - z1), x2 - x1);
    b.box(CREMA, T.crema, len, 0.14, 0.2, (x1 + x2) / 2, 1.12, (z1 + z2) / 2, ang);
    if (d === 2) b.box(CREMA, T.rosa, len, 0.09, 0.12, (x1 + x2) / 2, 0.58, (z1 + z2) / 2, ang);
  };
  lato(-w / 2, dep / 2, w / 2, dep / 2); lato(w / 2, dep / 2, w / 2, -dep / 2);
  lato(w / 2, -dep / 2, -w / 2, -dep / 2); lato(-w / 2, -dep / 2, -w / 2, dep / 2);
  b.pop();
}

// Arbusto/alberello in fioriera su terrazza, base a y.
function verdeTerrazza(b, q, x, y, z, s = 1, albero = false) {
  const d = det(q), segm = S(q, 8, 6, 6);
  b.box(CREMA, T.crema, 1.5 * s, 0.62 * s, 1.5 * s, x, y + 0.31 * s, z);
  if (albero) {
    b.cyl(LEGNO, T.legno, 0.11 * s, 0.16 * s, 1.7 * s, 6, x, y + 1.35 * s, z, { aperto: true });
    b.sfera(CREMA, T.verde, 1.05 * s, x, y + 2.85 * s, z, 1, 1.1, 1, segm);
    if (d === 2) b.sfera(CREMA, T.verdeScuro, 0.72 * s, x + 0.68 * s, y + 2.3 * s, z + 0.25 * s, 1, 1, 1, segm - 1);
  } else {
    b.sfera(CREMA, T.verde, 0.78 * s, x, y + 0.95 * s, z, 1, 0.78, 1, segm);
    if (d === 2) b.sfera(CREMA, T.rosa, 0.4 * s, x + 0.45 * s, y + 1.25 * s, z - 0.3 * s, 1, 0.85, 1, 6);
  }
}

// Impianti di copertura: volumi tecnici, ventole, tubi. Base a y.
function impianti(b, q, x, y, z, n = 3, scala = 1) {
  const d = det(q);
  for (let i = 0; i < n; i++) {
    const ix = x + (i - (n - 1) / 2) * 3.4 * scala, iz = z + (i % 2 ? 1.6 : -1.4) * scala;
    b.box(CREMA, T.grigio, 2.7 * scala, 1.5 * scala, 2.0 * scala, ix, y + 0.75 * scala, iz);
    b.cyl(LEGNO, T.ferro, 0.72 * scala, 0.72 * scala, 0.3 * scala, S(q, 12, 10, 8), ix, y + 1.62 * scala, iz, { aperto: true });
    if (d === 2)
      b.cyl(CREMA, T.grigio, 0.16 * scala, 0.16 * scala, 1.9 * scala, 7, ix + 1.05 * scala, y + 0.95 * scala, iz + 0.7 * scala, { aperto: true });
  }
}

// Antenna con traversi e sfera rossa; cima esatta a yTop.
function antenna(b, q, x, yBase, z, yTop) {
  const d = det(q), h = yTop - yBase;
  b.cyl(LEGNO, T.ferroChiaro, 0.09, 0.22, h, S(q, 8, 7, 6), x, yBase + h / 2, z, { aperto: true });
  if (d > 0) {
    const nT = d === 2 ? 3 : 2;
    for (let i = 0; i < nT; i++) {
      const ty = yBase + h * (0.35 + 0.55 * i / Math.max(nT - 1, 1));
      const tl = 2.6 - i * 0.45;
      b.box(LEGNO, T.ferro, tl, 0.09, 0.09, x, ty, z, i * 0.6);
    }
    b.sfera(CREMA, T.rosso, 0.3, x, yTop - 0.42, z, 1, 1, 1, S(q, 8, 7, 6));
    if (d === 2) b.cono(CREMA, T.bianco, 0.85, 0.5, 12, x + 1.15, yBase + h * 0.3, z, { rz: -Math.PI / 2 + 0.5, aperto: true });
  }
}

// ------------------------------------------------------------ GRATTACIELO A
// 26x26 h98 a gradoni: 5 volumi rientranti, vetro rosato, solai e montanti
// in rilievo, atrio doppia altezza, terrazze con parapetto e verde.
function creaGrattA(q) {
  const b = new B(), d = det(q);
  const volumi = [ // [lato vetro, y0, y1]
    [25.2, 0, 32], [22.0, 32, 54.4], [19.0, 54.4, 70.4], [16.0, 70.4, 83.2], [13.0, 83.2, 92.8],
  ];
  if (d === 0) {
    for (const [w, y0, y1] of volumi) {
      b.box(VETRO, T.vetro, w, y1 - y0, w, 0, (y0 + y1) / 2, 0);
      b.box(CREMA, T.rosa, w + 0.8, 0.5, w + 0.8, 0, y1 - 0.25, 0);
    }
    b.box(VETRO, T.vetroChiaro, 13, 6.4, 0.3, 0, 3.2, 12.75);
    b.box(CREMA, T.crema, 15, 0.4, 2.2, 0, 6.1, 11.9);
    b.box(CREMA, T.grigio, 5, 1.6, 4, -2.5, 93.6, -2);
    b.box(CREMA, T.rosa, 13.8, 0.9, 0.35, 0, 93.25, 6.7);
    antenna(b, q, 2.5, 92.8, 2, 98);
    return b.build();
  }
  volumi.forEach(([w, y0, y1], vi) => {
    const h = y1 - y0;
    if (vi === 0) { // volume base con atrio rientrato sul fronte
      b.box(VETRO, T.vetro, w, 6.4, 23.0, 0, 3.2, -1.1);
      for (const s of [-1, 1]) b.box(VETRO, T.vetro, 1.9, 6.4, 2.2, s * 11.65, 3.2, 11.5);
      b.box(VETRO, T.vetro, w, h - 6.4, w, 0, 6.4 + (h - 6.4) / 2, 0);
    } else {
      b.box(VETRO, T.vetro, w, h, w, 0, y0 + h / 2, 0);
    }
    // Solai in rilievo a ogni piano (3,2 m, allineati alla texture finestre).
    for (let fy = y0 + 3.2; fy < y1 - 0.1; fy += 3.2)
      b.box(CREMA, T.rosa, w + 0.55, 0.34, w + 0.55, 0, fy, 0);
    b.box(CREMA, T.crema, w + 0.8, 0.55, w + 0.8, 0, y1 - 0.27, 0); // cornice di gradone
    // Montanti verticali in rilievo sulle quattro facce.
    const passoM = d === 2 ? 3.6 : 6.5;
    const nM = Math.max(3, Math.round(w / passoM));
    for (let i = 0; i <= nM; i++) {
      const p = -w / 2 + w * i / nM;
      b.box(CREMA, T.rosa, 0.34, h, 0.3, p, y0 + h / 2, w / 2 + 0.1);
      b.box(CREMA, T.rosa, 0.34, h, 0.3, p, y0 + h / 2, -w / 2 - 0.1);
      b.box(CREMA, T.rosa, 0.3, h, 0.34, w / 2 + 0.1, y0 + h / 2, p);
      b.box(CREMA, T.rosa, 0.3, h, 0.34, -w / 2 - 0.1, y0 + h / 2, p);
    }
  });
  atrio(b, q, 13, 10.45, 2.35);
  // Terrazze ai gradoni: parapetto sul filo del volume sotto, verde agli angoli.
  const terrazze = [[25.3, 32], [22.3, 54.4], [19.3, 70.4], [16.3, 83.2]];
  for (const [tw, ty] of terrazze) {
    parapettoRect(b, q, tw, tw, ty, 2.6);
    const c = tw / 2 - 1.2;
    if (d === 2 || ty < 83.2) for (const sx of [-1, 1]) for (const sz of [-1, 1])
      verdeTerrazza(b, q, sx * c, ty, sz * c, 0.95, d === 2 && ty < 60);
    if (d === 2 && ty === 32) for (const s of [-1, 1])
      verdeTerrazza(b, q, 0, ty, s * c, 0.85, false);
  }
  // Copertura: parapetto, impianti, antenna a 98.
  parapettoRect(b, q, 13.2, 13.2, 92.8, 2.6);
  impianti(b, q, -1.5, 92.8, -2.5, d === 2 ? 3 : 2, 0.95);
  antenna(b, q, 3.4, 92.8, 3.2, 98);
  if (d === 2) verdeTerrazza(b, q, -4.6, 92.8, 4.4, 0.9, true);
  return b.build();
}

// ------------------------------------------------------------ GRATTACIELO B
// 24x24 h86 a spigoli smussati: pianta ottagonale, fasce solai, atrio,
// terrazze ai rientri, impianti e antenna.
function creaGrattB(q) {
  const b = new B(), d = det(q);
  const COS = Math.cos(Math.PI / 8);
  const volumi = [ // [raggio vetro, raggio solaio, y0, y1]
    [12.55, 12.987, 0, 54.4], [10.15, 10.55, 54.4, 73.6], [8.0, 8.4, 73.6, 80],
  ];
  if (d === 0) {
    for (const [r, rs, y0, y1] of volumi) {
      b.cyl(VETRO, T.vetro, r, r, y1 - y0, 8, 0, (y0 + y1) / 2, 0, { aperto: true, ry: Math.PI / 8 });
      b.cyl(CREMA, T.rosa, rs, rs, 0.55, 8, 0, y1 - 0.27, 0, { aperto: true, ry: Math.PI / 8 });
    }
    b.box(VETRO, T.vetroChiaro, 9.5, 6.4, 0.3, 0, 3.2, 11.65);
    b.box(CREMA, T.crema, 11, 0.4, 1.6, 0, 6.1, 11.2);
    b.box(CREMA, T.verde, 2.2, 1.1, 2.2, -8.6, 0.55, 10.4);
    b.box(CREMA, T.verde, 2.2, 1.1, 2.2, 8.6, 0.55, 10.4);
    antenna(b, q, 0, 80, 0, 86);
    return b.build();
  }
  volumi.forEach(([r, rs, y0, y1]) => {
    const h = y1 - y0;
    b.cyl(VETRO, T.vetro, r, r, h, 8, 0, y0 + h / 2, 0, { aperto: true, ry: Math.PI / 8 });
    // Fasce solai ottagonali a ogni piano.
    for (let fy = y0 + 3.2; fy < y1 - 0.1; fy += 3.2)
      b.cyl(CREMA, T.rosa, rs - 0.12, rs - 0.12, 0.34, 8, 0, fy, 0, { ry: Math.PI / 8 });
    b.cyl(CREMA, T.crema, rs, rs, 0.55, 8, 0, y1 - 0.27, 0, { ry: Math.PI / 8 });
    // Montanti agli spigoli smussati e sulle facce.
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 8 + i * Math.PI / 4; // direzione spigolo
      b.box(CREMA, T.rosa, 0.42, h, 0.42, Math.sin(a) * (r + 0.05), y0 + h / 2, Math.cos(a) * (r + 0.05), a);
      if (d > 0) {
        const fa = i * Math.PI / 4, ap = r * COS; // centro faccia
        for (const off of (d === 2 ? (r > 12 ? [-0.46, -0.23, 0, 0.23, 0.46] : [-0.33, 0, 0.33]) : [0])) {
          const px = Math.sin(fa) * (ap + 0.1) + Math.cos(fa) * off * r * 0.76;
          const pz = Math.cos(fa) * (ap + 0.1) - Math.sin(fa) * off * r * 0.76;
          b.box(CREMA, T.rosa, 0.3, h, 0.26, px, y0 + h / 2, pz, fa);
        }
      }
    }
  });
  atrio(b, q, 9.5, 11.5, 0.3, 6.4, false); // vetrata frontale, pensilina entro z=12
  // Terrazze ottagonali ai rientri e in copertura.
  const parapettoOct = (R, y) => {
    const ap = R * COS, meta = R * Math.sin(Math.PI / 8);
    for (let i = 0; i < 8; i++) {
      const fa = i * Math.PI / 4;
      b.push(Math.sin(fa) * ap, y, Math.cos(fa) * ap, fa);
      if (d === 1) {
        b.box(VETRO, T.vetroRosa, 2 * meta, 1.0, 0.12, 0, 0.52, 0);
        b.box(CREMA, T.crema, 2 * meta, 0.14, 0.22, 0, 1.1, 0);
      } else {
        const n = Math.max(2, Math.round(2 * meta / 1.6));
        for (let j = 0; j <= n; j++)
          b.box(CREMA, T.rosa, 0.1, 1.08, 0.1, -meta + 2 * meta * j / n, 0.54, 0);
        b.box(CREMA, T.crema, 2 * meta, 0.14, 0.2, 0, 1.12, 0);
        b.box(CREMA, T.rosa, 2 * meta, 0.09, 0.12, 0, 0.58, 0);
      }
      b.pop();
    }
  };
  parapettoOct(12.75, 54.4);
  parapettoOct(10.35, 73.6);
  parapettoOct(8.2, 80);
  for (const [R, ty, passoV] of [[11.6, 54.4, 1], [9.5, 73.6, 1]]) {
    for (let i = 0; i < 8; i += d === 2 ? passoV : 2) {
      const a = Math.PI / 8 + i * Math.PI / 4;
      verdeTerrazza(b, q, Math.sin(a) * R, ty, Math.cos(a) * R, 0.9, d === 2 && ty < 60 && i % 2 === 0);
    }
  }
  if (d === 2) for (const s of [-1, 1]) verdeTerrazza(b, q, s * 7.6, 0, 10.6, 0.95, false);
  impianti(b, q, -1.2, 80, -2.2, 3, 0.9);
  if (d === 2) for (const s of [-1, 1]) verdeTerrazza(b, q, s * 4.6, 80, 4.4, 0.9, false);
  antenna(b, q, 2.6, 80, 2.4, 86);
  return b.build();
}

// ------------------------------------------------------------ GRATTACIELO C
// 22x22 h112 ritorto: piani ruotati progressivamente (~1,2 gradi/piano in
// alta, totale ~35 gradi), solai in rilievo che seguono la rotazione,
// atrio nel podio, corona di copertura e antenna.
function creaGrattC(q) {
  const b = new B(), d = det(q);
  const yPodio = 6.4, yTop = 102.4;
  if (d === 0) {
    b.box(VETRO, T.vetro, 22, yPodio, 22, 0, yPodio / 2, 0);
    const nSeg = 11, hSeg = (yTop - yPodio) / nSeg;
    for (let i = 0; i < nSeg; i++)
      b.box(VETRO, i % 2 ? T.vetroRosa : T.vetro, 15.4, hSeg, 15.4, 0, yPodio + (i + 0.5) * hSeg, 0, i * 3.5 * Math.PI / 180);
    b.box(CREMA, T.rosa, 15.6, 0.7, 15.6, 0, yTop + 0.35, 0, 35 * Math.PI / 180);
    b.box(LEGNO, T.ferro, 2.2, 3.2, 0.25, 0, 1.6, 10.85);
    antenna(b, q, 0, yTop + 0.7, 0, 112);
    return b.build();
  }
  // Podio con atrio rientrato.
  b.box(VETRO, T.vetro, 22, yPodio, 20.6, 0, yPodio / 2, -0.7);
  for (const s of [-1, 1]) b.box(VETRO, T.vetro, 2.2, yPodio, 1.4, s * 9.9, yPodio / 2, 10.3);
  b.box(CREMA, T.rosa, 22, 0.5, 22, 0, yPodio - 0.25, 0);
  atrio(b, q, 12, 9.65, 1.15);
  parapettoRect(b, q, 21.3, 21.3, yPodio, 2.8);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    verdeTerrazza(b, q, sx * 9.3, yPodio, sz * 9.3, 1.0, false);
  // Segmenti ritorti: vetro, solaio in rilievo, pilastri d'angolo, montanti.
  const nSeg = d === 2 ? 30 : 20;
  const hSeg = (yTop - yPodio) / nSeg;
  const passoAng = (35 * Math.PI / 180) / Math.max(nSeg - 1, 1);
  for (let i = 0; i < nSeg; i++) {
    const ang = i * passoAng, y0 = yPodio + i * hSeg;
    b.push(0, y0, 0, ang);
    b.box(VETRO, i % 2 ? T.vetroRosa : T.vetro, 15.2, hSeg, 15.2, 0, hSeg / 2, 0);
    b.box(CREMA, T.rosa, 15.7, 0.34, 15.7, 0, 0.17, 0); // solaio segue la rotazione
    if (d === 2) for (const sx of [-1, 1]) for (const sz of [-1, 1])
      b.box(CREMA, T.rosa, 0.48, hSeg, 0.48, sx * 7.55, hSeg / 2, sz * 7.55);
    for (const mp of [-3.8, 3.8]) {
      b.box(CREMA, T.rosa, 0.3, hSeg, 0.26, mp, hSeg / 2, 7.68);
      b.box(CREMA, T.rosa, 0.3, hSeg, 0.26, mp, hSeg / 2, -7.68);
      if (d === 2) {
        b.box(CREMA, T.rosa, 0.26, hSeg, 0.3, 7.68, hSeg / 2, mp);
        b.box(CREMA, T.rosa, 0.26, hSeg, 0.3, -7.68, hSeg / 2, mp);
      }
    }
    if (d === 2) b.box(CREMA, T.rosa, 0.3, hSeg, 0.26, 0, hSeg / 2, 7.68); // montante centrale fronte
    if (d === 1) { // media: montante centrale sui fianchi
      b.box(CREMA, T.rosa, 0.26, hSeg, 0.3, 7.68, hSeg / 2, 0);
      b.box(CREMA, T.rosa, 0.26, hSeg, 0.3, -7.68, hSeg / 2, 0);
    }
    b.pop();
  }
  // Corona ruotata come l'ultimo piano, impianti, antenna a 112.
  const angTop = (nSeg - 1) * passoAng;
  b.box(CREMA, T.crema, 15.6, 0.65, 15.6, 0, yTop + 0.32, 0, angTop);
  parapettoRect(b, q, 15.0, 15.0, yTop + 0.65, 2.5, 0, 0, angTop);
  impianti(b, q, -2.2, yTop + 0.65, -2.6, d === 2 ? 2 : 3, 0.9);
  antenna(b, q, 2.8, yTop + 0.65, 2.6, 112);
  verdeTerrazza(b, q, -4.8, yTop + 0.65, 4.2, 0.9, d === 2);
  return b.build();
}

export const MODELLI = {
  castello: { crea: creaCastello, larghezza: 62, profondita: 58, altezza: 72 },
  mura_tratto: { crea: creaMuraTratto, larghezza: 30, profondita: 3.6, altezza: 12.9 },
  mura_angolo: { crea: creaMuraAngolo, larghezza: 18, profondita: 18, altezza: 12.9 },
  porta_citta: { crea: creaPorta, larghezza: 30, profondita: 12, altezza: 34 },
  torre: { crea: creaTorre, larghezza: 9.6, profondita: 9.6, altezza: 30 },
  grattacielo_a: { crea: creaGrattA, larghezza: 26, profondita: 26, altezza: 98 },
  grattacielo_b: { crea: creaGrattB, larghezza: 24, profondita: 24, altezza: 86 },
  grattacielo_c: { crea: creaGrattC, larghezza: 22, profondita: 22, altezza: 112 },
};
