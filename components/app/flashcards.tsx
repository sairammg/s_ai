"use client";

import * as React from "react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  LevelSymbol,
  ProgressBar,
  Skeleton,
} from "@/components/sai";
import { LIMITE_GRATIS } from "@/lib/practica";
import { PARCIALES } from "@/lib/temario";

/**
 * s-cards / s-deck: índice de mazos por tema y repaso de tarjetas.
 *
 * Del original se conservan el corte del plan gratis (5 tarjetas por mazo), la
 * marca de tema asesino y el bloque de «trampa de redacción», que es lo que
 * distingue este banco: avisa cuándo el propio banco de la facultad se
 * contradice. El volteo ya no es una animación 3D con transformaciones a mano;
 * es mostrar el reverso.
 */

type Tarjeta = {
  p: string;
  tema: string;
  killer?: boolean;
  q: string;
  a: string;
  exp: string;
  trampa?: string;
};

type Estado = "cargando" | "listo" | "vacio";

export function Flashcards({ onMuro }: { onMuro?: () => void }) {
  const [estado, setEstado] = React.useState<Estado>("cargando");
  const [banco, setBanco] = React.useState<Tarjeta[]>([]);
  const [deep, setDeep] = React.useState(false);
  const [tema, setTema] = React.useState<string | null>(null);
  const [i, setI] = React.useState(0);
  const [volteada, setVolteada] = React.useState(false);

  React.useEffect(() => {
    let vivo = true;
    fetch("/api/contenido")
      .then((r) => (r.ok ? r.json() : null))
      .then((datos) => {
        if (!vivo) return;
        const cartas: Tarjeta[] = datos?.contenido?.FLASHCARDS ?? [];
        setBanco(cartas);
        setDeep(!!datos?.deep);
        setEstado(cartas.length ? "listo" : "vacio");
      })
      .catch(() => { if (vivo) setEstado("vacio"); });
    return () => { vivo = false; };
  }, []);

  const mazo = React.useMemo(() => {
    if (!tema) return [];
    const todas = banco.filter((c) => c.tema === tema);
    return deep ? todas : todas.slice(0, LIMITE_GRATIS);
  }, [banco, tema, deep]);

  const recortado = !!tema && !deep && banco.filter((c) => c.tema === tema).length > LIMITE_GRATIS;

  // El muro sale al agotar el mazo recortado, no al abrirlo.
  React.useEffect(() => {
    if (tema && recortado && i >= mazo.length && mazo.length > 0) onMuro?.();
  }, [tema, recortado, i, mazo.length, onMuro]);

  function abrir(t: string) {
    setTema(t);
    setI(0);
    setVolteada(false);
  }

  if (estado === "cargando") {
    return <div style={{ display: "grid", gap: 14 }}><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  if (estado === "vacio") {
    return (
      <EmptyState
        level={0}
        title="No hay tarjetas disponibles"
        description="Inicia sesión para recibir tu mazo: las tarjetas viven en el servidor."
      />
    );
  }

  // ── Índice de mazos, agrupado por parcial ───────────────────────────────
  if (!tema) {
    const porParcial: Record<string, Record<string, number>> = {};
    const orden: string[] = [];
    for (const c of banco) {
      if (!porParcial[c.p]) { porParcial[c.p] = {}; orden.push(c.p); }
      porParcial[c.p][c.tema] = (porParcial[c.p][c.tema] ?? 0) + 1;
    }

    return (
      <>
        <header style={{ marginBottom: 24 }}>
          <div className="sai-eyebrow">active recall</div>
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
            Flashcards
          </h1>
          <p className="sai-medida" style={{ margin: "10px 0 0", fontSize: 14.5, color: "var(--sai-color-apagado)" }}>
            Toca un tema para repasar su mazo. Primero contesta de memoria; después voltea.
          </p>
        </header>

        {orden.map((p) => (
          <section key={p} style={{ marginBottom: 28 }}>
            <div className="sai-eyebrow" style={{ marginBottom: 12 }}>
              {PARCIALES[Number(p[0]) as 1 | 2 | 3]?.numero ?? p}
              <sup>{PARCIALES[Number(p[0]) as 1 | 2 | 3]?.ordinal ?? ""}</sup> parcial
            </div>
            <div style={{ display: "grid", gap: 2 }}>
              {Object.entries(porParcial[p]).map(([t, n]) => (
                <button
                  key={t}
                  onClick={() => abrir(t)}
                  style={{
                    border: 0,
                    textAlign: "left",
                    background: "var(--sai-color-relleno)",
                    borderRadius: "var(--sai-radio-fila)",
                    padding: "15px 18px",
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    cursor: "pointer",
                    fontFamily: "var(--sai-tipo-familia)",
                  }}
                >
                  <LevelSymbol level={0} size={22} />
                  <span style={{ flex: 1, fontSize: 15, fontWeight: 500, color: "var(--sai-color-tinta)" }}>
                    {t}
                  </span>
                  <span style={{ fontSize: 12.5, color: "var(--sai-color-apagado)", fontVariantNumeric: "tabular-nums" }}>
                    {n} {n === 1 ? "tarjeta" : "tarjetas"}
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </>
    );
  }

  // ── Mazo abierto ────────────────────────────────────────────────────────
  const carta = mazo[i];
  if (!carta) {
    return (
      <EmptyState
        level={100}
        title="Mazo terminado"
        description={
          recortado
            ? "El plan gratis entrega cinco tarjetas por mazo. El resto está en el plan profundo."
            : `Repasaste ${mazo.length} ${mazo.length === 1 ? "tarjeta" : "tarjetas"} de ${tema}.`
        }
        action={<Button variant="secundaria" size="medio" onClick={() => setTema(null)}>Ver los mazos</Button>}
      />
    );
  }

  return (
    <>
      <header style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
          <Badge tone={carta.killer ? "revision" : "activo"} dot>
            {carta.tema}{carta.killer ? " · asesino" : ""}
          </Badge>
          <span style={{ marginLeft: "auto", fontSize: 12.5, color: "var(--sai-color-apagado)", fontVariantNumeric: "tabular-nums" }}>
            {i + 1} de {mazo.length}
          </span>
        </div>
        <ProgressBar value={((i + 1) / mazo.length) * 100} height={3} />
      </header>

      <Card level={0} padding={32} style={{ marginBottom: 18, minHeight: 190 }}>
        <p style={{ margin: 0, fontSize: 17, lineHeight: 1.5, color: "var(--sai-color-tinta)" }}>
          {carta.q}
        </p>

        {volteada && (
          <>
            <p style={{ margin: "22px 0 0", fontSize: 16, fontWeight: 500, color: "var(--sai-color-tinta)" }}>
              {carta.a}
            </p>
            <p style={{ margin: "12px 0 0", fontSize: 14, lineHeight: 1.62, color: "var(--sai-color-apagado)" }}>
              {carta.exp}
            </p>
            {carta.trampa && (
              <p
                style={{
                  margin: "16px 0 0",
                  padding: "14px 16px",
                  borderRadius: "var(--sai-radio-fila)",
                  background: "var(--sai-color-terracota-fondo)",
                  fontSize: 13.5,
                  lineHeight: 1.6,
                  color: "var(--sai-color-terracota-tinta)",
                }}
              >
                <b style={{ fontWeight: 500 }}>Trampa de redacción. </b>
                {carta.trampa}
              </p>
            )}
          </>
        )}
      </Card>

      <div style={{ display: "flex", gap: 12 }}>
        {volteada ? (
          <Button onClick={() => { setI(i + 1); setVolteada(false); }}>
            {i >= mazo.length - 1 ? "Terminar" : "Siguiente tarjeta"}
          </Button>
        ) : (
          <Button onClick={() => setVolteada(true)}>Voltear</Button>
        )}
        {i > 0 && !volteada && (
          <Button variant="secundaria" onClick={() => { setI(i - 1); setVolteada(false); }}>
            Anterior
          </Button>
        )}
        <Button variant="texto" onClick={() => setTema(null)}>Salir del mazo</Button>
      </div>
    </>
  );
}
