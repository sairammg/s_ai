"use client";

import * as React from "react";
import { Wordmark, Icon } from "@/components/sai";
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
 * Cuatro destinos, ni tres ni cinco: es la regla de la barra inferior del
 * sistema. Cuenta va aparte, con su nombre visible en el encabezado — antes era
 * un icono sin etiqueta y no se entendía que ahí se cerraba la sesión.
 */
export const ZONAS = ["Temario", "Práctica", "Tutor", "Flashcards", "Progreso"] as const;
export type Zona = (typeof ZONAS)[number] | "Cuenta";

/** Cada zona con su glifo: los del paquete donde existen, los propios donde no. */
function GlifoZona({ zona, size = 18 }: { zona: Zona; size?: number }) {
  if (zona === "Temario") return <GlifoTemario size={size} />;
  if (zona === "Práctica") return <Icon name="diagnostico" size={size} />;
  if (zona === "Tutor") return <GlifoTutor size={size} />;
  if (zona === "Flashcards") return <GlifoFlashcards size={size} />;
  if (zona === "Progreso") return <Icon name="progreso" size={size} />;
  return <GlifoCuenta size={size} />;
}

/** Dónde se recuerda si la columna quedó recogida. */
const CLAVE_COLUMNA = "sai-columna-recogida";

export function Marco({
  zona,
  onZona,
  materia,
  onMateria,
  banner,
  panel,
  children,
}: {
  zona: Zona;
  onZona: (z: Zona) => void;
  materia: Materia;
  onMateria: (m: Materia) => void;
  banner?: React.ReactNode;
  /** Módulos de la columna lateral: parcial, meta, qué sigue, calendario. */
  panel?: React.ReactNode;
  children: React.ReactNode;
}) {
  /**
   * La columna se recoge para dar el ancho entero a lo que se está haciendo.
   *
   * Arranca desplegada siempre y se corrige al montar: leer `localStorage` en
   * el primer render hace que el servidor y el navegador pinten cosas
   * distintas, y React reemplaza el árbol entero — se ve como un parpadeo.
   */
  const [recogida, setRecogida] = React.useState(false);
  React.useEffect(() => {
    try { setRecogida(localStorage.getItem("sai-columna-recogida") === "1"); } catch {}
  }, []);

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
          <div className="sai-encabezado-fila">
            <Wordmark size={16} />
          </div>

          <BarraEstudio
            materia={materia}
            materias={materias}
            onMateria={(id) => onMateria(id as Materia)}
            temas={TEMARIO[materia].topicos.length}
          />

          {banner}
        </header>

      <main
        style={{
          flex: 1,
          maxWidth: "var(--sai-espacio-columna)",
          width: "100%",
          margin: "0 auto",
          padding: "32px 20px 96px",
          boxSizing: "border-box",
        }}
      >
        <div className="sai-columnas" data-zona={zona} data-recogida={recogida ? "si" : undefined}>
          {/* El selector de materias se fue a la barra de estudio. Aquí abajo
              era inalcanzable en el teléfono —la columna se apila fuera de
              vista— y ese es el mando que abre el contenido de pago. */}
          <div className="sai-lateral" id="sai-lateral" aria-hidden={recogida || undefined}>
            {panel}
          </div>
          {/* `key` y `data-zona`: la clave remonta el árbol al cambiar de
              zona —así el crossfade arranca de cero cada vez— y el atributo es
              lo que engancha la animación. */}
          <div key={zona} data-zona={zona} className="sai-contenido" style={{ minWidth: 0 }}>
            {/* La lengüeta va con el contenido y no con la columna: si viviera
                dentro de lo que se recoge, al recogerla desaparecería su propio
                mando. */}
            <button
              type="button"
              className="sai-lengueta"
              aria-expanded={!recogida}
              aria-controls="sai-lateral"
              onClick={() => {
                const v = !recogida;
                setRecogida(v);
                try { localStorage.setItem(CLAVE_COLUMNA, v ? "1" : "0"); } catch {}
              }}
            >
              <span className="sai-lengueta-glifo" aria-hidden>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" strokeWidth="1.8"
                     strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 6l-6 6 6 6" />
                </svg>
              </span>
              {recogida ? "Mostrar el panel" : "Ocultar el panel"}
            </button>
            {children}
          </div>
        </div>
      </main>

      {/* EL PIE VA DENTRO DEL CUERPO.
          Quedó como hijo directo del armazón, o sea hermano FLEX del riel: en
          una fila, un tercer hijo se lleva su parte del ancho. Robaba ~360 px
          —el contenido caía de 1431 a 1069— y su texto flotaba suelto a la
          derecha, fuera de toda tarjeta. Dos síntomas, un solo fallo. */}
      <footer
        style={{
          borderTop: "1px solid var(--sai-color-borde)",
          padding: "20px 20px 72px",
          textAlign: "center",
          fontSize: "var(--sai-tipo-eyebrow)",
          color: "var(--sai-color-apagado-claro)",
        }}
      >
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
                style={{
                  flex: 1,
                  minHeight: 44,
                  border: 0,
                  background: "none",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  padding: 0,
                  fontFamily: "inherit",
                  fontSize: "var(--sai-tipo-eyebrow)",
                  color: activa ? "var(--sai-color-tinta)" : "var(--sai-color-apagado)",
                }}
              >
                {z}
                {/* La raya del activo ocupa su sitio siempre: si apareciera
                    solo al activarse, la etiqueta saltaría al cambiar de zona. */}
                <span
                  aria-hidden
                  style={{
                    width: 16,
                    height: 2,
                    borderRadius: 999,
                    background: activa ? "var(--sai-color-tinta)" : "transparent",
                  }}
                />
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
