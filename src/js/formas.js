// Las piezas 3D: la mano robótica y el candado se construyen aquí, pieza a pieza; la mano humana llega esculpida
// desde src/formas/humana.bin (la hace herramientas-dev/esculpe.mjs). Unidades: centímetros aproximados.
const G = Math.PI / 180;
export const mul = (a, b) => { const r = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[j + 3] + a[i * 3 + 2] * b[j + 6]; return r; };
export const girX = (g) => { const c = Math.cos(g * G), s = Math.sin(g * G); return [1, 0, 0, 0, c, -s, 0, s, c]; };
export const girY = (g) => { const c = Math.cos(g * G), s = Math.sin(g * G); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
export const girZ = (g) => { const c = Math.cos(g * G), s = Math.sin(g * G); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
export const lleva = (m, o, x, y, z) => [o[0] + m[0] * x + m[1] * y + m[2] * z, o[1] + m[3] * x + m[4] * y + m[5] * z, o[2] + m[6] * x + m[7] * y + m[8] * z];
export function radio(rs, t) { const n = rs.length - 1, u = Math.min(Math.max(t, 0), 1) * n, i = Math.min(Math.floor(u), n - 1), f = u - i, s = f * f * (3 - 2 * f); return rs[i] + (rs[i + 1] - rs[i]) * s; }

export const POSES = {
  humana: [
    { brazo: 7, muneca: -17, dedos: [[24, 34, 16], [38, 44, 20], [46, 48, 24], [48, 46, 24]], pulgar: { fuera: -30, baja: 24, dobla: [14, 16] } },
    { brazo: 9, muneca: -7, dedos: [[-7, 15, 7], [21, 34, 15], [33, 42, 20], [38, 40, 20]], pulgar: { fuera: -27, baja: 21, dobla: [9, 10] } },
  ],
  robot: [
    { brazo: -4, muneca: 4, dedos: [[34, 42, 22], [52, 58, 30], [56, 62, 32], [58, 60, 30]], pulgar: { fuera: -30, baja: 26, dobla: [20, 18] } },
    { brazo: -6, muneca: 2, dedos: [[3, 6, 3], [38, 52, 26], [48, 60, 30], [54, 60, 30]], pulgar: { fuera: -28, baja: 22, dobla: [16, 16] } },
  ],
};
export const HUECO = 0.42;
// Materiales
export const M = { PIEDRA: 0, CARCASA: 1, ACERO: 2, DISCO: 3, LUZ: 4, GOMA: 5, CROMO: 6, CUERPO: 7, CERRADURA: 8 };
// Por vértice: posición A y B, normales A y B, detalle (dos medidas en la pieza y el material) y visibilidad (4)
export const CAMPOS = 19;

/* ---------- Taller: superficies de revolución, placas y cables ---------- */
// T es una pareja de sitios [giro, origen], uno por pose: la pieza se construye una vez y se coloca en las dos.
function taller(fino = 1) {
  const v = [], ix = [];
  const pon = (T, p, n, d) => { const f = [], l = Math.hypot(...n) || 1; for (const t of T) f.push(...lleva(t[0], t[1], ...p)); for (const t of T) f.push(...lleva(t[0], [0, 0, 0], n[0] / l, n[1] / l, n[2] / l)); v.push(...f, d[0], d[1], d[2], 0, 0, 0, 1); return v.length / CAMPOS - 1; };
  const cose = (a, b, m, cierra = true) => { for (let i = 0; i < (cierra ? m : m - 1); i++) { const j = (i + 1) % m; ix.push(a + i, b + i, a + j, a + j, b + i, b + j); } };
  // Sólido a lo largo de X. perfil: puntos [s, ry, rz, material]; e: 2 es redondo, más es más cuadrado. Las aristas vivas parten la normal.
  function torno(T, perfil, { e = 2, lados = 32, mat = M.CARCASA, inv = 1 } = {}) {
    lados = Math.max(8, Math.round(lados * fino / 2) * 2);
    const tr = perfil.slice(1).map((p, i) => { const q = perfil[i], ds = p[0] - q[0], dr = (p[1] + p[2] - q[1] - q[2]) / 2, l = Math.hypot(ds, dr) || 1; return [(-dr / l) * inv, (ds / l) * inv]; });
    const sua = (i, j) => (tr[i] && tr[j] && tr[i][0] * tr[j][0] + tr[i][1] * tr[j][1] > 0.86 ? [tr[i][0] + tr[j][0], tr[i][1] + tr[j][1]] : null);
    const anillo = ([s, ry, rz], [ns, nr], material) => {
      const a = v.length / CAMPOS, k = 1 / Math.hypot(ns, nr);
      for (let i = 0; i < lados; i++) {
        const t = ((i + 0.5) / lados) * 2 * Math.PI, c = Math.cos(t), z = Math.sin(t), y0 = Math.sign(c) * Math.abs(c) ** (2 / e), z0 = Math.sign(z) * Math.abs(z) ** (2 / e);
        const my = Math.max(ry, 1e-3), mz = Math.max(rz, 1e-3), ny = (Math.sign(y0) * Math.abs(y0) ** (e - 1)) / my, nz = (Math.sign(z0) * Math.abs(z0) ** (e - 1)) / mz, l = Math.hypot(ny, nz) || 1;
        pon(T, [s, y0 * ry, z0 * rz], [ns * k, (ny / l) * nr * k, (nz / l) * nr * k], material === M.DISCO ? [c, z, material] : [s, (t / 6.2832) * Math.PI * (ry + rz), material]);
      }
      return a;
    };
    let previo = -1;
    tr.forEach((n, i) => {
      const material = perfil[i + 1][3] ?? mat, igual = i && (perfil[i][3] ?? mat) === material, ini = previo >= 0 && igual && sua(i - 1, i) ? previo : anillo(perfil[i], sua(i - 1, i) ?? n, material);
      previo = anillo(perfil[i + 1], sua(i, i + 1) ?? n, material); cose(ini, previo, lados);
    });
  }
  // Placa: la envolvente de dos círculos en el plano XY, con canto biselado, entre z0 y z1
  function placa(T, [x0, y0, r0], [x1, y1, r1], z0, z1, { bisel = 0.05, mat = M.ACERO, lados = 28 } = {}) {
    const L = Math.hypot(x1 - x0, y1 - y0), g = Math.atan2(y1 - y0, x1 - x0), a = Math.acos(Math.max(-1, Math.min(1, (r0 - r1) / (L || 1)))), borde = [], m = lados / 2;
    for (let i = 0; i < m; i++) borde.push([x1, y1, r1, g - a + (2 * a * i) / (m - 1)]); for (let i = 0; i < m; i++) borde.push([x0, y0, r0, g + a + ((2 * Math.PI - 2 * a) * i) / (m - 1)]);
    const aro = (mete, z, nz) => { const k = v.length / CAMPOS; for (const [x, y, r, t] of borde) { const c = Math.cos(t), s = Math.sin(t), q = r - mete, w = Math.sqrt(1 - nz * nz); pon(T, [x + c * q, y + s * q, z], [c * w, s * w, nz], [x + c * q, y + s * q, mat]); } return k; };
    const dir = Math.sign(z1 - z0), R = 0.7071 * dir;
    cose(aro(0, z0, 0), aro(0, z1 - dir * bisel, 0), lados); cose(aro(0, z1 - dir * bisel, R), aro(bisel, z1, R), lados);
    const tapa = aro(bisel, z1, dir), c = pon(T, [(x0 + x1) / 2, (y0 + y1) / 2, z1], [0, 0, dir], [(x0 + x1) / 2, (y0 + y1) / 2, mat]); for (let i = 0; i < lados; i++) ix.push(tapa + i, tapa + ((i + 1) % lados), c);
  }
  // Cable: un tubo que pasa por cuatro puntos de control (uno por pose, para que se doble con la mano)
  function cable(PA, PB, r, { mat = M.GOMA, pasos = 22, lados = 12 } = {}) {
    const punto = (P, t) => { const u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1, 2].map((k) => P.reduce((s, p, i) => s + p[k] * w[i], 0)); };
    const marco = (P, t) => { const a = punto(P, Math.max(t - 0.01, 0)), b = punto(P, Math.min(t + 0.01, 1)), d = b.map((x, i) => x - a[i]), l = Math.hypot(...d) || 1, x = d.map((q) => q / l), z = [-x[2] * 0 - x[1] * 0, 0, 1], y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], m = Math.hypot(...y) || 1, yy = y.map((q) => q / m), zz = [x[1] * yy[2] - x[2] * yy[1], x[2] * yy[0] - x[0] * yy[2], x[0] * yy[1] - x[1] * yy[0]]; return [[x[0], yy[0], zz[0], x[1], yy[1], zz[1], x[2], yy[2], zz[2]], punto(P, t)]; };
    let antes = -1; for (let i = 0; i <= pasos; i++) { const T = [marco(PA, i / pasos), marco(PB, i / pasos)], k = v.length / CAMPOS; for (let j = 0; j < lados; j++) { const g = (j / lados) * 2 * Math.PI, y = Math.cos(g), z = Math.sin(g); pon(T, [0, y * r, z * r], [0, y, z], [(i / pasos) * 6, g * r, mat]); } if (i) cose(antes, k, lados); antes = k; }
  }
  // Ensamblan piezas típicas
  const eje = (T, r, ancho, { luz = false, mat = M.ACERO } = {}) => {
    const t = girado(T, girY(90)), a = 0.16 * r, w = ancho;
    torno(t, [[-w, r * 0.84, r * 0.84], [w, r * 0.84, r * 0.84]], { mat, lados: 30 });
    for (const s of [-1, 1]) torno(t, [[s * (w - 0.02), r * 0.9, r * 0.9], [s * (w - 0.02), r, r], [s * (w + a * 0.7), r, r], [s * (w + a), r - a * 0.35, r - a * 0.35], [s * (w + a), r * 0.74, r * 0.74, M.DISCO], [s * (w + a * 0.35), r * 0.7, r * 0.7], [s * (w + a * 0.35), r * 0.59, r * 0.59, M.GOMA], [s * (w + a * 0.35), r * 0.53, r * 0.53, luz ? M.LUZ : M.GOMA], [s * (w + a * 0.5), r * 0.5, r * 0.5], [s * (w + a * 1.1), r * 0.46, r * 0.46, M.ACERO], [s * (w + a * 1.1), r * 0.2, r * 0.2, M.DISCO], [s * (w + a * 0.4), r * 0.18, r * 0.18, M.GOMA], [s * (w + a * 0.4), 0, 0, M.GOMA]], { mat, lados: 40, inv: s });
  };
  const tornillo = (T, r = 0.16) => torno(T, [[-0.1, r, r], [0.05, r, r], [0.09, r * 0.8, r * 0.8], [0.09, r * 0.5, r * 0.5], [0.02, r * 0.46, r * 0.46, M.GOMA], [0.02, 0, 0, M.GOMA]], { mat: M.CROMO, lados: 14 });
  return { v, ix, pon, cose, torno, placa, cable, eje, tornillo, cierra: () => { if (v.length / CAMPOS > 65535) throw new Error('Demasiados vértices para una pieza'); return { datos: new Float32Array(v), indices: new Uint16Array(ix), n: v.length / CAMPOS }; } };
}
const girado = (T, R, o = [0, 0, 0]) => T.map(([m, p]) => [mul(m, R), lleva(m, p, ...o)]);
const movido = (T, x, y = 0, z = 0) => T.map(([m, p]) => [m, lleva(m, p, x, y, z)]);
// Perfil de carcasa: radios a lo largo, cantos biselados y surcos
function carcasa(a, b, rs, sy, sz, { bisel = 0.12, surcos = [], hondo = 0.09, ancho = 0.07, pasos = 6, tapa = 0 } = {}) {
  const q = (s) => radio(rs, (s - a) / (b - a)), P = [], pon = (s, r) => P.push([s, r * sy, r * sz]);
  if (tapa) pon(a, 0); pon(a, q(a) - bisel); pon(a + bisel, q(a + bisel));
  const xs = []; for (let i = 1; i < pasos; i++) xs.push([a + ((b - a) * i) / pasos, 0]); for (const s of surcos) xs.push([s, 1]);
  xs.sort((x, y) => x[0] - y[0]).filter(([s, g]) => g || !surcos.some((x) => Math.abs(x - s) < ancho * 3)).forEach(([s, g]) => { if (s < a + bisel * 1.5 || s > b - bisel * 1.5) return; if (g) { pon(s - ancho, q(s)); pon(s - ancho * 0.45, q(s) - hondo); pon(s + ancho * 0.45, q(s) - hondo); pon(s + ancho, q(s)); } else pon(s, q(s)); });
  pon(b - bisel, q(b - bisel)); pon(b, q(b) - bisel); if (tapa) pon(b, 0); return P;
}

