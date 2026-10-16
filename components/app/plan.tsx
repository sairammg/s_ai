"use client";

import * as React from "react";
import {
  bloqueDeSemanas, diasDeSemana, loQueEntroPorFallar, lunesDe, masDias,
  materialDeSemana, repasosDe, resumenDe, tonoDe, MINUTOS_DIAGNOSTICO,
  type EntradaPorFallo, type Fallado, type FilaBloque, type Tarea, type TareaNueva, type TipoTarea,
} from "@/lib/plan";
import { claveDia } from "@/lib/agenda";
import { cargarProgreso, leerProgreso, leerPorDiaTema, AVISO_PROGRESO } from "@/lib/progreso";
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
  /* Lo que alimenta las dos piezas del pie. Se guarda al cargar y no se vuelve
     a pedir al cambiar de semana: la rejilla enseña SIEMPRE las mismas seis
     semanas alrededor de hoy, no las de donde estés parado. */
  const [fallados, setFallados] = React.useState<Fallado[]>([]);
  const [asesinos, setAsesinos] = React.useState<Set<string>>(new Set());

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
        const [pendientes, contenido] = await Promise.all([
          fetch("/api/progreso?fallados=1").then(comprobarRespuesta).then((r) => r.json())
            .then((d: { fallados: Fallado[] }) => d.fallados ?? []).catch(() => [] as Fallado[]),
          fetch("/api/contenido").then(comprobarRespuesta).then((r) => r.json()),
        ]);
        setFallados(pendientes);
        setAsesinos(new Set<string>(contenido?.asesinos ?? []));

        const dentro = new Set(semana);
        const repasos = pendientes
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
  /*
   * La rejilla necesita las tareas de LA SEMANA EN CURSO, no las de la que se
   * está mirando: enseña siempre las mismas seis semanas alrededor de hoy.
   *
   * Y NO SE CALCULA HASTA QUE HAY DATOS, que es la parte que se me olvidó y
   * costó un desajuste de hidratación —el tercero de esta pantalla—:
   * `leerPorDiaTema()` y `leerProgreso()` leen `localStorage`, así que el
   * servidor pinta las semanas pasadas sin un solo punto y el cliente las pinta
   * llenas. React lo canta —«Expected server HTML to contain a matching <i> in
   * <span>»— y tira la hidratación de la raíz entera.
   *
   * Con `tareas == null` hasta que la red contesta, servidor y primer pintado
   * del cliente coinciden en no enseñar nada, que es la verdad de ese momento.
   */
  const listo = tareas != null;
  const bloque = esActual && listo
    ? bloqueDeSemanas({ porDia: leerPorDiaTema(), tareas: lista, temas, registro: leerProgreso(), asesinos })
    : null;
  const porFallar = esActual && listo ? loQueEntroPorFallar(fallados, lista) : null;

  /* El titular en dos tonos: de qué semana se habla, en gris, y cuánto lleva
     hecho, en tinta. Mientras la red no contesta no se inventa un 0 %. */
  const gris = esActual ? "Tu semana," : offset < 0 ? "Semana pasada," : "Semana por venir,";
  const tinta = !listo ? "un momento." : r.total === 0 ? "sin nada planeado." : `${r.porcentaje} % hecha.`;

  /* Las barras del panel de tiempo: minutos planeados y hechos por día. */
  const minutosPorDia = dias.map((d) => lista.filter((t) => t.dia === d).reduce((a, t) => a + t.minutos, 0));
  const minutosHechosPorDia = dias.map((d) => lista.filter((t) => t.dia === d && t.hecha).reduce((a, t) => a + t.minutos, 0));
  const iHoy = dias.indexOf(hoy);

  /** Las props de un día, para el widget grande y los compactos. */
  const propsDia = (dia: string, i: number) => ({
    dia,
    nombre: DIAS[i],
    fecha: new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + i),
    tono: dia === hoy ? "bosque" : TONOS_DIA[i],
    tareas: lista.filter((t) => t.dia === dia),
    editable: esActual,
    primero: i === 0,
    ultimo: i === dias.length - 1,
    onPalomear: (t: Tarea) => tocar(t.id, { hecha: !t.hecha }, t.hecha ? undefined : "Hecha"),
    onMover: (t: Tarea, n: number) => {
      const destino = masDias(t.dia, n);
      if (!dias.includes(destino)) return;
      tocar(t.id, { dia: destino }, `Movida a ${DIAS[dias.indexOf(destino)]}`);
    },
    onAbrir: (t: Tarea) => abrir(t, onPracticar, onFallado, onDiagnostico),
    onAgregar: () => setComponiendo(dia),
  });

  const compositor = componiendo && (
    <Compositor
      dia={componiendo}
      dias={dias}
      temas={temas}
      onCancelar={() => setComponiendo(null)}
      onAgregar={agregar}
    />
  );

  return (
    <div className="sai-plan">
      <header className="sai-plan-cab">
        <div className="sai-plan-cab-txt">
          <h1 className="sai-dos-tonos">
            <span className="sai-dos-tonos-gris">{gris}</span>
            <span>{tinta}</span>
          </h1>
          <p className="sai-plan-entrada">
            Lo arma tu diagnóstico y se reordena cuando fallas algo. Puedes mover
            las tareas de día o agregar las tuyas.
          </p>
        </div>
        <div className="plan-cab-der">
          <div className="plan-semana">
            <button type="button" className="plan-nav" onClick={() => setOffset((o) => o - 1)} aria-label="Semana anterior">
              <Flecha lado="izq" />
            </button>
            <span className="sai-pildora-borde sai-plan-rango">{rango}</span>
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
                {/* La acción con relleno de la pantalla (regla 9). Mientras el
                    compositor está abierto, el relleno pasa a su «Agregar»: dos
                    a la vez y no habría ninguna. */}
                <button
                  type="button"
                  className={`btn btn-sm ${componiendo ? "btn-line" : "btn-dark"}`}
                  onClick={() => void cargar(dias, true)}
                >
                  Reordenar con mi diagnóstico
                </button>
              </>
            )}
          </div>
        </div>
      </header>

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
        <>
          {/* EL TIEMPO DE LA SEMANA, a lo ancho como el «Tiempo en pantalla»
              de Apple: una barra por día, lo hecho en tinta encima de lo que
              falta, y la línea punteada del promedio. */}
          <Tiempo
            dias={dias}
            hoy={hoy}
            planeados={minutosPorDia}
            hechos={minutosHechosPorDia}
            resumen={r}
          />

          {/* HOY, como el widget de recordatorios: franja de color con el
              día, hoja clara con las tareas palomeables y el botón redondo
              para agregar. Solo existe si hoy cae en la semana que se ve. */}
          {iHoy >= 0 && <Dia {...propsDia(hoy, iHoy)} grande />}

          {compositor}

          <h2 className="sai-plan-seccion">
            {iHoy >= 0 ? "El resto de la semana" : "Los siete días"}
          </h2>
          <div className="sai-plan-dias">
            {dias.map((dia, i) => (dia === hoy ? null : <Dia key={dia} {...propsDia(dia, i)} />))}
          </div>
        </>
      )}

      <div className="plan-pie">
        {bloque && <Bloque filas={bloque} offset={offset} onIr={setOffset} />}

        <div>
          {porFallar && (
          <div className="card card-p22">
            <h3 className="h-sm titulo-tarjeta-s">Lo que entró por fallar</h3>
            {porFallar.length === 0 ? (
              <p className="tiny parrafo-tarjeta parrafo-final">
                Nada pendiente. Lo que fallaste ya lo volviste a acertar.
              </p>
            ) : (
              <>
                <div className="plan-fallos">
                  {porFallar.map((e) => <FilaFallo key={e.clave} entrada={e} />)}
                </div>
                <button type="button" className="btn btn-line btn-bloque boton-suelto" onClick={onFallado}>
                  Ir a lo fallado
                </button>
              </>
            )}
          </div>
          )}

          <div className="card card-p22 card-sep">
            <h3 className="h-sm titulo-tarjeta-s">Cómo se arma</h3>
            <p className="tiny parrafo-tarjeta">
              Cada error programa un repaso a los dos días y otro a la semana. Lo
              que tú agregas nunca se mueve solo: únicamente se reacomoda lo que
              puso el sistema.
            </p>
            <button type="button" className="btn btn-line btn-bloque" onClick={onDiagnostico}>
              Rehacer el diagnóstico · {MINUTOS_DIAGNOSTICO} min
            </button>
          </div>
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

