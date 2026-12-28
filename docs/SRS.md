# Software Requirements Specification (SRS)

**Project:** University-Schedule ("Schedule Maker") — KMUTT Computer Engineering class schedule + exam tracker
**Version covered:** 2.8.0 (Sprint 2 shell/Schedule remodel deployed at commit `bc5a2d2`, v15; Sprint 3 Exam Tracker/dialog work planned)
**Document date:** 2026-12-26
**Status:** Baseline — written from the current `src/` implementation and `specs/ui-redesign-dark.md`

## 0. Document conventions

### Status legend

| Status | Meaning |
|---|---|
| **Implemented** | Present in the v2.8.0 source (`src/`) and reachable through the UI or build scripts. |
| **Partial** | Present but with a stated limitation or verification gap (see `docs/SDS.md` §11 and `docs/STS.md` §6). |
| **Planned** | Specified (currently `specs/ui-redesign-dark.md`) but not implemented yet. |
| **Deferred** | Considered and intentionally left out of the current scope. |

### Requirement ID contract

- `FR-###` — functional requirement: observable system behaviour.
- `NFR-###` — non-functional requirement: measurable quality or constraint.
- `BR-###` — business rule: why the requirement matters to the owner/user.
- `TC-###` — test case in `docs/STS.md`.

Requirement IDs are stable; new requirements get the next free number within their group.

---

## 1. Purpose and scope

### 1.1 Purpose
University-Schedule is a personal, browser-based timetable and exam tracker for a KMUTT Computer Engineering student. It lets one person keep multiple schedule profiles (for example a blank profile and the seeded Computer Engineering timetable), add/edit classes on a weekly grid, paste exam schedules copied from the university portal, and optionally back up/sync data with a Supabase account.

### 1.2 In scope (v2.8.0 baseline + approved planned work)
- Client-side single-page app written in vanilla HTML/CSS/JavaScript.
- Schedule management: profiles, classes, color palettes/custom colors, category badges and filtering, desktop grid and mobile agenda views, drag-and-drop rescheduling, current-class highlight, weekend toggle, 12h/24h time format, dark-mode toggle.
- Import/export of all schedule and exam data as JSON.
- Optional Supabase account sign-in (email magic link), automatic sync with revision tracking, and manual conflict resolution.
- Exam Tracker tab: raw tab-separated/multi-space/per-line exam schedule parsing, Buddhist Era (BE) / Common Era (CE) date handling, duration, countdown, study-gap hints, cheatsheet/calculator permissions, next-exam banner, sample data.
- PWA offline support: web app manifest, install prompt, network-first service worker.
- Build pipeline: `src/` is the editable source; root deploy artifacts are generated for GitHub Pages.
- **Partial (Sprint 2 deployed in `bc5a2d2`):** dark "course-rack" UI redesign from `specs/ui-redesign-dark.md` and `DESIGN.md` (NFR-014 … NFR-018).

### 1.3 Out of scope / deferred
- Native iOS/Android desktop wrappers.
- Server-side application code in this repository (Supabase is an external service; the repo only contains the public anon key and client calls).
- Real-time collaboration, shared/roster schedules, roles, or multi-user administration.
- Automatic conflict resolution or CRDT-style offline merge; conflicts remain user-driven.
- Grade tracking, GPA calculation, attendance, exam reminders/push notifications, calendar export (`.ics`), or auto-scheduling.
- Replacing `localStorage` with IndexedDB or an offline-first synced database.
- Adding a new test runner or CI workflow without explicit approval (recommended as a follow-up, see `docs/STS.md`).
- Changing the 24 course-color palette system or removing the light-mode toggle (both are explicit divergences retained in the redesign).
- New font licensing (the redesign keeps Inter via the existing Google Fonts link and falls back to system stacks for metadata monospace).

---

## 2. Definitions and actors

### 2.1 Glossary

| Term | Meaning |
|---|---|
| **Profile** | A named collection of classes (e.g. "Computer Engineering", "Blank") with its own ID. Multiple profiles can exist; exactly one is active. |
| **Class** | A scheduled meeting entry: day (1=Mon … 7=Sun), start/end (`HH:MM`), code ("Name + Section"), optional subtitle, location, instructor, color, optional category badge. |
| **Badge / Category** | One of `Major`, `General`, `Math`, `Science` (or none), shown as a pill and used for filtering. |
| **Palette** | One of 24 built-in course color triples (`bg`, `border`, `text`). |
| **Custom color** | User-picked `#rrggbb` background, border, and text colors stored on a class. |
| **Exam** | A parsed exam entry with date/time fields, course code/title, room, seat, remark, duration, countdown, and cheatsheet/calculator permission status. |
| **Study gap** | Number of full study days before the first exam or between consecutive exams (exam days themselves are excluded). |
| **Active class** | A class whose day equals today and whose `start <= now < end` in local time; shown with a `NOW` badge and pulse. |
| **Cloud row** | A row in Supabase table `schedule_sync` holding the signed-in user's synced data and `revision`. |
| **Conflict** | Cloud revision is newer than the locally remembered revision and the local payload differs from the cloud payload. Resolution is manual. |

