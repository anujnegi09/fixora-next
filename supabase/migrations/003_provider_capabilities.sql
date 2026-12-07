-- Provider access is a capability of a user account, not a replacement for
-- the account's customer role. A verified provider can still book as a customer.
create or replace function public.validate_booking_status_transition()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_id uuid := auth.uid();
  jwt_role text := current_setting('request.jwt.claim.role', true);
  is_service_role boolean := jwt_role = 'service_role';
  is_verified_provider boolean := false;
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

  select exists (
    select 1
    from public.provider_profiles
    where id = new.provider_id
      and verification_status = 'verified'
  ) into is_verified_provider;

  if old.status = 'requested' and new.status in ('accepted', 'declined')
    and actor_id = new.provider_id and is_verified_provider then
    transition_allowed := true;
  elsif old.status = 'requested' and new.status = 'cancelled'
    and actor_id = new.customer_id then
    transition_allowed := true;
  elsif old.status = 'accepted' and new.status = 'en_route'
    and actor_id = new.provider_id and is_verified_provider then
    transition_allowed := true;
  elsif old.status = 'accepted' and new.status = 'cancelled'
    and (actor_id = new.customer_id or (actor_id = new.provider_id and is_verified_provider)) then
    transition_allowed := true;
  elsif old.status = 'en_route' and new.status = 'in_progress'
    and actor_id = new.provider_id and is_verified_provider then
    transition_allowed := true;
  elsif old.status = 'en_route' and new.status = 'cancelled'
    and (actor_id = new.customer_id or (actor_id = new.provider_id and is_verified_provider)) then
    transition_allowed := true;
  elsif old.status = 'in_progress' and new.status = 'completed'
    and actor_id = new.provider_id and is_verified_provider then
    transition_allowed := true;
  end if;

  if not transition_allowed then
    raise exception 'Unauthorized or invalid booking status transition: % -> %', old.status, new.status;
  end if;

  return new;
end;
$$;
