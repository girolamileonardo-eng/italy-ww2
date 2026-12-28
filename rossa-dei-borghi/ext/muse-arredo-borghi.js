// Arredo dei tre borghi — La Rossa dei Borghi. Three.js 0.160.
// Monta pezzi già approvati, non li rifà: vetrine/targhe/civici/tombini/tende da
// dettagli.js, insegne da insegne.js, fontana/pozzo/panchina/lampione/vaso/arco
// da contributi/chatgpt/borghi.js. Disposizione deterministica (seme fisso).
// InstancedMesh divisi in quadrati di 120 m, userData.vd = distanza di visione.
import * as THREE from 'three';
import {DISEGNI as DET} from './muse-dettagli.js';
import {DISEGNI as INS, STILI_INSEGNA} from './muse-insegne.js';
import {MODELLI} from './chatgpt-borghi.js';

const TAU = Math.PI * 2;
function mulberry32(seme) {
  let a = seme >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const finito = (v, d = 0) => (Number.isFinite(v) ? v : d);

// Tipi negozio richiesti -> tipo vetrina di dettagli.js (tabacchi adattato).
const TIPO_VETRINA = {
  forno: 'forno', bar: 'bar', alimentari: 'alimentari', farmacia: 'farmacia',
  ferramenta: 'ferramenta', tabacchi: 'alimentari',
  frutta_verdura: 'frutta_verdura', fioraio: 'fioraio', barbiere: 'barbiere',
  libreria: 'libreria', abbigliamento: 'abbigliamento',
};
const NOMI_VIE = ['Via del Tufo', 'Via delle Rose', 'Via del Forno', 'Via della Torre',
  'Via dei Calanchi', 'Via del Ponte', 'Via delle Cantine', 'Via del Mercato',
  'Via della Fontana', 'Via degli Ulivi', 'Via del Castello', 'Via delle Mura',
  'Via del Mulino', 'Via della Chiesa', 'Via dei Giardini', 'Via del Belvedere'];
// Sagre inventate per i manifesti sui muri.
const SAGRE = [
  ['SAGRA', 'della Nocciola', '#a35d43', '#f2e3c2'], ['FESTA', 'del Vino Nuovo', '#6e3a44', '#f0e0cc'],
  ['SAGRA', 'della Porchetta', '#8a5a34', '#f4e8ce'], ['FESTA', 'di Mezza Estate', '#4e6e8f', '#eef0dc'],
  ['SAGRA', 'dell\u2019Olio', '#6b7f4a', '#f2eed4'], ['FESTA', 'del Borgo Antico', '#7d5a72', '#f2e6ea'],
  ['SAGRA', 'delle Castagne', '#5d4a32', '#f0e2c8'], ['FESTA', 'della Vendemmia', '#5e4632', '#f4ead2'],
];

// ---------------------------------------------------------------- atlante 2D
// Tutte le texture piatte (vetrine, insegne, targhe, civici, manifesti, tombini,
// tende) vivono in un unico atlante; ogni istanza porta il suo rettangolo UV.
class Atlante {
  constructor() {
    this.W = 4096; this.H = 2048;
    this.voci = new Map(); // chiave -> {w,h,disegna}
    this.rett = new Map(); // chiave -> [u0,v0,du,dv]
  }
  chiedi(chiave, w, h, disegna) {
    if (!this.voci.has(chiave)) this.voci.set(chiave, {w, h, disegna});
  }
  costruisci() {
    // impacchettamento a scaffali, dal più alto al più basso: deterministico
    const lista = [...this.voci.entries()].sort((a, b) => b[1].h - a[1].h || (a[0] < b[0] ? -1 : 1));
    let x = 0, y = 0, rigaH = 0;
    for (const [chiave, v] of lista) {
      if (x + v.w > this.W) { x = 0; y += rigaH; rigaH = 0; }
      if (y + v.h > this.H) { // atlante pieno: riusa il primo rettangolo (mai NaN)
        this.trabocco = (this.trabocco || 0) + 1;
        this.rett.set(chiave, this.rett.values().next().value || [0, 0, 0.01, 0.01]);
        continue;
      }
      v.x = x; v.y = y;
      this.rett.set(chiave, [x / this.W, 1 - (y + v.h) / this.H, v.w / this.W, v.h / this.H]);
      x += v.w; rigaH = Math.max(rigaH, v.h);
    }
    let tex;
    const doc = globalThis.document;
    if (doc && doc.createElement) {
      const cv = doc.createElement('canvas'); cv.width = this.W; cv.height = this.H;
      const g = cv.getContext('2d', {willReadFrequently: true});
      for (const v of this.voci.values()) {
        if (v.x === undefined) continue;
        // ogni disegno su una tela sua: se uno sbaglia non rovina gli altri
        const t = doc.createElement('canvas'); t.width = v.w; t.height = v.h;
        const k = t.getContext('2d', {willReadFrequently: true}), arcTo = k.arcTo.bind(k);
        k.arcTo = (x1, y1, x2, y2, r) => arcTo(x1, y1, x2, y2, Math.max(0, r));
        try { v.disegna(k, v.w, v.h); } catch (e) { console.warn('arredo: disegno', e.message) }
        g.drawImage(t, v.x, v.y);
      }
      tex = new THREE.CanvasTexture(cv);
    } else { // Node / harness: texture segnaposto, geometrie e conteggi veri
      const d = new Uint8Array(4 * 4 * 4).fill(200);
      tex = new THREE.DataTexture(d, 4, 4, THREE.RGBAFormat);
    }
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    this.texture = tex; this.tela = tex.image;
    return tex;
  }
  uv(chiave) { return this.rett.get(chiave) || [0, 0, 0.01, 0.01]; }
}
function materialeAtlante(tex, latoDoppio = false) {
  const m = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.92, metalness: 0, alphaTest: 0.35,
    side: latoDoppio ? THREE.DoubleSide : THREE.FrontSide,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute vec4 aUV;\n' + s.vertexShader.replace(
      '#include <uv_vertex>', 'vMapUv = aUV.xy + uv * aUV.zw;');
  };
  m.customProgramCacheKey = () => 'arredo-atlante';
  return m;
}

