// Stazione ferroviaria storica italiana (primo Novecento) — La Rossa dei Borghi (contributi/gemini)
// 11 modelli (PIANO.md + FINITURE.md):
//   atrio_stazione, biglietteria, biglietteria_automatica, tornelli, tabellone_treni,
//   sottopasso, scala_mobile, edicola, bar_stazione, sala_attesa, panchina_binario.
// Metri, Y verso l'alto, pavimento piano a y = 0, centro x = 0 / z = 0, fronte +Z.
// Pareti modulari: parete_nord, parete_sud, parete_est, parete_ovest.
// Porte scorrevoli: anta_sx, anta_dx. Tabellone: schermo + userData.scrivi(righe).
// Max 5 materiali condivisi (edifici), max 4 (banchi/edicola/bar/scala/tornelli), max 3 (arredi piccoli).
// Mappe colore + rugosità su canvas (<=1024), vertexColors AO negli angoli, spigoli smussati.
// Niente luci Three.js, niente timer, niente marchi o stazioni reali.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DET = { alta: 2, media: 1, leggera: 0 };
const det = q => (q in DET ? DET[q] : 1);
const seg = (q, a, m, l) => (q === 'alta' ? a : q === 'leggera' ? l : m);

// ============================================================================
// GENERATORE TEXTURE PROCEDURALI (COLORE + RUGOSITÀ, MAX 1024x1024)
// ============================================================================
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

// Usura, micro-grana e patinatura verticale (ZERO bolle tonde!)
function aggiungiPatina(g, x0, y0, w, h, seed, alpha = 0.055, count = 420) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const px = x0 + r() * w, py = y0 + r() * h;
    const sw = 1.5 + r() * 7, sh = 1.5 + r() * 7;
    g.fillStyle = r() > 0.45
      ? `rgba(42,32,22,${(r() * alpha).toFixed(3)})`
      : `rgba(255,248,234,${(r() * alpha * 0.72).toFixed(3)})`;
    g.fillRect(px, py, sw, sh);
  }
  // Colature sottili sotto cornicioni e sporco di risalita dal basso
  for (let i = 0; i < 40; i++) {
    const px = x0 + r() * w;
    g.fillStyle = `rgba(52,38,24,${(0.03 + r() * alpha).toFixed(3)})`;
    g.fillRect(px, y0, 2 + r() * 4, 18 + r() * (h * 0.25));
  }
  const gBot = g.createLinearGradient(0, y0 + h * 0.76, 0, y0 + h);
  gBot.addColorStop(0, 'rgba(32,26,20,0)');
  gBot.addColorStop(1, `rgba(32,26,20,${(alpha * 2.5).toFixed(3)})`);
  g.fillStyle = gBot;
  g.fillRect(x0, y0 + h * 0.76, w, h * 0.24);
}

const TEX = {
  // 1) Atlante pietra, intonaco ocra, travertino, marmo a disegno e piastrelle sottopasso (1024x1024)
  pietra: texCanvas(1024, 1024, (g) => {
    const r = rng(401);
    // Q_TL: Intonaco ocra italiano primo Novecento (grana fine, velature calde, zero bolle!)
    const grO = g.createLinearGradient(0, 0, 0, 512);
    grO.addColorStop(0, '#c8934b'); grO.addColorStop(0.55, '#d29e54'); grO.addColorStop(1, '#b9833e');
    g.fillStyle = grO; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 8) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,235,195,0.035)' : 'rgba(92,58,24,0.04)';
      g.fillRect(0, y, 512, 4 + r() * 6);
    }
    aggiungiPatina(g, 0, 0, 512, 512, 402, 0.055, 520);

    // Q_TR: Travertino romano venato con conci orizzontali
    g.fillStyle = '#ddd3be'; g.fillRect(512, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      const sh = Math.round((r() - 0.5) * 14);
      g.fillStyle = `rgb(${220 + sh},${209 + sh},${188 + sh})`;
      g.fillRect(512, y + 2, 512, 60);
      for (let k = 0; k < 14; k++) {
        g.fillStyle = r() > 0.5 ? 'rgba(130,115,92,0.16)' : 'rgba(255,250,240,0.18)';
        g.fillRect(512 + r() * 440, y + 6 + r() * 48, 22 + r() * 75, 1.8 + r() * 2.2);
      }
      g.fillStyle = 'rgba(85,74,58,0.44)'; g.fillRect(512, y, 512, 2.5);
      const off = (Math.floor(y / 64) % 2) * 128;
      for (let x = 512 + off; x < 1024; x += 256) g.fillRect(x, y, 2.5, 64);
    }
    aggiungiPatina(g, 512, 0, 512, 512, 403, 0.04, 280);

    // Q_BL: Pavimento in marmo storico a losanghe geometriche (bianco Carrara, rosso Verona, grigio Bardiglio)
    g.fillStyle = '#dedad1'; g.fillRect(0, 512, 512, 512);
    const nM = 4, sM = 512 / nM;
    for (let iy = 0; iy < nM; iy++) {
      for (let ix = 0; ix < nM; ix++) {
        const x0 = ix * sM, y0 = 512 + iy * sM;
        const sh = Math.round((r() - 0.5) * 10);
        g.fillStyle = `rgb(${224 + sh},${219 + sh},${210 + sh})`;
        g.fillRect(x0 + 2, y0 + 2, sM - 4, sM - 4);
        g.strokeStyle = 'rgba(128,122,112,0.22)'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(x0 + 8, y0 + r() * sM); g.quadraticCurveTo(x0 + sM * 0.5, y0 + r() * sM, x0 + sM - 8, y0 + r() * sM); g.stroke();
        // Losanga colorata al centro
        g.fillStyle = (ix + iy) % 2 === 0 ? '#6e2a28' : '#2e3844';
        g.beginPath();
        g.moveTo(x0 + sM * 0.5, y0 + sM * 0.30);
        g.lineTo(x0 + sM * 0.70, y0 + sM * 0.5);
        g.lineTo(x0 + sM * 0.5, y0 + sM * 0.70);
        g.lineTo(x0 + sM * 0.30, y0 + sM * 0.5);
        g.closePath(); g.fill();
      }
    }
    g.strokeStyle = '#6e2a28'; g.lineWidth = 5; g.strokeRect(10, 522, 492, 492);
    g.strokeStyle = '#2e3844'; g.lineWidth = 10; g.strokeRect(22, 534, 468, 468);
    aggiungiPatina(g, 0, 512, 512, 512, 404, 0.035, 220);

    // Q_BR: Piastrelle rettangolari diamantate con fughe nette e fascia bordeaux (per sottopasso e bar!)
    g.fillStyle = '#e5e2da'; g.fillRect(512, 512, 512, 512);
    const tW = 64, tH = 32;
    for (let row = 0; row < 16; row++) {
      const py = 512 + row * tH;
      const isBand = (row === 3 || row === 12);
      const off = (row % 2) * (tW / 2);
      for (let col = -1; col <= 8; col++) {
        const px = 512 + col * tW + off;
        const sh = Math.round((r() - 0.5) * 12);
        g.fillStyle = isBand
          ? `rgb(${112 + sh},${48 + Math.round(sh * 0.4)},${44 + Math.round(sh * 0.4)})`
          : `rgb(${228 + sh},${224 + sh},${215 + sh})`;
        g.fillRect(px + 2, py + 2, tW - 4, tH - 4);
        // Riflesso leggero di smussatura sulla piastrella
        g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(px + 3, py + 3, tW - 6, 3);
        g.fillStyle = 'rgba(40,36,32,0.16)'; g.fillRect(px + 3, py + tH - 5, tW - 6, 3);
      }
      g.fillStyle = 'rgba(72,68,62,0.52)'; g.fillRect(512, py, 512, 2.5);
    }
    aggiungiPatina(g, 512, 512, 512, 512, 405, 0.045, 240);
  }),

  pietraRough: texCanvas(512, 512, (g) => {
    const r = rng(411);
    const fq = (x, y, b, v) => {
      g.fillStyle = `rgb(${b},${b},${b})`; g.fillRect(x, y, 256, 256);
      for (let i = 0; i < 240; i++) {
        const val = Math.max(20, Math.min(245, b + Math.round((r() - 0.5) * v)));
        g.fillStyle = `rgb(${val},${val},${val})`; g.fillRect(x + r() * 248, y + r() * 248, 3 + r() * 10, 3 + r() * 8);
      }
    };
    fq(0, 0, 215, 28);     // intonaco opaco
    fq(256, 0, 175, 36);   // travertino poroso
    fq(0, 256, 62, 28);    // marmo lucido
    fq(256, 256, 76, 30);  // piastrelle ceramiche smaltate
  }, true),

  // 2) Atlante legno noce, ghisa/ferro battuto, stucco volte, verde storico, gomma scala, tastiere, neutro tint, manifesti! (1024x1024, 8 zone)
  legnoFer: texCanvas(1024, 1024, (g) => {
    const r = rng(501);
    // R0-L (v 0.75..1.0): Legno di noce caldo venato
    g.fillStyle = '#5a361e'; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 10; i++) {
      const sh = Math.round((r() - 0.5) * 18);
      g.fillStyle = `rgb(${92 + sh},${56 + Math.round(sh * 0.6)},${32 + Math.round(sh * 0.4)})`;
      g.fillRect(0, i * 26 + 1, 512, 24);
      g.fillStyle = 'rgba(22,12,6,0.34)'; g.fillRect(0, i * 26, 512, 1.8);
      for (let k = 0; k < 5; k++) {
        g.fillStyle = 'rgba(34,18,8,0.16)'; g.fillRect(0, i * 26 + 3 + r() * 18, 512, 1.4);
      }
    }
    aggiungiPatina(g, 0, 0, 512, 256, 502, 0.04, 140);

    // R0-R: Ghisa / ferro battuto antracite con riflessi metallici
    g.fillStyle = '#252a30'; g.fillRect(512, 0, 512, 256);
    for (let i = 0; i < 360; i++) {
      const v = 34 + Math.round(r() * 24);
      g.fillStyle = `rgb(${v},${v + 4},${v + 8})`; g.fillRect(512 + r() * 508, r() * 252, 3 + r() * 8, 2 + r() * 5);
    }
    aggiungiPatina(g, 512, 0, 512, 256, 503, 0.04, 140);

    // R1-L: Stucco crema per volte a cassettoni e cornici interne
    g.fillStyle = '#ede3cc'; g.fillRect(0, 256, 512, 256);
    g.strokeStyle = 'rgba(130,112,86,0.45)'; g.lineWidth = 4; g.strokeRect(18, 274, 476, 220);
    g.strokeStyle = 'rgba(176,154,118,0.45)'; g.lineWidth = 2; g.strokeRect(32, 288, 448, 192);
    aggiungiPatina(g, 0, 256, 512, 256, 504, 0.035, 140);

    // R1-R: Verde storico ferroviario (edicola liberty, radiatori, serramenti)
    g.fillStyle = '#264436'; g.fillRect(512, 256, 512, 256);
    for (let x = 512; x < 1024; x += 64) {
      g.fillStyle = 'rgba(12,24,18,0.34)'; g.fillRect(x, 256, 3, 256);
      g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x + 3, 256, 3, 256);
    }
    aggiungiPatina(g, 512, 256, 512, 256, 505, 0.045, 160);

    // R2-L: Gradini rigati scala mobile / gomma antiscivolo con riga gialla di sicurezza!
    g.fillStyle = '#30363e'; g.fillRect(0, 512, 512, 256);
    for (let x = 0; x < 512; x += 12) {
      g.fillStyle = '#48505a'; g.fillRect(x + 2, 512, 7, 256);
      g.fillStyle = '#14171c'; g.fillRect(x, 512, 3, 256);
    }
    // Bordi gialli di sicurezza ai lati e davanti
    g.fillStyle = '#e5b82e';
    g.fillRect(0, 512, 512, 18); g.fillRect(0, 750, 512, 18);
    g.fillRect(0, 512, 18, 256); g.fillRect(494, 512, 18, 256);

    // R2-R: Tastiera + tastierino PIN + fessure monete/biglietti
    g.fillStyle = '#262b33'; g.fillRect(512, 512, 512, 256);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 10; col++) {
        g.fillStyle = '#434b56'; g.fillRect(528 + col * 47, 530 + row * 48, 38, 38);
        g.fillStyle = '#dce4ee'; g.fillRect(538 + col * 47, 542 + row * 48, 16, 12);
      }
    }

    // R3-L: Neutro satinato chiaro con micro-grana (per tint RGB giornali, riviste, cibo, bottiglie, fiori!)
    g.fillStyle = '#eae6de'; g.fillRect(0, 768, 512, 256);
    for (let i = 0; i < 240; i++) {
      const v = 220 + Math.round((r() - 0.5) * 24);
      g.fillStyle = `rgb(${v},${v - 2},${v - 5})`; g.fillRect(r() * 508, 768 + r() * 252, 4 + r() * 8, 2 + r() * 4);
    }
    // Testatina e colonne stampate leggere (ottime per giornali e riviste!)
    g.fillStyle = 'rgba(28,32,40,0.22)'; g.fillRect(24, 788, 464, 34);
    g.fillStyle = 'rgba(40,42,46,0.14)';
    for (let y = 840; y < 1004; y += 16) { g.fillRect(28, y, 200, 8); g.fillRect(256, y, 224, 8); }

    // R3-R: Manifesto ferroviario vintage italiano colorato (SANTORIA / LEOLANDIA!)
    g.fillStyle = '#f2e8cf'; g.fillRect(512, 768, 512, 256);
    g.fillStyle = '#1e4b72'; g.fillRect(528, 784, 480, 148);
    // Sole caldo e colline/mare stilizzati stile manifesto anni '30
    g.fillStyle = '#e5a336'; g.beginPath(); g.arc(768, 846, 38, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#38765c'; g.beginPath(); g.moveTo(528, 932); g.lineTo(660, 868); g.lineTo(790, 916); g.lineTo(920, 858); g.lineTo(1008, 932); g.closePath(); g.fill();
    g.fillStyle = '#7e2624'; g.fillRect(528, 936, 480, 72);
    g.fillStyle = '#f8ebd0'; g.font = 'bold 34px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('VISITATE SANTORIA & LEOLANDIA', 768, 972);
  }),

  legnoFerRough: texCanvas(512, 512, (g) => {
    const r = rng(511);
    const fz = (x, y, w, h, b) => {
      g.fillStyle = `rgb(${b},${b},${b})`; g.fillRect(x, y, w, h);
      for (let i = 0; i < 120; i++) {
        const v = Math.max(25, Math.min(245, b + Math.round((r() - 0.5) * 32)));
        g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + r() * w, y + r() * h, 4 + r() * 10, 3 + r() * 8);
      }
    };
    fz(0, 0, 256, 128, 128);     // noce semilucido
    fz(256, 0, 256, 128, 145);   // ghisa
    fz(0, 128, 256, 128, 210);   // stucco opaco
    fz(256, 128, 256, 128, 130); // verde verniciato
    fz(0, 256, 256, 128, 195);   // gomma/gradini
    fz(256, 256, 256, 128, 140); // tastiera
    fz(0, 384, 256, 128, 160);   // carta/prodotti
    fz(256, 384, 256, 128, 150); // manifesti
  }, true),

  // 3) Ottone / bronzo / acciaio spazzolato con roughnessMap
  ottone: texCanvas(512, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, '#d2b26e'); grd.addColorStop(0.5, '#ba9752'); grd.addColorStop(1, '#9d7c3f');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    const r = rng(601);
    for (let y = 0; y < h; y += 2) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,244,205,0.08)' : 'rgba(55,38,14,0.08)';
      g.fillRect(0, y, w, 1.3);
    }
    aggiungiPatina(g, 0, 0, w, h, 602, 0.04, 180);
  }),
  ottoneRough: texCanvas(512, 512, (g, w, h) => {
    g.fillStyle = 'rgb(88,88,88)'; g.fillRect(0, 0, w, h);
    const r = rng(603);
    for (let y = 0; y < h; y += 3) {
      const v = 74 + Math.round(r() * 44);
      g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, w, 2);
    }
  }, true),

  // 4) Atlante luminoso: orologio romano, 5 insegne proporzionate, schermi touch/orari e globi opalini! (1024x1024)
  luce: texCanvas(1024, 1024, (g) => {
    // Metà destra alta (x 512..1024, y 0..512 -> u 0.5..1.0, v 0.5..1.0): Orologio romano monumentale
    g.fillStyle = '#f8f2e2'; g.fillRect(512, 0, 512, 512);
    const cx = 768, cy = 256, rad = 228;
    g.strokeStyle = '#2b241d'; g.lineWidth = 10; g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, rad - 16, 0, Math.PI * 2); g.stroke();
    const rom = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    g.fillStyle = '#1e1914'; g.font = 'bold 34px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      g.fillText(rom[i], cx + Math.cos(a) * (rad - 48), cy + Math.sin(a) * (rad - 48));
      g.lineWidth = 4; g.beginPath();
      g.moveTo(cx + Math.cos(a) * (rad - 14), cy + Math.sin(a) * (rad - 14));
      g.lineTo(cx + Math.cos(a) * (rad - 2), cy + Math.sin(a) * (rad - 2)); g.stroke();
    }
    g.strokeStyle = '#181410'; g.lineCap = 'round';
    g.lineWidth = 13; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - 88, cy - 60); g.stroke();
    g.lineWidth = 8;  g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 124, cy - 82); g.stroke();
    g.fillStyle = '#8d6e35'; g.beginPath(); g.arc(cx, cy, 16, 0, Math.PI * 2); g.fill();

    // Metà sinistra alta (x 0..512, y 0..512): 4 insegne 512x124 proporzionate!
    const banner = (y, bg, bord, t1, t2) => {
      g.fillStyle = bg; g.fillRect(0, y, 512, 124);
      g.strokeStyle = bord; g.lineWidth = 8; g.strokeRect(8, y + 8, 496, 108);
      g.fillStyle = '#f6e7c2'; g.font = 'bold 30px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(t1, 256, y + 48);
      g.fillStyle = '#d9b56c'; g.font = 'bold 19px sans-serif';
      g.fillText(t2, 256, y + 88);
    };
    banner(0,   '#1a2c44', '#c9a65e', 'STAZIONE CENTRALE', 'BINARI 1 - 4  ↑   •   SALA D\'ATTESA');
    banner(128, '#1e352a', '#c9a65e', 'BIGLIETTERIA', 'SPORTELLI 1 - 3   •   INFORMAZIONI');
    banner(256, '#223d30', '#d8b468', 'EDICOLA STAZIONE', 'GIORNALI  •  RIVISTE  •  LIBRI');
    banner(384, '#3a2216', '#d89b44', 'CAFFÈ DELLA STAZIONE', 'ESPRESSO  •  CORNETTI  •  PANINI');

    // Fascia bassa (y 512..1024):
    // 1) Insegna sottopasso (x 0..512, y 512..640)
    banner(512, '#142a46', '#e0b84c', 'SOTTOPASSO BINARI 1 - 4', 'USCITA PIAZZA  ←   •   BINARI  ↑');
    // 2) Vetro opalino caldo plafoniere / lampadari (x 0..256, y 644..1024)
    const grL = g.createRadialGradient(128, 834, 15, 128, 834, 180);
    grL.addColorStop(0, '#fffdf4'); grL.addColorStop(1, '#f0deb4');
    g.fillStyle = grL; g.fillRect(0, 644, 256, 380);
    // 3) Freccia verde LED tornello (x 256..512, y 644..1024)
    g.fillStyle = '#0e1814'; g.fillRect(256, 644, 256, 380);
    g.fillStyle = '#2ae07c';
    g.beginPath(); g.moveTo(384, 710); g.lineTo(460, 820); g.lineTo(418, 820); g.lineTo(418, 950); g.lineTo(350, 950); g.lineTo(350, 820); g.lineTo(308, 820); g.closePath(); g.fill();
    // 4) Schermo touch biglietteria / quadro orari (x 512..1024, y 512..1024)
    g.fillStyle = '#0e1b2c'; g.fillRect(512, 512, 512, 512);
    g.fillStyle = '#1c426e'; g.fillRect(512, 512, 512, 74);
    g.fillStyle = '#ffd55a'; g.font = 'bold 28px sans-serif'; g.textAlign = 'center';
    g.fillText('ACQUISTO BIGLIETTI  •  ORARI', 768, 550);
    const dest = ['BONILAND   09:20   BIN. 1', 'OLILAND    09:35   BIN. 2', 'LEOLANDIA  09:50   BIN. 3', 'SANTORIA   10:15   BIN. 4'];
    g.textAlign = 'left'; g.font = 'bold 24px monospace';
    dest.forEach((d, i) => {
      g.fillStyle = i % 2 === 0 ? '#1d3654' : '#162a42';
      g.fillRect(536, 610 + i * 76, 464, 60);
      g.fillStyle = '#f2f6fa'; g.fillText(d, 554, 642 + i * 76);
    });
    g.fillStyle = '#24985a'; g.fillRect(536, 926, 220, 68);
    g.fillStyle = '#c44234'; g.fillRect(780, 926, 220, 68);
    g.fillStyle = '#ffffff'; g.font = 'bold 24px sans-serif'; g.textAlign = 'center';
    g.fillText('CONFERMA', 646, 960); g.fillText('ANNULLA', 890, 960);
  }),
};

