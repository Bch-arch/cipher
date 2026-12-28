// La escena 3D: dos manos sólidas que se tocan, un agujero negro que las devora y un candado que sale al otro lado.
import { creaHoyo } from './hoyo.js';
import { creaSolido } from './solido.js';
// La CSP solo deja crear un Worker con una dirección aprobada aquí, y solo aprueba esta.
const fiable = globalThis.trustedTypes?.createPolicy('cipher', { createScriptURL: (u) => { if (u !== new URL('./formas.js', import.meta.url).href) throw new TypeError('script no permitido'); return u; } }) ?? { createScriptURL: (u) => u };
const calcula = (que) => new Promise((si, no) => {
  const url = new URL('./formas.js', import.meta.url), aqui = () => import(url).then((m) => m.prepara(que)).then(si, no);
  try { const w = new Worker(fiable.createScriptURL(url.href), { type: 'module' }); w.onmessage = ({ data }) => { if (data.fallo) no(new Error(data.fallo)); else si(data); w.terminate(); }; w.onerror = () => { w.terminate(); aqui(); }; w.postMessage({ que }); } catch { aqui(); }
});
// Curvas de Material 3: entrada enfatizada y estándar.
const bezier = (x1, y1, x2, y2) => (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let t = x; for (let i = 0; i < 7; i++) { const c = 1 - t, f = 3 * c * c * t * x1 + 3 * c * t * t * x2 + t * t * t - x, d = 3 * c * c * x1 + 6 * c * t * (x2 - x1) + 3 * t * t * (1 - x2); if (Math.abs(f) < 1e-4 || !d) break; t -= f / d; } const c = 1 - t; return 3 * c * c * t * y1 + 3 * c * t * t * y2 + t * t * t; };
export const frena = bezier(0.05, 0.7, 0.1, 1), normal = bezier(0.2, 0, 0, 1);
export const acota = (v) => Math.min(Math.max(v, 0), 1);
export const tramo = (t, a, b, c = normal) => c(acota((t - a) / (b - a)));
export const TIEMPOS = { toque: 1750, web: 1950, fin: 3000 };
export const quieto = matchMedia('(prefers-reduced-motion: reduce)');

// Giro horizontal, giro vertical e inclinación, en el orden que espera WebGL (por columnas)
const rota = (h, v, z = 0) => { const cx = Math.cos(h), sx = Math.sin(h), cy = Math.cos(v), sy = Math.sin(v), c = Math.cos(z), s = Math.sin(z), F = [[cx, 0, sx], [sy * sx, cy, -sy * cx], [-cy * sx, sy, cy * cx]], G = [F[0].map((q, i) => c * q - s * F[1][i]), F[0].map((q, i) => s * q + c * F[1][i]), F[2]]; return [0, 1, 2].flatMap((i) => [G[0][i], G[1][i], G[2][i]]); };
const mezcla = (a, b, t) => a + (b - a) * t;

