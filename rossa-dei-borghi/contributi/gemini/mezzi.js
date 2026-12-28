// Mezzi di trasporto — La Rossa dei Borghi (contributi/gemini)
// Modelli: treno_testa, treno_carrozza, treno_montagna, aereo_linea, aereo_piccolo,
// elicottero_civile, elicottero_militare, camion, tir_motrice, tir_rimorchio, autobus, furgone.
// Formato: MODELLI = { nome: { crea(qualita), lunghezza, larghezza, altezza } }
// Metri, Y in alto, base a y = 0, centro in x = 0 e z = 0, muso verso +X.
// Max 8 mesh statiche per modello (escluse parti mobili), max 25k/8k/1.5k triangoli.
// Nessun marchio, logo o modello reale riconoscibile: tutto di fantasia.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DET = { alta: 2, media: 1, leggera: 0 };
const det = q => (q in DET ? DET[q] : 1);
const seg = (q, a, m, l) => (q === 'alta' ? a : q === 'leggera' ? l : m);

// ============================================================================
// TEXTURE PROCEDURALI IN CANVAS (condivise, max 1024x1024)
// Nota: nei loft UV v = 1 è la cima (canvas y = 0), v = 0 è il fondo (canvas y = h)
// ============================================================================
function texCanvas(w, h, draw, ripX = 1, ripY = 1) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(ripX, ripY);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const TEX = {
  trenoRosso: texCanvas(1024, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#8e0e1b');
    grd.addColorStop(0.22, '#be1728');
    grd.addColorStop(0.68, '#a61121');
    grd.addColorStop(1, '#580811');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    // Fascia scura all'altezza finestrini (attorno a 40% dall'alto)
    g.fillStyle = '#1b1f26'; g.fillRect(0, h * 0.30, w * 0.84, h * 0.28);
    // Sottili filetti aerodinamici argento e antracite sotto la linea di cintura
    g.fillStyle = '#e6ebf0'; g.fillRect(0, h * 0.66, w, h * 0.026);
    g.fillStyle = '#242931'; g.fillRect(0, h * 0.695, w, h * 0.042);
    g.fillStyle = '#d4dae2'; g.fillRect(0, h * 0.745, w, h * 0.014);
    // Giunzioni pannelli
    g.strokeStyle = 'rgba(0,0,0,0.14)'; g.lineWidth = 2;
    for (let x = 64; x < w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  }),

  aereoLinea: texCanvas(1024, 512, (g, w, h) => {
    // Dorso bianco perla, pancia grigio metallizzato chiaro
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#f7f9fc');
    grd.addColorStop(0.54, '#f0f3f7');
    grd.addColorStop(0.64, '#d3dae3');
    grd.addColorStop(1, '#a7b2c0');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    // Cheatline di fantasia cremisi e oro lungo tutta la fusoliera (interrotta al radome)
    g.fillStyle = '#b91b2b'; g.fillRect(w * 0.06, h * 0.50, w * 0.85, h * 0.048);
    g.fillStyle = '#dda636'; g.fillRect(w * 0.06, h * 0.552, w * 0.84, h * 0.020);
    // Scritta di fantasia discreta davanti alle ali
    g.fillStyle = '#20324a';
    g.font = 'bold 28px sans-serif';
    g.fillText('AEROBORGHI', w * 0.62, h * 0.34);
    // Fila di oblò passeggeri su tutta la cabina (u da 0.22 a 0.78)
    for (let i = 0; i < 28; i++) {
      const wx = w * 0.22 + i * 21;
      if (i === 13 || i === 14) continue; // uscite di emergenza sopra l'ala
      g.fillStyle = '#192a3c';
      g.beginPath();
      g.roundRect(wx, h * 0.39, 11, 20, 5);
      g.fill();
      g.fillStyle = 'rgba(185,220,250,0.45)';
      g.fillRect(wx + 2, h * 0.396, 7, 6);
    }
    // Linee pannelli fusoliera
    g.strokeStyle = 'rgba(60,72,88,0.12)'; g.lineWidth = 1.5;
    for (let x = 64; x < w; x += 72) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  }),

  militare: texCanvas(512, 512, (g, w, h) => {
    g.fillStyle = '#4f5a44'; g.fillRect(0, 0, w, h);
    const macchie = [
      ['#3b4433', 40, 30, 140, 90], ['#636c51', 210, 60, 170, 110],
      ['#394036', 360, 190, 130, 120], ['#5c6449', 70, 220, 180, 100],
      ['#32392d', 230, 310, 160, 130], ['#686f56', 20, 380, 150, 95],
      ['#3f4837', 370, 370, 120, 110], ['#454e3c', 160, 140, 120, 80]
    ];
    for (const [col, x, y, rw, rh] of macchie) {
      g.fillStyle = col;
      g.beginPath(); g.ellipse(x + rw / 2, y + rh / 2, rw / 2, rh / 2, 0.3, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(20,24,18,0.28)'; g.lineWidth = 2;
    for (let i = 0; i < w; i += 128) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke();
    }
  }),

  rimorchio: texCanvas(1024, 512, (g, w, h) => {
    g.fillStyle = '#eceff3'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 24) {
      g.fillStyle = 'rgba(0,0,0,0.045)'; g.fillRect(x, 0, 5, h);
      g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(x + 5, 0, 3, h);
    }
    g.fillStyle = '#b41d2d'; g.fillRect(0, h * 0.64, w, h * 0.085);
    g.fillStyle = '#2d343d'; g.fillRect(0, h * 0.74, w, h * 0.045);
    g.fillStyle = '#2d343d';
    g.font = 'bold 50px sans-serif';
    g.fillText('TRASPORTI DEI BORGHI', 130, h * 0.48);
  }),

  cassone: texCanvas(512, 512, (g, w, h) => {
    g.fillStyle = '#efe9dc'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 22) {
      g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(x, 0, 5, h);
      g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(x + 5, 0, 3, h);
    }
    g.fillStyle = '#1e4d8c'; g.fillRect(0, h * 0.72, w, h * 0.11);
    g.fillStyle = '#d69e2e'; g.fillRect(0, h * 0.835, w, h * 0.03);
  }),

  display: texCanvas(512, 128, (g, w, h) => {
    g.fillStyle = '#111418'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffbe3b';
    g.font = 'bold 46px monospace';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('1 BORGO - STAZIONE', w / 2, h / 2 + 2);
  }),

  displayTreno: texCanvas(512, 128, (g, w, h) => {
    g.fillStyle = '#111418'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffcb47';
    g.font = 'bold 44px monospace';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('LA ROSSA  EX-104', w / 2, h / 2 + 2);
  }),

  gomma: texCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#202226'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#15171a';
    for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 5);
    g.strokeStyle = '#2c2f35'; g.lineWidth = 2;
    for (let x = 0; x < w; x += 32) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 12, h); g.stroke();
    }
  }, 2, 2),
};

// ============================================================================
// MATERIALI CONDIVISI
// ============================================================================
function mat(colore, op = {}) {
  return new THREE.MeshStandardMaterial({
    color: colore,
    roughness: op.r ?? 0.45,
    metalness: op.m ?? 0.15,
    map: op.map ?? null,
    transparent: !!op.tr,
    opacity: op.op ?? 1,
    side: op.doppio ? THREE.DoubleSide : THREE.FrontSide,
    emissive: op.e ?? 0x000000,
    emissiveIntensity: op.ei ?? 1,
  });
}

const MATS = {
  rosso:         mat(0xb81424, { r: 0.22, m: 0.42 }),
  rosso_tex:     mat(0xffffff, { r: 0.24, m: 0.36, map: TEX.trenoRosso }),
  corallo:       mat(0xd62d26, { r: 0.24, m: 0.30 }),
  bianco:        mat(0xf1f3f6, { r: 0.28, m: 0.14 }),
  crema:         mat(0xede5d2, { r: 0.34, m: 0.10 }),
  cassone_tex:   mat(0xffffff, { r: 0.40, m: 0.14, map: TEX.cassone }),
  aereo_tex:     mat(0xffffff, { r: 0.26, m: 0.22, map: TEX.aereoLinea }),
  blu:           mat(0x1e4d8c, { r: 0.26, m: 0.32 }),
  verde_mont:    mat(0x1f5a3f, { r: 0.32, m: 0.22 }),
  oro:           mat(0xd69e2e, { r: 0.30, m: 0.55 }),
  militare:      mat(0xffffff, { r: 0.78, m: 0.08, map: TEX.militare }),
  militare_scuro:mat(0x2f362c, { r: 0.72, m: 0.16 }),
  rimorchio_tex: mat(0xffffff, { r: 0.38, m: 0.18, map: TEX.rimorchio }),
  argento:       mat(0xcad1da, { r: 0.30, m: 0.65 }),
  cromo:         mat(0xe2e7ee, { r: 0.16, m: 0.88 }),
  scuro:         mat(0x262a30, { r: 0.62, m: 0.24 }),
  gomma:         mat(0x222428, { r: 0.88, m: 0.04, map: TEX.gomma }),
  vetro:         mat(0x192c3e, { r: 0.08, m: 0.25, tr: true, op: 0.48 }),
  vetro_opaco:   mat(0x162535, { r: 0.12, m: 0.55 }),
  interno:       mat(0x4b4642, { r: 0.86, m: 0.04 }),
  interno_rosso: mat(0x7c1f2b, { r: 0.84, m: 0.04 }),
  interno_beige: mat(0x8e7960, { r: 0.85, m: 0.04 }),
  faro:          mat(0xfff8e6, { r: 0.15, m: 0.1, e: 0xfff3cc, ei: 1.5 }),
  faro_rosso:    mat(0xc8161d, { r: 0.2, m: 0.1, e: 0xff2222, ei: 1.3 }),
  display:       mat(0xffffff, { r: 0.3, m: 0.1, map: TEX.display, e: 0xffaa22, ei: 0.65 }),
  display_treno: mat(0xffffff, { r: 0.3, m: 0.1, map: TEX.displayTreno, e: 0xffbb33, ei: 0.65 }),
};

// ============================================================================
// UTILITY GEOMETRICHE AVANZATE (lofting con UV simmetriche, profili alari, box smussati)
// ============================================================================
function normalizeGeo(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count;
  if (!g.attributes.uv) {
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  }
  for (const k of Object.keys(g.attributes)) {
    if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
  }
  return g;
}

function ringSuper(y0, y1, hw, segs, pTop = 4, pBot = 4, topScale = 1, zShift = 0) {
  const yc = (y0 + y1) * 0.5;
  const hy = Math.max(0.002, (y1 - y0) * 0.5);
  const pts = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const p = sa >= 0 ? pTop : pBot;
    const inv = 2 / p;
    const zUnit = Math.sign(ca) * Math.pow(Math.abs(ca), inv);
    const yUnit = Math.sign(sa) * Math.pow(Math.abs(sa), inv);
    const tTop = Math.max(0, yUnit);
    const wLocal = hw * (1 - (1 - topScale) * tTop);
    pts.push([yc + yUnit * hy, zShift + zUnit * wLocal]);
  }
  return pts;
}

