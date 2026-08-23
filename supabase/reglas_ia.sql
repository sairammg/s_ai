-- ============================================================
-- s_ai — la memoria de la IA
-- Ejecuta esto en: Supabase → SQL Editor → New query → Run
--
-- Hasta ahora las instrucciones de la IA vivían escritas en el código: para
-- cambiar una había que empujar un commit y esperar un despliegue. Eso está
-- mal para lo que son: no son código, son criterio docente, y cambian cuando
-- ves una respuesta que no te gustó — a media semana de examen, no en el
-- siguiente sprint.
--
-- Aquí viven las reglas que Sairam edita desde /admin/reglas, y que se mandan
-- en TODAS las explicaciones.
-- ============================================================

-- ── Quién puede editar ──────────────────────────────────────────────────────
-- Tabla aparte y no un `tipo` más en `accesos`: `accesos` responde «qué compró
-- este alumno», y ser admin no es un plan. Mezclarlos haría que el muro de
-- pago y los permisos de edición compartieran una sola columna, y el día que
-- eso se confunda se confunde caro.
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  creado_en timestamptz not null default now()
);

alter table public.admins enable row level security;
-- Sin políticas a propósito: nadie lee esta tabla directamente. Se consulta
-- solo a través de `es_admin()`, que corre como definer y se salta RLS.

create or replace function public.es_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ⬇️ CAMBIA EL CORREO SI ALGÚN DÍA ENTRA OTRO PROFESOR.
-- Se busca por correo y no por id porque el id no se sabe de memoria.
insert into public.admins (user_id)
select id from auth.users where email = 'sairambeliever@gmail.com'
on conflict (user_id) do nothing;

-- ── Las reglas ──────────────────────────────────────────────────────────────
-- Una regla por renglón y no un solo bloque de texto: así se prende y se apaga
-- individualmente. Cuando una regla haga que las respuestas salgan raras se
-- desactiva sola, sin tener que recortar un párrafo a mano y sin perderla.
create table if not exists public.reglas_ia (
  id bigserial primary key,
  regla text not null,
  activa boolean not null default true,
  -- Menor primero. Empatan por id, así que el orden natural es el de captura.
  orden int not null default 0,
  creado_en timestamptz not null default now()
);

create index if not exists reglas_ia_activas on public.reglas_ia (activa, orden, id);

alter table public.reglas_ia enable row level security;

-- Cualquiera con sesión las lee: la ruta de la IA arma el prompt con la sesión
-- del alumno, no con una llave de servicio. No hay nada secreto en una regla
-- de estilo, y el alumno nunca las ve — solo el servidor las manda.
drop policy if exists "leer reglas" on public.reglas_ia;
create policy "leer reglas" on public.reglas_ia
  for select using (auth.uid() is not null);

drop policy if exists "admin edita reglas" on public.reglas_ia;
create policy "admin edita reglas" on public.reglas_ia
  for all using (public.es_admin()) with check (public.es_admin());

-- ── Con qué arranca ─────────────────────────────────────────────────────────
-- Las reglas de notación que nacieron del reclamo real: un alumno pidió que se
-- lo explicaran de otra forma y la IA le contestó con `C1V1 = C2V2`. Quedan
-- aquí, editables, en vez de enterradas en el prompt del código.
insert into public.reglas_ia (regla, orden)
select * from (values
  ('Nada de fórmulas con subíndices ni cadenas con flechas. «C1V1 = C2V2 -> 200 x 10 = C2 x 100» no explica: cifra. Quien llegó aquí ya se perdió una vez.', 10),
  ('Una operación por renglón, y cada número dice qué es antes de usarse: «Traías 10 mL a 200 mg/mL, o sea 2 000 mg de fármaco.»', 20),
  ('Si quieres nombrar la fórmula del libro, va al cierre y en una línea, como etiqueta de lo que el alumno acaba de entender — nunca como el camino para entenderlo.', 30),
  ('Sin LaTeX, sin tablas, sin encabezados. Párrafos, y negritas solo para recalcar una idea.', 40)
) as v(regla, orden)
where not exists (select 1 from public.reglas_ia);

-- ── El historial del alumno, resumido ───────────────────────────────────────
-- Se agrupa en la base y no en el servidor: un alumno con mil intentos son mil
-- renglones cruzando la red para calcular ocho promedios. Aquí viajan ocho.
--
-- Solo temas con al menos cuatro intentos: con dos respuestas no hay dominio,
-- hay ruido, y decirle a alguien «traes 50% en autónomo» porque falló una de
-- dos es inventarle un diagnóstico.
drop function if exists public.resumen_alumno(int);

create or replace function public.resumen_alumno(p_minimo int default 4)
returns table (tema text, intentos bigint, aciertos bigint)
language sql
security definer
stable
set search_path = public
as $$
  select i.tema, count(*) as intentos, count(*) filter (where i.acierto) as aciertos
    from public.intentos i
   where i.user_id = auth.uid()
   group by i.tema
  having count(*) >= p_minimo
   order by (count(*) filter (where i.acierto))::numeric / count(*) asc, count(*) desc;
$$;
