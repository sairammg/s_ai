-- ============================================================
-- s_ai — saldo de explicaciones con IA
-- Ejecuta esto en: Supabase → SQL Editor → New query → Run
-- REQUIERE haber corrido antes: schema.sql y uso_ia.sql
--
-- Cada explicación cuesta dinero real (~0.003 USD). Hasta ahora venían
-- incluidas en el plan semestral con un tope de 30 al día, lo que hace que el
-- margen dependa de qué tan pesado sea el alumno. Con saldo, lo que se vende
-- es lo que se entrega.
--
-- El cobro sigue siendo por WhatsApp: se genera un código, el alumno lo canjea
-- y le sube el saldo. La misma vía que ya funciona, con una columna más.
-- ============================================================

-- ── El saldo ────────────────────────────────────────────────────────────────
create table if not exists public.saldo_ia (
  user_id uuid primary key references auth.users(id) on delete cascade,
  explicaciones int not null default 0 check (explicaciones >= 0),
  actualizado_en timestamptz not null default now()
);

alter table public.saldo_ia enable row level security;

-- Lo lee para que la app le diga cuántas le quedan. No hay política de
-- escritura: solo escriben las RPC, que corren como definer. Si el alumno
-- pudiera escribir, el saldo no valdría nada.
drop policy if exists "saldo propio (select)" on public.saldo_ia;
create policy "saldo propio (select)" on public.saldo_ia
  for select using (auth.uid() = user_id);

-- ── Los códigos ahora pueden traer explicaciones ────────────────────────────
alter table public.codigos add column if not exists explicaciones int not null default 0;

-- Un código puede vender el plan, el paquete de explicaciones, o los dos. El
-- `tipo` dice qué desbloquea; `explicaciones` dice cuántas suma. Así un
-- «SAI-DEEP-50» hace las dos cosas con un solo canje.
alter table public.codigos drop constraint if exists codigos_tipo_check;
alter table public.codigos add constraint codigos_tipo_check
  check (tipo in ('deep','explicaciones'));

-- ── Gastar una explicación ──────────────────────────────────────────────────
-- Reemplaza a `consumir_ia`, que contaba llamadas por día. Ahora el límite es
-- el saldo comprado; el tope diario se queda solo como cortacircuitos, para
-- que un error nuestro no le vacíe el paquete a alguien que lo pagó.
--
-- `for update` sobre su propio renglón serializa las llamadas del mismo
-- alumno. Es mejor que el candado de aviso que usaba `consumir_ia`: aquí el
-- renglón que se bloquea es exactamente el que se va a modificar.
--
-- La cortesía se otorga al crear el renglón, una sola vez. Sin ella, nadie
-- prueba la IA antes de comprarla, y lo que no se prueba no se vende.
drop function if exists public.gastar_explicacion(int, int);

create or replace function public.gastar_explicacion(
  p_cortesia int default 5,
  p_tope_diario int default 60
)
returns table (uso_id bigint, restantes int, motivo text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_saldo int;
  v_hoy int;
  v_id bigint;
begin
  if v_uid is null then
    return query select null::bigint, -1, 'no_auth'; return;
  end if;

  insert into public.saldo_ia (user_id, explicaciones)
       values (v_uid, greatest(p_cortesia, 0))
  on conflict (user_id) do nothing;

  select explicaciones into v_saldo
    from public.saldo_ia where user_id = v_uid for update;

  if v_saldo <= 0 then
    return query select null::bigint, 0, 'sin_saldo'; return;
  end if;

  select count(*) into v_hoy from public.uso_ia
   where user_id = v_uid and creado_en > now() - interval '1 day';
  if v_hoy >= p_tope_diario then
    return query select null::bigint, v_saldo, 'tope_diario'; return;
  end if;

  update public.saldo_ia
     set explicaciones = explicaciones - 1, actualizado_en = now()
   where user_id = v_uid;

  insert into public.uso_ia (user_id, funcion) values (v_uid, 'explicar')
    returning id into v_id;

  return query select v_id, v_saldo - 1, 'ok';
end;
$$;

-- ── Devolver la explicación si la llamada no sirvió ─────────────────────────
-- Reemplaza a `soltar_ia`: además de borrar el renglón de uso, regresa la
-- explicación al saldo. Antes solo liberaba un lugar del tope diario; ahora lo
-- que se libera es algo que el alumno pagó, y no devolverlo es quedarse con su
-- dinero por un error nuestro.
drop function if exists public.soltar_ia(bigint);

create or replace function public.soltar_ia(p_uso_id bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_borradas int;
begin
  if auth.uid() is null then return; end if;

  delete from public.uso_ia
   where id = p_uso_id
     and user_id = auth.uid()
     -- Solo si nunca se anotó un costo: si ya tiene tokens, la llamada se pagó
     -- de verdad y devolverla sería regalar dinero.
     and tokens_entrada = 0
     and tokens_salida = 0;

  get diagnostics v_borradas = row_count;
  if v_borradas > 0 then
    update public.saldo_ia
       set explicaciones = explicaciones + 1, actualizado_en = now()
     where user_id = auth.uid();
  end if;
end;
$$;

-- ── El canje suma el paquete ────────────────────────────────────────────────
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

  if v_row.tipo = 'deep' then
    insert into public.accesos (user_id, tipo) values (auth.uid(), 'deep')
      on conflict (user_id, tipo) do nothing;
  end if;

  if v_row.explicaciones > 0 then
    insert into public.saldo_ia (user_id, explicaciones)
         values (auth.uid(), v_row.explicaciones)
    on conflict (user_id) do update
        set explicaciones = public.saldo_ia.explicaciones + excluded.explicaciones,
            actualizado_en = now();
  end if;

  return 'ok';
end; $$;

-- ============================================================
-- Cómo generas los códigos que vendes por WhatsApp:
--
--   -- Solo el plan, como hasta hoy:
--   insert into public.codigos (codigo, tipo, comprador, caduca_en)
--   values ('SAI-XXXX-2026', 'deep', 'WhatsApp Juan', now() + interval '30 days');
--
--   -- Solo un paquete de 50 explicaciones:
--   insert into public.codigos (codigo, tipo, explicaciones, comprador, caduca_en)
--   values ('SAI-IA50-XXXX', 'explicaciones', 50, 'WhatsApp Ana', now() + interval '30 days');
--
--   -- El plan CON su paquete, en un solo canje:
--   insert into public.codigos (codigo, tipo, explicaciones, comprador, caduca_en)
--   values ('SAI-FULL-XXXX', 'deep', 50, 'WhatsApp Luis', now() + interval '30 days');
--
-- `caduca_en` es la fecha límite para CANJEARLO, no para usar el saldo. El
-- saldo canjeado no vence: si vendes 50 explicaciones, son 50, y quitárselas
-- por calendario es la clase de sorpresa que te cuesta el siguiente semestre.
-- ============================================================

notify pgrst, 'reload schema';
