// Mezzi di soccorso — La Rossa dei Borghi (contributi/gemini)
// 4 modelli (SOCCORSI.md): autobotte (8.2 m), autoscala (9.9 m), fuoristrada_vf (4.6 m), automedica (4.5 m).
// Metri, Y verso l'alto, muso verso +X, base a y = 0, centro x = 0 / z = 0.
// Pezzi separati con perno al centro: ruota_as, ruota_ad, ruota_ps, ruota_pd, lampeggiante_1, lampeggiante_2;
// su autoscala anche: ralla, scala_1, scala_2, scala_3, scala_4, cestello, stabilizzatore_1..4.
// Max 5 materiali condivisi con vertexColors, roughnessMap, carrozzerie sagomate a sezioni curve.
// Niente luci Three.js, niente timer, niente marchi o stemmi ufficiali.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const DET = { alta: 2, media: 1, leggera: 0 };
const det = q => (q in DET ? DET[q] : 1);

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

// ============================================================================
// 5 MATERIALI CONDIVISI (carrozzeria, metallo, gomma, vetro, luci)
// ============================================================================
const TEX = {
  // 1) Atlante carrozzeria + fasce/scritte nitide (1024x1024)
  // Row 0 (y 0..170,   v 0.834..1.000): Fascia VF "VIGILI DEL FUOCO" bianca su rosso #C8102E + filetto bianco
  // Row 1 (y 172..340, v 0.668..0.832): Pannello porta VF "115" bianco con cornetta stilizzata su rosso #C8102E
  // Row 2 (y 342..510, v 0.502..0.666): Pannello retro VF bianco con VIGILI DEL FUOCO, 115 rosso, tricolore e bande oblique
  // Row 3 (y 512..680, v 0.336..0.500): Fascia fiancata AUTOMEDICA: arancione #F04A18 + "AUTOMEDICA  •  118" + banda gialla
  // Row 4 (y 682..850, v 0.170..0.334): Pannello porta/cofano AUTOMEDICA: "118" nero su giallo + croce azzurra soccorso + "AUTOMEDICA"
  // Row 5 (y 852..1024,v 0.000..0.168): Vernice lucida neutra con leggera patina e sporco in basso (tintabile RGB!)
  carrozzeria: texCanvas(1024, 1024, (g) => {
    const r = rng(801);
    const sporco = (x0, y0, w, h, a = 0.05) => {
      for (let i = 0; i < 160; i++) {
        g.fillStyle = r() > 0.5 ? `rgba(28,24,20,${(r() * a).toFixed(3)})` : `rgba(255,255,255,${(r() * a * 0.6).toFixed(3)})`;
        g.fillRect(x0 + r() * w, y0 + r() * h, 2 + r() * 6, 2 + r() * 5);
      }
    };

    // Row 0: VIGILI DEL FUOCO (bianco su rosso #C8102E + filetto bianco rifrangente sotto)
    g.fillStyle = '#c8102e'; g.fillRect(0, 0, 1024, 170);
    g.fillStyle = '#f4f4f2'; g.fillRect(0, 138, 1024, 16);
    g.fillStyle = '#ffffff'; g.font = 'bold 74px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('VIGILI DEL FUOCO', 512, 74);
    sporco(0, 0, 1024, 170, 0.04);

    // Row 1: 115 con cornetta stilizzata (su rosso #C8102E)
    g.fillStyle = '#c8102e'; g.fillRect(0, 172, 1024, 168);
    g.fillStyle = '#f4f4f2'; g.fillRect(0, 314, 1024, 14);
    g.fillStyle = '#ffffff'; g.font = 'bold 92px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('115', 560, 248);
    // Piccola cornetta telefonica stilizzata a sinistra di 115
    g.strokeStyle = '#ffffff'; g.lineWidth = 14; g.lineCap = 'round';
    g.beginPath(); g.arc(375, 250, 34, 0.7, 2.5); g.stroke();
    sporco(0, 172, 1024, 168, 0.04);

    // Row 2: Pannello retro VF (bianco con VIGILI DEL FUOCO, 115 rosso, filetto tricolore e bande oblique rosso/bianco)
    g.fillStyle = '#f2f2f0'; g.fillRect(0, 342, 1024, 168);
    g.fillStyle = '#c8102e'; g.font = 'bold 42px sans-serif'; g.textAlign = 'center';
    g.fillText('VIGILI DEL FUOCO   115', 512, 384);
    // Filetto tricolore sottile
    g.fillStyle = '#1b8a42'; g.fillRect(140, 412, 248, 10);
    g.fillStyle = '#ffffff'; g.fillRect(388, 412, 248, 10);
    g.fillStyle = '#c8102e'; g.fillRect(636, 412, 248, 10);
    // Bande oblique rifrangenti rosse/bianche nella metà inferiore
    g.save(); g.beginPath(); g.rect(0, 434, 1024, 76); g.clip();
    for (let x = -120; x < 1140; x += 64) {
      g.fillStyle = '#c8102e';
      g.beginPath(); g.moveTo(x, 510); g.lineTo(x + 32, 510); g.lineTo(x + 76, 434); g.lineTo(x + 44, 434); g.closePath(); g.fill();
    }
    g.restore();
    sporco(0, 342, 1024, 168, 0.045);

    // Row 3: Fascia fiancata AUTOMEDICA (base bianca, banda arancione #F04A18 + testo bianco + banda gialla #F2C500 con 118)
    g.fillStyle = '#f5f6f8'; g.fillRect(0, 512, 1024, 168);
    g.fillStyle = '#f2c500'; g.fillRect(0, 512, 1024, 48);
    g.fillStyle = '#111418'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center';
    g.fillText('118   •   EMERGENZA SANITARIA   •   118', 512, 538);
    g.fillStyle = '#f04a18'; g.fillRect(0, 574, 1024, 82);
    g.fillStyle = '#ffffff'; g.font = 'bold 48px sans-serif';
    g.fillText('AUTOMEDICA  •  SOCCORSO', 512, 616);
    sporco(0, 512, 1024, 168, 0.035);

    // Row 4: Cofano/retro AUTOMEDICA con "AUTOMEDICA", "118" giallo/nero e croce azzurra di fantasia!
    g.fillStyle = '#f5f6f8'; g.fillRect(0, 682, 1024, 168);
    g.fillStyle = '#f04a18'; g.fillRect(0, 682, 1024, 24); g.fillRect(0, 826, 1024, 24);
    // Croce azzurra soccorso (a sinistra)
    g.fillStyle = '#1c86d6';
    g.fillRect(148, 720, 36, 92); g.fillRect(120, 748, 92, 36);
    g.fillStyle = '#f04a18'; g.font = 'bold 58px sans-serif'; g.textAlign = 'center';
    g.fillText('AUTOMEDICA', 512, 766);
    // Riquadro 118 giallo e nero (a destra)
    g.fillStyle = '#f2c500'; g.fillRect(790, 720, 156, 92);
    g.fillStyle = '#14171c'; g.font = 'bold 62px sans-serif';
    g.fillText('118', 868, 768);
    sporco(0, 682, 1024, 168, 0.035);

    // Row 5: Vernice lucida neutra con leggero sporco stradale in basso (tintabile via vertexColors!)
    g.fillStyle = '#f0f0ee'; g.fillRect(0, 852, 1024, 172);
    sporco(0, 852, 1024, 172, 0.045);
    const gBot = g.createLinearGradient(0, 968, 0, 1024);
    gBot.addColorStop(0, 'rgba(34,28,22,0)'); gBot.addColorStop(1, 'rgba(34,28,22,0.22)');
    g.fillStyle = gBot; g.fillRect(0, 968, 1024, 56);
  }),

  carrRough: texCanvas(512, 512, (g) => {
    g.fillStyle = 'rgb(74,74,74)'; g.fillRect(0, 0, 512, 512);
    const gr = g.createLinearGradient(0, 440, 0, 512);
    gr.addColorStop(0, 'rgb(74,74,74)'); gr.addColorStop(1, 'rgb(185,185,185)');
    g.fillStyle = gr; g.fillRect(0, 440, 512, 72);
  }, true),

  // 2) Metallo: serrande a stecche orizzontali (top) + acciaio/alluminio spazzolato (bottom)
  metallo: texCanvas(512, 512, (g, w, h) => {
    const r = rng(802);
    // Metà alta: serranda in alluminio a stecche orizzontali da 4 cm + colature leggere
    g.fillStyle = '#c4cbd2'; g.fillRect(0, 0, 512, 256);
    for (let y = 0; y < 256; y += 16) {
      g.fillStyle = '#d2d8de'; g.fillRect(0, y + 2, 512, 11);
      g.fillStyle = '#6c747e'; g.fillRect(0, y, 512, 3);
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(0, y + 3, 512, 2);
    }
    // Segno grafico originale a V rosso/bianco sulle serrande (non stemma ufficiale!)
    g.strokeStyle = '#c8102e'; g.lineWidth = 22;
    g.beginPath(); g.moveTo(96, 48); g.lineTo(256, 204); g.lineTo(416, 48); g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = 8;
    g.beginPath(); g.moveTo(96, 68); g.lineTo(256, 224); g.lineTo(416, 68); g.stroke();
    // Metà bassa: alluminio/acciaio mandorlato & spazzolato (scala, passerella, cerchi, tubi)
    g.fillStyle = '#c8cfd6'; g.fillRect(0, 256, 512, 256);
    for (let y = 256; y < 512; y += 3) {
      g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(30,36,44,0.08)';
      g.fillRect(0, y, 512, 1.5);
    }
  }),
  metRough: texCanvas(512, 512, (g) => {
    g.fillStyle = 'rgb(92,92,92)'; g.fillRect(0, 0, 512, 512);
  }, true),

  // 3) Gomma, battistrada, calandra a feritoie, telaio scuro
  gomma: texCanvas(512, 512, (g, w, h) => {
    g.fillStyle = '#1f2328'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      g.fillStyle = '#14171b'; g.fillRect(0, y, w, 6);
      g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(0, y + 6, w, 2);
    }
  }),
};

