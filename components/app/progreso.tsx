"use client";

import * as React from "react";
import { esDeep, MENSAJE_IA_FREE } from "@/lib/acceso";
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
import { Vacio } from "@/components/app/vacio";
import { claveDia, racha } from "@/lib/agenda";
import { AVISO_PROGRESO, leerDias, leerProgreso, type Progreso as Registro } from "@/lib/progreso";
import { Arco } from "@/components/app/arco";
import { TituloSeccion } from "@/components/app/titular";
import { TEMARIO } from "@/lib/temario";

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

export function Progreso({ onPracticar, onMuro }: { onPracticar: () => void; onMuro?: () => void }) {
  const [registro, setRegistro] = React.useState<Registro>({});
  const [asesinos, setAsesinos] = React.useState<Set<string>>(new Set());
  const [mapa, setMapa] = React.useState<Mapa | null>(null);
  const [fuente, setFuente] = React.useState<"ia" | "fallback" | null>(null);
  const [armando, setArmando] = React.useState(false);
  const [avisoMapa, setAvisoMapa] = React.useState<string | null>(null);
  /* `true` = plan free: el botón del mapa no se ofrece; se dice que la IA
     está desactivada. Ver `lib/acceso.ts`. */
  const [cerrado, setCerrado] = React.useState<boolean | null>(null);
  React.useEffect(() => {
    let vivo = true;
    esDeep().then((deep) => { if (vivo) setCerrado(!deep); });
    return () => { vivo = false; };
  }, []);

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
      if (r.status === 402) { setCerrado(true); setAvisoMapa(MENSAJE_IA_FREE); return; }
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
      <Vacio
        titulo="Aquí va a vivir tu progreso"
        entrada="Todavía no has resuelto ningún caso. En cuanto termines la primera sesión, esta pantalla te muestra tus temas, tu racha y lo que fallaste."
        intentos={0}
        onEmpezar={onPracticar}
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

  /* Las cuatro cifras de la cabecera del prototipo. Tres salen de datos que la
     app ya guarda; la cuarta NO, y por eso cambia:

       · días de racha        → `racha()`, que ya existía
       · casos este mes       → suma de `leerDias()` del mes en curso
       · aciertos al primero  → el dominio general ponderado
       · MIN POR SESIÓN       → esto la app no lo mide. No hay reloj de sesión
         en ninguna parte, y ponerle un número inventado a una cifra que el
         alumno va a leer como suya es peor que cambiarla. En su sitio va
         «temas medidos», que sí se sabe y también sitúa. */
  const dias: Record<string, { intentos: number; aciertos: number }> = leerDias();
  const hoy = new Date();
  const prefijo = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}`;
  const esteMes = Object.entries(dias)
    .filter(([k]) => k.startsWith(prefijo))
    .reduce((a, [, d]) => a + d.intentos, 0);
  const diasDeRacha = racha(dias, hoy);

  /* La semana del prototipo: lunes a domingo, con los intentos de cada día. */
  const semana = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(hoy);
    d.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7) + i);
    const clave = claveDia(d);
    return { letra: ["L", "M", "M", "J", "V", "S", "D"][i], n: dias[clave]?.intentos ?? 0 };
  });
  const enLaSemana = semana.reduce((a, d) => a + d.n, 0);
  const sinSesion = semana.filter((d) => d.n === 0).length;



  return (
    <div className="wide">
      <div className="view-head">
        <h2 className="h-lg">Progreso</h2>
        <p>
          {rojos > 0
            ? `${rojos} ${rojos === 1 ? "tema está" : "temas están"} por debajo del 50 %. Son los que conviene atacar primero.`
            : "Ningún tema por debajo del 50 %. Ahora toca subir los que traes a medias."}
        </p>
      </div>

      <div className="stats">
        <div className="stat">
          <span className="num">{diasDeRacha}</span>
          <p className="tiny">{diasDeRacha === 1 ? "día de racha" : "días de racha"}</p>
        </div>
        <div className="stat">
          <span className="num">{esteMes}</span>
          <p className="tiny">respuestas este mes</p>
        </div>
        <div className="stat">
          <span className="num">{general}%</span>
          <p className="tiny">de dominio ponderado</p>
        </div>
        <div className="stat">
          <span className="num">{filas.length}</span>
          <p className="tiny">temas medidos</p>
        </div>
      </div>

      <div className="grid2">
        <div>
          <div className="card card-p22">
            <h3 className="h-sm titulo-tarjeta">Esta semana</h3>
            <div className="week">
              {semana.map((d, i) => (
                <div key={i} className={`day${d.n > 0 ? " on" : ""}`}>
                  {d.letra}<b>{d.n}</b>
                </div>
              ))}
            </div>
            <p className="tiny semana-pie">
              {enLaSemana} {enLaSemana === 1 ? "respuesta" : "respuestas"} en siete días
              {sinSesion === 0
                ? ", sin saltarte ninguno."
                : sinSesion === 7
                  ? "."
                  : `. ${sinSesion} ${sinSesion === 1 ? "día" : "días"} sin sesión.`}
            </p>
          </div>

          <div className="card card-p22 card-sep">
            <h3 className="h-sm titulo-tarjeta">Dominio por tema</h3>
            <div>
              {filas.map((f) => (
                <div key={f.tema} className={`topic${f.estado === "atencion" ? " weak" : ""}`}>
                  <span>{f.tema}</span>
                  <span className="pc">{f.pct}%</span>
                  <div className="bar"><i style={{ width: `${f.pct}%` }} /></div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div>
          {/* Mapa de estudio con IA: el plan de ataque sobre el dominio real. */}
          <div className="card card-p22">
        {/* La cabeza de la tarjeta grande: `h-md`, que es el corte de tarjeta
            grande del canon (regla 11). Iba en un h2 de 26 px con el tamaño y
            el peso escritos en línea —«en 400 competía con el cuerpo»—; el 19
            de `h-md` le da cabeza sin salirse del vocabulario, y es h3 como
            las demás tarjetas de esta pantalla: el h2 es «Progreso». La
            entradilla va en secundario: sm sobre tinta-2. */}
        <h3 className="h-md">Mapa de estudio</h3>
        <p className="sai-progreso-mapa-entrada">
          Qué atacar primero, con tu dominio de ahora.
        </p>

        {/* La acción primaria de Progreso, y la única: `.btn.btn-dark`, no
            `BotonVivo` —ese se queda para el muro, la bienvenida y el
            arranque—. Mientras arma, el botón se apaga y lo dice con la
            etiqueta, que es lo que un lector de pantalla puede leer. */}
        {cerrado === true && !mapa && (
          <div className="sai-ia-cerrada" role="status">
            <p>{MENSAJE_IA_FREE}</p>
            {onMuro && <button type="button" className="btn btn-dark" onClick={onMuro}>Ver planes</button>}
          </div>
        )}
        {!mapa && cerrado !== true && (
          <button
            type="button"
            className="btn btn-dark"
            onClick={armarMapa}
            disabled={armando}
            aria-busy={armando || undefined}
          >
            {armando ? "Armando tu mapa…" : "Armar mi mapa"}
          </button>
        )}
        {avisoMapa && cerrado !== true && (
          <div className="sai-progreso-mapa-aviso">
            <Banner tone="aviso">{avisoMapa}</Banner>
          </div>
        )}

        {mapa && (
          <>
            <h4 className="h-sm sai-progreso-mapa-titular">{mapa.titular}</h4>
            {fuente === "fallback" && (
              <p className="tiny sai-progreso-mapa-nota">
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
                        <span className={`pill${paso.prioridad === "alta" ? " warn" : ""}`}>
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
            <p className="sai-progreso-mapa-cierre">{mapa.cierre}</p>
          </>
        )}
      </div>


          {/* EL RADAR SE QUEDA, y ocupa el sitio que en el prototipo tenía «Lo
              que se movió» — «+18 · Antibióticos · 2 sem». Esa tarjeta necesita
              instantáneas históricas del dominio para poder restar dos fechas,
              y la app guarda solo el acumulado: no hay de dónde sacar el «+18».
              El radar cuenta lo mismo que ella —dónde estás fuerte y dónde no—
              con datos que sí existen. */}
          <div className="card card-p22 card-sep">
            <h3 className="h-sm titulo-tarjeta">Por eje</h3>
            {ejes.length >= 3 ? (
              <DomainMap
                className="sai-radar-progreso"
                axes={[...ejes.map((f) => f.tema), ...Array.from({ length: Math.max(0, faltan) }, () => "\u2014")]}
                values={[...ejes.map((f) => f.pct), ...Array.from({ length: Math.max(0, faltan) }, () => 0)]}
                kinds={[...ejes.map(() => "motor" as const), ...Array.from({ length: Math.max(0, faltan) }, () => "sinDatos" as const)]}
              />
            ) : (
              <p className="tiny">
                Con tres temas practicados aparece aquí el diagnóstico por eje.
                Llevas {ejes.length}.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
