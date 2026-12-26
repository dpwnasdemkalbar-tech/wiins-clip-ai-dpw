# Wiin's-Clip AI

AI-powered YouTube clip discovery web app. Mobile-first interface for finding engaging moments in public YouTube videos.

## Project structure

- `frontend/`: React + TypeScript + Vite web application.
- `supabase/functions/`: Supabase Edge Functions (serverless backend).
- `supabase/migrations/`: database schema and Row Level Security policies.
- `backend/`: legacy FastAPI scaffold; not used in the Supabase deployment path.

## Supabase setup

1. In the Supabase SQL Editor, run the SQL file in `supabase/migrations/`.
2. In the frontend environment, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` using your project's URL and publishable key.
3. Deploy Edge Functions with the Supabase CLI: `supabase functions deploy analyze-video`.
4. The Gemini API key must be stored as an Edge Function secret (for example `GEMINI_API_KEY`), never in frontend variables.

## Local frontend development

```bash
cd frontend
npm install
npm run dev
```

Copy `.env.example` to `.env.local` and fill in the Supabase values. Do not commit real credentials.

## Deployment plan

- Frontend: Vercel Hobby.
- Backend and database: Supabase Free (Edge Functions and Postgres, subject to quotas and usage limits).
- AI: Google Gemini API, subject to current model availability and free-tier quotas.

Free-tier quotas, inactivity rules, and terms can change. Confirm current limits in each provider's dashboard.

## Security

- Use the Supabase publishable key in the browser only with Row Level Security enabled.
- Never expose Supabase secret/service-role keys or Gemini API keys in frontend code.
- The analysis history table is scoped to the authenticated user through RLS.
- Validate public YouTube URLs and apply request limits before enabling analysis.
- This app discovers moments and timestamps; it does not download or redistribute copyrighted video files.

## Development status

- Responsive dashboard scaffold created.
- Supabase JS client and environment template added.
- Initial analysis-history schema with RLS added.
- Edge Function endpoint scaffolded; transcript extraction and Gemini analysis are not yet implemented.
