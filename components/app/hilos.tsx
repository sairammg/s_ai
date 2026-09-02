"use client";

import * as React from "react";
import { Button, Card } from "@/components/sai";

/**
 * «Tus conversaciones»: lo que ya le preguntaste a la IA.
 *
 * Existe porque el alumno paga por estas explicaciones. Que solo se pudieran
 * releer volviendo a caer en el mismo reactivo las haría prácticamente
 * inalcanzables — el mazo es de 864 elementos.
 *
 * Se cargan cerradas: veinte explicaciones abiertas es un muro de texto, y lo
 * que se busca aquí es una en concreto.
 */

type Turno = { rol: "alumno" | "tutor"; texto: string };
type Hilo = {
  id: number;
  pregunta: string;
  tema: string | null;
  turnos: Turno[];
  actualizado_en: string;
};

const DIA = 86_400_000;

/** «hoy», «ayer», o la fecha. Un reloj exacto aquí no le sirve a nadie. */
function cuando(iso: string): string {
  const d = new Date(iso);
  const dias = Math.floor((Date.now() - d.getTime()) / DIA);
  if (dias <= 0) return "hoy";
  if (dias === 1) return "ayer";
  if (dias < 7) return `hace ${dias} días`;
  return d.toLocaleDateString("es-MX", { day: "numeric", month: "short" });
}

export function Hilos() {
  const [hilos, setHilos] = React.useState<Hilo[] | null>(null);
  const [abierto, setAbierto] = React.useState<number | null>(null);
  const [porBorrar, setPorBorrar] = React.useState<number | null>(null);
  const [aviso, setAviso] = React.useState<string | null>(null);

  React.useEffect(() => { void cargar(); }, []);

  async function cargar() {
    try {
      const r = await fetch("/api/hilos", { cache: "no-store" });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setAviso(d?.mensaje ?? "No se pudieron cargar."); setHilos([]); return; }
      setHilos(d.hilos ?? []);
    } catch {
      setAviso("No se pudo conectar.");
      setHilos([]);
    }
  }

  async function borrar(id: number) {
    try {
      const r = await fetch(`/api/hilos?id=${id}`, { method: "DELETE" });
      if (r.ok) setHilos((h) => (h ?? []).filter((x) => x.id !== id));
      else setAviso("No se pudo borrar.");
    } catch {
      setAviso("No se pudo conectar.");
    } finally {
      setPorBorrar(null);
    }
  }

  if (hilos === null) {
    return <p style={{ fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-apagado)" }}>Cargando…</p>;
  }

  if (!hilos.length) {
    return (
      <p style={{ margin: 0, fontSize: "var(--sai-tipo-cuerpo-s)", lineHeight: "var(--sai-tipo-cuerpo-interlinea)", color: "var(--sai-color-apagado)" }}>
        Todavía no le has pedido nada a la IA. Cuando falles un reactivo, el botón
        «explícamelo de otra forma» abre la conversación — y se guarda aquí.
      </p>
    );
  }

  return (
    <>
      {aviso && (
        <p style={{ margin: "0 0 12px", fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-terracota-900)" }}>{aviso}</p>
      )}
      {hilos.map((h) => {
        const activo = abierto === h.id;
        const vueltas = h.turnos.filter((t) => t.rol === "tutor").length;
        return (
          <Card key={h.id} level={0} padding={20} style={{ marginBottom: 8 }}>
            <button
              type="button"
              onClick={() => setAbierto(activo ? null : h.id)}
              style={{
                display: "block", width: "100%", textAlign: "left",
                background: "none", border: "none", padding: 0, cursor: "pointer",
              }}
            >
              <span style={{ display: "block", fontSize: "var(--sai-tipo-cuerpo-s)", lineHeight: "var(--sai-tipo-cuerpo-interlinea)", color: "var(--sai-color-tinta)" }}>
                {h.pregunta.length > 120 ? `${h.pregunta.slice(0, 120)}…` : h.pregunta}
              </span>
              <span style={{ display: "block", marginTop: 4, fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-apagado)" }}>
                {[h.tema, cuando(h.actualizado_en), `${vueltas} ${vueltas === 1 ? "respuesta" : "respuestas"}`]
                  .filter(Boolean).join(" · ")}
              </span>
            </button>

            {activo && (
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--sai-color-filo)" }}>
                {h.turnos.map((t, i) => (
                  <p
                    key={i}
                    style={{
                      margin: i ? "12px 0 0" : 0,
                      fontSize: "var(--sai-tipo-cuerpo-s)",
                      lineHeight: "var(--sai-tipo-cuerpo-interlinea)",
                      whiteSpace: "pre-wrap",
                      color: t.rol === "alumno" ? "var(--sai-color-texto-medio)" : "var(--sai-color-tinta)",
                      paddingLeft: t.rol === "alumno" ? 12 : 0,
                      borderLeft: t.rol === "alumno" ? "2px solid var(--sai-color-filo)" : undefined,
                    }}
                  >
                    {/* Sin negritas ni cursivas aquí a propósito: esto es el
                        repaso, y los asteriscos sueltos se leen mejor que un
                        segundo intérprete de markdown que mantener aparte. */}
                    {t.texto}
                  </p>
                ))}
                <div style={{ marginTop: 12 }}>
                  {porBorrar === h.id ? (
                    /* `flex` con salto: a 360 px quedan ~206 px útiles y los
                       tres elementos piden ~229. Sin el salto, la `Card` los
                       recorta —es `overflow: hidden`— y «Cancelar» desaparece. */
                    <span style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
                      <span style={{ fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-texto-medio)" }}>
                        ¿Borrarla? No se recupera.
                      </span>
                      <Button variant="secundaria" size="chico" onClick={() => void borrar(h.id)}>
                        Sí, borrar
                      </Button>
                      <Button variant="texto" className="sai-boton-quieto" size="chico" onClick={() => setPorBorrar(null)}>
                        Cancelar
                      </Button>
                    </span>
                  ) : (
                    <Button variant="texto" className="sai-boton-quieto" size="chico" onClick={() => setPorBorrar(h.id)}>
                      Borrar
                    </Button>
                  )}
                </div>
              </div>
            )}
          </Card>
        );
      })}
    </>
  );
}
