"use client";

import * as React from "react";
import { Icon } from "@/components/sai";

/**
 * Las opciones de un reactivo de opción múltiple.
 *
 * Existía tres veces, dibujada distinto en cada una: `casos.tsx` con relleno y
 * borde transparente, `repaso.tsx` con una copia casi idéntica pero suya, y
 * `contrarreloj.tsx` con papel, filo y sin letra. El alumno hace exactamente lo
 * mismo en tres pantallas y lo veía diferente en cada una — es la
 * inconsistencia más visible que tenía la app.
 *
 * Aquí, una sola vez. Lo que varía entre pantallas es un interruptor, no un
 * dibujo distinto.
 */

export type OpcionReactivo = { t: string; ok?: boolean; why?: string };

/**
 * El filo en reposo es visible, no transparente.
 *
 * Antes las opciones eran cuatro bloques grises sin contorno y el borde solo
 * aparecía al responder: el color surgía de la nada. Con filo desde el
 * principio, responder CAMBIA algo que ya estaba ahí, que es lo que el ojo
 * entiende como respuesta a lo que hizo.
 */
export function Opciones({
  opciones,
  elegida,
  onElegir,
  etiquetas = true,
}: {
  /** Ya barajadas: la correcta no siempre es la A. */
  opciones: OpcionReactivo[];
  elegida: number | null;
  onElegir: (k: number) => void;
  /** «correcta» y «tu elección» al costado. El contrarreloj los apaga: ahí la
   *  pantalla avanza en cuatro décimas y nadie alcanza a leerlos. */
  etiquetas?: boolean;
}) {
  const correcta = opciones.findIndex((o) => o.ok);
  const resuelto = elegida != null;

  return (
    <div style={{ display: "grid", gap: 8 }}>
      {opciones.map((o, k) => {
        const acertada = resuelto && k === correcta;
        const fallada = elegida === k && !o.ok;
        const borde = acertada
          ? "var(--sai-color-menta-600)"
          : fallada
            ? "var(--sai-color-terracota-600)"
            : "var(--sai-color-filo)";

        return (
          <button
            key={`${k}-${o.t}`}
            type="button"
            className="sai-opcion"
            data-estado={acertada ? "bien" : fallada ? "mal" : undefined}
            onClick={() => onElegir(k)}
            disabled={resuelto}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              textAlign: "left",
              // 44 es lo que pide un dedo, y estas se tocan cuatro veces por
              // reactivo en un teléfono.
              minHeight: 44,
              padding: "14px 16px",
              borderRadius: "var(--sai-radio-fila)",
              border: `1px solid ${borde}`,
              // El estado se refuerza con un filo interior en vez de rellenar
              // de color: el color va en trazos.
              boxShadow: acertada || fallada ? `inset 0 0 0 1px ${borde}` : "none",
              background: "var(--sai-color-papel)",
              fontFamily: "var(--sai-tipo-familia)",
              fontSize: "var(--sai-tipo-cuerpo)",
              lineHeight: 1.45,
              color: "var(--sai-color-tinta)",
              cursor: resuelto ? "default" : "pointer",
            }}
          >
            <span
              style={{
                width: 22,
                flex: "none",
                fontSize: "var(--sai-tipo-cuerpo-s)",
                fontVariantNumeric: "tabular-nums",
                color: "var(--sai-color-apagado)",
              }}
            >
              {/* Se calcula, no se lee de «ABCD»: un inciso con cinco opciones
                  dejaba la última sin letra. */}
              {String.fromCharCode(65 + k)}
            </span>

            <span style={{ flex: 1, minWidth: 0 }}>{o.t}</span>

            {etiquetas && acertada && (
              <span style={{ display: "flex", alignItems: "center", gap: 8, flex: "none", fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-menta-900)" }}>
                <Icon name="correcto" size={16} color="var(--sai-color-menta-600)" />
                correcta
              </span>
            )}
            {etiquetas && fallada && (
              <span style={{ display: "flex", alignItems: "center", gap: 8, flex: "none", fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-terracota-900)" }}>
                <Icon name="revisar" size={16} color="var(--sai-color-terracota-600)" />
                tu elección
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
