"use client";

import * as React from "react";
import { Marco, type Zona } from "@/components/app/marco";
import { Temario, type DestinoPractica } from "@/components/app/temario";
import { Practica } from "@/components/app/practica";
import { Casos } from "@/components/app/casos";
import { Progreso } from "@/components/app/progreso";
import { Flashcards } from "@/components/app/flashcards";
import { Cuenta } from "@/components/app/cuenta";
import { Farmadle } from "@/components/app/farmadle";
import { Muro } from "@/components/app/muro";
import { Panel, type IdJuego } from "@/components/app/panel";
import { Repaso } from "@/components/app/repaso";
import { Contrarreloj } from "@/components/app/contrarreloj";
import { Chat } from "@/components/app/chat";
import { Guia, guiaPendiente } from "@/components/app/guia";
import { ConfigurarAsistente, type Perfil } from "@/components/app/perfil-ia";
import { calcularDominio } from "@/lib/dominio";
import { cargarProgreso, leerProgreso } from "@/lib/progreso";
import { EmptyState, Button } from "@/components/sai";
import { Pestanas } from "@/components/app/controles";
import { TEMARIO, type Materia } from "@/lib/temario";

/**
 * La app, sobre el sistema de diseño. Se monta en /app; la versión de HTML a
 * mano sigue viva y servida en /app-clasico por si hay que volver.
 *
 * El enrutado es el mismo que el `show()` de app.html: una zona a la vez, sin
 * historial ni URL propia por pantalla.
 */

/** Los tres modos de practicar teoría, como en app.html: escribir el fármaco,
 *  resolver de opción múltiple, o el juego. */
const MODOS = ["Escribir", "Opción múltiple", "Farmadle"] as const;
type Modo = (typeof MODOS)[number];

/** Los que cruzan todo el temario. Van sin tema porque no son de un tema. */
const JUEGOS = ["Repaso", "Contrarreloj"] as const;
type Juego = (typeof JUEGOS)[number];

