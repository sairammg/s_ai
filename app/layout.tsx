import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "s_ai · Farmacología",
  description: "Diagnóstico, práctica con casos clínicos y mapa de estudio con IA para Farmacología.",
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
