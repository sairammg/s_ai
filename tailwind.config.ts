import type { Config } from 'tailwindcss'

/* Mismo criterio que ya tenías: Tailwind NO define paleta propia,
   solo apunta a los tokens. Si un color no está aquí, no existe. */
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      lienzo: 'var(--sai-lienzo)',
      marco: 'var(--sai-marco)',
      crema: 'var(--sai-crema)',
      'crema-honda': 'var(--sai-crema-honda)',
      noche: 'var(--sai-noche)',
      'noche-2': 'var(--sai-noche-2)',
      'noche-3': 'var(--sai-noche-3)',
      tinta: 'var(--sai-tinta)',
      'tinta-2': 'var(--sai-tinta-2)',
      'tinta-3': 'var(--sai-tinta-3)',
      'sobre-noche': 'var(--sai-sobre-noche)',
      'sobre-malla': 'var(--sai-sobre-malla)',
      filete: 'var(--sai-filete)',
      'filete-fuerte': 'var(--sai-filete-fuerte)',
      sol: 'var(--sai-sol)',
      cielo: 'var(--sai-cielo)',
      pasto: 'var(--sai-pasto)',
      ambar: 'var(--sai-ambar)',
      rosa: 'var(--sai-rosa)',
      pizarra: 'var(--sai-pizarra)',
      oliva: 'var(--sai-oliva)',
      exito: 'var(--sai-exito)',
      aviso: 'var(--sai-aviso)',
      error: 'var(--sai-error)',
    },
    fontFamily: { sans: 'var(--sai-fuente)', mono: 'var(--sai-mono)' },
    fontWeight: {
      fino: 'var(--sai-peso-fino)',
      ligero: 'var(--sai-peso-ligero)',
      normal: 'var(--sai-peso-normal)',
    },
    borderRadius: {
      sm: 'var(--sai-r-sm)', md: 'var(--sai-r-md)', lg: 'var(--sai-r-lg)',
      xl: 'var(--sai-r-xl)', full: 'var(--sai-r-pastilla)',
    },
    boxShadow: {
      1: 'var(--sai-sombra-1)', 2: 'var(--sai-sombra-2)',
      3: 'var(--sai-sombra-3)', modal: 'var(--sai-sombra-modal)',
    },
    extend: {
      backgroundImage: {
        esfera: 'var(--sai-esfera)',
        'malla-clara': 'var(--sai-malla-clara)',
        'malla-honda': 'var(--sai-malla-honda)',
      },
      transitionTimingFunction: { sai: 'var(--sai-curva)' },
    },
  },
  plugins: [],
}
export default config