// ESATTAMENTE 5 MATERIALI CONDIVISI (tutti con vertexColors per AO negli angoli + tint!)
const MATS = {
  pietra:   new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.pietra, roughnessMap: TEX.pietraRough, roughness: 1.0, metalness: 0.04, vertexColors: true }),
  legnoFer: new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.legnoFer, roughnessMap: TEX.legnoFerRough, roughness: 1.0, metalness: 0.22, vertexColors: true }),
  vetro:    new THREE.MeshStandardMaterial({ color: 0x86aec2, roughness: 0.08, metalness: 0.20, transparent: true, opacity: 0.36, vertexColors: true }),
  ottone:   new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.ottone, roughnessMap: TEX.ottoneRough, roughness: 1.0, metalness: 0.78, vertexColors: true }),
  luce:     new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.luce, roughness: 0.24, metalness: 0.06, emissive: 0xffffff, emissiveMap: TEX.luce, emissiveIntensity: 0.74, vertexColors: true }),
};

const UV = {
  // pietra (4 quadranti)
  ocra:      [0.015, 0.515, 0.485, 0.985],
  trav:      [0.515, 0.515, 0.985, 0.985],
  marmo:     [0.015, 0.015, 0.485, 0.485],
  piast:     [0.515, 0.015, 0.985, 0.485],
  // legnoFer (8 zone)
  legno:     [0.015, 0.765, 0.485, 0.985],
  ferro:     [0.515, 0.765, 0.985, 0.985],
  stucco:    [0.015, 0.515, 0.485, 0.735],
  verde:     [0.515, 0.515, 0.985, 0.735],
  gradino:   [0.015, 0.265, 0.485, 0.485],
  tastiera:  [0.515, 0.265, 0.985, 0.485],
  neutro:    [0.015, 0.015, 0.485, 0.235],
  manifesto: [0.515, 0.015, 0.985, 0.235],
  // luce
  orol:      [0.510, 0.510, 0.990, 0.990],
  segStaz:   [0.010, 0.885, 0.490, 0.992],
  segBigl:   [0.010, 0.760, 0.490, 0.868],
  segEdic:   [0.010, 0.635, 0.490, 0.743],
  segBar:    [0.010, 0.510, 0.490, 0.618],
  segSott:   [0.010, 0.385, 0.490, 0.492],
  opalino:   [0.015, 0.015, 0.235, 0.360],
  freccia:   [0.265, 0.015, 0.485, 0.360],
  touch:     [0.510, 0.010, 0.990, 0.490],
};

// ============================================================================
// BUILDER AVANZATO: SPIGOLI SMUSSATI ESATTI, TORNIO, TUBI, AO VERTEX COLORS
// ============================================================================
function makeBevelBoxGeo(w, h, d, r, segs = 1) {
  const rr = Math.min(r, w * 0.24, h * 0.24, d * 0.24);
  if (rr < 0.002) return new THREE.BoxGeometry(w, h, d);
  const hw = w * 0.5 - rr, hh = h * 0.5 - rr;
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh); s.lineTo(hw, -hh); s.lineTo(hw, hh); s.lineTo(-hw, hh); s.closePath();
  const depth = Math.max(0.004, d - rr * 2);
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: rr, bevelSize: rr, bevelSegments: segs, curveSegments: segs });
  geo.translate(0, 0, -depth * 0.5);
  const uv = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, Math.max(0, Math.min(1, pos.getX(i) / Math.max(0.05, w) + 0.5)), Math.max(0, Math.min(1, pos.getY(i) / Math.max(0.05, h) + 0.5)));
  }
  return geo;
}

