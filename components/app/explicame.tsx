"use client";

import * as React from "react";
import { Button, Card, Skeleton, TextField } from "@/components/sai";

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
 * La IA escribe negritas y cursivas con asteriscos. Pintadas como texto plano se ven
 * literales —`**Regla para el examen:**`— y una función de pago no puede
 * verse a medio terminar.
 *
 * Se resuelve aquí y no pidiéndole a la IA que no use markdown: los modelos
 * enfatizan de todos modos, y una instrucción que se desobedece a veces deja
 * el defecto vivo justo cuando el alumno está más perdido. Solo negritas: es
 * lo único que la IA usa en 150 palabras, y cada regla de más es otra forma
 * de que el texto salga raro.
 */
function conFormato(linea: string, clave: string): React.ReactNode[] {
  // Dos pasadas y no una expresión sola: la versión de una pasada necesitaba
  // lookbehind para no confundir `**` con `*`, y en Safari viejo eso no es un
  // fallo de las cursivas — es un error de sintaxis que tumba el bundle
  // entero. Estos alumnos entran desde el celular que tengan.
  const nodos: React.ReactNode[] = [];
  linea.split(/\*\*(.+?)\*\*/gs).forEach((trozo, i) => {
    if (!trozo) return;
    if (i % 2) {
      nodos.push(<strong key={`${clave}-n${i}`} style={{ fontWeight: "var(--sai-tipo-peso-titulo)" }}>{trozo}</strong>);
      return;
    }
    // Lo que no era negrita todavía puede traer cursivas: «lo que *quedó*».
    trozo.split(/\*([^*]+)\*/g).forEach((t2, j) => {
      if (!t2) return;
      nodos.push(j % 2 ? <em key={`${clave}-c${i}-${j}`}>{t2}</em> : t2);
    });
  });
  return nodos;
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
        fontSize: "var(--sai-tipo-cuerpo)",
        lineHeight: "var(--sai-tipo-cuerpo-interlinea)",
        color: "var(--sai-color-tinta)",
      }}
    >
      {lineas.map((l, i) => (
        <React.Fragment key={i}>
          {i > 0 && <br />}
          {conFormato(l, `${indice}-${i}`)}
        </React.Fragment>
      ))}
    </p>
  );
}

