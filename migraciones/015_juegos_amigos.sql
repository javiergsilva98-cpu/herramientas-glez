-- 015_juegos_amigos.sql
-- Minijuegos: jugar con amigos. Visitas, favores, regalos y encargos entre dos.
--
-- Cómo queda protegido:
--   * Ninguna de estas tablas se puede leer ni escribir directamente desde la
--     app. Todo pasa por las funciones de abajo, que miran quién eres.
--   * La partida (juegos_partidas) sigue siendo solo de su dueño. Los amigos
--     ven una copia aparte de la granja, sin dinero ni correo.
--   * Nadie ve nada tuyo hasta que las dos partes aceptan la amistad.
--   * No se pueden mandar textos: solo números de pegatina y de frase.
--
-- No toca ninguna tabla que ya exista. Se puede ejecutar más de una vez.
-- Ejecuta este script en el SQL editor de tu proyecto Supabase.

begin;

-- ---- Tablas ----

-- El nombre y el código de amigo de cada persona en cada juego.
create table if not exists public.juegos_jugadores (
  user_id uuid not null references auth.users (id) on delete cascade,
  juego text not null check (juego ~ '^[a-z0-9-]{1,40}$'),
  codigo text not null unique,
  nombre text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, juego)
);

-- Una fila por pareja, siempre con el identificador menor en "a".
create table if not exists public.juegos_amistades (
  juego text not null,
  a uuid not null,
  b uuid not null,
  pedida_por uuid not null,
  aceptada boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (juego, a, b),
  check (a < b),
  check (pedida_por in (a, b)),
  foreign key (a, juego) references public.juegos_jugadores (user_id, juego) on delete cascade,
  foreign key (b, juego) references public.juegos_jugadores (user_id, juego) on delete cascade
);
create index if not exists juegos_amistades_b on public.juegos_amistades (b, juego);

-- Lo que ven los amigos al visitarte.
create table if not exists public.juegos_escaparates (
  user_id uuid not null,
  juego text not null,
  datos jsonb not null check (jsonb_typeof(datos) = 'object' and pg_column_size(datos) < 200000),
  updated_at timestamptz not null default now(),
  primary key (user_id, juego),
  foreign key (user_id, juego) references public.juegos_jugadores (user_id, juego) on delete cascade
);

-- Regalos, favores y firmas que esperan a que su dueño abra el juego.
create table if not exists public.juegos_buzon (
  id bigint generated always as identity primary key,
  juego text not null,
  de uuid not null,
  para uuid not null,
  tipo text not null check (tipo in ('regalo', 'favor', 'firma')),
  datos jsonb not null,
  dia date not null default (now() at time zone 'Europe/Madrid')::date,
  visto boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (de, juego) references public.juegos_jugadores (user_id, juego) on delete cascade,
  foreign key (para, juego) references public.juegos_jugadores (user_id, juego) on delete cascade
);
create index if not exists juegos_buzon_para on public.juegos_buzon (para, juego) where not visto;
create index if not exists juegos_buzon_de on public.juegos_buzon (de, para, juego, dia);

-- Encargos entre dos. "pide", "de_a" y "de_b" son del tipo {"egg": 200}.
create table if not exists public.juegos_encargos (
  id bigint generated always as identity primary key,
  juego text not null,
  a uuid not null,
  b uuid not null,
  motivo integer not null,
  pide jsonb not null,
  de_a jsonb not null default '{}',
  de_b jsonb not null default '{}',
  acabado boolean not null default false,
  dejado boolean not null default false,
  -- Con el premio cobrado o, si se dejó a medias, con lo suyo recuperado.
  cobrado_a boolean not null default false,
  cobrado_b boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (juego, a, b) references public.juegos_amistades (juego, a, b) on delete cascade
);
-- Solo uno a medias por pareja.
create unique index if not exists juegos_encargos_abierto
  on public.juegos_encargos (juego, a, b) where not acabado and not dejado;

-- Sin políticas a propósito: desde la app nadie llega a las tablas.
alter table public.juegos_jugadores enable row level security;
alter table public.juegos_amistades enable row level security;
alter table public.juegos_escaparates enable row level security;
alter table public.juegos_buzon enable row level security;
alter table public.juegos_encargos enable row level security;
revoke all on public.juegos_jugadores, public.juegos_amistades,
  public.juegos_escaparates, public.juegos_buzon, public.juegos_encargos
  from anon, authenticated;

