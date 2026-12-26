create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null check (char_length(trim(name)) between 1 and 120),
  email text not null check (char_length(trim(email)) between 3 and 254),
  phone text not null check (char_length(trim(phone)) between 3 and 40),
  service text not null check (char_length(trim(service)) between 1 and 120),
  preferred_date date not null,
  preferred_time time not null,
  location text not null check (char_length(trim(location)) between 1 and 160),
  notes text check (notes is null or char_length(notes) <= 2000),
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'completed', 'cancelled'))
);

create index if not exists reservations_created_at_idx
  on public.reservations (created_at desc);
create index if not exists reservations_preferred_date_idx
  on public.reservations (preferred_date);

create or replace function public.set_reservations_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists reservations_updated_at on public.reservations;
create trigger reservations_updated_at
before update on public.reservations
for each row execute function public.set_reservations_updated_at();

alter table public.reservations enable row level security;

revoke all on public.reservations from anon, authenticated;
grant insert (name, email, phone, service, preferred_date, preferred_time, location, notes)
  on public.reservations to anon, authenticated;
grant select on public.reservations to authenticated;
grant update (status) on public.reservations to authenticated;

drop policy if exists "Public can submit pending reservations" on public.reservations;
create policy "Public can submit pending reservations"
on public.reservations
for insert
to anon, authenticated
with check (status = 'pending');

drop policy if exists "Admins can view reservations" on public.reservations;
create policy "Admins can view reservations"
on public.reservations
for select
to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update reservations" on public.reservations;
create policy "Admins can update reservations"
on public.reservations
for update
to authenticated
using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
