import type { Config } from "tailwindcss";

/**
 * La escala de Tailwind se reemplaza por la de s.ai v3.6.
 * Nada de `bg-slate-800` ni `p-4`: solo existen los tokens del sistema,
 * así que es imposible escribir un color o un espacio fuera de la marca.
 */
export default {
  darkMode: ["class", '[data-modo="nocturno"]'],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    // `colors` reemplaza la paleta entera de Tailwind, no la extiende.
    colors: {
      transparent: "transparent",
      current: "currentColor",
      tinta: "var(--sai-color-tinta)",
      papel: "var(--sai-color-papel)",
      superficie: "var(--sai-color-superficie)",
      "superficie-alta": "var(--sai-color-superficie-alta)",
      relleno: "var(--sai-color-relleno)",
      borde: "var(--sai-color-borde)",
      apagado: "var(--sai-color-apagado)",
      "apagado-claro": "var(--sai-color-apagado-claro)",
      "texto-medio": "var(--sai-color-texto-medio)",
      filo: "var(--sai-color-filo)",
      "filo-fila": "var(--sai-color-filo-fila)",
      azul: {
        50: "var(--sai-color-azul-050)", 100: "var(--sai-color-azul-100)",
        300: "var(--sai-color-azul-300)", 600: "var(--sai-color-azul-600)",
        900: "var(--sai-color-azul-900)",
      },
      menta: {
        50: "var(--sai-color-menta-050)", 100: "var(--sai-color-menta-100)",
        300: "var(--sai-color-menta-300)", 600: "var(--sai-color-menta-600)",
        900: "var(--sai-color-menta-900)",
      },
      lavanda: {
        50: "var(--sai-color-lavanda-050)", 100: "var(--sai-color-lavanda-100)",
        300: "var(--sai-color-lavanda-300)", 600: "var(--sai-color-lavanda-600)",
        900: "var(--sai-color-lavanda-900)",
      },
      terracota: {
        50: "var(--sai-color-terracota-050)", 100: "var(--sai-color-terracota-100)",
        fondo: "var(--sai-color-terracota-fondo)", 300: "var(--sai-color-terracota-300)",
        600: "var(--sai-color-terracota-600)", 900: "var(--sai-color-terracota-900)",
        tinta: "var(--sai-color-terracota-tinta)",
      },
    },
    spacing: {
      0: "0px",
      1: "var(--sai-espacio-1)", 2: "var(--sai-espacio-2)",
      3: "var(--sai-espacio-3)", 4: "var(--sai-espacio-4)",
      5: "var(--sai-espacio-5)", 6: "var(--sai-espacio-6)",
      7: "var(--sai-espacio-7)", 8: "var(--sai-espacio-8)",
      9: "var(--sai-espacio-9)", 10: "var(--sai-espacio-10)",
      tactil: "var(--sai-espacio-tactil)",
    },
    borderRadius: {
      none: "0", xs: "var(--sai-radio-xs)", fila: "var(--sai-radio-fila)",
      lista: "var(--sai-radio-campo-lista)", tile: "var(--sai-radio-tile)",
      card: "var(--sai-radio-card)", campo: "var(--sai-radio-campo)",
      pildora: "var(--sai-radio-pildora)",
    },
    boxShadow: {
      none: "none",
      1: "var(--sai-sombra-1)", 2: "var(--sai-sombra-2)",
      3: "var(--sai-sombra-3)", 4: "var(--sai-sombra-4)",
      foco: "var(--sai-sombra-foco)",
    },
    fontFamily: {
      sans: "var(--sai-tipo-familia)",
      mono: "var(--sai-tipo-familia-mono)",
    },
    fontSize: {
      eyebrow: ["var(--sai-tipo-eyebrow)", { lineHeight: "var(--sai-tipo-eyebrow-interlinea)" }],
      "cuerpo-s": ["var(--sai-tipo-cuerpo-s)", { lineHeight: "var(--sai-tipo-cuerpo-s-interlinea)" }],
      cuerpo: ["var(--sai-tipo-cuerpo)", { lineHeight: "var(--sai-tipo-cuerpo-interlinea)" }],
      "cuerpo-l": ["var(--sai-tipo-cuerpo-l)", { lineHeight: "var(--sai-tipo-cuerpo-l-interlinea)" }],
      titulo: ["var(--sai-tipo-titulo)", { lineHeight: "var(--sai-tipo-titulo-interlinea)", letterSpacing: "var(--sai-tipo-interletra-titulo)" }],
      dato: ["var(--sai-tipo-dato)", { lineHeight: "var(--sai-tipo-dato-interlinea)", letterSpacing: "var(--sai-tipo-interletra-dato)" }],
      "display-m": ["var(--sai-tipo-display-m)", { lineHeight: "var(--sai-tipo-display-m-interlinea)", letterSpacing: "var(--sai-tipo-interletra-display-m)" }],
      "display-l": ["var(--sai-tipo-display-l)", { lineHeight: "var(--sai-tipo-display-l-interlinea)", letterSpacing: "var(--sai-tipo-interletra-display-l)" }],
      "display-xl": ["var(--sai-tipo-display-xl)", { lineHeight: "var(--sai-tipo-display-xl-interlinea)", letterSpacing: "var(--sai-tipo-interletra-display)" }],
    },
    fontWeight: {
      dato: "var(--sai-tipo-peso-dato)",
      cuerpo: "var(--sai-tipo-peso-cuerpo)",
      display: "var(--sai-tipo-peso-display)",
      titulo: "var(--sai-tipo-peso-titulo)",
    },
    transitionTimingFunction: { sai: "var(--sai-curva)" },
    transitionDuration: {
      presion: "var(--sai-tiempo-presion)", hover: "var(--sai-tiempo-hover)",
      entrada: "var(--sai-tiempo-entrada)", profundidad: "var(--sai-tiempo-profundidad)",
    },
    extend: {
      maxWidth: { medida: "var(--sai-tipo-medida)", columna: "var(--sai-espacio-columna)" },
      borderWidth: { DEFAULT: "1px" },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
