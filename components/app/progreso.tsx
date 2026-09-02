"use client";

import * as React from "react";
import {
  Badge,
  Banner,
  Button,
  DomainMap,
  EmptyState,
  ProgressBar,
  Table,
} from "@/components/sai";
import { calcularDominio, type FilaDominio } from "@/lib/dominio";
import { AVISO_PROGRESO, leerProgreso, type Progreso as Registro } from "@/lib/progreso";
import { Arco } from "@/components/app/arco";
import { TituloSeccion } from "@/components/app/titular";
import { TEMARIO } from "@/lib/temario";
import { BotonVivo } from "@/components/app/boton-vivo";

/**
 * Una cifra con su rótulo, como las tarjetas de dos en dos de la referencia.
 * El rótulo va arriba y chico, la cifra grande, y el pie explica de qué es —
 * un número sin denominador no dice nada.
 */

/**
 * El mosaico de Progreso.
 *
 * Va en un `<style>` dentro del archivo, como `panel.tsx` y `chat.tsx`: las
 * consultas de medio y los estados no caben en el atributo `style`.
 *
 * Sin comillas invertidas en el contenido: esto es una plantilla literal.
 */
const HOJA_BENTO = `
/* ══ PROGRESO, EN EL LENGUAJE DE LA PLANTILLA ═══════════════════════════════
   Antes esto era un mosaico de seis columnas donde cada pieza declaraba cuánto
   ocupaba. Funcionaba, pero es un tablero, y la plantilla no tiene tableros:
   tiene tarjetas anchas, una por renglón, con mucho aire dentro.

   El cambio no es solo de forma. En el mosaico la jerarquía la daba el TAMAÑO
   —lo ancho manda—, y aquí todas miden igual, así que la jerarquía la da el
   ORDEN: primero cuánto llevas, luego dónde flojeas, después qué hacer. Se lee
   de arriba abajo, que es como se lee una página. */
.sai-bento { display: grid; grid-template-columns: 1fr; gap: 12px; margin-bottom: 20px; }

.sai-tile {
  display: flex;
  flex-direction: column;
  /* Aire de la plantilla: 44 dentro, no 20. Es la diferencia entre una ficha y
     una tarjeta. */
  padding: var(--sai-espacio-6);
  border-radius: var(--sai-radio-card);
  background: var(--sai-color-papel);
  /* Sobre el fondo blanco el relleno gris solo aporta dE 2.42: el filo pone
     los otros 11.28. Sin él la tarjeta no existe. */
  box-shadow: 0 0 0 1px var(--sai-color-filo);
  box-sizing: border-box;
  min-width: 0;
}

/* ── Las tres cifras, dentro de la tarjeta de dominio ────────────────────── */
.sai-cifras {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(180px, 100%), 1fr));
  gap: var(--sai-espacio-4);
  margin-top: var(--sai-espacio-5);
  padding-top: var(--sai-espacio-5);
  border-top: 1px solid var(--sai-color-filo);
}
.sai-tile-cifra { display: flex; align-items: baseline; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.sai-tile-numero {
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-dato);
  /* Peso 300: los datos de esta app van ligeros. Un número en el peso del
     display deja de leerse como dato y compite con los titulares. */
  font-weight: var(--sai-tipo-peso-dato);
  letter-spacing: var(--sai-tipo-interletra-dato);
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-tinta);
}
.sai-tile-unidad { font-size: var(--sai-tipo-cuerpo-s); color: var(--sai-color-apagado); font-variant-numeric: tabular-nums; }
.sai-tile-pie { margin-top: 8px; font-size: var(--sai-tipo-cuerpo-s); line-height: var(--sai-tipo-cuerpo-s-interlinea); color: var(--sai-color-apagado); }

/* El juicio al lado del número. Los tres tonos salen del vocabulario que ya
   existe: menta es «verificado», terracota es «atención», el neutro no dice
   nada. No es una paleta nueva para esta pantalla. */
.sai-chip {
  display: inline-flex; align-items: center;
  height: 24px; padding: 0 8px; border-radius: 999px;
  font-size: var(--sai-tipo-eyebrow);
  font-weight: var(--sai-tipo-peso-titulo);
  letter-spacing: var(--sai-tipo-interletra-eyebrow);
  text-transform: uppercase; white-space: nowrap;
}
.sai-chip[data-tono=neutro]   { background: var(--sai-color-relleno);       color: var(--sai-color-texto-medio); }
.sai-chip[data-tono=bien]     { background: var(--sai-color-menta-050);     color: var(--sai-color-menta-900); }
.sai-chip[data-tono=atencion] { background: var(--sai-color-terracota-050); color: var(--sai-color-terracota-900); }

.sai-bento-vacio { margin: 12px 0 0; font-size: var(--sai-tipo-cuerpo-s); line-height: var(--sai-tipo-cuerpo-s-interlinea); color: var(--sai-color-apagado); }

/* ── La lista de temas ──────────────────────────────────────────────────── */
.sai-tema-fila { padding-block: var(--sai-espacio-3); }
.sai-tema-fila + .sai-tema-fila { border-top: 1px solid var(--sai-color-filo); }

@media (max-width: 640px) {
  .sai-tile { padding: var(--sai-espacio-4); }
}

/* ── El camino de hoy ───────────────────────────────────────────────────── */
.sai-camino { list-style: none; margin: 12px 0; padding: 0; display: grid; gap: 12px; }
.sai-camino-paso {
  display: grid;
  /* Tres columnas: el reloj, la barra y el cuerpo. El reloj lleva ancho fijo
     para que todos los tiempos queden en la misma vertical — con ancho
     automático, «empieza» y «+120 min» desalinean la columna entera. */
  grid-template-columns: 72px 4px 1fr;
  gap: 12px;
  align-items: stretch;
}
.sai-camino-reloj {
  font-size: var(--sai-tipo-cuerpo-s);
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-apagado);
  padding-top: 12px;
  text-align: right;
}
/* La barra de color de la referencia. Aquí el color SIGNIFICA: terracota es
   el paso de prioridad alta —donde estás fallando— y el acento los demás. No
   son colores de adorno por bloque como en el original. */
/* El camino de estudio: lo que TOCA HACER, así que va en la familia de acción.
   Iba en «azul-300», que además era un corte decorativo sin oficio.
   (Y sí, las comillas aquí son angulares: esto es una plantilla literal y una
   comilla invertida la cerraría a media hoja.) */
.sai-camino-barra { border-radius: 999px; background: var(--sai-color-accion-600); }
.sai-camino-paso[data-prioridad=alta] .sai-camino-barra { background: var(--sai-color-terracota-600); }

.sai-camino-cuerpo {
  padding: 12px 20px;
  border-radius: var(--sai-radio-fila);
  background: var(--sai-color-relleno);
  min-width: 0;
}
.sai-camino-cabeza { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 8px; }
.sai-camino-nombre {
  font-size: var(--sai-tipo-cuerpo);
  font-weight: var(--sai-tipo-peso-titulo);
  color: var(--sai-color-tinta);
}
.sai-camino-dura {
  margin-left: auto;
  font-size: var(--sai-tipo-cuerpo-s);
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-apagado);
}
.sai-camino-porque {
  margin: 0 0 8px;
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-s-interlinea);
  color: var(--sai-color-apagado);
}
.sai-camino-lista {
  margin: 0;
  padding-left: 20px;
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-s-interlinea);
  color: var(--sai-color-texto-medio);
}

/* En el teléfono el reloj se sube encima: 72 px de columna fija más la barra
   dejan el cuerpo en menos de 200 px, y ahí las viñetas se parten palabra por
   palabra. */
@media (max-width: 640px) {
  .sai-camino-paso { grid-template-columns: 4px 1fr; }
  .sai-camino-reloj {
    grid-column: 1 / -1;
    text-align: left;
    padding-top: 0;
  }
}
`;

