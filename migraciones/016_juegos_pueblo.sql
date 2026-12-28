-- 016_juegos_pueblo.sql
-- Minijuegos: el pueblo que dos amigos levantan juntos en Mi corral.
--
-- Cómo queda protegido:
--   * Igual que el modo de amigos (015): las tablas no se pueden leer ni
--     escribir desde la app. Todo pasa por las funciones de abajo.
--   * Solo entran en un pueblo sus dos vecinos, y mientras sean amigos. Si
--     dejan de serlo, el pueblo no se borra: vuelve si vuelven a serlo.
--   * El reloj de las obras es el de la base de datos, no el del móvil.
--   * Cada entrega lleva un número propio: si se corta la conexión y se repite,
--     cuenta una sola vez.
--
-- No toca las partidas ni ninguna tabla que ya exista. Se puede ejecutar más de
-- una vez. Necesita la 015.
-- Ejecuta este script en el SQL editor de tu proyecto Supabase.

begin;

-- ---- Tablas ----

-- Un pueblo por pareja, siempre con el identificador menor en "a".
create table if not exists public.juegos_pueblos (
  id bigint generated always as identity primary key,
  juego text not null,
  a uuid not null,
  b uuid not null,
  -- Lo que se decide entre los dos y no es una obra: sitios, colores, nombre…
  datos jsonb not null default '{}' check (jsonb_typeof(datos) = 'object' and pg_column_size(datos) < 200000),
  created_at timestamptz not null default now(),
  unique (juego, a, b),
  check (a < b),
  foreign key (a, juego) references public.juegos_jugadores (user_id, juego) on delete cascade,
  foreign key (b, juego) references public.juegos_jugadores (user_id, juego) on delete cascade
);
create index if not exists juegos_pueblos_b on public.juegos_pueblos (b, juego);

-- Las fases de las obras, numeradas desde 1. "pide" lo ponen entre los dos;
-- "cada" lo tiene que poner cada uno. Las dos son del tipo {"egg": 40}.
create table if not exists public.juegos_pueblo_fases (
  pueblo bigint not null references public.juegos_pueblos (id) on delete cascade,
  n integer not null check (n between 1 and 500),
  clave text not null check (clave ~ '^[a-z0-9]{1,24}$'),
  pide jsonb not null,
  cada jsonb not null default '{}',
  precio integer not null check (precio between 0 and 50000000),
  dura integer not null check (dura between 60 and 86400),
  de_a jsonb not null default '{}',
  de_b jsonb not null default '{}',
  eur_a integer not null default 0,
  eur_b integer not null default 0,
  ayudas integer not null default 0,
  llena timestamptz,
  empieza timestamptz,
  acaba timestamptz,
  primary key (pueblo, n)
);

-- Lo que se aceptó de cada entrega, para poder repetirla sin que cuente dos veces.
create table if not exists public.juegos_pueblo_entregas (
  id uuid primary key,
  pueblo bigint not null references public.juegos_pueblos (id) on delete cascade,
  de uuid not null,
  n integer not null,
  cosas jsonb not null,
  eur integer not null,
  created_at timestamptz not null default now()
);
create index if not exists juegos_pueblo_entregas_de on public.juegos_pueblo_entregas (de, created_at);