/* ---------- Mano robótica ---------- */
const DEDOS_R = [
  { base: [9.6, 0.2, 2.75], abre: 3, largo: [4.7, 3, 2.5], w: [0.98, 0.84, 0.72] },
  { base: [9.9, 0.3, 0.75], abre: 0, largo: [5, 3.3, 2.6], w: [1, 0.86, 0.74] },
  { base: [9.6, 0.2, -1.25], abre: -3, largo: [4.7, 3.1, 2.5], w: [0.98, 0.84, 0.72] },
  { base: [8.9, 0, -3.2], abre: -7, largo: [3.8, 2.4, 2.2], w: [0.86, 0.74, 0.64] },
];
function falange(t, T, L, w, punta, luz) {
  t.eje(T, w * 1.02, w * 0.86, { luz });
  // Horquilla: dos bielas que abrazan la articulación
  for (const s of [-1, 1]) t.placa(T, [0, 0, w * 0.7], [w * 1.75, 0, w * 0.46], s * w * 0.6, s * w * 0.88, { bisel: 0.05 });
  if (punta) {
    const r = w * 0.93, P = carcasa(w * 0.98, L * 0.66, [r, r * 1.02, r], 0.95, 0.86, { bisel: 0.09, surcos: [L * 0.5] }); t.torno(T, P, { e: 3, lados: 32 });
    t.torno(T, [[L * 0.64, r * 0.86, r * 0.78], [L * 0.685, r * 0.86, r * 0.78, luz ? M.LUZ : M.GOMA]], { e: 3, lados: 32 });
    const N = []; for (let i = 0; i <= 9; i++) { const a = (i / 9) * Math.PI / 2; N.push([L * 0.7 + Math.sin(a) * (L * 0.3 + w * 0.4), r * 0.97 * Math.cos(a) ** 0.72, r * 0.88 * Math.cos(a) ** 0.72]); } N.unshift([L * 0.68, r * 0.88, r * 0.8]); t.torno(T, N, { e: 2.5, lados: 32, mat: M.ACERO });
  } else {
    t.torno(T, carcasa(w * 1.02, L - w * 1.02, [w * 0.93, w * 0.99, w * 0.9], 0.96, 0.8, { bisel: 0.1, surcos: [w * 1.02 + (L - w * 2.04) * 0.24, w * 1.02 + (L - w * 2.04) * 0.76] }), { e: 3.2, lados: 32 });
    t.torno(movido(T, 0, w * 1.02, 0), [[w * 0.25, 0.1, 0.1], [L - w * 0.35, 0.1, 0.1]], { mat: M.CROMO, lados: 12 });
    for (const x of [w * 0.55, L - w * 0.6]) t.torno(movido(T, 0, w * 0.97, 0), carcasa(x - 0.17, x + 0.17, [0.24, 0.24], 1, 1.1, { bisel: 0.05, pasos: 1, tapa: 1 }), { mat: M.ACERO, e: 3, lados: 16 });
    t.tornillo(girado(T, girY(-90), [w * 1.5, 0, w * 0.88]), w * 0.17); t.tornillo(girado(T, girY(-90), [L / 2, 0, w * 0.79]), w * 0.15);
    t.torno(movido(T, 0, -w * 0.62, 0), carcasa(w * 1.25, L - w * 1.2, [w * 0.44, w * 0.5, w * 0.44], 1, 1.15, { bisel: 0.12, pasos: 5, tapa: 1 }), { mat: M.GOMA, e: 2.6, lados: 20 });
  }
}
export function manoRobot(poses = POSES.robot) {
  const t = taller(0.7), o0 = [0, 0, 0], raiz = poses.map((p) => [girZ(p.muneca), o0]), brazo = poses.map((p) => [mul(girZ(p.brazo), girY(180)), o0]);
  // Antebrazo: núcleo de anillos, collarín con luz y blindaje en dos tramos
  const fuelle = []; for (let i = 0; i < 9; i++) { const s = 0.9 + i * 0.34; fuelle.push([s, 1.5, 1.72], [s + 0.1, 1.72, 1.98], [s + 0.2, 1.72, 1.98], [s + 0.3, 1.5, 1.72]); } t.torno(brazo, fuelle, { mat: M.GOMA, lados: 40, e: 2.2 });
  t.torno(brazo, carcasa(3.7, 4.7, [2.35, 2.42], 0.94, 1.1, { bisel: 0.14, tapa: 1, surcos: [4.2] }), { mat: M.ACERO, e: 2.5, lados: 44 });
  t.torno(brazo, [[4.68, 2.2 * 0.92, 2.2 * 1.08], [4.86, 2.2 * 0.92, 2.2 * 1.08, M.LUZ]], { e: 2.6, lados: 44 });
  t.torno(brazo, carcasa(4.84, 12.4, [2.42, 2.85, 3.2], 0.9, 1.1, { bisel: 0.2, tapa: 1, surcos: [5.9, 9.6, 10.1], hondo: 0.13, ancho: 0.09, pasos: 9 }), { e: 3.2, lados: 48 });
  t.torno(brazo, carcasa(12.55, 27, [3.15, 3.6, 3.8], 0.9, 1.1, { bisel: 0.2, tapa: 1, surcos: [16.4, 16.9], hondo: 0.13, ancho: 0.09, pasos: 8 }), { e: 3.2, lados: 48 });
  for (const [x, y] of [[5.35, 0], [9.85, 0.9], [9.85, -0.9], [13.3, 0]]) t.tornillo(girado(brazo, girY(90), [x, y, -(x < 8 ? 2.66 : x < 12 ? 3.2 : 3.52)]), 0.2);
  t.placa(girado(brazo, girY(180)), [-8.9, 0, 0.55], [-6.9, 0, 0.55], 2.6, 3.12, { bisel: 0.08, mat: M.ACERO });
  // Muñeca, pistones y cables
  t.eje(raiz, 1.42, 1.72);
  for (const [y, z] of [[1.5, 1.35], [-1.5, 1.55], [1.5, -1.35], [-1.5, -1.5]]) {
    t.torno(movido(brazo, 0, y, -z), [[1.7, 0, 0], [1.7, 0.36, 0.36], [1.78, 0.42, 0.42], [3.9, 0.42, 0.42]], { mat: M.CARCASA, lados: 18 }); t.torno(movido(brazo, 0, y, -z), [[-1.7, 0.17, 0.17], [1.8, 0.17, 0.17]], { mat: M.CROMO, lados: 14 });
    t.placa(movido(raiz, 1.75, y, z), [0, 0, 0.34], [0.5, -y * 0.1, 0.3], -0.2, 0.2, { bisel: 0.05 });
  }
  for (const [y, z, c, r] of [[-0.9, 2.05, -1.9, 0.2], [-0.45, 2.2, -1.2, 0.17], [0.2, 2.25, 0.9, 0.17], [0.75, 2.1, 1.7, 0.2]]) { const P = [0, 1].map((k) => [lleva(...brazo[k], 4, y, -z), lleva(...brazo[k], 1.4, y + c * 0.35, -z - 0.45), lleva(...raiz[k], 0.6, y + c * 0.3, z + 0.35), lleva(...raiz[k], 3.2, y * 0.8, z + 0.1)]); t.cable(P[0], P[1], r); }
  // Palma: bastidor, blindaje del dorso y placas laterales
  t.torno(movido(raiz, 0, -0.1, -0.15), carcasa(1.5, 8.7, [1.9, 2.4, 2.55, 2.3], 0.72, 1.46, { bisel: 0.2, tapa: 1, surcos: [2.7, 7.6], pasos: 7 }), { mat: M.ACERO, e: 4, lados: 48 });
  t.torno(movido(raiz, 0, 1.36, -0.15), carcasa(2.3, 5.5, [1.25, 1.55, 1.6], 0.6, 1.72, { bisel: 0.16, tapa: 1, surcos: [3.1], pasos: 4 }), { e: 4, lados: 44 });
  t.torno(movido(raiz, 0, 1.42, -0.15), carcasa(5.6, 8.3, [1.6, 1.5, 1.15], 0.55, 1.75, { bisel: 0.16, tapa: 1, pasos: 4 }), { e: 4, lados: 44 });
  t.torno(movido(raiz, 0, -1.5, -0.2), carcasa(3, 8, [0.9, 1.15, 0.95], 0.75, 2.4, { bisel: 0.2, tapa: 1, surcos: [4.6, 6.2], pasos: 4 }), { mat: M.GOMA, e: 3, lados: 36 });
  t.placa(raiz, [3.6, 0.1, 0.95], [7.6, 0.25, 0.72], 3.1, 3.72, { bisel: 0.1, mat: M.CARCASA, lados: 40 }); t.placa(raiz, [4.6, 0.12, 0.075], [6.6, 0.2, 0.075], 3.7, 3.735, { bisel: 0.01, mat: M.LUZ, lados: 20 });
  for (const [x, y] of [[3.6, 0.1], [7.6, 0.25]]) t.tornillo(girado(raiz, girY(-90), [x, y, 3.72]), 0.22);
  t.torno(girado(raiz, girY(90), [9.55, 0.15, 0]), [[-3.6, 0.5, 0.5], [4.3, 0.5, 0.5]], { mat: M.CROMO, lados: 20 });
  // Pulgar
  let T = poses.map((p) => [mul(girZ(p.muneca), mul(girY(p.pulgar.fuera), girZ(-p.pulgar.baja))), lleva(girZ(p.muneca), o0, 3.1, -0.9, 3)]);
  [[3.7, 1.02], [3, 0.88], [2.5, 0.74]].forEach(([L, w], j) => { if (j) T = T.map(([m, o], k) => [mul(m, girZ(-poses[k].pulgar.dobla[j - 1])), o]); falange(t, T, L, w, j === 2, false); T = movido(T, L); });
  let punta;
  DEDOS_R.forEach((d, i) => {
    let D = raiz.map(([m]) => [mul(m, girY(-d.abre)), lleva(m, o0, ...d.base)]);
    d.largo.forEach((L, j) => { D = D.map(([m, o], k) => [mul(m, girZ(-poses[k].dedos[i][j])), o]); falange(t, D, L, d.w[j], j === 2, i === 0); D = movido(D, L); });
    if (!i) punta = lleva(...D[1], d.w[2] * 0.4, 0, 0);
  });
  return { ...t.cierra(), punta };
}

