/**
 * A qué dirección pública redirigir desde una ruta del servidor.
 *
 * `new URL(req.url).origin` NO sirve detrás de un proxy: devuelve la dirección
 * interna donde escucha el contenedor (`0.0.0.0:3000` en Coolify), y el
 * navegador acaba en un enlace muerto. La cabecera que pone el proxy dice el
 * host real; la variable de entorno manda sobre las dos.
 *
 * Vive aquí porque el cálculo estaba copiado en `/auth/callback` y
 * `/auth/salir`, se arregló en una y la otra se quedó mandando a `0.0.0.0`
 * en cada cierre de sesión.
 */
export function origenPublico(req: Request, respaldo: string): string {
  const reenviado = req.headers.get("x-forwarded-host");
  const protocolo = req.headers.get("x-forwarded-proto") || "https";
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    (reenviado ? `${protocolo}://${reenviado}` : respaldo)
  ).replace(/\/+$/, "");
}
