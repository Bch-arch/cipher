// Genera dist/ a partir de data/ y plantillas/. Sin dependencias.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { PLATAFORMAS, generar, lista } from './src/cabeceras.js';

const lee = (f) => JSON.parse(readFileSync(`data/${f}.json`, 'utf8'));
const [sitio, vibe, agentes, riesgos, meta, controles, repos, metricas, cab, plantillas, herr, com, emer] =
  ['sitio', 'vibecoders', 'agentes', 'riesgos', 'areas', 'controles', 'repos', 'repos-metricas', 'cabeceras', 'plantillas', 'herramientas', 'comunidad', 'emergencia'].map(lee);
const URL_SITIO = (process.env.SITE_URL ?? process.env.URL ?? '').replace(/\/$/, '');

/* ---------- Validación: un dato mal escrito detiene la publicación ---------- */
const fallos = [];
const exige = (ok, texto) => { if (!ok) fallos.push(texto); };
const unicos = (l, n) => { const v = new Set(); for (const x of l) { exige(!v.has(x.id), `${n}: id repetido “${x.id}”`); v.add(x.id); } };
const fuente = (u) => u.startsWith('cs:') ? `https://cheatsheetseries.owasp.org/cheatsheets/${u.slice(3)}_Cheat_Sheet.html` : u;
const idsRasgos = new Set(meta.caracteristicas.map((c) => c.id));
for (const [l, n] of [[vibe.fallos, 'vibecoders'], [[...agentes.agentes, ...repos.repos], 'repos y agentes'], [riesgos, 'riesgos'], [controles, 'controles'], [plantillas, 'plantillas'], [herr, 'herramientas'], [com.senales, 'señales']]) unicos(l, n);
for (const c of controles) {
  exige(c.titulo && c.como && c.fuente, `control ${c.id}: falta título, cómo o fuente`);
  exige(meta.areas.includes(c.area), `control ${c.id}: área desconocida`);
  exige([1, 2, 3].includes(c.nivel), `control ${c.id}: nivel no válido`);
  for (const r of c.riesgos) exige(riesgos.some((x) => x.id === r), `control ${c.id}: riesgo ${r} no existe`);
  for (const p of c.para) exige(idsRasgos.has(p), `control ${c.id}: característica ${p} no existe`);
  c.fuente = fuente(c.fuente); exige(c.fuente.startsWith('https://'), `control ${c.id}: la fuente debe ser https`);
}
for (const f of vibe.fallos) {
  exige(f.titulo && f.pasa && f.mira && f.pide, `vibecoders ${f.id}: falta un texto`);
  for (const c of f.controles) exige(controles.some((x) => x.id === c), `vibecoders ${f.id}: control ${c} no existe`);
  exige(!f.caso || com.senales.some((s) => s.id === f.caso), `vibecoders ${f.id}: caso ${f.caso} no existe`);
}
for (const a of agentes.agentes) exige(agentes.grupos.some((g) => g.id === a.grupo) && a.hace && a.toca && a.necesitas && a.coste, `agente ${a.id}: faltan datos`);
for (const r of repos.repos) exige(repos.categorias.includes(r.cat), `repo ${r.id}: categoría desconocida`);
for (const r of [...repos.repos, ...agentes.agentes]) { Object.assign(r, metricas.repos[r.id]); exige(r.estrellas >= 0, `${r.id}: sin métricas, ejecuta npm run repos`); }
for (const p of plantillas) { const f = `plantillas/${p.archivo}`; exige(existsSync(f), `plantilla ${p.id}: no existe ${f}`); if (existsSync(f)) p.contenido = readFileSync(f, 'utf8').trimEnd(); }
for (const s of com.senales) exige(s.fuentes?.length && s.fuentes.every((f) => f.url.startsWith('https://')), `señal ${s.id}: falta una fuente https`);
if (fallos.length) { console.error('No se puede publicar:\n- ' + fallos.join('\n- ')); process.exit(1); }

