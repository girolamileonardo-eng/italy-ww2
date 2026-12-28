// Aeroporto dove si entra a piedi — La Rossa dei Borghi (contributi/gemini)
// 14 modelli (AEROPORTO.md + FINITURE.md):
//   atrio, banco_checkin, nastro_bagagli, controllo_sicurezza, sala_imbarco, gate,
//   finger, ritiro_bagagli, bar, negozio, panchina_attesa, tabellone_voli,
//   torre_controllo, carrello_bagagli.
// Metri, Y verso l'alto, pavimento piano a y = 0, centro x = 0 / z = 0, fronte +Z.
// Pareti modulari: parete_nord, parete_sud, parete_est, parete_ovest.
// Porte scorrevoli: anta_sx, anta_dx. Tabellone: schermo + userData.scrivi(righe).
// Max 5 materiali condivisi (edifici), max 4 (banchi/bar/negozio), max 3 (arredi piccoli).
// Mappe colore + rugosità su canvas (<=1024), vertexColors AO negli angoli, spigoli smussati.
// Niente luci Three.js, niente timer, niente marchi o attività reali.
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

// Usura e grana realistica (micro-speckle + colature sottili verticali, MAI bolle tonde!)
function aggiungiUsura(g, x0, y0, w, h, seed, alpha = 0.055, count = 420) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const px = x0 + r() * w, py = y0 + r() * h;
    const sw = 1.5 + r() * 8, sh = 1.5 + r() * 8;
    g.fillStyle = r() > 0.48
      ? `rgba(28,30,34,${(r() * alpha).toFixed(3)})`
      : `rgba(255,253,248,${(r() * alpha * 0.75).toFixed(3)})`;
    g.fillRect(px, py, sw, sh);
  }
  // Leggere colature verticali / aloni d'uso lungo il bordo basso
  const gBot = g.createLinearGradient(0, y0 + h * 0.78, 0, y0 + h);
  gBot.addColorStop(0, 'rgba(20,22,26,0)');
  gBot.addColorStop(1, `rgba(20,22,26,${(alpha * 2.4).toFixed(3)})`);
  g.fillStyle = gBot;
  g.fillRect(x0, y0 + h * 0.78, w, h * 0.22);
}

const TEX = {
  // 1) Atlante superfici architettoniche (1024x1024, 4 quadranti 512x512)
  arch: texCanvas(1024, 1024, (g) => {
    const r = rng(101);
    // Q_TL: Pavimento terrazzo/gres lucido con fughe e usura di calpestio
    g.fillStyle = '#cfd4da'; g.fillRect(0, 0, 512, 512);
    const nT = 8, sT = 512 / nT;
    for (let y = 0; y < nT; y++) {
      for (let x = 0; x < nT; x++) {
        const lum = 205 + Math.round((r() - 0.5) * 14);
        g.fillStyle = `rgb(${lum + 2},${lum + 4},${lum + 6})`;
        g.fillRect(x * sT + 2, y * sT + 2, sT - 4, sT - 4);
        for (let k = 0; k < 12; k++) {
          g.fillStyle = r() > 0.5 ? 'rgba(128,134,142,0.16)' : 'rgba(255,255,255,0.22)';
          g.fillRect(x * sT + 4 + r() * (sT - 8), y * sT + 4 + r() * (sT - 8), 2 + r() * 5, 1.5 + r() * 3);
        }
      }
    }
    g.strokeStyle = 'rgba(70,76,84,0.55)'; g.lineWidth = 2.5;
    for (let i = 0; i <= nT; i++) {
      g.beginPath(); g.moveTo(i * sT, 0); g.lineTo(i * sT, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i * sT); g.lineTo(512, i * sT); g.stroke();
    }
    aggiungiUsura(g, 0, 0, 512, 512, 102, 0.04, 240);

    // Q_TR: Moquette lounge blu-ardesia a quadrotti direzionali
    g.fillStyle = '#304154'; g.fillRect(512, 0, 512, 512);
    const nM = 8, sM = 512 / nM;
    for (let y = 0; y < nM; y++) {
      for (let x = 0; x < nM; x++) {
        const alt = (x + y) % 2 === 0;
        const d = Math.round((r() - 0.5) * 10);
        g.fillStyle = alt ? `rgb(${48 + d},${65 + d},${84 + d})` : `rgb(${42 + d},${58 + d},${76 + d})`;
        g.fillRect(512 + x * sM + 1, y * sM + 1, sM - 2, sM - 2);
        g.fillStyle = 'rgba(255,255,255,0.045)';
        for (let k = 0; k < sM; k += 4) {
          if (alt) g.fillRect(512 + x * sM + k, y * sM + 2, 1.5, sM - 4);
          else g.fillRect(512 + x * sM + 2, y * sM + k, sM - 4, 1.5);
        }
      }
    }
    g.strokeStyle = 'rgba(18,26,36,0.45)'; g.lineWidth = 1.5;
    for (let i = 0; i <= nM; i++) {
      g.beginPath(); g.moveTo(512 + i * sM, 0); g.lineTo(512 + i * sM, 512); g.stroke();
      g.beginPath(); g.moveTo(512, i * sM); g.lineTo(1024, i * sM); g.stroke();
    }
    aggiungiUsura(g, 512, 0, 512, 512, 103, 0.05, 220);

    // Q_BL: Doghe legno rovere caldo con venature e giunti scuri
    g.fillStyle = '#8b5d36'; g.fillRect(0, 512, 512, 512);
    const nD = 16, hD = 512 / nD;
    for (let i = 0; i < nD; i++) {
      const sh = Math.round((r() - 0.5) * 20);
      g.fillStyle = `rgb(${138 + sh},${93 + Math.round(sh * 0.7)},${54 + Math.round(sh * 0.5)})`;
      g.fillRect(0, 512 + i * hD + 2, 512, hD - 3);
      g.fillStyle = 'rgba(30,16,8,0.36)'; g.fillRect(0, 512 + i * hD, 512, 2.5);
      for (let k = 0; k < 6; k++) {
        g.fillStyle = 'rgba(55,30,12,0.12)';
        g.fillRect(0, 512 + i * hD + 4 + r() * (hD - 8), 512, 1.3);
      }
    }
    aggiungiUsura(g, 0, 512, 512, 512, 104, 0.04, 180);

    // Q_BR: Pannelli architettonici esterni in alluminio/zinco con fughe sottili, rivetti e patina pioggia
    g.fillStyle = '#b4bcc4'; g.fillRect(512, 512, 512, 512);
    const nP = 8, wP = 512 / nP;
    for (let i = 0; i < nP; i++) {
      const sh = Math.round((r() - 0.5) * 12);
      const grP = g.createLinearGradient(512 + i * wP, 512, 512 + (i + 1) * wP, 512);
      grP.addColorStop(0, `rgb(${168 + sh},${176 + sh},${184 + sh})`);
      grP.addColorStop(0.5, `rgb(${184 + sh},${191 + sh},${198 + sh})`);
      grP.addColorStop(1, `rgb(${164 + sh},${172 + sh},${180 + sh})`);
      g.fillStyle = grP;
      g.fillRect(512 + i * wP + 2, 512, wP - 4, 512);
      g.fillStyle = 'rgba(34,40,48,0.42)'; g.fillRect(512 + i * wP, 512, 2.5, 512);
    }
    for (let y = 512; y < 1024; y += 128) {
      g.fillStyle = 'rgba(34,40,48,0.48)'; g.fillRect(512, y, 512, 3);
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(512, y + 3, 512, 1.5);
      // Striature sottili di pioggia sotto il giunto orizzontale
      for (let x = 518; x < 1020; x += 22) {
        g.fillStyle = `rgba(38,44,52,${(0.05 + r() * 0.08).toFixed(3)})`;
        g.fillRect(x, y + 4, 2 + r() * 3, 18 + r() * 44);
      }
      g.fillStyle = 'rgba(44,50,58,0.55)';
      for (let x = 524; x < 1020; x += 32) { g.fillRect(x, y + 7, 3, 3); g.fillRect(x, y - 9, 3, 3); }
    }
    aggiungiUsura(g, 512, 512, 512, 512, 105, 0.045, 280);
  }),

  // Mappa rugosità per arch (512x512 linear: gres 0.24, moquette 0.90, legno 0.55, metExt 0.45)
  archRough: texCanvas(512, 512, (g) => {
    const r = rng(111);
    const fillQ = (x, y, base, varR) => {
      g.fillStyle = `rgb(${base},${base},${base})`; g.fillRect(x, y, 256, 256);
      for (let i = 0; i < 320; i++) {
        const v = Math.max(20, Math.min(245, base + Math.round((r() - 0.5) * varR)));
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(x + r() * 248, y + r() * 248, 3 + r() * 10, 3 + r() * 10);
      }
    };
    fillQ(0, 0, 62, 34);     // pav lucido con zone usurate più opache
    fillQ(256, 0, 228, 22);  // moquette molto opaca
    fillQ(0, 256, 138, 30);  // legno satinato
    fillQ(256, 256, 118, 36);// pannelli metallici satinati
    // Fughe più opache sul pavimento
    g.strokeStyle = 'rgb(215,215,215)'; g.lineWidth = 2;
    for (let i = 0; i <= 8; i++) {
      g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 256); g.stroke();
      g.beginPath(); g.moveTo(0, i * 32); g.lineTo(256, i * 32); g.stroke();
    }
  }, true),

  // 2) Acciaio spazzolato architettonico (512x512) + roughnessMap
  acciaio: texCanvas(512, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, '#c6cdd6'); grd.addColorStop(0.5, '#b2bac4'); grd.addColorStop(1, '#9ca5b0');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    const r = rng(202);
    for (let y = 0; y < h; y += 2) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.065)' : 'rgba(25,30,38,0.065)';
      g.fillRect(0, y, w, 1.2);
    }
    g.strokeStyle = 'rgba(35,40,48,0.32)'; g.lineWidth = 2;
    for (let y = 128; y < h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    aggiungiUsura(g, 0, 0, w, h, 203, 0.038, 240);
  }),
  acciaioRough: texCanvas(512, 512, (g, w, h) => {
    g.fillStyle = 'rgb(84,84,84)'; g.fillRect(0, 0, w, h);
    const r = rng(204);
    for (let y = 0; y < h; y += 3) {
      const v = 72 + Math.round(r() * 44);
      g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, w, 2);
    }
    for (let i = 0; i < 200; i++) {
      const v = 90 + Math.round(r() * 65);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(r() * w, r() * h, 4 + r() * 14, 3 + r() * 8);
    }
  }, true),

  // 3) Atlante arredi / materiali vari (1024x1024 in 8 zone 512x256 -> consente <=4 mat su bar/negozio/banchi!)
  // Row 0 (v 0.75..1.00): L = tessuto blu imbottito | R = legno caldo rovere
  // Row 1 (v 0.50..0.75): L = foglie verdi venate   | R = marmo/pietra chiara venata
  // Row 2 (v 0.25..0.50): L = gomma/antracite nastro| R = tastiere / prese / pannelli controllo
  // Row 3 (v 0.00..0.25): L = neutro satinato chiaro (per tint valigie/bottiglie/cibo/prodotti) | R = lamelle gomma/acciaio
  arredo: texCanvas(1024, 1024, (g) => {
    const r = rng(303);
    // R0-L: Tessuto blu imbottito con cuciture
    g.fillStyle = '#20354c'; g.fillRect(0, 0, 512, 256);
    for (let y = 0; y < 256; y += 6) {
      g.fillStyle = y % 12 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.075)';
      g.fillRect(0, y, 512, 3);
    }
    g.strokeStyle = 'rgba(8,14,24,0.45)'; g.lineWidth = 2.5;
    for (let x = 64; x < 512; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
    aggiungiUsura(g, 0, 0, 512, 256, 304, 0.04, 140);

    // R0-R: Legno caldo rovere (per banconi, bar, negozio)
    g.fillStyle = '#8b5d36'; g.fillRect(512, 0, 512, 256);
    for (let i = 0; i < 8; i++) {
      const sh = Math.round((r() - 0.5) * 18);
      g.fillStyle = `rgb(${138 + sh},${93 + Math.round(sh * 0.7)},${54 + Math.round(sh * 0.5)})`;
      g.fillRect(512, i * 32 + 2, 512, 29);
      g.fillStyle = 'rgba(28,15,6,0.34)'; g.fillRect(512, i * 32, 512, 2);
      for (let k = 0; k < 4; k++) {
        g.fillStyle = 'rgba(55,30,12,0.12)';
        g.fillRect(512, i * 32 + 5 + r() * 22, 512, 1.4);
      }
    }
    aggiungiUsura(g, 512, 0, 512, 256, 305, 0.04, 140);

    // R1-L: Foglie botaniche verdi con venatura
    const grF = g.createLinearGradient(0, 256, 512, 512);
    grF.addColorStop(0, '#2a5a32'); grF.addColorStop(0.5, '#3d7845'); grF.addColorStop(1, '#234a29');
    g.fillStyle = grF; g.fillRect(0, 256, 512, 256);
    g.strokeStyle = 'rgba(136,188,108,0.38)'; g.lineWidth = 3;
    for (let x = 32; x < 512; x += 64) { g.beginPath(); g.moveTo(x, 256); g.lineTo(x, 512); g.stroke(); }
    aggiungiUsura(g, 0, 256, 512, 256, 306, 0.05, 130);

    // R1-R: Marmo/pietra chiara venata (piani bar, vasi, zoccoli)
    g.fillStyle = '#d4cfc5'; g.fillRect(512, 256, 512, 256);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(72,66,58,0.11)' : 'rgba(255,253,248,0.18)';
      g.fillRect(512 + r() * 508, 256 + r() * 252, 3 + r() * 7, 2 + r() * 4);
    }
    g.strokeStyle = 'rgba(92,86,78,0.22)'; g.lineWidth = 2;
    for (let k = 0; k < 8; k++) {
      g.beginPath(); g.moveTo(512 + r() * 140, 256 + r() * 256);
      g.quadraticCurveTo(740 + r() * 80, 280 + r() * 200, 1024, 256 + r() * 256); g.stroke();
    }
    aggiungiUsura(g, 512, 256, 512, 256, 307, 0.04, 140);

    // R2-L: Gomma scura / antracite tecnico con sottili scanalature
    g.fillStyle = '#252a31'; g.fillRect(0, 512, 512, 256);
    for (let y = 516; y < 768; y += 10) {
      g.fillStyle = 'rgba(10,12,16,0.42)'; g.fillRect(0, y, 512, 3);
      g.fillStyle = 'rgba(255,255,255,0.035)'; g.fillRect(0, y + 3, 512, 1.5);
    }
    aggiungiUsura(g, 0, 512, 512, 256, 308, 0.04, 140);

    // R2-R: Pannello prese USB/elettriche e tastiera PC
    g.fillStyle = '#2b313a'; g.fillRect(512, 512, 512, 256);
    // Metà superiore: prese ricarica
    for (let i = 0; i < 6; i++) {
      const px = 532 + i * 80;
      g.fillStyle = '#3f4752'; g.fillRect(px, 526, 60, 86);
      g.fillStyle = '#12151a'; g.beginPath(); g.arc(px + 30, 558, 13, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#dde4ec'; g.fillRect(px + 23, 556, 4, 4); g.fillRect(px + 33, 556, 4, 4);
      g.fillStyle = '#26bd76'; g.fillRect(px + 20, 590, 20, 7);
    }
    // Metà inferiore: griglia tasti tastiera
    g.fillStyle = '#1b1f25'; g.fillRect(524, 632, 488, 120);
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 15; col++) {
        g.fillStyle = (row === 4 && col >= 4 && col <= 10) ? '#3b424c' : '#313740';
        g.fillRect(536 + col * 31, 642 + row * 21, 26, 16);
      }
    }

    // R3-L: Neutro satinato chiaro con micro-grana (perfetto per tint RGB via vertexColors!)
    g.fillStyle = '#e6e4df'; g.fillRect(0, 768, 512, 256);
    for (let i = 0; i < 420; i++) {
      const v = 216 + Math.round((r() - 0.5) * 24);
      g.fillStyle = `rgb(${v},${v},${v - 2})`;
      g.fillRect(r() * 508, 768 + r() * 252, 3 + r() * 8, 2 + r() * 5);
    }
    // Sottili righe di cucitura / rilievo
    g.strokeStyle = 'rgba(0,0,0,0.08)'; g.lineWidth = 1.5;
    for (let y = 800; y < 1024; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }

    // R3-R: Lamelle gomma pesante nastro trasportatore
    g.fillStyle = '#1d2128'; g.fillRect(512, 768, 512, 256);
    for (let x = 512; x < 1024; x += 24) {
      g.fillStyle = '#2b303a'; g.fillRect(x + 2, 768, 20, 256);
      g.fillStyle = '#101318'; g.fillRect(x, 768, 3, 256);
      g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x + 4, 768, 3, 256);
    }
    aggiungiUsura(g, 512, 768, 512, 256, 309, 0.05, 160);
  }),

  arredoRough: texCanvas(512, 512, (g) => {
    const r = rng(311);
    const fillZ = (x, y, w, h, b) => {
      g.fillStyle = `rgb(${b},${b},${b})`; g.fillRect(x, y, w, h);
      for (let i = 0; i < 140; i++) {
        const v = Math.max(25, Math.min(245, b + Math.round((r() - 0.5) * 30)));
        g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x + r() * w, y + r() * h, 4 + r() * 10, 4 + r() * 8);
      }
    };
    fillZ(0, 0, 256, 128, 210);     // tessuto opaco
    fillZ(256, 0, 256, 128, 138);   // legno satinato
    fillZ(0, 128, 256, 128, 165);   // foglie semi-lucide
    fillZ(256, 128, 256, 128, 86);  // marmo lucido
    fillZ(0, 256, 256, 128, 215);   // gomma opaca
    fillZ(256, 256, 256, 128, 150); // plastica tecnica
    fillZ(0, 384, 256, 128, 122);   // neutro prodotti/valigie
    fillZ(256, 384, 256, 128, 205); // lamelle gomma
  }, true),

  // 4) Atlante luminoso + segnaletica proporzionata 6:1 + schermate nitide (1024x1024)
  luce: texCanvas(1024, 1024, (g) => {
    const drawBanner = (y, bg, bar, mainTxt, subTxt) => {
      g.fillStyle = bg; g.fillRect(0, y, 1024, 148);
      g.fillStyle = bar; g.fillRect(0, y, 1024, 16); g.fillRect(0, y + 132, 1024, 16);
      g.fillStyle = '#ffffff'; g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(mainTxt, 512, y + 58);
      g.fillStyle = '#ffd65c'; g.font = 'bold 28px sans-serif';
      g.fillText(subTxt, 512, y + 104);
    };
    // 5 insegne larghe 1024x148 (v = 1 - y/1024)
    drawBanner(0,   '#122844', '#e8b638', 'CHECK-IN  ↑    IMBARCO  →', 'CONTROLLI SICUREZZA  ↑    USCITA  ←');
    drawBanner(152, '#10334e', '#24a66a', 'GATE  A1 - A4   •   IMBARCO', 'PREPARARE CARTA D\'IMBARCO E DOCUMENTO →');
    drawBanner(304, '#3a2216', '#d89b44', 'CAFFÈ PARTENZE   •   BAR', 'ESPRESSO  •  CORNETTI  •  PANINI CALDI');
    drawBanner(456, '#1a2f44', '#c9943c', 'BOTTEGA DELL\'AEROPORTO', 'LIBRI  •  PROFUMI  •  PRODOTTI TIPICI  •  DONI');
    drawBanner(608, '#162c44', '#e2b13c', 'RITIRO BAGAGLI  1   •   ARRIVI', 'VOLI NAZIONALI E INTERNAZIONALI');

    // Fascia bassa (y 768..1024, v 0..0.25) divisa in 3 pannelli:
    // 1) Plafoniera LED calda (x 0..340)
    const grP = g.createLinearGradient(0, 768, 340, 1024);
    grP.addColorStop(0, '#fffdf5'); grP.addColorStop(1, '#f4ead2');
    g.fillStyle = grP; g.fillRect(0, 768, 340, 256);
    g.strokeStyle = 'rgba(175,165,145,0.35)'; g.lineWidth = 3;
    for (let x = 42; x < 340; x += 42) { g.beginPath(); g.moveTo(x, 768); g.lineTo(x, 1024); g.stroke(); }

    // 2) Monitor FIDS voli (x 342..682)
    g.fillStyle = '#0e141c'; g.fillRect(342, 768, 340, 256);
    g.fillStyle = '#1b385b'; g.fillRect(342, 768, 340, 42);
    g.fillStyle = '#ffcf48'; g.font = 'bold 18px monospace'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('ORA  DESTINAZIONE  GATE', 354, 789);
    const voli = ['09:20 BONILAND      A1', '09:35 OLILAND       A2', '09:50 LEOLANDIA     A3', '10:05 SANTORIA      A4', '10:20 INTERNAZ.     B1'];
    g.font = 'bold 17px monospace';
    voli.forEach((v, i) => {
      g.fillStyle = i % 2 === 0 ? '#ffd55a' : '#eaf0f6';
      g.fillText(v, 354, 834 + i * 36);
    });

    // 3) Schermata Operatore Check-in / X-Ray (x 684..1024)
    g.fillStyle = '#0c1824'; g.fillRect(684, 768, 340, 256);
    g.fillStyle = '#153a5c'; g.fillRect(684, 768, 340, 36);
    g.fillStyle = '#6fe2a8'; g.font = 'bold 16px monospace'; g.textAlign = 'left';
    g.fillText('SISTEMA SCALO  •  OK', 698, 786);
    // Sagoma valigia ai raggi X (arancio organico + blu metallo)
    g.fillStyle = '#142a40'; g.fillRect(700, 818, 175, 130);
    g.strokeStyle = '#3886c4'; g.lineWidth = 3; g.strokeRect(722, 844, 126, 78);
    g.fillStyle = 'rgba(235,148,46,0.75)'; g.fillRect(734, 856, 56, 54);
    g.fillStyle = 'rgba(54,148,224,0.80)'; g.fillRect(796, 862, 42, 42);
    // Colonna destra stato check-in/bilancia
    g.fillStyle = '#eef4fa'; g.font = 'bold 15px monospace';
    g.fillText('PESO: 14.6 KG', 886, 836);
    g.fillStyle = '#5cd89a'; g.fillText('STATO: VALIDO', 886, 864);
    g.fillStyle = '#ffd55a'; g.fillText('POSTO: 12A', 886, 892);
    g.fillStyle = '#a8c2dc'; g.fillText('GATE:  A2', 886, 920);
    g.fillStyle = '#22496e'; g.fillRect(700, 964, 308, 42);
    g.fillStyle = '#ffffff'; g.fillText('VOLO AB 214  •  IMBARCO APERTO', 712, 985);
  }),
};

