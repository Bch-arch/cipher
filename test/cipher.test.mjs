import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAMPOS, candado, leeHumana, manoRobot } from '../src/js/formas.js';
import { icono } from '../src/iconos.mjs';
import { generar, lista, politica, PLATAFORMAS } from '../src/cabeceras.js';
const { cabeceras, servicios } = JSON.parse(readFileSync('data/cabeceras.json', 'utf8'));

const bin = (f) => { const b = readFileSync(`src/formas/${f}.bin`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const sana = ({ datos, indices }, nombre) => {
  const n = datos.length / CAMPOS; assert.ok(Number.isInteger(n) && n > 1000 && n < 65536, `${nombre}: ${n} vértices`); assert.ok(datos.every(Number.isFinite), `${nombre}: hay números rotos`);
  assert.equal(indices.length % 3, 0); assert.ok(indices.every((i) => i < n), `${nombre}: un triángulo apunta fuera`); return n;
};
test('la mano humana, la mano robot y el candado son mallas completas', () => {
  sana(leeHumana(bin('humana')), 'mano humana'); sana(manoRobot(), 'mano robot'); sana(candado(), 'candado');
});
test('la luz calculada corresponde a las formas de ahora', () => {
  // Si falla, cambiaste una forma sin ejecutar "npm run esculpe"
  const luz = bin('luz'), vertices = [manoRobot(), candado()].reduce((s, m) => s + m.datos.length / CAMPOS, 0);
  assert.equal(luz.byteLength, 8 + vertices * 4);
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
test('cada control está en un solo encargo y el recuento cuadra', () => {
  const lee = (f) => JSON.parse(readFileSync(`data/${f}.json`, 'utf8')); const { temas } = lee('encargos'), prueba = lee('evidencia');
  const usados = temas.flatMap((t) => t.controles), todos = lee('controles').map((c) => c.id);
  assert.deepEqual([...usados].sort(), [...todos].sort());
  for (const t of temas) assert.ok(prueba.temas[t.id] > 0 && prueba.temas[t.id] <= prueba.repos.length, t.id);
});
test('los iconos que usan los datos existen', () => {
  const nombres = ['agentes', 'encargos', 'emergencia'].flatMap((f) => [...readFileSync(`data/${f}.json`, 'utf8').matchAll(/"icono": "(\w+)"/g)].map((m) => m[1]));
  assert.ok(nombres.length > 5); for (const n of nombres) assert.match(icono(n), /^<svg/); assert.throws(() => icono('no-existe'));
});
