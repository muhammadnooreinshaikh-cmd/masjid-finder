-- Run this SQL in your Supabase project's SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.masjids (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null,
  address text not null,
  city text default '',
  latitude double precision,
  longitude double precision,
  fajr text not null default '05:15 AM',
  zohar text not null default '01:00 PM',
  asar text not null default '04:30 PM',
  magrib text not null default '06:15 PM',
  isha text not null default '07:45 PM',
  updated_at timestamptz not null default now()
);

alter table public.masjids enable row level security;

-- Anyone (guests) can view all registered masjids and their namaz timings
create policy "Public can view masjids" on public.masjids
  for select using (true);

-- Owners can insert their own masjid
create policy "Owners can insert own masjid" on public.masjids
  for insert with check (auth.uid() = owner_id);

-- Owners can update their own masjid timings and details
create policy "Owners can update own masjid" on public.masjids
  for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- Owners can delete their own masjid
create policy "Owners can delete own masjid" on public.masjids
  for delete using (auth.uid() = owner_id);
