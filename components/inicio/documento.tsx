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

