"use client";

import * as React from "react";
import { Button } from "@/components/sai";
import { BotonVivo } from "@/components/app/boton-vivo";
import { JuegoPistas, type Resultado } from "@/components/app/juego-pistas";
import { FARMACOS, type Farmaco } from "@/lib/farmacos";
import { farmacoDelDia, pistasDe } from "@/lib/farmadle";
import { registrarIntento } from "@/lib/progreso";

/**
 * ══════════════════════════════════════════════════════════════════════════
 * FARMADLE — adivina el fármaco, pista a pista
 * ══════════════════════════════════════════════════════════════════════════
 *
 * ── Qué sustituye ─────────────────────────────────────────────────────────
 *
 * Una rejilla tipo Wordle: tirabas con un fármaco cualquiera y te decía,
 * columna por columna, qué tenía en común con el secreto. Sairam lo probó y
 * dijo «no se entiende, es ambiguo a pesar de tener instrucciones».
 *
 * El problema no era la explicación. Para jugar aquello había que saberse YA
 * el mecanismo, la vía y el efecto adverso de un fármaco que eliges tú, para
 * deducir los de otro que no conoces. Es un juego de eliminación para quien ya
 * domina el temario — lo contrario de lo que necesita quien está estudiando. Y
 * encima traía tres filtros (del día / libre, parcial, asesinos) que había que
 * entender antes de empezar.
 *
 * Ahora: las pistas se dan, de vaga a evidente, y solo hay que nombrarlo.
 * Cero filtros. Ningún concepto que aprender antes de jugar.
 *
 * ── Lo que se conserva del anterior ───────────────────────────────────────
 *
 * El fármaco del día, para que sea el mismo para todos, y `TEMA_DE_SISTEMA`,
 * que traduce el sistema del fármaco al tema del banco para que el intento
 * cuente en el dominio. Ese mapa costó escribirlo y sigue siendo correcto.
 */

/** El sistema del fármaco no se llama igual que el tema del temario. */
const TEMA_DE_SISTEMA: Record<string, string> = {
  "Autónomo": "Sistema autónomo",
  "SNC": "Sistema nervioso central",
  "Dolor/Inflamación": "Dolor e inflamación",
  "Cardiovascular": "Cardiovascular",
  "Sangre": "Sangre y hemostasia",
  "Endocrino": "Endocrino y metabolismo",
  "Respiratorio": "Respiratorio y digestivo",
  "Antimicrobiano": "Antibióticos",
  "Toxicología": "Toxicología general",
};

export function Farmadle({ onSalir }: { onSalir: () => void }) {
  const [objetivo, setObjetivo] = React.useState<Farmaco | null>(() => farmacoDelDia(FARMACOS));
  const [hecho, setHecho] = React.useState<Resultado | null>(null);
  /** Si ya jugó el del día y pidió otro, deja de ser «el de hoy». */
  const [delDia, setDelDia] = React.useState(true);

  if (!objetivo) return null;

  const pistas = pistasDe(objetivo);

  function resolver(r: Resultado) {
    setHecho(r);
    // Cuenta para el dominio como cualquier otro reactivo. Se registra una vez
    // por partida: el juego no vuelve a llamar a esto al pulsar «otro» porque
    // eso monta una partida nueva con su propio objetivo.
    const tema = TEMA_DE_SISTEMA[objetivo!.sistema];
    if (tema) registrarIntento(tema, r.acerto);
  }

  function otro() {
    // Uno distinto del que acaba de salir, para que «otro» sea otro de verdad.
    const resto = FARMACOS.filter((f) => f.nombre !== objetivo!.nombre);
    setObjetivo(resto[Math.floor(Math.random() * resto.length)]);
    setHecho(null);
    setDelDia(false);
  }

  return (
    <JuegoPistas
      // `key` fuerza el remontaje al cambiar de fármaco: sin él, las pistas
      // abiertas y los fallos del anterior se quedarían en la partida nueva.
      key={objetivo.nombre}
      titulo="farmadle"
      entrada="Se abre una pista, escribes el fármaco. Si no atinas, se abre la siguiente."
      rotulo={delDia ? "el fármaco de hoy" : "otro fármaco"}
      pistas={pistas}
      formas={[objetivo.nombre, ...(objetivo.alias ?? [])]}
      pregunta="¿Qué fármaco es?"
      marcador="Escribe el fármaco"
      // Los 28 del banco. Se incluyen los alias porque quien escribe
      // «epinefrina» tiene que ver «Adrenalina»: el desplegable ayuda a
      // ESCRIBIR, y ahí es justo donde alguien se atasca.
      candidatos={FARMACOS.flatMap((f) => [f.nombre, ...(f.alias ?? [])])}
      resuelto={!!hecho}
      onResolver={resolver}
      onSalir={onSalir}
    >

      <p className="sai-dx-veredicto" data-acierto={hecho?.acerto ? "si" : undefined}>
        {hecho?.acerto ? "Le atinaste: " : "Era: "}
        <b>{objetivo.nombre}</b>
        {hecho?.acerto && (
          <span className="sai-dx-conteo">
            {" · "}con {hecho.pistasUsadas} {hecho.pistasUsadas === 1 ? "pista" : "pistas"}
          </span>
        )}
      </p>

      {/* La ficha entera al terminar. Es lo que el juego estuvo destapando de
          una en una: verla junta es lo que la fija. Y las pistas que NO llegó a
          gastar aparecen aquí, que si no se quedaría sin saber lo que se
          ahorró. */}
      <dl className="sai-fd-ficha">
        {[
          ["Familia", objetivo.clase],
          ["Sistema", objetivo.sistema],
          ["Mecanismo", objetivo.mecanismo],
          ["Indicación", objetivo.indicacion],
          ["Vía", objetivo.via],
          ["Efectos adversos", objetivo.efectoAdverso],
        ].map(([k, v]) => (
          <div key={k} className="sai-fd-fila">
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>

      <div className="sai-dx-acciones">
        <BotonVivo tono="tinta" onClick={otro} texto="Jugar otro" />
        <Button variant="texto" className="sai-boton-quieto" onClick={onSalir}>Salir</Button>
      </div>

      {delDia && <p className="sai-dx-manana">Mañana sale otro fármaco del día.</p>}
    </JuegoPistas>
  );
}

/**
 * Lo que solo tiene este juego: la ficha del final. El cuerpo —línea de
 * avance, pistas apiladas, campo y fallos— vive en `juego-pistas.tsx`.
 *
 * Sin comillas invertidas: esto es una plantilla literal y una comilla
 * invertida la cerraría a media hoja. La convención son las angulares.
 */
