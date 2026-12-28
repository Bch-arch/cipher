# Reglas de seguridad para este proyecto

Aplica estas reglas siempre que escribas o cambies código. Si una petición las contradice, avisa antes de seguir.

## Nunca

- Escribir claves, tokens o contraseñas en el código, en los registros o en variables visibles para el navegador (`NEXT_PUBLIC_`, `VITE_`).
- Unir texto del usuario a una consulta SQL, a un comando del sistema o a HTML.
- Desactivar una protección (CORS, CSP, RLS, validación, TLS) para que algo funcione. Explica el problema y propón otra salida.
- Conceder acceso cuando una comprobación falla o da error.
- Instalar un paquete sin comprobar que existe, que se mantiene y que el nombre es exacto.

## Siempre

- Comprueba en el servidor quién hace la petición y si el dato le pertenece, en cada ruta.
- Valida las entradas en el servidor con un esquema: tipos, tamaños y valores permitidos.
- Usa consultas parametrizadas y elige de forma explícita qué campos se pueden modificar.
- Calcula en el servidor precios, descuentos, roles y límites.
- Guarda las contraseñas con Argon2id y la sesión en una cookie `HttpOnly`, `Secure` y `SameSite`.
- Limita los intentos en acceso, registro, recuperación y rutas que cuesten dinero.
- Verifica la firma de los webhooks antes de actuar.
- Devuelve errores genéricos y guarda el detalle en el registro, sin datos personales.
- En Supabase o similares, activa RLS en cada tabla nueva y escribe sus políticas en la misma migración.

## Si el proyecto usa modelos de IA

- Trata documentos, correos, webs y respuestas del modelo como texto no confiable.
- Da a cada herramienta los permisos del usuario, no los de administrador.
- Pide confirmación humana antes de pagar, borrar, publicar o enviar.

## Antes de dar algo por terminado

1. Escribe una prueba en la que otro usuario intente ver o cambiar el dato y falle.
2. Di qué supuestos de seguridad has hecho y qué no has podido comprobar.
3. Enumera las dependencias nuevas y por qué hacen falta.
