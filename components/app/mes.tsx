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
