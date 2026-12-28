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

  // Colonne ridistribuite: STATO larga (testo da 706 a 976, 270 px utili),
  // destinazione comunque ampia, binario/gate centrato a 600.
  const colOra = 52, colDest = 210, colBinC = 590, colStato = 672;
  const statoTestoX = colStato + 34, statoLarg = w - 48 - statoTestoX;
  const yTesta = 132;
  g.fillStyle = '#9fb0bc'; g.font = `bold 30px ${SANS}`; g.textAlign = 'left';
  g.fillText('ORA', colOra, yTesta);
  g.fillText('DESTINAZIONE', colDest, yTesta);
  g.font = `bold 24px ${SANS}`; g.textAlign = 'center'; g.fillText('BIN./GATE', colBinC, yTesta); g.font = `bold 30px ${SANS}`;
  g.textAlign = 'left'; g.fillText('STATO', colStato, yTesta);
  g.strokeStyle = 'rgba(214,220,226,0.4)'; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(44, yTesta + 30); g.lineTo(w - 44, yTesta + 30); g.stroke();

  const y0 = yTesta + 44, y1 = h - 34;
  const altRiga = Math.min(64, (y1 - y0) / righe.length);
  const px = Math.max(26, Math.min(44, altRiga * 0.68));

  // STESSA grandezza per tutti gli stati: una misura unica, calcolata una
  // volta sola sullo stato più lungo (quelli previsti e quelli nelle righe),
  // così nessuno esce dal bordo e nessuno rimpicciolisce rispetto agli altri.
  const statiPrevisti = ['In partenza', 'In ritardo', 'Cancellato', 'In orario', 'Imbarco', 'Partito'];
  let pxStato = Math.min(34, px * 0.85);
  for (const s of [...statiPrevisti, ...righe.map((r) => String(r.stato ?? 'In orario'))]) {
    pxStato = Math.min(pxStato, fontCheEntra(g, s, statoLarg, pxStato, SANS, 'bold'));
  }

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
    fontCheEntra(g, dest, colBinC - 56 - colDest, px, SANS, 'bold');
    g.fillStyle = '#f4f1e8'; g.textAlign = 'left'; g.fillText(dest, colDest, cy);
    const bin = String(riga.binario ?? riga.gate ?? '—');
    g.font = `bold ${px}px ${MONO}`; g.fillStyle = '#cfe0ea'; g.textAlign = 'center';
    g.fillText(bin, colBinC, cy);
    const stato = String(riga.stato ?? 'In orario');
    const colore = coloreStato(stato);
    cerchio(g, colStato + 11, cy, Math.min(11, pxStato * 0.34)); g.fillStyle = colore; g.fill();
    g.font = `bold ${pxStato}px ${SANS}`; // misura unica per tutti gli stati
    g.fillStyle = colore; g.textAlign = 'left';
    g.fillText(stato, statoTestoX, cy);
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

// ------------------------------------------- biglietti, menu, giornale
// Aiuti comuni: etichetta+valore, codice a barre e QR stilizzati disegnati,
// perforazione del talloncino, testo a capo mai tagliato.
function campo(g, x, y, etichetta, valore, maxW, pxVal = 36, coloreVal = C.inchiostro) {
  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.font = `bold 19px ${SANS}`; g.fillStyle = '#8a7f6e';
  g.fillText(etichetta, x, y);
  fontCheEntra(g, String(valore), maxW, pxVal, SANS, 'bold');
  g.fillStyle = coloreVal;
  g.fillText(String(valore), x, y + pxVal * 0.78);
}

function codiceBarre(g, x, y, w, h, seme = 7, colore = '#33302b') {
  const r = rng(seme);
  g.fillStyle = colore;
  let cx = x;
  while (cx < x + w - 4) {
    const larg = 2 + r() * 7;
    if (r() > 0.32) g.fillRect(cx, y, larg, h);
    cx += larg + 2 + r() * 5;
  }
}

