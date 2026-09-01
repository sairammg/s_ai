"use client";

import * as React from "react";
import { motion, MotionConfig } from "motion/react";

/**
 * ══════════════════════════════════════════════════════════════════════════
 * EL CARRUSEL DE TEMAS
 * ══════════════════════════════════════════════════════════════════════════
 *
 * El «FeatureCarousel» de 21st.dev adaptado a Zuno, con sus muelles y con una
 * cosa que el original no tiene: SE ARRASTRA.
 *
 * ── El arrastre, que es el encargo ────────────────────────────────────────
 *
 * El original solo se toca en las fichas y avanza solo cada tres segundos.
 * Sairam lo quiere al revés: sin avance automático —es un selector, no un
 * anuncio— y girando con la rueda del ratón o con el dedo.
 *
 * Así que la rueda lleva un desplazamiento CONTINUO en píxeles, no un índice
 * que salta. Mientras se arrastra, las fichas siguen al dedo una a una; cada
 * vez que el acumulado pasa de un paso completo, el índice avanza y se le
 * resta ese paso. El efecto es un anillo infinito sin costura: no hay tope
 * arriba ni abajo, y el último tema da al primero.
 *
 * Durante el arrastre NO hay muelle —seguir al dedo con retraso se siente
 * como algo roto, no como algo suave—. El muelle entra al soltar, que es
 * cuando la rueda asienta.
 *
 * ── Lo que sigue sin copiarse ─────────────────────────────────────────────
 *
 * Las fotos de Unsplash. En Zuno la tarjeta ES una foto porque Zuno vende un
 * producto; aquí el contenido es el tema, y una foto de archivo taparía el
 * 80 % de la tarjeta para decir menos que la línea que cubre.
 *
 * ── Los colores, medidos sobre la banda #1F3634 ───────────────────────────
 *
 *   ficha apagada   texto blanco al 70 %   7.17:1
 *   filo            blanco al 40 %         3.47:1  (mínimo de objeto: 3)
 *   ficha activa    relleno LIMA, tinta #243027    10.96:1
 *
 * La lima solo rellena: contra blanco da 1.25:1, así que nunca es trazo ni
 * texto.
 */

/**
 * Cuántos píxeles de dedo mueven la rueda un puesto. No es el alto de la
 * ficha: es la sensibilidad del arrastre.
 *
 * ── POR QUÉ SON DOS NÚMEROS ────────────────────────────────────────────────
 *
 * Con 60 px en todas partes, recorrer los dieciocho temas de Teoría costaba
 * 1 080 px de arrastre. En un ratón eso es una rueda; en un iPhone de 800 px
 * de alto útil son TRES pasadas de pulgar seguidas, porque el dedo se acaba
 * antes que la lista. Sairam lo describió exacto: «se desliza mucho y poco a
 * la vez».
 *
 * En el teléfono baja a 34: el mismo recorrido cuesta 612 px, una pasada
 * larga. No baja más porque por debajo de ~30 px el temblor de un pulgar
 * apoyado ya mueve la rueda sola.
 */
const PASO_ANCHO = 60;
const PASO_ESTRECHO = 34;

/**
 * ── LA INERCIA ─────────────────────────────────────────────────────────────
 *
 * Esto es la mitad del «se desliza poco». Todo lo que se arrastra en un
 * teléfono PATINA al soltarlo; esta rueda iba pegada al dedo 1:1 y se paraba
 * en seco donde parabas tú, así que un tirón avanzaba solo lo que hubiera
 * recorrido el pulgar. El gesto que todo el mundo hace —lanzar y soltar— no
 * hacía nada.
 *
 * `FRENO` es cuánto sobrevive la velocidad en cada cuadro de 16 ms. Con .94 la
 * rueda recorre unas seis o siete fichas tras un lanzamiento fuerte y se para
 * en algo menos de un segundo.
 *
 * `TOPE` limita el lanzamiento inicial. Sin él, un manotazo mete una velocidad
 * absurda y la rueda da vueltas hasta marear.
 */
const FRENO = 0.94;
const TOPE_VELOCIDAD = 2.6; // px por ms
const VELOCIDAD_MINIMA = 0.08;

/**
 * ── LA RUEDA ES UN CÍRCULO, Y EL EJE ESTÁ FUERA DE LA PANTALLA ────────────
 *
 * Sairam pidió una ruleta de verdad, redonda. El problema que le señalé es
 * real: son dieciocho temas y el más largo mide treinta caracteres
 * —«Antifúngicos y antiparasitarios»—. Puestos alrededor de un círculo hay que
 * inclinarlos, y leer de lado tres días antes del parcial es peor que una
 * lista.
 *
 * La salida es no inclinar nada. Las fichas van montadas en el CANTO de una
 * rueda cuyo eje queda fuera del panel, a la izquierda: lo que se ve es el
 * arco pasando por la pantalla. Cada ficha viaja sobre esa curva —se aleja
 * hacia el eje conforme sube o baja— pero su etiqueta nunca gira. Es una
 * rueda de verdad, y los nombres se leen de corrido.
 *
 * El radio es grande a propósito. Con 320 px, dos fichas contiguas quedan a
 * 61 px de arco —el mismo ritmo que tenía la lista recta— y la cuarta ya se
 * ha ido 90 px hacia el eje: se ve la curva sin que las de los extremos se
 * escapen del panel.
 */
const RADIO = 320;

/** Grados entre una ficha y la siguiente. 11° · 320 px ≈ 61 px de arco. */
const ANGULO = 11;

/** Cuántas fichas se ven a cada lado antes de que la opacidad llegue a cero. */
const ALCANCE = 4;

/** El muelle de la rueda y el de la baraja, con los números del original. */
const MUELLE_RUEDA = { type: "spring", stiffness: 90, damping: 22, mass: 1 } as const;
const MUELLE_BARAJA = { type: "spring", stiffness: 260, damping: 25, mass: 0.8 } as const;
/** Mientras el dedo manda no hay muelle: la ficha va donde va el dedo. */
const SIN_MUELLE = { duration: 0 } as const;

/**
 * Distancia mínima entre dos posiciones de un anillo.
 *
 * Sin esto, pasar del último tema al primero recorrería diecisiete fichas
 * hacia arriba en vez de una hacia abajo: la rueda daría una vuelta entera
 * cada vez que se cierra el ciclo.
 */
function distanciaAnillo(i: number, actual: number, largo: number): number {
  let d = i - actual;
  if (d > largo / 2) d -= largo;
  if (d < -largo / 2) d += largo;
  return d;
}

export type ModoPractica = "escribir" | "opcion";

/** Una cifra de la cara de la tarjeta: el número grande y qué es. */
export type Cifra = { num: React.ReactNode; uni?: string; pie: string };
/** Un botón de la cara. El primero va en lima; los demás, sobrios. */
export type Accion = { texto: string; onClick: () => void };

/**
 * Lo que la ruleta sabe de cada opción, y no es mucho a propósito.
 *
 * Empezó siendo `Topico` y arrastraba con él `parcial`, `temas` y la idea de
 * que lo que se elige aquí es un tema del temario. Luego Flashcards quiso el
 * mismo gesto, y después los modos de práctica —que no son temas ni tienen
 * parcial—. Cada vez que se estiraba el tipo, el componente aprendía algo del
 * dominio que no le toca.
 *
 * Ahora sabe cuatro cosas: cómo llamarla, qué dice debajo, qué rótulo lleva
 * arriba y con qué distinguirla en una lista. Lo demás lo pone quien la usa.
 */
