// Barche di Santoria — La Rossa dei Borghi (contributi/gemini)
// 11 modelli: motoscafo, motoscafo_sportivo, gommone, yacht_20m, yacht_45m,
// barca_vela, catamarano, peschereccio, traghetto_auto, aliscafo, moto_acqua.
// Formato: MODELLI = { nome: { crea(qualita), lunghezza, larghezza, altezza, posto: [x,y,z] } }
// Metri, Y in alto, y = 0 è la linea di galleggiamento (chiglia sotto zero!),
// centro in x = 0 e z = 0, prua verso +X.
// Pezzi mobili con nome: elica, radar, timone, portellone (su traghetto_auto).
// Parti fisse unite per materiale: max 8 mesh in alta/media, max 4 in leggera.
// Nessun marchio o nome di barca reale: tutto di fantasia.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DET = { alta: 2, media: 1, leggera: 0 };
const det = q => (q in DET ? DET[q] : 1);
const seg = (q, a, m, l) => (q === 'alta' ? a : q === 'leggera' ? l : m);

// ============================================================================
// TEXTURE PROCEDURALI IN CANVAS (condivise, max 1024x1024)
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
  // Ponte calpestabile in doghe di teak naturale con comenti scuri
  teak: texCanvas(512, 512, (g, w, h) => {
    g.fillStyle = '#a87b48'; g.fillRect(0, 0, w, h);
    const nDoghe = 16;
    const dh = h / nDoghe;
    for (let i = 0; i < nDoghe; i++) {
      const shade = (i % 3 === 0) ? '#9e7240' : (i % 3 === 1) ? '#b0834e' : '#a47744';
      g.fillStyle = shade;
      g.fillRect(0, i * dh + 2, w, dh - 3);
      // Comento nero in gomma fra le doghe
      g.fillStyle = '#2a2018';
      g.fillRect(0, i * dh, w, 2.5);
      // Giunzioni testa-testa sfalsate
      const jx = ((i * 157 + 60) % (w - 40)) + 20;
      g.fillRect(jx, i * dh, 2.5, dh);
    }
  }, 2, 2),

  // Scafo bianco lucido con linea di galleggiamento blu/oro e carena antivegetativa scura
  scafoBianco: texCanvas(512, 512, (g, w, h) => {
    g.fillStyle = '#f4f6f9'; g.fillRect(0, 0, w, h * 0.54);
    g.fillStyle = '#183c6e'; g.fillRect(0, h * 0.54, w, h * 0.065);
    g.fillStyle = '#d49d35'; g.fillRect(0, h * 0.605, w, h * 0.022);
    g.fillStyle = '#1c2a3a'; g.fillRect(0, h * 0.627, w, h * 0.373);
  }),

  // Scafo blu oceano (superyacht / peschereccio) con filetto oro e antivegetativa rosso ossido
  scafoBlu: texCanvas(512, 512, (g, w, h) => {
    g.fillStyle = '#16355e'; g.fillRect(0, 0, w, h * 0.52);
    g.fillStyle = '#e0ab3c'; g.fillRect(0, h * 0.52, w, h * 0.035);
    g.fillStyle = '#f2f4f7'; g.fillRect(0, h * 0.555, w, h * 0.032);
    g.fillStyle = '#7e2222'; g.fillRect(0, h * 0.587, w, h * 0.413);
  }),

  // Scafo sportivo rosso cremisi ("La Rossa dei Mari") con fascia bianca e carena scura
  scafoRosso: texCanvas(512, 512, (g, w, h) => {
    g.fillStyle = '#b91727'; g.fillRect(0, 0, w, h * 0.50);
    g.fillStyle = '#f2f4f7'; g.fillRect(0, h * 0.50, w, h * 0.065);
    g.fillStyle = '#20262e'; g.fillRect(0, h * 0.565, w, h * 0.435);
  }),

  // Scafo traghetto di fantasia: blu marino + fascia oro + carena rosso ossido (pulito senza scritte ripetute!)
  scafoTraghetto: texCanvas(512, 512, (g, w, h) => {
    g.fillStyle = '#19457d'; g.fillRect(0, 0, w, h * 0.56);
    g.fillStyle = '#e0a934'; g.fillRect(0, h * 0.56, w, h * 0.045);
    g.fillStyle = '#f4f6f9'; g.fillRect(0, h * 0.605, w, h * 0.035);
    g.fillStyle = '#7a2020'; g.fillRect(0, h * 0.64, w, h * 0.36);
  }),

  // Ponte garage auto grigio antiscivolo con corsie gialle
  ponteGarage: texCanvas(512, 512, (g, w, h) => {
    g.fillStyle = '#474c52'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e2b53c'; g.lineWidth = 6;
    g.setLineDash([28, 20]);
    for (const y of [h * 0.25, h * 0.5, h * 0.75]) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    }
    g.setLineDash([]);
  }, 4, 1),

  // Vela bianca con stecche orizzontali sottili e fascia grafica azzurra
  vela: texCanvas(512, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, '#faf8f2');
    grd.addColorStop(1, '#e8e4da');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(80,90,105,0.28)'; g.lineWidth = 4;
    for (let y = 75; y < h; y += 85) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = '#1f508c'; g.fillRect(0, h * 0.18, w, h * 0.05);
    g.fillStyle = '#b91c2c'; g.fillRect(0, h * 0.235, w, h * 0.02);
  }),
};

// ============================================================================
// MATERIALI CONDIVISI
// ============================================================================
function mat(colore, op = {}) {
  return new THREE.MeshStandardMaterial({
    color: colore,
    roughness: op.r ?? 0.38,
    metalness: op.m ?? 0.15,
    map: op.map ?? null,
    side: op.doppio ? THREE.DoubleSide : THREE.FrontSide,
    emissive: op.e ?? 0x000000,
    emissiveIntensity: op.ei ?? 1,
  });
}

const MATS = {
  scafo_bianco:    mat(0xffffff, { r: 0.22, m: 0.18, map: TEX.scafoBianco }),
  scafo_blu:       mat(0xffffff, { r: 0.24, m: 0.22, map: TEX.scafoBlu }),
  scafo_rosso:     mat(0xffffff, { r: 0.20, m: 0.32, map: TEX.scafoRosso }),
  scafo_traghetto: mat(0xffffff, { r: 0.32, m: 0.20, map: TEX.scafoTraghetto }),
  bianco:          mat(0xf4f6f9, { r: 0.24, m: 0.14 }),
  rosso:           mat(0xb81626, { r: 0.22, m: 0.32 }),
  blu:             mat(0x1b457d, { r: 0.28, m: 0.24 }),
  teak:            mat(0xffffff, { r: 0.62, m: 0.04, map: TEX.teak }),
  garage:          mat(0xffffff, { r: 0.80, m: 0.08, map: TEX.ponteGarage }),
  gommone_tubo:    mat(0xd4dae2, { r: 0.54, m: 0.06 }),
  scuro:           mat(0x232830, { r: 0.62, m: 0.22 }),
  cromo:           mat(0xe2e7ee, { r: 0.16, m: 0.88 }),
  bronzo:          mat(0xc59542, { r: 0.26, m: 0.82 }),
  vetro:           mat(0x0b1724, { r: 0.07, m: 0.78 }),
  vela:            mat(0xffffff, { r: 0.72, m: 0.02, map: TEX.vela, doppio: true }),
  acqua_piscina:   mat(0x26b2d6, { r: 0.12, m: 0.25 }),
};

// ============================================================================
// MOTORE GEOMETRICO MARINO (scafi curvi a V, ponti piani in teak, vele, loft)
// ============================================================================
function normalizeGeo(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  for (const k of Object.keys(g.attributes)) {
    if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
  }
  return g;
}

// Genera una sezione trasversale a V marina realistica (chiglia -> spigolo -> murata -> ponte)
// Restituisce un anello chiuso ordinato in senso antiorario nel piano (Z, Y) visto da +X (normale uscente!)
function hullSectionPts(s, halfSegs = 6) {
  const { yKeel, yChine, yDeck, wChine, wDeck, zOff = 0, flare = 0.08 } = s;
  const pts = [];
  // Lato destro (+Z): da chiglia (0, yKeel) -> spigolo (wChine, yChine) -> bordo ponte (wDeck, yDeck)
  // Parte bassa: chiglia -> spigolo (curva leggermente concava/convessa)
  const nBot = Math.max(2, Math.floor(halfSegs / 2));
  const nSide = Math.max(2, halfSegs - nBot);
  for (let i = 0; i <= nBot; i++) {
    const t = i / nBot;
    const z = wChine * Math.pow(t, 0.88);
    const y = yKeel + (yChine - yKeel) * Math.pow(t, 1.25);
    pts.push([y, zOff + z]);
  }
  // Murata: spigolo -> bordo ponte (con leggero slancio/flare)
  for (let i = 1; i <= nSide; i++) {
    const t = i / nSide;
    const z = wChine + (wDeck - wChine) * t + Math.sin(t * Math.PI) * flare * wDeck;
    const y = yChine + (yDeck - yChine) * t;
    pts.push([y, zOff + z]);
  }
  // Lato sinistro (-Z): speculare da bordo ponte -> spigolo -> quasi chiglia
  for (let i = nSide; i >= 1; i--) {
    const t = i / nSide;
    const z = wChine + (wDeck - wChine) * t + Math.sin(t * Math.PI) * flare * wDeck;
    const y = yChine + (yDeck - yChine) * t;
    pts.push([y, zOff - z]);
  }
  for (let i = nBot - 1; i >= 1; i--) {
    const t = i / nBot;
    const z = wChine * Math.pow(t, 0.88);
    const y = yKeel + (yChine - yKeel) * Math.pow(t, 1.25);
    pts.push([y, zOff - z]);
  }
  return pts;
}

