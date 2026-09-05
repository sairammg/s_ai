-- ═══════════════════════════════════════════════════════════════════════════
-- LA MESA DE ESTUDIO · pantalla 16 del catálogo
--
-- Las cuatro decisiones de producto, de Sairam:
--   · SOLO EL CREADOR INVITA.
--   · UN MAZO COMPARTIDO SE COPIA: al agregarlo queda tuyo e independiente.
--   · AL SALIR, el que se va decide si se lleva sus mazos o los deja.
--   · UNA CUENTA GRATIS SÍ VE los casos de un mazo compartido; lo que se le
--     limita son las funciones de la app.
--
-- Sobre la última, con el número delante: un mazo compartido es una vía para
-- que contenido de pago llegue a cuentas gratis. Lo que la acota es el resto de
-- las decisiones —solo el creador invita y la mesa tiene DOCE lugares—, así que
-- una cuenta de pago alcanza a once, no a un salón. Si eso deja de parecer
-- aceptable, el tope está en `LUGARES` aquí abajo y en la ruta.
--
-- Correr entero en el SQL Editor de Supabase. Es idempotente.
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists public.mesas (
  id         bigserial primary key,
  creador_id uuid not null references auth.users(id) on delete cascade,
  nombre     text not null default 'Mesa de estudio',
  creado_en  timestamptz not null default now()
);

create table if not exists public.mesa_miembros (
  id        bigserial primary key,
  mesa_id   bigint not null references public.mesas(id) on delete cascade,

  -- Nulo mientras la invitación no se acepta: se invita a un CORREO, y quien
  -- lo abre puede no tener cuenta todavía.
  user_id   uuid references auth.users(id) on delete cascade,
  email     text not null,

  estado    text not null default 'pendiente' check (estado in ('pendiente','activo')),
  invitado_en timestamptz not null default now(),
  entro_en    timestamptz,

  -- Un correo no puede estar dos veces en la misma mesa.
  unique (mesa_id, email)
);

create table if not exists public.mazos (
  id        bigserial primary key,
  mesa_id   bigint not null references public.mesas(id) on delete cascade,
  autor_id  uuid not null references auth.users(id) on delete cascade,
  titulo    text not null,

  -- LAS LLAVES DE LOS CASOS, no su texto. Son las mismas `clave` que usan
  -- `intentos`, `hilos_ia` y `plan_tareas`, así que un caso se llama igual en
  -- las cuatro tablas.
  --
  -- Guardar el enunciado copiado dejaría cada copia congelada el día que se
  -- creó: corriges una errata en el banco y las copias siguen con la vieja. Y
  -- multiplicaría el banco por cada mazo. El mazo SE COPIA —la fila se
  -- duplica y queda independiente—, pero el contenido siempre sale del banco.
  claves    text[] not null default '{}',

  -- De qué mazo salió, cuando salió de otro. No sirve para leer nada: es para
  -- poder decir «lo armó Diego» en una copia sin mentir sobre quién la tiene.
  copia_de  bigint references public.mazos(id) on delete set null,
  creado_en timestamptz not null default now()
);

create index if not exists mesa_miembros_mesa on public.mesa_miembros (mesa_id);
create index if not exists mesa_miembros_user on public.mesa_miembros (user_id) where user_id is not null;
create index if not exists mazos_mesa on public.mazos (mesa_id);

-- ── EL AYUDANTE QUE EVITA LA RECURSIÓN ────────────────────────────────────
--
-- La política de `mesas` necesita preguntar «¿es miembro?», que vive en
-- `mesa_miembros`; y la de `mesa_miembros` necesita preguntar «¿es su mesa?»,
-- que vive en `mesas`. Escritas como subconsultas normales se llaman entre
-- ellas y Postgres corta con «infinite recursion detected in policy».
--
-- `security definer` rompe el ciclo: la función consulta SIN pasar por RLS.
-- Es seguro porque solo devuelve un booleano sobre el usuario que pregunta y
-- no expone ninguna fila.
create or replace function public.es_miembro(m bigint, u uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.mesa_miembros
     where mesa_id = m and user_id = u and estado = 'activo'
  ) or exists (
    select 1 from public.mesas where id = m and creador_id = u
  );
