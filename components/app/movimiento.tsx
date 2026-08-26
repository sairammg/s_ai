"use client";

import * as React from "react";

/**
 * Movimiento · un solo gesto, compuesto encima del sistema.
 *
 * ── POR QUÉ EXISTE ESTE ARCHIVO ────────────────────────────────────────────
 * Antes de escribirlo había SIETE keyframes en la app que decían lo mismo
 * —aparecer subiendo— con siete medidas distintas:
 *
 *     sai-palabra 2px · sai-fc-revela 4px · sai-fc-fila 6px
 *     sai-burbuja 8px · sai-entra 10px · sai-cr-entra 10px · sai-fc-entra 16px
 *
 * y siete duraciones escritas a mano: .22 · .26 · .26 · .28 · .28 · .3 · .3.
 * Ninguna salía de «tiempo.css», que define cinco duraciones y UNA curva.
 *
 * Es exactamente el mismo problema que los radios escritos a mano: siete
 * versiones de una idea, cada una «casi» igual que las otras, y nadie sabe
 * decir por qué la pantalla se siente dispareja. El movimiento es parte del
 * sistema o no es sistema.
 *
 * Aquí la entrada se define UNA vez. Lo único que varía es la distancia, y la
 * distancia sale de la escala de espacios: 4 · 8 · 12 · 20.
 *
 * ── POR QUÉ NO HAY LIBRERÍA ────────────────────────────────────────────────
 * No hay framer-motion ni nada parecido en el proyecto, y no se instala. Esto
 * son transiciones y keyframes de CSS: el navegador las corre en el hilo del
 * compositor, no cuestan un solo kilobyte de JavaScript, y el examen es el 11
 * de septiembre. Lo único que lleva JS aquí es lo que CSS todavía no puede
 * hacer solo —observar el desplazamiento, medir una altura automática y contar
 * hacia un número—, y en esos tres casos está aislado y es opcional.
 *
 * ── MENOS MOVIMIENTO SE SALTA, NO SE ACELERA ───────────────────────────────
 * «tiempo.css» ya pone las duraciones en 0ms con `prefers-reduced-motion`,
 * pero eso deja los SALTOS: un elemento que aparecería subiendo 20px lo hace
 * de golpe. Aquí cada efecto se apaga entero, y lo que queda es el estado
 * final. Quien pidió menos movimiento recibe la pantalla quieta, no la misma
 * pantalla a mayor velocidad.
 *
 * ── LA HOJA VA POR __html ──────────────────────────────────────────────────
 * Como en «boton-vivo.tsx». Escrita como hijo de texto, React la escapa en el
 * servidor y no en el cliente, y la hidratación se rompe en silencio. La
 * explicación completa está allá.
 */

/* ── La hoja ─────────────────────────────────────────────────────────────── */

