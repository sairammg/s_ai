-- ============================================================
-- s_ai — esquema de producción (Supabase / Postgres)
-- Ejecuta esto en: Supabase → SQL Editor → New query → Run
-- ============================================================

-- ---------- PERFILES ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  nombre text,
  cel4 text,                              -- últimos 4 del celular (watermark anti-roleo)
  theme text not null default 'noir',
  accent text not null default '#ff7a1a',
  creado_en timestamptz not null default now()
);

-- ---------- CONCEPTOS (componentes de conocimiento) ----------
create table if not exists public.conceptos (
  id bigserial primary key,
  seccion text not null check (seccion in ('teoria','lab')),
  tema text not null,
  nombre text not null,
  asesino boolean not null default false
);

-- ---------- ACCESOS (entitlements) ----------
create table if not exists public.accesos (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('free','deep')),
  creado_en timestamptz not null default now(),
  unique (user_id, tipo)
);

-- ---------- CÓDIGOS (venta manual + anti-roleo) ----------
create table if not exists public.codigos (
  codigo text primary key,
  tipo text not null default 'deep' check (tipo in ('deep')),
  comprador text,                         -- referencia del comprador (WhatsApp/nombre)
  usado_por uuid references auth.users(id),
  usado_en timestamptz,
  caduca_en timestamptz,
  creado_en timestamptz not null default now()
);

-- ---------- SESIONES de diagnóstico ----------
create table if not exists public.sesiones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  seccion text not null check (seccion in ('teoria','lab')),
  modo text not null default 'free' check (modo in ('free','deep')),
  dominio int,
  creado_en timestamptz not null default now()
);

-- ---------- MAPAS de estudio generados por IA ----------
create table if not exists public.mapas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sesion_id uuid references public.sesiones(id) on delete set null,
  payload jsonb not null,                 -- el JSON devuelto por la IA
  creado_en timestamptz not null default now()
);

-- ============================================================
-- RLS — el alumno solo ve lo suyo
-- ============================================================
alter table public.profiles enable row level security;
alter table public.accesos  enable row level security;
alter table public.sesiones enable row level security;
alter table public.mapas    enable row level security;
alter table public.conceptos enable row level security;
alter table public.codigos  enable row level security;

create policy "perfil propio (select)" on public.profiles for select using (auth.uid() = id);
create policy "perfil propio (update)" on public.profiles for update using (auth.uid() = id);
create policy "perfil propio (insert)" on public.profiles for insert with check (auth.uid() = id);

create policy "accesos propios" on public.accesos for select using (auth.uid() = user_id);
create policy "sesiones propias (select)" on public.sesiones for select using (auth.uid() = user_id);
create policy "sesiones propias (insert)" on public.sesiones for insert with check (auth.uid() = user_id);
create policy "mapas propios (select)" on public.mapas for select using (auth.uid() = user_id);
create policy "mapas propios (insert)" on public.mapas for insert with check (auth.uid() = user_id);

create policy "conceptos legibles" on public.conceptos for select using (true);
-- codigos: SIN policy de select (solo se tocan vía RPC security definer)

-- ============================================================
-- Al registrarse: crear perfil + acceso free automáticamente
-- ============================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
    on conflict (id) do nothing;
  insert into public.accesos (user_id, tipo) values (new.id, 'free')
    on conflict (user_id, tipo) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- ============================================================
-- RPC anti-roleo: canjear un código → otorga acceso 'deep'
-- Un código = un uso. Valida en servidor.
-- ============================================================
create or replace function public.canjear_codigo(p_codigo text)
returns text language plpgsql security definer set search_path = public as $$
declare v_row public.codigos%rowtype;
begin
  if auth.uid() is null then return 'no_auth'; end if;
  select * into v_row from public.codigos where codigo = p_codigo for update;
  if not found then return 'invalido'; end if;
  if v_row.usado_por is not null then return 'usado'; end if;
  if v_row.caduca_en is not null and v_row.caduca_en < now() then return 'caducado'; end if;

  update public.codigos
     set usado_por = auth.uid(), usado_en = now()
   where codigo = p_codigo;

  insert into public.accesos (user_id, tipo) values (auth.uid(), 'deep')
    on conflict (user_id, tipo) do nothing;
  return 'ok';
end; $$;

-- Para generar códigos (corre como dueño en el SQL editor):
--   insert into public.codigos (codigo, comprador, caduca_en)
--   values ('SAI-XXXX-2026', 'WhatsApp Juan', now() + interval '30 days');
