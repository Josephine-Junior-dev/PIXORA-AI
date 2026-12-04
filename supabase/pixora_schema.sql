-- PIXORA AI database setup
-- Run in the Garage Operations Supabase project's SQL Editor.
-- These are separate px_ tables; existing Garage tables are not changed.

create extension if not exists pgcrypto;

create table if not exists public.px_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  preferred_currency text not null default 'USD',
  preferred_language text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.px_brand_kits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  brand_name text not null default 'My Brand',
  tagline text,
  brand_color text not null default '#a58bff',
  logo_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id)
);

create table if not exists public.px_campaigns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_name text not null,
  product_description text,
  category text,
  price numeric(14,2),
  currency text not null default 'USD',
  style text not null default 'Modern minimal',
  channels text[] not null default '{}',
  source_image_path text,
  poster_path text,
  caption text,
  marketplace_description text,
  status text not null default 'draft' check (status in ('draft','ready','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.px_generation_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  campaign_id uuid references public.px_campaigns(id) on delete set null,
  job_type text not null check (job_type in ('image','video','voiceover','copy')),
  provider text,
  provider_job_id text,
  status text not null default 'queued' check (status in ('queued','processing','completed','failed')),
  result_path text,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.px_credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null,
  credits integer not null,
  description text,
  created_at timestamptz not null default now()
);

create index if not exists px_campaigns_user_created_idx on public.px_campaigns(user_id, created_at desc);
create index if not exists px_jobs_user_created_idx on public.px_generation_jobs(user_id, created_at desc);
create index if not exists px_credits_user_created_idx on public.px_credit_ledger(user_id, created_at desc);

alter table public.px_profiles enable row level security;
alter table public.px_brand_kits enable row level security;
alter table public.px_campaigns enable row level security;
alter table public.px_generation_jobs enable row level security;
alter table public.px_credit_ledger enable row level security;

drop policy if exists "px_profiles_own_select" on public.px_profiles;
create policy "px_profiles_own_select" on public.px_profiles for select to authenticated using (id = auth.uid());
drop policy if exists "px_profiles_own_insert" on public.px_profiles;
create policy "px_profiles_own_insert" on public.px_profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "px_profiles_own_update" on public.px_profiles;
create policy "px_profiles_own_update" on public.px_profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "px_brand_own_all" on public.px_brand_kits;
create policy "px_brand_own_all" on public.px_brand_kits for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "px_campaigns_own_all" on public.px_campaigns;
create policy "px_campaigns_own_all" on public.px_campaigns for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "px_jobs_own_all" on public.px_generation_jobs;
create policy "px_jobs_own_all" on public.px_generation_jobs for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "px_credits_own_select" on public.px_credit_ledger;
create policy "px_credits_own_select" on public.px_credit_ledger for select to authenticated using (user_id = auth.uid());

grant usage on schema public to authenticated;
grant select, insert, update on public.px_profiles to authenticated;
grant select, insert, update, delete on public.px_brand_kits to authenticated;
grant select, insert, update, delete on public.px_campaigns to authenticated;
grant select, insert on public.px_generation_jobs to authenticated;
grant select on public.px_credit_ledger to authenticated;

-- Private user-owned media bucket. Object names must begin with the user's auth UUID.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pixora-media', 'pixora-media', false, 12582912, array['image/jpeg','image/png','image/webp','video/mp4'])
on conflict (id) do nothing;

drop policy if exists "px_media_select_own" on storage.objects;
create policy "px_media_select_own" on storage.objects for select to authenticated
using (bucket_id = 'pixora-media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "px_media_insert_own" on storage.objects;
create policy "px_media_insert_own" on storage.objects for insert to authenticated
with check (bucket_id = 'pixora-media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "px_media_update_own" on storage.objects;
create policy "px_media_update_own" on storage.objects for update to authenticated
using (bucket_id = 'pixora-media' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'pixora-media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "px_media_delete_own" on storage.objects;
create policy "px_media_delete_own" on storage.objects for delete to authenticated
using (bucket_id = 'pixora-media' and (storage.foldername(name))[1] = auth.uid()::text);
