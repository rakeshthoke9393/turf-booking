-- Run this once in the Supabase SQL editor.
create table if not exists turfs (
  id text primary key,
  name text not null,
  address text not null,
  city text not null,
  map_url text,
  owner_phone text not null,
  opening_hour int not null,          -- 6 = 6 AM
  closing_hour int not null,          -- 24 = midnight
  slot_hours int not null,            -- 2 = two-hour slots
  price_per_slot int not null,        -- in rupees
  created_at timestamptz default now()
);

create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  turf_id text not null references turfs(id),
  date date not null,
  start_hour int not null,
  team_name text not null,
  phone text not null,
  status text not null default 'confirmed' check (status in ('confirmed','blocked','cancelled')),
  price int not null default 0,
  created_at timestamptz default now()
);

-- One active booking per turf, date and slot. This stops double booking.
create unique index if not exists bookings_one_per_slot
  on bookings (turf_id, date, start_hour) where status <> 'cancelled';

-- Only the server (service role key) reads and writes. No public access.
alter table turfs enable row level security;
alter table bookings enable row level security;

insert into turfs (id, name, address, city, owner_phone, opening_hour, closing_hour, slot_hours, price_per_slot)
values ('shaurya-bhumi', 'Shaurya Bhumi Multi-sport Turf',
        'Plot no 101, Laxminarayan Road, Pathardi Phata, Nashik 422010', 'Nashik',
        '+919226006239', 6, 24, 2, 1200)
on conflict (id) do nothing;
