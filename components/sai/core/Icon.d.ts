/**
 * Los trece glifos del sistema. Tamaños: 26 en botón de 56 · 23 en círculo neutro ·
 * 20 en botón de 40 y navegación · 18 inline en botón, campo y estado.
 */
export interface IconProps {
  name: 'nivel' | 'matraz' | 'pipeta' | 'jeringa' | 'balanza' | 'cinetica' | 'vidaMedia'
      | 'diagnostico' | 'correcto' | 'revisar' | 'progreso' | 'reporte' | 'flecha';
  size?: number;
  /** 1.35 salvo que el contexto pida otro. */
  strokeWidth?: number;
  /** El icono de estado toma el color de su orilla, no el del texto. */
  color?: string;
  /** Envuelve el glifo en el círculo neutro de 58–60. */
  circle?: boolean;
  circleSize?: number;
  /** Etiqueta para lector de pantalla. Sin ella el glifo va oculto (decorativo). */
  label?: string;
  style?: React.CSSProperties;
}
export declare function Icon(props: IconProps): JSX.Element;
export declare const ICONOS: Record<string, string>;
