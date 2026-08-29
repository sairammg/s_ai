"use client";

import * as React from "react";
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
 * que saber que existía para encontrarlo. Llevaban una insignia con la inicial
 * —R, 90, F— dentro de un círculo con filo; se fue con el resto del cromo. Una
 * fila que ya dice «Repaso» y debajo «20 reactivos mezclados» no necesita que
 * además se le ponga una R al lado.
 */
export type IdJuego = "repaso" | "contrarreloj" | "farmadle";

const JUEGOS: { id: IdJuego; nombre: string; que: string }[] = [
  { id: "repaso",       nombre: "Repaso",       que: "20 reactivos mezclados" },
  { id: "contrarreloj", nombre: "Contrarreloj", que: "90 segundos, los que puedas" },
  { id: "farmadle",     nombre: "Farmadle",     que: "adivina el fármaco del día" },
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
/* ══ EL PANEL SIN PLACA ═══════════════════════════════════════════════════
   Antes esto era una tarjeta de vidrio con tres tramos teñidos: el que manda
   sobre azul diluido, el de respaldo a medias y un pozo casi transparente,
   todo dentro de un filo con sombra y esquina redonda.

   El encargo ahora es el contrario —lo más minimalista posible— así que se va
   la placa entera. La columna deja de ser un objeto encima de la página y
   pasa a ser parte de ella, que es como se comporta una barra lateral de
   Apple: nada de contenedor, nada de relleno de color, nada de sombra.

   Lo que separaba con material ahora separa con AIRE y con tipografía. Un
   rótulo gris pequeño abre cada grupo, y entre grupos hay 44 px. Queda UN
   filo en toda la columna, el que separa lo que se decide de lo que solo se
   consulta — que es el único corte que cambia de qué se está hablando.

   ── Qué se borró, y por qué no hacía falta ────────────────────────────────

   - LA PLACA DE VIDRIO. Sobre un fondo blanco plano el desenfoque no
     desenfoca nada; lo único que aportaba era el filo y la sombra, o sea un
     borde alrededor de una columna que ya está delimitada por su sitio.
   - LOS TRES FONDOS. Tres grises distintos en 260 px para decir «esto pesa
     más que esto». El tamaño de la letra ya lo dice, y gratis.
   - LA BARRA DE META de 3 px. El renglón que tiene encima dice «Llevas 8 de
     10 reactivos hoy»: la cifra exacta y la barra aproximada, la misma
     información dos veces y en dos idiomas.
   - LOS GLIFOS de los juegos —la R, el 90, la F en su círculo con filo—.
     Tres insignias para tres filas que ya traen su nombre escrito.
   - LA FLECHA QUE AVANZA al pasar el cursor. En una fila de lista el galón
     apunta y ya; moverlo es decoración.
*/
.sai-panel { font-family: var(--sai-tipo-familia); }

/* ── Los grupos ──────────────────────────────────────────────────────────── */
.sai-panel-respaldo { margin-top: var(--sai-espacio-6); }

/* EL ÚNICO FILO DE LA COLUMNA. Arriba se decide qué abrir; abajo se consulta
   lo que no es la tarea de hoy. Ese corte sí cambia de tema, y el aire solo
   no lo dice: dos grupos separados por espacio se leen como continuación. */
.sai-panel-utiles {
  margin-top: var(--sai-espacio-6);
  padding-top: var(--sai-espacio-5);
  border-top: 1px solid var(--sai-color-filo);
}

/* ── Tipografía ──────────────────────────────────────────────────────────── */
/* El rótulo NO va en versalitas espaciadas como el resto de la app. En una
   columna de 260 px había tres seguidas y el ojo las leía antes que el
   contenido, que es exactamente al revés de lo que tiene que pasar. Aquí es
   un renglón gris chico, y el contenido manda. */
.sai-panel-rotulo {
  margin: 0 0 var(--sai-espacio-1);
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-s-interlinea);
  color: var(--sai-color-apagado-claro);
}

