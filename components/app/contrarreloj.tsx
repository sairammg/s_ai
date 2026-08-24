"use client";

import * as React from "react";
import { Button, Card, EmptyState, NumericValue } from "@/components/sai";
import type { CasoMultiple } from "@/components/app/casos";
import { armarMazo } from "@/lib/repaso";
import { leerProgreso, registrarIntento } from "@/lib/progreso";
import { TEMARIO, type Materia } from "@/lib/temario";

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
 * flojo y los asesinos pesan ×1.6. Un contrarreloj sobre reactivos al azar es
 * un videojuego; sobre los que fallas, es estudiar.
 */

const SEGUNDOS = 90;
/** Cuánto dura la marca de acierto o error antes de pasar al siguiente. */
const RESPIRO = 420;
const CLAVE_RECORD = "sai-contrarreloj-record";

type Fase = "cargando" | "listo" | "jugando" | "fin";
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

const CSS = `
  @keyframes sai-cr-entra { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: none } }
  @keyframes sai-cr-golpe { 0% { transform: scale(1) } 40% { transform: scale(1.16) } 100% { transform: scale(1) } }
  @keyframes sai-cr-tiembla { 0%,100% { transform: translateX(0) } 25% { transform: translateX(-4px) } 75% { transform: translateX(4px) } }

  .sai-cr-reactivo { animation: sai-cr-entra .26s cubic-bezier(.22,1,.36,1) both }
  .sai-cr-racha[data-sube="si"] { animation: sai-cr-golpe .32s cubic-bezier(.22,1,.36,1) }
  .sai-cr-tarjeta[data-fallo="si"] { animation: sai-cr-tiembla .3s ease }

  .sai-cr-opcion {
    display: block; width: 100%; text-align: left; cursor: pointer;
    padding: 13px 15px; border-radius: 12px; margin-bottom: 8px;
    background: var(--sai-color-papel); border: 1px solid var(--sai-color-filo);
    font-size: 14.5px; line-height: 1.45; color: var(--sai-color-tinta);
    transition: border-color .14s ease, background .14s ease, transform .14s ease;
  }
  @media (hover: hover) and (pointer: fine) {
    .sai-cr-opcion:not(:disabled):hover { border-color: var(--sai-color-borde) }
  }
  .sai-cr-opcion:not(:disabled):active { transform: scale(.995) }
  .sai-cr-opcion[data-estado="bien"] { border-color: var(--sai-color-menta-600); box-shadow: inset 0 0 0 1px var(--sai-color-menta-600) }
  .sai-cr-opcion[data-estado="mal"]  { border-color: var(--sai-color-terracota-600); box-shadow: inset 0 0 0 1px var(--sai-color-terracota-600) }

  @media (prefers-reduced-motion: reduce) {
    .sai-cr-reactivo, .sai-cr-racha[data-sube="si"], .sai-cr-tarjeta[data-fallo="si"] { animation: none !important }
    .sai-cr-opcion { transition: none !important }
  }
`;

