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

## What works now (v0.3)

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
| `src/lib/storage.js` | Browser storage. A Supabase version with the same functions comes later |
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
