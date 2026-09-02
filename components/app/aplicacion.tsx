"use client";

import * as React from "react";
import { Marco, RUTA_DE_ZONA, zonaDesdeRuta, type Zona } from "@/components/app/marco";
import { Temario, type DestinoPractica } from "@/components/app/temario";
import { Practica } from "@/components/app/practica";
import { Casos } from "@/components/app/casos";
import { Progreso } from "@/components/app/progreso";
import { Panel } from "@/components/app/panel";
import { Agenda } from "@/components/app/agenda";
import { Flashcards } from "@/components/app/flashcards";
import { Cuenta } from "@/components/app/cuenta";
import { Farmadle } from "@/components/app/farmadle";
import { Juegos, type Juego } from "@/components/app/juegos";
import { Memorama } from "@/components/app/memorama";
import { Dxdle } from "@/components/app/dxdle";
import { Muro } from "@/components/app/muro";
import { Repaso } from "@/components/app/repaso";
import { Contrarreloj } from "@/components/app/contrarreloj";
import { Modos, type Modo as ModoLibre } from "@/components/app/modos";
import { Chat } from "@/components/app/chat";
import { Guia, guiaPendiente } from "@/components/app/guia";
import { Recorrido, recorridoPendiente, marcarRecorridoVisto } from "@/components/app/recorrido";
import { CambiarMateria } from "@/components/app/cambiar-materia";
import { ConfigurarAsistente, type Perfil } from "@/components/app/perfil-ia";
import { Arranque, arranquePendiente } from "@/components/app/arranque";
import { calcularDominio } from "@/lib/dominio";
import { cargarProgreso, leerProgreso } from "@/lib/progreso";
import { EmptyState, Button } from "@/components/sai";
import { Pestanas } from "@/components/app/controles";
import type { Materia } from "@/lib/temario";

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

