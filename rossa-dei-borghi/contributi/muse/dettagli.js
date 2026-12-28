// dettagli.js — dettagli estetici delle strade per La Rossa dei Borghi.
// Solo canvas 2D: niente librerie, niente immagini esterne, niente marchi reali.
// Ogni disegno: { larghezza, altezza, disegna(g, w, h, dati) }.
// Stile realistico: sfumature, sporco leggero, ombre morbide, niente contorni neri.
// Casualità solo con seme fisso: stesso risultato a ogni avvio.

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'Arial, Helvetica, sans-serif';

// ------------------------------------------------------------ utilità
// PRNG deterministico (mulberry32): mai casualità libera.
function rng(seme) {
  let s = (seme >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexRgb(hex) {
  if (hex.startsWith('rgb')) return hex.match(/\d+/g).slice(0, 3).map(Number);
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
// Mescola due colori hex: t=0 -> a, t=1 -> b.
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
const chiaro = (hex, t = 0.25) => mix(hex, '#fff6e6', t);
const scuro = (hex, t = 0.25) => mix(hex, '#2a2018', t);
function rgba(hex, a) {
  const [r, g, b] = hexRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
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
function ellisse(g, x, y, rx, ry) {
  g.beginPath();
  g.ellipse(x, y, Math.max(rx, 0.1), Math.max(ry, 0.1), 0, 0, Math.PI * 2);
}
function cerchio(g, x, y, r) { ellisse(g, x, y, r, r); }

// Gradiente verticale tra due colori.
function gradV(g, y0, y1, c0, c1) {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, c0); gr.addColorStop(1, c1);
  return gr;
}
// Rettangolo con gradiente verticale e leggero bordo luce sopra.
function pannello(g, x, y, w, h, c0, c1, r = 3) {
  rr(g, x, y, w, h, r);
  g.fillStyle = gradV(g, y, y + h, c0, c1);
  g.fill();
}
// Ombra morbida: ellisse sfumata (niente shadowBlur, più controllabile).
function ombra(g, x, y, rx, ry, alfa = 0.28) {
  const gr = g.createRadialGradient(x, y, 0, x, y, rx);
  gr.addColorStop(0, `rgba(38,28,20,${alfa})`);
  gr.addColorStop(0.7, `rgba(38,28,20,${alfa * 0.45})`);
  gr.addColorStop(1, 'rgba(38,28,20,0)');
  g.save();
  g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y);
  g.fillStyle = gr;
  cerchio(g, x, y, rx); g.fill();
  g.restore();
}
// Alone di luce calda.
function alone(g, x, y, r, alfa = 0.35) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(255,214,150,${alfa})`);
  gr.addColorStop(1, 'rgba(255,214,150,0)');
  g.fillStyle = gr;
  cerchio(g, x, y, r); g.fill();
}

// Grana/sporco leggero deterministico dentro un rettangolo.
function grana(g, x, y, w, h, seme, quanti, alfa = 0.07, chiaroCol = false) {
  const r = rng(seme);
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let i = 0; i < quanti; i++) {
    g.globalAlpha = 0.02 + r() * alfa;
    g.fillStyle = chiaroCol ? '#fff8ea' : '#4a3a2a';
    cerchio(g, x + r() * w, y + r() * h, 0.6 + r() * 2.4);
    g.fill();
  }
  g.restore();
}
// Macchie di umidità/sporco più grandi, molto tenui.
function macchie(g, x, y, w, h, seme, quanti, alfa = 0.1) {
  const r = rng(seme);
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let i = 0; i < quanti; i++) {
    const mx = x + r() * w, my = y + r() * h, mr = 18 + r() * 70;
    const gr = g.createRadialGradient(mx, my, 0, mx, my, mr);
    gr.addColorStop(0, `rgba(90,72,52,${alfa * (0.5 + r() * 0.7)})`);
    gr.addColorStop(1, 'rgba(90,72,52,0)');
    g.fillStyle = gr;
    ellisse(g, mx, my, mr, mr * (0.5 + r() * 0.6)); g.fill();
  }
  g.restore();
}

// Muro a intonaco: base sfumata, grana, macchie, sporco in basso.
function muro(g, x, y, w, h, base, seme) {
  g.fillStyle = gradV(g, y, y + h, chiaro(base, 0.12), scuro(base, 0.1));
  g.fillRect(x, y, w, h);
  macchie(g, x, y, w, h, seme + 7, 7, 0.08);
  grana(g, x, y, w, h, seme, Math.round(w * h / 2600), 0.06);
  grana(g, x, y, w, h, seme + 3, Math.round(w * h / 5200), 0.05, true);
  // velatura di sporco verso il basso
  g.fillStyle = gradV(g, y + h * 0.72, y + h, 'rgba(70,56,40,0)', 'rgba(70,56,40,0.22)');
  g.fillRect(x, y + h * 0.72, w, h * 0.28);
}

// Legno: assi con venature, nodi, variazione per asse. verticale=true -> assi verticali.
function legno(g, x, y, w, h, base, seme, verticale = true, assi = 5) {
  const r = rng(seme);
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = base; g.fillRect(x, y, w, h);
  const passo = (verticale ? w : h) / assi;
  for (let a = 0; a < assi; a++) {
    const t = (r() - 0.5) * 0.22;
    const col = t > 0 ? chiaro(base, t) : scuro(base, -t);
    if (verticale) {
      g.fillStyle = gradV(g, y, y + h, chiaro(col.startsWith('#') ? col : base, 0.06), col);
      g.fillRect(x + a * passo, y, passo, h);
    } else {
      g.fillStyle = col;
      g.fillRect(x, y + a * passo, w, passo);
    }
    // venature lungo l'asse
    const nv = 7;
    for (let i = 0; i < nv; i++) {
      const off = (i + 0.5) / nv + (r() - 0.5) * 0.06;
      g.strokeStyle = r() > 0.45 ? 'rgba(52,36,22,0.28)' : 'rgba(255,232,200,0.16)';
      g.lineWidth = 1 + r() * 1.8;
      g.beginPath();
      if (verticale) {
        const vx = x + (a + off) * passo;
        g.moveTo(vx, y - 4);
        for (let yy = y; yy <= y + h; yy += h / 6) {
          g.lineTo(vx + Math.sin(yy / 90 + i * 2 + a) * 3.2, yy);
        }
      } else {
        const vy = y + (a + off) * passo;
        g.moveTo(x - 4, vy);
        for (let xx = x; xx <= x + w; xx += w / 6) {
          g.lineTo(xx, vy + Math.sin(xx / 90 + i * 2 + a) * 3.2);
        }
      }
      g.stroke();
    }
    // nodo occasionale
    if (r() > 0.45) {
      const nx = verticale ? x + (a + 0.3 + r() * 0.4) * passo : x + r() * w;
      const ny = verticale ? y + r() * h : y + (a + 0.3 + r() * 0.4) * passo;
      for (let k = 3; k > 0; k--) {
        g.strokeStyle = `rgba(52,36,22,${0.16 + 0.1 * k})`;
        g.lineWidth = 1.6;
        ellisse(g, nx, ny, k * 3.4, k * (verticale ? 5 : 3.4)); g.stroke();
      }
      g.fillStyle = 'rgba(46,30,18,0.55)';
      ellisse(g, nx, ny, 2.6, verticale ? 4 : 2.6); g.fill();
    }
    // giunto tra assi: linea scura + filo di luce
    g.fillStyle = 'rgba(40,26,16,0.5)';
    if (verticale) g.fillRect(x + (a + 1) * passo - 1.2, y, 2.4, h);
    else g.fillRect(x, y + (a + 1) * passo - 1.2, w, 2.4);
    g.fillStyle = 'rgba(255,238,210,0.14)';
    if (verticale) g.fillRect(x + (a + 1) * passo + 1.2, y, 1.4, h);
    else g.fillRect(x, y + (a + 1) * passo + 1.2, w, 1.4);
  }
  g.restore();
}

// Testo che entra sempre: riduce il font finché sta in maxW.
function testoCheEntra(g, testo, cx, cy, maxW, px, famiglia, colore, peso = 'bold', stile = '') {
  let p = px;
  const imposta = () => { g.font = `${stile} ${peso} ${p}px ${famiglia}`.trim(); };
  imposta();
  while (p > 9 && g.measureText(testo).width > maxW) { p -= 2; imposta(); }
  g.fillStyle = colore;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(testo, cx, cy);
  return p;
}

// Riflesso leggero sul vetro: bande diagonali traslucide.
function riflessoVetro(g, x, y, w, h, forza = 0.16) {
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  const banda = (bx, bw, a) => {
    const gr = g.createLinearGradient(bx, y, bx + bw, y);
    gr.addColorStop(0, 'rgba(235,244,248,0)');
    gr.addColorStop(0.5, `rgba(235,244,248,${a})`);
    gr.addColorStop(1, 'rgba(235,244,248,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(bx, y + h); g.lineTo(bx + h * 0.42, y);
    g.lineTo(bx + h * 0.42 + bw, y); g.lineTo(bx + bw, y + h);
    g.closePath(); g.fill();
  };
  banda(x + w * 0.08, w * 0.34, forza);
  banda(x + w * 0.52, w * 0.13, forza * 0.7);
  // velo azzurrino generale in alto
  g.fillStyle = gradV(g, y, y + h * 0.5, 'rgba(200,220,232,0.14)', 'rgba(200,220,232,0)');
  g.fillRect(x, y, w, h * 0.5);
  g.restore();
}

// Scaffale di legno con ombra sotto.
function scaffale(g, x, y, w, spessore = 10, col = '#7a5a3c') {
  pannello(g, x, y, w, spessore, chiaro(col, 0.18), scuro(col, 0.22), 2);
  g.fillStyle = gradV(g, y + spessore, y + spessore + 16, 'rgba(40,28,18,0.3)', 'rgba(40,28,18,0)');
  g.fillRect(x + 4, y + spessore, w - 8, 16);
}

// ------------------------------------------------------------ merce
// Ogni funzione disegna dentro il rettangolo vetrina (x,y,w,h), già clippato.

function pagnotta(g, x, y, w, h, r) {
  const gr = g.createRadialGradient(x + w * 0.38, y + h * 0.3, 2, x + w / 2, y + h / 2, w * 0.62);
  gr.addColorStop(0, '#e8b877'); gr.addColorStop(0.65, '#c98d4e'); gr.addColorStop(1, '#9c652f');
  g.fillStyle = gr;
  ellisse(g, x + w / 2, y + h / 2, w / 2, h / 2); g.fill();
  g.strokeStyle = 'rgba(250,232,196,0.75)';
  g.lineWidth = Math.max(2, h * 0.09); g.lineCap = 'round';
  const tagli = 3;
  for (let i = 0; i < tagli; i++) {
    const tx = x + w * (0.3 + i * 0.2);
    g.beginPath();
    g.moveTo(tx - w * 0.05, y + h * 0.34);
    g.quadraticCurveTo(tx, y + h * 0.2, tx + w * 0.06, y + h * 0.36);
    g.stroke();
  }
  void r;
}
function cornetto(g, x, y, w, h) {
  g.save();
  g.translate(x + w / 2, y + h / 2);
  for (let i = -2; i <= 2; i++) {
    const t = Math.abs(i) / 2;
    const gr = g.createRadialGradient(-4, -6, 2, 0, 0, w * 0.3);
    gr.addColorStop(0, '#eebd7d'); gr.addColorStop(1, '#a56c33');
    g.fillStyle = gr;
    ellisse(g, i * w * 0.17, Math.abs(i) * h * 0.1, w * (0.19 - t * 0.07), h * (0.42 - t * 0.16));
    g.fill();
  }
  g.restore();
}
function bottiglia(g, x, y, w, h, col, tappo = '#8a6a3a') {
  // corpo + collo + spalla, riflesso verticale
  const gr = g.createLinearGradient(x, y, x + w, y);
  gr.addColorStop(0, scuro(col, 0.35)); gr.addColorStop(0.35, chiaro(col, 0.3));
  gr.addColorStop(0.6, col); gr.addColorStop(1, scuro(col, 0.4));
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(x + w * 0.08, y + h);
  g.lineTo(x + w * 0.08, y + h * 0.34);
  g.quadraticCurveTo(x + w * 0.08, y + h * 0.2, x + w * 0.38, y + h * 0.16);
  g.lineTo(x + w * 0.38, y + h * 0.04);
  g.lineTo(x + w * 0.62, y + h * 0.04);
  g.lineTo(x + w * 0.62, y + h * 0.16);
  g.quadraticCurveTo(x + w * 0.92, y + h * 0.2, x + w * 0.92, y + h * 0.34);
  g.lineTo(x + w * 0.92, y + h);
  g.closePath(); g.fill();
  g.fillStyle = tappo;
  g.fillRect(x + w * 0.36, y, w * 0.28, h * 0.055);
  // etichetta crema
  pannello(g, x + w * 0.2, y + h * 0.52, w * 0.6, h * 0.3, '#f2e7cf', '#e2d2ae', 2);
  g.fillStyle = 'rgba(120,90,60,0.5)';
  g.fillRect(x + w * 0.3, y + h * 0.6, w * 0.4, 2.4);
  g.fillRect(x + w * 0.34, y + h * 0.68, w * 0.32, 2.4);
}
function barattolo(g, x, y, w, h, col, coperchio = '#9a8a72') {
  const gr = g.createLinearGradient(x, y, x + w, y);
  gr.addColorStop(0, scuro(col, 0.3)); gr.addColorStop(0.4, chiaro(col, 0.28)); gr.addColorStop(1, scuro(col, 0.35));
  rr(g, x, y + h * 0.1, w, h * 0.9, w * 0.16);
  g.fillStyle = gr; g.fill();
  pannello(g, x - 1, y, w + 2, h * 0.13, chiaro(coperchio, 0.2), scuro(coperchio, 0.25), 3);
  pannello(g, x + w * 0.14, y + h * 0.42, w * 0.72, h * 0.34, '#f4ecd8', '#e6d8b8', 2);
  g.fillStyle = 'rgba(120,90,60,0.45)';
  g.fillRect(x + w * 0.26, y + h * 0.52, w * 0.48, 2.2);
  g.fillRect(x + w * 0.32, y + h * 0.62, w * 0.36, 2.2);
}
function scatola(g, x, y, w, h, col) {
  pannello(g, x, y, w, h, chiaro(col, 0.16), scuro(col, 0.14), 2);
  g.fillStyle = 'rgba(255,250,238,0.85)';
  g.fillRect(x + w * 0.12, y + h * 0.16, w * 0.76, h * 0.34);
  g.fillStyle = rgba(col.startsWith('#') ? col : '#8a6a4a', 0.8);
  g.fillRect(x + w * 0.2, y + h * 0.24, w * 0.6, 3);
  g.fillRect(x + w * 0.26, y + h * 0.36, w * 0.48, 3);
  cerchio(g, x + w / 2, y + h * 0.74, Math.min(w, h) * 0.14);
  g.fillStyle = 'rgba(255,250,238,0.7)'; g.fill();
}
function frutto(g, x, y, r, col) {
  const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.15, x, y, r * 1.05);
  gr.addColorStop(0, chiaro(col, 0.45)); gr.addColorStop(0.6, col); gr.addColorStop(1, scuro(col, 0.32));
  g.fillStyle = gr;
  cerchio(g, x, y, r); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.35)';
  ellisse(g, x - r * 0.36, y - r * 0.42, r * 0.28, r * 0.16); g.fill();
}
function cassetta(g, x, y, w, h, colLegno = '#a97e52') {
  pannello(g, x, y, w, h, chiaro(colLegno, 0.1), scuro(colLegno, 0.2), 3);
  g.fillStyle = 'rgba(70,48,28,0.4)';
  for (let i = 1; i < 3; i++) g.fillRect(x + 3, y + (h / 3) * i - 1.4, w - 6, 2.8);
  g.fillStyle = 'rgba(255,238,205,0.18)';
  g.fillRect(x, y, w, 3);
  pannello(g, x - 3, y - 4, w + 6, 9, chiaro(colLegno, 0.22), scuro(colLegno, 0.12), 3);
}
function pilaFrutta(g, x, yBase, w, col, r) {
  // piramide di frutti sopra una cassetta (yBase = bordo superiore cassetta)
  const rad = w / 9;
  const righe = [7, 5, 3];
  righe.forEach((n, ri) => {
    for (let i = 0; i < n; i++) {
      const fx = x + w / 2 + (i - (n - 1) / 2) * rad * 1.72 + (r() - 0.5) * 4;
      const fy = yBase - rad * 0.7 - ri * rad * 1.45;
      frutto(g, fx, fy, rad * (0.92 + r() * 0.14), col);
    }
  });
}
function fiore(g, x, y, r, colPetalo, colCentro = '#e3b34e') {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const px = x + Math.cos(a) * r * 0.62, py = y + Math.sin(a) * r * 0.62;
    const gr = g.createRadialGradient(px, py, 1, px, py, r * 0.62);
    gr.addColorStop(0, chiaro(colPetalo, 0.35)); gr.addColorStop(1, scuro(colPetalo, 0.12));
    g.fillStyle = gr;
    ellisse(g, px, py, r * 0.55, r * 0.42); g.fill();
  }
  frutto(g, x, y, r * 0.42, colCentro);
}
function foglia(g, x, y, l, ang, col = '#5d7d4a') {
  g.save();
  g.translate(x, y); g.rotate(ang);
  const gr = g.createLinearGradient(0, 0, l, 0);
  gr.addColorStop(0, scuro(col, 0.2)); gr.addColorStop(1, chiaro(col, 0.25));
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(l * 0.5, -l * 0.34, l, 0);
  g.quadraticCurveTo(l * 0.5, l * 0.3, 0, 0);
  g.fill();
  g.strokeStyle = 'rgba(40,60,32,0.4)'; g.lineWidth = 1.4;
  g.beginPath(); g.moveTo(2, 0); g.lineTo(l - 3, 0); g.stroke();
  g.restore();
}
function vasoFiori(g, x, yBase, w, h, colVaso, colFiore, r) {
  // steli + foglie + fiori, poi vaso (yBase = base del vaso)
  const cx = x + w / 2, topVaso = yBase - h * 0.34;
  g.strokeStyle = 'rgba(74,104,58,0.85)'; g.lineWidth = 3; g.lineCap = 'round';
  const n = 7;
  for (let i = 0; i < n; i++) {
    const fx = cx + (i - (n - 1) / 2) * w * 0.16 + (r() - 0.5) * 8;
    const fy = yBase - h * (0.78 + r() * 0.2);
    g.beginPath(); g.moveTo(cx, topVaso + 4);
    g.quadraticCurveTo(cx + (fx - cx) * 0.3, (topVaso + fy) / 2, fx, fy);
    g.stroke();
    foglia(g, cx + (fx - cx) * 0.55, (topVaso + fy) / 2 + 8, w * 0.3, fx < cx ? 2.6 : 0.5);
    fiore(g, fx, fy, w * (0.13 + r() * 0.04), colFiore);
  }
  // vaso troncoconico con bordo
  const gr = g.createLinearGradient(x, yBase, x + w, yBase);
  gr.addColorStop(0, scuro(colVaso, 0.3)); gr.addColorStop(0.4, chiaro(colVaso, 0.22)); gr.addColorStop(1, scuro(colVaso, 0.38));
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(x + w * 0.14, topVaso);
  g.lineTo(x + w * 0.86, topVaso);
  g.lineTo(x + w * 0.74, yBase);
  g.lineTo(x + w * 0.26, yBase);
  g.closePath(); g.fill();
  pannello(g, x + w * 0.08, topVaso - h * 0.055, w * 0.84, h * 0.07, chiaro(colVaso, 0.25), scuro(colVaso, 0.15), 3);
}
function libro(g, x, yBase, w, h, col) {
  pannello(g, x, yBase - h, w, h, chiaro(col, 0.14), scuro(col, 0.2), 2);
  g.fillStyle = 'rgba(240,226,196,0.85)';
  g.fillRect(x + 2.5, yBase - h + 7, w - 5, 2.6);
  g.fillRect(x + 2.5, yBase - 12, w - 5, 2.6);
  g.fillStyle = 'rgba(240,226,196,0.55)';
  const righe = 2 + Math.floor(h / 46);
  for (let i = 0; i < righe; i++) g.fillRect(x + w * 0.28, yBase - h + 20 + i * 11, w * 0.44, 2.4);
}
function tazzina(g, x, y, s) {
  // piattino + tazza con caffè
  g.fillStyle = 'rgba(60,44,30,0.25)';
  ellisse(g, x, y + s * 0.52, s * 0.72, s * 0.14); g.fill();
  pannello(g, x - s * 0.66, y + s * 0.4, s * 1.32, s * 0.12, '#f6f0e2', '#cfc2a8', s * 0.06);
  const gr = g.createLinearGradient(x - s / 2, y, x + s / 2, y);
  gr.addColorStop(0, '#ddd2bc'); gr.addColorStop(0.4, '#fdfaf2'); gr.addColorStop(1, '#c9bb9e');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(x - s * 0.5, y - s * 0.28);
  g.quadraticCurveTo(x - s * 0.44, y + s * 0.34, x - s * 0.2, y + s * 0.4);
  g.lineTo(x + s * 0.2, y + s * 0.4);
  g.quadraticCurveTo(x + s * 0.44, y + s * 0.34, x + s * 0.5, y - s * 0.28);
  g.closePath(); g.fill();
  g.strokeStyle = '#e8dfca'; g.lineWidth = s * 0.11;
  g.beginPath(); g.arc(x + s * 0.56, y, s * 0.2, -1.2, 1.2); g.stroke();
  g.fillStyle = '#5a3a26';
  ellisse(g, x, y - s * 0.28, s * 0.46, s * 0.11); g.fill();
  g.fillStyle = 'rgba(214,178,130,0.8)';
  ellisse(g, x - s * 0.08, y - s * 0.29, s * 0.2, s * 0.05); g.fill();
}
function lampadaSospesa(g, x, yTop, yLamp, r) {
  g.strokeStyle = 'rgba(50,40,30,0.75)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(x, yTop); g.lineTo(x, yLamp); g.stroke();
  alone(g, x, yLamp + r * 0.7, r * 3.4, 0.4);
  const gr = g.createLinearGradient(x - r, yLamp, x + r, yLamp);
  gr.addColorStop(0, '#4c4438'); gr.addColorStop(0.45, '#7d7260'); gr.addColorStop(1, '#3c352c');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(x - r, yLamp + r * 0.75);
  g.quadraticCurveTo(x - r * 0.55, yLamp - r * 0.5, x, yLamp - r * 0.55);
  g.quadraticCurveTo(x + r * 0.55, yLamp - r * 0.5, x + r, yLamp + r * 0.75);
  g.closePath(); g.fill();
  const gb = g.createRadialGradient(x, yLamp + r * 0.72, 1, x, yLamp + r * 0.72, r * 0.5);
  gb.addColorStop(0, '#fff3d0'); gb.addColorStop(1, 'rgba(255,205,120,0.15)');
  g.fillStyle = gb;
  ellisse(g, x, yLamp + r * 0.74, r * 0.62, r * 0.2); g.fill();
}

// Interni: (g, x, y, w, h, r) rettangolo della vetrina, pavimento in basso.
function pavimento(g, x, y, w, h, col = '#8a6a4e') {
  const yP = y + h * 0.84;
  g.fillStyle = gradV(g, yP, y + h, chiaro(col, 0.05), scuro(col, 0.3));
  g.fillRect(x, yP, w, h * 0.16);
  g.strokeStyle = 'rgba(60,42,26,0.35)'; g.lineWidth = 2;
  for (let i = 0; i <= 6; i++) {
    g.beginPath();
    g.moveTo(x + (w / 6) * i, y + h);
    g.lineTo(x + w / 2 + ((w / 6) * i - w / 2) * 0.72, yP);
    g.stroke();
  }
  return yP;
}
function bancone(g, x, yBase, w, h, colFronte, colTop = '#e8dcc2') {
  ombra(g, x + w / 2, yBase + 6, w * 0.52, 14, 0.3);
  pannello(g, x, yBase - h, w, h, chiaro(colFronte, 0.08), scuro(colFronte, 0.28), 4);
  // pannelli frontali incassati
  const n = Math.max(2, Math.round(w / 130));
  for (let i = 0; i < n; i++) {
    const px = x + 14 + i * ((w - 28) / n);
    rr(g, px, yBase - h + 16, (w - 28) / n - 12, h - 32, 4);
    g.strokeStyle = 'rgba(255,240,214,0.22)'; g.lineWidth = 2.4; g.stroke();
    rr(g, px + 3, yBase - h + 19, (w - 28) / n - 18, h - 38, 3);
    g.strokeStyle = 'rgba(40,28,18,0.3)'; g.stroke();
  }
  pannello(g, x - 8, yBase - h - 12, w + 16, 15, chiaro(colTop, 0.15), scuro(colTop, 0.18), 4);
  return yBase - h - 12; // piano del bancone
}

const INTERNI = {
  forno(g, x, y, w, h, r) {
    const yP = pavimento(g, x, y, w, h, '#9a7a56');
    // scaffali con pane
    for (let s = 0; s < 3; s++) {
      const sy = y + h * (0.3 + s * 0.17);
      scaffale(g, x + w * 0.06, sy, w * 0.88, 11, '#8a6544');
      const n = 5;
      for (let i = 0; i < n; i++) {
        const bw = w * 0.145, bx = x + w * 0.08 + i * w * 0.172;
        if ((i + s) % 4 === 3) cornetto(g, bx, sy - h * 0.075, bw, h * 0.075);
        else pagnotta(g, bx, sy - h * 0.085, bw, h * 0.085, r);
      }
    }
    // bancone con vetrinetta di cornetti
    const top = bancone(g, x + w * 0.1, yP + 8, w * 0.8, h * 0.17, '#7d5a3a');
    pannello(g, x + w * 0.16, top - h * 0.11, w * 0.68, h * 0.11, 'rgba(230,240,244,0.35)', 'rgba(200,218,228,0.3)', 6);
    for (let i = 0; i < 4; i++) cornetto(g, x + w * (0.2 + i * 0.16), top - h * 0.085, w * 0.13, h * 0.07);
    riflessoVetro(g, x + w * 0.16, top - h * 0.11, w * 0.68, h * 0.11, 0.22);
    lampadaSospesa(g, x + w * 0.5, y, y + h * 0.1, 30);
  },
  bar(g, x, y, w, h, r) {
    const yP = pavimento(g, x, y, w, h, '#6e5540');
    // mensole bottiglie sul fondo
    const cols = ['#7d9b76', '#a35d43', '#c29a4b', '#5d7d99', '#8a4a56', '#6b7f5e'];
    for (let s = 0; s < 2; s++) {
      const sy = y + h * (0.3 + s * 0.19);
      scaffale(g, x + w * 0.08, sy, w * 0.84, 9, '#5d4630');
      for (let i = 0; i < 9; i++) {
        bottiglia(g, x + w * (0.11 + i * 0.09), sy - h * 0.15, w * 0.055, h * 0.15, cols[(i + s * 3) % cols.length]);
      }
    }
    // bancone + macchina espresso + tazzine
    const top = bancone(g, x + w * 0.08, yP + 8, w * 0.62, h * 0.19, '#4e3b2a', '#d9c8a4');
    const mx = x + w * 0.14, mw = w * 0.3, mh = h * 0.15;
    pannello(g, mx, top - mh, mw, mh, '#b9bcc0', '#6f747c', 7);
    pannello(g, mx + mw * 0.08, top - mh * 0.62, mw * 0.84, mh * 0.3, '#8f959e', '#565c64', 4);
    g.fillStyle = '#3c4046';
    cerchio(g, mx + mw * 0.3, top - mh * 0.47, 7); g.fill();
    cerchio(g, mx + mw * 0.7, top - mh * 0.47, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.5)';
    g.fillRect(mx + mw * 0.1, top - mh + 6, mw * 0.2, 5);
    tazzina(g, x + w * 0.52, top - 16, 34);
    tazzina(g, x + w * 0.62, top - 14, 30);
    // tavolino rotondo con sedie a destra
    const tx = x + w * 0.85, ty = yP - h * 0.13;
    ombra(g, tx, yP + 4, w * 0.13, 12, 0.3);
    g.strokeStyle = 'rgba(70,52,36,0.9)'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(tx, ty + 8); g.lineTo(tx, yP); g.stroke();
    g.beginPath(); g.moveTo(tx - 26, yP); g.lineTo(tx + 26, yP); g.stroke();
    pannello(g, tx - w * 0.1, ty - 8, w * 0.2, 13, '#f2ead8', '#cbb894', 6);
    tazzina(g, tx - 14, ty - 24, 26);
    // sedia
    g.strokeStyle = 'rgba(96,68,44,0.95)'; g.lineWidth = 6;
    g.beginPath();
    g.moveTo(tx + w * 0.13, ty - h * 0.1); g.lineTo(tx + w * 0.13, yP - h * 0.055);
    g.lineTo(tx + w * 0.2, yP - h * 0.055); g.lineTo(tx + w * 0.2, yP);
    g.moveTo(tx + w * 0.13, yP - h * 0.055); g.lineTo(tx + w * 0.13, yP);
    g.stroke();
    lampadaSospesa(g, x + w * 0.3, y, y + h * 0.09, 27);
    lampadaSospesa(g, x + w * 0.72, y, y + h * 0.09, 27);
    void r;
  },
  alimentari(g, x, y, w, h, r) {
    const yP = pavimento(g, x, y, w, h, '#8a7256');
    const cols = ['#b06a4e', '#7d9271', '#c29a4b', '#5d7d99', '#a35d43', '#8a7a5a', '#6b8a7d'];
    for (let s = 0; s < 3; s++) {
      const sy = y + h * (0.3 + s * 0.18);
      scaffale(g, x + w * 0.05, sy, w * 0.9, 10, '#7a5c3e');
      let cx = x + w * 0.07;
      while (cx < x + w * 0.88) {
        const kind = r();
        if (kind < 0.42) {
          const bw = w * 0.062;
          barattolo(g, cx, sy - h * 0.115, bw, h * 0.115, cols[Math.floor(r() * cols.length)]);
          cx += bw + 7;
        } else if (kind < 0.78) {
          const bw = w * 0.085;
          scatola(g, cx, sy - h * 0.125, bw, h * 0.125, cols[Math.floor(r() * cols.length)]);
          cx += bw + 7;
        } else {
          const bw = w * 0.05;
          bottiglia(g, cx, sy - h * 0.14, bw, h * 0.14, cols[Math.floor(r() * cols.length)]);
          cx += bw + 9;
        }
      }
    }
    // salami appesi a sinistra, cassette in basso
    for (let i = 0; i < 3; i++) {
      const sx = x + w * (0.12 + i * 0.09);
      g.strokeStyle = 'rgba(90,70,50,0.8)'; g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(sx, y + h * 0.06); g.lineTo(sx, y + h * 0.13); g.stroke();
      const gr = g.createLinearGradient(sx - 13, 0, sx + 13, 0);
      gr.addColorStop(0, '#7d4636'); gr.addColorStop(0.45, '#a8684e'); gr.addColorStop(1, '#6e3c2e');
      g.fillStyle = gr;
      rr(g, sx - 13, y + h * 0.13, 26, h * 0.13, 13); g.fill();
      grana(g, sx - 13, y + h * 0.13, 26, h * 0.13, 40 + i, 26, 0.16, true);
    }
    for (let i = 0; i < 3; i++) {
      const cx = x + w * (0.12 + i * 0.27), cw = w * 0.24;
      cassetta(g, cx, yP - h * 0.075, cw, h * 0.075);
      pilaFrutta(g, cx + 4, yP - h * 0.075, cw - 8, ['#c98a3e', '#a84a3e', '#7d9271'][i], r);
    }
    lampadaSospesa(g, x + w * 0.68, y, y + h * 0.09, 27);
  },
  frutta_verdura(g, x, y, w, h, r) {
    const yP = pavimento(g, x, y, w, h, '#7d6a52');
    // banco inclinato con cassette su due file
    const file = [
      { yb: y + h * 0.42, cols: ['#d98a3e', '#b8433a', '#e3c34e'] },
      { yb: y + h * 0.68, cols: ['#7d9b4e', '#c96a7d', '#8a5d8f'] },
    ];
    file.forEach((fila, fi) => {
      pannello(g, x + w * 0.04, fila.yb, w * 0.92, 12, '#8a6544', '#5f4430', 3);
      for (let i = 0; i < 3; i++) {
        const cx = x + w * (0.07 + i * 0.31), cw = w * 0.28;
        pilaFrutta(g, cx + 4, fila.yb - h * 0.055, cw - 8, fila.cols[i], r);
        cassetta(g, cx, fila.yb - h * 0.055, cw, h * 0.055);
      }
      void fi;
    });
    // verdure a foglia in basso + bilancia
    for (let i = 0; i < 5; i++) {
      const cx = x + w * (0.12 + i * 0.13);
      for (let k = 0; k < 6; k++) {
        foglia(g, cx, yP - h * 0.05, 44, -0.4 - k * 0.42, k % 2 ? '#6b8f52' : '#86a862');
      }
    }
    const bx = x + w * 0.84, by = yP;
    pannello(g, bx - 34, by - h * 0.1, 68, h * 0.1, '#a8adb4', '#6f747c', 6);
    g.strokeStyle = '#565c64'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(bx, by - h * 0.1); g.lineTo(bx, by - h * 0.24); g.stroke();
    pannello(g, bx - 46, by - h * 0.27, 92, 12, '#c9ccd2', '#8f959e', 5);
    frutto(g, bx - 16, by - h * 0.29, 17, '#d98a3e');
    frutto(g, bx + 14, by - h * 0.29, 16, '#b8433a');
    lampadaSospesa(g, x + w * 0.32, y, y + h * 0.09, 27);
    lampadaSospesa(g, x + w * 0.68, y, y + h * 0.09, 27);
  },
  farmacia(g, x, y, w, h, r) {
    const yP = pavimento(g, x, y, w, h, '#9aa39c');
    // croce verde luminosa generica
    const cx = x + w * 0.5, cy = y + h * 0.18, s = h * 0.115;
    alone(g, cx, cy, s * 2.6, 0.3);
    g.save();
    g.shadowColor = 'rgba(70,160,90,0.55)'; g.shadowBlur = 26;
    g.fillStyle = '#4e9a5e';
    rr(g, cx - s * 0.34, cy - s, s * 0.68, s * 2, 8); g.fill();
    rr(g, cx - s, cy - s * 0.34, s * 2, s * 0.68, 8); g.fill();
    g.restore();
    g.fillStyle = 'rgba(255,255,255,0.28)';
    rr(g, cx - s * 0.34, cy - s, s * 0.3, s * 2, 8); g.fill();
    // scaffali bianchi ordinati
    const cols = ['#dfe8e2', '#cfe0d4', '#e8e2d2', '#d4e2ea', '#e6d8da'];
    for (let sIdx = 0; sIdx < 2; sIdx++) {
      const sy = y + h * (0.47 + sIdx * 0.18);
      scaffale(g, x + w * 0.07, sy, w * 0.86, 9, '#b9c2ba');
      let cx2 = x + w * 0.09;
      while (cx2 < x + w * 0.87) {
        if (r() < 0.5) {
          const bw = w * 0.045;
          barattolo(g, cx2, sy - h * 0.105, bw, h * 0.105, cols[Math.floor(r() * cols.length)], '#7d9b84');
          cx2 += bw + 8;
        } else {
          const bw = w * 0.07;
          scatola(g, cx2, sy - h * 0.115, bw, h * 0.115, cols[Math.floor(r() * cols.length)]);
          cx2 += bw + 8;
        }
      }
    }
    const top = bancone(g, x + w * 0.14, yP + 8, w * 0.72, h * 0.15, '#dfe6de', '#f4f6f0');
    barattolo(g, x + w * 0.3, top - h * 0.1, w * 0.05, h * 0.1, '#cfe0d4', '#7d9b84');
    scatola(g, x + w * 0.58, top - h * 0.1, w * 0.09, h * 0.1, '#e8e2d2');
  },
  fioraio(g, x, y, w, h, r) {
    const yP = pavimento(g, x, y, w, h, '#7d7264');
    // mensola alta con vasi piccoli
    scaffale(g, x + w * 0.06, y + h * 0.34, w * 0.88, 10, '#6e5a44');
    const colsF = ['#c96a7d', '#e3b34e', '#b45d8f', '#d97d4e', '#e8e2f0'];
    for (let i = 0; i < 5; i++) {
      vasoFiori(g, x + w * (0.09 + i * 0.175), y + h * 0.34, w * 0.13, h * 0.26, ['#b06a4e', '#7d9271', '#5d7d99', '#c9a86a', '#a35d6e'][i], colsF[i], r);
    }
    // secchi a terra con mazzi grandi
    for (let i = 0; i < 4; i++) {
      const bx = x + w * (0.08 + i * 0.23), bw = w * 0.17;
      vasoFiori(g, bx, yP + 6, bw, h * 0.42, ['#8f959e', '#a97e52', '#7d8a94', '#b06a4e'][i], colsF[(i + 2) % colsF.length], r);
    }
    // pianta pendente dall'alto
    g.strokeStyle = 'rgba(74,104,58,0.8)'; g.lineWidth = 2.6;
    for (let i = 0; i < 5; i++) {
      const sx = x + w * (0.82 + (i - 2) * 0.035);
      g.beginPath(); g.moveTo(sx, y);
      g.quadraticCurveTo(sx + (i - 2) * 14, y + h * 0.12, sx + (i - 2) * 20, y + h * (0.16 + (i % 3) * 0.035));
      g.stroke();
      for (let k = 0; k < 4; k++) {
        foglia(g, sx + (i - 2) * 8, y + h * (0.05 + k * 0.045), 30, k % 2 ? 0.5 : 2.5);
      }
    }
    lampadaSospesa(g, x + w * 0.3, y, y + h * 0.08, 25);
  },
  ferramenta(g, x, y, w, h, r) {
    const yP = pavimento(g, x, y, w, h, '#6e6252');
    // pannello forato sul fondo
    pannello(g, x + w * 0.05, y + h * 0.08, w * 0.9, h * 0.52, '#9a8468', '#7d6a52', 5);
    g.fillStyle = 'rgba(60,46,32,0.4)';
    for (let ix = 0; ix < 22; ix++) for (let iy = 0; iy < 9; iy++) {
      cerchio(g, x + w * 0.08 + ix * w * 0.04, y + h * 0.12 + iy * h * 0.055, 2.4); g.fill();
    }
    const metallo = '#8f959e', metalloScuro = '#5c626a';
    // martello
    const attrezzo = (cx, cy, s, tipo) => {
      g.save(); g.translate(cx, cy); g.scale(s, s);
      ombra(g, 6, 52, 34, 9, 0.22);
      if (tipo === 'martello') {
        pannello(g, -6, -8, 12, 62, '#c49a68', '#8a6544', 5);
        pannello(g, -30, -30, 62, 24, chiaro(metallo, 0.2), metalloScuro, 5);
        pannello(g, 22, -30, 12, 24, '#c9ccd2', '#7d838c', 4);
      } else if (tipo === 'chiave') {
        g.strokeStyle = metallo; g.lineWidth = 13; g.lineCap = 'round';
        g.beginPath(); g.moveTo(0, 52); g.lineTo(0, -18); g.stroke();
        g.strokeStyle = chiaro(metallo, 0.15); g.lineWidth = 15;
        g.beginPath(); g.arc(0, -30, 17, 0.7, Math.PI * 2 - 0.7); g.stroke();
        g.strokeStyle = metalloScuro; g.lineWidth = 4;
        g.beginPath(); g.moveTo(-4, 50); g.lineTo(-4, -14); g.stroke();
      } else if (tipo === 'sega') {
        g.fillStyle = gradV(g, -26, 6, '#c9ccd2', '#8f959e');
        g.beginPath();
        g.moveTo(-52, -22); g.lineTo(30, -22); g.lineTo(30, 2);
        for (let tx = 30; tx > -52; tx -= 8) { g.lineTo(tx - 4, 8); g.lineTo(tx - 8, 2); }
        g.closePath(); g.fill();
        pannello(g, 30, -30, 26, 44, '#a35d43', '#74402c', 7);
        rr(g, 38, -18, 12, 22, 6);
        g.fillStyle = 'rgba(90,72,52,0.9)'; g.fill();
      } else if (tipo === 'cacciavite') {
        pannello(g, -8, -38, 16, 40, '#b8433a', '#7d2e28', 7);
        g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(-5, -34, 4, 32);
        pannello(g, -3.4, 2, 6.8, 44, '#c9ccd2', '#7d838c', 2);
      } else if (tipo === 'pinza') {
        g.strokeStyle = metallo; g.lineWidth = 11; g.lineCap = 'round';
        g.beginPath(); g.moveTo(-14, 52); g.quadraticCurveTo(-4, 8, -8, -34); g.stroke();
        g.beginPath(); g.moveTo(16, 52); g.quadraticCurveTo(6, 8, 10, -34); g.stroke();
        g.strokeStyle = '#b8433a'; g.lineWidth = 13;
        g.beginPath(); g.moveTo(-14, 52); g.lineTo(-10, 24); g.stroke();
        g.beginPath(); g.moveTo(16, 52); g.lineTo(12, 24); g.stroke();
        cerchio(g, 1, -2, 7); g.fillStyle = metalloScuro; g.fill();
      } else if (tipo === 'metro') {
        pannello(g, -26, -26, 52, 52, '#e3c34e', '#b8942e', 12);
        cerchio(g, 0, 0, 15); g.fillStyle = '#f4ecd8'; g.fill();
        cerchio(g, 0, 0, 15); g.strokeStyle = 'rgba(90,72,40,0.6)'; g.lineWidth = 3; g.stroke();
        g.fillStyle = '#8a6a2e'; g.fillRect(18, 8, 22, 9);
      }
      g.restore();
    };
    const tipi = ['martello', 'chiave', 'sega', 'cacciavite', 'pinza', 'metro', 'martello', 'chiave'];
    tipi.forEach((t, i) => {
      attrezzo(x + w * (0.14 + (i % 4) * 0.24), y + h * (0.23 + Math.floor(i / 4) * 0.27), 1.3, t);
    });
    // rotoli di corda e scatole in basso
    for (let i = 0; i < 3; i++) {
      const cx = x + w * (0.16 + i * 0.17), cy = yP - h * 0.07;
      for (let k = 3; k > 0; k--) {
        g.strokeStyle = k % 2 ? '#b89468' : '#9a7a52'; g.lineWidth = 9;
        cerchio(g, cx, cy, k * 13); g.stroke();
      }
    }
    scatola(g, x + w * 0.68, yP - h * 0.14, w * 0.13, h * 0.14, '#7d8a94');
    scatola(g, x + w * 0.82, yP - h * 0.11, w * 0.12, h * 0.11, '#a35d43');
    lampadaSospesa(g, x + w * 0.5, y, y + h * 0.07, 24);
    void r;
  },
  barbiere(g, x, y, w, h, r) {
    // pavimento a scacchi
    const yP = y + h * 0.84;
    const sq = w / 9;
    for (let ix = 0; ix < 9; ix++) for (let iy = 0; iy < 2; iy++) {
      g.fillStyle = (ix + iy) % 2 ? '#4c4a48' : '#e6dfd0';
      g.fillRect(x + ix * sq, yP + iy * h * 0.08, sq, h * 0.08);
    }
    g.fillStyle = gradV(g, yP, y + h, 'rgba(60,44,30,0)', 'rgba(60,44,30,0.3)');
    g.fillRect(x, yP, w, h * 0.16);
    // specchio grande con cornice legno
    const mx = x + w * 0.3, my = y + h * 0.12, mw = w * 0.42, mh = h * 0.5;
    pannello(g, mx - 12, my - 12, mw + 24, mh + 24, '#7d5a3a', '#543c26', 10);
    const grS = g.createLinearGradient(mx, my, mx + mw, my + mh);
    grS.addColorStop(0, '#cfe0e4'); grS.addColorStop(0.45, '#e9e2d2'); grS.addColorStop(1, '#aebfc2');
    rr(g, mx, my, mw, mh, 6); g.fillStyle = grS; g.fill();
    riflessoVetro(g, mx, my, mw, mh, 0.3);
    // mensola con boccette sotto lo specchio
    scaffale(g, mx - 16, my + mh + 22, mw + 32, 10, '#6e4e32');
    const cols = ['#7d9b76', '#c29a4b', '#a35d43', '#5d7d99'];
    for (let i = 0; i < 5; i++) {
      bottiglia(g, mx + 8 + i * mw * 0.19, my + mh + 22 - h * 0.11, w * 0.04, h * 0.11, cols[i % 4]);
    }
    // poltrona da barbiere
    const cx = x + w * 0.5, base = yP + 10;
    ombra(g, cx, base + 4, w * 0.16, 13, 0.32);
    g.strokeStyle = '#8f959e'; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx, base - h * 0.16); g.lineTo(cx, base - 8); g.stroke();
    g.beginPath(); g.moveTo(cx - 44, base - 4); g.lineTo(cx + 44, base - 4); g.stroke();
    // schienale e seduta in pelle
    const pelle = (px, py, pw, ph, rad) => {
      rr(g, px, py, pw, ph, rad);
      const gr = g.createLinearGradient(px, py, px + pw, py);
      gr.addColorStop(0, '#6e3a30'); gr.addColorStop(0.4, '#96503e'); gr.addColorStop(1, '#5d2f26');
      g.fillStyle = gr; g.fill();
      g.fillStyle = 'rgba(255,220,190,0.22)';
      rr(g, px + pw * 0.14, py + 6, pw * 0.2, ph - 12, rad); g.fill();
    };
    pelle(cx - w * 0.11, base - h * 0.5, w * 0.22, h * 0.3, 22);
    pelle(cx - w * 0.13, base - h * 0.22, w * 0.26, h * 0.06, 12);
    // braccioli + poggiapiedi
    g.strokeStyle = '#7d838c'; g.lineWidth = 8;
    g.beginPath(); g.moveTo(cx - w * 0.13, base - h * 0.26); g.lineTo(cx - w * 0.13, base - h * 0.18); g.stroke();
    g.beginPath(); g.moveTo(cx + w * 0.13, base - h * 0.26); g.lineTo(cx + w * 0.13, base - h * 0.18); g.stroke();
    pannello(g, cx - w * 0.14, base - h * 0.28, w * 0.09, 11, '#96503e', '#5d2f26', 5);
    pannello(g, cx + w * 0.05, base - h * 0.28, w * 0.09, 11, '#96503e', '#5d2f26', 5);
    pannello(g, cx - w * 0.09, base - h * 0.045, w * 0.18, 10, '#b9bcc0', '#6f747c', 4);
    // palo a spirale
    const px = x + w * 0.86, pw2 = w * 0.075, py = y + h * 0.16, ph2 = h * 0.52;
    ombra(g, px + pw2 / 2, py + ph2 + 26, pw2, 10, 0.25);
    g.save();
    rr(g, px, py, pw2, ph2, pw2 / 2); g.clip();
    g.fillStyle = '#f2ead8'; g.fillRect(px, py, pw2, ph2);
    const strisce = ['#b8433a', '#f2ead8', '#4e6e8f', '#f2ead8'];
    for (let i = -2; i < 12; i++) {
      g.fillStyle = strisce[((i % 4) + 4) % 4];
      g.beginPath();
      g.moveTo(px - 6, py + i * ph2 / 9);
      g.lineTo(px + pw2 + 6, py + i * ph2 / 9 - pw2 * 0.9);
      g.lineTo(px + pw2 + 6, py + (i + 1) * ph2 / 9 - pw2 * 0.9);
      g.lineTo(px - 6, py + (i + 1) * ph2 / 9);
      g.closePath(); g.fill();
    }
    const grC = g.createLinearGradient(px, py, px + pw2, py);
    grC.addColorStop(0, 'rgba(60,44,30,0.35)'); grC.addColorStop(0.35, 'rgba(255,255,255,0.4)');
    grC.addColorStop(0.65, 'rgba(255,255,255,0)'); grC.addColorStop(1, 'rgba(60,44,30,0.4)');
    g.fillStyle = grC; g.fillRect(px, py, pw2, ph2);
    g.restore();
    pannello(g, px - 5, py - 16, pw2 + 10, 18, '#c9ccd2', '#6f747c', 8);
    pannello(g, px - 5, py + ph2 - 2, pw2 + 10, 18, '#c9ccd2', '#6f747c', 8);
    g.strokeStyle = '#5c626a'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(px + pw2 / 2, py + ph2 + 16); g.lineTo(px + pw2 / 2, yP); g.stroke();
    lampadaSospesa(g, x + w * 0.2, y, y + h * 0.08, 24);
    void r;
  },
  libreria(g, x, y, w, h, r) {
    const yP = pavimento(g, x, y, w, h, '#6e5138');
    const cols = ['#8a4a42', '#4e6e5e', '#c29a4b', '#5d6e8f', '#7d5a72', '#a35d43', '#5d7d6e', '#8a6a3e', '#6e4a56'];
    // libreria a tutta parete
    pannello(g, x + w * 0.04, y + h * 0.06, w * 0.92, h * 0.72, '#6e4e32', '#4e3622', 5);
    for (let s = 0; s < 4; s++) {
      const sy = y + h * (0.245 + s * 0.18);
      scaffale(g, x + w * 0.06, sy, w * 0.88, 9, '#7d5a3a');
      let cx = x + w * 0.075;
      while (cx < x + w * 0.9) {
        if (r() < 0.12) { cx += w * 0.035; continue; } // vuoto
        const bw = w * (0.022 + r() * 0.02);
        const bh = h * (0.125 + r() * 0.035);
        libro(g, cx, sy, bw, bh, cols[Math.floor(r() * cols.length)]);
        cx += bw + 2.5;
      }
    }
    // pila di libri + lampada da lettura sul banco basso
    let py = yP + 6;
    for (let i = 0; i < 4; i++) {
      const bw = w * (0.24 - i * 0.02), bh = h * 0.032;
      pannello(g, x + w * 0.14 + i * 5, py - bh, bw, bh, chiaro(cols[i * 2], 0.12), scuro(cols[i * 2], 0.15), 3);
      g.fillStyle = 'rgba(244,236,216,0.9)';
      g.fillRect(x + w * 0.14 + i * 5 + bw - 9, py - bh + 3, 6, bh - 6);
      py -= bh + 1;
    }
    const lx = x + w * 0.78;
    g.strokeStyle = '#4c4438'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(lx, yP + 4); g.lineTo(lx, yP - h * 0.2); g.stroke();
    alone(g, lx, yP - h * 0.24, 90, 0.42);
    g.fillStyle = gradV(g, yP - h * 0.3, yP - h * 0.19, '#e8d9b0', '#c9a86a');
    g.beginPath();
    g.moveTo(lx - 42, yP - h * 0.19); g.lineTo(lx - 26, yP - h * 0.3);
    g.lineTo(lx + 26, yP - h * 0.3); g.lineTo(lx + 42, yP - h * 0.19);
    g.closePath(); g.fill();
  },
  abbigliamento(g, x, y, w, h, r) {
    const yP = pavimento(g, x, y, w, h, '#8a7a68');
    const cols = ['#b06a4e', '#5d7d99', '#7d9271', '#c98a94', '#c29a4b', '#6e5a72'];
    // asta con abiti appesi sul fondo
    g.strokeStyle = '#8f959e'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x + w * 0.08, y + h * 0.2); g.lineTo(x + w * 0.92, y + h * 0.2); g.stroke();
    for (let i = 0; i < 7; i++) {
      const cx = x + w * (0.14 + i * 0.12), col = cols[i % cols.length];
      g.strokeStyle = '#6f747c'; g.lineWidth = 3.4;
      g.beginPath();
      g.moveTo(cx, y + h * 0.2); g.lineTo(cx, y + h * 0.235);
      g.moveTo(cx - w * 0.045, y + h * 0.27); g.lineTo(cx, y + h * 0.235); g.lineTo(cx + w * 0.045, y + h * 0.27);
      g.stroke();
      // capo: spalle, vita, gonna/pantalone
      const gr = g.createLinearGradient(cx - w * 0.05, 0, cx + w * 0.05, 0);
      gr.addColorStop(0, scuro(col, 0.25)); gr.addColorStop(0.45, chiaro(col, 0.2)); gr.addColorStop(1, scuro(col, 0.3));
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(cx - w * 0.048, y + h * 0.27);
      g.quadraticCurveTo(cx, y + h * 0.255, cx + w * 0.048, y + h * 0.27);
      if (i % 2 === 0) { // abito
        g.quadraticCurveTo(cx + w * 0.028, y + h * 0.4, cx + w * 0.055, y + h * 0.56);
        g.quadraticCurveTo(cx, y + h * 0.585, cx - w * 0.055, y + h * 0.56);
        g.quadraticCurveTo(cx - w * 0.028, y + h * 0.4, cx - w * 0.048, y + h * 0.27);
      } else { // camicia + pantalone
        g.lineTo(cx + w * 0.04, y + h * 0.42);
        g.lineTo(cx + w * 0.032, y + h * 0.58);
        g.lineTo(cx + w * 0.008, y + h * 0.58);
        g.lineTo(cx, y + h * 0.46);
        g.lineTo(cx - w * 0.008, y + h * 0.58);
        g.lineTo(cx - w * 0.032, y + h * 0.58);
        g.lineTo(cx - w * 0.04, y + h * 0.42);
        g.closePath();
      }
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.18)';
      g.fillRect(cx - w * 0.012, y + h * 0.28, w * 0.012, h * 0.26);
    }
    // manichini in vetrina
    const manichino = (cx, colAbito, gonna) => {
      const base = yP + 6;
      ombra(g, cx, base + 3, w * 0.09, 11, 0.3);
      g.strokeStyle = '#5c626a'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(cx, base - h * 0.3); g.lineTo(cx, base - 6); g.stroke();
      g.beginPath(); g.moveTo(cx - 34, base - 4); g.lineTo(cx + 34, base - 4); g.stroke();
      // busto
      const gr = g.createLinearGradient(cx - w * 0.06, 0, cx + w * 0.06, 0);
      gr.addColorStop(0, '#cbbfa8'); gr.addColorStop(0.45, '#f0e6d2'); gr.addColorStop(1, '#b3a284');
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(cx - w * 0.055, base - h * 0.52);
      g.quadraticCurveTo(cx, base - h * 0.56, cx + w * 0.055, base - h * 0.52);
      g.quadraticCurveTo(cx + w * 0.04, base - h * 0.4, cx + w * 0.045, base - h * 0.3);
      g.lineTo(cx - w * 0.045, base - h * 0.3);
      g.quadraticCurveTo(cx - w * 0.04, base - h * 0.4, cx - w * 0.055, base - h * 0.52);
      g.fill();
      cerchio(g, cx, base - h * 0.565, 9); g.fillStyle = '#8a7a62'; g.fill();
      // abito sul busto
      const ga = g.createLinearGradient(cx - w * 0.06, 0, cx + w * 0.06, 0);
      ga.addColorStop(0, scuro(colAbito, 0.28)); ga.addColorStop(0.45, chiaro(colAbito, 0.22)); ga.addColorStop(1, scuro(colAbito, 0.32));
      g.fillStyle = ga;
      g.beginPath();
      g.moveTo(cx - w * 0.052, base - h * 0.515);
      g.quadraticCurveTo(cx, base - h * 0.49, cx + w * 0.052, base - h * 0.515);
      g.quadraticCurveTo(cx + w * 0.036, base - h * 0.42, cx + w * 0.04, base - h * 0.38);
      if (gonna) {
        g.lineTo(cx + w * 0.085, base - h * 0.14);
        g.quadraticCurveTo(cx, base - h * 0.11, cx - w * 0.085, base - h * 0.14);
        g.lineTo(cx - w * 0.04, base - h * 0.38);
      } else {
        g.lineTo(cx + w * 0.045, base - h * 0.29);
        g.lineTo(cx - w * 0.045, base - h * 0.29);
        g.lineTo(cx - w * 0.04, base - h * 0.38);
      }
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.2)';
      g.fillRect(cx - w * 0.014, base - h * 0.5, w * 0.013, h * 0.3);
    };
    manichino(x + w * 0.22, '#a35d6e', true);
    manichino(x + w * 0.52, '#4e6e8f', false);
    // pila di maglie piegate
    let py = yP + 6;
    for (let i = 0; i < 4; i++) {
      pannello(g, x + w * 0.74, py - h * 0.045, w * 0.18, h * 0.045, chiaro(cols[i], 0.15), scuro(cols[i], 0.15), 6);
      py -= h * 0.047;
    }
    lampadaSospesa(g, x + w * 0.4, y, y + h * 0.08, 25);
    void r;
  },
};

// ------------------------------------------------------------ vetrine
export const TIPI_VETRINA = [
  'forno', 'bar', 'alimentari', 'frutta_verdura', 'farmacia',
  'fioraio', 'ferramenta', 'barbiere', 'libreria', 'abbigliamento',
];
const VETRINE = {
  forno: { nome: 'Forno del Borgo', muro: '#e3cfa8', cornice: '#6e4e32', insegna: '#7d5a3a', testo: '#f7ecd4', interno: '#f0dcba' },
  bar: { nome: 'Caffè Belvedere', muro: '#d8c8ae', cornice: '#3f4a44', insegna: '#33423c', testo: '#e9d9ae', interno: '#e8d3ac' },
  alimentari: { nome: 'Alimentari Rosa', muro: '#e0d2b2', cornice: '#5d6e52', insegna: '#4e5e44', testo: '#f2ead2', interno: '#eeddba' },
  frutta_verdura: { nome: 'Frutta e Verdura', muro: '#dcc9a4', cornice: '#7d5a3a', insegna: '#6b7f4a', testo: '#f7f0d8', interno: '#f2e2bc' },
  farmacia: { nome: 'Farmacia del Ponte', muro: '#dde2da', cornice: '#5d7264', insegna: '#eef2ec', testo: '#3e6e4e', interno: '#eef0e4' },
  fioraio: { nome: 'Fiori di Campo', muro: '#e6d4c2', cornice: '#6e5a52', insegna: '#7d5a66', testo: '#f7e8e2', interno: '#f2e0cc' },
  ferramenta: { nome: 'Ferramenta Bianchi', muro: '#d2c4ac', cornice: '#4c4a46', insegna: '#5c564c', testo: '#efe4c8', interno: '#e2d2ae' },
  barbiere: { nome: 'Barbiere Salvo', muro: '#d8d2c2', cornice: '#3c4a5c', insegna: '#33475c', testo: '#f2ead8', interno: '#eee0c2' },
  libreria: { nome: 'Libreria Antica', muro: '#dccbb0', cornice: '#543c26', insegna: '#4e3622', testo: '#e9d9ae', interno: '#ecd9b2' },
  abbigliamento: { nome: 'Mode e Tessuti', muro: '#e2d6c6', cornice: '#6e5a66', insegna: '#5d4a56', testo: '#f2e6ea', interno: '#f0e0cc' },
};

function disegnaVetrina(g, w, h, dati = {}) {
  const tipo = TIPI_VETRINA.includes(dati.tipo) ? dati.tipo
    : TIPI_VETRINA.includes(dati.nome) ? dati.nome : 'forno';
  const cfg = VETRINE[tipo];
  const seme = 1000 + TIPI_VETRINA.indexOf(tipo) * 137;
  const r = rng(seme);
  const nomeNegozio = (dati.nome && dati.nome !== tipo) ? String(dati.nome) : cfg.nome;

  // muro e marciapiede
  muro(g, 0, 0, w, h * 0.875, cfg.muro, seme);
  const yMar = h * 0.875;
  g.fillStyle = gradV(g, yMar, h, '#a89a86', '#7d7264');
  g.fillRect(0, yMar, w, h - yMar);
  g.strokeStyle = 'rgba(70,60,48,0.4)'; g.lineWidth = 2.4;
  for (let i = 0; i <= 5; i++) {
    g.beginPath();
    g.moveTo((w / 5) * i, h);
    g.lineTo(w / 2 + ((w / 5) * i - w / 2) * 0.86, yMar);
    g.stroke();
  }
  g.fillStyle = 'rgba(255,246,228,0.25)'; g.fillRect(0, yMar, w, 3);
  grana(g, 0, yMar, w, h - yMar, seme + 21, 420, 0.09);

  // insegna sopra la vetrina
  const ix = w * 0.07, iy = h * 0.045, iw = w * 0.86, ih = h * 0.115;
  ombra(g, w / 2, iy + ih + 16, iw * 0.52, 20, 0.32);
  pannello(g, ix, iy, iw, ih, chiaro(cfg.insegna, 0.14), scuro(cfg.insegna, 0.2), 10);
  if (tipo === 'forno' || tipo === 'libreria' || tipo === 'frutta_verdura') {
    legno(g, ix, iy, iw, ih, cfg.insegna, seme + 5, false, 2);
    pannello(g, ix, iy, iw, ih, 'rgba(255,240,210,0.05)', 'rgba(40,26,16,0.14)', 10);
  }
  rr(g, ix + 9, iy + 9, iw - 18, ih - 18, 7);
  g.strokeStyle = rgba(cfg.testo.startsWith('#') ? cfg.testo : '#f2ead8', 0.55);
  g.lineWidth = 2.6; g.stroke();
  // piccole lampade sopra l'insegna
  for (let i = 0; i < 3; i++) {
    const lx = w * (0.25 + i * 0.25);
    alone(g, lx, iy + ih * 0.4, 66, 0.16);
    g.fillStyle = '#4c4438';
    cerchio(g, lx, iy - 8, 6); g.fill();
  }
  testoCheEntra(g, nomeNegozio, w / 2, iy + ih / 2 + 2, iw - 90, 62, SERIF, cfg.testo);

  // cornice della vetrina
  const fx = w * 0.085, fy = h * 0.19, fw = w * 0.83, fh = h * 0.685;
  ombra(g, w / 2, fy + fh + 12, fw * 0.52, 18, 0.3);
  pannello(g, fx - 14, fy - 14, fw + 28, fh + 28, chiaro(cfg.cornice, 0.16), scuro(cfg.cornice, 0.28), 8);
  if (['forno', 'libreria', 'frutta_verdura', 'fioraio', 'abbigliamento'].includes(tipo)) {
    legno(g, fx - 14, fy - 14, fw + 28, 26, cfg.cornice, seme + 9, false, 1);
    legno(g, fx - 14, fy + fh - 12, fw + 28, 26, cfg.cornice, seme + 11, false, 1);
  }
  // interno caldo
  const vx = fx + 10, vy = fy + 10, vw = fw - 20, vh = fh - 20;
  g.save();
  rr(g, vx, vy, vw, vh, 4); g.clip();
  const grIn = g.createRadialGradient(w / 2, vy + vh * 0.3, 60, w / 2, vy + vh * 0.55, vw * 0.75);
  grIn.addColorStop(0, chiaro(cfg.interno, 0.35));
  grIn.addColorStop(0.6, cfg.interno);
  grIn.addColorStop(1, scuro(cfg.interno, 0.32));
  g.fillStyle = grIn; g.fillRect(vx, vy, vw, vh);
  // porta a vetri a destra: divisione
  const portaX = vx + vw * 0.72;
  INTERNI[tipo](g, vx, vy, vw * 0.72, vh, r);
  // interno porta: luce più tenue, maniglia, cartello aperto
  g.fillStyle = 'rgba(120,96,66,0.28)';
  g.fillRect(portaX, vy, vw * 0.28, vh);
  alone(g, portaX + vw * 0.14, vy + vh * 0.3, 130, 0.3);
  // pannello basso porta
  legno(g, portaX + 8, vy + vh * 0.74, vw * 0.28 - 16, vh * 0.26 - 8, cfg.cornice, seme + 13, true, 3);
  pannello(g, portaX + 8, vy + vh * 0.74, vw * 0.28 - 16, vh * 0.26 - 8, 'rgba(255,240,210,0.06)', 'rgba(40,26,16,0.18)', 4);
  // cartellino "Aperto"
  const cax = portaX + vw * 0.14, cay = vy + vh * 0.34;
  g.strokeStyle = 'rgba(90,70,50,0.8)'; g.lineWidth = 2.4;
  g.beginPath(); g.moveTo(cax - 34, vy + 6); g.lineTo(cax - 30, cay - 26); g.stroke();
  g.beginPath(); g.moveTo(cax + 34, vy + 6); g.lineTo(cax + 30, cay - 26); g.stroke();
  ombra(g, cax, cay + 34, 66, 10, 0.25);
  pannello(g, cax - 62, cay - 28, 124, 56, '#f7f0dc', '#e2d2ae', 6);
  testoCheEntra(g, 'Aperto', cax, cay + 1, 108, 34, SERIF, '#6e5138', 'bold', 'italic');
  // maniglia
  g.strokeStyle = '#c9a86a'; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath();
  g.moveTo(portaX + 22, vy + vh * 0.5);
  g.lineTo(portaX + 22, vy + vh * 0.62);
  g.stroke();
  g.fillStyle = '#a8894e';
  cerchio(g, portaX + 22, vy + vh * 0.5, 6); g.fill();
  cerchio(g, portaX + 22, vy + vh * 0.62, 6); g.fill();
  // montanti
  g.fillStyle = gradV(g, vy, vy + vh, chiaro(cfg.cornice, 0.14), scuro(cfg.cornice, 0.24));
  g.fillRect(portaX - 7, vy, 14, vh);
  g.fillRect(vx + vw * 0.36 - 5, vy, 10, vh * 0.84);
  g.fillRect(vx, vy + vh * 0.84 - 5, vw * 0.72, 10);
  // zoccolo sotto la vetrina
  legno(g, vx, vy + vh * 0.84 + 5, vw * 0.72, vh * 0.16 - 5, cfg.cornice, seme + 17, true, 6);
  pannello(g, vx, vy + vh * 0.84 + 5, vw * 0.72, vh * 0.16 - 5, 'rgba(255,240,210,0.05)', 'rgba(40,26,16,0.2)', 2);
  // riflesso vetro su tutto
  riflessoVetro(g, vx, vy, vw, vh * 0.84, 0.15);
  riflessoVetro(g, portaX, vy, vw * 0.28, vh * 0.74, 0.12);
  // ombra interna ai bordi (profondità)
  g.fillStyle = gradV(g, vy, vy + 34, 'rgba(60,44,28,0.34)', 'rgba(60,44,28,0)');
  g.fillRect(vx, vy, vw, 34);
  g.restore();
  // filo di luce sulla cornice
  rr(g, fx - 14, fy - 14, fw + 28, fh + 28, 8);
  g.strokeStyle = 'rgba(255,244,220,0.28)'; g.lineWidth = 2.4; g.stroke();
  // vasi ai lati della porta per alcuni tipi
  if (['fioraio', 'bar', 'frutta_verdura', 'forno'].includes(tipo)) {
    vasoFiori(g, w * 0.015, yMar + 34, w * 0.075, h * 0.17, '#a35d43', '#c96a7d', rng(seme + 31));
    vasoFiori(g, w * 0.91, yMar + 34, w * 0.075, h * 0.17, '#a35d43', '#e3b34e', rng(seme + 37));
  }
}

// ------------------------------------------------------------ portoni
export const VARIANTI_PORTONE = [
  'castagno', 'verde sbiadito', 'azzurro polvere',
  'noce scuro', 'grigio consumato', 'rosso mattone',
];
const PORTONI = [
  { legno: '#7d5a3a', muro: '#e0cda6', pietra: '#b3a284' },
  { legno: '#6e8464', muro: '#e6d8bc', pietra: '#a89a80' },
  { legno: '#7d97a8', muro: '#ecdfc6', pietra: '#b8ac94' },
  { legno: '#4e3826', muro: '#dcc9a8', pietra: '#9a8a6e' },
  { legno: '#8a8178', muro: '#e2d4ba', pietra: '#a89c86' },
  { legno: '#9a5a48', muro: '#e8dcc0', pietra: '#b0a088' },
];

function disegnaPortone(g, w, h, dati = {}) {
  let idx = 0;
  if (typeof dati.variante === 'number') idx = ((dati.variante % 6) + 6) % 6;
  else if (VARIANTI_PORTONE.includes(dati.variante)) idx = VARIANTI_PORTONE.indexOf(dati.variante);
  else if (VARIANTI_PORTONE.includes(dati.nome)) idx = VARIANTI_PORTONE.indexOf(dati.nome);
  const cfg = PORTONI[idx];
  const seme = 3000 + idx * 211;
  const r = rng(seme);

  muro(g, 0, 0, w, h, cfg.muro, seme);
  // crepe sottili nel muro
  g.strokeStyle = 'rgba(96,78,58,0.4)'; g.lineWidth = 1.6;
  for (let c = 0; c < 3; c++) {
    let cx = r() * w, cy = r() * h * 0.4;
    g.beginPath(); g.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) { cx += (r() - 0.5) * 26; cy += 22 + r() * 30; g.lineTo(cx, cy); }
    g.stroke();
  }

  // cornice in pietra
  const dx = w * 0.17, dy = h * 0.055, dw = w * 0.66, dh = h * 0.845;
  ombra(g, w / 2, dy + dh + 26, dw * 0.62, 22, 0.3);
  pannello(g, dx - 30, dy - 34, dw + 60, dh + 40, chiaro(cfg.pietra, 0.14), scuro(cfg.pietra, 0.2), 6);
  // conci della cornice
  g.strokeStyle = 'rgba(80,68,52,0.4)'; g.lineWidth = 2.4;
  for (let i = 1; i < 7; i++) {
    const yy = dy - 34 + ((dh + 40) / 7) * i;
    g.beginPath(); g.moveTo(dx - 30, yy); g.lineTo(dx - 2, yy); g.stroke();
    g.beginPath(); g.moveTo(dx + dw + 2, yy); g.lineTo(dx + dw + 30, yy); g.stroke();
  }
  for (let i = 1; i < 4; i++) {
    const xx = dx - 30 + ((dw + 60) / 4) * i;
    g.beginPath(); g.moveTo(xx, dy - 34); g.lineTo(xx, dy - 4); g.stroke();
  }
  grana(g, dx - 30, dy - 34, dw + 60, dh + 40, seme + 5, 500, 0.08);
  // architrave con chiave centrale
  pannello(g, dx + dw / 2 - 26, dy - 40, 52, 44, chiaro(cfg.pietra, 0.22), scuro(cfg.pietra, 0.12), 4);

  // anta in legno vecchio (due battenti)
  g.save();
  g.beginPath(); g.rect(dx, dy, dw, dh); g.clip();
  legno(g, dx, dy, dw, dh, cfg.legno, seme + 9, true, 7);
  // vernice consumata: chiazze chiare irregolari
  const rr2 = rng(seme + 15);
  for (let i = 0; i < 26; i++) {
    const px = dx + rr2() * dw, py = dy + rr2() * dh, pr = 12 + rr2() * 46;
    const gr = g.createRadialGradient(px, py, 0, px, py, pr);
    gr.addColorStop(0, `rgba(226,208,180,${0.1 + rr2() * 0.16})`);
    gr.addColorStop(1, 'rgba(226,208,180,0)');
    g.fillStyle = gr;
    ellisse(g, px, py, pr, pr * 1.7); g.fill();
  }
  // traversi orizzontali (rinforzi) con ombra sotto
  [0.16, 0.5, 0.84].forEach((t) => {
    const ty = dy + dh * t;
    g.fillStyle = gradV(g, ty + 34, ty + 58, 'rgba(40,28,18,0.32)', 'rgba(40,28,18,0)');
    g.fillRect(dx, ty + 34, dw, 24);
    legno(g, dx, ty, dw, 36, scuro(cfg.legno, 0.12), seme + Math.round(t * 100), false, 1);
    g.fillStyle = 'rgba(255,240,214,0.16)'; g.fillRect(dx, ty, dw, 3);
  });
  // fessura centrale tra i battenti
  g.fillStyle = 'rgba(34,24,16,0.65)';
  g.fillRect(dx + dw / 2 - 2.4, dy, 4.8, dh);
  g.fillStyle = 'rgba(255,240,214,0.18)';
  g.fillRect(dx + dw / 2 + 2.4, dy, 2, dh);
  // sporco e consumo in basso
  g.fillStyle = gradV(g, dy + dh * 0.82, dy + dh, 'rgba(52,40,28,0)', 'rgba(52,40,28,0.42)');
  g.fillRect(dx, dy + dh * 0.82, dw, dh * 0.18);
  g.fillStyle = gradV(g, dy, dy + 40, 'rgba(40,28,18,0.4)', 'rgba(40,28,18,0)');
  g.fillRect(dx, dy, dw, 40);
  g.restore();

  // borchie/chiodi sulle traverse
  [0.16, 0.5, 0.84].forEach((t) => {
    const ty = dy + dh * t + 18;
    for (let i = 0; i < 7; i++) {
      const bx = dx + dw * (0.07 + i * 0.143);
      ombra(g, bx + 2, ty + 4, 9, 5, 0.35);
      const gr = g.createRadialGradient(bx - 2.4, ty - 2.6, 1, bx, ty, 8);
      gr.addColorStop(0, '#9a8f80'); gr.addColorStop(0.6, '#5c554c'); gr.addColorStop(1, '#38322c');
      g.fillStyle = gr;
      cerchio(g, bx, ty, 7.4); g.fill();
    }
  });
  // cerniere a bandella
  [0.2, 0.54, 0.88].forEach((t) => {
    const hy = dy + dh * t;
    [dx + 4, dx + dw - 4].forEach((hx, lato) => {
      const dir = lato === 0 ? 1 : -1;
      pannello(g, dir > 0 ? hx : hx - dw * 0.3, hy - 9, dw * 0.3, 18, '#6a6258', '#3c362f', 8);
      g.fillStyle = 'rgba(255,244,220,0.22)';
      g.fillRect(dir > 0 ? hx + 4 : hx - dw * 0.3 + 4, hy - 7, dw * 0.3 - 8, 3);
    });
  });

  // battente ad anello sul battente destro
  const kx = dx + dw * 0.63, ky = dy + dh * 0.46;
  ombra(g, kx + 8, ky + 66, 44, 14, 0.3);
  const grP = g.createRadialGradient(kx - 8, ky - 10, 3, kx, ky, 30);
  grP.addColorStop(0, '#8a7f6e'); grP.addColorStop(0.65, '#57504a'); grP.addColorStop(1, '#35302b');
  g.fillStyle = grP;
  cerchio(g, kx, ky, 27); g.fill();
  cerchio(g, kx, ky, 19);
  g.strokeStyle = 'rgba(255,240,214,0.25)'; g.lineWidth = 2.4; g.stroke();
  cerchio(g, kx, ky, 8); g.fillStyle = '#2e2a26'; g.fill();
  // anello
  g.strokeStyle = '#4a443e'; g.lineWidth = 11;
  cerchio(g, kx, ky + 42, 34); g.stroke();
  g.strokeStyle = 'rgba(230,218,196,0.5)'; g.lineWidth = 3.4;
  g.beginPath(); g.arc(kx, ky + 42, 34, Math.PI * 1.05, Math.PI * 1.55); g.stroke();
  g.strokeStyle = 'rgba(30,26,22,0.55)'; g.lineWidth = 3;
  g.beginPath(); g.arc(kx, ky + 42, 34, Math.PI * 0.15, Math.PI * 0.6); g.stroke();

  // serratura con toppa sotto il battente
  const sx = dx + dw * 0.63, sy = dy + dh * 0.62;
  pannello(g, sx - 17, sy - 30, 34, 62, '#6a6258', '#3c362f', 8);
  g.fillStyle = 'rgba(255,244,220,0.2)'; g.fillRect(sx - 13, sy - 26, 5, 54);
  cerchio(g, sx, sy - 8, 7.4); g.fillStyle = '#211d1a'; g.fill();
  g.fillStyle = '#211d1a';
  g.beginPath();
  g.moveTo(sx - 4.6, sy - 4); g.lineTo(sx + 4.6, sy - 4);
  g.lineTo(sx + 7, sy + 16); g.lineTo(sx - 7, sy + 16);
  g.closePath(); g.fill();

  // soglia e gradino in pietra consumata
  const gy = dy + dh + 6;
  pannello(g, dx - 44, gy, dw + 88, 30, chiaro(cfg.pietra, 0.18), scuro(cfg.pietra, 0.22), 5);
  // consumo centrale lucido
  const grC = g.createRadialGradient(w / 2, gy + 8, 4, w / 2, gy + 8, dw * 0.4);
  grC.addColorStop(0, 'rgba(255,248,232,0.4)'); grC.addColorStop(1, 'rgba(255,248,232,0)');
  g.fillStyle = grC;
  ellisse(g, w / 2, gy + 9, dw * 0.38, 11); g.fill();
  pannello(g, dx - 62, gy + 30, dw + 124, 34, chiaro(cfg.pietra, 0.08), scuro(cfg.pietra, 0.3), 5);
  grana(g, dx - 62, gy, dw + 124, 64, seme + 23, 320, 0.1);
  ombra(g, w / 2, gy + 72, dw * 0.66, 16, 0.3);
  // ciuffi d'erba ai piedi
  const re = rng(seme + 29);
  g.strokeStyle = 'rgba(96,120,70,0.8)'; g.lineWidth = 2.6; g.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const ex = dx - 58 + re() * (dw + 116), ey = gy + 64;
    g.beginPath(); g.moveTo(ex, ey);
    g.quadraticCurveTo(ex + (re() - 0.5) * 10, ey - 12, ex + (re() - 0.5) * 18, ey - 16 - re() * 14);
    g.stroke();
  }
}

// ------------------------------------------------------------ finestre
export const VARIANTI_FINESTRA = [
  'aperte', 'chiuse', 'socchiuse', 'tende', 'sera', 'gerani',
];
const FINESTRE = [
  { persiana: '#5d7d6e', muro: '#e6d6b4', cornice: '#b8a888' },
  { persiana: '#7d5a3a', muro: '#e0cda6', cornice: '#a89474' },
  { persiana: '#5d7d99', muro: '#ecdfc6', cornice: '#b8ac94' },
  { persiana: '#8a9a7d', muro: '#e8dcc0', cornice: '#b0a088' },
  { persiana: '#4e5e52', muro: '#8a94a4', cornice: '#6e7684' },
  { persiana: '#a35d43', muro: '#ecdcc0', cornice: '#b8a888' },
];

// Pannello persiana a stecche: (x,y,w,h) con telaio.
function persiana(g, x, y, w, h, col, seme, luceDaSinistra = true) {
  ombra(g, x + w / 2 + (luceDaSinistra ? 8 : -8), y + h + 8, w * 0.55, 13, 0.28);
  legno(g, x, y, w, h, col, seme, true, 2);
  // stecche inclinate nella parte centrale
  const sy0 = y + h * 0.14, sy1 = y + h * 0.86;
  g.save();
  g.beginPath(); g.rect(x + 9, sy0, w - 18, sy1 - sy0); g.clip();
  g.fillStyle = scuro(col, 0.34);
  g.fillRect(x + 9, sy0, w - 18, sy1 - sy0);
  const passo = 17;
  for (let yy = sy0; yy < sy1; yy += passo) {
    const gr = g.createLinearGradient(0, yy, 0, yy + passo);
    gr.addColorStop(0, chiaro(col, 0.3));
    gr.addColorStop(0.55, col);
    gr.addColorStop(1, scuro(col, 0.42));
    g.fillStyle = gr;
    g.fillRect(x + 9, yy, w - 18, passo - 2.4);
  }
  // luce laterale
  const grL = g.createLinearGradient(x, y, x + w, y);
  if (luceDaSinistra) {
    grL.addColorStop(0, 'rgba(255,244,220,0.2)'); grL.addColorStop(0.5, 'rgba(255,244,220,0)');
    grL.addColorStop(1, 'rgba(40,32,24,0.24)');
  } else {
    grL.addColorStop(0, 'rgba(40,32,24,0.24)'); grL.addColorStop(0.5, 'rgba(255,244,220,0)');
    grL.addColorStop(1, 'rgba(255,244,220,0.2)');
  }
  g.fillStyle = grL; g.fillRect(x, y, w, h);
  g.restore();
  // telaio
  g.strokeStyle = scuro(col, 0.3); g.lineWidth = 5;
  g.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);
  g.fillStyle = 'rgba(255,244,220,0.2)';
  g.fillRect(x, y, w, 3);
  // traversa centrale
  legno(g, x, y + h * 0.47, w, h * 0.06, scuro(col, 0.08), seme + 3, false, 1);
}

function tende(g, x, y, w, h, col = '#f2e8d8', seme = 1) {
  const r = rng(seme);
  // due teli raccolti ai lati + mantovana in alto
  const telo = (lato) => {
    const x0 = lato < 0 ? x : x + w;
    const gr = g.createLinearGradient(x0, y, x0 - lato * w * 0.34, y);
    gr.addColorStop(0, scuro(col, 0.22)); gr.addColorStop(0.5, chiaro(col, 0.12)); gr.addColorStop(1, scuro(col, 0.3));
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(x0, y);
    g.lineTo(x0 - lato * w * 0.3, y);
    g.quadraticCurveTo(x0 - lato * w * 0.1, y + h * 0.42, x0 - lato * w * 0.13, y + h * 0.62);
    g.quadraticCurveTo(x0 - lato * w * 0.3, y + h * 0.86, x0 - lato * w * 0.26, y + h);
    g.lineTo(x0, y + h);
    g.closePath(); g.fill();
    // pieghe
    g.strokeStyle = 'rgba(150,130,105,0.4)'; g.lineWidth = 2.6;
    for (let i = 1; i < 5; i++) {
      g.beginPath();
      g.moveTo(x0 - lato * w * 0.06 * i, y + 4);
      g.quadraticCurveTo(x0 - lato * w * 0.03 * i, y + h * 0.55, x0 - lato * w * 0.055 * i, y + h - 4);
      g.stroke();
    }
    // laccetto
    g.fillStyle = '#b06a4e';
    ellisse(g, x0 - lato * w * 0.12, y + h * 0.62, 9, 14); g.fill();
  };
  telo(-1); telo(1);
  // mantovana con orlo a onde
  const gr = g.createLinearGradient(0, y, 0, y + h * 0.16);
  gr.addColorStop(0, chiaro(col, 0.1)); gr.addColorStop(1, scuro(col, 0.18));
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h * 0.1);
  const onde = 6;
  for (let i = onde; i > 0; i--) {
    const wx = x + (w / onde) * i, wx0 = x + (w / onde) * (i - 1);
    g.quadraticCurveTo((wx + wx0) / 2, y + h * (0.155 + r() * 0.012), wx0, y + h * 0.1);
  }
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(150,130,105,0.35)'; g.lineWidth = 2.2;
  for (let i = 1; i < 12; i++) {
    g.beginPath();
    g.moveTo(x + (w / 12) * i, y + 3);
    g.lineTo(x + (w / 12) * i, y + h * 0.11);
    g.stroke();
  }
}

function disegnaFinestra(g, w, h, dati = {}) {
  let idx = 0;
  if (typeof dati.variante === 'number') idx = ((dati.variante % 6) + 6) % 6;
  else if (VARIANTI_FINESTRA.includes(dati.variante)) idx = VARIANTI_FINESTRA.indexOf(dati.variante);
  else if (VARIANTI_FINESTRA.includes(dati.nome)) idx = VARIANTI_FINESTRA.indexOf(dati.nome);
  const variante = VARIANTI_FINESTRA[idx];
  const cfg = FINESTRE[idx];
  const seme = 5000 + idx * 307;
  const sera = variante === 'sera';

  muro(g, 0, 0, w, h, cfg.muro, seme);
  if (sera) {
    g.fillStyle = 'rgba(38,48,72,0.42)';
    g.fillRect(0, 0, w, h);
  }

  // apertura con cornice in pietra
  const fx = w * 0.27, fy = h * 0.1, fw = w * 0.46, fh = h * 0.66;
  pannello(g, fx - 22, fy - 24, fw + 44, fh + 30, chiaro(cfg.cornice, 0.14), scuro(cfg.cornice, 0.2), 6);
  grana(g, fx - 22, fy - 24, fw + 44, fh + 30, seme + 5, 380, 0.08);
  // architrave
  pannello(g, fx - 30, fy - 38, fw + 60, 26, chiaro(cfg.cornice, 0.2), scuro(cfg.cornice, 0.14), 5);
  ombra(g, w / 2, fy - 6, fw * 0.6, 14, 0.26);

  // vetro / interno
  g.save();
  g.beginPath(); g.rect(fx, fy, fw, fh); g.clip();
  if (sera) {
    const gr = g.createRadialGradient(w / 2, fy + fh * 0.55, 20, w / 2, fy + fh * 0.55, fw * 0.85);
    gr.addColorStop(0, '#ffd98f'); gr.addColorStop(0.55, '#e8a95e'); gr.addColorStop(1, '#9a6438');
    g.fillStyle = gr; g.fillRect(fx, fy, fw, fh);
    // sagoma lampada interna
    alone(g, w / 2, fy + fh * 0.6, 120, 0.5);
    g.fillStyle = 'rgba(120,70,36,0.85)';
    g.beginPath();
    g.moveTo(w / 2 - 34, fy + fh * 0.64);
    g.lineTo(w / 2 - 20, fy + fh * 0.5);
    g.lineTo(w / 2 + 20, fy + fh * 0.5);
    g.lineTo(w / 2 + 34, fy + fh * 0.64);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(90,54,30,0.9)'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(w / 2, fy + fh * 0.64); g.lineTo(w / 2, fy + fh * 0.92); g.stroke();
    tende(g, fx, fy, fw, fh, '#e8cdb0', seme + 7);
  } else {
    const gr = g.createLinearGradient(fx, fy, fx + fw * 0.4, fy + fh);
    gr.addColorStop(0, '#b9cdd6'); gr.addColorStop(0.45, '#d9e2da'); gr.addColorStop(1, '#8fa3a8');
    g.fillStyle = gr; g.fillRect(fx, fy, fw, fh);
    // interno tenue dietro il vetro
    g.fillStyle = 'rgba(246,232,204,0.4)';
    g.fillRect(fx + fw * 0.12, fy + fh * 0.3, fw * 0.76, fh * 0.7);
    if (variante === 'tende' || variante === 'gerani') {
      tende(g, fx, fy, fw, fh, '#f4ecdc', seme + 7);
    }
    riflessoVetro(g, fx, fy, fw, fh, 0.2);
  }
  g.restore();

  // telaio finestra con croce
  const telaio = sera ? '#4a4238' : '#e8e0cc';
  g.fillStyle = gradV(g, fy, fy + fh, chiaro(telaio, 0.1), scuro(telaio, 0.18));
  g.fillRect(fx - 7, fy - 7, fw + 14, 13);
  g.fillRect(fx - 7, fy + fh - 6, fw + 14, 13);
  g.fillRect(fx - 7, fy, 13, fh);
  g.fillRect(fx + fw - 6, fy, 13, fh);
  g.fillRect(fx + fw / 2 - 5, fy, 10, fh);
  g.fillRect(fx, fy + fh * 0.38 - 5, fw, 10);
  // maniglia
  g.strokeStyle = '#8a7a5a'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath();
  g.moveTo(fx + fw / 2 + 16, fy + fh * 0.52);
  g.lineTo(fx + fw / 2 + 16, fy + fh * 0.52 + 30);
  g.stroke();

  // persiane secondo variante
  const pw = fw * 0.52, ph = fh + 16, py = fy - 8;
  if (variante === 'aperte' || variante === 'gerani' || variante === 'tende') {
    persiana(g, fx - 22 - pw + 14, py, pw, ph, cfg.persiana, seme + 11, true);
    persiana(g, fx + fw + 8, py, pw, ph, cfg.persiana, seme + 13, false);
  } else if (variante === 'chiuse') {
    persiana(g, fx - 6, py, fw / 2 + 4, ph, cfg.persiana, seme + 11, true);
    persiana(g, fx + fw / 2 + 2, py, fw / 2 + 4, ph, cfg.persiana, seme + 13, false);
    // lama di luce tra le due ante
    g.fillStyle = 'rgba(255,226,170,0.5)';
    g.fillRect(fx + fw / 2 - 1.6, py + 6, 3.2, ph - 12);
  } else if (variante === 'socchiuse') {
    // ante semiaperte: scorciate in prospettiva, con ombra sul vetro
    const scorcio = (lato) => {
      const hingeX = lato < 0 ? fx - 8 : fx + fw + 8;
      const freeX = hingeX + lato * pw * 0.62;
      g.save();
      g.beginPath();
      g.moveTo(hingeX, py);
      g.lineTo(freeX, py + ph * 0.045);
      g.lineTo(freeX, py + ph * 0.955);
      g.lineTo(hingeX, py + ph);
      g.closePath(); g.clip();
      persiana(g, Math.min(hingeX, freeX), py, Math.abs(freeX - hingeX), ph, cfg.persiana, seme + (lato < 0 ? 11 : 13), lato < 0);
      g.fillStyle = 'rgba(50,40,30,0.22)';
      g.fillRect(Math.min(hingeX, freeX), py, Math.abs(freeX - hingeX), ph);
      g.restore();
      ombra(g, (hingeX + freeX) / 2, py + ph + 10, pw * 0.4, 12, 0.3);
    };
    scorcio(-1); scorcio(1);
  } else if (variante === 'sera') {
    persiana(g, fx - 22 - pw + 14, py, pw, ph, scuro(cfg.persiana, 0.15), seme + 11, true);
    persiana(g, fx + fw + 8, py, pw, ph, scuro(cfg.persiana, 0.15), seme + 13, false);
    // alone caldo che esce sulla facciata
    alone(g, w / 2, fy + fh * 0.55, fw * 1.15, 0.22);
  }

  // davanzale in pietra con ombra e colature
  const dy = fy + fh + 8;
  ombra(g, w / 2, dy + 34, fw * 0.72, 16, 0.32);
  pannello(g, fx - 34, dy, fw + 68, 24, chiaro(cfg.cornice, 0.2), scuro(cfg.cornice, 0.22), 5);
  g.fillStyle = 'rgba(255,248,232,0.4)'; g.fillRect(fx - 34, dy, fw + 68, 3.4);
  grana(g, fx - 34, dy, fw + 68, 24, seme + 17, 140, 0.09);
  // colature sotto il davanzale
  const rc = rng(seme + 19);
  for (let i = 0; i < 7; i++) {
    const cx = fx - 20 + rc() * (fw + 40), cl = 26 + rc() * 70;
    const gr = g.createLinearGradient(0, dy + 24, 0, dy + 24 + cl);
    gr.addColorStop(0, `rgba(96,80,60,${0.24 + rc() * 0.14})`);
    gr.addColorStop(1, 'rgba(96,80,60,0)');
    g.fillStyle = gr;
    g.fillRect(cx, dy + 24, 3 + rc() * 7, cl);
  }

  // vasi di gerani sul davanzale
  if (variante === 'gerani') {
    const cols = ['#c2433a', '#d96a7d', '#c2433a'];
    for (let i = 0; i < 3; i++) {
      const vx = fx - 16 + i * (fw / 2.6), vw = fw * 0.34;
      // foglie a cespuglio
      const rf = rng(seme + 23 + i * 7);
      for (let k = 0; k < 16; k++) {
        const lx = vx + vw / 2 + (rf() - 0.5) * vw * 0.95;
        const ly = dy - 34 - rf() * 34;
        foglia(g, lx, ly, 30 + rf() * 16, rf() * Math.PI * 2, k % 2 ? '#5d7d4a' : '#74955c');
      }
      for (let k = 0; k < 7; k++) {
        fiore(g, vx + vw / 2 + (rf() - 0.5) * vw * 0.9, dy - 44 - rf() * 40, 13 + rf() * 5, cols[i]);
      }
      // vaso terracotta
      const gr = g.createLinearGradient(vx, dy, vx + vw, dy);
      gr.addColorStop(0, '#8a4e36'); gr.addColorStop(0.4, '#c07a54'); gr.addColorStop(1, '#7d4630');
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(vx + vw * 0.1, dy - 30);
      g.lineTo(vx + vw * 0.9, dy - 30);
      g.lineTo(vx + vw * 0.8, dy + 2);
      g.lineTo(vx + vw * 0.2, dy + 2);
      g.closePath(); g.fill();
      pannello(g, vx + vw * 0.04, dy - 38, vw * 0.92, 11, '#c9855e', '#8a4e36', 3);
    }
  }
  // piantina sul davanzale nelle altre varianti diurne
  if (variante === 'aperte' || variante === 'tende') {
    vasoFiori(g, fx + fw * 0.68, dy + 2, fw * 0.26, 96, '#a35d43', '#c96a7d', rng(seme + 31));
  }
}


// ------------------------------------------------------------ gruppo 2
function indiceVariante(dati, elenco) {
  if (typeof dati.variante === 'number') return ((dati.variante % elenco.length) + elenco.length) % elenco.length;
  if (elenco.includes(dati.variante)) return elenco.indexOf(dati.variante);
  if (elenco.includes(dati.nome)) return elenco.indexOf(dati.nome);
  if (elenco.includes(dati.tipo)) return elenco.indexOf(dati.tipo);
  return 0;
}
// Vite con taglio, luce sopra e ombra sotto.
function vite(g, x, y, r, ang = 0.6) {
  const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 1, x, y, r * 1.15);
  gr.addColorStop(0, '#d8d2c4'); gr.addColorStop(0.6, '#9a9282'); gr.addColorStop(1, '#5f594c');
  g.fillStyle = gr; cerchio(g, x, y, r); g.fill();
  g.save(); g.translate(x, y); g.rotate(ang);
  g.strokeStyle = 'rgba(52,46,38,0.75)'; g.lineWidth = Math.max(2, r * 0.28); g.lineCap = 'round';
  g.beginPath(); g.moveTo(-r * 0.68, 0); g.lineTo(r * 0.68, 0); g.stroke();
  g.strokeStyle = 'rgba(255,250,238,0.5)'; g.lineWidth = Math.max(1, r * 0.14);
  g.beginPath(); g.moveTo(-r * 0.68, r * 0.3); g.lineTo(r * 0.68, r * 0.3); g.stroke();
  g.restore();
}
// Venature del marmo: linee sinuose grigie/ocra, seme fisso.
function venatureMarmo(g, x, y, w, h, seme, quante = 16) {
  const r = rng(seme);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let i = 0; i < quante; i++) {
    const sx = x + r() * w, sy = y - 10;
    const deriva = (r() - 0.5) * w * 0.55;
    g.strokeStyle = r() > 0.3 ? `rgba(128,132,138,${0.07 + r() * 0.13})` : `rgba(176,148,104,${0.12 + r() * 0.18})`;
    g.lineWidth = 0.8 + r() * 2.6;
    g.beginPath(); g.moveTo(sx, sy);
    const passi = 6;
    for (let p = 1; p <= passi; p++) {
      g.lineTo(sx + deriva * (p / passi) + Math.sin(p * 1.7 + i * 2.3) * 16 * (r() * 0.7 + 0.5),
        y + (h + 20) * (p / passi) - 10);
    }
    g.stroke();
    // diramazione sottile
    if (r() > 0.5) {
      g.lineWidth = 0.9;
      g.beginPath();
      const bx = sx + deriva * 0.5, by = y + h * (0.3 + r() * 0.4);
      g.moveTo(bx, by);
      g.quadraticCurveTo(bx + (r() - 0.5) * 120, by + h * 0.22, bx + (r() - 0.5) * 190, by + h * 0.45);
      g.stroke();
    }
  }
  g.restore();
}

// ------------------------------------------------------------ targhe e numeri civici
function disegnaTargaVia(g, w, h, dati = {}) {
  const testo = String(dati.testo || dati.nome || dati.via || 'Via delle Rose').trim() || 'Via delle Rose';
  const seme = 7000 + testo.length * 31;
  // ombra sul muro (sfondo trasparente attorno alla targa)
  ombra(g, w / 2, h - 8, w * 0.48, 22, 0.34);
  const x = 14, y = 12, tw = w - 28, th = h - 30;
  // lastra di marmo
  const gr = g.createLinearGradient(x, y, x + tw, y + th);
  gr.addColorStop(0, '#f4f1e8'); gr.addColorStop(0.5, '#e9e5d8'); gr.addColorStop(1, '#d5cfbe');
  rr(g, x, y, tw, th, 10); g.fillStyle = gr; g.fill();
  g.save(); rr(g, x, y, tw, th, 10); g.clip();
  venatureMarmo(g, x, y, tw, th, seme, 11);
  grana(g, x, y, tw, th, seme + 4, 500, 0.05);
  macchie(g, x, y + th * 0.55, tw, th * 0.45, seme + 9, 4, 0.07);
  // luce in alto, sporco in basso
  g.fillStyle = gradV(g, y, y + th * 0.4, 'rgba(255,255,250,0.35)', 'rgba(255,255,250,0)');
  g.fillRect(x, y, tw, th * 0.4);
  g.fillStyle = gradV(g, y + th * 0.78, y + th, 'rgba(96,82,62,0)', 'rgba(96,82,62,0.2)');
  g.fillRect(x, y + th * 0.78, tw, th * 0.22);
  g.restore();
  // bordo inciso doppio
  rr(g, x + 13, y + 13, tw - 26, th - 26, 7);
  g.strokeStyle = 'rgba(104,98,86,0.65)'; g.lineWidth = 3; g.stroke();
  rr(g, x + 16.5, y + 16.5, tw - 33, th - 33, 6);
  g.strokeStyle = 'rgba(255,255,252,0.65)'; g.lineWidth = 1.6; g.stroke();
  rr(g, x, y, tw, th, 10);
  g.strokeStyle = 'rgba(120,112,96,0.55)'; g.lineWidth = 2.4; g.stroke();
  // viti agli angoli
  vite(g, x + 34, y + 34, 10, 0.5);
  vite(g, x + tw - 34, y + 34, 10, 1.9);
  vite(g, x + 34, y + th - 34, 10, 2.6);
  vite(g, x + tw - 34, y + th - 34, 10, 1.1);
  // testo inciso: a capo su due righe se serve, poi riduzione
  const maxW = tw - 110;
  const parole = testo.split(/\s+/);
  let righe = [testo];
  let px = 64;
  const misura = (t, p) => { g.font = `bold ${p}px ${SERIF}`; return g.measureText(t).width; };
  while (px > 42 && misura(testo, px) > maxW) px -= 2;
  if (misura(testo, px) > maxW && parole.length > 1) {
    px = 62;
    // spezza nel punto che bilancia meglio le due righe
    let migliore = null;
    for (let i = 1; i < parole.length; i++) {
      const a = parole.slice(0, i).join(' '), b = parole.slice(i).join(' ');
      const m = Math.max(misura(a, px), misura(b, px));
      if (!migliore || m < migliore.m) migliore = { a, b, m };
    }
    righe = [migliore.a, migliore.b];
  }
  while (px > 15 && Math.max(...righe.map((t) => misura(t, px))) > maxW) px -= 2;
  const cy = y + th / 2;
  const interlinea = px * 1.22;
  righe.forEach((riga, i) => {
    const ry = cy + (i - (righe.length - 1) / 2) * interlinea;
    // incisione: luce sotto, scuro sopra
    testoCheEntra(g, riga, w / 2, ry + 2.4, maxW, px, SERIF, 'rgba(255,255,250,0.75)');
    testoCheEntra(g, riga, w / 2, ry, maxW, px, SERIF, '#4a463c');
  });
}

function disegnaNumeroCivico(g, w, h, dati = {}) {
  let numero = parseInt(dati.numero, 10);
  if (!Number.isFinite(numero)) numero = 1;
  numero = Math.max(1, Math.min(99, numero));
  const seme = 7600 + numero * 17;
  const r = rng(seme);
  const bordi = ['#4e6e8f', '#6b7f5e', '#a35d43', '#7d5a72', '#3f6e6a'];
  const bordo = bordi[numero % bordi.length];
  ombra(g, w / 2, h - 10, w * 0.44, 20, 0.32);
  const x = 22, y = 18, tw = w - 44, th = h - 40;
  // piastrella ceramica smaltata
  const gr = g.createLinearGradient(x, y, x + tw, y + th);
  gr.addColorStop(0, '#fdfaf0'); gr.addColorStop(0.55, '#f2ecd8'); gr.addColorStop(1, '#ddd2b4');
  rr(g, x, y, tw, th, 26); g.fillStyle = gr; g.fill();
  g.save(); rr(g, x, y, tw, th, 26); g.clip();
  grana(g, x, y, tw, th, seme, 260, 0.04);
  // riflesso smalto
  riflessoVetro(g, x, y, tw, th, 0.2);
  // craquelé sottile
  g.strokeStyle = 'rgba(150,138,112,0.28)'; g.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    let cx = x + r() * tw, cy = y + r() * th;
    g.beginPath(); g.moveTo(cx, cy);
    for (let p = 0; p < 4; p++) { cx += (r() - 0.5) * 60; cy += (r() - 0.5) * 60; g.lineTo(cx, cy); }
    g.stroke();
  }
  // scheggiatura in un angolo
  const sx = x + tw - 4, sy = y + th - 26 - r() * 30;
  g.fillStyle = '#c9b894';
  g.beginPath();
  g.moveTo(sx, sy);
  g.lineTo(sx - 16 - r() * 12, sy + 8 + r() * 8);
  g.lineTo(sx - 6, sy + 24 + r() * 10);
  g.lineTo(sx, sy + 30);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(120,100,74,0.5)';
  g.beginPath(); g.moveTo(sx, sy + 6); g.lineTo(sx - 12, sy + 14); g.lineTo(sx, sy + 24); g.closePath(); g.fill();
  g.restore();
  // bordo colorato doppio, pennellata irregolare
  rr(g, x + 13, y + 13, tw - 26, th - 26, 18);
  g.strokeStyle = bordo; g.lineWidth = 9; g.stroke();
  rr(g, x + 26, y + 26, tw - 52, th - 52, 12);
  g.strokeStyle = rgba(bordo, 0.55); g.lineWidth = 3; g.stroke();
  rr(g, x, y, tw, th, 26);
  g.strokeStyle = 'rgba(130,116,92,0.5)'; g.lineWidth = 2.4; g.stroke();
  // numero grande dipinto a mano (leggera ombra smalto)
  const testo = String(numero);
  const px = testo.length > 1 ? 138 : 158;
  testoCheEntra(g, testo, w / 2, h / 2 - 4 + 3, tw - 90, px, SERIF, 'rgba(120,104,80,0.35)');
  testoCheEntra(g, testo, w / 2, h / 2 - 7, tw - 90, px, SERIF, scuro(bordo, 0.22));
}

// ------------------------------------------------------------ tombini e griglie
export const VARIANTI_TOMBINO = ['tondo radiale', 'quadrato', 'tondo acque', 'rettangolare'];
export const VARIANTI_GRIGLIA = ['barre parallele', 'asole'];

// Ghisa: base sfumata + grana + ruggine leggera, dentro il percorso già tracciato.
function ghisa(g, percorso, x, y, w, h, seme, base = '#55534e') {
  const r = rng(seme);
  g.save();
  percorso(); g.clip();
  const gr = g.createLinearGradient(x, y, x + w, y + h);
  gr.addColorStop(0, chiaro(base, 0.3)); gr.addColorStop(0.5, base); gr.addColorStop(1, scuro(base, 0.38));
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  grana(g, x, y, w, h, seme + 2, 1500, 0.12);
  grana(g, x, y, w, h, seme + 5, 700, 0.1, true);
  // macchie di ruggine
  for (let i = 0; i < 16; i++) {
    const mx = x + r() * w, my = y + r() * h, mr = 8 + r() * 42;
    const grr = g.createRadialGradient(mx, my, 0, mx, my, mr);
    grr.addColorStop(0, `rgba(150,92,52,${0.12 + r() * 0.22})`);
    grr.addColorStop(1, 'rgba(150,92,52,0)');
    g.fillStyle = grr; ellisse(g, mx, my, mr, mr * 0.75); g.fill();
  }
  // sporco scuro ai bordi bassi
  g.fillStyle = gradV(g, y + h * 0.7, y + h, 'rgba(30,28,24,0)', 'rgba(30,28,24,0.3)');
  g.fillRect(x, y + h * 0.7, w, h * 0.3);
  g.restore();
}
// Rilievo: tratto chiaro spostato in alto + tratto scuro sotto.
function rilievo(g, traccia, larghezza = 7) {
  g.save();
  g.translate(0, 2.6);
  g.strokeStyle = 'rgba(28,26,22,0.55)'; g.lineWidth = larghezza; traccia(); g.stroke();
  g.translate(0, -4.4);
  g.strokeStyle = 'rgba(235,230,216,0.34)'; traccia(); g.stroke();
  g.translate(0, 1.8);
  g.strokeStyle = 'rgba(96,94,88,0.9)'; g.lineWidth = larghezza * 0.72; traccia(); g.stroke();
  g.restore();
}
function bullone(g, x, y, r) {
  const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 1, x, y, r * 1.2);
  gr.addColorStop(0, '#a8a49a'); gr.addColorStop(0.6, '#6e6a62'); gr.addColorStop(1, '#3c3a34');
  g.fillStyle = gr;
  g.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(235,230,216,0.35)'; g.lineWidth = 1.8;
  g.beginPath(); g.arc(x, y, r * 0.55, Math.PI * 0.9, Math.PI * 1.7); g.stroke();
}

function disegnaTombino(g, w, h, dati = {}) {
  const idx = indiceVariante(dati, VARIANTI_TOMBINO);
  const variante = VARIANTI_TOMBINO[idx];
  const seme = 8200 + idx * 271;
  const cx = w / 2, cy = h / 2;
  // ombra di contatto morbida (sfondo resta trasparente)
  ombra(g, cx, cy + h * 0.04, w * 0.47, h * 0.44, 0.3);

  if (variante === 'tondo radiale' || variante === 'tondo acque') {
    const R = w * 0.44;
    ghisa(g, () => cerchio(g, cx, cy, R), cx - R, cy - R, R * 2, R * 2, seme);
    // anelli in rilievo
    [0.97, 0.86, 0.34].forEach((f) => rilievo(g, () => cerchio(g, cx, cy, R * f), 8));
    if (variante === 'tondo radiale') {
      // raggi dal centro
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        rilievo(g, () => {
          g.beginPath();
          g.moveTo(cx + Math.cos(a) * R * 0.36, cy + Math.sin(a) * R * 0.36);
          g.lineTo(cx + Math.cos(a) * R * 0.84, cy + Math.sin(a) * R * 0.84);
        }, 10);
      }
      rilievo(g, () => cerchio(g, cx, cy, R * 0.6), 7);
      // mozzo centrale
      const gr = g.createRadialGradient(cx - 12, cy - 14, 4, cx, cy, R * 0.3);
      gr.addColorStop(0, '#8a867e'); gr.addColorStop(1, '#44423c');
      g.fillStyle = gr; cerchio(g, cx, cy, R * 0.27); g.fill();
      bullone(g, cx, cy, 17);
    } else {
      // scritta in rilievo lungo l'arco + stemma geometrico (onde e sole)
      const parola = 'ACQUE';
      g.save();
      g.font = `bold 52px ${SERIF}`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      parola.split('').forEach((lettera, i) => {
        const a = -Math.PI / 2 + (i - (parola.length - 1) / 2) * 0.34;
        const lx = cx + Math.cos(a) * R * 0.68, ly = cy + Math.sin(a) * R * 0.68;
        g.save(); g.translate(lx, ly); g.rotate(a + Math.PI / 2);
        g.fillStyle = 'rgba(28,26,22,0.6)'; g.fillText(lettera, 0, 3);
        g.fillStyle = 'rgba(235,230,216,0.4)'; g.fillText(lettera, 0, -2);
        g.fillStyle = '#7a766e'; g.fillText(lettera, 0, 0);
        g.restore();
      });
      g.restore();
      // sole geometrico
      rilievo(g, () => cerchio(g, cx, cy - R * 0.08, R * 0.17), 8);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        rilievo(g, () => {
          g.beginPath();
          g.moveTo(cx + Math.cos(a) * R * 0.22, cy - R * 0.08 + Math.sin(a) * R * 0.22);
          g.lineTo(cx + Math.cos(a) * R * 0.3, cy - R * 0.08 + Math.sin(a) * R * 0.3);
        }, 8);
      }
      // onde sotto
      for (let riga = 0; riga < 3; riga++) {
        const oy = cy + R * (0.3 + riga * 0.15);
        rilievo(g, () => {
          g.beginPath();
          for (let px = -R * 0.42; px <= R * 0.42; px += 8) {
            const py = oy + Math.sin((px / R) * 7 + riga) * 9;
            if (px === -R * 0.42) g.moveTo(cx + px, py); else g.lineTo(cx + px, py);
          }
        }, 8);
      }
      // due fori di sollevamento
      [-1, 1].forEach((lato) => {
        g.fillStyle = '#24221e';
        ellisse(g, cx + lato * R * 0.68, cy + R * 0.18, 15, 10); g.fill();
        g.strokeStyle = 'rgba(235,230,216,0.3)'; g.lineWidth = 2.4;
        g.beginPath(); g.ellipse(cx + lato * R * 0.68, cy + R * 0.18 + 3, 15, 10, 0, 0.2, Math.PI - 0.2); g.stroke();
      });
    }
    // bulloni sul bordo
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.26;
      bullone(g, cx + Math.cos(a) * R * 0.915, cy + Math.sin(a) * R * 0.915, 13);
    }
    return;
  }

  if (variante === 'quadrato') {
    const lato = w * 0.86, x = cx - lato / 2, y = cy - lato / 2;
    ghisa(g, () => rr(g, x, y, lato, lato, 22), x, y, lato, lato, seme);
    rilievo(g, () => rr(g, x + 16, y + 16, lato - 32, lato - 32, 16), 8);
    rilievo(g, () => rr(g, x + 52, y + 52, lato - 104, lato - 104, 10), 6);
    // scacchiera antiscivolo in rilievo
    const n = 7, passo = (lato - 130) / n;
    for (let ix = 0; ix < n; ix++) for (let iy = 0; iy < n; iy++) {
      if ((ix + iy) % 2) continue;
      const px = x + 65 + ix * passo + passo / 2, py = y + 65 + iy * passo + passo / 2;
      g.save(); g.translate(px, py); g.rotate(Math.PI / 4);
      pannello(g, -passo * 0.3, -passo * 0.3, passo * 0.6, passo * 0.6, '#7a766e', '#4a4842', 5);
      g.restore();
    }
    [[x + 38, y + 38], [x + lato - 38, y + 38], [x + 38, y + lato - 38], [x + lato - 38, y + lato - 38]]
      .forEach(([bx, by]) => bullone(g, bx, by, 15));
    return;
  }

  // rettangolare pesante
  const rw = w * 0.92, rh = h * 0.66, x = cx - rw / 2, y = cy - rh / 2;
  ghisa(g, () => rr(g, x, y, rw, rh, 18), x, y, rw, rh, seme, '#4e4c46');
  rilievo(g, () => rr(g, x + 15, y + 15, rw - 30, rh - 30, 13), 8);
  // due ante con fessura centrale
  g.fillStyle = 'rgba(24,22,19,0.85)';
  g.fillRect(cx - 4, y + 18, 8, rh - 36);
  g.fillStyle = 'rgba(235,230,216,0.22)';
  g.fillRect(cx + 4, y + 18, 2.6, rh - 36);
  // nervature orizzontali su ogni anta
  [-1, 1].forEach((lato) => {
    const ax = lato < 0 ? x + 34 : cx + 22, aw = rw / 2 - 56;
    for (let i = 0; i < 5; i++) {
      const ny = y + 48 + i * ((rh - 96) / 4);
      rilievo(g, () => { g.beginPath(); g.moveTo(ax, ny); g.lineTo(ax + aw, ny); }, 11);
    }
    // maniglia incassata
    const hx = cx + lato * 52;
    g.fillStyle = '#24221e';
    rr(g, hx - 30, cy - 15, 60, 30, 15); g.fill();
    g.strokeStyle = 'rgba(235,230,216,0.3)'; g.lineWidth = 2.6;
    rr(g, hx - 30, cy - 12, 60, 30, 15); g.stroke();
    g.strokeStyle = '#8a867e'; g.lineWidth = 8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(hx - 20, cy); g.lineTo(hx + 20, cy); g.stroke();
  });
  [[x + 36, y + 36], [x + rw - 36, y + 36], [x + 36, y + rh - 36], [x + rw - 36, y + rh - 36],
   [cx - 36, y + 36], [cx + 36, y + rh - 36]].forEach(([bx, by]) => bullone(g, bx, by, 14));
}

function fogliaSecca(g, x, y, l, ang, col) {
  g.save(); g.translate(x, y); g.rotate(ang);
  const gr = g.createLinearGradient(0, 0, l, 0);
  gr.addColorStop(0, scuro(col, 0.25)); gr.addColorStop(1, chiaro(col, 0.2));
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(l * 0.5, -l * 0.36, l, 0);
  g.quadraticCurveTo(l * 0.5, l * 0.3, 0, 0);
  g.fill();
  g.strokeStyle = 'rgba(70,52,32,0.55)'; g.lineWidth = 1.8;
  g.beginPath(); g.moveTo(2, 0); g.lineTo(l - 3, 0); g.stroke();
  g.restore();
}

function disegnaGrigliaScolo(g, w, h, dati = {}) {
  const idx = indiceVariante(dati, VARIANTI_GRIGLIA);
  const variante = VARIANTI_GRIGLIA[idx];
  const seme = 8800 + idx * 313;
  const r = rng(seme);
  const cx = w / 2, cy = h / 2;
  ombra(g, cx, cy + 14, w * 0.47, h * 0.44, 0.32);
  const fw = w * 0.9, fh = h * (variante === 'asole' ? 0.78 : 0.88);
  const x = cx - fw / 2, y = cy - fh / 2;
  // telaio in ghisa
  ghisa(g, () => rr(g, x, y, fw, fh, 16), x, y, fw, fh, seme);
  rilievo(g, () => rr(g, x + 12, y + 12, fw - 24, fh - 24, 12), 7);
  // pozzetto buio interno
  const ix = x + 34, iy = y + 34, iw = fw - 68, ih = fh - 68;
  const grBuio = g.createRadialGradient(cx, cy, 30, cx, cy, iw * 0.62);
  grBuio.addColorStop(0, '#33302a'); grBuio.addColorStop(0.7, '#1e1c18'); grBuio.addColorStop(1, '#100f0d');
  rr(g, ix, iy, iw, ih, 8); g.fillStyle = grBuio; g.fill();
  // ombra interna profonda sui bordi
  g.save(); rr(g, ix, iy, iw, ih, 8); g.clip();
  g.fillStyle = gradV(g, iy, iy + 46, 'rgba(0,0,0,0.65)', 'rgba(0,0,0,0)');
  g.fillRect(ix, iy, iw, 46);
  const grLato = g.createLinearGradient(ix, 0, ix + 40, 0);
  grLato.addColorStop(0, 'rgba(0,0,0,0.55)'); grLato.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grLato; g.fillRect(ix, iy, 40, ih);
  // acqua ferma con riflesso tenue in fondo
  g.fillStyle = 'rgba(90,110,112,0.22)';
  ellisse(g, cx + (r() - 0.5) * 60, cy + ih * 0.22, iw * 0.3, ih * 0.16); g.fill();
  g.fillStyle = 'rgba(220,232,234,0.13)';
  ellisse(g, cx - iw * 0.08, cy + ih * 0.18, iw * 0.16, ih * 0.06); g.fill();
  g.restore();

  if (variante === 'barre parallele') {
    const n = 7, passo = iw / n;
    for (let i = 0; i < n; i++) {
      const bx = ix + i * passo + passo * 0.24, bw = passo * 0.52;
      // ombra della barra nel pozzetto
      g.fillStyle = 'rgba(0,0,0,0.5)';
      rr(g, bx + 7, iy + 8, bw, ih - 6, bw / 2); g.fill();
      const gr = g.createLinearGradient(bx, 0, bx + bw, 0);
      gr.addColorStop(0, '#3c3a34'); gr.addColorStop(0.38, '#8a867e');
      gr.addColorStop(0.62, '#6e6a62'); gr.addColorStop(1, '#33312c');
      rr(g, bx, iy - 4, bw, ih + 8, bw / 2); g.fillStyle = gr; g.fill();
      g.fillStyle = 'rgba(240,236,224,0.3)';
      g.fillRect(bx + bw * 0.3, iy + 4, bw * 0.16, ih - 8);
      grana(g, bx, iy, bw, ih, seme + i * 7, 90, 0.14);
    }
    // traversa centrale
    const grT = g.createLinearGradient(0, cy - 17, 0, cy + 17);
    grT.addColorStop(0, '#8a867e'); grT.addColorStop(0.5, '#5f5c54'); grT.addColorStop(1, '#33312c');
    rr(g, ix - 6, cy - 17, iw + 12, 34, 8); g.fillStyle = grT; g.fill();
    g.fillStyle = 'rgba(240,236,224,0.28)'; g.fillRect(ix, cy - 15, iw, 4);
  } else {
    // piastra con asole: ghisa sopra il buio, fessure ritagliate visivamente
    ghisa(g, () => rr(g, ix - 6, iy - 6, iw + 12, ih + 12, 8), ix - 6, iy - 6, iw + 12, ih + 12, seme + 21, '#5a5850');
    const righe = 4, colonne = 3;
    for (let ri = 0; ri < righe; ri++) for (let ci = 0; ci < colonne; ci++) {
      const aw = iw / colonne * 0.68, ah = 34;
      const ax = ix + (ci + 0.5) * (iw / colonne) - aw / 2;
      const ay = iy + (ri + 0.5) * (ih / righe) - ah / 2;
      // fessura buia con bordo interno
      const grF = g.createLinearGradient(0, ay, 0, ay + ah);
      grF.addColorStop(0, '#0c0b0a'); grF.addColorStop(0.75, '#1c1a16'); grF.addColorStop(1, '#3a372f');
      rr(g, ax, ay, aw, ah, ah / 2); g.fillStyle = grF; g.fill();
      g.strokeStyle = 'rgba(240,236,224,0.32)'; g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(ax + 14, ay + ah - 2); g.lineTo(ax + aw - 14, ay + ah - 2); g.stroke();
      g.strokeStyle = 'rgba(20,18,15,0.7)';
      g.beginPath(); g.moveTo(ax + 14, ay + 2); g.lineTo(ax + aw - 14, ay + 2); g.stroke();
    }
    rilievo(g, () => rr(g, ix - 6, iy - 6, iw + 12, ih + 12, 8), 6);
  }
  // foglie e sporco deterministici sopra le barre
  const colsFoglie = ['#a8763e', '#8a5d34', '#6e7a44', '#b8934e'];
  for (let i = 0; i < 9; i++) {
    fogliaSecca(g, ix + r() * iw * 0.92, iy + r() * ih * 0.94,
      34 + r() * 30, r() * Math.PI * 2, colsFoglie[Math.floor(r() * colsFoglie.length)]);
  }
  grana(g, ix, iy, iw, ih, seme + 33, 380, 0.12);
  [[x + 24, y + 24], [x + fw - 24, y + 24], [x + 24, y + fh - 24], [x + fw - 24, y + fh - 24]]
    .forEach(([bx, by]) => bullone(g, bx, by, 12));
}

// ------------------------------------------------------------ segni del tempo
export const VARIANTI_SEGNO = [
  'crepe', 'intonaco_scrostato', 'umidita', 'muschio',
  'colature', 'ruggine', 'toppa_intonaco', 'manifesto_strappato',
];
// Chiazza irregolare chiusa attorno a (cx,cy): punti con raggio variabile, seme fisso.
function percorsoChiazza(g, cx, cy, rx, ry, seme, irregolarita = 0.32) {
  const r = rng(seme);
  const punti = [];
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const f = 1 - irregolarita / 2 + r() * irregolarita;
    punti.push([cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f]);
  }
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const [px, py] = punti[i];
    const [nx, ny] = punti[(i + 1) % n];
    const mx = (px + nx) / 2, my = (py + ny) / 2;
    if (i === 0) g.moveTo(mx, my);
    else g.quadraticCurveTo(px, py, mx, my);
  }
  g.closePath();
  return punti;
}

function disegnaSegnoTempo(g, w, h, dati = {}) {
  const idx = indiceVariante(dati, VARIANTI_SEGNO);
  const variante = VARIANTI_SEGNO[idx];
  const seme = 9400 + idx * 389;
  const r = rng(seme);
  const cx = w / 2, cy = h / 2;

  if (variante === 'crepe') {
    // crepa principale ramificata, con filo di luce a lato
    const ramo = (x, y, ang, lunghezza, spessore, profondita) => {
      if (profondita <= 0 || lunghezza < 14) return;
      const passi = 5;
      let px = x, py = y, a = ang;
      const punti = [[px, py]];
      for (let i = 0; i < passi; i++) {
        a += (r() - 0.5) * 0.65;
        px += Math.cos(a) * (lunghezza / passi);
        py += Math.sin(a) * (lunghezza / passi);
        punti.push([px, py]);
      }
      const traccia = (dx, dy) => {
        g.beginPath();
        punti.forEach(([qx, qy], i) => (i === 0 ? g.moveTo(qx + dx, qy + dy) : g.lineTo(qx + dx, qy + dy)));
      };
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = 'rgba(255,248,232,0.5)'; g.lineWidth = spessore + 1.6;
      traccia(2, 2.4); g.stroke();
      g.strokeStyle = 'rgba(74,60,46,0.82)'; g.lineWidth = spessore;
      traccia(0, 0); g.stroke();
      // rami laterali dai punti intermedi
      for (let i = 2; i < punti.length; i++) {
        if (r() > 0.4) {
          ramo(punti[i][0], punti[i][1], a + (r() > 0.5 ? 1 : -1) * (0.55 + r() * 0.7),
            lunghezza * (0.34 + r() * 0.24), Math.max(1, spessore * 0.62), profondita - 1);
        }
      }
      ramo(px, py, a + (r() - 0.5) * 0.5, lunghezza * 0.55, Math.max(1, spessore * 0.78), profondita - 1);
    };
    ramo(w * 0.3, h * 0.03, Math.PI / 2 - 0.22, h * 0.56, 5.6, 4);
    ramo(w * 0.76, h * 0.08, Math.PI / 2 + 0.38, h * 0.44, 4.6, 3);
    // alone di polvere lungo la crepa
    macchie(g, w * 0.12, h * 0.1, w * 0.76, h * 0.8, seme + 3, 6, 0.05);
    return;
  }

  if (variante === 'intonaco_scrostato') {
    // sotto: mattoni/pietra dentro la chiazza
    g.save();
    percorsoChiazza(g, cx, cy, w * 0.4, h * 0.36, seme);
    g.clip();
    g.fillStyle = '#a08b74'; g.fillRect(0, 0, w, h); // malta
    const bh = 44, bw = 104;
    const colsMattone = ['#a8684e', '#9a5a44', '#b47a58', '#8f5240', '#a06a52'];
    let riga = 0;
    for (let yy = cy - h * 0.42; yy < cy + h * 0.42; yy += bh, riga++) {
      const off = (riga % 2) * bw * 0.5;
      for (let xx = cx - w * 0.48 - off; xx < cx + w * 0.48; xx += bw) {
        const col = colsMattone[Math.floor(r() * colsMattone.length)];
        pannello(g, xx + 4, yy + 4, bw - 8, bh - 8, chiaro(col, 0.14), scuro(col, 0.2), 5);
      }
    }
    grana(g, 0, 0, w, h, seme + 6, 900, 0.1);
    // ombra interna in alto (intonaco che sovrasta)
    g.fillStyle = gradV(g, cy - h * 0.38, cy - h * 0.1, 'rgba(60,46,32,0.4)', 'rgba(60,46,32,0)');
    g.fillRect(0, cy - h * 0.38, w, h * 0.28);
    g.restore();
    // bordo di intonaco sollevato: spessore chiaro con ombra
    percorsoChiazza(g, cx, cy, w * 0.4, h * 0.36, seme);
    g.strokeStyle = 'rgba(70,56,40,0.45)'; g.lineWidth = 13; g.stroke();
    percorsoChiazza(g, cx, cy, w * 0.4, h * 0.36, seme);
    g.strokeStyle = '#e9dcbc'; g.lineWidth = 9; g.stroke();
    percorsoChiazza(g, cx, cy, w * 0.4, h * 0.36, seme);
    g.strokeStyle = 'rgba(255,250,236,0.75)'; g.lineWidth = 3; g.stroke();
    // piccole chiazze satelliti e briciole sotto
    for (let i = 0; i < 4; i++) {
      const px = cx + (r() - 0.5) * w * 0.85, py = cy + (r() - 0.5) * h * 0.8;
      percorsoChiazza(g, px, py, 22 + r() * 30, 16 + r() * 22, seme + 20 + i * 7, 0.45);
      g.fillStyle = 'rgba(160,120,92,0.75)'; g.fill();
      g.strokeStyle = 'rgba(233,220,188,0.8)'; g.lineWidth = 4; g.stroke();
    }
    for (let i = 0; i < 26; i++) {
      g.globalAlpha = 0.25 + r() * 0.4;
      g.fillStyle = r() > 0.5 ? '#c9b894' : '#a8684e';
      cerchio(g, cx + (r() - 0.5) * w * 0.7, cy + h * 0.4 + r() * h * 0.09, 1.6 + r() * 3.4);
      g.fill();
    }
    g.globalAlpha = 1;
    return;
  }

  if (variante === 'umidita') {
    // salita dal basso con fronte irregolare e alone
    const fronte = (scala, alfa, col) => {
      g.beginPath();
      g.moveTo(-6, h + 6);
      const n = 14;
      for (let i = 0; i <= n; i++) {
        const px = (w / n) * i;
        const py = h * (1 - 0.52 * scala) + Math.sin(i * 1.1 + seme) * h * 0.026
          + (rng(seme + i * 13)() - 0.5) * h * 0.034;
        if (i === 0) g.lineTo(px - 6, py);
        else {
          const qx = (w / n) * (i - 0.5);
          g.quadraticCurveTo(qx, py - h * 0.05, px, py);
        }
      }
      g.lineTo(w + 6, h + 6);
      g.closePath();
      const gr = g.createLinearGradient(0, h * (1 - 0.62 * scala), 0, h);
      gr.addColorStop(0, `rgba(${col},0)`);
      gr.addColorStop(0.35, `rgba(${col},${alfa * 0.55})`);
      gr.addColorStop(1, `rgba(${col},${alfa})`);
      g.fillStyle = gr; g.fill();
    };
    fronte(1.12, 0.3, '122,116,84');   // alone chiaro più alto
    fronte(0.92, 0.5, '96,92,66');     // corpo umido
    fronte(0.6, 0.55, '72,72,54');     // base più scura/verdastra
    // linea di sale biancastra sul fronte
    g.strokeStyle = 'rgba(244,240,226,0.3)'; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath();
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const px = (w / n) * i;
      const py = h * 0.52 + Math.sin(i * 1.1 + seme) * h * 0.026 + (rng(seme + i * 13)() - 0.5) * h * 0.034;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.stroke();
    // efflorescenze e macchie scure
    for (let i = 0; i < 60; i++) {
      const px = r() * w, py = h * 0.45 + r() * h * 0.55;
      g.globalAlpha = 0.1 + r() * 0.3;
      g.fillStyle = r() > 0.55 ? '#f2ecd8' : '#4e5040';
      ellisse(g, px, py, 3 + r() * 13, 2 + r() * 7); g.fill();
    }
    g.globalAlpha = 1;
    grana(g, 0, h * 0.45, w, h * 0.55, seme + 8, 500, 0.08);
    return;
  }

  if (variante === 'muschio') {
    // macchie morbide verdi, più dense in basso e in un angolo
    const blob = (bx, by, br, alfa) => {
      const gr = g.createRadialGradient(bx, by, 0, bx, by, br);
      gr.addColorStop(0, `rgba(84,112,62,${alfa})`);
      gr.addColorStop(0.65, `rgba(102,130,72,${alfa * 0.55})`);
      gr.addColorStop(1, 'rgba(102,130,72,0)');
      g.fillStyle = gr;
      ellisse(g, bx, by, br, br * (0.62 + r() * 0.3)); g.fill();
    };
    for (let i = 0; i < 46; i++) {
      const t = r();
      const bx = cx + (r() - 0.5) * w * 0.86;
      const by = h * (0.34 + t * t * 0.62);
      blob(bx, by, 16 + r() * 46, 0.22 + r() * 0.36);
    }
    // ciuffetti più scuri e puntini chiari
    for (let i = 0; i < 240; i++) {
      const px = cx + (r() - 0.5) * w * 0.88;
      const py = h * 0.36 + Math.pow(r(), 0.6) * h * 0.6;
      g.globalAlpha = 0.25 + r() * 0.5;
      g.fillStyle = ['#4e6e3e', '#6b8f52', '#86a862', '#3e5c34'][Math.floor(r() * 4)];
      cerchio(g, px, py, 1.6 + r() * 4.6); g.fill();
    }
    g.globalAlpha = 1;
    // alone umido sotto il muschio
    const gr = g.createRadialGradient(cx, h * 0.9, 10, cx, h * 0.9, w * 0.52);
    gr.addColorStop(0, 'rgba(80,86,62,0.34)'); gr.addColorStop(1, 'rgba(80,86,62,0)');
    g.fillStyle = gr; ellisse(g, cx, h * 0.9, w * 0.52, h * 0.24); g.fill();
    return;
  }

  if (variante === 'colature') {
    // ombra del davanzale in alto
    g.fillStyle = gradV(g, 6, 64, 'rgba(70,58,44,0.4)', 'rgba(70,58,44,0)');
    g.fillRect(w * 0.08, 6, w * 0.84, 58);
    g.fillStyle = 'rgba(70,58,44,0.32)';
    g.fillRect(w * 0.08, 6, w * 0.84, 7);
    // strisce verticali di sporco che sfumano
    for (let i = 0; i < 15; i++) {
      const sx = w * (0.12 + r() * 0.76);
      const sw = 12 + r() * 30;
      const sl = h * (0.34 + r() * 0.58);
      const gr = g.createLinearGradient(0, 12, 0, 12 + sl);
      const forza = 0.13 + r() * 0.2;
      gr.addColorStop(0, `rgba(88,74,56,${forza})`);
      gr.addColorStop(0.7, `rgba(88,74,56,${forza * 0.45})`);
      gr.addColorStop(1, 'rgba(88,74,56,0)');
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(sx - sw / 2, 12);
      g.lineTo(sx + sw / 2, 12);
      g.quadraticCurveTo(sx + sw * 0.42, 12 + sl * 0.72, sx + sw * 0.3, 12 + sl);
      g.quadraticCurveTo(sx, 12 + sl + sw * 0.22, sx - sw * 0.3, 12 + sl);
      g.quadraticCurveTo(sx - sw * 0.42, 12 + sl * 0.72, sx - sw / 2, 12);
      g.fill();
      // goccia scura alla sorgente
      g.fillStyle = `rgba(70,58,44,${forza + 0.14})`;
      ellisse(g, sx, 16, sw * 0.42, 6); g.fill();
    }
    macchie(g, w * 0.08, h * 0.1, w * 0.84, h * 0.8, seme + 5, 6, 0.06);
    return;
  }

  if (variante === 'ruggine') {
    // punto sorgente in alto (chiodo/ferro) e colata arancio-marrone
    const sx = cx + (r() - 0.5) * 40, sy = h * 0.14;
    for (let i = 0; i < 11; i++) {
      const ox = sx + (r() - 0.5) * 128;
      const sw = 6 + r() * 24;
      const sl = h * (0.4 + r() * 0.5);
      const gr = g.createLinearGradient(0, sy, 0, sy + sl);
      const forza = 0.34 + r() * 0.36;
      gr.addColorStop(0, `rgba(156,84,40,${forza})`);
      gr.addColorStop(0.55, `rgba(172,102,52,${forza * 0.55})`);
      gr.addColorStop(1, 'rgba(172,102,52,0)');
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(ox - sw / 2, sy);
      g.lineTo(ox + sw / 2, sy);
      g.quadraticCurveTo(ox + sw * 0.3, sy + sl * 0.72, ox + (r() - 0.5) * 16, sy + sl);
      g.quadraticCurveTo(ox - sw * 0.3, sy + sl * 0.72, ox - sw / 2, sy);
      g.fill();
    }
    // alone aranciato attorno alla sorgente
    const grA = g.createRadialGradient(sx, sy, 2, sx, sy, 120);
    grA.addColorStop(0, 'rgba(166,92,44,0.55)'); grA.addColorStop(1, 'rgba(166,92,44,0)');
    g.fillStyle = grA; ellisse(g, sx, sy + 34, 150, 150); g.fill();
    // testa di chiodo arrugginita
    const grC = g.createRadialGradient(sx - 5, sy - 6, 2, sx, sy, 22);
    grC.addColorStop(0, '#b47a4e'); grC.addColorStop(0.6, '#7d4a2c'); grC.addColorStop(1, '#4e2e1c');
    g.fillStyle = grC; cerchio(g, sx, sy, 17); g.fill();
    g.strokeStyle = 'rgba(52,32,20,0.7)'; g.lineWidth = 3.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(sx - 9, sy + 1); g.lineTo(sx + 9, sy - 2); g.stroke();
    // schizzi e granuli
    for (let i = 0; i < 90; i++) {
      const px = sx + (r() - 0.5) * w * 0.5;
      const py = sy + r() * h * 0.78;
      g.globalAlpha = 0.16 + r() * 0.4;
      g.fillStyle = r() > 0.4 ? '#a8683a' : '#7d4a2c';
      cerchio(g, px, py, 1.4 + r() * 4); g.fill();
    }
    g.globalAlpha = 1;
    return;
  }

  if (variante === 'toppa_intonaco') {
    // rettangolo irregolare di intonaco più chiaro, bordi e cazzuolate
    const x = w * 0.16, y = h * 0.2, tw = w * 0.68, th = h * 0.58;
    const percorso = (espansione) => {
      const rr2 = rng(seme);
      const punti = [];
      const nX = 7, nY = 6;
      for (let i = 0; i <= nX; i++) punti.push([x - espansione + (tw + espansione * 2) * (i / nX), y - espansione + (rr2() - 0.5) * 15]);
      for (let i = 1; i <= nY; i++) punti.push([x + tw + espansione + (rr2() - 0.5) * 15, y - espansione + (th + espansione * 2) * (i / nY)]);
      for (let i = nX - 1; i >= 0; i--) punti.push([x - espansione + (tw + espansione * 2) * (i / nX), y + th + espansione + (rr2() - 0.5) * 15]);
      for (let i = nY - 1; i >= 1; i--) punti.push([x - espansione + (rr2() - 0.5) * 15, y - espansione + (th + espansione * 2) * (i / nY)]);
      g.beginPath();
      punti.forEach(([px, py], i) => {
        const [nx, ny] = punti[(i + 1) % punti.length];
        const mx = (px + nx) / 2, my = (py + ny) / 2;
        if (i === 0) g.moveTo(mx, my); else g.quadraticCurveTo(px, py, mx, my);
      });
      g.closePath();
    };
    // ombra del bordo sollevato
    g.save(); g.translate(5, 8);
    percorso(2); g.fillStyle = 'rgba(80,66,48,0.35)'; g.fill();
    g.restore();
    percorso(0);
    const gr = g.createLinearGradient(x, y, x + tw, y + th);
    gr.addColorStop(0, '#f0e4c8'); gr.addColorStop(0.55, '#e6d8b8'); gr.addColorStop(1, '#d8c8a4');
    g.fillStyle = gr; g.fill();
    g.save(); percorso(0); g.clip();
    // cazzuolate: archi di luce/ombra
    for (let i = 0; i < 9; i++) {
      const ax = x + r() * tw, ay = y + r() * th, ar = 36 + r() * 88;
      g.strokeStyle = r() > 0.5 ? 'rgba(255,250,236,0.16)' : 'rgba(150,130,100,0.14)';
      g.lineWidth = 10 + r() * 16; g.lineCap = 'round';
      g.beginPath();
      g.arc(ax, ay, ar, r() * Math.PI * 2, r() * Math.PI * 2 + 1.1 + r() * 1.3);
      g.stroke();
    }
    grana(g, x, y, tw, th, seme + 4, 800, 0.07);
    macchie(g, x, y + th * 0.5, tw, th * 0.5, seme + 9, 4, 0.06);
    g.restore();
    // bordo: filo scuro + luce
    percorso(0);
    g.strokeStyle = 'rgba(120,104,80,0.55)'; g.lineWidth = 3.4; g.stroke();
    percorso(-5);
    g.strokeStyle = 'rgba(255,250,236,0.5)'; g.lineWidth = 2.2; g.stroke();
    // crepetta dal bordo
    g.strokeStyle = 'rgba(110,94,72,0.6)'; g.lineWidth = 2; g.lineCap = 'round';
    g.beginPath();
    let px = x + tw * 0.72, py = y + th;
    g.moveTo(px, py);
    for (let i = 0; i < 4; i++) { px += (r() - 0.3) * 36; py += 20 + r() * 22; g.lineTo(px, py); }
    g.stroke();
    return;
  }

  // manifesto_strappato
  const pezzo = (px, py, pw, ph, ang, colFondo, colAccento, semePezzo) => {
    const rp = rng(semePezzo);
    g.save(); g.translate(px, py); g.rotate(ang);
    // ombra del lembo
    g.save(); g.translate(6, 9);
    g.fillStyle = 'rgba(80,66,48,0.3)';
    g.beginPath();
    g.moveTo(-pw / 2, -ph / 2); g.lineTo(pw / 2, -ph / 2); g.lineTo(pw / 2, ph / 2); g.lineTo(-pw / 2, ph / 2);
    g.closePath(); g.fill();
    g.restore();
    // carta con due bordi strappati a zigzag
    const strappo = (x0, y0, x1, y1, n) => {
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        const jx = (rp() - 0.5) * 30, jy = (rp() - 0.5) * 30;
        g.lineTo(x0 + (x1 - x0) * t + (i < n ? jx : 0), y0 + (y1 - y0) * t + (i < n ? jy : 0));
      }
    };
    const percorsoCarta = () => {
      const rp2 = rng(semePezzo + 1);
      const strappo2 = (x0, y0, x1, y1, n) => {
        for (let i = 1; i <= n; i++) {
          const t = i / n;
          const jx = (rp2() - 0.5) * 30, jy = (rp2() - 0.5) * 30;
          g.lineTo(x0 + (x1 - x0) * t + (i < n ? jx : 0), y0 + (y1 - y0) * t + (i < n ? jy : 0));
        }
      };
      g.beginPath();
      g.moveTo(-pw / 2, -ph / 2);
      strappo2(-pw / 2, -ph / 2, pw / 2, -ph / 2, 7);
      g.lineTo(pw / 2, ph / 2);
      strappo2(pw / 2, ph / 2, -pw / 2, ph / 2, 7);
      g.closePath();
    };
    percorsoCarta();
    const gr = g.createLinearGradient(-pw / 2, -ph / 2, pw / 2, ph / 2);
    gr.addColorStop(0, chiaro(colFondo, 0.16)); gr.addColorStop(1, scuro(colFondo, 0.16));
    g.fillStyle = gr; g.fill();
    g.save(); g.clip();
    // frammento di grafica: banda colorata, sole geometrico, righe di testo illeggibile
    g.fillStyle = rgba(colAccento, 0.82);
    g.fillRect(-pw / 2, -ph / 2, pw, ph * 0.24);
    g.fillStyle = 'rgba(255,250,238,0.9)';
    for (let i = 0; i < 3; i++) {
      g.fillRect(-pw * 0.36 + rp() * 18, -ph * 0.42 + i * ph * 0.07, pw * (0.44 + rp() * 0.24), ph * 0.034);
    }
    // colline geometriche da manifesto turistico
    g.fillStyle = rgba(colAccento, 0.5);
    g.beginPath();
    g.moveTo(-pw / 2, ph * 0.14);
    g.quadraticCurveTo(-pw * 0.18, -ph * 0.1, pw * 0.12, ph * 0.08);
    g.quadraticCurveTo(pw * 0.34, ph * 0.2, pw / 2, ph * 0.1);
    g.lineTo(pw / 2, ph * 0.16); g.lineTo(-pw / 2, ph * 0.16);
    g.closePath(); g.fill();
    cerchio(g, pw * 0.3, -ph * 0.02, ph * 0.09);
    g.fillStyle = 'rgba(227,179,78,0.75)'; g.fill();
    g.fillStyle = 'rgba(90,80,66,0.55)';
    for (let i = 0; i < 6; i++) {
      g.fillRect(-pw * 0.4, ph * (0.16 + i * 0.075), pw * (0.5 + rp() * 0.32), 4.6);
    }
    // ingiallimento e macchie di colla
    grana(g, -pw / 2, -ph / 2, pw, ph, semePezzo + 3, 240, 0.08);
    macchie(g, -pw / 2, -ph / 2, pw, ph, semePezzo + 6, 2, 0.06);
    g.restore();
    // bordo strappato chiaro
    percorsoCarta();
    g.strokeStyle = 'rgba(255,252,244,0.75)'; g.lineWidth = 2.6; g.stroke();
    // lembo ripiegato in un angolo
    g.fillStyle = 'rgba(226,214,188,0.95)';
    g.beginPath();
    g.moveTo(pw / 2, ph / 2 - ph * 0.2);
    g.lineTo(pw / 2 - pw * 0.2, ph / 2);
    g.lineTo(pw / 2 - pw * 0.2, ph / 2 - ph * 0.2);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(140,124,100,0.5)'; g.lineWidth = 1.8; g.stroke();
    g.restore();
  };
  // colla residua sul muro
  macchie(g, w * 0.08, h * 0.08, w * 0.84, h * 0.84, seme + 11, 7, 0.09);
  pezzo(cx - w * 0.05, cy - h * 0.1, w * 0.62, h * 0.56, -0.035, '#f0e6d0', '#a35d43', seme + 21);
  pezzo(cx + w * 0.17, cy + h * 0.26, w * 0.44, h * 0.36, 0.07, '#e6e2d2', '#4e6e8f', seme + 31);
  pezzo(cx - w * 0.3, cy + h * 0.32, w * 0.3, h * 0.26, -0.12, '#efe2cc', '#6b7f5e', seme + 41);
}

// ------------------------------------------------------------ tende da sole
export const VARIANTI_TENDA = ['terracotta', 'verde salvia', 'blu polvere', 'ocra'];
const TENDE_SOLE = [
  { riga: '#b06a4e', fondo: '#f2e6d2' },
  { riga: '#7d9271', fondo: '#f2eedc' },
  { riga: '#6e8aa8', fondo: '#f4f1e6' },
  { riga: '#c29a4b', fondo: '#f6ecd4' },
];

function disegnaTendaSole(g, w, h, dati = {}) {
  const idx = indiceVariante(dati, VARIANTI_TENDA);
  const cfg = TENDE_SOLE[idx];
  const seme = 10200 + idx * 197;
  const r = rng(seme);
  const x = w * 0.04, tw = w * 0.92;
  const yTop = h * 0.1, yBordo = h * 0.66; // telo inclinato visto di fronte, bordo basso
  const onde = 12, passoOnda = tw / onde;
  const yValance = h * 0.9;

  // ombra morbida sotto la tenda
  g.fillStyle = gradV(g, yValance - 8, h, 'rgba(70,56,40,0.34)', 'rgba(70,56,40,0)');
  g.fillRect(x + 10, yValance - 8, tw - 20, h - yValance + 8);
  ombra(g, w / 2, h - 6, tw * 0.5, 18, 0.24);

  // bracci metallici laterali (dietro il telo, spuntano ai lati)
  g.strokeStyle = '#7d838c'; g.lineWidth = 9; g.lineCap = 'round';
  [-1, 1].forEach((lato) => {
    const bx = lato < 0 ? x + 8 : x + tw - 8;
    g.beginPath();
    g.moveTo(bx, yTop + 26);
    g.quadraticCurveTo(bx + lato * 16, h * 0.52, bx, yBordo + 4);
    g.stroke();
    g.strokeStyle = '#565c64'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(bx + lato * 3, yTop + 30); g.lineTo(bx + lato * 3, yBordo); g.stroke();
    g.strokeStyle = '#7d838c'; g.lineWidth = 9;
    cerchio(g, bx, yBordo + 4, 8); g.fillStyle = '#565c64'; g.fill();
  });

  // telo a righe con pieghe: ogni riga è una striscia con sfumatura di piega
  const righe = 16, passoRiga = tw / righe;
  const percorsoTelo = () => {
    g.beginPath();
    g.moveTo(x, yTop);
    g.lineTo(x + tw, yTop);
    g.lineTo(x + tw, yBordo);
    // orlo a onde della mantovana
    for (let i = onde; i > 0; i--) {
      const ox = x + passoOnda * i, ox0 = x + passoOnda * (i - 1);
      g.quadraticCurveTo((ox + ox0) / 2, yValance, ox0, yBordo);
    }
    g.closePath();
  };
  g.save();
  percorsoTelo(); g.clip();
  for (let i = 0; i < righe; i++) {
    const col = i % 2 === 0 ? cfg.riga : cfg.fondo;
    const sx = x + i * passoRiga;
    // piega: luce al centro della riga, ombra ai bordi; più scuro in basso (inclinazione)
    const gr = g.createLinearGradient(sx, 0, sx + passoRiga, 0);
    gr.addColorStop(0, scuro(col, 0.3));
    gr.addColorStop(0.42, chiaro(col, 0.16));
    gr.addColorStop(0.72, col);
    gr.addColorStop(1, scuro(col, 0.34));
    g.fillStyle = gr;
    g.fillRect(sx, yTop - 4, passoRiga + 1, yValance - yTop + 8);
  }
  // velatura verticale: luce in alto, ombra verso il bordo
  g.fillStyle = gradV(g, yTop, yValance, 'rgba(255,246,226,0.2)', 'rgba(80,62,44,0.26)');
  g.fillRect(x, yTop, tw, yValance - yTop);
  // cuciture tra le righe
  g.strokeStyle = 'rgba(90,72,52,0.28)'; g.lineWidth = 1.8;
  for (let i = 1; i < righe; i++) {
    g.beginPath(); g.moveTo(x + i * passoRiga, yTop); g.lineTo(x + i * passoRiga, yValance); g.stroke();
  }
  // linea d'ombra dove il telo si piega nella mantovana
  g.fillStyle = gradV(g, yBordo - 16, yBordo + 14, 'rgba(80,62,44,0)', 'rgba(80,62,44,0.34)');
  g.fillRect(x, yBordo - 16, tw, 30);
  g.fillStyle = 'rgba(255,250,238,0.3)';
  g.fillRect(x, yBordo + 12, tw, 3.4);
  // sporco leggero e scoloritura irregolare
  grana(g, x, yTop, tw, yValance - yTop, seme + 4, 650, 0.06);
  macchie(g, x, yBordo - 30, tw, yValance - yBordo + 30, seme + 8, 5, 0.07);
  g.restore();
  // guance laterali in ombra: suggeriscono il piano inclinato
  [-1, 1].forEach((lato) => {
    const gx = lato < 0 ? x : x + tw;
    const gr = g.createLinearGradient(gx, 0, gx - lato * tw * 0.09, 0);
    gr.addColorStop(0, 'rgba(70,54,40,0.42)'); gr.addColorStop(1, 'rgba(70,54,40,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(gx, yTop);
    g.lineTo(gx - lato * tw * 0.09, yBordo);
    g.lineTo(gx, yBordo);
    g.closePath(); g.fill();
  });
  // orlo a onde: filo di luce
  percorsoTelo();
  g.strokeStyle = 'rgba(120,96,70,0.45)'; g.lineWidth = 2.6; g.stroke();
  // frangia sottile sotto le onde
  g.strokeStyle = rgba(scuro(cfg.riga, 0.1), 0.75); g.lineWidth = 2.4; g.lineCap = 'round';
  for (let i = 0; i < onde; i++) {
    const ox0 = x + passoOnda * i;
    for (let f = 1; f < 6; f++) {
      const fx = ox0 + (passoOnda / 6) * f;
      const fy = yBordo + Math.sin((f / 6) * Math.PI) * (yValance - yBordo) * 0.92;
      g.beginPath(); g.moveTo(fx, fy - 2); g.lineTo(fx, fy + 9); g.stroke();
    }
  }
  // barra frontale e rullo superiore
  pannello(g, x - 6, yBordo - 9, tw + 12, 13, '#b9bcc0', '#6f747c', 6);
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(x, yBordo - 7, tw, 3);
  const grRullo = g.createLinearGradient(0, yTop - 20, 0, yTop + 12);
  grRullo.addColorStop(0, '#c9ccd2'); grRullo.addColorStop(0.5, '#8f959e'); grRullo.addColorStop(1, '#565c64');
  rr(g, x - 10, yTop - 20, tw + 20, 30, 14); g.fillStyle = grRullo; g.fill();
  // stoffa avvolta sul rullo: accenno righe
  g.save(); rr(g, x - 10, yTop - 20, tw + 20, 30, 14); g.clip();
  for (let i = 0; i < righe; i++) {
    if (i % 2) continue;
    g.fillStyle = rgba(cfg.riga, 0.5);
    g.fillRect(x + i * passoRiga, yTop - 20, passoRiga, 30);
  }
  g.fillStyle = gradV(g, yTop - 20, yTop + 10, 'rgba(255,255,255,0.4)', 'rgba(60,52,44,0.3)');
  g.fillRect(x - 10, yTop - 20, tw + 20, 30);
  g.restore();
  // tappi laterali del rullo
  [-1, 1].forEach((lato) => {
    const tx = lato < 0 ? x - 14 : x + tw + 14;
    const gr = g.createRadialGradient(tx - 4, yTop - 10, 2, tx, yTop - 5, 20);
    gr.addColorStop(0, '#d8dbe0'); gr.addColorStop(1, '#565c64');
    g.fillStyle = gr; cerchio(g, tx, yTop - 5, 16); g.fill();
  });
}

// ------------------------------------------------------------ export
export const DISEGNI = {
  vetrina: {
    larghezza: 1024, altezza: 768, tipi: TIPI_VETRINA, disegna: disegnaVetrina,
  },
  portone: {
    larghezza: 512, altezza: 1024, varianti: VARIANTI_PORTONE, disegna: disegnaPortone,
  },
  finestra: {
    larghezza: 512, altezza: 768, varianti: VARIANTI_FINESTRA, disegna: disegnaFinestra,
  },
  targa_via: {
    larghezza: 512, altezza: 256, disegna: disegnaTargaVia,
  },
  numero_civico: {
    larghezza: 256, altezza: 256, disegna: disegnaNumeroCivico,
  },
  tombino: {
    larghezza: 512, altezza: 512, varianti: VARIANTI_TOMBINO, disegna: disegnaTombino,
  },
  griglia_scolo: {
    larghezza: 512, altezza: 512, varianti: VARIANTI_GRIGLIA, disegna: disegnaGrigliaScolo,
  },
  segno_tempo: {
    larghezza: 512, altezza: 512, varianti: VARIANTI_SEGNO, disegna: disegnaSegnoTempo,
  },
  tenda_sole: {
    larghezza: 1024, altezza: 256, varianti: VARIANTI_TENDA, disegna: disegnaTendaSole,
  },
};
