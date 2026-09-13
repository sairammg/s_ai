"use client";

import * as React from "react";
import { Icon } from "@/components/sai";
import { PLANES, enlaceWhatsApp, precioLargo, type Plan } from "@/lib/planes";

/**
 * El panel de planes.
 *
 * ── De dónde sale la forma ─────────────────────────────────────────────────
 *
 * De la pantalla de planes de Sketchy: tres tarjetas en fila, cada una con un
 * distintivo en pestaña arriba, el precio grande, lo que incluye en viñetas y
 * un botón por tarjeta. La del medio va elevada.
 *
 * Eso último es lo único que de verdad hace trabajo. Tres tarjetas idénticas
 * obligan al alumno a comparar nueve viñetas antes de decidir; una elevada
 * entre dos planas contesta «esta» sin escribir «recomendada». Por eso el
 * `manda` está en los datos y no en el diseño: es una decisión de negocio,
 * no de maquetación.
 *
 * ── Lo que NO se copió ─────────────────────────────────────────────────────
 *
 * Sketchy vende suscripciones y sus niveles son duraciones —6, 12, 24 meses—
 * con el precio partido «por mes». Aquí no aplica: el parcial es el 11 de
 * septiembre y no hay horizonte que repartir. Los niveles son de ALCANCE, y
 * el precio va entero porque es un pago único. Repartirlo por mes sería
 * inventarle una mensualidad a algo que no la tiene.
 *
 * ── El pago ────────────────────────────────────────────────────────────────
 *
 * Ninguna tarjeta cobra: las tres abren WhatsApp con el plan escrito y el
 * avance del alumno. Es el flujo que ya funciona —el saldo y el acceso entran
 * por código— y meter aquí un cobro sería construir una pasarela a quince
 * días del examen para vender lo que ya se vende por mensaje.
 */

function Palomita() {
  return (
    <span aria-hidden className="plan-palomita">
      <Icon name="correcto" size={15} />
    </span>
  );
}

function Tarjeta({
  plan,
  ctx,
}: {
  plan: Plan;
  ctx: { dominio?: number | null; foco?: string | null };
}) {
  /* EL QUE MANDA lleva la malla clara del catálogo, que es como su pantalla de
     plan marca la opción de pago. Los otros van en tarjeta normal. La regla de
     la malla se respeta: encima va tinta, nunca blanco. */
  return (
    <div className={`card plan${plan.manda ? " soft-grad" : ""}`}>
      <div className="plan-cabeza">
        <span className="h-sm">{plan.nombre}</span>
        {plan.distintivo && <span className="pill">{plan.distintivo}</span>}
      </div>

      <p className="tiny plan-que">{plan.que}</p>

      <div className="plan-precio">
        <span className="num">${plan.precio}</span>
        <span className="tiny">MXN · un solo pago</span>
      </div>

      <ul className="plan-lista">
        {plan.incluye.map((linea) => (
          <li key={linea}>
            <Palomita />
            <span>{linea}</span>
          </li>
        ))}
      </ul>

      {/* El botón se empuja al fondo para que los tres queden alineados aunque
          una tarjeta tenga una viñeta más larga.

          Solo el plan que manda lleva el relleno: dos botones en tinta lado a
          lado se anulan (regla 9) y la tarjeta elevada ya está contestando
          «esta». El otro va en línea, a la misma altura y con el mismo radio. */}
      {/* Enlace de verdad, no `window.open`: en el teléfono la ventana que abre
          un script se bloquea a veces y el alumno se quedaba sin WhatsApp. */}
      <a
        className={`btn ${plan.manda ? "btn-dark" : "btn-line"} btn-bloque plan-cta`}
        href={enlaceWhatsApp(plan, ctx)}
        target="_blank"
        rel="noopener"
      >
        Pedirlo por WhatsApp
      </a>
    </div>
  );
}

export function Planes({
  dominio = null,
  foco = null,
  titulo = "Elige hasta dónde quieres llegar",
  entrada = "Un pago, sin renovación. El acceso entra por código y no vence antes del examen.",
}: {
  dominio?: number | null;
  foco?: string | null;
  titulo?: string;
  entrada?: string;
}) {
  const ctx = { dominio, foco };
  return (
    <section>
      <div className="view-head">
        <h2 className="h-lg">{titulo}</h2>
        <p>{entrada}</p>
      </div>

      <div className="planes-rejilla">
        {PLANES.map((p) => (
          <Tarjeta key={p.id} plan={p} ctx={ctx} />
        ))}
      </div>

      <p className="tiny planes-pie">
        ¿Ya tienes un código? Canjéalo en <strong>Cuenta</strong>. Los precios
        son de apertura y aplican al semestre en curso.
      </p>
    </section>
  );
}

/* La hoja vive en `app/estilos/pantallas/planes.css` desde la Fase 2. Aquí
   había un comentario que decía que iba «dentro de este archivo, como en
   panel.tsx y chat.tsx»: era cierto antes de esa fase y se quedó escrito. */