// que: 'historia' (manos, agujero negro y candado), 'candado', 'robot' u 'hoyo'. mando: elemento que recibe el arrastre.
export async function montaEscena(lienzo, { que = 'historia', intro = false, mando = lienzo, alRendirse } = {}) {
  const gl = lienzo.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true }); // sin tarjeta gráfica se ven imágenes fijas de esta misma escena
  const ficha = gl?.getExtension('WEBGL_debug_renderer_info'), quien = gl ? String(gl.getParameter(ficha ? ficha.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : '';
  if (!gl || /swiftshader|llvmpipe|softpipe|software|basic render/i.test(quien)) throw new Error('sin tarjeta gráfica');
  const historia = que === 'historia', negro = historia || que === 'hoyo' ? creaHoyo(gl) : null, solido = que === 'hoyo' ? null : creaSolido(gl), mallas = solido ? await calcula(que) : {}, piezas = {};
  for (const k in mallas) piezas[k] = solido.sube(mallas[k]);
  // Un elemento de 100svh: la barra del navegador del teléfono aparece y desaparece sin mover la escena.
  const regla = lienzo.parentElement.querySelector('[data-regla]');
  gl.clearColor(0, 0, 0, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);

  const tactil = matchMedia('(pointer: coarse)').matches, justo = (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4;
  const NIVELES = [[2, 1.25], [2, 1], [1.75, 0.8], [1.5, 0.64], [1.25, 0.5], [1, 0.4], [0.8, 0.3]], tope = tactil ? (justo ? 3 : 1) : justo ? 2 : devicePixelRatio > 1.2 ? 0 : 1; let nivel = tope, media = 16, cuenta = 0, suelo = 6, probado = null, subidas = 0;
  let ancho, alto, util, px, t0 = 0, guia = null, sitioY = 0, nace = -1, tapado = false, salta = 0, pide = 0, visible = true, antes = 0, cierre = -1e6, lente = false, atascos = 0, rendida = false, vista = [1, 1, 0, 0];
  const raton = { x: 0, y: 0, tx: 0, ty: 0 }, foco = { v: 0, t: 0 }, dedo = { x: 0, y: 0, f: 0, t: 0 }, tira = { x: 0, y: 0, vx: 0, vy: 0, id: null };
  // Lo que manda el scroll (o el progreso): la escena lo persigue con suavidad.
  const meta = { cae: 0, hoyo: que === 'hoyo' ? 1 : 0, viene: 1, radio: 0.13, entra: 0, sale: que === 'candado' ? 1 : 0, faro: 0, brote: 0, abre: 1, giro: 0, X: 0.5, Y: 0.5, alto: 0.6 }, es = { ...meta };
  const mide = () => { const r = lienzo.getBoundingClientRect(); ancho = r.width || 1; alto = r.height || 1; util = regla?.offsetHeight || alto; px = Math.min(devicePixelRatio || 1, NIVELES[nivel][0]); const w = Math.round(ancho * px), h = Math.round(alto * px); if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; } gl.viewport(0, 0, w, h); lienzo.dataset.nitidez = nivel; };
  function pinta(ms) {
    const T = TIEMPOS, t = intro ? ms - t0 + salta : 1e6, vertical = historia && util > ancho * 1.4, reloj = quieto.matches ? 40 : (ms - t0) / 1000 + 20, tc = ms - cierre;
    const llega = tramo(t, 0, 1500, frena), pose = tramo(t, 850, T.toque), aleja = tramo(t, T.web - 100, T.fin);
    const base = !historia ? util / (que === 'candado' ? 22.5 : 17) : vertical ? Math.max(util * 0.74, ancho * 1.45) / 46 : Math.min(ancho / 47, util / 22);
    const cm = base * (historia ? 1.32 - 0.32 * aleja : 1), cy = (!historia ? 0.5 : vertical ? 0.5 - 0.14 * aleja : 0.5 - 0.15 * aleja) * (util / alto);
    vista = [(cm * 2) / ancho, (cm * 2) / alto, 0, 1 - 2 * cy];
    // El agujero se abre donde se tocan los dedos y viaja hasta su sitio
    const X = mezcla(0.5, es.X, es.viene), Y = mezcla(cy, (es.Y * util) / alto, es.viene), hoyo = [((X - 0.5) * ancho) / cm, ((cy - Y) * alto) / cm, (util * es.radio) / cm];
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    let sombra = util * es.radio * es.hoyo, real = 0; tapado = false;
    if (es.hoyo > 0.001 && es.radio > 0.002 && negro?.listo()) {
      if (nace < 0) nace = ms; real = es.hoyo * (que !== 'hoyo' || quieto.matches ? 1 : tramo(ms - nace, 0, 1400));
      sombra = negro.pinta({ ancho, alto, cx: X * ancho, cy: Y * alto, foco: util * (historia ? 0.9 : 1.9), radio: util * es.radio, entra: es.entra, vis: real, eleva: Math.max(0.1 + 0.12 * Math.sin(es.entra * Math.PI) + raton.y * 0.045 + Math.tanh(tira.y) * 0.5, 0.012), gira: raton.x * 0.12 + tira.x * 0.6, ladea: 0.3 - 0.42 * es.entra + raton.x * 0.03, reloj, detalle: NIVELES[nivel][1] });
      tapado = es.entra > 0.985 && real > 0.99;
    }
    avisa(sombra, X, Y);
    const manos = historia && es.cae < 1 && es.sale <= 0, llave = piezas.candado && es.sale > 0;
    const toque = historia ? (t < T.toque ? tramo(t, 1300, T.toque) * 0.35 : 0.8 + 1.6 * Math.exp(-(t - T.toque) / 260)) : 0, late = 0.93 + 0.07 * Math.sin(reloj * 2.3) * Math.sin(reloj * 3.7), chispa = toque * late * acota(1 - es.cae * 9);
    if (manos || llave || piezas.robot && !historia) {
      const quema = es.hoyo * acota(es.radio / 0.05), fuego = 0.75 + 1.5 * quema, onda = tc < 900 ? (tc / 900) * 26 + 0.02 : historia && t > T.toque && t < T.toque + 1700 ? ((t - T.toque) / 1700) * 46 + 0.02 : 0;
      const luz = chispa * 17 + quema * 90; solido.empieza({ vista, hoyo, reloj, onda, fuego, llama: manos ? [mezcla(0, hoyo[0], acota(es.cae * 6)), mezcla(0, hoyo[1], acota(es.cae * 6)), 0.9] : [0, 0, -40], llamaC: [luz, luz * 0.62, luz * 0.3], cursor: [dedo.x, dedo.y, dedo.f], mira: [raton.x + Math.tanh(tira.x) * 0.5, raton.y], ardor: chispa, cae: manos ? es.cae : 0, vueltas: 2.6, talla: 1, pose, abre: 0, sitio: [0, 0, 0], entero: 0, foco: 0, pulso: 0, caida: historia ? 1 : 0, entra: 0 });
      if (manos) {
        const giro = rota(raton.x * 0.16 + 0.1 * (1 - aleja) + Math.tanh(tira.x) * 0.9, 0.16 + raton.y * 0.1 + Math.tanh(tira.y) * 0.6, vertical ? 0.62 : 0.06), entra = (1 - llega) * 15 + (1 - pose) * 1.1, flota = quieto.matches ? 0 : Math.sin(reloj * 0.8) * 0.05 * aleja;
        for (const [m, lado] of [[piezas.humana, -1], [piezas.robot, 1]]) solido.pinta(m, { giro, entra: lado * (entra + flota), foco: Math.max(0, lado * foco.v) * 0.7 - Math.max(0, -lado * foco.v) * 0.35, pulso: chispa * 0.6 + Math.max(0, lado * foco.v) * 0.7 });
      } else if (!llave) solido.pinta(piezas.robot, { giro: rota(raton.x * 0.3 + tira.x + es.giro, 0.16 + raton.y * 0.16 + Math.tanh(tira.y) * 0.9, 0.06), pulso: 0.5 + 0.2 * Math.sin(reloj * 1.4) });
      else {
        // El candado llega de muy lejos, al rojo, y se enfría al frenar
        const s = historia ? es.sale : 1, talla = (historia ? (util * es.alto) / (17 * cm) : 1) * 30 ** -((1 - s) ** 2.2);
        solido.pinta(piezas.candado, { giro: rota(es.giro + raton.x * 0.3 + tira.x, 0.2 + raton.y * 0.16 + Math.tanh(tira.y) * 0.9), talla, sitio: [((es.X - 0.5) * ancho) / cm, ((cy - (es.Y * util) / alto) * alto) / cm, 0], abre: es.abre, entero: 1.25 * (1 - acota(s / 0.72)) ** 1.2, fuego: 0.55, pulso: tc < 1600 ? 1 : 0.25 + 0.75 * (1 - es.abre) + 0.06 * Math.sin(reloj * 2), caida: 0, llama: [0, 0, -40] });
      }
      solido.acaba();
    }
    if (historia && chispa > 0.01) solido.chispa({ vista, sitio: [0, 0, 0], mide: 7.5, fuerza: chispa, reloj });
    // Al fondo del agujero hay una luz: de ella sale el candado
    if (historia && es.faro > 0.01) solido.chispa({ vista, sitio: [((es.X - 0.5) * ancho) / cm, ((cy - (es.Y * util) / alto) * alto) / cm, 0], mide: (4 + 16 * es.brote) * (util / cm / 26), fuerza: es.faro * late, reloj });
    return !quieto.matches && (es.hoyo > 0.001 || chispa > 0.01 || es.faro > 0.01 || (historia && t < T.toque + 1700) || tc < 1650 || ms - t0 < 1500 || (que !== 'historia' && que !== 'hoyo' && dedo.f > 0.01));
  }
  // El fondo de estrellas sabe dónde está el agujero, cuánto dobla la luz y cuándo lo tapa todo.
  function avisa(sombra, X, Y) {
    const hay = es.hoyo > 0.001 || es.sale > 0.001; if (!hay && !lente) return; lente = hay; const r = lienzo.getBoundingClientRect();
    document.dispatchEvent(new CustomEvent('cipher:lente', { detail: { x: r.left + X * ancho, y: r.top + Y * alto, radio: Math.min(sombra, 4000) * (1 - es.sale), tunel: es.sale > 0 && es.sale < 1 ? Math.sin(es.sale * Math.PI) : 0, tapado } }));
  }
  // Calidad según lo que aguanta el equipo: baja si se atasca y vuelve a subir si sobra. [píxeles del lienzo, detalle del agujero]
  function afina(dt) {
    if (dt > 200) { if (++atascos > 4) { atascos = 0; if (nivel < suelo) { nivel = suelo; mide(); } else rindete(); } return; } atascos = 0; media += (dt - media) * 0.12; if (++cuenta < 24) return; if (media > 120 && nivel >= suelo) return rindete();
    if (probado) { // si bajar no ayudó, el límite no es el dibujo (ahorro de batería, por ejemplo): se queda la nitidez
      const ayuda = media < probado.media * 0.88; if (!ayuda && ++probado.veces > 1) { nivel = suelo = probado.nivel; probado = null; cuenta = -600; mide(); return; } if (ayuda) probado = null;
    }
    if (media > 22 && nivel < suelo) { probado ??= { media, nivel, veces: 0 }; nivel++; cuenta = 0; mide(); } else if (media < 17.6 && nivel > tope && cuenta > 240) { nivel--; cuenta = ++subidas > 3 ? -1e9 : 0; mide(); }
  }
  // Si ni con lo mínimo se mueve, deja paso a la imagen fija
  const rindete = () => { if (rendida) return; rendida = true; cancelAnimationFrame(pide); lienzo.hidden = true; document.dispatchEvent(new CustomEvent('cipher:lente', { detail: { x: 0, y: 0, radio: 0, tunel: 0, tapado: false } })); alRendirse?.(); };
  // Solo hay bucle mientras algo se mueve: en reposo no gasta batería.
  const cuadro = (ms) => {
    pide = 0; if (!visible) { antes = 0; return; }
    const dt = Math.min(ms - (antes || ms - 16), 50), r = 1 - Math.exp(-dt / 190), rapido = quieto.matches ? 1 : 1 - Math.exp(-dt / (historia ? 140 : 110)); if (antes) afina(ms - antes); antes = ms; let resto = 0;
    const sigue = (o, k, destino, v) => { const d = destino - o[k]; o[k] = Math.abs(d) < 5e-4 ? destino : o[k] + d * v; resto = Math.max(resto, Math.abs(destino - o[k])); };
    sigue(raton, 'x', raton.tx, r); sigue(raton, 'y', raton.ty, r); sigue(foco, 'v', foco.t, r); sigue(dedo, 'f', dedo.t, r);
    const abierto = es.abre; if (guia) { const v = scrollY / util, d = v - sitioY; sitioY = Math.abs(d) < 4e-4 ? v : sitioY + d * rapido; resto = Math.max(resto, Math.abs(v - sitioY)); Object.assign(es, guia(sitioY)); } else for (const k in meta) sigue(es, k, meta[k], rapido);
    if (abierto > 0.03 && es.abre <= 0.03 && es.sale > 0.9 && !quieto.matches) cierre = ms;
    if (tira.id === null) { // soltado: sigue girando, frena y vuelve a su sitio
      const f = Math.exp(-dt / 330); tira.x += tira.vx * dt; tira.y += tira.vy * dt; tira.vx *= f; tira.vy *= f;
      if (Math.abs(tira.vx) + Math.abs(tira.vy) < 6e-4) { tira.vx = tira.vy = 0; sigue(tira, 'x', Math.round(tira.x / (2 * Math.PI)) * 2 * Math.PI, r * 0.3); sigue(tira, 'y', 0, r * 0.3); } else resto = 1;
    }
    if (rendida) return; if (pinta(ms) || resto > 4e-4) mueve(); else antes = 0;
  };
  const mueve = () => { if (!rendida) pide ||= requestAnimationFrame(cuadro); };
  mide(); new ResizeObserver(() => { mide(); mueve(); }).observe(lienzo);
  new IntersectionObserver(([x]) => { visible = x.isIntersecting; if (visible) mueve(); }).observe(lienzo);
  lienzo.addEventListener('webglcontextlost', rindete);

  // Cursor: inclina la escena y lleva una luz. Arrastrar la gira, con ratón o con el dedo.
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
    late() { if (!quieto.matches) cierre = performance.now(); mueve(); },
    enfoca(lado) { foco.t = lado; mueve(); },
    // La portada da una función: posición del scroll (en pantallas) → estado. Todo sigue un único recorrido suavizado.
    guia(f) { guia = f; sitioY = scrollY / util; addEventListener('scroll', mueve, { passive: true }); mueve(); },
    mide() { mide(); mueve(); return util; },
    lleva(nuevo, ya = false) { Object.assign(meta, nuevo); if (ya) Object.assign(es, nuevo); mueve(); },
  };
}