### 2.2 Actors

| Actor | Interaction |
|---|---|
| **Student (owner)** | Primary user; signs in optionally, manages schedules/exams locally, resolves sync conflicts. |
| **Supabase Auth** | Sends magic-link emails; establishes the session/user ID consumed by sync. |
| **Supabase PostgREST (`schedule_sync`)** | Stores/returns the synced schedule payload; access control is expected to be enforced by Supabase RLS policies external to this repo. |
| **Browser / Service Worker** | Provides localStorage, drag-and-drop, clipboard paste, file download/upload, offline cache, PWA install prompt. |

### 2.3 Operating assumptions and constraints

- **Single owner:** data belongs to one person; the Supabase row is keyed by the authenticated user ID.
- **Local-first:** `localStorage` is the source of truth on the device; cloud sync is best-effort and never blocks the UI.
- **Public repository:** `src/app.js` contains the Supabase project URL and anon key by design. No private/service-role keys may be added.
- **Thai academic dates:** portal dates are typically Buddhist Era `dd/mm/yyyy` (e.g. `19/10/2569`). Values with year `> 2400` are treated as BE and converted to CE (`year - 543`); other years are treated as CE and displayed with BE (`year + 543`).
- **Schedule day window:** classes are limited to 08:00–17:30 in 30-minute steps, Monday–Sunday. Saturday/Sunday are hidden by default and can be revealed.
- **Deployment:** static hosting from the repository root via GitHub Pages; root `index.html`, `app.min.js`, `styles.min.css`, `service-worker.js` are generated artifacts and must be committed after building from `src/`.
- **External services:** Supabase JS client v2 and Google Fonts Inter are loaded from CDNs. If either CDN is blocked/unavailable, the app must still render and operate locally; cloud sync degrades gracefully.
- **Build tooling:** Node.js with `terser` 5.43.1 and `clean-css-cli` 5.6.3 as devDependencies.

---

## 3. Business rules

| ID | Business rule | Rationale / status |
|---|---|---|
| BR-001 | A user's schedule and exam data must be usable without an account and must persist across reloads on the same device. | The app is a personal timetable; requiring sign-in or network would make it unusable in class/offline. Implemented. |
| BR-002 | The system must never silently overwrite local or cloud schedule data during a detected sync conflict; the user chooses Upload Local, Use Cloud, or Merge. | Losing a semester timetable or exam list is unacceptable. Implemented. |
| BR-003 | Exam rows marked "NO EXAM"/"NO-EXAM" or lacking a usable date/time/room must be excluded from the exam list. | Student-portal exports include placeholder rows that are not real exams. Implemented. |
| BR-004 | Class times must stay inside the supported timetable window (08:00–17:30, 30-minute steps, end after start). | The grid and drag/drop model are built on fixed 30-minute columns; invalid times would corrupt rendering. Implemented. |
| BR-005 | Thai Buddhist Era exam dates must be converted correctly for countdowns and shown with their BE year. | KMUTT exam schedules use BE years; wrong conversion shifts exams by 543 years. Implemented. |
| BR-006 | Destructive actions (delete class, delete/clear exams, delete profile, clear all) must require explicit confirmation; the last profile cannot be deleted. | Prevents accidental loss of schedule data with no undo. Implemented. |
| BR-007 | No private secrets, service-role keys, or session tokens may be stored in the repository. | The repository is public. The anon key is intentionally public; RLS is the security boundary. Implemented (external RLS must be configured). |
| BR-008 | Users must be able to export all their data and re-import it without a server. | Portability and backup independence; protects against vendor or account loss. Implemented. |
| BR-009 | The planned dark redesign must preserve all existing behaviour and DOM hooks while implementing the `DESIGN.md` direction, except for the two approved divergences: keep the light/dark toggle and keep all 24 user-selectable course colors. | `DESIGN.md` is design direction/data, not a mandate to delete product features. Partial — Sprint 2 shell/Schedule scope deployed in `bc5a2d2` and live-verified (STS §6.3); Exam Tracker surfaces and remaining dialogs planned for Sprint 3. |
| BR-010 | The app should remain installable and usable offline after first load. | Campus connectivity is unreliable; PWA add-to-home-screen gives app-like access. Implemented (with CDN caveats documented in NFR-009). |

---

## 4. Functional requirements — Schedule and profiles

