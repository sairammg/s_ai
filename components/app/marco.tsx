"use client";

import * as React from "react";
import { Icon } from "@/components/sai";
import { GlifoJuegos, GlifoCalendario, GlifoPractica, GlifoProgreso } from "@/components/app/glifos";
import { BarraEstudio } from "@/components/app/barra";
import { GlifoCuenta, GlifoFlashcards, GlifoTutor, GlifoTemario } from "@/components/app/glifos";
import { TEMARIO, type Materia } from "@/lib/temario";

/**
 * El marco del producto, siguiendo `ui_kits/producto/AppShell.jsx`: papel plano,
 * sin atmósfera — la luz vive en campaña, no en la pantalla de trabajo.
 *
 * Cambia respecto al kit: las zonas y la columna lateral son las de esta app
 * (dos materias con su temario), no las del prototipo.
 */

/**
 * La regla del sistema para la barra inferior son cuatro destinos. Aquí van
 * SEIS, y hay que decir por qué y qué costó.
 *
 * Cada uno es una tarea distinta de la semana antes del parcial —el temario,
 * practicar, preguntarle al tutor, las flashcards, mirar el calendario, ver el
 * avance— y esconder cualquiera detrás de un menú lo vuelve invisible: ya pasó
 * con los juegos, que eran lo único de la app que había que saber que existía
 * para encontrarlo.
 *
 * Lo que costó es el rótulo. Con cinco cabía el nombre escrito debajo de cada
 * icono en la barra del teléfono; con seis, «Flashcards» y «Calendario» no
 * entran en 62 px. Así que en el teléfono la barra pasa a iconos, y el nombre
 * sale solo bajo el que está activo — que es el que hace falta nombrar.
 *
 * Cuenta va aparte, al fondo del riel: no es un destino de estudio, es donde
 * se sale. Mezclarla con las demás la convertía en una zona más.
 */
/* «Juegos» entra entre Práctica y Tutor, y el sitio no es casual: el riel se
   lee como un recorrido —qué estudiar, cómo practicarlo, cómo jugarlo, a quién
   preguntarle— y meterlo al final lo habría dejado como un apéndice. */
export const ZONAS = ["Temario", "Práctica", "Juegos", "Tutor", "Flashcards", "Calendario", "Progreso"] as const;

/**
 * LOS CUATRO QUE VAN EN LA BARRA DEL TELÉFONO, Y POR QUÉ SON CUATRO.
 *
 * La barra llevaba las siete zonas más Cuenta. Ocho celdas en un teléfono de
 * 390 salen a 48 px cada una, y ahí no cabe «Flashcards» ni «Calendario» ni
 * «Progreso»: el rótulo del activo —que es el único que se pinta— se recortaba
 * con puntos suspensivos. «Progre…» en una barra de navegación no se lee como
 * densidad, se lee como algo roto. Está medido en las capturas de la Fase 0.
 *
 * Cuatro destinos más «Más» dan cinco celdas de 78 px, donde el rótulo entero
 * cabe con holgura.
 *
 * Los que se quedan son los que se tocan a diario la semana antes del parcial.
 * Juegos, Flashcards y Calendario no desaparecen: viven detrás de «Más», que
 * abre la misma lista. Es exactamente lo que el comentario de más abajo temía
 * —«esconder cualquiera detrás de un menú lo vuelve invisible»— y sigue siendo
 * verdad; lo que cambió es que la alternativa era enseñarlos con el nombre
 * cortado, que no es enseñarlos.
 */
export const ZONAS_MOVIL = ["Temario", "Práctica", "Tutor", "Progreso"] as const;
export type Zona = (typeof ZONAS)[number] | "Cuenta";

/** Cada zona con su glifo: los del paquete donde existen, los propios donde no. */

/** Lo que vive detrás de «Más» en el teléfono. Cuenta va al final: no es un
 *  destino de estudio, es donde se sale. */
const MAS = ["Juegos", "Flashcards", "Calendario", "Cuenta"] as const satisfies readonly Zona[];

function GlifoMas() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="4" cy="10" r="1.6" fill="currentColor" />
      <circle cx="10" cy="10" r="1.6" fill="currentColor" />
      <circle cx="16" cy="10" r="1.6" fill="currentColor" />
    </svg>
  );
}

function GlifoZona({ zona, size = 18 }: { zona: Zona; size?: number }) {
  if (zona === "Temario") return <GlifoTemario size={size} />;
  if (zona === "Práctica") return <GlifoPractica size={size} />;
  if (zona === "Juegos") return <GlifoJuegos size={size} />;
  if (zona === "Tutor") return <GlifoTutor size={size} />;
  if (zona === "Flashcards") return <GlifoFlashcards size={size} />;
  if (zona === "Calendario") return <GlifoCalendario size={size} />;
  if (zona === "Progreso") return <GlifoProgreso size={size} />;
  return <GlifoCuenta size={size} />;
}


