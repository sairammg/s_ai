"use client";

import * as React from "react";
import { Icon } from "@/components/sai";

/**
 * Los tres controles que el paquete no sabía hacer accesibles.
 *
 * `Tabs`, `Chip` y `Switch` dibujaban cada control como un `div` o un `span`
 * con `onClick`: no reciben foco, no responden a Enter ni a Espacio, y un
 * lector de pantalla no los anuncia como controles. Eso dejaba fuera de la app
 * cosas que no son accesorias — cambiar entre Escribir y Opción múltiple,
 * elegir qué temas entran al repaso, apagar una regla del tutor.
 *
 * Fase 2: los estilos bajan a `app/estilos/componentes/controles.css`. El
 * comentario que decía «se componen aquí y no se edita `components/sai/` para
 * poder volver a copiar el paquete en la V3.7» ya no aplica: el paquete se
 * absorbió y no va a haber V3.7 que copiar.
 */

/* ── Segmentado ────────────────────────────────────────────────────────────
   Va como grupo de botones con `aria-pressed`, no con el patrón ARIA de
   pestañas. Ese patrón exige que cada panel exista con su `role="tabpanel"` y
   su id, y aquí los paneles los monta otro componente: declarar `role="tab"`
   sin su panel le promete al lector de pantalla una relación que no existe, y
   eso se navega peor que un botón honesto.                                  */
export function Pestanas({
  items,
  value,
  onChange,
  etiqueta,
  variante = "pildora",
  className = "",
}: {
  items: readonly string[];
  value: string;
  onChange: (v: string) => void;
  /** Qué se está eligiendo. Sin esto el grupo se anuncia como botones sueltos. */
  etiqueta: string;
  variante?: "pildora" | "subrayado";
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={etiqueta}
      /* LAS DOS CLASES DEL CATÁLOGO. Sus dos conmutadores son exactamente
         estas dos variantes: `.tabs` es la píldora dentro de una pista —la de
         «Entrar / Crear cuenta»— y `.subnav` el subrayado —el de Ajustes—.
         Cambiarlo aquí las cambia en todos los sitios donde se usan. */
      className={`${variante === "subrayado" ? "subnav" : "tabs"} ${className}`.trim()}
    >
      {items.map((it) => (
        <button
          key={it}
          type="button"
          aria-pressed={it === value}
          className={it === value ? "on" : undefined}
          onClick={() => onChange(it)}
        >
          {it}
        </button>
      ))}
    </div>
  );
}

/* ── Ficha ─────────────────────────────────────────────────────────────────
   `aria-pressed` y no `aria-selected`: esto no vive dentro de una lista de
   opciones, es un filtro que se prende y se apaga por su cuenta.            */
export function Ficha({
  activa = false,
  multiple = false,
  disabled = false,
  onClick,
  title,
  children,
  className = "",
}: {
  activa?: boolean;
  /** Selección múltiple: el activo se marca con palomita, no con tinta plena. */
  multiple?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`sai-ficha ${className}`.trim()}
      aria-pressed={activa}
      data-multiple={multiple ? "si" : undefined}
      disabled={disabled}
      title={title}
      onClick={onClick}
    >
      {children}
      {multiple && activa ? <Icon name="correcto" size={15} color="currentColor" /> : null}
    </button>
  );
}

/* ── Interruptor ───────────────────────────────────────────────────────────
   `role="switch"` con `aria-checked` es lo que hace que un lector de pantalla
   diga «activado / desactivado» en vez de leer un texto suelto. El original
   era un `label` sin `input`, así que además tocar la etiqueta no hacía nada. */
export function Interruptor({
  checked = false,
  disabled = false,
  label,
  note,
  onChange,
  className = "",
}: {
  checked?: boolean;
  disabled?: boolean;
  label?: string;
  /** La razón cuando está apagado o deshabilitado. Se escribe, no se adivina. */
  note?: string;
  onChange?: (v: boolean) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onChange?.(!checked)}
      className={`sai-interruptor ${className}`.trim()}
    >
      <span className="sai-interruptor-pista" aria-hidden>
        <span className="sai-interruptor-perilla" />
      </span>
      <span className="sai-interruptor-texto">
        {label}
        {note ? <span className="sai-interruptor-nota"> · {note}</span> : null}
      </span>
    </button>
  );
}
