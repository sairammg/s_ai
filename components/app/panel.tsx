"use client";

import * as React from "react";
import { Card } from "@/components/sai";
import { BotonVivo } from "@/components/app/boton-vivo";
import { TiraDias } from "@/components/app/tira-dias";
import { claveDia, leerMeta, racha, type Actividad } from "@/lib/agenda";
import { AVISO_PROGRESO, leerDias, leerProgreso } from "@/lib/progreso";
import { TEMARIO, type Materia, type Topico } from "@/lib/temario";
import { prioridadTopico } from "@/lib/dominio";

/**
 * ══════════════════════════════════════════════════════════════════════════
 * LA COLUMNA LATERAL
 * ══════════════════════════════════════════════════════════════════════════
 *
 * ── El diagnóstico, confirmado y corregido ─────────────────────────────────
 *
 * Sairam dijo «seis bloques de información distinta apilados en 260 px, todos
 * con el mismo peso, cada uno con su rótulo en mayúsculas; es un inventario,
 * no un panel». Es cierto, y se queda corto en un punto: el problema no era
 * solo que los seis pesaran igual, sino **qué eran los seis**.
 *
 * Cuatro de los seis decían lo mismo. La cuenta regresiva, la hora actual, la
 * racha y el calendario son cuatro maneras de decirle al alumno «el tiempo
 * pasa». Ninguna le dice qué hacer. Y el único bloque que sí sabía qué hacer
 * —el orden de ataque— tenía su verbo separado de su sujeto: el botón
 * «Practicar el primero» vivía cuatro filas por debajo del tema que nombraba,
 * y el usuario tenía que contar hacia arriba para saber qué iba a abrir.
 *
 * Ese era el defecto real. Un panel de estudio tiene UNA pregunta que
 * contestar —«¿qué abro ahora?»— y esta columna la contestaba en letra chica,
 * en tercer lugar, con el botón desconectado de la respuesta.
 *
 * ── La jerarquía que se impuso ─────────────────────────────────────────────
 *
 * Tres tramos, y el material dice cuál es cuál. No hay filos entre ellos: el
 * cambio de superficie separa más que una línea de 1 px, y quitarlos era
 * justo lo que hacía falta en una columna que estaba llena de rayas.
 *
 *   1. MANDA · `fuego-050`, el acento de marca usado como ATMÓSFERA, que es
 *      para lo único que sirve (sobre papel el fuego 600 da 2.4:1 y no lleva
 *      texto jamás; el 050 es un fondo y encima va tinta). Es el único tramo
 *      con color en toda la columna, y contiene la cadena completa de una sola
 *      decisión: cuánto tiempo queda → qué tema abrir → por qué ese → el botón
 *      que lo abre → cuánto llevas hoy. Cinco cosas que antes estaban en tres
 *      bloques distintos y ahora son un párrafo.
 *
 *   2. ACOMPAÑA · papel, plano, sin color. Los temas 2, 3 y 4. Se consultan
 *      cuando el primero no convence.
 *
 *   3. SE CONSULTA · `superficie`, que es el token de «pozo»: se hunde. Los
 *      juegos, el calendario y la ayuda. En nocturno `superficie` es más
 *      oscura que `papel`, así que el pozo sigue siendo pozo sin una condición.
 *
 * ── Qué se fusionó, y qué se borró ─────────────────────────────────────────
 *
 * - **La meta diaria dejó de ser un bloque.** Es una línea al pie del tramo
 *   que manda, y la barra de progreso es el filo inferior del tramo: 3 px de
 *   ancho completo que a la vez separan el tramo 1 del 2. Un elemento haciendo
 *   dos trabajos, en vez de dos elementos.
 * - **El tema nº 1 salió de la lista.** Ya no es la primera de cuatro filas
 *   idénticas: es el titular del tramo que manda, con el botón pegado.
 * - **Las barras de prioridad de los temas 2–4 se fueron.** Medían la
 *   prioridad relativa al primero; con el primero fuera de la lista, esa
 *   proporción ya no responde ninguna pregunta. Además eran el tercer lenguaje
 *   de barras de la columna —meta, prioridad, calendario— en 260 px.
 * - **La hora actual se fue** (ver `reloj.tsx`).
 * - **Los rótulos en mayúsculas bajaron de seis a dos.** El tramo que manda no
 *   se rotula: su contenido son frases, y una frase no necesita que le
 *   anuncien de qué habla. El calendario tampoco: ya escribe «Agosto de 2026».
 *
 * ── Táctil ────────────────────────────────────────────────────────────────
 *
 * Todo lo que se toca mide 44. El `:hover` va detrás de
 * `(hover: hover) and (pointer: fine)` y cada control tiene su `:active`, que
 * es el estado que el dedo sí produce. El anillo de foco no se declara aquí:
 * `global.css` pinta uno solo para toda la app y dos anillos encimados se ven
 * peor que ninguno.
 */

