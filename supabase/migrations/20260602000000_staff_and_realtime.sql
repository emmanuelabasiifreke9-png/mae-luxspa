drop policy if exists "Admins can view reservations" on public.reservations;
drop policy if exists "Staff can view reservations" on public.reservations;
create policy "Staff can view reservations"
on public.reservations
for select
to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'staff'));

drop policy if exists "Admins can update reservations" on public.reservations;
drop policy if exists "Staff can update reservations" on public.reservations;
create policy "Staff can update reservations"
on public.reservations
for update
to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'staff'))
with check ((select auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'staff'));

do $$
begin
  if not exists (
    select 1
    from pg_publication
    where pubname = 'supabase_realtime'
  ) then
    raise exception 'Supabase Realtime publication is unavailable.';
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'reservations'
  ) then
    alter publication supabase_realtime add table public.reservations;
  end if;
end;
$$;
