/* ═══════════════════════════════════════════════════════════════════════════
   EL SERVICE WORKER · pantalla 17 del catálogo
   ───────────────────────────────────────────────────────────────────────────
   Sin esto, «sin conexión» en esta app es la página de error del navegador:
   ni siquiera carga para poder decir que no hay señal.

   ── TODO ES NETWORK-FIRST, Y NO ES PEREZA ────────────────────────────────

   Lo normal en un service worker es cache-first: responde del disco y va más
   rápido. Aquí no, y por dos razones que pesan más que la velocidad:

   1. UN SW CACHE-FIRST PUEDE DEJAR AL ALUMNO CLAVADO EN UNA VERSIÓN VIEJA.
      El día que se despliega un arreglo, quien ya tenía el SW sigue viendo el
      build anterior hasta que el caché caduque. En una app que se usa la
      semana del parcial, eso es peor que ir un poco más lento.

   2. EN DESARROLLO ROMPE EL RECARGADO EN CALIENTE. Con network-first, las
      peticiones de HMR van a la red como siempre y el SW no estorba, así que
      esto se puede probar en local en vez de solo en producción.

   El caché solo se usa cuando la red FALLA. Es una red de seguridad, no un
   atajo.

   ── QUÉ SE GUARDA Y QUÉ NO ───────────────────────────────────────────────

   De las rutas de API solo `/api/contenido`, que es el banco: sin él no hay
   nada que responder sin señal. Hay que decir lo que eso significa: el banco
   queda escrito en el disco del navegador, legible desde las herramientas de
   desarrollo. Hoy ya viaja al navegador en cada carga —se ve en la pestaña de
   red— así que lo que cambia es que PERSISTE, no que se pueda ver. A cambio,
   se borra entero al cerrar sesión (ver el mensaje `limpiar`), que es lo que
   evita que quede en una laptop prestada.

   NUNCA se guardan las rutas que dependen de quién eres o que cobran:
   `/api/me`, `/api/progreso`, `/api/plan`, `/api/notas`, `/api/chat`,
   `/api/explicar`… Una respuesta cacheada de `/api/me` le enseñaría a la
   siguiente persona la sesión de la anterior.
   ═══════════════════════════════════════════════════════════════════════════ */

const CACHE = "sai-v2";

/** Lo único de `/api/` que se guarda. */
const API_CACHEABLE = "/api/contenido";

self.addEventListener("install", (e) => {
  // Sin precarga: el caché se llena con lo que el alumno de verdad abre. Una
  // lista de precarga es una lista que se queda desactualizada sola.
  e.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      // Fuera los cachés de versiones anteriores.
      const nombres = await caches.keys();
      await Promise.all(nombres.filter((n) => n !== CACHE).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

/** Cerrar sesión borra el banco del disco. Lo dispara la app. */
self.addEventListener("message", (e) => {
  if (e.data?.tipo === "limpiar") {
    e.waitUntil(caches.keys().then((ns) => Promise.all(ns.map((n) => caches.delete(n)))));
  }
});

function seGuarda(url, req) {
  if (req.method !== "GET") return false;
  if (url.origin !== self.location.origin) return false;
  // Nada de HMR ni de las rutas internas del dev server.
  if (url.pathname.startsWith("/_next/webpack-hmr")) return false;
  if (url.pathname.startsWith("/__next")) return false;
  if (url.pathname.startsWith("/api/")) return url.pathname === API_CACHEABLE;
  return true;
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;

  e.respondWith(
    (async () => {
      try {
        const red = await fetch(e.request);
        /* Solo se guardan las respuestas BUENAS. Cachear un 401 dejaría al
           alumno con «no has iniciado sesión» guardado en el disco, y ese
           error sobreviviría a volver a entrar. */
        if (red.ok && seGuarda(url, e.request)) {
          const copia = red.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copia)).catch(() => {});
        }
        return red;
      } catch {
        /* `ignoreSearch` NO es un detalle: sin él la cadena de consulta parte
           el caché en pedazos. Se guardó `/app/casos?sw=1788…` y al abrir
           `/app/casos` a secas no había coincidencia, así que el service worker
           se quedaba sin nada que servir y salía la página de error — con la
           copia buena guardada al lado. Comprobado con el servidor parado.

           Es seguro aquí porque ninguna de las rutas que se guardan usa la
           cadena para decidir qué devuelve: `/api/contenido` no lee parámetros
           y las páginas de la app tampoco —la zona va en la ruta—. */
        const guardada = await caches.match(e.request, { ignoreSearch: true });
        if (guardada) return guardada;

        /* Una navegación sin nada guardado: se intenta cualquier página de la
           app, que es lo que casi seguro sí está —la app entera se pinta en el
           cliente, así que sirve cualquiera—. Si tampoco, cae al error del
           navegador, que al menos dice la verdad. */
        if (e.request.mode === "navigate") {
          const c = await caches.open(CACHE);
          for (const req of await c.keys()) {
            if (new URL(req.url).pathname.startsWith("/app")) {
              const copia = await c.match(req);
              if (copia) return copia;
            }
          }
        }
        throw new Error("sin red y sin copia");
      }
    })(),
  );
});
