/**
 * ══════════════════════════════════════════════════════════════════════════
 * LOS EVENTOS DEL CALENDARIO
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Mismo trato que los intentos: copia local para pintar al instante y aguantar
 * sin conexión, y la cuenta como copia buena. Se estudia en el celular y se
 * planea en la laptop; un calendario que solo existe en un aparato no es un
 * calendario, es una nota.
 *
 * ── Por qué el id lo pone el navegador ────────────────────────────────────
 *
 * Para poder pintar el evento antes de que el servidor conteste. Si el id lo
 * generara la base, habría que esperar la respuesta para saber cómo se llama
 * lo que ya está en pantalla — y con mala señal eso son segundos mirando un
 * renglón que todavía no se puede borrar.
 *
 * ── La cola ───────────────────────────────────────────────────────────────
 *
 * Lo que no se pudo mandar queda anotado y se reintenta al siguiente arranque.
 * Un evento apuntado en el camión, sin señal, tiene que seguir ahí al llegar a
 * casa.
 */

export type Evento = { id: string; dia: string; nombre: string };

/** Lo que quedó pendiente de mandar: crear uno, o borrar uno. */
type Pendiente = { tipo: "poner"; evento: Evento } | { tipo: "quitar"; id: string };

const CLAVE = "sai_eventos";
const CLAVE_COLA = "sai_eventos_cola";

/** Se avisa a las pantallas abiertas, igual que hace el progreso. */
export const AVISO_EVENTOS = "sai:eventos";

export const LIMITE_NOMBRE = 80;

function leerJSON<T>(clave: string, porDefecto: T): T {
  if (typeof window === "undefined") return porDefecto;
  try {
    const crudo = localStorage.getItem(clave);
    return crudo ? (JSON.parse(crudo) as T) : porDefecto;
  } catch {
    return porDefecto;
  }
}

function escribirJSON(clave: string, valor: unknown) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    /* modo privado o cuota llena: se pierde la copia local, no el evento */
  }
}

function avisar() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(AVISO_EVENTOS));
}

/** Los eventos que esta máquina conoce, ordenados por día. */
export function leerEventos(): Evento[] {
  return leerJSON<Evento[]>(CLAVE, []).sort((a, b) => a.dia.localeCompare(b.dia));
}

function guardarLocal(lista: Evento[]) {
  escribirJSON(CLAVE, lista);
  avisar();
}

function encolar(p: Pendiente) {
  // Se colapsa también al encolar: sin esto, apuntar y borrar el mismo evento
  // tres veces sin red deja seis operaciones en la cola para un evento que ya
  // no existe.
  escribirJSON(CLAVE_COLA, colapsar([...leerJSON<Pendiente[]>(CLAVE_COLA, []), p]));
}

/**
 * Un id que no choca. `crypto.randomUUID` existe en todo navegador con HTTPS
 * desde 2021, pero no en HTTP plano fuera de localhost — y la app se ha servido
 * así alguna vez en pruebas. El respaldo no es criptográfico y no hace falta
 * que lo sea: solo tiene que ser único entre los eventos de una persona.
 */
function nuevoId(): string {
  const c = typeof crypto !== "undefined" ? crypto : undefined;
  if (c && "randomUUID" in c) return c.randomUUID();
  const h = () => Math.floor(Math.random() * 0x10000).toString(16).padStart(4, "0");
  return `${h()}${h()}-${h()}-4${h().slice(1)}-a${h().slice(1)}-${h()}${h()}${h()}`;
}

/** Pone un evento: local primero, servidor después. */
export function ponerEvento(dia: string, nombre: string): Evento {
  const evento: Evento = { id: nuevoId(), dia, nombre: nombre.trim().slice(0, LIMITE_NOMBRE) };
  guardarLocal([...leerEventos(), evento]);

  void fetch("/api/eventos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(evento),
  })
    .then((r) => { if (!r.ok) encolar({ tipo: "poner", evento }); })
    .catch(() => encolar({ tipo: "poner", evento }));

  return evento;
}