// ESATTAMENTE 5 MATERIALI CONDIVISI (tutti con vertexColors per AO negli angoli + tint!)
const MATS = {
  arch:    new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.arch, roughnessMap: TEX.archRough, roughness: 1.0, metalness: 0.14, vertexColors: true }),
  acciaio: new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.acciaio, roughnessMap: TEX.acciaioRough, roughness: 1.0, metalness: 0.76, vertexColors: true }),
  vetro:   new THREE.MeshStandardMaterial({ color: 0x7aaac4, roughness: 0.08, metalness: 0.25, transparent: true, opacity: 0.38, vertexColors: true }),
  arredo:  new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.arredo, roughnessMap: TEX.arredoRough, roughness: 1.0, metalness: 0.08, vertexColors: true }),
  luce:    new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.luce, roughness: 0.24, metalness: 0.06, emissive: 0xffffff, emissiveMap: TEX.luce, emissiveIntensity: 0.74, vertexColors: true }),
};

// Coordinate UV degli atlanti (con margine di sicurezza anti-bleeding)
const UV = {
  // arch (4 quadranti)
  pav:      [0.015, 0.515, 0.485, 0.985],
  moq:      [0.515, 0.515, 0.985, 0.985],
  legno:    [0.015, 0.015, 0.485, 0.485],
  metExt:   [0.515, 0.015, 0.985, 0.485],
  // arredo (8 zone)
  tessuto:  [0.015, 0.765, 0.485, 0.985],
  legnoA:   [0.515, 0.765, 0.985, 0.985],
  foglia:   [0.015, 0.515, 0.485, 0.735],
  pietra:   [0.515, 0.515, 0.985, 0.735],
  scuro:    [0.015, 0.265, 0.485, 0.485],
  pannello: [0.515, 0.265, 0.985, 0.485],
  prese:    [0.515, 0.385, 0.985, 0.485],
  tastiera: [0.515, 0.265, 0.985, 0.370],
  neutro:   [0.015, 0.015, 0.485, 0.235],
  lamelle:  [0.515, 0.015, 0.985, 0.235],
  // luce (5 banner + 3 pannelli bassi)
  segAtrio: [0.01, 0.860, 0.99, 0.995],
  segGate:  [0.01, 0.712, 0.99, 0.847],
  segBar:   [0.01, 0.563, 0.99, 0.698],
  segNeg:   [0.01, 0.415, 0.99, 0.550],
  segRit:   [0.01, 0.266, 0.99, 0.401],
  plaf:     [0.01, 0.010, 0.32, 0.240],
  monitor:  [0.34, 0.010, 0.66, 0.240],
  xray:     [0.675, 0.010, 0.99, 0.240],
};

// ============================================================================
// BUILDER AVANZATO: SPIGOLI SMUSSATI, TORNIO, TUBI, AO VERTEX COLORS, MERGE
// ============================================================================
const _tmpV = new THREE.Vector3();
const _tmpN = new THREE.Vector3();

// Crea un parallelepipedo con veri spigoli smussati (1-3 cm) e dimensioni ESATTE (w, h, d)!
function makeBevelBoxGeo(w, h, d, r, segs = 1) {
  const rr = Math.min(r, w * 0.24, h * 0.24, d * 0.24);
  if (rr < 0.002) return new THREE.BoxGeometry(w, h, d);
  const hw = w * 0.5 - rr, hh = h * 0.5 - rr;
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh);
  s.lineTo(hw, -hh);
  s.lineTo(hw, hh);
  s.lineTo(-hw, hh);
  s.closePath();
  const depth = Math.max(0.004, d - rr * 2);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: rr,
    bevelSize: rr,
    bevelSegments: segs,
    curveSegments: segs,
  });
  geo.translate(0, 0, -depth * 0.5);
  const uv = geo.attributes.uv;
  const pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    uv.setXY(i, Math.max(0, Math.min(1, px / Math.max(0.05, w) + 0.5)), Math.max(0, Math.min(1, py / Math.max(0.05, h) + 0.5)));
  }
  return geo;
}

function finalizeGeo(geo, mat4, uvRect = null, tint = null, aoFloor = true) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.applyMatrix4(mat4);
  if (!g.attributes.normal) g.computeVertexNormals();
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const n = pos.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (uvRect) {
    const [u0, v0, u1, v1] = uvRect;
    const uv = g.attributes.uv;
    for (let i = 0; i < n; i++) {
      const u = Math.max(0, Math.min(1, uv.getX(i)));
      const v = Math.max(0, Math.min(1, uv.getY(i)));
      uv.setXY(i, u0 + u * (u1 - u0), v0 + v * (v1 - v0));
    }
  }
  // Colori dei vertici: ombra AO al contatto col pavimento + sotto-superfici + eventuale tint RGB!
  const tr = tint ? tint[0] : 1, tg = tint ? tint[1] : 1, tb = tint ? tint[2] : 1;
  const cols = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const y = pos.getY(i);
    const ny = nor.getY(i);
    let ao = 1.0;
    if (aoFloor && y < 0.42) ao *= 0.78 + 0.22 * Math.max(0, y / 0.42);
    if (ny < -0.35) ao *= 0.84;
    else if (ny > 0.75) ao *= 1.02;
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
    this.q = q;
    this.d = det(q);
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
  add(geo, k, uvRect = null, tint = null, aoFloor = true) {
    const g = finalizeGeo(geo, this.top(), uvRect, tint, aoFloor);
    if (!this.parts.has(k)) this.parts.set(k, []);
    this.parts.get(k).push(g);
  }
  box(k, w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, uv = null, tint = null) {
    this.push(x, y, z, ry, rx, rz);
    this.add(new THREE.BoxGeometry(w, h, d), k, uv, tint);
    this.pop();
  }
  // Scatola con spigoli smussati 1-3 cm (alta smussati veri, media/leggera scatola o smusso leggero)
  bevel(k, w, h, d, x = 0, y = 0, z = 0, r = 0.02, ry = 0, rx = 0, rz = 0, uv = null, tint = null) {
    this.push(x, y, z, ry, rx, rz);
    if (this.d < 2) {
      this.add(new THREE.BoxGeometry(w, h, d), k, uv, tint);
    } else {
      const geo = makeBevelBoxGeo(w, h, d, r, 1);
      this.add(geo, k, uv, tint);
    }
    this.pop();
  }
  cyl(k, rt, rb, h, s = 12, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, uv = null, tint = null) {
    const ss = this.d === 0 ? Math.min(6, s) : (this.d === 1 ? Math.max(6, Math.round(s * 0.6)) : s);
    this.push(x, y, z, ry, rx, rz);
    this.add(new THREE.CylinderGeometry(rt, rb, h, ss), k, uv, tint);
    this.pop();
  }
  // Solido di rivoluzione tornito (bottiglie, tazze, vasi, lampade, rulli sagomati, ruote)
  lathe(k, pts2, s = 14, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, uv = null, tint = null) {
    const ss = this.d === 0 ? 6 : (this.d === 1 ? Math.max(6, Math.round(s * 0.55)) : s);
    const vecs = pts2.map(([px, py]) => new THREE.Vector2(px, py));
    this.push(x, y, z, ry, rx, rz);
    this.add(new THREE.LatheGeometry(vecs, ss), k, uv, tint);
    this.pop();
  }
  // Tubo curvo (maniglioni, cavi, braccioli, microfoni, maniglie valigie)
  tube(k, pts3, rad = 0.02, tSeg = 12, rSeg = 8, uv = null, tint = null) {
    const ts = this.d === 0 ? 4 : (this.d === 1 ? Math.max(4, Math.round(tSeg * 0.55)) : tSeg);
    const rs = this.d === 0 ? 4 : (this.d === 1 ? Math.max(5, Math.round(rSeg * 0.65)) : rSeg);
    const curve = new THREE.CatmullRomCurve3(pts3.map(p => new THREE.Vector3(p[0], p[1], p[2])));
    this.add(new THREE.TubeGeometry(curve, ts, rad, rs, false), k, uv, tint);
  }
  // Asta cilindrica tra A e B (travi reticolari, tiranti, diagonali)
  strut(k, ax, ay, az, bx, by, bz, r = 0.055, s = 6, uv = null, tint = null) {
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.01) return;
    const ss = this.d === 0 ? 4 : s;
    const dir = new THREE.Vector3(dx, dy, dz).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const geo = new THREE.CylinderGeometry(r, r, len, ss);
    geo.applyQuaternion(quat);
    geo.translate((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
    this.add(geo, k, uv, tint);
  }
  // Vite / testa bullone esagonale in rilievo
  bolt(k, x, y, z, r = 0.012, h = 0.012, rx = 0, rz = 0) {
    if (this.d < 2) return;
    this.cyl(k, r, r, h, 6, x, y, z, 0, rx, rz);
  }
  buildSingleMesh(name = '') {
    const mergedPerMat = [];
    const mats = [];
    for (const [k, geos] of this.parts) {
      if (!geos.length) continue;
      mergedPerMat.push(mergeGeometries(geos, false));
      mats.push(MATS[k]);
    }
    if (!mergedPerMat.length) return null;
    const finalGeo = mergedPerMat.length === 1 ? mergedPerMat[0] : mergeGeometries(mergedPerMat, true);
    const mesh = new THREE.Mesh(finalGeo, mats.length === 1 ? mats[0] : mats);
    if (name) mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

// ============================================================================
// HELPER CONDIVISI AD ALTO DETTAGLIO (PIANTE, CESTINI, COLONNE, MONITOR, OGGETTI)
// ============================================================================
function aggiungiPavimentoGriglia(b, k, uv, x0, x1, z0, z1, yTop, nx, nz) {
  const dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
  for (let ix = 0; ix < nx; ix++) {
    for (let iz = 0; iz < nz; iz++) {
      b.box(k, dx - 0.003, yTop, dz - 0.003, x0 + (ix + 0.5) * dx, yTop / 2, z0 + (iz + 0.5) * dz, 0, 0, 0, uv);
    }
  }
}

function aggiungiVasoPianta(b, q, x, z) {
  const d = det(q);
  if (d === 0) return;
  const sV = d === 2 ? 12 : 8;
  b.lathe('arredo', [[0.34, 0], [0.37, 0.08], [0.43, 0.58], [0.46, 0.63], [0.41, 0.64], [0.39, 0.58]], sV, x, 0, z, 0, 0, 0, UV.pietra);
  b.cyl('acciaio', 0.38, 0.39, 0.07, sV, x, 0.035, z);
  b.cyl('arredo', 0.39, 0.39, 0.04, sV, x, 0.59, z, 0, 0, 0, UV.scuro);
  const nF = d === 2 ? 12 : 6;
  for (let i = 0; i < nF; i++) {
    const a = (i / nF) * Math.PI * 2 + (i % 2) * 0.24;
    const inner = i % 2 === 0;
    const hL = inner ? 0.90 : 0.70, tilt = inner ? 0.34 : 0.62, rad = inner ? 0.13 : 0.23;
    b.push(x + Math.cos(a) * rad, 0.60, z + Math.sin(a) * rad, -a, 0, -tilt);
    b.box('arredo', 0.022, hL * 0.54, 0.14, 0, hL * 0.27, 0, 0, 0, 0, UV.foglia);
    if (d === 2) b.box('arredo', 0.018, hL * 0.46, 0.10, 0.07, hL * 0.70, 0, 0, 0, -0.44, UV.foglia);
    b.pop();
  }
}

function aggiungiCestino(b, q, x, z) {
  const d = det(q);
  if (d === 0) return;
  const sC = d === 2 ? 12 : 8;
  b.cyl('arredo', 0.24, 0.25, 0.08, sC, x, 0.04, z, 0, 0, 0, UV.scuro);
  b.cyl('acciaio', 0.23, 0.23, 0.74, sC, x, 0.45, z);
  b.cyl('arredo', 0.24, 0.24, 0.12, sC, x, 0.86, z, 0, 0, 0, UV.scuro);
  b.cyl('acciaio', 0.22, 0.24, 0.06, sC, x, 0.95, z);
  if (d === 2) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      b.box('arredo', 0.14, 0.08, 0.05, x + Math.cos(a) * 0.21, 0.86, z + Math.sin(a) * 0.21, -a, 0, 0, UV.scuro);
    }
  }
}

function aggiungiColonnaRivestita(b, q, x, z, hCol, conPrese = false) {
  const d = det(q);
  const sC = seg(q, 14, 10, 6);
  b.cyl('arredo', 0.62, 0.66, 0.34, sC, x, 0.17, z, 0, 0, 0, UV.pietra);
  b.cyl('acciaio', 0.60, 0.62, 0.12, sC, x, 0.40, z);
  b.cyl('acciaio', 0.50, 0.52, hCol - 0.82, sC, x, 0.46 + (hCol - 0.82) / 2, z);
  if (d >= 1) {
    for (let ry = 1.65; ry < hCol - 0.6; ry += 1.45) {
      b.cyl('arredo', 0.53, 0.53, 0.045, sC, x, ry, z, 0, 0, 0, UV.scuro);
    }
    b.cyl('acciaio', 0.70, 0.50, 0.40, sC, x, hCol - 0.25, z);
    if (d === 2) {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        b.strut('acciaio', x + Math.cos(a) * 0.40, hCol - 0.72, z + Math.sin(a) * 0.40,
          x + Math.cos(a) * 1.30, hCol + 0.08, z + Math.sin(a) * 1.30, 0.055, 6);
      }
    }
  }
  if (conPrese && d >= 1) {
    b.cyl('arredo', 0.66, 0.66, 0.05, sC, x, 1.02, z, 0, 0, 0, UV.legnoA);
    b.cyl('arredo', 0.55, 0.55, 0.22, sC, x, 1.15, z, 0, 0, 0, UV.prese);
    if (d === 2) {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        b.box('acciaio', 0.14, 0.06, 0.04, x + Math.cos(a) * 0.54, 1.15, z + Math.sin(a) * 0.54, -a, 0, 0);
      }
    }
  }
}

// Monitor desktop realistico su piedistallo con cornice smussata, schermo acceso e cavo!
function aggiungiMonitorDesk(b, q, x, yBase, z, ry = 0, uvScreen = UV.xray, w = 0.52, h = 0.34) {
  const d = det(q);
  b.push(x, yBase, z, ry, 0, 0);
  // Base pesante smussata + stelo inclinato + giunto snodo
  b.bevel('arredo', w * 0.46, 0.022, 0.19, 0, 0.011, 0, 0.006, 0, 0, 0, UV.scuro);
  b.box('acciaio', 0.055, 0.22, 0.032, 0, 0.12, -0.04, 0, -0.14, 0);
  // Scocca schermo smussata + pannello luminoso
  b.bevel('arredo', w, h, 0.036, 0, 0.14 + h * 0.5, 0.01, 0.012, 0, -0.06, 0, UV.scuro);
  b.box('luce', w - 0.045, h - 0.045, 0.008, 0, 0.14 + h * 0.5, 0.030, 0, -0.06, 0, uvScreen);
  if (d === 2) {
    // Cavo alimentazione curvo sul retro
    b.tube('arredo', [[0, 0.22, -0.03], [0.02, 0.10, -0.10], [0.05, 0.01, -0.15]], 0.007, 8, 5, UV.scuro);
  }
  b.pop();
}

// Tastiera + mouse + cavo sul piano di lavoro
function aggiungiTastieraMouse(b, q, x, yBase, z, ry = 0) {
  const d = det(q);
  if (d === 0) return;
  b.push(x, yBase, z, ry, 0, 0);
  b.bevel('arredo', 0.42, 0.020, 0.15, 0, 0.012, 0, 0.005, 0, 0.06, 0, UV.tastiera);
  // Mouse ergonomico smussato + cavo
  b.bevel('arredo', 0.064, 0.026, 0.105, 0.28, 0.013, 0.01, 0.012, 0, 0, 0, UV.scuro);
  if (d === 2) {
    // File di tasti in rilievo + cavo
    for (let r = -1; r <= 1; r++) {
      b.box('arredo', 0.38, 0.008, 0.028, 0, 0.023, r * 0.038, 0, 0.06, 0, UV.tastiera);
    }
    b.tube('arredo', [[0.28, 0.014, -0.04], [0.24, 0.014, -0.12], [0.14, 0.014, -0.18]], 0.005, 6, 5, UV.scuro);
  }
  b.pop();
}

// Colonnina tendinastro aeroportuale in acciaio con base zavorrata smussata e cordone
function aggiungiColonnina(b, q, x, z) {
  const d = det(q);
  const sC = d === 2 ? 12 : 8;
  b.lathe('acciaio', [[0.18, 0], [0.18, 0.03], [0.14, 0.06], [0.04, 0.075]], sC, x, 0, z);
  b.cyl('acciaio', 0.032, 0.032, 0.88, sC, x, 0.51, z);
  b.cyl('arredo', 0.042, 0.042, 0.10, sC, x, 0.93, z, 0, 0, 0, UV.scuro);
  b.cyl('acciaio', 0.044, 0.044, 0.018, sC, x, 0.99, z);
}

// Bottiglia tornita realistica (vino, liquore, acqua, sciroppo) con etichetta e tappo!
function aggiungiBottiglia(b, q, x, yBase, z, h = 0.28, r = 0.038, tint = [0.22, 0.45, 0.26], isVetro = false) {
  const sB = det(q) === 2 ? 7 : 5;
  const pts = [
    [0.001, 0], [r, 0], [r, h * 0.58], [r * 0.34, h * 0.78], [r * 0.34, h], [0.001, h]
  ];
  b.lathe(isVetro ? 'vetro' : 'arredo', pts, sB, x, yBase, z, 0, 0, 0, isVetro ? null : UV.neutro, tint);
  if (det(q) === 2) {
    b.cyl('arredo', r * 1.03, r * 1.03, h * 0.25, sB, x, yBase + h * 0.32, z, 0, 0, 0, UV.neutro, [0.95, 0.92, 0.84]);
    b.cyl('acciaio', r * 0.37, r * 0.36, h * 0.09, sB, x, yBase + h * 0.95, z);
  }
}

// Tazzina da caffè tornita con piattino e manico curvo!
function aggiungiTazzina(b, q, x, yBase, z, scale = 1.0, tint = [0.96, 0.95, 0.92]) {
  const sT = det(q) === 2 ? 8 : 5;
  b.cyl('arredo', 0.062 * scale, 0.050 * scale, 0.012 * scale, sT, x, yBase + 0.006 * scale, z, 0, 0, 0, UV.neutro, tint);
  b.cyl('arredo', 0.038 * scale, 0.025 * scale, 0.056 * scale, sT, x, yBase + 0.038 * scale, z, 0, 0, 0, UV.neutro, tint);
  if (det(q) === 2) {
    b.tube('arredo', [
      [x + 0.032 * scale, yBase + 0.054 * scale, z],
      [x + 0.050 * scale, yBase + 0.042 * scale, z],
      [x + 0.030 * scale, yBase + 0.024 * scale, z]
    ], 0.005 * scale, 4, 4, UV.neutro, tint);
  }
}

