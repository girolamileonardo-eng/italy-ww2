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

export const MODELLI = {
  ambulanza: {
    crea: q => ambulanza(q ?? 'media'),
    larghezza: 2.05, profondita: 5.41, lunghezza: 5.41, altezza: 2.75,
  },
};
