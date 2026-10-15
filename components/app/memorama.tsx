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

type Estado = "asomando" | "jugando" | "ganada";

/**
 * EL VISTAZO DE APERTURA.
 *
 * La partida empieza con las doce destapadas y a los 2,6 s se voltean. No es
 * adorno: sin él las dos primeras jugadas son a ciegas por fuerza —no hay nada
 * que recordar todavía— y el juego arranca con dos intentos regalados que no
 * enseñan nada.
 *
 * Con el vistazo, la primera jugada ya es memoria. Y de paso el alumno LEE los
 * doce textos aunque no los retenga, que en un juego de farmacología es la
 * mitad del valor.
 *
 * 2,6 s por doce cartas: unos 200 ms por carta, que es lo que cuesta leer
 * «Inhibe la subunidad 30S» sin detenerse. Se puede cortar tocando cualquier
 * carta — quien ya se las sabe no debería esperar.
 */
const VISTAZO = 2600;

export function Memorama({ onSalir }: { onSalir: () => void }) {
  const [cartas, setCartas] = React.useState<Carta[]>([]);
  const [vueltas, setVueltas] = React.useState<string[]>([]);
  const [halladas, setHalladas] = React.useState<Set<string>>(new Set());
  const [intentos, setIntentos] = React.useState(0);
  const [estado, setEstado] = React.useState<Estado>("asomando");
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
    setEstado("asomando");
    setBloqueado(false);
  }, []);

  /* El reparto va en un efecto y no en el estado inicial: usa `Math.random`, y
     hacerlo durante el render pinta un tablero en el servidor y otro distinto
     al hidratar. React se queja, y con razón. */
  React.useEffect(() => { repartir(); }, [repartir]);

  React.useEffect(() => () => {
    if (reloj.current !== null) clearTimeout(reloj.current);
  }, []);

  /* El vistazo se cierra solo. Va en su propio efecto y no encadenado al
     reparto para que «Otra partida» lo reinicie sin hilos sueltos. */
  React.useEffect(() => {
    if (estado !== "asomando") return;
    const t = setTimeout(() => setEstado("jugando"), VISTAZO);
    return () => clearTimeout(t);
  }, [estado, cartas]);

  const total = cartas.length / 2;

  function tocar(c: Carta) {
    // Durante el vistazo, tocar no destapa: lo corta. Quien ya se las sabe no
    // tiene por qué esperar los 2,6 s.
    if (estado === "asomando") { setEstado("jugando"); return; }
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

      <div className="narrow">
        <header className="game-top">
          <div>
            {/* La misma cabecera que Farmadle y Caso del día: rótulo con el
                nombre del juego, `h1.h-xl` y entradilla. Estaba en `h-lg`. */}
            <h1 className="sai-dos-tonos">
              <span className="sai-dos-tonos-gris">Memorama,</span>
              <span>fármaco y mecanismo.</span>
            </h1>
            <p className="mute mem-sub">
              Destapa dos cartas. Si el mecanismo es el del fármaco, se quedan.
            </p>
          </div>

          {/* La cuenta va en región viva: para quien no ve el tablero, el
              progreso es lo único que dice que el juego avanza. */}
          <div className="badge score" aria-live="polite">
            <b>{halladas.size}</b> de {total}
          </div>
        </header>

        {estado === "ganada" ? (
          <div className="result" role="status">
            <h2 className="h-lg">Completo</h2>
            <p className="mute mem-final-texto">
              Seis pares en {intentos} intentos. Limpieza:{" "}
              <strong>{limpieza(intentos, total)} %</strong>.
            </p>
            <div className="cierre-acciones">
              <button type="button" className="btn btn-line" onClick={onSalir}>
                Salir
              </button>
              <button
                type="button"
                className="btn btn-dark"
                onClick={repartir}
              >
                Otra partida
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mem-grid" data-bloqueado={bloqueado ? "si" : undefined}>
              {cartas.map((c) => {
                const abierta =
                  estado === "asomando" || vueltas.includes(c.id) || halladas.has(c.par);
                return (
                  <button
                    key={c.id}
                    type="button"
                    /* Las clases del catálogo: `up` gira la carta y `got`
                       marca el par resuelto. Antes eran atributos `data-`; el
                       prototipo lo resuelve con clases y su CSS ya está
                       portado, así que lo que sobra es la traducción. */
                    className={["mem", abierta && "up", halladas.has(c.par) && "got"].filter(Boolean).join(" ")}
                    data-cara={c.cara}
                    onClick={() => tocar(c)}
                    /* Tapada no dice qué esconde: si el `aria-label` llevara el
                       texto, un lector de pantalla resolvería la partida. */
                    aria-label={abierta ? c.texto : "Carta tapada"}
                    disabled={halladas.has(c.par)}
                  >
                    {/*
                      DOS CARAS DE VERDAD, no un texto que aparece.

                      El giro necesita que el texto EXISTA mientras la carta
                      rota; si se montara al abrir, saldría de golpe a mitad de
                      la vuelta. Antes solo se montaba abierta, justo para que no
                      se pudiera espiar — así que la protección se muda: la cara
                      de atrás no se pinta («backface-visibility»), el rótulo
                      dice «Carta tapada» a los lectores, y «user-select: none»
                      impide destaparlo seleccionando la página.

                      Contra quien abra el inspector no hay defensa, y tampoco
                      hace falta: en un juego de estudio, hacer trampa es hacerse
                      trampa.
                    */}
                    <span className="mem-in">
                      <span className="f cover" aria-hidden><span /></span>
                      <span className="f face" aria-hidden={!abierta}>
                        <span className="mem-texto">{c.texto}</span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="case-foot">
              <span className="tiny">
                {intentos} {intentos === 1 ? "intento" : "intentos"}
              </span>
              <button type="button" className="btn btn-line btn-sm" onClick={repartir}>
                Reiniciar
              </button>
              <button type="button" className="btn btn-line btn-sm" onClick={onSalir}>
                Salir
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}