/* ---------- Candado ---------- */
export const CUERPO = { a: 5.7, b: 2.35, alto: 9.4 }, ARCO = { r: 3.45, tubo: 0.98, pata: 2.6 }, CENTRO = 3.4;
export function candado() {
  const t = taller(), h = CUERPO.alto / 2, T0 = [[girZ(90), [0, -CENTRO, 0]], [girZ(90), [0, -CENTRO, 0]]], P = []; // X del torno pasa a ser Y
  const pon = (s, mete) => P.push([s, CUERPO.a - mete, CUERPO.b - mete]), canto = 0.62;
  P.push([-h, 0, 0]); pon(-h, canto); for (let i = 1; i <= 5; i++) { const g = (i / 5) * Math.PI / 2; pon(-h + canto * (1 - Math.cos(g)), canto * (1 - Math.sin(g))); }
  for (const s of [-3.35, 3.35]) { pon(s - 0.1, 0); pon(s - 0.05, 0.13); pon(s + 0.05, 0.13); pon(s + 0.1, 0); }
  for (let i = 5; i >= 1; i--) { const g = (i / 5) * Math.PI / 2; pon(h - canto * (1 - Math.cos(g)), canto * (1 - Math.sin(g))); } pon(h, canto); P.push([h, 0, 0]);
  t.torno(T0, P, { e: 5, lados: 96, mat: M.CUERPO });
  // Collarines por donde entra el arco
  for (const x of [-ARCO.r, ARCO.r]) t.torno(girado(T0, [1, 0, 0, 0, 1, 0, 0, 0, 1], [0, -x, 0]), [[h - 0.02, 1.42, 1.42], [h + 0.16, 1.42, 1.42], [h + 0.24, 1.34, 1.34], [h + 0.24, 1.1, 1.1, M.DISCO], [h - 0.3, 1.06, 1.06, M.GOMA], [h - 0.3, 0, 0, M.GOMA]], { mat: M.CROMO, lados: 44 });
  // Bombín: aro pulido y disco de la cerradura
  const F = [[girY(-90), [0, 0.35 - CENTRO, 0]], [girY(-90), [0, 0.35 - CENTRO, 0]]], z = CUERPO.b;
  t.torno(F, [[z - 0.3, 2.35, 2.35], [z + 0.1, 2.35, 2.35], [z + 0.2, 2.24, 2.24], [z + 0.2, 2.06, 2.06, M.CROMO], [z + 0.06, 2, 2, M.CROMO], [z + 0.06, 0.001, 0.001, M.CERRADURA]], { mat: M.CROMO, lados: 72 });
  for (const x of [-4.6, 4.6]) for (const y of [-4.05, 4.05]) t.tornillo([0, 1].map(() => [girY(-90), [x, y - CENTRO, z - 0.12]]), 0.2);
  // Arco: pata corta a la izquierda (la que se suelta) y larga a la derecha. Material + 20: se mueve al abrir.
  const alto = h + ARCO.pata, izq = alto - (h - 0.9), der = alto - (h - 4.2), medio = Math.PI * ARCO.r, L = izq + medio + der, S = [], m = 32; let previo = -1;
  for (let i = 0; i <= 84; i++) S.push((i / 84) * L); const perfil = (s) => { const c = ARCO.tubo, x = s < 0.4 ? c * Math.sqrt(1 - (1 - s / 0.4) ** 2 * 0.55) : c, k = Math.abs(s - 1.15); return k < 0.42 ? x - 0.3 * Math.min(1, (0.42 - k) / 0.14) : x; };
  for (const x of [0.02, 0.1, 0.2, 0.3, 0.72, 0.8, 0.88, 1.42, 1.5, 1.58]) S.push(x); S.sort((a, b) => a - b);
  const lugar = (s) => { if (s < izq) return [[-ARCO.r, alto - izq + s], [0, 1]]; if (s < izq + medio) { const g = Math.PI - (s - izq) / ARCO.r; return [[Math.cos(g) * ARCO.r, alto + Math.sin(g) * ARCO.r], [Math.sin(g), -Math.cos(g)]]; } return [[ARCO.r, alto - (s - izq - medio)], [0, -1]]; };
  const I = [[1, 0, 0, 0, 1, 0, 0, 0, 1], [0, -CENTRO, 0]], TI = [I, I];
  S.forEach((s, i) => {
    const [c, d] = lugar(s), r = perfil(s), dr = (perfil(s + 0.02) - perfil(Math.max(s - 0.02, 0))) / 0.04, k = t.v.length / CAMPOS;
    for (let q = 0; q < m; q++) { const g = (q / m) * 2 * Math.PI, u = Math.cos(g), w = Math.sin(g), nx = -d[1] * u, ny = d[0] * u; t.pon(TI, [c[0] + nx * r, c[1] + ny * r, w * r], [nx - d[0] * dr, ny - d[1] * dr, w], [s, g, M.CROMO + 20]); }
    if (i) t.cose(previo, k, m); else { const f = t.pon(TI, [c[0], c[1], 0], [0, -1, 0], [0, 0, M.CROMO + 20]); for (let q = 0; q < m; q++) t.ix.push(k + q, k + ((q + 1) % m), f); } previo = k;
  });
  return t.cierra();
}