// Loft scafo a V lungo X (sezioni ordinate da poppa x_min a prua x_max) con specchio di poppa chiuso
function makeHullX(sections, halfSegs = 6, capStern = true, capBow = true) {
  const rings = sections.map(s => hullSectionPts(s, halfSegs));
  const ringLen = rings[0].length;
  const nSec = sections.length;
  const xMin = sections[0].x, xMax = sections[nSec - 1].x;
  const xSpan = Math.max(0.001, xMax - xMin);
  let yMinG = Infinity, yMaxG = -Infinity;
  for (const r of rings) for (const p of r) { if (p[0] < yMinG) yMinG = p[0]; if (p[0] > yMaxG) yMaxG = p[0]; }
  const ySpanG = Math.max(0.001, yMaxG - yMinG);

  const pos = [], uvs = [], idx = [];
  for (let i = 0; i < nSec; i++) {
    const x = sections[i].x;
    const u = (x - xMin) / xSpan;
    const r = rings[i];
    for (let j = 0; j <= ringLen; j++) {
      const p = r[j % ringLen];
      pos.push(x, p[0], p[1]);
      // Mappa UV verticale fissata attorno alla linea di galleggiamento y=0 così la fascia sta sempre al pelo dell'acqua!
      const v = THREE.MathUtils.clamp((p[0] - yMinG) / ySpanG, 0.01, 0.99);
      uvs.push(u, v);
    }
  }
  const stride = ringLen + 1;
  for (let i = 0; i < nSec - 1; i++) {
    for (let j = 0; j < ringLen; j++) {
      const a = i * stride + j, b = (i + 1) * stride + j, c = (i + 1) * stride + j + 1, d = i * stride + j + 1;
      idx.push(a, b, c, a, c, d);
    }
  }
  const side = new THREE.BufferGeometry();
  side.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  side.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  side.setIndex(idx);
  side.computeVertexNormals();
  const parts = [normalizeGeo(side)];

  const addCap = (secIdx, reverse) => {
    const r = rings[secIdx], x = sections[secIdx].x;
    let cy = 0, cz = 0;
    for (const p of r) { cy += p[0]; cz += p[1]; }
    cy /= ringLen; cz /= ringLen;
    const cPos = [], cUv = [];
    for (let j = 0; j < ringLen; j++) {
      const p0 = r[j], p1 = r[(j + 1) % ringLen];
      if (!reverse) cPos.push(x, cy, cz, x, p0[0], p0[1], x, p1[0], p1[1]);
      else cPos.push(x, cy, cz, x, p1[0], p1[1], x, p0[0], p0[1]);
      cUv.push(0.5, 0.85, 0.2, 0.85, 0.8, 0.85);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(cUv, 2));
    g.computeVertexNormals();
    parts.push(g);
  };
  if (capStern) addCap(0, false);
  if (capBow) addCap(nSec - 1, true);
  return parts.length === 1 ? parts[0] : mergeGeometries(parts, false);
}

