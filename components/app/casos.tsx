"use client";

import * as React from "react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  FeedbackState,
  Icon,
  ProgressBar,
  Skeleton,
} from "@/components/sai";
import { barajar, limitarGratis } from "@/lib/practica";
import { registrarIntento } from "@/lib/progreso";
import { Explicame } from "@/components/app/explicame";
import { Opciones } from "@/components/app/opcion";
import { BotonVivo } from "@/components/app/boton-vivo";

/**
 * s-casos: caso clínico con incisos de opción múltiple. Sirve a los dos bancos
 * porque comparten forma — `CASOS` son los cálculos de lab y `CASOS_TEORIA`
 * los conceptos de teoría.
 *
 * Reglas que se conservan de producción: las opciones se barajan (la correcta
 * no siempre es la A), al fallar se muestra por qué falló la elegida *y* por
 * qué gana la correcta, y el avance se mide en incisos, no en casos.
 */

type Opcion = { t: string; ok?: boolean; why?: string };
type Inciso = { q: string; opts: Opcion[] };
export type CasoMultiple = {
  parcial: string;
  tema: string;
  /** Los temas asesinos pesan ×1.6 en el dominio y en el mazo del repaso. */
  asesino?: boolean;
  vineta: string;
  incisos: Inciso[];
};

type Fase = "cargando" | "sin-casos" | "jugando" | "fin";

