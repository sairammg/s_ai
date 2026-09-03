-- ============================================================
-- s_ai — las notas del alumno
-- Ejecuta esto en: Supabase → SQL Editor → New query → Run
-- No requiere ninguna otra tabla.
--
-- LAS ESCRIBE EL ALUMNO, no la IA. Es la decisión de producto de la que
-- colgaba esta tabla: si las generara la IA harían falta una ruta de
-- generación, saldo y un modelo; escritas a mano solo hacen falta un campo de
-- texto y dónde guardarlo.
--
-- El cuerpo se guarda como TEXTO PLANO y no como HTML ni bloques: la promesa
-- de la pantalla es «para consultarse en dos minutos, no para imprimirse», y
-- un editor con formato invita justo a lo contrario. Los párrafos se separan
-- con un renglón en blanco, como se escribe en cualquier sitio.
-- ============================================================

create table if not exists public.notas (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,

  titulo text not null default '',

  -- El tema del banco al que pertenece, si el alumno lo eligió. Es texto y no
  -- una llave foránea a propósito: el banco vive en el repo, no en la base, y
  -- una nota no debe romperse porque un tema se renombre.
  tema text,

  cuerpo text not null default '',

  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

-- Listar «mis notas, la más reciente primero», que es el único orden con el
-- que se lee esta pantalla.
create index if not exists notas_user_recientes
  on public.notas (user_id, actualizado_en desc);

alter table public.notas enable row level security;

-- Cada quien las suyas. Aquí no hay nada que proteger del propio alumno —son
-- sus notas—, así que las cuatro políticas son la misma condición.
drop policy if exists "notas propias (select)" on public.notas;
create policy "notas propias (select)" on public.notas
  for select using (auth.uid() = user_id);

drop policy if exists "notas propias (insert)" on public.notas;
create policy "notas propias (insert)" on public.notas
  for insert with check (auth.uid() = user_id);

drop policy if exists "notas propias (update)" on public.notas;
create policy "notas propias (update)" on public.notas
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "notas propias (delete)" on public.notas;
create policy "notas propias (delete)" on public.notas
  for delete using (auth.uid() = user_id);

notify pgrst, 'reload schema';
