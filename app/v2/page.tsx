"use client";

import { useState } from "react";
import { Boton } from "@/components/ui/boton";
import { Distintivo } from "@/components/ui/distintivo";
import { Temario, type DestinoPractica } from "@/components/app/temario";
import { useModo } from "@/components/app/shell";
import type { Materia } from "@/lib/temario";

/**
 * Banco de pruebas de la migración: aquí se monta la pantalla nueva para
 * compararla contra `s-temario` de `/app`, que sigue siendo la que se vende.
 * El cambio de materia y de modo lo hará el Shell cuando la práctica esté
 * migrada; por ahora vive aquí para poder mirar las dos variantes.
 */
export default function Vista() {
  const { modo, setModo } = useModo();
  const [materia, setMateria] = useState<Materia>("teoria");
  const [destino, setDestino] = useState<DestinoPractica | null>(null);

  return (
    <main className="min-h-screen bg-superficie">
      <div className="mx-auto max-w-columna px-5 py-8">
        <header className="mb-8 flex flex-wrap items-center gap-3">
          <Boton
            variante={materia === "teoria" ? "sobrio" : "fantasma"}
            onClick={() => { setMateria("teoria"); setDestino(null); }}
          >
            Teoría
          </Boton>
          <Boton
            variante={materia === "lab" ? "sobrio" : "fantasma"}
            onClick={() => { setMateria("lab"); setDestino(null); }}
          >
            Lab
          </Boton>
          <Boton
            className="ml-auto"
            variante="sobrio"
            onClick={() => setModo(modo === "claro" ? "nocturno" : "claro")}
          >
            {modo === "claro" ? "Nocturno" : "Claro"}
          </Boton>
          <Boton
            variante="fantasma"
            onClick={() => { window.location.href = "/auth/salir"; }}
          >
            Salir
          </Boton>
        </header>

        <Temario materia={materia} onPracticar={setDestino} />

        {/* La práctica todavía no está migrada: se muestra qué se pediría. */}
        {destino && (
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Distintivo tono="info">{destino.temas.join(" · ")}</Distintivo>
            <Distintivo>
              {destino.disponibles == null
                ? "sin consultar"
                : `${destino.disponibles} disponibles`}
            </Distintivo>
            <span className="text-cuerpo-s text-apagado">
              La pantalla de práctica aún no se migra.
            </span>
          </div>
        )}
      </div>
    </main>
  );
}
