/**
 * El origen público del sitio, que es a donde vuelve el enlace mágico.
 *
 * `window.location.origin` no sirve solo: si levantas el dev server y abres
 * `http://0.0.0.0:3000`, el correo llega apuntando a 0.0.0.0, que es una
 * dirección para *escuchar*, no para visitar. Safari la rechaza en seco
 * ("puerto de red restringido", WebKitErrorDomain:103).
 *
 * Orden: la variable de entorno manda; si no está, el origen del navegador
 * con 0.0.0.0 corregido a localhost.
 */
export function sitio(): string {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/+$/, "");
  if (typeof window === "undefined") return "";
  return window.location.origin.replace("//0.0.0.0", "//localhost");
}
