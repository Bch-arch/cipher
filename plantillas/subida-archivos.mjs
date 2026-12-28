// npm install multer file-type
import { randomUUID } from 'node:crypto';
import { fileTypeFromBuffer } from 'file-type';
import multer from 'multer';

const PERMITIDOS = new Map([['image/jpeg', 'jpg'], ['image/png', 'png'], ['image/webp', 'webp']]);

const lector = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 5, parts: 6, fieldSize: 10 * 1024 },
}).single('archivo');

export const recibir = (req, res, next) => lector(req, res, (error) => {
  // Multer no pone código HTTP: sin esto, un archivo grande saldría como error 500.
  if (error instanceof multer.MulterError) error.status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
  next(error);
});

// Úsalo así: app.post('/fotos', requiereSesion, recibir, async (req, res) => { … })
export async function prepararArchivo(archivo) {
  if (!archivo) throw Object.assign(new Error('Falta el archivo'), { status: 400 });
  // Mira el contenido real: la extensión y el tipo que envía el navegador se pueden falsear.
  const tipo = await fileTypeFromBuffer(archivo.buffer);
  const extension = PERMITIDOS.get(tipo?.mime);
  if (!extension) throw Object.assign(new Error('Tipo no permitido'), { status: 415 });
  // Nombre nuevo: nunca uses el original para la ruta.
  return { nombre: `${randomUUID()}.${extension}`, tipo: tipo.mime, contenido: archivo.buffer };
}
// Para fotos públicas, vuelve a codificar la imagen (por ejemplo, con sharp): elimina la
// ubicación y otros datos ocultos. Guárdala en un almacén privado (S3, R2, Supabase Storage) y sírvela con enlaces firmados.
