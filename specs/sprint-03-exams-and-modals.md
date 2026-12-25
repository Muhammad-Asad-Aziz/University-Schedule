# Sprint 3 - Exam Tracker and remaining dialogs remodel

**Status:** Planned
**Type:** UI remodel
**Depends on:** Sprint 2 (`sprint-02-schedule-remodel`)
**Blocks:** Sprint 4
**Traceability:** `NFR-014`, `NFR-015`, `NFR-016`, `NFR-017`, `BR-009`; FR-028-FR-071; STS TC-040-TC-085 regression, TC-100-TC-104 (exam/modal parts); `specs/ui-redesign-dark.md` requirements 1-5, 8-11

## Goal
Finish the dark/light redesign across the Exam Tracker tab and every remaining dialog and shared surface, using the token system and visual language established in Sprint 2, while preserving every parser, sync, permission, and modal behavior.

## Context
- Sprint 2 established the `DESIGN.md` dark tokens plus derived light theme, shell/base controls, schedule grid/agenda, and class modal chrome. The Exam Tracker styles and most dialog inner content are still the legacy light palette with per-status chromatic colors and old shadows.
- The Exam Tracker markup is in `src/index.html` (tab, header, banner, list, empty state, exam import, cheatsheet, calculator, account, conflict, shortcuts modals); much of the exam card HTML is generated in `renderExams()` and must be updated only where a class hook is genuinely needed.
- Approved divergences remain: keep the light/dark toggle and all 24 course colors. Course colors on exam cards/banner use `--cbg/--cbor/--ctx`; status colors are not a license for a multi-hue palette.
- `antislop` and `antislop-layoutmobile` / `antislop-human` checks apply; `DESIGN.md` is direction and every visual technique needs a purpose.

## Requirements

### Functional
- **S3-FR-01 - Exam tab header, actions, empty state (`NFR-015`, `NFR-017`):** Restyle the Exam Tracker heading/subtitle, exam 24h toggle, `+ Paste Exam Schedule`, `Clear all`, `#examsEmptyState`, its action buttons, and the tab count badge in the new system. Primary actions stay neutral Mist/Iron in dark; danger actions stay achromatic/neutral with clear labels. The empty state uses restrained purposeful art/iconography (no generic emoji confetti), readable copy structure, and fits at 375px.
- **S3-FR-02 - Next-exam banner (`NFR-014`, `NFR-015`, `NFR-017`):** Restyle `#nextExamBanner` (`.next-exam-banner`, `.banner-info`, `.banner-label`, `.banner-course`, `.banner-meta`) on dark/light surfaces with the key-elevation treatment and course-color identity from `--cbg/--cbor/--ctx`. It remains readable on all 24 palettes, wraps meta on mobile, and the coral accent is limited to the countdown/active emphasis, not body text or general borders.
- **S3-FR-03 - Exam cards (`NFR-014`, `NFR-015`, `NFR-017`):** Restyle `.exam-card`, `.is-next`, `.exam-card-delete`, `.exam-card-top`, `.exam-date-badge` (weekday, date number, BE year), `.exam-duration-pill`, `.exam-countdown` (`upcoming`, `tomorrow`, `today`, `passed`), `.exam-code-row`, `.exam-code`, `.exam-title`, `.exam-meta-grid` items, `.exam-meta-label`/`.exam-meta-val`, full-width remark rows, and the course-color styling. Countdown states use neutral hierarchy plus Coral Pulse accent emphasis (text labels already carry meaning), not four independent status hues. Long codes/titles/rooms/notes wrap without clipping at 375px. Delete control remains clearly discoverable and accessible.
- **S3-FR-04 - Study-gap and permission pills (`NFR-015`, `NFR-017`):** Restyle `.exam-study-gap` (`normal`, `tight`, `first`), `.exam-indicators-row`, `.cheatsheet-pill` and `.calculator-pill` (`allowed`, `not-allowed`, `open-book`, `unset`) with `.pill-sym` and `.pill-text`. Use neutral chips plus token-based tint/accent differences, and symbols + text so status is never color-only; no per-status chromatic palette. All states remain readable in both themes.
- **S3-FR-05 - Remaining dialogs (`NFR-015`, `NFR-017`):** Complete the interior styling of the exam import modal (`#examImportModal` textarea, helper note, Insert Sample/Cancel/Parse buttons), cheatsheet and calculator modals (option grids/buttons, selected states, custom note fields, footers), account modal (signed-out email/send-magic-link/message view, signed-in email/status/Sync Now/Sign Out view), conflict modal (three choice buttons with title/description hierarchy), and shortcuts modal (`shortcut-list`, `kbd`, close button). Use the shared dialog chrome from Sprint 2; all panels fit/scroll at 375px with no clipped controls; no static inline styles; focus-visible states present.
- **S3-FR-06 - Remaining surfaces and consistency sweep (`NFR-014`, `NFR-015`):** Ensure no legacy styles remain on shared surfaces rendered by the Exam Tracker or modals, including `.exam-count-badge`, `.toast`, footer version strip, `kbd`, auth messages, sync status badges (including `.status-conflict` from Sprint 1), and error/selection states. Whole-app theme sweep confirms no old palette hexes or raw color literals outside the token block remain in `src/styles.css`.
- **S3-FR-07 - Behavior preservation and compatibility (`BR-009`):** Keep all DOM classes, IDs, and custom-property hooks in `src/AGENTS.md`; preserve parser logic, status auto-detection, dedupe/override merge, sample data (4 valid exams), sorting/banner selection, sample/import flows, account/conflict options, sync statuses, shortcut behavior, and toast timing. Change JS only for minimal class toggles if a styling hook is missing.

