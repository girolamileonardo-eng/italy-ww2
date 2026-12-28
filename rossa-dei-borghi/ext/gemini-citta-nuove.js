// Leolandia e Gugghiland nuove — montaggio dei modelli approvati di contributi/chatgpt
// (leolandia.js, gugghiland.js) con la tecnica di edif.js: un solo materiale per città con le
// tavole in una pila (DataArrayTexture), istanze e quattro livelli di dettaglio.
// Di Gugghiland NON si usano castello, mura, porta, torre e grattacieli.
//
// export function montaCitta({W,citta,lotti,piazze,vie,libero,quota,addSol,lite})
//   -> { vista(camera), lista, gruppo }
// lotti: [{x,z,l,p,h,ry}] (facciata verso +Z locale), piazze: [{x,z,r}], vie: [{p:[[x,z],...],w}]
import * as THREE from 'three';
import { MODELLI as LEO } from './chatgpt-leolandia.js';
import { MODELLI as GUG } from './chatgpt-gugghiland.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rand = s => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };

// --------------------------------------------------------------------------------------------
// Cataloghi: case (per i lotti) e arredi (piazze e vie)
// --------------------------------------------------------------------------------------------
const CASE = {
  leolandia: ['chalet_a', 'chalet_b', 'chalet_c', 'chalet_d', 'chalet_e', 'chalet_f',
    'rifugio', 'noleggio_sci', 'baita_ristoro', 'albergo', 'chiesa_montagna'],
  gugghiland: ['casa_a', 'casa_b', 'casa_c', 'casa_d', 'casa_e', 'casa_f', 'negozio_dolci', 'chiosco'],
};
const LIMITE = { chiesa_montagna: 1, albergo: 2, noleggio_sci: 3, baita_ristoro: 3, negozio_dolci: 4, chiosco: 3 };
const ARREDI = {
  leolandia: ['fontana_legno', 'lampione_montagna', 'catasta_legna', 'staccionata', 'abete_a', 'abete_b', 'abete_c', 'pino', 'slitta'],
  gugghiland: ['fontana_orso', 'orso_statua', 'orso_in_piedi', 'orso_seduto', 'aiuola', 'lampione', 'panchina'],
};

// Slitta in legno con pattini in ferro (modello piccolo fatto qui, coi materiali di Leolandia)
function slitta() {
  let legno = null, ferro = null;
  const trova = () => {
    if (legno) return;
    LEO.staccionata.crea('leggera').traverse(m => { if (m.isMesh && Math.abs((m.material.bumpScale || 0) - 0.025) < 1e-4) legno = m.material; });
    LEO.lampione_montagna.crea('leggera').traverse(m => { if (m.isMesh && Math.abs(m.material.roughness - 0.68) < 0.01) ferro = m.material; });
    legno ??= new THREE.MeshStandardMaterial({ vertexColors: true });
    ferro ??= new THREE.MeshStandardMaterial({ vertexColors: true });
  };
  const box = (out, col, w, h, d, x, y, z, rz = 0) => {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    g.rotateZ(rz); g.translate(x, y, z);
    const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    out.push(g);
  };
  const unisci = list => {
    const g = new THREE.BufferGeometry();
    for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) {
      const tot = list.reduce((t, x) => t + x.attributes[k].array.length, 0), a = new Float32Array(tot);
      let o = 0; for (const x of list) { a.set(x.attributes[k].array, o); o += x.attributes[k].array.length; }
      g.setAttribute(k, new THREE.BufferAttribute(a, s));
    }
    return g;
  };
  return {
    larghezza: 1.95, profondita: 0.78, altezza: 0.95,
    crea(q) {
      trova();
      const W = [], F = [], fine = q !== 'leggera';
      for (const z of [-0.3, 0.3]) {
        box(F, '#3e3a37', 1.55, 0.05, 0.06, -0.12, 0.03, z);
        box(F, '#3e3a37', 0.42, 0.05, 0.06, 0.82, 0.14, z, 0.62);
        if (fine) box(F, '#3e3a37', 0.16, 0.05, 0.06, 0.98, 0.3, z, 1.35);
        for (const x of [-0.6, 0.0, 0.5]) box(W, '#6e4c36', 0.06, 0.3, 0.06, x, 0.2, z);
      }
      box(W, '#9b3b2f', 1.35, 0.07, 0.66, -0.08, 0.38, 0);
      if (fine) for (let i = 0; i < 5; i++) box(W, '#b0493a', 0.2, 0.012, 0.64, -0.62 + i * 0.27, 0.42, 0);
      box(W, '#9b3b2f', 0.07, 0.42, 0.66, -0.74, 0.6, 0, -0.18);
      box(W, '#6e4c36', 0.05, 0.05, 0.7, 0.55, 0.43, 0);
      const g = new THREE.Group();
      g.add(new THREE.Mesh(unisci(W), legno), new THREE.Mesh(unisci(F), ferro));
      return g;
    },
  };
}

