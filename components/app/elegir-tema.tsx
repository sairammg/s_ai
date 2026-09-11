"use client";

import * as React from "react";
import { Button } from "@/components/sai";
import { Ruleta, type OpcionRuleta } from "@/components/app/ruleta";
import { TEMARIO, PARCIALES, sesionesDeBloque, filtroDeBloque, bloque as datosBloque, type Materia, type Topico, type BloqueId } from "@/lib/temario";
import { dominio, leerProgreso } from "@/lib/progreso";

/**
 * ══════════════════════════════════════════════════════════════════════════
 * ELEGIR EL TEMA, EN LA MISMA PANTALLA
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Dos de los cuatro modos de Casos —«Escribir el fármaco» y «Opción
 * múltiple»— piden un tema antes de empezar. Hasta ahora eso mandaba el foco
 * AL BUSCADOR DE LA BARRA, arriba del todo.
 *
 * En una laptop se nota poco. Sairam lo probó en su teléfono: «le pico a
 * casos, y le pico a repasos, contrarreloj, escribir el farmaco, opcion
 * multiple y sigue dirigiendose en buscar un tema». Tocas una tarjeta del
 * tamaño de la palma y acabas en una barra de tres milímetros en el borde
 * superior, con el teclado tapando media pantalla y sin nada que explique por
 * qué te movieron de sitio.
 *
 * Aquí el tema se elige DONDE ESTABAN LAS TARJETAS, sin teclado y sin
 * moverse.
 *
 * ── POR QUÉ LA RULETA Y NO UNA LISTA ──────────────────────────────────────
 *
 * `ruleta.tsx` ya existía y estaba prácticamente huérfana: solo la montaba
 * `flashcards.tsx`, que es la pantalla que dejó de ser alcanzable. Y está
 * hecha justo para esto — se arrastra con el dedo y en el teléfono se reparte
 * en tres momentos, «girar, confirmar, empezar», cada uno con la pantalla
 * entera. Ese reparto salió de una captura de Sairam quejándose de que la
 * rueda, la tarjeta y los botones juntos no cabían.
 *
 * Escribir una lista nueva habría sido escribir peor lo que ya estaba
 * resuelto.
 *
 * ── EL TÓPICO, NO EL TEMA SUELTO ──────────────────────────────────────────
 *
 * Lo que se elige es un TÓPICO del temario —«Sangre y hemostasia»—, que
 * agrupa varios temas del banco. Es la misma unidad que enseña Progreso y con
 * la que se mide el dominio, así que elegir aquí y mirar el avance allá
 * hablan de lo mismo. El buscador de la barra sigue existiendo para quien
 * quiera un tema suelto por su nombre.
 */
