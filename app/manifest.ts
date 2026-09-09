import type { MetadataRoute } from "next";

/**
 * El manifiesto de la app web: lo que lee Android/Chrome al «Agregar a
 * pantalla de inicio». Sairam: «haz que el favicon de s.ai lab se exporte al
 * poner la app al inicio de la pantalla».
 *
 * Dos iconos con oficio distinto: `any` es el isotipo con sus esquinas
 * redondeadas, tal cual viene del sistema de diseño; `maskable` es el mismo
 * sobre su propio fondo, cuadrado hasta el borde, porque Android le pone su
 * máscara (círculo, cuadrado suave, gota) y con esquinas transparentes se
 * verían negras. iOS no lee esto: usa `apple-touch-icon.png`, en `layout.tsx`.
 *
 * Arranca en `/app`, no en la portada: quien lo pone en su pantalla ya tiene
 * cuenta, y la portada es para quien todavía no.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "s.ai lab",
    short_name: "s.ai lab",
    description: "Herramienta de repaso de Farmacología: casos clínicos, reactivos y un tutor con fuente.",
    lang: "es-MX",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    background_color: "#F4F3EF",
    theme_color: "#0C0C0B",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