// Loft lungo asse X con UV simmetriche verticali: u lungo X [0..1], v = altezza normalizzata [0..1]
// Così livree, fasce e oblò disegnati su canvas risultano perfettamente dritti e speculari su entrambi i fianchi!
function makeLoftX(sections, ringSegs, capStart = true, capEnd = true) {
  const rings = sections.map(s =>
    s.pts ? s.pts : ringSuper(s.y0, s.y1, s.hw, ringSegs, s.pTop ?? s.p ?? 4, s.pBot ?? s.p ?? 4, s.topScale ?? 1, s.zShift ?? 0)
  );
  const nSec = sections.length;
  const xMin = sections[0].x, xMax = sections[nSec - 1].x;
  const xSpan = Math.max(0.001, xMax - xMin);
  let yMinG = Infinity, yMaxG = -Infinity;
  for (const r of rings) {
    for (const p of r) {
      if (p[0] < yMinG) yMinG = p[0];
      if (p[0] > yMaxG) yMaxG = p[0];
    }
  }
  const ySpanG = Math.max(0.001, yMaxG - yMinG);

  const pos = [], uvs = [], idx = [];
  for (let i = 0; i < nSec; i++) {
    const x = sections[i].x;
    const u = (x - xMin) / xSpan;
    const ring = rings[i];
    for (let j = 0; j <= ringSegs; j++) {
      const p = ring[j % ringSegs];
      pos.push(x, p[0], p[1]);
      uvs.push(u, (p[0] - yMinG) / ySpanG);
    }
  }
  const stride = ringSegs + 1;
  for (let i = 0; i < nSec - 1; i++) {
    for (let j = 0; j < ringSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      idx.push(a, b, c, a, c, d);
    }
  }
  const sideGeo = new THREE.BufferGeometry();
  sideGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  sideGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  sideGeo.setIndex(idx);
  sideGeo.computeVertexNormals();

  const parts = [normalizeGeo(sideGeo)];

  const addCap = (secIdx, reverse) => {
    const r = rings[secIdx];
    const x = sections[secIdx].x;
    const u = (x - xMin) / xSpan;
    let cy = 0, cz = 0;
    for (const p of r) { cy += p[0]; cz += p[1]; }
    cy /= ringSegs; cz /= ringSegs;
    const vc = (cy - yMinG) / ySpanG;
    const cPos = [], cUv = [];
    for (let j = 0; j < ringSegs; j++) {
      const p0 = r[j], p1 = r[(j + 1) % ringSegs];
      const v0 = (p0[0] - yMinG) / ySpanG;
      const v1 = (p1[0] - yMinG) / ySpanG;
      if (!reverse) {
        cPos.push(x, cy, cz, x, p0[0], p0[1], x, p1[0], p1[1]);
        cUv.push(u, vc, u, v0, u, v1);
      } else {
        cPos.push(x, cy, cz, x, p1[0], p1[1], x, p0[0], p0[1]);
        cUv.push(u, vc, u, v1, u, v0);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(cUv, 2));
    g.computeVertexNormals();
    parts.push(g);
  };

  if (capStart) addCap(0, false);
  if (capEnd) addCap(nSec - 1, true);
  return parts.length === 1 ? parts[0] : mergeGeometries(parts, false);
}

// Profilo alare (airfoil) loftato lungo Z (o lungo +Y con push(..., rx = -Math.PI/2))
function makeWingGeo({
  rootX = 0, rootY = 0, rootZ = 0,
  tipX = -3, tipY = 0.5, tipZ = 14,
  rootChord = 4.5, tipChord = 1.4,
  rootThick = 0.52, tipThick = 0.16,
  segs = 12, mirrorZ = false
}) {
  const foilPts = (chord, thick) => {
    const pts = [];
    for (let i = 0; i < segs; i++) {
      const ang = (i / segs) * Math.PI * 2;
      const xc = 0.5 * (1 + Math.cos(ang));
      const sgn = Math.sin(ang) >= 0 ? 1 : -1;
      const yt = 5 * thick * (0.2969 * Math.sqrt(Math.max(0, 1 - xc)) - 0.126 * (1 - xc) - 0.3516 * (1 - xc) ** 2 + 0.2843 * (1 - xc) ** 3 - 0.1015 * (1 - xc) ** 4);
      const camber = 0.04 * thick * Math.sin(Math.PI * (1 - xc));
      const lx = (xc - 0.5) * chord;
      const ly = camber + sgn * Math.abs(Math.sin(ang)) * Math.max(yt, thick * 0.06);
      pts.push([lx, ly]);
    }
    return pts;
  };

  const rPts = foilPts(rootChord, rootThick);
  const tPts = foilPts(tipChord, tipThick);
  const z0 = mirrorZ ? -rootZ : rootZ;
  const z1 = mirrorZ ? -tipZ : tipZ;

  const pos = [], uvs = [], idx = [];
  for (let s = 0; s < 2; s++) {
    const pts = s === 0 ? rPts : tPts;
    const ox = s === 0 ? rootX : tipX;
    const oy = s === 0 ? rootY : tipY;
    const oz = s === 0 ? z0 : z1;
    for (let j = 0; j <= segs; j++) {
      const p = pts[j % segs];
      pos.push(ox + p[0], oy + p[1], oz);
      uvs.push(j / segs, s);
    }
  }
  const stride = segs + 1;
  for (let j = 0; j < segs; j++) {
    const a = j, b = stride + j, c = stride + j + 1, d = j + 1;
    if (z1 >= z0) idx.push(a, c, b, a, d, c);
    else idx.push(a, b, c, a, c, d);
  }
  const side = new THREE.BufferGeometry();
  side.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  side.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  side.setIndex(idx);
  side.computeVertexNormals();

  const cPos = [], cUv = [];
  for (let j = 0; j < segs; j++) {
    const p0 = tPts[j], p1 = tPts[(j + 1) % segs];
    if (z1 >= z0) cPos.push(tipX, tipY, z1, tipX + p0[0], tipY + p0[1], z1, tipX + p1[0], tipY + p1[1], z1);
    else cPos.push(tipX, tipY, z1, tipX + p1[0], tipY + p1[1], z1, tipX + p0[0], tipY + p0[1], z1);
    cUv.push(0.5, 0.5, 0, 0, 1, 0);
  }
  const cap = new THREE.BufferGeometry();
  cap.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
  cap.setAttribute('uv', new THREE.Float32BufferAttribute(cUv, 2));
  cap.computeVertexNormals();
  return mergeGeometries([normalizeGeo(side), cap], false);
}

// Rettangolo smussato estruso (in leggera usa un semplice BoxGeometry per risparmiare 90% triangoli)
function makeRoundedBox(w, h, d, r = 0.12, curveSegs = 3, bevel = 0.04) {
  const rr = Math.min(r, w * 0.45, h * 0.45);
  const s = new THREE.Shape();
  const hw = w / 2, hh = h / 2;
  s.moveTo(-hw + rr, -hh);
  s.lineTo(hw - rr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rr);
  s.lineTo(hw, hh - rr);
  s.quadraticCurveTo(hw, hh, hw - rr, hh);
  s.lineTo(-hw + rr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rr);
  s.lineTo(-hw, -hh + rr);
  s.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);
  const bv = Math.min(bevel, d * 0.35, rr * 0.8);
  const depth = Math.max(0.01, d - bv * 2);
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: bv > 0.005,
    bevelThickness: bv,
    bevelSize: bv,
    bevelSegments: Math.max(1, Math.min(2, curveSegs)),
    curveSegments: curveSegs
  });
  g.translate(0, 0, -depth / 2);
  return normalizeGeo(g);
}

// ============================================================================
// BUILDER (unisce le geometrie per materiale -> max 8 mesh statiche!)
// ============================================================================
class Builder {
  constructor(q = 'media') {
    this.q = q;
    this.d = det(q);
    this.parts = new Map();
    this.stack = [new THREE.Matrix4()];
  }
  top() { return this.stack[this.stack.length - 1]; }
  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz));
    m.setPosition(x, y, z);
    this.stack.push(new THREE.Matrix4().multiplyMatrices(this.top(), m));
  }
  pop() { this.stack.pop(); }
  add(geo, k) {
    const g = normalizeGeo(geo);
    g.applyMatrix4(this.top());
    if (!this.parts.has(k)) this.parts.set(k, []);
    this.parts.get(k).push(g);
  }
  box(k, w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    this.push(x, y, z, ry, rx, rz);
    this.add(new THREE.BoxGeometry(w, h, d), k);
    this.pop();
  }
  rbox(k, w, h, d, r = 0.12, cs = 3, bv = 0.04, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    if (this.d === 0) {
      this.box(k, w, h, d, x, y, z, ry, rx, rz);
      return;
    }
    const cSeg = this.d === 1 ? Math.min(2, cs) : cs;
    this.push(x, y, z, ry, rx, rz);
    this.add(makeRoundedBox(w, h, d, r, cSeg, bv), k);
    this.pop();
  }
  cyl(k, rt, rb, h, s = 12, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    const ss = this.d === 0 ? Math.min(6, s) : s;
    this.push(x, y, z, ry, rx, rz);
    this.add(new THREE.CylinderGeometry(rt, rb, h, ss), k);
    this.pop();
  }
  sfera(k, r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, s = 12) {
    const ss = this.d === 0 ? Math.min(6, s) : s;
    this.push(x, y, z);
    this.add(new THREE.SphereGeometry(r, ss, Math.max(4, Math.round(ss * 0.65))).scale(sx, sy, sz), k);
    this.pop();
  }
  toro(k, R, t, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 16, arco = Math.PI * 2) {
    const ss = this.d === 0 ? Math.min(6, s) : s;
    const rSeg = this.d === 0 ? 4 : Math.max(4, Math.min(8, Math.round(ss * 0.45)));
    this.push(x, y, z, ry, rx, rz);
    this.add(new THREE.TorusGeometry(R, t, rSeg, ss, arco), k);
    this.pop();
  }
  // Passaruota ad arco superiore (semicerchio 0..PI, non scende mai sotto y = 0!)
  passaruota(k, rRuota, x, z, s = 12) {
    if (this.d === 0) return;
    this.toro(k, rRuota + 0.07, 0.065, x, rRuota + 0.03, z, 0, 0, 0, s, Math.PI);
  }
  loftX(k, sections, ringSegs, capStart = true, capEnd = true) {
    this.add(makeLoftX(sections, ringSegs, capStart, capEnd), k);
  }
  wing(k, opts) {
    this.add(makeWingGeo(opts), k);
  }
  build(gruppo = new THREE.Group()) {
    for (const [k, geos] of this.parts) {
      if (!geos.length) continue;
      const mesh = new THREE.Mesh(mergeGeometries(geos, false), MATS[k]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      gruppo.add(mesh);
    }
    return gruppo;
  }
}

// ============================================================================
// PARTI MOBILI CONDIVISE (ruote, assali ferroviari, specchietti)
// ============================================================================
function creaRuotaStradale(nome, r, larg, x, z, q, op = {}) {
  const g = new THREE.Group();
  g.name = nome;
  g.position.set(x, r, z);
  const d = det(q);
  const radSeg = seg(q, 20, 12, 8);
  const b = new Builder(q);
  const rimMat = op.rimMat || 'cromo';
  const rRim = r * (op.rimRatio ?? 0.58);

  if (d === 0) {
    // Versione leggera: 1 cilindro gomma + 1 mozzo (<= 64 triangoli totali!)
    const wTot = op.dual ? larg * 1.9 : larg;
    b.cyl('gomma', r, r, wTot, 8, 0, 0, 0, 0, Math.PI / 2, 0);
    b.cyl(rimMat, rRim, rRim, wTot + 0.01, 6, 0, 0, 0, 0, Math.PI / 2, 0);
    b.build(g);
    return g;
  }

  const creaSingolo = zOff => {
    const hw = larg * 0.5;
    const pts = [
      new THREE.Vector2(rRim * 0.96, -hw * 0.84),
      new THREE.Vector2(r * 0.84, -hw),
      new THREE.Vector2(r * 0.98, -hw * 0.82),
      new THREE.Vector2(r, -hw * 0.55),
      new THREE.Vector2(r, hw * 0.55),
      new THREE.Vector2(r * 0.98, hw * 0.82),
      new THREE.Vector2(r * 0.84, hw),
      new THREE.Vector2(rRim * 0.96, hw * 0.84),
    ];
    const tireGeo = new THREE.LatheGeometry(pts, radSeg);
    tireGeo.rotateX(Math.PI / 2);
    b.push(0, 0, zOff);
    b.add(tireGeo, 'gomma');
    b.cyl(rimMat, rRim, rRim, larg * 0.68, Math.max(8, Math.round(radSeg * 0.75)), 0, 0, 0, 0, Math.PI / 2, 0);
    const sideSign = z >= 0 ? 1 : -1;
    b.cyl(rimMat, rRim * 0.34, rRim * 0.38, larg * 0.82, 8, 0, 0, sideSign * larg * 0.04, 0, Math.PI / 2, 0);
    const nRazze = d === 2 ? (op.truck ? 6 : 5) : 4;
    for (let i = 0; i < nRazze; i++) {
      const a = (i / nRazze) * Math.PI * 2;
      b.box(rimMat, rRim * 0.78, rRim * 0.16, larg * 0.14,
        Math.cos(a) * rRim * 0.42, Math.sin(a) * rRim * 0.42, sideSign * larg * 0.32, 0, 0, a);
    }
    b.pop();
  };

  if (op.dual) {
    const gap = larg * 0.54;
    creaSingolo(-gap);
    creaSingolo(gap);
  } else {
    creaSingolo(0);
  }
  b.build(g);
  return g;
}

// Assale ferroviario completo con bordino interno a raggio r (base esatta y = 0.00!)
function creaAssaleTreno(nome, r, scartamento, x, q) {
  const g = new THREE.Group();
  g.name = nome;
  g.position.set(x, r, 0);
  const d = det(q);
  const radSeg = seg(q, 20, 12, 8);
  const b = new Builder(q);
  const hz = scartamento * 0.5;
  b.cyl('scuro', 0.085, 0.085, scartamento + 0.18, d === 0 ? 6 : 8, 0, 0, 0, 0, Math.PI / 2, 0);
  for (const s of [-1, 1]) {
    // Battistrada leggermente rientrato (r - 0.02), bordino interno esatto a r -> min.y = 0.00!
    b.cyl('cromo', r - 0.02, r - 0.02, 0.12, radSeg, 0, 0, s * hz, 0, Math.PI / 2, 0);
    if (d >= 1) {
      b.cyl('cromo', r, r, 0.028, radSeg, 0, 0, s * (hz - 0.068), 0, Math.PI / 2, 0);
      b.cyl('scuro', r * 0.62, r * 0.62, 0.14, 8, 0, 0, s * hz, 0, Math.PI / 2, 0);
    }
  }
  b.build(g);
  return g;
}

function aggiungiSpecchietti(b, q, x, y, halfW, braccio = 0.24, wSpec = 0.14, hSpec = 0.32, kVetroSpec = 'argento') {
  if (det(q) === 0) return;
  for (const s of [-1, 1]) {
    b.box('scuro', 0.04, 0.035, braccio, x, y + hSpec * 0.35, s * (halfW + braccio * 0.45));
    b.box('scuro', 0.04, 0.035, braccio, x, y - hSpec * 0.35, s * (halfW + braccio * 0.45));
    b.rbox('scuro', 0.08, hSpec, wSpec, 0.03, 2, 0.015, x - 0.02, y, s * (halfW + braccio + wSpec * 0.35));
    if (det(q) === 2) {
      b.box(kVetroSpec, 0.015, hSpec * 0.84, wSpec * 0.82, x - 0.062, y, s * (halfW + braccio + wSpec * 0.35));
    }
  }
}

