import Link from "next/link";

/**
 * 404 · portada de `docs/diseno/prototipos/sai-lab-pantallas.html`.
 *
 * Va con `.pagina-suelta` y no dentro del panel de la app: aquí se llega desde
 * un enlace roto, y la mitad de las veces sin sesión. Un armazón con riel y
 * barra alrededor de «esto no existe» promete una app que a lo mejor no se
 * puede abrir.
 *
 * La frase del catálogo se conserva porque dice lo único que importa cuando
 * algo se rompe: «tu progreso está intacto».
 */
export default function NoEncontrado() {
  return (
    <main className="pagina-suelta">
      <div className="empty">
        <span className="orb" aria-hidden />
        <h1 className="h-xl">Esto no existe</h1>
        <p className="mute">
          El caso o la nota que buscas se movió, o el enlace venía mal. Tu
          progreso está intacto.
        </p>
        <div className="empty-acciones">
          <Link className="btn btn-line" href="/app/tutor">Ir al tutor</Link>
          <Link className="btn btn-dark" href="/app/casos">Ver mis casos</Link>
        </div>
      </div>
    </main>
  );
}
