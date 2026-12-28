// Interno degli aeroporti — La Rossa dei Borghi (contributi/gemini)
// Monta i modelli approvati di ./aeroporto.js e l'aereo di ./mezzi.js in un terminal completo,
// percorribile in prima persona da porta scorrevole -> atrio/check-in -> controlli sicurezza ->
// bar & negozio -> sala d'imbarco luminosa con 4 gate e pista/finger/aereo -> corridoio arrivi con
// ritiro bagagli rotante -> uscita.
// API identica a contributi/muse/metro.js: L.aeroInt = S con S.gruppo, S.su, S.entra, S.passo,
// S.camera, S.testo, S.usa, S.alVolo, S.voli, S.muto.
// Centro in x = 0, y = -600, z = 1500. Max 250.000 triangoli e 150 draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MODELLI as AERO } from './gemini-aeroporto.js';
import { MODELLI as MEZZI } from './gemini-mezzi.js';

const OX = 0, OY = -600, OZ = 1500;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function texCanvas(w, h, draw) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d', {willReadFrequently: true}), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function markInternal(obj) {
  obj.traverse(o => {
    o.userData.fermo = 0;
    o.userData.vd = 0;
    o.userData.no = 1;
  });
  return obj;
}

// Schiarisce i materiali troppo scuri della sala d'imbarco senza alterare gli altri moduli
function schiarisciSala(grp) {
  const seen = new Map();
  grp.traverse(o => {
    if (!o.isMesh) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    const cloned = ms.map(m => {
      if (!m) return m;
      const key = m.uuid;
      if (seen.has(key)) return seen.get(key);
      const nm = m.clone();
      if (nm.roughness !== undefined && !nm.transparent && !nm.emissiveMap) {
        nm.color = nm.color.clone().multiplyScalar(1.22);
        nm.emissive = new THREE.Color(0x28323e);
        nm.emissiveIntensity = 0.24;
      } else if (nm.emissiveMap) {
        nm.emissiveIntensity = 1.05;
      }
      seen.set(key, nm);
      return nm;
    });
    o.material = Array.isArray(o.material) ? cloned : cloned[0];
  });
}

// Helper per unire geometrie di raccordo/corridoio/pista per materiale (zero spreco di draw call!)
function buildMerged(parts, mats) {
  const g = new THREE.Group();
  for (const [k, list] of parts) {
    if (!list.length) continue;
    const norm = list.map(geo => {
      const ng = geo.index ? geo.toNonIndexed() : geo.clone();
      if (!ng.attributes.normal) ng.computeVertexNormals();
      const n = ng.attributes.position.count;
      if (!ng.attributes.uv) ng.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      if (!ng.attributes.color) {
        const pos = ng.attributes.position, nor = ng.attributes.normal;
        const c = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {
          const y = pos.getY(i), ny = nor.getY(i);
          let ao = 1.0;
          if (y < 0.65) ao *= 0.78 + 0.22 * Math.max(0, y / 0.65);
          if (ny < -0.4) ao *= 0.85;
          c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = ao;
        }
        ng.setAttribute('color', new THREE.BufferAttribute(c, 3));
      }
      for (const a of Object.keys(ng.attributes)) {
        if (a !== 'position' && a !== 'normal' && a !== 'uv' && a !== 'color') ng.deleteAttribute(a);
      }
      return ng;
    });
    const m = new THREE.Mesh(mergeGeometries(norm, false), mats[k]);
    m.receiveShadow = true;
    g.add(m);
  }
  return markInternal(g);
}