export type OpcionRuleta = {
  /** Llave estable. En temas es el título; en modos, el id. */
  id: string;
  titulo: string;
  sub: string;
  /** El renglón chico de arriba: «1ᵉʳ parcial», «cruza el temario»… */
  rotulo?: React.ReactNode;
  /** La marca de la derecha del rótulo. En temas, el ×1.6. */
  marca?: string;
};

/**
 * ── POR QUÉ ESTE COMPONENTE YA NO SABE DE DOMINIO NI DE MODOS ─────────────
 *
 * Nació para el temario y traía dentro sus dos cifras —«% de dominio» y
 * «reactivos»— y sus dos botones —«Escribir el fármaco» y «Opción múltiple»,
 * o uno solo en lab—. Flashcards necesita el MISMO gesto para elegir tema,
 * pero sus cifras son otras (tarjetas del mazo) y su acción es una sola.
 *
 * La salida fácil era copiar el componente y cambiarle las tripas. La correcta
 * es que el carrusel sepa de TEMAS y de nada más: quien lo usa dice qué cifras
 * enseñar y qué botones poner. Así elegir tema es el mismo gesto en las dos
 * pantallas —y lo seguirá siendo, porque es el mismo código.
 */
/**
 * ¿Estamos en pantalla estrecha?
 *
 * Hace falta EN JAVASCRIPT, y no basta una media query. La baraja la coloca
 * motion con `animate`, que escribe `transform` y `opacity` EN LÍNEA — y un
 * estilo en línea le gana a cualquier regla de la hoja. Cualquier intento de
 * esconder las tarjetas vecinas desde el CSS no haría nada.
 *
 * Quien decide qué se anima es motion, así que la condición tiene que llegarle
 * a motion.
 */
function useEstrecho(): boolean {
  const [si, setSi] = React.useState(false);
  React.useEffect(() => {
    const m = window.matchMedia("(max-width: 860px)");
    const leer = () => setSi(m.matches);
    leer();
    m.addEventListener("change", leer);
    return () => m.removeEventListener("change", leer);
  }, []);
  return si;
}

