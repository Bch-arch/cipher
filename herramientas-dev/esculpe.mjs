// Esculpe la mano humana y calcula la luz que llega a cada rincón de las tres piezas. Solo hace falta si cambias las formas:
//   npm run esculpe   →   src/formas/humana.bin y src/formas/luz.bin
import { mkdirSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { CAMPOS, POSES, candado, girX, girY, girZ, lleva, manoRobot, mul, radio } from '../src/js/formas.js';

/* ---------- Esqueleto ---------- */
const DEDOS = [
  { base: [8.9, 0.1, 2.5], abre: 4, largo: [4.4, 2.6, 2.0], r: [[1.0, 0.85, 0.86], [0.84, 0.76, 0.76], [0.75, 0.72, 0.56]] },
  { base: [9.3, 0.32, 0.62], abre: 0, largo: [4.9, 3.0, 2.1], r: [[1.03, 0.87, 0.88], [0.86, 0.78, 0.78], [0.77, 0.73, 0.57]] },
  { base: [8.8, 0.12, -1.22], abre: -4, largo: [4.5, 2.8, 2.05], r: [[0.98, 0.82, 0.83], [0.81, 0.74, 0.74], [0.73, 0.69, 0.54]] },
  { base: [7.9, -0.3, -2.9], abre: -10, largo: [3.5, 2.0, 1.85], r: [[0.86, 0.71, 0.72], [0.7, 0.63, 0.64], [0.63, 0.59, 0.46]] },
];
const PULGAR = { largo: [4.4, 3.3, 2.35], r: [[1.2, 1.12, 1.0], [0.98, 0.86, 0.9], [0.88, 0.9, 0.64]] };
function esqueleto(p) {
  const raiz = girZ(p.muneca), H = [{ R: girZ(p.brazo), o: [0, 0, 0], L: 0 }, { R: raiz, o: [0, 0, 0], L: 8.5 }];
  let R = mul(mul(raiz, mul(girY(p.pulgar.fuera), girZ(-p.pulgar.baja))), girX(48)), o = lleva(raiz, [0, 0, 0], 1.3, -0.7, 1.75);
  PULGAR.largo.forEach((L, j) => { if (j) R = mul(R, girZ(-p.pulgar.dobla[j - 1])); H.push({ R, o, L, dedo: 4, j }); o = lleva(R, o, L, 0, 0); });
  DEDOS.forEach((d, i) => { R = mul(raiz, girY(-d.abre)); o = lleva(raiz, [0, 0, 0], ...d.base); d.largo.forEach((L, j) => { R = mul(R, girZ(-p.dedos[i][j])); H.push({ R, o, L, dedo: i, j }); o = lleva(R, o, L, 0, 0); }); });
  return H;
}
const A = esqueleto(POSES.humana[0]), B = esqueleto(POSES.humana[1]);
const local = (h, x, y, z) => { const R = h.R, a = x - h.o[0], b = y - h.o[1], c = z - h.o[2]; return [R[0] * a + R[3] * b + R[6] * c, R[1] * a + R[4] * b + R[7] * c, R[2] * a + R[5] * b + R[8] * c]; };

/* ---------- Escultura: distancia a la piel ---------- */
const { abs, exp, hypot, max, min, sqrt } = Math;
const une = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * h * k / 6; }, quita = (a, b, k) => -une(-a, b, k);
const lima = (a, b, v) => { const t = min(max((v - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const bola = (x, y, z, cx, cy, cz, a, b, c) => { const p = (x - cx) / a, q = (y - cy) / b, r = (z - cz) / c, k = hypot(p, q, r), g = hypot(p / a, q / b, r / c); return k < 1e-4 ? -min(a, b, c) : (k * (k - 1)) / g; };
const vara = (x, y, z, a, b, ra, rb) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = min(max(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0), 1); return hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - ra - (rb - ra) * t; };
const linea = (x, y, L) => { let m = 1e9; for (let i = 1; i < L.length; i++) { const [ax, ay] = L[i - 1], [bx, by] = L[i], dx = bx - ax, dy = by - ay, t = min(max(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0), 1); m = min(m, hypot(x - ax - dx * t, y - ay - dy * t)); } return m; };
const curva = (L, pasos = 6) => { const s = []; for (let i = 0; i < L.length - 1; i++) { const p = [L[max(i - 1, 0)], L[i], L[i + 1], L[min(i + 2, L.length - 1)]]; for (let k = 0; k < pasos; k++) { const t = k / pasos; s.push([0, 1].map((c) => 0.5 * (2 * p[1][c] + (p[2][c] - p[0][c]) * t + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * t * t + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * t * t * t))); } } s.push(L.at(-1)); return s; };
const surco = (v, ancho) => exp(-(v * v) / (ancho * ancho));
const INICIO = [[0.5, 0.3, 1.45], [0.3, 0.45, 0.45], [0.3, 0.35, -0.6], [0.5, 0.05, -1.55]], RMETA = [[1.3, 1.06, 1.08], [1.2, 1.05, 1.1], [1.15, 1.0, 1.04], [1.15, 0.96, 0.95]];
// Venas del dorso (x, z) y del antebrazo por el lado que se ve (x, y)
const VENAS = [[[-1.5, 1.2], [1.2, 1.5], [3.2, 0.9], [5.4, 1.6], [7.4, 1.55]], [[3.2, 0.9], [5, 0.1], [6.6, -0.35], [7.9, -0.3]], [[-1.8, -0.4], [1, -0.6], [3.4, -1.4], [5.6, -1.9], [7.2, -2.1]], [[3.4, -1.4], [4.6, -0.7], [5, 0.1]]].map((l) => curva(l));
const VENAB = [[[-24, 0.4], [-17, 1.3], [-11, 0.7], [-6.5, 1.1], [-2.6, 0.5], [0.4, 0.95]], [[-13.6, 0.95], [-10, -0.5], [-6.4, -0.3], [-3.6, -0.75]]].map((l) => curva(l));
const NUDILLO = DEDOS.map((d) => [d.base[0], d.base[2]]), TENDON = NUDILLO.map((n, i) => [[-3.5, 0.25 - i * 0.16], [0.6, 0.55 - i * 0.34], [n[0] - 0.4, n[1]]]);

function falange([u, v, w], h, dato) {
  const { largo, r } = dato, j = h.j, L = largo[j], R = r[j], gordo = h.dedo === 4, t = min(max(u, 0), L), rr = radio(R, t / L), fin = j === 2;
  const sy = fin ? (gordo ? 0.8 : 0.87) : 0.97, sz = gordo ? (fin ? 1.12 : 1.02) : 1;
  let d = (sqrt((u - t) ** 2 + (v / sy) ** 2 + (w / sz) ** 2) - rr) * min(sy, 1);
  // Yemas y carne de la cara de abajo
  d = fin ? une(d, bola(u, v, w, L * 0.62, -0.16, 0, L * 0.5, R[1] * 0.86, R[1] * 0.93 * sz), 0.35) : une(d, bola(u, v, w, L * 0.5, -R[1] * 0.34, 0, L * 0.36, R[1] * 0.86, R[1] * 0.93), 0.4);
  if (gordo && !j) d = une(d, bola(u, v, w, 1.7, -0.35, -0.5, 2.5, 1.25, 1.25), 0.8);
  if (j) d = une(d, bola(u, v, w, 0.02, 0.05, 0, R[0] * (gordo ? 0.94 : 0.98), R[0] * (gordo ? 0.94 : 0.98), R[0] * (gordo ? 0.98 : 1.05)), gordo ? 0.6 : 0.3); // hueso de la articulación
  return d;
}
// Pliegues y uña: relieves finos sobre la piel, en el marco de cada falange
function relieve([u, v, w], h, dato) {
  const { largo, r } = dato, j = h.j, L = largo[j], R = r[j], gordo = h.dedo === 4; let d = 0, una = 0, luna = 0;
  if (j && u > -0.9 && u < 0.9) {
    const arriba = lima(0.05, 0.5, v / R[0]), abajo = lima(0.05, 0.5, -v / R[0]), curvo = 0.12 * (w / R[0]) ** 2, n = j === 1 || gordo ? [-0.3, 0, 0.3] : [-0.1, 0.12];
    for (const c of n) d += (gordo ? 0.014 : 0.026) * surco(u - c - curvo * Math.sign(c), 0.11) * arriba * lima(1.05, 0.55, abs(w) / R[0]);
    d -= (j === 1 ? 0.05 : 0.02) * surco(u, 0.36) * arriba; d += (gordo ? 0.035 * surco(u + 0.05, 0.2) : 0.075 * surco(u + 0.05, 0.13)) * abajo;
  }
  if (!j && !gordo) { const abajo = lima(0.05, 0.5, -v / R[0]); d += 0.08 * surco(u - 1.55, 0.09) * abajo; }
  if (j === 2 && v > 0) {
    const a = L * 0.4, b = L + R[2] * 0.66, m = R[1] * (gordo ? 0.88 : 0.72), base = a + 0.16 * (w / m) ** 2, largoU = min(u - base, b - 0.22 * (w / m) ** 2 - u), dentro = min(largoU, m - abs(w));
    una = lima(-0.09, 0.09, dentro); d -= 0.035 * una * lima(-0.1, 0.5, u - a) + 0.012 * una; if (dentro < 0.3) d += 0.05 * surco(dentro + 0.1, 0.13) * lima(b + 0.1, b - 0.3, u); 
    luna = una * lima(0.34, 0.2, hypot(u - base + 0.04, w * 0.7)); if (u < a) d -= 0.03 * surco(u - a + 0.2, 0.17) * lima(m, m * 0.5, abs(w));
  }
  return [d, una, luna];
}
export function piel(x, y, z, mira) {
  // Antebrazo y muñeca
  const q = local(B[0], x, y, z), qx = q[0], qy = q[1], qz = q[2]; let brazo = 1e3;
  if (qx < 3.5) {
    const s = max(-qx, -0.5), ry = radio([1.52, 1.62, 2.05, 2.6, 3.0, 3.2], s / 26), rz = radio([2.3, 2.3, 2.75, 3.3, 3.7, 3.9], s / 26);
    const k = hypot(qy / ry, qz / rz), g = hypot(qy / ry / ry, qz / rz / rz); brazo = k < 1e-3 ? -ry : (k * (k - 1)) / g; if (qx > 0.5) brazo = hypot(max(brazo, 0), qx - 0.5) + min(brazo, 0);
    brazo = une(brazo, bola(qx, qy, qz, -1.4, 0.95, -1.6, 1.05, 0.85, 0.8), 0.6); brazo = une(brazo, bola(qx, qy, qz, -0.9, 0.15, 1.85, 1.5, 1.0, 0.72), 0.7);
    brazo = une(brazo, bola(qx, qy, qz, -16.5, 0.8, 2.4, 8.5, 2.2, 2.1), 1.4); brazo = une(brazo, bola(qx, qy, qz, -17, -1.5, 0, 9, 2.4, 3), 1.6);
    const abajo = lima(-0.2, -0.9, qy / ry); brazo -= abajo * (0.12 * surco(linea(qx, qz, [[-10, 0.7], [0.5, 0.55]]), 0.2) + 0.08 * surco(linea(qx, qz, [[-10, -0.1], [0.5, 0.05]]), 0.18)) * lima(-10, -5, qx);
    brazo += 0.05 * abajo * (surco(qx + 0.15, 0.09) + surco(qx + 0.65, 0.08));
  }
  // Palma
  const p = local(B[1], x, y, z), px = p[0], py = p[1], pz = p[2]; let palma = 1e3;
  if (px > -4 && px < 12) {
    for (let i = 0; i < 4; i++) { const a = INICIO[i], b = DEDOS[i].base, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = min(max(((px - a[0]) * dx + (py - a[1]) * dy + (pz - a[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0), 1); palma = une(palma, hypot(px - a[0] - dx * t, py - a[1] - dy * t, pz - a[2] - dz * t) - radio(RMETA[i], t), 1.1); }
    palma = une(palma, bola(px, py, pz, 3.1, -1.05, 1.5, 2.9, 1.3, 1.45), 1.1); palma = une(palma, bola(px, py, pz, 3.2, -1.05, -1.75, 3.2, 1.25, 1.25), 1.1);
    palma = une(palma, bola(px, py, pz, 7.7, -0.85, -0.1, 1.2, 0.72, 3.0), 0.8); palma = quita(palma, bola(px, py, pz, 5.2, -2.6, 0, 2.4, 0.95, 1.5), 0.9);
    palma = une(palma, bola(px, py, pz, 4.9, 0.05, 2.5, 2.7, 0.92, 0.95), 0.9);
    for (let i = 0; i < 4; i++) { const b = DEDOS[i].base; palma = une(palma, bola(px, py, pz, b[0] - 0.05, b[1] + 0.2, b[2], 0.95, 0.92, 0.86 - (i === 3 ? 0.1 : 0)), 0.4); }
  }
  let d = une(brazo, palma, 1.6);
  // Tendones, venas y valles entre nudillos: relieve del dorso
  if (d < 0.5 && d > -0.6) {
    if (py > 0 && px > -5 && px < 10) {
      const m = lima(0.1, 0.8, py); let s = 0; for (let i = 0; i < 4; i++) s += 0.1 * surco(linea(px, pz, TENDON[i]), 0.2) * lima(-3, 1.5, px);
      for (const l of VENAS) s += 0.075 * surco(linea(px, pz, l), 0.15); d -= s * m;
      for (let i = 0; i < 3; i++) { const cx = (NUDILLO[i][0] + NUDILLO[i + 1][0]) / 2, cz = (NUDILLO[i][1] + NUDILLO[i + 1][1]) / 2; d += 0.16 * surco(px - cx + 0.3, 1.0) * surco(pz - cz, 0.3) * m; }
    }
    if (qx < 1 && qz > 0) { let s = 0; for (const l of VENAB) s += surco(linea(qx, qy, l), 0.17); d -= 0.075 * s * lima(0.2, 1.2, qz) * lima(-24, -18, qx); }
  }
  // Dedos: cada uno se funde con la palma, no con su vecino
  let una = 0, luna = 0; const base = d; let cerca = 1e3, cual = 1, listo = d;
  for (let i = 0; i < 5; i++) {
    const dato = i === 4 ? PULGAR : DEDOS[i], ini = i === 4 ? 2 : 5 + i * 3; let f = 1e3, r = 0, mejor = 1e3;
    if (hypot(x - B[ini + 1].o[0], y - B[ini + 1].o[1], z - B[ini + 1].o[2]) > 9) continue;
    for (let j = 0; j < 3; j++) { const h = B[ini + j], l = local(h, x, y, z), e = falange(l, h, dato); f = une(f, e, 0.32); if (e < mejor) { mejor = e; } if (e < 0.6) { const [s, a, b] = relieve(l, h, dato); r += s; if (a > una && e < 0.25) { una = a; luna = b; } } if (e < cerca) { cerca = e; cual = ini + j; } }
    f += r; listo = min(listo, une(base, f, i === 4 ? 1.5 : 0.75));
  }
  // El pulgar llega a la muñeca con dos tendones marcados
  if (x > -6 && x < 5 && z > 0) { const a = lleva(B[2].R, B[2].o, 0.2, 0.95, 0.35), b = lleva(B[2].R, B[2].o, 0.4, 0.35, 0.95); listo = une(listo, vara(x, y, z, lleva(B[0].R, [0, 0, 0], -4.2, 0.55, 1.3), a, 0.02, 0.1), 0.8); listo = une(listo, vara(x, y, z, lleva(B[0].R, [0, 0, 0], -4.2, -0.1, 1.75), b, 0.02, 0.08), 0.8); }
  if (mira) { mira.una = una; mira.luna = luna; mira.hueso = cerca < base + 0.05 ? cual : qx < 0 ? 0 : 1; mira.qx = qx; }
  return max(listo, -24 - qx);
}

/* ---------- Trabajo repartido entre los núcleos ---------- */
const reparte = (tarea, total, datos, trozos = availableParallelism()) => Promise.all(Array.from({ length: trozos }, (_, i) => new Promise((si, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { tarea, desde: Math.floor((total * i) / trozos), hasta: Math.floor((total * (i + 1)) / trozos), i, trozos, ...datos } }); w.once('message', si); w.once('error', no); })));
const V = 0.075, CAJA = { min: [-25, -12.2, -6.4], dim: [608, 240, 192] }, BL = 8;
if (!isMainThread) {
  const w = workerData;
  if (w.tarea === 'malla') { // rellena la rejilla solo cerca de la piel
    const F = new Float32Array(w.campo), [nx, ny, nz] = CAJA.dim, bx = nx / BL, by = ny / BL, bz = nz / BL, R = BL * V * 0.88;
    for (let b = w.i; b < bx * by * bz; b += w.trozos) {
      const i = b % bx, j = Math.floor(b / bx) % by, k = Math.floor(b / bx / by), P = [i, j, k].map((c, e) => CAJA.min[e] + (c + 0.5) * BL * V), lejos = piel(...P);
      const llena = abs(lejos) < R + 0.45;
      for (let c = 0; c < BL; c++) for (let e = 0; e < BL; e++) for (let a = 0; a < BL; a++) { const X = i * BL + a, Y = j * BL + e, Z = k * BL + c; F[X + nx * (Y + ny * Z)] = llena ? piel(CAJA.min[0] + X * V, CAJA.min[1] + Y * V, CAJA.min[2] + Z * V) : lejos; }
    }
    parentPort.postMessage(1);
  } else if (w.tarea === 'luz') { // cuánta luz llega a cada vértice y desde dónde
    const P = new Float32Array(w.P), N = new Float32Array(w.N), S = new Int8Array(w.S), rayo = arbol(P, new Uint32Array(w.I)), K = w.rayos;
    for (let i = w.i; i < P.length / 3; i += w.trozos) {
      const n = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], t = abs(n[0]) > 0.8 ? [0, 1, 0] : [1, 0, 0]; let u = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]]; const l = hypot(...u); u = u.map((c) => c / l); const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
      let s = 0; const m = [0, 0, 0], o = [0, 1, 2].map((c) => P[i * 3 + c] + n[c] * 0.06), giro = (i * 0.61803) % 1;
      for (let k = 0; k < K; k++) { const r = sqrt((k + 0.5) / K), g = (k * 0.61803398875 + giro) * 6.2831853, a = r * Math.cos(g), b = r * Math.sin(g), h = sqrt(1 - r * r), d = [0, 1, 2].map((c) => u[c] * a + v[c] * b + n[c] * h), q = rayo(o, d, 9), libre = q < 0 ? 1 : lima(1, 9, q) * 0.8; s += libre; for (let c = 0; c < 3; c++) m[c] += d[c] * libre; }
      const L = hypot(...m) || 1; for (let c = 0; c < 3; c++) S[i * 4 + c] = Math.round((m[c] / L) * 100); S[i * 4 + 3] = Math.round((s / K) * 100);
    }
    parentPort.postMessage(1);
  }
}
// Árbol de cajas para lanzar rayos contra los triángulos
function arbol(P, I) {
  const n = I.length / 3, orden = Uint32Array.from({ length: n }, (_, i) => i), C = new Float32Array(n * 3), nodos = []; for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) C[i * 3 + c] = (P[I[i * 3] * 3 + c] + P[I[i * 3 + 1] * 3 + c] + P[I[i * 3 + 2] * 3 + c]) / 3;
  const crea = (a, b) => {
    const k = nodos.length / 8; nodos.push(1e9, 1e9, 1e9, -1e9, -1e9, -1e9, a, b); for (let i = a; i < b; i++) for (let q = 0; q < 3; q++) for (let c = 0; c < 3; c++) { const v = P[I[orden[i] * 3 + q] * 3 + c]; nodos[k * 8 + c] = min(nodos[k * 8 + c], v); nodos[k * 8 + 3 + c] = max(nodos[k * 8 + 3 + c], v); }
    if (b - a > 6) { const s = [0, 1, 2].map((c) => nodos[k * 8 + 3 + c] - nodos[k * 8 + c]), e = s.indexOf(max(...s)), t = orden.slice(a, b).sort((x, y) => C[x * 3 + e] - C[y * 3 + e]); orden.set(t, a); const m = (a + b) >> 1; crea(a, m); nodos[k * 8 + 7] = -crea(m, b); }
    return k;
  };
  crea(0, n); const D = Float64Array.from(nodos), pila = new Int32Array(64);
  return (o, d, lejos) => {
    const ix = 1 / (d[0] || 1e-9), iy = 1 / (d[1] || 1e-9), iz = 1 / (d[2] || 1e-9); let s = 1, mejor = lejos, dio = false; pila[0] = 0;
    while (s) {
      const k = pila[--s] * 8, a = (D[k] - o[0]) * ix, b = (D[k + 3] - o[0]) * ix, c = (D[k + 1] - o[1]) * iy, e = (D[k + 4] - o[1]) * iy, f = (D[k + 2] - o[2]) * iz, g = (D[k + 5] - o[2]) * iz;
      if (max(min(a, b), min(c, e), min(f, g), 0) > min(max(a, b), max(c, e), max(f, g), mejor)) continue;
      if (D[k + 7] < 0) { pila[s++] = k / 8 + 1; pila[s++] = -D[k + 7]; continue; }
      for (let i = D[k + 6]; i < D[k + 7]; i++) {
        const t = orden[i] * 3, A = I[t] * 3, Q = I[t + 1] * 3, Z = I[t + 2] * 3, x1 = P[Q] - P[A], y1 = P[Q + 1] - P[A + 1], z1 = P[Q + 2] - P[A + 2], x2 = P[Z] - P[A], y2 = P[Z + 1] - P[A + 1], z2 = P[Z + 2] - P[A + 2];
        const hx = d[1] * z2 - d[2] * y2, hy = d[2] * x2 - d[0] * z2, hz = d[0] * y2 - d[1] * x2, det = x1 * hx + y1 * hy + z1 * hz; if (abs(det) < 1e-12) continue; const inv = 1 / det, sx = o[0] - P[A], sy = o[1] - P[A + 1], sz = o[2] - P[A + 2], u = (sx * hx + sy * hy + sz * hz) * inv; if (u < 0 || u > 1) continue;
        const qx = sy * z1 - sz * y1, qy = sz * x1 - sx * z1, qz = sx * y1 - sy * x1, v = (d[0] * qx + d[1] * qy + d[2] * qz) * inv; if (v < 0 || u + v > 1) continue; const h = (x2 * qx + y2 * qy + z2 * qz) * inv; if (h > 0.02 && h < mejor) { mejor = h; dio = true; }
      }
    }
    return dio ? mejor : -1;
  };
}

