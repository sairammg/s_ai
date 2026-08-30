/**
 * Fechas y metas: cuánto falta para el parcial, cómo se cuenta la racha, y el
 * recordatorio para el calendario del teléfono.
 *
 * Aquí no se guarda nada de progreso. Los días practicados salen de
 * `leerDias()` en `progreso.ts`, que los trae de la cuenta. Este módulo son
 * funciones puras más la meta diaria, que sí es preferencia del dispositivo.
 */

/** El parcial. Está en CLAUDE.md como fecha dura del negocio. */
export const FECHA_PARCIAL = "2026-09-11";

/**
 * A qué hora empieza el parcial, en hora local.
 *
 * ⬇️ CÁMBIALO SI EL EXAMEN NO ES A LAS SIETE. La cuenta de horas lo usa, y una
 * hora equivocada aquí le miente al alumno en la única cifra que va a mirar
 * cada vez que abre la app.
 */
export const HORA_PARCIAL = 7;

/** Cuántos reactivos al día. Se puede cambiar desde Cuenta. */
export const META_POR_DEFECTO = 10;

const CLAVE_META = "sai-meta-diaria";
const CLAVE_HORA = "sai-hora-recordatorio";

/** A qué hora suena el recordatorio, si no se ha elegido otra. */
export const HORA_POR_DEFECTO = 20;

/** Clave `YYYY-MM-DD` en hora local, que es la que el alumno vive. */
export type Actividad = Record<string, { intentos: number; aciertos: number }>;

export function claveDia(f = new Date()): string {
  const mm = String(f.getMonth() + 1).padStart(2, "0");
  const dd = String(f.getDate()).padStart(2, "0");
  return `${f.getFullYear()}-${mm}-${dd}`;
}

function fechaDesde(clave: string): Date {
  const [a, m, d] = clave.split("-").map(Number);
  return new Date(a, m - 1, d);
}

/** Días entre hoy y el parcial. Negativo si ya pasó. */
export function diasParaParcial(hoy = new Date()): number {
  const parcial = fechaDesde(FECHA_PARCIAL);
  const cero = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return Math.round((parcial.getTime() - cero.getTime()) / 86400000);
}

/**
 * Días seguidos practicando, contando hacia atrás.
 *
 * Si hoy todavía no practica, la racha no se rompe: se cuenta desde ayer. Una
 * racha que se cae a las 00:01 castiga por no haber madrugado, no por no
 * estudiar.
 */
