import { $, $$, avisa, copia, pide } from './app.js';
// Las marcas se guardan solo en este navegador. La clave es la de la versión anterior: nadie pierde lo hecho.
const caja = $('[data-progreso]'), clave = `cipher:${caja.dataset.progreso}`, temas = $$('dialog.tema', caja).map((h) => ({ h, casillas: $$('input[type=checkbox]', h), cuadro: $(`a.cuadro[href="#${h.id}"]`, caja) }));
const casillas = temas.flatMap((t) => t.casillas);
let hechas = new Set();
const lee = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch { return []; } };
const guarda = () => { try { localStorage.setItem(clave, JSON.stringify([...hechas])); } catch { /* sin almacenamiento: funciona igual, sin recordar */ } };
hechas = new Set(lee(clave));
const VIEJOS = { 'base-abierta': ['seguridad-por-fila'], 'clave-visible': ['secretos-fuera'], 'env-en-github': ['buscar-secretos'], 'datos-ajenos': ['dueno-del-dato'], 'admin-escondido': ['permisos-servidor', 'campos-permitidos'], 'precio-del-navegador': ['pagos-firma'], 'sin-limites': ['ia-gasto', 'limite-intentos'], 'archivos-abiertos': ['subidas-seguras'], 'paquetes-inventados': ['revisar-codigo-ia', 'espera-versiones'], 'sin-copias': ['copias-probadas'] };
const antiguas = lee('cipher:vibecoders');
if (antiguas.length) { for (const f of antiguas) for (const c of VIEJOS[f] ?? []) hechas.add(c); guarda(); try { localStorage.removeItem('cipher:vibecoders'); } catch { /* ídem */ } }
function pinta() {
  let cerrados = 0;
  for (const { h, casillas: l, cuadro } of temas) {
    for (const c of l) c.checked = hechas.has(c.value);
    const n = l.filter((c) => c.checked).length, todo = n === l.length, anillo = $('.anillo', cuadro); cerrados += todo;
    anillo.style.setProperty('--p', n / l.length); $('b', anillo).textContent = `${n}/${l.length}`; cuadro.classList.toggle('cerrado', todo); $('[data-todos]', h).textContent = todo ? 'Quitar marcas' : 'Marcar todo';
  }
  $('[data-hechos]', caja).textContent = cerrados; $('.candado progress', caja).value = casillas.filter((c) => c.checked).length;
  document.dispatchEvent(new Event('cipher:progreso'));
}
function marca(l, si) { const antes = $$('.cerrado', caja).length; for (const c of l) si ? hechas.add(c.value) : hechas.delete(c.value); guarda(); pinta(); const ahora = $$('.cerrado', caja).length; if (ahora > antes) avisa(ahora === temas.length ? 'Todo cerrado. Repásalo cuando cambies algo importante.' : `Tema cerrado. Llevas ${ahora} de ${temas.length}.`); }
caja.addEventListener('change', (ev) => { if (casillas.includes(ev.target)) marca([ev.target], ev.target.checked); });
for (const t of temas) $('[data-todos]', t.h).addEventListener('click', () => marca(t.casillas, !t.casillas.every((c) => c.checked)));
pinta();
addEventListener('storage', (ev) => { if (ev.key === clave || ev.key === null) { hechas = new Set(lee(clave)); pinta(); } }); // otra pestaña

// Se pide al abrir la página: Safari solo deja copiar si la lista ya está cuando pulsas.
let datos;
const lista = async () => { try { return [...(await (datos ??= pide('controles'))).controles].sort((a, b) => a.nivel - b.nivel); } catch (error) { datos = undefined; throw error; } };
lista().catch(() => {});
const falla = () => avisa('No se pudo cargar la lista. Revisa tu conexión y prueba otra vez.');
$('[data-pendientes]').addEventListener('click', async (ev) => {
  const b = ev.currentTarget;
  try {
    const l = (await lista()).filter((c) => !hechas.has(c.id));
    if (!l.length) return avisa('No queda nada pendiente.');
    await copia(`Revisa la seguridad de este proyecto. Mira el código de verdad y descarta lo que no aplique. Para cada punto dime si cumple, falta o no se puede comprobar, con archivo y línea. Propón los arreglos por orden de riesgo y espera mi sí antes de cambiar nada.\n\n${l.map((c) => `- ${c.titulo}. ${c.como} Fuente: ${c.fuente}`).join('\n')}`, `Copiado: faltan ${l.length} controles`, b);
  } catch { falla(); }
});
$('[data-md]').addEventListener('click', async () => {
  try {
    const l = await lista(), areas = [...new Set(l.map((c) => c.area))];
    const t = `# Controles de seguridad\n\n${areas.map((a) => `## ${a}\n\n${l.filter((c) => c.area === a).map((c) => `- [${hechas.has(c.id) ? 'x' : ' '}] **${c.titulo}.** ${c.como} ([fuente](${c.fuente}))`).join('\n')}`).join('\n\n')}\n`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/markdown' })); a.download = 'controles-de-seguridad.md'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  } catch { falla(); }
});
$('[data-borra]').addEventListener('click', () => { if (hechas.size && confirm('Se borrarán todas tus marcas. ¿Seguro?')) { hechas.clear(); guarda(); pinta(); } });
