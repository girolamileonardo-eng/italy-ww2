// Edifici per Boniland, Oliland e Santoria — La Rossa dei Borghi (contributi/gemini)
// 27 modelli originali ad alto dettaglio (max 5 materiali condivisi, mappe colore + rugosità, AO vertexColors):
//   BONILAND (8): boniland_grattacielo_vetro, boniland_grattacielo_gradoni, boniland_grattacielo_torsione,
//     boniland_grattacielo_terrazze, boniland_uffici_a, boniland_uffici_b, boniland_centro_commerciale, boniland_fermata_coperta
//   OLILAND (8): oliland_palazzo_a, oliland_palazzo_b, oliland_palazzo_c, oliland_palazzo_d,
//     oliland_villetta_a, oliland_villetta_b, oliland_scuola, oliland_supermercato
//   SANTORIA (11): santoria_albergo_a, santoria_albergo_b, santoria_casa_bianca, santoria_casa_azzurra,
//     santoria_casa_pesca, santoria_casa_gialla, santoria_chiesetta, santoria_faro,
//     santoria_ristorante_mare, santoria_stabilimento, santoria_capanno_pescatori
// Metri, Y verso l'alto, base a y = 0, centro x = 0 / z = 0, fronte +Z.
// Niente luci Three.js, niente timer, niente marchi o edifici reali copiati.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DET = { alta: 2, media: 1, leggera: 0 };
const det = q => (q in DET ? DET[q] : 1);
const seg = (q, a, m, l) => (q === 'alta' ? a : q === 'leggera' ? l : m);

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function texCanvas(w, h, draw, isLinear = false) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = isLinear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function patina(g, x0, y0, w, h, seed, alpha = 0.055, count = 340) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    g.fillStyle = r() > 0.45
      ? `rgba(34,28,22,${(r() * alpha).toFixed(3)})`
      : `rgba(255,250,242,${(r() * alpha * 0.72).toFixed(3)})`;
    g.fillRect(x0 + r() * w, y0 + r() * h, 1.5 + r() * 6.5, 1.5 + r() * 6.5);
  }
  const gb = g.createLinearGradient(0, y0 + h * 0.78, 0, y0 + h);
  gb.addColorStop(0, 'rgba(26,22,18,0)');
  gb.addColorStop(1, `rgba(26,22,18,${(alpha * 2.4).toFixed(3)})`);
  g.fillStyle = gb; g.fillRect(x0, y0 + h * 0.78, w, h * 0.22);
}

// ============================================================================
// 5 MATERIALI CONDIVISI PER TUTTI I 27 EDIFICI (CON ROUGHNESSMAP + VERTEXCOLORS!)
// ============================================================================
const TEX = {
  // 1) Murature, intonaci tintabili, pietra/travertino, tegole coppi, legno rustico (1024x1024)
  muro: texCanvas(1024, 1024, (g) => {
    const r = rng(701);
    // Q_TL: Intonaco neutro chiaro con grana e velature (tintabile in bianco, ocra, pesca, azzurro, giallo, terracotta!)
    g.fillStyle = '#ece6dc'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 8) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(65,55,45,0.045)';
      g.fillRect(0, y, 512, 4 + r() * 5);
    }
    patina(g, 0, 0, 512, 512, 702, 0.05, 420);

    // Q_TR: Pietra / cemento architettonico a conci con fughe
    g.fillStyle = '#cbc5ba'; g.fillRect(512, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      const sh = Math.round((r() - 0.5) * 14);
      g.fillStyle = `rgb(${202 + sh},${196 + sh},${185 + sh})`;
      g.fillRect(512, y + 2, 512, 60);
      g.fillStyle = 'rgba(62,56,48,0.42)'; g.fillRect(512, y, 512, 2.5);
      const off = (Math.floor(y / 64) % 2) * 128;
      for (let x = 512 + off; x < 1024; x += 256) g.fillRect(x, y, 2.5, 64);
    }
    patina(g, 512, 0, 512, 512, 703, 0.045, 280);

    // Q_BL: Tetto in coppi mediterranei in cotto con variazioni cromatiche
    g.fillStyle = '#a85336'; g.fillRect(0, 512, 512, 512);
    for (let row = 0; row < 16; row++) {
      const py = 512 + row * 32;
      for (let col = 0; col < 16; col++) {
        const px = col * 32, sh = Math.round((r() - 0.5) * 28);
        g.fillStyle = `rgb(${168 + sh},${84 + Math.round(sh * 0.5)},${54 + Math.round(sh * 0.4)})`;
        g.fillRect(px + 2, py + 2, 28, 28);
        g.fillStyle = 'rgba(30,14,8,0.34)'; g.fillRect(px, py + 28, 32, 4); g.fillRect(px, py, 3, 32);
      }
    }
    patina(g, 0, 512, 512, 512, 704, 0.055, 260);

    // Q_BR: Legno tavole naturali / passerelle / capanno pescatori / persiane
    g.fillStyle = '#8d6440'; g.fillRect(512, 512, 512, 512);
    for (let i = 0; i < 16; i++) {
      const sh = Math.round((r() - 0.5) * 22);
      g.fillStyle = `rgb(${140 + sh},${100 + Math.round(sh * 0.7)},${64 + Math.round(sh * 0.5)})`;
      g.fillRect(512, 512 + i * 32 + 2, 512, 29);
      g.fillStyle = 'rgba(28,16,8,0.38)'; g.fillRect(512, 512 + i * 32, 512, 2.5);
    }
    patina(g, 512, 512, 512, 512, 705, 0.05, 240);
  }),

  muroRough: texCanvas(512, 512, (g) => {
    const r = rng(711);
    const fq = (x, y, b) => {
      g.fillStyle = `rgb(${b},${b},${b})`; g.fillRect(x, y, 256, 256);
      for (let i = 0; i < 200; i++) {
        const v = Math.max(40, Math.min(245, b + Math.round((r() - 0.5) * 34)));
        g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + r() * 248, y + r() * 248, 4 + r() * 10, 4 + r() * 8);
      }
    };
    fq(0, 0, 212); fq(256, 0, 185); fq(0, 256, 198); fq(256, 256, 172);
  }, true),

  // 2) Acciaio / alluminio / pannelli moderni / ringhiere (512x512)
  metallo: texCanvas(512, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, '#c8d0d8'); grd.addColorStop(0.5, '#b0b8c2'); grd.addColorStop(1, '#949ea8');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) { g.fillStyle = 'rgba(30,36,44,0.30)'; g.fillRect(0, y, w, 2); }
    for (let x = 0; x < w; x += 128) { g.fillStyle = 'rgba(30,36,44,0.22)'; g.fillRect(x, 0, 2, h); }
    patina(g, 0, 0, w, h, 721, 0.04, 220);
  }),
  metalloRough: texCanvas(512, 512, (g, w, h) => {
    g.fillStyle = 'rgb(88,88,88)'; g.fillRect(0, 0, w, h);
    const r = rng(722);
    for (let y = 0; y < h; y += 4) { const v = 72 + Math.round(r() * 44); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, w, 3); }
  }, true),

  // 3) Vetro facciate continue grattacieli e finestre con interni accennati e riflesso cielo (512x512)
  vetro: texCanvas(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, '#78a6c4'); gr.addColorStop(0.45, '#4b7898'); gr.addColorStop(1, '#2a4c68');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const r = rng(731);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const px = col * 128, py = row * 128;
        // Leggera variazione di tenda/interno dietro al vetro (realismo!)
        g.fillStyle = r() > 0.65 ? 'rgba(255,244,210,0.16)' : 'rgba(12,24,36,0.20)';
        g.fillRect(px + 8, py + 8, 112, 112);
        // Riflesso diagonale cielo
        g.fillStyle = 'rgba(255,255,255,0.12)';
        g.beginPath(); g.moveTo(px + 8, py + 8); g.lineTo(px + 72, py + 8); g.lineTo(px + 8, py + 72); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(28,36,44,0.82)'; g.lineWidth = 8; g.strokeRect(px + 4, py + 4, 120, 120);
      }
    }
  }),

  // 4) Tessuti/tende a righe, fogliame verde, persiane, sabbia/asfalto/molo, panni e dettagli (1024x1024)
  dettagli: texCanvas(1024, 1024, (g) => {
    const r = rng(741);
    // Q_TL: Tenda da sole / ombrellone a righe bianche e colorate (tintabile!)
    for (let x = 0; x < 512; x += 64) {
      g.fillStyle = (x / 64) % 2 === 0 ? '#f4f0e8' : '#b8b2a8';
      g.fillRect(x, 0, 64, 512);
    }
    patina(g, 0, 0, 512, 512, 742, 0.04, 180);

    // Q_TR: Fogliame naturale piante/siepi/chiome alberi
    g.fillStyle = '#366838'; g.fillRect(512, 0, 512, 512);
    for (let i = 0; i < 650; i++) {
      const sh = Math.round((r() - 0.5) * 44);
      g.fillStyle = `rgb(${54 + sh},${106 + sh},${54 + Math.round(sh * 0.6)})`;
      g.fillRect(512 + r() * 504, r() * 504, 6 + r() * 14, 4 + r() * 10);
    }

    // Q_BL: Persiane a lamelle orizzontali (tintabili in verde, azzurro, legno!)
    g.fillStyle = '#d4d8dc'; g.fillRect(0, 512, 512, 512);
    for (let y = 516; y < 1020; y += 16) {
      g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(14, y, 484, 5);
      g.fillStyle = 'rgba(255,255,255,0.20)'; g.fillRect(14, y + 5, 484, 3);
    }
    g.strokeStyle = 'rgba(25,30,36,0.45)'; g.lineWidth = 14; g.strokeRect(7, 519, 498, 498);

    // Q_BR: Terreno giardino / lastricato / sabbia / asfalto vissuto (tintabile!)
    g.fillStyle = '#d8d4ca'; g.fillRect(512, 512, 512, 512);
    for (let i = 0; i < 600; i++) {
      const v = 195 + Math.round((r() - 0.5) * 45);
      g.fillStyle = `rgb(${v},${v - 2},${v - 6})`;
      g.fillRect(512 + r() * 506, 512 + r() * 506, 3 + r() * 9, 3 + r() * 8);
    }
  }),

  dettagliRough: texCanvas(512, 512, (g) => {
    g.fillStyle = 'rgb(205,205,205)'; g.fillRect(0, 0, 512, 512);
  }, true),

  // 5) Insegne commerciali/scuola/fermata + vetrine illuminate + faro (1024x512)
  luce: texCanvas(1024, 512, (g) => {
    const ban = (y, bg, brd, t1, t2) => {
      g.fillStyle = bg; g.fillRect(0, y, 512, 124);
      g.strokeStyle = brd; g.lineWidth = 7; g.strokeRect(6, y + 6, 500, 112);
      g.fillStyle = '#ffffff'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(t1, 256, y + 48);
      g.fillStyle = '#ffd55a'; g.font = 'bold 18px sans-serif';
      g.fillText(t2, 256, y + 88);
    };
    ban(0,   '#163252', '#e0b044', 'GALLERIA BONILAND', 'MODA  •  LIBRI  •  CAFFÈ  •  CINEMA');
    ban(128, '#1e5a38', '#f0c444', 'MERCATO OLILAND', 'FRESCHI  •  FORNO  •  ALIMENTARI');
    ban(256, '#1a3a5c', '#9cd2f4', 'RISTORANTE DEL MOLO', 'PESCE FRESCO  •  TERRAZZA SUL MARE');
    ban(384, '#243a4d', '#e8c45a', 'FERMATA LINEA 1', 'CENTRO  •  STAZIONE  •  AEROPORTO');
    // Lato destro: luce calda lampioni/vetrine/faro (x 512..1024, y 0..256) e vetrina negozi (y 256..512)
    const gr = g.createRadialGradient(768, 128, 12, 768, 128, 220);
    gr.addColorStop(0, '#fffef2'); gr.addColorStop(1, '#f4dfaa');
    g.fillStyle = gr; g.fillRect(512, 0, 512, 256);
    g.fillStyle = '#203244'; g.fillRect(512, 256, 512, 256);
    g.fillStyle = '#f6ecd2'; g.fillRect(532, 276, 472, 216);
    g.fillStyle = '#c8483c'; g.fillRect(560, 340, 100, 130);
    g.fillStyle = '#2c6c8e'; g.fillRect(700, 320, 120, 150);
    g.fillStyle = '#d49a38'; g.fillRect(860, 350, 110, 120);
  }),
};