export function costruisciAeroportoInterno({ W, L, io, msg, mob, K }) {
  const G = new THREE.Group();
  G.name = 'aeroporto_interno';
  G.position.set(OX, OY, OZ);
  G.visible = false;
  W.grp.add(G);

  const infoMsg = (tit, txt, sec = 3.5) => { if (typeof msg === 'function') msg(tit, txt, sec); };

  // ==========================================================================
  // 1) ILLUMINAZIONE PROPRIA (a y = -600 il sole esterno non arriva!)
  // ==========================================================================
  G.add(new THREE.HemisphereLight(0xf6f9ff, 0x9ba3ad, 1.35));
  const dirPista = new THREE.DirectionalLight(0xfff7e8, 0.95);
  dirPista.position.set(16, 26, -54);
  dirPista.target.position.set(0, 0, -18);
  G.add(dirPista, dirPista.target);
  // Luci interne morbide in atrio, galleria commerciale, sala imbarco (schiarita!) e arrivi
  const luciSpec = [
    [0, 6.8, 12, 0xfff8ea, 1.4, 34],     // atrio check-in
    [-6, 6.2, 13, 0xfff8ec, 0.9, 24],    // check-in ovest
    [6, 6.2, 13, 0xfff8ec, 0.9, 24],     // check-in est
    [0, 5.2, -7, 0xfff4e0, 1.3, 28],     // controlli + bar & negozio
    [-6, 6.4, -23, 0xffffff, 1.85, 36],  // sala imbarco ovest (ben illuminata!)
    [6, 6.4, -23, 0xffffff, 1.85, 36],   // sala imbarco est (ben illuminata!)
    [0, 6.4, -28, 0xf2f8ff, 1.45, 30],   // zona gate / vetrata pista
    [19, 5.4, 2, 0xfff6e6, 1.35, 32],    // corridoio arrivi + ritiro bagagli
  ];
  for (const [lx, ly, lz, col, inten, dist] of luciSpec) {
    const p = new THREE.PointLight(col, inten, dist, 1.35);
    p.position.set(lx, ly, lz);
    G.add(p);
  }

  // ==========================================================================
  // 2) MATERIALI CONDIVISI PER RACCORDI, CORRIDOIO ARRIVI, PISTA E FONDALE CIELO
  // ==========================================================================
  const texPav = texCanvas(512, 512, (g) => {
    const r = rng(404);
    g.fillStyle = '#d4d8de'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const v = 208 + Math.round((r() - 0.5) * 14);
      g.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
    }
    g.strokeStyle = 'rgba(84,90,98,0.45)'; g.lineWidth = 2;
    for (let i = 0; i <= 8; i++) {
      g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke();
    }
  });
  texPav.repeat.set(6, 6);

  const texMuro = texCanvas(512, 512, (g) => {
    const r = rng(405);
    g.fillStyle = '#dfe3e8'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      g.fillStyle = 'rgba(70,76,84,0.22)'; g.fillRect(0, y, 512, 2);
    }
    for (let i = 0; i < 240; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(50,54,60,0.04)' : 'rgba(255,255,255,0.05)';
      g.fillRect(r() * 506, r() * 506, 4 + r() * 10, 4 + r() * 8);
    }
  });
  texMuro.repeat.set(3, 2);

  const texPista = texCanvas(512, 512, (g) => {
    const r = rng(406);
    g.fillStyle = '#565c64'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 700; i++) {
      const v = 74 + Math.round(r() * 32);
      g.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      g.fillRect(r() * 508, r() * 508, 2 + r() * 6, 2 + r() * 5);
    }
    // Linea gialla taxiway
    g.fillStyle = '#e5b828'; g.fillRect(0, 248, 512, 16);
  });
  texPista.repeat.set(8, 4);

  const texCielo = texCanvas(512, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#6ba6dc');
    gr.addColorStop(0.58, '#b5d6f2');
    gr.addColorStop(0.84, '#dfeaf2');
    gr.addColorStop(1, '#c4cfd8');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    // Nuvole morbide di giorno
    g.fillStyle = 'rgba(255,255,255,0.42)';
    for (const [cx, cy, rx, ry] of [[110, 140, 75, 22], [310, 110, 95, 26], [420, 185, 65, 18], [210, 200, 82, 20]]) {
      g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
    }
  });

  const makeCartello = (titolo, sub, bg = '#122b48', bar = '#eab838') => {
    const t = texCanvas(512, 128, (g) => {
      g.fillStyle = bg; g.fillRect(0, 0, 512, 128);
      g.fillStyle = bar; g.fillRect(0, 0, 512, 14); g.fillRect(0, 114, 512, 14);
      g.fillStyle = '#ffffff'; g.font = 'bold 42px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(titolo, 256, 52);
      g.fillStyle = '#ffd866'; g.font = 'bold 24px sans-serif';
      g.fillText(sub, 256, 92);
    });
    return new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide });
  };

  const M_ENV = {
    pav:   new THREE.MeshStandardMaterial({ map: texPav, roughness: 0.34, metalness: 0.10, vertexColors: true }),
    muro:  new THREE.MeshStandardMaterial({ map: texMuro, roughness: 0.65, metalness: 0.08, vertexColors: true }),
    soff:  new THREE.MeshStandardMaterial({ color: 0xeaf0f6, roughness: 0.60, metalness: 0.08, vertexColors: true }),
    pista: new THREE.MeshStandardMaterial({ map: texPista, roughness: 0.88, metalness: 0.04, vertexColors: true }),
    luce:  new THREE.MeshBasicMaterial({ color: 0xfffef5 }),
    cielo: new THREE.MeshBasicMaterial({ map: texCielo, side: THREE.BackSide, fog: false }),
    scuro: new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.60, metalness: 0.45, vertexColors: true }),
  };

  // ==========================================================================
  // 3) MONTAGGIO MODULI APPROVATI DI aeroporto.js + AEROPLANO SULLA PISTA
  // ==========================================================================
  const addMod = (nome, q, x, y, z, ry = 0, nascondi = []) => {
    const obj = AERO[nome].crea(q);
    obj.position.set(x, y, z);
    obj.rotation.y = ry;
    for (const h of nascondi) {
      const ch = obj.getObjectByName(h);
      if (ch) ch.visible = false;
    }
    markInternal(obj);
    G.add(obj);
    return obj;
  };

  // A) ATRIO CHECK-IN (x: -12..+12, z: 0..+24, centro z = +12)
  // Togliamo parete_nord per aprire verso i controlli sicurezza!
  const mAtrio = addMod('atrio', 'alta', 0, 0, 12, 0, ['parete_nord']);
  const antaSx = mAtrio.getObjectByName('anta_sx');
  const antaDx = mAtrio.getObjectByName('anta_dx');
  let porteOpen = 0;

  // 6 Banchi Check-in (3 a ovest x=-8.5, 3 a est x=+8.5) + nastri bagagli animati!
  const checkZ = [16.8, 12.2, 7.6];
  for (const cz of checkZ) {
    addMod('banco_checkin', 'media', -8.6, 0, cz,  Math.PI / 2);
    addMod('banco_checkin', 'media',  8.6, 0, cz, -Math.PI / 2);
  }
  addMod('nastro_bagagli', 'media', -10.5, 0, 12.2, Math.PI / 2);
  addMod('nastro_bagagli', 'media',  10.5, 0, 12.2, Math.PI / 2);

  // Valigie animate che scorrono sui nastri dei banchi check-in!
  const valGeo = new THREE.BoxGeometry(0.56, 0.30, 0.42);
  const valCols = [0x8c242a, 0x24426e, 0x2d5e3a, 0xc47e28, 0x4a525c, 0xa88626];
  const valCheck = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(valGeo, new THREE.MeshStandardMaterial({ color: valCols[i], roughness: 0.52, metalness: 0.12 }));
    markInternal(m);
    G.add(m);
    valCheck.push({ m, side: i < 3 ? -1 : 1, phase: (i % 3) / 3 });
  }

  // Grande tabellone voli centrale in atrio (rivolto verso chi entra da +Z) + 2 carrelli + 2 panchine
  const tabAtrio = addMod('tabellone_voli', 'alta', 0, 0, 10.6, 0);
  addMod('carrello_bagagli', 'media', -4.2, 0, 21.0, 0.35);
  addMod('carrello_bagagli', 'media',  4.2, 0, 21.0, -0.35);
  addMod('panchina_attesa', 'media', -9.0, 0, 3.6, 0);
  addMod('panchina_attesa', 'media',  9.0, 0, 3.6, 0);

  // B) GALLERIA CONTROLLI SICUREZZA + NEGOZIO + BAR (x: -12..+12, z: -14..0)
  // 2 varchi controllo sicurezza a z = -2.6 (archi metal detector a x = -4.9 e x = +3.1!)
  addMod('controllo_sicurezza', 'alta', -4.0, 0, -2.6, 0);
  addMod('controllo_sicurezza', 'alta',  4.0, 0, -2.6, 0);
  // Spie luminose metal detector (lampeggiano VERDE quando il giocatore ci passa attraverso!)
  const matLed1 = new THREE.MeshBasicMaterial({ color: 0x88a8c4 });
  const matLed2 = new THREE.MeshBasicMaterial({ color: 0x88a8c4 });
  const led1 = markInternal(new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.14, 0.10), matLed1));
  led1.position.set(-4.91, 2.46, -2.18); G.add(led1);
  const led2 = markInternal(new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.14, 0.10), matLed2));
  led2.position.set(3.09, 2.46, -2.18); G.add(led2);

  // Negozio a sinistra (x = -8.6, z = -9.6) e Bar a destra (x = +8.6, z = -9.6), rivolti verso la galleria centrale!
  addMod('negozio', 'alta', -8.8, 0, -9.6,  Math.PI / 2);
  addMod('bar',     'alta',  8.6, 0, -9.6, -Math.PI / 2);

  // C) SALA D'IMBARCO LUMINOSA (x: -12..+12, z: -32..-14, centro z = -23)
  // Togliamo parete_sud (collegata alla galleria) e parete_est (collegata al corridoio arrivi!)
  const mSala = addMod('sala_imbarco', 'alta', 0, 0, -23, 0, ['parete_sud', 'parete_est']);
  schiarisciSala(mSala); // SCHIARITA come richiesto!

  // 4 Gate (A1..A4) lungo la vetrata nord verso la pista!
  const GATE_X = [-8.6, -2.9, 2.9, 8.6];
  const GATE_NAMES = ['A1', 'A2', 'A3', 'A4'];
  GATE_X.forEach(gx => addMod('gate', 'media', gx, 0, -30.4, 0));

  // Secondo tabellone voli in sala d'imbarco (rivolto verso chi arriva dalla galleria!)
  const tabSala = addMod('tabellone_voli', 'media', -7.8, 0, -16.8, Math.PI / 4);

  // FUORI DALLA VETRATA NORD (z < -32): finger agganciato al Gate A2/A3 + aereo di linea parcheggiato!
  addMod('finger', 'media', -1.8, 0, -39.5, -Math.PI / 2);
  if (MEZZI && MEZZI.aereo_linea) {
    const aereo = MEZZI.aereo_linea.crea('media');
    aereo.position.set(1.5, 0, -56.5);
    aereo.rotation.y = 0.24;
    markInternal(aereo);
    G.add(aereo);
  }

  // D) CORRIDOIO ARRIVI & RITIRO BAGAGLI (x: +12..+26, z: -32..+24)
  // Ritiro bagagli centrato a (19.0, 0, 2.0), orientato lungo Z!
  addMod('ritiro_bagagli', 'alta', 19.0, 0, 2.0, Math.PI / 2);
  // 6 valigie extra animate che girano sull'ovale del nastro ritiro bagagli!
  const valRitiro = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(valGeo, new THREE.MeshStandardMaterial({ color: valCols[(i + 2) % valCols.length], roughness: 0.48, metalness: 0.15 }));
    markInternal(m);
    G.add(m);
    valRitiro.push({ m, t: i / 6 });
  }
  addMod('panchina_attesa', 'media', 13.6, 0, 6.0, Math.PI / 2);
  addMod('carrello_bagagli', 'media', 13.6, 0, 15.5, -0.4);

  // ==========================================================================
  // 4) INVOLUCRO ARCHITETTONICO DI RACCORDO, CORRIDOIO ARRIVI, PISTA E FONDALE CIELO (ZERO BUCHI!)
  // ==========================================================================
  const envParts = new Map();
  const addEnv = (k, geo) => { if (!envParts.has(k)) envParts.set(k, []); envParts.get(k).push(geo); };
  const eBox = (k, w, h, d, x, y, z) => addEnv(k, new THREE.BoxGeometry(w, h, d).translate(x, y, z));

  // Galleria centrale (x: -12..+12, z: -14..0, h = 6.4)
  eBox('pav',  24.2, 0.08, 14.2, 0, 0.01, -7.0);
  eBox('soff', 24.4, 0.24, 14.4, 0, 6.48, -7.0);
  eBox('muro', 0.30, 6.6, 14.2, -12.0, 3.3, -7.0);
  // Parete est della galleria (tra atrio/galleria e corridoio arrivi: x = +12, z = -14..0)
  eBox('muro', 0.30, 6.6, 14.2,  12.0, 3.3, -7.0);
  // Chiusura fascia superiore sopra z = 0 tra atrio (h=9) e galleria (h=6.4) e tra galleria e sala imbarco (h=8)
  eBox('muro', 24.4, 2.8, 0.28, 0, 7.8,  0.0);
  eBox('muro', 24.4, 2.0, 0.28, 0, 7.3, -14.0);
  // Luci a soffitto galleria
  for (const lz of [-11.5, -7.0, -2.5]) {
    eBox('luce', 9.0, 0.06, 0.45, 0, 6.32, lz);
  }

  // Corridoio Arrivi & Ritiro Bagagli (x: +12..+26, z: -32..+24, h = 6.2; varco dalla sala imbarco a z = -23..-16!)
  eBox('pav',  14.2, 0.08, 56.2, 19.0, 0.01, -4.0);
  eBox('soff', 14.4, 0.24, 56.4, 19.0, 6.32, -4.0);
  eBox('muro', 0.32, 6.5, 56.4, 26.0, 3.25, -4.0);  // parete est esterna
  eBox('muro', 14.4, 6.5, 0.32, 19.0, 3.25, -32.0); // parete nord corridoio arrivi
  // Parete ovest del tratto sala imbarco -> arrivi con ampio varco aperto (z = -24..-16 libero!)
  eBox('muro', 0.32, 8.0, 8.2, 12.0, 4.0, -28.0);
  eBox('muro', 0.32, 8.0, 2.4, 12.0, 4.0, -15.0);
  eBox('muro', 0.32, 2.2, 9.0, 12.0, 7.0, -20.0);
  // Parete sud corridoio arrivi con portale uscita (z = +24, varco 4.4 m centrato a x = 19!)
  eBox('muro', 4.8, 6.4, 0.32, 14.4, 3.2, 24.0);
  eBox('muro', 4.8, 6.4, 0.32, 23.6, 3.2, 24.0);
  eBox('muro', 4.6, 3.1, 0.32, 19.0, 4.85, 24.0);
  eBox('scuro', 4.6, 0.22, 0.38, 19.0, 3.32, 24.0);
  // Plafoniere corridoio arrivi
  for (let lz = -26; lz <= 20; lz += 7.5) eBox('luce', 4.6, 0.06, 0.42, 19.0, 6.16, lz);

  // PIAZZALE ESTERNO + PISTA + CUPOLA CIELO (così dalle vetrate nord, sud, est e ovest NON si vede MAI il vuoto!)
  eBox('pista', 180, 0.10, 180, 0, -0.06, -10);
  const skyGeo = new THREE.SphereGeometry(125, 24, 16);
  skyGeo.translate(0, 10, -10);
  addEnv('cielo', skyGeo);

  G.add(buildMerged(envParts, M_ENV));

  // Cartelli direzionali chiari (ARRIVI / USCITA / SICUREZZA / NOME AEROPORTO aggiornabile!)
  const makeSignMesh = (mat, w, h, x, y, z, ry = 0) => {
    const m = markInternal(new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat));
    m.position.set(x, y, z); m.rotation.y = ry; G.add(m); return m;
  };
  makeSignMesh(makeCartello('CONTROLLI SICUREZZA ↑', 'IMBARCO  •  GATE A1 - A4'), 4.6, 0.85, 0, 5.2, 0.4, 0);
  makeSignMesh(makeCartello('ARRIVI & RITIRO BAGAGLI →', 'USCITA TERMINAL'), 4.2, 0.78, 11.7, 4.6, -20.0, -Math.PI / 2);
  makeSignMesh(makeCartello('USCITA  ↑', 'TAXI  •  AUTOBUS  •  METRO', '#1a5a36', '#f2c844'), 4.4, 0.82, 19.0, 4.1, 23.7, Math.PI);
  makeSignMesh(makeCartello('USCITA  ↑', 'PIAZZALE PARTENZE', '#1a5a36', '#f2c844'), 4.2, 0.78, 0, 4.2, 23.6, Math.PI);

  // Insegna dinamica col NOME dell'aeroporto corrente (cambia in S.entra(aeroporto)!)
  const nomCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  let nomTex = null;
  const disegnaNome = (nome) => {
    if (!nomCanvas) return;
    nomCanvas.width = 1024; nomCanvas.height = 192;
    const g = nomCanvas.getContext('2d');
    g.fillStyle = '#102742'; g.fillRect(0, 0, 1024, 192);
    g.fillStyle = '#eab838'; g.fillRect(0, 0, 1024, 18); g.fillRect(0, 174, 1024, 18);
    g.fillStyle = '#ffffff'; g.font = 'bold 64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(nome || 'AEROPORTO').toUpperCase(), 512, 82);
    g.fillStyle = '#ffd65c'; g.font = 'bold 30px sans-serif';
    g.fillText('PARTENZE  •  CHECK-IN  •  ARRIVI', 512, 140);
    if (nomTex) nomTex.needsUpdate = true;
  };
  if (nomCanvas) {
    nomTex = new THREE.CanvasTexture(nomCanvas);
    nomTex.colorSpace = THREE.SRGBColorSpace;
    disegnaNome('Aeroporto dei Tre Comuni');
    makeSignMesh(new THREE.MeshBasicMaterial({ map: nomTex }), 6.6, 1.15, 0, 5.2, 18.0, 0);
  }

  // ==========================================================================
  // 5) ZONE CAMMINABILI E OSTACOLI (zero incastri, zero compenetrazioni!)
  // ==========================================================================
  const ZONE = [
    { x0: -11.4, x1: 11.4, z0: 0.0, z1: 23.4 },     // atrio check-in
    { x0: -11.4, x1: 11.4, z0: -14.2, z1: 0.2 },    // galleria controlli + bar + negozio
    { x0: -11.4, x1: 11.4, z0: -31.2, z1: -13.8 },  // sala d'imbarco
    { x0: 11.0,  x1: 13.0, z0: -23.6, z1: -16.4 },  // passaggio sala imbarco -> arrivi
    { x0: 12.6,  x1: 25.4, z0: -31.2, z1: 23.4 },   // corridoio arrivi & ritiro bagagli -> uscita
  ];
  // Ostacoli rettangolari (AABB con margine 0.35 m) e cilindrici (colonne)
  const AABB = [
    // 6 banchi check-in + nastri laterali
    { x0: -11.6, x1: -7.2, z0: 5.8, z1: 18.8 },
    { x0:   7.2, x1: 11.6, z0: 5.8, z1: 18.8 },
    // Tabellone centrale atrio + 2 panchine atrio
    { x0: -3.1, x1: 3.1, z0: 10.0, z1: 11.2 },
    { x0: -10.6, x1: -7.4, z0: 3.1, z1: 4.1 },
    { x0:  7.4, x1: 10.6, z0: 3.1, z1: 4.1 },
    // Scanner X-ray controlli sicurezza (lasciando liberi gli archi metal detector a x=-4.9 e x=+3.1 e il centro x=0!)
    { x0: -3.7, x1: -1.7, z0: -5.0, z1: -0.2 },
    { x0:  4.3, x1:  6.3, z0: -5.0, z1: -0.2 },
    // Negozio (sinistra) e Bar (destra) — lasciano 11 m di passaggio centrale + fronte accessibile!
    { x0: -11.6, x1: -6.3, z0: -12.8, z1: -6.4 },
    { x0:   6.4, x1: 11.6, z0: -12.6, z1: -6.6 },
    // 4 File di poltrone dentro sala_imbarco (a z = -28.4 e z = -22.4, x = ±6.2)
    { x0: -8.2, x1: -4.2, z0: -29.0, z1: -27.8 },
    { x0:  4.2, x1:  8.2, z0: -29.0, z1: -27.8 },
    { x0: -8.2, x1: -4.2, z0: -23.0, z1: -21.8 },
    { x0:  4.2, x1:  8.2, z0: -23.0, z1: -21.8 },
    // Ritiro bagagli ovale nel corridoio arrivi (lascia 4 m liberi tutto intorno!)
    { x0: 16.7, x1: 21.3, z0: -3.4, z1: 7.4 },
    // Panchina e carrelli bagagli (atrio e arrivi): niente passaggio attraverso
    { x0: 13.1, x1: 14.1, z0: 4.8, z1: 7.2 },
    { x0: 13.0, x1: 14.2, z0: 14.9, z1: 16.1 },
    { x0: -4.9, x1: -3.5, z0: 20.4, z1: 21.6 },
    { x0:  3.5, x1:  4.9, z0: 20.4, z1: 21.6 },
  ];
  const COLONNE = [
    [-6.8, 6.2], [6.8, 6.2], [-6.8, 17.8], [6.8, 17.8], // colonne atrio
    [-6.2, -25.8], [6.2, -25.8], [-6.2, -19.4], [6.2, -19.4], // colonne sala imbarco
  ];

  const libero = (x, z) => {
    let ok = false;
    for (const zn of ZONE) {
      if (x >= zn.x0 && x <= zn.x1 && z >= zn.z0 && z <= zn.z1) { ok = true; break; }
    }
    if (!ok) return false;
    for (const o of AABB) {
      if (x > o.x0 - 0.35 && x < o.x1 + 0.35 && z > o.z0 - 0.35 && z < o.z1 + 0.35) return false;
    }
    for (const [cx, cz] of COLONNE) {
      if ((x - cx) ** 2 + (z - cz) ** 2 < 1.05 * 1.05) return false;
    }
    return true;
  };

  // ==========================================================================
  // 6) VITA: 30 PERSONE IN L.F.strati.aeroporto (fila check-in, trolley, controllo, sedute, bar, tabelloni, passeggio)
  // ==========================================================================
  const PERS = [];
  const RIGHE = [];
  const addPers = (tipo, stato, x, z, dir, extra = {}) => {
    PERS.push({
      tipo, stato, x, z, y: 0, dir,
      clip: stato === 'cammina' ? 'cammina' : (tipo % 3 === 0 ? 'parla' : 'fermo'),
      fase: (PERS.length * 0.29) % 1,
      ...extra,
    });
    RIGHE.push([tipo, 0, 0, 0, 0, null, null, 1]);
  };
  // 6 passeggeri in fila ai banchi check-in (guardano i banchi, mai dentro gli ostacoli!)
  addPers(1, 'coda', -6.2, 16.8, Math.PI);
  addPers(2, 'coda', -5.2, 16.5, Math.PI);
  addPers(3, 'coda', -6.2, 12.2, Math.PI);
  addPers(4, 'coda',  6.2, 16.8, 0);
  addPers(5, 'coda',  5.2, 12.2, 0);
  addPers(6, 'coda',  6.2,  7.6, 0);
  // 3 davanti al tabellone voli atrio e sala
  addPers(7, 'tabellone', -1.4, 13.0, -Math.PI / 2);
  addPers(8, 'tabellone',  0.8, 13.4, -Math.PI / 2);
  addPers(9, 'tabellone', -6.0, -15.4, -Math.PI * 0.75);
  // 4 ai controlli sicurezza
  addPers(2, 'controllo', -4.9,  0.4, -Math.PI / 2);
  addPers(5, 'controllo', -4.9,  1.6, -Math.PI / 2);
  addPers(8, 'controllo',  3.1,  0.6, -Math.PI / 2);
  addPers(3, 'controllo',  3.1, -5.2, -Math.PI / 2);
  // 4 al bar e al negozio
  addPers(4, 'bar',  5.4, -9.8, 0);
  addPers(6, 'bar',  5.4, -8.5, 0);
  addPers(9, 'negozio', -5.4, -9.6, Math.PI);
  addPers(1, 'negozio', -5.4, -10.8, Math.PI);
  // 6 in attesa seduti / vicino alle poltrone in sala d'imbarco (fuori dagli AABB!)
  addPers(3, 'attesa', -6.8, -27.2, -Math.PI / 2);
  addPers(7, 'attesa', -5.2, -27.2, -Math.PI / 2);
  addPers(2, 'attesa',  5.4, -27.2, -Math.PI / 2);
  addPers(5, 'attesa',  7.0, -27.2, -Math.PI / 2);
  addPers(8, 'attesa', -5.8, -21.2,  Math.PI / 2);
  addPers(1, 'attesa',  6.0, -21.2,  Math.PI / 2);
  // 2 al ritiro bagagli
  addPers(4, 'ritiro', 15.6, 2.0, 0);
  addPers(9, 'ritiro', 22.4, 3.2, Math.PI);
  // 5 passeggeri che camminano lungo rotte sicure (zero collisioni!)
  const rotte = [
    [[0, 20], [0, 14.5], [-4.9, 2], [-4.9, -6], [0, -16], [0, -26], [0, -16], [0, 14.5]],
    [[3.1, 18], [3.1, 2], [3.1, -6], [2.5, -18], [2.5, -27], [2.5, -15], [3.1, 5]],
    [[-3.2, 19], [2.8, 19], [2.8, 14], [-3.2, 14]],
    [[14.8, -20], [14.8, 14], [23.2, 14], [23.2, -14], [14.8, -14]],
    [[10.0, -20], [15.0, -20], [15.0, -6], [15.0, 16], [22.5, 16], [22.5, -20]],
  ];
  rotte.forEach((wp, i) => {
    addPers((i % 9) + 1, 'cammina', wp[0][0], wp[0][1], 0, { wp, wi: 1, vel: 1.15 + (i % 3) * 0.14 });
  });

  const svuotaPersone = () => { if (L.F && L.F.strati) L.F.strati.aeroporto = []; };

  const aggiornaPersone = (dt) => {
    for (const p of PERS) {
      if (p.stato === 'cammina') {
        const tgt = p.wp[p.wi];
        const dx = tgt[0] - p.x, dz = tgt[1] - p.z, dist = Math.hypot(dx, dz);
        if (dist < 0.25) {
          p.wi = (p.wi + 1) % p.wp.length;
        } else {
          const step = Math.min(dist, p.vel * dt);
          p.x += (dx / dist) * step;
          p.z += (dz / dist) * step;
          p.dir = Math.atan2(dz, dx);
        }
        p.clip = 'cammina';
      }
      const dur = (L.F && L.F.durata) ? L.F.durata(p.tipo, p.clip) : 1;
      p.fase = (p.fase + dt / Math.max(dur, 0.01)) % 1;
    }
    if (!L.F) return;
    L.F.strati = L.F.strati || {};
    for (let i = 0; i < PERS.length; i++) {
      const p = PERS[i], r = RIGHE[i];
      r[0] = p.tipo;
      r[1] = OX + p.x;
      r[2] = OY + p.y;
      r[3] = OZ + p.z;
      r[4] = Math.atan2(Math.sin(p.dir), Math.cos(p.dir));
      r[5] = L.F.riga ? L.F.riga(p.tipo, p.clip, p.fase) : null;
      r[6] = null;
      r[7] = 1;
    }
    RIGHE.length = PERS.length;
    L.F.strati.aeroporto = RIGHE;
  };

  // ==========================================================================
  // 7) SUONI PROCEDURALI WEB AUDIO (brusio basso, annunci din-don, bip metal detector, cassa; rispetta S.muto)
  // ==========================================================================
  let AC = null, ambG = null, tAnn = 14;
  const audioPronto = () => {
    try {
      if (typeof window === 'undefined') return;
      if (!AC) {
        AC = new (window.AudioContext || window.webkitAudioContext)();
        const buf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
        const d = buf.getChannelData(0);
        let u = 0;
        for (let i = 0; i < d.length; i++) { u = (u + 0.03 * (Math.random() * 2 - 1)) / 1.03; d[i] = u * 2.4; }
        const src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
        const flt = AC.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 420; flt.Q.value = 0.8;
        ambG = AC.createGain(); ambG.gain.value = 0;
        src.connect(flt).connect(ambG).connect(AC.destination);
        src.start();
      }
      if (AC.state === 'suspended') AC.resume();
    } catch (e) {}
  };

  const nota = (freq, delay, dur, vol = 0.06) => {
    if (!AC || S.muto) return;
    try {
      const t = AC.currentTime + delay;
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(AC.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  };
  const suonoAnnuncio = () => { nota(523.25, 0, 0.24, 0.05); nota(659.25, 0.22, 0.24, 0.05); nota(783.99, 0.44, 0.36, 0.055); };
  const suonoVerde = () => { nota(987.77, 0, 0.10, 0.07); nota(1318.5, 0.11, 0.16, 0.07); };
  const suonoAcquisto = () => { nota(740, 0, 0.08, 0.06); nota(1108.7, 0.09, 0.18, 0.06); };

  // ==========================================================================
  // 8) STATO & INTERAZIONI (S.su, S.entra, S.passo, S.camera, S.testo, S.usa, S.alVolo, S.voli, S.muto)
  // ==========================================================================
  let aeroCorrente = null;
  let flash1 = 0, flash2 = 0, inArco1 = false, inArco2 = false;
  let tempo = 0;

  const S = L.aeroInt = {
    gruppo: G,
    su: null,
    alVolo: null,
    muto: false,
  };

  // Aggiorna entrambi i tabelloni voli (atrio + sala imbarco)
  S.voli = (lista) => {
    const righe = Array.isArray(lista) && lista.length
      ? lista.map(v => `${String(v.ora || '--:--').padEnd(5)} ${String(v.destinazione || '').toUpperCase().slice(0, 17).padEnd(18)} ${String(v.gate || '').padEnd(4)} ${String(v.stato || '')}`)
      : null;
    if (tabAtrio && tabAtrio.userData.scrivi) tabAtrio.userData.scrivi(righe);
    if (tabSala && tabSala.userData.scrivi) tabSala.userData.scrivi(righe);
  };

  const syncIo = () => {
    const u = S.su;
    if (!u) return;
    io.x = OX + u.x;
    io.y = OY + u.y;
    io.z = OZ + u.z;
    io.yaw = L.cy;
    io.v = 0; io.vy = 0;
  };

  S.entra = (aeroporto) => {
    if (S.su) return;
    aeroCorrente = aeroporto || { n: 'Aeroporto dei Tre Comuni', x: io.x, z: io.z, uscita: { x: io.x, z: io.z, a: 0 } };
    audioPronto();
    disegnaNome(aeroCorrente.n);
    S.su = { n: aeroCorrente.n, x: 0, z: 21.8, y: 0 };
    G.visible = true;
    L.zoom = 0;
    L.cy = Math.PI / 2; // guarda verso -Z (atrio e banchi check-in!)
    L.cp = -0.04;
    syncIo();
    suonoAnnuncio();
    infoMsg(aeroCorrente.n, 'Benvenuto in aeroporto: check-in, controlli, bar e gate A1-A4.', 4);
  };

  const esci = () => {
    if (!S.su) return;
    const a = aeroCorrente;
    S.su = null;
    svuotaPersone();
    G.visible = false;
    if (ambG && AC) ambG.gain.setTargetAtTime(0, AC.currentTime, 0.12);
    const ux = a && a.uscita ? a.uscita.x : (a ? a.x : 0);
    const uz = a && a.uscita ? a.uscita.z : (a ? a.z : 0);
    const ua = a && a.uscita && a.uscita.a !== undefined ? a.uscita.a : 0;
    io.x = ux; io.z = uz; io.y = (typeof io.y === 'number' && !isNaN(io.y)) ? Math.max(0, io.y) : 0;
    if (a && a.uscita && Number.isFinite(a.uscita.y)) io.y = a.uscita.y;
    else if (W && typeof W.suolo === 'function') io.y = W.suolo(ux, uz) + 0.1;
    else if (L && typeof L.suolo === 'function') io.y = L.suolo(ux, uz) + 0.1;
    else io.y = 0.1;
    io.vy = 0; io.v = 0;
    L.cy = ua; L.cp = -0.10;
    infoMsg(a ? a.n : 'Aeroporto', 'Sei uscito dal terminal.', 3);
  };

  const nearGate = (u) => {
    if (u.z > -27.2) return -1;
    for (let i = 0; i < GATE_X.length; i++) {
      if (Math.abs(u.x - GATE_X[i]) < 2.2) return i;
    }
    return -1;
  };
  const nearBar = (u) => u.x > 4.2 && u.x < 7.5 && u.z > -12.8 && u.z < -6.4;
  const nearNegozio = (u) => u.x < -4.2 && u.x > -7.5 && u.z > -12.8 && u.z < -6.4;
  const nearUscita = (u) => (Math.abs(u.x) < 3.4 && u.z > 21.4) || (Math.abs(u.x - 19.0) < 3.2 && u.z > 21.4);

  S.testo = () => {
    const u = S.su;
    if (!u) return '';
    const pfx = mob ? '' : 'E: ';
    if (nearUscita(u)) return pfx + 'esci dall\'aeroporto';
    const gi = nearGate(u);
    if (gi >= 0) return pfx + 'imbarcati al Gate ' + GATE_NAMES[gi];
    if (nearBar(u)) return pfx + 'compra caffè al bar (€3, +15 energia)';
    if (nearNegozio(u)) return pfx + 'compra souvenir in bottega (€8)';
    return '';
  };

  S.usa = () => {
    const u = S.su;
    if (!u) return;
    audioPronto();
    if (nearUscita(u)) { esci(); return; }
    const gi = nearGate(u);
    if (gi >= 0) {
      suonoAnnuncio();
      if (typeof S.alVolo === 'function') S.alVolo(u.n);
      else infoMsg('Gate ' + GATE_NAMES[gi], 'Imbarco avviato da ' + u.n + '.', 3.5);
      return;
    }
    if (nearBar(u)) {
      const soldi = typeof io.soldi === 'number' ? io.soldi : 50;
      if (soldi < 3) { infoMsg('Caffè Partenze', 'Servono €3 per un espresso.', 2.5); return; }
      if (typeof io.soldi === 'number') io.soldi -= 3;
      if (typeof io.hp === 'number') io.hp = Math.min(100, io.hp + 15);
      suonoAcquisto();
      infoMsg('Caffè Partenze', 'Espresso caldo servito! Energia ricaricata.', 2.8);
      return;
    }
    if (nearNegozio(u)) {
      const soldi = typeof io.soldi === 'number' ? io.soldi : 50;
      if (soldi < 8) { infoMsg('Bottega dell\'Aeroporto', 'Servono €8 per questo acquisto.', 2.5); return; }
      if (typeof io.soldi === 'number') io.soldi -= 8;
      suonoAcquisto();
      infoMsg('Bottega dell\'Aeroporto', 'Acquisto effettuato! Buon viaggio.', 2.8);
    }
  };

  S.passo = (dt, mx = 0, my = 0) => {
    const u = S.su;
    if (!u) return false;
    if (typeof io.hp === 'number' && io.hp <= 0) { esci(); return false; }
    dt = clamp(Number(dt) || 0, 0, 0.05);
    tempo += dt;

    // 1) Movimento prima persona con collisioni morbide asse per asse (identico a metro.js!)
    const c = Math.cos(L.cy || 0), s = Math.sin(L.cy || 0);
    // look direction = (cos(cy), -sin(cy)); right direction = (sin(cy), cos(cy))
    let vx = c * (my || 0) + s * (mx || 0);
    let vz = -s * (my || 0) + c * (mx || 0);
    const vl = Math.hypot(vx, vz);
    if (vl > 0.001) {
      vx /= Math.max(1, vl); vz /= Math.max(1, vl);
      const vel = (K && K.shift) ? 5.6 : 3.4;
      let dx = vx * vel * dt, dz = vz * vel * dt;
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.10));
      dx /= steps; dz /= steps;
      for (let i = 0; i < steps; i++) {
        if (libero(u.x + dx, u.z)) u.x += dx;
        if (libero(u.x, u.z + dz)) u.z += dz;
      }
    }

    // 2) Porte scorrevoli automatiche all'ingresso (z = +24)
    const vicinoPorta = Math.abs(u.x) < 3.6 && u.z > 20.5;
    porteOpen = clamp(porteOpen + (vicinoPorta ? dt * 2.2 : -dt * 1.8), 0, 1);
    if (antaSx) antaSx.position.x = -porteOpen * 1.95;
    if (antaDx) antaDx.position.x =  porteOpen * 1.95;

    // 3) Metal detector controlli sicurezza: lampeggia VERDE + bip quando passi sotto uno dei 2 archi!
    const now1 = Math.abs(u.x + 4.91) < 0.85 && Math.abs(u.z + 2.6) < 0.95;
    const now2 = Math.abs(u.x - 3.09) < 0.85 && Math.abs(u.z + 2.6) < 0.95;
    if (now1 && !inArco1) { flash1 = 1.8; suonoVerde(); infoMsg('Controllo sicurezza', 'Controllo superato — via libera verde.', 2.2); }
    if (now2 && !inArco2) { flash2 = 1.8; suonoVerde(); infoMsg('Controllo sicurezza', 'Controllo superato — via libera verde.', 2.2); }
    inArco1 = now1; inArco2 = now2;
    if (flash1 > 0) flash1 = Math.max(0, flash1 - dt);
    if (flash2 > 0) flash2 = Math.max(0, flash2 - dt);
    matLed1.color.setHex(flash1 > 0 && Math.floor(flash1 * 8) % 2 === 0 ? 0x24f078 : 0x7a96b2);
    matLed2.color.setHex(flash2 > 0 && Math.floor(flash2 * 8) % 2 === 0 ? 0x24f078 : 0x7a96b2);

    // 4) Animazione nastri bagagli check-in (valigie che scorrono) e ritiro bagagli ovale che gira!
    for (const v of valCheck) {
      v.phase = (v.phase + dt * 0.22) % 1;
      v.m.position.set(v.side * 10.5, 0.72, 14.0 - v.phase * 3.8);
    }
    for (const v of valRitiro) {
      v.t = (v.t + dt * 0.06) % 1;
      // Percorso ovale centrato in (19.0, 2.0), orientato lungo Z (L=6.2, R=1.36)
      const perim = 2 * 6.2 + 2 * Math.PI * 1.36;
      let dP = v.t * perim, lx = 0, lz = 0, ry = 0;
      if (dP < 6.2) { lx = 1.36; lz = -3.1 + dP; ry = 0; }
      else if (dP < 6.2 + Math.PI * 1.36) {
        const a = (dP - 6.2) / 1.36;
        lx = Math.cos(a) * 1.36; lz = 3.1 + Math.sin(a) * 1.36; ry = -a;
      } else if (dP < 12.4 + Math.PI * 1.36) {
        lx = -1.36; lz = 3.1 - (dP - 6.2 - Math.PI * 1.36); ry = Math.PI;
      } else {
        const a = Math.PI + (dP - 12.4 - Math.PI * 1.36) / 1.36;
        lx = Math.cos(a) * 1.36; lz = -3.1 + Math.sin(a) * 1.36; ry = -a;
      }
      v.m.position.set(19.0 + lx, 0.78, 2.0 + lz);
      v.m.rotation.y = ry;
    }

    // 5) Persone e suoni ambientali
    aggiornaPersone(dt);
    if (ambG && AC) ambG.gain.setTargetAtTime(S.muto ? 0 : 0.018, AC.currentTime, 0.25);
    tAnn -= dt;
    if (tAnn <= 0) {
      tAnn = 26;
      if (!S.muto) suonoAnnuncio();
    }

    syncIo();
    return true;
  };

  S.camera = (C) => {
    const cp = clamp(Number(L.cp) || 0, -1.35, 1.35);
    const cy = Number(L.cy) || 0;
    const k = Math.cos(cp);
    C.position.set(io.x, io.y + 1.65, io.z);
    C.lookAt(io.x + Math.cos(cy) * k, C.position.y + Math.sin(cp), io.z - Math.sin(cy) * k);
    if (C.fov !== 68) { C.fov = 68; C.updateProjectionMatrix(); }
    C.updateMatrixWorld();
  };

  return S;
}
