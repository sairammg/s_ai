/** De dónde salió el número: superíndice azul y nota al pie del bloque. */
export interface SourceCiteProps {
  n?: number;
  /** La referencia completa: «FEUM 12.ª edición · Monografía de alcohol etílico · pág. 214». */
  source?: string;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare function SourceCite(props: SourceCiteProps): JSX.Element;
