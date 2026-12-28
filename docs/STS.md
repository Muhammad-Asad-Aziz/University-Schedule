# Software Test Specification (STS)

**Project:** University-Schedule ("Schedule Maker")
**Version covered:** 2.8.0 (Sprint 2 shell/Schedule remodel deployed in `bc5a2d2`, v15; Sprint 3 Exam Tracker/dialog work planned)
**Document date:** 2026-12-26
**Inputs:** `docs/SRS.md`, `docs/SDS.md`, `src/` implementation, `scripts/build.mjs`, `specs/ui-redesign-dark.md`

This document defines how the requirements in `docs/SRS.md` are verified and tracks what is currently verifiable versus what is blocked or a known gap.

---

## 1. Current test posture

| Item | Status |
|---|---|
| Automated test runner | **None configured.** `tests/README.md` is a placeholder; there is no `npm test` script. |
| Static check | `npm run check` runs `node --check` on `src/app.js` and `src/service-worker.js` (syntax only). |
| Build check | `npm run build` / `npm run build:bump` via `scripts/build.mjs`. |
| CI | None (no `.github/workflows` in repo). |
| Manual browser testing | Required baseline for all UI, sync, and PWA behaviour. |
| Executed Sprint 1 evidence | Recorded in §6.2 (check/build, browser smoke, storage/canonical/conflict mocks, service-worker update); still no automated suite. |
| Executed Sprint 2 evidence | Recorded in §6.3 (v15 check/build, CSS/token/motion audit, theme/elevation, 25-color contrast/layout, current-class/narrow-grid/reduced-motion, regression/responsive/modal, Delivery Gate, Gate 3 deploy + live GitHub Pages verification in `bc5a2d2`); still no automated suite. |
| Test environment | Local static server (`npm start` → `npx serve .` at repo root), modern Chrome/Edge/Firefox/Safari, optional Supabase test project/table. |

**Recommendation (requires user approval before adding dependencies/scripts):** use Node's built-in `node --test` for pure functions extracted/exposed for testing (parser, date/duration/countdown/study-gap, merge, validation, course matching), plus Playwright (already available as MCP/tooling; not an npm dependency of this repo) for browser flows. Do not add dependencies silently.

### 1.1 Test levels

| Level | Scope | Tooling | Frequency |
|---|---|---|---|
| **L0 — Static/build** | Syntax, build output, version alignment | `npm run check`, `npm run build[:bump]` | Every change (per `AGENTS.md` / `scripts/AGENTS.md`). |
| **L1 — Pure logic** | Validators, parser, date conversion, duration, countdown, study gap, merge, badge/color resolution, import sanitizers | Currently manual via console/test page; candidate `node:test` | Every logic change. |
| **L2 — UI / integration** | Schedule, profiles, modals, import/export, exam tracker rendering, responsive | Browser (Playwright/Chrome DevTools MCP or manual) | Every UI/behavior change. |
| **L3 — Sync/cloud** | Auth, revision sync, conflicts, merge, offline/online | Browser + Supabase test project | Any sync/auth change. |
| **L4 — PWA/offline** | Service worker cache, offline reload, update, install | Browser with DevTools Application/Network | Any SW/manifest/build change. |
| **L5 — Redesign visual/regression** | `specs/ui-redesign-dark.md` tokens, contrast, responsiveness, antislop gate | Browser screenshots + CSS/token audit + antislop Delivery Gate | Sprint 2 schedule/theme scope executed (§6.3) and live-verified in `bc5a2d2`; extend/repeat for Sprint 3 exam surfaces and Sprint 4 release. |

### 1.2 Completion (exit) criteria

A change is test-complete when:

1. `npm run check` passes.
2. `npm run build` succeeds; for user-facing releases `npm run build:bump` has been run and root artifacts updated together with `src/`.
3. Applicable TC cases below pass, or any failure/gap is recorded in §6 with a follow-up.
4. For UI/redesign work, the viewport checks (TC-086 / TC-104) and antislop Delivery Gate are recorded.

---

## 2. Test environment and data

### 2.1 Environment matrix

| Dimension | Values |
|---|---|
| Browsers | Chrome/Edge (latest), Firefox (latest), Safari (latest; PWA install button not expected) |
| Viewports | 375px, 768px, 1023px/1024px boundary, 1440px |
| Themes | Light and dark |
| Network | Online; offline (DevTools Offline or airplane mode); slow/failed Supabase requests |
| Auth | Signed out; signed in via magic link (test email); auth state restored from session |
| Local data | Fresh `localStorage`; seeded defaults; pre-existing old profiles for migration; exported JSON fixtures |
| Cloud | Supabase test account + `schedule_sync` table with two controlled revisions; or mocked fetch layer |

### 2.2 Controlled test fixtures

- **Seed schedule:** "Blank" (empty) + "Computer Engineering" (9 classes, weeks 1–5: LNG321 Mon 09:30–12:30, MTH234 Tue 08:30–10:00, PHY10401 Tue 10:30–12:30, CPE231 Tue 13:30–17:30, GEN101 Wed 10:30–12:30, GEN231 Wed 13:30–16:30, CPE222 Thu 08:30–12:30, MTH234 Fri 08:30–10:00, PHY10401 Fri 11:30–12:30).
- **Sample exam raw (`SAMPLE_EXAM_RAW`):** header + 12 data rows → 4 valid exams after `NO EXAM-1` and dateless rows are filtered. Valid exams: PRE380 19/10/2569 13:00–16:00 LIB108 seat 58; CPE371 22/10/2569 13:00–16:00 CB2506 seat 5; CPE333 26/10/2569 13:00–16:00 CB2606 seat 15; CPE334 27/10/2569 13:00–16:00 CB2403 seat 47. Excluded: 5 `NO EXAM-1` rows (PRE380 26/10, CPE333 03/11, CPE334 06/11, PRE380 06/11, CPE371 07/11) and 3 dateless rows (CPE301, GEN232, GEN241). Valid count = 4.
- **Injection strings:** `<img src=x onerror=alert(1)>`, `<script>alert(1)</script>`, quotes/ampersands in code, title, subtitle, location, instructor, room, seat, remark.
- **Conflict fixtures:** local profile A/class 1 vs remote profile A/class 2; same-name different-ID profiles; local-only profile/class/exam; shared IDs with different fields; remote `revision = N+1`; local `lastKnownRevision = N`.
- **Dates for countdown/gap:** construct local timestamps for yesterday, today, tomorrow, +2 days, +5 days, same-day two exams, consecutive-day exams, and exam start > 3 hours ago.

---

## 3. Test case format

- **ID:** `TC-###` (L0: 001–009; Schedule: 010–030; Import/export: 031–039; Sync: 040–059; Exams: 060–079; PWA/UI/security: 080–099; Planned redesign: 100+).
- **State:** `Ready — CLI`, `Ready — browser`, `Ready — browser + Supabase`, `Blocked — planned feature`.
- **Requirement links:** use SRS IDs; every FR/NFR/BR must map to at least one TC (matrices in §4).

---

## 4. Test cases

### 4.1 Static, build, and architecture (L0)

| ID | Requirements | State | Steps / input | Expected result |
|---|---|---|---|---|
| TC-001 | NFR-010, NFR-012 | Ready — CLI | Run `npm run check`. | Exit code 0; no syntax errors reported for `src/app.js` or `src/service-worker.js`. |
| TC-002 | NFR-001, NFR-002, NFR-010, NFR-012 | Ready — CLI | Run `npm run build`. Inspect `package.json` and generated root files. | Exit 0; `app.min.js`, `styles.min.css`, `index.html`, `service-worker.js` regenerated; no runtime framework/dependency added; sizes remain in the same order of magnitude (baseline: `app.min.js` ≈68 KB, `styles.min.css` ≈28 KB, `index.html` ≈22 KB; recorded Sprint 2 final build: `app.min.js` 70,042 B, `styles.min.css` 41,563 B, `index.html` 20,176 B, `service-worker.js` 1,866 B). |
| TC-003 | NFR-012 | Ready — CLI | From source/root aligned at vN, run `npm run build:bump` (Sprint 1 recorded run started from source HTML `?v=10` / SW v13); inspect source and generated root `index.html` and `service-worker.js`. | Log reports next version `v(N+1)`; both `src/` and root HTML have `styles.min.css?v=next` and `app.min.js?v=next`; both `src/` and root SW have `schedule-maker-vnext`; source and root stay aligned across later plain `npm run build` runs. Recorded Sprint 1 result: v14 in `src/index.html`, `index.html`, `src/service-worker.js`, and `service-worker.js`. Recorded Sprint 2 result: v15 in all four files with plain `npm run build` keeping v15 aligned; deployed in commit `bc5a2d2` and served live at v15. |
| TC-004 | NFR-010, NFR-012 | Ready — CLI / review | Compare root `index.html`, `service-worker.js` against `src/` outputs; inspect `src/app.js` section headers. | Root artifacts match build outputs (no hand edits); all 13 required section headers exist in order; no new globals beyond existing module state. |

