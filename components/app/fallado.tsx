"use client";

import * as React from "react";
import { comprobarRespuesta, motivoDeError, EstadoFallo, type MotivoFallo } from "@/components/app/fallo";

/**
 * LO FALLADO · portado de `docs/diseno/prototipos/sai-lab-app-chat.html`.
 *
 * Esta pantalla listaba TEMAS con su cuenta de fallos, porque `intentos` solo
 * guardaba «acertaste o no, en tal tema». Su cabecera decía, textualmente, que
 * para ser la del prototipo hacía falta guardar el intento a nivel de reactivo.
 * Eso ya está —`supabase/intentos-detalle.sql`— y ahora lista lo que pedía: el
 * caso concreto y por qué se falló.
 *
 * PENDIENTE significa que el ÚLTIMO intento de ese reactivo falló, no «alguna
 * vez lo fallaste». Un caso que fallaste en septiembre y acertaste ayer no
 * tiene revancha pendiente, y dejarlo aquí convierte la pantalla en un
 * reproche en vez de en una cola de trabajo. Lo resuelve la ruta.
 *
 * El «por qué» sale del BANCO —es el `why` de la opción que se eligió—, no de
 * la IA. Sigue sin haber una frase escrita a medida como en el prototipo, pero
 * ésta es de verdad: explica el error que el alumno cometió.
 */

type Fallado = {
  clave: string;
  pregunta: string;
  tema: string;
  eligio: string | null;
  correcta: string | null;
  porque: string | null;
  creado_en: string;
};

export function Fallado({ onRepasar }: { onRepasar: (tema?: string) => void }) {
  const [fallados, setFallados] = React.useState<Fallado[] | null>(null);
  const [fallo, setFallo] = React.useState<MotivoFallo | null>(null);

  const cargar = React.useCallback(() => {
    setFallo(null);
    fetch("/api/progreso?fallados=1")
      .then(comprobarRespuesta)
      .then((r) => r.json())
      .then((d: { fallados: Fallado[] }) => setFallados(d.fallados))
      .catch((e) => setFallo(motivoDeError(e)));
  }, []);

  React.useEffect(cargar, [cargar]);

  if (fallo) {
    return (
      <div className="narrow">
        <EstadoFallo motivo={fallo} que="tu lista de pendientes" onReintentar={cargar} />
      </div>
    );
  }

  const n = fallados?.length ?? 0;

  return (
    <div className="narrow">
      <div className="view-head">
        <h2 className="h-lg">Lo fallado</h2>
        <p>
          {fallados == null
            ? "Buscando lo que quedó pendiente…"
            : n === 0
              ? "Nada pendiente. Los casos que fallaste ya los volviste a acertar."
              : `${n} ${n === 1 ? "caso esperando" : "casos esperando"} revancha. Vuelven solos a tus sesiones, pero puedes atacarlos ahora.`}
        </p>
      </div>

      {n > 0 && (
        <>
          <div className="card card-filas">
            {fallados!.map((f) => (
              <div className="fail" key={f.clave}>
                <span className="pill bad">falló</span>
                <div className="body">
                  {/* La pregunta es el título: es lo que el alumno reconoce.
                      El tema va debajo, que es como sitúa. */}
                  <span className="h-sm">{f.pregunta}</span>
                  <p>
                    {f.porque ?? (f.correcta ? `La correcta era «${f.correcta}».` : "Sin explicación en el banco.")}
                  </p>
                  <p className="tiny">{f.tema}</p>
                </div>
                <button type="button" className="btn btn-line btn-sm" onClick={() => onRepasar(f.tema)}>
                  Repasar
                </button>
              </div>
            ))}
          </div>
          {/* Repasa el tema del más reciente: es de donde sale la sesión que la
              app sabe armar hoy. Una sesión con EXACTAMENTE estos reactivos
              necesita que `Casos` sepa filtrar por llave, que es el siguiente
              paso y no éste. */}
          <div className="case-foot">
            <button type="button" className="btn btn-dark" onClick={() => onRepasar(fallados![0].tema)}>
              Repasar {n === 1 ? "el que falta" : `lo de ${fallados![0].tema}`}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
