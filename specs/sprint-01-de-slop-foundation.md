# Sprint 1 - De-slop foundation (contracts, markup, runtime hygiene)

**Status:** Complete — deployed (2026-12-25; commit `6d4fb17` pushed to `origin/main` and verified on GitHub Pages)
**Type:** De-slopification (no visual redesign)
**Depends on:** None
**Blocks:** Sprints 2-4
**Traceability:** `D-01`, `D-03`, `D-04`, `D-05`, `D-09`, `D-11`; `NFR-010`, `NFR-012`; FR-028-FR-044, FR-069; STS TC-011/TC-033 storage edges, TC-040-TC-048, TC-083, TC-085, TC-094, TC-095

## Goal
Remove the structural and runtime slop that would either mislead the redesign or get baked into it: static inline styles, a stale sync contract in `src/AGENTS.md`, the missing Conflict badge state, an unhandled service-worker message, unguarded localStorage writes, and key-order-sensitive sync comparison. Leave the current visual design in place.

## Context
- `src/index.html` contains 46 static `style=` attributes; `src/app.js` toggles visibility and selected states with direct `.style.display` / `.style.outline` / `.style.color` writes. Sprint 2 needs to restyle from classes, not fight inline styles.
- `src/AGENTS.md` documents `schedule_sync` as `{id, owner, profile_id, data, revision, updated_at}` while `syncWithCloud()` actually selects/upserts `{user_id, data, revision, updated_at}` and stores all profiles in one row's `data` (`docs/SDS.md` D-01).
- When a conflict opens, status stays `Syncing…`; the documented `Conflict` state is never set (`D-03`). `pendingConflictRemoteRow` is assigned but never read.
- `app.js` posts `{type:"SKIP_WAITING"}` to the service worker, but `src/service-worker.js` has no `message` listener (`D-04`).
- `load()` has a try/catch, but writes in `save()`, `saveExams()`, and sync flags can throw in private mode or on quota exhaustion (`D-09`).
- `isDataDifferent()` uses `JSON.stringify(a) !== JSON.stringify(b)`, so equal payloads with different object key order look different (`D-11`).
- Cache versions currently drift: `src/index.html` is `?v=10`, `src/service-worker.js` is `schedule-maker-v13` (`D-05`). The first `npm run build:bump` in this sprint aligns both.
- Live Supabase table constraints (`D-02`) and deletion/tombstone semantics (`D-10`) are not inspectable or decided here; see Out of scope.

## Requirements

### Functional
- **S1-FR-01 - Truthful sync contract (`D-01`):** Update `src/AGENTS.md` to describe the implemented `schedule_sync` contract: one row per authenticated user keyed by `user_id`; columns `{user_id, data, revision, updated_at}`; `data` is `{profiles, activeProfileId, preferences, exams}`. Remove the stale `owner` / `profile_id` table shape. Keep the status states and storage-key tables accurate, and leave a clear note that the live table's primary key/unique constraint and RLS still require verification (`D-02`).
- **S1-FR-02 - Real Conflict status (`D-03`):** When sync detects a conflict and opens the conflict modal, set both `#syncStatusBadge` and `#modalSyncStatus` to `Conflict` with a `status-conflict` class. They must not remain `Syncing…` while the modal is unresolved. After Upload local / Use cloud / Merge, transition through the existing sync statuses and finish on the real result (`Synced`, `Saved locally`, or `Offline`). Remove `pendingConflictRemoteRow` if it remains unused, or use it as the single stored unresolved conflict state. If the modal is dismissed without a choice, the status stays `Conflict` and the next sync attempt can reopen the modal. Add a neutral `.status-conflict` style for now; Sprint 2/3 restyle it.
- **S1-FR-03 - Service worker message handling (`D-04`):** Handle the existing `app.js` message `{type:"SKIP_WAITING"}` in `src/service-worker.js` with a `message` listener that calls `self.skipWaiting()`. Keep the app's registration/update flow and its single-reload guard intact. Update `docs/SDS.md` section 9.2 accordingly.
- **S1-FR-04 - Safe browser storage writes (`D-09`):** Route all localStorage mutations outside `load()` (profiles/prefs, exams, revision/pending flags, migration flags) through guarded helper(s) that catch quota/security errors. On failure: show an error toast in plain language (for example "Couldn't save changes in this browser."), do not throw uncaught exceptions, do not leave the UI claiming a successful cloud sync, and do not persist pending/revision success flags past the failed write. Do not add new localStorage keys. Reads keep the existing load fallback behavior.
- **S1-FR-05 - Canonical data equality (`D-11`):** Replace the `JSON.stringify` key-order-sensitive comparison in `isDataDifferent()` with a canonical comparison that is insensitive to object key insertion order (recursively sorted-key serialization or a deep equal). Array order remains significant. Two payloads with the same values and reordered keys must compare equal; added/removed/changed values must compare different.
- **S1-FR-06 - Static inline-style de-slop:** Remove all static `style=` attributes from `src/index.html` and from static markup strings in `src/app.js` (for example the full-width remark item), moving them to `src/styles.css` classes. Replace JS mutations of static visual styles (show/hide, selected outline, fixed colors/borders) with class toggles or shared helpers (for example an `is-hidden` class). Allowed remaining inline styles in JS: dynamic grid row/column placement and `--cbg` / `--cbor` / `--ctx` custom-property injection (plus the small palette swatch color preview). Preserve the current appearance and every existing show/hide/selection behavior. Keep all IDs/classes from the compatibility contract.
- **S1-FR-07 - Docs and test traceability:** Update `src/AGENTS.md` for any changed CSS-from-JS rule. Update `docs/SDS.md` D-01, D-03, D-04, D-09, D-11 and the affected behavior sections. Update `docs/STS.md` affected expected results (at minimum TC-045 and TC-083) and add test cases for storage-failure handling and key-order-insensitive equality (next free TC IDs). Keep `docs/SRS.md` statuses as they are except where a requirement's status text is now factually wrong.

