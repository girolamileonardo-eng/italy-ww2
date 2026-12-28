// Caserma dei Vigili del Fuoco — La Rossa dei Borghi (contributi/gemini)
// Lotto piano 60 x 45 m, base y = 0, centro x = 0 / z = 0, facciata e uscita verso +Z.
// Contiene: rimessa 28 x 14 x 6.5 m (4 portoni rossi separati portone_1..4 con oblò, insegna 9 m VIGILI DEL FUOCO,
//   interno con pavimento resina grigia, righe gialle, 4 corsie libere 4 x 10 m, armadietti rossi aperti con giacconi/elmi,
//   palo di discesa, compressore, lavagna), palazzina uffici 16 x 12 m a 2 piani (intonaco chiaro + zoccolo mattoni + finestre 4 lati),
//   castello di manovra in cemento alto 14 m con finestre vuote e scale, piazzale con righe gialle, pennone bandiera italiana,
//   idrante, siepe perimetrale e uscita larga 12 m sul lato +Z.
// Esporta posti_mezzi:[{x,z,yaw}] e uscita:{x,z}. Max 5 materiali condivisi con vertexColors.
// Limiti triangoli: alta <= 14.000, media <= 5.000, leggera <= 400.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DET = { alta: 2, media: 1, leggera: 0 };
const det = q => (q in DET ? DET[q] : 1);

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

function sporco(g, x0, y0, w, h, seed, alpha = 0.055, count = 280) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    g.fillStyle = r() > 0.45
      ? `rgba(30,26,22,${(r() * alpha).toFixed(3)})`
      : `rgba(255,252,246,${(r() * alpha * 0.7).toFixed(3)})`;
    g.fillRect(x0 + r() * w, y0 + r() * h, 2 + r() * 7, 2 + r() * 6);
  }
  const gb = g.createLinearGradient(0, y0 + h * 0.78, 0, y0 + h);
  gb.addColorStop(0, 'rgba(24,20,16,0)'); gb.addColorStop(1, `rgba(24,20,16,${(alpha * 2.4).toFixed(3)})`);
  g.fillStyle = gb; g.fillRect(x0, y0 + h * 0.78, w, h * 0.22);
}

