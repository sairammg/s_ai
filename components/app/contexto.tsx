"use client";

import * as React from "react";
import { TEMARIO, bloque, materiasActivas, type BloqueId, type Materia } from "@/lib/temario";
import { fechaLarga } from "@/components/app/bloque";

/**
 * EL PANEL DE CONTEXTO DEL RIEL: qué examen preparas, cuándo, y de qué materia.
 *
 * Sairam, 11 de septiembre de 2026, con la captura delante: «rediseña el
 * panel superior». Arriba del riel había dos botones parecidos —la materia y
 * el examen— y antes cuatro chips «1P · 2P · 3P · Final» que nadie entendía.
 * Ahora es UN panel con jerarquía: primero el examen en grande, con la fecha
 * y cuántos días faltan —es la cifra que decide cómo se estudia hoy—, y
 * debajo la materia como un renglón. Tocar el examen abre la pregunta con
 * tarjetas; tocar la materia la conmuta con la confirmación de siempre.
 */
export function PanelContexto({
  materia,
  onMateria,
  bloque: actual,
  onElegirBloque,
}: {
  materia: Materia;
  onMateria: (m: Materia) => void;
  bloque: BloqueId;
  onElegirBloque: () => void;
}) {
  const b = bloque(actual);
  const faltan = diasHasta(b.examen);
  const cuenta =
    faltan > 1 ? `faltan ${faltan} días`
    : faltan === 1 ? "es mañana"
    : faltan === 0 ? "es hoy"
    : "ya pasó";

  // Solo las que tienen temario: ver `materiasActivas`. Con las declaradas
  // vacías dentro, el conmutador llevaría a una materia sin nada que practicar.
  const ids = materiasActivas();
  const otra = ids[(ids.indexOf(materia) + 1) % ids.length];

  return (
    <div className="sai-contexto">
      <button
        type="button"
        className="sai-contexto-examen"
        aria-label={`Estás preparando ${b.nombre}, ${fechaLarga(b.examen)}, ${cuenta}. Cambiar de examen`}
        title={`${b.nombre} · ${cuenta}`}
        onClick={onElegirBloque}
      >
        <span className="sai-contexto-ico" aria-hidden>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18" />
          </svg>
        </span>
        <span className="sai-contexto-txt">
          <span className="sai-contexto-k">Estás preparando</span>
          <span className="sai-contexto-titulo">{b.nombre}</span>
          <span className="sai-contexto-meta">{fechaLarga(b.examen)} · {cuenta}</span>
        </span>
        <svg className="sai-contexto-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="m9 6 6 6-6 6" />
        </svg>
      </button>

      <button
        type="button"
        className="sai-contexto-materia"
        aria-label={`Materia: ${TEMARIO[materia].nombre}. Cambiar a ${TEMARIO[otra].nombre}`}
        title={`Materia: ${TEMARIO[materia].nombre}`}
        onClick={() => { if (otra !== materia) onMateria(otra); }}
      >
        <span className="sai-contexto-ico" aria-hidden>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
          </svg>
        </span>
        <span className="sai-contexto-txt">
          <span className="sai-contexto-k">Materia</span>
          {/* Solo la parte corta —«Teoría», «Lab»—: el nombre entero, «Teoría ·
              Farmacología», no cabe en la fila y se recortaba con puntos. La
              materia larga ya la dice el rótulo de arriba de la app. */}
          <span className="sai-contexto-valor">{TEMARIO[materia].nombre.split("·")[0].trim()}</span>
        </span>
        <span className="sai-contexto-cambiar">Cambiar</span>
      </button>
    </div>
  );
}

/** Días de calendario hasta una fecha `YYYY-MM-DD`. Negativo si ya pasó. */
function diasHasta(clave: string, hoy = new Date()): number {
  const [a, m, d] = clave.split("-").map(Number);
  const f = new Date(a, m - 1, d);
  const cero = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return Math.round((f.getTime() - cero.getTime()) / 86400000);
}
