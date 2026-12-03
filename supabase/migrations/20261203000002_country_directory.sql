-- Countries with their number of resorts, for browsing without downloading any geometry.
-- Runs with the caller's rights, so RLS applies.
create function public.country_directory()
returns table (code text, name text, continent public.continent, resort_count bigint)
language sql stable
set search_path = public
as $$
  select c.code, c.name, c.continent, count(r.key)
  from public.countries c
  left join public.resorts r on r.country_code = c.code
  group by c.code
  order by c.code;
$$;

grant execute on function public.country_directory() to anon, authenticated;