export function Aplicacion() {
  const [zona, setZona] = React.useState<Zona>("Temario");
  const [materia, setMateria] = React.useState<Materia>("teoria");
  const [destino, setDestino] = React.useState<DestinoPractica | null>(null);
  const [modo, setModo] = React.useState<Modo>("Escribir");
  const [juego, setJuego] = React.useState<Juego>("Repaso");
  const [muro, setMuro] = React.useState(false);
  const [guia, setGuia] = React.useState(false);
  /** `undefined` mientras se pregunta; `null` = nunca lo ha contestado. */
  const [perfil, setPerfil] = React.useState<Perfil | null | undefined>(undefined);
  const [configurar, setConfigurar] = React.useState(false);
  /** «Ahorita no». Dura lo que dure la sesión: sin perfil, vuelve a ofrecerse. */
  const [pospuesto, setPospuesto] = React.useState(false);

  /**
   * La guía espera a que se sepa si hay perfil.
   *
   * Con dependencias vacías se abría AL MONTAR, cuando `perfil` todavía es
   * `undefined` y ninguna de las dos salidas tempranas aplica. El alumno nuevo
   * veía, en menos de un segundo: la app entera con un modal encima → el
   * cuestionario reemplazando la pantalla → la app otra vez → y el mismo modal
   * de nuevo, porque `guia` seguía en `true`.
   *
   * Cuatro pantallas en el primer segundo de uso. Parece que algo se rompió.
   */
  React.useEffect(() => {
    if (perfil === undefined) return;
    if (guiaPendiente()) setGuia(true);
  }, [perfil]);

  // El cuestionario del asistente se lanza solo al alumno que nunca lo
  // contestó. Se distingue «no tiene perfil» de «lo dejó vacío»: quien ya pasó
  // por ahí y prefirió no decir nada no tiene por qué volver a verlo.
  //
  // Si la consulta falla, no se lanza nada. Un cuestionario que aparece por un
  // error de red delante de alguien que ya lo contestó se siente roto, y el
  // costo de no lanzarlo es que configure después desde Cuenta.
  React.useEffect(() => {
    let vivo = true;
    fetch("/api/perfil-ia", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (vivo) setPerfil(d ? d.perfil : null); })
      .catch(() => { if (vivo) setPerfil(null); });
    return () => { vivo = false; };
  }, []);

  // El progreso viene de la cuenta. También sube lo que quedara pendiente y
  // migra, una sola vez, lo que este navegador tuviera de antes.
  React.useEffect(() => { void cargarProgreso(); }, []);

  // Cambiar de zona arranca desde arriba, como el show() de app.html. Sin
  // esto, entrar a practicar desde el panel abría la viñeta a media pantalla.
  React.useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [zona, destino]);

  // Para el mensaje de WhatsApp del muro: el promedio simple de lo practicado.
  // El ponderado (asesinos ×1.6) vive en Progreso, que sí consulta el banco.
  const abrirMuro = React.useCallback(() => setMuro(true), []);
  const resumen = React.useMemo(() => {
    const { general, filas } = calcularDominio(leerProgreso(), new Set<string>());
    return { general, foco: filas[0]?.tema ?? null };
  }, [muro]);

  function irA(z: Zona) {
    setZona(z);
    if (z !== "Práctica") setDestino(null);
  }

  // Antes que nada: el alumno nuevo configura su asistente. Va antes del marco
  // porque no es una zona más — es la pantalla completa, sin navegación que
  // invite a irse a la mitad.
  if (perfil === null && !pospuesto && !configurar) {
    return (
      <ConfigurarAsistente
        inicial={null}
        onListo={(p) => setPerfil(p)}
        onSaltar={() => setPospuesto(true)}
      />
    );
  }
  if (configurar) {
    return (
      <ConfigurarAsistente
        inicial={perfil ?? null}
        onListo={(p) => { setPerfil(p); setConfigurar(false); }}
      />
    );
  }

  let cuerpo: React.ReactNode;

  if (zona === "Temario") {
    cuerpo = (
      <Temario
        materia={materia}
        onPracticar={(d) => { setDestino(d); setZona("Práctica"); }}
      />
    );
  } else if (zona === "Práctica") {
    if (!destino) {
      // Entrar a Práctica sin tema era un callejón sin salida: un cartel que
      // mandaba de vuelta al temario. Ahora son los dos modos que cruzan el
      // temario entero — el repaso para entender, el contrarreloj para
      // recuperar rápido, que es otra habilidad y también la miden.
      cuerpo = (
        <>
          <div style={{ marginBottom: 20 }}>
            <Pestanas
              items={JUEGOS}
              value={juego}
              onChange={(j) => setJuego(j as Juego)}
              etiqueta="Modo de repaso"
            />
          </div>
          {juego === "Repaso" ? (
            <Repaso
              materia={materia}
              onTemario={() => irA("Temario")}
              onMuro={abrirMuro}
            />
          ) : (
            <Contrarreloj
              materia={materia}
              onSalir={() => irA("Temario")}
              onMuro={abrirMuro}
            />
          )}
        </>
      );
    } else if (destino.materia === "lab") {
      // Lab es cálculo: siempre casos con incisos, no hay modo de escribir.
      cuerpo = (
        <Casos
          key={`lab-${destino.titulo}`}
          banco="CASOS"
          temas={destino.temas}
          titulo={destino.titulo}
          onSalir={() => irA("Temario")}
          onMuro={abrirMuro}
        />
      );
    } else {
      cuerpo = (
        <>
          <div style={{ marginBottom: 20 }}>
            <Pestanas
              items={MODOS}
              value={modo}
              onChange={(m) => setModo(m as Modo)}
              etiqueta="Cómo practicar este tema"
            />
          </div>
          {modo === "Escribir" && (
            <Practica
              key={`esc-${destino.titulo}`}
              temas={destino.temas}
              titulo={destino.titulo}
              onSalir={() => irA("Temario")}
              onMuro={abrirMuro}
            />
          )}
          {modo === "Opción múltiple" && (
            <Casos
              key={`mul-${destino.titulo}`}
              banco="CASOS_TEORIA"
              temas={destino.temas}
              titulo={destino.titulo}
              onSalir={() => irA("Temario")}
              onMuro={abrirMuro}
            />
          )}
          {modo === "Farmadle" && <Farmadle />}
        </>
      );
    }
  } else if (zona === "Tutor") {
    cuerpo = <Chat onMuro={abrirMuro} />;
  } else if (zona === "Flashcards") {
    cuerpo = <Flashcards onMuro={abrirMuro} />;
  } else if (zona === "Progreso") {
    cuerpo = <Progreso onPracticar={() => irA("Temario")} />;
  } else {
    cuerpo = (
      <Cuenta
        onMuro={abrirMuro}
        onGuia={() => setGuia(true)}
        onAsistente={() => setConfigurar(true)}
      />
    );
  }

  /** El «qué sigue» del panel abre la práctica igual que una fila del temario. */
  function practicarTopico(t: { titulo: string; temas: string[] }) {
    setDestino({ materia, titulo: t.titulo, temas: t.temas, disponibles: null });
    setZona("Práctica");
  }

  return (
    <Marco
      zona={zona}
      onZona={irA}
      materia={materia}
      onMateria={setMateria}
      panel={
        <Panel
          // Los juegos abren Práctica sin tema, que es donde viven los modos
          // que cruzan el temario. Farmadle sigue dentro de las pestañas por
          // tema, así que necesita un destino: se le da el primero.
          onJuego={(j: IdJuego) => {
            if (j === "farmadle") {
              // Farmadle usa todo el banco, pero vive dentro de las pestañas
              // por tema, así que necesita un destino aunque no lo mire.
              const t = TEMARIO[materia].topicos[0];
              if (t) { practicarTopico(t); setModo("Farmadle"); return; }
            } else {
              setDestino(null);
              setJuego(j === "repaso" ? "Repaso" : "Contrarreloj");
            }
            setZona("Práctica");
          }}
          materia={materia}
          onPracticar={practicarTopico}
          onGuia={() => setGuia(true)}
        />
      }
    >
      {cuerpo}
      <Guia abierta={guia} onCerrar={() => setGuia(false)} />
      <Muro
        abierto={muro}
        onCerrar={() => setMuro(false)}
        dominio={resumen.general}
        foco={resumen.foco}
      />
    </Marco>
  );
}