// --------------------------------------------------------------------------------------------
// Stato per città: pila di tavole, materiale unico, forme per livello (cache)
// --------------------------------------------------------------------------------------------
const STATO = {};
function stato(citta) {
  if (STATO[citta]) return STATO[citta];
  const MOD = citta === 'leolandia' ? { ...LEO, slitta: slitta() } : { ...GUG };
  return STATO[citta] = { MOD, IND: new Map(), TAV: [], forme: {}, MT: null, TX: null };
}
const strato = (S, mt) => {
  const k = mt && mt.map && mt.map.image ? mt.map.image : 'bianco';
  let i = S.IND.get(k);
  if (i === undefined) { S.IND.set(k, i = S.TAV.length); S.TAV.push(k); }
  return i;
};

// livelli: 0 alta, 1 media, 2 lontana (dalla media: muri, tetti e finestre senza minuzie), 3 leggera
function forma(S, n, l) {
  const key = n + '|' + l;
  if (S.forme[key]) return S.forme[key];
  const gr = S.MOD[n].crea(['alta', 'media', 'media', 'leggera'][l]);
  gr.updateMatrixWorld(true);
  const P = [], N = [], U = [], C = [], T = [];
  const nm = new THREE.Matrix3(), p = [0, 1, 2].map(() => new THREE.Vector3()), q = [0, 1, 2].map(() => new THREE.Vector3());
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  gr.traverse(m => {
    if (!m.isMesh) return;
    const g = m.geometry, A = g.attributes, ix = g.index, cnt = ix ? ix.count : A.position.count, mt = m.material;
    const s = strato(S, mt), ve = mt.metalness > 0.1 && mt.roughness < 0.4, dbl = mt.side === THREE.DoubleSide;
    nm.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i + 2 < cnt; i += 3) {
      const v = [i, i + 1, i + 2].map(k => (ix ? ix.getX(k) : k));
      for (let k = 0; k < 3; k++) {
        p[k].fromBufferAttribute(A.position, v[k]).applyMatrix4(m.matrixWorld);
        q[k].fromBufferAttribute(A.normal, v[k]).applyMatrix3(nm).normalize();
      }
      if (l === 2) {
        const ar = e1.subVectors(p[1], p[0]).cross(e2.subVectors(p[2], p[0])).length() / 2;
        if (q[0].y < -0.6 || ar < (ve ? 0.25 : 0.04)) continue;
      }
      const put = (ord, sg) => {
        for (const k of ord) {
          P.push(p[k].x, p[k].y, p[k].z); N.push(q[k].x * sg, q[k].y * sg, q[k].z * sg);
          U.push(A.uv ? A.uv.getX(v[k]) : 0, A.uv ? A.uv.getY(v[k]) : 0);
          if (A.color) C.push(A.color.getX(v[k]), A.color.getY(v[k]), A.color.getZ(v[k])); else C.push(1, 1, 1);
          T.push(s + (ve ? 0.1 : 0));
        }
      };
      put([0, 1, 2], 1);
      if (dbl) put([0, 2, 1], -1);
    }
    g.dispose();
  });
  const geo = new THREE.BufferGeometry();
  for (const [k, a, d] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3], ['strato', T, 1]])
    geo.setAttribute(k, new THREE.Float32BufferAttribute(a, d));
  geo.computeBoundingSphere();
  return S.forme[key] = geo;
}