// ============================================================================
// 1. TRENO_TESTA — Treno rosso alta velocità (motrice di testa, 25 m)
// Materiali statici (7): rosso_tex, scuro, argento, vetro, interno_rosso, faro, faro_rosso
// ============================================================================
function creaTrenoTesta(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q);
  const rs = seg(q, 24, 16, 8);
  const kVetro = d === 0 ? 'vetro_opaco' : 'vetro';
  const scart = 1.44;
  const rRuota = 0.46;

  // Carrozzeria scolpita con muso aerodinamico fluido
  const sezioni = d === 0
    ? [
        { x: -12.35, y0: 0.72, y1: 3.85, hw: 1.48, pTop: 4.5, pBot: 5.5, topScale: 0.90 },
        { x:  +6.20, y0: 0.70, y1: 3.88, hw: 1.50, pTop: 4.5, pBot: 5.5, topScale: 0.90 },
        { x:  +9.20, y0: 0.58, y1: 3.00, hw: 1.36, pTop: 2.8, pBot: 4.0, topScale: 0.76 },
        { x: +11.40, y0: 0.52, y1: 1.75, hw: 0.92, pTop: 2.2, pBot: 2.8, topScale: 0.66 },
        { x: +12.48, y0: 0.72, y1: 1.08, hw: 0.24, pTop: 2.0, pBot: 2.0, topScale: 0.74 },
      ]
    : [
        { x: -12.35, y0: 0.72, y1: 3.85, hw: 1.48, pTop: 4.5, pBot: 5.5, topScale: 0.90 },
        { x: -11.50, y0: 0.70, y1: 3.88, hw: 1.50, pTop: 4.5, pBot: 5.5, topScale: 0.90 },
        { x:  +5.80, y0: 0.70, y1: 3.88, hw: 1.50, pTop: 4.5, pBot: 5.5, topScale: 0.90 },
        { x:  +7.20, y0: 0.68, y1: 3.74, hw: 1.47, pTop: 3.6, pBot: 5.0, topScale: 0.86 },
        { x:  +8.50, y0: 0.62, y1: 3.30, hw: 1.41, pTop: 3.0, pBot: 4.2, topScale: 0.78 },
        { x:  +9.70, y0: 0.56, y1: 2.68, hw: 1.30, pTop: 2.6, pBot: 3.6, topScale: 0.72 },
        { x: +10.80, y0: 0.52, y1: 2.04, hw: 1.10, pTop: 2.3, pBot: 3.0, topScale: 0.68 },
        { x: +11.75, y0: 0.54, y1: 1.52, hw: 0.78, pTop: 2.1, pBot: 2.5, topScale: 0.68 },
        { x: +12.32, y0: 0.66, y1: 1.18, hw: 0.40, pTop: 2.0, pBot: 2.0, topScale: 0.74 },
        { x: +12.50, y0: 0.78, y1: 1.00, hw: 0.16, pTop: 2.0, pBot: 2.0, topScale: 0.80 },
      ];
  b.loftX('rosso_tex', sezioni, rs, true, true);

  // Carena inferiore scura + tetto carenato
  if (d >= 1) {
    b.loftX('scuro', [
      { x: -12.10, y0: 0.44, y1: 0.95, hw: 1.38, pTop: 5, pBot: 4, topScale: 1.02 },
      { x:  +7.40, y0: 0.44, y1: 0.95, hw: 1.38, pTop: 5, pBot: 4, topScale: 1.02 },
      { x: +10.20, y0: 0.42, y1: 0.86, hw: 1.16, pTop: 3.5, pBot: 3, topScale: 1.02 },
      { x: +11.80, y0: 0.46, y1: 0.74, hw: 0.64, pTop: 2.5, pBot: 2.5, topScale: 1.0 },
    ], seg(q, 14, 10, 6), true, true);
  } else {
    b.box('scuro', 22.0, 0.45, 2.65, -0.6, 0.66, 0);
  }
  b.rbox('scuro', 16.4, 0.18, 2.05, 0.08, 2, 0.04, -3.2, 3.88, 0);
  b.rbox('argento', 17.6, 0.10, 3.03, 0.04, 2, 0.02, -3.3, 1.56, 0);

  // Parabrezza cabina scolpito
  b.loftX(kVetro, [
    { x: +7.50, y0: 2.25, y1: 3.58, hw: 1.34, pTop: 3.2, pBot: 3.8, topScale: 0.82 },
    { x: +8.75, y0: 2.15, y1: 3.16, hw: 1.24, pTop: 2.8, pBot: 3.4, topScale: 0.76 },
    { x: +9.85, y0: 2.06, y1: 2.56, hw: 1.02, pTop: 2.4, pBot: 2.8, topScale: 0.72 },
  ], seg(q, 16, 12, 6), false, true);

  // Fascia finestrini laterali
  for (const s of [-1, 1]) {
    b.box('scuro', 17.8, 1.10, 0.06, -3.2, 2.48, s * 1.48);
    if (d === 0) {
      b.box(kVetro, 16.2, 0.88, 0.05, -2.8, 2.48, s * 1.50);
    } else {
      const nFin = d === 2 ? 9 : 7;
      for (let i = 0; i < nFin; i++) {
        const fx = -10.4 + i * (15.2 / nFin);
        b.rbox(kVetro, (13.8 / nFin), 0.88, 0.05, 0.12, 2, 0.015, fx, 2.48, s * 1.50);
      }
      b.rbox(kVetro, 1.55, 0.82, 0.05, 0.12, 2, 0.015, 6.7, 2.56, s * 1.48);
    }
  }

  // Interni visibili (cabina + passeggeri)
  if (d >= 1) {
    b.box('scuro', 17.4, 0.12, 2.60, -3.0, 1.26, 0);
    b.rbox('scuro', 0.9, 0.75, 1.9, 0.08, 2, 0.03, 8.2, 1.75, 0);
    b.rbox('interno_rosso', 0.55, 1.05, 0.62, 0.08, 2, 0.03, 7.1, 1.88, 0);
    const nFile = d === 2 ? 9 : 5;
    for (let i = 0; i < nFile; i++) {
      const sx = -10.5 + i * (14.6 / nFile);
      for (const zSeat of [-0.88, 0.88]) {
        b.box('interno_rosso', 0.42, 0.78, 0.88, sx, 1.95, zSeat);
        b.box('interno_rosso', 0.52, 0.16, 0.88, sx + 0.18, 1.56, zSeat);
        if (d === 2) b.box('argento', 0.16, 0.24, 0.82, sx - 0.15, 2.44, zSeat);
      }
    }
    if (d === 2) {
      b.box('argento', 15.0, 0.07, 0.48, -3.2, 3.12, -1.05);
      b.box('argento', 15.0, 0.07, 0.48, -3.2, 3.12, 1.05);
    }
  }

  // Fari LED anteriori, sportello gancio, soffietto coda, pantografo
  for (const s of [-1, 1]) {
    b.rbox('faro', 0.62, 0.14, 0.28, 0.05, 2, 0.02, 11.25, 1.38, s * 0.76, s * -0.45, 0, -0.30);
    b.box('faro_rosso', 0.16, 0.10, 0.12, 11.15, 1.24, s * 0.82, s * -0.45, 0, -0.25);
  }
  b.rbox('faro', 0.16, 0.12, 0.42, 0.04, 2, 0.01, 7.62, 3.55, 0, 0, 0, -0.45);
  b.rbox('argento', 0.52, 0.24, 0.84, 0.08, 2, 0.02, 12.14, 0.86, 0);
  b.rbox('scuro', 0.36, 2.55, 1.85, 0.18, 2, 0.05, -12.34, 2.25, 0);

  if (d >= 1) {
    b.push(-8.8, 3.92, 0);
    b.box('scuro', 1.4, 0.12, 1.3, 0, 0.06, 0);
    b.cyl('argento', 0.03, 0.03, 1.45, 6, -0.22, 0.22, 0.45, 0, 0, -1.25);
    b.cyl('argento', 0.03, 0.03, 1.45, 6, -0.22, 0.22, -0.45, 0, 0, -1.25);
    b.cyl('argento', 0.025, 0.025, 1.35, 6, 0.15, 0.42, 0.42, 0, 0, 1.28);
    b.cyl('argento', 0.025, 0.025, 1.35, 6, 0.15, 0.42, -0.42, 0, 0, 1.28);
    b.box('argento', 0.14, 0.05, 1.55, -0.25, 0.55, 0);
    b.box('scuro', 0.08, 0.04, 1.40, -0.25, 0.59, 0);
    b.pop();
  }

  // Carrelli bogie
  for (const bx of [-8.6, 5.2]) {
    b.box('scuro', 3.4, 0.24, 1.85, bx, 0.56, 0);
    b.box('scuro', 0.85, 0.35, 1.95, bx, 0.66, 0);
    if (d === 2) {
      for (const s of [-1, 1]) {
        b.cyl('argento', 0.12, 0.12, 0.28, 8, bx - 0.3, 0.68, s * 0.94);
        b.cyl('argento', 0.12, 0.12, 0.28, 8, bx + 0.3, 0.68, s * 0.94);
      }
    }
  }
  b.build(g);

  // Parti mobili: 4 assali + 2 porte scorrevoli
  [6.45, 3.95, -7.35, -9.85].forEach((ax, i) => g.add(creaAssaleTreno(`ruota_${i + 1}`, rRuota, scart, ax, q)));
  const creaPortaTreno = (nome, px) => {
    const pg = new THREE.Group();
    pg.name = nome;
    pg.position.set(px, 2.02, 1.51);
    const pb = new Builder(q);
    pb.rbox('rosso', 1.02, 2.15, 0.06, 0.06, 2, 0.015, 0, 0, 0);
    pb.rbox(kVetro, 0.58, 0.92, 0.075, 0.08, 2, 0.01, 0, 0.36, 0);
    pb.box('argento', 1.0, 0.08, 0.07, 0, -0.46, 0);
    pb.build(pg);
    return pg;
  };
  g.add(creaPortaTreno('porta_1', 4.85));
  g.add(creaPortaTreno('porta_2', -11.25));
  return g;
}

// ============================================================================
// 2. TRENO_CARROZZA — Carrozza intermedia alta velocità (25 m)
// Materiali statici (6): rosso_tex, scuro, argento, vetro, display_treno, interno_rosso
// ============================================================================
function creaTrenoCarrozza(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q);
  const rs = seg(q, 24, 16, 8);
  const kVetro = d === 0 ? 'vetro_opaco' : 'vetro';
  const scart = 1.44;
  const rRuota = 0.46;

  b.loftX('rosso_tex', [
    { x: -12.18, y0: 0.72, y1: 3.85, hw: 1.48, pTop: 4.5, pBot: 5.5, topScale: 0.90 },
    { x: -11.60, y0: 0.70, y1: 3.88, hw: 1.50, pTop: 4.5, pBot: 5.5, topScale: 0.90 },
    { x: +11.60, y0: 0.70, y1: 3.88, hw: 1.50, pTop: 4.5, pBot: 5.5, topScale: 0.90 },
    { x: +12.18, y0: 0.72, y1: 3.85, hw: 1.48, pTop: 4.5, pBot: 5.5, topScale: 0.90 },
  ], rs, true, true);

  if (d >= 1) {
    b.loftX('scuro', [
      { x: -11.6, y0: 0.44, y1: 0.95, hw: 1.38, pTop: 5, pBot: 4, topScale: 1.02 },
      { x: +11.6, y0: 0.44, y1: 0.95, hw: 1.38, pTop: 5, pBot: 4, topScale: 1.02 },
    ], seg(q, 14, 10, 6), true, true);
  } else {
    b.box('scuro', 23.0, 0.46, 2.68, 0, 0.67, 0);
  }

  b.rbox('scuro', 21.5, 0.18, 2.02, 0.08, 2, 0.04, 0, 3.88, 0);
  b.rbox('argento', 23.6, 0.10, 3.03, 0.04, 2, 0.02, 0, 1.56, 0);
  b.rbox('scuro', 0.36, 2.55, 1.85, 0.18, 2, 0.05, -12.32, 2.25, 0);
  b.rbox('scuro', 0.36, 2.55, 1.85, 0.18, 2, 0.05, +12.32, 2.25, 0);

  for (const s of [-1, 1]) {
    b.box('scuro', 21.0, 1.10, 0.06, 0, 2.48, s * 1.48);
    if (d === 0) {
      b.box(kVetro, 19.6, 0.88, 0.05, 0, 2.48, s * 1.50);
    } else {
      const nFin = d === 2 ? 11 : 8;
      for (let i = 0; i < nFin; i++) {
        const fx = -9.4 + i * (18.8 / (nFin - 1));
        b.rbox(kVetro, (16.5 / nFin), 0.88, 0.05, 0.12, 2, 0.015, fx, 2.48, s * 1.50);
      }
      b.box('display_treno', 1.1, 0.24, 0.04, 0, 3.24, s * 1.47);
    }
  }

  if (d >= 1) {
    b.box('scuro', 22.8, 0.12, 2.60, 0, 1.26, 0);
    const nFile = d === 2 ? 12 : 6;
    for (let i = 0; i < nFile; i++) {
      const sx = -9.5 + i * (19.0 / (nFile - 1));
      for (const zSeat of [-0.88, 0.88]) {
        b.box('interno_rosso', 0.42, 0.78, 0.88, sx, 1.95, zSeat);
        b.box('interno_rosso', 0.52, 0.16, 0.88, sx + 0.16, 1.56, zSeat);
        if (d === 2) b.box('argento', 0.16, 0.24, 0.82, sx - 0.15, 2.44, zSeat);
      }
      if (d === 2 && i % 2 === 0 && i < nFile - 1) {
        for (const zSeat of [-0.95, 0.95]) b.box('argento', 0.48, 0.05, 0.72, sx + 0.85, 1.88, zSeat);
      }
    }
    if (d === 2) {
      b.box('argento', 20.6, 0.07, 0.48, 0, 3.12, -1.05);
      b.box('argento', 20.6, 0.07, 0.48, 0, 3.12, 1.05);
    }
  }

  for (const bx of [-8.6, 8.6]) {
    b.box('scuro', 3.4, 0.24, 1.85, bx, 0.56, 0);
    b.box('scuro', 0.85, 0.35, 1.95, bx, 0.66, 0);
    if (d === 2) {
      for (const s of [-1, 1]) {
        b.cyl('argento', 0.12, 0.12, 0.28, 8, bx - 0.3, 0.68, s * 0.94);
        b.cyl('argento', 0.12, 0.12, 0.28, 8, bx + 0.3, 0.68, s * 0.94);
      }
    }
  }
  b.build(g);

  [9.85, 7.35, -7.35, -9.85].forEach((ax, i) => g.add(creaAssaleTreno(`ruota_${i + 1}`, rRuota, scart, ax, q)));
  const creaPorta = (nome, px) => {
    const pg = new THREE.Group();
    pg.name = nome;
    pg.position.set(px, 2.02, 1.51);
    const pb = new Builder(q);
    pb.rbox('rosso', 1.02, 2.15, 0.06, 0.06, 2, 0.015, 0, 0, 0);
    pb.rbox(kVetro, 0.58, 0.92, 0.075, 0.08, 2, 0.01, 0, 0.36, 0);
    pb.box('argento', 1.0, 0.08, 0.07, 0, -0.46, 0);
    pb.build(pg);
    return pg;
  };
  g.add(creaPorta('porta_1', 11.15));
  g.add(creaPorta('porta_2', -11.15));
  return g;
}

