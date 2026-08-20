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
import { armarMazo, dominioSuave, LARGO_SESION } from "@/lib/repaso";
import { barajar } from "@/lib/practica";
import { leerProgreso, registrarIntento } from "@/lib/progreso";
import { TEMARIO, type Materia } from "@/lib/temario";
import type { CasoMultiple } from "@/components/app/casos";

/**
 * Repaso: una sesión mezclada de todo el temario, no la ronda de un tema.
 *
 * Vive donde antes había un callejón sin salida — entrar a Práctica sin haber
 * elegido tema mostraba un cartel de «elige un tema». Ahora esa misma pantalla
 * es la más útil de la app: el mazo se arma con lo que peor dominas.
 *
 * Va sobre CASOS_TEORIA porque es el banco que tiene la forma del examen real:
 * viñeta y cuatro opciones. Meter los de escribir al mismo mazo es el siguiente
 * paso, no un olvido.
 */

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
  const [banco, setBanco] = React.useState<CasoMultiple[]>([]);
  const [deep, setDeep] = React.useState(false);
  const [excluidos, setExcluidos] = React.useState<Set<string>>(new Set());

  const [mazo, setMazo] = React.useState<CasoMultiple[]>([]);
  const [i, setI] = React.useState(0);
  const [orden, setOrden] = React.useState<CasoMultiple["incisos"][0]["opts"]>([]);
  const [elegida, setElegida] = React.useState<number | null>(null);
  const [aciertos, setAciertos] = React.useState(0);
  const [fallos, setFallos] = React.useState<Fallo[]>([]);

  const topicos = TEMARIO[materia].topicos;

  React.useEffect(() => {
    let vivo = true;
    fetch("/api/contenido")
      .then((r) => (r.ok ? r.json() : null))
      .then((datos) => {
        if (!vivo) return;
        setBanco(datos?.contenido?.CASOS_TEORIA ?? []);
        setDeep(!!datos?.deep);
        setFase("config");
      })
      .catch(() => { if (vivo) setFase("config"); });
    return () => { vivo = false; };
  }, []);

  /** Cuántos reactivos tiene cada tópico del temario, en el plan de quien mira. */
  const conteo = React.useMemo(() => {
    const c: Record<string, number> = {};
    for (const t of topicos) {
      c[t.titulo] = banco.filter((q) => t.temas.includes(q.tema)).length;
    }
    return c;
  }, [banco, topicos]);

  const disponibles = React.useMemo(
    () =>
      topicos
        .filter((t) => !excluidos.has(t.titulo) && conteo[t.titulo] > 0)
        .flatMap((t) => banco.filter((q) => t.temas.includes(q.tema))),
    [topicos, excluidos, conteo, banco]
  );

  function empezar() {
    const nuevo = armarMazo(disponibles, leerProgreso(), LARGO_SESION);
    if (!nuevo.length) return;
    setMazo(nuevo);
    setI(0);
    setAciertos(0);
    setFallos([]);
    setElegida(null);
    setFase("jugando");
  }

  const caso = mazo[i];
  const inciso = caso?.incisos[0];

  // Las opciones se barajan una vez por reactivo, no en cada render.
  React.useEffect(() => {
    if (inciso) { setOrden(barajar(inciso.opts)); setElegida(null); }
  }, [inciso]);

  function responder(k: number) {
    if (elegida != null || !caso) return;
    setElegida(k);
    const bien = !!orden[k].ok;
    registrarIntento(caso.tema, bien);
    if (bien) setAciertos((a) => a + 1);
    else {
      const buena = orden.find((o) => o.ok);
      setFallos((f) => [
        ...f,
        { tema: caso.tema, q: caso.incisos[0].q, correcta: buena?.t ?? "" },
      ]);
    }
  }

  function siguiente() {
    if (i >= mazo.length - 1) { cerrar(); return; }
    setI(i + 1);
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
            {LARGO_SESION} reactivos de temas distintos, como en el examen. No salen
            al azar: caen más los de lo que peor dominas y los temas asesinos.
            Practicar lo que ya sabes se siente productivo y no lo es.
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
                <span
                  key={t.titulo}
                  onClick={() =>
                    setExcluidos((s) => {
                      const n2 = new Set(s);
                      if (n2.has(t.titulo)) n2.delete(t.titulo);
                      else n2.add(t.titulo);
                      return n2;
                    })
                  }
                  style={{ display: "inline-flex", cursor: "pointer" }}
                  title={dom ? `Dominio ${dom} %` : "Sin practicar"}
                >
                  <Chip active={dentro}>
                    {t.titulo} · {dom ? `${dom} %` : `${n}`}
                  </Chip>
                </span>
              );
            })}
          </div>
        </Card>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
          <Button size="medio" onClick={empezar}>
            Empezar el repaso
          </Button>
          <span style={{ fontSize: 12.5, color: "var(--sai-color-apagado)" }}>
            {disponibles.length} reactivos disponibles
            {!deep && " en tu plan"}
          </span>
        </div>
      </>
    );
  }

  // ── resumen ──────────────────────────────────────────────────────────────
  if (fase === "fin" || !caso || !inciso) {
    const porTema: Record<string, { bien: number; total: number }> = {};
    for (const q of mazo.slice(0, i + (elegida != null ? 1 : 0))) {
      (porTema[q.tema] ??= { bien: 0, total: 0 }).total++;
    }
    for (const f of fallos) {
      // los fallos ya cuentan en total; aquí solo se marcan
      porTema[f.tema] ??= { bien: 0, total: 0 };
    }
    for (const t of Object.keys(porTema)) {
      const malos = fallos.filter((f) => f.tema === t).length;
      porTema[t].bien = porTema[t].total - malos;
    }
    const respondidos = aciertos + fallos.length;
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
            <Badge tone={pct >= 70 ? "verificado" : "revision"} dot>
              {pct} %
            </Badge>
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
            <div className="sai-eyebrow" style={{ marginBottom: 12 }}>
              lo que falló
            </div>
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
          <Button size="medio" onClick={() => setFase("config")}>
            Otra ronda
          </Button>
          <Button variant="texto" size="medio" onClick={onTemario}>
            Ir al temario
          </Button>
        </div>
      </>
    );
  }

  // ── sesión ───────────────────────────────────────────────────────────────
  const correcta = orden.findIndex((o) => o.ok);
  const acerto = elegida != null && !!orden[elegida]?.ok;

  return (
    <>
      <header style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
          <Badge tone={caso.asesino ? "revision" : "activo"} dot>
            {caso.parcial} · {caso.tema}
          </Badge>
          <span style={{ marginLeft: "auto", fontSize: 12.5, color: "var(--sai-color-apagado)", fontVariantNumeric: "tabular-nums" }}>
            {i + 1} / {mazo.length} · {aciertos} {aciertos === 1 ? "acierto" : "aciertos"}
          </span>
        </div>
        <ProgressBar value={((i + (elegida != null ? 1 : 0)) / mazo.length) * 100} height={3} />
      </header>

      <Card level={0} padding={28} style={{ marginBottom: 18 }}>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.62, color: "var(--sai-color-tinta)" }}>
          {caso.vineta}
        </p>
        <p style={{ margin: "16px 0 0", fontSize: 14.5, fontWeight: 500, color: "var(--sai-color-tinta)" }}>
          {inciso.q}
        </p>
      </Card>

      <div style={{ display: "grid", gap: 8, marginBottom: 18 }}>
        {orden.map((o, k) => {
          const esCorrecta = elegida != null && k === correcta;
          const esFallo = elegida === k && !o.ok;
          const borde = esCorrecta
            ? "var(--sai-color-menta-600)"
            : esFallo
              ? "var(--sai-color-terracota-600)"
              : "transparent";
          return (
            <button
              key={o.t}
              onClick={() => responder(k)}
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
              {esCorrecta && (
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

      {elegida != null && (
        <FeedbackState
          tone={acerto ? "correcto" : "revisar"}
          hint={
            acerto
              ? orden[elegida].why
              : [orden[elegida].why, `Correcta: ${orden[correcta]?.t}. ${orden[correcta]?.why ?? ""}`]
                  .filter(Boolean)
                  .join(" ")
          }
          style={{ marginBottom: 18 }}
        >
          {acerto ? "Correcto" : "Esa no"}
        </FeedbackState>
      )}

      <div style={{ display: "flex", gap: 12 }}>
        {elegida != null && (
          <Button onClick={siguiente}>
            {i >= mazo.length - 1 ? "Ver resultado" : "Siguiente"}
          </Button>
        )}
        <Button variant="texto" onClick={cerrar}>
          Terminar
        </Button>
      </div>
    </>
  );
}
