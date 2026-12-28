// npm install argon2
import argon2 from 'argon2';

// Mínimos que recomienda OWASP para Argon2id. Súbelos si tu servidor lo aguanta.
const opciones = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 };

// Se usa cuando la cuenta no existe, para que la respuesta tarde lo mismo.
const HASH_FALSO = await argon2.hash('cuenta-inexistente', opciones);

export const crearHash = (clave) => argon2.hash(clave, opciones);

export async function verificarClave(hashGuardado, clave) {
  const correcta = await argon2.verify(hashGuardado ?? HASH_FALSO, clave);
  if (!hashGuardado || !correcta) return { correcta: false };
  // Si subiste los parámetros, guarda el hash nuevo al entrar.
  const hashNuevo = argon2.needsRehash(hashGuardado, opciones) ? await crearHash(clave) : null;
  return { correcta: true, hashNuevo };
}
