// Las dos manos y el candado, calculados: ni imágenes ni modelos descargados.
// Unidades: centímetros aproximados. X apunta hacia la otra mano, Y al dorso, Z a quien mira.
const G = Math.PI / 180;
const AUREO = 2.399963229728653;
const mul = (a, b) => { const r = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[j + 3] + a[i * 3 + 2] * b[j + 6]; return r; };
const girX = (g) => { const c = Math.cos(g * G), s = Math.sin(g * G); return [1, 0, 0, 0, c, -s, 0, s, c]; };
const girY = (g) => { const c = Math.cos(g * G), s = Math.sin(g * G); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
const girZ = (g) => { const c = Math.cos(g * G), s = Math.sin(g * G); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const lleva = (m, o, x, y, z) => [o[0] + m[0] * x + m[1] * y + m[2] * z, o[1] + m[3] * x + m[4] * y + m[5] * z, o[2] + m[6] * x + m[7] * y + m[8] * z];
const suave = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const azar = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

// Radio a lo largo de un hueso: interpola una lista de radios con curva suave.
function radio(rs, t) {
  const n = rs.length - 1, u = Math.min(Math.max(t, 0), 1) * n, i = Math.min(Math.floor(u), n - 1), f = u - i, s = f * f * (3 - 2 * f);
  return rs[i] + (rs[i + 1] - rs[i]) * s;
}

/* ---------- Mano humana: huesos con piel continua ---------- */
const DEDOS = [
  { base: [8.9, 0.15, 2.55], abre: 4, largo: [4.5, 2.7, 2.15], r: [[1.02, 0.86, 0.88], [0.88, 0.77, 0.78], [0.78, 0.72, 0.56]] },
  { base: [9.3, 0.4, 0.65], abre: 0, largo: [4.9, 3.1, 2.25], r: [[1.05, 0.88, 0.9], [0.9, 0.79, 0.8], [0.8, 0.73, 0.57]] },
  { base: [8.8, 0.2, -1.25], abre: -4, largo: [4.5, 2.9, 2.2], r: [[1, 0.83, 0.85], [0.85, 0.75, 0.76], [0.76, 0.69, 0.54]] },
  { base: [7.9, -0.25, -3], abre: -10, largo: [3.5, 2.1, 1.95], r: [[0.88, 0.72, 0.73], [0.73, 0.64, 0.65], [0.65, 0.59, 0.46]] },
];
function huesosHumanos(pose) {
  const H = [], raiz = girZ(pose.muneca), o0 = [0, 0, 0];
  const pon = (grupo, R, o, L, rs, sy = 1, sz = 1, extra = {}) => { const h = { grupo, R, o, L, rs, sy, sz, ...extra }; H.push(h); return h; };
  // Antebrazo y muñeca
  const brazo = girZ(pose.brazo);
  pon(-1, mul(brazo, girY(180)), lleva(brazo, o0, 0.6, 0, 0), 30, [1.75, 1.95, 2.35, 3, 3.6, 4], 0.9, 1.3);
  // Palma: cuatro metacarpianos y dos almohadillas
  const inicio = [[0.4, 0.35, 1.5], [0.3, 0.5, 0.45], [0.3, 0.4, -0.6], [0.4, 0.1, -1.6]];
  DEDOS.forEach((d, i) => {
    const a = inicio[i], v = [d.base[0] - a[0], d.base[1] - a[1], d.base[2] - a[2]], L = Math.hypot(...v);
    const R = mul(raiz, mul(girY(-Math.atan2(v[2], v[0]) / G), girZ(Math.asin(v[1] / L) / G)));
    pon(-1, R, lleva(raiz, o0, ...a), L, [1.45, 1.25, 1.12, [1.22, 1.22, 1.15, 1.02][i]], 1.02, 1);
  });
  pon(-1, mul(raiz, girZ(-3)), lleva(raiz, o0, 1.4, -1.15, -1.7), 5.2, [1.3, 1.45, 1.05], 0.9, 1.1);
  // Pulgar
  const P = pose.pulgar; let R = mul(raiz, mul(girY(P.fuera), girZ(-P.baja))), o = lleva(raiz, o0, 1.5, -0.75, 1.9);
  pon(4, R, o, 4.5, [1.35, 1.5, 1.12], 0.95, 1); o = lleva(R, o, 4.5, 0, 0);
  R = mul(R, mul(girY(P.dobla[0] * 0.55), girZ(-P.dobla[0]))); pon(4, R, o, 3.4, [1.1, 0.9, 0.96], 0.95, 1); o = lleva(R, o, 3.4, 0, 0);
  R = mul(R, girZ(-P.dobla[1])); pon(4, R, o, 2.5, [0.96, 0.95, 0.66], 0.82, 1.06, { una: 1 });
  // Dedos
  let punta;
  DEDOS.forEach((d, i) => {
    let M = mul(raiz, girY(-d.abre)), q = lleva(raiz, o0, ...d.base);
    d.largo.forEach((L, j) => {
      M = mul(M, girZ(-pose.dedos[i][j]));
      pon(i, M, q, L, d.r[j], j === 2 ? 0.88 : 0.97, 1, j === 2 ? { una: 1 } : {});
      q = lleva(M, q, L, 0, 0);
    });
    if (!i) punta = lleva(M, q, d.r[2][2] * 0.9, 0, 0);
  });
  return { H, punta };
}
function distHueso(h, x, y, z) {
  const R = h.R, a = x - h.o[0], b = y - h.o[1], c = z - h.o[2];
  const u = R[0] * a + R[3] * b + R[6] * c; let v = R[1] * a + R[4] * b + R[7] * c; const w = R[2] * a + R[5] * b + R[8] * c;
  const t = Math.min(Math.max(u, 0), h.L), dx = u - t;
  let d = (Math.sqrt(dx * dx + (v * v) / (h.sy * h.sy) + (w * w) / (h.sz * h.sz)) - radio(h.rs, t / h.L)) * Math.min(h.sy, h.sz, 1);
  return d;
}
function piel(H, x, y, z) {
  let palma = 1e3; const dedo = [1e3, 1e3, 1e3, 1e3, 1e3];
  for (const h of H) { const d = distHueso(h, x, y, z); if (h.grupo < 0) palma = suave(palma, d, 1.1); else dedo[h.grupo] = suave(dedo[h.grupo], d, 0.3); }
  let m = palma;
  for (let i = 0; i < 5; i++) m = Math.min(m, suave(palma, dedo[i], i === 4 ? 1.5 : 0.9));
  return m;
}
function asienta(todos, p, pasos) {
  const H = todos.filter((h) => distHueso(h, ...p) < 2.2); // solo los huesos cercanos
  const e = 0.02; let n = [0, 1, 0];
  for (let k = 0; k <= pasos; k++) {
    const d = piel(H, ...p);
    const gx = piel(H, p[0] + e, p[1], p[2]) - d, gy = piel(H, p[0], p[1] + e, p[2]) - d, gz = piel(H, p[0], p[1], p[2] + e) - d;
    const g = Math.hypot(gx, gy, gz) || 1; n = [gx / g, gy / g, gz / g];
    if (k < pasos) { const s = Math.max(-0.7, Math.min(0.7, (d * e) / g)); p = [p[0] - n[0] * s, p[1] - n[1] * s, p[2] - n[2] * s]; }
  }
  return [p, n];
}
export function manoHumana(poseA, poseB, densidad) {
  const A = huesosHumanos(poseA), B = huesosHumanos(poseB), sale = [];
  A.H.forEach((h, k) => {
    const g = B.H[k], r0 = h.rs[0], r1 = h.rs.at(-1), rm = h.rs.reduce((s, r) => s + r, 0) / h.rs.length;
    const N = Math.round((h.L + r0 + r1) * 2 * Math.PI * rm * densidad * (h.L > 20 ? 0.75 : 1));
    for (let i = 0; i < N; i++) {
      const s = -r0 + ((i + 0.5) / N) * (h.L + r0 + r1), an = i * AUREO;
      const r = s < 0 ? Math.sqrt(Math.max(r0 * r0 - s * s, 0)) : s > h.L ? Math.sqrt(Math.max(r1 * r1 - (s - h.L) ** 2, 0)) : radio(h.rs, s / h.L);
      const y = Math.sin(an) * r * h.sy, z = Math.cos(an) * r * h.sz;
      const pb = lleva(g.R, g.o, s, y, z);
      if (piel(B.H, ...pb) < -0.32) continue; // queda dentro de la mano
      const pa = lleva(h.R, h.o, s, y, z);
      const [qb, nb] = asienta(B.H, pb, 2), [qa, na] = asienta(A.H, pa, 2);
      // Uña: placa clara en el dorso de la última falange
      let tono = 0;
      if (h.una) { const u = s / h.L, lado = Math.atan2(z, y); if (u > 0.5 && u < 1.16 && Math.abs(lado) < 0.86 - Math.max(0, u - 0.95) * 1.6) tono = Math.abs(lado) > 0.74 || u < 0.56 ? -0.75 : 0.45; }
      sale.push([qa, qb, na, nb, tono]);
    }
  });
  return { puntos: sale, punta: B.punta };
}

/* ---------- Mano robótica: piezas rígidas dibujadas en anillos ---------- */
const DEDOS_R = [
  { base: [9.6, 0.2, 2.75], abre: 3, largo: [4.7, 3, 2.5], w: [0.98, 0.84, 0.72] },
  { base: [9.9, 0.3, 0.75], abre: 0, largo: [5, 3.3, 2.6], w: [1, 0.86, 0.74] },
  { base: [9.6, 0.2, -1.25], abre: -3, largo: [4.7, 3.1, 2.5], w: [0.98, 0.84, 0.72] },
  { base: [8.9, 0, -3.2], abre: -7, largo: [3.8, 2.4, 2.2], w: [0.86, 0.74, 0.64] },
];
// Pieza: tubo de sección superelíptica (e alto = más cuadrada) con perfil de radios y surcos.
function piezasRobot(pose) {
  const P = [], raiz = girZ(pose.muneca), o0 = [0, 0, 0], brazo = girZ(pose.brazo);
  const tubo = (R, o, a, b, perfil, sy, sz, e, extra = {}) => P.push({ R, o, a, b, perfil, sy, sz, e, surcos: [], ...extra });
  const eje = (R, o, r, ancho, tono = 1) => P.push({ R: mul(R, girY(90)), o, a: -ancho, b: ancho, perfil: [r, r], sy: 1, sz: 1, e: 2, surcos: [], tapa: 1, tono });
  // Antebrazo: carcasa, collarín, pistones
  const atras = mul(brazo, girY(180));
  tubo(atras, lleva(brazo, o0, -3.4, 0, 0), 0, 27, [2.35, 2.7, 3.2, 3.6, 3.8], 0.86, 1.1, 3.2, { surcos: [0.9, 6.4, 6.8, 15.5, 15.9], tapa: 1 });
  tubo(atras, lleva(brazo, o0, -1.7, 0, 0), 0, 1.2, [2.15, 2.15], 0.9, 1.1, 2.4, { tapa: 1, tono: 0.35 });
  for (const [y, z] of [[1.35, 1.5], [-1.35, 1.7], [1.35, -1.5]]) tubo(atras, lleva(brazo, o0, 0.4, y, z), 0, 3.9, [0.34, 0.34], 1, 1, 2);
  eje(raiz, lleva(raiz, o0, 0, 0, 0), 1.35, 1.9);
  // Palma: placa principal, placa dorsal, barra de nudillos
  tubo(raiz, lleva(raiz, o0, 1.1, -0.1, -0.15), 0, 7.5, [1.9, 2.4, 2.6, 2.35], 0.74, 1.5, 4, { surcos: [1.2, 5.4], tapa: 1 });
  tubo(raiz, lleva(raiz, o0, 2.2, 1.5, -0.1), 0, 5, [1.3, 1.6, 1.4], 0.55, 1.6, 4, { tapa: 1, tono: 0.15 });
  // Pulgar
  const T = pose.pulgar; let R = mul(raiz, mul(girY(T.fuera), girZ(-T.baja))), o = lleva(raiz, o0, 3.1, -0.9, 3);
  eje(R, o, 1.12, 1); [[3.7, 1.02], [3, 0.88], [2.5, 0.74]].forEach(([L, w], j) => {
    if (j) R = mul(R, girZ(-T.dobla[j - 1]));
    tubo(R, o, 0.85, L - 0.75, [w * 0.92, w, w * 0.9], 0.95, 1, 3.6, { tapa: 1, punta: j === 2 }); o = lleva(R, o, L, 0, 0);
    if (j < 2) eje(R, o, w * 0.92, w * 0.86);
  });
  let punta;
  DEDOS_R.forEach((d, i) => {
    let M = mul(raiz, girY(-d.abre)), q = lleva(raiz, o0, ...d.base);
    eje(M, q, d.w[0] * 1.05, d.w[0] * 0.95);
    d.largo.forEach((L, j) => {
      const w = d.w[j]; M = mul(M, girZ(-pose.dedos[i][j]));
      tubo(M, q, w * 0.95, j === 2 ? L : L - w * 0.9, j === 2 ? [w * 0.96, w * 0.98, w * 0.86, w * 0.6] : [w * 0.94, w, w * 0.92], 0.95, 0.98, 3.6, { tapa: 1, punta: j === 2, surcos: j === 0 ? [L * 0.5] : [] });
      if (j < 2) tubo(M, lleva(M, q, 0, w * 1.02, 0), w * 0.5, L - w * 0.2, [0.15, 0.15], 1, 1, 2, { tono: 0.5 });
      q = lleva(M, q, L, 0, 0);
      if (j < 2) eje(M, q, d.w[j + 1] * 1.02, d.w[j + 1] * 0.9);
    });
    if (!i) punta = lleva(M, q, d.w[2] * 0.42, 0, 0);
  });
  return { P, punta };
}
const gira = (R, x, y, z) => { const v = lleva(R, [0, 0, 0], x, y, z), l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export function manoRobot(poseA, poseB, densidad) {
  const A = piezasRobot(poseA), B = piezasRobot(poseB), sale = [], paso = 1 / Math.sqrt(densidad);
  A.P.forEach((p, k) => {
    const g = B.P[k], L = p.b - p.a, tono = p.tono ?? 0;
    const punto = (s, y, z, n, t = tono) => sale.push([lleva(p.R, p.o, s, y, z), lleva(g.R, g.o, s, y, z), gira(p.R, ...n), gira(g.R, ...n), t]);
    const contorno = (an, r) => { const c = Math.cos(an), s = Math.sin(an), q = (Math.abs(s) ** p.e + Math.abs(c) ** p.e) ** (-1 / p.e) * r; return [s * q * p.sy, c * q * p.sz]; };
    const anillo = (s, r, n0, t) => {
      const m = Math.max(8, Math.round((2 * Math.PI * r * (p.sy + p.sz) * 0.54) / paso));
      for (let i = 0; i < m; i++) {
        const an = (i / m) * 2 * Math.PI, [y, z] = contorno(an, r);
        const ny = Math.sign(y) * Math.abs(y / (r * p.sy)) ** (p.e - 1) / p.sy, nz = Math.sign(z) * Math.abs(z / (r * p.sz)) ** (p.e - 1) / p.sz, l = Math.hypot(ny, nz) || 1;
        punto(s, y, z, [n0, (ny / l) * (1 - Math.abs(n0)), (nz / l) * (1 - Math.abs(n0))], t);
      }
    };
    const filas = Math.max(2, Math.round(L / paso));
    for (let i = 0; i <= filas; i++) {
      const s = p.a + (i / filas) * L; if (p.surcos.some((x) => Math.abs(s - x) < paso * 0.8)) continue;
      const canto = i === 0 || i === filas; anillo(s, radio(p.perfil, i / filas) * (canto && p.tapa ? 0.965 : 1), 0, canto && p.tapa ? tono + 0.3 : tono);
    }
    if (p.punta) { const r = p.perfil.at(-1); for (let i = 1; i < 7; i++) { const a = (i / 7) * Math.PI / 2; anillo(p.b + Math.sin(a) * r * 0.75, r * Math.cos(a), Math.sin(a), tono); } }
    if (p.tapa) for (const [s, r, n] of [[p.a, p.perfil[0], -1], ...(p.punta ? [] : [[p.b, p.perfil.at(-1), 1]])]) for (let q = r - paso; q > paso * 0.5; q -= paso) anillo(s, q, n * 0.98, tono >= 1 && q > r * 0.45 && q < r * 0.7 ? 1.6 : tono);
  });
  return { puntos: sale, punta: B.punta };
}

/* ---------- Candado: cuerpo en anillos, bocallave hundida y arco que se levanta ---------- */
const CUERPO = { a: 5.7, b: 2.35, alto: 9.4, canto: 0.95, e: 5 }, ARCO = { r: 3.45, tubo: 1, pata: 2.6 }, CENTRO = 3.4;
const enCerradura = (x, y) => x * x + (y - 0.7) ** 2 < 1.7 || (y <= 0.7 && y > -2.5 && Math.abs(x) < 0.52 + (0.7 - y) * 0.17);
// Contorno superelíptico repartido por longitud, para que los puntos queden a la misma distancia.
function contornoCuerpo(mete, paso) {
  const a = CUERPO.a - mete, b = CUERPO.b - mete, V = 360, pts = [], largo = [0];
  for (let i = 0; i <= V; i++) { const t = (i / V) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t); pts.push([Math.sign(c) * Math.abs(c) ** (2 / CUERPO.e) * a, Math.sign(s) * Math.abs(s) ** (2 / CUERPO.e) * b]); if (i) largo.push(largo[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); }
  const m = Math.max(8, Math.round(largo[V] / paso)), sale = []; let k = 0;
  for (let i = 0; i < m; i++) {
    const d = ((i + 0.5) / m) * largo[V]; while (largo[k + 1] < d) k++;
    const f = (d - largo[k]) / (largo[k + 1] - largo[k] || 1), x = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, z = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f;
    const nx = Math.sign(x) * Math.abs(x / a) ** (CUERPO.e - 1) / a, nz = Math.sign(z) * Math.abs(z / b) ** (CUERPO.e - 1) / b, l = Math.hypot(nx, nz) || 1;
    sale.push([x, z, nx / l, nz / l]);
  }
  return sale;
}
export function candado(densidad) {
  const paso = 1 / Math.sqrt(densidad), h = CUERPO.alto / 2, rc = CUERPO.canto, sale = [];
  const pon = (x, y, z, n, tono = 0, arco = 0) => sale.push([[x, y - CENTRO, z], n, tono, arco]);
  const filas = Math.round(CUERPO.alto / paso);
  for (let i = 0; i <= filas; i++) {
    const y = -h + (i / filas) * CUERPO.alto; if ([-3.2, 3.2].some((s) => Math.abs(y - s) < paso * 0.8)) continue;
    const d = Math.max(0, Math.abs(y) - (h - rc)), mete = rc - Math.sqrt(Math.max(rc * rc - d * d, 0)), ny = Math.min(d / rc, 1) * Math.sign(y), r = Math.sqrt(1 - ny * ny);
    for (const [x, z, nx, nz] of contornoCuerpo(mete, paso)) if (!(z > 1 && enCerradura(x, y))) pon(x, y, z, [nx * r, ny, nz * r]);
  }
  // Tapas, con los dos huecos por donde entra el arco
  for (let x = -5; x <= 5; x += paso) for (let z = -1.6; z <= 1.6; z += paso) if (Math.abs(x / 4.9) ** 5 + Math.abs(z / 1.5) ** 5 < 1) {
    pon(x, -h, z, [0, -1, 0]); if (Math.hypot(Math.abs(x) - ARCO.r, z) > 1.2) pon(x, h, z, [0, 1, 0]);
  }
  // Bocallave: fondo hundido y borde vivo, en ámbar
  for (let x = -1.4; x <= 1.4; x += paso * 0.8) for (let y = -2.6; y <= 2.1; y += paso * 0.8) if (enCerradura(x, y)) {
    const borde = !enCerradura(x + 0.24, y) || !enCerradura(x - 0.24, y) || !enCerradura(x, y + 0.24) || !enCerradura(x, y - 0.24);
    pon(x, y, borde ? CUERPO.b - 0.12 : CUERPO.b - 1, [0, 0, 1], borde ? 1.4 : 1);
  }
  // Arco: pata corta a la izquierda (la que se suelta) y larga a la derecha
  const alto = h + ARCO.pata, izq = alto - (h - 0.9), der = alto - (h - 4.2), medio = Math.PI * ARCO.r, L = izq + medio + der, n = Math.round(L / paso);
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * L; let c, t;
    if (s < izq) { c = [-ARCO.r, alto - izq + s]; t = [0, 1]; } else if (s < izq + medio) { const g = Math.PI - (s - izq) / ARCO.r; c = [Math.cos(g) * ARCO.r, alto + Math.sin(g) * ARCO.r]; t = [Math.sin(g), -Math.cos(g)]; } else { c = [ARCO.r, alto - (s - izq - medio)]; t = [0, -1]; }
    if (Math.abs(s - 1.2) < 0.28) continue; // muesca del cierre
    const m = Math.round((2 * Math.PI * ARCO.tubo) / paso), nx = -t[1], ny = t[0];
    for (let q = 0; q < m; q++) { const g = (q / m) * 2 * Math.PI, u = Math.cos(g), w = Math.sin(g); pon(c[0] + nx * u * ARCO.tubo, c[1] + ny * u * ARCO.tubo, w * ARCO.tubo, [nx * u, ny * u, w], 0.3, 1); }
    if (!i) for (let q = ARCO.tubo - paso; q > 0.1; q -= paso) for (let g = 0; g < 6.28; g += paso / q) pon(c[0] + Math.cos(g) * q, c[1], Math.sin(g) * q, [0, -1, 0], 0.3, 1);
  }
  return sale;
}

/* ---------- Escena: índices enfrentados en el origen ---------- */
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
// Un bloque por punto, 23 números: posición A, B y C, normales A, B y C, tono, lado, azar, tono del candado y pieza (0 cuerpo, 1 arco, 2 polvo).
export const CAMPOS = 23;
export function escena(densidad = 34, hueco = 0.42) {
  const h = manoHumana(...POSES.humana, densidad), r = manoRobot(...POSES.robot, densidad * 0.92);
  const n = h.puntos.length + r.puntos.length, d = new Float32Array(n * CAMPOS); let k = 0;
  for (const [m, lado] of [[h, -1], [r, 1]]) for (const [a, b, na, nb, tono] of m.puntos) {
    const t = m.punta, s = -lado, c = lado * hueco * 0.5;
    d.set([s * (a[0] - t[0]) + c, a[1] - t[1], a[2] - t[2], s * (b[0] - t[0]) + c, b[1] - t[1], b[2] - t[2], 0, 0, 0, s * na[0], na[1], na[2], s * nb[0], nb[1], nb[2], 0, 0, 1, tono, lado, azar(k / CAMPOS + 1), 0, 2], k); k += CAMPOS;
  }
  // Cada mano construye su mitad: se emparejan los puntos de izquierda a derecha y lo que sobra queda como polvo.
  const fino = Math.min(densidad * 1.9, (n * 0.9) / 560), C = candado(fino).sort((u, v) => u[0][0] - v[0][0]).slice(0, n);
  const orden = Uint32Array.from({ length: n }, (_, i) => i).sort((u, v) => d[u * CAMPOS + 3] - d[v * CAMPOS + 3]);
  for (let i = 0, j = 0; i < n; i++) {
    const o = orden[i] * CAMPOS;
    if (j < C.length && j <= (i * C.length) / n) { const [p, q, tono, pieza] = C[j++]; d.set(p, o + 6); d.set(q, o + 15); d[o + 21] = tono; d[o + 22] = pieza; }
    else { const g = azar(i + 3) * 6.283, l = 9 + azar(i + 9) * 16; d.set([Math.cos(g) * l, (azar(i + 5) - 0.5) * 22, Math.sin(g) * l], o + 6); }
  }
  return { datos: d, n, fino };
}
// Una sola pieza: el candado o la mano robótica, ya colocada.
export function pieza(que, densidad) {
  let L;
  if (que === 'candado') L = candado(densidad);
  else { const m = manoRobot(POSES.robot[1], POSES.robot[1], densidad); L = m.puntos.map(([, b, , nb, tono]) => [[-(b[0] - m.punta[0]) - 9.5, b[1] - m.punta[1] + 2.2, b[2] - m.punta[2]], [-nb[0], nb[1], nb[2]], tono, 0]); }
  const d = new Float32Array(L.length * CAMPOS);
  L.forEach(([p, q, tono, parte], i) => d.set([...p, ...p, ...p, ...q, ...q, ...q, tono, que === 'candado' ? Math.sign(p[0]) || 1 : 1, azar(i + 1), tono, parte], i * CAMPOS));
  return { datos: d, n: L.length, fino: densidad };
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = ({ data }) => { const e = data.que === 'historia' ? escena(data.densidad) : pieza(data.que, data.densidad); self.postMessage(e, [e.datos.buffer]); };
