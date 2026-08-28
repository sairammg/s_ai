"use client";

import * as React from "react";
import {
  Banner,
  Card,
  Chip,
  LevelSymbol,
  NumericValue,
  ProgressBar,
  SearchField,
} from "@/components/sai";
import { TEMARIO, PARCIALES, porParcial, type Materia, type Topico } from "@/lib/temario";
import { AVISO_PROGRESO, dominio, leerProgreso, type Progreso } from "@/lib/progreso";
import { primeroPorPrioridad } from "@/lib/dominio";
import { usaValorAnimado } from "@/components/app/movimiento";
import { BotonVivo } from "@/components/app/boton-vivo";

/** Lo que la pantalla pide cuando el alumno toca un tema. */
export type DestinoPractica = {
  materia: Materia;
  titulo: string;
  /** Temas del banco con los que se arma la sesión. */
  temas: string[];
  /** Elementos disponibles para esos temas, o `null` si no se pudo consultar. */
  disponibles: number | null;
  /**
   * Con qué modo arrancar.
   *
   * Antes el temario solo decía QUÉ tema, y el modo se elegía en otra pantalla
   * o se heredaba de un estado anterior — el alumno caía en «Escribir» sin
   * enterarse de que había otro. Ahora el detalle pregunta las dos cosas en el
   * mismo sitio, que es donde se decide.
   */
  modo?: "escribir" | "opcion";
};

type Estado = "cargando" | "listo" | "sin-sesion" | "error";

/** Cuenta los elementos de un banco por tema. */
function conteoPorTema(banco: unknown): Record<string, number> {
  const cuenta: Record<string, number> = {};
  if (!Array.isArray(banco)) return cuenta;
  for (const it of banco) {
    const t = String((it as { tema?: unknown })?.tema ?? "");
    if (t) cuenta[t] = (cuenta[t] ?? 0) + 1;
  }
  return cuenta;
}

/** Redondea un porcentaje al nivel de llenado del isotipo. */
const NIVELES = [0, 25, 50, 65, 75, 100] as const;
function nivelDesde(pct: number | null): (typeof NIVELES)[number] {
  if (pct == null) return 0;
  return NIVELES.reduce((a, b) => (Math.abs(b - pct) < Math.abs(a - pct) ? b : a));
}

/**
 * El % de dominio, viajando hasta su valor.
 *
 * En su propio componente por las reglas de los hooks: dentro del `.map` se
 * rompería, porque la búsqueda filtra la lista y el número de llamadas
 * cambiaría entre renders. No dibuja nada nuevo: sigue siendo `NumericValue`.
 */
function Dominio({ pct, grande }: { pct: number; grande: boolean }) {
  const v = usaValorAnimado(pct);
  return <NumericValue value={Math.round(v)} unit="%" size={grande ? 26 : 18} decimals={0} />;
}


/**
 * El tema abierto, en la columna del centro.
 *
 * Es la pantalla que faltaba. Antes tocar una fila arrancaba la práctica de
 * golpe y con un modo heredado: el alumno caía en «Escribir el fármaco» sin
 * enterarse de que existía «Opción múltiple». Aquí se ven las dos cosas —qué
 * tema y cómo practicarlo— en el mismo sitio y en el mismo momento.
 *
 * En LAB no hay elección y solo se ofrece un botón. No es una simplificación:
 * `aplicacion.tsx` manda lab a casos con incisos siempre, porque es cálculo.
 * Ofrecer «Escribir el fármaco» ahí sería un botón que no hace lo que dice.
 */
