alter table public.provider_profiles
  add column service_area_address text,
  add column service_area_location geography(Point, 4326);

create index provider_profiles_service_area_location_idx
  on public.provider_profiles using gist (service_area_location);