| ID | Requirement | Status |
|---|---|---|
| FR-001 | On first load with no stored profiles, the app must seed two profiles — "Blank" (empty, active by default) and "Computer Engineering" (the 9 seeded KMUTT classes) — persist them, and mark the one-time badge migration flag. | Implemented |
| FR-002 | The header must list all profiles sorted by name; selecting one must make it active, persist `activeProfileId`, re-render the grid/agenda, and trigger sync. | Implemented |
| FR-003 | The user must be able to create a new empty profile (default name "New Profile"), rename the active profile via prompt (cancel/blank keeps old name), duplicate the active profile as `"<name> (Copy)"` with fresh class IDs, and delete the active profile after confirmation. Deleting is refused (alert) when only one profile exists; after deletion the first remaining profile becomes active. | Implemented |
| FR-004 | "Add class" and clicking/activating a class block must open the class dialog with fields: day, start time, end time, name+section (code), optional subtitle (max 120 chars), location, professor(s), category badge picker, and color picker (Palettes tab with 24 swatches; Custom tab with background/border/text color inputs). | Implemented |
| FR-005 | Adding a class defaults to Monday, 08:00–09:00, blue palette; editing prefills the class values and shows a Delete class button. | Implemented |
| FR-006 | Saving must validate time format `HH:MM`, both times within 08:00–17:30, both aligned to 30-minute steps from 08:00, end > start, and require a non-empty name+section (trimmed). Invalid input shows an alert and does not save. On success the class is inserted/updated, persisted, re-rendered, and the dialog closes. | Implemented |
| FR-007 | Deleting a class from the edit dialog must confirm, remove it from the active profile, persist, re-render, and close the dialog. | Implemented |
| FR-008 | Course colors must be applied through CSS custom properties `--cbg` (background), `--cbor` (border/left accent), and `--ctx` (text), either from a palette ID or custom hex values; invalid imported colors fall back to the blue palette. | Implemented |
| FR-009 | Category badges `Major`, `General`, `Math`, `Science` (or none) must be selectable per class, displayed on grid blocks, agenda items, exam cards, and the next-exam banner when the exam course matches a class. | Implemented |
| FR-010 | The category filter (`All categories` or a specific badge, not persisted) must dim non-matching classes (including classes with no badge) in both grid and agenda views; hovering raises opacity temporarily. | Implemented |
| FR-011 | Desktop viewports (≥1024px) must show the weekly time grid; viewports below 1024px must show the agenda list. Both views must be rendered from the same active profile data. | Implemented |
| FR-012 | The schedule grid must render a time header for every 30-minute slot from 08:00 through 17:30 inclusive, day labels and drop cells for visible days, and class blocks positioned by day/time range. | Implemented |
| FR-013 | The agenda must show visible days in order, classes sorted by start time, time range, code, badge/current badge, subtitle, location/professor, and "No classes. Drop one here." for empty days. | Implemented |
| FR-014 | "Show Sat/Sun" must toggle weekend visibility in the grid, agenda, and day picker, persist the preference, and reset the day picker to Monday if the selected day becomes hidden. | Implemented |
| FR-015 | Dragging a class block onto a grid cell must change its day and set its start to the cell's slot (clamped to fit 08:00–17:30 while preserving duration); dropping onto an agenda day must change only the day while preserving time. Drop targets highlight during drag; drag state clears afterward; a toast reports the new day. | Implemented |
| FR-016 | Any class matching today's weekday and local time (`start <= now < end`) must receive `is-current` plus a `NOW` badge with pulsing dot in both grid and agenda. The highlight must refresh every 15 seconds, on tab visibility change, and on window focus. | Implemented |
| FR-017 | The 24h toggle in the schedule controls and the 24h toggle in Exam Tracker must share the single `prefs.time24` preference and update each other; all schedule/agenda times and exam times/durations/banner reflect the format. | Implemented |
| FR-018 | The dark-mode toggle must persist `prefs.darkMode` and toggle the `dark` class on `<html>`. | Implemented |
| FR-019 | Keyboard shortcuts — `A` (add class), `E` (export), `I` (import), `?` (shortcuts help), `Esc` (close open dialog) — must work when focus is not in an input/textarea/select/contenteditable, no Ctrl/Meta/Alt modifier is held, and no modal is open (except `Esc`). | Implemented |
| FR-020 | The shortcuts dialog must list `A`, `E`, `I`, `?`, `Esc` and close via "Got it", backdrop click, or Escape. | Implemented |
| FR-021 | Transient feedback for actions (class moved, export/import, sync outcomes, exam updates/deletes, sign-out, install) must appear as an ARIA live-region toast for 2.6 seconds. | Implemented |
| FR-022 | One-time migration: on load, if `scheduleMaker.badgesMigrated.v1` is absent, classes in profiles whose name includes "Computer Engineering" and lack a badge must receive a default badge by code prefix: `LNG`/`GEN` → General, `MTH` → Math, `PHY` → Science, `CPE` → Major; the flag is set afterward. | Implemented |

---

## 5. Functional requirements — Import / Export

