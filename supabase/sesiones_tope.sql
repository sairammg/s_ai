-- ============================================================
-- s_ai — tope de DOS sesiones activas por cuenta
-- Ejecuta esto en: Supabase → SQL Editor → New query → Run
--
-- Sairam, 9 de septiembre de 2026: «tope de 2 sesiones activas por cuenta».
-- Una cuenta que se comparte se ve en `auth.sessions`: una fila por aparato
-- con sesión abierta. Dos caben —el celular y la laptop del mismo alumno—;
-- la tercera es otra persona.
--
-- La regla: cuando una cuenta abre la app, se conservan su sesión ACTUAL y
-- la otra más reciente, y las demás se borran. Borrar la fila de
-- `auth.sessions` tira sus refresh tokens (van en cascada), así que ese
-- aparato pierde la sesión en cuanto le venza el token de acceso —una hora
-- como máximo— y tiene que volver a pedir código. El que entra siempre gana;
-- el que sale es el que lleva más tiempo sin usarla. Así quien presta la
-- cuenta es quien se queda fuera.
--
-- `security definer`: la función corre como su dueño (postgres), que sí puede
-- leer y borrar en el esquema `auth`. Solo actúa sobre `auth.uid()` —el
-- alumno que la llama— y nunca recibe un id por parámetro: no hay forma de
-- cerrarle sesiones a otro.
--
-- La llama `app/app/[[...zona]]/page.tsx` en cada carga de la app, con la
-- sesión del propio alumno. No hace falta un cron.
-- ============================================================

create or replace function public.limitar_sesiones(p_tope int default 2)
returns int
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user uuid := auth.uid();
  v_actual uuid;
  v_borradas int := 0;
begin
  if v_user is null then
    return 0;
  end if;
  if p_tope < 1 then
    p_tope := 1;
  end if;

  -- La sesión desde la que se llama, para no cerrarla nunca. Viene en el
  -- JWT como `session_id`.
  begin
    v_actual := nullif(current_setting('request.jwt.claims', true)::json ->> 'session_id', '')::uuid;
  exception when others then
    v_actual := null;
  end;

  with vivas as (
    select id, coalesce(refreshed_at, updated_at, created_at) as ultima
    from auth.sessions
    where user_id = v_user
      and (not_after is null or not_after > now())
  ),
  conservar as (
    -- La actual primero, y después las más recientes hasta llenar el tope.
    select id
    from vivas
    order by (id = v_actual) desc, ultima desc
    limit p_tope
  ),
  borradas as (
    delete from auth.sessions s
    where s.user_id = v_user
      and s.id not in (select id from conservar)
    returning s.id
  )
  select count(*) into v_borradas from borradas;

  return v_borradas;
end;
$$;

revoke all on function public.limitar_sesiones(int) from public;
grant execute on function public.limitar_sesiones(int) to authenticated;

-- Para ver quién trae más de dos, antes o después de instalar esto:
--
--   select u.email, count(*) as sesiones
--   from auth.sessions s join auth.users u on u.id = s.user_id
--   where s.not_after is null or s.not_after > now()
--   group by u.email having count(*) > 2 order by 2 desc;