function materiale(S, W, citta, lite) {
  if (S.MT) return S.MT;
  const n = lite ? 256 : 512, D = new Uint8Array(n * n * 4 * S.TAV.length);
  const cv = document.createElement('canvas'); cv.width = cv.height = n;
  const g = cv.getContext('2d', { willReadFrequently: true });
  S.TAV.forEach((img, i) => {
    g.save(); g.clearRect(0, 0, n, n);
    if (img === 'bianco') { g.fillStyle = '#ffffff'; g.fillRect(0, 0, n, n); }
    else { g.translate(0, n); g.scale(1, -1); g.drawImage(img, 0, 0, n, n); }
    g.restore();
    D.set(g.getImageData(0, 0, n, n).data, i * n * n * 4);
  });
  const t = new THREE.DataArrayTexture(D, n, n, S.TAV.length);
  t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.anisotropy = lite ? 2 : 6; t.needsUpdate = true; S.TX = t;
  const MT = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: new THREE.Color('#ffd79a'), emissiveIntensity: 0.05 });
  MT.userData.k = 0.85;
  if (W) (W.wins ??= []).push(MT);
  MT.onBeforeCompile = s => {
    s.uniforms.pila = { value: S.TX };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float strato;varying float vSt;varying vec2 vU9;varying vec3 vN9,vW9;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSt=strato;vU9=uv;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvN9=transformedNormal;vW9=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray pila;varying float vSt;varying vec2 vU9;varying vec3 vN9,vW9;')
      .replace('#include <map_fragment>', 'float st9=floor(vSt+.02),qu9=fract(vSt+.02);bool ve9=qu9>.07;vec3 tx9=texture(pila,vec3(vU9,st9)).rgb;diffuseColor*=vec4(tx9*1.08,1.);')
      // di notte qualche finestra accesa, di giorno il vetro riflette il cielo
      .replace('#include <emissivemap_fragment>', 'if(ve9){vec3 k9=floor(vW9/vec3(3.2,3.0,3.2)+.03);totalEmissiveRadiance*=step(.6,fract(sin(dot(k9,vec3(12.99,78.23,37.72)))*4375.5));}else totalEmissiveRadiance*=0.;')
      .replace('#include <opaque_fragment>', `if(ve9){vec3 n9=normalize(vN9),v9=normalize(vViewPosition),r9=inverseTransformDirection(reflect(-v9,n9),viewMatrix);float f9=pow(1.-max(dot(n9,v9),0.),4.);vec3 o9=vec3(.75,.82,.9);
#ifdef USE_FOG
o9=fogColor;
#endif
outgoingLight=mix(outgoingLight,mix(o9*.42,mix(o9,o9*vec3(.45,.62,.92),smoothstep(0.,.6,r9.y)),smoothstep(-.05,.08,r9.y)),.2+.45*f9);}
#include <opaque_fragment>`);
  };
  MT.customProgramCacheKey = () => 'citta-' + citta + S.TAV.length;
  return S.MT = MT;
}

// --------------------------------------------------------------------------------------------
// Geometria di supporto
// --------------------------------------------------------------------------------------------
function distSeg(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
  const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L2, 0, 1), px = a[0] + dx * t, pz = a[1] + dz * t;
  return { d: Math.hypot(x - px, z - pz), px, pz };
}

