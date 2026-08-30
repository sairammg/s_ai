import * as React from "react";
import Link from "next/link";

/**
 * El armazón de los documentos legales.
 *
 * Existen dos —privacidad y términos— y comparten forma, así que la forma vive
 * en un sitio. Si se escribieran por separado acabarían con dos anchos de
 * columna y dos escalas de título, que es exactamente lo que pasó con las
 * tarjetas del temario.
 *
 * ── De dónde vienen ────────────────────────────────────────────────────────
 *
 * Estaban en la app FastAPI que sirve `sailab.com.mx` y eran las ÚNICAS
 * páginas legales que existían: la app de Next respondía 404 en `/privacidad`
 * y en `/terminos`. Mover el dominio sin portarlas antes habría dejado a la
 * tienda sin aviso de privacidad, con el formulario de la portada enlazando a
 * una página que no existe.
 *
 * El texto se porta TAL CUAL, con dos excepciones marcadas en `terminos`:
 * lo que decía precios viejos. Lo demás no se toca — es un documento legal
 * escrito por Sairam, no una pantalla que yo pueda redactar mejor.
 *
 * ── Por qué no usa el sistema de diseño ────────────────────────────────────
 *
 * `components/sai/` son piezas de aplicación: tarjetas, botones, meniscos.
 * Esto es prosa larga, y lo que necesita la prosa es una medida de línea y un
 * ritmo vertical, no componentes. Se construye con los tokens directamente,
 * que es lo que ya hace la portada.
 */

export function Documento({
  rotulo,
  titulo,
  entrada,
  actualizado,
  children,
}: {
  /** El sobretítulo pequeño: «aviso de privacidad». */
  rotulo: string;
  titulo: string;
  /** La frase de tono que va antes de la fecha. */
  entrada: string;
  actualizado: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: HOJA }} />

      <div className="sai-doc">
        {/* La vuelta a la portada. Va arriba y no abajo porque quien abre esto
            desde el formulario viene a comprobar una cosa y a volver, no a
            leerlo entero. */}
        <Link href="/" className="sai-doc-volver">
          <span aria-hidden>←</span> s.ai lab
        </Link>

        <header className="sai-doc-cabeza">
          <div className="sai-doc-rotulo">{rotulo}</div>
          <h1 className="sai-doc-titulo">{titulo}</h1>
          <p className="sai-doc-entrada">{entrada}</p>
          <p className="sai-doc-fecha">Última actualización: {actualizado}</p>
        </header>

        <main className="sai-doc-cuerpo">{children}</main>

        <footer className="sai-doc-pie">
          <Link href="/privacidad">Aviso de privacidad</Link>
          <span aria-hidden>·</span>
          <Link href="/terminos">Términos y condiciones</Link>
          <span aria-hidden>·</span>
          <Link href="/">Portada</Link>
        </footer>
      </div>
    </>
  );
}

/** Un apartado del documento. El `h2` va aquí para que no se olvide ninguno. */
export function Apartado({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="sai-doc-apartado">
      <h2>{titulo}</h2>
      {children}
    </section>
  );
}

const HOJA = `
.sai-doc {
  /* La medida de línea manda. Es prosa legal: si se lee mal, el problema no es
     el tono del texto — es que la línea tiene ciento veinte caracteres. */
  max-width: 68ch;
  margin: 0 auto;
  padding: var(--sai-espacio-5) var(--sai-espacio-4) var(--sai-espacio-9);
  color: var(--sai-color-tinta);
  font-family: var(--sai-tipo-familia);
}

.sai-doc-volver {
  display: inline-flex; align-items: center; gap: 6px;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado);
  text-decoration: none;
}
.sai-doc-volver:hover { color: var(--sai-color-tinta); }

.sai-doc-cabeza { margin: var(--sai-espacio-5) 0 var(--sai-espacio-5); }
.sai-doc-rotulo {
  font-size: var(--sai-tipo-eyebrow);
  letter-spacing: .08em; text-transform: uppercase;
  color: var(--sai-color-apagado-claro);
}
.sai-doc-titulo {
  margin: 8px 0 0;
  font-size: var(--sai-tipo-display-m);
  font-weight: var(--sai-tipo-peso-display);
  line-height: 1.12;
  /* Sin esto, un título de dos líneas parte donde le toca y deja una palabra
     sola en la segunda. */
  text-wrap: balance;
}
.sai-doc-entrada {
  margin: 16px 0 0;
  font-size: var(--sai-tipo-cuerpo-l);
  color: var(--sai-color-texto-medio);
}
.sai-doc-fecha {
  margin: 12px 0 0;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado-claro);
  font-variant-numeric: tabular-nums;
}

.sai-doc-apartado { margin-top: var(--sai-espacio-6); }
.sai-doc-apartado h2 {
  margin: 0 0 12px;
  font-size: var(--sai-tipo-titulo);
  font-weight: var(--sai-tipo-peso-titulo);
}
.sai-doc-cuerpo p { margin: 0 0 12px; line-height: 1.65; color: var(--sai-color-texto-medio); }
.sai-doc-cuerpo strong { color: var(--sai-color-tinta); font-weight: var(--sai-tipo-peso-titulo); }
.sai-doc-cuerpo ul { margin: 0 0 12px; padding-left: 20px; }
.sai-doc-cuerpo li { margin-bottom: 8px; line-height: 1.65; color: var(--sai-color-texto-medio); }
/* Subrayado explícito, por lo mismo que en la portada: el reajuste global los
   apaga y el color solo no basta. */
.sai-doc-cuerpo a { color: var(--sai-color-azul-900); text-decoration: underline; text-underline-offset: 3px; }

.sai-doc-pie {
  margin-top: var(--sai-espacio-8);
  padding-top: var(--sai-espacio-4);
  border-top: 1px solid var(--sai-color-filo);
  display: flex; flex-wrap: wrap; gap: 10px;
  font-size: var(--sai-tipo-cuerpo-s);
  color: var(--sai-color-apagado-claro);
}
.sai-doc-pie a { color: var(--sai-color-apagado); text-decoration: none; }
.sai-doc-pie a:hover { color: var(--sai-color-tinta); text-decoration: underline; }

@media (max-width: 640px) {
  .sai-doc { padding-inline: var(--sai-espacio-3); }
}
`;
