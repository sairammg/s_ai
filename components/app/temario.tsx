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
/**
 * ══════════════════════════════════════════════════════════════════════════
 * LA LISTA DE TEMAS, EN FILAS
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Cada tema era una tarjeta: papel, filo o sombra, esquina de 28, relleno de
 * 32 y un menisco de 32 px a la izquierda. Dieciocho de esas apiladas en una
 * columna de 260 px son dieciocho cajas iguales, y la caja no dice nada que el
 * texto no diga ya. Al quitarle la placa al panel, la asimetría se volvió
 * imposible de ignorar: media pantalla plana y media llena de recuadros.
 *
 * Ahora es una lista: título, subtítulo, y el dato al pie con el porcentaje
 * alineado a la derecha en cifras tabulares. Las filas se separan con un filo
 * de un pelo SANGRADO a los lados —no de borde a borde— para que no se cruce
 * con el rectángulo redondeado del cursor. Es el separador de una lista de
 * Ajustes, y es lo único que queda de cromo.
 *
 * ── Qué se fue ────────────────────────────────────────────────────────────
 *
 * - El menisco. Es dato y no adorno (regla 4 del CLAUDE.md), pero el dato que
 *   codifica —el nivel de dominio— ya está escrito dos centímetros a la
 *   derecha, en número. Dos representaciones del mismo valor en una fila de
 *   260 px es una de más.
 * - La sombra de la recomendada. La distinguía por ALTURA, y sin placas no hay
 *   plano del que levantarse. Se distingue por lo que dice: lleva su renglón
 *   «empieza aquí» y sigue yendo primera.
 * - `.sai-tarjeta-viva`, que al pasar el cursor escalaba la tarjeta un 1 % y le
 *   ponía sombra. Una fila de lista no crece cuando la señalas.
 *
 * ── Dónde vivían los estilos, y por qué ahora viven aquí ──────────────────
 *
 * Repartidos en cuatro sitios: `style` en línea aquí, el hover en `global.css`,
 * los tres paneles en `ajustes.css` con cinco `!important` peleándose con lo
 * de aquí, y el movimiento en `soan.css`. Para cambiar el relleno de una fila
 * había que tocar dos archivos y ganar una guerra de especificidad.
 */
