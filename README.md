# TigerData Brand Perception Survey

A clean, dark-mode survey app for gathering internal brand perception data. Built with React (Vite) + Supabase, deployable on Vercel's free tier.

---

## 1. Create the Supabase project

1. Go to [supabase.com](https://supabase.com) and create a free account/project
2. Once your project is ready, open the **SQL Editor** (left sidebar)
3. Run this SQL to create the responses table:

```sql
create table responses (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default now(),
  name text not null,
  role text not null,
  open_ended jsonb,
  scales jsonb,
  anything_else text
);
```

4. Enable Row Level Security and add policies. Run this SQL:

```sql
-- Enable RLS
alter table responses enable row level security;

-- Allow anonymous inserts (so survey respondents can submit)
create policy "Allow anonymous inserts"
  on responses
  for insert
  to anon
  with check (true);

-- Allow only authenticated users to read responses
create policy "Allow authenticated reads"
  on responses
  for select
  to authenticated
  using (true);
```

> **Important:** The results page reads data using the anon key, so for the results page to work during development/production, you have two options:
>
> **Option A (recommended for simplicity):** Add a select policy for anon too:
> ```sql
> create policy "Allow anon reads"
>   on responses
>   for select
>   to anon
>   using (true);
> ```
> This is fine because the results page is password-protected in the app itself.
>
> **Option B:** Use a Supabase service role key instead (not recommended for client-side apps as it bypasses RLS).

5. Get your project credentials:
   - Go to **Settings > API** in the Supabase dashboard
   - Copy the **Project URL** and **anon public** key

---

## 2. Set up locally

Clone or download this repo, then:

```bash
cd brand-survey
npm install
```

Create a `.env` file in the project root (same folder as `package.json`):

```
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
VITE_RESULTS_PASSWORD=pick-a-password
```

Replace the values with your actual Supabase credentials. The password can be anything you want — it protects the `/results` page.

---

## 3. Run locally to test

```bash
npm run dev
```

This starts the dev server at `http://localhost:5173`. Test:

- Fill out the survey at `/` and submit — check your Supabase table to confirm the row appeared
- Go to `/results`, enter your password, and verify the response shows up

---

## 4. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit: brand perception survey"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

> Make sure `.env` is in `.gitignore` (it is by default in Vite projects). Never commit your real keys.

---

## 5. Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub
2. Click **"Add New Project"** and import your GitHub repo
3. Vercel will auto-detect Vite — the default build settings are correct:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Before clicking Deploy, add your environment variables:
   - `VITE_SUPABASE_URL` → your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` → your Supabase anon key
   - `VITE_RESULTS_PASSWORD` → your chosen password
5. Click **Deploy**

---

## 6. Verify it's working

Once deployed:

1. Open your Vercel URL (e.g. `your-app.vercel.app`)
2. Fill out the survey completely and submit
3. Check the Supabase dashboard — a new row should appear in the `responses` table
4. Go to `your-app.vercel.app/results`
5. Enter your password
6. Confirm your test response appears with the scale visualizations and open-ended answers
7. Test the CSV download button
8. Test on mobile — open the URL on your phone and fill out the survey

---

## Project structure

```
brand-survey/
├── src/
│   ├── components/
│   │   └── ScaleInput.jsx    # Custom dot-select scale component
│   ├── lib/
│   │   ├── supabase.js       # Supabase client init
│   │   └── questions.js      # Survey questions and scale definitions
│   ├── pages/
│   │   ├── Survey.jsx        # Main survey flow
│   │   └── Results.jsx       # Password-protected results dashboard
│   ├── App.jsx               # Router setup
│   ├── App.css               # All styles
│   ├── index.css             # Base/reset styles
│   └── main.jsx              # Entry point
├── vercel.json               # SPA routing for Vercel
├── .env.example              # Template for env vars
└── README.md
```