// ----------------------------------------------------------------------------
// 1. ATRIO — 24 x 24 x 9 m (copertura curva reticolare, facciata vetrata, arredi)
// ----------------------------------------------------------------------------
function creaAtrio(q = 'media') {
  const g = new THREE.Group();
  const d = det(q);
  const W = 24, D = 24, H0 = 6.2, Hpeak = 8.95;
  const archY = x => H0 + (Hpeak - H0) * (1 - (x / (W / 2)) ** 2);

  // --- STRUTTURA PRINCIPALE ---
  const b = new Builder(q);

  // Pavimento gres lucido con fughe + zoccolo perimetrale
  if (d === 0) {
    b.box('arch', W, 0.05, D, 0, 0.025, 0, 0, 0, 0, UV.pav);
  } else {
    aggiungiPavimentoGriglia(b, 'arch', UV.pav, -W / 2, W / 2, -D / 2, D / 2, 0.05, d === 2 ? 6 : 4, d === 2 ? 6 : 4);
    b.box('arredo', W, 0.016, 1.35, 0, 0.058, 10.6, 0, 0, 0, UV.scuro);
  }

  // 4 Colonne rivestite interne con zoccoli e saette
  if (d >= 1) {
    for (const cx of [-6.8, 6.8]) {
      for (const cz of [-5.8, 5.8]) {
        aggiungiColonnaRivestita(b, q, cx, cz, archY(cx) - 0.72, false);
      }
    }
  } else {
    for (const cx of [-6.8, 6.8]) for (const cz of [-5.8, 5.8]) b.box('acciaio', 0.85, archY(cx) - 0.1, 0.85, cx, (archY(cx) - 0.1) / 2, cz);
  }

  // Copertura curva in lastre + travi reticolari spaziali in acciaio
  const roofSegs = seg(q, 14, 10, 2);
  for (let i = 0; i < roofSegs; i++) {
    const x1 = -W / 2 + (W * i) / roofSegs, x2 = -W / 2 + (W * (i + 1)) / roofSegs;
    const y1 = archY(x1), y2 = archY(x2);
    const xm = (x1 + x2) * 0.5, ym = (y1 + y2) * 0.5;
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
    const isSkylight = d >= 1 && i >= Math.floor(roofSegs * 0.35) && i < Math.ceil(roofSegs * 0.65);
    b.box(isSkylight ? 'vetro' : 'arch', len + 0.06, isSkylight ? 0.08 : 0.22, D + 0.3,
      xm, ym + (isSkylight ? 0.06 : 0.14), 0, 0, 0, ang, isSkylight ? null : UV.metExt);
    if (d >= 1) b.box('acciaio', 0.12, 0.14, D + 0.2, x1, y1 - 0.02, 0);
  }
  b.box('acciaio', 0.34, 0.30, D + 0.4, -W / 2 - 0.06, H0 + 0.06, 0);
  b.box('acciaio', 0.34, 0.30, D + 0.4,  W / 2 + 0.06, H0 + 0.06, 0);

  // 5 Travi reticolari curve complete (solo media/alta — in leggera 3 arcarecci semplici)
  if (d >= 1) {
    const trussZ = d === 2 ? [-11.4, -5.8, 0, 5.8, 11.4] : [-11.4, 0, 11.4];
    const tSegs = d === 2 ? 12 : 8;
    const trussDepth = 0.72;
    const rMain = d === 2 ? 0.075 : 0.068, rWeb = 0.044;
    for (const tz of trussZ) {
      for (let i = 0; i < tSegs; i++) {
        const x1 = -W / 2 + 0.2 + ((W - 0.4) * i) / tSegs;
        const x2 = -W / 2 + 0.2 + ((W - 0.4) * (i + 1)) / tSegs;
        const yt1 = archY(x1) - 0.05, yt2 = archY(x2) - 0.05;
        const yb1 = yt1 - trussDepth, yb2 = yt2 - trussDepth;
        b.strut('acciaio', x1, yt1, tz, x2, yt2, tz, rMain, 6);
        b.strut('acciaio', x1, yb1, tz, x2, yb2, tz, rMain, 6);
        b.strut('acciaio', x1, yb1, tz, x1, yt1, tz, rWeb, 5);
        if (i === tSegs - 1) b.strut('acciaio', x2, yb2, tz, x2, yt2, tz, rWeb, 5);
        if (i % 2 === 0) b.strut('acciaio', x1, yb1, tz, x2, yt2, tz, rWeb, 5);
        else b.strut('acciaio', x1, yt1, tz, x2, yb2, tz, rWeb, 5);
      }
    }
    if (d === 2) {
      for (const px of [-8.0, -4.0, 0, 4.0, 8.0]) {
        const yp = archY(px) - trussDepth * 0.5;
        b.box('acciaio', 0.10, 0.10, D - 0.6, px, yp, 0);
      }
    }
  }

  // Luci a soffitto sospese (plafoniere lineari con tiranti)
  if (d >= 1) {
    for (const lx of [-4.2, 4.2]) {
      for (const lz of [-7.5, -2.5, 2.5, 7.5]) {
        const yS = archY(lx) - 0.80, yL = yS - 0.50;
        b.bevel('acciaio', 0.34, 0.08, 2.6, lx, yL + 0.04, lz, 0.015);
        b.box('luce', 0.26, 0.03, 2.5, lx, yL - 0.01, lz, 0, 0, 0, UV.plaf);
        if (d === 2) {
          b.cyl('acciaio', 0.012, 0.012, 0.50, 5, lx, yL + 0.29, lz - 1.0);
          b.cyl('acciaio', 0.012, 0.012, 0.50, 5, lx, yL + 0.29, lz + 1.0);
        }
      }
    }
  }

  // 3 Pannelli di segnaletica appesa (CHECK-IN / IMBARCO / USCITA) con cornice smussata
  if (d >= 1) {
    for (const s of [{ x: 0, z: 6.4, uv: UV.segAtrio }, { x: -6.4, z: -0.5, uv: UV.segGate }, { x: 6.4, z: -0.5, uv: UV.segAtrio }]) {
      const yTop = archY(s.x) - 0.85, ySign = 4.65;
      b.bevel('acciaio', 4.3, 0.72, 0.16, s.x, ySign, s.z, 0.02);
      b.box('luce', 4.14, 0.60, 0.02, s.x, ySign, s.z + 0.085, 0, 0, 0, s.uv);
      b.box('luce', 4.14, 0.60, 0.02, s.x, ySign, s.z - 0.085, Math.PI, 0, 0, s.uv);
      const hTie = yTop - (ySign + 0.36);
      b.cyl('acciaio', 0.02, 0.02, hTie, 6, s.x - 1.65, ySign + 0.36 + hTie / 2, s.z);
      b.cyl('acciaio', 0.02, 0.02, hTie, 6, s.x + 1.65, ySign + 0.36 + hTie / 2, s.z);
    }
  }

  // Vasi con piante e cestini
  if (d >= 1) {
    for (const [px, pz] of [[-10.2, 9.8], [-4.6, 9.8], [4.6, 9.8], [10.2, 9.8], [-10.2, -9.8], [10.2, -9.8]]) {
      aggiungiVasoPianta(b, q, px, pz);
    }
    for (const [cx, cz] of [[-7.4, 9.9], [7.4, 9.9], [-7.4, -4.6], [7.4, -4.6]]) {
      aggiungiCestino(b, q, cx, cz);
    }
  }
  const mainMesh = b.buildSingleMesh('struttura_atrio');
  if (mainMesh) g.add(mainMesh);

  // --- PARETE SUD (+Z): Facciata vetrata con montanti 3D, pensilina e porta scorrevole ---
  const bSud = new Builder(q);
  const doorW = 5.0, doorH = 3.2;
  bSud.box('arredo', (W - doorW) / 2, 0.24, 0.26, -(W + doorW) / 4, 0.12, D / 2, 0, 0, 0, UV.pietra);
  bSud.box('arredo', (W - doorW) / 2, 0.24, 0.26,  (W + doorW) / 4, 0.12, D / 2, 0, 0, 0, UV.pietra);
  const nBay = d === 0 ? 2 : (d === 2 ? 12 : 8);
  for (let i = 0; i <= nBay; i++) {
    const x = -W / 2 + (W * i) / nBay;
    const inDoor = Math.abs(x) < doorW / 2 - 0.15;
    const y0 = inDoor ? doorH : 0.24, y1 = archY(x);
    bSud.box('acciaio', 0.14, y1 - y0, 0.28, x, (y0 + y1) * 0.5, D / 2 + 0.04);
    if (d === 2 && !inDoor) bSud.box('arredo', 0.04, y1 - y0, 0.30, x, (y0 + y1) * 0.5, D / 2 + 0.04, 0, 0, 0, UV.scuro);
  }
  const travY = d === 0 ? [] : (d === 2 ? [1.8, 3.2, 4.8, 6.2] : [3.2, 5.2]);
  for (const ty of travY) {
    if (ty === 3.2) bSud.box('acciaio', W, 0.16, 0.28, 0, ty, D / 2 + 0.04);
    else if (ty < 3.2) {
      bSud.box('acciaio', (W - doorW) / 2, 0.10, 0.22, -(W + doorW) / 4, ty, D / 2 + 0.04);
      bSud.box('acciaio', (W - doorW) / 2, 0.10, 0.22,  (W + doorW) / 4, ty, D / 2 + 0.04);
    } else {
      const span = W * Math.sqrt(Math.max(0.05, 1 - (ty - H0) / (Hpeak - H0)));
      bSud.box('acciaio', Math.min(W, span), 0.10, 0.22, 0, ty, D / 2 + 0.04);
    }
  }
  bSud.box('vetro', (W - doorW) / 2, H0 - 0.24, 0.05, -(W + doorW) / 4, 0.24 + (H0 - 0.24) / 2, D / 2);
  bSud.box('vetro', (W - doorW) / 2, H0 - 0.24, 0.05,  (W + doorW) / 4, 0.24 + (H0 - 0.24) / 2, D / 2);
  bSud.box('vetro', doorW, H0 - doorH, 0.05, 0, doorH + (H0 - doorH) / 2, D / 2);
  const gSeg = d === 0 ? 1 : 8;
  for (let i = 0; i < gSeg; i++) {
    const x1 = -W / 2 + (W * i) / gSeg, x2 = -W / 2 + (W * (i + 1)) / gSeg;
    const hG = Math.max(0.08, archY((x1 + x2) * 0.5) - H0);
    bSud.box('vetro', x2 - x1 - 0.02, hG, 0.05, (x1 + x2) * 0.5, H0 + hG / 2, D / 2);
  }
  bSud.bevel('acciaio', 0.22, doorH + 0.16, 0.34, -doorW / 2, (doorH + 0.16) / 2, D / 2 + 0.02, 0.02);
  bSud.bevel('acciaio', 0.22, doorH + 0.16, 0.34,  doorW / 2, (doorH + 0.16) / 2, D / 2 + 0.02, 0.02);
  bSud.bevel('arredo', doorW + 0.44, 0.26, 0.38, 0, doorH + 0.13, D / 2 + 0.04, 0.02, 0, 0, 0, UV.scuro);
  if (d >= 1) {
    bSud.bevel('acciaio', doorW + 3.8, 0.14, 1.9, 0, doorH + 0.48, D / 2 + 1.05, 0.02);
    bSud.box('vetro', doorW + 3.4, 0.05, 1.65, 0, doorH + 0.56, D / 2 + 1.05);
    for (const tx of [-3.4, -1.2, 1.2, 3.4]) {
      bSud.strut('acciaio', tx, doorH + 0.52, D / 2 + 1.82, tx, doorH + 1.85, D / 2 + 0.05, 0.028, 6);
    }
  }
  const mSud = bSud.buildSingleMesh('parete_sud');
  if (mSud) g.add(mSud);

  // Ante scorrevoli porta ingresso (anta_sx, anta_dx) con telaio e maniglioni inox
  const creaAnta = (nome, sx) => {
    const ba = new Builder(q);
    const aw = doorW / 2;
    ba.box('vetro', aw - 0.16, doorH - 0.26, 0.04, sx * aw / 2, doorH / 2, D / 2);
    if (d >= 1) {
      ba.box('acciaio', aw, 0.14, 0.09, sx * aw / 2, 0.07, D / 2);
      ba.box('acciaio', aw, 0.12, 0.09, sx * aw / 2, doorH - 0.06, D / 2);
      ba.box('acciaio', 0.10, doorH, 0.09, sx * 0.05, doorH / 2, D / 2);
      ba.box('acciaio', 0.10, doorH, 0.09, sx * (aw - 0.05), doorH / 2, D / 2);
      ba.box('acciaio', aw - 0.16, 0.05, 0.06, sx * aw / 2, 1.12, D / 2);
      ba.cyl('acciaio', 0.022, 0.022, 0.92, 8, sx * 0.20, 1.15, D / 2 + 0.08);
      ba.cyl('acciaio', 0.022, 0.022, 0.92, 8, sx * 0.20, 1.15, D / 2 - 0.08);
      ba.box('acciaio', 0.04, 0.04, 0.16, sx * 0.20, 1.52, D / 2);
      ba.box('acciaio', 0.04, 0.04, 0.16, sx * 0.20, 0.78, D / 2);
    }
    return ba.buildSingleMesh(nome);
  };
  g.add(creaAnta('anta_sx', -1));
  g.add(creaAnta('anta_dx', 1));

  // --- PARETE NORD (-Z): Boiserie legno acustica, zoccolo pietra e vetrata alta ---
  const bNord = new Builder(q);
  bNord.box('arredo', W, 0.36, 0.28, 0, 0.18, -D / 2, 0, 0, 0, UV.pietra);
  bNord.box('arch', W, 3.6, 0.26, 0, 0.36 + 1.8, -D / 2, 0, 0, 0, UV.legno);
  bNord.box('acciaio', W, 0.14, 0.32, 0, 4.02, -D / 2);
  bNord.box('arch', W, H0 - 4.08, 0.26, 0, 4.08 + (H0 - 4.08) / 2, -D / 2, 0, 0, 0, UV.metExt);
  for (let i = 0; i < gSeg; i++) {
    const x1 = -W / 2 + (W * i) / gSeg, x2 = -W / 2 + (W * (i + 1)) / gSeg;
    const hG = Math.max(0.08, archY((x1 + x2) * 0.5) - H0);
    bNord.box('vetro', x2 - x1 - 0.04, hG, 0.05, (x1 + x2) * 0.5, H0 + hG / 2, -D / 2);
  }
  if (d >= 1) {
    for (let x = -W / 2; x <= W / 2 + 0.01; x += 3.0) {
      bNord.box('acciaio', 0.14, archY(x), 0.30, x, archY(x) / 2, -D / 2 + 0.04);
    }
  }
  g.add(bNord.buildSingleMesh('parete_nord'));

  // --- PARETI LATERALI (parete_est / parete_ovest): Vetrate continue con montanti ---
  for (const side of [-1, 1]) {
    const bLat = new Builder(q);
    const xPos = side * (W / 2);
    bLat.box('arredo', 0.26, 0.32, D, xPos, 0.16, 0, 0, 0, 0, UV.pietra);
    bLat.box('vetro', 0.06, H0 - 0.32, D, xPos, 0.32 + (H0 - 0.32) / 2, 0);
    const nML = d === 0 ? 1 : (d === 2 ? 12 : 8);
    for (let i = 0; i <= nML; i++) {
      const z = -D / 2 + (D * i) / nML;
      bLat.box('acciaio', 0.26, H0, 0.14, xPos, H0 / 2, z);
    }
    const tyL = d === 0 ? [] : (d === 2 ? [1.8, 3.2, 4.8, H0] : [3.2, H0]);
    for (const ty of tyL) bLat.box('acciaio', 0.22, 0.12, D, xPos, ty, 0);
    g.add(bLat.buildSingleMesh(side === 1 ? 'parete_est' : 'parete_ovest'));
  }

  return g;
}

