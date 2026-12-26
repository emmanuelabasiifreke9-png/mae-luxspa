create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text not null default '',
  phone text not null default '',
  role text not null default 'customer'
    check (role in ('owner', 'admin', 'staff', 'customer')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

create or replace function public.current_profile_role()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select role
  from public.profiles
  where id = (select auth.uid())
$$;

create or replace function public.has_staff_access()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(public.current_profile_role() in ('owner', 'admin', 'staff'), false)
$$;
create or replace function public.has_admin_access()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(public.current_profile_role() in ('owner', 'admin'), false)
$$;
revoke all on function public.current_profile_role() from public, anon;
revoke all on function public.has_staff_access() from public, anon;
revoke all on function public.has_admin_access() from public, anon;
grant execute on function public.current_profile_role() to authenticated;
grant execute on function public.has_staff_access() to authenticated;
grant execute on function public.has_admin_access() to authenticated;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, email, full_name, phone, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    'customer'
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;
revoke all on function public.handle_new_auth_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute function public.handle_new_auth_user();

insert into public.profiles (id, email, full_name, phone, role)
select
  id,
  email,
  coalesce(raw_user_meta_data ->> 'full_name', ''),
  coalesce(raw_user_meta_data ->> 'phone', ''),
  case
    when raw_app_meta_data ->> 'role' in ('owner', 'admin', 'staff')
      then raw_app_meta_data ->> 'role'
    else 'customer'
  end
from auth.users
on conflict (id) do update
  set email = excluded.email,
      role = case
        when public.profiles.role in ('owner', 'admin', 'staff') then public.profiles.role
        else excluded.role
      end;

drop policy if exists "Customers can view own profile" on public.profiles;
create policy "Customers can view own profile"
on public.profiles
for select
to authenticated
using (id = (select auth.uid()));

drop policy if exists "Staff can view profiles" on public.profiles;
create policy "Staff can view profiles"
on public.profiles
for select
to authenticated
using ((select public.has_staff_access()));

drop policy if exists "Customers can update own contact details" on public.profiles;
create policy "Customers can update own contact details"
on public.profiles
for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

alter table public.reservations
  add column if not exists customer_id uuid references auth.users (id) on delete set null;

update public.reservations as reservation
set customer_id = auth_user.id
from auth.users as auth_user
where reservation.customer_id is null
  and lower(reservation.email) = lower(auth_user.email);

revoke all on public.reservations from public, anon, authenticated;
grant select on public.reservations to authenticated;
grant insert (customer_id, name, email, phone, service, preferred_date, preferred_time, location, notes)
  on public.reservations to authenticated;
grant update (status) on public.reservations to authenticated;

drop policy if exists "Public can submit pending reservations" on public.reservations;
drop policy if exists "Admins can view reservations" on public.reservations;
drop policy if exists "Staff can view reservations" on public.reservations;
drop policy if exists "Admins can update reservations" on public.reservations;
drop policy if exists "Staff can update reservations" on public.reservations;
drop policy if exists "Customers can view own reservations" on public.reservations;
create policy "Customers can view own reservations"
on public.reservations
for select
to authenticated
using (customer_id = (select auth.uid()));

create policy "Staff can view reservations"
on public.reservations
for select
to authenticated
using ((select public.has_staff_access()));

drop policy if exists "Customers can create own reservations" on public.reservations;
create policy "Customers can create own reservations"
on public.reservations
for insert
to authenticated
with check (
  customer_id = (select auth.uid())
  and (select public.current_profile_role()) = 'customer'
  and status = 'pending'
  and preferred_date >= current_date
);

create policy "Staff can update reservations"
on public.reservations
for update
to authenticated
using ((select public.has_admin_access()))
with check ((select public.has_admin_access()));

create or replace function public.cancel_my_reservation(reservation_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in is required to cancel a reservation.';
  end if;
  if public.current_profile_role() <> 'customer' then
    raise exception 'Only customer accounts can cancel reservations from the customer portal.';
  end if;

  update public.reservations
  set status = 'cancelled'
  where id = reservation_id
    and customer_id = auth.uid()
    and status in ('pending', 'confirmed');

  if not found then
    raise exception 'This reservation cannot be cancelled.';
  end if;
end;
$$;
revoke all on function public.cancel_my_reservation(uuid) from public, anon;
grant execute on function public.cancel_my_reservation(uuid) to authenticated;

create table if not exists public.reservation_messages (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null references public.reservations (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade,
  sender_name text not null default '',
  body text not null check (char_length(trim(body)) between 1 and 4000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists reservation_messages_thread_idx
  on public.reservation_messages (reservation_id, created_at);

alter table public.reservation_messages enable row level security;
revoke all on public.reservation_messages from public, anon, authenticated;
grant select on public.reservation_messages to authenticated;
grant insert (reservation_id, body) on public.reservation_messages to authenticated;
grant update (read_at) on public.reservation_messages to authenticated;

create or replace function public.set_reservation_message_sender()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in is required to send a message.';
  end if;

  new.sender_id := auth.uid();
  select coalesce(full_name, email, 'Spa team')
    into new.sender_name
    from public.profiles
    where id = auth.uid();

  if new.sender_name is null or new.sender_name = '' then
    new.sender_name := 'Spa team';
  end if;

  return new;
end;
$$;
revoke all on function public.set_reservation_message_sender() from public, anon, authenticated;

drop trigger if exists reservation_message_sender on public.reservation_messages;
create trigger reservation_message_sender
before insert on public.reservation_messages
for each row execute function public.set_reservation_message_sender();

create or replace function public.can_access_reservation(target_reservation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.reservations
    where id = target_reservation_id
      and (
        customer_id = (select auth.uid())
        or (select public.has_staff_access())
      )
  )
$$;
revoke all on function public.can_access_reservation(uuid) from public, anon;
grant execute on function public.can_access_reservation(uuid) to authenticated;

drop policy if exists "Participants can read reservation messages" on public.reservation_messages;
create policy "Participants can read reservation messages"
on public.reservation_messages
for select
to authenticated
using ((select public.can_access_reservation(reservation_id)));

drop policy if exists "Participants can send reservation messages" on public.reservation_messages;
create policy "Participants can send reservation messages"
on public.reservation_messages
for insert
to authenticated
with check ((select public.can_access_reservation(reservation_id)) and sender_id = (select auth.uid()));

drop policy if exists "Participants can mark received messages read" on public.reservation_messages;
create policy "Participants can mark received messages read"
on public.reservation_messages
for update
to authenticated
using (
  sender_id <> (select auth.uid())
  and (select public.can_access_reservation(reservation_id))
)
with check (
  sender_id <> (select auth.uid())
  and (select public.can_access_reservation(reservation_id))
);

do $$
begin
  if not exists (
    select 1 from pg_publication
    where pubname = 'supabase_realtime'
  ) then
    raise exception 'Supabase Realtime publication is unavailable.';
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'reservation_messages'
  ) then
    alter publication supabase_realtime add table public.reservation_messages;
  end if;
end;
$$;
