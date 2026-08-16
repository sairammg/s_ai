/** Búsqueda: recuadro 28, filtra mientras escribes, sin botón de buscar. */
export interface SearchFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'style'> {
  /** El conteo dentro del campo: «7 resultados». Cifras tabulares para que no baile. */
  count?: string;
  height?: number;
  style?: React.CSSProperties;
}
export declare function SearchField(props: SearchFieldProps): JSX.Element;
