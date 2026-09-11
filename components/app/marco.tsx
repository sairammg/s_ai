"use client";

import * as React from "react";
import { BarraSuperior } from "@/components/app/barra-superior";
import { Conexion } from "@/components/app/conexion";
import { TEMARIO, type Materia } from "@/lib/temario";
import { ZONAS as LISTA_ZONAS, ZONAS_MOVIL, ZONAS_MAS, ROTULOS_RIEL, type Zona } from "@/lib/zonas";
import { BotonBloque } from "@/components/app/bloque";
import { bloque, type BloqueId } from "@/lib/temario";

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

/* ═══════════════════════════════════════════════════════════════════════════
   LOS ICONOS DEL RIEL · portados literales del prototipo
   ───────────────────────────────────────────────────────────────────────────
   Copiados carácter por carácter de `docs/diseno/prototipos/sai-lab-app-chat.html`,
   incluidos el trazo de 1.6 y los dos que llevan remate redondo (diagnóstico y
   progreso). Lo único que cambia es `size`, para que el riel pueda pedirlos
   más grandes que los 16 del prototipo.

   ── ESTO REVIERTE UNA DECISIÓN ANTERIOR, Y CONVIENE SABERLO ───────────────

   `components/app/glifos.tsx` guarda la petición de Sairam —«quiero iconos que
   no parezcan de IA»— y la regla que salió de ella: remates RECTOS, uniones en
   ÁNGULO, solo 0°, 90° y 45°, y el trazo subido a 1.8 porque «se ven muy
   delgados». Aquel diagnóstico decía que el problema no era el trazo sino los
   CONCEPTOS, y que un set con remate redondo «podría ser de una app de
   contabilidad».

   Estos son exactamente eso: Feather/Lucide con remate por omisión a 1.6.
   Sairam los pidió con la captura del prototipo delante, así que mandan éstos.
   `glifos.tsx` sigue en el repo, con su regla escrita, y lo usa la guía.
   ═══════════════════════════════════════════════════════════════════════════ */

type IconoProps = { size?: number };
const caja = (size: number) => ({
  width: size, height: size, viewBox: "0 0 24 24",
  fill: "none", stroke: "currentColor", strokeWidth: 1.6,
  "aria-hidden": true as const,
});

/* Exportado para que la guía de bienvenida use EL MISMO icono que el alumno
   va a ver en el riel. Antes tenía su propia colección de glifos, y por eso
   pudo quedarse enseñando zonas que ya no existen sin que nada se rompiera:
   dos listas separadas se desincronizan sin avisar. */