export function ElegirTema({
  materia,
  bloque,
  modo,
  onElegir,
  onVolver,
}: {
  materia: Materia;
  /** El parcial —o el final— que se prepara: recorta el temario a sus sesiones. */
  bloque: BloqueId;
  /** Para rotular: «Escribir el fármaco» u «Opción múltiple». */
  modo: string;
  onElegir: (t: Topico & { conceptos?: string[] }) => void;
  onVolver: () => void;
}) {
  /*
   * LO QUE SE ELIGE ES UNA SESIÓN DEL CRONOGRAMA, del bloque en curso.
   *
   * Antes eran los dieciocho tópicos del temario de la materia, todos a la
   * vez. Desde el 11 de septiembre de 2026 la rueda enseña las sesiones del
   * parcial elegido en el riel —«Antihipertensivos», «AINE y gota»—, cada
   * una atada a su tema del banco y a sus conceptos, y aparte la lista de
   * las que todavía no tienen contenido. En Lab, que no tiene sesiones, son
   * los tópicos del parcial. En el final, todo.
   */
  const { listas, proximamente } = React.useMemo(() => {
    if (materia === "lab") {
      const { temas } = filtroDeBloque(bloque, materia);
      return { listas: TEMARIO.lab.topicos.filter((t) => t.temas.some((x) => temas.has(x))) as (Topico & { conceptos?: string[] })[], proximamente: [] };
    }
    return sesionesDeBloque(bloque);
  }, [materia, bloque]);
  const topicos = listas;

  /* `leerProgreso()` y no una prop: no es estado de React sino la copia en
     memoria que mantiene `lib/progreso`, y así lo lee el resto de la app.
     Pasarlo por prop obligaría a `aplicacion.tsx` a guardarlo en un `useState`
     que hoy no tiene, solo para esta pantalla. */
  const progreso = leerProgreso();
  const porId = React.useMemo(
    () => new Map(topicos.map((t) => [t.titulo, t])),
    [topicos],
  );

  const opciones: OpcionRuleta[] = topicos.map((t) => ({
    id: t.titulo,
    titulo: t.titulo,
    sub: t.sub,
    /* Sin `<sup>`, al revés que Flashcards. Medido en la rueda: el volado
       hereda los 12.5 px del rótulo en vez de encogerse, y con `vertical-align:
       super` acaba sobresaliendo ONCE píxeles por encima de una línea de 14 —
       se lee «er» flotando sobre «1 parcial». Encogerlo lo dejaría por debajo
       de los 12 px que prohíbe la regla 4, así que se va el volado y no el
       tamaño. «1er parcial» se escribe así en español sin superíndice. */
    rotulo: `${PARCIALES[t.parcial].numero}${PARCIALES[t.parcial].ordinal} parcial`,
  }));
  const nombreBloque = datosBloque(bloque).nombre;

  return (
    <>
      {/* La misma cabecera que Modos, la pantalla de la que se viene:
          `view-head` con `h-lg`. `TituloSeccion` montaba un `h1.sai-display`
          a 34 px, y al volver atrás el título cambiaba de tamaño y de peso
          entre dos pantallas que son el mismo paso. */}
      <div className="view-head">
        <p className="sai-eyebrow casos-rotulo">{modo}</p>
        <h2 className="h-lg">¿De qué tema?</h2>
        <p>
          {nombreBloque}: {topicos.length} {topicos.length === 1 ? "tema" : "temas"} con contenido.
          Arrastra para elegir; si prefieres buscarlo por nombre, el buscador
          de arriba sigue ahí. Cambias de parcial en el menú de la izquierda.
        </p>
      </div>

      <Ruleta
        opciones={opciones}
        cifras={(o) => {
          const t = porId.get(o.id);
          if (!t) return [];
          /* Un solo número, y es el que decide: cuánto domina ESTE tópico.
             Cuántos casos tiene no se enseña aquí a propósito — la pantalla
             de práctica los cuenta al abrir, y adelantarlo obligaría a cargar
             el banco entero solo para pintar la rueda. */
          /* `dominio` devuelve null cuando el tópico no tiene ni un intento,
             y eso NO es un cero: cero es «lo intenté y no me salió». Se dice
             con palabras, que es lo que hace el resto de la app. */
          const d = dominio(progreso, t.temas);
          return d === null
            ? [{ num: "—", pie: "sin practicar" }]
            : [{ num: Math.round(d), uni: "%", pie: "de dominio" }];
        }}
        acciones={(o) => {
          const t = porId.get(o.id);
          return t ? [{ texto: "Practicar este tema", onClick: () => onElegir(t) }] : [];
        }}
      />

      {/* LO QUE VIENE. Las sesiones del cronograma que el banco todavía no
          cubre, con nombre y apellido: es más honesto que dejar que el alumno
          busque «cáusticos» y no encuentre nada. */}
      {proximamente.length > 0 && (
        <div className="card card-p22 card-sep sai-proximamente">
          <span className="h-sm">Próximamente en este bloque</span>
          <p className="sai-proximamente-nota">Temas del cronograma que todavía no tienen reactivos en el banco.</p>
          <ul className="sai-proximamente-lista">
            {proximamente.map((s) => (
              <li key={s.titulo}>
                <span className="pill">próximamente</span>
                <span>{s.titulo}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* La salida. Sin esto el único camino de vuelta es tocar «Casos» en la
          navegación, que es el mismo callejón que ya se arregló una vez en los
          modos: una pantalla sin puerta de atrás se siente rota aunque no lo
          esté. */}
      <div className="case-foot">
        <Button variant="texto" className="sai-boton-quieto" onClick={onVolver}>
          Volver a los modos
        </Button>
      </div>
    </>
  );
}
