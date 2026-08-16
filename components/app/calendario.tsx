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
 */

const DIAS = ["D", "L", "M", "M", "J", "V", "S"];

function intensidad(intentos: number): number {
  if (intentos === 0) return 0;
  if (intentos < 5) return 0.28;
  if (intentos < 15) return 0.55;
  if (intentos < 30) return 0.78;
  return 1;
}

export function Calendario({ actividad }: { actividad: Actividad }) {
  const [ancla, setAncla] = React.useState(() => new Date());
  const semanas = React.useMemo(() => semanasDelMes(ancla), [ancla]);
  const hoy = claveDia();

  function mover(n: number) {
    const f = new Date(ancla);
    f.setMonth(f.getMonth() + n);
    setAncla(f);
  }

  const celda: React.CSSProperties = {
    height: 26,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 11,
    fontVariantNumeric: "tabular-nums",
    borderRadius: "var(--sai-radio-xs)",
  };

  const flecha: React.CSSProperties = {
    border: 0,
    background: "transparent",
    cursor: "pointer",
    color: "var(--sai-color-apagado-claro)",
    fontSize: 14,
    lineHeight: 1,
    padding: "2px 6px",
    borderRadius: "var(--sai-radio-xs)",
  };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 8 }}>
        <span style={{ fontSize: 12, color: "var(--sai-color-apagado)" }}>
          {nombreMes(ancla)}
        </span>
        <span style={{ marginLeft: "auto", display: "flex", gap: 2 }}>
          <button style={flecha} onClick={() => mover(-1)} aria-label="Mes anterior">‹</button>
          <button style={flecha} onClick={() => mover(1)} aria-label="Mes siguiente">›</button>
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2 }}>
        {DIAS.map((d, i) => (
          <span
            key={i}
            style={{ ...celda, height: 18, color: "var(--sai-color-apagado-claro)", fontSize: 10 }}
          >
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
              title={
                esParcial
                  ? "Parcial"
                  : dia
                    ? `${dia.intentos} ${dia.intentos === 1 ? "reactivo" : "reactivos"}, ${dia.aciertos} bien`
                    : "sin practicar"
              }
              style={{
                ...celda,
                // El azul del sistema, con el alfa marcando cuánto practicó.
                background: alfa
                  ? `color-mix(in srgb, var(--sai-color-azul-600) ${Math.round(alfa * 100)}%, transparent)`
                  : "var(--sai-color-relleno)",
                color: alfa > 0.5 ? "var(--sai-color-papel)" : "var(--sai-color-apagado)",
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

      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10, fontSize: 10.5, color: "var(--sai-color-apagado-claro)" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
          <span style={{ width: 8, height: 8, borderRadius: 3, boxShadow: "inset 0 0 0 1px var(--sai-color-tinta)" }} />
          hoy
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
          <span style={{ width: 8, height: 8, borderRadius: 3, boxShadow: "inset 0 0 0 1px var(--sai-color-terracota-600)" }} />
          parcial
        </span>
      </div>
    </div>
  );
}
