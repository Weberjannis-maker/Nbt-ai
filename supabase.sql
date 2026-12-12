-- NBT AI – Supabase Tabellen
-- In Supabase: SQL Editor -> dieses SQL einfuegen -> Run
-- Danach in Render die Env-Variablen SUPABASE_URL, SUPABASE_SERVICE_KEY
-- und SESSION_SECRET setzen. Service-Key NIEMALS in Chat oder GitHub schreiben.

create extension if not exists pgcrypto;

create table if not exists public.nbt_users (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  password_hash text not null,
  role text not null default 'User' check (role in ('Owner', 'Admin', 'User')),
  credits integer not null default 10 check (credits >= 0),
  muse_code_hash text,
  banned_until timestamptz,
  created_at timestamptz not null default now()
);

-- Namen unabhaengig von Gross-/Kleinschreibung nur einmal
create unique index if not exists nbt_users_name_lower_idx
  on public.nbt_users (lower(name));

create table if not exists public.nbt_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.nbt_users(id) on delete cascade,
  type text not null check (type in ('roblox', 'website', 'foto', 'video')),
  title text not null,
  prompt text not null default '',
  credits_cost integer not null check (credits_cost >= 0),
  created_at timestamptz not null default now()
);

create index if not exists nbt_projects_user_id_idx
  on public.nbt_projects (user_id, created_at desc);

-- Row Level Security an, KEINE oeffentlichen Policies:
-- Nur das Backend mit dem Service-Key (service_role) kommt an die Daten.
-- Anon-/Browser-Zugriff ist damit komplett gesperrt.
alter table public.nbt_users enable row level security;
alter table public.nbt_projects enable row level security;
