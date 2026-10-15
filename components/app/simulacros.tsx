"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { useModalAccesible } from "@/components/app/modal-accesible";
import { descargarAnki, tarjetaDe } from "@/lib/anki";
import { BLOQUES, bloque as datosBloque, sesionesDeBloque, type BloqueId } from "@/lib/temario";
import type { Zona } from "@/lib/zonas";
import { ICONOS } from "@/components/app/marco";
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
  type ReactivoSimulacro,
  type ResultadoSimulacro,
  type TablaFamilia,
  type SimulacroCompleto,
  type SimulacroResumen,
  celdaEs,
} from "@/lib/simulacros";

/**
 * EXÁMENES SIMULACROS: el examen completo con tiempo.
 *
 * Tres pantallas en un componente, como Juegos: el ÍNDICE de los veinte, el
 * EXAMEN en curso, y el RESULTADO. Desde el 9 de septiembre de 2026 el
 * examen se corrige AL CONTESTAR —ver `Examen`—: al tocar una opción se pinta la
 * correcta, se abre la explicación y la ventana del fármaco, y cada ventana
 * se puede exportar a Anki (`lib/anki.ts`). Lo que lo distingue de Casos es
 * el reloj, el mapa de 165 y la calificación sobre 100 al entregar.
 *
 * El contenido lo pone Sairam en `data/simulacros.json` (formato en
 * `docs/simulacros-formato.md`). Un examen sin reactivos se lista pero no se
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

export function Simulacros({
  onMuro,
  bloque = "final",
  onBloque,
  onZona,
}: {
  onMuro?: () => void;
  bloque?: BloqueId;
  /** Las pestañas del portal cambian el bloque de toda la app. */
  onBloque?: (b: BloqueId) => void;
  /** Las sugerencias del vacío llevan a otra zona. */
  onZona?: (z: Zona) => void;
}) {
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

  if (fase === "fallo") return <EstadoFallo motivo={motivo} que="los exámenes" />;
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
      key={`${version}-${bloque}`}
      deep={deep}
      bloque={bloque}
      /* Solo los del bloque puesto: al señalar un parcial, los simulacros se
         acomodan igual que Casos y los ejercicios. El final los trae todos. */
      lista={bloque === "final" ? lista : lista.filter((s) => s.parcial === bloque)}
      todas={lista}
      onBloque={onBloque}
      onZona={onZona}
      onMuro={onMuro}
      onAbrir={(n) => { setAbierto(n); setFase("examen"); }}
    />
  );
}

// ── El índice ─────────────────────────────────────────────────────────────

/** Los seis degradados de tarjeta (`--sai-degradado-*`); cada examen toma el suyo. */
const TONOS = ["pizarra", "bosque", "cielo", "ambar", "rosa", "oliva"] as const;

/* Lo que trae cada examen. No se toca: es información, así que va como filas
   del panel claro y no como botones. */
const RASGOS = [
  { t: "Con cronómetro", sub: "al llegar a cero se entrega solo" },
  { t: "Se corrige al contestar", sub: "la correcta y su porqué al instante" },
  { t: "Ficha por fármaco", sub: "con la tabla de su familia" },
  { t: "Exporta a Anki", sub: "cada reactivo o el examen entero" },
  { t: "Retoma donde ibas", sub: "cada respuesta se guarda sola" },
];