function qrStilizzato(g, x, y, lato, seme = 13) {
  const n = 21, cella = lato / n, r = rng(seme);
  g.fillStyle = '#fdfaf2'; g.fillRect(x, y, lato, lato);
  g.fillStyle = '#33302b';
  const occhio = (ox, oy) => {
    g.fillRect(x + ox * cella, y + oy * cella, cella * 7, cella * 7);
    g.fillStyle = '#fdfaf2';
    g.fillRect(x + (ox + 1) * cella, y + (oy + 1) * cella, cella * 5, cella * 5);
    g.fillStyle = '#33302b';
    g.fillRect(x + (ox + 2) * cella, y + (oy + 2) * cella, cella * 3, cella * 3);
  };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const inOcchio = (i < 8 && j < 8) || (i > n - 9 && j < 8) || (i < 8 && j > n - 9);
    if (!inOcchio && r() > 0.52) g.fillRect(x + i * cella, y + j * cella, cella, cella);
  }
  occhio(0, 0); occhio(n - 7, 0); occhio(0, n - 7);
}

function perforazione(g, x, h) {
  g.save();
  g.strokeStyle = 'rgba(110,96,78,0.75)'; g.lineWidth = 3;
  g.setLineDash([10, 9]);
  g.beginPath(); g.moveTo(x, 18); g.lineTo(x, h - 18); g.stroke();
  g.restore();
}

// Sagoma d'aereo vista dall'alto, muso verso destra.
function aereoSagoma(g, cx, cy, s, colore) {
  g.save(); g.translate(cx, cy); g.scale(s / 100, s / 100);
  g.fillStyle = colore;
  g.beginPath();
  g.moveTo(52, 0); g.quadraticCurveTo(30, -11, -6, -10);
  g.lineTo(-34, -46); g.lineTo(-48, -46); g.lineTo(-38, -9);
  g.lineTo(-52, -9); g.lineTo(-62, -24); g.lineTo(-72, -24); g.lineTo(-66, 0);
  g.lineTo(-72, 24); g.lineTo(-62, 24); g.lineTo(-52, 9);
  g.lineTo(-38, 9); g.lineTo(-48, 46); g.lineTo(-34, 46); g.lineTo(-6, 10);
  g.quadraticCurveTo(30, 11, 52, 0);
  g.closePath(); g.fill();
  g.restore();
}

// Tratta da → a con linea, pallini e mezzo al centro.
function tratta(g, x0, x1, y, da, a, pxCitta, colore, mezzo) {
  const cx = (x0 + x1) / 2;
  const largCitta = (x1 - x0) / 2 - 78;
  fontCheEntra(g, da, largCitta, pxCitta, SERIF, 'bold');
  const largDa = g.measureText(da).width;
  fontCheEntra(g, a, largCitta, pxCitta, SERIF, 'bold');
  const largA = g.measureText(a).width;
  // Linea punteggiata solo tra i nomi e il cerchio centrale, mai sui testi.
  g.strokeStyle = colore; g.lineWidth = 4; g.lineCap = 'round';
  g.setLineDash([2, 12]);
  g.beginPath();
  g.moveTo(x0 + largDa + 24, y); g.lineTo(cx - 46, y);
  g.moveTo(cx + 46, y); g.lineTo(x1 - largA - 24, y);
  g.stroke();
  g.setLineDash([]);
  cerchio(g, x0 + largDa + 24, y, 8); g.fillStyle = colore; g.fill();
  cerchio(g, x1 - largA - 24, y, 8); g.fill();
  cerchio(g, cx, y, 34); g.fillStyle = '#f7f1e0'; g.fill();
  g.strokeStyle = colore; g.lineWidth = 3.5; g.stroke();
  if (mezzo === 'aereo') aereoSagoma(g, cx, y, 46, colore);
  else { // treno di profilo
    g.strokeStyle = colore; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); // pantografo
    g.moveTo(cx - 12, y - 13); g.lineTo(cx, y - 25); g.lineTo(cx + 12, y - 13);
    g.moveTo(cx - 14, y - 25); g.lineTo(cx + 14, y - 25);
    g.stroke();
    g.fillStyle = colore;
    rr(g, cx - 26, y - 13, 52, 22, 8); g.fill();
    g.fillStyle = '#f7f1e0';
    for (let i = 0; i < 3; i++) g.fillRect(cx - 19 + i * 15, y - 8, 10, 9);
    cerchio(g, cx - 14, y + 13, 6); g.fillStyle = colore; g.fill();
    cerchio(g, cx + 14, y + 13, 6); g.fill();
  }
  fontCheEntra(g, da, largCitta, pxCitta, SERIF, 'bold');
  g.fillStyle = C.inchiostro; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText(da, x0, y);
  fontCheEntra(g, a, largCitta, pxCitta, SERIF, 'bold');
  g.textAlign = 'right';
  g.fillText(a, x1, y);
}

