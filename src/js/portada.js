import { montaEscena, TIEMPOS, acota, quieto } from './escena.js';
const raiz = document.documentElement, lienzo = document.querySelector('[data-manos]'), historia = document.querySelector('[data-historia]');
const muestra = () => { raiz.classList.remove('entrando'); for (const t of gestos) removeEventListener(t, salta, true); };
const gestos = ['keydown', 'pointerdown', 'wheel', 'touchmove'];
let escena, rendida = false;
function salta(ev) { if (ev.type === 'keydown' && ['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(ev.key)) return; escena?.salta(); muestra(); }
const intro = raiz.classList.contains('entrando');
if (intro) for (const t of gestos) addEventListener(t, salta, { capture: true, passive: true });
document.querySelector('[data-saltar]').addEventListener('click', salta);

// El scroll cuenta la historia: las manos caen en un agujero negro, entras en él y al otro lado nace un candado que se cierra.
const actos = [...document.querySelectorAll('.acto')], frases = actos.map((a) => a.firstElementChild), cruce = document.querySelector('.cruce'), portada = document.querySelector('.portada');
const entre = (a, b, t) => a + (b - a) * t, suave = (t) => t * t * (3 - 2 * t), paso = (v, a, b) => acota((v - a) / (b - a));
let uno, medio, dos, sobra, estrecho, radio; // en pantallas
const mide = (h) => { uno = actos[0].offsetTop / h; medio = cruce.offsetTop / h; dos = actos[1].offsetTop / h; sobra = Math.max(0, portada.offsetHeight - h) / h; estrecho = innerWidth < 992; radio = estrecho ? Math.min(0.085, (innerWidth * 0.17) / h) : 0.125; };
const muestraFrase = (el, o) => { if (rendida || el.dataset.o === String(o)) return; el.dataset.o = o; el.style.opacity = o; el.style.pointerEvents = o < 0.3 ? 'none' : ''; };
function estado(y) {
  const fin = medio + 0.32, cae = paso(y, 0.1, uno - 0.1), sale = paso(y, fin - 0.05, fin + 0.55), cierra = paso(y, dos - 0.05, dos + 0.5);
  muestraFrase(portada, Math.round((1 - paso(y - sobra, 0.05, 0.32)) * 100) / 100);
  if (!quieto.matches) { muestraFrase(frases[0], Math.round(paso(y, uno - 0.42, uno - 0.14) * (1 - paso(y, medio - 1.12, medio - 0.86)) * 100) / 100); muestraFrase(frases[1], Math.round(paso(y, dos - 0.42, dos - 0.14) * (1 - paso(y, dos + 0.85, dos + 1.1)) * 100) / 100); }
  const viaje = paso(y, medio - 0.92, fin), entra = viaje ** 1.25, lado = suave(paso(y, fin + 0.2, dos - 0.2));
  const e = { cae, hoyo: paso(y, 0.05, 0.11) * (1 - paso(sale, 0, 0.02)), viene: suave(paso(y, 0.14, uno - 0.1)), entra, sale, faro: paso(y, fin - 0.34, fin) ** 2 * 1.5 * (1 - suave(paso(sale, 0.15, 0.7))), brote: paso(y, fin - 0.3, fin + 0.3), radio: radio * (0.02 + 0.98 * suave(paso(y, 0.05, uno - 0.08))), abre: 1 - cierra ** 2, giro: entre(-2.4, 2 * Math.PI + 0.45, suave(paso(y, fin, dos + 0.5))), alto: estrecho ? 0.4 : 0.66 };
  const centro = suave(paso(viaje, 0, 0.6)); e.X = estrecho ? 0.5 : sale ? entre(0.5, 0.29, lado) : entre(0.71, 0.5, centro); e.Y = estrecho ? (sale ? entre(0.5, 0.34, lado) : entre(0.34, 0.5, centro)) : 0.5; e.Y += e.abre * 0.03 * lado;
  if (quieto.matches) { const ya = viaje > 0.5; Object.assign(e, { cae: cae > 0.6 ? 1 : 0, viene: 1, radio, hoyo: ya ? 0 : cae > 0.6 ? 1 : 0, faro: 0, entra: 0, sale: ya ? 1 : 0, giro: 0.45, abre: cierra > 0.5 ? 0 : 1, X: estrecho ? 0.5 : ya ? 0.29 : 0.71, Y: estrecho ? 0.34 : 0.5 }); }
  return e;
}
if (intro) setTimeout(muestra, 2600); // con mala conexión, el texto no espera a las piezas 3D
// Sin 3D quedan las imágenes fijas y todos los textos a la vista
const fija = () => { rendida = true; lienzo.hidden = true; for (const el of [portada, ...frases]) { el.style.opacity = el.style.pointerEvents = ''; } muestra(); };
try {
  escena = await montaEscena(lienzo, { intro, mando: historia, alRendirse: fija });
  // Con reloj y no con fotogramas: si el navegador frena la animación, la web aparece igual.
  if (intro) setTimeout(muestra, TIEMPOS.web);
  if (intro && !raiz.classList.contains('entrando')) escena.salta();
  // Las medidas se toman una vez y al cambiar el tamaño, no en cada fotograma.
  const ajusta = () => mide(escena.mide()); ajusta(); escena.guia(estado); new ResizeObserver(ajusta).observe(historia);
  // Al señalar una puerta se ilumina su mano.
  for (const p of document.querySelectorAll('[data-lado]')) {
    const lado = Number(p.dataset.lado);
    for (const t of ['pointerenter', 'focus']) p.addEventListener(t, () => escena.enfoca(lado));
    for (const t of ['pointerleave', 'blur']) p.addEventListener(t, () => escena.enfoca(0));
  }
} catch (error) { console.warn('Portada sin 3D:', error.message); fija(); }
