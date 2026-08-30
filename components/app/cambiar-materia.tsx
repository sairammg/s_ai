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
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />

      <div className="sai-cambio" role="dialog" aria-modal="true" aria-labelledby="cambio-titulo">
        <div className="sai-cambio-tapa" onClick={onCancelar} />

        <div className="sai-cambio-caja">
          <h2 className="sai-cambio-titulo" id="cambio-titulo">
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

          <div className="sai-cambio-botones">
            <button
              type="button"
              className="sai-cambio-no"
              onClick={onCancelar}
              disabled={guardando}
            >
              No
            </button>
            <button
              ref={si}
              type="button"
              className="sai-cambio-si"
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

const HOJA = `
.sai-cambio {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: grid;
  place-items: center;
  padding: var(--sai-espacio-4);
  font-family: var(--sai-tipo-familia);
}
.sai-cambio-tapa {
  position: absolute;
  inset: 0;
  background: var(--sai-color-velo);
}
.sai-cambio-caja {
  position: relative;
  width: min(420px, 100%);
  background: var(--sai-color-papel);
  border-radius: var(--sai-radio-card);
  box-shadow: var(--sai-sombra-3);
  padding: var(--sai-espacio-5);
  box-sizing: border-box;
}
.sai-cambio-titulo {
  margin: 0;
  font-size: var(--sai-tipo-titulo);
  font-weight: var(--sai-tipo-peso-titulo);
  color: var(--sai-color-tinta);
  text-wrap: balance;
}
.sai-cambio-texto {
  margin: var(--sai-espacio-3) 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-interlinea);
  color: var(--sai-color-texto-medio);
}
.sai-cambio-texto strong { color: var(--sai-color-tinta); font-weight: var(--sai-tipo-peso-titulo); }

/* Terracota y no rojo: v3.6 no tiene rojo, y esto es atención, no alarma — el
   avance no se ha perdido, solo no ha subido todavía. */
.sai-cambio-aviso {
  margin: var(--sai-espacio-3) 0 0;
  padding: 12px 14px;
  border-radius: var(--sai-radio-fila);
  background: var(--sai-color-terracota-050);
  border: 1px solid var(--sai-color-terracota-600);
  color: var(--sai-color-terracota-900);
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-interlinea);
}

.sai-cambio-botones {
  margin-top: var(--sai-espacio-5);
  display: flex;
  gap: var(--sai-espacio-3);
}
.sai-cambio-no,
.sai-cambio-si {
  flex: 1;
  min-height: var(--sai-espacio-tactil);
  border-radius: var(--sai-radio-pildora);
  font-family: inherit;
  font-size: var(--sai-tipo-cuerpo);
  cursor: pointer;
}
/* «No» primero y sobrio; «Sí» a la derecha y en lima. El orden importa: la
   salida cómoda queda donde cae el pulgar que dudó. */
.sai-cambio-no {
  border: 1px solid var(--sai-color-borde);
  background: var(--sai-color-papel);
  color: var(--sai-color-tinta);
}
/* La lima solo rellena —da 1.25:1 contra blanco— con la tinta oscura encima,
   medida a 10.96:1. */
.sai-cambio-si {
  border: 0;
  background: var(--sai-degradado-accion);
  color: var(--sai-color-sobre-fuego);
}
.sai-cambio-no:disabled, .sai-cambio-si:disabled { opacity: .6; cursor: default; }
.sai-cambio-no:focus-visible,
.sai-cambio-si:focus-visible { outline: none; box-shadow: var(--sai-sombra-foco); }
`;
