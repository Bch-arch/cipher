// Genera dist/ a partir de data/ y plantillas/. Sin dependencias.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { PLATAFORMAS, generar, lista } from './src/cabeceras.js';
import { icono, trazo, trazos } from './src/iconos.mjs';

const lee = (f) => JSON.parse(readFileSync(`data/${f}.json`, 'utf8'));
const [sitio, encargos, prueba, agentes, riesgos, meta, controles, repos, metricas, cab, plantillas, herr, com, emer] =
  ['sitio', 'encargos', 'evidencia', 'agentes', 'riesgos', 'areas', 'controles', 'repos', 'repos-metricas', 'cabeceras', 'plantillas', 'herramientas', 'comunidad', 'emergencia'].map(lee);
// Cambia con los datos: así nadie mezcla una página nueva con datos guardados de la anterior.
const version = createHash('sha256').update(readdirSync('data').sort().map((f) => readFileSync(`data/${f}`)).join('')).digest('hex').slice(0, 8);
const { temas } = encargos, URL_SITIO = (process.env.SITE_URL ?? process.env.URL ?? sitio.url ?? '').replace(/\/$/, '');

/* ---------- Validación: un dato mal escrito detiene la publicación ---------- */
const fallos = [];
const exige = (ok, texto) => { if (!ok) fallos.push(texto); };
const unicos = (l, n) => { const v = new Set(); for (const x of l) { exige(!v.has(x.id), `${n}: id repetido “${x.id}”`); v.add(x.id); } };
const fuente = (u) => u.startsWith('cs:') ? `https://cheatsheetseries.owasp.org/cheatsheets/${u.slice(3)}_Cheat_Sheet.html` : u;
const idsRasgos = new Set(meta.caracteristicas.map((c) => c.id));
for (const [l, n] of [[[...temas, ...controles], 'temas y controles'], [[...agentes.agentes, ...repos.repos], 'repos y agentes'], [riesgos, 'riesgos'], [plantillas, 'plantillas'], [herr, 'herramientas'], [com.senales, 'señales']]) unicos(l, n);
for (const c of controles) {
  exige(c.titulo && c.como && c.fuente, `control ${c.id}: falta título, cómo o fuente`);
  exige(meta.areas.includes(c.area), `control ${c.id}: área desconocida`);
  exige([1, 2, 3].includes(c.nivel), `control ${c.id}: nivel no válido`);
  exige(temas.filter((t) => t.controles.includes(c.id)).length === 1, `control ${c.id}: debe estar en un solo tema`);
  for (const r of c.riesgos) exige(riesgos.some((x) => x.id === r), `control ${c.id}: riesgo ${r} no existe`);
  for (const p of c.para) exige(idsRasgos.has(p), `control ${c.id}: característica ${p} no existe`);
  c.fuente = fuente(c.fuente); exige(c.fuente.startsWith('https://'), `control ${c.id}: la fuente debe ser https`);
}
for (const t of temas) {
  exige(t.titulo && t.corto && t.pasa && t.mira && t.abre && t.tareas?.length, `tema ${t.id}: falta un texto`);
  exige(prueba.temas[t.id] > 0, `tema ${t.id}: sin repositorios que lo respalden`);
  for (const c of t.controles) exige(controles.some((x) => x.id === c), `tema ${t.id}: control ${c} no existe`);
  exige(!t.caso || com.senales.some((s) => s.id === t.caso), `tema ${t.id}: caso ${t.caso} no existe`);
  exige(!t.plantilla || plantillas.some((p) => p.id === t.plantilla), `tema ${t.id}: plantilla ${t.plantilla} no existe`);
}
exige(Object.keys(prueba.temas).join() === temas.map((t) => t.id).join(), 'evidencia: los temas no coinciden con los encargos, ejecuta npm run evidencia');
for (const a of agentes.agentes) exige(agentes.grupos.some((g) => g.id === a.grupo) && a.hace && a.tipo && a.toca && a.necesitas && a.coste, `agente ${a.id}: faltan datos`);
for (const r of repos.repos) exige(repos.categorias.includes(r.cat), `repo ${r.id}: categoría desconocida`);
for (const r of [...repos.repos, ...agentes.agentes]) { Object.assign(r, metricas.repos[r.id]); exige(r.estrellas >= 0, `${r.id}: sin métricas, ejecuta npm run repos`); }
for (const p of plantillas) { const f = `plantillas/${p.archivo}`; exige(existsSync(f), `plantilla ${p.id}: no existe ${f}`); if (existsSync(f)) p.contenido = readFileSync(f, 'utf8').trimEnd(); }
for (const s of com.senales) exige(s.fuentes?.length && s.fuentes.every((f) => f.url.startsWith('https://')), `señal ${s.id}: falta una fuente https`);
// Estos textos se pegan en una IA: nadie debe poder colar instrucciones invisibles, enlaces raros ni archivos de otra carpeta.
const OCULTO = /[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF\u{E0000}-\u{E007F}]/u;
const limpio = (x, donde, clave = '') => {
  if (x && typeof x === 'object') return Object.entries(x).forEach(([k, v]) => limpio(v, `${donde} > ${k}`, k));
  if (typeof x !== 'string') return;
  exige(!OCULTO.test(x), `${donde}: lleva caracteres invisibles`);
  if (['url', 'fuente', 'repositorio'].includes(clave)) exige(/^https:\/\/[^\s"'<>\\]+$/.test(x), `${donde}: la dirección debe empezar por https://`);
  if (clave === 'id') exige(/^[\w.-]+(\/[\w.-]+)?$/.test(x), `${donde}: id no válido “${x}”`);
  if (clave === 'archivo') exige(/^[\w-][\w.-]*$/.test(x), `${donde}: el archivo debe estar en plantillas/`);
};
limpio({ sitio, encargos, prueba, agentes, riesgos, meta, controles, repos, metricas, cab, plantillas, herr, com, emer }, 'datos');
if (fallos.length) { console.error('No se puede publicar:\n- ' + fallos.join('\n- ')); process.exit(1); }

/* ---------- Encargos para copiar ---------- */
const puntos = (t) => t.tareas.map((x) => `- ${x}`).join('\n');
const encargoDe = (t) => `${t.abre}\n\n${puntos(t)}\n\n${encargos.cierre}`;
const todo = `Revisa la seguridad de este proyecto. Son ${temas.length} temas. Empieza por decirme qué usa mi app (cuentas, base de datos, pagos, archivos, IA) y salta lo que no aplique. Ve tema por tema y no pases al siguiente hasta terminar.\n\n${temas.map((t, i) => `${i + 1}. ${t.titulo}. ${t.abre}\n${puntos(t)}`).join('\n\n')}\n\n${encargos.cierre}\n\nAl terminar, dame una tabla con los ${temas.length} temas ordenada por urgencia y espera mi respuesta.`;
const gh = (id) => `https://github.com/${id}`, corto = (id) => id.split('/')[1];
const lanza = (a) => `Quiero usar ${a.nombre} para probar la seguridad de mi app. Es un proyecto abierto: ${gh(a.id)}\n\n1. Lee su README oficial y dime, con palabras sencillas, qué hace, qué toca y cuánto puede costar.\n2. Comprueba si tengo lo que necesita: ${a.necesitas}.\n3. Explícame cada comando antes de ejecutarlo y espera mi sí.\n4. ${/Ataca|ejecuta/.test(a.tipo) ? 'Úsalo solo contra una copia de pruebas mía, con datos falsos. Nunca contra la web publicada ni contra webs de otros.' : 'No cambies mi código mientras revisa.'}\n5. Si gasta dinero, pon un tope antes de empezar.\n6. Al terminar, dame los fallos ordenados por urgencia y no arregles nada hasta que yo diga que sí.`;

/* ---------- Piezas ---------- */
const e = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const miles = (n) => n < 1000 ? String(n) : `${new Intl.NumberFormat('es', { maximumFractionDigits: n < 10000 ? 1 : 0 }).format(n / 1000)} mil`;
const dia = (f) => new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(f));
const ext = (u, t, clase = '') => `<a href="${e(u)}"${clase && ` class="${clase}"`} rel="noopener noreferrer" target="_blank">${t}<span class="oculto"> (se abre en otra pestaña)</span></a>`;
const colorea = (t) => e(t).split('\n').map((x) => /^\s*(#(?!!)|\/\/|--\s|&lt;!--)/.test(x) ? `<span class="nota">${x}</span>` : x).join('\n');
const copiar = (t = 'Copiar', clase = 'boton', de = '') => `<button type="button" class="${clase}" data-copia${de && `="${de}"`}>${trazo('copia')}<span>${t}</span></button>`;
const codigo = (nombre, texto, extra = '') => `<figure class="codigo"><figcaption translate="no">${e(nombre)}</figcaption><pre tabindex="0"><code translate="no">${colorea(texto)}</code></pre><div class="acciones">${copiar()}${extra}</div></figure>`;
const encargo = (texto, titulo = 'Pega esto en tu IA') => `<figure class="codigo encargo"><figcaption>${titulo}</figcaption><pre tabindex="0">${e(texto)}</pre><div class="acciones">${copiar('Copiar encargo')}</div></figure>`;
const estrellas = (r) => `<span class="estrellas">${trazo('estrella')}<b>${miles(r.estrellas)}</b><span class="oculto"> estrellas en GitHub</span></span>`;
const enGitHub = (r) => ext(gh(r.id), `${trazo('github')}<span><strong translate="no">${e(r.id)}</strong><span>Abrir en GitHub</span></span>${estrellas(r)}`, 'enlace-gh');
const cuadro = (href, titulo, nota, { ico = '', arriba = '', abajo = '', clase = '', datos = '' } = {}) => { const fuera = href.startsWith('https:'); return `<a class="cuadro${clase && ` ${clase}`}" href="${e(href)}"${datos}${fuera ? ' rel="noopener noreferrer" target="_blank"' : ''}><span class="arriba">${ico && icono(ico)}${arriba}</span><strong>${titulo}</strong>${nota && `<span class="nota">${nota}</span>`}${abajo}${fuera ? '<span class="oculto"> (se abre en otra pestaña)</span>' : ''}</a>`; };
const rejilla = (l, clase = '') => `<ul class="cuadros${clase && ` ${clase}`}">${l.map((x) => `<li>${x}</li>`).join('\n')}</ul>`;
const hoja = (id, titulo, nota, cuerpo, { ico = '', clase = '', alias } = {}) => `<dialog class="hoja${clase && ` ${clase}`}" id="${id}" aria-labelledby="${id}-t"${alias ? ` data-alias="${alias.join(' ')}"` : ''}><div class="tapa"><button type="button" data-paso="-1">${trazo('previa')}<span class="oculto">Anterior</span></button><button type="button" data-paso="1">${trazo('siguiente')}<span class="oculto">Siguiente</span></button><button type="button" data-cierra>Cerrar${trazo('cierra')}</button></div><header>${ico && icono(ico)}<h2 id="${id}-t" tabindex="-1">${titulo}</h2>${nota && `<p>${nota}</p>`}</header><div class="cuerpo">${cuerpo}</div></dialog>`;

function pagina(ruta, titulo, descripcion, cuerpo, { script = [], clase = '' } = {}) {
  const r = '../'.repeat(ruta ? ruta.split('/').length : 0), casa = r || './';
  const actual = (id) => id === ruta ? ' aria-current="page"' : ruta.startsWith(`${id}/`) ? ' aria-current="true"' : '';
  const completo = ruta ? `${titulo} | ${sitio.nombre}` : `${sitio.nombre}: ${titulo}`;
  const dir = `${URL_SITIO}/${ruta && ruta + '/'}`, canon = URL_SITIO ? `<link rel="canonical" href="${dir}"><meta property="og:url" content="${dir}">` : '';
  return `<!doctype html>
<html lang="es" data-raiz="${r}" data-v="${version}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${e(completo)}</title>
<meta name="description" content="${e(descripcion)}">
<meta name="theme-color" content="#000000">
<meta property="og:type" content="website"><meta property="og:title" content="${e(completo)}"><meta property="og:description" content="${e(descripcion)}"><meta property="og:locale" content="es_ES">${canon}
<link rel="icon" href="${r}icono.svg" type="image/svg+xml">
<link rel="alternate" type="text/plain" href="${r}llms.txt" title="Versión para IA">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hubot+Sans:wdth,wght@75..125,400..800&amp;family=Mona+Sans:wdth,wght@75..125,400..700&amp;family=Martian+Mono:wdth,wght@75..112.5,400..500&amp;display=swap">
<link rel="stylesheet" href="${r}estilos.css">
<script src="${r}js/entrada.js"></script>
<script type="module" src="${r}js/app.js"></script>${script.map((s) => `\n<script type="module" src="${r}js/${s}"></script>`).join('')}
</head>
<body${clase ? ` class="${clase}"` : ''}>
<a class="salto" href="#contenido">Saltar al contenido</a>
${trazos(cuerpo)}
<header class="barra">
<a class="marca" href="${casa}" translate="no"${ruta ? '' : ' aria-current="page"'}>CIPHER</a>
<button type="button" class="abre-menu" data-menu aria-expanded="false" aria-controls="menu">Menú</button>
<nav id="menu" aria-label="Principal"><ul>${sitio.menu.map(([id, t]) => `<li><a href="${r}${id}/"${actual(id)}>${t}</a></li>`).join('')}</ul>
<button type="button" data-abre="buscador">Buscar</button><a class="alarma" href="${r}emergencia/"${actual('emergencia')}>Me han hackeado</a></nav>
</header>
<main id="contenido" tabindex="-1">
${cuerpo}
</main>
<footer><p>Gratis y abierto. No sustituye una auditoría.</p><p><a href="${r}llms.txt">Versión para IA</a>${ext(sitio.repositorio, 'Proponer un cambio')}${ext(`${sitio.repositorio}/security/policy`, 'Avisar de un fallo')}</p></footer>
<dialog id="buscador" aria-label="Buscar en CIPHER"><form method="dialog"><label class="oculto" for="q">Buscar en CIPHER</label><input id="q" type="search" name="q" autocomplete="off" spellcheck="false" placeholder="Contraseñas, Supabase, nginx…"><button>Cerrar</button></form><div class="resultados" data-resultados aria-live="polite"></div></dialog>
<p class="aviso" role="status" aria-live="polite" data-aviso></p>
</body>
</html>
`;
}
const cabeza = (t, d, extra = '') => `<header class="cabeza"><h1 data-letras>${t}</h1><p>${d}</p>${extra}</header>`;
const cabezaSub = (ruta, t, d) => { const r = '../'.repeat(ruta.split('/').length); return cabeza(t, d, `<nav class="pestanas" aria-label="Protege tu app"><ul>${sitio.submenu.map(([u, x]) => `<li><a href="${r}${u}/"${u === ruta ? ' aria-current="page"' : ''}>${x}</a></li>`).join('')}</ul></nav>`); };

/* ---------- Páginas ---------- */
const P = {}, n = prueba.repos.length;
P[''] = pagina('', sitio.lema, sitio.descripcion, `
<div class="historia" data-historia>
<div class="fondo"><i data-regla></i><canvas data-manos aria-hidden="true"></canvas></div>
<section class="portada">
<div class="titular"><h1><span>Crea con IA.</span> <span>Publica sin miedo.</span></h1><p>Copia, pega en tu IA y protege tu app.</p></div>
<a class="puerta izquierda" href="proteger/" data-lado="-1"><strong>Protege tu app</strong><span>${temas.length} encargos para copiar</span></a>
<a class="puerta derecha" href="agentes/" data-lado="1"><strong>Agentes</strong><span>IA que la pone a prueba</span></a>
</section>
<section class="acto"><div><h2 data-cifrado>Lo que repiten cientos de repositorios de seguridad, en una sola lista.</h2><a class="boton" href="repos/#prueba">Ver la prueba</a></div></section>
<div class="cruce" aria-hidden="true"></div>
<section class="acto derecha"><div><h2 data-cifrado>Copia un encargo. Pégalo en tu IA. Cierra el candado.</h2><a class="boton" href="proteger/">Empezar</a></div></section>
</div>
<nav class="final" aria-label="Secciones">${rejilla([
  cuadro('proteger/', 'Protege tu app', `${temas.length} temas, ${controles.length} controles`, { ico: 'permisos', clase: 'claro' }),
  cuadro('agentes/', 'Agentes', `${agentes.agentes.length} que revisan o atacan por ti`, { ico: 'limites' }),
  cuadro('repos/', 'Repos', `Los ${repos.repos.length} mejores, uno por tarea`, { ico: 'rama' }),
  cuadro('emergencia/', 'Me han hackeado', 'Qué hacer ahora mismo', { ico: 'rayo' }),
])}</nav>
<button type="button" class="saltar" data-saltar>Saltar</button>`, { script: ['portada.js'], clase: 'inicio' });

const anillo = (t) => `<span class="anillo" data-anillo="${t.id}"><b>0/${t.controles.length}</b></span>`;
const plantilla = (id) => plantillas.find((p) => p.id === id);
P.proteger = pagina('proteger', 'Protege tu app hecha con IA', `${temas.length} encargos listos para copiar y pegar en tu IA, con sus ${controles.length} controles. Sin programar.`, `
${cabezaSub('proteger', 'Protege tu app', 'Elige un cuadro. Copia el encargo. Pégalo en tu IA.')}
<div data-progreso="avanzados">
<div class="mando">
<section class="cuadro candado" aria-label="Tu progreso"><canvas class="objeto" data-objeto="candado" aria-hidden="true"></canvas><p class="total"><b data-hechos>0</b><span>de ${temas.length} temas cerrados</span></p><progress max="${controles.length}" value="0" aria-label="Controles hechos"></progress></section>
<section class="cuadro claro"><span class="arriba">${icono('lista')}</span><strong>Todo de una vez</strong><span class="nota">Un solo mensaje con los ${temas.length} temas.</span>${copiar('Copiar todo', 'boton', 'todo')}</section>
<section class="cuadro"><span class="arriba">${icono('reglas')}</span><strong>Reglas para tu IA</strong><span class="nota">Guárdalas como AGENTS.md o CLAUDE.md en tu proyecto.</span>${copiar('Copiar reglas', 'boton suave', 'reglas')}</section>
${cuadro('../repos/#prueba', `${n} repositorios`, 'leídos para contrastar esta lista', { ico: 'rama', clase: 'cifra', abajo: '<span class="mas">Ver la prueba</span>' })}
</div>
<template id="todo">${e(todo)}</template><template id="reglas">${e(plantilla('reglas-ia').contenido)}</template>
<h2 class="oculto">Los ${temas.length} temas</h2>
${rejilla(temas.map((t) => cuadro(`#${t.id}`, e(t.titulo), e(t.corto), { ico: t.id, arriba: anillo(t) })), 'temas')}
${temas.map((t) => { const s = com.senales.find((x) => x.id === t.caso), p = plantilla(t.plantilla), l = t.controles.map((c) => controles.find((x) => x.id === c)); return hoja(t.id, e(t.titulo), e(t.pasa), `${encargo(encargoDe(t))}
<aside><section><h3>Compruébalo tú</h3><p>${e(t.mira)}</p></section><section class="respaldo"><p><b>${prueba.temas[t.id]}</b> de ${n} repositorios lo mencionan</p><progress max="${n}" value="${prueba.temas[t.id]}" aria-hidden="true"></progress></section>${s ? ext(s.fuentes[0].url, `<span>Un caso real</span>${trazo('fuera')}`, 'fila') : ''}${p ? `<a class="fila" href="plantillas/#${p.id}"><span>${e(p.titulo)}</span>${trazo('siguiente')}</a>` : ''}</aside>
<section class="controles"><div><h3>Márcalo cuando esté</h3><button type="button" class="boton suave" data-todos>Marcar todo</button></div><ul>${l.map((c) => `<li><input type="checkbox" value="${c.id}" aria-label="Hecho: ${e(c.titulo)}"><details id="${c.id}"><summary>${e(c.titulo)}</summary><p>${e(c.como)} ${ext(c.fuente, 'Fuente')}</p></details></li>`).join('')}</ul></section>`, { ico: t.id, alias: t.alias, clase: 'tema' }); }).join('\n')}
<div class="pie-tablero"><button type="button" class="boton suave" data-pendientes>Copiar lo que falta</button><button type="button" class="boton suave" data-md>Descargar la lista</button><button type="button" class="boton suave" data-borra>Empezar de cero</button></div>
</div>`, { script: ['hoja.js', 'progreso.js', 'objeto.js'] });

const icoPlantilla = { 'reglas-ia': 'reglas', 'ci-seguridad': 'rama', dependabot: 'paquetes', npmrc: 'paquetes', gitignore: 'ojo', 'pre-commit': 'claves', 'servidor-express': 'servidor', contrasenas: 'cuentas', 'supabase-rls': 'datos', 'subida-archivos': 'archivos', 'webhook-stripe': 'pagos', dockerfile: 'capas', 'security-txt': 'ia', 'security-md': 'permisos', 'plan-incidente': 'rayo' };
P['proteger/plantillas'] = pagina('proteger/plantillas', 'Plantillas de seguridad para copiar', 'Reglas para tu IA, revisión en GitHub Actions, servidor Express, RLS de Supabase, webhooks y más.', `
${cabezaSub('proteger/plantillas', 'Plantillas', 'Archivos completos. Elige, copia y guarda.')}
${rejilla(plantillas.map((p) => cuadro(`#${p.id}`, e(p.titulo), `<span translate="no">${e(p.destino).replaceAll('/', '/<wbr>')}</span>`, { ico: icoPlantilla[p.id] ?? 'reglas' })))}
${plantillas.map((p) => hoja(p.id, e(p.titulo), e(p.para), codigo(p.destino, p.contenido, `<a class="boton suave" href="${p.archivo}" download>${trazo('baja')}<span>Descargar</span></a>`), { ico: icoPlantilla[p.id] ?? 'reglas' })).join('\n')}`, { script: ['hoja.js'] });

const inicial = lista(cab.cabeceras);
const suma = (s) => Object.entries(s.csp).map(([k, v]) => `${k} ${v.join(' ')}`).join('\n');
const notaServicio = { ga4: 'El fragmento en línea de Google necesita además un nonce o un hash.', stripe: 'Vale para Stripe.js y la página de pago. El pago incrustado necesita más permisos: mira su documentación.' };
P['proteger/cabeceras'] = pagina('proteger/cabeceras', 'Cabeceras de seguridad para tu servidor', 'Cabeceras de seguridad listas para nginx, Apache, Caddy, Vercel, Netlify, Next.js y Express.', `
${cabezaSub('proteger/cabeceras', 'Cabeceras', 'Protegen a quien te visita. Elige dónde vive tu web y copia.')}
${rejilla([...PLATAFORMAS.map(([id, t, destino]) => cuadro(`#${id}`, e(t), `<span translate="no">${e(destino)}</span>`, { ico: 'servidor' })), cuadro('#glosario', 'Qué hace cada una', `${cab.cabeceras.length} cabeceras explicadas`, { ico: 'capas', clase: 'claro' })])}
<section class="tramo"><h2 data-letras>¿Cargas algo de fuera?</h2><p>Súmalo a la política para que no se rompa.</p>${rejilla(cab.servicios.map((s) => cuadro(`#servicio-${s.id}`, e(s.nombre), '', { clase: 'bajo' })), 'tres')}</section>
<section class="tramo"><h2 data-letras>Cuando todo funcione</h2><ol class="pasos"><li><h3>Activa la política</h3><p>¿La consola ya no avisa? Pasa de Report-Only a Content-Security-Policy.</p></li><li><h3>Alarga HTTPS</h3><p>Sube max-age a 63072000. Añade includeSubDomains solo si todos tus subdominios usan HTTPS.</p></li><li><h3>Quita lo que sobra</h3><p>${cab.evitar.map((c) => `<span translate="no">${c.nombre}</span>`).join(', ')}.</p></li></ol></section>
${PLATAFORMAS.map(([id, t, destino]) => hoja(id, e(t), 'La política de contenido empieza en modo aviso para no romper nada.', codigo(destino, generar(id, inicial)), { ico: 'servidor', clase: 'una' })).join('\n')}
${hoja('glosario', 'Qué hace cada una', '', `<dl class="glosario">${cab.cabeceras.map((c) => `<div id="${c.id}"><dt translate="no">${c.nombre}</dt><dd>${e(c.protege)} <span>${e(c.ojo)}</span></dd></div>`).join('')}</dl>`, { ico: 'capas', clase: 'una' })}
${cab.servicios.map((s) => hoja(`servicio-${s.id}`, e(s.nombre), notaServicio[s.id] ?? '', codigo('Añadir a Content-Security-Policy', suma(s)), { clase: 'una' })).join('\n')}`, { script: ['hoja.js'] });

const icoRiesgo = ['permisos', 'servidor', 'paquetes', 'claves', 'terminal', 'capas', 'cuentas', 'rama', 'ojo', 'alerta'];
P['proteger/owasp'] = pagina('proteger/owasp', 'OWASP Top 10 de 2025 en español', 'Los diez riesgos web de OWASP 2025 en español, con señales, arreglos y código.', `
${cabezaSub('proteger/owasp', 'OWASP', 'Los diez riesgos web más importantes de 2025, con el código que falla y el que lo arregla.')}
${rejilla(riesgos.map((r, i) => cuadro(`#${r.id}`, e(r.nombre), '', { ico: icoRiesgo[i], arriba: `<b class="orden">${i + 1}</b>` })), 'cinco')}
${riesgos.map((r, i) => hoja(r.id, e(r.nombre), e(r.que), `<section><h3>Así se nota</h3><p>${e(r.senal)}</p></section><section><h3>Qué hacer</h3><ul class="lista">${r.arreglo.map((x) => `<li>${e(x)}</li>`).join('')}</ul></section><div class="contraste">${codigo('Así falla', r.mal)}${codigo('Así se arregla', r.bien)}</div>${ext(`https://owasp.org/Top10/2025/${r.slug}/`, `<span>Ficha oficial de OWASP</span>${trazo('fuera')}`, 'fila')}`, { ico: icoRiesgo[i] })).join('\n')}`, { script: ['hoja.js'] });

const ficha = (a) => hoja(corto(a.id), `<span translate="no">${e(a.nombre)}</span>`, e(a.hace), `${enGitHub(a)}
<dl class="datos">${[['Qué toca', a.toca], ['Necesitas', a.necesitas], ['Tarda', a.tarda], ['Cuesta', a.coste]].filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>
${a.aviso ? `<p class="ojo">${e(a.aviso)}</p>` : ''}
${encargo(lanza(a), 'Pídele a tu IA que lo ponga en marcha')}
${a.comandos ? `<div class="mano"><h3>O hazlo tú</h3>${codigo('Terminal', a.comandos.join('\n'))}${a.despues ? `<p>${e(a.despues)}</p>` : ''}</div>` : ''}`, { ico: a.icono, clase: 'una agente' });
P.agentes = pagina('agentes', 'Agentes de IA que prueban tu app', 'Agentes abiertos que revisan o atacan tu app: qué hacen, qué necesitas, cuánto cuestan y cómo lanzarlos.', `
${cabeza('Agentes', 'IA que revisa o ataca tu app antes de que lo haga otro.', '<canvas class="objeto" data-objeto="robot" aria-hidden="true"></canvas>')}
${rejilla([...agentes.agentes.map((a, i) => cuadro(`#${corto(a.id)}`, `<span translate="no">${e(a.nombre)}</span>`, e(a.lema), { ico: a.icono, arriba: estrellas(a), clase: i ? '' : 'claro', abajo: `<span class="chip${/Ataca/.test(a.tipo) ? ' fuerte' : ''}">${e(a.tipo)}</span>` })), cuadro('#practica', 'Practica sin riesgo', 'Una tienda insegura a propósito', { ico: 'matraz', clase: 'ancho' })], 'tres')}
<section class="tramo"><h2 data-letras>Tres reglas antes de lanzarlos</h2><ol class="pasos">${agentes.reglas.map((r) => `<li><h3>${e(r.titulo)}</h3><p>${e(r.texto)}</p></li>`).join('')}</ol></section>
${agentes.agentes.map(ficha).join('\n')}
${hoja('practica', 'Practica sin riesgo', e(agentes.practica.texto), `${enGitHub(repos.repos.find((r) => r.id === 'juice-shop/juice-shop'))}${codigo('Terminal, con Docker', agentes.practica.comando)}`, { ico: 'matraz', clase: 'una' })}`, { script: ['hoja.js', 'objeto.js'] });

const repo = (r) => cuadro(gh(r.id), `<span translate="no">${e(corto(r.id))}</span>`, e(r.para), { arriba: `${trazo('github')}${estrellas(r)}`, datos: ` id="${corto(r.id)}"`, clase: 'repo' });
P.repos = pagina('repos', 'Los mejores repositorios de seguridad', `${repos.repos.length} repositorios de seguridad elegidos, uno por tarea, y el mapa de los ${n} que respaldan la lista.`, `
${cabeza('Repos', `Los ${repos.repos.length} mejores, uno por tarea.`, '<canvas class="objeto" data-objeto="hoyo" aria-hidden="true"></canvas>')}
${repos.categorias.map((c) => `<section class="tramo"><h2 data-letras>${c}</h2>${rejilla(repos.repos.filter((r) => r.cat === c).map(repo), 'tres')}</section>`).join('\n')}
<section class="tramo prueba" id="prueba"><h2 data-letras>La prueba</h2><p>Un programa leyó la presentación de ${prueba.leidos} proyectos de GitHub y se quedó con ${n} de seguridad con 100 estrellas o más. Toca un tema y mira cuántos lo mencionan.</p>
<div class="mapa" data-mapa><div class="muro"><canvas data-muro aria-hidden="true"></canvas><p data-nombre>Cada placa es un repositorio.</p></div>
<ul class="barras">${temas.map((t, i) => `<li><button type="button" data-tema="${i}" aria-pressed="false"><span>${e(t.titulo)}</span><b>${prueba.temas[t.id]}</b><progress max="${n}" value="${prueba.temas[t.id]}" aria-hidden="true"></progress></button></li>`).join('')}</ul></div>
<details class="todos"><summary>Ver los ${n}</summary><ul>${prueba.repos.map(([id, est]) => `<li>${ext(gh(id), `<span translate="no">${e(id)}</span>${trazo('estrella')}${miles(est)}`)}</li>`).join('')}</ul></details></section>
<section class="tramo"><h2 data-letras>Sin instalar nada</h2>${rejilla(herr.map((h) => cuadro(h.url, e(h.nombre), e(h.para), { arriba: trazo('fuera'), datos: ` id="${h.id}"`, clase: 'repo' })), 'tres')}</section>
<section class="tramo"><h2 data-letras>A quién seguir</h2>${rejilla(com.cuentas.map((c) => cuadro(c.url, e(c.nombre.replace(/ \(.*/, '')), e(c.tema), { arriba: `<span class="chip">${c.red}</span>`, clase: 'repo' })), 'tres')}</section>
<p class="nota-final">Datos del ${dia(prueba.fecha)}. El mapa es un recuento, no una recomendación. Las estrellas miden popularidad, no seguridad.</p>`, { script: ['muro.js', 'objeto.js'] });

P.emergencia = pagina('emergencia', 'Me han hackeado: qué hacer ahora', 'Pasos ordenados para contener un ataque a tu web o app, y contactos de ayuda.', `
${cabeza('Me han hackeado', 'Respira. Sigue los pasos en orden.', copiar('Pedir ayuda a mi IA', 'boton', 'socorro'))}<template id="socorro">${e(emer.encargo)}</template>
<ol class="pasos largos">${emer.pasos.map((p) => `<li><h2>${e(p.titulo)}</h2><p>${e(p.detalle)}</p></li>`).join('')}</ol>
<section class="tramo"><h2 data-letras>¿Es uno de estos?</h2>${rejilla(emer.rapidas.map((c) => cuadro(`#${c.id}`, e(c.titulo), '', { ico: c.icono })), 'tres')}</section>
<section class="tramo"><h2 data-letras>Pide ayuda</h2>${rejilla(emer.contactos.map((c) => cuadro(c.url, e(c.nombre), e(c.detalle), { arriba: trazo('fuera'), clase: 'repo' })))}</section>
${emer.rapidas.map((c) => hoja(c.id, e(c.titulo), '', `<ol class="pasos largos">${c.pasos.map((p) => `<li><p>${e(p)}</p></li>`).join('')}</ol>`, { ico: c.icono, clase: 'una' })).join('\n')}`, { script: ['hoja.js'] });

/* ---------- Salida ---------- */
rmSync('dist', { recursive: true, force: true });
const pon = (f, t) => { const d = join('dist', f); mkdirSync(dirname(d), { recursive: true }); writeFileSync(d, t); };
for (const [r, h] of Object.entries(P)) pon(join(r, 'index.html'), h);
pon('404.html', pagina('', 'Página no encontrada', 'Esta dirección no existe.', cabeza('Aquí no hay nada', 'La dirección no existe o cambió.', '<a class="boton" href="/">Ir al inicio</a>')).replaceAll('href="./', 'href="/').replace('data-raiz=""', 'data-raiz="/"').replace(/(href|src)="(?!https?:|\/|#)/g, '$1="/'));
// Las direcciones de la versión anterior siguen funcionando.
// Cloudflare da prioridad a la regla general (/x/*) sobre la concreta (/x/y): si una ruta tiene hijas, no lleva asterisco.
const conHijas = (de) => sitio.traslados.some(([x]) => x.startsWith(`${de}/`));
pon('_redirects', `${sitio.traslados.flatMap(([de, a]) => [`/${de} /${a}/ 301`, conHijas(de) ? `/${de}/ /${a}/ 301` : `/${de}/* /${a}/${a.includes('/') ? ':splat' : ''} 301`]).join('\n')}\n`);
cpSync('src/estilos.css', 'dist/estilos.css'); cpSync('src/icono.svg', 'dist/icono.svg');
cpSync('src/js', 'dist/js', { recursive: true }); cpSync('src/formas', 'dist/formas', { recursive: true }); cpSync('src/img', 'dist/img', { recursive: true });
for (const p of plantillas) cpSync(`plantillas/${p.archivo}`, `dist/proteger/plantillas/${p.archivo}`);

const api = (f, d) => pon(`api/v1/${f}.json`, JSON.stringify(d));
const porPlataforma = Object.fromEntries(PLATAFORMAS.map(([id, nombre, destino]) => [id, { nombre, destino, contenido: generar(id, inicial) }]));
const listos = temas.map((t) => ({ id: t.id, titulo: t.titulo, pasa: t.pasa, mira: t.mira, pide: encargoDe(t), controles: t.controles, repositorios: prueba.temas[t.id] }));
api('encargos', listos); api('vibecoders', listos); api('agentes', agentes); // “vibecoders” se mantiene por quien ya lo usaba
api('evidencia', { fecha: prueba.fecha, leidos: prueba.leidos, temas: temas.map((t) => t.id), repos: prueba.repos });
api('controles', { caracteristicas: meta.caracteristicas, niveles: meta.niveles, controles });
api('riesgos', riesgos.map(({ slug, ...r }) => ({ ...r, fuente: `https://owasp.org/Top10/2025/${slug}/` })));
api('cabeceras', { ...cab, plataformas: porPlataforma }); api('plantillas', plantillas);
api('repos', { fecha: metricas.fecha, repos: repos.repos }); api('herramientas', herr); api('senales', com.senales);
api('indice', [
  ...temas.map((t) => [t.titulo, 'Encargo', t.pasa, `proteger/#${t.id}`, `${t.corto} ${t.tareas.join(' ')}`]),
  ...agentes.agentes.map((a) => [a.nombre, 'Agente', a.hace, `agentes/#${corto(a.id)}`, a.lema]),
  ...controles.map((c) => [c.titulo, 'Control', c.como, `proteger/#${c.id}`, c.area]),
  ...riesgos.map((r) => [`${r.id} ${r.nombre}`, 'OWASP', r.que, `proteger/owasp/#${r.id}`, r.original]),
  ...plantillas.map((p) => [p.titulo, 'Plantilla', p.para, `proteger/plantillas/#${p.id}`, p.destino]),
  ...PLATAFORMAS.map(([id, t, d]) => [`Cabeceras para ${t}`, 'Cabeceras', d, `proteger/cabeceras/#${id}`, '']),
  ...repos.repos.map((r) => [corto(r.id), 'Repo', r.para, `repos/#${corto(r.id)}`, r.cat]),
  ...herr.map((h) => [h.nombre, 'Herramienta', h.para, `repos/#${h.id}`, '']),
  ...emer.rapidas.map((c) => [c.titulo, 'Emergencia', c.pasos[0], `emergencia/#${c.id}`, 'hackeado ataque']),
]);
const salidas = [['llms-full.txt', 'Todo en un archivo', 'Encargos, controles, riesgos, cabeceras, plantillas y agentes.'], ['api/v1/encargos.json', 'Encargos para apps hechas con IA', 'Riesgo, comprobación y texto listo para cada tema.'], ['api/v1/agentes.json', 'Agentes que prueban apps', 'Qué hacen, requisitos, coste y comandos.'], ['api/v1/controles.json', 'Controles', 'Área, nivel, a qué aplica y fuente.'], ['api/v1/riesgos.json', 'Riesgos', 'OWASP 2025 con ejemplos de código.'], ['api/v1/cabeceras.json', 'Cabeceras', 'Configuración por plataforma.'], ['api/v1/plantillas.json', 'Plantillas', 'Archivos completos con su destino.'], ['api/v1/repos.json', 'Repositorios', 'Con estrellas, licencia y actividad.'], ['api/v1/evidencia.json', 'Prueba', `Los ${n} repositorios leídos y qué temas menciona cada uno.`], ['api/v1/senales.json', 'Casos reales', 'Incidentes con lección y fuentes.']];
const b = URL_SITIO ? `${URL_SITIO}/` : '/';
const breve = `# CIPHER\n\n> ${sitio.descripcion}\n\nMaterial de consulta para revisar o construir apps seguras. Adáptalo a cada proyecto y pide permiso antes de cambiar configuración en producción. Datos medidos el ${metricas.fecha}.\n\n## Cómo usarlo\n\n1. Averigua qué tiene el proyecto: ${meta.caracteristicas.map((c) => `${c.id} (${c.nombre.toLowerCase()})`).join(', ')}.\n2. Si la persona no programa, usa los ${temas.length} encargos y habla con palabras sencillas.\n3. Aplica los controles cuyo campo "para" esté vacío o coincida, empezando por el nivel 1.\n4. Usa las plantillas como punto de partida y cita la fuente de cada control.\n5. Los agentes que atacan solo se lanzan contra copias de prueba propias y con permiso explícito.\n\n## Datos\n\n${salidas.map(([u, t, d]) => `- [${t}](${b}${u}): ${d}`).join('\n')}\n\n## Páginas\n\n${[...sitio.menu, ...sitio.submenu.slice(1)].map(([u, t]) => `- [${t}](${b}${u}/)`).join('\n')}\n- [Qué hacer tras un ataque](${b}emergencia/)\n`;
pon('llms.txt', breve);
const F = '```';
pon('llms-full.txt', `${breve}\n# Encargos para apps hechas con IA\n\nTemas contrastados con la presentación de ${n} repositorios de seguridad (${prueba.fecha}).\n\n${temas.map((t, i) => `## ${i + 1}. ${t.titulo}\n\n${t.pasa}\nComprobación: ${t.mira}\nRepositorios que lo mencionan: ${prueba.temas[t.id]} de ${n}\nControles: ${t.controles.join(', ')}\n\n${t.abre}\n${puntos(t)}`).join('\n\n')}\n\nEn todos: ${encargos.cierre}\n\n# Controles\n\n${meta.areas.map((a) => `## ${a}\n\n${controles.filter((c) => c.area === a).map((c) => `- [nivel ${c.nivel}] ${c.titulo}. ${c.como} (aplica a: ${c.para.join(', ') || 'todo'}; riesgos: ${c.riesgos.join(', ') || 'general'}; fuente: ${c.fuente})`).join('\n')}`).join('\n\n')}\n\n# Agentes que prueban apps\n\n${agentes.reglas.map((r) => `- ${r.titulo}. ${r.texto}`).join('\n')}\n\n${agentes.agentes.map((a) => `## ${a.nombre} (${gh(a.id)})\n\n${a.hace} ${a.toca}. Necesita: ${a.necesitas}. Coste: ${a.coste}.${a.aviso ? ` Aviso: ${a.aviso}` : ''}${a.comandos ? `\n\n${F}\n${a.comandos.join('\n')}\n${F}` : ''}`).join('\n\n')}\n\n# Riesgos OWASP 2025\n\n${riesgos.map((r) => `## ${r.id} ${r.nombre} (${r.original})\n\n${r.que}\nSeñal: ${r.senal}\n${r.arreglo.map((x) => `- ${x}`).join('\n')}\n\nInseguro:\n${F}${r.lenguaje}\n${r.mal}\n${F}\n\nSeguro:\n${F}${r.lenguaje}\n${r.bien}\n${F}`).join('\n\n')}\n\n# Cabeceras\n\n${Object.values(porPlataforma).map((p) => `## ${p.nombre} (${p.destino})\n\n${F}\n${p.contenido}\n${F}`).join('\n\n')}\n\n# Plantillas\n\n${plantillas.map((p) => `## ${p.titulo} (${p.destino})\n\n${p.para}\n\n${F}${F[0]}\n${p.contenido}\n${F}${F[0]}`).join('\n\n')}\n`);
const rutas = Object.keys(P);
if (URL_SITIO) pon('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${rutas.map((r) => `<url><loc>${b}${r && r + '/'}</loc></url>`).join('')}</urlset>\n`);
pon('robots.txt', `User-agent: *\nAllow: /\n${URL_SITIO ? `Sitemap: ${b}sitemap.xml\n` : ''}`);
pon('.well-known/security.txt', `Contact: ${sitio.repositorio}/security/advisories/new\nExpires: ${sitio.avisoCaduca}T00:00:00.000Z\nPreferred-Languages: es, en\n${URL_SITIO ? `Canonical: ${b}.well-known/security.txt\n` : ''}Policy: ${sitio.repositorio}/security/policy\n`);
// CIPHER cumple lo que recomienda y va más allá: todo cerrado, y se abre solo lo que la web usa.
const propias = Object.entries({
  ...Object.fromEntries(lista(cab.cabeceras, { cspActiva: true })),
  'Strict-Transport-Security': 'max-age=63072000',
  'Content-Security-Policy': [
    "default-src 'none'", "script-src 'self'", "worker-src 'self'", "connect-src 'self'", "img-src 'self'",
    "style-src 'self' https://fonts.googleapis.com", 'font-src https://fonts.gstatic.com',
    "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
    "require-trusted-types-for 'script'", 'trusted-types cipher', // ningún texto puede convertirse en código: ver src/js/escena.js
  ].join('; '),
  'Permissions-Policy': [...['accelerometer', 'autoplay', 'bluetooth', 'camera', 'clipboard-read', 'display-capture', 'encrypted-media', 'fullscreen', 'geolocation', 'gyroscope', 'hid', 'idle-detection', 'local-fonts', 'magnetometer', 'microphone', 'midi', 'payment', 'picture-in-picture', 'publickey-credentials-get', 'screen-wake-lock', 'serial', 'usb', 'xr-spatial-tracking'].map((p) => `${p}=()`), 'clipboard-write=(self)'].join(', '),
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
});
const publico = '  Access-Control-Allow-Origin: *\n  Cache-Control: public, max-age=3600\n';
pon('_headers', `/*\n${propias.map(([k, v]) => `  ${k}: ${v}`).join('\n')}\n\n/api/*\n${publico}\n/llms.txt\n${publico}\n/llms-full.txt\n${publico}`);
console.log(`dist/ listo: ${rutas.length} páginas, ${temas.length} encargos, ${controles.length} controles, ${n} repositorios leídos, ${agentes.agentes.length} agentes, ${repos.repos.length} repositorios elegidos, ${plantillas.length} plantillas`);
