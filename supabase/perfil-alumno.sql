-- ═══════════════════════════════════════════════════════════════════════════
-- EL PERFIL DEL ALUMNO · lo que pide el alta (pantalla 05 del catálogo)
--
-- NO se crea tabla. `public.profiles` ya existe desde v3.6, ya tiene RLS con
-- sus tres políticas, y un disparador le crea la fila a cada quien al
-- registrarse. Lo que no tenía es nada del alta.
--
-- Comprobado antes de decidirlo: la tabla está VIVA en la base y MUERTA en el
-- código —cero referencias en `app/`, `lib/` y `components/`—, así que sus
-- columnas viejas (`nombre`, `cel4`, `theme`, `accent`) no las escribe nadie.
-- El nombre vive hoy en los metadatos del usuario, que es donde lo dejó el
-- alta. Crear un segundo perfil al lado habría dejado dos sitios donde buscar
-- quién es el alumno.
--
-- Correr entero en el SQL Editor de Supabase. Es idempotente.
-- ═══════════════════════════════════════════════════════════════════════════

alter table public.profiles
  -- Texto libre: el catálogo ofrece «Facultad de Medicina, UANL» y «Otra
  -- escuela», y la segunda no se puede guardar como una opción cerrada.
  add column if not exists escuela text,

  -- Año que cursa. Con lista cerrada porque alimenta qué temario se ofrece, y
  -- un texto libre ahí es un dato que nadie puede usar después.
  add column if not exists anio text,

  -- Para qué lo usa: cambia qué se prioriza en el plan.
  add column if not exists uso text,

  -- Cuándo TERMINÓ el alta. Nulo quiere decir que no ha pasado por ella.
  --
  -- Es una fecha y no un booleano a propósito: un `onboarding_hecho` no
  -- distingue «nunca lo vio» de «lo vio y lo saltó», y son dos cosas distintas
  -- —a quien lo saltó no se le vuelve a poner enfrente—. Con la fecha se sabe
  -- además cuándo, que es lo que permitirá volver a preguntar dentro de un año
  -- cuando el alumno haya cambiado de año escolar.
  add column if not exists alta_en timestamptz;

-- Las listas cerradas se validan en la BASE y no solo en la ruta: un cliente
-- modificado puede llamar a la API, y estos dos campos acaban decidiendo qué
-- contenido se le ofrece.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_anio_valido') then
    alter table public.profiles add constraint profiles_anio_valido
      check (anio is null or anio in ('1','2','3','4','5','internado'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_uso_valido') then
    alter table public.profiles add constraint profiles_uso_valido
      check (uso is null or uso in ('parciales','enarm','ambos'));
  end if;
end $$;

notify pgrst, 'reload schema';
