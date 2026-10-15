"use client";

import * as React from "react";
import { comprobarRespuesta, motivoDeError, EstadoFallo, type MotivoFallo } from "@/components/app/fallo";
import { Skeleton } from "@/components/sai";
import { LUGARES } from "@/lib/mesa";
import { sitio } from "@/lib/sitio";

/**
 * MESA DE ESTUDIO · pantalla 16 del catálogo.
 *
 * Las cuatro decisiones de producto están en `supabase/mesa.sql`, dentro de las
 * POLÍTICAS. Aquí solo se pinta lo que la ruta deja hacer: si esta pantalla y
 * la base discreparan, manda la base.
 *
 * ── Tres desvíos del prototipo, los tres por lo mismo ─────────────────────
 *
 * El prototipo enseña «Ana Sofía R. · cuarto año» y «lo armó Diego M.». Esta
 * app no sabe el nombre de nadie más que el tuyo: el nombre vive en los
 * metadatos de CADA cuenta y una cuenta no puede leer los de otra —ni debe—.
 * Así que los miembros salen por su CORREO, que es lo que sí se conoce y
 * además es con lo que se invitó.
 *
 * Por el mismo motivo un mazo dice «tuyo» o «de la mesa» en vez del nombre del
 * autor. Poner un nombre inventado sería peor que no ponerlo.
 *
 * Y el año del catálogo tampoco: es de otra cuenta.
 */

type Miembro = {
  id: number; user_id: string | null; email: string;
  estado: "pendiente" | "activo"; invitado_en: string; entro_en: string | null;
};
type Mazo = { id: number; autor_id: string; titulo: string; claves: string[]; copia_de: number | null };
type Invitacion = { id: number; mesa_id: number; email: string; estado: string };
type Estado = {
  mesa: { id: number; creador_id: string; nombre: string } | null;
  soyCreador?: boolean; yo?: string;
  miembros?: Miembro[]; mazos?: Mazo[]; lugares?: number;
  invitaciones: Invitacion[];
};

/** Los mazos toman, en orden, los seis degradados (`--sai-degradado-*`). */
const TONOS = ["bosque", "cielo", "ambar", "pizarra", "rosa", "oliva"] as const;

const ERRORES: Record<string, string> = {
  correo_invalido: "Ese correo no se ve bien.",
  ya_invitado: "Ese correo ya está invitado.",
  eres_tu: "Ese eres tú.",
  sin_lugares: "La mesa está llena.",
};