/**
 * Cuántos temas EXISTEN en el banco, entre las dos materias.
 *
 * Va fuera del componente y sin `useMemo`: no depende de nada que cambie, y
 * dentro del cuerpo caía DESPUÉS del `return` temprano de «sin práctica
 * todavía». Un hook después de una salida condicional se ejecuta unas veces
 * sí y otras no, y React tira el árbol con «rendered more hooks than during
 * the previous render». No hacía falta el hook: hacía falta no ponerlo.
 *
 * Y el número importa porque la fracción estaba comparando unidades
 * distintas: `filas` sale de `progreso`, indexado por el tema del BANCO y
 * cruzando las dos materias, mientras el denominador contaba TÓPICOS del
 * temario de teoría. En pantalla salía «24 / 18» — más temas con dato que
 * temas en el temario, que es imposible. El fallo ya estaba antes; ponerlos
 * juntos solo lo hizo visible.
 *
 * El `Set` es porque un mismo tema puede aparecer en dos tópicos.
 */
const UNIVERSO_TEMAS = (() => {
  const t = new Set<string>();
  for (const m of Object.values(TEMARIO)) {
    for (const topico of m.topicos) for (const x of topico.temas) t.add(x);
  }
  return t.size;
})();

function Cifra({
  rotulo, valor, unidad, pie, chip, tono = "neutro",
}: {
  rotulo: string;
  valor: string;
  /** La unidad, pequeña y pegada a la cifra: «39 %», «52 min». */
  unidad?: string;
  pie: string;
  /** El juicio al lado del número: «excelente», «hay que verlo». */
  chip?: string;
  tono?: "neutro" | "bien" | "atencion";
}) {
  return (
    <div className="sai-tile">
      <div className="sai-eyebrow">{rotulo}</div>
      <div className="sai-tile-cifra">
        <span className="sai-tile-numero">{valor}</span>
        {unidad ? <span className="sai-tile-unidad">{unidad}</span> : null}
        {chip ? <span className="sai-chip" data-tono={tono}>{chip}</span> : null}
      </div>
      <div className="sai-tile-pie">{pie}</div>
    </div>
  );
}