/** Un mensaje del hilo. El primero siempre es del tutor. */
export type Turno = { rol: "alumno" | "tutor"; texto: string };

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
  const [hilo, setHilo] = React.useState<Turno[]>([]);
  const [pregunta, setPregunta] = React.useState("");
  const [aviso, setAviso] = React.useState<string | null>(null);
  const [restantes, setRestantes] = React.useState<number | null>(null);
  /** El hilo se rescató de lo guardado y todavía no se ha gastado nada en él. */
  const [rescatado, setRescatado] = React.useState(false);

  // Cada reactivo empieza de cero —si no, la conversación del anterior se
  // queda pegada debajo de una pregunta que ya no es la suya— y enseguida se
  // busca si ya hubo una sobre ESTE.
  //
  // Se rescata sin cobrar: el alumno ya pagó esas explicaciones. Volver a
  // caer en el mismo reactivo y tener que comprarlas otra vez para releerlas
  // sería cobrarle dos veces por lo mismo.
  React.useEffect(() => {
    setEstado("idle"); setHilo([]); setPregunta(""); setAviso(null); setRescatado(false);

    let vivo = true;
    fetch(`/api/hilos?pregunta=${encodeURIComponent(contexto.pregunta)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!vivo || !Array.isArray(d?.turnos) || !d.turnos.length) return;
        setHilo(d.turnos);
        setRescatado(true);
        setEstado("listo");
      })
      // Sin conversación guardada, o sin red: queda el botón de siempre.
      .catch(() => {});
    return () => { vivo = false; };
  }, [contexto.pregunta]);

  /**
   * Una vuelta con la IA. `turnos` es lo que ya se dijeron: vacío la primera
   * vez, y de ahí en adelante el hilo completo terminando en la repregunta.
   *
   * El hilo se manda entero en cada vuelta —la IA no recuerda nada entre
   * llamadas— y por eso el servidor lo recorta: sin tope, la décima repregunta
   * costaría diez veces la primera.
   */
  async function conversar(turnos: Turno[]) {
    setEstado("pensando");
    setAviso(null);
    try {
      const r = await fetch("/api/explicar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...contexto, turnos }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.status === 402) {
        // Se dice ANTES de abrir el muro: un modal de compra que aparece solo,
        // sin explicar qué pasó, se lee como un anuncio y se cierra sin leer.
        setAviso(d?.mensaje ?? "Te quedaste sin explicaciones.");
        setRestantes(0);
        setEstado(hilo.length ? "listo" : "error");
        onMuro?.();
        return;
      }
      if (!r.ok) {
        setAviso(d?.mensaje ?? "No se pudo pedir la explicación. Intenta de nuevo.");
        // Con hilo se vuelve a él para no borrar lo que ya leyó; sin hilo,
        // al botón.
        setEstado(hilo.length ? "listo" : "error");
        return;
      }
      setHilo([...turnos, { rol: "tutor", texto: d.texto ?? "" }]);
      setRescatado(false);
      setRestantes(typeof d.restantes === "number" ? d.restantes : null);
      setEstado("listo");
    } catch {
      setAviso("No se pudo conectar. Intenta de nuevo.");
      setEstado(hilo.length ? "listo" : "error");
    }
  }

  function repreguntar() {
    const q = pregunta.trim();
    if (!q) return;
    setPregunta("");
    void conversar([...hilo, { rol: "alumno", texto: q }]);
  }

  if (estado === "idle" || estado === "error") {
    return (
      <div style={{ marginBottom: 20 }}>
        <Button variant="texto" className="sai-boton-quieto" size="chico" onClick={() => void conversar([])}>
          No me quedó claro · explícamelo de otra forma
        </Button>
        {aviso && (
          <p style={{ margin: "8px 0 0", fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-apagado)" }}>
            {aviso}
          </p>
        )}
      </div>
    );
  }

  const pensando = estado === "pensando";

  return (
    /* `aria-live` sobre la tarjeta: el alumno pidió que se lo expliquen de
       otra forma y, sin esto, quien usa lector de pantalla no se entera de que
       llegó la respuesta. */
    <Card level={0} padding={20} style={{ marginBottom: 20 }}>
      <div aria-live="polite">
      <div className="sai-eyebrow" style={{ marginBottom: 12 }}>otra forma de verlo</div>

      {hilo.map((t, i) =>
        t.rol === "tutor" ? (
          <div key={i} style={{ marginTop: i ? 20 : 0 }}>
            {t.texto.split(/\n{2,}/).map((p, j) => (
              <Parrafo key={j} texto={p} indice={j} />
            ))}
          </div>
        ) : (
          // La repregunta del alumno se distingue con un filo, no con un
          // relleno de color: en v3.6 el color va en trazos.
          <p
            key={i}
            style={{
              margin: "20px 0 0",
              paddingLeft: 12,
              borderLeft: "2px solid var(--sai-color-filo)",
              fontSize: "var(--sai-tipo-cuerpo)",
              lineHeight: "var(--sai-tipo-cuerpo-interlinea)",
              color: "var(--sai-color-texto-medio)",
            }}
          >
            {t.texto}
          </p>
        )
      )}

      {pensando && (
        <div style={{ marginTop: hilo.length ? 20 : 0 }}>
          {!hilo.length && (
            <div className="sai-eyebrow" style={{ marginBottom: 12 }}>explicándotelo…</div>
          )}
          <Skeleton />
        </div>
      )}

      {aviso && (
        <p style={{ margin: "12px 0 0", fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-terracota-900)" }}>
          {aviso}
        </p>
      )}

      {/* La repregunta solo aparece cuando ya hay algo que repreguntar. */}
      {!pensando && hilo.length > 0 && (
        <div style={{ display: "flex", gap: 8, alignItems: "flex-end", marginTop: 20 }}>
          <div style={{ flex: 1 }}>
            <TextField
              value={pregunta}
              placeholder="¿Y por qué se suma en vez de restarse?"
              aria-label="Pregúntale algo más"
              onChange={(e) => setPregunta(e.currentTarget.value)}
              onKeyDown={(e) => { if (e.key === "Enter") repreguntar(); }}
            />
          </div>
          <Button
            variant="secundaria"
            size="chico"
            disabled={!pregunta.trim()}
            onClick={repreguntar}
          >
            Preguntar
          </Button>
        </div>
      )}

      <p style={{ margin: "12px 0 0", fontSize: "var(--sai-tipo-cuerpo-s)", lineHeight: "var(--sai-tipo-cuerpo-interlinea)", color: "var(--sai-color-apagado-claro)" }}>
        Generado con IA a partir de la explicación del banco. Si algo no cuadra con
        tu clase, gana tu clase.
        {rescatado && " Esta ya la tenías guardada: releerla no cuesta."}
        {restantes != null &&
          ` · Te ${restantes === 1 ? "queda" : "quedan"} ${restantes} ${restantes === 1 ? "explicación" : "explicaciones"}.`}
        {hilo.length > 0 && " Cada repregunta gasta una."}
      </p>
      </div>
    </Card>
  );
}
