"use client";

import * as React from "react";
import { EmptyState } from "@/components/sai";

/**
 * EL ESTADO DE FALLO, HONESTO.
 *
 * ── EL BUG QUE ESTO ARREGLA ────────────────────────────────────────────────
 *
 * Cinco pantallas pedían el banco al servidor y, si la petición fallaba, caían
 * en su estado de VACÍO. Medido:
 *
 *   casos         .catch(() => setFase("sin-casos"))   → «este tema no tiene casos»
 *   dxdle         .catch(() => setFase("sin-casos"))   → «no hay casos»
 *   flashcards    .catch(() => setEstado("vacio"))     → «no hay tarjetas»
 *   repaso        .catch(() => setFase("config"))      → configura tu repaso, con el banco vacío
 *   contrarreloj  .catch(() => setFase("listo"))       → LISTO PARA JUGAR, con cero preguntas
 *
 * O sea que a un alumno con el wifi caído la app le decía que el tema que
 * eligió no tiene contenido. Eso no es un estado feo: es una MENTIRA, y encima
 * una que lo manda a hacer lo contrario de lo que necesita — «prueba otro
 * tema» cuando lo que hay que hacer es reintentar, o volver a entrar si lo que
 * venció fue la sesión.
 *
 * El caso de `contrarreloj` era el peor: se ponía en «listo», el alumno tocaba
 * «empezar» y arrancaba una partida de noventa segundos sin una sola pregunta.
 *
 * `practica.tsx` ya lo hacía bien —distinguía «sesion» de «red» y ofrecía la
 * acción correcta en cada caso—, así que esto no inventa nada: generaliza lo
 * que una de las seis ya tenía resuelto.
 *
 * ── POR QUÉ IMPORTA DISTINGUIR SESIÓN DE RED ──────────────────────────────
 *
 * Son dos problemas del alumno distintos y con dos salidas distintas. Si lo
 * que venció fue la sesión, reintentar no arregla nada: hay que volver a
 * entrar. Si lo que falló fue la red, mandarlo al login lo saca de la app y le
 * hace perder lo que estaba haciendo. Ofrecer el botón equivocado cuesta el
 * doble de tiempo justo cuando ya está molesto.
 */

export type MotivoFallo = "red" | "sesion";

/**
 * Traduce lo que devolvió `fetch` a un motivo.
 *
 * El 401 es la única señal fiable de sesión vencida: el servidor la manda
 * cuando la cookie ya no vale. Todo lo demás —un 500, un timeout, el wifi
 * caído— se cuenta como red, porque para el alumno son el mismo problema y
 * tienen la misma salida.
 */
export function motivoDeError(e: unknown): MotivoFallo {
  return (e as Error)?.message === "sesion" ? "sesion" : "red";
}

/** Lánzalo dentro del `then` del fetch para que el `catch` sepa distinguir. */
export function comprobarRespuesta(r: Response): Response {
  if (!r.ok) throw new Error(r.status === 401 ? "sesion" : "red");
  return r;
}

export function EstadoFallo({
  motivo,
  /**
   * Qué estaba intentando cargar.
   *
   * EN SINGULAR, siempre. El título es «No se pudo cargar {que}», y con un
   * plural sale «No se pudo cargar las preguntas», que está mal concordado.
   * Con «el contrarreloj», «tu mazo» o «este tema» la frase cierra sola.
   */
  que = "el contenido",
  /** Si la pantalla sabe volver a intentarlo sin recargar, pásalo. */
  onReintentar,
}: {
  motivo: MotivoFallo;
  que?: string;
  onReintentar?: () => void;
}) {
  const sesion = motivo === "sesion";
  return (
    <EmptyState
      level={0}
      title={sesion ? "Tu sesión se venció" : `No se pudo cargar ${que}`}
      description={
        sesion
          ? "Vuelve a entrar y sigues justo donde estabas."
          : "Revisa tu conexión y vuelve a intentarlo. Lo que ya resolviste está guardado."
      }
      action={
        /* `.btn.btn-dark` y no `Button secundaria`: es la ÚNICA acción de la
           pantalla, y la regla 11 no monta ya el botón del paquete. */
        <button
          type="button"
          className="btn btn-dark"
          onClick={() => {
            if (sesion) { window.location.href = "/entrar"; return; }
            if (onReintentar) { onReintentar(); return; }
            window.location.reload();
          }}
        >
          {sesion ? "Entrar de nuevo" : "Reintentar"}
        </button>
      }
    />
  );
}