-- Por dónde anda cada uno, para que el otro lo vea.
create table if not exists public.juegos_pueblo_presencia (
  pueblo bigint not null references public.juegos_pueblos (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  datos jsonb not null,
  visto timestamptz not null default now(),
  primary key (pueblo, user_id)
);

-- Sin políticas a propósito: desde la app nadie llega a las tablas.
alter table public.juegos_pueblos enable row level security;
alter table public.juegos_pueblo_fases enable row level security;
alter table public.juegos_pueblo_entregas enable row level security;
alter table public.juegos_pueblo_presencia enable row level security;
revoke all on public.juegos_pueblos, public.juegos_pueblo_fases,
  public.juegos_pueblo_entregas, public.juegos_pueblo_presencia
  from anon, authenticated;

-- ---- Piezas internas ----
-- Tampoco se pueden llamar desde la app.

-- El pueblo, solo si es tuyo y seguís siendo amigos. Con p_cierra bloquea su
-- fila: dos entregas a la vez se cuentan una detrás de otra.
create or replace function public.juegos__pueblo(p_id bigint, p_cierra boolean)
returns public.juegos_pueblos language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid(); p public.juegos_pueblos;
begin
  if yo is null then raise exception 'sin_sesion'; end if;
  if p_cierra then
    select * into p from public.juegos_pueblos where id = p_id and yo in (a, b) for update;
  else
    select * into p from public.juegos_pueblos where id = p_id and yo in (a, b);
  end if;
  if p.id is null then raise exception 'pueblo_no_existe'; end if;
  if not exists (select 1 from public.juegos_amistades f
      where f.juego = p.juego and f.a = p.a and f.b = p.b and f.aceptada) then
    raise exception 'no_sois_amigos';
  end if;
  return p;
end;
$$;

-- {"cosa": cantidad}: hasta 8 cosas, nombres sencillos y cantidades de 1 a 9999.
create or replace function public.juegos__cosas_ok(p jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
begin
  if p is null or jsonb_typeof(p) <> 'object' then return false; end if;
  return (select count(*) <= 8
      and coalesce(bool_and(key ~ '^[a-z]{1,16}$' and value ~ '^[1-9][0-9]{0,3}$'), true)
    from jsonb_each_text(p));
end;
$$;

-- Todo lo que hay que enseñar de un pueblo, visto por quien pregunta.
create or replace function public.juegos__pueblo_estado(p public.juegos_pueblos)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id,
    'ahora', extract(epoch from clock_timestamp()),
    'con', (select jsonb_build_object('codigo', j.codigo, 'nombre', j.nombre)
      from public.juegos_jugadores j
      where j.juego = p.juego and j.user_id = case when p.a = auth.uid() then p.b else p.a end),
    'datos', p.datos,
    'hechas', (select count(*) from public.juegos_pueblo_fases f
      where f.pueblo = p.id and f.acaba <= clock_timestamp()),
    -- Las últimas: la que se está preparando, la que está en obras y la anterior.
    'fases', (select coalesce(jsonb_agg(x.o order by x.n), '[]'::jsonb) from (
      select f.n, jsonb_build_object(
        'n', f.n, 'clave', f.clave, 'pide', f.pide, 'cada', f.cada, 'precio', f.precio,
        'dura', f.dura, 'ayudas', f.ayudas,
        'mio', case when p.a = auth.uid() then f.de_a else f.de_b end,
        'suyo', case when p.a = auth.uid() then f.de_b else f.de_a end,
        'eur_mio', case when p.a = auth.uid() then f.eur_a else f.eur_b end,
        'eur_suyo', case when p.a = auth.uid() then f.eur_b else f.eur_a end,
        'empieza', extract(epoch from f.empieza),
        'acaba', extract(epoch from f.acaba)) as o
      from public.juegos_pueblo_fases f where f.pueblo = p.id order by f.n desc limit 3) x),
    'otro', (select r.datos || jsonb_build_object('hace', extract(epoch from clock_timestamp() - r.visto))
      from public.juegos_pueblo_presencia r
      where r.pueblo = p.id and r.user_id <> auth.uid()));
$$;

-- ---- Lo que usa el juego ----

-- Mis pueblos, con los amigos de ahora.
create or replace function public.juegos_pueblos_mios(p_juego text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', p.id, 'codigo', j.codigo, 'nombre', j.nombre,
      'hechas', (select count(*) from public.juegos_pueblo_fases f
        where f.pueblo = p.id and f.acaba <= now())) order by p.id), '[]'::jsonb)
  from public.juegos_pueblos p
  join public.juegos_amistades f on f.juego = p.juego and f.a = p.a and f.b = p.b and f.aceptada
  join public.juegos_jugadores j on j.juego = p.juego
    and j.user_id = case when p.a = auth.uid() then p.b else p.a end
  where p.juego = p_juego and auth.uid() in (p.a, p.b);
$$;

