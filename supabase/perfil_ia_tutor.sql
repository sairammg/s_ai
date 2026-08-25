-- ============================================================
-- s_ai — cómo se llama el tutor de cada alumno
-- Ejecuta esto en: Supabase → SQL Editor → New query → Run
--
-- El alumno le pone nombre a su tutor en la primera entrada. No es adorno:
-- ese nombre entra al prompt y es con el que firma cada explicación, así que
-- vive en la cuenta y no en el navegador — si viviera en el navegador, el
-- tutor cambiaría de nombre al abrir la app en el teléfono.
--
-- El resto de lo que se elige en esa pantalla —tema y acento— SÍ se queda en
-- el navegador a propósito: son preferencias del aparato, no de la persona, y
-- `profiles.theme`/`profiles.accent` están marcadas como muertas en el
-- CLAUDE.md. No se resucitan.
--
-- Mientras esta migración no se corra, la app sigue funcionando: guarda y lee
-- el perfil sin el nombre del tutor y lo anota en los logs. Eso está escrito
-- así en `app/api/perfil-ia/route.ts` a propósito — un despliegue que rompe el
-- alta de todos los alumnos porque falta un ALTER TABLE es un despliegue que
-- no se puede hacer a tres semanas del parcial.
-- ============================================================

alter table public.perfil_ia
  add column if not exists tutor text;

-- El mismo tope que aplica el API. Aquí también, porque el API es una puerta
-- y esta es la cerradura: si algún día se agrega otra vía de escritura, el
-- límite ya está donde vive el dato.
alter table public.perfil_ia
  drop constraint if exists perfil_ia_tutor_largo;
alter table public.perfil_ia
  add constraint perfil_ia_tutor_largo check (tutor is null or char_length(tutor) <= 40);

-- PostgREST guarda en memoria qué columnas existen. Sin esto, la app puede
-- seguir viendo «column perfil_ia.tutor does not exist» un rato largo después
-- de que la columna ya está creada.
notify pgrst, 'reload schema';