.sai-panel-titular {
  margin: 0;
  font-size: var(--sai-tipo-titulo);
  font-weight: var(--sai-tipo-peso-titulo);
  letter-spacing: var(--sai-tipo-interletra-titulo);
  line-height: var(--sai-tipo-titulo-interlinea);
  color: var(--sai-color-tinta);
  text-wrap: balance;
}

.sai-panel-accion { margin-top: var(--sai-espacio-4); }

.sai-panel-hoy {
  margin: var(--sai-espacio-4) 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-s-interlinea);
  color: var(--sai-color-apagado);
}

.sai-panel-pie {
  margin: var(--sai-espacio-3) 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-s-interlinea);
  color: var(--sai-color-apagado-claro);
}

/* ── La fila tocable, base de las dos listas ─────────────────────────────── */
/* Los sangrados negativos son exactamente «espacio-2»: el estado del cursor se
   estira 8 px a cada lado del texto, así que la fila encendida se lee como una
   fila y no como una palabra con fondo. */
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

/* El tema de respaldo: el puesto en su columna, título y motivo bajo la misma
   vertical. Sin barra: el orden ya es la información. */
.sai-panel-tema {
  display: grid;
  grid-template-columns: var(--sai-espacio-4) 1fr;
  row-gap: var(--sai-espacio-1);
  align-items: baseline;
}

/* La fila de utilidad: nombre y galón. Dos columnas donde había tres. */
.sai-panel-modo {
  display: grid;
  grid-template-columns: 1fr var(--sai-espacio-3);
  align-items: center;
  column-gap: var(--sai-espacio-3);
}

.sai-panel-galon {
  display: grid;
  place-items: center;
  color: var(--sai-color-apagado-claro);
  transition: color var(--sai-tiempo-hover) var(--sai-curva);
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
  /* «papel» y no «relleno»: sin la placa debajo, la columna se apoya en el
     blanco de la página, y ahí el relleno de control pesa como un bloque.
     El papel es el escalón mínimo que se nota. */
  .sai-panel-fila:hover { background: var(--sai-color-papel); }
  .sai-panel-fila:hover .sai-panel-galon { color: var(--sai-color-tinta); }
  .sai-panel-mando:hover { color: var(--sai-color-tinta); }
}

/* ── Dedo: la presión, que es el único estado que el táctil sí produce ───── */
.sai-panel-fila:active { transform: scale(.99); }
.sai-panel-mando:active .sai-panel-mando-glifo { transform: scale(.9); }
.sai-panel-mando[aria-expanded="true"]:active .sai-panel-mando-glifo { transform: rotate(180deg) scale(.9); }

