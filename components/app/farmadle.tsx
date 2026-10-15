"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { EstadoFallo, motivoDeError, comprobarRespuesta, type MotivoFallo } from "@/components/app/fallo";
import { Button, EmptyState, Skeleton } from "@/components/sai";
import { Sugerencias } from "@/components/app/sugerencias";
import { useModalAccesible } from "@/components/app/modal-accesible";
import { registrarIntento } from "@/lib/progreso";
import { CASOS_FARMADLE_ANUNCIO } from "@/lib/banco";
import {
  MAX_INTENTOS,
  PISTAS_POR_CASO,
  casoDelDia,
  esCorrecta,
  guardarCierre,
  leerProgresoFarmadle,
  opcionesDe,
  primeraOracion,
  sugerirFarmaco,
  temaDominio,
  type CasoFarmadle,
  type CatalogoFarmadle,
  type Cierre,
  type Dificultad,
  type ModoRespuesta,
  type ProgresoFarmadle,
  type TablaFamilia,
} from "@/lib/farmadle";

/**
 * ══════════════════════════════════════════════════════════════════════════
 * FARMADLE — «¿De qué fármaco se trata?»
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Doscientos casos clínicos del Parcial 1, con el formato de doctordle: una
 * viñeta con su sospecha diagnóstica y tres pistas del fármaco, de la familia
 * a lo que casi lo delata. Se revelan una por una y la ÚNICA forma de avanzar
 * es responder: cada fallo abre la siguiente. No hay «otra pista» ni «ver
 * respuesta».
 *
 * ── Tres pantallas en una ─────────────────────────────────────────────────
 *
 *   INICIO    «El caso de hoy», las cinco unidades con su avance —que además
 *             filtran—, el buscador, los chips por tema y la rejilla de
 *             fichas. El buscador busca por síntoma, diagnóstico o tema;
 *             NUNCA por el nombre del fármaco, que es la respuesta.
 *   CASO      Las pistas, el campo o las cuatro opciones, y el veredicto.
 *   CIERRE    Tres etiquetas —diagnóstico, fármaco, familia— que abren una
 *             ventana de consulta con fuentes. Es lo que se estudia: el juego
 *             es la excusa para llegar aquí con la atención puesta.
 *
 * ── El contenido no vive aquí ─────────────────────────────────────────────
 *
 * Llega por `/api/contenido`, detrás del muro: 46 casos en free (dos por
 * tema), 200 en deep. El catálogo de nombres y las tablas por familia van
 * completos siempre —ver el comentario en la ruta—.
 *
 * ── Qué cuenta para el dominio ────────────────────────────────────────────
 *
 * Cada caso cerrado se registra como un intento con su detalle —la viñeta,
 * lo que contestó, la respuesta y la explicación—, así que entra en el
 * dominio, en la racha y en «Lo fallado» como un reactivo más. El tema es
 * el del banco de la app (`temaDominio`), no el T09 del Farmadle.
 */

type Fase = "cargando" | "sin-casos" | "listo" | "fallo";

/** Un color por unidad, para el punto de las fichas y la barra de la tarjeta.
 *  Son los acentos de la paleta; la hoja los resuelve por `data-unidad`. */
const DIF_TXT: Record<Dificultad, string> = { facil: "Fácil", media: "Media", dificil: "Difícil" };
const DIF_N: Record<Dificultad, number> = { facil: 1, media: 2, dificil: 3 };

/** Los tres puntos del cierre y su rótulo. El color lo pone la hoja por `data-tipo`. */
type Punto = "dx" | "fx" | "fam";
const ROTULO: Record<Punto, string> = { dx: "Diagnóstico", fx: "Fármaco", fam: "Familia" };
const DESGLOSE = ["Qué es y cómo actúa", "Cinética, efectos adversos y reglas de uso", "Lo que lo delata"];

