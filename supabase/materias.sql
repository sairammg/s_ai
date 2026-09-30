-- ============================================================
-- s_ai — MATERIAS: el acceso deja de ser uno para toda la app
-- Ejecuta esto en: Supabase → SQL Editor → New query → Run
--
-- Corre DESPUÉS de `schema.sql` y de `saldo_ia.sql`: redefine
-- `canjear_codigo`, y la que gana es la última que se ejecuta.
--
-- ── Qué cambia ─────────────────────────────────────────────────────────────
--
-- Hasta hoy `accesos` solo sabía decir «este alumno pagó», y eso bastaba
-- porque solo había una materia que abrir. Con Patología Clínica y Semiología
-- en camino hay que poder abrir una y dejar cerradas las otras — que es
-- exactamente lo que faltaba cuando se retiró el plan «Un parcial» (ver el
-- comentario de `lib/planes.ts`, que dice qué hacía falta: «un tipo de acceso
-- nuevo en `accesos`, su columna, y el filtro correspondiente»).
--
-- ── Lo que NO puede pasar ──────────────────────────────────────────────────
--
-- Nadie que ya pagó puede perder nada. Quien canjeó un código compró «el
-- semestre», no Farmacología: por eso el default de la columna es 'todas' y
-- no 'farmacologia'. Con 'farmacologia' los renglones viejos quedarían
-- limitados a una materia que el alumno nunca eligió, y el día que se
-- encienda Patología descubriría que su plan ya no la incluye.
--
-- El default se queda en 'todas' también para lo que venga: un código que se
-- inserte sin decir materia vende el plan completo, que es el que más cuesta.
-- Equivocarse por ahí regala de más una vez; equivocarse al revés le cobra de
-- más a alguien que ya pagó.
-- ============================================================

-- ---------- ACCESOS ----------
alter table public.accesos
  add column if not exists materia text not null default 'todas';

alter table public.accesos drop constraint if exists accesos_materia_check;
alter table public.accesos add constraint accesos_materia_check
  check (materia in ('todas','farmacologia','patologia','semiologia'));

-- La llave única crece con la columna. Sin esto, un alumno solo podría tener
-- UN renglón 'deep' en total: comprar Patología le rebotaría contra el
-- `unique (user_id, tipo)` que puso `schema.sql`, y el `on conflict do nothing`
-- del canje se lo tragaría en silencio — código quemado y nada desbloqueado.
alter table public.accesos drop constraint if exists accesos_user_id_tipo_key;
alter table public.accesos drop constraint if exists accesos_user_tipo_materia_key;
alter table public.accesos add constraint accesos_user_tipo_materia_key
  unique (user_id, tipo, materia);

-- La consulta de cada petición: «qué tiene abierto este alumno».
create index if not exists accesos_user_tipo on public.accesos (user_id, tipo);

-- ---------- CÓDIGOS ----------
-- Qué materia abre el código que vendes. 'todas' = el semestre completo.
alter table public.codigos
  add column if not exists materia text not null default 'todas';

alter table public.codigos drop constraint if exists codigos_materia_check;
alter table public.codigos add constraint codigos_materia_check
  check (materia in ('todas','farmacologia','patologia','semiologia'));

-- ---------- INTENTOS ----------
-- De qué materia era el reactivo.
--
-- Sin esta columna el dominio suma por nombre de tema y nada más, y dos
-- materias distintas con un tema que se llame igual —«Diuréticos» en Farma y
-- cualquier homónimo en Patología— se promedian como si fueran el mismo. Hoy
-- no colisiona ningún nombre; el día que colisione, el alumno vería un
-- porcentaje mezclado y no habría nada en los datos que permitiera separarlos
-- hacia atrás. La columna se pone ahora, que es cuando todavía es barata.
--
-- Todo lo que hay registrado es de Farmacología, así que ese es el default de
-- lo ya escrito y también de lo que llegue sin decir materia: un cliente viejo
-- con intentos en su cola local los sube sin el campo, y tiene que seguir
-- contando igual que antes.
alter table public.intentos
  add column if not exists materia text not null default 'farmacologia';

create index if not exists intentos_user_materia on public.intentos (user_id, materia);

-- ============================================================
-- EL CANJE, con materia
--
-- Reemplaza la versión de `saldo_ia.sql`. Lo único que cambia es el `insert`
-- en `accesos`, que ahora dice QUÉ abre; el resto —el `for update` que
-- serializa, el saldo de explicaciones— va idéntico, y se repite entero
-- porque `create or replace function` no sabe parchear un trozo.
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

  if v_row.tipo = 'deep' then
    insert into public.accesos (user_id, tipo, materia)
         values (auth.uid(), 'deep', v_row.materia)
      on conflict (user_id, tipo, materia) do nothing;
  end if;

  if v_row.explicaciones > 0 then
    insert into public.saldo_ia (user_id, explicaciones)
         values (auth.uid(), v_row.explicaciones)
    on conflict (user_id) do update
        set explicaciones = public.saldo_ia.explicaciones + excluded.explicaciones,
            actualizado_en = now();
  end if;

  -- Qué se abrió, para que la app se lo pueda decir al alumno con el nombre de
  -- su materia en vez de con «listo». Se devuelve pegado al 'ok' porque la
  -- función ya promete devolver texto y cambiarle la forma obligaría a tocar
  -- las cinco respuestas que `/api/canjear` mapea.
  if v_row.tipo = 'deep' then
    return 'ok:' || v_row.materia;
  end if;
  return 'ok';
end; $$;

-- ============================================================
-- Cómo generas los códigos que vendes por WhatsApp:
--
--   -- El semestre completo, las tres materias (lo de siempre):
--   insert into public.codigos (codigo, tipo, comprador, caduca_en)
--   values ('SAI-XXXX-2026', 'deep', 'WhatsApp Juan', now() + interval '30 days');
--
--   -- Solo Patología Clínica:
--   insert into public.codigos (codigo, tipo, materia, comprador, caduca_en)
--   values ('SAI-PATO-XXXX', 'deep', 'patologia', 'WhatsApp Ana', now() + interval '30 days');
--
-- Un alumno puede acumular materias: son renglones distintos de `accesos`.
-- ============================================================
