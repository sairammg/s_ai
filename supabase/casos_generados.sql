-- ═══════════════════════════════════════════════════════════════════════════
-- CASOS GENERADOS · la bandeja de salida del pipeline
--
-- Aquí aterriza lo que produce `~/Documents/sai-pipeline`. NO es el banco que
-- lee la app: hoy el banco vive en el código, y esta tabla es el sitio donde
-- los casos esperan mientras se revisan. El día que la app los lea, se lee de
-- aquí filtrando por `estado = 'publicado'`.
--
-- LA DECISIÓN QUE MÁS PESA ESTÁ EN LAS POLÍTICAS, Y ES QUE NO HAY NINGUNA.
--
-- Se activa RLS y no se crea una sola política de lectura. Con RLS puesta y
-- cero políticas, PostgREST no devuelve NADA a `anon` ni a `authenticated`:
-- ni una fila, ni un conteo. Solo entra la service key, que es la que usa el
-- pipeline y la que salta RLS por diseño.
--
-- Es a propósito y es lo contrario de un descuido. Un caso clínico con su
-- viñeta, sus cinco pistas y su desglose es EL producto: son $299 el semestre.
-- Una tabla con seiscientos de esos legible con la clave anónima —que viaja en
-- el JavaScript de cualquier navegador— es el banco entero regalado. Y aquí,
-- además, viven los casos SIN revisar: los que el solver marcó para mirar a
-- mano y los que están a medias.
--
-- Cuando llegue el momento de que la app los muestre, la política se escribe
-- entonces y se escribe estrecha: `estado = 'publicado'` y comprobando el plan
-- del alumno, como ya hace el resto de la app. No antes.
--
-- Correr entero en el SQL Editor de Supabase. Es idempotente: se puede volver
-- a pegar sin romper nada.
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists public.casos_generados (
  -- La llave es el id que pone el generador («P-TB-03»), no un serial. El
  -- pipeline hace `upsert(..., on_conflict="id")`, así que volver a subir un
  -- caso corregido lo REEMPLAZA en vez de duplicarlo. Esa es la razón de que
  -- la llave sea texto y no un número: tiene que poder calcularla quien genera.
  id                text primary key check (id ~ '^[A-Z0-9-]+$'),

  tema              text not null,
  -- En minúsculas y con guion bajo, como lo pide el esquema del pipeline.
  concepto          text not null check (concepto ~ '^[a-z_]+$'),

  nivel             text not null check (nivel in ('1P', '2P', '3P')),
  dificultad        text not null check (dificultad in ('facil', 'media', 'dificil')),

  -- Los temas que más pesan en el examen. Es el mismo ×1.6 de la app.
  asesino           boolean not null,

  tipo_pregunta     text not null check (tipo_pregunta in (
                      'diagnóstico', 'causa', 'conducta_inicial', 'hallazgo_esperado',
                      'farmaco_responsable', 'error_a_evitar', 'conducta')),

  -- La tarjeta de la que salió. Sirve para no repetir y para saber qué
  -- objetivos del temario siguen sin caso.
  tarjeta_origen    text not null check (length(tarjeta_origen) >= 10),

  -- CINCO, ni cuatro ni seis: el solver lee de una en una y mide en cuál
  -- acierta. Con otro número esa medida deja de comparar.
  --
  -- El `coalesce` no sobra: `array_length` de un arreglo VACÍO devuelve nulo,
  -- no cero, y un `check` que da nulo se considera cumplido. Sin él, `pistas`
  -- en `{}` pasaba el candado — que es justo el caso que más ganas tiene de
  -- colarse, porque es lo que llega cuando el generador falla a la mitad.
  pistas            text[] not null check (coalesce(array_length(pistas, 1), 0) = 5),

  -- `vineta` es la concatenación de las cinco pistas. Se guarda aparte y no se
  -- calcula al leer porque el pipeline ya la valida así —una de sus reglas en
  -- código es literalmente `vineta == ' '.join(pistas)`— y duplicar esa lógica
  -- en SQL sería una segunda verdad que se desincroniza.
  vineta            text not null check (length(vineta) >= 600),

  pregunta          text not null check (length(pregunta) between 15 and 120),
  respuesta         text not null check (length(respuesta) between 12 and 50),

  -- Tres, siempre. Cada uno con su texto, la creencia que lleva a elegirlo y
  -- qué tendría que cambiar del caso para que fuera correcto.
  distractores      jsonb not null check (jsonb_array_length(distractores) = 3),

  porque            text not null check (length(porque) between 700 and 2200),
  referencia_gpc    text,

  -- En qué pista lo resolvió el solver, de 1 a 5; 6 significa que no lo
  -- resolvió. Nulo mientras no haya pasado por esa etapa.
  dificultad_solver smallint check (dificultad_solver between 1 and 6),

  -- Cuatro llaves: la respuesta y sus tres hermanos. La de la respuesta va en
  -- nulo; las otras dicen en qué pista se descartan.
  --
  -- Solo se comprueba que sea un objeto.
  --
  -- Llegó a contar las llaves con
  -- `jsonb_array_length(jsonb_path_query_array(m,'$.keyvalue()'))=4`, porque un
  -- `check` no admite subconsultas y `jsonb_object_keys` devuelve un conjunto.
  -- Se retiró: era la única construcción no rutinaria del archivo, el script
  -- falló entero al pegarlo —el editor de Supabase corre todo en una
  -- transacción, así que un error deja CERO tablas— y no había forma de
  -- probarla aquí, sin Postgres en la máquina.
  --
  -- No se pierde la regla: «las llaves de matriz_hermanos son exactamente
  -- {respuesta} ∪ {distractores}» ya la comprueba `validar` del pipeline, que
  -- es quien la entiende de verdad. La base solo tiene que recibir.
  matriz_hermanos   jsonb not null check (jsonb_typeof(matriz_hermanos) = 'object'),

  veredicto         text check (veredicto in (
                      'aceptado', 'aceptado_dificil', 'regenerar',
                      'fuga_forma', 'revision_humana')),

  -- El ciclo de vida. `borrador` sale del generador, `validado` pasa esquema y
  -- reglas, `revision` es lo que un humano tiene que mirar, `publicado` es lo
  -- único que la app enseñará, y `retirado` es lo que se saca sin borrarlo
  -- —porque el id vive en los intentos de los alumnos—.
  estado            text not null default 'borrador' check (estado in (
                      'borrador', 'validado', 'revision', 'publicado', 'retirado')),

  creado_en         timestamptz not null default now(),
  tocado_en         timestamptz not null default now()
);

