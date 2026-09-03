-- ============================================================
-- s_ai — el intento, guardado POR REACTIVO
-- Ejecuta esto en: Supabase → SQL Editor → New query → Run
-- REQUIERE haber corrido antes: intentos.sql
--
-- QUÉ ARREGLA. Hasta hoy `intentos` guardaba «acertaste o no, en tal tema».
-- Con eso «Lo fallado» solo podía listar TEMAS con su cuenta de fallos, y el
-- prototipo pide otra cosa: el caso concreto y por qué se falló. También hace
-- imposible el «+18 · Antibióticos · 2 sem» de Progreso y el diagnóstico
-- cronometrado, que necesita saber qué reactivos entraron.
--
-- POR QUÉ COLUMNAS Y NO UNA TABLA NUEVA. Un intento por reactivo ES un
-- intento: mismo dueño, misma fecha, mismo camino de escritura y la misma cola
-- que aguanta sin conexión. Una tabla aparte obligaría a sincronizar dos y a
-- mantenerlas de acuerdo. Las cinco columnas van NULAS, así que los intentos
-- que ya existen siguen valiendo exactamente igual.
-- ============================================================

alter table public.intentos
  -- El md5 de la pregunta, que la calcula el servidor. El banco no tiene ids:
  -- el texto ES la identidad, igual que en `hilos_ia`.
  add column if not exists clave text,
  add column if not exists pregunta text,
  add column if not exists eligio text,
  add column if not exists correcta text,
  -- Por qué falló la que eligió. Sale del propio banco, no de la IA.
  add column if not exists porque text;

-- «Mis fallos pendientes, el más reciente primero.» El índice es PARCIAL: solo
-- las filas con detalle y falladas, que son las únicas que esta consulta mira.
-- Sobre un histórico de miles de intentos, indexar todo para leer los fallos
-- sería pagar por lo que no se consulta.
create index if not exists intentos_fallados
  on public.intentos (user_id, creado_en desc)
  where acierto = false and clave is not null;

notify pgrst, 'reload schema';
