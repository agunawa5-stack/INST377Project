-- Creates the shared saved list. The ticker is the primary key so it cannot be saved twice.
create table if not exists public.saved_companies (
  symbol text primary key,
  created_at timestamptz not null default now(),
  constraint valid_symbol check (symbol ~ '^[A-Z0-9.-]{1,12}$')
);
-- Enables row security. The backend uses its private service-role key instead of public access policies.
alter table public.saved_companies enable row level security;

-- Gives the backend permission to read, add, and remove saved companies.
grant select, insert, delete on table public.saved_companies to service_role;
