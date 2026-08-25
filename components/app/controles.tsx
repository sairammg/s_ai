"use client";

import * as React from "react";
import { Icon } from "@/components/sai";

/**
 * Los tres controles del paquete que no se pueden usar sin ratón.
 *
 * `Tabs`, `Chip` y `Switch` dibujan cada control como un `div` o un `span` con
 * `onClick`: no reciben foco, no responden a Enter ni a Espacio, y un lector de
 * pantalla no los anuncia como controles. Eso deja fuera de la app cosas que no
 * son accesorias — cambiar entre Escribir y Opción múltiple, elegir qué temas
 * entran al repaso, apagar una regla del tutor.
 *
 * Se componen aquí encima y no se edita `components/sai/`: así el paquete se
 * puede volver a copiar cuando salga la V3.7. El aspecto es el mismo, token por
 * token; lo único que cambia es que ahora son botones de verdad.
 */

/* ── Pestañas ──────────────────────────────────────────────────────────────
   Van como grupo de botones con `aria-pressed`, no con el patrón ARIA de
   pestañas. El patrón de pestañas exige que cada panel exista con su
   `role="tabpanel"` y su id, y aquí los paneles los monta otro componente:
   declarar `role="tab"` sin su panel le promete al lector de pantalla una
   relación que no existe, y eso se navega peor que un botón honesto.        */
export function Pestanas({
  items,
  value,
  onChange,
  etiqueta,
  variante = "pildora",
  style,
}: {
  items: readonly string[];
  value: string;
  onChange: (v: string) => void;
  /** Qué se está eligiendo. Sin esto el grupo se anuncia como botones sueltos. */
  etiqueta: string;
  variante?: "pildora" | "subrayado";
  style?: React.CSSProperties;
}) {
  const subrayado = variante === "subrayado";
  return (
    <div
      role="group"
      aria-label={etiqueta}
      style={
        subrayado
          ? {
              display: "flex", gap: 32,
              borderBottom: "1px solid var(--sai-color-borde)",
              fontFamily: "var(--sai-tipo-familia)", ...style,
            }
          : {
              display: "inline-flex", padding: 4,
              borderRadius: "var(--sai-radio-pildora)",
              background: "var(--sai-color-relleno)", gap: 4,
              fontFamily: "var(--sai-tipo-familia)", ...style,
            }
      }
    >
      {items.map((it) => {
        const activo = it === value;
        return (
          <button
            key={it}
            type="button"
            className="sai-tocable"
            aria-pressed={activo}
            onClick={() => onChange(it)}
            style={
              subrayado
                ? {
                    border: 0, background: "none", cursor: "pointer",
                    padding: "0 0 12px", fontFamily: "inherit", fontSize: "var(--sai-tipo-cuerpo)",
                    color: activo ? "var(--sai-color-tinta)" : "var(--sai-color-apagado)",
                    boxShadow: activo ? "inset 0 -2px 0 var(--sai-color-tinta)" : "none",
                  }
                : {
                    border: 0, cursor: "pointer", fontFamily: "inherit",
                    padding: "0 20px", minHeight: 44,
                    display: "flex", alignItems: "center",
                    borderRadius: "var(--sai-radio-pildora)", fontSize: "var(--sai-tipo-cuerpo)",
                    background: activo ? "var(--sai-color-papel)" : "transparent",
                    boxShadow: activo ? "var(--sai-sombra-1)" : "none",
                    color: activo ? "var(--sai-color-tinta)" : "var(--sai-color-apagado)",
                  }
            }
          >
            {it}
          </button>
        );
      })}
    </div>
  );
}

/* ── Ficha (el chip que filtra) ────────────────────────────────────────────
   `aria-pressed` y no `aria-selected`: esto no vive dentro de una lista de
   opciones, es un filtro que se prende y se apaga por su cuenta.            */
export function Ficha({
  activa = false,
  multiple = false,
  disabled = false,
  onClick,
  title,
  children,
  style,
}: {
  activa?: boolean;
  /** Selección múltiple: el activo se marca con palomita, no con tinta plena. */
  multiple?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  title?: string;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}) {
  const pleno = activa && !multiple;
  return (
    <button
      type="button"
      className="sai-tocable"
      aria-pressed={activa}
      disabled={disabled}
      title={title}
      onClick={onClick}
      style={{
        display: "inline-flex", alignItems: "center", gap: 8,
        // El original medía ~34 px de alto y estos van pegados con 6 de
        // separación: se tocaba el de al lado. 44 es lo que pide un dedo.
        minHeight: 44, padding: "12px 20px", border: 0,
        borderRadius: "var(--sai-radio-pildora)",
        background: pleno ? "var(--sai-color-tinta)" : "var(--sai-color-relleno)",
        color: pleno ? "var(--sai-color-papel)" : "var(--sai-color-texto-medio)",
        fontFamily: "var(--sai-tipo-familia)", fontSize: "var(--sai-tipo-cuerpo-s)",
        letterSpacing: "-.012em",
        opacity: disabled ? 0.38 : 1,
        cursor: disabled ? "default" : "pointer",
        ...style,
      }}
    >
      {children}
      {multiple && activa ? <Icon name="correcto" size={15} color="var(--sai-color-azul-600)" /> : null}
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
  style,
}: {
  checked?: boolean;
  disabled?: boolean;
  label?: string;
  /** La razón cuando está apagado o deshabilitado. Se escribe, no se adivina. */
  note?: string;
  onChange?: (v: boolean) => void;
  style?: React.CSSProperties;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onChange?.(!checked)}
      style={{
        display: "flex", alignItems: "center", gap: 12,
        minHeight: 44, border: 0, background: "none", padding: 0,
        textAlign: "left",
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.38 : 1,
        fontFamily: "var(--sai-tipo-familia)",
        ...style,
      }}
    >
      <span
        aria-hidden
        style={{
          width: 52, height: 32, borderRadius: 999, padding: 4,
          flex: "none", boxSizing: "border-box",
          background: checked ? "var(--sai-color-tinta)" : "var(--sai-color-borde)",
          display: "flex", justifyContent: "flex-start",
          transition: "background var(--sai-tiempo-hover) var(--sai-curva)",
        }}
      >
        {/* La perilla se mueve con `transform`, no con `justify-content`.
            `justify-content` NO es una propiedad animable: la transición de
            arriba solo animaba el color y la bolita saltaba 20 px de un
            fotograma al siguiente. Venía copiada del paquete. */}
        <span
          style={{
            width: 24, height: 24, borderRadius: 999,
            background: "var(--sai-color-papel)",
            transform: checked ? "translateX(20px)" : "none",
            transition: "transform var(--sai-tiempo-hover) var(--sai-curva)",
          }}
        />
      </span>
      <span style={{ fontSize: "var(--sai-tipo-cuerpo)", color: "var(--sai-color-tinta)" }}>
        {label}
        {note ? <span style={{ color: "var(--sai-color-apagado)" }}> · {note}</span> : null}
      </span>
    </button>
  );
}