@media (prefers-reduced-motion: reduce) {
  .sai-panel-fila,
  .sai-panel-galon,
  .sai-panel-mando-glifo { transition: none; }
  .sai-panel-fila:active { transform: none; }
  .sai-panel-mando:active .sai-panel-mando-glifo { transform: none; }
  .sai-panel-mando[aria-expanded="true"]:active .sai-panel-mando-glifo { transform: rotate(180deg); }
}
`;

/**
 * El galón de fila. Antes era una flecha «→» que además avanzaba al pasar el
 * cursor: una flecha promete un salto y se movía para prometerlo más. En una
 * lista de utilidades lo que hace falta es apuntar, y eso lo hace un galón
 * quieto. Trazo de 1.6 y no de 2: a 13 px una flecha de 2 se ve como un tachón.
 */
function GalonFila() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
         stroke="currentColor" strokeWidth="1.6"
         strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 6l6 6-6 6" />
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
    <div className="sai-panel">
      {/* `dangerouslySetInnerHTML` y no la constante como hijo de texto: React
          escapa los hijos de texto en el SERVIDOR y no en el cliente, así que
          un `>` o una comilla en un selector producen dos hojas distintas —
          React tira el HTML del servidor y repinta la raíz entera. Esta hoja
          tiene dos combinadores de hijo y varias comillas.
          No hay riesgo: es una constante de este archivo, no entra nada de un
          alumno ni de la red. */}
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />

      {/* ═══ 1 · QUÉ ABRIR AHORA ═════════════════════════════════════════════
          La columna tiene UNA pregunta que contestar, y esto es la respuesta:
          el rótulo, el tema, por qué ese, el botón que lo abre y cuánto llevas
          hoy. Cinco renglones seguidos, sin caja alrededor. */}
      {cabeza && (
        <section className="sai-panel-cabeza">
          <p className="sai-panel-rotulo">empieza por</p>
          <h2 className="sai-panel-titular">{cabeza.topico.titulo}</h2>
          <Motivo
            pct={cabeza.pct}
            intentos={cabeza.intentos}
            asesino={cabeza.asesino}
            style={{ marginTop: "var(--sai-espacio-1)" }}
          />

          {/* La única acción de la columna, y la que se quiere que toquen. El
              efecto vivo vive aquí y en ningún otro botón: el sistema pide una
              acción principal por pantalla.

              Dice «este tema» y no el nombre porque el nombre está dos
              renglones arriba, y porque «Practicar antimicrobianos y
              antisépticos» no cabe en 260 px sin recortarse — `BotonVivo` no
              parte líneas, por diseño. */}
          <div className="sai-panel-accion">
            <BotonVivo
              tamano="medio"
              style={{ width: "100%", display: "grid" }}
              onClick={() => onPracticar(cabeza.topico)}
            >
              Practicar este tema
            </BotonVivo>
          </div>

          {/* La meta, en una frase. Aquí abajo había además una barra de 3 px
              que decía lo mismo de forma aproximada: la cifra exacta gana. */}
          <p className="sai-panel-hoy">
            {textoHoy}
            {textoRacha}
          </p>
        </section>
      )}

      {/* ═══ 2 · SI EL PRIMERO NO CONVENCE ═══════════════════════════════════ */}
      {respaldo.length > 0 && (
        <section className="sai-panel-respaldo">
          <p className="sai-panel-rotulo">después de ese</p>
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
          <p className="sai-panel-pie">
            Ordenado por lo que te falta; los temas asesinos pesan ×1.6.
          </p>
        </section>
      )}

      {/* ═══ 3 · LO QUE SOLO SE CONSULTA ═════════════════════════════════════
          Único filo de la columna. Arriba se decide qué abrir; de aquí para
          abajo son utilidades, y ese corte sí cambia de qué se habla. */}
      <section className="sai-panel-utiles">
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
              <p
                className="sai-panel-rotulo"
                style={{ marginTop: estrecho ? "var(--sai-espacio-3)" : 0 }}
              >
                juegos
              </p>
              {JUEGOS.map((j) => (
                <button
                  key={j.id}
                  type="button"
                  className="sai-panel-fila sai-panel-modo"
                  onClick={() => onJuego(j.id)}
                >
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
                        lineHeight: "var(--sai-tipo-cuerpo-s-interlinea)" as unknown as number,
                        color: "var(--sai-color-apagado)",
                      }}
                    >
                      {j.que}
                    </span>
                  </span>
                  <span className="sai-panel-galon" aria-hidden><GalonFila /></span>
                </button>
              ))}
            </>
          )}

          <div style={{ marginTop: "var(--sai-espacio-4)" }}>
            <TiraDias actividad={actividad} />
          </div>

          {/* La ayuda cierra la columna como una fila más, y no como el
              `<Button variant="texto">` que estaba antes: ese botón pinta su
              etiqueta en `azul-600`, y cuando el tramo se hundió dejó de
              cumplir el 4.5:1. La salida fue componer encima, no editar el
              paquete. Ahora además el fondo es blanco y el azul volvería a
              pasar — pero la fila se queda igual: el bloque es una lista de
              cosas que se consultan, y la ayuda es una de ellas. */}
          <button
            type="button"
            className="sai-panel-fila sai-panel-modo"
            onClick={onGuia}
            style={{ marginTop: "var(--sai-espacio-4)" }}
          >
            <span style={{ fontSize: "var(--sai-tipo-cuerpo)", color: "var(--sai-color-tinta)" }}>
              ¿Cómo funciona s.ai?
            </span>
            <span className="sai-panel-galon" aria-hidden><GalonFila /></span>
          </button>
        </div>
      </section>
    </div>
  );
}
