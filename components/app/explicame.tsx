"use client";

import * as React from "react";
import { Button, Card, Skeleton } from "@/components/sai";

/**
 * «Explícamelo de otra forma».
 *
 * Aparece cuando el alumno ya contestó y la explicación del banco no le
 * aterrizó. Manda la viñeta, lo que eligió y la explicación oficial al
 * servidor, que le pide a la IA una reformulación — no una respuesta nueva.
 *
 * El tope diario lo cuenta la base de datos. Aquí solo se pinta lo que el
 * servidor conteste: un contador del navegador lo brinca cualquiera con la
 * consola abierta, y cada llamada cuesta dinero real.
 */

/**
 * La IA escribe negritas con asteriscos. Pintadas como texto plano se ven
 * literales —`**Regla para el examen:**`— y una función de pago no puede
 * verse a medio terminar.
 *
 * Se resuelve aquí y no pidiéndole a la IA que no use markdown: los modelos
 * enfatizan de todos modos, y una instrucción que se desobedece a veces deja
 * el defecto vivo justo cuando el alumno está más perdido. Solo negritas: es
 * lo único que la IA usa en 150 palabras, y cada regla de más es otra forma
 * de que el texto salga raro.
 */
function conNegritas(linea: string, clave: string): React.ReactNode[] {
  return linea.split(/\*\*(.+?)\*\*/gs).map((trozo, i) =>
    // Los índices impares son lo que venía entre asteriscos.
    i % 2 ? <strong key={`${clave}-${i}`} style={{ fontWeight: 500 }}>{trozo}</strong> : trozo
  );
}

/**
 * Un párrafo, respetando los saltos de línea sencillos.
 *
 * El texto se parte en párrafos por línea en blanco, pero adentro los saltos
 * también significan algo: una regla de tres son dos renglones, y aplastarlos
 * en uno la vuelve la multiplicación que se quería evitar.
 */
function Parrafo({ texto, indice }: { texto: string; indice: number }) {
  const lineas = texto.split("\n");
  return (
    <p
      style={{
        margin: indice ? "10px 0 0" : 0,
        fontSize: 14,
        lineHeight: 1.62,
        color: "var(--sai-color-tinta)",
      }}
    >
      {lineas.map((l, i) => (
        <React.Fragment key={i}>
          {i > 0 && <br />}
          {conNegritas(l, `${indice}-${i}`)}
        </React.Fragment>
      ))}
    </p>
  );
}

export type Contexto = {
  tema?: string;
  vineta?: string;
  pregunta: string;
  eligio?: string;
  correcta: string;
  explicacion?: string;
};

export function Explicame({
  contexto,
  onMuro,
}: {
  contexto: Contexto;
  /** El muro de pago: la IA es del plan profundo. */
  onMuro?: () => void;
}) {
  const [estado, setEstado] = React.useState<"idle" | "pensando" | "listo" | "error">("idle");
  const [texto, setTexto] = React.useState("");
  const [aviso, setAviso] = React.useState<string | null>(null);
  const [restantes, setRestantes] = React.useState<number | null>(null);

  // Cada reactivo empieza de cero: si no, la explicación del anterior se queda
  // pegada debajo de una pregunta que ya no es la suya.
  React.useEffect(() => {
    setEstado("idle"); setTexto(""); setAviso(null);
  }, [contexto.pregunta]);

  async function pedir() {
    setEstado("pensando");
    setAviso(null);
    try {
      const r = await fetch("/api/explicar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(contexto),
      });
      const d = await r.json().catch(() => ({}));
      if (r.status === 402) { setEstado("idle"); onMuro?.(); return; }
      if (!r.ok) {
        setAviso(d?.mensaje ?? "No se pudo pedir la explicación. Intenta de nuevo.");
        setEstado("error");
        return;
      }
      setTexto(d.texto ?? "");
      setRestantes(typeof d.restantes === "number" ? d.restantes : null);
      setEstado("listo");
    } catch {
      setAviso("No se pudo conectar. Intenta de nuevo.");
      setEstado("error");
    }
  }

  if (estado === "idle" || estado === "error") {
    return (
      <div style={{ marginBottom: 18 }}>
        <Button variant="texto" size="chico" onClick={pedir}>
          No me quedó claro · explícamelo de otra forma
        </Button>
        {aviso && (
          <p style={{ margin: "8px 0 0", fontSize: 12.5, color: "var(--sai-color-apagado)" }}>
            {aviso}
          </p>
        )}
      </div>
    );
  }

  if (estado === "pensando") {
    return (
      <Card level={0} padding={20} style={{ marginBottom: 18 }}>
        <div className="sai-eyebrow" style={{ marginBottom: 12 }}>explicándotelo…</div>
        <Skeleton />
      </Card>
    );
  }

  return (
    <Card level={0} padding={20} style={{ marginBottom: 18 }}>
      <div className="sai-eyebrow" style={{ marginBottom: 12 }}>otra forma de verlo</div>
      {texto.split(/\n{2,}/).map((p, i) => (
        <Parrafo key={i} texto={p} indice={i} />
      ))}
      <p style={{ margin: "14px 0 0", fontSize: 11.5, color: "var(--sai-color-apagado-claro)" }}>
        Generado con IA a partir de la explicación del banco. Si algo no cuadra con
        tu clase, gana tu clase.
        {restantes != null && ` · Te quedan ${restantes} hoy.`}
      </p>
    </Card>
  );
}
