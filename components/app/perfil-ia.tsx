"use client";

import * as React from "react";
import { Button, Card, TextField, Textarea } from "@/components/sai";

/**
 * «Configura tu asistente»: cómo quiere ESTE alumno que le expliquen.
 *
 * Una pregunta por pantalla y las de opción avanzan solas al tocar. Se
 * contesta el día que se abre la cuenta, cuando nadie tiene ganas de llenar un
 * formulario: si pide dos minutos, se salta, y un asistente sin configurar es
 * el que estábamos tratando de arreglar.
 *
 * Todo lo que se pregunta aquí cambia algo en la respuesta. Una pregunta que
 * no cambia nada no es configuración, es una encuesta — y esa se contesta una
 * vez y ya nadie vuelve.
 */

export type Perfil = {
  nombre: string | null;
  atora: string[];
  estilo: string | null;
  largo: string | null;
  notas: string | null;
};

const ATORAS = [
  { v: "calculos", t: "Los cálculos", d: "dosis, diluciones, concentraciones" },
  { v: "mecanismos", t: "Los mecanismos", d: "cómo actúa el fármaco y por qué" },
  { v: "nombres", t: "Los nombres", d: "familias, sufijos, cuál es cuál" },
  { v: "adversos", t: "Los adversos", d: "efectos, contraindicaciones, interacciones" },
  { v: "casos", t: "Los casos", d: "aterrizar la teoría en un paciente" },
];

const ESTILOS = [
  { v: "analogia", t: "Con una analogía", d: "«es como una alcancía más grande»" },
  { v: "contraste", t: "Comparando", d: "«a diferencia de la morfina, esta…»" },
  { v: "literal", t: "Paso a paso", d: "sin rodeos, en el orden que pasa" },
  { v: "regla", t: "Con una regla", d: "algo corto que se te quede para el examen" },
];

const LARGOS = [
  { v: "corto", t: "Al grano", d: "lo mínimo para entenderlo" },
  { v: "normal", t: "Normal", d: "la idea con su porqué" },
  { v: "amplio", t: "Con contexto", d: "de dónde sale y con qué se conecta" },
];

/** Una opción del cuestionario. El borde marca la selección, no un relleno. */
function Opcion({
  titulo, detalle, activa, onClick,
}: { titulo: string; detalle: string; activa: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="sai-perfil-opcion"
      style={{
        display: "block", width: "100%", textAlign: "left", cursor: "pointer",
        padding: "13px 15px", marginBottom: 8, borderRadius: 12,
        background: "var(--sai-color-papel)",
        border: `1px solid ${activa ? "var(--sai-color-azul-600)" : "var(--sai-color-filo)"}`,
        boxShadow: activa ? "inset 0 0 0 1px var(--sai-color-azul-600)" : "none",
        transition: "border-color .16s ease, box-shadow .16s ease",
      }}
    >
      <span style={{ display: "block", fontSize: 14.5, color: "var(--sai-color-tinta)" }}>{titulo}</span>
      <span style={{ display: "block", marginTop: 2, fontSize: 12.5, color: "var(--sai-color-apagado)" }}>
        {detalle}
      </span>
    </button>
  );
}