const MATS = {
  muro:     new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.muro, roughnessMap: TEX.muroRough, roughness: 1.0, metalness: 0.04, vertexColors: true }),
  metallo:  new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.metallo, roughnessMap: TEX.metalloRough, roughness: 1.0, metalness: 0.72, vertexColors: true }),
  vetro:    new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.vetro, roughness: 0.12, metalness: 0.48, vertexColors: true }),
  dettagli: new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.dettagli, roughnessMap: TEX.dettagliRough, roughness: 1.0, metalness: 0.05, vertexColors: true }),
  luce:     new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.luce, roughness: 0.24, metalness: 0.06, emissive: 0xffffff, emissiveMap: TEX.luce, emissiveIntensity: 0.72, vertexColors: true }),
};

const UV = {
  intonaco: [0.015, 0.515, 0.485, 0.985],
  pietra:   [0.515, 0.515, 0.985, 0.985],
  coppi:    [0.015, 0.015, 0.485, 0.485],
  legno:    [0.515, 0.015, 0.985, 0.485],
  tenda:    [0.015, 0.515, 0.485, 0.985],
  foglie:   [0.515, 0.515, 0.985, 0.985],
  persiana: [0.015, 0.015, 0.485, 0.485],
  suolo:    [0.515, 0.015, 0.985, 0.485],
  segComm:  [0.010, 0.760, 0.490, 0.990],
  segSup:   [0.010, 0.510, 0.490, 0.740],
  segRist:  [0.010, 0.260, 0.490, 0.490],
  segFerm:  [0.010, 0.010, 0.490, 0.240],
  lamp:     [0.515, 0.515, 0.985, 0.985],
  vetrina:  [0.515, 0.015, 0.985, 0.485],
};

