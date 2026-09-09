"use client";

import * as React from "react";
import { Button } from "@/components/sai";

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
    return <p className="hilos-nota">Cargando…</p>;
  }

  if (!hilos.length) {
    return (
      <p className="hilos-nota">
        Todavía no le has pedido nada a la IA. Cuando falles un reactivo, el botón
        «explícamelo de otra forma» abre la conversación — y se guarda aquí.
      </p>
    );
  }

  return (
    <>
      {aviso && <p className="hilos-nota hilos-aviso">{aviso}</p>}
      {hilos.map((h) => {
        const activo = abierto === h.id;
        const vueltas = h.turnos.filter((t) => t.rol === "tutor").length;
        return (
          <div key={h.id} className="card hilos-hilo">
            {/* La cabecera entera es el botón que abre: el título es lo que
                el alumno reconoce, y la línea de abajo lo sitúa. */}
            <button
              type="button"
              className="hilos-abrir"
              aria-expanded={activo}
              onClick={() => setAbierto(activo ? null : h.id)}
            >
              <span className="hilos-pregunta">
                {h.pregunta.length > 120 ? `${h.pregunta.slice(0, 120)}…` : h.pregunta}
              </span>
              <span className="hilos-meta">
                {[h.tema, cuando(h.actualizado_en), `${vueltas} ${vueltas === 1 ? "respuesta" : "respuestas"}`]
                  .filter(Boolean).join(" · ")}
              </span>
            </button>

            {activo && (
              <div className="hilos-cuerpo">
                {h.turnos.map((t, i) => (
                  <p key={i} className="hilos-turno" data-rol={t.rol}>
                    {/* Sin negritas ni cursivas aquí a propósito: esto es el
                        repaso, y los asteriscos sueltos se leen mejor que un
                        segundo intérprete de markdown que mantener aparte. */}
                    {t.texto}
                  </p>
                ))}
                <div className="hilos-pie">
                  {porBorrar === h.id ? (
                    /* `flex` con salto: a 360 px quedan ~206 px útiles y los
                       tres elementos piden ~229. Sin el salto, la tarjeta los
                       recortaría y «Cancelar» desaparecería. */
                    <span className="hilos-confirmar">
                      <span className="hilos-meta">¿Borrarla? No se recupera.</span>
                      <button type="button" className="btn btn-line btn-sm" onClick={() => void borrar(h.id)}>
                        Sí, borrar
                      </button>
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
          </div>
        );
      })}
    </>
  );
}
