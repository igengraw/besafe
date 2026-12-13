# API contract

This file describes how the frontend talks to the server. When you change a request or response, update this file first, then the code on both sides.

## Summary

| Frontend function | What it calls | Access |
|---|---|---|
| `getApprovedReports()` | reads `reports` | everyone |
| `createReport(report, captchaToken)` | `submit-report` | everyone, with a captcha |
| `getStats({ from, to })` | RPC `get_stats` | everyone |
| `askBeSafe(message, language, history)` | `ai-assistant` | everyone |
| `improveReportDescription(description, language)` | `ai-assistant`, `report_assist` mode | everyone |
| `getPendingReports()` | reads `reports` | moderator |
| `moderateReport(id, action, reason)` | RPC `moderate_report` | moderator |
| `getModerationHistory()` | reads the last 50 rows of `moderation_log` | moderator |
| `updateReportDescription(id, description)` | RPC `edit_report_description` | moderator |
| `maskPersonalData(reportId)` | `ai-moderator-copilot`, `mask` | moderator |
| `analyzeReport(reportId)` | `ai-moderator-copilot`, `analyze` | moderator |
| `askModeratorCopilot(question, language)` | `ai-moderator-copilot`, `insights` | moderator |
| `getModeratorRole()` | reads `moderators` | signed-in user |
| `activateModerator(code)` | `redeem-moderator-invite` | signed-in user |
| `createModeratorInvite()` | `create-moderator-invite` | administrator |

Functions are available at `https://PROJECT.supabase.co/functions/v1/NAME`. They all accept `POST` with JSON and answer other methods with `405`. On an error, the response has an `error` field with a message in English.

## Reading approved reports

`getApprovedReports()` requests `id, lat, lng, category, who, context, time_of_day, incident_date`, newest first. The site does not request the description.

## `submit-report`

```json
{
  "report": {
    "lat": 43.238,
    "lng": 76.945,
    "category": "harassment",
    "who": "unknown",
    "time_of_day": "evening",
    "incident_date": "2026-12-10",
    "description": "Text up to 1000 characters",
    "lang": "ru"
  },
  "captchaToken": "Turnstile token"
}
```

`lat`, `lng`, `category` and `captchaToken` are required. Response: `{ "ok": true }`.

### Allowed values

| Field | Values |
|---|---|
| `category` | `harassment, stalking, threat, physical, emotional, drink_spiking, sexual_violence, unsafe, other` |
| `who` | `known, unknown` |
| `context` | `home, public_space, transport, workplace, school_university, leisure_nightlife, relationship, online, medical, other` |
| `motivation` | `misogyny, queerphobia, transphobia, racism, ableism, ageism, abuse_of_power, personal_conflict, none, other` |
| `time_of_day` | `morning, afternoon, evening, night` |
| `lang` | `en, ru, kk` |
| `incident_date` | `YYYY-MM-DD` |

The report form shows the code `unsafe` as "Online".

| Code | Reason |
|---|---|
| `400` | Invalid JSON, missing captcha or an invalid field |
| `403` | Captcha failed |
| `500` | The report could not be saved, or the function is not configured |

## `get_stats`

Input: `p_from` and `p_to` as `YYYY-MM-DD` or `null`.

```json
{
  "total": 12,
  "first_date": "2026-10-23",
  "last_date": "2026-11-20",
  "recent": { "last_7_days": 3, "last_30_days": 12 },
  "by_category": [{ "code": "harassment", "count": 4 }],
  "by_context": [],
  "by_time_of_day": [],
  "by_who": []
}
```

The frontend function `getStats` adds a `source` field: `rpc` or `client`. The second means the database function is missing and the numbers were counted in the browser.

## `ai-assistant`

**Chat**

```json
{
  "message": "I am scared to go home",
  "language": "en",
  "history": [
    { "role": "user", "content": "A man followed me" },
    { "role": "assistant", "content": "..." }
  ]
}
```

Response: `{ "ok": true, "reply": "..." }`.

- `message`: 1–2000 characters.
- `language`: `en`, `ru` or `kk`; any other value becomes `en`.
- `history`: optional. The server keeps the last 10 messages with the roles `user` and `assistant`, drops everything else and cuts each one to 2000 characters.

**Description help:** `{ "mode": "report_assist", "message": "...", "language": "en" }`. Response: `{ "ok": true, "suggestion": "..." }`. History is not used in this mode.

| Code | Reason |
|---|---|
| `400` | The message is empty or too long |
| `503` | The model is unavailable or not configured, or the request is malformed |

## `ai-moderator-copilot`

Requires the `Authorization: Bearer TOKEN` header. The function itself checks the session and that the user is in `moderators`.

**Report analysis:** `{ "action": "analyze", "reportId": "UUID" }`, for `pending` reports only.

```json
{
  "ok": true,
  "analysisId": "UUID",
  "analysis": {
    "summary": "...",
    "privacy_flags": [],
    "review_flags": [],
    "suggested_next_step": "...",
    "related_report_ids": []
  }
}
```

`related_report_ids` is currently always empty. The analysis is in English.

**Hiding personal data:** `{ "action": "mask", "reportId": "UUID" }`, for `pending` reports only. Nothing is saved: use `edit_report_description` to save the text.

```json
{ "ok": true, "masked": "█████ was waiting for me", "changed": true, "aiUsed": true }
```

`aiUsed: false` means the AI did not respond and only contacts and addresses were hidden.

**Question about the data:** `{ "action": "insights", "question": "...", "language": "en" }`, with a question of up to 600 characters. Response: `{ "ok": true, "answer": "Markdown text" }`.

| Code | Reason |
|---|---|
| `400` | Invalid ID, question or action |
| `401` / `403` | Not signed in / not a moderator |
| `404` | Report not found |
| `409` | A decision on the report was already made |
| `503` | The AI or the database is unavailable |

## `create-moderator-invite`

Body: `{}`. Requires an administrator's session.

```json
{ "ok": true, "invitationCode": "BESAFE-...", "expiresAt": "2026-12-14T10:00:00.000Z", "expiresInHours": 24 }
```

The code is returned only once. Errors: `401`, `403` (not an administrator), `500`.

## `redeem-moderator-invite`

Body: `{ "invitationCode": "BESAFE-..." }`, requires a session. Response: `{ "ok": true, "role": "moderator" }`.

Errors: `400` (the code is invalid, expired or used, or the person is already a moderator), `401`, `500`.
