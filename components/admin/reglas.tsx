"use client";

import * as React from "react";
import { Button, Card, Textarea, Banner } from "@/components/sai";
import { Interruptor } from "@/components/app/controles";

/**
 * El editor de la memoria de la IA.
 *
 * Cada regla se guarda sola, en cuanto sales del campo o mueves el
 * interruptor. Sin botón de «guardar todo»: esto se usa con una explicación
 * mala en la otra pestaña, escribiendo la regla que la habría evitado, y un
 * formulario que se pierde si te distraes es un formulario que no se usa.
 *
 * Lo que se ve aquí manda sobre el prompt del código. Por eso el aviso de
 * arriba dice a quién le aplica: una regla mal escrita se la come TODO el
 * grupo en su siguiente explicación.
 */

type Regla = { id: number; regla: string; activa: boolean; orden: number };

export function EditorDeReglas() {
  const [reglas, setReglas] = React.useState<Regla[] | null>(null);
  const [aviso, setAviso] = React.useState<string | null>(null);
  const [nueva, setNueva] = React.useState("");
  const [guardando, setGuardando] = React.useState(false);
  const [porBorrar, setPorBorrar] = React.useState<number | null>(null);

  React.useEffect(() => { void cargar(); }, []);

  async function cargar() {
    try {
      const r = await fetch("/api/reglas", { cache: "no-store" });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setAviso(d?.mensaje ?? "No se pudieron cargar las reglas."); setReglas([]); return; }
      setReglas(d.reglas ?? []);
    } catch {
      setAviso("No se pudo conectar.");
      setReglas([]);
    }
  }

  /** Manda un cambio y deja la lista con lo que confirmó el servidor. */
  async function guardar(cuerpo: Partial<Regla>) {
    setGuardando(true);
    setAviso(null);
    try {
      const r = await fetch("/api/reglas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cuerpo),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setAviso(d?.mensaje ?? "No se pudo guardar."); return false; }
      // Se recarga en vez de parchar en memoria: el servidor decide el orden y
      // el id, y una lista que se adivina se despega de la real sin avisar.
      await cargar();
      return true;
    } catch {
      setAviso("No se pudo conectar. El cambio no se guardó.");
      return false;
    } finally {
      setGuardando(false);
    }
  }

  async function borrar(id: number) {
    setGuardando(true);
    try {
      const r = await fetch(`/api/reglas?id=${id}`, { method: "DELETE" });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        setAviso(d?.mensaje ?? "No se pudo borrar.");
      } else {
        await cargar();
      }
    } finally {
      setPorBorrar(null);
      setGuardando(false);
    }
  }

  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "32px 20px 80px" }}>
      <div className="sai-eyebrow" style={{ marginBottom: 8 }}>memoria de la ia</div>
      <h1 style={{ margin: "0 0 6px", fontSize: 26, fontWeight: 400, color: "var(--sai-color-tinta)" }}>
        Así se explica en s.ai lab
      </h1>
      <p style={{ margin: "0 0 20px", fontSize: 14, lineHeight: 1.6, color: "var(--sai-color-texto-medio)" }}>
        Estas reglas se mandan en <strong style={{ fontWeight: 500 }}>todas</strong> las
        explicaciones con IA, y mandan sobre las instrucciones del código. Cada cambio
        aplica de inmediato, sin desplegar: la siguiente explicación que pida cualquier
        alumno ya las obedece.
      </p>

      {aviso && (
        <div style={{ marginBottom: 16 }}>
          <Banner tone="aviso">{aviso}</Banner>
        </div>
      )}

      {reglas === null ? (
        <p style={{ fontSize: 14, color: "var(--sai-color-apagado)" }}>Cargando…</p>
      ) : (
        <>
          {reglas.map((r) => (
            <Card key={r.id} level={0} padding={18} style={{ marginBottom: 12 }}>
              <Textarea
                defaultValue={r.regla}
                rows={3}
                // Al salir del campo, no en cada tecla: una llamada por letra
                // sería absurda, y guardar al escribir deja a medio guardar
                // cualquier regla que se abandone a la mitad.
                onBlur={(e) => {
                  const v = e.currentTarget.value.trim();
                  if (v && v !== r.regla) void guardar({ id: r.id, regla: v });
                }}
                style={{ opacity: r.activa ? 1 : 0.5 }}
              />
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 10 }}>
                <Interruptor
                  checked={r.activa}
                  label={r.activa ? "Activa" : "Apagada"}
                  onChange={(v) => void guardar({ id: r.id, activa: v })}
                />
                <div style={{ marginLeft: "auto" }}>
                  {porBorrar === r.id ? (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 12.5, color: "var(--sai-color-texto-medio)" }}>
                        ¿Borrarla?
                      </span>
                      <Button variant="secundaria" size="chico" disabled={guardando}
                              onClick={() => void borrar(r.id)}>
                        Sí, borrar
                      </Button>
                      <Button variant="texto" size="chico" onClick={() => setPorBorrar(null)}>
                        Cancelar
                      </Button>
                    </span>
                  ) : (
                    // Apagarla casi siempre es lo que se quiere: conserva el
                    // texto por si resulta que sí servía. Borrar es el camino
                    // largo a propósito.
                    <Button variant="texto" size="chico" onClick={() => setPorBorrar(r.id)}>
                      Borrar
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}

          {!reglas.length && (
            <p style={{ fontSize: 14, color: "var(--sai-color-apagado)", marginBottom: 16 }}>
              No hay reglas todavía. La IA se guía solo por lo que trae el código.
            </p>
          )}

          <Card level={0} padding={18} style={{ marginTop: 20 }}>
            <div className="sai-eyebrow" style={{ marginBottom: 10 }}>agregar una regla</div>
            <Textarea
              value={nueva}
              rows={3}
              placeholder="Ej.: Cuando expliques un cálculo, nunca uses subíndices."
              help="Escríbela como se la dirías a un adjunto: qué hacer, y por qué importa."
              onChange={(e) => setNueva(e.currentTarget.value)}
            />
            <div style={{ marginTop: 10 }}>
              <Button
                variant="primaria"
                size="chico"
                disabled={!nueva.trim() || guardando}
                onClick={async () => { if (await guardar({ regla: nueva })) setNueva(""); }}
              >
                Agregar regla
              </Button>
            </div>
          </Card>

          <p style={{ margin: "24px 0 0", fontSize: 12.5, lineHeight: 1.6, color: "var(--sai-color-apagado)" }}>
            Las reglas clínicas bloqueadas —lo atropínico, la dicloxacilina— viven en el
            código y no se pueden apagar desde aquí. Son las que impiden que la IA
            invente farmacología, y una casilla que las desactive es una casilla que
            algún día se palomea sin querer.
          </p>
        </>
      )}
    </main>
  );
}
