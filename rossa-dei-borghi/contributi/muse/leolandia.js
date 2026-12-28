// Leolandia — cittadina di montagna innevata
// Modelli per La Rossa dei Borghi (contributi/muse). File autonomo: nessun
// file condiviso, helper duplicati di proposito in ogni file citta'.
// Formato: MODELLI = { nome: { crea(qualita), larghezza, profondita, altezza } }
// qualita: 'alta' | 'media' | 'leggera'. Metri, Y in alto, base a y=0,
// centrato in x=0/z=0, facciata principale verso +Z.
// Geometrie unite per materiale (mergeGeometries): max 6 mesh per modello.
// Dettaglio GRANDE e leggibile a distanza: finestre calde con persiane
// colorate, balconi profondi a doghe spesse, tetti di neve spessi con
// gronde molto sporgenti, portali con pensilina e lanterne.
// Niente luci, niente timer, niente marchi o attivita' reali.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DET = { alta: 2, media: 1, leggera: 0 };
const det = q => (q in DET ? DET[q] : 1);
const seg = (q, a, m, l) => (q === 'alta' ? a : q === 'leggera' ? l : m);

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
  toro(k, R, t, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 20, arco = Math.PI * 2) {
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.TorusGeometry(R, t, 4, s, arco), k); this.pop();
  }
  // Prisma a due falde: colmo lungo Z, base a y (ruota con ry per colmo X).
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
    const bb = new THREE.Box3().setFromObject(interno);
    const centro = bb.getCenter(new THREE.Vector3());
    interno.position.set(-centro.x, -bb.min.y, -centro.z);
    const gruppo = new THREE.Group();
    gruppo.add(interno);
    return gruppo;
  }
}

// ---- Texture ad alto contrasto (scala grande, leggibile) ----
const rnd = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const texLegno = texCanvas(512, 512, (g, w, h) => {
  // Tronchi orizzontali spessi: luce calda sopra, ombra profonda sotto.
  g.fillStyle = '#4a2c12'; g.fillRect(0, 0, w, h);
  const rh = 64;
  for (let r = 0; r < h / rh; r++) {
    const y = r * rh, tono = 0.88 + rnd(r * 3.1) * 0.3;
    const grad = g.createLinearGradient(0, y, 0, y + rh);
    grad.addColorStop(0, `rgb(${238 * tono | 0},${178 * tono | 0},${112 * tono | 0})`);
    grad.addColorStop(0.5, `rgb(${205 * tono | 0},${138 * tono | 0},${76 * tono | 0})`);
    grad.addColorStop(1, `rgb(${140 * tono | 0},${88 * tono | 0},${44 * tono | 0})`);
    g.fillStyle = grad; g.fillRect(0, y, w, rh - 7);
    g.fillStyle = 'rgba(46,26,8,0.95)'; g.fillRect(0, y + rh - 8, w, 8);
    g.fillStyle = 'rgba(255,232,190,0.5)'; g.fillRect(0, y + 2, w, 5);
    for (let i = 0; i < 26; i++) {
      const n = r * 100 + i;
      g.fillStyle = rnd(n) > 0.45 ? `rgba(96,54,18,${0.25 + rnd(n + 1) * 0.3})` : 'rgba(255,220,170,0.30)';
      g.fillRect(rnd(n + 2) * w, y + 8 + rnd(n + 3) * (rh - 22), 40 + rnd(n + 4) * 140, 3);
    }
    for (let i = 0; i < 3; i++) {
      const n = r * 40 + i, kx = rnd(n + 5) * w, ky = y + 16 + rnd(n + 6) * (rh - 32);
      g.fillStyle = 'rgba(70,40,14,0.9)';
      g.beginPath(); g.ellipse(kx, ky, 10, 6.5, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(110,66,26,0.75)'; g.lineWidth = 3;
      g.beginPath(); g.ellipse(kx, ky, 17, 11, 0, 0, 7); g.stroke();
    }
    const giunto = ((r % 3) * 173 + 60) % w;
    g.fillStyle = 'rgba(46,26,8,0.85)'; g.fillRect(giunto, y, 6, rh - 7);
  }
}, 2, 2);
const texPietra = texCanvas(512, 512, (g, w, h) => {
  // Blocchi grandi, grigi contrastati, fughe scure spesse.
  g.fillStyle = '#3f444a'; g.fillRect(0, 0, w, h);
  const rh = 86;
  for (let r = 0; r < h / rh; r++) {
    let x = r % 2 ? -80 : 0, i = 0;
    while (x < w) {
      const n = r * 31 + i * 7;
      const bw = 128 + rnd(n) * 70, v = 150 + rnd(n + 1) * 80;
      g.fillStyle = `rgb(${v | 0},${v + 6 | 0},${v + 16 | 0})`;
      g.fillRect(x + 6, r * rh + 6, bw - 12, rh - 12);
      g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(x + 6, r * rh + 6, bw - 12, 7);
      g.fillStyle = 'rgba(24,28,34,0.45)'; g.fillRect(x + 6, r * rh + rh - 14, bw - 12, 8);
      for (let s = 0; s < 30; s++) {
        const m = n * 13 + s;
        g.fillStyle = rnd(m) > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(30,34,40,0.28)';
        g.fillRect(x + 10 + rnd(m + 1) * (bw - 22), r * rh + 10 + rnd(m + 2) * (rh - 22), 5, 5);
      }
      x += bw; i++;
    }
  }
}, 2, 1);
const texNeve = texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 700; i++) {
    g.fillStyle = rnd(i) > 0.55 ? 'rgba(255,255,255,1)' : 'rgba(170,200,232,0.4)';
    g.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 3, 3);
  }
  for (let i = 0; i < 22; i++) {
    g.fillStyle = 'rgba(185,212,242,0.22)';
    g.beginPath(); g.ellipse(rnd(i + 9) * w, rnd(i + 10) * h, 30 + rnd(i) * 44, 8, 0.3, 0, 7); g.fill();
  }
}, 2, 2);
const texIntonaco = texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = '#fff6e2'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1200; i++) {
    g.fillStyle = rnd(i + 40) > 0.5 ? 'rgba(255,252,242,0.35)' : 'rgba(214,182,130,0.28)';
    g.fillRect(rnd(i + 41) * w, rnd(i + 42) * h, 4, 4);
  }
}, 3, 3);
// Colori saturi: leggibili anche senza texture (raster/prova).
const MATS = {
  legno: mat(0xaa6834, { map: texLegno, r: 0.9 }),
  pietra: mat(0x8f979f, { map: texPietra, r: 0.95 }),
  neve: mat(0xffffff, { map: texNeve, r: 0.9, e: 0x36455c, ei: 0.22 }),
  vetro: mat(0xffc266, { r: 0.18, m: 0.2, e: 0xff8c1a, ei: 0.9 }),
  scuro: mat(0x4a2c17, { r: 0.92 }),
  muro: mat(0xf6e3bc, { map: texIntonaco, r: 0.9 }),
  accento: mat(0xd42a20, { r: 0.55 }),
  verde: mat(0x1e6b34, { r: 0.9 }),
  blu: mat(0x2456a8, { r: 0.6 }),
  metallo: mat(0xa9bccb, { r: 0.4, m: 0.75 }),
};

