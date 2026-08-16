/**
 * La biblioteca de luz: once atmósferas con nombre. Se posiciona absoluta dentro de un
 * contenedor con overflow hidden y va SIEMPRE detrás del contenido. Decorativa: aria-hidden y sin texto encima.
 */
export interface AtmosphereProps {
  name?: 'aurora' | 'pulse' | 'neuron' | 'clinical' | 'diffusion' | 'mist' | 'signal' | 'cell' | 'oxygen' | 'flow' | 'dusk';
  /** full = pantalla, desenfoque 140–240px · card = arte de tarjeta, desenfoque 42–56px */
  scale?: 'full' | 'card';
  /** Opacidad global del conjunto. */
  intensity?: number;
  /** Multiplica el desenfoque de `scale="card"`. En un lienzo de campaña de 1080 va en ~3.6:
   *  el arte se calcula para una tarjeta de ~300px y a mayor lienzo el degradado se ve con filo. */
  blurScale?: number;
  style?: React.CSSProperties;
}
export declare function Atmosphere(props: AtmosphereProps): JSX.Element;