const HOJA_LISTA = `
.sai-lista-temas { display: grid; grid-template-columns: 1fr; }

.sai-fila-tema {
  position: relative;
  box-sizing: border-box;
  display: grid;
  gap: var(--sai-espacio-1);
  width: 100%;
  padding: var(--sai-espacio-3) var(--sai-espacio-2);
  border: 0;
  border-radius: var(--sai-radio-fila);
  background: transparent;
  text-align: left;
  cursor: pointer;
  font-family: var(--sai-tipo-familia);
  -webkit-tap-highlight-color: transparent;
  transition: background var(--sai-tiempo-hover) var(--sai-curva);
}

/* EL SEPARADOR VA SANGRADO. De borde a borde se cruzaría por debajo de la
   esquina redondeada del rectángulo del cursor y se vería la línea asomando
   por fuera del relleno. Sangrado justo el relleno horizontal, empieza y
   acaba donde empieza y acaba el texto. */
.sai-fila-tema + .sai-fila-tema::before {
  content: "";
  position: absolute;
  top: 0;
  left: var(--sai-espacio-2);
  right: var(--sai-espacio-2);
  height: 1px;
  background: var(--sai-color-filo);
}

.sai-fila-tema-guia {
  font-size: var(--sai-tipo-cuerpo-s);
  font-weight: var(--sai-tipo-peso-titulo);
  color: var(--sai-color-tinta);
}

/* ── El renglón del nombre ──────────────────────────────────────────────── */
/* «baseline» y no «center»: el nombre puede partirse en dos renglones y el
   dato es siempre uno. Centrados, el porcentaje se quedaba flotando en mitad
   de un título de dos líneas; por línea base se apoya en la PRIMERA, que es
   donde el ojo lo busca. */
.sai-fila-tema-linea {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--sai-espacio-3);
}

.sai-fila-tema-titulo {
  font-size: var(--sai-tipo-cuerpo);
  font-weight: var(--sai-tipo-peso-titulo);
  letter-spacing: var(--sai-tipo-interletra-titulo);
  line-height: var(--sai-tipo-cuerpo-interlinea);
  color: var(--sai-color-tinta);
}

/* Cifras tabulares para que los porcentajes se alineen entre filas: sin eso
   un 8 % y un 22 % bailan de renglón en renglón y la columna deja de leerse
   como columna. «flex: none» para que el dato nunca se parta. */
.sai-fila-tema-valor {
  flex: none;
  font-size: var(--sai-tipo-cuerpo-s);
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-tinta);
}
/* «sin practicar» y «sin contenido» no son cifras: son la ausencia de una.
   Van apagadas para que no compitan con los porcentajes reales de al lado. */
.sai-fila-tema-valor[data-tenue="si"] { color: var(--sai-color-apagado-claro); }

/* La descripción, en UN renglón. Cortada, no envuelta: envuelta ocupaba tres
   líneas y el bloque de texto gris pesaba más que el nombre en negro que
   tenía encima. Cortada es lo que es —una pista— y deja el nombre solo. */
.sai-fila-tema-sub {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-s-interlinea);
  color: var(--sai-color-apagado-claro);
}

/* ── El grupo de parcial ─────────────────────────────────────────────────── */
.sai-grupo-parcial { margin-bottom: var(--sai-espacio-5); }
.sai-grupo-titulo {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--sai-espacio-2);
  margin-bottom: var(--sai-espacio-2);
}
.sai-grupo-cuenta {
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-apagado-claro);
}

/* La abierta se queda rellena: en tres columnas la fila manda lo que se ve a
   la derecha, y sin marca no se sabe de dónde salió el detalle. */
.sai-fila-tema[data-abierto="si"] { background: var(--sai-color-relleno); }
.sai-fila-tema[data-abierto="si"] + .sai-fila-tema::before,
.sai-fila-tema[data-abierto="si"]::before { background: transparent; }

@media (hover: hover) and (pointer: fine) {
  .sai-fila-tema:hover { background: var(--sai-color-papel); }
  .sai-fila-tema[data-abierto="si"]:hover { background: var(--sai-color-relleno); }
}
.sai-fila-tema:active { background: var(--sai-color-relleno); }

@media (prefers-reduced-motion: reduce) {
  .sai-fila-tema { transition: none; }
}
`;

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
  // Aquí había un estado vacío —«Elige un tema de la izquierda»— para llenar la
  // columna del medio cuando no había nada abierto. Ya no hay columna del medio
  // ni izquierda, y quien llama solo monta esto con un tema. Se queda la
  // guarda por contrato, sin pintar nada.
  if (!topico) return null;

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
          <style dangerouslySetInnerHTML={{ __html: HOJA_LISTA }} />
      <div style={{ marginBottom: 20 }}>
        <SearchField
          placeholder="Buscar un tema"
          value={busqueda}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setBusqueda(e.target.value)}
          count={`${total} de ${seccion.topicos.length}`}
        />
      </div>

      {grupos.map(({ parcial, topicos }) => (
        <section key={parcial} className="sai-grupo-parcial">
          {/* La cabecera dice además CUÁNTOS temas trae el parcial. Es la
              pregunta que se hace quien abre esto tres días antes: no «qué hay»
              sino «cuánto es». Y con la búsqueda escrita, la cuenta es la de lo
              que quedó filtrado, que es lo que se está viendo. */}
          <div className="sai-eyebrow sai-grupo-titulo">
            <span>
              {PARCIALES[parcial].numero}
              <sup>{PARCIALES[parcial].ordinal}</sup> parcial
            </span>
            <span className="sai-grupo-cuenta">
              {topicos.length} {topicos.length === 1 ? "tema" : "temas"}
            </span>
          </div>

          {/* UNA FILA POR RENGLÓN. El `gap` se fue con las tarjetas: entre
              filas de una lista lo que separa es el filo, y dos separadores
              —aire y línea— dicen lo mismo dos veces. */}
          <div className="sai-lista-temas">
            {topicos.map((t, idx) => {
              const pct = dominio(progreso, t.temas);
              const n = cuantos(t);
              const manda = destacado?.titulo === t.titulo;
              return (
                <button
                  key={t.titulo}
                  className="sai-fila-tema sai-entra-lista"
                  data-manda={manda ? "si" : undefined}
                  data-abierto={abierto?.titulo === t.titulo ? "si" : undefined}
                  onClick={() => setAbierto(t)}
                  aria-pressed={abierto?.titulo === t.titulo}
                  style={{
                    // El escalonado lee su turno de aquí.
                    ["--i" as string]: idx,
                    // LA RECOMENDADA SIGUE YENDO PRIMERA. El panel dice
                    // «empieza por X»; sin esto, X aparecía enterrada a media
                    // lista y había que buscarla.
                    order: manda ? -1 : 0,
                  }}
                >
                  {manda && <span className="sai-fila-tema-guia">empieza aquí</span>}

                  {/* EL NOMBRE Y SU DATO, EN EL MISMO RENGLÓN.
                      El dato vivía abajo, en una tercera línea junto a «13
                      reactivos». Con tres renglones por fila y dieciocho filas,
                      buscar «Cardiovascular» obligaba a leer cincuenta y cuatro
                      líneas. Arriba y a la derecha, el nombre queda solo en su
                      renglón y la vista lo encuentra sin leer nada más. */}
                  <span className="sai-fila-tema-linea">
                    <span className="sai-fila-tema-titulo">{t.titulo}</span>
                    <span
                      className="sai-fila-tema-valor"
                      data-tenue={n === 0 || pct == null ? "si" : undefined}
                    >
                      {n === 0
                        ? "sin contenido"
                        : pct == null
                          ? "sin practicar"
                          : `${pct} %`}
                    </span>
                  </span>

                  {/* La descripción baja a un renglón y se corta. Es una pista
                      para reconocer el tema —«ah, autónomo es el de
                      simpático»— no un texto que haya que leer: en tres
                      renglones competía con el nombre por ser lo primero que
                      se mira. Completa está en el detalle, a un toque. */}
                  <span className="sai-fila-tema-sub">{t.sub}</span>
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

        {/* EL DETALLE SOLO EXISTE CUANDO HAY TEMA ABIERTO.
            En tres columnas el hueco vacío tenía sentido: la columna del medio
            estaba ahí y había que decir qué iba a aparecer en ella. En una
            sola columna es un bloque de texto encima de la lista diciendo
            «elige un tema» justo antes de la lista de temas. */}
        {abierto && (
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
        )}
      </div>
    </>
  );
}