function Detalle({
  topico, materia, seccion, pct, reactivos, asesino, onPracticar, disponibles,
}: {
  topico: Topico | null;
  materia: Materia;
  seccion: { nombre: string; desc: string };
  pct: number | null;
  reactivos: number | null;
  asesino: boolean;
  onPracticar?: (d: DestinoPractica) => void;
  disponibles: Record<string, number> | null;
}) {
  if (!topico) {
    return (
      <div className="sai-detalle sai-detalle-vacio">
        <div className="sai-eyebrow">{seccion.nombre}</div>
        <p className="sai-detalle-invita">Elige un tema de la izquierda.</p>
        <p className="sai-detalle-desc">{seccion.desc}</p>
      </div>
    );
  }

  const p = PARCIALES[topico.parcial];
  // El mismo criterio que usaba la lista: se mandan solo los temas que tienen
  // reactivos, y si no se pudo consultar el banco, se mandan todos y decide
  // quien reciba el destino.
  const listos = disponibles ? topico.temas.filter((x) => (disponibles[x] ?? 0) > 0) : null;
  const ir = (modo: "escribir" | "opcion") =>
    onPracticar?.({
      materia,
      titulo: topico.titulo,
      temas: listos && listos.length ? listos : topico.temas,
      disponibles: reactivos,
      modo,
    });

  return (
    <div className="sai-detalle" key={topico.titulo}>
      <div className="sai-detalle-cinta">
        <span className="sai-eyebrow">
          {p.numero}<sup>{p.ordinal}</sup> parcial
        </span>
        {asesino && <span className="sai-chip" data-tono="atencion">asesino ×1.6</span>}
      </div>

      <h1 className="sai-detalle-titulo">{topico.titulo}</h1>
      <p className="sai-detalle-sub">{topico.sub}</p>

      <div className="sai-detalle-cifras">
        <div>
          <div className="sai-detalle-num">
            {pct == null ? "—" : `${pct}`}
            {pct != null && <span className="sai-detalle-uni">%</span>}
          </div>
          <div className="sai-detalle-pie">{pct == null ? "sin practicar" : "de dominio"}</div>
        </div>
        <div>
          <div className="sai-detalle-num">{reactivos ?? "—"}</div>
          <div className="sai-detalle-pie">reactivos disponibles</div>
        </div>
      </div>

      <div className="sai-detalle-acciones">
        {materia === "lab" ? (
          <BotonVivo texto="Resolver los casos" onClick={() => ir("opcion")} />
        ) : (
          <>
            <BotonVivo texto="Escribir el fármaco" onClick={() => ir("escribir")} />
            <BotonVivo texto="Opción múltiple" tono="tinta" onClick={() => ir("opcion")} />
          </>
        )}
      </div>
    </div>
  );
}