// ============================================================================
// 3. TRENO_MONTAGNA — Automotrice alpina panoramica (16.5 m)
// Materiali statici (8): verde_mont, crema, rosso, scuro, vetro, faro, faro_rosso, interno_beige
// ============================================================================
function creaTrenoMontagna(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q);
  const rs = seg(q, 20, 14, 8);
  const kVetro = d === 0 ? 'vetro_opaco' : 'vetro';
  const scart = 1.32;
  const rRuota = 0.40;

  b.loftX('verde_mont', [
    { x: -8.20, y0: 0.86, y1: 1.72, hw: 1.14, pTop: 3.5, pBot: 3.5, topScale: 1.05 },
    { x: -7.50, y0: 0.72, y1: 1.88, hw: 1.40, pTop: 4.5, pBot: 4.5, topScale: 1.0 },
    { x: +7.50, y0: 0.72, y1: 1.88, hw: 1.40, pTop: 4.5, pBot: 4.5, topScale: 1.0 },
    { x: +8.20, y0: 0.86, y1: 1.72, hw: 1.14, pTop: 3.5, pBot: 3.5, topScale: 1.05 },
  ], rs, true, true);

  b.loftX('crema', [
    { x: -7.95, y0: 1.72, y1: 3.38, hw: 1.24, pTop: 3.2, pBot: 4.5, topScale: 0.86 },
    { x: -7.20, y0: 1.80, y1: 3.52, hw: 1.40, pTop: 3.5, pBot: 5.0, topScale: 0.84 },
    { x: +7.20, y0: 1.80, y1: 3.52, hw: 1.40, pTop: 3.5, pBot: 5.0, topScale: 0.84 },
    { x: +7.95, y0: 1.72, y1: 3.38, hw: 1.24, pTop: 3.2, pBot: 4.5, topScale: 0.86 },
  ], rs, true, true);

  b.rbox('rosso', 15.6, 0.14, 2.84, 0.06, 2, 0.02, 0, 1.82, 0);

  for (const s of [-1, 1]) {
    b.box('scuro', 13.8, 1.28, 0.06, 0, 2.58, s * 1.38);
    if (d === 0) {
      b.box(kVetro, 12.8, 1.12, 0.05, 0, 2.58, s * 1.39);
    } else {
      const nFin = d === 2 ? 6 : 5;
      for (let i = 0; i < nFin; i++) {
        const fx = -5.4 + i * (10.8 / (nFin - 1));
        b.rbox(kVetro, 1.65, 1.14, 0.06, 0.12, 2, 0.015, fx, 2.58, s * 1.39);
        b.box(kVetro, 1.55, 0.34, 0.05, fx, 3.28, s * 1.24, 0, s * -0.58, 0);
      }
    }
  }

  for (const sx of [-1, 1]) {
    b.rbox(kVetro, 0.08, 1.18, 2.15, 0.14, 2, 0.02, sx * 7.82, 2.56, 0, 0, 0, sx * -0.18);
    b.rbox('scuro', 0.65, 0.42, 2.18, 0.06, 2, 0.02, sx * 7.88, 0.56, 0, 0, 0, sx * 0.25);
    for (const sz of [-0.72, 0.72]) {
      b.cyl('scuro', 0.16, 0.16, 0.14, 8, sx * 8.15, 1.28, sz, 0, 0, Math.PI / 2);
      b.cyl(sx > 0 ? 'faro' : 'faro_rosso', 0.12, 0.12, 0.16, 8, sx * 8.17, 1.28, sz, 0, 0, Math.PI / 2);
    }
    if (d >= 1) {
      b.cyl(sx > 0 ? 'faro' : 'faro_rosso', 0.11, 0.11, 0.12, 8, sx * 7.62, 3.30, 0, 0, 0, Math.PI / 2);
    }
  }

  if (d >= 1) {
    b.box('scuro', 15.0, 0.12, 2.40, 0, 1.18, 0);
    const nFile = d === 2 ? 7 : 4;
    for (let i = 0; i < nFile; i++) {
      const sx = -5.2 + i * (10.4 / (nFile - 1));
      for (const sz of [-0.78, 0.78]) {
        b.box('interno_beige', 0.44, 0.78, 0.82, sx, 1.82, sz);
        b.box('interno_beige', 0.52, 0.16, 0.82, sx + 0.16, 1.44, sz);
      }
    }
    b.box('scuro', 0.65, 0.72, 1.75, 7.05, 1.62, 0);
    b.box('scuro', 0.65, 0.72, 1.75, -7.05, 1.62, 0);
  }

  b.rbox('scuro', 4.6, 0.22, 1.55, 0.06, 2, 0.02, -2.5, 3.58, 0);
  b.rbox('scuro', 2.4, 0.20, 1.45, 0.06, 2, 0.02, 3.2, 3.57, 0);
  if (d >= 1) {
    b.push(0.4, 3.54, 0);
    b.box('scuro', 1.1, 0.10, 1.1, 0, 0.05, 0);
    b.cyl('rosso', 0.03, 0.03, 1.1, 6, -0.18, 0.22, 0.38, 0, 0, -1.15);
    b.cyl('rosso', 0.03, 0.03, 1.1, 6, -0.18, 0.22, -0.38, 0, 0, -1.15);
    b.cyl('rosso', 0.025, 0.025, 1.0, 6, 0.14, 0.42, 0.34, 0, 0, 1.15);
    b.cyl('rosso', 0.025, 0.025, 1.0, 6, 0.14, 0.42, -0.34, 0, 0, 1.15);
    b.box('scuro', 0.12, 0.05, 1.42, -0.15, 0.54, 0);
    b.pop();
  }

  for (const bx of [-4.8, 4.8]) {
    b.box('scuro', 2.6, 0.24, 1.72, bx, 0.52, 0);
    b.box('scuro', 0.7, 0.32, 1.80, bx, 0.62, 0);
  }
  b.build(g);

  [5.75, 3.85, -3.85, -5.75].forEach((ax, i) => g.add(creaAssaleTreno(`ruota_${i + 1}`, rRuota, scart, ax, q)));
  const creaPortaMont = (nome, px) => {
    const pg = new THREE.Group();
    pg.name = nome;
    pg.position.set(px, 1.98, 1.42);
    const pb = new Builder(q);
    pb.rbox('verde_mont', 1.18, 1.05, 0.06, 0.05, 2, 0.015, 0, -0.52, 0);
    pb.rbox('crema', 1.18, 1.05, 0.06, 0.05, 2, 0.015, 0, 0.52, 0);
    pb.rbox(kVetro, 0.88, 0.88, 0.075, 0.08, 2, 0.01, 0, 0.48, 0);
    pb.build(pg);
    return pg;
  };
  g.add(creaPortaMont('porta_1', 3.4));
  g.add(creaPortaMont('porta_2', -3.4));
  return g;
}

// ============================================================================
// 4. AEREO_LINEA — Aereo di linea bimotore (~38 m)
// Materiali statici (8): aereo_tex, bianco, rosso, vetro, scuro, cromo, faro, faro_rosso
// ============================================================================
function creaAereoLinea(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q);
  const rs = seg(q, 24, 16, 8);
  const kVetro = d === 0 ? 'vetro_opaco' : 'vetro';
  const yFus = 3.72;

  // Fusoliera con radome arrotondato da vero aereo di linea (37.8 m)
  const fusSez = d === 0
    ? [
        { x: -18.80, y0: yFus + 0.55, y1: yFus + 0.88, hw: 0.18, p: 2 },
        { x: -12.50, y0: yFus - 1.10, y1: yFus + 1.80, hw: 1.50, p: 2 },
        { x:  -7.50, y0: yFus - 1.98, y1: yFus + 2.04, hw: 1.96, p: 2.1 },
        { x: +12.50, y0: yFus - 1.98, y1: yFus + 2.04, hw: 1.96, p: 2.1 },
        { x: +16.40, y0: yFus - 1.48, y1: yFus + 1.24, hw: 1.48, p: 2.0 },
        { x: +18.30, y0: yFus - 0.85, y1: yFus + 0.35, hw: 0.72, p: 2.0 },
        { x: +18.85, y0: yFus - 0.45, y1: yFus - 0.05, hw: 0.22, p: 2.0 },
      ]
    : [
        { x: -18.85, y0: yFus + 0.56, y1: yFus + 0.86, hw: 0.16, p: 2 },
        { x: -17.10, y0: yFus + 0.15, y1: yFus + 1.26, hw: 0.58, p: 2 },
        { x: -14.00, y0: yFus - 0.65, y1: yFus + 1.66, hw: 1.22, p: 2 },
        { x: -10.00, y0: yFus - 1.55, y1: yFus + 1.98, hw: 1.82, p: 2.1 },
        { x:  -7.50, y0: yFus - 1.98, y1: yFus + 2.04, hw: 1.96, p: 2.1 },
        { x: +12.20, y0: yFus - 1.98, y1: yFus + 2.04, hw: 1.96, p: 2.1 },
        { x: +14.40, y0: yFus - 1.88, y1: yFus + 1.88, hw: 1.86, p: 2.1 },
        { x: +16.10, y0: yFus - 1.62, y1: yFus + 1.32, hw: 1.54, p: 2.0 },
        { x: +17.40, y0: yFus - 1.24, y1: yFus + 0.72, hw: 1.12, p: 2.0 },
        { x: +18.25, y0: yFus - 0.88, y1: yFus + 0.28, hw: 0.72, p: 2.0 },
        { x: +18.70, y0: yFus - 0.60, y1: yFus + 0.02, hw: 0.38, p: 2.0 },
        { x: +18.90, y0: yFus - 0.42, y1: yFus - 0.14, hw: 0.16, p: 2.0 },
      ];
  b.loftX('aereo_tex', fusSez, rs, true, true);

  // Carena ventrale attacco ali
  if (d >= 1) {
    b.loftX('bianco', [
      { x: -4.8, y0: yFus - 2.18, y1: yFus - 0.70, hw: 1.55, p: 2.5 },
      { x: -2.0, y0: yFus - 2.26, y1: yFus - 0.45, hw: 2.10, p: 2.8 },
      { x: +3.2, y0: yFus - 2.26, y1: yFus - 0.45, hw: 2.10, p: 2.8 },
      { x: +6.0, y0: yFus - 2.10, y1: yFus - 0.80, hw: 1.45, p: 2.4 },
    ], seg(q, 14, 10, 6), true, true);
  }

  // Parabrezza cabina di pilotaggio a fascia panoramica + interni cockpit
  b.loftX(kVetro, [
    { x: +14.80, y0: yFus + 0.62, y1: yFus + 1.42, hw: 1.48, pTop: 2.4, pBot: 2.4, topScale: 0.86 },
    { x: +16.05, y0: yFus + 0.44, y1: yFus + 1.18, hw: 1.32, pTop: 2.2, pBot: 2.2, topScale: 0.82 },
    { x: +16.78, y0: yFus + 0.28, y1: yFus + 0.84, hw: 1.02, pTop: 2.0, pBot: 2.0, topScale: 0.82 },
  ], seg(q, 14, 10, 6), false, true);
  if (d >= 1) {
    b.box('scuro', 0.8, 0.55, 1.5, 15.8, yFus + 0.48, 0);
    b.box('scuro', 0.45, 0.78, 0.48, 15.0, yFus + 0.68, -0.46);
    b.box('scuro', 0.45, 0.78, 0.48, 15.0, yFus + 0.68, +0.46);
  }

  // Ali principali con profilo alare, winglet cremisi e 2 motori turbofan
  const wSeg = seg(q, 14, 10, 6);
  for (const m of [false, true]) {
    const s = m ? -1 : 1;
    b.wing('bianco', {
      rootX: +0.9, rootY: yFus - 1.35, rootZ: 1.75,
      tipX: -5.4, tipY: yFus + 0.25, tipZ: 17.3,
      rootChord: 6.2, tipChord: 1.55,
      rootThick: 0.68, tipThick: 0.18,
      segs: wSeg, mirrorZ: m
    });
    b.wing('rosso', {
      rootX: -5.4, rootY: yFus + 0.25, rootZ: 17.25,
      tipX: -6.45, tipY: yFus + 2.25, tipZ: 17.85,
      rootChord: 1.55, tipChord: 0.52,
      rootThick: 0.16, tipThick: 0.08,
      segs: seg(q, 10, 8, 6), mirrorZ: m
    });
    if (d >= 1) {
      for (const [fx, fy, fz] of [[-1.6, yFus - 1.15, 5.2], [-3.1, yFus - 0.72, 9.2], [-4.5, yFus - 0.30, 12.8]]) {
        b.sfera('bianco', 0.22, fx, fy, s * fz, 4.2, 0.75, 0.75, 8);
      }
      b.sfera(s > 0 ? 'faro' : 'faro_rosso', 0.12, -5.2, yFus + 0.32, s * 17.35, 1.6, 0.8, 0.8, 6);
    }

    // Motore turbofan sotto l'ala
    const engX = 1.9, engY = 2.02, engZ = s * 5.75;
    b.rbox('bianco', 3.4, 1.05, 0.42, 0.08, 2, 0.03, engX - 0.5, engY + 0.92, engZ);
    const nacSeg = seg(q, 18, 12, 8);
    b.push(engX, engY, engZ);
    if (d === 0) {
      b.cyl('bianco', 1.05, 0.85, 4.0, 8, 0, 0, 0, 0, 0, Math.PI / 2);
      b.cyl('scuro', 0.85, 0.80, 0.3, 8, 1.92, 0, 0, 0, 0, Math.PI / 2);
      b.cyl('scuro', 0.62, 0.74, 0.8, 8, -2.25, 0, 0, 0, 0, Math.PI / 2);
    } else {
      b.loftX('bianco', [
        { x: -2.05, y0: -0.78, y1: 0.78, hw: 0.78, p: 2 },
        { x: -0.90, y0: -1.06, y1: 1.06, hw: 1.06, p: 2 },
        { x: +1.15, y0: -1.12, y1: 1.12, hw: 1.12, p: 2 },
        { x: +2.05, y0: -0.98, y1: 0.98, hw: 0.98, p: 2 },
      ], nacSeg, false, false);
      b.toro('cromo', 0.98, 0.13, 2.04, 0, 0, 0, Math.PI / 2, 0, nacSeg);
      b.cyl('scuro', 0.88, 0.82, 0.45, nacSeg, 1.62, 0, 0, 0, 0, Math.PI / 2);
      b.cyl('cromo', 0.06, 0.28, 0.52, 10, 1.78, 0, 0, 0, 0, -Math.PI / 2);
      const nPale = d === 2 ? 12 : 8;
      for (let i = 0; i < nPale; i++) {
        const a = (i / nPale) * Math.PI * 2;
        b.box('cromo', 0.05, 0.68, 0.15, 1.56, Math.sin(a) * 0.48, Math.cos(a) * 0.48, 0.25, a, 0);
      }
      b.cyl('scuro', 0.62, 0.76, 0.95, nacSeg, -2.38, 0, 0, 0, 0, Math.PI / 2);
      b.cyl('cromo', 0.12, 0.42, 0.85, 8, -2.95, 0, 0, 0, 0, Math.PI / 2);
    }
    b.pop();
  }

  // Deriva verticale cremisi RIVOLTA VERSO L'ALTO (rx = -Math.PI/2 -> +Z diventa +Y!)
  b.push(0, yFus + 1.15, 0, 0, -Math.PI / 2, 0);
  b.wing('rosso', {
    rootX: -14.2, rootY: 0, rootZ: 0.2,
    tipX: -18.2, tipY: 0, tipZ: 6.85,
    rootChord: 5.8, tipChord: 1.95,
    rootThick: 0.56, tipThick: 0.22,
    segs: seg(q, 12, 8, 6), mirrorZ: false
  });
  b.pop();

  // Stabilizzatori orizzontali
  for (const m of [false, true]) {
    b.wing('bianco', {
      rootX: -15.4, rootY: yFus + 0.65, rootZ: 0.65,
      tipX: -18.1, tipY: yFus + 1.25, tipZ: 6.45,
      rootChord: 3.1, tipChord: 1.05,
      rootThick: 0.30, tipThick: 0.10,
      segs: seg(q, 10, 8, 6), mirrorZ: m
    });
  }

  if (d >= 1) {
    for (const s of [-1, 1]) b.sfera('faro', 0.14, 3.6, yFus - 1.35, s * 2.15, 1, 0.8, 0.8, 6);
  }
  b.cyl('scuro', 0.14, 0.22, 0.55, 6, -19.0, yFus + 0.68, 0, 0, 0, Math.PI / 2);
  b.build(g);

  // Parti mobili: carrello + 2 porte passeggeri a filo fusoliera
  const carrello = new THREE.Group();
  carrello.name = 'carrello';
  const cb = new Builder(q);
  cb.cyl('cromo', 0.14, 0.12, 1.75, 8, 13.2, 1.25, 0);
  cb.box('scuro', 0.14, 0.12, 0.75, 13.2, 0.38, 0);
  if (d >= 1) {
    cb.cyl('cromo', 0.09, 0.09, 0.72, 8, 13.2, 0.62, 0);
    cb.box('bianco', 1.25, 0.08, 0.55, 13.3, 1.85, 0.42, 0, 0.4, 0);
    cb.box('bianco', 1.25, 0.08, 0.55, 13.3, 1.85, -0.42, 0, -0.4, 0);
    cb.cyl('faro', 0.10, 0.10, 0.10, 6, 13.38, 1.08, 0, 0, 0, Math.PI / 2);
  }
  for (const s of [-1, 1]) {
    cb.cyl('cromo', 0.18, 0.16, 2.05, 8, -1.2, 1.55, s * 3.8);
    cb.box('scuro', 0.18, 0.16, 1.05, -1.2, 0.56, s * 3.8);
    if (d >= 1) {
      cb.cyl('cromo', 0.09, 0.09, 1.95, 8, -1.2, 1.65, s * 2.95, 0, s * 0.72, 0);
      cb.box('bianco', 1.4, 0.95, 0.08, -1.2, 1.95, s * 4.18);
    }
  }
  cb.build(carrello);
  carrello.add(creaRuotaStradale('ruota_1', 0.38, 0.26, 13.2, 0, q, { dual: true, rimRatio: 0.48 }));
  carrello.add(creaRuotaStradale('ruota_2', 0.56, 0.38, -1.2, 3.8, q, { dual: true, rimRatio: 0.46 }));
  carrello.add(creaRuotaStradale('ruota_3', 0.56, 0.38, -1.2, -3.8, q, { dual: true, rimRatio: 0.46 }));
  g.add(carrello);

  const creaPortaAereo = (nome, px, pz) => {
    const pg = new THREE.Group();
    pg.name = nome;
    pg.position.set(px, yFus + 0.12, pz);
    const pb = new Builder(q);
    pb.rbox('bianco', 0.88, 1.78, 0.05, 0.16, 2, 0.015, 0, 0, 0);
    pb.rbox(kVetro, 0.26, 0.38, 0.065, 0.08, 2, 0.01, 0, 0.40, 0);
    pb.box('rosso', 0.86, 0.18, 0.06, 0, -0.14, 0);
    pb.build(pg);
    return pg;
  };
  g.add(creaPortaAereo('porta_1', 11.4, 1.92));
  g.add(creaPortaAereo('porta_2', -9.8, 1.76));
  return g;
}