const HOJA = `
/*
 * El gesto: opacidad y desplazamiento, en la curva del sistema.
 *
 * La distancia entra por «--mov-dist» y la dirección por «--mov-x» y
 * «--mov-y», que valen -1, 0 o 1. Así un solo keyframe sirve para las cuatro
 * direcciones y no hay que escribir cuatro copias que después se despeguen.
 */
@keyframes sai-aparece {
  from {
    opacity: 0;
    transform: translate3d(
      calc(var(--mov-x) * var(--mov-dist)),
      calc(var(--mov-y) * var(--mov-dist)),
      0);
  }
  to { opacity: 1; transform: none; }
}

.sai-mov {
  --mov-dist: 12px;
  --mov-x: 0;
  --mov-y: 1;
  animation: sai-aparece var(--sai-tiempo-entrada) var(--sai-curva) both;
  animation-delay: var(--mov-retraso, 0ms);
}

/*
 * Lo que espera al desplazamiento.
 *
 * Arranca VISIBLE y es el JavaScript el que lo esconde, no al revés. Si el
 * script no corre —una extensión, un error de red, un navegador viejo— el
 * alumno ve el contenido igual. Al revés, un «opacity: 0» de arranque deja la
 * página en blanco cuando algo falla, y eso ya no es una animación: es una
 * pantalla rota.
 */
.sai-mov-espera { animation: none; opacity: 0; }
.sai-mov-espera.sai-mov-entra { animation: sai-aparece var(--sai-tiempo-entrada) var(--sai-curva) both; }

/*
 * La altura animada. Aquí SOLO vive la transición: el alto se escribe directo
 * en el atributo de estilo del elemento.
 *
 * Estaba como «height: var(--mov-alto)» con la medida en una variable, que es
 * lo que parece más limpio. No funciona: medido en el navegador, las dos
 * transiciones se quedaban en «running» con «currentTime» clavado en 0 cuadro
 * tras cuadro — o sea que se recreaban en cada uno y nunca avanzaban. El alto
 * calculado se quedaba en 0px con la variable ya en 61px, y la caja no abría.
 *
 * Transicionar una propiedad que se resuelve a través de var() es terreno
 * movedizo. El alto va directo y la variable desaparece.
 */
.sai-mov-alto {
  overflow: hidden;
  transition:
    height var(--sai-tiempo-profundidad) var(--sai-curva),
    opacity var(--sai-tiempo-entrada) var(--sai-curva);
}
.sai-mov-alto[data-abierto=no] { opacity: 0; }

/*
 * El contenedor que se acomoda al alto de su contenido.
 *
 * «overflow: clip» con margen en vez de «hidden»: mientras el alto cambia hay
 * que recortar lo que sobra, pero «hidden» recorta TAMBIÉN el anillo de foco,
 * que el sistema dibuja por fuera del elemento — y quien navega con teclado se
 * quedaría sin saber dónde está parado en el último control de la caja. Los 8px
 * de margen dejan pasar el anillo y siguen recortando el contenido.
 *
 * El «hidden» va antes como respaldo: un navegador que no conozca «clip» se
 * queda con él y recorta de más, que es peor que esto pero mucho mejor que ver
 * el contenido desbordando la card.
 */
.sai-mov-acomoda {
  overflow: hidden;
  overflow: clip;
  overflow-clip-margin: 8px;
  transition: height var(--sai-tiempo-profundidad) var(--sai-curva);
}

@media (prefers-reduced-motion: reduce) {
  /* Se apaga el gesto entero y queda el estado final. No se acelera. */
  .sai-mov,
  .sai-mov-espera,
  .sai-mov-espera.sai-mov-entra { animation: none; opacity: 1; transform: none; }
  .sai-mov-alto,
  .sai-mov-acomoda { transition: none; }
}
`;

/**
 * La hoja se monta UNA vez por árbol.
 *
 * Cada componente de este archivo la pide, porque cualquiera puede ser el
 * primero en aparecer y `Aparece` necesita su CSS ya presente en el HTML del
 * servidor —el gesto corre en el primer pintado, antes de hidratar, así que no
 * sirve inyectarla después—. Pero un `Escalonado` de cinco tarjetas envuelve
 * cinco `Aparece`, y sin esto el navegador acabaría con SEIS copias de la
 * misma hoja en el DOM, parseadas seis veces.
 *
 * El contexto lo resuelve sin trucos: el de más afuera la pinta y marca que ya
 * está; los de adentro la ven marcada y no la repiten. No hay contador de
 * módulo ni bandera global, que con StrictMode montando dos veces y el
 * renderizado concurrente son justo lo que se desincroniza.
 */
const YaPuesta = React.createContext(false);

/**
 * Monta la hoja una sola vez para toda una pantalla.
 *
 * El contexto de arriba resuelve lo ANIDADO —un `Escalonado` de cinco pasa de
 * seis copias a una—, pero no lo hermano: cuatro bloques animados sueltos en
 * la misma pantalla siguen siendo cuatro hojas, porque ninguno está dentro del
 * otro. Medido en la maqueta de prueba: cuatro.
 *
 * Envolviendo la pantalla con esto, la hoja va una vez y todos los que cuelgan
 * debajo la ven puesta. No es obligatorio: sin él todo funciona igual, solo
 * que con hojas de más. Se pone en la pantalla, no en el armazón, para que una
 * pantalla que no anima nada no la cargue.
 */
export function ProveedorMovimiento({ children }: { children: React.ReactNode }) {
  return (
    <YaPuesta.Provider value={true}>
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />
      {children}
    </YaPuesta.Provider>
  );
}

function Estilos({ children }: { children: React.ReactNode }) {
  const puesta = React.useContext(YaPuesta);
  if (puesta) return <>{children}</>;
  return (
    <YaPuesta.Provider value={true}>
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />
      {children}
    </YaPuesta.Provider>
  );
}