// ----------------------------------------------------------------------------
// 2. SALA IMBARCO — 24 x 18 x 8 m (vetrata pista, doghe, moquette, poltrone, HVAC, gronde)
// ----------------------------------------------------------------------------
function creaSalaImbarco(q = 'media') {
  const g = new THREE.Group();
  const d = det(q);
  const W = 24, D = 18, H = 8.0;
  const b = new Builder(q);

  // Pavimento: moquette blu quadrettata + corsia di camminamento gres lucido
  if (d === 0) {
    b.box('arch', W, 0.05, D - 4.0, 0, 0.025, -2.0, 0, 0, 0, UV.moq);
    b.box('arch', W, 0.05, 4.0, 0, 0.025, D / 2 - 2.0, 0, 0, 0, UV.pav);
  } else {
    aggiungiPavimentoGriglia(b, 'arch', UV.moq, -W / 2, W / 2, -D / 2, D / 2 - 4.0, 0.05, d === 2 ? 6 : 4, d === 2 ? 4 : 3);
    aggiungiPavimentoGriglia(b, 'arch', UV.pav, -W / 2, W / 2, D / 2 - 4.0, D / 2, 0.05, d === 2 ? 6 : 4, 2);
    b.box('acciaio', W, 0.015, 0.08, 0, 0.052, D / 2 - 4.0);
  }

  // Soletta tetto + parapetto perimetrale + cornicione/grondaia sporgente
  b.box('arch', W + 0.36, 0.44, D + 0.36, 0, H - 0.18, 0, 0, 0, 0, UV.metExt);
  b.box('acciaio', W + 0.56, 0.24, 0.26, 0, H + 0.08,  D / 2 + 0.12);
  b.box('acciaio', W + 0.56, 0.24, 0.26, 0, H + 0.08, -D / 2 - 0.12);
  b.box('acciaio', 0.26, 0.24, D + 0.56, -W / 2 - 0.12, H + 0.08, 0);
  b.box('acciaio', 0.26, 0.24, D + 0.56,  W / 2 + 0.12, H + 0.08, 0);

  // Canali di gronda e pluviali esterni sugli spigoli + centrali (visibili da fuori!)
  if (d >= 1) {
    for (const sx of [-1, 1]) {
      b.cyl('acciaio', 0.11, 0.11, D + 0.4, 8, sx * (W / 2 + 0.28), H - 0.06, 0, 0, Math.PI / 2, 0);
      for (const pz of [-D / 2 + 0.5, 0, D / 2 - 0.5]) {
        b.cyl('acciaio', 0.075, 0.075, H - 0.1, 8, sx * (W / 2 + 0.26), (H - 0.1) / 2, pz);
        if (d === 2) {
          for (let hy = 1.4; hy < H - 0.8; hy += 2.0) b.box('arredo', 0.18, 0.06, 0.18, sx * (W / 2 + 0.20), hy, pz, 0, 0, 0, UV.scuro);
        }
      }
    }
  }

  // Impianti HVAC tecnici sul tetto (ben proporzionati, con ventole, griglie lamellari, condotte e ringhiera tecnica!)
  if (d >= 1) {
    for (const ux of [-5.8, 5.8]) {
      b.bevel('arch', 4.4, 1.38, 2.7, ux, H + 0.72, -1.8, 0.04, 0, 0, 0, UV.metExt);
      b.box('acciaio', 4.6, 0.14, 2.9, ux, H + 1.42, -1.8);
      for (const fx of [-1.2, 0, 1.2]) {
        b.cyl('arredo', 0.50, 0.52, 0.18, 10, ux + fx, H + 1.52, -1.8, 0, 0, 0, UV.scuro);
        if (d === 2) {
          b.cyl('acciaio', 0.12, 0.12, 0.22, 8, ux + fx, H + 1.54, -1.8);
          b.box('acciaio', 0.86, 0.04, 0.10, ux + fx, H + 1.56, -1.8, 0.4);
          b.box('acciaio', 0.86, 0.04, 0.10, ux + fx, H + 1.56, -1.8, -0.4);
        }
      }
      // Condotte aria rettangolari verso il bordo tetto
      b.bevel('acciaio', 0.72, 0.58, 3.8, ux, H + 0.42, 1.5, 0.03);
      b.bevel('acciaio', 0.72, 0.58, 3.2, ux, H + 0.42, -4.6, 0.03);
      if (d === 2) {
        for (let gy = 0; gy < 4; gy++) {
          b.box('arredo', 3.6, 0.06, 0.05, ux, H + 0.35 + gy * 0.24, -0.42, 0, 0, 0, UV.scuro);
        }
      }
    }
    // Centrale tecnica centrale + camini estrazione fumi sul tetto (visibili da 10 m!)
    b.bevel('arch', 3.4, 1.15, 2.2, 0, H + 0.60, 2.8, 0.04, 0, 0, 0, UV.metExt);
    b.cyl('acciaio', 0.34, 0.38, 1.55, 10, -1.0, H + 0.85, 5.2);
    b.cyl('acciaio', 0.46, 0.34, 0.18, 10, -1.0, H + 1.66, 5.2);
    b.cyl('acciaio', 0.34, 0.38, 1.55, 10,  1.0, H + 0.85, 5.2);
    b.cyl('acciaio', 0.46, 0.34, 0.18, 10,  1.0, H + 1.66, 5.2);
  }

  // Controsoffitto acustico a doghe di legno + fasce LED lineari
  if (d >= 1) {
    const nSlats = d === 2 ? 26 : 14;
    for (let i = 0; i < nSlats; i++) {
      const sx = -W / 2 + 0.45 + (i / (nSlats - 1)) * (W - 0.9);
      b.box('arch', 0.16, 0.32, D - 0.6, sx, H - 0.56, 0, 0, 0, 0, UV.legno);
    }
    for (const lz of [-5.8, -1.5, 2.8, 6.2]) {
      b.box('acciaio', W - 2.0, 0.07, 0.24, 0, H - 0.72, lz);
      b.box('luce', W - 2.2, 0.03, 0.17, 0, H - 0.76, lz, 0, 0, 0, UV.plaf);
    }
  }

  // 4 Colonne rivestite con mensole di ricarica e prese elettriche/USB
  if (d >= 1) {
    for (const cx of [-6.2, 6.2]) {
      for (const cz of [-2.8, 3.6]) {
        aggiungiColonnaRivestita(b, q, cx, cz, H - 0.70, true);
      }
    }
  } else {
    for (const cx of [-6.2, 6.2]) for (const cz of [-2.8, 3.6]) b.box('acciaio', 0.8, H - 0.4, 0.8, cx, (H - 0.4) / 2, cz);
  }

  // 4 File di poltrone da sala imbarco (smussate con braccioli e piedini!)
  if (d >= 1) {
    const rows = [
      { cx: -6.2, cz: -5.4, n: d === 2 ? 5 : 4, ry: 0 },
      { cx:  6.2, cz: -5.4, n: d === 2 ? 5 : 4, ry: 0 },
      { cx: -6.2, cz:  0.6, n: d === 2 ? 5 : 4, ry: Math.PI },
      { cx:  6.2, cz:  0.6, n: d === 2 ? 5 : 4, ry: Math.PI },
    ];
    for (const r of rows) {
      const step = 0.68, totalW = r.n * step;
      b.push(r.cx, 0, r.cz, r.ry, 0, 0);
      b.box('acciaio', totalW - 0.18, 0.075, 0.09, 0, 0.39, 0);
      for (const gx of [-totalW / 2 + 0.30, 0, totalW / 2 - 0.30]) {
        b.box('acciaio', 0.075, 0.39, 0.44, gx, 0.195, 0);
        b.bevel('arredo', 0.12, 0.04, 0.50, gx, 0.02, 0, 0.008, 0, 0, 0, UV.scuro);
      }
      for (let i = 0; i < r.n; i++) {
        const px = -totalW / 2 + (i + 0.5) * step;
        b.bevel('arredo', 0.56, 0.09, 0.46, px, 0.46, 0.04, 0.02, 0, 0.04, 0, UV.tessuto);
        b.bevel('arredo', 0.56, 0.48, 0.085, px, 0.72, -0.17, 0.02, 0, -0.14, 0, UV.tessuto);
        if (d === 2) {
          b.box('acciaio', 0.58, 0.46, 0.02, px, 0.72, -0.215, 0, -0.14, 0);
          b.bevel('acciaio', 0.045, 0.032, 0.36, px - step / 2, 0.61, 0.02, 0.008);
          b.box('acciaio', 0.04, 0.21, 0.045, px - step / 2, 0.50, -0.06);
          if (i === r.n - 1) {
            b.bevel('acciaio', 0.045, 0.032, 0.36, px + step / 2, 0.61, 0.02, 0.008);
            b.box('acciaio', 0.04, 0.21, 0.045, px + step / 2, 0.50, -0.06);
          }
        }
      }
      b.pop();
    }
  }

  // 3 Monitor FIDS sospesi + 2 grandi insegne Gate (proporzionate 6:1!)
  if (d >= 1) {
    for (const mx of [-6.0, 0, 6.0]) {
      b.bevel('acciaio', 1.95, 1.15, 0.14, mx, 4.35, 0.4, 0.02);
      b.box('luce', 1.80, 1.00, 0.02, mx, 4.35, 0.48, 0, 0, 0, UV.monitor);
      b.box('luce', 1.80, 1.00, 0.02, mx, 4.35, 0.32, Math.PI, 0, 0, UV.monitor);
      b.cyl('acciaio', 0.022, 0.022, 2.35, 6, mx - 0.62, 6.08, 0.4);
      b.cyl('acciaio', 0.022, 0.022, 2.35, 6, mx + 0.62, 6.08, 0.4);
    }
    for (const [gx, gz] of [[0, -6.2], [0, 5.2]]) {
      b.bevel('acciaio', 4.8, 0.78, 0.16, gx, 5.35, gz, 0.02);
      b.box('luce', 4.62, 0.64, 0.02, gx, 5.35, gz + 0.088, 0, 0, 0, UV.segGate);
      b.box('luce', 4.62, 0.64, 0.02, gx, 5.35, gz - 0.088, Math.PI, 0, 0, UV.segGate);
      b.cyl('acciaio', 0.022, 0.022, 1.60, 6, gx - 1.9, 6.50, gz);
      b.cyl('acciaio', 0.022, 0.022, 1.60, 6, gx + 1.9, 6.50, gz);
    }
    for (const [px, pz] of [[-10.4, -7.4], [-3.2, -7.4], [3.2, -7.4], [10.4, -7.4]]) aggiungiVasoPianta(b, q, px, pz);
    for (const [cx, cz] of [[-8.6, 5.6], [8.6, 5.6], [0, 2.8]]) aggiungiCestino(b, q, cx, cz);
  }
  g.add(b.buildSingleMesh('struttura_sala_imbarco'));

  // --- PARETE NORD (-Z): Grande vetrata panoramica verso la pista ---
  const bNord = new Builder(q);
  bNord.box('arredo', W, 0.48, 0.28, 0, 0.24, -D / 2, 0, 0, 0, UV.pietra);
  bNord.box('vetro', W, H - 0.90, 0.06, 0, 0.48 + (H - 0.90) / 2, -D / 2);
  if (d >= 1) {
    bNord.box('acciaio', W, 0.42, 0.30, 0, H - 0.21, -D / 2);
    const nM = d === 2 ? 12 : 8;
    for (let i = 0; i <= nM; i++) {
      const x = -W / 2 + (W * i) / nM;
      bNord.box('acciaio', 0.16, H, 0.30, x, H / 2, -D / 2);
    }
    const tyN = d === 2 ? [1.8, 3.6, 5.4, 7.2] : [2.8, 5.4];
    for (const ty of tyN) bNord.box('acciaio', W, 0.12, 0.26, 0, ty, -D / 2);
    for (let k = 0; k < (d === 2 ? 4 : 2); k++) {
      bNord.box('acciaio', W, 0.06, 0.42, 0, H - 0.72 - k * 0.28, -D / 2 - 0.24, 0, 0.32, 0);
    }
  }
  g.add(bNord.buildSingleMesh('parete_nord'));

  // --- PARETE SUD (+Z): Facciata verso atrio/esterno con fascia finestre alte, frangisole, pensilina e pannelli ---
  const bSud = new Builder(q);
  const vW = 6.0, vH = 3.2;
  if (d === 0) {
    bSud.box('arch', (W - vW) / 2, H, 0.28, -(W + vW) / 4, H / 2, D / 2, 0, 0, 0, UV.metExt);
    bSud.box('arch', (W - vW) / 2, H, 0.28,  (W + vW) / 4, H / 2, D / 2, 0, 0, 0, UV.metExt);
    bSud.box('arch', vW, H - vH, 0.28, 0, vH + (H - vH) / 2, D / 2, 0, 0, 0, UV.metExt);
  } else {
    bSud.box('arredo', (W - vW) / 2, 0.38, 0.34, -(W + vW) / 4, 0.19, D / 2, 0, 0, 0, UV.pietra);
    bSud.box('arredo', (W - vW) / 2, 0.38, 0.34,  (W + vW) / 4, 0.19, D / 2, 0, 0, 0, UV.pietra);
    bSud.box('arch', (W - vW) / 2, 5.02, 0.28, -(W + vW) / 4, 0.38 + 2.51, D / 2, 0, 0, 0, UV.metExt);
    bSud.box('arch', (W - vW) / 2, 5.02, 0.28,  (W + vW) / 4, 0.38 + 2.51, D / 2, 0, 0, 0, UV.metExt);
    bSud.box('arch', vW, 2.20, 0.28, 0, vH + 1.10, D / 2, 0, 0, 0, UV.metExt);
    bSud.box('vetro', W - 0.6, 1.72, 0.06, 0, 6.26, D / 2);
    bSud.box('acciaio', W, 0.18, 0.36, 0, 5.40, D / 2 + 0.04);
    bSud.box('acciaio', W, 0.18, 0.36, 0, 7.12, D / 2 + 0.04);
    bSud.box('arch', W, 0.88, 0.28, 0, 7.56, D / 2, 0, 0, 0, UV.metExt);
    bSud.box('arch', (W - vW) / 2 - 0.2, 3.0, 0.08, -(W + vW) / 4, 1.90, D / 2 - 0.17, 0, 0, 0, UV.legno);
    bSud.box('arch', (W - vW) / 2 - 0.2, 3.0, 0.08,  (W + vW) / 4, 1.90, D / 2 - 0.17, 0, 0, 0, UV.legno);
    for (let x = -W / 2; x <= W / 2 + 0.01; x += 2.4) {
      if (Math.abs(x) < vW / 2 - 0.2) bSud.box('acciaio', 0.14, H - vH, 0.34, x, vH + (H - vH) / 2, D / 2 + 0.03);
      else bSud.box('acciaio', 0.16, H, 0.36, x, H / 2, D / 2 + 0.03);
    }
    for (let k = 0; k < (d === 2 ? 3 : 1); k++) bSud.box('acciaio', W - 0.4, 0.055, 0.36, 0, 5.85 + k * 0.42, D / 2 + 0.24, 0, -0.25, 0);
    bSud.bevel('acciaio', vW + 2.0, 0.16, 1.45, 0, vH + 0.34, D / 2 + 0.80, 0.02);
    bSud.box('vetro', vW + 1.6, 0.05, 1.20, 0, vH + 0.42, D / 2 + 0.80);
    for (const tx of [-3.2, -1.1, 1.1, 3.2]) bSud.strut('acciaio', tx, vH + 0.38, D / 2 + 1.40, tx, vH + 1.55, D / 2 + 0.14, 0.028, 6);
    bSud.bevel('arredo', 0.24, vH + 0.14, 0.42, -vW / 2, (vH + 0.14) / 2, D / 2, 0.02, 0, 0, 0, UV.scuro);
    bSud.bevel('arredo', 0.24, vH + 0.14, 0.42,  vW / 2, (vH + 0.14) / 2, D / 2, 0.02, 0, 0, 0, UV.scuro);
    bSud.bevel('arredo', vW + 0.48, 0.24, 0.42, 0, vH + 0.12, D / 2, 0.02, 0, 0, 0, UV.scuro);
  }
  g.add(bSud.buildSingleMesh('parete_sud'));

  // --- PARETI LATERALI (parete_est / parete_ovest): Pannelli + fascia vetrata alta + boiserie interna ---
  for (const side of [-1, 1]) {
    const bLat = new Builder(q);
    const xPos = side * (W / 2);
    if (d === 0) {
      bLat.box('arch', 0.28, H, D, xPos, H / 2, 0, 0, 0, 0, UV.metExt);
    } else {
      bLat.box('arredo', 0.34, 0.38, D, xPos, 0.19, 0, 0, 0, 0, UV.pietra);
      bLat.box('arch', 0.28, 5.02, D, xPos, 0.38 + 2.51, 0, 0, 0, 0, UV.metExt);
      bLat.box('vetro', 0.06, 1.72, D - 0.6, xPos, 6.26, 0);
      bLat.box('acciaio', 0.36, 0.18, D, xPos, 5.40, 0);
      bLat.box('acciaio', 0.36, 0.18, D, xPos, 7.12, 0);
      bLat.box('arch', 0.28, 0.88, D, xPos, 7.56, 0, 0, 0, 0, UV.metExt);
      bLat.box('arch', 0.08, 3.0, D - 0.5, xPos - side * 0.17, 1.90, 0, 0, 0, 0, UV.legno);
      for (let z = -D / 2; z <= D / 2 + 0.01; z += 2.25) bLat.box('acciaio', 0.36, H, 0.16, xPos + side * 0.03, H / 2, z);
      for (let k = 0; k < (d === 2 ? 2 : 1); k++) bLat.box('acciaio', 0.34, 0.055, D - 0.4, xPos + side * 0.22, 5.95 + k * 0.55, 0, 0, 0, side * 0.24);
    }
    g.add(bLat.buildSingleMesh(side === 1 ? 'parete_est' : 'parete_ovest'));
  }

  return g;
}

// ----------------------------------------------------------------------------
// 3. BANCO CHECK-IN — 3.4 x 1.4 x 2.8 m (max 4 mat: acciaio, arredo, vetro, luce)
// ----------------------------------------------------------------------------
function creaBancoCheckin(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  // Corpo principale smussato + zoccolo incassato + cornice frontale + paracolpi inox valigie
  b.box('arredo', 2.08, 0.14, 0.96, -0.52, 0.07, 0, 0, 0, 0, UV.scuro);
  b.bevel('arredo', 2.18, 0.88, 1.06, -0.52, 0.58, 0, 0.022, 0, 0, 0, UV.tessuto);
  b.bevel('arredo', 1.96, 0.72, 0.06, -0.52, 0.56, 0.535, 0.014, 0, 0, 0, UV.legnoA);
  // Piano superiore smussato + mensola poggia-documenti rialzata verso il passeggero
  b.bevel('arredo', 2.26, 0.065, 1.14, -0.52, 1.045, 0, 0.015, 0, 0, 0, UV.pietra);
  b.bevel('acciaio', 2.16, 0.04, 0.26, -0.52, 1.15, 0.44, 0.01);
  if (d >= 1) {
    // Barra paraurti in acciaio per trolley + montanti
    b.cyl('acciaio', 0.022, 0.022, 2.12, 10, -0.52, 0.22, 0.62, 0, 0, Math.PI / 2);
    for (const bx of [-1.42, -0.52, 0.38]) {
      b.cyl('acciaio', 0.018, 0.018, 0.10, 8, bx, 0.22, 0.56, 0, Math.PI / 2, 0);
      b.box('acciaio', 0.06, 0.08, 0.04, bx, 1.10, 0.44);
    }
    // Paratia parafiato in vetro trasparente con morsetti inox
    b.box('vetro', 1.65, 0.62, 0.018, -0.52, 1.48, 0.42);
    for (const vx of [-1.22, 0.18]) b.bevel('acciaio', 0.055, 0.09, 0.055, vx, 1.21, 0.42, 0.008);
  }
  // Cassettiere sul retro (lato operatore -Z) con maniglie
  if (d >= 1) {
    for (let i = 0; i < 3; i++) {
      b.bevel('arredo', 0.68, 0.23, 0.04, -1.16, 0.28 + i * 0.25, -0.53, 0.008, 0, 0, 0, UV.scuro);
      b.box('acciaio', 0.16, 0.022, 0.032, -1.16, 0.28 + i * 0.25, -0.56);
    }
    // Monitor operatore con schermata + tastiera + mouse + stampante carte imbarco + lettore passaporti + telefono!
    aggiungiMonitorDesk(b, q, -0.58, 1.078, -0.06, Math.PI, UV.xray, 0.50, 0.34);
    aggiungiTastieraMouse(b, q, -0.58, 1.078, -0.32, Math.PI);
    // Lettore passaporti / QR
    b.bevel('arredo', 0.18, 0.09, 0.22, 0.14, 1.12, 0.04, 0.012, 0, 0, 0, UV.scuro);
    b.box('luce', 0.13, 0.01, 0.15, 0.14, 1.168, 0.04, 0, 0, 0, UV.plaf);
    // Stampante etichette bagaglio con fessura + rotolo carta
    b.bevel('arredo', 0.24, 0.18, 0.28, -1.24, 1.17, -0.10, 0.014, 0, 0, 0, UV.neutro, [0.82, 0.84, 0.87]);
    b.box('arredo', 0.16, 0.018, 0.03, -1.24, 1.21, 0.045, 0, 0, 0, UV.scuro);
    if (d === 2) {
      // Microfono interfono a collo d'oca + telefono desk + display peso lato passeggero
      b.bevel('arredo', 0.16, 0.05, 0.18, 0.34, 1.10, -0.28, 0.008, 0, 0, 0, UV.scuro);
      b.tube('acciaio', [[0.22, 1.08, -0.18], [0.22, 1.24, -0.16], [0.16, 1.32, -0.10]], 0.007, 8, 5);
      b.cyl('arredo', 0.016, 0.014, 0.04, 8, 0.15, 1.33, -0.09, 0, 0.6, 0, UV.scuro);
      // Display digitale peso bagagli su colonnina sul lato destro
      b.cyl('acciaio', 0.022, 0.022, 0.38, 8, 0.44, 1.26, 0.18);
      b.bevel('arredo', 0.24, 0.15, 0.04, 0.44, 1.48, 0.18, 0.008, 0, 0, 0, UV.scuro);
      b.box('luce', 0.20, 0.10, 0.01, 0.44, 1.48, 0.205, 0, 0, 0, UV.xray);
      // Sedia operatore ergonomica dietro al banco (stella 5 razze + seduta + schienale!)
      const sx = -0.52, sz = -0.88;
      b.cyl('acciaio', 0.032, 0.032, 0.42, 8, sx, 0.25, sz);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        b.box('acciaio', 0.28, 0.03, 0.03, sx + Math.cos(a) * 0.14, 0.055, sz + Math.sin(a) * 0.14, -a);
        b.cyl('arredo', 0.028, 0.028, 0.024, 6, sx + Math.cos(a) * 0.26, 0.028, sz + Math.sin(a) * 0.26, 0, 0, Math.PI / 2, UV.scuro);
      }
      b.bevel('arredo', 0.46, 0.07, 0.44, sx, 0.48, sz, 0.02, 0, 0, 0, UV.tessuto);
      b.bevel('arredo', 0.44, 0.44, 0.06, sx, 0.74, sz - 0.20, 0.02, 0, -0.1, 0, UV.tessuto);
      b.tube('acciaio', [[sx, 0.46, sz - 0.12], [sx, 0.48, sz - 0.22], [sx, 0.72, sz - 0.23]], 0.018, 6, 5);
    }
  }

  // Bilancia / nastro pesatura bagagli a destra (+X) con rulli veri e paracolpi gomma
  b.bevel('acciaio', 1.08, 0.28, 1.08, 1.14, 0.14, 0, 0.018);
  b.bevel('arredo', 0.96, 0.08, 1.02, 1.14, 0.31, 0, 0.012, 0, 0, 0, UV.lamelle);
  if (d >= 1) {
    // Rulli metallici di testa e coda + guide laterali inox + bordi in gomma
    const nR = d === 2 ? 7 : 3;
    for (let i = 0; i < nR; i++) {
      const rz = -0.44 + (i / (nR - 1)) * 0.88;
      b.cyl('acciaio', 0.026, 0.026, 0.90, 8, 1.14, 0.34, rz, 0, 0, Math.PI / 2);
    }
    b.bevel('arredo', 0.07, 0.12, 1.08, 0.63, 0.34, 0, 0.01, 0, 0, 0, UV.scuro);
    b.bevel('arredo', 0.07, 0.12, 1.08, 1.65, 0.34, 0, 0.01, 0, 0, 0, UV.scuro);
  }

  // Portale superiore con insegna CHECK-IN luminosa proporzionata + staffe & viti
  b.cyl('acciaio', 0.048, 0.052, 2.74, 10, -1.56, 1.37, -0.48);
  b.cyl('acciaio', 0.048, 0.052, 2.74, 10,  1.56, 1.37, -0.48);
  b.bevel('acciaio', 3.32, 0.46, 0.18, 0, 2.56, -0.48, 0.02);
  b.box('luce', 3.16, 0.36, 0.02, 0, 2.56, -0.385, 0, 0, 0, UV.segAtrio);
  b.box('luce', 3.16, 0.36, 0.02, 0, 2.56, -0.575, Math.PI, 0, 0, UV.segAtrio);
  if (d === 2) {
    for (const px of [-1.56, 1.56]) {
      b.cyl('acciaio', 0.09, 0.09, 0.025, 10, px, 0.012, -0.48);
      for (const a of [0, 1.57, 3.14, 4.71]) b.bolt('acciaio', px + Math.cos(a) * 0.068, 0.028, -0.48 + Math.sin(a) * 0.068);
    }
  }
  g.add(b.buildSingleMesh('banco_checkin'));
  return g;
}

// ----------------------------------------------------------------------------
// 4. NASTRO BAGAGLI — 4.0 x 1.1 x 0.7 m (lamelle sovrapposte, rulli, bordi gomma, motoriduttore, max 3 mat)
// ----------------------------------------------------------------------------
function creaNastroBagagli(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  // Telaio portante smussato in acciaio + traverse inferiori
  b.bevel('acciaio', 4.0, 0.18, 1.04, 0, 0.46, 0, 0.018);
  // Sponde laterali con bordo paracolpi in gomma smussato
  for (const sz of [-0.49, 0.49]) {
    b.bevel('acciaio', 4.0, 0.12, 0.075, 0, 0.59, sz, 0.014);
    b.bevel('arredo', 3.96, 0.045, 0.06, 0, 0.655, sz, 0.012, 0, 0, 0, UV.scuro);
  }
  // Lamelle sovrapposte vere lungo tutta la lunghezza (alta: 28 lamelle smussate; media: 12; leggera: 1 fascia)
  if (d === 0) {
    b.box('arredo', 3.92, 0.06, 0.88, 0, 0.57, 0, 0, 0, 0, UV.lamelle);
  } else {
    const nL = d === 2 ? 26 : 12;
    const step = 3.84 / nL;
    for (let i = 0; i < nL; i++) {
      const lx = -1.92 + (i + 0.5) * step;
      b.bevel('arredo', step * 0.94, 0.036, 0.88, lx, 0.568, 0, 0.008, 0, 0, 0.04, UV.lamelle);
    }
    // Rulli di testa e di coda (cilindri con alberi e cuscinetti!)
    for (const rx of [-1.96, 1.96]) {
      b.cyl('acciaio', 0.072, 0.072, 0.92, 12, rx, 0.50, 0, 0, Math.PI / 2, 0);
      b.cyl('arredo', 0.032, 0.032, 1.06, 8, rx, 0.50, 0, 0, Math.PI / 2, 0, UV.scuro);
    }
    // Motoriduttore laterale + scatola quadro elettrico con pulsante rosso emergenza
    b.cyl('arredo', 0.11, 0.11, 0.34, 10, -1.25, 0.32, 0.42, 0, 0, Math.PI / 2, UV.scuro);
    b.bevel('acciaio', 0.24, 0.18, 0.14, -1.55, 0.34, 0.52, 0.012);
    b.cyl('arredo', 0.025, 0.025, 0.03, 8, -1.55, 0.38, 0.60, 0, Math.PI / 2, 0, UV.neutro, [0.85, 0.18, 0.16]);
    // Fotocellule alle estremità + spie LED
    for (const fx of [-1.82, 1.82]) {
      b.bevel('arredo', 0.06, 0.08, 0.05, fx, 0.66, 0.52, 0.008, 0, 0, 0, UV.scuro);
      b.box('luce', 0.024, 0.024, 0.015, fx, 0.67, 0.548, 0, 0, 0, UV.plaf);
    }
  }
  // 6 Piedi regolabili con piastre a terra, traverse e bulloni
  for (const x of [-1.72, 0, 1.72]) {
    if (d >= 1) b.box('acciaio', 0.06, 0.05, 0.82, x, 0.16, 0);
    for (const z of [-0.40, 0.40]) {
      b.cyl('acciaio', 0.042, 0.042, 0.36, 8, x, 0.20, z);
      b.cyl('arredo', 0.075, 0.082, 0.03, 8, x, 0.015, z, 0, 0, 0, UV.scuro);
      b.bolt('acciaio', x + 0.05, 0.034, z);
      b.bolt('acciaio', x - 0.05, 0.034, z);
    }
  }
  g.add(b.buildSingleMesh('nastro_bagagli'));
  return g;
}

