# GWIL QA Platform

Volunteer QA hub for Guess What I Like.

This repo contains the standalone QA platform used at `qa.guesswhatilike.com`. It includes:

- React + Vite frontend
- Supabase auth, database, storage, and realtime wiring
- Trilingual UI: English, Russian, Hindi
- Supabase migrations and Edge Functions
- Script to seed the full GWIL QA test-plan pack

## Run locally

1. Install dependencies:

```bash
npm install
```

2. Create `.env.local` from `.env.example` and fill in:

```bash
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_APP_URL=http://localhost:5173/qa
SUPABASE_SERVICE_ROLE_KEY=
```

3. Start the app:

```bash
npm run dev
```

Open `http://localhost:5173/qa`.

## Quality checks

```bash
npm run lint
npm run build
npm test
```

## Sync test plans

The included GWIL QA pack can be pushed to Supabase with:

```bash
npm run sync:qa-campaigns
```

This requires `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`.

## Deploy

The app is deploy-ready for Vercel.

- Set `VITE_SUPABASE_URL`
- Set `VITE_SUPABASE_ANON_KEY`
- Set `VITE_APP_URL` to the final QA URL
- Add the custom domain in Vercel if needed

## Supabase

Use the SQL files in `/supabase/migrations` and deploy the Edge Functions in `/supabase/functions`.
