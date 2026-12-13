# Architecture

## Overview

```mermaid
flowchart LR
  subgraph B[Browser]
    UI[React app]
  end
  subgraph S[Supabase]
    Auth[Auth]
    EF[Edge Functions]
    DB[(PostgreSQL + RLS)]
  end
  CF[Cloudflare Turnstile]
  G[Groq]
  T[Map tiles: CARTO or Esri]

  UI -->|reads and RPC| DB
  UI -->|moderator sign-in| Auth
  UI -->|function calls| EF
  EF --> DB
  EF -->|captcha check| CF
  EF -->|model request| G
  UI -->|captcha widget| CF
  UI -->|tiles| T
```

The project has no server of its own. The frontend is a set of static files, and everything on the server side runs in Supabase.

## Technology

| Part | Technology |
|---|---|
| Interface | React 19, JavaScript, Vite 8 |
| Map | Leaflet with CARTO or Esri tiles |
| Markdown in AI answers | react-markdown, remark-gfm |
| Database, sign-in, functions | Supabase (PostgreSQL 17, Auth, Edge Functions on Deno 2) |
| Captcha | Cloudflare Turnstile |
| AI model | Groq, `openai/gpt-oss-20b` by default |
| Linter | Oxlint |

## Repository structure

```
besafe/
  frontend/                    interface
    src/
      App.jsx                  picks the page for the address
      router.js                routing through #
      api/                     requests to the database and functions
      ai/                      chat, writing help, moderator AI panels
      pages/                   pages
      components/              header, footer, location picker, languages
      data/districts.js        Almaty districts
      options.js               answer options in the form
      labels.js                names of codes in three languages
      mapConfig.js             map appearance
      styles.css               all styles
  supabase/
    config.jsonc               local Supabase settings
    migrations/                SQL migrations
    functions/
      _shared/redact.ts        hides contacts and addresses, with tests
      _shared/mask.ts          replaces personal data with █████, with tests
      submit-report/           accepts reports
      ai-assistant/            public AI
      ai-moderator-copilot/    AI for moderators
      create-moderator-invite/ creates an invitation
      redeem-moderator-invite/ activates an invitation
  docs/                        documentation
  scripts/                     palette change
  check-structure.ps1          project structure check
```

## What happens to a report

```mermaid
sequenceDiagram
  actor P as User
  participant W as Site
  participant F as submit-report
  participant C as Turnstile
  participant D as Database
  actor M as Moderator

  P->>W: completes five steps and the captcha
  W->>F: report data and captcha token
  F->>C: check the token
  C-->>F: token is valid
  F->>F: validate the fields
  F->>D: save
  D->>D: trigger: pending, point shifted by 200–300 m
  M->>D: moderate_report: approve or reject
  D->>D: new status and log entry
  Note over W,D: an approved report appears on the map and in statistics
```

The status changes only once: `pending → approved` or `pending → rejected`. A decision cannot be undone in the interface.

## How someone becomes a moderator

1. An administrator creates an invitation under "Team & access".
2. `create-moderator-invite` generates a random code and stores only its SHA-256 hash. The code is shown once and is valid for 24 hours.
3. The new moderator registers and enters the code.
4. `redeem-moderator-invite` checks the session and the hash. The database then marks the invitation as used and adds the person to `moderators` in a single transaction.

## Key decisions

- **The database enforces the rules, not the interface.** Even if someone bypasses the site, RLS hides data they should not see, and direct inserts of reports are closed.
- **Only an Edge Function saves reports.** This is why the captcha cannot be skipped.
- **The point is shifted in the database.** The original coordinates are never written to the table.
- **AI only advises.** The AI functions cannot approve, reject or delete a report.
- **Chat history is not saved.** It lives in the memory of the open tab.
- **Routes use `#`.** The site can run on any static hosting without redirect rules.
