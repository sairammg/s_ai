"use client";

import * as React from "react";
import { esDeep, MENSAJE_IA_FREE } from "@/lib/acceso";
import { DomainMap } from "@/components/sai";
import { calcularDominio, type FilaDominio } from "@/lib/dominio";
import { Vacio } from "@/components/app/vacio";
import { comprobarRespuesta } from "@/components/app/fallo";
import { claveDia, racha } from "@/lib/agenda";
import { AVISO_PROGRESO, leerDias, leerProgreso, type Progreso as Registro } from "@/lib/progreso";
import { TEMARIO } from "@/lib/temario";

/**
 * MI AVANCE · PROGRESO, en el lenguaje de la portada de Practicar.
 *
 * Sairam, 14 de octubre de 2026, con la referencia «Crack» delante: el
 * titular en dos tonos dice el dato que importa —el dominio ponderado—, las
 * cifras van en tarjetas oscuras, la semana en una tarjeta gris con barras y
 * el mapa de estudio en la tarjeta negra, cuyo botón es la única acción con
 * relleno de la pantalla (regla 9). Abajo, el dominio tema por tema en filas
 * con su barra, y el radar en una tarjeta clara.
 *
 * Las piezas viven en `componentes/lenguaje.css`; aquí y en
 * `pantallas/progreso.css` solo va la disposición.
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


const PALABRA: Record<FilaDominio["estado"], string> = {
  atencion: "foco rojo",
  repasar: "a repasar",
  solido: "sólido",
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

export function Progreso({
  onPracticar,
  onMuro,
  filtro,
  parcial,
}: {
  onPracticar: () => void;
  onMuro?: () => void;
  /** Los temas del parcial elegido arriba. Sin él, se mide todo el semestre. */
  filtro?: { temas: Set<string> };
  /** Su nombre —«Primer parcial»—, para el titular. */
  parcial?: string;
}) {
  /* `leerProgreso` y `leerDias` leen la copia local, que en el servidor está
     vacía. Hasta montar no se pinta nada, igual que la portada de Practicar:
     así el primer render del cliente coincide con el del servidor. */
  const [listo, setListo] = React.useState(false);
  const [registro, setRegistro] = React.useState<Registro>({});
  const [asesinos, setAsesinos] = React.useState<Set<string>>(new Set());
  /* Si no llegó la lista de asesinos, el dominio se calcula sin su ×1.6. No
     es un estado vacío (regla 10): la pantalla sigue, pero lo dice. */
  const [sinPeso, setSinPeso] = React.useState(false);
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
    setListo(true);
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
      .then(comprobarRespuesta)
      .then((r) => r.json())
      .then((datos) => {
        if (!vivo) return;
        setAsesinos(new Set<string>(datos?.asesinos ?? []));
        setSinPeso(false);
      })
      .catch(() => { if (vivo) setSinPeso(true); });
    return () => { vivo = false; };
  }, []);

  /* EL DOMINIO DEL PARCIAL ELEGIDO. Sairam, 14 de octubre de 2026: al
     cambiar de parcial arriba tiene que cambiar el contenido, no solo el panel
     de la izquierda. Se mide sobre los temas del parcial: el dominio, los
     medidos, los focos rojos, el radar y la lista por tema. La racha y las
     respuestas del mes NO se filtran: son actividad del alumno, no de un
     parcial. */
  const registroParcial = React.useMemo(
    () => (filtro ? Object.fromEntries(Object.entries(registro).filter(([t]) => filtro.temas.has(t))) : registro),
    [registro, filtro]
  );
  const { general, filas } = React.useMemo(
    () => calcularDominio(registroParcial, asesinos),
    [registroParcial, asesinos]
  );
  const universo = filtro ? filtro.temas.size : UNIVERSO_TEMAS;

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

  if (!listo) return <div className="sai-prog" aria-busy="true" />;

  if (general == null) {
    /* Sin datos en ESTE parcial no es lo mismo que sin datos: quien practicó
       el primero y mira el tercero no es un alumno nuevo. */
    const practicoOtros = Object.values(registro).some((d) => d.intentos > 0);
    return (
      <Vacio
        titulo={practicoOtros && parcial ? `Todavía nada del ${parcial.toLowerCase()}` : "Aquí va a vivir tu progreso"}
        entrada={practicoOtros
          ? "Lo que llevas practicado es de otros parciales. En cuanto resuelvas casos de estos temas, aquí aparecen tu dominio y tus temas débiles."
          : "Todavía no has resuelto ningún caso. En cuanto termines la primera sesión, esta pantalla te muestra tus temas, tu racha y lo que fallaste."}
        intentos={0}
        onEmpezar={onPracticar}
      />
    );
  }

  /* El radar tiene seis ejes fijos: los seis temas con más práctica. Los
     rótulos son HTML (Fase 2), así que se envuelven y no se recortan. */
  const ejes = filas.slice().sort((a, b) => b.intentos - a.intentos).slice(0, 6);
  const faltan = 6 - ejes.length;
  const rojos = filas.filter((f) => f.estado === "atencion").length;

  /* Las cifras salen de datos que la app guarda. «Minutos por sesión» no:
     no hay reloj de sesión en ninguna parte, y un número inventado que el
     alumno lee como suyo es peor que no ponerlo. */
  const dias: Record<string, { intentos: number; aciertos: number }> = leerDias();
  const hoy = new Date();
  const prefijo = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}`;
  const esteMes = Object.entries(dias)
    .filter(([k]) => k.startsWith(prefijo))
    .reduce((a, [, d]) => a + d.intentos, 0);
  const diasDeRacha = racha(dias, hoy);

  /* La semana: lunes a domingo, con los intentos de cada día. Las barras miden
     contra el día más alto; con cero en todos se quedan en su mínimo. */
  const semana = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(hoy);
    d.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7) + i);
    const clave = claveDia(d);
    return { n: dias[clave]?.intentos ?? 0, hoy: clave === claveDia(hoy) };
  });
  const maxSemana = Math.max(1, ...semana.map((d) => d.n));
  const enLaSemana = semana.reduce((a, d) => a + d.n, 0);
  const sinSesion = semana.filter((d) => d.n === 0).length;

  return (
    <div className="sai-prog">
      <header className="sai-prog-cab">
        {/* EL TITULAR EN DOS TONOS: el dato que importa, en tinta. */}
        <h1 className="sai-dos-tonos">
          <span className="sai-dos-tonos-gris">{parcial ? `Tu dominio en ${parcial.toLowerCase()},` : "Tu dominio,"}</span>
          <span>{general} % ponderado.</span>
        </h1>
        <p className="sai-prog-entrada">
          {rojos > 0
            ? `${rojos} ${rojos === 1 ? "tema está" : "temas están"} por debajo del 40 %. Son los que conviene atacar primero.`
            : "Ningún tema por debajo del 40 %. Ahora toca subir los que traes a medias."}
        </p>
        {sinPeso && (
          <p className="sai-prog-nota" role="status">
            No se pudo cargar qué temas pesan doble, así que este dominio va sin
            ponderar. Se corrige solo al volver a entrar con conexión.
          </p>
        )}
      </header>

      <div className="sai-cifras-oscuras sai-prog-cifras">
        <div className="sai-cifra-oscura">
          <span className="sai-cifra-oscura-n">{diasDeRacha}</span>
          <span className="sai-cifra-oscura-k">{diasDeRacha === 1 ? "día de racha" : "días de racha"}</span>
        </div>
        <div className="sai-cifra-oscura">
          <span className="sai-cifra-oscura-n">{esteMes}</span>
          <span className="sai-cifra-oscura-k">respuestas este mes</span>
        </div>
        <div className="sai-cifra-oscura">
          <span className="sai-cifra-oscura-n">{filas.length}<span className="sai-prog-de">/{universo}</span></span>
          <span className="sai-cifra-oscura-k">temas medidos</span>
        </div>
        <div className="sai-cifra-oscura">
          <span className="sai-cifra-oscura-n">{rojos}</span>
          <span className="sai-cifra-oscura-k">{rojos === 1 ? "tema en foco rojo" : "temas en foco rojo"}</span>
        </div>
      </div>

      <div className="sai-prog-destacadas">
        {/* LA TARJETA NEGRA: el mapa de estudio. Su botón es la acción de la
            pantalla y la única con relleno: claro sobre noche. Mientras arma,
            se apaga y lo dice con la etiqueta. */}
        <div className="sai-tarjeta-noche">
          <span className="sai-tarjeta-noche-k">Mapa de estudio</span>
          <span className="sai-tarjeta-noche-t">{mapa ? mapa.titular : "Qué atacar primero."}</span>
          <span className="sai-tarjeta-noche-sub">
            {mapa
              ? "Tu camino de hoy está abajo, con el tiempo acumulado de cada paso."
              : cerrado === true
                ? MENSAJE_IA_FREE
                : "Con tu dominio de ahora, en el orden que más te conviene."}
          </span>
          {avisoMapa && cerrado !== true && (
            <span className="sai-tarjeta-noche-sub sai-prog-aviso" role="status">{avisoMapa}</span>
          )}
          {cerrado === true && !mapa ? (
            onMuro && <button type="button" className="btn sai-btn-claro" onClick={onMuro}>Ver planes</button>
          ) : (
            <button
              type="button"
              className="btn sai-btn-claro"
              onClick={armarMapa}
              disabled={armando}
              aria-busy={armando || undefined}
            >
              {armando ? "Armando tu mapa…" : mapa ? "Armarlo de nuevo" : "Armar mi mapa"}
            </button>
          )}
        </div>

        {/* LA TARJETA GRIS: la semana en barras, una por día; hoy en tinta. */}
        <div className="sai-tarjeta-gris">
          <span className="sai-tarjeta-gris-t">Esta<br />semana</span>
          <span className="sai-pildora-borde">
            {enLaSemana} {enLaSemana === 1 ? "respuesta" : "respuestas"}
          </span>
          <span className="sai-prog-semana-pie">
            {sinSesion === 0
              ? "Sin saltarte ningún día."
              : sinSesion === 7
                ? "Ningún día con sesión todavía."
                : `${sinSesion} ${sinSesion === 1 ? "día" : "días"} sin sesión.`}
          </span>
          <span className="sai-barras-mini" aria-hidden="true">
            {semana.map((d, i) => (
              <span
                key={i}
                className="sai-barra-mini"
                data-hoy={d.hoy ? "si" : undefined}
                style={{ "--sai-alto": d.n / maxSemana } as React.CSSProperties}
              />
            ))}
          </span>
        </div>
      </div>

      {mapa && (
        <section className="card sai-prog-mapa" aria-label="Tu mapa de estudio">
          {fuente === "fallback" && (
            <p className="tiny sai-progreso-mapa-nota">
              Plan determinista: la IA no respondió y este se arma con tus números.
            </p>
          )}
          {/* EL CAMINO: el tiempo ACUMULADO a la izquierda —«a los 25 minutos
              vas por aquí»—, que es lo que sirve para decidir si le entra hoy. */}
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
                      <span className="sai-pildora-borde" data-prioridad={paso.prioridad}>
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
        </section>
      )}

      <div className="sai-prog-pie">
        {/* EL RADAR SE QUEDA, en una tarjeta clara. Cuenta dónde estás fuerte
            y dónde no con datos que existen. */}
        <section className="card sai-prog-radar" aria-labelledby="sai-prog-radar-t">
          <h2 id="sai-prog-radar-t" className="sai-prog-seccion">Por eje</h2>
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
        </section>
        {/* EL DOMINIO POR TEMA, en filas del panel claro: nombre, juicio,
            porcentaje y su barra. Solo temas con intentos: lo que no se ha
            practicado no tiene porcentaje que enseñar. */}
        <section className="sai-panel-claro sai-prog-temas" aria-labelledby="sai-prog-temas-t">
          <h2 id="sai-prog-temas-t" className="sai-prog-seccion">
            Dominio por tema <span>{filas.length}</span>
          </h2>
          <ul className="sai-lista-filas">
            {filas.map((f) => (
              <li key={f.tema} className="sai-prog-tema" data-estado={f.estado}>
                <span className="sai-prog-tema-txt">
                  <span className="sai-lista-fila-t">{f.tema}</span>
                  <span className="sai-lista-fila-sub">
                    {PALABRA[f.estado]}
                    {f.asesino ? " · pesa doble" : ""} · {f.aciertos}/{f.intentos}
                  </span>
                </span>
                <span className="sai-prog-tema-pct">{f.pct} %</span>
                <span
                  className="sai-prog-barra"
                  role="img"
                  aria-label={`${f.pct} % de dominio en ${f.tema}`}
                  style={{ "--sai-avance": f.pct } as React.CSSProperties}
                />
              </li>
            ))}
          </ul>
        </section>

      </div>
    </div>
  );
}