export function Ruleta({
  opciones: topicos,
  cifras,
  acciones,
  aviso,
  destacada,
}: {
  opciones: OpcionRuleta[];
  /** Qué números enseña la cara de la tarjeta. Vacío = no hay bloque de cifras. */
  cifras?: (o: OpcionRuleta) => Cifra[];
  /** Qué se puede hacer con esto. Vacío = no hay nada que hacer. */
  acciones: (o: OpcionRuleta) => Accion[];
  /** Qué decir cuando no hay acciones. */
  aviso?: (o: OpcionRuleta) => string;
  /** En cuál arrancar, si está en la lista. */
  destacada?: OpcionRuleta | null;
}) {
  const [actual, setActual] = React.useState(0);
  /** Desplazamiento continuo, en píxeles, mientras el dedo o la rueda mandan. */
  const [desliz, setDesliz] = React.useState(0);
  const [arrastrando, setArrastrando] = React.useState(false);
  const estrecho = useEstrecho();

  const largo = topicos.length;

  /** La sensibilidad depende del ancho: el pulgar y el ratón no son lo mismo. */
  const paso = estrecho ? PASO_ESTRECHO : PASO_ANCHO;

  /*
   * LOS TRES PASOS, SOLO EN EL TELÉFONO.
   *
   * En la captura de Sairam la pantalla enseñaba a la vez la rueda de 420 px,
   * la tarjeta del tema y sus botones de modo. Cabía, y por eso era incómodo:
   * media pantalla era superficie que se movía debajo de otra cosa que había
   * que leer.
   *
   * Así que en móvil se reparte en tres momentos, y cada uno se queda la
   * pantalla entera: girar, confirmar, empezar. En escritorio no hay nada que
   * repartir —la rueda y la tarjeta caben una al lado de la otra— y se queda
   * como está.
   */
  const [pasoActual, setPasoActual] = React.useState<1 | 2 | 3>(1);
  const [pendiente, setPendiente] = React.useState<Accion | null>(null);
  const [cuenta, setCuenta] = React.useState(3);

  /**
   * El desplazamiento vive TAMBIÉN en una referencia, y no solo en el estado.
   *
   * Mi primera versión lo llevaba solo en el estado y avanzaba el índice DENTRO
   * del actualizador de `setDesliz`. React invoca los actualizadores dos veces
   * en desarrollo precisamente para destapar eso: un actualizador tiene que ser
   * puro, y ese llamaba a `setActual`. Resultado, la rueda giraba el doble —tres
   * muescas de 70 px movían seis temas en vez de tres— y en producción habría
   * girado bien, que es la peor forma de tener un fallo.
   *
   * Con la referencia, la cuenta se hace una sola vez y fuera de React; los dos
   * estados se fijan después, ya con el resultado.
   */
  const deslizRef = React.useRef(0);

  /** Suma píxeles al anillo y lo normaliza. Todo el movimiento pasa por aquí. */
  const empujar = React.useCallback(
    (px: number) => {
      let d = deslizRef.current + px;
      let saltos = 0;
      // `while` y no `if`: un gesto rápido de trackpad manda 300 px de golpe, y
      // con un solo paso por evento la rueda se quedaría atrás del dedo.
      while (d >= paso) { d -= paso; saltos -= 1; }
      while (d <= -paso) { d += paso; saltos += 1; }
      deslizRef.current = d;
      setDesliz(d);
      if (saltos !== 0) setActual((v) => (((v + saltos) % largo) + largo) % largo);
    },
    [largo, paso]
  );

  /** Asienta el desplazamiento. Se usa al soltar y al saltar a una ficha. */
  const asentar = React.useCallback(() => {
    deslizRef.current = 0;
    setDesliz(0);
  }, []);

  const mover = React.useCallback(
    (paso: number) => {
      asentar();
      setActual((v) => (((v + paso) % largo) + largo) % largo);
    },
    [largo, asentar]
  );

  // Al cambiar de materia o de búsqueda la lista es otra: volver al principio
  // evita quedarse apuntando a un índice que ya no existe. Y la recomendación
  // vuelve a tener derecho a colocar la rueda, porque es otra lista.
  React.useEffect(() => {
    setActual(0);
    asentar();
    colocado.current = false;
  }, [topicos, asentar]);

  /**
   * LA RECOMENDACIÓN COLOCA LA RUEDA UNA VEZ, Y NO MÁS.
   *
   * Sin este cerrojo el efecto se dispara cada vez que cambia `recomendado`, y
   * cambia cada vez que llega el progreso: el alumno elegía un tema, aterrizaba
   * el progreso desde la cuenta, y la rueda se iba sola de vuelta a «Sangre y
   * hemostasia». Lo vi en el navegador arrastrando: pedí tres pasos, dieron
   * seis, y los tres de más eran esto tirando de la rueda por detrás.
   *
   * Colocar la rueda en lo recomendado es una SUGERENCIA de arranque. Una
   * sugerencia que se reimpone contra lo que el alumno acaba de tocar deja de
   * ser una sugerencia.
   */
  /*
   * LA CUENTA ATRÁS.
   *
   * Ochocientos milisegundos por cifra, no mil: a un segundo exacto los tres
   * números se sienten una espera, y esto no es una espera — es un respiro
   * para levantar la vista antes del primer reactivo.
   *
   * Con «Empezar ya» al lado, porque un conteo del que no puedes salir es un
   * obstáculo a partir de la segunda vez que lo ves.
   */
  React.useEffect(() => {
    if (!estrecho || pasoActual !== 3 || !pendiente) return;
    if (cuenta <= 0) {
      const ir = pendiente;
      setPendiente(null);
      setPasoActual(1);
      ir.onClick();
      return;
    }
    const t = setTimeout(() => setCuenta((c) => c - 1), 800);
    return () => clearTimeout(t);
  }, [estrecho, pasoActual, pendiente, cuenta]);

  /* Si la lista cambia —otra materia, otra búsqueda— el tema confirmado ya no
     existe: se vuelve al principio en vez de dejar un conteo apuntando a algo
     que se fue. */
  React.useEffect(() => {
    setPasoActual(1);
    setPendiente(null);
  }, [topicos]);

  const colocado = React.useRef(false);
  React.useEffect(() => {
    if (colocado.current || !destacada) return;
    const i = topicos.findIndex((t) => t.id === destacada.id);
    if (i < 0) return;
    colocado.current = true;
    setActual(i);
    asentar();
  }, [destacada, topicos, asentar]);

  /**
   * La rueda del ratón.
   *
   * Va con un escuchador nativo y no con `onWheel`: React registra los suyos
   * como PASIVOS, y en un escuchador pasivo `preventDefault` no hace nada —el
   * navegador ya decidió desplazar la página. Sin él, girar la rueda encima
   * del carrusel movía las dos cosas a la vez.
   */
  const caja = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const alGirar = (e: WheelEvent) => {
      // El gesto horizontal del trackpad se deja pasar: es el de «atrás» del
      // navegador y robarlo sorprende.
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      empujar(-e.deltaY);
    };
    el.addEventListener("wheel", alGirar, { passive: false });
    return () => el.removeEventListener("wheel", alGirar);
  }, [empujar]);

  /**
   * El dedo y el ratón arrastrando.
   *
   * ── La guarda que estaba mal ──────────────────────────────────────────────
   *
   * El primer intento no arrastraba si el gesto empezaba sobre un botón, para
   * que tocar «Escribir el fármaco» no girase la rueda. Suena razonable y es
   * inútil: LA RUEDA ESTÁ HECHA DE BOTONES. Dieciocho fichas ocupan casi toda
   * la banda verde, así que el dedo casi siempre aterriza en una y el arrastre
   * —que es justo lo que se pidió— no habría existido nunca.
   *
   * Lo que hay que separar no es DÓNDE empieza el gesto sino QUÉ gesto es. Se
   * arrastra desde cualquier sitio, y lo que decide es si el dedo se movió:
   * por debajo de cinco píxeles fue un toque y el clic vale; por encima fue un
   * arrastre y el clic se descarta, porque nadie que gira una rueda quiere
   * además abrir la ficha donde soltó.
   *
   * Los mandos y los botones de la tarjeta sí quedan fuera: ahí un arrastre no
   * significa nada y el toque tiene que llegar limpio.
   */
  const ultimo = React.useRef(0);
  const activo = React.useRef(false);
  const recorrido = React.useRef(0);

  /* La velocidad del dedo, en px por ms, y el cuadro que la va frenando. */
  const velocidad = React.useRef(0);
  const instante = React.useRef(0);
  const cuadro = React.useRef<number | null>(null);

  const frenar = React.useCallback(() => {
    if (cuadro.current !== null) {
      cancelAnimationFrame(cuadro.current);
      cuadro.current = null;
    }
  }, []);

  /**
   * El lanzamiento. Sigue empujando la rueda después de soltar, cada vez menos.
   *
   * Pasa por `empujar`, el mismo sitio por el que pasa el dedo: si tuviera su
   * propia cuenta habría dos maneras de mover la rueda y una acabaría
   * desincronizada de la otra.
   */
  const lanzar = React.useCallback(
    (v0: number, alTerminar?: () => void) => {
      let v = Math.max(-TOPE_VELOCIDAD, Math.min(TOPE_VELOCIDAD, v0));
      let anterior = performance.now();
      const seguir = () => {
        const ahora = performance.now();
        // Se topa el delta: si la pestaña se va a segundo plano, el primer
        // cuadro al volver traería medio segundo de golpe y la rueda daría un
        // salto absurdo.
        const dt = Math.min(ahora - anterior, 32);
        anterior = ahora;
        v *= Math.pow(FRENO, dt / 16);
        if (Math.abs(v) < VELOCIDAD_MINIMA) {
          cuadro.current = null;
          asentar();
          alTerminar?.();
          return;
        }
        empujar(v * dt);
        cuadro.current = requestAnimationFrame(seguir);
      };
      cuadro.current = requestAnimationFrame(seguir);
    },
    [empujar, asentar]
  );

  /* El lanzamiento sigue solo después de soltar, así que hay que cortarlo al
     desmontar. Es el único cuadro vivo: el giro al azar pasa por aquí también. */
  React.useEffect(() => {
    return () => {
      if (cuadro.current !== null) cancelAnimationFrame(cuadro.current);
    };
  }, []);

  /**
   * SI LA PESTAÑA SE VA, EL GIRO TERMINA AQUÍ.
   *
   * `requestAnimationFrame` NO CORRE en una pestaña oculta —comprobado: cero
   * cuadros por segundo—, así que un giro empezado justo antes de cambiar de
   * app se queda a medias: la rueda congelada y «Girando…» encendido para
   * siempre. Al volver, el botón está muerto y no hay forma de revivirlo salvo
   * recargar.
   *
   * Lo descubrí porque mi propia pestaña de pruebas estaba de fondo, o sea por
   * accidente. Al alumno le pasaría a propósito: se sale a WhatsApp mientras la
   * rueda gira, que es exactamente lo que hace cualquiera.
   */
  React.useEffect(() => {
    const alCambiar = () => {
      if (!document.hidden) return;
      frenar();
      asentar();
      setGirando(false);
    };
    document.addEventListener("visibilitychange", alCambiar);
    return () => document.removeEventListener("visibilitychange", alCambiar);
  }, [frenar, asentar]);

  /**
   * GIRAR AL AZAR.
   *
   * Es una ruleta, y una ruleta que solo se empuja con el dedo es media
   * ruleta. Además resuelve algo real: a doce días del parcial, elegir tema
   * es una decisión más, y hay días en que lo que hace falta es que la tome
   * otro.
   *
   * Frena al final en vez de parar en seco —los tramos se alargan con el cubo
   * del avance— porque una ruleta que se detiene de golpe no parece que haya
   * girado, parece que ha saltado.
   */
  /**
   * En móvil, elegir el modo NO arranca: manda al paso 3, y es el conteo el
   * que arranca. En escritorio la acción es la acción, sin intermediarios.
   *
   * Se envuelve el `onClick` en vez de duplicar los botones: el texto, el
   * orden y la lógica de qué modos existen siguen viniendo de quien usa la
   * rueda —Temario decide que en Lab solo hay «Resolver los casos»— y esto
   * solo cambia cuándo se dispara.
   */
  const accionesDePaso = React.useCallback(
    (o: OpcionRuleta): Accion[] => {
      const propias = acciones(o);
      if (!estrecho) return propias;
      return propias.map((a) => ({
        ...a,
        onClick: () => {
          setPendiente(a);
          setCuenta(3);
          setPasoActual(3);
        },
      }));
    },
    [acciones, estrecho]
  );

  const [girando, setGirando] = React.useState(false);
  const alAzar = React.useCallback(() => {
    if (girando || largo < 2) return;
    frenar();
    setGirando(true);

    /*
     * EL GIRO ES UN IMPULSO, NO UNA SERIE DE PASOS.
     *
     * Mi primera versión encadenaba `setTimeout` y movía la rueda una ficha
     * cada vez. Medida en el navegador tardaba DIECISÉIS segundos, y lo achaqué
     * al coste de renderizar dieciocho tarjetas por paso. Era falso: la pestaña
     * de la prueba estaba en segundo plano y ahí Chrome estrangula los
     * temporizadores a uno por segundo. El diseño no tenía ese fallo.
     *
     * Se queda el impulso igual, por un motivo que sí se sostiene: es el mismo
     * camino que recorre el dedo. Un solo sitio donde se mueve la rueda —dedo o
     * botón— en vez de dos mecanismos que hay que mantener de acuerdo. Y
     * animado por cuadro, se adapta al ritmo de la pantalla en vez de imponer
     * el suyo.
     *
     * La velocidad sale de despejar la suma geométrica del freno:
     * distancia ≈ v0 · 16 / (1 − FRENO). Se pide una distancia de entre seis y
     * quince fichas y se calcula el impulso que la recorre.
     */
    const fichas = 6 + Math.floor(Math.random() * 10);
    const sentido = Math.random() < 0.5 ? 1 : -1;
    const v0 = (fichas * paso * (1 - FRENO)) / 16;
    lanzar(sentido * v0, () => setGirando(false));
  }, [girando, largo, paso, lanzar, frenar]);

  /** Cinco píxeles: por debajo, el temblor de un dedo al tocar. */
  const UMBRAL = 5;

  function alBajar(e: React.PointerEvent) {
    if ((e.target as HTMLElement).closest(".sai-car-boton, .sai-car-mando")) return;
    frenar();
    activo.current = true;
    ultimo.current = e.clientY;
    instante.current = performance.now();
    velocidad.current = 0;
    recorrido.current = 0;
    setArrastrando(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function alMover(e: React.PointerEvent) {
    if (!activo.current) return;
    const dy = e.clientY - ultimo.current;
    ultimo.current = e.clientY;
    recorrido.current += Math.abs(dy);

    // La velocidad se SUAVIZA, no se toma cruda. El último evento antes de
    // levantar el dedo suele venir con un delta minúsculo —el pulgar ya se
    // está despegando— y tomarlo tal cual mataba el lanzamiento justo en el
    // gesto que más pide inercia.
    const ahora = performance.now();
    const dt = Math.max(1, ahora - instante.current);
    instante.current = ahora;
    velocidad.current = velocidad.current * 0.7 + (dy / dt) * 0.3;

    empujar(dy);
  }
  function alSoltar(e: React.PointerEvent) {
    if (!activo.current) return;
    activo.current = false;
    setArrastrando(false);
    // Si el dedo iba lanzado, la rueda sigue sola; si no, se asienta en la
    // ficha más cercana y el resto lo hace el muelle.
    if (Math.abs(velocidad.current) > VELOCIDAD_MINIMA) lanzar(velocidad.current);
    else asentar();
    try { (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId); } catch {}
  }
  /**
   * ¿El gesto que acaba de terminar fue un arrastre y no un toque?
   *
   * CONSUME el recorrido al leerlo. Sin eso, el valor sobrevive al gesto: se
   * pone a cero solo al EMPEZAR un arrastre, así que después de girar la rueda
   * con el dedo quedaba un recorrido grande esperando, y la siguiente
   * activación que no viniera de un puntero —Enter sobre una ficha con el
   * foco— se descartaba como si hubiera sido un arrastre. Con el ratón no se
   * notaba nunca, porque un clic siempre trae su `pointerdown` delante.
   */
  const fueArrastre = () => {
    const r = recorrido.current;
    recorrido.current = 0;
    return r > UMBRAL;
  };

  const tema = topicos[actual];
  if (!largo || !tema) return null;

  const dichas = cifras?.(tema) ?? [];

  return (
    /*
     * MOTION NO RESPETA `prefers-reduced-motion` POR SU CUENTA.
     *
     * Lo creí y lo escribí en un comentario, y es falso: `animate` anima igual
     * aunque el sistema pida menos movimiento. Quien lo apaga es esto, con
     * «user»: motion deja de animar posición, escala y giro —lo que marea— y
     * conserva la opacidad, que es lo que sigue diciendo cuál es la tarjeta
     * activa. Sin esta línea, la pantalla con más movimiento de la app sería
     * la única sin forma de apagarlo.
     */
    <MotionConfig reducedMotion="user">
    <div
      ref={caja}
      className="sai-car"
      data-arrastrando={arrastrando ? "si" : undefined}
      data-paso={estrecho ? pasoActual : undefined}
      role="group"
      aria-label="Temas"
      style={{
        ["--sai-car-paso" as string]: `${paso}px`,
        // El radio lo usa el aro de la hoja; el ángulo, el componente. Escrito
        // en los dos sitios, el día que uno cambie el aro dejaría de coincidir
        // con la curva que describen las fichas.
        ["--sai-car-radio" as string]: `${RADIO}px`,
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowDown") { e.preventDefault(); mover(1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); mover(-1); }
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />

      {/* ═══ LOS TRES PASOS (solo teléfono) ════════════════════════════════
          El rótulo va ARRIBA y los botones abajo, al alcance del pulgar. Decir
          «de 3» no es adorno: un flujo por pasos sin cuántos faltan se siente
          más largo de lo que es. */}
      {estrecho && pasoActual !== 3 && (
        <p className="sai-car-paso-cabeza">
          <span className="sai-eyebrow">Paso {pasoActual} de 3</span>
          <span className="sai-car-paso-que">
            {pasoActual === 1 ? "Elige tu tema" : "Confirma y elige cómo"}
          </span>
        </p>
      )}

      {/*
        ═══ LA RUEDA ════════════════════════════════════════════════════════

        EL GESTO VIVE AQUÍ, NO EN LA CAJA ENTERA.

        Estaba en `.sai-car`, y con los pasos eso se volvió un fallo serio: en
        el paso 2 la rueda ni se dibuja, pero la caja seguía capturando el
        arrastre vertical. Medido en un teléfono de 390 px, la página mide
        2 581 px en una ventana de 844 — o sea que hay que desplazarse sí o sí—
        y poner el dedo sobre la tarjeta para bajar NO BAJABA NADA. Peor: el
        arrastre movía la rueda escondida, así que al volver al paso 1 el tema
        había cambiado solo.

        Ahora el gesto y su `touch-action` están en la rueda y solo en ella.
        Fuera de ella el dedo hace lo que hace en cualquier página: desplazar.
      */}
      <div
        className="sai-car-rueda"
        onPointerDown={alBajar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
      >
        {/* Los dos velos: la rueda no termina en seco, se desvanece. Sin ellos
            las fichas se cortan a media letra contra el borde y se lee como un
            error de dibujado, no como un ciclo. */}
        {/* EL CANTO DE LA RUEDA. Sin él, las fichas describen una curva y el
            ojo la lee como una lista mal alineada; con el aro dibujado se
            entiende de golpe que están montadas en algo redondo que gira.
            Va detrás de todo y no intercepta el dedo. */}
        <span className="sai-car-aro" aria-hidden />

        <span className="sai-car-velo sai-car-velo-arriba" aria-hidden />
        <span className="sai-car-velo sai-car-velo-abajo" aria-hidden />

        <div className="sai-car-pista">
          {topicos.map((t, i) => {
            const d = distanciaAnillo(i, actual, largo);
            const fuera = Math.abs(d) > ALCANCE;
            return (
              <motion.button
                key={t.id}
                type="button"
                className="sai-car-ficha"
                data-activa={i === actual ? "si" : undefined}
                data-fuera={fuera ? "si" : undefined}
                tabIndex={fuera ? -1 : 0}
                aria-hidden={fuera || undefined}
                aria-current={i === actual ? "true" : undefined}
                // `initial={false}` como en la baraja: sin él, motion anima
                // desde y=0 al montar y la rueda se DESPLIEGA cada vez que
                // entras a la pantalla —dieciocho fichas apiladas que se
                // abren en abanico—. Es bonito una vez y molesto siempre: lo
                // que se viene a hacer aquí es elegir un tema, y durante medio
                // segundo no se puede porque todo se está moviendo.
                initial={false}
                animate={(() => {
                  // La posición continua en puestos: el entero es la ficha y el
                  // decimal, lo que lleva movido el dedo. De ahí sale el ángulo.
                  const p = d + desliz / paso;
                  const rad = (p * ANGULO * Math.PI) / 180;
                  return {
                    // «cos - 1» y no «cos»: así la ficha activa queda en x=0 y
                    // las demás se retiran hacia el eje. Sin el -1, la rueda
                    // entera aparecería desplazada 320 px a la derecha.
                    //
                    // EN EL TELÉFONO LA RETIRADA SE ACHICA A UN TERCIO. Con el
                    // valor entero, la tercera ficha se va 52 px y la cuarta 92
                    // hacia la izquierda, y en 390 px de ancho eso no se lee
                    // como profundidad: se lee como texto roto. En la captura de
                    // Sairam se veía «coholes y fármacos» y «neralidades y
                    // farmacocinética».
                    //
                    // La curva no desaparece, se aplana: el eje del gesto es el
                    // vertical y ese no se toca. Un nombre que no se puede leer
                    // no es un tema que se pueda elegir.
                    x: (estrecho ? 0.35 : 1) * RADIO * (Math.cos(rad) - 1),
                    y: RADIO * Math.sin(rad),
                    opacity: fuera ? 0 : 1 - Math.abs(d) * 0.22,
                  };
                })()}
                transition={arrastrando ? SIN_MUELLE : MUELLE_RUEDA}
                onClick={() => {
                  // Si el dedo giró la rueda, el clic donde soltó no cuenta.
                  if (fueArrastre()) return;
                  asentar();
                  setActual(i);
                }}
              >
                {/* El punto sustituye al icono del original: tres iconos
                    abstractos en una columna se vuelven tres manchas iguales.
                    Un punto que se enciende dice «esta» y nada más. */}
                <span className="sai-car-punto" aria-hidden />
                <span className="sai-car-ficha-texto">{t.titulo}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* ═══ LA BARAJA ═════════════════════════════════════════════════════ */}
      <div className="sai-car-baraja">
        <div className="sai-car-escena">
          {topicos.map((t, i) => {
            const d = distanciaAnillo(i, actual, largo);
            const activa = d === 0;
            const antes = d === -1;
            const despues = d === 1;
            return (
              <motion.article
                key={t.id}
                className="sai-car-tarjeta"
                aria-hidden={!activa || undefined}
                initial={false}
                animate={{
                  // Los mismos números del original: 100 px, 85 %, tres grados.
                  //
                  // EN ESTRECHO LAS VECINAS DESAPARECEN. A 460 px de ancho, una
                  // tarjeta de 420 desplazada 100 se sale del panel y solo
                  // asoma un trozo de título cortado a cada lado. Ver de reojo
                  // la siguiente carta está bien cuando cabe; cuando no, es
                  // basura pegada al borde.
                  x: activa ? 0 : estrecho ? 0 : antes ? -100 : despues ? 100 : 0,
                  scale: activa ? 1 : estrecho ? 0.94 : antes || despues ? 0.85 : 0.7,
                  opacity: activa ? 1 : estrecho ? 0 : antes || despues ? 0.55 : 0,
                  rotate: estrecho ? 0 : antes ? -3 : despues ? 3 : 0,
                  zIndex: activa ? 20 : antes || despues ? 10 : 0,
                  pointerEvents: activa ? "auto" : "none",
                }}
                transition={MUELLE_BARAJA}
              >
                <TarjetaOpcion
                  opcion={t}
                  cifras={cifras?.(t) ?? []}
                  acciones={accionesDePaso(t)}
                  aviso={aviso?.(t)}
                  viva={activa}
                />
              </motion.article>
            );
          })}
        </div>

        <div className="sai-car-mandos">
          <button type="button" className="sai-car-mando" onClick={() => mover(-1)} aria-label="Tema anterior">
            <Galon vuelta />
          </button>
          <span className="sai-car-cuenta">{actual + 1} de {largo}</span>
          <button type="button" className="sai-car-mando" onClick={() => mover(1)} aria-label="Tema siguiente">
            <Galon />
          </button>
        </div>
      </div>

      {/* ═══ EL PIE DE LOS PASOS ═══════════════════════════════════════════ */}
      {estrecho && pasoActual === 1 && (
        <div className="sai-car-paso-pie">
          <button
            type="button"
            className="sai-car-paso-boton"
            onClick={alAzar}
            disabled={girando || largo < 2}
          >
            {girando ? "Girando…" : "Al azar"}
          </button>
          <button
            type="button"
            className="sai-car-paso-boton sai-car-paso-boton-fuerte"
            onClick={() => setPasoActual(2)}
            disabled={girando}
          >
            Este tema
          </button>
        </div>
      )}

      {estrecho && pasoActual === 2 && (
        <div className="sai-car-paso-pie">
          <button
            type="button"
            className="sai-car-paso-boton"
            onClick={() => setPasoActual(1)}
          >
            Cambiar tema
          </button>
        </div>
      )}

      {estrecho && pasoActual === 3 && (
        <div className="sai-car-listo">
          <span className="sai-eyebrow">Paso 3 de 3</span>
          <h3 className="sai-car-listo-titulo">¿Estás listo?</h3>
          <p className="sai-car-listo-que">
            {tema.titulo}
            {pendiente ? ` · ${pendiente.texto}` : ""}
          </p>

          {/* «assertive» y no «polite»: el número cambia cada 800 ms y va a
              disparar algo. Un aviso cortés llegaría tarde. */}
          <div className="sai-car-cuenta-atras" aria-live="assertive" aria-atomic="true">
            {cuenta}
          </div>

          <div className="sai-car-paso-pie">
            <button
              type="button"
              className="sai-car-paso-boton"
              onClick={() => { setPendiente(null); setPasoActual(2); }}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="sai-car-paso-boton sai-car-paso-boton-fuerte"
              onClick={() => setCuenta(0)}
            >
              Empezar ya
            </button>
          </div>
        </div>
      )}

      {/* La región viva anuncia el cambio sin repetir la tarjeta entera: para
          quien no la ve, lo que cambió es qué tema está seleccionado. */}
      <p className="sai-car-aviso" aria-live="polite">
        {tema.titulo}. {dichas.map((c) => `${c.num}${c.uni ?? ""} ${c.pie}`).join(". ")}
        {tema.marca ? `. ${tema.marca}.` : "."}
      </p>
    </div>
    </MotionConfig>
  );
}

/** La cara de la tarjeta. Datos, no una foto. */
function TarjetaOpcion({
  opcion, cifras, acciones, aviso, viva,
}: {
  opcion: OpcionRuleta;
  cifras: Cifra[];
  acciones: Accion[];
  aviso?: string;
  viva: boolean;
}) {
  /*
   * ── LAS TARJETAS DE ATRÁS SON UNA SILUETA, NO UN TEXTO A MEDIO GAS ──────
   *
   * Se pintaban enteras al 40 % de opacidad. A ese nivel el título de la
   * tarjeta trasera SIGUE SIENDO LEGIBLE, así que caía justo encima del
   * título de la de delante y los dos se leían mezclados: «Generalidades y
   * farmacocinética» encima de «Sangre y hemostasia», con sus cifras y sus
   * botones asomando. Parecía un error de dibujado aunque estuviera hecho a
   * propósito.
   *
   * La pista de profundidad la dan la POSICIÓN, la ESCALA y el GIRO, que ya
   * estaban. El texto no aportaba nada a eso y sí quitaba legibilidad a lo
   * único que el alumno tiene que leer. Así que las de atrás se quedan en la
   * forma de la tarjeta y nada más.
   *
   * Al no haber texto que compita, la opacidad puede SUBIR: una silueta al
   * 55 % se lee como una carta detrás, mientras que al 40 se leía como una
   * mancha. El ajuste va en el `animate` de la baraja.
   */
  if (!viva) {
    return <div className="sai-car-cara" data-silueta="si" aria-hidden="true" />;
  }

  return (
    <div className="sai-car-cara">
      {(opcion.rotulo || opcion.marca) && (
        <div className="sai-car-cinta">
          <span className="sai-eyebrow">{opcion.rotulo}</span>
          {opcion.marca && <span className="sai-car-asesino">{opcion.marca}</span>}
        </div>
      )}

      <h3 className="sai-car-titulo">{opcion.titulo}</h3>
      <p className="sai-car-sub">{opcion.sub}</p>

      {/* El bloque de cifras solo existe si hay cifras. Un modo de práctica no
          tiene números que enseñar, y dejar el hueco con sus dos filos dibuja
          una caja vacía en mitad de la tarjeta. */}
      {cifras.length > 0 && (
        <div className="sai-car-cifras">
          {cifras.map((c) => (
            <span className="sai-car-cifra" key={c.pie}>
              <span className="sai-car-num">{c.num}</span>
              {c.uni && <span className="sai-car-uni">{c.uni}</span>}
              <span className="sai-car-pie">{c.pie}</span>
            </span>
          ))}
        </div>
      )}

      {/* Los botones solo se tabulan en la tarjeta viva: las de atrás están
          giradas y a media opacidad, y un blanco de teclado ahí manda el foco
          a algo que no se está mirando.

          El PRIMERO va en lima y los demás sobrios: el sistema pide una acción
          principal, y quien usa el componente decide cuál poniéndola primero. */}
      <div className="sai-car-acciones" style={cifras.length === 0 ? { marginTop: "var(--sai-espacio-5)" } : undefined}>
        {acciones.length === 0 ? (
          <p className="sai-car-vacio">{aviso ?? "Esto todavía no tiene contenido."}</p>
        ) : (
          acciones.map((a, i) => (
            <button
              key={a.texto}
              type="button"
              className={i === 0 ? "sai-car-boton" : "sai-car-boton sai-car-boton-sobrio"}
              tabIndex={viva ? 0 : -1}
              onClick={a.onClick}
            >
              {a.texto}
            </button>
          ))
        )}
      </div>
    </div>
  );
}

function Galon({ vuelta }: { vuelta?: boolean }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
         stroke="currentColor" strokeWidth="1.8"
         strokeLinecap="round" strokeLinejoin="round"
         style={vuelta ? { transform: "rotate(180deg)" } : undefined}>
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

/**
 * La hoja del carrusel.
 *
 * Solo lo que motion NO toca: colores, formas y estados de cursor. Las
 * posiciones las lleva motion, así que aquí no hay ni un «transform» de la
 * rueda ni de la baraja — dos motores moviendo lo mismo se pelean.
 *
 * Sin comillas invertidas: esto es una plantilla literal y una comilla
 * invertida la cerraría a media hoja. La convención son las angulares.
 */
const HOJA = `
/* ══ EL ARMAZÓN ══════════════════════════════════════════════════════════ */
.sai-car {
  display: grid;
  grid-template-columns: minmax(0, 4fr) minmax(0, 6fr);
  border-radius: var(--sai-radio-card);
  overflow: hidden;
  box-shadow: 0 0 0 1px var(--sai-color-filo);
  font-family: var(--sai-tipo-familia);
  /* El «touch-action» se fue A LA RUEDA. Aquí bloqueaba el desplazamiento
     vertical de TODA la caja —cabecera, tarjeta y botones incluidos—, y en el
     paso 2, donde ni siquiera hay rueda, dejaba la página sin poder bajar. */
}
.sai-car[data-arrastrando="si"] .sai-car-rueda { cursor: grabbing; }
/* Mientras se arrastra no se selecciona texto: en el escritorio, arrastrar
   sobre los nombres de los temas los iba pintando de azul. */
.sai-car[data-arrastrando="si"] * { user-select: none; }

/* ══ LA RUEDA ════════════════════════════════════════════════════════════
   El verde de la banda del pie de Zuno, no el azul del original. Va en su
   propio token porque «azul-900» SE INVIERTE en nocturno y la banda dejaría
   de ser la banda. */
.sai-car-rueda {
  position: relative;
  overflow: hidden;
  /* EL NAVEGADOR NO SE QUEDA CON EL GESTO. Sin esto, en el teléfono el dedo
     desplaza la página y el arrastre nunca llega: el navegador decide antes
     que nosotros y ya no suelta. «pan-x» deja pasar el barrido horizontal,
     que es el de «atrás». Solo aquí: fuera de la rueda, desplazar es
     desplazar. */
  touch-action: pan-x;
  cursor: grab;
  background: var(--sai-color-banda);
  min-height: 420px;
  padding: var(--sai-espacio-5);

}

/* ══ LOS TRES PASOS, SOLO EN EL TELÉFONO ═════════════════════════════════
   En escritorio no se dibuja nada de esto —el componente ni lo renderiza— y
   la rueda convive con la tarjeta como hasta ahora.

   Lo que hace el reparto es «display», no opacidad ni alto cero: una tarjeta
   escondida con opacidad sigue ocupando sitio y sigue siendo tabulable, y el
   alumno acabaría llegando con el teclado a botones que no ve.

   Y va con «display» y no con motion a propósito: motion escribe transform y
   opacity EN LÍNEA, y una consulta de medio no puede con un estilo en línea.
   Esa lección ya la pagó esta app con las tarjetas vecinas de la rueda. */
/* 860 y no 900: es EXACTAMENTE el corte de «useEstrecho», que es quien decide
   si hay pasos. Con dos números distintos, entre 861 y 900 la hoja recortaría
   una rueda que el componente sigue dibujando entera. */
@media (max-width: 860px) {
  .sai-car[data-paso="1"] .sai-car-baraja { display: none; }
  .sai-car[data-paso="2"] .sai-car-rueda,
  .sai-car[data-paso="2"] .sai-car-mandos { display: none; }
  .sai-car[data-paso="3"] .sai-car-rueda,
  .sai-car[data-paso="3"] .sai-car-mandos,
  .sai-car[data-paso="3"] .sai-car-baraja { display: none; }

  /* La caja baja de 420 a 300. En una pantalla de 800 px útiles, 420 eran más
     de la mitad dedicada a una superficie que se mueve debajo de lo que hay
     que leer. Con 300 caben cinco fichas, que es cuanto se puede mirar de
     golpe. */
  .sai-car-rueda { min-height: 300px; }
}

/* CON RELLENO PROPIO. La caja tiene esquina de 28 px y «overflow: hidden», así
   que un texto pegado al borde pierde su primera letra dentro de la curva: en
   el teléfono de Sairam se leía «ASO 1 DE 3». No se ve midiendo cajas —la
   medida daba x=24, correcta— solo mirando. */
.sai-car-paso-cabeza {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding: var(--sai-espacio-4) var(--sai-espacio-4) var(--sai-espacio-3);
}
.sai-car-paso-que {
  font-size: var(--sai-tipo-cuerpo);
  color: var(--sai-color-tinta);
}

.sai-car-paso-pie {
  display: flex;
  gap: var(--sai-espacio-3);
  padding: var(--sai-espacio-4);
}
.sai-car-paso-boton {
  flex: 1;
  min-height: var(--sai-espacio-tactil);
  padding: 0 var(--sai-espacio-4);
  border: 1px solid var(--sai-color-borde);
  border-radius: var(--sai-radio-pildora);
  background: var(--sai-color-papel);
  color: var(--sai-color-tinta);
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-cuerpo);
  cursor: pointer;
}
/* La lima solo RELLENA: contra blanco da 1.25:1, así que nunca es trazo ni
   texto. Encima va la tinta oscura del sistema, medida a 10.96:1. */
.sai-car-paso-boton-fuerte {
  border-color: transparent;
  background: var(--sai-degradado-accion);
  color: var(--sai-color-sobre-fuego);
}
.sai-car-paso-boton:disabled { opacity: .55; cursor: default; }
.sai-car-paso-boton:focus-visible {
  outline: none;
  box-shadow: var(--sai-sombra-foco);
}

/* ── «¿Estás listo?» ──────────────────────────────────────────────────── */
.sai-car-listo {
  text-align: center;
  padding: var(--sai-espacio-6) var(--sai-espacio-4);
}
.sai-car-listo-titulo {
  margin: 8px 0 0;
  font-size: var(--sai-tipo-display-m);
  font-weight: var(--sai-tipo-peso-display);
  color: var(--sai-color-tinta);
}
.sai-car-listo-que {
  margin: 8px 0 0;
  font-size: var(--sai-tipo-cuerpo);
  color: var(--sai-color-texto-medio);
}
/* La cifra manda en la pantalla porque es lo único que está pasando. Tabular
   para que el 3, el 2 y el 1 no muevan nada al sucederse. */
.sai-car-cuenta-atras {
  margin: var(--sai-espacio-5) 0;
  font-size: clamp(72px, 26vw, 128px);
  font-weight: var(--sai-tipo-peso-dato);
  letter-spacing: var(--sai-tipo-interletra-dato);
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-tinta);
}

.sai-car-velo {
  position: absolute;
  left: 0;
  right: 0;
  height: var(--sai-espacio-8);
  pointer-events: none;
  z-index: 2;
}
.sai-car-velo-arriba { top: 0; background: linear-gradient(to bottom, var(--sai-color-banda), transparent); }
.sai-car-velo-abajo  { bottom: 0; background: linear-gradient(to top, var(--sai-color-banda), transparent); }

/* EL ARO. Un círculo del diámetro de la rueda, con el eje fuera del panel por
   la izquierda: solo entra su canto derecho, que es justo por donde pasan las
   fichas. El filo es el mismo 40 % de blanco que ellas. */
.sai-car-aro {
  position: absolute;
  top: 50%;
  left: var(--sai-espacio-5);
  width: calc(var(--sai-car-radio) * 2);
  height: calc(var(--sai-car-radio) * 2);
  margin-top: calc(var(--sai-car-radio) * -1);
  margin-left: calc(var(--sai-car-radio) * -1);
  border-radius: 999px;
  /* 25 % y no 22: la banda pasó de verde oscuro a negro y el aro habría perdido
     presencia. Con 25 da 2.03 sobre negro, que es lo mismo que daba con 22
     sobre el verde (1.99). Es adorno —va «aria-hidden»— así que no tiene
     mínimo que cumplir; lo que se conserva es que se vea igual que antes. */
  border: 1px dashed color-mix(in srgb, var(--sai-color-sobre-banda) 25%, transparent);
  pointer-events: none;
}

/* La pista ancla a la IZQUIERDA y al centro vertical: ahí está el punto de la
   rueda que toca el panel, y desde ahí las fichas se van hacia el eje. */
.sai-car-pista {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center start;
  padding-inline: var(--sai-espacio-5);

  /* ── LAS FICHAS SE DISUELVEN, NO SE CORTAN ──────────────────────────────
     El eje de la rueda queda FUERA del panel, a la izquierda, así que una
     ficha que se retira hacia el eje tiene que salir por ese borde. Eso es
     correcto: es lo que hace que la rueda se lea como redonda.

     Lo que estaba mal era CÓMO salía. El «overflow: hidden» del panel la
     cortaba con un canto vertical perfecto, a media palabra. Una ficha
     partida en seco no se lee como «se está yendo»: se lee como un fallo de
     dibujado, y era el primer defecto que saltaba a la vista de toda la app.

     LA MÁSCARA VA AQUÍ Y NO EN EL PANEL. Puesta en «.sai-car-rueda»
     desvanecía también su FONDO, y la banda oscura se deshilachaba por los
     cuatro lados como una mancha. La pista no tiene fondo propio: solo
     contiene las fichas, que es exactamente lo que hay que desvanecer.

     Tramos asimétricos a propósito: 16 % por la izquierda —por donde se van
     de verdad— y 6 % por la derecha, que solo suaviza una ficha muy larga. */
  --sai-car-velo:
    linear-gradient(to right, transparent 0%, #000 16%, #000 94%, transparent 100%),
    linear-gradient(to bottom, transparent 0%, #000 12%, #000 88%, transparent 100%);
  -webkit-mask-image: var(--sai-car-velo);
  mask-image: var(--sai-car-velo);
  -webkit-mask-composite: source-in;
  mask-composite: intersect;
}

/* ── La ficha ───────────────────────────────────────────────────────────── */
.sai-car-ficha {
  grid-area: 1 / 1;
  display: flex;
  align-items: center;
  gap: var(--sai-espacio-2);
  /* Sin tope de ancho: una ficha que se retira hacia el eje sale del
     panel por la izquierda, y recortarla ahí la partiría a media palabra.
     El panel ya recorta con su «overflow: hidden». */
  max-width: none;
  height: var(--sai-espacio-tactil);
  white-space: nowrap;
  padding: 0 var(--sai-espacio-4);
  border-radius: 999px;
  /* 40 % y no 24: sobre la banda, el filo al 24 daba 2.12:1 y el mínimo de un
     objeto gráfico es 3. Al 40 son 3.47. */
  border: 1px solid color-mix(in srgb, var(--sai-color-sobre-banda) 40%, transparent);
  background: transparent;
  cursor: pointer;
  text-align: left;
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-cuerpo-s);
  color: color-mix(in srgb, var(--sai-color-sobre-banda) 70%, transparent);
  -webkit-tap-highlight-color: transparent;
  transition:
    background var(--sai-tiempo-hover) var(--sai-curva),
    border-color var(--sai-tiempo-hover) var(--sai-curva),
    color var(--sai-tiempo-hover) var(--sai-curva);
}
.sai-car-ficha[data-fuera="si"] { pointer-events: none; }
.sai-car-ficha-texto { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* El punto: apagado es un aro, encendido es sólido. */
.sai-car-punto {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 999px;
  box-shadow: inset 0 0 0 1px currentColor;
  transition: background var(--sai-tiempo-hover) var(--sai-curva);
}

/* LA ACTIVA VA EN LIMA, con la tinta oscura de la plantilla: la lima da
   1.25:1 contra blanco, así que solo rellena y solo aguanta texto oscuro.
   Medido: 10.96:1. */
.sai-car-ficha[data-activa="si"] {
  background: var(--sai-degradado-accion);
  border-color: var(--sai-degradado-accion);
  color: var(--sai-color-sobre-fuego);
}
.sai-car-ficha[data-activa="si"] .sai-car-punto { background: currentColor; }

@media (hover: hover) and (pointer: fine) {
  .sai-car-ficha:not([data-activa="si"]):hover {
    border-color: color-mix(in srgb, var(--sai-color-sobre-banda) 64%, transparent);
    color: var(--sai-color-sobre-banda);
  }
}

/* ══ LA BARAJA ═══════════════════════════════════════════════════════════ */
.sai-car-baraja {
  display: grid;
  grid-template-rows: 1fr auto;
  gap: var(--sai-espacio-4);
  padding: var(--sai-espacio-5);
  background: var(--sai-color-papel);
}

.sai-car-escena {
  position: relative;
  display: grid;
  place-items: center;
  min-height: 360px;
}

.sai-car-tarjeta {
  grid-area: 1 / 1;
  width: min(420px, 100%);
  box-sizing: border-box;
  border-radius: var(--sai-radio-card);
  background: var(--sai-color-superficie);
  box-shadow: 0 0 0 1px var(--sai-color-filo), var(--sai-sombra-3);
}

/* ── La cara ────────────────────────────────────────────────────────────── */
.sai-car-cara { padding: var(--sai-espacio-5); }
.sai-car-cinta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--sai-espacio-2);
  margin-bottom: var(--sai-espacio-4);
}
/* El énfasis del asesino es TIPOGRÁFICO y no cromático: terracota es color de
   estado y vive en el acuse de respuesta. Un tema que pesa x1.6 es una
   prioridad, no un error del alumno. */
.sai-car-asesino {
  font-size: var(--sai-tipo-cuerpo-s);
  font-weight: var(--sai-tipo-peso-titulo);
  color: var(--sai-color-tinta);
}

.sai-car-titulo {
  margin: 0;
  font-size: var(--sai-tipo-display-m);
  font-weight: 500;
  line-height: .95;
  letter-spacing: -.03em;
  color: var(--sai-color-tinta);
  text-wrap: balance;
}
.sai-car-sub {
  margin: var(--sai-espacio-3) 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-s-interlinea);
  color: var(--sai-color-apagado);
}

.sai-car-cifras {
  display: flex;
  gap: var(--sai-espacio-6);
  margin: var(--sai-espacio-5) 0;
  padding: var(--sai-espacio-4) 0;
  border-block: 1px solid var(--sai-color-filo);
}
.sai-car-cifra { display: flex; align-items: baseline; gap: 4px; flex-wrap: wrap; }
.sai-car-num {
  font-size: var(--sai-tipo-dato);
  font-weight: 300;
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-tinta);
}
.sai-car-uni { font-size: var(--sai-tipo-cuerpo-s); color: var(--sai-color-apagado); }
.sai-car-pie {
  flex-basis: 100%;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado-claro);
}

.sai-car-acciones { display: flex; flex-wrap: wrap; gap: var(--sai-espacio-2); }
.sai-car-vacio { margin: 0; font-size: var(--sai-tipo-cuerpo-s); color: var(--sai-color-apagado); }

.sai-car-boton {
  min-height: var(--sai-espacio-tactil);
  padding: 0 var(--sai-espacio-4);
  border: 0;
  border-radius: 999px;
  cursor: pointer;
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-cuerpo-s);
  background: var(--sai-degradado-accion);
  color: var(--sai-color-sobre-fuego);
  transition: transform var(--sai-tiempo-presion) var(--sai-curva);
}
.sai-car-boton-sobrio {
  background: var(--sai-color-superficie);
  color: var(--sai-color-tinta);
  box-shadow: inset 0 0 0 1px var(--sai-color-borde);
}
@media (hover: hover) and (pointer: fine) { .sai-car-boton:hover { transform: translateY(-1px); } }
.sai-car-boton:active { transform: translateY(0) scale(.995); }

/* ── Los mandos ─────────────────────────────────────────────────────────── */
.sai-car-mandos { display: flex; align-items: center; justify-content: center; gap: var(--sai-espacio-3); }
.sai-car-mando {
  display: grid;
  place-items: center;
  width: var(--sai-espacio-tactil);
  height: var(--sai-espacio-tactil);
  border: 0;
  border-radius: 999px;
  background: transparent;
  cursor: pointer;
  color: var(--sai-color-texto-medio);
  transition: background var(--sai-tiempo-hover) var(--sai-curva), color var(--sai-tiempo-hover) var(--sai-curva);
}
@media (hover: hover) and (pointer: fine) {
  .sai-car-mando:hover { background: var(--sai-color-superficie); color: var(--sai-color-tinta); }
}
.sai-car-cuenta {
  font-size: var(--sai-tipo-cuerpo-s);
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-apagado-claro);
}

/* La región viva no se ve, pero tiene que existir en el árbol para que el
   lector de pantalla la vigile: por eso se recorta y no se apaga. */
.sai-car-aviso {
  position: absolute;
  width: 1px; height: 1px;
  margin: -1px; padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* ── Estrecho ───────────────────────────────────────────────────────────── */
/* La rueda SIGUE SIENDO VERTICAL en el teléfono, y no pasa a una tira que se
   desplaza de lado. Dos motivos: el gesto que pidió Sairam es el mismo en las
   dos —el dedo hacia arriba y hacia abajo—, y una tira horizontal necesita su
   propio desplazamiento nativo, que pelearía con el arrastre. Solo baja de
   alto: 420 en un teléfono es media pantalla para elegir. */
@media (max-width: 860px) {
  /* «minmax(0, 1fr)» y NO «1fr» a secas. Es el mismo aviso que ya está escrito
     en «global.css» para las columnas de la app, y aquí la regla de móvil se lo
     había saltado mientras la de escritorio —minmax(0,4fr) minmax(0,6fr)— sí lo
     respetaba.
     «1fr» es «minmax(auto, 1fr)», y ese mínimo automático deja que un hijo
     ancho ESTIRE la pista por encima del contenedor. Medido en un viewport de
     390 px: la caja daba 342 y la baraja 375, o sea 33 px asomando por fuera,
     que es lo que en el teléfono de Sairam recortaba la «P» de «PASO 2 DE 3».
     La rueda no lo sufría porque su «overflow: hidden» ya le pone el mínimo a
     cero; la baraja es «visible» y sí arrastraba su ancho mínimo. */
  .sai-car { grid-template-columns: minmax(0, 1fr); }
  .sai-car-rueda { min-height: 260px; padding: var(--sai-espacio-4); }
  .sai-car-pista { padding-inline: var(--sai-espacio-4); }
  .sai-car-velo { height: var(--sai-espacio-6); }
  .sai-car-baraja { padding: var(--sai-espacio-4); }
  .sai-car-escena { min-height: 0; }
}

/* Lo de motion lo apaga «MotionConfig reducedMotion=user» en el componente.
   Aquí solo se apaga lo que es CSS y motion no toca. */
@media (prefers-reduced-motion: reduce) {
  .sai-car-ficha, .sai-car-boton, .sai-car-mando, .sai-car-punto { transition: none; }
  .sai-car-boton:active { transform: none; }
}
`;