export function racha(actividad: Actividad, hoy = new Date()): number {
  let n = 0;
  const cursor = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  if (!actividad[claveDia(cursor)]) cursor.setDate(cursor.getDate() - 1);
  while (actividad[claveDia(cursor)]) {
    n++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return n;
}

export function leerMeta(): number {
  if (typeof window === "undefined") return META_POR_DEFECTO;
  const n = Number(localStorage.getItem(CLAVE_META));
  return Number.isFinite(n) && n > 0 ? n : META_POR_DEFECTO;
}

export function guardarMeta(n: number) {
  try {
    localStorage.setItem(CLAVE_META, String(Math.max(1, Math.round(n))));
  } catch {}
}

/** La hora elegida para el recordatorio. Preferencia del dispositivo, como la meta. */
export function leerHora(): number {
  if (typeof window === "undefined") return HORA_POR_DEFECTO;
  const n = Number(localStorage.getItem(CLAVE_HORA));
  return Number.isInteger(n) && n >= 6 && n <= 23 ? n : HORA_POR_DEFECTO;
}

export function guardarHora(h: number) {
  try {
    localStorage.setItem(CLAVE_HORA, String(Math.min(23, Math.max(6, Math.round(h)))));
  } catch {}
}

/** Las semanas del mes, con domingo primero, para pintar el calendario. */
export function semanasDelMes(ancla: Date): (string | null)[][] {
  const primero = new Date(ancla.getFullYear(), ancla.getMonth(), 1);
  const ultimo = new Date(ancla.getFullYear(), ancla.getMonth() + 1, 0);
  const celdas: (string | null)[] = Array(primero.getDay()).fill(null);
  for (let d = 1; d <= ultimo.getDate(); d++) {
    celdas.push(claveDia(new Date(ancla.getFullYear(), ancla.getMonth(), d)));
  }
  while (celdas.length % 7) celdas.push(null);
  const semanas: (string | null)[][] = [];
  for (let i = 0; i < celdas.length; i += 7) semanas.push(celdas.slice(i, i + 7));
  return semanas;
}

/**
 * Un archivo .ics con un recordatorio diario hasta el día del parcial.
 *
 * Se eligió calendario y no notificaciones del navegador a propósito: una
 * notificación web solo llega si el navegador está abierto, y en un celular no
 * llega casi nunca. El .ics entra al calendario del teléfono y suena aunque la
 * app esté cerrada.
 */
export function recordatorioICS(hora: number, minuto = 0): string {
  const parcial = fechaDesde(FECHA_PARCIAL);
  const hasta = `${FECHA_PARCIAL.replace(/-/g, "")}T235900Z`;
  const inicio = new Date();
  inicio.setDate(inicio.getDate() + (inicio.getHours() >= hora ? 1 : 0));
  const y = inicio.getFullYear();
  const m = String(inicio.getMonth() + 1).padStart(2, "0");
  const d = String(inicio.getDate()).padStart(2, "0");
  const hh = String(hora).padStart(2, "0");
  const mm = String(minuto).padStart(2, "0");
  const dias = Math.max(0, diasParaParcial());

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//s.ai lab//Farmacología//ES",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:sai-estudio-${y}${m}${d}@sailab.com.mx`,
    `DTSTART;TZID=America/Monterrey:${y}${m}${d}T${hh}${mm}00`,
    `DTEND;TZID=America/Monterrey:${y}${m}${d}T${hh}${mm}00`,
    `RRULE:FREQ=DAILY;UNTIL=${hasta}`,
    "SUMMARY:Practicar Farmacología · s.ai",
    `DESCRIPTION:Tu sesión de hoy. Faltan ${dias} días para el parcial del 11 de septiembre.`,
    "BEGIN:VALARM",
    "TRIGGER:-PT10M",
    "ACTION:DISPLAY",
    "DESCRIPTION:Practicar Farmacología",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

/**
 * El nombre del mes en español. Se capitaliza solo la primera letra: dejarlo a
 * `text-transform: capitalize` daba «Agosto De 2026», con la preposición en
 * mayúscula.
 */
export function nombreMes(f: Date): string {
  const t = f.toLocaleDateString("es-MX", { month: "long", year: "numeric" });
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Lo que falta, partido. `pasado` cuando el examen ya empezó. */
export type Restante = {
  dias: number;
  horas: number;
  minutos: number;
  /**
   * Las horas COMPLETAS que faltan, sin partirlas en días.
   *
   * No es `dias * 24 + horas` calculado en la pantalla: es el mismo minutaje
   * dividido de otra forma. Que salga de aquí y no de cada sitio que lo pinta
   * es la diferencia entre un número y cuatro números que empiezan iguales.
   */
  horasTotales: number;
  pasado: boolean;
};

/**
 * Cuánto falta para el parcial, hasta el minuto.
 *
 * Se calcula sobre el instante exacto y no restando días de calendario, que es
 * lo que hace `diasParaParcial`: a las once de la noche del día 10, «1 día» es
 * verdad de calendario y mentira de reloj — faltan ocho horas. La cifra que el
 * alumno mira antes de dormirse tiene que ser la del reloj.
 */
export function restanteParaParcial(ahora = new Date()): Restante {
  const parcial = fechaDesde(FECHA_PARCIAL);
  parcial.setHours(HORA_PARCIAL, 0, 0, 0);

  let ms = parcial.getTime() - ahora.getTime();
  if (ms <= 0) return { dias: 0, horas: 0, minutos: 0, horasTotales: 0, pasado: true };

  const min = Math.floor(ms / 60000);
  return {
    dias: Math.floor(min / 1440),
    horas: Math.floor((min % 1440) / 60),
    minutos: min % 60,
    horasTotales: Math.floor(min / 60),
    pasado: false,
  };
}

/**
 * LA CUENTA, EN HORAS.
 *
 * Sairam la pidió así y el motivo se ve solo al leerla: «12 días» es una cifra
 * que no obliga a nada —cabe otro fin de semana dentro— y «300 h» es la misma
 * verdad contada de una forma que no deja sitio para eso. El número no cambia;
 * cambia lo que se siente al verlo, que es justo para lo que sirve una cuenta
 * regresiva a doce días de un parcial.
 *
 * Los MINUTOS se quedan, y no son adorno: sin ellos la cifra se movería una vez
 * por hora y un contador que no se mueve se lee como un contador roto. Son la
 * prueba de que está vivo.
 *
 * Devuelve los dos tramos por separado porque la barra de arriba esconde el
 * fino en el teléfono y la columna no. Una sola función para las dos pantallas:
 * dos plantillas parecidas escritas aparte se desincronizan en cuanto alguien
 * toca una, y este número ya se pinta en dos sitios a la vez.
 */
export function tramosDeCuenta(r: Restante | null): { fuerte: string; fino: string } {
  return { fuerte: `${r?.horasTotales ?? 0} h`, fino: `${r?.minutos ?? 0} min` };
}
