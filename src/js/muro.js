// La prueba: cada placa de acero es un repositorio leído. Al elegir un tema se encienden las que lo mencionan.
import { $, $$, avisa, pide } from './app.js';
const mapa = $('[data-mapa]'), lienzo = $('[data-muro]'), rotulo = $('[data-nombre]'), botones = $$('[data-tema]', mapa), quieto = matchMedia('(prefers-reduced-motion: reduce)');
const c = lienzo.getContext('2d'), miles = (n) => n < 1000 ? n : `${(n / 1000).toLocaleString('es', { maximumFractionDigits: n < 10000 ? 1 : 0 })} mil`;
// Dos placas ya pintadas, fría y al rojo: en cada fotograma solo se mezclan
const placa = (lado, tonos, canto, halo) => {
  const o = document.createElement('canvas'), m = lado * 0.5; o.width = o.height = Math.ceil(lado * 2); const p = o.getContext('2d'), caja = (d, r) => { p.beginPath(); if (p.roundRect) p.roundRect(m + d, m + d, lado - 2 * d, lado - 2 * d, r); else p.rect(m + d, m + d, lado - 2 * d, lado - 2 * d); };
  if (halo) { const g = p.createRadialGradient(lado, lado, lado * 0.2, lado, lado, lado); g.addColorStop(0, halo); g.addColorStop(1, 'rgb(224 130 50 / 0)'); p.fillStyle = g; p.fillRect(0, 0, o.width, o.height); }
  const g = p.createLinearGradient(m, m, m + lado * 0.7, m + lado); tonos.forEach((t, i) => g.addColorStop(i / (tonos.length - 1), t)); caja(lado * 0.09, lado * 0.16); p.fillStyle = g; p.fill();
  const b = p.createLinearGradient(0, m, 0, m + lado); b.addColorStop(0, canto); b.addColorStop(0.5, 'rgb(255 255 255 / .04)'); b.addColorStop(1, 'rgb(0 0 0 / .5)'); caja(lado * 0.115, lado * 0.14); p.strokeStyle = b; p.lineWidth = Math.max(1, lado * 0.05); p.stroke(); return o;
};
let fria, viva;
let repos = [], celda = 20, cols = 1, tema = -1, señalado = -1, fijo = -1, desde = 0, marco = 0, visible = false, luz, meta, retraso; const dedo = { x: -999, y: -999 };
function mide() {
  const ancho = lienzo.clientWidth, px = Math.min(devicePixelRatio || 1, 2); if (!ancho || !repos.length) return;
  cols = Math.max(18, Math.min(22, Math.floor(ancho / (ancho < 480 ? 17 : 24)))); celda = ancho / (cols + 0.7); const alto = (Math.ceil(repos.length / cols) + 0.7) * celda;
  lienzo.style.height = `${alto}px`; lienzo.width = Math.round(ancho * px); lienzo.height = Math.round(alto * px); c.setTransform(px, 0, 0, px, 0, 0);
  fria = placa(celda * px, ['#4b4740', '#2c2925', '#1a1816'], 'rgb(255 255 255 / .3)'); viva = placa(celda * px, ['#f7cd8e', '#d09247', '#80471a'], 'rgb(255 244 222 / .8)', 'rgb(224 130 50 / .3)'); mueve();
}
const centro = (i) => [(i % cols + 0.85) * celda, (Math.floor(i / cols) + 0.85) * celda]; // con sitio alrededor para el resplandor
function pinta(ms) {
  marco = 0; if (!visible) return; let vivo = false; c.clearRect(0, 0, lienzo.width, lienzo.height);
  for (let i = 0; i < repos.length; i++) {
    const [x, y] = centro(i), listo = quieto.matches || ms - desde > retraso[i];
    if (listo && Math.abs(meta[i] - luz[i]) > 0.01) luz[i] += (meta[i] - luz[i]) * (quieto.matches ? 1 : 0.16); if (Math.abs(meta[i] - luz[i]) > 0.01) vivo = true;
    const cerca = Math.max(0, 1 - Math.hypot(x - dedo.x, y - dedo.y) / (celda * 3.2)), k = Math.max(luz[i], cerca * cerca * 0.45), activo = i === señalado || (señalado < 0 && i === fijo);
    const lado = celda * (activo ? 2.5 : 1.86 + 0.44 * cerca * cerca), pon = (o, a) => { c.globalAlpha = a; c.drawImage(o, x - lado / 2, y - lado / 2 - cerca * cerca * celda * 0.12, lado, lado); };
    if (k < 0.99) pon(fria, 1); if (activo || k > 0.01) pon(viva, activo ? 1 : k); c.globalAlpha = 1;
  }
  if (vivo) mueve();
}
const mueve = () => { marco ||= requestAnimationFrame(pinta); };
function rotula() {
  const i = señalado >= 0 ? señalado : fijo;
  if (i < 0) { rotulo.textContent = tema < 0 ? 'Cada placa es un repositorio.' : `${meta.reduce((s, x) => s + x, 0)} de ${repos.length} hablan de ${botones[tema].querySelector('span').textContent.toLowerCase()}.`; return; }
  const [id, est] = repos[i], a = document.createElement('a'); a.href = `https://github.com/${id}`; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = id; rotulo.replaceChildren(a, `, ${miles(est)} estrellas`);
}
function elige(n) {
  tema = tema === n ? -1 : n; fijo = -1; botones.forEach((b, i) => b.setAttribute('aria-pressed', i === tema)); desde = performance.now();
  const o = Math.floor(Math.random() * repos.length), [ox, oy] = centro(o); // la luz se propaga desde una placa al azar
  repos.forEach((r, i) => { const [x, y] = centro(i); meta[i] = tema >= 0 && r[2].includes(tema) ? 1 : 0; retraso[i] = Math.hypot(x - ox, y - oy) * 0.9; }); rotula(); mueve();
}
const apunta = (ev) => { const r = lienzo.getBoundingClientRect(); dedo.x = ev.clientX - r.left; dedo.y = ev.clientY - r.top; const f = Math.floor(dedo.y / celda - 0.35), k = Math.floor(dedo.x / celda - 0.35), i = f * cols + k, v = k >= 0 && k < cols && f >= 0 && i < repos.length ? i : -1; if (v !== señalado) { señalado = v; rotula(); } mueve(); };
const suelta = () => { if (señalado >= 0) fijo = señalado; señalado = -1; dedo.x = dedo.y = -999; rotula(); mueve(); };
lienzo.addEventListener('pointermove', apunta); lienzo.addEventListener('pointerdown', apunta);
for (const t of ['pointerleave', 'pointercancel']) lienzo.addEventListener(t, suelta);
botones.forEach((b, i) => b.addEventListener('click', () => { if (repos.length) elige(i); }));
let pedido = false;
new IntersectionObserver(async ([x]) => {
  visible = x.isIntersecting; if (!visible) return; mueve(); if (pedido) return; pedido = true;
  try { ({ repos } = await pide('evidencia')); luz = new Float32Array(repos.length); meta = new Float32Array(repos.length); retraso = new Float32Array(repos.length); mide(); elige(3); new ResizeObserver(mide).observe(lienzo.parentElement); }
  catch { pedido = false; avisa('No se pudo cargar el mapa. Revisa tu conexión.'); }
}, { rootMargin: '300px' }).observe(mapa);
