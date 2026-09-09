"use client";

import * as React from "react";
import { EstadoFallo, motivoDeError, comprobarRespuesta, type MotivoFallo } from "@/components/app/fallo";
import { EmptyState, Skeleton } from "@/components/sai";
import { estadoDesde } from "@/lib/dominio";
import { registrarLote } from "@/lib/progreso";
import {
  APROBATORIA,
  MENSAJE_SIMULACROS_FREE,
  barajarConSemilla,
  borrarAvance,
  calificar,
  formatoReloj,
  guardarAvance,
  leerAvance,
  leerAvances,
  type AvanceSimulacro,
  type OpcionSimulacro,
  type ResultadoSimulacro,
  type SimulacroCompleto,
  type SimulacroResumen,
} from "@/lib/simulacros";

/**
 * FLASHCARDS: el examen completo con tiempo. Así lo llamó Sairam; por dentro
 * sigue siendo «simulacros» porque el mazo viejo de 154 tarjetas ya ocupa el
 * nombre `flashcards.tsx` en el código.
 *
 * Tres pantallas en un componente, como Juegos: el ÍNDICE de los veinte, el
 * EXAMEN en curso, y el RESULTADO. Lo que lo distingue de Casos es que aquí
 * NO se corrige al contestar: el alumno responde todo, puede volver atrás y
 * cambiar, y solo al entregar ve qué falló. Es la única pantalla de la app
 * que se comporta como el aula, y esa es su razón de existir.
 *
 * El contenido lo pone Sairam en `data/simulacros.json` (formato en
 * `docs/flashcards-formato.md`). Un examen sin reactivos se lista pero no se
 * abre: dice «todavía sin contenido» en vez de fingir un examen vacío.
 *
 * ── El muro ────────────────────────────────────────────────────────────────
 *
 * El índice lo ve todo el mundo; el examen lo entrega `/api/simulacros` solo
 * con plan de pago. La pantalla pregunta `deep` para no ofrecer una tarjeta
 * que va a rebotar, pero el candado real está en el servidor.
 *
 * ── Qué se guarda dónde ────────────────────────────────────────────────────
 *
 * El avance —qué contestó y cuándo empezó— va a `localStorage` en cada
 * respuesta, para retomar tras cerrar la pestaña. Al entregar, los 165
 * intentos entran al progreso de la cuenta por `registrarLote`, y de ahí
 * salen el dominio, «Lo fallado» y el plan: un examen cuenta como práctica
 * porque lo es.
 */

type Fase = "cargando" | "fallo" | "cerrado" | "indice" | "examen";