function sfondoBiglietto(g, w, h, banda, titoloBanda, compagnia) {
  g.save();
  rr(g, 4, 4, w - 8, h - 8, 26); g.clip();
  const grad = g.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#f7f1e0'); grad.addColorStop(1, '#eee0c4');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  grana(g, w, h, 149, '#b89a68', 500, 0.05, 1.8);
  g.fillStyle = banda; g.fillRect(0, 0, w, 86);
  g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(0, 86, w, 5);
  fontCheEntra(g, compagnia, 430, 40, SERIF, 'bold');
  g.fillStyle = '#f6efdc'; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText(compagnia, 48, 45);
  g.font = `bold 25px ${SANS}`; g.fillStyle = 'rgba(246,239,220,0.92)';
  g.textAlign = 'right'; g.fillText(titoloBanda, w - 48, 45);
  g.restore();
  rr(g, 4, 4, w - 8, h - 8, 26);
  g.strokeStyle = 'rgba(110,90,64,0.65)'; g.lineWidth = 3; g.stroke();
}

function disegnaCartaImbarco(g, w, h, dati = {}) {
  const compagnia = String(dati.compagnia ?? 'Aria dei Borghi');
  const passeggero = String(dati.passeggero ?? 'Viaggiatore dei Borghi');
  const volo = String(dati.volo ?? 'AB 101');
  const da = String(dati.da ?? 'Boniland'), a = String(dati.a ?? 'Santoria');
  const data = String(dati.data ?? '28 dic 2026'), ora = String(dati.ora ?? '09:15');
  const gate = String(dati.gate ?? 'A1'), posto = String(dati.posto ?? '7A');
  const xTall = 716;

  sfondoBiglietto(g, w, h, C.bluScuro, "CARTA D'IMBARCO", compagnia);
  aereoSagoma(g, 520, 44, 52, 'rgba(246,239,220,0.9)');

  tratta(g, 52, xTall - 44, 158, da, a, 54, C.bluPolvere, 'aereo');
  campo(g, 52, 228, 'PASSEGGERO', passeggero, 330, 33);
  campo(g, 410, 228, 'VOLO', volo, 120, 33);
  campo(g, 552, 228, 'DATA', data, 130, 33);
  campo(g, 52, 310, 'IMBARCO', ora, 150, 40, C.terracotta);
  campo(g, 300, 310, 'GATE', gate, 110, 40, C.terracotta);
  campo(g, 500, 310, 'POSTO', posto, 110, 40, C.terracotta);

  // Talloncino perforato
  perforazione(g, xTall, h);
  const xt = xTall + 36, largT = w - xt - 36;
  fontCheEntra(g, compagnia, largT, 27, SERIF, 'bold');
  g.fillStyle = C.bluScuro; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText(compagnia, xt, 122);
  fontCheEntra(g, `${da} → ${a}`, largT, 30, SANS, 'bold');
  g.fillStyle = C.inchiostro; g.fillText(`${da} → ${a}`, xt, 164);
  campo(g, xt, 200, 'VOLO', volo, 104, 30);
  campo(g, xt + 128, 200, 'GATE', gate, 80, 30);
  campo(g, xt, 268, 'POSTO', posto, 104, 34, C.terracotta);
  campo(g, xt + 128, 268, 'ORA', ora, 96, 30);
  codiceBarre(g, xt, 326, largT, 38, 151);
}

