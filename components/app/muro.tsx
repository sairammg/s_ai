"use client";

import * as React from "react";
import { useModalAccesible } from "@/components/app/modal-accesible";
import { Badge, Button, FeedbackState, Modal, TextField } from "@/components/sai";
import { CASOS_CLINICOS, FLASHCARDS, PREGUNTAS, masDe } from "@/lib/banco";
import { BotonVivo } from "@/components/app/boton-vivo";
import { PLANES, precioLargo } from "@/lib/planes";

/**
 * El muro: aparece cuando la ronda se recortó por ser plan gratis.
 *
 * La copia viene de `#s-paywall` de app.html; el precio ya no: aquel ofrecía
 * tres planes escritos a mano. El precio ya NO vive aquí: sale de
 * `lib/planes.ts`, que es de donde lo lee también el panel de Cuenta.
 *
 * Esto no es limpieza. El precio estuvo duplicado —una constante aquí y el
 * mismo número escrito en la landing— y en cuanto los planes pasaron a ser
 * tres, este archivo se quedó ofreciendo «el semestre completo por $199»
 * cuando $199 ya era el de UN parcial. El muro estuvo mintiendo el tiempo que
 * tardé en darme cuenta. Un precio en dos sitios es un precio que algún día
 * dice dos cosas, y este es una promesa a quien paga.
 *
 * El mensaje de WhatsApp también cambia: el original lo armaba con
 * `computeDx()`, que inventa un diagnóstico cuando el alumno no ha contestado
 * — aquí, sin práctica, se dice «sin practicar» en vez de mandarle al vendedor
 * un número falso.
 *
 * El Modal del sistema se posiciona en absoluto, así que la envoltura fija es
 * de esta capa. El componente no se toca.
 */

const WHATSAPP = "528110094890";

/** El plan que ofrece el muro: el del medio, el mismo que marca el panel. */
const PLAN = PLANES.find((p) => p.manda) ?? PLANES[0];