// --------------------------------------------------------------------------------------------
// Montaggio
// --------------------------------------------------------------------------------------------
export function montaCitta({ W, citta = 'leolandia', lotti = [], piazze = [], vie = [], libero = () => true, quota = () => 0, addSol = () => {}, lite = false } = {}) {
  citta = citta === 'gugghiland' ? 'gugghiland' : 'leolandia';
  const leo = citta === 'leolandia', S = stato(citta), MOD = S.MOD;
  const rnd = rand(leo ? 77141 : 91337);
  const q0 = (x, z) => { const v = +quota(x, z); return Number.isFinite(v) ? v : 0; };
  const lista = [], edif = [], tondi = [], uso = {};

  // via più vicina (punto e distanza), usata per orientare le facciate e tenere libere le strade
  const viaVicina = (x, z) => {
    let best = null;
    for (const v of vie) {
      const p = v.p || [];
      for (let i = 0; i + 1 < p.length; i++) {
        const r = distSeg(x, z, p[i], p[i + 1]);
        if (!best || r.d < best.d) best = { ...r, w: v.w || 6 };
      }
    }
    return best;
  };
  const suVia = (x, z, rad) => {
    for (const v of vie) {
      const p = v.p || [];
      for (let i = 0; i + 1 < p.length; i++) if (distSeg(x, z, p[i], p[i + 1]).d < (v.w || 6) / 2 + rad + 0.3) return true;
    }
    return false;
  };
  const inEdif = (x, z, rad) => edif.some(e => {
    const dx = x - e.x, dz = z - e.z, c = Math.cos(e.r), s = Math.sin(e.r);
    return Math.abs(dx * c - dz * s) < e.hw + rad && Math.abs(dx * s + dz * c) < e.hd + rad;
  });
  const okArredo = (x, z, rad) => Number.isFinite(x) && Number.isFinite(z) && !suVia(x, z, rad) && !inEdif(x, z, rad)
    && !tondi.some(t => Math.hypot(t.x - x, t.z - z) < t.r + rad) && libero(x, z, rad) !== false;

  // ---------------- case nei lotti ----------------
  const pool = CASE[citta].filter(n => MOD[n]);
  const maxW = Math.max(...pool.filter(n => !LIMITE[n] || LIMITE[n] > 1).map(n => MOD[n].larghezza));
  const scegli = (w, p, h, cx, cz, vietato) => {
    let best = null, bs = 1e9;
    for (const n of pool) {
      if (LIMITE[n] && (uso[n] || 0) >= LIMITE[n]) continue;
      const m = MOD[n], fx = w / m.larghezza, fz = p / m.profondita;
      let sc = Math.abs(Math.log(fx)) + 0.6 * Math.abs(Math.log(Math.max(fz, 0.7))) + (h ? 0.35 * Math.abs(Math.log(h / m.altezza)) : 0);
      if (fx < 0.7 || fx > 1.3) sc += 3 * Math.abs(Math.log(fx < 0.7 ? fx / 0.7 : fx / 1.3)) + 0.6;
      if (fz < 0.7) sc += 2;
      if (n === vietato) sc += 50;
      if (lista.some(o => o.n === n && Math.hypot(o.x - cx, o.z - cz) < 34)) sc += 8;
      sc += 0.12 * (uso[n] || 0) + rnd() * 0.22;
      if (sc < bs) { bs = sc; best = n; }
    }
    return best;
  };

  for (const L of lotti) {
    if (![L.x, L.z, L.l, L.p].every(Number.isFinite)) continue;
    const ry = Number.isFinite(L.ry) ? L.ry : 0, v = viaVicina(L.x, L.z);
    let k = 0;
    if (v && v.d > 0.01) {
      const dx = (v.px - L.x) / v.d, dz = (v.pz - L.z) / v.d;
      let bd = -2;
      for (let j = 0; j < 4; j++) { const a = ry + j * Math.PI / 2, d = Math.sin(a) * dx + Math.cos(a) * dz; if (d > bd) { bd = d; k = j; } }
    }
    const r = ry + k * Math.PI / 2, Wf = k % 2 ? L.p : L.l, Pf = k % 2 ? L.l : L.p;
    const ax = [Math.cos(r), -Math.sin(r)], az = [Math.sin(r), Math.cos(r)];
    let n = 1;
    if (Wf > maxW * 1.3 || Wf > 24) n = Wf / 2 <= maxW * 1.3 ? 2 : 3;
    let prima = null;
    for (let i = 0; i < n; i++) {
      const w = Wf / n, u = -Wf / 2 + (i + 0.5) * w;
      const cx0 = L.x + ax[0] * u, cz0 = L.z + ax[1] * u;
      const nome = scegli(w, Pf, L.h, cx0, cz0, prima);
      if (!nome) continue;
      prima = nome; uso[nome] = (uso[nome] || 0) + 1;
      const m = MOD[nome];
      const sx = clamp(w * 0.96 / m.larghezza, 0.7, 1.3);
      const sz = clamp(clamp(Pf * 0.96 / m.profondita, 0.7, 1.3), sx / 1.22, sx * 1.22);
      const base = (sx + sz) / 2, sy = clamp(L.h ? L.h / m.altezza : base, Math.max(0.7, base * 0.85), Math.min(1.3, base * 1.15));
      const hd = m.profondita * sz / 2, hw = m.larghezza * sx / 2, zo = Math.max(0, Pf / 2 - hd);
      const x = cx0 + az[0] * zo, z = cz0 + az[1] * zo;
      const ang = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([a, b]) => [x + ax[0] * a + az[0] * b, z + ax[1] * a + az[1] * b]);
      const y = Math.min(q0(x, z), ...ang.map(([a, b]) => q0(a, b)));
      const g = 0.93 + rnd() * 0.12;
      lista.push({ n: nome, x, y, z, r, sx, sy, sz, g, tipo: 'casa' });
      edif.push({ x, z, r, hw, hd });
      addSol(ang, m.altezza * sy);
    }
  }

  // ---------------- arredi ----------------
  const arredo = (n, x, z, r, rad, s = 1) => {
    if (!MOD[n] || !okArredo(x, z, rad)) return false;
    lista.push({ n, x, y: q0(x, z), z, r, sx: s, sy: s, sz: s, g: 0.95 + rnd() * 0.1, tipo: 'arredo' });
    tondi.push({ x, z, r: rad });
    return true;
  };
  const verso = (x, z, tx, tz) => Math.atan2(tx - x, tz - z); // +Z locale verso il bersaglio

  for (const P of piazze) {
    if (![P.x, P.z].every(Number.isFinite)) continue;
    const R = Math.max(5, P.r || 12);
    if (leo) {
      arredo('fontana_legno', P.x, P.z, rnd() * TAU, 1.6);
      const nl = R > 10 ? 6 : 4;
      for (let i = 0; i < nl; i++) { const a = i * TAU / nl + 0.3, x = P.x + Math.cos(a) * R * 0.78, z = P.z + Math.sin(a) * R * 0.78; arredo('lampione_montagna', x, z, verso(x, z, P.x, P.z), 0.4); }
      const ab = ['abete_a', 'abete_b', 'abete_c', 'pino'];
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.9, x = P.x + Math.cos(a) * (R + 3.5), z = P.z + Math.sin(a) * (R + 3.5); arredo(ab[i % 4], x, z, rnd() * TAU, 1.8); }
      for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 1.4, x = P.x + Math.cos(a) * R * 0.55, z = P.z + Math.sin(a) * R * 0.55; arredo(i === 1 ? 'catasta_legna' : 'slitta', x, z, verso(x, z, P.x, P.z) + Math.PI / 2, 1.2); }
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.78, x = P.x + Math.cos(a) * (R + 0.8), z = P.z + Math.sin(a) * (R + 0.8); arredo('staccionata', x, z, verso(x, z, P.x, P.z) + Math.PI, 2.0); }
    } else {
      arredo('fontana_orso', P.x, P.z, rnd() * TAU, 2.6);
      const nb = R > 10 ? 6 : 4;
      for (let i = 0; i < nb; i++) {
        const a = i * TAU / nb, x = P.x + Math.cos(a) * R * 0.55, z = P.z + Math.sin(a) * R * 0.55;
        if (arredo('panchina', x, z, verso(x, z, P.x, P.z), 1.0) && i % 3 === 1) {
          // orsetto seduto accanto alla panchina
          const b = a + 0.14, xb = P.x + Math.cos(b) * R * 0.68, zb = P.z + Math.sin(b) * R * 0.68;
          arredo('orso_seduto', xb, zb, verso(xb, zb, P.x, P.z), 0.45);
        }
        const c = a + Math.PI / nb, xa = P.x + Math.cos(c) * R * 0.62, za = P.z + Math.sin(c) * R * 0.62;
        arredo('aiuola', xa, za, rnd() * TAU, 1.25);
      }
      for (let i = 0; i < nb; i++) { const a = i * TAU / nb + 0.4, x = P.x + Math.cos(a) * R * 0.86, z = P.z + Math.sin(a) * R * 0.86; arredo('lampione', x, z, 0, 0.35); }
      const as = rnd() * TAU, xs = P.x + Math.cos(as) * R * 0.32, zs = P.z + Math.sin(as) * R * 0.32;
      arredo('orso_statua', xs, zs, verso(xs, zs, P.x, P.z) + Math.PI, 1.0);
      for (let i = 0; i < 2; i++) { const a = as + Math.PI * (0.6 + i * 0.8), x = P.x + Math.cos(a) * R * 0.75, z = P.z + Math.sin(a) * R * 0.75; arredo('orso_in_piedi', x, z, verso(x, z, P.x, P.z), 0.5); }
    }
  }

  for (const V of vie) {
    const p = V.p || [], w = V.w || 6;
    let acc = 0, lato = 1, cont = 0;
    for (let i = 0; i + 1 < p.length; i++) {
      const a = p[i], b = p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], Ls = Math.hypot(dx, dz);
      if (!(Ls > 0.5)) continue;
      const ux = dx / Ls, uz = dz / Ls, nx = -uz, nz = ux;
      for (let t = (12 - acc + 12) % 12; t < Ls; t += 12) {
        const cx = a[0] + ux * t, cz = a[1] + uz * t, s = lato; lato = -lato; cont++;
        const x1 = cx + nx * s * (w / 2 + 0.9), z1 = cz + nz * s * (w / 2 + 0.9);
        const along = Math.atan2(-uz, ux);
        if (cont % 2 === 1) {
          arredo(leo ? 'lampione_montagna' : 'lampione', x1, z1, verso(x1, z1, cx, cz), 0.35);
        }
        const x2 = cx + nx * s * (w / 2 + 2.8), z2 = cz + nz * s * (w / 2 + 2.8), k = cont % 6;
        if (leo) {
          const n = ['abete_c', 'catasta_legna', 'abete_a', 'staccionata', 'pino', 'slitta'][k];
          const rad = n.startsWith('abete') || n === 'pino' ? 1.6 : n === 'staccionata' ? 2.0 : 1.1;
          arredo(n, x2, z2, n === 'staccionata' || n === 'catasta_legna' || n === 'slitta' ? along : rnd() * TAU, rad);
        } else {
          const n = ['aiuola', 'panchina', 'aiuola', cont % 18 == 3 ? 'orso_in_piedi' : 'aiuola', 'panchina', cont % 24 == 5 ? 'orso_seduto' : 'aiuola'][k];
          arredo(n, x2, z2, verso(x2, z2, cx, cz), n === 'aiuola' ? 1.25 : n === 'panchina' ? 1.0 : 0.5);
        }
      }
      acc = (acc + Ls) % 12;
    }
  }

  // ---------------- istanze e livelli di dettaglio ----------------
  const gr = new THREE.Group();
  gr.name = 'citta_' + citta;
  const F = {};
  for (const v of lista) (F[v.n] ??= { c: 0, casa: v.tipo === 'casa' }).c++;
  // livelli usati: case 0..3 (leggero: 1 e 3), arredi 1 e 3 (leggero: solo 3)
  const LV = (casa) => casa ? (lite ? [1, 3] : [0, 1, 2, 3]) : (lite ? [3] : [1, 3]);
  for (const n in F) for (const l of LV(F[n].casa)) forma(S, n, l);
  const mat = typeof document !== 'undefined' ? materiale(S, W, citta, lite) : new THREE.MeshLambertMaterial({ vertexColors: true });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), Pv = new THREE.Vector3(), Sv = new THREE.Vector3();
  for (const v of lista) v.m = M.compose(Pv.set(v.x, v.y, v.z), Q.setFromAxisAngle(U, v.r), Sv.set(v.sx, v.sy, v.sz)).toArray();
  for (const n in F) {
    F[n].m = {};
    for (const l of LV(F[n].casa)) {
      const im = new THREE.InstancedMesh(forma(S, n, l), mat, F[n].c);
      im.count = 0; im.visible = false; im.frustumCulled = false;
      im.castShadow = l < 2; im.receiveShadow = true;
      im.userData.fermo = 0; im.userData.no = 1; im.userData.vd = 0;
      im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(F[n].c * 3).fill(1), 3);
      gr.add(im); F[n].m[l] = im;
    }
  }
  if (W && W.grp) W.grp.add(gr);

  const D = lite ? [0, 70, 0, 1e9] : [45, 130, 420, 1e9], DA = lite ? 0 : 55, VD = lite ? 1100 : 1800;
  let ux = 1e9, uy = 0, uz = 0;
  const vista = (camera) => {
    const c = camera && camera.position ? camera.position : camera;
    if (!c || !Number.isFinite(c.x)) return;
    if ((c.x - ux) ** 2 + (c.y - uy) ** 2 + (c.z - uz) ** 2 < 9) return;
    ux = c.x; uy = c.y; uz = c.z;
    for (const n in F) for (const l in F[n].m) F[n].m[l].count = 0;
    for (const v of lista) {
      const d = Math.hypot(v.x - c.x, Math.max(0, c.y - v.y - 10), v.z - c.z);
      if (d > VD) continue;
      let l;
      if (F[v.n].casa) l = lite ? (d < D[1] ? 1 : 3) : d < D[0] ? 0 : d < D[1] ? 1 : d < D[2] ? 2 : 3;
      else l = lite ? 3 : d < DA ? 1 : 3;
      const m = F[v.n].m[l], i = m.count++;
      m.instanceMatrix.array.set(v.m, i * 16);
      const t9 = v.c || [1, 1, 1]; m.instanceColor.setXYZ(i, v.g * t9[0], v.g * t9[1], v.g * t9[2]);
    }
    for (const n in F) for (const l in F[n].m) {
      const m = F[n].m[l];
      m.visible = m.count > 0;
      if (m.count) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
    }
  };
  return { vista, lista, gruppo: gr };
}