function disegnaBigliettoTreno(g, w, h, dati = {}) {
  const compagnia = String(dati.compagnia ?? 'Ferrovie dei Borghi');
  const da = String(dati.da ?? 'Civita Castellana'), a = String(dati.a ?? 'Santoria');
  const data = String(dati.data ?? '28 dic 2026'), ora = String(dati.ora ?? '08:42');
  const treno = String(dati.treno ?? 'Rossa 214');
  const carrozza = String(dati.carrozza ?? '4'), posto = String(dati.posto ?? '18');
  const classe = String(dati.classe ?? '2ª'), prezzo = String(dati.prezzo ?? '€ 12,50');
  const xTall = 716;

  sfondoBiglietto(g, w, h, '#7a4436', 'BIGLIETTO FERROVIARIO', compagnia);

  tratta(g, 52, xTall - 44, 158, da, a, 50, C.terracotta, 'treno');
  campo(g, 52, 228, 'DATA', data, 180, 33);
  campo(g, 272, 228, 'PARTENZA', ora, 130, 33);
  campo(g, 448, 228, 'TRENO', treno, 210, 33);
  campo(g, 52, 310, 'CARROZZA', carrozza, 120, 40);
  campo(g, 240, 310, 'POSTO', posto, 110, 40);
  campo(g, 420, 310, 'CLASSE', classe, 100, 40);
  campo(g, 556, 310, 'PREZZO', prezzo, 130, 36, C.terracotta);

  // Talloncino con QR stilizzato
  perforazione(g, xTall, h);
  const xt = xTall + 36, largT = w - xt - 36;
  fontCheEntra(g, `${da} → ${a}`, largT, 27, SANS, 'bold');
  g.fillStyle = C.inchiostro; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText(`${da} → ${a}`, xt, 122);
  campo(g, xt, 156, 'TRENO', treno, 140, 28);
  campo(g, xt + 156, 156, 'ORA', ora, 84, 28);
  qrStilizzato(g, xt + 8, 206, 128, 157);
  campo(g, xt + 156, 226, 'POSTO', posto, 84, 34, C.terracotta);
  campo(g, xt + 156, 296, 'PREZZO', prezzo, 96, 28);
}

function prezzoTesto(prezzo) {
  if (typeof prezzo === 'number') return `€ ${prezzo.toFixed(2).replace('.', ',')}`;
  const s = String(prezzo ?? '');
  return s.includes('€') ? s : `€ ${s}`;
}

function disegnaMenu(g, w, h, dati = {}) {
  const locale = String(dati.locale ?? 'Trattoria del Faro');
  const citta = String(dati.citta ?? 'Santoria');
  let sezioni = Array.isArray(dati.sezioni) && dati.sezioni.length
    ? dati.sezioni
    : [{ titolo: null, piatti: Array.isArray(dati.piatti) ? dati.piatti : [] }];
  if (!sezioni.some((s) => s.piatti && s.piatti.length)) {
    sezioni = [{ titolo: null, piatti: [{ nome: 'Piatto del giorno', prezzo: 10 }] }];
  }

  g.fillStyle = '#f5edd9'; g.fillRect(0, 0, w, h);
  grana(g, w, h, 163, '#b89a68', 800, 0.05, 1.8);
  const grad = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.72);
  grad.addColorStop(0, 'rgba(120,88,44,0)'); grad.addColorStop(1, 'rgba(120,88,44,0.16)');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  cornice(g, w, h, 26, C.terracotta, 4, 10);
  cornice(g, w, h, 42, 'rgba(176,106,78,0.55)', 2, 8);
  for (const [cx, cy] of [[58, 58], [w - 58, 58], [58, h - 58], [w - 58, h - 58]]) {
    g.save(); g.translate(cx, cy); g.rotate(Math.PI / 4);
    g.fillStyle = C.ocra; g.fillRect(-8, -8, 16, 16); g.restore();
  }

  testoCentrato(g, 'MENU', w / 2, 104, 300, 30, SANS, C.terracotta, 'bold');
  testoCentrato(g, locale, w / 2, 168, w - 170, 62, SERIF, '#4a3a2c');
  // Città con filetti ai lati
  const cittaSu = citta.toUpperCase();
  const pCitta = fontCheEntra(g, cittaSu, w - 340, 28, SANS, 'bold');
  const largCitta = g.measureText(cittaSu).width;
  g.strokeStyle = C.ocra; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(110, 228); g.lineTo(w / 2 - largCitta / 2 - 26, 228);
  g.moveTo(w / 2 + largCitta / 2 + 26, 228); g.lineTo(w - 110, 228); g.stroke();
  g.fillStyle = '#8a6a4a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(cittaSu, w / 2, 228);
  void pCitta;
  cuore(g, w / 2, 282, 44, 'rgba(176,106,78,0.8)');

  // Piatti: nome, linea puntinata, prezzo allineato a destra.
  const xNome = 92, xPrezzo = w - 92;
  const totaleRighe = sezioni.reduce((n, s) => n + (s.titolo ? 1.25 : 0) + s.piatti.length, 0);
  const yInizio = 348, yFine = h - 150;
  const altRiga = Math.min(84, (yFine - yInizio) / Math.max(totaleRighe, 1));
  const pxPiatto = Math.max(26, Math.min(37, altRiga * 0.5));
  let y = yInizio;
  for (const sezione of sezioni) {
    if (sezione.titolo) {
      testoCentrato(g, String(sezione.titolo).toUpperCase(), w / 2, y + altRiga * 0.5,
        w - 220, 30, SANS, C.terracotta, 'bold');
      y += altRiga * 1.25;
    }
    for (const piatto of sezione.piatti) {
      const cy = y + altRiga / 2;
      const prezzo = prezzoTesto(piatto.prezzo);
      g.font = `bold ${pxPiatto}px ${SERIF}`;
      const largPrezzo = g.measureText(prezzo).width;
      const nome = String(piatto.nome ?? '');
      fontCheEntra(g, nome, xPrezzo - largPrezzo - xNome - 56, pxPiatto, SERIF, 'normal');
      g.fillStyle = '#40342a'; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText(nome, xNome, cy);
      const fineNome = xNome + g.measureText(nome).width;
      g.fillStyle = 'rgba(138,106,74,0.75)';
      for (let x = fineNome + 18; x < xPrezzo - largPrezzo - 18; x += 15) {
        cerchio(g, x, cy + pxPiatto * 0.3, 2.4); g.fill();
      }
      g.font = `bold ${pxPiatto}px ${SERIF}`; g.fillStyle = '#7a4a34';
      g.textAlign = 'right'; g.fillText(prezzo, xPrezzo, cy);
      y += altRiga;
    }
  }

  const nota = String(dati.nota ?? 'Prodotti del territorio · Servizio incluso');
  testoCentrato(g, nota, w / 2, h - 96, w - 190, 27, SERIF, '#8a7a5e', 'normal', 'italic');
  g.strokeStyle = C.ocra; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(w / 2 - 70, h - 128); g.lineTo(w / 2 + 70, h - 128); g.stroke();
}

