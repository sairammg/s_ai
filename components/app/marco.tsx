"use client";

import * as React from "react";
import { Icon } from "@/components/sai";
import { GlifoJuegos, GlifoCalendario, GlifoPractica, GlifoProgreso } from "@/components/app/glifos";
import { BarraSuperior } from "@/components/app/barra-superior";
import { GlifoCuenta, GlifoFlashcards, GlifoTutor, GlifoTemario } from "@/components/app/glifos";
import { TEMARIO, type Materia } from "@/lib/temario";
import { ZONAS as LISTA_ZONAS, ZONAS_MOVIL, ZONAS_MAS, ROTULOS_RIEL, type Zona } from "@/lib/zonas";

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
/* Las zonas, su tipo y sus direcciones viven en `lib/zonas.ts`: la página de
   `/app` es un componente de SERVIDOR y necesita traducir el segmento de la
   URL antes de pintar, mientras que este archivo es de cliente. Se reexportan
   para no cambiar los imports de las pantallas que ya los traen de aquí. */
export { ZONAS, ZONAS_MOVIL, RUTA_DE_ZONA, zonaDesdeRuta } from "@/lib/zonas";
export type { Zona } from "@/lib/zonas";

/** Cada zona con su glifo: los del paquete donde existen, los propios donde no. */

function GlifoMas() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="4" cy="10" r="1.6" fill="currentColor" />
      <circle cx="10" cy="10" r="1.6" fill="currentColor" />
      <circle cx="16" cy="10" r="1.6" fill="currentColor" />
    </svg>
  );
}

/* Los glifos se reparten entre las ocho zonas del prototipo. Tres cambian de
   dueño porque su zona anterior ya no existe: el del temario pasa a Notas —una
   lista escrita es lo mismo que un índice—, el de la práctica a Casos, y el
   del calendario a Plan semanal, que es literalmente un calendario de tareas.
   `GlifoFlashcards` se queda sin uso y sigue en el archivo: su zona puede
   volver, y borrarlo obligaría a redibujarlo. */
function GlifoZona({ zona, size = 18 }: { zona: Zona; size?: number }) {
  if (zona === "Tutor") return <GlifoTutor size={size} />;
  if (zona === "Casos") return <GlifoPractica size={size} />;
  if (zona === "Diagnóstico") return <GlifoProgreso size={size} />;
  if (zona === "Notas") return <GlifoTemario size={size} />;
  if (zona === "Plan semanal") return <GlifoCalendario size={size} />;
  if (zona === "Progreso") return <GlifoProgreso size={size} />;
  if (zona === "Lo fallado") return <GlifoFlashcards size={size} />;
  if (zona === "Juegos") return <GlifoJuegos size={size} />;
  return <GlifoCuenta size={size} />;
}