/**
 * Cambia un evento que ya existe.
 *
 * Manda el MISMO id, y por eso el servidor hace `upsert` y no `insert`: editar
 * y reintentar un alta que falló son la misma operación desde fuera —«que este
 * evento quede así»— y distinguirlas obligaría a llevar la cuenta de qué llegó
 * y qué no, que es justo lo que la cola ya no quiere saber.
 */
export function editarEvento(id: string, dia: string, nombre: string) {
  const limpio = nombre.trim().slice(0, LIMITE_NOMBRE);
  const lista = leerEventos().map((e) => (e.id === id ? { ...e, dia, nombre: limpio } : e));
  guardarLocal(lista);

  const evento = lista.find((e) => e.id === id);
  if (!evento) return;

  void fetch("/api/eventos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(evento),
  })
    .then((r) => { if (!r.ok) encolar({ tipo: "poner", evento }); })
    .catch(() => encolar({ tipo: "poner", evento }));
}

/** Quita un evento. */
export function quitarEvento(id: string) {
  guardarLocal(leerEventos().filter((e) => e.id !== id));

  void fetch(`/api/eventos?id=${encodeURIComponent(id)}`, { method: "DELETE" })
    .then((r) => { if (!r.ok) encolar({ tipo: "quitar", id }); })
    .catch(() => encolar({ tipo: "quitar", id }));
}

/**
 * Deja UNA operación por evento: la última.
 *
 * ── El fallo que esto arregla, visto en el navegador ──────────────────────
 *
 * La cola guardaba las operaciones tal cual, en orden. Un alta que falló y una
 * baja que sí pasó dejaban la cola en «poner», porque solo se reencola lo que
 * falla — y al siguiente arranque ese «poner» se mandaba y EL EVENTO BORRADO
 * VOLVÍA. Lo medí: local con cero eventos, servidor con uno, y la siguiente
 * lectura lo habría devuelto a la pantalla.
 *
 * Lo que importa de un evento no es su historia, es dónde acabó. Si lo último
 * que se hizo fue borrarlo, se manda la baja y nada más: si el alta nunca
 * llegó al servidor, la baja no encuentra nada y no pasa nada — un `delete`
 * de cero renglones responde igual de bien.
 *
 * Se conserva el ORDEN de la última operación de cada evento para no alterar
 * la secuencia entre eventos distintos.
 */
function colapsar(cola: Pendiente[]): Pendiente[] {
  const ultima = new Map<string, Pendiente>();
  for (const p of cola) {
    ultima.set(p.tipo === "poner" ? p.evento.id : p.id, p);
  }
  return [...ultima.values()];
}

/**
 * Trae lo que hay en la cuenta y vacía la cola.
 *
 * El orden importa: PRIMERO se manda lo pendiente y DESPUÉS se lee. Al revés,
 * la lista del servidor —que todavía no tiene lo pendiente— pisaría la copia
 * local y el evento que se apuntó sin señal desaparecería de la pantalla justo
 * al recuperar la conexión.
 */
export async function sincronizarEventos(): Promise<void> {
  if (typeof window === "undefined") return;

  const cola = colapsar(leerJSON<Pendiente[]>(CLAVE_COLA, []));
  if (cola.length) {
    const quedan: Pendiente[] = [];
    for (const p of cola) {
      try {
        const r =
          p.tipo === "poner"
            ? await fetch("/api/eventos", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(p.evento),
              })
            : await fetch(`/api/eventos?id=${encodeURIComponent(p.id)}`, { method: "DELETE" });
        // Un 400 no se reintenta: si el servidor dice que el dato está mal, va
        // a decir lo mismo mañana y la cola crecería para siempre.
        if (!r.ok && r.status !== 400) quedan.push(p);
      } catch {
        quedan.push(p);
      }
    }
    escribirJSON(CLAVE_COLA, quedan);
  }

  try {
    const r = await fetch("/api/eventos");
    if (!r.ok) return;
    const datos = await r.json();
    // `tabla: false` es «la migración no se ha corrido». Ahí NO se pisa la
    // copia local con una lista vacía: los eventos siguen en el aparato y se
    // subirán cuando la tabla exista.
    if (datos?.tabla === false) return;
    if (Array.isArray(datos?.eventos)) guardarLocal(datos.eventos as Evento[]);
  } catch {
    /* sin red: se sigue con lo local */
  }
}