/** Cuántos temas entran a la decisión: el que manda más tres de respaldo. */
const VISIBLES = 4;

/**
 * Los tres modos que cruzan el temario entero.
 *
 * Viven a la vista y no tras una pestaña: eran lo único de la app que había
 * que saber que existía para encontrarlo. El glifo es una letra y no un icono
 * a propósito — tres iconos abstractos en una columna de 260 px se vuelven
 * tres manchas iguales.
 */
export type IdJuego = "repaso" | "contrarreloj" | "farmadle";

const JUEGOS: { id: IdJuego; nombre: string; que: string; glifo: string }[] = [
  { id: "repaso",       nombre: "Repaso",       que: "20 reactivos mezclados",      glifo: "R" },
  { id: "contrarreloj", nombre: "Contrarreloj", que: "90 segundos, los que puedas", glifo: "90" },
  { id: "farmadle",     nombre: "Farmadle",     que: "adivina el fármaco del día",  glifo: "F" },
];

/**
 * La hoja de la columna.
 *
 * Va en un `<style>` dentro del componente, como `chat.tsx` y `boton-vivo.tsx`:
 * `:hover`, `:active` y las consultas de medio no caben en el atributo
 * `style`, y `app/estilos/global.css` no se toca desde aquí.
 *
 * Cada medida sale de la escala del sistema. Los sangrados negativos de las
 * filas son exactamente `espacio-2`, así que el estado del cursor se estira
 * 8 px a cada lado y aun así se queda a 12 px del filo redondeado de la
 * tarjeta: no cruza la esquina, que es lo que antes hacía que las filas se
 * vieran como papeles encimados.
 */
