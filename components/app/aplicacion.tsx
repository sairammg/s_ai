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
import { Panel } from "@/components/app/panel";
import { Repaso } from "@/components/app/repaso";
import { Guia, guiaPendiente } from "@/components/app/guia";
import { calcularDominio } from "@/lib/dominio";
import { cargarProgreso, leerProgreso } from "@/lib/progreso";
import { EmptyState, Button, Tabs } from "@/components/sai";
import type { Materia } from "@/lib/temario";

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

export function Aplicacion() {
  const [zona, setZona] = React.useState<Zona>("Temario");
  const [materia, setMateria] = React.useState<Materia>("teoria");
  const [destino, setDestino] = React.useState<DestinoPractica | null>(null);
  const [modo, setModo] = React.useState<Modo>("Escribir");
  const [muro, setMuro] = React.useState(false);
  const [guia, setGuia] = React.useState(false);

  // La guía se abre sola la primera vez y nunca más.
  React.useEffect(() => { if (guiaPendiente()) setGuia(true); }, []);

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
      // mandaba de vuelta al temario. Ahora es el repaso, que es la pantalla
      // que de verdad conviene a tres semanas del parcial.
      cuerpo = (
        <Repaso
          materia={materia}
          onTemario={() => irA("Temario")}
          onMuro={abrirMuro}
        />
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
            <Tabs
              items={MODOS as unknown as string[]}
              value={modo}
              onChange={(m: string) => setModo(m as Modo)}
              variant="pildora"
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
  } else if (zona === "Flashcards") {
    cuerpo = <Flashcards onMuro={abrirMuro} />;
  } else if (zona === "Progreso") {
    cuerpo = <Progreso onPracticar={() => irA("Temario")} />;
  } else {
    cuerpo = <Cuenta onMuro={abrirMuro} onGuia={() => setGuia(true)} />;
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
