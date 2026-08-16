-- ============================================================
-- s_ai — intentos de práctica (el progreso del alumno)
-- Ejecuta esto en: Supabase → SQL Editor → New query → Run
--
-- Hasta ahora el progreso vivía en localStorage: quien practicaba en el
-- celular y luego abría la laptop empezaba de cero. Esto lo mueve a la cuenta.
-- ============================================================

create table if not exists public.intentos (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  tema text not null,
  acierto boolean not null,
  -- El día lo manda el navegador, no el servidor: si se derivara de `creado_en`
  -- en UTC, practicar a las 7 de la noche en Monterrey caería en el día
  -- siguiente y la racha se rompería sola.
  dia date,
  -- Marca lo que se subió del registro local al migrar. Ese histórico no trae
  -- fecha: cuenta para el dominio, no para el calendario.
  importado boolean not null default false,
  creado_en timestamptz not null default now()
);

-- La consulta que se hace siempre: todo lo mío, lo más nuevo primero.
create index if not exists intentos_user_creado on public.intentos (user_id, creado_en desc);
create index if not exists intentos_user_dia on public.intentos (user_id, dia);

alter table public.intentos enable row level security;

-- El alumno solo ve y escribe lo suyo. Sin política de update ni delete:
-- un intento no se corrige, y borrar el avance se hace por otra vía.
drop policy if exists "intentos propios (select)" on public.intentos;
create policy "intentos propios (select)" on public.intentos
  for select using (auth.uid() = user_id);

drop policy if exists "intentos propios (insert)" on public.intentos;
create policy "intentos propios (insert)" on public.intentos
  for insert with check (auth.uid() = user_id);

drop policy if exists "intentos propios (delete)" on public.intentos;
create policy "intentos propios (delete)" on public.intentos
  for delete using (auth.uid() = user_id);
