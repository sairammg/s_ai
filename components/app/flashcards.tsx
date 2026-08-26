"use client";

import * as React from "react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  LevelSymbol,
  ProgressBar,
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

type Estado = "cargando" | "listo" | "vacio";

/**
 * Movimiento de la pantalla. Va en una etiqueta <style> en línea, igual que en
 * `chat.tsx`, para que viva junto al componente que lo usa.
 *
 * El volteo es una rotación real en Y: la perspectiva se declara dentro del
 * propio `transform` (no en un ancestro) porque entre la escena y la tarjeta hay
 * un elemento que se anima al entrar, y `perspective` como propiedad solo llega
 * a los hijos directos.
 *
 * Las dos caras se apilan en la misma celda de rejilla, así que la tarjeta mide
 * lo mismo volteada que sin voltear: nada se mueve de lugar a media rotación y
 * el botón de «Voltear» no se le escapa al alumno.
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

  .sai-fc-giro {
    display: grid;
    transform-style: preserve-3d;
    transform: perspective(1400px) rotateY(0deg);
    transition: transform var(--sai-tiempo-profundidad) var(--sai-curva);
  }
  .sai-fc-giro[data-volteada=si] { transform: perspective(1400px) rotateY(180deg) }

  /* Las dos caras en la misma celda mantienen el alto estable al voltear,
     pero eso hace que la fila mida siempre lo que la cara MÁS alta: una
     pregunta de un renglón se dibujaba como una tarjeta de 500 px casi vacía,
     y en móvil empujaba «Voltear» fuera de la ventana. El tope corta eso; el
     desplazamiento va en la cara y no en «.sai-fc-giro», que es quien lleva
     «preserve-3d» y se rompería con «overflow». */
  .sai-fc-giro { max-height: 62vh; }

  .sai-fc-cara {
    grid-area: 1 / 1;
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-backface-visibility: hidden;
    backface-visibility: hidden;
  }
  .sai-fc-cara-reverso { transform: rotateY(180deg) }

  /* La explicación asienta un instante después de que la cara ya dio la vuelta.
     El retraso es el token de presión, que es el escalón más corto que hay. */
  .sai-fc-giro[data-volteada=si] .sai-fc-revela {
    animation: sai-fc-revela var(--sai-tiempo-entrada) var(--sai-curva) var(--sai-tiempo-presion) both;
  }

  /* La barra de avance ya no salta de tramo: recorre. */
  .sai-fc-progreso [role=progressbar] > div { transition: width var(--sai-tiempo-profundidad) var(--sai-curva) }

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
    .sai-fc-giro[data-volteada=si] .sai-fc-revela,
    .sai-fc-fila-mazo { animation: none !important }
    .sai-fc-giro,
    .sai-fc-progreso [role=progressbar] > div,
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

  const pregunta = (
    <p style={{ margin: 0, fontSize: "var(--sai-tipo-cuerpo-l)", lineHeight: 1.5, color: "var(--sai-color-tinta)" }}>
      {carta.q}
    </p>
  );

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS_MOVIMIENTO }} />

      <header style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
          {/* Mismo arreglo que en Práctica: la carta asesina llevaba el tono
              apagado y la ordinaria el acento, o sea el énfasis al revés.
              Aquí se notaba más porque la palabra «asesino» ya viene en la
              etiqueta: el texto gritaba y el color susurraba. */}
          <Badge tone={carta.killer ? "activo" : "revision"} dot>
            {carta.tema}{carta.killer ? " · asesino" : ""}
          </Badge>
          <span style={{ marginLeft: "auto", fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-apagado)", fontVariantNumeric: "tabular-nums" }}>
            {i + 1} de {mazo.length}
          </span>
        </div>
        <div className="sai-fc-progreso">
          <ProgressBar value={((i + 1) / mazo.length) * 100} height={3} />
        </div>
      </header>

      {/*
        La región viva queda fuera de la tarjeta y no se desmonta: el lector de
        pantalla necesita que exista antes del cambio para poder anunciarlo.
        Así, al voltear se lee la respuesta y al avanzar se lee la pregunta.
      */}
      <div aria-live="polite" style={{ marginBottom: 20 }}>
        <div key={i} className="sai-fc-entrada" data-direccion={direccion > 0 ? "adelante" : "atras"}>
          <div className="sai-fc-giro" data-volteada={volteada ? "si" : "no"} style={{ minHeight: 190 }}>
            {/* Anverso: la pregunta sola, centrada. */}
            <div className="sai-fc-cara" aria-hidden={volteada}>
              <Card
                level={1}
                padding={28}
                style={{ height: "100%", display: "flex", flexDirection: "column", justifyContent: "center" }}
              >
                {pregunta}
              </Card>
            </div>

            {/* Reverso: la pregunta se queda a la vista para poder contrastarla. */}
            <div className="sai-fc-cara sai-fc-cara-reverso" aria-hidden={!volteada}>
              <Card level={1} padding={28} style={{ height: "100%" }}>
                {pregunta}
                <div className="sai-fc-revela">
                  <p style={{ margin: "20px 0 0", fontSize: "var(--sai-tipo-cuerpo-l)", fontWeight: 500, color: "var(--sai-color-tinta)" }}>
                    {carta.a}
                  </p>
                  <p style={{ margin: "12px 0 0", fontSize: "var(--sai-tipo-cuerpo)", lineHeight: 1.62, color: "var(--sai-color-apagado)" }}>
                    {carta.exp}
                  </p>
                  {carta.trampa && (
                    <p
                      style={{
                        margin: "20px 0 0",
                        padding: "12px 20px",
                        borderRadius: "var(--sai-radio-fila)",
                        background: "var(--sai-color-terracota-fondo)",
                        fontSize: "var(--sai-tipo-cuerpo-s)",
                        lineHeight: 1.6,
                        color: "var(--sai-color-terracota-tinta)",
                      }}
                    >
                      <b style={{ fontWeight: 500 }}>Trampa de redacción. </b>
                      {carta.trampa}
                    </p>
                  )}
                </div>
              </Card>
            </div>
          </div>
        </div>
      </div>

      {/*
        El botón principal ocupa siempre la misma ranura: React reaprovecha el
        mismo <button> y el foco del teclado no se cae al voltear ni al avanzar.
      */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        {volteada ? (
          /* Voltear y avanzar no bastaba: el modo con MENOS fricción de la app
             —el que se usa en la cama antes de dormir— no dejaba rastro. La
             meta del día se quedaba en cero, la racha no se encendía y el
             calendario en blanco. La app le decía al alumno que no había hecho
             nada.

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
        {i > 0 && !volteada && (
          <Button variant="secundaria" onClick={retroceder}>
            Anterior
          </Button>
        )}
        <Button variant="texto" className="sai-boton-quieto" onClick={() => setTema(null)}>Salir del mazo</Button>
      </div>
    </>
  );
}
