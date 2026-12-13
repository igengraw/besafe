# Database

PostgreSQL in Supabase, schema `public`. Changes are described in `supabase/migrations/`.

```mermaid
erDiagram
  reports ||--o{ moderation_log : "decisions"
  reports ||--o{ ai_report_analyses : "AI analysis"
  auth_users ||--o| moderators : "role"
  auth_users ||--o{ moderation_log : "decided by"
  auth_users ||--o{ moderator_invites : "created, used"
  auth_users ||--o{ ai_report_analyses : "requested by"
```

## Migrations

| File | What it does | Live database on 13 December 2026 |
|---|---|---|
| `20260101000000_init_reports.sql` | `reports` table, privacy trigger, public read policy | exists, do not run |
| `20260101000001_stats.sql` | `get_stats` function | applied |
| `20260103000000_captcha_close_insert.sql` | closes direct inserts | applied |
| `20261203000000_moderator_workflow.sql` | moderators, log, invitations | applied |
| `20261214000000_ai_foundation.sql` | AI analyses | applied |
| `20261215000000_protect_descriptions.sql` | hides descriptions from the public | applied |
| `20261216000000_edit_descriptions.sql` | lets moderators edit descriptions | applied |

The original base migration was never committed to Git. The current file was rebuilt from the structure of the live database. It is for new databases only and stops with an error if `reports` already exists.

There is no `seed.sql` with test data. Use only fictional reports for testing.

To read the structure of the live database without changing anything:

```bash
npx supabase db query --remote --read-only "select column_name, data_type from information_schema.columns where table_name = 'reports'"
```

## Tables

### `reports`

| Column | Content |
|---|---|
| `id` | UUID |
| `lat`, `lng` | Coordinates after the shift |
| `category` | Incident type, required |
| `who`, `context`, `motivation`, `time_of_day` | Optional codes |
| `incident_date` | Date of the incident |
| `description` | Text, up to 1000 characters |
| `lang` | Language of the report |
| `status` | `pending`, `approved` or `rejected` |
| `created_day` | Day of creation, without the time |

The allowed codes are listed in the [API contract](api-contract.md#allowed-values).

### `moderators`

| Column | Content |
|---|---|
| `user_id` | Reference to `auth.users`, primary key |
| `role` | `admin` or `moderator` |
| `created_at` | When the person was added |

### `moderation_log`

`report_id`, `moderator_id`, `action` (`approved`, `rejected` or `edited`), `reason`, `created_at`. While a log entry exists, the related report and moderator account cannot be deleted.

### `moderator_invites`

`code_hash` (SHA-256; the code itself is not stored), `created_by`, `expires_at`, `used_at`, `used_by`. Only the server has access.

### `ai_report_analyses`

`report_id`, `moderator_id`, `model_version`, `summary`, `privacy_flags`, `review_flags`, `suggested_next_step`, `created_at`. Each run adds a new row. Rows are deleted together with the report.

## Who can do what

| | Visitor | Signed in, not a moderator | Moderator | Server (service role) |
|---|---|---|---|---|
| `reports`: approved | read, without the description* | —* | read | everything |
| `reports`: the rest | — | — | read | everything |
| `reports`: write | — | — | status only, through `moderate_report` | inserts, through `submit-report` |
| `moderators` | — | — | own row only | everything |
| `moderation_log` | — | — | read all entries | everything |
| `moderator_invites` | — | — | — | everything |
| `ai_report_analyses` | — | — | read | everything |

\* Set by `20261215000000_protect_descriptions.sql`. Without this migration, anyone can read the descriptions of approved reports through the API.

Visitors get only the columns that the map and statistics need; `description`, `motivation`, `lang` and `created_day` are closed. A signed-in account without moderator access sees no reports, so the map and statistics are empty for it until it signs out. This is deliberate: anyone can register, and moderators share the same database role.

If the site needs a new column of `reports`, add it to the `grant select (...)` for `anon` in a new migration.

## Functions

### `prepare_report()`: privacy trigger

Runs when the site or server saves a report:
- sets `status = 'pending'`, whatever the client sent;
- sets `created_day` to the current day;
- shifts the point by a random 200–300 metres in a random direction.

These rules do not apply to rows added through the SQL Editor.

### `get_stats(p_from, p_to)`

Returns JSON with counts of approved reports. The date limits are inclusive, and `null` means no limit. The `recent` block always covers all dates. Anyone can call it.

### `moderate_report(p_report_id, p_action, p_reason)`

The only way for a moderator to change a status. It checks that the caller is a moderator, locks the row against simultaneous decisions, then changes the status and writes to the log in a single transaction.

| Error | Code |
|---|---|
| Not signed in | `28000` |
| Not a moderator | `42501` |
| Missing ID, invalid action, no rejection reason, or a reason over 1000 characters | `22023` |
| Report not found | `P0002` |
| A decision was already made | `55000` |

### `edit_report_description(p_report_id, p_description)`

Replaces the description of a `pending` report. Only moderators can call it, and the limit is 1000 characters. The log records that an edit was made (`edited`), but **the previous text is not kept anywhere**: otherwise the removed personal data would stay in the database. The error codes are the same as for `moderate_report`.

### `redeem_moderator_invite(p_code_hash, p_user_id)`

Activates an invitation. Only the server can call it, from `redeem-moderator-invite`. A code cannot be used twice, even with simultaneous requests.

## Useful queries

```sql
-- List the team
select u.email, m.role, m.created_at
from public.moderators m join auth.users u on u.id = m.user_id;

-- Remove a moderator's access (their decision log is kept)
delete from public.moderators
where user_id = (select id from auth.users where email = 'name@example.com');

-- Return a report to the queue after a wrong decision
update public.reports set status = 'pending' where id = 'UUID';
```

## Rules for changes

- Do not edit a migration that has already been applied. Create a new one: `YYYYMMDDhhmmss_description.sql`.
- For every new table, enable RLS and revoke unnecessary privileges straight away.
- For `security definer` functions, set `set search_path = ''`.