| ID | Requirement | Status |
|---|---|---|
| FR-023 | Export must download `schedule-maker-YYYY-MM-DD.json` containing `{app: "Schedule Maker", version: 1, exportedAt, profiles: [profile objects], preferences, exams}` using the live state, and show a toast. | Implemented |
| FR-024 | Import must accept a JSON file up to 2 MB. It must accept `{profiles: [...]}`, a single legacy `{name, classes}` object, and/or an `exams` array. If neither profiles nor exams are present it must alert an error. | Implemented |
| FR-025 | Imported profiles must be appended to existing profiles as new IDs (existing profiles are not removed); the first imported profile becomes active. Limits: at most 100 profiles and 500 classes per profile. Each imported class must validate day (integer 1–7), time rules (FR-006), non-empty code, text length caps (code/location/instructor 200, subtitle 120), palette membership or 6-digit hex custom colors, and valid badge membership; failures abort the entire import with an alert. | Implemented |
| FR-026 | If the imported JSON includes an `exams` array with at least one sanitized exam containing a non-empty code, the app must replace the current exam list with the sanitized exams and persist them; otherwise existing exams are left unchanged. | Implemented |
| FR-027 | On successful import the app must persist, re-render, clear the file input, and show "Schedule and exam data imported". | Implemented |

---

## 6. Functional requirements — Accounts and cloud sync

| ID | Requirement | Status |
|---|---|---|
| FR-028 | Supabase initialization must happen after initial render. If the CDN client is missing or `createClient` throws, the app must keep working locally, disable sync, and set the status to "Saved locally" (online) or "Offline" (offline). | Implemented |
| FR-029 | The account modal must show a signed-out view (email field, "Send Magic Link", auth message area) and a signed-in view (email, sync status, "Sync Now", "Sign Out", "Close"). The header account button must read "Sign in" when signed out or the email local part when signed in. | Implemented |
| FR-030 | Sending a magic link must validate that the email is non-empty and contains `@`, report an error if Supabase is unavailable, call `signInWithOtp` with `emailRedirectTo` set to the current URL without its hash, show "Sending magic link…", then a success message and clear the input, or display the error message. | Implemented |
| FR-031 | Auth state changes must update `currentUser` and UI. When signed in, sync must be attempted immediately; when signed out, status must become "Saved locally" (online) or "Offline" (offline). | Implemented |
| FR-032 | Sign-out must call Supabase sign-out, clear local revision/pending state (`lastKnownRevision=0`, remove `scheduleMaker.lastKnownRevision.v1`, set pending flag `false`), update UI, set status, and toast "Signed out". | Implemented |
| FR-033 | Every local save of profiles/preferences or exams must first write to localStorage, then set the pending-changes flag. If signed out: status is "Saved locally"/"Offline". If signed in and offline: status "Offline". If signed in and online: status "Syncing…" and a debounced (500 ms) cloud sync is scheduled. | Implemented |
| FR-034 | While signed in, pending online changes must also be retried every 15 seconds, and immediately on the browser `online` event. Manual "Sync Now" triggers an immediate sync and shows a "Syncing..." toast. | Implemented |
| FR-035 | Cloud sync must fetch rows from `schedule_sync` where `user_id = currentUser.id`. If no row exists, upload the full local payload `{profiles, activeProfileId, preferences, exams}` with `revision = 1`, store that revision locally, clear pending, and report "Synced". | Implemented |
| FR-036 | If a cloud row exists and no conflict is detected: when there are pending local changes, upload local data with `revision = max(lastKnownRevision, remoteRevision) + 1`, store the new revision and clear pending; otherwise if the remote revision is newer, apply cloud data locally and store the remote revision. Status ends "Synced". If a fetch/upsert fails, fall back to local data and status "Saved locally". | Implemented |
| FR-037 | Conflict detection: if `remoteRevision > lastKnownRevision` and the local payload differs from the remote payload (canonical comparison ignoring object key insertion order; array order remains significant), the app must not auto-overwrite either copy and must open the conflict modal with three choices: "Upload this device", "Use cloud copy", "Merge schedules". | Implemented |
| FR-038 | Conflict choice "Upload this device" must upsert local data at `max(lastKnownRevision, remoteRevision) + 1`, clear pending, report "Synced", toast "Uploaded local schedules to cloud", and close the modal. | Implemented |
| FR-039 | Conflict choice "Use cloud copy" must apply the cloud payload locally, set local revision to the remote revision, clear pending, report "Synced", toast "Applied schedules from cloud", and close the modal. | Implemented |
| FR-040 | Conflict choice "Merge schedules" must merge local and cloud data, apply and persist the merged data locally, upload it with the next revision, clear pending on success, report "Synced", toast "Merged local and cloud schedules", and close the modal. | Implemented |
| FR-041 | Merge rules: profiles are unioned by ID; for the same profile ID, classes are unioned by class ID (fallback key `code_day_start`), with remote entries winning on the same key; a local-only profile whose case-insensitive trimmed name matches a remote profile is merged into that remote profile; other local-only profiles are added as-is; active profile prefers the local active ID if present in the merged set, else remote active ID, else the first merged profile; preferences are remote overlaid by local; exams are remote rows plus local-only rows keyed by exam ID (fallback `code_rawDate_time`). | Implemented |
| FR-042 | Sync status must be reflected in both header `#syncStatusBadge` and modal `#modalSyncStatus` using the labels "Saved locally", "Syncing…", "Synced", "Offline", "Conflict" (`.status-conflict`), and "Not saved" (`.status-not-saved`) with corresponding style classes. | Implemented |
| FR-043 | Going offline must set status "Offline". Coming online while signed in with pending changes must set "Syncing…" and start a sync; online while signed in without pending must set "Synced"; online while signed out must set "Saved locally". | Implemented |
| FR-044 | The conflict modal must be dismissible via Escape or backdrop click; closing clears stored conflict-row state without changing either copy. | Implemented |

