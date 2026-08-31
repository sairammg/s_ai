"use client";

import * as React from "react";
import { pares, reparte, limpieza, PARES_POR_PARTIDA, type Carta } from "@/lib/memorama";

/**
 * MEMORAMA · fármaco ↔ mecanismo.
 *
 * Doce cartas, seis pares. Destapas dos: si el mecanismo es el del fármaco, se
 * quedan; si no, se vuelven a tapar.
 *
 * ── Los tres tiempos del gesto ─────────────────────────────────────────────
 *
 * Un memorama tiene un momento delicado y es el de la pareja fallida: hay que
 * dejarla vista lo suficiente para memorizarla, pero no tanto como para que
 * jugar se vuelva esperar. Novecientos milisegundos — por debajo de ~700 la
 * segunda carta no se llega a leer, y por encima de ~1200 se siente castigo.
 *
 * Durante esa espera el tablero NO ACEPTA TOQUES. Sin ese cerrojo se puede
 * destapar una tercera carta antes de que las dos primeras se cierren, y
 * entonces el juego pierde la cuenta de qué estaba comparando.
 */

const ESPERA_FALLO = 900;

type Estado = "jugando" | "ganada";

export function Memorama({ onSalir }: { onSalir: () => void }) {
  const [cartas, setCartas] = React.useState<Carta[]>([]);
  const [vueltas, setVueltas] = React.useState<string[]>([]);
  const [halladas, setHalladas] = React.useState<Set<string>>(new Set());
  const [intentos, setIntentos] = React.useState(0);
  const [estado, setEstado] = React.useState<Estado>("jugando");
  const [bloqueado, setBloqueado] = React.useState(false);
  const reloj = React.useRef<number | null>(null);

  const repartir = React.useCallback(() => {
    if (reloj.current !== null) {
      clearTimeout(reloj.current);
      reloj.current = null;
    }
    setCartas(reparte(pares()));
    setVueltas([]);
    setHalladas(new Set());
    setIntentos(0);
    setEstado("jugando");
    setBloqueado(false);
  }, []);

  /* El reparto va en un efecto y no en el estado inicial: usa `Math.random`, y
     hacerlo durante el render pinta un tablero en el servidor y otro distinto
     al hidratar. React se queja, y con razón. */
  React.useEffect(() => { repartir(); }, [repartir]);

  React.useEffect(() => () => {
    if (reloj.current !== null) clearTimeout(reloj.current);
  }, []);

  const total = cartas.length / 2;

  function tocar(c: Carta) {
    if (bloqueado || estado !== "jugando") return;
    if (halladas.has(c.par) || vueltas.includes(c.id)) return;

    const ahora = [...vueltas, c.id];
    setVueltas(ahora);
    if (ahora.length < 2) return;

    setIntentos((n) => n + 1);
    const [a, b] = ahora.map((id) => cartas.find((x) => x.id === id)!);

    if (a.par === b.par) {
      const nuevas = new Set(halladas).add(a.par);
      setHalladas(nuevas);
      setVueltas([]);
      if (nuevas.size === total) setEstado("ganada");
      return;
    }

    // Fallo: se ven un momento y se cierran. El tablero queda cerrado mientras.
    setBloqueado(true);
    reloj.current = window.setTimeout(() => {
      setVueltas([]);
      setBloqueado(false);
      reloj.current = null;
    }, ESPERA_FALLO);
  }

  if (!cartas.length) return null;

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />

      <div className="sai-mem">
        <header className="sai-mem-cabeza">
          <div>
            <div className="sai-eyebrow">memorama</div>
            <h1 className="sai-mem-titulo">Fármaco y mecanismo</h1>
            <p className="sai-mem-sub">
              Destapa dos cartas. Si el mecanismo es el del fármaco, se quedan.
            </p>
          </div>

          {/* La cuenta va en región viva: para quien no ve el tablero, el
              progreso es lo único que dice que el juego avanza. */}
          <div className="sai-mem-marcador" aria-live="polite">
            <span className="sai-mem-cifra">{halladas.size}</span>
            <span className="sai-mem-de">de {total}</span>
          </div>
        </header>

        {estado === "ganada" ? (
          <div className="sai-mem-final" role="status">
            <h2 className="sai-mem-final-titulo">Completo</h2>
            <p className="sai-mem-final-texto">
              Seis pares en {intentos} intentos. Limpieza:{" "}
              <strong>{limpieza(intentos, total)} %</strong>.
            </p>
            <div className="sai-mem-final-botones">
              <button type="button" className="sai-mem-boton" onClick={onSalir}>
                Salir
              </button>
              <button
                type="button"
                className="sai-mem-boton sai-mem-boton-fuerte"
                onClick={repartir}
              >
                Otra partida
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="sai-mem-tablero" data-bloqueado={bloqueado ? "si" : undefined}>
              {cartas.map((c) => {
                const abierta = vueltas.includes(c.id) || halladas.has(c.par);
                return (
                  <button
                    key={c.id}
                    type="button"
                    className="sai-mem-carta sai-tocable"
                    data-abierta={abierta ? "si" : undefined}
                    data-hallada={halladas.has(c.par) ? "si" : undefined}
                    data-cara={c.cara}
                    onClick={() => tocar(c)}
                    /* Tapada no dice qué esconde: si el `aria-label` llevara el
                       texto, un lector de pantalla resolvería la partida. */
                    aria-label={abierta ? c.texto : "Carta tapada"}
                    disabled={halladas.has(c.par)}
                  >
                    <span className="sai-mem-texto">{abierta ? c.texto : ""}</span>
                  </button>
                );
              })}
            </div>

            <div className="sai-mem-pie">
              <span className="sai-mem-intentos">
                {intentos} {intentos === 1 ? "intento" : "intentos"}
              </span>
              <button type="button" className="sai-mem-suave" onClick={repartir}>
                Reiniciar
              </button>
              <button type="button" className="sai-mem-suave" onClick={onSalir}>
                Salir
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}

const HOJA = `
.sai-mem { font-family: var(--sai-tipo-familia); }

.sai-mem-cabeza {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--sai-espacio-4);
  margin-bottom: var(--sai-espacio-5);
}
.sai-mem-titulo {
  margin: 6px 0 0;
  font-size: var(--sai-tipo-display-m);
  font-weight: var(--sai-tipo-peso-display);
  letter-spacing: var(--sai-tipo-interletra-display-m);
  color: var(--sai-color-tinta);
}
.sai-mem-sub {
  margin: 8px 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-texto-medio);
}
.sai-mem-marcador { display: flex; align-items: baseline; gap: 6px; flex: none; }
.sai-mem-cifra {
  font-size: var(--sai-tipo-display-m);
  font-weight: var(--sai-tipo-peso-dato);
  letter-spacing: var(--sai-tipo-interletra-dato);
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-tinta);
}
.sai-mem-de { font-size: var(--sai-tipo-cuerpo-s); color: var(--sai-color-apagado); }

/* CUATRO COLUMNAS EN ESCRITORIO, TRES EN EL TELÉFONO. Doce cartas caben en 3×4
   sin desplazarse en una pantalla de 390, que es lo que hace que un memorama
   funcione: si hay que hacer scroll para ver el tablero, no se puede memorizar
   dónde estaba nada. */
/* EL TABLERO SE LIMITA A 720 PX, Y NO ES ESTÉTICA.
   Sin tope, en escritorio las cuatro columnas se reparten los 1 100 px del
   panel y cada carta sale de 260 × 346: solo caben cuatro en pantalla y hay que
   desplazarse para ver el resto. Un memorama con scroll no se puede memorizar,
   que es justo lo que dice el comentario de abajo — y lo estaba incumpliendo.

   720 tampoco bastaba: medido, la columna de contenido da 557 px de alto y el
   juego pedía 591. Con 620 el tablero baja de 409 a 345 y el conjunto cabe con
   holgura — comprobado contra la altura real de la columna, no contra la de la
   ventana, que fue el error de la primera medición. */
.sai-mem-tablero {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--sai-espacio-3);
  max-width: 620px;
}
/* Apaisada en escritorio y vertical en el teléfono: con 4 columnas anchas, el
   3/4 vertical estira la carta hasta el doble de lo que necesita su texto. */
.sai-mem-carta { aspect-ratio: 4 / 3; }
@media (max-width: 640px) {
  .sai-mem-tablero { grid-template-columns: repeat(3, minmax(0, 1fr)); max-width: none; }
  .sai-mem-carta { aspect-ratio: 3 / 4; }
}
/* Mientras se enseña la pareja fallida el tablero no acepta toques. Va con
   «pointer-events» y no solo con el cerrojo de JavaScript: así tampoco cambia
   el cursor ni se ve pulsable algo que no lo está. */
.sai-mem-tablero[data-bloqueado="si"] { pointer-events: none; }

.sai-mem-carta {
  display: grid;
  place-items: center;
  padding: var(--sai-espacio-3);
  border: 1px solid var(--sai-color-filo);
  border-radius: var(--sai-radio-tile);
  background: var(--sai-color-relleno);
  color: transparent;
  cursor: pointer;
  overflow: hidden;
}
/* Tapada NO enseña su texto, y se quita del árbol de accesibilidad por el
   «aria-label»: sin las dos cosas, seleccionar la página o usar un lector
   destapa el tablero entero. */
.sai-mem-carta[data-abierta="si"] {
  background: var(--sai-color-papel);
  border-color: var(--sai-color-borde);
  color: var(--sai-color-tinta);
  cursor: default;
}
/* La pareja encontrada se queda en lima: es el único relleno cromático del
   sistema y aquí dice «esto ya está». Texto oscuro encima, 10.96:1. */
.sai-mem-carta[data-hallada="si"] {
  background: var(--sai-degradado-accion);
  border-color: transparent;
  color: var(--sai-color-sobre-fuego);
}
.sai-mem-carta:focus-visible { outline: none; box-shadow: var(--sai-sombra-foco); }

.sai-mem-texto {
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: 1.3;
  text-align: center;
  overflow-wrap: anywhere;
}
/* El nombre del fármaco pesa más que su mecanismo: son las dos mitades del par
   y conviene distinguirlas de un vistazo. */
.sai-mem-carta[data-cara="farmaco"] .sai-mem-texto {
  font-weight: var(--sai-tipo-peso-titulo);
}

.sai-mem-pie {
  margin-top: var(--sai-espacio-4);
  display: flex;
  align-items: center;
  gap: var(--sai-espacio-4);
}
.sai-mem-intentos {
  margin-right: auto;
  font-size: var(--sai-tipo-cuerpo-s);
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-apagado);
}
.sai-mem-suave {
  border: 0;
  background: none;
  padding: 0;
  font-family: inherit;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado);
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.sai-mem-suave:hover { color: var(--sai-color-tinta); }

.sai-mem-final {
  padding: var(--sai-espacio-7) var(--sai-espacio-5);
  border-radius: var(--sai-radio-card);
  background: var(--sai-color-superficie-alta);
  text-align: center;
}
.sai-mem-final-titulo {
  margin: 0;
  font-size: var(--sai-tipo-display-m);
  font-weight: var(--sai-tipo-peso-display);
  color: var(--sai-color-tinta);
}
.sai-mem-final-texto {
  margin: 12px 0 0;
  font-size: var(--sai-tipo-cuerpo);
  color: var(--sai-color-texto-medio);
}
.sai-mem-final-texto strong { color: var(--sai-color-tinta); }
.sai-mem-final-botones {
  margin-top: var(--sai-espacio-5);
  display: flex;
  gap: var(--sai-espacio-3);
  justify-content: center;
}
.sai-mem-boton {
  min-height: var(--sai-espacio-tactil);
  padding: 0 var(--sai-espacio-5);
  border: 1px solid var(--sai-color-borde);
  border-radius: var(--sai-radio-pildora);
  background: var(--sai-color-papel);
  color: var(--sai-color-tinta);
  font-family: inherit;
  font-size: var(--sai-tipo-cuerpo);
  cursor: pointer;
}
.sai-mem-boton-fuerte {
  border-color: transparent;
  background: var(--sai-degradado-accion);
  color: var(--sai-color-sobre-fuego);
}
`;
