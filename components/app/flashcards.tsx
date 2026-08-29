"use client";

import * as React from "react";
import {
  Button,
  EmptyState,
  LevelSymbol,
  Skeleton,
} from "@/components/sai";
import { LIMITE_GRATIS } from "@/lib/practica";
import { AVISO_PROGRESO, dominio, leerProgreso, registrarRepaso, type Progreso } from "@/lib/progreso";
import { PARCIALES } from "@/lib/temario";
import { nivelDesde } from "@/components/ui/menisco";
import { BotonVivo } from "@/components/app/boton-vivo";

/**
 * s-cards / s-deck: índice de mazos por tema y repaso de tarjetas.
 *
 * Del original se conservan el corte del plan gratis (5 tarjetas por mazo), la
 * marca de tema asesino y el bloque de «trampa de redacción», que es lo que
 * distingue este banco: avisa cuándo el propio banco de la facultad se
 * contradice.
 *
 * El movimiento va en CSS puro —aquí no hay framer-motion— con la curva y las
 * duraciones del sistema, y se apaga entero con `prefers-reduced-motion`.
 */

type Tarjeta = {
  p: string;
  tema: string;
  killer?: boolean;
  q: string;
  a: string;
  exp: string;
  trampa?: string;
};

/**
 * La hoja del repaso.
 *
 * Misma gramática que el caso de Práctica, y a propósito: son la misma tarea
 * —leer algo y contestarlo— y hasta hoy se veían como dos productos distintos.
 *
 * Sin comillas invertidas dentro: esto es una plantilla literal y una comilla
 * invertida la cerraría a media hoja. La convención del repo son las angulares.
 */
const HOJA_CARTA = `
.sai-carta { position: relative; }

/* La línea de avance: 2 px, sin números. */
.sai-carta-avance {
  height: 2px;
  border-radius: 999px;
  background: var(--sai-color-filo);
  overflow: hidden;
  margin-bottom: 72px;
}
.sai-carta-avance > span {
  display: block;
  height: 100%;
  background: var(--sai-color-tinta);
  transition: width var(--sai-tiempo-profundidad) var(--sai-curva);
}

.sai-carta-cuerpo {
  max-width: var(--sai-tipo-medida);
  margin-inline: auto;
}

/* ── EL ANCHO LO FIJA LA COLUMNA, NO CADA PÁRRAFO ─────────────────────────
   «ajustes.css» capa todo <p> del contenido a «--sai-tipo-medida» (58ch). Es
   la regla correcta para nueve pantallas que no tienen columna propia — pero
   aquí sí la hay, y como «ch» se mide sobre la letra de CADA párrafo, el
   resultado eran tres anchos distintos apilados: la pregunta a 615 px, la
   explicación a 575 y la trampa a 498. Un borde derecho roto en una columna
   de lectura se lee como descuido.

   La columna la fija el contenedor, una sola vez, con la medida de la casa.
   La especificidad sube a dos clases a propósito: empatada con «.sai-contenido
   p» ganaría solo por orden de documento, y eso es un empate que se pierde el
   día que alguien mueva un import. */
.sai-carta .sai-carta-cuerpo p { max-width: none; }

.sai-carta-tema {
  margin: 0 0 20px;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado);
}
.sai-carta-asesino { color: var(--sai-color-terracota-900); font-weight: var(--sai-tipo-peso-titulo); }

/* La pregunta manda: aquí no hay viñeta que leer antes, la pregunta ES el
   texto. Por eso sube a titulo y no se queda en cuerpo. */
.sai-carta-pregunta {
  margin: 0;
  font-size: var(--sai-tipo-titulo);
  font-weight: var(--sai-tipo-peso-titulo);
  letter-spacing: var(--sai-tipo-interletra-titulo);
  line-height: var(--sai-tipo-titulo-interlinea);
  color: var(--sai-color-tinta);
}

/* La revelación. La pregunta se queda arriba a la vista: lo que enseña una
   flashcard es el contraste entre lo que creías y lo que era. */
.sai-carta-revela { margin-top: 32px; }
.sai-carta-respuesta {
  margin: 0;
  font-size: var(--sai-tipo-cuerpo-l);
  line-height: var(--sai-tipo-cuerpo-l-interlinea);
  font-weight: var(--sai-tipo-peso-titulo);
  color: var(--sai-color-tinta);
}
.sai-carta-exp {
  margin: 12px 0 0;
  font-size: var(--sai-tipo-cuerpo);
  line-height: var(--sai-tipo-cuerpo-interlinea);
  color: var(--sai-color-apagado);
}
/* La trampa es una CAJA con fondo, no un párrafo suelto: si se queda a la
   medida de su propia letra, el relleno de color acaba antes que el texto de
   arriba y parece un recorte. Ocupa la columna. */
.sai-carta-trampa {
  margin: 20px 0 0;
  padding: 12px 20px;
  border-radius: var(--sai-radio-fila);
  background: var(--sai-color-terracota-fondo);
  font-size: var(--sai-tipo-cuerpo-s);
  line-height: var(--sai-tipo-cuerpo-s-interlinea);
  color: var(--sai-color-terracota-tinta);
}
.sai-carta-trampa b { font-weight: var(--sai-tipo-peso-titulo); }

.sai-carta-acciones {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 32px;
}

.sai-carta-conteo {
  margin: 32px 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  font-variant-numeric: tabular-nums;
  color: var(--sai-color-apagado-claro);
}

@media (max-width: 640px) {
  .sai-carta-avance { margin-bottom: 44px; }
}
`;

