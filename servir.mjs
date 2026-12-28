// Sirve dist/ en local con las mismas cabeceras que en producción.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const tipos = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.xml': 'application/xml' };
const reglas = async () => (await readFile('dist/_headers', 'utf8')).split(/\n\n/).map((b) => { const [ruta, ...l] = b.trim().split('\n'); return [ruta, l.map((x) => { const i = x.indexOf(':'); return [x.slice(0, i).trim(), x.slice(i + 1).trim()]; })]; });
createServer(async (req, res) => {
  let ruta;
  try { ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.statusCode = 400; return res.end(); }
  for (const l of (await readFile('dist/_redirects', 'utf8')).trim().split('\n')) { const [de, a] = l.split(' '), base = de.replace(/\*$/, ''); if (de.endsWith('*') ? ruta.startsWith(base) : ruta === de) { res.writeHead(301, { Location: a.replace(':splat', ruta.slice(base.length)) }); return res.end(); } }
  for (const [r, l] of await reglas()) if (r.endsWith('*') ? ruta.startsWith(r.slice(0, -1)) : r === ruta) for (const [k, v] of l) if (k !== 'Strict-Transport-Security') res.setHeader(k, v);
  const archivo = join('dist', normalize(ruta).replace(/^(\.\.[/\\])+/, ''), ruta.endsWith('/') ? 'index.html' : '');
  try { const c = await readFile(archivo); res.setHeader('Content-Type', `${tipos[extname(archivo)] ?? 'text/plain'}; charset=utf-8`); res.end(c); }
  catch (error) { if (error.code === 'EISDIR') { res.writeHead(301, { Location: `${ruta}/` }); return res.end(); } res.statusCode = 404; res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(await readFile('dist/404.html')); }
}).listen(process.env.PORT ?? 8137, '127.0.0.1', () => console.log(`http://localhost:${process.env.PORT ?? 8137}`));
