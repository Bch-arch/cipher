// Comprueba todos los enlaces externos de data/. Uso: npm run enlaces
import { readFileSync, readdirSync } from 'node:fs';
const cs = (u) => u.startsWith('cs:') ? `https://cheatsheetseries.owasp.org/cheatsheets/${u.slice(3)}_Cheat_Sheet.html` : u;
const urls = new Map();
for (const f of readdirSync('data').filter((f) => f.endsWith('.json'))) {
  const visita = (v, k) => {
    if (typeof v === 'string') {
      if (/^cs:|^https:\/\/[^ ]+$/.test(v) && ['fuente', 'url'].includes(k)) urls.set(cs(v), f);
      if (f === 'riesgos.json' && k === 'slug') urls.set(`https://owasp.org/Top10/2025/${v}/`, f);
    } else if (v && typeof v === 'object') for (const [c, x] of Object.entries(v)) visita(x, c);
  };
  visita(JSON.parse(readFileSync(`data/${f}`, 'utf8')));
}
const cola = [...urls]; let rotos = 0; const dudosos = [];
const prueba = async ([url, f]) => {
  try {
    const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; cipher-enlaces)' } });
    if (r.status === 404 || r.status === 410) { rotos++; console.log('ROTO', r.status, url, f); }
    else if (!r.ok) dudosos.push(`${r.status} ${url}`);
    await r.body?.cancel();
  } catch (e) { dudosos.push(`${e.cause?.code ?? e.name} ${url}`); }
};
await Promise.all(Array.from({ length: 16 }, async () => { while (cola.length) await prueba(cola.pop()); }));
console.log(`${urls.size} enlaces, ${rotos} rotos, ${dudosos.length} sin confirmar (bloquean lectores automáticos o fallaron)`);
if (dudosos.length) console.log(dudosos.sort().join('\n'));
process.exitCode = rotos ? 1 : 0;
