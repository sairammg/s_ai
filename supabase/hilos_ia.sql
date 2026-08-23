-- ============================================================
-- s_ai — las conversaciones con la IA, guardadas
-- Ejecuta esto en: Supabase → SQL Editor → New query → Run
-- REQUIERE haber corrido antes: saldo_ia.sql
--
-- Hasta ahora el hilo vivía en la memoria del navegador: al recargar, o al
-- pasar al siguiente reactivo, se perdía. Con la IA incluida en el plan eso
-- era molesto; con saldo es otra cosa — el alumno PAGÓ esas explicaciones, y
-- que releerlas cueste otra vez es cobrarle dos veces por lo mismo.
-- ============================================================

create table if not exists public.hilos_ia (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,

  -- El banco no tiene ids: los reactivos se identifican por su texto. Se
  -- guarda el md5 de la pregunta para tener una llave de largo fijo, y la
  -- pregunta completa aparte para poder listarlos sin cruzar con el banco.
  clave text not null,
  pregunta text not null,
  tema text,

  -- [{ "rol": "alumno" | "tutor", "texto": "…" }]
  turnos jsonb not null default '[]'::jsonb,

  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),

  unique (user_id, clave)
);

-- Listar «mis conversaciones, la más reciente primero».
create index if not exists hilos_ia_user_recientes
  on public.hilos_ia (user_id, actualizado_en desc);

alter table public.hilos_ia enable row level security;

-- Cada quien lo suyo. El insert y el update los hace la ruta con la sesión del
-- alumno, así que sí necesitan política —a diferencia del saldo, aquí no hay
-- nada que proteger de él mismo: es su conversación.
drop policy if exists "hilos propios (select)" on public.hilos_ia;
create policy "hilos propios (select)" on public.hilos_ia
  for select using (auth.uid() = user_id);

drop policy if exists "hilos propios (insert)" on public.hilos_ia;
create policy "hilos propios (insert)" on public.hilos_ia
  for insert with check (auth.uid() = user_id);

drop policy if exists "hilos propios (update)" on public.hilos_ia;
create policy "hilos propios (update)" on public.hilos_ia
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "hilos propios (delete)" on public.hilos_ia;
create policy "hilos propios (delete)" on public.hilos_ia
  for delete using (auth.uid() = user_id);

notify pgrst, 'reload schema';
