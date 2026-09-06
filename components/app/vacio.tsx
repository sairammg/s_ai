"use client";

import * as React from "react";
import { comprobarRespuesta } from "@/components/app/fallo";

/**
 * EL ESTADO VACÍO · portado de `docs/diseno/prototipos/sai-lab-pantallas.html`.
 *
 * Lo enseñan Progreso y Diagnóstico mientras no hay con qué medir. El catálogo
 * lo dibuja con una lista de tres pasos —uno «Listo» y dos «Pendiente»—, y esos
 * tres SÍ se pueden saber de verdad:
 *
 *   · el primer caso resuelto, de los intentos que ya guarda la app;
 *   · la primera sesión completa, que son cinco o más;
 *   · la primera duda al tutor, que sale de `/api/hilos`.
 *
 * El del catálogo tiene el primero marcado como listo de adorno. Aquí se marca
 * el que de verdad esté hecho, que es lo único que hace útil una lista así: si
 * los tres se pintan iguales pase lo que pase, no es una lista, es un dibujo.
 */
export function Vacio({
  titulo,
  entrada,
  intentos,
  onEmpezar,
}: {
  titulo: string;
  entrada: string;
  /** Cuántas respuestas lleva el alumno en total. */
  intentos: number;
  onEmpezar: () => void;
}) {
  const [hilos, setHilos] = React.useState<number | null>(null);

  React.useEffect(() => {
    let vivo = true;
    fetch("/api/hilos")
      .then(comprobarRespuesta)
      .then((r) => r.json())
      .then((d) => { if (vivo) setHilos(Array.isArray(d?.hilos) ? d.hilos.length : 0); })
      /* Si no se puede saber, el paso se queda sin marcar en vez de mentir en
         cualquiera de las dos direcciones. */
      .catch(() => { if (vivo) setHilos(null); });
    return () => { vivo = false; };
  }, []);

  const pasos = [
    {
      nombre: "Tu primer caso",
      que: "Uno solo basta para que esta pantalla empiece a decir algo.",
      hecho: intentos > 0,
    },
    {
      nombre: "Una sesión completa",
      que: "Cinco casos seguidos del tema que salga más flojo.",
      hecho: intentos >= 5,
    },
    {
      nombre: "Tu primera duda al tutor",
      que: "Pregúntale lo que no te cuadró de la sesión.",
      hecho: hilos != null && hilos > 0,
    },
  ];

  return (
    <div className="empty">
      <span className="orb" aria-hidden />
      <h1 className="h-xl">{titulo}</h1>
      <p className="mute">{entrada}</p>
      <button type="button" className="btn btn-dark" onClick={onEmpezar}>
        Empezar una sesión
      </button>

      <div className="card empty-pasos">
        {pasos.map((p) => (
          <div className="list-row" key={p.nombre}>
            <span className={`dot${p.hecho ? "" : " off"}`} aria-hidden />
            <div className="b">
              <span className="h-sm">{p.nombre}</span>
              <p>{p.que}</p>
            </div>
            <span className={`pill${p.hecho ? " ok" : ""}`}>
              {p.hecho ? "Listo" : "Pendiente"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
