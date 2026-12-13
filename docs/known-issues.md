# Known issues

Found while reading the code on 13 December 2026. When you fix an issue, remove it from this list.

## Fix first

| Issue | Consequence | What to do |
|---|---|---|
| The form promises a "100–300 metres" shift inside the district and says the point can "never" be traced | The database shifts by 200–300 m, and the point can land in a neighbouring district. The promise is inaccurate | Correct the text in `ReportPage.jsx` and the translations |
| The chat sometimes gives odd or inaccurate advice | In a live test it told a scared user to keep the door open for half an hour | Try a stronger model through `GROQ_MODEL` and retest difficult messages |
| The chat stops answering under load | In a test, the fifth request in a row and the ones after it failed, probably because of the Groq per-minute limit | Check the limits in Groq and raise them if needed |
| The chat has no rate limit | Anyone can use up the Groq quota | Add a limit or a captcha |

## Bugs

| Where | What happens |
|---|---|
| `ModeratorDashboard.jsx` | If you open the dashboard without signing in, loading never finishes: the session error leaves the state at `checking` |
| `MapPage.jsx` | If reports fail to load, the map is empty and no error is shown |
| `ReportPage.jsx` | With "Report in this area", the point from an old draft is kept. The old location's coordinates are sent even though the new district is shown |
| `ReportPage.jsx`, `stats.js`, `MapPage.jsx` | Dates are calculated in UTC. In Almaty, between 00:00 and 05:00, "today" becomes yesterday |
| `ReportPage.jsx` | The language is always saved as `en` |
| `ReportPage.jsx` | The form does not ask about context, so new reports do not appear in the "By context" chart |
| `ai-moderator-copilot` | The description is not sent to the AI, so `privacy_flags` do not reflect the text. The answer is always in English |
| `ModeratorDashboard.jsx` | "Approved" and "Rejected" are counted from the last 50 log entries, including text edits, not from all time |
| `Header.jsx` | Quick exit is only on the Help page and replaces a single history entry: the Back button may return to the site |

## Not in the project

- team management in the interface, apart from invitations;
- undoing a decision or editing a report after it;
- a verified list of support organisations: the success page promises "helplines, centres and legal aid", but `#/get-help` has only 112, 102 and general advice;
- automated tests, apart from those in `functions/_shared`, and CI;
- a retention period for reports and AI analyses;
- real district boundaries.

## Repository housekeeping

- There are [unused components](frontend.md#unused-files) and two `:root` blocks in the styles.
- The root contains an old `api-contract.md`, a stray file `qwe` and `structure-report.txt`. The last one contains a computer name and user name; the script itself asks not to commit it.
- `check-structure.ps1` looks for `config.toml`, but the project has `config.jsonc`.
- The root `package.json` repeats the frontend's dependencies.
