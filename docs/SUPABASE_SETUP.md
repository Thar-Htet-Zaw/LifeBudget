# Supabase setup (accounts and cloud saving)

About 10 minutes. Everything here is on the free plan.
Until these steps are done the app runs in **local mode**: no accounts, data stays in the browser.

## 1. Create the project
1. Go to https://supabase.com → **Start your project** → sign in with GitHub.
2. **New project**: name `lifebudget`, choose a strong database password (save it somewhere safe),
   region **Asia-Pacific**, Free plan.
   Under **Data access** keep *Enable Data API* ticked and tick *Grant API access to new tables automatically*
   and *Enable RLS on new tables automatically*. Postgres type: default. → **Create new project**. Wait ~2 minutes.

## 2. Create the tables
1. Left sidebar → **SQL Editor** → **New query**.
2. Open `supabase/schema.sql` from this repo, copy everything, paste, click **Run**.
   You should see "Success". A notice about pg_cron is expected (next step).
3. Left sidebar → **Database → Extensions** → search **pg_cron** → enable it.
4. Back in **SQL Editor**, run `supabase/schema.sql` again. This schedules the job that deletes
   accounts after the 3-day grace period.

## 3. Sign-in settings
1. **Authentication → Sign In / Providers → Email**: keep Email enabled, turn **Confirm email OFF**
   (we decided on no email verification for now). Save.
2. **Authentication → URL Configuration**:
   - **Site URL**: your Vercel link, e.g. `https://lifebudget-xxxx.vercel.app`
   - **Redirect URLs**: add `https://lifebudget-xxxx.vercel.app/**` and `http://localhost:5173/**`
   (needed for the password-reset email link).

## 4. Connect the app
1. **Project Settings → API** (or the **Connect** button): copy the **Project URL** and the **anon / public** key.
   Never use the `service_role` / secret key in the app.
2. **Vercel** → project `lifebudget` → **Settings → Environment Variables**, add:
   - `VITE_SUPABASE_URL` = the Project URL
   - `VITE_SUPABASE_ANON_KEY` = the anon key
   Then **Deployments → ⋯ → Redeploy** (env changes need a new build).
3. **On your Mac** (for `npm run dev`): copy `.env.example` to `.env.local` in the project folder and fill in the
   same two values. `.env.local` is ignored by git, so it never goes to GitHub.

## Notes
- The free plan sends only a few auth emails per hour (password reset). Fine for testing.
- Free projects pause after about a week with no activity; open the Supabase dashboard and click **Restore** if that happens.
- To switch accounts off again, set `VITE_LOCAL_MODE=true` on Vercel and redeploy.

## 5. Google sign-in (optional — currently turned off)

Google sign-in is turned off in the code (`GOOGLE_SIGN_IN = false` in `src/pages/auth/GoogleButton.jsx`). To use it again, set that to `true` and follow the steps below. Letting everyone (not just test users) sign in also needs a privacy policy page so the Google consent screen can be published.

1. **Supabase → Authentication → Sign In / Providers → Google**: open it and copy the **Callback URL**
   (looks like `https://<project-id>.supabase.co/auth/v1/callback`). Leave this tab open.
2. Go to https://console.cloud.google.com → sign in → top bar project picker → **New project** → name `LifeBudget` → Create.
3. **APIs & Services → OAuth consent screen** (may be called **Google Auth Platform → Branding**):
   app name `LifeBudget`, your email as support and developer contact, audience **External** → Save.
   Under **Audience**, click **Publish app** (otherwise only test users you add can sign in).
4. **APIs & Services → Credentials → Create credentials → OAuth client ID** (or **Clients → Create client**):
   - Application type: **Web application**, name `LifeBudget web`
   - **Authorized JavaScript origins**: `https://lifebudget-rouge.vercel.app` and `http://localhost:5173`
   - **Authorized redirect URIs**: the Supabase **Callback URL** from step 1
   - Create → copy the **Client ID** and **Client secret**.
5. Back in **Supabase → Google provider**: switch **Enable**, paste Client ID and Client secret → Save.
6. **Vercel → Environment Variables**: add `VITE_GOOGLE_AUTH` = `true` (Config, all environments) → Redeploy.
   (and `VITE_GOOGLE_AUTH=true` in `.env.local` on your Mac.)


## Updates

- **Dec 2026 – AutoFill ranges.** If your project was set up before this, run `supabase/update-autofill-range.sql` once (SQL Editor → New query → paste → Run). It replaces the suggestion search: rent as lowest–highest (typos left out), rates as the most common value. No data is changed. Safe to run again if you ran an earlier version.