// ============================================================================
// 5. AEREO_PICCOLO — Monomotore leggero da turismo ad ala alta (8.4 m)
// Materiali statici (7): crema, blu, rosso, scuro, vetro, interno_beige, faro
// ============================================================================
function creaAereoPiccolo(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q);
  const rs = seg(q, 18, 12, 8);
  const kVetro = d === 0 ? 'vetro_opaco' : 'vetro';

  b.loftX('crema', [
    { x: -3.95, y0: 1.18, y1: 1.56, hw: 0.10, p: 2.2 },
    { x: -2.40, y0: 1.04, y1: 1.74, hw: 0.36, p: 2.6 },
    { x: -0.65, y0: 0.84, y1: 2.08, hw: 0.64, p: 3.2, topScale: 0.88 },
    { x: +1.55, y0: 0.80, y1: 2.16, hw: 0.68, p: 3.4, topScale: 0.86 },
    { x: +2.35, y0: 0.84, y1: 1.66, hw: 0.60, p: 2.8, topScale: 0.86 },
    { x: +3.35, y0: 0.92, y1: 1.58, hw: 0.46, p: 2.4, topScale: 0.88 },
    { x: +3.85, y0: 1.06, y1: 1.48, hw: 0.28, p: 2.1, topScale: 0.92 },
  ], rs, true, true);

  for (const s of [-1, 1]) {
    b.box('blu', 5.8, 0.14, 0.04, 0.4, 1.24, s * 0.64, 0, 0, -0.02);
    b.box('rosso', 5.2, 0.06, 0.04, 0.5, 1.14, s * 0.64, 0, 0, -0.02);
  }
  b.rbox('scuro', 0.14, 0.16, 0.34, 0.04, 2, 0.01, 3.82, 1.12, 0);

  b.loftX(kVetro, [
    { x: -0.35, y0: 1.54, y1: 2.14, hw: 0.66, pTop: 3.0, pBot: 4.0, topScale: 0.84 },
    { x: +1.45, y0: 1.54, y1: 2.18, hw: 0.69, pTop: 3.0, pBot: 4.0, topScale: 0.84 },
    { x: +2.38, y0: 1.54, y1: 1.64, hw: 0.60, pTop: 2.5, pBot: 3.0, topScale: 0.84 },
  ], seg(q, 14, 10, 6), true, true);

  if (d >= 1) {
    b.box('scuro', 0.45, 0.48, 1.05, 1.72, 1.44, 0);
    for (const sz of [-0.28, 0.28]) {
      b.box('interno_beige', 0.36, 0.68, 0.42, 0.92, 1.48, sz);
      b.box('interno_beige', 0.34, 0.62, 0.40, 0.05, 1.46, sz);
      if (d === 2) b.cyl('scuro', 0.02, 0.02, 0.32, 6, 1.42, 1.48, sz, 0, 0, Math.PI / 2);
    }
  }

  const wSeg = seg(q, 12, 8, 6);
  for (const m of [false, true]) {
    const s = m ? -1 : 1;
    b.wing('crema', {
      rootX: 0.88, rootY: 2.18, rootZ: 0.1,
      tipX: 0.72, tipY: 2.42, tipZ: 5.25,
      rootChord: 1.52, tipChord: 1.08,
      rootThick: 0.22, tipThick: 0.13,
      segs: wSeg, mirrorZ: m
    });
    if (d >= 1) b.sfera('rosso', 0.14, 0.72, 2.42, s * 5.30, 3.8, 0.65, 0.9, 8);
    b.cyl('blu', 0.032, 0.032, 2.75, 6, 0.95, 1.62, s * 1.75, 0, s * -1.08, 0);
    b.wing('crema', {
      rootX: -3.45, rootY: 1.44, rootZ: 0.10,
      tipX: -3.65, tipY: 1.46, tipZ: 1.68,
      rootChord: 0.92, tipChord: 0.54,
      rootThick: 0.11, tipThick: 0.06,
      segs: seg(q, 8, 6, 6), mirrorZ: m
    });
  }

  // Deriva verticale blu RIVOLTA VERSO L'ALTO (rx = -Math.PI/2)
  b.push(0, 1.45, 0, 0, -Math.PI / 2, 0);
  b.wing('blu', {
    rootX: -3.20, rootY: 0, rootZ: 0.05,
    tipX: -3.95, tipY: 0, tipZ: 1.32,
    rootChord: 1.45, tipChord: 0.65,
    rootThick: 0.14, tipThick: 0.07,
    segs: seg(q, 10, 8, 6), mirrorZ: false
  });
  b.pop();

  if (d >= 1) b.sfera('faro', 0.075, 1.56, 2.26, -2.2, 1, 0.8, 1.2, 6);
  b.build(g);

  // Parti mobili: elica (asse X) + carrello triciclo
  const elica = new THREE.Group();
  elica.name = 'elica';
  elica.position.set(3.96, 1.29, 0);
  const eb = new Builder(q);
  eb.cyl('cromo', 0.03, 0.21, 0.42, seg(q, 14, 10, 6), 0.16, 0, 0, 0, 0, -Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    eb.push(0.02, 0, 0, 0, a, 0);
    eb.rbox('scuro', 0.028, 0.88, 0.12, 0.04, 2, 0.008, 0, 0.48, 0, 0.28, 0, 0);
    eb.box('rosso', 0.030, 0.12, 0.11, 0, 0.86, 0, 0.28, 0, 0);
    eb.pop();
  }
  eb.build(elica);
  g.add(elica);

  const carrello = new THREE.Group();
  carrello.name = 'carrello';
  const cb = new Builder(q);
  cb.cyl('cromo', 0.045, 0.04, 0.82, 6, 2.72, 0.56, 0, 0, 0, 0.15);
  if (d >= 1) cb.sfera('crema', 0.14, 2.78, 0.24, 0, 2.4, 0.9, 0.85, 8);
  for (const s of [-1, 1]) {
    cb.box('blu', 0.14, 0.045, 1.28, 0.62, 0.58, s * 0.82, 0, s * 0.52, 0);
    if (d >= 1) cb.sfera('crema', 0.16, 0.62, 0.28, s * 1.28, 2.5, 0.9, 0.85, 8);
  }
  cb.build(carrello);
  carrello.add(creaRuotaStradale('ruota_1', 0.19, 0.13, 2.78, 0, q, { rimRatio: 0.45 }));
  carrello.add(creaRuotaStradale('ruota_2', 0.23, 0.16, 0.62, 1.28, q, { rimRatio: 0.45 }));
  carrello.add(creaRuotaStradale('ruota_3', 0.23, 0.16, 0.62, -1.28, q, { rimRatio: 0.45 }));
  g.add(carrello);
  return g;
}

// ============================================================================
// 6. ELICOTTERO_CIVILE — Elicottero bimotore da soccorso/trasporto (12.6 m)
// Materiali statici (8): corallo, bianco, scuro, cromo, vetro, interno, faro, faro_rosso
// ============================================================================
function creaElicotteroCivile(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q);
  const rs = seg(q, 20, 14, 8);
  const kVetro = d === 0 ? 'vetro_opaco' : 'vetro';

  b.loftX('corallo', [
    { x: -1.80, y0: 1.48, y1: 2.38, hw: 0.58, p: 2.2 },
    { x: -0.60, y0: 0.95, y1: 2.58, hw: 1.05, p: 2.6, topScale: 0.84 },
    { x: +1.20, y0: 0.66, y1: 2.62, hw: 1.18, p: 3.0, topScale: 0.82 },
    { x: +3.00, y0: 0.68, y1: 2.32, hw: 1.12, p: 2.8, topScale: 0.80 },
    { x: +4.15, y0: 0.78, y1: 1.62, hw: 0.88, p: 2.2, topScale: 0.84 },
    { x: +4.78, y0: 0.94, y1: 1.32, hw: 0.46, p: 2.0 },
    { x: +5.05, y0: 1.04, y1: 1.18, hw: 0.16, p: 2.0 },
  ], rs, true, true);

  b.loftX('bianco', [
    { x: -1.35, y0: 2.20, y1: 2.58, hw: 0.42, p: 2.4 },
    { x: -0.20, y0: 2.32, y1: 2.84, hw: 0.66, p: 2.6, topScale: 0.85 },
    { x: +1.55, y0: 2.32, y1: 2.84, hw: 0.66, p: 2.6, topScale: 0.85 },
    { x: +2.35, y0: 2.26, y1: 2.60, hw: 0.44, p: 2.2 },
  ], seg(q, 14, 10, 6), true, true);

  for (const s of [-1, 1]) {
    if (d >= 1) {
      b.cyl('scuro', 0.17, 0.19, 0.35, 8, 2.25, 2.52, s * 0.34, 0, 0, Math.PI / 2);
      b.cyl('cromo', 0.14, 0.16, 0.55, 8, -1.25, 2.46, s * 0.36, s * 0.18, 0, Math.PI / 2);
    }
    b.box('bianco', 3.4, 0.22, 0.04, 1.4, 1.20, s * 1.16);
  }

  b.loftX(kVetro, [
    { x: +2.10, y0: 1.38, y1: 2.44, hw: 1.15, pTop: 2.8, pBot: 3.4, topScale: 0.82 },
    { x: +3.35, y0: 1.28, y1: 2.22, hw: 1.06, pTop: 2.4, pBot: 2.8, topScale: 0.78 },
    { x: +4.32, y0: 1.22, y1: 1.62, hw: 0.82, pTop: 2.0, pBot: 2.2, topScale: 0.82 },
  ], seg(q, 16, 10, 6), false, true);

  if (d >= 1) {
    b.box('scuro', 0.65, 0.58, 1.55, 3.45, 1.34, 0);
    for (const sz of [-0.42, 0.42]) {
      b.box('interno', 0.42, 0.82, 0.46, 2.65, 1.48, sz);
      b.box('interno', 0.42, 0.78, 0.48, 1.15, 1.46, sz);
    }
  }

  b.loftX('corallo', [
    { x: -5.95, y0: 1.98, y1: 2.34, hw: 0.16, p: 2 },
    { x: -3.50, y0: 1.80, y1: 2.36, hw: 0.30, p: 2 },
    { x: -1.55, y0: 1.58, y1: 2.38, hw: 0.52, p: 2.2 },
  ], seg(q, 12, 8, 6), true, true);

  // Deriva verticale coda RIVOLTA VERSO L'ALTO (rx = -Math.PI/2) + pinna ventrale protettiva corta
  b.push(0, 2.05, 0, 0, -Math.PI / 2, 0);
  b.wing('bianco', {
    rootX: -5.55, rootY: 0, rootZ: 0.05,
    tipX: -6.18, tipY: 0, tipZ: 1.32,
    rootChord: 1.12, tipChord: 0.56,
    rootThick: 0.16, tipThick: 0.08,
    segs: seg(q, 10, 8, 6), mirrorZ: false
  });
  b.pop();
  // Pinna ventrale piccola (ben sopra il suolo, fino a y = 1.45)
  b.push(0, 2.05, 0, 0, Math.PI / 2, 0);
  b.wing('corallo', {
    rootX: -5.55, rootY: 0, rootZ: 0.05,
    tipX: -5.95, tipY: 0, tipZ: 0.58,
    rootChord: 0.90, tipChord: 0.36,
    rootThick: 0.12, tipThick: 0.06,
    segs: 6, mirrorZ: false
  });
  b.pop();

  for (const m of [false, true]) {
    const s = m ? -1 : 1;
    b.wing('corallo', {
      rootX: -4.25, rootY: 2.08, rootZ: 0.18,
      tipX: -4.45, tipY: 2.08, tipZ: 1.32,
      rootChord: 0.62, tipChord: 0.42,
      rootThick: 0.08, tipThick: 0.05,
      segs: 6, mirrorZ: m
    });
    b.rbox('bianco', 0.52, 0.48, 0.05, 0.04, 2, 0.01, -4.45, 2.08, s * 1.32);
  }

  // Pattini di atterraggio a base y = 0.00 con punte ricurve collegate senza stacchi!
  for (const s of [-1, 1]) {
    const rTube = 0.065;
    // Tubo orizzontale da x = -0.50 a x = +3.60 (centro 1.55, lunghezza 4.10)
    b.cyl('scuro', rTube, rTube, 4.10, 8, 1.55, rTube, s * 1.18, 0, 0, Math.PI / 2);
    // Punta anteriore ricurva collegata da (3.58, 0.065) verso (4.06, 0.34): rz = -1.04!
    b.cyl('scuro', rTube, rTube, 0.56, 8, 3.82, rTube + 0.14, s * 1.18, 0, 0, -1.04);
    b.box('cromo', 1.45, 0.04, 0.24, 1.45, 0.36, s * 1.16);
    b.cyl('scuro', 0.055, 0.055, 0.92, 6, 2.65, 0.46, s * 0.94, 0, s * -0.45, 0);
    b.cyl('scuro', 0.055, 0.055, 0.92, 6, 0.45, 0.46, s * 0.94, 0, s * -0.45, 0);
  }

  // Faro muso + luce anticollisione esattamente in cima alla deriva (x=-6.18, y=3.38)
  b.sfera('faro', 0.11, 4.86, 0.98, 0, 1, 0.9, 1.2, 6);
  b.sfera('faro_rosso', 0.08, -6.18, 3.40, 0, 1, 1, 1, 6);
  b.build(g);

  // Parti mobili: rotore (Y), rotore_coda (Z), porta_1, porta_2
  const rotore = new THREE.Group();
  rotore.name = 'rotore';
  rotore.position.set(1.15, 3.08, 0);
  const rb = new Builder(q);
  rb.cyl('scuro', 0.12, 0.15, 0.56, 8, 0, -0.18, 0);
  rb.cyl('cromo', 0.28, 0.32, 0.18, 8, 0, 0.08, 0);
  if (d >= 1) rb.sfera('bianco', 0.28, 0, 0.18, 0, 1, 0.55, 1, 8);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    rb.push(0, 0.10, 0, a, 0, 0);
    rb.box('scuro', 0.55, 0.07, 0.14, 0.42, 0, 0);
    rb.rbox('scuro', 4.65, 0.045, 0.32, 0.04, 2, 0.01, 2.95, 0.02, 0, 0, 0.08, 0);
    rb.box('corallo', 0.38, 0.048, 0.31, 5.10, 0.02, 0, 0, 0.08, 0);
    rb.pop();
  }
  rb.build(rotore);
  g.add(rotore);

  const rotoreCoda = new THREE.Group();
  rotoreCoda.name = 'rotore_coda';
  rotoreCoda.position.set(-5.85, 2.38, 0.24);
  const rcb = new Builder(q);
  rcb.cyl('cromo', 0.10, 0.10, 0.22, 6, 0, 0, -0.05, 0, Math.PI / 2, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    rcb.push(0, 0, 0.02, 0, 0, a);
    rcb.box('scuro', 0.76, 0.12, 0.028, 0.42, 0, 0, 0, 0.15, 0);
    rcb.box('corallo', 0.14, 0.12, 0.030, 0.74, 0, 0, 0, 0.15, 0);
    rcb.pop();
  }
  rcb.build(rotoreCoda);
  g.add(rotoreCoda);

  const creaPortaEli = (nome, side) => {
    const pg = new THREE.Group();
    pg.name = nome;
    pg.position.set(1.10, 1.56, side * 1.19);
    const pb = new Builder(q);
    pb.rbox('corallo', 1.32, 1.24, 0.05, 0.08, 2, 0.015, 0, 0, 0);
    pb.rbox(kVetro, 0.96, 0.62, 0.065, 0.08, 2, 0.01, 0, 0.22, 0);
    pb.box('bianco', 1.30, 0.18, 0.06, 0, -0.34, 0);
    pb.build(pg);
    return pg;
  };
  g.add(creaPortaEli('porta_1', 1));
  g.add(creaPortaEli('porta_2', -1));
  return g;
}

