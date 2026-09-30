-- ============================================================
-- s_ai — ACTIVIDAD RECIENTE para el aviso de la portada
-- Ejecuta esto en: Supabase → SQL Editor → New query → Run
--
-- «Alguien acaba de activar el semestre» sale de AQUÍ, de canjes que
-- pasaron. Si no hubo ninguno en la semana, la función devuelve vacío y la
-- portada no enseña nada: el aviso nunca se rellena con compras que no
-- existieron.
--
-- La portada no tiene sesión, y `codigos` está bajo RLS, así que la lectura
-- pasa por una función `security definer` que devuelve SOLO la hora del
-- canje. Ni el código, ni quién lo compró, ni su id: nada con lo que se
-- pueda saber quién fue.
--
-- Se excluyen los canjes de los admins: los códigos de prueba de Sairam no
-- son ventas.
-- ============================================================

create or replace function public.activaciones_recientes()
returns table (hace timestamptz)
language sql
security definer
stable
set search_path = public
as $$
  select c.usado_en
    from public.codigos c
   where c.tipo = 'deep'
     and c.usado_en is not null
     and c.usado_en > now() - interval '7 days'
     and not exists (select 1 from public.admins a where a.user_id = c.usado_por)
   order by c.usado_en desc
   limit 5;
$$;

revoke all on function public.activaciones_recientes() from public;
grant execute on function public.activaciones_recientes() to anon, authenticated;
