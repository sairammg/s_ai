"use client";

import * as React from "react";
import { TituloSeccion } from "@/components/app/titular";
import {
  Badge,
  Banner,
  Button,
  FeedbackState,
  Skeleton,
  Stepper,
  TextField,
} from "@/components/sai";
import { GlifoSalir } from "@/components/app/glifos";
import { Hilos } from "@/components/app/hilos";
import { Interruptor } from "@/components/app/controles";
import { createClient } from "@/lib/supabase/client";
import { useModo } from "@/components/app/shell";
import { useAcento, ACENTOS, MuestraAcento } from "@/components/app/apariencia";
import { borrarProgreso, leerDias, leerProgreso } from "@/lib/progreso";
import {
  diasParaParcial,
  guardarHora,
  guardarMeta,
  leerHora,
  leerMeta,
  racha,
  recordatorioICS,
} from "@/lib/agenda";
import { CASOS_CLINICOS, PREGUNTAS, masDe } from "@/lib/banco";
import { resumen, logros, mapa, type Casilla } from "@/lib/logros";
import { Avisos } from "@/components/app/avisos";
import { limpiarCache } from "@/components/app/conexion";
import type { Zona } from "@/lib/zonas";
import { BotonVivo } from "@/components/app/boton-vivo";
import { Planes } from "@/components/app/planes";

/**
 * Cuenta y ajustes: quién está adentro, cómo se ve la app, qué plan tiene y
 * cómo salir.
 *
 * Cerrar sesión vive arriba del todo y con su nombre completo. Antes era un
 * botón al final de la pantalla, debajo del canje, y no se encontraba.
 *
 * El plan lo dice el servidor (`/api/me`), nunca una bandera del navegador: es
 * la misma regla del muro. El canje va a `/api/canjear`, que valida en la RPC.
 */

/** `explicaciones` es null cuando nunca ha usado la IA: le tocan las de cortesía. */
type Estado = { auth: boolean; deep: boolean; email?: string; explicaciones?: number | null } | null;

/**
 * Un grupo de ajustes.
 *
 * Era una tarjeta —papel, filo, esquina de 28, relleno de 28— con un glifo
 * gris a la izquierda del título. Nueve apiladas son nueve cajas iguales, y
 * los nueve glifos, nueve manchas iguales: ninguna decía qué había dentro,
 * porque a 20 px y en gris un icono de «reporte» y uno de «progreso» son el
 * mismo garabato. Lo que distingue un grupo de otro es su título.
 *
 * Ahora son grupos separados por un filo, como una lista de Ajustes: título,
 * la frase que explica de qué va, y debajo lo que se toca. El filo va en TODOS,
 * incluido el primero: ahí no separa dos grupos, separa el correo del alumno de
 * los ajustes, que es un corte igual de real.
 */
/* Las cinco pestañas del catálogo, menos «Notificaciones»: no hay
   notificaciones en esta app, ni tabla ni ruta que las genere. */
/** Los años, con los mismos valores que acepta la base. */
const ANIOS = [
  { v: "1", t: "Primer año" },
  { v: "2", t: "Segundo año" },
  { v: "3", t: "Tercer año" },
  { v: "4", t: "Cuarto año" },
  { v: "5", t: "Quinto año" },
  { v: "internado", t: "Internado" },
] as const;

const PESTANAS = ["Perfil", "Avisos", "Cuenta", "Estudio", "Plan", "Apariencia"] as const;
type Pestana = (typeof PESTANAS)[number];

function Seccion({
  titulo,
  descripcion,
  children,
}: {
  titulo: string;
  descripcion?: string;
  children: React.ReactNode;
}) {
  /* CADA SECCIÓN ES UNA TARJETA del catálogo, no un bloque separado por un
     filete. Con el submenú por delante ya no hay diez apiladas: son dos o tres
     por pestaña, y a esa densidad la tarjeta agrupa mejor que la línea. */
  return (
    <section className="card card-p22 ajuste">
      <h2 className="h-sm">{titulo}</h2>
      {descripcion && <p className="tiny ajuste-desc">{descripcion}</p>}
      <div className="ajuste-cuerpo">{children}</div>
    </section>
  );
}

