"use client";

import * as React from "react";
import { Icon } from "@/components/sai";
import { GlifoJuegos } from "@/components/app/glifos";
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
export type Zona = (typeof ZONAS)[number] | "Cuenta";

/** Cada zona con su glifo: los del paquete donde existen, los propios donde no. */
/** La hoja del mes. Dibujado a mano, como el resto de los glifos propios. */
function GlifoCalendario({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
         stroke="currentColor" strokeWidth="1.35"
         strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  );
}

function GlifoZona({ zona, size = 18 }: { zona: Zona; size?: number }) {
  if (zona === "Temario") return <GlifoTemario size={size} />;
  if (zona === "Práctica") return <Icon name="diagnostico" size={size} />;
  if (zona === "Juegos") return <GlifoJuegos size={size} />;
  if (zona === "Tutor") return <GlifoTutor size={size} />;
  if (zona === "Flashcards") return <GlifoFlashcards size={size} />;
  if (zona === "Calendario") return <GlifoCalendario size={size} />;
  if (zona === "Progreso") return <Icon name="progreso" size={size} />;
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
        <div className="sai-columnas" data-zona={zona}>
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
      <nav className="sai-movil" aria-label="Secciones">
        <div
          style={{
            height: "var(--sai-espacio-barra-inferior)",
            borderRadius: "var(--sai-radio-tile)",
            background: "var(--sai-color-papel)",
            boxShadow: "var(--sai-sombra-0)",
            display: "flex",
            alignItems: "stretch",
            fontFamily: "var(--sai-tipo-familia)",
          }}
        >
          {ZONAS.map((z) => {
            const activa = zona === z;
            return (
              <button
                key={z}
                type="button"
                className="sai-movil-destino"
                onClick={() => onZona(z)}
                aria-current={activa ? "page" : undefined}
                aria-label={z}
                title={z}
                style={{
                  flex: 1,
                  minWidth: 0,
                  minHeight: 44,
                  border: 0,
                  background: "none",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                  padding: 0,
                  fontFamily: "inherit",
                  fontSize: "var(--sai-tipo-eyebrow)",
                  color: activa ? "var(--sai-color-tinta)" : "var(--sai-color-apagado)",
                }}
              >
                {/*
                  ICONO SIEMPRE, NOMBRE SOLO EN EL ACTIVO.

                  Con cinco destinos cabía el nombre escrito bajo cada uno. Con
                  seis, cada botón mide 62 px en un teléfono de 375 y ni
                  «Flashcards» ni «Calendario» entran: se cortaban o se
                  encimaban. Y quitar los seis nombres deja una fila de iconos
                  sin etiqueta, que es justo lo que ya nos costó una vez con
                  Cuenta.

                  El nombre del activo es el único que hace falta: dice dónde
                  estás. De los otros cinco, el icono más el `aria-label`
                  bastan — y el que quiera comprobarlo lo toca, que es lo que
                  iba a hacer de todas formas.
                */}
                <GlifoZona zona={z} size={20} />
                <span
                  style={{
                    maxWidth: "100%",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    // El hueco se reserva siempre aunque el texto no esté: sin
                    // esto, la fila entera cambia de alto al moverse de zona.
                    visibility: activa ? "visible" : "hidden",
                  }}
                >
                  {z}
                </span>
              </button>
            );
          })}

          {/*
            CUENTA TAMBIÉN EN EL TELÉFONO, Y NO ES UN EXTRA.

            Estaba SOLO en el riel, y el riel no existe bajo 900 px. O sea que
            desde un teléfono no había forma de llegar a Cuenta: ni ver el plan,
            ni cerrar sesión, ni configurar cómo explica la IA — ni CANJEAR EL
            CÓDIGO, que es como se paga esto. El alumno recibe su código por
            WhatsApp, en el teléfono, y no tenía dónde meterlo.

            Salió señalando botones para el recorrido guiado: el paso de Cuenta
            se saltaba en móvil porque su control no existía. El recorrido no lo
            causó, lo destapó.

            Va separado de las seis zonas por lo mismo que en el riel: no es un
            destino de estudio, es donde se sale. Aquí esa distinción no se
            puede dibujar con un hueco —la fila reparte el ancho a partes
            iguales— así que la lleva el filo de la izquierda.
          */}
          <button
            type="button"
            className="sai-movil-destino sai-movil-cuenta"
            onClick={() => onZona("Cuenta")}
            aria-current={zona === "Cuenta" ? "page" : undefined}
            aria-label="Cuenta y ajustes"
            title="Cuenta y ajustes"
            style={{
              flex: 1,
              minWidth: 0,
              minHeight: 44,
              border: 0,
              background: "none",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 4,
              padding: 0,
              fontFamily: "inherit",
              fontSize: "var(--sai-tipo-eyebrow)",
              color: zona === "Cuenta" ? "var(--sai-color-tinta)" : "var(--sai-color-apagado)",
            }}
          >
            <GlifoCuenta size={20} />
            <span
              style={{
                maxWidth: "100%",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                visibility: zona === "Cuenta" ? "visible" : "hidden",
              }}
            >
              Cuenta
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
}
