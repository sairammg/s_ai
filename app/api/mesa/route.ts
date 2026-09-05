import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { LUGARES, CASOS_POR_MAZO } from "@/lib/mesa";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * LA MESA DE ESTUDIO · pantalla 16 del catálogo.
 *
 * GET    → tu mesa con sus miembros y mazos, y las invitaciones que te esperan.
 * POST   → según `accion`: crear, invitar, entrar, copiar un mazo, guardar uno.
 * DELETE → salir de la mesa, sacar a alguien, o borrar un mazo tuyo.
 *
 * ── Por qué una sola ruta con `accion` ───────────────────────────────────
 *
 * Son seis operaciones sobre TRES tablas que solo tienen sentido juntas: no se
 * invita a nadie sin mesa, ni se copia un mazo sin ser miembro. Seis archivos
 * repetirían seis veces la misma comprobación de pertenencia, y esa es
 * justamente la que no se puede equivocar.
 *
 * ── LO QUE DE VERDAD PROTEGE ESTO NO ESTÁ AQUÍ ───────────────────────────
 *
 * Las cuatro decisiones de producto viven en las POLÍTICAS de la base
 * (`supabase/mesa.sql`), no en estas comprobaciones. Aquí se validan para dar
 * errores legibles y para no gastar viajes; allá se cumplen aunque alguien
 * llame a la API con su propia herramienta. Si las dos discrepan, manda la
 * base — y eso es lo correcto.
 */

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Mazo = { id: number; autor_id: string; titulo: string; claves: string[]; copia_de: number | null };