// ============================================================================
// 5 MATERIALI CONDIVISI (muri, metallo, asfalto, vetro, insegne)
// ============================================================================
const TEX = {
  // 1) Atlante murature (1024x1024, 4 quadranti):
  // Q_TL: Intonaco chiaro palazzina uffici (velature e grana fine)
  // Q_TR: Mattoni rossi zoccolo palazzina
  // Q_BL: Cemento armato faccia a vista (rimessa + castello di manovra con giunti casseratura)
  // Q_BR: Siepe / foglie verde naturale
  muri: texCanvas(1024, 1024, (g) => {
    const r = rng(901);
    // Q_TL: Intonaco chiaro avorio/crema
    g.fillStyle = '#e7dfd0'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 8) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(70,58,42,0.04)';
      g.fillRect(0, y, 512, 4 + r() * 5);
    }
    sporco(g, 0, 0, 512, 512, 902, 0.05, 340);

    // Q_TR: Mattoni faccia a vista per zoccolo palazzina uffici
    g.fillStyle = '#c4bab0'; g.fillRect(512, 0, 512, 512);
    for (let row = 0; row < 16; row++) {
      const py = row * 32, off = (row % 2) * 32;
      for (let col = -1; col <= 8; col++) {
        const px = 512 + col * 64 + off, sh = Math.round((r() - 0.5) * 26);
        g.fillStyle = `rgb(${156 + sh},${74 + Math.round(sh * 0.5)},${56 + Math.round(sh * 0.4)})`;
        g.fillRect(px + 2, py + 2, 60, 28);
      }
    }
    sporco(g, 512, 0, 512, 512, 903, 0.055, 260);

    // Q_BL: Cemento armato gettato in opera (rimessa e castello di manovra)
    g.fillStyle = '#aeb3b8'; g.fillRect(0, 512, 512, 512);
    for (let y = 512; y < 1024; y += 64) {
      const sh = Math.round((r() - 0.5) * 14);
      g.fillStyle = `rgb(${170 + sh},${175 + sh},${180 + sh})`;
      g.fillRect(0, y + 2, 512, 60);
      g.fillStyle = 'rgba(42,46,52,0.42)'; g.fillRect(0, y, 512, 2.5);
      // Fori distanziatori casseforme
      g.fillStyle = 'rgba(45,50,56,0.55)';
      for (let x = 32; x < 512; x += 64) g.fillRect(x, y + 30, 5, 5);
    }
    sporco(g, 0, 512, 512, 512, 904, 0.06, 320);

    // Q_BR: Foglie siepe verde naturale
    g.fillStyle = '#336234'; g.fillRect(512, 512, 512, 512);
    for (let i = 0; i < 650; i++) {
      const sh = Math.round((r() - 0.5) * 44);
      g.fillStyle = `rgb(${50 + sh},${102 + sh},${50 + Math.round(sh * 0.6)})`;
      g.fillRect(512 + r() * 504, 512 + r() * 504, 6 + r() * 14, 4 + r() * 10);
    }
  }),
  muriRough: texCanvas(512, 512, (g) => { g.fillStyle = 'rgb(205,205,205)'; g.fillRect(0, 0, 512, 512); }, true),

  // 2) Metallo / portoni sezionali a doghe / armadietti / palo acciaio (512x512)
  metallo: texCanvas(512, 512, (g) => {
    const r = rng(905);
    // Metà alta: pannelli orizzontali portoni sezionali (tintabile in rosso VF!)
    g.fillStyle = '#e8e8e6'; g.fillRect(0, 0, 512, 256);
    for (let y = 0; y < 256; y += 32) {
      g.fillStyle = 'rgba(20,24,28,0.42)'; g.fillRect(0, y, 512, 3);
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0, y + 3, 512, 2);
    }
    // Metà bassa: metallo spazzolato neutro (tintabile in acciaio, rosso, giallo, blu, verde!)
    g.fillStyle = '#dfe3e8'; g.fillRect(0, 256, 512, 256);
    for (let y = 256; y < 512; y += 3) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(28,32,38,0.07)';
      g.fillRect(0, y, 512, 1.5);
    }
    sporco(g, 0, 0, 512, 512, 906, 0.04, 180);
  }),
  metRough: texCanvas(512, 512, (g) => { g.fillStyle = 'rgb(102,102,102)'; g.fillRect(0, 0, 512, 512); }, true),

  // 3) Asfalto piazzale (top) + pavimento resina grigia rimessa con giunti (bottom) (512x512)
  suolo: texCanvas(512, 512, (g) => {
    const r = rng(907);
    // Top: asfalto vissuto piazzale
    g.fillStyle = '#4c5157'; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 650; i++) {
      const v = 64 + Math.round(r() * 34);
      g.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      g.fillRect(r() * 508, r() * 252, 2 + r() * 6, 2 + r() * 5);
    }
    // Bottom: pavimento resina grigia industriale rimessa
    g.fillStyle = '#8b929a'; g.fillRect(0, 256, 512, 256);
    g.strokeStyle = 'rgba(42,48,54,0.38)'; g.lineWidth = 2;
    for (let i = 0; i <= 8; i++) {
      g.beginPath(); g.moveTo(i * 64, 256); g.lineTo(i * 64, 512); g.stroke();
      g.beginPath(); g.moveTo(0, 256 + i * 32); g.lineTo(512, 256 + i * 32); g.stroke();
    }
    sporco(g, 0, 256, 512, 256, 908, 0.045, 220);
  }),
  suoloRough: texCanvas(512, 512, (g) => {
    g.fillStyle = 'rgb(225,225,225)'; g.fillRect(0, 0, 512, 256); // asfalto opaco
    g.fillStyle = 'rgb(96,96,96)'; g.fillRect(0, 256, 512, 256);   // resina lucida rimessa
  }, true),

  // 4) Insegna 9 m VIGILI DEL FUOCO, lavagna turni interna, bandiera italiana e plafoniere (1024x512)
  insegne: texCanvas(1024, 512, (g) => {
    // Metà alta (v 0.50..1.00): Insegna rossa VIGILI DEL FUOCO (ratio ~4:1, nitidissima!)
    g.fillStyle = '#c8102e'; g.fillRect(0, 0, 1024, 250);
    g.strokeStyle = '#ffffff'; g.lineWidth = 10; g.strokeRect(10, 10, 1004, 230);
    g.fillStyle = '#ffffff'; g.font = 'bold 88px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('VIGILI DEL FUOCO', 512, 128);

    // Basso sinistra (x 0..420, y 258..512): Bandiera italiana tricolore (verde, bianco, rosso)
    g.fillStyle = '#1b8a42'; g.fillRect(0, 258, 140, 254);
    g.fillStyle = '#f8f8f6'; g.fillRect(140, 258, 140, 254);
    g.fillStyle = '#c8102e'; g.fillRect(280, 258, 140, 254);

    // Basso centro (x 424..780, y 258..512): Lavagna turni squadra rimessa
    g.fillStyle = '#f2f4f6'; g.fillRect(424, 258, 356, 254);
    g.fillStyle = '#c8102e'; g.fillRect(424, 258, 356, 42);
    g.fillStyle = '#ffffff'; g.font = 'bold 20px sans-serif'; g.fillText('TURNO SQUADRA  •  115', 602, 280);
    g.fillStyle = '#222830'; g.font = 'bold 18px monospace'; g.textAlign = 'left';
    ['1. APS PRIMA PARTENZA : OK', '2. AUTOBOTTE 8000L   : OK', '3. AUTOSCALA 30M     : OK', '4. FUORISTRADA BOSCH.: OK'].forEach((t, i) => {
      g.fillText(t, 440, 336 + i * 40);
    });

    // Basso destra (x 784..1024, y 258..512): Plafoniera LED bianca calda
    g.fillStyle = '#fffdf4'; g.fillRect(784, 258, 240, 254);
  }),
};

