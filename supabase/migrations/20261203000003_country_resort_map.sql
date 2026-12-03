-- Resorts of one country with their areas simplified for drawing (about 10 m tolerance), as GeoJSON.
-- Simplification keeps topology, so every area stays a valid, non-empty MultiPolygon. Runs with the caller's rights.
create function public.country_resort_map(country text)
returns table (key text, name text, area jsonb)
language sql stable
set search_path = public, extensions
as $$
  select r.key, r.name, ST_AsGeoJSON(ST_Multi(ST_SimplifyPreserveTopology(r.area, 0.0001)), 6)::jsonb
  from public.resorts r
  where r.country_code = country
  order by r.key;
$$;

grant execute on function public.country_resort_map(text) to anon, authenticated;