// ------------------------------------------------------- geometrie costruite
class Costruttore {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  quad(col, a, b, c, d) { // a,b,c,d in senso antiorario guardando la faccia
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b),
      C = new THREE.Vector3(...c), D = new THREE.Vector3(...d);
    const nor = new THREE.Vector3().subVectors(B, A)
      .cross(new THREE.Vector3().subVectors(D, A)).normalize();
    const col3 = new THREE.Color(col);
    for (const [P, uu, vv] of [[A, 0, 0], [B, 1, 0], [C, 1, 1], [A, 0, 0], [C, 1, 1], [D, 0, 1]]) {
      this.p.push(P.x, P.y, P.z); this.n.push(nor.x, nor.y, nor.z);
      this.u.push(uu, vv); this.c.push(col3.r, col3.g, col3.b);
    }
  }
  box(col, x, y, z, w, h, d) {
    const x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2, z0 = z - d / 2, z1 = z + d / 2;
    this.quad(col, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); // fronte +Z
    this.quad(col, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]); // retro
    this.quad(col, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); // destra
    this.quad(col, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); // sinistra
    this.quad(col, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); // sopra
    this.quad(col, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); // sotto
  }
  sfera(col, x, y, z, r, seg = 6) {
    const col3 = new THREE.Color(col);
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
      for (let j = 0; j < seg / 2; j++) {
        const p0 = (j / (seg / 2)) * Math.PI, p1 = ((j + 1) / (seg / 2)) * Math.PI;
        const P = (a, p) => [x + r * Math.sin(p) * Math.sin(a), y + r * Math.cos(p), z + r * Math.sin(p) * Math.cos(a)];
        this.quad(col, P(a0, p1), P(a1, p1), P(a1, p0), P(a0, p0));
      }
    }
    void col3;
  }
  fine() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
}
function geoTelaio() { // telaio vetrina, unità 1x1, fronte +Z, spessore verso la strada
  const b = new Costruttore(), legno = '#5d4a36', legno2 = '#6e5840';
  b.box(legno, -0.485, 0, 0.03, 0.05, 1, 0.1);
  b.box(legno, 0.485, 0, 0.03, 0.05, 1, 0.1);
  b.box(legno, 0, 0.485, 0.03, 1, 0.05, 0.1);
  b.box(legno2, 0, -0.475, 0.05, 1.02, 0.07, 0.16); // davanzale
  b.box(legno, -0.16, 0, 0.02, 0.025, 0.94, 0.06);  // montanti
  b.box(legno, 0.16, 0, 0.02, 0.025, 0.94, 0.06);
  b.box(legno, 0, 0.18, 0.02, 0.94, 0.025, 0.06);   // traversa
  return b.fine();
}
function geoCampanello() {
  const b = new Costruttore();
  b.box('#8c7a5c', 0, 0, 0.015, 0.09, 0.16, 0.03);
  b.box('#3c3a36', 0, 0.02, 0.04, 0.035, 0.035, 0.03);
  b.box('#c9b896', 0, -0.045, 0.035, 0.06, 0.03, 0.012);
  return b.fine();
}
function geoLanterna() { // braccio a muro + lanterna, origine sul muro
  const b = new Costruttore(), ferro = '#3f3d38';
  b.box(ferro, 0, 0.12, 0.02, 0.05, 0.3, 0.04);
  b.box(ferro, 0, 0.26, 0.2, 0.035, 0.035, 0.42);
  b.box(ferro, 0, 0.16, 0.38, 0.02, 0.2, 0.02);
  b.box(ferro, 0, 0.08, 0.38, 0.24, 0.05, 0.24);   // cappello
  b.box('#e8d9ae', 0, -0.06, 0.38, 0.17, 0.24, 0.17); // vetro caldo
  b.box(ferro, 0, -0.2, 0.38, 0.2, 0.04, 0.2);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    b.box(ferro, sx * 0.09, -0.06, 0.38 + sz * 0.09, 0.02, 0.26, 0.02);
  return b.fine();
}
function geoGerani() { // cassetta sotto finestra con gerani
  const b = new Costruttore();
  b.box('#9f674d', 0, 0, 0.1, 0.95, 0.22, 0.26);
  b.box('#b17b60', 0, 0.12, 0.1, 1.0, 0.05, 0.3);
  const r = mulberry32(4711);
  for (let i = 0; i < 7; i++) {
    const x = -0.4 + i * 0.135, y = 0.2 + r() * 0.08;
    b.sfera(i % 2 ? '#5d7050' : '#687a56', x, y, 0.1 + (r() - 0.5) * 0.1, 0.085);
    if (i % 2 === 0) b.sfera(i % 4 ? '#a76159' : '#b77b74', x + 0.04, y + 0.07, 0.14, 0.05);
  }
  return b.fine();
}
function geoSedia() {
  const b = new Costruttore(), legno = '#7a5f42';
  b.box(legno, 0, 0.45, 0, 0.44, 0.04, 0.42);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    b.box(legno, sx * 0.19, 0.22, sz * 0.18, 0.04, 0.45, 0.04);
  b.box(legno, -0.19, 0.72, -0.19, 0.04, 0.55, 0.04);
  b.box(legno, 0.19, 0.72, -0.19, 0.04, 0.55, 0.04);
  b.box(legno, 0, 0.88, -0.19, 0.42, 0.09, 0.03);
  b.box(legno, 0, 0.68, -0.19, 0.42, 0.07, 0.03);
  return b.fine();
}
function geoTenda() { // telo inclinato + mantovana, unità larga 1, origine al muro in alto
  const b = new Costruttore();
  b.quad('#ffffff', [-0.5, 0, 0], [0.5, 0, 0], [0.5, -0.42, 0.95], [-0.5, -0.42, 0.95]);
  b.quad('#ffffff', [-0.5, -0.42, 0.95], [0.5, -0.42, 0.95], [0.5, -0.62, 0.95], [-0.5, -0.62, 0.95]);
  return b.fine();
}

