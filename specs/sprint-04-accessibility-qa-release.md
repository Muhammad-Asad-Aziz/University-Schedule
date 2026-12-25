# Sprint 4 - Accessibility, polish, QA, and release

**Status:** Planned
**Type:** Accessibility + polish + release gate
**Depends on:** Sprint 3 (`sprint-03-exams-and-modals`)
**Blocks:** Release
**Traceability:** `NFR-018`, `NFR-005`, `NFR-012`, `BR-009`; FR-069, FR-070, FR-071; `D-07`, `D-08`, `D-12`; STS TC-085, TC-100-TC-104, final regression across all existing STS cases (TC-001-TC-093 where present); `specs/ui-redesign-dark.md` all remaining acceptance criteria

## Goal
Close the remaining accessibility and polish gaps, run the full redesign verification and antislop Delivery Gate, bring version/cache metadata and documentation into a truthful final state, and produce a deployable release build.

## Context
- Sprints 1-3 finish the de-slop foundation and both halves of the dark redesign. Remaining known gaps: no modal focus trap/restore and no keyboard drag alternative documented (`D-08`), reduced-motion `!important` must be confirmed gone (`D-12`), version/footer/package drift is still manual, and the UI copy/README have not had a polish pass.
- `specs/ui-redesign-dark.md` requires the antislop Delivery Gate, theme/token audits, light mode, 24 course-color readability, responsive checks at 375/768/1024/1440px, and all existing behavior preserved.
- Docs baseline statuses must be updated only after the checks actually pass: SRS NFR-014-NFR-018 and BR-009 are currently Planned; FR-069 is Partial; SDS D-07/D-08/D-12 are open; STS TC-100-TC-104 are Blocked - planned.
- Open release decision from the roadmap: release version number (proposed `2.9.0`) and whether PWA chrome colors are allowed to change. Manifest/icons stay out of scope unless the feature spec is amended first.

## Requirements

### Functional
- **S4-FR-01 - Modal focus management (`D-08`, FR-069):** Give every dialog (class, shortcuts, account, conflict, exam import, cheatsheet, calculator) shared focus behavior: on open, move focus into the dialog (first meaningful control or the dialog container/title with an accessible focus target); trap `Tab`/`Shift+Tab` within the dialog; make background content unreachable to keyboard/AT while open (`inert` on background where supported or equivalent); on close by any path (button, Escape, backdrop, save/cancel), restore focus to the control that opened it. Keep existing ARIA roles/labels, `.modal.show`/`aria-hidden` behavior, and conflict-modal choice-only resolution. Do not break typing, shortcut suppression, or Escape handling.
- **S4-FR-02 - Keyboard reschedule path (`D-08`, FR-070):** Confirm and document that keyboard users can fully reschedule a class through the class edit dialog's Day/Start/End selects (class blocks and agenda items open with Enter/Space). Add a brief keyboard hint in the dialog or help text if needed. Record the accepted divergence that drag-and-drop remains pointer-only (with the edit dialog as the keyboard alternative) in `docs/SDS.md` and `src/AGENTS.md`; test a keyboard-only edit that changes day and time.
- **S4-FR-03 - Copy and README de-slop:** Do a plain-language pass over static UI strings in `src/index.html` and user-facing strings/toasts in `src/app.js`: consistent sentence case, consistent ellipsis style (`…` everywhere or `...` everywhere, choose one), unambiguous button labels, no inflated claims or placeholder jargon. Update `README.md` for accurate local commands (`npm start`, `npm run check`, `npm run build`, `npm run build:bump`), the docs/specs locations, and the live URL; fix typos ("horitozal", etc.) while keeping the owner's voice. Do not add marketing claims or claim a test runner/CI that does not exist.
- **S4-FR-04 - Version and cache hygiene (`D-12`, `D-05`):** Set the agreed release version (proposed `2.9.0` unless the user chooses another) consistently in `package.json`, the `src/index.html` footer (`V2.9.0`), and docs version references. Run `npm run build:bump` so `styles.min.css?v=N`, `app.min.js?v=N`, and `schedule-maker-vN` align in the source/root artifacts. If the simple manual footer update is kept, note the checklist in `docs/SDS.md`; if build-time injection is chosen, record it. Do not edit generated root files by hand.
- **S4-FR-05 - Documentation closure and truthfulness:** Update `specs/ui-redesign-dark.md` (tick checkboxes only after observed verification), `specs/remodel-sprint-plan.md` (all sprint statuses/notes), `docs/SRS.md` (NFR-014-NFR-018 and BR-009 to Implemented where verified; FR-069 to Implemented; adjust FR-070/FR-071 notes; update version covered), `docs/SDS.md` (section 7.4 implemented state; resolve D-01, D-03, D-04, D-05, D-07, D-08, D-09, D-11, D-12 as applicable; keep D-02, D-06, D-10 honestly open with next steps), and `docs/STS.md` (mark TC-100-TC-104 passed with evidence/notes; update affected earlier TC expected results and any new cases from Sprint 1). Do not leave contradictory "planned/unimplemented" statements.
- **S4-FR-06 - Final verification and antislop Delivery Gate (`NFR-018`):** Run the complete release check against the built root app from `npm start` in Chromium-based Chrome/Edge:
  - `npm run check` and `npm run build:bump` both pass; root artifacts match `src/`.
  - Dark and light themes at 375, 768, 1024, 1440px on Schedule, Exam Tracker, and every modal: no layout shift, page-level horizontal scroll, clipped labels, overlapping controls, or unreadable text.
  - Schedule and exam regression paths: add/edit/delete class, all 24 swatches + custom color, badge picker/filter, drag grid/agenda, current-class highlight, weekend/24h/dark toggles, profiles, import/export, exam sample parse (4 valid exams), permissions, delete/clear, account/sync UI, Conflict status, shortcuts, toast, PWA service-worker update.
  - Keyboard/AT smoke: focus trap/restore, Escape/backdrop, Enter/Space activation, visible focus, reduced-motion emulation, ARIA/roles/labels.
  - Walk the `antislop` Delivery Gate against `DESIGN.md`: every active visual technique has a stated purpose; passes the uniqueness/liveliness check (swap out logo/name and the interface still feels deliberate); no generic AI-slop leftovers; apply `antislop-layoutmobile` / `antislop-human` checks. Record the result and any exceptions.
  - Any failure is fixed in `src/` and re-verified before ticking boxes.
