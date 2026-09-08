"use client";

import * as React from "react";
import { useModalAccesible } from "@/components/app/modal-accesible";
import { Button, Icon, LevelSymbol, Modal } from "@/components/sai";
import { ICONOS } from "@/components/app/marco";
import type { Zona } from "@/lib/zonas";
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

/** ¿Es la primera vez de este alumno en este navegador?
 *
 *  YA NO LA USA NADIE PARA ABRIRLA SOLA. Se conserva porque `marcarGuiaVista`
 *  sigue escribiendo la marca al cerrarla, y borrar la mitad de un par deja un
 *  archivo que miente. Si algún día se quiere volver a lanzar sola, está. */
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

/*
 * LAS CUATRO ZONAS QUE SE EXPLICAN.
 *
 * Esta lista enseñaba «Temario», «Práctica» y «Flashcards». Las tres se
 * borraron de la app hace tiempo y aquí seguían: un alumno abría la guía en
 * su primer minuto y se le prometían tres sitios que no iba a encontrar.
 *
 * No reventó nada porque son datos, no rutas. El recorrido guiado —el otro
 * componente que lista zonas— sí se cayó de pie: filtra sus paradas por si el
 * control existe en el DOM, así que las muertas desaparecen solas. Aquí no
 * había filtro que valiera, porque estas tarjetas no apuntan a ningún nodo.
 *
 * El icono ya no se elige a mano: sale de `ICONOS` de `marco.tsx`, el mismo
 * mapa que dibuja el riel. Si mañana cambia el icono de Casos, cambia aquí.
 * Y si una zona se borra, esto deja de compilar en vez de mentir en silencio
 * —`ICONOS` está tipado como `Record<Zona, …>`—.
 */
const PASOS: { zona: Zona; texto: string }[] = [
  {
    zona: "Casos",
    texto:
      "El banco. Casos clínicos con incisos y su desglose: por qué la correcta lo es y por qué cada distractor no.",
  },
  {
    zona: "Tutor",
    texto:
      "Cuando algo no cuadra, se lo preguntas. Tiene delante la explicación del banco, así que reformula en vez de inventar.",
  },
  {
    zona: "Plan semanal",
    texto:
      "Qué te toca hoy. Lo arma tu diagnóstico, y lo que fallas vuelve a caer a los dos y a los siete días.",
  },
  {
    zona: "Progreso",
    texto:
      "Tu dominio real y qué temas traes débiles. Los que más pesan en el examen cuentan ×1.6.",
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

  useModalAccesible(caja, cerrar, abierta);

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
        background: "var(--sai-velo)",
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
            <div key={p.zona} style={{ display: "flex", gap: 12 }}>
              <span style={{ color: "var(--sai-tinta-3)", marginTop: 4 }}>{ICONOS[p.zona]({ size: 20 })}</span>
              <span>
                <b style={{ display: "block", fontWeight: "var(--sai-peso-normal)", color: "var(--sai-tinta)" }}>
                  {p.zona}
                </b>
                <span style={{ fontSize: "var(--sai-txt-sm)" }}>{p.texto}</span>
              </span>
            </div>
          ))}
        </div>

        <div
          style={{
            padding: "12px 20px",
            borderRadius: "var(--sai-r-lg)",
            background: "var(--sai-crema-honda)",
          }}
        >
          <b style={{ display: "block", fontWeight: "var(--sai-peso-normal)", color: "var(--sai-tinta)", marginBottom: 8 }}>
            Los seis niveles
          </b>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
            {[0, 25, 50, 65, 75, 100].map((n) => (
              <LevelSymbol key={n} level={n as 0} size={22} />
            ))}
          </div>
          <span style={{ fontSize: "var(--sai-txt-sm)" }}>
            El disco se llena conforme dominas el tema. Vacío es sin practicar;
            lleno es que lo resuelves bien y seguido.
          </span>
        </div>

        <p style={{ margin: "20px 0 0", fontSize: "var(--sai-txt-sm)" }}>
          Con el plan gratis recibes unos reactivos por tema y cinco por ronda.
          El banco completo son {PREGUNTAS} preguntas y {masDe(CASOS_CLINICOS)} casos
          clínicos, y se desbloquea con un código desde <b style={{ fontWeight: "var(--sai-peso-normal)" }}>Cuenta</b>.
        </p>
      </Modal>
      </div>
    </div>
  );
}