// ============================================================================
// 7. ELICOTTERO_MILITARE — Elicottero tattico da trasporto (~15.2 m)
// Materiali statici (7): militare, militare_scuro, scuro, vetro, interno, faro, faro_rosso
// ============================================================================
function creaElicotteroMilitare(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q);
  const rs = seg(q, 18, 12, 8);
  const kVetro = d === 0 ? 'vetro_opaco' : 'vetro';

  b.loftX('militare', [
    { x: -2.40, y0: 1.55, y1: 2.68, hw: 0.72, pTop: 3.5, pBot: 4.0, topScale: 0.88 },
    { x: -1.10, y0: 0.92, y1: 2.82, hw: 1.28, pTop: 4.5, pBot: 5.5, topScale: 0.86 },
    { x: +2.60, y0: 0.88, y1: 2.82, hw: 1.34, pTop: 4.5, pBot: 5.5, topScale: 0.86 },
    { x: +4.10, y0: 0.92, y1: 2.52, hw: 1.22, pTop: 3.6, pBot: 4.5, topScale: 0.82 },
    { x: +5.35, y0: 1.04, y1: 1.88, hw: 0.96, pTop: 3.0, pBot: 3.5, topScale: 0.84 },
    { x: +6.15, y0: 1.18, y1: 1.62, hw: 0.56, pTop: 2.4, pBot: 2.4 },
    { x: +6.55, y0: 1.28, y1: 1.50, hw: 0.22, pTop: 2.0, pBot: 2.0 },
  ], rs, true, true);

  for (const s of [-1, 1]) {
    if (d >= 1) {
      b.loftX('militare_scuro', [
        { x: -1.45, y0: 2.62, y1: 3.22, hw: 0.34, p: 2.5, zShift: s * 0.62 },
        { x: +0.20, y0: 2.66, y1: 3.38, hw: 0.44, p: 2.8, zShift: s * 0.64 },
        { x: +2.10, y0: 2.66, y1: 3.34, hw: 0.42, p: 2.8, zShift: s * 0.62 },
        { x: +2.85, y0: 2.66, y1: 3.16, hw: 0.30, p: 2.4, zShift: s * 0.58 },
      ], seg(q, 12, 8, 6), true, true);
      b.cyl('scuro', 0.22, 0.24, 0.30, 8, 2.86, 2.92, s * 0.58, 0, 0, Math.PI / 2);
      b.cyl('scuro', 0.20, 0.22, 0.55, 8, -1.55, 2.94, s * 0.64, s * 0.32, 0, Math.PI / 2);
    } else {
      b.box('militare_scuro', 4.1, 0.65, 0.72, 0.7, 2.98, s * 0.62);
    }
    b.wing('militare', {
      rootX: 0.9, rootY: 1.48, rootZ: 1.24,
      tipX: 0.6, tipY: 1.40, tipZ: 2.55,
      rootChord: 1.45, tipChord: 0.85,
      rootThick: 0.22, tipThick: 0.12,
      segs: seg(q, 8, 8, 6), mirrorZ: s < 0
    });
    b.sfera('militare_scuro', 0.24, 0.85, 1.14, s * 2.12, 4.8, 1.0, 1.0, seg(q, 12, 8, 6));
  }

  b.loftX(kVetro, [
    { x: +3.20, y0: 1.72, y1: 2.68, hw: 1.24, pTop: 3.4, pBot: 4.0, topScale: 0.82 },
    { x: +4.35, y0: 1.66, y1: 2.42, hw: 1.12, pTop: 3.0, pBot: 3.5, topScale: 0.80 },
    { x: +5.15, y0: 1.66, y1: 1.96, hw: 0.92, pTop: 2.6, pBot: 3.0, topScale: 0.84 },
  ], seg(q, 14, 10, 6), false, true);
  b.box('militare_scuro', 1.35, 0.10, 0.12, 4.42, 2.26, 0, 0, 0, -0.52);

  if (d >= 1) {
    b.box('scuro', 0.72, 0.56, 1.72, 4.35, 1.66, 0);
    for (const sz of [-0.46, 0.46]) b.box('interno', 0.44, 0.86, 0.48, 3.55, 1.78, sz);
    b.box('interno', 2.4, 0.58, 0.45, 0.75, 1.55, -0.82);
    b.box('interno', 2.4, 0.58, 0.45, 0.75, 1.55, +0.82);
  }

  b.sfera('scuro', 0.24, 5.72, 0.92, 0, 1.0, 0.95, 1.0, 8);
  if (d >= 1) b.sfera(kVetro, 0.12, 5.90, 0.92, 0, 0.7, 0.9, 1.1, 6);
  b.sfera('faro', 0.09, 6.25, 1.24, 0, 1, 0.9, 1.1, 6);

  b.loftX('militare', [
    { x: -7.10, y0: 2.28, y1: 2.86, hw: 0.24, p: 3.0 },
    { x: -4.40, y0: 1.98, y1: 2.78, hw: 0.42, p: 3.2 },
    { x: -2.10, y0: 1.66, y1: 2.74, hw: 0.68, p: 3.4 },
  ], seg(q, 12, 8, 6), true, true);

  // Grande deriva a freccia RIVOLTA VERSO L'ALTO (rx = -Math.PI/2)
  b.push(0, 2.45, 0, 0, -Math.PI / 2, 0);
  b.wing('militare', {
    rootX: -6.25, rootY: 0, rootZ: 0.10,
    tipX: -7.45, tipY: 0, tipZ: 1.85,
    rootChord: 1.65, tipChord: 0.82,
    rootThick: 0.24, tipThick: 0.12,
    segs: seg(q, 10, 8, 6), mirrorZ: false
  });
  b.pop();

  for (const m of [false, true]) {
    b.wing('militare', {
      rootX: -6.55, rootY: 2.48, rootZ: 0.20,
      tipX: -6.95, tipY: 2.52, tipZ: 1.85,
      rootChord: 0.86, tipChord: 0.52,
      rootThick: 0.10, tipThick: 0.06,
      segs: 6, mirrorZ: m
    });
  }

  b.rbox('militare_scuro', 1.25, 0.95, 1.58, 0.08, 2, 0.02, -1.78, 1.34, 0, 0, 0, 0.42);
  b.sfera('faro_rosso', 0.08, -7.42, 4.32, 0, 1, 1, 1, 6);
  b.build(g);

  // Parti mobili: rotore (Y), rotore_coda (Z), carrello, porta_1/2
  const rotore = new THREE.Group();
  rotore.name = 'rotore';
  rotore.position.set(1.10, 3.68, 0);
  const rb = new Builder(q);
  rb.cyl('scuro', 0.16, 0.20, 0.65, 8, 0, -0.22, 0);
  rb.cyl('militare_scuro', 0.42, 0.46, 0.24, 8, 0, 0.10, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    rb.push(0, 0.12, 0, a, 0, 0);
    rb.box('scuro', 0.72, 0.09, 0.18, 0.56, 0, 0);
    rb.rbox('scuro', 5.85, 0.055, 0.42, 0.04, 2, 0.01, 3.68, 0.02, 0, 0, 0.09, 0);
    rb.box('oro', 0.28, 0.058, 0.41, 6.45, 0.02, 0, 0, 0.09, 0);
    rb.pop();
  }
  rb.build(rotore);
  g.add(rotore);

  const rotoreCoda = new THREE.Group();
  rotoreCoda.name = 'rotore_coda';
  rotoreCoda.position.set(-7.15, 3.65, 0.34);
  const rcb = new Builder(q);
  rcb.cyl('scuro', 0.14, 0.14, 0.32, 6, 0, 0, -0.08, 0, Math.PI / 2, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    rcb.push(0, 0, 0.04, 0, 0, a);
    rcb.box('scuro', 1.05, 0.16, 0.035, 0.56, 0, 0, 0, 0.16, 0);
    rcb.box('oro', 0.14, 0.16, 0.038, 1.02, 0, 0, 0, 0.16, 0);
    rcb.pop();
  }
  rcb.build(rotoreCoda);
  g.add(rotoreCoda);

  const carrello = new THREE.Group();
  carrello.name = 'carrello';
  const cb = new Builder(q);
  cb.cyl('scuro', 0.075, 0.07, 0.92, 6, 4.65, 0.68, 0, 0, 0, -0.18);
  for (const s of [-1, 1]) {
    cb.cyl('scuro', 0.09, 0.085, 1.05, 6, 0.25, 0.72, s * 1.48, 0, s * -0.45, 0);
    if (d >= 1) cb.cyl('cromo', 0.06, 0.06, 0.65, 6, 0.25, 0.62, s * 1.62, 0, s * -0.25, 0);
  }
  cb.build(carrello);
  carrello.add(creaRuotaStradale('ruota_1', 0.26, 0.18, 4.78, 0, q, { dual: true, rimMat: 'scuro', rimRatio: 0.45 }));
  carrello.add(creaRuotaStradale('ruota_2', 0.36, 0.26, 0.25, 1.72, q, { rimMat: 'scuro', rimRatio: 0.45 }));
  carrello.add(creaRuotaStradale('ruota_3', 0.36, 0.26, 0.25, -1.72, q, { rimMat: 'scuro', rimRatio: 0.45 }));
  g.add(carrello);

  const creaPortaMil = (nome, side) => {
    const pg = new THREE.Group();
    pg.name = nome;
    pg.position.set(0.95, 1.85, side * 1.36);
    const pb = new Builder(q);
    pb.rbox('militare', 1.55, 1.38, 0.06, 0.06, 2, 0.015, 0, 0, 0);
    pb.rbox(kVetro, 0.78, 0.56, 0.075, 0.06, 2, 0.01, 0, 0.22, 0);
    pb.build(pg);
    return pg;
  };
  g.add(creaPortaMil('porta_1', 1));
  g.add(creaPortaMil('porta_2', -1));
  return g;
}

