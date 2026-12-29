# TruthGuard

TruthGuard is a full-stack fake news detection platform that analyzes article text, URLs, and uploaded files to classify content as `Real`, `Fake`, or `Misleading`.

## Stack

- Frontend: Next.js, Tailwind CSS, Axios, Recharts
- Backend: Node.js, Express.js, JWT authentication, Formidable uploads
- Database: MongoDB Atlas via Mongoose, optional Supabase mirror storage
- AI + verification: Google Gemini API, Google Fact Check API, NewsAPI

## Project structure

```text
frontend/
  components/
  pages/
  services/
  charts/
  utils/

backend/
  controllers/
  routes/
  models/
  middleware/
  services/
  utils/
```

## Setup

1. Install dependencies from the repo root:

```bash
npm install
```

2. Copy environment examples:

```bash
copy backend\\.env.example backend\\.env
copy frontend\\.env.local.example frontend\\.env.local
```

3. Fill in:

- `MONGODB_URI`
- `JWT_SECRET`
- `GEMINI_API_KEY`
- `GOOGLE_FACT_CHECK_API_KEY`
- `NEWS_API_KEY`
- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` if you want Supabase syncing
- `BREVO_SMTP_USER`, `BREVO_SMTP_PASS`, and `EMAIL_FROM_ADDRESS` for signup verification emails
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` if you want a dedicated admin login
- `NEXT_PUBLIC_API_URL`

If you enable Supabase, run the SQL in `backend/supabase/schema.sql` inside the Supabase SQL editor first.

4. Start both apps:

```bash
npm run dev
```

Frontend runs on `http://localhost:3000`.
Backend runs on `http://localhost:5000`.

## API endpoints

- `POST /api/auth/register`
- `POST /api/auth/send-code`
- `POST /api/auth/login`
- `POST /api/auth/admin/login`
- `POST /api/analyze`
- `GET /api/history`
- `GET /api/article/:id`
- `GET /api/admin/overview`

## Deployment

- Frontend: deploy `frontend/` to Vercel
- Backend: deploy `backend/` to Render
- Database: configure MongoDB Atlas connection string in Render environment variables
- Optional: add Supabase project credentials to Render and run `backend/supabase/schema.sql` in Supabase

## Notes

- Auth is JWT-based and protects analysis history plus report detail endpoints.
- Signup now uses a verification code sent by email through Brevo SMTP via Nodemailer.
- Admin login can be separated from normal users by setting `ADMIN_EMAIL` and `ADMIN_PASSWORD` on the backend.
- When API keys are missing, Gemini and verification services degrade gracefully so the UI still runs, but production analysis quality depends on proper credentials.
- Analysis results, articles, and source reputation snapshots are stored in MongoDB for dashboard review.
- When `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are present, TruthGuard mirrors users, articles, analysis results, and source reputation snapshots into Supabase.