export function Aplicacion({ zonaInicial = "Temario" }: { zonaInicial?: Zona }) {
  const [zona, setZona] = React.useState<Zona>(zonaInicial);
  const [materia, setMateria] = React.useState<Materia>("teoria");
  const [destino, setDestino] = React.useState<DestinoPractica | null>(null);
  const [modo, setModo] = React.useState<Modo>("Escribir");
  /** `null` = el índice de modos. Se limpia al salir de Práctica. */
  const [libre, setLibre] = React.useState<ModoLibre | null>(null);
  /** El día que el alumno tocó en el panel, para abrirlo en el Calendario. */
  const [diaPedido, setDiaPedido] = React.useState<string | null>(null);
  const [muro, setMuro] = React.useState(false);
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
    if (perfil === undefined) return;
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
    if (recorridoPendiente()) setRecorrido(true);
    else if (guiaPendiente()) setGuia(true);
  }, [perfil]);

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
    if (arranquePendiente()) setSaludo(true);
  }, []);

  // El cuestionario del asistente se lanza solo al alumno que nunca lo
  // contestó. Se distingue «no tiene perfil» de «lo dejó vacío»: quien ya pasó
  // por ahí y prefirió no decir nada no tiene por qué volver a verlo.
  //
  // Si la consulta falla, no se lanza nada. Un cuestionario que aparece por un
  // error de red delante de alguien que ya lo contestó se siente roto, y el
  // costo de no lanzarlo es que configure después desde Cuenta.
  React.useEffect(() => {
    let vivo = true;
    fetch("/api/perfil-ia", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (vivo) setPerfil(d ? d.perfil : null); })
      .catch(() => { if (vivo) setPerfil(null); });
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
  const abrirMuro = React.useCallback(() => setMuro(true), []);
  const resumen = React.useMemo(() => {
    const { general, filas } = calcularDominio(leerProgreso(), new Set<string>());
    return { general, foco: filas[0]?.tema ?? null };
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

  function irA(z: Zona) {
    /*
     * TOCAR «PRÁCTICA» ESTANDO YA EN PRÁCTICA VUELVE A LA RULETA.
     *
     * La condición era `z !== "Práctica"`, así que entrar a Repaso dejaba el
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
    // El día pedido se olvida al salir: sin esto, volver al Calendario más
    // tarde reabriría el formulario en un día que el alumno tocó hace media
    // hora y ya no recuerda.
    if (z !== "Calendario") setDiaPedido(null);
    if (z !== "Práctica" || volviendo) { setDestino(null); setLibre(null); }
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
        onListo={({ materia: m, verGuia }) => {
          // La materia elegida se aplica de una vez: es la única de las tres
          // respuestas que cambia lo que se ve en el siguiente segundo.
          setMateria(m);
          // La guía se pide aquí y no se deja al efecto de `guiaPendiente`:
          // ese ya corrió al montar, antes de que existiera esta respuesta.
          if (verGuia) setGuia(true);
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

  if (zona === "Temario") {
    cuerpo = (
      <Temario
        materia={materia}
        onPracticar={(d) => {
          // El modo llega CON el destino. Sin esto, el alumno elegía «Opción
          // múltiple» en el detalle y caía en «Escribir», porque el modo
          // conservaba lo que hubiera quedado de la vez anterior.
          if (d.modo) setModo(d.modo === "escribir" ? "Escribir" : "Opción múltiple");
          setDestino(d);
          setZona("Práctica");
          empujarRuta("Práctica");
        }}
      />
    );
  } else if (zona === "Práctica") {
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
      if (libre === null) {
        cuerpo = (
          <Modos
            onElegir={(m, pideTema) => {
              // Los dos que necesitan tema mandan al temario, con el modo ya
              // elegido: volver con las manos vacías obligaría a adivinar la
              // pestaña otra vez.
              if (pideTema) {
                setModo(m === "escribir" ? "Escribir" : "Opción múltiple");
                irA("Temario");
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
            onSalir={() => setLibre(null)}
            onMuro={abrirMuro}
          />
        );
      } else if (libre === "farmadle") {
        cuerpo = <Farmadle onSalir={() => setLibre(null)} />;
      } else if (libre === "dxdle") {
        cuerpo = <Dxdle onSalir={() => setLibre(null)} />;
      } else {
        cuerpo = (
          <Repaso
            materia={materia}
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
          onSalir={() => irA("Temario")}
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
              onSalir={() => irA("Temario")}
              onMuro={abrirMuro}
            />
          )}
          {modo === "Opción múltiple" && (
            <Casos
              key={`mul-${destino.titulo}`}
              banco="CASOS_TEORIA"
              temas={destino.temas}
              titulo={destino.titulo}
              onSalir={() => irA("Temario")}
              onMuro={abrirMuro}
            />
          )}
        </>
      );
    }
  } else if (zona === "Tutor") {
    cuerpo = <Chat onMuro={abrirMuro} />;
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
      cuerpo = <Dxdle onSalir={() => setJuego(null)} />;
    } else if (juego === "memorama") {
      cuerpo = <Memorama onSalir={() => setJuego(null)} />;
    } else {
      cuerpo = <Juegos onElegir={(j) => setJuego(j)} />;
    }
  } else if (zona === "Flashcards") {
    cuerpo = <Flashcards onMuro={abrirMuro} />;
  } else if (zona === "Calendario") {
    cuerpo = <Agenda materia={materia} diaInicial={diaPedido} />;
  } else if (zona === "Progreso") {
    cuerpo = <Progreso onPracticar={() => irA("Temario")} />;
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
      />
    );
  }


  return (
    <>
    <Marco
      zona={zona}
      onZona={irA}
      materia={materia}
      onMateria={(m) => {
        // Pulsar el lado en el que ya estás no es un cambio, y preguntar por
        // algo que no va a pasar entrena a confirmar sin leer.
        if (m === materia) return;
        setMateriaPedida(m);
      }}
      /*
       * EL PANEL NO SE PINTA EN CALENDARIO.
       *
       * El panel lleva un mini calendario del mes, y en la zona Calendario el
       * mes ya está ahí, entero y con sus eventos. Se veían los dos, uno al
       * lado del otro, con los mismos días y los mismos puntos: el alumno
       * tiene que mirar dos veces para entender que es lo mismo, y el de la
       * izquierda es el que NO se puede usar.
       *
       * Tampoco en Cuenta: ahí no se estudia, se administra, y una cuenta
       * regresiva al lado de «cerrar sesión» no ayuda a nada.
       */
      panel={
        zona === "Calendario" || zona === "Cuenta" ? undefined : (
          <Panel
            materia={materia}
            onDia={(clave) => {
              // El panel no agenda: lleva al Calendario con el día puesto. Ahí
              // está el formulario, y el mes entero para moverse si se equivocó.
              setDiaPedido(clave);
              irA("Calendario");
            }}
          />
        )
      }
      onFarmadle={() => {
        // Se entra desde donde estés y sin arrastrar destino: si venías de un
        // tema, el Farmadle no tiene nada que ver con él.
        setDestino(null);
        setLibre("farmadle");
        setZona("Práctica");
        empujarRuta("Práctica");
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