### 4.2 Schedule, profiles, and preferences (L2)

| ID | Requirements | State | Steps / input | Expected result |
|---|---|---|---|---|
| TC-010 | FR-001, BR-001 | Ready — browser | Clear `localStorage`; reload app. | Two profiles exist: "Blank" (active, no classes) and "Computer Engineering" (9 classes); `scheduleMaker.badgesMigrated.v1` is `"true"`; grid/agenda render Blank empty state. |
| TC-011 | FR-002, FR-033, BR-001 | Ready — browser | In Blank add a class; toggle 24h, dark, weekends; reload. | After reload the class and all three preferences persist; active profile remains the one selected; status shows "Saved locally" when signed out and online. |
| TC-012 | FR-002, FR-003, FR-006 | Ready — browser | Create profile (New); rename via prompt (confirm new name; then cancel; then empty/whitespace); duplicate active profile; switch profiles via select. | New profile is empty and active; rename updates name (cancel/blank keeps old); duplicate creates `"<name> (Copy)"` with same classes but fresh class IDs and becomes active; select switches active profile and re-renders; profiles listed alphabetically. |
| TC-013 | FR-003, BR-006 | Ready — browser | With 2+ profiles, delete active profile and confirm; then delete down to 1 profile and attempt delete. | Confirmed delete removes profile and activates first remaining; when only one profile remains, alert "At least one profile must remain." and nothing is deleted; cancel on confirm does nothing. |
| TC-014 | FR-004, FR-005, FR-006 | Ready — browser | Click Add class; inspect defaults; save with empty code; then enter code `TEST101 S1`, Monday 08:00–09:00 and save. | Dialog title "Add class"; defaults day Monday, 08:00–09:00, blue palette, badge None; delete button hidden; empty code alerts "Please enter Name + Section." and dialog stays; valid save adds block, closes dialog, persists, toasts implicitly via UI change. |
| TC-015 | FR-006, BR-004 | Ready — browser | Exercise invalid time pairs via import or DOM manipulation (and valid options via UI): 07:30 start, 18:00 end, 08:15 start, end = start, end < start; boundary 08:00–17:30. | Invalid times are rejected with alert ("Time must be within 08:00 to 17:30.", "Times must be in 30-minute steps.", or "End time must be after start time."); 08:00–17:30 saves; only 30-min-aligned options appear in selects. |
| TC-016 | FR-005, FR-006, FR-007, BR-006 | Ready — browser | Click an existing class; verify prefilled fields; edit code/time/fields and Save; reopen and choose Delete class, first cancel then confirm. | Prefill matches class; Delete button visible; save updates block/agenda; cancel keeps class; confirm removes class and closes dialog; toast/status pending updates. |
| TC-017 | FR-008, FR-009 | Ready — browser | Edit a class; pick several palette swatches; switch to Custom, set bg/border/text hex, save. Test all 24 palettes and one custom color on grid/agenda. | Palette selection highlighted with outline/selected and `aria-selected`; custom tab saves `{type:"custom"}`; block/agenda styles use new `--cbg/--cbor/--ctx`; colors persist on reload; invalid palette/hex in import falls back to blue (see TC-032). |
| TC-018 | FR-009, FR-010 | Ready — browser | Add classes with each badge (Major, General, Math, Science) and one without; use badge filter for each value. | Badges display as colored pills with matching category class; filter dims all non-matching classes (including badge-less) in both grid and agenda; hover raises opacity; "All categories" restores; filter not persisted across reload. |
| TC-019 | FR-011, NFR-004 | Ready — browser | At 1440/1024px and at 1023/768/375px with same profile. | ≥1024px shows grid only; <1024px shows agenda only; both show identical classes for visible days; no duplicate visible views. |
| TC-020 | FR-012, FR-006 | Ready — browser | On Computer Engineering profile with weekends shown, inspect grid; add/test class spanning 08:00–17:30; inspect block columns. | Grid has corner, 20 time headers from 08:00 to 17:30 in 30-min steps, 7 day labels (or 5 with weekends off), 20 drop cells per visible day; block spans its rounded slot range; blocks outside visible days are not rendered. |
| TC-021 | FR-013 | Ready — browser | With weekends enabled and classes on multiple days, inspect agenda (mobile width or CSS). | Visible days in Mon–Sun order; classes sorted by start time; empty days show "No classes. Drop one here."; rows show time range, code, badge/current badge, subtitle, location/professor; classes on hidden days absent. |
| TC-022 | FR-014 | Ready — browser | Start on a Saturday with weekends shown (e.g. add Saturday class); toggle "Show Sat/Sun" off; reload; toggle on. | Saturday/Sunday removed from grid, agenda, and day select when off; day select falls back to Monday if Saturday was selected; preference persists across reload; Sat/Sun classes reappear when on. |
| TC-023 | FR-015 | Ready — browser | Drag a class block to another day cell and to a different time cell; test near 17:30 boundary; drag over empty area/cancel. | On drag, block gets `.dragging`; valid cell shows `.drop-target`; drop changes day and start to cell slot, clamps start so end ≤17:30 while preserving duration; toast "`code` moved to `<Day>`"; save/render/sync triggered. |
| TC-024 | FR-015 | Ready — browser | At <1024px drag an agenda item onto another day heading/section; drop on same day; cancel drag. | Dropping on another day changes only day (time preserved); toast and persistence follow; drop styling clears after drag; `draggedClassId` resets. |
| TC-025 | FR-016 | Ready — browser | Set device clock or create a class covering current local time; observe grid/agenda; cross start boundary, end boundary, and wait/refresh via tab visibility or focus. | Only classes on today's weekday with `start <= now < end` have `.is-current`, `.current-badge` with `.pulse-dot` and NOW text; at exactly end time class is not current; highlight appears/disappears without full manual reload after 15 s / visibility / focus. |
| TC-026 | FR-017, FR-045 | Ready — browser | Toggle 24h in Schedule controls; inspect schedule times, exam tab toggle, exam times; toggle from Exam Tracker; reload. | Both toggles mirror same `prefs.time24`; grid headers/agenda/exam cards/banner switch between 12h AM/PM and 24h; preference persists. |
| TC-027 | FR-018 | Ready — browser | Toggle Dark on/off; reload. | `html` gets/loses class `dark`; checkbox reflects state; preference persists; (with redesigned CSS, see TC-103 for derived light mode). |
| TC-028 | FR-019, FR-020 | Ready — browser | With no modal/input focus press `A`, `E`, `I`, `?`, `Esc`; focus an input and press `A`; hold Ctrl/Meta/Alt and press `A`; open dialog and press `A`; open each modal and press `Esc`. | `A` opens Add class; `E` downloads export; `I` opens file chooser; `?` opens shortcuts dialog listing A/E/I/?/Esc; typing/modifiers suppress shortcuts; when any modal is open letter shortcuts are suppressed; `Esc` closes the open modal(s). |
| TC-029 | FR-021 | Ready — browser | Trigger actions that toast (move class, export, import, sign out, install, permission save, delete exam); inspect toast. | `#toast` has `role="status" aria-live="polite"`; message visible with `.show` for ~2.6 s then hides; latest message replaces prior timer. |
| TC-030 | FR-022 | Ready — browser | Seed `scheduleMaker.profiles.v1` with a profile named "Computer Engineering" and classes missing badges (prefixes LNG/GEN/MTH/PHY/CPE); remove `badgesMigrated` flag; reload; then modify no-badge class and reload again. | Missing badges are assigned General/General/Math/Science/Major by prefix; flag set to true; second reload does not re-run migration (any intentionally cleared badge remains cleared). |