export function Marco({
  zona,
  onZona,
  materia,
  onMateria,
  onFarmadle,
  onNuevaSesion,
  onAyuda,
  onTema,
  plan,
  cuentas,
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
  /** «Nueva sesión»: al Tutor con el hilo limpio. */
  onNuevaSesion?: () => void;
  /** El recorrido guiado, que ya existía en Cuenta. */
  onAyuda?: () => void;
  /** El nombre del plan del alumno, para la píldora. */
  plan?: string | null;
  /** Contadores por zona en el riel: «Casos 18», «Lo fallado 7». */
  cuentas?: Partial<Record<Zona, number>>;
  /** El buscador de la barra abre una sesión de casos de ese tema. */
  onTema: (tema: string) => void;
  /** La columna lateral. Sin ella, el contenido ocupa el ancho entero. */
  panel?: React.ReactNode;
  banner?: React.ReactNode;
  /** El contenido de la zona activa. Ocupa el ancho entero. */
  children: React.ReactNode;
}) {
  /* El riel colapsado. Vive aquí y no en `aplicacion.tsx` porque es una
     preferencia de la ventana, no del recorrido: cambiar de zona no debería
     reabrirlo. */
  const [cerrado, setCerrado] = React.useState(false);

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
    borderRadius: "var(--sai-r-md)",
    fontFamily: "var(--sai-fuente)",
    fontSize: "var(--sai-txt-md)",
    letterSpacing: "-.014em",
    cursor: "pointer",
    // Relleno del sistema, no un azul escrito a mano: en nocturno se invierte solo.
    // La activa YA NO pinta su fondo: lo pone un único indicador que se
    // desliza por debajo. Cinco fondos que se encienden y apagan se leen como
    // cinco elementos; uno que se mueve se lee como el mismo elemento
    // cambiando de sitio, que es lo que de verdad pasa.
    background: "transparent",
    color: zona === z ? "var(--sai-tinta)" : "var(--sai-tinta-3)",
    position: "relative",
    zIndex: 1,
    transition: "color var(--sai-rapido) var(--sai-curva)",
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
      <aside className="sai-riel side" data-cerrado={cerrado ? "si" : undefined}>
        {/* ── LA CABECERA DEL RIEL ─────────────────────────────────────────
            El orbe y la marca. En el prototipo hay además un botón de colapsar
            que no hace nada; aquí sí colapsa, porque un riel de 264 px en una
            pantalla de portátil se come una quinta parte del ancho útil y
            merece la pena poder cerrarlo. */}
        <div className="side-top">
          <span className="logo"><span className="orb" aria-hidden />s_ai</span>
          <button
            type="button"
            className="collapse"
            aria-label={cerrado ? "Abrir el menú" : "Colapsar el menú"}
            aria-expanded={!cerrado}
            onClick={() => setCerrado((v) => !v)}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
              <rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" />
            </svg>
          </button>
        </div>

        {/* El selector de materia. En el prototipo dice «Farmacología» y no se
            puede tocar; aquí es el conmutador que ya existía en la barra. */}
        <button
          type="button"
          className="workspace"
          aria-label={`Materia: ${TEMARIO[materia].nombre}. Cambiar`}
          onClick={() => {
            const ids = Object.keys(TEMARIO) as Materia[];
            const otra = ids[(ids.indexOf(materia) + 1) % ids.length];
            if (otra !== materia) onMateria(otra);
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
          </svg>
          {TEMARIO[materia].nombre}
          <svg className="chev" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        {/* «Nueva sesión» lleva al Tutor con el hilo limpio. En el prototipo no
            hace nada; aquí es el gesto más frecuente de la pantalla de
            entrada, así que se cablea. */}
        <button type="button" className="new-chat" onClick={onNuevaSesion}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Nueva sesión
        </button>

        <nav className="sai-riel-zonas nav" aria-label="Secciones">
          {LISTA_ZONAS.map((z) => (
            <React.Fragment key={z}>
              {/* El rótulo de grupo del prototipo: parte la lista entre lo que
                  haces ahora y cómo vas. */}
              {ROTULOS_RIEL[z] && <div className="nav-label">{ROTULOS_RIEL[z]}</div>}
              <button
                type="button"
                className="sai-tocable sai-riel-destino"
                data-puesta={zona === z ? "si" : undefined}
                aria-current={zona === z ? "page" : undefined}
                title={z}
                onClick={() => onZona(z)}
              >
                <GlifoZona zona={z} size={20} />
                <span className="sai-riel-etiqueta">{z}</span>
                {cuentas?.[z] != null && <span className="count">{cuentas[z]}</span>}
              </button>
            </React.Fragment>
          ))}
        </nav>

        {/* ── EL PIE DEL RIEL ──────────────────────────────────────────────
            Ajustes y Ayuda, que en el prototipo son maqueta y aquí van a la
            Cuenta y al recorrido guiado, que existen los dos.

            Lo que NO se portó es el bloque «Primeros pasos 3/5» con su barra:
            no hay ningún registro de progreso de alta en la app, y una barra
            al 60 % que no mide nada es peor que no tenerla. */}
        <div className="side-foot">
          <nav className="nav" aria-label="Cuenta">
            <button
              type="button"
              className="sai-tocable sai-riel-destino"
              data-puesta={zona === "Cuenta" ? "si" : undefined}
              aria-current={zona === "Cuenta" ? "page" : undefined}
              onClick={() => onZona("Cuenta")}
            >
              <GlifoCuenta size={20} />
              <span className="sai-riel-etiqueta">Ajustes</span>
            </button>
            {onAyuda && (
              <button type="button" className="sai-tocable sai-riel-destino" onClick={onAyuda}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 1 1 3.2 2.4c-.6.2-.7.7-.7 1.3M12 16.5v.5" />
                </svg>
                <span className="sai-riel-etiqueta">Ayuda</span>
              </button>
            )}
          </nav>

          <div className="started">
            <button type="button" className="plan-btn" onClick={() => onZona("Cuenta")}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <rect x="3" y="8" width="18" height="12" rx="2" /><path d="M3 12h18M12 8v12" />
              </svg>
              {plan ?? "Tu plan"}
            </button>
          </div>
        </div>
      </aside>

      <div className="sai-cuerpo">
        {/* La barra del prototipo sustituye a `BarraEstudio`. Lo que llevaba
            aquella —materia, temas, cuenta al parcial, atajo al juego del día y
            pomodoro— no se pierde: la materia sube al riel, la cuenta y el
            calendario están en la franja del Tutor, y el juego del día tiene su
            zona. `barra.tsx` sigue en el repo, sin usar. */}
        <header className="sai-encabezado">
          <BarraSuperior
            materia={materia}
            onTema={onTema}
            onCuenta={() => onZona("Cuenta")}
            plan={plan}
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

      {/*
        EL PIE SE FUE, Y SU FRASE SE MUDÓ A PROGRESO.

        Decía «Tu nivel sale de lo que resuelves, no de un porcentaje
        inventado» en las OCHO zonas, todo el rato. Es una buena frase —es la
        promesa del producto— pero repetida en Temario, en el Tutor y en el
        Calendario deja de leerse a la tercera pantalla, y mientras tanto se
        llevaba una franja de alto fijo en un teléfono donde el alto es lo
        escaso.

        Ahora vive en Progreso, debajo del dominio, que es el único sitio donde
        contesta algo: ahí es donde el alumno ve un número y se pregunta de
        dónde salió.
      */}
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
            <summary className="sai-movil-destino" data-puesta={ZONAS_MAS.includes(zona as never) ? "si" : undefined}>
              <GlifoMas />
              <span>Más</span>
            </summary>
            <div className="sai-movil-menu" role="menu">
              {ZONAS_MAS.map((z) => (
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
