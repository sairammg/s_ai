"use client";

import * as React from "react";
import { Banner, Card, SearchField } from "@/components/sai";
import { TEMARIO, PARCIALES, porParcial, type Materia, type Topico } from "@/lib/temario";
import { AVISO_PROGRESO, dominio, leerProgreso, type Progreso } from "@/lib/progreso";
import { primeroPorPrioridad } from "@/lib/dominio";
import { Ruleta } from "@/components/app/ruleta";
import { TituloSeccion } from "@/components/app/titular";

/** Lo que la pantalla pide cuando el alumno toca un tema. */
export type DestinoPractica = {
  materia: Materia;
  titulo: string;
  /** Temas del banco con los que se arma la sesión. */
  temas: string[];
  /** Elementos disponibles para esos temas, o `null` si no se pudo consultar. */
  disponibles: number | null;
  /**
   * Con qué modo arrancar.
   *
   * Antes el temario solo decía QUÉ tema, y el modo se elegía en otra pantalla
   * o se heredaba de un estado anterior — el alumno caía en «Escribir» sin
   * enterarse de que había otro. Ahora los dos botones viven en la cara de la
   * tarjeta del tema: se elige qué y cómo en el mismo gesto.
   */
  modo?: "escribir" | "opcion";
};

type Estado = "cargando" | "listo" | "sin-sesion" | "error";

/** Cuenta los elementos de un banco por tema. */
function conteoPorTema(banco: unknown): Record<string, number> {
  const cuenta: Record<string, number> = {};
  if (!Array.isArray(banco)) return cuenta;
  for (const it of banco) {
    const t = String((it as { tema?: unknown })?.tema ?? "");
    if (t) cuenta[t] = (cuenta[t] ?? 0) + 1;
  }
  return cuenta;
}

/* La lista de filas planas y su hoja vivieron aquí tres commits: título,
   subtítulo y el porcentaje al canto, separadas por un filo sangrado. Las
   sustituye el carrusel de tarjetas — `components/app/ruleta.tsx`—,
   que es como Sairam quiere que el alumno elija tema. Están en el historial. */



/* Y aquí vivía `Detalle`: la pantalla del tema abierto, con su titular
   grande, sus dos cifras entre filos y los botones de modo. El carrusel se lo
   quedó: esos mismos datos y esos mismos dos botones son ahora la cara de la
   tarjeta, así que abrir un tema y elegir cómo practicarlo dejan de ser dos
   pasos. También en el historial, por si vuelve. */