// ============================================================================
// 8. CAMION — Autocarro medio europeo con cabina arrotondata e cassone (7.6 m)
// Materiali statici (8): blu, cassone_tex, scuro, argento, vetro, interno, faro, faro_rosso
// ============================================================================
function creaCamion(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q);
  const rs = seg(q, 16, 12, 8);
  const kVetro = d === 0 ? 'vetro_opaco' : 'vetro';
  const rRuota = 0.46;

  b.loftX('blu', [
    { x: +1.68, y0: 0.72, y1: 2.58, hw: 1.18, pTop: 5.5, pBot: 6.0, topScale: 0.94 },
    { x: +3.05, y0: 0.72, y1: 2.58, hw: 1.18, pTop: 5.5, pBot: 6.0, topScale: 0.94 },
    { x: +3.55, y0: 0.72, y1: 2.46, hw: 1.15, pTop: 4.0, pBot: 5.0, topScale: 0.92 },
    { x: +3.76, y0: 0.78, y1: 1.72, hw: 1.08, pTop: 3.5, pBot: 4.5, topScale: 0.96 },
  ], rs, true, true);

  b.loftX('blu', [
    { x: +1.72, y0: 2.54, y1: 3.16, hw: 1.08, pTop: 4.0, pBot: 5.0, topScale: 0.88 },
    { x: +2.65, y0: 2.54, y1: 2.92, hw: 1.06, pTop: 3.5, pBot: 4.5, topScale: 0.90 },
    { x: +3.25, y0: 2.52, y1: 2.60, hw: 1.02, pTop: 3.0, pBot: 4.0, topScale: 0.92 },
  ], seg(q, 12, 8, 6), true, true);

  b.rbox('scuro', 0.36, 0.42, 2.34, 0.08, 2, 0.03, 3.68, 0.68, 0);
  b.rbox('scuro', 0.14, 0.62, 1.78, 0.06, 2, 0.02, 3.74, 1.24, 0);
  for (let i = 0; i < (d === 0 ? 2 : 3); i++) {
    b.box('argento', 0.05, 0.055, 1.56, 3.81, 1.06 + i * 0.18, 0);
  }
  for (const s of [-1, 1]) {
    b.rbox('faro', 0.10, 0.18, 0.36, 0.04, 2, 0.01, 3.82, 0.80, s * 0.88);
    b.passaruota('scuro', rRuota, 2.52, s * 1.14, seg(q, 12, 8, 6));
    b.passaruota('scuro', rRuota, -1.95, s * 1.16, seg(q, 12, 8, 6));
  }

  b.rbox(kVetro, 0.10, 0.78, 2.04, 0.08, 2, 0.02, 3.58, 2.06, 0, 0, 0, -0.22);
  for (const s of [-1, 1]) b.rbox(kVetro, 0.96, 0.68, 0.06, 0.08, 2, 0.015, 2.72, 2.08, s * 1.16);

  if (d >= 1) {
    b.box('scuro', 0.55, 0.52, 1.95, 3.20, 1.62, 0);
    b.toro('scuro', 0.22, 0.025, 2.86, 1.84, -0.56, 0, Math.PI / 2, 0.45, 10);
    for (const sz of [-0.56, 0.56]) b.box('interno', 0.44, 0.86, 0.52, 2.38, 1.82, sz);
  }
  aggiungiSpecchietti(b, q, 3.35, 2.06, 1.16, 0.24, 0.15, 0.38, 'argento');

  // Telaio + cassone nervato arrotondato con fascia blu/oro + profili alluminio
  b.box('scuro', 6.4, 0.24, 0.95, -0.5, 0.82, 0);
  b.rbox('argento', 1.15, 0.46, 0.48, 0.08, 2, 0.02, 0.25, 0.66, 0.98);
  for (const s of [-1, 1]) {
    b.box('argento', 2.6, 0.10, 0.06, 0.15, 0.50, s * 1.18);
    if (d >= 1) b.box('argento', 2.6, 0.10, 0.06, 0.15, 0.68, s * 1.18);
  }
  b.rbox('cassone_tex', 5.26, 2.26, 2.44, 0.14, seg(q, 4, 3, 2), 0.07, -1.16, 2.12, 0);
  b.box('argento', 5.30, 0.10, 2.48, -1.16, 3.22, 0);
  b.box('argento', 5.30, 0.12, 2.48, -1.16, 1.02, 0);
  // Spigoli verticali anteriori arrotondati in alluminio
  if (d >= 1) {
    for (const s of [-1, 1]) b.cyl('argento', 0.09, 0.09, 2.22, 8, 1.44, 2.12, s * 1.19);
  }

  b.box('scuro', 0.16, 0.18, 2.32, -3.72, 0.54, 0);
  for (const s of [-1, 1]) b.box('faro_rosso', 0.08, 0.18, 0.44, -3.78, 0.78, s * 0.88);
  b.build(g);

  g.add(creaRuotaStradale('ruota_1', rRuota, 0.30, 2.52, 1.06, q, { truck: true }));
  g.add(creaRuotaStradale('ruota_2', rRuota, 0.30, 2.52, -1.06, q, { truck: true }));
  g.add(creaRuotaStradale('ruota_3', rRuota, 0.26, -1.95, 0.96, q, { truck: true, dual: true }));
  g.add(creaRuotaStradale('ruota_4', rRuota, 0.26, -1.95, -0.96, q, { truck: true, dual: true }));

  const creaPortellone = (nome, side) => {
    const pg = new THREE.Group();
    pg.name = nome;
    pg.position.set(-3.79, 2.12, side * 1.18);
    const pb = new Builder(q);
    pb.rbox('crema', 0.07, 2.12, 1.16, 0.04, 2, 0.01, 0, 0, -side * 0.58);
    if (d >= 1) pb.cyl('cromo', 0.02, 0.02, 1.98, 6, -0.05, 0, -side * 0.28);
    pb.build(pg);
    return pg;
  };
  g.add(creaPortellone('porta_1', 1));
  g.add(creaPortellone('porta_2', -1));
  return g;
}

// ============================================================================
// 9. TIR_MOTRICE — Trattore stradale pesante high-roof (6.2 m)
// Materiali statici (7): rosso, scuro, cromo, vetro, interno, faro, faro_rosso
// ============================================================================
function creaTirMotrice(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q);
  const rs = seg(q, 18, 12, 8);
  const kVetro = d === 0 ? 'vetro_opaco' : 'vetro';
  const rRuota = 0.53;

  b.loftX('rosso', [
    { x: +0.55, y0: 0.92, y1: 3.45, hw: 1.25, pTop: 5.5, pBot: 6.0, topScale: 0.94 },
    { x: +2.35, y0: 0.92, y1: 3.45, hw: 1.25, pTop: 5.5, pBot: 6.0, topScale: 0.94 },
    { x: +2.85, y0: 0.90, y1: 3.24, hw: 1.22, pTop: 4.0, pBot: 5.0, topScale: 0.92 },
    { x: +3.10, y0: 0.95, y1: 2.10, hw: 1.16, pTop: 3.5, pBot: 4.5, topScale: 0.96 },
  ], rs, true, true);

  b.loftX('rosso', [
    { x: +0.52, y0: 3.40, y1: 3.85, hw: 1.16, pTop: 4.0, pBot: 5.0, topScale: 0.88 },
    { x: +1.65, y0: 3.40, y1: 3.74, hw: 1.14, pTop: 3.6, pBot: 4.5, topScale: 0.90 },
    { x: +2.45, y0: 3.38, y1: 3.46, hw: 1.08, pTop: 3.0, pBot: 4.0, topScale: 0.92 },
  ], seg(q, 12, 8, 6), true, true);

  b.rbox('scuro', 0.28, 0.22, 2.24, 0.05, 2, 0.015, 2.86, 3.16, 0, 0, 0, -0.35);
  if (d >= 1) {
    for (const sz of [-0.75, 0, 0.75]) b.box('faro', 0.08, 0.08, 0.16, 2.66, 3.56, sz);
  }

  b.rbox('scuro', 0.34, 0.56, 2.48, 0.10, 2, 0.03, 3.00, 0.78, 0);
  b.rbox('scuro', 0.16, 1.05, 1.98, 0.08, 2, 0.02, 3.07, 1.56, 0);
  for (let i = 0; i < (d === 0 ? 2 : 4); i++) {
    b.box('cromo', 0.05, 0.065, 1.78 - i * 0.06, 3.15, 1.18 + i * 0.22, 0);
  }
  for (const s of [-1, 1]) {
    b.rbox('faro', 0.10, 0.20, 0.42, 0.05, 2, 0.015, 3.16, 0.88, s * 0.92);
    if (d >= 1) {
      b.box('cromo', 0.55, 0.05, 0.16, 2.15, 0.62, s * 1.20);
      b.box('cromo', 0.55, 0.05, 0.16, 2.15, 0.92, s * 1.20);
    }
  }

  b.rbox(kVetro, 0.10, 0.96, 2.18, 0.08, 2, 0.02, 2.92, 2.62, 0, 0, 0, -0.20);
  for (const s of [-1, 1]) b.rbox(kVetro, 1.15, 0.82, 0.06, 0.08, 2, 0.015, 1.95, 2.64, s * 1.24);

  if (d >= 1) {
    b.box('scuro', 0.58, 0.58, 2.10, 2.52, 2.14, 0);
    b.toro('scuro', 0.24, 0.028, 2.16, 2.38, -0.58, 0, Math.PI / 2, 0.45, 10);
    for (const sz of [-0.58, 0.58]) b.box('interno', 0.48, 0.96, 0.54, 1.72, 2.38, sz);
    b.box('interno', 0.72, 0.22, 2.10, 0.96, 1.96, 0);
  }
  aggiungiSpecchietti(b, q, 2.68, 2.56, 1.24, 0.26, 0.16, 0.48, 'cromo');

  b.box('scuro', 5.2, 0.30, 0.92, -0.35, 0.95, 0);
  b.box('cromo', 2.4, 0.06, 1.45, -0.95, 1.12, 0);
  b.cyl('scuro', 0.58, 0.62, 0.14, 10, -1.78, 1.24, 0);
  b.box('scuro', 0.55, 0.18, 0.22, -2.12, 1.22, 0);
  for (const s of [-1, 1]) {
    b.rbox('cromo', 1.42, 0.62, 0.58, 0.12, 2, 0.03, -0.25, 0.82, s * 0.92);
    b.rbox('scuro', 1.38, 0.58, 0.68, 0.18, 2, 0.02, -1.85, 0.95, s * 0.92);
    b.box('faro_rosso', 0.08, 0.18, 0.42, -3.02, 0.84, s * 0.88);
  }
  b.cyl('cromo', 0.08, 0.08, 2.55, 8, 0.42, 2.28, -0.98);
  b.build(g);

  g.add(creaRuotaStradale('ruota_1', rRuota, 0.34, 1.78, 1.08, q, { truck: true }));
  g.add(creaRuotaStradale('ruota_2', rRuota, 0.34, 1.78, -1.08, q, { truck: true }));
  g.add(creaRuotaStradale('ruota_3', rRuota, 0.29, -1.85, 0.94, q, { truck: true, dual: true }));
  g.add(creaRuotaStradale('ruota_4', rRuota, 0.29, -1.85, -0.94, q, { truck: true, dual: true }));

  const creaPortaTir = (nome, side) => {
    const pg = new THREE.Group();
    pg.name = nome;
    pg.position.set(2.58, 1.98, side * 1.25);
    const pb = new Builder(q);
    pb.rbox('rosso', 1.02, 1.15, 0.05, 0.06, 2, 0.01, -0.51, -0.22, 0);
    pb.box('scuro', 0.18, 0.06, 0.07, -0.82, -0.15, 0);
    pb.build(pg);
    return pg;
  };
  g.add(creaPortaTir('porta_1', 1));
  g.add(creaPortaTir('porta_2', -1));
  return g;
}

// ============================================================================
// 10. TIR_RIMORCHIO — Semirimorchio 13.6 m a 3 assi con frigo e piedini
// Materiali statici (7): rimorchio_tex, argento, bianco, scuro, cromo, faro_rosso, faro
// ============================================================================
function creaTirRimorchio(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q);
  const rRuota = 0.50;

  b.rbox('rimorchio_tex', 13.42, 2.74, 2.52, 0.12, seg(q, 4, 3, 2), 0.06, -0.08, 2.62, 0);
  b.box('argento', 13.46, 0.12, 2.54, -0.08, 3.94, 0);
  b.box('argento', 13.46, 0.16, 2.54, -0.08, 1.28, 0);

  b.rbox('bianco', 0.44, 1.42, 1.72, 0.14, 3, 0.04, 6.66, 3.05, 0);
  b.rbox('scuro', 0.10, 0.72, 1.26, 0.06, 2, 0.015, 6.86, 3.08, 0);

  b.box('scuro', 13.1, 0.24, 1.12, -0.10, 1.14, 0);
  if (d >= 1) b.cyl('cromo', 0.06, 0.06, 0.22, 8, 5.15, 0.96, 0);
  b.rbox('scuro', 2.45, 0.56, 2.22, 0.06, 2, 0.02, 0.85, 0.78, 0);

  for (const s of [-1, 1]) {
    b.box('scuro', 0.16, 1.04, 0.16, 3.35, 0.56, s * 0.78);
    b.box('scuro', 0.34, 0.08, 0.30, 3.35, 0.04, s * 0.78); // base a y = 0.00!
    b.box('argento', 4.6, 0.09, 0.06, -0.25, 0.48, s * 1.22);
    if (d >= 1) b.box('argento', 4.6, 0.09, 0.06, -0.25, 0.68, s * 1.22);
    b.rbox('scuro', 3.95, 0.56, 0.44, 0.16, 2, 0.02, -4.15, 0.92, s * 1.05);
    b.box('faro_rosso', 0.08, 0.20, 0.52, -6.78, 0.94, s * 0.92);
    if (d >= 1) {
      b.box('faro_rosso', 0.08, 0.10, 0.16, -6.78, 3.88, s * 1.12);
      b.box('faro', 0.08, 0.10, 0.16, 6.62, 3.88, s * 1.12);
    }
  }
  b.box('argento', 0.16, 0.18, 2.38, -6.72, 0.52, 0);
  b.build(g);

  [-2.85, -4.15, -5.45].forEach((ax, i) => {
    g.add(creaRuotaStradale(`ruota_${i * 2 + 1}`, rRuota, 0.38, ax, 1.04, q, { truck: true }));
    g.add(creaRuotaStradale(`ruota_${i * 2 + 2}`, rRuota, 0.38, ax, -1.04, q, { truck: true }));
  });

  const creaPortaRim = (nome, side) => {
    const pg = new THREE.Group();
    pg.name = nome;
    pg.position.set(-6.79, 2.62, side * 1.22);
    const pb = new Builder(q);
    pb.rbox('bianco', 0.08, 2.60, 1.20, 0.04, 2, 0.01, 0, 0, -side * 0.60);
    if (d >= 1) {
      pb.cyl('cromo', 0.022, 0.022, 2.48, 6, -0.06, 0, -side * 0.32);
      pb.cyl('cromo', 0.022, 0.022, 2.48, 6, -0.06, 0, -side * 0.78);
    }
    pb.build(pg);
    return pg;
  };
  g.add(creaPortaRim('porta_1', 1));
  g.add(creaPortaRim('porta_2', -1));
  return g;
}

