// Scroll suave para la rueda. El teclado, la barra, el dedo y los lectores de pantalla siguen usando el scroll del navegador.
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
let meta = null, y = 0, marco = 0, antes = 0;
const tope = () => document.documentElement.scrollHeight - innerHeight;
const para = () => { cancelAnimationFrame(marco); marco = 0; meta = null; };
// Si lo que hay bajo el cursor puede moverse por sí mismo (código, buscador, menú), manda eso.
const propio = (el, baja) => { for (; el && el !== document.body; el = el.parentElement) if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY) && (baja > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0)) return true; return false; };
function paso(ms) {
  const dt = Math.min(ms - antes, 50); antes = ms; y += (meta - y) * (1 - Math.exp(-dt / 120));
  if (Math.abs(meta - y) < 0.4) { y = meta; scrollTo({ top: y, behavior: 'instant' }); return para(); }
  scrollTo({ top: y, behavior: 'instant' }); marco = requestAnimationFrame(paso);
}
addEventListener('wheel', (ev) => {
  if (ev.ctrlKey || ev.shiftKey || ev.defaultPrevented || quieto.matches || Math.abs(ev.deltaX) > Math.abs(ev.deltaY) || document.querySelector('dialog[open], .menu-abierto') || document.documentElement.classList.contains('entrando') || propio(ev.target, ev.deltaY)) return;
  ev.preventDefault();
  if (meta === null) { y = scrollY; meta = y; }
  meta = Math.min(Math.max(meta + ev.deltaY * [1, 34, innerHeight * 0.9][ev.deltaMode], 0), tope());
  if (!marco) { antes = performance.now(); marco = requestAnimationFrame(paso); }
}, { passive: false });
for (const t of ['keydown', 'pointerdown', 'touchstart', 'hashchange']) addEventListener(t, para, { passive: true });
