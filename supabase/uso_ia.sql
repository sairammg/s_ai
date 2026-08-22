-- ============================================================
-- s_ai — consumo de IA por alumno, con tope
-- Ejecuta esto en: Supabase → SQL Editor → New query → Run
--
-- Cada llamada a la IA cuesta dinero real. Sin tope, un alumno con la pestaña
-- abierta y un dedo pesado puede gastar en una tarde lo que paga en un
-- semestre. El límite se cuenta aquí y no en el navegador: una bandera de
-- JavaScript la brinca cualquiera con la consola abierta.
-- ============================================================

create table if not exists public.uso_ia (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  -- Qué función se usó: 'explicar', 'mapa'… Sirve para saber qué se paga.
  funcion text not null,
  -- Lo que de verdad devolvió Anthropic, no una estimación nuestra.
  tokens_entrada int not null default 0,
  tokens_salida int not null default 0,
  creado_en timestamptz not null default now()
);

-- La consulta del tope: lo mío, de esta función, dentro de la ventana.
create index if not exists uso_ia_user_funcion_creado
  on public.uso_ia (user_id, funcion, creado_en desc);

alter table public.uso_ia enable row level security;

-- El alumno puede ver su propio consumo (para pintarle cuánto le queda).
-- No hay política de insert ni update: solo escriben las RPC, que corren
-- como definer. Si el alumno pudiera escribir, el tope no valdría nada.
drop policy if exists "uso propio (select)" on public.uso_ia;
create policy "uso propio (select)" on public.uso_ia
  for select using (auth.uid() = user_id);

-- ============================================================
-- Apartar una llamada, contando y validando SIN carrera.
--
-- Ojo con la trampa: contar y después insertar NO basta. Con el aislamiento
-- por defecto de Postgres (read committed), dos peticiones simultáneas leen
-- las dos el mismo conteo, las dos pasan la validación y las dos insertan —
-- el alumno se pasa del tope y la factura la pagas tú.
--
-- El candado de aviso serializa las llamadas del MISMO alumno para la MISMA
-- función durante la transacción. Alumnos distintos no se estorban entre sí,
-- que es lo que se quiere: el tope es por persona, no global.
--
-- Devuelve el id del renglón y cuántas llamadas quedan. Si ya no cabía,
-- devuelve id nulo y restantes -1.
-- ============================================================
-- Se borran las firmas anteriores primero: `create or replace` NO puede
-- cambiar el tipo de retorno («cannot change return type of existing
-- function»), y un cambio de parámetros crearía una sobrecarga en vez de
-- reemplazar. Así este archivo se puede volver a correr las veces que haga
-- falta sin dejar basura ni errores.
drop function if exists public.consumir_ia(text, int, interval);
drop function if exists public.anotar_costo_ia(text, int, int);
drop function if exists public.anotar_costo_ia(bigint, int, int);

create or replace function public.consumir_ia(
  p_funcion text,
  p_tope int,
  p_ventana interval default interval '1 day'
)
returns table (uso_id bigint, restantes int)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_usadas int;
  v_id bigint;
begin
  if v_uid is null then
    return query select null::bigint, -1;
    return;
  end if;

  -- Se libera solo al terminar la transacción.
  perform pg_advisory_xact_lock(hashtext(v_uid::text), hashtext(p_funcion));

  select count(*) into v_usadas
    from public.uso_ia
   where user_id = v_uid
     and funcion = p_funcion
     and creado_en > now() - p_ventana;

  if v_usadas >= p_tope then
    return query select null::bigint, -1;
    return;
  end if;

  insert into public.uso_ia (user_id, funcion)
       values (v_uid, p_funcion)
    returning id into v_id;

  return query select v_id, p_tope - v_usadas - 1;
end;
$$;

-- ============================================================
-- Anotar lo que costó de verdad, ya que Anthropic respondió.
--
-- Se separa del apartado a propósito: el cupo se reserva ANTES de llamar, para
-- que un alumno no dispare veinte peticiones mientras la primera va en vuelo.
--
-- Recibe el id exacto y no «el más reciente»: con dos llamadas en vuelo, «el
-- más reciente» hace que las dos escriban sobre el mismo renglón y el costo
-- queda mal contado. El `where user_id` impide anotar sobre el renglón de otro.
-- ============================================================
create or replace function public.anotar_costo_ia(
  p_uso_id bigint,
  p_entrada int,
  p_salida int
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then return; end if;
  update public.uso_ia
     set tokens_entrada = p_entrada,
         tokens_salida  = p_salida
   where id = p_uso_id
     and user_id = auth.uid();
end;
$$;

-- ============================================================
-- Devolver el cupo cuando la llamada no sirvió.
--
-- El cupo se aparta ANTES de llamar a Anthropic —si se apartara después,
-- veinte peticiones simultáneas pasarían todas mientras la primera va en
-- vuelo—. El precio de esa decisión es que un fallo nuestro le cuesta un uso
-- al alumno: cuando la llave de producción quedó inválida, catorce intentos
-- fallidos le comieron catorce de sus treinta explicaciones del día.
--
-- Se borra el renglón en vez de marcarlo: `consumir_ia` cuenta filas, así que
-- una fila marcada seguiría ocupando lugar. Lo que se pierde es el registro de
-- que hubo un intento fallido, y eso no se estaba usando para nada.
--
-- El `where user_id` impide soltar el renglón de otro alumno.
-- ============================================================
drop function if exists public.soltar_ia(bigint);

create or replace function public.soltar_ia(p_uso_id bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then return; end if;
  delete from public.uso_ia
   where id = p_uso_id
     and user_id = auth.uid()
     -- Solo si nunca se anotó un costo: si ya tiene tokens, la llamada sí se
     -- pagó y devolver el cupo sería regalar dinero.
     and tokens_entrada = 0
     and tokens_salida = 0;
end;
$$;
