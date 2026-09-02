"use client";

import * as React from "react";
import { useModalAccesible } from "@/components/app/modal-accesible";
import { Button, Icon, LevelSymbol, Modal } from "@/components/sai";
import { GlifoFlashcards, GlifoTemario, TRAZO_GLIFO } from "@/components/app/glifos";
import { CASOS_CLINICOS, PREGUNTAS, masDe } from "@/lib/banco";
import { BotonVivo } from "@/components/app/boton-vivo";

/**
 * Cómo se usa la app, en una pantalla.
 *
 * Se abre sola la primera vez y después vive en la columna lateral y en
 * Cuenta. Lo que explica es lo que la gente no adivina: que el nivel sale de
 * lo que resuelve, que el plan gratis entrega una probadita, y para qué sirve
 * cada zona.
 */

const CLAVE_VISTA = "sai-guia-vista";

/** ¿Es la primera vez de este alumno en este navegador? */
export function guiaPendiente(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(CLAVE_VISTA) !== "1";
  } catch {
    return false;
  }
}

export function marcarGuiaVista() {
  try {
    localStorage.setItem(CLAVE_VISTA, "1");
  } catch {}
}

const PASOS = [
  {
    glifo: <GlifoTemario size={20} />,
    titulo: "Temario",
    texto:
      "Todos los temas de la materia, por parcial. Cada uno muestra tu dominio. Toca uno para practicarlo.",
  },
  {
    glifo: <Icon name="diagnostico" size={20} strokeWidth={TRAZO_GLIFO} />,
    titulo: "Práctica",
    texto:
      "Tres formas: escribir el fármaco de una viñeta clínica, resolver casos de opción múltiple, o el farmadle. En lab son casos de cálculo con incisos.",
  },
  {
    glifo: <GlifoFlashcards size={20} />,
    titulo: "Flashcards",
    texto:
      "Mazos por tema para active recall. Contesta de memoria antes de voltear. Varias traen la «trampa de redacción»: dónde el banco de la facultad se contradice.",
  },
  {
    glifo: <Icon name="progreso" size={20} strokeWidth={TRAZO_GLIFO} />,
    titulo: "Progreso",
    texto:
      "Tu dominio ponderado y el mapa de estudio. Los temas preguntables pesan ×1.6: fallar ahí baja más, igual que en el examen.",
  },
];

export function Guia({ abierta, onCerrar }: { abierta: boolean; onCerrar: () => void }) {
  /*
   * LOS HOOKS VAN ANTES DEL `return null`, Y NO ES ESTILO.
   *
   * Estaban debajo: con la guía cerrada React no los ejecutaba, y al abrirla
   * aparecían dos hooks que antes no existían. React cuenta los hooks por
   * orden y no por nombre, así que eso es «Rendered more hooks than during the
   * previous render» — la excepción que desmonta el árbol y deja la pantalla
   * en blanco.
   *
   * Que no reventara siempre es suerte: depende de si el componente llegó a
   * renderizarse cerrado antes de abrirse.
   */
  const caja = React.useRef<HTMLDivElement>(null);

  const cerrar = React.useCallback(() => {
    marcarGuiaVista();
    onCerrar();
  }, [onCerrar]);

  useModalAccesible(caja, cerrar);

  if (!abierta) return null;

  return (
    /* `backdrop={false}`: el Modal del sistema centra su caja con inset 0, y una
       guía más alta que la ventana quedaba recortada arriba y abajo. Aquí el
       fondo y el desplazamiento los pone esta capa; la caja no se toca. */
    <div
      ref={caja}
      className="sai-velo"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        overflowY: "auto",
        background: "var(--sai-color-velo)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        padding: "clamp(20px, 6vh, 56px) 20px",
        boxSizing: "border-box",
      }}
      onClick={cerrar}
    >
      {/* El contrato de Modal tampoco declara onClick: el clic se detiene en la
          envoltura para que el fondo cierre y la caja no. */}
      <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 520 }}>
      <Modal
        backdrop={false}
        title="Cómo funciona s.ai"
        width={520}
        footer={<BotonVivo tamano="medio" tono="tinta" onClick={cerrar} texto="Entendido" />}
      >
        <p style={{ margin: "0 0 20px" }}>
          Practicas, y tu nivel se mueve solo. No hay porcentajes de adorno: si
          un tema dice «sin practicar», es porque no lo has tocado.
        </p>

        <div style={{ display: "grid", gap: 12, marginBottom: 20 }}>
          {PASOS.map((p) => (
            <div key={p.titulo} style={{ display: "flex", gap: 12 }}>
              <span style={{ color: "var(--sai-color-apagado)", marginTop: 4 }}>{p.glifo}</span>
              <span>
                <b style={{ display: "block", fontWeight: "var(--sai-tipo-peso-titulo)", color: "var(--sai-color-tinta)" }}>
                  {p.titulo}
                </b>
                <span style={{ fontSize: "var(--sai-tipo-cuerpo-s)" }}>{p.texto}</span>
              </span>
            </div>
          ))}
        </div>

        <div
          style={{
            padding: "12px 20px",
            borderRadius: "var(--sai-radio-fila)",
            background: "var(--sai-color-relleno)",
          }}
        >
          <b style={{ display: "block", fontWeight: "var(--sai-tipo-peso-titulo)", color: "var(--sai-color-tinta)", marginBottom: 8 }}>
            Los seis niveles
          </b>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
            {[0, 25, 50, 65, 75, 100].map((n) => (
              <LevelSymbol key={n} level={n as 0} size={22} />
            ))}
          </div>
          <span style={{ fontSize: "var(--sai-tipo-cuerpo-s)" }}>
            El disco se llena conforme dominas el tema. Vacío es sin practicar;
            lleno es que lo resuelves bien y seguido.
          </span>
        </div>

        <p style={{ margin: "20px 0 0", fontSize: "var(--sai-tipo-cuerpo-s)" }}>
          Con el plan gratis recibes unos reactivos por tema y cinco por ronda.
          El banco completo son {PREGUNTAS} preguntas y {masDe(CASOS_CLINICOS)} casos
          clínicos, y se desbloquea con un código desde <b style={{ fontWeight: "var(--sai-tipo-peso-titulo)" }}>Cuenta</b>.
        </p>
      </Modal>
      </div>
    </div>
  );
}
