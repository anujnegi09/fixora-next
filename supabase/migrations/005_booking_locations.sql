create table public.booking_locations (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings(id) on delete cascade,
  provider_id uuid not null references public.provider_profiles(id) on delete cascade,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  location geography(Point, 4326) generated always as (
    st_setsrid(st_makepoint(longitude, latitude), 4326)::geography
  ) stored,
  accuracy_meters double precision check (accuracy_meters is null or accuracy_meters >= 0),
  heading_degrees double precision check (heading_degrees is null or heading_degrees between 0 and 360),
  speed_mps double precision check (speed_mps is null or speed_mps >= 0),
  recorded_at timestamptz not null default now()
);

create index booking_locations_booking_time_idx
  on public.booking_locations (booking_id, recorded_at desc);

create index booking_locations_location_idx
  on public.booking_locations using gist (location);

alter table public.booking_locations enable row level security;

create policy booking_locations_select_participant
on public.booking_locations for select
using (
  exists (
    select 1
    from public.bookings b
    where b.id = booking_locations.booking_id
      and (
        b.customer_id = auth.uid()
        or b.provider_id = auth.uid()
        or public.current_user_role() = 'admin'
      )
  )
);

create policy booking_locations_insert_verified_provider
on public.booking_locations for insert
with check (
  provider_id = auth.uid()
  and exists (
    select 1
    from public.provider_profiles p
    where p.id = auth.uid()
      and p.verification_status = 'verified'
  )
  and exists (
    select 1
    from public.bookings b
    where b.id = booking_locations.booking_id
      and b.provider_id = auth.uid()
      and b.status in ('en_route', 'in_progress')
  )
);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'booking_locations'
  ) then
    alter publication supabase_realtime add table public.booking_locations;
  end if;
end;
$$;