// Ponte calpestabile piano (o con leggera insellatura) che segue esattamente la sagoma dello scafo!
function makeDeckX(sections, yOffset = 0.015, inset = 0.04, flatY = null) {
  const pos = [], uvs = [];
  const xMin = sections[0].x, xMax = sections[sections.length - 1].x;
  const xSpan = Math.max(0.001, xMax - xMin);
  for (let i = 0; i < sections.length - 1; i++) {
    const a = sections[i], b = sections[i + 1];
    const zOffA = a.zOff ?? 0, zOffB = b.zOff ?? 0;
    const wa = Math.max(0.01, a.wDeck - inset), wb = Math.max(0.01, b.wDeck - inset);
    const ya = (flatY ?? a.yDeck) + yOffset, yb = (flatY ?? b.yDeck) + yOffset;
    const ua = (a.x - xMin) / xSpan, ub = (b.x - xMin) / xSpan;
    // Quad rivolto verso +Y: (aL, bR, bL) e (aL, aR, bR) -> verifica: (aR-aL)=(0,0,+2w), (bL-aL)=(+dx,0,0) -> (+dx) x (+2w) = -Y, quindi ordine (aL, aR, bR) ha (aR-aL)x(bR-aL) = (0,0,+2w)x(+dx,0,+w) = (0,+2w*dx,0) = +Y!
    const aL = [a.x, ya, zOffA - wa], aR = [a.x, ya, zOffA + wa];
    const bL = [b.x, yb, zOffB - wb], bR = [b.x, yb, zOffB + wb];
    pos.push(...aL, ...aR, ...bR, ...aL, ...bR, ...bL);
    uvs.push(ua, 0, ua, 1, ub, 1, ua, 0, ub, 1, ub, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

// Loft a superellisse per cabine, sovrastrutture e parabrezza nautici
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
    ringSuper(s.y0, s.y1, s.hw, ringSegs, s.pTop ?? s.p ?? 4, s.pBot ?? s.p ?? 4, s.topScale ?? 1, s.zShift ?? 0)
  );
  const nSec = sections.length;
  const xMin = sections[0].x, xMax = sections[nSec - 1].x;
  const xSpan = Math.max(0.001, xMax - xMin);
  let yMinG = Infinity, yMaxG = -Infinity;
  for (const r of rings) for (const p of r) { if (p[0] < yMinG) yMinG = p[0]; if (p[0] > yMaxG) yMaxG = p[0]; }
  const ySpanG = Math.max(0.001, yMaxG - yMinG);

  const pos = [], uvs = [], idx = [];
  for (let i = 0; i < nSec; i++) {
    const x = sections[i].x, u = (x - xMin) / xSpan, ring = rings[i];
    for (let j = 0; j <= ringSegs; j++) {
      const p = ring[j % ringSegs];
      pos.push(x, p[0], p[1]);
      uvs.push(u, (p[0] - yMinG) / ySpanG);
    }
  }
  const stride = ringSegs + 1;
  for (let i = 0; i < nSec - 1; i++) {
    for (let j = 0; j < ringSegs; j++) {
      const a = i * stride + j, b = (i + 1) * stride + j, c = (i + 1) * stride + j + 1, d = i * stride + j + 1;
      idx.push(a, b, c, a, c, d);
    }
  }
  const side = new THREE.BufferGeometry();
  side.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  side.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  side.setIndex(idx);
  side.computeVertexNormals();
  const parts = [normalizeGeo(side)];
  const addCap = (secIdx, reverse) => {
    const r = rings[secIdx], x = sections[secIdx].x;
    let cy = 0, cz = 0;
    for (const p of r) { cy += p[0]; cz += p[1]; }
    cy /= ringLenOr(r); cz /= ringLenOr(r);
    const cPos = [], cUv = [];
    for (let j = 0; j < ringSegs; j++) {
      const p0 = r[j], p1 = r[(j + 1) % ringSegs];
      if (!reverse) cPos.push(x, cy, cz, x, p0[0], p0[1], x, p1[0], p1[1]);
      else cPos.push(x, cy, cz, x, p1[0], p1[1], x, p0[0], p0[1]);
      cUv.push(0.5, 0.5, 0, 0, 1, 0);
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
const ringLenOr = r => Math.max(1, r.length);

// Vela gonfia scolpita (triangolo con pancia aerodinamica 3D morbida)
function makeSailGeo(pHead, pTack, pClew, bellyZ = 0.65, segU = 6, segV = 8) {
  const pos = [], uvs = [], idx = [];
  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0 = base (tack->clew), 1 = penna (head)
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU; // 0 = inferitura (tack->head), 1 = balumina (clew->head)
      // Interpolazione baricentrica sul triangolo
      const xBase = pTack[0] + (pClew[0] - pTack[0]) * u;
      const yBase = pTack[1] + (pClew[1] - pTack[1]) * u;
      const zBase = pTack[2] + (pClew[2] - pTack[2]) * u;
      const x = xBase + (pHead[0] - xBase) * v;
      const y = yBase + (pHead[1] - yBase) * v;
      const bulge = Math.sin(u * Math.PI) * Math.sin((1 - v) * Math.PI * 0.85) * (1 - v * 0.65);
      const z = zBase + (pHead[2] - zBase) * v + bellyZ * bulge;
      pos.push(x, y, z);
      uvs.push(u, v);
    }
  }
  const stride = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu, b = a + 1, c = (iv + 1) * stride + iu + 1, d = (iv + 1) * stride + iu;
      idx.push(a, b, c, a, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return normalizeGeo(g);
}

// ============================================================================
// BUILDER (unisce per materiale; in leggera collassa a max 2 mesh statiche!)
// ============================================================================
class Builder {
  constructor(q = 'media', primaryLeggera = null) {
    this.q = q;
    this.d = det(q);
    this.primaryLeggera = primaryLeggera;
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
    if (this.d !== 0 || !this.primaryLeggera) return k;
    if (k === 'vetro' || k === 'scuro' || k === 'teak' || k === 'garage' || k === 'cromo' || k === 'bronzo') return 'scuro';
    return this.primaryLeggera;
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
  cyl(k, rt, rb, h, s = 10, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    const ss = this.d === 0 ? Math.min(6, s) : s;
    this.push(x, y, z, ry, rx, rz);
    this.add(new THREE.CylinderGeometry(rt, rb, h, ss), k);
    this.pop();
  }
  sfera(k, r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, s = 10) {
    const ss = this.d === 0 ? Math.min(6, s) : s;
    this.push(x, y, z);
    this.add(new THREE.SphereGeometry(r, ss, Math.max(4, Math.round(ss * 0.65))).scale(sx, sy, sz), k);
    this.pop();
  }
  hullX(k, sections, halfSegs = 6, capStern = true, capBow = true) {
    this.add(makeHullX(sections, halfSegs, capStern, capBow), k);
  }
  deckX(k, sections, yOffset = 0.015, inset = 0.04, flatY = null) {
    this.add(makeDeckX(sections, yOffset, inset, flatY), k);
  }
  loftX(k, sections, ringSegs, capStart = true, capEnd = true) {
    this.add(makeLoftX(sections, ringSegs, capStart, capEnd), k);
  }
  // Ringhiera / battagliola in acciaio inox lungo una polilinea [(x, y, z), ...]
  ringhiera(k, pts, h = 0.72) {
    if (this.d === 0) return;
    const r = 0.022;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      this.cyl(k, r, r, h, 5, p[0], p[1] + h / 2, p[2]);
      if (i < pts.length - 1) {
        const q = pts[i + 1];
        const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2];
        const len = Math.hypot(dx, dy, dz);
        if (len < 0.02) continue;
        const mx = (p[0] + q[0]) * 0.5, my = (p[1] + q[1]) * 0.5 + h, mz = (p[2] + q[2]) * 0.5;
        const dir = new THREE.Vector3(dx, dy, dz).normalize();
        const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        const geo = new THREE.CylinderGeometry(r, r, len, 5);
        geo.applyQuaternion(quat);
        geo.translate(mx, my, mz);
        this.add(geo, k);
        if (this.d === 2) {
          const geo2 = new THREE.CylinderGeometry(r * 0.7, r * 0.7, len, 4);
          geo2.applyQuaternion(quat);
          geo2.translate(mx, my - h * 0.45, mz);
          this.add(geo2, k);
        }
      }
    }
  }
  // Bitta + cima arrotolata sul ponte
  bittaCima(kMet, kCima, x, y, z) {
    if (this.d < 2) return;
    this.cyl(kMet, 0.04, 0.05, 0.14, 6, x, y + 0.07, z);
    this.box(kMet, 0.22, 0.04, 0.05, x, y + 0.14, z);
    this.push(x + 0.18, y + 0.03, z, 0, Math.PI / 2, 0);
    this.add(new THREE.TorusGeometry(0.11, 0.025, 5, 10), kCima);
    this.pop();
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
// PARTI MOBILI NAUTICHE CONDIVISE (1 sola mesh per parte!)
// ============================================================================
// Elica nautica in bronzo (ruota attorno a X; supporta doppia elica gemella se zSpan > 0)
function creaElicaNautica(x, y, r, q, zSpan = 0) {
  const g = new THREE.Group();
  g.name = 'elica';
  g.position.set(x, y, 0);
  const b = new Builder(q);
  const zs = zSpan > 0 ? [-zSpan, zSpan] : [0];
  for (const zOff of zs) {
    b.cyl('bronzo', r * 0.24, r * 0.18, r * 0.7, 8, 0, 0, zOff, 0, 0, Math.PI / 2);
    const nPale = det(q) === 0 ? 3 : 4;
    for (let i = 0; i < nPale; i++) {
      const a = (i / nPale) * Math.PI * 2;
      b.push(0, 0, zOff, 0, a, 0);
      b.box('bronzo', r * 0.08, r * 0.88, r * 0.34, 0, r * 0.52, 0, 0.42, 0, 0);
      b.pop();
    }
  }
  b.build(g);
  return g;
}

// Timone marino immerso a poppa (perno sull'asse verticale Y; supporta doppio timone se zSpan > 0)
function creaTimone(x, y, w, h, q, zSpan = 0) {
  const g = new THREE.Group();
  g.name = 'timone';
  g.position.set(x, y, 0);
  const b = new Builder(q);
  const zs = zSpan > 0 ? [-zSpan, zSpan] : [0];
  for (const zOff of zs) {
    b.cyl('scuro', w * 0.14, w * 0.14, h * 0.45, 6, 0, h * 0.45, zOff);
    b.box('scuro', w, h, Math.max(0.05, w * 0.16), -w * 0.32, 0, zOff);
  }
  b.build(g);
  return g;
}

// Radar rotante sull'albero (ruota attorno a Y)
function creaRadar(x, y, larg, q) {
  const g = new THREE.Group();
  g.name = 'radar';
  g.position.set(x, y, 0);
  const b = new Builder(q);
  b.cyl('bianco', larg * 0.11, larg * 0.14, larg * 0.18, 8, 0, larg * 0.06, 0);
  b.box('bianco', larg * 0.14, larg * 0.12, larg, 0, larg * 0.18, 0);
  b.build(g);
  return g;
}

// ============================================================================
// 1. MOTOSCAFO — Motoscafo classico mediterraneo con ponte in teak (6.8 m)
// ============================================================================
function creaMotoscafo(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'scafo_bianco');
  const hs = seg(q, 6, 5, 3);

  const hull = [
    { x: -3.40, yKeel: -0.44, yChine: -0.02, yDeck: 0.88, wChine: 0.96, wDeck: 1.08 },
    { x: -1.60, yKeel: -0.48, yChine: -0.04, yDeck: 0.92, wChine: 1.06, wDeck: 1.18 },
    { x: +0.60, yKeel: -0.46, yChine: -0.02, yDeck: 0.98, wChine: 1.02, wDeck: 1.16 },
    { x: +2.10, yKeel: -0.34, yChine: +0.08, yDeck: 1.06, wChine: 0.68, wDeck: 0.84 },
    { x: +3.10, yKeel: -0.10, yChine: +0.26, yDeck: 1.12, wChine: 0.22, wDeck: 0.34 },
    { x: +3.45, yKeel: +0.22, yChine: +0.58, yDeck: 1.14, wChine: 0.02, wDeck: 0.04 },
  ];
  b.hullX('scafo_bianco', hull, hs, true, true);
  // Ponte piano in teak calpestabile + plancetta di poppa in teak
  b.deckX('teak', hull, 0.015, 0.08);
  b.box('teak', 0.62, 0.10, 1.98, -3.55, 0.24, 0);

  // Pozzetto con divanetto di poppa, due sedili di guida, consolle e volante
  b.box('bianco', 0.82, 0.42, 1.85, -2.55, 1.06, 0); // prendisole poppa
  b.box('scuro', 0.65, 0.56, 1.72, 0.42, 1.08, 0);   // plancia guida
  b.box('bianco', 0.52, 0.62, 0.52, -0.35, 1.12, 0.46); // sedile pilota
  b.box('bianco', 0.52, 0.62, 0.52, -0.35, 1.12, -0.46);
  if (d >= 1) {
    b.cyl('cromo', 0.18, 0.18, 0.04, 10, 0.08, 1.24, 0.46, 0, 0, Math.PI / 2 - 0.35);
    // Ringhiera di prua inox + bitte
    for (const s of [-1, 1]) {
      b.ringhiera('cromo', [[0.8, 0.98, s * 1.04], [2.1, 1.06, s * 0.74], [3.15, 1.12, s * 0.24]], 0.34);
      b.bittaCima('cromo', 'scuro', -3.0, 0.90, s * 0.96);
    }
  }

  // Parabrezza avvolgente scuro e lucido con profilo aerodinamico
  b.loftX('vetro', [
    { x: -0.30, y0: 1.06, y1: 1.48, hw: 1.02, pTop: 3.5, pBot: 4.5, topScale: 0.92 },
    { x: +0.60, y0: 1.06, y1: 1.56, hw: 1.02, pTop: 3.2, pBot: 4.0, topScale: 0.90 },
    { x: +1.30, y0: 1.06, y1: 1.18, hw: 0.88, pTop: 2.8, pBot: 3.5, topScale: 0.92 },
  ], seg(q, 14, 10, 6), false, true);

  // Piede poppiero motore immerso
  b.box('scuro', 0.26, 0.58, 0.16, -3.55, -0.18, 0);
  b.build(g); // 5 mesh statiche in alta/media, 2 in leggera!

  g.add(creaElicaNautica(-3.72, -0.34, 0.22, q));
  g.add(creaTimone(-3.55, -0.34, 0.22, 0.34, q));
  return g; // Totale: 7 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 2. MOTOSCAFO_SPORTIVO — Offshore veloce "Rossa dei Mari" (9.5 m)
// ============================================================================
function creaMotoscafoSportivo(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'scafo_rosso');
  const hs = seg(q, 6, 5, 3);

  const hull = [
    { x: -4.70, yKeel: -0.54, yChine: -0.02, yDeck: 0.92, wChine: 1.08, wDeck: 1.22 },
    { x: -2.20, yKeel: -0.58, yChine: -0.04, yDeck: 0.98, wChine: 1.22, wDeck: 1.32 },
    { x: +0.80, yKeel: -0.54, yChine: -0.02, yDeck: 1.04, wChine: 1.12, wDeck: 1.26 },
    { x: +2.80, yKeel: -0.36, yChine: +0.08, yDeck: 1.10, wChine: 0.72, wDeck: 0.86 },
    { x: +4.15, yKeel: -0.08, yChine: +0.30, yDeck: 1.15, wChine: 0.22, wDeck: 0.32 },
    { x: +4.75, yKeel: +0.26, yChine: +0.62, yDeck: 1.18, wChine: 0.02, wDeck: 0.03 },
  ];
  b.hullX('scafo_rosso', hull, hs, true, true);
  b.deckX('teak', hull, 0.015, 0.08);
  b.box('teak', 0.72, 0.10, 2.22, -4.85, 0.26, 0);

  // Ponte di prua bombato sportivo bianco + prendisole di poppa + sedili racing
  b.loftX('bianco', [
    { x: +1.10, y0: 1.00, y1: 1.24, hw: 1.10, pTop: 2.8, pBot: 4.0, topScale: 0.88 },
    { x: +2.80, y0: 1.06, y1: 1.24, hw: 0.74, pTop: 2.4, pBot: 3.5, topScale: 0.86 },
    { x: +4.35, y0: 1.12, y1: 1.19, hw: 0.18, pTop: 2.0, pBot: 2.5, topScale: 0.90 },
  ], seg(q, 14, 10, 6), true, true);

  b.box('bianco', 1.65, 0.36, 2.15, -3.55, 1.08, 0); // grande prendisole di poppa
  b.box('scuro', 0.75, 0.52, 1.95, 0.15, 1.12, 0);   // plancia racing
  for (const sz of [-0.50, 0.50]) b.box('bianco', 0.56, 0.74, 0.54, -0.95, 1.22, sz);

  // Parabrezza sportivo bassissimo e affilato + rollbar targa aerodinamico
  b.loftX('vetro', [
    { x: -0.90, y0: 1.12, y1: 1.54, hw: 1.14, pTop: 3.2, pBot: 4.5, topScale: 0.90 },
    { x: +0.35, y0: 1.12, y1: 1.60, hw: 1.12, pTop: 3.0, pBot: 4.0, topScale: 0.88 },
    { x: +1.45, y0: 1.12, y1: 1.24, hw: 0.96, pTop: 2.6, pBot: 3.5, topScale: 0.90 },
  ], seg(q, 14, 10, 6), false, true);

  // Rollbar / arco targa sportivo bianco inclinato verso poppa
  for (const s of [-1, 1]) {
    b.box('bianco', 0.34, 1.12, 0.12, -2.25, 1.48, s * 1.12, 0, 0, 0.34);
    if (d >= 1) b.cyl('cromo', 0.08, 0.08, 0.24, 8, -4.74, 0.48, s * 0.48, 0, 0, Math.PI / 2);
  }
  b.box('bianco', 0.38, 0.12, 2.32, -2.48, 2.00, 0);

  // Doppi piedi poppieri robusti collegati allo scafo fino alle eliche
  for (const s of [-1, 1]) {
    b.box('scuro', 0.34, 0.72, 0.18, -4.82, -0.14, s * 0.45);
    b.cyl('scuro', 0.07, 0.07, 0.55, 6, -4.75, -0.40, s * 0.45, 0, 0, Math.PI / 2);
  }
  b.build(g); // 6 mesh statiche in alta/media (scafo_rosso, teak, bianco, scuro, vetro, cromo), 2 in leggera!

  g.add(creaElicaNautica(-5.04, -0.40, 0.24, q, 0.45));
  g.add(creaTimone(-4.85, -0.40, 0.24, 0.36, q, 0.45));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 3. GOMMONE — Gommone RIB di lusso con tubolari curvi e fuoribordo (5.8 m)
// ============================================================================
function creaGommone(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'gommone_tubo');
  const hs = seg(q, 6, 4, 3);

  // Carena rigida a V bianca immersa + piano calpestabile in teak
  const hull = [
    { x: -2.65, yKeel: -0.36, yChine: -0.02, yDeck: 0.42, wChine: 0.72, wDeck: 0.80 },
    { x: +0.60, yKeel: -0.38, yChine: -0.02, yDeck: 0.44, wChine: 0.76, wDeck: 0.84 },
    { x: +2.05, yKeel: -0.24, yChine: +0.06, yDeck: 0.48, wChine: 0.48, wDeck: 0.56 },
    { x: +2.75, yKeel: +0.06, yChine: +0.28, yDeck: 0.54, wChine: 0.10, wDeck: 0.14 },
  ];
  b.hullX('bianco', hull, hs, true, true);
  b.deckX('teak', hull, 0.02, 0.05);

  // Tubolari gonfiabili spessi (raggio 0.29 m) che avvolgono i fianchi e curvano a ferro di cavallo a prua!
  const rTubo = 0.28;
  const tubSeg = seg(q, 14, 10, 6);
  for (const s of [-1, 1]) {
    // Tubolare laterale dritto + cono di poppa
    b.cyl('gommone_tubo', rTubo, rTubo, 3.85, tubSeg, -0.75, 0.44, s * 0.90, 0, 0, Math.PI / 2);
    b.sfera('gommone_tubo', rTubo, -2.68, 0.44, s * 0.90, 1.5, 1.0, 1.0, tubSeg);
    // Fascia parabordi scura laterale
    b.box('scuro', 3.65, 0.08, 0.05, -0.75, 0.44, s * (0.90 + rTubo));
  }
  // Curva anteriore del tubolare a prua (semicerchio di sfere/toro inclinato verso l'alto)
  b.push(1.18, 0.50, 0, 0, Math.PI / 2, 0);
  b.add(new THREE.TorusGeometry(0.90, rTubo, seg(q, 10, 8, 5), seg(q, 16, 10, 6), Math.PI), 'gommone_tubo');
  b.pop();
  // Musone di prua grigio scuro
  b.box('scuro', 0.42, 0.12, 0.52, 2.55, 0.78, 0);

  // Consolle centrale di guida con parabrezza scuro, maniglione inox, seduta e rollbar di poppa
  b.box('bianco', 0.85, 0.92, 0.86, 0.22, 0.90, 0);
  b.box('vetro', 0.10, 0.46, 0.76, 0.54, 1.48, 0, 0, 0, -0.35);
  b.box('bianco', 0.55, 0.52, 1.12, -0.68, 0.72, 0); // panca pilota
  b.box('bianco', 0.65, 0.48, 1.50, -1.95, 0.70, 0); // divano poppa
  if (d >= 1) {
    b.cyl('cromo', 0.025, 0.025, 1.05, 6, -2.25, 1.18, 0.82, 0, 0, 0.18);
    b.cyl('cromo', 0.025, 0.025, 1.05, 6, -2.25, 1.18, -0.82, 0, 0, 0.18);
    b.cyl('cromo', 0.025, 0.025, 1.66, 6, -2.35, 1.68, 0, 0, Math.PI / 2, 0);
  }

  // Motore fuoribordo nero a poppa
  b.box('scuro', 0.52, 0.62, 0.38, -2.92, 0.82, 0);
  b.box('scuro', 0.24, 0.95, 0.14, -2.92, 0.04, 0);
  b.build(g); // 6 mesh statiche in alta/media (bianco, teak, gommone_tubo, scuro, vetro, cromo), 2 in leggera!

  g.add(creaElicaNautica(-3.08, -0.30, 0.18, q));
  g.add(creaTimone(-2.92, -0.30, 0.18, 0.28, q));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 4. YACHT_20M — Motor yacht flybridge di lusso da 20 m
// ============================================================================
function creaYacht20m(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'scafo_bianco');
  const hs = seg(q, 7, 5, 3);

  const hull = [
    { x: -10.0, yKeel: -1.25, yChine: -0.06, yDeck: 2.05, wChine: 2.25, wDeck: 2.55 },
    { x:  -4.5, yKeel: -1.35, yChine: -0.08, yDeck: 2.15, wChine: 2.48, wDeck: 2.70 },
    { x:  +2.0, yKeel: -1.32, yChine: -0.05, yDeck: 2.28, wChine: 2.38, wDeck: 2.66 },
    { x:  +6.5, yKeel: -0.95, yChine: +0.12, yDeck: 2.48, wChine: 1.52, wDeck: 1.88 },
    { x:  +9.0, yKeel: -0.25, yChine: +0.55, yDeck: 2.62, wChine: 0.46, wDeck: 0.68 },
    { x: +10.0, yKeel: +0.45, yChine: +1.35, yDeck: 2.70, wChine: 0.03, wDeck: 0.05 },
  ];
  b.hullX('scafo_bianco', hull, hs, true, true);
  // Ponte principale piano in teak + plancetta di poppa in teak
  b.deckX('teak', hull, 0.02, 0.16);
  b.box('teak', 1.45, 0.20, 4.45, -10.55, 0.45, 0);

  // Salone principale aerodinamico bianco con ampie vetrate scure lucide
  b.loftX('bianco', [
    { x: -6.8, y0: 2.05, y1: 3.85, hw: 2.05, pTop: 4.5, pBot: 5.5, topScale: 0.90 },
    { x: +2.0, y0: 2.15, y1: 3.92, hw: 2.10, pTop: 4.5, pBot: 5.5, topScale: 0.90 },
    { x: +4.8, y0: 2.25, y1: 3.60, hw: 1.82, pTop: 3.5, pBot: 4.5, topScale: 0.86 },
    { x: +6.2, y0: 2.35, y1: 2.75, hw: 1.35, pTop: 3.0, pBot: 4.0, topScale: 0.90 },
  ], seg(q, 16, 12, 6), true, true);

  // Vetrate laterali continue + parabrezza anteriore del salone (staccati 5 cm!)
  for (const s of [-1, 1]) {
    b.box('vetro', 8.6, 1.05, 0.08, -2.0, 3.05, s * 2.10);
    // Finestrature rettangolari a scafo (cabine sottocoperta!)
    b.box('vetro', 3.8, 0.48, 0.08, 0.5, 1.25, s * 2.66);
  }
  // Parabrezza anteriore del salone portato nettamente davanti alla pendenza (+14 cm, ZERO seghettature!)
  b.loftX('vetro', [
    { x: +4.45, y0: 2.68, y1: 3.74, hw: 1.72, pTop: 3.6, pBot: 4.4, topScale: 0.87 },
    { x: +5.35, y0: 2.68, y1: 3.38, hw: 1.56, pTop: 3.3, pBot: 4.0, topScale: 0.88 },
    { x: +6.15, y0: 2.60, y1: 2.86, hw: 1.32, pTop: 3.0, pBot: 3.6, topScale: 0.90 },
  ], seg(q, 14, 10, 6), false, true);

  // Assi portaelica e cavalletti collegati allo scafo (niente eliche sospese!)
  for (const s of [-1, 1]) {
    b.cyl('scuro', 0.07, 0.07, 2.4, 6, -8.1, -0.82, s * 1.15, 0, 0, Math.PI / 2 + 0.22);
    b.box('scuro', 0.22, 0.78, 0.12, -9.05, -0.68, s * 1.15);
  }

  // Flybridge calpestabile piano in teak sopra il salone + consolle plancia + rollbar radar!
  b.box('teak', 7.8, 0.08, 3.30, -2.2, 3.92, 0);
  b.box('bianco', 7.8, 0.48, 0.14, -2.2, 4.18, 1.66);
  b.box('bianco', 7.8, 0.48, 0.14, -2.2, 4.18, -1.66);
  b.box('bianco', 0.14, 0.48, 3.40, 1.72, 4.18, 0);
  b.box('vetro', 0.10, 0.42, 2.80, 1.82, 4.56, 0, 0, 0, -0.35); // deflettore flybridge
  b.box('scuro', 0.72, 0.65, 1.45, 1.22, 4.28, 0); // plancia flybridge
  // Prendisole di prua + arco radar bianco
  b.box('bianco', 2.6, 0.24, 2.1, 7.0, 2.58, 0);
  for (const s of [-1, 1]) b.box('bianco', 0.55, 1.65, 0.20, -1.5, 4.75, s * 1.58, 0, 0, 0.26);
  b.box('bianco', 0.68, 0.18, 3.42, -1.78, 5.56, 0);

  // Ringhiere a prua e sul pozzetto di poppa + bitte (usano 'bianco' per stare a 5 statiche + 3 mobili = 8 mesh!)
  if (d >= 1) {
    for (const s of [-1, 1]) {
      b.ringhiera('bianco', [[2.0, 2.28, s * 2.52], [6.5, 2.48, s * 1.76], [9.2, 2.62, s * 0.56]], 0.78);
      b.bittaCima('bianco', 'scuro', -9.4, 2.08, s * 2.28);
    }
  }
  b.build(g); // 5 mesh statiche in alta/media (scafo_bianco, teak, bianco, vetro, scuro), 2 in leggera!

  g.add(creaElicaNautica(-9.2, -1.05, 0.44, q, 1.15));
  if (d >= 1) g.add(creaTimone(-9.8, -1.05, 0.42, 0.68, q, 1.15));
  g.add(creaRadar(-1.78, 5.66, 1.35, q));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 5. YACHT_45M — Superyacht tri-deck oceanico di lusso (45 m)
// ============================================================================
function creaYacht45m(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'scafo_blu');
  const hs = seg(q, 8, 6, 3);

  // Scafo blu oceano slanciato da 45 m con prua a taglio dritto/flared
  const hull = [
    { x: -22.5, yKeel: -2.05, yChine: -0.10, yDeck: 3.10, wChine: 3.70, wDeck: 4.15 },
    { x: -12.0, yKeel: -2.25, yChine: -0.14, yDeck: 3.25, wChine: 4.15, wDeck: 4.40 },
    { x:  +4.0, yKeel: -2.25, yChine: -0.12, yDeck: 3.45, wChine: 4.10, wDeck: 4.38 },
    { x: +13.5, yKeel: -1.75, yChine: +0.15, yDeck: 3.85, wChine: 2.85, wDeck: 3.45 },
    { x: +19.5, yKeel: -0.75, yChine: +0.85, yDeck: 4.25, wChine: 1.05, wDeck: 1.60 },
    { x: +22.5, yKeel: +0.55, yChine: +2.05, yDeck: 4.45, wChine: 0.05, wDeck: 0.08 },
  ];
  b.hullX('scafo_blu', hull, hs, true, true);
  // Ponte principale piano in teak + beach club poppa a pelo d'acqua
  b.deckX('teak', hull, 0.02, 0.25);
  b.box('teak', 2.4, 0.28, 7.2, -23.1, 0.55, 0);

  // --- PONTE 1 (Main Deck Superstructure: y = 3.2 .. 5.8) ---
  b.loftX('bianco', [
    { x: -16.5, y0: 3.20, y1: 5.85, hw: 3.65, pTop: 5.0, pBot: 6.0, topScale: 0.94 },
    { x:  +9.5, y0: 3.40, y1: 5.95, hw: 3.65, pTop: 5.0, pBot: 6.0, topScale: 0.94 },
    { x: +13.5, y0: 3.65, y1: 5.65, hw: 2.95, pTop: 4.0, pBot: 5.0, topScale: 0.90 },
    { x: +15.2, y0: 3.85, y1: 4.45, hw: 2.15, pTop: 3.5, pBot: 4.5, topScale: 0.92 },
  ], seg(q, 16, 12, 6), true, true);

  // --- PONTE 2 (Upper Deck + Plancia di comando: y = 5.85 .. 8.35) ---
  b.box('teak', 27.5, 0.10, 6.6, -4.5, 5.95, 0);
  b.loftX('bianco', [
    { x: -12.5, y0: 5.95, y1: 8.35, hw: 3.05, pTop: 4.8, pBot: 5.5, topScale: 0.92 },
    { x:  +7.5, y0: 5.95, y1: 8.40, hw: 3.05, pTop: 4.8, pBot: 5.5, topScale: 0.92 },
    { x: +10.8, y0: 5.95, y1: 8.05, hw: 2.55, pTop: 3.8, pBot: 4.8, topScale: 0.88 },
    { x: +12.2, y0: 5.95, y1: 6.75, hw: 1.85, pTop: 3.2, pBot: 4.0, topScale: 0.92 },
  ], seg(q, 16, 12, 6), true, true);

  // --- PONTE 3 (Sundeck calpestabile in teak con jacuzzi + hardtop + albero radar) ---
  b.box('teak', 20.5, 0.10, 5.2, -2.5, 8.42, 0);
  b.box('bianco', 9.2, 0.24, 4.6, -1.0, 10.65, 0); // hardtop panoramico
  for (const s of [-1, 1]) {
    b.box('bianco', 2.4, 2.25, 0.35, -3.6, 9.52, s * 2.15, 0, 0, 0.22); // montanti hardtop
    b.box('bianco', 0.45, 2.15, 0.24, 2.6, 9.50, s * 2.05, 0, 0, -0.18);
  }
  // Vasca idromassaggio / piscina a prua del sundeck (azzurro brillante!)
  b.box('bianco', 3.4, 0.52, 2.6, 5.4, 8.70, 0);
  b.box('acqua_piscina', 2.8, 0.08, 2.0, 5.4, 8.95, 0);
  // Eliporto circolare / area relax a prua sul main deck
  b.cyl('bianco', 2.2, 2.2, 0.06, seg(q, 16, 12, 8), 17.5, 4.05, 0);

  // Albero radar centrale con cupole satellitari bianche
  b.box('bianco', 1.4, 2.1, 0.42, -1.2, 11.75, 0, 0, 0, 0.16);
  b.sfera('bianco', 0.62, -1.2, 11.45, 1.35, 1, 0.9, 1, 10);
  b.sfera('bianco', 0.62, -1.2, 11.45, -1.35, 1, 0.9, 1, 10);

  // Vetrate continue scure e lucide su tutti e 3 i livelli (staccate 6 cm per zero z-fighting!)
  for (const s of [-1, 1]) {
    b.box('vetro', 25.0, 1.45, 0.10, -3.5, 4.62, s * 3.68);
    b.box('vetro', 19.5, 1.35, 0.10, -2.5, 7.22, s * 3.08);
    // Finestrature cabine sullo scafo blu
    b.box('vetro', 16.5, 0.72, 0.10, -1.5, 2.05, s * 4.34);
  }
  // Parabrezza plancia di comando + salone prua
  b.loftX('vetro', [
    { x: +7.8, y0: 6.55, y1: 8.22, hw: 2.82, pTop: 4.0, pBot: 4.8, topScale: 0.90 },
    { x: +11.1, y0: 6.55, y1: 7.98, hw: 2.38, pTop: 3.6, pBot: 4.2, topScale: 0.88 },
    { x: +12.1, y0: 6.50, y1: 6.95, hw: 1.92, pTop: 3.2, pBot: 3.8, topScale: 0.92 },
  ], seg(q, 14, 10, 6), false, true);

  // Ringhiere perimetrali su tutti i ponti calpestabili
  if (d >= 1) {
    for (const s of [-1, 1]) {
      b.ringhiera('bianco', [[9.5, 3.60, s * 3.80], [15.5, 3.98, s * 2.80], [21.2, 4.36, s * 0.65]], 0.95);
      b.ringhiera('bianco', [[-21.8, 3.12, s * 3.95], [-16.5, 3.20, s * 4.05]], 0.95);
      b.ringhiera('bianco', [[-17.8, 5.98, s * 3.20], [-12.5, 5.98, s * 3.20]], 0.95);
      b.ringhiera('bianco', [[-12.4, 8.45, s * 2.52], [7.2, 8.45, s * 2.52]], 0.95);
    }
  }
  // Assi portaelica e cavalletti collegati allo scafo (niente eliche sospese!)
  for (const s of [-1, 1]) {
    b.cyl('bianco', 0.13, 0.13, 4.4, 6, -18.2, -1.42, s * 2.15, 0, 0, Math.PI / 2 + 0.16);
    b.box('bianco', 0.42, 1.35, 0.20, -19.9, -1.15, s * 2.15);
  }
  b.build(g); // 5 mesh statiche in alta/media (scafo_blu, teak, bianco, acqua_piscina, vetro), 2 in leggera!

  g.add(creaElicaNautica(-20.2, -1.75, 0.85, q, 2.15));
  if (d >= 1) g.add(creaTimone(-21.8, -1.75, 0.78, 1.35, q, 2.15));
  g.add(creaRadar(-1.5, 12.85, 2.45, q));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 6. BARCA_VELA — Barca a vela da crociera con deriva, albero e vele gonfie (12.5 m)
// ============================================================================
function creaBarcaVela(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'scafo_bianco');
  const hs = seg(q, 7, 5, 3);

  const hull = [
    { x: -6.20, yKeel: -0.20, yChine: +0.18, yDeck: 1.18, wChine: 1.32, wDeck: 1.56 },
    { x: -2.80, yKeel: -0.52, yChine: -0.04, yDeck: 1.24, wChine: 1.72, wDeck: 1.90 },
    { x: +0.80, yKeel: -0.58, yChine: -0.06, yDeck: 1.30, wChine: 1.74, wDeck: 1.92 },
    { x: +3.80, yKeel: -0.44, yChine: +0.04, yDeck: 1.42, wChine: 1.12, wDeck: 1.38 },
    { x: +5.40, yKeel: -0.15, yChine: +0.32, yDeck: 1.54, wChine: 0.42, wDeck: 0.58 },
    { x: +6.30, yKeel: +0.32, yChine: +0.85, yDeck: 1.62, wChine: 0.02, wDeck: 0.04 },
  ];
  b.hullX('scafo_bianco', hull, hs, true, true);
  b.deckX('teak', hull, 0.015, 0.10);

  // Chiglia a pinna con bulbo in piombo sotto zero (fino a y = -2.00 m!)
  b.box('scuro', 1.65, 1.45, 0.20, 0.25, -1.18, 0, 0, 0, -0.16);
  b.sfera('scuro', 0.26, 0.10, -1.85, 0, 4.8, 0.85, 0.85, 10);

  // Tuga ribassata bianca con finestrature scure lucide + panche pozzetto
  b.loftX('bianco', [
    { x: -2.4, y0: 1.22, y1: 1.82, hw: 1.25, pTop: 3.8, pBot: 5.0, topScale: 0.86 },
    { x: +1.8, y0: 1.28, y1: 1.84, hw: 1.22, pTop: 3.8, pBot: 5.0, topScale: 0.86 },
    { x: +3.6, y0: 1.36, y1: 1.56, hw: 0.88, pTop: 3.0, pBot: 4.0, topScale: 0.90 },
  ], seg(q, 14, 10, 6), true, true);
  for (const s of [-1, 1]) {
    b.box('vetro', 3.9, 0.32, 0.06, -0.15, 1.58, s * 1.24);
    b.box('teak', 2.8, 0.28, 0.55, -4.3, 1.32, s * 1.25); // panche pozzetto
  }
  // Colonnina ruota timone nel pozzetto
  b.cyl('bianco', 0.07, 0.09, 0.85, 8, -4.75, 1.62, 0);
  if (d >= 1) {
    b.push(-4.85, 1.92, 0, 0, Math.PI / 2, 0);
    b.add(new THREE.TorusGeometry(0.42, 0.025, 6, 16), 'bianco');
    b.pop();
  }

  // Albero bianco laccato (alto 14.8 m!), crocette, boma e ringhiere (6 mesh statiche + 2 mobili = 8!)
  b.cyl('bianco', 0.085, 0.12, 13.5, 10, 0.85, 8.25, 0);
  b.cyl('bianco', 0.065, 0.075, 4.85, 8, -1.55, 2.75, 0, 0, 0, Math.PI / 2);
  if (d >= 1) {
    b.cyl('bianco', 0.03, 0.03, 2.8, 6, 0.85, 7.6, 0, 0, Math.PI / 2, 0);
    b.cyl('bianco', 0.025, 0.025, 1.9, 6, 0.85, 11.2, 0, 0, Math.PI / 2, 0);
    for (const s of [-1, 1]) {
      b.ringhiera('bianco', [[-5.8, 1.20, s * 1.48], [-1.0, 1.26, s * 1.84], [3.8, 1.42, s * 1.30], [6.0, 1.60, s * 0.25]], 0.62);
    }
  }

  // Randa e fiocco gonfi scolpiti 3D!
  const su = seg(q, 6, 5, 3), sv = seg(q, 8, 6, 4);
  b.add(makeSailGeo([0.75, 14.65, 0], [0.72, 2.85, 0], [-3.85, 2.85, 0.45], 0.68, su, sv), 'vela');
  b.add(makeSailGeo([0.92, 14.45, 0], [6.15, 1.68, 0], [1.45, 2.15, 0.55], 0.58, su, sv), 'vela');
  b.build(g); // 6 mesh statiche in alta/media (scafo_bianco, teak, scuro, bianco, vetro, vela), 2 in leggera!

  g.add(creaElicaNautica(-3.6, -0.78, 0.26, q));
  g.add(creaTimone(-5.35, -0.78, 0.58, 1.25, q));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 7. CATAMARANO — Catamarano a vela da crociera di lusso (14.0 m)
// ============================================================================
function creaCatamarano(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'scafo_bianco');
  const hs = seg(q, 6, 4, 3);

  // Due scafi affilati gemelli (z = ±2.75 m)
  for (const s of [-1, 1]) {
    const zOff = s * 2.75;
    const hull = [
      { x: -7.00, yKeel: -0.90, yChine: -0.05, yDeck: 1.55, wChine: 0.72, wDeck: 0.85, zOff },
      { x: -2.00, yKeel: -1.02, yChine: -0.08, yDeck: 1.62, wChine: 0.82, wDeck: 0.94, zOff },
      { x: +3.00, yKeel: -0.95, yChine: -0.04, yDeck: 1.72, wChine: 0.68, wDeck: 0.82, zOff },
      { x: +6.00, yKeel: -0.55, yChine: +0.20, yDeck: 1.82, wChine: 0.28, wDeck: 0.36, zOff },
      { x: +7.05, yKeel: +0.10, yChine: +0.85, yDeck: 1.90, wChine: 0.02, wDeck: 0.04, zOff },
    ];
    b.hullX('scafo_bianco', hull, hs, true, true);
    b.deckX('teak', hull, 0.015, 0.06);
    // Oblò laterali sugli scafi
    b.box('vetro', 5.2, 0.34, 0.08, -0.4, 0.92, zOff + s * 0.91);
  }

  // Ponte centrale calpestabile (bridgedeck) in teak + rete trampolino anteriore scura
  b.box('teak', 8.4, 0.24, 5.2, -1.8, 1.58, 0);
  b.box('scuro', 3.4, 0.06, 4.6, 4.0, 1.66, 0); // trampolino di prua
  b.box('bianco', 0.28, 0.20, 5.6, 5.85, 1.76, 0); // traversa di prua

  // Salone panoramico centrale a 360° con tetto piano flybridge calpestabile
  b.box('bianco', 5.4, 0.26, 4.8, -0.4, 3.22, 0); // tetto flybridge
  b.box('teak', 4.6, 0.08, 4.2, -0.4, 3.36, 0);
  b.box('vetro', 5.0, 1.48, 4.5, -0.4, 2.42, 0);  // vetrata continua salone!
  // Montanti inclinati bianchi della cabina
  for (const sx of [-2.85, 2.05]) {
    for (const sz of [-2.22, 2.22]) b.box('bianco', 0.24, 1.55, 0.24, sx, 2.42, sz);
  }
  // Posto guida centrato ed elegante sul flybridge con parabrezza + assi eliche collegati agli scafi
  b.box('bianco', 0.78, 0.72, 1.35, -2.15, 3.72, 0);
  b.box('vetro', 0.10, 0.36, 1.24, -1.78, 4.18, 0, 0, 0, -0.35);
  for (const s of [-1, 1]) {
    b.cyl('scuro', 0.055, 0.055, 1.85, 6, -4.95, -0.64, s * 2.75, 0, 0, Math.PI / 2 + 0.18);
    b.box('scuro', 0.18, 0.62, 0.10, -5.65, -0.50, s * 2.75);
  }

  // Albero, boma e vele gonfie da catamarano (randa a testa quadra + fiocco)
  b.cyl('bianco', 0.11, 0.14, 13.8, 8, 2.25, 8.65, 0);
  b.cyl('bianco', 0.075, 0.085, 5.6, 8, -0.55, 3.85, 0, 0, 0, Math.PI / 2);
  const su = seg(q, 6, 5, 3), sv = seg(q, 8, 6, 4);
  b.add(makeSailGeo([2.05, 15.1, 0], [2.15, 3.95, 0], [-3.2, 3.95, 0.55], 0.75, su, sv), 'vela');
  b.add(makeSailGeo([2.35, 14.8, 0], [5.85, 1.85, 0], [2.55, 2.65, 0.65], 0.55, su, sv), 'vela');

  if (d >= 1) {
    for (const s of [-1, 1]) {
      b.ringhiera('bianco', [[-6.6, 1.58, s * 3.55], [0.0, 1.66, s * 3.65], [6.2, 1.84, s * 3.05]], 0.72);
    }
  }
  b.build(g); // 6 mesh statiche (scafo_bianco, teak, scuro, bianco, vetro, vela), 2 in leggera!

  g.add(creaElicaNautica(-5.8, -0.78, 0.30, q, 2.75));
  g.add(creaTimone(-6.6, -0.78, 0.42, 0.85, q, 2.75));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 8. PESCHERECCIO — Peschereccio mediterraneo con ponte lavoro e arco reti (14.5 m)
// ============================================================================
function creaPeschereccio(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'scafo_blu');
  const hs = seg(q, 7, 5, 3);

  const hull = [
    { x: -7.25, yKeel: -1.15, yChine: -0.10, yDeck: 1.55, wChine: 1.85, wDeck: 2.15 },
    { x: -2.50, yKeel: -1.35, yChine: -0.16, yDeck: 1.62, wChine: 2.15, wDeck: 2.30 },
    { x: +2.80, yKeel: -1.30, yChine: -0.12, yDeck: 1.88, wChine: 2.02, wDeck: 2.22 },
    { x: +5.40, yKeel: -0.85, yChine: +0.18, yDeck: 2.28, wChine: 1.25, wDeck: 1.55 },
    { x: +7.25, yKeel: +0.20, yChine: +1.15, yDeck: 2.65, wChine: 0.05, wDeck: 0.08 },
  ];
  b.hullX('scafo_blu', hull, hs, true, true);
  // Ponte calpestabile piano in teak + impavesata perimetrale blu
  b.deckX('teak', hull, 0.02, 0.14);

  // Timoneria classica bianca con finestre inclinate in avanti (stile peschereccio vero!)
  b.loftX('bianco', [
    { x: -2.4, y0: 1.62, y1: 3.72, hw: 1.48, pTop: 5.5, pBot: 6.0, topScale: 0.94 },
    { x: +0.8, y0: 1.72, y1: 3.78, hw: 1.48, pTop: 5.5, pBot: 6.0, topScale: 0.94 },
    { x: +1.2, y0: 1.76, y1: 3.84, hw: 1.44, pTop: 5.0, pBot: 5.5, topScale: 0.96 },
  ], seg(q, 14, 10, 6), true, true);
  // Tetto sporgente plancia + finestre scure tutt'attorno
  b.box('bianco', 3.95, 0.16, 3.20, -0.55, 3.84, 0);
  b.box('vetro', 0.10, 0.86, 2.52, 1.22, 3.12, 0, 0, 0, 0.14);
  for (const s of [-1, 1]) b.box('vetro', 2.45, 0.82, 0.08, -0.65, 3.12, s * 1.50);

  // Fumaiolo dietro la timoneria + albero maestro + arco a portale (gantry) a poppa per le reti!
  b.cyl('scuro', 0.24, 0.28, 1.55, 8, -2.15, 4.45, 0);
  b.cyl('bianco', 0.10, 0.13, 3.2, 8, 0.35, 5.45, 0);
  // Portale a U a poppa per salpare le reti
  for (const s of [-1, 1]) {
    b.cyl('bianco', 0.10, 0.12, 3.45, 8, -6.25, 3.20, s * 1.95, 0, 0, -0.22);
    // Cassette del pesce sul ponte di lavoro + parabordi gomma neri sui fianchi
    if (d >= 1) {
      b.box('bianco', 0.72, 0.34, 0.52, -4.4, 1.78, s * 1.25);
      b.cyl('scuro', 0.16, 0.16, 0.48, 8, -3.5, 1.15, s * 2.28, 0, 0, 0);
      b.cyl('scuro', 0.16, 0.16, 0.48, 8, +0.5, 1.25, s * 2.30, 0, 0, 0);
    }
  }
  b.cyl('bianco', 0.10, 0.10, 4.05, 8, -6.62, 4.86, 0, 0, Math.PI / 2, 0);
  // Verricello salpareti + rotolo rete sul ponte di poppa
  b.cyl('scuro', 0.42, 0.42, 2.25, 10, -3.45, 2.15, 0, 0, Math.PI / 2, 0);
  b.build(g); // 5 mesh statiche in alta/media (scafo_blu, teak, bianco, vetro, scuro), 2 in leggera!

  g.add(creaElicaNautica(-6.45, -0.88, 0.52, q));
  if (d >= 1) g.add(creaTimone(-7.05, -0.88, 0.54, 0.92, q));
  g.add(creaRadar(0.35, 7.08, 1.25, q));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 9. TRAGHETTO_AUTO — Traghetto Ro-Ro 48 m con GARAGE VUOTO e PORTELLONE separato!
// ============================================================================
function creaTraghettoAuto(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'scafo_traghetto');
  const hs = seg(q, 8, 6, 3);

  // 1) SCAFO INFERIORE (sotto il ponte garage: yKeel = -2.10 .. yDeck = 1.65)
  const hull = [
    { x: -24.0, yKeel: -1.85, yChine: -0.15, yDeck: 1.65, wChine: 5.20, wDeck: 5.95 },
    { x: -16.0, yKeel: -2.10, yChine: -0.20, yDeck: 1.65, wChine: 5.85, wDeck: 6.20 },
    { x: +14.0, yKeel: -2.10, yChine: -0.20, yDeck: 1.65, wChine: 5.85, wDeck: 6.20 },
    { x: +20.0, yKeel: -1.45, yChine: +0.05, yDeck: 1.65, wChine: 4.45, wDeck: 5.20 },
    { x: +23.2, yKeel: -0.25, yChine: +0.65, yDeck: 1.65, wChine: 3.10, wDeck: 3.85 },
  ];
  b.hullX('scafo_traghetto', hull, hs, true, true);

  // 2) PONTE GARAGE AUTO PIANO E CALPESTABILE A y = 1.65 m (completamente VUOTO all'interno!)
  b.deckX('garage', hull, 0.02, 0.10, 1.65);

  // 3) MURATE LATERALI DEL GARAGE (lasciano un tunnel vuoto largo 10.2 m, alto 4.4 m, lungo 43 m!)
  for (const s of [-1, 1]) {
    // Fiancata laterale blu-traghetto da y = 1.65 a y = 6.05
    b.box('scafo_traghetto', 38.0, 4.40, 0.85, -1.5, 3.85, s * 5.72);
    // Raccordo curvo/obliquo verso l'apertura di prua (lascia luce libera larga 6.8 m per il portellone!)
    b.box('scafo_traghetto', 5.8, 4.40, 0.85, 20.1, 3.85, s * 4.65, s * 0.36, 0, 0);
    // Paratia posteriore laterale (lascia eventuale passaggio/vetrata)
    b.box('scafo_traghetto', 1.2, 4.40, 2.20, -22.2, 3.85, s * 4.75);
  }
  // Chiusura posteriore del garage a poppa (x = -23.0)
  b.box('scafo_traghetto', 0.65, 4.40, 8.20, -23.0, 3.85, 0);

  // 4) PONTI PASSEGGERI SOPRA IL GARAGE (y = 6.05 .. 13.5 m)
  b.box('bianco', 45.2, 0.42, 12.2, -0.6, 6.26, 0);
  // Ponte passeggiata e ponte sole con pavimentazione antiscivolo (4 mesh statiche + 4 mobili = 8!)
  b.box('garage', 11.5, 0.08, 11.4, -17.0, 6.50, 0);
  b.box('bianco', 31.5, 2.90, 10.4, 2.8, 7.90, 0);
  b.box('garage', 29.0, 0.10, 10.0, 2.5, 9.40, 0);

  // Plancia di comando panoramica rialzata a prua (y = 9.45 .. 11.85) con alette laterali di manovra!
  b.box('bianco', 7.8, 2.35, 10.2, 13.5, 10.62, 0);
  b.box('bianco', 3.4, 1.35, 13.2, 14.8, 10.75, 0);
  b.box('bianco', 8.4, 0.24, 10.8, 13.6, 11.86, 0);

  for (const s of [-1, 1]) {
    b.box('scafo_traghetto', 3.2, 3.1, 1.55, -6.5, 10.95, s * 2.65, 0, 0, 0.18);
    b.box('bianco', 3.25, 0.55, 1.60, -6.7, 12.05, s * 2.65, 0, 0, 0.18);
  }
  b.cyl('bianco', 0.22, 0.30, 2.8, 8, 13.2, 13.25, 0);

  for (const s of [-1, 1]) {
    b.box('vetro', 28.5, 1.45, 0.10, 2.8, 8.05, s * 5.24);
    b.box('vetro', 6.4, 1.25, 0.10, 13.5, 10.85, s * 5.14);
  }
  b.box('vetro', 0.12, 1.32, 12.4, 16.56, 10.85, 0, 0, 0, 0.12);
  b.box('vetro', 0.12, 1.42, 9.2, 18.60, 8.05, 0);

  if (d >= 1) {
    for (const s of [-1, 1]) {
      b.ringhiera('bianco', [[-22.6, 6.50, s * 5.65], [-12.2, 6.50, s * 5.65]], 1.05);
      b.ringhiera('bianco', [[-11.8, 9.44, s * 4.95], [9.2, 9.44, s * 4.95]], 1.05);
    }
  }
  // Assi portaelica e cavalletti collegati allo scafo del traghetto (niente eliche sospese!)
  for (const s of [-1, 1]) {
    b.cyl('scafo_traghetto', 0.18, 0.18, 5.2, 6, -19.8, -1.25, s * 2.8, 0, 0, Math.PI / 2 + 0.14);
    b.box('scafo_traghetto', 0.55, 1.55, 0.28, -21.9, -0.95, s * 2.8);
  }
  b.build(g); // 4 mesh statiche in alta/media (scafo_traghetto, garage, bianco, vetro), 2 in leggera!

  // PORTELLONE DI PRUA SEPARATO (perno sulla cerniera inferiore a y = 1.65 m -> si abbassa sul molo!)
  const portellone = new THREE.Group();
  portellone.name = 'portellone';
  portellone.position.set(22.45, 1.65, 0);
  const pb = new Builder(q);
  pb.box('scafo_traghetto', 0.28, 4.35, 6.85, 0, 2.18, 0);
  if (d >= 1) {
    for (const sz of [-2.4, -0.8, 0.8, 2.4]) pb.box('scafo_traghetto', 0.14, 4.15, 0.16, -0.18, 2.15, sz);
  }
  pb.build(portellone);
  g.add(portellone);

  g.add(creaElicaNautica(-22.2, -1.55, 1.05, q, 2.8));
  if (d >= 1) {
    g.add(creaTimone(-23.6, -1.55, 0.95, 1.55, q, 2.8));
    g.add(creaRadar(13.2, 14.68, 2.6, q));
  }
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 10. ALISCAFO — Aliscafo passeggeri veloce con ali portanti immerse (26.0 m)
// ============================================================================
function creaAliscafo(q = 'media') {
  const d = det(q);
  const g = new THREE.Group();
  const b = new Builder(q, 'scafo_bianco');
  const hs = seg(q, 7, 5, 3);

  const hull = [
    { x: -13.0, yKeel: -0.75, yChine: -0.05, yDeck: 1.85, wChine: 2.25, wDeck: 2.55 },
    { x:  -4.0, yKeel: -0.88, yChine: -0.08, yDeck: 1.98, wChine: 2.52, wDeck: 2.80 },
    { x:  +5.0, yKeel: -0.82, yChine: -0.02, yDeck: 2.18, wChine: 2.20, wDeck: 2.55 },
    { x: +10.2, yKeel: -0.45, yChine: +0.25, yDeck: 2.38, wChine: 1.05, wDeck: 1.42 },
    { x: +13.0, yKeel: +0.35, yChine: +1.15, yDeck: 2.55, wChine: 0.04, wDeck: 0.06 },
  ];
  b.hullX('scafo_bianco', hull, hs, true, true);
  b.deckX('bianco', hull, 0.015, 0.14);

  // Sovrastruttura affusolata ad alta velocità (rosso/bianco) + cabina piloti rialzata a prua
  b.loftX('bianco', [
    { x: -10.8, y0: 1.82, y1: 3.65, hw: 2.32, pTop: 4.2, pBot: 5.5, topScale: 0.88 },
    { x:  +4.5, y0: 2.08, y1: 3.78, hw: 2.32, pTop: 4.2, pBot: 5.5, topScale: 0.88 },
    { x:  +8.2, y0: 2.22, y1: 3.25, hw: 1.72, pTop: 3.4, pBot: 4.5, topScale: 0.86 },
    { x:  +9.8, y0: 2.32, y1: 2.65, hw: 1.15, pTop: 2.8, pBot: 3.8, topScale: 0.90 },
  ], seg(q, 16, 12, 6), true, true);
  // Cupola plancia di guida rialzata ("gobba" tipica degli aliscafi!)
  b.loftX('rosso', [
    { x: +1.5, y0: 3.60, y1: 4.55, hw: 1.45, pTop: 3.5, pBot: 4.5, topScale: 0.84 },
    { x: +5.2, y0: 3.62, y1: 4.65, hw: 1.45, pTop: 3.5, pBot: 4.5, topScale: 0.84 },
    { x: +7.2, y0: 3.30, y1: 3.85, hw: 1.15, pTop: 3.0, pBot: 4.0, topScale: 0.88 },
  ], seg(q, 14, 10, 6), true, true);

  // Lunghe vetrate panoramiche passeggeri + parabrezza plancia portato +12 cm avanti (ZERO seghettature!)
  for (const s of [-1, 1]) b.box('vetro', 15.2, 0.92, 0.08, -2.6, 2.92, s * 2.30);
  b.loftX('vetro', [
    { x: +5.25, y0: 3.85, y1: 4.66, hw: 1.32, pTop: 3.4, pBot: 4.2, topScale: 0.85 },
    { x: +6.35, y0: 3.70, y1: 4.34, hw: 1.24, pTop: 3.2, pBot: 4.0, topScale: 0.86 },
    { x: +7.28, y0: 3.50, y1: 3.92, hw: 1.12, pTop: 3.0, pBot: 3.8, topScale: 0.88 },
  ], seg(q, 12, 8, 6), false, true);

  // ALI PORTANTI IMMERSE (HYDROFOILS) ANTERIORE E POSTERIORE (caratteristica iconica dell'aliscafo!)
  for (const fx of [5.4, -9.8]) {
    // Ala principale sommersa a V aperta fino a y = -2.35 m
    b.box('scuro', 1.15, 0.14, 6.20, fx, -2.28, 0);
    for (const s of [-1, 1]) {
      // Montanti laterali inclinati che uniscono le ali allo scafo
      b.box('scuro', 0.95, 2.75, 0.16, fx, -1.05, s * 2.45, 0, s * 0.28, 0);
      // Montante centrale / alette intermedie
      if (d >= 1) b.box('scuro', 0.82, 1.85, 0.14, fx, -1.45, s * 1.15);
    }
  }
  // Alberino radar sul tetto plancia
  b.cyl('bianco', 0.09, 0.12, 1.45, 8, 3.6, 5.25, 0);
  b.build(g); // 5 mesh statiche (scafo_bianco, bianco, rosso, vetro, scuro), 2 in leggera!

  g.add(creaElicaNautica(-11.8, -1.95, 0.56, q, 1.25));
  if (d >= 1) g.add(creaTimone(-12.6, -1.75, 0.52, 1.05, q, 1.25));
  g.add(creaRadar(3.6, 5.98, 1.55, q));
  return g; // Totale: 8 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// 11. MOTO_ACQUA — Moto d'acqua / jet ski sportiva (3.2 m)
// ============================================================================
function creaMotoAcqua(q = 'media') {
  const g = new THREE.Group();
  const b = new Builder(q, 'scafo_rosso');
  const hs = seg(q, 6, 4, 3);

  const hull = [
    { x: -1.60, yKeel: -0.24, yChine: -0.02, yDeck: 0.44, wChine: 0.50, wDeck: 0.56 },
    { x: -0.20, yKeel: -0.27, yChine: -0.02, yDeck: 0.50, wChine: 0.55, wDeck: 0.61 },
    { x: +0.95, yKeel: -0.18, yChine: +0.06, yDeck: 0.62, wChine: 0.36, wDeck: 0.44 },
    { x: +1.62, yKeel: +0.10, yChine: +0.34, yDeck: 0.66, wChine: 0.03, wDeck: 0.05 },
  ];
  b.hullX('scafo_rosso', hull, hs, true, true);
  // Ponte calpestabile antiscivolo posteriore scuro
  b.deckX('scuro', hull, 0.015, 0.06);

  // Carena superiore sportiva bianca + cupolino strumenti + manubrio + sella ergonomica nera
  b.loftX('bianco', [
    { x: -1.15, y0: 0.44, y1: 0.72, hw: 0.34, pTop: 3.0, pBot: 4.0, topScale: 0.78 },
    { x: +0.25, y0: 0.48, y1: 0.96, hw: 0.38, pTop: 2.6, pBot: 4.0, topScale: 0.74 },
    { x: +1.05, y0: 0.56, y1: 0.78, hw: 0.34, pTop: 2.4, pBot: 3.5, topScale: 0.80 },
    { x: +1.50, y0: 0.62, y1: 0.68, hw: 0.14, pTop: 2.0, pBot: 2.5, topScale: 0.86 },
  ], seg(q, 14, 10, 6), true, true);

  b.box('scuro', 1.15, 0.18, 0.36, -0.58, 0.72, 0, 0, 0, -0.05); // sella
  b.box('vetro', 0.28, 0.18, 0.34, 0.42, 0.94, 0, 0, 0, -0.45);  // piccolo cupolino fumé
  b.cyl('scuro', 0.025, 0.025, 0.68, 8, 0.24, 0.96, 0, 0, Math.PI / 2, 0); // manubrio
  b.build(g); // 4 mesh statiche in alta/media, 2 in leggera!

  g.add(creaElicaNautica(-1.58, -0.06, 0.12, q));
  g.add(creaTimone(-1.68, -0.06, 0.14, 0.16, q));
  return g; // Totale: 6 mesh in alta/media, 4 in leggera!
}

// ============================================================================
// ESPORTAZIONE MODELLI (11 barche con campo posto: [x, y, z])
// ============================================================================
export const MODELLI = {
  motoscafo:          { crea: creaMotoscafo,          lunghezza:  7.2, larghezza:  2.36, altezza:  2.20, posto: [ -0.35,  1.25, 0.46] },
  motoscafo_sportivo: { crea: creaMotoscafoSportivo,  lunghezza:  9.9, larghezza:  2.65, altezza:  2.65, posto: [ -0.95,  1.32, 0.50] },
  gommone:            { crea: creaGommone,            lunghezza:  5.9, larghezza:  2.36, altezza:  2.08, posto: [ -0.68,  0.96, 0.00] },
  yacht_20m:          { crea: creaYacht20m,           lunghezza: 21.3, larghezza:  5.40, altezza:  7.45, posto: [  0.70,  4.35, 0.00] },
  yacht_45m:          { crea: creaYacht45m,           lunghezza: 46.8, larghezza:  8.80, altezza: 15.60, posto: [  8.80,  6.85, 0.00] },
  barca_vela:         { crea: creaBarcaVela,          lunghezza: 12.5, larghezza:  3.85, altezza: 16.95, posto: [ -4.40,  1.45, 0.00] },
  catamarano:         { crea: creaCatamarano,         lunghezza: 14.1, larghezza:  7.38, altezza: 16.40, posto: [ -2.15,  3.75, 0.00] },
  peschereccio:       { crea: creaPeschereccio,       lunghezza: 14.5, larghezza:  4.62, altezza:  8.75, posto: [ -0.65,  2.55, 0.00] },
  traghetto_auto:     { crea: creaTraghettoAuto,      lunghezza: 47.6, larghezza: 13.20, altezza: 17.20, posto: [ 14.20, 10.15, 0.00] },
  aliscafo:           { crea: creaAliscafo,           lunghezza: 26.0, larghezza:  6.20, altezza:  8.65, posto: [  5.20,  3.95, 0.00] },
  moto_acqua:         { crea: creaMotoAcqua,          lunghezza:  3.3, larghezza:  1.22, altezza:  1.40, posto: [ -0.58,  0.86, 0.00] },
};
