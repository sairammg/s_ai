"use client";

import * as React from "react";
import { claveDia, type Actividad } from "@/lib/agenda";

/**
 * La tira de días, de la referencia: `Mo 14 · Tu 15 · We 16…` con la píldora
 * de «Hoy» y sus flechas.
 *
 * Sustituye a la rejilla de mes en la columna. Un mes son 35 celdas de 26 px
 * en 260 px de ancho, y de esas 35 al alumno le importan las de esta semana:
 * lo que quiere saber es si hoy ya practicó y cuántos días lleva sin fallar.
 * Las otras 28 son relleno que además ocupa 250 px de alto en el teléfono,
 * justo encima del temario.
 *
 * Siete días caben a 34 px cada uno, que es tocable, y la semana entera se lee
 * de un vistazo sin contar renglones.
 */

const DIAS = ["D", "L", "M", "M", "J", "V", "S"];

function fechaDesdeClave(c: string): Date {
  const [a, m, d] = c.split("-").map(Number);
  return new Date(a, m - 1, d);
}

export function TiraDias({ actividad }: { actividad: Actividad }) {
  const hoy = claveDia();
  /** Cuántas semanas atrás se está mirando. 0 es esta. */
  const [atras, setAtras] = React.useState(0);

  const semana = React.useMemo(() => {
    const base = fechaDesdeClave(hoy);
    // Al domingo de la semana que se está mirando.
    base.setDate(base.getDate() - base.getDay() - atras * 7);
    return Array.from({ length: 7 }, (_, i) => {
      const f = new Date(base);
      f.setDate(base.getDate() + i);
      return f;
    });
  }, [hoy, atras]);

  const enFuturo = (f: Date) => claveDia(f) > hoy;

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
        {semana.map((f, i) => {
          const c = claveDia(f);
          const d = actividad[c];
          const esHoy = c === hoy;
          const futuro = enFuturo(f);
          const hubo = !!d?.intentos;

          return (
            <div key={c} style={{ textAlign: "center", minWidth: 0 }}>
              <div
                style={{
                  fontSize: "var(--sai-tipo-eyebrow)",
                  color: "var(--sai-color-apagado-claro)",
                  marginBottom: 4,
                }}
              >
                {DIAS[i]}
              </div>

              <div
                title={
                  futuro ? "todavía no" :
                  hubo ? `${d!.intentos} ${d!.intentos === 1 ? "reactivo" : "reactivos"}, ${d!.aciertos} bien`
                       : "sin practicar"
                }
                style={{
                  display: "grid",
                  placeItems: "center",
                  height: 34,
                  borderRadius: "var(--sai-radio-xs)",
                  // El día con práctica se rellena; el de hoy se marca con un
                  // filo. Así «hoy» y «practicado» son señales distintas y un
                  // día puede ser las dos cosas sin que una tape a la otra.
                  background: hubo ? "var(--sai-color-fuego-050)" : "transparent",
                  boxShadow: esHoy ? "inset 0 0 0 1.5px var(--sai-color-tinta)" : "none",
                  fontSize: "var(--sai-tipo-cuerpo-s)",
                  fontVariantNumeric: "tabular-nums",
                  color: futuro
                    ? "var(--sai-color-apagado-claro)"
                    : hubo
                      ? "var(--sai-color-fuego-900)"
                      : "var(--sai-color-apagado)",
                  opacity: futuro ? 0.5 : 1,
                }}
              >
                {f.getDate()}
              </div>
            </div>
          );
        })}
      </div>

      {/* La píldora de la referencia: dice dónde estás y mueve la semana. Solo
          hacia atrás — no hay nada que ver en el futuro. */}
      <div style={{ display: "flex", justifyContent: "center", marginTop: 12 }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            padding: 4,
            borderRadius: "var(--sai-radio-pildora)",
            border: "1px solid var(--sai-color-filo)",
          }}
        >
          <button
            type="button"
            className="sai-tocable"
            aria-label="Semana anterior"
            onClick={() => setAtras((n) => n + 1)}
            style={flecha}
          >
            ‹
          </button>
          <span
            style={{
              padding: "0 12px",
              fontSize: "var(--sai-tipo-cuerpo-s)",
              color: "var(--sai-color-texto-medio)",
              whiteSpace: "nowrap",
            }}
          >
            {atras === 0 ? "Esta semana" : atras === 1 ? "Semana pasada" : `Hace ${atras} semanas`}
          </span>
          <button
            type="button"
            className="sai-tocable"
            aria-label="Semana siguiente"
            disabled={atras === 0}
            onClick={() => setAtras((n) => Math.max(0, n - 1))}
            style={{ ...flecha, opacity: atras === 0 ? 0.3 : 1 }}
          >
            ›
          </button>
        </div>
      </div>
    </div>
  );
}

const flecha: React.CSSProperties = {
  width: 30,
  height: 30,
  border: 0,
  borderRadius: 999,
  background: "transparent",
  cursor: "pointer",
  fontFamily: "var(--sai-tipo-familia)",
  fontSize: "var(--sai-tipo-cuerpo)",
  lineHeight: 1,
  color: "var(--sai-color-texto-medio)",
};
