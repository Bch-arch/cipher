// Pieza 3D de la cabecera. En Vibecoders y Avanzados el candado se cierra según tu progreso.
import { montaEscena } from './escena.js';
const lienzo = document.querySelector('[data-objeto]'), barra = document.querySelector('[data-progreso] progress'), ancho = matchMedia('(min-width: 62.01rem)');
async function monta() {
  if (!ancho.matches) return; ancho.removeEventListener('change', monta);
  try {
    const escena = await montaEscena(lienzo, { que: lienzo.dataset.objeto });
    const lleva = (ya) => { const p = barra ? barra.value / barra.max : 0; escena.lleva({ abre: 1 - p, Y: lienzo.dataset.objeto === 'robot' ? 0.5 : 0.5 + (1 - p) * 0.08, giro: lienzo.dataset.objeto === 'robot' ? 0.25 : -0.5 + p * 0.9 }, ya === true); };
    lleva(true); document.addEventListener('cipher:progreso', lleva);
  } catch (error) { console.warn('Cabecera sin 3D:', error.message); lienzo.hidden = true; }
}
ancho.addEventListener('change', monta); monta();
