"use client";

import * as React from "react";
import { Button } from "@/components/sai";
import { BotonVivo } from "@/components/app/boton-vivo";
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
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />

      {/*
        LA CABECERA FALTABA Y SE NOTABA.

        Se entraba directo a «otro fármaco · quedan 5 pistas», sin nada que
        dijera qué es esta pantalla ni cómo se juega. En el temario o en
        flashcards el contexto viene de dónde tocaste; aquí llegas desde una
        ruleta de modos y la pantalla tiene que presentarse sola.
      */}
      <header className="sai-dx-cabecera">
        <div className="sai-eyebrow">{titulo}</div>
        <h1 className="sai-dx-titulo">{pregunta}</h1>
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
        <span style={{ width: `${(abiertas / pistas.length) * 100}%` }} />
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
                className="sai-campo"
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
              <BotonVivo tono="tinta" onClick={comprobar} disabled={valor.trim().length < 3} texto="Comprobar" />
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
const HOJA = `
/* TODO EL JUEGO EN UNA COLUMNA.
   La línea de avance colgaba del contenedor a ancho completo —1391 px— y el
   contenido iba a 575 centrados: 408 px de desfase entre una cosa y la otra.
   La línea parecía del armazón, no del juego. Ahora comparten columna y la
   línea mide justo lo que mide lo que está midiendo. */
.sai-dx {
  position: relative;
  max-width: var(--sai-tipo-medida);
  margin-inline: auto;
}

.sai-dx-cabecera { margin-bottom: var(--sai-espacio-5); }
.sai-dx-titulo {
  margin: var(--sai-espacio-2) 0 0;
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-display-m);
  font-weight: 500;
  line-height: .95;
  letter-spacing: -.03em;
  color: var(--sai-color-tinta);
}
.sai-dx .sai-dx-entrada {
  max-width: none;
  margin: var(--sai-espacio-3) 0 0;
  font-size: var(--sai-tipo-cuerpo);
  line-height: var(--sai-tipo-cuerpo-interlinea);
  color: var(--sai-color-apagado);
}

/* La misma línea de 2 px que Práctica y Flashcards. Aquí mide PISTAS
   GASTADAS, que es lo que se está jugando: llena del todo significa «ya no
   queda nada por abrir». */
.sai-dx-avance {
  height: 2px;
  border-radius: 999px;
  background: var(--sai-color-filo);
  overflow: hidden;
  margin-bottom: var(--sai-espacio-6);
}
.sai-dx-avance > span {
  display: block;
  height: 100%;
  background: var(--sai-color-tinta);
  transition: width var(--sai-tiempo-profundidad) var(--sai-curva);
}

.sai-dx-cuerpo { /* la columna la pone «.sai-dx»; esto solo agrupa */ }
.sai-dx .sai-dx-cuerpo p { max-width: none; }

.sai-dx-tema {
  margin: 0 0 var(--sai-espacio-4);
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado);
}
.sai-dx-quedan { color: var(--sai-color-apagado-claro); }

/* ── Las pistas ─────────────────────────────────────────────────────────── */
.sai-dx-pistas { margin: 0; padding: 0; list-style: none; display: grid; gap: var(--sai-espacio-3); }
.sai-dx-pista {
  display: grid;
  grid-template-columns: var(--sai-espacio-4) minmax(0, 1fr);
  gap: var(--sai-espacio-3);
  align-items: baseline;
  font-size: var(--sai-tipo-cuerpo-l);
  line-height: var(--sai-tipo-cuerpo-l-interlinea);
  color: var(--sai-color-tinta);
}
/* La que acaba de abrirse entra; las de arriba no se mueven. Ver una pista
   aparecer debajo es lo que hace que se lea como información nueva y no como
   una pantalla distinta. */
@media (prefers-reduced-motion: no-preference) {
  .sai-dx-pista:last-child { animation: sai-dx-entra var(--sai-tiempo-entrada) var(--sai-curva) both; }
}
@keyframes sai-dx-entra {
  from { opacity: 0; transform: translateY(6px) }
  to   { opacity: 1; transform: none }
}
.sai-dx-num {
  font-size: var(--sai-tipo-cuerpo-s);
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-apagado-claro);
}

.sai-dx-campo { position: relative; }

/* El campo, separado de la última pista. Pegado, el ojo lo lee como parte del
   texto del caso en vez de como el sitio donde se contesta. */
.sai-dx .sai-dx-campo { margin-top: var(--sai-espacio-5); }

.sai-dx-pregunta {
  margin: var(--sai-espacio-6) 0 var(--sai-espacio-4);
  font-size: var(--sai-tipo-titulo);
  font-weight: var(--sai-tipo-peso-titulo);
  letter-spacing: var(--sai-tipo-interletra-titulo);
  line-height: var(--sai-tipo-titulo-interlinea);
  color: var(--sai-color-tinta);
}
.sai-dx-conteo { font-weight: 400; color: var(--sai-color-apagado); }

/* ── Lo que ya probaste ─────────────────────────────────────────────────── */
/* Tachado y no en rojo: fallar aquí ABRE una pista, no es un error que
   corregir. El terracota es color de estado en el acuse de respuesta y
   gastarlo aquí le quitaría significado allá. */
.sai-dx-fallos {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sai-espacio-2);
  margin: var(--sai-espacio-3) 0 0;
  padding: 0;
  list-style: none;
}
.sai-dx-fallos li {
  padding: 4px var(--sai-espacio-3);
  border-radius: 999px;
  background: var(--sai-color-papel);
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado);
  text-decoration: line-through;
}

/* ── Los botones y el aviso ──────────────────────────────────────────────
   ESTO ESTABA EN LA HOJA EQUIVOCADA, y es el fallo de haber partido el CSS por
   donde no era. Los pinta este componente, pero sus reglas se quedaron en
   «dxdle.tsx» — que además solo monta su hoja DESPUÉS de resolver. Resultado:
   durante toda la partida, en los dos juegos, «.sai-dx-acciones» no tenía ni
   display, ni gap, ni margen. Los botones salían pegados al campo, con cero
   píxeles entre uno y otro. Medido: hueco 0, margin-top 0.

   La regla que se saca de aquí: el CSS vive donde vive el JSX que lo usa. */
.sai-dx-acciones {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sai-espacio-3);
  margin-top: var(--sai-espacio-4);
}

.sai-dx-aviso {
  margin: var(--sai-espacio-3) 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado);
}

@media (max-width: 640px) {
  .sai-dx-avance { margin-bottom: 44px; }
}

@media (prefers-reduced-motion: reduce) {
  .sai-dx-pista:last-child { animation: none; }
  .sai-dx-avance > span { transition: none; }
}
`;