// ----------------------------------------------------------------------------
// 5. CONTROLLO SICUREZZA — 4.4 x 4.6 x 2.8 m (arco metal detector, tunnel X-ray, rulli, vaschette, cordoni, postazione operatore, max 4 mat)
// ----------------------------------------------------------------------------
function creaControlloSicurezza(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);

  // --- A) ARCO METAL DETECTOR (-X) ---
  b.bevel('arredo', 0.18, 2.38, 0.72, -1.48, 1.19, 0, 0.022, 0, 0, 0, UV.pietra);
  b.bevel('arredo', 0.18, 2.38, 0.72, -0.34, 1.19, 0, 0.022, 0, 0, 0, UV.pietra);
  b.bevel('arredo', 1.38, 0.24, 0.76, -0.91, 2.46, 0, 0.022, 0, 0, 0, UV.pietra);
  // Soglia tappetino antiscivolo + barre LED stato verde/rosso su entrambi i lati + display superiore
  b.box('arredo', 1.02, 0.025, 0.70, -0.91, 0.0125, 0, 0, 0, 0, UV.scuro);
  b.box('luce', 0.96, 0.10, 0.025, -0.91, 2.46, 0.39, 0, 0, 0, UV.plaf);
  b.box('luce', 0.96, 0.10, 0.025, -0.91, 2.46, -0.39, Math.PI, 0, 0, UV.plaf);
  if (d >= 1) {
    // Zone LED verticali di segnalazione sui montanti
    for (let k = 0; k < 5; k++) {
      b.box('luce', 0.035, 0.12, 0.02, -1.48, 0.45 + k * 0.38, 0.37, 0, 0, 0, UV.plaf);
      b.box('luce', 0.035, 0.12, 0.02, -0.34, 0.45 + k * 0.38, 0.37, 0, 0, 0, UV.plaf);
    }
  }

  // --- B) SCANNER X-RAY + RULLIERE INGRESSO/USCITA (+X) ---
  // Corpo tunnel X-Ray smussato con sportelli tecnici e griglie di ventilazione
  b.bevel('arredo', 1.24, 1.48, 1.88, 0.96, 0.76, 0, 0.03, 0, 0, 0, UV.scuro);
  b.bevel('acciaio', 1.28, 0.09, 1.92, 0.96, 1.52, 0, 0.018);
  // Cornice bocca tunnel anteriore/posteriore + tendine a strisce di piombo!
  for (const tz of [-0.95, 0.95]) {
    b.bevel('acciaio', 0.92, 0.08, 0.08, 0.96, 1.38, tz, 0.012);
    if (d >= 1) {
      const nStrip = d === 2 ? 9 : 5;
      for (let i = 0; i < nStrip; i++) {
        const sx = 0.56 + (i + 0.5) * (0.80 / nStrip);
        b.box('arredo', 0.072, 0.56, 0.014, sx, 1.08, tz, 0, 0, 0, UV.scuro);
      }
    }
  }
  // Spia X-RAY luminosa sul tetto scanner + pulsanti emergenza
  b.cyl('luce', 0.055, 0.065, 0.10, 8, 0.96, 1.61, 0.72, 0, 0, 0, UV.plaf);
  b.cyl('arredo', 0.03, 0.03, 0.03, 8, 1.59, 1.22, 0.74, 0, 0, Math.PI / 2, UV.neutro, [0.88, 0.18, 0.14]);

  // Nastro + rulliere lunghe 4.6 m (ingresso +Z e uscita -Z) con rulli cilindrici veri e gambe!
  b.bevel('acciaio', 0.88, 0.10, 4.54, 0.96, 0.74, 0, 0.015);
  b.box('arredo', 0.76, 0.03, 4.46, 0.96, 0.80, 0, 0, 0, 0, UV.lamelle);
  if (d >= 1) {
    const rulliZ = d === 2
      ? [-2.12, -1.94, -1.76, -1.58, -1.40, -1.22, 1.22, 1.40, 1.58, 1.76, 1.94, 2.12]
      : [-2.05, -1.65, -1.25, 1.25, 1.65, 2.05];
    for (const rz of rulliZ) b.cyl('acciaio', 0.025, 0.025, 0.76, 8, 0.96, 0.81, rz, 0, 0, Math.PI / 2);
    // Sponde laterali rulliere
    for (const sx of [0.54, 1.38]) {
      b.bevel('acciaio', 0.045, 0.11, 1.26, sx, 0.84,  1.62, 0.008);
      b.bevel('acciaio', 0.045, 0.11, 1.26, sx, 0.84, -1.62, 0.008);
    }
  }
  for (const lz of [-2.10, -1.25, 1.25, 2.10]) {
    if (d === 0 && Math.abs(lz) < 1.5) continue;
    for (const lx of [0.60, 1.32]) {
      if (d === 0) b.box('acciaio', 0.06, 0.72, 0.06, lx, 0.36, lz);
      else {
        b.cyl('acciaio', 0.032, 0.032, 0.72, 8, lx, 0.36, lz);
        b.cyl('arredo', 0.055, 0.06, 0.024, 8, lx, 0.012, lz, 0, 0, 0, UV.scuro);
      }
    }
  }

  // Vaschette portaoggetti (impilate all'ingresso + 2 vaschette sul nastro con laptop/giacca/bottiglietta!)
  if (d >= 1) {
    const creaVaschetta = (vx, vy, vz, conOggetti = false) => {
      const tintTray = [0.68, 0.74, 0.80];
      b.bevel('arredo', 0.56, 0.026, 0.42, vx, vy + 0.013, vz, 0.008, 0, 0, 0, UV.neutro, tintTray);
      b.bevel('arredo', 0.56, 0.09, 0.028, vx, vy + 0.055, vz + 0.195, 0.006, 0, 0, 0, UV.neutro, tintTray);
      b.bevel('arredo', 0.56, 0.09, 0.028, vx, vy + 0.055, vz - 0.195, 0.006, 0, 0, 0, UV.neutro, tintTray);
      b.bevel('arredo', 0.028, 0.09, 0.42, vx - 0.265, vy + 0.055, vz, 0.006, 0, 0, 0, UV.neutro, tintTray);
      b.bevel('arredo', 0.028, 0.09, 0.42, vx + 0.265, vy + 0.055, vz, 0.006, 0, 0, 0, UV.neutro, tintTray);
      if (conOggetti && d === 2) {
        // Laptop aperto/chiuso + telefonino + custodia
        b.bevel('acciaio', 0.32, 0.018, 0.22, vx - 0.06, vy + 0.036, vz, 0.005);
        b.bevel('arredo', 0.075, 0.012, 0.145, vx + 0.16, vy + 0.032, vz + 0.04, 0.004, 0.15, 0, 0, UV.scuro);
      }
    };
    // Pila di 4 vaschette di riserva su carrellino a lato
    b.box('acciaio', 0.60, 0.04, 0.46, 0.14, 0.46, 1.75);
    for (const cx of [-0.12, 0.40]) for (const cz of [1.55, 1.95]) b.cyl('acciaio', 0.02, 0.02, 0.44, 6, cx, 0.22, cz);
    for (let k = 0; k < (d === 2 ? 4 : 2); k++) creaVaschetta(0.14, 0.48 + k * 0.065, 1.75, false);
    // Vaschette sul nastro in ingresso e uscita
    creaVaschetta(0.96, 0.825, 1.68, true);
    creaVaschetta(0.96, 0.825, -1.68, true);
  }

  // --- C) POSTAZIONE OPERATORE (+X esterno): tavolino con doppio monitor X-ray, tastiera + cordoni fila ---
  if (d >= 1) {
    b.bevel('acciaio', 0.56, 0.04, 0.82, 1.92, 0.96, -0.25, 0.01);
    b.cyl('acciaio', 0.038, 0.044, 0.94, 8, 1.92, 0.47, -0.25);
    b.cyl('arredo', 0.24, 0.26, 0.035, 10, 1.92, 0.018, -0.25, 0, 0, 0, UV.scuro);
    aggiungiMonitorDesk(b, q, 1.92, 0.98, -0.02, -Math.PI / 2, UV.xray, 0.44, 0.30);
    aggiungiMonitorDesk(b, q, 1.92, 0.98, -0.48, -Math.PI / 2, UV.monitor, 0.44, 0.30);
    aggiungiTastieraMouse(b, q, 1.78, 0.98, -0.25, -Math.PI / 2);
    // 2 Colonnine tendinastro con cordone curvo all'ingresso coda (-X, +Z)
    aggiungiColonnina(b, q, -2.02, 1.95);
    aggiungiColonnina(b, q, -2.02, 0.45);
    b.tube('arredo', [[-2.02, 0.92, 1.95], [-2.02, 0.78, 1.20], [-2.02, 0.92, 0.45]], 0.018, 10, 6, UV.tessuto);
  }
  g.add(b.buildSingleMesh('controllo_sicurezza'));
  return g;
}

// ----------------------------------------------------------------------------
// 6. GATE — 4.8 x 2.1 x 3.4 m (porte scorrevoli anta_sx/dx, desk con monitor/QR/mic, cordoni, max 4 mat)
// ----------------------------------------------------------------------------
function creaGate(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  // Portale porte automatiche (spostato a +0.55 su X per lasciare spazio al banco desk a sinistra!)
  const gx = 0.55, pw = 3.1, ph = 2.65;
  b.bevel('acciaio', 0.22, ph + 0.18, 0.34, gx - pw / 2 - 0.10, (ph + 0.18) / 2, 0, 0.02);
  b.bevel('acciaio', 0.22, ph + 0.18, 0.34, gx + pw / 2 + 0.10, (ph + 0.18) / 2, 0, 0.02);
  b.bevel('arredo', pw + 0.44, 0.26, 0.38, gx, ph + 0.13, 0, 0.02, 0, 0, 0, UV.scuro);
  // Cassone luminoso superiore GATE A1 - A4 proporzionato
  b.bevel('acciaio', pw + 0.56, 0.52, 0.24, gx, ph + 0.54, 0, 0.02);
  b.box('luce', pw + 0.38, 0.40, 0.02, gx, ph + 0.54, 0.125, 0, 0, 0, UV.segGate);
  b.box('luce', pw + 0.38, 0.40, 0.02, gx, ph + 0.54, -0.125, Math.PI, 0, 0, UV.segGate);
  if (d >= 1) {
    // Sensore radar movimento sopra la porta + guida scorrimento a terra
    b.bevel('arredo', 0.34, 0.08, 0.12, gx, ph + 0.08, 0.22, 0.01, 0, 0, 0, UV.scuro);
    b.box('acciaio', pw, 0.015, 0.08, gx, 0.008, 0);
  }

  // Banco addetto imbarco a sinistra (-X) smussato con monitor, tastiera, lettore carte QR e microfono!
  const bx = -1.68;
  b.box('arredo', 1.24, 0.12, 0.80, bx, 0.06, 0.35, 0, 0, 0, UV.scuro);
  b.bevel('arredo', 1.32, 0.88, 0.88, bx, 0.56, 0.35, 0.022, 0, 0, 0, UV.tessuto);
  b.bevel('arredo', 1.14, 0.72, 0.05, bx, 0.55, 0.795, 0.014, 0, 0, 0, UV.legnoA);
  b.bevel('arredo', 1.40, 0.06, 0.96, bx, 1.025, 0.35, 0.014, 0, 0, 0, UV.pietra);
  if (d >= 1) {
    aggiungiMonitorDesk(b, q, bx - 0.20, 1.055, 0.30, Math.PI, UV.monitor, 0.46, 0.32);
    aggiungiTastieraMouse(b, q, bx - 0.18, 1.055, 0.04, Math.PI);
    // Lettore boarding pass QR lato passeggero + spia verde
    b.bevel('arredo', 0.22, 0.14, 0.24, bx + 0.40, 1.125, 0.56, 0.014, 0, 0, 0, UV.scuro);
    b.box('luce', 0.15, 0.012, 0.16, bx + 0.40, 1.198, 0.56, 0, 0, 0, UV.plaf);
    if (d === 2) {
      // Microfono annunci gate a collo d'oca + telefono
      b.bevel('arredo', 0.15, 0.045, 0.18, bx + 0.36, 1.078, 0.12, 0.008, 0, 0, 0, UV.scuro);
      b.tube('acciaio', [[bx + 0.36, 1.10, 0.16], [bx + 0.36, 1.28, 0.18], [bx + 0.28, 1.38, 0.26]], 0.007, 8, 5);
      // 4 Colonnine tendinastro per incanalare le 2 corsie imbarco + sedia operatore + display numero gate
      aggiungiColonnina(b, q, -0.75, 0.95);
      aggiungiColonnina(b, q,  2.25, 0.95);
      aggiungiColonnina(b, q, -0.75, 1.95);
      aggiungiColonnina(b, q,  2.25, 1.95);
      b.tube('arredo', [[-0.75, 0.92, 1.95], [-0.75, 0.82, 1.45], [-0.75, 0.92, 0.95]], 0.016, 6, 5, UV.tessuto);
      b.tube('arredo', [[ 2.25, 0.92, 1.95], [ 2.25, 0.82, 1.45], [ 2.25, 0.92, 0.95]], 0.016, 6, 5, UV.tessuto);
      b.tube('arredo', [[-0.75, 0.92, 0.95], [-0.75, 0.84, 0.22]], 0.016, 6, 5, UV.tessuto);
      b.tube('arredo', [[ 2.25, 0.92, 0.95], [ 2.25, 0.84, 0.22]], 0.016, 6, 5, UV.tessuto);
      // Secondo monitor informativo lato passeggero su palo accanto al banco
      b.cyl('acciaio', 0.026, 0.026, 0.72, 8, bx - 0.56, 1.41, 0.65);
      b.bevel('arredo', 0.58, 0.38, 0.045, bx - 0.56, 1.76, 0.65, 0.012, 0, 0, 0, UV.scuro);
      b.box('luce', 0.52, 0.32, 0.01, bx - 0.56, 1.76, 0.678, 0, 0, 0, UV.monitor);
      // Sgabello operatore dietro al desk
      b.cyl('acciaio', 0.03, 0.03, 0.62, 8, bx, 0.31, -0.32);
      b.cyl('acciaio', 0.22, 0.24, 0.03, 10, bx, 0.015, -0.32);
      b.bevel('arredo', 0.42, 0.07, 0.40, bx, 0.64, -0.32, 0.02, 0, 0, 0, UV.tessuto);
      b.bevel('arredo', 0.40, 0.36, 0.055, bx, 0.86, -0.50, 0.018, 0, -0.1, 0, UV.tessuto);
    }
  }
  g.add(b.buildSingleMesh('gate_struttura'));

  // Ante scorrevoli separate (anta_sx, anta_dx) con guarnizioni, maniglioni e bulloni
  const creaAnta = (nome, sx) => {
    const ba = new Builder(q), aw = pw / 2;
    ba.box('vetro', aw - 0.14, ph - 0.24, 0.036, gx + sx * aw / 2, ph / 2, 0);
    ba.bevel('acciaio', aw, 0.13, 0.08, gx + sx * aw / 2, 0.065, 0, 0.008);
    ba.bevel('acciaio', aw, 0.11, 0.08, gx + sx * aw / 2, ph - 0.055, 0, 0.008);
    ba.box('acciaio', 0.09, ph, 0.08, gx + sx * 0.045, ph / 2, 0);
    ba.box('acciaio', 0.09, ph, 0.08, gx + sx * (aw - 0.045), ph / 2, 0);
    if (d >= 1) {
      ba.box('arredo', 0.025, ph, 0.086, gx + sx * 0.01, ph / 2, 0, 0, 0, 0, UV.scuro); // guarnizione centrale
      ba.box('acciaio', aw - 0.14, 0.045, 0.055, gx + sx * aw / 2, 1.05, 0);
      ba.cyl('acciaio', 0.020, 0.020, 0.78, 8, gx + sx * 0.18, 1.12, 0.075);
      ba.cyl('acciaio', 0.020, 0.020, 0.78, 8, gx + sx * 0.18, 1.12, -0.075);
      ba.box('acciaio', 0.038, 0.038, 0.15, gx + sx * 0.18, 1.44, 0);
      ba.box('acciaio', 0.038, 0.038, 0.15, gx + sx * 0.18, 0.80, 0);
    }
    return ba.buildSingleMesh(nome);
  };
  g.add(creaAnta('anta_sx', -1));
  g.add(creaAnta('anta_dx', 1));
  return g;
}