export function Mesa() {
  const [estado, setEstado] = React.useState<Estado | null>(null);
  const [fallo, setFallo] = React.useState<MotivoFallo | null>(null);
  const [correo, setCorreo] = React.useState("");
  const [aviso, setAviso] = React.useState<string | null>(null);
  const [ocupado, setOcupado] = React.useState(false);

  const cargar = React.useCallback(() => {
    setFallo(null);
    fetch("/api/mesa", { cache: "no-store" })
      .then(comprobarRespuesta).then((r) => r.json())
      .then(setEstado)
      .catch((e) => setFallo(motivoDeError(e)));
  }, []);

  React.useEffect(cargar, [cargar]);

  async function accion(cuerpo: Record<string, unknown>, exito?: string) {
    setOcupado(true);
    setAviso(null);
    try {
      const r = await fetch("/api/mesa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cuerpo),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setAviso(ERRORES[d.error] ?? "No se pudo. Inténtalo otra vez."); return; }
      if (exito) setAviso(exito);
      cargar();
    } catch {
      setAviso("Sin conexión con el servidor.");
    } finally {
      setOcupado(false);
    }
  }

  async function borrar(url: string, exito: string) {
    setOcupado(true);
    try {
      const r = await fetch(url, { method: "DELETE" });
      if (!r.ok) { setAviso("No se pudo."); return; }
      setAviso(exito);
      cargar();
    } catch {
      setAviso("Sin conexión con el servidor.");
    } finally {
      setOcupado(false);
    }
  }

  if (fallo) {
    return <div className="narrow"><EstadoFallo motivo={fallo} que="tu mesa de estudio" onReintentar={cargar} /></div>;
  }
  if (!estado) {
    return <div className="narrow mesa-cargando"><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  /* REDISEÑO DEL 14 DE OCTUBRE DE 2026 (referencia «Crack»): titular en dos
     tonos, cifras oscuras, los miembros como filas de un panel claro y los
     mazos como tarjetas de color. Las piezas son de `componentes/lenguaje.css`;
     la disposición, `.sai-mesa-*` en `pantallas/cuenta.css`. */

  /* Invitaciones esperando: van ARRIBA de todo, incluso antes que la mesa
     propia. Enterarte de que te invitaron es lo único urgente de esta
     pantalla; lo demás está donde lo dejaste. */
  const pendientes = estado.invitaciones ?? [];

  if (!estado.mesa) {
    return (
      <div className="narrow sai-mesa">
        <h1 className="sai-dos-tonos">
          <span className="sai-dos-tonos-gris">Mesa de estudio,</span>
          <span>{pendientes.length ? "te están esperando." : "estudia en grupo."}</span>
        </h1>
        <p className="sai-mesa-entrada">
          Un grupo para compartir mazos de casos. Tú la creas e invitas; los mazos que alguien agrega les aparecen a todos.
        </p>

        {/* Cada invitación, en la tarjeta negra: es lo que toca. Con una
            invitación esperando, lo primario es «Entrar»; crear otra mesa pasa
            a línea. Sin invitación, crear es lo único y va en la tarjeta. Una
            acción con relleno por pantalla (regla 9). */}
        {pendientes.map((i) => (
          <div className="sai-tarjeta-noche sai-mesa-noche" key={i.id}>
            <span className="sai-tarjeta-noche-k">Invitación</span>
            <h2 className="sai-tarjeta-noche-t">Te invitaron a una mesa</h2>
            <p className="sai-tarjeta-noche-sub">Con tu correo, {i.email}.</p>
            <button type="button" className="btn sai-btn-claro" disabled={ocupado}
              onClick={() => accion({ accion: "entrar", mesa: i.mesa_id }, "Ya estás dentro")}>
              Entrar
            </button>
          </div>
        ))}

        {pendientes.length ? (
          <button type="button" className="btn btn-line boton-suelto" disabled={ocupado}
            onClick={() => accion({ accion: "crear" }, "Mesa creada")}>
            Crear mi mesa
          </button>
        ) : (
          <div className="sai-tarjeta-noche sai-mesa-noche">
            <span className="sai-tarjeta-noche-k">Hasta {LUGARES} lugares</span>
            <h2 className="sai-tarjeta-noche-t">Arma tu mesa</h2>
            <p className="sai-tarjeta-noche-sub">Invitas por correo y compartes los mazos que armes desde Lo fallado.</p>
            <button type="button" className="btn sai-btn-claro" disabled={ocupado}
              onClick={() => accion({ accion: "crear" }, "Mesa creada")}>
              Crear mi mesa
            </button>
          </div>
        )}
        {aviso && <p className="tiny mesa-aviso" role="status">{aviso}</p>}
      </div>
    );
  }

  const miembros = estado.miembros ?? [];
  const mazos = estado.mazos ?? [];
  const lugares = estado.lugares ?? LUGARES;
  // El creador ocupa lugar aunque no tenga fila en miembros.
  const ocupados = miembros.length + 1;
  const esperando = miembros.filter((m) => m.estado === "pendiente").length;

  return (
    <div className="narrow sai-mesa">
      <h1 className="sai-dos-tonos">
        <span className="sai-dos-tonos-gris">Mesa de estudio,</span>
        <span>{ocupados === 1 ? "por ahora solo tú." : `${ocupados} en la mesa.`}</span>
      </h1>
      <p className="sai-mesa-entrada">Los mazos que alguien agrega les aparecen a todos.</p>

      <div className="sai-cifras-oscuras sai-mesa-cifras">
        <div className="sai-cifra-oscura">
          <span className="sai-cifra-oscura-n">{ocupados}/{lugares}</span>
          <span className="sai-cifra-oscura-k">lugares ocupados</span>
        </div>
        <div className="sai-cifra-oscura">
          <span className="sai-cifra-oscura-n">{mazos.length}</span>
          <span className="sai-cifra-oscura-k">{mazos.length === 1 ? "mazo" : "mazos"}</span>
        </div>
        <div className="sai-cifra-oscura">
          <span className="sai-cifra-oscura-n">{esperando}</span>
          <span className="sai-cifra-oscura-k">{esperando === 1 ? "invitación pendiente" : "invitaciones pendientes"}</span>
        </div>
      </div>

      {estado.soyCreador ? (
        <div className="card sai-mesa-invitar">
          <label className="label" htmlFor="sai-mesa-correo">Invitar con su correo</label>
          <div className="mesa-invitar">
            <input
              id="sai-mesa-correo"
              className="field"
              type="email"
              value={correo}
              placeholder="correo@ejemplo.com"
              onChange={(e) => setCorreo(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && correo.trim()) invitar(); }}
            />
            <button type="button" className="btn btn-dark" disabled={ocupado || !correo.trim()} onClick={invitar}>
              Invitar
            </button>
          </div>
        </div>
      ) : (
        /* Quien no la creó NO ve el campo. Es la primera decisión, y esconder
           el botón es más honesto que enseñarlo y contestar que no puede. */
        <p className="tiny mesa-nota">Solo quien creó la mesa puede invitar.</p>
      )}

      {aviso && <p className="tiny mesa-aviso" role="status">{aviso}</p>}

      {/* LOS MIEMBROS: filas del panel claro, con la inicial del correo. */}
      <section className="sai-panel-claro sai-mesa-panel" aria-labelledby="sai-mesa-miembros-k">
        <span className="sai-panel-claro-k" id="sai-mesa-miembros-k">Quién está</span>
        {miembros.length === 0 ? (
          <p className="tiny mesa-vacio">Todavía no hay nadie más. Invita con su correo.</p>
        ) : (
          <ul className="sai-lista-filas">
            {miembros.map((m) => (
              <li className="sai-lista-fila sai-mesa-fila" key={m.id}>
                <span className="sai-lista-fila-ic" aria-hidden="true">{m.email[0]?.toUpperCase()}</span>
                <span className="sai-lista-fila-txt">
                  <span className="sai-lista-fila-t sai-mesa-correo">{m.email}</span>
                  <span className="sai-lista-fila-sub">
                    {m.estado === "activo"
                      ? "en la mesa"
                      : `invitación mandada el ${fecha(m.invitado_en)}`}
                  </span>
                </span>
                <span className={`pill${m.estado === "activo" ? "" : " warn"}`}>
                  {m.estado === "activo" ? "activo" : "pendiente"}
                </span>
                {/* Los botones de la fila van juntos, en su grupo: así se
                    alinean entre sí y con los de las otras filas. */}
                {estado.soyCreador && (
                  <span className="mesa-acciones">
                    {m.estado === "pendiente" && <Avisar email={m.email} />}
                    <button type="button" className="btn btn-line btn-sm" disabled={ocupado}
                      onClick={() => borrar(`/api/mesa?mesa=${estado.mesa!.id}&email=${encodeURIComponent(m.email)}`, "Fuera de la mesa")}>
                      Sacar
                    </button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* LOS MAZOS: tarjetas de color, degradado oscuro y letra blanca. */}
      <h2 className="h-md sai-mesa-sub">Mazos compartidos</h2>
      {mazos.length === 0 ? (
        <p className="tiny sai-mesa-nada">
          Todavía no hay mazos. Se arman desde Lo fallado, con los casos que quieras compartir.
        </p>
      ) : (
        <div className="sai-mesa-mazos">
          {mazos.map((z, i) => {
            const mio = z.autor_id === estado.yo;
            return (
              <div className="sai-tarjeta-color sai-mesa-mazo" data-tono={TONOS[i % TONOS.length]} key={z.id}>
                <span className="sai-tarjeta-color-k">
                  {z.claves.length} {z.claves.length === 1 ? "caso" : "casos"}
                </span>
                <h3 className="sai-tarjeta-color-t">{z.titulo}</h3>
                <span className="sai-tarjeta-color-sub">
                  {mio ? (z.copia_de ? "tu copia" : "lo armaste tú") : "de la mesa"}
                </span>
                {/* Copiar solo lo ajeno: copiar el tuyo no hace nada útil. */}
                {!mio && (
                  <button type="button" className="btn btn-sm sai-mesa-vidrio" disabled={ocupado}
                    onClick={() => accion({ accion: "copiar", mazo: z.id }, "Copiado a tus mazos")}>
                    Copiar
                  </button>
                )}
                {mio && (
                  <button type="button" className="btn btn-sm sai-mesa-vidrio" disabled={ocupado}
                    onClick={() => borrar(`/api/mesa?mazo=${z.id}`, "Mazo borrado")}>
                    Borrar
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {estado.soyCreador ? (
        <Disolver mesa={estado.mesa.id} ocupado={ocupado} onDisolver={borrar} />
      ) : (
        <SalirDeLaMesa mesa={estado.mesa.id} ocupado={ocupado} onSalir={borrar} />
      )}
    </div>
  );

  function invitar() {
    const e = correo.trim();
    if (!e) return;
    accion({ accion: "invitar", mesa: estado!.mesa!.id, email: e }, "Invitación creada. Avísale tú: la app no manda correos.")
      .then(() => setCorreo(""));
  }
}

/**
 * AVISARLE A QUIEN INVITASTE.
 *
 * ── Por qué esto no manda un correo ───────────────────────────────────────
 *
 * Porque esta app NO PUEDE mandar correos, y conviene decirlo en vez de
 * fingirlo: cero dependencias de correo, cero código de envío. El Resend que
 * hay configurado vive dentro de Supabase, como SMTP de los correos de acceso
 * —el enlace mágico y el código—, y por ahí no se puede mandar un mensaje
 * nuestro. Para eso haría falta una clave de Resend en la app y un dominio
 * verificado.
 *
 * Así que la invitación EXISTE —está en la tabla desde que se pulsó Invitar— y
 * lo que falta es avisarle a la persona. Eso se hace por donde estos alumnos
 * ya se avisan todo, que es WhatsApp; la propia app cobra por ahí.
 *
 * El mensaje nombra el CORREO EXACTO, y eso importa: la invitación está atada
 * a ese correo, así que entrar con otro no sirve de nada. Un enlace suelto que
 * dejara pasar a cualquiera rompería «solo el creador invita».
 */
function Avisar({ email }: { email: string }) {
  const [copiado, setCopiado] = React.useState(false);
  const texto =
    `Te invité a mi mesa de estudio en s.ai lab. Entra a ${sitio()}/app/mesa ` +
    `con tu correo ${email} y acepta la invitación.`;

  return (
    <>
      <a
        className="btn btn-line btn-sm"
        href={`https://wa.me/?text=${encodeURIComponent(texto)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        WhatsApp
      </a>
      {/* En línea, como su vecino de WhatsApp: dos botones de la misma fila con
          dos formas distintas se leen como dos jerarquías, y son la misma. */}
      <button
        type="button"
        className="btn btn-line btn-sm"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(texto);
            setCopiado(true);
            window.setTimeout(() => setCopiado(false), 2000);
          } catch {
            // Sin permiso de portapapeles queda WhatsApp, que no lo necesita.
          }
        }}
      >
        {copiado ? "Copiado" : "Copiar"}
      </button>
    </>
  );
}

/**
 * SALIR, y la tercera decisión de Sairam: el que se va decide si se lleva sus
 * mazos.
 *
 * Se pregunta en el momento de salir y no antes, porque es cuando la respuesta
 * significa algo. Y va en dos pasos: salir de un grupo con lo que escribiste
 * dentro no es una acción para un solo clic.
 */
function SalirDeLaMesa({ mesa, ocupado, onSalir }: {
  mesa: number;
  ocupado: boolean;
  onSalir: (url: string, exito: string) => void;
}) {
  const [preguntando, setPreguntando] = React.useState(false);

  if (!preguntando) {
    return (
      <button type="button" className="btn btn-line boton-suelto" onClick={() => setPreguntando(true)}>
        Salir de la mesa
      </button>
    );
  }

  return (
    <div className="card card-p22 card-sep">
      <h3 className="h-sm titulo-tarjeta-s">¿Y tus mazos?</h3>
      <p className="tiny parrafo-tarjeta">
        Los que armaste tú. Las copias que otros hicieron se quedan con ellos
        pase lo que pase: son suyas desde que las copiaron.
      </p>
      <div className="cierre-acciones">
        <button type="button" className="btn btn-line" disabled={ocupado}
          onClick={() => onSalir(`/api/mesa?mesa=${mesa}`, "Saliste. Tus mazos se quedan.")}>
          Dejarlos en la mesa
        </button>
        <button type="button" className="btn btn-dark" disabled={ocupado}
          onClick={() => onSalir(`/api/mesa?mesa=${mesa}&llevarse=1`, "Saliste y te llevaste tus mazos.")}>
          Llevármelos
        </button>
      </div>
    </div>
  );
}

/**
 * DISOLVER, que es lo que le toca al creador.
 *
 * No puede «salir» de su propia mesa, así que sin esto se quedaba con un grupo
 * que no había forma de deshacer. Va en dos pasos y diciendo lo que se lleva
 * por delante: es la única acción de esta pantalla que borra el trabajo de
 * otros, y por eso es la que más tiene que avisar.
 */
function Disolver({ mesa, ocupado, onDisolver }: {
  mesa: number;
  ocupado: boolean;
  onDisolver: (url: string, exito: string) => void;
}) {
  const [preguntando, setPreguntando] = React.useState(false);

  if (!preguntando) {
    return (
      <button type="button" className="btn btn-line boton-suelto" onClick={() => setPreguntando(true)}>
        Disolver la mesa
      </button>
    );
  }

  return (
    <div className="card card-p22 card-sep">
      <h3 className="h-sm titulo-tarjeta-s">¿Disolver la mesa?</h3>
      <p className="tiny parrafo-tarjeta">
        Se van la mesa, sus invitaciones y TODOS los mazos, también los que
        armaron los demás. Las copias que alguien ya hizo se quedan con quien
        las copió. No se puede deshacer.
      </p>
      <div className="cierre-acciones">
        <button type="button" className="btn btn-line" onClick={() => setPreguntando(false)}>
          Mejor no
        </button>
        <button type="button" className="btn btn-dark" disabled={ocupado}
          onClick={() => onDisolver(`/api/mesa?mesa=${mesa}&disolver=1`, "Mesa disuelta")}>
          Disolver
        </button>
      </div>
    </div>
  );
}

const MESES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];

function fecha(iso: string): string {
  const f = new Date(iso);
  return `${f.getDate()} de ${MESES[f.getMonth()]}`;
}