### Non-functional
- **S1-NFR-01 - Structural constraints:** No new npm dependencies or runtime libraries; no new localStorage keys; no new global variables; keep the 13 section headers in `src/app.js` in order; use `escapeHtml()` for any new dynamic HTML interpolation. No visual redesign in this sprint beyond the new Conflict badge state.
- **S1-NFR-02 - Verification:** `npm run check` passes, `npm run build:bump` succeeds, and the built root app is smoke-tested at 375px and 1440px with no console errors.

### Business
- **S1-BR-01 - No silent data loss or false sync claims:** A failed local save must surface to the user instead of silently breaking rendering. Conflict choices remain user-driven, and no sync path may overwrite either copy without a choice.

## Acceptance criteria
- [x] `rg -n "style=" src/index.html` returns zero matches; no static `style=` attributes are added in `src/app.js` markup strings. Remaining JS inline styling is limited to grid placement, course-color custom properties, and the palette swatch color preview.
- [x] Tab/modal/panel visibility, auth views, conflict options, custom-color panel, delete buttons, exam empty/list/banner states, swatch selection, and toast states all still work. Regression check covers the affected STS cases; the built app renders at 375px and 1440px.
- [x] `src/AGENTS.md` and `docs/SDS.md` no longer claim `schedule_sync` uses `{id, owner, profile_id}`; they describe the `user_id` single-row payload and leave `D-02` clearly open.
- [x] Conflict flow (browser + Supabase or a controlled mock): newer differing cloud revision opens the modal while both badges read `Conflict` with `.status-conflict`; choosing Upload local / Use cloud / Merge closes the modal and ends on the real resulting status; badges never stay `Syncing…` while the conflict is open. TC-045 expected result is updated and passes.
- [x] Service worker test TC-083 passes: the SW handles `SKIP_WAITING`, the update activates without console message errors, and there is no reload loop on first visit or update.
- [x] Storage-failure test: overriding `localStorage.setItem` to throw (or blocked storage) shows the error toast, throws no uncaught exception, and leaves the app usable; pending/revision success flags are not updated as if the write succeeded.
- [x] Canonical equality check: two payloads differing only in object key insertion order compare equal; changed values compare different. Record the check command/result (temporary harness or browser console; no test runner added).
- [x] `npm run build:bump` produces matching new version values in root `index.html` (`styles.min.css?v=N`, `app.min.js?v=N`) and root `service-worker.js` (`schedule-maker-vN`); generated artifacts are refreshed together (expected first bump: v14).
- [x] `npm run check` passes; `npm run build:bump` succeeds; docs/roadmap updated; Sprint 1 marked complete in `specs/remodel-sprint-plan.md`.