### 4.3 Import / Export (L2)

| ID | Requirements | State | Steps / input | Expected result |
|---|---|---|---|---|
| TC-031 | FR-023, BR-008, NFR-011 | Ready — browser | Populate profiles/prefs/exams; click Export (and shortcut E). | JSON file downloads named `schedule-maker-YYYY-MM-DD.json`; contains `app:"Schedule Maker"`, `version:1`, `exportedAt` ISO, `profiles` array with all profiles/classes, `preferences`, `exams` array; valid JSON; toast "Schedules exported". |
| TC-032 | FR-024, FR-025, FR-027, BR-008 | Ready — browser | Import a valid export with 1–2 new profiles and classes of each color/badge type. | New profiles appended alongside existing (none deleted) with new IDs; first imported profile active; fields sanitized/truncated as specified; valid colors/badges preserved; toast "Schedule and exam data imported"; file input cleared. |
| TC-033 | FR-025 | Ready — browser | Attempt imports: >2 MB file; >100 profiles; profile with 501 classes; class with day 0/8, invalid time, missing code, class not object; invalid color values; invalid badge. | Each invalid import alerts "Could not import schedule: …" and adds no profiles from that file; valid palette/custom hex preserved; invalid colors fall back to blue; invalid badge becomes `""`; file input clears so same file can be retried. |
| TC-034 | FR-024, FR-026 | Ready — browser | Import legacy `{name, classes}` single profile; then import `{exams:[validExam, {noCode:true}]}`; then import `{exams: []}` or only invalid exams; then import profiles only. | Legacy profile imports as one new profile; exam-array import replaces current exams with sanitized valid exams and persists; empty/all-invalid exams array leaves existing exams unchanged; profiles-only import leaves exams unchanged. |

### 4.4 Accounts and cloud sync (L3)

*Supabase tests require a dedicated test account and controllable `schedule_sync` rows. Where no project is available, mock network calls in browser console/devtools. All sync tests assume a clean test account and documented table schema (see SDS §11 D-01/D-02).*

| ID | Requirements | State | Steps / input | Expected result |
|---|---|---|---|---|
| TC-040 | FR-029, FR-030 | Ready — browser | Open Account modal signed out; submit empty email, `abc`, `user@example.com`; test with Supabase CDN blocked. | Empty/no-@ email shows error "Please enter a valid email address."; valid email shows "Sending magic link..." then success message "Check your email for the magic link!" and clears input (or displays Supabase error); blocked client shows "Sign-in service is unavailable..." without crashing app. |
| TC-041 | FR-029, FR-031, FR-032 | Ready — browser + Supabase | Open magic link (signed in); inspect header/modal; click Sign Out; inspect storage. | Signed-in view shows email and status; header button shows email local part and title "Signed in as ..."; sign-out clears user, resets `lastKnownRevision=0`, removes revision key, stores pending `"false"`, shows "Saved locally"/"Offline", toasts "Signed out"; signed-out view returns. |
| TC-042 | FR-032, FR-033, FR-035, FR-042 | Ready — browser + Supabase | Fresh test account with no cloud row; sign in while online with local data. | Sync uploads full payload with `revision = 1`; local revision key `"1"`; pending flag `"false"`; status badges both show "Synced" with `.status-synced`. |
| TC-043 | FR-033, FR-034, FR-036, FR-042 | Ready — browser + Supabase | While signed in, add a class; observe status immediately and after ~500 ms; inspect cloud row. | Status briefly "Syncing…" then uploads with revision `max(localKnown, remote)+1`; cloud row contains new class; local revision updated; pending false; final status "Synced". |
| TC-044 | FR-036, FR-042 | Ready — browser + Supabase | Device A uploads revision 2; Device B (or same browser with cleared local) has local revision 1 and no pending changes; trigger sync. | No conflict modal; cloud data applied locally; `scheduleMaker.lastKnownRevision.v1` set to remote revision; status "Synced". |
| TC-045 | FR-037, FR-042, BR-002 | Ready — browser + Supabase | Local has pending/different data at local revision 1; cloud has revision 2 with different payload; trigger sync. | Conflict modal opens titled "Data Choice Required" with three choices (Upload this device / Use cloud copy / Merge schedules); both `#syncStatusBadge` and `#modalSyncStatus` read `Conflict` with `.status-conflict` (never stay `Syncing…` while the modal is open); localStorage and cloud row are not modified yet. |
| TC-046 | FR-038 | Ready — browser + Supabase | From TC-045 click "Upload this device". | Cloud row overwritten with local payload at `max(lastKnown, remote)+1`; local revision updated; pending false; status "Synced"; toast "Uploaded local schedules to cloud"; modal closes. |
| TC-047 | FR-039 | Ready — browser + Supabase | From TC-045 click "Use cloud copy". | Local `profiles/activeProfileId/prefs/exams` replaced by cloud payload; local revision = remote revision; pending false; status "Synced"; toast "Applied schedules from cloud"; modal closes. |
| TC-048 | FR-040, FR-041, BR-002 | Ready — browser + Supabase | From TC-045 click "Merge schedules" with fixtures: same profile ID with remote-only + local-only classes and same class ID differing fields; same-name different-ID profiles; local-only profile; conflicting prefs; overlapping and local-only exams. | Merged result applied locally and uploaded with next revision; same-profile classes union with remote winning duplicate keys; same-name local profile merged into remote matching profile; local-only profile added; active profile prefers local if present else remote; prefs local wins; exams union remote first + local-only; toast "Merged local and cloud schedules"; status "Synced"; modal closes. |
| TC-049 | FR-033, FR-043, BR-001, NFR-008, NFR-009 | Ready — browser | Signed in, go offline; edit state; wait; restore online (with pending and without pending); also signed out online/offline. | Offline sets status "Offline" and prevents network sync; saving offline still persists locally; online event with pending sets "Syncing…" and syncs; online without pending sets "Synced"; signed-out online shows "Saved locally", offline "Offline". |
| TC-050 | FR-028, FR-036, NFR-008 | Ready — browser | Simulate fetch error, upsert error, and thrown exception during sync (mock/fail network). | No uncaught error or UI break; fetch/upsert failure sets status "Saved locally"; exception sets "Saved locally" online or "Offline" offline; local data remains intact; pending state not incorrectly cleared on failed upload. |
| TC-051 | FR-034 | Ready — browser + Supabase | With pending flag `"true"` and signed in online, wait 15 s; click Sync Now. | Interval triggers sync and clears pending on success; Sync Now triggers immediate sync and shows "Syncing..." toast. |
| TC-052 | FR-044, FR-042, BR-002 | Ready — browser + Supabase | Trigger conflict modal; dismiss via Esc; trigger sync again and dismiss via backdrop; inspect local/cloud and status. | Modal closes and both copies unchanged; status stays `Conflict` with `.status-conflict` after dismissal; the next sync re-evaluates the revision/equality and reopens the modal if still unresolved. |
| TC-053 | FR-028 | Ready — browser | Block `window.supabase` / jsDelivr or force `createClient` throw; reload. | App renders and works locally; warning logged; sync disabled; status "Saved locally" online / "Offline" offline; Sign in button still wired and reports service unavailable. |

### 4.5 Exam Tracker (L1/L2)