export function Casos({
  banco,
  temas,
  titulo,
  onSalir,
  onMuro,
}: {
  banco: "CASOS" | "CASOS_TEORIA";
  temas: string[];
  titulo: string;
  onSalir: () => void;
  /** Se llama al terminar una ronda que el plan gratis recortó. */
  onMuro?: () => void;
}) {
  const [fase, setFase] = React.useState<Fase>("cargando");
  const [ronda, setRonda] = React.useState<CasoMultiple[]>([]);
  const [recortada, setRecortada] = React.useState(false);
  const [ci, setCi] = React.useState(0);
  const [ii, setIi] = React.useState(0);
  const [orden, setOrden] = React.useState<Opcion[]>([]);
  const [elegida, setElegida] = React.useState<number | null>(null);

  React.useEffect(() => {
    let vivo = true;
    fetch("/api/contenido")
      .then((r) => (r.ok ? r.json() : null))
      .then((datos) => {
        if (!vivo) return;
        const todos: CasoMultiple[] = datos?.contenido?.[banco] ?? [];
        const propios = temas.length ? todos.filter((c) => temas.includes(c.tema)) : todos;
        if (!propios.length) { setFase("sin-casos"); return; }
        const { ronda: r, recortada: rec } = limitarGratis(barajar(propios), !!datos?.deep);
        setRonda(r);
        setRecortada(rec);
        setCi(0);
        setIi(0);
        setFase("jugando");
      })
      .catch(() => { if (vivo) setFase("sin-casos"); });
    return () => { vivo = false; };
  }, [banco, temas]);

  const caso = ronda[ci];
  const inciso = caso?.incisos[ii];

  // Las opciones se barajan una vez por inciso, no en cada render.
  React.useEffect(() => {
    if (inciso) { setOrden(barajar(inciso.opts)); setElegida(null); }
  }, [inciso]);

  React.useEffect(() => {
    if (fase === "fin" && recortada) onMuro?.();
  }, [fase, recortada, onMuro]);

  const totalIncisos = ronda.reduce((a, c) => a + c.incisos.length, 0);
  const hechos = ronda.slice(0, ci).reduce((a, c) => a + c.incisos.length, 0) + ii;

  function responder(i: number) {
    if (elegida != null || !caso) return;
    setElegida(i);
    registrarIntento(caso.tema, !!orden[i].ok);
  }

  function siguiente() {
    if (!caso) return;
    if (ii < caso.incisos.length - 1) { setIi(ii + 1); return; }
    if (ci < ronda.length - 1) { setCi(ci + 1); setIi(0); return; }
    setFase("fin");
  }

  if (fase === "cargando") {
    return <div style={{ display: "grid", gap: 12 }}><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  if (fase === "sin-casos") {
    return (
      <EmptyState
        level={0}
        title="Todavía no hay casos de este tema"
        description={`${titulo} no tiene casos en tu plan. Prueba otro tema del temario.`}
        action={<Button variant="secundaria" size="medio" onClick={onSalir}>Volver al temario</Button>}
      />
    );
  }

  if (fase === "fin" || !caso || !inciso) {
    return (
      <EmptyState
        level={100}
        title={recortada ? "Probaste 5 casos" : "Terminaste la ronda"}
        description={
          recortada
            ? "El plan gratis entrega cinco casos por ronda. El resto del banco está en el plan profundo."
            : `Resolviste ${ronda.length} ${ronda.length === 1 ? "caso" : "casos"} de ${titulo}.`
        }
        action={<Button variant="secundaria" size="medio" onClick={onSalir}>Volver al temario</Button>}
      />
    );
  }

  const correcta = orden.findIndex((o) => o.ok);
  const acerto = elegida != null && !!orden[elegida]?.ok;
  const ultimoInciso = ii >= caso.incisos.length - 1;
  const ultimoCaso = ci >= ronda.length - 1;

  return (
    <>
      <header style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
          <Badge tone="activo" dot>{caso.parcial} · {caso.tema}</Badge>
          <span style={{ marginLeft: "auto", fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-apagado)", fontVariantNumeric: "tabular-nums" }}>
            Caso {ci + 1} / {ronda.length} · inciso {String.fromCharCode(97 + ii)})
          </span>
        </div>
        <ProgressBar value={((hechos + (elegida != null ? 1 : 0)) / totalIncisos) * 100} height={6} />
      </header>

      {/* `key` fuerza el remontaje y con él la animación de entrada: sin esto,
          la viñeta nueva, las opciones nuevas y el acuse que se va ocurren
          todos en el mismo fotograma. Es el truco que contrarreloj ya usaba. */}
      <div className="sai-reactivo" key={`${ci}-${ii}`}>
      {/* Es lectura, no datos: se capa a una medida cómoda aunque el
            armazón dé más ancho. Una viñeta clínica a 100 caracteres por
            línea obliga a rastrear con el dedo para no perder el renglón. */}
        <Card level={0} padding={28} style={{ maxWidth: 780, marginBottom: 20 }}>
        <p style={{ margin: 0, fontSize: "var(--sai-tipo-cuerpo)", lineHeight: "var(--sai-tipo-cuerpo-interlinea)", color: "var(--sai-color-texto-medio)" }}>
          {caso.vineta}
        </p>
        <p style={{ margin: "20px 0 0", fontSize: "var(--sai-tipo-titulo)", fontWeight: 400, letterSpacing: "var(--sai-tipo-interletra-titulo)", lineHeight: "var(--sai-tipo-titulo-interlinea)", color: "var(--sai-color-tinta)" }}>
          {inciso.q}
        </p>
      </Card>

      <div style={{ maxWidth: 780, marginBottom: 20 }}>
        <Opciones opciones={orden} elegida={elegida} onElegir={responder} />
      </div>
      </div>

      {elegida != null && (
        <div className="sai-acuse" data-tono={acerto ? "correcto" : "revisar"}>
          <FeedbackState
            tone={acerto ? "correcto" : "revisar"}
            hint={
              acerto
                ? orden[elegida].why
                : [orden[elegida].why, `Correcta: ${orden[correcta]?.t}. ${orden[correcta]?.why ?? ""}`]
                    .filter(Boolean)
                    .join(" ")
            }
            style={{ marginBottom: 20 }}
          >
            {acerto ? "Correcto" : "Esa no"}
          </FeedbackState>
        </div>
      )}

      {elegida != null && (
        <Explicame
          onMuro={onMuro}
          contexto={{
            tema: caso.tema,
            vineta: caso.vineta,
            pregunta: inciso.q,
            eligio: orden[elegida]?.t,
            correcta: orden[correcta]?.t ?? "",
            explicacion: orden[correcta]?.why,
          }}
        />
      )}

      <div style={{ display: "flex", gap: 12 }}>
        {elegida != null && (
          <BotonVivo
            tono="tinta"
            onClick={siguiente}
            texto={ultimoInciso && ultimoCaso ? "Terminar" : ultimoInciso ? "Siguiente caso" : "Siguiente inciso"}
          />
        )}
        <Button variant="texto" className="sai-boton-quieto" onClick={onSalir}>Salir</Button>
      </div>
    </>
  );
}
