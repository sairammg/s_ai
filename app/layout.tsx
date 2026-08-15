import type { Metadata } from "next";
import "./estilos/global.css";

export const metadata: Metadata = {
  title: "s_ai · Farmacología",
  description:
    "Diagnóstico, práctica con casos clínicos y mapa de estudio con IA para Farmacología.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" suppressHydrationWarning>
      {/* Los estilos en línea salieron: todo pasa por los tokens v3.6. */}
      <body>{children}</body>
    </html>
  );
}
