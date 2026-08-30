"use client";

import * as React from "react";
import Link from "next/link";

/**
 * «Apartar mi lugar» — el formulario de la portada.
 *
 * ── Por qué existe y por qué es lo más importante de esta página ───────────
 *
 * La portada nueva no tenía ninguno. Sus dos únicos botones eran saltos
 * internos —«#planes» y «#que-hace»— y el de abajo llevaba a crear cuenta.
 * Convence bien y no captura a nadie: quien no está listo para registrarse se
 * va sin dejar rastro.
 *
 * La portada vieja de `sailab.com.mx` sí capturaba, y ese formulario es la
 * razón de que Sairam tenga a quién escribirle. Portarlo era la condición para
 * poder mover el dominio sin que la venta empeorara.
 *
 * ── Dos campos, y ni uno más ──────────────────────────────────────────────
 *
 * Nombre y teléfono. No se pide correo: el trato es que le escriben por
 * WhatsApp con los datos de pago, así que el correo no se usaría para nada y
 * cada campo de más es gente que abandona. No se pregunta el plan: son dos y
 * se eligen hablando, que es donde de verdad se decide.
 */
export function Apartar() {
  const [estado, setEstado] = React.useState<"listo" | "yendo" | "hecho" | "falla">("listo");
  const nombreRef = React.useRef<HTMLInputElement>(null);

  async function mandar(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const forma = ev.currentTarget;
    if (!forma.checkValidity()) {
      forma.reportValidity();
      return;
    }

    const datos = Object.fromEntries(new FormData(forma).entries()) as Record<string, string>;
    setEstado("yendo");

    try {
      const r = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...datos,
          // El contrato de la ruta vieja, conservado. Se manda para que el
          // registro diga qué compró, no qué eligió: el plan se acuerda por
          // WhatsApp, aquí solo consta que llegó por la portada.
          parcial: "semestre",
          origen: "landing",
          enviado_en: new Date().toISOString(),
        }),
      });
      if (!r.ok) throw new Error(`respuesta ${r.status}`);
      forma.reset();
      setEstado("hecho");
    } catch {
      setEstado("falla");
    }
  }

  return (
    <div className="sai-lp-apartar">
      <h2 className="sai-lp-titulo" id="apartar-titulo">
        Aparta tu lugar
      </h2>
      <p className="sai-lp-apartar-pie">
        Te escribo por WhatsApp con los datos de pago y tu clave de acceso. No
        se paga aquí.
      </p>

      {estado === "hecho" ? (
        /*
          Al terminar, el formulario SE VA y queda el acuse. Dejarlo en pantalla
          con un mensaje verde encima invita a mandarlo otra vez —el botón sigue
          ahí— y duplica el lead, que del otro lado son dos WhatsApps a la misma
          persona.
        */
        <p className="sai-lp-aviso sai-lp-aviso-bien" role="status">
          Listo. Te escribo por WhatsApp hoy mismo con los datos de pago.
        </p>
      ) : (
        <form className="sai-lp-forma" onSubmit={mandar} noValidate aria-labelledby="apartar-titulo">
          <div className="sai-lp-campo">
            <label htmlFor="lead-nombre">Nombre</label>
            <input
              ref={nombreRef}
              id="lead-nombre"
              name="nombre"
              type="text"
              autoComplete="name"
              required
              maxLength={80}
              placeholder="Nombre y apellido"
            />
          </div>

          <div className="sai-lp-campo">
            <label htmlFor="lead-telefono">Número de teléfono</label>
            <input
              id="lead-telefono"
              name="telefono"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              /*
                `pattern` cuenta DÍGITOS con espacios y guiones permitidos, igual
                que la validación del servidor: «81 1009 4890» y «8110094890»
                son el mismo teléfono, y rechazar el primero por venir escrito
                como se lee sería castigar al que lo escribió bien.
              */
              pattern="[\d\s()+-]{10,24}"
              placeholder="81 0000 0000"
            />
            <span className="sai-lp-pista">
              Ahí te mando los datos de pago y tu clave de acceso.
            </span>
          </div>

          <button
            type="submit"
            className="sai-lp-boton sai-tocable"
            disabled={estado === "yendo"}
          >
            {estado === "yendo" ? "Enviando…" : "Apartar mi lugar"}
          </button>

          {/*
            `role="alert"` y no `status`: un fallo tiene que interrumpir. Si se
            anunciara «cortésmente», quien usa lector de pantalla se entera de
            que no se mandó cuando ya se fue de la página.
          */}
          {estado === "falla" && (
            <p className="sai-lp-aviso sai-lp-aviso-mal" role="alert">
              No se pudo mandar. Inténtalo otra vez, o escríbeme directo al
              WhatsApp 81 1009 4890.
            </p>
          )}

          <p className="sai-lp-legal">
            Al apartar tu lugar aceptas el{" "}
            <Link href="/privacidad">aviso de privacidad</Link>. Uso tu nombre y
            tu teléfono solo para escribirte por WhatsApp; no mando publicidad.
          </p>
        </form>
      )}
    </div>
  );
}
