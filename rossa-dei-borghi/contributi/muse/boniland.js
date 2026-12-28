// Boniland — citta' dell'intelligenza artificiale, moderna, a 800 m
// Modelli per La Rossa dei Borghi (contributi/muse). File autonomo: nessun
// file condiviso, helper duplicati di proposito in ogni file citta'.
// Formato: MODELLI = { nome: { crea(qualita), larghezza, profondita, altezza } }
// qualita: 'alta' | 'media' | 'leggera'. Metri, Y in alto, base a y=0,
// centrato in x=0/z=0, facciata principale verso +Z.
// Geometrie unite per materiale (mergeGeometries): max 6 mesh per modello.
// Niente luci, niente timer, niente marchi o attivita' reali.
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
  t.anisotropy = 4;
  return t;
}
function mat(colore, op = {}) {
  return new THREE.MeshStandardMaterial({
    color: colore, roughness: op.r ?? 0.85, metalness: op.m ?? 0,
    map: op.map ?? null, transparent: !!op.tr, opacity: op.op ?? 1,
    side: op.doppio ? THREE.DoubleSide : THREE.FrontSide,
    emissive: op.e ?? 0x000000, emissiveIntensity: op.ei ?? 1,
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
  sfera(k, r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, s = 14) {
    this.push(x, y, z); this.add(new THREE.SphereGeometry(r, s, Math.max(4, Math.round(s * 0.72))).scale(sx, sy, sz), k); this.pop();
  }
  toro(k, R, t, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 20, arco = Math.PI * 2) {
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.TorusGeometry(R, t, Math.max(4, Math.min(8, Math.round(s / 2))), s, arco), k); this.pop();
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
    const gruppo = new THREE.Group();
    for (const [chiave, geos] of this.parts) {
      const mesh = new THREE.Mesh(mergeGeometries(geos, false), MATS[chiave]);
      mesh.castShadow = true; mesh.receiveShadow = true;
      gruppo.add(mesh);
    }
    return gruppo;
  }
}

// Finestra incassata su una parete: (x,y,z) centro sulla superficie,
// ry orienta la normale uscente (0 = +Z). Telaio in rilievo, vetro arretrato,
// davanzale; montanti solo media/alta, persiane solo alta.
function finestra(b, q, x, y, z, w, h, ry = 0, op = {}) {
  const d = det(q);
  b.push(x, y, z, ry);
  if (d === 0) {
    b.box('cornice', w + 0.18, h + 0.18, 0.12, 0, 0, 0);
    b.box(op.vetro || 'vetro', w, h, 0.05, 0, 0, 0.015);
  } else {
    b.box('scuro', w + 0.14, h + 0.14, 0.1, 0, 0, -0.02);
    b.box(op.vetro || 'vetro', w, h, 0.04, 0, 0, 0.0);
    const t = 0.09;
    b.box('cornice', w + 2 * t, t, 0.12, 0, h / 2 + t / 2, 0.02);
    b.box('cornice', w + 2 * t, t, 0.12, 0, -h / 2 - t / 2, 0.02);
    b.box('cornice', t, h, 0.12, -w / 2 - t / 2, 0, 0.02);
    b.box('cornice', t, h, 0.12, w / 2 + t / 2, 0, 0.02);
    b.box('cornice', w + 0.34, 0.09, 0.24, 0, -h / 2 - 0.13, 0.05); // davanzale
    b.box('cornice', 0.06, h, 0.05, 0, 0, 0.03); // montante verticale
    if (d === 2) b.box('cornice', w, 0.06, 0.05, 0, h * 0.12, 0.03);
    if (op.persiane && d === 2) {
      const kp = op.persiane;
      b.box(kp, w * 0.52, h + 0.1, 0.05, -w / 2 - w * 0.3, 0, 0.04);
      b.box(kp, w * 0.52, h + 0.1, 0.05, w / 2 + w * 0.3, 0, 0.04);
    }
    if (op.fioriera && d === 2) {
      b.box(op.fioriera, w + 0.2, 0.22, 0.3, 0, -h / 2 - 0.3, 0.12);
      for (let i = -1; i <= 1; i++) b.sfera(op.fiori || 'accento', 0.13, i * w * 0.32, -h / 2 - 0.14, 0.14, 1, 0.75, 1, 8);
    }
  }
  b.pop();
}

// Porta vera con telaio, pannello arretrato, maniglia e gradino. Base a y=0.
function porta(b, q, x, z, w, h, ry = 0, matPorta = 'legno', matCornice = 'cornice') {
  const d = det(q);
  b.push(x, 0, z, ry);
  b.box(matCornice, w + 0.3, h + 0.18, 0.16, 0, (h + 0.18) / 2, 0);
  b.box('scuro', w + 0.06, h + 0.04, 0.1, 0, h / 2, 0.03);
  b.box(matPorta, w, h, 0.08, 0, h / 2, 0.05);
  if (d === 2) {
    b.box(matPorta, w * 0.68, h * 0.34, 0.04, 0, h * 0.72, 0.1);
    b.box(matPorta, w * 0.68, h * 0.34, 0.04, 0, h * 0.28, 0.1);
  }
  if (d > 0) b.sfera('scuro', 0.055, w / 2 - 0.16, h * 0.48, 0.14, 1, 1, 1, 8);
  b.box(matCornice, w + 0.5, 0.14, 0.55, 0, 0.07, 0.3); // gradino
  b.pop();
}

// Balcone: soletta, ringhiera (pali fitti in alta, radi in media, solo
// corrimano in leggera), mensole in alta. (x,y,z) sul filo facciata.
function balcone(b, q, x, y, z, w, prof = 1.1, ry = 0, matSoletta = 'cornice', matRinghiera = 'metallo') {
  const d = det(q);
  b.push(x, y, z, ry);
  b.box(matSoletta, w, 0.18, prof, 0, -0.09, prof / 2);
  const alt = 1.0;
  b.box(matRinghiera, w, 0.07, 0.07, 0, alt, prof - 0.04);
  b.box(matRinghiera, 0.07, 0.07, prof, -w / 2 + 0.04, alt, prof / 2);
  b.box(matRinghiera, 0.07, 0.07, prof, w / 2 - 0.04, alt, prof / 2);
  if (d > 0) {
    b.box(matRinghiera, w, 0.05, 0.05, 0, 0.12, prof - 0.04);
    const passo = d === 2 ? 0.32 : 0.95;
    const n = Math.max(2, Math.round(w / passo));
    for (let i = 0; i <= n; i++)
      b.box(matRinghiera, 0.045, alt, 0.045, -w / 2 + 0.06 + (i * (w - 0.12)) / n, alt / 2, prof - 0.04);
    const ns = Math.max(1, Math.round(prof / passo));
    for (let i = 1; i <= ns; i++) {
      b.box(matRinghiera, 0.045, alt, 0.045, -w / 2 + 0.04, alt / 2, (i * prof) / (ns + 0.5));
      b.box(matRinghiera, 0.045, alt, 0.045, w / 2 - 0.04, alt / 2, (i * prof) / (ns + 0.5));
    }
  }
  if (d === 2) {
    b.box(matSoletta, 0.18, 0.5, 0.7, -w / 2 + 0.35, -0.42, 0.35);
    b.box(matSoletta, 0.18, 0.5, 0.7, w / 2 - 0.35, -0.42, 0.35);
  }
  b.pop();
}

// Gronda/cornicione perimetrale a quota y su rettangolo w x d.
function cornicione(b, k, w, d, y, sporg = 0.28, alt = 0.26) {
  b.box(k, w + 2 * sporg, alt, sporg, 0, y, d / 2 + sporg / 2 - 0.02);
  b.box(k, w + 2 * sporg, alt, sporg, 0, y, -d / 2 - sporg / 2 + 0.02);
  b.box(k, sporg, alt, d, -w / 2 - sporg / 2 + 0.02, y, 0);
  b.box(k, sporg, alt, d, w / 2 + sporg / 2 - 0.02, y, 0);
}

// ---- Materiali condivisi Boniland: vetro a griglia, metallo, luce fredda ----
const texVetro = (base, luce) => texCanvas(256, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const cw = w / 6, ch = h / 8;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) {
    const v = ((i * 7 + j * 13) % 5) / 5;
    g.fillStyle = v > 0.72 ? luce : base;
    g.globalAlpha = 0.55 + v * 0.45;
    g.fillRect(i * cw + 2, j * ch + 2, cw - 4, ch - 4);
  }
  g.globalAlpha = 1; g.strokeStyle = 'rgba(20,34,48,0.85)'; g.lineWidth = 3;
  for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(i * cw, 0); g.lineTo(i * cw, h); g.stroke(); }
  for (let j = 0; j <= 8; j++) { g.beginPath(); g.moveTo(0, j * ch); g.lineTo(w, j * ch); g.stroke(); }
}, 3, 6);
const MATS = {
  vetro: mat(0x9fc6dd, { r: 0.18, m: 0.55, map: texVetro('#5f93b4', '#cfe9f7') }),
  vetro2: mat(0xa8d8cf, { r: 0.16, m: 0.55, map: texVetro('#4f9a94', '#d7f2ea') }),
  vetro3: mat(0xb9c4e8, { r: 0.2, m: 0.5, map: texVetro('#6678b8', '#e2e8fb') }),
  metallo: mat(0x8b98a5, { r: 0.35, m: 0.8 }),
  cornice: mat(0xe8edf1, { r: 0.6 }),
  bianco: mat(0xf4f7f9, { r: 0.45 }),
  scuro: mat(0x22303c, { r: 0.7 }),
  accento: mat(0x19c8e8, { r: 0.3, e: 0x0a7d99, ei: 0.9 }),
  verde: mat(0x3f9e57, { r: 0.95 }),
  legno: mat(0xa9743f, { r: 0.8 }),
};

