"use client";

import * as React from "react";
import {
  armarAvisos, avisarCuenta, cuando, leerLeidos, marcarLeidos, fechaUltimoDiagnostico,
  sinLeer, type Aviso, type FalloPendiente,
} from "@/lib/avisos";
import { diasDeSemana, type Tarea } from "@/lib/plan";
import { cargarProgreso, leerProgreso, leerDias } from "@/lib/progreso";
import { comprobarRespuesta, motivoDeError, EstadoFallo, type MotivoFallo } from "@/components/app/fallo";
import { Skeleton } from "@/components/sai";
import type { Zona } from "@/lib/zonas";

/**
 * AVISOS · pantalla 12 del catálogo.
 *
 * Va de pestaña en Ajustes y no de zona en el riel, porque es donde el propio
 * catálogo la pone: su ficha lleva la etiqueta «Cuenta». Y porque el riel son
 * las ocho zonas que se aprobaron, y una novena por esto no lo vale.
 *
 * El porqué de que los avisos se deriven —y los dos del catálogo que no se
 * pueden derivar— está en `lib/avisos.ts`.
 */
export function Avisos({ onZona }: { onZona?: (z: Zona) => void }) {
  const [avisos, setAvisos] = React.useState<Aviso[] | null>(null);
  const [fallo, setFallo] = React.useState<MotivoFallo | null>(null);

  const cargar = React.useCallback(() => {
    setFallo(null);
    const semana = diasDeSemana(0);
    Promise.all([
      cargarProgreso().catch(() => {}),
      fetch("/api/progreso?fallados=1").then(comprobarRespuesta).then((r) => r.json())
        .then((d: { fallados: FalloPendiente[] }) => d.fallados ?? [])
        .catch(() => [] as FalloPendiente[]),
      /* El plan solo se LEE: pedir la reconciliación desde aquí escribiría
         tareas por abrir los ajustes, que no es donde uno espera que su plan
         cambie. */
      fetch(`/api/plan?dias=${semana.join(",")}`, { cache: "no-store" })
        .then(comprobarRespuesta).then((r) => r.json())
        .then((d: { tareas: Tarea[] }) => d.tareas ?? [])
        .catch(() => [] as Tarea[]),
    ])
      .then(([, fallados, tareas]) => {
        const lista = armarAvisos({
          fallados,
          tareas,
          dias: leerDias(),
          progreso: leerProgreso(),
          ultimoDiagnostico: fechaUltimoDiagnostico(),
          leidos: leerLeidos(),
        });
        setAvisos(lista);
        avisarCuenta(sinLeer(lista));
      })
      .catch((e) => setFallo(motivoDeError(e)));
  }, []);

  React.useEffect(cargar, [cargar]);

  function abrir(a: Aviso) {
    if (!a.leido) {
      marcarLeidos([a.clave]);
      setAvisos((as) => {
        const nueva = (as ?? []).map((x) => (x.clave === a.clave ? { ...x, leido: true } : x));
        avisarCuenta(sinLeer(nueva));
        return nueva;
      });
    }
    const zonas: Record<Aviso["destino"], Zona> = {
      fallado: "Lo fallado",
      plan: "Plan semanal",
      diagnostico: "Diagnóstico",
      progreso: "Progreso",
    };
    onZona?.(zonas[a.destino]);
  }

  function leerTodo() {
    const pendientes = (avisos ?? []).filter((a) => !a.leido).map((a) => a.clave);
    if (!pendientes.length) return;
    marcarLeidos(pendientes);
    setAvisos((as) => (as ?? []).map((a) => ({ ...a, leido: true })));
    avisarCuenta(0);
  }

  if (fallo) return <EstadoFallo motivo={fallo} que="tus avisos" onReintentar={cargar} />;
  if (avisos == null) {
    return <div className="avisos-cargando"><Skeleton /><Skeleton /><Skeleton /></div>;
  }

  const pendientes = avisos.filter((a) => !a.leido).length;

  return (
    <>
      <div className="avisos-cabeza">
        <h3 className="h-sm">
          {pendientes ? `${pendientes} sin leer` : "Todo leído"}
        </h3>
        {pendientes > 0 && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={leerTodo}>
            Marcar todo como leído
          </button>
        )}
      </div>

      {avisos.length === 0 ? (
        /* Cero avisos NO es un estado roto: quiere decir que no tienes nada
           pendiente, ninguna racha que contar y el diagnóstico al día. Un
           aviso inventado para llenar el hueco enseñaría a ignorarlos. */
        <p className="tiny">
          Nada que avisarte. Cuando falles algo, encadenes tres días o toque
          rehacer el diagnóstico, aparece aquí.
        </p>
      ) : (
        <div className="card card-filas">
          {avisos.map((a) => (
            <button type="button" className="list-row aviso" key={a.clave} onClick={() => abrir(a)}>
              <span className={`dot${a.leido ? " off" : ""}`} aria-hidden />
              <span className="b">
                <span className="h-sm">{a.titulo}</span>
                <span className="p">{a.cuerpo}</span>
              </span>
              <span className="tiny">{cuando(a.dia)}</span>
              {/* El punto es color y nada más, así que el estado se dice con
                  palabras para quien no lo ve. */}
              <span className="sai-solo-lector">{a.leido ? "Leído" : "Sin leer"}</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