export function Farmadle({ onSalir }: { onSalir: () => void }) {
  const [fase, setFase] = React.useState<Fase>("cargando");
  const [motivo, setMotivo] = React.useState<MotivoFallo>("red");
  const [casos, setCasos] = React.useState<CasoFarmadle[]>([]);
  const [catalogo, setCatalogo] = React.useState<CatalogoFarmadle>({ farmaco: [], familias_tabla: {} });
  const [deep, setDeep] = React.useState(false);
  /* El avance se lee en un efecto y no al inicializar: viene de localStorage,
     que el servidor no tiene, y leerlo al renderizar rompe la hidratación. */
  const [progreso, setProgreso] = React.useState<ProgresoFarmadle>({});
  const [actual, setActual] = React.useState<string | null>(null);
  const [modo, setModo] = React.useState<ModoRespuesta>("escribir");
  const [hoy, setHoy] = React.useState<string | null>(null);
  const [intento, setIntento] = React.useState(0);

  React.useEffect(() => {
    let vivo = true;
    setFase("cargando");
    fetch("/api/contenido")
      /* `comprobarRespuesta` y no `r.ok ? r.json() : null`: así un 401 o un
         500 LANZAN y el `catch` distingue sesión vencida de red. Un fallo de
         red no es «no hay casos». */
      .then(comprobarRespuesta)
      .then((r) => r.json())
      .then((datos) => {
        if (!vivo) return;
        const banco: CasoFarmadle[] = datos?.contenido?.CASOS_FARMADLE ?? [];
        const cat = datos?.contenido?.FARMADLE_CATALOGO;
        setCatalogo({
          farmaco: Array.isArray(cat?.farmaco) ? cat.farmaco : [],
          familias_tabla: cat?.familias_tabla && typeof cat.familias_tabla === "object" ? cat.familias_tabla : {},
        });
        setDeep(!!datos?.deep);
        setCasos(banco);
        setProgreso(leerProgresoFarmadle());
        /* El id del día lo manda el servidor, elegido sobre el banco completo
           y añadido a la probadita si hacía falta: así es el mismo para free
           y para deep. El cálculo local es solo respaldo. */
        const hoyId = typeof datos?.contenido?.FARMADLE_HOY === "string" ? datos.contenido.FARMADLE_HOY : null;
        setHoy(hoyId && banco.some((c) => c.id === hoyId) ? hoyId : casoDelDia(banco)?.id ?? null);
        setFase(banco.length ? "listo" : "sin-casos");
      })
      .catch((e: unknown) => { if (!vivo) return; setMotivo(motivoDeError(e)); setFase("fallo"); });
    return () => { vivo = false; };
  }, [intento]);

  if (fase === "fallo") {
    return <EstadoFallo motivo={motivo} que="el Farmadle" onReintentar={() => setIntento((n) => n + 1)} />;
  }
  if (fase === "cargando") {
    return <div className="sai-esqueleto"><Skeleton /><Skeleton /><Skeleton /></div>;
  }
  if (fase === "sin-casos") {
    return (
      <EmptyState
        level={0}
        title="Todavía no hay casos"
        description="El banco del Farmadle se escribe a mano, caso por caso. En cuanto haya, aquí aparecen."
        action={<button type="button" className="btn btn-line" onClick={onSalir}>Volver</button>}
      />
    );
  }

  const caso = actual ? casos.find((c) => c.id === actual) ?? null : null;

  function entrar(id: string) {
    setActual(id);
    window.scrollTo({ top: 0 });
  }

  /** Al azar entre los que no ha resuelto; si ya resolvió todos, entre el resto. */
  function siguiente() {
    const otros = casos.filter((c) => c.id !== actual);
    const pendientes = otros.filter((c) => !progreso[c.id]?.ok);
    const pozo = pendientes.length ? pendientes : otros;
    if (!pozo.length) return;
    entrar(pozo[Math.floor(Math.random() * pozo.length)].id);
  }

  function cerrar(c: CasoFarmadle, cierre: Cierre, contesto: string) {
    setProgreso(registrarCierre(c, cierre, contesto));
  }

  return (
    <div className="sai-fd">
      {caso ? (
        <Caso
          /* `key` fuerza el remontaje al cambiar de caso: sin él, las pistas
             abiertas y los intentos del anterior se quedan en el nuevo. */
          key={caso.id}
          caso={caso}
          catalogo={catalogo.farmaco}
          tabla={catalogo.familias_tabla[caso.familia]}
          modo={modo}
          setModo={setModo}
          onCerrar={(cierre, contesto) => cerrar(caso, cierre, contesto)}
          onVolver={() => setActual(null)}
          onSiguiente={siguiente}
        />
      ) : (
        <Inicio
          casos={casos}
          progreso={progreso}
          hoy={hoy}
          deep={deep}
          onEntrar={entrar}
          onOtro={() => {
            const otros = casos.filter((c) => c.id !== hoy);
            if (otros.length) setHoy(otros[Math.floor(Math.random() * otros.length)].id);
          }}
          onSalir={onSalir}
        />
      )}
    </div>
  );
}

/** Guarda el cierre en el navegador y lo registra en la cuenta como un intento. */
function registrarCierre(c: CasoFarmadle, cierre: Cierre, contesto: string): ProgresoFarmadle {
  const p = guardarCierre(c.id, cierre);
  registrarIntento(temaDominio(c), cierre.ok, {
    pregunta: `${c.id} · ${c.pistas[0]}`,
    eligio: contesto,
    correcta: c.respuesta,
    porque: c.explicacion,
  });
  return p;
}