| ID | Requirements | State | Steps / input | Expected result |
|---|---|---|---|---|
| TC-060 | FR-047, FR-048, FR-053, FR-054, BR-003 | Ready — browser | On Exam Tracker click Load Sample (or paste `SAMPLE_EXAM_RAW` and Parse & Save). | Exactly 4 exams parsed (the 5 `NO EXAM-1` rows and 3 dateless rows excluded); sorted chronologically; sample load replaces existing exams and persists; toast "Loaded 4 sample exams!"; parsed count toast on paste says "Successfully imported 4 exams!". |
| TC-061 | FR-047 | Ready — browser | Parse variants: tab-separated with header; 2+ space-separated; 7-lines-per-exam fallback; rows with <4 fields; header words; blank lines. | Headers skipped; tab and 2+ space rows parsed; fallback only used when primary finds 0 exams and ≥5 lines; <4-field rows ignored; no exception; valid exams returned chronologically. |
| TC-062 | FR-049, BR-005 | Ready — browser / console | Parse rows with dates `19/10/2569`, `19-10-2026`, `19.10.26`, `19/10/69`, and verify output fields/timestamp; test display. | BE 2569 → `ceYear 2026`, `beYear 2569`; CE 2026 → `ceYear 2026`, `beYear 2569`; `26` → 2026 CE / 2569 BE; `69` → 2069 CE / 2612 BE; timestamp is local 2026-10-19 at start time for the 2026 dates; weekday "Monday", `formattedDate "Mon, 19 Oct 2026"`, `formattedDateOnly "19 Oct 2026"`; separators `/ - .` accepted. |
| TC-063 | FR-050 | Ready — browser / console | Parse/format times: `13.00 - 16.00`, `9.00-12.00`, en dash `13:00–16:00`, em dash, `13.00 to 16.00`, overnight `23.00 - 01.00`, single hour, invalid/missing. | Normalized `HH:MM - HH:MM`; durations: 3 hours, 3 hours, 3 hours, 3 hours, 3 hours, 2 hours (wrap), 1 hour text "1 hour"/short "1 hr", invalid null; 12h display "1:00 PM - 4:00 PM"; 24h "13:00 - 16:00". |
| TC-064 | FR-051 | Ready — browser / console | Parse rows whose remark/title/room contain each keyword: OPEN BOOK, OPEN-BOOK, NO CHEAT, CLOSED BOOK, CLOSED-BOOK, A4, CHEATSHEET, CHEAT SHEET, FORMULA, none; combinations (e.g. CLOSED BOOK + A4). | Statuses/notes follow check order; `open_book` note "Open Book Exam"; closed note "Closed Book"; A4-family allowed with note = remark or "1 Page A4 allowed"; combinations resolve by priority (open book > closed > A4); none → unset/"". |
| TC-065 | FR-052 | Ready — browser / console | Parse rows with NO CALC, NO-CALC, WITHOUT CALC, SCIENTIFIC, CALCULATOR, CALC, none; combinations (NO CALC + SCIENTIFIC). | not_allowed "No Calculator" wins; scientific → allowed "Scientific Calculator"; calculator/calc → allowed "Calculator Allowed"; none → unset; combinations follow order. |
| TC-066 | FR-053 | Ready — browser | Save exam A; modify its cheatsheet/calculator via modals; paste raw again containing same `code_rawDate` with changed room/seat plus one new exam; parse. | Existing exam replaced with new parsed fields, but manual cheatsheet/calculator statuses+notes preserved; new exam appended; toast count equals parsed rows; sorted. |
| TC-067 | FR-056, FR-062, FR-063, FR-009 | Ready — browser | With sample exams and matching schedule profile, inspect cards; delete one exam (cancel then confirm); inspect passed exam. | Card shows delete button (aria-label), weekday/date/BE year, duration pill, countdown status class, code + badge when matched, title (or "No Title"), study-gap line, cheatsheet/calculator pills with correct symbol/text/class, meta grid Time/Duration/Room/Seat and Remark only when non-empty; delete cancel keeps, confirm removes/persists/toasts; past exams show `passed` countdown. |
| TC-068 | FR-057 | Ready — browser | Arrange exams: one started 4h ago, one started 1h ago, future ones; render. | Banner hidden if no exam within `now−3h` window; otherwise shows first exam with `timestamp >= now−3h`, with code/title/badge, weekday, date, formatted time + duration, room, seat (if any), countdown pill; that card has `.is-next`. |
| TC-069 | FR-058 | Ready — browser / console | Evaluate `getExamCountdown` for yesterday, 2 days ago, today, tomorrow, +5 days. | Texts: "1 day ago"/"N days ago" status `passed`; "Today" `today`; "Tomorrow (1 day)" `tomorrow`; "In 5 days" `upcoming`. |
| TC-070 | FR-059 | Ready — browser / console | Render exams with first exam in 5 days, 1 day, today, past; subsequent exams same day, next day, +2 calendar days, +3 calendar days. | First: "4 days to study until exams begin" (`first`), "Half a day to study before exams begin" (`tight`), "First exam is today" (`tight`), none when past. Subsequent: "Same day exam after X (no study day)" (`tight`), "Half a day to study after X" (`tight`), "1 day to study after X" (`tight`), "2 days to study after X" (`normal`). |
| TC-071 | FR-060, FR-062 | Ready — browser | Open cheatsheet modal on exam with unset; choose each option and save; reopen and edit custom note; cancel/backdrop/Esc. | Title/subtitle show exam code/title; active option matches stored status+note; selecting option updates active state and prefills note; save stores trimmed note (custom field if set else preset), persists, re-renders pill label, closes, toasts; cancel/backdrop/Esc discard changes. |
| TC-072 | FR-061, FR-062 | Ready — browser | Repeat TC-071 for calculator modal options and custom note. | Same behaviour with calculator field names; pill labels/symbols/styles match allowed/not_allowed/unset rules. |
| TC-073 | FR-043, FR-045, FR-055, BR-006 | Ready — browser | On empty exams inspect empty state; load exams; click Clear all (cancel then confirm); check count badge. | Empty: empty state visible, list/banner/clear hidden, count badge hidden, summary "Organize and track your upcoming exam schedule", paste + sample buttons work; populated: summary "N exams scheduled", badge visible with count; Clear all confirm clears list, persists, toasts "All exams cleared", returns to empty state. |
| TC-074 | FR-045 | Ready — browser | Click Schedule/Exam Tracker tabs; check ARIA/display; load exams and inspect count badge. | Clicked tab active with `aria-selected="true"`, other false; matching panel displayed and other hidden; schedule controls display flex on Schedule / none on Exams; count badge appears only when exams > 0 and equals count. |
| TC-075 | FR-064, FR-065, FR-009 | Ready — browser + console | With schedule profiles, test exam color/badge matching: direct match active profile; direct match other profile; department prefix; badge match; defaults for CPE/PRE, MTH, PHY/CHM/SCI, LNG/GEN, unknown; matching classes without badge; substring/base-code cases (`CPE333` vs `CPE333 S31`, `MTH234 S31`, section suffixes). | Color follows precedence 1→5 and returns palette IDs as specified; badge returns first matched class badge or "" with profile ordering described in SDS §6.5; cards/banner carry resolved `--cbg/--cbor/--ctx` and matching `category-badge--*`. |
| TC-076 | FR-046 | Ready — browser | Open Paste Exam Schedule; test empty submit; paste non-exam text and submit; click Insert Sample; test cancel/backdrop/Esc. | Dialog opens with empty focused textarea; empty alerts "Please paste your raw exam schedule text first."; text with no exams alerts no-valid-dates note and modal stays; Insert Sample fills textarea with sample; cancel/backdrop/Esc close the modal without saving. |
| TC-077 | FR-017, FR-045 | Ready — browser | In exam tab toggle 24h; navigate to Schedule tab. | Exam cards/banner times switch format; Schedule controls toggle and schedule times match; preference saved. |

### 4.6 PWA, responsive, accessibility, and security (L2/L4)

