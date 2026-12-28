// Soccorsi — modelli 3D La Rossa dei Borghi. Three.js r160.
// Formato come contributi/chatgpt/borghi.js: export MODELLI, crea(qualita)
// 'alta'|'media'|'leggera', materiali condivisi.
// Assi da SOCCORSI.md: X = lunghezza (muso +X), Y = alto, Z = largo.
// Origine al centro del mezzo, Y=0 a terra. Lato sinistro = -Z, destro = +Z.
// Niente loghi di costruttori, niente stemmi ufficiali.
import * as THREE from 'three';

const lod = q => q === 'alta' ? 2 : q === 'leggera' ? 0 : 1;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// generatore con seme: stesso sporco a ogni avvio
const rng = s => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };

/* ---------------- texture canvas ---------------- */
function tela(w, h, disegna) {
  if (typeof document === 'undefined' || !document.createElement) {
    const t = new THREE.DataTexture(new Uint8Array([240, 240, 238, 255]), 1, 1);
    t.needsUpdate = true; return t;
  }
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  disegna(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function sporco(g, W, H, seme, basso) {
  const r = rng(seme);
  for (let i = 0; i < 2600; i++) { // grana
    g.fillStyle = `rgba(${90 + r() * 60 | 0},${85 + r() * 55 | 0},${70 + r() * 45 | 0},${0.03 + r() * 0.05})`;
    g.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3);
  }
  if (basso) { // più scuro nei 40 cm in basso + schizzi dietro le ruote
    const gr = g.createLinearGradient(0, H * 0.84, 0, H);
    gr.addColorStop(0, 'rgba(70,64,54,0)'); gr.addColorStop(1, 'rgba(70,64,54,0.34)');
    g.fillStyle = gr; g.fillRect(0, H * 0.84, W, H * 0.16);
    for (let i = 0; i < 500; i++) {
      const y = H * (0.78 + r() * 0.22);
      g.fillStyle = `rgba(60,54,44,${0.05 + r() * 0.16})`;
      g.beginPath(); g.arc(r() * W, y, 1 + r() * 5, 0, 7); g.fill();
    }
  }
  for (let i = 0; i < 46; i++) { // colature verticali da giunti e bordi
    const x = r() * W, y = r() * H * 0.55, l = 40 + r() * 220;
    const gr = g.createLinearGradient(0, y, 0, y + l);
    const a = 0.05 + r() * 0.11;
    gr.addColorStop(0, `rgba(88,80,66,${a})`); gr.addColorStop(1, 'rgba(88,80,66,0)');
    g.fillStyle = gr; g.fillRect(x, y, 1.5 + r() * 6, l);
    g.fillStyle = `rgba(70,62,50,${a * 0.8})`; g.fillRect(x, y, 1.5 + r() * 6, 3); // testa della colatura
  }
  for (let i = 0; i < 320; i++) { // schegge e puntini di catrame in basso
    const y = H * (0.62 + r() * 0.38);
    g.fillStyle = r() < 0.5 ? `rgba(52,48,42,${0.10 + r() * 0.22})` : `rgba(210,204,190,${0.12 + r() * 0.18})`;
    g.beginPath(); g.arc(r() * W, y, 0.7 + r() * 2.2, 0, 7); g.fill();
  }
  for (let i = 0; i < 14; i++) { // aloni di polvere
    const x = r() * W, y = H * (0.45 + r() * 0.5), rad = 40 + r() * 130;
    const gr = g.createRadialGradient(x, y, 4, x, y, rad);
    gr.addColorStop(0, `rgba(120,108,88,${0.04 + r() * 0.05})`); gr.addColorStop(1, 'rgba(120,108,88,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
}
function stellaVita(g, cx, cy, R) {
  g.save(); g.translate(cx, cy);
  g.fillStyle = '#1b6fc4';
  for (let i = 0; i < 3; i++) {
    g.save(); g.rotate(i * Math.PI / 3);
    g.fillRect(-R * 0.30, -R, R * 0.60, R * 2); g.restore();
  }
  g.strokeStyle = '#fff'; g.lineWidth = R * 0.16; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, -R * 0.72); g.lineTo(0, R * 0.72); g.stroke(); // bastone
  g.lineWidth = R * 0.13; g.beginPath(); // serpente
  g.moveTo(R * 0.30, -R * 0.55);
  g.bezierCurveTo(-R * 0.42, -R * 0.30, R * 0.42, R * 0.05, -R * 0.28, R * 0.42);
  g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(R * 0.30, -R * 0.58, R * 0.13, 0, 7); g.fill();
  g.restore();
}
// Fiancata 2048x1024 in scala: x in [-2.71,2.71], y in [0,2.52].
// lato +1 = destro (canvas: sinistra = coda), lato -1 = sinistro (sinistra = muso).
// In entrambi i casi il testo si legge dritto da quel lato.
function texFianco(lato) {
  return tela(2048, 1024, (g, W, H) => {
    const px = x => (lato > 0 ? (x + 2.71) / 5.42 : (2.71 - x) / 5.42) * W;
    const py = y => (1 - y / 2.52) * H;
    const rect = (x0, y0, x1, y1, col) => {
      g.fillStyle = col;
      g.fillRect(Math.min(px(x0), px(x1)), py(y1), Math.abs(px(x1) - px(x0)), py(y0) - py(y1));
    };
    const testo = (t, x, y, size, col, peso = 'bold', allinea = 'center') => {
      g.fillStyle = col; g.font = `${peso} ${size}px Arial, Helvetica, sans-serif`;
      g.textAlign = allinea; g.textBaseline = 'middle';
      g.fillText(t, px(x), py(y));
    };
    g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, W, H);
    { // bombatura dipinta: luce in alto, pancia chiara, rientro in basso
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, 'rgba(255,255,255,0.20)'); gr.addColorStop(0.30, 'rgba(255,255,255,0)');
      gr.addColorStop(0.55, 'rgba(120,118,110,0.10)'); gr.addColorStop(0.78, 'rgba(255,255,255,0.06)');
      gr.addColorStop(1, 'rgba(70,66,58,0.22)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
    // fascia gialla alta con 118 vicino alla cabina
    rect(-2.71, 2.12, 1.30, 2.47, '#F2C500');
    rect(-2.71, 2.47, 1.30, 2.52, '#e8b800');
    testo('118', 0.72, 2.295, 128, '#151310');
    testo('SERVIZIO EMERGENZA', -0.55, 2.36, 44, '#151310');
    testo('SANITARIA', -0.55, 2.22, 44, '#151310');
    // fascia arancione-rossa rifrangente
    rect(-2.71, 0.98, 2.45, 1.26, '#F04A18');
    g.fillStyle = 'rgba(255,255,255,0.20)'; g.fillRect(0, py(1.26), W, 5);
    g.fillStyle = 'rgba(120,20,0,0.25)'; g.fillRect(0, py(0.98) - 5, W, 5);
    testo('UNITÀ MOBILE DI SOCCORSO', -0.55, 1.12, 74, '#ffffff');
    // stella della vita sul vano sanitario, dietro
    stellaVita(g, px(-2.05), py(1.72), 92);
    // bollo 112 sul vetro laterale (disegnato anche sul vetro, qui sul montante)
    g.fillStyle = '#F04A18'; g.beginPath(); g.arc(px(0.38), py(1.72), 46, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold 52px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('112', px(0.38), py(1.72));
    // vetri disegnati con gradiente e riflesso (alla leggera sono loro)
    const vetroTex = (x0, y0, x1, y1) => {
      const gr = g.createLinearGradient(px(x0), py(y1), px(x1), py(y0));
      gr.addColorStop(0, '#5d7182'); gr.addColorStop(0.35, '#2c3944');
      gr.addColorStop(0.62, '#46586a'); gr.addColorStop(1, '#1d262e');
      g.fillStyle = gr;
      g.fillRect(Math.min(px(x0), px(x1)), py(y1), Math.abs(px(x1) - px(x0)), py(y0) - py(y1));
      g.fillStyle = 'rgba(215,232,244,0.28)';
      g.beginPath();
      g.moveTo(px(x0 + (x1 - x0) * 0.18), py(y1)); g.lineTo(px(x0 + (x1 - x0) * 0.42), py(y1));
      g.lineTo(px(x0 + (x1 - x0) * 0.16), py(y0)); g.lineTo(px(x0), py(y0)); g.closePath(); g.fill();
    };
    vetroTex(0.66, 1.34, 1.36, 2.00);
    vetroTex(-1.60, 1.45, 0.20, 2.00);
    // giunti pannelli e linee porta (solchi)
    g.strokeStyle = 'rgba(40,38,34,0.55)'; g.lineWidth = 3;
    const linea = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(px(x0), py(y0)); g.lineTo(px(x1), py(y1)); g.stroke(); };
    linea(-2.68, 0.42, 2.40, 0.42);            // giunto basso
    linea(-2.68, 2.10, 1.28, 2.10);            // sotto fascia gialla
    g.strokeRect(Math.min(px(0.56), px(1.48)), py(2.10), Math.abs(px(1.48) - px(0.56)), py(0.34) - py(2.10));
    if (lato > 0) g.strokeRect(Math.min(px(-0.75), px(0.45)), py(2.04), Math.abs(px(0.45) - px(-0.75)), py(0.36) - py(2.04));
    if (lato < 0) { // lato sinistro: sportello vano e tappo carburante
      g.strokeRect(Math.min(px(-0.55), px(0.35)), py(1.95), Math.abs(px(0.35) - px(-0.55)), py(0.55) - py(1.95));
      g.beginPath(); g.arc(px(1.95), py(0.85), 26, 0, 7); g.stroke();
    }
    // nervature orizzontali: solco scuro + filo di luce sotto (bombatura)
    for (const ny of [1.38, 0.80]) {
      g.fillStyle = 'rgba(60,58,52,0.20)'; g.fillRect(0, py(ny), W, 4);
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, py(ny) + 4, W, 5);
      const gr = g.createLinearGradient(0, py(ny) + 9, 0, py(ny) + 46);
      gr.addColorStop(0, 'rgba(90,88,80,0.12)'); gr.addColorStop(1, 'rgba(90,88,80,0)');
      g.fillStyle = gr; g.fillRect(0, py(ny) + 9, W, 37);
    }
    // ombre sotto fasce e attorno a vetri/porte (AO dipinta)
    for (const [x0, y0, x1, y1] of [[-2.71, 2.06, 1.30, 2.12], [-2.71, 0.92, 2.45, 0.98],
        [0.60, 1.28, 1.42, 1.34], [-1.66, 1.39, 0.26, 1.45]]) {
      const gr = g.createLinearGradient(0, py(y1), 0, py(y0));
      gr.addColorStop(0, 'rgba(50,48,44,0.26)'); gr.addColorStop(1, 'rgba(50,48,44,0)');
      g.fillStyle = gr;
      g.fillRect(Math.min(px(x0), px(x1)), py(y1), Math.abs(px(x1) - px(x0)), py(y0) - py(y1));
    }
    // giunti verticali pannelli
    g.fillStyle = 'rgba(60,58,52,0.28)';
    for (const jx of [-2.02, -1.28, 0.50, 1.52]) g.fillRect(px(jx) - 1.5, py(2.10), 3, py(0.42) - py(2.10));
    // ombra nei passaruota e polvere a ventaglio dietro le ruote
    for (const cx of [1.76, -1.69]) {
      const gr = g.createRadialGradient(px(cx), py(0.35), 40, px(cx), py(0.35), 190);
      gr.addColorStop(0, 'rgba(30,28,26,0.42)'); gr.addColorStop(0.72, 'rgba(60,54,44,0.16)');
      gr.addColorStop(1, 'rgba(60,54,44,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(px(cx), py(0.35), 190, 0, 7); g.fill();
    }
    sporco(g, W, H, lato > 0 ? 1181 : 1182, true);
  });
}
function texRetro() { // canvas: sinistra = lato destro del mezzo (come lo vede chi sta dietro)
  return tela(1024, 1024, (g, W, H) => {
    const pz = z => (0.82 - z) / 1.64 * W, py = y => (1 - (y - 0.45) / 1.85) * H;
    g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, W, H);
    { const gr = g.createLinearGradient(0, 0, W, 0); // bombatura battenti
      gr.addColorStop(0, 'rgba(70,66,58,0.20)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.10)');
      gr.addColorStop(0.5, 'rgba(70,66,58,0.14)'); gr.addColorStop(0.75, 'rgba(255,255,255,0.10)');
      gr.addColorStop(1, 'rgba(70,66,58,0.20)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    g.fillStyle = '#F2C500'; g.fillRect(0, py(2.30), W, py(2.09) - py(2.30));
    g.fillStyle = 'rgba(120,90,0,0.35)'; g.fillRect(0, py(2.09) - 4, W, 4);
    g.fillStyle = '#F04A18'; g.fillRect(0, py(1.26), W, py(0.98) - py(1.26));
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(0, py(1.26), W, 5);
    g.fillStyle = 'rgba(120,20,0,0.28)'; g.fillRect(0, py(0.98) - 5, W, 5);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#151310'; g.font = 'bold 118px Arial';
    g.fillText('118', W / 2, py(2.195));
    g.fillStyle = '#c8102e'; g.font = 'bold 112px Arial';
    g.fillText('AMBULANZA', W / 2, py(1.47));
    g.fillStyle = '#fff'; g.font = 'bold 58px Arial';
    g.fillText('UNITÀ MOBILE', W / 2, py(1.12));
    stellaVita(g, pz(-0.55), py(0.74), 50);
    g.strokeStyle = 'rgba(40,38,34,0.6)'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke(); // giunto battenti
    sporco(g, W, H, 1183, true);
  });
}
function texCofano() { // AMBULANZA a specchio, baffo arancione
  return tela(1024, 512, (g, W, H) => {
    g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#F04A18';
    g.beginPath(); // baffo che scende ai lati
    g.moveTo(0, H * 0.52); g.quadraticCurveTo(W / 2, H * 0.86, W, H * 0.52);
    g.lineTo(W, H * 0.30); g.quadraticCurveTo(W / 2, H * 0.62, 0, H * 0.30);
    g.closePath(); g.fill();
    g.save(); g.translate(W / 2, H * 0.30);
    g.fillStyle = '#c8102e'; g.font = 'bold 104px Arial';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('AMBULANZA', 0, 0); g.restore();
    sporco(g, W, H, 1184, false);
  });
}
function texSemplice(base, seme, basso = false) {
  return tela(512, 512, (g, W, H) => {
    g.fillStyle = base; g.fillRect(0, 0, W, H); sporco(g, W, H, seme, basso);
  });
}
function texBattistrada() {
  return tela(512, 128, (g, W, H) => {
    g.fillStyle = '#17181a'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#232527';
    for (let i = 0; i < 28; i++) {
      g.save(); g.translate(i * W / 28, 0); g.rotate(0.5);
      g.fillRect(-4, -20, 10, H + 40); g.restore();
    }
    sporco(g, W, H, 77, false);
  });
}
function texCerchio() {
  return tela(256, 256, (g, W, H) => {
    g.fillStyle = '#26282b'; g.fillRect(0, 0, W, H); // fianco gomma
    g.strokeStyle = '#33363a'; g.lineWidth = 5;
    g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke();
    g.fillStyle = '#9aa0a4'; g.beginPath(); g.arc(128, 128, 74, 0, 7); g.fill(); // cerchio acciaio
    g.fillStyle = '#7e858a'; g.beginPath(); g.arc(128, 128, 74, 0, 7);
    g.strokeStyle = '#6d7378'; g.lineWidth = 4; g.stroke();
    g.fillStyle = '#3c4044'; // fori
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      g.beginPath(); g.arc(128 + Math.cos(a) * 50, 128 + Math.sin(a) * 50, 13, 0, 7); g.fill();
    }
    g.fillStyle = '#b9bec2'; g.beginPath(); g.arc(128, 128, 30, 0, 7); g.fill(); // coppa
    g.fillStyle = '#8b9297';
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + 0.4;
      g.beginPath(); g.arc(128 + Math.cos(a) * 19, 128 + Math.sin(a) * 19, 5.5, 0, 7); g.fill();
    }
    sporco(g, W, H, 78, false);
  });
}
function texVetro() { // riflesso cielo a gradiente con banda diagonale
  return tela(512, 512, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, W * 0.7, H);
    gr.addColorStop(0, '#93a9ba'); gr.addColorStop(0.32, '#46586a');
    gr.addColorStop(0.55, '#6d8496'); gr.addColorStop(0.78, '#2b3944'); gr.addColorStop(1, '#3d4f5e');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(230,242,250,0.34)';
    g.beginPath(); g.moveTo(W * 0.10, 0); g.lineTo(W * 0.34, 0); g.lineTo(W * 0.05, H); g.lineTo(0, H); g.lineTo(0, H * 0.55); g.closePath(); g.fill();
    g.fillStyle = 'rgba(230,242,250,0.16)';
    g.beginPath(); g.moveTo(W * 0.52, 0); g.lineTo(W * 0.63, 0); g.lineTo(W * 0.34, H); g.lineTo(W * 0.24, H); g.closePath(); g.fill();
    const gr2 = g.createLinearGradient(0, H * 0.8, 0, H);
    gr2.addColorStop(0, 'rgba(20,26,32,0)'); gr2.addColorStop(1, 'rgba(20,26,32,0.35)');
    g.fillStyle = gr2; g.fillRect(0, H * 0.8, W, H * 0.2);
  });
}
function texMonitor() {
  return tela(256, 192, (g, W, H) => {
    g.fillStyle = '#0a1410'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(80,255,160,0.16)'; g.lineWidth = 1;
    for (let x = 0; x < W; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y < H; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.strokeStyle = '#39ff88'; g.lineWidth = 3; g.beginPath();
    let x = 0; g.moveTo(0, 70);
    while (x < W) {
      g.lineTo(x + 22, 70); g.lineTo(x + 30, 58); g.lineTo(x + 38, 70);
      g.lineTo(x + 44, 18); g.lineTo(x + 52, 96); g.lineTo(x + 60, 70); x += 64;
    }
    g.stroke();
    g.fillStyle = '#39ff88'; g.font = 'bold 34px Arial'; g.fillText('72', 196, 44);
    g.fillStyle = '#ffd23e'; g.font = 'bold 24px Arial'; g.fillText('98', 200, 130);
    g.strokeStyle = '#ffd23e'; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i <= W; i += 4) g.lineTo(i, 128 + Math.sin(i / 22) * 12);
    g.stroke();
  });
}

/* ---------------- materiali condivisi ---------------- */
let MAT = null;
let Q = 2; // qualità corrente, per segmenti curve
function materiali() {
  if (MAT) return MAT;
  const std = o => new THREE.MeshStandardMaterial(o);
  const vernice = o => new THREE.MeshPhysicalMaterial({ roughness: 0.30, metalness: 0.06,
    clearcoat: 0.65, clearcoatRoughness: 0.28, vertexColors: true, side: THREE.DoubleSide, ...o });
  MAT = {
    fiancoDx: vernice({ map: texFianco(1) }),
    fiancoSx: vernice({ map: texFianco(-1) }),
    retro: vernice({ map: texRetro() }),
    cofano: vernice({ map: texCofano() }),
    bianco: vernice({ map: texSemplice('#f4f2ec', 31) }),
    nero: std({ map: texSemplice('#24262a', 32), roughness: 0.82, vertexColors: true }),
    neroLucido: std({ color: 0x17181c, roughness: 0.35, metalness: 0.2 }),
    vetro: std({ map: texVetro(), color: 0xb9c9d4, roughness: 0.08, metalness: 0.25,
      transparent: true, opacity: 0.80, side: THREE.DoubleSide }),
    vetroOpaco: std({ map: texVetro(), color: 0x8fa2ae, roughness: 0.30, metalness: 0.2,
      transparent: true, opacity: 0.92, side: THREE.DoubleSide }),
    cromo: std({ color: 0xc9ced2, roughness: 0.22, metalness: 0.9 }),
    acciaio: std({ color: 0x8b9297, roughness: 0.45, metalness: 0.8 }),
    gomma: std({ map: texBattistrada(), roughness: 0.95 }),
    cerchio: std({ map: texCerchio(), roughness: 0.6, metalness: 0.35 }),
    blu: std({ color: 0x1450d8, roughness: 0.18, emissive: 0x0a2f9e, emissiveIntensity: 0.85 }),
    faro: std({ color: 0xe8f0f2, roughness: 0.12, metalness: 0.4, emissive: 0xcfd8dc, emissiveIntensity: 0.25 }),
    rossoLuce: std({ color: 0xa30d18, roughness: 0.2, emissive: 0x7a050d, emissiveIntensity: 0.5 }),
    arancioLuce: std({ color: 0xd86414, roughness: 0.2, emissive: 0x8a3c05, emissiveIntensity: 0.45 }),
    giallo: std({ map: texSemplice('#e8b800', 33), roughness: 0.5, vertexColors: true }),
    arancio: std({ map: texSemplice('#F04A18', 38), roughness: 0.42, vertexColors: true }),
    interno: std({ map: texSemplice('#e9e4d8', 34), roughness: 0.8, vertexColors: true,
      emissive: 0xffdfae, emissiveIntensity: 0.16, side: THREE.DoubleSide }),
    pavimento: std({ map: texSemplice('#5a6066', 35), roughness: 0.9, vertexColors: true,
      emissive: 0xffdfae, emissiveIntensity: 0.05 }),
    sedile: std({ map: texSemplice('#2e4a66', 36), roughness: 0.85, vertexColors: true }),
    materasso: std({ map: texSemplice('#c8502e', 37), roughness: 0.8, vertexColors: true }),
    verde: std({ color: 0x1e7a46, roughness: 0.4, metalness: 0.5 }),
    monitor: std({ map: texMonitor(), roughness: 0.3, emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0 }),
    lente: new THREE.MeshPhysicalMaterial({ color: 0xdfe9ec, roughness: 0.06, metalness: 0,
      transparent: true, opacity: 0.30, clearcoat: 0.6, clearcoatRoughness: 0.08, side: THREE.DoubleSide }),
    luceSoffitto: std({ color: 0xffffff, emissive: 0xffe9c4, emissiveIntensity: 2.2, roughness: 0.4 }),
  };
  MAT.monitor.emissiveMap = MAT.monitor.map; MAT.monitor.emissiveIntensity = 0.75;
  return MAT;
}

/* ---------------- aiutanti geometria ---------------- */
// ombreggiatura angoli: scurisce i vertici in basso (sporco/ombra)
function colora(geo, fn) {
  const p = geo.getAttribute('position'), c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const v = fn(p.getX(i), p.getY(i), p.getZ(i));
    c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = v;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}