-- Las tres consultas que se van a hacer de verdad: «qué hay de este tema»,
-- «qué falta por revisar» y «qué objetivos del temario siguen sin caso».
create index if not exists casos_generados_tema_idx
  on public.casos_generados (tema);
create index if not exists casos_generados_estado_idx
  on public.casos_generados (estado);
create index if not exists casos_generados_tarjeta_idx
  on public.casos_generados (tarjeta_origen);

-- `tocado_en` se mueve solo. Sin esto un upsert deja la fecha del primer
-- guardado y no hay forma de saber qué se corrigió y cuándo.
create or replace function public.casos_generados_tocar()
returns trigger language plpgsql as $$
begin
  new.tocado_en := now();
  return new;
end;
$$;

drop trigger if exists casos_generados_tocar on public.casos_generados;
create trigger casos_generados_tocar
  before update on public.casos_generados
  for each row execute function public.casos_generados_tocar();

-- ── EL CANDADO ────────────────────────────────────────────────────────────
-- RLS puesta y CERO políticas. No es que falten: es la configuración. Con RLS
-- activa y sin política, `anon` y `authenticated` no ven ni una fila. La
-- service key entra porque salta RLS, y es la única que el pipeline usa.
--
-- Si algún día esto empieza a devolver filas a la clave anónima, es que
-- alguien añadió una política. Revísala antes de aceptarla: el contenido de
-- esta tabla es el producto.
alter table public.casos_generados enable row level security;

-- Y por si acaso, de forma explícita: los roles del navegador no tienen
-- permiso ni a nivel de tabla. RLS y GRANT son dos candados distintos, y con
-- los dos puestos hace falta equivocarse dos veces para abrirla.
revoke all on public.casos_generados from anon, authenticated;
