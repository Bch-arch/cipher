[![CIPHER · Crea con IA. Publica sin miedo. Abrir el sitio web.](cartel-cipher.jpg)](https://cipher.bch-arch.workers.dev/)

**[Abrir Cipher ↗](https://cipher.bch-arch.workers.dev/)**　·　[Ir al tablero de protección](https://cipher.bch-arch.workers.dev/proteger/)

<details>
<summary>Vista previa del tablero</summary>

[![El tablero de Cipher con los 12 temas, plantillas y controles de seguridad.](tablero-cipher.jpg)](https://cipher.bch-arch.workers.dev/proteger/)

</details>

# CIPHER

Seguridad para apps y webs, en español, para personas y para IA.

- **Protege tu app:** doce temas en un tablero. Cada uno trae un encargo para copiar y pegar en tu IA, cómo comprobarlo y sus controles con fuente. Incluye plantillas, cabeceras por plataforma y OWASP 2025.
- **Agentes:** IA que revisa o ataca tu app, con requisitos, coste y comandos.
- **Repos:** un proyecto por tarea.
- **Me han hackeado:** qué hacer, en orden.

Los doce temas se contrastan con la presentación (README) de cientos de repositorios de seguridad: un programa cuenta cuántos mencionan cada uno. Es un recuento, no una recomendación; los controles salen de fuentes oficiales.

## Empezar

Necesitas Node 22 o posterior. No hay dependencias que instalar.

```
npm run dev       # genera el sitio y lo sirve en http://localhost:8137
npm run build     # genera dist/
npm run prueba    # pruebas (necesita dist/)
npm run enlaces   # comprueba los enlaces externos
npm run repos     # actualiza estrellas, licencia y actividad
npm run evidencia # vuelve a leer los repositorios y a contar los temas
```

## Cómo está hecho

Todo el contenido vive en `data/` y `plantillas/`. `construir.mjs` lo valida y genera, a partir de la misma fuente:

- las páginas HTML,
- la API de solo lectura en `api/v1/*.json`,
- `llms.txt` y `llms-full.txt` para las IA.

Añadir una entrada a un JSON la publica en todos esos sitios y en el buscador. Los encargos están en `data/encargos.json` y el recuento de repositorios en `data/evidencia.json`, que escribe `npm run evidencia`. Las direcciones antiguas se redirigen desde `traslados`, en `data/sitio.json`.

Las manos, el agujero negro y el candado son 3D calculado en el navegador con WebGL, sin librerías:

- `src/js/formas.js` construye la mano robot y el candado. La mano humana viene ya esculpida en `src/formas/humana.bin`.
- `src/js/solido.js` les da piedra, acero y luz. `src/js/hoyo.js` dibuja el agujero negro siguiendo cómo dobla la luz de verdad.
- `src/js/escena.js` lo une todo y ajusta la calidad a cada equipo. `portada.js` lo mueve con el scroll y `objeto.js` pone las piezas en las demás páginas. `espacio.js` dibuja las estrellas.
- Si cambias una forma, ejecuta `npm run esculpe`: rehace la mano y la luz de cada rincón (`src/formas/*.bin`). Tarda alrededor de un minuto.
- Sin tarjeta gráfica, sin WebGL o sin JavaScript se ven las imágenes fijas de `src/img`, sacadas de la misma escena. Con movimiento reducido, la escena no se anima.

## Seguridad

CIPHER se aplica lo que enseña:

- **Navegador**: la política de contenido parte de `default-src 'none'` y abre solo lo que la web usa. Con Trusted Types, ningún texto puede convertirse en código. Está al final de `construir.mjs`.
- **Contenido**: la publicación se detiene si un dato lleva caracteres invisibles, un enlace que no es https o un id extraño. Estos textos se pegan en una IA, así que nadie debe poder esconder instrucciones.
- **Repositorio**: CodeQL y Gitleaks revisan cada cambio, las acciones van fijadas por hash y Dependabot las actualiza.
- **Pruebas**: `test/seguridad.test.mjs` falla si alguien debilita algo de esto. También avisa cuando `security.txt` está por caducar: cambia `avisoCaduca` en `data/sitio.json`.

Para avisar de un fallo, mira [SECURITY.md](SECURITY.md).

## Publicar

`dist/` funciona en cualquier alojamiento estático.

- **Cloudflare Workers** (así se publica la web oficial): conecta el repositorio con la orden de compilación `npm run build` y la de despliegue `npx wrangler deploy`. `wrangler.jsonc` indica la carpeta `dist` y la página de error.
- **Cloudflare Pages:** orden de compilación `npm run build && npm run prueba` y carpeta de salida `dist`.
- **Netlify:** `netlify.toml` ya está listo.
- **Otros:** copia las cabeceras de `dist/_headers` al formato de tu servidor.

La dirección pública sale de `url` en `data/sitio.json` (o de la variable `SITE_URL`, que manda) y sirve para los enlaces absolutos y `sitemap.xml`. Si publicas tu propia copia, cámbiala, y también `name` en `wrangler.jsonc`.

Para mostrar el enlace de aportaciones, pon la dirección de tu repositorio en `repositorio`, dentro de `data/sitio.json`.

`original/index.html` es la primera versión de la página. No se publica.
