// Puntos en 3D con WebGL: primero la profundidad, luego los puntos como un grabado de luz.
import { CAMPOS } from './formas.js';
const VERT = `
attribute vec3 a, b, c, na, nb, nc, x; attribute vec2 y;
uniform vec4 vista; uniform vec3 dedo; uniform vec2 giro, giro2, sitio;
uniform float inclina, entra, arma, pose, onda, onda2, foco, px, cm, pase, paso, paso2, forma, abre, talla;
varying vec4 color; varying float suave;
mat3 rota(vec2 g) { float cx = cos(g.x), sx = sin(g.x), cy = cos(g.y), sy = sin(g.y); return mat3(1., 0., 0., 0., cy, sy, 0., -sy, cy) * mat3(cx, 0., -sx, 0., 1., 0., sx, 0., cx); }
void main() {
  suave = 0.;
  float lado = x.y, az = x.z, polvo = step(1.5, y.y), arco = step(.5, y.y) * (1. - polvo);
  // Manos
  float q = smoothstep(0., 1., clamp(pose * 1.25 - az * .25, 0., 1.));
  vec3 p = mix(a, b, q), n = normalize(mix(na, nb, q));
  float k = clamp(arma * 1.7 - az * .7, 0., 1.); k = 1. - pow(1. - k, 3.);
  vec3 suelto = vec3(sin(az * 91.7), cos(az * 57.3), sin(az * 33.1)) * (2.5 + az * 7.) * (1. - k);
  p += suelto; p.x += lado * entra;
  mat3 m = rota(giro); p = m * p; n = m * n;
  float ci = cos(inclina), si = sin(inclina);
  p.xy = mat2(ci, si, -si, ci) * p.xy; n.xy = mat2(ci, si, -si, ci) * n.xy;
  // Candado: el arco sube y gira sobre su pata larga
  vec3 o = c, no = nc; float ga = -abre * .7 * arco, gc = cos(ga), gs = sin(ga);
  o.y += abre * 3.1 * arco; o.x -= 3.45 * arco; o.xz = mat2(gc, -gs, gs, gc) * o.xz; no.xz = mat2(gc, -gs, gs, gc) * no.xz; o.x += 3.45 * arco;
  m = rota(giro2); o = m * o * talla + suelto; no = m * no;
  // Viaje de una forma a la otra
  float f = smoothstep(0., 1., clamp(forma * 1.4 - az * .4, 0., 1.)), viaje = f * (1. - f) * 4.;
  p = mix(p, o, f) + vec3(sin(az * 47. + f * 4.), cos(az * 71. + f * 3.), sin(az * 29.)) * viaje * (.8 + az * 3.6);
  n = normalize(mix(n, no, f) + 1e-4);
  vec3 s = p; p.xy += sitio * f;
  // Los puntos se apartan del cursor
  vec2 dd = p.xy - dedo.xy; float g = dedo.z * exp(-dot(dd, dd) / 5.);
  p.xy += normalize(dd + 1e-3) * g * (.3 + az * 1.9); p.z += g * (.4 + az * 4.);
  float w = 1. - p.z * .013;
  gl_Position = vec4(p.xy * vista.xy + vista.zw * w, (-p.z + (pase < .5 ? mix(.34, .62, f) : 0.)) / 40. * w, w);
  vec3 ojo = normalize(vec3(-p.xy * .013, 1.));
  float frente = mix(dot(n, ojo), .5, polvo * f);
  if (pase < .5) { gl_PointSize = mix(paso, paso2 * talla, step(.5, f)) * cm * px * 2.3 / w; color = vec4(0., 0., 0., 1.); if (k < .9 || frente < -.25 || viaje > .12 || g > .12 || polvo * f > .5) gl_Position = vec4(2., 2., 2., 1.); return; }
  if (frente < .02) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; color = vec4(0.); return; }
  float piel = 1. - step(0., lado), metal = mix(1. - piel, 1., f), t = mix(x.x, y.x, step(.5, f));
  vec3 l = mix(vec3(lado * 3., 13., 13.), vec3(-8., 11., 19.), f) - s; float dl = length(l); l /= dl;
  float cae = 1. - smoothstep(14., 40., dl);
  float luz = pow(max(dot(n, l), 0.), 1.35) * cae;
  float filo = pow(1. - frente, 3.) * .55 * (1. - smoothstep(10., 32., abs(s.x)));
  float brillo = metal * pow(max(dot(reflect(-l, n), ojo), 0.), 14.) * .8;
  float v = .05 + .1 * cae + luz * mix(1.35, 1.75, f) + filo + brillo * cae + min(t, .5) * .34 * cae * (metal > .5 ? .6 : 1.);
  float acento = metal * step(.9, t) * smoothstep(26., 6., abs(s.x));
  float ola = exp(-pow((length(s.xy) - onda) * .42, 2.)) * step(.01, onda) + exp(-pow((length(s.xy) - onda2) * .5, 2.)) * step(.01, onda2) * f;
  v += ola * .7 + (max(0., lado * foco) * .22 - max(0., -lado * foco) * .12) * (1. - f) + g * .5;
  v = mix(v, step(az, .03) * .5, polvo * f);
  v += step(.9, y.x) * f * (.15 + (1. - abre) * .75);
  vec3 hueso = vec3(.96, .925, .87), acero = vec3(.80, .83, .86), ambar = vec3(.94, .62, .28);
  vec3 tinta = mix(mix(acero, hueso, piel), ambar, clamp(acento * .95 + ola * .8 + g * .5, 0., 1.));
  v = clamp(v, 0., 1.35) * k;
  // Un punto más pequeño que un píxel hace aguas: se dibuja algo mayor y más tenue, con la misma luz.
  float tam = max(1., (.6 + v * 1.75) * px * clamp(cm / 24., .62, 1.35)), real = max(tam, 2.5);
  suave = smoothstep(3.4, 2.5, tam); gl_PointSize = real;
  color = vec4(tinta, clamp(v * 1.25, 0., 1.) * mix(1., min(1., mix(1.7, 2.3, f) * tam * tam / (real * real)), suave));
}`;
const FRAG = `precision mediump float; varying vec4 color; varying float suave; uniform float pase2;
void main() { float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard;
  if (pase2 < .5) { gl_FragColor = vec4(0.); return; }
  float a = pase2 > 1.5 ? pow(1. - r, 3.2) * color.a : color.a * mix(smoothstep(1., .55, r), 1. - r * r, suave);
  gl_FragColor = vec4(color.rgb * a, a); }`;