type Estado = "cargando" | "listo" | "vacio";

/**
 * Movimiento de la pantalla. Va en una etiqueta <style> en línea, igual que en
 * `chat.tsx`, para que viva junto al componente que lo usa.
 *
 * Aquí vivía un volteo en 3D con dos caras apiladas. Se fue con la tarjeta: sin
 * tarjeta no hay nada que girar, y el gesto que quedó —revelar la respuesta
 * debajo de la pregunta— se lee mejor asentándose que dando la vuelta, porque
 * la pregunta se queda a la vista para poder contrastarla.
 */
/*
 * El movimiento de las flashcards, en los tokens del sistema.
 *
 * Antes esta hoja llevaba SEIS duraciones escritas a mano —.17 · .2 · .22 ·
 * .26 · .28 · .34 · 24ms— y una curva que no es la del sistema, repetida nueve
 * veces. Nada de eso salía de «tiempo.css», que define cuatro duraciones y una
 * sola curva. Era la pantalla con más movimiento inventado de toda la app.
 *
 * La traducción no es «al valor más cercano», es al que SIGNIFICA lo que pasa:
 *
 *   entrar y salir de tarjeta   entrada      220ms
 *   el volteo                   profundidad  240ms  (es un cambio de plano)
 *   la barra que recorre        profundidad  240ms
 *   la explicación que asienta  entrada, con la presión (160ms) de retraso
 *   respuesta al cursor         hover        180ms
 *
 * Las distancias también salen de la escala: 16 y 6 no existen. La tarjeta
 * entera se desplaza 20 —el paso «larga» del módulo de movimiento— y lo que
 * solo se asienta usa 4.
 *
 * El escalonado del índice pasa de 24ms a 40, que es el paso que usa
 * «Escalonado» en «movimiento.tsx»: dos ritmos distintos para lo mismo en la
 * misma app es exactamente lo que se está quitando.
 */
