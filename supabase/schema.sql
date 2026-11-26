-- BerkasBeres schema. A booking holds no personal data: only a random code,
-- the service, the office, and the slot time.

create table if not exists public.offices (
  id text primary key,
  name text not null
);

create table if not exists public.requirement_lists (
  office_id text not null references public.offices(id),
  service_id text not null,
  requirements jsonb not null,          -- confirmed by kelurahan staff
  confirmed_at timestamptz,
  primary key (office_id, service_id)
);

create table if not exists public.bookings (
  code text primary key,                -- e.g. 'K7QM-3XPA', random, no meaning
  service_id text not null,
  office_id text not null references public.offices(id),
  slot_start timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists bookings_slot_idx on public.bookings (office_id, slot_start);

-- Capacity is enforced in the database: two people booking the last place at
-- the same moment cannot both get it. Keep 4 in step with SLOT_CAPACITY.
create or replace function public.enforce_slot_capacity()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.office_id || '|' || extract(epoch from new.slot_start)::text));
  if (select count(*) from public.bookings
      where office_id = new.office_id and slot_start = new.slot_start) >= 4 then
    raise exception 'slot_full';
  end if;
  return new;
end;
$$;

drop trigger if exists bookings_capacity on public.bookings;
create trigger bookings_capacity before insert on public.bookings
  for each row execute function public.enforce_slot_capacity();

-- Only the server (service role key) touches these tables.
alter table public.offices enable row level security;
alter table public.requirement_lists enable row level security;
alter table public.bookings enable row level security;
-- No policies on purpose: anon and authenticated roles get no access.

-- New tables are not exposed to the Data API automatically, so grant the server
-- role exactly what the app needs.
grant usage on schema public to service_role;
grant select on public.offices, public.requirement_lists to service_role;
grant select, insert on public.bookings to service_role;

insert into public.offices (id, name) values ('kel-demo', 'Kelurahan office (pilot)')
on conflict (id) do nothing;
