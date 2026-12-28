// Los cuadros responden: se inclinan, la luz sigue al cursor y al pulsar se hunden, con ratón o con el dedo.
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const pon = (el, v) => { for (const k in v) el.style.setProperty(k, v[k]); };
const sitio = (c, ev) => { const r = c.getBoundingClientRect(); return { r, x: ev.clientX - r.left, y: ev.clientY - r.top }; };
let grupo = null, activo = null, marco = 0, ultimo;
const suelta = (c) => c && pon(c, { '--rx': '0deg', '--ry': '0deg', '--luz': '0', '--dx': '0', '--dy': '0' });
function sigue() {
  marco = 0; const ev = ultimo, g = ev.target.closest?.('.cuadros, .mando'), c = ev.target.closest?.('.cuadro');
  if (g !== grupo) { grupo?.classList.remove('viva'); g?.classList.add('viva'); grupo = g; }
  if (c !== activo) { suelta(activo); activo = c; }
  if (!g) return;
  // El borde se enciende también en los cuadros vecinos.
  for (const v of g.querySelectorAll('.cuadro')) { const { x, y } = sitio(v, ev); pon(v, { '--x': `${x}px`, '--y': `${y}px` }); }
  if (c) { const { r, x, y } = sitio(c, ev), f = c.matches('a') ? 9 : 2.5; pon(c, { '--luz': '1', '--dx': `${x / r.width - 0.5}`, '--dy': `${y / r.height - 0.5}`, '--ry': `${(x / r.width - 0.5) * f}deg`, '--rx': `${(0.5 - y / r.height) * f}deg` }); }
}
const anota = (ev) => { ultimo = ev; marco ||= requestAnimationFrame(sigue); };
if (!quieto.matches) {
  addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse') anota(ev); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { suelta(activo); grupo?.classList.remove('viva'); activo = grupo = null; });
}
let pulsado = null;
const levanta = () => { pulsado?.classList.remove('pulsado'); if (ultimo?.pointerType !== 'mouse') { suelta(pulsado); grupo?.classList.remove('viva'); grupo = activo = null; } pulsado = null; };
addEventListener('pointerdown', (ev) => {
  const c = ev.target.closest?.('a.cuadro'); if (!c || ev.button) return;
  pulsado = c; c.classList.add('pulsado'); if (quieto.matches) return;
  ultimo = ev; sigue(); const g = document.createElement('span'); g.className = 'gota'; g.addEventListener('animationend', () => g.remove()); c.append(g);
}, { passive: true });
for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, levanta, { passive: true });
addEventListener('click', (ev) => { if (ev.pointerType === 'touch' && ev.target.closest('a.cuadro, button, input, summary')) navigator.vibrate?.(8); }, { passive: true });