export function ConfigurarAsistente({
  inicial,
  onListo,
  onSaltar,
}: {
  /** Lo que ya había contestado, o `null` la primera vez. */
  inicial: Perfil | null;
  onListo: (p: Perfil) => void;
  /** Solo en el alta: se puede posponer. Editando no aparece. */
  onSaltar?: () => void;
}) {
  const editando = inicial != null;
  const [paso, setPaso] = React.useState(editando ? 1 : 0);
  const [nombre, setNombre] = React.useState(inicial?.nombre ?? "");
  const [atora, setAtora] = React.useState<string[]>(inicial?.atora ?? []);
  const [estilo, setEstilo] = React.useState(inicial?.estilo ?? "");
  const [largo, setLargo] = React.useState(inicial?.largo ?? "normal");
  const [notas, setNotas] = React.useState(inicial?.notas ?? "");
  const [guardando, setGuardando] = React.useState(false);
  const [aviso, setAviso] = React.useState<string | null>(null);

  const TOTAL = 5; // pasos 1..5; el 0 es la bienvenida

  async function guardar() {
    setGuardando(true);
    setAviso(null);
    try {
      const r = await fetch("/api/perfil-ia", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre, atora, estilo, largo, notas }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setAviso(d?.mensaje ?? "No se pudo guardar. Intenta de nuevo."); return; }
      onListo(d.perfil);
    } catch {
      setAviso("No se pudo conectar. Intenta de nuevo.");
    } finally {
      setGuardando(false);
    }
  }

  function alternar(v: string) {
    setAtora((a) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]));
  }

  /** Escoger y avanzar: un paso, un toque. */
  function escoger(set: (v: string) => void, v: string) {
    set(v);
    setTimeout(() => setPaso((p) => p + 1), 140);
  }

  return (
    <main style={{ maxWidth: 520, margin: "0 auto", padding: "40px 20px 80px" }}>
      {paso > 0 && (
        <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 32 }}>
          {Array.from({ length: TOTAL }).map((_, i) => (
            <span
              key={i}
              className="sai-perfil-tramo"
              style={{
                height: 4, borderRadius: 999,
                width: i < paso ? 26 : 12,
                background: i < paso ? "var(--sai-color-tinta)" : "var(--sai-color-filo)",
                transition: "width .28s ease, background .28s ease",
              }}
            />
          ))}
        </div>
      )}

      <Card level={0} padding={28}>
        <div key={paso} className="sai-perfil-paso" style={{ animation: "sai-entra .3s ease both" }}>
          {paso === 0 && (
            <div style={{ textAlign: "center" }}>
              <h1 style={{ margin: "0 0 10px", fontSize: "var(--sai-tipo-display-m)", fontWeight: 400, letterSpacing: "var(--sai-tipo-interletra-display-m)", lineHeight: 1.14, color: "var(--sai-color-tinta)" }}>
                Configura tu asistente
              </h1>
              <p style={{ margin: "0 0 22px", fontSize: 14, lineHeight: 1.62, color: "var(--sai-color-texto-medio)" }}>
                Cuando falles un reactivo vas a poder pedir que te lo expliquen de otra
                forma. Cinco preguntas para que esa explicación se parezca a como tú
                entiendes, y no a un libro.
              </p>
              <Button variant="primaria" onClick={() => setPaso(1)}>Empezar</Button>
              {onSaltar && (
                <div style={{ marginTop: 12 }}>
                  <Button variant="texto" size="chico" onClick={onSaltar}>
                    Ahorita no
                  </Button>
                </div>
              )}
            </div>
          )}

          {paso === 1 && (
            <>
              <div className="sai-eyebrow" style={{ marginBottom: 8 }}>1 de {TOTAL}</div>
              <h2 style={{ margin: "0 0 16px", fontSize: "var(--sai-tipo-titulo)", fontWeight: 400, letterSpacing: "var(--sai-tipo-interletra-titulo)", color: "var(--sai-color-tinta)" }}>
                ¿Cómo te digo?
              </h2>
              <TextField
                value={nombre}
                autoFocus
                optional
                placeholder="Tu nombre"
                help="Solo para que el asistente te hable a ti y no a «el alumno»."
                onChange={(e) => setNombre(e.currentTarget.value)}
                onKeyDown={(e) => { if (e.key === "Enter") setPaso(2); }}
              />
              <div style={{ marginTop: 20 }}>
                <Button variant="primaria" size="chico" onClick={() => setPaso(2)}>Seguir</Button>
              </div>
            </>
          )}

          {paso === 2 && (
            <>
              <div className="sai-eyebrow" style={{ marginBottom: 8 }}>2 de {TOTAL}</div>
              <h2 style={{ margin: "0 0 4px", fontSize: "var(--sai-tipo-titulo)", fontWeight: 400, letterSpacing: "var(--sai-tipo-interletra-titulo)", color: "var(--sai-color-tinta)" }}>
                ¿Qué se te atora más?
              </h2>
              <p style={{ margin: "0 0 14px", fontSize: 13, color: "var(--sai-color-apagado)" }}>
                Escoge las que quieras. Casi nadie tiene un solo problema.
              </p>
              {ATORAS.map((o) => (
                <Opcion key={o.v} titulo={o.t} detalle={o.d}
                        activa={atora.includes(o.v)} onClick={() => alternar(o.v)} />
              ))}
              <div style={{ marginTop: 12 }}>
                <Button variant="primaria" size="chico" onClick={() => setPaso(3)}>Seguir</Button>
              </div>
            </>
          )}

          {paso === 3 && (
            <>
              <div className="sai-eyebrow" style={{ marginBottom: 8 }}>3 de {TOTAL}</div>
              <h2 style={{ margin: "0 0 14px", fontSize: "var(--sai-tipo-titulo)", fontWeight: 400, letterSpacing: "var(--sai-tipo-interletra-titulo)", color: "var(--sai-color-tinta)" }}>
                ¿Cómo te cae mejor una explicación?
              </h2>
              {ESTILOS.map((o) => (
                <Opcion key={o.v} titulo={o.t} detalle={o.d}
                        activa={estilo === o.v} onClick={() => escoger(setEstilo, o.v)} />
              ))}
            </>
          )}

          {paso === 4 && (
            <>
              <div className="sai-eyebrow" style={{ marginBottom: 8 }}>4 de {TOTAL}</div>
              <h2 style={{ margin: "0 0 14px", fontSize: "var(--sai-tipo-titulo)", fontWeight: 400, letterSpacing: "var(--sai-tipo-interletra-titulo)", color: "var(--sai-color-tinta)" }}>
                ¿Qué tan larga la quieres?
              </h2>
              {LARGOS.map((o) => (
                <Opcion key={o.v} titulo={o.t} detalle={o.d}
                        activa={largo === o.v} onClick={() => escoger(setLargo, o.v)} />
              ))}
            </>
          )}

          {paso === 5 && (
            <>
              <div className="sai-eyebrow" style={{ marginBottom: 8 }}>5 de {TOTAL}</div>
              <h2 style={{ margin: "0 0 4px", fontSize: "var(--sai-tipo-titulo)", fontWeight: 400, letterSpacing: "var(--sai-tipo-interletra-titulo)", color: "var(--sai-color-tinta)" }}>
                ¿Algo más que deba saber de ti?
              </h2>
              <p style={{ margin: "0 0 14px", fontSize: 13, lineHeight: 1.55, color: "var(--sai-color-apagado)" }}>
                Opcional, y es lo que más sirve. «Vengo arrastrando desde el primer
                parcial», «nunca entendí farmacocinética», «soy de la sección de la
                Dra. Ramírez».
              </p>
              <Textarea
                value={notas}
                rows={4}
                maxLength={400}
                placeholder="Escríbelo como se lo dirías a un compañero."
                onChange={(e) => setNotas(e.currentTarget.value)}
              />
              {aviso && (
                <p style={{ margin: "10px 0 0", fontSize: 12.5, color: "var(--sai-color-terracota-900)" }}>
                  {aviso}
                </p>
              )}
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 12 }}>
                <Button variant="primaria" disabled={guardando} onClick={() => void guardar()}>
                  {guardando ? "Guardando…" : editando ? "Guardar cambios" : "Listo"}
                </Button>
                <Button variant="texto" size="chico" onClick={() => setPaso(4)}>Atrás</Button>
              </div>
            </>
          )}
        </div>
      </Card>

      {paso > 0 && paso < 5 && (
        <p style={{ margin: "16px 0 0", textAlign: "center", fontSize: 12.5, color: "var(--sai-color-apagado-claro)" }}>
          Puedes cambiar todo esto después, en Cuenta.
        </p>
      )}

      <style>{`
        @keyframes sai-entra { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: none } }

        /* Es la primera pantalla que ve un alumno nuevo: cada paso entra
           animado, la barra de avance crece y cada opción transiciona. Sin
           esto, quien pidió menos movimiento en su sistema recibía justo lo
           contrario en su primer minuto con la app. */
        @media (prefers-reduced-motion: reduce) {
          .sai-perfil-paso { animation: none !important }
          .sai-perfil-tramo, .sai-perfil-opcion { transition: none !important }
        }
      `}</style>
    </main>
  );
}
