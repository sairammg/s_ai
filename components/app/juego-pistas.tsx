"use client";

import * as React from "react";
import { Button } from "@/components/sai";
import { normalizar, sugerenciasDe } from "@/lib/practica";
import { Sugerencias } from "@/components/app/sugerencias";

/**
 * ══════════════════════════════════════════════════════════════════════════
 * EL JUEGO DE PISTAS
 * ══════════════════════════════════════════════════════════════════════════
 *
 * El cuerpo que comparten el Farmadle y el Caso del día: se abre una pista, el
 * alumno escribe, y si no atina se abre la siguiente.
 *
 * Vive aparte porque son el MISMO juego con otra respuesta —uno pide un
 * fármaco y el otro un diagnóstico— y copiarlo habría bastado hoy para
 * romperse en tres semanas: el siguiente ajuste entra en uno y no en el otro.
 * Ya pasó con Práctica y Opción múltiple.
 *
 * ── Las pistas se APILAN, no se sustituyen ────────────────────────────────
 *
 * Cada una se queda debajo de la anterior. Esto se resuelve juntando datos:
 * quitar la primera al abrir la segunda obligaría a acordarse de para qué lo
 * tomaba el paciente mientras se lee el mecanismo.
 *
 * ── Fallar ABRE pista, no castiga ─────────────────────────────────────────
 *
 * Es lo que hace que valga la pena arriesgarse pronto. Si fallar solo restara,
 * lo racional sería esperar a tenerlas todas y contestar sobre seguro — y eso
 * ya es Práctica. Aquí la apuesta es «¿le entro con dos?».
 */

export type Resultado = { acerto: boolean; pistasUsadas: number };

/** ¿La respuesta escrita coincide con alguna forma válida? */
export function coincide(valor: string, formas: string[]): boolean {
  const n = normalizar(valor);
  if (n.length < 3) return false;
  return formas.some((f) => {
    const nf = normalizar(f);
    if (!nf) return false;
    if (nf === n) return true;
    // Misma tolerancia que Práctica: «colchic» vale por «colchicina». Cinco
    // letras de piso para que «a» no valga por «amoxicilina».
    return nf.length >= 5 && n.length >= 5 && (nf.startsWith(n) || n.startsWith(nf));
  });
}

