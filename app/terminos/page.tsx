import type { Metadata } from "next";
import { Documento, Apartado } from "@/components/inicio/documento";
import { PLANES, precioLargo } from "@/lib/planes";

export const metadata: Metadata = {
  title: "Términos y condiciones · s.ai lab",
  description: "Qué estás comprando y qué esperar.",
};

/**
 * `/terminos` — portado de la app FastAPI que sirve `sailab.com.mx`.
 *
 * ── EL PRECIO SE ARREGLÓ, Y HAY QUE DECIR POR QUÉ ──────────────────────────
 *
 * El documento en vivo dice «$199 MXN, precio de apertura para la primera
 * generación» y describe UN solo plan. Las dos cosas son falsas desde hace
 * tiempo: `lib/planes.ts` vende el semestre a $299 y el semestre con tutor a
 * $799, y el plan de $199 SE QUITÓ a propósito —el modelo de accesos solo
 * conoce `free` y `deep`, así que no había forma de abrir un parcial y dejar
 * los otros dos cerrados—.
 *
 * Portarlo tal cual habría publicado un precio equivocado en un documento
 * legal, que además contradice lo que la app cobra en el muro de pago. Sairam
 * lo revisó y pidió modificarlo.
 *
 * Los números NO se escriben aquí: salen de `PLANES`, igual que en la portada
 * y en el muro. Ese es justamente el fallo que dejó este documento desfasado
 * —un precio escrito a mano en un cuarto sitio— y repetirlo aquí sería
 * garantizar que vuelva a pasar. Si el precio cambia, esta página cambia sola.
 *
 * El resto del texto va TAL CUAL. Es un documento legal escrito por Sairam.
 */
export default function Terminos() {
  const semestre = PLANES.find((p) => p.id === "semestre")!;
  const conTutor = PLANES.find((p) => p.id === "semestre-ia")!;

  return (
    <Documento
      rotulo="términos y condiciones"
      titulo="Qué estás comprando y qué esperar"
      entrada="Sin letra chica. Si algo de esto te parece injusto, dímelo antes de pagar."
      actualizado="29 de agosto de 2026"
    >
      <Apartado titulo="Qué incluye">
        <p>
          Acceso personal al banco completo de práctica de s.ai lab —los tres
          parciales y el ordinario del semestre agosto–diciembre 2026—: casos
          clínicos, ejercicios de cálculo, flashcards y el diagnóstico de
          dominio. Un solo pago; no hay suscripción ni renovación automática.
        </p>
        <p>
          Sigo agregando y corrigiendo contenido durante el semestre. Lo que se
          agregue en ese periodo entra en tu acceso sin costo.
        </p>
      </Apartado>

      <Apartado titulo="Precio y pago">
        <p>Hay dos planes, y los dos cubren el semestre entero:</p>
        <ul>
          <li>
            <strong>
              {semestre.nombre} — {precioLargo(semestre)}
            </strong>
            . {semestre.que}
          </li>
          <li>
            <strong>
              {conTutor.nombre} — {precioLargo(conTutor)}
            </strong>
            . {conTutor.que}
          </li>
        </ul>
        <p>
          El pago es por transferencia: apartas tu lugar, te mando los datos
          por WhatsApp y, al confirmar que llegó, te mando tu clave. Confirmo
          cada pago a mano, así que si transfieres de madrugada tu acceso queda
          activo por la mañana.
        </p>
      </Apartado>

      <Apartado titulo="Garantía de siete días">
        <p>
          Si dentro de los siete días naturales siguientes a tu pago ves que no
          te está sirviendo, escríbeme por WhatsApp diciéndome qué falló y te
          devuelvo <strong>lo que pagaste, completo</strong>. Sin trámite.
        </p>
        <p>
          Pasados esos siete días no hay devolución, y la razón es simple: para
          entonces ya viste el banco completo, y eso no se regresa. Al aceptar
          la devolución se cancela tu acceso.
        </p>
      </Apartado>

      <Apartado titulo="Qué no puedes hacer">
        <ul>
          <li>
            <strong>Compartir tu cuenta.</strong> El acceso es para una
            persona. Si la clave aparece en dos lugares a la vez, se cancela
            sin devolución.
          </li>
          <li>
            <strong>Copiar, revender o repartir el banco</strong> — capturas
            masivas, exportaciones, PDFs para el grupo. El contenido es mío y
            está protegido por derechos de autor.
          </li>
          <li>Hacerlo pasar por material oficial de una escuela o universidad.</li>
        </ul>
      </Apartado>

      <Apartado titulo="Lo que no te prometo">
        <p>
          No te prometo que apruebes. Esto es material de práctica: te dice en
          qué paso te equivocas y qué temas traes débiles, pero el examen lo
          presentas tú y la calificación depende de cosas que no controlo.
        </p>
        <p>
          Tampoco te prometo que los reactivos sean idénticos a los de tu
          parcial. Están hechos con el formato y la exigencia de un
          examen departamental, y de temas del programa, pero no son el examen.
        </p>
      </Apartado>

      <Apartado titulo="Independencia">
        <p>
          s.ai lab es material de apoyo independiente. No tiene relación
          institucional con ninguna universidad ni facultad, ni está avalado
          por ellas.
        </p>
      </Apartado>

      <Apartado titulo="Interrupciones">
        <p>
          La app puede quedarse fuera de servicio por mantenimiento o por
          fallas del proveedor. Hago lo posible por que sea corto y por avisar.
          Una caída pasajera no da lugar a devolución fuera de los siete días.
        </p>
      </Apartado>

      <Apartado titulo="Tus datos">
        <p>
          Cómo trato tu información está en el{" "}
          <a href="/privacidad">aviso de privacidad</a>.
        </p>
      </Apartado>

      <Apartado titulo="Ley aplicable">
        <p>
          Estos términos se rigen por las leyes de los Estados Unidos
          Mexicanos, y cualquier desacuerdo se resuelve en Monterrey, Nuevo
          León. Antes de llegar ahí, escríbeme: casi todo se arregla por
          WhatsApp.
        </p>
      </Apartado>
    </Documento>
  );
}
