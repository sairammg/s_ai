"use client";

import * as React from "react";
import { leerProgreso, cargarProgreso, AVISO_PROGRESO, type Progreso as Registro } from "@/lib/progreso";

/**
 * LO FALLADO · portado de `docs/diseno/prototipos/sai-lab-app-chat.html`.
 *
 * ── LA DIFERENCIA CON EL PROTOTIPO, Y NO ES UN ATAJO ──────────────────────
 *
 * El prototipo enseña CASOS SUELTOS con su motivo:
 *
 *     falló · Warfarina con metronidazol
 *             Confundiste inhibición con inducción enzimática.
 *
 * Ese dato NO EXISTE en esta app y no se puede derivar. `lib/progreso.ts`
 * guarda `Record<tema, {intentos, aciertos}>`: cuántas veces contestaste un
 * tema y cuántas acertaste. No hay registro de QUÉ reactivo fallaste, ni del
 * porqué — el porqué del prototipo es una frase escrita a mano por un humano
 * sobre un error concreto.
 *
 * Inventar esas frases con la IA sería contarle al alumno una explicación de
 * un error que a lo mejor no cometió. Así que esta pantalla lista lo que sí se
 * sabe: los temas donde llevas fallos, cuántos, y sobre cuántos intentos.
 *
 * PARA QUE ESTA PANTALLA SEA LA DEL PROTOTIPO hace falta guardar el intento a
 * nivel de reactivo —id de la pregunta, opción elegida, opción correcta—, que
 * es un cambio en `registrarIntento` y en la tabla de Supabase. Está anotado
 * como el trabajo siguiente; no se hizo aquí porque toca el modelo de datos.
 */
export function Fallado({ onRepasar }: { onRepasar: (tema?: string) => void }) {
  const [registro, setRegistro] = React.useState<Registro>({});

  React.useEffect(() => {
    cargarProgreso().then(() => setRegistro(leerProgreso())).catch(() => {});
    const alCambiar = () => setRegistro(leerProgreso());
    window.addEventListener(AVISO_PROGRESO, alCambiar);
    return () => window.removeEventListener(AVISO_PROGRESO, alCambiar);
  }, []);

  const fallos = React.useMemo(
    () =>
      Object.entries(registro)
        .map(([tema, d]) => ({ tema, fallos: d.intentos - d.aciertos, intentos: d.intentos }))
        .filter((f) => f.fallos > 0)
        .sort((a, b) => b.fallos - a.fallos),
    [registro],
  );

  const total = fallos.reduce((n, f) => n + f.fallos, 0);

  return (
    <div className="narrow">
      <div className="view-head">
        <h2 className="h-lg">Lo fallado</h2>
        <p>
          {total
            ? `${total} ${total === 1 ? "respuesta" : "respuestas"} sin acertar, repartidas en ${fallos.length} ${fallos.length === 1 ? "tema" : "temas"}. Vuelven solas a tus sesiones, pero puedes atacarlas ahora.`
            : "Nada pendiente: no llevas ninguna respuesta fallada."}
        </p>
      </div>

      {fallos.length > 0 && (
        <>
          <div className="card card-filas">
            {fallos.map((f) => (
              <div className="fail" key={f.tema}>
                <span className="pill bad">{f.fallos}</span>
                <div className="body">
                  <span className="h-sm">{f.tema}</span>
                  <p>
                    {f.fallos} de {f.intentos}{" "}
                    {f.intentos === 1 ? "intento" : "intentos"} sin acertar.
                  </p>
                </div>
                <button className="btn btn-line btn-sm" onClick={() => onRepasar(f.tema)}>
                  Repasar
                </button>
              </div>
            ))}
          </div>
          <button className="btn btn-dark boton-suelto" onClick={() => onRepasar()}>
            Repasar {total === 1 ? "el fallo" : `los ${total}`}
          </button>
        </>
      )}
    </div>
  );
}
