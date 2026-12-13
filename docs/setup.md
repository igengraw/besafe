# Setup and deployment

## Requirements

- Node.js 20.19 or later in the 20 series, or 22.12 and later;
- accounts with [Supabase](https://supabase.com), [Cloudflare Turnstile](https://www.cloudflare.com/products/turnstile/) and [Groq](https://console.groq.com);
- Docker, only if you want to run Supabase locally.

## Quick start with an existing Supabase project

This is the easiest route if the team's database and functions are already running.

```bash
cd frontend
npm install
```

Copy `frontend/.env.example` to `frontend/.env.local` and fill in the values:

| Variable | Required | Where to get it |
|---|---|---|
| `VITE_SUPABASE_URL` | yes | Supabase API settings |
| `VITE_SUPABASE_ANON_KEY` | yes | Same place: the publishable key (or the older anon key) |
| `VITE_TURNSTILE_SITE_KEY` | yes, to send reports | Cloudflare Turnstile, Site key |
| `VITE_CARTO_KEY` | no | CARTO. Without a key, Esri maps are used |

```bash
npm run dev
```

Open the address shown in the terminal, usually <http://localhost:5173>. Restart the command after changing `.env.local`.

> Anything starting with `VITE_` ends up in the site's code and is visible to everyone. Never put secret keys here.

## Deploying from scratch

### 1. Database

Apply the files in `supabase/migrations/` in name order using the SQL Editor:

1. `20260101000000_init_reports.sql`: base schema, new databases only;
2. `20260101000001_stats.sql`: statistics;
3. `20260103000000_captcha_close_insert.sql`: closes direct inserts;
4. `20261203000000_moderator_workflow.sql`: moderators;
5. `20261214000000_ai_foundation.sql`: AI analysis results;
6. `20261215000000_protect_descriptions.sql`: hides descriptions from the public;
7. `20261216000000_edit_descriptions.sql`: lets moderators edit descriptions.

If you are updating a live site, apply the third file **after** deploying `submit-report`. Otherwise sending reports will break for a while.

### 2. Function secrets

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase secrets set TURNSTILE_SECRET_KEY=... GROQ_API_KEY=... AI_ALLOWED_ORIGIN=https://your-site
```

| Secret | Used by | Purpose |
|---|---|---|
| `TURNSTILE_SECRET_KEY` | `submit-report` | Captcha check |
| `GROQ_API_KEY` | both AI functions | Access to the model |
| `GROQ_MODEL` | both AI functions, optional | `openai/gpt-oss-20b` by default |
| `AI_ALLOWED_ORIGIN` | both AI functions | A single site address. Without it, requests from any site are allowed |

You do not need to set the `SUPABASE_*` variables: Supabase adds them itself and [does not allow secrets with that prefix](https://supabase.com/docs/guides/functions/secrets).

### 3. Functions

```bash
npx supabase functions deploy submit-report
npx supabase functions deploy ai-assistant
npx supabase functions deploy ai-moderator-copilot
npx supabase functions deploy create-moderator-invite
npx supabase functions deploy redeem-moderator-invite
```

Files in `_shared` are uploaded together with the function that uses them.

### 4. Moderator sign-in

In the Supabase Auth settings, set Site URL to the site's address and add it to the allowed redirect URLs. Otherwise the link in the confirmation email will lead to the wrong place.

### 5. First administrator

The first administrator cannot be created through the site. Register at `#/moderator/register` without a code, confirm the email address, then run this in the SQL Editor:

```sql
insert into public.moderators (user_id, role)
select id, 'admin' from auth.users where email = 'admin@example.com'
on conflict (user_id) do update set role = 'admin';
```

The administrator invites all other moderators from the dashboard.

### 6. Site

```bash
cd frontend
npm ci
npm run build
```

Upload the contents of `frontend/dist` to any static hosting. The `VITE_*` variables must be set **at build time**. Add the site's domain to the Turnstile widget settings. The repository does not specify a hosting provider.

## Running functions locally

1. Copy `supabase/functions/.env.example` to `supabase/functions/.env` and enter the keys.
2. Run `npx supabase start`, then:

```bash
npx supabase functions serve --env-file supabase/functions/.env
```

3. In `frontend/.env.local`, enter the local address and key printed by the `start` command.

For development, Cloudflare provides test keys that always pass: site key `1x00000000000000000000AA`, secret key `1x0000000000000000000000000000000AA`. Use them only as a pair, and never on the live site.

## Checks before publishing

```bash
cd frontend && npm run lint && npm run build && cd ..
node --test "supabase/functions/_shared/*.test.ts"
```

The TypeScript tests need Node.js 22.18 or later. The project has no other automated tests, so check these by hand:

- [ ] a report can be sent and appears in the moderator queue;
- [ ] it is not on the map before approval and is there afterwards;
- [ ] a report cannot be rejected without a reason;
- [ ] an ordinary account without an invitation cannot see the dashboard;
- [ ] the chat answers in all three languages and remembers the previous message;
- [ ] when told about danger, the chat gives 112 or 102 first;
- [ ] the site works well on a phone.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| `Could not find a matching package` from `deno check` | The npm packages for Deno are not installed. This does not affect deployment |
| The captcha does not appear | `VITE_TURNSTILE_SITE_KEY` is missing, or the domain is not added in Turnstile |
| `Captcha verification failed` | The site key and secret key belong to different widgets, or the token was already used |
| The chat says it could not respond | `GROQ_API_KEY` is missing, the model name is wrong, or the Groq limit is used up. Check the `ai-assistant` logs |
| CORS error in the chat | `AI_ALLOWED_ORIGIN` does not match the site's address, including `https://` |
| Statistics are "calculated in the browser" | The `stats` migration has not been applied |
| The map is empty with no error | Reports failed to load: the site [does not show this error](known-issues.md). Check the browser console |
| The moderator dashboard never finishes loading | You are not signed in. Open `#/moderator/login` |