function finalizeGeo(geo, mat4, uvRect = null, tint = null, aoFloor = true) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.applyMatrix4(mat4);
  if (!g.attributes.normal) g.computeVertexNormals();
  const pos = g.attributes.position, nor = g.attributes.normal, n = pos.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (uvRect) {
    const [u0, v0, u1, v1] = uvRect, uv = g.attributes.uv;
    for (let i = 0; i < n; i++) {
      const u = Math.max(0, Math.min(1, uv.getX(i)));
      const v = Math.max(0, Math.min(1, uv.getY(i)));
      uv.setXY(i, u0 + u * (u1 - u0), v0 + v * (v1 - v0));
    }
  }
  const tr = tint ? tint[0] : 1, tg = tint ? tint[1] : 1, tb = tint ? tint[2] : 1;
  const cols = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const y = pos.getY(i), ny = nor.getY(i);
    let ao = 1.0;
    if (aoFloor && y < 0.42) ao *= 0.78 + 0.22 * Math.max(0, y / 0.42);
    if (ny < -0.35) ao *= 0.84;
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
    const g = finalizeGeo(geo, this.top(), uvRect, tint, true);
    if (!this.parts.has(k)) this.parts.set(k, []);
    this.parts.get(k).push(g);
  }
  box(k, w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, uv = null, tint = null) {
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.BoxGeometry(w, h, d), k, uv, tint); this.pop();
  }
  bevel(k, w, h, d, x = 0, y = 0, z = 0, r = 0.02, ry = 0, rx = 0, rz = 0, uv = null, tint = null) {
    this.push(x, y, z, ry, rx, rz);
    this.add(this.d < 2 ? new THREE.BoxGeometry(w, h, d) : makeBevelBoxGeo(w, h, d, r, 1), k, uv, tint);
    this.pop();
  }
  cyl(k, rt, rb, h, s = 12, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, uv = null, tint = null) {
    const ss = this.d === 0 ? Math.min(6, s) : (this.d === 1 ? Math.max(6, Math.round(s * 0.6)) : s);
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.CylinderGeometry(rt, rb, h, ss), k, uv, tint); this.pop();
  }
  sfera(k, r, x = 0, y = 0, z = 0, s = 10, uv = null, tint = null) {
    const ss = this.d === 0 ? Math.min(6, s) : s;
    this.push(x, y, z); this.add(new THREE.SphereGeometry(r, ss, Math.max(4, Math.round(ss * 0.65))), k, uv, tint); this.pop();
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
  bolt(k, x, y, z, r = 0.012, h = 0.012, rx = 0, rz = 0) {
    if (this.d < 2) return;
    this.cyl(k, r, r, h, 6, x, y, z, 0, rx, rz);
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
// HELPER STORICI RIUSATI (ARCHI, OROLOGIO, LAMPADARIO, PANCHE, RADIATORI, BOTTIGLIE, TAZZE)
// ============================================================================
function aggiungiArcoTravertino(b, q, cx, ySpring, z, rIn, spess, prof, ry = 0) {
  const nSeg = seg(q, 10, 6, 3);
  const rMid = rIn + spess * 0.5;
  b.push(cx, ySpring, z, ry);
  for (let i = 0; i < nSeg; i++) {
    const a0 = (i / nSeg) * Math.PI, a1 = ((i + 1) / nSeg) * Math.PI, am = (a0 + a1) * 0.5;
    b.box('pietra', rMid * (a1 - a0) + 0.04, spess, prof, Math.cos(am) * rMid, Math.sin(am) * rMid, 0, 0, 0, am - Math.PI / 2, UV.trav);
  }
  b.box('pietra', spess * 1.15, spess * 1.35, prof + 0.14, 0, rMid + 0.05, 0, 0, 0, 0, UV.trav);
  b.box('pietra', spess * 1.35, 0.18, prof + 0.10, -rMid, 0, 0, 0, 0, 0, UV.trav);
  b.box('pietra', spess * 1.35, 0.18, prof + 0.10, +rMid, 0, 0, 0, 0, 0, UV.trav);
  b.pop();
}

function aggiungiOrologio(b, q, x, y, z, R, ry = 0, doppiaFaccia = false) {
  const sC = seg(q, 18, 12, 8);
  b.push(x, y, z, ry);
  b.cyl('ottone', R + 0.09, R + 0.11, 0.16, sC, 0, 0, 0, 0, Math.PI / 2, 0);
  const faceGeo = new THREE.CircleGeometry(R, sC);
  b.push(0, 0, 0.09); b.add(faceGeo, 'luce', UV.orol); b.pop();
  if (doppiaFaccia) { b.push(0, 0, -0.09, Math.PI); b.add(faceGeo.clone(), 'luce', UV.orol); b.pop(); }
  b.pop();
}

function aggiungiLampadario(b, q, x, yTop, z, yRing = 5.05, R = 1.05) {
  const d = det(q);
  if (d === 0) return;
  b.cyl('ottone', 0.22, 0.16, 0.20, 10, x, yTop - 0.10, z);
  b.cyl('legnoFer', 0.030, 0.030, Math.max(0.2, yTop - yRing), 6, x, (yTop + yRing) / 2, z, 0, 0, 0, UV.ferro);
  const nBracci = d === 2 ? 8 : 4, ringSeg = d === 2 ? 14 : 8;
  for (let i = 0; i < ringSeg; i++) {
    const a0 = (i / ringSeg) * Math.PI * 2, a1 = ((i + 1) / ringSeg) * Math.PI * 2, am = (a0 + a1) * 0.5;
    b.box('ottone', R * (a1 - a0) + 0.04, 0.09, 0.055, x + Math.cos(am) * R, yRing, z + Math.sin(am) * R, -am + Math.PI / 2);
  }
  b.sfera('luce', 0.24 * (R / 1.05), x, yRing - 0.34 * (R / 1.05), z, d === 2 ? 10 : 6, UV.opalino);
  b.cyl('ottone', 0.13, 0.08, 0.14, 8, x, yRing - 0.10, z);
  for (let i = 0; i < nBracci; i++) {
    const a = (i / nBracci) * Math.PI * 2;
    const bx = x + Math.cos(a) * R, bz = z + Math.sin(a) * R;
    b.box('legnoFer', R, 0.032, 0.032, x + Math.cos(a) * R * 0.5, yRing + 0.02, z + Math.sin(a) * R * 0.5, -a, 0, 0, UV.ferro);
    b.cyl('ottone', 0.055, 0.04, 0.11, 6, bx, yRing + 0.09, bz);
    b.sfera('luce', 0.14 * (R / 1.05), bx, yRing + 0.24 * (R / 1.05), bz, d === 2 ? 8 : 6, UV.opalino);
  }
}

function aggiungiPancaStorica(b, q, cx, cz, ry = 0) {
  const d = det(q);
  if (d === 0) return;
  b.push(cx, 0, cz, ry);
  for (const lx of [-1.22, 0, 1.22]) {
    b.box('legnoFer', 0.075, 0.44, 1.14, lx, 0.22, 0, 0, 0, 0, UV.ferro);
    b.box('legnoFer', 0.11, 0.055, 1.22, lx, 0.0275, 0, 0, 0, 0, UV.ferro);
    b.box('legnoFer', 0.06, 0.72, 0.14, lx, 0.78, 0, 0, 0, 0, UV.ferro);
    b.box('legnoFer', 0.055, 0.20, 1.04, lx, 0.56, 0, 0, 0, 0, UV.ferro);
  }
  for (const s of [-1, 1]) {
    const nDog = d === 2 ? 4 : 2;
    for (let i = 0; i < nDog; i++) {
      b.box('legnoFer', 2.82, 0.044, 0.088, 0, 0.46 - i * 0.01, s * (0.14 + i * (0.42 / nDog)), 0, 0, 0, UV.legno);
    }
    for (let i = 0; i < (d === 2 ? 3 : 2); i++) {
      b.box('legnoFer', 2.82, 0.115, 0.044, 0, 0.66 + i * 0.16, s * (0.09 + i * 0.018), 0, s * -0.10, 0, UV.legno);
    }
  }
  b.box('ottone', 2.86, 0.048, 0.11, 0, 1.15, 0);
  b.pop();
}

function aggiungiRadiatore(b, q, x, z, ry = 0) {
  const d = det(q);
  if (d === 0) return;
  b.push(x, 0, z, ry);
  const nEl = d === 2 ? 11 : 6;
  const wTot = 1.18;
  // Piedini + collettore inferiore/superiore + elementi verticali in ghisa + valvola ottone!
  b.cyl('legnoFer', 0.032, 0.032, wTot, 6, 0, 0.18, 0, 0, 0, Math.PI / 2, UV.ferro);
  b.cyl('legnoFer', 0.032, 0.032, wTot, 6, 0, 0.74, 0, 0, 0, Math.PI / 2, UV.ferro);
  for (let i = 0; i < nEl; i++) {
    const ex = -wTot / 2 + (i / (nEl - 1)) * wTot;
    b.bevel('legnoFer', 0.052, 0.64, 0.15, ex, 0.46, 0, 0.012, 0, 0, 0, UV.ferro);
  }
  b.cyl('legnoFer', 0.036, 0.046, 0.16, 6, -wTot / 2 + 0.06, 0.08, 0, 0, 0, 0, UV.ferro);
  b.cyl('legnoFer', 0.036, 0.046, 0.16, 6,  wTot / 2 - 0.06, 0.08, 0, 0, 0, 0, UV.ferro);
  // Valvola termostatica in ottone + tubi ingresso muro
  b.cyl('ottone', 0.032, 0.032, 0.08, 8, wTot / 2 + 0.06, 0.74, 0, 0, 0, Math.PI / 2);
  b.cyl('ottone', 0.042, 0.042, 0.025, 8, wTot / 2 + 0.08, 0.80, 0);
  b.pop();
}

function aggiungiManifestoIncorniciato(b, q, x, y, z, ry = 0, w = 1.10, h = 1.48) {
  if (det(q) === 0) return;
  b.push(x, y, z, ry);
  b.bevel('legnoFer', w + 0.14, h + 0.14, 0.06, 0, 0, 0, 0.015, 0, 0, 0, UV.legno);
  b.box('ottone', w + 0.06, h + 0.06, 0.066, 0, 0, 0.004);
  b.box('legnoFer', w, h, 0.02, 0, 0, 0.032, 0, 0, 0, UV.manifesto);
  b.box('vetro', w, h, 0.012, 0, 0, 0.048);
  b.pop();
}

function aggiungiBottigliaStaz(b, q, x, yBase, z, h = 0.27, r = 0.036, tint = [0.22, 0.44, 0.24]) {
  const sB = det(q) === 2 ? 7 : 5;
  b.lathe('legnoFer', [[0.001, 0], [r, 0], [r, h * 0.58], [r * 0.34, h * 0.78], [r * 0.34, h], [0.001, h]], sB, x, yBase, z, 0, 0, 0, UV.neutro, tint);
  if (det(q) === 2) {
    b.cyl('legnoFer', r * 1.03, r * 1.03, h * 0.25, sB, x, yBase + h * 0.32, z, 0, 0, 0, UV.neutro, [0.95, 0.91, 0.82]);
    b.cyl('ottone', r * 0.37, r * 0.36, h * 0.09, sB, x, yBase + h * 0.95, z);
  }
}

function aggiungiTazzinaStaz(b, q, x, yBase, z, scale = 1.0) {
  const sT = det(q) === 2 ? 7 : 5, tint = [0.96, 0.94, 0.90];
  b.cyl('legnoFer', 0.062 * scale, 0.050 * scale, 0.012 * scale, sT, x, yBase + 0.006 * scale, z, 0, 0, 0, UV.neutro, tint);
  b.cyl('legnoFer', 0.038 * scale, 0.025 * scale, 0.056 * scale, sT, x, yBase + 0.038 * scale, z, 0, 0, 0, UV.neutro, tint);
  if (det(q) === 2) {
    b.tube('legnoFer', [[x + 0.032 * scale, yBase + 0.054 * scale, z], [x + 0.050 * scale, yBase + 0.042 * scale, z], [x + 0.030 * scale, yBase + 0.024 * scale, z]], 0.005 * scale, 4, 4, UV.neutro, tint);
  }
}

function aggiungiPorteAutomatiche(gruppo, q, x, z, wVarco, hVarco) {
  const d = det(q), wAnta = wVarco / 2;
  const creaAnta = (nome, sx) => {
    const ab = new Builder(q);
    ab.box('vetro', wAnta - 0.18, hVarco - 0.24, 0.04, 0, 0, 0);
    if (d >= 1) {
      ab.box('legnoFer', wAnta, 0.12, 0.08, 0, hVarco / 2 - 0.06, 0, 0, 0, 0, UV.ferro);
      ab.box('legnoFer', wAnta, 0.22, 0.08, 0, -hVarco / 2 + 0.11, 0, 0, 0, 0, UV.ferro);
      ab.box('legnoFer', 0.09, hVarco, 0.08, -wAnta / 2 + 0.045, 0, 0, 0, 0, 0, UV.ferro);
      ab.box('legnoFer', 0.09, hVarco, 0.08, +wAnta / 2 - 0.045, 0, 0, 0, 0, 0, UV.ferro);
      ab.box('legnoFer', wAnta - 0.16, 0.05, 0.06, 0, 0.28, 0, 0, 0, 0, UV.ferro);
      ab.box('legnoFer', 0.04, hVarco - 0.24, 0.06, 0, 0, 0, 0, 0, 0, UV.ferro);
      const mx = -sx * (wAnta / 2 - 0.22);
      ab.cyl('ottone', 0.02, 0.02, 0.65, 8, mx, -0.15, 0.08);
      ab.cyl('ottone', 0.02, 0.02, 0.65, 8, mx, -0.15, -0.08);
    }
    const mesh = ab.buildSingleMesh(nome);
    mesh.position.set(x + sx * (wAnta / 2), hVarco / 2, z);
    return mesh;
  };
  gruppo.add(creaAnta('anta_sx', -1));
  gruppo.add(creaAnta('anta_dx', +1));
}

// ============================================================================
// 1. ATRIO_STAZIONE — 24 x 18 x 9 m (stazione italiana primo Novecento, tenuta e rifinita!)
// ============================================================================
function creaAtrioStazione(q = 'media') {
  const d = det(q), g = new THREE.Group(), b = new Builder(q);
  const W = 24, D = 18, H = 9;

  // Pavimento marmo a disegno
  if (d === 0) {
    b.box('pietra', W, 0.04, D, 0, 0.02, 0, 0, 0, 0, UV.marmo);
  } else {
    const nx = d === 2 ? 6 : 4, nz = d === 2 ? 4 : 3, dx = W / nx, dz = D / nz;
    for (let ix = 0; ix < nx; ix++) for (let iz = 0; iz < nz; iz++) {
      b.box('pietra', dx - 0.005, 0.04, dz - 0.005, -W / 2 + (ix + 0.5) * dx, 0.02, -D / 2 + (iz + 0.5) * dz, 0, 0, 0, UV.marmo);
    }
    for (const gx of [-3.2, 3.2]) b.box('ottone', 0.04, 0.045, D - 0.6, gx, 0.0225, 0);
  }

  // Volta a botte a cassettoni 3D con rosoni in ottone + copertura piana esterna
  const vaultY = z => 6.35 + 2.30 * Math.cos((z / 8.8) * (Math.PI / 2));
  b.box('pietra', W - 0.1, 0.24, D - 0.1, 0, H - 0.12, 0, 0, 0, 0, UV.trav);
  if (d >= 1) {
    const nArc = d === 2 ? 10 : 6, nBay = d === 2 ? 6 : 4;
    for (let ia = 0; ia < nArc; ia++) {
      const z0 = -8.5 + ia * (17.0 / nArc), z1 = -8.5 + (ia + 1) * (17.0 / nArc);
      const zm = (z0 + z1) * 0.5, y0 = vaultY(z0), y1 = vaultY(z1), ym = (y0 + y1) * 0.5;
      const len = Math.hypot(z1 - z0, y1 - y0), angX = -Math.atan2(y1 - y0, z1 - z0);
      b.box('legnoFer', W - 0.6, 0.14, len + 0.04, 0, ym + 0.06, zm, 0, angX, 0, UV.stucco);
      b.box('pietra', W - 0.6, 0.22, 0.18, 0, ym - 0.04, z0, 0, angX, 0, UV.trav);
      const bayW = (W - 1.2) / nBay;
      for (let ib = 0; ib < nBay; ib++) {
        const bx = -(W - 1.2) / 2 + (ib + 0.5) * bayW;
        b.push(bx, ym - 0.06, zm, 0, angX, 0);
        b.box('legnoFer', bayW - 0.34, 0.14, 0.16, 0, 0, -(len * 0.38), 0, 0, 0, UV.stucco);
        b.box('legnoFer', bayW - 0.34, 0.14, 0.16, 0, 0, +(len * 0.38), 0, 0, 0, UV.stucco);
        b.box('legnoFer', 0.16, 0.14, len * 0.78, -(bayW * 0.42), 0, 0, 0, 0, 0, UV.stucco);
        b.box('legnoFer', 0.16, 0.14, len * 0.78, +(bayW * 0.42), 0, 0, 0, 0, 0, UV.stucco);
        if (d === 2) b.cyl('ottone', 0.18, 0.22, 0.10, 8, 0, -0.02, 0);
        b.pop();
      }
    }
    // 3 Lampadari storici + 4 panche storiche doppie + orologio interno appeso + 4 radiatori
    for (const lx of [-6.8, 0, 6.8]) aggiungiLampadario(b, q, lx, vaultY(0), 0, 5.05, 1.05);
    for (const [px, pz] of [[-7.2, 2.8], [7.2, 2.8], [-7.2, -3.2], [7.2, -3.2]]) aggiungiPancaStorica(b, q, px, pz, 0);
    aggiungiOrologio(b, q, 0, 6.55, -8.35, 0.72, 0, true);
    b.box('ottone', 0.06, 1.65, 0.06, 0, 7.65, -8.35);
    if (d === 2) {
      for (const rx of [-9.4, 9.4]) aggiungiRadiatore(b, q, rx, -8.55, 0);
      aggiungiManifestoIncorniciato(b, q, -9.2, 2.55, -8.62, 0, 1.25, 1.65);
      aggiungiManifestoIncorniciato(b, q,  9.2, 2.55, -8.62, 0, 1.25, 1.65);
    }
  }
  g.add(b.buildSingleMesh('struttura_atrio_stazione'));

  // PARETE SUD (+Z): Facciata storica in intonaco ocra e travertino con 3 portoni ad arco, cornicione, orologio!
  const bSud = new Builder(q);
  const zS = D / 2 - 0.18;
  if (d === 0) {
    bSud.box('pietra', 9.7, H, 0.36, -7.15, H / 2, zS, 0, 0, 0, UV.ocra);
    bSud.box('pietra', 9.7, H, 0.36,  7.15, H / 2, zS, 0, 0, 0, UV.ocra);
    bSud.box('pietra', 4.6, H - 3.3, 0.36, 0, 3.3 + (H - 3.3) / 2, zS, 0, 0, 0, UV.ocra);
    bSud.box('pietra', W + 0.5, 0.36, 0.75, 0, H - 0.18, zS + 0.15, 0, 0, 0, UV.trav);
  } else {
    // Basamento travertino + pilastri fra i 3 portoni (-6.4, 0, +6.4) + fascia superiore
    for (const [cx, cw] of [[-10.2, 3.6], [-3.2, 2.0], [3.2, 2.0], [10.2, 3.6]]) {
      bSud.box('pietra', cw, 0.95, 0.42, cx, 0.475, zS, 0, 0, 0, UV.trav);
      bSud.box('pietra', cw, 4.45, 0.36, cx, 0.95 + 2.225, zS, 0, 0, 0, UV.ocra);
    }
    bSud.box('pietra', W, 3.60, 0.36, 0, 5.40 + 1.80, zS, 0, 0, 0, UV.ocra);
    // 3 Portoni ad arco con ghiere in travertino e vetrate radiali (quelli laterali vetrati, centrale aperto con ante!)
    for (const px of [-6.4, 0, 6.4]) {
      aggiungiArcoTravertino(bSud, q, px, 3.30, zS + 0.04, 1.95, 0.34, 0.48);
      bSud.box('pietra', 0.34, 3.30, 0.44, px - 2.12, 1.65, zS + 0.04, 0, 0, 0, UV.trav);
      bSud.box('pietra', 0.34, 3.30, 0.44, px + 2.12, 1.65, zS + 0.04, 0, 0, 0, UV.trav);
      // Raggiera lunetta ad arco in ferro battuto + vetro
      bSud.cyl('vetro', 1.92, 1.92, 0.04, 12, px, 3.30, zS, 0, Math.PI / 2, 0);
      bSud.box('legnoFer', 3.9, 0.08, 0.12, px, 3.30, zS, 0, 0, 0, UV.ferro);
      for (let r = 1; r <= (d === 2 ? 5 : 3); r++) {
        const a = (r / ((d === 2 ? 5 : 3) + 1)) * Math.PI;
        bSud.box('legnoFer', 1.92, 0.045, 0.09, px + Math.cos(a) * 0.96, 3.30 + Math.sin(a) * 0.96, zS, 0, 0, a, UV.ferro);
      }
      if (px !== 0) {
        // Portoni laterali chiusi con specchiatura noce bassa + vetrata alta
        bSud.box('legnoFer', 3.88, 1.25, 0.10, px, 0.625, zS, 0, 0, 0, UV.legno);
        bSud.box('vetro', 3.80, 2.00, 0.04, px, 2.25, zS);
        bSud.box('legnoFer', 0.08, 3.25, 0.10, px, 1.625, zS, 0, 0, 0, UV.ferro);
      }
    }
    // 6 Lesene scanalate in travertino con basi e capitelli
    for (const lx of [-11.4, -8.8, -3.2, 3.2, 8.8, 11.4]) {
      bSud.box('pietra', 0.68, 7.60, 0.46, lx, 4.10, zS + 0.08, 0, 0, 0, UV.trav);
      bSud.box('pietra', 0.84, 0.34, 0.56, lx, 0.17, zS + 0.08, 0, 0, 0, UV.trav);
      bSud.box('pietra', 0.86, 0.32, 0.58, lx, 8.05, zS + 0.08, 0, 0, 0, UV.trav);
    }
    // Cornicione sporgente a dentelli + frontone orologio monumentale + targa STAZIONE CENTRALE!
    bSud.box('pietra', W + 0.56, 0.36, 0.82, 0, H - 0.18, zS + 0.16, 0, 0, 0, UV.trav);
    bSud.box('pietra', W + 0.32, 0.22, 0.56, 0, H - 0.46, zS + 0.08, 0, 0, 0, UV.trav);
    if (d === 2) {
      for (let x = -W / 2 + 0.4; x <= W / 2 - 0.4; x += 0.62) bSud.box('pietra', 0.22, 0.20, 0.36, x, H - 0.66, zS + 0.28, 0, 0, 0, UV.trav);
    }
    bSud.box('pietra', 6.8, 1.55, 0.52, 0, H + 0.55, zS + 0.06, 0, 0, 0, UV.trav);
    bSud.box('pietra', 7.2, 0.24, 0.68, 0, H + 1.38, zS + 0.10, 0, 0, 0, UV.trav);
    aggiungiOrologio(bSud, q, 0, H + 0.42, zS + 0.34, 1.05, 0, false);
    // Targa STAZIONE CENTRALE sopra il portone centrale
    bSud.bevel('ottone', 5.20, 0.96, 0.14, 0, 6.72, zS + 0.24, 0.02);
    bSud.box('luce', 4.98, 0.80, 0.02, 0, 6.72, zS + 0.315, 0, 0, 0, UV.segStaz);
  }
  g.add(bSud.buildSingleMesh('parete_sud'));
  aggiungiPorteAutomatiche(g, q, 0, zS, 3.88, 3.25);

  // PARETE NORD (-Z): Verso i binari con grande varco centrale ad arco + targa
  const bNord = new Builder(q), zN = -D / 2 + 0.18, vW = 6.0, vH = 4.2;
  bNord.box('pietra', (W - vW) / 2, H, 0.36, -(W + vW) / 4, H / 2, zN, 0, 0, 0, UV.ocra);
  bNord.box('pietra', (W - vW) / 2, H, 0.36,  (W + vW) / 4, H / 2, zN, 0, 0, 0, UV.ocra);
  bNord.box('pietra', vW, H - vH, 0.36, 0, vH + (H - vH) / 2, zN, 0, 0, 0, UV.ocra);
  if (d >= 1) {
    bNord.box('pietra', (W - vW) / 2, 0.95, 0.44, -(W + vW) / 4, 0.475, zN, 0, 0, 0, UV.trav);
    bNord.box('pietra', (W - vW) / 2, 0.95, 0.44,  (W + vW) / 4, 0.475, zN, 0, 0, 0, UV.trav);
    aggiungiArcoTravertino(bNord, q, 0, vH, zN, vW / 2, 0.36, 0.48);
    bNord.box('pietra', W + 0.5, 0.36, 0.72, 0, H - 0.18, zN - 0.12, 0, 0, 0, UV.trav);
    bNord.bevel('ottone', 5.0, 0.88, 0.12, 0, vH + 0.65, zN + 0.22, 0.02);
    bNord.box('luce', 4.78, 0.72, 0.02, 0, vH + 0.65, zN + 0.285, 0, 0, 0, UV.segStaz);
  }
  g.add(bNord.buildSingleMesh('parete_nord'));

  // PARETI EST/OVEST: Intonaco ocra + zoccolo travertino + 3 GRANDI FINESTRONI AD ARCO VETRATI!
  for (const side of [-1, 1]) {
    const bLat = new Builder(q), xPos = side * (W / 2 - 0.18);
    if (d === 0) {
      bLat.box('pietra', 0.36, H, D, xPos, H / 2, 0, 0, 0, 0, UV.ocra);
    } else {
      bLat.box('pietra', 0.44, 0.95, D, xPos, 0.475, 0, 0, 0, 0, UV.trav);
      bLat.box('pietra', 0.36, 1.45, D, xPos, 0.95 + 0.725, 0, 0, 0, 0, UV.ocra);
      bLat.box('pietra', 0.36, 2.80, D, xPos, 6.20 + 1.40, 0, 0, 0, 0, UV.ocra);
      // Pilastri tra i 3 finestroni a z = -5.2, 0, +5.2
      for (const [pz, pw] of [[-7.7, 2.6], [-2.6, 2.2], [2.6, 2.2], [7.7, 2.6]]) {
        bLat.box('pietra', 0.36, 3.80, pw, xPos, 2.40 + 1.90, pz, 0, 0, 0, UV.ocra);
      }
      // 3 Finestroni vetrati con montanti in ferro battuto, davanzale e cornice ad arco!
      for (const wz of [-5.2, 0, 5.2]) {
        bLat.box('vetro', 0.05, 3.70, 2.90, xPos, 4.25, wz);
        bLat.box('pietra', 0.56, 0.20, 3.20, xPos + side * 0.05, 2.38, wz, 0, 0, 0, UV.trav);
        bLat.box('legnoFer', 0.10, 3.70, 0.08, xPos, 4.25, wz, 0, 0, 0, UV.ferro);
        bLat.box('legnoFer', 0.10, 0.08, 2.90, xPos, 4.25, wz, 0, 0, 0, UV.ferro);
        aggiungiArcoTravertino(bLat, q, xPos + side * 0.04, 5.10, wz, 1.45, 0.28, 0.44, Math.PI / 2);
      }
      bLat.box('pietra', 0.72, 0.36, D + 0.5, xPos + side * 0.12, H - 0.18, 0, 0, 0, 0, UV.trav);
    }
    g.add(bLat.buildSingleMesh(side === 1 ? 'parete_est' : 'parete_ovest'));
  }
  return g;
}

// ============================================================================
// 2. BIGLIETTERIA — 4.5 x 1.3 x 3.0 m (vetri forati con parlafono in ottone, monitor, tastiere, max 4 mat!)
// ============================================================================
function creaBiglietteria(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  // Bancone storico in legno noce con zoccolo, specchiature corniciate e piano marmo/ottone smussato
  b.box('legnoFer', 4.44, 0.14, 0.96, 0, 0.07, 0, 0, 0, 0, UV.ferro);
  b.bevel('legnoFer', 4.50, 0.88, 1.04, 0, 0.58, 0, 0.022, 0, 0, 0, UV.legno);
  b.bevel('legnoFer', 4.56, 0.07, 1.14, 0, 1.055, 0, 0.016, 0, 0, 0, UV.stucco);
  // Mensola poggia-borse esterna in ottone/noce lato passeggero (+Z)
  if (d >= 1) {
    b.bevel('legnoFer', 4.34, 0.04, 0.24, 0, 0.88, 0.62, 0.01, 0, 0, 0, UV.legno);
    for (const sx of [-1.8, -0.6, 0.6, 1.8]) b.box('ottone', 0.04, 0.16, 0.20, sx, 0.78, 0.60);
    // 3 Specchiature frontali incorniciate in ottone
    for (const sx of [-1.42, 0, 1.42]) b.bevel('ottone', 1.18, 0.64, 0.035, sx, 0.56, 0.525, 0.01);
  }
  // 4 Montanti verticali in legno/ottone + fascia superiore con insegna BIGLIETTERIA
  for (const mx of [-2.18, -0.74, 0.74, 2.18]) {
    b.bevel('legnoFer', 0.12, 1.46, 0.14, mx, 1.82, 0.40, 0.014, 0, 0, 0, UV.legno);
    b.box('ottone', 0.14, 0.06, 0.16, mx, 1.12, 0.40);
    b.box('ottone', 0.14, 0.06, 0.16, mx, 2.52, 0.40);
  }
  b.bevel('legnoFer', 4.56, 0.48, 0.34, 0, 2.76, 0.34, 0.02, 0, 0, 0, UV.legno);
  b.box('luce', 4.18, 0.36, 0.02, 0, 2.76, 0.515, 0, 0, 0, UV.segBigl);
  // 3 Vetri divisori con PARLAFONO CIRCOLARE IN OTTONE (fori), vaschetta passasoldi, monitor + tastiera dietro!
  for (const wx of [-1.46, 0, 1.46]) {
    b.box('vetro', 1.32, 1.38, 0.024, wx, 1.82, 0.40);
    if (d >= 1) {
      // Ghiera circolare parlafono con fori radiali in ottone sul vetro!
      b.cyl('ottone', 0.13, 0.13, 0.04, 14, wx, 1.56, 0.40, 0, Math.PI / 2, 0);
      b.cyl('legnoFer', 0.095, 0.095, 0.046, 12, wx, 1.56, 0.40, 0, Math.PI / 2, 0, UV.ferro);
      if (d === 2) {
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          b.cyl('ottone', 0.014, 0.014, 0.052, 6, wx + Math.cos(a) * 0.055, 1.56 + Math.sin(a) * 0.055, 0.40, 0, Math.PI / 2, 0);
        }
      }
      // Vaschetta passasoldi incassata in ottone + feritoia passabiglietti
      b.bevel('ottone', 0.36, 0.032, 0.24, wx, 1.095, 0.42, 0.008);
      // Monitor operatore + tastiera + stampante dietro ciascuno dei 3 sportelli!
      b.bevel('legnoFer', 0.40, 0.28, 0.035, wx - 0.22, 1.30, 0.06, 0.01, Math.PI, -0.06, 0, UV.ferro);
      b.box('luce', 0.35, 0.23, 0.01, wx - 0.22, 1.30, 0.038, Math.PI, -0.06, 0, UV.touch);
      b.box('ottone', 0.05, 0.16, 0.03, wx - 0.22, 1.15, 0.08);
      b.bevel('legnoFer', 0.36, 0.02, 0.14, wx - 0.22, 1.10, -0.16, 0.005, Math.PI, 0, 0, UV.tastiera);
      b.bevel('legnoFer', 0.20, 0.14, 0.22, wx + 0.34, 1.16, -0.02, 0.01, 0, 0, 0, UV.ferro);
    }
  }
  g.add(b.buildSingleMesh('biglietteria'));
  return g;
}

// ============================================================================
// 3. BIGLIETTERIA AUTOMATICA — 0.9 x 0.8 x 2.1 m (schermo touch, tastierino, fessure monete/biglietti, max 3 mat!)
// ============================================================================
function creaBiglietteriaAutomatica(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  // Zoccolo pesante smussato + corpo totem inclinato ergonomicamente + visiera superiore!
  b.bevel('legnoFer', 0.86, 0.14, 0.72, 0, 0.07, 0, 0.018, 0, 0, 0, UV.ferro);
  b.bevel('legnoFer', 0.82, 1.82, 0.62, 0, 1.05, -0.02, 0.028, 0, 0, 0, UV.verde);
  b.bevel('ottone', 0.86, 0.10, 0.76, 0, 1.98, 0.04, 0.018); // visiera antiriflesso
  // Pannello frontale tecnico incassato + cornice in ottone + schermo touch luminoso
  b.bevel('legnoFer', 0.72, 1.56, 0.06, 0, 1.10, 0.29, 0.014, 0, 0, 0, UV.ferro);
  b.bevel('ottone', 0.62, 0.56, 0.035, 0, 1.46, 0.32, 0.01);
  b.box('luce', 0.56, 0.48, 0.014, 0, 1.46, 0.34, 0, 0, 0, UV.touch);
  // Insegna alta BIGLIETTI
  b.box('luce', 0.68, 0.14, 0.016, 0, 1.84, 0.325, 0, 0, 0, UV.segBigl);
  if (d >= 1) {
    // Mensola inclinata tastierino PIN + lettore carte contactless + fessure monete/banconote!
    b.bevel('legnoFer', 0.70, 0.09, 0.18, 0, 1.04, 0.35, 0.014, 0, 0.32, 0, UV.ferro);
    b.bevel('legnoFer', 0.20, 0.024, 0.12, -0.18, 1.09, 0.37, 0.006, 0, 0.32, 0, UV.tastiera);
    // Lettore carte con fessura luminosa + contactless
    b.bevel('ottone', 0.14, 0.055, 0.10, 0.14, 1.08, 0.36, 0.008);
    b.box('legnoFer', 0.09, 0.012, 0.03, 0.14, 1.08, 0.415, 0, 0, 0, UV.ferro);
    // Bocchetta monete + fessura banconote + cassetto ritiro biglietti/resto in basso con sportellino!
    b.cyl('ottone', 0.032, 0.032, 0.03, 10, 0.28, 1.24, 0.33, 0, Math.PI / 2, 0);
    b.bevel('ottone', 0.12, 0.042, 0.04, 0.22, 1.32, 0.33, 0.006);
    b.bevel('ottone', 0.46, 0.22, 0.10, 0, 0.68, 0.32, 0.014);
    b.box('legnoFer', 0.40, 0.15, 0.08, 0, 0.68, 0.335, 0, 0, 0, UV.ferro);
    // Griglie di ventilazione laterali e posteriori + viti
    if (d === 2) {
      for (let k = 0; k < 6; k++) {
        b.box('legnoFer', 0.02, 0.024, 0.38, -0.415, 0.36 + k * 0.06, -0.04, 0, 0, 0, UV.ferro);
        b.box('legnoFer', 0.02, 0.024, 0.38,  0.415, 0.36 + k * 0.06, -0.04, 0, 0, 0, UV.ferro);
      }
      for (const bx of [-0.36, 0.36]) for (const bz of [-0.28, 0.28]) b.bolt('ottone', bx, 0.145, bz);
      // 4 Piedini gomma antivibrazione
      for (const fx of [-0.35, 0.35]) for (const fz of [-0.28, 0.28]) b.cyl('legnoFer', 0.04, 0.045, 0.03, 8, fx, 0.015, fz, 0, 0, 0, UV.ferro);
    }
  }
  g.add(b.buildSingleMesh('biglietteria_automatica'));
  return g;
}

// ============================================================================
// 4. TORNELLI — 3.8 x 1.4 x 1.1 m (4 casse smussate, ante vetro, LED freccia verde, lettori QR, max 4 mat!)
// ============================================================================
function creaTornelli(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const xs = [-1.62, -0.54, 0.54, 1.62];
  for (const x of xs) {
    // Piastra a pavimento con viti + corpo smussato in metallo/antracite + testa arrotondata con lettore!
    b.bevel('legnoFer', 0.30, 0.035, 1.40, x, 0.0175, 0, 0.008, 0, 0, 0, UV.ferro);
    b.bevel('ottone', 0.22, 0.94, 1.32, x, 0.505, 0, 0.024);
    b.bevel('legnoFer', 0.24, 0.08, 1.36, x, 0.99, 0, 0.018, 0, 0, 0, UV.ferro);
    if (d >= 1) {
      // Display freccia verde frontale e posteriore
      b.box('luce', 0.14, 0.18, 0.02, x, 0.72, 0.675, 0, 0, 0, UV.freccia);
      b.box('luce', 0.14, 0.18, 0.02, x, 0.72, -0.675, Math.PI, 0, 0, UV.freccia);
      // Lettore QR / tessera magnetica inclinato sul top + fessura biglietti
      b.bevel('legnoFer', 0.17, 0.04, 0.22, x, 1.045, 0.46, 0.008, 0, 0.16, 0, UV.ferro);
      b.box('luce', 0.11, 0.012, 0.13, x, 1.068, 0.46, 0, 0.16, 0, UV.opalino);
      b.box('ottone', 0.08, 0.018, 0.03, x, 0.95, 0.675); // fessura biglietti
      // Pannelli di servizio laterali e bulloni di base
      if (d === 2) {
        for (const bz of [-0.62, 0.62]) { b.bolt('ottone', x - 0.11, 0.04, bz); b.bolt('ottone', x + 0.11, 0.04, bz); }
        b.bevel('legnoFer', 0.23, 0.64, 0.72, x, 0.48, 0, 0.008, 0, 0, 0, UV.ferro);
      }
    }
  }
  // 3 Coppie di ante battenti in vetro temperato con cerniere in ottone nei varchi
  for (const cx of [-1.08, 0, 1.08]) {
    for (const s of [-1, 1]) {
      b.box('vetro', 0.39, 0.66, 0.022, cx + s * 0.22, 0.62, 0);
      if (d >= 1) {
        b.cyl('ottone', 0.026, 0.026, 0.72, 8, cx + s * 0.42, 0.62, 0);
        b.box('ottone', 0.08, 0.06, 0.04, cx + s * 0.38, 0.86, 0);
        b.box('ottone', 0.08, 0.06, 0.04, cx + s * 0.38, 0.38, 0);
      }
    }
  }
  g.add(b.buildSingleMesh('tornelli'));
  return g;
}

// ============================================================================
// 5. TABELLONE TRENI — 5.6 x 0.7 x 3.9 m (cornice storica ferro/ottone, griglie retro, schermo + scrivi(righe), max 3 mat!)
// ============================================================================
function creaTabelloneTreni(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  for (const px of [-2.18, 2.18]) {
    b.bevel('legnoFer', 0.54, 0.05, 0.64, px, 0.025, 0, 0.012, 0, 0, 0, UV.ferro);
    b.cyl('legnoFer', 0.09, 0.10, 3.74, 14, px, 1.90, 0, 0, 0, 0, UV.ferro);
    if (d >= 1) {
      b.cyl('ottone', 0.13, 0.145, 0.18, 12, px, 0.14, 0);
      b.cyl('ottone', 0.115, 0.115, 0.08, 12, px, 1.76, 0);
      for (const bx of [-0.19, 0.19]) for (const bz of [-0.22, 0.22]) b.bolt('ottone', px + bx, 0.056, bz, 0.016, 0.018);
      b.bevel('ottone', 0.20, 0.11, 0.20, px, 1.96, -0.06, 0.01);
      b.bevel('ottone', 0.20, 0.11, 0.20, px, 3.62, -0.06, 0.01);
    }
  }
  b.bevel('legnoFer', 5.60, 2.02, 0.28, 0, 2.80, 0, 0.026, 0, 0, 0, UV.ferro);
  if (d >= 1) {
    b.bevel('ottone', 5.66, 0.09, 0.34, 0, 3.81, 0.04, 0.014);
    b.bevel('ottone', 5.66, 0.08, 0.30, 0, 1.79, 0.02, 0.012);
    b.bevel('ottone', 0.09, 2.02, 0.30, -2.79, 2.80, 0.02, 0.012);
    b.bevel('ottone', 0.09, 2.02, 0.30,  2.79, 2.80, 0.02, 0.012);
    for (const rx of [-1.40, 0, 1.40]) {
      b.bevel('legnoFer', 1.20, 1.40, 0.04, rx, 2.80, -0.15, 0.008, 0, 0, 0, UV.ferro);
      if (d === 2) {
        for (let k = 0; k < 6; k++) b.box('ottone', 0.94, 0.025, 0.02, rx, 2.34 + k * 0.16, -0.175);
      }
    }
    if (d === 2) {
      for (let vx = -2.6; vx <= 2.61; vx += 0.85) {
        b.bolt('ottone', vx, 3.81, 0.215, 0.012, 0.012, Math.PI / 2);
        b.bolt('ottone', vx, 1.79, 0.175, 0.012, 0.012, Math.PI / 2);
      }
      b.tube('legnoFer', [[1.88, 2.08, -0.20], [2.18, 1.98, -0.13], [2.18, 0.15, -0.12]], 0.016, 8, 5, UV.ferro);
    }
  }
  g.add(b.buildSingleMesh('tabellone_treni_struttura'));

  let tex = null, drawFn = null;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const ctx = c.getContext('2d');
    tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    drawFn = righe => {
      ctx.fillStyle = '#0c121a'; ctx.fillRect(0, 0, 1024, 512);
      ctx.fillStyle = '#1d3658'; ctx.fillRect(0, 0, 1024, 72);
      ctx.fillStyle = '#ffcf48'; ctx.font = 'bold 30px monospace'; ctx.textBaseline = 'middle';
      ctx.fillText('ORA   DESTINAZIONE         TRENO   BIN', 34, 38);
      ctx.font = 'bold 29px monospace';
      const lista = Array.isArray(righe) && righe.length ? righe : [
        '09:15 BONILAND             AV 104   1',
        '09:28 OLILAND              RE 218   2',
        '09:42 LEOLANDIA            MO 305   3',
        '10:00 SANTORIA PORTO       IC 412   4',
        '10:18 CIVITA CASTELLANA    RE 508   2',
        '10:35 NEPI BORGO           RE 614   1',
      ];
      lista.slice(0, 7).forEach((r, i) => {
        ctx.fillStyle = i % 2 === 0 ? '#ffd55a' : '#eef4fa';
        ctx.fillText(String(r).slice(0, 40), 34, 118 + i * 62);
      });
      tex.needsUpdate = true;
    };
    drawFn();
  }
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(5.36, 1.78), new THREE.MeshStandardMaterial({
    color: 0xffffff, map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.72, roughness: 0.24, metalness: 0.08
  }));
  scr.name = 'schermo'; scr.position.set(0, 2.80, 0.146);
  g.add(scr);
  g.userData.scrivi = righe => { if (drawFn) drawFn(righe); };
  return g;
}