/* ---------- Colocar y vestir ---------- */
// La luz que llega a cada vértice (lo que tapan los dedos vecinos) viene ya calculada: cuatro números por vértice.
export function viste(malla, luz) { const { datos: d, n } = malla; for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) d[i * CAMPOS + 15 + k] = luz[i * 4 + k] / 100; return malla; }
export function coloca({ datos: d, n }, punta, espejo, lado, dx = 0, dy = 0) {
  const s = espejo ? -1 : 1; for (let i = 0; i < n; i++) { const o = i * CAMPOS; for (const k of [0, 3]) { d[o + k] = s * (d[o + k] - punta[0]) + lado * HUECO * 0.5 + dx; d[o + k + 1] += dy - punta[1]; d[o + k + 2] -= punta[2]; } for (const k of [6, 9, 15]) d[o + k] *= s; }
}
// humana.bin: cabecera [vértices, índices, huesos], punta, huesos (pose B → A) y, por vértice, posición, normal, luz, uña y dos huesos
export function leeHumana(buf) {
  const c = new Uint32Array(buf, 0, 3), n = c[0], m = c[1], b = c[2], punta = [...new Float32Array(buf, 12, 3)], H = new Float32Array(buf, 24, b * 12); let p = 24 + b * 48;
  const pos = new Int16Array(buf, p, n * 3); p += n * 6; const indices = new Uint16Array(buf, p, m); p += m * 2; const nor = new Int8Array(buf, p, n * 3); p += n * 3; const luz = new Int8Array(buf, p, n * 4); p += n * 4; const una = new Int8Array(buf, p, n * 2); p += n * 2; const hue = new Uint8Array(buf, p, n * 3);
  const d = new Float32Array(n * CAMPOS);
  for (let i = 0; i < n; i++) {
    const o = i * CAMPOS, x = pos[i * 3] / 1000, y = pos[i * 3 + 1] / 1000, z = pos[i * 3 + 2] / 1000, nx = nor[i * 3] / 127, ny = nor[i * 3 + 1] / 127, nz = nor[i * 3 + 2] / 127;
    d.set([x, y, z], o + 3); d.set([nx, ny, nz], o + 9); const w = hue[i * 3 + 2] / 255;
    for (const [k, q] of [[hue[i * 3], w], [hue[i * 3 + 1], 1 - w]]) { const a = k * 12; for (let f = 0; f < 3; f++) { d[o + f] += q * (H[a + f * 4] * x + H[a + f * 4 + 1] * y + H[a + f * 4 + 2] * z + H[a + f * 4 + 3]); d[o + 6 + f] += q * (H[a + f * 4] * nx + H[a + f * 4 + 1] * ny + H[a + f * 4 + 2] * nz); } }
    d.set([una[i * 2] / 64, una[i * 2 + 1] / 64, M.PIEDRA], o + 12); for (let k = 0; k < 4; k++) d[o + 15 + k] = luz[i * 4 + k] / 100;
  }
  return { datos: d, indices, n, punta };
}
const trae = async (n) => { const r = await fetch(new URL(`../formas/${n}.bin`, import.meta.url)); if (!r.ok) throw new Error(`No se pudo cargar ${n}`); return r.arrayBuffer(); };
// Las piezas que necesita cada escena, ya colocadas
export async function prepara(que) {
  const [bl, bh] = await Promise.all([trae('luz'), que === 'historia' ? trae('humana') : null]), nr = new Uint32Array(bl, 0, 1)[0], sale = {};
  if (que !== 'candado') { const r = manoRobot(); viste(r, new Int8Array(bl, 8, nr * 4)); if (que === 'historia') coloca(r, r.punta, true, 1); else coloca(r, r.punta, true, 1, -9.5, 2.2); sale.robot = r; }
  if (que !== 'robot') sale.candado = viste(candado(), new Int8Array(bl, 8 + nr * 4));
  if (bh) { const h = leeHumana(bh); coloca(h, h.punta, false, -1); sale.humana = h; }
  return sale;
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = ({ data }) => prepara(data.que).then((s) => self.postMessage(s, Object.values(s).flatMap((m) => [m.datos.buffer, m.indices.buffer])), (e) => self.postMessage({ fallo: e.message }));