/**
 * La hoja de la pantalla.
 *
 * Sin comillas invertidas: esto es una plantilla literal y una comilla
 * invertida la cerraría a media hoja. La convención son las angulares.
 */

export function Cuenta({
  onMuro,
  onGuia,
  onAsistente,
  onZona,
}: {
  onMuro?: () => void;
  onGuia?: () => void;
  /** Abre el cuestionario del asistente, ya prellenado. */
  onAsistente?: () => void;
  /** Los avisos llevan a la zona que resuelve cada uno. */
  onZona?: (z: Zona) => void;
}) {
  const { modo, setModo } = useModo();
  const { acento, setAcento } = useAcento();
  const [yo, setYo] = React.useState<Estado>(null);
  const [codigo, setCodigo] = React.useState("");
  const [enviando, setEnviando] = React.useState(false);
  const [resultado, setResultado] = React.useState<{ ok: boolean; mensaje: string } | null>(null);
  const [practicados, setPracticados] = React.useState(0);
  const [borrado, setBorrado] = React.useState(false);
  /** El borrado pide confirmación: es definitivo y vive junto a los ajustes. */
  const [confirmando, setConfirmando] = React.useState(false);
  const [meta, setMeta] = React.useState(10);
  const [hora, setHora] = React.useState(20);
  const [diasSeguidos, setDiasSeguidos] = React.useState(0);
  /** Poner o cambiar la contraseña. Quien entró por código no tiene ninguna. */
  const [clave, setClave] = React.useState("");
  const [pestana, setPestana] = React.useState<Pestana>("Perfil");

  /* El nombre vive en los metadatos del usuario, donde lo deja el alta. Se lee
     una vez y se escribe con `updateUser`; no hay tabla de perfil. */
  const [nombre, setNombre] = React.useState("");
  const [guardandoNombre, setGuardandoNombre] = React.useState(false);
  const [nombreGuardado, setNombreGuardado] = React.useState(false);

  React.useEffect(() => {
    createClient().auth.getUser()
      .then((r) => setNombre((r.data.user?.user_metadata?.nombre as string | undefined) ?? ""))
      .catch(() => {});
  }, []);

  async function guardarNombre() {
    setGuardandoNombre(true);
    const { error } = await createClient().auth.updateUser({ data: { nombre: nombre.trim() } });
    setGuardandoNombre(false);
    if (!error) setNombreGuardado(true);
  }
  const [guardandoClave, setGuardandoClave] = React.useState(false);
  const [claveLista, setClaveLista] = React.useState<string | null>(null);

  /* El año y los logros, derivados. Se calculan una vez al montar y no en cada
     render: son un recorrido de seis meses de días y una pasada por los temas,
     y esta pantalla se repinta con cada tecla del campo del nombre. */
  /* El año del alta. Se puede cambiar aquí porque el alta no vuelve a salir, y
     un dato que solo se contesta una vez y no se puede corregir es una trampa
     —el alumno cambia de año todos los agostos—. */
  const [anio, setAnio] = React.useState<string>("");
  const [anioGuardado, setAnioGuardado] = React.useState(true);

  const [ano, setAno] = React.useState<{
    r: ReturnType<typeof resumen>;
    casillas: Casilla[];
    lista: ReturnType<typeof logros>;
  } | null>(null);

  React.useEffect(() => {
    fetch("/api/me")
      .then((r) => r.json())
      .then(setYo)
      .catch(() => setYo({ auth: false, deep: false }));
    fetch("/api/perfil")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.perfil?.anio) setAnio(d.perfil.anio); })
      .catch(() => {});
    setPracticados(Object.keys(leerProgreso()).length);
    setMeta(leerMeta());
    setHora(leerHora());
    const dias = leerDias();
    const seguidos = racha(dias);
    setDiasSeguidos(seguidos);

    const progreso = leerProgreso();
    const r = resumen(dias, progreso, seguidos);
    setAno({ r, casillas: mapa(dias, leerMeta()), lista: logros(r, progreso) });
  }, []);

  /**
   * Se descarga un .ics en vez de pedir permiso de notificaciones: una
   * notificación web solo llega con el navegador abierto, y en un celular casi
   * nunca. Esto entra al calendario del teléfono y suena solo.
   */
  function descargarRecordatorio() {
    const blob = new Blob([recordatorioICS(hora)], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "recordatorio-farmacologia.ics";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function canjear(e: React.FormEvent) {
    e.preventDefault();
    if (!codigo.trim()) return;
    setEnviando(true);
    setResultado(null);
    try {
      const r = await fetch("/api/canjear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codigo: codigo.trim() }),
      });
      const d = await r.json();
      setResultado({ ok: !!d.ok, mensaje: d.mensaje ?? d.error ?? "No se pudo canjear." });
      if (d.ok) {
        setCodigo("");
        // El plan cambió en el servidor: se vuelve a preguntar, no se asume.
        fetch("/api/me").then((x) => x.json()).then(setYo).catch(() => {});
      }
    } catch {
      setResultado({ ok: false, mensaje: "No se pudo conectar. Intenta de nuevo." });
    } finally {
      setEnviando(false);
    }
  }

  const MINIMO_CLAVE = 8;

  async function guardarClave(e: React.FormEvent) {
    e.preventDefault();
    if (clave.length < MINIMO_CLAVE) return;
    setGuardandoClave(true);
    setClaveLista(null);
    try {
      const { error } = await createClient().auth.updateUser({
        password: clave,
        data: { tiene_clave: true },
      });
      setClaveLista(
        error
          ? "No se pudo guardar. Intenta de nuevo."
          : "Listo. Ya puedes entrar con tu correo y esta contraseña."
      );
      if (!error) setClave("");
    } catch {
      setClaveLista("No se pudo conectar. Intenta de nuevo.");
    } finally {
      setGuardandoClave(false);
    }
  }

  if (!yo) return <div style={{ display: "grid", gap: 12 }}><Skeleton /><Skeleton /></div>;

  return (
    <div className="wide">

      {/* El correo es el título de esta pantalla: es lo que identifica de quién
          es la cuenta que se está mirando. El rótulo dice de qué va. */}
      <TituloSeccion
        rotulo="Cuenta y ajustes"
        titulo={yo.email ?? "Sin sesión"}
      />

      {/* Sesión primero: es lo que la gente viene a buscar aquí. */}
      {/* ── EL SUBMENÚ DEL CATÁLOGO ──────────────────────────────────────
          Cuenta eran DIEZ secciones apiladas en una sola columna: 538 líneas
          que había que recorrer enteras para llegar a «cerrar sesión». El
          catálogo las reparte en pestañas, y las diez caben en cinco sin
          inventar ninguna — solo «Notificaciones», que en el catálogo es una
          pestaña más, se queda fuera: no hay notificaciones en esta app. */}
      <div className="subnav" role="tablist" aria-label="Ajustes">
        {PESTANAS.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={pestana === t}
            className={pestana === t ? "on" : undefined}
            onClick={() => setPestana(t)}
          >
            {t}
          </button>
        ))}
      </div>


      {pestana === "Perfil" && (
        <>
          {/* LA CABECERA DE PERFIL del catálogo. El nombre es editable y se
              guarda en los metadatos del usuario, que es donde lo dejó el alta.
              La ESCUELA, el AÑO y «cambiar foto» del catálogo no están: ninguno
              tiene dónde guardarse, y tres campos que se olvidan al recargar
              son peor que ninguno. */}
          <div className="perfil-cabeza">
            <span className="orb" aria-hidden />
            <div>
              <span className="h-sm">{nombre.trim() || "Sin nombre"}</span>
              {/* La línea que el catálogo pone bajo el nombre. Sin escuela: hay
                  un solo temario, así que decirla no distingue a nadie. */}
              <p className="tiny">
                {ANIOS.find((a) => a.v === anio)?.t}
                {anio ? " · " : ""}
                {yo.email ?? "Sin sesión"}
              </p>
            </div>
            {/* La racha a la derecha, como en el catálogo. Es el número que el
                alumno viene a mirar, y estaba solo en el panel. */}
            <div className="perfil-racha">
              <span className="num">{diasSeguidos}</span>
              <p className="tiny">{diasSeguidos === 1 ? "día seguido" : "días seguidos"}</p>
            </div>
          </div>

          {ano && ano.r.sesiones > 0 && (
            <>
              <div className="card card-p22 tarjeta-ano">
                <span className="h-sm">Tu año</span>
                <MapaAno casillas={ano.casillas} />
                <p className="tiny">
                  {ano.r.sesiones}{" "}
                  {ano.r.sesiones === 1 ? "día practicado" : "días practicados"}
                  {ano.r.desde ? ` desde ${ano.r.desde}` : ""}.{" "}
                  {/* EN PASADO SOLO SI YA PASÓ. Con siete días seguidos ahora
                      mismo, «tu mejor racha FUE de 7 días» suena a que se
                      acabó — y es la que está corriendo. La frase para ese caso
                      es la que el propio catálogo usa en su aviso de racha. */}
                  {ano.r.mejor <= 1
                    ? "Todavía no encadenas dos días."
                    : ano.r.mejor === ano.r.actual
                      ? `Es tu racha más larga hasta ahora.`
                      : `Tu mejor racha fue de ${ano.r.mejor} días${ano.r.mesMejor ? `, en ${ano.r.mesMejor}` : ""}.`}
                </p>
              </div>

              <div className="grid3 card-sep">
                {ano.lista.map((l) => (
                  <div className={`card logro${l.hecho ? "" : " bloqueado"}`} key={l.clave}>
                    <span className={`pill${l.hecho ? " ok" : ""}`}>
                      {l.hecho ? "logro" : "bloqueado"}
                    </span>
                    <p className="h-sm">{l.titulo}</p>
                    <p className="tiny">{l.detalle}</p>
                  </div>
                ))}
              </div>
            </>
          )}
          <div className="perfil-campo">
            <label className="label" htmlFor="perfil-nombre">Nombre</label>
            <input
              id="perfil-nombre"
              className="field"
              value={nombre}
              onChange={(e) => { setNombre(e.target.value); setNombreGuardado(false); }}
              placeholder="Como te dicen en clase"
            />
            <p className="tiny perfil-pie">Es como te saluda el tutor al abrir la app.</p>
          </div>

          <div className="perfil-campo">
            <label className="label" htmlFor="perfil-anio">Año que cursas</label>
            <select
              id="perfil-anio"
              className="field"
              value={anio}
              onChange={(e) => {
                setAnio(e.target.value);
                setAnioGuardado(false);
                void fetch("/api/perfil", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ anio: e.target.value }),
                })
                  .then((r) => setAnioGuardado(r.ok))
                  .catch(() => setAnioGuardado(false));
              }}
            >
              <option value="">Sin decir</option>
              {ANIOS.map((a) => <option key={a.v} value={a.v}>{a.t}</option>)}
            </select>
            <p className="tiny perfil-pie">
              {anioGuardado ? "Sale bajo tu nombre." : "Guardando…"}
            </p>
          </div>
          <button type="button" className="btn btn-dark" disabled={guardandoNombre} onClick={guardarNombre}>
            {guardandoNombre ? "Guardando…" : nombreGuardado ? "Guardado" : "Guardar cambios"}
          </button>
        </>
      )}


      {pestana === "Avisos" && <Avisos onZona={onZona} />}

      {pestana === "Cuenta" && (
        <>
      <Seccion
        titulo="Sesión"
        descripcion={
          yo.auth
            ? "Estás dentro en este dispositivo. Al salir, tu avance guardado aquí se conserva."
            : "No hay sesión abierta en este dispositivo."
        }
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          {yo.auth ? (
            <Button
              variant="secundaria"
              size="medio"
              onClick={() => {
                /* El banco que el service worker guardó para poder estudiar sin
                   señal es contenido de PAGO, y no puede quedarse en el disco
                   de una laptop prestada después de salir. */
                limpiarCache();
                window.location.href = "/auth/salir";
              }}
            >
              <GlifoSalir size={18} />
              Cerrar sesión
            </Button>
          ) : (
            <BotonVivo tamano="medio" tono="tinta" texto="Iniciar sesión"
                       onClick={() => { window.location.href = "/"; }} />
          )}
        </div>
      </Seccion>
      {yo.auth && (
        <Seccion
          titulo="Contraseña"
          descripcion="Entrar con código siempre funciona. La contraseña es un atajo: te ahorra esperar el correo cada vez."
        >
          <form onSubmit={guardarClave} style={{ display: "grid", gap: 12, maxWidth: 360 }}>
            <TextField
              label="Nueva contraseña"
              type="password"
              value={clave}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setClave(e.target.value)}
              placeholder="••••••••"
              help={`Mínimo ${MINIMO_CLAVE} caracteres.`}
              autoComplete="new-password"
            />
            <div>
              <BotonVivo
                type="submit"
                tamano="medio"
                tono="tinta"
                cargando={guardandoClave}
                disabled={clave.length < MINIMO_CLAVE}
                texto="Guardar contraseña"
              />
            </div>
          </form>
          {claveLista && (
            <FeedbackState
              tone={claveLista.startsWith("Listo") ? "correcto" : "revisar"}
              style={{ marginTop: 20 }}
            >
              {claveLista}
            </FeedbackState>
          )}
        </Seccion>
      )}
      <Seccion
        titulo="Tu avance"
        descripcion={
          practicados === 0
            ? "Todavía no has practicado ningún tema."
            : `${practicados} ${practicados === 1 ? "tema practicado" : "temas practicados"}. Tu avance vive en tu cuenta: lo ves igual en el celular y en la laptop.`
        }
      >
        {!confirmando ? (
          <Button
            variant="texto"
            className="sai-boton-quieto"
            size="chico"
            disabled={practicados === 0 || borrado}
            onClick={() => { setConfirmando(true); setBorrado(false); }}
          >
            Borrar todo mi avance
          </Button>
        ) : (
          <div>
            <Banner tone="aviso">
              Se borra de tu cuenta, no solo de este dispositivo: {practicados}{" "}
              {practicados === 1 ? "tema practicado" : "temas practicados"}, tu
              racha y tu calendario. No se puede deshacer.
            </Banner>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 12 }}>
              <Button
                variant="secundaria"
                size="medio"
                onClick={() => {
                  void borrarProgreso();
                  setPracticados(0);
                  setDiasSeguidos(0);
                  setConfirmando(false);
                  setBorrado(true);
                }}
              >
                Sí, borrar todo
              </Button>
              <Button variant="texto" className="sai-boton-quieto" size="medio" onClick={() => setConfirmando(false)}>
                Cancelar
              </Button>
            </div>
          </div>
        )}
        {borrado && (
          <FeedbackState tone="correcto" style={{ marginTop: 12 }}>
            Listo, tu avance quedó en blanco.
          </FeedbackState>
        )}
      </Seccion>
        </>
      )}


      {pestana === "Estudio" && (
        <>
      {onAsistente && (
        <Seccion
          titulo="Tu asistente"
          descripcion="Cómo quieres que te expliquen cuando falles un reactivo: qué se te dificulta, si prefieres una analogía o el paso a paso, y qué tan extensa la quieres."
        >
          <Button variant="secundaria" size="chico" onClick={onAsistente}>
            Configurar mi asistente
          </Button>
        </Seccion>
      )}
      <Seccion
        titulo="Rutina de estudio"
        descripcion={`Faltan ${Math.max(0, diasParaParcial())} días para el parcial. ${
          diasSeguidos > 0
            ? `Llevas ${diasSeguidos} ${diasSeguidos === 1 ? "día seguido" : "días seguidos"}.`
            : "Todavía no arrancas tu racha."
        }`}
      >
        <div style={{ display: "grid", gap: 20, maxWidth: 420 }}>
          {/* Stepper y no Slider: el Slider del sistema es para rangos cortos
              (su default es 1 a 4) y con 5–50 dibuja 46 números apretados. */}
          <div>
            <div className="sai-eyebrow" style={{ marginBottom: 12 }}>Meta diaria</div>
            <Stepper
              value={meta}
              unit="reactivos"
              min={5}
              max={50}
              onChange={(v: number) => { setMeta(v); guardarMeta(v); }}
            />
          </div>
          <div>
            <div className="sai-eyebrow" style={{ marginBottom: 12 }}>Hora del recordatorio</div>
            <Stepper
              value={hora}
              unit={`:00 h`}
              min={6}
              max={23}
              onChange={(v: number) => { setHora(v); guardarHora(v); }}
            />
            <div style={{ marginTop: 12 }}>
              <Button variant="secundaria" size="medio" onClick={descargarRecordatorio}>
                Agregar recordatorio a mi calendario
              </Button>
            </div>
            <p style={{ margin: "12px 0 0", fontSize: "var(--sai-txt-sm)", color: "var(--sai-tinta-3)" }}>
              Se descarga un evento diario hasta el 11 de septiembre. Ábrelo y tu
              calendario lo agenda: suena aunque no tengas la app abierta.
            </p>
          </div>
        </div>
      </Seccion>
      {yo.auth && (
        <Seccion
          titulo="Tus conversaciones"
          descripcion="Lo que ya le preguntaste a la IA. Releerlas no cuesta nada: esas explicaciones ya las pagaste."
        >
          <Hilos />
        </Seccion>
      )}
      {yo.auth && (
        <Seccion
          titulo="Explicaciones con IA"
          descripcion={
            yo.explicaciones == null
              ? "Cuando falles un reactivo puedes pedir que te lo expliquen de otra forma, y repreguntar. Las primeras van por nuestra cuenta."
              : yo.explicaciones > 0
                ? "Se gasta una cada vez que pides una explicación, y una más por cada repregunta."
                : "Se te acabaron. Pide más por WhatsApp y te mandamos un código."
          }
        >
          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
            {/* Estaba al revés en los dos extremos. Quedarse sin saldo iba en
                acento —el color de «mira esto», usado para el estado que
                bloquea— y tener saldo iba en `verificado`, que es menta, o sea
                el verde de «respuesta correcta» gastado en un dato de cuenta.
                Ahora: sin saldo va en `fuera`, que es literalmente lo que
                pasa, y tener saldo se lleva el acento. */}
            <Badge tone={yo.explicaciones === 0 ? "fuera" : "activo"} dot>
              {yo.explicaciones == null
                ? "5 de cortesía"
                : `${yo.explicaciones} ${yo.explicaciones === 1 ? "explicación" : "explicaciones"}`}
            </Badge>
            {yo.explicaciones === 0 && onMuro && (
              <Button variant="secundaria" size="chico" onClick={onMuro}>
                Pedir más
              </Button>
            )}
          </div>
        </Seccion>
      )}
        </>
      )}


      {pestana === "Plan" && (
        <>
      <Seccion
        titulo="Plan"
        descripcion={
          yo.deep
            ? `Tienes las ${PREGUNTAS} preguntas y los ${masDe(CASOS_CLINICOS)} casos clínicos.`
            : "Probadita: unos reactivos por tema y cinco por ronda."
        }
      >
        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: yo.deep ? 0 : 20 }}>
          {/* El plan gratis se llevaba el acento y el de pago iba en menta.
              Dos problemas: menta significa «correcta» y no «pagaste», y el
              acento estaba puesto en el estado que tiene casi todo el mundo.
              El acento marca lo que distingue, así que va en el plan semestral;
              el gratis, que es el punto de partida, va en neutro. */}
          <Badge tone={yo.deep ? "activo" : "revision"} dot>
            {yo.deep ? "s_ai semestral" : "plan gratis"}
          </Badge>
        </div>

        {/* Los planes van AQUÍ y no detrás de un enlace a otra pantalla.
            «Ver planes y precios» abría el muro, o sea que para saber cuánto
            cuesta había que pedir que te lo dijeran. Un precio escondido tras
            un clic se lee como un precio del que uno se avergüenza. */}
        {!yo.deep && (
          <div style={{ marginTop: 20, marginBottom: 20 }}>
            <Planes
              titulo="Elige hasta dónde quieres llegar"
              entrada="Un pago, sin renovación. El acceso entra por código y no vence antes del parcial."
            />
          </div>
        )}

        {!yo.deep && (
          <>
            <form onSubmit={canjear} style={{ display: "grid", gap: 12, maxWidth: 360 }}>
              <TextField
                label="Código"
                value={codigo}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCodigo(e.target.value)}
                placeholder="SAI-XXXX"
                help="Un código, un uso."
                autoComplete="off"
              />
              <div>
                <BotonVivo
                  type="submit"
                  tamano="medio"
                  tono="tinta"
                  cargando={enviando}
                  disabled={!codigo.trim()}
                  texto="Canjear código"
                />
              </div>
            </form>
            {resultado && (
              <FeedbackState tone={resultado.ok ? "correcto" : "revisar"} style={{ marginTop: 20 }}>
                {resultado.mensaje}
              </FeedbackState>
            )}
          </>
        )}

        {yo.deep && (
          <Banner tone="info" style={{ marginTop: 12 }}>
            Tienes el banco completo. El código ya se canjeó y no se puede volver a usar.
          </Banner>
        )}
      </Seccion>
      {onGuia && (
        <Seccion
          titulo="Cómo se usa"
          descripcion="Qué hace cada zona, cómo se lee tu nivel y qué entrega cada plan."
        >
          <Button variant="secundaria" size="medio" onClick={onGuia}>
            Ver la guía
          </Button>
        </Seccion>
      )}
        </>
      )}


      {pestana === "Apariencia" && (
        <>
      <Seccion
        titulo="Apariencia"
        descripcion="El modo nocturno usa los mismos tokens: cambia el valor, no el diseño."
      >
        <Interruptor
          checked={modo === "nocturno"}
          label="Modo nocturno"
          note={modo === "nocturno" ? "Encendido" : "Apagado"}
          onChange={(v: boolean) => setModo(v ? "nocturno" : "claro")}
        />

        {/* El acento pinta el resplandor del fondo y NADA más. Los cinco
            estados —correcto, atención, en rango, inferido, señal— se quedan
            donde estaban: si el alumno pudiera recolorearlos, «correcto»
            dejaría de querer decir algo. Es la regla 3 del CLAUDE.md.

            Vive en el navegador, junto a `sai-modo`, y no en la cuenta:
            `profiles.accent` está marcada como muerta y no se resucita para
            algo que es preferencia del aparato. */}
        <div className="sai-sangria-seccion" style={{ marginTop: 20 }}>
          <div className="sai-eyebrow" style={{ marginBottom: 8 }}>De qué color es la luz</div>
          <div
            role="radiogroup"
            aria-label="Color de la luz"
            style={{ display: "flex", flexWrap: "wrap", gap: 8 }}
          >
            {ACENTOS.map((a) => (
              <MuestraAcento
                key={a.v}
                acento={a}
                activo={acento === a.v}
                comoRadio
                onClick={() => setAcento(a.v)}
              />
            ))}
          </div>
          <p style={{ margin: "12px 0 0", fontSize: "var(--sai-txt-sm)", lineHeight: "var(--sai-alto-normal)", color: "var(--sai-tinta-3)" }}>
            Pinta el resplandor del fondo. Los colores que significan algo
            —correcto, atención, lo que infirió la IA— no se mueven.
          </p>
        </div>

      </Seccion>
        </>
      )}

    </div>
  );
}

/**
 * EL MAPA DEL AÑO.
 *
 * Rejilla de siete de alto que fluye por columnas: cada columna es una semana y
 * cada fila un día, que es lo que la hace legible de un vistazo.
 *
 * Va como UNA sola imagen para quien usa lector de pantalla, no como ciento
 * ochenta celdas: oír «casilla, casilla, casilla» ciento ochenta veces no es
 * accesible, es un castigo. La frase de abajo —«24 días practicados desde
 * marzo»— ya da el dato completo en texto, así que el mapa aporta la forma y
 * nada más. El `title` de cada casilla queda para quien pasa el ratón.
 */
function MapaAno({ casillas }: { casillas: Casilla[] }) {
  const practicados = casillas.filter((c) => c.intentos > 0).length;
  return (
    <div
      className="heat"
      role="img"
      aria-label={`Mapa de los últimos seis meses: ${practicados} ${practicados === 1 ? "día practicado" : "días practicados"}.`}
    >
      {casillas.map((c) => (
        <i
          key={c.clave}
          data-nivel={c.nivel}
          aria-hidden
          title={`${c.clave} · ${c.intentos} ${c.intentos === 1 ? "reactivo" : "reactivos"}`}
        />
      ))}
    </div>
  );
}