const ombraBasso = (x, y) => 0.62 + 0.38 * clamp((y - 0.25) / 0.85);
function mesh(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
function scatola(parent, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, colFn = null) {
  const g = new THREE.BoxGeometry(sx, sy, sz);
  const f = colFn || ((vx, vy) => ombraBasso(vx, vy));
  colora(g, (vx, vy, vz) => f(vx + x, vy + y, vz + z));
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function cilindro(parent, mat, x, y, z, r0, r1, h, seg, rx = 0, ry = 0, rz = 0) {
  if (Q === 1) seg = Math.max(5, Math.round(seg * 0.5));
  const g = new THREE.CylinderGeometry(r0, r1, h, seg);
  colora(g, () => 1);
  return mesh(parent, g, mat, x, y, z, rx, ry, rz);
}
function tubo(parent, mat, a, b, r, seg = 10) {
  if (Q === 1) seg = Math.max(5, Math.round(seg * 0.5));
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const d = B.clone().sub(A), len = d.length();
  const g = new THREE.CylinderGeometry(r, r, len, seg); colora(g, () => 1);
  const m = new THREE.Mesh(g, mat);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  m.castShadow = true; parent.add(m); return m;
}
// pannello sagomato nel piano XY (punti [x,y]), buchi rettangoli [x0,y0,x1,y1]
// o cerchi [cx,cy,r]. UV dalla funzione uv(x,y). Spessore con ExtrudeGeometry.
function pannello(parent, mat, punti, buchi, spessore, uv, zPos, lato = 1, colFn = null) {
  const s = new THREE.Shape();
  punti.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]));
  s.closePath();
  for (const b of buchi || []) {
    const h = new THREE.Path();
    if (b.length === 3) h.absarc(b[0], b[1], b[2], 0, Math.PI * 2, true);
    else { h.moveTo(b[0], b[1]); h.lineTo(b[2], b[1]); h.lineTo(b[2], b[3]); h.lineTo(b[0], b[3]); h.closePath(); }
    s.holes.push(h);
  }
  const g = Q === 0 ? new THREE.ShapeGeometry(s, 4)
    : new THREE.ExtrudeGeometry(s, { depth: spessore, bevelEnabled: false, curveSegments: Q === 2 ? 18 : 6 });
  const p = g.getAttribute('position'), uvs = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const [u, v] = uv(p.getX(i), p.getY(i));
    uvs[i * 2] = u; uvs[i * 2 + 1] = v;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  colora(g, colFn || ((vx, vy) => ombraBasso(vx, vy)));
  const m = new THREE.Mesh(g, mat);
  if (lato > 0) m.position.z = zPos;
  else { m.rotation.y = Math.PI; m.position.z = zPos; } // x locale = -x mondo
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
// striscia loft fra due profili (punti [x,y,z] corrispondenti)
function striscia(parent, mat, A, B, uvA, uvB) {
  const pos = [], uv = [], idx = [];
  A.forEach((p, i) => { pos.push(...p, ...B[i]); uv.push(uvA ? uvA[i] : [i, 0], uvB ? uvB[i] : [i, 1]); });
  const u2 = [];
  uv.forEach(u => u2.push(u[0], u[1]));
  for (let i = 0; i < A.length - 1; i++) {
    const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u2, 2));
  g.setIndex(idx); g.computeVertexNormals();
  colora(g, (x, y) => ombraBasso(x, y));
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
const uvFianco = lato => (x, y) => [lato > 0 ? (x + 2.71) / 5.42 : (2.71 - x) / 5.42, y / 2.52];