// ---- Elementi grandi e leggibili ----
// Finestra GRANDE: telaio bianco spesso, vetro caldo luminoso, croce,
// persiane colorate larghe con stecche, davanzale con neve, fioriera.
function finestra(b, q, x, y, z, w, h, ry = 0, op = {}) {
  const d = det(q), kp = op.persiane || null;
  b.push(x, y, z, ry);
  if (d === 0) {
    if (kp) b.box(kp, w + 1.05, h + 0.24, 0.1, 0, 0, -0.03);
    b.box('neve', w + 0.3, h + 0.3, 0.16, 0, 0, 0);
    b.box('vetro', w, h, 0.08, 0, 0, 0.05);
  } else {
    b.box('neve', w + 0.36, h + 0.36, 0.18, 0, 0, 0);
    b.box('vetro', w, h, 0.08, 0, 0, 0.06);
    b.box('neve', 0.11, h, 0.1, 0, 0, 0.07);            // montante
    b.box('neve', w, 0.11, 0.1, 0, h * 0.1, 0.07);      // traverso
    b.box('neve', w + 0.55, 0.14, 0.38, 0, -h / 2 - 0.2, 0.1); // davanzale
    if (d === 2) b.box('neve', w + 0.6, 0.2, 0.42, 0, h / 2 + 0.3, 0.08); // neve sopra
    if (kp) for (const s of [-1, 1]) {
      const px = s * (w / 2 + w * 0.3 + 0.1);
      b.box(kp, w * 0.52, h + 0.24, 0.1, px, 0, 0.05);
      if (d === 2) for (const i of [-0.32, 0.32])
        b.box('scuro', w * 0.4, 0.1, 0.05, px, i * h, 0.11); // stecche
    }
    if (op.fioriera && d === 2) {
      b.box(op.fioriera, w + 0.3, 0.3, 0.4, 0, -h / 2 - 0.42, 0.18);
      for (let i = 0; i < 3; i++) {
        const fx = -w / 2 + ((i + 0.5) * w) / 3;
        b.box(op.fiori || 'accento', 0.28, 0.28, 0.28, fx, -h / 2 - 0.18, 0.2, i * 0.7);
      }
    }
  }
  b.pop();
}
// Finestra semplice (fianchi/retro): telaio spesso + vetro caldo.
function finestraSemplice(b, q, x, y, z, w, h, ry = 0) {
  const d = det(q);
  b.push(x, y, z, ry);
  b.box('neve', w + 0.28, h + 0.28, 0.16, 0, 0, 0);
  b.box('vetro', w, h, 0.08, 0, 0, 0.05);
  if (d > 0) { b.box('neve', 0.1, h, 0.08, 0, 0, 0.09); b.box('neve', w, 0.1, 0.08, 0, 0, 0.09); }
  if (d === 2) b.box('neve', w + 0.44, 0.16, 0.34, 0, -h / 2 - 0.2, 0.08);
  b.pop();
}
// Balcone PROFONDO: soletta spessa, fascia colorata, parapetto a doghe
// spesse evidenti, corrimano con neve, mensole diagonali, fioriere grandi.
function balcone(b, q, x, y, z, w, prof = 1.5, ry = 0, kFascia = 'accento') {
  const d = det(q);
  b.push(x, y, z, ry);
  b.box('legno', w, 0.26, prof, 0, -0.13, prof / 2);                 // soletta
  b.box(kFascia, w, 0.3, 0.14, 0, -0.13, prof - 0.02);               // fascia
  if (d === 0) {
    b.box('legno', w, 0.95, 0.14, 0, 0.48, prof - 0.07);              // parapetto pieno
    b.box('neve', w, 0.16, 0.24, 0, 1.02, prof - 0.07);
  } else {
    const alt = 1.05;
    b.box('scuro', w, 0.16, 0.18, 0, alt, prof - 0.08);               // corrimano spesso
    b.box('neve', w, 0.13, 0.26, 0, alt + 0.14, prof - 0.08);         // neve sopra
    b.box('scuro', w, 0.13, 0.13, 0, 0.16, prof - 0.08);
    const passo = d === 2 ? 0.82 : 1.35;
    const n = Math.max(2, Math.round(w / passo));
    for (let i = 0; i <= n; i++)
      b.box('legno', 0.11, alt, 0.11, -w / 2 + 0.12 + (i * (w - 0.24)) / n, alt / 2, prof - 0.08);
    for (const s of [-1, 1]) {
      b.box('scuro', 0.16, 0.16, prof, s * (w / 2 - 0.08), alt, prof / 2);
      b.box('neve', 0.24, 0.12, prof, s * (w / 2 - 0.08), alt + 0.13, prof / 2);
      const ns = Math.max(1, Math.round(prof / passo));
      for (let i = 1; i <= ns; i++)
        b.box('legno', 0.11, alt, 0.11, s * (w / 2 - 0.08), alt / 2, (i * prof) / (ns + 0.6));
      b.box('scuro', 0.2, 1.5, 0.2, s * (w / 2 - 0.55), -0.72, prof * 0.42, 0, 0.78); // mensola
    }
    if (d === 2) {
      const nm = Math.max(1, Math.round(w / 3.4));
      for (let i = 1; i < nm; i++)
        b.box('scuro', 0.18, 1.4, 0.18, -w / 2 + (i * w) / nm, -0.68, prof * 0.42, 0, 0.78);
      // fioriere grandi appese al parapetto, fiori evidenti
      const nl = Math.max(3, Math.round(w / 1.15));
      for (let i = 0; i <= nl; i++)
        b.box('vetro', 0.19, 0.19, 0.19, -w / 2 + 0.4 + (i * (w - 0.8)) / nl, -0.48 - 0.1 * Math.sin(i * 1.7), prof + 0.02, i * 0.6);
      const nf = Math.max(2, Math.round(w / 4.2));
      for (let i = 0; i < nf; i++) {
        const fx = -w / 2 + ((i + 0.5) * w) / nf;
        b.box(kFascia, 1.5, 0.34, 0.42, fx, 0.62, prof + 0.08);
        for (let j = -1; j <= 1; j++)
          b.box(j === 0 ? 'neve' : kFascia, 0.3, 0.3, 0.3, fx + j * 0.45, 0.92, prof + 0.1, j * 0.8 + i);
      }
    }
  }
  b.pop();
}
// Tetto con manto di neve SPESSO e gronda molto sporgente.
// colmoX=true: colmo lungo X (falde verso +-Z). w/dep = impronta muri.
function tettoNeve(b, q, w, dep, y, h, colmoX = true, sporg = 1.35, kFascia = 'scuro') {
  const d = det(q);
  const W = w + 2 * sporg, D = dep + 2 * sporg;
  // tavolato scuro sotto, neve spessa sopra (mai tetto nero: neve domina)
  if (colmoX) {
    b.tetto2(kFascia, D, h, W, 0, y, 0, Math.PI / 2);
    b.tetto2('neve', D + 0.34, h - 0.05, W + 0.34, 0, y + 0.34, 0, Math.PI / 2);
    b.cyl('neve', 0.24, 0.24, W + 0.2, seg(q, 10, 8, 6), 0, y + h + 0.3, 0, 0, 0, Math.PI / 2); // colmo
    for (const s of [-1, 1]) // fascia di gronda spessa
      b.box(kFascia, W, 0.34, 0.2, 0, y + 0.05, s * (D / 2 + 0.02));
    if (d === 2) for (const s of [-1, 1]) { // puntoni evidenti sotto gronda
      const n = Math.max(3, Math.round(W / 1.7));
      for (let i = 0; i <= n; i++)
        b.box('legno', 0.2, 0.2, 1.5, -W / 2 + 0.5 + (i * (W - 1)) / n, y - 0.3, s * (dep / 2 + sporg * 0.45), 0, s * 0.42);
    }
    if (d === 2) ghiaccioli(b, -W / 2 + 0.6, D / 2 + 0.1, W / 2 - 0.6, D / 2 + 0.1, y - 0.1, Math.round(W / 0.85));
  } else {
    b.tetto2(kFascia, W, h, D, 0, y, 0, 0);
    b.tetto2('neve', W + 0.34, h - 0.05, D + 0.34, 0, y + 0.34, 0, 0);
    b.cyl('neve', 0.24, 0.24, D + 0.2, seg(q, 10, 8, 6), 0, y + h + 0.3, 0, 0, Math.PI / 2);
    for (const s of [-1, 1])
      b.box(kFascia, 0.2, 0.34, D, s * (W / 2 + 0.02), y + 0.05, 0);
    if (d === 2) {
      ghiaccioli(b, W / 2 + 0.1, -D / 2 + 0.6, W / 2 + 0.1, D / 2 - 0.6, y - 0.1, Math.round(D / 0.85));
      ghiaccioli(b, -W / 2 - 0.1, -D / 2 + 0.6, -W / 2 - 0.1, D / 2 - 0.6, y - 0.1, Math.round(D / 0.85));
    }
  }
}
function ghiaccioli(b, x0, z0, x1, z1, y, n) {
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const lung = 0.5 + 0.45 * Math.abs(Math.sin(i * 2.39 + x0));
    b.cono('neve', 0.09, lung, 5, x0 + (x1 - x0) * t, y - lung / 2, z0 + (z1 - z0) * t, 0, Math.PI);
  }
}
function cumulo(b, q, x, z, r = 1.1, y = 0) {
  b.sfera('neve', r, x, y + r * 0.4, z, 1, 0.45, 0.88, seg(q, 8, 7, 5));
}
// Comignolo grande in pietra + fumo statico evidente.
function comignolo(b, q, x, y, z, k = 'pietra', kCappello = 'scuro') {
  const d = det(q);
  b.box(k, 0.95, 2.3, 0.95, x, y + 1.15, z);
  b.box('neve', 1.3, 0.32, 1.3, x, y + 2.45, z);
  b.box(kCappello, 0.62, 0.3, 0.62, x, y + 2.72, z);
  if (d > 0) {
    const puffi = d === 2
      ? [[0, 0.38, 0.46], [0.48, 0.82, 0.62], [1.05, 1.28, 0.8], [1.7, 1.75, 0.98]]
      : [[0, 0.38, 0.48], [0.58, 0.88, 0.7], [1.25, 1.4, 0.9]];
    for (const [dx, dy, r] of puffi)
      b.sfera('neve', r, x + dx, y + 2.8 + dy, z, 1.15, 0.85, 1, seg(q, 8, 7, 6));
  }
}
// Lanterna grande a muro: staffa, cappello con neve, vetro caldo.
function lanterna(b, q, x, y, z, ry = 0, k = 'scuro') {
  const d = det(q), s = seg(q, 9, 7, 5);
  b.push(x, y, z, ry);
  if (d > 0) b.box(k, 0.1, 0.1, 0.55, 0, 0.48, 0.26);
  b.cono(k, 0.42, 0.34, s, 0, 0.42, 0.5);
  if (d > 0) b.sfera('neve', 0.3, 0, 0.62, 0.5, 1, 0.45, 1, 7);
  b.cyl('vetro', 0.24, 0.28, 0.58, s, 0, 0, 0.5);
  if (d > 0) b.cyl(k, 0.3, 0.2, 0.12, s, 0, -0.36, 0.5);
  b.pop();
}
function lampione(b, q, x, z, kPalo = 'scuro', h = 3.6) {
  const d = det(q), s = seg(q, 10, 7, 5);
  if (d > 0) b.cyl(kPalo, 0.2, 0.28, 0.6, s, x, 0.3, z);
  b.cyl(kPalo, 0.07, 0.1, h - 0.4, s, x, 0.4 + (h - 0.4) / 2, z);
  b.sfera('vetro', 0.3, x, h + 0.1, z, 1, 1.18, 1, s);
  b.cono(kPalo, 0.48, 0.4, s, x, h + 0.55, z);
  if (d > 0) b.sfera('neve', 0.34, x, h + 0.78, z, 1, 0.45, 1, 7);
}
// Portale grande: porta colorata con oblò caldo, telaio bianco spesso,
// pensilina a falde con neve su mensole, scalinata larga, lanterne.
function portale(b, q, x, z, kPorta, w = 1.6, h = 2.6) {
  const d = det(q);
  b.push(x, 0, z);
  b.box('neve', w + 0.55, h + 0.4, 0.24, 0, (h + 0.4) / 2, 0);
  b.box(kPorta, w, h, 0.14, 0, h / 2, 0.09);
  b.box('vetro', w * 0.52, h * 0.34, 0.08, 0, h * 0.72, 0.17);   // oblò caldo
  b.box('neve', 0.09, h * 0.34, 0.06, 0, h * 0.72, 0.21);
  if (d > 0) {
    b.box('scuro', w * 0.72, h * 0.3, 0.06, 0, h * 0.28, 0.17);
    b.sfera('neve', 0.09, w / 2 - 0.22, h * 0.48, 0.22, 1, 1, 1, 8);
    for (const s of [-1, 1]) b.box('scuro', 0.24, h + 0.5, 0.34, s * (w / 2 + 0.42), (h + 0.5) / 2, 0.1);
  }
  // pensilina a due falde con neve spessa
  b.tetto2('scuro', w + 2.0, 0.85, 1.9, 0, h + 0.55, 0.75, 0);
  b.tetto2('neve', w + 2.2, 0.82, 2.1, 0, h + 0.82, 0.75, 0);
  if (d > 0) for (const s of [-1, 1])
    b.box('scuro', 0.18, 1.35, 0.18, s * (w / 2 + 0.72), h - 0.15, 1.25, 0, 0.72);
  // scalinata larga in pietra con neve ai lati
  b.box('pietra', w + 1.7, 0.22, 1.5, 0, 0.11, 0.95);
  if (d > 0) b.box('pietra', w + 1.1, 0.22, 1.0, 0, 0.3, 0.65);
  if (d > 0) for (const s of [-1, 1]) cumulo(b, q, s * (w / 2 + 1.05), 1.15, 0.55);
  if (d === 2) {
    b.toro('neve', 0.34, 0.11, 0, h * 0.45, 0.24, 0, 0, 0, 14);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      b.box('vetro', 0.13, 0.13, 0.13, Math.cos(a) * 0.34, h * 0.45 + Math.sin(a) * 0.34, 0.34, a);
    }
  }
  lanterna(b, q, -(w / 2 + 0.95), h - 0.25, 0.1);
  lanterna(b, q, w / 2 + 0.95, h - 0.25, 0.1);
  b.pop();
}
// Sci grandi appoggiati al muro + bastoncini.
function sci(b, q, x, z, ry = 0, k = 'accento', kBast = 'scuro') {
  b.push(x, 0, z, ry);
  for (const dx of [-0.2, 0.2]) {
    b.box(k, 0.19, 2.2, 0.06, dx, 1.05, 0.42, 0, -0.3);
    b.box(k, 0.19, 0.45, 0.06, dx, 0.18, 0.78, 0, -0.95);
    b.box('neve', 0.2, 0.3, 0.07, dx, 1.72, 0.24, 0, -0.3); // striscia chiara
  }
  if (det(q) === 2) for (const dx of [0.58, 0.76]) {
    b.cyl(kBast, 0.03, 0.03, 1.7, 5, dx, 0.82, 0.44, 0, -0.28);
    b.box(kBast, 0.12, 0.22, 0.12, dx, 1.64, 0.2);
  }
  b.pop();
}
// Legnaia grande: tronchi spessi, testate chiare, neve sopra.
function legnaia(b, q, x, z, ry = 0, righe = 4, colonne = 5) {
  const d = det(q), s = seg(q, 8, 6, 5);
  b.push(x, 0, z, ry);
  for (let r = 0; r < righe; r++) for (let i = 0; i < colonne; i++) {
    const lx = -((colonne - 1) * 0.44) / 2 + i * 0.44 + (r % 2) * 0.2;
    b.cyl('legno', 0.2, 0.2, 1.5, s, lx, 0.42 + r * 0.4, 0, 0, Math.PI / 2);
    if (d === 2) b.cyl('neve', 0.15, 0.15, 0.06, 5, lx, 0.42 + r * 0.4, 0.77, 0, Math.PI / 2);
  }
  b.box('neve', colonne * 0.44 + 0.7, 0.26, 1.9, 0, 0.42 + righe * 0.4 + 0.16, 0);
  b.pop();
}
// Pupazzo di neve GRANDE con sciarpa rossa e cappello.
function pupazzo(b, q, x, z, ry = 0, scala = 1.25, kSciarpa = 'accento', kScuro = 'scuro') {
  const s = seg(q, 9, 7, 6);
  b.push(x, 0, z, ry);
  b.sfera('neve', 0.72 * scala, 0, 0.58 * scala, 0, 1, 0.85, 1, s);
  b.sfera('neve', 0.52 * scala, 0, 1.45 * scala, 0, 1, 0.92, 1, s);
  b.sfera('neve', 0.38 * scala, 0, 2.18 * scala, 0, 1, 1, 1, s);
  b.toro(kSciarpa, 0.38 * scala, 0.11 * scala, 0, 1.86 * scala, 0, Math.PI / 2, 0, 0, 14);
  b.box(kSciarpa, 0.22 * scala, 0.6 * scala, 0.07, 0.3 * scala, 1.55 * scala, 0.44 * scala, 0, 0.15, 0.1);
  b.cono(kSciarpa, 0.1 * scala, 0.55 * scala, 7, 0, 2.16 * scala, 0.55 * scala, 0, Math.PI / 2);
  b.cyl(kScuro, 0.34 * scala, 0.36 * scala, 0.12 * scala, 12, 0, 2.5 * scala, 0); // tesa cappello
  b.cyl(kScuro, 0.24 * scala, 0.26 * scala, 0.42 * scala, 12, 0, 2.74 * scala, 0);
  b.sfera('neve', 0.26 * scala, 0, 2.98 * scala, 0, 1, 0.45, 1, 8);
  for (const sx of [-1, 1]) {
    b.sfera(kScuro, 0.055 * scala, sx * 0.14 * scala, 2.3 * scala, 0.34 * scala, 1, 1, 1, 6);
    b.cyl('legno', 0.045, 0.06, 1.25 * scala, 6, sx * 0.78 * scala, 1.7 * scala, 0, 0, 0, sx * 1.05);
  }
  for (let i = 0; i < 3; i++) b.sfera(kScuro, 0.06 * scala, 0, (1.62 - i * 0.28) * scala, (0.5 - i * 0.04) * scala, 1, 1, 1, 6);
  b.pop();
}
function cuore(b, q, x, y, z, scala = 1, k = 'accento') {
  const f = new THREE.Shape();
  f.moveTo(0, -0.55);
  f.bezierCurveTo(-1.05, 0.12, -0.62, 0.95, 0, 0.42);
  f.bezierCurveTo(0.62, 0.95, 1.05, 0.12, 0, -0.55);
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.14, bevelEnabled: false, curveSegments: seg(q, 12, 8, 5) });
  g.scale(scala, scala, 1);
  b.push(x, y, z); b.add(g, k); b.pop();
}
function stella(b, x, y, z, r = 0.8, k = 'vetro') {
  const f = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
    if (i === 0) f.moveTo(px, py); else f.lineTo(px, py);
  }
  f.closePath();
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.2, bevelEnabled: false });
  g.translate(0, 0, -0.1);
  b.push(x, y, z); b.add(g, k); b.pop();
}
// Insegna generica GRANDE: pannello colorato, bordo bianco, barre-lettera.
function insegna(b, q, x, y, z, w, k = 'accento', ry = 0, rx = 0) {
  const d = det(q);
  b.push(x, y, z, ry, rx);
  b.box('neve', w + 0.35, 1.25, 0.18, 0, 0, -0.04);
  b.box(k, w, 1.0, 0.2, 0, 0, 0.02);
  b.box('neve', w + 0.5, 0.22, 0.4, 0, 0.72, 0); // neve sopra
  if (d > 0) {
    const n = Math.max(3, Math.round(w / (d === 2 ? 1.5 : 1.9)));
    for (let i = 0; i < n; i++)
      b.box('neve', 0.85, 0.5, 0.08, -w / 2 + ((i + 0.5) * w) / n, 0, 0.15);
  }
  if (d === 2) for (let i = 0; i < Math.round(w / 1.1); i++)
    b.sfera('vetro', 0.09, -w / 2 + 0.5 + i * ((w - 1) / Math.max(2, Math.round(w / 1.1) - 1)), -0.78, 0.1, 1, 1, 1, 7);
  b.pop();
}
function bandiera(b, q, x, z, k = 'accento', kAsta = 'scuro', h = 5, ry = 0) {
  b.push(x, 0, z, ry);
  b.cyl(kAsta, 0.06, 0.08, h, 8, 0, h / 2, 0);
  b.box(k, 1.9, 1.1, 0.07, 1.0, h - 0.75, 0);
  if (det(q) > 0) b.box('neve', 1.9, 0.36, 0.09, 1.0, h - 0.75, 0);
  if (det(q) === 2) b.sfera('vetro', 0.13, 0, h + 0.12, 0, 1, 1, 1, 7);
  b.pop();
}
function panchina(b, q, x, z, ry = 0) {
  const d = det(q);
  b.push(x, 0, z, ry);
  if (d === 0) {
    b.box('metallo', 2.2, 0.5, 0.6, 0, 0.25, 0);
    b.box('legno', 2.4, 0.12, 0.7, 0, 0.56, 0);
    b.box('legno', 2.4, 0.55, 0.1, 0, 0.95, -0.36, 0, -0.16);
    b.box('neve', 2.3, 0.09, 0.6, 0, 0.66, 0.02);
  } else {
    for (const dx of [-1.0, 1.0]) b.box('metallo', 0.12, 0.55, 0.65, dx, 0.28, 0);
    for (let i = 0; i < 3; i++) b.box('legno', 2.4, 0.09, 0.2, 0, 0.58, -0.24 + i * 0.24);
    for (let i = 0; i < 2; i++) b.box('legno', 2.4, 0.2, 0.08, 0, 0.92 + i * 0.34, -0.38 - i * 0.06, 0, -0.16);
  }
  if (d > 0) b.box('neve', 2.3, 0.09, 0.6, 0, 0.67, 0.02);
  b.pop();
}
function sentiero(b, q, x, z, n = 3) {
  const d = det(q);
  for (let i = 0; i < (d === 0 ? 1 : n); i++) {
    const dx = i % 2 ? 0.28 : -0.28;
    b.box('pietra', 1.35, 0.16, 0.9, x + dx, 0.08, z + i * 1.05);
    if (d === 2) b.box('neve', 0.9, 0.07, 0.55, x + dx - 0.15, 0.19, z + i * 1.05 - 0.1);
  }
}

