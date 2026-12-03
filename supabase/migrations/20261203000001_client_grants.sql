-- Table privileges are granted explicitly: a Supabase project does not necessarily grant them to the client
-- roles by default. Row-level security still decides which rows each caller sees or writes.
revoke all on public.countries, public.resorts, public.stamps, public.friendships from anon, authenticated;

grant usage on schema public, extensions to anon, authenticated;
grant select on public.countries, public.resorts to anon, authenticated;
grant select, insert, update, delete on public.stamps to authenticated;
grant select, insert, update on public.friendships to authenticated;

grant execute on function public.resort_catalog() to anon, authenticated;
grant execute on function public.replace_my_stamps(jsonb) to authenticated;
grant execute on function public.are_friends(uuid, uuid) to authenticated;