function Palomita({ hecho }: { hecho: boolean }) {
  return hecho ? (
    <svg className="sai-meta-ic" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="10" fill="currentColor" />
      <path d="M6 10.2l2.6 2.6L14 7.4" fill="none" stroke="var(--sai-lienzo)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) : (
    <svg className="sai-meta-ic" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="9.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function Chevron() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

/**
 * EL PORTAL, en el lenguaje de octubre de 2026 (la referencia «Crack» y el
 * widget; ver `componentes/lenguaje.css`). Sairam, 14 de octubre: «haz así
 * todo el resto de la app».
 *
 * - El titular en dos tonos: la zona en gris, el parcial en tinta.
 * - La tarjeta NEGRA dice lo que toca y lleva la única acción con relleno de
 *   la pantalla (regla 9). Según el caso es el muro del plan free, el vacío
 *   del parcial, el examen a medias o el siguiente sin hacer.
 * - La GRIS es el avance del parcial: una barra por examen, alta según su
 *   calificación —o lo contestado si va a medias—, y en tinta el que toca.
 * - Cada examen es un WIDGET: franja en degradado con su nombre, reactivos y
 *   minutos, y en la hoja tres palomitas que se marcan con el avance guardado.
 * - Lo secundario —qué trae cada examen y a dónde más ir— baja al panel claro.
 */
function Indice({
  deep,
  bloque,
  lista,
  todas,
  onMuro,
  onAbrir,
  onBloque,
  onZona,
}: {
  deep: boolean;
  bloque: BloqueId;
  /** Los exámenes del bloque puesto. */
  lista: SimulacroResumen[];
  /** Todos, para contar por parcial en las pestañas. */
  todas: SimulacroResumen[];
  onMuro?: () => void;
  onAbrir: (n: number) => void;
  onBloque?: (b: BloqueId) => void;
  onZona?: (z: Zona) => void;
}) {
  /* Se lee en un efecto y no al renderizar: `localStorage` no existe en el
     servidor. Y hasta leerlo no se pinta nada, como en Practicar con `listo`:
     si no, la tarjeta negra decía «Te toca: Simulacro 1» y un instante después
     «Lo dejaste a medias: Simulacro 4». */
  const [avances, setAvances] = React.useState<Record<number, AvanceSimulacro> | null>(null);
  React.useEffect(() => { setAvances(leerAvances()); }, []);
  const [filtro, setFiltro] = React.useState<"todos" | "pend" | "hechos">("todos");

  if (!avances) return <div className="sai-sim-portada" aria-busy="true" />;

  const b = datosBloque(bloque);
  const faltan = diasHasta(b.examen);
  const cuenta = faltan > 1 ? `faltan ${faltan} días para el examen` : faltan === 1 ? "el examen es mañana" : faltan === 0 ? "el examen es hoy" : "el examen ya pasó";

  /* Qué le toca: el que dejó a medias, o el primero sin hacer. */
  const estadoDe = (s: SimulacroResumen): AvanceSimulacro["estado"] | "nuevo" => avances[s.n]?.estado ?? "nuevo";
  const contestadasDe = (s: SimulacroResumen) => Object.keys(avances[s.n]?.respuestas ?? {}).length;
  const califDe = (s: SimulacroResumen) => avances[s.n]?.resultado?.calificacion ?? null;
  const enCurso = lista.find((s) => estadoDe(s) === "en-curso");
  const siguiente = enCurso ?? lista.find((s) => estadoDe(s) === "nuevo");
  const entregados = lista.filter((s) => estadoDe(s) === "entregado");
  const hechos = entregados.length;
  const califs = entregados.map(califDe).filter((c): c is number => c != null);
  const mejor = califs.length ? Math.max(...califs) : null;
  /* Con todos entregados, lo que toca es repetir el más flojo. */
  const masFlojo = !siguiente && entregados.length
    ? entregados.reduce((p, s) => ((califDe(s) ?? 0) < (califDe(p) ?? 0) ? s : p))
    : undefined;
  const otro = siguiente ? lista.find((s) => s.n !== siguiente.n && estadoDe(s) !== "entregado") : undefined;
  const visibles = lista.filter((s) =>
    filtro === "todos" ? true : filtro === "hechos" ? estadoDe(s) === "entregado" : estadoDe(s) !== "entregado");

  const cuentaPor = (id: BloqueId) => (id === "final" ? todas.length : todas.filter((s) => s.parcial === id).length);
  const nombreDe = (s: SimulacroResumen) => (b.id === "final" ? datosBloque(s.parcial as BloqueId).nombre : b.nombre);

  /* El tiempo que le queda al examen a medias. Solo se pinta en el
     navegador (el índice llega después del `fetch`), así que leer el reloj
     aquí no rompe la hidratación. */
  const aMedias = enCurso ? avances[enCurso.n] : undefined;
  const minRestan = enCurso && aMedias
    ? Math.max(0, Math.round((aMedias.inicio + enCurso.minutos * 60000 - Date.now()) / 60000))
    : 0;

  return (
    <div className="sai-sim-portada">
      <div className="sai-sim-principal">
        <div className="view-head sai-sim-cabeza">
          <h1 className="sai-dos-tonos">
            <span className="sai-dos-tonos-gris">Exámenes Simulacros,</span>
            <span>{b.nombre.toLowerCase()}.</span>
          </h1>
          <p>
            Farmacología · {cuenta}. Exámenes completos con el tiempo y el formato del parcial; puedes cerrar y retomar donde ibas.
          </p>
        </div>

        {/* ── Los parciales, con cuántos exámenes trae cada uno ─────────── */}
        <div className="sai-sim-parciales" role="group" aria-label="Simulacros por parcial">
          {BLOQUES.map((x) => (
            <button
              key={x.id}
              type="button"
              className="sai-sim-parcial"
              aria-pressed={x.id === bloque}
              onClick={() => onBloque?.(x.id)}
            >
              {/* En el teléfono va el nombre corto, como en la barra de arriba:
                  «Segundo parcial» y su cuenta no caben en media columna. */}
              <span className="sai-sim-parcial-largo">{x.nombre}</span>
              <span className="sai-sim-parcial-corto">{x.id === "final" ? "Final" : x.nombre.split(" ")[0]}</span>
              <span className="sai-sim-parcial-n">{cuentaPor(x.id)}</span>
            </button>
          ))}
        </div>

        <div className="sai-sim-destacadas">
          {/* ── LA TARJETA NEGRA: lo que toca, con la acción de la pantalla ── */}
          {!deep ? (
            <div className="sai-tarjeta-noche" role="status">
              <span className="sai-tarjeta-noche-k">Solo planes de pago</span>
              <span className="sai-tarjeta-noche-t">El examen completo, como el día</span>
              <span className="sai-tarjeta-noche-sub">{MENSAJE_SIMULACROS_FREE}</span>
              {onMuro && (
                <div className="sai-sim-noche-acciones">
                  <button type="button" className="btn sai-btn-claro" onClick={onMuro}>Ver planes</button>
                </div>
              )}
            </div>
          ) : lista.length === 0 ? (
            <div className="sai-tarjeta-noche">
              <span className="sai-tarjeta-noche-k">{b.nombre}</span>
              <span className="sai-tarjeta-noche-t">Todavía no hay simulacros de este parcial</span>
              <span className="sai-tarjeta-noche-sub">
                Llegan junto con su temario, unos días antes del examen. Mientras, los del primer parcial y el final siguen abiertos.
              </span>
              <div className="sai-sim-noche-acciones">
                <button type="button" className="btn sai-btn-claro" onClick={() => onBloque?.("final")}>Ver el final</button>
                <button type="button" className="sai-sim-noche-otro" onClick={() => onBloque?.("1P")}>Ir al primer parcial</button>
              </div>
            </div>
          ) : siguiente ? (
            <div className="sai-tarjeta-noche">
              <span className="sai-tarjeta-noche-k">{enCurso ? "Lo dejaste a medias" : "Te toca"}</span>
              <span className="sai-tarjeta-noche-t">{siguiente.nombre}</span>
              <span className="sai-tarjeta-noche-sub">
                {nombreDe(siguiente)} · {siguiente.reactivos} reactivos · {siguiente.minutos} min
              </span>
              {enCurso && (
                <span className="sai-tarjeta-noche-sub">
                  {contestadasDe(enCurso)} de {enCurso.reactivos} contestadas · {minRestan > 0 ? `${minRestan} min en el reloj` : "tiempo agotado"}
                </span>
              )}
              <div className="sai-sim-noche-acciones">
                <button type="button" className="btn sai-btn-claro" onClick={() => onAbrir(siguiente.n)}>
                  {enCurso ? "Retomar" : "Empezar"}
                </button>
                {otro && (
                  <button type="button" className="sai-sim-noche-otro" onClick={() => onAbrir(otro.n)}>Enséñame otro</button>
                )}
              </div>
            </div>
          ) : masFlojo ? (
            <div className="sai-tarjeta-noche">
              <span className="sai-tarjeta-noche-k">Los hiciste todos</span>
              <span className="sai-tarjeta-noche-t">Repite el más flojo: {masFlojo.nombre}</span>
              <span className="sai-tarjeta-noche-sub">
                Sacaste {califDe(masFlojo) ?? "—"} de 100 · {masFlojo.reactivos} reactivos · {masFlojo.minutos} min
              </span>
              <div className="sai-sim-noche-acciones">
                <button type="button" className="btn sai-btn-claro" onClick={() => onAbrir(masFlojo.n)}>Abrir</button>
              </div>
            </div>
          ) : null}

          {/* ── LA TARJETA GRIS: el avance del parcial, en barras ────────── */}
          {lista.length > 0 && (
            <div className="sai-tarjeta-gris">
              <span className="sai-tarjeta-gris-t">Tu<br />avance</span>
              <span className="sai-pildora-borde">Llevas {hechos} de {lista.length}</span>
              <span className="sai-barras-mini sai-sim-barras" aria-hidden="true">
                {lista.map((s) => {
                  const est = estadoDe(s);
                  const alto = est === "entregado"
                    ? (califDe(s) ?? 0) / 100
                    : est === "en-curso" ? contestadasDe(s) / Math.max(s.reactivos, 1) : 0;
                  return (
                    <span
                      key={s.n}
                      className="sai-barra-mini"
                      data-hoy={siguiente?.n === s.n ? "si" : undefined}
                      style={{ "--sai-alto": alto } as React.CSSProperties}
                    />
                  );
                })}
              </span>
            </div>
          )}
        </div>

        {lista.length > 0 && (
          <>
            {/* ── La cabeza de la rejilla, con los filtros ─────────────── */}
            <div className="sai-sim-seccion">
              <span className="sai-sim-cifra">{lista.length}<span> {lista.length === 1 ? "examen" : "exámenes"}</span></span>
              <div className="sai-sim-filtros" role="group" aria-label="Filtrar simulacros">
                {([["todos", "Todos"], ["pend", "Pendientes"], ["hechos", "Hechos"]] as const).map(([k, nom]) => (
                  <button key={k} type="button" className="sai-sim-filtro" aria-pressed={filtro === k} onClick={() => setFiltro(k)}>{nom}</button>
                ))}
              </div>
            </div>

            {/* ── LOS EXÁMENES, en widgets ─────────────────────────────── */}
            <div className="sai-sim-rejilla">
              {visibles.map((s) => {
                const est = estadoDe(s);
                const calif = califDe(s);
                const contestadas = contestadasDe(s);
                const avance = est === "entregado" ? 100 : Math.round((contestadas / Math.max(s.reactivos, 1)) * 100);
                const metas = [
                  { texto: "Empezado", hecho: est !== "nuevo" },
                  { texto: `${est === "entregado" ? s.reactivos : contestadas} de ${s.reactivos} contestadas`, hecho: est === "entregado" || contestadas >= s.reactivos },
                  { texto: est === "entregado" && calif != null ? `Entregado · ${calif} de 100` : "Entregado con calificación", hecho: est === "entregado" },
                ];
                const pildora = est === "en-curso" ? "En curso"
                  : est === "entregado" ? (calif != null ? `${calif} / 100` : "Hecho")
                  : siguiente?.n === s.n ? "Te toca" : "Pendiente";
                const accion = est === "en-curso" ? "Retomar" : est === "entregado" ? "Repetir" : "Empezar";
                return (
                  <button
                    type="button"
                    key={s.n}
                    className="sai-widget sai-sim-examen"
                    data-tono={TONOS[(s.n - 1) % TONOS.length]}
                    data-cerrada={!deep ? "si" : undefined}
                    disabled={!deep}
                    aria-label={`${accion} ${s.nombre}: ${pildora}`}
                    onClick={() => onAbrir(s.n)}
                  >
                    <span className="sai-widget-franja">
                      <span>
                        <span className="sai-widget-k">{s.nombre}</span>
                        <span className="sai-widget-meta">{s.reactivos} reactivos · {s.minutos} min</span>
                      </span>
                      <span className="sai-widget-pildora">{pildora}</span>
                    </span>
                    <span className="sai-widget-hoja">
                      <span className="sai-widget-t">{nombreDe(s)} completo</span>
                      <span className="sai-sim-examen-sub">
                        {s.preguntas} preguntas de teoría y {s.problemas} problemas de tres incisos
                      </span>
                      <span className="sai-widget-metas">
                        {metas.map((m) => (
                          <span key={m.texto} className="sai-meta" data-hecho={m.hecho ? "si" : undefined}>
                            <Palomita hecho={m.hecho} />
                            {m.texto}
                          </span>
                        ))}
                      </span>
                      {est !== "nuevo" && (
                        <span className="sai-sim-avance" aria-hidden="true">
                          <i style={{ "--sai-avance": avance } as React.CSSProperties} />
                        </span>
                      )}
                      {deep && (
                        <span className="sai-widget-mas" aria-hidden="true">
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                            <path d="M5 12h14M13 6l6 6-6 6" />
                          </svg>
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            {visibles.length === 0 && (
              <p className="sai-sim-nada">
                {filtro === "hechos" ? "Todavía no entregas ninguno de este parcial." : "Ya entregaste todos los de este parcial."}
              </p>
            )}
          </>
        )}
      </div>

      {/* ── EL PANEL CLARO: cifras, qué trae cada examen y a dónde más ir ── */}
      <aside className="sai-panel-claro">
        <div className="sai-cifras-oscuras">
          <div className="sai-cifra-oscura">
            <span className="sai-cifra-oscura-n">{hechos}/{lista.length}</span>
            <span className="sai-cifra-oscura-k">entregados</span>
          </div>
          <div className="sai-cifra-oscura">
            <span className="sai-cifra-oscura-n">{mejor ?? "—"}</span>
            <span className="sai-cifra-oscura-k">mejor calificación</span>
          </div>
        </div>

        <span className="sai-panel-claro-k">Qué trae cada examen</span>
        <ul className="sai-lista-filas">
          {RASGOS.map((r) => (
            <li key={r.t}>
              <div className="sai-lista-fila sai-sim-rasgo">
                <span className="sai-lista-fila-ic" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12.5 9 17.5 20 6.5" /></svg>
                </span>
                <span className="sai-lista-fila-txt">
                  <span className="sai-lista-fila-t">{r.t}</span>
                  <span className="sai-lista-fila-sub">{r.sub}</span>
                </span>
              </div>
            </li>
          ))}
        </ul>

        <span className="sai-panel-claro-k">Para el {b.nombre.toLowerCase()}, también</span>
        <ul className="sai-lista-filas">
          {([
            { zona: "Casos", sub: `${sesionesDeBloque(bloque).listas.length} temas listos para practicar` },
            { zona: "Diagnóstico", sub: "qué traes débil de este parcial" },
            { zona: "Lo fallado", sub: "lo que no te salió, aquí también" },
            { zona: "Notas", sub: "lo que vas apuntando del temario" },
          ] as { zona: Zona; sub: string }[]).map((m) => (
            <li key={m.zona}>
              <button type="button" className="sai-lista-fila" onClick={() => onZona?.(m.zona)}>
                <span className="sai-lista-fila-ic" aria-hidden="true">{ICONOS[m.zona]({ size: 18 })}</span>
                <span className="sai-lista-fila-txt">
                  <span className="sai-lista-fila-t">{m.zona}</span>
                  <span className="sai-lista-fila-sub">{m.sub}</span>
                </span>
                <Chevron />
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}


/** Días de calendario hasta una fecha `YYYY-MM-DD`. Negativo si ya pasó. */
function diasHasta(clave: string, hoy = new Date()): number {
  const [a, m, d] = clave.split("-").map(Number);
  const f = new Date(a, m - 1, d);
  const cero = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return Math.round((f.getTime() - cero.getTime()) / 86400000);
}

// ── El examen ─────────────────────────────────────────────────────────────

type FaseExamen = "cargando" | "fallo" | "cerrado" | "vacio" | "contestando" | "resultado";

/**
 * SE CORRIGE AL CONTESTAR. Sairam, el 9 de septiembre de 2026: «al momento
 * de responder, salga la respuesta correcta y la ventana emergente del
 * fármaco». El examen dejó de guardarse las respuestas hasta entregar: se
 * elige, se comprueba —dos pasos, como en Casos, para que un roce no gaste
 * el intento— y en ese momento se pinta la correcta, se abre la explicación
 * y, si el reactivo tiene fármaco, la ventana del Farmadle con su ficha y la
 * tabla de su familia. Lo comprobado queda cerrado; se puede releer, no
 * cambiar. El reloj y la entrega siguen igual.
 */
function Examen({ n, onMuro, onVolver }: { n: number; onMuro?: () => void; onVolver: () => void }) {
  const [fase, setFase] = React.useState<FaseExamen>("cargando");
  const [motivo, setMotivo] = React.useState<MotivoFallo>("red");
  const [examen, setExamen] = React.useState<SimulacroCompleto | null>(null);
  /* Las opciones ya barajadas, una vez por reactivo y con la semilla del
     examen: ver `barajarConSemilla`. */
  const [orden, setOrden] = React.useState<OpcionSimulacro[][]>([]);
  /** Lo ya comprobado: índice → texto de la opción. Cerrado. */
  const [respuestas, setRespuestas] = React.useState<Record<number, string>>({});
  const [ventana, setVentana] = React.useState(false);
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
        setExamen({ ...d, familias: d.familias ?? {} });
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

  /* Cada reactivo arranca desde arriba y sin elección pendiente: en un
     teléfono, la opción D de la anterior queda a media pantalla y la viñeta
     nueva empieza fuera de vista. */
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
      const elegidaOpc = eligio != null ? r.opts.find((o) => o.t === eligio) : undefined;
      return {
        tema: r.tema,
        acierto: !!elegidaOpc?.ok,
        detalle: {
          pregunta: r.q,
          eligio: eligio ?? "",
          correcta: buena?.t ?? "",
          porque: eligio == null ? "La dejaste sin contestar en el examen." : elegidaOpc?.why ?? buena?.why,
        },
      };
    }));
    setResultado(res);
    setConfirmando(false);
    setVentana(false);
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

  /**
   * UN SOLO TOQUE. Sairam, el 9 de septiembre de 2026: «al picarle se vea
   * luego luego la respuesta correcta, no esperar a presionar comprobar». Se
   * va el paso intermedio de Casos: tocar una opción la contesta, se pinta la
   * correcta y queda cerrada. La ventana del fármaco NO se abre sola: queda
   * como tarjeta «Repasar sobre este fármaco» debajo de la explicación.
   */
  function contestar(texto: string) {
    if (!examen || respuestas[i] != null) return;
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
    setVentana(false);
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
        action={<button type="button" className="btn btn-dark" onClick={onVolver}>Volver a los exámenes</button>}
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

  const comprobada = respuestas[i] != null;
  const correcta = opts.findIndex((o) => o.ok);
  const marcada = respuestas[i];
  const acerto = comprobada && !!opts.find((o) => o.t === respuestas[i])?.ok;
  const tabla = r.familia ? examen.familias[r.familia] : undefined;

  const siguiente = () => { setVentana(false); if (!ultima) setI(i + 1); };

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
          const estado = !comprobada
            ? (marcada === o.t ? "sel" : "")
            : o.ok ? "right" : marcada === o.t ? "wrong" : "";
          return (
            <button
              type="button"
              key={o.t}
              className={`opt${estado ? " " + estado : ""}`}
              onClick={() => contestar(o.t)}
              disabled={comprobada}
              role="radio"
              aria-checked={marcada === o.t}
            >
              <span className="k" aria-hidden>{String.fromCharCode(65 + k)}</span>
              <span>{o.t}</span>
              {estado === "right" && <span className="verdict">correcta</span>}
              {estado === "wrong" && <span className="verdict">esa no</span>}
            </button>
          );
        })}
      </div>

      {/* La explicación crece con `grid-template-rows`, como en Casos. */}
      <div className={`explain${comprobada ? " open" : ""}`}>
        <div>
          <div className="explain-in">
            <h3 className="h-sm">{acerto ? "Por qué" : "Por qué no"}</h3>
            {!acerto && correcta >= 0 && (
              <div className="why">
                <div>
                  <b>{String.fromCharCode(65 + correcta)}</b>
                  <span>{opts[correcta].t}.</span>
                </div>
              </div>
            )}
            {correcta >= 0 && opts[correcta].why && <p>{opts[correcta].why}</p>}
            {comprobada && (r.farmaco || r.concepto) && (
              /* La tarjeta del Farmadle que abre la ventana: misma clase,
                 mismo icono, mismo color. Con fármaco es la ficha del
                 fármaco (oliva); sin él, la del CONCEPTO que se preguntó
                 —la albúmina, la vida media— en el color de diagnóstico. */
              <div className="sai-fd-etiquetas sim-repasar">
                <button type="button" className="sai-fd-etiqueta" data-tipo={r.farmaco ? "fx" : "dx"} onClick={() => setVentana(true)}>
                  <span className="sai-fd-ico" aria-hidden>
                    {r.farmaco ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-45 12 12)" /><path d="M8.5 15.5l7-7" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 12h4l3-8 4 16 3-8h4" />
                      </svg>
                    )}
                  </span>
                  <span className="sai-fd-etiqueta-txt">
                    <span className="sai-fd-k">{r.farmaco ? "Repasar sobre este fármaco" : "Repasar sobre esto"}</span>
                    <span className="sai-fd-v">{r.farmaco ?? r.concepto}</span>
                  </span>
                  <span className="sai-fd-ir" aria-hidden>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  </span>
                </button>
              </div>
            )}
            {comprobada && (
              <div className="sim-explain-acciones">
                <button
                  type="button"
                  className="btn btn-line btn-sm"
                  onClick={() => descargarAnki(`${examen.nombre} · ${i + 1}`, [tarjetaDe(r, opts, tabla, examen.nombre)])}
                >
                  Exportar a Anki
                </button>
              </div>
            )}
          </div>
        </div>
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
            {comprobada
              ? acerto ? "Correcto." : "Esa no."
              : "Toca una opción: se contesta al instante. O sigue y vuelves después."}
          </span>
          <button type="button" className="btn btn-line" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}>
            Anterior
          </button>
          {!comprobada && !ultima && (
            <button type="button" className="btn btn-line" onClick={() => setI(i + 1)}>Saltar</button>
          )}
          {comprobada && (ultima
            ? <button type="button" className="btn btn-dark" onClick={() => setConfirmando(true)}>Entregar</button>
            : <button type="button" className="btn btn-dark" onClick={siguiente}>Siguiente</button>)}
          {!comprobada && ultima && (
            <button type="button" className="btn btn-line" onClick={() => setConfirmando(true)}>Entregar</button>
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

      {ventana && comprobada && (r.farmaco || r.concepto) && (
        <VentanaFarmaco
          reactivo={r}
          orden={opts}
          tabla={tabla}
          familias={examen.familias}
          acerto={acerto}
          nombreExamen={examen.nombre}
          onCerrar={() => setVentana(false)}
          onSiguiente={ultima ? undefined : siguiente}
        />
      )}
    </div>
  );
}

// ── La ventana del fármaco ────────────────────────────────────────────────

/**
 * La ventana emergente del Farmadle, para el reactivo que se acaba de
 * comprobar. Misma maqueta y mismas clases —velo, cabecera con la malla
 * clara, ficha en filas, tabla de la familia con el fármaco resaltado,
 * fuentes—, montada en un portal sobre `body` por lo mismo que allá: el
 * panel de contenido entra con un `transform`, y un `position: fixed`
 * dentro de él queda fijo respecto al panel, no a la ventana.
 */
function VentanaFarmaco({
  reactivo: r, orden, tabla, familias, acerto, nombreExamen, onCerrar, onSiguiente,
}: {
  reactivo: ReactivoSimulacro;
  orden: OpcionSimulacro[];
  tabla?: TablaFamilia;
  /** Todas las tablas del examen: las de los fármacos relacionados de un concepto. */
  familias: Record<string, TablaFamilia>;
  acerto: boolean;
  nombreExamen: string;
  onCerrar: () => void;
  /** Sin él, es el último reactivo y la ventana solo se cierra. */
  onSiguiente?: () => void;
}) {
  const caja = React.useRef<HTMLDivElement>(null);
  useModalAccesible(caja, onCerrar, true);

  const k = orden.findIndex((o) => o.ok);
  const buena = orden[k];
  /* La fila del fármaco, resaltada: ver `celdaEs`. */
  const esEste = (nombre: string) => celdaEs(nombre, r.farmaco);
  const fila = tabla?.filas.find((f) => esEste(f[0]));
  const ficha = r.ficha ?? (fila ? { rasgo: fila[1] ?? "", uso: fila[2] ?? "", ojo: fila[3] ?? "" } : undefined);

  /* La ventana de CONCEPTO: título la respuesta, cuerpo la explicación y,
     de apoyo, la fila de cada fármaco relacionado con su tabla. */
  const esConcepto = !r.farmaco && !!r.concepto;
  const relacionados = (r.relacionados ?? []).map((x) => {
    const t = familias[x.familia];
    const f = t?.filas.find((ff) => celdaEs(ff[0], x.farmaco));
    return { ...x, fila: f, fuentes: t?.fuentes ?? [] };
  });
  const fuentes = esConcepto
    ? [...new Set(relacionados.flatMap((x) => x.fuentes))]
    : tabla?.fuentes ?? [];
  const tipo = esConcepto ? "dx" : "fx";
  const titulo = esConcepto ? r.concepto! : r.farmaco!;

  return createPortal(
    <div
      ref={caja}
      className="sai-fd-velo"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onCerrar(); }}
    >
      <div className="sai-fd-ventana" role="dialog" aria-modal="true" aria-label={`${esConcepto ? "Concepto" : "Fármaco"}: ${titulo}`}>
        <div className="sai-fd-ventana-cabeza" data-tipo={tipo}>
          <div className="sai-fd-tag">
            <span className="sai-fd-ico" aria-hidden>
              {esConcepto ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 12h4l3-8 4 16 3-8h4" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-45 12 12)" /><path d="M8.5 15.5l7-7" />
                </svg>
              )}
            </span>
            {esConcepto ? "Concepto" : "Fármaco"}
          </div>
          <h2 className="h-lg sai-fd-ventana-titulo">{titulo}</h2>
          <div className="sai-fd-ventana-meta">
            {[r.subtema ?? r.tema, esConcepto ? undefined : r.familia].filter(Boolean).join(" · ")}
          </div>
          <div className="sim-ventana-veredicto">
            <span className={`pill ${acerto ? "ok" : "bad"}`}>{acerto ? "correcta" : "esa no"}</span>
            <span>Respuesta: {k >= 0 ? `${String.fromCharCode(65 + k)}. ` : ""}{buena?.t}</span>
          </div>
          <button type="button" className="sai-fd-cerrar" onClick={onCerrar} aria-label="Cerrar">✕</button>
        </div>
        <div className="sai-fd-ventana-cuerpo">
          {buena?.why && (
            <div className="sai-fd-bloque"><div className="sai-fd-lbl">{esConcepto ? "Qué es y por qué" : "Por qué"}</div><p>{buena.why}</p></div>
          )}
          {esConcepto && relacionados.length > 0 && (
            <div className="sai-fd-bloque">
              <div className="sai-fd-lbl">Fármacos relacionados</div>
              <dl className="sai-fd-puntos">
                {relacionados.map((x) => (
                  <div key={x.farmaco} className="sai-fd-punto-fila">
                    <dt>{x.farmaco}</dt>
                    <dd>{x.fila ? `${x.fila[1]}. Ojo con: ${x.fila[3]}` : x.familia}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {esConcepto && !relacionados.length && !buena?.why && (
            <p className="sai-fd-chico">Este concepto todavía no tiene ficha.</p>
          )}
          {!esConcepto && ficha && (
            <div className="sai-fd-bloque">
              <div className="sai-fd-lbl">Desglose</div>
              <dl className="sai-fd-puntos">
                {([["Rasgo distintivo", ficha.rasgo], ["Uso clave", ficha.uso], ["Ojo con", ficha.ojo]] as const).map(([t, v]) => (
                  <div key={t} className="sai-fd-punto-fila"><dt>{t}</dt><dd>{v}</dd></div>
                ))}
              </dl>
            </div>
          )}
          {!esConcepto && tabla && (
            <div className="sai-fd-bloque">
              <div className="sai-fd-lbl">Familia · {r.familia}</div>
              <div className="sai-fd-tabla-marco">
                <table className="sai-fd-tabla">
                  <thead><tr>{tabla.columnas.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
                  <tbody>
                    {tabla.filas.map((f, idx) => (
                      <tr key={idx} data-este={esEste(f[0]) ? "si" : undefined}>
                        {f.map((c, j) => <td key={j}>{c}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {!esConcepto && !tabla && !ficha && <p className="sai-fd-chico">Este fármaco todavía no tiene ficha ni tabla comparativa.</p>}
          {fuentes.length ? (
            <div className="sai-fd-bloque">
              <div className="sai-fd-lbl">Fuentes</div>
              <ol className="sai-fd-fuentes">{fuentes.map((f, idx) => <li key={idx}>{f}</li>)}</ol>
            </div>
          ) : null}
        </div>
        <div className="sai-fd-ventana-pie sim-ventana-pie">
          <div>
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() => descargarAnki(`${nombreExamen} · ${titulo}`, [tarjetaDe(r, orden, tabla, nombreExamen, familias)])}
            >
              Exportar a Anki
            </button>
          </div>
          <div>
            <button type="button" className="btn btn-line btn-sm" onClick={onCerrar}>Cerrar</button>
            {onSiguiente && <button type="button" className="btn btn-dark btn-sm" onClick={onSiguiente}>Siguiente</button>}
          </div>
        </div>
      </div>
    </div>,
    document.body,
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
    <div className="narrow cierre sai-sim-resultado">
      {/* El titular en dos tonos, como el portal: el examen en gris, la
          calificación en tinta. Debajo, las tres cifras en tarjetas oscuras. */}
      <div className="view-head sai-sim-res-cabeza">
        <span className={`pill ${aprobado ? "ok" : "bad"}`}>
          {aprobado ? `Aprobado · ${APROBATORIA} o más` : `Por debajo de ${APROBATORIA}`}
        </span>
        <h1 className="sai-dos-tonos">
          <span className="sai-dos-tonos-gris">{examen.nombre},</span>
          <span>{resultado.calificacion} de 100.</span>
        </h1>
        <p>
          {resultado.aciertos} de {resultado.total} correctas
          en {resultado.minutos} {resultado.minutos === 1 ? "minuto" : "minutos"}.
        </p>
      </div>

      <div className="sai-cifras-oscuras sai-sim-res-cifras">
        <div className="sai-cifra-oscura">
          <span className="sai-cifra-oscura-n">{resultado.teoria.aciertos}<span className="sai-sim-de"> / {resultado.teoria.total}</span></span>
          <span className="sai-cifra-oscura-k">preguntas</span>
        </div>
        <div className="sai-cifra-oscura">
          <span className="sai-cifra-oscura-n">{resultado.problemas.aciertos}<span className="sai-sim-de"> / {resultado.problemas.total}</span></span>
          <span className="sai-cifra-oscura-k">incisos de problemas</span>
        </div>
        <div className="sai-cifra-oscura">
          <span className="sai-cifra-oscura-n">{sinContestar}</span>
          <span className="sai-cifra-oscura-k">sin contestar</span>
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
        {/* Las 165 ventanas del examen, en un archivo para Anki. */}
        <button
          type="button"
          className="btn btn-line"
          onClick={() => descargarAnki(
            `${examen.nombre} · Anki`,
            examen.reactivos.map((r, k) => tarjetaDe(r, orden[k] ?? r.opts, r.familia ? examen.familias?.[r.familia] : undefined, examen.nombre, examen.familias)),
          )}
        >
          Exportar a Anki
        </button>
        <button type="button" className="btn btn-line" onClick={onVolver}>Volver a los exámenes</button>
        <button type="button" className="btn btn-dark" onClick={onRepetir}>Repetir este examen</button>
      </div>
    </div>
  );
}