### Non-functional
- **S3-NFR-01 - Accessibility, responsiveness, and motion:** Contrast AA in both themes; focus-visible on all buttons/options/inputs; state cues not color-only; no `!important`; motion only under `prefers-reduced-motion: no-preference`; no page-level horizontal scroll or clipped dialogs at 375/768/1024/1440px.
- **S3-NFR-02 - Build discipline:** No new dependencies, fonts, images, or localStorage keys. `npm run check` and `npm run build:bump` succeed; built assets stay in the baseline order of magnitude; generated root artifacts refreshed together.

### Business
- **S3-BR-01 - Exam-date accuracy and confidence (`BR-009`, `BR-005`):** Students checking an exam in a hurry must immediately distinguish the next exam, date/time, room/seat, study gap, and permitted materials in either theme, without losing parsed data or statuses during the remodel.

## Acceptance criteria
- [ ] `npm run check` passes; `npm run build:bump` succeeds; root artifacts regenerated; cache version advances from the Sprint 2 value.
- [ ] Whole-file token audit: `rg -n "!important" src/styles.css` returns zero; no raw hex/rgb literals remain outside the token definition block(s); legacy `#0f172a`, `#1e293b`, `#60a5fa`, `#2563eb`, `#f9fafb` are absent; static inline styles are still zero in `src/index.html` and static markup strings.
- [ ] Exam tab dark + light: header/actions/empty state, banner, cards, date badges, countdowns, study-gap pills, cheatsheet/calculator pills are coherent with Sprint 2; coral only accents countdown/active/selected emphasis; elevated cards show the inset key shadow stack with no outer drop shadow; TC-100-TC-103 exam parts pass.
- [ ] All pill/status states are distinguishable by text/symbol and styling: study gap `normal|tight|first`, cheatsheet `allowed|not-allowed|open-book|unset`, calculator `allowed|not-allowed|unset`, countdown `upcoming|tomorrow|today|passed`; readable at 4.5:1 normal text in both themes.
- [ ] Dialog audit at 375px and 1440px: exam import, cheatsheet, calculator, account (signed-out and signed-in views), conflict, shortcuts modals all use the new chrome, fit/scroll without clipping, keep ARIA attributes/labels, and have visible selected/focus states. Sync status badges including `Conflict` render correctly.
- [ ] Responsive audit: 375, 768, 1024, 1440 - no page-level horizontal scroll; cards stack cleanly; banner meta wraps; long code/title/room/note text wraps; all primary actions remain reachable.
- [ ] Functional regression passes: paste sample -> Parse & Save yields 4 valid exams (PRE380, CPE371, CPE333, CPE334) and correct banner/cards; Load Sample replaces exams; duplicate import preserves manual permission overrides; delete exam card; Clear all confirm; 24h toggle syncs schedule and exam displays; cheatsheet/calculator modal edits persist and reflect on pills; account views/status behavior; conflict options (with Sprint 1 Conflict status); shortcuts modal open/close; toast. Relevant TC-040-TC-085 checks pass.
- [ ] DOM contract intact: exam, banner, pill, and modal classes from `src/AGENTS.md` are still emitted; `--cbg/--cbor/--ctx` still drive cards/banner. Reduced-motion still works without `!important`.
- [ ] `specs/ui-redesign-dark.md` exam/banner/pill/responsive-relevant checkboxes are checked only after verification; roadmap Sprint 3 marked Done; `docs/SDS.md` and `docs/STS.md` evidence notes updated.

## Files likely involved
- `src/styles.css` - exam tracker styles, dialog interiors, shared state styles, full token sweep
- `src/index.html` - only if a class hook is needed; keep IDs, ARIA, and compatibility classes
- `src/app.js` - only minimal class toggles if needed (for example selected option/pill state hooks); no parser/logic rewrite
- `specs/ui-redesign-dark.md`, `specs/remodel-sprint-plan.md`
- `docs/SDS.md`, `docs/STS.md`
- Generated root artifacts via `npm run build:bump`

## Out of scope
- Modal focus trap/restore, keyboard rescheduling decision/documentation, final copy/README pass, version release, full final gate and docs closure - Sprint 4.
- Parser, sync, import/export, merge, or storage logic changes unless a real bug blocks styling; if found, record it and get approval before changing behavior.
- New features (exam reminders, calendar export, search/filter, animations beyond purposeful state feedback), new fonts/images, manifest/icons, test runner/CI.
- Changing the approved light/dark or 24-course-color divergences.