-- Fundar el pueblo con un amigo. Si ya existe, devuelve ese.
create or replace function public.juegos_pueblo_fundar(p_juego text, p_codigo text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := public.juegos__yo(p_juego);
  el uuid := public.juegos__amigo(p_juego, p_codigo);
  r bigint;
begin
  insert into public.juegos_pueblos (juego, a, b)
    values (p_juego, least(yo, el), greatest(yo, el)) on conflict do nothing;
  select id into r from public.juegos_pueblos
    where juego = p_juego and a = least(yo, el) and b = greatest(yo, el);
  return r;
end;
$$;

-- El pueblo como está ahora. De paso, dice por dónde andas: p_yo es algo como
-- {"x": 1.5, "z": -3, "a": 0.2, "look": {...}}; con null no se apunta nada.
create or replace function public.juegos_pueblo_ver(p_id bigint, p_yo jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.juegos_pueblos := public.juegos__pueblo(p_id, false);
begin
  if jsonb_typeof(p_yo) = 'object' then
    if pg_column_size(p_yo) > 600 then raise exception 'datos_no_validos'; end if;
    insert into public.juegos_pueblo_presencia (pueblo, user_id, datos)
      values (p.id, auth.uid(), p_yo)
      on conflict (pueblo, user_id) do update set datos = excluded.datos, visto = now();
  end if;
  return public.juegos__pueblo_estado(p);
end;
$$;

-- Abrir la fase siguiente. Solo cuando la anterior tiene todo lo suyo, y nunca
-- con más de una esperando turno. Si el otro se ha adelantado, vale la suya.
create or replace function public.juegos_pueblo_fase(
  p_id bigint, p_n integer, p_clave text, p_pide jsonb, p_cada jsonb, p_precio integer, p_dura integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.juegos_pueblos := public.juegos__pueblo(p_id, true); ultima integer; sobra boolean;
begin
  select coalesce(max(n), 0) into ultima from public.juegos_pueblo_fases where pueblo = p.id;
  if p_n = ultima + 1 then
    if p_clave is null or p_precio is null or p_dura is null
      or not public.juegos__cosas_ok(p_pide) or not public.juegos__cosas_ok(p_cada)
      or p_pide || p_cada = '{}'::jsonb
      or exists (select 1 from jsonb_object_keys(p_pide) k where p_cada ? k)
    then raise exception 'datos_no_validos'; end if;
    select exists (select 1 from public.juegos_pueblo_fases where pueblo = p.id and
      (llena is null or n < ultima and acaba > clock_timestamp())) into sobra;
    if not sobra then
      insert into public.juegos_pueblo_fases (pueblo, n, clave, pide, cada, precio, dura)
        values (p.id, p_n, p_clave, p_pide, p_cada, p_precio, p_dura);
    end if;
  end if;
  return public.juegos__pueblo_estado(p);
end;
$$;

-- Entregar cosas y dinero para una fase. Se acepta solo lo que falta. Devuelve
-- {"cosas": {...}, "eur": n} con lo aceptado: lo demás sigue siendo tuyo.
create or replace function public.juegos_pueblo_entregar(
  p_id bigint, p_entrega uuid, p_n integer, p_cosas jsonb, p_eur integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  p public.juegos_pueblos := public.juegos__pueblo(p_id, true);
  f public.juegos_pueblo_fases; antes public.juegos_pueblo_entregas;
  yo uuid := auth.uid(); mio jsonb; suyo jsonb; dado jsonb := '{}'; eur integer;
  k text; v integer; falta integer; previa timestamptz;
begin
  if p_entrega is null or not public.juegos__cosas_ok(p_cosas) or p_eur is null or p_eur < 0 then
    raise exception 'datos_no_validos';
  end if;
  select * into antes from public.juegos_pueblo_entregas where id = p_entrega;
  if found then
    if antes.de <> yo or antes.pueblo <> p.id then raise exception 'datos_no_validos'; end if;
    return jsonb_build_object('cosas', antes.cosas, 'eur', antes.eur);
  end if;
  select * into f from public.juegos_pueblo_fases where pueblo = p.id and n = p_n;
  if f.n is null or f.llena is not null then
    -- Se ha completado mientras tanto. Se apunta igual, para que repetirla dé lo mismo.
    insert into public.juegos_pueblo_entregas (id, pueblo, de, n, cosas, eur)
      values (p_entrega, p.id, yo, coalesce(p_n, 0), '{}', 0);
    return jsonb_build_object('cosas', '{}'::jsonb, 'eur', 0);
  end if;
  if p.a = yo then mio := f.de_a; suyo := f.de_b; else mio := f.de_b; suyo := f.de_a; end if;
  for k, v in select key, value::integer from jsonb_each_text(p_cosas) loop
    falta := case
      when f.cada ? k then (f.cada->>k)::integer - coalesce((mio->>k)::integer, 0)
      when f.pide ? k then (f.pide->>k)::integer - coalesce((mio->>k)::integer, 0) - coalesce((suyo->>k)::integer, 0)
      else 0 end;
    v := least(v, falta);
    if v > 0 then
      mio := mio || jsonb_build_object(k, coalesce((mio->>k)::integer, 0) + v);
      dado := dado || jsonb_build_object(k, v);
    end if;
  end loop;
  eur := greatest(0, least(p_eur, f.precio - f.eur_a - f.eur_b));
  if p.a = yo then f.de_a := mio; f.eur_a := f.eur_a + eur; else f.de_b := mio; f.eur_b := f.eur_b + eur; end if;

  if f.eur_a + f.eur_b >= f.precio
    and not exists (select 1 from jsonb_each_text(f.pide) as t(c, n)
      where coalesce((f.de_a->>c)::integer, 0) + coalesce((f.de_b->>c)::integer, 0) < t.n::integer)
    and not exists (select 1 from jsonb_each_text(f.cada) as t(c, n)
      where least(coalesce((f.de_a->>c)::integer, 0), coalesce((f.de_b->>c)::integer, 0)) < t.n::integer)
  then
    -- Con todo entregado, empieza ya o en cuanto acabe la que está en marcha.
    select max(acaba) into previa from public.juegos_pueblo_fases where pueblo = p.id and n < f.n;
    f.llena := clock_timestamp();
    f.empieza := greatest(f.llena, previa);
    f.acaba := f.empieza + make_interval(secs => f.dura);
  end if;
  update public.juegos_pueblo_fases set de_a = f.de_a, de_b = f.de_b, eur_a = f.eur_a, eur_b = f.eur_b,
    llena = f.llena, empieza = f.empieza, acaba = f.acaba where pueblo = p.id and n = f.n;
  delete from public.juegos_pueblo_entregas where de = yo and created_at < now() - interval '60 days';
  insert into public.juegos_pueblo_entregas (id, pueblo, de, n, cosas, eur)
    values (p_entrega, p.id, yo, f.n, dado, eur);
  return jsonb_build_object('cosas', dado, 'eur', eur);
end;
$$;

-- Echar una mano en la obra en marcha. Entre los dos, ocho veces por fase; cada
-- una quita un veinticuatroavo de la espera: como mucho, un tercio.
create or replace function public.juegos_pueblo_ayudar(p_id bigint, p_n integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  p public.juegos_pueblos := public.juegos__pueblo(p_id, true);
  f public.juegos_pueblo_fases; t timestamptz := clock_timestamp();
begin
  select * into f from public.juegos_pueblo_fases where pueblo = p.id and n = p_n;
  if f.empieza <= t and f.acaba > t and f.ayudas < 8 then
    f.acaba := greatest(t, f.acaba - make_interval(secs => f.dura / 24.0));
    update public.juegos_pueblo_fases set ayudas = ayudas + 1, acaba = f.acaba
      where pueblo = p.id and n = f.n;
    -- La que espera turno se adelanta con ella.
    update public.juegos_pueblo_fases set empieza = greatest(llena, f.acaba),
      acaba = greatest(llena, f.acaba) + make_interval(secs => dura)
      where pueblo = p.id and n = f.n + 1 and llena is not null;
  end if;
  return public.juegos__pueblo_estado(p);
end;
$$;

-- Cambiar algo de lo que se decide entre los dos. Con null se quita.
create or replace function public.juegos_pueblo_decidir(p_id bigint, p_que text, p_valor jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare p public.juegos_pueblos := public.juegos__pueblo(p_id, true);
begin
  if p_que is null or p_que !~ '^[a-z0-9]{1,24}$' or pg_column_size(p_valor) > 20000 then
    raise exception 'datos_no_validos';
  end if;
  if p_valor is null or jsonb_typeof(p_valor) = 'null' then p.datos := p.datos - p_que;
  -- Lo que cuenta pasos (una misión) nunca retrocede, aunque el aviso de uno llegue tarde.
  elsif jsonb_typeof(p_valor) = 'number' and jsonb_typeof(p.datos->p_que) = 'number'
    and (p.datos->>p_que)::numeric > (p_valor#>>'{}')::numeric then null;
  else p.datos := p.datos || jsonb_build_object(p_que, p_valor); end if;
  if pg_column_size(p.datos) > 150000 then raise exception 'datos_no_validos'; end if;
  update public.juegos_pueblos set datos = p.datos where id = p.id;
  return public.juegos__pueblo_estado(p);
end;
$$;

-- ---- Permisos ----
-- Supabase deja llamar a las funciones nuevas a cualquiera. Aquí, solo con
-- sesión, y las internas, a nadie.

do $$
declare f regprocedure; nombre text;
begin
  for f, nombre in select p.oid::regprocedure, p.proname from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.proname in ('juegos__pueblo', 'juegos__cosas_ok', 'juegos__pueblo_estado',
        'juegos_pueblos_mios', 'juegos_pueblo_fundar', 'juegos_pueblo_ver', 'juegos_pueblo_fase',
        'juegos_pueblo_entregar', 'juegos_pueblo_ayudar', 'juegos_pueblo_decidir')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    if nombre not like 'juegos\_\_%' then
      execute format('grant execute on function %s to authenticated', f);
    end if;
  end loop;
end;
$$;

commit;