const MATS = {
  carr:  new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.carrozzeria, roughnessMap: TEX.carrRough, roughness: 1.0, metalness: 0.24, vertexColors: true }),
  met:   new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.metallo, roughnessMap: TEX.metRough, roughness: 1.0, metalness: 0.78, vertexColors: true }),
  gomma: new THREE.MeshStandardMaterial({ color: 0xffffff, map: TEX.gomma, roughness: 0.86, metalness: 0.06, vertexColors: true }),
  vetro: new THREE.MeshStandardMaterial({ color: 0x1c2b36, roughness: 0.08, metalness: 0.30, transparent: true, opacity: 0.48, vertexColors: true }),
  luci:  new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.14, metalness: 0.10, emissive: 0x1a2230, emissiveIntensity: 0.25, vertexColors: true }),
};

const UV = {
  vfTesto:  [0.01, 0.838, 0.99, 0.994],
  vf115:    [0.01, 0.672, 0.99, 0.828],
  vfRetro:  [0.01, 0.506, 0.99, 0.662],
  medSide:  [0.01, 0.340, 0.99, 0.496],
  medFront: [0.01, 0.174, 0.99, 0.330],
  vernice:  [0.01, 0.008, 0.99, 0.162],
  serranda: [0.01, 0.510, 0.99, 0.990],
  allum:    [0.01, 0.010, 0.99, 0.490],
};

// Palette colori realistici (non piatti da cartone!)
const COL = {
  vfRosso:  [0.62, 0.02, 0.03],
  bianco:   [0.95, 0.95, 0.94],
  arancio:  [0.95, 0.30, 0.10],
  giallo:   [0.95, 0.78, 0.06],
  argento:  [0.84, 0.87, 0.90],
  scuro:    [0.18, 0.20, 0.23],
  bluLamp:  [0.12, 0.48, 1.00],
  faro:     [1.00, 0.98, 0.88],
  stop:     [0.92, 0.12, 0.10],
  freccia:  [1.00, 0.56, 0.06],
};

// ============================================================================
// BUILDER CON CARROZZERIE SAGOMATE A SEZIONI SMUSSATE + VERTEX COLORS + MERGE
// ============================================================================
function makeBevelBox(w, h, d, r) {
  const rr = Math.min(r, w * 0.28, h * 0.28, d * 0.28);
  if (rr < 0.002) return new THREE.BoxGeometry(w, h, d);
  const hw = w * 0.5 - rr, hh = h * 0.5 - rr;
  const s = new THREE.Shape();
  s.moveTo(-hw, -hh); s.lineTo(hw, -hh); s.lineTo(hw, hh); s.lineTo(-hw, hh); s.closePath();
  const depth = Math.max(0.004, d - rr * 2);
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: rr, bevelSize: rr, bevelSegments: 1, curveSegments: 1 });
  geo.translate(0, 0, -depth * 0.5);
  const uv = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, Math.max(0, Math.min(1, pos.getX(i) / Math.max(0.05, w) + 0.5)), Math.max(0, Math.min(1, pos.getY(i) / Math.max(0.05, h) + 0.5)));
  }
  return geo;
}