/* ---------- Piezas ---------- */
const e = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const miles = (n) => n < 1000 ? String(n) : `${new Intl.NumberFormat('es', { maximumFractionDigits: n < 10000 ? 1 : 0 }).format(n / 1000)} mil`;
const dia = (f) => new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(f));
const ext = (u, t, clase = '') => `<a href="${e(u)}"${clase && ` class="${clase}"`} rel="noopener noreferrer" target="_blank">${t}<span class="oculto"> (se abre en otra pestaña)</span></a>`;
const colorea = (t) => e(t).split('\n').map((x) => /^\s*(#(?!!)|\/\/|--\s|&lt;!--)/.test(x) ? `<span class="nota">${x}</span>` : x).join('\n');
const codigo = (nombre, texto, extra = '') => `<figure class="codigo"><figcaption><span translate="no">${e(nombre)}</span><span class="acciones">${extra}<button type="button" data-copia>Copiar</button></span></figcaption><pre tabindex="0"><code translate="no">${colorea(texto)}</code></pre></figure>`;
const encargo = (texto) => `<figure class="codigo encargo"><figcaption><span>Pídeselo a tu IA</span><span class="acciones"><button type="button" data-copia>Copiar</button></span></figcaption><pre tabindex="0">${e(texto)}</pre></figure>`;
const nivel = (n) => meta.niveles.find((x) => x.id === n).nombre;
const estrellas = (r) => `<span class="estrellas"><span class="oculto">Estrellas en GitHub: </span>${miles(r.estrellas)}</span>`;
const gh = (id) => `https://github.com/${id}`;

function pagina(ruta, titulo, descripcion, cuerpo, { script = [], clase = '', previo = '' } = {}) {
  const r = '../'.repeat(ruta ? ruta.split('/').length : 0), casa = r || './';
  const actual = (id) => id === ruta ? ' aria-current="page"' : ruta.startsWith(`${id}/`) ? ' aria-current="true"' : '';
  const completo = ruta ? `${titulo} | ${sitio.nombre}` : `${sitio.nombre}: ${titulo}`;
  const dir = `${URL_SITIO}/${ruta && ruta + '/'}`, canon = URL_SITIO ? `<link rel="canonical" href="${dir}"><meta property="og:url" content="${dir}">` : '';
  return `<!doctype html>
<html lang="es" data-raiz="${r}">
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
<link rel="stylesheet" href="${r}estilos.css">${previo ? `\n<script src="${r}js/${previo}"></script>` : ''}
<script type="module" src="${r}js/app.js"></script>${script.map((s) => `\n<script type="module" src="${r}js/${s}"></script>`).join('')}
</head>
<body${clase ? ` class="${clase}"` : ''}>
<a class="salto" href="#contenido">Saltar al contenido</a>
<header class="barra">
<a class="marca" href="${casa}" translate="no"${ruta ? '' : ' aria-current="page"'}>CIPHER</a>
<button type="button" class="abre-menu" data-menu aria-expanded="false" aria-controls="menu">Menú</button>
<nav id="menu" aria-label="Principal"><ul>${sitio.menu.map(([id, t]) => `<li><a href="${r}${id}/"${actual(id)}>${t}</a></li>`).join('')}</ul>
<button type="button" data-abre="buscador">Buscar</button><a class="alarma" href="${r}emergencia/"${actual('emergencia')}>Me han hackeado</a></nav>
</header>
<main id="contenido" tabindex="-1">
${cuerpo}
</main>
<footer><p>Orientación general y gratuita. No sustituye una auditoría.</p><p><a href="${r}llms.txt">Versión para IA</a>${sitio.repositorio ? ext(sitio.repositorio, 'Proponer un cambio') : ''}</p></footer>
<dialog id="buscador" aria-label="Buscar en CIPHER"><form method="dialog"><label class="oculto" for="q">Buscar en CIPHER</label><input id="q" type="search" name="q" autocomplete="off" spellcheck="false" placeholder="Contraseñas, Supabase, nginx…"><button>Cerrar</button></form><div class="resultados" data-resultados aria-live="polite"></div></dialog>
<p class="aviso" role="status" aria-live="polite" data-aviso></p>
</body>
</html>
`;
}
const objeto = (que) => que ? `<canvas class="objeto" data-objeto="${que}" aria-hidden="true"></canvas>` : '';
const cabeza = (t, d, extra = '', que = '') => `<header class="cabeza">${objeto(que)}<h1>${t}</h1><p>${d}</p>${extra}</header>`;
const cabezaAv = (ruta, d, que = '') => { const r = '../'.repeat(ruta.split('/').length); return `<header class="cabeza">${objeto(que)}<h1>Avanzados</h1><p>${d}</p><nav class="pestanas" aria-label="Avanzados"><ul>${sitio.submenu.map(([u, t]) => `<li><a href="${r}${u}/"${u === ruta ? ' aria-current="page"' : ''}>${t}</a></li>`).join('')}</ul></nav></header>`; };
const pliegue = (id, titulo, nota, cuerpo, abierto = false) => `<li><details id="${id}"${abierto ? ' open' : ''}><summary><strong>${titulo}</strong><span>${nota}</span></summary><div class="dentro">${cuerpo}</div></details></li>`;

/* ---------- Páginas ---------- */
const P = {};
P[''] = pagina('', sitio.lema, sitio.descripcion, `
<div class="historia" data-historia>
<div class="fondo"><canvas data-manos aria-hidden="true"></canvas></div>
<section class="portada">
<div class="titular"><h1><span>Crea con IA.</span> <span>Publica sin miedo.</span></h1><p>Los fallos que deja la IA en tu app y qué pedirle para arreglarlos.</p></div>
<a class="puerta izquierda" href="vibecoders/" data-lado="-1"><strong>Vibecoders</strong><span>Hago apps con IA y casi no programo</span></a>
<a class="puerta derecha" href="avanzados/" data-lado="1"><strong>Avanzados</strong><span>Programo y quiero todos los controles</span></a>
</section>
<section class="acto"><div><h2>${vibe.fallos.length === 10 ? 'Diez' : vibe.fallos.length} fallos dejan tu app abierta.</h2><a class="boton" href="vibecoders/">Revisarlos uno a uno</a></div></section>
<section class="acto derecha"><div><h2>${controles.length} controles para cerrarla.</h2><a class="boton" href="avanzados/">Ver los controles</a></div></section>
</div>
<nav class="carteles" aria-label="Más secciones"><a href="agentes/"><strong>Agentes</strong><span>${agentes.agentes.length} agentes de IA que revisan o atacan tu app por ti</span></a><a href="repos/"><strong>Repos</strong><span>${repos.repos.length} proyectos elegidos, uno por tarea</span></a><a href="emergencia/"><strong>Me han hackeado</strong><span>Qué hacer ahora mismo, en orden</span></a></nav>
<button type="button" class="saltar" data-saltar>Saltar</button>`, { script: ['portada.js'], clase: 'inicio', previo: 'entrada.js' });

const todo = `Actúa como revisor de seguridad de este proyecto. Revisa estos ${vibe.fallos.length} puntos en orden. En cada uno dime si está bien, mal o no lo puedes comprobar, con el archivo y la línea. Explícamelo con palabras sencillas y no cambies nada hasta que yo te diga que sí.\n\n${vibe.fallos.map((f, i) => `${i + 1}. ${f.titulo}. ${f.pide}`).join('\n\n')}\n\nAl terminar, dame una tabla con los ${vibe.fallos.length} puntos, ordenada por lo más urgente, y espera mi respuesta.`;
P.vibecoders = pagina('vibecoders', 'Vibecoders: protege tu app hecha con IA', 'Los diez fallos de seguridad más comunes en apps hechas con IA: cómo comprobarlos sin programar y qué pedirle a tu asistente.', `
${cabeza('Vibecoders', 'Diez fallos que la IA suele dejar en tu app. Revísalos en orden, sin programar.', `<div class="accion"><button type="button" class="boton" data-copia-todo>Copiar todo para mi IA</button><span>Un mensaje con las diez revisiones. Pégalo en tu asistente.</span></div><template data-todo>${e(todo)}</template>`, 'candado')}
<section data-progreso="vibecoders" aria-label="Los diez fallos">
<div class="marcador"><p><b data-hechos>0</b> de ${vibe.fallos.length} arreglados</p><progress max="${vibe.fallos.length}" value="0" aria-label="Fallos arreglados"></progress></div>
<ol class="fallos">${vibe.fallos.map((f, i) => { const s = com.senales.find((x) => x.id === f.caso); return `<li><input type="checkbox" value="${f.id}" aria-label="Arreglado: ${e(f.titulo)}"><details id="${f.id}"${i ? '' : ' open'}><summary><strong>${e(f.titulo)}</strong><span>${e(f.pasa)}</span></summary><div class="dentro"><div class="mira"><h3>Compruébalo tú</h3><p>${e(f.mira)}</p>${s ? `<p class="caso">Ya ha pasado: ${ext(s.fuentes[0].url, e(s.titulo.charAt(0).toLowerCase() + s.titulo.slice(1)))}</p>` : ''}</div>${encargo(f.pide)}</div></details></li>`; }).join('\n')}</ol>
</section>
<section class="tramo"><h2>Antes de publicar</h2><ol class="pasos">
<li><h3>Dale reglas a tu IA</h3><p>Guarda <a href="../avanzados/plantillas/#reglas-ia">este archivo</a> en tu proyecto. Tu asistente lo leerá siempre.</p></li>
<li><h3>Pásale un agente</h3><p>Empieza por <a href="../agentes/#vibe-security-skill">Vibe Security</a>. Se instala con una línea.</p></li>
<li><h3>Mírala desde fuera</h3><p>Escribe tu dirección en ${ext('https://developer.mozilla.org/en-US/observatory', 'MDN Observatory')} y busca una B o más.</p></li></ol></section>`, { script: ['progreso.js', 'objeto.js'] });

P.avanzados = pagina('avanzados', 'Avanzados: todos los controles', `${controles.length} controles de seguridad para apps y webs, por áreas, con su fuente y tu progreso.`, `
${cabezaAv('avanzados', `${controles.length} controles, cada uno con su fuente. Tu progreso se guarda en este navegador.`, 'candado')}
<div class="tablero" data-progreso="avanzados">
<aside aria-label="Progreso"><div class="total"><p><b data-hechos>0</b><span>de ${controles.length}</span></p><progress max="${controles.length}" value="0" aria-label="Controles hechos"></progress></div>
<ul class="areas">${meta.areas.map((a, i) => { const n = controles.filter((c) => c.area === a).length; return `<li><a href="#area-${i}"><span>${a}</span><span data-cuenta="${i}">0/${n}</span></a><progress max="${n}" value="0" data-barra="${i}" aria-hidden="true"></progress></li>`; }).join('')}</ul>
<div class="acciones"><button type="button" data-pendientes>Copiar lo pendiente para mi IA</button><button type="button" data-md>Descargar la lista</button><button type="button" data-borra>Empezar de cero</button></div></aside>
<div class="lista">${meta.areas.map((a, i) => `<section data-area="${i}" aria-labelledby="area-${i}"><h2 id="area-${i}">${a}</h2><ul class="filas">${controles.filter((c) => c.area === a).sort((x, y) => x.nivel - y.nivel).map((c, j, l) => `<li data-nivel="${c.nivel}"><input type="checkbox" value="${c.id}" aria-label="Hecho: ${e(c.titulo)}"><details id="${c.id}"><summary><strong>${e(c.titulo)}</strong><span${l[j - 1]?.nivel === c.nivel ? ' class="oculto"' : ''}>${nivel(c.nivel)}</span></summary><div class="dentro"><p>${e(c.como)}</p><p class="pie">${ext(c.fuente, 'Fuente')}${c.riesgos.map((x) => `<a href="owasp/#${x}">OWASP ${x}</a>`).join('')}</p></div></details></li>`).join('')}</ul></section>`).join('\n')}</div>
</div>`, { script: ['progreso.js', 'objeto.js'] });

P['avanzados/plantillas'] = pagina('avanzados/plantillas', 'Plantillas de seguridad para copiar', 'Reglas para tu IA, revisión en GitHub Actions, servidor Express, RLS de Supabase, webhooks y más.', `
${cabezaAv('avanzados/plantillas', `${plantillas.length} archivos completos para tu proyecto. Lee los comentarios antes de usarlos.`)}
<ul class="pliegues">${plantillas.map((p) => pliegue(p.id, e(p.titulo), e(p.para), codigo(p.destino, p.contenido, `<a href="${p.archivo}" download>Descargar</a>`))).join('\n')}</ul>`);

const inicial = lista(cab.cabeceras);
const suma = (s) => Object.entries(s.csp).map(([k, v]) => `${k} ${v.join(' ')}`).join('\n');
P['avanzados/cabeceras'] = pagina('avanzados/cabeceras', 'Cabeceras de seguridad para tu servidor', 'Cabeceras de seguridad listas para nginx, Apache, Caddy, Vercel, Netlify, Next.js y Express.', `
${cabezaAv('avanzados/cabeceras', 'Abre tu plataforma y copia. La política de contenido empieza en modo aviso para no romper nada.')}
<ul class="pliegues">${PLATAFORMAS.map(([id, t, destino], i) => pliegue(id, e(t), e(destino), codigo(destino, generar(id, inicial)), i === 0)).join('\n')}</ul>
<section class="tramo"><h2>Si cargas algo de fuera, súmalo a la política</h2><ul class="pliegues">${cab.servicios.map((s) => pliegue(`servicio-${s.id}`, e(s.nombre), Object.keys(s.csp).join(', '), `${s.id === 'ga4' ? '<p>El fragmento en línea de Google necesita además un nonce o un hash.</p>' : s.id === 'stripe' ? '<p>Vale para Stripe.js y para la página de pago de Stripe. El pago incrustado necesita más permisos: mira su documentación.</p>' : ''}${codigo('Añadir a Content-Security-Policy', suma(s))}`)).join('')}</ul></section>
<section class="tramo"><h2>Qué hace cada una</h2><dl class="glosario">${cab.cabeceras.map((c) => `<div id="${c.id}"><dt translate="no">${c.nombre}</dt><dd>${e(c.protege)} <span>${e(c.ojo)}</span></dd></div>`).join('')}</dl></section>
<section class="tramo"><h2>Cuando todo funcione</h2><ol class="pasos"><li><h3>Activa la política</h3><p>Si la consola ya no avisa, pasa el contenido de Report-Only a Content-Security-Policy.</p></li><li><h3>Alarga HTTPS</h3><p>Sube max-age de 300 a 63072000. Añade includeSubDomains solo si todos tus subdominios usan HTTPS.</p></li><li><h3>Quita lo que sobra</h3><p>${cab.evitar.map((c) => `<span translate="no">${c.nombre}</span>`).join(', ')}.</p></li></ol></section>`);

P['avanzados/owasp'] = pagina('avanzados/owasp', 'OWASP Top 10 de 2025 en español', 'Los diez riesgos web de OWASP 2025 en español, con señales, arreglos y código.', `
${cabezaAv('avanzados/owasp', 'Los diez riesgos web más importantes, con el código que falla y el que lo arregla.')}
<ul class="pliegues">${riesgos.map((r) => pliegue(r.id, `<i>${r.id}</i> ${e(r.nombre)}`, e(r.senal), `<p>${e(r.que)}</p><ul class="puntos">${r.arreglo.map((x) => `<li>${e(x)}</li>`).join('')}</ul><div class="contraste">${codigo('Así falla', r.mal)}${codigo('Así se arregla', r.bien)}</div><p class="pie">${ext(`https://owasp.org/Top10/2025/${r.slug}/`, 'Ficha oficial')}</p>`)).join('\n')}</ul>`);

const corto = (id) => id.split('/')[1];
P.agentes = pagina('agentes', 'Agentes de IA que prueban tu app', 'Agentes abiertos que revisan o atacan tu app: qué hacen, qué necesitas, cuánto cuestan y cómo lanzarlos.', `
${cabeza('Agentes', 'IA que revisa o ataca tu app antes de que lo haga otro.', '', 'robot')}
<ul class="reglas">${agentes.reglas.map((r) => `<li><strong>${e(r.titulo)}</strong><span>${e(r.texto)}</span></li>`).join('')}</ul>
${agentes.grupos.map((g, i) => `<section class="tramo"><h2>${e(g.nombre)}</h2><p>${e(g.para)}</p><ul class="pliegues agentes">${agentes.agentes.filter((a) => a.grupo === g.id).map((a, j) => `<li><details id="${corto(a.id)}"${i + j ? '' : ' open'}><summary><strong translate="no">${e(a.nombre)}</strong><span>${e(a.lema)}</span>${estrellas(a)}</summary><div class="dentro"><div><p>${e(a.hace)}</p>${a.aviso ? `<p class="ojo">${e(a.aviso)}</p>` : ''}<dl>${[['Alcance', a.toca], ['Necesitas', a.necesitas], ['Tarda', a.tarda], ['Cuesta', a.coste]].filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${e(v)}</dd></div>`).join('')}</dl><p class="pie">${ext(gh(a.id), 'Ver en GitHub')}<span>${e(a.licencia)}</span></p></div>${a.comandos ? `<div>${codigo('Terminal', a.comandos.join('\n'))}${a.despues ? `<p class="tenue">${e(a.despues)}</p>` : ''}</div>` : ''}</div></details></li>`).join('\n')}</ul></section>`).join('\n')}
<section class="tramo practica"><h2>Pruébalos primero aquí</h2><p>${e(agentes.practica.texto)}</p>${codigo('Terminal', agentes.practica.comando)}</section>
<p class="tenue nota-final">Descartados por falta de mantenimiento: ${agentes.descartados.map((x) => `<span translate="no">${e(corto(x.id))}</span>`).join(', ')}. Estrellas medidas el ${dia(metricas.fecha)}; indican uso, no seguridad.</p>`, { script: ['objeto.js'] });

P.repos = pagina('repos', 'Los mejores repositorios de seguridad', `${repos.repos.length} repositorios de seguridad abiertos y activos, uno por tarea.`, `
${cabeza('Repos', `${repos.repos.length} proyectos abiertos y activos. Uno por tarea, sin repetidos.`)}
${repos.categorias.map((c) => `<section class="tramo lado"><h2>${c}</h2><ul class="proyectos">${repos.repos.filter((r) => r.cat === c).map((r) => `<li id="${corto(r.id)}">${ext(gh(r.id), `<strong translate="no">${e(corto(r.id))}</strong><span class="para">${e(r.para)}</span>${estrellas(r)}`)}</li>`).join('')}</ul></section>`).join('\n')}
<section class="tramo lado"><h2>Sin instalar nada</h2><ul class="proyectos">${herr.map((h) => `<li id="${h.id}">${ext(h.url, `<strong>${e(h.nombre)}</strong><span class="para">${e(h.para)}</span>`)}</li>`).join('')}</ul></section>
<section class="tramo lado"><h2>A quién seguir</h2><ul class="proyectos">${com.cuentas.map((c) => `<li>${ext(c.url, `<strong>${e(c.nombre.replace(/ \(.*/, ''))}</strong><span class="para">${e(c.tema)}</span><span class="estrellas">${c.red}</span>`)}</li>`).join('')}</ul></section>
<p class="tenue nota-final">Estrellas medidas el ${dia(metricas.fecha)}. Miden popularidad, no seguridad. Usa las herramientas de prueba solo en sistemas tuyos.</p>`);

P.emergencia = pagina('emergencia', 'Me han hackeado: qué hacer ahora', 'Pasos ordenados para contener un ataque a tu web o app, y contactos de ayuda.', `
${cabeza('Me han hackeado', 'Respira. Sigue los pasos en orden y apunta la hora de cada cosa.')}
<ol class="pasos largos">${emer.pasos.map((p) => `<li><h2>${e(p.titulo)}</h2><p>${e(p.detalle)}</p></li>`).join('')}</ol>
<section class="tramo"><h2>¿Es uno de estos casos?</h2><ul class="pliegues">${emer.rapidas.map((c) => pliegue(c.id, e(c.titulo), '', `<ol class="puntos">${c.pasos.map((p) => `<li>${e(p)}</li>`).join('')}</ol>`)).join('')}</ul></section>
<section class="tramo"><h2>Pide ayuda</h2><ul class="proyectos">${emer.contactos.map((c) => `<li>${ext(c.url, `<strong>${e(c.nombre)}</strong><span class="para">${e(c.detalle)}</span>`)}</li>`).join('')}</ul></section>`);

/* ---------- Salida ---------- */
rmSync('dist', { recursive: true, force: true });
const pon = (f, t) => { const d = join('dist', f); mkdirSync(dirname(d), { recursive: true }); writeFileSync(d, t); };
for (const [r, h] of Object.entries(P)) pon(join(r, 'index.html'), h);
pon('404.html', pagina('', 'Página no encontrada', 'Esta dirección no existe.', `${cabeza('Aquí no hay nada', 'La dirección no existe o cambió.')}<p><a class="boton" href="/">Ir al inicio</a></p>`).replaceAll('href="./', 'href="/').replace('data-raiz=""', 'data-raiz="/"').replace(/(href|src)="(?!https?:|\/|#)/g, '$1="/'));
cpSync('src/estilos.css', 'dist/estilos.css'); cpSync('src/icono.svg', 'dist/icono.svg');
cpSync('src/js', 'dist/js', { recursive: true });
for (const p of plantillas) cpSync(`plantillas/${p.archivo}`, `dist/avanzados/plantillas/${p.archivo}`);

const api = (n, d) => pon(`api/v1/${n}.json`, JSON.stringify(d));
const porPlataforma = Object.fromEntries(PLATAFORMAS.map(([id, nombre, destino]) => [id, { nombre, destino, contenido: generar(id, inicial) }]));
api('vibecoders', vibe.fallos); api('agentes', agentes);
api('controles', { caracteristicas: meta.caracteristicas, niveles: meta.niveles, controles });
api('riesgos', riesgos.map(({ slug, ...r }) => ({ ...r, fuente: `https://owasp.org/Top10/2025/${slug}/` })));
api('cabeceras', { ...cab, plataformas: porPlataforma }); api('plantillas', plantillas);
api('repos', { fecha: metricas.fecha, repos: repos.repos }); api('herramientas', herr); api('senales', com.senales);
api('indice', [
  ...vibe.fallos.map((f) => [f.titulo, 'Vibecoders', f.pasa, `vibecoders/#${f.id}`, f.pide]),
  ...agentes.agentes.map((a) => [a.nombre, 'Agente', a.lema, `agentes/#${corto(a.id)}`, a.hace]),
  ...controles.map((c) => [c.titulo, 'Control', c.como, `avanzados/#${c.id}`, c.area]),
  ...riesgos.map((r) => [`${r.id} ${r.nombre}`, 'OWASP', r.que, `avanzados/owasp/#${r.id}`, r.original]),
  ...plantillas.map((p) => [p.titulo, 'Plantilla', p.para, `avanzados/plantillas/#${p.id}`, p.destino]),
  ...PLATAFORMAS.map(([id, t, d]) => [`Cabeceras para ${t}`, 'Cabeceras', d, `avanzados/cabeceras/#${id}`, '']),
  ...repos.repos.map((r) => [corto(r.id), 'Repo', r.para, `repos/#${corto(r.id)}`, r.cat]),
  ...herr.map((h) => [h.nombre, 'Herramienta', h.para, `repos/#${h.id}`, '']),
  ...emer.rapidas.map((c) => [c.titulo, 'Emergencia', c.pasos[0], `emergencia/#${c.id}`, 'hackeado ataque']),
]);
const salidas = [['llms-full.txt', 'Todo en un archivo', 'Fallos, controles, riesgos, cabeceras, plantillas y agentes.'], ['api/v1/vibecoders.json', 'Diez fallos de las apps hechas con IA', 'Comprobación y encargo para cada uno.'], ['api/v1/agentes.json', 'Agentes que prueban apps', 'Qué hacen, requisitos, coste y comandos.'], ['api/v1/controles.json', 'Controles', 'Área, nivel, a qué aplica y fuente.'], ['api/v1/riesgos.json', 'Riesgos', 'OWASP 2025 con ejemplos de código.'], ['api/v1/cabeceras.json', 'Cabeceras', 'Configuración por plataforma.'], ['api/v1/plantillas.json', 'Plantillas', 'Archivos completos con su destino.'], ['api/v1/repos.json', 'Repositorios', 'Con estrellas, licencia y actividad.'], ['api/v1/senales.json', 'Casos reales', 'Incidentes con lección y fuentes.']];
const b = URL_SITIO ? `${URL_SITIO}/` : '/';
const breve = `# CIPHER\n\n> ${sitio.descripcion}\n\nMaterial de consulta para revisar o construir apps seguras. Adáptalo a cada proyecto y pide permiso antes de cambiar configuración en producción. Datos medidos el ${metricas.fecha}.\n\n## Cómo usarlo\n\n1. Averigua qué tiene el proyecto: ${meta.caracteristicas.map((c) => `${c.id} (${c.nombre.toLowerCase()})`).join(', ')}.\n2. Si la persona no programa, empieza por los diez fallos y habla con palabras sencillas.\n3. Aplica los controles cuyo campo "para" esté vacío o coincida, empezando por el nivel 1.\n4. Usa las plantillas como punto de partida y cita la fuente de cada control.\n5. Los agentes que atacan solo se lanzan contra copias de prueba propias y con permiso explícito.\n\n## Datos\n\n${salidas.map(([u, t, d]) => `- [${t}](${b}${u}): ${d}`).join('\n')}\n\n## Páginas\n\n${[...sitio.menu, ...sitio.submenu.slice(1)].map(([u, t]) => `- [${t}](${b}${u}/)`).join('\n')}\n- [Qué hacer tras un ataque](${b}emergencia/)\n`;
pon('llms.txt', breve);
const F = '```';
pon('llms-full.txt', `${breve}\n# Diez fallos de las apps hechas con IA\n\n${vibe.fallos.map((f, i) => `## ${i + 1}. ${f.titulo}\n\n${f.pasa}\nComprobación: ${f.mira}\nEncargo: ${f.pide}\nControles: ${f.controles.join(', ')}`).join('\n\n')}\n\n# Controles\n\n${meta.areas.map((a) => `## ${a}\n\n${controles.filter((c) => c.area === a).map((c) => `- [nivel ${c.nivel}] ${c.titulo}. ${c.como} (aplica a: ${c.para.join(', ') || 'todo'}; riesgos: ${c.riesgos.join(', ') || 'general'}; fuente: ${c.fuente})`).join('\n')}`).join('\n\n')}\n\n# Agentes que prueban apps\n\n${agentes.reglas.map((r) => `- ${r.titulo}. ${r.texto}`).join('\n')}\n\n${agentes.agentes.map((a) => `## ${a.nombre} (${gh(a.id)})\n\n${a.hace} ${a.toca}. Necesita: ${a.necesitas}. Coste: ${a.coste}.${a.aviso ? ` Aviso: ${a.aviso}` : ''}${a.comandos ? `\n\n${F}\n${a.comandos.join('\n')}\n${F}` : ''}`).join('\n\n')}\n\n# Riesgos OWASP 2025\n\n${riesgos.map((r) => `## ${r.id} ${r.nombre} (${r.original})\n\n${r.que}\nSeñal: ${r.senal}\n${r.arreglo.map((x) => `- ${x}`).join('\n')}\n\nInseguro:\n${F}${r.lenguaje}\n${r.mal}\n${F}\n\nSeguro:\n${F}${r.lenguaje}\n${r.bien}\n${F}`).join('\n\n')}\n\n# Cabeceras\n\n${Object.values(porPlataforma).map((p) => `## ${p.nombre} (${p.destino})\n\n${F}\n${p.contenido}\n${F}`).join('\n\n')}\n\n# Plantillas\n\n${plantillas.map((p) => `## ${p.titulo} (${p.destino})\n\n${p.para}\n\n${F}${F[0]}\n${p.contenido}\n${F}${F[0]}`).join('\n\n')}\n`);
const rutas = Object.keys(P);
if (URL_SITIO) pon('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${rutas.map((r) => `<url><loc>${b}${r && r + '/'}</loc></url>`).join('')}</urlset>\n`);
pon('robots.txt', `User-agent: *\nAllow: /\n${URL_SITIO ? `Sitemap: ${b}sitemap.xml\n` : ''}`);
// CIPHER cumple lo que recomienda: CSP estricta y ningún script en línea.
const propias = lista(cab.cabeceras, { servicios: cab.servicios.filter((s) => s.id === 'google-fonts'), cspActiva: true, hstsLargo: false });
const publico = '  Access-Control-Allow-Origin: *\n  Cache-Control: public, max-age=3600\n';
pon('_headers', `/*\n${propias.map(([k, v]) => `  ${k}: ${v}`).join('\n')}\n\n/api/*\n${publico}\n/llms.txt\n${publico}\n/llms-full.txt\n${publico}`);
console.log(`dist/ listo: ${rutas.length} páginas, ${vibe.fallos.length} fallos, ${controles.length} controles, ${agentes.agentes.length} agentes, ${repos.repos.length} repositorios, ${plantillas.length} plantillas`);
