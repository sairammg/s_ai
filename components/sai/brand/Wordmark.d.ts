/** El lockup «s.ai lab». Siempre en minúsculas, siempre monocromo, nunca sobre atmósfera. */
export interface WordmarkProps {
  /** Font-size en px; toda la geometría deriva de él. Mínimo 14. */
  size?: number;
  level?: 0 | 25 | 50 | 65 | 75 | 100;
  style?: React.CSSProperties;
}
export declare function Wordmark(props: WordmarkProps): JSX.Element;