export function Muro({
  abierto,
  onCerrar,
  dominio,
  foco,
}: {
  abierto: boolean;
  onCerrar: () => void;
  /** Dominio real, o `null` si todavía no practica. */
  dominio: number | null;
  /** Tema más débil, si lo hay. */
  foco: string | null;
}) {
  const [codigo, setCodigo] = React.useState("");
  const [enviando, setEnviando] = React.useState(false);
  const [resultado, setResultado] = React.useState<{ ok: boolean; mensaje: string } | null>(null);

  /*
   * ESTOS DOS HOOKS ESTABAN DEBAJO DEL `return null`, Y ES UN BUG DE VERDAD.
   *
   * Con el muro cerrado React no los ejecutaba; al abrirlo aparecían dos hooks
   * que en el render anterior no existían. React los cuenta por orden, no por
   * nombre, así que eso lanza «Rendered more hooks than during the previous
   * render» y desmonta el árbol.
   *
   * Y esto es EL MURO DE PAGO: la pantalla por la que se cobra. De todos los
   * sitios donde podía estar, es el peor.
   */
  const caja = React.useRef<HTMLDivElement>(null);
  useModalAccesible(caja, onCerrar, abierto);

  if (!abierto) return null;

  function pedirPorWhatsApp() {
    /*
     * SIN EMOJI, y no por gusto.
     *
     * El mensaje llevaba un 🧠 y le llegaba al alumno como «Farmacología ?».
     * Medido en la URL que WhatsApp devuelve: `í`, `•`, `«` y `—` —de dos y
     * tres bytes— sobreviven intactos; el emoji, que son CUATRO y va como par
     * suplente, se convierte en U+FFFD.
     *
     * No es de esta app: `encodeURIComponent` lo codifica bien y así sale de
     * aquí. Lo rompe la redirección de `wa.me` a `api.whatsapp.com`, que
     * reescribe la cadena —se nota porque cambia los `%20` por `+`— y por el
     * camino pierde lo que no cabe en el plano básico.
     *
     * Da igual de quién sea la culpa: el primer mensaje que manda alguien que
     * va a pagar no puede llevar un símbolo roto. Se quita el emoji, que no
     * decía nada, y se deja todo lo demás, que sí sobrevive.
     */
    const msg =
      `Hola, quiero mi s_ai semestral de Farmacología.\n\n` +
      `Así voy hasta ahora:\n` +
      `• Dominio general: ${dominio == null ? "sin practicar" : dominio + "%"}\n` +
      `• Foco principal: ${foco ?? "—"}\n\n` +
      `Quiero el plan «${PLAN.nombre}» (${precioLargo(PLAN)}).\n` +
      `Pago por transferencia — ¿me pasas tu cuenta/CLABE?\n\n— Enviado desde s_ai`;
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, "_blank");
  }

  async function canjear() {
    if (!codigo.trim()) return;
    setEnviando(true);
    setResultado(null);
    try {
      const r = await fetch("/api/canjear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codigo: codigo.trim() }),
      });
      const d = await r.json();
      setResultado({ ok: !!d.ok, mensaje: d.mensaje ?? d.error ?? "No se pudo canjear." });
      // Al canjear cambia lo que entrega el servidor: la app se recarga entera.
      if (d.ok) setTimeout(() => window.location.reload(), 1200);
    } catch {
      setResultado({ ok: false, mensaje: "No se pudo conectar. Intenta de nuevo." });
    } finally {
      setEnviando(false);
    }
  }

  return (
    /* `backdrop={false}` y el desplazamiento aquí, como en la guía: el Modal
       del sistema centra su caja con `inset: 0` y sin `overflow`, así que un
       muro más alto que la ventana quedaba recortado arriba y abajo, sin forma
       de desplazarlo. En un teléfono de menos de 700 px eso se come el botón
       de «Pídelo por WhatsApp» — la pantalla que cobra, cortada justo donde
       cobra. */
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
    >
      <Modal
        backdrop={false}
        title="Tu plan completo, sin adivinar"
        width={480}
        footer={
          <>
            <Button variant="texto" className="sai-boton-quieto" size="medio" onClick={onCerrar}>Ahora no</Button>
            <BotonVivo tamano="medio" onClick={pedirPorWhatsApp}>Pídelo por WhatsApp</BotonVivo>
          </>
        }
      >
        {/* Los tres números, escaneables. Como párrafo corrido había que
            leerlos para saber qué se compra; en columnas se ven de un vistazo,
            que es todo el tiempo que alguien le da a un muro de pago. */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(96px, 1fr))",
            gap: 12,
            margin: "0 0 20px",
          }}
        >
          {[
            { n: masDe(CASOS_CLINICOS), q: "casos clínicos con viñeta" },
            { n: String(PREGUNTAS), q: "preguntas de examen" },
            { n: String(FLASHCARDS), q: "flashcards con su trampa" },
          ].map((x) => (
            <div key={x.q}>
              <div
                style={{
                  fontSize: "var(--sai-txt-xl)",
                  fontWeight: "var(--sai-peso-fino)" as unknown as number,
                  letterSpacing: "var(--sai-track-cerrado)",
                  fontVariantNumeric: "tabular-nums",
                  color: "var(--sai-tinta)",
                }}
              >
                {x.n}
              </div>
              <div
                style={{
                  marginTop: 4,
                  fontSize: "var(--sai-txt-sm)",
                  lineHeight: "var(--sai-alto-normal)",
                  color: "var(--sai-tinta-3)",
                }}
              >
                {x.q}
              </div>
            </div>
          ))}
        </div>

        <p style={{ margin: "0 0 20px", fontSize: "var(--sai-txt-sm)", lineHeight: "var(--sai-alto-normal)", color: "var(--sai-tinta-3)" }}>
          Con desglose por concepto y un plan ordenado por lo que más pesa en el
          parcial, no por el orden del temario.
        </p>

        <div style={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", gap: 12, margin: "20px 0" }}>
          {/* El precio manda. A 30 px competía con el párrafo de arriba y el
              modal se leía como un formulario; a display-l se lee como una
              oferta, que es lo que es. */}
          <span
            style={{
              fontSize: "var(--sai-txt-display)",
              fontWeight: "var(--sai-peso-fino)" as unknown as number,
              letterSpacing: "var(--sai-track-medio)",
              lineHeight: "var(--sai-alto-apretado)",
              color: "var(--sai-tinta)",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {precioLargo(PLAN)}
          </span>
          {/* `verificado` es menta, y menta significa «respuesta correcta». Gastarla
              en una etiqueta de precio le quita significado justo donde sí lo
              tiene. El acento marca lo notable, y aquí lo notable es la oferta. */}
          <Badge tone="activo" dot>oferta de apertura</Badge>
          <span style={{ width: "100%", fontSize: "var(--sai-txt-sm)", color: "var(--sai-tinta-3)" }}>
            {PLAN.que} Un pago, sin
            suscripción.
          </span>
        </div>

        <div style={{ borderTop: "1px solid var(--sai-filete)", paddingTop: 20 }}>
          <p style={{ margin: "0 0 12px", fontSize: "var(--sai-txt-sm)", color: "var(--sai-tinta-2)" }}>
            ¿Ya tienes código? Canjéalo aquí.
          </p>
          <div style={{ display: "flex", gap: 12, alignItems: "flex-end" }}>
            <div style={{ flex: 1 }}>
              {/* Se bloquea mientras va en vuelo. Antes solo cambiaba el texto
                  del botón a «…» y el campo seguía editable: se podía escribir
                  otro código mientras el anterior se canjeaba, y el resultado
                  llegaba para uno distinto del que estaba en pantalla. */}
              <TextField
                label="Código"
                value={codigo}
                disabled={enviando}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCodigo(e.target.value)}
                placeholder="SAI-XXXX"
                autoComplete="off"
              />
            </div>
            <Button variant="secundaria" size="medio" onClick={canjear} disabled={enviando || !codigo.trim()}>
              {enviando ? "Canjeando…" : "Canjear"}
            </Button>
          </div>
          {/* La región existe siempre, aunque esté vacía: un `aria-live` que se
              monta junto con su contenido no anuncia nada, y este es el momento
              que cobra. */}
          <div aria-live="polite" style={{ minHeight: resultado ? undefined : 0 }}>
            {resultado && (
              <FeedbackState tone={resultado.ok ? "correcto" : "revisar"} style={{ marginTop: 12 }}>
                {resultado.mensaje}
              </FeedbackState>
            )}
          </div>
          <p style={{ margin: "12px 0 0", fontSize: "var(--sai-txt-sm)", color: "var(--sai-tinta-3)" }}>
            Pago manual por transferencia. El código llega por WhatsApp.
          </p>
        </div>
      </Modal>
    </div>
  );
}
