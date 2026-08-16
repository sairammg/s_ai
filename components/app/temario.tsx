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

/** Lo que la pantalla pide cuando el alumno toca un tema. */
export type DestinoPractica = {
  materia: Materia;
  titulo: string;
  /** Temas del banco con los que se arma la sesión. */
  temas: string[];
  /** Elementos disponibles para esos temas, o `null` si no se pudo consultar. */
  disponibles: number | null;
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

export function Temario({
  materia = "teoria",
  onPracticar,
}: {
  materia?: Materia;
  onPracticar?: (destino: DestinoPractica) => void;
}) {
  const seccion = TEMARIO[materia];
  const [busqueda, setBusqueda] = React.useState("");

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

  return (
    <>
      <header style={{ marginBottom: 24 }}>
        <div className="sai-eyebrow">{seccion.sub}</div>
        <h1
          style={{
            margin: "8px 0 0",
            fontFamily: "var(--sai-tipo-familia)",
            fontSize: "var(--sai-tipo-display-m)",
            fontWeight: "var(--sai-tipo-peso-display)" as unknown as number,
            letterSpacing: "var(--sai-tipo-interletra-display-m)",
            lineHeight: "var(--sai-tipo-display-m-interlinea)",
            color: "var(--sai-color-tinta)",
          }}
        >
          {seccion.nombre}
        </h1>
        <p className="sai-medida" style={{ margin: "10px 0 0", fontSize: 14.5, color: "var(--sai-color-apagado)" }}>
          {seccion.desc}
        </p>
      </header>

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

      <div style={{ marginBottom: 24 }}>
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

          <div style={{ display: "grid", gap: 2 }}>
            {topicos.map((t) => {
              const pct = dominio(progreso, t.temas);
              const n = cuantos(t);
              return (
                <button
                  key={t.titulo}
                  onClick={() => practicar(t)}
                  style={{
                    border: 0,
                    textAlign: "left",
                    background: "var(--sai-color-relleno)",
                    borderRadius: "var(--sai-radio-fila)",
                    padding: "16px 18px",
                    display: "grid",
                    gridTemplateColumns: "auto 1fr auto",
                    alignItems: "center",
                    gap: 16,
                    cursor: "pointer",
                    fontFamily: "var(--sai-tipo-familia)",
                    transition: "background var(--sai-tiempo-hover) var(--sai-curva)",
                  }}
                >
                  <LevelSymbol
                    level={nivelDesde(pct)}
                    size={26}
                    title={pct == null ? "sin practicar" : `dominio ${pct} de 100`}
                  />

                  <span style={{ minWidth: 0 }}>
                    <span
                      style={{
                        display: "block",
                        fontSize: 15,
                        fontWeight: 500,
                        letterSpacing: "-.016em",
                        color: "var(--sai-color-tinta)",
                      }}
                    >
                      {t.titulo}
                    </span>
                    <span
                      style={{
                        display: "block",
                        marginTop: 3,
                        fontSize: 12.5,
                        color: "var(--sai-color-apagado)",
                      }}
                    >
                      {t.sub}
                    </span>
                  </span>

                  {/* El valor vive a la derecha, en cifras tabulares. */}
                  <span style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    {n != null && (
                      <span style={{ fontSize: 12, color: "var(--sai-color-apagado-claro)" }}>
                        {n === 0 ? "sin contenido" : `${n} reactivos`}
                      </span>
                    )}
                    {pct == null ? (
                      <span style={{ fontSize: 12.5, color: "var(--sai-color-apagado-claro)" }}>
                        sin practicar
                      </span>
                    ) : (
                      <NumericValue value={pct} unit="%" size={15} decimals={0} />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      {grupos.length === 0 && (
        <Card level={0} padding={28}>
          <p style={{ margin: 0, fontSize: 14, color: "var(--sai-color-apagado)" }}>
            Ningún tema coincide con «{busqueda}».
          </p>
        </Card>
      )}
    </>
  );
}