// ============================================================================
// BUILDER CON SPIGOLI SMUSSATI ESATTI, VERTEXCOLORS AO + TINT, TORNIO & TUBI
// ============================================================================
function makeBevelBoxGeo(w, h, d, r) {
  const rr = Math.min(r, w * 0.24, h * 0.24, d * 0.24);
  if (rr < 0.002) return new THREE.BoxGeometry(w, h, d);
  const hw = w * 0.5 - rr, hh = h * 0.5 - rr;
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh); s.lineTo(hw, -hh); s.lineTo(hw, hh); s.lineTo(-hw, hh); s.closePath();
  const depth = Math.max(0.004, d - rr * 2);
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: rr, bevelSize: rr, bevelSegments: 1, curveSegments: 1 });
  geo.translate(0, 0, -depth * 0.5);
  const uv = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, Math.max(0, Math.min(1, pos.getX(i) / Math.max(0.05, w) + 0.5)), Math.max(0, Math.min(1, pos.getY(i) / Math.max(0.05, h) + 0.5)));
  }
  return geo;
}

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
    const y = pos.getY(i), ny = nor.getY(i);
    let ao = 1.0;
    if (y < 0.85) ao *= 0.80 + 0.20 * Math.max(0, y / 0.85);
    if (ny < -0.35) ao *= 0.82;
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
  bevel(k, w, h, d, x = 0, y = 0, z = 0, r = 0.03, ry = 0, rx = 0, rz = 0, uv = null, tint = null) {
    this.push(x, y, z, ry, rx, rz);
    this.add(this.d < 2 ? new THREE.BoxGeometry(w, h, d) : makeBevelBoxGeo(w, h, d, r), k, uv, tint);
    this.pop();
  }
  cyl(k, rt, rb, h, s = 12, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, uv = null, tint = null) {
    const ss = this.d === 0 ? Math.min(6, s) : (this.d === 1 ? Math.max(6, Math.round(s * 0.6)) : s);
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.CylinderGeometry(rt, rb, h, ss), k, uv, tint); this.pop();
  }
  cone(k, r, h, s = 8, x = 0, y = 0, z = 0, ry = 0, uv = null, tint = null) {
    const ss = this.d === 0 ? Math.min(4, s) : s;
    this.push(x, y, z, ry); this.add(new THREE.ConeGeometry(r, h, ss), k, uv, tint); this.pop();
  }
  lathe(k, pts2, s = 10, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, uv = null, tint = null) {
    const ss = this.d === 0 ? 5 : (this.d === 1 ? Math.max(5, Math.round(s * 0.6)) : s);
    this.push(x, y, z, ry, rx, rz);
    this.add(new THREE.LatheGeometry(pts2.map(([px, py]) => new THREE.Vector2(px, py)), ss), k, uv, tint);
    this.pop();
  }
  tube(k, pts3, rad = 0.02, tSeg = 8, rSeg = 6, uv = null, tint = null) {
    const ts = this.d === 0 ? 4 : (this.d === 1 ? Math.max(4, Math.round(tSeg * 0.6)) : tSeg);
    const rs = this.d === 0 ? 4 : (this.d === 1 ? Math.max(4, Math.round(rSeg * 0.7)) : rSeg);
    const curve = new THREE.CatmullRomCurve3(pts3.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    this.add(new THREE.TubeGeometry(curve, ts, rad, rs, false), k, uv, tint);
  }
  // Tetto a due falde inclinate (niente scatole piatte sui palazzi residenziali!)
  tettoFalde(w, d, yBase, hPeak, uv = UV.coppi, tint = null, sporg = 0.45) {
    const ww = w + sporg * 2, dd = d + sporg * 2;
    const halfD = dd * 0.5, slopeLen = Math.hypot(halfD, hPeak), ang = Math.atan2(hPeak, halfD);
    // Due falde inclinate + timpani triangolari di chiusura
    this.box('muro', ww, 0.16, slopeLen + 0.12, 0, yBase + hPeak * 0.5,  halfD * 0.5, 0,  ang, 0, uv, tint);
    this.box('muro', ww, 0.16, slopeLen + 0.12, 0, yBase + hPeak * 0.5, -halfD * 0.5, 0, -ang, 0, uv, tint);
    // Colmo in cotto + gronde laterali
    this.cyl('muro', 0.14, 0.14, ww, 6, 0, yBase + hPeak + 0.06, 0, 0, 0, Math.PI / 2, uv, tint);
    // Timpani triangolari ai due lati X
    const shape = new THREE.Shape();
    shape.moveTo(-d * 0.5, 0); shape.lineTo(d * 0.5, 0); shape.lineTo(0, hPeak); shape.closePath();
    const gGeo = new THREE.ExtrudeGeometry(shape, { depth: w - 0.06, bevelEnabled: false });
    gGeo.rotateY(Math.PI / 2); gGeo.translate(-(w - 0.06) * 0.5, yBase, 0);
    this.add(gGeo, 'muro', UV.intonaco, tint);
    if (this.d >= 1) {
      this.cyl('metallo', 0.08, 0.08, ww, 6, 0, yBase - 0.04,  halfD + 0.04, 0, 0, Math.PI / 2);
      this.cyl('metallo', 0.08, 0.08, ww, 6, 0, yBase - 0.04, -halfD - 0.04, 0, 0, Math.PI / 2);
    }
  }
  buildSingleMesh(name = '') {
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

// ============================================================================
// HELPER ARCHITETTONICI RIUSATI (FINESTRE CON PERSIANE, BALCONI CON PIANTE/TENDE/PANNI, ALBERI, OMBRELLONI, TAVOLI)
// ============================================================================
function aggiungiFinestra(b, x, y, z, ry, w = 1.25, h = 1.75, persianaTint = [0.22, 0.44, 0.30], conPersiane = true) {
  b.push(x, y, z, ry);
  b.box('vetro', w, h, 0.06, 0, 0, 0.01);
  b.box('muro', w + 0.24, 0.12, 0.22, 0, -h * 0.5 - 0.06, 0.06, 0, 0, 0, UV.pietra); // davanzale
  b.box('muro', w + 0.18, 0.12, 0.14, 0,  h * 0.5 + 0.06, 0.03, 0, 0, 0, UV.pietra); // architrave
  if (b.d >= 1) {
    b.box('metallo', 0.06, h, 0.08, 0, 0, 0.03);
    b.box('metallo', w, 0.06, 0.08, 0, 0.15, 0.03);
    if (conPersiane) {
      b.box('dettagli', w * 0.46, h, 0.05, -w * 0.75, 0, 0.06, 0, 0, 0, UV.persiana, persianaTint);
      b.box('dettagli', w * 0.46, h, 0.05,  w * 0.75, 0, 0.06, 0, 0, 0, UV.persiana, persianaTint);
    }
  }
  b.pop();
}

function aggiungiPiantaVaso(b, x, yBase, z, s = 1.0, flowerTint = null) {
  if (b.d === 0) return;
  b.cyl('muro', 0.22 * s, 0.16 * s, 0.34 * s, 7, x, yBase + 0.17 * s, z, 0, 0, 0, UV.coppi);
  // Ciuffi di foglie sfaccettate (mai singola sfera!)
  const nC = b.d === 2 ? 5 : 3;
  for (let i = 0; i < nC; i++) {
    const a = (i / nC) * Math.PI * 2;
    b.box('dettagli', 0.26 * s, 0.34 * s, 0.20 * s, x + Math.cos(a) * 0.12 * s, yBase + (0.46 + (i % 2) * 0.12) * s, z + Math.sin(a) * 0.12 * s, a, 0.25, 0.2, UV.foglie);
    if (flowerTint && i < 3) b.box('dettagli', 0.11 * s, 0.11 * s, 0.11 * s, x + Math.cos(a) * 0.18 * s, yBase + 0.58 * s, z + Math.sin(a) * 0.18 * s, a, 0, 0, UV.tenda, flowerTint);
  }
}

function aggiungiAlberello(b, x, yBase, z, h = 4.2, palma = false) {
  if (b.d === 0) return;
  if (palma) {
    b.cyl('muro', 0.14, 0.24, h * 0.78, 7, x, yBase + h * 0.39, z, 0, 0, 0.06, UV.legno);
    const nFr = b.d === 2 ? 8 : 5;
    for (let i = 0; i < nFr; i++) {
      const a = (i / nFr) * Math.PI * 2;
      b.push(x + 0.14, yBase + h * 0.78, z, -a, 0, -0.85);
      b.box('dettagli', 0.06, 1.55, 0.42, 0, 0.75, 0, 0, 0, 0, UV.foglie);
      b.pop();
    }
  } else {
    b.cyl('muro', 0.16, 0.24, h * 0.42, 7, x, yBase + h * 0.21, z, 0, 0, 0, UV.legno);
    const pts = [[0, h * 0.62, 0, 1.35], [0.65, h * 0.56, 0.45, 0.95], [-0.62, h * 0.58, 0.38, 0.92], [0.15, h * 0.54, -0.64, 0.96], [0, h * 0.78, 0.1, 0.85]];
    for (const [ox, oy, oz, r] of (b.d === 2 ? pts : pts.slice(0, 3))) {
      b.box('dettagli', r * 1.4, r * 1.1, r * 1.3, x + ox, yBase + oy, z + oz, ox, 0.3, oz, UV.foglie);
    }
  }
}

function aggiungiBalcone(b, x, yFloor, z, ry, w = 3.2, prof = 1.15, opts = {}) {
  const { tenda = false, tendaTint = [0.82, 0.36, 0.24], panni = false, piante = true, ringhieraMuro = false } = opts;
  b.push(x, yFloor, z, ry);
  // Soletta sporgente smussata + mensole sotto
  b.bevel('muro', w, 0.16, prof, 0, 0, prof * 0.5, 0.02, 0, 0, 0, UV.pietra);
  if (b.d >= 1) {
    for (const mx of [-w * 0.36, w * 0.36]) b.box('muro', 0.18, 0.26, prof * 0.75, mx, -0.18, prof * 0.38, 0, 0, 0, UV.pietra);
    if (ringhieraMuro) {
      b.bevel('muro', w, 0.96, 0.14, 0, 0.52, prof - 0.07, 0.02, 0, 0, 0, UV.intonaco);
      b.bevel('muro', 0.14, 0.96, prof, -w * 0.5 + 0.07, 0.52, prof * 0.5, 0.02, 0, 0, 0, UV.intonaco);
      b.bevel('muro', 0.14, 0.96, prof,  w * 0.5 - 0.07, 0.52, prof * 0.5, 0.02, 0, 0, 0, UV.intonaco);
    } else {
      // Ringhiera in ferro battuto (corrimano + corrente basso + aste verticali!)
      b.box('metallo', w, 0.05, 0.05, 0, 1.02, prof - 0.04, 0, 0, 0, null, [0.22, 0.24, 0.28]);
      b.box('metallo', w, 0.04, 0.04, 0, 0.16, prof - 0.04, 0, 0, 0, null, [0.22, 0.24, 0.28]);
      b.box('metallo', 0.05, 0.05, prof, -w * 0.5 + 0.03, 1.02, prof * 0.5, 0, 0, 0, null, [0.22, 0.24, 0.28]);
      b.box('metallo', 0.05, 0.05, prof,  w * 0.5 - 0.03, 1.02, prof * 0.5, 0, 0, 0, null, [0.22, 0.24, 0.28]);
      const nBars = b.d === 2 ? Math.max(6, Math.round(w * 3.2)) : 5;
      for (let i = 0; i <= nBars; i++) {
        b.box('metallo', 0.024, 0.92, 0.024, -w * 0.48 + (i / nBars) * (w * 0.96), 0.56, prof - 0.04, 0, 0, 0, null, [0.22, 0.24, 0.28]);
      }
    }
    // Tenda da sole inclinata con mantovana
    if (tenda) {
      b.box('dettagli', w - 0.14, 0.04, prof * 1.12, 0, 2.55, prof * 0.56, 0, 0.36, 0, UV.tenda, tendaTint);
      b.box('dettagli', w - 0.14, 0.22, 0.03, 0, 2.26, prof * 1.08, 0, 0, 0, UV.tenda, tendaTint);
      b.cyl('metallo', 0.04, 0.04, w, 6, 0, 2.75, 0.05, 0, 0, Math.PI / 2);
    }
    // Panni stesi su filo tra due braccetti!
    if (panni && b.d === 2) {
      b.cyl('metallo', 0.008, 0.008, w * 0.86, 4, 0, 1.48, prof + 0.16, 0, 0, Math.PI / 2);
      const cols = [[0.94, 0.94, 0.96], [0.28, 0.52, 0.78], [0.86, 0.34, 0.30], [0.92, 0.80, 0.30]];
      for (let k = 0; k < 4; k++) {
        const px = -w * 0.30 + k * (w * 0.20), ph = 0.42 + (k % 2) * 0.20;
        b.box('dettagli', 0.36, ph, 0.025, px, 1.48 - ph * 0.5, prof + 0.16, 0, 0.06, 0, UV.tenda, cols[k % cols.length]);
      }
    }
    // Fioriere con piante sul balcone
    if (piante) {
      aggiungiPiantaVaso(b, -w * 0.32, 0.08, prof * 0.60, 0.85, [0.85, 0.26, 0.38]);
      if (b.d === 2) aggiungiPiantaVaso(b, w * 0.32, 0.08, prof * 0.60, 0.80);
    }
  }
  b.pop();
}

function aggiungiHVAC(b, x, yBase, z, w = 2.6, h = 1.15, d = 1.8) {
  if (b.d === 0) return;
  b.bevel('metallo', w, h, d, x, yBase + h * 0.5, z, 0.04);
  b.cyl('metallo', d * 0.28, d * 0.28, 0.14, 8, x - w * 0.24, yBase + h + 0.07, z, 0, 0, 0, null, [0.35, 0.38, 0.42]);
  b.cyl('metallo', d * 0.28, d * 0.28, 0.14, 8, x + w * 0.24, yBase + h + 0.07, z, 0, 0, 0, null, [0.35, 0.38, 0.42]);
}

// ============================================================================
// BONILAND — CITTÀ MODERNA (8 EDIFICI)
// ============================================================================
// 1. Grattacielo di vetro con esoscheletro diagonale (18 x 18 x 64 m)
function creaBonilandGrattacieloVetro(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const W = 18, D = 18, H = 64;
  // Basamento atrio a doppia altezza con pilastri e pensilina d'ingresso
  b.bevel('muro', W + 0.8, 1.0, D + 0.8, 0, 0.5, 0, 0.05, 0, 0, 0, UV.pietra);
  b.box('vetro', W - 0.8, 6.0, D - 0.8, 0, 4.0, 0);
  b.bevel('metallo', 8.4, 0.24, 3.2, 0, 5.4, D / 2 + 1.4, 0.03);
  // Corpo vetrato principale rastremato leggermente in cima + corona vetrata inclinata
  b.box('vetro', W - 0.4, H - 11.0, D - 0.4, 0, 7.0 + (H - 11.0) / 2, 0);
  b.bevel('metallo', W + 0.2, 1.4, D + 0.2, 0, H - 3.3, 0, 0.06);
  b.box('vetro', W * 0.72, 4.2, D * 0.72, 0, H - 2.1, 0, 0, 0, 0, null, [0.85, 0.94, 1.0]);
  if (d >= 1) {
    // 14 Marcapiani in alluminio sporgenti + montanti verticali su tutti e 4 i lati!
    const nFl = d === 2 ? 15 : 8;
    for (let i = 0; i <= nFl; i++) {
      const y = 7.0 + (i / nFl) * (H - 11.0);
      b.bevel('metallo', W + 0.36, 0.36, D + 0.36, 0, y, 0, 0.03);
    }
    const nM = d === 2 ? 6 : 3;
    for (let i = 0; i <= nM; i++) {
      const p = -W / 2 + (i / nM) * W;
      for (const s of [-1, 1]) {
        b.box('metallo', 0.24, H - 4.0, 0.36, p, (H - 4.0) / 2, s * (D / 2));
        b.box('metallo', 0.36, H - 4.0, 0.24, s * (W / 2), (H - 4.0) / 2, p);
      }
    }
    // Guglia/antenna + unità HVAC in cima + luci di sommità
    b.cyl('metallo', 0.08, 0.36, 9.5, 8, 0, H + 4.2, 0);
    b.box('luce', W - 0.6, 0.28, D - 0.6, 0, H - 4.1, 0, 0, 0, 0, UV.lamp);
    aggiungiHVAC(b, -3.2, H - 2.6, 0, 3.0, 1.2, 2.2);
    aggiungiHVAC(b,  3.2, H - 2.6, 0, 3.0, 1.2, 2.2);
  }
  g.add(b.buildSingleMesh('boniland_grattacielo_vetro'));
  return g;
}

// 2. Grattacielo a gradoni art-déco moderno (22 x 20 x 58 m)
function creaBonilandGrattacieloGradoni(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const tiers = [
    { w: 22, d: 20, y0: 0, h: 16 },
    { w: 17.5, d: 16, y0: 16, h: 15 },
    { w: 13, d: 12, y0: 31, h: 14 },
    { w: 8.5, d: 8.5, y0: 45, h: 13 },
  ];
  for (const t of tiers) {
    b.box('vetro', t.w - 0.4, t.h, t.d - 0.4, 0, t.y0 + t.h / 2, 0);
    b.bevel('muro', t.w + 0.3, 0.85, t.d + 0.3, 0, t.y0 + t.h - 0.2, 0, 0.05, 0, 0, 0, UV.pietra);
    if (d >= 1) {
      // Pilastri verticali in pietra chiara lungo le 4 facciate del gradone + terrazze verdi sui tetti dei gradoni!
      const nP = Math.max(3, Math.round(t.w / (d === 2 ? 3.2 : 5.5)));
      for (let i = 0; i <= nP; i++) {
        const px = -t.w / 2 + (i / nP) * t.w, pz = -t.d / 2 + (i / nP) * t.d;
        for (const s of [-1, 1]) {
          b.box('muro', 0.52, t.h, 0.56, px, t.y0 + t.h / 2, s * (t.d / 2), 0, 0, 0, UV.pietra);
          b.box('muro', 0.56, t.h, 0.52, s * (t.w / 2), t.y0 + t.h / 2, pz, 0, 0, 0, UV.pietra);
        }
      }
      // Marcapiani intermedi + ringhiera perimetrale sul terrazzo del gradone
      const nF = Math.max(2, Math.round(t.h / 4.0));
      for (let f = 1; f < nF; f++) b.box('metallo', t.w + 0.15, 0.28, t.d + 0.15, 0, t.y0 + f * (t.h / nF), 0);
      if (d === 2 && t.w > 10) {
        for (const sx of [-t.w * 0.44, t.w * 0.44]) aggiungiPiantaVaso(b, sx, t.y0 + t.h + 0.22, t.d * 0.42, 1.3);
      }
    }
  }
  b.bevel('metallo', 8.0, 0.25, 2.8, 0, 4.8, 11.2, 0.03); // pensilina ingresso
  if (d >= 1) b.cyl('metallo', 0.08, 0.30, 6.0, 8, 0, 61.0, 0);
  g.add(b.buildSingleMesh('boniland_grattacielo_gradoni'));
  return g;
}

// 3. Grattacielo a torsione elicoidale (18 x 18 x 68 m)
function creaBonilandGrattacieloTorsione(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const nSlices = seg(q, 18, 10, 4);
  const hTot = 68, hSl = hTot / nSlices;
  // Basamento circolare + lobby vetrata
  b.cyl('muro', 9.2, 9.6, 1.2, 16, 0, 0.6, 0, 0, 0, 0, UV.pietra);
  for (let i = 0; i < nSlices; i++) {
    const t = i / (nSlices - 1);
    const ry = t * (Math.PI * 0.55); // torsione 100° dal basso alla cima!
    const w = 15.8 - t * 3.6, dp = 12.2 - t * 2.4;
    const yc = 1.2 + (i + 0.5) * hSl;
    b.box('vetro', w, hSl - 0.34, dp, 0, yc, 0, ry, 0, 0, null, [0.85, 0.95, 1.0]);
    b.bevel('metallo', w + 0.55, 0.36, dp + 0.55, 0, yc + hSl * 0.5 - 0.16, 0, 0.04, ry);
    if (d === 2) {
      // 4 Costole verticali che seguono la torsione agli spigoli!
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const cx = sx * (w * 0.49), cz = sz * (dp * 0.49);
        const rx = cx * Math.cos(ry) + cz * Math.sin(ry), rz = -cx * Math.sin(ry) + cz * Math.cos(ry);
        b.box('metallo', 0.46, hSl + 0.1, 0.46, rx, yc, rz, ry);
      }
    }
  }
  if (d >= 1) {
    b.cyl('luce', 3.4, 3.8, 0.5, 12, 0, hTot + 1.45, 0, 0, 0, 0, UV.lamp);
    b.cyl('metallo', 0.07, 0.25, 5.5, 8, 0, hTot + 4.4, 0);
  }
  g.add(b.buildSingleMesh('boniland_grattacielo_torsione'));
  return g;
}

// 4. Grattacielo con terrazze verdi sospese ("bosco verticale" moderno, 20 x 20 x 52 m)
function creaBonilandGrattacieloTerrazze(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const W = 16, D = 16, H = 52;
  b.bevel('muro', 19.6, 1.0, 19.6, 0, 0.5, 0, 0.05, 0, 0, 0, UV.pietra);
  b.box('vetro', W, H - 1.0, D, 0, 1.0 + (H - 1.0) / 2, 0);
  const nFl = seg(q, 13, 8, 3);
  for (let i = 1; i <= nFl; i++) {
    const y = 1.0 + (i / nFl) * (H - 1.0);
    // Soletta sporgente alternata (terrazze sfalsate su tutti e 4 i lati!)
    const ex = (i % 2 === 0 ? 3.4 : 1.4), ez = (i % 2 === 1 ? 3.4 : 1.4);
    b.bevel('muro', W + ex * 2, 0.42, D + ez * 2, 0, y, 0, 0.04, 0, 0, 0, UV.intonaco, [0.94, 0.92, 0.88]);
    if (d >= 1) {
      // Vasconi perimetrali con cespugli e alberelli verdi sulle terrazze sporgenti!
      const tw = W + ex * 2, td = D + ez * 2;
      b.box('muro', tw, 0.65, 0.55, 0, y + 0.52,  td / 2 - 0.28, 0, 0, 0, UV.pietra);
      b.box('muro', tw, 0.65, 0.55, 0, y + 0.52, -td / 2 + 0.28, 0, 0, 0, UV.pietra);
      b.box('muro', 0.55, 0.65, td,  tw / 2 - 0.28, y + 0.52, 0, 0, 0, 0, UV.pietra);
      b.box('muro', 0.55, 0.65, td, -tw / 2 + 0.28, y + 0.52, 0, 0, 0, 0, UV.pietra);
      // Cespugli verdi lungo le terrazze + alberelli sugli angoli sporgenti!
      b.box('dettagli', tw - 0.6, 0.65, 0.65, 0, y + 1.05,  td / 2 - 0.30, 0, 0, 0, UV.foglie);
      b.box('dettagli', tw - 0.6, 0.65, 0.65, 0, y + 1.05, -td / 2 + 0.30, 0, 0, 0, UV.foglie);
      if (d === 2 && i % 2 === 0) {
        aggiungiPiantaVaso(b, -tw / 2 + 0.7, y + 0.22,  td / 2 - 0.7, 1.8);
        aggiungiPiantaVaso(b,  tw / 2 - 0.7, y + 0.22, -td / 2 + 0.7, 1.8);
      }
    }
  }
  g.add(b.buildSingleMesh('boniland_grattacielo_terrazze'));
  return g;
}

// 5. Palazzo uffici A — pietra chiara, finestre a nastro e frangisole in alluminio (20 x 14 x 26 m)
function creaBonilandUfficiA(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const W = 20, D = 14, H = 26;
  b.bevel('muro', W + 0.4, 4.2, D + 0.4, 0, 2.1, 0, 0.05, 0, 0, 0, UV.pietra);
  b.box('vetro', W - 0.4, H - 4.2, D - 0.4, 0, 4.2 + (H - 4.2) / 2, 0);
  // Ingresso vetrato a piano terra + pensilina
  b.box('vetro', 7.2, 3.6, 0.3, 0, 1.8, D / 2 + 0.14);
  b.bevel('metallo', 8.6, 0.22, 2.4, 0, 3.9, D / 2 + 1.2, 0.03);
  if (d >= 1) {
    const nFl = d === 2 ? 6 : 4;
    for (let i = 0; i <= nFl; i++) {
      const y = 4.2 + (i / nFl) * (H - 4.2);
      b.bevel('muro', W + 0.3, 0.92, D + 0.3, 0, y, 0, 0.04, 0, 0, 0, UV.pietra);
      // Frangisole orizzontali in alluminio sul fronte +Z
      if (d === 2 && i < nFl) b.box('metallo', W - 0.8, 0.08, 0.55, 0, y + 2.35, D / 2 + 0.24, 0, 0.25, 0);
    }
    for (let x = -W / 2; x <= W / 2 + 0.01; x += 2.5) {
      b.box('muro', 0.45, H, 0.48, x, H / 2,  D / 2, 0, 0, 0, UV.pietra);
      b.box('muro', 0.45, H, 0.48, x, H / 2, -D / 2, 0, 0, 0, UV.pietra);
    }
    for (let z = -D / 2; z <= D / 2 + 0.01; z += 3.5) {
      b.box('muro', 0.48, H, 0.45,  W / 2, H / 2, z, 0, 0, 0, UV.pietra);
      b.box('muro', 0.48, H, 0.45, -W / 2, H / 2, z, 0, 0, 0, UV.pietra);
    }
    aggiungiHVAC(b, -4.5, H + 0.45, 0, 3.6, 1.3, 2.4);
    aggiungiHVAC(b,  4.5, H + 0.45, 0, 3.6, 1.3, 2.4);
  }
  g.add(b.buildSingleMesh('boniland_uffici_a'));
  return g;
}

// 6. Palazzo uffici B — volume a ponte con pilastri a V e facciata a sbalzo (22 x 15 x 22 m)
function creaBonilandUfficiB(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const W = 22, D = 15, H = 22;
  // Porticato piano terra con pilastri + nucleo centrale vetrato
  b.box('vetro', W - 5.2, 4.4, D - 3.6, 0, 2.2, 0);
  b.bevel('muro', W, 0.24, D, 0, 0.12, 0, 0.03, 0, 0, 0, UV.pietra);
  for (const sx of [-9.5, -3.2, 3.2, 9.5]) for (const sz of [-6.4, 6.4]) {
    b.cyl('metallo', 0.36, 0.42, 4.4, 10, sx, 2.2, sz);
  }
  // 5 piani a sbalzo in vetro e telai metallici scuri con grande loggia centrale incavata!
  b.box('vetro', W - 0.5, H - 4.4, D - 0.5, 0, 4.4 + (H - 4.4) / 2, 0);
  b.bevel('metallo', W + 0.4, 0.8, D + 0.4, 0, 4.6, 0, 0.04);
  b.bevel('metallo', W + 0.4, 1.1, D + 0.4, 0, H - 0.4, 0, 0.05);
  if (d >= 1) {
    for (let f = 1; f <= 4; f++) {
      const y = 4.6 + f * 3.45;
      b.bevel('metallo', W + 0.28, 0.42, D + 0.28, 0, y, 0, 0.03);
    }
    const nM = d === 2 ? 10 : 5;
    for (let i = 0; i <= nM; i++) {
      const x = -W / 2 + (i / nM) * W;
      b.box('metallo', 0.26, H - 4.6, 0.36, x, 4.6 + (H - 4.6) / 2,  D / 2, 0, 0, 0, null, [0.35, 0.38, 0.44]);
      b.box('metallo', 0.26, H - 4.6, 0.36, x, 4.6 + (H - 4.6) / 2, -D / 2, 0, 0, 0, null, [0.35, 0.38, 0.44]);
    }
    aggiungiHVAC(b, 0, H + 0.15, 0, 5.4, 1.4, 3.2);
  }
  g.add(b.buildSingleMesh('boniland_uffici_b'));
  return g;
}

// 7. Centro commerciale con grandi vetrine, galleria d'ingresso, insegna e lucernario (30 x 22 x 14 m)
function creaBonilandCentroCommerciale(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const W = 30, D = 22, H = 12.5;
  b.bevel('muro', W, H, D, 0, H / 2, 0, 0.06, 0, 0, 0, UV.intonaco, [0.92, 0.90, 0.86]);
  // Zoccolo in pietra + grande fascia cornicione superiore
  b.box('muro', W + 0.25, 0.8, D + 0.25, 0, 0.4, 0, 0, 0, 0, UV.pietra);
  b.bevel('metallo', W + 0.7, 0.9, D + 0.7, 0, H - 0.1, 0, 0.05);
  // Ingresso centrale vetrato monumentale ad arco/portale + grande pensilina + insegna GALLERIA BONILAND!
  b.box('vetro', 9.6, 7.6, 0.4, 0, 3.8, D / 2 + 0.06);
  b.bevel('metallo', 11.4, 0.32, 3.8, 0, 7.8, D / 2 + 1.8, 0.04);
  b.bevel('metallo', 10.6, 1.85, 0.36, 0, 10.2, D / 2 + 0.25, 0.03);
  b.box('luce', 10.1, 1.50, 0.04, 0, 10.2, D / 2 + 0.44, 0, 0, 0, UV.segComm);
  // 4 Grandi vetrine negozi illuminate al piano terra (2 a sinistra, 2 a destra dell'ingresso!) + tende!
  for (const vx of [-11.5, -7.2, 7.2, 11.5]) {
    b.box('luce', 3.6, 3.4, 0.12, vx, 2.2, D / 2 + 0.04, 0, 0, 0, UV.vetrina);
    b.box('vetro', 3.7, 3.5, 0.06, vx, 2.2, D / 2 + 0.14);
    b.bevel('metallo', 3.9, 0.22, 0.26, vx, 4.05, D / 2 + 0.12, 0.02);
    if (d >= 1) b.box('dettagli', 3.8, 0.06, 1.25, vx, 4.0, D / 2 + 0.72, 0, 0.35, 0, UV.tenda, vx < 0 ? [0.78, 0.28, 0.24] : [0.22, 0.46, 0.68]);
  }
  if (d >= 1) {
    // Lucernario a botte vetrato sul tetto + lesene perimetrali + unità HVAC!
    b.cyl('vetro', 3.2, 3.2, 18.0, 10, 0, H + 0.4, 0, 0, Math.PI / 2, 0);
    for (let z = -8; z <= 8.1; z += 3.2) b.cyl('metallo', 3.32, 3.32, 0.18, 10, 0, H + 0.4, z, 0, Math.PI / 2, 0);
    for (let x = -W / 2; x <= W / 2 + 0.01; x += 5.0) {
      b.box('metallo', 0.34, H, 0.42, x, H / 2,  D / 2);
      b.box('metallo', 0.34, H, 0.42, x, H / 2, -D / 2);
    }
    aggiungiHVAC(b, -9.5, H + 0.35, 0, 4.2, 1.4, 2.8);
    aggiungiHVAC(b,  9.5, H + 0.35, 0, 4.2, 1.4, 2.8);
    for (const px of [-5.8, 5.8]) aggiungiPiantaVaso(b, px, 0, D / 2 + 1.6, 1.35);
  }
  g.add(b.buildSingleMesh('boniland_centro_commerciale'));
  return g;
}

// 8. Fermata coperta moderna (9.0 x 3.2 x 3.4 m)
function creaBonilandFermataCoperta(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  // Marciapiede rialzato smussato con bordo tattile + 4 colonne in acciaio + tettoia curva in vetro!
  b.bevel('muro', 9.0, 0.16, 3.1, 0, 0.08, 0, 0.02, 0, 0, 0, UV.pietra);
  for (const px of [-3.8, -1.25, 1.25, 3.8]) {
    b.cyl('metallo', 0.085, 0.095, 2.95, 10, px, 1.62, -0.95);
    b.bevel('metallo', 0.24, 0.05, 0.24, px, 0.185, -0.95, 0.01);
    if (d >= 1) b.box('metallo', 0.10, 0.14, 2.65, px, 3.08, 0.10, 0, -0.06, 0); // mensole tettoia
  }
  // Tettoia con cornice metallica + lastre vetro + plafoniere LED
  b.bevel('metallo', 8.8, 0.12, 2.85, 0, 3.22, 0.12, 0.02, 0, -0.06, 0);
  b.box('vetro', 8.3, 0.06, 2.45, 0, 3.28, 0.12, 0, -0.06, 0);
  // Parete posteriore frangivento in vetro + totem orari luminoso FERMATA LINEA 1 + 2 panchine + cestino!
  b.box('vetro', 7.4, 2.35, 0.05, 0, 1.52, -0.95);
  b.bevel('metallo', 1.55, 2.45, 0.24, -3.55, 1.38, -0.45, 0.025);
  b.box('luce', 1.35, 1.90, 0.02, -3.55, 1.50, -0.32, 0, 0, 0, UV.segFerm);
  b.box('luce', 1.35, 1.90, 0.02, -3.55, 1.50, -0.58, Math.PI, 0, 0, UV.segFerm);
  if (d >= 1) {
    // 2 Panchine in legno e acciaio + cestino + fascia LED sotto tettoia
    for (const bx of [-0.6, 2.1]) {
      b.bevel('muro', 2.15, 0.06, 0.48, bx, 0.62, -0.42, 0.015, 0, 0, 0, UV.legno);
      b.bevel('muro', 2.15, 0.34, 0.05, bx, 0.88, -0.66, 0.012, 0, -0.14, 0, UV.legno);
      for (const lx of [-0.85, 0.85]) b.box('metallo', 0.06, 0.46, 0.42, bx + lx, 0.39, -0.42);
    }
    b.cyl('metallo', 0.22, 0.22, 0.82, 10, 3.85, 0.57, -0.22);
    b.box('luce', 6.8, 0.04, 0.18, 0.4, 3.12, 0.10, 0, -0.06, 0, UV.lamp);
  }
  g.add(b.buildSingleMesh('boniland_fermata_coperta'));
  return g;
}

// ============================================================================
// OLILAND — QUARTIERE RESIDENZIALE (8 EDIFICI)
// ============================================================================
// Generatore flessibile per i 4 palazzi residenziali da 4 a 6 piani (tutti diversi per piani, tinta, balconi, piante, tende, panni stesi!)
function creaPalazzoOliland(q, nome, W, D, piani, tintMuro, tintPers, tintTenda, conNegozi = false, conFalde = true) {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const hP = 3.25, H = piani * hP + 0.6;
  // Corpo principale intonacato + zoccolo bugnato in pietra + cornicione
  b.bevel('muro', W, H, D, 0, H / 2, 0, 0.05, 0, 0, 0, UV.intonaco, tintMuro);
  b.bevel('muro', W + 0.24, 1.25, D + 0.24, 0, 0.625, 0, 0.04, 0, 0, 0, UV.pietra);
  b.bevel('muro', W + 0.52, 0.34, D + 0.52, 0, H, 0, 0.04, 0, 0, 0, UV.pietra);
  if (conFalde) {
    b.tettoFalde(W, D, H + 0.15, 2.2, UV.coppi, tintMuro);
    if (d >= 1) {
      // 2 Comignoli in muratura sul tetto
      b.box('muro', 0.65, 1.35, 0.65, -W * 0.25, H + 1.8, -D * 0.15, 0, 0, 0, UV.intonaco, tintMuro);
      b.box('muro', 0.80, 0.14, 0.80, -W * 0.25, H + 2.5, -D * 0.15, 0, 0, 0, UV.coppi);
      b.box('muro', 0.55, 1.15, 0.55,  W * 0.28, H + 1.7,  D * 0.15, 0, 0, 0, UV.intonaco, tintMuro);
    }
  } else {
    // Terrazza praticabile sul tetto con parapetto, pergola e torrino scale
    b.bevel('muro', W + 0.2, 1.0, 0.28, 0, H + 0.6,  D / 2, 0.03, 0, 0, 0, UV.intonaco, tintMuro);
    b.bevel('muro', W + 0.2, 1.0, 0.28, 0, H + 0.6, -D / 2, 0.03, 0, 0, 0, UV.intonaco, tintMuro);
    b.bevel('muro', 0.28, 1.0, D,  W / 2, H + 0.6, 0, 0.03, 0, 0, 0, UV.intonaco, tintMuro);
    b.bevel('muro', 0.28, 1.0, D, -W / 2, H + 0.6, 0, 0.03, 0, 0, 0, UV.intonaco, tintMuro);
    b.bevel('muro', 3.6, 2.6, 3.2, -W * 0.25, H + 1.3, -D * 0.2, 0.04, 0, 0, 0, UV.intonaco, tintMuro);
  }
  // Portone d'ingresso ad arco/cornice al piano terra (+ eventuali vetrine negozi!)
  b.bevel('muro', 2.4, 3.0, 0.22, 0, 1.5, D / 2 + 0.06, 0.03, 0, 0, 0, UV.pietra);
  b.box('muro', 1.85, 2.65, 0.12, 0, 1.325, D / 2 + 0.12, 0, 0, 0, UV.legno);
  if (conNegozi) {
    for (const vx of [-W * 0.30, W * 0.30]) {
      b.box('luce', 3.2, 2.55, 0.08, vx, 1.45, D / 2 + 0.06, 0, 0, 0, UV.vetrina);
      if (d >= 1) b.box('dettagli', 3.4, 0.06, 1.1, vx, 2.85, D / 2 + 0.56, 0, 0.36, 0, UV.tenda, tintTenda);
    }
  }
  // Finestre, marcapiani e BALCONI CON PIANTE, TENDE E PANNI STESI su tutti i piani!
  if (d >= 1) {
    const nCol = Math.max(3, Math.round(W / 3.8));
    for (let fl = 1; fl < piani; fl++) {
      const yF = 0.6 + fl * hP;
      b.box('muro', W + 0.18, 0.16, D + 0.18, 0, yF - 0.1, 0, 0, 0, 0, UV.pietra);
      for (let c = 0; c < nCol; c++) {
        const fx = -W * 0.36 + (c / Math.max(1, nCol - 1)) * (W * 0.72);
        // Facciata fronte (+Z) e retro (-Z)
        aggiungiFinestra(b, fx, yF + 1.55,  D / 2, 0, 1.25, 1.85, tintPers, true);
        aggiungiFinestra(b, fx, yF + 1.55, -D / 2, Math.PI, 1.20, 1.70, tintPers, true);
        // Balconi alternati con piante, tende parasole e panni stesi!
        if ((fl + c) % 2 === 0) {
          aggiungiBalcone(b, fx, yF, D / 2, 0, 2.9, 1.05, {
            tenda: (fl + c) % 4 === 0,
            tendaTint: tintTenda,
            panni: (fl === piani - 1 && c === 1) || (fl === 2 && c === 0),
            piante: true,
          });
        }
        if (d === 2 && (fl + c) % 3 === 1) {
          aggiungiBalcone(b, fx, yF, -D / 2, Math.PI, 2.6, 0.95, { tenda: false, panni: fl === 2, piante: true });
        }
      }
      // Finestre sui fianchi Est/Ovest (zero fianchi ciechi!)
      for (const fz of [-D * 0.26, D * 0.26]) {
        aggiungiFinestra(b,  W / 2, yF + 1.55, fz,  Math.PI / 2, 1.15, 1.65, tintPers, true);
        aggiungiFinestra(b, -W / 2, yF + 1.55, fz, -Math.PI / 2, 1.15, 1.65, tintPers, true);
      }
    }
  }
  g.add(b.buildSingleMesh(nome));
  return g;
}

const creaOlilandPalazzoA = q => creaPalazzoOliland(q, 'oliland_palazzo_a', 14, 11, 4, [0.92, 0.78, 0.56], [0.22, 0.44, 0.28], [0.80, 0.34, 0.22], false, true);
const creaOlilandPalazzoB = q => creaPalazzoOliland(q, 'oliland_palazzo_b', 15, 12, 5, [0.86, 0.56, 0.42], [0.24, 0.38, 0.48], [0.24, 0.52, 0.42], true,  false);
const creaOlilandPalazzoC = q => creaPalazzoOliland(q, 'oliland_palazzo_c', 16, 12, 6, [0.94, 0.84, 0.74], [0.38, 0.28, 0.20], [0.76, 0.24, 0.28], true,  true);
const creaOlilandPalazzoD = q => creaPalazzoOliland(q, 'oliland_palazzo_d', 15, 12, 5, [0.94, 0.88, 0.62], [0.20, 0.42, 0.32], [0.24, 0.44, 0.66], false, true);

// 13-14. Due villette con giardino recintato, vialetto, pergola, siepi, alberelli e tetto a falde!
function creaOlilandVilletta(q, nome, tintMuro, tintPers, conGarage = true) {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  // Prato giardino + vialetto lastricato + muretto di cinta con ringhiera e cancelletto!
  b.box('dettagli', 14.0, 0.08, 12.0, 0, 0.04, 0, 0, 0, 0, UV.suolo, [0.42, 0.64, 0.36]);
  b.box('muro', 1.8, 0.10, 4.6, 0, 0.05, 3.6, 0, 0, 0, UV.pietra);
  // Muretto perimetrale basso + cancellino frontale
  b.bevel('muro', 5.2, 0.75, 0.24, -4.4, 0.40, 5.88, 0.02, 0, 0, 0, UV.pietra);
  b.bevel('muro', 5.2, 0.75, 0.24,  4.4, 0.40, 5.88, 0.02, 0, 0, 0, UV.pietra);
  b.bevel('muro', 14.0, 0.75, 0.24, 0, 0.40, -5.88, 0.02, 0, 0, 0, UV.pietra);
  b.bevel('muro', 0.24, 0.75, 12.0, -6.88, 0.40, 0, 0.02, 0, 0, 0, UV.pietra);
  b.bevel('muro', 0.24, 0.75, 12.0,  6.88, 0.40, 0, 0.02, 0, 0, 0, UV.pietra);
  // Corpo casa 2 piani + tetto a falde centrato sulla casa + portico frontale
  b.bevel('muro', 8.4, 6.2, 7.2, -0.6, 3.18, -1.2, 0.04, 0, 0, 0, UV.intonaco, tintMuro);
  b.push(-0.6, 0, -1.2); b.tettoFalde(8.4, 7.2, 6.25, 2.0, UV.coppi, tintMuro, 0.55); b.pop();
  // Portico d'ingresso coperto / garage laterale
  b.bevel('muro', 3.4, 0.24, 2.4, -0.6, 3.15, 3.5, 0.03, 0, 0, 0, UV.legno);
  for (const px of [-2.1, 0.9]) b.cyl('muro', 0.14, 0.16, 3.05, 8, px, 1.60, 4.5, 0, 0, 0, UV.pietra);
  if (conGarage) {
    b.bevel('muro', 3.4, 3.1, 5.6, 5.0, 1.62, -1.4, 0.04, 0, 0, 0, UV.intonaco, tintMuro);
    b.box('muro', 2.6, 2.35, 0.12, 5.0, 1.25, 1.44, 0, 0, 0, UV.legno);
  }
  if (d >= 1) {
    // Porta d'ingresso + finestre con persiane + balconcino superiore + alberelli + siepi!
    b.box('muro', 1.25, 2.35, 0.12, -0.6, 1.25, 2.44, 0, 0, 0, UV.legno);
    for (const fx of [-3.2, 2.0]) {
      aggiungiFinestra(b, fx, 1.75, 2.42, 0, 1.15, 1.45, tintPers, true);
      aggiungiFinestra(b, fx, 4.65, 2.42, 0, 1.15, 1.45, tintPers, true);
    }
    aggiungiFinestra(b, -0.6, 4.65, 2.42, 0, 1.20, 1.65, tintPers, true);
    aggiungiBalcone(b, -0.6, 3.45, 2.42, 0, 2.6, 0.95, { tenda: !conGarage, piante: true });
    aggiungiFinestra(b, -4.82, 1.75, -1.2, -Math.PI / 2, 1.15, 1.45, tintPers, true);
    aggiungiFinestra(b, -4.82, 4.65, -1.2, -Math.PI / 2, 1.15, 1.45, tintPers, true);
    // Cancelletto in ferro battuto + siepi verdi lungo il muretto + 2 alberelli da giardino!
    b.box('metallo', 2.6, 1.25, 0.06, 0, 0.72, 5.88, 0, 0, 0, null, [0.22, 0.24, 0.28]);
    b.box('dettagli', 4.6, 0.85, 0.65, -4.4, 0.85, 5.35, 0, 0, 0, UV.foglie);
    b.box('dettagli', 4.6, 0.85, 0.65,  4.4, 0.85, 5.35, 0, 0, 0, UV.foglie);
    aggiungiAlberello(b, -5.2, 0.08, 3.2, 4.4, false);
    aggiungiAlberello(b,  5.0, 0.08, 3.8, 3.8, false);
    aggiungiPiantaVaso(b, -2.0, 0.08, 4.8, 0.9, [0.88, 0.30, 0.34]);
    aggiungiPiantaVaso(b,  1.0, 0.08, 4.8, 0.9, [0.92, 0.76, 0.26]);
  }
  g.add(b.buildSingleMesh(nome));
  return g;
}
const creaOlilandVillettaA = q => creaOlilandVilletta(q, 'oliland_villetta_a', [0.95, 0.90, 0.80], [0.22, 0.46, 0.28], true);
const creaOlilandVillettaB = q => creaOlilandVilletta(q, 'oliland_villetta_b', [0.94, 0.80, 0.68], [0.24, 0.42, 0.56], false);

// 15. Scuola italiana 3 piani con ingresso colonnato, bandiera, file di finestre e tetto a falde (26 x 15 x 13 m)
function creaOlilandScuola(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const W = 26, D = 14, H = 10.6;
  b.bevel('muro', W, H, D, 0, H / 2, 0, 0.05, 0, 0, 0, UV.intonaco, [0.94, 0.86, 0.70]);
  b.bevel('muro', W + 0.3, 1.35, D + 0.3, 0, 0.675, 0, 0.04, 0, 0, 0, UV.pietra);
  b.bevel('muro', W + 0.6, 0.40, D + 0.6, 0, H, 0, 0.04, 0, 0, 0, UV.pietra);
  b.tettoFalde(W, D, H + 0.16, 2.4, UV.coppi, [0.94, 0.86, 0.70]);
  // Pronao d'ingresso colonnato centrale con scalinata, timpano e asta bandiera!
  b.bevel('muro', 7.4, 0.55, 2.6, 0, 0.275, D / 2 + 1.2, 0.03, 0, 0, 0, UV.pietra);
  b.bevel('muro', 7.2, 0.45, 2.4, 0, 4.15, D / 2 + 1.1, 0.03, 0, 0, 0, UV.pietra);
  for (const cx of [-3.1, -1.1, 1.1, 3.1]) b.cyl('muro', 0.24, 0.28, 3.45, 10, cx, 2.25, D / 2 + 2.0, 0, 0, 0, UV.pietra);
  b.box('muro', 2.8, 3.1, 0.16, 0, 2.1, D / 2 + 0.08, 0, 0, 0, UV.legno);
  if (d >= 1) {
    // 3 Ordini regolari di grandi finestroni scolastici su fronte e retro
    for (let fl = 0; fl < 3; fl++) {
      const y = 2.1 + fl * 3.15;
      for (const fx of [-10.4, -7.2, -4.0, 4.0, 7.2, 10.4]) {
        aggiungiFinestra(b, fx, y,  D / 2, 0, 1.65, 1.95, [0.24, 0.42, 0.30], false);
        aggiungiFinestra(b, fx, y, -D / 2, Math.PI, 1.65, 1.95, [0.24, 0.42, 0.30], false);
      }
      if (fl > 0) for (const fx of [-1.4, 1.4]) aggiungiFinestra(b, fx, y, D / 2, 0, 1.50, 1.95, [0.24, 0.42, 0.30], false);
    }
    // Asta bandiera appoggiata sul colmo centrale + bandiera di fantasia + 2 alberelli ai lati dell'ingresso
    b.cyl('metallo', 0.045, 0.055, 3.6, 6, 0, H + 4.1, 0);
    b.box('dettagli', 1.35, 0.85, 0.04, 0.68, H + 5.35, 0, 0, 0, 0, UV.tenda, [0.22, 0.56, 0.38]);
    aggiungiAlberello(b, -10.8, 0, D / 2 + 2.2, 4.6, false);
    aggiungiAlberello(b,  10.8, 0, D / 2 + 2.2, 4.6, false);
  }
  g.add(b.buildSingleMesh('oliland_scuola'));
  return g;
}

// 16. Supermercato di quartiere (22 x 16 x 7 m)
function creaOlilandSupermercato(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const W = 22, D = 15, H = 6.2;
  b.bevel('muro', W, H, D, 0, H / 2, 0, 0.05, 0, 0, 0, UV.intonaco, [0.92, 0.90, 0.84]);
  b.bevel('muro', W + 0.4, 0.95, D + 0.4, 0, H + 0.2, 0, 0.04, 0, 0, 0, UV.intonaco, [0.22, 0.52, 0.34]);
  // Grande vetrata frontale + porte scorrevoli + pensilina + insegna MERCATO OLILAND!
  b.box('vetro', 15.6, 3.8, 0.12, 0, 2.0, D / 2 + 0.06);
  b.bevel('metallo', 17.5, 0.24, 2.4, 0, 4.15, D / 2 + 1.15, 0.03);
  b.bevel('metallo', 9.2, 1.45, 0.28, 0, 5.75, D / 2 + 0.22, 0.03);
  b.box('luce', 8.8, 1.22, 0.04, 0, 5.75, D / 2 + 0.38, 0, 0, 0, UV.segSup);
  if (d >= 1) {
    for (let x = -7.8; x <= 7.81; x += 2.6) b.box('metallo', 0.14, 3.9, 0.22, x, 2.0, D / 2 + 0.08);
    // Box tettoia carrelli della spesa sul lato destro + 4 carrelli impilati + HVAC sul tetto!
    b.box('vetro', 2.2, 2.1, 3.2, 9.2, 1.05, D / 2 + 1.6);
    b.bevel('metallo', 2.4, 0.12, 3.4, 9.2, 2.18, D / 2 + 1.6, 0.02);
    for (let k = 0; k < 4; k++) b.box('metallo', 0.55, 0.82, 0.85, 9.2, 0.52, D / 2 + 0.7 + k * 0.42);
    aggiungiHVAC(b, -4.5, H + 0.65, -2.0, 3.6, 1.1, 2.4);
    aggiungiHVAC(b,  4.5, H + 0.65, -2.0, 3.6, 1.1, 2.4);
  }
  g.add(b.buildSingleMesh('oliland_supermercato'));
  return g;
}

// ============================================================================
// SANTORIA — ISOLA DI MARE (11 EDIFICI)
// ============================================================================
// 17-18. Due alberghi con balconi vista mare
function creaSantoriaAlbergo(q, nome, W, D, piani, tintMuro, tintPers, tintTenda, conArchi = false) {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const hP = 3.35, H = piani * hP + 0.8;
  b.bevel('muro', W, H, D, 0, H / 2, 0, 0.05, 0, 0, 0, UV.intonaco, tintMuro);
  b.bevel('muro', W + 0.3, 1.1, D + 0.3, 0, 0.55, 0, 0.04, 0, 0, 0, UV.pietra);
  b.bevel('muro', W + 0.6, 0.36, D + 0.6, 0, H, 0, 0.04, 0, 0, 0, UV.pietra);
  // Ingresso hall con tettoia, palme e terrazza solarium sul tetto con pergola!
  b.box('vetro', 6.4, 3.2, 0.16, 0, 1.7, D / 2 + 0.08);
  b.bevel('muro', 7.4, 0.24, 2.4, 0, 3.45, D / 2 + 1.1, 0.03, 0, 0, 0, UV.intonaco, [0.98, 0.97, 0.95]);
  for (const px of [-3.2, 3.2]) b.cyl('muro', 0.18, 0.20, 3.3, 8, px, 1.65, D / 2 + 2.0, 0, 0, 0, UV.pietra);
  if (d >= 1) {
    // Balconi vista mare su TUTTA la facciata (+Z) con tende bianche/azzurre e piante!
    const nCol = Math.max(4, Math.round(W / 4.2));
    for (let fl = 1; fl < piani; fl++) {
      const yF = 0.8 + fl * hP;
      for (let c = 0; c < nCol; c++) {
        const fx = -W * 0.38 + (c / (nCol - 1)) * (W * 0.76);
        aggiungiFinestra(b, fx, yF + 1.55,  D / 2, 0, 1.45, 2.05, tintPers, true);
        aggiungiFinestra(b, fx, yF + 1.55, -D / 2, Math.PI, 1.25, 1.75, tintPers, true);
        aggiungiBalcone(b, fx, yF, D / 2, 0, 3.2, 1.35, { tenda: true, tendaTint: tintTenda, piante: true, ringhieraMuro: conArchi });
      }
      for (const fz of [-D * 0.26, D * 0.26]) {
        aggiungiFinestra(b,  W / 2, yF + 1.55, fz,  Math.PI / 2, 1.25, 1.75, tintPers, true);
        aggiungiFinestra(b, -W / 2, yF + 1.55, fz, -Math.PI / 2, 1.25, 1.75, tintPers, true);
      }
    }
    // Pergola solarium sul tetto + 2 palme all'ingresso!
    for (const px of [-5.5, 0, 5.5]) for (const pz of [-2.4, 2.4]) b.cyl('muro', 0.14, 0.14, 2.6, 6, px, H + 1.4, pz, 0, 0, 0, UV.legno);
    b.box('dettagli', 12.2, 0.08, 5.4, 0, H + 2.75, 0, 0, 0, 0, UV.tenda, tintTenda);
    aggiungiAlberello(b, -5.8, 0, D / 2 + 2.2, 5.2, true);
    aggiungiAlberello(b,  5.8, 0, D / 2 + 2.2, 5.2, true);
  }
  g.add(b.buildSingleMesh(nome));
  return g;
}
const creaSantoriaAlbergoA = q => creaSantoriaAlbergo(q, 'santoria_albergo_a', 20, 14, 4, [0.97, 0.96, 0.94], [0.22, 0.50, 0.72], [0.30, 0.58, 0.80], false);
const creaSantoriaAlbergoB = q => creaSantoriaAlbergo(q, 'santoria_albergo_b', 22, 15, 5, [0.96, 0.89, 0.74], [0.24, 0.46, 0.34], [0.84, 0.52, 0.24], true);

// 19-22. Quattro case mediterranee bianche e pastello (tutte diverse: bianca, azzurra, pesca, gialla!)
function creaSantoriaCasa(q, nome, W, D, piani, tintMuro, tintPers, tettoPiano = false, conScala = false) {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const hP = 3.15, H = piani * hP + 0.4;
  b.bevel('muro', W, H, D, 0, H / 2, 0, 0.05, 0, 0, 0, UV.intonaco, tintMuro);
  b.box('muro', W + 0.16, 0.55, D + 0.16, 0, 0.275, 0, 0, 0, 0, UV.pietra);
  if (tettoPiano) {
    // Terrazza bianca mediterranea con parapetto smussato e pergola
    b.bevel('muro', W + 0.12, 0.92, 0.24, 0, H + 0.46,  D / 2 - 0.1, 0.03, 0, 0, 0, UV.intonaco, tintMuro);
    b.bevel('muro', W + 0.12, 0.92, 0.24, 0, H + 0.46, -D / 2 + 0.1, 0.03, 0, 0, 0, UV.intonaco, tintMuro);
    b.bevel('muro', 0.24, 0.92, D,  W / 2 - 0.1, H + 0.46, 0, 0.03, 0, 0, 0, UV.intonaco, tintMuro);
    b.bevel('muro', 0.24, 0.92, D, -W / 2 + 0.1, H + 0.46, 0, 0.03, 0, 0, 0, UV.intonaco, tintMuro);
    if (d >= 1) {
      for (const px of [-2.4, 2.4]) for (const pz of [-2.0, 2.0]) b.cyl('muro', 0.09, 0.09, 2.2, 6, px, H + 1.1, pz, 0, 0, 0, UV.legno);
      b.box('dettagli', 5.2, 0.06, 4.4, 0, H + 2.25, 0, 0, 0, 0, UV.tenda, [0.96, 0.95, 0.92]);
    }
  } else {
    b.tettoFalde(W, D, H, 1.85, UV.coppi, tintMuro, 0.45);
  }
  // Porta d'ingresso colorata + scala esterna opzionale + finestre con persiane + balcone con fiori!
  b.box('dettagli', 1.20, 2.25, 0.12, -W * 0.22, 1.18, D / 2 + 0.04, 0, 0, 0, UV.persiana, tintPers);
  if (d >= 1) {
    aggiungiFinestra(b, W * 0.22, 1.65, D / 2, 0, 1.15, 1.45, tintPers, true);
    for (let fl = 1; fl < piani; fl++) {
      const yF = 0.4 + fl * hP;
      aggiungiFinestra(b, -W * 0.24, yF + 1.45,  D / 2, 0, 1.15, 1.55, tintPers, true);
      aggiungiFinestra(b,  W * 0.24, yF + 1.45,  D / 2, 0, 1.15, 1.55, tintPers, true);
      aggiungiFinestra(b,  0,        yF + 1.45, -D / 2, Math.PI, 1.20, 1.50, tintPers, true);
      aggiungiFinestra(b,  W / 2,    yF + 1.45, 0,  Math.PI / 2, 1.10, 1.45, tintPers, true);
      aggiungiFinestra(b, -W / 2,    yF + 1.45, 0, -Math.PI / 2, 1.10, 1.45, tintPers, true);
      if (fl === 1) aggiungiBalcone(b, W * 0.24, yF, D / 2, 0, 2.8, 0.95, { tenda: !tettoPiano, tendaTint: tintPers, panni: piani >= 3, piante: true });
    }
    if (conScala) {
      // Scalinata esterna mediterranea con muretto bianco sul lato destro!
      for (let i = 0; i < 8; i++) b.box('muro', 1.1, 0.38, 0.34, W / 2 + 0.55, 0.19 + i * 0.36, 1.4 - i * 0.32, 0, 0, 0, UV.intonaco, tintMuro);
    }
    aggiungiPiantaVaso(b, -W * 0.38, 0, D / 2 + 0.55, 1.0, [0.86, 0.20, 0.48]); // bouganville
    aggiungiPiantaVaso(b,  W * 0.38, 0, D / 2 + 0.55, 0.95, [0.92, 0.48, 0.22]);
  }
  g.add(b.buildSingleMesh(nome));
  return g;
}
const creaSantoriaCasaBianca  = q => creaSantoriaCasa(q, 'santoria_casa_bianca',  9.0, 8.0, 2, [0.98, 0.97, 0.95], [0.20, 0.50, 0.78], true,  true);
const creaSantoriaCasaAzzurra = q => creaSantoriaCasa(q, 'santoria_casa_azzurra', 9.5, 8.5, 3, [0.76, 0.88, 0.95], [0.94, 0.94, 0.94], false, false);
const creaSantoriaCasaPesca   = q => creaSantoriaCasa(q, 'santoria_casa_pesca',  10.0, 8.0, 2, [0.95, 0.80, 0.72], [0.24, 0.48, 0.34], false, false);
const creaSantoriaCasaGialla  = q => creaSantoriaCasa(q, 'santoria_casa_gialla',  9.5, 8.5, 3, [0.96, 0.90, 0.64], [0.22, 0.44, 0.54], true,  false);

// 23. Chiesetta marinara bianca con rosone, portale, abside, campanile a vela con campane e croce (10 x 16 x 14 m)
function creaSantoriaChiesetta(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const wCol = [0.97, 0.96, 0.93];
  // Navata + tetto a capanna con timpano frontale (+Z) + abside semicircolare sul retro (-Z)
  b.bevel('muro', 9.2, 7.2, 13.4, 0, 3.6, 0.5, 0.05, 0, 0, 0, UV.intonaco, wCol);
  b.push(0, 0, 0.5, Math.PI / 2); b.tettoFalde(13.4, 9.2, 7.2, 2.5, UV.coppi, wCol, 0.45); b.pop();
  b.cyl('muro', 3.6, 3.7, 6.2, 14, 0, 3.1, -6.2, 0, 0, 0, UV.intonaco, wCol);
  b.cone('muro', 3.85, 1.8, 14, 0, 7.1, -6.2, 0, UV.coppi);
  // Facciata a capanna con sagrato a 3 gradini, portale ligneo con cornice in pietra e ROSONE circolare!
  b.bevel('muro', 5.2, 0.48, 1.8, 0, 0.24, 7.8, 0.03, 0, 0, 0, UV.pietra);
  b.bevel('muro', 2.8, 3.6, 0.36, 0, 2.25, 7.25, 0.04, 0, 0, 0, UV.pietra);
  b.box('muro', 2.1, 3.1, 0.14, 0, 2.0, 7.38, 0, 0, 0, UV.legno);
  b.cyl('muro', 1.35, 1.35, 0.28, 16, 0, 6.0, 7.24, 0, Math.PI / 2, 0, UV.pietra);
  b.cyl('vetro', 1.05, 1.05, 0.14, 14, 0, 6.0, 7.30, 0, Math.PI / 2, 0);
  if (d >= 1) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI;
      b.box('muro', 2.05, 0.08, 0.18, 0, 6.0, 7.32, 0, 0, a, UV.pietra);
    }
    // Campanile a vela APERTO appoggiato direttamente sul colmo della facciata (y = 9.4) con 2 campane in bronzo + croce!
    b.bevel('muro', 3.4, 0.45, 0.72, 0, 9.55, 7.0, 0.03, 0, 0, 0, UV.pietra);
    b.box('muro', 0.44, 2.2, 0.68, -1.28, 10.8, 7.0, 0, 0, 0, UV.intonaco, wCol);
    b.box('muro', 0.44, 2.2, 0.68,  0.00, 10.8, 7.0, 0, 0, 0, UV.intonaco, wCol);
    b.box('muro', 0.44, 2.2, 0.68,  1.28, 10.8, 7.0, 0, 0, 0, UV.intonaco, wCol);
    b.bevel('muro', 3.6, 0.36, 0.80, 0, 12.05, 7.0, 0.03, 0, 0, 0, UV.pietra);
    for (const cx of [-0.64, 0.64]) {
      b.lathe('metallo', [[0.01, 0], [0.28, 0], [0.22, 0.26], [0.16, 0.48], [0.01, 0.54]], 10, cx, 10.55, 7.0, 0, 0, 0, null, [0.76, 0.60, 0.30]);
    }
    b.box('metallo', 0.10, 1.55, 0.10, 0, 12.95, 7.0);
    b.box('metallo', 0.90, 0.10, 0.10, 0, 13.25, 7.0);
    // Finestre laterali della navata
    for (const wz of [-3.2, 0.5, 4.2]) {
      aggiungiFinestra(b,  4.62, 4.0, wz,  Math.PI / 2, 0.95, 1.85, [0.22, 0.38, 0.52], false);
      aggiungiFinestra(b, -4.62, 4.0, wz, -Math.PI / 2, 0.95, 1.85, [0.22, 0.38, 0.52], false);
    }
  }
  g.add(b.buildSingleMesh('santoria_chiesetta'));
  return g;
}

