# BeSafe

An anonymous web platform where people can report harassment on an interactive map of Almaty. No registration, no personal data, and locations are shifted before saving to protect the person reporting.

Course project: General Project, 4th year.

**Full documentation: [docs/README.md](docs/README.md)** ([Russian version](docs/ru/README.md))

## Current features

- Interactive map (Leaflet) showing approved reports
- Anonymous report form with a draggable pin, category and optional details
- Database with Row Level Security: the public can only read approved reports; new ones are saved by an Edge Function after a captcha check
- Privacy trigger in the database: new reports are forced to `pending`, coordinates are shifted by a random 200-300 m, and only the day of creation is stored

## Tech stack

- React (Vite) with JavaScript
- Supabase (PostgreSQL, auto-generated REST API, Row Level Security)
- Leaflet with CARTO or Esri tiles
- Supabase Edge Functions, Cloudflare Turnstile, Groq (AI)

## Project structure

Backend and frontend are separate parts of the repository.

```
besafe/
  supabase/                 BACKEND (database and server code)
    migrations/             table, trigger, security policies
    functions/              Edge Functions (reports, AI, moderator invites)
  frontend/                 FRONTEND (React interface only)
    src/
      api/                  the only place that talks to the backend
      ...                   components, map, form, styles
    .env.example            public keys template
  docs/
    README.md               documentation index
    api-contract.md         what the frontend can call
  README.md
```

### Who owns what

| Area | Folder | Owner |
|---|---|---|
| Database, security rules, Edge Functions | `supabase/` | Backend |
| Interface, map, form, translations | `frontend/` | Frontend |
| Contract between the two | `docs/api-contract.md` | Both agree before changing it |

Rules: the frontend imports Supabase only inside `frontend/src/api/`. Secret keys
(service role, captcha secret) exist only in Supabase secrets (and `supabase/functions/.env` for local runs) and never in `frontend/`.

## Getting started

### 1. Database

1. Create a project at [supabase.com](https://supabase.com).
2. Open SQL Editor and run the files in `supabase/migrations/` in name order. For an existing database, see [docs/database.md](docs/database.md) first.
3. Copy the Project URL and the publishable (anon) key from the project's API settings.

### 2. Frontend

```bash
cd frontend
npm install
```

Create `frontend/.env.local` (copy it from `.env.example`):

```dotenv
VITE_SUPABASE_URL=https://YOUR-PROJECT-ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-PUBLISHABLE-KEY
VITE_TURNSTILE_SITE_KEY=YOUR-TURNSTILE-SITE-KEY
```

Then start the app:

```bash
npm run dev
```

Open the address shown in the terminal (usually http://localhost:5173).

### Keys and security

- Only the publishable (anon) key belongs in the frontend. Data is protected by Row Level Security.
- Never put the `sb_secret_` / `service_role` key in the frontend or commit it to Git.
- `.env.local` is ignored by Git. Each team member creates their own from `.env.example`.

## Privacy by design

- No accounts, no names, no IP addresses saved with reports
- Offender described only by category (known or unknown person), never by name
- Coordinates are shifted on the database side; the original position is never stored
- Reports are moderated before publication
- Test data is fictional

## Roadmap

- [x] 1. Supabase database and security rules
- [x] 2. React app connected to Supabase
- [x] 3. Map with markers
- [x] 4. Report form with draggable pin
- [x] 5. Captcha through an Edge Function, close direct inserts
- [x] 6. Statistics page and home page numbers
- [x] 7. English, Russian and Kazakh
- [x] 8. Moderator login and approval panel
- [x] 9. AI chat bot assistant
- [x] 10. Moderator AI analyzer-assistant

## Team

| Member | Role |
|---|---|
| [Azamat Mauiya] | Project manager, researcher, Backend developer|
| [Malika Elmuratova] | Frontend and UI/UX, QA engineer & data analyst|

## Disclaimer

BeSafe does not replace contacting the police or support services.


## AI integration (User AI: full · Moderator AI: copilot · Privacy: minimal)

The AI layer is additive. Existing report submission, Turnstile verification, map visibility,
moderator authentication, moderation RPCs and public statistics remain the source of truth.

### Features
- Public BeSafe AI chat in English, Russian and Kazakh.
- Optional AI writing assistance in the final report-description step.
- Moderator Copilot for summaries, privacy flags and human-review suggestions.
- Moderator-only aggregate Q&A using currently available moderation data.
- Public chat is not persisted. Report submissions do not depend on AI availability.

### Setup
1. Apply `supabase/migrations/20261214000000_ai_foundation.sql` after the existing reports and moderator migrations.
2. Set Edge Function secrets (never in frontend `.env.local`):
   ```bash
   supabase secrets set GROQ_API_KEY=YOUR_GROQ_API_KEY
   supabase secrets set GROQ_MODEL=openai/gpt-oss-20b
   supabase secrets set AI_ALLOWED_ORIGIN=https://YOUR-FRONTEND-DOMAIN
   ```
   Supabase provides the `SUPABASE_*` variables itself; they cannot be set manually.
3. Deploy:
   ```bash
   supabase functions deploy ai-assistant
   supabase functions deploy ai-moderator-copilot
   ```
4. Keep the existing frontend Supabase URL and publishable key configuration unchanged.

### Privacy and human oversight
- AI requests are proxied through Supabase Edge Functions; provider keys are never sent to browsers.
- Email-like strings, phone-number-like strings and common address patterns are redacted before AI calls.
- Do not send exact coordinates, auth tokens or names to the model.
- AI output is advisory only. It cannot approve, reject, publish, or delete reports.
- Public chat history is held only in browser memory and is not stored in the database.
- Review the AI provider's data-processing and retention terms before production use.
- Configure `AI_ALLOWED_ORIGIN` to the production frontend origin. The default `*` is for development only.