// Ingresso torre: portale incassato, pensilina, gradini. Facciata +Z a z=zf.
function ingressoTorre(b, q, zf, w = 6) {
  const d = det(q);
  b.box('metallo', w, 4.6, 0.3, 0, 2.3, zf - 0.05);
  b.box('vetro', w - 0.8, 4.0, 0.12, 0, 2.0, zf + 0.08);
  if (d > 0) for (let i = -1; i <= 1; i++) b.box('metallo', 0.12, 4.0, 0.1, i * (w / 3), 2.0, zf + 0.16);
  b.box('metallo', w + 1.6, 0.22, 2.2, 0, 4.95, zf + 1.0); // pensilina
  if (d === 2) { b.cyl('metallo', 0.07, 0.07, 4.85, 8, -w / 2 - 0.5, 2.42, zf + 1.9); b.cyl('metallo', 0.07, 0.07, 4.85, 8, w / 2 + 0.5, 2.42, zf + 1.9); }
  b.box('cornice', w + 2.4, 0.24, 3.0, 0, 0.12, zf + 1.4);
  if (d > 0) b.box('accento', w * 0.7, 0.16, 0.1, 0, 4.55, zf + 0.14); // fascia luminosa generica
}

export const MODELLI = {
  // 1) Rastremato: tre tronchi di piramide a base quadrata che si stringono.
  grattacielo_rastremato: {
    larghezza: 24, profondita: 26.3, altezza: 89.9,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('cornice', 24, 1.2, 24, 0, 0.6, 0); // podio
      const tratti = [[11.5, 10.2, 28, 1.2], [10.2, 8.9, 28, 29.2], [8.9, 7.4, 24, 57.2]];
      for (const [rb, rt, h, y0] of tratti)
        b.cyl('vetro', rt * Math.SQRT2, rb * Math.SQRT2, h, 4, 0, y0 + h / 2, 0, Math.PI / 4);
      if (d > 0) { // fasce di piano che seguono la rastremazione
        const passo = d === 2 ? 7 : 14;
        for (let y = 8; y < 80; y += passo) {
          const w = 23 - (y - 1.2) * 0.102 + 0.35;
          b.box('metallo', w, 0.32, w, 0, y, 0);
        }
      }
      b.box('metallo', 15.6, 1.4, 15.6, 0, 81.9, 0); // corona
      b.box('accento', 15.8, 0.35, 15.8, 0, 81.15, 0);
      if (d === 2) { b.cyl('metallo', 0.09, 0.16, 7, 6, 0, 86, 0); b.sfera('accento', 0.32, 0, 89.6, 0, 1, 1, 1, 10); }
      ingressoTorre(b, q, 11.4, 7);
      return b.build();
    },
  },
  // 2) A gradoni: quattro volumi arretrati con terrazze verdi.
  grattacielo_gradoni: {
    larghezza: 26.7, profondita: 25.3, altezza: 66.7,
    crea(q) {
      const b = new B(), d = det(q);
      const gradoni = [[26, 22, 18, 0], [21, 18, 16, 18], [16, 14.5, 16, 34], [11, 11, 14, 50]];
      gradoni.forEach(([w, dep, h, y0], i) => {
        b.box(i % 2 ? 'vetro2' : 'vetro', w, h, dep, 0, y0 + h / 2, -i * 1.1);
        b.box('cornice', w + 0.7, 0.55, dep + 0.7, 0, y0 + h + 0.27, -i * 1.1); // soletta terrazza
        if (i < 3 && d > 0) { // verde e ringhiera sul bordo libero
          b.box('verde', w - 1.2, 0.5, 1.6, 0, y0 + h + 0.8, dep / 2 - i * 1.1 - 0.4);
          if (d === 2) for (let x = -w / 2 + 1; x < w / 2; x += 2.2)
            b.sfera('verde', 0.55, x, y0 + h + 1.25, dep / 2 - i * 1.1 - 0.4, 1, 0.8, 1, 8);
        }
      });
      b.box('metallo', 7, 2.2, 7, 0, 65.6, -3.3); // volume tecnico
      if (d > 0) b.box('accento', 11.4, 0.3, 11.4, 0, 63.9, -3.3);
      ingressoTorre(b, q, 11, 8);
      return b.build();
    },
  },
  // 3) Elicoidale: piani quadrati ruotati progressivamente (twist a segmenti).
  grattacielo_elicoidale: {
    larghezza: 25, profondita: 25, altezza: 80.7,
    crea(q) {
      const b = new B(), d = det(q);
      const n = seg(q, 16, 12, 8), H = 72, w = 17;
      b.cyl('cornice', 11.5, 12.5, 1.4, seg(q, 24, 16, 10), 0, 0.7, 0);
      for (let i = 0; i < n; i++) {
        const y0 = 1.4 + (i * H) / n, ang = (i / (n - 1)) * 0.85;
        b.box('vetro3', w, H / n + 0.06, w, 0, y0 + H / (2 * n), 0, ang);
        if (d > 0) b.box('metallo', w + 0.45, 0.3, w + 0.45, 0, y0 + H / n, 0, ang);
      }
      b.box('metallo', 12, 2.4, 12, 0, 74.6, 0, 0.85);
      b.box('accento', 12.4, 0.35, 12.4, 0, 73.55, 0, 0.85);
      if (d === 2) b.cyl('metallo', 0.08, 0.15, 5, 6, 0, 78.2, 0);
      ingressoTorre(b, q, 8.6, 6);
      return b.build();
    },
  },
  // 4) Ad aletta a V: due ali vetrate angolate e spina centrale.
  grattacielo_aletta: {
    larghezza: 32.7, profondita: 20, altezza: 72.4,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('cornice', 30, 1.2, 20, 0, 0.6, 0);
      for (const s of [-1, 1]) {
        b.push(s * 7.6, 0, 0.8, s * -0.42);
        b.box('vetro', 15, 66, 7.5, 0, 34.2, 0);
        if (d > 0) for (let y = 8; y < 66; y += d === 2 ? 8.25 : 16.5)
          b.box('metallo', 15.4, 0.3, 7.9, 0, y, 0);
        b.box('metallo', 15.6, 1.1, 8.1, 0, 67.7, 0);
        b.pop();
      }
      b.box('vetro2', 5.5, 70, 9, 0, 36.2, -1.5); // spina centrale piu' alta
      b.box('accento', 0.5, 62, 0.5, 0, 34, 3.15); // lama luminosa frontale
      b.box('metallo', 6.4, 1.2, 9.8, 0, 71.8, -1.5);
      ingressoTorre(b, q, 5.6, 5);
      return b.build();
    },
  },
  // 5) Cilindrico: fusto tondo con anelli di piano e cupola tecnica.
  grattacielo_cilindrico: {
    larghezza: 23.1, profondita: 24.3, altezza: 78.7,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 30, 20, 12);
      b.cyl('cornice', 11, 11.6, 1.4, s, 0, 0.7, 0);
      b.cyl('vetro2', 9.2, 10, 64, s, 0, 33.4, 0);
      const anelli = d === 2 ? 9 : d === 1 ? 5 : 2;
      for (let i = 1; i <= anelli; i++) {
        const y = 1.4 + (i * 64) / (anelli + 0.5);
        const r = 10 - ((y - 1.4) / 64) * 0.8 + 0.22;
        b.cyl('metallo', r, r, 0.4, s, 0, y, 0);
      }
      b.cyl('metallo', 6.5, 9.2, 4.5, s, 0, 67.6, 0); // rastremazione sommita'
      b.sfera('vetro', 6.4, 0, 69.8, 0, 1, 0.55, 1, s); // cupola
      b.box('accento', 13.4, 0.35, 13.4, 0, 65.9, 0, Math.PI / 4);
      if (d === 2) { b.cyl('metallo', 0.08, 0.14, 5.5, 6, 0, 75.5, 0); b.sfera('accento', 0.3, 0, 78.4, 0, 1, 1, 1, 10); }
      ingressoTorre(b, q, 9.8, 6.5);
      return b.build();
    },
  },
  // Pensilina del tram: banchina, tetto curvo in vetro, panca, cartello.
  pensilina_tram: {
    larghezza: 12.4, profondita: 3.7, altezza: 3.5,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('cornice', 12, 0.35, 3.6, 0, 0.17, 0); // banchina
      b.box('accento', 12, 0.1, 0.35, 0, 0.4, 1.55); // linea di sicurezza
      for (const x of [-5.2, -1.75, 1.75, 5.2])
        b.cyl('metallo', 0.09, 0.09, 3.0, seg(q, 12, 10, 6), x, 1.85, -1.25);
      // tetto curvo: settore di cilindro aperto
      b.push(0, 1.0, 0, 0, 0, Math.PI / 2);
      b.add(new THREE.CylinderGeometry(2.4, 2.4, 12.4, seg(q, 20, 14, 8), 1, true, 0.7, 1.74), 'vetro');
      b.pop();
      b.box('metallo', 12.4, 0.16, 0.3, 0, 3.42, 1.62);
      b.box('metallo', 12.4, 0.16, 0.3, 0, 3.3, -1.45);
      if (d > 0) { // parete vetrata posteriore e pannello orari generico
        b.box('vetro', 11.4, 1.9, 0.06, 0, 1.55, -1.5);
        b.box('bianco', 1.1, 1.5, 0.08, -4.4, 1.75, -1.42);
        b.box('accento', 1.1, 0.3, 0.09, -4.4, 2.32, -1.42);
        if (d === 2) for (let i = 0; i < 4; i++) b.box('metallo', 0.85, 0.07, 0.09, -4.4, 1.95 - i * 0.24, -1.42);
      }
      // panca interna
      b.box('legno', 5.5, 0.12, 0.55, 0.6, 0.85, -0.95);
      if (d > 0) b.box('legno', 5.5, 0.5, 0.1, 0.6, 1.3, -1.28, 0, -0.18);
      for (const x of [-1.8, 3.0]) b.box('metallo', 0.12, 0.55, 0.5, x, 0.6, -0.95);
      // palina con cartello generico
      b.cyl('metallo', 0.06, 0.06, 3.2, 8, 5.7, 1.6, 1.2);
      b.box('accento', 0.85, 0.85, 0.08, 5.7, 3.0, 1.2);
      b.box('bianco', 0.6, 0.22, 0.09, 5.7, 3.05, 1.2);
      if (d === 2) b.box('bianco', 0.45, 0.14, 0.09, 5.7, 2.78, 1.2);
      return b.build();
    },
  },
  // Robot di servizio: corpo ovoidale, visiera luminosa, braccia, ruota.
  robot_servizio: {
    larghezza: 1.4, profondita: 0.8, altezza: 2.2,
    crea(q) {
      const b = new B(), d = det(q), s = seg(q, 20, 14, 7);
      b.cyl('scuro', 0.34, 0.4, 0.28, s, 0, 0.14, 0); // base mobile
      if (d > 0) b.toro('accento', 0.37, 0.035, 0, 0.3, 0, Math.PI / 2, 0, 0, s);
      b.sfera('bianco', 0.42, 0, 0.85, 0, 1, 1.25, 0.88, s); // corpo
      b.box('accento', 0.4, 0.3, 0.06, 0, 0.92, 0.36); // schermo petto
      if (d === 2) b.box('bianco', 0.3, 0.07, 0.07, 0, 0.97, 0.37);
      b.sfera('bianco', 0.3, 0, 1.52, 0, 1.08, 0.92, 0.95, s); // testa
      b.sfera('scuro', 0.24, 0, 1.53, 0.1, 1.05, 0.72, 0.8, s); // visiera
      b.sfera('accento', 0.055, -0.1, 1.56, 0.3, 1, 1.5, 0.5, seg(q, 10, 8, 6)); // occhi
      b.sfera('accento', 0.055, 0.1, 1.56, 0.3, 1, 1.5, 0.5, seg(q, 10, 8, 6));
      for (const lato of [-1, 1]) { // braccia articolate
        b.sfera('metallo', 0.11, lato * 0.42, 1.12, 0, 1, 1, 1, seg(q, 12, 9, 6));
        b.cyl('bianco', 0.075, 0.085, 0.5, seg(q, 10, 8, 6), lato * 0.52, 0.86, 0.05, 0, 0.25, lato * 0.35);
        if (d > 0) b.sfera('metallo', 0.09, lato * 0.6, 0.6, 0.14, 1, 1, 1, seg(q, 10, 8, 6));
      }
      if (d === 2) { b.cyl('metallo', 0.02, 0.02, 0.34, 6, 0.16, 1.92, 0); b.sfera('accento', 0.05, 0.16, 2.1, 0, 1, 1, 1, 8); }
      return b.build();
    },
  },
  // Panchina moderna: doghe in legno, struttura metallica, braccioli.
  panchina: {
    larghezza: 2.2, profondita: 0.8, altezza: 1.1,
    crea(q) {
      const b = new B(), d = det(q);
      const doghe = d === 2 ? 4 : 3;
      for (let i = 0; i < doghe; i++)
        b.box('legno', 2.2, 0.06, 0.13, 0, 0.46, -0.24 + i * (0.55 / doghe));
      for (let i = 0; i < (d === 0 ? 1 : 3); i++)
        b.box('legno', 2.2, 0.14, 0.05, 0, 0.68 + i * 0.17, -0.33 - i * 0.035, 0, -0.16);
      for (const x of [-0.95, 0.95]) {
        b.box('metallo', 0.09, 0.46, 0.6, x, 0.23, 0);
        b.box('metallo', 0.09, 0.62, 0.09, x, 0.72, -0.36, 0, -0.16);
        if (d > 0) b.box('metallo', 0.08, 0.06, 0.55, x, 0.68, -0.02); // bracciolo
      }
      if (d === 2) b.box('metallo', 1.9, 0.06, 0.06, 0, 0.14, 0.22);
      return b.build();
    },
  },
  // Aiuola con siepe, fiori e alberello.
  aiuola: {
    larghezza: 4.8, profondita: 2.2, altezza: 3.5,
    crea(q) {
      const b = new B(), d = det(q);
      b.box('cornice', 4.4, 0.5, 2.2, 0, 0.25, 0);
      b.box('scuro', 4.05, 0.16, 1.85, 0, 0.52, 0); // terra
      const n = seg(q, 7, 5, 3);
      for (let i = 0; i < n; i++) {
        const x = -1.8 + (i * 3.6) / (n - 1);
        b.sfera('verde', 0.42, x, 0.82, 0.55, 1.15, 0.75, 1, seg(q, 11, 9, 7));
        b.sfera('verde', 0.38, x + 0.25, 0.78, -0.6, 1.15, 0.75, 1, seg(q, 11, 9, 7));
      }
      if (d > 0) for (let i = 0; i < (d === 2 ? 14 : 8); i++) {
        const x = -1.9 + ((i * 37) % 38) / 10, z = i % 2 ? 0.62 : -0.68;
        b.sfera('accento', 0.09, x, 1.08, z, 1, 0.8, 1, 7);
      }
      b.cyl('legno', 0.07, 0.11, 1.7, 8, 0, 1.35, 0); // alberello
      b.sfera('verde', 0.85, 0, 2.65, 0, 1, 1.05, 1, seg(q, 15, 11, 8));
      if (d === 2) { b.sfera('verde', 0.55, 0.62, 2.25, 0.2, 1, 1, 1, 12); b.sfera('verde', 0.5, -0.58, 2.35, -0.15, 1, 1, 1, 12); }
      return b.build();
    },
  },
};