const CSS_MOVIMIENTO = `
  @keyframes sai-fc-entra-adelante { from { opacity: 0; transform: translate3d(20px,0,0) } to { opacity: 1; transform: none } }
  @keyframes sai-fc-entra-atras    { from { opacity: 0; transform: translate3d(-20px,0,0) } to { opacity: 1; transform: none } }
  @keyframes sai-fc-revela         { from { opacity: 0; transform: translateY(4px) } to { opacity: 1; transform: none } }
  @keyframes sai-fc-fila           { from { opacity: 0; transform: translateY(4px) } to { opacity: 1; transform: none } }

  .sai-fc-entrada[data-direccion=adelante] { animation: sai-fc-entra-adelante var(--sai-tiempo-entrada) var(--sai-curva) both }
  .sai-fc-entrada[data-direccion=atras]    { animation: sai-fc-entra-atras var(--sai-tiempo-entrada) var(--sai-curva) both }

  /* La explicación asienta un instante después de que se pulsa «Voltear». El
     retraso es el token de presión, que es el escalón más corto que hay: sin
     él la respuesta aparece junto con el clic y no se lee como consecuencia.

     El selector ya no cuelga de «.sai-fc-giro»: al quitar la tarjeta y su
     rotación, ese ancestro dejó de existir y la animación se habría quedado
     muerta sin que nada lo dijera. */
  .sai-fc-revela {
    animation: sai-fc-revela var(--sai-tiempo-entrada) var(--sai-curva) var(--sai-tiempo-presion) both;
  }

  /* Filas del índice: entran escalonadas y responden al dedo con un filo. */
  .sai-fc-fila-mazo {
    animation: sai-fc-fila var(--sai-tiempo-entrada) var(--sai-curva) both;
    animation-delay: calc(var(--sai-fc-k, 0) * 40ms);
    transition:
      background var(--sai-tiempo-hover) var(--sai-curva),
      box-shadow var(--sai-tiempo-hover) var(--sai-curva),
      transform var(--sai-tiempo-presion) var(--sai-curva);
  }
  /* El hover va detrás de la consulta de medio: sin ella, en táctil el estado
     se queda pegado después de tocar, porque el navegador finge un hover que
     nadie retira hasta el siguiente toque. */
  @media (hover: hover) and (pointer: fine) {
    .sai-fc-fila-mazo:hover {
      background: var(--sai-color-superficie-alta);
      box-shadow: inset 0 0 0 1px var(--sai-color-borde);
    }
  }
  .sai-fc-fila-mazo:active { transform: scale(.995) }
  .sai-fc-fila-mazo:focus-visible { outline: 2px solid var(--sai-color-azul-600); outline-offset: 2px }

  @media (prefers-reduced-motion: reduce) {
    .sai-fc-entrada[data-direccion=adelante],
    .sai-fc-entrada[data-direccion=atras],
    .sai-fc-revela,
    .sai-fc-fila-mazo { animation: none !important }
    .sai-carta-avance > span,
    .sai-fc-fila-mazo { transition: none !important }
    .sai-fc-fila-mazo:active { transform: none !important }
  }
`;

