"use client";

import * as React from "react";
import { Button } from "@/components/sai";

/**
 * La bienvenida: «Bienvenido» cambiando de tipografía, y debajo la marca.
 *
 * ── EL RITMO ES EL EFECTO ─────────────────────────────────────────────────
 * La primera versión cambiaba de familia en CADA LETRA tecleada, a 82 ms. Eso
 * no es un cambio de tipografía: es un parpadeo. Nadie alcanza a leer una
 * fuente que dura menos que un pestañeo, así que el trabajo se perdía y solo
 * quedaba el ruido.
 *
 * El «hello» de Apple aguanta cada saludo cerca de 1.2 s y cruza de uno al
 * siguiente con un desvanecido corto. Aquí es lo mismo con familias en vez de
 * idiomas: 580 ms quieto + 280 ms de cruce ≈ 860 ms por tipografía. Da tiempo
 * de verla, que es de lo que se trataba.
 *
 * ── POR QUÉ NO SE TECLEA ADEMÁS ───────────────────────────────────────────
 * Porque son dos efectos peleados. Uno dice «esto lo está escribiendo una
 * máquina» y el otro «mira esta tipografía»; juntos en la misma palabra se
 * cancelan y queda la sensación de que algo va mal. El saludo de Apple no
 * teclea: aparece y cambia.
 *
 * ── POR QUÉ CADA FAMILIA TRAE SU PROPIO TAMAÑO ────────────────────────────
 * «Bienvenido» en Courier mide bastante más que en Georgia al mismo tamaño en
 * píxeles. Sin corregirlo, la palabra pega un salto de ancho en cada cambio y
 * se lee como un error de carga, no como una decisión. Cada familia lleva su
 * factor para que las cinco ocupen aproximadamente lo mismo.
 *
 * Las familias son LOCALES a propósito: una fuente traída de un CDN se cae en
 * silencio —la bloquea el CSP en unos sitios y la red en otros— y el efecto
 * desaparecería sin que nadie se entere. Suisse Intl cierra la serie porque es
 * la de la casa: la palabra aterriza donde vive el resto de la app.
 *
 * ── POR QUÉ SE VE UNA SOLA VEZ ────────────────────────────────────────────
 * `lienzo.css` ya lo dejó escrito: «una animación que se nota en una pantalla
 * de entrada se vuelve un tic al tercer inicio de sesión». Un alumno entra a
 * esto todos los días hasta el parcial. Se marca en el navegador y no vuelve,
 * ni aunque posponga el cuestionario y regrese mañana.
 */

const CLAVE_VISTA = "sai-bienvenida-vista";

/** ¿Ya la vio en este aparato? */
export function bienvenidaPendiente(): boolean {
  try { return localStorage.getItem(CLAVE_VISTA) !== "1"; } catch { return false; }
}

function marcarVista() {
  try { localStorage.setItem(CLAVE_VISTA, "1"); } catch {}
}

/**
 * Las cinco voces. `escala` corrige el ancho de cada familia para que la
 * palabra no salte; se midió a ojo sobre «Bienvenido», que es la única
 * palabra que va a pasar por aquí.
 */
const VOCES: { familia: string; escala: number }[] = [
  { familia: 'Georgia, "Times New Roman", serif', escala: 1 },
  { familia: '"Courier New", ui-monospace, monospace', escala: 0.78 },
  { familia: '"Palatino Linotype", "Book Antiqua", Palatino, serif', escala: 1 },
  { familia: '"Trebuchet MS", "Segoe UI", sans-serif', escala: 1.02 },
  // La de la casa. Siempre al final: la palabra aterriza donde vive la app.
  { familia: "var(--sai-tipo-familia)", escala: 1 },
];

/**
 * El compás. Quieto + cruce ≈ 1.02 s por tipografía, cerca del 1.2 s con que
 * Apple aguanta cada saludo.
 *
 * El cruce ENCABALGA: la que se va y la que llega conviven esos 320 ms. La
 * primera versión desvanecía a cero y luego entraba, así que la palabra se
 * quedaba en blanco un tercio del tiempo — cuatro parpadeos en cuatro
 * segundos. Encabalgado nunca hay pantalla vacía, que es lo que hace que se
 * lea como un relevo y no como un fallo.
 */
const QUIETO = 700;
const CRUCE = 320;

