"use client";

import * as React from "react";
import { BarraSuperior } from "@/components/app/barra-superior";
import { Conexion } from "@/components/app/conexion";
import { TEMARIO, materiasActivas, type Materia } from "@/lib/temario";
import { DESTINOS, ZONAS_DE, ROTULO_CORTO, portadaDe, destinoDe, type Destino, type Zona } from "@/lib/zonas";
import { Pestanas } from "@/components/app/controles";
import { PanelContexto } from "@/components/app/contexto";
import { type BloqueId } from "@/lib/temario";

/**
 * El marco del producto, siguiendo `ui_kits/producto/AppShell.jsx`: papel plano,
 * sin atmósfera — la luz vive en campaña, no en la pantalla de trabajo.
 *
 * Cambia respecto al kit: las zonas y la columna lateral son las de esta app
 * (dos materias con su temario), no las del prototipo.
 */

/**
 * LA NAVEGACIÓN SON CINCO DESTINOS, NO ONCE ZONAS.
 *
 * Tutor, Practicar, Mi avance y Estudio en el riel; Cuenta al pie, porque no
 * es un destino de estudio. En el teléfono son las cinco celdas de la barra.
 * Cada zona cuelga de un destino —el mapa está en `lib/zonas.ts`— y, dentro de
 * uno con varias, una fila de pestañas pasa de una a otra.
 *
 * Así quedó el 14 de octubre de 2026, cuando Sairam dijo «cuesta encontrar las
 * cosas»: el riel había llegado a once destinos sueltos, y en el teléfono siete
 * vivían detrás de «Más». Lo que se esconde detrás de un menú no se encuentra:
 * ya había pasado con los juegos.
 */
/* Las zonas, su tipo y sus direcciones viven en `lib/zonas.ts`: la página de
   `/app` es un componente de SERVIDOR y necesita traducir el segmento de la
   URL antes de pintar, mientras que este archivo es de cliente. Se reexportan
   para no cambiar los imports de las pantallas que ya los traen de aquí. */
export { ZONAS, RUTA_DE_ZONA, zonaDesdeRuta } from "@/lib/zonas";
export type { Zona } from "@/lib/zonas";