// ----------------------------------------------------------------------------
// 7. FINGER (PONTILE D'IMBARCO) — 16.5 x 3.3 x 6.0 m (pannelli, giunti, soffietto, scaletta, ringhiere, interno curato, max 5 mat)
// ----------------------------------------------------------------------------
function creaFinger(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const yFloor = 3.20, hTun = 2.65, wTun = 2.85;

  // --- A) ROTONDA FISSA DI AGGANCIO AL TERMINAL (-X = -7.0) ---
  const sR = seg(q, 20, 12, 8);
  b.cyl('arredo', 1.68, 1.74, 0.34, sR, -7.0, 0.17, 0, 0, 0, 0, UV.pietra);
  b.cyl('arch', 1.56, 1.60, 5.72, sR, -7.0, 0.34 + 2.86, 0, 0, 0, 0, UV.metExt);
  b.cyl('acciaio', 1.66, 1.64, 0.18, sR, -7.0, 6.08, 0);
  if (d >= 1) {
    // Anelli giunzione rotonda + finestra curva panoramica
    for (const ry of [1.6, 3.2, 5.85]) b.cyl('arredo', 1.62, 1.62, 0.07, sR, -7.0, ry, 0, 0, 0, 0, UV.scuro);
  }

  // --- B) GALLERIA TELESCOPICA A DUE SEZIONI CON GIUNTO DI SCORRIMENTO ---
  // Pavimento (moquette blu interna + soletta strutturale acciaio + canalina cavi sotto!)
  b.box('acciaio', 13.0, 0.24, wTun + 0.16, 0.1, yFloor - 0.12, 0);
  b.box('arch', 12.8, 0.04, wTun - 0.12, 0.1, yFloor + 0.02, 0, 0, 0, 0, UV.moq);
  // Tetto galleria con bordi smussati + giunto centrale tra sezione A e sezione B
  b.bevel('arch', 13.1, 0.26, wTun + 0.26, 0.1, yFloor + hTun + 0.13, 0, 0.03, 0, 0, 0, UV.metExt);
  b.bevel('acciaio', 0.42, hTun + 0.38, wTun + 0.36, 0.6, yFloor + hTun / 2, 0, 0.02); // collare telescopico!

  // Pareti laterali: fascia bassa pannelli con giunti, vetrata continua con montanti 3D, corrimano interno!
  for (const sz of [-1, 1]) {
    const zW = sz * (wTun / 2);
    b.box('arch', 13.0, 1.05, 0.18, 0.1, yFloor + 0.525, zW, 0, 0, 0, UV.metExt);
    b.box('vetro', 12.8, 1.26, 0.05, 0.1, yFloor + 1.68, zW);
    b.box('arch', 13.0, 0.34, 0.18, 0.1, yFloor + 2.48, zW, 0, 0, 0, UV.metExt);
    if (d >= 1) {
      // Montanti esterni + guarnizioni + profili orizzontali
      const nM = d === 2 ? 10 : 6;
      for (let i = 0; i <= nM; i++) {
        const mx = -6.1 + (i / nM) * 12.4;
        b.box('acciaio', 0.11, hTun, 0.22, mx, yFloor + hTun / 2, zW);
      }
      b.box('acciaio', 13.0, 0.07, 0.22, 0.1, yFloor + 1.06, zW);
      b.box('acciaio', 13.0, 0.07, 0.22, 0.1, yFloor + 2.31, zW);
      // Corrimano tubolare interno lungo entrambi i lati + battiscopa
      b.cyl('acciaio', 0.026, 0.026, 12.6, 8, 0.1, yFloor + 0.96, zW - sz * 0.16, 0, 0, Math.PI / 2);
      b.box('arredo', 12.8, 0.14, 0.04, 0.1, yFloor + 0.07, zW - sz * 0.10, 0, 0, 0, UV.scuro);
    }
  }
  // Plafoniere LED interne lungo il soffitto del finger + ringhiera tecnica di sicurezza sul tetto
  if (d >= 1) {
    for (let lx = -5.0; lx <= 5.2; lx += 2.55) {
      b.box('acciaio', 1.45, 0.06, 0.32, lx, yFloor + hTun - 0.04, 0);
      b.box('luce', 1.32, 0.025, 0.24, lx, yFloor + hTun - 0.075, 0, 0, 0, 0, UV.plaf);
    }
    if (d === 2) {
      // Ringhiera di sicurezza sul tetto (corrimano + correnti + montanti)
      const yRoof = yFloor + hTun + 0.26;
      for (const sz of [-1.36, 1.36]) {
        b.cyl('acciaio', 0.022, 0.022, 12.6, 6, 0.1, yRoof + 0.95, sz, 0, 0, Math.PI / 2);
        b.cyl('acciaio', 0.016, 0.016, 12.6, 6, 0.1, yRoof + 0.50, sz, 0, 0, Math.PI / 2);
        for (let px = -6.0; px <= 6.2; px += 2.0) b.cyl('acciaio', 0.022, 0.022, 0.95, 6, px, yRoof + 0.475, sz);
      }
      // Canalina elettrica e tubi sotto-ponte
      b.box('arredo', 11.4, 0.12, 0.28, -0.2, yFloor - 0.30, 0.65, 0, 0, 0, UV.scuro);
      b.cyl('acciaio', 0.055, 0.055, 11.4, 8, -0.2, yFloor - 0.30, -0.65, 0, 0, Math.PI / 2);
    }
  }

  // --- C) SOFFIETTO A FISARMONICA MULTI-PIEGA IN TESTA (+X = +6.6..+8.2) ---
  const nFolds = d === 0 ? 1 : (d === 2 ? 7 : 4);
  const fLen = 1.50 / nFolds;
  for (let i = 0; i < nFolds; i++) {
    const fx = 6.62 + (i + 0.5) * fLen;
    const swell = (i % 2 === 0 ? 0.08 : -0.02);
    b.bevel('arredo', fLen * 0.90, hTun + 0.22 + swell, wTun + 0.24 + swell, fx, yFloor + hTun / 2, 0, 0.02, 0, 0, 0, UV.scuro);
  }
  b.bevel('arredo', 0.16, hTun + 0.18, wTun + 0.18, 8.20, yFloor + hTun / 2, 0, 0.05, 0, 0, 0, UV.scuro);
  if (d === 2) {
    // Nervature e bulloni strutturali esterni lungo entrambi i fianchi del ponte + console operatore interna
    for (const sz of [-1, 1]) {
      for (let bx = -5.6; bx <= 5.8; bx += 1.2) {
        b.bevel('acciaio', 0.06, 0.96, 0.05, bx, yFloor + 0.52, sz * (wTun / 2 + 0.10), 0.008);
        b.bolt('acciaio', bx, yFloor + 0.96, sz * (wTun / 2 + 0.135), 0.014, 0.014, Math.PI / 2);
        b.bolt('acciaio', bx, yFloor + 0.14, sz * (wTun / 2 + 0.135), 0.014, 0.014, Math.PI / 2);
      }
    }
    // Quadro comandi operatore aggancio aereo vicino alla testa del finger
    b.bevel('arredo', 0.52, 1.05, 0.42, 6.05, yFloor + 0.55, 0.96, 0.018, 0, 0, 0, UV.scuro);
    b.box('luce', 0.36, 0.24, 0.02, 6.05, yFloor + 1.12, 0.96, 0, -0.45, 0, UV.xray);
  }

  // --- D) CARRELLO MOTORIZZATO DI SOLLEVAMENTO (colonne idrauliche + 2 ruote sterzanti grandi!) ---
  const cx = 4.65;
  b.box('acciaio', 0.68, 0.26, wTun + 0.20, cx, yFloor - 0.28, 0);
  for (const sz of [-0.95, 0.95]) {
    if (d === 0) b.box('acciaio', 0.32, yFloor - 0.7, 0.32, cx, (yFloor - 0.3) / 2 + 0.2, sz);
    else {
      b.cyl('acciaio', 0.20, 0.22, 1.45, 12, cx, yFloor - 1.05, sz);
      b.cyl('acciaio', 0.13, 0.13, 1.35, 12, cx, 1.15, sz);
    }
  }
  b.bevel('acciaio', 0.42, 0.32, 2.38, cx, 0.56, 0, 0.025);
  for (const wz of [-1.24, 1.24]) {
    b.cyl('arredo', 0.50, 0.50, 0.30, d === 0 ? 6 : 16, cx, 0.50, wz, 0, Math.PI / 2, 0, UV.scuro);
    if (d >= 1) b.cyl('acciaio', 0.27, 0.27, 0.32, 12, cx, 0.50, wz, 0, Math.PI / 2, 0);
    if (d === 2) {
      b.bevel('acciaio', 0.78, 0.07, 0.36, cx, 1.06, wz, 0.015); // parafango ruota
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        b.bolt('arredo', cx + Math.cos(a) * 0.17, 0.50 + Math.sin(a) * 0.17, wz + (wz > 0 ? 0.165 : -0.165), 0.018, 0.02, Math.PI / 2);
      }
    }
  }

  // --- E) SCALETTA DI SERVIZIO LATERALE CON PIANEROTTOLO E CORRIMANO (lato -Z, visibile!) ---
  if (d >= 1) {
    // Pianerottolo di uscita a quota yFloor accanto alla cabina
    b.box('acciaio', 1.25, 0.10, 0.85, 5.45, yFloor - 0.05, -wTun / 2 - 0.46);
    // Due cosciali inclinati verso terra (da x=4.85, y=3.20 a x=1.65, y=0)
    b.strut('acciaio', 4.85, yFloor, -wTun / 2 - 0.18, 1.65, 0.04, -wTun / 2 - 0.18, 0.045, 6);
    b.strut('acciaio', 4.85, yFloor, -wTun / 2 - 0.82, 1.65, 0.04, -wTun / 2 - 0.82, 0.045, 6);
    const nSteps = d === 2 ? 14 : 7;
    for (let i = 1; i <= nSteps; i++) {
      const t = i / (nSteps + 1);
      b.box('acciaio', 0.24, 0.035, 0.64, 1.65 + t * 3.20, t * yFloor, -wTun / 2 - 0.50);
    }
    // Corrimano scaletta e parapetto pianerottolo
    b.strut('acciaio', 4.85, yFloor + 0.95, -wTun / 2 - 0.82, 1.65, 0.98, -wTun / 2 - 0.82, 0.024, 6);
    b.strut('acciaio', 4.85, yFloor + 0.50, -wTun / 2 - 0.82, 1.65, 0.52, -wTun / 2 - 0.82, 0.016, 6);
    for (const t of [0, 0.35, 0.7, 1.0]) {
      b.cyl('acciaio', 0.022, 0.022, 0.95, 6, 1.65 + t * 3.20, t * yFloor + 0.475, -wTun / 2 - 0.82);
    }
    b.cyl('acciaio', 0.022, 0.022, 0.95, 6, 6.05, yFloor + 0.475, -wTun / 2 - 0.82);
    b.strut('acciaio', 4.85, yFloor + 0.95, -wTun / 2 - 0.82, 6.05, yFloor + 0.95, -wTun / 2 - 0.82, 0.024, 6);
  }

  g.add(b.buildSingleMesh('finger'));
  return g;
}

// ----------------------------------------------------------------------------
// 8. RITIRO BAGAGLI — 10.5 x 4.2 x 3.5 m (lamelle sovrapposte su tutto l'ovale, bordi gomma, 8 VALIGIE TUTTE DIVERSE, max 3 mat)
// ----------------------------------------------------------------------------
function creaRitiroBagagli(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const L = 6.2, R = 2.02;

  // Base ovale in acciaio + zoccolo incassato + bordo paracolpi continuo in gomma!
  const sC = seg(q, 20, 12, 8);
  b.box('acciaio', L, 0.46, R * 2, 0, 0.23, 0);
  b.cyl('acciaio', R, R, 0.46, sC, -L / 2, 0.23, 0);
  b.cyl('acciaio', R, R, 0.46, sC,  L / 2, 0.23, 0);
  b.box('arredo', L, 0.09, R * 2 + 0.10, 0, 0.50, 0, 0, 0, 0, UV.scuro);
  b.cyl('arredo', R + 0.05, R + 0.05, 0.09, sC, -L / 2, 0.50, 0, 0, 0, 0, UV.scuro);
  b.cyl('arredo', R + 0.05, R + 0.05, 0.09, sC,  L / 2, 0.50, 0, 0, 0, 0, UV.scuro);

  // Isola centrale inclinata in acciaio + tunnel erogazione bagagli con tendine a lamelle!
  b.bevel('acciaio', L - 0.2, 0.52, 1.52, 0, 0.72, 0, 0.04);
  b.cyl('acciaio', 0.74, 0.78, 0.52, sC, -(L - 0.2) / 2, 0.72, 0);
  b.cyl('acciaio', 0.74, 0.78, 0.52, sC,  (L - 0.2) / 2, 0.72, 0);
  // Tunnel ingresso bagagli sul lato -X dell'isola
  b.bevel('arredo', 1.45, 0.92, 1.18, -1.8, 0.96, 0, 0.03, 0, 0, 0, UV.scuro);
  if (d >= 1) {
    for (let i = 0; i < (d === 2 ? 7 : 4); i++) {
      b.box('arredo', 0.02, 0.54, 0.11, -1.07, 0.80, -0.36 + i * 0.12, 0, 0, 0, UV.scuro);
    }
  }

  // Lamelle sovrapposte vere tutto attorno al nastro ovale inclinato!
  if (d === 0) {
    b.box('arredo', L, 0.08, R * 2 - 0.16, 0, 0.56, 0, 0, 0, 0, UV.lamelle);
  } else {
    const nStr = d === 2 ? 16 : 8;
    for (const sz of [-1, 1]) {
      for (let i = 0; i < nStr; i++) {
        const lx = -L / 2 + (i + 0.5) * (L / nStr);
        b.bevel('arredo', (L / nStr) * 0.92, 0.042, 1.12, lx, 0.60, sz * 1.38, 0.008, 0, sz * 0.16, 0, UV.lamelle);
      }
    }
    const nArc = d === 2 ? 10 : 5;
    for (const sx of [-1, 1]) {
      for (let i = 0; i < nArc; i++) {
        const a = -Math.PI / 2 + (i + 0.5) * (Math.PI / nArc);
        const cx = sx * (L / 2 + Math.cos(a) * 1.38), cz = Math.sin(a) * 1.38;
        b.bevel('arredo', 0.36, 0.042, 1.10, cx, 0.60, cz, 0.008, -sx * a + Math.PI / 2, 0.16, 0, UV.lamelle);
      }
    }
  }

  // Colonna centrale (si ferma sotto il totem così non copre la scritta!) + totem segnaletico luminoso RITIRO BAGAGLI 1
  b.cyl('acciaio', 0.34, 0.38, 1.98, sC, 0.9, 1.92, 0);
  b.bevel('acciaio', 2.48, 0.52, 0.44, 0.9, 3.16, 0, 0.025);
  b.box('luce', 2.34, 0.38, 0.02, 0.9, 3.16, 0.23, 0, 0, 0, UV.segRit);
  b.box('luce', 2.34, 0.38, 0.02, 0.9, 3.16, -0.23, Math.PI, 0, 0, UV.segRit);

  // 8 VALIGIE TUTTE DIVERSE sul nastro (distinte per forma, dimensione, manici, ruote, cinghie e tint RGB!)
  if (d >= 1) {
    const yBelt = 0.63;
    // 1) Trolley rigido bordeaux con nervature, 4 ruote e manico telescopico
    b.push(-2.2, yBelt, 1.36, 0.18, 0.15, 0);
    b.bevel('arredo', 0.54, 0.28, 0.72, 0, 0.16, 0, 0.035, 0, 0, 0, UV.neutro, [0.58, 0.16, 0.20]);
    b.cyl('acciaio', 0.012, 0.012, 0.22, 6, -0.10, 0.16, 0.44, 0, Math.PI / 2, 0);
    b.cyl('acciaio', 0.012, 0.012, 0.22, 6,  0.10, 0.16, 0.44, 0, Math.PI / 2, 0);
    b.box('arredo', 0.24, 0.035, 0.035, 0, 0.16, 0.55, 0, 0, 0, UV.scuro);
    for (const wx of [-0.20, 0.20]) b.cyl('arredo', 0.032, 0.032, 0.025, 8, wx, 0.10, -0.37, 0, 0, Math.PI / 2, UV.scuro);
    b.pop();

    // 2) Trolley morbido blu navy con tasca frontale con zip e maniglia
    b.push(-0.6, yBelt, 1.38, -0.12, 0.15, 0);
    b.bevel('arredo', 0.46, 0.24, 0.62, 0, 0.14, 0, 0.03, 0, 0, 0, UV.neutro, [0.16, 0.26, 0.46]);
    b.bevel('arredo', 0.38, 0.04, 0.42, 0, 0.27, -0.04, 0.01, 0, 0, 0, UV.neutro, [0.12, 0.20, 0.36]);
    b.tube('arredo', [[-0.08, 0.14, 0.31], [0, 0.14, 0.38], [0.08, 0.14, 0.31]], 0.014, 6, 5, UV.scuro);
    b.pop();

    // 3) Borsone cilindrico da viaggio verde oliva con tracolla e fasce laterali
    b.push(1.1, yBelt, 1.36, 0.25, 0.15, 0);
    b.cyl('arredo', 0.18, 0.18, 0.66, 12, 0, 0.18, 0, 0, 0, Math.PI / 2, UV.neutro, [0.24, 0.38, 0.26]);
    for (const sx of [-0.18, 0.18]) b.cyl('arredo', 0.188, 0.188, 0.035, 12, sx, 0.18, 0, 0, 0, Math.PI / 2, UV.scuro);
    b.tube('arredo', [[-0.18, 0.36, 0], [0, 0.44, 0], [0.18, 0.36, 0]], 0.014, 6, 5, UV.scuro);
    b.pop();

    // 4) Valigia vintage in cuoio cuoio-ocra con cinghie doppie e paraspigoli ottone
    b.push(2.7, yBelt, 1.34, -0.22, 0.15, 0);
    b.bevel('arredo', 0.68, 0.24, 0.46, 0, 0.13, 0, 0.022, 0, 0, 0, UV.neutro, [0.64, 0.42, 0.20]);
    for (const sx of [-0.20, 0.20]) b.box('arredo', 0.042, 0.26, 0.48, sx, 0.13, 0, 0, 0, 0, UV.neutro, [0.34, 0.20, 0.10]);
    b.box('acciaio', 0.14, 0.03, 0.05, 0, 0.14, 0.25);
    b.pop();

    // 5) Zaino escursionismo arancio/antracite con tasche e spallacci (curva +X)
    b.push(4.38, yBelt, 0.38, 1.25, 0.14, 0);
    b.bevel('arredo', 0.36, 0.22, 0.56, 0, 0.12, 0, 0.045, 0, 0, 0, UV.neutro, [0.78, 0.40, 0.14]);
    b.bevel('arredo', 0.28, 0.07, 0.26, 0, 0.25, 0.08, 0.025, 0, 0, 0, UV.scuro);
    b.pop();

    // 6) Valigia rigida argento alluminio scanalato (lato -Z)
    b.push(1.8, yBelt, -1.36, 0.14, -0.15, 0);
    b.bevel('acciaio', 0.64, 0.26, 0.44, 0, 0.14, 0, 0.025);
    for (const rx of [-0.20, 0, 0.20]) b.box('acciaio', 0.022, 0.275, 0.455, rx, 0.14, 0);
    b.box('arredo', 0.16, 0.035, 0.045, 0, 0.15, -0.24, 0, 0, 0, UV.scuro);
    b.pop();

    // 7) Valigetta rigida 24 ore antracite con serrature metalliche
    b.push(-0.2, yBelt, -1.38, -0.30, -0.15, 0);
    b.bevel('arredo', 0.46, 0.12, 0.34, 0, 0.07, 0, 0.014, 0, 0, 0, UV.scuro);
    b.box('acciaio', 0.045, 0.04, 0.02, -0.12, 0.08, -0.175);
    b.box('acciaio', 0.045, 0.04, 0.02,  0.12, 0.08, -0.175);
    b.pop();

    // 8) Bauletto cabina giallo senape arrotondato con maniglia e ruote
    b.push(-2.4, yBelt, -1.35, 0.38, -0.15, 0);
    b.bevel('arredo', 0.42, 0.25, 0.52, 0, 0.14, 0, 0.042, 0, 0, 0, UV.neutro, [0.80, 0.64, 0.18]);
    b.box('arredo', 0.18, 0.035, 0.035, 0, 0.15, -0.28, 0, 0, 0, UV.scuro);
    b.pop();
  }

  g.add(b.buildSingleMesh('ritiro_bagagli'));
  return g;
}