// ============================================================================
// 6. SOTTOPASSO — 4.6 x 12.0 x 3.2 m (piastrelle con fughe, luci stagne, corrimano, canaletta con griglia, manifesti incorniciati, bordi smussati, zero fessure, max 5 mat!)
// ============================================================================
function creaSottopasso(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const W = 4.6, L = 12.0, H = 3.2;

  // Pavimento in marmo/pietra a blocchi con canaletta di scolo grigliata lungo entrambi i lati!
  if (d === 0) {
    b.box('pietra', W, 0.08, L, 0, 0.04, 0, 0, 0, 0, UV.marmo);
    b.box('pietra', W, 0.18, L, 0, H - 0.09, 0, 0, 0, 0, UV.trav);
    b.box('pietra', 0.24, H, L, -W / 2 + 0.12, H / 2, 0, 0, 0, 0, UV.piast);
    b.box('pietra', 0.24, H, L,  W / 2 - 0.12, H / 2, 0, 0, 0, 0, UV.piast);
  } else {
    const nSec = d === 2 ? 6 : 4, dz = L / nSec;
    for (let i = 0; i < nSec; i++) {
      const cz = -L / 2 + (i + 0.5) * dz;
      b.box('pietra', W - 0.64, 0.08, dz - 0.004, 0, 0.04, cz, 0, 0, 0, UV.marmo);
      // Pareti piastrellate con fughe nette (4-6 moduli per mantenere altissima nitidezza a 1 m!)
      b.box('pietra', 0.24, H - 0.26, dz - 0.004, -W / 2 + 0.12, 0.18 + (H - 0.26) / 2, cz, 0, 0, 0, UV.piast);
      b.box('pietra', 0.24, H - 0.26, dz - 0.004,  W / 2 - 0.12, 0.18 + (H - 0.26) / 2, cz, 0, 0, 0, UV.piast);
      // Soffitto voltato leggermente smussato agli angoli (cornice a 45° per zero fessure!)
      b.box('legnoFer', W, 0.18, dz - 0.004, 0, H - 0.09, cz, 0, 0, 0, UV.stucco);
      // Costolone trasversale sul soffitto + giunti a vista
      b.bevel('pietra', W - 0.36, 0.14, 0.16, 0, H - 0.22, cz - dz / 2 + 0.08, 0.018, 0, 0, 0, UV.trav);
    }
    // Smussi angolari soffitto-parete + zoccoli in pietra + CANALETTA DI SCOLO CON GRIGLIA METALLICA!
    for (const sx of [-1, 1]) {
      const wx = sx * (W / 2 - 0.24);
      b.bevel('pietra', 0.14, 0.22, L, wx - sx * 0.03, 0.11, 0, 0.02, 0, 0, 0, UV.trav);
      b.bevel('pietra', 0.20, 0.20, L, wx - sx * 0.06, H - 0.24, 0, 0.03, 0, 0, 0, UV.trav);
      // Canaletta di scolo lungo il bordo pavimento (incasso scuro + griglia a listelli in metallo!)
      const gx = sx * (W / 2 - 0.42);
      b.box('legnoFer', 0.20, 0.065, L, gx, 0.0325, 0, 0, 0, 0, UV.ferro);
      b.box('ottone', 0.024, 0.082, L, gx - 0.09, 0.041, 0);
      b.box('ottone', 0.024, 0.082, L, gx + 0.09, 0.041, 0);
      const nGr = d === 2 ? 48 : 20;
      for (let k = 0; k < nGr; k++) {
        b.box('ottone', 0.18, 0.014, 0.06, gx, 0.075, -L / 2 + 0.12 + (k / (nGr - 1)) * (L - 0.24));
      }
      // Corrimano tubolare doppio in ottone con staffe a muro e viti su entrambi i lati!
      const rx = wx - sx * 0.12;
      b.cyl('ottone', 0.026, 0.026, L - 0.2, 10, rx, 0.96, 0, 0, Math.PI / 2, 0);
      for (let pz = -5.2; pz <= 5.21; pz += 1.73) {
        b.cyl('ottone', 0.016, 0.016, 0.12, 6, rx + sx * 0.06, 0.96, pz, 0, 0, Math.PI / 2);
        b.cyl('ottone', 0.045, 0.045, 0.018, 8, wx - sx * 0.01, 0.96, pz, 0, 0, Math.PI / 2);
        b.bolt('ottone', wx - sx * 0.025, 0.99, pz, 0.009, 0.01, 0, Math.PI / 2);
      }
      // 3 Manifesti ferroviari incorniciati per parete!
      for (const mz of [-3.6, 0, 3.6]) {
        aggiungiManifestoIncorniciato(b, q, wx - sx * 0.04, 1.72, mz, sx > 0 ? -Math.PI / 2 : Math.PI / 2, 1.15, 1.38);
      }
    }
    // 5 Plafoniere stagne a soffitto con telaio smussato e gabbia protettiva + 2 insegne SOTTOPASSO appese!
    for (let lz = -4.6; lz <= 4.61; lz += 2.3) {
      b.bevel('legnoFer', 0.42, 0.08, 1.38, 0, H - 0.21, lz, 0.014, 0, 0, 0, UV.ferro);
      b.box('luce', 0.30, 0.045, 1.24, 0, H - 0.26, lz, 0, 0, 0, UV.opalino);
      if (d === 2) {
        for (const bx of [-0.14, 0.14]) b.cyl('ottone', 0.008, 0.008, 1.28, 5, bx, H - 0.29, lz, 0, Math.PI / 2, 0);
      }
    }
    for (const sz of [-5.2, 5.2]) {
      b.bevel('legnoFer', 2.45, 0.44, 0.10, 0, H - 0.56, sz, 0.014, 0, 0, 0, UV.ferro);
      b.box('luce', 2.30, 0.34, 0.016, 0, H - 0.56, sz + 0.056, 0, 0, 0, UV.segSott);
      b.box('luce', 2.30, 0.34, 0.016, 0, H - 0.56, sz - 0.056, Math.PI, 0, 0, UV.segSott);
      b.cyl('ottone', 0.016, 0.016, 0.22, 6, -0.95, H - 0.26, sz);
      b.cyl('ottone', 0.016, 0.016, 0.22, 6,  0.95, H - 0.26, sz);
    }
    // Portali d'ingresso smussati alle 2 imboccature (chiusura pulita vista dall'esterno)
    for (const ez of [-L / 2 + 0.06, L / 2 - 0.06]) {
      b.bevel('pietra', W + 0.16, 0.26, 0.22, 0, H - 0.06, ez, 0.025, 0, 0, 0, UV.trav);
      b.bevel('pietra', 0.28, H, 0.22, -W / 2 + 0.08, H / 2, ez, 0.025, 0, 0, 0, UV.trav);
      b.bevel('pietra', 0.28, H, 0.22,  W / 2 - 0.08, H / 2, ez, 0.025, 0, 0, 0, UV.trav);
    }
  }
  g.add(b.buildSingleMesh('sottopasso'));
  return g;
}