/* ---------- De la rejilla a triángulos, y a menos triángulos ---------- */
function red(F) {
  const [nx, ny, nz] = CAJA.dim, id = new Map(), P = [], T = [], at = (x, y, z) => F[x + nx * (y + ny * z)];
  const vert = (x, y, z) => { const k = x + nx * (y + ny * z); let v = id.get(k); if (v !== undefined) return v; let sx = 0, sy = 0, sz = 0, c = 0; for (let e = 0; e < 12; e++) { const eje = e >> 2, a = e & 1, b = (e >> 1) & 1, p = eje === 0 ? [0, a, b] : eje === 1 ? [a, 0, b] : [a, b, 0], q = [...p]; q[eje] = 1; const f = at(x + p[0], y + p[1], z + p[2]), g = at(x + q[0], y + q[1], z + q[2]); if (f < 0 !== g < 0) { const t = f / (f - g); sx += p[0] + (q[0] - p[0]) * t; sy += p[1] + (q[1] - p[1]) * t; sz += p[2] + (q[2] - p[2]) * t; c++; } } v = P.length / 3; P.push(CAJA.min[0] + (x + sx / c) * V, CAJA.min[1] + (y + sy / c) * V, CAJA.min[2] + (z + sz / c) * V); id.set(k, v); return v; };
  const cara = (a, b, c, d, gira) => gira ? T.push(a, c, b, b, c, d) : T.push(a, b, c, c, b, d);
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const f = at(x, y, z) < 0; if (f !== at(x + 1, y, z) < 0) cara(vert(x, y - 1, z - 1), vert(x, y, z - 1), vert(x, y - 1, z), vert(x, y, z), !f); if (f !== at(x, y + 1, z) < 0) cara(vert(x - 1, y, z - 1), vert(x - 1, y, z), vert(x, y, z - 1), vert(x, y, z), !f); if (f !== at(x, y, z + 1) < 0) cara(vert(x - 1, y - 1, z), vert(x, y - 1, z), vert(x - 1, y, z), vert(x, y, z), !f); }
  return { P: Float64Array.from(P), T: Uint32Array.from(T) };
}
// Quita primero las aristas que menos cambian la forma (errores cuadráticos de Garland y Heckbert)
function aligera({ P, T }, meta, peso) {
  const n = P.length / 3, Q = new Float64Array(n * 10), de = Array.from({ length: n }, () => []), vivo = new Uint8Array(n).fill(1), sello = new Uint32Array(n), viva = new Uint8Array(T.length / 3).fill(1);
  const plano = (a, b, c) => { const x1 = P[b * 3] - P[a * 3], y1 = P[b * 3 + 1] - P[a * 3 + 1], z1 = P[b * 3 + 2] - P[a * 3 + 2], x2 = P[c * 3] - P[a * 3], y2 = P[c * 3 + 1] - P[a * 3 + 1], z2 = P[c * 3 + 2] - P[a * 3 + 2]; return [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2]; };
  for (let t = 0; t < T.length / 3; t++) { const v = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]], m = plano(...v), l = hypot(...m) || 1e-12, [a, b, c] = m.map((k) => k / l), d = -(a * P[v[0] * 3] + b * P[v[0] * 3 + 1] + c * P[v[0] * 3 + 2]), w = l * peso(P[v[0] * 3], P[v[0] * 3 + 1], P[v[0] * 3 + 2]), q = [a * a, a * b, a * c, a * d, b * b, b * c, b * d, c * c, c * d, d * d]; for (const k of v) { de[k].push(t); for (let i = 0; i < 10; i++) Q[k * 10 + i] += q[i] * w; } }
  const S = new Float64Array(10), err = (x, y, z) => S[0] * x * x + 2 * S[1] * x * y + 2 * S[2] * x * z + 2 * S[3] * x + S[4] * y * y + 2 * S[5] * y * z + 2 * S[6] * y + S[7] * z * z + 2 * S[8] * z + S[9];
  const mira = (a, b) => { for (let i = 0; i < 10; i++) S[i] = Q[a * 10 + i] + Q[b * 10 + i]; const dd = (P[a * 3] - P[b * 3]) ** 2 + (P[a * 3 + 1] - P[b * 3 + 1]) ** 2 + (P[a * 3 + 2] - P[b * 3 + 2]) ** 2; let mejor = [0, 0, 0, 1e30]; for (const t of [0, 0.25, 0.5, 0.75, 1]) { const x = P[a * 3] + (P[b * 3] - P[a * 3]) * t, y = P[a * 3 + 1] + (P[b * 3 + 1] - P[a * 3 + 1]) * t, z = P[a * 3 + 2] + (P[b * 3 + 2] - P[a * 3 + 2]) * t, e = err(x, y, z); if (e < mejor[3]) mejor = [x, y, z, e]; } mejor[3] += dd * dd * 4e-5 * peso(mejor[0], mejor[1], mejor[2]); return mejor; };
  const mont = [], sube = (e) => { let i = mont.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (mont[p][0] <= e[0]) break; mont[i] = mont[p]; i = p; } mont[i] = e; }, baja = () => { const r = mont[0], e = mont.pop(); if (mont.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= mont.length) break; if (c + 1 < mont.length && mont[c + 1][0] < mont[c][0]) c++; if (mont[c][0] >= e[0]) break; mont[i] = mont[c]; i = c; } mont[i] = e; } return r; };
  const arista = (a, b) => { const m = mira(a, b); sube([m[3], a, b, sello[a], sello[b], m[0], m[1], m[2]]); };
  for (let t = 0; t < T.length / 3; t++) for (let k = 0; k < 3; k++) { const a = T[t * 3 + k], b = T[t * 3 + ((k + 1) % 3)]; if (a < b) arista(a, b); }
  let quedan = n; while (quedan > meta && mont.length) {
    const [, a, b, sa, sb, x, y, z] = baja(); if (!vivo[a] || !vivo[b] || sello[a] !== sa || sello[b] !== sb) continue;
    const vec = (v) => { const s = new Set(); for (const t of de[v]) if (viva[t]) for (let k = 0; k < 3; k++) s.add(T[t * 3 + k]); s.delete(v); return s; }, va = vec(a), vb = vec(b); let com = 0; for (const v of va) if (vb.has(v)) com++; if (com !== 2) continue;
    let mal = false; for (const [v, o] of [[a, b], [b, a]]) { for (const t of de[v]) { if (!viva[t]) continue; const i = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]]; if (i.includes(o)) continue; const m = plano(...i), g = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]; P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; const r = plano(...i); [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]] = g; if (m[0] * r[0] + m[1] * r[1] + m[2] * r[2] < 0.25 * hypot(...m) * hypot(...r)) { mal = true; break; } } if (mal) break; } if (mal) continue;
    P[a * 3] = x; P[a * 3 + 1] = y; P[a * 3 + 2] = z; for (let i = 0; i < 10; i++) Q[a * 10 + i] += Q[b * 10 + i]; vivo[b] = 0; quedan--; sello[a]++;
    for (const t of de[b]) { if (!viva[t]) continue; const i = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]]; if (i.includes(a)) viva[t] = 0; else { T[t * 3 + i.indexOf(b)] = a; de[a].push(t); } } de[a] = de[a].filter((t) => viva[t]); for (const v of vec(a)) arista(a, v);
  }
  const nuevo = new Int32Array(n).fill(-1), P2 = [], T2 = []; for (let t = 0; t < T.length / 3; t++) if (viva[t]) for (let k = 0; k < 3; k++) { const v = T[t * 3 + k]; if (nuevo[v] < 0) { nuevo[v] = P2.length / 3; P2.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); } T2.push(nuevo[v]); }
  return { P: P2, T: T2 };
}
const compartido = (Tipo, v) => { const a = new Tipo(new SharedArrayBuffer((typeof v === 'number' ? v : v.length) * Tipo.BYTES_PER_ELEMENT)); if (typeof v !== 'number') a.set(v); return a; };
async function ilumina(P, N, I, rayos = 220) { const p = compartido(Float32Array, P), n = compartido(Float32Array, N), i = compartido(Uint32Array, I), s = compartido(Int8Array, (P.length / 3) * 4); await reparte('luz', 1, { P: p.buffer, N: n.buffer, I: i.buffer, S: s.buffer, rayos }); return Int8Array.from(s); }

