"use client";

import * as React from "react";
import { EstadoFallo, motivoDeError, comprobarRespuesta, type MotivoFallo } from "@/components/app/fallo";

/**
 * NOTAS · portado de `docs/diseno/prototipos/sai-lab-app-chat.html`.
 *
 * El prototipo pinta la pantalla con tres notas escritas a mano y sin editor:
 * lista a la izquierda, cuerpo a la derecha, y nada que se pueda tocar. Aquí
 * las escribe el alumno, así que la columna derecha ES el editor — no hay un
 * modo lectura y otro de edición, porque una nota que se consulta en dos
 * minutos se corrige en diez segundos y cambiar de modo para eso sobra.
 *
 * ── EL GUARDADO ───────────────────────────────────────────────────────────
 * Automático, un segundo después de dejar de escribir. Un botón de guardar en
 * una pantalla de notas es una trampa: quien escribe una nota a las once de la
 * noche cierra la pestaña sin tocarlo. Lo que sí hay es el estado dicho en voz
 * alta —«guardando…», «guardado»— para que nadie tenga que adivinar.
 *
 * La `k` del prototipo —«clase III · 4 min»— se calcula: el tema que eligió el
 * alumno y el tiempo de lectura. En el prototipo era texto escrito a mano.
 */

type Nota = {
  id: number;
  titulo: string;
  tema: string | null;
  cuerpo: string;
  actualizado_en: string;
};

/** 200 palabras por minuto, redondeando hacia arriba. Nunca «0 min». */
function minutos(cuerpo: string): number {
  const palabras = cuerpo.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(palabras / 200));
}

function etiqueta(n: Nota): string {
  const partes = [n.tema, `${minutos(n.cuerpo)} min`].filter(Boolean);
  return partes.join(" · ");
}

export function Notas({ temas }: { temas: string[] }) {
  const [notas, setNotas] = React.useState<Nota[] | null>(null);
  const [activa, setActiva] = React.useState<number | null>(null);
  const [fallo, setFallo] = React.useState<MotivoFallo | null>(null);
  const [estado, setEstado] = React.useState<"quieto" | "guardando" | "guardado">("quieto");

  const cargar = React.useCallback(() => {
    setFallo(null);
    fetch("/api/notas")
      .then(comprobarRespuesta)
      .then((r) => r.json())
      .then((d: { notas: Nota[] }) => {
        setNotas(d.notas);
        setActiva((a) => a ?? d.notas[0]?.id ?? null);
      })
      .catch((e) => setFallo(motivoDeError(e)));
  }, []);

  React.useEffect(cargar, [cargar]);

  const nota = notas?.find((n) => n.id === activa) ?? null;

  /* El guardado va con retardo y CANCELA el anterior: escribiendo seguido, una
     petición por tecla sería una tormenta contra la base y además llegarían
     desordenadas. */
  const temporizador = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  function editar(campos: Partial<Pick<Nota, "titulo" | "tema" | "cuerpo">>) {
    if (!nota) return;
    const siguiente = { ...nota, ...campos };
    setNotas((ns) => (ns ?? []).map((n) => (n.id === nota.id ? siguiente : n)));
    setEstado("guardando");
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => void guardar(siguiente), 900);
  }

  async function guardar(n: Nota) {
    try {
      const r = await fetch("/api/notas", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: n.id, titulo: n.titulo, tema: n.tema, cuerpo: n.cuerpo }),
      });
      /* Una nota que se quedó sin nada no es un error que enseñar: es que el
         alumno la vació y todavía no decidió si la borra. */
      if (r.status === 400) { setEstado("quieto"); return; }
      comprobarRespuesta(r);
      setEstado("guardado");
    } catch (e) {
      setFallo(motivoDeError(e));
      setEstado("quieto");
    }
  }

  async function nueva() {
    try {
      const r = await fetch("/api/notas", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ titulo: "Nota sin título", cuerpo: "" }),
      });
      const d = await comprobarRespuesta(r).json();
      setNotas((ns) => [d.nota, ...(ns ?? [])]);
      setActiva(d.nota.id);
      setEstado("quieto");
    } catch (e) { setFallo(motivoDeError(e)); }
  }

  async function borrar(id: number) {
    try {
      comprobarRespuesta(await fetch(`/api/notas?id=${id}`, { method: "DELETE" }));
      setNotas((ns) => {
        const quedan = (ns ?? []).filter((n) => n.id !== id);
        setActiva(quedan[0]?.id ?? null);
        return quedan;
      });
    } catch (e) { setFallo(motivoDeError(e)); }
  }

  if (fallo) {
    return <div className="wide"><EstadoFallo motivo={fallo} que="tu cuaderno" onReintentar={cargar} /></div>;
  }

  return (
    <div className="wide">
      <div className="view-head notas-cabeza">
        <div>
          <h2 className="h-lg">Notas</h2>
          <p>Escritas para consultarse en dos minutos, no para imprimirse.</p>
        </div>
        <button type="button" className="btn btn-dark" onClick={nueva}>Nota nueva</button>
      </div>

      {notas && notas.length === 0 ? (
        <div className="empty">
          <span className="orb" aria-hidden />
          <h1 className="h-xl">Todavía no has escrito nada</h1>
          <p className="mute">
            Una nota es lo que te dirías a ti mismo la noche antes del parcial.
            No hace falta que esté bonita.
          </p>
          <button type="button" className="btn btn-dark" onClick={nueva}>Escribir la primera</button>
        </div>
      ) : (
        <div className="notes">
          <div className="note-list">
            {(notas ?? []).map((n) => (
              <button
                type="button"
                key={n.id}
                className={n.id === activa ? "on" : undefined}
                onClick={() => { setActiva(n.id); setEstado("quieto"); }}
              >
                <span className="t">{n.titulo.trim() || "Sin título"}</span>
                <br />
                <span className="tiny">{etiqueta(n)}</span>
              </button>
            ))}
          </div>

          <div className="note-body">
            {nota && (
              <>
                <div className="nota-fila">
                  {/* El tema es el equivalente de la `k` del prototipo, pero
                      elegido de la lista real del banco: escrito a mano no
                      serviría para nada más adelante. */}
                  <select
                    className="field nota-tema"
                    value={nota.tema ?? ""}
                    aria-label="Tema de la nota"
                    onChange={(e) => editar({ tema: e.target.value || null })}
                  >
                    <option value="">Sin tema</option>
                    {temas.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <span className="tiny nota-estado" aria-live="polite">
                    {estado === "guardando" ? "guardando…" : estado === "guardado" ? "guardado" : ""}
                  </span>
                  <button type="button" className="btn btn-line btn-sm" onClick={() => borrar(nota.id)}>
                    Borrar
                  </button>
                </div>

                <input
                  className="nota-titulo"
                  value={nota.titulo}
                  aria-label="Título de la nota"
                  placeholder="Título"
                  onChange={(e) => editar({ titulo: e.target.value })}
                />

                <textarea
                  className="nota-cuerpo"
                  value={nota.cuerpo}
                  aria-label="Cuerpo de la nota"
                  placeholder="Lo que te dirías a ti mismo la noche antes del parcial…"
                  onChange={(e) => editar({ cuerpo: e.target.value })}
                />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
