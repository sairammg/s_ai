"use client";

import * as React from "react";
import {
  Badge,
  Banner,
  Button,
  Card,
  FeedbackState,
  Skeleton,
  TextField,
} from "@/components/sai";
import { borrarProgreso, leerProgreso } from "@/lib/progreso";

/**
 * La pantalla de cuenta: qué plan tiene el alumno, canje de código y salida.
 *
 * El plan lo dice el servidor (`/api/me`), nunca una bandera del navegador: es
 * la misma regla del muro. El canje va a `/api/canjear`, que valida en la RPC.
 */

type Estado = { auth: boolean; deep: boolean; email?: string } | null;

export function Cuenta({ onMuro }: { onMuro?: () => void }) {
  const [yo, setYo] = React.useState<Estado>(null);
  const [codigo, setCodigo] = React.useState("");
  const [enviando, setEnviando] = React.useState(false);
  const [resultado, setResultado] = React.useState<{ ok: boolean; mensaje: string } | null>(null);
  const [practicados, setPracticados] = React.useState(0);

  React.useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then(setYo)
      .catch(() => setYo({ auth: false, deep: false }));
    setPracticados(Object.keys(leerProgreso()).length);
  }, []);

  async function canjear(e: React.FormEvent) {
    e.preventDefault();
    if (!codigo.trim()) return;
    setEnviando(true);
    setResultado(null);
    try {
      const r = await fetch("/api/canjear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codigo: codigo.trim() }),
      });
      const d = await r.json();
      setResultado({ ok: !!d.ok, mensaje: d.mensaje ?? d.error ?? "No se pudo canjear." });
      if (d.ok) {
        setCodigo("");
        // El plan cambió en el servidor: se vuelve a preguntar, no se asume.
        fetch("/api/me").then((x) => x.json()).then(setYo).catch(() => {});
      }
    } catch {
      setResultado({ ok: false, mensaje: "No se pudo conectar. Intenta de nuevo." });
    } finally {
      setEnviando(false);
    }
  }

  if (!yo) return <div style={{ display: "grid", gap: 14 }}><Skeleton /><Skeleton /></div>;

  return (
    <>
      <header style={{ marginBottom: 24 }}>
        <div className="sai-eyebrow">cuenta</div>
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
          {yo.email ?? "Sin sesión"}
        </h1>
      </header>

      <Card level={0} padding={24} style={{ marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Badge tone={yo.deep ? "verificado" : "activo"} dot>
            {yo.deep ? "s_ai profundo" : "plan gratis"}
          </Badge>
          <span style={{ fontSize: 13.5, color: "var(--sai-color-apagado)" }}>
            {yo.deep
              ? "Banco completo: 825 elementos."
              : "Probadita: unos reactivos por tema y cinco por ronda."}
          </span>
        </div>
        <p style={{ margin: "14px 0 0", fontSize: 13, color: "var(--sai-color-apagado-claro)" }}>
          {practicados === 0
            ? "Todavía no has practicado ningún tema."
            : `Llevas ${practicados} ${practicados === 1 ? "tema practicado" : "temas practicados"} en este navegador.`}
        </p>
      </Card>

      {!yo.deep && (
        <Card level={0} padding={24} style={{ marginBottom: 18 }}>
          <h2 style={{ margin: 0, fontSize: 15, fontWeight: 500, color: "var(--sai-color-tinta)" }}>
            Canjear un código
          </h2>
          <p style={{ margin: "6px 0 16px", fontSize: 13.5, color: "var(--sai-color-apagado)" }}>
            Un código, un uso. Desbloquea el banco completo.
          </p>
          {onMuro && (
            <div style={{ marginBottom: 16 }}>
              <Button variant="texto" size="chico" onClick={onMuro}>
                Ver planes y precios
              </Button>
            </div>
          )}
          <form onSubmit={canjear} style={{ display: "grid", gap: 14, maxWidth: 360 }}>
            <TextField
              label="Código"
              value={codigo}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCodigo(e.target.value)}
              placeholder="SAI-XXXX"
              autoComplete="off"
            />
            <div>
              <Button type="submit" size="medio" disabled={enviando || !codigo.trim()}>
                {enviando ? "Canjeando…" : "Canjear"}
              </Button>
            </div>
          </form>
          {resultado && (
            <FeedbackState
              tone={resultado.ok ? "correcto" : "revisar"}
              style={{ marginTop: 16 }}
            >
              {resultado.mensaje}
            </FeedbackState>
          )}
        </Card>
      )}

      {yo.deep && (
        <Banner tone="info" style={{ marginBottom: 18 }}>
          Tienes el banco completo. El código ya se canjeó y no se puede volver a usar.
        </Banner>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        <Button variant="secundaria" onClick={() => { window.location.href = "/auth/salir"; }}>
          Cerrar sesión
        </Button>
        <Button
          variant="texto"
          onClick={() => {
            // Solo borra el registro local de práctica; la cuenta no se toca.
            borrarProgreso();
            setPracticados(0);
          }}
        >
          Borrar mi avance de este navegador
        </Button>
      </div>
    </>
  );
}
