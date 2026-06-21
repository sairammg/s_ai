import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "s_ai · Farmacología",
  description: "Por la que escribe el examen. Diagnóstico, práctica y mapa de estudio con IA.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body style={{ margin: 0, background: "#0a0709", color: "#fff", fontFamily: "-apple-system, system-ui, sans-serif" }}>
        {children}
      </body>
    </html>
  );
}