const HOJA = `
/* ══ EL PANEL DE VIDRIO ══════════════════════════════════════════════════
   Lo primero, porque cambia lo que se puede prometer: el VIDRIO NECESITA ALGO
   DETRÁS QUE DESENFOCAR. En la plantilla la píldora flota sobre una foto; aquí
   el panel vive en una columna sobre fondo blanco, y un «backdrop-filter»
   sobre blanco plano no muestra absolutamente nada.

   Así que el vidrio se construye con lo que SÍ funciona sobre blanco: relleno
   translúcido —para que el fondo se vea a través y el panel no sea una placa
   opaca—, un filo de un pelo y una sombra larga y suave que lo despega. El
   desenfoque se declara igual porque cuando el panel se apila sobre el
   contenido en el teléfono, ahí sí tiene algo que difuminar.

   Los tres tramos ya no se distinguen por RELLENO sino por OPACIDAD: el que
   manda es el más sólido, el que acompaña queda a medias y el pozo casi
   desaparece. Es la misma jerarquía de antes contada con transparencia en vez
   de con color, que es lo que hace que se lea como una sola pieza de vidrio
   con zonas de distinto grosor y no como tres bloques pegados. */
.sai-panel-tramo {
  /* De 20 a 32: el panel estaba apretado y era la queja de siempre. */
  padding: var(--sai-espacio-5);
}
/* LA FRONTERA ENTRE TRAMOS, de vuelta.
   Al pasar el panel a vidrio cambié la separación de RELLENO a OPACIDAD, y
   sobre una placa ya translúcida la diferencia de opacidad entre tramos es
   demasiado sutil: los tres bloques se funden y la columna se lee como una
   lista corrida sin principio ni final. Un filo de un pelo cuesta nada y
   devuelve la estructura sin meter otro gris. */
.sai-panel-tramo + .sai-panel-tramo { border-top: 1px solid var(--sai-color-filo); }

/* El que manda: el tinte del acento, muy diluido. Sobre él la tinta da 11.0:1
   y el texto medio 5.2:1 — medidos sobre el color resultante, no sobre el
   token sin mezclar. */
.sai-panel-manda {
  background: color-mix(in srgb, var(--sai-color-azul-050) 70%, transparent);
}

/* El pozo: casi nada. Antes se hundía por ser MÁS OSCURO que el papel; ahora
   se hunde por ser más TRANSPARENTE, que es la misma lectura sin meter otro
   gris en una columna que ya tenía demasiados. */
.sai-panel-pozo {
  background: color-mix(in srgb, var(--sai-color-relleno) 45%, transparent);
}

/* ── La barra de la meta, que además es el filo del tramo ────────────────── */
.sai-panel-pulso {
  height: 3px;
  background: var(--sai-color-relleno);
  overflow: hidden;
}
.sai-panel-pulso > span {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, var(--sai-color-azul-300), var(--sai-color-azul-600));
  transition: width var(--sai-tiempo-profundidad) var(--sai-curva);
}

/* ── La fila tocable, base de las dos listas ─────────────────────────────── */
.sai-panel-fila {
  box-sizing: border-box;
  width: calc(100% + var(--sai-espacio-2) + var(--sai-espacio-2));
  margin-inline: calc(var(--sai-espacio-2) * -1);
  min-height: var(--sai-espacio-tactil);
  padding: var(--sai-espacio-2);
  border: 0;
  background: transparent;
  border-radius: var(--sai-radio-fila);
  text-align: left;
  cursor: pointer;
  font-family: var(--sai-tipo-familia);
  -webkit-tap-highlight-color: transparent;
  transition:
    background var(--sai-tiempo-hover) var(--sai-curva),
    transform var(--sai-tiempo-presion) var(--sai-curva);
}

/* El tema: puesto en su columna, título y motivo alineados bajo la misma
   vertical. Sin barra: el orden ya es la información. */
.sai-panel-tema {
  display: grid;
  grid-template-columns: var(--sai-espacio-4) 1fr;
  row-gap: 4px;
  align-items: baseline;
}

/* El modo: glifo, nombre y flecha. La flecha vive apagada y avanza al pasar
   el cursor — es lo que dice «esto te lleva a otro lado» sin escribirlo. */
.sai-panel-modo {
  display: grid;
  grid-template-columns: var(--sai-espacio-5) 1fr var(--sai-espacio-4);
  align-items: center;
  column-gap: var(--sai-espacio-3);
}

.sai-panel-glifo {
  display: grid;
  place-items: center;
  width: var(--sai-espacio-5);
  height: var(--sai-espacio-5);
  border-radius: var(--sai-radio-pildora);
  border: 1px solid var(--sai-color-borde);
  font-size: var(--sai-tipo-cuerpo-s);
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-texto-medio);
  transition:
    background var(--sai-tiempo-hover) var(--sai-curva),
    border-color var(--sai-tiempo-hover) var(--sai-curva),
    color var(--sai-tiempo-hover) var(--sai-curva);
}

.sai-panel-flecha {
  display: grid;
  place-items: center;
  color: var(--sai-color-apagado-claro);
  transition:
    transform var(--sai-tiempo-hover) var(--sai-curva),
    color var(--sai-tiempo-hover) var(--sai-curva);
}

/* ── El mando del pozo, solo en pantalla angosta ─────────────────────────── */
.sai-panel-mando {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: var(--sai-espacio-2);
  width: 100%;
  min-height: var(--sai-espacio-tactil);
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-cuerpo);
  color: var(--sai-color-tinta);
  -webkit-tap-highlight-color: transparent;
}
.sai-panel-mando-glifo {
  margin-left: auto;
  display: grid;
  place-items: center;
  color: var(--sai-color-apagado);
  transition: transform var(--sai-tiempo-hover) var(--sai-curva);
}
.sai-panel-mando[aria-expanded="true"] .sai-panel-mando-glifo { transform: rotate(180deg); }

/* ── Cursor fino: el hover. En táctil el navegador finge uno que no se retira
      hasta el siguiente toque, y la fila se queda encendida a media pantalla. */
@media (hover: hover) and (pointer: fine) {
  .sai-panel-fila:hover { background: var(--sai-color-relleno); }
  /* Dentro del pozo el relleno casi no se distingue del fondo hundido, así
     que ahí la fila sube a papel: se levanta en vez de teñirse. */
  .sai-panel-pozo .sai-panel-fila:hover { background: var(--sai-color-papel); }
  .sai-panel-fila:hover .sai-panel-glifo {
    background: var(--sai-color-tinta);
    border-color: var(--sai-color-tinta);
    color: var(--sai-color-papel);
  }
  .sai-panel-fila:hover .sai-panel-flecha {
    transform: translateX(3px);
    color: var(--sai-color-tinta);
  }
  .sai-panel-mando:hover { color: var(--sai-color-tinta); }
}

/* ── Dedo: la presión, que es el único estado que el táctil sí produce ───── */
.sai-panel-fila:active { transform: scale(.99); }
.sai-panel-mando:active .sai-panel-mando-glifo { transform: scale(.9); }
.sai-panel-mando[aria-expanded="true"]:active .sai-panel-mando-glifo { transform: rotate(180deg) scale(.9); }

@media (prefers-reduced-motion: reduce) {
  .sai-panel-fila,
  .sai-panel-glifo,
  .sai-panel-flecha,
  .sai-panel-mando-glifo,
  .sai-panel-pulso > span { transition: none; }
  .sai-panel-fila:active { transform: none; }
  .sai-panel-fila:hover .sai-panel-flecha { transform: none; }
  .sai-panel-mando:active .sai-panel-mando-glifo { transform: none; }
  .sai-panel-mando[aria-expanded="true"]:active .sai-panel-mando-glifo { transform: rotate(180deg); }
}
`;