const VCHISPA = `attribute vec3 a; uniform vec4 vista; uniform float fuerza, px, cm; varying vec4 color; varying float suave;
void main() { suave = 0.; gl_Position = vec4(a.xy * vista.xy + vista.zw, 0., 1.); gl_PointSize = fuerza * cm * px * 3.4; color = vec4(1., .72, .38, min(fuerza, 1.)); }`;

const calcula = (que, densidad) => new Promise((si, no) => {
  const url = new URL('./formas.js', import.meta.url);
  const aqui = () => import(url).then((m) => si(que === 'historia' ? m.escena(densidad) : m.pieza(que, densidad)), no);
  try { const w = new Worker(url, { type: 'module' }); w.onmessage = ({ data }) => { si(data); w.terminate(); }; w.onerror = () => { w.terminate(); aqui(); }; w.postMessage({ que, densidad }); } catch { aqui(); }
});
const programa = (gl, v, f) => {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
  gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
  return { p, u };
};
// Curvas de Material 3: entrada enfatizada y estándar.
const bezier = (x1, y1, x2, y2) => (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let t = x; for (let i = 0; i < 7; i++) { const c = 1 - t, f = 3 * c * c * t * x1 + 3 * c * t * t * x2 + t * t * t - x, d = 3 * c * c * x1 + 6 * c * t * (x2 - x1) + 3 * t * t * (1 - x2); if (Math.abs(f) < 1e-4 || !d) break; t -= f / d; } const c = 1 - t; return 3 * c * c * t * y1 + 3 * c * t * t * y2 + t * t * t; };
export const frena = bezier(0.05, 0.7, 0.1, 1), normal = bezier(0.2, 0, 0, 1);
export const acota = (v) => Math.min(Math.max(v, 0), 1);
export const tramo = (t, a, b, c = normal) => c(acota((t - a) / (b - a)));
export const TIEMPOS = { toque: 1750, web: 1950, fin: 3000 };
export const quieto = matchMedia('(prefers-reduced-motion: reduce)');