-- ---- Piezas internas ----
-- Tampoco se pueden llamar desde la app.

create or replace function public.juegos__yo(p_juego text)
returns uuid language plpgsql stable security definer set search_path = '' as $$
declare v uuid := auth.uid();
begin
  if v is null then raise exception 'sin_sesion'; end if;
  if not exists (select 1 from public.juegos_jugadores where user_id = v and juego = p_juego) then
    raise exception 'sin_jugador';
  end if;
  return v;
end;
$$;

-- Devuelve al amigo si la amistad está aceptada, y bloquea la fila de la
-- pareja: así dos envíos a la vez no se saltan los límites del día.
create or replace function public.juegos__amigo(p_juego text, p_codigo text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare yo uuid := public.juegos__yo(p_juego); el uuid;
begin
  select user_id into el from public.juegos_jugadores
    where codigo = upper(p_codigo) and juego = p_juego;
  perform 1 from public.juegos_amistades
    where juego = p_juego and a = least(yo, el) and b = greatest(yo, el) and aceptada
    for update;
  if not found then raise exception 'no_sois_amigos'; end if;
  return el;
end;
$$;

-- {"cosa": cantidad}: de 1 a 4 cosas, nombres sencillos y cantidades enteras.
create or replace function public.juegos__lista_ok(p jsonb, p_max integer)
returns boolean language plpgsql immutable set search_path = '' as $$
begin
  if p is null or jsonb_typeof(p) <> 'object' then return false; end if;
  return (select count(*) between 1 and 4
      and bool_and(key ~ '^[a-z]{1,16}$' and value ~ '^[0-9]{1,4}$')
    from jsonb_each_text(p))
    and (select bool_and(case when value ~ '^[0-9]{1,4}$' then value::int between 1 and p_max else false end)
      from jsonb_each_text(p));
end;
$$;

-- ---- Lo que usa el juego ----

-- Darse de alta o cambiar de nombre. Devuelve tu código de amigo.
create or replace function public.juegos_alta(p_juego text, p_nombre text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid();
  n text := btrim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g'));
  letras constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  c text; r text; azar bytea;
begin
  if yo is null then raise exception 'sin_sesion'; end if;
  if n !~ '^[[:alnum:]áéíóúüñçàèòïÁÉÍÓÚÜÑÇÀÈÒÏ ]{1,16}$' then raise exception 'nombre_no_valido'; end if;
  update public.juegos_jugadores set nombre = n
    where user_id = yo and juego = p_juego returning codigo into r;
  if r is not null then return r; end if;
  for i in 1..5 loop
    -- Ocho letras al azar de verdad: no se puede adivinar el de otra persona.
    azar := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    select string_agg(substr(letras, get_byte(azar, k) % 32 + 1, 1), '') into c
      from unnest(array[0, 1, 2, 3, 4, 5, 10, 11]) as k;
    insert into public.juegos_jugadores (user_id, juego, codigo, nombre)
      values (yo, p_juego, c, n) on conflict do nothing returning codigo into r;
    if r is not null then return r; end if;
    select codigo into r from public.juegos_jugadores where user_id = yo and juego = p_juego;
    if r is not null then return r; end if;
  end loop;
  raise exception 'reintentar';
end;
$$;

-- Pedir amistad con un código. Si la otra persona ya te la había pedido, queda
-- aceptada. Devuelve 'pendiente' o 'aceptada'.
create or replace function public.juegos_amigo_pedir(p_juego text, p_codigo text)
returns text language plpgsql security definer set search_path = '' as $$
declare yo uuid := public.juegos__yo(p_juego); el uuid; f public.juegos_amistades;
begin
  select user_id into el from public.juegos_jugadores
    where codigo = upper(btrim(p_codigo)) and juego = p_juego;
  if el is null then raise exception 'codigo_no_existe'; end if;
  if el = yo then raise exception 'es_tu_codigo'; end if;
  select * into f from public.juegos_amistades
    where juego = p_juego and a = least(yo, el) and b = greatest(yo, el) for update;
  if found then
    if not f.aceptada and f.pedida_por = el then
      update public.juegos_amistades set aceptada = true
        where juego = p_juego and a = f.a and b = f.b;
      return 'aceptada';
    end if;
    return case when f.aceptada then 'aceptada' else 'pendiente' end;
  end if;
  if (select count(*) from public.juegos_amistades where juego = p_juego and yo in (a, b)) >= 20
    or (select count(*) from public.juegos_amistades where juego = p_juego and el in (a, b)) >= 20
  then raise exception 'demasiados_amigos'; end if;
  insert into public.juegos_amistades (juego, a, b, pedida_por)
    values (p_juego, least(yo, el), greatest(yo, el), yo) on conflict do nothing;
  return 'pendiente';
end;
$$;

-- Aceptar una petición que te han hecho.
create or replace function public.juegos_amigo_aceptar(p_juego text, p_codigo text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare yo uuid := public.juegos__yo(p_juego); el uuid;
begin
  select user_id into el from public.juegos_jugadores
    where codigo = upper(p_codigo) and juego = p_juego;
  update public.juegos_amistades set aceptada = true
    where juego = p_juego and a = least(yo, el) and b = greatest(yo, el) and pedida_por = el;
  return found;
end;
$$;

-- Rechazar una petición, retirarla o dejar de ser amigos. Los encargos a
-- medias de la pareja desaparecen y lo que no hubieras abierto, también.
create or replace function public.juegos_amigo_quitar(p_juego text, p_codigo text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare yo uuid := public.juegos__yo(p_juego); el uuid; hecho boolean;
begin
  select user_id into el from public.juegos_jugadores
    where codigo = upper(p_codigo) and juego = p_juego;
  delete from public.juegos_amistades
    where juego = p_juego and a = least(yo, el) and b = greatest(yo, el);
  hecho := found;
  if hecho then
    update public.juegos_buzon set visto = true
      where juego = p_juego and not visto and ((de = yo and para = el) or (de = el and para = yo));
  end if;
  return hecho;
end;
$$;

-- Todo lo que necesita el juego al abrirse, de una vez.
create or replace function public.juegos_panorama(p_juego text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare yo uuid := auth.uid(); hoy date := (now() at time zone 'Europe/Madrid')::date; mio public.juegos_jugadores;
begin
  if yo is null then raise exception 'sin_sesion'; end if;
  select * into mio from public.juegos_jugadores where user_id = yo and juego = p_juego;
  if not found then return jsonb_build_object('yo', null, 'amigos', '[]'::jsonb, 'buzon', '[]'::jsonb, 'encargos', '[]'::jsonb); end if;
  return jsonb_build_object(
    'yo', jsonb_build_object('codigo', mio.codigo, 'nombre', mio.nombre),
    'amigos', (select coalesce(jsonb_agg(jsonb_build_object(
        'codigo', j.codigo, 'nombre', j.nombre, 'aceptada', f.aceptada, 'mia', f.pedida_por = yo,
        'granja', case when f.aceptada then e.updated_at end,
        'regalo', exists (select 1 from public.juegos_buzon m where m.de = yo and m.para = j.user_id and m.juego = p_juego and m.dia = hoy and m.tipo = 'regalo'),
        'firma', exists (select 1 from public.juegos_buzon m where m.de = yo and m.para = j.user_id and m.juego = p_juego and m.dia = hoy and m.tipo = 'firma'),
        'favores', (select count(*) from public.juegos_buzon m where m.de = yo and m.para = j.user_id and m.juego = p_juego and m.dia = hoy and m.tipo = 'favor')
      ) order by f.created_at), '[]'::jsonb)
      from public.juegos_amistades f
      join public.juegos_jugadores j on j.juego = f.juego and j.user_id = case when f.a = yo then f.b else f.a end
      left join public.juegos_escaparates e on e.user_id = j.user_id and e.juego = j.juego
      where f.juego = p_juego and yo in (f.a, f.b)),
    'buzon', (select coalesce(jsonb_agg(x.o order by x.id), '[]'::jsonb) from (
      select m.id, jsonb_build_object('id', m.id, 'de', j.codigo, 'nombre', j.nombre, 'tipo', m.tipo, 'datos', m.datos, 'dia', m.dia) as o
      from public.juegos_buzon m
      join public.juegos_jugadores j on j.user_id = m.de and j.juego = m.juego
      where m.para = yo and m.juego = p_juego and not m.visto order by m.id limit 100) x),
    'encargos', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id, 'con', j.codigo, 'nombre', j.nombre, 'motivo', c.motivo, 'pide', c.pide, 'acabado', c.acabado, 'dejado', c.dejado,
        'mio', case when c.a = yo then c.de_a else c.de_b end,
        'suyo', case when c.a = yo then c.de_b else c.de_a end) order by c.id), '[]'::jsonb)
      from public.juegos_encargos c
      join public.juegos_jugadores j on j.juego = c.juego and j.user_id = case when c.a = yo then c.b else c.a end
      where c.juego = p_juego and yo in (c.a, c.b)
        and not case when c.a = yo then c.cobrado_a else c.cobrado_b end));
end;
$$;

-- Guardar lo que verán los amigos. Por si acaso, el dinero se quita también aquí.
create or replace function public.juegos_escaparate_guardar(p_juego text, p_datos jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare yo uuid := public.juegos__yo(p_juego);
begin
  if jsonb_typeof(p_datos) is distinct from 'object' then raise exception 'datos_no_validos'; end if;
  insert into public.juegos_escaparates (user_id, juego, datos)
    values (yo, p_juego, p_datos - array['cash', 'coins', 'paid', 'sales'])
    on conflict (user_id, juego) do update set datos = excluded.datos, updated_at = now();
end;
$$;

create or replace function public.juegos_escaparate_ver(p_juego text, p_codigo text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare el uuid := public.juegos__amigo(p_juego, p_codigo);
begin
  return (select datos from public.juegos_escaparates where user_id = el and juego = p_juego);
end;
$$;

-- Mandar algo a un amigo. Por persona y día: un regalo, cinco favores y una firma.
--   regalo: {"cosa": "egg", "n": 5}
--   favor:  {"que": "mimo", "a": "sheep"}
--   firma:  {"pegatina": 3, "frase": 7}
create or replace function public.juegos_enviar(p_juego text, p_codigo text, p_tipo text, p_datos jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := public.juegos__yo(p_juego);
  el uuid := public.juegos__amigo(p_juego, p_codigo);
  hoy date := (now() at time zone 'Europe/Madrid')::date;
  limpio jsonb; r bigint;
begin
  if p_tipo = 'regalo' and p_datos->>'cosa' ~ '^[a-z0-9]{1,16}$' and p_datos->>'n' ~ '^([1-9]|1[0-9]|20)$' then
    limpio := jsonb_build_object('cosa', p_datos->>'cosa', 'n', (p_datos->>'n')::int);
  elsif p_tipo = 'favor' and p_datos->>'que' ~ '^[a-z]{1,16}$' and p_datos->>'a' ~ '^[a-z0-9]{1,16}$' then
    limpio := jsonb_build_object('que', p_datos->>'que', 'a', p_datos->>'a');
  elsif p_tipo = 'firma' and p_datos->>'pegatina' ~ '^[0-9]{1,2}$' and p_datos->>'frase' ~ '^[0-9]{1,2}$' then
    limpio := jsonb_build_object('pegatina', (p_datos->>'pegatina')::int, 'frase', (p_datos->>'frase')::int);
  else
    raise exception 'datos_no_validos';
  end if;
  if (select count(*) from public.juegos_buzon
      where de = yo and para = el and juego = p_juego and dia = hoy and tipo = p_tipo)
    >= (case p_tipo when 'favor' then 5 else 1 end)
  then raise exception 'limite_del_dia'; end if;
  -- Lo abierto hace más de un mes ya no hace falta.
  delete from public.juegos_buzon where para = el and juego = p_juego and visto and dia < hoy - 30;
  insert into public.juegos_buzon (juego, de, para, tipo, datos)
    values (p_juego, yo, el, p_tipo, limpio) returning id into r;
  return r;
end;
$$;

-- Marcar como recibido lo que ya está en tu granja.
create or replace function public.juegos_recibido(p_juego text, p_ids bigint[])
returns void language sql security definer set search_path = '' as $$
  update public.juegos_buzon set visto = true
  where para = auth.uid() and juego = p_juego and id = any(p_ids);
$$;

-- Empezar un encargo entre dos. Si ya hay uno a medias, devuelve ese.
create or replace function public.juegos_encargo_abrir(p_juego text, p_codigo text, p_motivo integer, p_pide jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := public.juegos__yo(p_juego);
  el uuid := public.juegos__amigo(p_juego, p_codigo);
  r bigint;
begin
  select id into r from public.juegos_encargos
    where juego = p_juego and a = least(yo, el) and b = greatest(yo, el) and not acabado and not dejado;
  if r is not null then return r; end if;
  if not public.juegos__lista_ok(p_pide, 999) or p_motivo is null or p_motivo not between 0 and 99 then
    raise exception 'datos_no_validos';
  end if;
  insert into public.juegos_encargos (juego, a, b, motivo, pide)
    values (p_juego, least(yo, el), greatest(yo, el), p_motivo, p_pide) returning id into r;
  return r;
end;
$$;

-- Aportar a un encargo. Devuelve cuánto se ha aceptado: nunca más de lo que falta.
create or replace function public.juegos_encargo_aportar(p_id bigint, p_cosa text, p_n integer)
returns integer language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid(); c public.juegos_encargos; falta integer; n integer;
begin
  select * into c from public.juegos_encargos where id = p_id and yo in (a, b) for update;
  if not found then raise exception 'encargo_no_existe'; end if;
  if c.acabado or c.dejado or p_n is null or p_n < 1 or p_cosa is null or not c.pide ? p_cosa then return 0; end if;
  falta := (c.pide->>p_cosa)::int - coalesce((c.de_a->>p_cosa)::int, 0) - coalesce((c.de_b->>p_cosa)::int, 0);
  n := least(p_n, falta);
  if n < 1 then return 0; end if;
  if c.a = yo then
    c.de_a := jsonb_set(c.de_a, array[p_cosa], to_jsonb(coalesce((c.de_a->>p_cosa)::int, 0) + n));
  else
    c.de_b := jsonb_set(c.de_b, array[p_cosa], to_jsonb(coalesce((c.de_b->>p_cosa)::int, 0) + n));
  end if;
  update public.juegos_encargos set de_a = c.de_a, de_b = c.de_b,
    acabado = (select bool_and(coalesce((c.de_a->>k)::int, 0) + coalesce((c.de_b->>k)::int, 0) >= v::int)
      from jsonb_each_text(c.pide) as t(k, v))
    where id = p_id;
  return n;
end;
$$;

-- Dejar un encargo a medias. Cada uno recupera en su granja lo que había puesto.
-- Devuelve false si ya estaba acabado o dejado.
create or replace function public.juegos_encargo_dejar(p_id bigint)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.juegos_encargos set dejado = true
    where id = p_id and auth.uid() in (a, b) and not acabado and not dejado;
  return found;
end;
$$;

-- Marcar que ya tienes el premio de un encargo acabado, o lo tuyo si se dejó.
create or replace function public.juegos_encargo_cobrado(p_id bigint)
returns void language sql security definer set search_path = '' as $$
  update public.juegos_encargos
  set cobrado_a = cobrado_a or a = auth.uid(), cobrado_b = cobrado_b or b = auth.uid()
  where id = p_id and (acabado or dejado) and auth.uid() in (a, b);
$$;

-- ---- Permisos ----
-- Supabase deja llamar a las funciones nuevas a cualquiera. Aquí, solo con
-- sesión, y las internas, a nadie.

do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and (p.proname like 'juegos\_\_%' or p.proname in ('juegos_alta', 'juegos_amigo_pedir',
        'juegos_amigo_aceptar', 'juegos_amigo_quitar', 'juegos_panorama', 'juegos_escaparate_guardar',
        'juegos_escaparate_ver', 'juegos_enviar', 'juegos_recibido', 'juegos_encargo_abrir',
        'juegos_encargo_aportar', 'juegos_encargo_dejar', 'juegos_encargo_cobrado'))
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    if f::text not like '%juegos\_\_%' then
      execute format('grant execute on function %s to authenticated', f);
    end if;
  end loop;
end;
$$;

commit;