---

## 7. Functional requirements — Exam Tracker

| ID | Requirement | Status |
|---|---|---|
| FR-045 | Header tabs "Schedule" and "Exam Tracker" must switch tab panes, update `aria-selected`/active styling, hide the schedule controls while on Exam Tracker, and show the exam count badge on the tab when exams exist (hidden at zero). | Implemented |
| FR-046 | "Paste Exam Schedule" (header or empty state) must open the import dialog with a raw-text textarea, "Insert Sample", "Cancel", and "Parse & Save Exams". Backdrop click and Escape close the dialog. Empty input alerts the user; zero parsed exams alerts that no valid dates were found and explains filtering. | Implemented |
| FR-047 | The parser must process raw text line by line: skip header rows, split rows by tab (or by 2+ spaces if fewer than 4 tab fields), map the first 7 fields positionally to date, time, course code, course title, room, seat, remark, and require at least 4 fields. If no rows parse and the pasted text has at least 5 lines, it must fall back to scanning one-cell-per-line tokens for date or "-" markers and grouping the next 7 tokens. | Implemented |
| FR-048 | A row must be excluded if its combined fields contain "NO EXAM" or "NO-EXAM", if date is missing, "-" or has no digit, if time is missing or "-", or if room is missing, "-" or contains "NO EXAM". Seat/remark "-" become empty strings. | Implemented |
| FR-049 | Dates matching `dd/mm/yyyy` (or `-`/`.` separators, 2–4 digit year) must be parsed as follows: 2-digit year gets +2000; year > 2400 is BE with CE year = year − 543; otherwise CE with BE year = year + 543. The timestamp must be built for local start time; `formattedDate` is "Weekday, D Mon CE-year", `formattedDateOnly` is "D Mon CE-year", `weekday` is the full local weekday name, and `beYear`/`ceYear` are stored. | Implemented |
| FR-050 | Times like `13.00 - 16.00` must be normalized to `HH:MM - HH:MM`; duration must be extracted from start/end ranges using `-`, en dash, em dash or `to`, wrapping past midnight, producing numeric `hours`, `diffMinutes`, `text` ("1 hour"/"2.5 hours"), `shortText` ("1 hr"/"2.5 hrs"); invalid ranges yield null. Display formatting must support 12-hour AM/PM (default) and 24-hour formats. | Implemented |
| FR-051 | Parser auto-detection of cheatsheet status (checked in remark + title + room, case-insensitive): "OPEN BOOK"/"OPEN-BOOK" → `open_book` note "Open Book Exam"; else "NO CHEAT"/"CLOSED BOOK"/"CLOSED-BOOK" → `not_allowed` note "Closed Book"; else "A4"/"CHEATSHEET"/"CHEAT SHEET"/"FORMULA" → `allowed` note = remark or "1 Page A4 allowed"; otherwise `unset`. | Implemented |
| FR-052 | Parser auto-detection of calculator status (checked in remark + title + room, case-insensitive): "NO CALC"/"NO-CALC"/"WITHOUT CALC" → `not_allowed` note "No Calculator"; else "SCIENTIFIC" → `allowed` note "Scientific Calculator"; else "CALCULATOR"/"CALC" → `allowed` note "Calculator Allowed"; otherwise `unset`. | Implemented |
| FR-053 | Parsed exams must be sorted chronologically by timestamp. Saving parsed exams must merge by key `code_rawDate`: new exams are appended; an existing exam with the same key is replaced by the newly parsed row while preserving its previously saved cheatsheet/calculator status and notes. After saving, re-render, close the dialog, and toast "Successfully imported N exam(s)!" for the number parsed. | Implemented |
| FR-054 | Loading the sample must parse the built-in `SAMPLE_EXAM_RAW` (which yields 4 valid exams from 12 data rows + header: 5 `NO EXAM-1` rows and 3 dateless rows are filtered out), replace the current exam list with the parsed sample, persist, re-render, and toast. | Implemented |
| FR-055 | With no exams, the Exam Tracker must show the empty state with "Paste Exam Schedule" and "Load Sample (Demo)" actions, hide the list, banner, and Clear all button, hide the count badge, and show summary "Organize and track your upcoming exam schedule". | Implemented |
| FR-056 | With exams, the tab must show summary "N exam(s) scheduled", show Clear all, and render exam cards sorted chronologically. Each card must display: delete (×) button with confirm; date badge (weekday, date without weekday, optional BE year); duration pill; countdown pill (`upcoming`, `tomorrow`, `today`, `passed`); course code + matched category badge; title (or "No Title"); study-gap line when applicable; cheatsheet pill; calculator pill; meta grid (Time, Duration, Room, Seat No, optional Remark); and the card must use the resolved course color via `--cbg/--cbor/--ctx`. | Implemented |
| FR-057 | The next-exam banner must show the first chronologically sorted exam whose timestamp is at least `now − 3 hours`. It must display course code/title, category badge, weekday, date, formatted time with duration, room, optional seat, and a countdown pill; when no such exam exists the banner is hidden. | Implemented |
| FR-058 | Countdown must be calendar-day based: past → "1 day ago" / "N days ago" (`passed`); 0 → "Today" (`today`); 1 → "Tomorrow (1 day)" (`tomorrow`); >1 → "In N days" (`upcoming`). | Implemented |
| FR-059 | Study-gap line: for the first chronologically listed exam — if days until > 1, "`N−1` day(s) to study until exams begin" (`first`); if 1, "Half a day to study before exams begin" (`tight`); if 0, "First exam is today" (`tight`); otherwise none. For subsequent exams — calendar diff ≤ 0, "Same day exam after `<prev code>` (no study day)" (`tight`); diff 1, "Half a day to study after `<prev code>`" (`tight`); diff > 1, "`diff−1` day(s) to study after `<prev code>`" (`tight` when ≤1 day, else `normal`). | Implemented |
| FR-060 | Clicking the cheatsheet pill must open the cheatsheet dialog for that exam with options: 1 Page A4 (Double-sided), 1 Page A4 (Single-sided), Open Book Exam, No Cheatsheet (Closed Book), Not Specified / Clear; plus a custom note input (max 120 chars). Selecting an option marks it active and prefills its preset note when non-empty; Clear empties the note. Save stores `cheatsheetStatus` and trimmed note (custom field if populated, else selected preset note), persists, re-renders, closes, and toasts. | Implemented |
| FR-061 | Clicking the calculator pill must open the calculator dialog with options: Scientific Calculator Allowed, Basic / Standard Calculator Only, Any Calculator Permitted, No Calculator (Prohibited), Not Specified / Clear; plus a custom note input (max 120 chars). Same selection/save behaviour as FR-060, storing `calculatorStatus` and `calculatorNote`, with toast. | Implemented |
| FR-062 | Card pill labels: cheatsheet `allowed` → "Cheatsheet: `<note>`" or "Cheatsheet Allowed", `not_allowed` → "Closed Book (No cheatsheet)", `open_book` → "Open Book Exam", otherwise "Cheatsheet: Unspecified" (`+`/`✓`/`✕`/`◈` symbols); calculator `allowed` → "Calculator: `<note>`" or "Calculator Allowed", `not_allowed` → "No Calculator", otherwise "Calculator: Unspecified". | Implemented |
| FR-063 | Deleting one exam must confirm and report "Remove exam for `<code>`?", then persist, re-render, and toast. "Clear all" must confirm the count, clear the list, persist, re-render, and toast. | Implemented |
| FR-064 | Exam color matching precedence: (1) direct course-code match in active profile, (2) direct match in any other profile, (3) department prefix match in active profile, (4) category badge match in active profile, (5) default palette (Major/CPE/PRE → blue; Math/MTH → green; Science/PHY/CHM/SCI → purple; General/LNG/GEN → orange; fallback blue). Course matching compares exact uppercase codes, extracted base codes (`^[A-Z]{2,5}\s*\d{3,5}`), and substring inclusion of base codes. | Implemented |
| FR-065 | Exam category badge matching: look for classes whose code matches the exam code, first in the active profile then other profiles; return the first matching class's badge (or empty if matching classes have no badge); if no course match exists return empty. | Implemented |

