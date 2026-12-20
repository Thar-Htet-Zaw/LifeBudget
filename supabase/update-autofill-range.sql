-- LifeBudget update (Dec 2026): AutoFill fills rent (lowest–highest, typos left out) and rates.
-- Run this once in Supabase → SQL Editor → New query → paste → Run.
-- It only replaces the search function; no data is changed. Safe to run more than once.

-- Search for Comparison / Expense Calculator suggestions. Never returns who entered anything.
-- For each place (same name, ignoring capitals) AutoFill uses its FIXED values:
--   • rent: lowest of the minimums to highest of the maximums students entered;
--   • water / electricity rate: the most common value.
-- Typo check (from 3 entries): if the highest rent is more than 4× the next highest, or the
-- lowest is less than ¼ of the next lowest, it is treated as a typo (e.g. 60,000 for 6,000)
-- and the next value is used instead. Usage is personal and is not autofilled.
drop function if exists public.lb_in_range(numeric, float8, float8, float8, bigint);
drop function if exists public.search_community(text);
create function public.search_community(q text)
returns table (
  name text, location text, entries bigint,
  rent_min numeric, rent_max numeric, people int,
  elec_rate numeric, elec_usage_min numeric, elec_usage_max numeric,
  water_rate numeric, water_usage_min numeric, water_usage_max numeric
)
language sql stable security definer set search_path = public as $$
  with g as (
    select
      min(c.name) as name, count(*) as n,
      array_agg(c.rent_min order by c.rent_min) as lows,         -- smallest first
      array_agg(c.rent_max order by c.rent_max desc) as highs,   -- largest first
      mode() within group (order by c.people) as people,
      mode() within group (order by c.elec_rate) as elec_rate,
      mode() within group (order by c.water_rate) as water_rate
    from public.community_places c
    where char_length(trim(q)) >= 2 and lower(c.name) like '%' || lower(trim(q)) || '%'
    group by lower(c.name)
  )
  select
    g.name, '', g.n,
    case when g.n >= 3 and g.lows[1] * 4 < g.lows[2] then g.lows[2] else g.lows[1] end,
    case when g.n >= 3 and g.highs[1] > g.highs[2] * 4 then g.highs[2] else g.highs[1] end,
    g.people, g.elec_rate, null::numeric, null::numeric, g.water_rate, null::numeric, null::numeric
  from g
  order by g.n desc
  limit 5;
$$;
grant execute on function public.search_community(text) to anon, authenticated;