export function Marco({
  zona,
  onZona,
  materia,
  onMateria,
  onFarmadle,
  panel,
  banner,
  children,
}: {
  zona: Zona;
  onZona: (z: Zona) => void;
  materia: Materia;
  onMateria: (m: Materia) => void;
  /** Atajo al juego del día desde la barra, esté donde esté el alumno. */
  onFarmadle?: () => void;
  /** La columna lateral. Sin ella, el contenido ocupa el ancho entero. */
  panel?: React.ReactNode;
  banner?: React.ReactNode;
  /** El contenido de la zona activa. Ocupa el ancho entero. */
  children: React.ReactNode;
}) {
  const materias = (Object.keys(TEMARIO) as Materia[]).map((id) => ({
    id,
    label: TEMARIO[id].nombre,
    meta: `${TEMARIO[id].topicos.length} temas`,
  }));

  const enlace = (z: Zona, compacto = false): React.CSSProperties => ({
    border: 0,
    display: "flex",
    alignItems: "center",
    gap: 8,
    height: 34,
    padding: compacto ? "0 12px" : "0 14px",
    borderRadius: "var(--sai-radio-xs)",
    fontFamily: "var(--sai-tipo-familia)",
    fontSize: "var(--sai-tipo-cuerpo)",
    letterSpacing: "-.014em",
    cursor: "pointer",
    // Relleno del sistema, no un azul escrito a mano: en nocturno se invierte solo.
    // La activa YA NO pinta su fondo: lo pone un único indicador que se
    // desliza por debajo. Cinco fondos que se encienden y apagan se leen como
    // cinco elementos; uno que se mueve se lee como el mismo elemento
    // cambiando de sitio, que es lo que de verdad pasa.
    background: "transparent",
    color: zona === z ? "var(--sai-color-tinta)" : "var(--sai-color-apagado)",
    position: "relative",
    zIndex: 1,
    transition: "color var(--sai-tiempo-hover) var(--sai-curva)",
  });

  return (
    <div className="sai-armazon">

      {/*
        EL RIEL DE ZONAS.
        Las cinco zonas dejan la barra horizontal y pasan a una columna de
        iconos, como en la referencia. Tres consecuencias que no son estéticas:

        1. El indicador que se DESLIZABA desaparece, y con él la maquinaria que
           lo medía. En horizontal hacía falta porque los rótulos tienen anchos
           distintos —«Tutor» contra «Flashcards»— y ninguna fórmula acertaba.
           En un riel todos los destinos miden lo mismo, así que basta con
           encender el que toca. Menos código y menos que se desalinee.
        2. Los botones quedan SIN RÓTULO, así que cada uno lleva su
           `aria-label` y su `title`: sin eso, un lector de pantalla anuncia
           cinco botones sin nombre y quien usa ratón no sabe qué es cada
           icono hasta pulsarlo.
        3. En el teléfono el riel se esconde entero: ahí siguen mandando la
           barra inferior, que ya existía.
      */}
      <aside className="sai-riel">
        <nav className="sai-riel-zonas" aria-label="Secciones">
          {ZONAS.map((z) => (
            <button
              key={z}
              type="button"
              className="sai-tocable sai-riel-destino"
              data-puesta={zona === z ? "si" : undefined}
              aria-current={zona === z ? "page" : undefined}
              aria-label={z}
              title={z}
              onClick={() => onZona(z)}
            >
              <GlifoZona zona={z} size={20} />
              {/* El rótulo se pinta siempre y la hoja decide si se ve: a partir
                  de 1280 el riel se abre y lo enseña. Por debajo se esconde y
                  manda el `title`, como estaba. Ocho iconos sin nombre no son
                  un problema de accesibilidad —los `aria-label` están puestos—
                  sino de aprendizaje: un alumno nuevo tiene que tocar para
                  averiguar qué es cada uno, y lo hace la primera semana. */}
              <span className="sai-riel-etiqueta">{z}</span>
            </button>
          ))}
        </nav>

        {/* Cuenta se separa del grupo y se va al fondo: no es un destino de
            estudio, es donde se sale. Mezclarla con las cinco la convertía en
            una sexta zona. */}
        <button
          type="button"
          className="sai-tocable sai-riel-destino sai-riel-cuenta"
          data-puesta={zona === "Cuenta" ? "si" : undefined}
          aria-current={zona === "Cuenta" ? "page" : undefined}
          aria-label="Cuenta y ajustes"
          title="Cuenta y ajustes"
          onClick={() => onZona("Cuenta")}
        >
          <GlifoCuenta size={20} />
          <span className="sai-riel-etiqueta">Cuenta</span>
        </button>
      </aside>

      <div className="sai-cuerpo">
        <header className="sai-encabezado" style={{ position: "sticky", top: 0, zIndex: 20 }}>
          <BarraEstudio
            materia={materia}
            materias={materias}
            onMateria={(id) => onMateria(id as Materia)}
            temas={TEMARIO[materia].topicos.length}
            onFarmadle={onFarmadle}
          />

          {banner}
        </header>

      {/* El relleno sale del `style` en línea y pasa a la hoja. No es limpieza:
          un estilo en línea NO se puede ajustar con una consulta de medio, y
          en el teléfono estos 20 px de cada lado hay que recortarlos. Con la
          clase, la media query manda. */}
      <main className="sai-lienzo-main">
        {/* `data-con-panel` es lo que le dice a la hoja si hay dos pistas o una.
            Sin él, una zona sin panel dejaba su contenido en la PISTA DEL
            PANEL —260 px— y la pantalla entera se encajaba en una columna
            estrecha. Es exactamente lo que advierte el comentario de
            `.sai-columnas` en `global.css`, y volvió a pasar en cuanto una
            zona dejó de traer panel. */}
        <div className="sai-columnas" data-zona={zona} data-con-panel={panel ? "si" : undefined}>
        {/*
          DOS COLUMNAS: el contenido y la lateral.

          EL CONTENIDO VA PRIMERO EN EL DOCUMENTO, y la columna después. No es
          casual: quien navega con lector de pantalla oye primero lo que vino a
          hacer y después lo que lo acompaña. Que la lateral se VEA a la
          derecha lo resuelve el CSS, no el orden del JSX.

          Y ahí está la trampa que ya costó una tarde: `order` NO reordena las
          PISTAS de una rejilla, solo decide qué elemento cae en cada una. Hay
          que invertir las dos cosas —las pistas y el orden— o ninguna. Con
          solo el `order`, el contenido se metía en la pista de 260 px y el
          panel se quedaba con todo el ancho.

          `key` y `data-zona`: la clave remonta el árbol al cambiar de zona
          —así el crossfade arranca de cero cada vez— y el atributo es lo que
          engancha la animación.
        */}
        <div key={zona} data-zona={zona} className="sai-contenido" style={{ minWidth: 0 }}>
          {children}
        </div>

        {panel && (
          <div className="sai-lateral" aria-label="Tu avance">
            {panel}
          </div>
        )}
        </div>
      </main>

      {/* EL PIE VA DENTRO DEL CUERPO.
          Quedó como hijo directo del armazón, o sea hermano FLEX del riel: en
          una fila, un tercer hijo se lleva su parte del ancho. Robaba ~360 px
          —el contenido caía de 1431 a 1069— y su texto flotaba suelto a la
          derecha, fuera de toda tarjeta. Dos síntomas, un solo fallo. */}
      <footer className="sai-pie">
        Tu nivel sale de lo que resuelves, no de un porcentaje inventado.
      </footer>
      </div>

      {/* La barra del paquete dibuja cada destino como un `div` con `onClick`:
          sin `tabindex`, sin `role`, sin respuesta a Enter. Es el ÚNICO
          navegador de la app en el teléfono, así que quien usa lector de
          pantalla o teclado no podía cambiar de zona.

          Se compone encima con botones de verdad, como manda el CLAUDE.md, en
          vez de editar `components/sai/`. De paso el destino inactivo sube de
          `apagado-claro` a `apagado` y el área de toque llega a los 44 px que
          pide el dedo — el original medía 56 de alto pero repartía el ancho
          entre cinco. */}
      {/*
        LA BARRA DEL TELÉFONO.

        La del paquete dibujaba cada destino como un `div` con `onClick`: sin
        `tabindex`, sin `role` y sin respuesta a Enter. Es el ÚNICO navegador de
        la app en el teléfono, así que quien usa lector de pantalla o teclado no
        podía cambiar de zona. Se compone con botones de verdad.

        Cuatro destinos más «Más». Con las ocho zonas cada celda medía 48 px y
        el rótulo del activo se cortaba a media palabra.
      */}
      <nav className="sai-movil" aria-label="Secciones">
        <div className="sai-movil-caja">
          {ZONAS_MOVIL.map((z) => {
            const activa = zona === z;
            return (
              <button
                key={z}
                type="button"
                className="sai-movil-destino"
                onClick={() => onZona(z)}
                aria-current={activa ? "page" : undefined}
                data-puesta={activa ? "si" : undefined}
              >
                <GlifoZona zona={z} size={20} />
                <span>{z}</span>
              </button>
            );
          })}

          {/*
            «MÁS»: Juegos, Flashcards, Calendario y Cuenta.

            Cuenta iba aparte y separada por un filo porque no es un destino de
            estudio, es donde se sale. Aquí sigue siendo lo último de la lista,
            que dice lo mismo sin gastar una celda — y sin ella, canjear el
            código por WhatsApp seguiría sin tener puerta en el teléfono, que
            es como se paga esto.
          */}
          <details className="sai-movil-mas">
            <summary className="sai-movil-destino" data-puesta={MAS.includes(zona as never) ? "si" : undefined}>
              <GlifoMas />
              <span>Más</span>
            </summary>
            <div className="sai-movil-menu" role="menu">
              {MAS.map((z) => (
                <button
                  key={z}
                  type="button"
                  role="menuitem"
                  className="sai-movil-menu-fila"
                  onClick={() => onZona(z)}
                  aria-current={zona === z ? "page" : undefined}
                >
                  <GlifoZona zona={z} size={20} />
                  {z === "Cuenta" ? "Cuenta y ajustes" : z}
                </button>
              ))}
            </div>
          </details>
        </div>
      </nav>
    </div>
  );
}