---

## 8. Functional requirements — PWA, dialogs, and app shell

| ID | Requirement | Status |
|---|---|---|
| FR-066 | A service worker must be registered on load. It must precache the root app shell assets at install, delete old caches and claim clients at activate, and serve same-origin GET requests network-first with cache fallback (falling back to cached `index.html` for navigation when offline). | Implemented |
| FR-067 | If a new service worker is installed while an existing controller is active, the page must reload once to pick up fresh assets (and avoid first-visit reload loops). A waiting worker must receive a `SKIP_WAITING` message. | Implemented |
| FR-068 | The app must link `manifest.webmanifest` with name "Schedule Maker", short name "Schedule", standalone display, start/scope `./`, theme/background colors, and 192/512 maskable icons. `beforeinstallprompt` must reveal an "Install app" button that triggers the prompt and hides; `appinstalled` must hide the button and toast "Schedule Maker installed". | Implemented (install prompt is Chromium/Edge desktop/Android behaviour; other browsers simply never show the button). |
| FR-069 | All dialogs (`.modal`) must use `role="dialog"`, `aria-modal="true"`, `aria-labelledby` pointing at their title, toggle `aria-hidden`, and close on Escape and backdrop click. | Partial — Escape/backdrop/labels are present; focus trapping and focus restoration are not implemented. |
| FR-070 | Interactive class blocks and agenda items must be keyboard focusable (`tabIndex=0`, `role="button"`) with descriptive `aria-label` and Enter/Space activation to edit; swatches and badge pickers must expose button/radio semantics. | Implemented (drag-and-drop rescheduling itself has no keyboard alternative). |
| FR-071 | The footer must show the app version string (currently "V2.8.0"). | Implemented |

