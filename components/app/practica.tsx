"use client";

import * as React from "react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  FeedbackState,
  ProgressBar,
  Skeleton,
} from "@/components/sai";
import {
  barajar,
  esCorrecta,
  limitarGratis,
  pista,
  sugerencias,
  type Caso,
} from "@/lib/practica";
import { registrarIntento } from "@/lib/progreso";
import { Sugerencias } from "@/components/app/sugerencias";
import { BotonVivo } from "@/components/app/boton-vivo";

/**
 * s-doctor, modo "escribir": una viñeta clínica por fármaco y el alumno escribe
 * el nombre. Dos intentos — al primer fallo va una pista, al segundo se revela.
 *
 * El banco llega de /api/contenido ya recortado por el muro. Cada respuesta se
 * registra con `registrarIntento`, que es lo que enciende el dominio del
 * temario: hasta ahora no había quién escribiera ese dato.
 */

type Fase = "cargando" | "sin-casos" | "jugando" | "resuelto" | "fin";

export function Practica({
  temas,
  titulo,
  onSalir,
  onMuro,
}: {
  temas: string[];
  titulo: string;
  onSalir: () => void;
  /** Se llama al terminar una ronda que el plan gratis recortó. */
  onMuro?: () => void;
}) {
  const [fase, setFase] = React.useState<Fase>("cargando");
  const [ronda, setRonda] = React.useState<Caso[]>([]);
  const [recortada, setRecortada] = React.useState(false);
  const [idx, setIdx] = React.useState(0);
  const [valor, setValor] = React.useState("");
  const [intentos, setIntentos] = React.useState(0);
  const [acerto, setAcerto] = React.useState(false);
  const [aviso, setAviso] = React.useState<string | null>(null);
  const [abierto, setAbierto] = React.useState(false);
  const campo = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    let vivo = true;
    fetch("/api/contenido")
      .then((r) => (r.ok ? r.json() : null))
      .then((datos) => {
        if (!vivo) return;
        const banco: Caso[] = datos?.contenido?.DR_CASOS ?? [];
        const propios = banco.filter((c) => temas.includes(c.tema));
        if (!propios.length) { setFase("sin-casos"); return; }
        const { ronda: r, recortada: rec } = limitarGratis(barajar(propios), !!datos?.deep);
        setRonda(r);
        setRecortada(rec);
        setIdx(0);
        setFase("jugando");
      })
      .catch(() => { if (vivo) setFase("sin-casos"); });
    return () => { vivo = false; };
  }, [temas]);

  // El muro sale al cerrar la ronda, no a media pregunta.
  React.useEffect(() => {
    if (fase === "fin" && recortada) onMuro?.();
  }, [fase, recortada, onMuro]);

  const caso = ronda[idx];
  const opciones = React.useMemo(
    () => (abierto ? sugerencias(valor, ronda) : []),
    [abierto, valor, ronda]
  );

  function comprobar(respuesta?: string) {
    if (!caso || fase !== "jugando") return;
    const val = (respuesta ?? valor).trim();
    if (val.length < 3) { setAviso("Escribe el fármaco."); return; }
    setAbierto(false);

    if (esCorrecta(caso, val)) {
      registrarIntento(caso.tema, true);
      setAcerto(true);
      setFase("resuelto");
      return;
    }
    const n = intentos + 1;
    setIntentos(n);
    if (n >= 2) {
      registrarIntento(caso.tema, false);
      setAcerto(false);
      setFase("resuelto");
    } else {
      setAviso(`Esa no. Te queda 1 intento. ${pista(caso)}`);
    }
  }

  function siguiente() {
    if (idx >= ronda.length - 1) { setFase("fin"); return; }
    setIdx(idx + 1);
    setValor("");
    setIntentos(0);
    setAviso(null);
    setAcerto(false);
    setFase("jugando");
    setTimeout(() => campo.current?.focus(), 60);
  }

  if (fase === "cargando") {
    return (
      <div style={{ display: "grid", gap: 12 }}>
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    );
  }

  if (fase === "sin-casos") {
    return (
      <EmptyState
        level={0}
        title="Todavía no hay reactivos de este tema"
        description={`${titulo} no tiene casos en tu plan. Prueba otro tema del temario.`}
        action={<Button variant="secundaria" size="medio" onClick={onSalir}>Volver al temario</Button>}
      />
    );
  }

  if (fase === "fin") {
    return (
      <EmptyState
        level={100}
        title={recortada ? "Probaste 5 casos" : "Terminaste la ronda"}
        description={
          recortada
            ? "El plan gratis entrega cinco por ronda. El resto del banco está en el plan profundo."
            : `Resolviste ${ronda.length} ${ronda.length === 1 ? "caso" : "casos"} de ${titulo}. Tu dominio ya se movió en el temario.`
        }
        action={<Button variant="secundaria" size="medio" onClick={onSalir}>Volver al temario</Button>}
      />
    );
  }

  const resuelto = fase === "resuelto";

  return (
    <>
      <header style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
          {/* Invertido a propósito. Un tema asesino pesa ×1.6 y la lista lo
              pone primero: es el importante. Tenía el tono apagado mientras
              el tema ordinario se llevaba el acento — o sea, el énfasis
              justo al revés, y el acento gastado en el caso más común.
              Ahora el acento marca lo raro, que es para lo que sirve. */}
          <Badge tone={caso.asesino ? "activo" : "revision"} dot>
            {caso.parcial} · {caso.tema}
          </Badge>
          <span style={{ marginLeft: "auto", fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-apagado)", fontVariantNumeric: "tabular-nums" }}>
            Caso {idx + 1} / {ronda.length}
          </span>
        </div>
        <ProgressBar value={((idx + (resuelto ? 1 : 0)) / ronda.length) * 100} height={6} />
      </header>

      {/* `key` fuerza el remontaje y con él la entrada. Solo la tarjeta:
          el campo de escribir lleva foco propio y remontarlo tiraría el
          cursor del alumno a media palabra. */}
      <div className="sai-reactivo" key={idx}>
        {/* Es lectura, no datos: se capa a una medida cómoda aunque el
            armazón dé más ancho. Una viñeta clínica a 100 caracteres por
            línea obliga a rastrear con el dedo para no perder el renglón. */}
        <Card level={0} padding={28} style={{ maxWidth: 780, marginBottom: 20 }}>
          {/* La viñeta va en tinta, no en texto medio. Es el ÚNICO texto de la
              pantalla que contiene la respuesta: el alumno la lee buscando el
              dato que resuelve, y pintarla de secundaria le dice al ojo
              «esto se hojea». La pregunta de abajo casi siempre es la misma
              —«¿Qué fármaco corresponde?»— así que la jerarquía estaba al
              revés: lo predecible en primario, lo que hay que leer en
              secundario. Medido: 6.49 → 14.73 de día, 5.73 → 13.71 de noche. */}
          <p style={{ margin: 0, fontSize: "var(--sai-tipo-cuerpo)", lineHeight: "var(--sai-tipo-cuerpo-interlinea)", color: "var(--sai-color-tinta)" }}>
            {caso.vineta}
          </p>
          {/* La pregunta sigue en título: no compite con la viñeta porque no
              es más texto que leer, es el cambio de tarea —de leer a
              responder. Se distinguen por función, no por atenuar una. */}
          <p style={{ margin: "20px 0 0", fontSize: "var(--sai-tipo-titulo)", fontWeight: 400, letterSpacing: "var(--sai-tipo-interletra-titulo)", lineHeight: "var(--sai-tipo-titulo-interlinea)", color: "var(--sai-color-tinta)" }}>
            {caso.q || "¿Qué fármaco corresponde?"}
          </p>
        </Card>
      </div>

      {!resuelto && (
        <div style={{ position: "relative", marginBottom: 20 }}>
          <input
            ref={campo}
            value={valor}
            disabled={resuelto}
            placeholder="Escribe el fármaco"
            autoComplete="off"
            onChange={(e) => { setValor(e.target.value); setAbierto(true); setAviso(null); }}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); comprobar(); }
              else if (e.key === "Escape") setAbierto(false);
            }}
            className="sai-campo"
          />
          {opciones.length > 0 && (
            <Sugerencias opciones={opciones} onElegir={(n) => { setValor(n); setAbierto(false); comprobar(n); }} />
          )}
        </div>
      )}

      {aviso && !resuelto && (
        <div className="sai-acuse" data-tono={acerto ? "correcto" : "revisar"}>
          <FeedbackState tone="revisar" hint={aviso} style={{ marginBottom: 20 }}>
            Revisa tu respuesta
          </FeedbackState>
        </div>
      )}

      {resuelto && (
        <FeedbackState
          tone={acerto ? "correcto" : "revisar"}
          hint={caso.exp}
          style={{ marginBottom: 20 }}
        >
          {acerto ? `Correcto: ${caso.ans}` : `La respuesta era ${caso.ans}`}
        </FeedbackState>
      )}

      <div style={{ display: "flex", gap: 12 }}>
        {resuelto ? (
          <BotonVivo
            tono="tinta"
            onClick={siguiente}
            texto={idx >= ronda.length - 1 ? "Terminar" : "Siguiente caso"}
          />
        ) : (
          <BotonVivo
            tono="tinta"
            onClick={() => comprobar()}
            disabled={valor.trim().length < 3}
            texto="Comprobar respuesta"
          />
        )}
        <Button variant="texto" className="sai-boton-quieto" onClick={onSalir}>Salir</Button>
      </div>
    </>
  );
}