// ============================================================================
// 11. AUTOBUS — Autobus urbano moderno a pianale ribassato (12.0 m)
// Materiali statici (8): blu, bianco, oro, scuro, vetro, display, faro, faro_rosso
// ============================================================================
function creaAutobus(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q);
  const rs = seg(q, 20, 14, 8);
  const kVetro = d === 0 ? 'vetro_opaco' : 'vetro';
  const rRuota = 0.49;

  b.loftX('blu', [
    { x: -6.00, y0: 0.42, y1: 1.26, hw: 1.22, pTop: 4.5, pBot: 5.0, topScale: 1.02 },
    { x: -5.65, y0: 0.34, y1: 1.28, hw: 1.26, pTop: 5.5, pBot: 5.5, topScale: 1.01 },
    { x: +5.60, y0: 0.34, y1: 1.28, hw: 1.26, pTop: 5.5, pBot: 5.5, topScale: 1.01 },
    { x: +6.00, y0: 0.42, y1: 1.24, hw: 1.20, pTop: 4.0, pBot: 4.5, topScale: 1.02 },
  ], rs, true, true);

  b.loftX('bianco', [
    { x: -5.96, y0: 1.26, y1: 3.04, hw: 1.22, pTop: 4.2, pBot: 6.0, topScale: 0.94 },
    { x: -5.60, y0: 1.26, y1: 3.08, hw: 1.26, pTop: 4.5, pBot: 6.0, topScale: 0.94 },
    { x: +5.55, y0: 1.26, y1: 3.08, hw: 1.26, pTop: 4.5, pBot: 6.0, topScale: 0.94 },
    { x: +5.98, y0: 1.24, y1: 2.94, hw: 1.18, pTop: 3.6, pBot: 5.0, topScale: 0.92 },
  ], rs, true, true);

  b.rbox('oro', 11.82, 0.11, 2.55, 0.04, 2, 0.015, 0, 1.27, 0);
  b.rbox('bianco', 3.8, 0.24, 1.75, 0.12, 3, 0.06, -0.4, 3.16, 0);
  b.box('scuro', 3.2, 0.08, 1.32, -0.4, 3.26, 0);

  b.rbox(kVetro, 0.10, 1.56, 2.28, 0.10, 2, 0.02, 5.93, 2.08, 0, 0, 0, -0.08);
  b.rbox(kVetro, 0.10, 1.18, 2.20, 0.10, 2, 0.02, -5.94, 2.24, 0);
  b.box('display', 0.06, 0.30, 1.58, 5.95, 2.74, 0, 0, 0, -0.08);
  if (d >= 1) b.box('display', 1.15, 0.24, 0.05, 2.2, 2.74, 1.25);

  for (const s of [-1, 1]) {
    b.box('scuro', 11.15, 1.48, 0.05, -0.05, 2.08, s * 1.25);
    if (d === 0) {
      b.box(kVetro, 10.6, 1.34, 0.05, -0.05, 2.08, s * 1.26);
    } else {
      const nFin = d === 2 ? 6 : 5;
      for (let i = 0; i < nFin; i++) {
        const fx = -4.5 + i * (9.0 / (nFin - 1));
        if (s === 1 && (Math.abs(fx - 4.55) < 0.85 || Math.abs(fx + 0.15) < 0.95)) continue;
        b.rbox(kVetro, 1.62, 1.36, 0.06, 0.08, 2, 0.015, fx, 2.08, s * 1.26);
      }
    }
    b.passaruota('scuro', rRuota, 3.25, s * 1.23, seg(q, 12, 8, 6));
    b.passaruota('scuro', rRuota, -2.95, s * 1.23, seg(q, 12, 8, 6));
  }

  for (const s of [-1, 1]) {
    b.rbox('faro', 0.08, 0.18, 0.36, 0.05, 2, 0.01, 5.98, 0.84, s * 0.88);
    b.rbox('faro_rosso', 0.08, 0.48, 0.18, 0.04, 2, 0.01, -5.99, 1.12, s * 1.05);
  }
  b.rbox('scuro', 0.14, 0.24, 1.65, 0.05, 2, 0.01, 5.96, 0.62, 0);

  if (d >= 1) {
    b.box('scuro', 11.4, 0.10, 2.26, 0, 0.62, 0);
    b.box('scuro', 0.72, 0.68, 1.05, 5.25, 1.16, -0.58);
    b.toro('scuro', 0.22, 0.025, 4.92, 1.52, -0.58, 0, Math.PI / 2, 0.45, 10);
    b.box('scuro', 0.44, 0.88, 0.50, 4.48, 1.44, -0.58);
    const nFile = d === 2 ? 9 : 5;
    for (let i = 0; i < nFile; i++) {
      const sx = -4.9 + i * (8.2 / (nFile - 1));
      for (const sz of [-0.78, 0.78]) {
        if (sz > 0 && Math.abs(sx + 0.15) < 1.15) continue;
        b.box('blu', 0.38, 0.68, 0.78, sx, 1.38, sz);
        b.box('blu', 0.45, 0.14, 0.78, sx + 0.14, 1.04, sz);
      }
      if (d === 2 && i % 2 === 0) {
        b.cyl('oro', 0.022, 0.022, 2.15, 6, sx, 1.72, -0.36);
        b.cyl('oro', 0.022, 0.022, 2.15, 6, sx, 1.72, +0.36);
      }
    }
  }
  aggiungiSpecchietti(b, q, 5.98, 2.28, 1.24, 0.34, 0.15, 0.42, 'bianco');
  b.build(g);

  g.add(creaRuotaStradale('ruota_1', rRuota, 0.32, 3.25, 1.12, q, { truck: true }));
  g.add(creaRuotaStradale('ruota_2', rRuota, 0.32, 3.25, -1.12, q, { truck: true }));
  g.add(creaRuotaStradale('ruota_3', rRuota, 0.28, -2.95, 0.98, q, { truck: true, dual: true }));
  g.add(creaRuotaStradale('ruota_4', rRuota, 0.28, -2.95, -0.98, q, { truck: true, dual: true }));

  const creaPortaBus = (nome, px, w) => {
    const pg = new THREE.Group();
    pg.name = nome;
    pg.position.set(px, 1.62, 1.27);
    const pb = new Builder(q);
    pb.rbox('scuro', w, 2.22, 0.06, 0.06, 2, 0.015, 0, 0, 0);
    pb.rbox(kVetro, w - 0.16, 1.88, 0.075, 0.06, 2, 0.01, 0, 0.08, 0);
    pb.box('scuro', 0.05, 2.18, 0.08, 0, 0, 0);
    pb.build(pg);
    return pg;
  };
  g.add(creaPortaBus('porta_1', 4.68, 1.15));
  g.add(creaPortaBus('porta_2', -0.15, 1.32));
  return g;
}

// ============================================================================
// 12. FURGONE — Furgone commerciale europeo scolpito (5.6 m)
// Materiali statici (8): bianco, scuro, cromo, faro, faro_rosso, vetro, blu, interno
// ============================================================================
function creaFurgone(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q);
  const rs = seg(q, 18, 12, 8);
  const kVetro = d === 0 ? 'vetro_opaco' : 'vetro';
  const rRuota = 0.37;

  b.loftX('bianco', [
    { x: -2.78, y0: 0.44, y1: 2.38, hw: 1.02, pTop: 4.5, pBot: 5.5, topScale: 0.90 },
    { x: -2.45, y0: 0.38, y1: 2.45, hw: 1.06, pTop: 4.8, pBot: 5.5, topScale: 0.90 },
    { x: +0.95, y0: 0.38, y1: 2.45, hw: 1.06, pTop: 4.8, pBot: 5.5, topScale: 0.90 },
    { x: +1.55, y0: 0.38, y1: 2.22, hw: 1.05, pTop: 4.0, pBot: 5.0, topScale: 0.88 },
    { x: +2.10, y0: 0.40, y1: 1.54, hw: 1.04, pTop: 3.4, pBot: 4.5, topScale: 0.94 },
    { x: +2.65, y0: 0.42, y1: 1.28, hw: 0.96, pTop: 3.0, pBot: 4.0, topScale: 0.96 },
    { x: +2.80, y0: 0.50, y1: 1.08, hw: 0.82, pTop: 2.6, pBot: 3.5, topScale: 0.98 },
  ], rs, true, true);

  b.rbox('scuro', 0.34, 0.36, 2.08, 0.10, 2, 0.03, 2.66, 0.56, 0);
  b.rbox('scuro', 0.28, 0.30, 2.06, 0.08, 2, 0.03, -2.68, 0.52, 0);
  b.rbox('scuro', 0.12, 0.38, 1.38, 0.06, 2, 0.02, 2.75, 0.96, 0);
  b.box('cromo', 0.04, 0.05, 1.22, 2.81, 1.04, 0);
  if (d >= 1) b.box('cromo', 0.04, 0.05, 1.14, 2.81, 0.90, 0);

  for (const s of [-1, 1]) {
    b.box('scuro', 4.65, 0.26, 0.05, -0.15, 0.62, s * 1.06);
    b.passaruota('scuro', rRuota, 1.68, s * 1.03, seg(q, 12, 8, 6));
    b.passaruota('scuro', rRuota, -1.58, s * 1.03, seg(q, 12, 8, 6));
    b.rbox('faro', 0.14, 0.20, 0.36, 0.06, 2, 0.015, 2.68, 1.02, s * 0.78, s * -0.22, 0, -0.15);
    b.rbox('faro_rosso', 0.08, 0.62, 0.16, 0.04, 2, 0.01, -2.76, 1.16, s * 0.94);
    b.rbox(kVetro, 0.98, 0.68, 0.06, 0.08, 2, 0.015, 1.18, 1.72, s * 1.03);
    b.box('blu', 3.4, 0.14, 0.04, -0.82, 1.38, s * 1.06);
  }

  b.rbox(kVetro, 0.10, 0.92, 1.84, 0.10, 2, 0.02, 1.84, 1.86, 0, 0, 0, -0.58);

  if (d >= 1) {
    b.box('scuro', 0.56, 0.48, 1.78, 1.78, 1.32, 0);
    b.toro('scuro', 0.20, 0.022, 1.48, 1.54, -0.46, 0, Math.PI / 2, 0.48, 10);
    for (const sz of [-0.46, 0.46]) b.box('interno', 0.42, 0.82, 0.48, 0.98, 1.52, sz);
    b.box('scuro', 0.08, 1.75, 1.92, 0.46, 1.48, 0);
  }
  aggiungiSpecchietti(b, q, 1.62, 1.58, 1.04, 0.20, 0.12, 0.26, 'cromo');

  if (d === 2) {
    for (const bx of [-2.1, -0.6, 0.7]) b.box('scuro', 0.08, 0.06, 1.56, bx, 2.49, 0);
  }
  b.build(g);

  g.add(creaRuotaStradale('ruota_1', rRuota, 0.24, 1.68, 0.95, q));
  g.add(creaRuotaStradale('ruota_2', rRuota, 0.24, 1.68, -0.95, q));
  g.add(creaRuotaStradale('ruota_3', rRuota, 0.24, -1.58, 0.95, q));
  g.add(creaRuotaStradale('ruota_4', rRuota, 0.24, -1.58, -0.95, q));

  const portaLat = new THREE.Group();
  portaLat.name = 'porta_1';
  portaLat.position.set(-0.35, 1.46, 1.07);
  const p1b = new Builder(q);
  p1b.rbox('bianco', 1.34, 1.72, 0.05, 0.06, 2, 0.015, 0, 0, 0);
  p1b.box('blu', 1.32, 0.14, 0.06, 0, -0.08, 0);
  p1b.box('scuro', 1.32, 0.24, 0.06, 0, -0.82, 0);
  p1b.box('scuro', 0.16, 0.05, 0.08, 0.48, -0.18, 0);
  p1b.build(portaLat);
  g.add(portaLat);

  const portaPost = new THREE.Group();
  portaPost.name = 'porta_2';
  portaPost.position.set(-2.79, 1.48, 0.92);
  const p2b = new Builder(q);
  p2b.rbox('bianco', 0.06, 1.78, 1.80, 0.06, 2, 0.015, 0, 0, -0.90);
  p2b.rbox(kVetro, 0.075, 0.62, 1.42, 0.08, 2, 0.01, 0, 0.42, -0.90);
  p2b.box('scuro', 0.075, 1.74, 0.04, 0, 0, -0.90);
  p2b.build(portaPost);
  g.add(portaPost);
  return g;
}

// ============================================================================
// ESPORTAZIONE MODELLI
// ============================================================================
export const MODELLI = {
  treno_testa:         { crea: creaTrenoTesta,         lunghezza: 25.0, larghezza:  3.05, altezza:  4.51 },
  treno_carrozza:      { crea: creaTrenoCarrozza,      lunghezza: 25.0, larghezza:  3.05, altezza:  3.97 },
  treno_montagna:      { crea: creaTrenoMontagna,      lunghezza: 16.5, larghezza:  2.85, altezza:  4.08 },
  aereo_linea:         { crea: creaAereoLinea,         lunghezza: 38.0, larghezza: 35.70, altezza: 11.72 },
  aereo_piccolo:       { crea: creaAereoPiccolo,       lunghezza:  8.4, larghezza: 10.90, altezza:  2.77 },
  elicottero_civile:   { crea: creaElicotteroCivile,   lunghezza: 12.6, larghezza: 10.60, altezza:  3.48 },
  elicottero_militare: { crea: creaElicotteroMilitare, lunghezza: 15.2, larghezza: 13.40, altezza:  4.40 },
  camion:              { crea: creaCamion,             lunghezza:  7.6, larghezza:  2.80, altezza:  3.27 },
  tir_motrice:         { crea: creaTirMotrice,         lunghezza:  6.2, larghezza:  2.90, altezza:  3.85 },
  tir_rimorchio:       { crea: creaTirRimorchio,       lunghezza: 13.7, larghezza:  2.55, altezza:  4.00 },
  autobus:             { crea: creaAutobus,            lunghezza: 12.0, larghezza:  2.95, altezza:  3.30 },
  furgone:             { crea: creaFurgone,            lunghezza:  5.6, larghezza:  2.50, altezza:  2.52 },
};
