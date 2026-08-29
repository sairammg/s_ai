"use client";

import * as React from "react";
import { Ruleta } from "@/components/app/ruleta";

/**
 * s-modos: por dónde se entra a practicar.
 *
 * Aquí vivía una explicación larga de los tintes de las cinco tarjetas y de
 * cómo quedaban sus radios concéntricos. Se fue con las tarjetas: la pantalla
 * es ahora la misma ruleta que el temario y Flashcards, y el color de fondo lo
 * pone el componente, no cada modo.
 */

export type Modo = "repaso" | "contrarreloj" | "farmadle" | "dxdle" | "escribir" | "opcion";

type Ficha = {
  id: Modo;
  nombre: string;
  que: string;
  /** Los que necesitan un tema mandan al temario en vez de abrirse. */
  pideTema?: boolean;
};

const FICHAS: Ficha[] = [
  { id: "repaso", nombre: "Repaso",
    que: "20 reactivos de todo el temario. Caen más los que peor dominas." },
  { id: "contrarreloj", nombre: "Contrarreloj",
    que: "Noventa segundos, los que puedas. Entrena recuperar rápido." },
  { id: "escribir", nombre: "Escribir el fármaco",
    que: "Una viñeta y lo sacas de la nada, sin opciones.", pideTema: true },
  { id: "opcion", nombre: "Opción múltiple",
    que: "Casos con cuatro opciones, como en el examen.", pideTema: true },
  { id: "farmadle", nombre: "Farmadle",
    que: "Adivina el fármaco del día por sus atributos." },
  { id: "dxdle", nombre: "Caso del día",
    que: "Pistas de una en una: primero el diagnóstico, después con qué se trata." },
];

export function Modos({ onElegir }: { onElegir: (m: Modo, pideTema: boolean) => void }) {
  return (
    <>
      <header style={{ marginBottom: 20 }}>
        <div className="sai-eyebrow">practicar</div>
        <h1
          style={{
            margin: "8px 0 0",
            fontFamily: "var(--sai-tipo-familia)",
            fontSize: "var(--sai-tipo-display-m)",
            fontWeight: "var(--sai-tipo-peso-display)" as unknown as number,
            letterSpacing: "var(--sai-tipo-interletra-display-m)",
            lineHeight: "var(--sai-tipo-display-m-interlinea)",
            color: "var(--sai-color-tinta)",
          }}
        >
          Cómo quieres practicar
        </h1>
        <p className="sai-medida" style={{ margin: "12px 0 0", fontSize: "var(--sai-tipo-cuerpo)", color: "var(--sai-color-apagado)" }}>
          Gira la rueda o arrastra para elegir. Cinco formas de resolver el
          mismo banco.
        </p>
      </header>

      {/*
        LA MISMA RULETA QUE EL TEMARIO Y FLASHCARDS.

        Eran cinco tarjetas en una rejilla de dos filas desiguales —dos arriba,
        tres abajo—, cada una con su insignia (R, 90, Rx, ABC, F) y su flecha
        diagonal en la esquina. Dos problemas: la rejilla desigual hacía que
        «Repaso» y «Contrarreloj» pesaran más que los otros tres sin que eso
        significara nada, y sobre todo, elegir aquí no se parecía a elegir en
        ninguna otra pantalla.

        Ahora es el mismo gesto en las tres. Y las tarjetas no llevan cifras
        porque un modo no tiene números que enseñar: lo que hay que saber es
        qué hace y si pide un tema, y eso son dos frases.
      */}
      <Ruleta
        opciones={FICHAS.map((f) => ({
          id: f.id,
          titulo: f.nombre,
          sub: f.que,
          // El rótulo dice lo único que cambia el flujo: si el modo abre solo o
          // manda antes a elegir tema. Antes era un «ELIGES EL TEMA» al pie de
          // dos de las cinco tarjetas, y la ausencia en las otras tres no se
          // leía como «esta no lo pide» sino como un hueco.
          rotulo: f.pideTema ? "eliges el tema" : "cruza el temario",
        }))}
        acciones={(o) => {
          const f = FICHAS.find((x) => x.id === o.id)!;
          return [
            {
              texto: f.pideTema ? "Elegir tema" : "Empezar",
              onClick: () => onElegir(f.id, !!f.pideTema),
            },
          ];
        }}
      />
    </>
  );
}
