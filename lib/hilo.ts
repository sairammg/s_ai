import { createHash } from "crypto";

/**
 * La llave de un hilo: el md5 de la pregunta del reactivo.
 *
 * El banco no tiene ids —los reactivos se identifican por su texto—, así que
 * la pregunta ES la identidad. Se normalizan espacios antes de hashear para
 * que un cambio de saltos de línea en `contenido.json` no deje huérfanas las
 * conversaciones que el alumno ya pagó.
 */
export function claveHilo(pregunta: string): string {
  return createHash("md5").update(pregunta.trim().replace(/\s+/g, " ")).digest("hex");
}
