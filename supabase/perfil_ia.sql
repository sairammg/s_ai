-- ============================================================
-- s_ai — cómo quiere cada alumno que le expliquen
-- Ejecuta esto en: Supabase → SQL Editor → New query → Run
--
-- Las reglas de `reglas_ia` son de la casa: iguales para todos, las escribe el
-- profesor. Esto es lo contrario — es de una persona, lo contesta ella, y solo
-- afecta sus propias explicaciones.
--
-- Cada campo cambia algo de verdad en la respuesta. Si una pregunta no cambia
-- nada, no es configuración: es una encuesta, y el alumno la contesta una vez
-- y nunca vuelve.
-- ============================================================

create table if not exists public.perfil_ia (
  user_id uuid primary key references auth.users(id) on delete cascade,

  -- Cómo se llama. Nada más que eso: la app le habla de tú, no le pide título.
  nombre text,

  -- Qué se le atora. Arreglo porque casi nadie tiene un solo problema, y
  -- obligarlo a escoger uno hace que la respuesta sea falsa desde el primer día.
  atora text[] not null default '{}',

  -- Cómo le aterriza una explicación.
  estilo text check (estilo in ('analogia','contraste','literal','regla')),

  -- Qué tan larga.
  largo text check (largo in ('corto','normal','amplio')),

  -- Lo que no cabía en las opciones. Es el campo que más va a servir y el que
  -- menos se puede predecir: «vengo arrastrando desde el primer parcial»,
  -- «soy de la sección de la Dra. X», «no entendí farmacocinética nunca».
  notas text,

  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

alter table public.perfil_ia enable row level security;

-- Cada quien lo suyo, y nada más. No hay política de delete: el perfil se
-- vacía editándolo, y borrar el renglón haría que la app le vuelva a lanzar el
-- cuestionario a alguien que ya lo contestó.
drop policy if exists "perfil propio (select)" on public.perfil_ia;
create policy "perfil propio (select)" on public.perfil_ia
  for select using (auth.uid() = user_id);

drop policy if exists "perfil propio (insert)" on public.perfil_ia;
create policy "perfil propio (insert)" on public.perfil_ia
  for insert with check (auth.uid() = user_id);

drop policy if exists "perfil propio (update)" on public.perfil_ia;
create policy "perfil propio (update)" on public.perfil_ia
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- PostgREST —la API de Supabase— guarda en memoria qué tablas existen. Al
-- crear una nueva suele enterarse solo, pero cuando no, la app responde
-- «Could not find the table 'public.perfil_ia' in the schema cache» aunque la
-- tabla esté ahí. Esto se lo dice de frente y quita esa duda.
notify pgrst, 'reload schema';
