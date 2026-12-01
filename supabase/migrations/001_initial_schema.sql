create extension if not exists "pgcrypto";
create extension if not exists "postgis";
create extension if not exists "btree_gist";

create type public.user_role as enum (
  'customer',
  'provider',
  'admin'
);

create type public.provider_verification_status as enum (
  'pending',
  'verified',
  'rejected'
);

create type public.booking_status as enum (
  'requested',
  'accepted',
  'en_route',
  'in_progress',
  'completed',
  'declined',
  'expired',
  'cancelled'
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null default 'customer',
  full_name text,
  phone text,
  preferred_language text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.provider_profiles (
  id uuid primary key references public.profiles(id) on delete cascade,
  verification_status public.provider_verification_status not null default 'pending',
  verification_reason text,
  bio text,
  rating_average numeric(3, 2) not null default 0 check (rating_average between 0 and 5),
  rating_count integer not null default 0 check (rating_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.provider_profiles(id) on delete cascade,
  category text not null,
  title text not null,
  description text,
  price numeric(12, 2) not null check (price >= 0),
  duration_minutes integer not null check (duration_minutes > 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id),
  provider_id uuid not null references public.provider_profiles(id),
  service_id uuid not null references public.services(id),
  status public.booking_status not null default 'requested',
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  service_address text not null,
  service_location geography(Point, 4326) not null,
  idempotency_key uuid not null,
  completion_otp_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_valid_time_range check (ends_at > starts_at),
  constraint bookings_unique_customer_request unique (customer_id, idempotency_key),
  constraint bookings_no_provider_overlap exclude using gist (
    provider_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status in ('requested', 'accepted', 'en_route', 'in_progress'))
);

create table public.booking_events (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings(id) on delete cascade,
  actor_id uuid references public.profiles(id),
  event_type text not null,
  from_status public.booking_status,
  to_status public.booking_status,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index provider_profiles_verification_status_idx
  on public.provider_profiles (verification_status);

create index services_provider_id_idx
  on public.services (provider_id);

create index services_category_published_idx
  on public.services (category, is_published);

create index bookings_customer_created_at_idx
  on public.bookings (customer_id, created_at desc);

create index bookings_provider_status_idx
  on public.bookings (provider_id, status);

create index booking_events_booking_created_at_idx
  on public.booking_events (booking_id, created_at);

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid();
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.prevent_profile_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('request.jwt.claim.role', true) = 'service_role' then
    return new;
  end if;

  if tg_op = 'INSERT' and new.role <> 'customer' then
    raise exception 'Only the server can assign elevated profile roles';
  end if;

  if tg_op = 'UPDATE' and new.role is distinct from old.role then
    raise exception 'Only the server can change profile roles';
  end if;

  return new;
end;
$$;

create trigger profiles_prevent_role_escalation
before insert or update of role on public.profiles
for each row execute function public.prevent_profile_role_escalation();

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger provider_profiles_set_updated_at
before update on public.provider_profiles
for each row execute function public.set_updated_at();

create trigger services_set_updated_at
before update on public.services
for each row execute function public.set_updated_at();

create trigger bookings_set_updated_at
before update on public.bookings
for each row execute function public.set_updated_at();

create or replace function public.validate_booking_integrity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  service_provider_id uuid;
  service_is_published boolean;
  provider_status public.provider_verification_status;
begin
  select provider_id
    , is_published
  into service_provider_id
    , service_is_published
  from public.services
  where id = new.service_id;

  if service_provider_id is null or service_provider_id <> new.provider_id then
    raise exception 'Booking service must belong to the selected provider';
  end if;

  select verification_status
  into provider_status
  from public.provider_profiles
  where id = new.provider_id;

  if provider_status <> 'verified' or not service_is_published then
    raise exception 'Bookings require a verified provider with a published service';
  end if;

  if tg_op = 'UPDATE' and (
    new.customer_id <> old.customer_id or
    new.provider_id <> old.provider_id or
    new.service_id <> old.service_id or
    new.starts_at <> old.starts_at or
    new.ends_at <> old.ends_at or
    new.service_address <> old.service_address or
    new.service_location <> old.service_location or
    new.idempotency_key <> old.idempotency_key
  ) then
    raise exception 'Booking identity and schedule fields cannot be changed';
  end if;

  return new;
end;
$$;

create trigger bookings_validate_integrity
before insert or update on public.bookings
for each row execute function public.validate_booking_integrity();

create or replace function public.validate_booking_status_transition()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_id uuid := auth.uid();
  actor_role public.user_role := public.current_user_role();
  jwt_role text := current_setting('request.jwt.claim.role', true);
  is_service_role boolean := jwt_role = 'service_role';
  transition_allowed boolean := false;
begin
  if tg_op = 'INSERT' then
    if new.status <> 'requested' and not is_service_role then
      raise exception 'New bookings must start in requested status';
    end if;
    return new;
  end if;

  if new.status = old.status then
    return new;
  end if;

  if is_service_role then
    return new;
  end if;

  if old.status = 'requested' and new.status = 'accepted'
    and actor_role = 'provider' and actor_id = new.provider_id then
    transition_allowed := true;
  elsif old.status = 'requested' and new.status = 'declined'
    and actor_role = 'provider' and actor_id = new.provider_id then
    transition_allowed := true;
  elsif old.status = 'requested' and new.status = 'cancelled'
    and actor_role = 'customer' and actor_id = new.customer_id then
    transition_allowed := true;
  elsif old.status = 'accepted' and new.status = 'en_route'
    and actor_role = 'provider' and actor_id = new.provider_id then
    transition_allowed := true;
  elsif old.status = 'accepted' and new.status = 'cancelled'
    and actor_role in ('customer', 'provider')
    and actor_id in (new.customer_id, new.provider_id) then
    transition_allowed := true;
  elsif old.status = 'en_route' and new.status = 'in_progress'
    and actor_role = 'provider' and actor_id = new.provider_id then
    transition_allowed := true;
  elsif old.status = 'en_route' and new.status = 'cancelled'
    and actor_role in ('customer', 'provider')
    and actor_id in (new.customer_id, new.provider_id) then
    transition_allowed := true;
  elsif old.status = 'in_progress' and new.status = 'completed'
    and actor_role = 'provider' and actor_id = new.provider_id then
    transition_allowed := true;
  end if;

  if not transition_allowed then
    raise exception 'Unauthorized or invalid booking status transition: % -> %', old.status, new.status;
  end if;

  return new;
end;
$$;

create trigger bookings_validate_status_transition
before update of status on public.bookings
for each row execute function public.validate_booking_status_transition();

create or replace function public.record_booking_status_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.status is distinct from new.status then
    insert into public.booking_events (
      booking_id,
      actor_id,
      event_type,
      from_status,
      to_status
    ) values (
      new.id,
      auth.uid(),
      'status_changed',
      old.status,
      new.status
    );
  end if;

  return new;
end;
$$;

create trigger bookings_record_status_event
after update of status on public.bookings
for each row execute function public.record_booking_status_event();

create or replace function public.prevent_booking_event_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Booking events are append-only';
end;
$$;

create trigger booking_events_append_only
before update or delete on public.booking_events
for each row execute function public.prevent_booking_event_mutation();

alter table public.profiles enable row level security;
alter table public.provider_profiles enable row level security;
alter table public.services enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_events enable row level security;

create policy profiles_select_self_or_admin
on public.profiles for select
using (id = auth.uid() or public.current_user_role() = 'admin');

create policy profiles_insert_self
on public.profiles for insert
with check (id = auth.uid());

create policy profiles_update_self_or_admin
on public.profiles for update
using (id = auth.uid() or public.current_user_role() = 'admin')
with check (id = auth.uid() or public.current_user_role() = 'admin');

create policy provider_profiles_select_visible
on public.provider_profiles for select
using (
  id = auth.uid()
  or verification_status = 'verified'
  or public.current_user_role() = 'admin'
);

create policy provider_profiles_insert_owner
on public.provider_profiles for insert
with check (id = auth.uid());

create policy provider_profiles_update_owner_or_admin
on public.provider_profiles for update
using (id = auth.uid() or public.current_user_role() = 'admin')
with check (id = auth.uid() or public.current_user_role() = 'admin');

create policy services_select_published_or_owner
on public.services for select
using (
  is_published
  or provider_id = auth.uid()
  or public.current_user_role() = 'admin'
);

create policy services_insert_owner
on public.services for insert
with check (provider_id = auth.uid());

create policy services_update_owner_or_admin
on public.services for update
using (provider_id = auth.uid() or public.current_user_role() = 'admin')
with check (provider_id = auth.uid() or public.current_user_role() = 'admin');

create policy bookings_select_participant_or_admin
on public.bookings for select
using (
  customer_id = auth.uid()
  or provider_id = auth.uid()
  or public.current_user_role() = 'admin'
);

create policy bookings_insert_customer
on public.bookings for insert
with check (customer_id = auth.uid() and status = 'requested');

create policy bookings_update_participant_or_admin
on public.bookings for update
using (
  customer_id = auth.uid()
  or provider_id = auth.uid()
  or public.current_user_role() = 'admin'
)
with check (
  customer_id = auth.uid()
  or provider_id = auth.uid()
  or public.current_user_role() = 'admin'
);

create policy booking_events_select_participant_or_admin
on public.booking_events for select
using (
  exists (
    select 1
    from public.bookings b
    where b.id = booking_events.booking_id
      and (
        b.customer_id = auth.uid()
        or b.provider_id = auth.uid()
        or public.current_user_role() = 'admin'
      )
  )
);
