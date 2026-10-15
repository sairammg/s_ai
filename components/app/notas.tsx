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

/** Cada nota toma siempre el mismo de los seis degradados (`--sai-degradado-*`). */
const TONOS = ["bosque", "cielo", "ambar", "pizarra", "rosa", "oliva"] as const;
function tonoDe(id: number): string {
  return TONOS[Math.abs(id) % TONOS.length];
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
     desordenadas.
     ── EL BUG QUE ESTO ARREGLA ────────────────────────────────────────────
     La primera versión hacía `const siguiente = { ...nota, ...campos }` con la
     `nota` del cierre, y guardaba ESE objeto entero. Cuando llegaban dos
     cambios seguidos —o uno justo después de cambiar de nota—, el segundo
     partía de una copia vieja y pisaba lo del primero. Medido: escribir un
     título, crear una nota nueva y escribir en ella dejaba el título de la
     segunda encima de la PRIMERA, y el editor enseñando el título de una con
     el cuerpo de la otra.
     Ahora se cambia SOLO el campo tocado, con actualización funcional, y el
     guardado lee la versión fresca de una `ref` en el momento de mandarla en
     vez de arrastrar una copia de hace novecientos milisegundos. */
  const notasRef = React.useRef<Nota[]>([]);
  React.useEffect(() => { notasRef.current = notas ?? []; }, [notas]);

  const temporizador = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  function editar(campos: Partial<Pick<Nota, "titulo" | "tema" | "cuerpo">>) {
    const id = activa;
    if (id == null) return;
    setNotas((ns) => (ns ?? []).map((n) => (n.id === id ? { ...n, ...campos } : n)));
    setEstado("guardando");
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => {
      const fresca = notasRef.current.find((n) => n.id === id);
      if (fresca) void guardar(fresca);
    }, 900);
  }

  /* Al cambiar de nota se manda lo pendiente ANTES de soltarla. Sin esto, un
     cambio de nota dentro de la ventana de novecientos milisegundos se llevaba
     por delante lo último que se había escrito. */
  function abrir(id: number) {
    if (temporizador.current) {
      clearTimeout(temporizador.current);
      temporizador.current = null;
      const pendiente = notasRef.current.find((n) => n.id === activa);
      if (pendiente) void guardar(pendiente);
    }
    setActiva(id);
    setEstado("quieto");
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

  const cuantas = notas?.length ?? null;

  /* REDISEÑO DEL 14 DE OCTUBRE DE 2026 (referencia «Crack»): titular en dos
     tonos, la lista como filas de un panel claro y el editor como un widget
     —franja de color con el tema y el estado del guardado, hoja blanca con el
     título y el cuerpo—. Las piezas son de `componentes/lenguaje.css`; la
     disposición, `.sai-notas-*` en `pantallas/tutor.css`. */
  return (
    <div className="wide sai-notas">
      <header className="sai-notas-cabeza">
        <h1 className="sai-dos-tonos">
          <span className="sai-dos-tonos-gris">Tus notas,</span>
          <span>
            {cuantas === null ? "tu cuaderno." : cuantas === 0 ? "todavía en blanco." : `${cuantas} ${cuantas === 1 ? "escrita" : "escritas"}.`}
          </span>
        </h1>
        {/* Con el cuaderno vacío, la acción con relleno es la del estado vacío
            («Escribir la primera»); este pasa a línea para no duplicarla. */}
        <button type="button" className={`btn ${notas && notas.length === 0 ? "btn-line" : "btn-dark"}`} onClick={nueva}>
          Nota nueva
        </button>
      </header>
      <p className="sai-notas-entrada">Escritas para consultarse en dos minutos, no para imprimirse.</p>

      {notas && notas.length === 0 ? (
        /* El estado vacío, en la tarjeta negra: lo que toca, con su acción. */
        <div className="sai-tarjeta-noche sai-notas-vacio">
          <span className="sai-tarjeta-noche-k">Tu cuaderno</span>
          <h2 className="sai-tarjeta-noche-t">Todavía no has escrito nada</h2>
          <p className="sai-tarjeta-noche-sub">
            Una nota es lo que te dirías a ti mismo la noche antes del parcial.
            No hace falta que esté bonita.
          </p>
          <button type="button" className="btn sai-btn-claro" onClick={nueva}>Escribir la primera</button>
        </div>
      ) : (
        <div className="sai-notas-rejilla">
          {/* LA LISTA: filas del panel claro. La activa se levanta a papel. */}
          <nav className="sai-panel-claro sai-notas-lista" aria-label="Tus notas">
            <span className="sai-panel-claro-k">
              {cuantas === null ? "Cargando…" : `${cuantas} ${cuantas === 1 ? "nota" : "notas"}`}
            </span>
            <ul className="sai-lista-filas">
              {(notas ?? []).map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    className="sai-lista-fila sai-notas-fila"
                    data-activa={n.id === activa ? "si" : undefined}
                    aria-current={n.id === activa ? "true" : undefined}
                    onClick={() => abrir(n.id)}
                  >
                    <span className="sai-lista-fila-ic" data-tono={tonoDe(n.id)} aria-hidden="true">
                      {(n.titulo.trim() || "S")[0].toUpperCase()}
                    </span>
                    <span className="sai-lista-fila-txt">
                      <span className="sai-lista-fila-t">{n.titulo.trim() || "Sin título"}</span>
                      <span className="sai-lista-fila-sub">{etiqueta(n)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          {/* EL EDITOR, en widget: la franja de color dice de qué tema es y si
              ya se guardó; la hoja blanca es donde se escribe. */}
          {nota && (
            <div className="sai-widget sai-notas-editor" data-tono={tonoDe(nota.id)}>
              <div className="sai-widget-franja">
                <span>
                  <span className="sai-widget-k">{nota.tema ?? "Sin tema"}</span>
                  <span className="sai-widget-meta">{minutos(nota.cuerpo)} min de lectura</span>
                </span>
                <span className="sai-widget-pildora" aria-live="polite">
                  {estado === "guardando" ? "guardando…" : estado === "guardado" ? "guardado" : "al día"}
                </span>
              </div>
              <div className="sai-widget-hoja">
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
                  <button type="button" className="btn btn-line btn-sm sai-notas-borrar" onClick={() => borrar(nota.id)}>
                    Borrar
                  </button>
                </div>

                <input
                  className="nota-titulo sai-notas-titulo"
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
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
