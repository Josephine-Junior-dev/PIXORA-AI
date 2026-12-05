-- PIXORA AI video generation: shared free-tier protection and per-user history.
create table if not exists public.px_video_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null default 'agnes-ai',
  provider_model text not null default 'agnes-video-2.5-flash',
  provider_video_id text,
  mode text not null check (mode in ('text','image')),
  prompt text not null,
  aspect_ratio text not null default '9:16',
  duration_seconds integer not null default 5,
  status text not null default 'queued' check (status in ('queued','processing','completed','failed')),
  result_url text,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists px_video_jobs_user_created_idx on public.px_video_jobs(user_id,created_at desc);
alter table public.px_video_jobs enable row level security;
drop policy if exists "px_video_jobs_own_select" on public.px_video_jobs;
create policy "px_video_jobs_own_select" on public.px_video_jobs for select to authenticated using (user_id=auth.uid());
grant select on public.px_video_jobs to authenticated;

create table if not exists public.px_video_daily_global (
  usage_date date primary key,
  generation_count integer not null default 0
);
create table if not exists public.px_video_daily_users (
  usage_date date not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  generation_count integer not null default 0,
  primary key(usage_date,user_id)
);
alter table public.px_video_daily_global enable row level security;
alter table public.px_video_daily_users enable row level security;
revoke all on public.px_video_daily_global, public.px_video_daily_users from anon, authenticated;

create or replace function public.px_reserve_video_generation(p_user_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare d date := (now() at time zone 'utc')::date; g integer; u integer;
begin
  if p_user_id is null then return jsonb_build_object('allowed',false,'reason','Sign in required'); end if;
  insert into public.px_video_daily_global(usage_date,generation_count) values(d,0) on conflict(usage_date) do nothing;
  select generation_count into g from public.px_video_daily_global where usage_date=d for update;
  insert into public.px_video_daily_users(usage_date,user_id,generation_count) values(d,p_user_id,0) on conflict(usage_date,user_id) do nothing;
  select generation_count into u from public.px_video_daily_users where usage_date=d and user_id=p_user_id for update;
  if u >= 1 then return jsonb_build_object('allowed',false,'reason','Your free video for today has been used. Please try again tomorrow.','user_remaining',0,'global_remaining',greatest(0,5-g)); end if;
  if g >= 5 then return jsonb_build_object('allowed',false,'reason','PIXORA has reached today’s shared free video limit. Please try again tomorrow.','user_remaining',0,'global_remaining',0); end if;
  update public.px_video_daily_global set generation_count=g+1 where usage_date=d;
  update public.px_video_daily_users set generation_count=u+1 where usage_date=d and user_id=p_user_id;
  return jsonb_build_object('allowed',true,'user_remaining',0,'global_remaining',greatest(0,4-g));
end; $$;
revoke all on function public.px_reserve_video_generation(uuid) from public, anon, authenticated;
grant execute on function public.px_reserve_video_generation(uuid) to service_role;

create or replace function public.px_release_video_generation(p_user_id uuid)
returns void language plpgsql security definer set search_path=public as $$
declare d date := (now() at time zone 'utc')::date;
begin
  update public.px_video_daily_global set generation_count=greatest(0,generation_count-1) where usage_date=d;
  update public.px_video_daily_users set generation_count=greatest(0,generation_count-1) where usage_date=d and user_id=p_user_id;
end; $$;
revoke all on function public.px_release_video_generation(uuid) from public, anon, authenticated;
grant execute on function public.px_release_video_generation(uuid) to service_role;
