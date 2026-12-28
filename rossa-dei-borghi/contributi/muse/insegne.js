// insegne.js — grafica 2D per La Rossa dei Borghi.
// Solo canvas 2D: niente librerie, niente immagini esterne, niente marchi reali.
// Ogni disegno: { larghezza, altezza, disegna(g, w, h, dati) }.
// I testi vengono misurati e ridotti finché entrano: mai tagliati.

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'Arial, Helvetica, sans-serif';
const MONO = '"Courier New", Courier, monospace';

// Palette elegante e un po' spenta, coerente in tutto il file.
const C = {
  crema: '#f3ead8', carta: '#efe3cb', inchiostro: '#33302b',
  bluPolvere: '#5d7d99', bluScuro: '#33475c', verdeSalvia: '#7d9271',
  verdeScuro: '#43563f', ocra: '#c29a4b', terracotta: '#b06a4e',
  rosaSpento: '#c98a94', grigioCaldo: '#8a8178', marrone: '#6e5138',
};

// Generatore pseudo-casuale con seme: grane e venature sempre uguali.
function rng(seme) {
  let s = seme >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function rr(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function cerchio(g, x, y, r) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
}

// Imposta il font più grande possibile perché `testo` entri in `maxW`.
function fontCheEntra(g, testo, maxW, px, famiglia, peso = 'bold', stile = '') {
  let p = px;
  const imposta = () => { g.font = `${stile} ${peso} ${p}px ${famiglia}`.trim(); };
  imposta();
  while (p > 10 && g.measureText(testo).width > maxW) { p -= 2; imposta(); }
  return p;
}

// Testo centrato, mai tagliato.
function testoCentrato(g, testo, cx, cy, maxW, px, famiglia, colore, peso = 'bold', stile = '') {
  const p = fontCheEntra(g, testo, maxW, px, famiglia, peso, stile);
  g.fillStyle = colore;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(testo, cx, cy);
  return p;
}

function grana(g, w, h, seme, colore, quanti, alfaMax = 0.08, raggioMax = 2.2) {
  const r = rng(seme);
  g.save();
  for (let i = 0; i < quanti; i++) {
    g.globalAlpha = 0.02 + r() * alfaMax;
    g.fillStyle = colore;
    cerchio(g, r() * w, r() * h, 0.6 + r() * raggioMax);
    g.fill();
  }
  g.restore();
}

function vite(g, x, y, r, colore, taglio) {
  cerchio(g, x, y, r); g.fillStyle = colore; g.fill();
  g.strokeStyle = taglio; g.lineWidth = Math.max(2, r * 0.28);
  g.beginPath(); g.moveTo(x - r * 0.65, y); g.lineTo(x + r * 0.65, y); g.stroke();
}

function cornice(g, w, h, margine, colore, spessore, raggio = 18) {
  rr(g, margine, margine, w - margine * 2, h - margine * 2, raggio);
  g.strokeStyle = colore; g.lineWidth = spessore; g.stroke();
}

// ---------------------------------------------------------------- insegne
export const STILI_INSEGNA = [
  'legno', 'ferro battuto', 'neon', 'smalto', 'pietra', 'ottone',
  'lavagna', 'ceramica', 'vetro smerigliato', 'carta vintage',
  'rame ossidato', 'marmo',
];

const STILI = {
  legno(g, w, h, nome) {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#8a6544'); grad.addColorStop(0.5, '#7a5638'); grad.addColorStop(1, '#6b4a30');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    const r = rng(11);
    for (let tavola = 0; tavola < 3; tavola++) {
      const y0 = (h / 3) * tavola;
      g.strokeStyle = 'rgba(46,30,18,0.55)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, y0); g.lineTo(w, y0); g.stroke();
      for (let i = 0; i < 9; i++) { // venature
        g.strokeStyle = `rgba(${r() > 0.5 ? '52,34,20' : '168,124,84'},${0.18 + r() * 0.22})`;
        g.lineWidth = 1.5 + r() * 2;
        const yy = y0 + 12 + r() * (h / 3 - 24);
        g.beginPath(); g.moveTo(0, yy);
        for (let x = 0; x <= w; x += 128) g.lineTo(x, yy + Math.sin(x / 140 + i) * 5);
        g.stroke();
      }
      const nx = 90 + r() * (w - 180), ny = y0 + h / 6; // nodo
      for (let k = 4; k > 0; k--) {
        g.strokeStyle = 'rgba(52,34,20,0.4)'; g.lineWidth = 2;
        g.beginPath(); g.ellipse(nx, ny, k * 7, k * 4.5, 0, 0, Math.PI * 2); g.stroke();
      }
    }
    cornice(g, w, h, 14, 'rgba(43,28,16,0.8)', 5, 10);
    vite(g, 42, 42, 11, '#4c4238', '#241c14'); vite(g, w - 42, 42, 11, '#4c4238', '#241c14');
    vite(g, 42, h - 42, 11, '#4c4238', '#241c14'); vite(g, w - 42, h - 42, 11, '#4c4238', '#241c14');
    g.save();
    g.shadowColor = 'rgba(30,18,8,0.65)'; g.shadowOffsetY = 4; g.shadowBlur = 2;
    testoCentrato(g, nome, w / 2, h / 2 + 2, w - 190, 118, SERIF, '#f6ecd4');
    g.restore();
  },

  'ferro battuto'(g, w, h, nome) {
    g.fillStyle = '#2f3833'; g.fillRect(0, 0, w, h);
    grana(g, w, h, 23, '#10150f', 260, 0.12);
    cornice(g, w, h, 18, '#c8a75a', 4, 26);
    cornice(g, w, h, 34, 'rgba(200,167,90,0.55)', 2, 20);
    // Volute agli angoli
    g.strokeStyle = '#c8a75a'; g.lineWidth = 5; g.lineCap = 'round';
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const cx = sx > 0 ? 58 : w - 58, cy = sy > 0 ? 58 : h - 58;
      g.beginPath();
      for (let a = 0; a <= Math.PI * 3.4; a += 0.25) {
        const rad = 30 - a * 2.4;
        const x = cx + Math.cos(a * sx) * rad, y = cy + Math.sin(a * sy) * rad * 0.8;
        a === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      g.stroke();
      cerchio(g, cx + sx * 44, cy, 5); g.fillStyle = '#c8a75a'; g.fill();
    }
    testoCentrato(g, nome, w / 2, h / 2, w - 260, 108, SERIF, '#e8d9ae');
  },

  neon(g, w, h, nome) {
    const grad = g.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, w * 0.62);
    grad.addColorStop(0, '#26313f'); grad.addColorStop(1, '#141b24');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    g.save();
    g.shadowColor = '#7fb6c9'; g.shadowBlur = 26;
    rr(g, 30, 30, w - 60, h - 60, 46);
    g.strokeStyle = '#a8d4e2'; g.lineWidth = 5; g.stroke();
    g.shadowColor = '#d98ca6'; g.shadowBlur = 34;
    const p = fontCheEntra(g, nome, w - 220, 116, SANS, 'bold', 'italic');
    g.fillStyle = '#f7dce6'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(nome, w / 2, h / 2);
    g.shadowBlur = 12; g.fillText(nome, w / 2, h / 2);
    g.restore();
    void p;
  },

  smalto(g, w, h, nome) {
    g.fillStyle = '#f1e8d2'; g.fillRect(0, 0, w, h);
    cornice(g, w, h, 16, '#3f6b6e', 10, 30);
    cornice(g, w, h, 40, 'rgba(63,107,110,0.5)', 2.5, 22);
    const grad = g.createLinearGradient(0, 0, w, h); // riflesso smalto
    grad.addColorStop(0, 'rgba(255,255,255,0.5)'); grad.addColorStop(0.35, 'rgba(255,255,255,0)');
    grad.addColorStop(0.7, 'rgba(255,255,255,0.16)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    const r = rng(37); // piccole scheggiature
    g.fillStyle = 'rgba(90,78,60,0.5)';
    for (let i = 0; i < 10; i++) { cerchio(g, 30 + r() * (w - 60), r() > 0.5 ? 24 + r() * 14 : h - 24 - r() * 14, 2 + r() * 3.5); g.fill(); }
    testoCentrato(g, nome.toUpperCase(), w / 2, h / 2, w - 200, 104, SANS, '#a85a41');
  },

  pietra(g, w, h, nome) {
    g.fillStyle = '#9a948a'; g.fillRect(0, 0, w, h);
    const r = rng(41);
    for (let fila = 0; fila < 2; fila++) { // conci
      const y0 = fila * h / 2;
      let x = fila ? -90 : 0;
      while (x < w) {
        const bw = 128 + r() * 84;
        const v = 146 + r() * 24 | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 12})`;
        g.fillRect(x + 3, y0 + 3, bw - 6, h / 2 - 6);
        x += bw;
      }
    }
    grana(g, w, h, 43, '#5c564c', 700, 0.14, 1.8);
    grana(g, w, h, 44, '#cfc9bc', 400, 0.12, 1.6);
    cornice(g, w, h, 12, 'rgba(70,64,54,0.75)', 5, 8);
    // Testo inciso: luce sotto, ombra sopra.
    const p = fontCheEntra(g, nome, w - 200, 112, SERIF);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(232,226,212,0.85)'; g.fillText(nome, w / 2, h / 2 + 3);
    g.fillStyle = '#4a443a'; g.fillText(nome, w / 2, h / 2);
    void p;
  },

  ottone(g, w, h, nome) {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#c9a55c'); grad.addColorStop(0.45, '#b28c46');
    grad.addColorStop(0.72, '#d3b06a'); grad.addColorStop(1, '#a37f3e');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    const r = rng(53); // spazzolatura orizzontale
    for (let i = 0; i < 130; i++) {
      g.strokeStyle = `rgba(${r() > 0.5 ? '255,240,200' : '110,84,40'},${0.05 + r() * 0.1})`;
      g.lineWidth = 1.4;
      const y = r() * h;
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (r() - 0.5) * 8); g.stroke();
    }
    cornice(g, w, h, 20, 'rgba(84,62,28,0.85)', 3.5, 14);
    vite(g, 46, h / 2, 12, '#8a6c34', '#4c3a18'); vite(g, w - 46, h / 2, 12, '#8a6c34', '#4c3a18');
    const p = fontCheEntra(g, nome, w - 230, 110, SERIF);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,244,205,0.75)'; g.fillText(nome, w / 2, h / 2 + 2.5);
    g.fillStyle = '#4f3c1a'; g.fillText(nome, w / 2, h / 2);
    void p;
  },

  lavagna(g, w, h, nome) {
    g.fillStyle = '#39413e'; g.fillRect(0, 0, w, h);
    grana(g, w, h, 61, '#d8ddd4', 500, 0.05, 3);
    // Cornice di legno chiaro
    g.strokeStyle = '#a97e52'; g.lineWidth = 22; g.strokeRect(11, 11, w - 22, h - 22);
    g.strokeStyle = 'rgba(70,48,26,0.6)'; g.lineWidth = 3; g.strokeRect(24, 24, w - 48, h - 48);
    g.save();
    g.shadowColor = 'rgba(240,244,238,0.55)'; g.shadowBlur = 5;
    testoCentrato(g, nome, w / 2, h / 2 - 16, w - 210, 108, '"Segoe Print", "Comic Sans MS", cursive', '#f2f4ee', 'bold');
    g.restore();
    // Svolazzo di gesso
    g.strokeStyle = 'rgba(242,244,238,0.85)'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath();
    const x0 = w * 0.3, x1 = w * 0.7;
    g.moveTo(x0, h - 58);
    g.bezierCurveTo(w * 0.42, h - 76, w * 0.58, h - 40, x1, h - 58);
    g.stroke();
    cerchio(g, x1 + 26, h - 58, 4); g.fillStyle = 'rgba(242,244,238,0.85)'; g.fill();
  },

  ceramica(g, w, h, nome) {
    g.fillStyle = '#eef0ea'; g.fillRect(0, 0, w, h);
    const lato = 128; // piastrelle
    for (let x = 0; x < w; x += lato) for (let y = 0; y < h; y += lato) {
      g.fillStyle = (x / lato + y / lato) % 2 ? '#e9ede6' : '#f2f3ee';
      g.fillRect(x, y, lato, lato);
    }
    g.strokeStyle = 'rgba(120,130,125,0.45)'; g.lineWidth = 3;
    for (let x = 0; x <= w; x += lato) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += lato) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    cornice(g, w, h, 18, '#46648c', 6, 16);
    // Fiorellini agli angoli
    for (const [cx, cy] of [[64, 64], [w - 64, 64], [64, h - 64], [w - 64, h - 64]]) {
      g.fillStyle = '#5d7fa8';
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        cerchio(g, cx + Math.cos(a) * 17, cy + Math.sin(a) * 17, 12); g.fill();
      }
      cerchio(g, cx, cy, 9); g.fillStyle = '#d9b45c'; g.fill();
    }
    testoCentrato(g, nome, w / 2, h / 2, w - 280, 106, SERIF, '#38557c');
  },

  'vetro smerigliato'(g, w, h, nome) {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#cfded6'); grad.addColorStop(0.5, '#b9cdc2'); grad.addColorStop(1, '#c9d8cf');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    grana(g, w, h, 71, '#ffffff', 900, 0.1, 1.6);
    // Strisce di luce
    g.save(); g.globalAlpha = 0.28; g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(w * 0.12, h); g.lineTo(w * 0.34, 0); g.lineTo(w * 0.46, 0); g.lineTo(w * 0.24, h);
    g.closePath(); g.fill();
    g.globalAlpha = 0.16;
    g.beginPath();
    g.moveTo(w * 0.55, h); g.lineTo(w * 0.72, 0); g.lineTo(w * 0.79, 0); g.lineTo(w * 0.62, h);
    g.closePath(); g.fill();
    g.restore();
    cornice(g, w, h, 16, 'rgba(70,96,88,0.8)', 4, 18);
    cornice(g, w, h, 30, 'rgba(255,255,255,0.65)', 2, 14);
    testoCentrato(g, nome, w / 2, h / 2, w - 210, 108, SANS, '#33504a', 'bold');
  },

  'carta vintage'(g, w, h, nome) {
    g.fillStyle = '#ecdcba'; g.fillRect(0, 0, w, h);
    grana(g, w, h, 83, '#b89a68', 650, 0.1, 2);
    const grad = g.createRadialGradient(w / 2, h / 2, h * 0.4, w / 2, h / 2, w * 0.58);
    grad.addColorStop(0, 'rgba(120,88,44,0)'); grad.addColorStop(1, 'rgba(120,88,44,0.28)');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    cornice(g, w, h, 22, '#8a5a3c', 4, 6);
    cornice(g, w, h, 36, 'rgba(138,90,60,0.65)', 2, 4);
    // Rombo ornamentale sopra e sotto
    for (const cy of [52, h - 52]) {
      g.strokeStyle = '#8a5a3c'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(w / 2 - 130, cy); g.lineTo(w / 2 - 26, cy);
      g.moveTo(w / 2 + 26, cy); g.lineTo(w / 2 + 130, cy); g.stroke();
      g.save(); g.translate(w / 2, cy); g.rotate(Math.PI / 4);
      g.fillStyle = '#a85a41'; g.fillRect(-9, -9, 18, 18); g.restore();
    }
    testoCentrato(g, nome.toUpperCase(), w / 2, h / 2, w - 220, 100, SERIF, '#6e4230');
  },

  'rame ossidato'(g, w, h, nome) {
    g.fillStyle = '#5f8a7d'; g.fillRect(0, 0, w, h);
    const r = rng(97); // patina a macchie
    for (let i = 0; i < 90; i++) {
      g.globalAlpha = 0.08 + r() * 0.2;
      g.fillStyle = ['#7fae9c', '#4a7264', '#8a6a4a', '#a8c4b2'][i % 4];
      g.beginPath();
      g.ellipse(r() * w, r() * h, 24 + r() * 90, 12 + r() * 40, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    cornice(g, w, h, 18, 'rgba(38,62,54,0.85)', 5, 16);
    for (let x = 70; x < w; x += 128) { // rivetti
      vite(g, x, 44, 8, '#3d5c50', '#22382f');
      vite(g, x, h - 44, 8, '#3d5c50', '#22382f');
    }
    g.save();
    g.shadowColor = 'rgba(24,44,38,0.7)'; g.shadowOffsetY = 4; g.shadowBlur = 2;
    testoCentrato(g, nome, w / 2, h / 2, w - 210, 110, SERIF, '#f0e9d2');
    g.restore();
  },

  marmo(g, w, h, nome) {
    g.fillStyle = '#eceae4'; g.fillRect(0, 0, w, h);
    const r = rng(103); // venature
    for (let i = 0; i < 16; i++) {
      g.strokeStyle = `rgba(120,124,130,${0.14 + r() * 0.3})`;
      g.lineWidth = 1 + r() * 2.6;
      let x = r() * w, y = -10;
      g.beginPath(); g.moveTo(x, y);
      while (y < h + 10) { x += (r() - 0.42) * 90; y += 34 + r() * 40; g.lineTo(x, y); }
      g.stroke();
    }
    grana(g, w, h, 107, '#b9bcc0', 350, 0.08, 1.6);
    cornice(g, w, h, 18, 'rgba(150,124,74,0.9)', 3, 10);
    testoCentrato(g, nome.toUpperCase(), w / 2, h / 2 - 8, w - 220, 96, SERIF, '#3c3f45', 'bold');
    g.strokeStyle = '#b08d4f'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(w / 2 - 90, h - 56); g.lineTo(w / 2 + 90, h - 56); g.stroke();
  },
};

function disegnaInsegna(g, w, h, dati = {}) {
  const nome = String(dati.nome ?? 'Negozio');
  let stile = dati.stile ?? 'legno';
  if (typeof stile === 'number') stile = STILI_INSEGNA[((stile % 12) + 12) % 12];
  (STILI[stile] || STILI.legno)(g, w, h, nome);
}

// ------------------------------------------------------------- cartelli
function freccia(g, cx, cy, verso, colore, scala = 1) {
  const d = verso === 'sinistra' ? -1 : 1;
  g.save();
  g.translate(cx, cy); g.scale(d * scala, scala);
  g.fillStyle = colore;
  g.beginPath();
  g.moveTo(-52, -17); g.lineTo(16, -17); g.lineTo(16, -42); g.lineTo(64, 0);
  g.lineTo(16, 42); g.lineTo(16, 17); g.lineTo(-52, 17);
  g.closePath(); g.fill();
  g.restore();
}

function disegnaCartello(g, w, h, dati = {}) {
  const tipo = dati.tipo ?? 'blu';
  const citta = String(dati.citta ?? 'Santoria');
  const km = dati.km === undefined || dati.km === null || dati.km === '' ? null : String(dati.km);

  if (tipo === 'inizio') {
    g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, w, h);
    rr(g, 14, 14, w - 28, h - 28, 26);
    g.strokeStyle = '#33475c'; g.lineWidth = 9; g.stroke();
    // Sagoma del paese in basso
    g.fillStyle = '#33475c';
    const base = h - 44;
    const case_ = [[70, 64, 92], [176, 92, 74], [262, 58, 110], [386, 84, 80], [478, 120, 64],
      [552, 70, 96], [660, 96, 72], [744, 60, 104], [858, 86, 76]];
    for (const [x, alt, larg] of case_) {
      g.fillRect(x, base - alt, larg, alt);
      g.beginPath();
      g.moveTo(x - 8, base - alt); g.lineTo(x + larg / 2, base - alt - 34); g.lineTo(x + larg + 8, base - alt);
      g.closePath(); g.fill();
    }
    g.fillRect(40, base, w - 80, 7);
    testoCentrato(g, citta, w / 2, 96, w - 170, 104, SANS, '#26374a');
    return;
  }

  const fondi = { blu: '#3d6390', verde: '#3e7257', marrone: '#7a5638' };
  g.fillStyle = fondi[tipo] || fondi.blu; g.fillRect(0, 0, w, h);
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(255,255,255,0.14)'); grad.addColorStop(0.5, 'rgba(255,255,255,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.14)');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  rr(g, 16, 16, w - 32, h - 32, 34);
  g.strokeStyle = '#f6f3ea'; g.lineWidth = 9; g.stroke();

  const haFreccia = dati.freccia === 'destra' || dati.freccia === 'sinistra';
  const spazioKm = km ? 252 : 0;
  const spazioFreccia = haFreccia ? 170 : 0;
  const xTesto = 70 + (dati.freccia === 'sinistra' ? spazioFreccia : 0);
  const largTesto = w - 170 - spazioKm - spazioFreccia;
  const p = fontCheEntra(g, citta, largTesto, 118, SANS);
  g.fillStyle = '#fbf9f2'; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText(citta, xTesto, h / 2 + 4);
  void p;
  if (km) {
    const testoKm = /km$/i.test(km) ? km : `${km} km`;
    testoCentrato(g, testoKm, w - 70 - spazioKm / 2 + (haFreccia && dati.freccia === 'destra' ? -spazioFreccia : 0),
      h / 2 + 4, spazioKm - 16, 84, SANS, '#fbf9f2');
  }
  if (haFreccia) {
    freccia(g, dati.freccia === 'sinistra' ? 118 : w - 118, h / 2, dati.freccia, '#fbf9f2', 1.05);
  }
}

// ------------------------------------------------------------ tabellone
function coloreStato(stato) {
  const s = String(stato || '').toLowerCase();
  if (s.includes('ritard')) return '#d9a44a';
  if (s.includes('cancell') || s.includes('soppress')) return '#c96a5e';
  if (s.includes('imbarc') || s.includes('partito') || s.includes('partenza')) return '#7fb6c9';
  return '#8fbf8a'; // in orario e simili
}

function disegnaTabellone(g, w, h, dati = {}) {
  const righe = Array.isArray(dati.righe) && dati.righe.length ? dati.righe.slice(0, 12) : [
    { ora: '09:15', destinazione: 'Santoria', binario: '3', stato: 'In orario' },
  ];
  const titolo = String(dati.titolo ?? 'Partenze');

  g.fillStyle = '#22282e'; g.fillRect(0, 0, w, h);
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(255,255,255,0.07)'); grad.addColorStop(0.4, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  rr(g, 12, 12, w - 24, h - 24, 22);
  g.strokeStyle = 'rgba(214,220,226,0.35)'; g.lineWidth = 3; g.stroke();

  // Titolo e orologio
  const pTitolo = fontCheEntra(g, titolo.toUpperCase(), w - 320, 62, SANS);
  g.fillStyle = '#f0ead8'; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText(titolo.toUpperCase(), 52, 64);
  void pTitolo;
  const cxO = w - 92, cyO = 64;
  cerchio(g, cxO, cyO, 40); g.fillStyle = '#eef0ea'; g.fill();
  g.strokeStyle = '#59636c'; g.lineWidth = 5; g.stroke();
  g.strokeStyle = '#2c333a'; g.lineCap = 'round';
  g.lineWidth = 6; g.beginPath(); g.moveTo(cxO, cyO); g.lineTo(cxO, cyO - 24); g.stroke();
  g.lineWidth = 5; g.beginPath(); g.moveTo(cxO, cyO); g.lineTo(cxO + 17, cyO + 9); g.stroke();
  cerchio(g, cxO, cyO, 5); g.fillStyle = '#a85a41'; g.fill();

  const colOra = 52, colDest = 232, colBin = 676, colStato = 834;
  const yTesta = 132;
  g.fillStyle = '#9fb0bc'; g.font = `bold 30px ${SANS}`; g.textAlign = 'left';
  g.fillText('ORA', colOra, yTesta);
  g.fillText('DESTINAZIONE', colDest, yTesta);
  g.font = `bold 27px ${SANS}`; g.textAlign = 'center'; g.fillText('BIN./GATE', colBin + 34, yTesta); g.font = `bold 30px ${SANS}`;
  g.textAlign = 'left'; g.fillText('STATO', colStato, yTesta);
  g.strokeStyle = 'rgba(214,220,226,0.4)'; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(44, yTesta + 30); g.lineTo(w - 44, yTesta + 30); g.stroke();

  const y0 = yTesta + 44, y1 = h - 34;
  const altRiga = Math.min(64, (y1 - y0) / righe.length);
  const px = Math.max(26, Math.min(44, altRiga * 0.68));

  righe.forEach((riga, i) => {
    const y = y0 + altRiga * i, cy = y + altRiga / 2;
    if (i % 2 === 0) {
      g.fillStyle = 'rgba(255,255,255,0.055)';
      rr(g, 36, y + 3, w - 72, altRiga - 6, 12); g.fill();
    }
    g.textBaseline = 'middle'; g.textAlign = 'left';
    g.font = `bold ${px}px ${MONO}`; g.fillStyle = '#f2d492';
    g.fillText(String(riga.ora ?? '--:--'), colOra, cy);
    const dest = String(riga.destinazione ?? '');
    fontCheEntra(g, dest, colBin - colDest - 26, px, SANS, 'bold');
    g.fillStyle = '#f4f1e8'; g.fillText(dest, colDest, cy);
    const bin = String(riga.binario ?? riga.gate ?? '—');
    g.font = `bold ${px}px ${MONO}`; g.fillStyle = '#cfe0ea'; g.textAlign = 'center';
    g.fillText(bin, colBin + 34, cy);
    const stato = String(riga.stato ?? 'In orario');
    const colore = coloreStato(stato);
    cerchio(g, colStato + 11, cy, Math.min(11, px * 0.3)); g.fillStyle = colore; g.fill();
    fontCheEntra(g, stato, w - colStato - 66, px * 0.92, SANS, 'bold');
    g.fillStyle = colore; g.textAlign = 'left';
    g.fillText(stato, colStato + 34, cy);
  });
}

// ------------------------------------------------------------- manifesti
const MANIFESTI = [
  { citta: 'Santoria', slogan: 'Il mare, il porto e porzioni generose', cielo: '#b9d2d8', sole: '#e4b95e', terra: '#7d9271' },
  { citta: 'Boniland', slogan: 'La città che pensa, il tram che canta', cielo: '#c3cfdd', sole: '#e8c987', terra: '#6d8296' },
  { citta: 'Oliland', slogan: 'Terrazze al sole sotto il castello', cielo: '#d8d9bd', sole: '#e0aa52', terra: '#7d9271' },
  { citta: 'Gugghiland', slogan: 'Tutto rosa, tutto cuore', cielo: '#ecd3d5', sole: '#e8b4a0', terra: '#c98a94' },
  { citta: 'Leolandia', slogan: 'Neve soffice e cioccolata calda', cielo: '#c9d6e2', sole: '#ecd9a8', terra: '#eef0ea' },
  { citta: 'La Rossa dei Borghi', slogan: 'Tre borghi, un treno, mille strade', cielo: '#d9cdb4', sole: '#d98e4a', terra: '#8a9a6b' },
];

function soleGeometrico(g, cx, cy, r, colore) {
  g.save();
  g.fillStyle = colore; g.globalAlpha = 0.32;
  cerchio(g, cx, cy, r * 1.55); g.fill();
  g.globalAlpha = 1;
  cerchio(g, cx, cy, r); g.fill();
  g.restore();
}

function onda(g, y, w, colore, amp = 26, lung = 170) {
  g.fillStyle = colore;
  g.beginPath(); g.moveTo(0, y);
  for (let x = 0; x < w; x += lung) {
    g.quadraticCurveTo(x + lung / 4, y - amp, x + lung / 2, y);
    g.quadraticCurveTo(x + lung * 0.75, y + amp, x + lung, y);
  }
  g.lineTo(w, y + 400); g.lineTo(0, y + 400); g.closePath(); g.fill();
}

function abete(g, x, base, alt, colore, neve = false) {
  g.fillStyle = '#6e5138'; g.fillRect(x - 9, base - alt * 0.14, 18, alt * 0.14);
  g.fillStyle = colore;
  for (let i = 0; i < 3; i++) {
    const larg = alt * (0.52 - i * 0.12), yB = base - alt * (0.1 + i * 0.27);
    g.beginPath();
    g.moveTo(x - larg / 2, yB); g.lineTo(x, yB - alt * 0.42); g.lineTo(x + larg / 2, yB);
    g.closePath(); g.fill();
    if (neve) {
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.beginPath();
      g.moveTo(x - larg * 0.2, yB - alt * 0.27); g.lineTo(x, yB - alt * 0.42); g.lineTo(x + larg * 0.2, yB - alt * 0.27);
      g.closePath(); g.fill();
      g.fillStyle = colore;
    }
  }
}

function cuore(g, cx, cy, s, colore) {
  g.save(); g.translate(cx, cy); g.scale(s / 100, s / 100);
  g.fillStyle = colore;
  g.beginPath();
  g.moveTo(0, 38);
  g.bezierCurveTo(-58, -2, -44, -52, -16, -52);
  g.bezierCurveTo(-4, -52, 0, -42, 0, -34);
  g.bezierCurveTo(0, -42, 4, -52, 16, -52);
  g.bezierCurveTo(44, -52, 58, -2, 0, 38);
  g.fill();
  g.restore();
}

function castello(g, cx, base, scala, muro, tetto) {
  g.save(); g.translate(cx, base); g.scale(scala, scala);
  g.fillStyle = muro;
  g.fillRect(-190, -230, 380, 230);                 // corpo
  g.fillRect(-280, -330, 110, 330);                 // torre sinistra
  g.fillRect(170, -330, 110, 330);                  // torre destra
  g.fillRect(-62, -400, 124, 400);                  // mastio
  for (let x = -190; x < 190; x += 48) g.fillRect(x, -262, 28, 34); // merli
  g.fillStyle = tetto;
  for (const [x, y, larg, alt] of [[-225, -330, 150, 120], [225, -330, 150, 120], [0, -400, 170, 140]]) {
    g.beginPath(); g.moveTo(x - larg / 2, y); g.lineTo(x, y - alt); g.lineTo(x + larg / 2, y);
    g.closePath(); g.fill();
  }
  g.fillStyle = '#3a332a';                          // porta ad arco
  g.beginPath(); g.moveTo(-44, 0); g.lineTo(-44, -96);
  g.arc(0, -96, 44, Math.PI, 0); g.lineTo(44, 0); g.closePath(); g.fill();
  g.fillStyle = '#f2d492';                          // finestre accese
  for (const [x, y] of [[-225, -240], [225, -240], [0, -300], [-120, -150], [120, -150], [0, -190]]) {
    g.fillRect(x - 13, y - 22, 26, 44);
  }
  g.strokeStyle = '#3a332a'; g.lineWidth = 6;       // bandiera
  g.beginPath(); g.moveTo(0, -540); g.lineTo(0, -610); g.stroke();
  g.fillStyle = tetto;
  g.beginPath(); g.moveTo(0, -610); g.lineTo(74, -592); g.lineTo(0, -574); g.closePath(); g.fill();
  g.restore();
}

const SCENE = [
  function santoria(g, w, h, m) {
    soleGeometrico(g, w * 0.76, 250, 105, m.sole);
    g.fillStyle = '#e8dcc0'; g.fillRect(0, 820, w, 190);            // spiaggia
    onda(g, 930, w, '#6d9db0', 30, 190);
    onda(g, 1030, w, '#57879c', 34, 220);
    onda(g, 1130, w, '#46758c', 30, 200);
    // Faro
    const fx = 250;
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 ? '#f2ead8' : '#b85c4c';
      const largB = 150 - i * 13, largT = 150 - (i + 1) * 13, yB = 880 - i * 108;
      g.beginPath();
      g.moveTo(fx - largB / 2, yB); g.lineTo(fx - largT / 2, yB - 108);
      g.lineTo(fx + largT / 2, yB - 108); g.lineTo(fx + largB / 2, yB);
      g.closePath(); g.fill();
    }
    g.fillStyle = '#33475c'; g.fillRect(fx - 52, 300, 104, 52);
    g.fillStyle = '#f2d492'; g.fillRect(fx - 34, 308, 68, 36);
    g.beginPath(); g.moveTo(fx - 66, 300); g.lineTo(fx, 226); g.lineTo(fx + 66, 300);
    g.closePath(); g.fillStyle = '#33475c'; g.fill();
    g.save(); g.globalAlpha = 0.3; g.fillStyle = '#f6e3a8';          // fascio di luce
    g.beginPath(); g.moveTo(fx + 40, 320); g.lineTo(w - 40, 210); g.lineTo(w - 40, 430);
    g.closePath(); g.fill(); g.restore();
    // Palazzi colorati
    const colori = ['#d9a05b', '#c97e63', '#7fa8a0', '#d9b8a3', '#8ba7c4'];
    colori.forEach((col, i) => {
      const x = 470 + i * 104, alt = 240 + (i % 3) * 70;
      g.fillStyle = col; g.fillRect(x, 880 - alt, 92, alt);
      g.fillStyle = '#8a5a44';
      g.beginPath(); g.moveTo(x - 8, 880 - alt); g.lineTo(x + 46, 880 - alt - 44); g.lineTo(x + 100, 880 - alt);
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(52,60,66,0.85)';
      for (let f = 0; f < 4; f++) for (let c = 0; c < 2; c++) g.fillRect(x + 16 + c * 40, 880 - alt + 34 + f * 58, 22, 32);
    });
    // Barca a vela
    g.fillStyle = '#f6f1e2';
    g.beginPath(); g.moveTo(720, 1010); g.lineTo(720, 850); g.lineTo(830, 1010); g.closePath(); g.fill();
    g.fillStyle = '#e3d3ae';
    g.beginPath(); g.moveTo(700, 1010); g.lineTo(700, 890); g.lineTo(620, 1010); g.closePath(); g.fill();
    g.fillStyle = '#8a5a44';
    g.beginPath(); g.moveTo(600, 1024); g.lineTo(860, 1024); g.lineTo(812, 1074); g.lineTo(648, 1074);
    g.closePath(); g.fill();
    // Gabbiani
    g.strokeStyle = '#4a5a66'; g.lineWidth = 6; g.lineCap = 'round';
    for (const [x, y, s] of [[180, 190, 34], [300, 130, 26], [860, 470, 28]]) {
      g.beginPath();
      g.moveTo(x - s, y); g.quadraticCurveTo(x - s / 3, y - s * 0.55, x, y);
      g.quadraticCurveTo(x + s / 3, y - s * 0.55, x + s, y);
      g.stroke();
    }
  },

  function boniland(g, w, h, m) {
    soleGeometrico(g, w * 0.2, 230, 92, m.sole);
    // Torri di vetro
    const torri = [
      [120, 980, 150, 640, '#7d9db8'], [300, 980, 180, 800, '#6d8fb0'],
      [520, 980, 150, 560, '#93aec4'], [700, 980, 190, 860, '#5f81a3'],
      [910, 980, 120, 500, '#86a5bd'],
    ];
    for (const [x, base, larg, alt, col] of torri) {
      g.fillStyle = col; g.fillRect(x - larg / 2, base - alt, larg, alt);
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.beginPath();
      g.moveTo(x - larg / 2, base); g.lineTo(x + larg * 0.1, base - alt);
      g.lineTo(x + larg / 2, base - alt); g.lineTo(x + larg * 0.12, base);
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(240,246,250,0.75)';
      for (let y = base - alt + 36; y < base - 30; y += 52)
        for (let cx = x - larg / 2 + 20; cx < x + larg / 2 - 18; cx += 38)
          if ((cx + y) % 3) g.fillRect(cx, y, 20, 28);
    }
    // Ponte vetrato e robot
    g.fillStyle = 'rgba(200,220,232,0.85)'; g.fillRect(380, 470, 240, 44);
    g.fillStyle = '#e8e4da';
    rr(g, 452, 700, 120, 130, 34); g.fill();                       // corpo robot
    rr(g, 466, 596, 92, 92, 30); g.fill();                         // testa
    cerchio(g, 492, 638, 11); g.fillStyle = '#33475c'; g.fill();
    cerchio(g, 532, 638, 11); g.fill();
    g.strokeStyle = '#33475c'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.arc(512, 652, 22, 0.25, Math.PI - 0.25); g.stroke();
    cuore(g, 512, 762, 62, '#c97e8a');
    g.strokeStyle = '#e8e4da'; g.lineWidth = 26;
    g.beginPath(); g.moveTo(456, 740); g.lineTo(392, 668); g.stroke();   // braccio alzato
    g.beginPath(); g.moveTo(568, 740); g.lineTo(624, 800); g.stroke();
    cerchio(g, 388, 662, 20); g.fillStyle = '#e8e4da'; g.fill();
    // Tram in basso
    g.fillStyle = '#54626e'; g.fillRect(0, 980, w, 250);
    g.fillStyle = '#c97e63'; rr(g, 150, 1020, 724, 130, 40); g.fill();
    g.fillStyle = '#e9eef0';
    for (let i = 0; i < 6; i++) rr(g, 196 + i * 112, 1046, 84, 58, 12), g.fill();
    g.fillStyle = '#33475c';
    cerchio(g, 270, 1166, 34); g.fill(); cerchio(g, 754, 1166, 34); g.fill();
    g.strokeStyle = '#33475c'; g.lineWidth = 8;
    g.beginPath(); g.moveTo(512, 1020); g.lineTo(430, 950); g.lineTo(600, 950); g.lineTo(540, 1020); g.stroke();
    g.strokeStyle = 'rgba(240,244,246,0.8)'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(0, 946); g.lineTo(w, 946); g.stroke();
  },

  function oliland(g, w, h, m) {
    soleGeometrico(g, w * 0.82, 220, 96, m.sole);
    // Collina e castello
    g.fillStyle = '#8a9a72';
    g.beginPath(); g.moveTo(0, 980);
    g.quadraticCurveTo(w * 0.5, 560, w, 980); g.lineTo(w, 1230); g.lineTo(0, 1230);
    g.closePath(); g.fill();
    castello(g, w / 2, 760, 0.92, '#b8ab92', '#8a5a44');
    // Palazzine a terrazze ai piedi
    const colori = ['#d9b98a', '#c99a7a', '#a8b39a', '#d9c4a3'];
    colori.forEach((col, i) => {
      const x = 60 + i * 238, base = 1180;
      for (let piano = 0; piano < 3; piano++) {
        const larg = 210 - piano * 34, y = base - (piano + 1) * 108;
        g.fillStyle = col; g.fillRect(x + piano * 17, y, larg, 108);
        g.fillStyle = '#6d8261'; g.fillRect(x + piano * 17 - 6, y - 12, larg + 12, 16); // terrazza verde
        g.fillStyle = 'rgba(52,60,66,0.85)';
        for (let c = 0; c < 3; c++) g.fillRect(x + piano * 17 + 26 + c * 58, y + 30, 30, 46);
      }
    });
    abete(g, 120, 1010, 230, '#5d7a56');
    abete(g, 916, 1030, 270, '#52704e');
    abete(g, 850, 960, 180, '#67855e');
  },

  function gugghiland(g, w, h, m) {
    soleGeometrico(g, w * 0.18, 220, 92, m.sole);
    cuore(g, 850, 240, 120, 'rgba(201,122,138,0.55)');
    cuore(g, 720, 390, 74, 'rgba(201,122,138,0.45)');
    cuore(g, 150, 470, 66, 'rgba(201,122,138,0.45)');
    // Collina rosa e castello
    g.fillStyle = '#dfaeb4';
    g.beginPath(); g.moveTo(0, 1010);
    g.quadraticCurveTo(w * 0.5, 700, w, 1010); g.lineTo(w, 1230); g.lineTo(0, 1230);
    g.closePath(); g.fill();
    castello(g, w / 2, 880, 0.95, '#e3b7bd', '#c96a7e');
    cuore(g, w / 2, 700, 130, '#c96a7e');
    // Case rosa
    for (const [x, col] of [[70, '#e8c4c9'], [770, '#e0aeb6']]) {
      g.fillStyle = col; g.fillRect(x, 950, 190, 220);
      g.fillStyle = '#c96a7e';
      g.beginPath(); g.moveTo(x - 18, 950); g.lineTo(x + 95, 848); g.lineTo(x + 208, 950);
      g.closePath(); g.fill();
      g.fillStyle = '#7a4a52'; g.fillRect(x + 72, 1050, 48, 120);
      g.fillStyle = '#fdf3f0';
      g.fillRect(x + 24, 990, 40, 52); g.fillRect(x + 128, 990, 40, 52);
      cuore(g, x + 95, 922, 52, '#fdf3f0');
    }
    // Orsetto con fiocco
    const ox = 512, oy = 1090;
    g.fillStyle = '#a97c5a';
    cerchio(g, ox - 52, oy - 128, 34); g.fill(); cerchio(g, ox + 52, oy - 128, 34); g.fill();
    cerchio(g, ox - 52, oy - 128, 17); g.fillStyle = '#e3b7bd'; g.fill();
    cerchio(g, ox + 52, oy - 128, 17); g.fill();
    g.fillStyle = '#b98a66';
    cerchio(g, ox, oy - 82, 66); g.fill();                          // testa
    g.beginPath(); g.ellipse(ox, oy + 44, 74, 84, 0, 0, Math.PI * 2); g.fill(); // corpo
    g.fillStyle = '#ecd9bd';
    g.beginPath(); g.ellipse(ox, oy + 58, 42, 54, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(ox, oy - 58, 30, 22, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3a2e26';
    cerchio(g, ox - 26, oy - 96, 8); g.fill(); cerchio(g, ox + 26, oy - 96, 8); g.fill();
    g.beginPath(); g.ellipse(ox, oy - 66, 12, 9, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#c95f78';                                        // fiocco
    g.beginPath(); g.moveTo(ox, oy - 16); g.lineTo(ox - 62, oy - 44); g.lineTo(ox - 62, oy + 12);
    g.closePath(); g.fill();
    g.beginPath(); g.moveTo(ox, oy - 16); g.lineTo(ox + 62, oy - 44); g.lineTo(ox + 62, oy + 12);
    g.closePath(); g.fill();
    cerchio(g, ox, oy - 16, 15); g.fillStyle = '#b04a63'; g.fill();
  },

  function leolandia(g, w, h, m) {
    soleGeometrico(g, w * 0.8, 210, 88, m.sole);
    // Montagne innevate
    const monti = [[-60, 980, 560, 560, '#7d94a8'], [330, 980, 640, 700, '#6d879e'], [700, 980, 560, 520, '#87a0b2']];
    for (const [x, base, larg, alt, col] of monti) {
      g.fillStyle = col;
      g.beginPath(); g.moveTo(x, base); g.lineTo(x + larg / 2, base - alt); g.lineTo(x + larg, base);
      g.closePath(); g.fill();
      g.fillStyle = '#f4f6f4';                                     // cima di neve
      const cx = x + larg / 2, cy = base - alt;
      g.beginPath();
      g.moveTo(cx - larg * 0.17, cy + alt * 0.34);
      g.lineTo(cx - larg * 0.06, cy + alt * 0.24); g.lineTo(cx, cy + alt * 0.33);
      g.lineTo(cx + larg * 0.07, cy + alt * 0.23); g.lineTo(cx + larg * 0.17, cy + alt * 0.34);
      g.lineTo(cx, cy); g.closePath(); g.fill();
    }
    g.fillStyle = '#eef0ea'; g.fillRect(0, 980, w, 250);            // neve a terra
    // Funivia
    g.strokeStyle = '#54626e'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(60, 1010); g.lineTo(880, 420); g.stroke();
    g.beginPath(); g.moveTo(60, 1050); g.lineTo(880, 460); g.stroke();
    for (const [x, y] of [[330, 812], [620, 604]]) {
      g.strokeStyle = '#54626e'; g.lineWidth = 8;
      g.beginPath(); g.moveTo(x, y - 66); g.lineTo(x, y); g.stroke();
      g.fillStyle = '#b85c4c'; rr(g, x - 62, y, 124, 104, 20); g.fill();
      g.fillStyle = '#e9eef0'; rr(g, x - 46, y + 18, 92, 44, 10); g.fill();
    }
    // Chalet
    for (const [x, s] of [[130, 1], [620, 1.18]]) {
      const base = 1190;
      g.fillStyle = '#8a6544'; g.fillRect(x, base - 170 * s, 300 * s, 170 * s);
      g.fillStyle = 'rgba(52,36,22,0.5)';
      for (let i = 1; i < 4; i++) g.fillRect(x, base - i * 42 * s, 300 * s, 5);
      g.fillStyle = '#6e5138';
      g.beginPath(); g.moveTo(x - 36 * s, base - 170 * s); g.lineTo(x + 150 * s, base - 300 * s);
      g.lineTo(x + 336 * s, base - 170 * s); g.closePath(); g.fill();
      g.fillStyle = '#f7f8f6';                                     // neve sul tetto
      g.beginPath(); g.moveTo(x - 36 * s, base - 170 * s); g.lineTo(x + 150 * s, base - 300 * s);
      g.lineTo(x + 336 * s, base - 170 * s); g.lineTo(x + 300 * s, base - 170 * s);
      g.lineTo(x + 150 * s, base - 268 * s); g.lineTo(x, base - 170 * s);
      g.closePath(); g.fill();
      g.fillStyle = '#f2c879';
      for (let i = 0; i < 3; i++) g.fillRect(x + (34 + i * 92) * s, base - 128 * s, 46 * s, 58 * s);
      g.fillStyle = '#5d4430'; g.fillRect(x + 128 * s, base - 96 * s, 46 * s, 96 * s);
    }
    abete(g, 90, 1120, 300, '#4f7057', true);
    abete(g, 520, 1160, 250, '#587a60', true);
    abete(g, 950, 1130, 320, '#4f7057', true);
    // Fiocchi
    const r = rng(131); g.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 90; i++) { cerchio(g, r() * w, r() * 900, 3 + r() * 5); g.fill(); }
  },

  function rossa(g, w, h, m) {
    soleGeometrico(g, w * 0.5, 300, 150, m.sole);
    // Colline a strati
    const strati = [['#a8b184', 640], ['#8a9a6b', 800], ['#71835a', 980]];
    strati.forEach(([col, y], i) => {
      g.fillStyle = col;
      g.beginPath(); g.moveTo(0, y + 160);
      g.quadraticCurveTo(w * (0.3 + i * 0.14), y - 130, w * 0.62, y + 40);
      g.quadraticCurveTo(w * 0.85, y + 150, w, y + 60);
      g.lineTo(w, 1230); g.lineTo(0, 1230); g.closePath(); g.fill();
    });
    // Borghi sulle colline
    const disegnaBorgo = (cx, base, s, tetto) => {
      const case_ = [[-130, 92, 78], [-44, 134, 86], [50, 106, 80], [134, 78, 68]];
      for (const [dx, alt, larg] of case_) {
        g.fillStyle = '#e6d6b2';
        g.fillRect(cx + dx * s, base - alt * s, larg * s, alt * s);
        g.fillStyle = tetto;
        g.beginPath();
        g.moveTo(cx + (dx - 9) * s, base - alt * s);
        g.lineTo(cx + (dx + larg / 2) * s, base - (alt + 40) * s);
        g.lineTo(cx + (dx + larg + 9) * s, base - alt * s);
        g.closePath(); g.fill();
        g.fillStyle = 'rgba(58,50,40,0.9)';
        g.fillRect(cx + (dx + larg / 2 - 10) * s, base - (alt - 30) * s, 20 * s, 30 * s);
      }
      g.fillStyle = '#c9b184';                                      // torre campanaria
      g.fillRect(cx - 24 * s, base - 250 * s, 48 * s, 250 * s);
      g.fillStyle = tetto;
      g.beginPath();
      g.moveTo(cx - 36 * s, base - 250 * s); g.lineTo(cx, base - 322 * s); g.lineTo(cx + 36 * s, base - 250 * s);
      g.closePath(); g.fill();
      g.fillStyle = '#f6efdc'; cerchio(g, cx, base - 214 * s, 15 * s); g.fill();
    };
    disegnaBorgo(240, 800, 0.82, '#a85a41');
    disegnaBorgo(790, 880, 0.95, '#9c5138');
    disegnaBorgo(510, 1010, 1.12, '#b06a4e');
    // Treno rosso in basso
    g.fillStyle = '#4c4a44'; g.fillRect(0, 1168, w, 62);
    g.strokeStyle = '#d8d2c2'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(0, 1178); g.lineTo(w, 1178); g.stroke();
    g.fillStyle = '#b04a3e'; rr(g, 120, 1058, 660, 104, 30); g.fill();
    g.beginPath();                                                  // muso
    g.moveTo(780, 1058); g.quadraticCurveTo(920, 1078, 936, 1162); g.lineTo(780, 1162);
    g.closePath(); g.fill();
    g.fillStyle = '#f2ead8'; g.fillRect(120, 1122, 800, 18);
    g.fillStyle = '#e9eef0';
    for (let i = 0; i < 6; i++) rr(g, 162 + i * 104, 1080, 76, 40, 10), g.fill();
    rr(g, 812, 1080, 76, 40, 10); g.fill();
    g.fillStyle = '#33302b';
    cerchio(g, 220, 1174, 26); g.fill(); cerchio(g, 420, 1174, 26); g.fill();
    cerchio(g, 700, 1174, 26); g.fill(); cerchio(g, 860, 1174, 26); g.fill();
    // Vapore geometrico
    g.fillStyle = 'rgba(246,242,232,0.92)';
    cerchio(g, 300, 1006, 30); g.fill(); cerchio(g, 356, 968, 42); g.fill();
    cerchio(g, 430, 922, 54); g.fill();
  },
];

function disegnaManifesto(g, w, h, dati = {}) {
  let indice = dati.indice;
  if (indice === undefined && dati.citta) {
    indice = MANIFESTI.findIndex((m) => m.citta.toLowerCase() === String(dati.citta).toLowerCase());
  }
  if (indice === undefined || indice < 0) indice = 0;
  indice = ((indice % 6) + 6) % 6;
  const m = MANIFESTI[indice];

  g.fillStyle = m.cielo; g.fillRect(0, 0, w, h);
  // Bande di cielo anni '50
  g.fillStyle = 'rgba(255,255,255,0.16)';
  g.fillRect(0, 120, w, 54); g.fillRect(0, 226, w, 34);
  SCENE[indice](g, w, h, m);

  // Fascia titolo
  g.fillStyle = '#f3ead8'; g.fillRect(0, 1230, w, h - 1230);
  g.fillStyle = C.terracotta; g.fillRect(0, 1230, w, 12);
  testoCentrato(g, m.citta.toUpperCase(), w / 2, 1346, w - 130, 118, SERIF, '#3d3830');
  testoCentrato(g, dati.slogan ?? m.slogan, w / 2, 1452, w - 160, 46, SERIF, '#7a6a52', 'normal', 'italic');
  // Cornice e grana vintage
  cornice(g, w, h, 20, 'rgba(90,72,50,0.75)', 5, 8);
  cornice(g, w, h, 34, 'rgba(90,72,50,0.4)', 2, 6);
  grana(g, w, h, 139 + indice, '#8a7350', 900, 0.05, 1.8);
}

// ---------------------------------------------------------------- icone
export const NOMI_ICONE = [
  'auto', 'moto', 'treno', 'barca', 'aereo', 'elicottero', 'autobus', 'piedi',
  'missione', 'soldi', 'radio', 'mappa', 'benzina', 'stazione', 'porto',
  'aeroporto', 'castello', 'montagna', 'spiaggia', 'negozio', 'bar',
  'soccorso', 'trofeo', 'impostazioni',
];

function tratto(g) {
  g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff';
  g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
}
function linea(g, punti, chiudi = false) {
  g.beginPath();
  punti.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  if (chiudi) g.closePath();
  g.stroke();
}
function ruota(g, x, y, r = 11) {
  cerchio(g, x, y, r); g.stroke();
  cerchio(g, x, y, 3.5); g.fill();
}

const ICONE = {
  auto(g) {
    linea(g, [[16, 84], [22, 62], [38, 58], [50, 38], [82, 38], [96, 58], [110, 64], [112, 84]]);
    linea(g, [[14, 84], [114, 84]]);
    linea(g, [[64, 40], [64, 58]]); linea(g, [[38, 58], [96, 58]]);
    ruota(g, 38, 92); ruota(g, 92, 92);
  },
  moto(g) {
    ruota(g, 30, 92, 16); ruota(g, 100, 92, 16);
    linea(g, [[30, 92], [52, 64], [78, 64], [100, 92]]);
    linea(g, [[40, 52], [66, 52]]);            // sella
    linea(g, [[52, 64], [46, 52]]);
    linea(g, [[78, 64], [90, 40], [106, 36]]); // manubrio
    rr(g, 52, 72, 26, 16, 6); g.stroke();      // motore
  },
  treno(g) {
    rr(g, 32, 18, 64, 76, 16); g.stroke();
    linea(g, [[32, 58], [96, 58]]);
    cerchio(g, 48, 76, 6); g.fill(); cerchio(g, 80, 76, 6); g.fill();
    linea(g, [[44, 94], [28, 114]]); linea(g, [[84, 94], [100, 114]]);
    linea(g, [[40, 104], [88, 104]]);
    linea(g, [[64, 18], [64, 8]]); linea(g, [[48, 8], [80, 8]]);
  },
  barca(g) {
    linea(g, [[64, 14], [64, 78]]);
    linea(g, [[70, 22], [70, 72], [102, 72]], true);
    linea(g, [[58, 34], [58, 72], [30, 72]], true);
    linea(g, [[16, 86], [112, 86], [96, 108], [34, 108]], true);
  },
  aereo(g) {
    linea(g, [[14, 84], [52, 66], [52, 30], [64, 16], [76, 30], [76, 66], [114, 84], [114, 98], [76, 88], [76, 104], [88, 114], [88, 122], [64, 116], [40, 122], [40, 114], [52, 104], [52, 88], [14, 98]], true);
  },
  elicottero(g) {
    linea(g, [[12, 22], [116, 22]]);
    linea(g, [[64, 22], [64, 40]]);
    g.beginPath(); g.ellipse(56, 68, 38, 27, 0, 0, Math.PI * 2); g.stroke();
    linea(g, [[90, 62], [116, 50]]); linea(g, [[116, 36], [116, 64]]);
    linea(g, [[34, 104], [84, 104]]);
    linea(g, [[44, 92], [40, 104]]); linea(g, [[74, 92], [78, 104]]);
    cerchio(g, 44, 64, 6); g.fill();
  },
  autobus(g) {
    rr(g, 24, 16, 80, 84, 14); g.stroke();
    linea(g, [[24, 52], [104, 52]]);
    linea(g, [[64, 52], [64, 74]]);
    cerchio(g, 42, 84, 6); g.fill(); cerchio(g, 86, 84, 6); g.fill();
    ruota(g, 42, 106, 9); ruota(g, 86, 106, 9);
  },
  piedi(g) {
    for (const [cx, cy] of [[42, 58], [88, 84]]) {
      g.beginPath(); g.ellipse(cx, cy, 15, 27, 0.16, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(cx + 4, cy + 34, 11, 9, 0.16, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 4; i++) { cerchio(g, cx - 13 + i * 9, cy - 34 + Math.abs(i - 1.5) * 3, 5.5 - i * 0.7); g.fill(); }
    }
  },
  missione(g) {
    cerchio(g, 64, 64, 46); g.stroke();
    cerchio(g, 64, 64, 28); g.stroke();
    cerchio(g, 64, 64, 9); g.fill();
    linea(g, [[64, 6], [64, 26]]); linea(g, [[64, 102], [64, 122]]);
    linea(g, [[6, 64], [26, 64]]); linea(g, [[102, 64], [122, 64]]);
  },
  soldi(g) {
    cerchio(g, 64, 64, 48); g.stroke();
    g.font = `bold 62px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('€', 64, 68);
  },
  radio(g) {
    rr(g, 18, 52, 92, 58, 12); g.stroke();
    linea(g, [[34, 52], [104, 14]]);
    cerchio(g, 104, 14, 6); g.fill();
    cerchio(g, 46, 82, 17); g.stroke(); cerchio(g, 46, 82, 5); g.fill();
    linea(g, [[76, 70], [98, 70]]); linea(g, [[76, 86], [98, 86]]);
    cerchio(g, 98, 98, 5); g.fill();
  },
  mappa(g) {
    linea(g, [[16, 30], [48, 20], [80, 30], [112, 20], [112, 98], [80, 108], [48, 98], [16, 108]], true);
    linea(g, [[48, 20], [48, 98]]); linea(g, [[80, 30], [80, 108]]);
    g.setLineDash([2, 13]);
    linea(g, [[28, 88], [58, 62], [84, 74], [100, 44]]);
    g.setLineDash([]);
    cerchio(g, 100, 40, 7); g.fill();
  },
  benzina(g) {
    rr(g, 28, 20, 52, 88, 8); g.stroke();
    rr(g, 40, 34, 28, 26, 5); g.stroke();
    linea(g, [[80, 44], [96, 58], [96, 96]]);
    linea(g, [[88, 40], [104, 30]]);
    cerchio(g, 54, 86, 8); g.stroke();
    linea(g, [[20, 112], [88, 112]]);
  },
  stazione(g) {
    linea(g, [[14, 44], [64, 18], [114, 44]]);
    linea(g, [[24, 44], [24, 104]]); linea(g, [[104, 44], [104, 104]]);
    linea(g, [[14, 104], [114, 104]]);
    linea(g, [[24, 58], [104, 58]]);
    cerchio(g, 64, 44, 10); g.stroke();
    linea(g, [[64, 37], [64, 44], [69, 47]]);
    rr(g, 50, 72, 28, 32, 12); g.stroke();     // porta ad arco
    linea(g, [[36, 72], [36, 104]]); linea(g, [[92, 72], [92, 104]]);
    linea(g, [[8, 116], [120, 116]]);          // binario
  },
  porto(g) {
    linea(g, [[64, 18], [64, 96]]);
    cerchio(g, 64, 26, 10); g.stroke();
    linea(g, [[34, 44], [94, 44]]);
    g.beginPath(); g.arc(64, 74, 38, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
    linea(g, [[28, 66], [16, 84]]); linea(g, [[100, 66], [112, 84]]);
    linea(g, [[16, 84], [30, 80]]); linea(g, [[112, 84], [98, 80]]);
    g.beginPath(); g.moveTo(14, 114);
    g.quadraticCurveTo(32, 102, 50, 114); g.quadraticCurveTo(68, 126, 86, 114);
    g.quadraticCurveTo(100, 105, 114, 114); g.stroke();
  },
  aeroporto(g) {
    linea(g, [[38, 34], [90, 34], [80, 14], [48, 14]], true);  // cabina torre
    linea(g, [[54, 34], [58, 104]]); linea(g, [[74, 34], [70, 104]]);
    linea(g, [[40, 104], [88, 104]]);
    linea(g, [[52, 66], [76, 66]]);
    linea(g, [[14, 116], [114, 116]]);                          // pista
    linea(g, [[20, 88], [42, 76]]); linea(g, [[108, 88], [86, 76]]);
    cerchio(g, 64, 24, 4); g.fill();
  },
  castello(g) {
    linea(g, [[24, 112], [24, 44], [38, 44], [38, 32], [52, 32], [52, 44], [76, 44], [76, 32], [90, 32], [90, 44], [104, 44], [104, 112]]);
    linea(g, [[16, 112], [112, 112]]);
    g.beginPath(); g.moveTo(50, 112); g.lineTo(50, 84); g.arc(64, 84, 14, Math.PI, 0); g.lineTo(78, 112); g.stroke();
    linea(g, [[64, 32], [64, 12]]); linea(g, [[64, 12], [88, 18], [64, 26]]);
  },
  montagna(g) {
    linea(g, [[8, 108], [48, 34], [72, 72], [88, 48], [120, 108]]);
    linea(g, [[38, 52], [48, 42], [56, 54], [64, 44], [70, 66]]);
    cerchio(g, 100, 26, 11); g.stroke();
  },
  spiaggia(g) {
    g.beginPath(); g.arc(58, 58, 44, Math.PI, 0); g.stroke();
    linea(g, [[14, 58], [102, 58]]);
    linea(g, [[58, 14], [58, 58]]);
    linea(g, [[30, 24], [44, 58]]); linea(g, [[86, 24], [72, 58]]);
    linea(g, [[58, 58], [74, 108]]);
    g.beginPath(); g.moveTo(10, 116);
    g.quadraticCurveTo(28, 104, 46, 116); g.quadraticCurveTo(64, 128, 82, 116);
    g.quadraticCurveTo(98, 106, 118, 116); g.stroke();
  },
  negozio(g) {
    linea(g, [[22, 48], [30, 24], [98, 24], [106, 48]]);
    g.beginPath();
    g.moveTo(22, 48);
    for (let i = 0; i < 4; i++) g.arc(32.5 + i * 21, 48, 10.5, Math.PI, 0, true);
    g.stroke();
    linea(g, [[30, 62], [30, 110], [98, 110], [98, 62]]);
    rr(g, 52, 76, 26, 34, 4); g.stroke();
    cerchio(g, 72, 94, 3.5); g.fill();
  },
  bar(g) {
    linea(g, [[28, 30], [100, 30], [88, 66], [40, 66]], true);
    linea(g, [[64, 66], [64, 102]]);
    linea(g, [[40, 108], [88, 108]]);
    linea(g, [[34, 44], [94, 44]]);
    cerchio(g, 82, 22, 9); g.stroke();
    linea(g, [[76, 30], [88, 44]]);
  },
  soccorso(g) {
    rr(g, 18, 18, 92, 92, 20); g.stroke();
    g.beginPath();
    g.moveTo(52, 38); g.lineTo(76, 38); g.lineTo(76, 52); g.lineTo(90, 52);
    g.lineTo(90, 76); g.lineTo(76, 76); g.lineTo(76, 90); g.lineTo(52, 90);
    g.lineTo(52, 76); g.lineTo(38, 76); g.lineTo(38, 52); g.lineTo(52, 52);
    g.closePath(); g.fill();
  },
  trofeo(g) {
    linea(g, [[38, 18], [90, 18], [90, 52]]);
    g.beginPath(); g.arc(64, 52, 26, 0, Math.PI); g.stroke();
    g.beginPath(); g.arc(30, 40, 15, Math.PI * 0.5, Math.PI * 1.65); g.stroke();
    g.beginPath(); g.arc(98, 40, 15, Math.PI * 1.35, Math.PI * 0.5); g.stroke();
    linea(g, [[64, 78], [64, 96]]);
    linea(g, [[42, 110], [86, 110]]); linea(g, [[50, 96], [78, 96], [84, 110], [44, 110]], true);
    cuore(g, 64, 44, 34, '#ffffff');
  },
  impostazioni(g) {
    const denti = 8;
    g.beginPath();
    for (let i = 0; i < denti; i++) {
      const a = (i / denti) * Math.PI * 2, passo = Math.PI * 2 / denti;
      const punti = [[a, 34], [a + passo * 0.32, 34], [a + passo * 0.44, 48],
        [a + passo * 0.68, 48], [a + passo * 0.8, 34]];
      for (const [ang, rad] of punti) {
        const x = 64 + Math.cos(ang) * rad, y = 64 + Math.sin(ang) * rad;
        (i === 0 && ang === a) ? g.moveTo(x, y) : g.lineTo(x, y);
      }
    }
    g.closePath(); g.stroke();
    cerchio(g, 64, 64, 17); g.stroke();
    cerchio(g, 64, 64, 5); g.fill();
  },
};

function disegnaIcona(g, w, h, dati = {}) {
  const nome = String(dati.nome ?? dati.icona ?? 'auto').toLowerCase();
  g.save();
  g.scale(w / 128, h / 128);
  tratto(g);
  (ICONE[nome] || ICONE.auto)(g);
  g.restore();
}

// ---------------------------------------------------------------- export
export const DISEGNI = {
  insegna_negozio: {
    larghezza: 1024, altezza: 256, stili: STILI_INSEGNA, disegna: disegnaInsegna,
  },
  cartello_stradale: {
    larghezza: 1024, altezza: 320,
    tipi: ['blu', 'verde', 'marrone', 'inizio'],
    disegna: disegnaCartello,
  },
  tabellone_partenze: { larghezza: 1024, altezza: 512, disegna: disegnaTabellone },
  manifesto: {
    larghezza: 1024, altezza: 1536,
    citta: MANIFESTI.map((m) => m.citta),
    disegna: disegnaManifesto,
  },
  icone: { larghezza: 128, altezza: 128, nomi: NOMI_ICONE, disegna: disegnaIcona },
};