export function Temario({
  materia = "teoria",
  onPracticar,
}: {
  materia?: Materia;
  onPracticar?: (destino: DestinoPractica) => void;
}) {
  const seccion = TEMARIO[materia];
  const [busqueda, setBusqueda] = React.useState("");

  // El progreso vive en el navegador: se lee después de montar para que el
  // servidor y el cliente rendericen lo mismo (todo "sin practicar").
  const [progreso, setProgreso] = React.useState<Progreso>({});
  React.useEffect(() => {
    // El progreso llega de la cuenta después del primer render: hay que
    // repintar cuando aterrice, no quedarse con lo que había al montar.
    const refrescar = () => setProgreso({ ...leerProgreso() });
    refrescar();
    window.addEventListener(AVISO_PROGRESO, refrescar);
    return () => window.removeEventListener(AVISO_PROGRESO, refrescar);
  }, []);

  // El banco no se embebe: se pregunta al servidor, que ya aplicó el muro.
  // Aquí solo se cuentan elementos por tema, nunca se guarda el contenido.
  const [disponibles, setDisponibles] = React.useState<Record<string, number> | null>(null);
  // Los asesinos los dice el servidor sobre el banco COMPLETO. Contarlos aquí
  // sobre lo que el muro dejó pasar le daría a un alumno gratis una prioridad
  // distinta de la real — el mismo cuidado que ya tiene el panel.
  const [asesinos, setAsesinos] = React.useState<Set<string>>(new Set());
  const [estado, setEstado] = React.useState<Estado>("cargando");

  React.useEffect(() => {
    let vivo = true;
    setEstado("cargando");
    fetch("/api/contenido")
      .then(async (r) => {
        if (!vivo) return;
        if (r.status === 401) { setDisponibles(null); setEstado("sin-sesion"); return; }
        if (!r.ok) { setDisponibles(null); setEstado("error"); return; }
        const datos = await r.json();
        if (!vivo) return;
        setDisponibles(conteoPorTema(datos?.contenido?.[seccion.banco]));
        setAsesinos(new Set<string>(datos?.asesinos ?? []));
        setEstado("listo");
      })
      .catch(() => { if (vivo) { setDisponibles(null); setEstado("error"); } });
    return () => { vivo = false; };
  }, [seccion.banco]);

  function cuantos(t: Topico): number | null {
    if (!disponibles) return null;
    return t.temas.reduce((n, tema) => n + (disponibles[tema] ?? 0), 0);
  }

  function practicar(t: Topico) {
    const listos = disponibles ? t.temas.filter((x) => (disponibles[x] ?? 0) > 0) : null;
    onPracticar?.({
      materia,
      titulo: t.titulo,
      // Sin consulta de contenido se mandan todos: quien reciba el destino
      // decide, igual que hoy hace `openCasosTema` en la app en producción.
      temas: listos && listos.length ? listos : t.temas,
      disponibles: cuantos(t),
    });
  }

  const filtro = busqueda.trim().toLowerCase();
  const coincide = (t: Topico) =>
    !filtro ||
    t.titulo.toLowerCase().includes(filtro) ||
    t.sub.toLowerCase().includes(filtro);

  const grupos = porParcial(seccion.topicos)
    .map((g) => ({ ...g, topicos: g.topicos.filter(coincide) }))
    .filter((g) => g.topicos.length > 0);

  const total = seccion.topicos.filter(coincide).length;

  /**
   * El tema que más falta, y el único que se dibuja distinto.
   *
   * Cuarenta filas idénticas no son una lista, son un muro: el ojo no tiene
   * dónde empezar y acaba abriendo la primera, que casi nunca es la que
   * conviene. Un solo renglón elevado ordena la lista entera.
   *
   * Cuál es, lo decide `primeroPorPrioridad` y no esta pantalla. Antes elegía
   * el de menor dominio a secas, y con dos temas en 0 % desempataba por orden
   * de temario: por eso el panel decía «empieza por Sangre y hemostasia»
   * mientras aquí se marcaba «Sistema autónomo», los dos a la vez y en la
   * misma pantalla. Ahora los dos leen la misma fórmula.
   */
  /** Los temas que pasaron la búsqueda, en orden de temario. */
  const filtrados = React.useMemo(
    () => grupos.flatMap((g) => g.topicos),
    [grupos]
  );

  /**
   * Lo que la ruleta necesita saber, y el camino de vuelta.
   *
   * La ruleta ya no habla de tópicos —también la usan Flashcards y los modos—
   * así que aquí se traduce: cada tópico se convierte en una opción con su
   * rótulo de parcial y su marca de asesino, y se guarda un índice por id para
   * recuperar el tópico entero cuando toca actuar. La llave es el título,
   * que es único en el temario.
   */
  const opciones = React.useMemo(
    () =>
      filtrados.map((t) => ({
        id: t.titulo,
        titulo: t.titulo,
        sub: t.sub,
        rotulo: (
          <>
            {PARCIALES[t.parcial].numero}
            <sup>{PARCIALES[t.parcial].ordinal}</sup> parcial
          </>
        ),
        marca: t.temas.some((x) => asesinos.has(x)) ? "preguntable ×1.6" : undefined,
      })),
    [filtrados, asesinos]
  );

  const porId = React.useMemo(
    () => new Map(filtrados.map((t) => [t.titulo, t])),
    [filtrados]
  );

  const destacado = React.useMemo(
    () =>
      primeroPorPrioridad(
        seccion.topicos.map((t) => ({
          item: t,
          pct: dominio(progreso, t.temas),
          asesino: t.temas.some((x) => asesinos.has(x)),
          reactivos: cuantos(t),
        }))
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seccion, progreso, disponibles, asesinos]
  );

  /* Cuántos temas no tienen ni un intento. Es el dato que el titular
     necesita, y sale del mismo progreso que ya alimenta las tarjetas: no hay
     una segunda fuente que pueda desincronizarse. */
  const sinPracticar = seccion.topicos.filter((t) => dominio(progreso, t.temas) === null).length;

  return (
    <>
      {estado === "sin-sesion" && (
        <Banner tone="aviso" style={{ marginBottom: 20 }}>
          El temario se ve sin sesión, pero las preguntas viven en el servidor:
          inicia sesión para practicar.
        </Banner>
      )}
      {estado === "error" && (
        <Banner tone="aviso" style={{ marginBottom: 20 }}>
          No se pudo consultar el contenido. Los temas siguen aquí; vuelve a
          intentarlo para practicar.
        </Banner>
      )}

      {/*
        EL TITULAR.
        Temario era una de las tres zonas que abrían SIN nada: el alumno
        entraba y lo primero que veía era un buscador. El titular dice dónde
        estás y, en la línea de contexto, por dónde empezar — que es la
        pregunta que trae quien abre la app tres días antes del parcial.

        La cifra no está de adorno: sale del progreso real. Si dice «7 sin
        practicar» es porque hay siete, y si dice cero, lo dice.
      */}
      <TituloSeccion
        rotulo="Temario"
        titulo={
          sinPracticar > 0
            ? `${seccion.topicos.length} temas, ${sinPracticar} sin practicar`
            : `${seccion.topicos.length} temas, todos empezados`
        }
        contexto={
          sinPracticar > 0
            ? "Empieza por los que pesan ×1.6: son los que más caen en el parcial."
            : "Ya tocaste todos. Ahora conviene volver sobre los que traes más bajos."
        }
      />

      {/*
        EL BUSCADOR Y EL CARRUSEL.
        Los temas se eligen con tarjetas: rueda de nombres a la izquierda,
        tarjeta del tema a la derecha con sus dos modos encima. El buscador se
        queda porque la rueda ordena pero no encuentra — con dieciocho temas,
        quien busca «opioides» no quiere girar una rueda hasta dar con él.
      */}
      <div className="sai-temario">
        <div className="sai-temario-buscador">
          <SearchField
            placeholder="Buscar un tema"
            value={busqueda}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setBusqueda(e.target.value)}
            count={`${total} de ${seccion.topicos.length}`}
          />
        </div>

        {filtrados.length > 0 ? (
          <Ruleta
            opciones={opciones}
            destacada={opciones.find((o) => o.id === destacado?.titulo) ?? null}
            cifras={(o) => {
              const t = porId.get(o.id)!;
              const pct = dominio(progreso, t.temas);
              /*
               * SOLO EL DOMINIO. La cuenta de reactivos por tema se quitó a
               * petición de Sairam: al alumno no le sirve y sí le informa mal.
               * «6 reactivos» hace que un tema parezca flaco cuando lo que mide
               * es cuánto banco hay escrito de él, no cuánto tiene que estudiar
               * — y el banco crece durante el semestre.
               *
               * Los números del banco se quedan en la PORTADA, que es donde son
               * un argumento de compra y no un juicio sobre el tema que acabas
               * de abrir.
               *
               * `cuantos(t)` sigue vivo: lo usa `acciones` para no ofrecer
               * botones de un tema sin nada que resolver. Se sigue sabiendo, ya
               * no se enseña.
               */
              return [
                { num: pct == null ? "—" : pct, uni: pct == null ? undefined : "%",
                  pie: pct == null ? "sin practicar" : "de dominio" },
              ];
            }}
            aviso={() => "Este tema todavía no está disponible."}
            acciones={(o) => {
              const t = porId.get(o.id)!;
              if (cuantos(t) === 0) return [];
              const ir = (modo: "escribir" | "opcion") => () => {
                const listos = disponibles
                  ? t.temas.filter((x) => (disponibles[x] ?? 0) > 0)
                  : null;
                onPracticar?.({
                  materia,
                  titulo: t.titulo,
                  temas: listos && listos.length ? listos : t.temas,
                  disponibles: cuantos(t),
                  modo,
                });
              };
              // En LAB no hay elección: `aplicacion.tsx` manda lab a casos con
              // incisos siempre, porque es cálculo. Ofrecer «Escribir el
              // fármaco» ahí sería un botón que no hace lo que dice.
              return materia === "lab"
                ? [{ texto: "Resolver los casos", onClick: ir("opcion") }]
                : [
                    { texto: "Escribir el fármaco", onClick: ir("escribir") },
                    { texto: "Opción múltiple", onClick: ir("opcion") },
                  ];
            }}
          />
        ) : (
          /* No se usa `EmptyState`: su contrato lo reserva para «no hay nada»,
             y aquí sí hay temario — lo que no hay es coincidencia. */
          <Card level={0} padding={28}>
            <p
              style={{
                margin: 0,
                fontSize: "var(--sai-tipo-titulo)",
                letterSpacing: "var(--sai-tipo-interletra-titulo)",
                color: "var(--sai-color-tinta)",
              }}
            >
              Ningún tema dice «{busqueda}»
            </p>
            <p style={{ margin: "8px 0 0", fontSize: "var(--sai-tipo-cuerpo-s)", color: "var(--sai-color-apagado)" }}>
              Prueba con el nombre de un fármaco o de un sistema — «diuréticos»,
              «autónomo», «opioides».
            </p>
          </Card>
        )}
      </div>
    </>
  );
}
