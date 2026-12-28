// Mezzi di trasporto — La Rossa dei Borghi (contributi/gemini)
// 16 modelli: treno_testa, treno_carrozza, treno_montagna, aereo_linea, aereo_piccolo,
// elicottero_civile, elicottero_militare, camion, tir_motrice, tir_rimorchio, autobus,
// furgone, tram, moto, trattore, pulmino.
// Formato: MODELLI = { nome: { crea(qualita), lunghezza, larghezza, altezza } }
// Metri, Y in alto, base a y = 0, centro in x = 0 e z = 0, muso verso +X.
// Max 8 mesh totali in alta/media (parti fisse unite per materiale; separate solo ruote,
// eliche, rotori), max 4 mesh in leggera. Max 25k / 8k / 1.5k triangoli.
// Nessun marchio, logo o modello reale riconoscibile: tutto di fantasia.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DET = { alta: 2, media: 1, leggera: 0 };
const det = q => (q in DET ? DET[q] : 1);
const seg = (q, a, m, l) => (q === 'alta' ? a : q === 'leggera' ? l : m);

// ============================================================================
// TEXTURE PROCEDURALI IN CANVAS (condivise, max 1024x1024)
// Nei loft UV v = 1 è la cima (canvas y = 0), v = 0 è il fondo (canvas y = h)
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
    g.fillStyle = '#1b1f26'; g.fillRect(0, h * 0.30, w * 0.84, h * 0.28);
    g.fillStyle = '#e6ebf0'; g.fillRect(0, h * 0.66, w, h * 0.026);
    g.fillStyle = '#242931'; g.fillRect(0, h * 0.695, w, h * 0.042);
    g.fillStyle = '#d4dae2'; g.fillRect(0, h * 0.745, w, h * 0.014);
    g.strokeStyle = 'rgba(0,0,0,0.14)'; g.lineWidth = 2;
    for (let x = 64; x < w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  }),

  trenoMontagna: texCanvas(512, 512, (g, w, h) => {
    // Parte alta panna/crema, fascia rossa, fascia bassa verde alpino
    g.fillStyle = '#ede5d2'; g.fillRect(0, 0, w, h * 0.54);
    g.fillStyle = '#b41727'; g.fillRect(0, h * 0.54, w, h * 0.065);
    g.fillStyle = '#1f5a3f'; g.fillRect(0, h * 0.605, w, h * 0.395);
    g.strokeStyle = 'rgba(0,0,0,0.14)'; g.lineWidth = 2;
    for (let x = 64; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  }),

  aereoLinea: texCanvas(1024, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#f7f9fc');
    grd.addColorStop(0.54, '#f0f3f7');
    grd.addColorStop(0.64, '#d3dae3');
    grd.addColorStop(1, '#a7b2c0');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b91b2b'; g.fillRect(w * 0.06, h * 0.50, w * 0.85, h * 0.048);
    g.fillStyle = '#dda636'; g.fillRect(w * 0.06, h * 0.552, w * 0.84, h * 0.020);
    g.fillStyle = '#20324a';
    g.font = 'bold 28px sans-serif';
    g.fillText('AEROBORGHI', w * 0.62, h * 0.34);
    for (let i = 0; i < 28; i++) {
      const wx = w * 0.22 + i * 21;
      if (i === 13 || i === 14) continue;
      g.fillStyle = '#121f2e';
      g.beginPath(); g.roundRect(wx, h * 0.39, 11, 20, 5); g.fill();
      g.fillStyle = 'rgba(185,220,250,0.45)';
      g.fillRect(wx + 2, h * 0.396, 7, 6);
    }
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

  bus: texCanvas(1024, 512, (g, w, h) => {
    // Stile oliland.jpg: bianco perla sopra, fascia oro, blu reale sotto
    g.fillStyle = '#f2f4f7'; g.fillRect(0, 0, w, h * 0.62);
    g.fillStyle = '#d9a12e'; g.fillRect(0, h * 0.62, w, h * 0.045);
    g.fillStyle = '#1b4785'; g.fillRect(0, h * 0.665, w, h * 0.335);
    g.strokeStyle = 'rgba(0,0,0,0.14)'; g.lineWidth = 2;
    for (let x = 96; x < w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  }),

  pulmino: texCanvas(512, 512, (g, w, h) => {
    // Livrea navetta turistica: panna/avorio sopra, filetto oro, rosso borgo sotto
    g.fillStyle = '#f3eee2'; g.fillRect(0, 0, w, h * 0.60);
    g.fillStyle = '#d9a12e'; g.fillRect(0, h * 0.60, w, h * 0.04);
    g.fillStyle = '#a81929'; g.fillRect(0, h * 0.64, w, h * 0.36);
    g.strokeStyle = 'rgba(0,0,0,0.13)'; g.lineWidth = 2;
    for (let x = 80; x < w; x += 96) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  }),

  furgone: texCanvas(512, 512, (g, w, h) => {
    g.fillStyle = '#f2f4f7'; g.fillRect(0, 0, w, h);
    // Striscia azzurra/blu discreta sulla fiancata e fascia paracolpi inferiore
    g.fillStyle = '#1e4d8c'; g.fillRect(w * 0.06, h * 0.50, w * 0.68, h * 0.065);
    g.fillStyle = '#252a31'; g.fillRect(0, h * 0.83, w, h * 0.17);
    // Linee porte scorrevole e cabina disegnate nitide senza z-fighting!
    g.strokeStyle = 'rgba(20,25,30,0.45)'; g.lineWidth = 3;
    g.strokeRect(w * 0.36, h * 0.20, w * 0.24, h * 0.63);
    g.beginPath(); g.moveTo(w * 0.62, h * 0.16); g.lineTo(w * 0.62, h * 0.83); g.stroke();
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

  // Texture ruota unificata (1 sola mesh per ruota/assale!):
  // v in [0..0.28] e [0.72..1.0] = cerchio in lega metallico con razze, centro = battistrada gomma
  ruota: texCanvas(256, 256, (g, w, h) => {
    // Gomma scura nella fascia centrale (battistrada + spalle)
    g.fillStyle = '#1f2125'; g.fillRect(0, 0, w, h);
    // Scanalature battistrada
    g.fillStyle = '#131518';
    for (let x = 0; x < w; x += 16) g.fillRect(x, h * 0.30, 6, h * 0.40);
    // Fasce cerchione metallico sui lati (v vicino a 0 e 1 -> y in cima e fondo)
    const drawRim = (y0, y1) => {
      const grd = g.createLinearGradient(0, y0, 0, y1);
      grd.addColorStop(0, '#cfd6de');
      grd.addColorStop(0.55, '#aeb7c2');
      grd.addColorStop(1, '#555d66');
      g.fillStyle = grd; g.fillRect(0, y0, w, y1 - y0);
      // 6 razze scure alternate
      g.fillStyle = '#2d323a';
      const n = 6;
      for (let i = 0; i < n; i++) {
        g.fillRect((i + 0.25) * (w / n), y0 + (y1 - y0) * 0.22, (w / n) * 0.48, (y1 - y0) * 0.56);
      }
    };
    drawRim(0, h * 0.28);
    drawRim(h * 0.72, h);
  }),

  // Texture assale ferroviario (acciaio lucido sui bordi, centro grigio scuro)
  ruotaTreno: texCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#30353d'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c8d0d8'; g.fillRect(0, h * 0.30, w, h * 0.40);
    g.fillStyle = '#9aa3ae'; g.fillRect(0, h * 0.24, w, h * 0.08);
    g.fillRect(0, h * 0.68, w, h * 0.08);
  }),
};

// ============================================================================
// MATERIALI CONDIVISI
// Vetri scuri e lucidi come l'aereo (nessuna vernice trasparente che traspare!)
// ============================================================================
function mat(colore, op = {}) {
  return new THREE.MeshStandardMaterial({
    color: colore,
    roughness: op.r ?? 0.45,
    metalness: op.m ?? 0.15,
    map: op.map ?? null,
    side: op.doppio ? THREE.DoubleSide : THREE.FrontSide,
    emissive: op.e ?? 0x000000,
    emissiveIntensity: op.ei ?? 1,
  });
}

const MATS = {
  rosso:           mat(0xb81424, { r: 0.22, m: 0.42 }),
  rosso_tex:       mat(0xffffff, { r: 0.24, m: 0.36, map: TEX.trenoRosso }),
  treno_mont_tex:  mat(0xffffff, { r: 0.32, m: 0.18, map: TEX.trenoMontagna }),
  corallo:         mat(0xd62d26, { r: 0.24, m: 0.30 }),
  bianco:          mat(0xf1f3f6, { r: 0.28, m: 0.14 }),
  crema:           mat(0xede5d2, { r: 0.34, m: 0.10 }),
  cassone_tex:     mat(0xffffff, { r: 0.40, m: 0.14, map: TEX.cassone }),
  aereo_tex:       mat(0xffffff, { r: 0.26, m: 0.22, map: TEX.aereoLinea }),
  bus_tex:         mat(0xffffff, { r: 0.28, m: 0.22, map: TEX.bus }),
  pulmino_tex:     mat(0xffffff, { r: 0.28, m: 0.22, map: TEX.pulmino }),
  furgone_tex:     mat(0xffffff, { r: 0.30, m: 0.16, map: TEX.furgone }),
  blu:             mat(0x1e4d8c, { r: 0.26, m: 0.32 }),
  militare:        mat(0xffffff, { r: 0.78, m: 0.08, map: TEX.militare }),
  rimorchio_tex:   mat(0xffffff, { r: 0.38, m: 0.18, map: TEX.rimorchio }),
  argento:         mat(0xcad1da, { r: 0.30, m: 0.65 }),
  cromo:           mat(0xe2e7ee, { r: 0.16, m: 0.88 }),
  scuro:           mat(0x262a30, { r: 0.62, m: 0.24 }),
  ruota_mat:       mat(0xffffff, { r: 0.60, m: 0.28, map: TEX.ruota }),
  ruota_treno_mat: mat(0xffffff, { r: 0.38, m: 0.62, map: TEX.ruotaTreno }),
  // Vetri scuri e lucidi a specchio (come quelli dell'aereo!)
  vetro:           mat(0x1c3140, { r: 0.07, m: 0.76 }),
  parabrezza:      mat(0x3b5c70, { r: 0.05, m: 0.76 }),
  tappo:           mat(0x14181c, { r: 0.5, m: 0.2 }),
  arancio:         mat(0xe07a12, { r: 0.28, m: 0.28 }),
  giallo:          mat(0xe8b414, { r: 0.28, m: 0.28 }),
  oliva:           mat(0x545c3c, { r: 0.78, m: 0.05 }),
  verde:           mat(0x2c6b3f, { r: 0.28, m: 0.28 }),
  terra:           mat(0x8a6f4d, { r: 0.98, m: 0 }),
  faro:            mat(0xfff8e6, { r: 0.15, m: 0.1, e: 0xfff3cc, ei: 1.5 }),
  faro_rosso:      mat(0xc8161d, { r: 0.2, m: 0.1, e: 0xff2222, ei: 1.3 }),
  display:         mat(0xffffff, { r: 0.3, m: 0.1, map: TEX.display, e: 0xffaa22, ei: 0.65 }),
  display_treno:   mat(0xffffff, { r: 0.3, m: 0.1, map: TEX.displayTreno, e: 0xffbb33, ei: 0.65 }),
};

// ============================================================================
// UTILITY GEOMETRICHE AVANZATE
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
// BUILDER (unisce per materiale; in leggera collassa i materiali a max 2 mesh statiche!)
// ============================================================================
class Builder {
  constructor(q = 'media', primaryMatLeggera = null) {
    this.q = q;
    this.d = det(q);
    this.primaryLeggera = primaryMatLeggera;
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
  _key(k) {
    return k; // i materiali senza texture si fondono poi in uno solo (esterni.js): da lontano restano vetri, fari e teloni
  }
  add(geo, k) {
    const kk = this._key(k);
    const g = normalizeGeo(geo);
    g.applyMatrix4(this.top());
    if (!this.parts.has(kk)) this.parts.set(kk, []);
    this.parts.get(kk).push(g);
  }
  box(k, w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    this.push(x, y, z, ry, rx, rz);
    this.add(new THREE.BoxGeometry(w, h, d), k);
    this.pop();
  }
  rbox(k, w, h, d, r = 0.12, cs = 3, bv = 0.04, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    if (this.d === 0) { this.box(k, w, h, d, x, y, z, ry, rx, rz); return; }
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
// PARTI MOBILI AD ALTA EFFICIENZA (1 SOLA MESH per asse / ruota / elica / rotore!)
// ============================================================================
// Crea un asse ruote stradali (sinistra + destra oppure ruota singola se halfTrack === 0) in 1 SOLA MESH!
function creaAsseStradale(nome, r, larg, x, halfTrack, q, op = {}) {
  const g = new THREE.Group();
  g.name = nome;
  g.position.set(x, r, 0);
  const d = det(q);
  const radSeg = seg(q, 20, 14, 8);
  const b = new Builder(q);
  const rimRatio = op.rimRatio ?? 0.56;
  const rRim = r * rimRatio;

  const aggiungiPneumatico = zOff => {
    const hw = larg * 0.5;
    // LatheGeometry con 8 punti simmetrici: UV v in [0..0.28] e [0.72..1] = cerchio metallico, centro = gomma!
    const pts = d === 0
      ? [
          new THREE.Vector2(0.01, -hw * 0.80),
          new THREE.Vector2(rRim, -hw * 0.85),
          new THREE.Vector2(r, -hw * 0.85),
          new THREE.Vector2(r, hw * 0.85),
          new THREE.Vector2(rRim, hw * 0.85),
          new THREE.Vector2(0.01, hw * 0.80),
        ]
      : [
          new THREE.Vector2(0.01, -hw * 0.65),
          new THREE.Vector2(rRim * 0.96, -hw * 0.72),
          new THREE.Vector2(r * 0.84, -hw),
          new THREE.Vector2(r, -hw * 0.62),
          new THREE.Vector2(r, hw * 0.62),
          new THREE.Vector2(r * 0.84, hw),
          new THREE.Vector2(rRim * 0.96, hw * 0.72),
          new THREE.Vector2(0.01, hw * 0.65),
        ];
    const geo = new THREE.LatheGeometry(pts, radSeg);
    geo.rotateX(Math.PI / 2);
    b.push(0, 0, zOff);
    b.add(geo, 'ruota_mat');
    b.pop();
  };

  const zList = halfTrack > 0 ? [-halfTrack, halfTrack] : [0];
  for (const zBase of zList) {
    if (op.dual && d >= 1) {
      const gap = larg * 0.54;
      aggiungiPneumatico(zBase - gap);
      aggiungiPneumatico(zBase + gap);
    } else {
      aggiungiPneumatico(zBase);
    }
  }
  // Semiasse sottile tra le due ruote (solo se halfTrack > 0 e non aereo)
  if (halfTrack > 0 && !op.noAxle && d >= 1) {
    b.cyl('ruota_mat', r * 0.14, r * 0.14, halfTrack * 1.9, 6, 0, 0, 0, 0, Math.PI / 2, 0);
  }
  b.build(g);
  return g;
}

// Assale ferroviario completo in 1 SOLA MESH (base esatta y = 0.00!)
function creaAssaleTreno(nome, r, scartamento, x, q) {
  const g = new THREE.Group();
  g.name = nome;
  g.position.set(x, r, 0);
  const d = det(q);
  const radSeg = seg(q, 18, 12, 8);
  const b = new Builder(q);
  const hz = scartamento * 0.5;
  b.cyl('ruota_treno_mat', 0.085, 0.085, scartamento + 0.16, d === 0 ? 6 : 8, 0, 0, 0, 0, Math.PI / 2, 0);
  for (const s of [-1, 1]) {
    b.cyl('ruota_treno_mat', r - 0.02, r - 0.02, 0.12, radSeg, 0, 0, s * hz, 0, Math.PI / 2, 0);
    if (d >= 1) {
      b.cyl('ruota_treno_mat', r, r, 0.028, radSeg, 0, 0, s * (hz - 0.068), 0, Math.PI / 2, 0);
    }
  }
  b.build(g);
  return g;
}

function aggiungiSpecchietti(b, q, x, y, halfW, braccio = 0.24, wSpec = 0.14, hSpec = 0.32) {
  if (det(q) === 0) return;
  for (const s of [-1, 1]) {
    // Bracci ancorati dentro la cabina (partono da halfW - 0.08!)
    b.box('scuro', 0.04, 0.035, braccio + 0.12, x, y + hSpec * 0.32, s * (halfW + braccio * 0.42));
    b.box('scuro', 0.04, 0.035, braccio + 0.12, x, y - hSpec * 0.32, s * (halfW + braccio * 0.42));
    b.rbox('scuro', 0.08, hSpec, wSpec, 0.03, 2, 0.015, x - 0.02, y, s * (halfW + braccio + wSpec * 0.32));
  }
}

// ============================================================================
// 1. TRENO_TESTA — Treno rosso alta velocità (approvato, unito <= 8 / <= 4 mesh)
// ============================================================================
function creaTrenoTesta(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'rosso_tex');
  const rs = seg(q, 24, 16, 8);
  const scart = 1.44;
  const rRuota = 0.46;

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

  // Parabrezza scuro lucido (staccato 3 cm dal muso)
  b.loftX('vetro', [
    { x: +7.50, y0: 2.25, y1: 3.60, hw: 1.38, pTop: 3.2, pBot: 3.8, topScale: 0.82 },
    { x: +8.75, y0: 2.15, y1: 3.19, hw: 1.28, pTop: 2.8, pBot: 3.4, topScale: 0.76 },
    { x: +9.85, y0: 2.06, y1: 2.60, hw: 1.06, pTop: 2.4, pBot: 2.8, topScale: 0.72 },
  ], seg(q, 16, 12, 6), false, true);

  // Fascia finestrini scura e vetri lucidi staccati 3 cm (niente z-fighting!) + porte integrate
  for (const s of [-1, 1]) {
    b.box('scuro', 17.8, 1.10, 0.06, -3.2, 2.48, s * 1.49);
    if (d === 0) {
      b.box('vetro', 16.2, 0.86, 0.06, -2.8, 2.48, s * 1.52);
    } else {
      const nFin = d === 2 ? 9 : 7;
      for (let i = 0; i < nFin; i++) {
        const fx = -10.4 + i * (15.2 / nFin);
        b.rbox('vetro', (13.8 / nFin), 0.88, 0.06, 0.12, 2, 0.015, fx, 2.48, s * 1.52);
      }
      b.rbox('vetro', 1.55, 0.82, 0.06, 0.12, 2, 0.015, 6.7, 2.56, s * 1.50);
      // Porte scorrevoli integrate nella carrozzeria (staccate 3 cm dal fianco)
      for (const px of [4.85, -11.25]) {
        b.rbox('scuro', 1.08, 2.18, 0.05, 0.06, 2, 0.01, px, 2.02, s * 1.50);
        b.rbox('vetro', 0.56, 0.90, 0.06, 0.08, 2, 0.01, px, 2.38, s * 1.52);
      }
    }
  }

  for (const s of [-1, 1]) {
    b.rbox('faro', 0.62, 0.14, 0.28, 0.05, 2, 0.02, 11.25, 1.38, s * 0.76, s * -0.45, 0, -0.30);
  }
  b.rbox('faro', 0.16, 0.12, 0.42, 0.04, 2, 0.01, 7.62, 3.55, 0, 0, 0, -0.45);
  b.rbox('scuro', 0.36, 2.55, 1.85, 0.18, 2, 0.05, -12.34, 2.25, 0);

  if (d >= 1) {
    b.push(-8.8, 3.92, 0);
    b.box('scuro', 1.4, 0.12, 1.3, 0, 0.06, 0);
    b.cyl('scuro', 0.03, 0.03, 1.45, 6, -0.22, 0.22, 0.45, 0, 0, -1.25);
    b.cyl('scuro', 0.03, 0.03, 1.45, 6, -0.22, 0.22, -0.45, 0, 0, -1.25);
    b.cyl('scuro', 0.025, 0.025, 1.35, 6, 0.15, 0.42, 0.42, 0, 0, 1.28);
    b.cyl('scuro', 0.025, 0.025, 1.35, 6, 0.15, 0.42, -0.42, 0, 0, 1.28);
    b.box('scuro', 0.14, 0.06, 1.55, -0.25, 0.56, 0);
    b.pop();
  }

  for (const bx of [-8.6, 5.2]) {
    b.box('scuro', 3.4, 0.24, 1.85, bx, 0.56, 0);
    b.box('scuro', 0.85, 0.35, 1.95, bx, 0.66, 0);
  }
  b.build(g); // 4 mesh statiche in alta/media, 2 in leggera!

  const assaliX = d === 0 ? [5.2, -8.6] : [6.45, 3.95, -7.35, -9.85];
  assaliX.forEach((ax, i) => g.add(creaAssaleTreno(`ruota_${i + 1}`, rRuota, scart, ax, q)));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 2. TRENO_CARROZZA — Carrozza intermedia alta velocità (approvato, <= 8 / <= 4 mesh)
// ============================================================================
function creaTrenoCarrozza(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'rosso_tex');
  const rs = seg(q, 24, 16, 8);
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
  b.rbox('scuro', 0.36, 2.55, 1.85, 0.18, 2, 0.05, -12.32, 2.25, 0);
  b.rbox('scuro', 0.36, 2.55, 1.85, 0.18, 2, 0.05, +12.32, 2.25, 0);

  for (const s of [-1, 1]) {
    b.box('scuro', 21.0, 1.10, 0.06, 0, 2.48, s * 1.49);
    if (d === 0) {
      b.box('vetro', 19.6, 0.86, 0.06, 0, 2.48, s * 1.52);
    } else {
      const nFin = d === 2 ? 11 : 8;
      for (let i = 0; i < nFin; i++) {
        const fx = -9.4 + i * (18.8 / (nFin - 1));
        b.rbox('vetro', (16.5 / nFin), 0.88, 0.06, 0.12, 2, 0.015, fx, 2.48, s * 1.52);
      }
      b.box('display_treno', 1.1, 0.24, 0.05, 0, 3.24, s * 1.49);
      for (const px of [11.15, -11.15]) {
        b.rbox('scuro', 1.08, 2.18, 0.05, 0.06, 2, 0.01, px, 2.02, s * 1.50);
        b.rbox('vetro', 0.56, 0.90, 0.06, 0.08, 2, 0.01, px, 2.38, s * 1.52);
      }
    }
  }

  for (const bx of [-8.6, 8.6]) {
    b.box('scuro', 3.4, 0.24, 1.85, bx, 0.56, 0);
    b.box('scuro', 0.85, 0.35, 1.95, bx, 0.66, 0);
  }
  b.build(g); // 4 mesh statiche in alta/media, 2 in leggera!

  const assaliX = d === 0 ? [8.6, -8.6] : [9.85, 7.35, -7.35, -9.85];
  assaliX.forEach((ax, i) => g.add(creaAssaleTreno(`ruota_${i + 1}`, rRuota, scart, ax, q)));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 3. TRENO_MONTAGNA — Automotrice alpina panoramica (approvato, <= 8 / <= 4 mesh)
// ============================================================================
function creaTrenoMontagna(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'treno_mont_tex');
  const rs = seg(q, 20, 14, 8);
  const scart = 1.32;
  const rRuota = 0.40;

  // Unica scocca loftata con livrea verde/rosso/crema in canvas (1 sola mesh carrozzeria!)
  b.loftX('treno_mont_tex', [
    { x: -8.18, y0: 0.86, y1: 3.36, hw: 1.22, pTop: 3.2, pBot: 3.8, topScale: 0.86 },
    { x: -7.40, y0: 0.72, y1: 3.52, hw: 1.40, pTop: 3.6, pBot: 4.8, topScale: 0.86 },
    { x: +7.40, y0: 0.72, y1: 3.52, hw: 1.40, pTop: 3.6, pBot: 4.8, topScale: 0.86 },
    { x: +8.18, y0: 0.86, y1: 3.36, hw: 1.22, pTop: 3.2, pBot: 3.8, topScale: 0.86 },
  ], rs, true, true);

  for (const s of [-1, 1]) {
    b.box('scuro', 13.8, 1.28, 0.06, 0, 2.58, s * 1.38);
    if (d === 0) {
      b.box('vetro', 12.8, 1.12, 0.06, 0, 2.58, s * 1.41);
    } else {
      const nFin = d === 2 ? 6 : 5;
      for (let i = 0; i < nFin; i++) {
        const fx = -5.4 + i * (10.8 / (nFin - 1));
        b.rbox('vetro', 1.65, 1.14, 0.06, 0.12, 2, 0.015, fx, 2.58, s * 1.41);
        b.box('vetro', 1.55, 0.34, 0.06, fx, 3.28, s * 1.26, 0, s * -0.58, 0);
      }
      for (const px of [3.4, -3.4]) {
        b.rbox('scuro', 1.18, 2.08, 0.05, 0.06, 2, 0.01, px, 1.98, s * 1.40);
        b.rbox('vetro', 0.86, 0.90, 0.06, 0.08, 2, 0.01, px, 2.44, s * 1.42);
      }
    }
  }

  for (const sx of [-1, 1]) {
    b.rbox('vetro', 0.08, 1.16, 2.12, 0.14, 2, 0.02, sx * 7.86, 2.56, 0, 0, 0, sx * -0.14);
    b.rbox('scuro', 0.65, 0.42, 2.18, 0.06, 2, 0.02, sx * 7.88, 0.56, 0, 0, 0, sx * 0.25);
    for (const sz of [-0.72, 0.72]) {
      b.cyl('scuro', 0.16, 0.16, 0.14, 8, sx * 8.12, 1.28, sz, 0, 0, Math.PI / 2);
      b.cyl('faro', 0.12, 0.12, 0.16, 8, sx * 8.15, 1.28, sz, 0, 0, Math.PI / 2);
    }
    if (d >= 1) b.cyl('faro', 0.11, 0.11, 0.12, 8, sx * 7.62, 3.30, 0, 0, 0, Math.PI / 2);
  }

  b.rbox('scuro', 4.6, 0.22, 1.55, 0.06, 2, 0.02, -2.5, 3.58, 0);
  b.rbox('scuro', 2.4, 0.20, 1.45, 0.06, 2, 0.02, 3.2, 3.57, 0);
  if (d >= 1) {
    b.push(0.4, 3.54, 0);
    b.box('scuro', 1.1, 0.10, 1.1, 0, 0.05, 0);
    b.cyl('scuro', 0.03, 0.03, 1.1, 6, -0.18, 0.22, 0.38, 0, 0, -1.15);
    b.cyl('scuro', 0.03, 0.03, 1.1, 6, -0.18, 0.22, -0.38, 0, 0, -1.15);
    b.cyl('scuro', 0.025, 0.025, 1.0, 6, 0.14, 0.42, 0.34, 0, 0, 1.15);
    b.cyl('scuro', 0.025, 0.025, 1.0, 6, 0.14, 0.42, -0.34, 0, 0, 1.15);
    b.box('scuro', 0.12, 0.05, 1.42, -0.15, 0.54, 0);
    b.pop();
  }

  for (const bx of [-4.8, 4.8]) {
    b.box('scuro', 2.6, 0.24, 1.72, bx, 0.52, 0);
    b.box('scuro', 0.7, 0.32, 1.80, bx, 0.62, 0);
  }
  b.build(g); // 4 mesh statiche in alta/media, 2 in leggera!

  const assaliX = d === 0 ? [4.8, -4.8] : [5.75, 3.85, -3.85, -5.75];
  assaliX.forEach((ax, i) => g.add(creaAssaleTreno(`ruota_${i + 1}`, rRuota, scart, ax, q)));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 4. AEREO_LINEA — Aereo di linea bimotore (~38 m, approvato, <= 8 / <= 4 mesh)
// ============================================================================
function creaAereoLinea(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'aereo_tex');
  const rs = seg(q, 24, 16, 8);
  const yFus = 3.72;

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

  if (d >= 1) {
    b.loftX('bianco', [
      { x: -4.8, y0: yFus - 2.18, y1: yFus - 0.70, hw: 1.55, p: 2.5 },
      { x: -2.0, y0: yFus - 2.26, y1: yFus - 0.45, hw: 2.10, p: 2.8 },
      { x: +3.2, y0: yFus - 2.26, y1: yFus - 0.45, hw: 2.10, p: 2.8 },
      { x: +6.0, y0: yFus - 2.10, y1: yFus - 0.80, hw: 1.45, p: 2.4 },
    ], seg(q, 14, 10, 6), true, true);
  }

  b.loftX('vetro', [
    { x: +14.80, y0: yFus + 0.62, y1: yFus + 1.44, hw: 1.50, pTop: 2.4, pBot: 2.4, topScale: 0.86 },
    { x: +16.05, y0: yFus + 0.44, y1: yFus + 1.21, hw: 1.35, pTop: 2.2, pBot: 2.2, topScale: 0.82 },
    { x: +16.78, y0: yFus + 0.28, y1: yFus + 0.87, hw: 1.05, pTop: 2.0, pBot: 2.0, topScale: 0.82 },
  ], seg(q, 14, 10, 6), false, true);

  const wSeg = seg(q, 14, 10, 6);
  for (const m of [false, true]) {
    const s = m ? -1 : 1;
    b.wing('bianco', {
      rootX: +0.9, rootY: yFus - 1.35, rootZ: 1.75,
      tipX: -5.4, tipY: yFus + 0.25, tipZ: 17.3,
      rootChord: 6.2, tipChord: 1.55, rootThick: 0.68, tipThick: 0.18,
      segs: wSeg, mirrorZ: m
    });
    b.wing('rosso', {
      rootX: -5.4, rootY: yFus + 0.25, rootZ: 17.25,
      tipX: -6.45, tipY: yFus + 2.25, tipZ: 17.85,
      rootChord: 1.55, tipChord: 0.52, rootThick: 0.16, tipThick: 0.08,
      segs: seg(q, 10, 8, 6), mirrorZ: m
    });
    if (d >= 1) {
      for (const [fx, fy, fz] of [[-1.6, yFus - 1.15, 5.2], [-3.1, yFus - 0.72, 9.2], [-4.5, yFus - 0.30, 12.8]]) {
        b.sfera('bianco', 0.22, fx, fy, s * fz, 4.2, 0.75, 0.75, 8);
      }
    }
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

  // Deriva verticale cremisi + stabilizzatori orizzontali
  b.push(0, yFus + 1.15, 0, 0, -Math.PI / 2, 0);
  b.wing('rosso', {
    rootX: -14.2, rootY: 0, rootZ: 0.2, tipX: -18.2, tipY: 0, tipZ: 6.85,
    rootChord: 5.8, tipChord: 1.95, rootThick: 0.56, tipThick: 0.22,
    segs: seg(q, 12, 8, 6), mirrorZ: false
  });
  b.pop();
  for (const m of [false, true]) {
    b.wing('bianco', {
      rootX: -15.4, rootY: yFus + 0.65, rootZ: 0.65,
      tipX: -18.1, tipY: yFus + 1.25, tipZ: 6.45,
      rootChord: 3.1, tipChord: 1.05, rootThick: 0.30, tipThick: 0.10,
      segs: seg(q, 10, 8, 6), mirrorZ: m
    });
  }
  b.cyl('scuro', 0.14, 0.22, 0.55, 6, -19.0, yFus + 0.68, 0, 0, 0, Math.PI / 2);

  // Gambe carrello unite nelle parti fisse (solo ruote separate per stare <= 8 mesh!)
  b.cyl('cromo', 0.14, 0.12, 1.75, 8, 13.2, 1.25, 0);
  b.box('scuro', 0.14, 0.12, 0.75, 13.2, 0.38, 0);
  if (d >= 1) {
    b.box('bianco', 1.25, 0.08, 0.55, 13.3, 1.85, 0.42, 0, 0.4, 0);
    b.box('bianco', 1.25, 0.08, 0.55, 13.3, 1.85, -0.42, 0, -0.4, 0);
  }
  for (const s of [-1, 1]) {
    b.cyl('cromo', 0.18, 0.16, 2.05, 8, -1.2, 1.55, s * 3.8);
    b.box('scuro', 0.18, 0.16, 1.05, -1.2, 0.56, s * 3.8);
    if (d >= 1) {
      b.cyl('cromo', 0.09, 0.09, 1.95, 8, -1.2, 1.65, s * 2.95, 0, s * 0.72, 0);
      b.box('bianco', 1.4, 0.95, 0.08, -1.2, 1.95, s * 4.18);
    }
  }
  b.build(g); // 6 mesh statiche in alta/media, 2 in leggera!

  g.add(creaAsseStradale('ruota_1', 0.38, 0.26, 13.2, 0, q, { dual: true, rimRatio: 0.48 }));
  g.add(creaAsseStradale('ruota_2', 0.56, 0.38, -1.2, 3.8, q, { dual: true, noAxle: true, rimRatio: 0.46 }));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 5. AEREO_PICCOLO — Monomotore leggero ad ala alta (approvato, <= 8 / <= 4 mesh)
// ============================================================================
function creaAereoPiccolo(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'crema');
  const rs = seg(q, 18, 12, 8);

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
    b.box('blu', 5.8, 0.14, 0.05, 0.4, 1.24, s * 0.66, 0, 0, -0.02);
    b.box('rosso', 5.2, 0.06, 0.05, 0.5, 1.14, s * 0.66, 0, 0, -0.02);
  }
  b.rbox('scuro', 0.14, 0.16, 0.34, 0.04, 2, 0.01, 3.82, 1.12, 0);

  b.loftX('vetro', [
    { x: -0.35, y0: 1.54, y1: 2.16, hw: 0.70, pTop: 3.0, pBot: 4.0, topScale: 0.84 },
    { x: +1.45, y0: 1.54, y1: 2.20, hw: 0.72, pTop: 3.0, pBot: 4.0, topScale: 0.84 },
    { x: +2.38, y0: 1.54, y1: 1.68, hw: 0.63, pTop: 2.5, pBot: 3.0, topScale: 0.84 },
  ], seg(q, 14, 10, 6), true, true);

  const wSeg = seg(q, 12, 8, 6);
  for (const m of [false, true]) {
    const s = m ? -1 : 1;
    b.wing('crema', {
      rootX: 0.88, rootY: 2.18, rootZ: 0.1, tipX: 0.72, tipY: 2.42, tipZ: 5.25,
      rootChord: 1.52, tipChord: 1.08, rootThick: 0.22, tipThick: 0.13,
      segs: wSeg, mirrorZ: m
    });
    if (d >= 1) b.sfera('rosso', 0.14, 0.72, 2.42, s * 5.30, 3.8, 0.65, 0.9, 8);
    b.cyl('blu', 0.032, 0.032, 2.75, 6, 0.95, 1.62, s * 1.75, 0, s * -1.08, 0);
    b.wing('crema', {
      rootX: -3.45, rootY: 1.44, rootZ: 0.10, tipX: -3.65, tipY: 1.46, tipZ: 1.68,
      rootChord: 0.92, tipChord: 0.54, rootThick: 0.11, tipThick: 0.06,
      segs: seg(q, 8, 6, 6), mirrorZ: m
    });
  }
  b.push(0, 1.45, 0, 0, -Math.PI / 2, 0);
  b.wing('blu', {
    rootX: -3.20, rootY: 0, rootZ: 0.05, tipX: -3.95, tipY: 0, tipZ: 1.32,
    rootChord: 1.45, tipChord: 0.65, rootThick: 0.14, tipThick: 0.07,
    segs: seg(q, 10, 8, 6), mirrorZ: false
  });
  b.pop();

  // Gambe carrello unite alle parti fisse
  b.cyl('scuro', 0.045, 0.04, 0.82, 6, 2.72, 0.56, 0, 0, 0, 0.15);
  if (d >= 1) b.sfera('crema', 0.14, 2.78, 0.24, 0, 2.4, 0.9, 0.85, 8);
  for (const s of [-1, 1]) {
    b.box('blu', 0.14, 0.045, 1.28, 0.62, 0.58, s * 0.82, 0, s * 0.52, 0);
    if (d >= 1) b.sfera('crema', 0.16, 0.62, 0.28, s * 1.28, 2.5, 0.9, 0.85, 8);
  }
  if (d === 0) {
    // In leggera unisce ruota anteriore al carrello per stare esattamente a 4 mesh totali!
    b.cyl('scuro', 0.19, 0.19, 0.13, 6, 2.78, 0.19, 0, 0, Math.PI / 2, 0);
  }
  b.build(g); // 5 mesh statiche in alta/media, 2 in leggera!

  // Elica (1 sola mesh!)
  const elica = new THREE.Group();
  elica.name = 'elica';
  elica.position.set(3.96, 1.29, 0);
  const eb = new Builder(q);
  eb.cyl('scuro', 0.03, 0.21, 0.42, seg(q, 14, 10, 6), 0.16, 0, 0, 0, 0, -Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    eb.push(0.02, 0, 0, 0, a, 0);
    eb.rbox('scuro', 0.028, 0.88, 0.12, 0.04, 2, 0.008, 0, 0.48, 0, 0.28, 0, 0);
    eb.pop();
  }
  eb.build(elica);
  g.add(elica);

  if (d >= 1) g.add(creaAsseStradale('ruota_1', 0.19, 0.13, 2.78, 0, q, { rimRatio: 0.45 }));
  g.add(creaAsseStradale('ruota_2', 0.23, 0.16, 0.62, 1.28, q, { noAxle: true, rimRatio: 0.45 }));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 6. ELICOTTERO_CIVILE — Elicottero bimotore (approvato, fissate porte/vetri, <= 8 / <= 4)
// ============================================================================
function creaElicotteroCivile(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'corallo');
  const rs = seg(q, 20, 14, 8);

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
    // Fascia bianca e finestrini laterali staccati di 3.5 cm (ZERO righe d'ombra a zigzag!)
    b.box('bianco', 3.2, 0.22, 0.06, 1.35, 1.18, s * 1.19);
    b.rbox('vetro', 1.10, 0.64, 0.06, 0.08, 2, 0.015, 1.15, 1.82, s * 1.20);
  }

  // Cupola vetrata scura e lucida staccata 4 cm dalla scocca (ZERO shadow-acne!)
  b.loftX('vetro', [
    { x: +2.05, y0: 1.38, y1: 2.48, hw: 1.20, pTop: 2.8, pBot: 3.4, topScale: 0.82 },
    { x: +3.35, y0: 1.28, y1: 2.27, hw: 1.12, pTop: 2.4, pBot: 2.8, topScale: 0.78 },
    { x: +4.32, y0: 1.22, y1: 1.68, hw: 0.88, pTop: 2.0, pBot: 2.2, topScale: 0.82 },
  ], seg(q, 16, 10, 6), false, true);

  b.loftX('corallo', [
    { x: -5.95, y0: 1.98, y1: 2.34, hw: 0.16, p: 2 },
    { x: -3.50, y0: 1.80, y1: 2.36, hw: 0.30, p: 2 },
    { x: -1.55, y0: 1.58, y1: 2.38, hw: 0.52, p: 2.2 },
  ], seg(q, 12, 8, 6), true, true);

  b.push(0, 2.05, 0, 0, -Math.PI / 2, 0);
  b.wing('bianco', {
    rootX: -5.55, rootY: 0, rootZ: 0.05, tipX: -6.18, tipY: 0, tipZ: 1.32,
    rootChord: 1.12, tipChord: 0.56, rootThick: 0.16, tipThick: 0.08,
    segs: seg(q, 10, 8, 6), mirrorZ: false
  });
  b.pop();
  b.push(0, 2.05, 0, 0, Math.PI / 2, 0);
  b.wing('corallo', {
    rootX: -5.55, rootY: 0, rootZ: 0.05, tipX: -5.95, tipY: 0, tipZ: 0.58,
    rootChord: 0.90, tipChord: 0.36, rootThick: 0.12, tipThick: 0.06,
    segs: 6, mirrorZ: false
  });
  b.pop();

  for (const m of [false, true]) {
    const s = m ? -1 : 1;
    b.wing('corallo', {
      rootX: -4.25, rootY: 2.08, rootZ: 0.18, tipX: -4.45, tipY: 2.08, tipZ: 1.32,
      rootChord: 0.62, tipChord: 0.42, rootThick: 0.08, tipThick: 0.05,
      segs: 6, mirrorZ: m
    });
    b.rbox('bianco', 0.52, 0.48, 0.05, 0.04, 2, 0.01, -4.45, 2.08, s * 1.32);
  }

  for (const s of [-1, 1]) {
    const rTube = 0.065;
    b.cyl('scuro', rTube, rTube, 4.10, 8, 1.55, rTube, s * 1.18, 0, 0, Math.PI / 2);
    b.cyl('scuro', rTube, rTube, 0.56, 8, 3.82, rTube + 0.14, s * 1.18, 0, 0, -1.04);
    b.box('cromo', 1.45, 0.04, 0.24, 1.45, 0.36, s * 1.16);
    b.cyl('scuro', 0.055, 0.055, 0.92, 6, 2.65, 0.46, s * 0.94, 0, s * -0.45, 0);
    b.cyl('scuro', 0.055, 0.055, 0.92, 6, 0.45, 0.46, s * 0.94, 0, s * -0.45, 0);
  }
  b.sfera('faro', 0.11, 4.86, 0.98, 0, 1, 0.9, 1.2, 6);
  b.build(g); // 6 mesh statiche in alta/media, 2 in leggera!

  // Rotore principale (1 mesh) + rotore coda (1 mesh)
  const rotore = new THREE.Group();
  rotore.name = 'rotore';
  rotore.position.set(1.15, 3.08, 0);
  const rb = new Builder(q);
  rb.cyl('scuro', 0.12, 0.15, 0.56, 8, 0, -0.18, 0);
  rb.cyl('scuro', 0.28, 0.32, 0.18, 8, 0, 0.08, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    rb.push(0, 0.10, 0, a, 0, 0);
    rb.box('scuro', 0.55, 0.07, 0.14, 0.42, 0, 0);
    rb.rbox('scuro', 4.95, 0.045, 0.32, 0.04, 2, 0.01, 3.10, 0.02, 0, 0, 0.08, 0);
    rb.pop();
  }
  rb.build(rotore);
  g.add(rotore);

  const rotoreCoda = new THREE.Group();
  rotoreCoda.name = 'rotore_coda';
  rotoreCoda.position.set(-5.85, 2.38, 0.24);
  const rcb = new Builder(q);
  rcb.cyl('scuro', 0.10, 0.10, 0.22, 6, 0, 0, -0.05, 0, Math.PI / 2, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    rcb.push(0, 0, 0.04, 0, 0, a);
    rcb.box('scuro', 0.84, 0.12, 0.028, 0.46, 0, 0, 0, 0.15, 0);
    rcb.pop();
  }
  rcb.build(rotoreCoda);
  g.add(rotoreCoda);
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 7. ELICOTTERO_MILITARE — Elicottero tattico (approvato, <= 8 / <= 4 mesh)
// ============================================================================
function creaElicotteroMilitare(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'militare');
  const rs = seg(q, 18, 12, 8);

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
      b.loftX('scuro', [
        { x: -1.45, y0: 2.62, y1: 3.22, hw: 0.34, p: 2.5, zShift: s * 0.62 },
        { x: +0.20, y0: 2.66, y1: 3.38, hw: 0.44, p: 2.8, zShift: s * 0.64 },
        { x: +2.10, y0: 2.66, y1: 3.34, hw: 0.42, p: 2.8, zShift: s * 0.62 },
        { x: +2.85, y0: 2.66, y1: 3.16, hw: 0.30, p: 2.4, zShift: s * 0.58 },
      ], seg(q, 12, 8, 6), true, true);
    } else {
      b.box('scuro', 4.1, 0.65, 0.72, 0.7, 2.98, s * 0.62);
    }
    b.wing('militare', {
      rootX: 0.9, rootY: 1.48, rootZ: 1.24, tipX: 0.6, tipY: 1.40, tipZ: 2.55,
      rootChord: 1.45, tipChord: 0.85, rootThick: 0.22, tipThick: 0.12,
      segs: seg(q, 8, 8, 6), mirrorZ: s < 0
    });
    b.sfera('scuro', 0.24, 0.85, 1.14, s * 2.12, 4.8, 1.0, 1.0, seg(q, 12, 8, 6));
    b.rbox('vetro', 0.82, 0.56, 0.06, 0.06, 2, 0.01, 0.95, 2.06, s * 1.37);
  }

  b.loftX('vetro', [
    { x: +3.20, y0: 1.72, y1: 2.71, hw: 1.28, pTop: 3.4, pBot: 4.0, topScale: 0.82 },
    { x: +4.35, y0: 1.66, y1: 2.46, hw: 1.16, pTop: 3.0, pBot: 3.5, topScale: 0.80 },
    { x: +5.15, y0: 1.66, y1: 2.00, hw: 0.96, pTop: 2.6, pBot: 3.0, topScale: 0.84 },
  ], seg(q, 14, 10, 6), false, true);
  b.box('scuro', 1.35, 0.10, 0.12, 4.44, 2.28, 0, 0, 0, -0.52);

  b.sfera('scuro', 0.24, 5.72, 0.92, 0, 1.0, 0.95, 1.0, 8);
  b.sfera('faro', 0.09, 6.25, 1.24, 0, 1, 0.9, 1.1, 6);

  b.loftX('militare', [
    { x: -7.10, y0: 2.28, y1: 2.86, hw: 0.24, p: 3.0 },
    { x: -4.40, y0: 1.98, y1: 2.78, hw: 0.42, p: 3.2 },
    { x: -2.10, y0: 1.66, y1: 2.74, hw: 0.68, p: 3.4 },
  ], seg(q, 12, 8, 6), true, true);

  b.push(0, 2.45, 0, 0, -Math.PI / 2, 0);
  b.wing('militare', {
    rootX: -6.25, rootY: 0, rootZ: 0.10, tipX: -7.45, tipY: 0, tipZ: 1.85,
    rootChord: 1.65, tipChord: 0.82, rootThick: 0.24, tipThick: 0.12,
    segs: seg(q, 10, 8, 6), mirrorZ: false
  });
  b.pop();
  for (const m of [false, true]) {
    b.wing('militare', {
      rootX: -6.55, rootY: 2.48, rootZ: 0.20, tipX: -6.95, tipY: 2.52, tipZ: 1.85,
      rootChord: 0.86, tipChord: 0.52, rootThick: 0.10, tipThick: 0.06,
      segs: 6, mirrorZ: m
    });
  }
  b.rbox('scuro', 1.25, 0.95, 1.58, 0.08, 2, 0.02, -1.78, 1.34, 0, 0, 0, 0.42);

  // Gambe carrello unite alle parti fisse (in leggera include le ruote per <= 4 mesh totali)
  b.cyl('scuro', 0.075, 0.07, 0.92, 6, 4.65, 0.68, 0, 0, 0, -0.18);
  for (const s of [-1, 1]) b.cyl('scuro', 0.09, 0.085, 1.05, 6, 0.25, 0.72, s * 1.48, 0, s * -0.45, 0);
  if (d === 0) {
    b.cyl('scuro', 0.26, 0.26, 0.36, 6, 4.78, 0.26, 0, 0, Math.PI / 2, 0);
    for (const s of [-1, 1]) b.cyl('scuro', 0.36, 0.36, 0.26, 6, 0.25, 0.36, s * 1.72, 0, Math.PI / 2, 0);
  }
  b.build(g); // 4 mesh statiche in alta/media, 2 in leggera!

  const rotore = new THREE.Group();
  rotore.name = 'rotore';
  rotore.position.set(1.10, 3.68, 0);
  const rb = new Builder(q);
  rb.cyl('scuro', 0.16, 0.20, 0.65, 8, 0, -0.22, 0);
  rb.cyl('scuro', 0.42, 0.46, 0.24, 8, 0, 0.10, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    rb.push(0, 0.12, 0, a, 0, 0);
    rb.box('scuro', 0.72, 0.09, 0.18, 0.56, 0, 0);
    rb.rbox('scuro', 6.10, 0.055, 0.42, 0.04, 2, 0.01, 3.80, 0.02, 0, 0, 0.09, 0);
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
    rcb.box('scuro', 1.15, 0.16, 0.035, 0.60, 0, 0, 0, 0.16, 0);
    rcb.pop();
  }
  rcb.build(rotoreCoda);
  g.add(rotoreCoda);

  if (d >= 1) {
    g.add(creaAsseStradale('ruota_1', 0.26, 0.18, 4.78, 0, q, { dual: true, rimRatio: 0.45 }));
    g.add(creaAsseStradale('ruota_2', 0.36, 0.26, 0.25, 1.72, q, { noAxle: true, rimRatio: 0.45 }));
  }
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 8. CAMION — CORRETTO: parabrezza curvo a filo, visiera/gradini/fanali ancorati!
// ============================================================================
function creaCamion(q = 'media', tinta = 'blu', cassone = false) {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, tinta);
  const rs = seg(q, 16, 12, 8);
  const rRuota = 0.46;

  // Cabina europea arrotondata (+1.68 .. +3.76) con muso e fronte parabrezza coerenti
  b.loftX(tinta, [
    { x: +1.68, y0: 0.64, y1: 2.58, hw: 1.18, pTop: 5.5, pBot: 6.0, topScale: 0.94 },
    { x: +3.20, y0: 0.64, y1: 2.58, hw: 1.18, pTop: 5.5, pBot: 6.0, topScale: 0.94 },
    { x: +3.48, y0: 0.64, y1: 2.48, hw: 1.16, pTop: 4.5, pBot: 5.5, topScale: 0.93 },
    { x: +3.72, y0: 0.64, y1: 1.66, hw: 1.14, pTop: 4.5, pBot: 5.0, topScale: 0.96 },
    { x: +3.80, y0: 0.70, y1: 1.54, hw: 1.08, pTop: 3.5, pBot: 4.5, topScale: 0.98 },
  ], rs, true, true);

  if (!cassone) {
  // Deflettore tetto ancorato nella parte superiore cabina
  b.loftX(tinta, [
    { x: +1.70, y0: 2.48, y1: 3.16, hw: 1.08, pTop: 4.0, pBot: 5.0, topScale: 0.88 },
    { x: +2.65, y0: 2.48, y1: 2.90, hw: 1.06, pTop: 3.5, pBot: 4.5, topScale: 0.90 },
    { x: +3.28, y0: 2.48, y1: 2.58, hw: 1.02, pTop: 3.0, pBot: 4.0, topScale: 0.92 },
  ], seg(q, 12, 8, 6), true, true);
  }

  // Parabrezza curvo LOFTATO che segue ESATTAMENTE la curva del fronte cabina (staccato 3 cm, ZERO buchi!)
  b.loftX('parabrezza', [
    { x: +3.46, y0: 1.68, y1: 2.38, hw: 1.08, pTop: 4.5, pBot: 5.0, topScale: 0.93 },
    { x: +3.67, y0: 1.68, y1: 2.36, hw: 1.06, pTop: 4.2, pBot: 4.8, topScale: 0.93 },
    { x: +3.75, y0: 1.68, y1: 1.72, hw: 1.04, pTop: 4.0, pBot: 4.5, topScale: 0.95 },
  ], rs, false, true);

  // Tergicristalli
  if (d >= 1) for (const s of [-0.62, 0.22]) b.box('tappo', 0.03, 0.035, 0.74, 3.745, 1.86, s + 0.2, 0, 0.32, 0);

  // Visiera parasole ancorata dentro il bordo frontale tetto (x = 3.36..3.66, y = 2.42)
  b.rbox('scuro', 0.34, 0.14, 2.06, 0.04, 2, 0.015, 3.50, 2.44, 0, 0, 0, -0.22);

  // Paraurti anteriore ancorato alla cabina + calandra a lamelle
  b.rbox('scuro', 0.42, 0.38, 2.32, 0.08, 2, 0.03, 3.64, 0.62, 0);
  b.rbox('scuro', 0.16, 0.64, 1.78, 0.06, 2, 0.02, 3.74, 1.24, 0);
  for (let i = 0; i < (d === 0 ? 2 : 3); i++) {
    b.box('scuro', 0.06, 0.055, 1.54, 3.81, 1.06 + i * 0.18, 0);
  }
  for (const s of [-1, 1]) {
    b.rbox('faro', 0.12, 0.18, 0.36, 0.04, 2, 0.01, 3.82, 0.72, s * 0.88);
    // Gradino salita incassato dentro il vano inferiore ancorato alla cabina (y = 0.46..0.72)
    b.box('scuro', 0.56, 0.28, 0.14, 3.16, 0.58, s * 1.12);
    if (d >= 1) b.box('scuro', 0.46, 0.04, 0.18, 3.16, 0.52, s * 1.15);
    // Finestrini laterali cabina staccati di 3 cm (niente righe d'ombra!)
    b.rbox('vetro', 0.96, 0.68, 0.06, 0.08, 2, 0.015, 2.74, 2.06, s * 1.19);
    b.passaruota('scuro', rRuota, 2.52, s * 1.16, seg(q, 12, 8, 6));
    b.passaruota('scuro', rRuota, -1.95, s * 1.16, seg(q, 12, 8, 6));
  }
  aggiungiSpecchietti(b, q, 3.32, 2.04, 1.16, 0.22, 0.14, 0.36);

  // Telaio + serbatoio + cassone loftato (UV 0..1 pulite senza ripetizioni!) + fanali posteriori ROSSI
  b.box('scuro', 6.4, 0.24, 0.95, -0.5, 0.82, 0);
  b.rbox('scuro', 1.15, 0.46, 0.48, 0.08, 2, 0.02, 0.25, 0.66, 0.92);
  for (const s of [-1, 1]) {
    b.box('scuro', 2.6, 0.10, 0.06, 0.15, 0.50, s * 1.14);
    b.box('scuro', 0.08, 0.32, 0.08, -0.6, 0.66, s * 0.88);
    b.box('scuro', 0.08, 0.32, 0.08, 0.8, 0.66, s * 0.88);
  }
  if (cassone) {
    // Cassone ribaltabile: fondo, sponde inclinate con costole, testata con paracabina, carico di terra
    const truppa = cassone === 'truppa', T = truppa ? 'oliva' : 'arancio', x0 = -3.72, x1 = 1.36, xm = (x0 + x1) / 2, L = x1 - x0;
    b.box('scuro', L - 0.2, 0.12, 1.5, xm, 1.02, 0);
    b.box(T, L, 0.10, 2.36, xm, 1.13, 0);
    for (const s of [-1, 1]) {
      b.box(T, L, 1.02, 0.08, xm, 1.66, s * 1.17);
      b.box(T, L + 0.04, 0.12, 0.16, xm, 2.18, s * 1.17);
      if (d >= 1) for (let i = 0; i < 6; i++) b.box(T, 0.10, 0.98, 0.10, x0 + 0.14 + i * (L - 0.28) / 5, 1.64, s * 1.24);
    }
    b.box(T, 0.10, 1.35, 2.36, x1 - 0.05, 1.82, 0);
    b.box(T, 0.62, 0.07, 2.30, x1 + 0.26, 2.70, 0);
    b.box(T, 0.10, 0.30, 2.30, x1 - 0.05, 2.58, 0);
    b.box(T, 0.09, 1.0, 2.34, x0 + 0.05, 1.64, 0, 0, 0, 0.05);
    if (truppa) for (const s of [-1, 1]) b.box('scuro', L - 0.3, 0.06, 0.34, xm, 1.58, s * 0.95);
    else {
    const c = new THREE.SphereGeometry(1, seg(q, 14, 10, 6), seg(q, 8, 6, 4), 0, Math.PI * 2, 0, Math.PI / 2);
    c.scale(2.35, 0.62, 1.10); b.push(xm, 1.86, 0); b.add(c, 'terra'); b.pop();
    b.box('terra', L - 0.2, 0.72, 2.24, xm, 1.52, 0);
    }
  } else b.loftX('cassone_tex', [
    { x: -3.79, y0: 1.00, y1: 3.24, hw: 1.22, pTop: 8, pBot: 8 },
    { x: -3.65, y0: 0.99, y1: 3.25, hw: 1.23, pTop: 8, pBot: 8 },
    { x: +1.35, y0: 0.99, y1: 3.25, hw: 1.23, pTop: 8, pBot: 8 },
    { x: +1.47, y0: 1.00, y1: 3.24, hw: 1.22, pTop: 8, pBot: 8 },
  ], seg(q, 16, 12, 8), true, true);
  // Traversa posteriore solida larga 2.34 m ancorata a telaio e cassone + fanali ROSSI appoggiati sopra
  b.box('scuro', 0.24, 0.48, 2.34, -3.68, 0.78, 0);
  for (const s of [-1, 1]) b.box('faro_rosso', 0.06, 0.18, 0.44, -3.81, 0.78, s * 0.86);
  b.build(g); // 6 mesh statiche in alta/media (blu, cassone_tex, scuro, vetro, faro, faro_rosso), 2 in leggera!

  g.add(creaAsseStradale('ruota_1', rRuota, 0.30, 2.52, 1.04, q));
  g.add(creaAsseStradale('ruota_2', rRuota, 0.26, -1.95, 0.96, q, { dual: true }));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 9. TIR_MOTRICE — CORRETTO: visiera, luci tetto, gradini e fanali posteriori ANCORATI!
// ============================================================================
function creaTirMotrice(q = 'media', tinta = 'rosso') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, tinta);
  const rs = seg(q, 18, 12, 8);
  const rRuota = 0.53;

  // Cabina high-roof con spigoli morbidi (+0.55 .. +3.12)
  b.loftX(tinta, [
    { x: +0.55, y0: 0.72, y1: 3.44, hw: 1.25, pTop: 5.5, pBot: 6.0, topScale: 0.94 },
    { x: +2.45, y0: 0.72, y1: 3.44, hw: 1.25, pTop: 5.5, pBot: 6.0, topScale: 0.94 },
    { x: +2.84, y0: 0.72, y1: 3.30, hw: 1.22, pTop: 4.5, pBot: 5.5, topScale: 0.93 },
    { x: +3.04, y0: 0.72, y1: 2.15, hw: 1.18, pTop: 4.0, pBot: 5.0, topScale: 0.96 },
    { x: +3.12, y0: 0.80, y1: 1.98, hw: 1.12, pTop: 3.5, pBot: 4.5, topScale: 0.98 },
  ], rs, true, true);

  // Spoiler aerodinamico saldato sul tetto cabina
  b.loftX(tinta, [
    { x: +0.54, y0: 3.36, y1: 3.86, hw: 1.16, pTop: 4.0, pBot: 5.0, topScale: 0.88 },
    { x: +1.65, y0: 3.36, y1: 3.74, hw: 1.14, pTop: 3.6, pBot: 4.5, topScale: 0.90 },
    { x: +2.50, y0: 3.36, y1: 3.45, hw: 1.08, pTop: 3.0, pBot: 4.0, topScale: 0.92 },
  ], seg(q, 12, 8, 6), true, true);

  // Parabrezza curvo LOFTATO a filo fronte cabina (staccato 3 cm, zero buchi e zero z-fighting!)
  b.loftX('parabrezza', [
    { x: +2.82, y0: 2.16, y1: 3.08, hw: 1.14, pTop: 4.5, pBot: 5.0, topScale: 0.93 },
    { x: +3.00, y0: 2.16, y1: 3.05, hw: 1.12, pTop: 4.2, pBot: 4.8, topScale: 0.93 },
    { x: +3.08, y0: 2.16, y1: 2.22, hw: 1.10, pTop: 4.0, pBot: 4.5, topScale: 0.95 },
  ], rs, false, true);

  if (d >= 1) for (const s of [-0.62, 0.22]) b.box('tappo', 0.03, 0.035, 0.78, 3.075, 2.36, s + 0.2, 0, 0.32, 0);

  // Visiera parasole ANCORATA direttamente nel fronte tetto cabina (x = 2.66..3.04, y = 3.14)!
  b.rbox('scuro', 0.44, 0.18, 2.14, 0.04, 2, 0.015, 2.86, 3.14, 0, 0, 0, -0.20);
  // Luci di ingombro sul tetto INCASTRATE nel fronte cabina/spoiler (NON sospese!)
  if (d >= 1) {
    for (const sz of [-0.72, 0, 0.72]) b.box('faro', 0.12, 0.08, 0.16, 2.74, 3.32, sz);
  }

  // Paraurti anteriore saldato alla cabina + griglia cromata
  b.rbox('scuro', 0.42, 0.44, 2.46, 0.08, 2, 0.03, 2.96, 0.68, 0);
  b.rbox('scuro', 0.16, 1.05, 1.98, 0.08, 2, 0.02, 3.06, 1.56, 0);
  for (let i = 0; i < (d === 0 ? 2 : 4); i++) {
    b.box('cromo', 0.06, 0.065, 1.78 - i * 0.06, 3.15, 1.18 + i * 0.22, 0);
  }

  for (const s of [-1, 1]) {
    b.rbox('faro', 0.12, 0.20, 0.42, 0.05, 2, 0.015, 3.15, 0.78, s * 0.92);
    // Gradini salita ANCORATI in un vano scala scuro che scende dalla cabina (y = 0.50..0.95)!
    b.box('scuro', 0.68, 0.44, 0.20, 2.38, 0.72, s * 1.16);
    if (d >= 1) {
      b.box('cromo', 0.56, 0.045, 0.18, 2.38, 0.56, s * 1.20);
      b.box('cromo', 0.56, 0.045, 0.18, 2.38, 0.80, s * 1.20);
    }
    // Finestrini laterali cabina staccati di 3.5 cm (niente righe d'ombra a zigzag!)
    b.rbox('vetro', 1.12, 0.82, 0.06, 0.08, 2, 0.015, 1.96, 2.62, s * 1.27);
    b.passaruota('scuro', rRuota, 1.78, s * 1.22, seg(q, 12, 8, 6));
  }
  aggiungiSpecchietti(b, q, 2.66, 2.54, 1.24, 0.24, 0.15, 0.46);

  // Telaio posteriore robusto + serbatoi cromati + ralla + traversa posteriore porta-fanali!
  b.box('scuro', 5.4, 0.30, 0.96, -0.25, 0.95, 0);
  b.box('cromo', 2.4, 0.06, 1.45, -0.95, 1.12, 0);
  b.cyl('scuro', 0.58, 0.62, 0.14, 10, -1.78, 1.24, 0);
  b.box('scuro', 0.55, 0.18, 0.22, -2.12, 1.22, 0);
  // Traversa porta-fanali posteriore piena (larga 2.30 m, attaccata al telaio a x = -2.92!)
  b.box('scuro', 0.22, 0.34, 2.30, -2.92, 0.86, 0);
  for (const s of [-1, 1]) {
    b.rbox('cromo', 1.42, 0.62, 0.58, 0.12, 2, 0.03, -0.25, 0.82, s * 0.88);
    b.rbox('scuro', 1.38, 0.58, 0.68, 0.18, 2, 0.02, -1.85, 0.95, s * 0.92);
    // Fanali posteriori APPOGGIATI sulla traversa posteriore (ZERO sospensione nel vuoto!)
    b.box('faro_rosso', 0.06, 0.18, 0.44, -3.04, 0.86, s * 0.86);
  }
  b.cyl('cromo', 0.08, 0.08, 2.55, 8, 0.46, 2.28, -0.98);
  b.build(g); // 6 mesh statiche in alta/media, 2 in leggera!

  g.add(creaAsseStradale('ruota_1', rRuota, 0.34, 1.78, 1.08, q));
  g.add(creaAsseStradale('ruota_2', rRuota, 0.29, -1.85, 0.94, q, { dual: true }));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 10. TIR_RIMORCHIO — Semirimorchio 13.6 m a 3 assi (tutto ancorato, <= 8 / <= 4 mesh)
// ============================================================================
function creaTirRimorchio(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'rimorchio_tex');
  const rRuota = 0.50;

  // Cassa furgonata loftata (UV 0..1 pulite su tutta la fiancata, tetto bianco pulito!)
  b.loftX('rimorchio_tex', [
    { x: -6.79, y0: 1.26, y1: 3.98, hw: 1.25, pTop: 8, pBot: 8 },
    { x: -6.55, y0: 1.25, y1: 3.99, hw: 1.26, pTop: 8, pBot: 8 },
    { x: +6.35, y0: 1.25, y1: 3.99, hw: 1.26, pTop: 8, pBot: 8 },
    { x: +6.63, y0: 1.26, y1: 3.98, hw: 1.25, pTop: 8, pBot: 8 },
  ], seg(q, 16, 12, 8), true, true);
  // Tetto bianco pulito + portelloni posteriori bianchi (coprono i tappi UV del loft!)
  b.box('bianco', 13.38, 0.06, 2.46, -0.08, 3.99, 0);
  b.box('bianco', 0.05, 2.66, 2.46, -6.80, 2.62, 0);
  b.box('argento', 13.46, 0.10, 2.54, -0.08, 3.95, 0);
  b.box('argento', 13.46, 0.14, 2.54, -0.08, 1.28, 0);

  // Unità refrigerante anteriore ancorata sul frontone +X
  b.rbox('bianco', 0.48, 1.42, 1.72, 0.14, 3, 0.04, 6.64, 3.05, 0);
  b.rbox('scuro', 0.10, 0.72, 1.26, 0.06, 2, 0.015, 6.86, 3.08, 0);

  // Telaio + cassettone pallet + piedini appoggio ancorati al telaio fino a y = 0.00!
  b.box('scuro', 13.2, 0.24, 1.12, -0.10, 1.14, 0);
  b.rbox('scuro', 2.45, 0.56, 2.22, 0.06, 2, 0.02, 0.85, 0.78, 0);
  // Traversa posteriore porta-fanali e barra paraincastro collegate da montanti verticali
  b.box('scuro', 0.20, 0.34, 2.44, -6.70, 0.94, 0);
  b.box('argento', 0.16, 0.18, 2.38, -6.70, 0.52, 0);

  for (const s of [-1, 1]) {
    b.box('scuro', 0.16, 1.06, 0.16, 3.35, 0.57, s * 0.78);
    b.box('scuro', 0.34, 0.08, 0.30, 3.35, 0.04, s * 0.78);
    b.box('scuro', 0.10, 0.44, 0.10, -6.68, 0.74, s * 0.78); // montante barra paraincastro
    b.box('argento', 4.6, 0.09, 0.06, -0.25, 0.48, s * 1.18);
    if (d >= 1) {
      b.box('argento', 4.6, 0.09, 0.06, -0.25, 0.68, s * 1.18);
      b.box('scuro', 0.08, 0.64, 0.08, -1.6, 0.78, s * 1.05);
      b.box('scuro', 0.08, 0.64, 0.08, 1.1, 0.78, s * 1.05);
    }
    b.rbox('scuro', 3.95, 0.56, 0.44, 0.16, 2, 0.02, -4.15, 0.92, s * 1.05);
    b.box('faro_rosso', 0.06, 0.20, 0.52, -6.81, 0.94, s * 0.92);
    // Aste chiusura portelloni posteriori integrate
    if (d >= 1) {
      b.cyl('argento', 0.022, 0.022, 2.48, 6, -6.82, 2.62, s * 0.32);
      b.cyl('argento', 0.022, 0.022, 2.48, 6, -6.82, 2.62, s * 0.78);
    }
  }
  b.build(g); // 5 mesh statiche in alta/media, 2 in leggera!

  const assiX = d === 0 ? [-3.1, -5.2] : [-2.85, -4.15, -5.45];
  assiX.forEach((ax, i) => g.add(creaAsseStradale(`ruota_${i + 1}`, rRuota, 0.38, ax, 1.04, q)));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 11. AUTOBUS — Autobus urbano moderno (approvato, unito <= 8 / <= 4 mesh)
// ============================================================================
function creaAutobus(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'bus_tex');
  const rs = seg(q, 20, 14, 8);
  const rRuota = 0.49;

  // Unica scocca loftata con livrea bianco/oro/blu in canvas (1 sola mesh carrozzeria!)
  b.loftX('bus_tex', [
    { x: -6.00, y0: 0.40, y1: 3.04, hw: 1.22, pTop: 4.2, pBot: 5.0, topScale: 0.94 },
    { x: -5.62, y0: 0.34, y1: 3.08, hw: 1.26, pTop: 4.6, pBot: 5.5, topScale: 0.94 },
    { x: +5.58, y0: 0.34, y1: 3.08, hw: 1.26, pTop: 4.6, pBot: 5.5, topScale: 0.94 },
    { x: +6.00, y0: 0.40, y1: 2.94, hw: 1.18, pTop: 3.8, pBot: 4.5, topScale: 0.92 },
  ], rs, true, true);

  b.rbox('scuro', 3.8, 0.24, 1.75, 0.12, 3, 0.06, -0.4, 3.16, 0);
  b.rbox('vetro', 0.10, 1.52, 2.22, 0.10, 2, 0.02, 5.95, 2.08, 0, 0, 0, -0.06);
  b.rbox('vetro', 0.10, 1.16, 2.16, 0.10, 2, 0.02, -5.96, 2.24, 0);
  b.box('display', 0.06, 0.30, 1.58, 5.98, 2.74, 0, 0, 0, -0.06);
  if (d >= 1) b.box('display', 1.15, 0.24, 0.05, 2.2, 2.74, 1.27);

  for (const s of [-1, 1]) {
    b.box('scuro', 11.15, 1.48, 0.06, -0.05, 2.08, s * 1.26);
    if (d === 0) {
      b.box('vetro', 10.6, 1.34, 0.06, -0.05, 2.08, s * 1.29);
    } else {
      const nFin = d === 2 ? 6 : 5;
      for (let i = 0; i < nFin; i++) {
        const fx = -4.5 + i * (9.0 / (nFin - 1));
        b.rbox('vetro', 1.62, 1.36, 0.06, 0.08, 2, 0.015, fx, 2.08, s * 1.29);
      }
      if (s === 1) {
        // Porte doppie lato marciapiede integrate e staccate 3 cm
        for (const [px, w] of [[4.68, 1.15], [-0.15, 1.32]]) {
          b.rbox('scuro', w, 2.20, 0.05, 0.06, 2, 0.01, px, 1.62, 1.27);
          b.rbox('vetro', w - 0.16, 1.86, 0.06, 0.06, 2, 0.01, px, 1.70, 1.30);
        }
      }
    }
    b.passaruota('scuro', rRuota, 3.25, s * 1.24, seg(q, 12, 8, 6));
    b.passaruota('scuro', rRuota, -2.95, s * 1.24, seg(q, 12, 8, 6));
  }

  for (const s of [-1, 1]) {
    b.rbox('faro', 0.08, 0.18, 0.36, 0.05, 2, 0.01, 6.00, 0.84, s * 0.88);
    b.rbox('faro_rosso', 0.08, 0.48, 0.18, 0.04, 2, 0.01, -6.01, 1.12, s * 1.05);
  }
  b.rbox('scuro', 0.14, 0.24, 1.65, 0.05, 2, 0.01, 5.98, 0.62, 0);
  aggiungiSpecchietti(b, q, 5.96, 2.26, 1.22, 0.32, 0.14, 0.40);
  b.build(g); // 6 mesh statiche in alta/media, 2 in leggera!

  g.add(creaAsseStradale('ruota_1', rRuota, 0.32, 3.25, 1.12, q));
  g.add(creaAsseStradale('ruota_2', rRuota, 0.28, -2.95, 0.98, q, { dual: true }));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 12. FURGONE — CORRETTO: parabrezza curvo a filo muso (ZERO buchi laterali, ZERO z-fighting!)
// ============================================================================
function creaFurgone(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'furgone_tex');
  const rs = seg(q, 18, 12, 8);
  const rRuota = 0.37;

  // Scocca scolpita con profilo cofano -> parabrezza -> tetto fluido e continuo
  b.loftX('furgone_tex', [
    { x: -2.78, y0: 0.40, y1: 2.38, hw: 1.02, pTop: 4.5, pBot: 5.5, topScale: 0.90 },
    { x: -2.45, y0: 0.36, y1: 2.45, hw: 1.06, pTop: 4.8, pBot: 5.5, topScale: 0.90 },
    { x: +1.15, y0: 0.36, y1: 2.45, hw: 1.06, pTop: 4.8, pBot: 5.5, topScale: 0.90 },
    { x: +1.50, y0: 0.36, y1: 2.28, hw: 1.05, pTop: 4.2, pBot: 5.0, topScale: 0.89 },
    { x: +2.08, y0: 0.38, y1: 1.50, hw: 1.04, pTop: 3.8, pBot: 4.5, topScale: 0.93 },
    { x: +2.64, y0: 0.40, y1: 1.28, hw: 0.98, pTop: 3.2, pBot: 4.0, topScale: 0.96 },
    { x: +2.82, y0: 0.48, y1: 1.08, hw: 0.86, pTop: 2.8, pBot: 3.5, topScale: 0.98 },
  ], rs, true, true);

  // Parabrezza curvo LOFTATO posizionato 6-8 cm DAVANTI alla pendenza del muso (zero compenetrazione/seghettature!)
  // Incorniciato pulito dentro i montanti bianchi laterali (hw 0.88..0.90 < larghezza montanti ~0.95)
  b.loftX('vetro', [
    { x: +1.56, y0: 1.54, y1: 2.27, hw: 0.88, pTop: 4.5, pBot: 4.5, topScale: 0.90 },
    { x: +1.84, y0: 1.54, y1: 1.91, hw: 0.90, pTop: 4.2, pBot: 4.5, topScale: 0.92 },
    { x: +2.10, y0: 1.52, y1: 1.58, hw: 0.90, pTop: 3.8, pBot: 4.5, topScale: 0.94 },
  ], seg(q, 16, 12, 6), false, true);

  // Paraurti anteriore e posteriore + calandra cromata
  b.rbox('scuro', 0.36, 0.34, 2.04, 0.10, 2, 0.03, 2.68, 0.54, 0);
  b.rbox('scuro', 0.28, 0.30, 2.04, 0.08, 2, 0.03, -2.68, 0.50, 0);
  b.rbox('scuro', 0.14, 0.38, 1.38, 0.06, 2, 0.02, 2.76, 0.96, 0);
  b.box('cromo', 0.05, 0.05, 1.22, 2.82, 1.04, 0);
  if (d >= 1) b.box('cromo', 0.05, 0.05, 1.14, 2.82, 0.90, 0);

  for (const s of [-1, 1]) {
    b.passaruota('scuro', rRuota, 1.68, s * 1.04, seg(q, 12, 8, 6));
    b.passaruota('scuro', rRuota, -1.58, s * 1.04, seg(q, 12, 8, 6));
    b.rbox('faro', 0.14, 0.20, 0.36, 0.06, 2, 0.015, 2.70, 1.00, s * 0.78, s * -0.22, 0, -0.15);
    b.rbox('faro_rosso', 0.08, 0.62, 0.16, 0.04, 2, 0.01, -2.78, 1.16, s * 0.94);
    // Finestrini laterali cabina staccati di 3.5 cm (ZERO shadow-acne!)
    b.rbox('vetro', 0.88, 0.66, 0.06, 0.08, 2, 0.015, 1.12, 1.78, s * 1.05);
  }
  // Vetro posteriore doppia anta staccato di 3 cm
  b.rbox('vetro', 0.06, 0.62, 1.56, 0.08, 2, 0.01, -2.80, 1.88, 0);
  b.box('scuro', 0.07, 1.76, 0.04, -2.80, 1.48, 0);

  aggiungiSpecchietti(b, q, 1.62, 1.56, 1.03, 0.20, 0.12, 0.26);
  if (d === 2) {
    for (const bx of [-2.1, -0.6, 0.7]) b.box('scuro', 0.08, 0.06, 1.54, bx, 2.48, 0);
  }
  b.build(g); // 6 mesh statiche in alta/media, 2 in leggera!

  g.add(creaAsseStradale('ruota_1', rRuota, 0.24, 1.68, 0.95, q));
  g.add(creaAsseStradale('ruota_2', rRuota, 0.24, -1.58, 0.95, q));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 13. TRAM — Tram urbano moderno panoramico bidirezionale (18.0 m, <= 8 / <= 4 mesh)
// ============================================================================
function creaTram(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'bus_tex');
  const rs = seg(q, 20, 14, 8);
  const scart = 1.44;
  const rRuota = 0.36;

  // Scocca tram aerodinamica stile boniland.jpg / oliland.jpg (punte arrotondate e slanciate)
  b.loftX('bus_tex', [
    { x: -9.00, y0: 0.42, y1: 1.55, hw: 1.06, pTop: 3.0, pBot: 4.0, topScale: 0.92 },
    { x: -8.35, y0: 0.34, y1: 3.12, hw: 1.24, pTop: 3.8, pBot: 5.0, topScale: 0.90 },
    { x: -7.50, y0: 0.32, y1: 3.22, hw: 1.28, pTop: 4.5, pBot: 5.5, topScale: 0.92 },
    { x: +7.50, y0: 0.32, y1: 3.22, hw: 1.28, pTop: 4.5, pBot: 5.5, topScale: 0.92 },
    { x: +8.35, y0: 0.34, y1: 3.12, hw: 1.24, pTop: 3.8, pBot: 5.0, topScale: 0.90 },
    { x: +9.00, y0: 0.42, y1: 1.55, hw: 1.06, pTop: 3.0, pBot: 4.0, topScale: 0.92 },
  ], rs, true, true);

  // Carena tetto apparecchiature + pantografo monobraccio centrale
  b.rbox('scuro', 13.8, 0.26, 1.88, 0.10, 2, 0.04, 0, 3.28, 0);
  if (d >= 1) {
    b.push(0, 3.38, 0);
    b.box('scuro', 1.1, 0.08, 1.0, 0, 0.04, 0);
    b.cyl('scuro', 0.03, 0.03, 1.15, 6, -0.22, 0.24, 0.35, 0, 0, -1.15);
    b.cyl('scuro', 0.03, 0.03, 1.15, 6, -0.22, 0.24, -0.35, 0, 0, -1.15);
    b.cyl('scuro', 0.025, 0.025, 1.05, 6, 0.16, 0.46, 0.30, 0, 0, 1.18);
    b.cyl('scuro', 0.025, 0.025, 1.05, 6, 0.16, 0.46, -0.30, 0, 0, 1.18);
    b.box('scuro', 0.14, 0.05, 1.48, -0.15, 0.62, 0);
    b.pop();
  }

  // Parabrezza curvi inclinati fronte e retro: 9-12 cm DAVANTI alla pendenza del muso (zero compenetrazione!)
  for (const sx of [-1, 1]) {
    b.loftX('vetro', [
      { x: sx * 8.42, y0: 1.56, y1: 3.04, hw: 1.06, pTop: 3.8, pBot: 4.2, topScale: 0.90 },
      { x: sx * 8.72, y0: 1.56, y1: 2.34, hw: 1.04, pTop: 3.5, pBot: 4.0, topScale: 0.91 },
      { x: sx * 9.02, y0: 1.54, y1: 1.65, hw: 0.98, pTop: 3.2, pBot: 3.6, topScale: 0.92 },
    ].sort((a, c) => a.x - c.x), seg(q, 14, 10, 6), false, true);
    // Display LED destinazione incassato nella fronte superiore del tetto (senza sporgere agli angoli!)
    b.box('scuro', 0.22, 0.28, 1.30, sx * 8.36, 2.94, 0, 0, 0, sx * -0.30);
    b.box('display', 0.06, 0.22, 1.22, sx * 8.47, 2.94, 0, 0, 0, sx * -0.30);
    // Paraurti curvo e fari
    b.rbox('scuro', 0.24, 0.34, 2.10, 0.08, 2, 0.02, sx * 8.92, 0.60, 0);
    for (const sz of [-0.72, 0.72]) b.rbox('display', 0.08, 0.16, 0.32, 0.04, 2, 0.01, sx * 9.02, 0.92, sz);
  }

  // Fascia continua finestrini panoramici + porte doppie trasparenti (staccati 3 cm!)
  for (const s of [-1, 1]) {
    b.box('scuro', 15.8, 1.58, 0.06, 0, 2.16, s * 1.28);
    if (d === 0) {
      b.box('vetro', 15.0, 1.44, 0.06, 0, 2.16, s * 1.31);
    } else {
      const nFin = d === 2 ? 8 : 6;
      for (let i = 0; i < nFin; i++) {
        const fx = -6.4 + i * (12.8 / (nFin - 1));
        b.rbox('vetro', 1.52, 1.44, 0.06, 0.08, 2, 0.015, fx, 2.16, s * 1.31);
      }
      for (const px of [-4.4, 0, 4.4]) {
        b.rbox('vetro', 1.22, 2.02, 0.06, 0.06, 2, 0.01, px, 1.66, s * 1.31);
      }
    }
  }
  // Articolazioni a soffietto integrate a filo nella scocca (senza sporgere in basso!)
  b.box('scuro', 0.30, 2.66, 2.38, -2.2, 1.82, 0);
  b.box('scuro', 0.30, 2.66, 2.38, +2.2, 1.82, 0);

  for (const bx of [-5.2, 5.2]) b.box('scuro', 2.8, 0.24, 1.75, bx, 0.48, 0);
  b.build(g); // 4 mesh statiche in alta/media, 2 in leggera!

  const assaliX = d === 0 ? [5.2, -5.2] : [6.1, 4.3, -4.3, -6.1];
  assaliX.forEach((ax, i) => g.add(creaAssaleTreno(`ruota_${i + 1}`, rRuota, scart, ax, q)));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 14. MOTO — Motocicletta sport-touring italiana di fantasia (2.15 m, <= 7 / <= 4 mesh)
// ============================================================================
function creaMoto(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'rosso');
  const rs = seg(q, 16, 10, 6);
  const rRuota = 0.31;

  // Serbatoio scolpito a goccia + codino sportivo rosso
  b.loftX('rosso', [
    { x: -0.96, y0: 0.78, y1: 0.94, hw: 0.10, p: 2.4 },
    { x: -0.52, y0: 0.70, y1: 0.92, hw: 0.18, p: 2.8 },
    { x: -0.08, y0: 0.68, y1: 0.84, hw: 0.16, p: 2.6 },
    { x: +0.26, y0: 0.70, y1: 1.04, hw: 0.23, p: 2.5, topScale: 0.84 },
    { x: +0.52, y0: 0.74, y1: 1.00, hw: 0.20, p: 2.4, topScale: 0.86 },
    { x: +0.68, y0: 0.76, y1: 0.94, hw: 0.13, p: 2.2 },
  ], rs, true, true);

  // Cupolino anteriore sportivo + parafango anteriore rosso
  b.loftX('rosso', [
    { x: +0.58, y0: 0.76, y1: 1.12, hw: 0.18, p: 2.4, topScale: 0.78 },
    { x: +0.86, y0: 0.74, y1: 1.02, hw: 0.14, p: 2.2, topScale: 0.80 },
    { x: +0.96, y0: 0.78, y1: 0.94, hw: 0.08, p: 2.0 },
  ], seg(q, 12, 8, 6), true, true);
  b.toro('rosso', rRuota + 0.05, 0.045, 0.74, rRuota + 0.02, 0, 0, 0, 0.25, seg(q, 12, 8, 6), Math.PI * 0.65);

  // Sella bicolore scura sagomata + blocco motore + telaio a traliccio + forcellone
  b.rbox('scuro', 0.68, 0.12, 0.30, 0.05, 2, 0.02, -0.34, 0.84, 0, 0, 0, -0.06);
  b.rbox('scuro', 0.56, 0.38, 0.34, 0.06, 2, 0.02, 0.08, 0.50, 0);
  // Forcellone posteriore che collega il motore al mozzo posteriore (-0.70)
  for (const s of [-1, 1]) {
    b.box('scuro', 0.68, 0.07, 0.045, -0.38, 0.36, s * 0.14, 0, 0, 0.14);
    // Steli forcella anteriore rovesciata cromati (dal manubrio al mozzo +0.74)
    b.cyl('cromo', 0.028, 0.024, 0.74, 8, 0.60, 0.64, s * 0.10, 0, 0, -0.38);
  }
  // Manubrio, manopole, parabrezza fumé piccolo, scarico cromato laterale
  b.cyl('scuro', 0.022, 0.022, 0.74, 8, 0.44, 0.98, 0, 0, Math.PI / 2, 0);
  b.rbox('scuro', 0.24, 0.18, 0.24, 0.04, 2, 0.01, 0.68, 1.08, 0, 0, 0, -0.55);
  // Collettore e terminale scarico cromato sul lato destro (+Z)
  b.cyl('cromo', 0.045, 0.055, 0.64, 8, -0.42, 0.46, 0.22, 0, 0, 1.32);
  b.cyl('cromo', 0.032, 0.032, 0.42, 6, -0.05, 0.34, 0.18, 0, 0, 1.48);

  // Specchietti retrovisori moto su steli
  if (d >= 1) {
    for (const s of [-1, 1]) {
      b.cyl('scuro', 0.012, 0.012, 0.16, 6, 0.48, 1.06, s * 0.30, s * -0.45, 0, 0);
      b.rbox('scuro', 0.05, 0.08, 0.13, 0.02, 2, 0.01, 0.48, 1.13, s * 0.36);
    }
  }

  // Portatarga + faro LED anteriore + fanale rosso posteriore
  b.box('scuro', 0.14, 0.22, 0.16, -0.94, 0.70, 0, 0, 0, 0.48);
  b.sfera('faro', 0.09, 0.92, 0.86, 0, 0.8, 0.9, 1.1, 8);
  b.rbox('faro_rosso', 0.08, 0.08, 0.16, 0.02, 2, 0.01, -0.98, 0.86, 0);
  b.build(g); // 5 mesh statiche in alta/media, 2 in leggera!

  g.add(creaAsseStradale('ruota_1', rRuota, 0.12, 0.74, 0, q, { rimRatio: 0.66 }));
  g.add(creaAsseStradale('ruota_2', rRuota, 0.18, -0.70, 0, q, { rimRatio: 0.64 }));
  return g; // Totale: 7 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 15. TRATTORE — Trattore agricolo moderno per le campagne (4.4 m, <= 8 / <= 4 mesh)
// ============================================================================
function creaTrattore(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'corallo');
  const rs = seg(q, 16, 10, 6);
  const rAnt = 0.48;
  const rPost = 0.78;

  // Cofano motore rastremato e scolpito (+0.15 .. +2.05) color rosso-arancio agricolo
  b.loftX('corallo', [
    { x: +0.15, y0: 1.05, y1: 1.88, hw: 0.56, pTop: 3.6, pBot: 4.5, topScale: 0.86 },
    { x: +1.35, y0: 1.02, y1: 1.78, hw: 0.50, pTop: 3.4, pBot: 4.2, topScale: 0.84 },
    { x: +1.96, y0: 0.98, y1: 1.62, hw: 0.44, pTop: 3.0, pBot: 3.8, topScale: 0.84 },
    { x: +2.10, y0: 1.00, y1: 1.46, hw: 0.36, pTop: 2.6, pBot: 3.2, topScale: 0.88 },
  ], rs, true, true);

  // Telaio, blocco motore inferiore, assali, paraurti anteriore zavorrato, attacco posteriore a 3 punti
  b.box('scuro', 3.45, 0.48, 0.72, 0.12, 0.80, 0);
  b.rbox('scuro', 0.38, 0.42, 0.84, 0.06, 2, 0.02, 2.08, 0.78, 0); // zavorra anteriore
  b.rbox('scuro', 0.12, 0.46, 0.68, 0.04, 2, 0.015, 2.08, 1.28, 0); // griglia radiatore
  // Sollevatore idraulico posteriore (attacco 3 punti)
  b.box('scuro', 0.42, 0.58, 0.78, -1.68, 0.88, 0);
  if (d >= 1) {
    for (const s of [-1, 1]) b.box('scuro', 0.68, 0.08, 0.08, -1.96, 0.62, s * 0.38, 0, 0, -0.14);
    b.cyl('cromo', 0.035, 0.035, 0.58, 6, -1.90, 1.08, 0, 0, 0, 1.25);
  }
  // Scarico verticale laterale con silenziatore sul fianco destro (+Z)
  b.cyl('scuro', 0.08, 0.08, 0.75, 8, 0.52, 1.62, 0.62);
  b.cyl('cromo', 0.045, 0.045, 0.92, 8, 0.52, 2.38, 0.62);
  b.cyl('cromo', 0.045, 0.045, 0.24, 6, 0.44, 2.82, 0.66, 0.4, 0, 0.75);

  // Grandi parafanghi posteriori avvolgenti sopra le ruote giganti + pedane di salita
  for (const s of [-1, 1]) {
    b.toro('corallo', rPost + 0.10, 0.14, -1.08, rPost + 0.02, s * 0.86, 0, 0, -0.25, seg(q, 14, 10, 6), Math.PI * 1.15);
    b.box('scuro', 0.55, 0.06, 0.32, -0.05, 0.68, s * 0.72);
    if (d >= 1) b.box('scuro', 0.48, 0.05, 0.26, -0.05, 0.46, s * 0.76);
    // Fari anteriori sul cofano + fanalini posteriori sui parafanghi
    b.rbox('faro', 0.10, 0.14, 0.18, 0.03, 2, 0.01, 2.12, 1.38, s * 0.22);
    b.box('faro_rosso', 0.08, 0.14, 0.22, -1.86, 1.48, s * 0.86);
  }

  // Cabina panoramica rialzata a 4 montanti + tetto arrotondato corallo + vetri scuri lucidi
  b.box('scuro', 1.56, 0.14, 1.34, -0.68, 1.34, 0); // pianale cabina
  b.rbox('corallo', 1.72, 0.20, 1.52, 0.10, 3, 0.04, -0.68, 2.74, 0); // tetto cabina
  // Blocco vetri cabina + 4 montanti neri esterni per aspetto autentico
  b.rbox('vetro', 1.44, 1.24, 1.26, 0.08, 2, 0.02, -0.68, 2.02, 0);
  for (const sx of [-1.38, 0.02]) {
    for (const sz of [-0.63, 0.63]) b.box('scuro', 0.09, 1.34, 0.09, sx, 2.02, sz);
  }
  // Fari da lavoro anteriori sul tetto cabina + lampeggiante
  for (const sz of [-0.52, 0.52]) b.box('faro', 0.08, 0.08, 0.14, 0.18, 2.76, sz);
  aggiungiSpecchietti(b, q, 0.02, 2.24, 0.68, 0.34, 0.14, 0.28);
  b.build(g); // 6 mesh statiche in alta/media, 2 in leggera!

  // Ruote anteriori medie + ruote posteriori GIGANTI da trattore (base esatta y = 0.00!)
  g.add(creaAsseStradale('ruota_1', rAnt, 0.30, 1.38, 0.86, q, { rimRatio: 0.52 }));
  g.add(creaAsseStradale('ruota_2', rPost, 0.48, -1.08, 0.88, q, { rimRatio: 0.54 }));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 16. PULMINO — Minibus navetta turistica da borgo (6.8 m, <= 8 / <= 4 mesh)
// ============================================================================
function creaPulmino(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'pulmino_tex');
  const rs = seg(q, 18, 12, 8);
  const rRuota = 0.40;

  // Scocca minibus aerodinamica con cofano corto inclinato e tetto bombato
  b.loftX('pulmino_tex', [
    { x: -3.38, y0: 0.42, y1: 2.58, hw: 1.06, pTop: 4.5, pBot: 5.5, topScale: 0.92 },
    { x: -3.05, y0: 0.36, y1: 2.66, hw: 1.12, pTop: 4.8, pBot: 5.5, topScale: 0.92 },
    { x: +1.85, y0: 0.36, y1: 2.66, hw: 1.12, pTop: 4.8, pBot: 5.5, topScale: 0.92 },
    { x: +2.35, y0: 0.36, y1: 2.48, hw: 1.10, pTop: 4.2, pBot: 5.0, topScale: 0.91 },
    { x: +2.92, y0: 0.38, y1: 1.56, hw: 1.08, pTop: 3.8, pBot: 4.5, topScale: 0.94 },
    { x: +3.32, y0: 0.42, y1: 1.32, hw: 1.02, pTop: 3.2, pBot: 4.0, topScale: 0.96 },
    { x: +3.44, y0: 0.50, y1: 1.14, hw: 0.90, pTop: 2.8, pBot: 3.5, topScale: 0.98 },
  ], rs, true, true);

  // Parabrezza curvo LOFTATO 6-9 cm DAVANTI alla pendenza del muso (zero compenetrazione!)
  b.loftX('vetro', [
    { x: +2.41, y0: 1.58, y1: 2.46, hw: 0.94, pTop: 4.2, pBot: 4.8, topScale: 0.91 },
    { x: +2.68, y0: 1.58, y1: 2.04, hw: 0.96, pTop: 4.0, pBot: 4.6, topScale: 0.92 },
    { x: +2.95, y0: 1.55, y1: 1.64, hw: 0.96, pTop: 3.6, pBot: 4.4, topScale: 0.94 },
  ], seg(q, 16, 12, 6), false, true);

  // Unità A/C sul tetto + display LED incassato nel fronte del tetto (zero sospensione!)
  b.rbox('scuro', 2.2, 0.18, 1.38, 0.08, 2, 0.04, -0.5, 2.72, 0);
  b.box('scuro', 0.30, 0.24, 1.28, 2.26, 2.48, 0, 0, 0, -0.32);
  b.box('display', 0.06, 0.20, 1.20, 2.40, 2.46, 0, 0, 0, -0.32);

  // Paraurti anteriore/posteriore + calandra
  b.rbox('scuro', 0.34, 0.34, 2.16, 0.08, 2, 0.03, 3.32, 0.56, 0);
  b.rbox('scuro', 0.26, 0.30, 2.14, 0.08, 2, 0.03, -3.30, 0.52, 0);
  b.rbox('scuro', 0.14, 0.38, 1.46, 0.06, 2, 0.02, 3.38, 0.98, 0);

  // Finestrini passeggeri panoramici allineati alla fiancata (senza sporgere sul bordo tetto!)
  for (const s of [-1, 1]) {
    b.box('scuro', 5.0, 0.90, 0.05, -0.55, 1.88, s * 1.07);
    if (d === 0) {
      b.box('vetro', 4.75, 0.80, 0.06, -0.55, 1.88, s * 1.11);
    } else {
      for (const fx of [-2.42, -1.16, 0.10, 1.36]) {
        b.rbox('vetro', 1.12, 0.80, 0.06, 0.08, 2, 0.015, fx, 1.88, s * 1.11);
      }
    }
    b.passaruota('scuro', rRuota, 2.15, s * 1.10, seg(q, 12, 8, 6));
    b.passaruota('scuro', rRuota, -1.95, s * 1.10, seg(q, 12, 8, 6));
    b.rbox('faro', 0.12, 0.18, 0.36, 0.05, 2, 0.015, 3.34, 1.00, s * 0.82, s * -0.20, 0, -0.14);
    b.rbox('faro_rosso', 0.08, 0.58, 0.16, 0.04, 2, 0.01, -3.39, 1.18, s * 0.98);
  }
  // Vetro posteriore panoramico
  b.rbox('vetro', 0.06, 0.88, 1.78, 0.08, 2, 0.015, -3.40, 1.96, 0);
  aggiungiSpecchietti(b, q, 2.48, 1.76, 1.09, 0.22, 0.13, 0.30);
  b.build(g); // 6 mesh statiche in alta/media, 2 in leggera!

  g.add(creaAsseStradale('ruota_1', rRuota, 0.25, 2.15, 1.00, q));
  g.add(creaAsseStradale('ruota_2', rRuota, 0.25, -1.95, 1.00, q));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// ESPORTAZIONE MODELLI (16 mezzi)
// ============================================================================
export const MODELLI = {
  treno_testa:         { crea: creaTrenoTesta,         lunghezza: 25.0, larghezza:  3.08, altezza:  4.51 },
  treno_carrozza:      { crea: creaTrenoCarrozza,      lunghezza: 25.0, larghezza:  3.08, altezza:  3.97 },
  treno_montagna:      { crea: creaTrenoMontagna,      lunghezza: 16.5, larghezza:  2.88, altezza:  4.08 },
  aereo_linea:         { crea: creaAereoLinea,         lunghezza: 38.0, larghezza: 35.70, altezza: 11.72 },
  aereo_piccolo:       { crea: creaAereoPiccolo,       lunghezza:  8.4, larghezza: 10.90, altezza:  2.77 },
  elicottero_civile:   { crea: creaElicotteroCivile,   lunghezza: 12.6, larghezza: 10.60, altezza:  3.48 },
  elicottero_militare: { crea: creaElicotteroMilitare, lunghezza: 15.2, larghezza: 13.40, altezza:  4.40 },
  camion:              { crea: creaCamion,             lunghezza:  7.7, larghezza:  2.85, altezza:  3.27 },
  camion_rosso:        { crea: q => creaCamion(q, 'rosso'),  lunghezza:  7.7, larghezza:  2.85, altezza:  3.27 },
  camion_bianco:       { crea: q => creaCamion(q, 'bianco'), lunghezza:  7.7, larghezza:  2.85, altezza:  3.27 },
  cava_bianco:         { crea: q => creaCamion(q, 'bianco', true), lunghezza:  7.7, larghezza:  2.85, altezza:  2.80 },
  camion_truppa:       { crea: q => creaCamion(q, 'oliva', 'truppa'), lunghezza:  7.7, larghezza:  2.85, altezza:  2.80 },
  cava_giallo:         { crea: q => creaCamion(q, 'giallo', true), lunghezza:  7.7, larghezza:  2.85, altezza:  2.80 },
  tir_blu:             { crea: q => creaTirMotrice(q, 'blu'),    lunghezza:  6.2, larghezza:  2.95, altezza:  3.86 },
  tir_bianco:          { crea: q => creaTirMotrice(q, 'bianco'), lunghezza:  6.2, larghezza:  2.95, altezza:  3.86 },
  tir_motrice:         { crea: creaTirMotrice,         lunghezza:  6.2, larghezza:  2.95, altezza:  3.86 },
  tir_rimorchio:       { crea: creaTirRimorchio,       lunghezza: 13.7, larghezza:  2.55, altezza:  4.00 },
  autobus:             { crea: creaAutobus,            lunghezza: 12.0, larghezza:  2.95, altezza:  3.30 },
  furgone:             { crea: creaFurgone,            lunghezza:  5.6, larghezza:  2.50, altezza:  2.52 },
  tram:                { crea: creaTram,               lunghezza: 18.0, larghezza:  2.65, altezza:  4.02 },
  moto:                { crea: creaMoto,               lunghezza:  2.15, larghezza: 0.85, altezza:  1.17 },
  trattore:            { crea: creaTrattore,           lunghezza:  4.4, larghezza:  2.26, altezza:  2.90 },
  pulmino:             { crea: creaPulmino,            lunghezza:  6.8, larghezza:  2.65, altezza:  2.82 },
};