// ============================================================================
// 7. SCALA MOBILE — 1.7 x 8.8 x 4.8 m (22 gradini veri rigati con bordo giallo, pettine dentato, zoccolo, balaustre vetro, corrimano continuo ad anello, max 4 mat!)
// ============================================================================
function creaScalaMobile(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const wTot = 1.65, wStep = 1.06, hRise = 3.60, zStart = 3.15, zEnd = -3.15;
  const zSpan = zStart - zEnd, lenIncl = Math.hypot(zSpan, hRise), ang = Math.atan2(hRise, zSpan);

  // Pianerottolo inferiore (+Z) e superiore (-Z) con PIASTRA PETTINE DENTATA IN OTTONE/ACCIAIO!
  b.bevel('legnoFer', wTot, 0.22, 1.25, 0, 0.11, zStart + 0.62, 0.018, 0, 0, 0, UV.ferro);
  b.bevel('legnoFer', wTot, 0.28, 1.25, 0, hRise - 0.14, zEnd - 0.62, 0.018, 0, 0, 0, UV.ferro);
  // Piastre pettine (comb plates) con denti veri in ingresso e uscita!
  for (const [py, pz] of [[0.225, zStart + 0.12], [hRise + 0.005, zEnd - 0.12]]) {
    b.bevel('ottone', wStep + 0.12, 0.032, 0.34, 0, py, pz, 0.008);
    if (d === 2) {
      for (let i = 0; i < 14; i++) {
        b.box('legnoFer', 0.03, 0.018, 0.08, -wStep / 2 + 0.04 + (i / 13) * (wStep - 0.08), py + 0.018, pz + (pz > 0 ? -0.16 : 0.16), 0, 0, 0, UV.ferro);
      }
    }
  }

  // Cassa strutturale inclinata (appoggiata da y = 0 senza sporgere sotto!)
  b.box('legnoFer', wTot, 0.32, lenIncl - 0.50, 0, hRise / 2 - 0.02, 0, 0, ang, 0, UV.ferro);
  for (const sx of [-1, 1]) {
    b.bevel('ottone', 0.24, 0.36, lenIncl - 0.35, sx * (wStep / 2 + 0.14), hRise / 2 + 0.18, 0, 0.014, 0, ang, 0);
    b.bevel('ottone', 0.24, 0.36, 1.22, sx * (wStep / 2 + 0.14), 0.32, zStart + 0.60, 0.014);
    b.bevel('ottone', 0.24, 0.36, 1.22, sx * (wStep / 2 + 0.14), hRise + 0.12, zEnd - 0.60, 0.014);
    // Balaustra in vetro temperato + profilo di supporto + CORRIMANO NERO CONTINUO CON CURVE ALLE TESTATE!
    b.box('vetro', 0.032, 0.84, lenIncl, sx * (wStep / 2 + 0.16), hRise / 2 + 0.72, 0, 0, ang, 0);
    b.box('vetro', 0.032, 0.84, 1.05, sx * (wStep / 2 + 0.16), 0.78, zStart + 0.52);
    b.box('vetro', 0.032, 0.84, 1.05, sx * (wStep / 2 + 0.16), hRise + 0.56, zEnd - 0.52);
    // Corrimano continuo in gomma nera sagomata con tubi curvi alle estremità
    const hx = sx * (wStep / 2 + 0.16);
    if (d === 0) {
      b.box('legnoFer', 0.09, 0.07, lenIncl + 0.2, hx, hRise / 2 + 1.16, 0, 0, ang, 0, UV.ferro);
    } else {
      b.tube('legnoFer', [
        [hx, 0.52, zStart + 1.15],
        [hx, 0.92, zStart + 1.18],
        [hx, 1.18, zStart + 0.98],
        [hx, 1.18, zStart + 0.05],
        [hx, hRise + 0.98, zEnd - 0.05],
        [hx, hRise + 0.98, zEnd - 0.98],
        [hx, hRise + 0.72, zEnd - 1.18],
        [hx, hRise + 0.36, zEnd - 1.14],
      ], 0.044, 16, 8, UV.ferro);
      // Segnapasso LED verde/caldo lungo gli zoccoli interni
      b.box('luce', 0.016, 0.024, lenIncl - 0.4, sx * (wStep / 2 + 0.01), hRise / 2 + 0.24, 0, 0, ang, 0, UV.opalino);
      if (d === 2) {
        // Giunti vetro + bulloni sul carter laterale
        for (let k = -2; k <= 2; k++) {
          const zj = k * 1.35, yj = hRise * (0.5 - zj / zSpan);
          b.box('ottone', 0.05, 0.86, 0.04, hx, yj + 0.72, zj);
          b.bolt('ottone', sx * (wTot / 2 + 0.008), yj + 0.08, zj, 0.012, 0.012, 0, Math.PI / 2);
        }
      }
    }
  }

  // GRADINI VERI IN RILIEVO con righe antiscivolo e bordi gialli! (22 in alta, 11 in media, rampa liscia in leggera)
  if (d === 0) {
    b.box('legnoFer', wStep, 0.08, lenIncl, 0, hRise / 2, 0, 0, ang, 0, UV.gradino);
  } else {
    const nSteps = d === 2 ? 22 : 11;
    const dzS = zSpan / nSteps, dyS = hRise / nSteps;
    for (let i = 0; i < nSteps; i++) {
      const sz = zStart - (i + 0.5) * dzS;
      const sy = 0.20 + (i + 0.5) * dyS;
      b.bevel('legnoFer', wStep, dyS + 0.02, dzS + 0.04, 0, sy - dyS * 0.5, sz, 0.008, 0, 0, 0, UV.gradino);
      if (d === 2) {
        // Nervature in rilievo (3 righe vere per gradino!) + bordino giallo sul naso
        b.box('ottone', wStep - 0.04, 0.012, 0.032, 0, sy + 0.014, sz + dzS * 0.42);
      }
    }
  }
  g.add(b.buildSingleMesh('scala_mobile'));
  return g;
}

