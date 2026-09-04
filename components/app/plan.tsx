"use client";

import * as React from "react";
import {
  diasDeSemana, lunesDe, masDias, materialDeSemana, repasosDe, resumenDe, tonoDe,
  MINUTOS_DIAGNOSTICO, type Fallado, type Tarea, type TareaNueva, type TipoTarea,
} from "@/lib/plan";
import { claveDia } from "@/lib/agenda";
import { cargarProgreso, leerProgreso, AVISO_PROGRESO } from "@/lib/progreso";
import { comprobarRespuesta, motivoDeError, EstadoFallo, type MotivoFallo } from "@/components/app/fallo";
import { Skeleton } from "@/components/sai";

/**
 * PLAN DE LA SEMANA · portado de `sai-lab-plan-semanal.html`.
 *
 * El porqué del modelo —por qué esto dejó de derivarse y pasó a guardarse— está
 * en `lib/plan.ts`, que es donde vive la decisión. Aquí se junta el dato, se
 * pinta y se manda de vuelta lo que el alumno toca.
 *
 * ── Las tres reglas que gobiernan la pantalla ─────────────────────────────
 *
 * 1. LO QUE TÚ AGREGAS NUNCA SE MUEVE SOLO. Lo dice el pie del prototipo y lo
 *    hace cumplir la columna `auto`: reordenar solo toca las del sistema.
 * 2. LAS SEMANAS QUE NO SON ÉSTA NO SE EDITAN. Se ven, para saber por dónde va
 *    el bloque, pero palomear el martes que viene no significa nada.
 * 3. NADA SE RECONCILIA EN UNA SEMANA PASADA. Agendar repasos hacia atrás
 *    inventaría trabajo que nadie pudo hacer.
 */

const DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

const TIPOS: { v: TipoTarea; t: string }[] = [
  { v: "casos", t: "Casos" },
  { v: "nota", t: "Leer nota" },
  { v: "repaso", t: "Repaso" },
  { v: "diagnostico", t: "Diagnóstico" },
  { v: "juego", t: "Juego" },
];

const MINUTOS = [5, 10, 15, 25];