---

## 9. Non-functional requirements

| ID | Requirement | Verification | Status |
|---|---|---|---|
| NFR-001 | **Static client architecture:** the runtime must be plain HTML/CSS/JS with no framework/build runtime; only dev-time minification tools (`terser`, `clean-css-cli`) and CDN Supabase v2 are allowed unless the user approves a dependency. | Inspect `package.json`, `src/`; STS TC-002. | Implemented |
| NFR-002 | **Performance baseline:** production assets should stay small for fast campus/mobile loading. Measured v2.8.0 build output: `app.min.js` ≈ 68 KB, `styles.min.css` ≈ 28 KB, `index.html` ≈ 22 KB. The app must not block initial render on Supabase (init runs after first render). | File sizes; browser load check (STS TC-003, TC-103). | Implemented (no formal performance budget yet) |
| NFR-003 | **Browser compatibility:** must work in current evergreen Chrome, Edge, Firefox, and Safari supporting ES2020+, CSS custom properties, `color-mix()`, `dvh`, and service workers. IE is not supported. PWA install prompt is best-effort (Chromium only). | Cross-browser smoke tests; STS TC-091. | Implemented |
| NFR-004 | **Responsive design:** must switch grid/agenda at the 1024px breakpoint and avoid clipped controls or horizontal overflow at 375px, 768px, 1024px, and 1440px widths; controls wrap below 640px; dialog/form layouts collapse at ≤520px. | Browser checks at four widths; STS TC-090, TC-091. | Partial — breakpoints exist; the formal 375–1440 verification gate is not yet recorded. |
| NFR-005 | **Accessibility baseline:** interactive elements must have accessible names (text or `aria-label`), dialogs must be labelled modal dialogs, focus-visible outlines must be visible, and `prefers-reduced-motion: reduce` must suppress animations/transitions. | Manual keyboard/screen-reader smoke check; STS TC-092–TC-094. | Partial — missing focus trap/restore and keyboard drag alternative. |
| NFR-006 | **Security and escaping:** every dynamic string inserted via `innerHTML`/template literals must pass through `escapeHtml()`; prefer `createElement` + `textContent`; no private secrets or service-role keys in repo; file imports must be size- and shape-validated; user data in localStorage is unencrypted by design. | Code review + injection tests (STS TC-095) + secret scan. | Implemented (CSP and RLS are external/not configured in repo) |
| NFR-007 | **Privacy:** the app has no analytics. Data leaves the device only via Supabase sync when signed in, and network requests are made to Supabase (auth/data), jsDelivr (Supabase JS), and Google Fonts (Inter); users should be informed of these third parties. | Network inspection; documentation review. | Implemented (no consent banner/tracking) |
| NFR-008 | **Reliability and data integrity:** localStorage writes happen before any cloud call; sync failures must never crash the UI and must fall back to local state; pending changes and last-known revision must persist across reloads; conflicts must never auto-resolve. | Mocked Supabase failure/conflict tests; STS TC-044–TC-053, TC-094, TC-095. | Implemented |
| NFR-009 | **Offline availability:** after a successful online load, the app shell (HTML/CSS/JS/manifest/icons) must load from cache offline; core schedule/exam features must work offline; Supabase sign-in/sync must degrade gracefully. Cross-origin CDN scripts/fonts are not cached by the service worker and may be unavailable offline. | Offline DevTools test; STS TC-082. | Implemented (with CDN caveat) |
| NFR-010 | **Maintainability:** `src/` remains the single source of truth; root deploy artifacts are generated only via build scripts; `src/app.js` keeps the documented 13 section headers in order; no new global variables beyond existing module state without review; `npm run check` and `npm run build` must pass before work is called done. | Code review, STS TC-001–TC-004. | Implemented |
| NFR-011 | **Data portability and bounded imports:** user data must remain exportable as plain JSON; imports must be bounded (≤2 MB, ≤100 profiles, ≤500 classes/profile, substring length caps, hex validation). | STS TC-030–TC-034. | Implemented |
| NFR-012 | **Build reproducibility and cache-busting:** `npm run check` syntax-checks `src/app.js` and `src/service-worker.js`; `npm run build` regenerates root artifacts; `npm run build:bump` increments `styles.min.css?v=N`, `app.min.js?v=N`, and `schedule-maker-vN` in lockstep using the max of both current versions + 1, and persists the bumped values to `src/index.html` and `src/service-worker.js` as well as the root artifacts. Behavioral/UI releases must bump the cache version. | STS TC-001–TC-004. | Implemented (source and root artifacts aligned at v15, deployed in `bc5a2d2`) |
| NFR-013 | **Testability and regression safety:** requirements must be traceable to test cases; automated regression tests should cover pure logic (parser, merge, validation, date math) and critical UI/sync flows. | STS; `tests/` currently has only a README. | Partial — only syntax check exists; no test runner or CI yet. |
| NFR-014 | **Planned redesign — dark canvas and surfaces:** dark theme must use canvas `#040506` and step surfaces only through `#07080a`, `#111214`, `#1b1c1e`; never lighter/grayer bands. Token set must replace the old `#0f172a`/`#1e293b` dark palette. | Visual/token audit per `specs/ui-redesign-dark.md`; STS TC-100. | Partial — Sprint 2 deployed in `bc5a2d2`: dark canvas and near-black surfaces verified for the token system, shell, and Schedule workspace (STS TC-100); Exam Tracker surfaces remain Sprint 3. |
| NFR-015 | **Planned redesign — accent, CTAs, and elevation:** Coral Pulse `#ff6363` is accent only (badge, selected row, countdown, active highlight) — never body text or general borders; primary actions are neutral Mist `#e6e6e6` fill with Iron `#454647` text (no chromatic CTA); elevated cards use the inset "key" stack (top white inset + hairline ring + bottom dark inset) with no outer drop shadows on cards; no `!important`. | CSS/token audit; STS TC-101. | Partial — Sprint 2 deployed in `bc5a2d2`: Coral Pulse accent, Mist/Iron primary CTA, and inset key elevation verified for shell, Schedule workspace, and class modal (STS TC-101); Exam Tracker surfaces remain Sprint 3. |
| NFR-016 | **Planned redesign — typography and spacing:** body text is Inter at the `DESIGN.md` scale (hero 56px/400 signature allowed; no negative letter-spacing on large text); monospace only for metadata; all padding/gap/margin snap to the 8px grid (8/12/16/24/32/40). | CSS audit; STS TC-102. | Implemented — verified in Sprint 2 (deployed `bc5a2d2`): Inter body/controls, metadata-only monospace, and 8px spacing audit (STS TC-102). |
| NFR-017 | **Planned redesign — theme variants and compatibility:** light mode must be a derived variant of the dark token set (inverted near-white surfaces/off-white canvas, same coral accent, Inter) with coherent toggling; all 24 course-color swatches and custom course colors must remain readable on dark surfaces; every DOM class/id listed in `src/AGENTS.md` must remain intact and `--cbg/--cbor/--ctx` injection must keep working. | Visual and DOM contract checks; STS TC-103. | Partial — Sprint 2 deployed in `bc5a2d2`: derived light theme, 24 palettes + custom colors, compatibility DOM hooks, and `--cbg/--cbor/--ctx` verified (STS TC-103); Exam Tracker card/dialog restyle remains Sprint 3. |
| NFR-018 | **Planned redesign — responsive verification and delivery gate:** redesigned Schedule and Exam views must show no layout shift or clipped controls at 375px, 768px, 1024px, 1440px; `npm run check` and `npm run build` must pass; `antislop` Delivery Gate must be walked against `DESIGN.md` before completion. | STS TC-104; manual gate. | Partial — Sprint 2 deployed in `bc5a2d2`: check/build, 375–1440 Schedule responsive audit, and antislop Delivery Gate passed (STS TC-104); Exam Tracker restyle and final release gate remain Sprint 3–4. |