// ============================================================================
// 8. EDICOLA — 4.8 x 3.6 x 3.4 m (chiosco liberty verde/legno/ottone, giornali e riviste veri, espositori, cassa, max 4 mat!)
// ============================================================================
function creaEdicola(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  // Basamento pietra/legno + pareti liberty in ferro verde scuro con pannelli modanati + pensilina smussata!
  b.box('legnoFer', 4.80, 0.06, 3.60, 0, 0.03, 0, 0, 0, 0, UV.stucco);
  b.bevel('legnoFer', 4.80, 0.28, 3.60, 0, 3.22, 0, 0.025, 0, 0, 0, UV.verde);
  b.bevel('ottone', 4.96, 0.10, 3.82, 0, 3.38, 0.06, 0.018);
  // Parete fondo + fianchi con finestre a vetrina laterali
  b.box('legnoFer', 4.80, 3.06, 0.20, 0, 1.56, -1.70, 0, 0, 0, UV.verde);
  for (const sx of [-2.30, 2.30]) {
    b.box('legnoFer', 0.20, 1.05, 3.60, sx, 0.56, 0, 0, 0, 0, UV.verde);
    b.box('vetro', 0.04, 1.75, 2.75, sx, 1.98, 0.10);
    b.box('legnoFer', 0.22, 3.06, 0.22, sx, 1.56,  1.68, 0, 0, 0, UV.verde);
    b.box('legnoFer', 0.22, 3.06, 0.22, sx, 1.56, -1.68, 0, 0, 0, UV.verde);
    b.box('ottone', 0.24, 0.08, 3.62, sx, 1.08, 0);
  }
  // Insegna EDICOLA STAZIONE + plafoniere interne
  b.bevel('ottone', 4.56, 0.56, 0.18, 0, 3.06, 1.82, 0.02);
  b.box('luce', 4.38, 0.44, 0.02, 0, 3.06, 1.915, 0, 0, 0, UV.segEdic);
  b.box('luce', 3.40, 0.03, 0.50, 0, 3.05, 0.15, 0, 0, 0, UV.opalino);

  // Banco vendita frontale in legno noce con piano marmo/stucco e cassa
  b.bevel('legnoFer', 3.10, 0.94, 0.82, -0.50, 0.50, 1.18, 0.02, 0, 0, 0, UV.legno);
  b.bevel('legnoFer', 3.20, 0.06, 0.92, -0.50, 1.00, 1.18, 0.014, 0, 0, 0, UV.stucco);
  if (d >= 1) {
    // Registratore di cassa + monitor piccolo sul banco
    b.bevel('legnoFer', 0.36, 0.12, 0.32, -1.52, 1.09, 1.12, 0.01, 0, 0, 0, UV.ferro);
    b.box('luce', 0.24, 0.16, 0.02, -1.52, 1.24, 1.10, 0, -0.15, 0, UV.touch);
    // Pile di QUOTIDIANI piegati sul banco anteriore (pagine bianche/grigie con testata!)
    for (let p = 0; p < 4; p++) {
      const px = -0.82 + p * 0.48;
      for (let k = 0; k < (d === 2 ? 4 : 2); k++) {
        b.box('legnoFer', 0.32, 0.018, 0.24, px, 1.04 + k * 0.020, 1.38, (k % 2 - 0.5) * 0.06, 0, 0, UV.neutro,
          p % 2 === 0 ? [0.94, 0.92, 0.87] : [0.96, 0.84, 0.84]);
      }
    }

    // ESPOSITORI INCLINATI DI RIVISTE E GIORNALI VERI lungo tutta la parete di fondo e laterale!
    const magCols = [
      [0.82, 0.22, 0.22], [0.20, 0.44, 0.72], [0.88, 0.72, 0.20], [0.24, 0.56, 0.36],
      [0.78, 0.42, 0.18], [0.58, 0.26, 0.56], [0.90, 0.88, 0.82], [0.22, 0.62, 0.68]
    ];
    for (let row = 0; row < 4; row++) {
      const ry = 0.66 + row * 0.52;
      b.bevel('legnoFer', 4.24, 0.04, 0.26, 0, ry, -1.42, 0.008, 0, 0, 0, UV.legno);
      b.box('ottone', 4.24, 0.025, 0.02, 0, ry + 0.04, -1.29); // astina ferma-riviste
      const nMag = d === 2 ? 12 : 6;
      for (let i = 0; i < nMag; i++) {
        const mx = -1.92 + (i / (nMag - 1)) * 3.84;
        // Rivista sottile inclinata con spessore reale e copertina colorata!
        b.box('legnoFer', 0.22, 0.30, 0.018, mx, ry + 0.17, -1.39, 0, -0.22, 0, UV.neutro, magCols[(i + row * 3) % magCols.length]);
      }
    }

    // Espositore frontale a gradoni per giornali sotto il banco (+Z)
    for (let st = 0; st < 2; st++) {
      b.bevel('legnoFer', 2.86, 0.035, 0.22, -0.50, 0.32 + st * 0.32, 1.66 - st * 0.06, 0.008, 0, 0, 0, UV.ferro);
      const nM2 = d === 2 ? 8 : 4;
      for (let i = 0; i < nM2; i++) {
        const mx = -1.78 + (i / (nM2 - 1)) * 2.56;
        b.box('legnoFer', 0.24, 0.26, 0.016, mx, 0.45 + st * 0.32, 1.72 - st * 0.06, 0, -0.26, 0, UV.neutro, magCols[(i + st * 4) % magCols.length]);
      }
    }

    // Espositore girevole a 4 facce per cartoline e tascabili sul lato destro (+X = 1.65)!
    const rx = 1.68, rz = 1.15;
    b.cyl('ottone', 0.24, 0.26, 0.04, 10, rx, 0.05, rz);
    b.cyl('ottone', 0.028, 0.028, 1.72, 8, rx, 0.91, rz);
    for (let lv = 0; lv < 4; lv++) {
      const ly = 0.56 + lv * 0.32;
      b.box('ottone', 0.44, 0.025, 0.44, rx, ly, rz);
      for (let f = 0; f < 4; f++) {
        const a = f * (Math.PI / 2);
        b.box('legnoFer', 0.18, 0.24, 0.015, rx + Math.sin(a) * 0.22, ly + 0.13, rz + Math.cos(a) * 0.22, a, -0.12, 0, UV.neutro, magCols[(lv + f * 2) % magCols.length]);
      }
    }
  }
  g.add(b.buildSingleMesh('edicola'));
  return g;
}

