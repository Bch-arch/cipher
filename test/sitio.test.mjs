import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';
const html = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? html(p) : p.endsWith('.html') ? [p] : []; });
const paginas = html('dist');
const ids = (f) => new Set([...readFileSync(f, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const revisa = (enlace, desde, dir) => {
  const [ruta, ancla] = enlace.split('?')[0].includes('#') ? enlace.replace(/\?[^#]*/, '').split('#') : [enlace.split('?')[0], enlace.split('#')[1]];
  let f = ruta ? (ruta.startsWith('/') ? join('dist', ruta) : join('dist', posix.join(dir, ruta))) : desde;
  if (f.endsWith('/') || f.endsWith('\\') || (existsSync(f) && statSync(f).isDirectory())) f = join(f, 'index.html');
  assert.ok(existsSync(f), `${desde}: ${enlace} no existe`);
  if (ancla && f.endsWith('.html')) assert.ok(ids(f).has(ancla), `${desde}: falta el ancla ${enlace}`);
};
test('ningún enlace interno está roto', () => {
  for (const p of paginas) {
    const dir = p.replaceAll('\\', '/').replace(/^dist\/?/, '').replace(/[^/]*$/, '');
    for (const [, h] of readFileSync(p, 'utf8').matchAll(/\s(?:href|src)="([^"]+)"/g)) if (!/^https?:/.test(h)) revisa(h.replaceAll('&amp;', '&'), p, dir);
  }
  for (const [, , , u] of JSON.parse(readFileSync('dist/api/v1/indice.json', 'utf8'))) revisa(u, 'indice', '');
});
test('ids únicos y ningún script ni estilo en línea (lo exige nuestra CSP)', () => {
  for (const p of paginas) {
    const t = readFileSync(p, 'utf8'), l = [...t.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(l).size, l.length, `${p}: id repetido`);
    assert.doesNotMatch(t.replace(/<pre[\s\S]*?<\/pre>/g, ''), /<style|\sstyle="|\son\w+="|<script(?![^>]*src=)|undefined|\[object/, p);
  }
});
test('ninguna redirección general tapa a otra concreta', () => {
  const reglas = readFileSync('dist/_redirects', 'utf8').trim().split('\n').map((l) => l.split(' '));
  for (const [de] of reglas.filter(([d]) => d.endsWith('*'))) for (const [otra] of reglas) if (otra !== de) assert.ok(!otra.startsWith(de.slice(0, -1)), `${de} tapa a ${otra}`);
});