// 24. Faro costiero a fasce bianche e rosse, casetta del guardiano, terrazza con ringhiera e lanterna Fresnel (9 x 9 x 24 m)
function creaSantoriaFaro(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const sF = seg(q, 20, 12, 8);
  // Basamento ottagonale in pietra + torre cilindrica rastremata a 5 fasce bianco/rosso!
  b.cyl('muro', 3.4, 3.8, 2.2, 8, 0, 1.1, 0, 0, 0, 0, UV.pietra);
  const bands = 5, hTot = 16.0, hB = hTot / bands;
  for (let i = 0; i < bands; i++) {
    const r0 = 2.65 - (i / bands) * 0.85, r1 = 2.65 - ((i + 1) / bands) * 0.85;
    b.cyl('muro', r1, r0, hB + 0.02, sF, 0, 2.2 + (i + 0.5) * hB, 0, 0, 0, 0, UV.intonaco,
      i % 2 === 0 ? [0.97, 0.96, 0.94] : [0.78, 0.18, 0.16]);
  }
  // Casetta del guardiano addossata alla base (-Z) con tetto in coppi centrato sulla casetta!
  b.bevel('muro', 5.2, 3.6, 4.4, 0, 1.8, -3.6, 0.04, 0, 0, 0, UV.intonaco, [0.97, 0.96, 0.94]);
  b.push(0, 0, -3.6); b.tettoFalde(5.2, 4.4, 3.6, 1.2, UV.coppi, [0.97, 0.96, 0.94], 0.35); b.pop();
  // Ballatoio panoramico in cima con ringhiera metallica + LANTERNA VETRATA + LENTE FRESNEL LUMINOSA + cupola!
  b.cyl('muro', 2.45, 1.95, 0.65, sF, 0, 18.4, 0, 0, 0, 0, UV.pietra);
  b.cyl('vetro', 1.45, 1.45, 2.55, sF, 0, 20.0, 0);
  b.cyl('luce', 0.82, 0.82, 1.55, 12, 0, 20.0, 0, 0, 0, 0, UV.lamp);
  b.cone('metallo', 1.72, 1.85, sF, 0, 22.18, 0, 0, null, [0.76, 0.18, 0.16]);
  b.cyl('metallo', 0.05, 0.08, 1.25, 6, 0, 23.4, 0);
  if (d >= 1) {
    // Ringhiera circolare attorno al ballatoio + montanti della lanterna + finestre sulla torre!
    const nP = d === 2 ? 12 : 6;
    for (let i = 0; i < nP; i++) {
      const a = (i / nP) * Math.PI * 2;
      b.cyl('metallo', 0.03, 0.03, 1.05, 6, Math.cos(a) * 2.32, 19.25, Math.sin(a) * 2.32);
      b.cyl('metallo', 0.04, 0.04, 2.6, 6, Math.cos(a) * 1.48, 20.0, Math.sin(a) * 1.48);
    }
    b.cyl('metallo', 2.34, 2.34, 0.06, sF, 0, 19.75, 0);
    for (const wy of [6.0, 10.5, 15.0]) b.box('vetro', 0.65, 1.10, 0.16, 0, wy, 2.35 - (wy - 6.0) * 0.04);
    aggiungiFinestra(b, 2.62, 1.9, -3.6, Math.PI / 2, 1.1, 1.35, [0.20, 0.48, 0.72], true);
    aggiungiFinestra(b, -2.62, 1.9, -3.6, -Math.PI / 2, 1.1, 1.35, [0.20, 0.48, 0.72], true);
  }
  g.add(b.buildSingleMesh('santoria_faro'));
  return g;
}

