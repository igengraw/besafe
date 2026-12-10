# BeSafe visual redesign notes

This update is based on the original `backup/besafe-before-palette` project structure.

## What changed
- Replaced the muted palette with a unified warm Sunset system (warm ivory, coral, peach and deep plum accents).
- Updated typography to DM Sans / Manrope, increased page and control typography, and tightened overview copy presentation.
- Restyled the header, navigation, buttons, cards, report wizard, map panels, statistics, moderator surfaces, footer and emergency page.
- Added a working EN / RU / KK language selector with a translation layer for the common interface, report flow, map, statistics, help, privacy and moderator interface strings.
- Added an accessibility panel with text scaling, high contrast, reduced motion and a more readable font option. Preferences persist in local storage.
- Added a keyboard skip link, visible focus styles, semantic main target, and reduced-motion support.

## Preserved
The existing route structure, report submission code, map components and map configuration, Supabase client/API calls, moderator authentication and moderation API, database migrations, and backend functions were not intentionally modified.

## Validation
JavaScript/JSX syntax was checked across `frontend/src` using the installed TypeScript parser. A full Vite production build and browser interaction test could not be run in this environment because npm package downloads timed out and the dependencies were not available locally. Run `npm ci` and `npm run build` in `frontend` on the user's machine before deploying.

## Notes
The language dictionaries cover the common visible interface strings. Any new copy or server-provided dynamic error text added later should be added to the dictionaries in `frontend/src/components/LanguageAccessibility.jsx` to maintain complete localization.
