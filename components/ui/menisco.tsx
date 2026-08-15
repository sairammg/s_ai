/**
 * El isotipo de s.ai en sus seis niveles de llenado. No es decoración:
 * el llenado indica estado o dominio, y es el mismo gesto en toda la marca.
 */
const TRAZOS: Record<number, string | null> = {
  0: null,
  25: "M6.66 27.7C14.13 31.10 17.87 31.00 20 29.60C23.20 28.10 28.00 29.10 33.34 27.70A15.4 15.4 0 0 1 6.66 27.7Z",
  50: "M4.6 20C13.22 23.40 17.54 23.30 20 21.90C23.70 20.40 29.24 21.40 35.4 20A15.4 15.4 0 1 1 4.6 20Z",
  65: "M5.30 15.4C13.53 18.80 17.65 18.70 20 17.30C23.53 15.80 28.82 16.80 34.70 15.4A15.4 15.4 0 1 1 5.30 15.4Z",
  75: "M6.66 12.3C14.13 15.70 17.87 15.60 20 14.20C23.20 12.70 28.00 13.70 33.34 12.3A15.4 15.4 0 1 1 6.66 12.3Z",
  100: "M14.81 5.5C17.72 7.10 19.17 7.00 20 6.40C21.25 5.70 23.11 6.20 25.19 5.5A15.4 15.4 0 1 1 14.81 5.5Z",
};

export const NIVELES = [0, 25, 50, 65, 75, 100] as const;

/** Redondea un porcentaje al nivel de llenado más cercano. */
export function nivelDesde(pct: number | null | undefined) {
  if (pct == null) return 0;
  return NIVELES.reduce((a, b) => (Math.abs(b - pct) < Math.abs(a - pct) ? b : a));
}

export function Menisco({
  nivel = 0,
  className,
}: {
  nivel?: (typeof NIVELES)[number];
  className?: string;
}) {
  const d = TRAZOS[nivel];
  return (
    <svg viewBox="3.80 3.80 32.40 32.40" fill="none" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="15.4" stroke="currentColor" strokeWidth="1.6" />
      {d && <path d={d} fill="currentColor" />}
    </svg>
  );
}