// 25. Ristorante sul mare con terrazza legno, pergolato, 6 tavoli apparecchiati con sedie, tenda e insegna (16 x 12 x 6.5 m)
function creaSantoriaRistoranteMare(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  // Terrazza decking in legno rialzata su pali + scala d'accesso
  b.bevel('muro', 16.0, 0.28, 12.0, 0, 0.46, 0, 0.03, 0, 0, 0, UV.legno);
  for (const px of [-7.4, -2.5, 2.5, 7.4]) for (const pz of [-5.4, 0, 5.4]) b.cyl('muro', 0.16, 0.18, 0.44, 8, px, 0.22, pz, 0, 0, 0, UV.legno);
  // Edificio cucina/sala interna sul lato posteriore (-Z) con tetto centrato sulla sala!
  b.bevel('muro', 14.4, 4.2, 5.2, 0, 2.68, -3.0, 0.05, 0, 0, 0, UV.intonaco, [0.97, 0.96, 0.94]);
  b.push(0, 0, -3.0); b.tettoFalde(14.4, 5.2, 4.80, 1.55, UV.coppi, [0.97, 0.96, 0.94], 0.45); b.pop();
  b.box('vetro', 9.2, 2.8, 0.12, 0, 2.1, -0.36);
  b.bevel('metallo', 6.4, 1.05, 0.20, 0, 4.25, -0.26, 0.025);
  b.box('luce', 6.1, 0.85, 0.03, 0, 4.25, -0.15, 0, 0, 0, UV.segRist);
  // Pergolato in legno con teli bianchi sopra la terrazza (+Z) + balaustra in corda/legno!
  for (const px of [-6.8, -2.2, 2.2, 6.8]) b.cyl('muro', 0.11, 0.12, 3.1, 8, px, 2.15, 5.2, 0, 0, 0, UV.legno);
  b.box('muro', 14.2, 0.16, 0.18, 0, 3.68, 5.2, 0, 0, 0, UV.legno);
  b.box('dettagli', 14.0, 0.06, 5.6, 0, 3.78, 2.4, 0, 0.04, 0, UV.tenda, [0.96, 0.95, 0.92]);
  if (d >= 1) {
    // 6 Tavoli apparecchiati con tovaglia, 4 sedie ciascuno, piatti e bottiglia + lampioncini caldi!
    for (const tx of [-4.6, 0, 4.6]) {
      for (const tz of [1.5, 4.0]) {
        b.cyl('metallo', 0.04, 0.24, 0.74, 8, tx, 0.96, tz);
        b.cyl('dettagli', 0.56, 0.56, 0.05, 10, tx, 1.34, tz, 0, 0, 0, UV.tenda, [0.96, 0.95, 0.92]);
        // 4 Sedie intorno al tavolo
        const nS = d === 2 ? 4 : 2;
        for (let s = 0; s < nS; s++) {
          const a = (s / nS) * Math.PI * 2 + 0.4;
          const sx = tx + Math.cos(a) * 0.78, sz = tz + Math.sin(a) * 0.78;
          b.box('muro', 0.40, 0.04, 0.40, sx, 1.05, sz, -a, 0, 0, UV.legno);
          b.box('muro', 0.40, 0.44, 0.04, sx + Math.cos(a) * 0.18, 1.28, sz + Math.sin(a) * 0.18, -a + Math.PI / 2, 0, 0, UV.legno);
          b.cyl('muro', 0.025, 0.025, 0.46, 5, sx, 0.82, sz, 0, 0, 0, UV.legno);
        }
        if (d === 2) b.cyl('muro', 0.04, 0.04, 0.24, 6, tx, 1.48, tz, 0, 0, 0, UV.coppi, [0.22, 0.46, 0.26]); // bottiglia sul tavolo
      }
      b.cyl('luce', 0.14, 0.14, 0.24, 8, tx, 3.42, 2.75, 0, 0, 0, UV.lamp);
    }
    aggiungiPiantaVaso(b, -7.2, 0.60, 5.2, 1.1);
    aggiungiPiantaVaso(b,  7.2, 0.60, 5.2, 1.1);
  }
  g.add(b.buildSingleMesh('santoria_ristorante_mare'));
  return g;
}

