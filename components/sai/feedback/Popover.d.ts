/** Contenido secundario anclado a lo que lo abrió. Si exige una decisión, es modal. */
export interface PopoverProps {
  title?: string;
  action?: string;
  onAction?: () => void;
  width?: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}
export declare function Popover(props: PopoverProps): JSX.Element;
