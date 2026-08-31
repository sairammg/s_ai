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
                const abierta =
                  estado === "asomando" || vueltas.includes(c.id) || halladas.has(c.par);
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
                    <span className="sai-mem-giro">
                      <span className="sai-mem-cara sai-mem-dorso" aria-hidden />
                      <span className="sai-mem-cara sai-mem-frente" aria-hidden={!abierta}>
                        <span className="sai-mem-texto">{c.texto}</span>
                      </span>
                    </span>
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

/* ── EL GIRO ───────────────────────────────────────────────────────────────
   La carta deja de ser una caja con texto y pasa a ser un marco con DOS CARAS
   montadas espalda con espalda. Lo que gira es el envoltorio; las caras se
   quedan quietas dentro de él, una a 0° y otra a 180°.

   «backface-visibility: hidden» es lo que hace que solo se vea una: sin eso se
   verían las dos superpuestas, la de atrás en espejo.

   La «perspective» va en el botón y no en el envoltorio porque tiene que ser la
   distancia del OJO a la carta. Puesta dentro, cada carta sería su propio punto
   de fuga y el tablero se vería como doce cajas independientes en vez de doce
   cartas sobre una mesa. */
.sai-mem-carta {
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
  perspective: 900px;
  /* Sin esto, seleccionar la página destapa el tablero entero: el texto de la
     cara oculta está en el DOM porque el giro lo necesita. */
  user-select: none;
}
.sai-mem-giro {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform .5s var(--sai-curva);
}
.sai-mem-carta[data-abierta="si"] .sai-mem-giro { transform: rotateY(180deg); }

.sai-mem-cara {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  padding: var(--sai-espacio-3);
  border-radius: var(--sai-radio-tile);
  box-sizing: border-box;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  overflow: hidden;
}
.sai-mem-dorso {
  border: 1px solid var(--sai-color-filo);
  background: var(--sai-color-relleno);
}
.sai-mem-frente {
  transform: rotateY(180deg);
  border: 1px solid var(--sai-color-borde);
  background: var(--sai-color-papel);
  color: var(--sai-color-tinta);
}
.sai-mem-carta[data-abierta="si"] { cursor: default; }
/* La pareja encontrada se queda en lima: es el único relleno cromático del
   sistema y aquí dice «esto ya está». Texto oscuro encima, 10.96:1. */
.sai-mem-carta[data-hallada="si"] .sai-mem-frente {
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

/* Quien pide menos movimiento no ve la vuelta: la carta cambia de cara y ya.
   El juego no pierde nada — la información está en qué dice, no en cómo llegó. */
@media (prefers-reduced-motion: reduce) {
  .sai-mem-giro { transition: none; }
}
`;