// ---- Chalet: zoccolo in pietra, piani in legno, balconi, tetto di neve ----
// kColore = persiane/porta/fasce (un solo colore per modello: max 6 mesh).
function chalet(q, op) {
  const b = new B(), d = det(q);
  const { w, dep, piani, colonne, variante, kColore } = op;
  const hBase = 2.8, hp = 3.0, H = hBase + piani * hp;
  b.box('pietra', w, hBase, dep, 0, hBase / 2, 0);
  b.box('legno', w - 0.25, piani * hp, dep - 0.25, 0, hBase + (piani * hp) / 2, 0);
  // travi marcapiano spesse e sporgenti + pali d'angolo evidenti
  for (let p = 0; p <= piani; p++)
    b.box('scuro', w + 0.35, 0.34, dep + 0.35, 0, hBase + p * hp - 0.05, 0);
  if (d > 0) for (const sx of [-1, 1]) for (const sz of [-1, 1])
    b.box('scuro', 0.38, piani * hp, 0.38, sx * (w - 0.25) / 2, hBase + (piani * hp) / 2, sz * (dep - 0.25) / 2);
  if (d > 0) for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) // cantonali pietra
    b.box('neve', 0.62, 0.62, 0.3, sx * (w / 2 - 0.31), 0.55 + i * 0.95, dep / 2 + 0.05);
  const fin = { persiane: kColore, fioriera: kColore, fiori: 'neve', cuore: d === 2 };
  // piano terra in pietra: finestre grandi ai lati del portale
  for (let c = 0; c < colonne; c++) {
    const x = -w / 2 + ((c + 0.5) * w) / colonne;
    if (Math.abs(x) > 1.6) finestra(b, q, x, 1.75, dep / 2, 1.25, 1.5, 0, fin);
  }
  portale(b, q, 0, dep / 2, kColore, 1.6, 2.55);
  if (d === 2) cuore(b, q, 0, 3.55, dep / 2 + 0.02, 0.42, kColore);
  if (d > 0) sci(b, q, -2.35, dep / 2 + 0.1, 0, kColore);
  if (d > 0) sentiero(b, q, 0, dep / 2 + 1.9, 2);
  if (d > 0) lampione(b, q, w / 2 - 1.0, dep / 2 + 1.9);
  // piani in legno: finestre grandi + balcone profondo a tutta larghezza
  for (let p = 0; p < piani; p++) {
    const y = hBase + p * hp + 1.78;
    for (let c = 0; c < colonne; c++) {
      const x = -w / 2 + ((c + 0.5) * w) / colonne;
      finestra(b, q, x, y, (dep - 0.25) / 2, 1.35, 1.65, 0, fin);
    }
    balcone(b, q, 0, y - 1.02, (dep - 0.25) / 2, w - 1.3, 1.55, 0, kColore);
    if (d === 2) {
      cumulo(b, q, -(w - 1.3) / 2 + 0.8, (dep - 0.25) / 2 + 0.95, 0.7, y - 1.02);
      cumulo(b, q, (w - 1.3) / 2 - 0.8, (dep - 0.25) / 2 + 0.95, 0.62, y - 1.02);
    }
    if (d > 0) for (const s of [-1, 1]) for (let i = 0; i < 2; i++)
      finestraSemplice(b, q, s * (w - 0.25) / 2, y, -dep / 4 + i * dep / 2, 1.15, 1.45, s * Math.PI / 2);
    if (d === 2) for (let c = 0; c < colonne; c++)
      finestraSemplice(b, q, -w / 2 + ((c + 0.5) * w) / colonne, y, -(dep - 0.25) / 2, 1.15, 1.45, Math.PI);
  }
  if (variante === 'portico') {
    // veranda grande davanti al piano terra
    for (const x of [-3.4, -1.15, 1.15, 3.4])
      if (d === 0) b.box('scuro', 0.3, 2.9, 0.3, x, 1.45, dep / 2 + 2.1);
      else b.cyl('scuro', 0.17, 0.19, 2.9, seg(q, 12, 9, 7), x, 1.45, dep / 2 + 2.1);
    b.box('scuro', 8.2, 0.3, 0.34, 0, 2.95, dep / 2 + 2.1);
    b.box('legno', 8.6, 0.2, 3.1, 0, 3.35, dep / 2 + 1.15, 0, 0.24);
    b.box('neve', 8.6, 0.3, 3.1, 0, 3.55, dep / 2 + 1.15, 0, 0.24);
    b.box('pietra', 8.2, 0.3, 3.0, 0, 0.15, dep / 2 + 1.15);
    if (d > 0) for (const s of [-1, 1]) {
      b.box('legno', 2.6, 0.14, 0.14, s * 2.55, 1.05, dep / 2 + 2.1);
      b.box('neve', 2.6, 0.12, 0.22, s * 2.55, 1.18, dep / 2 + 2.1);
      const n = d === 2 ? 5 : 3;
      for (let i = 0; i <= n; i++)
        b.box('legno', 0.11, 1.0, 0.11, s * 2.55 - 1.25 + (i * 2.5) / n, 0.55, dep / 2 + 2.1);
    }
    if (d > 0) { lanterna(b, q, -2.3, 2.5, dep / 2 + 1.9); lanterna(b, q, 2.3, 2.5, dep / 2 + 1.9); }
  }
  if (variante === 'torre') {
    // balcone che gira sul fianco + oblò nel timpano frontale
    if (d > 0) balcone(b, q, (w - 0.25) / 2, hBase + hp + 0.76, 0, dep - 2.0, 1.45, Math.PI / 2, kColore);
    b.toro('neve', 0.72, 0.16, 0, H + 1.55, dep / 2 + 0.55, 0, 0, 0, seg(q, 16, 13, 9));
    b.cyl('vetro', 0.66, 0.66, 0.16, seg(q, 16, 13, 9), 0, H + 1.55, dep / 2 + 0.5, 0, Math.PI / 2);
    if (d > 0) {
      b.box('neve', 0.1, 1.25, 0.08, 0, H + 1.55, dep / 2 + 0.6);
      b.box('neve', 1.25, 0.1, 0.08, 0, H + 1.55, dep / 2 + 0.6);
    }
  }
  // tetto: neve spessa, gronda molto sporgente
  const colmoX = variante !== 'torre';
  tettoNeve(b, q, w, dep, H, op.altezzaTetto, colmoX, 1.45);
  if (variante === 'abbaini' && d > 0) for (const x of [-w / 4 - 0.4, w / 4 + 0.4]) {
    b.box('legno', 1.7, 1.9, 1.5, x, H + 1.25, dep / 2 - 0.55);
    finestra(b, q, x, H + 1.3, dep / 2 + 0.22, 1.05, 1.35, 0, fin);
    b.tetto2('scuro', 2.3, 1.0, 2.0, x, H + 2.2, dep / 2 - 0.55, 0);
    b.tetto2('neve', 2.5, 0.98, 2.2, x, H + 2.48, dep / 2 - 0.55, 0);
    if (d === 2) ghiaccioli(b, x - 0.9, dep / 2 + 0.45, x + 0.9, dep / 2 + 0.45, H + 2.2, 5);
  }
  comignolo(b, q, w / 4, H + op.altezzaTetto * 0.3, variante === 'torre' ? -1.2 : 0);
  if (d > 0) legnaia(b, q, -w / 2 - 0.75, -0.8, -Math.PI / 2, d === 2 ? 4 : 3, d === 2 ? 5 : 4);
  if (d === 2) {
    pupazzo(b, q, -w / 2 + 1.9, dep / 2 + 2.3, 0.35, 1.15, kColore);
    for (const sx of [-1, 1]) {
      const fx = sx * (w / 2 - 1.7), fz = dep / 2 + 3.1;
      b.box('legno', 3.4, 0.14, 0.14, fx, 1.02, fz);
      b.box('neve', 3.4, 0.12, 0.22, fx, 1.15, fz);
      b.box('legno', 3.4, 0.12, 0.12, fx, 0.55, fz);
      for (let i = 0; i <= 4; i++) b.box('legno', 0.15, 1.1, 0.15, fx - 1.6 + i * 0.8, 0.55, fz);
    }
  }
  cumulo(b, q, -w / 2 + 1.0, dep / 2 + 0.7, 1.3);
  if (d > 0) cumulo(b, q, w / 2 - 0.9, dep / 2 + 0.65, 1.1);
  if (d > 0) {
    cumulo(b, q, -w / 2 - 0.15, dep / 2 - 1.6, 0.95);
    cumulo(b, q, w / 2 + 0.1, -dep / 2 + 1.4, 1.05);
    cumulo(b, q, 2.9, dep / 2 + 0.55, 0.8);
  }
  return b.build();
}

