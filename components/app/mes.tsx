"use client";

import * as React from "react";
import { nombreMes, semanasDelMes } from "@/lib/agenda";

/**
 * ══════════════════════════════════════════════════════════════════════════
 * EL MES
 * ══════════════════════════════════════════════════════════════════════════
 *
 * La rejilla del calendario, sola. La usan dos sitios con necesidades
 * distintas y por eso está aquí en vez de copiada:
 *
 *   pantalla Calendario   se toca — cada día abre el formulario de eventos
 *   panel lateral         se mira — 260 px, sin sitio para escribir nada
 *
 * Sin `onDia`, los días se pintan como texto y no como botones. No es un
 * detalle de estilo: un botón que no hace nada es una promesa rota, y el
 * lector de pantalla anunciaría treinta y cinco controles inertes.
 *
 * ── Las marcas las decide quien lo usa ────────────────────────────────────
 *
 * El componente no sabe qué es un parcial ni qué es haber practicado. Recibe
 * una función que, para cada día, dice qué marcas lleva. Así el panel puede
 * marcar cosas distintas que la pantalla sin que este archivo se entere.
 */

/** Las iniciales, empezando en domingo como el calendario del sistema. */
const DIAS = ["D", "L", "M", "M", "J", "V", "S"];

export type MarcasDia = {
  hoy?: boolean;
  parcial?: boolean;
  meta?: boolean;
  mio?: boolean;
  eligiendo?: boolean;
  practico?: boolean;
  /** Lo que se le lee a quien no ve la rejilla. */
  etiqueta?: string;
};

export function Mes({
  ancla,
  marcas,
  onDia,
  compacto,
}: {
  ancla: Date;
  marcas: (clave: string) => MarcasDia;
  /** Si falta, el mes es de solo lectura. */
  onDia?: (clave: string) => void;
  /** Celdas más bajas, para la columna de 260 px. */
  compacto?: boolean;
}) {
  const semanas = React.useMemo(() => semanasDelMes(ancla), [ancla]);

  return (
    <div className="sai-mes" data-compacto={compacto ? "si" : undefined}>
      {DIAS.map((d, i) => (
        <span key={i} className="sai-mes-inicial" aria-hidden>{d}</span>
      ))}

      {semanas.flat().map((clave, i) => {
        if (!clave) return <span key={`v${i}`} className="sai-mes-hueco" />;
        const m = marcas(clave);
        const dentro = (
          <>
            <span className="sai-mes-num">{Number(clave.slice(-2))}</span>
            {/* El punto va DEBAJO del número y no detrás: en el círculo de hoy,
                un relleno detrás lo taparía. */}
            <span className="sai-mes-punto" data-visible={m.practico ? "si" : undefined} />
          </>
        );
        const props = {
          className: "sai-mes-dia",
          "data-hoy": m.hoy ? "si" : undefined,
          "data-parcial": m.parcial ? "si" : undefined,
          "data-meta": m.meta ? "si" : undefined,
          "data-mio": m.mio ? "si" : undefined,
          "data-eligiendo": m.eligiendo ? "si" : undefined,
        } as const;

        return onDia ? (
          <button key={clave} type="button" {...props} aria-label={m.etiqueta} onClick={() => onDia(clave)}>
            {dentro}
          </button>
        ) : (
          <span key={clave} {...props} title={m.etiqueta}>
            {dentro}
          </span>
        );
      })}
    </div>
  );
}

export { nombreMes };

/**
 * La hoja del mes. Se monta con el componente para que quien lo use no tenga
 * que acordarse de importar nada.
 *
 * Sin comillas invertidas: esto es una plantilla literal y una comilla
 * invertida la cerraría a media hoja. La convención son las angulares.
 */
