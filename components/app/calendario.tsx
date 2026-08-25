"use client";

import * as React from "react";
import {
  FECHA_PARCIAL,
  claveDia,
  nombreMes,
  semanasDelMes,
  type Actividad,
} from "@/lib/agenda";

/**
 * El mes, con los días que sí practicaste marcados y el parcial señalado.
 *
 * No es un calendario de citas: es el registro de lo que hiciste. Un día se
 * llena si hubo al menos un reactivo, y la intensidad sube con la cantidad —
 * cinco reactivos se ven distinto de treinta.
 *
 * El sistema no trae calendario, así que se dibuja con sus tokens y su escala.
 *
 * ── Qué cambió en el rediseño ──────────────────────────────────────────────
 *
 * **1. El relleno fuerte reprobaba contraste en los dos modos, al revés.**
 * La celda se pintaba de azul 600 hasta el 100% y el número invertía a papel
 * pasando el 50%. En claro, papel sobre `azul-600` daba **4.46:1** — fallaba
 * el mínimo por cuatro centésimas, que es peor que fallar por mucho porque
 * nadie lo mira dos veces. En nocturno `azul-600` es un verdeazul CLARO
 * (#6FB8B0) y los tramos intermedios se quedaban con `apagado` encima:
 * **2.28:1**.
 *
 * (Ese 4.46 ya no existe: al retemplar los cortes 600 en `sai/color.css` el
 * azul bajó a #1F6D68 y ahora da **5.86:1**. El tope de abajo se queda igual,
 * porque la razón que lo sostiene es la de NOCTURNO, y en nocturno el 600 no
 * se movió.)
 *
 * El arreglo no es elegir otra tinta por modo —eso son dos reglas que se
 * desincronizan— sino **topar la intensidad en 0.55**. Con ese tope, la tinta
 * del modo activo pasa en toda la escala y en los dos modos: 7.42:1 en claro
 * y 5.16:1 en nocturno —remedidos con el azul nuevo—, sin una sola condición
 * de color. La gradación de cuatro
 * pasos se conserva; lo único que se pierde es el azul a plena fuerza, que
 * además contradecía la regla 3 del CLAUDE.md.
 *
 * **2. Las flechas de mes medían 18×20 px.** El área de toque mínima es 44 y
 * eran los únicos controles del calendario. Ahora miden 44×44 y responden al
 * cursor y a la presión.
 *
 * **3. La rejilla ya no se le lee al lector de pantalla.** Eran ~35 números
 * sueltos sin nombre —«1, 2, 3, 4…»— cuya única información real vivía en un
 * atributo `title` que en táctil no existe. La rejilla pasa a ser lo que es,
 * un mapa de calor decorativo, y el dato se dice con palabras debajo: cuántos
 * días llevas practicados este mes. Eso también le sirve a quien sí lo ve.
 */

const DIAS = ["D", "L", "M", "M", "J", "V", "S"];

/**
 * Cuánto se tiñe un día. El tope de 0.55 es el que sostiene el contraste del
 * número en los dos modos; ver el comentario de arriba.
 */
function intensidad(intentos: number): number {
  if (intentos === 0) return 0;
  if (intentos < 5) return 0.2;
  if (intentos < 15) return 0.35;
  if (intentos < 30) return 0.45;
  return 0.55;
}

const HOJA = `
/* La flecha de mes: 44×44, que es el mínimo del dedo, con el glifo centrado. */
.sai-cal-mes {
  display: grid;
  place-items: center;
  width: var(--sai-espacio-tactil);
  height: var(--sai-espacio-tactil);
  border: 0;
  background: transparent;
  border-radius: var(--sai-radio-xs);
  color: var(--sai-color-apagado);
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-titulo);
  line-height: 1;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition:
    background var(--sai-tiempo-hover) var(--sai-curva),
    color var(--sai-tiempo-hover) var(--sai-curva),
    transform var(--sai-tiempo-presion) var(--sai-curva);
}

/* El hover detrás de la consulta de medio: en táctil el navegador finge un
   hover que no se retira hasta el siguiente toque, y la flecha se queda
   encendida. El dedo tiene su propio estado, el de presión. */
@media (hover: hover) and (pointer: fine) {
  .sai-cal-mes:hover {
    background: var(--sai-color-relleno);
    color: var(--sai-color-tinta);
  }
}

.sai-cal-mes:active { transform: scale(.92); }

@media (prefers-reduced-motion: reduce) {
  .sai-cal-mes { transition: none; }
  .sai-cal-mes:active { transform: none; }
}
`;

