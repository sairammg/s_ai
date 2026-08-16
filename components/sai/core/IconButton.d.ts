/** Botón de icono, siempre circular. 56 con glifo de 26 · 40 con glifo de 20 · 38 en encabezado. */
export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  name: 'nivel' | 'matraz' | 'pipeta' | 'jeringa' | 'balanza' | 'cinetica' | 'vidaMedia'
      | 'diagnostico' | 'correcto' | 'revisar' | 'progreso' | 'reporte' | 'flecha';
  size?: 56 | 44 | 40 | 38 | 34;
  variant?: 'primaria' | 'secundaria' | 'relleno';
  /** Obligatoria: el botón de icono nunca lleva texto visible. */
  label: string;
}
export declare function IconButton(props: IconButtonProps): JSX.Element;
