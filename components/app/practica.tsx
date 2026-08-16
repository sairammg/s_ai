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
      <div style={{ display: "grid", gap: 14 }}>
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
          <Badge tone={caso.asesino ? "revision" : "activo"} dot>
            {caso.parcial} · {caso.tema}
          </Badge>
          <span style={{ marginLeft: "auto", fontSize: 12.5, color: "var(--sai-color-apagado)", fontVariantNumeric: "tabular-nums" }}>
            Caso {idx + 1} / {ronda.length}
          </span>
        </div>
        <ProgressBar value={((idx + (resuelto ? 1 : 0)) / ronda.length) * 100} height={3} />
      </header>

      <Card level={0} padding={28} style={{ marginBottom: 18 }}>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.62, color: "var(--sai-color-tinta)" }}>
          {caso.vineta}
        </p>
        <p style={{ margin: "16px 0 0", fontSize: 14.5, fontWeight: 500, color: "var(--sai-color-tinta)" }}>
          {caso.q || "¿Qué fármaco corresponde?"}
        </p>
      </Card>

      {!resuelto && (
        <div style={{ position: "relative", marginBottom: 18 }}>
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
            style={{
              width: "100%",
              height: 52,
              boxSizing: "border-box",
              padding: "0 18px",
              border: 0,
              borderRadius: "var(--sai-radio-campo)",
              background: "var(--sai-color-relleno)",
              fontFamily: "var(--sai-tipo-familia)",
              fontSize: 15,
              color: "var(--sai-color-tinta)",
            }}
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
                  onMouseDown={(e) => { e.preventDefault(); setValor(nombre); setAbierto(false); comprobar(nombre); }}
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
      )}

      {aviso && !resuelto && (
        <FeedbackState tone="revisar" hint={aviso} style={{ marginBottom: 18 }}>
          Revisa tu respuesta
        </FeedbackState>
      )}

      {resuelto && (
        <FeedbackState
          tone={acerto ? "correcto" : "revisar"}
          hint={caso.exp}
          style={{ marginBottom: 18 }}
        >
          {acerto ? `Correcto: ${caso.ans}` : `La respuesta era ${caso.ans}`}
        </FeedbackState>
      )}

      <div style={{ display: "flex", gap: 12 }}>
        {resuelto ? (
          <Button onClick={siguiente}>
            {idx >= ronda.length - 1 ? "Terminar" : "Siguiente caso"}
          </Button>
        ) : (
          <Button onClick={() => comprobar()} disabled={valor.trim().length < 3}>
            Comprobar respuesta
          </Button>
        )}
        <Button variant="texto" onClick={onSalir}>Salir</Button>
      </div>
    </>
  );
}