const MATS = {
  muri:    new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.muri, roughnessMap: TEX.muriRough, roughness: 1.0, metalness: 0.04, vertexColors: true }),
  met:     new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.metallo, roughnessMap: TEX.metRough, roughness: 1.0, metalness: 0.65, vertexColors: true }),
  suolo:   new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.suolo, roughnessMap: TEX.suoloRough, roughness: 1.0, metalness: 0.06, vertexColors: true }),
  vetro:   new THREE.MeshStandardMaterial({ color: 0x486e86, roughness: 0.08, metalness: 0.28, transparent: true, opacity: 0.44, vertexColors: true }),
  insegne: new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.insegne, roughness: 0.28, metalness: 0.08, emissive: 0xffffff, emissiveMap: TEX.insegne, emissiveIntensity: 0.35, vertexColors: true }),
};

const UV = {
  intonaco: [0.015, 0.515, 0.485, 0.985],
  mattoni:  [0.515, 0.515, 0.985, 0.985],
  cemento:  [0.015, 0.015, 0.485, 0.485],
  siepe:    [0.515, 0.015, 0.985, 0.485],
  sezionale:[0.015, 0.515, 0.985, 0.985],
  metallo:  [0.015, 0.015, 0.985, 0.485],
  asfalto:  [0.015, 0.515, 0.985, 0.985],
  resina:   [0.015, 0.015, 0.985, 0.485],
  insegna:  [0.010, 0.520, 0.990, 0.990],
  bandiera: [0.005, 0.010, 0.405, 0.490],
  lavagna:  [0.420, 0.010, 0.758, 0.490],
  plaf:     [0.775, 0.010, 0.990, 0.490],
};

const COL = {
  vfRosso: [0.82, 0.08, 0.17],
  giallo:  [0.96, 0.78, 0.12],
  bianco:  [0.95, 0.95, 0.94],
  scuro:   [0.20, 0.22, 0.26],
  acciaio: [0.84, 0.87, 0.90],
  blu:     [0.16, 0.34, 0.58],
};