// 26. Stabilimento balneare: 6 cabine colorate, passerella legno, torretta bagnino, 8 OMBRELLONI e 16 LETTINI! (20 x 14 x 5.2 m)
function creaSantoriaStabilimento(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  // Base sabbia + passerella centrale in doghe di legno
  b.box('dettagli', 20.0, 0.08, 14.0, 0, 0.04, 0, 0, 0, 0, UV.suolo, [0.94, 0.86, 0.66]);
  b.box('muro', 1.85, 0.10, 13.6, 0, 0.09, 0, 0, 0, 0, UV.legno);
  b.box('muro', 18.0, 0.10, 1.65, 0, 0.09, -4.4, 0, 0, 0, UV.legno);
  // 6 Cabine spogliatoio a righe bianco/azzurro e bianco/corallo sul retro (-Z)
  const cabCols = [[0.24, 0.56, 0.80], [0.86, 0.42, 0.34], [0.26, 0.62, 0.50]];
  for (let i = 0; i < 6; i++) {
    const cx = -7.8 + i * 3.12;
    if (Math.abs(cx) < 1.2) continue;
    b.bevel('muro', 1.85, 2.55, 1.85, cx, 1.35, -5.6, 0.03, 0, 0, 0, UV.intonaco, [0.97, 0.96, 0.94]);
    b.box('dettagli', 1.10, 2.15, 0.08, cx, 1.18, -4.64, 0, 0, 0, UV.persiana, cabCols[i % 3]);
    b.cone('dettagli', 1.48, 0.68, 4, cx, 2.96, -5.6, Math.PI / 4, UV.tenda, cabCols[i % 3]);
  }
  // Torretta bagnino in legno rialzata con scala e salvagente rosso!
  const tx = 0, tz = -5.4;
  for (const sx of [-0.72, 0.72]) for (const sz of [-0.72, 0.72]) b.cyl('muro', 0.08, 0.10, 2.6, 6, tx + sx, 1.3, tz + sz, 0, 0, 0, UV.legno);
  b.bevel('muro', 1.9, 0.14, 1.9, tx, 2.65, tz, 0.02, 0, 0, 0, UV.legno);
  b.bevel('muro', 1.8, 1.9, 1.8, tx, 3.65, tz, 0.03, 0, 0, 0, UV.intonaco, [0.97, 0.96, 0.94]);
  b.cone('dettagli', 1.55, 0.75, 4, tx, 4.95, tz, Math.PI / 4, UV.tenda, [0.84, 0.24, 0.22]);

  // 8 OMBRELLONI APERTI + 16 LETTINI SDRAIO IN DUE FILE SULLA SPIAGGIA!
  const umbPos = [[-7.2, -0.4], [-3.2, -0.4], [3.2, -0.4], [7.2, -0.4], [-7.2, 4.2], [-3.2, 4.2], [3.2, 4.2], [7.2, 4.2]];
  for (let i = 0; i < umbPos.length; i++) {
    const [ux, uz] = umbPos[i];
    const col = cabCols[i % 3];
    // Palo ombrellone + cappello ottagonale + puntale
    b.cyl('muro', 0.036, 0.042, 2.35, 6, ux, 1.20, uz, 0, 0, 0, UV.legno);
    b.cone('dettagli', 1.32, 0.48, d === 0 ? 5 : 8, ux, 2.38, uz, 0, UV.tenda, col);
    if (d >= 1) {
      // 2 Lettini sdraio con telaio bianco e schienale reclinabile sotto ogni ombrellone!
      for (const lx of [-0.62, 0.62]) {
        b.bevel('muro', 0.64, 0.08, 1.38, ux + lx, 0.34, uz + 0.24, 0.015, 0, 0, 0, UV.intonaco, [0.96, 0.96, 0.96]);
        b.box('dettagli', 0.56, 0.05, 1.24, ux + lx, 0.39, uz + 0.26, 0, 0, 0, UV.tenda, col);
        b.box('dettagli', 0.56, 0.05, 0.62, ux + lx, 0.58, uz - 0.58, 0, 0.62, 0, UV.tenda, col);
        b.box('muro', 0.62, 0.26, 0.06, ux + lx, 0.20, uz + 0.80, 0, 0, 0, UV.intonaco, [0.94, 0.94, 0.94]);
        b.box('muro', 0.62, 0.26, 0.06, ux + lx, 0.20, uz - 0.35, 0, 0, 0, UV.intonaco, [0.94, 0.94, 0.94]);
      }
    }
  }
  g.add(b.buildSingleMesh('santoria_stabilimento'));
  return g;
}