/** La flecha de «esto te lleva a otro lado». Dibujada a mano, como en el resto de la app. */
function Flecha() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
         stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

/** El galón del mando del pozo. */
function Galon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
         stroke="currentColor" strokeWidth="1.8"
         strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

/** El motivo por el que un tema está donde está. Nunca un porcentaje inventado. */
function Motivo({
  pct, intentos, asesino, style,
}: {
  pct: number | null;
  intentos: number;
  asesino: boolean;
  style?: React.CSSProperties;
}) {
  return (
    <span
      style={{
        display: "block",
        fontSize: "var(--sai-tipo-cuerpo-s)",
        lineHeight: "var(--sai-tipo-cuerpo-s-interlinea)" as unknown as number,
        color: "var(--sai-color-apagado)",
        ...style,
      }}
    >
      {pct == null
        ? "sin practicar"
        : `dominio ${pct}% · ${intentos} ${intentos === 1 ? "intento" : "intentos"}`}
      {asesino && (
        <>
          {" · "}
          {/* Terracota es atención, nunca alarma: v3.6 no tiene rojo.
              6.8:1 sobre el fuego 050 y 6.0:1 sobre el papel de la tarjeta. */}
          {/*
            EL ÉNFASIS ES TIPOGRÁFICO, NO CROMÁTICO.

            Terracota en SOAN es color de ESTADO y existe solo en el feedback
            de respuesta. Un tema que pesa ×1.6 es una prioridad, no un error
            del alumno; y el acento se reserva. El énfasis lo da el salto de
            contraste dentro de la frase: 5.52 → 12.52 de día, 5.59 → 13.39 de
            noche. Sin gastar un color.
          */}
          <span style={{ color: "var(--sai-color-tinta)", fontWeight: "var(--sai-tipo-peso-titulo)" as unknown as number }}>
            asesino ×1.6
          </span>
        </>
      )}
    </span>
  );
}

