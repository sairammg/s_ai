"use client";

import * as React from "react";
import { restanteParaParcial, tramosDeCuenta, type Restante } from "@/lib/agenda";
import { Wordmark } from "@/components/sai";
import { Pomodoro } from "@/components/app/pomodoro";

/**
 * La barra de estudio: qué estoy estudiando, cuánto falta y el pomodoro.
 *
 * ── Por qué existe ─────────────────────────────────────────────────────────
 *
 * Las cuatro cosas que hay aquí vivían en la columna lateral, y la columna
 * lateral se va con el scroll y desaparece entera bajo 900 px. O sea que el
 * dato que contesta «¿qué hago ahora y cuánto me queda?» solo existía si no
 * habías bajado y no estabas en el teléfono.
 *
 * Arriba y fija, la respuesta está siempre. Y de paso la columna adelgaza:
 * eran seis tramos apilados en 260 px.
 *
 * ── Por qué va DENTRO del `<header>` y no debajo ──────────────────────────
 *
 * Podría ser un segundo elemento pegajoso con `top: 56px`. Sería un número
 * mágico: en cuanto la cabecera cambie de alto —otro tipo, otro zoom, otro
 * idioma— la barra se despega o se solapa. Metida en el mismo contenedor
 * pegajoso, las dos filas se pegan juntas y no hay ningún número que mantener.
 */

export function BarraEstudio({
  materia,
  materias,
  onMateria,
  temas,
  onFarmadle,
}: {
  materia: string;
  materias: { id: string; label: string; meta: string }[];
  onMateria: (id: string) => void;
  /** Cuántos temas tiene la materia abierta. */
  temas: number;
  /** Entra al Farmadle desde donde estés. */
  onFarmadle?: () => void;
}) {
  // Misma disciplina que `reloj.tsx`: nada de `Date` durante el render, o el
  // servidor y el navegador pintan horas distintas y React repinta la raíz.
  const [r, setR] = React.useState<Restante | null>(null);

  React.useEffect(() => {
    const leer = () => setR(restanteParaParcial(new Date()));
    leer();
    // Diez segundos y no un minuto: el ÚLTIMO DÍA la cuenta cambia de unidad y
    // pasa a enseñar minutos. El resto del semestre sobra, pero un reloj que
    // solo va fino el día que importa tiene que estar fino desde antes.
    const t = setInterval(leer, 10_000);
    return () => clearInterval(t);
  }, []);

  const tramos = tramosDeCuenta(r);
  const activa = materias.find((m) => m.id === materia);

  return (
    <div className="sai-barra">
      <div className="sai-barra-caja">
        {/*
          LA MARCA ENTRA AQUÍ, Y ANTES TENÍA UNA FILA PARA ELLA SOLA.

          Medido en escritorio: esa fila ocupaba 1 423 px de ancho para un
          logotipo de 54. El 96 % vacío, y 56 px de alto que se llevaba de la
          pantalla en TODAS las zonas.

          Metida en la barra no cuesta alto —la fila ya existe y tiene sitio de
          sobra— y de paso llena el flanco izquierdo, que es donde el ojo
          empieza a leer. En el teléfono se esconde, por lo mismo que se
          escondía la fila: ahí el navegador ya dice «sailab.com.mx» dos
          centímetros más arriba.
        */}
        <div className="sai-barra-marca" aria-hidden>
          <Wordmark size={16} />
        </div>

        {/* ── Qué estoy estudiando ─────────────────────────────────────── */}
        <div className="sai-barra-tramo">
          <div className="sai-eyebrow">materia</div>
          <div className="sai-barra-valor" style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span
              className="sai-barra-ancha"
              style={{
                fontSize: "var(--sai-tipo-cuerpo)",
                color: "var(--sai-color-tinta)",
                whiteSpace: "nowrap",
              }}
            >
              {activa?.label ?? materia}
            </span>
            {/* El conmutador va aquí y no en la columna porque cambiar de
                materia era literalmente inalcanzable en el teléfono: la
                columna entera se apilaba fuera de vista. */}
            <div role="group" aria-label="Cambiar de materia" className="sai-barra-switch">
              {materias.map((m) => {
                const puesta = m.id === materia;
                return (
                  <button
                    key={m.id}
                    type="button"
                    className="sai-tocable"
                    aria-pressed={puesta}
                    onClick={() => onMateria(m.id)}
                    title={`${m.label} · ${m.meta}`}
                    data-puesta={puesta ? "si" : undefined}
                  >
                    {/* La etiqueta corta: el nombre completo ya está al lado,
                        y repetirlo dos veces en la misma fila no informa. */}
                    {m.label.split("·")[0].trim()}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Cuántos temas ────────────────────────────────────────────── */}
        <div className="sai-barra-tramo sai-barra-opcional">
          <div className="sai-eyebrow">temas</div>
          <div
            className="sai-barra-valor"
            style={{
              fontSize: "var(--sai-tipo-cuerpo)",
              color: "var(--sai-color-tinta)",
              fontVariantNumeric: "tabular-nums",
              whiteSpace: "nowrap",
            }}
          >
            {temas} en el temario
          </div>
        </div>

        {/* ── Cuánto falta ─────────────────────────────────────────────── */}
        <div className="sai-barra-tramo">
          <div className="sai-eyebrow">faltan</div>
          <div
            className="sai-barra-valor"
            style={{
              fontSize: "var(--sai-tipo-cuerpo)",
              color: "var(--sai-color-tinta)",
              fontVariantNumeric: "tabular-nums",
              whiteSpace: "nowrap",
            }}
          >
            {/* El hueco es la misma cuenta en ceros y sin visibilidad: mide
                exactamente lo que va a medir, así que al montar no salta. */}
            <span style={{ visibility: r ? undefined : "hidden" }}>
              {r?.pasado ? (
                "el parcial ya pasó"
              ) : (
                <>
                  {tramos.fuerte}
                  {/* El tramo fino solo en escritorio. En un teléfono la barra
                      necesitaba 571 px para caber en 390 y se desbordaba de
                      lado; a un vistazo lo que decide son los DÍAS que quedan,
                      no las horas dentro del día. La cifra fuerte no se esconde
                      nunca: es la respuesta. */}
                  <span className="sai-barra-ancha"> · {tramos.fino}</span>
                </>
              )}
            </span>
          </div>
        </div>

        {/* ── El juego del día ─────────────────────────────────────────
            Aquí y no solo en la ruleta de modos. Para entrar al Farmadle
            había que hacer cuatro toques —Práctica, girar la ruleta, la
            ficha, «Empezar»— y es lo único de la app que se abre TODOS los
            días y se acaba en dos minutos. Un juego diario detrás de cuatro
            toques se juega una semana y se abandona.

            Va en la barra porque la barra está en todas las pantallas: se
            entra desde donde estés, sin perder lo que estabas haciendo. */}
        {onFarmadle && (
          <div className="sai-barra-tramo sai-barra-juego" style={{ marginLeft: "auto" }}>
            <div className="sai-eyebrow">juego del día</div>
            <div className="sai-barra-valor">
              <button type="button" className="sai-barra-boton sai-tocable" onClick={onFarmadle}>
                Farmadle
              </button>
            </div>
          </div>
        )}

        {/* ── El pomodoro ──────────────────────────────────────────────── */}
        <div className="sai-barra-tramo" style={onFarmadle ? undefined : { marginLeft: "auto" }}>
          <Pomodoro />
        </div>
      </div>
    </div>
  );
}