// ============================================================================
// BUILDER (con spigoli smussati e vertexColors AO)
// ============================================================================
function makeBevelBox(w, h, d, r) {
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
    if (y < 0.70) ao *= 0.80 + 0.20 * Math.max(0, y / 0.70);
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
    this.add(this.d < 2 ? new THREE.BoxGeometry(w, h, d) : makeBevelBox(w, h, d, r), k, uv, tint);
    this.pop();
  }
  cyl(k, rt, rb, h, s = 12, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, uv = null, tint = null) {
    const ss = this.d === 0 ? Math.min(6, s) : (this.d === 1 ? Math.max(6, Math.round(s * 0.6)) : s);
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.CylinderGeometry(rt, rb, h, ss), k, uv, tint); this.pop();
  }
  plane(k, w, h, x, y, z, ry = 0, rx = 0, uv = null, tint = null) {
    this.push(x, y, z, ry, rx, 0); this.add(new THREE.PlaneGeometry(w, h), k, uv, tint); this.pop();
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

// Coordinate chiave del lotto 60 x 45 m (X: -30..+30, Z: -22.5..+22.5, uscita +Z):
// Rimessa 28 x 14 x 6.5 m: centrata a x = -6, z = -11 (X: -20..+8, Z: -18..-4, fronte portoni a z = -4!)
// Palazzina uffici 16 x 12 x 7.6 m: accanto a destra, x = +16, z = -11 (X: +8..+24, Z: -17..-5)
// Castello di manovra 5.6 x 5.6 x 14 m: a sinistra del piazzale, x = -23.5, z = +2.5
// 4 portoni rossi 4.0 x 4.2 m ai centri X = -15.6, -9.2, -2.8, +3.6 (passo 6.4 m, 4 corsie libere 4 x 10 m dentro Z = -15..-5!)
const BAY_X = [-15.6, -9.2, -2.8, 3.6];
const Z_PORTONI = -4.0;

function creaCasermaVF(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);

  // ==========================================================================
  // 1) PIAZZALE 60 x 45 m, RECINZIONE, SIEPE PERIMETRALE E USCITA LARGA 12 m (+Z)
  // ==========================================================================
  b.box('suolo', 60, 0.04, 45, 0, 0.02, 0, 0, 0, 0, UV.asfalto);
  // Recinzione bassa in cemento + siepe verde lungo i 4 lati lasciando varco uscita 12 m su +Z (X: -6..+6)
  b.box('muri', 60, 0.95, 0.35, 0, 0.475, -22.3, 0, 0, 0, UV.cemento);
  b.box('muri', 0.35, 0.95, 45, -29.8, 0.475, 0, 0, 0, 0, UV.cemento);
  b.box('muri', 0.35, 0.95, 45,  29.8, 0.475, 0, 0, 0, 0, UV.cemento);
  b.box('muri', 24, 0.95, 0.35, -18, 0.475, 22.3, 0, 0, 0, UV.cemento);
  b.box('muri', 24, 0.95, 0.35,  18, 0.475, 22.3, 0, 0, 0, UV.cemento);
  // Pilastri ingresso uscita 12 m + siepi verdi perimetrali
  b.bevel('muri', 0.65, 2.1, 0.65, -6.2, 1.05, 22.2, 0.04, 0, 0, 0, UV.cemento);
  b.bevel('muri', 0.65, 2.1, 0.65,  6.2, 1.05, 22.2, 0.04, 0, 0, 0, UV.cemento);
  if (d >= 1) {
    b.box('muri', 22.6, 1.15, 0.95, -18.2, 0.60, 21.4, 0, 0, 0, UV.siepe);
    b.box('muri', 22.6, 1.15, 0.95,  18.2, 0.60, 21.4, 0, 0, 0, UV.siepe);
    b.box('muri', 0.95, 1.15, 42.0, -29.0, 0.60, 0, 0, 0, 0, UV.siepe);
    b.box('muri', 0.95, 1.15, 42.0,  29.0, 0.60, 0, 0, 0, 0, UV.siepe);
    // Righe gialle sul piazzale (corsie guida uscita mezzi dai 4 portoni verso il varco +Z!)
    for (const bx of BAY_X) {
      b.box('met', 0.16, 0.015, 14.0, bx - 2.1, 0.048, 3.2, 0, 0, 0, UV.metallo, COL.giallo);
      b.box('met', 0.16, 0.015, 14.0, bx + 2.1, 0.048, 3.2, 0, 0, 0, UV.metallo, COL.giallo);
    }
    // Strisce zebra gialle d'uscita al varco +Z
    for (let x = -5.4; x <= 5.41; x += 1.2) b.box('met', 0.55, 0.015, 1.8, x, 0.048, 21.0, 0, 0, 0, UV.metallo, COL.giallo);
    // Pennone con bandiera italiana (x = +12.5, z = +10.5)
    b.cyl('muri', 0.55, 0.65, 0.35, 10, 12.5, 0.175, 10.5, 0, 0, 0, UV.cemento);
    b.cyl('met', 0.055, 0.085, 10.5, 8, 12.5, 5.4, 10.5, 0, 0, 0, UV.metallo, COL.acciaio);
    b.box('insegne', 2.4, 1.5, 0.04, 13.7, 9.8, 10.5, 0, 0, 0, UV.bandiera);
    // Idrante rosso a colonnina sul piazzale (x = -17.5, z = +13.5)
    b.cyl('met', 0.16, 0.18, 0.88, 10, -17.5, 0.44, 13.5, 0, 0, 0, UV.metallo, COL.vfRosso);
    b.cyl('met', 0.21, 0.16, 0.14, 10, -17.5, 0.92, 13.5, 0, 0, 0, UV.metallo, COL.vfRosso);
    b.cyl('met', 0.06, 0.06, 0.46, 8, -17.5, 0.66, 13.5, 0, 0, Math.PI / 2, UV.metallo, COL.acciaio);
  }

  // ==========================================================================
  // 2) RIMESSA 28 x 14 x 6.5 m (X: -20..+8, Z: -18..-4, fronte portoni z = -4)
  // ==========================================================================
  const rx = -6, rz = -11, rW = 28, rD = 14, rH = 6.5;
  // Pavimento interno in resina grigia con righe gialle che delimitano 4 corsie libere di 4 x 10 m!
  b.box('suolo', rW - 0.2, 0.06, rD - 0.2, rx, 0.05, rz, 0, 0, 0, UV.resina);
  // Copertura + parete fondo (-Z = -18) + parete ovest (-X = -20) + parete est (+X = +8 con porta verso uffici)
  b.bevel('muri', rW + 0.6, 0.45, rD + 0.6, rx, rH - 0.12, rz, 0.05, 0, 0, 0, UV.cemento);
  b.box('muri', rW, rH, 0.36, rx, rH / 2, -18.0, 0, 0, 0, UV.cemento);
  b.box('muri', 0.36, rH, rD, -20.0, rH / 2, rz, 0, 0, 0, UV.cemento);
  b.box('muri', 0.36, rH, rD - 3.0, 8.0, rH / 2, rz - 1.5, 0, 0, 0, UV.cemento); // lascia passaggio verso palazzina
  // Facciata anteriore rimessa (z = -4.0): 5 montanti in cemento + fascia alta 4.2..6.5 m + INSEGNA ROSSA 9 m!
  const pilX = [-19.4, -12.4, -6.0, 0.4, 7.2];
  for (const px of pilX) {
    const pw = (px === -19.4 || px === 7.2) ? 1.55 : 2.35;
    b.bevel('muri', pw, 4.25, 0.46, px, 2.125, Z_PORTONI, 0.04, 0, 0, 0, UV.cemento);
  }
  b.bevel('muri', rW, rH - 4.2, 0.42, rx, 4.2 + (rH - 4.2) / 2, Z_PORTONI, 0.04, 0, 0, 0, UV.cemento);
  // INSEGNA ROSSA LUNGA 9 m con lettere bianche VIGILI DEL FUOCO!
  b.bevel('met', 9.2, 1.52, 0.22, rx, 5.42, Z_PORTONI + 0.28, 0.03, 0, 0, 0, UV.metallo, COL.vfRosso);
  b.plane('insegne', 8.95, 1.32, rx, 5.42, Z_PORTONI + 0.40, 0, 0, UV.insegna);

  // INTERNO RIMESSA (4 corsie libere 4 x 10 m, armadietti rossi aperti con giacconi/elmi, palo discesa, compressore, lavagna, plafoniere!)
  if (d >= 1) {
    // Righe gialle corsie interne (4 x 10 m ciascuna) + travi e plafoniere LED a soffitto
    for (const bx of BAY_X) {
      b.box('met', 0.14, 0.015, 10.4, bx - 2.05, 0.085, -10.5, 0, 0, 0, UV.metallo, COL.giallo);
      b.box('met', 0.14, 0.015, 10.4, bx + 2.05, 0.085, -10.5, 0, 0, 0, UV.metallo, COL.giallo);
      b.box('insegne', 0.36, 0.04, 3.2, bx, rH - 0.38, -11.0, 0, 0, 0, UV.plaf);
    }
    // 6 Armadietti rossi APERTI lungo parete fondo (-Z = -17.3) con vano aperto, GIACCONI e ELMI visibili!
    for (let i = 0; i < (d === 2 ? 6 : 3); i++) {
      const ax = -16.8 + i * 2.4;
      b.bevel('met', 0.88, 2.05, 0.56, ax, 1.05, -17.46, 0.015, 0, 0, 0, UV.metallo, COL.vfRosso);
      b.box('met', 0.72, 1.82, 0.04, ax, 1.05, -17.16, 0, 0, 0, UV.metallo, COL.scuro);
      // Giaccone appeso (blu/scuro con doppia banda gialla alta visibilità!) + elmo giallo sulla mensola superiore!
      b.box('met', 0.48, 0.88, 0.14, ax, 1.08, -17.10, 0, 0, 0, UV.metallo, COL.blu);
      b.box('met', 0.50, 0.11, 0.16, ax, 0.90, -17.09, 0, 0, 0, UV.metallo, COL.giallo);
      b.box('met', 0.50, 0.09, 0.16, ax, 1.24, -17.09, 0, 0, 0, UV.metallo, COL.giallo);
      b.cyl('met', 0.15, 0.19, 0.18, 8, ax, 1.80, -17.10, 0, 0, 0, UV.metallo, COL.giallo);
    }
    // PALO DI DISCESA in acciaio inox lucido dal mezzanino (lato est x = +6.9, z = -15.8) con tappetino gomma alla base!
    b.cyl('met', 0.52, 0.54, 0.08, 12, 6.9, 0.09, -15.8, 0, 0, 0, UV.metallo, COL.scuro);
    b.cyl('met', 0.055, 0.055, 6.1, 10, 6.9, 3.1, -15.8, 0, 0, 0, UV.metallo, COL.acciaio);
    // COMPRESSORE aria respiratori (bombola orizzontale blu + motore + manometro a x = +4.2, z = -17.2)
    b.cyl('met', 0.34, 0.34, 1.45, 10, 4.2, 0.56, -17.2, 0, 0, Math.PI / 2, UV.metallo, COL.blu);
    b.bevel('met', 0.52, 0.44, 0.44, 4.2, 1.08, -17.2, 0.02, 0, 0, 0, UV.metallo, COL.scuro);
    // Lavagna turni sulla parete fondo (x = +1.0, z = -17.75)
    b.bevel('met', 2.2, 1.45, 0.06, 1.0, 1.95, -17.76, 0.015, 0, 0, 0, UV.metallo, COL.scuro);
    b.plane('insegne', 2.05, 1.30, 1.0, 1.95, -17.72, 0, 0, UV.lavagna);
  }

  // ==========================================================================
  // 3) PALAZZINA UFFICI 16 x 12 m A 2 PIANI (X: +8..+24, Z: -17..-5, H = 7.4 m)
  // Intonaco chiaro, zoccolo in mattoni, finestre con telaio su TUTTI E 4 I LATI!
  // ==========================================================================
  const ux = 16, uz = -11, uW = 16, uD = 12, uH = 7.4;
  b.bevel('muri', uW, uH, uD, ux, uH / 2, uz, 0.05, 0, 0, 0, UV.intonaco);
  b.bevel('muri', uW + 0.24, 1.35, uD + 0.24, ux, 0.675, uz, 0.04, 0, 0, 0, UV.mattoni);
  b.bevel('muri', uW + 0.52, 0.36, uD + 0.52, ux, uH, uz, 0.04, 0, 0, 0, UV.cemento);
  // Ingresso uffici sul fronte (+Z = -5) con pensilina + porta vetrata
  b.box('vetro', 2.4, 2.6, 0.14, ux, 1.35, uz + uD / 2 + 0.04);
  b.bevel('met', 3.4, 0.16, 1.4, ux, 2.85, uz + uD / 2 + 0.72, 0.02, 0, 0, 0, UV.metallo, COL.vfRosso);
  if (d >= 1) {
    // Finestre su TUTTI E 4 I LATI (2 piani!)
    const fin = (x, y, z, ry) => {
      b.push(x, y, z, ry);
      b.box('vetro', 1.55, 1.55, 0.08, 0, 0, 0.02);
      b.box('muri', 1.75, 0.12, 0.22, 0, -0.82, 0.06, 0, 0, 0, UV.cemento);
      b.box('met', 0.06, 1.55, 0.10, 0, 0, 0.04, 0, 0, 0, UV.metallo, COL.scuro);
      b.box('met', 1.55, 0.06, 0.10, 0, 0, 0.04, 0, 0, 0, UV.metallo, COL.scuro);
      b.pop();
    };
    for (const fy of [2.15, 5.25]) {
      for (const fx of [ux - 5.4, ux - 2.6, ux + 2.6, ux + 5.4]) {
        fin(fx, fy, uz + uD / 2, 0);
        fin(fx, fy, uz - uD / 2, Math.PI);
      }
      if (fy > 4) { fin(ux, fy, uz + uD / 2, 0); fin(ux, fy, uz - uD / 2, Math.PI); }
      for (const fz of [uz - 3.6, uz, uz + 3.6]) {
        fin(ux + uW / 2, fy, fz, Math.PI / 2);
        if (fy > 4) fin(ux - uW / 2, fy, fz, -Math.PI / 2);
      }
    }
  }

  // ==========================================================================
  // 4) CASTELLO DI MANOVRA IN CEMENTO ALTO 14 m CON FINESTRE VUOTE E SCALE! (x = -23.5, z = +2.5)
  // ==========================================================================
  const tx = -23.5, tz = 2.5, tW = 5.4, tD = 5.4, tH = 14.0;
  if (d === 0) {
    b.box('muri', tW, tH, tD, tx, tH / 2, tz, 0, 0, 0, UV.cemento);
  } else {
    const nPl = 4, hPl = tH / nPl;
    for (let p = 0; p < nPl; p++) {
      const y0 = p * hPl;
      b.box('muri', tW, 0.24, tD, tx, y0 + 0.12, tz, 0, 0, 0, UV.cemento);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        b.box('muri', 0.65, hPl, 0.65, tx + sx * (tW / 2 - 0.32), y0 + hPl / 2, tz + sz * (tD / 2 - 0.32), 0, 0, 0, UV.cemento);
      }
      b.box('muri', tW, 1.05, 0.28, tx, y0 + 0.525, tz + tD / 2 - 0.14, 0, 0, 0, UV.cemento);
      b.box('muri', tW, 0.75, 0.28, tx, y0 + hPl - 0.375, tz + tD / 2 - 0.14, 0, 0, 0, UV.cemento);
      b.box('muri', 0.28, 1.05, tD, tx + tW / 2 - 0.14, y0 + 0.525, tz, 0, 0, 0, UV.cemento);
      b.box('muri', 0.28, 0.75, tD, tx + tW / 2 - 0.14, y0 + hPl - 0.375, tz, 0, 0, 0, UV.cemento);
      b.box('muri', 0.28, hPl, tD, tx - tW / 2 + 0.14, y0 + hPl / 2, tz, 0, 0, 0, UV.cemento);
      b.box('muri', tW, hPl, 0.28, tx, y0 + hPl / 2, tz - tD / 2 + 0.14, 0, 0, 0, UV.cemento);
      b.box('met', 1.15, 0.12, 3.8, tx - 1.1, y0 + hPl * 0.5, tz, 0, (p % 2 === 0 ? 0.68 : -0.68), 0, UV.metallo, COL.scuro);
      b.box('met', 0.08, 0.85, 3.8, tx - 0.52, y0 + hPl * 0.5 + 0.45, tz, 0, (p % 2 === 0 ? 0.68 : -0.68), 0, UV.metallo, COL.vfRosso);
    }
    b.bevel('muri', tW + 0.4, 0.36, tD + 0.4, tx, tH + 0.18, tz, 0.04, 0, 0, 0, UV.cemento);
    // Ringhiera completa con montanti verticali ancorati alla soletta (mai flottante!) + scala esterna!
    for (const sx of [-1, 1]) {
      b.box('met', 0.05, 0.05, tD, tx + sx * (tW / 2), tH + 1.25, tz, 0, 0, 0, UV.metallo, COL.vfRosso);
      b.box('met', 0.04, 0.04, tD, tx + sx * (tW / 2), tH + 0.78, tz, 0, 0, 0, UV.metallo, COL.vfRosso);
    }
    for (const sz of [-1, 1]) {
      b.box('met', tW, 0.05, 0.05, tx, tH + 1.25, tz + sz * (tD / 2), 0, 0, 0, UV.metallo, COL.vfRosso);
      b.box('met', tW, 0.04, 0.04, tx, tH + 0.78, tz + sz * (tD / 2), 0, 0, 0, UV.metallo, COL.vfRosso);
    }
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 0, 1]) {
      if (sx === 0 && sz === 0) continue;
      b.cyl('met', 0.028, 0.028, 0.96, 6, tx + sx * (tW / 2), tH + 0.80, tz + sz * (tD / 2), 0, 0, 0, UV.metallo, COL.vfRosso);
    }
    for (const lx of [-0.28, 0.28]) b.cyl('met', 0.028, 0.028, tH - 0.5, 6, tx + 1.85 + lx, tH / 2, tz + tD / 2 + 0.18, 0, 0, 0, UV.metallo, COL.vfRosso);
    if (d === 2) {
      for (let ry = 0.6; ry < tH - 0.2; ry += 0.65) b.cyl('met', 0.016, 0.016, 0.56, 5, tx + 1.85, ry, tz + tD / 2 + 0.18, 0, 0, Math.PI / 2, UV.metallo, COL.acciaio);
    }
  }

  g.add(b.buildMesh('struttura_caserma_vf'));

  // ==========================================================================
  // 5) 4 PORTONI ROSSI SEZIONALI 4.0 x 4.2 m CON OBLÒ — PEZZI SEPARATI portone_1..4!
  // Perno in alto (y = 4.2) o centrato al centro del pannello: li posizioniamo a (bx, 2.1, Z_PORTONI)
  // così portone.position.y può salire fluidamente per aprirsi!
  // ==========================================================================
  for (let i = 0; i < 4; i++) {
    const bp = new Builder(q);
    // Pannello sezionale rosso 4.0 x 4.2 m con doghe orizzontali
    bp.bevel('met', 4.0, 4.2, 0.12, 0, 0, 0, 0.02, 0, 0, 0, UV.sezionale, COL.vfRosso);
    if (d >= 1) {
      // 4 Oblò vetrati nella fila superiore del portone con cornice scura + maniglione inferiore!
      for (const ox of [-1.35, -0.45, 0.45, 1.35]) {
        bp.box('met', 0.66, 0.46, 0.15, ox, 0.85, 0, 0, 0, 0, UV.metallo, COL.scuro);
        bp.box('vetro', 0.56, 0.36, 0.17, ox, 0.85, 0);
      }
      bp.box('met', 3.96, 0.14, 0.14, 0, -2.03, 0, 0, 0, 0, UV.metallo, COL.scuro); // guarnizione gomma bassa
      bp.box('met', 0.32, 0.05, 0.08, 0, -1.55, 0.08, 0, 0, 0, UV.metallo, COL.acciaio); // maniglia
    }
    const mp = bp.buildMesh(`portone_${i + 1}`);
    mp.position.set(BAY_X[i], 2.10, Z_PORTONI);
    g.add(mp);
  }

  return g;
}

export const MODELLI = {
  caserma_vf: {
    crea: creaCasermaVF,
    larghezza: 60.0,
    profondita: 45.0,
    lunghezza: 45.0,
    altezza: 14.4,
    // 4 corsie libere dentro la rimessa (4 x 10 m) rivolte verso l'uscita (+Z -> yaw = -Math.PI/2 con muso +X)
    posti_mezzi: [
      { x: -15.6, z: -10.5, yaw: -Math.PI / 2 },
      { x:  -9.2, z: -10.5, yaw: -Math.PI / 2 },
      { x:  -2.8, z: -10.5, yaw: -Math.PI / 2 },
      { x:   3.6, z: -10.5, yaw: -Math.PI / 2 },
    ],
    uscita: { x: 0.0, z: 22.5 },
  },
};
