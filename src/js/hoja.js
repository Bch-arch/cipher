// Al elegir un cuadro, el propio cuadro crece y se convierte en la hoja con su contenido.
import { $, $$ } from './app.js';
const quieto = matchMedia('(prefers-reduced-motion: reduce)'), hojas = $$('dialog.hoja');
// Se pone aquí y no en el HTML: sin JavaScript las hojas están a la vista y el navegador saltaría a la primera.
hojas.forEach((h) => { h.querySelector('h2').autofocus = true; });
const cuadroDe = (h) => h && $(`a.cuadro[href="#${CSS.escape(h.id)}"]`), nombra = (el, n) => { if (el) el.style.viewTransitionName = n; };
let abierta = null, viaje = null;
function anima(desde, hasta, cambio, tipo) {
  viaje?.skipTransition();
  if (quieto.matches || !document.startViewTransition || document.hidden) return cambio();
  const limpia = () => { nombra(desde, ''); nombra(hasta, ''); };
  nombra(desde, 'hoja');
  const pasos = () => { nombra(desde, ''); cambio(); nombra(hasta, 'hoja'); };
  let v; try { v = document.startViewTransition({ update: pasos, types: tipo ? [tipo] : [] }); } catch { v = document.startViewTransition(pasos); }
  viaje = v; v.ready.catch(() => {}); v.finished.finally(() => { limpia(); if (viaje === v) viaje = null; });
}
// Al abrir, la página retrocede desde el centro de lo que se ve.
const centra = () => { const m = $('main'); m.style.transformOrigin = `50% ${scrollY + innerHeight / 2 - m.offsetTop}px`; };
const ala = (h) => cuadroDe(h)?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
function va(h) { // h: la hoja que debe quedar abierta, o null
  if (h === abierta) return; const antes = abierta; abierta = h;
  if (!antes) anima(cuadroDe(h), h, () => { centra(); h.showModal(); h.scrollTop = 0; });
  else if (!h) anima(antes, cuadroDe(antes), () => { antes.close(); ala(antes); cuadroDe(antes)?.focus({ preventScroll: true }); });
  else anima(antes, h, () => { antes.close(); ala(h); h.showModal(); h.scrollTop = 0; }, hojas.indexOf(h) > hojas.indexOf(antes) ? 'adelante' : 'atras');
}
const cierra = () => { if (history.state?.hoja) history.back(); else { history.replaceState(null, '', location.pathname + location.search); va(null); } };
// La dirección manda: así el botón Atrás del teléfono cierra la hoja y cada cuadro tiene su enlace.
function lee() {
  let id; try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
  const el = id ? document.getElementById(id) ?? $(`[data-alias~="${CSS.escape(id)}"]`) : null, h = el?.closest('dialog.hoja') ?? null;
  va(h); if (h && el !== h) setTimeout(() => { if (el.tagName === 'DETAILS') { el.open = true; el.classList.add('senalado'); } el.scrollIntoView({ block: 'center' }); }, 350);
}
document.addEventListener('click', (ev) => {
  const a = ev.target.closest('a[href*="#"]'); if (!a || ev.ctrlKey || ev.metaKey || ev.shiftKey || a.pathname !== location.pathname || a.host !== location.host) return;
  const el = document.getElementById(decodeURIComponent(a.hash.slice(1))); if (!el?.closest('dialog.hoja')) return;
  ev.preventDefault(); history.pushState({ hoja: true }, '', a.hash); lee();
});
for (const h of hojas) {
  h.addEventListener('cancel', (ev) => { ev.preventDefault(); cierra(); });
  h.addEventListener('close', () => { if (abierta === h) { abierta = null; if (location.hash) history.replaceState(null, '', location.pathname + location.search); } });
  h.addEventListener('click', (ev) => {
    if (ev.target === h) { const r = h.getBoundingClientRect(); if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) cierra(); return; }
    if (ev.target.closest('[data-cierra]')) return cierra();
    const p = ev.target.closest('[data-paso]'); if (p) pasa(Number(p.dataset.paso));
  });
  h.addEventListener('keydown', (ev) => { if (!ev.target.closest('pre, input') && ['ArrowRight', 'ArrowLeft'].includes(ev.key)) pasa(ev.key === 'ArrowRight' ? 1 : -1); });
  if (hojas.length < 2) for (const b of $$('[data-paso]', h)) b.hidden = true;
  // En el teléfono se cierra arrastrando la parte de arriba hacia abajo.
  const tapa = $('.tapa', h); let y0 = null, t0 = 0;
  tapa.addEventListener('pointerdown', (ev) => { if (ev.pointerType === 'mouse' || ev.target.closest('button')) return; y0 = ev.clientY; t0 = ev.timeStamp; tapa.setPointerCapture(ev.pointerId); h.style.transition = 'none'; });
  tapa.addEventListener('pointermove', (ev) => { if (y0 !== null) h.style.translate = `0 ${Math.max(0, ev.clientY - y0)}px`; });
  const deja = (ev) => { if (y0 === null) return; const d = ev.clientY - y0, rapido = d / Math.max(ev.timeStamp - t0, 1) > 0.6; y0 = null; h.style.transition = 'translate .35s cubic-bezier(.05,.7,.1,1)'; h.style.translate = ''; if (ev.type === 'pointerup' && (d > 120 || (rapido && d > 30))) cierra(); };
  tapa.addEventListener('pointerup', deja); tapa.addEventListener('pointercancel', deja);
}
function pasa(n) { const h = hojas[(hojas.indexOf(abierta) + n + hojas.length) % hojas.length]; history.replaceState(history.state, '', `#${h.id}`); va(h); }
addEventListener('popstate', lee); addEventListener('hashchange', lee); lee();
