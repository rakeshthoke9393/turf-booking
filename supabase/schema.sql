-- Run this in the Supabase SQL editor. Safe to run again: it only adds what is missing.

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
-- Added for the admin panel (multi-turf).
alter table turfs add column if not exists area text not null default '';
alter table turfs add column if not exists description text;
alter table turfs add column if not exists active boolean not null default true;
alter table turfs add column if not exists slot_prices jsonb not null default '{}'::jsonb;  -- {"18": 1500} = price for the 6 PM slot
alter table turfs add column if not exists closed_slots int[] not null default '{}';         -- slot start hours that are not offered

create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  turf_id text not null references turfs(id),
  date date not null,
  start_hour int not null,
  team_name text not null,
  phone text not null,
  status text not null default 'confirmed',
  price int not null default 0,
  created_at timestamptz default now()
);
-- Added for online payment.
alter table bookings add column if not exists payment_method text not null default 'at_turf'; -- at_turf | online
alter table bookings add column if not exists payment_status text not null default 'unpaid';  -- unpaid | paid
alter table bookings add column if not exists razorpay_order_id text;
alter table bookings add column if not exists razorpay_payment_id text;
-- pending = waiting for online payment (held for 15 minutes).
alter table bookings drop constraint if exists bookings_status_check;
alter table bookings add constraint bookings_status_check check (status in ('pending','confirmed','blocked','cancelled'));
create index if not exists bookings_order on bookings (razorpay_order_id);

-- One active booking per turf, date and slot. This stops double booking.
create unique index if not exists bookings_one_per_slot
  on bookings (turf_id, date, start_hour) where status <> 'cancelled';

-- App settings, such as payment gateway keys. Only the server can read this.
create table if not exists settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz default now()
);

-- Only the server (service role key) reads and writes. No public access.
alter table turfs enable row level security;
alter table bookings enable row level security;
alter table settings enable row level security;

insert into turfs (id, name, address, area, city, owner_phone, opening_hour, closing_hour, slot_hours, price_per_slot)
values ('shaurya-bhumi', 'Shaurya Bhumi Multi-sport Turf',
        'Plot no 101, Laxminarayan Road, Pathardi Phata, Nashik 422010', 'Pathardi Phata', 'Nashik',
        '+919226006239', 6, 24, 2, 1200)
on conflict (id) do nothing;
update turfs set area = 'Pathardi Phata' where id = 'shaurya-bhumi' and area = '';

-- Customer accounts (players who sign up in the app or on the website).
-- Passwords are stored only as a scrambled hash; nobody can read them.
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null unique,          -- +91XXXXXXXXXX
  password_hash text not null,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);
-- One row per phone or browser where a customer is logged in.
create table if not exists customer_sessions (
  token_hash text primary key,
  customer_id uuid not null references customers(id) on delete cascade,
  expires_at timestamptz not null
);
create index if not exists customer_sessions_customer on customer_sessions (customer_id);
-- Which customer made the booking. Empty for old bookings and deleted accounts.
alter table bookings add column if not exists customer_id uuid references customers(id) on delete set null;
create index if not exists bookings_customer on bookings (customer_id);
-- Recent login and sign-up tries, used to stop password guessing.
create table if not exists login_attempts (
  id bigint generated always as identity primary key,
  key text not null,
  at timestamptz not null default now()
);
create index if not exists login_attempts_key on login_attempts (key, at);

alter table customers enable row level security;
alter table customer_sessions enable row level security;
alter table login_attempts enable row level security;

-- Let the website's server (Supabase's service_role) use the tables. Newer Supabase projects
-- do not give this by themselves. Skipped on a plain PostgreSQL, which has no such role.
do $$
begin
  if exists (select from pg_roles where rolname = 'service_role') then
    grant usage on schema public to service_role;
    grant select, insert, update, delete
      on turfs, bookings, settings, customers, customer_sessions, login_attempts to service_role;
    grant usage, select on all sequences in schema public to service_role;
  end if;
end $$;
