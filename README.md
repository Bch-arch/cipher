# CIPHER

Seguridad para apps y webs, en español, para personas y para IA.

- **Vibecoders:** los diez fallos que la IA suele dejar, cómo comprobarlos y qué pedirle.
- **Avanzados:** controles con su fuente, plantillas, cabeceras por plataforma y OWASP 2025.
- **Agentes:** IA que revisa o ataca tu app, con requisitos, coste y comandos.
- **Repos:** un proyecto por tarea.

## Empezar

Necesitas Node 22 o posterior. No hay dependencias que instalar.

```
npm run dev       # genera el sitio y lo sirve en http://localhost:8137
npm run build     # genera dist/
npm run prueba    # pruebas (necesita dist/)
npm run enlaces   # comprueba los enlaces externos
npm run repos     # actualiza estrellas, licencia y actividad
```

## Cómo está hecho

Todo el contenido vive en `data/` y `plantillas/`. `construir.mjs` lo valida y genera, a partir de la misma fuente:

- las páginas HTML,
- la API de solo lectura en `api/v1/*.json`,
- `llms.txt` y `llms-full.txt` para las IA.

Añadir una entrada a un JSON la publica en todos esos sitios y en el buscador. Los casos reales de `data/comunidad.json` salen en la API y enlazados desde Vibecoders.

Las manos y el candado se calculan en `src/js/formas.js` y se dibujan con WebGL en `src/js/escena.js`. No usan imágenes ni librerías. `portada.js` los une al scroll y `objeto.js` cierra el candado según el progreso.

## Publicar

`dist/` funciona en cualquier alojamiento estático.

- **Cloudflare Pages:** conecta el repositorio, orden de compilación `npm run build && npm run prueba`, carpeta de salida `dist` y la variable `SITE_URL` con tu dominio. La versión de Node sale de `.node-version` y las cabeceras de `dist/_headers`.
- **Netlify:** `netlify.toml` ya está listo.
- **Otros:** define `SITE_URL` antes de generar para tener enlaces absolutos y `sitemap.xml`, y copia las cabeceras de `dist/_headers` al formato de tu servidor.

Para mostrar el enlace de aportaciones, pon la dirección de tu repositorio en `repositorio`, dentro de `data/sitio.json`.

`original/index.html` es la primera versión de la página. No se publica.