// 27. Capanno dei pescatori su palafitte, molo in legno, tetto in cotto/lamiera, reti, boe, nasse e cassette del pesce! (9 x 7.5 x 5.2 m)
function creaSantoriaCapannoPescatori(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  // Palafitte e molo in tavole di legno vissuto + bitte d'ormeggio!
  b.bevel('muro', 9.0, 0.22, 7.5, 0, 0.82, 0, 0.03, 0, 0, 0, UV.legno);
  for (const px of [-4.0, -1.4, 1.4, 4.0]) for (const pz of [-3.2, 0, 3.2]) b.cyl('muro', 0.14, 0.17, 0.84, 7, px, 0.42, pz, 0, 0, 0, UV.legno);
  // Capanno in assi di legno vissute con tetto centrato sul capanno!
  b.bevel('muro', 5.2, 3.0, 4.4, -1.2, 2.40, -0.9, 0.04, 0, 0, 0, UV.legno, [0.76, 0.82, 0.86]);
  b.push(-1.2, 0, -0.9); b.tettoFalde(5.2, 4.4, 3.92, 1.25, UV.coppi, [0.85, 0.82, 0.78], 0.45); b.pop();
  b.box('dettagli', 1.15, 2.15, 0.10, -1.8, 2.0, 1.32, 0, 0, 0, UV.persiana, [0.20, 0.44, 0.66]);
  aggiungiFinestra(b, 0.15, 2.35, 1.32, 0, 0.95, 1.05, [0.20, 0.44, 0.66], true);
  if (d >= 1) {
    // Tettoia laterale aperta per asciugare le reti + 2 pali con rete da pesca appesa!
    b.cyl('muro', 0.08, 0.09, 2.65, 6, 3.4, 2.25, -2.4, 0, 0, 0, UV.legno);
    b.cyl('muro', 0.08, 0.09, 2.65, 6, 3.4, 2.25,  1.0, 0, 0, 0, UV.legno);
    b.box('muro', 2.4, 0.12, 3.8, 2.4, 3.48, -0.7, 0, 0, -0.18, UV.legno);
    b.box('dettagli', 0.06, 1.85, 3.1, 3.35, 2.25, -0.7, 0, 0, 0, UV.persiana, [0.68, 0.62, 0.48]); // rete appesa
    // Cassette del pesce impilate + 3 nasse cilindriche + boe colorate + 2 remi appoggiati al muro + lampada!
    for (let k = 0; k < 4; k++) {
      b.bevel('muro', 0.68, 0.24, 0.44, 2.2 + (k % 2) * 0.76, 1.05 + Math.floor(k / 2) * 0.25, 1.8, 0.015, k * 0.12, 0, 0, UV.legno, [0.85, 0.78, 0.66]);
    }
    for (let k = 0; k < 3; k++) {
      b.cyl('dettagli', 0.24, 0.28, 0.72, 8, -3.2 + k * 0.62, 1.24, 2.2, 0, 0, Math.PI / 2, UV.persiana, [0.58, 0.48, 0.34]);
    }
    // 2 Boe rosse/arancio + bitte in ferro + remi + lanterna sulla porta
    b.lathe('dettagli', [[0.01, 0], [0.20, 0.12], [0.22, 0.24], [0.16, 0.38], [0.01, 0.44]], 8, 3.6, 0.94, 2.6, 0, 0, 0, UV.tenda, [0.88, 0.32, 0.18]);
    b.cyl('metallo', 0.11, 0.14, 0.32, 8, -3.8, 1.08, 3.1);
    b.cyl('metallo', 0.11, 0.14, 0.32, 8,  3.8, 1.08, 3.1);
    b.cyl('muro', 0.025, 0.025, 2.4, 6, -3.4, 2.05, 1.48, 0, -0.18, 0.12, UV.legno);
    b.cyl('luce', 0.10, 0.10, 0.20, 8, -1.8, 3.35, 1.48, 0, 0, 0, UV.lamp);
  }
  g.add(b.buildSingleMesh('santoria_capanno_pescatori'));
  return g;
}

