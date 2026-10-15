-- ============================================================
-- s_ai — ¿esta cuenta se está roleando?
-- Ejecuta esto en: Supabase → SQL Editor → New query → Run
-- Corre UNA consulta a la vez (selecciónala y Run): cada una contesta algo
-- distinto. El editor corre como postgres, así que sí ve el esquema `auth`.
--
-- Dónde queda la huella:
--   · auth.sessions — las sesiones VIVAS, con aparato (user_agent) e IP.
--     Ojo: `limitar_sesiones` deja máximo dos, así que las que tiró ya no
--     están aquí.
--   · auth.audit_log_entries — cada inicio de sesión, con IP y hora. Esto
--     sí guarda lo que `limitar_sesiones` borró: es el historial de verdad.
--
-- Cambia 'alexis' en el CTE `cuenta` si buscas a otro.
-- ============================================================


-- 1) ¿Quién es? Si salen varias, quédate con el id correcto y cambia el
--    filtro de las demás consultas por `u.id = '...'`.
select u.id, u.email, p.nombre, u.created_at, u.last_sign_in_at,
       c.codigo, c.comprador, c.usado_en
  from auth.users u
  left join public.profiles p on p.id = u.id
  left join public.codigos  c on c.usado_por = u.id
 where u.email ilike '%alexis%' or p.nombre ilike '%alexis%';


-- 2) Sesiones abiertas ahora: qué aparato y desde dónde.
with cuenta as (
  select u.id from auth.users u left join public.profiles p on p.id = u.id
   where u.email ilike '%alexis%' or p.nombre ilike '%alexis%'
)
select s.id, s.created_at, coalesce(s.refreshed_at, s.updated_at) as ultima_vez,
       host(s.ip) as ip, s.user_agent
  from auth.sessions s
 where s.user_id in (select id from cuenta)
 order by ultima_vez desc;


-- 3) Historial de inicios de sesión. Lo que delata: muchos logins en pocos
--    días, desde IPs distintas, a horas que se pisan.
with cuenta as (
  select u.id from auth.users u left join public.profiles p on p.id = u.id
   where u.email ilike '%alexis%' or p.nombre ilike '%alexis%'
)
select a.created_at at time zone 'America/Monterrey' as hora_mty,
       a.ip_address as ip,
       a.payload ->> 'action' as accion
  from auth.audit_log_entries a
 where (a.payload ->> 'actor_id')::uuid in (select id from cuenta)
   and a.payload ->> 'action' in ('login', 'user_signedup', 'logout')
 order by a.created_at desc
 limit 200;


-- 4) El resumen: cuántos logins, cuántas IPs y cuántos aparatos distintos.
--    Un alumno normal: 1–3 IPs (casa, datos, escuela) y 2 aparatos.
with cuenta as (
  select u.id from auth.users u left join public.profiles p on p.id = u.id
   where u.email ilike '%alexis%' or p.nombre ilike '%alexis%'
)
select
  (select count(*) from auth.audit_log_entries a
    where (a.payload ->> 'actor_id')::uuid in (select id from cuenta)
      and a.payload ->> 'action' = 'login')                          as logins_totales,
  (select count(distinct a.ip_address) from auth.audit_log_entries a
    where (a.payload ->> 'actor_id')::uuid in (select id from cuenta)
      and a.payload ->> 'action' = 'login')                          as ips_distintas,
  (select count(distinct s.user_agent) from auth.sessions s
    where s.user_id in (select id from cuenta))                      as aparatos_vivos;


-- 5) La prueba más fuerte: dos logins desde IPs DISTINTAS con menos de
--    30 minutos de diferencia. Una persona no está en dos redes a la vez
--    (salvo que cambie de wifi a datos; por eso importa ver la consulta 6).
with cuenta as (
  select u.id from auth.users u left join public.profiles p on p.id = u.id
   where u.email ilike '%alexis%' or p.nombre ilike '%alexis%'
),
logins as (
  select a.created_at, a.ip_address as ip
    from auth.audit_log_entries a
   where (a.payload ->> 'actor_id')::uuid in (select id from cuenta)
     and a.payload ->> 'action' = 'login'
)
select l1.created_at at time zone 'America/Monterrey' as primero, l1.ip as ip_1,
       l2.created_at at time zone 'America/Monterrey' as segundo, l2.ip as ip_2,
       l2.created_at - l1.created_at as diferencia
  from logins l1
  join logins l2
    on l2.created_at > l1.created_at
   and l2.created_at < l1.created_at + interval '30 minutes'
   and l2.ip <> l1.ip
 order by l1.created_at desc;


-- 6) ¿Sus IPs aparecen en OTRAS cuentas? Si una IP suya también la usa otro
--    alumno, ese es probablemente a quien se la presta (o comparten casa).
--    Descarta las IPs que salen en decenas de cuentas: son la red de la
--    escuela o de una compañía de celular, no prueban nada.
with cuenta as (
  select u.id from auth.users u left join public.profiles p on p.id = u.id
   where u.email ilike '%alexis%' or p.nombre ilike '%alexis%'
),
ips_suyas as (
  select distinct a.ip_address as ip
    from auth.audit_log_entries a
   where (a.payload ->> 'actor_id')::uuid in (select id from cuenta)
     and a.payload ->> 'action' = 'login'
)
select a.ip_address as ip,
       count(distinct a.payload ->> 'actor_id') as cuentas_en_esa_ip,
       string_agg(distinct u.email, ', ') as otras_cuentas
  from auth.audit_log_entries a
  join auth.users u on u.id = (a.payload ->> 'actor_id')::uuid
 where a.ip_address in (select ip from ips_suyas)
   and a.payload ->> 'action' = 'login'
   and u.id not in (select id from cuenta)
 group by a.ip_address
 order by cuentas_en_esa_ip;


-- 7) El barrido: TODAS las cuentas, últimos 30 días. Sale quien tenga logins
--    desde IPs distintas con menos de 30 minutos de diferencia (`cruces`) o
--    muchas IPs (4 o más). Arriba van los más sospechosos; a esos córreles
--    las consultas 1–6 cambiando 'alexis' por su correo.
with logins as (
  select (a.payload ->> 'actor_id')::uuid as user_id, a.created_at,
         a.ip_address as ip
    from auth.audit_log_entries a
   where a.payload ->> 'action' = 'login'
     and a.created_at > now() - interval '30 days'
),
resumen as (
  select user_id, count(*) as logins, count(distinct ip) as ips,
         max(created_at) as ultimo
    from logins
   group by user_id
),
cruces as (
  select l1.user_id, count(*) as cruces
    from logins l1
    join logins l2
      on l2.user_id = l1.user_id
     and l2.created_at > l1.created_at
     and l2.created_at < l1.created_at + interval '30 minutes'
     and l2.ip <> l1.ip
   group by l1.user_id
),
aparatos as (
  select user_id, count(distinct user_agent) as aparatos_vivos
    from auth.sessions
   group by user_id
)
select u.email, p.nombre, r.logins, r.ips,
       coalesce(c.cruces, 0)          as cruces,
       coalesce(ap.aparatos_vivos, 0) as aparatos_vivos,
       r.ultimo at time zone 'America/Monterrey' as ultimo_login_mty
  from resumen r
  join auth.users u        on u.id = r.user_id
  left join public.profiles p on p.id = r.user_id
  left join cruces c       on c.user_id = r.user_id
  left join aparatos ap    on ap.user_id = r.user_id
 where coalesce(c.cruces, 0) > 0 or r.ips >= 4
 order by cruces desc, r.ips desc;
