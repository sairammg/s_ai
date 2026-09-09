import type { Metadata, Viewport } from "next";
import "./estilos/global.css";

export const metadata: Metadata = {
  title: "s_ai · Farmacología",
  description:
    "Herramienta de repaso de Farmacología: diagnóstico, casos clínicos, reactivos y un tutor con fuente, para el parcial o para el ENARM.",
  /* EL FAVICON Y EL ICONO EN LA PANTALLA DE INICIO. Al declarar `icons` a
     mano Next deja de enlazar `app/icon.png` solo, así que aquí va todo
     explícito: `favicon.ico` (lo que el navegador pide por defecto en la
     raíz del dominio, sailab.com.mx incluido), el SVG del símbolo para
     pantallas nítidas y el PNG de respaldo. iOS no lee el manifiesto: pide
     su propio `apple-touch-icon` de 180 px, cuadrado hasta el borde porque
     él redondea, y el nombre bajo el icono sale de `appleWebApp.title`.
     Android lee `app/manifest.ts`. */
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-192.png", type: "image/png", sizes: "192x192" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    title: "s.ai lab",
    statusBarStyle: "default",
  },
};

/* El color de la barra del sistema al abrirla desde la pantalla de inicio:
   el marco de día y la noche de noche, los mismos tokens de `color.css`. */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4F3EF" },
    { media: "(prefers-color-scheme: dark)", color: "#0C0C0B" },
  ],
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
        {/*
          LAS DOS CARAS QUE SIEMPRE SE USAN, PEDIDAS DE ENTRADA.

          Las fuentes viven en un `@font-face` dentro de una hoja importada, así
          que el navegador no sabe que las necesita hasta que ha bajado y
          analizado el CSS entero — y solo entonces empieza a bajarlas. Con
          `font-display: swap` eso significa un parpadeo de la fuente del
          sistema en cada carga fría, justo en el titular, que es lo primero
          que se mira.

          Se precargan LAS TRES, y hubo que medirlo para saberlo. Mi primera
          versión precargaba solo Regular y Medium, con el argumento de que
          Light «solo aparece en cifras que están más abajo». Es falso: Light
          es el peso de `dato`, y el dato más visible de la app es la cuenta
          regresiva del panel, que está arriba del todo.

          Medido en el navegador con las dos precargadas: Regular llegó en
          197 ms, Medium en 202, y Light en 3 888. Casi cuatro segundos con la
          cifra del parcial pintada en la fuente del sistema.

          `crossOrigin` es obligatorio aunque el origen sea el mismo: sin él el
          navegador descarta la precarga y vuelve a pedir el archivo, con lo
          que se baja dos veces.
        */}
        <link
          rel="preload"
          href="/assets/fonts/SuisseIntl-Regular.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/assets/fonts/SuisseIntl-Medium.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/assets/fonts/SuisseIntl-Light.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <script dangerouslySetInnerHTML={{ __html: APLICAR_MODO }} />
      </head>
      {/* Los estilos en línea salieron: todo pasa por los tokens v3.6. */}
      <body>{children}</body>
    </html>
  );
}
