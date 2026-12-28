// npm install express helmet express-rate-limit zod
import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';

export const app = express();

// PROXIES: cuántos proxies hay delante de tu app (Vercel, nginx, Cloudflare…).
// Si pones de más, cualquiera puede falsear su IP y saltarse los límites.
// Si hay proxy y no lo pones, todo el mundo comparte la misma IP y el mismo límite.
app.set('trust proxy', process.env.PROXIES ? Number(process.env.PROXIES) : false);

app.use(helmet({
  contentSecurityPolicy: { directives: { frameAncestors: ["'none'"] } },
  // Empieza con 5 minutos. Súbelo cuando compruebes que todo tu dominio va por HTTPS.
  strictTransportSecurity: { maxAge: 300, includeSubDomains: false },
}));
app.use((req, res, next) => { req.id = randomUUID(); next(); });
app.use(express.json({ limit: '100kb' }));

// Los contadores viven en la memoria de este proceso. Si usas varios servidores o
// funciones sin servidor, añade un almacén común (por ejemplo, rate-limit-redis).
const limite = (maximo, extra = {}) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: maximo,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Prueba en unos minutos.' },
  ...extra,
});
app.use(limite(300));

const Acceso = z.strictObject({
  email: z.email().max(254),
  clave: z.string().min(1).max(200),
});

// Segundo límite por cuenta: frena a quien prueba claves desde muchas IP.
const porCuenta = limite(10, { keyGenerator: (req) => `cuenta:${String(req.body?.email).trim().toLowerCase().slice(0, 254)}` });

app.post('/acceso', limite(10), porCuenta, async (req, res) => {
  const datos = Acceso.safeParse(req.body);
  if (!datos.success) return res.status(400).json({ error: 'Revisa los datos enviados.' });
  // Aquí: busca la cuenta, verifica la clave y crea la sesión.
  // Responde lo mismo si el correo no existe que si la clave es incorrecta.
  res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
});

app.use((req, res) => res.status(404).json({ error: 'No encontrado.' }));

// El detalle va al registro; la persona recibe una referencia.
// No registres el objeto error entero: puede incluir el cuerpo de la petición.
app.use((error, req, res, next) => {
  const estado = error.status >= 400 && error.status < 500 ? error.status : 500;
  // En los 4xx no se guarda la pila: si el JSON llega mal, su mensaje trae trozos de lo enviado.
  console.error({ peticion: req.id, ruta: req.path, tipo: error.type, ...(estado === 500 && { pila: error.stack }) });
  if (res.headersSent) return next(error);
  res.status(estado).json({ error: 'No se pudo completar la petición.', referencia: req.id });
});

if (process.env.NODE_ENV !== 'test') app.listen(process.env.PORT ?? 3000);
