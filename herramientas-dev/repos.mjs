// Actualiza estrellas, licencia y actividad de cada repositorio. Uso: npm run repos
// GITHUB_TOKEN es opcional: sin él, GitHub limita las búsquedas y el script espera lo que GitHub le indique.
import { readFileSync, writeFileSync } from 'node:fs';
const lee = (f, k) => JSON.parse(readFileSync(`data/${f}.json`, 'utf8'))[k].map((r) => r.id);
const ids = [...new Set([...lee('repos', 'repos'), ...lee('agentes', 'agentes')])];
const token = process.env.GITHUB_TOKEN, LOTE = 8;
const headers = { accept: 'application/vnd.github+json', 'user-agent': 'cipher-repos', ...(token && { authorization: `Bearer ${token}` }) };
const hallados = new Map(); const archivados = [];
async function pide(url, intento = 1) {
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
  if (r.ok) return r.json();
  if ([403, 429].includes(r.status) && intento < 4) {
    const espera = Number(r.headers.get('retry-after')) || Number(r.headers.get('x-ratelimit-reset')) - Date.now() / 1000 + 1;
    if (espera > 0 && espera < 120) { console.log(`GitHub pide esperar ${Math.ceil(espera)} s`); await new Promise((ok) => setTimeout(ok, espera * 1000)); return pide(url, intento + 1); }
  }
  throw new Error(`GitHub respondió ${r.status}: ${(await r.json()).message}. No se ha cambiado nada.`);
}
for (let i = 0; i < ids.length; i += LOTE) {
  const q = ids.slice(i, i + LOTE).map((id) => `repo:${id}`).join(' ');
  for (const x of (await pide(`https://api.github.com/search/repositories?per_page=100&q=${encodeURIComponent(q)}`)).items) {
    const spdx = x.license?.spdx_id;
    hallados.set(x.full_name.toLowerCase(), { estrellas: x.stargazers_count, licencia: !x.license ? 'Sin indicar' : spdx === 'NOASSERTION' ? 'Otra' : spdx, actividad: x.pushed_at.slice(0, 10) });
    if (x.archived) archivados.push(x.full_name);
  }
}
const faltan = ids.filter((id) => !hallados.has(id.toLowerCase()));
if (archivados.length) console.log(`Archivados, conviene retirarlos: ${archivados.join(', ')}`);
if (faltan.length) { console.error(`No encontrados o renombrados: ${faltan.join(', ')}. No se ha cambiado nada.`); process.exit(1); }
writeFileSync('data/repos-metricas.json', `${JSON.stringify({ fecha: new Date().toISOString().slice(0, 10), repos: Object.fromEntries(ids.map((id) => [id, hallados.get(id.toLowerCase())])) }, null, 1)}\n`);
console.log(`${ids.length} repositorios actualizados`);
