-- 013_juegos.sql
-- Minijuegos: progreso de cada persona en cada juego.
-- Ejecuta este script en el SQL editor de tu proyecto Supabase.

create table if not exists public.juegos_partidas (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  juego text not null check (juego ~ '^[a-z0-9-]{1,40}$'),
  datos jsonb not null check (pg_column_size(datos) < 1000000),
  -- Para que alguien empiece de cero, súmale 1: el juego descarta lo que
  -- esa persona tenga guardado en todos sus dispositivos.
  reinicio integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, juego)
);

alter table public.juegos_partidas enable row level security;

-- A diferencia de la lista de la compra o Jara, aquí cada persona solo
-- puede ver y cambiar su propio progreso.

drop policy if exists "juegos_partidas_select_own" on public.juegos_partidas;
create policy "juegos_partidas_select_own"
  on public.juegos_partidas for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "juegos_partidas_insert_own" on public.juegos_partidas;
create policy "juegos_partidas_insert_own"
  on public.juegos_partidas for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "juegos_partidas_update_own" on public.juegos_partidas;
create policy "juegos_partidas_update_own"
  on public.juegos_partidas for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