// superficie curva a griglia: righe = array di righe di punti [x,y,z]
function superficie(parent, mat, righe, uvRighe = null, colFn = null) {
  const pos = [], uv = [], idx = [], R = righe.length, C = righe[0].length;
  righe.forEach((riga, i) => riga.forEach((pt, j) => {
    pos.push(pt[0], pt[1], pt[2]);
    const u = uvRighe ? uvRighe[i][j] : [j / (C - 1), i / (R - 1)];
    uv.push(u[0], u[1]);
  }));
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) {
    const a = i * C + j; idx.push(a, a + C, a + 1, a + 1, a + C, a + C + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  colora(g, colFn || ((x, y) => ombraBasso(x, y)));
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function curvaTubo(parent, mat, punti, r, seg = 24, radiali = 8) {
  if (Q === 1) { seg = Math.max(6, Math.round(seg * 0.62)); radiali = Math.max(4, radiali - 1); }
  const curva = new THREE.CatmullRomCurve3(punti.map(p => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curva, seg, r, radiali, false);
  colora(g, () => 1);
  return mesh(parent, g, mat);
}
function ellissoide(parent, mat, x, y, z, rx, ry, rz, seg = 16, rotY = 0, rotZ = 0) {
  const g = new THREE.SphereGeometry(1, seg, Math.max(5, seg * 0.55 | 0));
  g.scale(rx, ry, rz); colora(g, () => 1);
  return mesh(parent, g, mat, x, y, z, 0, rotY, rotZ);
}
const liscia = t => t * t * (3 - 2 * t);


/* ---------------- pezzi ---------------- */
function ruota(q, M) {
  const g = new THREE.Group();
  const seg = q === 2 ? 26 : q === 1 ? 12 : 8;
  const tg = new THREE.CylinderGeometry(0.35, 0.35, 0.22, seg, 1, true);
  tg.rotateX(Math.PI / 2); colora(tg, () => 0.9);
  mesh(g, tg, M.gomma);
  for (const s of (q === 0 ? [1] : [1, -1])) {
    const cg = new THREE.CircleGeometry(0.35, seg);
    colora(cg, () => 1);
    const c = mesh(g, cg, M.cerchio, 0, 0, s * 0.11);
    if (s < 0) c.rotation.y = Math.PI;
  }
  if (q === 2) { // spalla gomma in rilievo
    const sg = new THREE.TorusGeometry(0.315, 0.038, 6, 20); colora(sg, () => 0.85);
    mesh(g, sg, M.nero, 0, 0, 0.085); mesh(g, sg.clone(), M.nero, 0, 0, -0.085);
  }
  return g;
}
function lampeggiante(q, M, r = 0.10) {
  const g = new THREE.Group();
  if (q === 0) { cilindro(g, M.blu, 0, 0.06, 0, r * 0.35, r, 0.13, 6); return g; }
  cilindro(g, M.neroLucido, 0, 0.02, 0, r * 1.12, r * 1.2, 0.045, q === 1 ? 10 : 16);
  const dg = new THREE.SphereGeometry(r, q === 1 ? 8 : 12, q === 1 ? 4 : 7, 0, Math.PI * 2, 0, Math.PI * 0.62);
  colora(dg, () => 1);
  mesh(g, dg, M.blu, 0, 0.035, 0);
  if (q === 2) cilindro(g, M.cromo, 0, 0.075, 0, r * 0.34, r * 0.4, 0.07, 10);
  return g;
}
function specchio(q, M, lato) {
  const g = new THREE.Group();
  if (q === 0) { scatola(g, M.nero, 0, -0.05, lato * 0.16, 0.06, 0.32, 0.09, 0, 0, 0, () => 0.95); return g; }
  const seg = q === 2 ? 12 : 8;
  curvaTubo(g, M.nero, [[0, 0.02, 0], [0.03, 0.10, lato * 0.10], [0.03, 0.08, lato * 0.19]], 0.017, seg, 7);
  if (q === 2) curvaTubo(g, M.nero, [[0, -0.30, 0], [0.02, -0.22, lato * 0.11], [0.03, -0.14, lato * 0.19]], 0.015, seg, 7);
  // calotta sagomata a goccia, vetro arretrato e convesso
  ellissoide(g, M.nero, 0.035, -0.03, lato * 0.205, 0.045, 0.185, 0.062, seg);
  ellissoide(g, M.vetro, -0.005, -0.03, lato * 0.205, 0.020, 0.160, 0.052, seg);
  if (q === 2) {
    ellissoide(g, M.nero, 0.03, -0.29, lato * 0.195, 0.040, 0.075, 0.058, 10);
    ellissoide(g, M.vetro, -0.002, -0.29, lato * 0.195, 0.018, 0.058, 0.048, 10);
    scatola(g, M.arancioLuce, 0.045, -0.10, lato * 0.262, 0.035, 0.10, 0.012, 0, 0, 0, () => 1);
  }
  return g;
}
// porta cabina: pivot sulla cerniera anteriore, pannello verso -X locale
function portaCabina(q, M, lato) {
  const g = new THREE.Group();
  const mat = lato > 0 ? M.fiancoDx : M.fiancoSx;
  // punti in coordinate mondo x, poi traslati nel pivot x=1.48
  const puntiM = [[1.48, 0.34], [0.56, 0.34], [0.56, 2.10], [1.18, 2.10], [1.48, 1.42]];
  const bucoM = q === 0 ? [] : [[0.66, 1.34, 1.36, 2.00]];
  if (lato > 0) {
    pannello(g, mat, puntiM.map(p => [p[0] - 1.48, p[1]]),
      bucoM.map(b => [b[0] - 1.48, b[1], b[2] - 1.48, b[3]]),
      0.045, (x, y) => uvFianco(1)(x + 1.48, y), -0.045, 1);
  } else {
    // lato sinistro: pannello ruotato, x locale = -(x mondo - 1.48)
    pannello(g, mat, puntiM.map(p => [-(p[0] - 1.48), p[1]]).reverse(),
      bucoM.map(b => [-(b[2] - 1.48), b[1], -(b[0] - 1.48), b[3]]),
      0.045, (x, y) => uvFianco(-1)(-x + 1.48, y), 0.045, -1);
  }
  // vetro arretrato + guarnizione
  if (q > 0) {
  const vz = lato * -0.028;
  scatola(g, M.nero, -0.47, 1.67, vz, 0.76, 0.72, 0.02, 0, 0, 0, () => 0.8);
  scatola(g, M.vetro, -0.47, 1.67, vz + lato * 0.006, 0.70, 0.66, 0.012, 0, 0, 0, () => 1);
  // maniglia, cerniera, tasca bassa
  scatola(g, M.nero, -0.80, 1.18, lato * 0.02, 0.20, 0.045, 0.035, 0, 0, 0, () => 1);
  }
  if (q === 2) {
    scatola(g, M.nero, -0.01, 0.75, 0, 0.05, 0.12, 0.05, 0, 0, 0, () => 1);
    scatola(g, M.nero, -0.01, 1.30, 0, 0.05, 0.12, 0.05, 0, 0, 0, () => 1);
    scatola(g, M.interno, -0.47, 0.72, lato * -0.055, 0.80, 0.62, 0.03, 0, 0, 0, () => 0.92);
  }
  const sp = specchio(q, M, lato);
  sp.position.set(-0.06, 1.86, lato * 0.03); g.add(sp);
  return g;
}
function portaScorrevole(q, M) {
  const g = new THREE.Group(); // origine al centro porta, lato destro +Z
  pannello(g, M.fiancoDx,
    [[-0.60, 0.36], [0.60, 0.36], [0.60, 2.04], [-0.60, 2.04]],
    q === 0 ? [] : [[-0.48, 1.45, 0.48, 2.00]], 0.04,
    (x, y) => uvFianco(1)(x - 0.15, y), -0.02, 1);
  if (q > 0) {
    scatola(g, M.nero, 0, 1.725, -0.012, 1.02, 0.61, 0.018, 0, 0, 0, () => 0.8);
    scatola(g, M.vetro, 0, 1.725, -0.004, 0.96, 0.55, 0.012, 0, 0, 0, () => 1);
    scatola(g, M.neroLucido, 0.47, 1.16, 0.035, 0.20, 0.045, 0.035, 0, 0, 0, () => 1);
  }
  if (q === 2) scatola(g, M.interno, 0, 0.85, -0.045, 1.05, 0.85, 0.03, 0, 0, 0, () => 0.92);
  return g;
}
function battente(q, M, lato) { // lato +1 destro(+Z), -1 sinistro; pivot sulla cerniera
  const g = new THREE.Group();
  const z0 = lato * 0.82, z1 = 0; // da cerniera a centro
  const sg = lato > 0 ? -1 : 1; // segno x locale: normale sempre verso -X (fuori)
  const punti = [[0, 0.45], [sg * 0.82, 0.45], [sg * 0.82, 2.30], [0, 2.30]];
  if (sg < 0) punti.reverse();
  const uv = (u, y) => {
    const z = z0 + (z1 - z0) * (Math.abs(u) / 0.82);
    return [(z + 0.82) / 1.64, (y - 0.45) / 1.85];
  };
  const buco = [Math.min(sg * 0.12, sg * 0.70), 1.70, Math.max(sg * 0.12, sg * 0.70), 2.08];
  const p = pannello(g, M.retro, punti, q === 0 ? [] : [buco], 0.045, uv, 0, 1);
  p.rotation.y = -Math.PI / 2;
  // vetro opaco + guarnizione (coordinate locali del gruppo battente)
  const vz = lato * -0.41;
  if (q > 0) {
    scatola(g, M.nero, 0.008, 1.89, vz, 0.02, 0.44, 0.64, 0, 0, 0, () => 0.8);
    scatola(g, M.vetroOpaco, 0.014, 1.89, vz, 0.012, 0.38, 0.58, 0, 0, 0, () => 1);
    scatola(g, M.nero, -0.045, 1.12, lato * -0.74, 0.04, 0.22, 0.045, 0, 0, 0, () => 1);
  }
  if (q === 2) {
    scatola(g, M.nero, 0, 0.75, lato * -0.02, 0.05, 0.14, 0.05, 0, 0, 0, () => 1);
    scatola(g, M.nero, 0, 2.05, lato * -0.02, 0.05, 0.14, 0.05, 0, 0, 0, () => 1);
    scatola(g, M.interno, 0.045, 1.05, vz, 0.03, 1.05, 0.66, 0, 0, 0, () => 0.92);
  }
  return g;
}

/* ---------------- interno sanitario + cabina ---------------- */
function interno(q, M) {
  const g = new THREE.Group();
  if (q === 0) return g;
  // vano sanitario x[-2.65,0.45], pavimento, pareti, soffitto
  scatola(g, M.pavimento, -1.10, 0.52, 0, 3.10, 0.06, 1.86, 0, 0, 0, () => 0.85);
  scatola(g, M.interno, -1.10, 2.38, 0, 3.10, 0.05, 1.86, 0, 0, 0, () => 1);
  scatola(g, M.interno, -1.10, 1.45, -0.94, 3.10, 1.90, 0.04, 0, 0, 0, () => 0.94);
  scatola(g, M.interno, -1.10, 1.45, 0.94, 3.10, 1.90, 0.04, 0, 0, 0, () => 0.94);
  scatola(g, M.interno, 0.46, 1.45, 0, 0.05, 1.90, 1.86, 0, 0, 0, () => 0.96); // divisorio
  scatola(g, M.vetro, 0.46, 1.80, -0.35, 0.06, 0.55, 0.70, 0, 0, 0, () => 1);
  scatola(g, M.luceSoffitto, -1.10, 2.35, 0, 1.60, 0.03, 0.42, 0, 0, 0, () => 1);
  const luceVano = new THREE.PointLight(0xffd9a8, 5.5, 4.5, 1.8);
  luceVano.position.set(-1.10, 2.22, 0); g.add(luceVano);
  const luceCabina = new THREE.PointLight(0xffe2b8, 2.2, 3.0, 1.8);
  luceCabina.position.set(1.15, 2.05, 0); g.add(luceCabina);
  tubo(g, M.giallo, [-2.45, 2.22, 0.25], [0.25, 2.22, 0.25], 0.022, 10); // corrimano
  tubo(g, M.giallo, [-2.45, 2.22, 0.25], [-2.45, 2.36, 0.25], 0.018, 8);
  tubo(g, M.giallo, [0.25, 2.22, 0.25], [0.25, 2.36, 0.25], 0.018, 8);
  // armadietti parete sinistra (-Z)
  for (let i = 0; i < (q === 2 ? 3 : 1); i++) {
    const x = -2.15 + i * 0.78;
    scatola(g, M.bianco, x, 1.55, -0.80, 0.72, 1.55, 0.24, 0, 0, 0, () => 1);
    if (q === 2) { // scatole di materiale dietro il vetro
      scatola(g, M.arancio, x - 0.16, 1.80, -0.60, 0.24, 0.34, 0.10, 0, 0, 0, () => 1);
      scatola(g, M.sedile, x + 0.15, 1.86, -0.60, 0.22, 0.44, 0.10, 0, 0, 0, () => 1);
      scatola(g, M.giallo, x, 2.12, -0.60, 0.42, 0.14, 0.10, 0, 0, 0, () => 1);
    }
    scatola(g, M.vetroOpaco, x, 1.92, -0.545, 0.56, 0.62, 0.02, 0, 0, 0, () => 1);
    scatola(g, M.acciaio, x + 0.24, 1.30, -0.545, 0.16, 0.03, 0.025, 0, 0, 0, () => 1);
    if (q === 2) for (let d = 0; d < 3; d++)
      scatola(g, M.nero, x, 0.95 + d * 0.24, -0.55, 0.60, 0.015, 0.012, 0, 0, 0, () => 0.7);
  }
  // panca/armadio basso destro
  if (q === 2) {
    scatola(g, M.interno, -1.85, 0.82, 0.72, 1.45, 0.55, 0.40, 0, 0, 0, () => 0.95);
    scatola(g, M.sedile, -1.85, 1.13, 0.72, 1.45, 0.09, 0.42, 0, 0, 0, () => 0.95);
  }
  // barella gialla con ruote, centro-sinistra
  const b = new THREE.Group(); b.position.set(-1.35, 0, 0.08); g.add(b);
  scatola(b, M.materasso, 0, 1.02, 0, 1.95, 0.13, 0.58, 0, 0, 0, () => 0.97);
  scatola(b, M.materasso, 0.82, 1.14, 0, 0.42, 0.11, 0.56, 0, 0, -0.32, () => 0.97);
  scatola(b, M.giallo, 0, 0.93, 0, 2.0, 0.07, 0.54, 0, 0, 0, () => 0.95);
  for (const sx of [-0.72, 0.72]) for (const sz of [-0.22, 0.22]) {
    tubo(b, M.acciaio, [sx, 0.90, sz], [sx * 0.72, 0.62, sz], 0.025, 8);
    cilindro(b, M.nero, sx * 0.72, 0.60, sz, 0.055, 0.055, 0.04, 12, Math.PI / 2);
  }
  tubo(b, M.acciaio, [-0.52, 0.62, -0.22], [-0.52, 0.62, 0.22], 0.02, 8);
  tubo(b, M.acciaio, [0.52, 0.62, -0.22], [0.52, 0.62, 0.22], 0.02, 8);
  if (q === 2) { // cinghie + spondina
    scatola(b, M.nero, -0.35, 1.10, 0, 0.07, 0.02, 0.60, 0, 0, 0, () => 0.9);
    scatola(b, M.nero, 0.35, 1.10, 0, 0.07, 0.02, 0.60, 0, 0, 0, () => 0.9);
    tubo(b, M.acciaio, [-0.55, 1.18, 0.31], [0.45, 1.18, 0.31], 0.016, 8);
  }
  // sedile girevole, bombole verdi, monitor
  cilindro(g, M.acciaio, 0.05, 0.78, 0.55, 0.05, 0.07, 0.45, 10);
  scatola(g, M.sedile, 0.05, 1.04, 0.55, 0.48, 0.10, 0.48, 0, 0.5, 0, () => 0.95);
  scatola(g, M.sedile, -0.16, 1.38, 0.68, 0.10, 0.62, 0.46, 0, 0.5, 0.1, () => 0.95);
  for (let i = 0; i < (q === 2 ? 2 : 1); i++) {
    cilindro(g, M.verde, 0.28, 1.05, -0.72 + i * 0.24, 0.085, 0.085, 0.95, 14);
    cilindro(g, M.cromo, 0.28, 1.58, -0.72 + i * 0.24, 0.035, 0.05, 0.12, 10);
  }
  scatola(g, M.neroLucido, -0.25, 1.78, -0.52, 0.44, 0.34, 0.05, 0, 0, 0, () => 1);
  scatola(g, M.monitor, -0.25, 1.78, -0.49, 0.40, 0.30, 0.012, 0, 0, 0, () => 1);
  // cabina: cruscotto, volante, sedili
  scatola(g, M.pavimento, 1.25, 0.42, 0, 1.70, 0.06, 1.86, 0, 0, 0, () => 0.85);
  scatola(g, M.nero, 1.88, 1.18, 0, 0.42, 0.34, 1.78, 0, 0, 0, () => 0.92);
  scatola(g, M.nero, 1.72, 1.38, 0, 0.55, 0.08, 1.78, 0, 0, -0.18, () => 0.95);
  if (q === 2) {
    scatola(g, M.monitor, 1.80, 1.30, 0.05, 0.03, 0.20, 0.34, 0, 0, -0.25, () => 1);
    for (let i = 0; i < 4; i++)
      cilindro(g, M.neroLucido, 1.86, 1.28, -0.62 + i * 0.16, 0.035, 0.035, 0.03, 10, 0, 0, Math.PI / 2);
  }
  if (q === 2) {
    const vg = new THREE.TorusGeometry(0.21, 0.025, 6, 16); colora(vg, () => 0.9);
    mesh(g, vg, M.nero, 1.58, 1.28, -0.46, 0, Math.PI / 2 - 0.35, 0);
    tubo(g, M.nero, [1.78, 1.18, -0.46], [1.60, 1.27, -0.46], 0.03, 8);
  }
  for (const sz of [-0.46, 0.46]) {
    scatola(g, M.sedile, 1.02, 0.82, sz, 0.55, 0.14, 0.56, 0, 0, 0, () => 0.95);
    scatola(g, M.sedile, 0.76, 1.28, sz, 0.14, 0.85, 0.56, 0, 0, 0.10, () => 0.95);
    scatola(g, M.sedile, 0.70, 1.82, sz, 0.12, 0.24, 0.30, 0, 0, 0.10, () => 0.95);
    scatola(g, M.nero, 1.02, 0.58, sz, 0.45, 0.34, 0.45, 0, 0, 0, () => 0.85);
  }
  return g;
}

/* ---------------- ambulanza ---------------- */
function ambulanza(qualita) {
  const q = lod(qualita), M = materiali(); Q = q;
  const g = new THREE.Group(); g.name = 'ambulanza';
  const corpo = new THREE.Group(); corpo.name = 'carrozzeria'; g.add(corpo);

  // profilo laterale da SOCCORSI.md, con archi passaruota nel contorno
  const profilo = [
    [-2.71, 0.40], [-2.71, 2.32], [-2.66, 2.50], [-2.40, 2.52], [0.70, 2.52],
    [1.15, 2.38], [1.35, 2.15], [2.15, 1.32], [2.66, 1.05], [2.72, 0.75],
    [2.70, 0.35], [2.42, 0.30], [2.18, 0.30],
  ];
  const arco = (cx, punti) => { // semicerchio r=0.42 sopra la ruota
    const n = q === 2 ? 14 : q === 1 ? 9 : 5;
    for (let i = 1; i < n; i++) {
      const a = Math.PI * i / n;
      punti.push([cx + Math.cos(a) * 0.42, 0.30 + Math.sin(a) * 0.47]);
    }
    punti.push([cx - 0.42, 0.30]);
  };
  arco(1.76, profilo);
  profilo.push([-1.27, 0.30]);
  arco(-1.69, profilo);
  profilo.push([-2.55, 0.32]);

  const buchiDx = [[0.56, 0.34, 1.48, 2.10], [-0.75, 0.36, 0.45, 2.04], [-1.60, 1.45, -0.80, 2.00]];
  const buchiSx = [[0.56, 0.34, 1.48, 2.10], [-1.60, 1.45, 0.20, 2.00]];
  if (q === 0) { // leggera: fiancate intere, porte disegnate dalla texture
    pannello(corpo, M.fiancoDx, profilo, [], 0.03, uvFianco(1), 0.99, 1);
    pannello(corpo, M.fiancoSx, profilo.map(p => [-p[0], p[1]]).reverse(), [], 0.03,
      (x, y) => uvFianco(-1)(-x, y), -0.99, -1);
  } else {
    pannello(corpo, M.fiancoDx, profilo, buchiDx, 0.035, uvFianco(1), 0.99, 1);
    pannello(corpo, M.fiancoSx, profilo.map(p => [-p[0], p[1]]).reverse(),
      buchiSx.map(b => [-b[2], b[1], -b[0], b[3]]), 0.035,
      (x, y) => uvFianco(-1)(-x, y), -0.99, -1);
    // vetro banda sanitario arretrato + guarnizioni
    for (const lato of [1, -1]) {
      const x0 = lato > 0 ? -1.60 : -1.60, x1 = lato > 0 ? -0.80 : 0.20;
      scatola(corpo, M.nero, (x0 + x1) / 2, 1.725, lato * 0.975, x1 - x0 + 0.06, 0.61, 0.02, 0, 0, 0, () => 0.8);
      scatola(corpo, M.vetro, (x0 + x1) / 2, 1.725, lato * 0.982, x1 - x0, 0.55, 0.012, 0, 0, 0, () => 1);
      if (q === 2) scatola(corpo, M.nero, (x0 + x1) / 2, 1.725, lato * 0.99, 0.035, 0.55, 0.02, 0, 0, 0, () => 0.85);
    }
  }
  // bordi passaruota rialzati + interno nero profondo
  for (const cx of [1.76, -1.69]) for (const lato of [1, -1]) {
    if (q === 0) break;
    const tg = new THREE.TorusGeometry(0.435, 0.024, q === 2 ? 6 : 5, q === 2 ? 15 : 9, Math.PI);
    colora(tg, () => 0.92);
    const labbro = mesh(corpo, tg, M.nero, cx, 0.32, lato * 1.012);
    labbro.scale.y = 1.10;
    { // svasatura di lamiera attorno all'arco: dal fianco piatto al labbro
      const na = q === 2 ? 15 : 7;
      superficie(corpo, lato > 0 ? M.fiancoDx : M.fiancoSx,
        [[1.0, 0.0], [1.07, 0.020], [1.15, 0.006]].map(([k, dz]) =>
          Array.from({ length: na }, (_, j) => {
            const a = Math.PI * j / (na - 1);
            return [cx + Math.cos(a) * 0.435 * k, 0.32 + Math.sin(a) * 0.478 * k, lato * (0.995 + dz)];
          })),
        [[1.0, 0.0], [1.07, 0.020], [1.15, 0.006]].map(([k]) =>
          Array.from({ length: na }, (_, j) => {
            const a = Math.PI * j / (na - 1);
            return uvFianco(lato)(cx + Math.cos(a) * 0.435 * k, 0.32 + Math.sin(a) * 0.478 * k);
          })));
    }
    if (q > 0) {
      const ig = new THREE.CylinderGeometry(0.43, 0.43, 0.30, q === 2 ? 18 : 10, 1, true, 0, Math.PI);
      ig.rotateZ(Math.PI / 2); ig.rotateY(Math.PI / 2); colora(ig, () => 0.35);
      const im = mesh(corpo, ig, M.nero, cx, 0.32, lato * 0.87);
      im.material = M.nero;
    }
  }
  // tetto con corona, testata sopra parabrezza, cofano, muso, retro
  const W2 = 0.99;
  striscia(corpo, M.bianco,
    [[-2.66, 2.50, -W2], [-2.66, 2.545, -0.55], [-2.66, 2.56, 0], [-2.66, 2.545, 0.55], [-2.66, 2.50, W2]],
    [[0.72, 2.50, -W2], [0.72, 2.545, -0.55], [0.72, 2.56, 0], [0.72, 2.545, 0.55], [0.72, 2.50, W2]]);
  // fascia gialla che gira dietro e sopra il parabrezza (secondo baffo)
  { // testata sopra il parabrezza: superficie curva, angoli che girano sui fianchi
    const nz = q === 2 ? 15 : q === 1 ? 9 : 5;
    const banda = (mat, prof) => superficie(corpo, mat, prof.map(([px, py]) =>
      Array.from({ length: nz }, (_, j) => {
        const z = -0.97 + 1.94 * j / (nz - 1), a = Math.abs(z) / 0.97;
        return [px - 0.13 * a ** 4, py + 0.022 * (1 - a * a), z];
      })));
    banda(M.arancio, [[1.36, 2.14], [1.28, 2.25], [1.20, 2.34]]);
    if (q > 0) banda(M.bianco, [[1.20, 2.34], [1.00, 2.45], [0.72, 2.515]]);
  }
  // parabrezza con guarnizione
  if (q === 0) {
    striscia(corpo, M.vetro, [[2.15, 1.34, -0.88], [2.15, 1.34, 0.88]],
      [[1.35, 2.15, -0.90], [1.35, 2.15, 0.90]]);
  } else { // parabrezza bombato: centro avanzato, guarnizione dietro
    const zs = [-0.94, -0.72, -0.47, -0.24, 0, 0.24, 0.47, 0.72, 0.94],
      bomb = zs.map(z => 0.055 * (1 - (z / 0.94) ** 2));
    striscia(corpo, M.nero,
      zs.map((z, i) => [2.17 + bomb[i], 1.30, z]), zs.map((z, i) => [1.33 + bomb[i], 2.17, z * 0.98]));
    striscia(corpo, M.vetro,
      zs.map((z, i) => [2.15 + bomb[i], 1.34, z * 0.94]),
      zs.map((z, i) => [1.35 + bomb[i], 2.15, z * 0.96]),
      zs.map((z, i) => [i / (zs.length - 1), 0]), zs.map((z, i) => [i / (zs.length - 1), 1]));
    for (const lato of [1, -1]) // montanti A curvi che raccordano tetto e parafango
      curvaTubo(corpo, M.bianco, [[2.18, 1.28, lato * 0.94], [1.95, 1.62, lato * 0.965],
        [1.62, 1.95, lato * 0.965], [1.32, 2.18, lato * 0.94]], 0.032, q === 2 ? 10 : 6, 6);
  }
  if (q === 2) { // tergicristalli + specchio interno
    tubo(corpo, M.nero, [2.13, 1.36, -0.45], [1.86, 1.72, -0.30], 0.012, 6);
    tubo(corpo, M.nero, [2.13, 1.36, 0.45], [1.86, 1.72, 0.30], 0.012, 6);
    scatola(corpo, M.neroLucido, 1.42, 2.02, 0, 0.03, 0.11, 0.30, 0, 0, 0, () => 1);
  }
  // ===== MUSO CURVO: cofano bombato, fascia avvolgente, fari a goccia =====
  const segZ = q === 2 ? 24 : q === 1 ? 11 : 6;
  // cofano bombato: corona trasversale, bordo anteriore che arretra agli angoli
  {
    const nr = q === 2 ? 7 : q === 1 ? 5 : 3, nc = q === 2 ? 15 : q === 1 ? 9 : 6;
    const righe = [], uvs = [];
    for (let i = 0; i < nr; i++) {
      const t = i / (nr - 1), riga = [], uriga = [];
      for (let j = 0; j < nc; j++) {
        const z = -0.96 + 1.92 * j / (nc - 1), a = Math.abs(z) / 0.96;
        const xf = 2.60 - 0.21 * liscia(a) ** 1.5, yf = 1.075 - 0.045 * a * a;
        const xb = 2.15 - 0.04 * a * a, yb = 1.335 - 0.025 * a * a;
        riga.push([xf + (xb - xf) * t,
          yf + (yb - yf) * t + Math.sin(Math.PI * t) * 0.018 + 0.034 * (1 - a * a) * (0.35 + 0.65 * t), z]);
        uriga.push([(z + 0.96) / 1.92, t]);
      }
      righe.push(riga); uvs.push(uriga);
    }
    superficie(corpo, M.cofano, righe, uvs, () => 1);
    // spalle parafango: dal bordo cofano al fianco, con caduta morbida
    for (const lato of (q === 0 ? [] : [1, -1])) {
      const prof = [[2.42, 1.035], [2.32, 1.10], [2.18, 1.26], [2.13, 1.325]];
      superficie(corpo, M.bianco, prof.map(([px, py]) =>
        [0.88, 0.945, 0.985, 1.008].map(z =>
          [px - 0.05 * ((z - 0.88) / 0.128) ** 2, py - 0.055 * ((z - 0.88) / 0.128) ** 2, lato * z])),
        null, () => 0.98);
    }
  }
  // fascia anteriore avvolgente: sezioni orizzontali a superellisse
  const fascia = (mat, prof, colFn) => superficie(corpo, mat, prof.map(([py, xc, w, dep]) =>
    Array.from({ length: segZ + 1 }, (_, j) => {
      const ang = (j / segZ * 2 - 1) * 1.34;
      return [xc - dep * (1 - Math.cos(ang)), py, Math.sin(ang) * w];
    })), null, colFn);
  // paraurti avvolgente nero (fino a Y=0,76) e fascia superiore bianca
  fascia(M.nero, q === 0 ? [[0.26, 2.58, 1.0, 0.40], [0.55, 2.735, 1.04, 0.43], [0.76, 2.715, 1.02, 0.42]]
    : [[0.24, 2.56, 0.99, 0.40], [0.36, 2.67, 1.025, 0.42], [0.52, 2.73, 1.04, 0.43],
    [0.66, 2.74, 1.035, 0.43], [0.76, 2.715, 1.02, 0.42]], (x, y) => 0.68 + 0.32 * clamp(y / 0.8));
  fascia(M.bianco, q === 0 ? [[0.76, 2.715, 1.03, 0.44], [0.96, 2.67, 1.03, 0.45], [1.085, 2.575, 1.03, 0.46]]
    : [[0.76, 2.715, 1.03, 0.44], [0.86, 2.70, 1.03, 0.45], [0.96, 2.67, 1.03, 0.45],
    [1.045, 2.625, 1.03, 0.46], [1.085, 2.575, 1.03, 0.46]], () => 0.98);
  // calandra raccordata: pannello curvo arretrato, stecche che seguono la curva
  {
    const nc = q === 2 ? 13 : q === 1 ? 8 : 5;
    const puntoCal = (y, z, off = 0) => [2.722 - 0.115 * (z / 0.62) ** 2 + off, y, z];
    superficie(corpo, M.neroLucido, [0.775, 0.87, 0.965].map(y =>
      Array.from({ length: nc }, (_, j) => puntoCal(y, -0.62 + 1.24 * j / (nc - 1)))),
      null, () => 0.9);
    if (q > 0) for (const [sy, mat] of [[0.815, M.acciaio], [0.87, M.nero], [0.925, M.acciaio]])
      curvaTubo(corpo, mat, Array.from({ length: 9 }, (_, j) =>
        puntoCal(sy, -0.56 + 1.12 * j / 8, 0.014)), 0.011, q === 2 ? 16 : 9, 5);
    if (q > 0) for (const lato of [1, -1]) // luci blu in calandra, sagomate
      ellissoide(corpo, M.blu, 2.688, 0.87, lato * 0.38, 0.022, 0.034, 0.082, q === 2 ? 11 : 8);
    // presa d'aria bassa nel paraurti + stecche
    if (q > 0) superficie(corpo, M.neroLucido, [0.40, 0.50, 0.60].map(y =>
      Array.from({ length: nc }, (_, j) => {
        const z = -0.60 + 1.20 * j / (nc - 1);
        return [2.745 - 0.13 * (z / 0.60) ** 2, y, z];
      })), null, () => 0.75);
    if (q === 2) for (const sy of [0.45, 0.55])
      curvaTubo(corpo, M.nero, Array.from({ length: 9 }, (_, j) => {
        const z = -0.54 + 1.08 * j / 8;
        return [2.752 - 0.13 * (z / 0.60) ** 2, sy, z];
      }), 0.009, 14, 5);
    // targa su pannello curvo
    if (q > 0) superficie(corpo, M.bianco, [0.285, 0.40].map(y =>
      Array.from({ length: 7 }, (_, j) => {
        const z = -0.28 + 0.56 * j / 6;
        return [2.688 - 0.045 * (z / 0.28) ** 2, y, z];
      })), null, () => 0.95);
  }
  if (q > 0) for (const lato of [1, -1]) // fascia arancione sul parafango, fino al faro
    superficie(corpo, M.arancio, [0.985, 1.12, 1.255].map(y =>
      [[2.02, 1.006], [2.24, 1.004], [2.40, 0.985], [2.50, 0.94]].map(([px, pz]) =>
        [px, y - 0.10 * Math.max(0, px - 2.24), lato * pz])), null, () => 0.97);
  for (const lato of [1, -1]) {
    // fendinebbia rotondo in bezel curvo + sensori
    if (q > 0) {
      const bez = new THREE.TorusGeometry(0.068, 0.018, 6, q === 2 ? 14 : 9);
      colora(bez, () => 0.9);
      mesh(corpo, bez, M.neroLucido, 2.665, 0.47, lato * 0.70, 0, Math.PI / 2 - lato * 0.42, 0);
      ellissoide(corpo, M.faro, 2.665, 0.47, lato * 0.70, 0.035, 0.058, 0.058, q === 2 ? 11 : 8);
    }
    if (q === 2) for (const sz of [0.30, 0.82])
      ellissoide(corpo, M.neroLucido, sz < 0.5 ? 2.735 : 2.56, 0.63, lato * sz, 0.014, 0.020, 0.020, 10);
    // ===== faro a goccia che sale sul parafango =====
    const cammino = new THREE.CatmullRomCurve3([
      [2.695, 0.925, 0.40], [2.685, 0.965, 0.62], [2.595, 1.025, 0.82],
      [2.420, 1.090, 0.955], [2.230, 1.150, 1.005],
    ].map(p => new THREE.Vector3(p[0], p[1], lato * p[2])));
    const nu = q === 2 ? 11 : q === 1 ? 7 : 5, nv = q === 2 ? 5 : q === 1 ? 4 : 3;
    const patchFaro = (mat, kH, off, u0 = 0, u1 = 1, v0 = -1, v1 = 1) => {
      const righe = [];
      for (let i = 0; i < nu; i++) {
        const u = u0 + (u1 - u0) * i / (nu - 1);
        const c = cammino.getPoint(u), tg = cammino.getTangent(u);
        let nx = lato * tg.z, nz = -lato * tg.x;
        const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
        const h = 0.142 * kH * Math.pow(Math.sin(Math.PI * (0.10 + 0.80 * u)), 0.65);
        const riga = [];
        for (let j = 0; j < nv; j++) {
          const v = v0 + (v1 - v0) * j / (nv - 1);
          const conv = off + 0.030 * (1 - v * v) * Math.sin(Math.PI * clamp(u, 0.02, 0.98));
          riga.push([c.x + nx * conv, c.y + v * h, c.z + nz * conv]);
        }
        righe.push(riga);
      }
      superficie(corpo, mat, righe, null, () => 1);
    };
    if (q === 0) patchFaro(M.faro, 1.1, 0.008);
    else {
      patchFaro(M.neroLucido, 1.22, 0.002);          // conca
      patchFaro(M.neroLucido, 0.88, 0.014);          // interno scuro del faro
      patchFaro(M.lente, 1.0, 0.020);                // lente convessa
    }
    if (q > 0) { // proiettori dentro la lente
      for (const [u, r] of (q === 2 ? [[0.28, 0.047], [0.60, 0.038]] : [[0.42, 0.045]])) {
        const c = cammino.getPoint(u), tg = cammino.getTangent(u);
        let nx = lato * tg.z, nz = -lato * tg.x;
        const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
        ellissoide(corpo, M.cromo, c.x + nx * 0.030, c.y + 0.012, c.z + nz * 0.030,
          r * 0.75, r, r, q === 2 ? 12 : 9);
        ellissoide(corpo, M.vetro, c.x + nx * 0.050, c.y + 0.012, c.z + nz * 0.050,
          r * 0.40, r * 0.52, r * 0.52, 9);
      }
      // striscia luce diurna lungo il bordo superiore + freccia ambra in coda
      const puntiDrl = [];
      for (let i = 0; i <= 10; i++) {
        const u = i / 10, c = cammino.getPoint(u), tg = cammino.getTangent(u);
        let nx = lato * tg.z, nz = -lato * tg.x;
        const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
        const h = 0.142 * Math.pow(Math.sin(Math.PI * (0.10 + 0.80 * u)), 0.65);
        puntiDrl.push([c.x + nx * 0.038, c.y + h * 0.66, c.z + nz * 0.038]);
      }
      curvaTubo(corpo, M.faro, puntiDrl, 0.0085, q === 2 ? 18 : 10, 5);
      patchFaro(M.arancioLuce, 0.95, 0.026, 0.76, 1.0, -1, -0.30);
    }
  }
  // retro: cornice attorno all'apertura battenti, paraurti-gradino, luci
  if (q > 0) scatola(corpo, M.bianco, -2.70, 2.41, 0, 0.06, 0.24, 1.98, 0, 0, 0, () => 0.97);
  for (const lato of [1, -1]) {
    if (q > 0) scatola(corpo, M.bianco, -2.70, 1.38, lato * 0.905, 0.06, 1.90, 0.17, 0, 0, 0, () => 0.95);
    scatola(corpo, M.rossoLuce, -2.74, 1.28, lato * 0.905, 0.05, 0.52, 0.13, 0, 0, 0, () => 1);
    if (q > 0) {
      scatola(corpo, M.arancioLuce, -2.74, 1.62, lato * 0.905, 0.05, 0.14, 0.13, 0, 0, 0, () => 1);
      scatola(corpo, M.faro, -2.74, 0.98, lato * 0.905, 0.05, 0.12, 0.13, 0, 0, 0, () => 1);
      const lamp = lampeggiante(q, M, 0.07);
      lamp.position.set(-2.62, 2.50, lato * 0.78); corpo.add(lamp);
    }
  }
  if (q > 0) scatola(corpo, M.nero, -2.72, 0.40, 0, 0.18, 0.22, 1.92, 0, 0, 0, () => 0.8);
  if (q > 0) scatola(corpo, M.acciaio, -2.80, 0.52, 0, 0.10, 0.04, 1.20, 0, 0, 0, () => 0.9); // gradino
  // mensola lampeggianti sopra parabrezza + faro centrale
  if (q > 0) {
    scatola(corpo, M.bianco, 1.08, 2.56, 0, 0.34, 0.08, 1.55, 0, 0, -0.06, () => 0.98);
    scatola(corpo, M.nero, 1.08, 2.50, -0.55, 0.20, 0.06, 0.16, 0, 0, 0, () => 0.9);
    scatola(corpo, M.nero, 1.08, 2.50, 0.55, 0.20, 0.06, 0.16, 0, 0, 0, () => 0.9);
  }
  const l1 = lampeggiante(q, M); l1.name = 'lampeggiante_1'; l1.position.set(1.08, 2.61, -0.55); g.add(l1);
  const l2 = lampeggiante(q, M); l2.name = 'lampeggiante_2'; l2.position.set(1.08, 2.61, 0.55); g.add(l2);
  if (q > 0) cilindro(corpo, M.faro, 1.20, 2.64, 0, 0.07, 0.07, 0.06, 14, 0, 0, Math.PI / 2);
  // tre luci blu piccole per fianco in alto
  if (q > 0) for (const lato of [1, -1]) for (const x of [-2.3, -1.1, 0.1])
    scatola(corpo, M.blu, x, 2.40, lato * 1.005, 0.16, 0.06, 0.03, 0, 0, 0, () => 1);
  if (q > 0) for (const lato of [1, -1]) {
    // nervatura di fiancata in rilievo sotto i vetri e fascia paraurti laterale
    scatola(corpo, M.bianco, -1.05, 1.375, lato * 1.008, 3.25, 0.045, 0.028, 0, 0, 0, () => 0.98);
    if (q === 2) {
      scatola(corpo, M.bianco, -1.05, 0.795, lato * 1.006, 3.25, 0.05, 0.024, 0, 0, 0, () => 0.92);
      scatola(corpo, M.bianco, 1.95, 1.30, lato * 0.99, 0.85, 0.04, 0.03, 0, 0, -0.10, () => 0.95);
      // spigolo posteriore smussato e gronda del tetto
      cilindro(corpo, M.bianco, -2.68, 1.42, lato * 0.97, 0.055, 0.055, 2.0, 12);
      if (lato > 0) scatola(corpo, M.nero, -0.15, 0.33, 1.02, 1.30, 0.07, 0.10, 0, 0, 0, () => 0.8);
    }
  }
  if (q > 0) for (const lato of [1, -1]) { // spigolo tetto morbido, continuo fino al muso
    curvaTubo(corpo, M.bianco, [[-2.66, 2.46, lato * 0.965], [-1.6, 2.50, lato * 0.985],
      [0.4, 2.50, lato * 0.985], [0.95, 2.42, lato * 0.97], [1.28, 2.24, lato * 0.95]],
      0.038, q === 2 ? 18 : 10, 6);
    if (q === 2) ellissoide(corpo, M.bianco, -2.67, 2.44, lato * 0.96, 0.07, 0.09, 0.07, 10);
  }
  // rotaia scorrevole, maniglie fisse, modanatura bassa, paraspruzzi
  if (q > 0) scatola(corpo, M.nero, -1.05, 1.34, 1.005, 1.55, 0.035, 0.025, 0, 0, 0, () => 0.85);
  for (const lato of [1, -1]) {
    if (q > 0) for (const [mx, ml] of [[-2.42, 0.55], [0.02, 2.55], [2.34, 0.30]])
      scatola(corpo, M.nero, mx, 0.42, lato * 1.0, ml, 0.15, 0.03, 0, 0, 0, () => 0.75);
    if (q === 2) {
      scatola(corpo, M.nero, 1.29, 0.24, lato * 0.92, 0.035, 0.24, 0.24, 0, 0, 0, () => 0.7);
      scatola(corpo, M.nero, -2.15, 0.24, lato * 0.92, 0.035, 0.24, 0.24, 0, 0, 0, () => 0.7);
    }
  }
  // sotto: telaio, assi, serbatoio, marmitta
  if (q > 0) scatola(corpo, M.nero, -0.1, 0.30, 0, 4.6, 0.22, 1.45, 0, 0, 0, () => 0.55);
  if (q > 0) for (const cx of [1.76, -1.69])
    cilindro(corpo, M.nero, cx, 0.35, 0, 0.055, 0.055, 1.74, 10, Math.PI / 2);
  if (q > 0) {
    cilindro(corpo, M.acciaio, -0.55, 0.30, -0.62, 0.17, 0.17, 0.85, 14, 0, 0, Math.PI / 2);
    tubo(corpo, M.acciaio, [1.9, 0.28, 0.45], [-2.55, 0.30, 0.55], 0.045, 10);
    cilindro(corpo, M.acciaio, -1.15, 0.30, 0.52, 0.11, 0.11, 0.55, 12, 0, 0, Math.PI / 2);
  }
  g.add(interno(q, M));

  // ruote con pivot al centro asse (rotolano su Z)
  const posti = [['ruota_as', 1.76, -0.87], ['ruota_ad', 1.76, 0.87],
                 ['ruota_ps', -1.69, -0.87], ['ruota_pd', -1.69, 0.87]];
  for (const [nome, x, z] of posti) {
    const r = ruota(q, M); r.name = nome; r.position.set(x, 0.35, z); g.add(r);
  }
  // porte su pivot veri
  const pas = portaCabina(q, M, -1); pas.name = 'porta_as'; pas.position.set(1.48, 0, -1.0); g.add(pas);
  const pad = portaCabina(q, M, 1); pad.name = 'porta_ad'; pad.position.set(1.48, 0, 1.0); g.add(pad);
  const psc = portaScorrevole(q, M); psc.name = 'porta_scorrevole'; psc.position.set(-0.15, 0, 1.005); g.add(psc);
  const bsx = battente(q, M, -1); bsx.name = 'battente_sx'; bsx.position.set(-2.71, 0, -0.82); g.add(bsx);
  const bdx = battente(q, M, 1); bdx.name = 'battente_dx'; bdx.position.set(-2.71, 0, 0.82); g.add(bdx);
  if (q === 0) { // leggera: porte come pannelli piatti nominati, niente interno
    for (const p of [pas, pad, psc, bsx, bdx]) p.visible = true;
  }
  return g;
}

/* ================= APS — autopompa serbatoio =================
   Profilo SOCCORSI.md: 6,30 x 2,50 x 3,30; cabina doppia x +3,15..+0,55,
   cassone x +0,45..-3,15 alto 3,10; ruote r=0,48 a x=+1,95 e -1,35. */
let MATAPS = null;
function texApsFianco(lato) { // cabina+cassone in scala x[-3.15,3.20] y[0,3.10]
  return tela(2048, 1024, (g, W, H) => {
    const px = x => (lato > 0 ? (x + 3.15) / 6.35 : (3.20 - x) / 6.35) * W;
    const py = y => (1 - y / 3.10) * H;
    const rect = (x0, y0, x1, y1, col) => { g.fillStyle = col;
      g.fillRect(Math.min(px(x0), px(x1)), py(y1), Math.abs(px(x1) - px(x0)), py(y0) - py(y1)); };
    const testo = (t, x, y, s, col) => { g.fillStyle = col;
      g.font = `bold ${s}px Arial, Helvetica, sans-serif`; g.textAlign = 'center';
      g.textBaseline = 'middle'; g.fillText(t, px(x), py(y)); };
    g.fillStyle = '#C8102E'; g.fillRect(0, 0, W, H);
    const gr = g.createLinearGradient(0, 0, 0, H); // bombatura + luce
    gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(0.35, 'rgba(255,255,255,0)');
    gr.addColorStop(0.75, 'rgba(60,0,8,0.14)'); gr.addColorStop(1, 'rgba(40,0,5,0.34)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // striscia alta cassone con scritta
    rect(-3.15, 2.72, 0.45, 3.10, '#a50d26');
    testo('VIGILI DEL FUOCO', -1.35, 2.91, 92, '#ffffff');
    rect(-3.15, 2.68, 0.45, 2.72, '#f2f0ea');
    // filetto bianco rifrangente Y=1,15 su cabina e montanti cassone
    rect(-3.15, 1.11, 3.05, 1.19, '#f5f3ec');
    rect(-3.15, 1.19, 3.05, 1.215, 'rgba(255,255,255,0.55)');
    // fascia bassa scura / gradini
    rect(-3.15, 0.40, 0.45, 0.62, '#7d0a1f');
    rect(0.55, 0.40, 3.10, 0.60, '#8d0b22');
    // linee porta cabina + finestrini disegnati (leggera)
    g.strokeStyle = 'rgba(35,5,8,0.65)'; g.lineWidth = 4;
    const cornice = (x0, y0, x1, y1) => g.strokeRect(Math.min(px(x0), px(x1)), py(y1),
      Math.abs(px(x1) - px(x0)), py(y0) - py(y1));
    cornice(1.72, 0.62, 2.92, 2.68); cornice(0.68, 0.62, 1.62, 2.68);
    const vetro = (x0, y0, x1, y1) => { const v = g.createLinearGradient(px(x0), py(y1), px(x1), py(y0));
      v.addColorStop(0, '#63798c'); v.addColorStop(0.4, '#2b3844'); v.addColorStop(1, '#1c262f');
      g.fillStyle = v; g.fillRect(Math.min(px(x0), px(x1)), py(y1),
        Math.abs(px(x1) - px(x0)), py(y0) - py(y1));
      g.fillStyle = 'rgba(220,238,248,0.30)'; g.beginPath();
      g.moveTo(px(x0 + (x1 - x0) * 0.15), py(y1)); g.lineTo(px(x0 + (x1 - x0) * 0.45), py(y1));
      g.lineTo(px(x0 + (x1 - x0) * 0.18), py(y0)); g.lineTo(px(x0), py(y0)); g.closePath(); g.fill(); };
    vetro(1.86, 1.82, 2.82, 2.60); vetro(0.80, 1.82, 1.50, 2.60);
    // 115 sulla porta posteriore con cornetta
    testo('115', 1.15, 1.42, 104, '#ffffff');
    g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.arc(px(1.42), py(1.42), 22, 0.6, 2.4); g.stroke();
    // giunti pannelli cassone e cabina
    g.strokeStyle = 'rgba(45,4,10,0.5)'; g.lineWidth = 3;
    for (const x of [-3.02, -2.08, -1.82, -0.88, -0.62, 0.32, 0.55])
      { g.beginPath(); g.moveTo(px(x), py(0.62)); g.lineTo(px(x), py(2.72)); g.stroke(); }
    // AO sotto striscia alta e filetto
    for (const y of [2.68, 1.11]) { const a = g.createLinearGradient(0, py(y), 0, py(y - 0.16));
      a.addColorStop(0, 'rgba(40,2,6,0.35)'); a.addColorStop(1, 'rgba(40,2,6,0)');
      g.fillStyle = a; g.fillRect(0, py(y), W, py(y - 0.16) - py(y)); }
    sporco(g, W, H, lato > 0 ? 71 : 72, true);
  });
}
function texApsFronte() {
  return tela(1024, 512, (g, W, H) => {
    g.fillStyle = '#C8102E'; g.fillRect(0, 0, W, H);
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, 'rgba(255,255,255,0.20)'); gr.addColorStop(1, 'rgba(40,0,5,0.30)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff'; g.font = 'bold 86px Arial'; g.textAlign = 'center';
    g.textBaseline = 'middle'; g.fillText('VIGILI DEL FUOCO', W / 2, H * 0.42);
    g.fillStyle = '#f5f3ec'; g.fillRect(0, H * 0.72, W, 14);
    sporco(g, W, H, 73, false);
  });
}
function texApsRetro() { // sinistra canvas = destra mezzo, come chi guarda da dietro
  return tela(1024, 1024, (g, W, H) => {
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, W, H);
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, 'rgba(255,255,255,0.15)'); gr.addColorStop(1, 'rgba(70,60,50,0.25)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#C8102E'; g.fillRect(0, 0, W, 120);
    g.fillStyle = '#fff'; g.font = 'bold 62px Arial'; g.textAlign = 'center';
    g.textBaseline = 'middle'; g.fillText('VIGILI DEL FUOCO', W * 0.44, 62);
    g.fillStyle = '#C8102E'; g.font = 'bold 150px Arial'; g.fillText('115', W * 0.24, 240);
    // filetto tricolore
    g.fillStyle = '#1e8a4c'; g.fillRect(0, 330, W / 3, 18);
    g.fillStyle = '#fff'; g.fillRect(W / 3, 330, W / 3, 18);
    g.fillStyle = '#C8102E'; g.fillRect(2 * W / 3, 330, W / 3, 18);
    // bande oblique rosse/bianche in basso
    g.save(); g.beginPath(); g.rect(0, H - 210, W, 210); g.clip();
    for (let i = -4; i < 12; i++) { g.fillStyle = i % 2 ? '#f4f1ea' : '#C8102E';
      g.beginPath(); g.moveTo(i * 130, H); g.lineTo(i * 130 + 130, H);
      g.lineTo(i * 130 + 340, H - 210); g.lineTo(i * 130 + 210, H - 210); g.closePath(); g.fill(); }
    g.restore();
    sporco(g, W, H, 74, true);
  });
}
function texSerranda(indice) { // alluminio a stecche + grande V rossa/bianca
  return tela(512, 1024, (g, W, H) => {
    g.fillStyle = '#b9bec2'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 26) { // stecche 4 cm in scala
      const gr = g.createLinearGradient(0, y, 0, y + 26);
      gr.addColorStop(0, '#d7dbde'); gr.addColorStop(0.55, '#a9afb4'); gr.addColorStop(1, '#7e858b');
      g.fillStyle = gr; g.fillRect(0, y, W, 26);
      g.fillStyle = 'rgba(40,44,48,0.55)'; g.fillRect(0, y + 24, W, 2);
    }
    // V: un segno unico sulle tre serrande (indice 0,1,2 da dietro a davanti)
    const cx = (1 - indice) * W; // centro V sulla serranda centrale
    g.lineCap = 'butt';
    for (const [col, lw, dy] of [['#ffffff', 118, 0], ['#C8102E', 82, 0]]) {
      g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
      g.moveTo(cx - W * 1.25, H * 0.28 + dy); g.lineTo(cx, H * 0.74 + dy);
      g.lineTo(cx + W * 1.25, H * 0.28 + dy); g.stroke();
    }
    // colature sotto le stecche + sporco basso
    sporco(g, W, H, 80 + indice, true);
  });
}
function materialiAps() {
  if (MATAPS) return MATAPS;
  const M = materiali();
  const std = o => new THREE.MeshStandardMaterial(o);
  const vernice = o => new THREE.MeshPhysicalMaterial({ roughness: 0.30, metalness: 0.06,
    clearcoat: 0.65, clearcoatRoughness: 0.28, vertexColors: true,
    side: THREE.DoubleSide, ...o });
  MATAPS = { ...M,
    fiancoDx: vernice({ map: texApsFianco(1) }),
    fiancoSx: vernice({ map: texApsFianco(-1) }),
    fronte: vernice({ map: texApsFronte() }),
    retroAps: vernice({ map: texApsRetro() }),
    rosso: vernice({ map: texSemplice('#C8102E', 75) }),
    biancoAps: vernice({ map: texSemplice('#f2f0ea', 76) }),
    alluminio: std({ map: texSemplice('#b9bec2', 77), roughness: 0.42, metalness: 0.75,
      vertexColors: true }),
    serrande: [0, 1, 2].map(i => std({ map: texSerranda(i), roughness: 0.45,
      metalness: 0.55, vertexColors: true })),
    legno: std({ map: texSemplice('#9a6b3f', 78), roughness: 0.85, vertexColors: true }),
    vano: std({ map: texSemplice('#3a3f44', 79), roughness: 0.9, vertexColors: true,
      side: THREE.DoubleSide }),
    cerchioBianco: std({ map: texSemplice('#eceae4', 82), roughness: 0.45,
      metalness: 0.3, vertexColors: true }),
  };
  return MATAPS;
}
const uvAps = lato => (x, y) => [lato > 0 ? (x + 3.15) / 6.35 : (3.20 - x) / 6.35, y / 3.10];
function ruotaAps(q, M, gemellata) {
  const g = new THREE.Group();
  const seg = q === 2 ? 22 : q === 1 ? 10 : 8;
  const larg = gemellata ? 0.56 : 0.34;
  const tg = new THREE.CylinderGeometry(0.48, 0.48, larg, seg, 1, true);
  tg.rotateX(Math.PI / 2); colora(tg, () => 0.9); mesh(g, tg, M.gomma);
  if (q > 0 && gemellata) { const solco = new THREE.TorusGeometry(0.478, 0.018, 5, seg);
    colora(solco, () => 0.6); mesh(g, solco, M.nero); }
  for (const s of (q === 0 ? [1] : [1, -1])) {
    const cg = new THREE.CircleGeometry(0.48, seg); colora(cg, () => 0.92);
    const c = mesh(g, cg, M.nero, 0, 0, s * larg / 2);
    if (s < 0) c.rotation.y = Math.PI;
    if (q > 0) { const rg = new THREE.CircleGeometry(0.27, seg); colora(rg, () => 1);
      const r = mesh(g, rg, M.cerchioBianco, 0, 0, s * (larg / 2 + 0.004));
      if (s < 0) r.rotation.y = Math.PI; }
    if (q > 0) { // mozzo sporgente + bulloni
      cilindro(g, M.cerchioBianco, 0, 0, s * (larg / 2 + 0.035), 0.13, 0.15, 0.09,
        q === 2 ? 10 : 7, Math.PI / 2);
      if (q === 2) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2;
        cilindro(g, M.acciaio, Math.cos(a) * 0.21, Math.sin(a) * 0.21,
          s * (larg / 2 + 0.02), 0.028, 0.028, 0.045, 5, Math.PI / 2); }
      if (q === 2) { const anello = new THREE.TorusGeometry(0.30, 0.022, 4, 16);
      colora(anello, () => 0.85); mesh(g, anello, M.acciaio, 0, 0, s * (larg / 2 + 0.005)); }
    }
  }
  if (q === 2) for (const s of [1, -1]) {
    const sg = new THREE.TorusGeometry(0.425, 0.055, 5, 16); colora(sg, () => 0.85);
    mesh(g, sg, M.nero, 0, 0, s * (larg / 2 - 0.045));
  }
  return g;
}
// serranda avvolgibile: stecche orizzontali vere, apri(t) le arrotola in alto
function serranda(q, M, indice, larg, alt) {
  const g = new THREE.Group();
  if (q === 0) { // leggera: pannello unico con texture
    const geo = new THREE.PlaneGeometry(larg, alt); colora(geo, () => 1);
    mesh(g, geo, M.serrande[indice], 0, alt / 2, 0);
    g.userData.apri = () => {};
    return g;
  }
  const n = q === 2 ? 18 : 5, hs = alt / n, stecche = [];
  for (let i = 0; i < n; i++) {
    const geo = new THREE.BoxGeometry(larg, hs * 0.96, 0.032);
    // UV: fetta di texture della serranda corrispondente alla stecca
    const uv = geo.getAttribute('uv');
    for (let j = 0; j < uv.count; j++)
      uv.setY(j, (i + uv.getY(j)) / n);
    colora(geo, () => 0.94 + 0.06 * (i / n));
    const s = mesh(g, geo, M.serrande[indice], 0, hs * (i + 0.5), 0);
    stecche.push(s);
  }
  // maniglia a barra in basso + guide laterali
  const man = tubo(g, M.acciaio, [-larg * 0.32, 0.10, 0.055], [larg * 0.32, 0.10, 0.055],
    0.018, q === 2 ? 10 : 6);
  stecche[0].attach ? null : null;
  for (const s of [1, -1])
    scatola(g, M.alluminio, s * (larg / 2 + 0.015), alt / 2, 0, 0.035, alt, 0.06,
      0, 0, 0, () => 0.9);
  g.userData.apri = t => { // t 0 chiusa, 1 aperta: arrotola su tamburo r=0,16 in alto
    const salita = t * (alt - 0.12), R = 0.16;
    stecche.forEach((s, i) => {
      const y0 = hs * (i + 0.5) + salita;
      if (y0 <= alt) { s.position.set(0, y0, 0); s.rotation.x = 0; }
      else { const d = y0 - alt, a = Math.min(d / R, Math.PI * 1.15);
        s.position.set(0, alt + Math.sin(a) * R, -(1 - Math.cos(a)) * R - 0.02);
        s.rotation.x = a; }
    });
    man.position.y = 0.10 + Math.min(salita, alt - 0.18);
    man.visible = t < 0.92;
  };
  return g;
}
function portaAps(q, M, lato, x0, x1, arco) {
  // pivot sulla cerniera anteriore x1, pannello verso -X; arco=taglio passaruota
  const g = new THREE.Group();
  const mat = lato > 0 ? M.fiancoDx : M.fiancoSx;
  let punti = [[x1, 0.62], [x0, 0.62], [x0, 2.68], [x1, 2.68]];
  if (arco && q > 0) { // bordo basso che segue il passaruota anteriore
    punti = [[x1, 0.95]];
    const n = q === 2 ? 9 : 5;
    for (let i = 0; i <= n; i++) { const a = Math.PI * (0.18 + 0.64 * i / n);
      punti.push([1.95 + Math.cos(a) * 0.60, 0.48 + Math.sin(a) * 0.60]); }
    punti.push([x0, 0.62], [x0, 2.68], [x1, 2.68]);
  }
  const buco = q === 0 ? [] : [[x0 + 0.12, 1.82, x1 - 0.10, 2.60]];
  const loc = punti.map(p => [p[0] - x1, p[1]]);
  const buchiLoc = buco.map(b => [b[0] - x1, b[1], b[2] - x1, b[3]]);
  if (lato > 0) pannello(g, mat, loc, buchiLoc, 0.035, (x, y) => uvAps(1)(x + x1, y), 0, 1);
  else pannello(g, mat, loc.map(p => [-p[0], p[1]]).reverse(),
    buchiLoc.map(b => [-b[2], b[1], -b[0], b[3]]), 0.035,
    (x, y) => uvAps(-1)(-x + x1, y), 0, -1);
  if (q > 0) { // vetro arretrato + guarnizione + maniglia + cerniere
    const cx = (x0 + x1) / 2 - x1, wl = (x1 - x0) - 0.22;
    scatola(g, M.nero, cx, 2.21, -lato * 0.012, wl + 0.05, 0.83, 0.02, 0, 0, 0, () => 0.8);
    scatola(g, M.vetro, cx, 2.21, -lato * 0.004, wl, 0.78, 0.012, 0, 0, 0, () => 1);
    scatola(g, M.neroLucido, x0 - x1 + 0.16, 1.68, lato * 0.035, 0.20, 0.035, 0.03,
      0, 0, 0, () => 1);
    for (const hy of [0.95, 2.45])
      scatola(g, M.acciaio, -0.01, hy, lato * 0.01, 0.05, 0.14, 0.04, 0, 0, 0, () => 0.9);
  }
  return g;
}
function internoVano(q, M, indice) { // dietro la serranda, profondità verso -Z locale
  const g = new THREE.Group();
  scatola(g, M.vano, 0, 0.85, -0.30, 0.94, 1.70, 0.04, 0, 0, 0, () => 0.75); // fondo
  scatola(g, M.vano, 0, 0.03, -0.16, 0.94, 0.05, 0.34, 0, 0, 0, () => 0.8); // pavimento
  scatola(g, M.alluminio, 0, 0.92, -0.17, 0.92, 0.035, 0.32, 0, 0, 0, () => 0.9); // ripiano
  if (q === 1) { // media: solo manichette arrotolate
    for (const [x, y] of [[0, 0.85]]) {
      const t = new THREE.TorusGeometry(0.17, 0.075, 6, 14); colora(t, () => 0.95);
      mesh(g, t, M.biancoAps, x, y, -0.16);
    }
    return g;
  }
  if (indice === 0) { // manichette + naspo rosso
    for (const [x, y, r] of [[-0.25, 0.34, 0.19], [0.25, 0.34, 0.19], [-0.25, 1.24, 0.16]]) {
      const t = new THREE.TorusGeometry(r, 0.082, 6, 14); colora(t, () => 0.95);
      mesh(g, t, M.biancoAps, x, y, -0.16);
      cilindro(g, M.acciaio, x, y, -0.16, 0.045, 0.045, 0.10, 10, Math.PI / 2);
    }
    cilindro(g, M.rosso, 0.26, 1.24, -0.16, 0.20, 0.20, 0.07, 13, Math.PI / 2);
    cilindro(g, M.nero, 0.26, 1.24, -0.11, 0.06, 0.06, 0.05, 10, Math.PI / 2);
  } else if (indice === 1) { // respiratori gialli + estintori
    for (let i = 0; i < 3; i++) {
      cilindro(g, M.giallo, -0.30 + i * 0.30, 1.22, -0.17, 0.085, 0.085, 0.52, 12);
      scatola(g, M.nero, -0.30 + i * 0.30, 1.56, -0.17, 0.20, 0.16, 0.14, 0, 0, 0, () => 0.9);
    }
    for (let i = 0; i < 2; i++) {
      cilindro(g, M.rosso, -0.22 + i * 0.44, 0.34, -0.16, 0.085, 0.085, 0.52, 12);
      tubo(g, M.nero, [-0.22 + i * 0.44, 0.62, -0.16], [-0.14 + i * 0.44, 0.72, -0.10], 0.016, 6);
    }
  } else { // motosega, cesoie, coni
    scatola(g, M.arancio, -0.18, 0.28, -0.17, 0.42, 0.24, 0.20, 0, 0, 0, () => 0.95);
    scatola(g, M.acciaio, 0.28, 0.24, -0.17, 0.48, 0.09, 0.035, 0, 0, -0.06, () => 0.9);
    tubo(g, M.giallo, [-0.30, 1.10, -0.14], [0.05, 1.38, -0.14], 0.028, 8);
    tubo(g, M.giallo, [-0.30, 1.38, -0.14], [0.05, 1.10, -0.14], 0.028, 8);
    scatola(g, M.acciaio, 0.20, 1.24, -0.14, 0.30, 0.10, 0.06, 0, 0, 0.5, () => 0.9);
    for (let i = 0; i < 2; i++) {
      cilindro(g, M.arancio, 0.28, 0.62 + i * 0.0, -0.16, 0.03, 0.13, 0.42, 12);
      if (i === 0) cilindro(g, M.biancoAps, 0.28, 0.62, -0.16, 0.085, 0.105, 0.10, 12);
    }
  }
  return g;
}
function aps(qualita) {
  const q = lod(qualita), M = materialiAps(); Q = q === 2 ? 1 : q;
  const g = new THREE.Group(); g.name = 'aps';
  const corpo = new THREE.Group(); corpo.name = 'carrozzeria'; g.add(corpo);
  const arcoPunti = (cx, base, r, n) => Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI * i / n; return [cx + Math.cos(a) * r, base + Math.sin(a) * r]; });

  /* ----- cabina doppia ----- */
  const profCab = [[0.55, 0.45], [0.55, 2.88], [2.78, 2.90], [3.02, 2.65], [3.17, 1.60],
    [3.20, 1.15], [3.15, 0.45], [2.55, 0.45],
    ...arcoPunti(1.95, 0.45, 0.57, q === 2 ? 12 : q === 1 ? 8 : 4).slice(1, -1),
    [1.38, 0.45]];
  const buchiCab = q === 0 ? [] : [[1.72, 0.62, 2.92, 2.68], [0.68, 0.62, 1.62, 2.68]];
  for (const lato of [1, -1]) {
    if (lato > 0) pannello(corpo, M.fiancoDx, profCab, buchiCab, 0.04, uvAps(1), 1.14, 1);
    else pannello(corpo, M.fiancoSx, profCab.map(p => [-p[0], p[1]]).reverse(),
      buchiCab.map(b => [-b[2], b[1], -b[0], b[3]]), 0.04,
      (x, y) => uvAps(-1)(-x, y), -1.14, -1);
  }
  // tetto cabina bombato + retro cabina
  striscia(corpo, M.rosso,
    [[0.55, 2.90, -1.14], [0.55, 2.96, -0.6], [0.55, 2.98, 0], [0.55, 2.96, 0.6], [0.55, 2.90, 1.14]],
    [[2.82, 2.88, -1.14], [2.82, 2.94, -0.6], [2.82, 2.96, 0], [2.82, 2.94, 0.6], [2.82, 2.88, 1.14]]);
  if (q > 0) scatola(corpo, M.rosso, 0.56, 1.70, 0, 0.05, 2.45, 2.26, 0, 0, 0, () => 0.92);
  // parabrezza bombato + guarnizione + montanti
  {
    const nz = q === 2 ? 13 : q === 1 ? 9 : 5;
    const fila = (x, y, w) => Array.from({ length: nz }, (_, j) => {
      const z = -w + 2 * w * j / (nz - 1);
      return [x + 0.06 * (1 - (z / w) ** 2), y, z]; });
    superficie(corpo, M.nero, [fila(3.16, 1.62, 1.10), fila(3.04, 2.66, 1.06)]);
    superficie(corpo, M.vetro, [fila(3.175, 1.68, 1.03), fila(3.055, 2.60, 1.00)],
      [fila(0, 0, 1).map((_, j) => [j / (nz - 1), 0]), fila(0, 0, 1).map((_, j) => [j / (nz - 1), 1])]);
    if (q > 0) scatola(corpo, M.nero, 3.10, 2.14, 0, 0.04, 0.98, 0.045, 0, 0, 0.12, () => 0.85);
    if (q === 2) for (const lato of [1, -1])
      tubo(corpo, M.nero, [3.17, 1.70, lato * 0.48], [3.10, 2.18, lato * 0.34], 0.012, 6);
  }
  // fascia sotto parabrezza con scritta + calandra a feritoie + luci blu
  if (q > 0) {
    const nz = q === 2 ? 13 : 9;
    superficie(corpo, M.fronte, [1.28, 1.60].map(y =>
      Array.from({ length: nz }, (_, j) => { const z = -1.08 + 2.16 * j / (nz - 1);
        return [3.205 - 0.10 * (Math.abs(z) / 1.08) ** 3, y, z]; })),
      [Array.from({ length: nz }, (_, j) => [1 - j / (nz - 1), 0.30]),
       Array.from({ length: nz }, (_, j) => [1 - j / (nz - 1), 0.95])]);
    superficie(corpo, M.neroLucido, [0.82, 1.26].map(y =>
      Array.from({ length: nz }, (_, j) => { const z = -0.78 + 1.56 * j / (nz - 1);
        return [3.21 - 0.07 * (z / 0.78) ** 2, y, z]; })), null, () => 0.9);
    for (const sy of (q === 2 ? [0.92, 1.04, 1.16] : [1.04]))
      curvaTubo(corpo, M.acciaio, Array.from({ length: 9 }, (_, j) => {
        const z = -0.70 + 1.40 * j / 8; return [3.225 - 0.07 * (z / 0.78) ** 2, sy, z]; }),
        0.013, q === 2 ? 14 : 8, 5);
    for (const lato of [1, -1]) {
      ellissoide(corpo, M.blu, 3.20, 1.04, lato * 0.45, 0.025, 0.045, 0.10, q === 2 ? 11 : 8);
      scatola(corpo, M.rosso, 3.13, 1.04, lato * 0.97, 0.16, 0.52, 0.34, 0, 0, 0, () => 0.95);
    }
  }
  // paraurti bianco avvolgente con fari dentro + verricello rosso
  {
    const segZ = q === 2 ? 22 : q === 1 ? 11 : 6;
    superficie(corpo, M.biancoAps,
      (q === 0 ? [[0.34, 3.12, 1.16, 0.34], [0.80, 3.20, 1.20, 0.38]]
        : [[0.32, 3.10, 1.14, 0.34], [0.48, 3.20, 1.19, 0.37], [0.66, 3.23, 1.21, 0.38],
           [0.80, 3.20, 1.20, 0.38]]).map(([py, xc, w, dep]) =>
        Array.from({ length: segZ + 1 }, (_, j) => {
          const a = (j / segZ * 2 - 1) * 1.32;
          return [xc - dep * (1 - Math.cos(a)), py, Math.sin(a) * w]; })),
      null, (x, y) => 0.78 + 0.22 * clamp(y / 0.85));
    for (const lato of [1, -1]) { // faro in conca nel paraurti
      if (q === 0) scatola(corpo, M.faro, 3.18, 0.63, lato * 0.88, 0.06, 0.20, 0.34, 0, 0, 0, () => 1);
      else {
      ellissoide(corpo, M.neroLucido, 3.16, 0.63, lato * 0.88, 0.07, 0.13, 0.20, q === 2 ? 11 : 8);
      ellissoide(corpo, M.cromo, 3.19, 0.63, lato * 0.88, 0.06, 0.105, 0.17, q === 2 ? 11 : 8);
      ellissoide(corpo, M.lente, 3.23, 0.63, lato * 0.88, 0.045, 0.11, 0.175, q === 2 ? 11 : 8);
      }
      if (q > 0) ellissoide(corpo, M.arancioLuce, 3.14, 0.63, lato * 1.10, 0.05, 0.09, 0.06, 9);
    }
    if (q > 0) { // verricello
      scatola(corpo, M.nero, 3.16, 0.47, 0, 0.14, 0.24, 0.52, 0, 0, 0, () => 0.85);
      cilindro(corpo, M.rosso, 3.19, 0.47, 0, 0.085, 0.085, 0.34, q === 2 ? 14 : 9, Math.PI / 2);
      tubo(corpo, M.acciaio, [3.22, 0.47, -0.17], [3.22, 0.47, 0.17], 0.02, 6);
    }
  }
  // passaruota anteriori bianchi + interni neri archi
  for (const [cx, mat, z] of [[1.95, M.biancoAps, 1.17], [-1.35, M.nero, 1.24]])
    for (const lato of [1, -1]) {
      if (q === 0) break;
      const tg = new THREE.TorusGeometry(0.575, 0.035, 5, q === 2 ? 14 : 8, Math.PI);
      colora(tg, () => 0.95);
      mesh(corpo, tg, mat, cx, 0.46, lato * z);
      if (q === 2) { const ig = new THREE.CylinderGeometry(0.56, 0.56, 0.34, 14, 1, true, 0, Math.PI);
        ig.rotateZ(Math.PI / 2); ig.rotateY(Math.PI / 2); colora(ig, () => 0.35);
        mesh(corpo, ig, M.nero, cx, 0.46, lato * (z - 0.16)); }
    }
  // gradini sotto porte + specchi doppi su bracci
  if (q > 0) for (const lato of [1, -1]) {
    for (const [gx, gw] of [[2.68, 0.48], [1.15, 0.80]]) {
      scatola(corpo, M.alluminio, gx, 0.52, lato * 1.19, gw, 0.045, 0.18, 0, 0, 0, () => 0.9);
      if (q === 2) scatola(corpo, M.alluminio, gx, 0.30, lato * 1.16, gw * 0.85, 0.04, 0.18,
        0, 0, 0, () => 0.85);
    }
    const sp = specchio(q, M, lato); sp.position.set(2.95, 2.30, lato * 1.16); corpo.add(sp);
    if (q === 2) { const sp2 = specchio(1, M, lato);
      sp2.scale.setScalar(0.72); sp2.position.set(2.90, 1.78, lato * 1.16); corpo.add(sp2); }
  }
  // lampeggianti tetto cabina + trombe cromate + faro
  const l1 = lampeggiante(Math.min(q, 1), M, 0.13); l1.name = 'lampeggiante_1';
  l1.position.set(2.55, 2.97, -0.78); g.add(l1);
  const l2 = lampeggiante(Math.min(q, 1), M, 0.13); l2.name = 'lampeggiante_2';
  l2.position.set(2.55, 2.97, 0.78); g.add(l2);
  if (q > 0) {
    for (const lato of [1, -1]) {
      cilindro(corpo, M.cromo, 2.30, 3.02, lato * 0.30, 0.035, 0.075, 0.42,
        q === 2 ? 12 : 8, 0, 0, Math.PI / 2 + 0.06);
    }
    cilindro(corpo, M.faro, 2.62, 3.04, 0, 0.085, 0.095, 0.09, 14, 0, 0, Math.PI / 2);
    scatola(corpo, M.nero, 2.55, 2.94, 0, 0.30, 0.05, 1.75, 0, 0, 0, () => 0.9);
  }
  // interno cabina: cruscotto, volante, 5 sedili
  if (q > 0) {
    scatola(corpo, M.nero, 2.78, 1.55, 0, 0.34, 0.30, 2.05, 0, 0, 0, () => 0.85);
    const vol = new THREE.TorusGeometry(0.21, 0.025, 6, q === 2 ? 16 : 10);
    colora(vol, () => 0.9); mesh(corpo, vol, M.nero, 2.52, 1.62, -0.58, 0, 0, 0.5);
    for (const [sx, sz] of (q === 2 ? [[2.25, -0.58], [2.25, 0.58], [1.05, -0.62], [1.05, 0], [1.05, 0.62]]
        : [])) {
      scatola(corpo, M.sedile, sx, 1.02, sz, 0.52, 0.14, 0.52, 0, 0, 0, () => 0.95);
      scatola(corpo, M.sedile, sx - 0.26, 1.42, sz, 0.13, 0.72, 0.52, 0, 0, 0.10, () => 0.95);
      if (q === 2) scatola(corpo, M.nero, sx - 0.30, 1.86, sz, 0.10, 0.18, 0.30, 0, 0, 0.1, () => 0.9);
    }
    scatola(corpo, M.pavimento, 1.75, 0.66, 0, 2.30, 0.06, 2.20, 0, 0, 0, () => 0.8);
  }

  /* ----- cassone ----- */
  const profCas = [[-3.15, 0.55], [-3.15, 3.10], [0.45, 3.10], [0.45, 0.55], [-0.78, 0.55],
    ...arcoPunti(-1.35, 0.55, 0.57, q === 2 ? 12 : q === 1 ? 8 : 4).slice(1, -1),
    [-1.92, 0.55]];
  const aperture = [[-3.02, 1.05, -2.08, 2.68], [-1.82, 1.05, -0.88, 2.68],
    [-0.62, 1.05, 0.32, 2.68]];
  for (const lato of [1, -1]) {
    if (lato > 0) pannello(corpo, M.fiancoDx, profCas, q === 0 ? [] : aperture,
      0.045, uvAps(1), 1.205, 1);
    else pannello(corpo, M.fiancoSx, profCas.map(p => [-p[0], p[1]]).reverse(),
      q === 0 ? [] : aperture.map(b => [-b[2], b[1], -b[0], b[3]]), 0.045,
      (x, y) => uvAps(-1)(-x, y), -1.205, -1);
  }
  // tetto cassone + fronte cassone + spigoli
  striscia(corpo, M.rosso,
    [[-3.15, 3.10, -1.22], [-3.15, 3.15, -0.6], [-3.15, 3.16, 0], [-3.15, 3.15, 0.6], [-3.15, 3.10, 1.22]],
    [[0.45, 3.10, -1.22], [0.45, 3.15, -0.6], [0.45, 3.16, 0], [0.45, 3.15, 0.6], [0.45, 3.10, 1.22]]);
  if (q > 0) {
    scatola(corpo, M.rosso, 0.44, 1.85, 0, 0.05, 2.55, 2.44, 0, 0, 0, () => 0.92);
    for (const lato of [1, -1])
      cilindro(corpo, M.rosso, -3.12, 1.85, lato * 1.20, 0.06, 0.06, 2.55, 10);
    // gradino posteriore + paraurti basso
    scatola(corpo, M.alluminio, -3.20, 0.62, 0, 0.12, 0.05, 1.90, 0, 0, 0, () => 0.9);
    scatola(corpo, M.nero, -3.18, 0.42, 0, 0.12, 0.28, 2.30, 0, 0, 0, () => 0.8);
  }
  // retro: pannello bianco, serranda pompa, scaletta, luci
  {
    const geo = new THREE.PlaneGeometry(2.44, 2.52); colora(geo, () => 1);
    const uv = geo.getAttribute('uv');
    const retro = mesh(corpo, geo, M.retroAps, -3.16, 1.83, 0, 0, -Math.PI / 2);
    retro.castShadow = true;
    if (q > 0) {
      const pompa = serranda(q, M, 1, 0.86, 1.30); pompa.name = 'serranda_pompa';
      pompa.position.set(-3.20, 0.78, 0.18); pompa.rotation.y = -Math.PI / 2; g.add(pompa);
      // pannello comandi pompa accanto
      scatola(corpo, M.alluminio, -3.19, 1.55, -0.52, 0.05, 0.85, 0.42, 0, 0, 0, () => 0.95);
      if (q === 2) for (let i = 0; i < 4; i++)
        cilindro(corpo, i % 2 ? M.rosso : M.cromo, -3.23, 1.82 - i * 0.18, -0.52,
          0.045, 0.045, 0.04, 10, 0, 0, Math.PI / 2);
      // scaletta rossa a sinistra (lato -Z visto da dietro = +Z canvas)
      for (const dz of [-0.16, 0.16])
        tubo(corpo, M.rosso, [-3.24, 0.70, 0.88 + dz], [-3.24, 3.05, 0.88 + dz], 0.024, 8);
      const gradini = q === 2 ? 8 : 4;
      for (let i = 0; i < gradini; i++)
        tubo(corpo, M.rosso, [-3.24, 0.85 + i * 0.27, 0.72], [-3.24, 0.85 + i * 0.27, 1.04],
          0.018, 6);
      for (const lato of [1, -1]) {
        const lamp = lampeggiante(Math.min(q, 1), M, 0.085);
        lamp.position.set(-3.10, 3.02, lato * 1.02); corpo.add(lamp);
        scatola(corpo, M.rossoLuce, -3.20, 0.92, lato * 1.10, 0.05, 0.34, 0.16, 0, 0, 0, () => 1);
        scatola(corpo, M.arancioLuce, -3.20, 1.18, lato * 1.10, 0.05, 0.12, 0.16, 0, 0, 0, () => 1);
        scatola(corpo, M.faro, -3.20, 0.70, lato * 1.10, 0.05, 0.10, 0.16, 0, 0, 0, () => 1);
      }
    }
  }
  // serrande laterali + vani interni (destra nominate 1..3 da dietro a davanti)
  aperture.forEach((ap, i) => {
    const larg = ap[2] - ap[0], alt = ap[3] - ap[1], cx = (ap[0] + ap[2]) / 2;
    for (const lato of [1, -1]) {
      const s = serranda(q, M, i, larg, alt);
      s.name = lato > 0 ? `serranda_${i + 1}` : `serranda_${i + 1}_sx`;
      s.position.set(cx, ap[1], lato * 1.225);
      if (lato < 0) s.rotation.y = Math.PI;
      g.add(s);
      if (q === 2) {
        const vano = internoVano(q, M, i);
        vano.position.set(cx, ap[1], lato * 1.20);
        if (lato < 0) vano.rotation.y = Math.PI;
        corpo.add(vano);
        // cornice vano
        scatola(corpo, M.alluminio, cx, ap[3] + 0.02, lato * 1.22, larg + 0.08, 0.05, 0.05,
          0, 0, 0, () => 0.95);
      }
    }
  });
  // tetto cassone: scala italiana, tubi aspirazione, cannone, corrimano
  if (q > 0) {
    for (const lato of [1, -1]) // montanti scala in legno
      scatola(corpo, M.legno, -1.35, 3.22, -0.35 + lato * 0.31, 3.30, 0.07, 0.05, 0, 0, 0, () => 0.95);
    const pioli = q === 2 ? 11 : 0;
    for (let i = 0; i < pioli; i++)
      cilindro(corpo, M.alluminio, -2.85 + i * 0.30, 3.22, -0.35, 0.022, 0.022, 0.62,
        8, Math.PI / 2);
    for (const dz of (q === 2 ? [0.55, 0.85] : [0.70])) // tubi aspirazione neri
      cilindro(corpo, M.nero, -1.30, 3.20, dz, 0.085, 0.085, 3.10, q === 2 ? 11 : 8,
        0, 0, Math.PI / 2);
    for (const lato of (q === 2 ? [1, -1] : [])) { // corrimano
      tubo(corpo, M.acciaio, [-3.0, 3.27, lato * 1.12], [0.30, 3.27, lato * 1.12], 0.018, 8);
      if (q === 2) for (const x of [-3.0, -1.35, 0.30])
        tubo(corpo, M.acciaio, [x, 3.14, lato * 1.12], [x, 3.27, lato * 1.12], 0.015, 6);
    }
  }
  const cannone = new THREE.Group(); cannone.name = 'cannone';
  cannone.position.set(0.05, 3.08, 0.35);
  cilindro(cannone, M.acciaio, 0, 0.05, 0, 0.11, 0.13, 0.12, q === 2 ? 14 : 9);
  const canna = new THREE.Group(); canna.name = 'canna'; canna.position.y = 0.12;
  tubo(canna, M.rosso, [-0.28, 0.0, 0], [0.34, 0.05, 0], 0.045, q === 2 ? 12 : 8);
  cilindro(canna, M.acciaio, 0.42, 0.06, 0, 0.028, 0.055, 0.18, q === 2 ? 12 : 8,
    0, 0, Math.PI / 2 - 0.13);
  if (q > 0) tubo(canna, M.nero, [-0.30, 0.02, -0.14], [-0.30, 0.02, 0.14], 0.018, 8);
  cannone.add(canna); cannone.userData.canna = canna;
  g.add(cannone);
  // sotto: telaio, assi, serbatoio, marmitta, paraspruzzi
  if (q > 0) {
    scatola(corpo, M.nero, 0, 0.48, 0, 5.9, 0.30, 1.70, 0, 0, 0, () => 0.55);
    for (const cx of [1.95, -1.35])
      cilindro(corpo, M.nero, cx, 0.48, 0, 0.075, 0.075, 2.0, 10, Math.PI / 2);
    cilindro(corpo, M.alluminio, 0.95, 0.42, -0.78, 0.20, 0.20, 0.95, 14, 0, 0, Math.PI / 2);
    tubo(corpo, M.acciaio, [2.4, 0.36, 0.55], [-2.9, 0.40, 0.65], 0.055, 10);
    cilindro(corpo, M.acciaio, -0.6, 0.38, 0.62, 0.14, 0.14, 0.70, 12, 0, 0, Math.PI / 2);
    if (q === 2) for (const lato of [1, -1]) {
      scatola(corpo, M.nero, 1.28, 0.30, lato * 1.02, 0.04, 0.42, 0.40, 0, 0, 0, () => 0.7);
      scatola(corpo, M.nero, -2.02, 0.30, lato * 1.05, 0.04, 0.42, 0.55, 0, 0, 0, () => 0.7);
    }
  }
  // ruote
  for (const [nome, x, z, gem] of [['ruota_as', 1.95, -1.00, false],
      ['ruota_ad', 1.95, 1.00, false], ['ruota_ps', -1.35, -0.94, true],
      ['ruota_pd', -1.35, 0.94, true]]) {
    const r = ruotaAps(q, M, gem); r.name = nome; r.position.set(x, 0.48, z); g.add(r);
  }
  // porte cabina doppia su cerniere anteriori
  const pas = portaAps(q, M, -1, 1.72, 2.92, true);
  pas.name = 'porta_as'; pas.position.set(2.92, 0, -1.16); g.add(pas);
  const pad = portaAps(q, M, 1, 1.72, 2.92, true);
  pad.name = 'porta_ad'; pad.position.set(2.92, 0, 1.16); g.add(pad);
  const pps = portaAps(q, M, -1, 0.68, 1.62, false);
  pps.name = 'porta_post_sx'; pps.position.set(1.62, 0, -1.16); g.add(pps);
  const ppd = portaAps(q, M, 1, 0.68, 1.62, false);
  ppd.name = 'porta_post_dx'; ppd.position.set(1.62, 0, 1.16); g.add(ppd);
  return g;
}

