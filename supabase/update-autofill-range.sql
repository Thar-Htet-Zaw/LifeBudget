-- LifeBudget update (Dec 2026): AutoFill uses the full range of everyone's entries.
-- Run this once in Supabase → SQL Editor → New query → paste → Run.
-- It only replaces the search function; no data is changed.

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