/* ── El interruptor ──────────────────────────────────────────────────────── */

/**
 * ¿Pidió menos movimiento?
 *
 * Arranca en `false` a propósito. En el servidor no hay `matchMedia`, y si el
 * primer render del cliente devolviera otra cosa que el del servidor, React
 * vería dos árboles distintos y tiraría la hidratación — que es exactamente el
 * error que costó media sesión encontrar en las hojas de estilo. Se resuelve
 * después de montar, que es cuando el navegador ya puede contestar.
 *
 * Mientras tanto lo cubre el CSS: la consulta de medio de la hoja apaga los
 * efectos aunque el JS todavía no se haya enterado. Este hook es solo para lo
 * que CSS no alcanza — el conteo y el observador.
 */
export function usaMenosMovimiento(): boolean {
  const [menos, setMenos] = React.useState(false);

  React.useEffect(() => {
    const consulta = window.matchMedia("(prefers-reduced-motion: reduce)");
    setMenos(consulta.matches);
    const alCambiar = () => setMenos(consulta.matches);
    consulta.addEventListener("change", alCambiar);
    return () => consulta.removeEventListener("change", alCambiar);
  }, []);

  return menos;
}

/* ── Aparece ─────────────────────────────────────────────────────────────── */

/** De dónde entra. La distancia es aparte: la dirección no la implica. */
export type Desde = "abajo" | "arriba" | "izquierda" | "derecha" | "quieto";

const EJES: Record<Desde, { x: number; y: number }> = {
  abajo: { x: 0, y: 1 },
  arriba: { x: 0, y: -1 },
  izquierda: { x: -1, y: 0 },
  derecha: { x: 1, y: 0 },
  quieto: { x: 0, y: 0 },
};

/**
 * Distancias. Salen de la escala de espacios, no de la intuición.
 *
 * `corta` para lo que solo se asienta —una palabra, una cifra que cambia—,
 * `media` para una fila o una tarjeta, `larga` para un panel entero. Más de 20
 * ya no se lee como aparecer: se lee como que algo se movió de sitio.
 */
export type Distancia = "corta" | "media" | "larga";
const DISTANCIAS: Record<Distancia, number> = { corta: 4, media: 12, larga: 20 };

export type ApareceProps = {
  children: React.ReactNode;
  /** Por omisión sube. */
  desde?: Desde;
  distancia?: Distancia;
  /** Milisegundos. Lo pone `Escalonado` solo; a mano, casi nunca hace falta. */
  retraso?: number;
  /** La etiqueta que envuelve. `div` por omisión; `span` dentro de un párrafo. */
  como?: "div" | "span" | "li";
  className?: string;
  style?: React.CSSProperties;
};

/**
 * Aparecer: el gesto de entrada del sistema.
 *
 * Es CSS puro y corre en el primer pintado, sin esperar a que hidrate. Por eso
 * no hay estado ni efecto aquí: el elemento ya sale animándose del servidor y
 * el cliente no tiene nada que corregir.
 */
export function Aparece({
  children,
  desde = "abajo",
  distancia = "media",
  retraso = 0,
  como = "div",
  className,
  style,
}: ApareceProps) {
  const Etiqueta = como;
  const eje = EJES[desde];
  return (
    <Estilos>
      <Etiqueta
        className={["sai-mov", className].filter(Boolean).join(" ")}
        style={{
          ["--mov-x" as string]: eje.x,
          ["--mov-y" as string]: eje.y,
          ["--mov-dist" as string]: `${DISTANCIAS[distancia]}px`,
          ["--mov-retraso" as string]: `${retraso}ms`,
          ...style,
        }}
      >
        {children}
      </Etiqueta>
    </Estilos>
  );
}

/* ── Escalonado ──────────────────────────────────────────────────────────── */

export type EscalonadoProps = Omit<ApareceProps, "children" | "retraso"> & {
  children: React.ReactNode;
  /** Milisegundos entre un hijo y el siguiente. */
  paso?: number;
  /**
   * Tope de hijos animados. Los de más allá entran sin retraso.
   *
   * Sin tope, una lista de cuarenta reactivos deja al último esperando dos
   * segundos y medio antes de existir. Un escalonado deja de leerse como ritmo
   * y pasa a leerse como que la app va lenta.
   */
  tope?: number;
};

