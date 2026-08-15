/** @type {import('next').NextConfig} */
const nextConfig = {
  // Empaqueta solo lo necesario para correr: la imagen pasa de ~1 GB a ~200 MB.
  output: "standalone",
  async rewrites() {
    // La app se sirve desde /public/app.html en /app
    return [{ source: "/app", destination: "/app.html" }];
  },
};
export default nextConfig;