// Manifesto sagra disegnato qui (inventato, sobrio), 8 varianti.
function disegnaSagra(g, w, h, idx) {
  const [titolo, sotto, colore, fondo] = SAGRE[idx % SAGRE.length];
  g.fillStyle = fondo; g.fillRect(0, 0, w, h);
  g.strokeStyle = colore; g.lineWidth = 7; g.strokeRect(12, 12, w - 24, h - 24);
  g.fillStyle = colore;
  g.beginPath(); g.arc(w / 2, h * 0.3, w * 0.17, 0, TAU); g.fill();
  g.fillStyle = fondo;
  g.beginPath(); g.arc(w / 2, h * 0.3, w * 0.11, 0, TAU); g.fill();
  g.fillStyle = colore; g.textAlign = 'center';
  g.font = `bold ${Math.round(w * 0.17)}px Georgia, serif`;
  g.fillText(titolo, w / 2, h * 0.58);
  g.font = `italic ${Math.round(w * 0.105)}px Georgia, serif`;
  const parole = sotto.split(' ');
  if (parole.length > 2) {
    g.fillText(parole.slice(0, 2).join(' '), w / 2, h * 0.68);
    g.fillText(parole.slice(2).join(' '), w / 2, h * 0.77);
  } else g.fillText(sotto, w / 2, h * 0.7);
  g.font = `${Math.round(w * 0.075)}px Georgia, serif`;
  g.fillText('piazza del borgo · ingresso libero', w / 2, h * 0.9);
}