| ID | Requirements | State | Steps / input | Expected result |
|---|---|---|---|---|
| TC-080 | FR-068, FR-071 | Ready — CLI/browser | Inspect `manifest.webmanifest`, `src/index.html` head/footer, icons; load page and check DevTools Application manifest. | Manifest has name/short_name/start_url/scope/display/theme/background + 192/512 maskable icons that resolve; HTML links manifest and icons; footer displays "V2.8.0" matching `package.json`. |
| TC-081 | FR-066 | Ready — browser | Clear site data; load online; inspect DevTools Application → Service Workers/Cache Storage. | SW registers and activates; cache contains `schedule-maker-vN` with all 7 ASSETS; old caches deleted on activate; clients claimed. |
| TC-082 | FR-066, NFR-009, BR-010 | Ready — browser | After TC-081, set Network offline; reload; test schedule/exam local operations; optionally block CDN/font requests. | Page loads from SW cache (HTML/CSS/JS), app renders and local features work offline; if `window.supabase` is unavailable, app still renders and reports local/offline status. |
| TC-083 | FR-067, NFR-009 | Ready — browser | With an existing controller (first visit complete), deploy a change with a bumped cache version, wait for update/reload, check console and reload count; also verify a fresh first visit. | SW handles `{type:"SKIP_WAITING"}` via a `message` listener calling `self.skipWaiting()`; new worker installs/activates and Cache Storage switches from old to new `schedule-maker-vN`; page reloads once on update with an existing controller and first visit does not reload-loop; no page/console message errors. Recorded Sprint 1: controlled v15→v16 update kept one controller/active worker, cache switched v15→v16, load count 1→2→2, zero console errors. |
| TC-084 | FR-068 | Ready — browser (Chromium/Edge) | Load over HTTPS/localhost in supported Chromium; wait for install prompt; click Install app; accept/dismiss prompt; simulate `appinstalled`. | Install button hidden initially, appears on `beforeinstallprompt`, prompts on click, hides and clears deferred prompt; `appinstalled` hides button and toasts "Schedule Maker installed"; other browsers simply keep button hidden. |
| TC-085 | FR-069, FR-070, FR-020, NFR-005 | Ready — browser | Keyboard/screen-reader smoke: open each modal (class, shortcuts, account, conflict, exam import, cheatsheet, calculator); inspect roles/aria; Tab through dialog; press Enter/Space on class block/agenda item/swatch/badge; emulate reduced motion. | Each dialog has `role=dialog`, `aria-modal=true`, `aria-labelledby` resolving to title, `aria-hidden` toggled; backdrop/Esc close; class blocks/agenda items focusable with descriptive aria-label and Enter/Space opens edit; swatch/badge controls have button/radio semantics; focus-visible outline visible; reduced-motion disables animations. Record gaps: no focus trap/restore, no keyboard move action (D-08). |
| TC-086 | NFR-003, NFR-004 | Ready — browser | Load at 375, 768, 1024, 1440px widths (and 520/640 boundary) in Chrome, Edge, Firefox, Safari; check header controls, grid/agenda, modals, exam cards. | No horizontal page overflow or clipped controls; controls wrap; grid shown ≥1024, agenda <1024; forms/shortcut list/swatches adapt at ≤640/≤520; core flows usable in all evergreen browsers. |
| TC-090 | NFR-006 | Ready — browser | Create class/exam data containing injection payloads in code, subtitle, location, instructor, exam title/room/seat/remark; import a JSON containing escaped/HTML payloads. | Payloads render as literal text; no script execution, alert, or DOM injection; no unescaped interpolation in `innerHTML`; attributes such as aria-label/title safe. |
| TC-091 | NFR-006, BR-007 | Ready — CLI/review | Search repo for secrets (`service_role`, JWT role `service_role`, private keys, personal tokens); inspect `src/app.js` constants. | Only public Supabase URL + anon key present; no private keys/service tokens/session tokens committed; README/AGENTS note public anon key by design. |
| TC-092 | NFR-007 | Ready — browser | Inspect Network requests during load and while signed out (no sync). | No analytics/beacons; network calls limited to own host (app assets), Google Fonts, jsDelivr Supabase script; Supabase calls occur only when auth/sync is active. |
| TC-093 | NFR-001, NFR-002 | Ready — CLI/review | Inspect `package.json`/source imports; measure initial load and built asset sizes on throttled connection. | No framework runtime/bundler; only devDependencies terser/clean-css-cli + CDN Supabase; first render does not wait for Supabase (init after `render()`); load acceptable; note actual sizes. |
| TC-094 | FR-037, FR-044, NFR-008 | Ready — browser/console | In a temporary browser/console harness (no test runner added), compare payloads via `isDataDifferent()`/`canonicalStringify()`: nested object keys reordered; a value changed; array order changed; an object property with `undefined` value; an undefined array entry versus `null`; then mock a newer remote revision 2 containing reordered-equal data and trigger sync. | Reordered nested objects compare equal (`isDataDifferent` false); changed values and array order compare different; undefined object properties are skipped; undefined array entries equal `null`. Mock sync does not open the conflict modal: status `Synced`, local revision updated to 2, pending false, no upsert. |
| TC-095 | FR-032, FR-033, FR-036, FR-042, NFR-008 | Ready — browser | Override `localStorage.setItem` (and/or `removeItem`) to throw; add/edit a class (`save`), save exam changes (`saveExams`), import with exams, resolve a conflict with Upload local / Use cloud / Merge, and sign out; then restore storage and save again. | No uncaught exception; error toast "Couldn't save changes in this browser."; both badges read `Not saved` with `.status-not-saved` and remain sticky across later status updates until a successful save; pending flag does not become `"true"` and revision does not advance (or is restored/removed) on failed tracking writes; no success toast or `Synced`/`Saved locally` claim; after storage recovers, the next successful save sets pending `"true"` and clears `Not saved`. |

### 4.7 Redesign test cases (`specs/ui-redesign-dark.md`)

These cases verify NFR-014–NFR-018 and BR-009. The **Sprint 2 token/theme/shell/Schedule/modal scope is verified, deployed in `bc5a2d2`, and live-verified** (evidence in §6.3, 2026-12-26); exam-card/banner/pill restyling and inner non-class dialog content remain **Sprint 3**, and focus trap/keyboard move remains **Sprint 4** (`D-08`).

| ID | Requirements | State | Steps / input | Expected result |
|---|---|---|---|---|
| TC-100 | NFR-014, BR-009 | Ready — browser (Sprint 2 scope verified; exam-card surfaces Sprint 3) | Load in dark mode; inspect computed styles/tokens across header, containers, modals, grid, agenda, exam cards. | Canvas background `#040506`; elevated surfaces only `#07080a`, `#111214`, `#1b1c1e` (no old `#0f172a`/`#1e293b` bands or lighter gray bands); token system defined on `:root`/`html.dark`. Sprint 2 result: dark body bg `rgb(4, 5, 6)`, token block on `:root`/`html.dark`, old values absent from `src/styles.css`; exam-card rules tokenized for theme compatibility only, full restyle pending Sprint 3. |
| TC-101 | NFR-015, BR-009 | Ready — browser (Sprint 2 scope verified) | Inspect accent usage, primary buttons, cards/popovers, CSS for `!important` and outer card shadows. | Coral `#ff6363` only on badge/selected/countdown/active accents — not body text or general borders; primary buttons Mist `#e6e6e6` fill + Iron `#454647` text; elevated cards use inset key stack (top white inset + hairline ring + dark bottom inset), no outer drop shadows; no `!important` outside a documented exception (target: zero). Sprint 2 result: dark primary computed `rgb(230, 230, 230)`/`rgb(69, 70, 71)`; `.class-block` computed inset key stack with no outer shadow; zero `!important`; zero coral text elements; coral reserved for live/selected/focus accents. |
| TC-102 | NFR-016, BR-009 | Ready — browser (Sprint 2 scope verified) | Inspect typography, spacing, metadata font usage. | Inter for body/controls/headings with allowed scale (56px/400 hero signature permitted, no negative letter-spacing on large text); monospace only for metadata; paddings/gaps/margins on 8px grid (8/12/16/24/32/40). Sprint 2 result: computed body/card font `Inter, ...`; no negative `letter-spacing`; static audit `spacingBad: 0`; `--font-mono` limited to `.exam-count-badge`, `.agenda-time`, `.shortcut-list span`, `.app-footer`, `.raw-exam-textarea`. |
| TC-103 | NFR-017, NFR-005, BR-009 | Ready — browser (Sprint 2 scope verified; exam cards/dialogs Sprint 3) | Toggle light/dark; inspect all 24 swatches and custom colors in dark; run DOM class contract checks; regression-test class modal, grid, agenda, exams, modals, sync UI. | Light mode is coherent derived variant (inverted near-white surfaces, off-white canvas, same coral/Inter), no mixing light/dark bands; all 24 palettes + custom colors render readable on dark; all classes in SDS §7.2 remain present and `--cbg/--cbor/--ctx` still drive styling; existing behavior preserved. Sprint 2 result: light tokens (`bg #f1f1f1`, `surface #fafafa`) vs dark (`bg #040506`, surfaces `#07080a/#111214/#1b1c1e`), toggle persists across reload; 25-color audit (24 palettes + custom) min contrast 4.58 light / 11.49 dark for text and 13.85/17.05 for badges with zero overflow; `.class-block`/`.agenda-item` still consume `--cbg/--cbor/--ctx`; regression passed (class CRUD, color picker, profiles, badge filter, drag/drop, toggles, shortcuts, toast, modal DOM contract, `.is-hidden` states). Exam-card restyle and inner non-class dialog content remain Sprint 3. |
| TC-104 | NFR-018, NFR-004, BR-009 | Ready — browser (Sprint 2 scope verified; exam-tab styling Sprint 3) | Run `npm run check`, `npm run build`; open redesigned app at 375/768/1024/1440px; walk antislop Delivery Gate with `DESIGN.md`. | Check/build pass; grid on desktop, agenda on mobile; no layout shift or clipped controls at all four widths; banner/cards/study-gap/cheatsheet/calculator pills styled with dark/coral variants; Delivery Gate recorded (every technique has stated purpose; passes uniqueness/liveliness check). Sprint 2 result: check exit 0, build success at v15; zero page overflow at 375/768/1024/1440 with grid ≥1024 / agenda <1024, long-text wrap, modal fit/scroll at 375, reduced-motion static states; Delivery Gate PASS (full report in `specs/ui-redesign-dark.md`) with Design Read ENERGY 2 / RHYTHM 1 / MOTION 1. Full exam-tab dark/coral restyle remains Sprint 3. |

