"use client";

import * as React from "react";
import { Marco, RUTA_DE_ZONA, zonaDesdeRuta, type Zona } from "@/components/app/marco";
import type { DestinoPractica } from "@/lib/practica";
import { Practica } from "@/components/app/practica";
import { Casos } from "@/components/app/casos";
import { Progreso } from "@/components/app/progreso";
import { Diagnostico } from "@/components/app/diagnostico";
import { Fallado } from "@/components/app/fallado";
import { Notas } from "@/components/app/notas";
import { Plan } from "@/components/app/plan";
import { Mesa } from "@/components/app/mesa";
import { Simulacros } from "@/components/app/simulacros";
import { armarAvisos, leerLeidos, fechaUltimoDiagnostico, sinLeer, AVISO_LEIDOS, type FalloPendiente } from "@/lib/avisos";
import { diasDeSemana, type Tarea } from "@/lib/plan";
import { Cuenta } from "@/components/app/cuenta";
import { Farmadle, CasoDelDia } from "@/components/app/farmadle";
import { Juegos, type Juego } from "@/components/app/juegos";
import { Practicar } from "@/components/app/practicar";
import { Memorama } from "@/components/app/memorama";
import { Muro } from "@/components/app/muro";
import { Repaso } from "@/components/app/repaso";
import { Contrarreloj } from "@/components/app/contrarreloj";
import { Modos, type Modo as ModoLibre } from "@/components/app/modos";
import { Chat } from "@/components/app/chat";
import { Guia } from "@/components/app/guia";
import { Recorrido, recorridoPendiente, marcarRecorridoVisto } from "@/components/app/recorrido";
import { CambiarMateria } from "@/components/app/cambiar-materia";
import { ConfigurarAsistente, type Perfil } from "@/components/app/perfil-ia";
import { Arranque, arranquePendiente, marcarArranqueHecho } from "@/components/app/arranque";
import { calcularDominio } from "@/lib/dominio";
import { cargarProgreso, leerProgreso, leerDias, AVISO_PROGRESO } from "@/lib/progreso";
import { EmptyState, Button } from "@/components/sai";
import { Pestanas } from "@/components/app/controles";
import { TEMARIO, filtroDeBloque, topicosDeBloque, leerBloque, guardarBloque, hayBloqueGuardado, materiasActivas, bloque as datosBloque, type Materia, type BloqueId } from "@/lib/temario";
import { ElegirBloque } from "@/components/app/bloque";
import { abrirBuscador } from "@/lib/buscador";
import { ElegirTema } from "@/components/app/elegir-tema";

/**
 * La app, sobre el sistema de diseño. Se monta en /app; la versión de HTML a
 * mano sigue viva y servida en /app-clasico por si hay que volver.
 *
 * El enrutado es el mismo que el `show()` de app.html: una zona a la vez, sin
 * historial ni URL propia por pantalla.
 */

/** Los tres modos de practicar teoría, como en app.html: escribir el fármaco,
 *  resolver de opción múltiple, o el juego. */
/* Farmadle salió de aquí: usa el BANCO COMPLETO, pero vivía bajo una pestaña
   rotulada «Cómo practicar este tema». El alumno entraba a Diuréticos, tocaba
   Farmadle, y le salía un fármaco de cualquier otro tema. Ahora vive en el
   índice de modos, que es donde están los que cruzan el temario. */
const MODOS = ["Escribir", "Opción múltiple"] as const;
type Modo = (typeof MODOS)[number];

