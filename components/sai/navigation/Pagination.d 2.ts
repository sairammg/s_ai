/** Paginación para secuencias con orden. En listas largas de contenido se usa carga progresiva, no páginas. */
export interface PaginationProps {
  page?: number;
  total?: number;
  onChange?: (p: number) => void;
  style?: React.CSSProperties;
}
export declare function Pagination(props: PaginationProps): JSX.Element;
