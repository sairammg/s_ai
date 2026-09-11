"use client";

import * as React from "react";
import { calcularDominio, type FilaDominio } from "@/lib/dominio";
import { cargarProgreso, leerProgreso, AVISO_PROGRESO, type Progreso as Registro } from "@/lib/progreso";
import { comprobarRespuesta, motivoDeError, EstadoFallo, type MotivoFallo } from "@/components/app/fallo";
import { Skeleton } from "@/components/sai";
import { DiagnosticoEnCurso } from "@/components/app/diagnostico-curso";
import { PREGUNTAS, TEMAS, SEGUNDOS_POR_PREGUNTA } from "@/lib/diagnostico";

/**
 * DIAGNÓSTICO · portado de `docs/diseno/prototipos/sai-lab-app-chat.html`.
 *
 * ── DÓNDE SE APARTA DEL PROTOTIPO, Y POR QUÉ ──────────────────────────────
 *
 * El prototipo escribe en la tarjeta grande: «Antiarrítmicos, 41%. Es tu tema
 * más débil del bloque Y ARRASTRA A LOS DEMÁS: también fallaste los casos de
 * QT prolongado que dependen de él».
 *
 * Esa segunda mitad no se puede reproducir con datos de verdad: la app guarda
 * `{intentos, aciertos}` POR TEMA, y no hay ninguna relación de dependencia
 * entre temas ni registro de qué reactivo concreto se falló. Escribirla igual
 * sería inventarle al alumno una causa que nadie calculó.
 *
 * Así que la tarjeta dice lo que sí se sabe —el tema más débil, su porcentaje
 * real y cuántos intentos lo sostienen—, que además es la información con la
 * que se decide qué practicar.
 *
 * Lo demás va literal: el `hero-soft` con su malla clara, la lista de temas
 * con la barra que crece, y las dos tarjetas de la derecha.
 */