/** Cada zona con su glifo: los del paquete donde existen, los propios donde no. */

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
  /* Practicar: la diana. Es el destino que junta las cinco formas de
     contestar, así que no podía llevar el icono de ninguna de ellas. */
  Practicar: ({ size = 18 }) => (
    <svg {...caja(size)}>
      <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" />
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

function GlifoZona({ zona, size = 18 }: { zona: Zona; size?: number }) {
  const Icono = ICONOS[zona] ?? ICONOS.Cuenta;
  return <Icono size={size} />;
}

/** Cada destino lleva el icono de una de sus zonas: Mi avance el de Progreso,
    Estudio el de Notas. Así la guía y el riel enseñan el mismo dibujo. */
const ICONO_DESTINO: Record<Destino, Zona> = {
  Tutor: "Tutor",
  Practicar: "Practicar",
  "Mi avance": "Progreso",
  Estudio: "Notas",
  Cuenta: "Cuenta",
};


export function Marco({
  zona,
  onZona,
  materia,
  onMateria,
  bloque,
  onElegirBloque,
  onBloque,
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
  /** Cambio directo desde las pestañas de la barra. */
  onBloque: (b: BloqueId) => void;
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
  /* PLEGADO DE ENTRADA, desde el riel claro del 14 de octubre de 2026: la
     referencia de Sairam es una columna de iconos. Quien lo abre lo encuentra
     abierto la próxima vez —se recuerda en `sai-riel`—. Se lee al montar, no
     en el primer render, para no romper la hidratación; el servidor pinta el
     de entrada, que es el plegado, así que no hay salto para casi nadie.
     La llave es nueva a propósito: la anterior, `sai-riel-plegado`, guardaba
     «no» para todos los que lo habían abierto una vez sin querer. */
  const [cerrado, setCerrado] = React.useState(true);
  React.useEffect(() => {
    try { if (localStorage.getItem("sai-riel") === "abierto") setCerrado(false); } catch {}
  }, []);
  const plegar = React.useCallback(() => {
    setCerrado((v) => {
      try { localStorage.setItem("sai-riel", v ? "abierto" : "plegado"); } catch {}
      return !v;
    });
  }, []);

  /* El destino encendido, y las pestañas de sus zonas si tiene más de una.
     La portada de Practicar no lleva pestañas: ya ES el índice de las cinco. */
  const puesto = destinoDe(zona);
  const hermanas = ZONAS_DE[puesto].filter((z) => z !== "Practicar");
  const conPestanas = hermanas.length > 1 && zona !== "Practicar";

  const materias = materiasActivas().map((id) => ({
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
            className="sai-riel-plegar"
            aria-label={cerrado ? "Abrir el menú" : "Colapsar el menú"}
            aria-expanded={!cerrado}
            onClick={plegar}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
              <rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" />
            </svg>
          </button>
        </div>

        {/* EL PANEL DE CONTEXTO: qué examen preparas y de qué materia. Antes
            eran dos botones parecidos, y antes cuatro chips «1P · 2P · 3P ·
            Final»; Sairam pidió rediseñarlo. Ver `contexto.tsx`. */}
        <PanelContexto
          materia={materia}
          onMateria={onMateria}
          bloque={bloque}
          onElegirBloque={onElegirBloque}
        />

        {/* «Nueva sesión» lleva al Tutor con el hilo limpio. En el prototipo no
            hace nada; aquí es el gesto más frecuente de la pantalla de
            entrada, así que se cablea. */}
        <button type="button" className="new-chat" onClick={onNuevaSesion} aria-label="Nueva sesión" title="Nueva sesión">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
          {/* En `.sai-riel-etiqueta` para que el riel plegado lo esconda como a
              los demás rótulos: suelto, se partía en dos renglones bajo el +. */}
          <span className="sai-riel-etiqueta">Nueva sesión</span>
        </button>

        <nav className="sai-riel-zonas nav" aria-label="Secciones">
          {DESTINOS.map((d) => (
            <button
              key={d}
              type="button"
              className="sai-riel-destino"
              /* El ancla del recorrido guiado: un atributo de datos no depende
                 de cómo se rotule el botón mañana. */
              data-destino={d}
              data-puesta={puesto === d ? "si" : undefined}
              aria-current={puesto === d ? "page" : undefined}
              title={d}
              onClick={() => onZona(portadaDe(d))}
            >
              <GlifoZona zona={ICONO_DESTINO[d]} size={20} />
              <span className="sai-riel-etiqueta">{d}</span>
            </button>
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
              data-destino="Cuenta"
              data-puesta={zona === "Cuenta" ? "si" : undefined}
              aria-current={zona === "Cuenta" ? "page" : undefined}
              title="Cuenta"
              onClick={() => onZona("Cuenta")}
            >
              {/* El avatar en vez del engrane, como el pie de la referencia:
                  Cuenta es «tú», no un ajuste más. */}
              <span className="sai-riel-avatar" aria-hidden />
              <span className="sai-riel-etiqueta">Cuenta</span>
            </button>
            {onAyuda && (
              <button type="button" className="sai-riel-destino" onClick={onAyuda} title="Ayuda">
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
            bloque={bloque}
            onBloque={onBloque}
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
          {conPestanas && (
            <Pestanas
              variante="subrayado"
              className="sai-subzonas"
              etiqueta={puesto}
              items={hermanas.map((z) => ROTULO_CORTO[z] ?? z)}
              value={ROTULO_CORTO[zona] ?? zona}
              onChange={(r) => onZona(hermanas.find((z) => (ROTULO_CORTO[z] ?? z) === r) ?? zona)}
            />
          )}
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

        Cinco destinos, los mismos del riel más Cuenta. Con las ocho zonas cada
        celda medía 48 px y el rótulo del activo se cortaba a media palabra.
      */}
      <nav className="sai-movil" aria-label="Secciones">
        <div className="sai-movil-caja">
          {/* Los cinco destinos, Cuenta incluida. Ya no hay «Más»: lo que
              escondía ahora cuelga de un destino, y la materia —que también
              vivía ahí— pasó a la portada de Practicar. */}
          {[...DESTINOS, "Cuenta" as const].map((d) => {
            const activo = puesto === d;
            return (
              <button
                key={d}
                type="button"
                className="sai-movil-destino"
                data-destino={d}
                onClick={() => onZona(portadaDe(d))}
                aria-current={activo ? "page" : undefined}
                data-puesta={activo ? "si" : undefined}
              >
                <GlifoZona zona={ICONO_DESTINO[d]} size={20} />
                <span>{d}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
