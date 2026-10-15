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
 *
 * Rediseño del 14 de octubre de 2026, con el lenguaje de la portada: titular
 * en dos tonos con la cuenta, la tarjeta negra con el tema por donde empezar,
 * cada caso en su hoja clara con píldoras y «Repasar», y a la derecha el panel
 * con las cifras y los temas. Sus reglas viven en `pantallas/diagnostico.css`
 * (`sai-fallado-`), porque `.fail` era de `pantallas/plan.css`.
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

  /* Los temas con su cuenta, en el orden en que aparecen —el del caso más
     reciente primero—, para el panel de la derecha. */
  const porTema: { tema: string; n: number }[] = [];
  for (const f of fallados ?? []) {
    const t = porTema.find((x) => x.tema === f.tema);
    if (t) t.n += 1;
    else porTema.push({ tema: f.tema, n: 1 });
  }
  const primero = fallados?.[0];
  const delPrimero = primero ? porTema.find((t) => t.tema === primero.tema)?.n ?? 0 : 0;

  return (
    <div className="sai-fallado" data-solo={n > 0 ? undefined : "si"}>
      <div className="sai-fallado-principal">
        <div className="view-head">
          <h1 className="sai-dos-tonos">
            <span className="sai-dos-tonos-gris">Lo fallado,</span>
            <span>
              {fallados == null
                ? "buscando…"
                : n === 0
                  ? "nada pendiente."
                  : `${n} ${n === 1 ? "caso espera" : "casos esperan"} revancha.`}
            </span>
          </h1>
          <p>
            {fallados == null
              ? "Buscando lo que quedó pendiente…"
              : n === 0
                ? "Los casos que fallaste ya los volviste a acertar."
                : "Vuelven solos a tus sesiones, pero puedes atacarlos ahora."}
          </p>
        </div>

        {primero && (
          <>
            {/* LA TARJETA NEGRA: por dónde empezar. Repasa el tema del más
                reciente: es de donde sale la sesión que la app sabe armar hoy.
                Una sesión con EXACTAMENTE estos reactivos necesita que `Casos`
                sepa filtrar por llave, que es el siguiente paso y no éste. Su
                botón es la única acción con relleno (regla 9). */}
            <div className="sai-tarjeta-noche sai-fallado-toca">
              <span className="sai-tarjeta-noche-k">Empieza por aquí</span>
              <span className="sai-tarjeta-noche-t">{primero.tema}</span>
              <span className="sai-tarjeta-noche-sub">
                Ahí está tu fallo más reciente. {delPrimero}{" "}
                {delPrimero === 1 ? "caso pendiente" : "casos pendientes"} de este tema.
              </span>
              <button type="button" className="btn sai-btn-claro" onClick={() => onRepasar(primero.tema)}>
                Repasar {n === 1 ? "el que falta" : `lo de ${primero.tema}`}
              </button>
            </div>

            <ul className="sai-fallado-casos">
              {fallados!.map((f) => (
                <li className="sai-fallado-caso" key={f.clave}>
                  <span className="sai-fallado-pildoras">
                    <span className="sai-pildora-borde sai-diag-falla">falló</span>
                    <span className="sai-pildora-borde">{f.tema}</span>
                  </span>
                  {/* La pregunta es el título: es lo que el alumno reconoce. */}
                  <p className="sai-fallado-pregunta">{f.pregunta}</p>
                  <p className="sai-fallado-porque">
                    {f.porque ?? (f.correcta ? `La correcta era «${f.correcta}».` : "Sin explicación en el banco.")}
                  </p>
                  <span className="sai-fallado-pie">
                    <span className="sai-fallado-fecha">{fecha(f.creado_en)}</span>
                    <button type="button" className="btn btn-line btn-sm" onClick={() => onRepasar(f.tema)}>
                      Repasar
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {n > 0 && (
        <aside className="sai-panel-claro sai-fallado-panel">
          <div className="sai-cifras-oscuras">
            <div className="sai-cifra-oscura">
              <span className="sai-cifra-oscura-n">{n}</span>
              <span className="sai-cifra-oscura-k">{n === 1 ? "caso" : "casos"}</span>
            </div>
            <div className="sai-cifra-oscura">
              <span className="sai-cifra-oscura-n">{porTema.length}</span>
              <span className="sai-cifra-oscura-k">{porTema.length === 1 ? "tema" : "temas"}</span>
            </div>
          </div>

          <span className="sai-panel-claro-k">Por tema</span>
          <ul className="sai-lista-filas">
            {porTema.map((t) => (
              <li key={t.tema}>
                <button type="button" className="sai-lista-fila" onClick={() => onRepasar(t.tema)}>
                  <span className="sai-lista-fila-txt">
                    <span className="sai-lista-fila-t">{t.tema}</span>
                    <span className="sai-lista-fila-sub">
                      {t.n} {t.n === 1 ? "caso pendiente" : "casos pendientes"}
                    </span>
                  </span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </div>
  );
}

/** «3 oct.»: cuándo se falló. Llega del servidor, así que no toca la hidratación. */
function fecha(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : `Fallado el ${d.toLocaleDateString("es-MX", { day: "numeric", month: "short" })}`;
}
