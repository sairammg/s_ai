"use client";

import * as React from "react";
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

/* Cada apartado en su fila: icono, nombre y lo que hay dentro. */
const TRAZO = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const APARTADOS: Record<Pestana, { sub: string; icono: JSX.Element }> = {
  Perfil: { sub: "Nombre, año y logros", icono: <svg {...TRAZO}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg> },
  Avisos: { sub: "Lo que toca mirar", icono: <svg {...TRAZO}><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" /><path d="M10 21h4" /></svg> },
  Cuenta: { sub: "Sesión y contraseña", icono: <svg {...TRAZO}><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg> },
  Estudio: { sub: "Rutina y conversaciones", icono: <svg {...TRAZO}><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></svg> },
  Plan: { sub: "Lo que tienes y precios", icono: <svg {...TRAZO}><path d="M4 7h16v12H4z" /><path d="M4 11h16M8 15h3" /></svg> },
  Apariencia: { sub: "Modo nocturno y luz", icono: <svg {...TRAZO}><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></svg> },
};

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

  if (!yo) return <div className="cuenta-cargando"><Skeleton /><Skeleton /></div>;

  const anioTexto = ANIOS.find((a) => a.v === anio)?.t;

  /* REDISEÑO DEL 14 DE OCTUBRE DE 2026 (referencia «Crack»).
     Arriba, el titular en dos tonos con el plan; debajo, la tarjeta negra con
     el CANJE —es como se paga: el código llega por WhatsApp y se mete aquí—
     y las cifras oscuras de saldo, racha y temas. A la derecha, el panel
     claro con los seis apartados como filas: son el submenú de antes, con
     la misma lógica de pestañas. En el teléfono el panel baja entre la
     cabecera y el apartado abierto. Disposición en `pantallas/cuenta.css`. */
  return (
    <div className="sai-cuenta">
      <div className="sai-cuenta-cabeza">
        <h1 className="sai-dos-tonos">
          <span className="sai-dos-tonos-gris">{nombre.trim() ? `${nombre.trim()},` : "Tu cuenta,"}</span>
          <span>{yo.deep ? "plan semestral." : "plan gratis."}</span>
        </h1>
        <p className="sai-cuenta-correo">
          {anioTexto ? `${anioTexto} · ` : ""}{yo.email ?? "Sin sesión"}
        </p>

        {/* LA TARJETA NEGRA: el canje. Es la acción con relleno de Cuenta
            (regla 9), por eso los botones de guardar de abajo van en línea. */}
        {yo.auth && !yo.deep && (
          <form onSubmit={canjear} className="sai-tarjeta-noche sai-cuenta-canje">
            <span className="sai-tarjeta-noche-k">¿Ya tienes tu código?</span>
            <h2 className="sai-tarjeta-noche-t">Canjéalo aquí</h2>
            <p className="sai-tarjeta-noche-sub">
              Lo pides por WhatsApp y te llega un código. Un código, un uso.
            </p>
            <label className="sai-solo-lector" htmlFor="sai-cuenta-codigo">Código</label>
            <div className="sai-cuenta-canje-fila">
              <input
                id="sai-cuenta-codigo"
                className="sai-cuenta-codigo"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                placeholder="SAI-XXXX"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
              />
              <button type="submit" className="btn sai-btn-claro" disabled={enviando || !codigo.trim()}>
                {enviando ? "Canjeando…" : "Canjear código"}
              </button>
            </div>
            {resultado && (
              <p className="sai-cuenta-resultado" role="status" data-ok={resultado.ok ? "si" : undefined}>
                {resultado.mensaje}
              </p>
            )}
            <button type="button" className="sai-cuenta-enlace" onClick={() => setPestana("Plan")}>
              ¿No tienes código? Ver los planes
            </button>
          </form>
        )}
        {yo.deep && (
          <div className="sai-tarjeta-noche sai-cuenta-canje">
            <span className="sai-tarjeta-noche-k">Tu plan</span>
            <h2 className="sai-tarjeta-noche-t">Tienes el banco completo</h2>
            <p className="sai-tarjeta-noche-sub">
              Las {PREGUNTAS} preguntas y los {masDe(CASOS_CLINICOS)} casos clínicos. El código ya se canjeó y no se puede volver a usar.
            </p>
          </div>
        )}

        <div className="sai-cifras-oscuras sai-cuenta-cifras">
          {yo.auth && (
            <div className="sai-cifra-oscura">
              <span className="sai-cifra-oscura-n">{yo.explicaciones ?? 5}</span>
              <span className="sai-cifra-oscura-k">
                {yo.explicaciones == null ? "explicaciones de cortesía" : yo.explicaciones === 1 ? "explicación con IA" : "explicaciones con IA"}
              </span>
            </div>
          )}
          <div className="sai-cifra-oscura">
            <span className="sai-cifra-oscura-n">{diasSeguidos}</span>
            <span className="sai-cifra-oscura-k">{diasSeguidos === 1 ? "día seguido" : "días seguidos"}</span>
          </div>
          <div className="sai-cifra-oscura">
            <span className="sai-cifra-oscura-n">{practicados}</span>
            <span className="sai-cifra-oscura-k">{practicados === 1 ? "tema practicado" : "temas practicados"}</span>
          </div>
        </div>
      </div>

      {/* ── LOS APARTADOS, COMO FILAS DEL PANEL CLARO ───────────────────────
          Son las pestañas de antes —Cuenta eran diez secciones apiladas y el
          catálogo las repartió en seis—, con la misma lógica: tocar una fila
          abre su apartado. «Notificaciones» se queda fuera: no hay
          notificaciones en esta app. */}
      <aside className="sai-panel-claro sai-cuenta-panel">
        <span className="sai-panel-claro-k" id="sai-cuenta-ajustes-k">Ajustes</span>
        <ul className="sai-lista-filas" role="tablist" aria-labelledby="sai-cuenta-ajustes-k" aria-orientation="vertical">
          {PESTANAS.map((t) => (
            <li key={t} role="presentation">
              <button
                type="button"
                role="tab"
                aria-selected={pestana === t}
                className="sai-lista-fila sai-cuenta-fila"
                data-activa={pestana === t ? "si" : undefined}
                onClick={() => setPestana(t)}
              >
                <span className="sai-lista-fila-ic" aria-hidden="true">{APARTADOS[t].icono}</span>
                <span className="sai-lista-fila-txt">
                  <span className="sai-lista-fila-t">{t}</span>
                  <span className="sai-lista-fila-sub">{APARTADOS[t].sub}</span>
                </span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <div className="sai-cuenta-apartado" role="tabpanel" aria-label={pestana}>

      {pestana === "Perfil" && (
        <>
          {/* La cabecera de perfil del catálogo se fue: el nombre es el
              titular, el año y el correo van debajo y la racha está en las
              cifras oscuras. Aquí queda lo que se edita. */}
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
          <button type="button" className="btn btn-line sai-cuenta-guardar" disabled={guardandoNombre} onClick={guardarNombre}>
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
        <div className="ajuste-acciones">
          {yo.auth ? (
            <button
              type="button"
              className="btn btn-line"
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
            </button>
          ) : (
            <button type="button" className="btn btn-dark" onClick={() => { window.location.href = "/"; }}>
              Iniciar sesión
            </button>
          )}
        </div>
      </Seccion>
      {yo.auth && (
        <Seccion
          titulo="Contraseña"
          descripcion="Entrar con código siempre funciona. La contraseña es un atajo: te ahorra esperar el correo cada vez."
        >
          <form onSubmit={guardarClave} className="ajuste-form">
            <TextField
              label="Nueva contraseña"
              type="password"
              value={clave}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setClave(e.target.value)}
              placeholder="••••••••"
              help={`Mínimo ${MINIMO_CLAVE} caracteres.`}
              autoComplete="new-password"
            />
            <div className="ajuste-acciones">
              <button
                type="submit"
                className="btn btn-line"
                disabled={guardandoClave || clave.length < MINIMO_CLAVE}
              >
                {guardandoClave ? "Guardando…" : "Guardar contraseña"}
              </button>
            </div>
          </form>
          {claveLista && (
            <div className="ajuste-resultado">
              <FeedbackState tone={claveLista.startsWith("Listo") ? "correcto" : "revisar"}>
                {claveLista}
              </FeedbackState>
            </div>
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
            <div className="ajuste-acciones">
              <button
                type="button"
                className="btn btn-line"
                onClick={() => {
                  void borrarProgreso();
                  setPracticados(0);
                  setDiasSeguidos(0);
                  setConfirmando(false);
                  setBorrado(true);
                }}
              >
                Sí, borrar todo
              </button>
              <Button variant="texto" className="sai-boton-quieto" size="medio" onClick={() => setConfirmando(false)}>
                Cancelar
              </Button>
            </div>
          </div>
        )}
        {borrado && (
          <div className="ajuste-resultado">
            <FeedbackState tone="correcto">
              Listo, tu avance quedó en blanco.
            </FeedbackState>
          </div>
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
          <button type="button" className="btn btn-line" onClick={onAsistente}>
            Configurar mi asistente
          </button>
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
        <div className="ajuste-rutina">
          {/* Stepper y no Slider: el Slider del sistema es para rangos cortos
              (su default es 1 a 4) y con 5–50 dibuja 46 números apretados. */}
          <div>
            <div className="sai-eyebrow ajuste-rotulo">Meta diaria</div>
            <Stepper
              value={meta}
              unit="reactivos"
              min={5}
              max={50}
              onChange={(v: number) => { setMeta(v); guardarMeta(v); }}
            />
          </div>
          <div>
            <div className="sai-eyebrow ajuste-rotulo">Hora del recordatorio</div>
            <Stepper
              value={hora}
              unit={`:00 h`}
              min={6}
              max={23}
              onChange={(v: number) => { setHora(v); guardarHora(v); }}
            />
            <div className="ajuste-acciones">
              <button type="button" className="btn btn-line" onClick={descargarRecordatorio}>
                Agregar recordatorio a mi calendario
              </button>
            </div>
            <p className="ajuste-nota">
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
          <div className="ajuste-acciones">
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
              <button type="button" className="btn btn-line btn-sm" onClick={onMuro}>
                Pedir más
              </button>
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
        {/* El aire hacia lo de abajo lo ponen los vecinos —el panel de planes
            trae su margen y el aviso el suyo—, así que la fila no necesita uno
            que dependa del plan. */}
        <div className="ajuste-acciones">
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
          <div className="ajuste-planes">
            <Planes
              titulo="Elige hasta dónde quieres llegar"
              entrada="Un pago, sin renovación. El acceso entra por código y no vence antes del parcial."
            />
          </div>
        )}

        {/* El canje subió a la tarjeta negra de arriba: es como se paga y
            no puede quedar escondido dentro de una pestaña. */}
        {yo.deep && (
          <div className="ajuste-resultado">
            <Banner tone="info">
              Tienes el banco completo. El código ya se canjeó y no se puede volver a usar.
            </Banner>
          </div>
        )}
      </Seccion>
      {onGuia && (
        <Seccion
          titulo="Cómo se usa"
          descripcion="Qué hace cada zona, cómo se lee tu nivel y qué entrega cada plan."
        >
          <button type="button" className="btn btn-line" onClick={onGuia}>
            Ver la guía
          </button>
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
        <div className="sai-sangria-seccion ajuste-luz">
          <div className="sai-eyebrow ajuste-rotulo">De qué color es la luz</div>
          <div role="radiogroup" aria-label="Color de la luz" className="ajuste-muestras">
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
          <p className="ajuste-nota">
            Pinta el resplandor del fondo. Los colores que significan algo
            —correcto, atención, lo que infirió la IA— no se mueven.
          </p>
        </div>

      </Seccion>
        </>
      )}

      </div>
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
