"use client";

import * as React from "react";
import {
  Badge,
  Banner,
  Button,
  Card,
  DomainMap,
  EmptyState,
  ProgressBar,
  Table,
} from "@/components/sai";
import { calcularDominio, type FilaDominio } from "@/lib/dominio";
import { AVISO_PROGRESO, leerDias, leerProgreso, type Progreso as Registro } from "@/lib/progreso";
import { Calendario } from "@/components/app/calendario";
import type { Actividad } from "@/lib/agenda";
import { Arco } from "@/components/app/arco";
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
.sai-bento {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 20px;
  margin-bottom: 32px;
  align-items: stretch;
}
.sai-bento-arco    { grid-column: span 2; }
.sai-bento-grafica { grid-column: span 4; }
.sai-bento > .sai-tile:not(.sai-bento-arco):not(.sai-bento-grafica) { grid-column: span 2; }

/* La pieza base. Papel con filo de un pelo, igual que las tarjetas del
   temario: un solo lenguaje de contenedor en toda la app. */
.sai-tile {
  display: flex;
  flex-direction: column;
  padding: 20px;
  border-radius: var(--sai-radio-card);
  background: var(--sai-color-papel);
  box-shadow: 0 0 0 1px var(--sai-color-filo);
  box-sizing: border-box;
  min-width: 0;
}

/* El héroe: el único tinte pleno de la pantalla. El degradado va de 050 a 100
   —los dos cortes lavados—, nunca a 600: un 600 de fondo se lee como estado y
   aquí no hay ningún estado que comunicar, solo importancia. */
.sai-tile[data-heroe=si] {
  background: linear-gradient(145deg, var(--sai-color-azul-050) 0%, var(--sai-color-azul-100) 100%);
  box-shadow: none;
}
.sai-tile[data-heroe=si] .sai-eyebrow { color: var(--sai-color-azul-900); }

/* ── La cifra ───────────────────────────────────────────────────────────── */
.sai-tile-cifra {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}
.sai-tile-numero {
  font-family: var(--sai-tipo-familia);
  font-size: var(--sai-tipo-dato);
  /* Peso 300 y no el 700 del display: los datos de esta app van ligeros. Un
     número en 700 al lado de un titular en 700 deja de ser dato y se vuelve
     otro titular. */
  font-weight: var(--sai-tipo-peso-dato);
  letter-spacing: var(--sai-tipo-interletra-dato);
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-tinta);
}
.sai-tile-unidad {
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado);
  font-variant-numeric: tabular-nums;
}
.sai-tile-pie {
  margin-top: 8px;
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-s-interlinea);
  color: var(--sai-color-apagado);
}

/* El juicio al lado del número, como en la referencia. Los tres tonos salen
   del vocabulario que ya existe: menta es «verificado», terracota es
   «atención» y el neutro no dice nada — son los mismos que usa el resto de la
   app, no una paleta nueva para esta pantalla. */
.sai-chip {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 8px;
  border-radius: 999px;
  font-size: var(--sai-tipo-eyebrow);
  font-weight: var(--sai-tipo-peso-titulo);
  letter-spacing: var(--sai-tipo-interletra-eyebrow);
  text-transform: uppercase;
  white-space: nowrap;
}
.sai-chip[data-tono=neutro]   { background: var(--sai-color-relleno);        color: var(--sai-color-texto-medio); }
.sai-chip[data-tono=bien]     { background: var(--sai-color-menta-050);      color: var(--sai-color-menta-900); }
.sai-chip[data-tono=atencion] { background: var(--sai-color-terracota-050);  color: var(--sai-color-terracota-900); }

.sai-bento-vacio {
  margin: 12px 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-s-interlinea);
  color: var(--sai-color-azul-900);
}

/* Bajo 1000 px el mosaico se rompe en dos columnas y el héroe pasa a ancho
   completo: una gráfica de seis ejes en media pantalla estrecha no se lee.
   Bajo 640 todo se apila — apretar seis columnas en un teléfono no es un
   mosaico, es una lista con menos aire. */
