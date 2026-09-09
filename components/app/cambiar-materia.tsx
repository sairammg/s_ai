"use client";

import * as React from "react";
import { guardarPendientes } from "@/lib/progreso";
import { TEMARIO, type Materia } from "@/lib/temario";

/**
 * «¿Seguro que quieres salirte de Teoría?»
 *
 * Sairam lo pidió al pulsar el conmutador de materia. Teoría y Lab son dos
 * temarios distintos con dos bancos distintos, y el conmutador está arriba del
 * todo, al lado de botones que no cambian nada de fondo: es fácil darle sin
 * querer y aparecer en otra materia sin entender qué pasó.
 *
 * ── Lo que la pregunta NO debe hacer ───────────────────────────────────────
 *
 * No debe sugerir que se pierde algo, porque no se pierde nada. El progreso ya
 * se guarda solo: cada intento se escribe en local y se manda a la cuenta en
 * ese momento. Un cuadro que pregunte «¿seguro?» sin decir eso enseña a temer
 * un botón que es inofensivo — y a los dos días el alumno lo confirma sin leer,
 * que es como mueren todas las confirmaciones.
 *
 * Así que dice las dos cosas: que se va a cambiar de temario Y que su avance
 * queda guardado. La pregunta existe para evitar el pulsado accidental, no
 * para advertir de un peligro.
 *
 * ── Y sí guarda, aunque ya estuviera guardado ──────────────────────────────
 *
 * Al confirmar se fuerza el envío de lo pendiente. Solo hay algo pendiente si
 * un envío anterior falló —sin conexión, cuenta caída—, y ese es justo el caso
 * en que la promesa de la pantalla sería mentira. Si tampoco se puede ahora, se
 * dice: el avance sigue en el teléfono y sube al reconectar. Cambiar de materia
 * no se bloquea por eso; es local, no depende de la red.
 */
export function CambiarMateria({
  desde,
  hacia,
  onCancelar,
  onConfirmar,
}: {
  /** La materia en la que está, que es de la que se sale. */
  desde: Materia;
  /** La que pidió. `null` cierra el cuadro. */
  hacia: Materia | null;
  onCancelar: () => void;
  onConfirmar: () => void;
}) {
  const [guardando, setGuardando] = React.useState(false);
  const [sinSubir, setSinSubir] = React.useState(false);
  const si = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (hacia) {
      setGuardando(false);
      setSinSubir(false);
      si.current?.focus();
    }
  }, [hacia]);

  React.useEffect(() => {
    if (!hacia) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancelar();
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [hacia, onCancelar]);

  if (!hacia) return null;

  /* Solo la parte corta. El nombre completo es «Teoría · Farmacología», y
     «¿Seguro que quieres salirte de Teoría · Farmacología?» se lee como un
     error de plantilla. Es el mismo recorte que hace el conmutador. */
  const corto = (m: Materia) => TEMARIO[m].nombre.split("·")[0].trim();
  const nombreDesde = corto(desde);
  const nombreHacia = corto(hacia);

  async function confirmar() {
    setGuardando(true);
    const todoArriba = await guardarPendientes();
    if (!todoArriba) {
      // No se bloquea el cambio: cambiar de materia es local y el avance no se
      // pierde. Solo se dice la verdad de dónde está.
      setSinSubir(true);
      setGuardando(false);
      return;
    }
    onConfirmar();
  }

  return (
    <>

      <div className="sai-cambio" role="dialog" aria-modal="true" aria-labelledby="cambio-titulo">
        <div className="sai-cambio-tapa" onClick={onCancelar} />

        <div className="sai-cambio-caja">
          {/* Título de bloque del sistema: `.h-lg` (regla 11). */}
          <h2 className="h-lg sai-cambio-titulo" id="cambio-titulo">
            ¿Seguro que quieres salirte de {nombreDesde}?
          </h2>
          <p className="sai-cambio-texto">
            Pasas al temario de {nombreHacia}, que tiene sus propios temas y sus
            propios reactivos. <strong>Tu avance en {nombreDesde} queda
            guardado</strong> y lo encuentras igual al volver.
          </p>

          {sinSubir && (
            /* `role="alert"` porque cambia lo que el alumno acaba de leer: la
               frase de arriba prometía «guardado» y esto la matiza. */
            <p className="sai-cambio-aviso" role="alert">
              No se pudo sincronizar ahora mismo. Tu avance está guardado en
              este dispositivo y sube solo cuando vuelva la conexión. Puedes
              cambiar de materia sin problema.
            </p>
          )}

          {/* La familia `.btn`: «No» en línea, «Sí» en tinta. Los dos a lo
              ancho, misma altura, mismo radio. */}
          <div className="sai-cambio-botones">
            <button
              type="button"
              className="btn btn-line"
              onClick={onCancelar}
              disabled={guardando}
            >
              No
            </button>
            <button
              ref={si}
              type="button"
              className="btn btn-dark"
              onClick={sinSubir ? onConfirmar : confirmar}
              disabled={guardando}
            >
              {guardando ? "Guardando…" : sinSubir ? "Cambiar igual" : "Sí"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

