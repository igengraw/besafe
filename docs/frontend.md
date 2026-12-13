# Frontend

The code is in `frontend/src`. It is React without TypeScript and without state or routing libraries.

## Commands

| Command (from `frontend/`) | What it does |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Builds into `dist` |
| `npm run preview` | Previews the built version |
| `npm run lint` | Runs Oxlint |

## Pages

The address is the part after `#`. `router.js` parses it and `App.jsx` picks the page. An unknown address opens the home page.

| Address | File in `pages/` | Content |
|---|---|---|
| `#/` | `HomePage.jsx` | Home page with key numbers |
| `#/map` | `MapPage.jsx` | Map with filters |
| `#/report` | `ReportPage.jsx` | Report form. `?area=medeu` preselects a district |
| `#/stats` | `StatsPage.jsx` | Statistics |
| `#/help` | `HelpPage.jsx` | Help, questions and the Quick exit button |
| `#/get-help` | `GetHelpPage.jsx` | Where to turn for support |
| `#/danger` | `DangerPage.jsx` | Emergency numbers, without the header or chat |
| `#/how-it-works`, `#/privacy`, `#/about` | `HowItWorksPage.jsx`, `PrivacyPage.jsx`, `AboutPage.jsx` | Information pages |
| `#/moderator/login` | `ModeratorLogin.jsx` | Sign-in and code activation |
| `#/moderator/register` | `ModeratorRegister.jsx` | Registration |
| `#/moderator/dashboard` | `ModeratorDashboard.jsx` | Moderator workspace |

Moderator pages do not have the usual header, footer or public chat.

**To add a page:** create a file in `pages/`, add a `case` in `App.jsx`, a link in `Header.jsx` or `Footer.jsx`, and the translations.

## Talking to the server

Components do not call Supabase directly. They use these modules:

| Module | Functions |
|---|---|
| `api/reports.js` | `getApprovedReports`, `createReport` |
| `api/stats.js` | `getStats` |
| `api/moderation.js` | `getPendingReports`, `moderateReport`, `getModerationHistory` |
| `api/auth.js` | registration, sign-in, sign-out, role, invitations |
| `ai/aiApi.js` | `askBeSafe`, `improveReportDescription`, `analyzeReport`, `askModeratorCopilot` |

See the [API contract](api-contract.md) for details of each call.

## Report form

`ReportPage.jsx` takes the user through five steps:

| Step | Required | What is saved |
|---|---|---|
| Area | yes | A point on the map and the nearest district. Without a point, the district centre is used |
| Incident | yes | `category` |
| Time | yes | `time_of_day` and an approximate date |
| Person | "Prefer not to say" is preselected | `who`: `known`, `unknown` or empty |
| Details and captcha | description no, captcha yes | `description`, up to 1000 characters |

Good to know:
- "This week" is saved as 3 days ago and "Earlier" as 14 days ago, so dates in the statistics are approximate.
- The draft is kept in `localStorage` under `besafe:report-draft`. Its coordinates are rounded to two decimals (about a kilometre). The description is deliberately not saved. The draft is deleted after the report is sent.
- If the text seems to contain a phone number, the form warns the user and offers to remove it.
- A captcha token works only once, so the captcha restarts after an error.

## Map

Shared settings (centre, tiles, colours) are in `mapConfig.js`.

- Visitors can switch between a grey map (default) and a dark one, on the map page and in the report form. The choice is kept in `localStorage` under `besafe:map-theme` (`useMapTheme.js`).
- All approved reports are loaded, and filtering happens in the browser. The default is 6 months with the heatmap on.
- The "heatmap" is made of translucent circles. It does not calculate density.
- The district is chosen by the **nearest centre** in `data/districts.js`, not by real boundaries. Near a boundary, the district may be wrong.
- Popup text is inserted as HTML. At the moment it contains only codes and dates. If you add free text, you must escape it.

## Languages and accessibility

`components/LanguageAccessibility.jsx` handles all of this. Settings are kept in `localStorage` under `besafe-accessibility-v1`: language, text size, contrast, reduced motion and a dyslexia-friendly font.

Translation works in an unusual way: the interface is written in English, and the component finds the finished text on the page and replaces it using the `RU` and `KK` dictionaries. This means:

- **a dictionary key must match the English text exactly**, otherwise the text stays in English;
- if you change an English phrase, change the key in both dictionaries;
- a phrase that React assembles from several parts has to be translated part by part;
- to stop a block being translated, give it the `data-no-translate` attribute.

Other translations are kept separately:

| Where | What |
|---|---|
| `labels.js` | Names of categories and other codes |
| `COPY` in the `ai/` files | Chat and AI panels |
| `COPY`, `VALUE_NAMES`, `CATEGORY_NAMES` in `ModeratorDashboard.jsx` | Moderator dashboard |

Changing the language fires the `besafe-language-change` event. The chat and the form listen to it.

## Styles

All styles are in `styles.css` (about 4,100 lines), except for the chat, which uses `ai/ai.css`. `styles.css` has **two `:root` blocks**: the old palette at the top and the new one further down. The lower one takes effect. Moderator dashboard classes start with `mw-`, AI classes with `besafe-`.

`scripts/Set-BeSafePalette.ps1` changes only the **first** `:root` block, which is the old palette. To change the current colours, edit the lower block by hand.

## Adding a category

1. Write a migration that extends the constraint on `reports.category`.
2. Update `CATEGORIES` in `submit-report/index.ts` and deploy the function.
3. Update `CATEGORY_OPTIONS` in `options.js`.
4. Update `labels.js`, `CATEGORY_NAMES` in `ModeratorDashboard.jsx` and the translation dictionaries.
5. Update the table of values in the [API contract](api-contract.md).

If you skip step 1 or 2, the server will not accept the report.

## Unused files

These files are not connected to anything and remain from early versions: `ReportForm.jsx`, `PickerMap.jsx`, `MapView.jsx`, `StatsSummary.jsx`, `BarList.jsx`, `StatsPage.jsx` and `supabaseClient.js` directly in `src/`, `ai/ModeratorCopilot.jsx`, and `hero.png`, `react.svg` and `vite.svg` in `assets/`. Do not confuse `src/StatsPage.jsx` with the working `src/pages/StatsPage.jsx`.
