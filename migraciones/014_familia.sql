-- 014_familia.sql
-- Separa a la familia del resto de cuentas, para poder abrir el registro
-- (minijuegos) sin que cualquiera vea la lista de la compra, el garaje o
-- Jara. Ejecuta este script ANTES de activar "Allow new users to sign up".
--
-- Todas las cuentas que existen hoy entran en la familia, para que nadie
-- pierda acceso. Las que se creen a partir de ahora no entran. Al final
-- salen los correos de la familia, para que los revises.
--
-- Añadir a alguien después:
--   insert into public.familia (user_id)
--   select id from auth.users where email = 'correo@ejemplo.com';
-- Quitar a alguien:
--   delete from public.familia
--   where user_id = (select id from auth.users where email = 'correo@ejemplo.com');
--
-- Se puede repetir: la segunda vez no vuelve a meter cuentas en la familia.
-- Si algo tiene ocupada una tabla, falla a los 10 segundos sin cambiar nada,
-- en vez de quedarse esperando.
--
-- Ejecuta este script en el SQL editor de tu proyecto Supabase.

begin;
set local lock_timeout = '10s';

-- ---- Quién es de la familia ----

do $$
begin
  if to_regclass('public.familia') is null then
    create table public.familia (
      user_id uuid primary key references auth.users (id) on delete cascade,
      created_at timestamptz not null default now()
    );
    insert into public.familia (user_id) select id from auth.users;
  end if;
end;
$$;

-- Sin políticas a propósito: desde la app nadie puede leerla ni cambiarla.
alter table public.familia enable row level security;

create or replace function public.es_familia()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from familia where user_id = auth.uid());
$$;

revoke execute on function public.es_familia() from public;
grant execute on function public.es_familia() to authenticated;

-- ---- Herramientas familiares ----
-- Las políticas "restrictive" se suman a las que ya hay: además de tener
-- sesión, hay que ser de la familia.

drop policy if exists "shopping_items_solo_familia" on public.shopping_items;
create policy "shopping_items_solo_familia" on public.shopping_items
  as restrictive for all to authenticated
  using ((select public.es_familia())) with check ((select public.es_familia()));

drop policy if exists "vehicles_solo_familia" on public.vehicles;
create policy "vehicles_solo_familia" on public.vehicles
  as restrictive for all to authenticated
  using ((select public.es_familia())) with check ((select public.es_familia()));

drop policy if exists "maintenance_records_solo_familia" on public.maintenance_records;
create policy "maintenance_records_solo_familia" on public.maintenance_records
  as restrictive for all to authenticated
  using ((select public.es_familia())) with check ((select public.es_familia()));

drop policy if exists "vehicle_documents_solo_familia" on public.vehicle_documents;
create policy "vehicle_documents_solo_familia" on public.vehicle_documents
  as restrictive for all to authenticated
  using ((select public.es_familia())) with check ((select public.es_familia()));

drop policy if exists "jara_health_events_solo_familia" on public.jara_health_events;
create policy "jara_health_events_solo_familia" on public.jara_health_events
  as restrictive for all to authenticated
  using ((select public.es_familia())) with check ((select public.es_familia()));

drop policy if exists "hunting_days_solo_familia" on public.hunting_days;
create policy "hunting_days_solo_familia" on public.hunting_days
  as restrictive for all to authenticated
  using ((select public.es_familia())) with check ((select public.es_familia()));

drop policy if exists "grooming_reminders_solo_familia" on public.grooming_reminders;
create policy "grooming_reminders_solo_familia" on public.grooming_reminders
  as restrictive for all to authenticated
  using ((select public.es_familia())) with check ((select public.es_familia()));

drop policy if exists "vehicle_documents_bucket_solo_familia" on storage.objects;
create policy "vehicle_documents_bucket_solo_familia" on storage.objects
  as restrictive for all to authenticated
  using (bucket_id <> 'vehicle-documents' or (select public.es_familia()))
  with check (bucket_id <> 'vehicle-documents' or (select public.es_familia()));

-- ---- Divisor de gastos ----
-- Las salas ya eran solo para sus miembros. Faltaba proteger los perfiles.

-- Los perfiles llevan el teléfono: cada uno ve el suyo, y la familia, todos.
drop policy if exists "profiles_select_authenticated" on public.profiles;
drop policy if exists "profiles_select_own_or_familia" on public.profiles;
create policy "profiles_select_own_or_familia"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select public.es_familia()));

-- Cada uno podía cambiar cualquier dato de su perfil, incluido el permiso
-- para crear salas (can_create_rooms).
revoke update on public.profiles from authenticated, anon;
grant update (phone, display_name, avatar_url) on public.profiles to authenticated;

-- Al guardar un teléfono, la cuenta se quedaba con los miembros sin cuenta
-- que tuvieran ese número. Con el registro abierto, cualquiera podría
-- escribir el número de otro y entrar en su sala, así que ahora solo vale
-- para la familia. Los demás entran con su enlace de invitación.
create or replace function public.claim_ghost_members()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.phone is not null
    and exists (select 1 from familia where user_id = new.id)
  then
    update public.room_members
    set user_id = new.id,
        is_ghost = false,
        claimed_at = now()
    where phone = new.phone
      and user_id is null;
  end if;
  return new;
end;
$$;

commit;

-- Revisa esta lista: son quienes ven las herramientas familiares.
select u.email as familia
from public.familia f
join auth.users u on u.id = f.user_id
order by u.email;