// ============================================================================
// 9. BAR STAZIONE — 5.4 x 3.6 x 3.3 m (caffè storico noce/ottone/marmo, macchina caffè, tazzine, bottiglie tornite, vetrina cibo, sgabelli, max 4 mat!)
// ============================================================================
function creaBarStazione(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  // Bancone storico in legno noce con zoccolo, modanature in ottone, piano stucco/marmo smussato e poggiapiedi in ottone!
  b.box('legnoFer', 5.20, 0.12, 0.90, 0, 0.06, 0.82, 0, 0, 0, UV.ferro);
  b.bevel('legnoFer', 5.28, 0.90, 0.98, 0, 0.57, 0.82, 0.022, 0, 0, 0, UV.legno);
  b.bevel('legnoFer', 5.38, 0.08, 1.10, 0, 1.06, 0.82, 0.018, 0, 0, 0, UV.stucco);
  if (d >= 1) {
    for (let x = -2.35; x <= 2.36; x += 0.47) b.box('ottone', 0.036, 0.78, 0.03, x, 0.57, 1.32);
    b.cyl('ottone', 0.022, 0.022, 5.04, 10, 0, 0.22, 1.44, 0, 0, Math.PI / 2);
    for (const sx of [-2.1, -0.7, 0.7, 2.1]) b.cyl('ottone', 0.018, 0.018, 0.14, 6, sx, 0.22, 1.36, 0, Math.PI / 2, 0);
  }
  // Vetrinetta in ottone e vetro con cornetti, panini e pasticceria
  b.bevel('ottone', 1.56, 0.09, 0.72, 1.52, 1.135, 0.88, 0.014);
  b.box('vetro', 1.52, 0.60, 0.02, 1.52, 1.46, 1.23);
  b.box('vetro', 1.52, 0.02, 0.68, 1.52, 1.76, 0.88);
  b.box('vetro', 0.02, 0.60, 0.68, 0.76, 1.46, 0.88);
  b.box('vetro', 0.02, 0.60, 0.68, 2.28, 1.46, 0.88);
  b.box('vetro', 1.46, 0.016, 0.56, 1.52, 1.44, 0.88);
  if (d >= 1) {
    for (const vx of [0.76, 2.28]) for (const vz of [0.54, 1.23]) b.cyl('ottone', 0.016, 0.016, 0.62, 6, vx, 1.46, vz);
    // Cornetti dorati e panini farciti sul ripiano basso
    for (let i = 0; i < (d === 2 ? 5 : 3); i++) {
      const cx = 0.94 + i * 0.28;
      b.tube('legnoFer', [[cx - 0.06, 1.21, 0.80], [cx, 1.24, 0.76], [cx + 0.06, 1.21, 0.80]], 0.026, 5, 5, UV.neutro, [0.85, 0.58, 0.24]);
    }
    for (let i = 0; i < (d === 2 ? 4 : 2); i++) {
      const px = 1.00 + i * 0.34;
      b.cyl('ottone', 0.095, 0.095, 0.010, 8, px, 1.453, 0.88);
      b.cyl('legnoFer', 0.078, 0.084, 0.052, 8, px, 1.484, 0.88, 0, 0, 0, UV.neutro, i % 2 === 0 ? [0.46, 0.26, 0.16] : [0.88, 0.72, 0.46]);
    }
    // Registratore di cassa + 3 tazzine sul bancone
    b.bevel('legnoFer', 0.38, 0.12, 0.34, -1.86, 1.16, 0.74, 0.012, 0, 0, 0, UV.ferro);
    b.box('luce', 0.26, 0.18, 0.02, -1.86, 1.32, 0.72, Math.PI, -0.12, 0, UV.touch);
    for (let i = 0; i < 3; i++) aggiungiTazzinaStaz(b, q, -0.72 + i * 0.22, 1.10, 1.00, 1.0);
  }

  // Retrobanco storico in legno, macchina espresso in ottone/acciaio e 2 mensole di bottiglie tornite!
  b.bevel('legnoFer', 5.04, 0.94, 0.74, 0, 0.47, -1.18, 0.02, 0, 0, 0, UV.legno);
  b.bevel('legnoFer', 5.10, 0.06, 0.80, 0, 0.97, -1.18, 0.014, 0, 0, 0, UV.stucco);
  b.box('legnoFer', 5.04, 2.75, 0.18, 0, 1.40, -1.62, 0, 0, 0, UV.legno);
  b.bevel('ottone', 4.40, 0.56, 0.18, 0, 2.98, -1.50, 0.02);
  b.box('luce', 4.22, 0.44, 0.02, 0, 2.98, -1.405, 0, 0, 0, UV.segBar);
  if (d >= 1) {
    // Macchina caffè storica con cupolino in ottone, 2 gruppi e tazzine
    const mx = -0.92, mz = -1.10;
    b.bevel('ottone', 0.88, 0.12, 0.50, mx, 1.06, mz, 0.014);
    b.bevel('ottone', 0.88, 0.40, 0.34, mx, 1.32, mz - 0.08, 0.02);
    b.bevel('legnoFer', 0.86, 0.13, 0.20, mx, 1.45, mz + 0.10, 0.014, 0, 0, 0, UV.ferro);
    for (const gx of [-0.22, 0.22]) {
      b.cyl('ottone', 0.048, 0.044, 0.09, 8, mx + gx, 1.34, mz + 0.12);
      b.cyl('legnoFer', 0.015, 0.013, 0.16, 6, mx + gx, 1.30, mz + 0.24, 0, Math.PI / 2, 0, UV.ferro);
      aggiungiTazzinaStaz(b, q, mx + gx, 1.12, mz + 0.12, 0.95);
    }
    if (d === 2) for (let k = 0; k < 4; k++) aggiungiTazzinaStaz(b, q, mx - 0.26 + k * 0.17, 1.52, mz - 0.06, 0.85);
    // 2 Mensole illuminate con bottiglie tornite
    const bt = [[0.20, 0.46, 0.24], [0.68, 0.32, 0.14], [0.76, 0.62, 0.20], [0.46, 0.16, 0.18], [0.18, 0.38, 0.56]];
    for (let sh = 0; sh < 2; sh++) {
      const sy = 1.68 + sh * 0.50;
      b.bevel('legnoFer', 4.44, 0.045, 0.28, 0, sy, -1.38, 0.008, 0, 0, 0, UV.legno);
      b.box('luce', 4.24, 0.016, 0.03, 0, sy - 0.025, -1.46, 0, 0, 0, UV.opalino);
      const nB = d === 2 ? 7 : 4;
      for (let i = 0; i < nB; i++) {
        aggiungiBottigliaStaz(b, q, -1.88 + i * (3.76 / (nB - 1)), sy + 0.022, -1.38, 0.24 + (i % 3) * 0.032, 0.034, bt[(i + sh * 2) % bt.length]);
      }
    }
  }
  // 4 Sgabelli in ghisa/ottone e seduta pelle
  const sSg = seg(q, 10, 8, 5);
  for (const sx of [-1.88, -0.62, 0.62, 1.88]) {
    b.cyl('legnoFer', 0.20, 0.22, 0.035, sSg, sx, 0.0175, 1.66, 0, 0, 0, UV.ferro);
    b.cyl('legnoFer', 0.032, 0.032, 0.68, sSg, sx, 0.38, 1.66, 0, 0, 0, UV.ferro);
    b.cyl('legnoFer', 0.20, 0.18, 0.085, sSg, sx, 0.76, 1.66, 0, 0, 0, UV.neutro, [0.46, 0.16, 0.16]);
    if (d >= 1) b.cyl('ottone', 0.16, 0.16, 0.022, sSg, sx, 0.28, 1.66);
  }
  g.add(b.buildSingleMesh('bar_stazione'));
  return g;
}

