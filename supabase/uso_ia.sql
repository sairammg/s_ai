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

create index if not exists uso_ia_user_creado on public.uso_ia (user_id, creado_en desc);

alter table public.uso_ia enable row level security;

-- El alumno puede ver su propio consumo (para pintarle cuánto le queda).
-- No hay política de insert: solo escribe la RPC, que corre como definer.
drop policy if exists "uso propio (select)" on public.uso_ia;
create policy "uso propio (select)" on public.uso_ia
  for select using (auth.uid() = user_id);

-- ============================================================
-- Consumir una llamada, contando y validando en la MISMA transacción.
--
-- Hacerlo en dos pasos —leer el conteo y luego insertar— deja una ventana en
-- la que dos pestañas abiertas se pasan del tope las dos. Aquí el insert va
-- condicionado al conteo, así que o cabe o no cabe, sin punto intermedio.
--
-- Devuelve cuántas llamadas quedan, o -1 si ya no cabía.
-- ============================================================
create or replace function public.consumir_ia(
  p_funcion text,
  p_tope int,
  p_ventana interval default interval '1 day'
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_usadas int;
begin
  if auth.uid() is null then
    return -1;
  end if;

  select count(*) into v_usadas
  from public.uso_ia
  where user_id = auth.uid()
    and funcion = p_funcion
    and creado_en > now() - p_ventana;

  if v_usadas >= p_tope then
    return -1;
  end if;

  insert into public.uso_ia (user_id, funcion) values (auth.uid(), p_funcion);
  return p_tope - v_usadas - 1;
end;
$$;

-- ============================================================
-- Anotar lo que costó de verdad, ya que Anthropic respondió.
-- Se separa del consumo a propósito: el cupo se aparta ANTES de llamar, para
-- que un alumno no dispare veinte peticiones mientras la primera va en vuelo.
-- ============================================================
create or replace function public.anotar_costo_ia(
  p_funcion text,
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
     set tokens_entrada = p_entrada, tokens_salida = p_salida
   where id = (
     select id from public.uso_ia
      where user_id = auth.uid() and funcion = p_funcion
      order by creado_en desc limit 1
   );
end;
$$;