/**
 * s-result / s-dash: el diagnóstico, pero con lo que el alumno resolvió de
 * verdad. El original inventaba las respuestas cuando no había sesión
 * (`computeDx` simulaba «un patrón realista»); aquí, sin práctica, la pantalla
 * lo dice y no dibuja nada.
 */

const PALABRA: Record<FilaDominio["estado"], string> = {
  atencion: "foco rojo",
  repasar: "a repasar",
  solido: "sólido",
};

const TONO: Record<FilaDominio["estado"], "revision" | "inferido" | "verificado"> = {
  atencion: "revision",
  repasar: "inferido",
  solido: "verificado",
};

type Mapa = {
  titular: string;
  orden: Array<{
    concepto: string;
    prioridad: string;
    porque_truena: string;
    que_estudiar: string[];
    tiempo_sugerido_min: number;
  }>;
  cierre: string;
};

export function Progreso({ onPracticar }: { onPracticar: () => void }) {
  const [registro, setRegistro] = React.useState<Registro>({});
  const [asesinos, setAsesinos] = React.useState<Set<string>>(new Set());
  const [mapa, setMapa] = React.useState<Mapa | null>(null);
  const [fuente, setFuente] = React.useState<"ia" | "fallback" | null>(null);
  const [armando, setArmando] = React.useState(false);
  const [avisoMapa, setAvisoMapa] = React.useState<string | null>(null);

  React.useEffect(() => {
    const refrescar = () => setRegistro({ ...leerProgreso() });
    refrescar();
    window.addEventListener(AVISO_PROGRESO, refrescar);
    return () => window.removeEventListener(AVISO_PROGRESO, refrescar);
  }, []);

  // Qué temas son asesinos lo dice el servidor, sobre el banco completo. Antes
  // se deducía del contenido recibido, que en plan gratis viene recortado: un
  // asesino sin reactivos en la probadita no se marcaba y su ×1.6 no se
  // aplicaba, así que el dominio subía al pagar sin haber contestado nada.
  React.useEffect(() => {
    let vivo = true;
    fetch("/api/contenido")
      .then((r) => (r.ok ? r.json() : null))
      .then((datos) => {
        if (!vivo || !datos) return;
        setAsesinos(new Set<string>(datos.asesinos ?? []));
      })
      .catch(() => {});
    return () => { vivo = false; };
  }, []);

  const { general, filas } = React.useMemo(
    () => calcularDominio(registro, asesinos),
    [registro, asesinos]
  );

  /**
   * El mapa se arma con el dominio real, no con conceptos de ejemplo. El
   * servidor responde `fuente: "fallback"` cuando no hay llave de Anthropic o
   * la IA tarda: el alumno siempre recibe un plan.
   */
  async function armarMapa() {
    setArmando(true);
    setAvisoMapa(null);
    try {
      const r = await fetch("/api/mapa-estudio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          materia: "teoria",
          dominio: general,
          conceptos: filas.map((f) => ({
            concepto: f.tema,
            pct: f.pct,
            estado: f.estado === "atencion" ? "danger" : f.estado === "repasar" ? "warn" : "ok",
            asesino: f.asesino,
          })),
        }),
      });
      if (r.status === 402) { setAvisoMapa("El mapa con IA es del plan profundo."); return; }
      if (r.status === 401) { setAvisoMapa("Inicia sesión para usar la IA."); return; }
      if (!r.ok) { setAvisoMapa("No se pudo armar el mapa. Intenta de nuevo."); return; }
      const d = await r.json();
      setMapa(d.mapa);
      setFuente(d.fuente ?? null);
    } catch {
      setAvisoMapa("No se pudo conectar. Intenta de nuevo.");
    } finally {
      setArmando(false);
    }
  }

  if (general == null) {
    return (
      <EmptyState
        level={0}
        title="Sin práctica todavía"
        description="Tu dominio se arma con lo que resuelves. Abre un tema y contesta unos reactivos: aquí aparece en cuanto haya con qué medirlo."
        action={<Button variant="secundaria" size="medio" onClick={onPracticar}>Ir al temario</Button>}
      />
    );
  }

  // El mapa tiene seis ejes fijos: los seis temas con más práctica.
  const ejes = filas.slice().sort((a, b) => b.intentos - a.intentos).slice(0, 6);

  /*
   * LOS RÓTULOS YA NO SE RECORTAN.
   *
   * Aquí vivía un `rotuloEje` que cortaba el nombre a 18 caracteres por la
   * última palabra que cupiera: «Sistema nervioso…», «Reposición de…». No era
   * una decisión de diseño, era una servidumbre del SVG — un `<text>` no se
   * envuelve, así que un nombre largo se salía del `viewBox` y desaparecía.
   *
   * En la Fase 2 los rótulos del mapa pasaron a ser HTML, que se envuelve
   * solo. Así que el recorte sobra y los temas se llaman como se llaman.
   */

  const faltan = 6 - ejes.length;

  const resueltos = filas.reduce((a, f) => a + f.intentos, 0);
  const correctos = filas.reduce((a, f) => a + f.aciertos, 0);
  const rojos = filas.filter((f) => f.estado === "atencion").length;



  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: HOJA_BENTO }} />

      {/*
        UNA TARJETA POR RENGLÓN, y el orden hace de jerarquía.
        En el mosaico anterior mandaba el TAMAÑO —lo ancho pesaba más—, pero
        aquí todas las tarjetas miden igual, así que quien ordena es la
        SECUENCIA: cuánto llevas, dónde flojeas, qué hacer. Se lee de arriba
        abajo, que es como se lee una página.
      */}
      {/*
        PROGRESO ERA UNA DE LAS TRES ZONAS SIN ENCABEZADO.
        Abría directamente con el arco: para un lector de pantalla no tenía
        título, y para cualquiera no decía qué estaba mirando ni con qué
        criterio. El titular lo dice, y la línea de contexto trae el dato que
        contesta «¿y ahora qué?»: cuántos temas están por debajo del 50 %.
      */}
      <TituloSeccion
        rotulo="Progreso"
        titulo={general !== null ? `${general} % de dominio` : "Tu dominio"}
        contexto={
          rojos > 0
            ? `${rojos} ${rojos === 1 ? "tema está" : "temas están"} por debajo del 50 %. Son los que conviene atacar primero.`
            : "Ningún tema por debajo del 50 %. Ahora toca subir los que traes a medias."
        }
      />

      <div className="sai-bento">

        {/* 1 · Cuánto llevas. El arco manda y las tres cifras lo acompañan
               DENTRO de la misma tarjeta: son la misma pregunta contada de dos
               maneras, y separarlas en cuatro tarjetas las volvía cuatro temas. */}
        <div className="sai-tile">
          <div className="sai-eyebrow">tu dominio</div>
          <div style={{ display: "grid", placeItems: "center", marginTop: 20 }}>
            <Arco valor={general} etiqueta="de lo que has resuelto" />
          </div>

          {/*
            LA PROMESA, DEBAJO DEL NÚMERO QUE LA NECESITA.

            Esta frase vivía en el pie del armazón y se pintaba en las ocho
            zonas, todo el rato. Repetida en Temario, en el Tutor y en el
            Calendario deja de leerse a la tercera pantalla, y se llevaba una
            franja de alto fijo en un teléfono donde el alto es lo escaso.

            Aquí sí contesta algo: es justo debajo del 58 % donde el alumno se
            pregunta de dónde salió ese número.
          */}
          <p className="sai-cuerpo-s sai-tenue sai-promesa">
            Tu nivel sale de lo que resuelves, no de un porcentaje inventado.
          </p>

          <div className="sai-cifras">
            <Cifra
              rotulo="resueltos"
              valor={String(resueltos)}
              pie={`${correctos} correctos`}
              chip={resueltos ? `${Math.round((correctos / resueltos) * 100)} % de acierto` : undefined}
              tono={resueltos && correctos / resueltos >= 0.7 ? "bien" : "neutro"}
            />
            <Cifra
              rotulo="temas con dato"
              valor={String(filas.length)}
              unidad={`/ ${UNIVERSO_TEMAS}`}
              pie="temas del banco, entre las dos materias"
            />
            <Cifra
              rotulo="foco rojo"
              valor={String(rojos)}
              pie="por debajo del 50 %"
              chip={rojos ? "hay que verlos" : "ninguno"}
              tono={rojos ? "atencion" : "bien"}
            />
          </div>
        </div>

        {/* 2 · Dónde flojeas. */}
        <div className="sai-tile">
          <div className="sai-eyebrow">por tema</div>
          {ejes.length >= 3 ? (
            <DomainMap
              /* Sin `style` en línea. El tope de ancho, el centrado y el
                 desbordamiento los pone ahora `componentes/radar.css`: eran
                 parches para que el texto SVG no se saliera, y ya no hay texto
                 SVG que se salga. */
              className="sai-radar-progreso"
              axes={[
                ...ejes.map((f) => f.tema),
                ...Array.from({ length: Math.max(0, faltan) }, () => "\u2014"),
              ]}
              values={[
                ...ejes.map((f) => f.pct),
                ...Array.from({ length: Math.max(0, faltan) }, () => 0),
              ]}
              kinds={[
                ...ejes.map(() => "motor" as const),
                ...Array.from({ length: Math.max(0, faltan) }, () => "sinDatos" as const),
              ]}
            />
          ) : (
            <p className="sai-bento-vacio">
              Con tres temas practicados aparece aquí el diagnóstico por eje.
              Llevas {ejes.length}.
            </p>
          )}
        </div>

        {/* 3 · El detalle, tema por tema. Iba suelto sobre el fondo, sin
               tarjeta: la única parte de la pantalla que no estaba contenida. */}
        <div className="sai-tile">
          <div className="sai-eyebrow" style={{ marginBottom: 12 }}>tema por tema</div>
          {filas.map((f) => (
            <div className="sai-tema-fila" key={f.tema}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                <span style={{ fontSize: "var(--sai-tipo-cuerpo)", color: "var(--sai-color-tinta)" }}>{f.tema}</span>
                {f.asesino && <span className="sai-eyebrow">preguntable · ×1.6</span>}
                <span style={{ marginLeft: "auto" }}>
                  <Badge tone={TONO[f.estado]} dot plain>{PALABRA[f.estado]}</Badge>
                </span>
              </div>
              <ProgressBar value={f.pct} valueLabel={`${f.pct} %`} height={6} />
            </div>
          ))}
        </div>
      </div>

      {/* El mes se fue a su propio destino, «Calendario», en el riel. Aquí
          competía con el dominio ponderado y el mapa de estudio, y era lo
          único de esta pantalla que se mira todos los días en vez de una vez
          por semana. */}

      {/* Mapa de estudio con IA: el plan de ataque sobre el dominio real. */}
      <div className="sai-tile" style={{ marginBottom: 12 }}>
        {/* El titular sube al peso de título. En 400 competía con el cuerpo y
            la tarjeta no tenía cabeza. */}
        <h2 style={{ margin: 0, fontSize: "var(--sai-tipo-titulo)", fontWeight: "var(--sai-tipo-peso-titulo)" as unknown as number, letterSpacing: "var(--sai-tipo-interletra-titulo)", color: "var(--sai-color-tinta)" }}>
          Mapa de estudio
        </h2>
        <p style={{ margin: "8px 0 20px", fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-apagado)" }}>
          Qué atacar primero, con tu dominio de ahora.
        </p>

        {!mapa && (
          <BotonVivo
            tamano="medio"
            tono="tinta"
            onClick={armarMapa}
            cargando={armando}
            texto="Armar mi mapa"
          />
        )}
        {avisoMapa && <Banner tone="aviso" style={{ marginTop: 12 }}>{avisoMapa}</Banner>}

        {mapa && (
          <>
            <p style={{ margin: "0 0 4px", fontSize: "var(--sai-tipo-cuerpo-l)", fontWeight: 500, color: "var(--sai-color-tinta)" }}>
              {mapa.titular}
            </p>
            {fuente === "fallback" && (
              <p style={{ margin: "0 0 12px", fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-apagado-claro)" }}>
                Plan determinista: la IA no respondió y este se arma con tus números.
              </p>
            )}
            {/*
              EL CAMINO, no una lista de pasos.
              La referencia pone las horas a la izquierda y una barra de color
              por bloque; aquí el equivalente honesto es el tiempo ACUMULADO,
              que sale de sumar `tiempo_sugerido_min` paso a paso. Deja de
              decir «este paso dura 12 minutos» —que no sitúa nada— y pasa a
              decir «a los 25 minutos vas por aquí», que es lo que un alumno
              usa para decidir si le entra hoy.
              El dato ya estaba en la respuesta y no se estaba aprovechando.
            */}
            <ol className="sai-camino">
              {mapa.orden.map((paso, i) => {
                const desde = mapa.orden
                  .slice(0, i)
                  .reduce((a, p) => a + (p.tiempo_sugerido_min || 0), 0);
                return (
                  <li key={paso.concepto} className="sai-camino-paso" data-prioridad={paso.prioridad}>
                    <div className="sai-camino-reloj">
                      {desde === 0 ? "empieza" : `+${desde} min`}
                    </div>
                    <div className="sai-camino-barra" aria-hidden />
                    <div className="sai-camino-cuerpo">
                      <div className="sai-camino-cabeza">
                        <span className="sai-camino-nombre">{paso.concepto}</span>
                        <span className="sai-chip" data-tono={paso.prioridad === "alta" ? "atencion" : "neutro"}>
                          {paso.prioridad}
                        </span>
                        <span className="sai-camino-dura">{paso.tiempo_sugerido_min} min</span>
                      </div>
                      <p className="sai-camino-porque">{paso.porque_truena}</p>
                      <ul className="sai-camino-lista">
                        {paso.que_estudiar.map((q) => <li key={q}>{q}</li>)}
                      </ul>
                    </div>
                  </li>
                );
              })}
            </ol>
            <p style={{ margin: 0, fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-apagado)" }}>{mapa.cierre}</p>
          </>
        )}
      </div>

      {/* La rejilla de cuatro columnas pide ~390 px y a 360 quedan 312. Sin
          este envoltorio empuja el `body` y saca desplazamiento horizontal en
          TODA la página, no solo en la tabla. Es el mismo remedio que ya usa
          el tablero del farmadle. */}
      <div style={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
      <Table
        dense
        columns={[
          { key: "tema", label: "Tema" },
          { key: "aciertos", label: "Aciertos", align: "right" },
          { key: "intentos", label: "Intentos", align: "right" },
          { key: "dominio", label: "Dominio", align: "right" },
        ]}
        rows={filas.map((f) => ({
          id: f.tema,
          tema: f.tema,
          aciertos: f.aciertos,
          intentos: f.intentos,
          dominio: `${f.pct} %`,
        }))}
      />
      </div>
    </>
  );
}