// Testo a capo: riduce il carattere finché sta in maxRighe, mai tagliato.
function avvolgi(g, testo, maxW) {
  const parole = String(testo).split(/\s+/).filter(Boolean);
  const righe = [];
  let riga = '';
  for (const parola of parole) {
    const prova = riga ? `${riga} ${parola}` : parola;
    if (g.measureText(prova).width <= maxW || !riga) riga = prova;
    else { righe.push(riga); riga = parola; }
  }
  if (riga) righe.push(riga);
  return righe;
}

function titoloAvvolto(g, testo, x, y, maxW, pxMax, maxRighe, famiglia, colore, allinea = 'left') {
  let px = pxMax, righe = [];
  while (px > 13) {
    g.font = `bold ${px}px ${famiglia}`;
    righe = avvolgi(g, testo, maxW);
    if (righe.length <= maxRighe) break;
    px -= 2;
  }
  g.fillStyle = colore; g.textAlign = allinea; g.textBaseline = 'top';
  righe.forEach((riga, i) => {
    g.fillText(riga, allinea === 'center' ? x + maxW / 2 : x, y + i * px * 1.14);
  });
  return righe.length * px * 1.14;
}

// Righe grigie di testo finto (niente lorem).
function righeGrigie(g, x, y, maxW, quante, seme) {
  const r = rng(seme);
  g.fillStyle = 'rgba(96,90,80,0.5)';
  for (let i = 0; i < quante; i++) {
    const larg = i === quante - 1 ? maxW * (0.42 + r() * 0.3) : maxW * (0.94 + r() * 0.06);
    rr(g, x, y + i * 17, larg, 8, 4); g.fill();
  }
  return quante * 17;
}