export function Temario({
  materia = "teoria",
  onPracticar,
}: {
  materia?: Materia;
  onPracticar?: (destino: DestinoPractica) => void;
}) {
  const seccion = TEMARIO[materia];
  const [busqueda, setBusqueda] = React.useState("");
  /**
   * El tema abierto en el centro.
   *
   * Antes tocar una fila arrancaba la práctica de golpe, con un modo heredado
   * de la vez anterior. Ahora la abre: el alumno ve de qué va, cuánto lleva y
   * elige CÓMO practicarla. Un clic más, pero deja de caer en un modo que no
   * pidió.
   */
  const [abierto, setAbierto] = React.useState<Topico | null>(null);

  // El progreso vive en el navegador: se lee después de montar para que el
  // servidor y el cliente rendericen lo mismo (todo "sin practicar").
  const [progreso, setProgreso] = React.useState<Progreso>({});
  React.useEffect(() => {
    // El progreso llega de la cuenta después del primer render: hay que
    // repintar cuando aterrice, no quedarse con lo que había al montar.
    const refrescar = () => setProgreso({ ...leerProgreso() });
    refrescar();
    window.addEventListener(AVISO_PROGRESO, refrescar);
    return () => window.removeEventListener(AVISO_PROGRESO, refrescar);
  }, []);

  // El banco no se embebe: se pregunta al servidor, que ya aplicó el muro.
  // Aquí solo se cuentan elementos por tema, nunca se guarda el contenido.
  const [disponibles, setDisponibles] = React.useState<Record<string, number> | null>(null);
  // Los asesinos los dice el servidor sobre el banco COMPLETO. Contarlos aquí
  // sobre lo que el muro dejó pasar le daría a un alumno gratis una prioridad
  // distinta de la real — el mismo cuidado que ya tiene el panel.
  const [asesinos, setAsesinos] = React.useState<Set<string>>(new Set());
  const [estado, setEstado] = React.useState<Estado>("cargando");

  React.useEffect(() => {
    let vivo = true;
    setEstado("cargando");
    fetch("/api/contenido")
      .then(async (r) => {
        if (!vivo) return;
        if (r.status === 401) { setDisponibles(null); setEstado("sin-sesion"); return; }
        if (!r.ok) { setDisponibles(null); setEstado("error"); return; }
        const datos = await r.json();
        if (!vivo) return;
        setDisponibles(conteoPorTema(datos?.contenido?.[seccion.banco]));
        setAsesinos(new Set<string>(datos?.asesinos ?? []));
        setEstado("listo");
      })
      .catch(() => { if (vivo) { setDisponibles(null); setEstado("error"); } });
    return () => { vivo = false; };
  }, [seccion.banco]);

  function cuantos(t: Topico): number | null {
    if (!disponibles) return null;
    return t.temas.reduce((n, tema) => n + (disponibles[tema] ?? 0), 0);
  }

  function practicar(t: Topico) {
    const listos = disponibles ? t.temas.filter((x) => (disponibles[x] ?? 0) > 0) : null;
    onPracticar?.({
      materia,
      titulo: t.titulo,
      // Sin consulta de contenido se mandan todos: quien reciba el destino
      // decide, igual que hoy hace `openCasosTema` en la app en producción.
      temas: listos && listos.length ? listos : t.temas,
      disponibles: cuantos(t),
    });
  }

  const filtro = busqueda.trim().toLowerCase();
  const coincide = (t: Topico) =>
    !filtro ||
    t.titulo.toLowerCase().includes(filtro) ||
    t.sub.toLowerCase().includes(filtro);

  const grupos = porParcial(seccion.topicos)
    .map((g) => ({ ...g, topicos: g.topicos.filter(coincide) }))
    .filter((g) => g.topicos.length > 0);

  const total = seccion.topicos.filter(coincide).length;

  /**
   * El tema que más falta, y el único que se dibuja distinto.
   *
   * Cuarenta filas idénticas no son una lista, son un muro: el ojo no tiene
   * dónde empezar y acaba abriendo la primera, que casi nunca es la que
   * conviene. Un solo renglón elevado ordena la lista entera.
   *
   * Cuál es, lo decide `primeroPorPrioridad` y no esta pantalla. Antes elegía
   * el de menor dominio a secas, y con dos temas en 0 % desempataba por orden
   * de temario: por eso el panel decía «empieza por Sangre y hemostasia»
   * mientras aquí se marcaba «Sistema autónomo», los dos a la vez y en la
   * misma pantalla. Ahora los dos leen la misma fórmula.
   */
  const destacado = React.useMemo(
    () =>
      primeroPorPrioridad(
        seccion.topicos.map((t) => ({
          item: t,
          pct: dominio(progreso, t.temas),
          asesino: t.temas.some((x) => asesinos.has(x)),
          reactivos: cuantos(t),
        }))
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seccion, progreso, disponibles, asesinos]
  );

  return (
    <>
      {estado === "sin-sesion" && (
        <Banner tone="aviso" style={{ marginBottom: 20 }}>
          El temario se ve sin sesión, pero las preguntas viven en el servidor:
          inicia sesión para practicar.
        </Banner>
      )}
      {estado === "error" && (
        <Banner tone="aviso" style={{ marginBottom: 20 }}>
          No se pudo consultar el contenido. Los temas siguen aquí; vuelve a
          intentarlo para practicar.
        </Banner>
      )}

      {/*
        DOS COLUMNAS: la lista y el tema abierto.
        La cabecera con el nombre de la materia se va — ya está en la barra de
        estudio, arriba, y repetirla en letra grande gastaba el espacio que
        ahora ocupa la lista. El título de la pantalla pasa a ser el tema que
        estés mirando, que es lo que de verdad estás mirando.
      */}
      <div className="sai-tres">
        <div className="sai-tres-lista">
      <div style={{ marginBottom: 20 }}>
        <SearchField
          placeholder="Buscar un tema"
          value={busqueda}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setBusqueda(e.target.value)}
          count={`${total} de ${seccion.topicos.length}`}
        />
      </div>

      {grupos.map(({ parcial, topicos }) => (
        <section key={parcial} style={{ marginBottom: 32 }}>
          <div className="sai-eyebrow" style={{ marginBottom: 12 }}>
            {PARCIALES[parcial].numero}
            <sup>{PARCIALES[parcial].ordinal}</sup> parcial
          </div>

          {/*
            DOS COLUMNAS, no una.

            Medido en la app: la columna de contenido mide 1136px y cada fila
            la ocupaba entera — con el nombre pegado a la izquierda, los
            números pegados a la derecha y unos 480px de nada en medio. Los 18
            temas en fila india daban 1917px de alto: dos pantallas y media
            para ver un temario que cabe en una.

            `auto-fill` con un mínimo de 420 da dos columnas en escritorio y
            una sola en cuanto no caben —el móvil no necesita una consulta de
            medio aparte—. El alto baja a la mitad y el ancho deja de
            desperdiciarse.

            El tema recomendado se sale de la rejilla y ocupa el renglón
            completo: es UNA recomendación, no una opción más entre 18, y
            partirla a media anchura la volvería una tarjeta como las otras.
          */}
          <div style={{
            display: "grid",
            // UNA TARJETA POR RENGLÓN, que es el ritmo de la plantilla.
            //
            // Antes eran dos columnas de 420 mínimo. Con una sola columna se va
            // el problema del mínimo que no se encoge —el que hacía que la
            // página se desplazara de lado a 390 px— porque ya no hay `minmax`
            // que ceder: la tarjeta mide lo que mida el contenedor.
            //
            // Y se va también el `order` de la recomendada: en una columna no
            // hay hueco que rellenar a su derecha, así que no necesita cruzar
            // la rejilla ni adelantarse. Queda donde le toca por temario.
            gridTemplateColumns: "1fr",
            gap: 12,
          }}>
            {topicos.map((t, idx) => {
              const pct = dominio(progreso, t.temas);
              const n = cuantos(t);
              const manda = destacado?.titulo === t.titulo;
              return (
                <button
                  key={t.titulo}
                  className="sai-fila-tema sai-entra-lista sai-tarjeta-viva"
                  data-manda={manda ? "si" : undefined}
                  data-abierto={abierto?.titulo === t.titulo ? "si" : undefined}
                  onClick={() => setAbierto(t)}
                  aria-pressed={abierto?.titulo === t.titulo}
                  style={{
                    // El escalonado lee su turno de aquí.
                    ["--i" as string]: idx,
                    border: 0,
                    textAlign: "left",
                    // La recomendada SIGUE ADELANTÁNDOSE, aunque ya no cruce
                    // la rejilla.
                    //
                    // Al pasar a una columna quité este `order` razonando solo
                    // la mitad: dije que en una columna no hay hueco que
                    // rellenar a su derecha, y es cierto. Pero el `order` tenía
                    // DOS motivos y el comentario original decía el segundo con
                    // todas sus letras: «la recomendación va antes que la
                    // lista, no en medio de ella». Sin él, el panel decía
                    // «empieza por X» y X aparecía enterrada a media lista.
                    // Lo que sí se va es el `gridColumn`: eso sí era solo por
                    // la rejilla de dos columnas.
                    order: manda ? -1 : 0,
                    // Lo único que la distingue es la ALTURA —sombra en vez de
                    // filo— que es una diferencia de plano y no de sustancia.
                    background: "var(--sai-color-papel)",
                    boxShadow: manda
                      ? "var(--sai-sombra-2)"
                      : "0 0 0 1px var(--sai-color-filo)",
                    borderRadius: "var(--sai-radio-card)",
                    // AIRE. Es lo que separa este ritmo del anterior: la
                    // plantilla no apretaba filas, daba espacio. De 12/20 a 32,
                    // y la recomendada un escalón más. Los dos valores están en
                    // la escala — 28 y 24 no lo están, y el linter me los marcó.
                    padding: manda ? 44 : 32,
                    display: "grid",
                    gridTemplateColumns: "auto 1fr auto",
                    alignItems: "center",
                    gap: 20,
                    cursor: "pointer",
                    fontFamily: "var(--sai-tipo-familia)",
                  }}
                >
                  <LevelSymbol
                    level={nivelDesde(pct)}
                    size={manda ? 38 : 32}
                    title={pct == null ? "sin practicar" : `dominio ${pct} de 100`}
                  />

                  <span style={{ minWidth: 0 }}>
                    {manda && (
                      <span
                        className="sai-eyebrow"
                        style={{ display: "block", marginBottom: 4, color: "var(--sai-color-fuego-900)" }}
                      >
                        empieza aquí
                      </span>
                    )}
                    <span
                      style={{
                        display: "block",
                        // 20 contra 15: el salto se lee. Los 2 px que había
                        // entre el título y su subtítulo no los ve nadie.
                        fontSize: manda ? "var(--sai-tipo-titulo)" : "var(--sai-tipo-cuerpo)",
                        fontWeight: manda ? 400 : 500,
                        letterSpacing: "var(--sai-tipo-interletra-titulo)",
                        color: "var(--sai-color-tinta)",
                      }}
                    >
                      {t.titulo}
                    </span>
                    <span
                      style={{
                        display: "block",
                        marginTop: 4,
                        fontSize: "var(--sai-tipo-cuerpo-s)",
                        color: "var(--sai-color-apagado)",
                      }}
                    >
                      {t.sub}
                    </span>
                  </span>

                  {/* El valor vive a la derecha, en cifras tabulares. */}
                  <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    {n != null && (
                      <span className="sai-eyebrow" style={{ whiteSpace: "nowrap" }}>
                        {n === 0 ? "sin contenido" : `${n} reactivos`}
                      </span>
                    )}
                    {pct == null ? (
                      <span className="sai-eyebrow" style={{ whiteSpace: "nowrap" }}>
                        sin practicar
                      </span>
                    ) : (
                      <Dominio pct={pct} grande={manda} />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      {/* No se usa `EmptyState`: su contrato lo reserva para «no hay nada»,
          y aquí sí hay temario — lo que no hay es coincidencia. Pero sí lleva
          la jerarquía del sistema en vez de un párrafo suelto. */}
      {grupos.length === 0 && (
        <Card level={0} padding={28}>
          <p
            style={{
              margin: 0,
              fontSize: "var(--sai-tipo-titulo)",
              letterSpacing: "var(--sai-tipo-interletra-titulo)",
              color: "var(--sai-color-tinta)",
            }}
          >
            Ningún tema dice «{busqueda}»
          </p>
          <p style={{ margin: "8px 0 0", fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-apagado)" }}>
            Prueba con el nombre de un fármaco o de un sistema — «diuréticos»,
            «autónomo», «opioides».
          </p>
        </Card>
      )}
        </div>

        <div className="sai-tres-detalle">
          <Detalle
            topico={abierto}
            materia={materia}
            seccion={seccion}
            pct={abierto ? dominio(progreso, abierto.temas) : null}
            reactivos={abierto ? cuantos(abierto) : null}
            asesino={!!abierto && abierto.temas.some((x) => asesinos.has(x))}
            onPracticar={onPracticar}
            disponibles={disponibles}
          />
        </div>
      </div>
    </>
  );
}