// que: 'historia' (manos que se vuelven candado), 'candado' o 'robot'. mando: elemento que recibe el arrastre.
export async function montaEscena(lienzo, { que = 'historia', intro = false, mando = lienzo } = {}) {
  const gl = lienzo.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) throw new Error('sin WebGL');
  const historia = que === 'historia', densidad = innerWidth < 700 ? 24 : 46, { datos, n, fino } = await calcula(que, historia ? densidad : que === 'candado' ? 38 : 40);
  const M = programa(gl, VERT, FRAG), C = programa(gl, VCHISPA, FRAG);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW);
  const cero = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cero); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(3), gl.STATIC_DRAW);
  gl.clearColor(0, 0, 0, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);

  let ancho, alto, px, t0 = 0, salta = 0, pide = 0, visible = true, antes = 0, cierre = -1e6, vista = [1, 1, 0, 0];
  const raton = { x: 0, y: 0, tx: 0, ty: 0 }, foco = { v: 0, t: 0 }, dedo = { x: 0, y: 0, f: 0, t: 0 }, tira = { x: 0, y: 0, vx: 0, vy: 0, id: null };
  // Lo que manda el scroll (o el progreso): la escena lo persigue con suavidad.
  const meta = { forma: historia ? 0 : 1, abre: 1, giro: 0, X: 0.5, Y: 0.5, alto: 0.6 }, es = { ...meta };
  const mide = () => { const r = lienzo.getBoundingClientRect(); ancho = r.width || 1; alto = r.height || 1; px = Math.min(devicePixelRatio || 1, 2); lienzo.width = Math.round(ancho * px); lienzo.height = Math.round(alto * px); gl.viewport(0, 0, lienzo.width, lienzo.height); };
  function pinta(ms) {
    const T = TIEMPOS, t = intro ? ms - t0 + salta : 1e6, vertical = historia && alto > ancho * 1.05;
    const llega = tramo(t, 0, 1500, frena), pose = tramo(t, 850, T.toque), aleja = tramo(t, T.web - 100, T.fin);
    const base = !historia ? alto / (que === 'candado' ? 22.5 : 17) : vertical ? Math.max(alto * 0.74, ancho * 1.45) / 46 : Math.min(ancho / 47, alto / 22);
    const cm = base * (historia ? 1.32 - 0.32 * aleja : 1), cy = !historia ? 0.5 : vertical ? 0.5 - 0.14 * aleja : 0.5 - 0.15 * aleja;
    const onda = historia && t > T.toque && t < T.toque + 1500 ? ((t - T.toque) / 1500) * 46 + 0.02 : 0, tc = ms - cierre;
    const chispa = (t < T.toque ? tramo(t, 1300, T.toque) * 0.35 : 0.42 + 1.5 * Math.exp(-(t - T.toque) / 260)) * acota(1 - es.forma * 5);
    const u = M.u; vista = [(cm * 2) / ancho, (cm * 2) / alto, 0, 1 - 2 * cy];
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(M.p); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    ['a', 'b', 'c', 'na', 'nb', 'nc', 'x', 'y'].forEach((k, i) => { const l = gl.getAttribLocation(M.p, k); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k === 'y' ? 2 : 3, gl.FLOAT, false, CAMPOS * 4, i * 12); });
    gl.uniform4fv(u.vista, vista); gl.uniform3f(u.dedo, dedo.x, dedo.y, dedo.f);
    gl.uniform2f(u.giro, raton.x * 0.16 + 0.1 * (1 - aleja) + Math.tanh(tira.x) * 0.9, 0.16 + raton.y * 0.1 + Math.tanh(tira.y) * 0.6);
    gl.uniform2f(u.giro2, es.giro + raton.x * 0.3 + tira.x, 0.2 + raton.y * 0.16 + Math.tanh(tira.y) * 0.9);
    gl.uniform2f(u.sitio, ((es.X - 0.5) * ancho) / cm, ((cy - es.Y) * alto) / cm);
    const talla = historia ? (alto * es.alto) / (17 * cm) : 1;
    for (const [k, v] of Object.entries({ inclina: vertical ? 0.62 : 0.06, entra: (1 - llega) * 15 + (1 - pose) * 1.1, arma: historia ? tramo(t, 0, 1500, (x) => x) : quieto.matches ? 1 : tramo(ms - t0, 0, 1100, (x) => x), pose, onda, onda2: tc < 900 ? (tc / 900) * 24 + 0.02 : 0, foco: foco.v, px, cm, paso: 1 / Math.sqrt(densidad), paso2: 1 / Math.sqrt(fino), forma: es.forma, abre: es.abre, talla })) gl.uniform1f(u[k], v);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.colorMask(false, false, false, false); gl.uniform1f(u.pase, 0); gl.uniform1f(u.pase2, 0); gl.drawArrays(gl.POINTS, 0, n);
    gl.colorMask(true, true, true, true); gl.depthMask(false); gl.uniform1f(u.pase, 1); gl.uniform1f(u.pase2, 1); gl.drawArrays(gl.POINTS, 0, n);
    if (historia && chispa > 0.01) {
      gl.disable(gl.DEPTH_TEST); gl.useProgram(C.p); gl.bindBuffer(gl.ARRAY_BUFFER, cero);
      const l = gl.getAttribLocation(C.p, 'a'); for (let i = 0; i < 8; i++) if (i !== l) gl.disableVertexAttribArray(i); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0);
      gl.uniform4fv(C.u.vista, vista); gl.uniform1f(C.u.px, px); gl.uniform1f(C.u.cm, cm); gl.uniform1f(C.u.fuerza, chispa); gl.uniform1f(C.u.pase2, 2); gl.drawArrays(gl.POINTS, 0, 1);
    }
    return (historia && t < T.toque + 1600) || (!historia && ms - t0 < 1200) || tc < 950;
  }
  // Solo hay bucle mientras algo se mueve: en reposo no gasta batería.
  const cuadro = (ms) => {
    pide = 0; if (!visible) { antes = 0; return; }
    const dt = Math.min(ms - (antes || ms - 16), 50), r = 1 - Math.exp(-dt / 190), rapido = quieto.matches ? 1 : 1 - Math.exp(-dt / 110); antes = ms; let resto = 0;
    const sigue = (o, k, destino, v) => { const d = destino - o[k]; o[k] = Math.abs(d) < 5e-4 ? destino : o[k] + d * v; resto = Math.max(resto, Math.abs(destino - o[k])); };
    sigue(raton, 'x', raton.tx, r); sigue(raton, 'y', raton.ty, r); sigue(foco, 'v', foco.t, r); sigue(dedo, 'f', dedo.t, r);
    const abierto = es.abre; for (const k in meta) sigue(es, k, meta[k], rapido);
    if (abierto > 0.03 && es.abre <= 0.03 && es.forma > 0.9 && !quieto.matches) cierre = ms;
    if (tira.id === null) { // soltado: sigue girando, frena y vuelve a su sitio
      const f = Math.exp(-dt / 330); tira.x += tira.vx * dt; tira.y += tira.vy * dt; tira.vx *= f; tira.vy *= f;
      if (Math.abs(tira.vx) + Math.abs(tira.vy) < 6e-4) { tira.vx = tira.vy = 0; sigue(tira, 'x', Math.round(tira.x / (2 * Math.PI)) * 2 * Math.PI, r * 0.3); sigue(tira, 'y', 0, r * 0.3); } else resto = 1;
    }
    if (pinta(ms) || resto > 4e-4) mueve(); else antes = 0;
  };
  const mueve = () => { pide ||= requestAnimationFrame(cuadro); };
  mide(); new ResizeObserver(() => { mide(); mueve(); }).observe(lienzo);
  new IntersectionObserver(([x]) => { visible = x.isIntersecting; if (visible) mueve(); }).observe(lienzo);
  lienzo.addEventListener('webglcontextlost', () => { lienzo.hidden = true; });

  // Cursor: inclina la escena y aparta los puntos. Arrastrar la gira, con ratón o con el dedo.
  const señala = (ev) => { const c = lienzo.getBoundingClientRect(); dedo.x = (((ev.clientX - c.left) / c.width) * 2 - 1 - vista[2]) / vista[0]; dedo.y = (1 - ((ev.clientY - c.top) / c.height) * 2 - vista[3]) / vista[1]; };
  if (!quieto.matches) {
    addEventListener('pointermove', (ev) => { if (ev.pointerType !== 'mouse') return; raton.tx = (ev.clientX / innerWidth) * 2 - 1; raton.ty = (ev.clientY / innerHeight) * 2 - 1; mueve(); }, { passive: true });
    mando.addEventListener('pointermove', (ev) => { señala(ev); dedo.t = ev.pointerType === 'mouse' || tira.id !== null ? 1 : 0; mueve(); }, { passive: true });
    mando.addEventListener('pointerleave', () => { dedo.t = 0; mueve(); });
  }
  mando.addEventListener('pointerdown', (ev) => { if (ev.button || ev.target.closest('a, button, h1, h2, p')) return; Object.assign(tira, { id: ev.pointerId, vx: 0, vy: 0, px: ev.clientX, py: ev.clientY, ms: ev.timeStamp }); mando.classList.add('girando'); });
  addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== tira.id) return; const dx = (ev.clientX - tira.px) * 0.0075, dy = (ev.clientY - tira.py) * 0.006, dt = Math.max(ev.timeStamp - tira.ms, 1);
    tira.x += dx; tira.y += dy; tira.vx = tira.vx * 0.6 + (dx / dt) * 0.4; tira.vy = tira.vy * 0.6 + (dy / dt) * 0.4; Object.assign(tira, { px: ev.clientX, py: ev.clientY, ms: ev.timeStamp }); mueve();
  }, { passive: true });
  const suelta = (ev) => { if (ev.pointerId !== tira.id) return; if (ev.timeStamp - tira.ms > 80 || quieto.matches) tira.vx = tira.vy = 0; tira.id = null; dedo.t = ev.pointerType === 'mouse' ? dedo.t : 0; mando.classList.remove('girando'); mueve(); };
  addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta);
  t0 = performance.now(); mueve();
  return {
    salta() { const t = performance.now() - t0 + salta; if (t < TIEMPOS.web) salta += TIEMPOS.web - t; mueve(); },
    enfoca(lado) { foco.t = lado; mueve(); },
    lleva(nuevo, ya = false) { Object.assign(meta, nuevo); if (ya) Object.assign(es, nuevo); mueve(); },
  };
}