/**
 * Escalonar: los hijos entran uno detrás de otro.
 *
 * El paso por omisión son 40 ms. Debajo de 30 el ojo no separa los elementos y
 * es lo mismo que no escalonar; arriba de 60 la lista se siente perezosa. Con
 * 40, cinco tarjetas —las de Práctica— terminan de entrar en 380 ms contando
 * la duración del gesto: se percibe como una sola cosa que se ordena, que es
 * el efecto que se busca.
 */
export function Escalonado({
  children,
  paso = 40,
  tope = 12,
  ...resto
}: EscalonadoProps) {
  return (
    <Estilos>
      {React.Children.map(children, (hijo, i) =>
        React.isValidElement(hijo) ? (
          <Aparece {...resto} retraso={Math.min(i, tope) * paso}>
            {hijo}
          </Aparece>
        ) : (
          hijo
        )
      )}
    </Estilos>
  );
}

/* ── AlEntrar ────────────────────────────────────────────────────────────── */

export type AlEntrarProps = ApareceProps & {
  /**
   * Cuánto tiene que asomar para contar como entrado. 0.15 es un sexto del
   * bloque: suficiente para que el gesto arranque antes de que el alumno lo
   * esté leyendo, y no tan poco que se dispare con el borde.
   */
  umbral?: number;
};

/**
 * Aparecer al entrar en pantalla.
 *
 * ── EMPIEZA VISIBLE ───────────────────────────────────────────────────────
 * El servidor lo pinta visible y el navegador lo esconde en cuanto monta, en
 * un `useLayoutEffect` —antes del pintado, así que no hay parpadeo—. Si el
 * JavaScript no corre, el contenido se queda visible y no pasa nada. Al revés
 * —esconder desde el CSS y revelar con JS— cualquier fallo deja la página en
 * blanco, y una animación no puede ser un punto único de falla del contenido.
 *
 * Se revela UNA vez. Un bloque que se vuelve a esconder al salir de pantalla
 * convierte el desplazamiento en un parpadeo, y en un temario largo eso marea.
 */
export function AlEntrar({
  children,
  desde = "abajo",
  distancia = "media",
  retraso = 0,
  como = "div",
  umbral = 0.15,
  className,
  style,
}: AlEntrarProps) {
  const nodo = React.useRef<HTMLElement | null>(null);
  const Etiqueta = como;
  const eje = EJES[desde];

  // Antes del pintado en el navegador, después de nada en el servidor.
  const antesDePintar =
    typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

  antesDePintar(() => {
    const el = nodo.current;
    if (!el) return;

    // Sin observador —navegador viejo— o con menos movimiento: se queda visible.
    if (typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    el.classList.add("sai-mov-espera");

    const observador = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          if (!entrada.isIntersecting) continue;
          el.classList.add("sai-mov-entra");
          observador.disconnect(); // una sola vez
        }
      },
      { threshold: umbral }
    );
    observador.observe(el);
    return () => observador.disconnect();
  }, [umbral]);

  return (
    <Estilos>
      <Etiqueta
        ref={nodo as React.Ref<never>}
        className={className}
        style={{
          ["--mov-x" as string]: eje.x,
          ["--mov-y" as string]: eje.y,
          ["--mov-dist" as string]: `${DISTANCIAS[distancia]}px`,
          ["--mov-retraso" as string]: `${retraso}ms`,
          ...style,
        }}
      >
        {children}
      </Etiqueta>
    </Estilos>
  );
}

/* ── Altura ──────────────────────────────────────────────────────────────── */

export type AlturaProps = {
  abierto: boolean;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
};

