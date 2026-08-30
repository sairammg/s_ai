import type { Metadata } from "next";
import { Documento, Apartado } from "@/components/inicio/documento";

export const metadata: Metadata = {
  title: "Aviso de privacidad · s.ai lab",
  description: "Qué datos pido, para qué los uso, y cómo los borro.",
};

/**
 * `/privacidad` — portado de la app FastAPI que sirve `sailab.com.mx`.
 *
 * El texto es de Sairam y va TAL CUAL, con un solo retoque de exactitud
 * marcado abajo: el apartado de dónde viven los datos. Un aviso de privacidad
 * que describe mal dónde están los datos no es un detalle de redacción.
 */
export default function Privacidad() {
  return (
    <Documento
      rotulo="aviso de privacidad"
      titulo="Qué datos pido, para qué, y cómo los borro"
      entrada="Este aviso está escrito para que se entienda, no para cubrirme. Si algo no queda claro, pregúntamelo por WhatsApp y lo corrijo aquí mismo."
      actualizado="29 de agosto de 2026"
    >
      <Apartado titulo="Quién responde por tus datos">
        <p>
          s.ai lab, material de apoyo independiente operado por una persona
          física en Monterrey, Nuevo León, México. El contacto para cualquier
          asunto de este aviso es el mismo por el que se vende:{" "}
          <strong>WhatsApp 81 1009 4890</strong> o <strong>@s.ai_lab</strong>.
        </p>
      </Apartado>

      <Apartado titulo="Qué datos pido">
        <p>Solo estos, y cada uno tiene una razón:</p>
        <ul>
          <li>
            <strong>Nombre y teléfono</strong>, cuando apartas tu lugar en la
            página. Sirven para escribirte por WhatsApp, mandarte los datos de
            pago y entregarte tu clave.
          </li>
          <li>
            <strong>Correo electrónico</strong>, cuando creas tu cuenta en la
            app. Es tu identificador para entrar y el único modo de recuperar
            tu acceso.
          </li>
          <li>
            <strong>Tu actividad de práctica</strong> dentro de la app: qué
            temas resolviste, cuántos aciertos y en qué día. De ahí sale tu
            dominio y tu racha; sin eso la app no puede decirte en qué fallas.
          </li>
        </ul>
        <p>
          <strong>No pido datos sensibles.</strong> Nada de matrícula,
          promedio, CURP, RFC, dirección ni datos de salud. Tampoco guardo tus
          datos bancarios: el pago es por transferencia y esa operación ocurre
          en tu banco, no aquí.
        </p>
      </Apartado>

      <Apartado titulo="Para qué los uso">
        <ul>
          <li>Contactarte para concretar la compra y entregarte tu acceso.</li>
          <li>
            Que puedas entrar a tu cuenta y que tu avance te siga entre
            dispositivos.
          </li>
          <li>Darte soporte cuando algo no funciona.</li>
        </ul>
        <p>
          No mando publicidad, no vendo tu información y no la comparto con tu
          escuela, tus profesores ni con nadie más.
        </p>
      </Apartado>

      <Apartado titulo="Dónde viven y quién más los toca">
        {/*
          EL ÚNICO RETOQUE DE ESTE DOCUMENTO.

          Decía que en Supabase están «las cuentas y el avance». Desde que el
          formulario de apartar lugar dejó de vivir en la app de Python, el
          nombre y el teléfono de quien aparta TAMBIÉN se guardan ahí — antes
          solo existían como mensaje de Telegram. Un aviso de privacidad que no
          nombra dónde está un dato es justo el tipo de imprecisión que no se
          puede dejar pasar, así que la frase se amplía.
        */}
        <p>
          Los datos viven en un servidor propio en México y en{" "}
          <strong>Supabase</strong>, que es la base de datos donde están las
          cuentas, el avance y los datos de contacto de quien aparta su lugar.
          Además:
        </p>
        <ul>
          <li>
            <strong>Telegram</strong> recibe un aviso interno cuando alguien
            aparta su lugar. Ese aviso incluye tu nombre y tu teléfono, y solo
            llega a mi teléfono.
          </li>
          <li>
            <strong>Anthropic</strong> procesa el mapa de estudio con IA, si lo
            pides. Se le mandan los nombres de los temas y tus porcentajes de
            dominio; no se le manda tu nombre, tu correo ni tu teléfono.
          </li>
        </ul>
        <p>
          Son proveedores que tratan los datos por encargo mío para que el
          servicio funcione. No les vendo nada ni les autorizo a usarlos para
          lo suyo.
        </p>
      </Apartado>

      <Apartado titulo="Cuánto los conservo">
        <p>
          Tu cuenta y tu avance, mientras tengas acceso. Los datos de contacto
          de quien apartó lugar y no compró, hasta el final del semestre
          agosto–diciembre 2026. Después se borran.
        </p>
      </Apartado>

      <Apartado titulo="Tus derechos">
        <p>
          Puedes pedirme en cualquier momento que te diga qué tengo tuyo, que
          lo corrija, que lo borre o que deje de usarlo — son los derechos ARCO
          de la Ley Federal de Protección de Datos Personales en Posesión de
          los Particulares. Se piden por WhatsApp o por Instagram, con una
          frase basta. Contesto en menos de cinco días hábiles y no cobro por
          hacerlo.
        </p>
        <p>
          Si pides que borre todo, se borra todo: cuenta, avance y datos de
          contacto. Eso cancela tu acceso, y es irreversible.
        </p>
      </Apartado>

      <Apartado titulo="Cambios">
        <p>
          Si cambia algo de lo anterior, se actualiza esta página y cambia la
          fecha de arriba. Si el cambio es de fondo, te aviso por el mismo
          WhatsApp.
        </p>
      </Apartado>
    </Documento>
  );
}
