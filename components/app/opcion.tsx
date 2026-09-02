"use client";

import * as React from "react";
import { Icon } from "@/components/sai";
import { Fila, Grupo, type Senal } from "@/components/app/seleccion";

/**
 * Las opciones de un reactivo de opción múltiple.
 *
 * Existía tres veces, dibujada distinto en cada una: `casos.tsx` con relleno y
 * borde transparente, `repaso.tsx` con una copia casi idéntica pero suya, y
 * `contrarreloj.tsx` con papel, filo y sin letra. El alumno hace exactamente lo
 * mismo en tres pantallas y lo veía diferente en cada una — es la
 * inconsistencia más visible que tenía la app.
 *
 * Aquí, una sola vez. Lo que varía entre pantallas es un interruptor, no un
 * dibujo distinto.
 *
 * ── Y AHORA TAMPOCO SE DIBUJA AQUÍ ─────────────────────────────────────────
 * Unificar las tres pantallas de práctica dejó fuera al ALTA, que tenía su
 * propia fila de selección con otra marca, otro alto y otro mecanismo. Así que
 * la fila ya no vive en este archivo: vive en «seleccion.tsx», y esta pantalla
 * solo decide qué significa cada opción.
 *
 * Lo que se ganó, medido: el alumno pasa del alta a responder sin que la app
 * cambie de idioma. Misma marca de 22px en el mismo sitio, mismo alto de 56,
 * mismo filo, y un solo mecanismo para decir «esta es».
 */

export type OpcionReactivo = { t: string; ok?: boolean; why?: string };

/**
 * El filo en reposo es visible, no transparente.
 *
 * Antes las opciones eran cuatro bloques grises sin contorno y el borde solo
 * aparecía al responder: el color surgía de la nada. Con filo desde el
 * principio, responder CAMBIA algo que ya estaba ahí, que es lo que el ojo
 * entiende como respuesta a lo que hizo.
 */
export function Opciones({
  opciones,
  elegida,
  onElegir,
  etiquetas = true,
}: {
  /** Ya barajadas: la correcta no siempre es la A. */
  opciones: OpcionReactivo[];
  elegida: number | null;
  onElegir: (k: number) => void;
  /** «correcta» y «tu elección» al costado. El contrarreloj los apaga: ahí la
   *  pantalla avanza en cuatro décimas y nadie alcanza a leerlos. */
  etiquetas?: boolean;
}) {
  const correcta = opciones.findIndex((o) => o.ok);
  const resuelto = elegida != null;

  return (
    <Grupo etiqueta="Opciones del reactivo">
      {opciones.map((o, k) => {
        const acertada = resuelto && k === correcta;
        const fallada = elegida === k && !o.ok;

        /*
         * La señal sale del SIGNIFICADO, no de un color escrito aquí.
         *
         * Sin resolver, la que tocaste se marca como «elegida» —azul, señal—.
         * Resuelto, la correcta es «correcta» —menta, verificado— y la tuya, si
         * te equivocaste, es «fallada» —terracota, atención, nunca rojo—.
         */
        const senal: Senal = acertada
          ? "correcta"
          : fallada
            ? "fallada"
            : !resuelto && elegida === k
              ? "elegida"
              : "ninguna";

        return (
          <Fila
            key={`${k}-${o.t}`}
            forma="letra"
            /* Se calcula, no se lee de «ABCD»: un inciso con cinco opciones
               dejaba la última sin letra. */
            letra={String.fromCharCode(65 + k)}
            titulo={o.t}
            senal={senal}
            activa={elegida === k}
            desactivada={resuelto}
            onClick={() => onElegir(k)}
            cola={
              etiquetas && (acertada || fallada) ? (
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    fontSize: "var(--sai-tipo-cuerpo-s)",
                    color: acertada
                      ? "var(--sai-color-verificado-900)"
                      : "var(--sai-color-atencion-900)",
                  }}
                >
                  <Icon
                    name={acertada ? "correcto" : "revisar"}
                    size={16}
                    color={
                      acertada
                        ? "var(--sai-color-verificado-600)"
                        : "var(--sai-color-atencion-600)"
                    }
                  />
                  {acertada ? "correcta" : "tu elección"}
                </span>
              ) : null
            }
          />
        );
      })}
    </Grupo>
  );
}