export function Diagnostico({
  banco,
  filtro,
  onPracticar,
  onPlan,
}: {
  /** El banco de la materia, para el diagnóstico cronometrado. */
  banco: "CASOS" | "CASOS_TEORIA";
  /** El bloque elegido: qué temas y conceptos entran. Sin él, todo. */
  filtro?: { temas: Set<string>; enBloque: (x: { tema: string; concepto?: string }) => boolean };
  onPracticar: (tema?: string) => void;
  onPlan: () => void;
}) {
  /* El diagnóstico CRONOMETRADO vive dentro de esta zona y no en una del riel:
     es lo que alimenta esta pantalla, y separarlos habría dejado el resultado
     en un sitio y la manera de conseguirlo en otro. */
  const [corriendo, setCorriendo] = React.useState(false);

  /* Hasta que el progreso está dentro no se decide qué pantalla es ésta.
     Sin esto, quien lleva diecinueve temas medidos veía un instante la oferta
     de «Hagamos el diagnóstico» —la de quien no ha contestado nada— y encima
     con las cifras grandes. El registro arranca vacío y `filas` con él. */
  const [listo, setListo] = React.useState(false);
  const [registro, setRegistro] = React.useState<Registro>({});
  const [asesinos, setAsesinos] = React.useState<Set<string>>(new Set());
  const [fallo, setFallo] = React.useState<MotivoFallo | null>(null);

  const cargar = React.useCallback(() => {
    setFallo(null);
    cargarProgreso()
      .then(() => setRegistro(leerProgreso()))
      .catch(() => {})
      .finally(() => setListo(true));
    fetch("/api/contenido")
      .then(comprobarRespuesta)
      .then((r) => r.json())
      .then((datos) => setAsesinos(new Set<string>(datos.asesinos ?? [])))
      .catch((e) => setFallo(motivoDeError(e)));
  }, []);

  React.useEffect(() => {
    cargar();
    // El progreso cambia desde otras zonas; sin esto el diagnóstico se queda
    // enseñando el de cuando se montó.
    const alCambiar = () => setRegistro(leerProgreso());
    window.addEventListener(AVISO_PROGRESO, alCambiar);
    return () => window.removeEventListener(AVISO_PROGRESO, alCambiar);
  }, [cargar]);

  /* Solo los temas del bloque: un alumno preparando el segundo parcial no
     necesita ver su dominio de autónomo entre lo urgente. */
  const { filas } = React.useMemo(() => {
    const d = calcularDominio(registro, asesinos);
    return filtro ? { ...d, filas: d.filas.filter((f) => filtro.temas.has(f.tema)) } : d;
  }, [registro, asesinos, filtro]);

  /* La barra crece al entrar, escalonada. En el prototipo lo hace un
     `requestAnimationFrame` con un `setTimeout` por fila; aquí basta con
     pintarla a cero y soltarla en el primer cuadro. */
  const [suelta, setSuelta] = React.useState(false);
  React.useEffect(() => {
    const id = requestAnimationFrame(() => setSuelta(true));
    return () => cancelAnimationFrame(id);
  }, [filas.length]);

  if (corriendo) {
    return (
      <DiagnosticoEnCurso
        banco={banco}
        filtro={filtro?.enBloque}
        /* Salir del diagnóstico devuelve a ESTA pantalla, ya recalculada: el
           `AVISO_PROGRESO` que dispara cada intento la actualizó mientras se
           contestaba. */
        onSalir={() => setCorriendo(false)}
        onPlan={onPlan}
      />
    );
  }

  if (fallo) {
    return (
      <div className="wide">
        <EstadoFallo motivo={fallo} que="tu diagnóstico" onReintentar={cargar} />
      </div>
    );
  }

  if (!listo) {
    return (
      <div className="wide diag-carga">
        <Skeleton /><Skeleton /><Skeleton />
      </div>
    );
  }

  /* Sin nada contestado no hay diagnóstico que enseñar: la lista vacía, el
     hero sin tema y dos tarjetas explicando un cálculo que no se ha hecho se
     leen como una pantalla rota. */
  /* Sin nada contestado, esta pantalla no puede enseñar un diagnóstico — pero
     ahora sí puede DARLO, que es mucho mejor respuesta que un estado vacío
     mandando a practicar a ciegas. La copia es la de la pantalla 07 del
     catálogo, con las cifras salidas de `lib/diagnostico.ts` en vez de
     escritas a mano: si mañana son 24 preguntas, aquí dirá 24. */
  if (!filas.length) {
    return (
      <div className="narrow">
        <div className="view-head">
          <h2 className="h-lg">Hagamos el diagnóstico</h2>
          <p>
            {PREGUNTAS} preguntas, unos{" "}
            {Math.round((PREGUNTAS * SEGUNDOS_POR_PREGUNTA) / 60)} minutos. Sales con
            tus temas ordenados por urgencia y el plan de la semana ya armado.
          </p>
        </div>

        <div className="grid3">
          <div className="kpi"><span className="num">{PREGUNTAS}</span><p className="tiny">preguntas</p></div>
          <div className="kpi"><span className="num">{Math.round((PREGUNTAS * SEGUNDOS_POR_PREGUNTA) / 60)}</span><p className="tiny">minutos</p></div>
          <div className="kpi"><span className="num">{TEMAS}</span><p className="tiny">temas medidos</p></div>
        </div>

        <div className="card card-p22 card-sep">
          <p className="tiny parrafo-tarjeta parrafo-final">
            No se califica: si fallas todo, el plan simplemente empieza más abajo.
            Puedes rehacerlo cuando quieras y el porcentaje se recalcula.
          </p>
        </div>

        <div className="cierre-acciones">
          <button type="button" className="btn btn-line" onClick={() => onPracticar()}>
            Ahora no
          </button>
          <button type="button" className="btn btn-dark" onClick={() => setCorriendo(true)}>
            Empezar diagnóstico
          </button>
        </div>
      </div>
    );
  }

  const debil = filas.reduce((a, b) => (b.pct < a.pct ? b : a));

  return (
    <div className="wide">
      <div className="view-head">
        <h2 className="h-lg">Diagnóstico</h2>
        <p>
          {filas.length
            ? `${filas.length} ${filas.length === 1 ? "tema medido" : "temas medidos"} con lo que llevas contestado.`
            : "Todavía no has contestado nada, así que no hay nada que medir."}
        </p>
      </div>

      <div className="grid2">
        <div>
          {(
            <div className="hero-soft">
              <h3 className="h-lg">{debil.tema}, {debil.pct}%</h3>
              <p>
                Es tu tema más débil, medido sobre {debil.intentos}{" "}
                {debil.intentos === 1 ? "intento" : "intentos"}
                {debil.asesino ? ", y pesa ×1.6 en el parcial" : ""}.
              </p>
              {/* La acción primaria de la pantalla, y la única. */}
              <button type="button" className="btn btn-dark" onClick={() => onPracticar(debil.tema)}>
                Practicar este tema
              </button>
            </div>
          )}

          <div className="card card-p22 card-sep">
            <h3 className="h-sm titulo-tarjeta">Resultado por tema</h3>
            <div>
              {filas.map((f) => (
                <FilaTema key={f.tema} fila={f} suelta={suelta} onPracticar={onPracticar} />
              ))}
            </div>
          </div>
        </div>

        <div>
          <div className="card card-p22">
            <h3 className="h-sm titulo-tarjeta-s">Repetir el diagnóstico</h3>
            {/* Este botón MENTÍA: decía «reordena tu plan completo» y abría una
                sesión de práctica normal, porque el diagnóstico cronometrado no
                existía. Ahora abre el diagnóstico, y la frase es cierta —cada
                respuesta mueve el dominio, y el plan se deriva del dominio. */}
            <p className="tiny parrafo-tarjeta">
              {PREGUNTAS} preguntas de {TEMAS} temas, unos{" "}
              {Math.round((PREGUNTAS * SEGUNDOS_POR_PREGUNTA) / 60)} minutos. Conviene
              rehacerlo cada dos semanas o al cerrar un bloque. Reordena tu plan completo.
            </p>
            {/* Secundario a propósito: la primaria de esta pantalla ya es
                «Practicar este tema», en el hero. Dos rellenos de acción a la
                vista es no tener ninguno (regla 9). */}
            <button type="button" className="btn btn-line btn-bloque" onClick={() => setCorriendo(true)}>
              Empezar
            </button>
          </div>
          <div className="card card-p22 card-sep">
            <h3 className="h-sm titulo-tarjeta-s">Cómo se calcula</h3>
            <p className="tiny parrafo-tarjeta parrafo-final">
              Cada tema se mide por aciertos sobre intentos. Los temas que más
              caen en el parcial pesan ×1.6 en el dominio general.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function FilaTema({
  fila, suelta, onPracticar,
}: { fila: FilaDominio; suelta: boolean; onPracticar: (tema: string) => void }) {
  return (
    <div className={`topic${fila.estado === "atencion" ? " weak" : ""}`}>
      <span>{fila.tema}</span>
      <span className="pc">{fila.pct}%</span>
      <div className="bar">
        <i style={{ width: suelta ? `${fila.pct}%` : 0 }} />
      </div>
      <button type="button" className="btn btn-line btn-sm go" onClick={() => onPracticar(fila.tema)}>
        Practicar
      </button>
    </div>
  );
}
