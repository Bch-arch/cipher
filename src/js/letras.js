// Los títulos llegan cifrados y se descifran letra a letra. Los lectores de pantalla reciben siempre el texto normal.
const quieto = matchMedia('(prefers-reduced-motion: reduce)'), SIGNOS = '#%&/<>*+=?{}[]01AXE$';
const azar = () => SIGNOS[Math.floor(Math.random() * SIGNOS.length)];
const caja = (clase) => { const s = document.createElement('span'); s.className = clase; return s; };
function parte(el) {
  const texto = el.textContent, dibujo = caja('dibujo'), lee = caja('oculto'), letras = [];
  dibujo.setAttribute('aria-hidden', 'true'); lee.textContent = texto;
  texto.split(' ').forEach((p, i) => {
    if (i) dibujo.append(' '); const palabra = caja('palabra');
    for (const l of p) { const s = caja('letra apagada'); s.textContent = l; s.dataset.s = azar(); palabra.append(s); letras.push(s); }
    dibujo.append(palabra);
  });
  el.replaceChildren(lee, dibujo); return { texto, letras };
}
export function descifra(el) {
  el.classList.add('leida'); if (quieto.matches || el.children.length) return;
  const { texto, letras } = parte(el), t0 = performance.now(), dura = Math.min(280 + letras.length * 24, 900);
  let cambio = 0;
  const paso = (ms) => {
    const t = ms - t0, baraja = ms - cambio > 45; if (baraja) cambio = ms;
    letras.forEach((l, i) => { const fin = (i / letras.length) * dura + 220; if (t >= fin) l.className = 'letra'; else if (t >= fin - 260) { l.className = 'letra cifrada'; if (baraja) l.dataset.s = azar(); } });
    if (t < dura + 240) requestAnimationFrame(paso); else el.textContent = texto;
  };
  requestAnimationFrame(paso);
}
const alVer = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { alVer.unobserve(x.target); descifra(x.target); } }, { rootMargin: '0px 0px -8% 0px' });
for (const el of document.querySelectorAll('[data-letras]')) alVer.observe(el);

/* Frases de la portada: el scroll las va descifrando, hacia delante y hacia atrás */
const frases = quieto.matches ? [] : [...document.querySelectorAll('[data-cifrado]')].map((el) => ({ el, acto: el.closest('.acto'), ...parte(el), hechas: 0, meta: 0 }));
let marco = 0, antes = 0;
function mide() { for (const f of frases) { const y = f.acto.getBoundingClientRect().top / innerHeight; f.meta = Math.min(Math.max((0.8 - y) / 0.85, 0), 1) * (f.letras.length + 4); } marco ||= requestAnimationFrame(avanza); }
function avanza(ms) {
  const dt = Math.min(ms - (antes || ms - 16), 50); let sigue = false; antes = ms;
  for (const f of frases) {
    f.hechas += (f.meta - f.hechas) * (1 - Math.exp(-dt / 90)); if (Math.abs(f.meta - f.hechas) < 0.05) f.hechas = f.meta; else sigue = true;
    f.letras.forEach((l, i) => { const c = i < f.hechas - 4 ? 'letra' : i < f.hechas ? 'letra cifrada' : 'letra apagada'; if (l.className !== c) { l.className = c; } if (c === 'letra cifrada' && Math.random() < 0.14) l.dataset.s = azar(); });
  }
  marco = sigue ? requestAnimationFrame(avanza) : 0; if (!sigue) antes = 0;
}
if (frases.length) { mide(); for (const t of ['scroll', 'resize']) addEventListener(t, mide, { passive: true }); }
