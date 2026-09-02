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
      "apagado-claro": "var(--sai-color-apagado)",
      "texto-medio": "var(--sai-color-texto-medio)",
      filo: "var(--sai-color-filo)",
      "filo-fila": "var(--sai-color-filo-fila)",
      /* ── EL VOCABULARIO BUENO ───────────────────────────────────────────
         Las cinco familias por su OFICIO, que es como se llaman en la capa de
         tokens desde la Fase 1. `bg-senal-600` dice para qué sirve;
         `bg-azul-600` solo decía de qué color era. */
      senal:      { 50: "var(--sai-color-senal-050)",      600: "var(--sai-color-senal-600)",      900: "var(--sai-color-senal-900)" },
      verificado: { 50: "var(--sai-color-verificado-050)", 600: "var(--sai-color-verificado-600)", 900: "var(--sai-color-verificado-900)" },
      inferido:   { 50: "var(--sai-color-inferido-050)",   600: "var(--sai-color-inferido-600)",   900: "var(--sai-color-inferido-900)" },
      atencion:   { 50: "var(--sai-color-atencion-050)",   600: "var(--sai-color-atencion-600)",   900: "var(--sai-color-atencion-900)" },
      accion:     { 50: "var(--sai-color-accion-050)",     600: "var(--sai-color-accion-600)",     900: "var(--sai-color-accion-900)",
                    relleno: "var(--sai-color-accion-relleno)", texto: "var(--sai-color-accion-texto)" },

      /* ── LO QUE QUEDA DE v3.6, Y HASTA CUÁNDO ───────────────────────────
         Estas cuatro familias con nombre de color son las últimas del
         vocabulario viejo. Sus VALORES ya apuntan a los tokens nuevos, así que
         no hay dos verdades: lo que queda es el nombre.

         Siguen vivas porque las usan 23 clases de `components/ui/`, que es el
         sistema anterior y solo lo monta la pantalla de entrada — fuera del
         alcance de este rediseño. El `CLAUDE.md` ya dice que esa carpeta se
         elimina cuando el login se migre al sistema de diseño; estas cuatro se
         van con ella.

         NO LAS USES EN CÓDIGO NUEVO. Para eso están las cinco de arriba. */
      azul: {
        50: "var(--sai-color-senal-050)", 100: "var(--sai-color-senal-600)",
        300: "var(--sai-color-senal-600)", 600: "var(--sai-color-senal-600)",
        900: "var(--sai-color-senal-900)",
      },
      menta: {
        50: "var(--sai-color-verificado-050)", 100: "var(--sai-color-verificado-050)",
        300: "var(--sai-color-verificado-600)", 600: "var(--sai-color-verificado-600)",
        900: "var(--sai-color-verificado-900)",
      },
      lavanda: {
        50: "var(--sai-color-inferido-050)", 100: "var(--sai-color-inferido-050)",
        300: "var(--sai-color-inferido-600)", 600: "var(--sai-color-inferido-600)",
        900: "var(--sai-color-inferido-900)",
      },
      terracota: {
        50: "var(--sai-color-atencion-050)", 100: "var(--sai-color-atencion-050)",
        fondo: "var(--sai-color-atencion-050)",
        600: "var(--sai-color-atencion-600)", 900: "var(--sai-color-atencion-900)",
        tinta: "var(--sai-color-atencion-900)",
      },
    },
    spacing: {
      0: "0px",
      1: "var(--sai-esp-4)", 2: "var(--sai-esp-8)",
      3: "var(--sai-esp-12)", 4: "var(--sai-esp-24)",
      5: "var(--sai-esp-32)", 6: "var(--sai-esp-48)",
      7: "var(--sai-esp-48)", 8: "var(--sai-esp-64)",
      9: "var(--sai-esp-96)", 10: "var(--sai-esp-96)",
      tactil: "var(--sai-tactil)",
    },
    borderRadius: {
      none: "0", xs: "var(--sai-radio-campo)", fila: "var(--sai-radio-tile)",
      lista: "var(--sai-radio-tile)", tile: "var(--sai-radio-tile)",
      card: "var(--sai-radio-card)", campo: "var(--sai-radio-campo)",
      pildora: "var(--sai-radio-pildora)",
    },
    boxShadow: {
      none: "none",
      1: "var(--sai-sombra-1)", 2: "var(--sai-sombra-2)",
      3: "var(--sai-sombra-3)", 4: "var(--sai-sombra-3)",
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
      "display-xl": ["var(--sai-tipo-display-l)", { lineHeight: "var(--sai-tipo-display-xl-interlinea)", letterSpacing: "var(--sai-tipo-interletra-display)" }],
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
      maxWidth: { medida: "var(--sai-tipo-medida)", columna: "var(--sai-ancho-contenido)" },
      borderWidth: { DEFAULT: "1px" },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