// ----------------------------------------------------------------------------
// 9. BAR — 5.6 x 3.8 x 3.2 m (macchina caffè, tazze, bottiglie tornite, vetrinetta cibo, sgabelli, cassa, max 4 mat!)
// ----------------------------------------------------------------------------
function creaBar(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);

  // --- A) BANCONE PRINCIPALE CON ZOCCOLO, BOISERIE A DOGHE, PIANO MARMO SMUSSATO E POGGIAPIEDI ---
  b.box('arredo', 5.36, 0.12, 0.92, 0, 0.06, 0.86, 0, 0, 0, UV.scuro);
  b.bevel('arredo', 5.44, 0.90, 1.00, 0, 0.57, 0.86, 0.022, 0, 0, 0, UV.legnoA);
  b.bevel('arredo', 5.56, 0.08, 1.12, 0, 1.06, 0.86, 0.018, 0, 0, 0, UV.pietra);
  if (d >= 1) {
    // Listelli verticali decorativi frontali + tubo poggiapiedi in acciaio con staffe
    for (let x = -2.45; x <= 2.46; x += 0.35) b.box('arredo', 0.04, 0.78, 0.03, x, 0.57, 1.37, 0, 0, 0, UV.scuro);
    b.cyl('acciaio', 0.022, 0.022, 5.20, 10, 0, 0.22, 1.50, 0, 0, Math.PI / 2);
    for (const sx of [-2.2, -0.75, 0.75, 2.2]) b.cyl('acciaio', 0.018, 0.018, 0.16, 6, sx, 0.22, 1.41, 0, Math.PI / 2, 0);
  }

  // --- B) VETRINETTA REFRIGERATA CON CIBO RICONOSCIBILE (cornetti, panini, tramezzini, dolcetti!) ---
  b.bevel('acciaio', 1.66, 0.10, 0.76, 1.58, 1.14, 0.92, 0.015);
  b.box('vetro', 1.62, 0.62, 0.02, 1.58, 1.48, 1.28);
  b.box('vetro', 1.62, 0.02, 0.72, 1.58, 1.79, 0.92);
  b.box('vetro', 0.02, 0.62, 0.72, 0.77, 1.48, 0.92);
  b.box('vetro', 0.02, 0.62, 0.72, 2.39, 1.48, 0.92);
  // 2 ripiani in vetro + montanti inox
  b.box('vetro', 1.56, 0.016, 0.60, 1.58, 1.46, 0.92);
  if (d >= 1) {
    for (const vx of [0.77, 2.39]) for (const vz of [0.56, 1.28]) b.cyl('acciaio', 0.016, 0.016, 0.64, 6, vx, 1.48, vz);
    // Vassoio cornetti sfogliati (forme arcuate dorate) sul ripiano basso
    b.box('acciaio', 0.62, 0.016, 0.42, 1.20, 1.20, 0.92);
    for (let i = 0; i < (d === 2 ? 6 : 3); i++) {
      const cx = 0.98 + (i % 3) * 0.21, cz = 0.80 + Math.floor(i / 3) * 0.22;
      b.tube('arredo', [[cx - 0.07, 1.23, cz + 0.02], [cx, 1.26, cz - 0.02], [cx + 0.07, 1.23, cz + 0.02]], 0.028, 6, 6, UV.neutro, [0.84, 0.58, 0.26]);
    }
    // Panini farciti (pane dorato + strato lattuga verde + pomodoro rosso!) sul secondo vassoio
    b.box('acciaio', 0.62, 0.016, 0.42, 1.96, 1.20, 0.92);
    for (let i = 0; i < (d === 2 ? 4 : 2); i++) {
      const px = 1.78 + (i % 2) * 0.34, pz = 0.80 + Math.floor(i / 2) * 0.22;
      b.bevel('arredo', 0.22, 0.032, 0.11, px, 1.225, pz, 0.012, 0, 0, 0, UV.neutro, [0.82, 0.66, 0.42]);
      b.box('arredo', 0.20, 0.014, 0.10, px, 1.246, pz, 0, 0, 0, UV.foglia);
      b.bevel('arredo', 0.22, 0.032, 0.11, px, 1.270, pz, 0.012, 0, 0, 0, UV.neutro, [0.80, 0.62, 0.38]);
    }
    // Ripiano superiore: tortine/crostate appoggiate sui piattini inox sul vetro!
    for (let i = 0; i < 4; i++) {
      const tx = 1.00 + i * 0.38;
      b.cyl('acciaio', 0.105, 0.105, 0.010, 8, tx, 1.473, 0.92);
      b.cyl('arredo', 0.082, 0.088, 0.052, 8, tx, 1.504, 0.92, 0, 0, 0, UV.neutro, i % 2 === 0 ? [0.46, 0.26, 0.16] : [0.88, 0.72, 0.48]);
      b.cyl('arredo', 0.072, 0.072, 0.016, 8, tx, 1.538, 0.92, 0, 0, 0, UV.neutro, i % 2 === 0 ? [0.94, 0.88, 0.76] : [0.78, 0.22, 0.24]);
    }
  }

  // --- C) REGISTRATORE DI CASSA + TAZZINE SUL BANCONE ---
  if (d >= 1) {
    b.bevel('arredo', 0.40, 0.12, 0.36, -1.92, 1.16, 0.76, 0.012, 0, 0, 0, UV.scuro);
    aggiungiMonitorDesk(b, q, -1.92, 1.22, 0.74, Math.PI, UV.xray, 0.34, 0.24);
    for (let i = 0; i < 3; i++) aggiungiTazzina(b, q, -0.70 + i * 0.22, 1.10, 1.06, 1.0);
  }

  // --- D) RETROBANCO CON MACCHINA DEL CAFFÈ PROFESSIONALE, MACINACAFFÈ E 3 MENSOLE DI BOTTIGLIE TORNITE ---
  b.bevel('arredo', 5.20, 0.94, 0.78, 0, 0.47, -1.26, 0.02, 0, 0, 0, UV.legnoA);
  b.bevel('arredo', 5.26, 0.06, 0.84, 0, 0.97, -1.26, 0.015, 0, 0, 0, UV.pietra);
  b.box('arredo', 5.20, 2.75, 0.20, 0, 1.40, -1.68, 0, 0, 0, UV.pietra);
  // Insegna luminosa CAFFÈ PARTENZE proporzionata
  b.bevel('acciaio', 4.40, 0.56, 0.18, 0, 2.94, -1.56, 0.02);
  b.box('luce', 4.24, 0.44, 0.02, 0, 2.94, -1.465, 0, 0, 0, UV.segBar);

  // Macchina del caffè espresso professionale (corpo inox + 2 gruppi erogatori + portafiltri + lance vapore + tazzine impilate sopra!)
  if (d >= 1) {
    const mx = -0.95, mz = -1.16;
    b.bevel('acciaio', 0.92, 0.12, 0.54, mx, 1.06, mz, 0.014);
    b.bevel('acciaio', 0.92, 0.42, 0.36, mx, 1.33, mz - 0.08, 0.02);
    b.bevel('arredo', 0.90, 0.14, 0.22, mx, 1.46, mz + 0.12, 0.015, 0, 0, 0, UV.scuro);
    // Griglia poggia-tazzine + 2 gruppi erogatori + portafiltri con manici neri
    for (const gx of [-0.24, 0.24]) {
      b.cyl('acciaio', 0.052, 0.048, 0.09, 10, mx + gx, 1.35, mz + 0.14);
      b.cyl('arredo', 0.016, 0.014, 0.18, 6, mx + gx, 1.31, mz + 0.26, 0, Math.PI / 2, 0, UV.scuro);
      aggiungiTazzina(b, q, mx + gx, 1.12, mz + 0.14, 0.95);
    }
    // Lance vapore curve + manometro
    if (d === 2) {
      b.tube('acciaio', [[mx - 0.38, 1.36, mz + 0.12], [mx - 0.40, 1.24, mz + 0.22]], 0.008, 6, 5);
      b.tube('acciaio', [[mx + 0.38, 1.36, mz + 0.12], [mx + 0.40, 1.24, mz + 0.22]], 0.008, 6, 5);
      // Tazzine impilate sullo scaldatazze superiore
      for (let k = 0; k < 4; k++) aggiungiTazzina(b, q, mx - 0.28 + k * 0.18, 1.54, mz - 0.06, 0.85);
    }
    // Macinacaffè con campana trasparente a destra della macchina
    b.bevel('arredo', 0.20, 0.30, 0.24, mx + 0.68, 1.15, mz, 0.014, 0, 0, 0, UV.scuro);
    b.lathe('vetro', [[0.03, 0], [0.11, 0.14], [0.11, 0.26], [0.001, 0.26]], 10, mx + 0.68, 1.30, mz);

    // 3 Mensole retro illuminate con bottiglie tornite (12 bottiglie in alta, 6 in media!)
    const bottleTints = [
      [0.20, 0.46, 0.24], [0.68, 0.32, 0.14], [0.76, 0.62, 0.20], [0.46, 0.16, 0.18],
      [0.18, 0.38, 0.56], [0.72, 0.48, 0.18]
    ];
    for (let sh = 0; sh < 2; sh++) {
      const sy = 1.66 + sh * 0.50;
      b.bevel('arredo', 4.60, 0.045, 0.30, 0, sy, -1.44, 0.008, 0, 0, 0, UV.legnoA);
      b.box('luce', 4.40, 0.016, 0.03, 0, sy - 0.025, -1.52, 0, 0, 0, UV.plaf);
      const nB = d === 2 ? 7 : 4;
      for (let i = 0; i < nB; i++) {
        const bx = -1.95 + i * (3.90 / (nB - 1));
        aggiungiBottiglia(b, q, bx, sy + 0.022, -1.44, 0.24 + (i % 3) * 0.035, 0.034 + (i % 2) * 0.006, bottleTints[(i + sh * 2) % bottleTints.length]);
      }
    }
  }

  // --- E) 4 SGABELLI ALTI CON BASE TORNITA, ANELLO POGGIAPIEDI E SEDUTA BOMBATA ---
  const sSg = seg(q, 10, 8, 5);
  for (const sx of [-1.95, -0.65, 0.65, 1.95]) {
    if (d === 0) {
      b.cyl('acciaio', 0.034, 0.18, 0.72, 5, sx, 0.36, 1.72);
      b.cyl('arredo', 0.19, 0.19, 0.08, 6, sx, 0.76, 1.72, 0, 0, 0, UV.tessuto);
    } else {
      b.cyl('acciaio', 0.21, 0.22, 0.035, sSg, sx, 0.0175, 1.72);
      b.cyl('acciaio', 0.032, 0.032, 0.68, sSg, sx, 0.38, 1.72);
      b.cyl('arredo', 0.20, 0.18, 0.085, sSg, sx, 0.76, 1.72, 0, 0, 0, UV.tessuto);
      b.cyl('acciaio', 0.16, 0.16, 0.022, sSg, sx, 0.28, 1.72);
      b.box('acciaio', 0.30, 0.02, 0.022, sx, 0.28, 1.72);
      b.box('acciaio', 0.022, 0.02, 0.30, sx, 0.28, 1.72);
    }
  }
  g.add(b.buildSingleMesh('bar'));
  return g;
}

// ----------------------------------------------------------------------------
// 10. NEGOZIO — 6.0 x 4.6 x 3.6 m (vetrina telaio, scaffali con prodotti riconoscibili: bottiglie, libri, cofanetti, borse, banco cassa, max 4 mat!)
// ----------------------------------------------------------------------------
function creaNegozio(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);

  // Involucro architettonico con zoccolo, pavimento pietra/marmo, soffitto luminoso e portale vetrina in acciaio!
  b.box('arredo', 6.0, 0.05, 4.6, 0, 0.025, 0, 0, 0, 0, UV.pietra);
  b.bevel('arredo', 6.0, 0.34, 4.6, 0, 3.43, 0, 0.02, 0, 0, 0, UV.pietra);
  b.box('arredo', 0.22, 3.30, 4.6, -2.89, 1.65, 0, 0, 0, 0, UV.pietra);
  b.box('arredo', 0.22, 3.30, 4.6,  2.89, 1.65, 0, 0, 0, 0, UV.pietra);
  if (d >= 1) {
    // Zoccolo + cornice + lesene esterne sui fianchi del negozio (niente fianchi lisci!)
    for (const sx of [-3.01, 3.01]) {
      b.box('arredo', 0.04, 0.28, 4.62, sx, 0.14, 0, 0, 0, 0, UV.scuro);
      b.box('acciaio', 0.05, 0.14, 4.64, sx, 3.24, 0);
      for (const lz of [-1.5, 0, 1.5]) b.box('acciaio', 0.04, 3.10, 0.08, sx, 1.65, lz);
    }
  }
  b.box('arredo', 6.0, 3.30, 0.22, 0, 1.65, -2.19, 0, 0, 0, UV.legnoA);
  // Zoccolo scuro interno + cornice portale vetrina frontale (lascia ampio ingresso centrale 3.2 m!)
  b.box('arredo', 5.6, 0.16, 0.04, 0, 0.13, -2.06, 0, 0, 0, UV.scuro);
  for (const sx of [-2.18, 2.18]) {
    b.bevel('acciaio', 1.42, 0.22, 0.18, sx, 0.11, 2.24, 0.015);
    b.box('vetro', 1.32, 2.86, 0.04, sx, 1.65, 2.24);
    b.box('acciaio', 0.09, 3.12, 0.18, sx - 0.68, 1.62, 2.24);
    b.box('acciaio', 0.09, 3.12, 0.18, sx + 0.68, 1.62, 2.24);
  }
  // Insegna BOTTEGA DELL'AEROPORTO proporzionata + 4 pannelli soffitto LED
  b.bevel('acciaio', 5.64, 0.56, 0.22, 0, 3.28, 2.30, 0.02);
  b.box('luce', 5.44, 0.44, 0.02, 0, 3.28, 2.415, 0, 0, 0, UV.segNeg);
  for (const lx of [-1.4, 1.4]) for (const lz of [-0.9, 0.9]) b.box('luce', 1.5, 0.03, 0.8, lx, 3.24, lz, 0, 0, 0, UV.plaf);

  // Scaffalature di fondo + pareti laterali + isola centrale con PRODOTTI RICONOSCIBILI!
  if (d >= 1) {
    // 1) Scaffale parete di fondo (-Z = -1.92): 4 ripiani con bottiglie tipiche, libri inclinati, cofanetti dono!
    for (const sx of [-2.4, -0.8, 0.8, 2.4]) b.box('arredo', 0.07, 2.30, 0.44, sx, 1.20, -1.86, 0, 0, 0, UV.scuro);
    for (let r = 0; r < 4; r++) {
      const sy = 0.50 + r * 0.52;
      b.bevel('arredo', 4.86, 0.04, 0.42, 0, sy, -1.86, 0.008, 0, 0, 0, UV.legnoA);
      // Zona sinistra: bottiglie tornite (olio/vino/profumi)
      const nB = d === 2 ? 3 : 2;
      for (let i = 0; i < nB; i++) {
        aggiungiBottiglia(b, q, -2.18 + i * 0.44, sy + 0.02, -1.84, 0.24 + (i % 2) * 0.05, 0.036,
          i % 2 === 0 ? [0.22, 0.44, 0.24] : [0.68, 0.48, 0.18]);
      }
      // Zona centrale: fila di libri con copertine diverse
      const nBook = d === 2 ? 6 : 3;
      const bookCols = [[0.62, 0.20, 0.20], [0.18, 0.34, 0.56], [0.76, 0.62, 0.22], [0.24, 0.46, 0.32], [0.54, 0.26, 0.44]];
      for (let i = 0; i < nBook; i++) {
        b.box('arredo', 0.045, 0.24 + (i % 3) * 0.03, 0.19, -0.58 + i * 0.22, sy + 0.14 + (i % 3) * 0.015, -1.84, 0, 0, i === nBook - 1 ? 0.25 : 0, UV.neutro, bookCols[i % bookCols.length]);
      }
      // Zona destra: borse souvenir con manici ad arco!
      for (let i = 0; i < 2; i++) {
        const cx = 1.18 + i * 0.64;
        b.box('arredo', 0.26, 0.22, 0.16, cx, sy + 0.13, -1.84, 0, 0, 0, UV.neutro, i === 1 ? [0.74, 0.24, 0.26] : [0.24, 0.36, 0.52]);
        b.tube('arredo', [[cx - 0.06, sy + 0.24, -1.84], [cx, sy + 0.33, -1.84], [cx + 0.06, sy + 0.24, -1.84]], 0.010, 4, 4, UV.neutro, [0.88, 0.78, 0.42]);
      }
    }

    // 2) Scaffalatura laterale sinistra (-X = -2.55) con flaconi profumo
    for (let r = 0; r < 3; r++) {
      const sy = 0.68 + r * 0.58;
      b.box('arredo', 0.42, 0.04, 2.80, -2.55, sy, -0.1, 0, 0, 0, UV.legnoA);
      for (let i = 0; i < (d === 2 ? 3 : 2); i++) {
        const pz = -1.0 + i * (2.0 / (d === 2 ? 2 : 1));
        aggiungiBottiglia(b, q, -2.52, sy + 0.02, pz, 0.18, 0.042, [0.80, 0.72, 0.56], true);
      }
    }

    // 3) Isola espositiva centrale a 2 livelli con cioccolatini/scatole cilindriche e souvenir
    b.bevel('arredo', 1.45, 0.82, 0.96, -0.55, 0.44, 0.35, 0.025, 0, 0, 0, UV.legnoA);
    b.bevel('arredo', 1.52, 0.05, 1.02, -0.55, 0.87, 0.35, 0.014, 0, 0, 0, UV.pietra);
    for (let i = 0; i < (d === 2 ? 4 : 2); i++) {
      const ix = -1.02 + i * 0.32;
      b.cyl('arredo', 0.09, 0.09, 0.14, 10, ix, 0.965, 0.22, 0, 0, 0, UV.neutro, i % 2 === 0 ? [0.68, 0.22, 0.22] : [0.22, 0.42, 0.58]);
      b.cyl('acciaio', 0.095, 0.095, 0.025, 10, ix, 1.045, 0.22);
    }
  }

  // 4) Banco cassa a destra (+X) con POS, monitor, tastiera e scanner barcode!
  b.bevel('arredo', 1.56, 0.96, 0.86, 1.58, 0.51, 0.75, 0.022, 0, 0, 0, UV.tessuto);
  b.bevel('arredo', 1.64, 0.06, 0.94, 1.58, 1.01, 0.75, 0.014, 0, 0, 0, UV.pietra);
  if (d >= 1) {
    aggiungiMonitorDesk(b, q, 1.45, 1.04, 0.65, Math.PI, UV.xray, 0.42, 0.30);
    aggiungiTastieraMouse(b, q, 1.45, 1.04, 0.42, Math.PI);
    b.bevel('arredo', 0.14, 0.05, 0.20, 2.02, 1.065, 0.95, 0.01, 0, 0.25, 0, UV.scuro); // POS carte
  }
  g.add(b.buildSingleMesh('negozio'));
  return g;
}

// ----------------------------------------------------------------------------
// 11. PANCHINA ATTESA — 2.9 x 0.7 x 0.9 m (4 posti sagomati, braccioli curvi, viti & piastre, max 2 mat!)
// ----------------------------------------------------------------------------
function creaPanchinaAttesa(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  // Trave portante centrale smussata in acciaio + tappi d'estremità
  b.bevel('acciaio', 2.74, 0.085, 0.095, 0, 0.38, 0, 0.014);
  // 2 Gambe a T rovesciata con piedini, piastre a pavimento e 4 bulloni ciascuna!
  for (const gx of [-1.06, 1.06]) {
    b.bevel('acciaio', 0.08, 0.36, 0.11, gx, 0.21, 0, 0.014);
    b.bevel('acciaio', 0.12, 0.048, 0.56, gx, 0.032, 0.02, 0.01);
    b.cyl('arredo', 0.042, 0.045, 0.018, 8, gx, 0.009, -0.22, 0, 0, 0, UV.scuro);
    b.cyl('arredo', 0.042, 0.045, 0.018, 8, gx, 0.009,  0.26, 0, 0, 0, UV.scuro);
    b.bolt('acciaio', gx - 0.035, 0.062, -0.20);
    b.bolt('acciaio', gx + 0.035, 0.062, -0.20);
    b.bolt('acciaio', gx - 0.035, 0.062,  0.24);
    b.bolt('acciaio', gx + 0.035, 0.062,  0.24);
  }
  // 4 Sedute ergonomiche con scocca acciaio posteriore, cuscino smussato, nervature supporto e viti
  const step = 0.69;
  for (let i = 0; i < 4; i++) {
    const px = -1.5 * step + i * step;
    // Mensole a L che collegano la seduta alla trave
    if (d >= 1) {
      b.bevel('acciaio', 0.05, 0.04, 0.44, px - 0.18, 0.415, 0.03, 0.008);
      b.bevel('acciaio', 0.05, 0.04, 0.44, px + 0.18, 0.415, 0.03, 0.008);
      b.bevel('acciaio', 0.045, 0.44, 0.035, px - 0.18, 0.64, -0.20, 0.008, 0, -0.15, 0);
      b.bevel('acciaio', 0.045, 0.44, 0.035, px + 0.18, 0.64, -0.20, 0.008, 0, -0.15, 0);
      b.bolt('acciaio', px - 0.18, 0.68, -0.23, 0.011, 0.012, Math.PI / 2);
      b.bolt('acciaio', px + 0.18, 0.68, -0.23, 0.011, 0.012, Math.PI / 2);
    }
    // Cuscino seduta + schienale smussati + profilo superiore inox
    b.bevel('arredo', 0.59, 0.095, 0.47, px, 0.47, 0.05, 0.026, 0, 0.04, 0, UV.tessuto);
    b.bevel('arredo', 0.59, 0.49, 0.09, px, 0.73, -0.17, 0.026, 0, -0.15, 0, UV.tessuto);
    if (d >= 1) b.box('acciaio', 0.55, 0.43, 0.02, px, 0.72, -0.22, 0, -0.15, 0);
  }
  // 5 Braccioli curvi in alluminio pressofuso (tubo sagomato + fissaggio alla trave con viti!)
  if (d >= 1) {
    for (let i = 0; i <= 4; i++) {
      const ax = -2 * step + i * step;
      b.tube('acciaio', [
        [ax, 0.39, -0.04], [ax, 0.54, -0.12], [ax, 0.62, -0.02], [ax, 0.62, 0.22], [ax, 0.56, 0.24]
      ], 0.022, 7, 5);
      b.box('arredo', 0.052, 0.022, 0.24, ax, 0.642, 0.10, 0, 0, 0, UV.scuro);
    }
  }
  g.add(b.buildSingleMesh('panchina_attesa'));
  return g;
}

// ----------------------------------------------------------------------------
// 12. TABELLONE VOLI — 5.8 x 0.8 x 4.0 m (cornice smussata, viti, griglie retro, schermo + scrivi(righe), max 3 mat!)
// ----------------------------------------------------------------------------
function creaTabelloneVoli(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  // 2 Colonne portanti in acciaio con piastre a terra, 4 bulloni, fazzoletti di rinforzo e collari superiori
  for (const px of [-2.28, 2.28]) {
    b.bevel('acciaio', 0.56, 0.045, 0.68, px, 0.0225, 0, 0.01);
    b.cyl('acciaio', 0.095, 0.105, 3.84, 14, px, 1.94, 0);
    if (d >= 1) {
      b.cyl('arredo', 0.13, 0.14, 0.16, 12, px, 0.12, 0, 0, 0, 0, UV.scuro);
      for (const bx of [-0.20, 0.20]) for (const bz of [-0.24, 0.24]) b.bolt('acciaio', px + bx, 0.052, bz, 0.018, 0.02);
      // Staffe a C di ancoraggio del cassone (dietro lo schermo, mai sporgenti davanti!)
      b.bevel('acciaio', 0.22, 0.12, 0.22, px, 2.02, -0.06, 0.012);
      b.bevel('acciaio', 0.22, 0.12, 0.22, px, 3.68, -0.06, 0.012);
    }
  }
  // Cassone portaschermo smussato + visiera antiriflesso superiore + cornice esterna con viti
  b.bevel('arredo', 5.80, 2.06, 0.30, 0, 2.86, 0, 0.028, 0, 0, 0, UV.scuro);
  if (d >= 1) {
    // Cornice frontale in acciaio spazzolato in 4 lati + visiera superiore
    b.bevel('acciaio', 5.84, 0.09, 0.36, 0, 3.88, 0.04, 0.014);
    b.bevel('acciaio', 5.84, 0.08, 0.32, 0, 1.84, 0.02, 0.012);
    b.bevel('acciaio', 0.09, 2.06, 0.32, -2.88, 2.86, 0.02, 0.012);
    b.bevel('acciaio', 0.09, 2.06, 0.32,  2.88, 2.86, 0.02, 0.012);
    // Retro tecnico: sportelli d'ispezione, griglie di ventilazione, scatola derivazione e cavi!
    for (const rx of [-1.45, 0, 1.45]) {
      b.bevel('acciaio', 1.24, 1.42, 0.04, rx, 2.86, -0.16, 0.008);
      if (d === 2) {
        for (let k = 0; k < 6; k++) b.box('arredo', 0.96, 0.028, 0.02, rx, 2.40 + k * 0.16, -0.185, 0, 0, 0, UV.scuro);
      }
    }
    if (d === 2) {
      // Viti lungo la cornice frontale
      for (let vx = -2.7; vx <= 2.71; vx += 0.9) {
        b.bolt('acciaio', vx, 3.88, 0.225, 0.012, 0.012, Math.PI / 2);
        b.bolt('acciaio', vx, 1.84, 0.185, 0.012, 0.012, Math.PI / 2);
      }
      // Scatola alimentazione + cavo curvo lungo il palo destro
      b.bevel('arredo', 0.32, 0.26, 0.14, 1.92, 2.15, -0.22, 0.01, 0, 0, 0, UV.scuro);
      b.tube('arredo', [[2.08, 2.15, -0.22], [2.28, 2.05, -0.14], [2.28, 0.15, -0.12]], 0.016, 10, 6, UV.scuro);
    }
  }
  g.add(b.buildSingleMesh('tabellone_voli_struttura'));

  // Schermo dinamico con userData.scrivi(righe) (3° materiale del pezzo: max 3 rispettato!)
  let tex = null, drawFn = null;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const ctx = c.getContext('2d');
    tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    drawFn = righe => {
      ctx.fillStyle = '#0c121a'; ctx.fillRect(0, 0, 1024, 512);
      ctx.fillStyle = '#183456'; ctx.fillRect(0, 0, 1024, 72);
      ctx.fillStyle = '#ffcf48'; ctx.font = 'bold 30px monospace'; ctx.textBaseline = 'middle';
      ctx.fillText('ORA   DESTINAZIONE          VOLO   USCITA', 34, 38);
      ctx.font = 'bold 29px monospace';
      const lista = Array.isArray(righe) && righe.length ? righe : [
        '09:20 BONILAND              AB 101  A1',
        '09:35 OLILAND               AB 214  A2',
        '09:50 LEOLANDIA             AB 307  B1',
        '10:05 SANTORIA              AB 412  B3',
        '10:20 INTERNAZIONALE        AB 520  A4',
        '10:40 CASTEL SANT\'ELIA      AB 605  A2',
      ];
      lista.slice(0, 7).forEach((r, i) => {
        ctx.fillStyle = i % 2 === 0 ? '#ffd55a' : '#eef4fa';
        ctx.fillText(String(r).slice(0, 42), 34, 118 + i * 62);
      });
      tex.needsUpdate = true;
    };
    drawFn();
  }
  const matScr = new THREE.MeshStandardMaterial({
    color: 0xffffff, map: tex, emissive: 0xffffff, emissiveMap: tex,
    emissiveIntensity: 0.72, roughness: 0.24, metalness: 0.08,
  });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(5.54, 1.82), matScr);
  scr.name = 'schermo'; scr.position.set(0, 2.86, 0.156);
  g.add(scr);
  g.userData.scrivi = righe => { if (drawFn) drawFn(righe); };
  return g;
}

