// Pieza 3D: el candado se cierra según tu progreso; el robot y el agujero negro esperan a que los gires.
import { montaEscena } from './escena.js';
const lienzo = document.querySelector('[data-objeto]'), barra = document.querySelector('.candado progress');
// Sin 3D, en su lugar queda la imagen fija de la misma pieza
const fija = () => { const f = document.createElement('div'), lleno = () => { f.classList.toggle('lleno', !!barra && barra.value >= barra.max); }; f.className = 'objeto fija'; f.dataset.objeto = lienzo.dataset.objeto; lienzo.replaceWith(f); lleno(); document.addEventListener('cipher:progreso', lleno); };
async function monta() {
  try {
    if (lienzo.dataset.objeto === 'hoyo') { const e = await montaEscena(lienzo, { que: 'hoyo', alRendirse: fija }); const pon = () => e.lleva({ X: innerWidth < 704 ? 0.5 : 0.56, radio: innerWidth < 704 ? 0.2 : 0.17 }, true); pon(); return addEventListener('resize', pon, { passive: true }); }
    const escena = await montaEscena(lienzo, { que: lienzo.dataset.objeto, alRendirse: fija });
    const lleva = (ya) => { const p = barra ? barra.value / barra.max : 0; escena.lleva({ abre: 1 - p, Y: lienzo.dataset.objeto === 'robot' ? 0.5 : 0.5 + (1 - p) * 0.08, giro: lienzo.dataset.objeto === 'robot' ? 0.25 : -0.5 + p * 0.9 }, ya === true); };
    lleva(true); let cerrados = document.querySelectorAll('.cerrado').length;
    document.addEventListener('cipher:progreso', () => { lleva(); const n = document.querySelectorAll('.cerrado').length; if (n > cerrados) escena.late(); cerrados = n; });
  } catch (error) { console.warn('Cabecera sin 3D:', error.message); fija(); }
}
monta();