@media (max-width: 1000px) {
  .sai-bento { grid-template-columns: repeat(2, 1fr); gap: 12px; }
  .sai-bento-arco,
  .sai-bento-grafica,
  .sai-bento > .sai-tile:not(.sai-bento-arco):not(.sai-bento-grafica) { grid-column: span 2; }
}
@media (max-width: 640px) {
  .sai-bento { grid-template-columns: 1fr; }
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
.sai-camino-barra { border-radius: 999px; background: var(--sai-color-azul-300); }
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
  const [dias, setDias] = React.useState<Actividad>({});
  const [asesinos, setAsesinos] = React.useState<Set<string>>(new Set());
  const [mapa, setMapa] = React.useState<Mapa | null>(null);
  const [fuente, setFuente] = React.useState<"ia" | "fallback" | null>(null);
  const [armando, setArmando] = React.useState(false);
  const [avisoMapa, setAvisoMapa] = React.useState<string | null>(null);

  React.useEffect(() => {
    const refrescar = () => { setRegistro({ ...leerProgreso() }); setDias({ ...leerDias() }); };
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

  /**
   * Los rótulos de los ejes se recortan.
   *
   * El svg del paquete dibuja el texto DENTRO de su `viewBox`, así que un
   * nombre largo no se envuelve ni se encoge: se sale y desaparece por el
   * borde. En pantalla se leía «OGÍA GENERAL» y «RDIOVASCULAR» — parecía un
   * fallo de render, y de hecho lo era.
   *
   * Se corta por la última palabra que quepa, no a mitad de palabra: «Sistema
   * nervioso…» se entiende, «Sistema nervios…» se lee como una errata.
   */
  const rotuloEje = (t: string) => {
    if (t.length <= 18) return t;
    const palabras = t.split(" ");
    let corto = palabras[0];
    for (const p of palabras.slice(1)) {
      if ((corto + " " + p).length > 18) break;
      corto += " " + p;
    }
    return corto + "\u2026";
  };
  const faltan = 6 - ejes.length;

  const resueltos = filas.reduce((a, f) => a + f.intentos, 0);
  const correctos = filas.reduce((a, f) => a + f.aciertos, 0);
  const rojos = filas.filter((f) => f.estado === "atencion").length;



  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: HOJA_BENTO }} />

      {/*
        EL MOSAICO.
        Antes esto eran cinco tarjetas iguales apiladas, y una pila no es un
        tablero: todo pesaba lo mismo, así que el ojo empezaba por arriba y
        bajaba leyendo, en vez de saltar a lo que importa.
        Seis columnas y cada pieza declara cuánto ocupa. El tamaño ES la
        jerarquía: el medidor y la gráfica mandan porque son anchos, las tres
        cifras acompañan porque son estrechas, y el camino de hoy cierra a lo
        ancho porque es lo único accionable de la pantalla.
      */}
      <div className="sai-bento">
        <div className="sai-tile sai-bento-arco">
          <div className="sai-eyebrow">tu dominio</div>
          {/* `flex: 1` y centrado: el tile se estira para igualar al héroe de
              al lado, y sin esto el arco se quedaba pegado arriba con un
              palmo de blanco debajo. */}
          <div style={{ flex: 1, display: "grid", placeItems: "center", marginTop: 12 }}>
            <Arco valor={general} etiqueta="de lo que has resuelto" />
          </div>
        </div>

        {/* El panel héroe: el único tinte pleno de la pantalla, y le toca a la
            gráfica porque es la pieza que se mira más tiempo. El texto de
            encima va en `azul-900`, que es el par que el sistema define para
            texto sobre tinte — medido: 8.69:1 y 7.21:1 de día, 10.34 y 7.42 de
            noche. `texto-medio` NO sirve aquí: de noche daba 4.01:1. */}
        <div className="sai-tile sai-bento-grafica" data-heroe="si">
          <div className="sai-eyebrow">por tema</div>
          {ejes.length >= 3 ? (
            <DomainMap
              // El radar se CAPA y se centra. El paquete le pone `minWidth: 470`
              // al svg y sin tope se estira a las cuatro columnas: a 940 px de
              // ancho los rótulos de los ejes se salían del tile y se leía
              // «OGÍA GENERAL». El `viewBox` escala solo, así que capar el
              // ancho no recorta nada: solo deja de agrandarlo.
              // `overflow: visible` es la clave y no el ancho. Un <svg> recorta
              // por su `viewBox` según la hoja del navegador, así que los
              // rótulos de los ejes laterales —los que menos sitio tienen—
              // desaparecían por el borde: se leía «RDIOVASCULAR». Dejándolo
              // desbordar, el texto se pinta entero dentro del tile, que tiene
              // relleno de sobra. El recorte por palabra sigue existiendo para
              // los nombres de verdad largos.
              style={{
                minWidth: 0,
                marginTop: 12,
                maxWidth: 440,
                marginInline: "auto",
                display: "block",
                overflow: "visible",
              }}
              axes={[
                ...ejes.map((f) => rotuloEje(f.tema)),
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

      <div style={{ display: "grid", gap: 12, marginBottom: 20 }}>
        {filas.map((f) => (
          <div key={f.tema}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
              <span style={{ fontSize: "var(--sai-tipo-cuerpo)", color: "var(--sai-color-tinta)" }}>{f.tema}</span>
              {f.asesino && (
                <span className="sai-eyebrow">
                  asesino · ×1.6
                </span>
              )}
              <span style={{ marginLeft: "auto" }}>
                <Badge tone={TONO[f.estado]} dot plain>{PALABRA[f.estado]}</Badge>
              </span>
            </div>
            <ProgressBar value={f.pct} valueLabel={`${f.pct} %`} height={6} />
          </div>
        ))}
      </div>

      {/* El mes entero. En la columna se cambió por una tira de siete días —35
          celdas de 26 px en 260 px de ancho son relleno—, pero aquí el alumno
          viene justo a mirar su historia y hay ancho de sobra. */}
      <Card level={0} padding={20} style={{ marginBottom: 20 }}>
        <div className="sai-eyebrow" style={{ marginBottom: 12 }}>tus días</div>
        <Calendario actividad={dias} />
      </Card>

      {/* Mapa de estudio con IA: el plan de ataque sobre el dominio real. */}
      <Card level={0} padding={28} style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: "var(--sai-tipo-titulo)", fontWeight: 400, letterSpacing: "var(--sai-tipo-interletra-titulo)", color: "var(--sai-color-tinta)" }}>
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
      </Card>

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