export async function GET() {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  /* La RLS ya filtra: solo salen las mesas donde eres creador o miembro
     activo. Se pide la primera porque hoy un alumno tiene una. */
  const { data: mesas, error } = await supabase
    .from("mesas")
    .select("id, creador_id, nombre, creado_en")
    .order("creado_en", { ascending: true })
    .limit(1);
  if (error) return NextResponse.json({ error: "consulta", detalle: error.message }, { status: 500 });

  /* Las invitaciones que te esperan salen aunque NO seas miembro todavía: la
     política deja ver la fila cuyo correo es el tuyo. Sin esto no habría cómo
     enterarse de que te invitaron. */
  const { data: invitaciones } = await supabase
    .from("mesa_miembros")
    .select("id, mesa_id, email, estado")
    .eq("email", user.email ?? "")
    .eq("estado", "pendiente");

  const mesa = mesas?.[0];
  if (!mesa) {
    return NextResponse.json(
      { mesa: null, invitaciones: invitaciones ?? [] },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const [{ data: miembros }, { data: mazos }] = await Promise.all([
    supabase
      .from("mesa_miembros")
      .select("id, user_id, email, estado, invitado_en, entro_en")
      .eq("mesa_id", mesa.id)
      .order("invitado_en", { ascending: true }),
    supabase
      .from("mazos")
      .select("id, autor_id, titulo, claves, copia_de, creado_en")
      .eq("mesa_id", mesa.id)
      .order("creado_en", { ascending: false }),
  ]);

  return NextResponse.json(
    {
      mesa,
      /* `soyCreador` lo decide el SERVIDOR y no la pantalla: es lo que habilita
         invitar, y una pantalla que lo dedujera podría enseñar el botón a quien
         no puede usarlo. */
      soyCreador: mesa.creador_id === user.id,
      yo: user.id,
      miembros: miembros ?? [],
      mazos: (mazos ?? []) as Mazo[],
      lugares: LUGARES,
      invitaciones: invitaciones ?? [],
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function POST(req: NextRequest) {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  let c: Record<string, unknown>;
  try { c = await req.json(); } catch { return NextResponse.json({ error: "json_invalido" }, { status: 400 }); }

  switch (c.accion) {
    case "crear": {
      const nombre = typeof c.nombre === "string" && c.nombre.trim()
        ? c.nombre.trim().slice(0, 80) : "Mesa de estudio";
      /*
       * SIN `.select()`, Y NO ES UN CAPRICHO.
       *
       * `insert().select()` hace que PostgREST devuelva la fila nueva, y para
       * devolverla la pasa por la política de SELECT — que es
       * `es_miembro(id, auth.uid())`. Esa función está declarada `stable`, así
       * que trabaja con el snapshot del INICIO de la sentencia y no puede ver
       * la fila que esa misma sentencia acaba de insertar. Devuelve falso, la
       * fila no pasa el SELECT, y PostgREST lo reporta como «new row violates
       * row-level security policy» — un mensaje que apunta al INSERT cuando el
       * que falla es el SELECT de vuelta.
       *
       * Costó un rato encontrarlo: las políticas estaban bien y los permisos
       * también. Se vio al probar el insert SIN el `.select()`, que pasó.
       *
       * La pantalla recarga después de crear, así que la fila de vuelta no
       * hacía falta. La mejora de la política —dejar que el creador vea su
       * propia mesa sin pasar por la función— está en `supabase/mesa.sql`.
       */
      const { error } = await supabase.from("mesas").insert({ creador_id: user.id, nombre });
      if (error) return NextResponse.json({ error: "crear", detalle: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    case "invitar": {
      const mesaId = Number(c.mesa);
      const email = String(c.email ?? "").trim().toLowerCase();
      if (!Number.isInteger(mesaId)) return NextResponse.json({ error: "mesa_invalida" }, { status: 400 });
      if (!CORREO.test(email)) return NextResponse.json({ error: "correo_invalido" }, { status: 400 });
      if (email === (user.email ?? "").toLowerCase()) {
        return NextResponse.json({ error: "eres_tu" }, { status: 400 });
      }

      /* EL TOPE DE LUGARES se cuenta aquí y no en la base, y hay que decirlo:
         una restricción de Postgres no puede contar filas de la misma tabla sin
         un disparador. Así que este es el único de los cuatro límites que NO
         está en las políticas — quien llame a la API con su herramienta podría
         pasarse. Se acepta porque invitar ya exige ser el creador, que sí está
         en la política: como mucho un creador se pasa de lugares en SU mesa. */
      const { count } = await supabase
        .from("mesa_miembros")
        .select("id", { count: "exact", head: true })
        .eq("mesa_id", mesaId);
      if ((count ?? 0) + 1 >= LUGARES) {
        return NextResponse.json({ error: "sin_lugares", lugares: LUGARES }, { status: 409 });
      }

      const { error } = await supabase
        .from("mesa_miembros")
        .insert({ mesa_id: mesaId, email, estado: "pendiente" });
      if (error) {
        // 23505 es la llave única: ese correo ya está invitado.
        const ya = error.code === "23505";
        return NextResponse.json(
          { error: ya ? "ya_invitado" : "invitar", detalle: error.message },
          { status: ya ? 409 : 500 },
        );
      }
      return NextResponse.json({ ok: true });
    }

    case "entrar": {
      /* Aceptar es reclamar TU fila: la que lleva tu correo. El `user_id` se
         pone aquí y no lo manda el cliente, que es lo que impide entrar en la
         mesa de otro poniendo su identificador. */
      const mesaId = Number(c.mesa);
      if (!Number.isInteger(mesaId)) return NextResponse.json({ error: "mesa_invalida" }, { status: 400 });
      const { error } = await supabase
        .from("mesa_miembros")
        .update({ user_id: user.id, estado: "activo", entro_en: new Date().toISOString() })
        .eq("mesa_id", mesaId)
        .eq("email", (user.email ?? "").toLowerCase())
        .eq("estado", "pendiente");
      if (error) return NextResponse.json({ error: "entrar", detalle: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    case "mazo": {
      const mesaId = Number(c.mesa);
      const titulo = String(c.titulo ?? "").trim();
      const claves = Array.isArray(c.claves) ? c.claves.filter((x) => typeof x === "string") : [];
      if (!Number.isInteger(mesaId)) return NextResponse.json({ error: "mesa_invalida" }, { status: 400 });
      if (!titulo) return NextResponse.json({ error: "sin_titulo" }, { status: 400 });
      const { data, error } = await supabase
        .from("mazos")
        .insert({
          mesa_id: mesaId,
          autor_id: user.id,
          titulo: titulo.slice(0, 120),
          claves: (claves as string[]).slice(0, CASOS_POR_MAZO),
          copia_de: null,
        })
        .select("id, autor_id, titulo, claves, copia_de, creado_en")
        .single();
      if (error) return NextResponse.json({ error: "mazo", detalle: error.message }, { status: 500 });
      return NextResponse.json({ mazo: data });
    }

    case "copiar": {
      /* SE COPIA, NO SE REFERENCIA: decisión de Sairam. La copia nace con el
         mismo contenido y queda independiente — si el original se borra, ésta
         sigue. `copia_de` solo sirve para poder decir de dónde salió. */
      const id = Number(c.mazo);
      if (!Number.isInteger(id)) return NextResponse.json({ error: "mazo_invalido" }, { status: 400 });

      // La RLS solo deja leerlo si eres miembro de su mesa.
      const { data: original, error: e1 } = await supabase
        .from("mazos")
        .select("id, mesa_id, titulo, claves")
        .eq("id", id)
        .maybeSingle();
      if (e1) return NextResponse.json({ error: "copiar", detalle: e1.message }, { status: 500 });
      if (!original) return NextResponse.json({ error: "no_existe" }, { status: 404 });

      const { data, error } = await supabase
        .from("mazos")
        .insert({
          mesa_id: original.mesa_id,
          autor_id: user.id,
          titulo: original.titulo,
          claves: original.claves,
          copia_de: original.id,
        })
        .select("id, autor_id, titulo, claves, copia_de, creado_en")
        .single();
      if (error) return NextResponse.json({ error: "copiar", detalle: error.message }, { status: 500 });
      return NextResponse.json({ mazo: data });
    }

    default:
      return NextResponse.json({ error: "accion_desconocida" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "no_auth" }, { status: 401 });

  const p = req.nextUrl.searchParams;

  /* BORRAR UN MAZO. La política solo deja al AUTOR, así que el creador de la
     mesa no puede tocar los ajenos: al salir decide quien se va, no quien se
     queda. */
  const mazo = Number(p.get("mazo"));
  if (Number.isInteger(mazo) && mazo > 0) {
    const { error } = await supabase.from("mazos").delete().eq("id", mazo).eq("autor_id", user.id);
    if (error) return NextResponse.json({ error: "borrar_mazo", detalle: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  /* DISOLVER LA MESA. Solo el creador, y la política de la base lo comprueba
     otra vez. Hacía falta: el creador no puede «salir» —es suya— así que sin
     esto se quedaba con una mesa que no había forma de deshacer. Se lleva por
     delante miembros y mazos, que es lo que dice el `on delete cascade`. */
  if (p.get("disolver")) {
    const id = Number(p.get("mesa"));
    if (!Number.isInteger(id)) return NextResponse.json({ error: "mesa_invalida" }, { status: 400 });
    const { error } = await supabase.from("mesas").delete().eq("id", id).eq("creador_id", user.id);
    if (error) return NextResponse.json({ error: "disolver", detalle: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  /* SALIR DE LA MESA, o sacar a alguien si eres el creador.
     `llevarse=1` borra ADEMÁS los mazos de quien sale: es la tercera decisión
     —el que se va decide—, y por eso lo manda quien se va y no la mesa. */
  const mesaId = Number(p.get("mesa"));
  const email = (p.get("email") ?? "").trim().toLowerCase();
  if (!Number.isInteger(mesaId)) return NextResponse.json({ error: "mesa_invalida" }, { status: 400 });

  const propio = !email || email === (user.email ?? "").toLowerCase();
  if (propio && p.get("llevarse")) {
    const { error } = await supabase.from("mazos").delete().eq("mesa_id", mesaId).eq("autor_id", user.id);
    if (error) return NextResponse.json({ error: "llevarse", detalle: error.message }, { status: 500 });
  }

  const q = supabase.from("mesa_miembros").delete().eq("mesa_id", mesaId);
  const { error } = await (propio ? q.eq("email", (user.email ?? "").toLowerCase()) : q.eq("email", email));
  if (error) return NextResponse.json({ error: "salir", detalle: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