function disegnaGiornale(g, w, h, dati = {}) {
  const testata = String(dati.testata ?? 'La Voce dei Borghi');
  const data = String(dati.data ?? 'Lunedì 28 dicembre 2026');
  const prezzo = String(dati.prezzo ?? '€ 1,50');
  const titoli = (Array.isArray(dati.titoli) && dati.titoli.length ? dati.titoli : [
    'Santoria: il faro fa l’occhiolino alle barche, i gabbiani applaudono',
    'Tram di Boniland puntuale da un anno, passeggeri commossi',
    'Oliland: il castello apre le porte, le rondini fanno la fila',
    'Orsetto gigante a Gugghiland abbraccia tutta la piazza',
    'Leolandia, prima neve: cioccolata calda per tutti in piazza',
  ]).map(String);
  const titolo = String(dati.titolo ?? titoli[0]);
  const altri = titoli.filter((t) => t !== titolo);

  g.fillStyle = '#f1ead9'; g.fillRect(0, 0, w, h);
  grana(g, w, h, 167, '#a8946e', 900, 0.05, 1.7);
  const marg = 46, largUtile = w - marg * 2;

  // Testata
  g.fillStyle = '#33302b'; g.fillRect(marg, 40, largUtile, 5);
  g.fillRect(marg, 52, largUtile, 2);
  testoCentrato(g, testata, w / 2, 116, largUtile - 30, 76, SERIF, '#2c2a26');
  g.fillStyle = '#6d6252'; g.textBaseline = 'middle';
  fontCheEntra(g, data, 252, 22, SANS, 'bold');
  g.textAlign = 'left'; g.fillText(data, marg, 176);
  g.font = `bold 22px ${SANS}`;
  g.textAlign = 'center'; g.fillText('Edizione dei borghi', w / 2 + 52, 176);
  g.textAlign = 'right'; g.fillText(prezzo, w - marg, 176);
  g.fillStyle = '#33302b'; g.fillRect(marg, 198, largUtile, 3);

  // Titolo principale
  const altTitolo = titoloAvvolto(g, titolo, marg, 222, largUtile, 54, 3, SERIF, '#2c2a26', 'center');
  const yColonne = 222 + altTitolo + 26;
  g.fillStyle = 'rgba(51,48,43,0.65)'; g.fillRect(marg, yColonne - 14, largUtile, 2);

  // Colonna sinistra: riquadro "foto" geometrica + didascalia + un titolo.
  const colSx = marg, largSx = 330, colDx = marg + largSx + 34, largDx = largUtile - largSx - 34;
  const altFoto = 216;
  g.save();
  rr(g, colSx, yColonne, largSx, altFoto, 6); g.clip();
  g.fillStyle = '#c3cfdd'; g.fillRect(colSx, yColonne, largSx, altFoto);
  soleGeometrico(g, colSx + 252, yColonne + 66, 40, '#e0aa52');
  g.fillStyle = '#8a9a6b';
  g.beginPath(); g.moveTo(colSx, yColonne + 146);
  g.quadraticCurveTo(colSx + 110, yColonne + 82, colSx + 220, yColonne + 130);
  g.quadraticCurveTo(colSx + 290, yColonne + 158, colSx + largSx, yColonne + 138);
  g.lineTo(colSx + largSx, yColonne + altFoto); g.lineTo(colSx, yColonne + altFoto);
  g.closePath(); g.fill();
  castello(g, colSx + 118, yColonne + 172, 0.27, '#b8ab92', '#8a5a44');
  g.fillStyle = '#b04a3e'; rr(g, colSx + 176, yColonne + 178, 132, 28, 10); g.fill();
  g.fillStyle = '#e9eef0';
  for (let i = 0; i < 3; i++) g.fillRect(colSx + 189 + i * 40, yColonne + 185, 28, 13);
  g.restore();
  rr(g, colSx, yColonne, largSx, altFoto, 6);
  g.strokeStyle = 'rgba(51,48,43,0.7)'; g.lineWidth = 2.5; g.stroke();
  const didascalia = String(dati.didascalia ?? 'Il castello e il trenino rosso, in una mattina di sole.');
  titoloAvvolto(g, didascalia, colSx, yColonne + altFoto + 12, largSx, 22, 2, SERIF, '#6d6252');

  let ySx = yColonne + altFoto + 70;
  if (altri[0]) {
    ySx += titoloAvvolto(g, altri[0], colSx, ySx, largSx, 31, 3, SERIF, '#2c2a26') + 10;
    ySx += righeGrigie(g, colSx, ySx, largSx, 7, 173) + 16;
  }
  if (altri[1] && ySx + 168 < h - 76) {
    g.fillStyle = 'rgba(51,48,43,0.5)'; g.fillRect(colSx, ySx - 8, largSx, 2);
    ySx += titoloAvvolto(g, altri[1], colSx, ySx + 4, largSx, 28, 3, SERIF, '#2c2a26') + 8;
    righeGrigie(g, colSx, ySx, largSx, 3, 179);
  }

  // Colonna destra: titoli secondari con testo finto.
  g.fillStyle = 'rgba(51,48,43,0.45)';
  g.fillRect(colDx - 17, yColonne, 2, h - yColonne - 84);
  let yDx = yColonne;
  const secondari = altri.slice(2, 6);
  secondari.forEach((t, i) => {
    if (yDx + 140 > h - 76) return; // mai oltre il piede di pagina
    if (i > 0) {
      g.fillStyle = 'rgba(51,48,43,0.5)'; g.fillRect(colDx, yDx - 10, largDx, 2);
    }
    yDx += titoloAvvolto(g, t, colDx, yDx + 2, largDx, 27, 3, SERIF, '#2c2a26') + 9;
    yDx += righeGrigie(g, colDx, yDx, largDx, 3, 181 + i * 6) + 18;
  });

  // Piede di pagina
  g.fillStyle = '#33302b'; g.fillRect(marg, h - 64, largUtile, 3);
  g.font = `23px ${SANS}`; g.fillStyle = '#6d6252'; g.textBaseline = 'middle';
  g.textAlign = 'left'; g.fillText(testata, marg, h - 38);
  g.textAlign = 'right'; g.fillText('Pagina 1', w - marg, h - 38);
}