---

## 5. Requirement traceability matrices

### 5.1 Functional requirements → test cases

| Requirements | Test cases |
|---|---|
| FR-001 | TC-010 |
| FR-002 | TC-011, TC-012 |
| FR-003 | TC-012, TC-013 |
| FR-004 | TC-014 |
| FR-005 | TC-014, TC-016 |
| FR-006 | TC-012, TC-014, TC-015, TC-016 |
| FR-007 | TC-016 |
| FR-008 | TC-017 |
| FR-009 | TC-017, TC-018, TC-067, TC-075 |
| FR-010 | TC-018 |
| FR-011 | TC-019, TC-086 |
| FR-012 | TC-020 |
| FR-013 | TC-021 |
| FR-014 | TC-022 |
| FR-015 | TC-023, TC-024 |
| FR-016 | TC-025 |
| FR-017 | TC-026, TC-077 |
| FR-018 | TC-027 |
| FR-019 | TC-028 |
| FR-020 | TC-028, TC-085 |
| FR-021 | TC-029 |
| FR-022 | TC-030 |
| FR-023 | TC-031 |
| FR-024 | TC-032, TC-034 |
| FR-025 | TC-032, TC-033 |
| FR-026 | TC-034 |
| FR-027 | TC-032 |
| FR-028 | TC-050, TC-053 |
| FR-029 | TC-040, TC-041 |
| FR-030 | TC-040 |
| FR-031 | TC-041 |
| FR-032 | TC-041, TC-042, TC-095 |
| FR-033 | TC-042, TC-043, TC-049, TC-095 |
| FR-034 | TC-043, TC-051 |
| FR-035 | TC-042 |
| FR-036 | TC-043, TC-044, TC-050, TC-095 |
| FR-037 | TC-045, TC-094 |
| FR-038 | TC-046 |
| FR-039 | TC-047 |
| FR-040 | TC-048 |
| FR-041 | TC-048 |
| FR-042 | TC-042, TC-043, TC-044, TC-045, TC-046, TC-047, TC-048, TC-052, TC-095 |
| FR-043 | TC-049 |
| FR-044 | TC-045, TC-052 |
| FR-045 | TC-026, TC-073, TC-074 |
| FR-046 | TC-076 |
| FR-047 | TC-060, TC-061 |
| FR-048 | TC-060, TC-061 |
| FR-049 | TC-062 |
| FR-050 | TC-063 |
| FR-051 | TC-064 |
| FR-052 | TC-065 |
| FR-053 | TC-060, TC-066 |
| FR-054 | TC-060 |
| FR-055 | TC-073 |
| FR-056 | TC-067 |
| FR-057 | TC-068 |
| FR-058 | TC-069 |
| FR-059 | TC-070 |
| FR-060 | TC-071 |
| FR-061 | TC-072 |
| FR-062 | TC-067, TC-071, TC-072 |
| FR-063 | TC-067, TC-073 |
| FR-064 | TC-075 |
| FR-065 | TC-075 |
| FR-066 | TC-081, TC-082 |
| FR-067 | TC-083 |
| FR-068 | TC-080, TC-084 |
| FR-069 | TC-085 |
| FR-070 | TC-085 |
| FR-071 | TC-080 |

### 5.2 Non-functional requirements → test cases

| Requirement | Test cases / verification |
|---|---|
| NFR-001 | TC-002, TC-093 |
| NFR-002 | TC-002, TC-093 |
| NFR-003 | TC-086 |
| NFR-004 | TC-019, TC-086, TC-104 |
| NFR-005 | TC-085, TC-103 |
| NFR-006 | TC-090, TC-091 |
| NFR-007 | TC-092 |
| NFR-008 | TC-045–TC-053, TC-094, TC-095 |
| NFR-009 | TC-049, TC-082 |
| NFR-010 | TC-001, TC-002, TC-004 |
| NFR-011 | TC-031, TC-032, TC-033 |
| NFR-012 | TC-001, TC-002, TC-003 |
| NFR-013 | This STS traceability + gate; no automated suite yet (gap D-06) |
| NFR-014 | TC-100 |
| NFR-015 | TC-101 |
| NFR-016 | TC-102 |
| NFR-017 | TC-103 |
| NFR-018 | TC-104 |

### 5.3 Business rules → test cases

| Requirement | Test cases |
|---|---|
| BR-001 | TC-010, TC-011, TC-049 |
| BR-002 | TC-045, TC-046, TC-047, TC-048, TC-052 |
| BR-003 | TC-060 |
| BR-004 | TC-015 |
| BR-005 | TC-062 |
| BR-006 | TC-013, TC-016, TC-073 |
| BR-007 | TC-091 |
| BR-008 | TC-031, TC-032 |
| BR-009 | TC-100, TC-101, TC-102, TC-103, TC-104 |
| BR-010 | TC-082 |

---

## 6. Known failures / gaps and verification backlog

No automated test suite is configured yet; the following register tracks gaps from `docs/SDS.md` §11. Sprint 1 resolved `D-01`, `D-03`, `D-04`, `D-05`, `D-09`, and `D-11`; Sprint 2 (deployed in `bc5a2d2`, 2026-12-26) partially resolved `D-07` and `D-12` for the shell/Schedule scope and kept `D-05` at v15; the remaining rows stay open. Executed Sprint 1 evidence is recorded in §6.2 and Sprint 2 evidence in §6.3.

