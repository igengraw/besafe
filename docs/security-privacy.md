# Security and privacy

BeSafe reports concern violence and harassment. A leak could harm someone, so be careful when changing anything described here.

## What data is stored

| Data | Where | Who sees it |
|---|---|---|
| Report: codes, date, shifted point | database | moderators; everyone after approval |
| Description | database | moderators only ([access rights](database.md#who-can-do-what)) |
| Exact location | not stored | the function receives the chosen point, the database saves the shifted one |
| Moderators' email addresses and passwords | Supabase Auth | passwords are stored as hashes |
| Decisions and reasons | database | all moderators |
| Chat conversation | tab memory | the user; Groq processes the text |
| Report draft, without the description | browser `localStorage` | **anyone who uses the same device** |

Names, accounts and IP addresses are not saved in the reports table.

## What external services receive

Even though the project does not store IP addresses, the services the browser connects to can see them:

| Service | When | What it receives |
|---|---|---|
| Supabase | always | Requests and technical logs |
| Cloudflare Turnstile | last step of the form | Browser data for the captcha check |
| CARTO or Esri | the map is open | Which part of the map is being viewed |
| Google Fonts | any page | Font requests |
| Groq | AI is used | Text after contacts and addresses are hidden, but not the user's IP: the request comes from the server. When a moderator hides personal data with AI, Groq receives the report's description, **including names** |

So "No IP logging" on the site is true of the project's database, but not of the whole infrastructure. Do not promise complete anonymity.

## How the project is protected

| Threat | Protection |
|---|---|
| Report spam | Turnstile checked on the server, direct inserts closed |
| Publication without review | The trigger always sets `pending` |
| Identifying a place from the point | A random shift of 200–300 metres in the database |
| Reading unreviewed reports | RLS |
| Forged decisions | `moderate_report` checks the role itself |
| Stolen invitations | A random 32-byte code, only a hash in the database, 24 hours, single use |
| Changing the role in the browser | The role is always read from the database for the current session |
| Dangerous HTML in AI answers | `react-markdown` does not render raw HTML |
| Attempts to override the chat rules | Instructions in the prompt. This lowers the risk but is not a guarantee |

A shift of 200–300 metres hides a location poorly where there are few buildings. Moderators should consider this together with the description and time.

## Keys

| Key | Allowed in the frontend |
|---|---|
| Supabase URL, publishable / anon key | yes |
| Turnstile site key | yes |
| CARTO map key | yes, but restrict it to your domain if the service allows |
| Supabase secret / service role key | **no** |
| `TURNSTILE_SECRET_KEY`, `GROQ_API_KEY` | **no** |

`.env` and `.env.local` files are excluded from Git. If a secret ends up in Git or in a message, revoke it immediately and create a new one: deleting the file is not enough.

## If there is a leak

1. Revoke the affected keys in Supabase, Groq or Cloudflare.
2. If a moderator's account was involved, delete its row from `moderators` and end its sessions.
3. If a report with personal data was published, set its status back to `pending` ([query](database.md#useful-queries)).
4. Check `moderation_log` and the function logs.
5. Write down what happened and tell the team.

## Rules for developers

- Do not log the text of reports or conversations.
- Do not add analytics or advertising without discussing it first.
- Do not add descriptions to the map or to public requests.
- Use only fictional stories for testing.