/**
 * Abrir y cerrar midiendo el alto.
 *
 * CSS no sabe animar hacia `height: auto`, así que el alto se mide y se
 * escribe. Es de las tres cosas de este archivo que necesitan JavaScript.
 *
 * ── LA PRIMERA VERSIÓN TENÍA UNA CARRERA ──────────────────────────────────
 * Iba y venía de `auto`: al abrir ponía los píxeles medidos y a los 260 ms
 * volvía a `auto`; al cerrar tenía que SALIR de `auto` primero —de `auto` a 0
 * no hay transición que valga—, así que fijaba el alto real, esperaba dos
 * cuadros con `requestAnimationFrame` anidados y recién entonces iba a cero.
 *
 * Probado en el navegador: abría bien y NO CERRABA. Se quedaba en 73px para
 * siempre. Entre el temporizador de los 260 ms, los dos cuadros anidados y una
 * limpieza que solo cancelaba el cuadro de afuera, había tres relojes
 * corriendo sobre el mismo estado y ninguno sabía de los otros. Se veía bien
 * en el caso feliz, que es lo peor que puede pasarle a un bug.
 *
 * ── ASÍ QUE YA NO HAY `auto` ──────────────────────────────────────────────
 * El alto es SIEMPRE un número. Abierto vale lo que mide el contenido, cerrado
 * vale cero, y no hay estado intermedio que sincronizar: no hay temporizador,
 * no hay cuadros anidados, no hay limpieza que cancelar.
 *
 * Lo que antes resolvía el `auto` —que el bloque crezca si su contenido cambia,
 * una respuesta más larga, un texto que se reajusta al girar el teléfono— lo
 * resuelve un `ResizeObserver` sobre el interior, que además lo resuelve mejor:
 * el `auto` solo se recuperaba al terminar de abrir, y el observador reacciona
 * siempre.
 *
 * `grid-template-rows: 0fr/1fr` haría esto sin medir y sin JS, pero se rompe
 * con márgenes colapsados de los hijos y aquí adentro va prosa con párrafos.
 * Medir es más aburrido y no se rompe.
 */
