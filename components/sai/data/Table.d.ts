/**
 * Tabla. Texto a la izquierda, números a la derecha alineados en el punto decimal, estado al final.
 * @startingPoint section="Datos" subtitle="Tabla, progreso y confianza" viewport="700x300"
 */
export interface TableColumn { key: string; label: string; align?: 'left' | 'right'; width?: string }
export interface TableProps {
  columns?: TableColumn[];
  rows?: Array<Record<string, any> & { id?: string | number }>;
  /** La columna ordenada va en tinta con su flecha; solo una ordena a la vez. */
  sortKey?: string;
  /** 18px verticales por fila en escritorio, 14 en compacto. */
  dense?: boolean;
  selectable?: boolean;
  selected?: Array<string | number>;
  onSelect?: (id: string | number) => void;
  style?: React.CSSProperties;
}
export declare function Table(props: TableProps): JSX.Element;