/* ═══════════════════════════════════════════════════════════════════════════
   CASO DEL DÍA · el mismo caso para todos, gratis, uno cada día
   ═══════════════════════════════════════════════════════════════════════════ */

/**
 * La tarjeta «Caso del día» de Juegos. Es el caso de hoy del Farmadle, sin
 * el índice alrededor: se entra y ya está el caso.
 *
 * Lo elige el SERVIDOR sobre los 200 con la fecha de Monterrey como semilla
 * y lo manda a todos, con plan o sin él —ver `/api/contenido`—. Aquí solo se
 * busca por su id. Si la respuesta no lo trae, se cae al cálculo local sobre
 * lo que llegó, que es lo que hacía antes.
 *
 * Sustituye al Dxdle —diagnóstico y después tratamiento—, cuyo banco nunca
 * pasó de la plantilla; está en el historial de git.
 */
export function CasoDelDia({ onSalir }: { onSalir: () => void }) {
  const [fase, setFase] = React.useState<Fase>("cargando");
  const [motivo, setMotivo] = React.useState<MotivoFallo>("red");
  const [caso, setCaso] = React.useState<CasoFarmadle | null>(null);
  const [catalogo, setCatalogo] = React.useState<CatalogoFarmadle>({ farmaco: [], familias_tabla: {} });
  const [modo, setModo] = React.useState<ModoRespuesta>("escribir");
  const [intento, setIntento] = React.useState(0);

  React.useEffect(() => {
    let vivo = true;
    setFase("cargando");
    fetch("/api/contenido")
      .then(comprobarRespuesta)
      .then((r) => r.json())
      .then((datos) => {
        if (!vivo) return;
        const banco: CasoFarmadle[] = datos?.contenido?.CASOS_FARMADLE ?? [];
        const cat = datos?.contenido?.FARMADLE_CATALOGO;
        setCatalogo({
          farmaco: Array.isArray(cat?.farmaco) ? cat.farmaco : [],
          familias_tabla: cat?.familias_tabla && typeof cat.familias_tabla === "object" ? cat.familias_tabla : {},
        });
        const hoyId = typeof datos?.contenido?.FARMADLE_HOY === "string" ? datos.contenido.FARMADLE_HOY : null;
        const hoy = (hoyId && banco.find((c) => c.id === hoyId)) || casoDelDia(banco);
        setCaso(hoy);
        setFase(hoy ? "listo" : "sin-casos");
      })
      .catch((e: unknown) => { if (!vivo) return; setMotivo(motivoDeError(e)); setFase("fallo"); });
    return () => { vivo = false; };
  }, [intento]);

  if (fase === "fallo") {
    return <EstadoFallo motivo={motivo} que="el caso del día" onReintentar={() => setIntento((n) => n + 1)} />;
  }
  if (fase === "cargando") {
    return <div className="sai-esqueleto"><Skeleton /><Skeleton /><Skeleton /></div>;
  }
  if (fase === "sin-casos" || !caso) {
    return (
      <EmptyState
        level={0}
        title="Todavía no hay caso del día"
        description="Sale de los casos del Farmadle. En cuanto haya, aquí aparece uno nuevo cada día."
        action={<button type="button" className="btn btn-line" onClick={onSalir}>Volver</button>}
      />
    );
  }

  return (
    <div className="sai-fd">
      {/* El rótulo con el nombre del juego, como en Farmadle y Memorama. El
          `h1.h-xl` de esta pantalla es la pregunta del caso, que pinta `Caso`. */}
      <header className="sai-fd-cabecera">
        <div className="sai-eyebrow">caso del día</div>
        <div className="sai-fd-hoy-rotulo"><span className="sai-fd-latido" aria-hidden />El caso de hoy · el mismo para todos</div>
      </header>
      <Caso
        key={caso.id}
        caso={caso}
        catalogo={catalogo.farmaco}
        tabla={catalogo.familias_tabla[caso.familia]}
        modo={modo}
        setModo={setModo}
        onCerrar={(cierre, contesto) => { registrarCierre(caso, cierre, contesto); }}
        onVolver={onSalir}
        volver="← Juegos"
      />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   INICIO · el caso de hoy, las unidades, el buscador y las fichas
   ═══════════════════════════════════════════════════════════════════════════ */

function Dificultad({ d }: { d: Dificultad }) {
  return (
    <span className="sai-fd-dif" role="img" aria-label={`Dificultad ${DIF_TXT[d].toLowerCase()}`}>
      {[1, 2, 3].map((i) => <i key={i} data-on={i <= DIF_N[d] ? "si" : undefined} />)}
    </span>
  );
}

const Flecha = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
    <path d="M4 12h15M13 6l6 6-6 6" />
  </svg>
);

function normalizaBusqueda(s: string): string {
  return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function Inicio({
  casos, progreso, hoy, deep, onEntrar, onOtro, onSalir,
}: {
  casos: CasoFarmadle[];
  progreso: ProgresoFarmadle;
  hoy: string | null;
  deep: boolean;
  onEntrar: (id: string) => void;
  onOtro: () => void;
  onSalir: () => void;
}) {
  const [q, setQ] = React.useState("");
  const [tema, setTema] = React.useState<string>("todos");
  const [unidad, setUnidad] = React.useState(0);

  const unidades = React.useMemo(() => {
    const m = new Map<number, { n: number; t: string; total: number; hechos: number }>();
    for (const c of casos) {
      const u = m.get(c.unidad) ?? { n: c.unidad, t: c.unidad_titulo, total: 0, hechos: 0 };
      u.total++;
      if (progreso[c.id]?.ok) u.hechos++;
      m.set(c.unidad, u);
    }
    return [...m.values()].sort((a, b) => a.n - b.n);
  }, [casos, progreso]);

  const temas = React.useMemo(() => {
    const m = new Map<string, string>();
    for (const c of casos) if (!unidad || c.unidad === unidad) m.set(c.tema, c.tema_titulo);
    return [...m.entries()];
  }, [casos, unidad]);

  const nq = normalizaBusqueda(q);
  const lista = casos.filter(
    (c) =>
      (!unidad || c.unidad === unidad) &&
      (tema === "todos" || c.tema === tema) &&
      /* Por síntoma, diagnóstico o tema. La respuesta NO entra: buscar
         «tamsulosina» y que salga el caso sería resolverlo desde el buscador. */
      (!nq || normalizaBusqueda(`${c.pistas[0]} ${c.tema_titulo} ${c.diagnostico}`).includes(nq))
  );
  const hechos = casos.filter((c) => progreso[c.id]?.ok).length;
  const delDia = casos.find((c) => c.id === hoy) ?? casos[0];
  const pd = progreso[delDia.id];

  return (
    <>
      <header className="sai-fd-cabecera">
        {/* El titular en dos tonos del rediseño de octubre de 2026: el nombre
            del juego en gris, la pregunta en tinta. */}
        <h1 className="sai-dos-tonos">
          <span className="sai-dos-tonos-gris">Farmadle,</span>
          <span>¿de qué fármaco se trata?</span>
        </h1>
        <p className="sai-fd-entrada">
          Un caso clínico y cuatro pistas que se abren de una en una. Cada fallo abre la siguiente;
          la única forma de avanzar es responder.
        </p>
      </header>

      <section className="sai-fd-hoy sai-en-color" aria-labelledby="sai-fd-hoy-rotulo">
        <div id="sai-fd-hoy-rotulo" className="sai-fd-hoy-rotulo"><span className="sai-fd-latido" aria-hidden />El caso de hoy</div>
        <p className="sai-fd-gancho">{primeraOracion(delDia.pistas[0])}</p>
        <div className="sai-fd-meta">
          <span className="pill"><i className="sai-fd-punto" data-unidad={delDia.unidad} aria-hidden />{delDia.tema_titulo}</span>
          <span className="pill"><Dificultad d={delDia.dificultad} /></span>
          <span className="pill">{PISTAS_POR_CASO} pistas</span>
          {pd && <span className={"pill " + (pd.ok ? "ok" : "bad")}>{pd.ok ? "resuelto" : "sin resolver"}</span>}
        </div>
        <div className="sai-fd-acciones">
          {/* El par `btn-dark` + `btn-line` de Casos: misma altura, mismo radio.
             Antes iban un BotonVivo (píldora de 52) junto a un Button (44, radio
             medio) y se veían de dos familias distintas. */}
          <button type="button" className="btn btn-dark" onClick={() => onEntrar(delDia.id)}>{pd ? "Repetir el caso" : "Entrar al caso"}</button>
          <button type="button" className="btn btn-line" onClick={onOtro}>Enséñame otro</button>
        </div>
      </section>

      <div className="sai-fd-unidades">
        {unidades.map((u) => (
          <button
            type="button"
            key={u.n}
            className="sai-fd-unidad"
            data-unidad={u.n}
            aria-pressed={unidad === u.n}
            style={{ "--sai-avance": u.total ? Math.round((u.hechos / u.total) * 100) : 0 } as React.CSSProperties}
            onClick={() => { setUnidad(unidad === u.n ? 0 : u.n); setTema("todos"); }}
          >
            <span className="sai-fd-unidad-n">Unidad {u.n} · {u.total} {u.total === 1 ? "caso" : "casos"}</span>
            <span className="sai-fd-unidad-t">{u.t}</span>
            <span className="sai-fd-barra" aria-hidden><i /></span>
            <span className="sai-fd-unidad-pie">{u.hechos} de {u.total} resueltos</span>
          </button>
        ))}
      </div>

      <div className="sai-fd-filtros">
        <div className="sai-fd-buscar">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
          </svg>
          <input
            className="field"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar síntoma, diagnóstico o tema"
            aria-label="Buscar síntoma, diagnóstico o tema"
          />
        </div>
        {/* EL TEMA EN UNA LISTA, no en fichas. Sairam, 14 de octubre de 2026:
            «haz de esto un listado, no así desglosado». Eran 24 fichas en
            cinco renglones que empujaban los casos media pantalla abajo; un
            `<select>` cabe al lado del buscador y en el teléfono abre la lista
            nativa, que se recorre con el pulgar. */}
        <select
          className="field sai-fd-tema"
          value={tema}
          onChange={(e) => setTema(e.target.value)}
          aria-label="Filtrar por tema"
        >
          <option value="todos">Todos los temas</option>
          {temas.map(([id, t]) => (
            <option key={id} value={id}>{t}</option>
          ))}
        </select>
        <span className="sai-fd-conteo" aria-live="polite">{lista.length} {lista.length === 1 ? "caso" : "casos"} · {hechos} resueltos</span>
      </div>

      <div className="sai-fd-rejilla">
        {lista.length ? lista.map((c) => {
          const p = progreso[c.id];
          return (
            /* La ficha ENTERA es el botón: en un teléfono el hueco alrededor
               de un botón chico es la mayor parte de la tarjeta. */
            <button type="button" key={c.id} className="sai-fd-ficha" onClick={() => onEntrar(c.id)}>
              <span className="sai-fd-escena"><i className="sai-fd-punto" data-unidad={c.unidad} aria-hidden />{c.tema_titulo} · {c.id}</span>
              <span className="sai-fd-g">{primeraOracion(c.pistas[0])}</span>
              <span className="sai-fd-ficha-pie">
                <Dificultad d={c.dificultad} />
                {p ? (
                  <span className={"pill " + (p.ok ? "ok" : "bad")}>
                    {p.ok ? `✓ ${p.pistas} ${p.pistas === 1 ? "pista" : "pistas"}` : "sin resolver"}
                  </span>
                ) : (
                  <span className="sai-fd-chico">{PISTAS_POR_CASO} pistas</span>
                )}
                <span className="sai-fd-entrar">{p ? "Repetir" : "Entrar"}<Flecha /></span>
              </span>
            </button>
          );
        }) : <p className="sai-fd-vacio">Nada con esos filtros.</p>}
      </div>

      {!deep && (
        /* La probadita, dicha sin rodeos: dos casos por tema. El muro se abre
           desde Cuenta o desde Casos; aquí solo se avisa de qué se está viendo. */
        <p className="sai-fd-nota">
          Estás viendo dos casos por tema y el caso de hoy. El banco completo tiene {CASOS_FARMADLE_ANUNCIO} y se abre con el plan completo.
        </p>
      )}

      <div className="sai-fd-acciones">
        <Button variant="texto" className="sai-boton-quieto" onClick={onSalir}>Salir</Button>
      </div>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   CASO · pistas, respuesta escrita u opción múltiple, veredicto y cierre
   ═══════════════════════════════════════════════════════════════════════════ */

type Intento = { texto: string; ok: boolean };

function Caso({
  caso, catalogo, tabla, modo, setModo, onCerrar, onVolver, onSiguiente, volver,
}: {
  caso: CasoFarmadle;
  catalogo: string[];
  tabla?: TablaFamilia;
  modo: ModoRespuesta;
  setModo: (m: ModoRespuesta) => void;
  onCerrar: (cierre: Cierre, contesto: string) => void;
  onVolver: () => void;
  /** Sin esto no hay «Siguiente caso»: es el caso del día, y mañana hay otro. */
  onSiguiente?: () => void;
  /** El rótulo de la barra: «← Casos» en el Farmadle, «Terminar» en el del día. */
  volver?: string;
}) {
  const [reveladas, setReveladas] = React.useState(1);
  const [intentos, setIntentos] = React.useState<Intento[]>([]);
  const [resuelto, setResuelto] = React.useState(false);
  const [rendido, setRendido] = React.useState(false);
  const [texto, setTexto] = React.useState("");
  const [abierto, setAbierto] = React.useState(false);
  const [aviso, setAviso] = React.useState<string | null>(null);
  const [ventana, setVentana] = React.useState<Punto | null>(null);
  const campo = React.useRef<HTMLInputElement>(null);

  const opciones = React.useMemo(() => opcionesDe(caso, catalogo), [caso, catalogo]);
  const sugerencias = React.useMemo(
    () => (abierto && catalogo.length ? sugerirFarmaco(texto, catalogo) : []),
    [abierto, texto, catalogo]
  );
  const terminado = resuelto || rendido;
  const fallos = intentos.filter((i) => !i.ok).length;
  const maximo = MAX_INTENTOS[modo];
  /* El modo se fija con el primer intento: cambiarlo a medias sería jugar
     con cinco intentos y acabar eligiendo entre cuatro opciones. */
  const bloqueado = intentos.length > 0;

  React.useEffect(() => {
    if (modo === "escribir" && !terminado) campo.current?.focus();
  }, [modo, terminado, intentos.length]);

  /* Se registra UNA vez, al terminar. Va en un efecto y no dentro de
     `responder` porque el estado que necesita —reveladas, fallos— se está
     actualizando en esa misma llamada. */
  const cerrado = React.useRef(false);
  React.useEffect(() => {
    if (!terminado || cerrado.current) return;
    cerrado.current = true;
    const ultimo = intentos[intentos.length - 1];
    onCerrar({ ok: resuelto, pistas: reveladas, fallos }, ultimo?.texto ?? "");
  }, [terminado]); // eslint-disable-line react-hooks/exhaustive-deps

  function responder(valor?: string) {
    const v = (valor ?? texto).trim();
    if (terminado) return;
    if (!v) { setAviso("Escribe el fármaco."); return; }
    const ok = esCorrecta(caso, v);
    setIntentos((prev) => [...prev, { texto: v, ok }]);
    setTexto("");
    setAbierto(false);
    setAviso(null);
    if (ok) setResuelto(true);
    else if (fallos + 1 >= maximo) setRendido(true);
    else setReveladas((r) => Math.min(PISTAS_POR_CASO, r + 1));
  }

  const marcada = (op: string) => intentos.find((i) => i.texto === op);
  const visibles = caso.pistas.slice(0, terminado ? PISTAS_POR_CASO : reveladas);

  return (
    <div className="narrow">
      <div className="sai-fd-barra-caso">
        <button type="button" className="btn btn-line btn-sm" onClick={onVolver}>{volver ?? "← Casos"}</button>
        <span className="pill"><i className="sai-fd-punto" data-unidad={caso.unidad} aria-hidden />{caso.tema_titulo}</span>
        <span className="pill">{caso.id}</span>
        <span className="pill"><Dificultad d={caso.dificultad} /></span>
        <div className="sai-fd-modo" role="group" aria-label="Modo de respuesta">
          <button type="button" aria-pressed={modo === "escribir"} disabled={bloqueado} onClick={() => setModo("escribir")}>
            Escribir · {MAX_INTENTOS.escribir} intentos
          </button>
          <button type="button" aria-pressed={modo === "opciones"} disabled={bloqueado} onClick={() => setModo("opciones")}>
            Opción múltiple · {MAX_INTENTOS.opciones} intentos
          </button>
        </div>
        {bloqueado && !terminado && <span className="sai-fd-chico">El modo se fija con el primer intento.</span>}
      </div>

      {/* `h1.h-xl`: la pregunta es el título de esta pantalla. La separación con
          las pistas la pone `.sai-fd-pistas`, no una clase de título propia. */}
      <h1 className="h-xl">{caso.pregunta}</h1>

      <ol className="sai-fd-pistas">
        {visibles.map((p, i) => (
          <li key={i} className="sai-fd-pista" data-vineta={i === 0 ? "si" : undefined} aria-live={i === visibles.length - 1 ? "polite" : undefined}>
            <span className="sai-fd-num" aria-hidden>{i + 1}</span>
            <span>{p}</span>
          </li>
        ))}
      </ol>

      {!terminado && (
        <div className="sai-fd-contador">
          <span className="sai-fd-chico">Intento {intentos.length + 1} de {maximo} · pista {reveladas} de {PISTAS_POR_CASO}</span>
          <span className="sai-fd-chico">Cada fallo revela la siguiente pista</span>
        </div>
      )}

      {!terminado && modo === "escribir" && (
        <div className="sai-fd-responder">
          <div className="sai-fd-campo">
            <input
              ref={campo}
              className="field"
              value={texto}
              autoComplete="off"
              placeholder="Escribe el fármaco"
              aria-label="Escribe el fármaco"
              onChange={(e) => { setTexto(e.target.value); setAbierto(true); setAviso(null); }}
              onFocus={() => setAbierto(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter") { e.preventDefault(); responder(); }
                else if (e.key === "Escape") setAbierto(false);
              }}
            />
            {sugerencias.length > 0 && (
              <Sugerencias
                opciones={sugerencias}
                onElegir={(n) => {
                  /* Se rellena y se cierra, pero NO se entrega solo: fallar
                     cuesta un intento y abre una pista. Que el dedo decida. */
                  setTexto(n);
                  setAbierto(false);
                  campo.current?.focus();
                }}
              />
            )}
          </div>
          <button type="button" className="btn btn-dark" onClick={() => responder()} disabled={!texto.trim()}>Entregar</button>
        </div>
      )}
      {aviso && <p className="sai-fd-aviso" role="status">{aviso}</p>}

      {modo === "opciones" && (
        <div className="sai-fd-opciones" role="group" aria-label="Opciones">
          {opciones.map((op) => {
            const m = marcada(op);
            const estado = m ? (m.ok ? "bien" : "mal") : terminado && op === caso.respuesta ? "bien" : undefined;
            return (
              <button
                type="button"
                key={op}
                className="sai-fd-opcion"
                data-estado={estado}
                disabled={terminado || !!m}
                onClick={() => responder(op)}
              >
                <span>{op}</span>
                <span aria-hidden>{estado === "bien" ? "✓" : estado === "mal" ? "✗" : ""}</span>
              </button>
            );
          })}
        </div>
      )}

      {modo === "escribir" && intentos.length > 0 && (
        <ol className="sai-fd-intentos" aria-label="Lo que ya probaste">
          {intentos.map((it, i) => (
            <li key={i} className="sai-fd-intento" data-ok={it.ok ? "si" : "no"}>
              <span className="sai-fd-chico">{i + 1}</span><b>{it.texto}</b><span aria-hidden>{it.ok ? "✓" : "✗"}</span>
            </li>
          ))}
        </ol>
      )}

      {terminado && (
        <>
          <p className="sai-fd-veredicto" data-acierto={resuelto ? "si" : "no"} role="status">
            {resuelto ? `Correcto: ${caso.respuesta}.` : `Se acabaron los intentos. La respuesta era ${caso.respuesta}.`}
            {resuelto && (
              <span className="sai-fd-chico">
                {" "}{reveladas} {reveladas === 1 ? "pista" : "pistas"} · {fallos} {fallos === 1 ? "fallo" : "fallos"}
              </span>
            )}
          </p>

          <section className="sai-fd-cierre" aria-labelledby="sai-fd-cierre-titulo">
            {/* h2 de bloque: `h-lg`, como en toda la app. */}
            <h2 id="sai-fd-cierre-titulo" className="h-lg">Explora los puntos clave de este caso</h2>
            <p className="sai-fd-cierre-sub">Diagnóstico, fármaco y familia, con fuentes</p>
            <div className="sai-fd-etiquetas">
              {([["dx", caso.diagnostico], ["fx", caso.respuesta], ["fam", caso.familia]] as [Punto, string][]).map(([tipo, valor]) => (
                <button type="button" key={tipo} className="sai-fd-etiqueta" data-tipo={tipo} onClick={() => setVentana(tipo)}>
                  <span className="sai-fd-ico" aria-hidden><Icono tipo={tipo} /></span>
                  <span className="sai-fd-etiqueta-txt">
                    <span className="sai-fd-k">{ROTULO[tipo]}</span>
                    <span className="sai-fd-v">{valor}</span>
                  </span>
                  <span className="sai-fd-ir" aria-hidden><Flecha /></span>
                </button>
              ))}
            </div>
            <div className="sai-fd-acciones">
              {onSiguiente ? (
                <>
                  <button type="button" className="btn btn-dark" onClick={onSiguiente}>Siguiente caso</button>
                  <button type="button" className="btn btn-line" onClick={onVolver}>Ver todos los casos</button>
                </>
              ) : (
                <button type="button" className="btn btn-dark" onClick={onVolver}>Terminar</button>
              )}
            </div>
            {!onSiguiente && <p className="sai-fd-nota">Mañana sale otro caso.</p>}
          </section>
        </>
      )}

      {ventana && <Ventana tipo={ventana} caso={caso} tabla={tabla} onCerrar={() => setVentana(null)} />}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   VENTANA · diagnóstico, fármaco o familia, con fuentes
   ═══════════════════════════════════════════════════════════════════════════ */

function Icono({ tipo }: { tipo: Punto }) {
  if (tipo === "dx") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 12h4l3-8 4 16 3-8h4" />
      </svg>
    );
  }
  if (tipo === "fx") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-45 12 12)" /><path d="M8.5 15.5l7-7" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M9 4v16" />
    </svg>
  );
}

function Ventana({
  tipo, caso, tabla, onCerrar,
}: {
  tipo: Punto;
  caso: CasoFarmadle;
  tabla?: TablaFamilia;
  onCerrar: () => void;
}) {
  const caja = React.useRef<HTMLDivElement>(null);
  /* Foco dentro, Escape cierra, Tab da la vuelta. Es lo que le falta a
     cualquier `role="dialog"` para usarse sin ratón. */
  useModalAccesible(caja, onCerrar, true);

  const titulo = tipo === "dx" ? caso.diagnostico : tipo === "fx" ? caso.respuesta : caso.familia;
  /* La fila del fármaco del caso, resaltada. Se compara por la primera
     palabra porque la tabla puede escribir «Propranolol (Inderal)». */
  const primera = caso.respuesta.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(" ")[0];
  const esEste = (nombre: string) =>
    nombre.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").startsWith(primera);

  const Tabla = () => tabla ? (
    <div className="sai-fd-bloque">
      <div className="sai-fd-lbl">{tipo === "fam" ? "Comparación" : `Familia · ${caso.familia}`}</div>
      <div className="sai-fd-tabla-marco">
        <table className="sai-fd-tabla">
          <thead><tr>{tabla.columnas.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>
            {tabla.filas.map((f, i) => (
              <tr key={i} data-este={esEste(f[0]) ? "si" : undefined}>
                {f.map((c, j) => <td key={j}>{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  ) : null;

  const Fuentes = ({ lista }: { lista: string[] }) => lista.length ? (
    <div className="sai-fd-bloque">
      <div className="sai-fd-lbl">Fuentes</div>
      <ol className="sai-fd-fuentes">{lista.map((f, i) => <li key={i}>{f}</li>)}</ol>
    </div>
  ) : null;

  /* EN UN PORTAL, NO DENTRO DE LA PANTALLA. El panel de contenido entra con
     una animación de `transform`, y un ancestro con transform convierte
     cualquier `position: fixed` de dentro en fijo RESPECTO A ÉL: la ventana
     salía recortada dentro del panel, con el caso asomando por debajo y sin
     poder desplazarse. Medido en producción con la ventana de «Fármaco».
     Colgada de `body`, el velo cubre la pantalla entera pase lo que pase con
     el panel. `useModalAccesible` sigue funcionando: la referencia apunta al
     velo, esté donde esté en el DOM. */
  return createPortal(
    <div
      ref={caja}
      className="sai-fd-velo"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onCerrar(); }}
    >
      <div className="sai-fd-ventana" role="dialog" aria-modal="true" aria-label={`${ROTULO[tipo]}: ${titulo}`}>
        <div className="sai-fd-ventana-cabeza" data-tipo={tipo}>
          <div className="sai-fd-tag"><span className="sai-fd-ico" aria-hidden><Icono tipo={tipo} /></span>{ROTULO[tipo]}</div>
          <h2 className="h-lg sai-fd-ventana-titulo">{titulo}</h2>
          <div className="sai-fd-ventana-meta">{caso.id} · {caso.tema_titulo}</div>
          <button type="button" className="sai-fd-cerrar" onClick={onCerrar} aria-label="Cerrar">✕</button>
        </div>
        <div className="sai-fd-ventana-cuerpo">
          {tipo === "dx" && (
            <>
              <div className="sai-fd-bloque"><div className="sai-fd-lbl">Qué es y cómo se reconoce</div><p>{caso.dx_info}</p></div>
              <div className="sai-fd-bloque"><div className="sai-fd-lbl">Claves en este caso</div><p>{caso.pistas[0]}</p></div>
              <Fuentes lista={caso.dx_fuente.split("; ").filter(Boolean)} />
            </>
          )}
          {tipo === "fx" && (
            <>
              <div className="sai-fd-bloque">
                <div className="sai-fd-lbl">Desglose</div>
                <dl className="sai-fd-puntos">
                  {caso.pistas.slice(1).map((p, i) => (
                    <div key={i} className="sai-fd-punto-fila">
                      <dt>{DESGLOSE[i] ?? `Punto ${i + 2}`}</dt>
                      <dd>{p}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="sai-fd-bloque"><div className="sai-fd-lbl">Por qué en este caso</div><p>{caso.explicacion}</p></div>
              <div className="sai-fd-bloque"><div className="sai-fd-lbl">Perla</div><p>{caso.perla}</p></div>
              <Tabla />
              <Fuentes lista={tabla?.fuentes ?? []} />
            </>
          )}
          {tipo === "fam" && (
            <>
              <Tabla />
              {!tabla && <p className="sai-fd-chico">Esta familia todavía no tiene tabla comparativa.</p>}
              <Fuentes lista={tabla?.fuentes ?? []} />
            </>
          )}
        </div>
        <div className="sai-fd-ventana-pie">
          <button type="button" className="btn btn-line btn-sm" onClick={onCerrar}>Cerrar</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
