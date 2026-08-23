"use client";

import * as React from "react";
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  FeedbackState,
  Icon,
  ProgressBar,
  Skeleton,
  Table,
} from "@/components/sai";
import { Ficha } from "@/components/app/controles";
import { armarMazo, dominioSuave, LARGO_SESION } from "@/lib/repaso";
import { barajar, esCorrecta, pista, sugerencias, type Caso } from "@/lib/practica";
import { leerProgreso, registrarIntento } from "@/lib/progreso";
import { TEMARIO, type Materia } from "@/lib/temario";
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

type Fase = "cargando" | "config" | "jugando" | "fin";
type Fallo = { tema: string; q: string; correcta: string };

export function Repaso({
  materia,
  onTemario,
  onMuro,
}: {
  materia: Materia;
  onTemario: () => void;
  /** Se llama al cerrar una sesión que el plan gratis recortó. */
  onMuro?: () => void;
}) {
  const [fase, setFase] = React.useState<Fase>("cargando");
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

  const topicos = TEMARIO[materia].topicos;

  React.useEffect(() => {
    let vivo = true;
    fetch("/api/contenido")
      .then((r) => (r.ok ? r.json() : null))
      .then((datos) => {
        if (!vivo) return;
        setMultiples(datos?.contenido?.CASOS_TEORIA ?? []);
        setEscritos(datos?.contenido?.DR_CASOS ?? []);
        setDeep(!!datos?.deep);
        setFase("config");
      })
      .catch(() => { if (vivo) setFase("config"); });
    return () => { vivo = false; };
  }, []);

  /** Todos los reactivos de teoría, de los dos bancos, con su tipo marcado. */
  const universo = React.useMemo<Reactivo[]>(
    () => [
      ...multiples.map((c) => ({ tipo: "opcion" as const, tema: c.tema, asesino: c.asesino, caso: c })),
      ...escritos.map((c) => ({ tipo: "escribir" as const, tema: c.tema, asesino: c.asesino, caso: c })),
    ],
    [multiples, escritos]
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

  if (fase === "cargando") {
    return <div style={{ display: "grid", gap: 14 }}><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  // ── configuración ────────────────────────────────────────────────────────
  if (fase === "config") {
    if (!disponibles.length) {
      return (
        <EmptyState
          level={0}
          title="Todavía no hay con qué armar un repaso"
          description="El repaso mezcla reactivos de todo el temario. Abre un tema desde el temario para practicarlo directo."
          action={<Button variant="secundaria" size="medio" onClick={onTemario}>Ver el temario</Button>}
        />
      );
    }
    const progreso = leerProgreso();
    const nOpcion = disponibles.filter((r) => r.tipo === "opcion").length;
    const nEscribir = disponibles.length - nOpcion;
    return (
      <>
        <header style={{ marginBottom: 24 }}>
          <div className="sai-eyebrow">repaso</div>
          <h1
            style={{
              margin: "8px 0 0",
              fontFamily: "var(--sai-tipo-familia)",
              fontSize: "var(--sai-tipo-display-m)",
              fontWeight: "var(--sai-tipo-peso-display)" as unknown as number,
              letterSpacing: "var(--sai-tipo-interletra-display-m)",
              color: "var(--sai-color-tinta)",
            }}
          >
            Todo el temario, mezclado
          </h1>
          <p className="sai-medida" style={{ margin: "10px 0 0", fontSize: 14.5, color: "var(--sai-color-apagado)" }}>
            {LARGO_SESION} reactivos de temas distintos, de opción múltiple y de
            escribir el fármaco. No salen al azar: caen más los de lo que peor
            dominas y los temas asesinos. Practicar lo que ya sabes se siente
            productivo y no lo es.
          </p>
        </header>

        <Card level={0} padding={20} style={{ marginBottom: 18 }}>
          <div className="sai-eyebrow" style={{ marginBottom: 12 }}>
            qué entra · toca para sacar un tema
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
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
        </Card>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
          <Button size="medio" onClick={empezar}>
            Empezar el repaso
          </Button>
          <span style={{ fontSize: 12.5, color: "var(--sai-color-apagado)" }}>
            {nOpcion} de opción múltiple y {nEscribir} de escribir
            {!deep && " en tu plan"}
          </span>
        </div>
      </>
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

    return (
      <>
        <header style={{ marginBottom: 22 }}>
          <div className="sai-eyebrow">repaso terminado</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 14, marginTop: 8 }}>
            <span
              style={{
                fontFamily: "var(--sai-tipo-familia)",
                fontSize: "var(--sai-tipo-display-l)",
                fontWeight: "var(--sai-tipo-peso-display)" as unknown as number,
                color: "var(--sai-color-tinta)",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {aciertos}/{respondidos}
            </span>
            {respondidos > 0 && (
              <Badge tone={pct >= 70 ? "verificado" : "revision"} dot>{pct} %</Badge>
            )}
          </div>
        </header>

        {Object.keys(porTema).length > 0 && (
          <div style={{ marginBottom: 20 }}>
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
          <Card level={0} padding={20} style={{ marginBottom: 20 }}>
            <div className="sai-eyebrow" style={{ marginBottom: 12 }}>lo que falló</div>
            <div style={{ display: "grid", gap: 12 }}>
              {fallos.map((f, k) => (
                <div key={k}>
                  <p style={{ margin: 0, fontSize: 13.5, color: "var(--sai-color-tinta)" }}>{f.q}</p>
                  <p style={{ margin: "3px 0 0", fontSize: 12.5, color: "var(--sai-color-apagado)" }}>
                    {f.tema} · era: {f.correcta}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        )}

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <Button size="medio" onClick={() => setFase("config")}>Otra ronda</Button>
          <Button variant="texto" size="medio" onClick={onTemario}>Ir al temario</Button>
        </div>
      </>
    );
  }

  // ── sesión ───────────────────────────────────────────────────────────────
  const contestado = actual.tipo === "opcion" ? elegida != null : resuelto;

  return (
    <>
      <header style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
          <Badge tone={actual.asesino ? "revision" : "activo"} dot>
            {actual.tema}
          </Badge>
          {/* Este NO es un filtro: dice qué tipo de reactivo es. Se queda como
              etiqueta —convertirlo en botón sería prometer una acción que no
              existe— pero sin el cursor de mano que trae el Chip por omisión. */}
          <Chip active={false} style={{ cursor: "default" }}>
            {actual.tipo === "opcion" ? "Opción múltiple" : "Escribir"}
          </Chip>
          <span style={{ marginLeft: "auto", fontSize: 12.5, color: "var(--sai-color-apagado)", fontVariantNumeric: "tabular-nums" }}>
            {i + 1} / {mazo.length} · {aciertos} {aciertos === 1 ? "acierto" : "aciertos"}
          </span>
        </div>
        <ProgressBar value={((i + (contestado ? 1 : 0)) / mazo.length) * 100} height={3} />
      </header>

      <Card level={0} padding={28} style={{ marginBottom: 18 }}>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.62, color: "var(--sai-color-tinta)" }}>
          {actual.caso.vineta}
        </p>
        <p style={{ margin: "16px 0 0", fontSize: 14.5, fontWeight: 500, color: "var(--sai-color-tinta)" }}>
          {actual.tipo === "opcion"
            ? actual.caso.incisos[0].q
            : actual.caso.q || "¿Qué fármaco corresponde?"}
        </p>
      </Card>

      {actual.tipo === "opcion" ? (
        <OpcionMultiple orden={orden} elegida={elegida} onElegir={responderOpcion} />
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
        <FeedbackState tone="revisar" hint={aviso} style={{ marginBottom: 18 }}>
          Revisa tu respuesta
        </FeedbackState>
      )}

      {contestado && (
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
          style={{ marginBottom: 18 }}
        >
          {actual.tipo === "opcion"
            ? orden[elegida!]?.ok ? "Correcto" : "Esa no"
            : acertoEscrito ? `Correcto: ${actual.caso.ans}` : `La respuesta era ${actual.caso.ans}`}
        </FeedbackState>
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

      <div style={{ display: "flex", gap: 12 }}>
        {contestado ? (
          <Button onClick={siguiente}>
            {i >= mazo.length - 1 ? "Ver resultado" : "Siguiente"}
          </Button>
        ) : actual.tipo === "escribir" ? (
          <Button onClick={() => comprobarEscrito()} disabled={valor.trim().length < 3}>
            Comprobar respuesta
          </Button>
        ) : null}
        <Button variant="texto" onClick={cerrar}>Terminar</Button>
      </div>
    </>
  );
}

/** Las cuatro opciones, con su filo de estado. */
function OpcionMultiple({
  orden,
  elegida,
  onElegir,
}: {
  orden: CasoMultiple["incisos"][0]["opts"];
  elegida: number | null;
  onElegir: (k: number) => void;
}) {
  const correcta = orden.findIndex((o) => o.ok);
  return (
    <div style={{ display: "grid", gap: 8, marginBottom: 18 }}>
      {orden.map((o, k) => {
        const esCorrectaOp = elegida != null && k === correcta;
        const esFallo = elegida === k && !o.ok;
        const borde = esCorrectaOp
          ? "var(--sai-color-menta-600)"
          : esFallo
            ? "var(--sai-color-terracota-600)"
            : "transparent";
        return (
          <button
            key={o.t}
            onClick={() => onElegir(k)}
            disabled={elegida != null}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              textAlign: "left",
              padding: "14px 16px",
              borderRadius: "var(--sai-radio-fila)",
              border: `1px solid ${borde}`,
              background: "var(--sai-color-relleno)",
              fontFamily: "var(--sai-tipo-familia)",
              fontSize: 14.5,
              color: "var(--sai-color-tinta)",
              cursor: elegida == null ? "pointer" : "default",
            }}
          >
            <span style={{ width: 22, fontSize: 12.5, fontVariantNumeric: "tabular-nums", color: "var(--sai-color-apagado-claro)" }}>
              {String.fromCharCode(65 + k)}
            </span>
            <span style={{ flex: 1 }}>{o.t}</span>
            {esCorrectaOp && (
              <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "var(--sai-color-menta-900)" }}>
                <Icon name="correcto" size={16} color="var(--sai-color-menta-600)" />
                correcta
              </span>
            )}
            {esFallo && (
              <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "var(--sai-color-terracota-900)" }}>
                <Icon name="revisar" size={16} color="var(--sai-color-terracota-600)" />
                tu elección
              </span>
            )}
          </button>
        );
      })}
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
    <div style={{ position: "relative", marginBottom: 18 }}>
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
        className="sai-campo"
      />
      {opciones.length > 0 && (
        <div
          style={{
            position: "absolute",
            top: 56,
            left: 0,
            right: 0,
            zIndex: 10,
            background: "var(--sai-color-papel)",
            borderRadius: "var(--sai-radio-campo)",
            boxShadow: "var(--sai-sombra-3)",
            padding: 6,
            display: "grid",
            gap: 2,
          }}
        >
          {opciones.map((nombre) => (
            <button
              key={nombre}
              // mousedown: el blur del campo cerraría la lista antes del clic
              onMouseDown={(e) => { e.preventDefault(); onComprobar(nombre); }}
              style={{
                border: 0,
                background: "transparent",
                textAlign: "left",
                padding: "10px 12px",
                borderRadius: "var(--sai-radio-xs)",
                fontFamily: "var(--sai-tipo-familia)",
                fontSize: 14,
                color: "var(--sai-color-tinta)",
                cursor: "pointer",
              }}
            >
              {nombre}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