export function Contrarreloj({
  materia,
  onSalir,
  onMuro,
}: {
  materia: Materia;
  onSalir: () => void;
  /** El plan gratis recorta el banco: al terminar se ofrece el completo. */
  onMuro?: () => void;
}) {
  const [fase, setFase] = React.useState<Fase>("cargando");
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
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!vivo) return;
        setBanco(d?.contenido?.CASOS_TEORIA ?? []);
        setDeep(!!d?.deep);
        setFase("listo");
      })
      .catch(() => { if (vivo) setFase("listo"); });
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

  const topicos = TEMARIO[materia].topicos;

  function empezar() {
    const temas = new Set(topicos.flatMap((t) => t.temas));
    const candidatos = banco.filter((c) => temas.has(c.tema) && c.incisos.length);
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

  if (fase === "cargando") {
    return <p style={{ fontSize: 14, color: "var(--sai-color-apagado)" }}>Cargando…</p>;
  }

  // ── Antes de empezar ─────────────────────────────────────────────────────
  if (fase === "listo") {
    return (
      <>
        <style>{CSS}</style>
        <Card level={0} padding={28} style={{ maxWidth: 520 }}>
          <div className="sai-eyebrow" style={{ marginBottom: 12 }}>contrarreloj</div>
          <h2 style={{ margin: "0 0 10px", fontSize: "var(--sai-tipo-display-m)", fontWeight: 400, letterSpacing: "var(--sai-tipo-interletra-display-m)", color: "var(--sai-color-tinta)" }}>
            Noventa segundos
          </h2>
          <p style={{ margin: "0 0 6px", fontSize: 14.5, lineHeight: 1.6, color: "var(--sai-color-texto-medio)" }}>
            Los que puedas, sin pensarle. No hay explicación entre reactivos: lo
            que falles lo revisas al final, junto.
          </p>
          <p style={{ margin: "0 0 20px", fontSize: 13, lineHeight: 1.6, color: "var(--sai-color-apagado)" }}>
            Salen los temas que traes más flojos, y los asesinos con más
            frecuencia. En el parcial no hay tiempo de razonar cada reactivo
            desde cero: esto entrena tenerlo a la mano.
          </p>
          {record > 0 && (
            <p style={{ margin: "0 0 20px", fontSize: 13, color: "var(--sai-color-apagado)" }}>
              Tu récord: <strong style={{ fontWeight: 500, color: "var(--sai-color-tinta)" }}>{record}</strong> aciertos.
            </p>
          )}
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <Button onClick={empezar} disabled={!banco.length}>Empezar</Button>
            <Button variant="texto" size="chico" onClick={onSalir}>Salir</Button>
          </div>
          {!banco.length && (
            <p style={{ margin: "12px 0 0", fontSize: 13, color: "var(--sai-color-apagado)" }}>
              No hay reactivos de opción múltiple disponibles.
            </p>
          )}
        </Card>
      </>
    );
  }

  // ── Resultados ───────────────────────────────────────────────────────────
  if (fase === "fin") {
    const pct = contestadas ? Math.round((aciertos / contestadas) * 100) : 0;
    return (
      <>
        <style>{CSS}</style>
        <Card level={0} padding={28} style={{ maxWidth: 560 }}>
          <div className="sai-eyebrow" style={{ marginBottom: 12 }}>se acabó el tiempo</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 32, marginBottom: 20 }}>
            <div>
              <NumericValue value={aciertos} size={36} decimals={0} />
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--sai-color-apagado)" }}>aciertos</p>
            </div>
            <div>
              <NumericValue value={pct} unit="%" size={36} decimals={0} />
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--sai-color-apagado)" }}>de {contestadas}</p>
            </div>
            <div>
              <NumericValue value={mejorRacha} size={36} decimals={0} />
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--sai-color-apagado)" }}>mejor racha</p>
            </div>
          </div>

          {aciertos >= record && aciertos > 0 && (
            <p style={{ margin: "0 0 18px", fontSize: 14, color: "var(--sai-color-menta-900)" }}>
              Récord nuevo.
            </p>
          )}

          {fallos.length > 0 && (
            <>
              <div className="sai-eyebrow" style={{ marginBottom: 12 }}>lo que falló</div>
              {fallos.map((f, k) => (
                <div
                  key={k}
                  style={{
                    paddingBottom: 10, marginBottom: 12,
                    borderBottom: k === fallos.length - 1 ? "none" : "1px solid var(--sai-color-filo-fila)",
                  }}
                >
                  <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5, color: "var(--sai-color-tinta)" }}>
                    {f.q}
                  </p>
                  <p style={{ margin: "3px 0 0", fontSize: 12.5, color: "var(--sai-color-texto-medio)" }}>
                    Era: {f.correcta} · <span style={{ color: "var(--sai-color-apagado)" }}>{f.tema}</span>
                  </p>
                </div>
              ))}
            </>
          )}

          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", marginTop: 20 }}>
            <Button onClick={empezar}>Otra vez</Button>
            <Button variant="texto" size="chico" onClick={onSalir}>Salir</Button>
            {!deep && onMuro && (
              <Button variant="texto" size="chico" onClick={onMuro}>
                Jugar con el banco completo
              </Button>
            )}
          </div>
        </Card>
      </>
    );
  }

  // ── Jugando ──────────────────────────────────────────────────────────────
  const t = mazo[i];
  if (!t) { return <EmptyState title="Se acabó el mazo" description="Empieza otra ronda." />; }
  const fallo = elegida != null && !t.opciones[elegida].ok;

  return (
    <>
      <style>{CSS}</style>

      {/* El reloj y la racha, siempre a la vista: son el juego. */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12, maxWidth: 620 }}>
        <span
          style={{
            // El reloj es la pantalla. Estaba a 26 px, más chico que el h1 de
            // cualquier otra: peso 300 e interletra de dato, que es como el
            // sistema pide que se pinte una cifra grande.
            fontSize: "var(--sai-tipo-display-l)",
            fontWeight: "var(--sai-tipo-peso-dato)" as unknown as number,
            letterSpacing: "var(--sai-tipo-interletra-dato)",
            lineHeight: 1,
            fontVariantNumeric: "tabular-nums",
            minWidth: 92,
            color: restante <= 10 ? "var(--sai-color-terracota-900)" : "var(--sai-color-tinta)",
            transition: "color .3s ease",
          }}
        >
          {restante}
        </span>
        <span
          aria-hidden
          style={{ flex: 1, height: 4, borderRadius: 999, background: "var(--sai-color-relleno)" }}
        >
          <span
            style={{
              display: "block", height: "100%", borderRadius: 999,
              width: `${(restante / SEGUNDOS) * 100}%`,
              background: restante <= 10 ? "var(--sai-color-terracota-600)" : "var(--sai-color-tinta)",
              transition: "width 1s linear, background .3s ease",
            }}
          />
        </span>
        <span
          className="sai-cr-racha"
          data-sube={racha > 0 ? "si" : "no"}
          key={racha}
          style={{
            fontSize: 13, color: racha >= 3 ? "var(--sai-color-menta-900)" : "var(--sai-color-apagado)",
            fontVariantNumeric: "tabular-nums", minWidth: 62, textAlign: "right",
          }}
        >
          {racha > 0 ? `racha ${racha}` : `${aciertos} bien`}
        </span>
      </div>

      {/* El temblor del fallo va en un envoltorio: `Card` no acepta `className`
          ni atributos sueltos, y el paquete no se toca. */}
      <div className="sai-cr-tarjeta" data-fallo={fallo ? "si" : "no"} style={{ maxWidth: 620 }}>
      <Card level={0} padding={28}>
        <div className="sai-cr-reactivo" key={i}>
          <p style={{ margin: "0 0 12px", fontSize: 13.5, lineHeight: 1.55, color: "var(--sai-color-texto-medio)" }}>
            {t.vineta}
          </p>
          <p style={{ margin: "0 0 16px", fontSize: 15.5, lineHeight: 1.5, color: "var(--sai-color-tinta)" }}>
            {t.q}
          </p>
          {t.opciones.map((o, k) => {
            const estado =
              elegida == null ? undefined : o.ok ? "bien" : k === elegida ? "mal" : undefined;
            return (
              <button
                key={k}
                type="button"
                className="sai-cr-opcion"
                data-estado={estado}
                disabled={elegida != null}
                onClick={() => responder(k)}
              >
                {o.t}
              </button>
            );
          })}
        </div>
      </Card>
      </div>

      <div style={{ marginTop: 12 }}>
        <Button variant="texto" size="chico" onClick={() => setFase("fin")}>
          Terminar antes
        </Button>
      </div>
    </>
  );
}
