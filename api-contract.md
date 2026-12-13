> **Outdated.** The current contract is [docs/api-contract.md](docs/api-contract.md).

# API contract: frontend and backend

The frontend talks to the backend only through `frontend/src/api/`.
Components never import Supabase directly. If the backend changes, update this
file first, then the matching function in `src/api/`.

## Available now

| Frontend function | Backend | Notes |
|---|---|---|
| `getApprovedReports()` | `reports` table, `select` | Returns only `status = 'approved'` (enforced by Row Level Security). Columns: `id, lat, lng, category, who, context, time_of_day, incident_date` |
| `createReport(report, captchaToken)` | Edge Function `submit-report` | Checks the Turnstile captcha, validates the data and saves the report. Direct inserts into the table are closed |

### `createReport` input

| Field | Required | Allowed values |
|---|---|---|
| `lat`, `lng` | yes | Numbers. The backend shifts them by 100-300 m before saving |
| `category` | yes | `harassment, stalking, threat, physical, emotional, drink_spiking, sexual_violence, unsafe, other` |
| `who` | no | `known, unknown` |
| `context` | no | `home, public_space, transport, workplace, school_university, leisure_nightlife, relationship, online, medical, other` |
| `motivation` | no | `misogyny, queerphobia, transphobia, racism, ableism, ageism, abuse_of_power, personal_conflict, none, other` |
| `time_of_day` | no | `morning, afternoon, evening, night` |
| `incident_date` | no | `YYYY-MM-DD`, not later than tomorrow |
| `description` | no | Up to 1000 characters |
| `lang` | no | `en, ru, kk` |

The source of truth for allowed values is
`supabase/migrations/20260101000000_init_reports.sql`.

### What the backend enforces (the frontend cannot change it)

- `status` is always set to `pending`
- Coordinates are randomly shifted and the original is never stored
- Only the day of creation is stored, not the exact time
- Public users cannot read pending or rejected reports, or insert, update or delete anything directly

## Planned

| Step | Frontend function | Backend |
|---|---|---|
| 6 | `getStats(filters)` | SQL function for counts by category, context, time of day |
| 8 | Moderator functions | Supabase Auth login, approve and reject reports |
