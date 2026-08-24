"use client";

import * as React from "react";

/**
 * El desplegable de fármacos que aparece al escribir.
 *
 * Estaba copiado LITERAL en `practica.tsx`, `farmadle.tsx` y `repaso.tsx` —
 * mismo `top: 56`, mismo relleno, misma sombra. Tres copias son tres sitios
 * donde el mismo detalle diverge en cuanto alguien toca uno.
 *
 * El `onMouseDown` con `preventDefault` es lo único delicado de aquí y la razón
 * de que valga la pena tenerlo en un solo lugar: con `onClick`, el `blur` del
 * campo cierra la lista antes de que el clic llegue, y la sugerencia no se
 * puede tocar nunca. Es un fallo que solo aparece con ratón y que quien lo
 * arregla en una copia olvida en las otras dos.
 */
export function Sugerencias({
  opciones,
  onElegir,
}: {
  opciones: string[];
  onElegir: (nombre: string) => void;
}) {
  if (!opciones.length) return null;

  return (
    <div
      // `listbox` sin `combobox` en el campo sería una promesa a medias, así
      // que se queda como lista simple y navegable con el dedo y el ratón.
      role="list"
      style={{
        position: "absolute",
        top: 56,
        left: 0,
        right: 0,
        zIndex: 10,
        background: "var(--sai-color-papel)",
        border: "1px solid var(--sai-color-filo)",
        borderRadius: "var(--sai-radio-campo)",
        boxShadow: "var(--sai-sombra-3)",
        padding: 6,
        display: "grid",
        gap: 4,
        maxHeight: 264,
        overflowY: "auto",
      }}
    >
      {opciones.map((nombre) => (
        <button
          key={nombre}
          type="button"
          role="listitem"
          className="sai-sugerencia"
          // mousedown y no click: el blur del campo cerraría la lista antes.
          onMouseDown={(e) => { e.preventDefault(); onElegir(nombre); }}
          style={{
            border: 0,
            background: "transparent",
            textAlign: "left",
            minHeight: 44,
            padding: "10px 12px",
            borderRadius: "var(--sai-radio-xs)",
            fontFamily: "var(--sai-tipo-familia)",
            fontSize: "var(--sai-tipo-cuerpo)",
            color: "var(--sai-color-tinta)",
            cursor: "pointer",
          }}
        >
          {nombre}
        </button>
      ))}
    </div>
  );
}