export function Bienvenida({ onSeguir }: { onSeguir: () => void }) {
  const [voz, setVoz] = React.useState(0);
  /** La que se está yendo, mientras dura el cruce. `null` el resto del tiempo. */
  const [saliente, setSaliente] = React.useState<number | null>(null);
  /** Ya aterrizó en la tipografía de la casa: aparece lo de abajo. */
  const [listo, setListo] = React.useState(false);

  React.useEffect(() => {
    marcarVista();

    // Quien pidió menos movimiento recibe la palabra ya puesta, en la
    // tipografía de la casa. El efecto se salta entero, no se acelera: una
    // versión rápida de algo que marea sigue mareando.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVoz(VOCES.length - 1);
      setListo(true);
      return;
    }

    const relojes: ReturnType<typeof setTimeout>[] = [];
    let i = 0;
    const paso = () => {
      if (i >= VOCES.length - 1) { setListo(true); return; }
      const iba = i;
      i += 1;
      setSaliente(iba);
      setVoz(i);
      // La saliente se retira del DOM cuando termina su animación, no antes:
      // quitarla en el mismo cuadro cancelaría el encabalgado.
      relojes.push(setTimeout(() => setSaliente(null), CRUCE));
      relojes.push(setTimeout(paso, QUIETO + CRUCE));
    };
    relojes.push(setTimeout(paso, QUIETO));
    return () => relojes.forEach(clearTimeout);
  }, []);

  /**
   * Saltárselo. Quien ya lo vio —o quien simplemente tiene prisa— no debería
   * tener que esperar cuatro segundos para poder tocar algo. Un efecto de
   * entrada del que no se puede salir es una puerta que se traba.
   */
  function saltar() {
    if (listo) return;
    setVoz(VOCES.length - 1);
    setSaliente(null);
    setListo(true);
  }

  const cuerpo = (i: number) => ({
    fontFamily: VOCES[i].familia,
    fontSize: `calc(var(--sai-saludo-cuerpo) * ${VOCES[i].escala})`,
  });

  return (
    <main
      className="sai-armazon sai-bienvenida"
      onClick={saltar}
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "32px 20px 44px",
        textAlign: "center",
      }}
    >
      {/* El texto del DOM NO cambia: solo cambia `font-family`. Así un lector
          de pantalla lo anuncia una vez y no cinco veces seguidas, que es lo
          que pasaba con la versión que tecleaba letra por letra. */}
      {/* El nombre accesible sale del `aria-label` y los tramos van ocultos:
          si no, un lector de pantalla leería «Bienvenido» dos veces durante
          cada cruce, que son ocho veces en cuatro segundos. */}
      <h1
        className="sai-saludo"
        aria-label="Bienvenido"
        style={{
          margin: 0,
          fontWeight: 400,
          letterSpacing: "-.03em",
          lineHeight: 1.1,
          color: "var(--sai-color-tinta)",
        }}
      >
        {saliente !== null && (
          <span key={`sale-${saliente}`} className="sai-saludo-voz sale" aria-hidden style={cuerpo(saliente)}>
            Bienvenido
          </span>
        )}
        <span key={`entra-${voz}`} className="sai-saludo-voz entra" aria-hidden style={cuerpo(voz)}>
          Bienvenido
        </span>
      </h1>

      <p
        className={listo ? "sai-bienvenida-entra visible" : "sai-bienvenida-entra"}
        style={{ margin: "14px 0 0", fontSize: "clamp(17px, 3.2vw, 24px)", letterSpacing: "-.02em", color: "var(--sai-color-tinta)" }}
      >
        a <b style={{ fontWeight: 500 }}>s.ai lab</b>
      </p>

      <p
        className={listo ? "sai-bienvenida-entra visible" : "sai-bienvenida-entra"}
        style={{ margin: "18px 0 0", fontSize: 15, color: "var(--sai-color-apagado)", maxWidth: "44ch" }}
      >
        Antes de empezar, unas preguntas para dejarlo a tu manera.
      </p>

      <div className={listo ? "sai-bienvenida-entra visible" : "sai-bienvenida-entra"} style={{ marginTop: 32 }}>
        <Button
          variant="primaria"
          onClick={(e) => { e.stopPropagation(); onSeguir(); }}
        >
          Empezar
        </Button>
      </div>

      <style>{`
        .sai-bienvenida { --sai-saludo-cuerpo: clamp(40px, 9vw, 84px); }

        /* Alto fijo en em: las cinco familias tienen alturas distintas y sin
           esto la palabra —y todo lo de abajo— brincaría en cada cambio. */
        .sai-saludo {
          display: grid;
          place-items: center;
          min-height: calc(var(--sai-saludo-cuerpo) * 1.24);
        }
        /* Las dos capas comparten celda, así que se cruzan encima de la misma
           línea en vez de empujarse. */
        .sai-saludo-voz {
          grid-area: 1 / 1;
          display: inline-block;
          white-space: nowrap;
        }
        .sai-saludo-voz.entra {
          animation: sai-voz-entra ${CRUCE}ms var(--sai-curva) both;
        }
        .sai-saludo-voz.sale {
          animation: sai-voz-sale ${CRUCE}ms var(--sai-curva) both;
        }
        @keyframes sai-voz-entra {
          from { opacity: 0; transform: translateY(10px) }
          to   { opacity: 1; transform: none }
        }
        @keyframes sai-voz-sale {
          from { opacity: 1; transform: none }
          to   { opacity: 0; transform: translateY(-10px) }
        }

        .sai-bienvenida-entra {
          opacity: 0;
          transition: opacity .5s var(--sai-curva);
        }
        .sai-bienvenida-entra.visible { opacity: 1; }

        @media (prefers-reduced-motion: reduce) {
          .sai-saludo-voz { animation: none; }
          .sai-bienvenida-entra { transition: none; }
        }
      `}</style>
    </main>
  );
}
