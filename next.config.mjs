/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    // La app (tu prototipo de alta fidelidad) se sirve desde /public/app.html en /app
    return [{ source: "/app", destination: "/app.html" }];
  },
};
export default nextConfig;
