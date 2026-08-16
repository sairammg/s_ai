import React from 'react';

// Trece glifos propios. Trazo 1.35 en caja de 24, remates y uniones redondos, sin relleno.
// Espejo exacto de assets/icons/sai-iconos-v3.svg — mantener los dos en sync.
// No hay librería externa y no se introduce ninguna: un glifo que falte se dibuja y se suma.
export const ICONOS = {
  nivel: '<circle cx="12" cy="12" r="9"/><path d="M3.5 10.6c3 2.4 14 2.4 17 0"/>',
  matraz: '<path d="M9.5 3h5M10.5 3v6.4L6 17.6A2.5 2.5 0 0 0 8.1 21.4h7.8a2.5 2.5 0 0 0 2.1-3.8L13.5 9.4V3"/>',
  pipeta: '<path d="M12 3.2c-2.1 0-3.6 1.5-3.6 3.3 0 1.7 1.3 2.4 1.3 3.4v.3h4.6v-.3c0-1 1.3-1.7 1.3-3.4 0-1.8-1.5-3.3-3.6-3.3Z"/><path d="M10.5 10.2v6.3L12 20.9l1.5-4.4v-6.3"/>',
  jeringa: '<path d="M3.2 9.6v4.8M3.2 12h3.2"/><rect x="6.4" y="8.8" width="10" height="6.4" rx="1.4"/><path d="M16.4 12h4.4"/><path d="M12.4 8.8v2.2"/>',
  balanza: '<path d="M12 4.2v15.4M8.4 19.6h7.2M4.6 8h14.8M12 8V5.6"/><path d="M4.6 8 2.2 13.1a2.6 2.6 0 0 0 4.8 0Z"/><path d="M19.4 8 17 13.1a2.6 2.6 0 0 0 4.8 0Z"/>',
  cinetica: '<path d="M4 19.5V4.5M4 19.5h15.5"/><path d="M4.5 15.5c3.4 0 5-8.6 8.8-8.6 2.9 0 4.4 3.3 6.7 3.3"/>',
  vidaMedia: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.4V12l3 1.9"/>',
  diagnostico: '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="3.6"/>',
  correcto: '<path d="M20 6.8 9.5 17.2 4 11.8"/>',
  revisar: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.6v5M12 16.1v.2"/>',
  progreso: '<path d="M4.5 12h3.8l2.4-6 3 12 2.4-6h3.4"/>',
  reporte: '<rect x="4.2" y="4.2" width="15.6" height="15.6" rx="4.4"/><path d="M8.6 9.8h6.8M8.6 13.2h6.8M8.6 16.6h3.8"/>',
  flecha: '<path d="M5 12h13M12.5 6l6 6-6 6"/>'
};

export function Icon({ name, size = 23, strokeWidth = 1.35, color = 'currentColor', circle = false, circleSize = 58, label, style, ...rest }) {
  const glifo = (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke={color}
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      role={label ? 'img' : 'presentation'} aria-hidden={label ? undefined : true} aria-label={label}
      style={{ display: 'block', flexShrink: 0, ...(circle ? null : style) }}
      dangerouslySetInnerHTML={{ __html: (label ? `<title>${label}</title>` : '') + (ICONOS[name] || '') }}
      {...(circle ? null : rest)} />
  );
  if (!circle) return glifo;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      width: circleSize, height: circleSize, borderRadius: '50%',
      background: 'var(--sai-color-relleno)', flexShrink: 0, ...style
    }} {...rest}>{glifo}</span>
  );
}
