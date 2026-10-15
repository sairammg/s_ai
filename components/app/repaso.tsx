"use client";

import * as React from "react";
import { EstadoFallo, motivoDeError, comprobarRespuesta, type MotivoFallo } from "@/components/app/fallo";
import { EmptyState, FeedbackState, Skeleton, Table } from "@/components/sai";
import { Ficha } from "@/components/app/controles";
import { Opciones } from "@/components/app/opcion";
import { Sugerencias } from "@/components/app/sugerencias";
import { armarMazo, dominioSuave, LARGO_SESION } from "@/lib/repaso";
import { barajar, esCorrecta, pista, sugerencias, type Caso } from "@/lib/practica";
import { leerProgreso, registrarIntento } from "@/lib/progreso";
import { TEMARIO, type Materia, type Topico } from "@/lib/temario";
import type { CasoMultiple } from "@/components/app/casos";
import { Explicame } from "@/components/app/explicame";

/**
 * Repaso: una sesión mezclada de todo el temario, no la ronda de un tema.
 *
 * Vive donde antes había un callejón sin salida — entrar a Práctica sin haber
 * elegido tema mostraba un cartel de «elige un tema». Ahora esa misma pantalla
 * es la más útil de la app: el mazo se arma con lo que peor dominas.
 *
 * El mazo mezcla los dos bancos de teoría, opción múltiple y escribir el
 * fármaco, porque reconocer entre cuatro opciones y sacar el nombre de la nada
 * son dos habilidades distintas y el examen pide las dos.
 */

type Reactivo =
  | { tipo: "opcion"; tema: string; asesino?: boolean; caso: CasoMultiple }
  | { tipo: "escribir"; tema: string; asesino?: boolean; caso: Caso };

type Fase = "cargando" | "config" | "jugando" | "fin" | "fallo";
type Fallo = { tema: string; q: string; correcta: string };