| Gap / Defect | Related TC / requirement | Action |
|---|---|---|
| **Resolved (Sprint 1)** — D-01: `src/AGENTS.md` and SDS now document the `user_id` single-row `schedule_sync` contract (`data` holds all profiles); code matches. | TC-040–TC-048 (sync setup) | No action for docs/code contract; live table PK/unique/RLS remains under D-02. |
| **Open** — D-02: `.upsert({user_id,...})` relies on conflict target being `user_id`; no `onConflict` passed. | TC-042, TC-043, TC-046, TC-048 | Verify PK/unique constraint and RLS in Supabase; add integration test; fix if needed. |
| **Resolved (Sprint 1)** — D-03: Conflict detection sets both badges to `Conflict`/`.status-conflict`; dismiss keeps `Conflict`; next sync reopens; choices finish on real status; unused state removed. | TC-045, TC-052 | No action. |
| **Resolved (Sprint 1)** — D-04: SW `message` listener handles `{type:"SKIP_WAITING"}`. | TC-083 | No action. |
| **Resolved (Sprint 1/2)** — D-05: source/root versions aligned at v15 (Sprint 2; Sprint 1 recorded v14), deployed in `bc5a2d2`; `build:bump` writes bumped values to source and root and plain `build` keeps them aligned. | TC-003 | No action; bump and commit source + root artifacts together on shipping changes. |
| **Open** — D-06: No automated tests/CI. | All TCs | Get approval for runner (`node:test` + Playwright) and optional GitHub Actions workflow; convert L1 cases to automated tests first. |
| **Partially resolved (Sprint 2)** — D-07: token system, derived light theme, shell, Schedule grid/agenda/badges/class modal/color picker implemented, deployed in `bc5a2d2`, and live-verified; 17/20 `specs/ui-redesign-dark.md` boxes checked; Delivery Gate PASS. Exam Tracker dark/coral restyle and inner non-class dialogs remain Sprint 3. | TC-100–TC-104 | Sprint 3 restyles Exam Tracker surfaces/dialogs and completes remaining TC-100–TC-104 items. |
| **Open** — D-08: No modal focus trap/restore; drag has no keyboard move alternative. Not changed in Sprint 2 (out of scope). | TC-085 | Sprint 4: add focus management and keyboard-accessible move controls or document accepted limitation. |
| **Resolved (Sprint 1)** — D-09: guarded storage helpers catch quota/security errors, toast + sticky `Not saved`, restore/withhold tracking flags. | TC-095 | No action. |
| **Open** — D-10: Merge is union; deletions can resurrect across devices/merge. | TC-048 | Confirm acceptable business semantics (FR-041) or design tombstones. |
| **Resolved (Sprint 1)** — D-11: canonical key-order-insensitive equality in `isDataDifferent()`. | TC-044, TC-045, TC-094 | No action. |
| **Partially resolved (Sprint 2)** — D-12: reduced-motion `!important` removed (motion only in `prefers-reduced-motion: no-preference`, verified at 1440/375 in deployed `bc5a2d2`); manual version sync (footer `V2.8.0` / `package.json` 2.8.0) remains open for Sprint 4. | TC-085, TC-104, TC-080 | Sprint 4 version checklist and release bump. |

### 6.1 First automation targets (when runner is approved)

1. `parseRawExamSchedule` with `SAMPLE_EXAM_RAW` and fixtures (TC-060–TC-065).
2. `getExamCountdown` / `getStudyGapInfo` (TC-069, TC-070).
3. `cleanImportedClass` / `cleanImportedExam` / `importSchedules` validation (TC-032–TC-034).
4. `mergeScheduleData` / `isDataDifferent` (TC-048, TC-094).
5. `getColorForCourse` / `getBadgeForCourse` precedence (TC-075).
6. Browser E2E smoke: load → add class → reload persistence → export/import → load sample exams → tabs → viewport screenshots (TC-010, TC-014, TC-016, TC-019, TC-031, TC-060, TC-086).

### 6.2 Executed verification evidence (Sprint 1, 2026-12-25)

These checks were run in the working tree using the built root app; no automated test runner or npm dependency was added.

| Check | Command / method | Result |
|---|---|---|
| Static/build | `npm run check`; `npm run build`; `npm run build:bump` (first run from source `?v=10`/SW v13) | `check` exit 0; `build` success; bump produced **v14** in source and root (`?v=14` HTML, `schedule-maker-v14` SW). |
| Inline-style audit | `rg -n "style=" src/index.html` | Zero matches. JS inline styles limited to grid placement, `classStyle()` custom properties, and palette swatch preview. |
| Browser smoke | Playwright Chromium, built root app served locally, 1440/768/375px | No page/console errors; no horizontal overflow; grid ≥1024 / agenda <1024; seeded Blank + Computer Engineering profiles render; status `Saved locally`. Screenshots captured at `C:/TEMP/opencode/schedule-smoke-1440.png` and `schedule-smoke-375.png`. |
| UI regression | Playwright: CE profile 9 blocks/agenda items; modals, palette/custom colors (24 swatches), badges/filter, profile actions, tabs, exam empty/sample/import/delete/clear, shortcuts, dark mode, auth views | All passed with no page/console errors. Future-dated exam probe showed `.next-exam-banner` visible (`display:flex`, 863×87) with custom properties and matching `.exam-card.is-next`, count badge `1`. |
| Storage failure (TC-095) | Browser harness overriding `localStorage.setItem` to throw across add class, exams, import, conflict upload/use-cloud/merge, sign-out; then restoring storage | Toast "Couldn't save changes in this browser."; both badges `Not saved` with `.status-not-saved`; pending stayed `"false"`; revision stayed/rolled back to previous value; offline/online status updates did not overwrite failure status; recovery save cleared failure and set pending `"true"`; no uncaught exceptions. |
| Canonical equality (TC-094) | Temporary browser harness against `canonicalStringify()`/`isDataDifferent()` plus controlled mock sync | Reordered nested objects equal (`isDataDifferent` false); changed value and changed array order differ; undefined object property skipped; undefined array entry equal to `null`. Mock rev2 reordered-equal payload → no modal, `Synced`, revision `"2"`, pending `"false"`, no upsert. |
| Conflict flow (TC-045/TC-046/TC-047/TC-048/TC-052) | Controlled browser Supabase mock with rev2 remote fixture | Conflict open: both badges `Conflict`/`.status-conflict`, copies untouched. Escape dismiss kept `Conflict`; next sync reopened. Use cloud → `Synced`, toast "Applied schedules from cloud", revision `"2"`, pending `"false"`. Upload local → upsert `user_id:"user-1"`, rev 3, `Synced`, toast "Uploaded local schedules to cloud", revision `"3"`. Merge → union profiles (`Remote Only`/`Local Only`), remote wins shared class, local prefs win, rev 3, `Synced`, toast "Merged local and cloud schedules". Storage-failure branches stayed `Not saved` with no success toast and revision unchanged/rolled back. |
| Service worker (TC-083) | Isolated copy served at `http://127.0.0.1:4174/` | First visit: controller active, cache `schedule-maker-v14`, 1 load; `SKIP_WAITING` postMessage produced no errors. Update to v15 observed (cache `schedule-maker-v15`). Controlled v15→v16 update: before/after single controlled active worker, cache switched to `schedule-maker-v16`, no waiting/installing worker, load count `1 → 2 → 2` (single reload, no loop), zero page/console errors. |
| Live deployment (Gate 4) | GitHub Pages `https://muhammad-asad-aziz.github.io/University-Schedule/` in Chromium at 1440×900 and 375×812 | Served `styles.min.css?v=14`, `app.min.js?v=14`, and `service-worker.js` (`schedule-maker-v14` + `SKIP_WAITING`), all HTTP 200. Service worker active (`activated`, no waiting/installing), sole cache `schedule-maker-v14`; seeded profiles render, CE profile shows 9 blocks / 9 agenda items, grid at 1440 and agenda at 375, no horizontal overflow, status `Saved locally`, zero console errors or warnings. |

### 6.3 Executed verification evidence (Sprint 2, 2026-12-26)

These checks were run against the built root app served locally at `http://127.0.0.1:4173/index.html` in Chromium via Playwright; verification scripts live only under `C:/TEMP/opencode/`. No automated test runner or npm dependency was added. Sprint 2 was subsequently committed as `bc5a2d2`, pushed to `origin/main`, and verified live on GitHub Pages (live row below).

