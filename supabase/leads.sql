-- ============================================================
-- s_ai — quién apartó su lugar
-- Ejecuta esto en: Supabase → SQL Editor → New query → Run
--
-- Esto venía de la app FastAPI que sirve `sailab.com.mx`, donde el lead
-- existía SOLO como un mensaje de Telegram. Funcionaba, y aun así es frágil:
-- un aviso que no llega —el bot revocado, el chat borrado, la red del VPS
-- caída— es un alumno que quiso comprar y del que no queda rastro en ningún
-- lado. A trece días del parcial eso no se puede perder.
--
-- Así que el registro vive aquí y Telegram pasa a ser lo que siempre debió
-- ser: el aviso, no el archivo.
-- ============================================================

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),

  nombre text not null check (char_length(trim(nombre)) between 1 and 80),

  -- El teléfono se guarda TAL COMO LO ESCRIBIÓ, sin normalizar. Es lo que se
  -- va a marcar por WhatsApp a mano, y un «81 1009 4890» se lee mejor que un
  -- «5281100948 90» cuando hay que teclearlo con prisa. La validación de que
  -- son dígitos suficientes se hace en la ruta, antes de llegar aquí.
  telefono text not null check (char_length(trim(telefono)) between 8 and 24),

  -- Qué dijo que quería y desde dónde llegó. No son datos del alumno: son
  -- datos de la VENTA, y sirven para saber qué plan mencionar al contestarle.
  plan text,
  origen text,

  -- La hora que puso el navegador. Se guarda aparte de `creado_en` a propósito:
  -- si algún día la petición se encola o se reintenta, la diferencia entre las
  -- dos dice que pasó, y con una sola columna eso no se ve.
  enviado_en timestamptz,
  creado_en timestamptz not null default now(),

  -- Si ya se le escribió. Se marca a mano desde el panel de Supabase; no hay
  -- interfaz para esto y no hace falta: son unas decenas de renglones al
  -- semestre y quien los atiende es una sola persona.
  atendido boolean not null default false
);

create index if not exists leads_creado on public.leads (creado_en desc);

alter table public.leads enable row level security;

-- ── LA POLÍTICA, QUE ES LA PARTE DELICADA ─────────────────────────────────
--
-- Aquí escribe gente SIN SESIÓN: quien aparta su lugar todavía no tiene
-- cuenta, esa es justo la razón de que aparte lugar. Así que `anon` tiene que
-- poder insertar, y la app solo dispone de la llave anónima —no hay
-- `service_role` en el entorno, y meterla sería darle a un contenedor web una
-- llave que se salta RLS entera para resolver un formulario de dos campos.
--
-- Lo que NO se le da es leer. No hay política de `select`, así que la lista de
-- quién quiere comprar —nombres y teléfonos— no se puede sacar con la llave
-- que va horneada en el bundle del navegador. Insertar a ciegas es el permiso
-- mínimo que el formulario necesita y ni un poco más.
--
-- Tampoco hay `update` ni `delete`: nadie de fuera edita ni borra un lead.
-- Marcar «atendido» y limpiar al final del semestre se hace desde el panel,
-- que entra por otra puerta.
drop policy if exists "apartar lugar (insert)" on public.leads;
create policy "apartar lugar (insert)" on public.leads
  for insert to anon, authenticated with check (true);

-- PostgREST guarda en memoria qué tablas existen. Al crear una nueva suele
-- enterarse solo, pero cuando no, la app responde «Could not find the table
-- 'public.leads' in the schema cache» aunque la tabla esté ahí.
notify pgrst, 'reload schema';
