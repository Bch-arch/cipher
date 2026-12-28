# Cómo aportar

1. Edita el JSON que toque en `data/`.
2. Ejecuta `npm run build && npm run prueba && npm run enlaces`.
3. Abre un pull request y explica por qué ayuda.

| Quiero añadir | Archivo | Qué lleva |
| --- | --- | --- |
| Un tema o un punto de un encargo | `data/encargos.json` | Qué pasa, qué pedirle a la IA, cómo comprobarlo sin programar y qué controles cubre |
| Un repositorio al recuento | `herramientas-dev/evidencia.mjs` | Al menos 100 estrellas y de seguridad para apps o webs; luego `npm run evidencia` |
| Un agente | `data/agentes.json` | Qué hace, alcance, requisitos, coste y comando de su documentación; luego `npm run repos` |
| Un control | `data/controles.json` | Acción concreta, cómo comprobarla y fuente oficial |
| Un repositorio | `data/repos.json` | Uno por tarea: si ya hay otro para lo mismo, explica por qué el tuyo es mejor. `id`, `cat` y `para`; luego `npm run repos` |
| Una herramienta | `data/herramientas.json` | `id`, `nombre`, `url` y para qué sirve |
| Un caso real | `data/comunidad.json` | Qué pasó, qué hacer y enlace a la fuente original |
| Una plantilla | `plantillas/` y `data/plantillas.json` | Archivo probado y cuándo usarlo |

## Qué se acepta

- Defensa: consejos que alguien pueda aplicar hoy en su propio proyecto.
- Una fuente oficial o la investigación original. Una publicación en redes sirve de pista, no de prueba.
- Proyectos activos. Los archivados se retiran.
- Texto claro y corto, sin tono comercial ni enlaces de afiliado.

No se aceptan datos personales, credenciales ni instrucciones para atacar sistemas ajenos.

¿Has encontrado un fallo de seguridad en CIPHER? No abras un issue público: usa el aviso privado de GitHub (Security, Report a vulnerability).
