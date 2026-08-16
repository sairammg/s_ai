import type { Metadata } from "next";
import "./estilos/global.css";

export const metadata: Metadata = {
  title: "s_ai · Farmacología",
  description:
    "Diagnóstico, práctica con casos clínicos y mapa de estudio con IA para Farmacología.",
};

/**
 * El modo se aplica antes del primer pintado. Si esperara a React, quien usa
 * nocturno vería un destello blanco en cada carga — que a las once de la noche,
 * estudiando, es justo lo que no quieres.
 */
const APLICAR_MODO = `try{
  var m = localStorage.getItem("sai-modo");
  if (!m) m = matchMedia("(prefers-color-scheme: dark)").matches ? "nocturno" : "claro";
  if (m === "nocturno") document.documentElement.setAttribute("data-modo", "nocturno");
}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: APLICAR_MODO }} />
      </head>
      {/* Los estilos en línea salieron: todo pasa por los tokens v3.6. */}
      <body>{children}</body>
    </html>
  );
}