// ----------------------------------------------------------------------------
// 13. TORRE DI CONTROLLO — 9.8 x 9.8 x 27.4 m (basamento, porta vera, costoloni, terrazza+ringhiera, vetri inclinati+montanti, console radar, tetto+radome+antenne, max 5 mat!)
// ----------------------------------------------------------------------------
function creaTorreControllo(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const sT = seg(q, 24, 14, 8), sC = 8;

  // --- A) BASAMENTO TECNICO CON PORTA DI ACCESSO VERA E TETTOIA ---
  b.cyl('arredo', 4.55, 4.82, 3.60, sT, 0, 1.80, 0, 0, 0, 0, UV.pietra);
  b.cyl('acciaio', 4.65, 4.60, 0.22, sT, 0, 3.68, 0);
  // Ingresso lato +Z con telaio porta in acciaio, vetratura, maniglione e pensilina
  b.bevel('acciaio', 2.40, 2.75, 0.56, 0, 1.38, 4.58, 0.025);
  b.box('arredo', 2.04, 2.46, 0.14, 0, 1.24, 4.80, 0, 0, 0, UV.scuro);
  b.box('vetro', 0.74, 1.68, 0.06, -0.46, 1.48, 4.86);
  b.box('vetro', 0.74, 1.68, 0.06,  0.46, 1.48, 4.86);
  if (d >= 1) {
    b.cyl('acciaio', 0.022, 0.022, 0.85, 8, -0.06, 1.25, 4.94);
    b.cyl('acciaio', 0.022, 0.022, 0.85, 8,  0.06, 1.25, 4.94);
    b.bevel('acciaio', 3.00, 0.16, 1.18, 0, 2.86, 5.10, 0.02);
    b.box('luce', 1.80, 0.03, 0.22, 0, 2.77, 5.05, 0, 0, 0, UV.plaf);
    // Griglie ventilazione tecnica sul perimetro del basamento
    for (let i = 1; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      b.bevel('acciaio', 1.25, 0.72, 0.16, Math.sin(a) * 4.68, 2.15, Math.cos(a) * 4.68, 0.015, a);
    }
  }

  // --- B) FUSTO TRONCO-CONICO CON COSTOLONI VERTICALI, GIUNTI E FINESTRINI SCALE ---
  b.cyl('arch', 2.52, 3.25, 16.0, sT, 0, 11.6, 0, 0, 0, 0, UV.metExt);
  if (d >= 1) {
    // 8 Costoloni strutturali verticali con anelli di giunto ogni 3.2 m
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.strut('acciaio', Math.sin(a) * 3.24, 3.7, Math.cos(a) * 3.24, Math.sin(a) * 2.54, 19.5, Math.cos(a) * 2.54, 0.11, 6);
    }
    for (let y = 6.2; y <= 18.0; y += 3.0) {
      const ry = 3.25 - ((y - 3.6) / 16.0) * 0.73;
      b.cyl('arredo', ry + 0.06, ry + 0.06, 0.12, sT, 0, y, 0, 0, 0, 0, UV.scuro);
      // Finestrini vano scale sul lato -Z
      b.box('vetro', 0.65, 1.05, 0.14, 0, y + 1.2, -(ry + 0.02));
      b.box('acciaio', 0.74, 0.08, 0.18, 0, y + 0.68, -(ry + 0.04));
    }
  }

  // --- C) PIASTRA TECNICA SOTTOTORRE + BALLATOIO CON RINGHIERA PERIMETRALE ---
  b.cyl('arch', 4.65, 2.75, 1.35, sC, 0, 20.15, 0, Math.PI / 8, 0, 0, UV.metExt);
  b.cyl('acciaio', 4.82, 4.72, 0.24, sC, 0, 20.92, 0, Math.PI / 8, 0, 0);
  if (d >= 1) {
    // Ringhiera ottagonale completa attorno al ballatoio (montanti + corrimano + corrente medio!)
    const Rr = 4.62, yB = 21.04;
    for (let i = 0; i < 8; i++) {
      const a1 = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const a2 = ((i + 1) / 8) * Math.PI * 2 + Math.PI / 8;
      const x1 = Math.cos(a1) * Rr, z1 = Math.sin(a1) * Rr;
      const x2 = Math.cos(a2) * Rr, z2 = Math.sin(a2) * Rr;
      b.strut('acciaio', x1, yB + 1.02, z1, x2, yB + 1.02, z2, 0.032, 6);
      b.strut('acciaio', x1, yB + 0.54, z1, x2, yB + 0.54, z2, 0.022, 6);
      const nPosts = d === 2 ? 3 : 1;
      for (let p = 0; p < nPosts; p++) {
        const t = p / nPosts;
        b.cyl('acciaio', 0.026, 0.026, 1.02, 6, x1 + (x2 - x1) * t, yB + 0.51, z1 + (z2 - z1) * t);
      }
    }
  }

  // --- D) CABINA DI CONTROLLO CON VETRI INCLINATI ANTIRIFLESSO, MONTANTI E CONSOLE RADAR INTERNA! ---
  // Muretto perimetrale sotto-vetrata + pavimento interno + console radar circolare con monitor luminosi!
  b.cyl('arch', 3.72, 3.55, 0.92, sC, 0, 21.48, 0, Math.PI / 8, 0, 0, UV.metExt);
  b.cyl('vetro', 4.35, 3.72, 2.72, sC, 0, 23.26, 0, Math.PI / 8, 0, 0);
  if (d >= 1) {
    // 8 Montanti d'angolo inclinati + 8 montanti intermedi + traversi superiore/inferiore!
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      b.strut('acciaio', Math.cos(a) * 3.74, 21.92, Math.sin(a) * 3.74, Math.cos(a) * 4.38, 24.64, Math.sin(a) * 4.38, 0.095, 6);
      if (d === 2) {
        const am = a + Math.PI / 8;
        b.strut('acciaio', Math.cos(am) * 3.45, 21.92, Math.sin(am) * 3.45, Math.cos(am) * 4.04, 24.64, Math.sin(am) * 4.04, 0.055, 6);
      }
    }
    // Interno cabina visibile dai vetri: console di controllo a ferro di cavallo + 4 schermi radar + plafoniera
    b.cyl('arredo', 2.45, 2.30, 0.88, sC, 0, 21.48, 0, 0, 0, 0, UV.scuro);
    for (let i = 0; i < (d === 2 ? 6 : 3); i++) {
      const a = (i / (d === 2 ? 6 : 3)) * Math.PI * 2;
      b.box('luce', 0.62, 0.38, 0.04, Math.cos(a) * 2.15, 22.15, Math.sin(a) * 2.15, -a + Math.PI / 2, -0.35, 0, UV.xray);
    }
    b.cyl('luce', 1.85, 1.85, 0.08, sC, 0, 24.55, 0, 0, 0, 0, UV.plaf);
  }

  // --- E) TETTO SPORGENTE, RADOME RADAR, ANTENNE VHF, CONDIZIONATORI E SEGNALATORI ROSSI ---
  b.cyl('arch', 4.25, 4.92, 0.72, sC, 0, 24.98, 0, Math.PI / 8, 0, 0, UV.metExt);
  b.cyl('acciaio', 4.38, 4.38, 0.16, sC, 0, 25.38, 0, Math.PI / 8, 0, 0);
  // Piedistallo + barra radar rotante + radome cupolino centrale
  b.cyl('acciaio', 0.56, 0.72, 0.92, 12, 0, 25.88, 0);
  b.bevel('arredo', 2.95, 0.34, 0.42, 0, 26.52, 0, 0.06, 0.35, 0, 0, UV.pietra);
  if (d >= 1) {
    // 4 Antenne VHF/UHF con traverse + unità clima sul tetto + 2 fari ostacolo volo rossi!
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.5;
      const ax = Math.cos(a) * 2.9, az = Math.sin(a) * 2.9;
      b.cyl('acciaio', 0.032, 0.055, 2.05, 6, ax, 26.42, az);
      if (d === 2) {
        b.box('acciaio', 0.52, 0.025, 0.025, ax, 27.05, az);
        b.box('acciaio', 0.025, 0.025, 0.52, ax, 26.72, az);
      }
    }
    // 8 Mensole strutturali sagomate sotto il ballatoio + scala di servizio esterna sul retro
    if (d === 2) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        b.strut('acciaio', Math.cos(a) * 2.55, 18.2, Math.sin(a) * 2.55, Math.cos(a) * 4.55, 20.82, Math.sin(a) * 4.55, 0.14, 6);
        b.strut('acciaio', Math.cos(a) * 2.55, 19.6, Math.sin(a) * 2.55, Math.cos(a) * 4.55, 20.82, Math.sin(a) * 4.55, 0.09, 6);
      }
      // Scala alla marinara con gabbia di sicurezza lungo il lato -Z
      for (const lx of [-0.28, 0.28]) b.cyl('acciaio', 0.024, 0.024, 16.4, 6, lx, 11.9, -3.42);
      for (let y = 4.2; y < 20.0; y += 0.65) b.cyl('acciaio', 0.014, 0.014, 0.56, 6, 0, y, -3.42, 0, 0, Math.PI / 2);
      for (let y = 6.2; y < 20.0; y += 2.2) {
        b.cyl('acciaio', 0.38, 0.38, 0.04, 10, 0, y, -3.72);
      }
    }
    // Unità HVAC sul tetto + 2 parabole satellitari + ringhiera tetto + 2 segnalatori ostacolo
    b.bevel('acciaio', 1.20, 0.58, 0.85, -1.65, 25.72, -1.15, 0.025);
    if (d === 2) {
      const Rt = 4.22, yT = 25.46;
      for (let i = 0; i < 8; i++) {
        const a1 = (i / 8) * Math.PI * 2 + Math.PI / 8, a2 = ((i + 1) / 8) * Math.PI * 2 + Math.PI / 8;
        b.strut('acciaio', Math.cos(a1) * Rt, yT + 0.88, Math.sin(a1) * Rt, Math.cos(a2) * Rt, yT + 0.88, Math.sin(a2) * Rt, 0.025, 6);
        b.cyl('acciaio', 0.024, 0.024, 0.88, 6, Math.cos(a1) * Rt, yT + 0.44, Math.sin(a1) * Rt);
      }
      // 2 Parabole satellitari sul tetto
      for (const [px, pz, ry] of [[2.1, -1.6, 0.7], [-2.2, 1.8, -2.1]]) {
        b.cyl('acciaio', 0.05, 0.06, 0.65, 8, px, 25.78, pz);
        b.lathe('arredo', [[0.01, 0], [0.46, 0.14], [0.48, 0.18], [0.42, 0.18], [0.01, 0.04]], 12, px, 26.10, pz, ry, 0.65, 0, UV.pietra);
      }
    }
    b.cyl('arredo', 0.08, 0.08, 0.16, 8,  2.8, 25.54,  2.2, 0, 0, 0, UV.neutro, [0.92, 0.16, 0.14]);
    b.cyl('arredo', 0.08, 0.08, 0.16, 8, -2.8, 25.54, -2.2, 0, 0, 0, UV.neutro, [0.92, 0.16, 0.14]);
  }
  g.add(b.buildSingleMesh('torre_controllo'));
  return g;
}

// ----------------------------------------------------------------------------
// 14. CARRELLO BAGAGLI — 0.7 x 1.1 x 1.1 m (tubi curvi, leva freno, cestino a griglia, 3 ruote piroettanti con forcelle e viti, max 2 mat!)
// ----------------------------------------------------------------------------
function creaCarrelloBagagli(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);

  // Pianale antiscivolo con telaio perimetrale tubolare + nervature + paraurti frontale in gomma smussato
  b.bevel('acciaio', 0.58, 0.036, 0.94, 0, 0.175, 0.02, 0.008);
  b.bevel('arredo', 0.64, 0.062, 0.095, 0, 0.175, 0.50, 0.02, 0, 0, 0, UV.scuro);
  if (d >= 1) {
    // 5 Listelli gomma antiscivolo sul pianale + sponde laterali curve
    for (let x = -0.22; x <= 0.221; x += 0.11) b.box('arredo', 0.032, 0.014, 0.84, x, 0.198, 0.02, 0, 0, 0, UV.scuro);
    for (const sx of [-0.28, 0.28]) {
      b.tube('acciaio', [
        [sx, 0.18, 0.44], [sx, 0.28, 0.36], [sx, 0.28, -0.36], [sx, 0.60, -0.44], [sx, 1.04, -0.48]
      ], 0.018, 12, 8);
    }
    // Traversa frontale di arresto valigie + 2 traversini posteriori
    b.cyl('acciaio', 0.015, 0.015, 0.56, 8, 0, 0.28, 0.38, 0, 0, Math.PI / 2);
    b.cyl('acciaio', 0.014, 0.014, 0.56, 8, 0, 0.48, -0.42, 0, 0, Math.PI / 2);
  } else {
    b.cyl('acciaio', 0.020, 0.020, 0.90, 6, -0.27, 0.62, -0.44);
    b.cyl('acciaio', 0.020, 0.020, 0.90, 6,  0.27, 0.62, -0.44);
  }

  // Maniglione di spinta ergonomico + barra leva freno manuale!
  b.cyl('arredo', 0.024, 0.024, 0.60, 10, 0, 1.05, -0.48, 0, 0, Math.PI / 2, UV.scuro);
  if (d >= 1) {
    b.cyl('acciaio', 0.013, 0.013, 0.52, 8, 0, 0.97, -0.49, 0, 0, Math.PI / 2);
    for (const lx of [-0.24, 0.24]) b.box('acciaio', 0.022, 0.08, 0.032, lx, 1.01, -0.48);
  }

  // Cestino portaoggetti a rete/griglia con cornice superiore e pannello pubblicitario
  b.bevel('acciaio', 0.54, 0.024, 0.24, 0, 0.72, -0.34, 0.006);
  if (d === 0) {
    b.box('acciaio', 0.54, 0.22, 0.22, 0, 0.83, -0.34);
  } else {
    b.bevel('acciaio', 0.55, 0.024, 0.25, 0, 0.92, -0.34, 0.006);
    // Bacchette verticali e orizzontali della griglia del cestino
    const nBars = d === 2 ? 9 : 5;
    for (let i = 0; i < nBars; i++) {
      const bx = -0.25 + (i / (nBars - 1)) * 0.50;
      b.cyl('acciaio', 0.006, 0.006, 0.20, 6, bx, 0.82, -0.22);
      b.cyl('acciaio', 0.006, 0.006, 0.20, 6, bx, 0.82, -0.45);
    }
    for (const sz of [-0.40, -0.34, -0.28]) {
      b.cyl('acciaio', 0.006, 0.006, 0.20, 6, -0.26, 0.82, sz);
      b.cyl('acciaio', 0.006, 0.006, 0.20, 6,  0.26, 0.82, sz);
    }
    b.box('acciaio', 0.54, 0.014, 0.014, 0, 0.82, -0.22);
    // Pannellino frontale smussato blu sul cestino
    b.bevel('arredo', 0.44, 0.16, 0.018, 0, 0.82, -0.208, 0.004, 0, 0, 0, UV.tessuto);
  }

  // 3 Ruote piroettanti con forcelle a U, perni assali, cerchi torniti e bulloni!
  const sW = seg(q, 16, 10, 6);
  for (const [wx, wz] of [[0, 0.36], [-0.23, -0.36], [0.23, -0.36]]) {
    // Pneumatico in gomma scura + cerchio acciaio + bullone mozzo
    b.cyl('arredo', 0.078, 0.078, 0.036, sW, wx, 0.078, wz, 0, 0, Math.PI / 2, UV.scuro);
    b.cyl('acciaio', 0.044, 0.044, 0.042, sW, wx, 0.078, wz, 0, 0, Math.PI / 2);
    if (d >= 1) {
      // Forcella piroettante con piastra di sterzo e asse + viti
      b.cyl('acciaio', 0.042, 0.042, 0.022, 8, wx, 0.155, wz);
      b.box('acciaio', 0.014, 0.088, 0.038, wx - 0.028, 0.115, wz);
      b.box('acciaio', 0.014, 0.088, 0.038, wx + 0.028, 0.115, wz);
      b.cyl('acciaio', 0.010, 0.010, 0.072, 6, wx, 0.078, wz, 0, 0, Math.PI / 2);
      b.bolt('acciaio', wx - 0.038, 0.078, wz, 0.010, 0.010, 0, Math.PI / 2);
      b.bolt('acciaio', wx + 0.038, 0.078, wz, 0.010, 0.010, 0, Math.PI / 2);
    }
  }
  g.add(b.buildSingleMesh('carrello_bagagli'));
  return g;
}

export const MODELLI = {
  atrio:               { crea: creaAtrio,               larghezza: 24.0, profondita: 24.0, lunghezza: 24.0, altezza:  9.0, punti: { ingresso: [0, 10.5], centro: [0, 0] } },
  banco_checkin:       { crea: creaBancoCheckin,        larghezza:  3.4, profondita:  1.4, lunghezza:  1.4, altezza:  2.8, punti: { coda: [-0.4, 1.8], addetto: [-0.5, -1.1] } },
  nastro_bagagli:      { crea: creaNastroBagagli,       larghezza:  4.0, profondita:  1.1, lunghezza:  1.1, altezza:  0.7, punti: { coda: [0, 1.3] } },
  controllo_sicurezza: { crea: creaControlloSicurezza,  larghezza:  4.4, profondita:  4.6, lunghezza:  4.6, altezza:  2.8, punti: { coda: [-0.85, 2.6], addetto: [2.25, -0.9] } },
  sala_imbarco:        { crea: creaSalaImbarco,         larghezza: 24.0, profondita: 18.0, lunghezza: 18.0, altezza:  8.0, punti: { ingresso: [0, 7.5], attesa: [0, 0] } },
  gate:                { crea: creaGate,                larghezza:  4.8, profondita:  2.1, lunghezza:  2.1, altezza:  3.4, punti: { coda: [0, 2.0], addetto: [-2.35, -0.3] } },
  finger:              { crea: creaFinger,              larghezza: 16.5, profondita:  3.3, lunghezza: 16.5, altezza:  6.0, punti: { ingresso: [-7.0, 0], uscita: [7.2, 0] } },
  ritiro_bagagli:      { crea: creaRitiroBagagli,       larghezza: 10.5, profondita:  4.2, lunghezza:  4.2, altezza:  3.5, punti: { coda: [0, 3.0] } },
  bar:                 { crea: creaBar,                 larghezza:  5.6, profondita:  3.8, lunghezza:  3.8, altezza:  3.2, punti: { coda: [0, 2.2], addetto: [0, -0.3] } },
  negozio:             { crea: creaNegozio,             larghezza:  6.0, profondita:  4.6, lunghezza:  4.6, altezza:  3.6, punti: { coda: [1.45, 2.1], addetto: [1.45, -0.1] } },
  panchina_attesa:     { crea: creaPanchinaAttesa,      larghezza:  2.9, profondita:  0.7, lunghezza:  0.7, altezza:  0.9, punti: { seduta: [0, 0.35] } },
  tabellone_voli:      { crea: creaTabelloneVoli,       larghezza:  5.8, profondita:  0.8, lunghezza:  0.8, altezza:  4.0, punti: { davanti: [0, 2.8] } },
  torre_controllo:     { crea: creaTorreControllo,      larghezza:  9.8, profondita:  9.8, lunghezza:  9.8, altezza: 27.4, punti: { ingresso: [0, 4.8], addetto: [0, 0] } },
  carrello_bagagli:    { crea: creaCarrelloBagagli,     larghezza:  0.7, profondita:  1.1, lunghezza:  1.1, altezza:  1.1, punti: { maniglia: [0, -0.8] } },
};