export function JuegoPistas({
  titulo,
  entrada,
  rotulo,
  pistas,
  formas,
  pregunta,
  marcador,
  candidatos,
  resuelto,
  onResolver,
  onSalir,
  children,
}: {
  /** El nombre del juego. Sin él se entra a una pantalla sin identidad. */
  titulo: string;
  /** Una línea diciendo cómo se juega. */
  entrada: string;
  /** La línea chica sobre las pistas: el tema, el escenario. */
  rotulo: React.ReactNode;
  pistas: string[];
  /** Todas las formas válidas de escribir la respuesta. */
  formas: string[];
  pregunta: string;
  marcador: string;
  /**
   * De dónde salen las sugerencias al escribir. Vacío o sin pasar = sin
   * desplegable: el Caso del día no tiene lista de enfermedades hasta que el
   * banco se llene, y ofrecer un desplegable vacío es peor que no ofrecerlo.
   */
  candidatos?: string[];
  /** Cuando ya se resolvió, quien lo usa manda lo que va después. */
  resuelto: boolean;
  onResolver: (r: Resultado) => void;
  onSalir: () => void;
  children?: React.ReactNode;
}) {
  const [abiertas, setAbiertas] = React.useState(1);
  const [fallos, setFallos] = React.useState<string[]>([]);
  const [valor, setValor] = React.useState("");
  const [aviso, setAviso] = React.useState<string | null>(null);
  const [abierto, setAbierto] = React.useState(false);
  const campo = React.useRef<HTMLInputElement>(null);

  const quedan = pistas.length - abiertas;

  // Se recalcula solo al cambiar lo escrito, no en cada render.
  const opciones = React.useMemo(
    () => (abierto && candidatos?.length ? sugerenciasDe(valor, candidatos) : []),
    [abierto, valor, candidatos]
  );

  function comprobar() {
    const v = valor.trim();
    if (v.length < 3) { setAviso("Escribe una respuesta."); return; }

    if (coincide(v, formas)) {
      setValor("");
      setAviso(null);
      setAbierto(false);
      onResolver({ acerto: true, pistasUsadas: abiertas });
      return;
    }

    setFallos([...fallos, v]);
    setValor("");
    setAbierto(false);

    if (abiertas < pistas.length) {
      setAbiertas(abiertas + 1);
      setAviso("Esa no. Va otra pista.");
    } else {
      // Se acabaron las pistas: se revela. El juego no termina en el fallo,
      // termina en saber cuál era.
      setAviso(null);
      onResolver({ acerto: false, pistasUsadas: abiertas });
    }
  }

  return (
    <div className="sai-dx">

      {/*
        LA CABECERA FALTABA Y SE NOTABA.

        Se entraba directo a «otro fármaco · quedan 5 pistas», sin nada que
        dijera qué es esta pantalla ni cómo se juega. En el temario o en
        flashcards el contexto viene de dónde tocaste; aquí llegas desde una
        ruleta de modos y la pantalla tiene que presentarse sola.
      */}
      <header className="sai-dx-cabecera">
        <div className="sai-eyebrow">{titulo}</div>
        {/* `h1.h-xl`, el título de pantalla de toda la app. Tenía clase propia a
            34 px y peso 500, que es justo lo que la regla 11 quitó. */}
        <h1 className="h-xl">{pregunta}</h1>
        <p className="sai-dx-entrada">{entrada}</p>
      </header>

      {/* La línea mide PISTAS GASTADAS, que es lo que se está jugando. */}
      <div
        className="sai-dx-avance"
        role="progressbar"
        aria-valuenow={abiertas}
        aria-valuemin={1}
        aria-valuemax={pistas.length}
        aria-label={`Pista ${abiertas} de ${pistas.length}`}
      >
        {/* El único valor dinámico, y como variable CSS: la hoja lo convierte en
            ancho. Nunca `style={{ width }}` (regla 1). */}
        <span style={{ "--sai-avance": (abiertas / pistas.length) * 100 } as React.CSSProperties} />
      </div>

      <div className="sai-dx-cuerpo">
        <p className="sai-dx-tema">
          {rotulo}
          {!resuelto && (
            <span className="sai-dx-quedan">
              {" · "}
              {quedan > 0 ? `quedan ${quedan} ${quedan === 1 ? "pista" : "pistas"}` : "última pista"}
            </span>
          )}
        </p>

        <ol className="sai-dx-pistas">
          {pistas.slice(0, abiertas).map((p, i) => (
            <li key={i} className="sai-dx-pista" aria-live={i === abiertas - 1 ? "polite" : undefined}>
              <span className="sai-dx-num" aria-hidden>{i + 1}</span>
              <span>{p}</span>
            </li>
          ))}
        </ol>

        {!resuelto && (
          <>
            {/* El desplegable va DENTRO de un contenedor relativo: se
                posiciona absoluto respecto al campo, y sin esto se cuelga del
                primer ancestro posicionado, que es la pantalla entera. */}
            <div className="sai-dx-campo">
              <input
                ref={campo}
                className="field"
                value={valor}
                placeholder={marcador}
                autoComplete="off"
                onChange={(e) => { setValor(e.target.value); setAviso(null); setAbierto(true); }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") { e.preventDefault(); comprobar(); }
                  else if (e.key === "Escape") setAbierto(false);
                }}
              />
              {abierto && opciones.length > 0 && (
                <Sugerencias
                  opciones={opciones}
                  onElegir={(n) => {
                    // Se rellena y se cierra, pero NO se comprueba solo: en
                    // Práctica elegir una sugerencia era la respuesta, aquí
                    // fallar cuesta una pista. Que el dedo decida cuándo.
                    setValor(n);
                    setAbierto(false);
                    campo.current?.focus();
                  }}
                />
              )}
            </div>
            {fallos.length > 0 && (
              <ul className="sai-dx-fallos" aria-label="Lo que ya probaste">
                {fallos.map((f, i) => <li key={i}>{f}</li>)}
              </ul>
            )}
            <div className="sai-dx-acciones">
              {/* `btn btn-dark`, la única acción primaria de la pantalla. Era un
                  `BotonVivo`, que la regla 11 reserva al muro, la bienvenida y el
                  arranque. */}
              <button type="button" className="btn btn-dark" onClick={comprobar} disabled={valor.trim().length < 3}>Comprobar</button>
              <Button variant="texto" className="sai-boton-quieto" onClick={onSalir}>Salir</Button>
            </div>
            {aviso && <p className="sai-dx-aviso" role="status">{aviso}</p>}
          </>
        )}

        {resuelto && children}
      </div>
    </div>
  );
}

/**
 * La hoja del juego. Vive aquí y no en cada juego: son el mismo cuerpo, y dos
 * copias de una hoja se separan en cuanto alguien ajusta una.
 *
 * Sin comillas invertidas: esto es una plantilla literal y una comilla
 * invertida la cerraría a media hoja. La convención son las angulares.
 */