// ============================================================================
// 10. SALA D'ATTESA — 12 x 10 x 4.5 m (RIFATTA in stile primo Novecento: intonaco ocra + travertino, finestroni ad arco, cassettoni, panche, radiatori, quadro orario, manifesti, orologio, max 5 mat!)
// ============================================================================
function creaSalaAttesa(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const W = 12, D = 10, H = 4.5;

  // Pavimento marmo a disegno + soffitto a cassettoni con 2 lampadari storici!
  if (d === 0) {
    b.box('pietra', W, 0.04, D, 0, 0.02, 0, 0, 0, 0, UV.marmo);
    b.box('pietra', W + 0.3, 0.24, D + 0.3, 0, H - 0.12, 0, 0, 0, 0, UV.trav);
  } else {
    const nx = d === 2 ? 4 : 2, nz = d === 2 ? 4 : 2;
    for (let ix = 0; ix < nx; ix++) for (let iz = 0; iz < nz; iz++) {
      b.box('pietra', W / nx - 0.004, 0.04, D / nz - 0.004, -W / 2 + (ix + 0.5) * (W / nx), 0.02, -D / 2 + (iz + 0.5) * (D / nz), 0, 0, 0, UV.marmo);
    }
    b.box('pietra', W + 0.44, 0.26, D + 0.44, 0, H - 0.13, 0, 0, 0, 0, UV.trav);
    b.box('legnoFer', W - 0.4, 0.08, D - 0.4, 0, H - 0.28, 0, 0, 0, 0, UV.stucco);
    // Griglia cassettoni a soffitto (4x3 cassettoni in rilievo con rosoni ottone!)
    const nX = d === 2 ? 4 : 2, nZ = d === 2 ? 3 : 2;
    for (let ix = 0; ix <= nX; ix++) b.bevel('legnoFer', 0.20, 0.18, D - 0.5, -W / 2 + 0.25 + (ix / nX) * (W - 0.5), H - 0.38, 0, 0.02, 0, 0, 0, UV.stucco);
    for (let iz = 0; iz <= nZ; iz++) b.bevel('legnoFer', W - 0.5, 0.18, 0.20, 0, H - 0.38, -D / 2 + 0.25 + (iz / nZ) * (D - 0.5), 0.02, 0, 0, 0, UV.stucco);
    if (d === 2) {
      for (let ix = 0; ix < nX; ix++) for (let iz = 0; iz < nZ; iz++) {
        b.cyl('ottone', 0.14, 0.18, 0.07, 8, -W / 2 + 0.25 + (ix + 0.5) * ((W - 0.5) / nX), H - 0.33, -D / 2 + 0.25 + (iz + 0.5) * ((D - 0.5) / nZ));
      }
    }
    // 2 Lampadari storici appesi a quota 3.15 m
    aggiungiLampadario(b, q, -2.8, H - 0.32, 0, 3.15, 0.72);
    aggiungiLampadario(b, q,  2.8, H - 0.32, 0, 3.15, 0.72);

    // 4 Panche storiche doppie in noce e ghisa + 4 radiatori in ghisa + quadro orario + 4 manifesti + orologio!
    aggiungiPancaStorica(b, q, -3.2, -1.6, 0);
    aggiungiPancaStorica(b, q,  3.2, -1.6, 0);
    aggiungiPancaStorica(b, q, -3.2,  1.8, 0);
    aggiungiPancaStorica(b, q,  3.2,  1.8, 0);
    aggiungiRadiatore(b, q, -3.4, -4.60, 0);
    aggiungiRadiatore(b, q,  3.4, -4.60, 0);
    aggiungiRadiatore(b, q, -5.62, 0, Math.PI / 2);
    aggiungiRadiatore(b, q,  5.62, 0, -Math.PI / 2);
    // Quadro orario incorniciato sulla parete est (allineato piatto sul muro interno!) + orologio + manifesti!
    b.bevel('legnoFer', 0.10, 1.56, 2.24, 5.74, 1.95, 0, 0.02, 0, 0, 0, UV.legno);
    b.box('ottone', 0.11, 1.46, 2.12, 5.72, 1.95, 0);
    b.box('luce', 1.98, 1.34, 0.02, 5.65, 1.95, 0, -Math.PI / 2, 0, 0, UV.touch);
    aggiungiOrologio(b, q, -5.70, 2.85, 0, 0.56, Math.PI / 2, false);
    aggiungiManifestoIncorniciato(b, q, -5.74, 1.85, -2.6, Math.PI / 2, 1.05, 1.35);
    aggiungiManifestoIncorniciato(b, q, -5.74, 1.85,  2.6, Math.PI / 2, 1.05, 1.35);
    aggiungiManifestoIncorniciato(b, q,  5.74, 1.85, -2.8, -Math.PI / 2, 1.05, 1.35);
    aggiungiManifestoIncorniciato(b, q,  5.74, 1.85,  2.8, -Math.PI / 2, 1.05, 1.35);
  }
  g.add(b.buildSingleMesh('struttura_sala_attesa'));

  // PARETE SUD (+Z): Facciata storica con portale d'ingresso ad arco, 2 finestre laterali, lesene e cornicione!
  const bSud = new Builder(q), zS = D / 2 - 0.16;
  if (d === 0) {
    bSud.box('pietra', 4.4, H, 0.32, -3.8, H / 2, zS, 0, 0, 0, UV.ocra);
    bSud.box('pietra', 4.4, H, 0.32,  3.8, H / 2, zS, 0, 0, 0, UV.ocra);
    bSud.box('pietra', 3.2, H - 2.9, 0.32, 0, 2.9 + (H - 2.9) / 2, zS, 0, 0, 0, UV.ocra);
  } else {
    bSud.box('pietra', 4.4, 0.85, 0.38, -3.8, 0.425, zS, 0, 0, 0, UV.trav);
    bSud.box('pietra', 4.4, 0.85, 0.38,  3.8, 0.425, zS, 0, 0, 0, UV.trav);
    for (const [cx, cw] of [[-5.1, 1.8], [-2.2, 1.2], [2.2, 1.2], [5.1, 1.8]]) {
      bSud.box('pietra', cw, 3.65, 0.32, cx, 0.85 + 1.825, zS, 0, 0, 0, UV.ocra);
    }
    bSud.box('pietra', 3.2, H - 2.9, 0.32, 0, 2.9 + (H - 2.9) / 2, zS, 0, 0, 0, UV.ocra);
    // 2 Finestre simmetriche con telaio in ferro, davanzale e cornice in travertino!
    for (const wx of [-3.65, 3.65]) {
      bSud.box('pietra', 1.6, 0.35, 0.32, wx, 1.025, zS, 0, 0, 0, UV.ocra);
      bSud.box('pietra', 1.6, 1.05, 0.32, wx, 3.975, zS, 0, 0, 0, UV.ocra);
      bSud.box('vetro', 1.48, 2.15, 0.04, wx, 2.30, zS);
      bSud.bevel('pietra', 1.76, 0.14, 0.44, wx, 1.20, zS + 0.04, 0.02, 0, 0, 0, UV.trav);
      bSud.bevel('pietra', 1.76, 0.18, 0.44, wx, 3.44, zS + 0.04, 0.02, 0, 0, 0, UV.trav);
      bSud.box('legnoFer', 0.07, 2.15, 0.08, wx, 2.30, zS, 0, 0, 0, UV.ferro);
      bSud.box('legnoFer', 1.48, 0.07, 0.08, wx, 2.30, zS, 0, 0, 0, UV.ferro);
    }
    aggiungiArcoTravertino(bSud, q, 0, 2.65, zS + 0.04, 1.56, 0.24, 0.42);
    bSud.box('pietra', 0.26, 2.65, 0.40, -1.68, 1.325, zS + 0.04, 0, 0, 0, UV.trav);
    bSud.box('pietra', 0.26, 2.65, 0.40,  1.68, 1.325, zS + 0.04, 0, 0, 0, UV.trav);
    for (const lx of [-5.75, -1.90, 1.90, 5.75]) bSud.box('pietra', 0.42, 3.85, 0.42, lx, 2.10, zS + 0.05, 0, 0, 0, UV.trav);
    bSud.box('pietra', W + 0.48, 0.28, 0.62, 0, H - 0.14, zS + 0.14, 0, 0, 0, UV.trav);
  }
  g.add(bSud.buildSingleMesh('parete_sud'));

  // PARETE NORD (-Z): Grande affaccio sui binari con 3 grandi finestre ad arco e lesene in travertino!
  const bNord = new Builder(q), zN = -D / 2 + 0.16;
  if (d === 0) {
    bNord.box('pietra', W, 1.0, 0.32, 0, 0.5, zN, 0, 0, 0, UV.trav);
    bNord.box('vetro', W - 0.6, H - 1.4, 0.05, 0, 1.0 + (H - 1.4) / 2, zN);
  } else {
    bNord.box('pietra', W, 0.96, 0.38, 0, 0.48, zN, 0, 0, 0, UV.trav);
    bNord.box('pietra', W, 0.90, 0.32, 0, H - 0.45, zN, 0, 0, 0, UV.ocra);
    for (const px of [-5.75, -2.0, 2.0, 5.75]) {
      bNord.box('pietra', 0.64, 3.55, 0.40, px, 2.40, zN, 0, 0, 0, UV.trav);
    }
    for (const wx of [-3.88, 0, 3.88]) {
      bNord.box('vetro', 3.16, 2.65, 0.04, wx, 2.28, zN);
      bNord.bevel('pietra', 3.30, 0.14, 0.46, wx, 1.00, zN, 0.02, 0, 0, 0, UV.trav);
      bNord.box('legnoFer', 0.07, 2.65, 0.09, wx, 2.28, zN, 0, 0, 0, UV.ferro);
      bNord.box('legnoFer', 0.07, 2.65, 0.09, wx - 1.05, 2.28, zN, 0, 0, 0, UV.ferro);
      bNord.box('legnoFer', 0.07, 2.65, 0.09, wx + 1.05, 2.28, zN, 0, 0, 0, UV.ferro);
      bNord.box('legnoFer', 3.16, 0.07, 0.09, wx, 2.45, zN, 0, 0, 0, UV.ferro);
    }
    bNord.box('pietra', W + 0.48, 0.28, 0.62, 0, H - 0.14, zN - 0.14, 0, 0, 0, UV.trav);
  }
  g.add(bNord.buildSingleMesh('parete_nord'));

  // PARETI EST/OVEST: Intonaco ocra + zoccolo travertino + boiserie noce interna + lesene esterne + finestrini alti!
  for (const side of [-1, 1]) {
    const bLat = new Builder(q), xPos = side * (W / 2 - 0.16);
    if (d === 0) {
      bLat.box('pietra', 0.32, H, D, xPos, H / 2, 0, 0, 0, 0, UV.ocra);
    } else {
      bLat.box('pietra', 0.38, 0.85, D, xPos, 0.425, 0, 0, 0, 0, UV.trav);
      bLat.box('pietra', 0.32, H - 0.85, D, xPos, 0.85 + (H - 0.85) / 2, 0, 0, 0, 0, UV.ocra);
      bLat.box('legnoFer', 0.06, 1.05, D - 0.4, xPos - side * 0.17, 0.56, 0, 0, 0, 0, UV.legno);
      for (const lz of [-4.75, -1.6, 1.6, 4.75]) bLat.box('pietra', 0.42, H - 0.3, 0.42, xPos + side * 0.05, H / 2, lz, 0, 0, 0, UV.trav);
      bLat.box('pietra', 0.62, 0.28, D + 0.48, xPos + side * 0.14, H - 0.14, 0, 0, 0, 0, UV.trav);
    }
    g.add(bLat.buildSingleMesh(side === 1 ? 'parete_est' : 'parete_ovest'));
  }
  return g;
}

// ============================================================================
// 11. PANCHINA BINARIO — 3.1 x 0.7 x 0.9 m (doghe smussate in legno, viti in ottone, 3 fianchi in ghisa lavorata a volute e braccioli curvi, max 2 mat!)
// ============================================================================
function creaPanchinaBinario(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  // 3 Fiancate in ghisa lavorata a volute (tubi curvi + piedi con piastre e bulloni + braccioli sagomati!)
  for (const gx of [-1.24, 0, 1.24]) {
    if (d === 0) {
      b.box('legnoFer', 0.08, 0.82, 0.58, gx, 0.41, 0, 0, 0, 0, UV.ferro);
    } else {
      // Piedi anteriore e posteriore curvati + piastre con bulloni
      b.tube('legnoFer', [[gx, 0.03, 0.26], [gx, 0.22, 0.22], [gx, 0.42, 0.24], [gx, 0.44, -0.18], [gx, 0.84, -0.26]], 0.026, 10, 6, UV.ferro);
      b.tube('legnoFer', [[gx, 0.03, -0.24], [gx, 0.24, -0.20], [gx, 0.44, -0.18]], 0.026, 6, 6, UV.ferro);
      // Voluta decorativa a S tra le gambe + bracciolo curvo in ghisa!
      b.tube('legnoFer', [[gx, 0.18, 0.20], [gx, 0.30, 0.02], [gx, 0.18, -0.18]], 0.016, 8, 5, UV.ferro);
      b.tube('legnoFer', [[gx, 0.42, 0.22], [gx, 0.62, 0.22], [gx, 0.64, 0.02], [gx, 0.62, -0.22]], 0.020, 8, 6, UV.ferro);
      b.bevel('legnoFer', 0.09, 0.03, 0.12, gx, 0.015,  0.26, 0.006, 0, 0, 0, UV.ferro);
      b.bevel('legnoFer', 0.09, 0.03, 0.12, gx, 0.015, -0.24, 0.006, 0, 0, 0, UV.ferro);
      b.bolt('ottone', gx, 0.036,  0.26, 0.012, 0.014);
      b.bolt('ottone', gx, 0.036, -0.24, 0.012, 0.014);
    }
  }
  // Tirante inferiore in ferro tra le 3 fiancate
  if (d >= 1) b.cyl('legnoFer', 0.018, 0.018, 2.52, 8, 0, 0.22, 0, 0, 0, Math.PI / 2, UV.ferro);

  // Doghe di seduta (4) e schienale (3) smussate in legno noce fissate con bulloni a testa tonda in ottone!
  const nSed = d === 0 ? 1 : 4;
  for (let i = 0; i < nSed; i++) {
    const sz = d === 0 ? 0.04 : (-0.12 + i * 0.115);
    const sy = d === 0 ? 0.45 : (0.44 + (i === 3 ? -0.015 : 0));
    b.bevel('legnoFer', 3.04, 0.042, d === 0 ? 0.44 : 0.092, 0, sy, sz, 0.012, 0, 0.04, 0, UV.legno);
    if (d === 2) for (const gx of [-1.24, 0, 1.24]) b.bolt('ottone', gx, sy + 0.026, sz, 0.010, 0.010);
  }
  const nSch = d === 0 ? 1 : 3;
  for (let i = 0; i < nSch; i++) {
    const sy = d === 0 ? 0.74 : (0.58 + i * 0.135);
    const sz = d === 0 ? -0.22 : (-0.19 - i * 0.024);
    b.bevel('legnoFer', 3.04, d === 0 ? 0.36 : 0.105, 0.040, 0, sy, sz, 0.012, 0, -0.18, 0, UV.legno);
    if (d === 2) for (const gx of [-1.24, 0, 1.24]) b.bolt('ottone', gx, sy, sz + 0.025, 0.010, 0.010, Math.PI / 2);
  }
  g.add(b.buildSingleMesh('panchina_binario'));
  return g;
}

export const MODELLI = {
  atrio_stazione:          { crea: creaAtrioStazione,          larghezza: 24.0, profondita: 18.0, lunghezza: 18.0, altezza: 9.0, punti: { ingresso: [0, 7.6], centro: [0, 0] } },
  biglietteria:            { crea: creaBiglietteria,           larghezza:  4.5, profondita:  1.3, lunghezza:  1.3, altezza: 3.0, punti: { coda: [0, 1.8], addetto: [0, -1.0] } },
  biglietteria_automatica: { crea: creaBiglietteriaAutomatica, larghezza:  0.9, profondita:  0.8, lunghezza:  0.8, altezza: 2.1, punti: { coda: [0, 1.1] } },
  tornelli:                { crea: creaTornelli,               larghezza:  3.8, profondita:  1.4, lunghezza:  1.4, altezza: 1.1, punti: { ingresso: [0, 1.5], uscita: [0, -1.5] } },
  tabellone_treni:         { crea: creaTabelloneTreni,         larghezza:  5.6, profondita:  0.7, lunghezza:  0.7, altezza: 3.9, punti: { davanti: [0, 2.8] } },
  sottopasso:              { crea: creaSottopasso,             larghezza:  4.6, profondita: 12.0, lunghezza: 12.0, altezza: 3.2, punti: { ingresso: [0, 5.4], uscita: [0, -5.4] } },
  scala_mobile:            { crea: creaScalaMobile,            larghezza:  1.7, profondita:  8.8, lunghezza:  8.8, altezza: 4.8, punti: { basso: [0, 4.1], alto: [0, -4.1] } },
  edicola:                 { crea: creaEdicola,                larghezza:  4.8, profondita:  3.6, lunghezza:  3.6, altezza: 3.4, punti: { coda: [0, 2.1], addetto: [-0.6, -0.4] } },
  bar_stazione:            { crea: creaBarStazione,            larghezza:  5.4, profondita:  3.6, lunghezza:  3.6, altezza: 3.3, punti: { coda: [0, 2.2], addetto: [0, -0.3] } },
  sala_attesa:             { crea: creaSalaAttesa,             larghezza: 12.0, profondita: 10.0, lunghezza: 10.0, altezza: 4.5, punti: { ingresso: [0, 4.2], attesa: [0, 0] } },
  panchina_binario:        { crea: creaPanchinaBinario,        larghezza:  3.1, profondita:  0.7, lunghezza:  0.7, altezza: 0.9, punti: { seduta: [0, 0.35] } },
};