export function Flashcards({ onMuro }: { onMuro?: () => void }) {
  const [progreso, setProgreso] = React.useState<Progreso>({});
  const [estado, setEstado] = React.useState<Estado>("cargando");
  const [banco, setBanco] = React.useState<Tarjeta[]>([]);
  const [deep, setDeep] = React.useState(false);
  const [tema, setTema] = React.useState<string | null>(null);
  const [i, setI] = React.useState(0);
  const [volteada, setVolteada] = React.useState(false);
  // De qué lado entra la siguiente tarjeta: 1 avanza, -1 regresa.
  const [direccion, setDireccion] = React.useState<1 | -1>(1);

  // El menisco de cada mazo sale del dominio real de ese tema. Se refresca con
  // el aviso porque el alumno vuelve a este índice después de practicar.
  React.useEffect(() => {
    const refrescar = () => setProgreso({ ...leerProgreso() });
    refrescar();
    window.addEventListener(AVISO_PROGRESO, refrescar);
    return () => window.removeEventListener(AVISO_PROGRESO, refrescar);
  }, []);

  React.useEffect(() => {
    let vivo = true;
    fetch("/api/contenido")
      .then((r) => (r.ok ? r.json() : null))
      .then((datos) => {
        if (!vivo) return;
        const cartas: Tarjeta[] = datos?.contenido?.FLASHCARDS ?? [];
        setBanco(cartas);
        setDeep(!!datos?.deep);
        setEstado(cartas.length ? "listo" : "vacio");
      })
      .catch(() => { if (vivo) setEstado("vacio"); });
    return () => { vivo = false; };
  }, []);

  const mazo = React.useMemo(() => {
    if (!tema) return [];
    const todas = banco.filter((c) => c.tema === tema);
    return deep ? todas : todas.slice(0, LIMITE_GRATIS);
  }, [banco, tema, deep]);

  const recortado = !!tema && !deep && banco.filter((c) => c.tema === tema).length > LIMITE_GRATIS;

  // El muro sale al agotar el mazo recortado, no al abrirlo.
  React.useEffect(() => {
    if (tema && recortado && i >= mazo.length && mazo.length > 0) onMuro?.();
  }, [tema, recortado, i, mazo.length, onMuro]);

  function abrir(t: string) {
    setTema(t);
    setI(0);
    setVolteada(false);
    setDireccion(1);
  }

  function avanzar() {
    setDireccion(1);
    setI(i + 1);
    setVolteada(false);
  }

  function retroceder() {
    setDireccion(-1);
    setI(i - 1);
    setVolteada(false);
  }

  if (estado === "cargando") {
    return <div style={{ display: "grid", gap: 12 }}><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  if (estado === "vacio") {
    return (
      <EmptyState
        level={0}
        title="No hay tarjetas disponibles"
        description="Inicia sesión para recibir tu mazo: las tarjetas viven en el servidor."
      />
    );
  }

  // ── Índice de mazos, agrupado por parcial ───────────────────────────────
  if (!tema) {
    const porParcial: Record<string, Record<string, number>> = {};
    const orden: string[] = [];
    for (const c of banco) {
      if (!porParcial[c.p]) { porParcial[c.p] = {}; orden.push(c.p); }
      porParcial[c.p][c.tema] = (porParcial[c.p][c.tema] ?? 0) + 1;
    }

    return (
      <>
        <style dangerouslySetInnerHTML={{ __html: CSS_MOVIMIENTO }} />

        <header style={{ marginBottom: 20 }}>
          <div className="sai-eyebrow">active recall</div>
          <h1
            style={{
              margin: "8px 0 0",
              fontFamily: "var(--sai-tipo-familia)",
              fontSize: "var(--sai-tipo-display-m)",
              fontWeight: "var(--sai-tipo-peso-display)" as unknown as number,
              letterSpacing: "var(--sai-tipo-interletra-display-m)",
              color: "var(--sai-color-tinta)",
            }}
          >
            Flashcards
          </h1>
          <p className="sai-medida" style={{ margin: "12px 0 0", fontSize: "var(--sai-tipo-cuerpo)", color: "var(--sai-color-apagado)" }}>
            Toca un tema para repasar su mazo. Primero contesta de memoria; después voltea.
          </p>
        </header>

        {orden.map((p) => (
          <section key={p} style={{ marginBottom: 32 }}>
            <div className="sai-eyebrow" style={{ marginBottom: 12 }}>
              {PARCIALES[Number(p[0]) as 1 | 2 | 3]?.numero ?? p}
              <sup>{PARCIALES[Number(p[0]) as 1 | 2 | 3]?.ordinal ?? ""}</sup> parcial
            </div>
            <div style={{ display: "grid", gap: 4 }}>
              {Object.entries(porParcial[p]).map(([t, n], k) => (
                <button
                  key={t}
                  className="sai-fc-fila-mazo"
                  onClick={() => abrir(t)}
                  // El escalonado se topa a la octava fila: un mazo largo no
                  // puede hacer esperar medio segundo a quien ya sabe qué toca.
                  style={{
                    ["--sai-fc-k" as string]: Math.min(k, 8),
                    border: 0,
                    textAlign: "left",
                    background: "var(--sai-color-relleno)",
                    borderRadius: "var(--sai-radio-fila)",
                    padding: "12px 20px",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    cursor: "pointer",
                    fontFamily: "var(--sai-tipo-familia)",
                  }}
                >
                  <LevelSymbol
                    level={nivelDesde(dominio(progreso, [t]))}
                    size={22}
                    title={`${t}: ${dominio(progreso, [t]) ?? "sin practicar"}`}
                  />
                  <span style={{ flex: 1, fontSize: 15, fontWeight: 500, color: "var(--sai-color-tinta)" }}>
                    {t}
                  </span>
                  <span style={{ fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-apagado)", fontVariantNumeric: "tabular-nums" }}>
                    {n} {n === 1 ? "tarjeta" : "tarjetas"}
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </>
    );
  }

  // ── Mazo abierto ────────────────────────────────────────────────────────
  const carta = mazo[i];

  /**
   * Registra el repaso y avanza. Una sola acción: separar «califícate» de
   * «siguiente» pondría dos toques donde el alumno espera uno, y en un mazo de
   * cuarenta tarjetas eso son cuarenta toques de más.
   */
  function responder(seLaSabia: boolean) {
    if (carta) registrarRepaso(carta.tema, seLaSabia);
    avanzar();
  }

  if (!carta) {
    return (
      <EmptyState
        level={100}
        title="Mazo terminado"
        description={
          recortado
            ? "El plan gratis entrega cinco tarjetas por mazo. El resto está en el plan profundo."
            : `Repasaste ${mazo.length} ${mazo.length === 1 ? "tarjeta" : "tarjetas"} de ${tema}.`
        }
        action={<Button variant="secundaria" size="medio" onClick={() => setTema(null)}>Ver los mazos</Button>}
      />
    );
  }

  const revelada = volteada;

  return (
    <div className="sai-carta">
      <style dangerouslySetInnerHTML={{ __html: CSS_MOVIMIENTO }} />
      <style dangerouslySetInnerHTML={{ __html: HOJA_CARTA }} />

      {/*
        EL AVANCE ES UNA LÍNEA, NO UN CONTADOR.
        Antes el encabezado traía tres cosas hablando del contexto —el
        distintivo de color, el «3 de 12» y una barra de 3 px— antes de que se
        leyera la pregunta. Ninguna cambia cómo contestas ESTA carta.
        El conteo vuelve al voltear, que es cuando sí decide si sigues.
      */}
      <div
        className="sai-carta-avance"
        role="progressbar"
        aria-valuenow={i + (revelada ? 1 : 0)}
        aria-valuemin={0}
        aria-valuemax={mazo.length}
        aria-label={`Carta ${i + 1} de ${mazo.length}`}
      >
        <span style={{ width: `${((i + (revelada ? 1 : 0)) / mazo.length) * 100}%` }} />
      </div>

      <div className="sai-carta-cuerpo">
        {/*
          La región viva queda FUERA de lo que se remonta: el lector de pantalla
          necesita que exista antes del cambio para poder anunciarlo. Así, al
          voltear se lee la respuesta y al avanzar se lee la pregunta.
        */}
        <div aria-live="polite">
          <div key={i} className="sai-fc-entrada" data-direccion={direccion > 0 ? "adelante" : "atras"}>
            {/* El tema en un renglón plano. Un distintivo de color aquí era una
                caja compitiendo con la pregunta por ser lo primero que se mira. */}
            <p className="sai-carta-tema">
              {carta.tema}
              {carta.killer && <span className="sai-carta-asesino"> · asesino</span>}
            </p>

            <p className="sai-carta-pregunta">{carta.q}</p>

            {revelada && (
              <div className="sai-fc-revela sai-carta-revela">
                <p className="sai-carta-respuesta">{carta.a}</p>
                <p className="sai-carta-exp">{carta.exp}</p>
                {carta.trampa && (
                  <p className="sai-carta-trampa">
                    <b>Trampa de redacción. </b>
                    {carta.trampa}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/*
          El botón principal ocupa siempre la misma ranura: React reaprovecha el
          mismo <button> y el foco del teclado no se cae al voltear ni al avanzar.
        */}
        <div className="sai-carta-acciones">
          {revelada ? (
            /* Voltear y avanzar no bastaba: el modo con MENOS fricción de la app
               —el que se usa en la cama antes de dormir— no dejaba rastro. La
               meta del día se quedaba en cero, la racha no se encendía y el
               calendario en blanco.

               Las dos respuestas cuentan para la racha y la meta; ninguna toca
               el dominio. Es autoevaluación, y un dominio alimentado por «yo creo
               que sí me la sabía» contradice el pie de la propia app. */
            <>
              <Button className="sai-accion" onClick={() => responder(true)}>Me la sabía</Button>
              <Button variant="secundaria" onClick={() => responder(false)}>
                No me la sabía
              </Button>
            </>
          ) : (
            <BotonVivo tono="tinta" onClick={() => setVolteada(true)} texto="Voltear" />
          )}
          {i > 0 && !revelada && (
            <Button variant="secundaria" onClick={retroceder}>
              Anterior
            </Button>
          )}
          <Button variant="texto" className="sai-boton-quieto" onClick={() => setTema(null)}>Salir del mazo</Button>
        </div>

        {/* EL CONTEO VUELVE AL VOLTEAR. Mientras piensas estorba; una vez
            revelada sitúa —«voy en la 3 de 12»— y es lo que decide si sigues. */}
        {revelada && (
          <p className="sai-carta-conteo">
            Carta {i + 1} de {mazo.length}
          </p>
        )}
      </div>
    </div>
  );
}