export function Plan({ temas, onPracticar, onFallado, onDiagnostico }: {
  temas: string[];
  onPracticar: (tema?: string) => void;
  onFallado: () => void;
  onDiagnostico: () => void;
}) {
  const [offset, setOffset] = React.useState(0);
  const [tareas, setTareas] = React.useState<Tarea[] | null>(null);
  const [fallo, setFallo] = React.useState<MotivoFallo | null>(null);
  const [aviso, setAviso] = React.useState<string | null>(null);
  const [componiendo, setComponiendo] = React.useState<string | null>(null);

  /* Los días de la semana que se está viendo. Se calculan en el navegador: la
     semana del alumno depende de SU reloj, y el servidor va en UTC. */
  const dias = React.useMemo(() => diasDeSemana(offset), [offset]);
  const esActual = offset === 0;

  const cargar = React.useCallback(async (semana: string[], reconciliar: boolean) => {
    setFallo(null);
    try {
      let agendar: TareaNueva[] = [];

      if (reconciliar) {
        /* Lo que DEBERÍA estar agendado, calculado aquí porque hacen falta el
           dominio y el reloj local. El servidor lo revalida y lo deduplica. */
        await cargarProgreso().catch(() => {});
        const [fallados, contenido] = await Promise.all([
          fetch("/api/progreso?fallados=1").then(comprobarRespuesta).then((r) => r.json())
            .then((d: { fallados: Fallado[] }) => d.fallados ?? []).catch(() => [] as Fallado[]),
          fetch("/api/contenido").then(comprobarRespuesta).then((r) => r.json()),
        ]);

        const dentro = new Set(semana);
        const repasos = fallados
          .flatMap((f) => repasosDe(f))
          /* Solo los que caen en esta semana. Los de la que viene se agendarán
             cuando llegue: escribirlos hoy llenaría el plan de tarjetas que el
             alumno no puede tocar todavía. */
          .filter((r) => dentro.has(r.dia));

        /* El material va de HOY en adelante. Rellenar el lunes cuando es
           viernes es programar trabajo en un día que ya pasó. */
        const hoy = claveDia();
        const material = materialDeSemana({
          temas,
          registro: leerProgreso(),
          asesinos: new Set<string>(contenido?.asesinos ?? []),
          dias: semana.filter((d) => d >= hoy),
          saltar: new Set(repasos.map((r) => r.dia)),
        });

        agendar = [...repasos, ...material];
      }

      /* Reconciliar ESCRIBE, así que va en PUT con cuerpo y no en el GET: un
         GET no debería tener efectos, y el JSON no cabe en una URL. */
      const d = await (reconciliar
        ? fetch("/api/plan", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ dias: semana, agendar }),
          })
        : fetch(`/api/plan?dias=${semana.join(",")}`, { cache: "no-store" })
      ).then(comprobarRespuesta).then((r) => r.json());
      setTareas(d.tareas ?? []);
    } catch (e) {
      setFallo(motivoDeError(e));
    }
  }, [temas]);

  React.useEffect(() => { void cargar(dias, esActual); }, [cargar, dias, esActual]);

  React.useEffect(() => {
    /* Resolver un caso en otra zona puede crear un fallo nuevo, y con él sus
       dos repasos. Se recarga sin reconciliar para no escribir en cadena. */
    const alCambiar = () => { if (esActual) void cargar(diasDeSemana(0), false); };
    window.addEventListener(AVISO_PROGRESO, alCambiar);
    return () => window.removeEventListener(AVISO_PROGRESO, alCambiar);
  }, [cargar, esActual]);

  function avisar(m: string) {
    setAviso(m);
    window.setTimeout(() => setAviso((a) => (a === m ? null : a)), 2400);
  }

  /** Cambia una tarea en pantalla al instante y la manda a la cuenta. */
  async function tocar(id: number, cambios: { hecha?: boolean; dia?: string }, mensaje?: string) {
    setTareas((ts) => (ts ?? []).map((t) => (t.id === id ? { ...t, ...cambios } : t)));
    if (mensaje) avisar(mensaje);
    try {
      const r = await fetch("/api/plan", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...cambios }),
      });
      if (!r.ok) throw new Error("guardar");
    } catch {
      /* Si no se pudo guardar hay que DESHACERLO en pantalla. Dejar la palomita
         puesta sobre algo que la cuenta no registró es la peor mentira que
         puede contar esta pantalla: el alumno la da por hecha y no vuelve. */
      avisar("No se pudo guardar. Revisa tu conexión.");
      void cargar(dias, false);
    }
  }

  async function agregar(datos: { dia: string; tipo: TipoTarea; titulo: string; tema: string | null; minutos: number }) {
    try {
      const r = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      if (!r.ok) throw new Error("crear");
      const d = await r.json();
      setTareas((ts) => [...(ts ?? []), d.tarea]);
      setComponiendo(null);
      avisar("Agregada a tu plan");
    } catch {
      avisar("No se pudo agregar.");
    }
  }

  async function archivar() {
    const n = (tareas ?? []).filter((t) => t.hecha).length;
    if (!n) { avisar("No hay tareas hechas todavía."); return; }
    setTareas((ts) => (ts ?? []).filter((t) => !t.hecha));
    try {
      await fetch(`/api/plan?dias=${dias.join(",")}`, { method: "DELETE" });
      avisar(`${n} ${n === 1 ? "tarea archivada" : "tareas archivadas"}`);
    } catch {
      avisar("No se pudo archivar.");
      void cargar(dias, false);
    }
  }

  if (fallo) {
    return (
      <div className="wide">
        <EstadoFallo motivo={fallo} que="tu plan de la semana" onReintentar={() => void cargar(dias, esActual)} />
      </div>
    );
  }

  const lunes = lunesDe(offset);
  const domingo = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + 6);
  const rango = lunes.getMonth() === domingo.getMonth()
    ? `${lunes.getDate()} al ${domingo.getDate()} de ${MESES[lunes.getMonth()]}`
    : `${lunes.getDate()} de ${MESES[lunes.getMonth()]} al ${domingo.getDate()} de ${MESES[domingo.getMonth()]}`;

  const lista = tareas ?? [];
  const r = resumenDe(lista);
  const hoy = claveDia();

  return (
    <div className="wide plan-panel">
      <header className="plan-cab">
        <div>
          <h2 className="h-lg">Plan de la semana</h2>
          <p>
            Lo arma tu diagnóstico y se reordena cuando fallas algo. Puedes mover
            las tareas de día o agregar las tuyas.
          </p>
        </div>
        <div className="plan-cab-der">
          <div className="plan-semana">
            <button type="button" className="plan-nav" onClick={() => setOffset((o) => o - 1)} aria-label="Semana anterior">
              <Flecha lado="izq" />
            </button>
            <span className="plan-rango">{rango}</span>
            <button type="button" className="plan-nav" onClick={() => setOffset((o) => o + 1)} aria-label="Semana siguiente">
              <Flecha lado="der" />
            </button>
          </div>
          <div className="plan-acciones">
            {!esActual && (
              <button type="button" className="btn btn-line btn-sm" onClick={() => setOffset(0)}>
                Esta semana
              </button>
            )}
            {esActual && (
              <>
                <button type="button" className="btn btn-line btn-sm" onClick={archivar}>
                  Archivar hechas
                </button>
                <button type="button" className="btn btn-dark btn-sm" onClick={() => void cargar(dias, true)}>
                  Reordenar con mi diagnóstico
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <Franja resumen={r} />

      {!esActual && (
        <p className="plan-aviso">
          {offset > 0
            ? "Semana por venir. Se llena con tus fallos y tu dominio cuando llegue."
            : "Semana pasada. Se ve para saber por dónde ibas; no se edita."}
        </p>
      )}

      {tareas == null ? (
        <div className="plan-cargando"><Skeleton /><Skeleton /><Skeleton /></div>
      ) : (
        <div className="plan-lista">
          {dias.map((dia, i) => {
            const delDia = lista.filter((t) => t.dia === dia);
            const min = delDia.reduce((a, t) => a + t.minutos, 0);
            const hechas = delDia.filter((t) => t.hecha).length;
            const fecha = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + i);
            return (
              <div className={`plan-fila${dia === hoy ? " hoy" : ""}`} key={dia}>
                <div className="plan-dia">
                  <div className="n">{DIAS[i]}</div>
                  <div className="f">{fecha.getDate()} de {MESES[fecha.getMonth()].slice(0, 3)}</div>
                  {dia === hoy && <span className="plan-hoy-et">hoy</span>}
                </div>

                <div className="plan-tareas">
                  {delDia.map((t) => (
                    <Tarjeta
                      key={t.id}
                      tarea={t}
                      editable={esActual}
                      onPalomear={() => tocar(t.id, { hecha: !t.hecha }, t.hecha ? undefined : "Hecha")}
                      onMover={(n) => {
                        const destino = masDias(t.dia, n);
                        if (!dias.includes(destino)) return;
                        tocar(t.id, { dia: destino }, `Movida a ${DIAS[dias.indexOf(destino)]}`);
                      }}
                      onAbrir={() => abrir(t, onPracticar, onFallado, onDiagnostico)}
                    />
                  ))}
                  {esActual && (
                    <button type="button" className="plan-mas" onClick={() => setComponiendo(dia)}>
                      <Mas /> Agregar
                    </button>
                  )}
                </div>

                <div className="plan-der">
                  <div className="m">{min ? `${min} min` : "libre"}</div>
                  {delDia.length > 0 && (
                    <>
                      <div className="plan-mini" role="progressbar" aria-valuenow={hechas}
                        aria-valuemin={0} aria-valuemax={delDia.length}
                        aria-label={`Tareas hechas el ${DIAS[i]}`}>
                        <i style={{ width: `${Math.round((hechas / delDia.length) * 100)}%` }} />
                      </div>
                      <div className="tiny">{hechas}/{delDia.length}</div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {componiendo && (
        <Compositor
          dia={componiendo}
          dias={dias}
          temas={temas}
          onCancelar={() => setComponiendo(null)}
          onAgregar={agregar}
        />
      )}

      <div className="plan-pie">
        <div className="card card-p22">
          <h3 className="h-sm titulo-tarjeta-s">Cómo se arma</h3>
          <p className="tiny parrafo-tarjeta parrafo-final">
            Cada error programa un repaso a los dos días y otro a la semana. Lo
            que tú agregas nunca se mueve solo: únicamente se reacomoda lo que
            puso el sistema.
          </p>
        </div>
        <div className="card card-p22">
          <h3 className="h-sm titulo-tarjeta-s">El diagnóstico</h3>
          <p className="tiny parrafo-tarjeta">
            {MINUTOS_DIAGNOSTICO} minutos. Reordena el plan entero con tu dominio de ahora.
          </p>
          <button type="button" className="btn btn-line btn-bloque" onClick={onDiagnostico}>
            Hacerlo
          </button>
        </div>
      </div>

      {/* El aviso se anuncia: quien no ve la pantalla también mueve tareas. */}
      <div className={`plan-toast${aviso ? " on" : ""}`} role="status" aria-live="polite">
        {aviso}
      </div>
    </div>
  );
}

/** A dónde lleva tocar el cuerpo de una tarea. */
function abrir(
  t: Tarea,
  onPracticar: (tema?: string) => void,
  onFallado: () => void,
  onDiagnostico: () => void,
) {
  if (t.tipo === "diagnostico") return onDiagnostico();
  if (t.tipo === "repaso") return onFallado();
  return onPracticar(t.tema ?? undefined);
}

function Franja({ resumen }: { resumen: ReturnType<typeof resumenDe> }) {
  const radio = 22;
  const circ = 2 * Math.PI * radio;
  return (
    <div className="plan-franja">
      <span className="plan-capa" aria-hidden />
      <div className="plan-avance">
        <svg className="plan-aro" viewBox="0 0 54 54" aria-hidden>
          <circle className="f0" cx="27" cy="27" r={radio} />
          <circle className="f1" cx="27" cy="27" r={radio} transform="rotate(-90 27 27)"
            strokeDasharray={circ} strokeDashoffset={circ * (1 - resumen.porcentaje / 100)} />
        </svg>
        <div>
          <div className="plan-pc">{resumen.porcentaje}% de la semana</div>
          <p className="tiny">
            {resumen.total === 0
              ? "Todavía no hay nada planeado."
              : resumen.minutosPendientes
                ? `Te faltan ${resumen.minutosPendientes} minutos en ${resumen.total - resumen.hechas} ${resumen.total - resumen.hechas === 1 ? "tarea" : "tareas"}.`
                : "Semana terminada."}
          </p>
        </div>
      </div>
      <div className="plan-dato">
        <span className="num">{resumen.minutos}</span><p className="tiny">minutos planeados</p>
      </div>
      <div className="plan-dato">
        <span className="num">{resumen.hechas}/{resumen.total}</span><p className="tiny">tareas hechas</p>
      </div>
      <div className="plan-dato">
        <span className="num">{resumen.auto}</span><p className="tiny">puestas por el sistema</p>
      </div>
    </div>
  );
}

function Tarjeta({ tarea, editable, onPalomear, onMover, onAbrir }: {
  tarea: Tarea;
  editable: boolean;
  onPalomear: () => void;
  onMover: (n: number) => void;
  onAbrir: () => void;
}) {
  return (
    <div className={`plan-tarea${tarea.hecha ? " hecha" : ""}`}>
      {/* La palomita y el cuerpo son DOS botones y no uno con zonas: palomear y
          abrir la tarea son dos acciones distintas, y un solo control que hace
          una u otra según dónde caiga el dedo falla justo en el teléfono. */}
      <button
        type="button"
        className="plan-check"
        onClick={onPalomear}
        disabled={!editable}
        aria-pressed={tarea.hecha}
        aria-label={`${tarea.hecha ? "Desmarcar" : "Marcar como hecha"}: ${tarea.titulo}`}
      >
        <Palomita />
      </button>

      <button type="button" className="plan-cuerpo" onClick={onAbrir}>
        <span className="t">{tarea.titulo}</span>
        <span className="plan-meta">
          <span className="plan-pt" style={{ background: tonoDe(tarea.tema) }} aria-hidden />
          <span className="min">{tarea.minutos} min</span>
          <span className={`plan-origen${tarea.auto ? " auto" : ""}`}>
            {tarea.auto ? "del sistema" : "tuya"}
          </span>
        </span>
      </button>

      {editable && (
        <span className="plan-mover">
          <button type="button" onClick={() => onMover(-1)} aria-label={`Mover al día anterior: ${tarea.titulo}`}>
            <Flecha lado="izq" chica />
          </button>
          <button type="button" onClick={() => onMover(1)} aria-label={`Mover al día siguiente: ${tarea.titulo}`}>
            <Flecha lado="der" chica />
          </button>
        </span>
      )}
    </div>
  );
}

function Compositor({ dia, dias, temas, onCancelar, onAgregar }: {
  dia: string;
  dias: string[];
  temas: string[];
  onCancelar: () => void;
  onAgregar: (d: { dia: string; tipo: TipoTarea; titulo: string; tema: string | null; minutos: number }) => void;
}) {
  const [tipo, setTipo] = React.useState<TipoTarea>("casos");
  const [titulo, setTitulo] = React.useState("");
  const [tema, setTema] = React.useState(temas[0] ?? "");
  const [cuando, setCuando] = React.useState(dia);
  const [minutos, setMinutos] = React.useState(10);
  const campo = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => { campo.current?.focus(); }, []);
  React.useEffect(() => { setCuando(dia); }, [dia]);

  function mandar() {
    if (!titulo.trim()) { campo.current?.focus(); return; }
    onAgregar({ dia: cuando, tipo, titulo: titulo.trim(), tema: tema || null, minutos });
  }

  return (
    <div className="plan-compositor">
      <select aria-label="Tipo de tarea" className="field" value={tipo} onChange={(e) => setTipo(e.target.value as TipoTarea)}>
        {TIPOS.map((t) => <option key={t.v} value={t.v}>{t.t}</option>)}
      </select>
      <input
        ref={campo} className="field plan-campo" aria-label="Qué vas a hacer" value={titulo}
        placeholder="Qué vas a hacer"
        onChange={(e) => setTitulo(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") mandar(); if (e.key === "Escape") onCancelar(); }}
      />
      <select aria-label="Tema" className="field" value={tema} onChange={(e) => setTema(e.target.value)}>
        <option value="">Sin tema</option>
        {temas.map((t) => <option key={t} value={t}>{t}</option>)}
      </select>
      <select aria-label="Día" className="field" value={cuando} onChange={(e) => setCuando(e.target.value)}>
        {dias.map((d, i) => <option key={d} value={d}>{DIAS[i]}</option>)}
      </select>
      <select aria-label="Minutos" className="field" value={minutos} onChange={(e) => setMinutos(Number(e.target.value))}>
        {MINUTOS.map((m) => <option key={m} value={m}>{m} min</option>)}
      </select>

      <button type="button" className="btn btn-dark btn-sm" onClick={mandar}>Agregar</button>
      <button type="button" className="btn btn-line btn-sm" onClick={onCancelar}>Cancelar</button>
    </div>
  );
}

/* ── Glifos ──────────────────────────────────────────────────────────────── */

function Flecha({ lado, chica }: { lado: "izq" | "der"; chica?: boolean }) {
  const n = chica ? 12 : 15;
  return (
    <svg width={n} height={n} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={chica ? 2 : 1.8} strokeLinecap="round" aria-hidden>
      <path d={lado === "izq" ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} />
    </svg>
  );
}

function Palomita() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="3" strokeLinecap="round" aria-hidden>
      <path d="M4 12.5 9 17.5 20 6.5" />
    </svg>
  );
}

function Mas() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.9" strokeLinecap="round" aria-hidden>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
