import { $, $$, avisa, copia, pide, raiz } from './app.js';
// Un mismo módulo para Vibecoders y Avanzados: marcas guardadas solo en este navegador.
const caja = $('[data-progreso]'), clave = `cipher:${caja.dataset.progreso}`, casillas = $$('input[type=checkbox]', caja);
let hechas = new Set();
const recuerda = () => { try { hechas = new Set(JSON.parse(localStorage.getItem(clave)) ?? []); } catch { /* sin almacenamiento: funciona igual, sin recordar */ } };
recuerda();
const guarda = () => { try { localStorage.setItem(clave, JSON.stringify([...hechas])); } catch { /* ídem */ } };
function pinta() {
  for (const c of casillas) c.checked = hechas.has(c.value);
  const n = casillas.filter((c) => c.checked).length;
  $('[data-hechos]', caja).textContent = n; $('progress', caja).value = n; document.dispatchEvent(new Event('cipher:progreso'));
  for (const s of $$('[data-area]', caja)) {
    const l = $$('input', s), h = l.filter((c) => c.checked).length, cuenta = $(`[data-cuenta="${s.dataset.area}"]`);
    cuenta.textContent = `${h}/${l.length}`; $(`[data-barra="${s.dataset.area}"]`).value = h; cuenta.closest('li').classList.toggle('completa', h === l.length);
  }
}
caja.addEventListener('change', (ev) => {
  if (!casillas.includes(ev.target)) return;
  ev.target.checked ? hechas.add(ev.target.value) : hechas.delete(ev.target.value); guarda(); pinta();
  if (ev.target.checked && casillas.every((c) => c.checked)) avisa('Todo hecho. Vuelve a revisarlo cuando cambies algo importante.');
});
pinta();
addEventListener('storage', (ev) => { if (ev.key === clave || ev.key === null) { recuerda(); pinta(); } }); // otra pestaña

// Se pide al abrir la página: Safari solo deja copiar si la lista ya está cuando pulsas.
let datos;
const lista = async () => { try { return [...(await (datos ??= pide('controles'))).controles].sort((a, b) => a.nivel - b.nivel); } catch (error) { datos = undefined; throw error; } };
if ($('[data-pendientes]')) lista().catch(() => {});
const falla = () => avisa('No se pudo cargar la lista. Revisa tu conexión y prueba otra vez.');
$('[data-pendientes]')?.addEventListener('click', async () => {
  try {
    const l = (await lista()).filter((c) => !hechas.has(c.id));
    if (!l.length) return avisa('No queda nada pendiente.');
    await copia(`Actúa como revisor de seguridad de este proyecto. Mira el código y descarta lo que no aplique. Para cada control dime si cumple, falta o no se puede comprobar, con archivo y línea. Propón los arreglos por orden de riesgo y espera mi visto bueno antes de cambiar nada.\n\n${l.map((c) => `- [nivel ${c.nivel}, ${c.area}] ${c.titulo}. ${c.como} Fuente: ${c.fuente}`).join('\n')}`, `Copiado: ${l.length} controles pendientes`);
  } catch { falla(); }
});
$('[data-md]')?.addEventListener('click', async () => {
  try {
    const l = await lista(), areas = [...new Set(l.map((c) => c.area))];
    const t = `# Controles de seguridad\n\n${areas.map((a) => `## ${a}\n\n${l.filter((c) => c.area === a).map((c) => `- [${hechas.has(c.id) ? 'x' : ' '}] **${c.titulo}.** ${c.como} ([fuente](${c.fuente}))`).join('\n')}`).join('\n\n')}\n`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/markdown' })); a.download = 'controles-de-seguridad.md'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  } catch { falla(); }
});
$('[data-borra]')?.addEventListener('click', () => { if (hechas.size && confirm('Se borrarán todas tus marcas de esta página. ¿Seguro?')) { hechas.clear(); guarda(); pinta(); } });
