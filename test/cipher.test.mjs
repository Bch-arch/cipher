import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAMPOS, candado, escena } from '../src/js/formas.js';
import { generar, lista, politica, PLATAFORMAS } from '../src/cabeceras.js';
const { cabeceras, servicios } = JSON.parse(readFileSync('data/cabeceras.json', 'utf8'));

test('las dos manos se calculan y sus índices quedan enfrentados', () => {
  const { datos, n } = escena(8, 0.42);
  assert.equal(datos.length, n * CAMPOS); assert.ok(datos.every(Number.isFinite));
  let izq = -99, der = 99;
  for (let i = 0; i < n; i++) { const x = datos[i * CAMPOS + 3]; if (datos[i * CAMPOS + 19] < 0) izq = Math.max(izq, x); else der = Math.min(der, x); }
  assert.ok(izq < der && der - izq < 1.2, `separación de ${der - izq}`);
});
test('el candado entero sale de los puntos de las manos', () => {
  const { datos, n, fino } = escena(12); let cuerpo = 0, arco = 0;
  for (let i = 0; i < n; i++) { const p = datos[i * CAMPOS + 22]; if (p === 0) cuerpo++; else if (p === 1) arco++; }
  assert.equal(cuerpo + arco, candado(fino).length); assert.ok(cuerpo > arco && arco > 0);
});
test('la política suma servicios sin perder lo básico', () => {
  const p = politica(servicios);
  assert.match(p, /script-src 'self' .*js\.stripe\.com/);
  assert.match(p, /frame-ancestors 'none'/);
  assert.doesNotMatch(p, /unsafe-inline|undefined/);
  assert.match(politica(), /frame-src 'none'/);
});
test('cada plataforma recibe todas las cabeceras', () => {
  for (const [id] of PLATAFORMAS) for (const cspActiva of [true, false]) {
    const pares = lista(cabeceras, { servicios, cspActiva });
    const texto = generar(id, pares);
    for (const [k, v] of pares) assert.ok(texto.includes(k) && texto.includes(v), `${id} ${k}`);
    if (id === 'vercel') JSON.parse(texto);
    if (id === 'next' || id === 'express') new Function(texto.replace('export default', 'return'));
  }
});