export const HOJA_MES = `
.sai-mes {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  row-gap: var(--sai-espacio-2);
}

.sai-mes-inicial {
  display: grid;
  place-items: center;
  padding-bottom: var(--sai-espacio-3);
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado-claro);
}

.sai-mes-hueco { height: 52px; }

/* ALTO FIJO, NO CUADRADO. Con «aspect-ratio: 1» en una columna ancha cada
   celda medía 82×82 y el mes entero 858 px: no cabía en la ventana y había que
   desplazarse para ver la última semana de algo que se consulta de un vistazo. */
.sai-mes-dia {
  position: relative;
  display: grid;
  place-items: center;
  height: 52px;
  padding: 0;
  border: 0;
  background: transparent;
  font-family: var(--sai-tipo-familia);
  -webkit-tap-highlight-color: transparent;
}
/* Solo cuando es botón. Un «span» con cursor de mano promete algo que no pasa. */
button.sai-mes-dia { cursor: pointer; }

.sai-mes-num {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 999px;
  font-size: var(--sai-tipo-cuerpo);
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-tinta);
  transition: background var(--sai-tiempo-hover) var(--sai-curva);
}

/* HOY: círculo relleno, como el día actual del calendario del sistema. Va en
   tinta y no en lima: la lima da 1.25:1 contra blanco y el número encima
   tendría que ser oscuro, con lo que el círculo dejaría de leerse como
   relleno. En tinta, el número invierte a papel y da 10.4:1. */
.sai-mes-dia[data-hoy="si"] .sai-mes-num {
  background: var(--sai-color-tinta);
  color: var(--sai-color-papel);
}

/* EL PARCIAL: un aro, no un relleno. Dos rellenos en el mismo mes compiten, y
   el parcial no es un día que hiciste: es uno que viene. */
.sai-mes-dia[data-parcial="si"] .sai-mes-num {
  box-shadow: inset 0 0 0 1px var(--sai-color-terracota-600);
}

/* Acabar el temario: aro en el acento — es la fecha que pones tú, frente al
   terracota del examen, que no negocia nadie. */
.sai-mes-dia[data-meta="si"] .sai-mes-num {
  box-shadow: inset 0 0 0 1px var(--sai-color-azul-600);
}

/* Un evento propio: aro apagado. Va DESPUÉS para que, si coincide con una
   fecha del curso, gane la del curso — la suya la puso él y se acuerda. */
.sai-mes-dia[data-mio="si"] .sai-mes-num {
  box-shadow: inset 0 0 0 1px var(--sai-color-borde);
}
.sai-mes-dia[data-meta="si"][data-mio="si"] .sai-mes-num {
  box-shadow: inset 0 0 0 1px var(--sai-color-azul-600);
}
.sai-mes-dia[data-parcial="si"][data-mio="si"] .sai-mes-num {
  box-shadow: inset 0 0 0 1px var(--sai-color-terracota-600);
}

/* El día que se está agendando gana a cualquier otro: mientras el formulario
   está abierto, lo único que importa es dónde va a caer lo que escribes. */
.sai-mes-dia[data-eligiendo="si"] .sai-mes-num {
  box-shadow: inset 0 0 0 2px var(--sai-color-tinta);
}
.sai-mes-dia[data-hoy="si"][data-eligiendo="si"] .sai-mes-num {
  background: var(--sai-color-tinta);
  box-shadow: 0 0 0 2px var(--sai-color-superficie), 0 0 0 4px var(--sai-color-tinta);
}

.sai-mes-punto {
  position: absolute;
  bottom: 2px;
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: transparent;
}
.sai-mes-punto[data-visible="si"] { background: var(--sai-color-azul-600); }
/* Sobre el círculo relleno de hoy, el punto sube a papel para que se vea. */
.sai-mes-dia[data-hoy="si"] .sai-mes-punto[data-visible="si"] {
  background: var(--sai-color-azul-100);
}

@media (hover: hover) and (pointer: fine) {
  button.sai-mes-dia:hover .sai-mes-num { background: var(--sai-color-superficie-alta); }
  button.sai-mes-dia[data-hoy="si"]:hover .sai-mes-num { background: var(--sai-color-tinta); }
}
button.sai-mes-dia:active .sai-mes-num { background: var(--sai-color-relleno); }
button.sai-mes-dia[data-hoy="si"]:active .sai-mes-num { background: var(--sai-color-tinta); }

/* ── Compacto: la columna de 260 px ─────────────────────────────────────── */
/* Siete columnas en 260 dan 34 px por celda. El círculo baja a 28 y la fila a
   34: el mes sigue siendo un mes y cabe sin desplazamiento lateral. */
.sai-mes[data-compacto="si"] { row-gap: 2px; }
.sai-mes[data-compacto="si"] .sai-mes-dia,
.sai-mes[data-compacto="si"] .sai-mes-hueco { height: 34px; }
.sai-mes[data-compacto="si"] .sai-mes-num {
  width: 28px;
  height: 28px;
  font-size: var(--sai-tipo-cuerpo-s);
}
.sai-mes[data-compacto="si"] .sai-mes-inicial {
  padding-bottom: var(--sai-espacio-2);
  font-size: var(--sai-tipo-eyebrow);
}
.sai-mes[data-compacto="si"] .sai-mes-punto { width: 4px; height: 4px; bottom: 1px; }

@media (max-width: 480px) {
  .sai-mes-num { width: 34px; height: 34px; }
  .sai-mes-dia, .sai-mes-hueco { height: 46px; }
}

@media (prefers-reduced-motion: reduce) {
  .sai-mes-num { transition: none; }
}
`;
