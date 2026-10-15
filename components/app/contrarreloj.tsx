"use client";

import * as React from "react";
import { EstadoFallo, motivoDeError, comprobarRespuesta, type MotivoFallo } from "@/components/app/fallo";
import { Button, EmptyState } from "@/components/sai";
import type { CasoMultiple } from "@/components/app/casos";
import { Opciones } from "@/components/app/opcion";
import { armarMazo } from "@/lib/repaso";
import { leerProgreso, registrarIntento } from "@/lib/progreso";
import { TEMARIO, type Materia, type Topico } from "@/lib/temario";

/**
 * Contrarreloj: noventa segundos, los que puedas.
 *
 * Los otros modos están hechos para entender; este para **recuperar rápido**,
 * que es una habilidad distinta y es la que el examen mide. En el parcial no
 * hay tiempo de razonar cada reactivo desde cero: o el patrón está a la mano o
 * no está.
 *
 * Por eso solo entra opción múltiple —escribir el fármaco se come el reloj— y
 * por eso no hay pantalla de explicación entre reactivos: cortaría justo lo que
 * se quiere entrenar. Lo que se falló se revisa al final, junto.
 *
 * El mazo sale de `armarMazo`, el mismo del repaso: pondera por lo que traes
 * débil y los asesinos pesan ×1.6. Un contrarreloj sobre reactivos al azar es
 * un videojuego; sobre los que fallas, es estudiar.
 */

const SEGUNDOS = 90;
/** Cuánto dura la marca de acierto o error antes de pasar al siguiente. */
const RESPIRO = 420;
const CLAVE_RECORD = "sai-contrarreloj-record";

type Fase = "cargando" | "listo" | "jugando" | "fin" | "fallo";
type Fallo = { tema: string; q: string; correcta: string };

/** Un reactivo ya barajado: la correcta no siempre es la A. */
type Tirada = {
  tema: string;
  asesino?: boolean;
  vineta: string;
  q: string;
  opciones: { t: string; ok?: boolean }[];
};

function barajar<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function leerRecord(): number {
  if (typeof window === "undefined") return 0;
  const n = Number(localStorage.getItem(CLAVE_RECORD));
  return Number.isFinite(n) ? n : 0;
}


