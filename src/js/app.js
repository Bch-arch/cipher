import './suave.js';
import './espacio.js';
import './toque.js';
import './letras.js';
export const raiz = document.documentElement.dataset.raiz;
export const $ = (s, en = document) => en.querySelector(s);
export const $$ = (s, en = document) => [...en.querySelectorAll(s)];
export const llana = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

let reloj;
export function avisa(texto) {
  const a = $('[data-aviso]'), hoja = $('dialog[open]');
  (hoja ?? document.body).append(a); // dentro de la hoja abierta, o quedaría tapado
  a.textContent = ''; requestAnimationFrame(() => { a.textContent = texto; }); clearTimeout(reloj); reloj = setTimeout(() => { a.textContent = ''; }, 2600);
}
export async function copia(texto, hecho = 'Copiado. Pégalo en tu IA.', boton) {
  try { await navigator.clipboard.writeText(texto); } catch { return avisa('El navegador no deja copiar. Selecciona el texto y usa Ctrl C.'); }
  avisa(hecho); const t = boton && $('span', boton); if (!t) return;
  boton.dataset.antes ??= t.textContent; boton.classList.add('hecho'); t.textContent = 'Copiado';
  clearTimeout(boton.reloj); boton.reloj = setTimeout(() => { boton.classList.remove('hecho'); t.textContent = boton.dataset.antes; }, 2000);
}
export const pide = (n) => fetch(`${raiz}api/v1/${n}.json?v=${document.documentElement.dataset.v}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });

/* Buscador: el índice se pide una sola vez, al empezar a escribir */
let indice;
async function busca(q) {
  indice ??= pide('indice').then((d) => d.map(([t, tipo, d, u, x]) => ({ t, tipo, d, u, lt: llana(t), l: llana(`${t} ${tipo} ${d} ${x}`) })));
  const palabras = llana(q).split(/\s+/).filter(Boolean);
  return (await indice).filter((i) => palabras.every((p) => i.l.includes(p)))
    .map((i) => ({ ...i, peso: palabras.reduce((s, p) => s + (i.lt.includes(p) ? 2 : 0) + (i.lt.startsWith(p) ? 1 : 0), 0) }))
    .sort((a, b) => b.peso - a.peso);
}
export function conecta(entrada, caja, maximo) {
  let turno = 0;
  entrada.addEventListener('input', async () => {
    const q = entrada.value.trim(), mio = ++turno;
    if (q.length < 2) return caja.replaceChildren();
    let r;
    try { r = await busca(q); } catch { indice = undefined; r = null; }
    if (mio !== turno) return;
    if (!r?.length) { const p = document.createElement('p'); p.textContent = r ? `Nada sobre “${q}”. Prueba con una palabra más general, como “sesión” o “claves”.` : 'No se pudo cargar el buscador. Revisa tu conexión y vuelve a escribir.'; return caja.replaceChildren(p); }
    caja.replaceChildren(...r.slice(0, maximo).map((i) => {
      const a = document.createElement('a'); a.href = raiz + i.u;
      const t = document.createElement('strong'), s = document.createElement('small'), p = document.createElement('p');
      t.textContent = i.t; s.textContent = i.tipo; p.textContent = i.d; a.append(t, s, p); return a;
    }));
  });
  const mueve = (ev) => {
    if (!['ArrowDown', 'ArrowUp'].includes(ev.key)) return;
    const l = $$('a', caja), i = l.indexOf(document.activeElement);
    if (!l.length) return;
    ev.preventDefault(); const j = i + (ev.key === 'ArrowDown' ? 1 : -1);
    (j < 0 ? entrada : l[Math.min(j, l.length - 1)]).focus();
  };
  entrada.addEventListener('keydown', mueve); caja.addEventListener('keydown', mueve);
}

const dialogo = $('#buscador'), q = $('#q');
conecta(q, $('[data-resultados]', dialogo), 12);
q.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); $('a', dialogo)?.click(); } });
dialogo.addEventListener('click', (ev) => { if (ev.target === dialogo || ev.target.closest('a')) dialogo.close(); });
dialogo.addEventListener('close', () => { if (document.activeElement === document.body) boton.focus(); });
const abre = () => { menu(false); dialogo.showModal(); q.select(); };
$$('[data-abre="buscador"]').forEach((b) => b.addEventListener('click', abre));

const boton = $('[data-menu]');
function menu(si) { document.body.classList.toggle('menu-abierto', si); boton.setAttribute('aria-expanded', si); boton.textContent = si ? 'Cerrar' : 'Menú'; }
boton.addEventListener('click', () => menu(boton.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', (ev) => {
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); if (!dialogo.open) abre(); }
  if (ev.key === 'Escape' && document.body.classList.contains('menu-abierto')) { menu(false); boton.focus(); }
});

document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-copia]'); if (!b) return;
  const de = b.dataset.copia, texto = de ? document.getElementById(de).content.textContent : $('pre', b.closest('.codigo')).textContent;
  copia(texto, de === 'reglas' ? 'Copiado. Guárdalo en tu proyecto.' : b.closest('.codigo:not(.encargo)') ? 'Copiado' : undefined, b);
});
