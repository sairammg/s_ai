"use client";

import * as React from "react";
import { FECHA_PARCIAL, HORA_PARCIAL, restanteParaParcial, type Restante } from "@/lib/agenda";

/**
 * La cuenta regresiva y la hora, vivas.
 *
 * Dos cuidados que separan esto de un contador cualquiera:
 *
 * 1. **No se pinta en el servidor.** Un reloj renderizado en el servidor llega
 *    con la hora del servidor y React lo reemplaza al hidratar: el número
 *    parpadea y cambia solo en el primer segundo. Aquí no se dibuja nada hasta
 *    que el navegador lo monta, y el hueco se reserva para que no salte el
 *    resto de la columna.
 * 2. **Cifras tabulares.** Sin ellas, cada minuto que cambia mueve todo lo que
 *    tiene al lado, porque el 1 es más angosto que el 8. Es el detalle que
 *    hace que un contador se vea barato.
 *
 * El intervalo va a diez segundos, no a uno: se muestran minutos, y despertar
 * al navegador sesenta veces por minuto para no cambiar nada es gastarle la
 * batería al alumno.
 */

const MESES = ["enero","febrero","marzo","abril","mayo","junio",
               "julio","agosto","septiembre","octubre","noviembre","diciembre"];

function fechaLarga(iso: string): string {
  const [a, m, d] = iso.split("-").map(Number);
  return `${d} de ${MESES[m - 1]} de ${a}`;
}

/** Un tramo de la cuenta: la cifra manda, la unidad acompaña. */
function Tramo({ valor, unidad, grande }: { valor: number; unidad: string; grande?: boolean }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "baseline", gap: grande ? 6 : 4 }}>
      <span
        style={{
          fontSize: grande ? "var(--sai-tipo-display-m)" : "var(--sai-tipo-titulo)",
          fontWeight: "var(--sai-tipo-peso-dato)" as unknown as number,
          letterSpacing: "var(--sai-tipo-interletra-dato)",
          lineHeight: 1,
          fontVariantNumeric: "tabular-nums",
          color: "var(--sai-color-tinta)",
        }}
      >
        {valor}
      </span>
      <span
        style={{
          fontSize: grande ? "var(--sai-tipo-cuerpo-s)" : "var(--sai-tipo-eyebrow)",
          color: "var(--sai-color-apagado)",
        }}
      >
        {unidad}
      </span>
    </span>
  );
}

export function Reloj() {
  const [ahora, setAhora] = React.useState<Date | null>(null);

  React.useEffect(() => {
    setAhora(new Date());
    const t = setInterval(() => setAhora(new Date()), 10_000);
    return () => clearInterval(t);
  }, []);

  // El hueco reservado: sin él, la columna entera da un salto al montar.
  if (!ahora) return <div style={{ minHeight: 104 }} aria-hidden />;

  const r: Restante = restanteParaParcial(ahora);
  const hora = ahora.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: false });

  if (r.pasado) {
    return (
      <>
        <p style={{ margin: 0, fontSize: "var(--sai-tipo-titulo)", color: "var(--sai-color-tinta)" }}>
          El parcial ya pasó
        </p>
        <p style={{ margin: "6px 0 0", fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-apagado)" }}>
          Lo que sigue se prepara igual. Suerte.
        </p>
      </>
    );
  }

  // Debajo de un día la cifra que importa deja de ser los días.
  const apremia = r.dias === 0;

  return (
    <>
      <div style={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", gap: 14 }}>
        {!apremia && <Tramo valor={r.dias} unidad={r.dias === 1 ? "día" : "días"} grande />}
        <Tramo valor={r.horas} unidad="h" grande={apremia} />
        <Tramo valor={r.minutos} unidad="min" />
      </div>

      <p
        style={{
          margin: "12px 0 0",
          fontSize: "var(--sai-tipo-cuerpo-s)",
          lineHeight: 1.5,
          color: "var(--sai-color-apagado)",
        }}
      >
        {fechaLarga(FECHA_PARCIAL)} · {String(HORA_PARCIAL).padStart(2, "0")}:00
      </p>

      {/* La hora actual, en gris y al pie: es referencia, no protagonista. El
          alumno ya sabe qué hora es; lo que no sabe es cuánto le queda. */}
      <p
        style={{
          margin: "4px 0 0",
          fontSize: "var(--sai-tipo-eyebrow)",
          letterSpacing: ".06em",
          color: "var(--sai-color-apagado-claro)",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        AHORA SON LAS {hora}
      </p>
    </>
  );
}