// ------------------------------------------------------------------- arredo
export function arredaBorghi({W, facciate = [], vie = [], piazze = [], libero, quota, addSol, lite = false} = {}) {
  const rng = mulberry32(20261228);
  const eLibero = typeof libero === 'function' ? libero : () => true;
  const eQuota = typeof quota === 'function' ? quota : () => 0;
  const atlante = new Atlante();
  const istanze = new Map(); // chiave tipo -> [{x,y,z,yaw,sx,sy,sz,uv}]
  const conteggi = {};
  const aggiungi = (tipo, x, y, z, yaw, sx = 1, sy = 1, sz = 1, uv = null) => {
    if (![x, y, z, yaw, sx, sy, sz].every(Number.isFinite)) return;
    if (!istanze.has(tipo)) istanze.set(tipo, []);
    istanze.get(tipo).push({x, y, z, yaw, sx, sy, sz, uv});
    conteggi[tipo] = (conteggi[tipo] || 0) + 1;
  };

  // texture richieste
  for (const tipo of new Set(Object.values(TIPO_VETRINA)))
    atlante.chiedi('vetrina:' + tipo, 384, 288,
      (g, w, h) => DET.vetrina.disegna(g, w, h, {tipo}));
  for (let i = 0; i < 4; i++)
    atlante.chiedi('tenda:' + i, 256, 64,
      (g, w, h) => DET.tenda_sole.disegna(g, w, h, {variante: DET.tenda_sole.varianti[i]}));
  for (let i = 0; i < 4; i++)
    atlante.chiedi('tombino:' + i, 128, 128,
      (g, w, h) => DET.tombino.disegna(g, w, h, {variante: DET.tombino.varianti[i]}));
  for (let i = 0; i < 2; i++)
    atlante.chiedi('griglia:' + i, 128, 128,
      (g, w, h) => DET.griglia_scolo.disegna(g, w, h, {variante: DET.griglia_scolo.varianti[i]}));
  for (let i = 0; i < SAGRE.length; i++)
    atlante.chiedi('sagra:' + i, 192, 288, (g, w, h) => disegnaSagra(g, w, h, i));
  atlante.chiedi('strappato', 192, 192,
    (g, w, h) => DET.segno_tempo.disegna(g, w, h, {variante: 'manifesto_strappato'}));

  const fac = facciate.filter((f) => f && [f.x, f.y, f.z, f.nx, f.nz].every(Number.isFinite));
  const civicoBorgo = [0, 0, 0];
  let ultimoManifesto = -1;

  fac.forEach((f, i) => {
    const nl = Math.hypot(f.nx, f.nz) || 1;
    const nx = f.nx / nl, nz = f.nz / nl;
    const yaw = Math.atan2(nx, nz);
    const tx = nz, tz = -nx; // tangente lungo la facciata
    const larg = clamp(finito(f.larghezza, 7), 3, 16);
    const borgo = clamp(Math.round(finito(f.borgo, 0)), 0, 2);
    const punto = (u, d, dy) => [f.x + tx * u + nx * d, f.y + dy, f.z + tz * u + nz * d];
    const rngF = mulberry32(20261228 + i * 7919); // stabile anche se libero() cambia
    const r1 = rngF(), r2 = rngF(), r3 = rngF();

    // numero civico su tutte le case
    const numero = (civicoBorgo[borgo] = civicoBorgo[borgo] % 99 + 1);
    atlante.chiedi('civico:' + numero, 64, 64,
      (g, w, h) => DET.numero_civico.disegna(g, w, h, {numero}));
    {
      const [x, y, z] = punto(-larg / 2 + 0.55, 0.045, 2.2);
      aggiungi('civico', x, y, z, yaw, 0.3, 0.3, 1, 'civico:' + numero);
    }
    // campanello accanto alla porta (laterale, mai in mezzo)
    {
      const [x, y, z] = punto(larg / 2 - 0.55, 0.03, 1.45);
      aggiungi('campanello', x, y, z, yaw);
    }
    // lanterna a muro, una casa su quattro
    if (i % 4 === 1) {
      const [x, y, z] = punto(larg / 2 - 0.5, 0.02, 2.95);
      aggiungi('lanterna', x, y, z, yaw);
    }
    // gerani sotto alcune finestre del primo piano
    if (f.gerani && r1 < (lite ? 0.18 : 0.36)) {
      const u = (r2 - 0.5) * Math.max(1, larg - 2.4);
      const [x, y, z] = punto(u, 0.04, 3.32);
      aggiungi('gerani', x, y, z, yaw);
    }
    // manifesto sagra, una casa ogni sei, mai due uguali vicini
    if (i % 6 === 3 && (!lite || i % 12 === 3)) {
      let v = (Math.floor(i / 6) + borgo * 3) % SAGRE.length;
      if (v === ultimoManifesto) v = (v + 1) % SAGRE.length;
      ultimoManifesto = v;
      const u = (r3 < 0.5 ? -1 : 1) * Math.max(0.8, larg / 2 - 0.85);
      const [x, y, z] = punto(u, 0.035, 1.75);
      aggiungi('manifesto', x, y, z, yaw, 0.92, 1.38, 1, 'sagra:' + v);
      if (r2 < 0.4) { // a volte resta anche un manifesto strappato accanto
        const [x2, y2, z2] = punto(u + (u < 0 ? 1.05 : -1.05), 0.03, 1.6);
        aggiungi('manifesto', x2, y2, z2, yaw, 0.7, 0.7, 1, 'strappato');
      }
    }

    // negozio: vetrina, telaio, insegna, tenda, vasi/sedia ai lati
    if (f.negozio && f.negozio.tipo) {
      const tipo = TIPO_VETRINA[f.negozio.tipo] || 'alimentari';
      const nome = String(f.negozio.nome || f.negozio.tipo).slice(0, 28);
      const vw = clamp(larg * 0.68, 2.2, 3.8), vh = 2.65;
      const stile = STILI_INSEGNA[(i + borgo * 4) % STILI_INSEGNA.length];
      const chiaveIns = 'insegna:' + nome + '|' + stile;
      atlante.chiedi(chiaveIns, 384, 96,
        (g, w, h) => INS.insegna_negozio.disegna(g, w, h, {nome, stile}));
      {
        const [x, y, z] = punto(0, 0.055, vh / 2 + 0.12);
        aggiungi('vetrina', x, y, z, yaw, vw, vh, 1, {chiave: 'vetrina:' + tipo, crop: [0.06, 0.17, 0.94, 0.89]});
        const [tx2, ty2, tz2] = punto(0, 0.02, vh / 2 + 0.12);
        aggiungi('telaio', tx2, ty2, tz2, yaw, vw, vh, 1);
        const [ix, iy, iz] = punto(0, 0.09, vh + 0.74);
        aggiungi('insegna', ix, iy, iz, yaw, vw, vw * 0.25, 1, chiaveIns);
        const [ax, ay, az] = punto(0, 0.06, vh + 0.18);
        aggiungi('tenda', ax, ay, az, yaw, vw + 0.15, 1, 1, 'tenda:' + ((i + borgo) % 4));
      }
      // vasi e sedia davanti, ai lati della vetrina (mai davanti alla porta)
      if (r1 < (lite ? 0.3 : 0.62)) {
        for (const lato of [-1, 1]) {
          const u = lato * (vw / 2 + 0.5);
          const [x, , z] = punto(u, 0.78, 0);
          if (eLibero(x, z, 0.45))
            aggiungi('vaso', x, eQuota(x, z), z, rngF() * TAU);
        }
      }
      if ((f.negozio.tipo === 'bar' || f.negozio.tipo === 'alimentari') && r2 < 0.7) {
        const u = (r3 < 0.5 ? -1 : 1) * (vw / 2 + 1.15);
        const [x, , z] = punto(u, 0.68, 0);
        if (eLibero(x, z, 0.4))
          aggiungi('sedia', x, eQuota(x, z), z, yaw + (rngF() - 0.5) * 0.7);
      }
    }
  });

  // targhe via all'inizio di ogni via, sulla facciata più vicina
  vie.forEach((via, vi) => {
    if (!via || !Array.isArray(via.p) || via.p.length < 2) return;
    const [sx, sz] = via.p[0];
    let best = null, bd = 1e9;
    for (const f of fac) {
      const d = Math.hypot(f.x - sx, f.z - sz);
      if (d < bd) { bd = d; best = f; }
    }
    if (!best || bd > 28 || !via.nome) return; // solo nomi veri
    const nome = String(via.nome || NOMI_VIE[vi % NOMI_VIE.length]).slice(0, 30);
    const chiave = 'targa:' + nome;
    atlante.chiedi(chiave, 256, 128,
      (g, w, h) => DET.targa_via.disegna(g, w, h, {testo: nome}));
    const nl = Math.hypot(best.nx, best.nz) || 1;
    const nx = best.nx / nl, nz = best.nz / nl;
    const larg = clamp(finito(best.larghezza, 7), 3, 16);
    const u = larg / 2 - 0.95;
    aggiungi('targa',
      best.x + nz * u + nx * 0.045, best.y + 2.65, best.z - nx * u + nz * 0.045,
      Math.atan2(nx, nz), 1.15, 0.575, 1, chiave);
  });

  // tombini e griglie ogni 25 m, a bordo strada (flush, non in mezzo)
  vie.forEach((via) => {
    if (!via || !Array.isArray(via.p) || via.p.length < 2) return;
    const w = clamp(finito(via.w, 6), 2, 20);
    let resto = 12.5, lato = 1, n = 0;
    for (let i = 1; i < via.p.length; i++) {
      const [ax, az] = via.p[i - 1], [bx, bz] = via.p[i];
      const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
      if (!Number.isFinite(len) || len < 0.01) continue;
      const ux = dx / len, uz = dz / len;
      let s = resto;
      while (s < len) {
        const off = lato * Math.max(0.4, w / 2 - 0.38);
        const x = ax + ux * s - uz * off, z = az + uz * s + ux * off;
        const griglia = n % 2 === 1;
        aggiungi(griglia ? 'griglia' : 'tombino', x, eQuota(x, z) + 0.02, z,
          Math.atan2(ux, uz), griglia ? 0.85 : 0.72, griglia ? 0.6 : 0.72, 1,
          griglia ? 'griglia:' + (n % 2) : 'tombino:' + (n % 4));
        lato = -lato; n++; s += 25;
      }
      resto = s - len;
    }
  });

  // archi nei vicoli larghi 2,5-4 m, con case vicine da entrambi i lati
  let archiVisti = 0;
  vie.forEach((via) => {
    if (!via || !Array.isArray(via.p) || via.p.length < 2) return;
    const w = finito(via.w, 0);
    if (w < 2.5 || w > 4) return;
    if (lite && archiVisti++ % 2 === 1) return;
    // segmento più lungo, arco a metà
    let best = null, bl = 0;
    for (let i = 1; i < via.p.length; i++) {
      const [ax, az] = via.p[i - 1], [bx, bz] = via.p[i];
      const len = Math.hypot(bx - ax, bz - az);
      if (len > bl) { bl = len; best = [ax, az, bx, bz]; }
    }
    if (!best || bl < 7) return;
    const [ax, az, bx, bz] = best;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1;
    const px = -dz / len, pz = dx / len; // perpendicolare
    const vicino = (s) => fac.some((f) =>
      Math.hypot(f.x - (mx + px * s * (w / 2 + 2)), f.z - (mz + pz * s * (w / 2 + 2))) < 6.5);
    if (!vicino(1) || !vicino(-1)) return;
    aggiungi('arco', mx, eQuota(mx, mz), mz, Math.atan2(dx, dz),
      clamp(w / 3.5, 0.72, 1.14), 1, 0.82);
  });

  // piazze: fontana/pozzo, panchine verso il centro, lampioni, vasi
  const solido = (x, z, r, h, yaw = 0, rett = null) => {
    if (typeof addSol !== 'function') return;
    const pts = [];
    if (rett) {
      const [hw, hd] = rett, c = Math.cos(yaw), s = Math.sin(yaw);
      for (const [lx, lz] of [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]])
        pts.push([x + lx * c + lz * s, z - lx * s + lz * c]);
    } else {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        pts.push([x + Math.sin(a) * r, z + Math.cos(a) * r]);
      }
    }
    try { addSol(pts, h); } catch (e) { /* il gioco può rifiutare: si va avanti */ }
  };
  piazze.forEach((pz, pi) => {
    if (!pz || ![pz.x, pz.z].every(Number.isFinite)) return;
    const r = clamp(finito(pz.r, 12), 5, 40);
    const fontana = r >= 9 && pi % 2 === 0;
    let cx = pz.x, cz = pz.z;
    if (!eLibero(cx, cz, fontana ? 2.1 : 1.3)) {
      let trovato = false;
      for (let k = 0; k < 8 && !trovato; k++) {
        const a = (k / 8) * TAU;
        const x = pz.x + Math.sin(a) * r * 0.3, z = pz.z + Math.cos(a) * r * 0.3;
        if (eLibero(x, z, fontana ? 2.1 : 1.3)) { cx = x; cz = z; trovato = true; }
      }
      if (!trovato) return;
    }
    aggiungi(fontana ? 'fontana' : 'pozzo', cx, eQuota(cx, cz), cz, rng() * TAU);
    solido(cx, cz, fontana ? 1.95 : 1.15, fontana ? 0.95 : 1.15);
    const nPanchine = clamp(Math.round(r / 3.2), 3, 6);
    for (let i = 0; i < nPanchine; i++) {
      const a = (i / nPanchine) * TAU + 0.4;
      const x = cx + Math.sin(a) * r * 0.58, z = cz + Math.cos(a) * r * 0.58;
      if (!eLibero(x, z, 1.1)) continue;
      const yaw = Math.atan2(cx - x, cz - z); // fronte +Z verso il centro
      aggiungi('panchina', x, eQuota(x, z), z, yaw);
      solido(x, z, 0, 0.68, yaw, [1.0, 0.32]);
    }
    const nLamp = Math.max(4, Math.floor((TAU * (r - 1)) / 14));
    for (let i = 0; i < nLamp; i++) {
      if (lite && i % 2 === 1) continue;
      const a = (i / nLamp) * TAU + 0.2;
      const x = pz.x + Math.sin(a) * (r - 1), z = pz.z + Math.cos(a) * (r - 1);
      if (!eLibero(x, z, 0.5)) continue;
      aggiungi('lampione', x, eQuota(x, z), z, Math.atan2(pz.x - x, pz.z - z));
    }
    const nVasi = lite ? 3 : 6;
    for (let i = 0; i < nVasi; i++) {
      const a = (i / nVasi) * TAU + 0.9;
      const x = cx + Math.sin(a) * r * 0.38, z = cz + Math.cos(a) * r * 0.38;
      if (eLibero(x, z, 0.5)) aggiungi('vaso', x, eQuota(x, z), z, rng() * TAU);
    }
  });

  // ------------------------------------------------------------ costruzione
  const tex = atlante.costruisci();
  const matAtlante = materialeAtlante(tex);
  const matAtlanteDS = materialeAtlante(tex, true);
  const matColore = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.94, metalness: 0});
  const piano = new THREE.PlaneGeometry(1, 1);
  const pianoTerra = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const qualita = lite ? 'leggera' : 'media';
  const modello = (nome) => {
    const g = MODELLI[nome].crea(qualita), parti = [];
    g.traverse((o) => { if (o.isMesh) parti.push({geo: o.geometry, mat: o.material}); });
    return parti;
  };
  // tipo -> {parti:[{geo,mat}], vd, ombra}
  const TIPI = {
    vetrina: {parti: [{geo: piano, mat: matAtlante}], vd: 160},
    insegna: {parti: [{geo: piano, mat: matAtlante}], vd: 160},
    tenda: {parti: [{geo: geoTenda(), mat: matAtlanteDS}], vd: 160, ombra: true},
    telaio: {parti: [{geo: geoTelaio(), mat: matColore}], vd: 160, ombra: true},
    civico: {parti: [{geo: piano, mat: matAtlante}], vd: 60},
    targa: {parti: [{geo: piano, mat: matAtlante}], vd: 60},
    manifesto: {parti: [{geo: piano, mat: matAtlante}], vd: 60},
    campanello: {parti: [{geo: geoCampanello(), mat: matColore}], vd: 60},
    lanterna: {parti: [{geo: geoLanterna(), mat: matColore}], vd: 60, ombra: true},
    gerani: {parti: [{geo: geoGerani(), mat: matColore}], vd: 60},
    sedia: {parti: [{geo: geoSedia(), mat: matColore}], vd: 60, ombra: true},
    tombino: {parti: [{geo: pianoTerra, mat: matAtlante}], vd: 60},
    griglia: {parti: [{geo: pianoTerra, mat: matAtlante}], vd: 60},
    fontana: {parti: modello('fontana_peperino'), vd: 260, ombra: true},
    pozzo: {parti: modello('pozzo'), vd: 260, ombra: true},
    panchina: {parti: modello('panchina_peperino'), vd: 160, ombra: true},
    lampione: {parti: modello('lampione_ghisa'), vd: 260, ombra: true},
    vaso: {parti: modello('vaso_gerani'), vd: 60, ombra: true},
    arco: {parti: modello('arco_vicolo'), vd: 260, ombra: true},
  };
  const triGeo = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const gruppo = new THREE.Group();
  gruppo.name = 'arredo-borghi';
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(),
    U = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3();
  let chiamate = 0, triangoli = 0;
  const perQuadrato = new Map(); // "cx,cz" -> {chiamate, triangoli}
  for (const [tipo, lista] of istanze) {
    const def = TIPI[tipo];
    if (!def || !lista.length) continue;
    const celle = new Map();
    for (const it of lista) {
      const k = Math.floor(it.x / 120) + ',' + Math.floor(it.z / 120);
      if (!celle.has(k)) celle.set(k, []);
      celle.get(k).push(it);
    }
    for (const [k, items] of celle) {
      if (!perQuadrato.has(k)) perQuadrato.set(k, {chiamate: 0, triangoli: 0});
      const pq = perQuadrato.get(k);
      for (const parte of def.parti) {
        const geo = parte.geo.clone();
        if (parte.mat === matAtlante || parte.mat === matAtlanteDS) {
          const aUV = new Float32Array(items.length * 4);
          items.forEach((it, i) => {
            if (it.uv && it.uv.crop) { // crop [x0,yAlto0,x1,yAlto1] nel canvas sorgente
              const [u0, v0, du, dv] = atlante.uv(it.uv.chiave);
              const [cx0, cy0, cx1, cy1] = it.uv.crop;
              aUV.set([u0 + cx0 * du, v0 + (1 - cy1) * dv, (cx1 - cx0) * du, (cy1 - cy0) * dv], i * 4);
            } else aUV.set(atlante.uv(it.uv), i * 4);
          });
          geo.setAttribute('aUV', new THREE.InstancedBufferAttribute(aUV, 4));
        }
        const mesh = new THREE.InstancedMesh(geo, parte.mat, items.length);
        items.forEach((it, i) => {
          M.compose(P.set(it.x, it.y, it.z), Q.setFromAxisAngle(U, it.yaw), S.set(it.sx, it.sy, it.sz));
          mesh.setMatrixAt(i, M);
        });
        mesh.instanceMatrix.needsUpdate = true;
        mesh.castShadow = !!def.ombra;
        mesh.receiveShadow = true;
        mesh.computeBoundingSphere();
        mesh.userData.vd = def.vd;
        mesh.userData.tipo = tipo;
        mesh.name = 'arredo-' + tipo;
        gruppo.add(mesh);
        chiamate++; pq.chiamate++;
        const t = triGeo(parte.geo) * items.length;
        triangoli += t; pq.triangoli += t;
      }
    }
  }
  if (W && W.grp) W.grp.add(gruppo);
  let maxChiamate = 0, maxTri = 0;
  for (const pq of perQuadrato.values()) {
    maxChiamate = Math.max(maxChiamate, pq.chiamate);
    maxTri = Math.max(maxTri, pq.triangoli);
  }
  const esito = { atlante,
    gruppo, conteggi, chiamate, triangoli: Math.round(triangoli),
    quadrati: perQuadrato.size, maxChiamateQuadrato: maxChiamate,
    maxTriangoliQuadrato: Math.round(maxTri), atlanteTrabocco: atlante.trabocco || 0,
  };
  if (W) W.arredo = esito;
  return esito;
}
export default arredaBorghi;
