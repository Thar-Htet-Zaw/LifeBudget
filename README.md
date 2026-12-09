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

## What works now (v0.2)

- **Expense Calculator** (`/calculator`), 4 steps:
  1. Accommodation & Utilities: single rent or min–max range, any number of people sharing,
     water and electricity (rate × usage) split by people sharing. Bills are optional.
  2. Food: Eat out / Cook at home (weekly groceries) / Mixed. Mixed days must add up to 30 or less.
  3. Transportation: turn on every method used. Walk = ฿0, bike = ฿0 unless rented,
     bus / BTS-MRT / ride-hailing = days × trips × cost, own motorbike or car = days × fuel + parking.
     All travel days together must be 30 or less.
  4. Review, then **Results** (`/calculator/results`): monthly and yearly totals, best/worst case
     for rent ranges, optional monthly budget, breakdown donut, 4-year projection, Save as Plan.
- **Home** shows the latest estimate.
- Everything is saved in the browser (local mode). Supabase accounts come next.

## Where things are

| Path | What it is |
|---|---|
| `src/lib/calc.js` | All calculations and validation (pure functions, tested) |
| `tests/calc.test.js` | Tests for calc.js |
| `src/lib/storage.js` | Browser storage. A Supabase version with the same functions comes later |
| `src/pages/Calculator.jsx` | Wizard: steps, navigation, error handling |
| `src/pages/calculator/*` | One file per step + the right-hand summary panel |
| `src/pages/Results.jsx` | Results page |
| `src/components/forms.jsx` | Shared inputs: number field, segmented, toggle, notes |
| `src/styles.css` | All styles; colours are at the top |

Amounts are rounded to whole baht so the numbers shown always add up.
