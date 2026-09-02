"use client";

import * as React from "react";
import { Icon } from "@/components/sai";
import { BotonVivo } from "@/components/app/boton-vivo";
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
    <span aria-hidden className="sai-plan-palomita">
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
  return (
    <div
      data-manda={plan.manda ? "si" : undefined}
      className="sai-plan"
      style={{
        display: "flex",
        flexDirection: "column",
        // El distintivo cuelga por fuera del filo superior, así que la tarjeta
        // no puede recortar. `overflow: visible` es explícito porque la Card
        // del paquete recorta y aquí no se usa por eso mismo.
        overflow: "visible",
      }}
    >
      {/* La pestaña. Va en el flujo y no en absoluto: en absoluto habría que
          reservarle hueco con un margen a ojo, y ese hueco se desalinea en
          cuanto cambie el tipo. Aquí la fila existe siempre —vacía en las que
          no llevan distintivo— así que las tres tarjetas empiezan a la misma
          altura sin un solo número mágico. */}
      <div className="sai-plan-pestana">
        {plan.distintivo ? <span>{plan.distintivo}</span> : null}
      </div>

      <div className="sai-plan-caja">
        <h3 className="sai-plan-nombre">{plan.nombre}</h3>
        <p className="sai-plan-que">{plan.que}</p>

        <div className="sai-plan-precio">
          <span className="sai-plan-cifra">${plan.precio}</span>
          <span className="sai-plan-moneda">MXN</span>
        </div>
        <p className="sai-plan-pago">un solo pago, sin renovación</p>

        <ul className="sai-plan-lista">
          {plan.incluye.map((linea) => (
            <li key={linea}>
              <Palomita />
              <span>{linea}</span>
            </li>
          ))}
        </ul>

        {/* El botón se empuja al fondo para que los tres queden alineados
            aunque una tarjeta tenga una viñeta más larga. */}
        <div style={{ marginTop: "auto", paddingTop: 20 }}>
          <BotonVivo
            texto="Pedirlo por WhatsApp"
            onClick={() => window.open(enlaceWhatsApp(plan, ctx), "_blank", "noopener")}
            style={{ width: "100%" }}
          />
        </div>
      </div>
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
    <section className="sai-planes">

      <header className="sai-planes-cabeza">
        <h2 className="sai-planes-titulo">{titulo}</h2>
        <p className="sai-planes-entrada">{entrada}</p>
      </header>

      <div className="sai-planes-rejilla">
        {PLANES.map((p) => (
          <Tarjeta key={p.id} plan={p} ctx={ctx} />
        ))}
      </div>

      <p className="sai-planes-pie">
        ¿Ya tienes un código? Canjéalo en <strong>Cuenta</strong>. Los precios
        son de apertura y aplican al semestre en curso.
      </p>
    </section>
  );
}

/**
 * La hoja va aquí dentro, como en `panel.tsx` y `chat.tsx`: `:hover`, las
 * consultas de medio y los pseudo-elementos no caben en el atributo `style`.
 *
 * Sin comillas invertidas en el contenido: esto es una plantilla literal y una
 * comilla invertida la cerraría a media hoja.
 */