/* ================= EDIFICI SOCCORSO =================
   Materiali e finestre condivisi da ospedale, pronto soccorso e
   postazione 118. Origine centro lotto, Y=0 a terra. */
let MATE = null;
function texMuro(base, seme, righe = 0) {
  return tela(512, 512, (g, W, H) => {
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    const r = rng(seme);
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = `rgba(${70 + r() * 90 | 0},${65 + r() * 80 | 0},${55 + r() * 65 | 0},${0.04 + r() * 0.06})`;
      g.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3);
    }
    if (righe) { // giunti cassero / marcapiano
      g.strokeStyle = 'rgba(60,58,52,0.35)'; g.lineWidth = 2;
      for (let i = 1; i < righe; i++) { g.beginPath(); g.moveTo(0, H * i / righe); g.lineTo(W, H * i / righe); g.stroke(); }
      g.strokeStyle = 'rgba(60,58,52,0.22)';
      for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(W * i / 3, 0); g.lineTo(W * i / 3, H); g.stroke(); }
    }
    for (let i = 0; i < 26; i++) { // colature
      const x = r() * W, y = r() * H * 0.5, l = 40 + r() * 190;
      const gr = g.createLinearGradient(0, y, 0, y + l);
      gr.addColorStop(0, 'rgba(70,66,58,0.20)'); gr.addColorStop(1, 'rgba(70,66,58,0)');
      g.fillStyle = gr; g.fillRect(x, y, 2 + r() * 5, l);
    }
    const gr = g.createLinearGradient(0, H * 0.78, 0, H); // sporco in basso
    gr.addColorStop(0, 'rgba(55,52,45,0)'); gr.addColorStop(1, 'rgba(55,52,45,0.42)');
    g.fillStyle = gr; g.fillRect(0, H * 0.78, W, H * 0.22);
  });
}
function texMattoni() {
  return tela(512, 256, (g, W, H) => {
    g.fillStyle = '#9a8d7c'; g.fillRect(0, 0, W, H);
    const r = rng(77), bh = 32, bw = 86;
    for (let y = 0, row = 0; y < H; y += bh, row++)
      for (let x = -bw; x < W + bw; x += bw) {
        const ox = x + (row % 2) * bw / 2, v = r() * 26 - 13;
        g.fillStyle = `rgb(${148 + v | 0},${86 + v * 0.6 | 0},${64 + v * 0.4 | 0})`;
        g.fillRect(ox + 3, y + 3, bw - 6, bh - 6);
        g.fillStyle = 'rgba(255,240,220,0.10)'; g.fillRect(ox + 3, y + 3, bw - 6, 4);
      }
    sporco(g, W, H, 78, true);
  });
}
function texAsfalto() {
  return tela(512, 512, (g, W, H) => {
    g.fillStyle = '#4c4f52'; g.fillRect(0, 0, W, H);
    const r = rng(91);
    for (let i = 0; i < 9000; i++) {
      const v = 55 + r() * 75 | 0;
      g.fillStyle = `rgba(${v},${v},${v + 4},${0.25 + r() * 0.4})`;
      g.fillRect(r() * W, r() * H, 1.6, 1.6);
    }
    for (let i = 0; i < 14; i++) { // macchie / rattoppi
      g.fillStyle = `rgba(30,30,32,${0.05 + r() * 0.08})`;
      g.beginPath(); g.ellipse(r() * W, r() * H, 14 + r() * 42, 8 + r() * 24, r() * 3, 0, 7); g.fill();
    }
    g.strokeStyle = 'rgba(25,25,27,0.5)'; g.lineWidth = 2; // giunti
    g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke();
  });
}
function materialiEdifici() {
  if (MATE) return MATE;
  const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const rip = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
  MATE = {
    intonaco: std({ map: rip(texMuro('#ddd6c6', 41), 3, 1), roughness: 0.92 }),
    intonacoChiaro: std({ map: rip(texMuro('#e9e2d2', 42), 2, 1), roughness: 0.92 }),
    cemento: std({ map: rip(texMuro('#b3aea2', 43, 4), 2, 2), roughness: 0.95 }),
    cementoScuro: std({ map: rip(texMuro('#8f8a7e', 44, 4), 2, 2), roughness: 0.95 }),
    mattoni: std({ map: rip(texMattoni(), 4, 1), roughness: 0.94 }),
    asfalto: std({ map: rip(texAsfalto(), 14, 6), roughness: 0.97 }),
    resina: std({ map: rip(texMuro('#5f646a', 45), 6, 3), roughness: 0.55 }),
    rosso: std({ map: texSemplice('#C8102E', 46), roughness: 0.42, metalness: 0.15 }),
    rossoScuro: std({ map: texSemplice('#8e0a20', 47), roughness: 0.5, metalness: 0.1 }),
    bianco: std({ map: texSemplice('#f2efe8', 48), roughness: 0.7 }),
    vetro: std({ map: texVetro(), color: 0x9fb4c0, roughness: 0.10, metalness: 0.3,
      transparent: true, opacity: 0.88, side: THREE.DoubleSide }),
    vetroScuro: std({ color: 0x33414b, roughness: 0.16, metalness: 0.3 }),
    alluminio: std({ color: 0xb9bfc4, roughness: 0.38, metalness: 0.85 }),
    acciaio: std({ color: 0x878e94, roughness: 0.42, metalness: 0.85 }),
    nero: std({ map: texSemplice('#26282c', 49), roughness: 0.85 }),
    tetto: std({ map: rip(texMuro('#7a6a5e', 50, 6), 4, 2), roughness: 0.95 }),
    tegole: std({ map: rip(texMuro('#9c5a44', 51, 8), 5, 2), roughness: 0.94 }),
    siepe: std({ map: texSemplice('#3d6034', 52), roughness: 1 }),
    giallo: std({ map: texSemplice('#e8b800', 53), roughness: 0.6 }),
    luce: std({ color: 0xffffff, emissive: 0xfff0d0, emissiveIntensity: 1.9, roughness: 0.4 }),
    legno: std({ map: texSemplice('#8a6a48', 54), roughness: 0.85 }),
  };
  return MATE;
}
// finestra con telaio in rilievo, vetro arretrato, davanzale
function finestraEd(parent, M, x, y, z, w, h, ry = 0, q = 2) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  scatola(g, M.alluminio, 0, 0, 0, w + 0.12, h + 0.12, 0.10, 0, 0, 0, () => 0.92);
  scatola(g, M.vetro, 0, 0, 0.035, w, h, 0.03, 0, 0, 0, () => 1);
  if (q === 2) {
    scatola(g, M.alluminio, 0, 0, 0.055, 0.05, h, 0.03, 0, 0, 0, () => 0.95);
    scatola(g, M.alluminio, 0, h * 0.18, 0.055, w, 0.05, 0.03, 0, 0, 0, () => 0.95);
  }
  scatola(g, M.cemento, 0, -h / 2 - 0.09, 0.05, w + 0.24, 0.07, 0.22, 0, 0, 0, () => 0.88);
  return g;
}
/* ---------------- OSPEDALE + PRONTO SOCCORSO ---------------- */
function texInsegnaOspedale() {
  return tela(2048, 256, (g, W, H) => {
    g.fillStyle = '#14509e'; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(0, 0, W, 24);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, H - 28, W, 28);
    // croce bianca in campo azzurro, nessun stemma
    g.fillStyle = '#fff';
    g.fillRect(118, 48, 52, 160); g.fillRect(64, 102, 160, 52);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 150px Arial, sans-serif';
    g.fillText('OSPEDALE', W / 2 + 110, H / 2 + 6);
    sporco(g, W, H, 71, false);
  });
}
function texInsegnaPs() {
  return tela(2048, 256, (g, W, H) => {
    g.fillStyle = '#c8102e'; g.fillRect(0, 0, W, H);
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, 'rgba(255,255,255,0.28)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)');
    gr.addColorStop(1, 'rgba(0,0,0,0.28)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff'; g.fillRect(96, 42, 56, 172); g.fillRect(38, 100, 172, 56);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 138px Arial, sans-serif';
    g.fillText('PRONTO SOCCORSO', W / 2 + 130, H / 2 + 6);
    sporco(g, W, H, 72, false);
  });
}
function texTarga118() {
  return tela(512, 384, (g, W, H) => {
    g.fillStyle = '#f2c500'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#151310'; g.lineWidth = 14; g.strokeRect(12, 12, W - 24, H - 24);
    stellaVita(g, W / 2, 118, 82);
    g.fillStyle = '#151310'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 150px Arial'; g.fillText('118', W / 2, 292);
    sporco(g, W, H, 73, false);
  });
}
function texNastroVetri() { // finestre a nastro: vetri, tende, riflessi, qualche luce accesa
  return tela(2048, 256, (g, W, H) => {
    const r = rng(74), bay = W / 16;
    for (let i = 0; i < 16; i++) {
      const x = i * bay, acceso = r() < 0.22, tenda = r();
      const gr = g.createLinearGradient(x, 0, x + bay, H);
      if (acceso) { gr.addColorStop(0, '#f4e3b8'); gr.addColorStop(1, '#c9b183'); }
      else { gr.addColorStop(0, '#7d97a9'); gr.addColorStop(0.45, '#33485c'); gr.addColorStop(1, '#546b7d'); }
      g.fillStyle = gr; g.fillRect(x, 0, bay, H);
      if (tenda < 0.75) { // tenda chiara, altezza varia
        g.fillStyle = acceso ? 'rgba(250,246,232,0.92)' : 'rgba(226,228,222,0.88)';
        const th = H * (0.35 + r() * 0.6);
        g.fillRect(x + 5, 0, bay - 10, th);
        g.fillStyle = 'rgba(120,124,120,0.35)';
        for (let px = x + 12; px < x + bay - 8; px += 11) g.fillRect(px, 0, 3, th);
        g.fillStyle = 'rgba(90,92,90,0.55)'; g.fillRect(x + 5, th - 5, bay - 10, 5);
      }
      g.fillStyle = 'rgba(235,245,252,0.30)'; // riflesso diagonale
      g.beginPath(); g.moveTo(x + bay * 0.12, 0); g.lineTo(x + bay * 0.34, 0);
      g.lineTo(x + bay * 0.08, H); g.lineTo(x, H); g.lineTo(x, H * 0.5); g.closePath(); g.fill();
      g.fillStyle = '#20262c'; g.fillRect(x, 0, 5, H); // montante disegnato
    }
    g.fillStyle = 'rgba(18,22,26,0.85)'; g.fillRect(0, 0, W, 8); g.fillRect(0, H - 8, W, 8);
    sporco(g, W, H, 75, false);
  });
}
function texPiazzolaH() {
  return tela(1024, 1024, (g, W, H) => {
    g.fillStyle = '#777c7e'; g.fillRect(0, 0, W, H);
    const r = rng(76);
    for (let i = 0; i < 9000; i++) {
      const v = 95 + r() * 70 | 0;
      g.fillStyle = `rgba(${v},${v},${v},0.35)`; g.fillRect(r() * W, r() * H, 2.4, 2.4);
    }
    g.strokeStyle = 'rgba(40,42,44,0.55)'; g.lineWidth = 5; // giunti cemento
    for (let i = 1; i < 4; i++) {
      g.beginPath(); g.moveTo(W * i / 4, 0); g.lineTo(W * i / 4, H); g.stroke();
      g.beginPath(); g.moveTo(0, H * i / 4); g.lineTo(W, H * i / 4); g.stroke();
    }
    g.strokeStyle = '#f4f2ea'; g.lineWidth = 34;
    g.beginPath(); g.arc(W / 2, H / 2, W * 0.40, 0, 7); g.stroke();
    g.fillStyle = '#f4f2ea'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 520px Arial'; g.fillText('H', W / 2, H / 2 + 18);
    for (let i = 0; i < 12; i++) { // luci perimetrali
      const a = i / 12 * Math.PI * 2;
      g.fillStyle = '#ffe9a8';
      g.beginPath(); g.arc(W / 2 + Math.cos(a) * W * 0.465, H / 2 + Math.sin(a) * H * 0.465, 17, 0, 7); g.fill();
      g.strokeStyle = '#3a3d3f'; g.lineWidth = 5; g.stroke();
    }
    sporco(g, W, H, 77, false);
  });
}
function texCartello(testo, fondo, colore) {
  return tela(1024, 192, (g, W, H) => {
    g.fillStyle = fondo; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(0, 0, W, 20);
    g.fillStyle = colore; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 104px Arial'; g.fillText(testo, W / 2, H / 2 + 4);
    sporco(g, W, H, 78, false);
  });
}
let MATO = null;
function materialiOspedale() {
  if (MATO) return MATO;
  const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const rip = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
  MATO = {
    ...materialiEdifici(),
    vetro: std({ map: texVetro(), color: 0xc4d4de, roughness: 0.08, metalness: 0.25,
      transparent: true, opacity: 0.52, side: THREE.DoubleSide }),
    avorio: std({ map: rip(texMuro('#e7dfca', 81), 6, 2), roughness: 0.92 }),
    avorioChiaro: std({ map: rip(texMuro('#f0e9d8', 82), 4, 1), roughness: 0.92 }),
    grigioFascia: std({ map: rip(texMuro('#9aa0a2', 83, 3), 6, 1), roughness: 0.85 }),
    blu: std({ map: texSemplice('#14509e', 84), roughness: 0.5 }),
    azzurro: std({ map: texSemplice('#7fb2d9', 85), roughness: 0.6 }),
    rossoPs: std({ map: texSemplice('#c8102e', 86), roughness: 0.45, emissive: 0x5a0212, emissiveIntensity: 0.55 }),
    nastro: std({ map: rip(texNastroVetri(), 2, 1), roughness: 0.12, metalness: 0.35 }),
    insegnaOsp: std({ map: texInsegnaOspedale(), roughness: 0.4, emissive: 0x0a2c5c, emissiveIntensity: 0.5 }),
    insegnaPs: std({ map: texInsegnaPs(), roughness: 0.4, emissive: 0x66040f, emissiveIntensity: 0.65 }),
    targa118: std({ map: texTarga118(), roughness: 0.45 }),
    piazzola: std({ map: texPiazzolaH(), roughness: 0.95 }),
    ingresso: std({ map: texCartello('INGRESSO', '#14509e', '#ffffff'), roughness: 0.45 }),
    accettazione: std({ map: texCartello('ACCETTAZIONE', '#eef2f2', '#14509e'), roughness: 0.6 }),
    triage: std({ map: texCartello('TRIAGE', '#c8102e', '#ffffff'), roughness: 0.5 }),
    interno: std({ map: rip(texMuro('#e9ece4', 87), 4, 1), roughness: 0.9 }),
    pavimentoInt: std({ map: rip(texMuro('#b9c4c2', 88, 6), 5, 3), roughness: 0.45 }),
    sedia: std({ map: texSemplice('#2e6da8', 89), roughness: 0.55 }),
    materasso: std({ map: texSemplice('#dfe9e4', 90), roughness: 0.85 }),
    coperta: std({ map: texSemplice('#7fa8a0', 91), roughness: 0.9 }),
    monitor: std({ map: texMonitor(), roughness: 0.35, emissive: 0x1d5c3a, emissiveIntensity: 0.8 }),
    erba: std({ map: texSemplice('#5d7d46', 92), roughness: 1 }),
    tronco: std({ map: texSemplice('#6b4e34', 93), roughness: 0.95 }),
  };
  return MATO;
}
// porta scorrevole automatica PS: due ante vetro, apri(t) le fa scorrere
function portaPs(M, q, w = 2.6, h = 2.7) {
  const g = new THREE.Group(); g.name = 'porta_ps';
  scatola(g, M.alluminio, 0, h + 0.14, 0, w + 0.5, 0.28, 0.24, 0, 0, 0, () => 0.95); // traversa motore
  scatola(g, M.nero, 0, h + 0.14, -0.14, 0.34, 0.12, 0.06, 0, 0, 0, () => 1); // sensore
  const ante = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.x = s * w / 4; g.add(a); ante.push([a, s]);
    scatola(a, M.vetro, 0, h / 2, 0, w / 2 - 0.04, h, 0.05, 0, 0, 0, () => 1);
    scatola(a, M.alluminio, -s * (w / 4 - 0.03), h / 2, 0, 0.07, h, 0.09, 0, 0, 0, () => 0.95);
    scatola(a, M.alluminio, 0, 0.55, -0.045, w / 2 - 0.06, 0.16, 0.03, 0, 0, 0, () => 0.95); // fascia antiurto
    if (q === 2) { // croce rossa sull'anta
      scatola(a, M.rossoPs, 0, h * 0.68, -0.045, 0.13, 0.42, 0.025, 0, 0, 0, () => 1);
      scatola(a, M.rossoPs, 0, h * 0.68, -0.045, 0.42, 0.13, 0.025, 0, 0, 0, () => 1);
    }
  }
  for (const s of [-1, 1]) // montanti fissi
    scatola(g, M.alluminio, s * (w / 2 + 0.06), h / 2, 0, 0.12, h, 0.16, 0, 0, 0, () => 0.92);
  g.userData.apri = t => { for (const [a, s] of ante) a.position.x = s * (w / 4 + t * (w / 2 - 0.12)); };
  g.userData.apri(0);
  return g;
}
function sbarraOsp(M, q) {
  const sb = new THREE.Group(); sb.name = 'sbarra';
  scatola(sb, M.bianco, 0, 0.55, 0, 0.42, 1.1, 0.42, 0, 0, 0, () => 0.92);
  scatola(sb, M.rossoPs, 0, 1.02, -0.22, 0.3, 0.16, 0.04, 0, 0, 0, () => 1);
  const braccio = new THREE.Group(); braccio.position.set(0, 1.02, 0); sb.add(braccio);
  const n = q === 0 ? 3 : 6;
  for (let i = 0; i < n; i++)
    scatola(braccio, i % 2 ? M.rossoPs : M.bianco, 0.55 + i * (5.5 / n), 0, 0, 5.5 / n, 0.13, 0.05,
      0, 0, 0, () => 0.97);
  sb.userData.apri = t => { braccio.rotation.z = t * 1.35; };
  sb.userData.braccio = braccio;
  return sb;
}
// nastro finestre con telaio in rilievo e montanti veri
function nastroVetri(g, M, x, y, z, len, ry, q) {
  const gr = new THREE.Group(); gr.position.set(x, y, z); gr.rotation.y = ry; g.add(gr);
  scatola(gr, M.alluminio, 0, 0, 0, len + 0.16, 1.72, 0.12, 0, 0, 0, () => 0.9);
  scatola(gr, M.nastro, 0, 0, -0.045, len, 1.55, 0.05, 0, 0, 0, () => 1);
  const passo = q === 2 ? 1.875 : 5;
  for (let mx = -len / 2 + passo; mx < len / 2 - 0.2; mx += passo)
    scatola(gr, M.alluminio, mx, 0, -0.075, 0.07, 1.58, 0.04, 0, 0, 0, () => 0.95);
  scatola(gr, M.cemento, 0, -0.95, -0.06, len + 0.3, 0.1, 0.3, 0, 0, 0, () => 0.88); // davanzale
  return gr;
}
function barellaEd(g, M, x, z, ry = 0) {
  const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b);
  scatola(b, M.materasso, 0, 0.82, 0, 2.05, 0.16, 0.72, 0, 0, 0, () => 1);
  scatola(b, M.coperta, -0.25, 0.93, 0, 1.35, 0.07, 0.66, 0, 0, 0, () => 1);
  scatola(b, M.bianco, 0.82, 0.94, 0, 0.42, 0.1, 0.5, 0, 0, 0, () => 1); // cuscino
  scatola(b, M.alluminio, 0, 0.62, 0, 1.9, 0.08, 0.6, 0, 0, 0, () => 0.95);
  for (const [lx, lz] of [[-0.85, -0.28], [0.85, -0.28], [-0.85, 0.28], [0.85, 0.28]]) {
    tubo(b, M.acciaio, [lx, 0.62, lz], [lx * 0.92, 0.1, lz], 0.025, 6);
    if (Q === 2) ellissoide(b, M.nero, lx * 0.92, 0.09, lz, 0.09, 0.09, 0.05, 8);
  }
  if (Q === 2) tubo(b, M.alluminio, [-1.0, 1.02, -0.38], [1.0, 1.02, -0.38], 0.022, 6); // spondina
  return b;
}
function lettoEd(g, M, x, z, ry = 0) {
  const b = barellaEd(g, M, x, z, ry);
  scatola(b, M.avorioChiaro, -1.12, 0.75, 0, 0.08, 1.1, 0.8, 0, 0, 0, () => 0.95);
  scatola(b, M.avorioChiaro, 1.12, 0.62, 0, 0.08, 0.85, 0.8, 0, 0, 0, () => 0.95);
  tubo(b, M.alluminio, [0.95, 0.9, -0.42], [0.95, 2.15, -0.42], 0.02, 6); // asta flebo
  scatola(b, M.azzurro, 0.95, 1.92, -0.42, 0.16, 0.3, 0.05, 0, 0, 0, () => 1);
  return b;
}
function sedieAttesa(g, M, x, z, n, ry = 0) {
  const gr = new THREE.Group(); gr.position.set(x, 0, z); gr.rotation.y = ry; g.add(gr);
  tubo(gr, M.acciaio, [-n * 0.31, 0.44, 0.18], [n * 0.31, 0.44, 0.18], 0.03, 6);
  for (let i = 0; i < n; i++) {
    const cx = -((n - 1) * 0.62) / 2 + i * 0.62;
    scatola(gr, M.sedia, cx, 0.47, 0, 0.54, 0.07, 0.5, 0, 0, 0, () => 0.98);
    if (Q === 2) scatola(gr, M.sedia, cx, 0.82, 0.26, 0.54, 0.62, 0.07, -0.1, 0, 0, () => 0.98);
    else scatola(gr, M.sedia, cx, 0.82, 0.26, 0.54, 0.62, 0.07, 0, 0, 0, () => 0.98);
  }
  for (const s of [-1, 1]) tubo(gr, M.acciaio, [s * n * 0.3, 0.44, 0.1], [s * n * 0.3, 0.02, 0.1], 0.028, 6);
  return gr;
}
function bancoTriage(g, M, x, z, ry = 0, cartello = null) {
  const gr = new THREE.Group(); gr.position.set(x, 0, z); gr.rotation.y = ry; g.add(gr);
  scatola(gr, M.interno, 0, 0.55, 0, 3.4, 1.1, 0.85, 0, 0, 0, () => 0.97);
  scatola(gr, M.blu, 0, 1.14, 0, 3.6, 0.08, 1.0, 0, 0, 0, () => 1);
  scatola(gr, M.azzurro, 0, 0.62, -0.45, 3.4, 0.5, 0.04, 0, 0, 0, () => 1);
  if (cartello) scatola(gr, cartello, 0, 1.75, -0.2, 2.2, 0.42, 0.06, 0, 0, 0, () => 1);
  for (const mx of [-1.0, 0.9]) { // monitor sul banco
    scatola(gr, M.nero, mx, 1.48, 0.18, 0.62, 0.42, 0.05, 0, 0, 0, () => 1);
    scatola(gr, M.monitor, mx, 1.48, 0.145, 0.56, 0.36, 0.02, 0, 0, 0, () => 1);
  }
  return gr;
}
function alberoEd(g, M, x, z, q, s = 1) {
  cilindro(g, M.tronco, x, 1.1 * s, z, 0.13 * s, 0.19 * s, 2.2 * s, q === 2 ? 10 : 7);
  const seg = q === 2 ? 12 : 9;
  ellissoide(g, M.siepe, x, 3.1 * s, z, 1.55 * s, 1.35 * s, 1.55 * s, seg);
  ellissoide(g, M.erba, x + 0.8 * s, 2.55 * s, z + 0.4 * s, 1.0 * s, 0.9 * s, 1.0 * s, seg);
  if (q === 2) ellissoide(g, M.siepe, x - 0.85 * s, 2.7 * s, z - 0.35 * s, 0.95 * s, 0.95 * s, 0.95 * s, seg);
}
function lampioneEd(g, M, x, z) {
  cilindro(g, M.acciaio, x, 3.0, z, 0.055, 0.09, 6.0, 8);
  tubo(g, M.acciaio, [x, 6.0, z], [x, 6.25, z - 1.2], 0.04, 6);
  scatola(g, M.luce, x, 6.22, z - 1.35, 0.32, 0.09, 0.68, 0, 0, 0, () => 1);
}
const POSTI_OSPEDALE = [14.8, 18.2, 21.6, 25.0].map(x => ({ x, z: -5.4, yaw: Math.PI / 2 }));
function ospedale(qualita) {
  const q = lod(qualita), M = materialiOspedale(); Q = q;
  const g = new THREE.Group(); g.name = 'ospedale';
  const B = (mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) =>
    scatola(g, mat, x, y, z, sx, sy, sz, rx, ry, rz, (vx, vy) => 0.68 + 0.32 * clamp(vy / 3));
  /* lotto 70x48 su pendio: piattaforma, muro di sostegno, terrazze dietro */
  B(M.cementoScuro, 0, -0.06, 0, 70, 0.12, 48);
  B(M.asfalto, 0, 0.03, -13, 70, 0.06, 22); // piazzale fronte
  B(M.cemento, 0, 0.03, 13, 70, 0.06, 22);
  if (q === 0) { // leggera: volumi essenziali, <400 triangoli
    B(M.avorio, 0, 8.5, 7, 60, 17, 18);
    B(M.grigioFascia, 0, 17.25, 7, 60.6, 0.5, 18.6);
    B(M.nastro, 0, 10.2, -2.08, 58, 1.6, 0.1);
    B(M.nastro, 0, 13.6, -2.08, 58, 1.6, 0.1);
    B(M.vetro, -6, 1.7, -2.08, 34, 3.4, 0.1);
    B(M.insegnaOsp, 0, 18.3, -1.6, 16, 2.0, 0.25);
    B(M.cemento, 19.9, 4.15, -5.5, 15.4, 0.3, 7.6); // pensilina PS
    B(M.insegnaPs, 19.9, 4.75, -9.35, 12, 1.2, 0.2);
    for (const cx of [13.2, 26.6]) cilindro(g, M.alluminio, cx, 2.0, -8.9, 0.14, 0.14, 4.0, 6);
    const p = portaPs(M, 0, 2.6, 2.7); p.position.set(9.5, 0, -2.15); g.add(p);
    B(M.rossoPs, 19.9, 0.09, -10.6, 18, 0.04, 2.6); // corsia rossa
    const sb = sbarraOsp(M, 0); sb.position.set(29.5, 0, -12.6); sb.rotation.y = Math.PI; g.add(sb);
    const h = mesh(g, new THREE.CircleGeometry(6, 12), M.piazzola, -22, 0.09, -14, -Math.PI / 2);
    colora(h.geometry, () => 1);
    B(M.cemento, -8, 3.9, -4.2, 10, 0.25, 4.4); // pensilina ingresso
    return g;
  }
  // terrazze di sostegno sul retro (pendio)
  for (let i = 0; i < 3; i++) {
    B(M.cementoScuro, 0, 0.8 + i * 0.8, 19.6 + i * 1.4, 70, 1.6 + i * 1.6, 1.2);
    B(M.erba, 0, 1.66 + i * 1.6, 20.5 + i * 1.4, 70, 0.12, 1.2);
  }
  for (const sx of [-34.4, 34.4]) B(M.cementoScuro, sx, 1.4, 8, 1.2, 2.8, 32);
  /* corpo principale 60x18, 5 piani da 3,4: piano terra vetrato + 4 piani */
  B(M.avorio, 0, 10.2, 7, 60, 13.6, 18); // piani 1-4 (y 3,4..17)
  B(M.grigioFascia, 0, 3.32, 7, 60.5, 0.34, 18.5); // marcapiano terra
  for (let f = 1; f < 5; f++) {
    const y = f * 3.4;
    B(M.grigioFascia, 0, y - 0.12, -2.06, 60.3, 0.3, 0.18);
    B(M.grigioFascia, 0, y - 0.12, 16.06, 60.3, 0.3, 0.18);
    nastroVetri(g, M, 0, y + 1.75, -2.02, 57, 0, q);
    nastroVetri(g, M, 0, y + 1.75, 16.02, 57, Math.PI, q);
    if (q === 2) { // finestre laterali + climatizzatori fronte
      for (const sx of [-30.06, 30.06]) for (const wz of [2.5, 7, 11.5])
        finestraEd(g, M, sx, y + 1.75, wz, 2.2, 1.6, sx < 0 ? -Math.PI / 2 : Math.PI / 2, q);
      for (let i = 0; i < 6; i++)
        B(M.bianco, -25 + i * 10 + (f % 2) * 3, y + 0.62, -2.24, 0.9, 0.62, 0.3);
    }
  }
  // balconi di servizio fronte, piano 2 e 3
  if (q === 2) for (const bx of [-20, -2, 16]) for (const by of [7.0, 10.4]) {
    B(M.cemento, bx, by, -2.85, 6.4, 0.16, 1.6);
    for (let i = 0; i < 9; i++) tubo(g, M.acciaio, [bx - 3 + i * 0.75, by + 0.08, -3.6], [bx - 3 + i * 0.75, by + 1.05, -3.6], 0.022, 6);
    tubo(g, M.acciaio, [bx - 3.1, by + 1.05, -3.6], [bx + 3.1, by + 1.05, -3.6], 0.03, 8);
  }
  /* tetto: parapetto, volumi tecnici, insegna OSPEDALE blu */
  B(M.tetto, 0, 17.12, 7, 60.7, 0.26, 18.7);
  B(M.cemento, 0, 17.55, -2.15, 60.7, 0.65, 0.24);
  B(M.cemento, 0, 17.55, 16.15, 60.7, 0.65, 0.24);
  B(M.avorioChiaro, -14, 18.0, 9, 16, 1.7, 8);
  B(M.alluminio, 10, 17.95, 10, 10, 1.6, 6);
  if (q === 2) for (const [vx, vz] of [[-24, 4], [-4, 12], [20, 5], [26, 12]])
    cilindro(g, M.alluminio, vx, 17.9, vz, 0.42, 0.5, 1.5, 12);
  B(M.insegnaOsp, -2, 18.55, -2.35, 17, 2.1, 0.28);
  B(M.nero, -2, 18.55, -2.18, 17.3, 2.3, 0.1);
  for (const sx of [-8, 4]) tubo(g, M.acciaio, [sx, 17.2, -1.6], [sx, 18.0, -2.3], 0.05, 8);
  // scala antincendio esterna sul fianco est
  for (let f = 0; f < 4; f++) {
    const y0 = 0.4 + f * 3.4;
    B(M.acciaio, 31.1, y0 + 3.0, 7, 2.0, 0.14, 5.2); // pianerottolo
    B(M.acciaio, 31.1, y0 + 1.5, 7, 1.7, 0.12, 6.4, f % 2 ? 0.5 : -0.5); // rampa
    tubo(g, M.acciaio, [32.0, y0 + 3.1, 4.6], [32.0, y0 + 4.1, 4.6], 0.028, 6);
    tubo(g, M.acciaio, [32.0, y0 + 4.1, 4.6], [32.0, y0 + 4.1, 9.4], 0.028, 6);
    tubo(g, M.acciaio, [32.0, y0 + 3.1, 9.4], [32.0, y0 + 4.1, 9.4], 0.028, 6);
  }
  /* piano terra: vetrata fronte, interno visibile */
  B(M.pavimentoInt, 0, 0.07, 2.5, 59.6, 0.14, 9.4);
  B(M.interno, 0, 1.7, 7.2, 60, 3.4, 0.3); // parete di fondo atrio
  for (const sx of [-29.85, 29.85]) B(M.avorio, sx, 1.7, 7, 0.3, 3.4, 18);
  B(M.avorio, 0, 1.7, 15.85, 60, 3.4, 0.3);
  for (let i = 0; i <= 15; i++) B(M.cemento, -30 + i * 4, 1.7, -2, 0.55, 3.4, 0.55); // pilastri
  B(M.vetro, -11, 1.65, -2.02, 37.5, 3.1, 0.08); // vetrata ingresso/attesa
  B(M.vetro, 20, 1.65, -2.02, 19.5, 3.1, 0.08); // vetrata PS
  for (let i = 0; i < (q === 2 ? 19 : 6); i++)
    B(M.alluminio, -29.5 + i * (q === 2 ? 3.28 : 11.8), 1.65, -2.1, 0.09, 3.2, 0.06);
  B(M.blu, 0, 3.28, -2.12, 60.2, 0.26, 0.14); // fascia blu piano terra
  // interno: accettazione, attesa, corridoio con corrimano, letti/barelle
  bancoTriage(g, M, -8, 4.6, 0, M.accettazione);
  bancoTriage(g, M, 20, 4.8, 0, M.triage);
  sedieAttesa(g, M, -20, 1.2, q === 2 ? 8 : 5, Math.PI);
  sedieAttesa(g, M, -20, 4.4, q === 2 ? 8 : 5, 0);
  sedieAttesa(g, M, 13.5, 1.0, q === 2 ? 6 : 4, Math.PI);
  if (q === 2) {
    sedieAttesa(g, M, -2, 1.2, 6, Math.PI);
    for (let i = 0; i < 5; i++) // porte a battente sul fondo + corrimano corridoio
      B(M.azzurro, -24 + i * 11, 1.25, 7.0, 1.7, 2.5, 0.1);
    tubo(g, M.legno, [-28, 0.95, 6.75], [28, 0.95, 6.75], 0.045, 10);
    for (let i = 0; i < 8; i++) B(M.luce, -24.5 + i * 7, 3.28, 2.5, 2.8, 0.07, 0.35);
  }
  barellaEd(g, M, 16.2, 2.2, 0.25);
  barellaEd(g, M, 24.5, 2.0, -0.15);
  lettoEd(g, M, -26.5, 4.6, Math.PI / 2);
  if (q === 2) { lettoEd(g, M, 27.5, 4.8, Math.PI / 2); barellaEd(g, M, 20.5, 0.6, 1.35); }
  // monitor a parete PS
  B(M.nero, 20, 2.45, 7.0, 1.5, 0.95, 0.08);
  B(M.monitor, 20, 2.45, 6.94, 1.4, 0.85, 0.03);
  /* ingresso principale con pensilina e vetrata scorrevole */
  B(M.cemento, -8, 4.05, -4.4, 11, 0.28, 4.8);
  B(M.blu, -8, 3.82, -6.85, 11, 0.34, 0.14);
  B(M.ingresso, -8, 4.62, -6.6, 5.2, 0.85, 0.16);
  for (const cx of [-13.2, -2.8]) cilindro(g, M.alluminio, cx, 1.95, -6.5, 0.13, 0.13, 3.9, 10);
  const ing = portaPs(M, q, 3.4, 2.9); ing.name = 'porta_ingresso';
  ing.position.set(-8, 0, -2.18); g.add(ing);
  B(M.cemento, -8, 0.09, -4.6, 9, 0.18, 5.2); // piattaforma/rampa
  B(M.giallo, -8, 0.2, -7.05, 9, 0.04, 0.3);
  /* PRONTO SOCCORSO: camera calda 14x7 h4, pensilina, 4 stalli, corsia rossa */
  B(M.cemento, 19.9, 4.18, -5.5, 15.6, 0.34, 7.8);
  B(M.rossoPs, 19.9, 3.92, -9.42, 15.6, 0.5, 0.16);
  B(M.insegnaPs, 19.9, 4.95, -9.45, 12.5, 1.25, 0.22);
  B(M.nero, 19.9, 4.95, -9.3, 12.8, 1.45, 0.08);
  for (const cx of [12.6, 19.9, 27.2]) cilindro(g, M.alluminio, cx, 2.0, -8.95, 0.15, 0.15, 4.0, 12);
  if (q === 2) for (let i = 0; i < 4; i++) B(M.luce, 14.8 + i * 3.4, 3.98, -5.5, 1.8, 0.07, 0.4);
  const pps = portaPs(M, q, 2.6, 2.7); pps.position.set(9.5, 0, -2.18); g.add(pps);
  B(M.targa118, 11.6, 2.5, -2.2, 1.15, 0.86, 0.08);
  B(M.rossoPs, 19.9, 0.09, -10.7, 20, 0.045, 2.7); // corsia rossa
  for (const posto of POSTI_OSPEDALE) { // stalli ambulanze sotto pensilina
    for (const s of [-1, 1]) B(M.bianco, posto.x + s * 1.45, 0.1, -5.4, 0.13, 0.03, 6.4);
    B(M.giallo, posto.x, 0.1, -8.55, 2.9, 0.03, 0.16);
    B(M.targa118, posto.x, 3.35, -2.22, 0.72, 0.54, 0.06);
  }
  const sb = sbarraOsp(M, q); sb.position.set(29.6, 0, -12.7); sb.rotation.y = Math.PI; g.add(sb);
  B(M.bianco, 24, 0.1, -13.6, 14, 0.03, 0.16);
  /* piazzola H, parcheggi, verde, lampioni */
  const h = mesh(g, new THREE.CircleGeometry(6, q === 2 ? 36 : 24), M.piazzola, -22, 0.09, -14.5, -Math.PI / 2);
  colora(h.geometry, () => 1);
  cilindro(g, M.cementoScuro, -22, 0.03, -14.5, 6.25, 6.25, 0.06, q === 2 ? 36 : 24);
  if (q === 2) {
    for (let i = 0; i < 7; i++) B(M.bianco, -14 + i * 2.7, 0.09, -17.5, 0.12, 0.03, 5.0);
    for (const [lx, lz] of [[-30, -18], [-2, -18], [30, -18], [6, -9]]) lampioneEd(g, M, lx, lz);
    for (const [ax, az, s] of [[-32, -8, 1.1], [-32, 8, 1.25], [32.5, 12, 1.15], [-16, -20.5, 0.95], [14, -20.5, 1.0]])
      alberoEd(g, M, ax, az, q, s);
    for (let i = 0; i < 12; i++) {
      const x = -33 + i * 6;
      if (x > -15 && x < 31) continue;
      ellissoide(g, M.siepe, x, 0.42, -22.8, 1.7, 0.45, 0.55, 10);
    }
  } else {
    for (const [ax, az] of [[-32, -8], [32.5, 12]]) alberoEd(g, M, ax, az, q, 1.1);
  }
  return g;
}
const POSTI_PS = [-5.1, -1.7, 1.7, 5.1].map(x => ({ x, z: -3.5, yaw: Math.PI / 2 }));
function prontoSoccorso(qualita) {
  const q = lod(qualita), M = materialiOspedale(); Q = q;
  const g = new THREE.Group(); g.name = 'pronto_soccorso';
  const B = (mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) =>
    scatola(g, mat, x, y, z, sx, sy, sz, rx, ry, rz, (vx, vy) => 0.68 + 0.32 * clamp(vy / 3));
  /* lotto 26x24, ala 22x10 (2 piani), camera calda passante 14x7 h4 davanti */
  B(M.cementoScuro, 0, -0.06, 0, 26, 0.12, 24);
  B(M.asfalto, 0, 0.03, -6.5, 26, 0.06, 11);
  B(M.cemento, 0, 0.03, 6, 26, 0.06, 12);
  if (q === 0) {
    B(M.avorio, 0, 3.4, 5, 22, 6.8, 10);
    B(M.grigioFascia, 0, 7.0, 5, 22.6, 0.4, 10.6);
    B(M.nastro, 0, 5.1, -0.08, 20, 1.5, 0.1);
    B(M.vetro, -2, 1.65, -0.08, 17, 3.3, 0.1);
    B(M.cemento, 0, 4.15, -3.5, 14.6, 0.3, 7.6); // camera calda
    B(M.insegnaPs, 0, 4.85, -7.35, 11, 1.15, 0.2);
    for (const cx of [-6.8, 6.8]) cilindro(g, M.alluminio, cx, 2.0, -6.9, 0.14, 0.14, 4.0, 6);
    const p = portaPs(M, 0, 2.6, 2.7); p.position.set(8.8, 0, -0.15); g.add(p);
    B(M.rossoPs, 0, 0.09, -8.6, 18, 0.04, 2.6);
    const sb = sbarraOsp(M, 0); sb.position.set(11.5, 0, -10.2); sb.rotation.y = Math.PI; g.add(sb);
    B(M.targa118, -9.6, 2.4, -0.15, 1.1, 0.82, 0.08);
    return g;
  }
  /* ala: piano terra vetrato con interno, piano primo a nastro */
  B(M.avorio, 0, 5.1, 5, 22, 3.4, 10); // piano primo y3,4..6,8
  B(M.grigioFascia, 0, 3.32, 5, 22.5, 0.34, 10.5);
  nastroVetri(g, M, 0, 5.15, -0.02, 20, 0, q);
  nastroVetri(g, M, 0, 5.15, 10.02, 20, Math.PI, q);
  if (q === 2) for (const sx of [-11.06, 11.06]) for (const wz of [2.5, 5, 7.5])
    finestraEd(g, M, sx, 5.15, wz, 1.9, 1.5, sx < 0 ? -Math.PI / 2 : Math.PI / 2, q);
  B(M.tetto, 0, 6.95, 5, 22.7, 0.28, 10.7);
  B(M.cemento, 0, 7.35, -0.15, 22.7, 0.55, 0.22);
  B(M.avorioChiaro, -6, 7.6, 6, 8, 1.1, 5);
  if (q === 2) for (const vx of [3, 8]) cilindro(g, M.alluminio, vx, 7.6, 6, 0.38, 0.45, 1.2, 12);
  B(M.insegnaPs, 0, 7.9, -0.35, 11, 1.1, 0.24); // insegna rossa sul tetto
  // piano terra
  B(M.pavimentoInt, 0, 0.07, 2.2, 21.6, 0.14, 6.4);
  B(M.interno, 0, 1.7, 5.6, 22, 3.4, 0.3);
  for (const sx of [-10.85, 10.85]) B(M.avorio, sx, 1.7, 5, 0.3, 3.4, 10);
  B(M.avorio, 0, 1.7, 9.85, 22, 3.4, 0.3);
  if (q === 2) for (const wx of [-7.5, -2.5, 2.5, 7.5])
    finestraEd(g, M, wx, 1.9, 10.06, 2.0, 1.5, 0, q);
  B(M.alluminio, 0, 1.25, 10.04, 1.8, 2.5, 0.12); // porta di servizio retro
  B(M.vetro, 0, 1.7, 10.12, 1.5, 1.5, 0.05);
  for (let i = 0; i <= 6; i++) B(M.cemento, -10.5 + i * 3.5, 1.7, 0, 0.5, 3.4, 0.5);
  B(M.vetro, -2.2, 1.65, -0.02, 16.5, 3.1, 0.08);
  B(M.vetro, 8.8, 1.65, -0.02, 4.2, 3.1, 0.08);
  for (let i = 0; i < (q === 2 ? 8 : 4); i++)
    B(M.alluminio, -10 + i * (q === 2 ? 2.85 : 6.6), 1.65, -0.1, 0.09, 3.2, 0.06);
  B(M.rossoPs, 0, 3.28, -0.12, 22.2, 0.26, 0.14);
  // interno PS: triage, attesa, barelle, monitor, corridoio
  bancoTriage(g, M, -1, 4.2, 0, M.triage);
  sedieAttesa(g, M, -7.5, 1.1, q === 2 ? 7 : 4, Math.PI);
  sedieAttesa(g, M, 8.6, 3.8, q === 2 ? 5 : 3, -Math.PI / 2);
  barellaEd(g, M, -5.2, 3.4, 0.2);
  barellaEd(g, M, 3.8, 3.2, -0.12);
  if (q === 2) {
    lettoEd(g, M, -9.6, 4.2, Math.PI / 2);
    barellaEd(g, M, 0.5, 0.9, 1.3);
    for (let i = 0; i < 4; i++) B(M.azzurro, -7.5 + i * 5, 1.25, 5.4, 1.7, 2.5, 0.1);
    tubo(g, M.legno, [-10, 0.95, 5.15], [10, 0.95, 5.15], 0.045, 10);
    for (let i = 0; i < 4; i++) B(M.luce, -7.5 + i * 5, 3.28, 2.2, 2.6, 0.07, 0.35);
  }
  B(M.nero, -1, 2.5, 5.4, 1.5, 0.95, 0.08);
  B(M.monitor, -1, 2.5, 5.34, 1.4, 0.85, 0.03);
  /* camera calda passante 14x7 h4: aperta fronte e lati, 4 stalli */
  B(M.cemento, 0, 4.18, -3.5, 14.8, 0.34, 7.8);
  B(M.rossoPs, 0, 3.92, -7.42, 14.8, 0.5, 0.16);
  B(M.insegnaPs, 0, 4.95, -7.45, 11.5, 1.2, 0.22);
  B(M.nero, 0, 4.95, -7.3, 11.8, 1.4, 0.08);
  for (const cx of [-7.0, -2.35, 2.35, 7.0]) cilindro(g, M.alluminio, cx, 2.0, -6.95, 0.15, 0.15, 4.0, 12);
  for (const sx of [-7.25, 7.25]) B(M.rossoPs, sx, 3.92, -3.5, 0.16, 0.5, 7.8); // fasce laterali passante
  if (q === 2) for (const posto of POSTI_PS) B(M.luce, posto.x, 3.98, -3.5, 1.8, 0.07, 0.4);
  const pps = portaPs(M, q, 2.6, 2.7); pps.position.set(8.8, 0, -0.18); g.add(pps);
  B(M.targa118, -9.6, 2.5, -0.2, 1.15, 0.86, 0.08);
  B(M.ingresso, 8.8, 3.55, -0.25, 3.4, 0.62, 0.14);
  B(M.cemento, 8.8, 0.09, -1.6, 4.6, 0.18, 3.2); // rampa pedonale
  for (const posto of POSTI_PS) {
    for (const s of [-1, 1]) B(M.bianco, posto.x + s * 1.45, 0.1, -3.5, 0.13, 0.03, 6.4);
    B(M.giallo, posto.x, 0.1, -6.55, 2.9, 0.03, 0.16);
    B(M.targa118, posto.x, 3.35, -0.22, 0.72, 0.54, 0.06);
  }
  B(M.rossoPs, 0, 0.09, -8.7, 20, 0.045, 2.7); // corsia rossa
  const sb = sbarraOsp(M, q); sb.position.set(11.6, 0, -10.4); sb.rotation.y = Math.PI; g.add(sb);
  if (q === 2) {
    for (const [lx, lz] of [[-11, -10], [11, -6]]) lampioneEd(g, M, lx, lz);
    for (const [ax, az, s] of [[-11, 8, 1.0], [11, 9, 1.05], [-11, -4, 0.85]])
      alberoEd(g, M, ax, az, q, s);
    for (let i = 0; i < 5; i++) ellissoide(g, M.siepe, -11 + i * 3.2, 0.42, -11.4, 1.4, 0.45, 0.55, 10);
  }
  return g;
}
const POSTI_OSPEDALE_OUT = POSTI_OSPEDALE;