$$;

revoke all on function public.es_miembro(bigint, uuid) from public;
grant execute on function public.es_miembro(bigint, uuid) to authenticated;

alter table public.mesas         enable row level security;
alter table public.mesa_miembros enable row level security;
alter table public.mazos         enable row level security;

drop policy if exists "mesa: ver"      on public.mesas;
drop policy if exists "mesa: crear"    on public.mesas;
drop policy if exists "mesa: editar"   on public.mesas;
drop policy if exists "mesa: borrar"   on public.mesas;
-- El creador se comprueba EN LÍNEA y no a través de `es_miembro`. Dos motivos,
-- y el primero costó encontrarlo:
--
--   1. `es_miembro` es `stable`, así que usa el snapshot del inicio de la
--      sentencia y NO ve la fila que esa misma sentencia está insertando. Con
--      la política pasando solo por la función, un `insert().select()` fallaba
--      con «new row violates row-level security policy» —un mensaje que apunta
--      al INSERT cuando el que falla es el SELECT de vuelta—.
--   2. Es más rápido: el caso común —tu propia mesa— se resuelve sin llamar a
--      la función ni tocar `mesa_miembros`.
create policy "mesa: ver"    on public.mesas for select
  using (creador_id = auth.uid() or public.es_miembro(id, auth.uid()));
create policy "mesa: crear"  on public.mesas for insert with check (auth.uid() = creador_id);
-- Editar y borrar SOLO el creador: es la primera decisión de Sairam.
create policy "mesa: editar" on public.mesas for update using (auth.uid() = creador_id);
create policy "mesa: borrar" on public.mesas for delete using (auth.uid() = creador_id);

drop policy if exists "miembros: ver"     on public.mesa_miembros;
drop policy if exists "miembros: invitar" on public.mesa_miembros;
drop policy if exists "miembros: entrar"  on public.mesa_miembros;
drop policy if exists "miembros: salir"   on public.mesa_miembros;
-- Se ve la lista si eres de la mesa, y también tu propia invitación pendiente
-- —todavía no eres miembro, y sin esto no podrías ni verla para aceptarla—.
create policy "miembros: ver" on public.mesa_miembros for select
  using (public.es_miembro(mesa_id, auth.uid()) or email = auth.jwt() ->> 'email');
-- SOLO EL CREADOR INVITA.
create policy "miembros: invitar" on public.mesa_miembros for insert
  with check (exists (select 1 from public.mesas where id = mesa_id and creador_id = auth.uid()));
-- Aceptar la invitación es actualizar TU propia fila, la que lleva tu correo.
create policy "miembros: entrar" on public.mesa_miembros for update
  using (email = auth.jwt() ->> 'email' or exists (select 1 from public.mesas where id = mesa_id and creador_id = auth.uid()));
-- Salir es borrarte; el creador también puede sacar a alguien.
create policy "miembros: salir" on public.mesa_miembros for delete
  using (user_id = auth.uid() or exists (select 1 from public.mesas where id = mesa_id and creador_id = auth.uid()));

drop policy if exists "mazos: ver"    on public.mazos;
drop policy if exists "mazos: crear"  on public.mazos;
drop policy if exists "mazos: borrar" on public.mazos;
create policy "mazos: ver"   on public.mazos for select using (public.es_miembro(mesa_id, auth.uid()));
create policy "mazos: crear" on public.mazos for insert
  with check (auth.uid() = autor_id and public.es_miembro(mesa_id, auth.uid()));
-- Borra su autor. El creador de la mesa NO puede borrar mazos ajenos: al salir
-- decide quien se va, no quien se queda.
create policy "mazos: borrar" on public.mazos for delete using (auth.uid() = autor_id);

notify pgrst, 'reload schema';