export function Calendario({ actividad }: { actividad: Actividad }) {
  const [ancla, setAncla] = React.useState(() => new Date());
  const semanas = React.useMemo(() => semanasDelMes(ancla), [ancla]);
  const hoy = claveDia();

  function mover(n: number) {
    const f = new Date(ancla);
    f.setMonth(f.getMonth() + n);
    setAncla(f);
  }

  /**
   * Cuántos días de ESTE mes tienen al menos un reactivo.
   *
   * Es el mismo dato que pinta la rejilla, dicho en palabras: lo que la
   * rejilla comunica de un vistazo y un lector de pantalla no podía leer.
   */
  const practicados = React.useMemo(
    () =>
      semanas
        .flat()
        .filter((clave) => clave && (actividad[clave]?.intentos ?? 0) > 0).length,
    [semanas, actividad],
  );

  const celda: React.CSSProperties = {
    aspectRatio: "1",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "var(--sai-tipo-eyebrow)",
    fontVariantNumeric: "tabular-nums",
    borderRadius: "var(--sai-radio-xs)",
  };

  return (
    // El tope de ancho es para el teléfono: ahí la columna deja de medir 260 y
    // ocupa la pantalla entera, y una rejilla de siete columnas estiradas a
    // 700 px son celdas del tamaño de un botón para un dato que se consulta.
    <div style={{ maxWidth: "var(--sai-espacio-lateral)" }}>
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />

      {/* El mes es el rótulo de este tramo: por eso el tramo no lleva otro
          encima. Un calendario que ya escribe «Agosto de 2026» no necesita que
          alguien le ponga «TUS DÍAS» arriba en mayúsculas. */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
        <span
          style={{
            fontSize: "var(--sai-tipo-cuerpo-s)",
            color: "var(--sai-color-tinta)",
          }}
        >
          {nombreMes(ancla)}
        </span>
        <span style={{ marginLeft: "auto", display: "flex" }}>
          <button type="button" className="sai-cal-mes" onClick={() => mover(-1)} aria-label="Mes anterior">‹</button>
          <button type="button" className="sai-cal-mes" onClick={() => mover(1)} aria-label="Mes siguiente">›</button>
        </span>
      </div>

      {/* Mapa de calor: se ve, no se lee. El dato va escrito debajo. */}
      <div
        aria-hidden
        style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}
      >
        {DIAS.map((d, i) => (
          <span key={i} style={{ ...celda, aspectRatio: undefined, color: "var(--sai-color-apagado-claro)" }}>
            {d}
          </span>
        ))}

        {semanas.flat().map((clave, i) => {
          if (!clave) return <span key={`v${i}`} style={celda} />;
          const dia = actividad[clave];
          const alfa = intensidad(dia?.intentos ?? 0);
          const esHoy = clave === hoy;
          const esParcial = clave === FECHA_PARCIAL;
          return (
            <span
              key={clave}
              style={{
                ...celda,
                // El azul del sistema, con el alfa marcando cuánto practicó.
                // Sin relleno para los días vacíos: sobre el pozo, una celda
                // gris por cada día sin practicar convierte el mes en una
                // cuadrícula de fracasos y ahoga los días que sí cuentan.
                background: alfa
                  ? `color-mix(in srgb, var(--sai-color-azul-600) ${Math.round(alfa * 100)}%, transparent)`
                  : "transparent",
                // Una sola tinta para toda la escala. Ver el comentario de
                // arriba: es lo que hace que el contraste aguante en claro y
                // en nocturno sin una condición por modo.
                color: alfa ? "var(--sai-color-tinta)" : "var(--sai-color-apagado)",
                boxShadow: esHoy
                  ? "inset 0 0 0 1px var(--sai-color-tinta)"
                  : esParcial
                    ? "inset 0 0 0 1px var(--sai-color-terracota-600)"
                    : "none",
              }}
            >
              {Number(clave.slice(-2))}
            </span>
          );
        })}
      </div>

      <p
        style={{
          margin: "12px 0 0",
          fontSize: "var(--sai-tipo-cuerpo-s)",
          lineHeight: "var(--sai-tipo-cuerpo-s-interlinea)" as unknown as number,
          color: "var(--sai-color-apagado)",
        }}
      >
        {practicados === 0
          ? "Ningún día practicado este mes."
          : `${practicados} ${practicados === 1 ? "día practicado" : "días practicados"} este mes.`}
      </p>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          marginTop: 8,
          fontSize: "var(--sai-tipo-eyebrow)",
          color: "var(--sai-color-apagado-claro)",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
          <span
            aria-hidden
            style={{ width: 8, height: 8, borderRadius: 999, boxShadow: "inset 0 0 0 1px var(--sai-color-tinta)" }}
          />
          hoy
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
          <span
            aria-hidden
            style={{ width: 8, height: 8, borderRadius: 999, boxShadow: "inset 0 0 0 1px var(--sai-color-terracota-600)" }}
          />
          parcial
        </span>
      </div>
    </div>
  );
}
