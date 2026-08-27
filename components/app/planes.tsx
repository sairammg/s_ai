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
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />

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
const HOJA = `
.sai-planes-cabeza { margin-bottom: 32px; max-width: var(--sai-tipo-medida); }
.sai-planes-titulo {
  margin: 0;
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-display-m);
  font-weight: var(--sai-tipo-peso-display);
  letter-spacing: var(--sai-tipo-interletra-display-m);
  line-height: var(--sai-tipo-display-m-interlinea);
  color: var(--sai-color-tinta);
}
.sai-planes-entrada {
  margin: 12px 0 0;
  font-size: var(--sai-tipo-cuerpo);
  line-height: var(--sai-tipo-cuerpo-interlinea);
  color: var(--sai-color-texto-medio);
}

/* Tres columnas iguales. \`minmax(min(300px, 100%), 1fr)\` y no \`minmax(300px,
   1fr)\`: un mínimo fijo NO se encoge, así que en una ventana de 360 la
   tarjeta seguiría midiendo 300 más el relleno y la página se desplazaría de
   lado. Ya nos pasó una vez en el temario. */
.sai-planes-rejilla {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr));
  gap: 20px;
  align-items: stretch;
}

/* ── La pestaña del distintivo ──────────────────────────────────────────── */
.sai-plan-pestana {
  display: flex;
  justify-content: center;
  /* Alto fijo aunque esté vacía: es lo que mantiene las tres tarjetas
     empezando a la misma altura. */
  min-height: 32px;
  align-items: flex-end;
}
.sai-plan-pestana span {
  display: inline-flex;
  align-items: center;
  height: 28px;
  padding: 0 12px;
  /* Redonda arriba y recta abajo: se apoya en la tarjeta en vez de flotar
     encima. Es lo que la hace leer como pestaña y no como otra píldora. */
  border-radius: 999px 999px 0 0;
  background: var(--sai-color-azul-050);
  color: var(--sai-color-azul-900);
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-eyebrow);
  font-weight: var(--sai-tipo-peso-titulo);
  letter-spacing: var(--sai-tipo-interletra-eyebrow);
  text-transform: uppercase;
}

/* ── La tarjeta ─────────────────────────────────────────────────────────── */
.sai-plan-caja {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 24px;
  border-radius: var(--sai-radio-card);
  background: var(--sai-color-papel);
  box-shadow: 0 0 0 1px var(--sai-color-filo);
}
/* La que manda: sube un plano y cambia el filo por el acento. Dos señales que
   dicen lo mismo, que es lo que hace que se lea sin leerla. */
.sai-plan[data-manda=si] .sai-plan-caja {
  box-shadow: 0 0 0 2px var(--sai-color-azul-600), var(--sai-sombra-2);
}
.sai-plan[data-manda=si] .sai-plan-pestana span {
  background: var(--sai-color-azul-600);
  color: var(--sai-color-sobre-fuego);
}

.sai-plan-nombre {
  margin: 0;
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-titulo);
  font-weight: var(--sai-tipo-peso-titulo);
  letter-spacing: var(--sai-tipo-interletra-titulo);
  color: var(--sai-color-tinta);
}
.sai-plan-que {
  margin: 8px 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-s-interlinea);
  color: var(--sai-color-apagado);
}

/* El precio: la cifra en peso de DATO, no de display. Los datos de esta app
   van en 300 —el dominio, la cuenta regresiva— y un precio es un dato. En
   peso 700 competiría con el titular de la pantalla. */
.sai-plan-precio {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-top: 20px;
}
.sai-plan-cifra {
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-dato);
  font-weight: var(--sai-tipo-peso-dato);
  letter-spacing: var(--sai-tipo-interletra-dato);
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-tinta);
}
.sai-plan-moneda {
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado);
}
.sai-plan-pago {
  margin: 8px 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado-claro);
}

.sai-plan-lista {
  list-style: none;
  margin: 20px 0 0;
  padding: 0;
  display: grid;
  gap: 12px;
}
/* La palomita se alinea con el PRIMER RENGLÓN del texto, no con la viñeta
   entera: en una de dos líneas quedaría a media altura.
   El alto sale de la fórmula —tamaño x interlínea— y no de un empujón a ojo.
   Llegué a escribir «marginTop: 2» y el linter lo marcó con razón: un 2 no
   está en la escala, y sobre todo deja de alinear en cuanto alguien toque la
   interlínea del cuerpo. Derivado, se corrige solo. */
.sai-plan-palomita {
  flex: none;
  display: flex;
  align-items: center;
  height: calc(var(--sai-tipo-cuerpo-s) * var(--sai-tipo-cuerpo-s-interlinea));
  color: var(--sai-color-azul-600);
}
.sai-plan-lista li {
  display: flex;
  gap: 8px;
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-s-interlinea);
  color: var(--sai-color-texto-medio);
}

.sai-planes-pie {
  margin: 20px 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado-claro);
}
.sai-planes-pie strong { color: var(--sai-color-texto-medio); font-weight: var(--sai-tipo-peso-titulo); }

/* En el teléfono las tres se apilan y la que manda deja de estar «en medio»:
   ahí el orden manda más que la posición, así que sube al principio. */
@media (max-width: 720px) {
  .sai-planes-rejilla { gap: 12px; }
  .sai-plan[data-manda=si] { order: -1; }
}
`;