/** Un tema de respaldo: el 2, el 3 o el 4. Dos líneas, sin barra. */
function FilaTema({
  puesto, topico, pct, asesino, intentos, onIr,
}: {
  puesto: number;
  topico: Topico;
  pct: number | null;
  asesino: boolean;
  intentos: number;
  onIr: () => void;
}) {
  return (
    <button type="button" onClick={onIr} className="sai-panel-fila sai-panel-tema">
      <span
        style={{
          fontSize: "var(--sai-tipo-eyebrow)",
          fontVariantNumeric: "tabular-nums",
          color: "var(--sai-color-apagado-claro)",
        }}
      >
        {puesto}
      </span>
      <span style={{ fontSize: "var(--sai-tipo-cuerpo)", lineHeight: 1.35, color: "var(--sai-color-tinta)" }}>
        {topico.titulo}
      </span>
      <span aria-hidden />
      <Motivo pct={pct} intentos={intentos} asesino={asesino} />
    </button>
  );
}

export function Panel({
  materia,
  onPracticar,
  onGuia,
  onJuego,
}: {
  materia: Materia;
  onPracticar: (t: Topico) => void;
  onGuia: () => void;
  onJuego?: (j: IdJuego) => void;
}) {
  const [actividad, setActividad] = React.useState<Actividad>({});
  const [meta, setMeta] = React.useState(10);
  // Qué temas son asesinos lo dice el servidor, sobre el banco completo: el
  // navegador solo ve lo que el muro le dejó ver, y contarlos ahí haría que un
  // alumno gratis viera una prioridad distinta a la real.
  const [asesinos, setAsesinos] = React.useState<Set<string>>(new Set());
  const [prioridades, setPrioridades] = React.useState<
    { topico: Topico; prioridad: number; pct: number | null; asesino: boolean; intentos: number }[]
  >([]);

  /**
   * El pozo, recogido en el teléfono.
   *
   * Bajo 900 px esta columna se apila ARRIBA del temario: lo que aquí se
   * diseñe se ve completo antes que el contenido. El tramo que manda y los
   * temas de respaldo ganan ese lugar —son la razón de abrir la app—, pero
   * un mes entero de calendario y tres juegos por delante del temario son
   * ochocientos píxeles de scroll antes de llegar a lo que se vino a hacer.
   *
   * No se esconde: se recoge tras una fila de 44 px que dice qué hay dentro.
   * `global.css` documenta que ocultar la columna en móvil dejó contenido de
   * pago inalcanzable; un desplegable no oculta nada, cuesta un toque.
   *
   * Arranca abierto y se corrige al montar, como hace `marco.tsx` con la
   * columna recogida: decidir en el primer render hace que el servidor y el
   * navegador pinten cosas distintas y React reemplace el árbol entero.
   */
  const [estrecho, setEstrecho] = React.useState(false);
  const [pozoAbierto, setPozoAbierto] = React.useState(true);

  React.useEffect(() => {
    // El mismo corte que usa `global.css` para apilar la columna.
    const consulta = window.matchMedia("(max-width: 900px)");
    setEstrecho(consulta.matches);
    if (consulta.matches) setPozoAbierto(false);
    const alCambiar = (e: MediaQueryListEvent) => setEstrecho(e.matches);
    consulta.addEventListener("change", alCambiar);
    return () => consulta.removeEventListener("change", alCambiar);
  }, []);

  React.useEffect(() => {
    let vivo = true;
    fetch("/api/contenido")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (vivo && d) setAsesinos(new Set<string>(d.asesinos ?? [])); })
      .catch(() => {});
    return () => { vivo = false; };
  }, []);

  React.useEffect(() => {
    const refrescar = () => {
      setActividad({ ...leerDias() });
      setMeta(leerMeta());
    };
    refrescar();
    window.addEventListener(AVISO_PROGRESO, refrescar);
    return () => window.removeEventListener(AVISO_PROGRESO, refrescar);
  }, []);

  /**
   * El orden de ataque, y por qué.
   *
   * `prioridad = (1 − dominio) × (asesino ? 1.6 : 1)`. No es una fórmula
   * nueva: es exactamente la ponderación que el resto de la app ya usa para el
   * dominio, aplicada a decidir qué abrir. Un tema sin practicar cuenta como
   * dominio 0 —máxima necesidad— porque no saber si lo sabes es la misma
   * urgencia que no saberlo, y se marca aparte para no inventarle un
   * porcentaje que nadie midió.
   */
  React.useEffect(() => {
    const progreso = leerProgreso();
    const topicos = TEMARIO[materia].topicos;

    const filas = topicos.map((topico) => {
      let intentos = 0;
      let aciertos = 0;
      let asesino = false;
      for (const t of topico.temas) {
        const d = progreso[t];
        if (d) { intentos += d.intentos; aciertos += d.aciertos; }
        if (asesinos.has(t)) asesino = true;
      }
      const pct = intentos ? Math.round((aciertos / intentos) * 100) : null;
      // La fórmula vive en `lib/dominio.ts`. Estaba escrita aquí y otra
      // distinta en el temario, y las dos pantallas se contradecían en voz
      // alta sobre por dónde empezar.
      return { topico, prioridad: prioridadTopico(pct, asesino), pct, asesino, intentos };
    });

    filas.sort((a, b) => b.prioridad - a.prioridad);
    setPrioridades(filas);
  }, [materia, actividad, asesinos]);

  const hoy = actividad[claveDia()] ?? { intentos: 0, aciertos: 0 };
  const diasSeguidos = racha(actividad);
  const cumplida = hoy.intentos >= meta;
  const avance = Math.min(100, Math.round((hoy.intentos / meta) * 100));

  // El que manda sale de la lista; los demás la forman.
  const cabeza = prioridades[0] ?? null;
  const respaldo = prioridades.slice(1, VISIBLES);

  const textoHoy = cumplida
    ? `Meta de hoy cumplida: ${hoy.intentos} de ${meta}.`
    : hoy.intentos > 0
      ? `Llevas ${hoy.intentos} de ${meta} reactivos hoy.`
      : `Meta de hoy: ${meta} reactivos.`;

  const textoRacha =
    diasSeguidos > 0
      ? ` ${diasSeguidos} ${diasSeguidos === 1 ? "día seguido" : "días seguidos"}.`
      : " Empieza hoy y arranca tu racha.";

  const pozoVisible = !estrecho || pozoAbierto;

  return (
    // `padding={0}`: el aire lo pone cada tramo, para que su fondo llegue de
    // borde a borde. Con relleno en la tarjeta, cada tramo teñido dejaría
    // 20 px de papel a los lados y no se leería como un tramo.
    <div style={{ marginBottom: 12 }}>
      {/* `dangerouslySetInnerHTML` y no la constante como hijo de texto: React
          escapa los hijos de texto en el SERVIDOR y no en el cliente, así que
          un `>` o una comilla en un selector producen dos hojas distintas —
          React tira el HTML del servidor y repinta la raíz entera. Esta hoja
          tiene dos combinadores de hijo y seis comillas.
          No hay riesgo: es una constante de este archivo, no entra nada de un
          alumno ni de la red. */}
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />

      {/* EL VIDRIO VA POR LA PROP, no por CSS con !important.
          `Card` fusiona el `style` que recibe DESPUÉS de sus propios valores
          —`{...base, ...style}`— así que lo pasado aquí gana sin pelear. Mi
          primer intento fue una regla externa atacando al hijo directo, con
          tres `!important` y un color escrito a mano; el linter marcó las
          cuatro cosas y tenía razón en todas.
          El desenfoque se declara aunque sobre un fondo blanco plano no haga
          nada visible: en el teléfono el panel se apila SOBRE el contenido y
          ahí sí tiene qué difuminar. Declararlo cuesta cero y evita que el
          efecto exista en una pantalla y no en la otra. */}
      <Card
        level={0}
        padding={0}
        style={{
          background: "color-mix(in srgb, var(--sai-color-papel) 62%, transparent)",
          WebkitBackdropFilter: "blur(20px) saturate(1.4)",
          backdropFilter: "blur(20px) saturate(1.4)",
          // El filo y la sombra son lo que de verdad despega la placa: un
          // relleno translúcido sobre blanco sigue siendo blanco.
          boxShadow: "0 0 0 1px var(--sai-color-filo), var(--sai-sombra-3)",
          borderRadius: "var(--sai-radio-card)",
        }}
      >
        {/* ═══ 1 · MANDA ═══════════════════════════════════════════════════ */}
        {/* La cuenta regresiva se fue a la barra de estudio. Aquí abajo se iba
            con el scroll y desaparecía entera en el teléfono, que es donde más
            falta hace saber cuánto queda. Sin ella este tramo arranca por lo
            que de verdad manda: por dónde empezar. */}
        <section className="sai-panel-tramo sai-panel-manda">
          {cabeza && (
            <div>
              <p
                style={{
                  margin: 0,
                  fontSize: "var(--sai-tipo-cuerpo-s)",
                  color: "var(--sai-color-apagado)",
                }}
              >
                empieza por
              </p>
              <p
                style={{
                  margin: "4px 0 0",
                  fontSize: "var(--sai-tipo-titulo)",
                  lineHeight: "var(--sai-tipo-titulo-interlinea)" as unknown as number,
                  letterSpacing: "var(--sai-tipo-interletra-titulo)",
                  color: "var(--sai-color-tinta)",
                }}
              >
                {cabeza.topico.titulo}
              </p>
              <Motivo
                pct={cabeza.pct}
                intentos={cabeza.intentos}
                asesino={cabeza.asesino}
                style={{ marginTop: 4 }}
              />

              {/* La única acción de la columna, y la que se quiere que toquen.
                  El efecto vivo vive aquí y en ningún otro botón: el sistema
                  pide una acción principal por pantalla.

                  El botón dice «este tema» y no el nombre del tema porque el
                  nombre está dos líneas arriba a 20 px, y porque «Practicar
                  antimicrobianos y antisépticos» no cabe en 260 px sin
                  recortarse — `BotonVivo` no parte líneas, por diseño. */}
              <div style={{ marginTop: 20 }}>
                <BotonVivo
                  tamano="medio"
                  style={{ width: "100%", display: "grid" }}
                  onClick={() => onPracticar(cabeza.topico)}
                >
                  Practicar este tema
                </BotonVivo>
              </div>

              <p
                style={{
                  margin: "20px 0 0",
                  fontSize: "var(--sai-tipo-cuerpo-s)",
                  lineHeight: "var(--sai-tipo-cuerpo-s-interlinea)" as unknown as number,
                  color: "var(--sai-color-apagado)",
                }}
              >
                {textoHoy}
                {textoRacha}
              </p>
            </div>
          )}
        </section>

        {/* La meta, dibujada en el filo del tramo: 3 px que a la vez miden el
            día y separan lo que manda de lo que acompaña. Va oculta al lector
            de pantalla porque la línea de arriba ya dice la cifra exacta, y un
            `progressbar` sin nombre solo anuncia un porcentaje sin sujeto. */}
        <div className="sai-panel-pulso" aria-hidden>
          <span style={{ width: `${avance}%` }} />
        </div>

        {/* ═══ 2 · ACOMPAÑA ════════════════════════════════════════════════ */}
        {respaldo.length > 0 && (
          <section className="sai-panel-tramo">
            <div className="sai-eyebrow" style={{ marginBottom: 12 }}>después de ese</div>
            {respaldo.map((f, i) => (
              <FilaTema
                key={f.topico.titulo}
                puesto={i + 2}
                topico={f.topico}
                pct={f.pct}
                asesino={f.asesino}
                intentos={f.intentos}
                onIr={() => onPracticar(f.topico)}
              />
            ))}
            <p
              style={{
                margin: "12px 0 0",
                fontSize: "var(--sai-tipo-cuerpo-s)",
                lineHeight: "var(--sai-tipo-cuerpo-s-interlinea)" as unknown as number,
                color: "var(--sai-color-apagado-claro)",
              }}
            >
              Ordenado por lo que te falta; los temas asesinos pesan ×1.6.
            </p>
          </section>
        )}

        {/* ═══ 3 · SE CONSULTA ═════════════════════════════════════════════ */}
        <section className="sai-panel-tramo sai-panel-pozo">
          {estrecho && (
            <button
              type="button"
              className="sai-panel-mando"
              aria-expanded={pozoAbierto}
              aria-controls="sai-panel-pozo"
              onClick={() => setPozoAbierto((v) => !v)}
            >
              Juegos, calendario y ayuda
              <span className="sai-panel-mando-glifo" aria-hidden><Galon /></span>
            </button>
          )}

          <div id="sai-panel-pozo" hidden={!pozoVisible}>
            {onJuego && (
              <>
                <div
                  className="sai-eyebrow"
                  style={{ marginBottom: 8, marginTop: estrecho ? 12 : 0 }}
                >
                  juegos
                </div>
                {JUEGOS.map((j) => (
                  <button
                    key={j.id}
                    type="button"
                    className="sai-panel-fila sai-panel-modo"
                    onClick={() => onJuego(j.id)}
                  >
                    <span className="sai-panel-glifo" aria-hidden>{j.glifo}</span>
                    <span style={{ minWidth: 0 }}>
                      <span
                        style={{
                          display: "block",
                          fontSize: "var(--sai-tipo-cuerpo)",
                          color: "var(--sai-color-tinta)",
                        }}
                      >
                        {j.nombre}
                      </span>
                      <span
                        style={{
                          display: "block",
                          fontSize: "var(--sai-tipo-cuerpo-s)",
                          lineHeight: 1.35,
                          color: "var(--sai-color-apagado)",
                        }}
                      >
                        {j.que}
                      </span>
                    </span>
                    <span className="sai-panel-flecha" aria-hidden><Flecha /></span>
                  </button>
                ))}
              </>
            )}

            <div style={{ marginTop: 20 }}>
              <TiraDias actividad={actividad} />
            </div>

            {/* La ayuda cierra la columna como una fila más del pozo, y no
                como el `<Button variant="texto">` que estaba antes.

                Dos razones, y la primera es dura: ese botón pinta su etiqueta
                en `azul-600`, que sobre el pozo (#EDE3D7) da **3.62:1** —
                reprueba el mínimo de 4.5. Sobre el papel de la tarjeta pasaba
                con 6.1; al hundir el tramo dejó de pasar. Un componente del
                sistema puede quedarse corto cuando cambia el fondo bajo sus
                pies, y la salida es componer encima, no editar el paquete.
                La segunda: el pozo es una lista de cosas que se consultan, y
                la ayuda es una de ellas. Se ve como las demás. */}
            <button
              type="button"
              className="sai-panel-fila sai-panel-modo"
              onClick={onGuia}
              style={{ marginTop: 20 }}
            >
              <span className="sai-panel-glifo" aria-hidden>?</span>
              <span style={{ fontSize: "var(--sai-tipo-cuerpo)", color: "var(--sai-color-tinta)" }}>
                ¿Cómo funciona s.ai?
              </span>
              <span className="sai-panel-flecha" aria-hidden><Flecha /></span>
            </button>
          </div>
        </section>
      </Card>
    </div>
  );
}