- **S4-FR-07 - Release artifact readiness:** Regenerate root deploy artifacts with the final release version via `npm run build:bump`; confirm `index.html`, `app.min.js`, `styles.min.css`, and `service-worker.js` at the repo root are the generated output. Leave git commit/push/tag to the owner unless asked.

### Non-functional
- **S4-NFR-01 - Release integrity:** No new npm dependencies, fonts, assets, or localStorage keys; data compatibility is unchanged (existing users keep their schedules/exams/preferences); no `!important`; no static inline styles; cache versions align on the release build; no console errors on load or common flows.
- **S4-NFR-02 - Verification discipline:** `D-06` (automated test runner/CI) remains deferred; do not install a runner. Verification evidence is manual/CLI and recorded in the STS/roadmap notes. Performance remains in the baseline order of magnitude (record final built sizes).

### Business
- **S4-BR-01 - Safe, trustworthy release:** The release must not lose or corrupt any local or synced schedule/exam data, must remain usable offline/without an account, must honor user theme/color choices, and must ship a cache-busted build so users receive the new UI instead of stale cached assets.

## Acceptance criteria
- [ ] All seven dialogs trap focus, block background keyboard access, close through their existing paths, and return focus to the trigger; keyboard-only and pointer open/close both verified; TC-085 passes with no remaining focus-trap/restore gap.
- [ ] Keyboard-only reschedule verified: Tab to a class block/agenda item, Enter/Space opens edit, Day/Start/End selects change via keyboard, Save moves the class and shows the toast; accepted drag-vs-dialog decision documented in `SDS.md`/`src/AGENTS.md`.
- [ ] Copy/README checklist done: visible UI strings consistent and plain; README typos corrected, commands accurate, personal voice preserved, no invented capabilities.
- [ ] Version is consistent across `package.json`, source footer, and docs; `npm run build:bump` output aligns `?v=N` and `schedule-maker-vN` in root artifacts; `docs/SDS.md` D-05/D-12 reflect release state.
- [ ] Final verification passes: `npm run check`; `npm run build:bump`; built app from `npm start` checked at 375/768/1024/1440 in dark and light; Schedule and Exam Tracker flows and all modals/regression checklist work; reduced-motion works with zero `!important`; zero static inline styles; DOM compatibility contract intact; all 24 palette swatches + custom colors readable; coral accent, Mist/Iron primary action, and inset key elevation audits pass.
- [ ] Antislop Delivery Gate recorded: every visual technique has a stated purpose, uniqueness/liveliness check passes, no generic AI-slop leftovers; layout-mobile/human checks done.
- [ ] `specs/ui-redesign-dark.md` all acceptance checkboxes checked only after verification; roadmap Sprints 1-4 marked completed with notes; SRS/SDS/STS statuses and version updated truthfully; unresolved D-02, D-06, D-10 remain clearly listed with next steps.
- [ ] Root artifacts are regenerated, not hand-edited, and ready to commit/deploy together with the `src/` changes. Final built asset sizes recorded.

## Files likely involved
- `src/index.html` - copy/version/class tweaks; ARIA/focus helpers if markup needs them
- `src/app.js` - shared focus-trap/restore modal handling, keyboard hint/copy strings, no data-logic changes
- `src/styles.css` - final focus-visible/motion/polish tweaks; no `!important`; no inline-style regressions
- `src/AGENTS.md` - accepted keyboard-vs-drag decision; CSS/accessibility contract updates
- `README.md` - typo/command/docs accuracy pass
- `package.json` - release version
- `specs/ui-redesign-dark.md`, `specs/remodel-sprint-plan.md`
- `docs/SRS.md`, `docs/SDS.md`, `docs/STS.md` - status/evidence closure
- Generated root artifacts via `npm run build:bump`: `index.html`, `app.min.js`, `styles.min.css`, `service-worker.js`

## Out of scope
- New test runner/CI or dependency installs (`D-06`), live Supabase PK/RLS migration (`D-02`), merge/deletion tombstone semantics (`D-10`).
- New features (exam reminders/notifications, calendar export, search/filter, cloud schema changes), font/icon/manifest redesign, native wrappers.
- Git commit, push, tag, or GitHub Pages deployment unless the owner asks; `theme-color`/manifest color changes unless the feature spec is amended first.
