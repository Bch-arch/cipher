import { montaEscena, TIEMPOS, acota, quieto } from './escena.js';
const raiz = document.documentElement, lienzo = document.querySelector('[data-manos]'), historia = document.querySelector('[data-historia]');
const muestra = () => { raiz.classList.remove('entrando'); for (const t of gestos) removeEventListener(t, salta, true); };
const gestos = ['keydown', 'pointerdown', 'wheel', 'touchmove'];
let escena;
function salta(ev) { if (ev.type === 'keydown' && ['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(ev.key)) return; escena?.salta(); muestra(); }
const intro = raiz.classList.contains('entrando');
if (intro) for (const t of gestos) addEventListener(t, salta, { capture: true, passive: true });
document.querySelector('[data-saltar]').addEventListener('click', salta);

// El scroll cuenta la historia: las manos se deshacen, forman un candado abierto y lo cierran.
const actos = [...document.querySelectorAll('.acto')], entre = (a, b, t) => a + (b - a) * t;
function estado() {
  const h = innerHeight, y = scrollY, [uno, dos] = actos.map((e) => e.offsetTop + e.offsetHeight / 2 - h / 2), estrecho = innerWidth < 992;
  let forma = acota((y - h * 0.1) / (uno * 0.82 - h * 0.1)), v = acota((y - uno) / (dos - uno));
  if (quieto.matches) { forma = forma > 0.6 ? 1 : 0; v = v > 0.5 ? 1 : 0; }
  const e = v * v * (3 - 2 * v);
  const abre = 1 - acota((v - 0.62) / 0.3) ** 2;
  return { forma, abre, giro: entre(-0.5, quieto.matches ? 0.45 : 2 * Math.PI + 0.45, e), X: estrecho ? 0.5 : entre(0.71, 0.29, e), Y: (estrecho ? 0.34 : 0.5) + abre * 0.03, alto: estrecho ? 0.4 : 0.66 };
}
try {
  escena = await montaEscena(lienzo, { intro, mando: historia });
  // Con reloj y no con fotogramas: si el navegador frena la animación, la web aparece igual.
  if (intro) setTimeout(muestra, TIEMPOS.web);
  if (intro && !raiz.classList.contains('entrando')) escena.salta();
  // El titular se va antes de que los puntos pasen por delante.
  const portada = document.querySelector('.portada'), sigue = (ya) => { const sobra = Math.max(0, portada.offsetHeight - innerHeight), o = 1 - acota(((scrollY - sobra) / innerHeight - 0.05) / 0.27); portada.style.opacity = o; portada.style.pointerEvents = o < 0.3 ? 'none' : ''; escena.lleva(estado(), ya === true); };
  sigue(true); for (const t of ['scroll', 'resize']) addEventListener(t, sigue, { passive: true });
  // Al señalar una puerta se ilumina su mano.
  for (const p of document.querySelectorAll('[data-lado]')) {
    const lado = Number(p.dataset.lado);
    for (const t of ['pointerenter', 'focus']) p.addEventListener(t, () => escena.enfoca(lado));
    for (const t of ['pointerleave', 'blur']) p.addEventListener(t, () => escena.enfoca(0));
  }
} catch (error) { console.warn('Portada sin 3D:', error.message); lienzo.hidden = true; muestra(); }
