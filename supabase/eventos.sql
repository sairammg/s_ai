-- ============================================================
-- s_ai — los eventos que el alumno pone en su calendario
-- Ejecuta esto en: Supabase → SQL Editor → New query → Run
--
-- El calendario ya trae dos fechas que la app CALCULA: el parcial y el día en
-- que hay que tener el temario cubierto. Esas no se guardan porque no son
-- datos: son consecuencia de la fecha del examen y de lo que lleva practicado,
-- y guardarlas las dejaría desfasadas en cuanto cambie cualquiera de las dos.
--
-- Esto es lo otro: lo que la app no puede saber. «Entrega del caso clínico»,
-- «no estudio, boda de mi prima», «asesoría con la Dra.». Lo escribe él y solo
-- él lo ve.
--
-- Va en la cuenta y no en el navegador por la misma razón que los intentos: se
-- estudia en el celular y se planea en la laptop, y un calendario que solo
-- existe en un aparato no es un calendario, es una nota.
-- ============================================================

create table if not exists public.eventos (
  -- El id lo genera el navegador antes de mandarlo. Así la app puede pintar el
  -- evento al instante y guardarlo después: si el id lo pusiera la base, habría
  -- que esperar la respuesta para saber cómo se llama lo que ya está en
  -- pantalla, y con mala señal eso son segundos mirando un renglón que no se
  -- puede borrar todavía.
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,

  -- El día, en fecha local del alumno. Es `date` y no `timestamptz` a
  -- propósito: «el 5 de septiembre» no tiene hora, y guardarlo con zona haría
  -- que un evento puesto a las 11 de la noche en Monterrey apareciera el 6.
  dia date not null,

  nombre text not null check (char_length(trim(nombre)) between 1 and 80),

  creado_en timestamptz not null default now()
);

-- Se consulta siempre igual: los míos, ordenados por día.
create index if not exists eventos_user_dia on public.eventos (user_id, dia);

alter table public.eventos enable row level security;

-- Cada quien los suyos, y nada más. Aquí SÍ hay política de borrado, al revés
-- que en `perfil_ia`: un evento que ya pasó o que se puso por error tiene que
-- poder quitarse, o el calendario se llena de basura en dos semanas.
drop policy if exists "eventos propios (select)" on public.eventos;
create policy "eventos propios (select)" on public.eventos
  for select using (auth.uid() = user_id);

drop policy if exists "eventos propios (insert)" on public.eventos;
create policy "eventos propios (insert)" on public.eventos
  for insert with check (auth.uid() = user_id);

drop policy if exists "eventos propios (delete)" on public.eventos;
create policy "eventos propios (delete)" on public.eventos
  for delete using (auth.uid() = user_id);

-- PostgREST guarda en memoria qué tablas existen. Al crear una nueva suele
-- enterarse solo, pero cuando no, la app responde «Could not find the table
-- 'public.eventos' in the schema cache» aunque la tabla esté ahí.
notify pgrst, 'reload schema';