export function Simulacros({ onMuro }: { onMuro?: () => void }) {
  const [fase, setFase] = React.useState<Fase>("cargando");
  const [motivo, setMotivo] = React.useState<MotivoFallo>("red");
  const [deep, setDeep] = React.useState(false);
  const [lista, setLista] = React.useState<SimulacroResumen[]>([]);
  const [abierto, setAbierto] = React.useState<number | null>(null);
  /* Sube al volver de un examen: es lo que rehace las píldoras del índice. */
  const [version, setVersion] = React.useState(0);

  React.useEffect(() => {
    let vivo = true;
    fetch("/api/simulacros", { cache: "no-store" })
      .then(comprobarRespuesta)
      .then((r) => r.json())
      .then((d) => {
        if (!vivo) return;
        setDeep(!!d?.deep);
        setLista(Array.isArray(d?.examenes) ? d.examenes : []);
        setFase("indice");
      })
      .catch((e: unknown) => { if (!vivo) return; setMotivo(motivoDeError(e)); setFase("fallo"); });
    return () => { vivo = false; };
  }, []);

  if (fase === "fallo") return <EstadoFallo motivo={motivo} que="las Flashcards" />;
  if (fase === "cargando") {
    return <div className="casos-cargando"><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  if (fase === "examen" && abierto != null) {
    return (
      <Examen
        n={abierto}
        onMuro={onMuro}
        onVolver={() => { setAbierto(null); setVersion((v) => v + 1); setFase("indice"); }}
      />
    );
  }

  return (
    <Indice
      key={version}
      deep={deep}
      lista={lista}
      onMuro={onMuro}
      onAbrir={(n) => { setAbierto(n); setFase("examen"); }}
    />
  );
}

// ── El índice ─────────────────────────────────────────────────────────────

function Indice({
  deep,
  lista,
  onMuro,
  onAbrir,
}: {
  deep: boolean;
  lista: SimulacroResumen[];
  onMuro?: () => void;
  onAbrir: (n: number) => void;
}) {
  /* Se lee en un efecto y no al renderizar: `localStorage` no existe en el
     servidor y leerlo en el render rompe la hidratación. */
  const [avances, setAvances] = React.useState<Record<number, AvanceSimulacro>>({});
  React.useEffect(() => { setAvances(leerAvances()); }, []);

  return (
    <div className="wide">
      <div className="view-head">
        <h1 className="h-xl">Flashcards</h1>
        <p>
          Exámenes completos con tiempo y el formato del parcial: preguntas de
          opción múltiple y problemas de cálculo con incisos. Sin corregir hasta
          que entregas, como en el aula. Puedes cerrar y retomar donde ibas.
        </p>
      </div>

      {!deep && (
        <div className="sai-ia-cerrada sim-cerrado" role="status">
          <p>{MENSAJE_SIMULACROS_FREE}</p>
          {onMuro && <button type="button" className="btn btn-dark" onClick={onMuro}>Ver planes</button>}
        </div>
      )}

      {lista.length === 0 && (
        <EmptyState
          level={0}
          title="Todavía no hay Flashcards"
          description="Los exámenes se están preparando. En cuanto haya uno, aparece aquí."
        />
      )}

      <div className="games sim-lista">
        {lista.map((s) => {
          const a = avances[s.n];
          const vacio = s.reactivos === 0;
          const cerrada = !deep || vacio;
          const contestadas = a ? Object.keys(a.respuestas).length : 0;
          return (
            <button
              type="button"
              key={s.n}
              className="game-card sim-card"
              data-cerrada={cerrada ? "si" : undefined}
              disabled={cerrada}
              onClick={() => onAbrir(s.n)}
            >
              <span className="ic sim-num" aria-hidden>{s.n}</span>
              <div>
                <span className="h-sm">{s.nombre}</span>
                <p>
                  {vacio
                    ? "Todavía sin contenido."
                    : `${s.preguntas} ${s.preguntas === 1 ? "pregunta" : "preguntas"}${s.problemas ? ` · ${s.problemas} ${s.problemas === 1 ? "problema" : "problemas"}` : ""} · ${s.minutos} min`}
                </p>
                {vacio
                  ? <span className="pill modo-pista">próximamente</span>
                  : <Estado avance={a} contestadas={contestadas} total={s.reactivos} />}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** La píldora de cada tarjeta: sin empezar, en curso o calificado. */
function Estado({ avance, contestadas, total }: { avance?: AvanceSimulacro; contestadas: number; total: number }) {
  if (!avance) return <span className="pill modo-pista">sin empezar</span>;
  if (avance.estado === "en-curso") {
    return <span className="pill warn modo-pista">en curso · {contestadas} de {total}</span>;
  }
  const c = avance.resultado?.calificacion ?? 0;
  return (
    <span className={`pill modo-pista ${c >= APROBATORIA ? "ok" : "bad"}`}>
      calificado · {c} de 100
    </span>
  );
}

// ── El examen ─────────────────────────────────────────────────────────────

type FaseExamen = "cargando" | "fallo" | "cerrado" | "vacio" | "contestando" | "resultado";

function Examen({ n, onMuro, onVolver }: { n: number; onMuro?: () => void; onVolver: () => void }) {
  const [fase, setFase] = React.useState<FaseExamen>("cargando");
  const [motivo, setMotivo] = React.useState<MotivoFallo>("red");
  const [examen, setExamen] = React.useState<SimulacroCompleto | null>(null);
  /* Las opciones ya barajadas, una vez por reactivo y con la semilla del
     examen: ver `barajarConSemilla`. */
  const [orden, setOrden] = React.useState<OpcionSimulacro[][]>([]);
  const [respuestas, setRespuestas] = React.useState<Record<number, string>>({});
  const [inicio, setInicio] = React.useState<number>(0);
  const [resultado, setResultado] = React.useState<ResultadoSimulacro | null>(null);
  const [i, setI] = React.useState(0);
  const [confirmando, setConfirmando] = React.useState(false);
  const [ahora, setAhora] = React.useState(() => Date.now());
  const entregando = React.useRef(false);

  React.useEffect(() => {
    let vivo = true;
    fetch(`/api/simulacros?n=${n}`, { cache: "no-store" })
      .then((r) => {
        /* El 402 no es red ni sesión: es el plan. Se distingue antes de que
           `comprobarRespuesta` lo convierta en «no se pudo cargar». */
        if (r.status === 402) throw new Error("plan");
        return comprobarRespuesta(r);
      })
      .then((r) => r.json())
      .then((d: SimulacroCompleto) => {
        if (!vivo) return;
        if (!Array.isArray(d?.reactivos)) throw new Error("red");
        setExamen(d);
        /* Sin reactivos no hay examen que dar: se avisa y se vuelve. */
        if (!d.reactivos.length) { setFase("vacio"); return; }
        setOrden(d.reactivos.map((r, k) => barajarConSemilla(r.opts, d.semilla * 1000 + k)));
        const previo = leerAvance(n);
        if (previo?.estado === "entregado" && previo.resultado) {
          setRespuestas(previo.respuestas);
          setInicio(previo.inicio);
          setResultado(previo.resultado);
          setFase("resultado");
          return;
        }
        const avance: AvanceSimulacro = previo ?? { estado: "en-curso", inicio: Date.now(), respuestas: {} };
        if (!previo) guardarAvance(n, avance);
        setRespuestas(avance.respuestas);
        setInicio(avance.inicio);
        /* Se retoma en la primera sin contestar, que es donde se quedó. */
        const primera = d.reactivos.findIndex((_, k) => avance.respuestas[k] == null);
        setI(primera < 0 ? 0 : primera);
        setFase("contestando");
      })
      .catch((e: unknown) => {
        if (!vivo) return;
        if ((e as Error)?.message === "plan") { setFase("cerrado"); return; }
        setMotivo(motivoDeError(e));
        setFase("fallo");
      });
    return () => { vivo = false; };
  }, [n]);

  /* Cada reactivo arranca desde arriba: en un teléfono, la opción D de la
     anterior queda a media pantalla y la viñeta nueva empieza fuera de vista. */
  React.useEffect(() => {
    if (fase === "contestando") window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [i, fase]);

  const limite = inicio + (examen?.minutos ?? 0) * 60000;
  const restante = limite - ahora;

  const entregar = React.useCallback(() => {
    if (!examen || entregando.current) return;
    entregando.current = true;
    const res = calificar(examen.reactivos, respuestas, inicio);
    guardarAvance(n, { estado: "entregado", inicio, respuestas, resultado: res });
    /* LOS 165 ENTRAN AL PROGRESO DE UNA VEZ. Ver `registrarLote`: uno por uno
       dispararía 165 envíos simultáneos que se pisan entre sí. */
    registrarLote(examen.reactivos.map((r, k) => {
      const eligio = respuestas[k];
      const buena = r.opts.find((o) => o.ok);
      const elegida = eligio != null ? r.opts.find((o) => o.t === eligio) : undefined;
      return {
        tema: r.tema,
        acierto: !!elegida?.ok,
        detalle: {
          pregunta: r.q,
          eligio: eligio ?? "",
          correcta: buena?.t ?? "",
          porque: eligio == null ? "La dejaste sin contestar en el examen." : elegida?.why,
        },
      };
    }));
    setResultado(res);
    setConfirmando(false);
    setFase("resultado");
  }, [examen, respuestas, inicio, n]);

  /* El reloj. Un tic por segundo mientras se contesta; al llegar a cero se
     entrega solo, como en el aula. */
  React.useEffect(() => {
    if (fase !== "contestando") return;
    const t = window.setInterval(() => setAhora(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [fase]);
  React.useEffect(() => {
    if (fase === "contestando" && restante <= 0) entregar();
  }, [fase, restante, entregar]);

  function elegir(texto: string) {
    const nuevas = { ...respuestas, [i]: texto };
    setRespuestas(nuevas);
    guardarAvance(n, { estado: "en-curso", inicio, respuestas: nuevas });
  }

  function repetir() {
    borrarAvance(n);
    const avance: AvanceSimulacro = { estado: "en-curso", inicio: Date.now(), respuestas: {} };
    guardarAvance(n, avance);
    entregando.current = false;
    setRespuestas({});
    setInicio(avance.inicio);
    setResultado(null);
    setI(0);
    setAhora(Date.now());
    setFase("contestando");
  }

  if (fase === "fallo") return <EstadoFallo motivo={motivo} que="el examen" />;
  if (fase === "cargando") {
    return <div className="casos-cargando"><Skeleton /><Skeleton /><Skeleton /></div>;
  }
  if (fase === "cerrado") {
    return (
      <div className="narrow">
        <div className="sai-ia-cerrada" role="status">
          <p>{MENSAJE_SIMULACROS_FREE}</p>
          {onMuro && <button type="button" className="btn btn-dark" onClick={onMuro}>Ver planes</button>}
        </div>
        <div className="cierre-acciones">
          <button type="button" className="btn btn-line" onClick={onVolver}>Volver</button>
        </div>
      </div>
    );
  }
  if (!examen) return null;

  if (fase === "vacio") {
    return (
      <EmptyState
        level={0}
        title={`${examen.nombre} todavía no tiene contenido`}
        description="Se está preparando. Mientras, puedes abrir otro examen de la lista."
        action={<button type="button" className="btn btn-dark" onClick={onVolver}>Volver a las Flashcards</button>}
      />
    );
  }

  if (fase === "resultado" && resultado) {
    return <Resultado examen={examen} orden={orden} resultado={resultado} onVolver={onVolver} onRepetir={repetir} />;
  }

  const r = examen.reactivos[i];
  const opts = orden[i] ?? r.opts;
  const total = examen.reactivos.length;
  const contestadas = Object.keys(respuestas).length;
  const faltan = total - contestadas;
  const ultima = i >= total - 1;
  const avance = Math.round((contestadas / Math.max(total, 1)) * 100);
  const urgente = restante <= 5 * 60000;
  /* La viñeta de un problema se queda quieta entre incisos: es el mismo
     paciente. La clave cambia solo al cambiar de problema o de pregunta. */
  const claveVineta = r.problema ? `p${r.problema.n}` : `q${i}`;

  return (
    <div className="narrow sim-examen">
      <div className="view-head">
        <span className="sai-eyebrow casos-rotulo">{examen.nombre}</span>
        <h2 className="h-lg">
          {r.problema
            ? `Problema ${r.problema.n} de ${r.problema.de}`
            : `Pregunta ${i + 1} de ${examen.preguntas}`}
        </h2>
      </div>

      <div className="case-head sim-cabeza">
        <span className="pill">
          {i + 1} de {total}
          {r.problema && ` · inciso ${String.fromCharCode(97 + r.problema.inciso)})`}
        </span>
        <div className="case-prog" aria-hidden>
          <i style={{ "--sai-avance": avance } as React.CSSProperties} />
        </div>
        <span
          className="tiny diag-reloj sim-reloj"
          data-urgente={urgente ? "si" : undefined}
          role="timer"
          aria-label={`Tiempo restante ${formatoReloj(restante)}`}
        >
          {formatoReloj(restante)}
        </span>
      </div>

      {/* Sin viñeta no hay tarjeta: una pregunta directa no tiene caso que
          leer, y una caja vacía encima se lee como que falta algo. */}
      {r.vineta && <div className="vignette" key={claveVineta}>{r.vineta}</div>}
      <p className="qtext">{r.q}</p>

      <div className="opts" key={`o${i}`} role="radiogroup" aria-label="Opciones">
        {opts.map((o, k) => {
          const sel = respuestas[i] === o.t;
          return (
            <button
              type="button"
              key={o.t}
              className={`opt${sel ? " sel" : ""}`}
              onClick={() => elegir(o.t)}
              role="radio"
              aria-checked={sel}
            >
              <span className="k" aria-hidden>{String.fromCharCode(65 + k)}</span>
              <span>{o.t}</span>
            </button>
          );
        })}
      </div>

      {confirmando ? (
        <div className="card sim-entrega" role="alertdialog" aria-labelledby={`sim-entrega-${n}`}>
          <span className="h-sm" id={`sim-entrega-${n}`}>¿Entregar el examen?</span>
          <p className="mute">
            {faltan > 0
              ? `Te faltan ${faltan} por contestar; las que dejes en blanco cuentan como falladas.`
              : `Contestaste las ${total}. Al entregar ves tu calificación y lo que fallaste.`}
          </p>
          <div className="case-foot">
            <button type="button" className="btn btn-line" onClick={() => setConfirmando(false)}>Seguir contestando</button>
            <button type="button" className="btn btn-dark" onClick={entregar}>Entregar</button>
          </div>
        </div>
      ) : (
        <div className="case-foot">
          <span className="tiny">
            {respuestas[i] == null ? "Puedes dejarla y volver después." : "Puedes cambiarla hasta entregar."}
          </span>
          <button type="button" className="btn btn-line" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}>
            Anterior
          </button>
          {ultima ? (
            <button type="button" className="btn btn-dark" onClick={() => setConfirmando(true)}>Entregar</button>
          ) : (
            <button type="button" className="btn btn-dark" onClick={() => setI(i + 1)}>Siguiente</button>
          )}
        </div>
      )}

      {/* El mapa del examen: para saltar a una pregunta y ver cuáles faltan.
          Plegado por omisión —165 celdas debajo de cada pregunta serían más
          pantalla que la pregunta— y con cada celda a 44, que es lo que pide
          el dedo. */}
      <details className="sim-mapa">
        <summary className="btn btn-line btn-sm">Ver el mapa del examen · {contestadas} de {total} contestadas</summary>
        <div className="sim-mapa-celdas" role="list">
          {examen.reactivos.map((x, k) => (
            <button
              type="button"
              role="listitem"
              key={k}
              className="sim-celda"
              data-hecha={respuestas[k] != null ? "si" : undefined}
              aria-current={k === i ? "true" : undefined}
              aria-label={`${x.problema ? `Problema ${x.problema.n}, inciso ${String.fromCharCode(97 + x.problema.inciso)}` : `Pregunta ${k + 1}`}${respuestas[k] != null ? ", contestada" : ""}`}
              onClick={() => setI(k)}
            >
              {k + 1}
            </button>
          ))}
        </div>
      </details>

      <div className="sim-salida">
        {!ultima && (
          <button type="button" className="btn btn-line btn-sm" onClick={() => setConfirmando(true)}>
            Entregar ahora
          </button>
        )}
        <button type="button" className="btn btn-line btn-sm" onClick={onVolver}>Guardar y salir</button>
      </div>
    </div>
  );
}

// ── El resultado ──────────────────────────────────────────────────────────

function Resultado({
  examen,
  orden,
  resultado,
  onVolver,
  onRepetir,
}: {
  examen: SimulacroCompleto;
  orden: OpcionSimulacro[][];
  resultado: ResultadoSimulacro;
  onVolver: () => void;
  onRepetir: () => void;
}) {
  const aprobado = resultado.calificacion >= APROBATORIA;
  const sinContestar = resultado.total - resultado.contestadas;

  return (
    <div className="narrow cierre">
      <div className="cierre-cabeza">
        <span className={`pill ${aprobado ? "ok" : "bad"}`}>
          {aprobado ? `Aprobado · ${APROBATORIA} o más` : `Por debajo de ${APROBATORIA}`}
        </span>
        <h1 className="h-xl">{resultado.calificacion} de 100</h1>
        <p className="mute">
          {examen.nombre}: {resultado.aciertos} de {resultado.total} correctas
          en {resultado.minutos} {resultado.minutos === 1 ? "minuto" : "minutos"}.
        </p>
      </div>

      <div className="grid3">
        <div className="kpi">
          <span className="num">{resultado.teoria.aciertos}<span className="sim-de"> / {resultado.teoria.total}</span></span>
          <p className="tiny">preguntas</p>
        </div>
        <div className="kpi">
          <span className="num">{resultado.problemas.aciertos}<span className="sim-de"> / {resultado.problemas.total}</span></span>
          <p className="tiny">incisos de problemas</p>
        </div>
        <div className="kpi">
          <span className="num">{sinContestar}</span>
          <p className="tiny">sin contestar</p>
        </div>
      </div>

      <div className="card card-p22 card-sep">
        <span className="h-sm">Por tema, de lo más flojo a lo más firme</span>
        <div className="sim-temas">
          {resultado.porTema.map((f) => {
            const pct = Math.round((f.aciertos / f.total) * 100);
            const estado = estadoDesde(pct);
            const tono = estado === "solido" ? "ok" : estado === "repasar" ? "warn" : "bad";
            return (
              <div className="list-row" key={f.tema}>
                <span className={`pill ${tono}`}>{pct} %</span>
                <div className="b">
                  <span>{f.tema}</span>
                  <p>{f.aciertos} de {f.total}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {resultado.fallos.length > 0 && (
        <div className="card card-p22 card-sep">
          <span className="h-sm">Lo que fallaste, con su porqué</span>
          <p className="mute sim-nota">
            Estas {resultado.fallos.length} ya están en «Lo fallado» y cuentan para tu dominio, como cualquier sesión.
          </p>
          {resultado.fallos.map((f) => {
            const r = examen.reactivos[f.indice];
            const opts = orden[f.indice] ?? r.opts;
            const letra = (t: string) => {
              const k = opts.findIndex((o) => o.t === t);
              return k >= 0 ? `${String.fromCharCode(65 + k)}. ` : "";
            };
            return (
              <div className="list-row" key={f.indice}>
                <span className="pill bad">{f.indice + 1}</span>
                <div className="b">
                  <span>{f.q}</span>
                  <p>
                    {f.eligio ? <>Elegiste {letra(f.eligio)}{f.eligio}. </> : <>La dejaste en blanco. </>}
                    La correcta era {letra(f.correcta)}{f.correcta}.
                  </p>
                  <p>{f.porque}</p>
                  <p className="tiny">{r.subtema ? `${r.subtema} · ${r.tema}` : r.tema}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="cierre-acciones">
        <button type="button" className="btn btn-line" onClick={onVolver}>Volver a las Flashcards</button>
        <button type="button" className="btn btn-dark" onClick={onRepetir}>Repetir este examen</button>
      </div>
    </div>
  );
}