/* ---------------- POSTAZIONE 118 (Nepi, lotto 14x10) ----------------
   Fronte verso -Z (strada). Edificio servizi a sinistra, posto ambulanza
   coperto a destra sotto pensilina. Origine centro lotto, Y=0 a terra. */
function texInsegnaPostazione() {
  return tela(3072, 256, (g, W, H) => {
    g.fillStyle = '#F2C500'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#F04A18'; g.fillRect(0, H - 42, W, 42);
    g.fillStyle = 'rgba(255,255,255,0.20)'; g.fillRect(0, 0, W, 26);
    g.fillStyle = 'rgba(0,0,0,0.20)'; g.fillRect(0, H - 52, W, 10);
    stellaVita(g, 250, 104, 88);
    g.fillStyle = '#151310'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 132px Arial, sans-serif';
    g.fillText('POSTAZIONE 118', W / 2 + 180, 94);
    g.font = '900 56px Arial, sans-serif';
    g.fillText('NEPI · SERVIZIO EMERGENZA SANITARIA', W / 2 + 180, 178);
    g.fillStyle = '#ffffff'; g.font = '900 32px Arial';
    g.fillText('UNITÀ MOBILE DI SOCCORSO', W / 2 + 180, H - 21);
    sporco(g, W, H, 118, false);
  });
}
function texTotem118() {
  return tela(384, 1024, (g, W, H) => {
    g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#F2C500'; g.fillRect(0, 0, W, 300);
    g.fillStyle = '#F04A18'; g.fillRect(0, 300, W, 92);
    g.fillStyle = '#F2C500'; g.fillRect(0, H - 150, W, 150);
    stellaVita(g, W / 2, 126, 82);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#151310'; g.font = '900 148px Arial';
    g.fillText('118', W / 2, 238);
    g.fillStyle = '#ffffff'; g.font = '900 40px Arial';
    g.fillText('EMERGENZA', W / 2, 347);
    g.fillStyle = '#151310'; g.font = '900 48px Arial';
    g.fillText('POSTAZIONE', W / 2, 500);
    g.fillText('NEPI', W / 2, 602);
    g.font = '700 31px Arial';
    g.fillText('SERVIZIO', W / 2, 700);
    g.fillText('EMERGENZA SANITARIA', W / 2, 756);
    g.font = '900 76px Arial'; g.fillText('112', W / 2, H - 75);
    g.strokeStyle = 'rgba(21,19,16,0.55)'; g.lineWidth = 12; g.strokeRect(8, 8, W - 16, H - 16);
    sporco(g, W, H, 119, true);
  });
}
function texLavagnaTurni() {
  return tela(1024, 512, (g, W, H) => {
    g.fillStyle = '#eef1ea'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#14509e'; g.fillRect(0, 0, W, 82);
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.font = '900 54px Arial'; g.fillText('TURNI · NEPI', 34, 43);
    const righe = ['07–19  EQUIPAGGIO A', '19–07  EQUIPAGGIO B', 'MEZZO  PRONTO', 'RADIO  CANALE 118'];
    g.font = '700 48px Arial';
    righe.forEach((t, i) => {
      const y = 145 + i * 82;
      g.fillStyle = i % 2 ? '#f7f8f4' : '#e2e8df'; g.fillRect(24, y - 34, W - 48, 68);
      g.fillStyle = i === 2 ? '#c8102e' : '#26313a'; g.fillText(t, 44, y);
      g.fillStyle = '#F2C500'; g.beginPath(); g.arc(W - 70, y, 20, 0, 7); g.fill();
    });
    sporco(g, W, H, 120, false);
  });
}
function texMappaNepi() {
  return tela(1024, 640, (g, W, H) => {
    g.fillStyle = '#e8ead9'; g.fillRect(0, 0, W, H);
    const r = rng(121);
    for (let i = 0; i < 90; i++) { // isolati/campi stilizzati, nessun dato reale
      g.fillStyle = ['#d8dfc2', '#e4dcc4', '#ccd8bd', '#e9e2cf'][i % 4];
      g.fillRect(r() * W, r() * H, 50 + r() * 150, 35 + r() * 95);
    }
    g.lineCap = 'round';
    for (const [col, lw, pts] of [
      ['#ffffff', 34, [[-20, 470], [250, 410], [520, 330], [1044, 210]]],
      ['#ffffff', 26, [[180, 660], [330, 430], [470, 250], [610, -20]]],
      ['#f2c500', 12, [[-20, 470], [250, 410], [520, 330], [1044, 210]]],
      ['#ffffff', 20, [[60, 150], [390, 190], [720, 150], [1044, 330]]],
    ]) {
      g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
      pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
    }
    g.fillStyle = '#c8102e'; g.beginPath(); g.arc(520, 330, 27, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.fillRect(512, 312, 16, 36); g.fillRect(502, 322, 36, 16);
    g.fillStyle = '#26313a'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.font = '900 48px Arial'; g.fillText('NEPI', 565, 325);
    g.font = '700 34px Arial'; g.fillText('POSTAZIONE 118', 565, 378);
    sporco(g, W, H, 122, false);
  });
}
let MATP = null;
function materialiPostazione() {
  if (MATP) return MATP;
  const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  MATP = {
    ...materialiOspedale(),
    giallo118: std({ map: texSemplice('#F2C500', 123), roughness: 0.48 }),
    arancio118: std({ map: texSemplice('#F04A18', 124), roughness: 0.48 }),
    insegnaPost: std({ map: texInsegnaPostazione(), roughness: 0.42, emissive: 0x6b5200, emissiveIntensity: 0.38 }),
    totem: std({ map: texTotem118(), roughness: 0.45, emissive: 0x554400, emissiveIntensity: 0.30 }),
    lavagnaTurni: std({ map: texLavagnaTurni(), roughness: 0.72 }),
    mappa: std({ map: texMappaNepi(), roughness: 0.78 }),
    verdeBombola: std({ map: texSemplice('#1e7a4c', 125), roughness: 0.38, metalness: 0.35 }),
    bluArmadio: std({ map: texSemplice('#245d8f', 126), roughness: 0.52, metalness: 0.18 }),
  };
  return MATP;
}
// porta pedonale vetrata su cerniera vera, apri(t) 0..1
function portaPostazione(M, q) {
  const g = new THREE.Group(); g.name = 'porta';
  const anta = new THREE.Group(); g.add(anta);
  if (q === 0) {
    scatola(anta, M.vetro, 0.55, 1.25, 0, 1.02, 2.42, 0.06, 0, 0, 0, () => 1);
    scatola(anta, M.arancio118, 0.55, 0.55, -0.045, 1.02, 0.30, 0.03, 0, 0, 0, () => 1);
    scatola(anta, M.alluminio, 0.55, 2.50, 0, 1.10, 0.10, 0.09, 0, 0, 0, () => 0.94);
  } else {
    for (const sx of [0.06, 1.04])
      scatola(anta, M.alluminio, sx, 1.25, 0, 0.12, 2.50, 0.09, 0, 0, 0, () => 0.94);
    scatola(anta, M.alluminio, 0.55, 2.44, 0, 1.10, 0.12, 0.09, 0, 0, 0, () => 0.94);
    scatola(anta, M.alluminio, 0.55, 0.30, 0, 1.10, 0.60, 0.07, 0, 0, 0, () => 0.92);
    scatola(anta, M.vetro, 0.55, 1.62, 0, 0.88, 1.56, 0.045, 0, 0, 0, () => 1);
  }
  scatola(anta, M.arancio118, 0.55, 0.62, -0.055, 0.92, 0.24, 0.03, 0, 0, 0, () => 1);
  if (q === 2) { // croce/stella semplificata sul vetro: croce arancione
    scatola(anta, M.arancio118, 0.55, 1.86, -0.055, 0.13, 0.42, 0.025, 0, 0, 0, () => 1);
    scatola(anta, M.arancio118, 0.55, 1.86, -0.055, 0.42, 0.13, 0.025, 0, 0, 0, () => 1);
  }
  if (q > 0) tubo(anta, M.acciaio, [0.98, 0.82, -0.13], [0.98, 1.28, -0.13], 0.025, 8);
  if (q > 0) tubo(anta, M.acciaio, [0.98, 0.82, -0.13], [0.98, 0.82, -0.035], 0.02, 6);
  if (q > 0) tubo(anta, M.acciaio, [0.98, 1.28, -0.13], [0.98, 1.28, -0.035], 0.02, 6);
  scatola(g, M.alluminio, -0.04, 1.25, 0, 0.09, 2.56, 0.15, 0, 0, 0, () => 0.9);
  scatola(g, M.alluminio, 1.14, 1.25, 0, 0.09, 2.56, 0.15, 0, 0, 0, () => 0.9);
  scatola(g, M.alluminio, 0.55, 2.56, 0, 1.28, 0.10, 0.16, 0, 0, 0, () => 0.92);
  g.userData.apri = t => { anta.rotation.y = -t * 1.85; };
  g.userData.anta = anta;
  g.userData.apri(0);
  return g;
}
function sbarraPostazione(M, q) {
  const sb = new THREE.Group(); sb.name = 'sbarra';
  scatola(sb, M.bianco, 0, 0.55, 0, 0.42, 1.10, 0.42, 0, 0, 0, () => 0.92);
  scatola(sb, M.arancio118, 0, 0.88, -0.225, 0.30, 0.18, 0.04, 0, 0, 0, () => 1);
  scatola(sb, M.nero, 0, 1.14, 0, 0.34, 0.08, 0.34, 0, 0, 0, () => 0.9);
  const braccio = new THREE.Group(); braccio.position.set(0, 1.02, 0); sb.add(braccio);
  const n = q === 0 ? 1 : 5;
  for (let i = 0; i < n; i++)
    scatola(braccio, i % 2 ? M.arancio118 : M.bianco, -0.38 - (i + 0.5) * (3.35 / n), 0, 0,
      3.35 / n, 0.13, 0.055, 0, 0, 0, () => 0.97);
  if (q === 2) ellissoide(sb, M.arancio118, 0, 1.28, 0, 0.09, 0.09, 0.09, 10); // lampeggiante sbarra
  sb.userData.apri = t => { braccio.rotation.z = -t * 1.35; };
  sb.userData.braccio = braccio;
  return sb;
}
const POSTI_POSTAZIONE = [{ x: 4.7, z: -0.8, yaw: Math.PI / 2 }];
function postazione118(qualita) {
  const q = lod(qualita), M = materialiPostazione(); Q = q;
  const g = new THREE.Group(); g.name = 'postazione_118';
  const B = (mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) =>
    scatola(g, mat, x, y, z, sx, sy, sz, rx, ry, rz, (vx, vy) => 0.68 + 0.32 * clamp(vy / 2.6));
  /* lotto 14x10: piazzale, corsia ambulanza, verde */
  B(M.cementoScuro, 0, -0.06, 0, 14, 0.12, 10);
  B(M.asfalto, 4.7, 0.03, -1.0, 4.6, 0.06, 8.0); // corsia/posto mezzo
  B(M.cemento, -2.2, 0.03, -2.3, 9.6, 0.06, 5.4); // piazzale pedonale
  B(M.erba, -4.9, 0.035, 3.9, 4.2, 0.07, 2.2);
  if (q === 0) { // leggera: volumi, insegna, pensilina, porta, sbarra, totem
    B(M.avorio, -2.2, 1.75, 2.6, 8.8, 3.5, 4.4);
    B(M.tetto, -2.2, 3.65, 2.6, 9.3, 0.3, 4.8);
    B(M.insegnaPost, -2.2, 3.02, 0.32, 7.8, 0.82, 0.14);
    B(M.vetro, -2.2, 1.45, 0.36, 7.6, 2.2, 0.08);
    B(M.arancio118, -2.2, 0.48, 0.34, 8.8, 0.34, 0.10);
    const p = portaPostazione(M, 0); p.position.set(-2.75, 0, 0.32); g.add(p);
    B(M.cemento, 4.75, 3.72, -0.8, 3.9, 0.24, 7.2); // pensilina posto ambulanza
    B(M.giallo118, 4.75, 3.42, -4.42, 3.9, 0.42, 0.12);
    for (const [cx, cz] of [[3.05, -4.05], [6.45, -4.05], [6.45, 2.45]])
      B(M.alluminio, cx, 1.8, cz, 0.20, 3.6, 0.20);
    const sb = sbarraPostazione(M, 0); sb.position.set(6.55, 0, -4.62); g.add(sb);
    B(M.totem, -6.25, 1.75, -4.25, 0.72, 3.1, 0.14);
    B(M.bianco, 4.7, 0.09, -3.62, 2.9, 0.03, 0.16);
    return g;
  }
  /* edificio servizi 8,8x4,4 h3,5: vetrata fronte, interno visibile */
  B(M.pavimentoInt, -2.2, 0.07, 2.6, 8.55, 0.14, 4.15);
  B(M.interno, -2.2, 1.75, 4.72, 8.8, 3.5, 0.24); // fondo
  B(M.avorio, -6.55, 1.75, 2.6, 0.24, 3.5, 4.4); // fianco sinistro
  B(M.avorio, 2.15, 1.75, 2.6, 0.24, 3.5, 4.4); // fianco destro verso pensilina
  B(M.mattoni, -2.2, 0.34, 4.82, 8.9, 0.68, 0.18);
  B(M.mattoni, -6.68, 0.34, 2.6, 0.16, 0.68, 4.5);
  B(M.mattoni, 2.28, 0.34, 2.6, 0.16, 0.68, 4.5);
  // fronte: pilastri, vetrata, fascia arancione, insegna gialla
  for (const px of [-6.45, -4.35, -0.55, 1.15, 2.05]) B(M.cemento, px, 1.55, 0.42, 0.34, 3.1, 0.34);
  B(M.vetro, -5.4, 1.62, 0.40, 1.75, 2.35, 0.07);
  B(M.vetro, -1.45, 1.62, 0.40, 1.55, 2.35, 0.07);
  B(M.vetro, 0.35, 1.62, 0.40, 1.35, 2.35, 0.07);
  B(M.vetro, 1.62, 1.62, 0.40, 0.72, 2.35, 0.07);
  for (const mx of [-6.28, -4.52, -2.28, -0.72, 1.02, 1.98])
    B(M.alluminio, mx, 1.62, 0.34, 0.07, 2.42, 0.06);
  B(M.alluminio, -2.2, 2.84, 0.34, 8.65, 0.09, 0.08);
  B(M.arancio118, -2.2, 0.40, 0.34, 8.8, 0.34, 0.12);
  B(M.insegnaPost, -2.2, 3.18, 0.30, 8.15, 0.72, 0.16);
  B(M.nero, -2.2, 3.18, 0.40, 8.35, 0.88, 0.07);
  const porta = portaPostazione(M, q); porta.position.set(-3.72, 0, 0.36); g.add(porta);
  B(M.cemento, -3.15, 0.08, -0.25, 2.2, 0.16, 1.25); // soglia/rampa
  B(M.giallo118, -3.15, 0.17, -0.82, 2.2, 0.035, 0.18);
  // finestre fianco/fondo con telai in rilievo
  finestraEd(g, M, -6.72, 2.05, 1.7, 1.35, 1.25, -Math.PI / 2, q);
  finestraEd(g, M, -6.72, 2.05, 3.55, 1.35, 1.25, -Math.PI / 2, q);
  if (q === 2) {
    finestraEd(g, M, -4.8, 2.15, 4.80, 1.7, 1.25, 0, q);
    finestraEd(g, M, -0.4, 2.15, 4.80, 1.7, 1.25, 0, q);
    finestraEd(g, M, 2.32, 2.05, 3.7, 1.25, 1.25, Math.PI / 2, q);
  }
  /* tetto piano: parapetto, gronda, volumi tecnici, antenna, fotovoltaico */
  B(M.tetto, -2.2, 3.62, 2.6, 9.25, 0.26, 4.80);
  B(M.cemento, -2.2, 3.92, 0.28, 9.25, 0.42, 0.20);
  B(M.cemento, -2.2, 3.92, 4.88, 9.25, 0.42, 0.20);
  B(M.cemento, -6.72, 3.92, 2.6, 0.20, 0.42, 4.80);
  B(M.cemento, 2.32, 3.92, 2.6, 0.20, 0.42, 4.80);
  B(M.alluminio, -5.2, 3.98, 3.8, 1.7, 0.55, 1.15); // unità clima tetto
  cilindro(g, M.alluminio, 0.9, 4.05, 4.0, 0.34, 0.40, 0.75, 12); // estrattore
  if (q === 2) {
    for (let i = 0; i < 3; i++) { // pannelli fotovoltaici inclinati
      B(M.blu, -3.7 + i * 1.75, 4.02, 1.65, 1.58, 0.07, 1.12, -0.24);
      B(M.alluminio, -3.7 + i * 1.75, 3.86, 1.95, 1.58, 0.06, 0.08);
    }
    cilindro(g, M.acciaio, 1.75, 4.55, 4.45, 0.025, 0.045, 1.6, 8); // antenna radio
    tubo(g, M.acciaio, [1.55, 5.12, 4.45], [1.95, 5.12, 4.45], 0.016, 6);
    tubo(g, M.acciaio, [1.62, 4.88, 4.45], [1.88, 4.88, 4.45], 0.014, 6);
    for (const [px, pz] of [[-6.75, 0.25], [2.35, 0.25]]) // pluviali
      cilindro(g, M.alluminio, px, 1.8, pz, 0.05, 0.05, 3.6, 8);
  }
  /* interno: sala equipaggio, desk radio, riposo, armadietti, magazzino */
  bancoTriage(g, M, -0.7, 3.75, 0, null);
  B(M.lavagnaTurni, -3.9, 2.05, 4.56, 2.55, 1.28, 0.07);
  B(M.mappa, 0.65, 2.02, 4.56, 2.15, 1.34, 0.07);
  sedieAttesa(g, M, -5.25, 1.25, q === 2 ? 4 : 3, Math.PI);
  if (q === 2) {
    sedieAttesa(g, M, -1.15, 1.15, 3, Math.PI);
    lettoEd(g, M, -5.55, 3.65, Math.PI / 2); // branda riposo equipaggio
    // tavolo + sedie sala
    B(M.legno, -3.15, 0.76, 2.75, 1.65, 0.08, 0.95);
    for (const [lx, lz] of [[-3.85, 2.38], [-2.45, 2.38], [-3.85, 3.12], [-2.45, 3.12]])
      tubo(g, M.acciaio, [lx, 0.72, lz], [lx, 0.05, lz], 0.028, 6);
    // armadietti equipaggio sul fianco destro
    for (let i = 0; i < 4; i++) {
      const az = 1.15 + i * 0.72;
      B(M.bluArmadio, 1.78, 1.02, az, 0.48, 2.04, 0.64);
      B(M.nero, 1.52, 1.10, az, 0.035, 1.72, 0.50);
      B(M.giallo118, 1.50, 1.72, az, 0.03, 0.10, 0.34);
    }
    // scaffale magazzino + bombole ossigeno + zaini
    for (let i = 0; i < 3; i++) B(M.acciaio, 1.72, 0.45 + i * 0.62, 4.15, 0.55, 0.06, 1.25);
    for (let i = 0; i < 3; i++) {
      cilindro(g, M.verdeBombola, 1.72, 0.78, 3.78 + i * 0.36, 0.13, 0.13, 0.92, 12);
      cilindro(g, M.alluminio, 1.72, 1.30, 3.78 + i * 0.36, 0.055, 0.075, 0.16, 8);
    }
    for (let i = 0; i < 3; i++) B(M.arancio118, -6.05, 0.42 + i * 0.02, 2.45 + i * 0.55, 0.48, 0.62, 0.42);
    for (let i = 0; i < 4; i++) B(M.luce, -5.4 + i * 2.15, 3.38, 2.6, 1.55, 0.07, 0.32);
    B(M.nero, -0.7, 2.42, 4.56, 1.25, 0.78, 0.08); // monitor stato mezzi
    B(M.monitor, -0.7, 2.42, 4.51, 1.16, 0.68, 0.03);
  } else {
    barellaEd(g, M, -5.45, 3.55, Math.PI / 2);
    for (let i = 0; i < 3; i++) B(M.bluArmadio, 1.78, 1.02, 1.35 + i * 0.78, 0.48, 2.04, 0.66);
  }
  /* pensilina posto ambulanza: tetto, fascia 118, colonne, luci, stallo */
  B(M.cemento, 4.75, 3.78, -0.8, 3.95, 0.24, 7.25, 0.018);
  B(M.giallo118, 4.75, 3.46, -4.44, 3.95, 0.46, 0.14);
  B(M.targa118, 4.75, 3.46, -4.54, 0.78, 0.58, 0.06);
  B(M.arancio118, 2.82, 3.48, -0.8, 0.12, 0.42, 7.25);
  B(M.arancio118, 6.68, 3.48, -0.8, 0.12, 0.42, 7.25);
  B(M.targa118, 2.74, 3.48, -0.8, 0.05, 0.56, 0.76);
  B(M.targa118, 6.76, 3.48, -0.8, 0.05, 0.56, 0.76);
  for (const [cx, cz] of [[3.05, -4.08], [6.45, -4.08], [3.05, 2.48], [6.45, 2.48]]) {
    cilindro(g, M.alluminio, cx, 1.82, cz, 0.11, 0.13, 3.64, q === 2 ? 14 : 10);
    cilindro(g, M.cementoScuro, cx, 0.18, cz, 0.24, 0.28, 0.36, q === 2 ? 14 : 10);
    if (q === 2) B(M.giallo118, cx, 0.78, cz, 0.27, 0.22, 0.27); // fascia colonna
  }
  if (q === 2) {
    for (const lz of [-3.2, -0.8, 1.6]) B(M.luce, 4.75, 3.62, lz, 1.9, 0.07, 0.38);
    for (let i = 0; i < 5; i++) B(M.alluminio, 3.15 + i * 0.8, 3.93, -0.8, 0.09, 0.09, 7.0); // nervature tetto
    // colonnina ricarica/presa terra per il mezzo in sosta
    B(M.bluArmadio, 6.28, 0.62, 1.85, 0.42, 1.24, 0.34);
    B(M.nero, 6.28, 0.92, 1.66, 0.26, 0.34, 0.04);
    tubo(g, M.nero, [6.18, 0.72, 1.68], [5.85, 0.28, 1.35], 0.035, 8);
    tubo(g, M.nero, [5.85, 0.28, 1.35], [5.95, 0.08, 0.95], 0.035, 8);
  }
  for (const s of [-1, 1]) B(M.bianco, 4.7 + s * 1.48, 0.09, -0.8, 0.14, 0.03, 6.55);
  B(M.giallo118, 4.7, 0.09, -4.05, 2.95, 0.03, 0.18);
  B(M.giallo118, 4.7, 0.09, 2.45, 2.95, 0.03, 0.18);
  B(M.targa118, 4.7, 0.10, -3.35, 0.95, 0.03, 0.72); // 118 dipinto nello stallo
  for (const bx of [3.45, 5.95]) B(M.cementoScuro, bx, 0.16, 2.18, 0.72, 0.32, 0.22); // fermaruota
  const sb = sbarraPostazione(M, q); sb.position.set(6.58, 0, -4.62); g.add(sb);
  /* totem strada, verde, lampione, arredi esterni */
  B(M.cementoScuro, -6.18, 0.16, -4.25, 1.15, 0.32, 0.55);
  B(M.alluminio, -6.18, 1.92, -4.25, 1.06, 3.31, 0.14);
  B(M.totem, -6.18, 1.92, -4.345, 1.00, 3.25, 0.035);
  B(M.totem, -6.18, 1.92, -4.155, 1.00, 3.25, 0.035, 0, Math.PI);
  cilindro(g, M.acciaio, -6.18, 3.68, -4.25, 0.05, 0.05, 0.28, 8);
  if (q === 2) {
    alberoEd(g, M, -6.15, -2.85, q, 0.45);
    for (let i = 0; i < 7; i++) {
      const x = -5.7 + i * 1.35;
      if (x > -4.3 && x < -1.8) continue; // passaggio porta
      ellissoide(g, M.siepe, x, 0.40, -4.52, 0.72, 0.42, 0.42, 10);
    }
    cilindro(g, M.acciaio, 2.35, 2.3, -3.65, 0.05, 0.08, 4.6, 10); // lampione basso
    tubo(g, M.acciaio, [2.35, 4.6, -3.65], [2.35, 4.82, -4.55], 0.04, 8);
    B(M.luce, 2.35, 4.80, -4.68, 0.30, 0.09, 0.62);
    // panchina + rastrelliera bici + cestino
    B(M.legno, -5.55, 0.48, -1.25, 1.85, 0.09, 0.48);
    B(M.legno, -5.55, 0.86, -1.02, 1.85, 0.42, 0.08, -0.16);
    for (const s of [-1, 1]) B(M.acciaio, -5.55 + s * 0.78, 0.24, -1.25, 0.09, 0.48, 0.44);
    for (let i = 0; i < 4; i++)
      tubo(g, M.alluminio, [-0.7 + i * 0.55, 0.05, -4.55], [-0.7 + i * 0.55, 0.72, -4.55], 0.028, 8);
    cilindro(g, M.bluArmadio, -4.35, 0.42, -1.35, 0.27, 0.23, 0.84, 14);
    B(M.bianco, -6.55, 0.09, -2.2, 0.13, 0.03, 4.8); // bordo piazzale
    B(M.bianco, 2.45, 0.09, -4.72, 5.2, 0.03, 0.14); // linea arresto uscita
  } else {
    alberoEd(g, M, -6.15, -2.85, q, 0.45);
    for (let i = 0; i < 4; i++) ellissoide(g, M.siepe, -5.6 + i * 1.7, 0.40, -4.52, 0.78, 0.42, 0.42, 9);
  }
  return g;
}


export const MODELLI = {
  ambulanza: {
    crea: q => ambulanza(q ?? 'media'),
    larghezza: 2.05, profondita: 5.41, lunghezza: 5.41, altezza: 2.75,
  },
  aps: {
    crea: q => aps(q ?? 'media'),
    larghezza: 2.50, profondita: 6.30, lunghezza: 6.30, altezza: 3.30,
  },
  ospedale: {
    crea: q => ospedale(q ?? 'media'),
    larghezza: 48, profondita: 70, lunghezza: 70, altezza: 19.7,
    posti: POSTI_OSPEDALE,
    uscita: { x: 27, z: -16, yaw: Math.PI / 2 },
    risveglio: { x: 6.5, z: -6 },
  },
  pronto_soccorso: {
    crea: q => prontoSoccorso(q ?? 'media'),
    larghezza: 24, profondita: 26, lunghezza: 26, altezza: 8.45,
    posti: POSTI_PS,
    uscita: { x: 9, z: -11, yaw: Math.PI / 2 },
    risveglio: { x: 8.8, z: -3.4 },
  },
  postazione_118: {
    crea: q => postazione118(q ?? 'media'),
    larghezza: 10, profondita: 14, lunghezza: 14, altezza: 5.35,
    posti: POSTI_POSTAZIONE,
    uscita: { x: 4.7, z: -6.2, yaw: Math.PI / 2 },
    risveglio: { x: -3.15, z: -1.35 },
  },
};
