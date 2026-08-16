/** @type {import('next').NextConfig} */
const nextConfig = {
  // Empaqueta solo lo necesario para correr: la imagen pasa de ~1 GB a ~200 MB.
  output: "standalone",
  async rewrites() {
    // /app lo sirve ahora la app de React (app/app/page.tsx).
    // La versión de HTML a mano queda servida en /app-clasico: es la que se
    // vendió hasta hoy y el camino de vuelta si algo sale mal en producción.
    // Para revertir: cambiar el source de vuelta a "/app".
    return [{ source: "/app-clasico", destination: "/app.html" }];
  },
};
export default nextConfig;