// -------------------------------------------------------- segnali stradali
export const NOMI_SEGNALI = [
  'stop', 'precedenza', 'limite', 'divieto',
  'parcheggio', 'strisce', 'curva', 'cantiere',
];

const ROSSO_SEGNALE = '#b04a3e';
const BLU_SEGNALE = '#3d6390';

function triangoloPericolo(g, cx, cy, lato) {
  const alt = lato * 0.87;
  const punti = [[cx, cy - alt * 0.58], [cx + lato / 2, cy + alt * 0.42], [cx - lato / 2, cy + alt * 0.42]];
  g.beginPath();
  punti.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fillStyle = '#f8f5ec'; g.fill();
  g.strokeStyle = ROSSO_SEGNALE; g.lineWidth = 21; g.lineJoin = 'round'; g.stroke();
}

function pedone(g, cx, cy, s, colore) {
  g.save(); g.translate(cx, cy); g.scale(s / 100, s / 100);
  g.strokeStyle = colore; g.fillStyle = colore;
  g.lineWidth = 13; g.lineCap = 'round'; g.lineJoin = 'round';
  cerchio(g, 6, -42, 13); g.fill();
  linea(g, [[2, -26], [-4, 8]]);            // busto
  linea(g, [[-4, 8], [18, 34], [16, 56]]);  // gamba avanti
  linea(g, [[-4, 8], [-24, 30], [-34, 52]]);// gamba indietro
  linea(g, [[0, -18], [24, 2]]);            // braccio avanti
  linea(g, [[0, -18], [-26, -2]]);          // braccio indietro
  g.restore();
}

