-- LifeBudget database setup.
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- It is safe to run again: it only creates what is missing.

-- ============ Profiles ============
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  student_status text not null default '',
  university text not null default '',
  deletion_requested_at timestamptz,          -- set when the user deletes their account (3-day grace period)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Create a profile automatically when someone signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- ============ The user's current estimate and comparison ============
create table if not exists public.estimates (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.comparisons (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- ============ Saved plans ============
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  note text not null default '',
  type text not null default 'expense' check (type in ('expense', 'comparison', 'simulation')),
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists plans_user_idx on public.plans (user_id, updated_at desc);

-- ============ Community accommodation data (anonymous) ============
-- contributor is kept only to stop one person flooding the data;
-- it is NEVER readable by other users (no select policy, search goes through a function).
create table if not exists public.community_places (
  id uuid primary key default gen_random_uuid(),
  contributor uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  location text not null default '',
  rent_min numeric not null check (rent_min > 0),
  rent_max numeric not null check (rent_max >= rent_min),
  people int not null check (people >= 1),
  elec_rate numeric, elec_usage_min numeric, elec_usage_max numeric,
  water_rate numeric, water_usage_min numeric, water_usage_max numeric,
  created_at timestamptz not null default now(),
  unique (contributor, name)                 -- one entry per person per place (updated if re-shared)
);

-- Search for Comparison / Expense Calculator suggestions. Never returns who entered anything.
-- For each place (same name, ignoring capitals) it returns the FULL RANGE students entered:
-- lowest of the minimums to highest of the maximums, for rent and for water/electricity usage.
-- Rates (and people) use the most common value. Once a place has 5+ entries, clear outliers
-- (e.g. a typo of 60,000 instead of 6,000) are left out of the range: a value counts if it is
-- within 1.5 × IQR of the middle half, and always if it is within 50% of the median.
create or replace function public.lb_in_range(v numeric, q1 float8, q2 float8, q3 float8, n bigint)
returns boolean language sql immutable as $$
  select v is null or n < 5
    or abs(v - q2) <= 0.5 * abs(q2)
    or (v >= q1 - 1.5 * (q3 - q1) and v <= q3 + 1.5 * (q3 - q1));
$$;

drop function if exists public.search_community(text);
create function public.search_community(q text)
returns table (
  name text, location text, entries bigint,
  rent_min numeric, rent_max numeric, people int,
  elec_rate numeric, elec_usage_min numeric, elec_usage_max numeric,
  water_rate numeric, water_usage_min numeric, water_usage_max numeric
)
language sql stable security definer set search_path = public as $$
  with hits as (
    select lower(c.name) as k, c.*
    from public.community_places c
    where char_length(trim(q)) >= 2 and lower(c.name) like '%' || lower(trim(q)) || '%'
  ),
  s as (
    select k, count(*) as n,
      percentile_cont(array[0.25, 0.5, 0.75]) within group (order by rent_min) as rmin,
      percentile_cont(array[0.25, 0.5, 0.75]) within group (order by rent_max) as rmax,
      percentile_cont(array[0.25, 0.5, 0.75]) within group (order by elec_usage_min) as emin,
      percentile_cont(array[0.25, 0.5, 0.75]) within group (order by elec_usage_max) as emax,
      percentile_cont(array[0.25, 0.5, 0.75]) within group (order by water_usage_min) as wmin,
      percentile_cont(array[0.25, 0.5, 0.75]) within group (order by water_usage_max) as wmax
    from hits group by k
  )
  select
    min(h.name), '', s.n,
    coalesce(min(h.rent_min) filter (where lb_in_range(h.rent_min, s.rmin[1], s.rmin[2], s.rmin[3], s.n)), min(h.rent_min)),
    coalesce(max(h.rent_max) filter (where lb_in_range(h.rent_max, s.rmax[1], s.rmax[2], s.rmax[3], s.n)), max(h.rent_max)),
    mode() within group (order by h.people),
    mode() within group (order by h.elec_rate),
    min(h.elec_usage_min) filter (where lb_in_range(h.elec_usage_min, s.emin[1], s.emin[2], s.emin[3], s.n)),
    max(h.elec_usage_max) filter (where lb_in_range(h.elec_usage_max, s.emax[1], s.emax[2], s.emax[3], s.n)),
    mode() within group (order by h.water_rate),
    min(h.water_usage_min) filter (where lb_in_range(h.water_usage_min, s.wmin[1], s.wmin[2], s.wmin[3], s.n)),
    max(h.water_usage_max) filter (where lb_in_range(h.water_usage_max, s.wmax[1], s.wmax[2], s.wmax[3], s.n))
  from hits h join s on s.k = h.k
  group by s.k, s.n
  order by s.n desc
  limit 5;
$$;
grant execute on function public.search_community(text) to anon, authenticated;

-- ============ Security: each user can only see and change their own rows ============
alter table public.profiles enable row level security;
alter table public.estimates enable row level security;
alter table public.comparisons enable row level security;
alter table public.plans enable row level security;
alter table public.community_places enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "own estimate" on public.estimates;
create policy "own estimate" on public.estimates for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own comparison" on public.comparisons;
create policy "own comparison" on public.comparisons for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own plans" on public.plans;
create policy "own plans" on public.plans for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "add own community entry" on public.community_places;
create policy "add own community entry" on public.community_places for insert with check (auth.uid() = contributor);
drop policy if exists "update own community entry" on public.community_places;
create policy "update own community entry" on public.community_places for update using (auth.uid() = contributor) with check (auth.uid() = contributor);
drop policy if exists "read own community entry" on public.community_places;
create policy "read own community entry" on public.community_places for select using (auth.uid() = contributor);

grant execute on function public.search_community(text) to anon, authenticated;

-- Let the app reach the tables through the Data API (row-level security above still decides which rows).
-- Needed when "Grant API access to new tables automatically" was left off when creating the project.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.estimates, public.comparisons, public.plans to authenticated;
grant select, insert, update on public.community_places to authenticated;

-- ============ Delete account after the 3-day grace period ============
-- Requires the pg_cron extension: Database → Extensions → enable "pg_cron", then run this part.
create or replace function public.purge_deleted_accounts()
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  delete from auth.users u
  using public.profiles p
  where p.id = u.id
    and p.deletion_requested_at is not null
    and p.deletion_requested_at < now() - interval '3 days';
end $$;
revoke execute on function public.purge_deleted_accounts() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'purge-deleted-accounts';
    perform cron.schedule('purge-deleted-accounts', '17 * * * *', 'select public.purge_deleted_accounts()');
  else
    raise notice 'pg_cron is not enabled yet: enable it under Database → Extensions, then run this file again.';
  end if;
end $$;
