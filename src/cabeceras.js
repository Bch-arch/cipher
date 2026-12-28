// Genera la configuración de cabeceras. Lo usan el generador del sitio y la página Cabeceras.
export const PLATAFORMAS = [
  ['nginx', 'nginx', 'nginx.conf, dentro de server { }'],
  ['apache', 'Apache', '.htaccess'],
  ['caddy', 'Caddy', 'Caddyfile'],
  ['vercel', 'Vercel', 'vercel.json'],
  ['netlify', 'Netlify y Cloudflare Pages', '_headers, en la carpeta que publicas'],
  ['next', 'Next.js', 'next.config.mjs'],
  ['express', 'Express', 'servidor.mjs, antes de tus rutas'],
];

const BASE = {
  'default-src': ["'self'"], 'script-src': ["'self'"], 'style-src': ["'self'"], 'img-src': ["'self'", 'data:'],
  'font-src': ["'self'"], 'connect-src': ["'self'"], 'frame-src': [], 'object-src': ["'none'"],
  'base-uri': ["'self'"], 'form-action': ["'self'"], 'frame-ancestors': ["'none'"],
};
const MINIMA = "object-src 'none'; base-uri 'self'; frame-ancestors 'none'";

export function politica(servicios = []) {
  const p = structuredClone(BASE);
  for (const s of servicios) for (const [k, v] of Object.entries(s.csp)) p[k] = [...new Set([...p[k], ...v])];
  if (!p['frame-src'].length) p['frame-src'] = ["'none'"];
  return Object.entries(p).map(([k, v]) => `${k} ${v.join(' ')}`).join('; ');
}

export function lista(datos, { servicios = [], cspActiva = false, hstsLargo = false } = {}) {
  const csp = politica(servicios);
  return datos.flatMap((c) => {
    if (c.id === 'hsts') return [[c.nombre, hstsLargo ? 'max-age=63072000; includeSubDomains' : 'max-age=300']];
    if (c.id === 'csp') return cspActiva ? [[c.nombre, csp]] : [[c.nombre, MINIMA], [`${c.nombre}-Report-Only`, csp]];
    return [[c.nombre, c.valor]];
  });
}

const js = (pares, sangria) => pares.map(([k, v]) => `${sangria}{ key: '${k}', value: "${v}" },`).join('\n');

export const generar = (plataforma, pares) => ({
  nginx: () => `# Si un bloque location tiene su propio add_header, deja de heredar estos:\n# repítelos allí o guárdalos en un archivo e inclúyelo con include.\nserver_tokens off;\n${pares.map(([k, v]) => `add_header ${k} "${v}" always;`).join('\n')}`,
  apache: () => `# Necesita mod_headers: a2enmod headers\n<IfModule mod_headers.c>\n${pares.map(([k, v]) => `    Header always set ${k} "${v}"`).join('\n')}\n    Header unset X-Powered-By\n    Header always unset X-Powered-By\n</IfModule>`,
  caddy: () => `tu-dominio.com {\n    header {\n${pares.map(([k, v]) => `        ${k} "${v}"`).join('\n')}\n        -Server\n    }\n    # aquí, el resto de tu configuración\n}`,
  vercel: () => JSON.stringify({ headers: [{ source: '/(.*)', headers: pares.map(([key, value]) => ({ key, value })) }] }, null, 2),
  netlify: () => `# No se aplica a funciones ni a páginas generadas en el servidor: ponlas también allí.\n/*\n${pares.map(([k, v]) => `  ${k}: ${v}`).join('\n')}`,
  next: () => `// Next.js inserta scripts en línea: antes de activar la CSP, configura nonces\n// https://nextjs.org/docs/app/guides/content-security-policy\nconst cabeceras = [\n${js(pares, '  ')}\n];\n\nexport default {\n  poweredByHeader: false,\n  async headers() {\n    return [{ source: '/(.*)', headers: cabeceras }];\n  },\n};`,
  express: () => `app.disable('x-powered-by');\napp.use((req, res, next) => {\n  res.set({\n${pares.map(([k, v]) => `    '${k}': "${v}",`).join('\n')}\n  });\n  next();\n});`,
}[plataforma]());