---

## 10. Constraints, dependencies, and open external setup

1. **Supabase project:** URL `https://wjvaqdldinuqwcnrkdby.supabase.co`; table `schedule_sync`; email OTP/magic-link auth. The repo does not contain migrations or RLS policies.
2. **Anon key:** embedded in `src/app.js`; it is a public client key by design. It must never be replaced with a service-role key.
3. **Google Fonts:** Inter weights 400–700 loaded from `fonts.googleapis.com` (`display=swap`).
4. **jsDelivr CDN:** `@supabase/supabase-js@2`.
5. **GitHub Pages:** serves the repo root; root artifacts must be committed together with `src/` changes.
6. **Browser storage:** `localStorage` availability and quota are assumed; the code does not request persistent storage.

---

## 11. Summary of status and known gaps

| Area | Status | Notes |
|---|---|---|
| Schedule management, import/export, exam tracker, PWA | Implemented | See known gaps below. |
| Cloud sync | Implemented / Partial | Revision/conflict flow, `Conflict`/`Not saved` statuses, and the documented `user_id` single-row contract are implemented; live upsert conflict-target/PK and RLS verification (`D-02`) remains open. |
| Accessibility | Partial | Labels/Escape/focus-visible/reduced-motion present; no focus trap/restore or keyboard move alternative. |
| Automated tests / CI | Partial / Planned | Only `npm run check`; no test runner (see `docs/STS.md`). |
| Dark UI redesign (`specs/ui-redesign-dark.md`) | Partial — Sprint 2 deployed | Shell, Schedule workspace, and class modal deployed in `bc5a2d2` (v15) and live-verified; 17 of 20 spec checkboxes checked (3 exam/dialog items open); Exam Tracker surfaces and remaining dialog interiors planned for Sprint 3. |

See `docs/SDS.md` §11 for the detailed discrepancy list and `docs/STS.md` §6 for the defect/verification backlog.
