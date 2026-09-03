"use client";

import * as React from "react";
import { armarPlan, type Tarea } from "@/lib/plan";
import { leerMeta } from "@/lib/agenda";
import {
  cargarProgreso,
  leerProgreso,
  leerPorDiaTema,
  AVISO_PROGRESO,
  type Progreso as Registro,
  type PorDiaTema,
} from "@/lib/progreso";
import { comprobarRespuesta, motivoDeError, EstadoFallo, type MotivoFallo } from "@/components/app/fallo";

/**
 * PLAN DE LA SEMANA · portado de `docs/diseno/prototipos/sai-lab-app-chat.html`.
 *
 * El marcado es el del prototipo —`.plan-day`, `.task`, `.check`, `.when`— y
 * el porqué de que el plan se derive en vez de guardarse está en `lib/plan.ts`,
 * que es donde vive la decisión. Aquí solo se junta el dato y se pinta.
 *
 * Las tres fuentes son las mismas que ya usan el diagnóstico y Lo fallado; no
 * hay ninguna consulta nueva:
 *
 *   /api/progreso              dominio por tema, y ahora también por día y tema
 *   /api/progreso?fallados=1   los reactivos que esperan revancha
 *   /api/contenido             qué temas son asesinos, para la ponderación ×1.6
 */

type Fallado = { clave: string; tema: string };

export function Plan({ temas, onPracticar, onFallado }: {
  /** Los temas de la materia que se está estudiando. */
  temas: string[];
  onPracticar: (tema?: string) => void;
  onFallado: () => void;
}) {
  const [registro, setRegistro] = React.useState<Registro>({});
  const [porDia, setPorDia] = React.useState<PorDiaTema>({});
  const [asesinos, setAsesinos] = React.useState<Set<string>>(new Set());
  const [fallados, setFallados] = React.useState<Fallado[] | null>(null);
  const [fallo, setFallo] = React.useState<MotivoFallo | null>(null);

  const cargar = React.useCallback(() => {
    setFallo(null);
    cargarProgreso()
      .then(() => { setRegistro(leerProgreso()); setPorDia(leerPorDiaTema()); })
      .catch(() => {});
    fetch("/api/contenido")
      .then(comprobarRespuesta)
      .then((r) => r.json())
      .then((datos) => setAsesinos(new Set<string>(datos.asesinos ?? [])))
      .catch((e) => setFallo(motivoDeError(e)));
    fetch("/api/progreso?fallados=1")
      .then(comprobarRespuesta)
      .then((r) => r.json())
      .then((d: { fallados: Fallado[] }) => setFallados(d.fallados ?? []))
      /* Sin la cola de fallos el plan sigue en pie: solo pierde las tareas de
         revancha. Se prefiere un plan incompleto a una pantalla de error. */
      .catch(() => setFallados([]));
  }, []);

  React.useEffect(() => {
    cargar();
    /* Resolver un caso desde otra zona tiene que mover la palomita de aquí.
       Sin esto el plan se queda con el de cuando se montó. */
    const alCambiar = () => { setRegistro(leerProgreso()); setPorDia(leerPorDiaTema()); };
    window.addEventListener(AVISO_PROGRESO, alCambiar);
    return () => window.removeEventListener(AVISO_PROGRESO, alCambiar);
  }, [cargar]);

  /** Cuántos reactivos esperan revancha, por tema. */
  const pendientes = React.useMemo(() => {
    const m: Record<string, number> = {};
    for (const f of fallados ?? []) m[f.tema] = (m[f.tema] ?? 0) + 1;
    return m;
  }, [fallados]);

  const dias = React.useMemo(
    () => armarPlan({ temas, registro, asesinos, fallados: pendientes, porDia, meta: leerMeta() }),
    [temas, registro, asesinos, pendientes, porDia],
  );

  if (fallo) {
    return (
      <div className="narrow">
        <EstadoFallo motivo={fallo} que="tu plan de la semana" onReintentar={cargar} />
      </div>
    );
  }

  /* Sin temas no hay plan. Es un caso degenerado —el temario es estático—,
     pero pintar los días vacíos se leería como una pantalla rota. */
  if (!dias.length) {
    return (
      <div className="narrow">
        <div className="view-head">
          <h2 className="h-lg">Plan de la semana</h2>
          <p>No se pudo leer el temario de esta materia, así que no hay de qué armar el plan.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="narrow">
      <div className="view-head">
        <h2 className="h-lg">Plan de la semana</h2>
        <p>
          Se reordena solo cuando fallas algo, y se palomea solo cuando lo
          haces. Empieza hoy porque sale de tu dominio de ahora, no de una lista
          guardada.
        </p>
      </div>

      <div className="card card-filas">
        {dias.map((d) => (
          <div className="plan-day" key={d.clave}>
            <div className="d">
              {d.rotulo.toUpperCase()}
              {d.vispera ? " · VÍSPERA DEL PARCIAL" : ""}
            </div>
            {d.tareas.map((t) => (
              <FilaTarea
                key={t.clave}
                tarea={t}
                /* Solo el día de hoy se puede trabajar: tocar el jueves para
                   adelantarlo llenaría la palomita del jueves, no la del
                   jueves que se hizo hoy. El resto es lectura. */
                onAbrir={
                  d.hoy
                    ? () => (t.destino === "fallado" ? onFallado() : onPracticar(t.tema ?? undefined))
                    : null
                }
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function FilaTarea({ tarea, onAbrir }: { tarea: Tarea; onAbrir: (() => void) | null }) {
  const cuenta = `${Math.min(tarea.hechos, tarea.meta)} / ${tarea.meta}`;
  const clase = `task${tarea.hecha ? " done" : ""}`;

  const dentro = (
    <>
      <span className="check" aria-hidden="true">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
          <path d="M4 12.5 9 17.5 20 6.5" />
        </svg>
      </span>
      <span className="nm">{tarea.texto}</span>
      <span className="when">{tarea.hecha ? "hecho" : cuenta}</span>
    </>
  );

  /* Un día futuro no es interactivo, así que tampoco es un botón: anunciarlo
     como pulsable a quien navega con teclado o lector sería mentir sobre lo
     que hace. */
  if (!onAbrir) return <div className={clase}>{dentro}</div>;

  return (
    <button type="button" className={`${clase} tarea-boton`} onClick={onAbrir}>
      {dentro}
    </button>
  );
}
