# LifeBudget

Student living cost web app (Senior Project 1).
Built with React + Vite. Plain CSS and hand-drawn SVG charts, no paid services.

## Run it

```bash
npm install      # first time only
npm run dev      # open the address it prints, e.g. http://localhost:5173
npm test         # runs the calculation tests
npm run build    # production build in dist/
```

## Accounts setup

See **[docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md)**. Without it, the app runs in local mode (no accounts).

## What works now (v0.6)

- **Expense Calculator** (`/calculator`), 4 steps:
  1. Accommodation & Utilities: single rent or min–max range, any number of people sharing,
     water and electricity (rate × usage) split by people sharing. Bills are optional.
  2. Food: Eat out / Cook at home (weekly groceries) / Mixed. Mixed days must add up to 30 or less.
  3. Transportation: turn on every method used. Walk = ฿0, bike = ฿0 unless rented,
     bus / BTS-MRT / ride-hailing = days × trips × cost, own motorbike or car = days × fuel + parking.
     All travel days together must be 30 or less.
  4. Review, then **Results** (`/calculator/results`): monthly and yearly totals, best/worst case
     for rent ranges, optional monthly budget, breakdown donut, 4-year projection, Save as Plan.
- **Comparison** (`/comparison`): add any number of accommodations (at least 2).
  - Typing a name suggests places from community data and autofills rent, sharing and utility rates
    (built-in **sample data** in `src/lib/communityData.js` until Supabase is added).
  - Food and transport per place: *Use my estimate* (from the calculator) or *Custom range*. No fixed presets: costs vary too much by area.
  - Rent and utility usage are min–max ranges; rent and bills are split by people sharing.
  - "Share this place anonymously" is on by default (opt-out). Stored now, used once the database exists.
  - **Results** (`/comparison/results`): rank by Typical / Best case / Worst case, show costs per month / year / 4 years,
    cheapest option, savings, ranking table, range chart, Save as Plan.
- **Accounts (Supabase)**: sign up, log in, forgot / reset password, profile (name, student status, university),
  log out, delete account with a 3-day grace period (log in within 3 days to restore).
  - Guest mode: everything works without an account (saved in the browser).
  - Logged in: estimate, comparison and saved plans sync to the cloud; works across devices.
  - A guest who signs up is asked once whether to import this browser's data.
  - Accommodations shared in Comparison feed the community autofill (anonymous).
  - Local mode (`VITE_LOCAL_MODE=true` or no Supabase keys): accounts are hidden.
- **Saved Plans** (`/plans`): search, type tabs (All / Expense / Comparisons), quick summary and recent plans,
  ⋯ menu with Open, Rename, Duplicate, Delete (with confirmation). Works for guests (this browser) and accounts (synced).
  - **Plan view** (`/plans/view?id=…`): read-only results, then *Use this plan* loads it into the calculator or comparison
    (asks before replacing current work). Results then offer *Update "plan"* or *Save as new plan*.
- **Simulation** (`/simulation`): start from the current estimate or a saved expense plan; simulate 1–5 years with
  rent increase (% per year, compounding), price inflation (% per year on food, transport and bills; source: Thai headline CPI),
  hot-season electricity (extra kWh in Mar–May × your rate ÷ people sharing) and extra costs (monthly or one-time in a chosen year).
  Tabs: Scenarios, Results (per-year chart and table), Comparison (by category). Save as a Simulation plan.
- **Show values** switch beside every chart (donuts, projection, cost per year, comparison range): prints the exact amounts on the chart — short (฿141.2K) on phones, full (฿141,192) on larger screens. Each chart has its own switch (e.g. the Home pie and Home bars are separate, and Home and Results are separate), each remembered on this device.
- **Sign-up** shows a short “About your data” note. Google sign-in is built but turned off (`GOOGLE_SIGN_IN` in `src/pages/auth/GoogleButton.jsx`).
- **Accommodation name** (optional) on the calculator's first step, with the same suggestions as Comparison. When a logged-in user saves or updates an expense plan, a named place is shared to community suggestions (opt-out tick box; only if the numbers are their own, not untouched suggestions).
- **Comparison**: rent can be a single value (default) or a range; no location field; "Fill from my estimate" copies the whole accommodation (name, rent, people, water & electricity, food, transport).
- **AutoFill**: picking a suggested place shows what other students entered; the user chooses AutoFill or Dismiss. AutoFill fills only fixed values: rent (lowest–highest; from 3 entries a value more than 4× away from the next one is treated as a typo) and water/electricity rates (most common). Usage and people sharing are always the user's own. Database: run `supabase/update-autofill-range.sql` once on existing projects.
- **Water & electricity usage**: Single value (default) or Min–Max range, with one switch for both bills, in both the Expense Calculator and Comparison. A range feeds the best / typical / worst totals like a rent range; "Fill from my estimate" carries it over.
- **Start new** on every results page (estimate, comparison, simulation). If the work isn't saved as a plan, it asks: Save as plan first (or Update plan first) / Start new anyway / Cancel.
- **Home** shows the latest estimate.
- Everything is saved in the browser (local mode). Supabase accounts come next.

## Where things are

| Path | What it is |
|---|---|
| `src/lib/calc.js` | All calculations and validation (pure functions, tested) |
| `tests/calc.test.js` | Tests for calc.js |
| `src/lib/compare.js` | Comparison calculations, presets, ranking, validation |
| `src/lib/communityData.js` | Sample community data + search (replace with Supabase later) |
| `tests/compare.test.js` | Tests for compare.js |
| `src/pages/Comparison.jsx`, `src/pages/comparison/*` | Add/edit accommodations, name autocomplete |
| `src/pages/ComparisonResults.jsx` | Comparison results |
| `src/lib/storage.js` | Browser storage (pages always read/write here) |
| `src/lib/cloud.js` | Supabase: profile, sync to/from the cloud, community data, delete account |
| `src/auth/AuthProvider.jsx` | Who is logged in; what happens on login, import and logout |
| `src/pages/auth/*` | Log in, Sign up, Forgot / Reset password |
| `src/pages/Settings.jsx` | Profile and Delete Account |
| `src/pages/SavedPlans.jsx`, `src/pages/PlanView.jsx`, `src/pages/plans/*` | Saved Plans list, single plan view, plan actions |
| `src/lib/plans.js` | Plan summaries for cards |
| `src/lib/chartValues.js`, `src/components/ShowValuesToggle.jsx` | "Show values" setting, chart heading with the switch, value formatting |
| `src/lib/simulate.js` | Simulation calculations and validation (tested in `tests/simulate.test.js`) |
| `src/pages/Simulation.jsx`, `src/components/YearChart.jsx` | Simulation page and per-year chart |
| `supabase/schema.sql` | Database tables, security rules, community search, account purge job |
| `src/pages/Calculator.jsx` | Wizard: steps, navigation, error handling |
| `src/pages/calculator/*` | One file per step + the right-hand summary panel |
| `src/pages/Results.jsx` | Results page |
| `src/components/forms.jsx` | Shared inputs: number field, segmented, toggle, notes |
| `src/styles.css` | All styles; colours are at the top |

Amounts are rounded to whole baht so the numbers shown always add up.

## Planned

- **Location-based suggestions (after Supabase, once there is real user data).** In Comparison, add a third option
  for food and transport: "Students here spend…", showing the range (25th–75th percentile) that other users living
  at or near the same accommodation reported. Show it only when a place has enough entries; otherwise keep
  *Use my estimate* and *Custom range*. Also replace the sample autofill data in `src/lib/communityData.js` with real entries.