| Check | Command / method | Result |
|---|---|---|
| Static/build (v15) | `npm run check`; `npm run build`; size and grep inspection | `check` exit 0; `build` success; source and root aligned at v15 (`styles.min.css?v=15`, `app.min.js?v=15`, `schedule-maker-v15`). Sizes: `styles.min.css` 41,563 B, `app.min.js` 70,042 B, `index.html` 20,176 B, `service-worker.js` 1,866 B, `src/styles.css` 51,537 B. `rg -n "!important" src/styles.css` zero matches; `rg -n "style=" src/index.html` zero matches; old values `#0f172a`, `#1e293b`, `#60a5fa`, `#2563eb`, `#f9fafb` absent from `src/styles.css`. |
| CSS/token/motion audit | `node C:/TEMP/opencode/audit-s2.mjs` | `fail: []`; raw colors 40 all within token block; `spacingBad: 0`; `motionOccurrences: 9`, `motionOutside: 0`, `reducedBlockLines: 0`; versions `htmlCss`, `htmlJs`, `sw`, `srcCss`, `srcSw` all `15`. |
| Theme, tokens, type, elevation (runtime) | Playwright Chromium at 1440px, fresh localStorage, built root app | Default light (`html` without `.dark`, body bg `rgb(241, 241, 241)`); enabling dark sets `html.dark`, body bg `rgb(4, 5, 6)`, persists across reload. Body and `.class-block` computed font `Inter, ...`; dark `#addClassBtn` computed bg `rgb(230, 230, 230)` / text `rgb(69, 70, 71)`; `.class-block` computed box-shadow is the inset key stack (`rgba(255, 255, 255, 0.05) 0px 1px 0px 0px inset, rgba(255, 255, 255, 0.25) 0px 0px 0px 1px, rgba(0, 0, 0, 0.2) 0px -1px 0px 0px inset`) with no outer shadow; `meta[name="theme-color"]` remains `#2563eb` (deferred); zero console/page errors. No negative `letter-spacing`; `--font-mono` only on `.exam-count-badge`, `.agenda-time`, `.shortcut-list span`, `.app-footer`, `.raw-exam-textarea`. |
| 25-color contrast/layout audit | Playwright: CE profile + classes covering all 24 palettes and custom `#101820/#3b82f6/#dbeafe`; 1024/1440 grid, 375 agenda, light and dark | 1024 light: 25 blocks, min width 68.1px, min badge margin 0.92px, max scroll overflow 0, no badge/page overflow; code/subtitle/sub min contrast 4.64 (Amber), badge 13.85. 1024 dark: code 14.34, subtitle/sub 11.49, badge 17.05. 1440 light: min width 87.2px, min badge margin 16.02px, scroll overflow 0; code/subtitle/sub 4.64, badge 13.85. 1440 dark: code 14.34, subtitle/sub 11.49, badge 17.05. 375 light: 25 agenda items, no page overflow; code/subtitle/meta 4.64, time 4.58, badge 13.85. 375 dark: code 14.34, subtitle/meta 11.49, time 15.4, badge 17.05. |
| Current class, narrow grid, reduced motion | Fake clock Friday 2026-12-25 11:45; widths 1024/1100/1152/1199/1200/1280/1440; reduced-motion emulation at 1440 and 375 | `.is-current` on grid block and agenda item for `PHY10401 S31`; NOW badge coral `rgb(255, 99, 99)` on ink `rgb(4, 5, 6)`, pulse dot ~6px; focus/visibility refresh clears and restores. Zero scroll overflow at all widths; positive NOW-badge margins (1024 compact: card padding 8px, NOW padding 0, width 43.8px, margin 12.27px; ≥1200: NOW padding `0 8px`, width 59.8px). Container query `@container (max-width: 80px)` collapses badge horizontal padding while keeping chip background/ring. Reduced motion: blocks visible, animation `none`/`0s`, badge `display: flex`, toast opacity 1 / transition `0s`; no-preference at 375 still runs `.is-current` animations. Motion only inside `prefers-reduced-motion: no-preference`; no `!important`. |
| Regression, responsive, modal | Playwright click-through at 1440/1024/768/375 in light and dark | Default light/toggle/profile select; CE 9 blocks/9 agenda items; badge filter dim/hover; profile new/rename/duplicate/delete; `A` add class; badge picker state/`aria-checked`; swatch selection; edit prefill + custom color persistence; delete class cancel/accept; shortcuts `?`/Esc/button; 24h/weekend toggles + persistence; grid drag to Monday 14:00 with `.dragging`/`.drop-target`/toast/persistence; export `E` download + toast; agenda badge filter; agenda drag Friday→Thursday with opacity 0.45, `.drop-target`, persistence, toast, auto-hide; no page overflow at 375/768/1024/1440; 1024 breakpoint shows grid ≥1024 / agenda below; long text wraps at 375 agenda and 1440 grid (block height 282px, children inside, rows `48px 298.281px 145.625px 120px 120px 120px`). Focus-visible light `solid 2px rgb(194, 59, 59)` offset 2px, dark `solid 2px rgb(255, 99, 99)`. Modal at 375/1440: `role="dialog"`, `aria-modal="true"`, `aria-labelledby="classModalTitle"`, backdrop, 24 swatches with ring/`✓`, custom tab 3 inputs; 375 dark dialog rect `{x:8,y:8,w:344,h:796}` scrolls with `scrollTop: 0`, no horizontal overflow; swatch names readable light (min 15.18 Indigo) and dark (min 13.83 Blue). Zero console/page errors. |
| Exam-tab token smoke, hidden states | Playwright: account modal, sample exams, future-dated exam fixture, tabs/panels/delete-button state probes at 1440 and 375 | Status `Saved locally`; account modal `role="dialog"`, `aria-modal="true"`, fits; sample load renders 4 cards, 3 study-gap rows, 4 cheatsheet + 4 calculator pills, summary `4 exams scheduled`; future-dated fixture shows banner (`display: flex`) and count badge; `.is-hidden` computes `display: none` for panels, tab panes, delete button, exams empty/list/banner/count, and custom-color tab, while visible panels render; 375 exams view no page overflow and zero offscreen controls. Full exam visual restyle remains Sprint 3. |
| Antislop Delivery Gate | Full gate walked against `DESIGN.md`; report in `specs/ui-redesign-dark.md` | PASS with Design Read "personal timetable workspace for a university student, Raycast-derived dark power-tool language, dial ENERGY 2 / RHYTHM 1 / MOTION 1"; all four blocks pass; reasons recorded for key shadow, coral accent, course-color mixing, course stripe, neutral badge chips, entrance/pulse motion, container query, monospace metadata, modal backdrop blur, derived light theme. Pre-existing Supabase CDN script in head noted as a Sprint 4 perf follow-up. |
| Screenshots | `C:/TEMP/opencode/shots/` | Final schedule/modal/current screenshots captured and reviewed: `final-light-1440.png`, `final-dark-1440.png`, `final-light-1024.png`, `final-dark-1024.png`, `final-light-375.png`, `final-dark-375.png`, `final-light-375-modal.png`, `final-dark-375-modal.png`, `current-1024.png`; `final-exams-375.png` captured as the Sprint 3 baseline. |
| Gate 3 deploy / live verification | Commit `bc5a2d2` pushed to `origin/main`; GitHub Pages `https://muhammad-asad-aziz.github.io/University-Schedule/` checked in Chromium at 1440×900 and 375×812 | Pre-deploy `npm run check` passed, `npm run build` succeeded, `audit-s2.mjs` returned `fail: []` with all versions v15, doc checkers passed. Live site served `styles.min.css?v=15`, `app.min.js?v=15`, and `service-worker.js` v15 with HTTP 200; zero console/page errors and no failed requests. Default light body `rgb(241, 241, 241)`; seeded `Blank` and `Computer Engineering` profiles; CE 9 grid blocks / 9 agenda items; 1440px grid visible with no overflow; 375px agenda 9 visible items with no overflow; dark toggle persisted after reload (`html.dark`, body `rgb(4, 5, 6)`, `#addClassBtn` `rgb(230, 230, 230)` bg / `rgb(69, 70, 71)` text, inset key shadow stack); service worker activated with cache `schedule-maker-v15`, no waiting/installing worker. |
| Minimal source deviations | `git diff -U2 -- src/app.js src/index.html src/service-worker.js`; section-header check | `src/app.js` contains only two changes: grid rows `48px repeat(${days.length}, minmax(120px, auto))` (prevents card clipping) and `beginDrag()` capturing `const block = event.currentTarget` before `requestAnimationFrame` (fixes pre-existing drag null `classList` TypeError). `src/index.html` and `src/service-worker.js` change only the cache version to v15. All 13 `src/app.js` section headers remain in order; no new globals, dependencies, fonts, images, or localStorage keys. |
| Deployed / remaining scope | Gate 3 deploy and Gate 4 closure | Sprint 2 deployed in `bc5a2d2` and live-verified. Exam Tracker visual restyle and inner content of exam import/cheatsheet/calculator/account/conflict/shortcuts dialogs remain Sprint 3; modal focus trap/keyboard reschedule (`D-08`), PWA install prompt verification, and release version work (`D-12`) remain Sprint 4; `D-02`, `D-06`, `D-10` untouched. |
