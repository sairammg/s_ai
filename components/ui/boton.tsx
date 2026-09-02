"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

/**
 * El único momento cromático pleno del sistema es el botón principal:
 * un barrido de las cuatro familias. Al presionar, la tinta sube desde
 * abajo como el menisco de la marca — dos capas de fondo, la de tinta
 * crece de 0% a 100% de alto.
 *
 * tinta y papel son opuestos en ambos modos, así que el efecto se
 * invierte solo en nocturno sin una sola condición.
 */
const boton = cva(
  [
    "inline-flex items-center justify-center gap-2 select-none",
    "min-h-tactil px-4 rounded-pildora",
    "font-sans text-cuerpo font-titulo",
    "appearance-none cursor-pointer overflow-hidden",
    "transition-[background-size,border-color,color] duration-hover ease-sai",
    "disabled:opacity-50 disabled:pointer-events-none",
  ],
  {
    variants: {
      variante: {
        principal: [
          "text-papel border-0",
          "bg-[image:linear-gradient(var(--sai-color-tinta),var(--sai-color-tinta)),linear-gradient(100deg,var(--sai-color-senal-600)_0%,var(--sai-color-inferido-600)_38%,var(--sai-color-verificado-600)_78%,var(--sai-color-atencion-600)_100%)]",
          "bg-no-repeat [background-position:bottom_center,center] [background-size:100%_0%,100%_100%]",
          "active:[background-size:100%_100%,100%_100%]",
          "hover:[background-size:100%_100%,100%_100%]",
          "shadow-2",
        ],
        sobrio: "bg-transparent text-tinta border border-borde hover:border-lavanda-300",
        fantasma: "bg-transparent text-apagado border-0 hover:text-tinta",
      },
      ancho: { auto: "", completo: "w-full" },
    },
    defaultVariants: { variante: "principal", ancho: "auto" },
  }
);

export interface BotonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof boton> {}

/**
 * El botón principal lleva el efecto de reaparición: al pasar el cursor la
 * etiqueta se desliza y se desvanece, y una copia entra desde la derecha con
 * una flecha, mientras un punto crece hasta llenarlo.
 *
 * La copia va aquí, en el componente, y no en CSS: para que una etiqueta
 * «reaparezca» tiene que existir dos veces en el documento, y `::after` con
 * `content` solo puede leer un atributo, no el contenido real — se rompería
 * con cualquier etiqueta que no sea texto plano.
 *
 * Solo cuando la etiqueta ES texto plano. Un botón con un icono dentro no se
 * puede duplicar así, y ahí el efecto se queda fuera en vez de romperse.
 */
export const Boton = React.forwardRef<HTMLButtonElement, BotonProps>(
  ({ className, variante, ancho, children, ...props }, ref) => {
    const vivo = (variante ?? "principal") === "principal" && typeof children === "string";
    return (
      <button
        ref={ref}
        className={cn(boton({ variante, ancho }), vivo && "sai-vivo-ui", className)}
        {...props}
      >
        {vivo ? (
          <>
            <span className="sai-vivo-ui-quieta">{children}</span>
            <span className="sai-vivo-ui-entra" aria-hidden>
              {children}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                   stroke="currentColor" strokeWidth="2"
                   strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </span>
          </>
        ) : (
          children
        )}
      </button>
    );
  }
);
Boton.displayName = "Boton";
