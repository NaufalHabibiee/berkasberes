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

-- Only the server (service role key) touches these tables.
alter table public.offices enable row level security;
alter table public.requirement_lists enable row level security;
alter table public.bookings enable row level security;
-- No policies on purpose: anon and authenticated roles get no access.

insert into public.offices (id, name) values ('kel-demo', 'Kelurahan office (pilot)')
on conflict (id) do nothing;