export function Contrarreloj({
  materia,
  topicos: topicosProp,
  filtro,
  onSalir,
  onMuro,
}: {
  materia: Materia;
  /** Los tópicos del bloque elegido. Sin ellos, el temario entero de la materia. */
  topicos?: Topico[];
  /** Deja pasar solo los reactivos del bloque (tema y concepto). */
  filtro?: (x: { tema: string; concepto?: string }) => boolean;
  onSalir: () => void;
  /** El plan gratis recorta el banco: al terminar se ofrece el completo. */
  onMuro?: () => void;
}) {
  const [fase, setFase] = React.useState<Fase>("cargando");
  /* Qué falló: la sesión o la red. Son dos problemas distintos con dos
     salidas distintas, y ofrecer el botón equivocado cuesta el doble justo
     cuando el alumno ya está molesto. */
  const [motivo, setMotivo] = React.useState<MotivoFallo>("red");
  const [banco, setBanco] = React.useState<CasoMultiple[]>([]);
  const [deep, setDeep] = React.useState(false);

  const [mazo, setMazo] = React.useState<Tirada[]>([]);
  const [i, setI] = React.useState(0);
  const [elegida, setElegida] = React.useState<number | null>(null);
  const [aciertos, setAciertos] = React.useState(0);
  const [contestadas, setContestadas] = React.useState(0);
  const [racha, setRacha] = React.useState(0);
  const [mejorRacha, setMejorRacha] = React.useState(0);
  const [fallos, setFallos] = React.useState<Fallo[]>([]);
  const [restante, setRestante] = React.useState(SEGUNDOS);
  const [record, setRecord] = React.useState(0);

  React.useEffect(() => setRecord(leerRecord()), []);

  React.useEffect(() => {
    let vivo = true;
    fetch("/api/contenido")
      /* `comprobarRespuesta` en vez de `r.ok ? r.json() : null`: así un 401
         o un 500 LANZAN, y el `catch` de abajo puede distinguir de qué se trata.
         Devolviendo `null` en silencio, un fallo de red acababa pintando el
         estado de vacío — o sea diciéndole al alumno que no hay contenido. */
      .then(comprobarRespuesta)
      .then((r) => r.json())
      .then((d) => {
        if (!vivo) return;
        setBanco(d?.contenido?.CASOS_TEORIA ?? []);
        setDeep(!!d?.deep);
        setFase("listo");
      })
      .catch((e: unknown) => { if (!vivo) return; setMotivo(motivoDeError(e)); setFase("fallo"); });
    return () => { vivo = false; };
  }, []);

  // El reloj. Un solo intervalo, y se apaga al salir de «jugando»: dejarlo
  // vivo haría que el reloj siguiera corriendo bajo la pantalla de resultados.
  React.useEffect(() => {
    if (fase !== "jugando") return;
    const t = setInterval(() => {
      setRestante((s) => {
        if (s <= 1) { clearInterval(t); setFase("fin"); return 0; }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [fase]);

  // El récord se guarda al terminar, no en cada acierto: a media partida el
  // número todavía no significa nada.
  React.useEffect(() => {
    if (fase !== "fin") return;
    if (aciertos > record) {
      setRecord(aciertos);
      try { localStorage.setItem(CLAVE_RECORD, String(aciertos)); } catch {}
    }
  }, [fase, aciertos, record]);

  const topicos = topicosProp ?? TEMARIO[materia].topicos;

  function empezar() {
    const temas = new Set(topicos.flatMap((t) => t.temas));
    const candidatos = banco.filter((c) => temas.has(c.tema) && c.incisos.length && (!filtro || filtro(c)));
    // Se piden muchos más de los que caben en 90 s: nadie contesta 60, pero
    // quedarse sin mazo a los 70 segundos arruina la partida.
    const elegidos = armarMazo(candidatos, leerProgreso(), 60);

    setMazo(
      elegidos.map((c) => {
        const inc = c.incisos[Math.floor(Math.random() * c.incisos.length)];
        return {
          tema: c.tema,
          asesino: c.asesino,
          vineta: c.vineta,
          q: inc.q,
          opciones: barajar(inc.opts.map((o) => ({ t: o.t, ok: o.ok }))),
        };
      })
    );
    setI(0); setElegida(null); setAciertos(0); setContestadas(0);
    setRacha(0); setMejorRacha(0); setFallos([]); setRestante(SEGUNDOS);
    setFase("jugando");
  }

  function responder(k: number) {
    if (elegida != null) return;
    const t = mazo[i];
    const bien = !!t.opciones[k].ok;
    setElegida(k);
    setContestadas((n) => n + 1);
    registrarIntento(t.tema, bien);

    if (bien) {
      setAciertos((n) => n + 1);
      setRacha((r) => { const n = r + 1; setMejorRacha((m) => Math.max(m, n)); return n; });
    } else {
      setRacha(0);
      const correcta = t.opciones.find((o) => o.ok)?.t ?? "";
      setFallos((f) => [...f, { tema: t.tema, q: t.q, correcta }]);
    }

    setTimeout(() => {
      setElegida(null);
      setI((n) => (n + 1 < mazo.length ? n + 1 : n));
    }, RESPIRO);
  }

  if (fase === "fallo") return <EstadoFallo motivo={motivo} que="el contrarreloj" />;

  if (fase === "cargando") {
    return <p className="mute">Cargando…</p>;
  }

  // ── Antes de empezar ─────────────────────────────────────────────────────
  if (fase === "listo") {
    /* La misma cabecera que Casos —`view-head` con `h-lg`— en vez de una
       tarjeta con título propio a 34 px. Regla 11: un solo vocabulario. */
    return (
      <div className="narrow">
        <div className="view-head">
          <h2 className="sai-dos-tonos">
            <span className="sai-dos-tonos-gris">Contrarreloj,</span>
            <span>noventa segundos.</span>
          </h2>
          <p>
            Los que puedas, sin pensarle. No hay explicación entre reactivos: lo
            que falles lo revisas al final, junto.
          </p>
        </div>
        <p className="cr-detalle">
          Salen los temas que traes más débiles, y los asesinos con más
          frecuencia. En el parcial no hay tiempo de razonar cada reactivo
          desde cero: esto entrena tenerlo a la mano.
        </p>
        {record > 0 && (
          <p className="cr-detalle">
            Tu récord: <strong className="cr-record">{record}</strong> aciertos.
          </p>
        )}
        <div className="case-foot">
          {/* La nota solo cuando hay algo que decir; con o sin ella los
              botones quedan al borde de la columna, como en todos los pies
              de la zona. */}
          {!banco.length && (
            <span className="tiny">No hay reactivos de opción múltiple disponibles.</span>
          )}
          <button type="button" className="btn btn-line" onClick={onSalir}>Salir</button>
          <button type="button" className="btn btn-dark" onClick={empezar} disabled={!banco.length}>
            Empezar
          </button>
        </div>
      </div>
    );
  }

  // ── Resultados ───────────────────────────────────────────────────────────
  if (fase === "fin") {
    const pct = contestadas ? Math.round((aciertos / contestadas) * 100) : 0;
    const esRecord = aciertos >= record && aciertos > 0;
    /* LA MISMA PANTALLA DE CIERRE que Casos, Práctica y Repaso: píldora,
       cifra en `h-xl`, las tres cifras en `grid3` y las acciones al pie. El
       récord va en la píldora —en verde— y no en un renglón aparte. */
    return (
      <div className="narrow cierre">
        <div className="cierre-cabeza">
          <span className={`pill${esRecord ? " ok" : ""}`}>
            {esRecord ? "Récord nuevo" : "Se acabó el tiempo"}
          </span>
          <h1 className="h-xl">
            {aciertos} {aciertos === 1 ? "acierto" : "aciertos"} en noventa segundos
          </h1>
          <p className="mute">
            {contestadas > 0
              ? `${pct} % de ${contestadas} ${contestadas === 1 ? "contestada" : "contestadas"}.`
              : "No alcanzaste a contestar ninguna."}
          </p>
        </div>

        <div className="grid3">
          <div className="kpi"><span className="num">{aciertos}</span><p className="tiny">aciertos</p></div>
          <div className="kpi"><span className="num">{pct} %</span><p className="tiny">de {contestadas}</p></div>
          <div className="kpi"><span className="num">{mejorRacha}</span><p className="tiny">mejor racha</p></div>
        </div>

        {fallos.length > 0 && (
          <div className="card card-p22 card-sep">
            <span className="h-sm">Lo que falló</span>
            {fallos.map((f, k) => (
              <div className="list-row" key={k}>
                <span className="pill bad">falló</span>
                <div className="b">
                  <span>{f.q}</span>
                  <p>Era: {f.correcta} · {f.tema}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="cierre-acciones">
          <button type="button" className="btn btn-line" onClick={onSalir}>Salir</button>
          <button type="button" className="btn btn-dark" onClick={empezar}>Otra vez</button>
          {!deep && onMuro && (
            <Button variant="texto" className="sai-boton-quieto" onClick={onMuro}>
              Jugar con el banco completo
            </Button>
          )}
        </div>
      </div>
    );
  }

  // ── Jugando ──────────────────────────────────────────────────────────────
  const t = mazo[i];
  if (!t) { return <EmptyState title="Se acabó el mazo" description="Empieza otra ronda." />; }
  const fallo = elegida != null && !t.opciones[elegida].ok;

  /* Los últimos diez segundos se avisan con color; lo lee la hoja de
     `data-urgente`. El ancho de la barra es el único valor dinámico y viaja
     como variable, que es lo único que la regla 1 admite en línea. */
  const urgente = restante <= 10 ? "si" : "no";

  return (
    <div className="narrow">

      {/* El reloj y la racha, siempre a la vista: son el juego. */}
      <div className="cr-cabeza">
        <span className="cr-reloj" data-urgente={urgente}>{restante}</span>
        <span className="cr-barra" aria-hidden>
          <span
            className="cr-barra-relleno"
            data-urgente={urgente}
            style={{ "--sai-avance": (restante / SEGUNDOS) * 100 } as React.CSSProperties}
          />
        </span>
        <span
          className="sai-cr-racha"
          data-sube={racha > 0 ? "si" : "no"}
          data-caliente={racha >= 3 ? "si" : "no"}
          key={racha}
        >
          {racha > 0 ? `racha ${racha}` : `${aciertos} bien`}
        </span>
      </div>

      {/* La tarjeta y el temblor del fallo van en el mismo elemento: antes el
          envoltorio existía porque `Card` no aceptaba `className`; con `.card`
          de la hoja común ya no hace falta la caja de dentro. */}
      <div className="card sai-cr-tarjeta cr-tarjeta" data-fallo={fallo ? "si" : "no"}>
        <div className="sai-cr-reactivo" key={i}>
          <p className="cr-vineta">{t.vineta}</p>
          <p className="cr-pregunta">{t.q}</p>
          {/* Sin etiquetas de estado: la pantalla avanza en cuatro décimas y
              nadie alcanza a leer «correcta». El filo sí se ve. */}
          <Opciones
            opciones={t.opciones}
            elegida={elegida}
            onElegir={responder}
            etiquetas={false}
          />
        </div>
      </div>

      <div className="case-foot">
        <Button variant="texto" className="sai-boton-quieto" onClick={() => setFase("fin")}>
          Terminar antes
        </Button>
      </div>
    </div>
  );
}