export function Aplicacion({ zonaInicial = "Casos" }: { zonaInicial?: Zona }) {
  const [zona, setZona] = React.useState<Zona>(zonaInicial);
  const [materia, setMateria] = React.useState<Materia>("teoria");
  /* El examen que se prepara. Arranca por fecha —el primero que no pasó— y
     se lee del navegador en un efecto, no al inicializar: `localStorage` no
     existe en el servidor y leerlo en el render rompe la hidratación. */
  const [bloque, setBloque] = React.useState<BloqueId>("1P");
  /* La pregunta «¿qué examen preparas?»: se abre sola la primera vez —sin
     elección guardada— y después desde el riel o desde la barra de arriba. */
  const [eligiendoBloque, setEligiendoBloque] = React.useState(false);
  const [bloquePrimeraVez, setBloquePrimeraVez] = React.useState(false);
  React.useEffect(() => {
    setBloque(leerBloque());
    if (!hayBloqueGuardado()) { setBloquePrimeraVez(true); setEligiendoBloque(true); }
  }, []);
  const elegirBloque = React.useCallback((b: BloqueId) => {
    setBloque(b);
    guardarBloque(b);
    setEligiendoBloque(false);
    setBloquePrimeraVez(false);
  }, []);
  /* Lo que el bloque deja pasar, para cada pantalla. Se calcula una vez por
     cambio de bloque o materia, no en cada render de cada pantalla. */
  const filtro = React.useMemo(() => filtroDeBloque(bloque, materia), [bloque, materia]);
  const topicosBloque = React.useMemo(() => topicosDeBloque(bloque, materia), [bloque, materia]);
  const [destino, setDestino] = React.useState<DestinoPractica | null>(null);
  /* Qué modo está esperando tema. Null = no hay nadie esperando y Casos
     enseña sus cuatro tarjetas. */
  const [pidiendoTema, setPidiendoTema] = React.useState<null | "escribir" | "opcion">(null);
  const [modo, setModo] = React.useState<Modo>("Escribir");
  /** `null` = el índice de modos. Se limpia al salir de Práctica. */
  const [libre, setLibre] = React.useState<ModoLibre | null>(null);
  /** El día que el alumno tocó en el panel, para abrirlo en el Calendario. */
  const [diaPedido, setDiaPedido] = React.useState<string | null>(null);
  const [muro, setMuro] = React.useState(false);
  /* Sube en cada «Nueva sesión»: es la clave del Tutor. */
  const [sesion, setSesion] = React.useState(0);
  const [guia, setGuia] = React.useState(false);
  const [recorrido, setRecorrido] = React.useState(false);

  /*
   * La materia que PIDIÓ, todavía sin aplicar. El conmutador ya no cambia de
   * temario: abre la pregunta, y quien cambia es el «Sí».
   */
  const [materiaPedida, setMateriaPedida] = React.useState<Materia | null>(null);

  /* El juego abierto. `null` es el panel de juegos, igual que `libre` en
     Práctica: mismo patrón, para que las dos zonas se lean igual por dentro. */
  const [juego, setJuego] = React.useState<Juego | null>(null);
  /** `undefined` mientras se pregunta; `null` = nunca lo ha contestado. */
  const [perfil, setPerfil] = React.useState<Perfil | null | undefined>(undefined);
  /* Va PEGADO a `perfil` y no donde se usa: el efecto del recorrido lo lee, y
     ese efecto está más arriba en el archivo. Declararlo abajo lo dejaba fuera
     de sus dependencias y leído desde una zona muerta temporal. */
  const [perfilFallo, setPerfilFallo] = React.useState(false);
  const [configurar, setConfigurar] = React.useState(false);
  /** «Ahorita no». Dura lo que dure la sesión: sin perfil, vuelve a ofrecerse. */
  const [pospuesto, setPospuesto] = React.useState(false);
  /** El cuestionario de arranque. Se decide en un efecto porque lee
   *  localStorage: leerlo al renderizar rompe la hidratación —el servidor no
   *  lo tiene— y React repinta con un aviso en consola. */
  const [saludo, setSaludo] = React.useState(false);

  /**
   * La guía espera a que se sepa si hay perfil.
   *
   * Con dependencias vacías se abría AL MONTAR, cuando `perfil` todavía es
   * `undefined` y ninguna de las dos salidas tempranas aplica. El alumno nuevo
   * veía, en menos de un segundo: la app entera con un modal encima → el
   * cuestionario reemplazando la pantalla → la app otra vez → y el mismo modal
   * de nuevo, porque `guia` seguía en `true`.
   *
   * Cuatro pantallas en el primer segundo de uso. Parece que algo se rompió.
   */
  React.useEffect(() => {
    // `undefined` es «todavía no sé»; con el fallo marcado ya se sabe que no
    // se va a saber, y el recorrido no tiene por qué quedarse esperando.
    if (perfil === undefined && !perfilFallo) return;
    /*
     * EL RECORRIDO VA PRIMERO, Y LA GUÍA SOLO SI YA SE VIO.
     *
     * Las dos responden a preguntas distintas. El recorrido dice DÓNDE está
     * cada cosa señalando el botón de verdad; la guía dice QUÉ significan el
     * dominio, los seis niveles y el plan gratis. Un alumno que abre la app por
     * primera vez necesita lo primero: seis párrafos delante de una pantalla
     * que aún no entiende no se leen.
     *
     * Se abren en orden y nunca a la vez —dos capas modales encima de la misma
     * pantalla es un callejón—, y el recorrido termina ofreciendo la guía a
     * quien quiera el detalle.
     */
    /*
     * SOLO EL RECORRIDO. LA GUÍA YA NO SE ABRE SOLA.
     *
     * Sairam: «al entrar, que quite el panel que aparece largo de Cómo usar
     * s.ai lab». Es este —`Modal title="Cómo funciona s.ai"`, seis párrafos y
     * la escala de niveles— y se abría solo al segundo arranque.
     *
     * No se borra: sigue en Ayuda y en Cuenta, para quien la busque. Lo que se
     * quita es que se plante delante de alguien que solo venía a estudiar. El
     * recorrido se queda porque hace otra cosa —señala DÓNDE está cada botón,
     * en una tarjeta pequeña— y dura ocho toques.
     */
    if (recorridoPendiente()) setRecorrido(true);
  }, [perfil, perfilFallo]);

  /**
   * El arranque NO depende del perfil de la IA.
   *
   * Aquí había `if (perfil !== null) return;`, heredado de la bienvenida vieja,
   * que solo saludaba a quien nunca había configurado el asistente. Este
   * cuestionario pregunta por el ESTUDIO —materia, guía, meta— y eso no tiene
   * nada que ver: atado a aquello, un alumno con perfil hecho no lo vería
   * nunca y la app abriría sin saber qué materia quiere.
   *
   * Corregí la puerta del render y se me pasó ESTE efecto, que es el que la
   * abre. Van tres veces hoy que cambio uno de los dos mecanismos que sostienen
   * algo y doy el trabajo por hecho.
   *
   * Dependencias vacías: solo lee `localStorage`, y eso se hace una vez al
   * montar. En el render rompería la hidratación, porque el servidor no lo
   * tiene.
   */
  React.useEffect(() => {
    /*
     * MANDA LA CUENTA, NO EL NAVEGADOR.
     *
     * Sairam: «quita el cuestionario de cuando alguien inicia sesión, quiero
     * que salga una vez y ya, en el nuevo estudiante nada más».
     *
     * Aquí solo se leía `localStorage`, y eso NO es «una vez»: es una vez por
     * navegador. El mismo alumno lo volvía a ver en el celular, en otra
     * computadora, en una ventana privada o al limpiar el sitio. Yo mismo me
     * lo topé cuatro veces esta semana probando en otro puerto — otro origen,
     * otro `localStorage`.
     *
     * La señal buena ya existía y no hacía falta tocar la base: al terminar,
     * el propio cuestionario manda `{ anio, alta: true }` a `/api/perfil`, y
     * el servidor sella `alta_en`. Si esa fecha está, este alumno ya pasó por
     * aquí, en el aparato que sea.
     *
     * `localStorage` se conserva como atajo: evita el parpadeo mientras la
     * consulta viaja, y es la única respuesta posible si la red falla. Pero
     * quien decide es el servidor.
     */
    let vivo = true;
    if (!arranquePendiente()) return;          // ya contestó AQUÍ: ni preguntar
    setSaludo(true);                            // se pinta ya, sin esperar
    void fetch("/api/perfil")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!vivo) return;
        // Ya se dio de alta en otro aparato: se cierra y se marca en este.
        if (d?.perfil?.alta_en) { setSaludo(false); marcarArranqueHecho(); }
      })
      .catch(() => {
        /* Sin red no se decide nada: se queda lo que ya se pintó. Cerrarlo
           aquí dejaría a un alumno NUEVO sin elegir materia. */
      });
    return () => { vivo = false; };
  }, []);

  // El cuestionario del asistente se lanza solo al alumno que nunca lo
  // contestó. Se distingue «no tiene perfil» de «lo dejó vacío»: quien ya pasó
  // por ahí y prefirió no decir nada no tiene por qué volver a verlo.
  //
  // Si la consulta falla, no se lanza nada. Un cuestionario que aparece por un
  // error de red delante de alguien que ya lo contestó se siente roto, y el
  // costo de no lanzarlo es que configure después desde Cuenta.
  /*
   * EL COMENTARIO DE ARRIBA DECÍA LA VERDAD Y EL CÓDIGO HACÍA LO CONTRARIO.
   *
   * «Si la consulta falla, no se lanza nada» — pero el `catch` ponía
   * `setPerfil(null)`, y `null` es justo lo que abre el cuestionario. Con la
   * red caída se veía en un segundo: la app arrancaba del caché del service
   * worker y lo primero que enseñaba era el asistente de seis pasos, que
   * además no se puede guardar sin red.
   *
   * Es el mismo defecto que la fase 5 corrigió en cinco pantallas —«decían
   * que el tema no tenía contenido cuando lo que había caído era el wifi»— y
   * que aquí sobrevivió porque solo se ve sin conexión.
   *
   * Ahora un fallo deja el perfil en DESCONOCIDO, que no es lo mismo que
   * vacío: no se lanza el cuestionario, y el recorrido sí puede seguir su
   * camino en vez de quedarse esperando para siempre a una respuesta que no
   * va a llegar.
   */
  React.useEffect(() => {
    let vivo = true;
    fetch("/api/perfil-ia", { cache: "no-store" })
      .then((r) => {
        // Un 401 o un 500 tampoco significan «no tiene perfil».
        if (!r.ok) throw new Error("no_ok");
        return r.json();
      })
      .then((d) => { if (vivo) setPerfil(d ? d.perfil : null); })
      .catch(() => { if (vivo) setPerfilFallo(true); });
    return () => { vivo = false; };
  }, []);

  // El progreso viene de la cuenta. También sube lo que quedara pendiente y
  // migra, una sola vez, lo que este navegador tuviera de antes.
  React.useEffect(() => { void cargarProgreso(); }, []);

  // Cambiar de zona arranca desde arriba, como el show() de app.html. Sin
  // esto, entrar a practicar desde el panel abría la viñeta a media pantalla.
  React.useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [zona, destino]);

  // Para el mensaje de WhatsApp del muro: el promedio simple de lo practicado.
  // El ponderado (asesinos ×1.6) vive en Progreso, que sí consulta el banco.
  /* Los temas del banco, de las DOS materias y sin repetidos: una nota de
     warfarina no sabe si eso era teoría o lab. Se calcula una vez —el temario
     es estático— y no en cada render de Notas. */
  const temasDelBanco = React.useMemo(() => {
    const out = new Set<string>();
    for (const id of materiasActivas())
      for (const t of TEMARIO[id].topicos) for (const tema of t.temas) out.add(tema);
    return [...out].sort((a, b) => a.localeCompare(b, "es"));
  }, []);

  /* Los de la materia Y del bloque que se está estudiando, y solo esos: el
     plan reparte la semana del examen que se tiene enfrente. Mezclar teoría
     y lab, o los tres parciales, daría una semana que no corresponde a
     ningún examen. */
  const temasDeLaMateria = React.useMemo(
    () => [...new Set(topicosBloque.flatMap((t) => t.temas))],
    [topicosBloque],
  );

  /*
   * LA CUENTA DE LA CAMPANA.
   *
   * Se calcula aquí y no en la barra porque la barra se remonta con cada zona y
   * pediría lo mismo cada vez. Aquí es una vez por sesión, y se rehace cuando
   * el progreso cambia —que es cuando puede aparecer un fallo nuevo—.
   *
   * Son dos peticiones de más al arrancar y hay que decirlo: es el precio de
   * que el punto NO mienta. Un punto calculado con lo que ya estaba cargado se
   * equivocaría justo en el caso que importa, el del alumno que acaba de
   * fallar algo en otro dispositivo.
   */
  const [avisos, setAvisos] = React.useState(0);
  React.useEffect(() => {
    let vivo = true;
    const contar = () => {
      const semana = diasDeSemana(0);
      Promise.all([
        fetch("/api/progreso?fallados=1").then((r) => (r.ok ? r.json() : { fallados: [] }))
          .then((d: { fallados?: FalloPendiente[] }) => d.fallados ?? []).catch(() => []),
        fetch(`/api/plan?dias=${semana.join(",")}`, { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : { tareas: [] }))
          .then((d: { tareas?: Tarea[] }) => d.tareas ?? []).catch(() => []),
      ]).then(([fallados, tareas]) => {
        if (!vivo) return;
        setAvisos(sinLeer(armarAvisos({
          fallados, tareas, dias: leerDias(), progreso: leerProgreso(),
          ultimoDiagnostico: fechaUltimoDiagnostico(), leidos: leerLeidos(),
        })));
      }).catch(() => {});
    };
    /* Marcar un aviso como leído NO vuelve a pedir nada: la pantalla que lo
       marcó manda la cuenta nueva, porque ya la sabe. */
    const desdeLaPantalla = (e: Event) => {
      const n = (e as CustomEvent<number>).detail;
      if (typeof n === "number") setAvisos(n);
    };
    contar();
    window.addEventListener(AVISO_PROGRESO, contar);
    window.addEventListener(AVISO_LEIDOS, desdeLaPantalla);
    return () => {
      vivo = false;
      window.removeEventListener(AVISO_PROGRESO, contar);
      window.removeEventListener(AVISO_LEIDOS, desdeLaPantalla);
    };
  }, []);

  const abrirMuro = React.useCallback(() => setMuro(true), []);

  /*
   * EL RESUMEN DEL MURO, y por qué `muro` es una dependencia de verdad.
   *
   * `leerProgreso()` no es estado de React: lee la copia en memoria que
   * `progreso.ts` mantiene al día. Así que este cálculo no depende de nada que
   * React vigile — depende de CUÁNDO se hace, y el momento que importa es
   * justo cuando el muro se abre, para que el mensaje de WhatsApp lleve el
   * dominio de ese instante y no el de cuando se montó la app.
   *
   * `exhaustive-deps` no puede saberlo y avisa de que `muro` «sobra». Era el
   * único aviso del build de producción. Se silencia aquí, con el motivo
   * escrito, en vez de quitar la dependencia y romper el dato.
   */
  const resumen = React.useMemo(() => {
    const { general, filas } = calcularDominio(leerProgreso(), new Set<string>());
    return { general, foco: filas[0]?.tema ?? null };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [muro]);

  /**
   * Escribe la dirección de una zona sin tocar nada más.
   *
   * Existe aparte de `irA` porque hay dos entradas que NO pueden pasar por
   * `irA`: abrir un tema desde el temario y entrar al Farmadle desde la barra.
   * Las dos acaban de poner el destino o el modo, y `irA` los limpiaría —es su
   * trabajo: llevar a la PORTADA de la zona—. Necesitan cambiar de zona
   * conservando lo que traen, y aun así dejar su huella en el historial.
   */
  const empujarRuta = React.useCallback((z: Zona) => {
    if (typeof window === "undefined") return;
    if (window.location.pathname === `/app/${RUTA_DE_ZONA[z]}`) return;
    window.history.pushState(null, "", `/app/${RUTA_DE_ZONA[z]}`);
  }, []);

  /*
   * EL BOTÓN ATRÁS.
   *
   * `irA` escribe la dirección con `pushState`; esto escucha cuando el
   * navegador la deshace. Va con `pushState` y no con el enrutador de Next a
   * propósito: `router.push` desmontaría el árbol y con él los quince estados
   * que esta pantalla comparte entre zonas —el tema elegido, el modo, el juego
   * abierto—. Aquí la dirección cambia y el árbol se queda donde está, que es
   * exactamente lo que hace falta.
   */
  React.useEffect(() => {
    const atras = () => {
      const ruta = window.location.pathname.split("/")[2];
      setZona(zonaDesdeRuta(ruta));
    };
    window.addEventListener("popstate", atras);
    return () => window.removeEventListener("popstate", atras);
  }, []);

  /**
   * Practicar un tema concreto, desde Diagnóstico o desde Lo fallado.
   *
   * Va aparte de `irA` porque `irA` limpia el destino —es lo que hace que
   * tocar «Casos» en el riel te devuelva al índice de modos y no te reabra el
   * tema de la vez pasada—. Aquí el destino es justo lo que hay que conservar.
   */
  function practicarTema(tema?: string) {
    /* `DestinoPractica` pide el título con el que se rotula la sesión, los
       temas del banco con los que se arma, y cuántos elementos hay. El número
       lo cuenta la propia pantalla de Práctica cuando es `null`; aquí solo
       hace falta decir QUÉ tema. */
    setDestino(
      tema
        ? { materia, titulo: tema, temas: [tema], disponibles: null }
        : null,
    );
    setLibre(null);
    setZona("Casos");
    empujarRuta("Casos");
  }

  function irA(z: Zona) {
    /*
     * TOCAR «PRÁCTICA» ESTANDO YA EN PRÁCTICA VUELVE A LA RULETA.
     *
     * La condición era `z !== "Casos"`, así que entrar a Repaso dejaba el
     * riel muerto: el icono seguía encendido, se podía tocar, y no pasaba
     * nada. La única salida era el botón «Salir» del pie de la pantalla, y
     * quien no lo veía se quedaba dando vueltas dentro de un modo.
     *
     * La regla ahora es la que el riel promete: tocar un destino te lleva a su
     * portada. En Práctica, la portada es la ruleta de modos.
     */
    const volviendo = z === zona;
    setZona(z);

    /*
     * La dirección acompaña a la zona. `pushState` y no `replaceState`: cada
     * zona deja su huella, así que atrás devuelve a la anterior en vez de
     * sacar de la app.
     *
     * Volver a tocar el destino donde ya estás NO empuja nada: si lo hiciera,
     * tocar «Práctica» tres veces para salir de un modo dejaría tres entradas
     * idénticas en el historial y habría que pulsar atrás tres veces para
     * salir de la misma pantalla.
     */
    if (!volviendo) empujarRuta(z);
    // El día pedido era del Calendario, que se fue con el cambio de
    // navegación. Se limpia siempre porque ya nadie lo pone.
    setDiaPedido(null);
    if (z !== "Casos" || volviendo) { setDestino(null); setLibre(null); }
    /* Misma regla en Juegos: tocar el destino estando dentro de una partida
       devuelve al panel. Sin esto el riel queda muerto ahí igual que quedaba en
       Práctica, y la única salida es el botón del pie. */
    if (z !== "Juegos" || volviendo) setJuego(null);
  }

  // Antes que nada: el alumno nuevo configura su asistente. Va antes del marco
  // porque no es una zona más — es la pantalla completa, sin navegación que
  // invite a irse a la mitad.
  // Sin `perfil === null`: esa condición era de la bienvenida vieja, que solo
  // saludaba a quien nunca había contestado el cuestionario del asistente. El
  // arranque pregunta por el ESTUDIO —materia, guía, meta— y eso no tiene nada
  // que ver con si configuró la IA. Atado a aquello, un alumno con perfil
  // hecho nunca lo vería y la app abriría sin saber qué materia quiere.
  if (saludo && !configurar) {
    return (
      <Arranque
        onListo={({ materia: m, verGuia, verDiagnostico }) => {
          // La materia elegida se aplica de una vez: es la única respuesta que
          // cambia lo que se ve en el siguiente segundo.
          setMateria(m);
          // La guía se pide aquí y no se deja al efecto de `guiaPendiente`:
          // ese ya corrió al montar, antes de que existiera esta respuesta.
          if (verGuia) setGuia(true);
          /* El diagnóstico manda sobre la guía: quien acaba de decir que sí
             quiere empezar a contestar, no ver cuatro pantallas antes. La guía
             sigue pendiente y sale sola al volver. */
          if (verDiagnostico) irA("Diagnóstico");
          setSaludo(false);
        }}
      />
    );
  }
  if (perfil === null && !pospuesto && !configurar) {
    return (
      <ConfigurarAsistente
        inicial={null}
        onListo={(p) => setPerfil(p)}
        onSaltar={() => setPospuesto(true)}
      />
    );
  }
  if (configurar) {
    return (
      <ConfigurarAsistente
        inicial={perfil ?? null}
        onListo={(p) => { setPerfil(p); setConfigurar(false); }}
      />
    );
  }

  let cuerpo: React.ReactNode;

  /* «Casos» es la antigua «Práctica». Lo que se fue con el cambio de
     navegación es TEMARIO, que era la portada y el sitio donde se elegía el
     tema antes de practicarlo: en el prototipo la sesión se arma sola, así
     que Casos entra por su índice de modos y el tema llega desde Diagnóstico
     o desde Lo fallado. `temario.tsx` se borró: llevaba meses sin puerta. */
  if (zona === "Casos") {
    if (!destino) {
      /**
       * Sin tema: el índice de los cinco modos.
       *
       * Antes eran dos pestañas con dos palabras cada una, y tres de los cinco
       * modos —incluido «Escribir el fármaco», el insignia— no se podían
       * alcanzar desde la navegación: solo aparecían al entrar por una fila del
       * temario, donde además caías en uno por omisión sin enterarte de que
       * había tres.
       */
      if (libre === null && pidiendoTema) {
        cuerpo = (
          <ElegirTema
            materia={materia}
            bloque={bloque}
            modo={pidiendoTema === "escribir" ? "Escribir el fármaco" : "Opción múltiple"}
            onElegir={(t) => {
              setDestino({ materia, titulo: t.titulo, temas: t.temas, conceptos: t.conceptos, disponibles: null });
              setPidiendoTema(null);
            }}
            onVolver={() => setPidiendoTema(null)}
          />
        );
      } else if (libre === null) {
        cuerpo = (
          <Modos
            rotulo={datosBloque(bloque).nombre}
            onSimulacros={() => irA("Exámenes Simulacros")}
            onElegir={(m, pideTema) => {
              /* LOS DOS QUE NECESITAN TEMA ABREN EL BUSCADOR.
                 Antes mandaban al Temario, que era el selector. Al salir
                 Temario del riel, el renombrado mecánico dejó esto en
                 `irA("Casos")` — y como ya estás EN Casos, era navegar a uno
                 mismo: el botón «Elegir tema» no hacía absolutamente nada.
                 Medido en el navegador antes de arreglarlo.

                 El buscador de la barra es el selector de tema desde entonces,
                 así que ahí es donde tiene que llevar. */
              if (pideTema) {
                setModo(m === "escribir" ? "Escribir" : "Opción múltiple");
                /* Antes esto llamaba a `abrirBuscador()`, que manda el foco a
                   la barra de arriba. En un teléfono eso es tocar una tarjeta
                   grande y aparecer en un campo de tres milímetros con el
                   teclado encima. Ahora el tema se elige aquí mismo. */
                setPidiendoTema(m === "escribir" ? "escribir" : "opcion");
                return;
              }
              setLibre(m);
            }}
          />
        );
      } else if (libre === "contrarreloj") {
        cuerpo = (
          <Contrarreloj
            materia={materia}
            topicos={topicosBloque}
            filtro={filtro.enBloque}
            onSalir={() => setLibre(null)}
            onMuro={abrirMuro}
          />
        );
      } else if (libre === "farmadle") {
        cuerpo = <Farmadle onSalir={() => setLibre(null)} />;
      } else if (libre === "dxdle") {
        cuerpo = <CasoDelDia onSalir={() => setLibre(null)} />;
      } else {
        cuerpo = (
          <Repaso
            materia={materia}
            topicos={topicosBloque}
            filtro={filtro.enBloque}
            onTemario={() => setLibre(null)}
            onMuro={abrirMuro}
          />
        );
      }
    } else if (destino.materia === "lab") {
      // Lab es cálculo: siempre casos con incisos, no hay modo de escribir.
      cuerpo = (
        <Casos
          key={`lab-${destino.titulo}`}
          banco="CASOS"
          temas={destino.temas}
          titulo={destino.titulo}
          onSalir={() => irA("Casos")}
          onMuro={abrirMuro}
        />
      );
    } else {
      cuerpo = (
        <>
          <div style={{ marginBottom: 20 }}>
            <Pestanas
              items={MODOS}
              value={modo}
              onChange={(m) => setModo(m as Modo)}
              etiqueta="Cómo practicar este tema"
            />
          </div>
          {modo === "Escribir" && (
            <Practica
              key={`esc-${destino.titulo}`}
              temas={destino.temas}
              titulo={destino.titulo}
              onSalir={() => irA("Casos")}
              onMuro={abrirMuro}
            />
          )}
          {modo === "Opción múltiple" && (
            <Casos
              key={`mul-${destino.titulo}`}
              banco="CASOS_TEORIA"
              temas={destino.temas}
              conceptos={destino.conceptos}
              titulo={destino.titulo}
              onSalir={() => irA("Casos")}
              onMuro={abrirMuro}
            />
          )}
        </>
      );
    }
  } else if (zona === "Practicar") {
    /* La portada del destino: las cinco formas de practicar. La materia pasa
       por la misma pregunta de confirmación que el riel. */
    cuerpo = (
      <Practicar
        onElegir={irA}
        onTema={(t) => {
          /* Igual que elegir en la rueda de temas: el destino lleva el título,
             los temas del banco y los conceptos de la sesión. */
          setDestino({ materia, titulo: t.titulo, temas: t.temas, conceptos: t.conceptos, disponibles: null });
          setLibre(null);
          setZona("Casos");
          empujarRuta("Casos");
        }}
        materia={materia}
        onMateria={(m) => { if (m !== materia) setMateriaPedida(m); }}
        bloque={bloque}
        nombre={perfil?.nombre}
      />
    );
  } else if (zona === "Tutor") {
    cuerpo = <Chat key={sesion} onMuro={abrirMuro} onZona={irA} />;
  } else if (zona === "Juegos") {
    /*
     * Los juegos viven aquí, no en Práctica. El Farmadle y el Caso del día
     * siguen siendo los mismos componentes —no hay copias— y el Memorama es
     * nuevo. Volver del juego devuelve al panel, no a Temario: quien acaba una
     * partida casi siempre quiere otra o la de al lado.
     */
    if (juego === "farmadle") {
      cuerpo = <Farmadle onSalir={() => setJuego(null)} />;
    } else if (juego === "dxdle") {
      cuerpo = <CasoDelDia onSalir={() => setJuego(null)} />;
    } else if (juego === "memorama") {
      cuerpo = <Memorama onSalir={() => setJuego(null)} />;
    } else {
      cuerpo = <Juegos onElegir={(j) => setJuego(j)} />;
    }
  } else if (zona === "Diagnóstico") {
    cuerpo = (
      <Diagnostico
        /* Lab es cálculo con incisos y teoría es opción múltiple; el
           diagnóstico usa el banco de la materia que se está estudiando, igual
           que Casos. */
        banco={materia === "lab" ? "CASOS" : "CASOS_TEORIA"}
        filtro={filtro}
        onPracticar={(tema) => practicarTema(tema)}
        onPlan={() => irA("Plan semanal")}
      />
    );
  } else if (zona === "Lo fallado") {
    cuerpo = <Fallado onRepasar={(tema) => practicarTema(tema)} filtro={filtro} parcial={datosBloque(bloque).nombre} />;
  } else if (zona === "Notas") {
    /* Los temas del banco, para que la nota pueda colgar de uno. Se pasan las
       DOS materias: una nota de warfarina no sabe si eso era teoría o lab. */
    cuerpo = <Notas temas={temasDelBanco} />;
  } else if (zona === "Plan semanal") {
    /* El plan SÍ se guarda, y el porqué del cambio está en `lib/plan.ts`: la
       versión derivada no podía palomear a mano, ni mover una tarea, ni —la que
       decidió— agendar repetición espaciada, porque no sabía CUÁNDO fallaste. */
    cuerpo = (
      <Plan
        temas={temasDeLaMateria}
        onPracticar={(tema) => practicarTema(tema)}
        onFallado={() => irA("Lo fallado")}
        onDiagnostico={() => irA("Diagnóstico")}
      />
    );
  } else if (zona === "Exámenes Simulacros") {
    /* Los exámenes completos con tiempo. El muro lo pone `/api/simulacros`;
       la pantalla solo abre el modal de planes. */
    cuerpo = <Simulacros onMuro={abrirMuro} bloque={bloque} onBloque={elegirBloque} onZona={irA} />;
  } else if (zona === "Mesa") {
    cuerpo = <Mesa />;
  } else if (zona === "Progreso") {
    cuerpo = <Progreso onPracticar={() => irA("Casos")} onMuro={abrirMuro} filtro={filtro} parcial={datosBloque(bloque).nombre} />;
  } else {
    cuerpo = (
      <Cuenta
        onMuro={abrirMuro}
        onGuia={() => {
          // Desde Cuenta se vuelve a ver el recorrido: quien lo pide suele
          // estar buscando dónde estaba algo, no qué significa el dominio.
          // La guía escrita sigue a un toque, al final del recorrido.
          marcarRecorridoVisto();
          setRecorrido(true);
        }}
        onAsistente={() => setConfigurar(true)}
        onZona={irA}
      />
    );
  }


  return (
    <>
    <Marco
      zona={zona}
      avisos={avisos}
      onZona={irA}
      onTema={practicarTema}
      /* «Nueva sesión»: al Tutor con el hilo limpio. La clave del componente
         es lo que lo vacía — remontarlo es más honesto que exponer un `reset`
         que habría que acordarse de llamar entero. */
      onNuevaSesion={() => { setSesion((n) => n + 1); irA("Tutor"); }}
      onAyuda={() => { marcarRecorridoVisto(); setRecorrido(true); }}
      materia={materia}
      bloque={bloque}
      onElegirBloque={() => setEligiendoBloque(true)}
      onBloque={elegirBloque}
      onMateria={(m) => {
        // Pulsar el lado en el que ya estás no es un cambio, y preguntar por
        // algo que no va a pasar entrena a confirmar sin leer.
        if (m === materia) return;
        setMateriaPedida(m);
      }}
      /*
       * EL PANEL LATERAL SE FUE CON LA NAVEGACIÓN DEL PROTOTIPO.
       *
       * Era la columna de 320 px con la cuenta regresiva al parcial y el mini
       * calendario del mes. En el prototipo esa información no vive en una
       * columna fija: está en la FRANJA del inicio del Tutor —reloj, frase del
       * minuto y calendario—, y desaparece en cuanto empiezas a escribir.
       *
       * `panel.tsx` sigue en el repo y sigue compilando. Volver a enseñarlo es
       * devolverle esta prop.
       */
      onFarmadle={() => {
        // Se entra desde donde estés y sin arrastrar destino: si venías de un
        // tema, el Farmadle no tiene nada que ver con él.
        setDestino(null);
        setLibre("farmadle");
        setZona("Casos");
        empujarRuta("Casos");
      }}
    >
      {cuerpo}
    </Marco>

    {/*
      LAS TRES CAPAS VAN FUERA DE «Marco», por lo mismo.

      Estaban dentro, o sea dentro de `.sai-contenido`, y su velo no cubría ni
      el riel ni la barra de arriba: con un modal abierto se podía cambiar de
      zona pulsando por encima de él. Comprobado —`elementFromPoint` sobre la
      barra devolvía `sai-barra-caja` con la guía abierta—.

      En el MURO eso importa más: un muro que se rodea no es un muro. No es un
      agujero de seguridad —el recorte del banco lo hace `/api/contenido` en el
      servidor y no una capa de la interfaz— pero sí es una promesa rota en
      pantalla.
    */}

    {/*
      EL RECORRIDO VA FUERA DE «Marco», Y ESO ES LO QUE LO ARREGLA.

      Estaba dentro, como hermano de `cuerpo`, y React lo colocaba en
      `.sai-contenido`. Ahí su `z-index: 60` no compite contra el riel (25) ni
      contra el encabezado (20): quedan en el contexto de apilamiento de
      arriba, y `.sai-contenido` crea el suyo con la animación de cruce.

      Se veía en la captura de Sairam y se reprodujo aquí: la tarjeta parecía
      cortada por la izquierda —estaba DEBAJO del riel— y el velo no atenuaba
      ni la barra de arriba ni los botones que el recorrido está señalando. Un
      foco que no puede pintar por encima de lo que señala no señala nada.

      Medir no lo cazaba: la tarjeta estaba en x=12, ancho 300, dentro de la
      ventana. La geometría era correcta; el orden de pintado, no. Eso solo lo
      enseña una captura.
    */}
    <Recorrido
      abierto={recorrido}
      onCerrar={() => setRecorrido(false)}
      onVerDetalle={() => setGuia(true)}
    />
    <ElegirBloque
      abierto={eligiendoBloque}
      bloque={bloque}
      primeraVez={bloquePrimeraVez}
      onElegir={elegirBloque}
      onCerrar={() => setEligiendoBloque(false)}
    />
    <CambiarMateria
      desde={materia}
      hacia={materiaPedida}
      onCancelar={() => setMateriaPedida(null)}
      onConfirmar={() => {
        if (materiaPedida) setMateria(materiaPedida);
        setMateriaPedida(null);
      }}
    />
    <Guia abierta={guia} onCerrar={() => setGuia(false)} />
    <Muro
      abierto={muro}
      onCerrar={() => setMuro(false)}
      dominio={resumen.general}
      foco={resumen.foco}
    />
    </>
  );
}