if (isMainThread) {
  const t0 = Date.now(), di = (t) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s  ${t}`), META = Number(process.env.META || 22000); mkdirSync('src/formas', { recursive: true });
  if (process.env.SOLO !== 'luz') {
    const F = compartido(Float32Array, CAJA.dim[0] * CAJA.dim[1] * CAJA.dim[2]); await reparte('malla', 1, { campo: F.buffer }); di('piel calculada');
    const G = red(F); di(`${G.P.length / 3} vértices`); const M = aligera(G, META, (x, y, z) => { let w = lima(-9, -1, x) * 0.96 + 0.04; for (const h of B) if (h.j) { const l = local(h, x, y, z); if (hypot(l[0], l[1], l[2]) < 1.15 || (h.j === 2 && l[1] > 0 && l[0] > 0 && hypot(l[0] - h.L * 0.8, l[1], l[2]) < 1.5)) w = 7; } return w; }); di(`aligerada a ${M.P.length / 3}`);
    const n = M.P.length / 3, N = [], una = [], hue = [], e = 0.018, padre = (h) => (h === 0 ? 1 : h === 1 ? 0 : (h - 2) % 3 ? h - 1 : 1);
    for (let i = 0; i < n; i++) {
      let p = [M.P[i * 3], M.P[i * 3 + 1], M.P[i * 3 + 2]], g; const m = {};
      for (let k = 0; k < 3; k++) { const d = piel(...p); g = [piel(p[0] + e, p[1], p[2]) - piel(p[0] - e, p[1], p[2]), piel(p[0], p[1] + e, p[2]) - piel(p[0], p[1] - e, p[2]), piel(p[0], p[1], p[2] + e) - piel(p[0], p[1], p[2] - e)]; const l = hypot(...g) || 1, s = l / (2 * e); g = g.map((c) => c / l); if (k < 2) { const q = max(-0.06, min(0.06, d / max(s, 0.5))); p = p.map((c, j) => c - g[j] * q); } }
      for (let c = 0; c < 3; c++) M.P[i * 3 + c] = p[c]; N.push(...g); piel(...p, m); una.push(m.una, m.luna);
      // Peso: el hueso propio y, cerca de la articulación, el vecino
      const h = m.hueso, l = local(B[h], ...p), L = B[h].L; let otro = padre(h), w = 1; if (h > 1) { const j = (h - 2) % 3; if (l[0] > L * 0.6 && j < 2) { otro = h + 1; w = 1 - 0.5 * lima(-0.75, 0.05, l[0] - L); } else w = 0.5 + 0.5 * lima(-0.6, j ? 0.75 : 2.2, l[0]); } else if (h === 1) w = 0.5 + 0.5 * lima(-1, 3, l[0]); else w = 0.5 + 0.5 * lima(0, 4, -m.qx); hue.push(h, otro, w);
    }
    di('normales'); const S = await ilumina(M.P, N, M.T); di('luz de la mano humana');
    const H = []; for (let k = 0; k < B.length; k++) { const Rb = B[k].R, inv = [Rb[0], Rb[3], Rb[6], Rb[1], Rb[4], Rb[7], Rb[2], Rb[5], Rb[8]], R = mul(A[k].R, inv), o = lleva(R, [0, 0, 0], ...B[k].o); for (let f = 0; f < 3; f++) H.push(R[f * 3], R[f * 3 + 1], R[f * 3 + 2], A[k].o[f] - o[f]); }
    const pun = B[7], punta = lleva(pun.R, pun.o, pun.L + 0.5, -0.02, 0), sal = [Buffer.from(Uint32Array.of(n, M.T.length, B.length).buffer), Buffer.from(Float32Array.from(punta).buffer), Buffer.from(Float32Array.from(H).buffer), Buffer.from(Int16Array.from(M.P, (v) => Math.round(v * 1000)).buffer), Buffer.from(Uint16Array.from(M.T).buffer), Buffer.from(Int8Array.from(N, (v) => Math.round(v * 127)).buffer), Buffer.from(S.buffer), Buffer.from(Int8Array.from(una, (v) => Math.round(v * 64)).buffer), Buffer.from(Uint8Array.from(hue, (v, i) => (i % 3 === 2 ? Math.round(v * 255) : v)).buffer)];
    const b = Buffer.concat(sal); writeFileSync('src/formas/humana.bin', b); di(`humana.bin: ${(b.length / 1024).toFixed(0)} KB, ${M.T.length / 3} triángulos`);
  }
  if (process.env.SOLO !== 'mano') {
    const partes = []; for (const m of [manoRobot(), candado()]) { const P = new Float32Array(m.n * 3), N = new Float32Array(m.n * 3); for (let i = 0; i < m.n; i++) for (let c = 0; c < 3; c++) { P[i * 3 + c] = m.datos[i * CAMPOS + 3 + c]; N[i * 3 + c] = m.datos[i * CAMPOS + 9 + c]; } partes.push(await ilumina(P, N, m.indices, 120)); di(`luz de ${m.n} vértices`); }
    writeFileSync('src/formas/luz.bin', Buffer.concat([Buffer.from(Uint32Array.of(partes[0].length / 4, partes[1].length / 4).buffer), ...partes.map((p) => Buffer.from(p.buffer))])); di('luz.bin');
  }
  process.exit(0);
}
