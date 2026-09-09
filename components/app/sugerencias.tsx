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
 *
 * El estilo ya no va en línea: vive en `app/estilos/componentes/chat.css`
 * con prefijo `.sai-sugerencias-`, porque lo montan cuatro pantallas y una
 * hoja de pantalla no es su sitio. Ahí se explica por qué no tiene hoja
 * propia todavía.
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
      className="sai-sugerencias-lista"
    >
      {opciones.map((nombre) => (
        <button
          key={nombre}
          type="button"
          role="listitem"
          // `sai-sugerencia` trae el hover y el foco desde `global.css`;
          // `sai-sugerencias-opcion` trae la forma.
          className="sai-sugerencia sai-sugerencias-opcion"
          // mousedown y no click: el blur del campo cerraría la lista antes.
          onMouseDown={(e) => { e.preventDefault(); onElegir(nombre); }}
        >
          {nombre}
        </button>
      ))}
    </div>
  );
}