export const MODELLI = {
  chalet_balcone: {
    larghezza: 13.3, profondita: 13.5, altezza: 15.2,
    crea: q => chalet(q, { w: 10, dep: 8.5, piani: 2, colonne: 3, variante: 'balcone', kColore: 'accento', altezzaTetto: 3.2 }),
  },
  chalet_torre: {
    larghezza: 12.3, profondita: 13.5, altezza: 18.3,
    crea: q => chalet(q, { w: 9, dep: 8.5, piani: 3, colonne: 3, variante: 'torre', kColore: 'blu', altezzaTetto: 3.6 }),
  },
  chalet_largo: {
    larghezza: 15.8, profondita: 14.0, altezza: 12.3,
    crea: q => chalet(q, { w: 12.5, dep: 9, piani: 1, colonne: 4, variante: 'portico', kColore: 'verde', altezzaTetto: 3.6 }),
  },
  chalet_abbaini: {
    larghezza: 13.3, profondita: 13.5, altezza: 15.4,
    crea: q => chalet(q, { w: 10, dep: 8.5, piani: 2, colonne: 3, variante: 'abbaini', kColore: 'accento', altezzaTetto: 4.1 }),
  },
  // Albergo: intonaco caldo, balconi in legno ininterrotti, persiane rosse,
  // hall vetrata, insegna grande, abbaini, bandiere.
  albergo_montagna: {
    larghezza: 21.3, profondita: 16.1, altezza: 19.4,
    crea(q) {
      const b = new B(), d = det(q);
      const w = 18, dep = 11, piani = 4, hp = 3.05, H = 1.2 + piani * hp;
      b.box('scuro', w + 0.7, 1.2, dep + 0.7, 0, 0.6, 0);              // zoccolo
      b.box('muro', w, piani * hp, dep, 0, 1.2 + (piani * hp) / 2, 0);
      if (d > 0) for (const sx of [-1, 1]) // lesene in legno agli angoli
        b.box('legno', 0.55, piani * hp, 0.55, sx * w / 2, 1.2 + (piani * hp) / 2, dep / 2);
      const fin = { persiane: 'accento', fioriera: 'accento', fiori: 'neve' };
      for (let p = 0; p < piani; p++) {
        const y = 1.2 + p * hp + 1.85;
        for (let c = 0; c < 6; c++) {
          const x = -w / 2 + ((c + 0.5) * w) / 6;
          if (p === 0 && (c === 2 || c === 3)) continue;               // hall
          if (d === 0) finestraSemplice(b, q, x, y, dep / 2, 1.45, 1.8, 0);
          else finestra(b, q, x, y, dep / 2, 1.35, 1.7, 0, fin);
        }
        if (p > 0) balcone(b, q, 0, y - 1.05, dep / 2, w - 1.5, 1.55, 0, 'accento');
        if (d > 0) b.box('legno', w + 0.4, 0.36, dep + 0.4, 0, 1.2 + (p + 1) * hp - 0.05, 0); // marcapiano
        if (d === 2) for (const s of [-1, 1]) for (let i = 0; i < 2; i++)
          finestraSemplice(b, q, s * w / 2, y, -dep / 4 + i * dep / 2, 1.25, 1.6, s * Math.PI / 2);
        if (d === 2) for (let c = 0; c < 3; c++)
          finestraSemplice(b, q, -w / 2 + ((c + 0.5) * w) / 4, y, -dep / 2, 1.2, 1.55, Math.PI);
      }
      // hall vetrata grande con arco e portico d'ingresso
      b.box('scuro', 6.4, 3.2, 0.3, 0, 2.75, dep / 2 - 0.02);
      b.box('vetro', 5.9, 2.95, 0.14, 0, 2.68, dep / 2 + 0.14);
      for (let i = -2; i <= 2; i++) if (d > 0 || i % 2 === 0) b.box('legno', 0.2, 2.95, 0.14, i * 1.45, 2.68, dep / 2 + 0.22);
      if (d > 0) b.box('legno', 5.9, 0.2, 0.14, 0, 3.6, dep / 2 + 0.22);
      if (d > 0) b.toro('legno', 2.6, 0.24, 0, 4.35, dep / 2 + 0.25, 0, 0, 0, seg(q, 20, 16, 12), Math.PI); // arco
      for (const x of [-3.6, 3.6]) if (d === 0) b.box('legno', 0.36, 3.7, 0.36, x, 1.85, dep / 2 + 2.3); else b.cyl('legno', 0.2, 0.23, 3.7, seg(q, 12, 9, 7), x, 1.85, dep / 2 + 2.3);
      b.box('legno', 8.8, 0.28, 3.4, 0, 3.95, dep / 2 + 1.45, 0, 0.16);
      b.box('neve', 8.8, 0.34, 3.4, 0, 4.18, dep / 2 + 1.45, 0, 0.16);
      b.box('scuro', 8.4, 0.34, 3.6, 0, 0.17, dep / 2 + 1.4);
      if (d > 0) b.box('accento', 2.8, 0.08, 3.2, 0, 0.38, dep / 2 + 1.4); // tappeto rosso
      insegna(b, q, 0, 4.62, dep / 2 + 3.05, 8.6, 'accento');
      if (d > 0) { lanterna(b, q, -2.6, 3.3, dep / 2 + 1.9, 0, 'scuro'); lanterna(b, q, 2.6, 3.3, dep / 2 + 1.9, 0, 'scuro'); }
      if (d > 0) {
        bandiera(b, q, -5.4, dep / 2 + 2.7, 'accento', 'scuro', 5.2, Math.PI);
        bandiera(b, q, 5.4, dep / 2 + 2.7, 'accento', 'scuro', 5.2, 0);
        sci(b, q, 4.35, dep / 2 + 1.6, 0.35, 'accento');
        lampione(b, q, -7.6, dep / 2 + 2.2);
        lampione(b, q, 7.6, dep / 2 + 2.2);
      }
      if (d === 2) {
        pupazzo(b, q, -6.4, dep / 2 + 2.6, 0.3, 1.1);
        cumulo(b, q, -w / 2 + 1.2, dep / 2 + 0.7, 1.35);
        cumulo(b, q, w / 2 - 1.2, dep / 2 + 0.7, 1.2);
        cumulo(b, q, -6.2, dep / 2 + 0.55, 0.9);
        cumulo(b, q, 6.5, dep / 2 + 0.55, 0.82);
      }
      tettoNeve(b, q, w, dep, H, 3.8, true, 1.5);
      if (d > 0) for (const x of [-6.2, 0, 6.2]) {                     // abbaini grandi
        b.box('muro', 1.8, 2.0, 1.6, x, H + 1.35, dep / 2 - 0.6);
        if (d === 2) finestra(b, q, x, H + 1.4, dep / 2 + 0.22, 1.1, 1.45, 0, fin);
        else finestraSemplice(b, q, x, H + 1.4, dep / 2 + 0.22, 1.1, 1.45, 0);
        b.tetto2('scuro', 2.5, 1.1, 2.2, x, H + 2.35, dep / 2 - 0.6, 0);
        b.tetto2('neve', 2.7, 1.08, 2.4, x, H + 2.65, dep / 2 - 0.6, 0);
        if (d === 2) ghiaccioli(b, x - 1.0, dep / 2 + 0.5, x + 1.0, dep / 2 + 0.5, H + 2.35, 5);
      }
      // comignoli: pietra non disponibile qui (6 mesh), legno scuro
      b.box('scuro', 1.0, 2.4, 1.0, -7.6, H + 2.4, 0);
      b.box('neve', 1.35, 0.34, 1.35, -7.6, H + 3.75, 0);
      if (d > 0) for (const [dx, dy, r] of [[0, 0.42, 0.47], [0.52, 0.9, 0.64], [1.15, 1.4, 0.82]])
        b.sfera('neve', r, -7.6 + dx, H + 3.9 + dy, 0, 1.18, 0.74, 1, seg(q, 10, 8, 6));
      if (d === 2) { b.box('scuro', 0.9, 2.0, 0.9, 7.6, H + 2.2, 0); b.box('neve', 1.2, 0.3, 1.2, 7.6, H + 3.35, 0); }
      return b.build();
    },
  },
  // Stazione funivia: grande vetrata ad arco, orologio grande, insegna,
  // cabine grandi colorate su funi spesse, pilone a traliccio leggibile.
  stazione_funivia: {
    larghezza: 16.9, profondita: 24.9, altezza: 16.8,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('pietra', 14, 2.4, 10, 0, 1.2, -4);
      b.box('legno', 13.4, 4.8, 9.4, 0, 4.8, -4);
      if (d > 0) for (const sx of [-1, 1]) b.box('legno', 0.5, 4.8, 0.5, sx * 6.7, 4.8, 0.7);
      // grande vetrata frontale calda con montanti spessi e arco sopra
      b.box('vetro', 11.8, 4.1, 0.16, 0, 4.85, 0.78);
      b.box('legno', 12.6, 0.45, 0.4, 0, 7.05, 0.82);
      if (d > 0) b.box('legno', 12.6, 0.45, 0.4, 0, 2.65, 0.82);
      const nMont = d === 0 ? 1 : 6;
      for (let i = 0; i <= nMont; i++) b.box('legno', 0.28, 4.1, 0.24, -5.9 + (i * 11.8) / nMont, 4.85, 0.88);
      b.box('legno', 11.8, 0.24, 0.22, 0, 4.85, 0.9);
      b.toro('accento', 3.55, 0.38, 0, 4.15, 2.55, 0, 0, 0, seg(q, 18, 12, 7), Math.PI); // grande arco rosso d'ingresso
      for (const sx of [-1, 1]) b.box('accento', 0.42, 4.3, 0.42, sx * 3.55, 2.15, 2.55); // montanti arco
      if (d > 0) for (const rx of [-4.2, 3.4])                          // riflessi
        b.box('neve', 0.5, 3.4, 0.04, rx, 4.9, 0.89, 0, 0, 0.42);
      for (const lato of [-1, 1]) {                                      // vetrate laterali
        b.box('vetro', 0.16, 3.6, 6.8, lato * 6.72, 4.9, -4);
        if (d > 0) for (let i = 0; i <= 3; i++) b.box('legno', 0.24, 3.6, 0.28, lato * 6.8, 4.9, -7.3 + i * 2.2);
      }
      // ingresso a due ante vetrate con pensilina di neve
      b.box('legno', 3.2, 0.3, 0.3, 0, 2.55, 1.05);
      for (const sx of [-1, 1]) b.box('legno', 0.28, 2.3, 0.3, sx * 1.45, 1.45, 1.05);
      if (d === 0) {
        b.box('vetro', 2.6, 2.15, 0.12, 0, 1.45, 1.08);
        b.box('accento', 2.6, 0.55, 0.14, 0, 0.62, 1.1);
      } else for (const sx of [-1, 1]) {
        b.box('vetro', 1.3, 2.15, 0.12, sx * 0.68, 1.45, 1.08);
        b.box('accento', 1.3, 0.55, 0.14, sx * 0.68, 0.62, 1.1);
      }
      b.tetto2('legno', 4.6, 0.9, 2.2, 0, 2.75, 1.7, 0);
      b.tetto2('neve', 4.85, 0.88, 2.45, 0, 3.02, 1.7, 0);
      if (d > 0) { lanterna(b, q, -2.2, 2.2, 1.05, 0, 'metallo'); lanterna(b, q, 2.2, 2.2, 1.05, 0, 'metallo'); }
      // orologio GRANDE appeso alla trave della vetrata
      b.box('metallo', 0.16, 0.85, 0.16, 0, 7.15, 2.6);
      b.cyl('accento', 1.2, 1.2, 0.2, seg(q, 20, 12, 5), 0, 6.15, 2.6, 0, Math.PI / 2);
      b.cyl('neve', 1.04, 1.04, 0.22, seg(q, 20, 12, 5), 0, 6.15, 2.62, 0, Math.PI / 2);
      b.box('metallo', 0.14, 0.8, 0.07, 0.16, 6.4, 2.75, 0, 0, -0.5);
      b.box('metallo', 0.11, 0.64, 0.07, -0.21, 6.0, 2.75, 0, 0, 1.15);
      if (d > 0) b.sfera('accento', 0.13, 0, 6.15, 2.77, 1, 1, 1, 8);
      if (d > 0) for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        b.box('metallo', 0.13, 0.26, 0.06, Math.sin(a) * 0.84, 6.15 + Math.cos(a) * 0.84, 2.74, 0, 0, -a);
      }
      insegna(b, q, 0, 7.7, 2.55, 10.4, 'accento');                        // insegna grande sulla gronda
      b.push(0, 0, -4); tettoNeve(b, q, 13.4, 9.4, 7.2, 3.6, true, 1.5, 'legno'); b.pop();
      // uscita fune: portale metallico e grande ruota di rinvio
      for (const sx of [-1, 1]) b.box('metallo', 0.65, 5.4, 0.65, sx * 2.9, 9.2, 0.6);
      b.box('metallo', 6.8, 0.6, 0.8, 0, 12.05, 0.6);
      if (d > 0) b.box('neve', 6.8, 0.2, 0.9, 0, 12.45, 0.6);
      if (d > 0) {
        b.toro('metallo', 1.35, 0.17, 0, 11.05, 0.6, 0, Math.PI / 2, 0, seg(q, 24, 18, 12));
        for (let i = 0; i < (d === 2 ? 4 : 2); i++) b.box('metallo', 0.13, 2.6, 0.13, 0, 11.05, 0.6, 0, 0, (i * Math.PI) / 4);
        comignolo(b, q, -5.8, 9.6, -4, 'pietra', 'metallo');
        if (d === 2) b.cyl('metallo', 0.05, 0.07, 3.0, 6, 6.0, 11.6, -4);
      }
      // funi SPESSE in salita + cabine GRANDI rosse ben leggibili
      const incl = 0.32;
      for (const x of [-1.3, 1.3])
        b.cyl('metallo', 0.07, 0.07, 15.5, seg(q, 6, 6, 5), x, 13.9, 7.0, 0, Math.PI / 2 - incl);
      for (const [cz, cy, cx] of [[4.4, 8.55, -1.3], [10.6, 10.85, 1.3]]) {
        if (d === 0) b.box('metallo', 0.24, 2.6, 0.24, cx, cy + 2.75, cz - 0.42, 0, 0.32);
        else b.cyl('metallo', 0.13, 0.13, 2.6, 8, cx, cy + 2.75, cz - 0.42, 0, 0.32);
        b.box('metallo', 1.9, 0.45, 1.0, cx, cy + 1.62, cz);
        b.box('accento', 3.5, 3.0, 3.0, cx, cy, cz);                     // corpo cabina
        b.box('vetro', 3.58, 1.12, 3.08, cx, cy + 0.68, cz);              // fascia vetrata calda
        if (d > 0) for (const sx of [-1, 1]) for (const sz of [-1, 1])
          b.box('neve', 0.22, 2.7, 0.22, cx + sx * 1.72, cy, cz + sz * 1.48); // montanti bianchi
        b.box('neve', 3.8, 0.36, 3.3, cx, cy + 1.68, cz);                 // tetto di neve
        if (d > 0) b.box('neve', 1.85, 0.6, 0.08, cx, cy - 0.95, cz + 1.54); // pannello generico
        if (d > 0) {
          b.box('metallo', 0.13, 1.6, 0.1, cx, cy - 0.45, cz + 1.56);
          b.box('neve', 0.42, 1.05, 0.04, cx - 0.8, cy + 0.68, cz + 1.57, 0, 0, 0.42);
          b.box('metallo', 3.0, 0.22, 2.6, cx, cy - 1.6, cz);           // sottoscocca
          if (d === 2) b.box('neve', 3.56, 0.32, 3.06, cx, cy - 1.42, cz); // striscia chiara
        }
      }
      // pilone a traliccio: gambe spesse, anelli, crociere evidenti
      {
        const pz = 12.6;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          b.box('metallo', 0.42, 16.4, 0.42, sx * 1.6, 8.2, pz + sz * 0.85, 0, -sz * 0.045, sx * 0.055);
          if (d > 0) b.box('pietra', 1.15, 0.85, 1.15, sx * 2.1, 0.42, pz + sz * 1.25);
        }
        for (const y of (d === 0 ? [5.4, 11.5] : [3.6, 7.2, 10.8, 14.2])) {
          const wdt = 4.0 - y * 0.09, dep2 = 2.4 - y * 0.06;
          for (const sz of [-1, 1]) b.box('metallo', wdt, 0.24, 0.24, 0, y, pz + sz * dep2 / 2);
          if (d > 0) for (const sx of [-1, 1]) b.box('metallo', 0.24, 0.24, dep2, sx * wdt / 2, y, pz);
        }
        if (d > 0) for (const y of (d === 2 ? [5.4, 9.0, 12.6] : [5.4, 11.0])) for (const sz of [-1, 1]) {
          b.box('accento', 0.19, 4.6, 0.19, 0, y, pz + sz * (1.2 - y * 0.03), 0, 0, 0.46);
          b.box('accento', 0.19, 4.6, 0.19, 0, y, pz + sz * (1.2 - y * 0.03), 0, 0, -0.46);
        }
        b.box('accento', 5.6, 0.6, 0.8, 0, 16.15, pz);                   // braccio rosso
        if (d > 0) b.box('neve', 5.6, 0.24, 0.92, 0, 16.57, pz);
        for (const sx of [-1, 1]) {
          if (d === 0) b.box('metallo', 0.2, 1.05, 1.05, sx * 1.3, 15.62, pz);
          else b.toro('metallo', 0.5, 0.12, sx * 1.3, 15.62, pz, 0, Math.PI / 2, 0, seg(q, 16, 12, 8));
          if (d > 0) b.box('metallo', 0.2, 1.9, 0.2, sx * 1.95, 15.3, pz, 0, 0, sx * 0.62);
        }
        if (d === 2) {
          b.box('metallo', 3.4, 0.14, 2.0, 0, 15.0, pz);
          b.box('accento', 3.4, 0.12, 0.12, 0, 16.0, pz + 0.95);
          for (const sx of [-1.6, 0, 1.6]) b.box('metallo', 0.1, 1.0, 0.1, sx, 15.5, pz + 0.95);
          for (const sx of [-0.34, 0.34]) b.box('metallo', 0.09, 14.8, 0.09, sx, 7.4, pz - 1.2, 0, 0.035);
          for (let i = 0; i < 9; i++) b.box('metallo', 0.68, 0.08, 0.08, 0, 1.2 + i * 1.6, pz - 1.2 + i * 0.055);
        }
        if (d > 0) { cumulo(b, q, -2.9, pz + 1.0, 1.1); cumulo(b, q, 3.0, pz - 0.8, 1.0); }
      }
      // banchina, recinzione in legno con neve, panchine, lampioni
      b.box('pietra', 13, 0.4, 5.2, 0, 0.2, 3.0);
      {
        const passo = d === 2 ? 1.25 : d === 1 ? 3.1 : 6.5;
        for (let x = -6.2; x <= 6.21; x += passo)
          if (Math.abs(x) > 1.3) b.box('legno', 0.16, 1.25, 0.16, x, 1.0, 5.4);
        for (const sx of [-1, 1]) {
          b.box('legno', 4.9, 0.15, 0.15, sx * 3.8, 1.55, 5.4);
          if (d > 0) b.box('neve', 4.9, 0.12, 0.24, sx * 3.8, 1.68, 5.4);
          if (d > 0) b.box('legno', 4.9, 0.13, 0.13, sx * 3.8, 0.95, 5.4);
          b.box('legno', 0.24, 1.5, 0.24, sx * 1.45, 1.1, 5.4);
          if (d > 0) b.box('neve', 0.42, 0.18, 0.42, sx * 1.45, 1.92, 5.4);
          if (d > 0) b.box('legno', 0.15, 0.15, 4.2, sx * 6.2, 1.55, 3.3);
          if (d > 0) {
            b.box('neve', 0.24, 0.11, 4.2, sx * 6.2, 1.67, 3.3);
            for (let z = 1.3; z <= 5.41; z += passo) b.box('legno', 0.16, 1.25, 0.16, sx * 6.2, 1.0, z);
          }
        }
      }
      if (d > 0) sentiero(b, q, 0, 6.3, 3);
      panchina(b, q, -4.5, 4.0, 0);
      if (d > 0) panchina(b, q, 4.5, 4.0, 0);
      lampione(b, q, -6.0, 4.7, 'metallo', 3.6);
      if (d > 0) lampione(b, q, 6.0, 4.7, 'metallo', 3.6);
      if (d > 0) {
        bandiera(b, q, -6.5, 3.4, 'accento', 'metallo', 5.6, Math.PI);
        bandiera(b, q, 6.5, 3.4, 'accento', 'metallo', 5.6, 0);
        // sciera con sci grandi colorati
        b.box('legno', 2.4, 0.16, 0.16, -5.4, 1.8, 1.7);
        for (const sx of [-6.5, -4.3]) b.box('legno', 0.16, 1.9, 0.16, sx, 0.95, 1.7);
        sci(b, q, -5.85, 1.75, 0, 'accento', 'metallo');
        if (d === 2) sci(b, q, -4.95, 1.75, 0, 'legno', 'metallo');
        // tabellone generico grande
        for (const sx of [-0.75, 0.75]) b.box('legno', 0.14, 1.8, 0.14, 5.4 + sx, 0.9, 1.5);
        b.box('legno', 2.0, 1.45, 0.14, 5.4, 2.2, 1.5);
        b.box('neve', 2.15, 0.18, 0.34, 5.4, 3.02, 1.5);
        for (let i = 0; i < (d === 2 ? 3 : 2); i++) b.box('neve', 1.55, 0.2, 0.06, 5.4, 2.6 - i * 0.42, 1.6);
        pupazzo(b, q, 3.6, 6.6, -0.3, 1.05, 'accento', 'metallo');
        if (d === 2) for (let i = 0; i <= 10; i++) {
          const lx = -6.0 + i * 1.2;
          if (Math.abs(lx) > 1.5) b.box('vetro', 0.2, 0.2, 0.2, lx, 1.82 - 0.08 * Math.sin(i * 1.9), 5.4, i * 0.6);
        }
      }
      cumulo(b, q, -6.9, 1.6, 1.25);
      if (d > 0) cumulo(b, q, 6.9, 1.6, 1.15);
      if (d > 0) { cumulo(b, q, -2.0, 7.6, 0.9); cumulo(b, q, 2.1, 8.6, 0.82); }
      return b.build();
    },
  },
  // Baita: pietra sotto, legno sopra, balcone, legnaia, slitta, pupazzo.
  baita: {
    larghezza: 10.7, profondita: 11.5, altezza: 12.5,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('pietra', 7.4, 2.7, 6.4, 0, 1.35, 0);
      b.box('legno', 7.1, 2.8, 6.1, 0, 4.1, 0);
      b.box('scuro', 7.75, 0.36, 6.75, 0, 2.75, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1])
        b.box('scuro', 0.36, 2.8, 0.36, sx * 3.55, 4.1, sz * 3.05);
      if (d > 0) for (const sx of [-1, 1]) for (let i = 0; i < 3; i++)
        b.box('neve', 0.6, 0.6, 0.3, sx * 3.4, 0.55 + i * 0.95, 3.25);
      const fin = { persiane: 'accento', fioriera: 'accento', fiori: 'neve', cuore: d === 2 };
      portale(b, q, -1.8, 3.2, 'accento', 1.45, 2.45);
      finestra(b, q, 1.9, 1.7, 3.2, 1.25, 1.45, 0, fin);
      finestra(b, q, -1.8, 4.55, 3.05, 1.3, 1.55, 0, fin);
      finestra(b, q, 1.9, 4.55, 3.05, 1.3, 1.55, 0, fin);
      balcone(b, q, 0, 3.62, 3.05, 6.2, 1.5, 0, 'accento');
      if (d === 2) { cumulo(b, q, -2.4, 4.0, 0.65, 3.62); cumulo(b, q, 2.45, 4.0, 0.58, 3.62); }
      if (d > 0) for (const s of [-1, 1]) finestraSemplice(b, q, s * 3.55, 4.55, 0, 1.15, 1.4, s * Math.PI / 2);
      if (d === 2) cuore(b, q, -1.8, 3.15, 3.28, 0.4, 'accento');
      if (d > 0) sci(b, q, -3.15, 3.3, 0, 'accento');
      tettoNeve(b, q, 7.4, 6.4, 5.5, 2.9, true, 1.4);
      comignolo(b, q, 2.3, 7.1, 0);
      if (d > 0) {
        // legnaia grande sotto la gronda laterale con tettoia di neve
        legnaia(b, q, 4.35, -0.9, Math.PI / 2, d === 2 ? 4 : 3, 5);
        b.box('legno', 1.9, 0.14, 3.0, 4.45, 2.35, -0.9, 0, 0, -0.16);
        b.box('neve', 1.9, 0.24, 3.0, 4.45, 2.5, -0.9, 0, 0, -0.16);
        for (const dz of [-2.15, 0.35]) b.box('legno', 0.16, 2.2, 0.16, 5.2, 1.1, dz);
        lampione(b, q, 3.7, 4.5, 'scuro', 3.2);
      }
      if (d === 2) {
        // slitta grande accanto al sentiero
        b.push(2.9, 0, 5.0, 0.5);
        for (let i = 0; i < 4; i++) b.box('legno', 0.2, 0.08, 1.9, -0.45 + i * 0.3, 0.42, 0);
        for (const sx of [-0.52, 0.52]) {
          b.box('accento', 0.09, 0.09, 2.1, sx, 0.08, 0);
          b.box('scuro', 0.09, 0.38, 0.09, sx, 0.26, -0.7);
          b.box('scuro', 0.09, 0.38, 0.09, sx, 0.26, 0.7);
          b.box('accento', 0.09, 0.09, 0.65, sx, 0.22, 1.2, 0, -0.6);
        }
        b.box('neve', 1.05, 0.1, 1.4, 0, 0.5, -0.12);
        b.pop();
        pupazzo(b, q, -3.7, 5.2, 0.3, 1.2);
      }
      sentiero(b, q, -1.8, 5.2, 2);
      cumulo(b, q, -3.4, 3.9, 1.15);
      cumulo(b, q, 3.5, 3.8, 1.0);
      if (d > 0) { cumulo(b, q, -3.8, -2.9, 1.05); cumulo(b, q, 0.7, 3.95, 0.75); }
      return b.build();
    },
  },
  // Abete GRANDE: strati evidenti con neve spessa, palline grandi
  // rosse/oro/blu, ghirlande, stella grande, pacchetti alla base.
  abete_innevato: {
    larghezza: 6.2, profondita: 6.3, altezza: 13.6,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 18, 14, 9);
      b.cyl('neve', 2.9, 3.15, 0.45, seg(q, 18, 14, 9), 0, 0.22, 0);
      b.cyl('legno', 0.22, 0.34, 2.0, seg(q, 10, 8, 6), 0, 1.2, 0);
      const strati = d === 2 ? 6 : d === 1 ? 5 : 4;
      for (let i = 0; i < strati; i++) {
        const t = i / strati;
        const r = 2.85 * (1 - t * 0.74), y = 1.7 + i * 1.58, h = 2.7 - t * 0.8;
        b.cono('verde', r, h, s, 0, y + h / 2, 0);
        b.cono('neve', r * 0.8, h * 0.66, s, 0, y + h * 0.74, 0);       // neve spessa su ogni strato
      }
      const yCima = 1.7 + strati * 1.58 + 0.5;
      b.cono('neve', 0.55, 1.3, s, 0, yCima, 0);
      if (d > 0) { cumulo(b, q, -2.0, 1.5, 0.9, 0.15); cumulo(b, q, 2.05, 1.25, 0.8, 0.15); }
      if (d > 0) cumulo(b, q, 0.45, -2.25, 1.0, 0.15);
      if (d > 0) {
        // palline GRANDI rosse, oro (vetro caldo) e blu a spirale
        const colori = ['accento', 'vetro', 'blu'];
        const nPalle = d === 2 ? 44 : 16;
        for (let i = 0; i < nPalle; i++) {
          const t = i / nPalle, a = i * 2.45, r = 2.6 - t * 1.75;
          b.sfera(colori[i % 3], 0.25, Math.sin(a) * r, 2.35 + t * 7.6, Math.cos(a) * r, 1, 1, 1, 6);
        }
        // ghirlande spesse rosse e oro attorno agli strati
        const gh = d === 2 ? [[2.3, 3.3, 'accento'], [1.95, 5.1, 'vetro'], [1.55, 6.9, 'accento'], [1.18, 8.7, 'vetro'], [0.85, 10.4, 'accento']] : [[2.1, 3.8, 'accento'], [1.45, 6.4, 'vetro']];
        for (const [r, y, k] of gh) b.toro(k, r, 0.11, 0, y, 0, Math.PI / 2 + 0.06, 0, 0, 18);
        stella(b, 0, yCima + 0.95, 0, 0.92, 'vetro');
        // pacchetti grandi ai piedi
        const pacchi = [[-1.45, 1.95, 'accento', 'neve', 0.9], [1.55, 2.0, 'blu', 'vetro', 0.76], [0.15, 2.5, 'vetro', 'accento', 0.64], [-2.15, 0.9, 'blu', 'neve', 0.58], [2.2, 0.85, 'accento', 'vetro', 0.54]];
        for (const [px, pz, k1, k2, sc] of pacchi) {
          b.box(k1, sc, sc * 0.78, sc, px, 0.32 + sc * 0.39, pz, px * 0.35);
          b.box(k2, sc + 0.06, 0.13, sc * 0.3, px, 0.36 + sc * 0.78, pz, px * 0.35);
          b.box(k2, sc * 0.3, 0.13, sc + 0.06, px, 0.36 + sc * 0.78, pz, px * 0.35);
        }
      } else {
        for (let i = 0; i < 10; i++) {
          const t = i / 10, a = i * 2.45, r = 2.5 - t * 1.6;
          b.box(i % 2 ? 'vetro' : 'accento', 0.42, 0.42, 0.42, Math.sin(a) * r, 2.4 + t * 6.4, Math.cos(a) * r, a, 0, 0.7);
        }
        stella(b, 0, yCima + 0.9, 0, 0.95, 'vetro');
      }
      return b.build();
    },
  },
};