export function Repaso({
  materia,
  topicos: topicosProp,
  filtro,
  onTemario,
  onMuro,
}: {
  materia: Materia;
  /** Los tópicos del bloque elegido. Sin ellos, el temario entero de la materia. */
  topicos?: Topico[];
  /** Deja pasar solo los reactivos del bloque (tema y concepto). */
  filtro?: (x: { tema: string; concepto?: string }) => boolean;
  onTemario: () => void;
  /** Se llama al cerrar una sesión que el plan gratis recortó. */
  onMuro?: () => void;
}) {
  const [fase, setFase] = React.useState<Fase>("cargando");
  /* Qué falló: la sesión o la red. Son dos problemas distintos con dos
     salidas distintas, y ofrecer el botón equivocado cuesta el doble justo
     cuando el alumno ya está molesto. */
  const [motivo, setMotivo] = React.useState<MotivoFallo>("red");
  const [multiples, setMultiples] = React.useState<CasoMultiple[]>([]);
  const [escritos, setEscritos] = React.useState<Caso[]>([]);
  const [deep, setDeep] = React.useState(false);
  const [excluidos, setExcluidos] = React.useState<Set<string>>(new Set());

  const [mazo, setMazo] = React.useState<Reactivo[]>([]);
  const [i, setI] = React.useState(0);
  const [aciertos, setAciertos] = React.useState(0);
  const [fallos, setFallos] = React.useState<Fallo[]>([]);

  // Estado de un reactivo de opción múltiple.
  const [orden, setOrden] = React.useState<CasoMultiple["incisos"][0]["opts"]>([]);
  const [elegida, setElegida] = React.useState<number | null>(null);

  // Estado de un reactivo de escribir.
  const [valor, setValor] = React.useState("");
  const [tiros, setTiros] = React.useState(0);
  const [aviso, setAviso] = React.useState<string | null>(null);
  const [abierto, setAbierto] = React.useState(false);
  const [resuelto, setResuelto] = React.useState(false);
  const [acertoEscrito, setAcertoEscrito] = React.useState(false);
  const campo = React.useRef<HTMLInputElement>(null);

  const topicos = topicosProp ?? TEMARIO[materia].topicos;

  React.useEffect(() => {
    let vivo = true;
    fetch("/api/contenido")
      /* `comprobarRespuesta` en vez de `r.ok ? r.json() : null`: así un 401
         o un 500 LANZAN, y el `catch` de abajo puede distinguir de qué se trata.
         Devolviendo `null` en silencio, un fallo de red acababa pintando el
         estado de vacío — o sea diciéndole al alumno que no hay contenido. */
      .then(comprobarRespuesta)
      .then((r) => r.json())
      .then((datos) => {
        if (!vivo) return;
        setMultiples(datos?.contenido?.CASOS_TEORIA ?? []);
        setEscritos(datos?.contenido?.DR_CASOS ?? []);
        setDeep(!!datos?.deep);
        setFase("config");
      })
      .catch((e: unknown) => { if (!vivo) return; setMotivo(motivoDeError(e)); setFase("fallo"); });
    return () => { vivo = false; };
  }, []);

  /** Todos los reactivos de teoría, de los dos bancos, con su tipo marcado. */
  const universo = React.useMemo<Reactivo[]>(
    () => [
      ...multiples.filter((c) => !filtro || filtro(c)).map((c) => ({ tipo: "opcion" as const, tema: c.tema, asesino: c.asesino, caso: c })),
      ...escritos.filter((c) => !filtro || filtro(c)).map((c) => ({ tipo: "escribir" as const, tema: c.tema, asesino: c.asesino, caso: c })),
    ],
    [multiples, escritos, filtro]
  );

  const conteo = React.useMemo(() => {
    const c: Record<string, number> = {};
    for (const t of topicos) {
      c[t.titulo] = universo.filter((r) => t.temas.includes(r.tema)).length;
    }
    return c;
  }, [universo, topicos]);

  const disponibles = React.useMemo(
    () =>
      topicos
        .filter((t) => !excluidos.has(t.titulo) && (conteo[t.titulo] ?? 0) > 0)
        .flatMap((t) => universo.filter((r) => t.temas.includes(r.tema))),
    [topicos, excluidos, conteo, universo]
  );

  function limpiarReactivo() {
    setElegida(null);
    setValor("");
    setTiros(0);
    setAviso(null);
    setAbierto(false);
    setResuelto(false);
    setAcertoEscrito(false);
  }

  function empezar() {
    const nuevo = armarMazo(disponibles, leerProgreso(), LARGO_SESION);
    if (!nuevo.length) return;
    setMazo(nuevo);
    setI(0);
    setAciertos(0);
    setFallos([]);
    limpiarReactivo();
    setFase("jugando");
  }

  const actual = mazo[i];

  // Las opciones se barajan una vez por reactivo, no en cada render.
  React.useEffect(() => {
    if (actual?.tipo === "opcion") setOrden(barajar(actual.caso.incisos[0].opts));
  }, [actual]);

  function anotar(tema: string, bien: boolean, q: string, correcta: string) {
    registrarIntento(tema, bien);
    if (bien) setAciertos((a) => a + 1);
    else setFallos((f) => [...f, { tema, q, correcta }]);
  }

  function responderOpcion(k: number) {
    if (elegida != null || actual?.tipo !== "opcion") return;
    setElegida(k);
    const buena = orden.find((o) => o.ok);
    anotar(
      actual.tema,
      !!orden[k].ok,
      actual.caso.incisos[0].q,
      buena?.t ?? ""
    );
  }

  function comprobarEscrito(respuesta?: string) {
    if (actual?.tipo !== "escribir" || resuelto) return;
    const c = actual.caso;
    const val = (respuesta ?? valor).trim();
    if (val.length < 3) { setAviso("Escribe el fármaco."); return; }
    setAbierto(false);

    if (esCorrecta(c, val)) {
      setAcertoEscrito(true);
      setResuelto(true);
      anotar(actual.tema, true, c.q || "¿Qué fármaco corresponde?", c.ans);
      return;
    }
    const n = tiros + 1;
    setTiros(n);
    if (n >= 2) {
      setAcertoEscrito(false);
      setResuelto(true);
      anotar(actual.tema, false, c.q || "¿Qué fármaco corresponde?", c.ans);
    } else {
      setAviso(`Esa no. Te queda 1 intento. ${pista(c)}`);
    }
  }

  function siguiente() {
    if (i >= mazo.length - 1) { cerrar(); return; }
    setI(i + 1);
    limpiarReactivo();
    setTimeout(() => campo.current?.focus(), 60);
  }

  function cerrar() {
    setFase("fin");
    if (!deep) onMuro?.();
  }

  if (fase === "fallo") return <EstadoFallo motivo={motivo} que="el banco de repaso" />;

  if (fase === "cargando") {
    return <div className="casos-cargando"><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  // ── configuración ────────────────────────────────────────────────────────
  if (fase === "config") {
    if (!disponibles.length) {
      return (
        <EmptyState
          level={0}
          title="Todavía no hay con qué armar un repaso"
          description="El repaso mezcla reactivos de todo el temario. Abre un tema desde el temario para practicarlo directo."
          action={<button type="button" className="btn btn-line" onClick={onTemario}>Ver el temario</button>}
        />
      );
    }
    const progreso = leerProgreso();
    const nOpcion = disponibles.filter((r) => r.tipo === "opcion").length;
    const nEscribir = disponibles.length - nOpcion;
    /* La misma cabecera que Casos y Práctica —`view-head` con `h-lg`— y no un
       título propio a 34 px: es la regla 11 del CLAUDE.md, un solo vocabulario
       de títulos. */
    return (
      <div className="narrow">
        <div className="view-head">
          <h2 className="sai-dos-tonos">
            <span className="sai-dos-tonos-gris">Repaso,</span>
            <span>todo el temario mezclado.</span>
          </h2>
          <p>
            {LARGO_SESION} reactivos de temas distintos, de opción múltiple y de
            escribir el fármaco. No salen al azar: caen más los de lo que peor
            dominas y los temas asesinos. Practicar lo que ya sabes se siente
            productivo y no lo es.
          </p>
        </div>

        <div className="card repaso-panel">
          <div className="sai-eyebrow repaso-rotulo">
            qué entra · toca para sacar un tema
          </div>
          <div className="repaso-fichas">
            {topicos.map((t) => {
              const n = conteo[t.titulo] ?? 0;
              if (!n) return null;
              const dentro = !excluidos.has(t.titulo);
              const dom = Math.round(dominioSuave(progreso, t.temas) * 100);
              return (
                <Ficha
                  key={t.titulo}
                  activa={dentro}
                  multiple
                  title={dom ? `Dominio ${dom} %` : "Sin practicar"}
                  onClick={() =>
                    setExcluidos((s) => {
                      const n2 = new Set(s);
                      if (n2.has(t.titulo)) n2.delete(t.titulo);
                      else n2.add(t.titulo);
                      return n2;
                    })
                  }
                >
                  {t.titulo} · {dom ? `${dom} %` : `${n}`}
                </Ficha>
              );
            })}
          </div>
        </div>

        {/* La misma fila de acciones que el pie de un caso: la nota a la
            izquierda, la acción primaria a la derecha. */}
        <div className="case-foot">
          <span className="tiny">
            {nOpcion} de opción múltiple y {nEscribir} de escribir
            {!deep && " en tu plan"}
          </span>
          <button type="button" className="btn btn-dark" onClick={empezar}>Empezar el repaso</button>
        </div>
      </div>
    );
  }

  // ── resumen ──────────────────────────────────────────────────────────────
  if (fase === "fin" || !actual) {
    const respondidos = aciertos + fallos.length;
    const porTema: Record<string, { bien: number; total: number }> = {};
    for (const r of mazo.slice(0, respondidos)) {
      (porTema[r.tema] ??= { bien: 0, total: 0 }).total++;
    }
    for (const t of Object.keys(porTema)) {
      porTema[t].bien = porTema[t].total - fallos.filter((f) => f.tema === t).length;
    }
    const pct = respondidos ? Math.round((aciertos / respondidos) * 100) : 0;

    /* LA MISMA PANTALLA DE CIERRE que `casos.tsx` y `practica.tsx`: píldora,
       cifra en `h-xl` y las acciones al pie. Antes tenía cabecera propia con
       la cifra a tamaño display y un distintivo de porcentaje: la misma
       sesión contada distinto según por qué puerta entraste. */
    return (
      <div className="narrow cierre">
        <div className="cierre-cabeza">
          <span className={`pill${pct >= 70 ? " ok" : ""}`}>Repaso terminado</span>
          <h1 className="h-xl">
            {respondidos > 0 ? `${aciertos} de ${respondidos} correctos` : "Terminaste sin contestar"}
          </h1>
          <p className="mute">
            {respondidos > 0 ? `${pct} % de aciertos.` : "La próxima ronda cuenta igual."}
          </p>
        </div>

        {Object.keys(porTema).length > 0 && (
          <div className="repaso-tabla">
            <Table
              dense
              columns={[
                { key: "tema", label: "Tema" },
                { key: "bien", label: "Aciertos", align: "right" },
                { key: "total", label: "Vistos", align: "right" },
              ]}
              rows={Object.entries(porTema)
                .sort((a, b) => a[1].bien / a[1].total - b[1].bien / b[1].total)
                .map(([tema, d]) => ({ id: tema, tema, bien: d.bien, total: d.total }))}
            />
          </div>
        )}

        {fallos.length > 0 && (
          <div className="card card-p22 card-sep">
            <span className="h-sm">Lo que falló</span>
            {fallos.map((f, k) => (
              <div className="list-row" key={k}>
                <span className="pill bad">falló</span>
                <div className="b">
                  <span>{f.q}</span>
                  <p>{f.tema} · era: {f.correcta}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="cierre-acciones">
          <button type="button" className="btn btn-line" onClick={onTemario}>Ir al temario</button>
          <button type="button" className="btn btn-dark" onClick={() => setFase("config")}>Otra ronda</button>
        </div>
      </div>
    );
  }

  // ── sesión ───────────────────────────────────────────────────────────────
  const contestado = actual.tipo === "opcion" ? elegida != null : resuelto;

  const avance = Math.round(((i + (contestado ? 1 : 0)) / Math.max(mazo.length, 1)) * 100);

  /* LA MISMA CABECERA Y LA MISMA VIÑETA QUE `casos.tsx`: píldora con el
     conteo, la línea de avance y el tema en `tiny`; la viñeta en `.vignette`
     y la pregunta en `.qtext`. Antes llevaba un distintivo, un chip que no
     era filtro y una barra propia: tres piezas para decir lo que Casos dice
     con una fila. Un alumno que pasa de un modo a otro no debería notar que
     cambió de pantalla. El tipo de reactivo —opción o escribir— va junto al
     tema, que es lo único que aquí cambia entre uno y otro. */
  return (
    <div className="narrow">
      <div className="case-head">
        <span className="pill">
          {i + 1} de {mazo.length} · {aciertos} bien
        </span>
        <div className="case-prog">
          <i style={{ "--sai-avance": avance } as React.CSSProperties} />
        </div>
        <span className="tiny">
          {actual.tema}
          {actual.asesino && " · pesa ×1.6"}
          {" · "}
          {actual.tipo === "opcion" ? "opción múltiple" : "escribir"}
        </span>
      </div>

      {/* `key` fuerza el remontaje y con él la entrada. Solo la tarjeta:
          el campo de escribir lleva foco propio y remontarlo tiraría el
          cursor del alumno a media palabra. */}
      <div className="sai-reactivo" key={i}>
        {/* Es lectura, no datos: la columna `narrow` la capa a una medida
            cómoda. Una viñeta clínica a 100 caracteres por línea obliga a
            rastrear con el dedo para no perder el renglón. */}
        {actual.caso.vineta && <div className="vignette">{actual.caso.vineta}</div>}
        <p className="qtext">
          {actual.tipo === "opcion"
            ? actual.caso.incisos[0].q
            : actual.caso.q || "¿Qué fármaco corresponde?"}
        </p>
      </div>

      {actual.tipo === "opcion" ? (
        <div className="repaso-opciones">
          <Opciones opciones={orden} elegida={elegida} onElegir={responderOpcion} />
        </div>
      ) : (
        <Escribir
          campo={campo}
          valor={valor}
          resuelto={resuelto}
          abierto={abierto}
          banco={escritos}
          onCambio={(v) => { setValor(v); setAbierto(true); setAviso(null); }}
          onCerrar={() => setAbierto(false)}
          onComprobar={comprobarEscrito}
        />
      )}

      {actual.tipo === "escribir" && aviso && !resuelto && (
        <div className="sai-acuse repaso-acuse" data-tono="revisar">
          <FeedbackState tone="revisar" hint={aviso}>
            Revisa tu respuesta
          </FeedbackState>
        </div>
      )}

      {contestado && (
        <div className="sai-acuse repaso-acuse" data-tono={(actual.tipo === "opcion" ? !!orden[elegida!]?.ok : acertoEscrito) ? "correcto" : "revisar"}>
          <FeedbackState
            tone={
              (actual.tipo === "opcion" ? !!orden[elegida!]?.ok : acertoEscrito)
                ? "correcto"
                : "revisar"
            }
            hint={
              actual.tipo === "opcion"
                ? (() => {
                    const correcta = orden.findIndex((o) => o.ok);
                    return orden[elegida!]?.ok
                      ? orden[elegida!].why
                      : [orden[elegida!]?.why, `Correcta: ${orden[correcta]?.t}. ${orden[correcta]?.why ?? ""}`]
                          .filter(Boolean)
                          .join(" ");
                  })()
                : actual.caso.exp
            }
          >
            {actual.tipo === "opcion"
              ? orden[elegida!]?.ok ? "Correcto" : "Esa no"
              : acertoEscrito ? `Correcto: ${actual.caso.ans}` : `La respuesta era ${actual.caso.ans}`}
          </FeedbackState>
        </div>
      )}

      {contestado && (
        <Explicame
          onMuro={onMuro}
          contexto={
            actual.tipo === "opcion"
              ? {
                  tema: actual.tema,
                  vineta: actual.caso.vineta,
                  pregunta: actual.caso.incisos[0].q,
                  eligio: orden[elegida!]?.t,
                  correcta: orden.find((o) => o.ok)?.t ?? "",
                  explicacion: orden.find((o) => o.ok)?.why,
                }
              : {
                  tema: actual.tema,
                  vineta: actual.caso.vineta,
                  pregunta: actual.caso.q || "¿Qué fármaco corresponde?",
                  correcta: actual.caso.ans,
                  explicacion: actual.caso.exp,
                }
          }
        />
      )}

      {/* El pie de un caso, como en `casos.tsx`: la salida en línea y la
          acción que avanza en tinta. Cuando la opción múltiple aún no se
          contestó no hay acción —se contesta tocando— y el pie solo trae la
          salida. */}
      <div className="case-foot">
        <button type="button" className="btn btn-line" onClick={cerrar}>Terminar</button>
        {contestado ? (
          <button type="button" className="btn btn-dark" onClick={siguiente}>
            {i >= mazo.length - 1 ? "Ver resultado" : "Siguiente"}
          </button>
        ) : actual.tipo === "escribir" ? (
          <button
            type="button"
            className="btn btn-dark"
            onClick={() => comprobarEscrito()}
            disabled={valor.trim().length < 3}
          >
            Comprobar respuesta
          </button>
        ) : null}
      </div>
    </div>
  );
}


/**
 * El campo de escribir, con su autocompletado.
 *
 * Las sugerencias se arman del banco completo y no del mazo: con veinte
 * reactivos mezclados, sacarlas del mazo dejaría un puñado de nombres y
 * regalaría la respuesta.
 */
function Escribir({
  campo,
  valor,
  resuelto,
  abierto,
  banco,
  onCambio,
  onCerrar,
  onComprobar,
}: {
  campo: React.RefObject<HTMLInputElement>;
  valor: string;
  resuelto: boolean;
  abierto: boolean;
  banco: Caso[];
  onCambio: (v: string) => void;
  onCerrar: () => void;
  onComprobar: (respuesta?: string) => void;
}) {
  const opciones = React.useMemo(
    () => (abierto ? sugerencias(valor, banco) : []),
    [abierto, valor, banco]
  );
  if (resuelto) return null;
  return (
    <div className="escribir-campo">
      <input
        ref={campo}
        value={valor}
        placeholder="Escribe el fármaco"
        autoComplete="off"
        autoFocus
        onChange={(e) => onCambio(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") { e.preventDefault(); onComprobar(); }
          else if (e.key === "Escape") onCerrar();
        }}
        className="field"
      />
      {opciones.length > 0 && (
        <Sugerencias opciones={opciones} onElegir={onComprobar} />
      )}
    </div>
  );
}
