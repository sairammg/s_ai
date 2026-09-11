"use client";

import * as React from "react";
import { fechaParcial, HORA_PARCIAL, restanteParaParcial, type Restante } from "@/lib/agenda";

/**
 * La cuenta regresiva al parcial.
 *
 * Dos cuidados que ya venían y se conservan, porque son los que separan esto
 * de un contador cualquiera:
 *
 * 1. **No se pinta en el servidor.** Un reloj renderizado en el servidor llega
 *    con la hora del servidor y React lo reemplaza al hidratar: el número
 *    parpadea y cambia solo en el primer segundo.
 * 2. **Cifras tabulares.** Sin ellas, cada minuto que cambia mueve todo lo que
 *    tiene al lado, porque el 1 es más angosto que el 8.
 *
 * El intervalo va a diez segundos, no a uno: se muestran minutos, y despertar
 * al navegador sesenta veces por minuto para no cambiar nada es gastarle la
 * batería al alumno.
 *
 * ── Qué cambió en el rediseño ──────────────────────────────────────────────
 *
 * **Se fue la línea «AHORA SON LAS 14:32».** Lo decía el comentario que estaba
 * escrito aquí mismo: «el alumno ya sabe qué hora es». Era la cuarta vez que
 * la columna hablaba del tiempo —cuenta regresiva, fecha, hora, calendario— y
 * la única de las cuatro que no le decía nada nuevo. Que los minutos avancen
 * ya prueba que el contador está vivo; no hace falta un segundo reloj para
 * demostrarlo.
 *
 * **El hueco reservado dejó de ser un número mágico.** Antes era
 * `minHeight: 104`, un valor medido a ojo que se desalinea en cuanto alguien
 * toca una línea. Ahora el hueco es la misma cuenta, con ceros y sin
 * visibilidad: mide exactamente lo que va a medir el contenido real, así que
 * al montar no hay ni un píxel de salto. Es determinista —no depende de
 * `Date`—, así que servidor y navegador pintan lo mismo y la hidratación no
 * se queja.
 *
 * **El estilo salió del marcado.** Llevaba siete bloques `style={{}}` con
 * tamaños, pesos y colores; ahora son clases `.sai-reloj-*` en
 * `pantallas/progreso.css`, que es donde el resto de la app puede verlas.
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
    <span className="sai-reloj-tramo">
      <span className={`sai-reloj-cifra${grande ? " sai-reloj-cifra-grande" : ""}`}>
        {/*
          SOLO EL DÍGITO QUE CAMBIA SE ANIMA.

          La `key` es el truco y es todo el truco: mientras el dígito valga lo
          mismo React conserva el nodo y no hay animación; en cuanto cambia,
          monta uno nuevo y ese —solo ese— entra. La posición va en la clave
          junto al dígito: sin ella, ir de 19 a 18 reutilizaría el «1» de otra
          columna y animaría la que no toca.
        */}
        {String(valor).split("").map((d, i) => (
          <span key={`${i}-${d}`} className="sai-digito">
            {d}
          </span>
        ))}
      </span>
      {/* 6.44:1 sobre el fuego 050 (#FDF0E2) del tramo que manda. Calculado,
          no heredado: ese fondo no está en la lista de superficies del
          sistema y nadie más lo había medido. */}
      <span className="sai-reloj-unidad">{unidad}</span>
    </span>
  );
}

/**
 * La cuenta dibujada, separada del estado.
 *
 * Existe para que el hueco de carga sea *esta misma pieza* con ceros, y no una
 * altura adivinada.
 */
function Cuenta({
  dias, horas, minutos, oculta,
}: {
  dias: number;
  horas: number;
  minutos: number;
  /** Sirviendo de hueco: ocupa su alto, no se ve, no se anuncia. */
  oculta?: boolean;
}) {
  // Debajo de un día la cifra que importa deja de ser los días.
  const apremia = dias === 0;

  return (
    <div
      className={oculta ? "sai-reloj-hueco" : undefined}
      aria-hidden={oculta || undefined}
    >
      <p className="sai-reloj-rotulo">faltan</p>

      <div className="sai-reloj-fila">
        {!apremia && <Tramo valor={dias} unidad={dias === 1 ? "día" : "días"} grande />}
        <Tramo valor={horas} unidad="h" grande={apremia} />
        <Tramo valor={minutos} unidad="min" />
      </div>

      <p className="sai-reloj-fecha">
        {fechaLarga(fechaParcial())} · {String(HORA_PARCIAL).padStart(2, "0")}:00
      </p>
    </div>
  );
}

export function Reloj() {
  const [ahora, setAhora] = React.useState<Date | null>(null);

  React.useEffect(() => {
    setAhora(new Date());
    const t = setInterval(() => setAhora(new Date()), 10_000);
    return () => clearInterval(t);
  }, []);

  // El hueco: la misma cuenta, en ceros y sin visibilidad.
  if (!ahora) return <Cuenta dias={0} horas={0} minutos={0} oculta />;

  const r: Restante = restanteParaParcial(ahora);

  if (r.pasado) {
    return (
      <>
        {/* Es una frase de estado, no un título de pantalla: `h-md`, el
            corte de tarjeta grande, y no el `xl` que llevaba en línea. */}
        <p className="h-md">El parcial ya pasó</p>
        <p className="sai-reloj-nota">Lo que sigue se prepara igual. Suerte.</p>
      </>
    );
  }

  return <Cuenta dias={r.dias} horas={r.horas} minutos={r.minutos} />;
}
