"use client";

import * as React from "react";
import { Button } from "@/components/sai";

/**
 * SIN CONEXIÓN · pantalla 17 del catálogo.
 *
 * Hace dos cosas: registra el service worker y avisa cuando no hay señal.
 *
 * ── Por qué es una franja y no la pantalla completa ───────────────────────
 *
 * El catálogo lo dibuja como pantalla entera. Tomar la app entera al perder la
 * señal sería hostil, y además falso: con el banco ya guardado el alumno PUEDE
 * seguir respondiendo, y cada respuesta se encola y sube sola al volver —eso
 * ya funcionaba antes de esto, lo hace `progreso.ts`—. Taparle la sesión para
 * decirle que no hay internet le quitaría justo lo que sí puede hacer.
 *
 * La pantalla completa del catálogo es la que sirve el service worker cuando
 * NO hay nada guardado: ahí sí no se puede hacer nada, y es el navegador quien
 * decide, no este componente.
 *
 * La franja lleva las dos acciones del catálogo. «Seguir sin conexión» la
 * cierra: es un aviso, no un permiso.
 */
export function Conexion() {
  const [fuera, setFuera] = React.useState(false);
  const [cerrada, setCerrada] = React.useState(false);
  const [probando, setProbando] = React.useState(false);

  React.useEffect(() => {
    /*
     * EL MODO SIN CONEXIÓN SALE APAGADO, y se enciende con una variable.
     *
     * Decisión de Sairam para el primer despliegue. El motivo es el que ya
     * estaba escrito en `sw.js`: para poder estudiar sin señal hay que guardar
     * el banco en el disco del navegador, y el banco es contenido de PAGO.
     * Se borra al cerrar sesión, pero mientras la sesión dure queda ahí.
     *
     * APAGAR NO ES SOLO DEJAR DE REGISTRARLO. Un service worker ya instalado
     * sigue controlando la página para siempre, aunque el código que lo
     * registraba desaparezca: quien lo tenga —yo mismo se lo instalé a Sairam
     * al probarlo— seguiría sirviéndose del caché de una versión vieja. Así
     * que apagado significa DESREGISTRAR y borrar lo guardado.
     *
     * Para encenderlo: NEXT_PUBLIC_SIN_CONEXION=1 en el entorno.
     */
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NEXT_PUBLIC_SIN_CONEXION !== "1") {
      void navigator.serviceWorker.getRegistrations()
        .then((rs) => Promise.all(rs.map((r) => r.unregister())))
        .then((quitados) => { if (quitados.some(Boolean)) limpiarCache(); })
        .catch(() => {});
      return;
    }

    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Sin SW la app funciona igual; solo pierde el modo sin conexión.
    });

    /* `navigator.onLine` NO se lee en el render: en el servidor no existe, y
       leerlo durante el primer pintado del cliente da un desajuste de
       hidratación —ya costó tres en el plan—. Se lee aquí, después. */
    const mirar = () => {
      const sinRed = !navigator.onLine;
      setFuera(sinRed);
      // Volver a tener señal reabre el aviso la próxima vez que se caiga.
      if (!sinRed) setCerrada(false);
    };
    mirar();
    window.addEventListener("online", mirar);
    window.addEventListener("offline", mirar);
    return () => {
      window.removeEventListener("online", mirar);
      window.removeEventListener("offline", mirar);
    };
  }, []);

  async function reintentar() {
    setProbando(true);
    try {
      /* `navigator.onLine` miente con generosidad: dice `true` con wifi
         conectado pero sin salida. Se pregunta al servidor de verdad. */
      await fetch("/api/me", { cache: "no-store" });
      setFuera(false);
      setCerrada(false);
    } catch {
      // Sigue sin haber. El aviso se queda.
    } finally {
      setProbando(false);
    }
  }

  if (!fuera || cerrada) return null;

  return (
    <div className="sin-conexion" role="status" aria-live="polite">
      <span className="sin-conexion-punto" aria-hidden />
      <p>
        <b>Sin conexión.</b> Lo que resuelvas se guarda y se sincroniza al
        volver la señal. El tutor y las materias que no hayas abierto no
        funcionan sin ella.
      </p>
      <button type="button" className="btn btn-line btn-sm" onClick={reintentar} disabled={probando}>
        {probando ? "Probando…" : "Reintentar"}
      </button>
      {/* La salida va en `Button texto` (regla 11), no en `.btn-ghost`, que
          es una clase de la hoja de Acceso y no de la familia común. */}
      <Button variant="texto" size="chico" onClick={() => setCerrada(true)}>
        Seguir sin conexión
      </Button>
    </div>
  );
}

/**
 * Borra lo que el service worker guardó.
 *
 * La llama el cierre de sesión: el banco es contenido de pago y no puede
 * quedarse en el disco de una laptop prestada después de salir.
 */
export function limpiarCache() {
  if (typeof navigator === "undefined") return;
  navigator.serviceWorker?.controller?.postMessage({ tipo: "limpiar" });
  /* Y por si el SW no está controlando la página todavía —primera visita,
     recarga dura— se borra también desde aquí. */
  if (typeof caches !== "undefined") {
    void caches.keys().then((ns) => Promise.all(ns.map((n) => caches.delete(n)))).catch(() => {});
  }
}
