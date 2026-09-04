-- ═══════════════════════════════════════════════════════════════════════════
-- EL PLAN DE LA SEMANA, AHORA GUARDADO
--
-- Hasta hoy el plan se DERIVABA del dominio en vivo y no guardaba nada. Eso
-- hacía cierta la frase «se reordena solo cuando fallas algo», pero impedía
-- tres cosas que el panel nuevo sí pide:
--
--   · palomear una tarea a mano (la derivada se cerraba sola, y con eso una
--     revancha nunca podía darse por terminada);
--   · mover una tarea de día, o agregar las tuyas;
--   · REPETICIÓN ESPACIADA — «cada error programa un repaso a los dos días y
--     otro a la semana». Un plan derivado no sabe CUÁNDO fallaste, solo que
--     tienes algo pendiente, así que nunca podría agendar eso.
--
-- Correr entero en el SQL Editor de Supabase. Es idempotente.
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists public.plan_tareas (
  id          bigserial primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,

  -- El día en HORA LOCAL del alumno, como en `intentos`: el servidor va en UTC
  -- y practicar a las siete de la noche en Monterrey caería en el día siguiente.
  dia         date not null,

  tipo        text not null default 'casos',   -- casos · nota · repaso · diagnostico · juego
  titulo      text not null,
  tema        text,                            -- texto, no llave: el temario vive en el repo
  minutos     int  not null default 10,

  -- QUIÉN LA PUSO, y es la columna que decide el comportamiento entero:
  -- «lo que tú agregas nunca se mueve solo; únicamente se reacomoda lo que puso
  -- el sistema». Sin esto, reordenar le borraría al alumno lo que él escribió.
  auto        boolean not null default true,

  hecha       boolean not null default false,
  hecha_en    timestamptz,
  archivada   boolean not null default false,

  -- De qué reactivo salió, cuando salió de uno. Es la misma llave que usan
  -- `intentos` y `hilos_ia`, así que un reactivo se llama igual en las tres.
  origen      text,
  creado_en   timestamptz not null default now()
);

-- La consulta de siempre: las tareas de una semana, sin archivar.
create index if not exists plan_tareas_semana
  on public.plan_tareas (user_id, dia)
  where archivada = false;

-- ── El candado de la repetición espaciada ─────────────────────────────────
-- Cada fallo agenda DOS repasos: uno a dos días y otro a la semana. Al abrir el
-- plan se reconcilia, y sin esta llave única cada apertura crearía otro par.
-- Con ella, el `on conflict do nothing` del servidor lo vuelve idempotente.
--
-- NO ES PARCIAL, y ese fue un error que costó una vuelta. La primera versión
-- llevaba `where origen is not null` —parecía lo correcto, porque el material
-- no tiene origen—, y Postgres rechaza el `ON CONFLICT` contra un índice
-- parcial salvo que se repita el predicado, cosa que el cliente de Supabase no
-- permite. Error exacto: «there is no unique or exclusion constraint matching
-- the ON CONFLICT specification».
--
-- El predicado sobraba: Postgres trata los NULL como DISTINTOS en un índice
-- único, así que las filas de material —todas con `origen` nulo— nunca chocan
-- entre sí. El índice completo hace las dos cosas a la vez.
drop index if exists public.plan_tareas_repaso_unico;
create unique index if not exists plan_tareas_origen_unico
  on public.plan_tareas (user_id, origen, dia);

alter table public.plan_tareas enable row level security;

drop policy if exists "plan propio: leer"     on public.plan_tareas;
drop policy if exists "plan propio: insertar" on public.plan_tareas;
drop policy if exists "plan propio: editar"   on public.plan_tareas;
drop policy if exists "plan propio: borrar"   on public.plan_tareas;

create policy "plan propio: leer"     on public.plan_tareas for select using (auth.uid() = user_id);
create policy "plan propio: insertar" on public.plan_tareas for insert with check (auth.uid() = user_id);
create policy "plan propio: editar"   on public.plan_tareas for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "plan propio: borrar"   on public.plan_tareas for delete using (auth.uid() = user_id);

notify pgrst, 'reload schema';