export const MODELLI = {
  // BONILAND (8)
  boniland_grattacielo_vetro:    { crea: creaBonilandGrattacieloVetro,    larghezza: 18.0, profondita: 18.0, lunghezza: 18.0, altezza: 64.0 },
  boniland_grattacielo_gradoni:  { crea: creaBonilandGrattacieloGradoni,  larghezza: 22.0, profondita: 20.0, lunghezza: 20.0, altezza: 58.0 },
  boniland_grattacielo_torsione: { crea: creaBonilandGrattacieloTorsione, larghezza: 18.0, profondita: 18.0, lunghezza: 18.0, altezza: 68.0 },
  boniland_grattacielo_terrazze: { crea: creaBonilandGrattacieloTerrazze, larghezza: 20.0, profondita: 20.0, lunghezza: 20.0, altezza: 52.0 },
  boniland_uffici_a:             { crea: creaBonilandUfficiA,             larghezza: 20.0, profondita: 14.0, lunghezza: 14.0, altezza: 26.0 },
  boniland_uffici_b:             { crea: creaBonilandUfficiB,             larghezza: 22.0, profondita: 15.0, lunghezza: 15.0, altezza: 22.0 },
  boniland_centro_commerciale:   { crea: creaBonilandCentroCommerciale,   larghezza: 30.0, profondita: 22.0, lunghezza: 22.0, altezza: 14.0 },
  boniland_fermata_coperta:      { crea: creaBonilandFermataCoperta,      larghezza:  9.0, profondita:  3.2, lunghezza:  3.2, altezza:  3.4 },
  // OLILAND (8)
  oliland_palazzo_a:             { crea: creaOlilandPalazzoA,             larghezza: 14.0, profondita: 11.0, lunghezza: 11.0, altezza: 15.5 },
  oliland_palazzo_b:             { crea: creaOlilandPalazzoB,             larghezza: 15.0, profondita: 12.0, lunghezza: 12.0, altezza: 18.5 },
  oliland_palazzo_c:             { crea: creaOlilandPalazzoC,             larghezza: 16.0, profondita: 12.0, lunghezza: 12.0, altezza: 22.0 },
  oliland_palazzo_d:             { crea: creaOlilandPalazzoD,             larghezza: 15.0, profondita: 12.0, lunghezza: 12.0, altezza: 18.8 },
  oliland_villetta_a:            { crea: creaOlilandVillettaA,            larghezza: 14.0, profondita: 12.0, lunghezza: 12.0, altezza:  8.2 },
  oliland_villetta_b:            { crea: creaOlilandVillettaB,            larghezza: 14.0, profondita: 12.0, lunghezza: 12.0, altezza:  8.2 },
  oliland_scuola:                { crea: creaOlilandScuola,               larghezza: 26.0, profondita: 15.0, lunghezza: 15.0, altezza: 13.0 },
  oliland_supermercato:          { crea: creaOlilandSupermercato,         larghezza: 22.0, profondita: 16.0, lunghezza: 16.0, altezza:  7.5 },
  // SANTORIA (11)
  santoria_albergo_a:            { crea: creaSantoriaAlbergoA,            larghezza: 20.0, profondita: 14.0, lunghezza: 14.0, altezza: 16.8 },
  santoria_albergo_b:            { crea: creaSantoriaAlbergoB,            larghezza: 22.0, profondita: 15.0, lunghezza: 15.0, altezza: 20.2 },
  santoria_casa_bianca:          { crea: creaSantoriaCasaBianca,          larghezza: 10.0, profondita:  8.0, lunghezza:  8.0, altezza:  8.8 },
  santoria_casa_azzurra:         { crea: creaSantoriaCasaAzzurra,         larghezza:  9.5, profondita:  8.5, lunghezza:  8.5, altezza: 11.6 },
  santoria_casa_pesca:           { crea: creaSantoriaCasaPesca,           larghezza: 10.0, profondita:  8.0, lunghezza:  8.0, altezza:  8.6 },
  santoria_casa_gialla:          { crea: creaSantoriaCasaGialla,          larghezza:  9.5, profondita:  8.5, lunghezza:  8.5, altezza: 11.8 },
  santoria_chiesetta:            { crea: creaSantoriaChiesetta,           larghezza: 10.0, profondita: 16.0, lunghezza: 16.0, altezza: 14.0 },
  santoria_faro:                 { crea: creaSantoriaFaro,                larghezza:  9.0, profondita:  9.0, lunghezza:  9.0, altezza: 24.0 },
  santoria_ristorante_mare:      { crea: creaSantoriaRistoranteMare,      larghezza: 16.0, profondita: 12.0, lunghezza: 12.0, altezza:  6.4 },
  santoria_stabilimento:         { crea: creaSantoriaStabilimento,        larghezza: 20.0, profondita: 14.0, lunghezza: 14.0, altezza:  5.4 },
  santoria_capanno_pescatori:    { crea: creaSantoriaCapannoPescatori,    larghezza:  9.0, profondita:  7.5, lunghezza:  7.5, altezza:  5.2 },
};