const SEGNALI = {
  stop(g) {
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const x = 128 + Math.cos(a) * 112, y = 128 + Math.sin(a) * 112;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.closePath();
    g.fillStyle = ROSSO_SEGNALE; g.fill();
    g.strokeStyle = '#f8f5ec'; g.lineWidth = 9; g.lineJoin = 'round';
    g.save(); g.translate(128, 128); g.scale(0.88, 0.88); g.translate(-128, -128);
    g.stroke(); g.restore();
    testoCentrato(g, 'STOP', 128, 130, 168, 66, SANS, '#f8f5ec');
  },
  precedenza(g) {
    const punti = [[128, 216], [232, 44], [24, 44]];
    g.beginPath();
    punti.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fillStyle = '#f8f5ec'; g.fill();
    g.strokeStyle = ROSSO_SEGNALE; g.lineWidth = 26; g.lineJoin = 'round'; g.stroke();
  },
  limite(g, dati) {
    const numero = String(dati.limite ?? 50);
    cerchio(g, 128, 128, 112); g.fillStyle = '#f8f5ec'; g.fill();
    g.strokeStyle = ROSSO_SEGNALE; g.lineWidth = 27; g.stroke();
    testoCentrato(g, numero, 128, 132, 150, 104, SANS, '#2c2a26');
  },
  divieto(g) { // senso vietato
    cerchio(g, 128, 128, 112); g.fillStyle = ROSSO_SEGNALE; g.fill();
    g.fillStyle = '#f8f5ec';
    rr(g, 44, 106, 168, 44, 8); g.fill();
  },
  parcheggio(g) {
    rr(g, 26, 26, 204, 204, 26); g.fillStyle = BLU_SEGNALE; g.fill();
    g.strokeStyle = '#f8f5ec'; g.lineWidth = 7; g.stroke();
    testoCentrato(g, 'P', 128, 134, 140, 158, SANS, '#f8f5ec');
  },
  strisce(g) {
    rr(g, 22, 22, 212, 212, 24); g.fillStyle = BLU_SEGNALE; g.fill();
    const punti = [[128, 44], [214, 196], [42, 196]];
    g.beginPath();
    punti.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath(); g.fillStyle = '#f8f5ec'; g.fill();
    // Strisce pedonali in basso nel triangolo
    g.save();
    g.beginPath();
    punti.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath(); g.clip();
    g.fillStyle = '#2c2a26';
    for (let i = 0; i < 4; i++) g.fillRect(58 + i * 38, 168, 22, 34);
    g.restore();
    pedone(g, 128, 116, 92, '#2c2a26');
  },
  curva(g) {
    triangoloPericolo(g, 128, 128, 216);
    g.strokeStyle = '#2c2a26'; g.lineWidth = 20; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(92, 198);
    g.bezierCurveTo(92, 148, 94, 132, 126, 118);
    g.stroke();
    g.fillStyle = '#2c2a26';
    g.beginPath();
    g.moveTo(168, 110); g.lineTo(116, 88); g.lineTo(118, 144);
    g.closePath(); g.fill();
  },
  cantiere(g) {
    triangoloPericolo(g, 128, 128, 216);
    // Operaio che scava: testa, busto chino, pala e mucchio di terra.
    g.strokeStyle = '#2c2a26'; g.fillStyle = '#2c2a26';
    g.lineCap = 'round'; g.lineJoin = 'round';
    cerchio(g, 92, 96, 15); g.fill();
    g.lineWidth = 16;
    linea(g, [[96, 110], [122, 146]]);        // busto chino
    linea(g, [[122, 146], [108, 188]]);       // gamba
    linea(g, [[122, 146], [144, 186]]);       // gamba
    g.lineWidth = 13;
    linea(g, [[106, 126], [144, 154]]);       // braccio verso la pala
    g.lineWidth = 9;
    linea(g, [[132, 138], [168, 184]]);       // manico della pala
    g.beginPath();                            // lama
    g.moveTo(168, 184); g.lineTo(188, 177); g.lineTo(181, 198); g.lineTo(161, 195);
    g.closePath(); g.fill();
    g.beginPath();                            // mucchio di terra
    g.moveTo(58, 196); g.quadraticCurveTo(86, 168, 116, 196);
    g.closePath(); g.fill();
  },
};

function disegnaSegnale(g, w, h, dati = {}) {
  const nome = String(dati.nome ?? dati.segnale ?? 'stop').toLowerCase();
  g.save();
  g.scale(w / 256, h / 256);
  (SEGNALI[nome] || SEGNALI.stop)(g, dati);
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
  carta_imbarco: { larghezza: 1024, altezza: 384, disegna: disegnaCartaImbarco },
  biglietto_treno: { larghezza: 1024, altezza: 384, disegna: disegnaBigliettoTreno },
  menu_locale: { larghezza: 768, altezza: 1024, disegna: disegnaMenu },
  prima_pagina_giornale: { larghezza: 768, altezza: 1024, disegna: disegnaGiornale },
  segnali_stradali: {
    larghezza: 256, altezza: 256, nomi: NOMI_SEGNALI, disegna: disegnaSegnale,
  },
};