export const ICONOS: Record<Zona, (p: IconoProps) => JSX.Element> = {
  Tutor: ({ size = 18 }) => (
    <svg {...caja(size)}>
      <path d="M20 15a3 3 0 0 1-3 3H8l-4 3V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3z" />
    </svg>
  ),
  Casos: ({ size = 18 }) => (
    <svg {...caja(size)}>
      <path d="M5 4h9l5 5v11H5z" /><path d="M14 4v5h5M8 13h8M8 17h5" />
    </svg>
  ),
  "Diagnóstico": ({ size = 18 }) => (
    <svg {...caja(size)} strokeLinecap="round">
      <path d="M3 13h4l2-6 3 12 2.5-8 1.5 2h5" />
    </svg>
  ),
  /* Exámenes Simulacros: la hoja de examen. Es el mismo glifo que anunciaba
     la tarjeta de «próximamente» en el índice de Casos, para que quien la
     vio lo reconozca en el riel. */
  "Exámenes Simulacros": ({ size = 18 }) => (
    <svg {...caja(size)}>
      <rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" />
    </svg>
  ),
  Notas: ({ size = 18 }) => (
    <svg {...caja(size)}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
      <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H19v5H6.5" />
    </svg>
  ),
  "Plan semanal": ({ size = 18 }) => (
    <svg {...caja(size)}>
      <rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18" />
    </svg>
  ),
  Progreso: ({ size = 18 }) => (
    <svg {...caja(size)} strokeLinecap="round">
      <path d="M4 19V9M10 19V4M16 19v-7M22 19H2" />
    </svg>
  ),
  "Lo fallado": ({ size = 18 }) => (
    <svg {...caja(size)}>
      <path d="M12 20a8 8 0 1 0-8-8" /><path d="M4 12v4h4" />
    </svg>
  ),
  Juegos: ({ size = 18 }) => (
    <svg {...caja(size)}>
      <rect x="2" y="7" width="20" height="12" rx="4" />
      <path d="M7 11v4M5 13h4M16 12h.01M18.5 14.5h.01" />
    </svg>
  ),
  /* Ajustes, en el pie del riel. */
  /* La mesa: tres personas. Mismo trazo de 1.6 que sus hermanas del riel, y sin
     `strokeLinecap` porque solo Diagnóstico y Progreso lo llevan. */
  Mesa: ({ size = 18 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20c0-3.3 2.7-5 6-5s6 1.7 6 5" />
      <path d="M16.5 5.6a3 3 0 0 1 0 5.8M18.5 15.3c1.9.6 3 2.2 3 4.7" />
    </svg>
  ),
  Cuenta: ({ size = 18 }) => (
    <svg {...caja(size)}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
    </svg>
  ),
};

/** Ayuda no es una zona, así que va suelto. */
function IconoAyuda({ size = 18 }: IconoProps) {
  return (
    <svg {...caja(size)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3 2.4V14" /><path d="M12 17.5h.01" />
    </svg>
  );
}

function bloqueNombre(id: BloqueId): string {
  return bloque(id).nombre;
}

function GlifoZona({ zona, size = 18 }: { zona: Zona; size?: number }) {
  const Icono = ICONOS[zona] ?? ICONOS.Cuenta;
  return <Icono size={size} />;
}


export function Marco({
  zona,
  onZona,
  materia,
  onMateria,
  bloque,
  onElegirBloque,
  onFarmadle,
  onNuevaSesion,
  onAyuda,
  onTema,
  plan,
  cuentas,
  panel,
  banner,
  children,
  avisos,
}: {
  zona: Zona;
  onZona: (z: Zona) => void;
  materia: Materia;
  onMateria: (m: Materia) => void;
  /** Qué examen se prepara: 1P, 2P, 3P o el final. Recorta toda la app. */
  bloque: BloqueId;
  /** Abre la pregunta «¿qué examen preparas?». */
  onElegirBloque: () => void;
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
  /** Avisos sin leer, para el punto de la campana. */
  avisos?: number;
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

  /* Aquí vivía `enlace()`, el estilo en línea de las pestañas horizontales
     de zona —34 de alto, `fontSize`, `letterSpacing`—. Nada lo llamaba desde
     que las zonas pasaron al riel; era la última letra escrita en `style`
     de este archivo. */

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

        {/* EL EXAMEN: debajo de la materia porque es la segunda pregunta que
            responde el riel —qué estudias, para cuándo— y recorta lo mismo
            que ella. Es un botón que dice cuál está puesto y abre la
            pregunta con tarjetas; los cuatro botones chicos de antes no se
            entendían («que el alumno lo elija más fácil»). */}
        <BotonBloque bloque={bloque} onAbrir={onElegirBloque} />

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
                className="sai-riel-destino"
                /* El ancla del recorrido guiado. Apuntaba a `[aria-label="…"]`
                   y esos rótulos desaparecieron cuando el riel pasó de iconos
                   sueltos a etiquetas escritas: el `aria-label` sobraba con el
                   texto delante, se quitó, y el recorrido se quedó sin un solo
                   destino. Un atributo de datos no depende de cómo se rotule
                   el botón mañana. */
                data-zona={z}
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
              className="sai-riel-destino"
              data-zona="Cuenta"
              data-puesta={zona === "Cuenta" ? "si" : undefined}
              aria-current={zona === "Cuenta" ? "page" : undefined}
              onClick={() => onZona("Cuenta")}
            >
              <GlifoZona zona="Cuenta" size={20} />
              <span className="sai-riel-etiqueta">Ajustes</span>
            </button>
            {onAyuda && (
              <button type="button" className="sai-riel-destino" onClick={onAyuda}>
                <IconoAyuda size={20} />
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
            avisos={avisos}
            plan={plan}
          />
          <Conexion />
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
        <div key={zona} data-zona={zona} className="sai-contenido">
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
                data-zona={z}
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
              {/*
                LA MATERIA, QUE EN EL TELÉFONO NO TENÍA PUERTA.

                El conmutador Teoría/Lab vive en el riel, y el riel se esconde
                entero por debajo de 900 px: en un teléfono no había forma de
                pasar a los casos de cálculo. Sairam lo encontró usándolo: «no
                se ve el panel para hacer cambio de teoría a farmacología lab».

                Va como primera fila de «Más», que es el único menú del teléfono,
                y dice a dónde lleva —«Cambiar a Lab»— y no dónde estás: el nombre
                de la materia puesta ya lo lleva el buscador de arriba. Pasa por
                el mismo `onMateria` que el riel, o sea por la pregunta de
                confirmación, para que un toque sin querer no cambie el temario.
              */}
              {(() => {
                const ids = Object.keys(TEMARIO) as Materia[];
                const otra = ids[(ids.indexOf(materia) + 1) % ids.length];
                if (otra === materia) return null;
                return (
                  <button
                    type="button"
                    role="menuitem"
                    className="sai-movil-menu-fila sai-movil-menu-materia"
                    onClick={() => onMateria(otra)}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
                    </svg>
                    <span className="sai-movil-menu-materia-txt">
                      <span className="sai-movil-menu-materia-k">Materia · {TEMARIO[materia].nombre}</span>
                      <span>Cambiar a {TEMARIO[otra].nombre}</span>
                    </span>
                  </button>
                );
              })()}
              {/* El examen también aquí: en el teléfono el riel no se ve, y sin
                  esta fila no habría forma de pasar al segundo parcial. */}
              <button
                type="button"
                role="menuitem"
                className="sai-movil-menu-fila sai-movil-menu-materia"
                onClick={onElegirBloque}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18" />
                </svg>
                <span className="sai-movil-menu-materia-txt">
                  <span className="sai-movil-menu-materia-k">Examen · {bloqueNombre(bloque)}</span>
                  <span>Cambiar de examen</span>
                </span>
              </button>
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
