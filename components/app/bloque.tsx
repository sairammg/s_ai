"use client";

import * as React from "react";
import { useModalAccesible } from "@/components/app/modal-accesible";
import { BLOQUES, bloque, sesionesDeBloque, type BloqueId } from "@/lib/temario";

/**
 * EL EXAMEN QUE SE PREPARA: primer, segundo o tercer parcial, o el final.
 *
 * Sairam, 11 de septiembre de 2026: «sepárame la app por parciales y por
 * final» y después «quiero que el alumno lo elija más fácil». La primera
 * versión eran cuatro botones chicos en el riel; esto es una PREGUNTA con
 * tarjetas grandes —nombre, fecha del examen y cuántos temas trae—, que se
 * abre sola la primera vez y después desde un botón del riel que dice qué
 * examen está puesto. Elegir es un toque sobre una tarjeta del tamaño de la
 * palma, no acertarle a «2P» en una columna de 264 px.
 */

/** El botón del riel (y del menú «Más»): dice qué examen está puesto y abre la pregunta. */
export function BotonBloque({ bloque: actual, onAbrir }: { bloque: BloqueId; onAbrir: () => void }) {
  const b = bloque(actual);
  return (
    <button
      type="button"
      className="workspace sai-bloque-boton"
      aria-label={`Examen que preparas: ${b.nombre}, ${fechaCorta(b.examen)}. Cambiar`}
      onClick={onAbrir}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18" />
      </svg>
      <span className="sai-bloque-boton-txt">
        <span className="sai-bloque-boton-k">Examen</span>
        <span>{b.nombre} · {fechaCorta(b.examen)}</span>
      </span>
      <svg className="chev" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>
  );
}

/**
 * La pregunta: cuatro tarjetas, una por examen. Con `primeraVez` no hay
 * botón de cerrar —hay que contestar— y el texto lo dice; después se puede
 * cerrar sin cambiar nada.
 */
export function ElegirBloque({
  abierto,
  bloque: actual,
  primeraVez = false,
  onElegir,
  onCerrar,
}: {
  abierto: boolean;
  bloque: BloqueId;
  primeraVez?: boolean;
  onElegir: (b: BloqueId) => void;
  onCerrar: () => void;
}) {
  const caja = React.useRef<HTMLDivElement>(null);
  useModalAccesible(caja, primeraVez ? () => {} : onCerrar, abierto);
  if (!abierto) return null;

  return (
    <div className="sai-cambio sai-bloque-pregunta" role="dialog" aria-modal="true" aria-labelledby="bloque-titulo" ref={caja}>
      <div className="sai-cambio-tapa" onClick={primeraVez ? undefined : onCerrar} />
      <div className="sai-cambio-caja sai-bloque-caja">
        <p className="sai-eyebrow casos-rotulo">{primeraVez ? "Antes de empezar" : "Cambiar de examen"}</p>
        <h2 className="h-lg" id="bloque-titulo">¿Qué examen preparas?</h2>
        <p className="sai-cambio-texto">
          La app se acomoda a ese examen: los temas de la rueda, el diagnóstico, el repaso, el plan y la cuenta regresiva.
          Lo cambias cuando quieras desde el menú.
        </p>

        <div className="sai-bloque-tarjetas">
          {BLOQUES.map((b) => {
            const { listas, proximamente } = sesionesDeBloque(b.id);
            const puesto = b.id === actual;
            return (
              <button
                type="button"
                key={b.id}
                className="game-card sai-bloque-tarjeta"
                aria-pressed={puesto}
                onClick={() => onElegir(b.id)}
              >
                <span className="ic sai-bloque-num" aria-hidden>{b.corto}</span>
                <div>
                  <span className="h-sm">{b.nombre}</span>
                  <p>
                    {b.id === "final" ? "Todo el semestre" : `Examen el ${fechaLarga(b.examen)}`}
                    {" · "}{listas.length} {listas.length === 1 ? "tema" : "temas"}
                    {proximamente.length > 0 && `, ${proximamente.length} por llegar`}
                  </p>
                  {puesto && <span className="pill ok modo-pista">el que tienes puesto</span>}
                </div>
              </button>
            );
          })}
        </div>

        {!primeraVez && (
          <div className="sai-cambio-botones">
            <button type="button" className="btn btn-line" onClick={onCerrar}>Dejarlo como está</button>
          </div>
        )}
      </div>
    </div>
  );
}

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** «vie 11 sep», en español y sin depender del idioma del navegador. */
export function fechaCorta(clave: string): string {
  const [a, m, d] = clave.split("-").map(Number);
  const f = new Date(a, m - 1, d);
  return `${DIAS[f.getDay()].slice(0, 3)} ${d} ${MESES[m - 1].slice(0, 3)}`;
}

/** «viernes 11 de septiembre». */
export function fechaLarga(clave: string): string {
  const [a, m, d] = clave.split("-").map(Number);
  const f = new Date(a, m - 1, d);
  return `${DIAS[f.getDay()]} ${d} de ${MESES[m - 1]}`;
}
