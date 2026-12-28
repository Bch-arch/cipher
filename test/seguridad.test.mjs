// CIPHER enseña seguridad: estas pruebas impiden que un cambio la debilite sin que nadie se dé cuenta.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { extname } from 'node:path';
const lee = (f) => readFileSync(f, 'utf8'), arbol = (d) => readdirSync(d, { recursive: true, withFileTypes: true }).filter((x) => x.isFile()).map((x) => `${x.parentPath}/${x.name}`.replaceAll('\\', '/'));
const cab = Object.fromEntries(lee('dist/_headers').split('\n\n')[0].split('\n').slice(1).map((l) => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
const csp = Object.fromEntries(cab['Content-Security-Policy'].split('; ').map((d) => { const [k, ...v] = d.split(' '); return [k, v]; }));
const delRepo = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8' }).split('\0').filter((f) => f && existsSync(f));

test('la política de contenido lo cierra todo y abre solo lo justo', () => {
  assert.deepEqual(csp['default-src'], ["'none'"]);
  for (const d of ['script-src', 'worker-src', 'connect-src', 'img-src']) assert.deepEqual(csp[d], ["'self'"], d);
  for (const d of ['base-uri', 'form-action', 'frame-ancestors']) assert.deepEqual(csp[d], ["'none'"], d);
  assert.deepEqual(csp['require-trusted-types-for'], ["'script'"]); assert.deepEqual(csp['trusted-types'], ['cipher']);
  assert.doesNotMatch(cab['Content-Security-Policy'], /unsafe|\*|http:|data:|blob:/);
});
test('las demás cabeceras siguen puestas', () => {
  assert.ok(Number(cab['Strict-Transport-Security'].match(/max-age=(\d+)/)[1]) >= 31536000);
  assert.equal(cab['X-Content-Type-Options'], 'nosniff'); assert.equal(cab['X-Frame-Options'], 'DENY');
  assert.equal(cab['Cross-Origin-Opener-Policy'], 'same-origin'); assert.equal(cab['Cross-Origin-Resource-Policy'], 'same-origin');
  for (const p of ['camera', 'microphone', 'geolocation', 'payment', 'usb']) assert.match(cab['Permissions-Policy'], new RegExp(`${p}=\\(\\)`));
  for (const l of lee('dist/_headers').split('\n')) assert.ok(l.length < 2000, 'Cloudflare ignora las líneas de más de 2000 letras');
});
test('las páginas solo cargan lo permitido y sus enlaces son seguros', () => {
  for (const p of arbol('dist').filter((f) => f.endsWith('.html'))) {
    const t = lee(p);
    for (const [etiqueta] of t.matchAll(/<(?:script|img|iframe|link|source|video|audio|embed|object)\b[^>]*>/g)) {
      const u = etiqueta.match(/\s(?:src|href|data)="([^"]*)"/)?.[1] ?? ''; if (/rel="(canonical|preconnect)"/.test(etiqueta)) continue;
      if (/^[a-z]+:|^\/\//i.test(u)) assert.ok(/rel="stylesheet"/.test(etiqueta) && u.startsWith('https://fonts.googleapis.com/'), `${p}: carga ${u}`);
    }
    for (const [a, u] of t.matchAll(/<a\b[^>]*\shref="([^"]*)"[^>]*>/g)) {
      assert.ok(!/^\s*[a-z][a-z0-9+.-]*:/i.test(u) || u.startsWith('https://'), `${p}: enlace ${u}`);
      if (a.includes('target="_blank"')) assert.match(a, /rel="[^"]*noopener/, `${p}: ${u}`);
    }
  }
});
test('el código del navegador no convierte texto en HTML ni en programa', () => {
  for (const f of arbol('src/js')) assert.doesNotMatch(lee(f), /\.(inner|outer)HTML|insertAdjacentHTML|document\.write|\beval\(|new Function|srcdoc|createContextualFragment|DOMParser|setTimeout\(\s*['"`]/, f);
});
test('nada lleva texto invisible: aquí se copia y se pega en una IA', () => {
  const OCULTO = /[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF\u{E0000}-\u{E007F}]/u;
  for (const f of [...delRepo, ...arbol('dist')]) if (!['.bin', '.webp'].includes(extname(f))) assert.doesNotMatch(lee(f), OCULTO, f);
});
test('no se publica ni se guarda nada privado', () => {
  const sirve = new Set(['.html', '.css', '.js', '.json', '.svg', '.txt', '.xml', '.bin', '.webp']);
  for (const f of arbol('dist')) if (!f.startsWith('dist/proteger/plantillas/') && !/^dist\/_(headers|redirects)$/.test(f)) assert.ok(sirve.has(extname(f)), `${f}: tipo inesperado`);
  const CLAVE = /-----BEGIN [A-Z ]*PRIVATE KEY-----\s*[A-Za-z0-9+/]{20}|\bgh[pousr]_[A-Za-z0-9]{36}|\bgithub_pat_\w{50}|\bsk-(ant-|proj-)?[\w-]{32}|\bsk_live_\w{16}|\bAKIA[0-9A-Z]{16}\b|\bAIza[\w-]{35}/;
  for (const f of delRepo) { assert.doesNotMatch(f, /(^|\/)\.env(\.(?!example)|$)|\.(pem|key|p12|pfx)$/, f); assert.doesNotMatch(lee(f), CLAVE, `${f}: parece una clave`); }
});
test('GitHub Actions va fijado y con los permisos justos', () => {
  for (const f of arbol('.github/workflows')) {
    const t = lee(f); assert.match(t, /^permissions:\n {2}contents: read$/m, f); assert.doesNotMatch(t, /pull_request_target|write-all/, f);
    for (const [, u] of t.matchAll(/uses:\s*(\S+)/g)) assert.match(u, /@[0-9a-f]{40}$/, `${f}: ${u} sin fijar`);
    assert.equal(t.match(/actions\/checkout@/g)?.length, t.match(/persist-credentials: false/g)?.length, f);
    assert.doesNotMatch(t, /run:.*\$\{\{\s*github\.(event|head_ref)/, `${f}: texto de fuera dentro de un comando`);
  }
});
test('el aviso de fallos existe y no ha caducado', () => {
  const t = lee('dist/.well-known/security.txt'), dias = (new Date(t.match(/^Expires: (.+)$/m)[1]) - Date.now()) / 864e5;
  assert.match(t, /^Contact: https:\/\//m); assert.ok(existsSync('SECURITY.md'));
  assert.ok(dias > 30 && dias < 366, `Quedan ${Math.round(dias)} días: cambia avisoCaduca en data/sitio.json`);
});