const INICIALES = ["L", "M", "M", "J", "V", "S", "D"];

/**
 * EL PANEL DE TIEMPO.
 *
 * Arriba la cifra y el desglose; abajo siete barras. Cada barra mide lo
 * planeado ese día contra el día más cargado, y dentro lleva lo hecho en tinta:
 * así se lee de un vistazo cuánto falta y dónde. La punteada es el promedio
 * de los días que tienen algo, no de los siete: un domingo libre no debe
 * bajar la vara de los demás.
 */
function Tiempo({ dias, hoy, planeados, hechos, resumen }: {
  dias: string[];
  hoy: string;
  planeados: number[];
  hechos: number[];
  resumen: ReturnType<typeof resumenDe>;
}) {
  const max = Math.max(1, ...planeados);
  const conAlgo = planeados.filter((m) => m > 0);
  const promedio = conAlgo.length ? Math.round(conAlgo.reduce((a, m) => a + m, 0) / conAlgo.length) : 0;
  const pendientes = resumen.total - resumen.hechas;
  return (
    <section className="sai-plan-tiempo" aria-label="Minutos de la semana">
      <div className="sai-plan-tiempo-cab">
        <div>
          <span className="sai-eyebrow">Minutos de la semana</span>
          <span className="sai-plan-tiempo-n">{resumen.minutos} min</span>
          <span className="sai-plan-tiempo-sub">
            {resumen.total === 0
              ? "Todavía no hay nada planeado."
              : resumen.minutosPendientes
                ? `Te faltan ${resumen.minutosPendientes} min en ${pendientes} ${pendientes === 1 ? "tarea" : "tareas"}.`
                : "Semana terminada."}
          </span>
        </div>
        <dl className="sai-plan-tiempo-datos">
          <div><dt>hechas</dt><dd>{resumen.hechas}/{resumen.total}</dd></div>
          <div><dt>del sistema</dt><dd>{resumen.auto}</dd></div>
          <div><dt>tuyas</dt><dd>{resumen.total - resumen.auto}</dd></div>
        </dl>
      </div>

      <div className="sai-plan-tiempo-graf">
        {promedio > 0 && (
          <span
            className="sai-plan-tiempo-prom"
            style={{ "--sai-alto": promedio / max } as React.CSSProperties}
            aria-hidden="true"
          >
            <span>prom. {promedio}</span>
          </span>
        )}
        <ol className="sai-plan-tiempo-dias">
          {dias.map((d, i) => (
            <li
              key={d}
              className="sai-plan-tiempo-col"
              data-hoy={d === hoy ? "si" : undefined}
              aria-label={`${DIAS[i]}: ${planeados[i]} min planeados, ${hechos[i]} hechos`}
            >
              <span className="sai-plan-tiempo-pista" aria-hidden="true">
                <span
                  className="sai-plan-tiempo-barra"
                  style={{
                    "--sai-alto": planeados[i] / max,
                    "--sai-hecho": planeados[i] ? hechos[i] / planeados[i] : 0,
                  } as React.CSSProperties}
                />
              </span>
              <span className="sai-plan-tiempo-dia" aria-hidden="true">{INICIALES[i]}</span>
              <span className="sai-plan-tiempo-min" aria-hidden="true">{planeados[i] || "—"}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* Los degradados de cada día (`--sai-degradado-*`, letra blanca encima). Hoy
   va siempre en bosque, así que bosque no se repite en los demás. */
const TONOS_DIA = ["cielo", "pizarra", "oliva", "ambar", "rosa", "cielo", "pizarra"] as const;

/* Cuántas tareas se ven antes de desplegar: hoy tiene más sitio. */
const LIMITE_HOY = 6;
const LIMITE_DIA = 3;

/**
 * UN DÍA, EN WIDGET.
 *
 * Franja de color con el nombre del día, la fecha y una píldora con lo hecho;
 * hoja clara encima con las tareas. Cada tarea tiene DOS botones —palomear y
 * abrir— y no uno con zonas: un control que hace una cosa u otra según dónde
 * caiga el dedo falla justo en el teléfono. El botón redondo agrega.
 */
function Dia({ dia, nombre, fecha, tono, tareas, editable, primero, ultimo, grande, onPalomear, onMover, onAbrir, onAgregar }: {
  dia: string;
  nombre: string;
  fecha: Date;
  tono: string;
  tareas: Tarea[];
  editable: boolean;
  primero: boolean;
  ultimo: boolean;
  grande?: boolean;
  onPalomear: (t: Tarea) => void;
  onMover: (t: Tarea, n: number) => void;
  onAbrir: (t: Tarea) => void;
  onAgregar: () => void;
}) {
  const hechas = tareas.filter((t) => t.hecha).length;
  const min = tareas.reduce((a, t) => a + t.minutos, 0);
  /* Un día con 40 tareas estiraba la página entera. Se enseñan las primeras y
     el resto se despliega con la flecha. No se reordena por hecha: palomear
     haría saltar la fila de debajo del dedo. */
  const [abierto, setAbierto] = React.useState(false);
  const limite = grande ? LIMITE_HOY : LIMITE_DIA;
  const visibles = abierto ? tareas : tareas.slice(0, limite);
  const ocultas = tareas.length - limite;
  const fechaTxt = `${fecha.getDate()} de ${MESES[fecha.getMonth()]}`;
  return (
    <section
      className="sai-widget sai-plan-dia"
      data-tono={tono}
      data-grande={grande ? "si" : undefined}
      aria-label={`${grande ? "Hoy, " : ""}${nombre} ${fechaTxt}`}
    >
      <div className="sai-widget-franja">
        <span>
          <span className="sai-widget-k">{grande ? `Hoy · ${nombre}` : nombre}</span>
          <span className="sai-widget-meta">
            {fechaTxt} · {min ? `${min} min` : "libre"}
          </span>
        </span>
        {tareas.length > 0 && (
          <span
            className="sai-widget-pildora"
            role="img"
            aria-label={`${hechas} de ${tareas.length} hechas`}
          >
            {hechas}/{tareas.length}
          </span>
        )}
      </div>
      <div className="sai-widget-hoja">
        {grande && (
          <span className="sai-widget-t">
            {tareas.length === 0
              ? "Nada para hoy."
              : hechas === tareas.length
                ? "Terminaste lo de hoy."
                : `${tareas.length - hechas} ${tareas.length - hechas === 1 ? "pendiente" : "pendientes"} hoy`}
          </span>
        )}
        {tareas.length === 0 ? (
          <p className="sai-plan-libre">
            {grande && editable ? "Agrega una con el botón redondo, o reordena con tu diagnóstico." : "Día libre."}
          </p>
        ) : (
          <ul className="sai-plan-tareas" id={`plan-tareas-${dia}`}>
            {visibles.map((t) => (
              <Tarjeta
                key={t.id}
                tarea={t}
                editable={editable}
                primero={primero}
                ultimo={ultimo}
                onPalomear={() => onPalomear(t)}
                onMover={(n) => onMover(t, n)}
                onAbrir={() => onAbrir(t)}
              />
            ))}
          </ul>
        )}
        {ocultas > 0 && (
          <button
            type="button"
            className="sai-plan-desplegar"
            onClick={() => setAbierto((a) => !a)}
            aria-expanded={abierto}
            aria-controls={`plan-tareas-${dia}`}
          >
            {abierto ? "Ver menos" : `Ver ${ocultas} más`}
            <Chevron arriba={abierto} />
          </button>
        )}
        {/* Agregar: en HOY es el botón redondo del widget de referencia; en
            los compactos, una fila más de la lista, para no reservarle al
            redondo un renglón vacío en cada día. */}
        {editable && (grande ? (
          <button
            type="button"
            className="sai-widget-mas sai-plan-mas"
            onClick={onAgregar}
            aria-label={`Agregar una tarea el ${nombre}`}
            data-dia={dia}
          >
            <Mas />
          </button>
        ) : (
          <button type="button" className="sai-plan-agregar" onClick={onAgregar} aria-label={`Agregar una tarea el ${nombre}`}>
            <span className="sai-plan-agregar-ic" aria-hidden="true"><Mas /></span>
            Agregar
          </button>
        ))}
      </div>
    </section>
  );
}

function Tarjeta({ tarea, editable, primero, ultimo, onPalomear, onMover, onAbrir }: {
  tarea: Tarea;
  editable: boolean;
  primero: boolean;
  ultimo: boolean;
  onPalomear: () => void;
  onMover: (n: number) => void;
  onAbrir: () => void;
}) {
  return (
    <li className="sai-plan-tarea" data-hecha={tarea.hecha ? "si" : undefined}>
      <button
        type="button"
        className="sai-plan-check"
        onClick={onPalomear}
        disabled={!editable}
        aria-pressed={tarea.hecha}
        aria-label={`${tarea.hecha ? "Desmarcar" : "Marcar como hecha"}: ${tarea.titulo}`}
      >
        <Palomita hecha={tarea.hecha} />
      </button>

      <button type="button" className="sai-plan-cuerpo" onClick={onAbrir}>
        <span className="sai-plan-t">{tarea.titulo}</span>
        <span className="sai-plan-meta">
          <span className="plan-pt" style={{ "--sai-tono": tonoDe(tarea.tema) } as React.CSSProperties} aria-hidden />
          <span>{tarea.minutos} min</span>
          <span aria-hidden>·</span>
          <span>{tarea.auto ? "del sistema" : "tuya"}</span>
        </span>
      </button>

      {editable && (
        <span className="sai-plan-mover">
          <button type="button" onClick={() => onMover(-1)} disabled={primero} aria-label={`Mover al día anterior: ${tarea.titulo}`}>
            <Flecha lado="izq" chica />
          </button>
          <button type="button" onClick={() => onMover(1)} disabled={ultimo} aria-label={`Mover al día siguiente: ${tarea.titulo}`}>
            <Flecha lado="der" chica />
          </button>
        </span>
      )}
    </li>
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

/**
 * LA REJILLA DEL BLOQUE.
 *
 * Cada fila es una semana y cada celda un día, con hasta tres puntos de tema.
 * Tocar una fila lleva a esa semana, que es lo que la convierte en navegación y
 * no en adorno.
 *
 * Las tres fuentes se distinguen: lo pasado es lo que HICISTE, ésta es lo
 * agendado, y las de adelante son PREVISIÓN. Se dice en el rótulo de la fila
 * porque un punto de color no puede decirlo solo, y confundir «lo que hice» con
 * «lo que haré» es el peor malentendido posible en esta rejilla.
 */
function Bloque({ filas, offset, onIr }: {
  filas: FilaBloque[];
  offset: number;
  onIr: (off: number) => void;
}) {
  return (
    <div className="card card-p22">
      <h3 className="h-sm titulo-tarjeta-s">El bloque, semana por semana</h3>
      <div className="plan-dias-cab" aria-hidden>
        <span>Semana</span>
        {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => <span key={i}>{d}</span>)}
        <span>Foco</span>
      </div>
      {filas.map((f) => (
        <button
          type="button"
          key={f.off}
          className={`plan-sem${f.off === offset ? " on" : ""}`}
          onClick={() => onIr(f.off)}
          aria-current={f.off === offset ? "true" : undefined}
          aria-label={`Semana del ${f.etiqueta}${f.foco ? `, foco en ${f.foco}` : ", sin nada"}. ${
            f.fuente === "hecho" ? "Ya pasó." : f.fuente === "agendado" ? "Esta semana." : "Previsión."
          }`}
        >
          <span className="et">{f.etiqueta}</span>
          {f.dias.map((d) => (
            <span className={`plan-celda${d.temas.length ? "" : " libre"}`} key={d.clave}>
              {d.temas.slice(0, 3).map((t) => (
                <i key={t} style={{ "--sai-tono": tonoDe(t) } as React.CSSProperties} />
              ))}
            </span>
          ))}
          <span className="foco">
            {f.fuente === "previsto" && <span className="plan-previsto">previsión · </span>}
            {f.foco ?? "sin nada"}
          </span>
        </button>
      ))}
    </div>
  );
}

function FilaFallo({ entrada }: { entrada: EntradaPorFallo }) {
  return (
    <div className="plan-fallo">
      <span className="plan-pt" style={{ "--sai-tono": tonoDe(entrada.tema) } as React.CSSProperties} aria-hidden />
      <span className="t">{entrada.texto}</span>
      <span className="tiny">repaso {entrada.cuando}</span>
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

function Chevron({ arriba }: { arriba: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={arriba ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6"} />
    </svg>
  );
}

/** La palomita del widget: círculo lleno con la marca si está hecha, aro si no. */
function Palomita({ hecha }: { hecha: boolean }) {
  return hecha ? (
    <svg width="22" height="22" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="10" fill="currentColor" />
      <path d="M6 10.2l2.6 2.6L14 7.4" fill="none" stroke="var(--sai-lienzo)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) : (
    <svg width="22" height="22" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="9.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function Mas() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.9" strokeLinecap="round" aria-hidden>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
