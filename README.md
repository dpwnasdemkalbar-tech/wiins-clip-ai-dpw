# Wiin's-Clip AI

AI-powered YouTube clip discovery web app. Mobile-first interface for finding engaging moments in public YouTube videos.

## Project structure

- `frontend/`: React + TypeScript + Vite web application.
- `backend/`: Python FastAPI service.
- Supabase will provide persistent database storage in a later phase.
- Google Gemini will be called from the backend. Never expose API keys in frontend code.

## Local development

### Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Health check: http://localhost:8000/health

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Set `VITE_API_BASE_URL` to the backend URL when deploying. Local default: `http://localhost:8000`.

## Free-tier deployment plan

- Frontend: Vercel Hobby.
- Backend: Render Free Web Service.
- Database: Supabase Free.
- AI: Google Gemini API, subject to current model availability and free-tier quotas.

Free-tier quotas and terms can change. Render Free services may spin down when idle; Supabase Free projects may pause after inactivity.

## Security

- Keep Gemini and Supabase service-role keys on the backend only.
- Never commit `.env` files or API keys.
- Validate public YouTube URLs and apply request limits before enabling analysis.
- This app discovers moments and timestamps; it does not download or redistribute copyrighted video files.

## Development status

Phase 1 scaffold: responsive dashboard and FastAPI health endpoint.
