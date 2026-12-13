# BeSafe Almaty documentation

BeSafe is a web platform where people can anonymously report harassment and other unsafe situations in Almaty. Moderators review the reports. Approved ones appear on a public map and in the statistics.

BeSafe does not replace the police or emergency services. In danger, call **112** or **102**.

This documentation describes the code in the `besafe-final-map` branch as of 13 December 2026. A [Russian version](ru/README.md) is also available.

## Where to start

| You want to | Read |
|---|---|
| Learn how to use the site or moderate reports | [User and moderator guide](user-guide.md) |
| Run the project or publish it | [Setup and deployment](setup.md) |
| See how the parts fit together | [Architecture](architecture.md) |
| Change the interface, map or translations | [Frontend](frontend.md) |
| Change tables or access rights | [Database](database.md) |
| Call or change a server function | [API contract](api-contract.md) |
| Change how the chatbot behaves | [AI in the project](ai-integration.md) |
| Find out what data is stored and who sees it | [Security and privacy](security-privacy.md) |
| Find out what currently works incorrectly | [Known issues](known-issues.md) |

## Features

**For all visitors**, with no registration:
- an anonymous five-step report with a location chosen on a map;
- a map of approved reports with filters by type, time of day and period;
- statistics on approved reports;
- an AI chat and AI help with writing the description;
- Russian, Kazakh and English, plus accessibility settings.

**For moderators**, by invitation:
- a queue of reports, with approval and rejection with a reason;
- a decision log and analytics;
- AI suggestions that never decide for a person.

**For administrators:** all of the above, plus creating invitations.

## Glossary

| Term | Meaning |
|---|---|
| Report | A record of an incident in the `reports` table |
| `pending` / `approved` / `rejected` | Waiting for review / approved / rejected |
| Edge Function | A Supabase server function running on Deno |
| RLS | Row Level Security: PostgreSQL rules that decide who can see which rows |
| RPC | Calling a database function from the application |
| Turnstile | Cloudflare's captcha |
| Groq | The service that runs the language model |
| Publishable key | The public Supabase key, safe to keep in the frontend |
| Service role / secret key | A secret key with full access, for the server only |