export function Altura({ abierto, children, className, style }: AlturaProps) {
  const interior = React.useRef<HTMLDivElement | null>(null);
  const [alto, setAlto] = React.useState(0);

  React.useEffect(() => {
    const el = interior.current;
    if (!el) return;

    const medir = () => setAlto(el.scrollHeight);
    medir();

    if (typeof ResizeObserver === "undefined") return;
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, [children]);

  return (
    <Estilos>
      <div
        className={["sai-mov-alto", className].filter(Boolean).join(" ")}
        data-abierto={abierto ? "si" : "no"}
        aria-hidden={!abierto || undefined}
        style={{ height: abierto ? alto : 0, ...style }}
      >
        <div ref={interior}>{children}</div>
      </div>
    </Estilos>
  );
}

/**
 * Acomodarse al alto del contenido.
 *
 * Hermano de `Altura`: la misma maquinaria, sin el eje de abrir y cerrar. Aquí
 * el bloque siempre está abierto y lo único que hace es seguir a su contenido
 * cuando cambia.
 *
 * ── PARA QUÉ ──────────────────────────────────────────────────────────────
 * El cuestionario de entrada tiene seis pasos dentro de la misma card, y cada
 * uno mide distinto. Medido: 466 · 374 · 533 · 516 · 556 · 456 px. Entre el
 * paso 2 y el 3 hay 159px de diferencia, y la card los daba de un golpe seco
 * mientras el contenido nuevo apenas empezaba a aparecer. El borde de abajo y
 * la nota que va debajo pegaban un brinco SEIS veces durante el alta.
 *
 * Un contenedor que cambia de tamaño de golpe rompe la ilusión de que es el
 * mismo contenedor. Con la transición se lee como una card que se acomoda, que
 * es lo que es.
 *
 * ── EL PRIMER PINTADO NO LLEVA ALTO ───────────────────────────────────────
 * `alto` arranca en `null` y eso deja el alto natural, sin número. Es lo que
 * hace que el servidor y el cliente pinten lo mismo —si el servidor mandara un
 * alto medido, que no puede medir, la hidratación se rompería— y también que
 * la caja se vea bien si el JavaScript nunca llega a correr.
 */
export function Acomoda({
  children,
  className,
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  const interior = React.useRef<HTMLDivElement | null>(null);
  const [alto, setAlto] = React.useState<number | null>(null);

  React.useEffect(() => {
    const el = interior.current;
    if (!el) return;
    if (typeof ResizeObserver === "undefined") return;

    const observador = new ResizeObserver(() => setAlto(el.offsetHeight));
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  return (
    <Estilos>
      <div
        className={["sai-mov-acomoda", className].filter(Boolean).join(" ")}
        style={{ height: alto ?? undefined, ...style }}
      >
        <div ref={interior}>{children}</div>
      </div>
    </Estilos>
  );
}

/**
 * Un número que viaja hasta su valor, como HOOK.
 *
 * `Numero` pinta la cifra él mismo. Esto devuelve solo el valor intermedio,
 * para alimentar a `NumericValue` del paquete sin duplicarlo ni editarlo.
 * No inventa: aterriza EXACTAMENTE en `valor`. Con menos movimiento devuelve
 * el final desde el primer cuadro.
 */
export function usaValorAnimado(valor: number, duracion = 300): number {
  const menos = usaMenosMovimiento();
  const [visible, setVisible] = React.useState(valor);
  const desde = React.useRef(valor);

  React.useEffect(() => {
    if (menos) { setVisible(valor); desde.current = valor; return; }
    const inicio = desde.current;
    const salto = valor - inicio;
    if (salto === 0) return;
    let cuadro = 0;
    let arranque: number | null = null;
    const paso = (ahora: number) => {
      if (arranque === null) arranque = ahora;
      const t = Math.min(1, (ahora - arranque) / duracion);
      setVisible(inicio + salto * (1 - Math.pow(1 - t, 3)));
      if (t < 1) cuadro = requestAnimationFrame(paso);
      else { setVisible(valor); desde.current = valor; }
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [valor, duracion, menos]);

  return visible;
}

/* ── Numero ──────────────────────────────────────────────────────────────── */

export type NumeroProps = {
  valor: number;
  /** Milisegundos. Por omisión 700: se lee subir sin hacerse esperar. */
  duracion?: number;
  /** Decimales. Los enteros son lo normal aquí — reactivos, días, racha. */
  decimales?: number;
  className?: string;
  style?: React.CSSProperties;
};

/**
 * Una cifra que sube hasta su valor.
 *
 * ── LO QUE NO HACE ────────────────────────────────────────────────────────
 * No inventa. Arranca en cero y termina EXACTAMENTE en `valor`; los números
 * intermedios son una interpolación visible hacia un dato real, no una
 * estimación de nada. En una app que se vende sobre no inventar cifras, eso
 * importa: la animación es tipografía, no contenido.
 *
 * Y por eso el valor final también se escribe siempre en el árbol accesible,
 * de una sola vez. Un lector de pantalla no debe oír «tres, siete, doce,
 * dieciocho, veintitrés»: debe oír veintitrés.
 *
 * Con menos movimiento, ni siquiera cuenta: pone el número y ya.
 *
 * Va con `tabular-nums` porque si no, cada dígito tiene su propio ancho y la
 * cifra tiembla horizontalmente mientras sube. Es el mismo motivo por el que
 * «tipo.css» define `--sai-tipo-cifras`.
 */
export function Numero({
  valor,
  duracion = 700,
  decimales = 0,
  className,
  style,
}: NumeroProps) {
  const menos = usaMenosMovimiento();
  const [visible, setVisible] = React.useState(valor);
  const desde = React.useRef(valor);

  React.useEffect(() => {
    if (menos) {
      setVisible(valor);
      return;
    }

    const inicio = desde.current;
    const salto = valor - inicio;
    if (salto === 0) return;

    let cuadro = 0;
    let arranque: number | null = null;

    const paso = (ahora: number) => {
      if (arranque === null) arranque = ahora;
      const t = Math.min(1, (ahora - arranque) / duracion);
      // La misma curva del sistema, aproximada: arranca rápido y asienta.
      const suave = 1 - Math.pow(1 - t, 3);
      setVisible(inicio + salto * suave);
      if (t < 1) cuadro = requestAnimationFrame(paso);
      else {
        setVisible(valor); // aterriza en el dato, no en el redondeo
        desde.current = valor;
      }
    };

    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [valor, duracion, menos]);

  return (
    <span
      className={className}
      style={{ fontVariantNumeric: "var(--sai-tipo-cifras)", ...style }}
    >
      {/* Lo que se ve contando. Fuera del árbol accesible. */}
      <span aria-hidden>{visible.toFixed(decimales)}</span>
      {/* Lo que se lee en voz alta: el dato, una vez. */}
      <span className="sai-solo-lector">{valor.toFixed(decimales)}</span>
    </span>
  );
}
