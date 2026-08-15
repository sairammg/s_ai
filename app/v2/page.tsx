"use client";

import { useEffect, useState } from "react";
import { Boton } from "@/components/ui/boton";
import { Rotulo } from "@/components/ui/rotulo";
import { TarjetaTema, type Tema } from "@/components/ui/tarjeta-tema";
import { Menisco, NIVELES } from "@/components/ui/menisco";

const TEMAS_1P: Tema[] = [
  { nombre: "Generalidades y farmacocinética", sub: "Concepto, absorción, distribución, metabolismo, vías, RAM", pct: null },
  { nombre: "Sistema autónomo", sub: "Simpático/parasimpático, miméticos y líticos", pct: null },
  { nombre: "Sistema nervioso central", sub: "Anticonvulsivantes, anestésicos, antidepresivos", pct: null },
  { nombre: "Dolor e inflamación", sub: "AINEs y gota, opioides, antihistamínicos", pct: null },
  { nombre: "Diuréticos", sub: "Anhidrasa carbónica, osmóticos, tiazidas, de asa", pct: null },
];

export default function Vista() {
  const [modo, setModo] = useState<"claro" | "nocturno">("claro");

  useEffect(() => {
    if (modo === "nocturno") document.documentElement.setAttribute("data-modo", "nocturno");
    else document.documentElement.removeAttribute("data-modo");
  }, [modo]);

  return (
    <main className="min-h-screen bg-superficie">
      <div className="mx-auto max-w-columna px-5 py-8">
        <header className="mb-8 flex items-center justify-between gap-4">
          <Rotulo>teoría · farmacología</Rotulo>
          <Boton
            variante="sobrio"
            onClick={() => setModo(modo === "claro" ? "nocturno" : "claro")}
          >
            {modo === "claro" ? "Nocturno" : "Claro"}
          </Boton>
        </header>

        <h1 className="text-display-m font-display text-tinta">Temario por parcial</h1>
        <p className="mt-4 max-w-medida text-cuerpo-l text-apagado">
          Toca un tema para practicar sus preguntas de concepto. Tu nivel sube
          conforme resuelves, y baja si un error vuelve a aparecer.
        </p>

        <div className="mt-7 flex flex-wrap items-end gap-4 border-b border-filo-fila pb-6">
          {NIVELES.map((n) => (
            <span key={n} className="flex flex-col items-center gap-2">
              <Menisco nivel={n} className="h-8 w-8 text-lavanda-600" />
              <span className="sai-num text-cuerpo-s font-dato text-apagado-claro">{n}</span>
            </span>
          ))}
          <p className="ml-auto max-w-medida self-center text-cuerpo-s text-apagado">
            Seis niveles, no un porcentaje suelto.
          </p>
        </div>

        <h2 className="mb-4 mt-8 text-cuerpo-s font-titulo uppercase tracking-[.11em] text-apagado-claro">
          1<sup>er</sup> parcial
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TEMAS_1P.map((t) => (
            <TarjetaTema key={t.nombre} tema={t} />
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Boton>Practicar ahora</Boton>
          <Boton variante="sobrio">Ver mis flashcards</Boton>
          <Boton variante="fantasma">Salir</Boton>
        </div>
      </div>
    </main>
  );
}