## Files likely involved
- `src/index.html` - remove static inline styles (attributes only; behavior unchanged)
- `src/styles.css` - classes replacing removed inline styles; neutral `.status-conflict`; no full restyle yet
- `src/app.js` - visibility/style helpers, conflict status, guarded storage writes, canonical equality, remove unused conflict state
- `src/service-worker.js` - `message` listener for `SKIP_WAITING`
- `src/AGENTS.md` - sync schema truth and CSS-from-JS rule
- `docs/SDS.md`, `docs/STS.md`, `specs/remodel-sprint-plan.md`
- Generated root artifacts via `npm run build:bump`: `index.html`, `styles.min.css`, `app.min.js`, `service-worker.js`

## Out of scope
- Visual redesign, token layer, typography/spacing, `!important` / reduced-motion CSS restructure (Sprint 2).
- Exam Tracker and modal visual redesign (Sprints 2-3).
- Focus trap/focus restore, keyboard rescheduling decision, copy/README pass, version release metadata, final QA release (Sprint 4).
- Verifying or migrating the live Supabase table PK/unique constraint/RLS (`D-02`); tombstones/deletion propagation (`D-10`); automated test runner/CI (`D-06`); PWA manifest/icon changes.
- New dependencies, framework, storage migration, or app.js module refactor.

## Verification evidence (2026-12-25)
- `npm run check` passed; `npm run build` succeeded; source and root artifacts aligned at **v14** (`styles.min.css?v=14`, `app.min.js?v=14`, `schedule-maker-v14`) after `npm run build:bump` persisted bumped values to both `src/` and root.
- `rg -n "style=" src/index.html` returned zero matches; remaining JS inline styles are limited to grid placement, `classStyle()` `--cbg/--cbor/--ctx` custom properties, and the palette swatch preview.
- Browser smoke/regression in Chromium at 1440/768/375px plus a future-dated exam banner probe (`.next-exam-banner` visible `display:flex`, `.exam-card.is-next`, custom properties, count badge 1): no page/console errors, no horizontal overflow; affected UI states work. Details in `docs/STS.md` §6.2.
- Controlled browser mock: conflict opens with both badges `Conflict`/`.status-conflict`, copies untouched; Escape/backdrop keeps `Conflict` and next sync reopens; Use cloud / Upload local / Merge finish on real `Synced` results; storage-failure branches show `Not saved`, no success toast, revision unchanged/rolled back.
- Storage-failure harness: error toast, sticky `Not saved`, pending/revision not advanced, recovery save clears failure; canonical-equality harness: nested reordered objects equal, changed values/array order differ, undefined handling as specified; service-worker update harness: `SKIP_WAITING` handled, v15→v16 cache switch, single reload (`1→2→2`), zero console errors.
- No npm dependencies, localStorage keys, global variables, or test runner added. Live Supabase PK/unique constraint/RLS (`D-02`) remains open/unverified.

## Gate 4 — production deployment verification (2026-12-25)

- Commit `6d4fb17` (`Complete Sprint 1 de-slop foundation`) pushed to `origin/main`; GitHub Pages deployment confirmed live.
- `https://muhammad-asad-aziz.github.io/University-Schedule/` serves `styles.min.css?v=14`, `app.min.js?v=14`, and `service-worker.js` with `schedule-maker-v14` plus the `SKIP_WAITING` message handler; CSS/JS/SW URLs returned HTTP 200.
- Live Chromium smoke at 1440×900 and 375×812: active service worker (`activated`, no waiting/installing worker), sole cache `schedule-maker-v14`, seeded Blank and Computer Engineering profiles present, 9 class blocks / 9 agenda items on the seeded timetable, grid at 1440 and agenda at 375, no horizontal overflow, status `Saved locally`, zero console errors or warnings.
- Local magic-link redirect caveat: the app passes the current URL as `emailRedirectTo`; the localhost origin must be added to Supabase Auth **Redirect URLs** (e.g. `http://localhost:3000/**`) or Supabase falls back to the production Site URL. This is external dashboard configuration, not a code change; `D-02` remains open.