// Genera una vera carrozzeria sagomata dal profilo 2D (x, y) con spigoli smussati e fianchi rastremati verso il tetto!
function makeProfileBody(pts2D, halfW, bevel = 0.08, segs = 2) {
  const s = new THREE.Shape();
  s.moveTo(pts2D[0][0], pts2D[0][1]);
  for (let i = 1; i < pts2D.length; i++) s.lineTo(pts2D[i][0], pts2D[i][1]);
  s.closePath();
  const bv = Math.min(bevel, halfW * 0.28);
  const depth = Math.max(0.05, halfW * 2 - bv * 2);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: bv > 0.004,
    bevelThickness: bv,
    bevelSize: bv * 0.28,
    bevelSegments: segs,
    curveSegments: 2,
  });
  geo.translate(0, 0, -depth * 0.5);
  // Tumblehome realistico: i fianchi rientrano di 4-6 cm salendo verso il tetto!
  const pos = geo.attributes.position;
  let yMin = Infinity, yMax = -Infinity, xMin = Infinity, xMax = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    if (y < yMin) yMin = y; if (y > yMax) yMax = y;
    if (x < xMin) xMin = x; if (x > xMax) xMax = x;
  }
  const dy = Math.max(0.1, yMax - yMin), dx = Math.max(0.1, xMax - xMin);
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const ty = (y - yMin) / dy;
    const taper = ty > 0.55 ? 1.0 - (ty - 0.55) * 0.14 : 1.0;
    pos.setZ(i, z * taper);
    uv.setXY(i, (x - xMin) / dx, ty);
  }
  geo.computeVertexNormals();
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
      uv.setXY(i, u0 + Math.max(0, Math.min(1, uv.getX(i))) * (u1 - u0), v0 + Math.max(0, Math.min(1, uv.getY(i))) * (v1 - v0));
    }
  }
  const tr = tint ? tint[0] : 1, tg = tint ? tint[1] : 1, tb = tint ? tint[2] : 1;
  const cols = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const y = pos.getY(i), ny = nor.getY(i);
    let ao = 1.0;
    if (aoFloor && y < 0.45) ao *= 0.78 + 0.22 * Math.max(0, y / 0.45);
    if (ny < -0.35) ao *= 0.80;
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
  add(geo, k, uvRect = null, tint = null, aoFloor = true) {
    const g = finalizeGeo(geo, this.top(), uvRect, tint, aoFloor);
    if (!this.parts.has(k)) this.parts.set(k, []);
    this.parts.get(k).push(g);
  }
  box(k, w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, uv = null, tint = null) {
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.BoxGeometry(w, h, d), k, uv, tint); this.pop();
  }
  bevel(k, w, h, d, x = 0, y = 0, z = 0, r = 0.03, ry = 0, rx = 0, rz = 0, uv = null, tint = null) {
    this.push(x, y, z, ry, rx, rz);
    this.add(this.d < 2 ? new THREE.BoxGeometry(w, h, d) : makeBevelBox(w, h, d, r), k, uv, tint);
    this.pop();
  }
  // Carrozzeria profilata curva lungo X con spigoli smussati e rastremazione fianchi!
  profile(k, pts2D, halfW, bevel = 0.09, uv = UV.vernice, tint = null) {
    const segs = this.d === 2 ? 2 : (this.d === 1 ? 1 : 0);
    this.add(makeProfileBody(pts2D, halfW, this.d === 0 ? 0 : bevel, segs), k, uv, tint);
  }
  cyl(k, rt, rb, h, s = 12, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, uv = null, tint = null) {
    const ss = this.d === 0 ? Math.min(6, s) : (this.d === 1 ? Math.max(6, Math.round(s * 0.6)) : s);
    this.push(x, y, z, ry, rx, rz); this.add(new THREE.CylinderGeometry(rt, rb, h, ss), k, uv, tint); this.pop();
  }
  // Pannello decal/scritta orientato SEMPRE dritto (mai specchiato!) su lato +Z o -Z o fronte +X o retro -X
  decal(k, w, h, x, y, z, ry, uv, tint = null) {
    this.push(x, y, z, ry);
    this.add(new THREE.PlaneGeometry(w, h), k, uv, tint, false);
    this.pop();
  }
  // Asta/tubo tra due punti (per tralicci autoscala, specchi, corrimano)
  strut(k, ax, ay, az, bx, by, bz, r = 0.03, s = 5, uv = UV.allum, tint = null) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz);
    if (len < 0.01) return;
    const dir = new THREE.Vector3(dx, dy, dz).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const geo = new THREE.CylinderGeometry(r, r, len, this.d === 0 ? 4 : s);
    geo.applyQuaternion(quat); geo.translate((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
    this.add(geo, k, uv, tint);
  }
  buildMesh(name = '') {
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
// PARTI SEPARATE RIUSABILI: RUOTE (PERNO AL CENTRO!), LAMPEGGIANTI, PASSARUOTA, CABINA CAMION VF
// ============================================================================
// Crea una ruota con perno al centro (0,0,0), poi posizionata in (x, r, z)!
// gemellata = true per le ruote posteriori pesanti di autobotte/autoscala!
function creaRuota(q, nome, r, w, cerchioTint = COL.bianco, gemellata = false) {
  const b = new Builder(q), d = det(q);
  const s = d === 2 ? 18 : (d === 1 ? 10 : 5);
  const offs = (gemellata && d >= 1) ? [-w * 0.54, w * 0.54] : [0];
  for (const oz of offs) {
    b.cyl('gomma', r, r, w, s, 0, 0, oz, 0, Math.PI / 2, 0);
    if (d >= 1) {
      b.cyl('met', r * 0.58, r * 0.58, w + 0.018, s, 0, 0, oz, 0, Math.PI / 2, 0, UV.allum, cerchioTint);
      b.cyl('gomma', r * 0.46, r * 0.46, w + 0.022, s, 0, 0, oz, 0, Math.PI / 2, 0);
      b.cyl('met', r * 0.24, r * 0.24, w + 0.045, Math.min(10, s), 0, 0, oz, 0, Math.PI / 2, 0, UV.allum, cerchioTint);
    }
  }
  if (d === 2) {
    // 6 Bulloni sul cerchio lato esterno!
    const side = nome.endsWith('d') ? 1 : -1;
    const zOut = side * (gemellata ? w * 1.05 : w * 0.52);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      b.cyl('met', 0.018, 0.018, 0.024, 5, Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, zOut, 0, Math.PI / 2, 0, UV.allum, COL.argento);
    }
  }
  return b.buildMesh(nome);
}

// Aggiunge le 4 ruote con nomi ESATTI ruota_as (-Z), ruota_ad (+Z), ruota_ps (-Z), ruota_pd (+Z)!
function aggiungiQuattroRuote(g, q, xAnt, xPost, zTrack, r, w, cerchioTint = COL.bianco, gemellatePost = false) {
  const specs = [
    ['ruota_as', xAnt,  -zTrack, false],
    ['ruota_ad', xAnt,  +zTrack, false],
    ['ruota_ps', xPost, -zTrack + (gemellatePost ? 0.10 : 0), gemellatePost],
    ['ruota_pd', xPost, +zTrack - (gemellatePost ? 0.10 : 0), gemellatePost],
  ];
  for (const [nm, x, z, gem] of specs) {
    const m = creaRuota(q, nm, r, w, cerchioTint, gem);
    m.position.set(x, r, z);
    g.add(m);
  }
}

// Lampeggiante blu separato con perno al centro (cupola o barra!)
function creaLampeggiante(q, nome, tipo = 'cupola', w = 0.22, h = 0.20) {
  const b = new Builder(q), d = det(q);
  if (d === 0) {
    b.box('luci', 0.24, Math.max(0.10, h * 0.7), w, 0, 0, 0, 0, 0, 0, null, COL.bluLamp);
    return b.buildMesh(nome);
  }
  if (tipo === 'barra') {
    b.bevel('luci', 0.30, 0.10, w, 0, 0.03, 0, 0.025, 0, 0, 0, null, COL.bluLamp);
    if (d >= 1) {
      b.box('met', 0.26, 0.05, w * 0.92, 0, -0.03, 0, 0, 0, 0, UV.allum, COL.scuro);
      b.box('luci', 0.31, 0.09, w * 0.24, 0, 0.03, 0, 0, 0, 0, null, COL.bianco);
    }
  } else {
    const s = d === 2 ? 14 : (d === 1 ? 8 : 6);
    b.cyl('met', w * 0.56, w * 0.62, 0.05, s, 0, -h * 0.38, 0, 0, 0, 0, UV.allum, COL.bianco);
    b.cyl('luci', w * 0.44, w * 0.52, h * 0.72, s, 0, 0.02, 0, 0, 0, 0, null, COL.bluLamp);
    if (d === 2) b.cyl('luci', w * 0.34, w * 0.44, h * 0.20, s, 0, h * 0.44, 0, 0, 0, 0, null, COL.bluLamp);
  }
  return b.buildMesh(nome);
}

// Passaruota vero: arco in rilievo + cavità nera profonda dietro la ruota su entrambi i lati!
function aggiungiPassaruota(b, x, rWheel, halfW, archTint = COL.bianco) {
  const d = b.d;
  if (d === 0) return;
  const rArch = rWheel + 0.07;
  const nSeg = d === 2 ? 10 : 6;
  for (const s of [-1, 1]) {
    // Cavità nera rientrata DIETRO la ruota (mai davanti al cerchio!)
    b.cyl('gomma', rArch - 0.02, rArch - 0.02, 0.26, nSeg, x, rWheel + 0.02, s * (halfW - 0.36), 0, Math.PI / 2, 0);
    // Arco parafango rialzato di 3 cm lungo il bordo della carrozzeria
    for (let i = 0; i < nSeg; i++) {
      const a0 = (i / nSeg) * Math.PI, a1 = ((i + 1) / nSeg) * Math.PI, am = (a0 + a1) * 0.5;
      const len = rArch * (a1 - a0) + 0.03;
      b.box('carr', len, 0.07, 0.09, x + Math.cos(am) * rArch, rWheel + 0.02 + Math.sin(am) * rArch, s * (halfW + 0.02), 0, 0, am - Math.PI / 2, UV.vernice, archTint);
    }
  }
}

// Cabina corta camion Vigili del Fuoco (riutilizzata con stile coerente su autobotte e autoscala!)
// xFront = muso (+X), xBack = retro cabina, halfW = 1.24 m
function aggiungiCabinaVF(b, xFront, xBack, halfW = 1.24, yRoof = 2.92) {
  const d = b.d;
  const L = xFront - xBack;
  // Profilo sagomato cabina camion VF (niente scatola!)
  const prof = [
    [xFront - 0.04, 0.52], [xFront + 0.02, 1.05], [xFront - 0.02, 1.56],
    [xFront - 0.16, 2.66], [xFront - 0.36, yRoof], [xBack + 0.08, yRoof],
    [xBack, yRoof - 0.12], [xBack, 0.52]
  ];
  b.profile('carr', prof, halfW, 0.10, UV.vernice, COL.vfRosso);

  // da lontano (leggera) la cabina tiene parabrezza, finestrini e fari
  if (d === 0) {
    b.box('vetro', 0.10, 0.90, halfW * 1.68, xFront - 0.02, 2.12, 0, 0, 0, 0.12);
    for (const s of [-1, 1]) {
      b.box('vetro', L * 0.55, 0.82, 0.06, xBack + L * 0.52, 2.12, s * (halfW + 0.01));
      b.box('luci', 0.05, 0.16, 0.34, xFront + 0.18, 0.72, s * (halfW - 0.28), 0, 0, 0, null, COL.faro);
    }
  }
  // Paraurti BIANCO avvolgente con fari incassati + griglia/verricello rosso al centro!
  b.bevel('carr', 0.28, 0.44, halfW * 2 + 0.08, xFront + 0.02, 0.68, 0, 0.05, 0, 0, 0, UV.vernice, COL.bianco);
  // Calandra nera a feritoie sotto parabrezza + 2 luci blu nella calandra!
  b.bevel('gomma', 0.10, 0.56, halfW * 1.62, xFront + 0.04, 1.24, 0, 0.02);
  if (d >= 1) {
    for (let k = 0; k < 4; k++) b.box('met', 0.04, 0.035, halfW * 1.52, xFront + 0.085, 1.05 + k * 0.12, 0, 0, 0, 0, UV.allum, COL.scuro);
    for (const sz of [-1, 1]) {
      b.box('gomma', 0.06, 0.20, 0.38, xFront + 0.14, 0.72, sz * (halfW - 0.28));
      b.box('luci',  0.04, 0.15, 0.32, xFront + 0.165, 0.72, sz * (halfW - 0.28), 0, 0, 0, null, COL.faro);
      b.box('luci',  0.04, 0.08, 0.16, xFront + 0.095, 1.24, sz * 0.52, 0, 0, 0, null, COL.bluLamp);
    }
    b.bevel('carr', 0.18, 0.18, 0.46, xFront + 0.14, 0.66, 0, 0.02, 0, 0, 0, UV.vernice, COL.vfRosso);
    // Parabrezza ben visibile sul fronte con guarnizione nera e tergicristalli!
    b.box('gomma', 0.08, 0.96, halfW * 1.76, xFront - 0.04, 2.12, 0, 0, 0, 0.12);
    b.box('vetro', 0.06, 0.86, halfW * 1.64, xFront - 0.01, 2.12, 0, 0, 0, 0.12);
    // Finestrini laterali porte cabina + solco porta + maniglia + gradino salita + specchietti doppi su bracci!
    for (const s of [-1, 1]) {
      b.box('gomma', L * 0.58, 0.88, 0.06, xBack + L * 0.52, 2.12, s * (halfW - 0.01));
      b.box('vetro', L * 0.52, 0.80, 0.05, xBack + L * 0.52, 2.12, s * (halfW + 0.005));
      b.box('gomma', 0.02, 1.85, 0.02, xBack + L * 0.16, 1.62, s * (halfW + 0.012));
      b.box('gomma', 0.16, 0.05, 0.04, xBack + L * 0.24, 1.48, s * (halfW + 0.02));
      b.box('met', 0.58, 0.06, 0.18, xFront - 0.58, 0.46, s * (halfW - 0.02), 0, 0, 0, UV.allum, COL.argento);
      b.strut('gomma', xFront - 0.34, 2.38, s * halfW, xFront - 0.26, 2.38, s * (halfW + 0.26), 0.016, 5);
      b.strut('gomma', xFront - 0.34, 1.86, s * halfW, xFront - 0.26, 1.86, s * (halfW + 0.26), 0.016, 5);
      b.bevel('gomma', 0.08, 0.44, 0.18, xFront - 0.24, 2.12, s * (halfW + 0.26), 0.015);
    }
    // Scritta VIGILI DEL FUOCO frontale dritta sotto il parabrezza + 115 sulle porte laterali (MAI specchiata!)
    b.decal('carr', 1.68, 0.22, xFront + 0.06, 1.60, 0, Math.PI / 2, UV.vfTesto);
    b.decal('carr', 0.92, 0.26, xBack + L * 0.50, 1.38,  halfW + 0.018, 0, UV.vf115);
    b.decal('carr', 0.92, 0.26, xBack + L * 0.50, 1.38, -halfW - 0.018, Math.PI, UV.vf115);
    // 2 Trombe cromate sul tetto
    if (d === 2) {
      for (const sz of [-0.45, 0.45]) b.cyl('met', 0.055, 0.022, 0.44, 8, xFront - 0.55, yRoof + 0.06, sz, 0, 0, -Math.PI / 2, UV.allum, COL.argento);
    }
  }
}

// Sottoscocca/telaio camion (longheroni neri, assi, serbatoio carburante, marmitta)
function aggiungiTelaioCamion(b, xFront, xBack, xAnt, xPost, halfW = 1.20) {
  const L = xFront - xBack, xc = (xFront + xBack) * 0.5;
  b.box('gomma', L - 0.3, 0.22, 0.92, xc, 0.62, 0);
  if (b.d >= 1) {
    b.cyl('gomma', 0.07, 0.07, halfW * 1.6, 8, xAnt, 0.48, 0, 0, Math.PI / 2, 0);
    b.cyl('gomma', 0.09, 0.09, halfW * 1.6, 8, xPost, 0.48, 0, 0, Math.PI / 2, 0);
    b.bevel('met', 0.95, 0.40, 0.42, xc + 0.4, 0.66, -0.78, 0.03, 0, 0, 0, UV.allum, COL.scuro); // serbatoio
    b.cyl('met', 0.06, 0.06, 1.6, 6, xc - 0.5, 0.54, 0.72, 0, 0, Math.PI / 2, UV.allum, COL.scuro); // marmitta
  }
}

// ============================================================================
// 1. AUTOBOTTE — 8.2 x 2.5 x 3.25 m (cabina corta VF + cisterna ellittica rossa + passerella + vano pompe)
// ============================================================================
function creaAutobotte(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const halfW = 1.24;
  const xAnt = 2.55, xPost = -2.05;

  aggiungiTelaioCamion(b, 4.02, -4.02, xAnt, xPost, halfW);
  aggiungiCabinaVF(b, 4.05, 1.85, halfW, 2.94);

  // Vano pompe anteriore/posteriore basso con serrande a stecche e cornice rossa!
  b.bevel('carr', 5.82, 0.92, halfW * 2, -1.16, 1.06, 0, 0.05, 0, 0, 0, UV.vernice, COL.vfRosso);
  if (d >= 1) {
    for (const s of [-1, 1]) {
      for (const sx of [0.82, -0.45, -3.28]) {
        b.box('met', 1.08, 0.72, 0.05, sx, 1.04, s * (halfW + 0.005), 0, 0, 0, UV.serranda);
        b.box('met', 0.96, 0.035, 0.07, sx, 0.72, s * (halfW + 0.025), 0, 0, 0, UV.allum, COL.argento);
      }
      // Filetto bianco rifrangente basso
      b.box('carr', 5.80, 0.08, 0.02, -1.16, 1.48, s * (halfW + 0.012), 0, 0, 0, UV.vernice, COL.bianco);
    }
  }

  // CISTERNA ELLITTICA ROSSA DA 8.000 LITRI (vera sezione ellittica orizzontale con fondi bombati + selle d'appoggio!)
  const cLen = 5.42, cX = -1.18, cY = 2.18;
  const sC = d === 2 ? 22 : (d === 1 ? 12 : 8);
  const cisGeo = new THREE.CylinderGeometry(1.0, 1.0, cLen, sC);
  cisGeo.rotateZ(Math.PI / 2);
  cisGeo.scale(1.0, 0.78, 1.14); // ellittica: larga 2.28 m, alta 1.56 m!
  b.push(cX, cY, 0); b.add(cisGeo, 'carr', UV.vernice, COL.vfRosso); b.pop();
  if (d >= 1) {
    // Fondi bombati anteriore e posteriore della cisterna + 4 selle di ancoraggio
    for (const ex of [cX - cLen / 2, cX + cLen / 2]) {
      const cap = new THREE.SphereGeometry(1.0, sC, 6);
      cap.scale(0.24, 0.78, 1.14);
      b.push(ex, cY, 0); b.add(cap, 'carr', UV.vernice, COL.vfRosso); b.pop();
    }
    for (const sx of [-3.2, -1.8, -0.4, 1.0]) b.box('gomma', 0.22, 0.36, 1.95, sx, 1.54, 0);
    // Scritte VIGILI DEL FUOCO su entrambi i fianchi della cisterna (DRITTE e mai specchiate!)
    b.decal('carr', 3.60, 0.48, cX, cY + 0.05,  1.16, 0, UV.vfTesto);
    b.decal('carr', 3.60, 0.48, cX, cY + 0.05, -1.16, Math.PI, UV.vfTesto);
    // PASSERELLA SUPERIORE ANTISCIVOLO + 2 boccaporti + CORRIMANO TUBOLARE + SCALETTA POSTERIORE!
    b.bevel('met', cLen - 0.35, 0.06, 0.72, cX, cY + 0.80, 0.32, 0.015, 0, 0, 0, UV.allum, COL.argento);
    for (const bx of [-2.2, -0.1]) {
      b.cyl('met', 0.28, 0.30, 0.14, 10, bx, cY + 0.84, -0.34, 0, 0, 0, UV.allum, COL.argento);
      b.cyl('carr', 0.24, 0.24, 0.06, 10, bx, cY + 0.93, -0.34, 0, 0, 0, UV.vernice, COL.vfRosso);
    }
    // Corrimano laterale sulla passerella + cannone monitor ad acqua in cima
    b.strut('met', cX - 2.4, cY + 1.18, 0.66, cX + 2.4, cY + 1.18, 0.66, 0.022, 6);
    for (let px = cX - 2.3; px <= cX + 2.31; px += 1.15) b.cyl('met', 0.018, 0.018, 0.38, 6, px, cY + 0.99, 0.66, 0, 0, 0, UV.allum, COL.argento);
    // Scaletta rossa sul retro (-X = -4.08) + pannello retro VF + luci posteriori separate!
    for (const sz of [-0.72, -0.34]) b.cyl('carr', 0.022, 0.022, 2.25, 6, -4.10, 1.82, sz, 0, 0, 0, UV.vernice, COL.vfRosso);
    for (let ry = 0.85; ry <= 2.80; ry += 0.32) b.cyl('met', 0.016, 0.016, 0.38, 6, -4.10, ry, -0.53, 0, Math.PI / 2, 0, UV.allum, COL.argento);
    b.decal('carr', 1.85, 0.56, -4.08, 1.12, 0.24, -Math.PI / 2, UV.vfRetro);
    for (const sz of [-1, 1]) {
      b.box('luci', 0.04, 0.14, 0.14, -4.08, 0.72, sz * 0.98, 0, 0, 0, null, COL.stop);
      b.box('luci', 0.04, 0.14, 0.10, -4.08, 0.72, sz * 0.82, 0, 0, 0, null, COL.freccia);
      b.box('luci', 0.04, 0.14, 0.10, -4.08, 0.72, sz * 0.68, 0, 0, 0, null, COL.bianco);
    }
  }
  aggiungiPassaruota(b, xAnt, 0.48, halfW, COL.bianco);
  aggiungiPassaruota(b, xPost, 0.48, halfW, COL.vfRosso);

  g.add(b.buildMesh('corpo_autobotte'));
  aggiungiQuattroRuote(g, q, xAnt, xPost, 1.06, 0.48, 0.28, COL.bianco, true);
  const l1 = creaLampeggiante(q, 'lampeggiante_1', 'cupola', 0.24, 0.22); l1.position.set(3.45, 3.06, -0.78); g.add(l1);
  const l2 = creaLampeggiante(q, 'lampeggiante_2', 'cupola', 0.24, 0.22); l2.position.set(3.45, 3.06,  0.78); g.add(l2);
  return g;
}

// ============================================================================
// 2. AUTOSCALA — 9.9 x 2.5 x 3.3 m
// Pezzi separati: ruota_as/ad/ps/pd, lampeggiante_1/2, ralla, scala_1..4, cestello, stabilizzatore_1..4!
// ============================================================================
function creaAutoscala(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const halfW = 1.24;
  const xAnt = 3.15, xPost = -2.45;

  aggiungiTelaioCamion(b, 4.90, -4.90, xAnt, xPost, halfW);
  aggiungiCabinaVF(b, 4.92, 2.68, halfW, 2.74); // cabina ribassata per lasciare sporgere la scala sopra!

  // Pianale posteriore basso con gavoni attrezzature a serrande, paraurti retro e luci!
  b.bevel('carr', 7.45, 0.78, halfW * 2, -1.18, 1.04, 0, 0.04, 0, 0, 0, UV.vernice, COL.vfRosso);
  b.box('met', 7.35, 0.08, halfW * 1.94, -1.18, 1.46, 0, 0, 0, 0, UV.allum, COL.argento);
  if (d >= 1) {
    for (const s of [-1, 1]) {
      for (const sx of [1.45, -0.15, -3.95]) {
        b.box('met', 1.22, 0.56, 0.04, sx, 1.02, s * (halfW + 0.005), 0, 0, 0, UV.serranda);
      }
      b.decal('carr', 2.40, 0.26, -0.15, 1.34, s * (halfW + 0.015), s > 0 ? 0 : Math.PI, UV.vfTesto);
    }
    b.decal('carr', 2.0, 0.52, -4.92, 1.06, 0, -Math.PI / 2, UV.vfRetro);
    for (const sz of [-1, 1]) {
      b.box('luci', 0.04, 0.14, 0.14, -4.92, 0.72, sz * 0.98, 0, 0, 0, null, COL.stop);
      b.box('luci', 0.04, 0.14, 0.10, -4.92, 0.72, sz * 0.80, 0, 0, 0, null, COL.freccia);
    }
  }
  aggiungiPassaruota(b, xAnt, 0.48, halfW, COL.bianco);
  aggiungiPassaruota(b, xPost, 0.48, halfW, COL.vfRosso);
  g.add(b.buildMesh('corpo_autoscala'));

  // --- 4 STABILIZZATORI SEPARATI (stabilizzatore_1..4, perno sull'attacco al telaio!) ---
  const stabCoords = [
    ['stabilizzatore_1',  1.95, -1.18, -1],
    ['stabilizzatore_2',  1.95,  1.18,  1],
    ['stabilizzatore_3', -3.65, -1.18, -1],
    ['stabilizzatore_4', -3.65,  1.18,  1],
  ];
  for (const [nm, sx, sz, side] of stabCoords) {
    const bs = new Builder(q);
    if (d === 0) {
      bs.box('met', 0.24, 0.65, 0.36, 0, -0.32, side * 0.18, 0, 0, 0, UV.allum, COL.giallo);
    } else {
      bs.bevel('met', 0.26, 0.22, 0.65, 0, 0, side * 0.10, 0.02, 0, 0, 0, UV.allum, COL.scuro);
      bs.cyl('met', 0.065, 0.065, 0.62, 8, 0, -0.34, side * 0.34, 0, 0, 0, UV.allum, COL.argento);
      bs.bevel('carr', 0.36, 0.08, 0.36, 0, -0.66, side * 0.34, 0.015, 0, 0, 0, UV.vernice, COL.giallo);
    }
    const ms = bs.buildMesh(nm);
    ms.position.set(sx, 0.70, sz);
    g.add(ms);
  }

  // --- RALLA GIREVOLE (perno al centro di rotazione x = -2.45, y = 1.50, z = 0) ---
  const br = new Builder(q);
  if (d === 0) {
    br.box('carr', 1.65, 0.78, 1.35, 0, 0.45, 0, 0, 0, 0, UV.vernice, COL.vfRosso);
  } else {
    br.cyl('met', 0.92, 0.96, 0.22, 16, 0, 0.11, 0, 0, 0, 0, UV.allum, COL.scuro);
    br.bevel('carr', 1.65, 0.68, 1.35, 0, 0.56, 0, 0.04, 0, 0, 0, UV.vernice, COL.vfRosso);
    br.bevel('gomma', 0.52, 0.52, 0.46, 0.25, 0.82, 0.85, 0.03);
    br.strut('met', -0.45, 0.45, -0.46, 0.65, 1.15, -0.46, 0.055, 8);
    br.strut('met', -0.45, 0.45,  0.46, 0.65, 1.15,  0.46, 0.055, 8);
  }
  const mRalla = br.buildMesh('ralla');
  mRalla.position.set(-2.45, 1.50, 0);
  g.add(mRalla);

  // --- 4 SEZIONI TRALICCIATE SCALA TELESCOPICA (scala_1..4, argento, perno alla base posteriore!) ---
  const creaSezioneScala = (nome, len, w, h) => {
    const bl = new Builder(q);
    if (d === 0) {
      bl.box('met', len, h * 0.45, w, len / 2, h * 0.25, 0, 0, 0, 0, UV.allum, COL.argento);
      return bl.buildMesh(nome);
    }
    // 4 Correnti longitudinali (2 bassi + 2 corrimano alti)
    for (const sz of [-w / 2, w / 2]) {
      bl.box('met', len, 0.055, 0.055, len / 2, 0.03, sz, 0, 0, 0, UV.allum, COL.argento);
      bl.box('met', len, 0.045, 0.045, len / 2, h, sz, 0, 0, 0, UV.allum, COL.argento);
    }
    if (d >= 1) {
      // Pioli trasversali + tralicci diagonali laterali!
      const nPioli = d === 2 ? Math.round(len * 2.2) : Math.round(len * 1.1);
      for (let i = 0; i <= nPioli; i++) {
        const px = (i / nPioli) * len;
        bl.box('met', 0.032, 0.024, w, px, 0.04, 0, 0, 0, 0, UV.allum, COL.argento);
      }
      const nBay = d === 2 ? Math.round(len * 1.2) : Math.max(3, Math.round(len * 0.6));
      for (let i = 0; i < nBay; i++) {
        const x0 = (i / nBay) * len, x1 = ((i + 1) / nBay) * len;
        for (const sz of [-w / 2, w / 2]) {
          bl.strut('met', x0, 0.03, sz, x1, h, sz, 0.018, 4, UV.allum, COL.argento);
          bl.strut('met', x0, h, sz, x0, 0.03, sz, 0.018, 4, UV.allum, COL.argento);
        }
      }
    }
    return bl.buildMesh(nome);
  };
  const s1 = creaSezioneScala('scala_1', 6.4, 0.92, 0.56); s1.position.set(-2.55, 2.38, 0); g.add(s1);
  const s2 = creaSezioneScala('scala_2', 6.1, 0.78, 0.48); s2.position.set(-2.35, 2.48, 0); g.add(s2);
  const s3 = creaSezioneScala('scala_3', 5.8, 0.64, 0.40); s3.position.set(-2.15, 2.58, 0); g.add(s3);
  const s4 = creaSezioneScala('scala_4', 5.5, 0.50, 0.34); s4.position.set(-1.95, 2.66, 0); g.add(s4);

  // --- CESTELLO IN PUNTA ALLA SCALA (perno al punto di aggancio!) ---
  const bc = new Builder(q);
  if (d === 0) {
    bc.box('carr', 0.92, 0.55, 1.38, 0.46, 0.25, 0, 0, 0, 0, UV.vernice, COL.vfRosso);
  } else {
    bc.bevel('met', 0.92, 0.08, 1.38, 0.46, 0, 0, 0.02, 0, 0, 0, UV.allum, COL.argento);
    bc.bevel('carr', 0.92, 0.45, 0.06, 0.46, 0.25, -0.66, 0.015, 0, 0, 0, UV.vernice, COL.vfRosso);
    bc.bevel('carr', 0.92, 0.45, 0.06, 0.46, 0.25,  0.66, 0.015, 0, 0, 0, UV.vernice, COL.vfRosso);
    bc.bevel('carr', 0.06, 0.45, 1.38, 0.90, 0.25, 0, 0.015, 0, 0, 0, UV.vernice, COL.vfRosso);
    for (const [x1, z1, x2, z2] of [[0.02, -0.66, 0.90, -0.66], [0.02, 0.66, 0.90, 0.66], [0.90, -0.66, 0.90, 0.66]]) {
      bc.strut('met', x1, 0.98, z1, x2, 0.98, z2, 0.022, 6, UV.allum, COL.argento);
    }
    for (const [px, pz] of [[0.02, -0.66], [0.02, 0.66], [0.90, -0.66], [0.90, 0.66]]) bc.cyl('met', 0.022, 0.022, 0.98, 6, px, 0.49, pz, 0, 0, 0, UV.allum, COL.argento);
    bc.cyl('met', 0.04, 0.05, 0.42, 8, 0.98, 0.92, 0, 0, 0, -Math.PI / 2, UV.allum, COL.argento);
  }
  const mCest = bc.buildMesh('cestello');
  mCest.position.set(3.55, 2.48, 0);
  g.add(mCest);

  aggiungiQuattroRuote(g, q, xAnt, xPost, 1.06, 0.48, 0.28, COL.bianco, true);
  const l1 = creaLampeggiante(q, 'lampeggiante_1', 'cupola', 0.24, 0.22); l1.position.set(4.32, 2.86, -0.82); g.add(l1);
  const l2 = creaLampeggiante(q, 'lampeggiante_2', 'cupola', 0.24, 0.22); l2.position.set(4.32, 2.86,  0.82); g.add(l2);
  return g;
}

// ============================================================================
// 3. FUORISTRADA VF — 4.6 x 1.8 x 2.1 m (4x4 pick-up rosso con paraurti bianco, 115 porta, modulo boschivo con tubo rosso!)
// ============================================================================
function creaFuoristradaVF(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const halfW = 0.89;
  const xAnt = 1.48, xPost = -1.36;

  // Telaio fuoristrada rialzato + assi + marmitta
  b.box('gomma', 4.35, 0.16, 0.78, 0, 0.46, 0);
  if (d >= 1) {
    b.cyl('gomma', 0.055, 0.055, 1.45, 6, xAnt, 0.40, 0, 0, Math.PI / 2, 0);
    b.cyl('gomma', 0.055, 0.055, 1.45, 6, xPost, 0.40, 0, 0, Math.PI / 2, 0);
  }

  // Carrozzeria 4x4 pick-up sagomata a profilo morbido (cofano muscoloso + cabina + cassone posteriore!)
  const prof = [
    [2.26, 0.46], [2.28, 0.96], [2.16, 1.16], [1.14, 1.24],
    [0.72, 1.92], [-0.42, 1.94], [-0.52, 1.26], [-2.26, 1.26],
    [-2.28, 0.48]
  ];
  b.profile('carr', prof, halfW, 0.08, UV.vernice, COL.vfRosso);
  // Paraurti anteriore e posteriore BIANCHI + bullbar anteriore + parafanghi bianchi!
  b.bevel('carr', 0.18, 0.30, halfW * 2 + 0.06, 2.24, 0.56, 0, 0.04, 0, 0, 0, UV.vernice, COL.bianco);
  b.bevel('carr', 0.16, 0.26, halfW * 2 + 0.04, -2.24, 0.54, 0, 0.03, 0, 0, 0, UV.vernice, COL.bianco);

  if (d === 0) { // da lontano: parabrezza, finestrini, fari
    b.box('vetro', 0.07, 0.68, 1.40, 1.0, 1.58, 0, 0, 0, 0.54);
    b.box('gomma', 0.08, 0.30, 1.06, 2.31, 0.92, 0);
    for (const sz of [-1, 1]) { b.box('vetro', 0.88, 0.50, 0.06, 0.16, 1.56, sz * (halfW + 0.005)); b.box('luci', 0.05, 0.16, 0.24, 2.32, 0.94, sz * 0.68, 0, 0, 0, null, COL.faro); }
  }
  if (d >= 1) {
    // Calandra nera + fari sporgenti + parabrezza visibile + finestrini + specchietti + scritte 115 e VIGILI DEL FUOCO!
    b.bevel('gomma', 0.08, 0.30, 1.06, 2.31, 0.92, 0, 0.015);
    for (const sz of [-1, 1]) {
      b.box('gomma', 0.06, 0.18, 0.26, 2.31, 0.94, sz * 0.68);
      b.box('luci',  0.04, 0.14, 0.22, 2.335, 0.94, sz * 0.68, 0, 0, 0, null, COL.faro);
      b.box('luci',  0.04, 0.18, 0.16, -2.31, 0.92, sz * 0.74, 0, 0, 0, null, COL.stop);
      b.box('luci',  0.04, 0.10, 0.16, -2.31, 0.74, sz * 0.74, 0, 0, 0, null, COL.freccia);
      b.box('gomma', 0.92, 0.56, 0.06, 0.16, 1.56, sz * (halfW - 0.01));
      b.box('vetro', 0.86, 0.48, 0.05, 0.16, 1.56, sz * (halfW + 0.005));
      b.bevel('gomma', 0.08, 0.22, 0.14, 0.66, 1.40, sz * (halfW + 0.14), 0.012);
      b.box('met', 1.45, 0.05, 0.16, 0.10, 0.42, sz * (halfW + 0.04), 0, 0, 0, UV.allum, COL.argento);
    }
    b.box('gomma', 0.07, 0.74, 1.44, 0.99, 1.58, 0, 0, 0, 0.54);
    b.box('vetro', 0.05, 0.66, 1.36, 1.02, 1.58, 0, 0, 0, 0.54);
    b.decal('carr', 0.78, 0.22, 0.24, 0.98,  halfW + 0.018, 0, UV.vf115);
    b.decal('carr', 0.78, 0.22, 0.24, 0.98, -halfW - 0.018, Math.PI, UV.vf115);
    b.decal('carr', 1.38, 0.20, -1.35, 0.98,  halfW + 0.018, 0, UV.vfTesto);
    b.decal('carr', 1.38, 0.20, -1.35, 0.98, -halfW - 0.018, Math.PI, UV.vfTesto);
    b.decal('carr', 1.36, 0.34, -2.32, 0.94, 0, -Math.PI / 2, UV.vfRetro);

    // MODULO ANTINCENDIO BOSCHIVO NEL CASSONE POSTERIORE (serbatoio inox + motopompa + NASPO CON TUBO ROSSO AVVOLTO + rollbar!)
    b.bevel('met', 1.15, 0.58, 1.34, -1.16, 1.54, 0, 0.04, 0, 0, 0, UV.allum, COL.argento); // serbatoio boschivo 400L
    // Rollbar tubolare dietro cabina
    b.strut('gomma', -0.58, 1.26, -0.78, -0.58, 2.02, -0.72, 0.032, 6);
    b.strut('gomma', -0.58, 1.26,  0.78, -0.58, 2.02,  0.72, 0.032, 6);
    b.strut('gomma', -0.58, 2.02, -0.72, -0.58, 2.02,  0.72, 0.032, 6);
    // Naspo posteriore con TUBO ROSSO ad alta pressione avvolto a spire!
    const nx = -1.94, ny = 1.62;
    b.cyl('met', 0.32, 0.32, 0.04, 14, nx, ny, -0.34, 0, Math.PI / 2, 0, UV.allum, COL.scuro);
    b.cyl('met', 0.32, 0.32, 0.04, 14, nx, ny,  0.34, 0, Math.PI / 2, 0, UV.allum, COL.scuro);
    // 6 Spire rosse del tubo avvolto sul tamburo + lancia pistola laterale!
    for (let k = 0; k < (d === 2 ? 7 : 3); k++) {
      const tz = -0.26 + (k / (d === 2 ? 6 : 2)) * 0.52;
      b.cyl('carr', 0.27, 0.27, 0.068, 14, nx, ny, tz, 0, Math.PI / 2, 0, UV.vernice, COL.vfRosso);
    }
    b.box('met', 0.34, 0.26, 0.36, -1.86, 1.42, 0.58, 0, 0, 0, UV.allum, COL.scuro); // motopompa
  }
  aggiungiPassaruota(b, xAnt, 0.40, halfW, COL.bianco);
  aggiungiPassaruota(b, xPost, 0.40, halfW, COL.bianco);

  g.add(b.buildMesh('corpo_fuoristrada_vf'));
  aggiungiQuattroRuote(g, q, xAnt, xPost, 0.79, 0.40, 0.24, COL.bianco, false);
  const l1 = creaLampeggiante(q, 'lampeggiante_1', 'cupola', 0.20, 0.18); l1.position.set(0.32, 2.04, -0.46); g.add(l1);
  const l2 = creaLampeggiante(q, 'lampeggiante_2', 'cupola', 0.20, 0.18); l2.position.set(0.32, 2.04,  0.46); g.add(l2);
  return g;
}

// ============================================================================
// 4. AUTOMEDICA — 4.50 x 1.85 x 1.65 m (SUV bianco sagomato con fascia arancione, 118 giallo/nero, barra blu piatta!)
// ============================================================================
function creaAutomedica(q = 'media') {
  const g = new THREE.Group(), d = det(q), b = new Builder(q);
  const halfW = 0.92;
  const xAnt = 1.38, xPost = -1.34;

  // Sottoscocca SUV nero
  b.box('gomma', 4.18, 0.14, 1.36, 0, 0.34, 0);

  // Carrozzeria SUV compatto sagomata a curve morbide (cofano inclinato, parabrezza aerodinamico, lunotto fastback!)
  const prof = [
    [2.24, 0.34], [2.25, 0.72], [2.14, 0.96], [1.22, 1.12],
    [0.54, 1.60], [-1.42, 1.62], [-2.06, 1.14], [-2.24, 0.88],
    [-2.24, 0.36]
  ];
  b.profile('carr', prof, halfW, 0.11, UV.vernice, COL.bianco);

  // Fascioni paraurti inferiori + fascia arancione frontale "baffo" sul muso!
  b.bevel('gomma', 0.18, 0.22, halfW * 2 + 0.02,  2.24, 0.40, 0, 0.03);
  b.bevel('gomma', 0.18, 0.22, halfW * 2 + 0.02, -2.24, 0.40, 0, 0.03);
  b.bevel('carr',  0.12, 0.16, halfW * 1.94,  2.26, 0.64, 0, 0.02, 0, 0, 0, UV.vernice, COL.arancio);
  b.bevel('carr',  0.12, 0.16, halfW * 1.94, -2.26, 0.64, 0, 0.02, 0, 0, 0, UV.vernice, COL.arancio);

  if (d >= 1) {
    // Calandra anteriore + fari affilati LED + 2 lampeggianti blu nella griglia!
    b.bevel('gomma', 0.08, 0.22, 0.96, 2.28, 0.78, 0, 0.015);
    for (const sz of [-1, 1]) {
      b.box('gomma', 0.06, 0.14, 0.34, 2.27, 0.84, sz * 0.66, sz * -0.18);
      b.box('luci',  0.04, 0.10, 0.30, 2.295, 0.84, sz * 0.66, sz * -0.18, 0, 0, null, COL.faro);
      b.box('luci',  0.04, 0.06, 0.14, 2.315, 0.78, sz * 0.28, 0, 0, 0, null, COL.bluLamp);
      b.box('luci',  0.04, 0.14, 0.34, -2.29, 0.90, sz * 0.68, 0, 0, 0, null, COL.stop);
      b.box('luci',  0.04, 0.07, 0.16, -2.29, 0.78, sz * 0.72, 0, 0, 0, null, COL.freccia);
    }
    // Parabrezza, lunotto posteriore e vetri laterali chiaramente visibili!
    b.box('gomma', 0.06, 0.78, 1.44, 0.94, 1.38, 0, 0, 0, 0.86);
    b.box('vetro', 0.045, 0.70, 1.36, 0.97, 1.38, 0, 0, 0, 0.86);
    b.box('gomma', 0.06, 0.70, 1.40, -1.78, 1.38, 0, 0, 0, -0.78);
    b.box('vetro', 0.045, 0.62, 1.32, -1.81, 1.38, 0, 0, 0, -0.78);
    for (const s of [-1, 1]) {
      b.box('gomma', 2.04, 0.40, 0.06, -0.46, 1.34, s * (halfW - 0.04));
      b.box('vetro', 1.94, 0.34, 0.05, -0.46, 1.34, s * (halfW - 0.025));
      b.box('gomma', 0.07, 0.38, 0.06, -0.35, 1.34, s * (halfW - 0.02));
      b.bevel('carr', 0.14, 0.11, 0.18, 0.68, 1.16, s * (halfW + 0.08), 0.02, 0, 0, 0, UV.vernice, COL.arancio);
      b.box('gomma', 0.14, 0.035, 0.03, -0.10, 0.98, s * (halfW + 0.015));
      b.box('gomma', 0.14, 0.035, 0.03, -0.96, 0.98, s * (halfW + 0.015));
      b.decal('carr', 2.35, 0.36, 0.02, 0.82, s * (halfW + 0.018), s > 0 ? 0 : Math.PI, UV.medSide);
    }
    // Cofano (sdraiato piatto sopra il cofano inclinato!) + portellone posteriore: AUTOMEDICA + 118 + croce azzurra!
    const hoodGeo = new THREE.PlaneGeometry(1.36, 0.34);
    hoodGeo.rotateX(-Math.PI / 2);
    hoodGeo.rotateY(Math.PI / 2);
    hoodGeo.rotateZ(-0.16);
    b.push(1.66, 1.09, 0); b.add(hoodGeo, 'carr', UV.medFront, null, false); b.pop();
    b.decal('carr', 1.32, 0.30, -2.30, 0.86, 0, -Math.PI / 2, UV.medFront);
    for (const sz of [-0.66, 0.66]) b.box('met', 1.85, 0.05, 0.05, -0.45, 1.66, sz, 0, 0, 0, UV.allum, COL.argento);
  }
  aggiungiPassaruota(b, xAnt, 0.35, halfW, COL.scuro);
  aggiungiPassaruota(b, xPost, 0.35, halfW, COL.scuro);

  g.add(b.buildMesh('corpo_automedica'));
  aggiungiQuattroRuote(g, q, xAnt, xPost, 0.83, 0.35, 0.22, COL.argento, false);
  // Barra blu piatta sul tetto divisa in lampeggiante_1 (sinistra) e lampeggiante_2 (destra)!
  const l1 = creaLampeggiante(q, 'lampeggiante_1', 'barra', 0.56, 0.10); l1.position.set(0.05, 1.67, -0.32); g.add(l1);
  const l2 = creaLampeggiante(q, 'lampeggiante_2', 'barra', 0.56, 0.10); l2.position.set(0.05, 1.67,  0.32); g.add(l2);
  return g;
}

export const MODELLI = {
  autobotte:      { crea: creaAutobotte,      larghezza: 2.50, profondita: 2.50, lunghezza: 8.20, altezza: 3.25 },
  autoscala:      { crea: creaAutoscala,      larghezza: 2.50, profondita: 2.50, lunghezza: 9.90, altezza: 3.30 },
  fuoristrada_vf: { crea: creaFuoristradaVF,  larghezza: 1.80, profondita: 1.80, lunghezza: 4.60, altezza: 2.15 },
  automedica:     { crea: creaAutomedica,     larghezza: 1.85, profondita: 1.85, lunghezza: 4.50, altezza: 1.75 },
};
