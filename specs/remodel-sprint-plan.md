# Remodel and de-slopification sprint plan

**Status:** In progress — Sprint 1 complete (2026-12-25); Sprint 2 complete and Gate 2 verified (2026-12-26, uncommitted, awaiting approval); Sprints 3–4 planned
**Feature contract:** `specs/ui-redesign-dark.md`
**Design input:** `DESIGN.md`
**Baseline docs:** `docs/SRS.md`, `docs/SDS.md`, `docs/STS.md`

## Goal
Turn the approved dark redesign and the known de-slop gaps into four small, shippable, spec-driven sprints. Each sprint lives at `specs/<name>.md` so it can be started with `/new-sprint <name>`.

## Context
There was no sprint breakdown before this plan: only the feature spec `specs/ui-redesign-dark.md` existed, alongside the SRS/SDS/STS baseline and the gap register `D-01`-`D-12`. This plan sequences that work so the codebase is made truthful and clean before the visual rewrite, the redesign ships in two bounded UI slices, and accessibility, copy, release metadata, and final verification close it out.

Each sprint is independently buildable and verifiable. Apply the project Definition of Done after every sprint, even if deployment happens only after Sprint 4.

## Requirements

### Sprint sequence

| Order | Run command | Spec | Outcome | Depends on | Primary traceability |
|---|---|---|---|---|---|
| 1 | `/new-sprint sprint-01-de-slop-foundation` | `specs/sprint-01-de-slop-foundation.md` | **Complete (2026-12-25).** De-slop foundation: truthful sync contract, Conflict status, SW message handling, safe storage writes, canonical equality, static inline-style removal. No visual redesign. | None | `D-01`, `D-03`, `D-04`, `D-05`, `D-09`, `D-11`; `NFR-010`; STS TC-011, TC-033 (storage edges), TC-040-TC-048, TC-045, TC-083, TC-085, TC-094, TC-095 |
| 2 | `/new-sprint sprint-02-schedule-remodel` | `specs/sprint-02-schedule-remodel.md` | **Complete (2026-12-26, uncommitted; Gate 2 passed, awaiting commit/push/deploy approval).** Dark token system plus derived light theme; rebuilt schedule shell, grid, agenda, badges, color picker, and class modal; two minimal JS fixes (`minmax(120px, auto)` grid rows, drag target capture). Evidence in spec and `docs/STS.md` §6.3. | Sprint 1 | `NFR-014`-`NFR-017`, `BR-009`; FR-001-FR-018; STS TC-100-TC-104 (schedule parts) |
| 3 | `/new-sprint sprint-03-exams-and-modals` | `specs/sprint-03-exams-and-modals.md` | Exam Tracker, exam cards/banner/pills, and the remaining dialogs (exam import, cheatsheet, calculator, account, conflict, shortcuts) finished in the same system. | Sprint 2 | `NFR-014`-`NFR-017`, `BR-009`; FR-028-FR-071; STS TC-040-TC-085 regression, TC-100-TC-104 (exam/modal parts) |
| 4 | `/new-sprint sprint-04-accessibility-qa-release` | `specs/sprint-04-accessibility-qa-release.md` | Modal focus management, keyboard-reschedule decision, copy/README pass, version and cache hygiene, full responsive/a11y/antislop gate, docs closure, release build. | Sprint 3 | `NFR-018`, `NFR-005`, `BR-009`; `D-07`, `D-08`, `D-12`; STS TC-085, TC-100-TC-104 |

Sprint 1 passed Gate 2 verification on 2026-12-25 (evidence in `specs/sprint-01-de-slop-foundation.md` and `docs/STS.md` §6.2), shipped in commit `6d4fb17` pushed to `origin/main`, and was verified live on GitHub Pages the same day. Sprint 2 passed Gate 2 verification on 2026-12-26 (evidence in `specs/sprint-02-schedule-remodel.md`, the Gate report in `specs/ui-redesign-dark.md`, and `docs/STS.md` §6.3); it is complete in the working tree at v15 but remains **uncommitted** pending explicit approval to commit, push, and deploy. Sprints 3–4 remain planned.

### Cross-sprint definition of done

- Edit `src/`, never the generated root artifacts; after each sprint run `npm run check`, then `npm run build:bump` for the shipping change, and regenerate root `index.html`, `app.min.js`, `styles.min.css`, `service-worker.js` together.
- Update `specs/remodel-sprint-plan.md` status as each sprint completes. Update affected `docs/SDS.md` discrepancy rows and `docs/STS.md` expected results when behavior changes; only tick `specs/ui-redesign-dark.md` checkboxes after the corresponding behavior has been observed.
- Keep all compatibility-contract DOM classes/IDs from `src/AGENTS.md` and the `--cbg/--cbor/--ctx` custom-property contract. Do not add dependencies, fonts, localStorage keys, or global variables.
- No `!important`, no static `style=` attributes, and no unescaped dynamic HTML. `escapeHtml()` applies to anything interpolated into `innerHTML`.
- No visual technique without a purpose: run the `antislop` Delivery Gate and `antislop-layoutmobile` / `antislop-human` checks for UI sprints. `DESIGN.md` is direction, with the two approved divergences: keep the light/dark toggle (light derived from the dark tokens) and keep all 24 course colors.
- Verification uses the built root app (`npm start`) at 375px, 768px, 1024px, and 1440px; record what was actually run, not what should have happened.

### Open decisions to confirm before the relevant sprint

| Decision | Default in this plan | Needed by |
|---|---|---|
| Default theme for a fresh browser profile | **Resolved for Sprint 2: keep existing behavior.** `prefs.darkMode = false` starts light; dark is available via the toggle. `specs/ui-redesign-dark.md` scopes the dark tokens to `html.dark`. Light mode was derived from the dark token set. | Sprint 2 |
| Release version number | Use the next minor version at release (proposed `2.9.0`) consistently in `package.json`, source footer, and docs. | Sprint 4 |
| PWA chrome colors | Leave `manifest.webmanifest` and icons unchanged because the feature spec lists them as out of scope. Decide separately if `theme_color` / `background_color` / meta `theme-color` should follow the dark canvas. | After Sprint 4 |

## Acceptance criteria
- [x] This roadmap and four sprint specs exist under `specs/` and are runnable through `/new-sprint <name>`.
- [x] Every requirement in `specs/ui-redesign-dark.md` is covered by at least one sprint requirement or acceptance criterion.
- [x] Every gap in `docs/SDS.md` section 11 is either scheduled (`D-01`, `D-03`, `D-04`, `D-05`, `D-07`, `D-08`, `D-09`, `D-11`, `D-12`), explicitly deferred below (`D-02`, `D-06`, `D-10`), or handled as release hygiene.
- [x] Each sprint spec has Goal, Context, Requirements with stable `S<n>-*` IDs, Acceptance criteria, Files likely involved, and Out of scope.
- [x] Planning changed no `src/` files and no generated root artifacts.

## Files likely involved
- `specs/remodel-sprint-plan.md` (this roadmap)
- `specs/sprint-01-de-slop-foundation.md`
- `specs/sprint-02-schedule-remodel.md`
- `specs/sprint-03-exams-and-modals.md`
- `specs/sprint-04-accessibility-qa-release.md`
- `specs/ui-redesign-dark.md` (cross-link only; its checkboxes stay open until verified)

## Out of scope / deferred to separate specs
- **`D-02` - upsert conflict target:** verify the live Supabase table primary key, unique constraints, and RLS first; then write a sync-hardening spec. The repo has no SQL migration to inspect.
- **`D-06` - automated test runner and CI:** needs approval for a runner and dependencies. These sprints verify via `npm run check` plus manual STS cases; no silent installs.
- **`D-10` - merge deletions/tombstones:** product decision on union-vs-tombstone semantics; not a redesign blocker. Record the decision in a spec before changing merge behavior.
- **PWA manifest/icon redesign, replacement of native `prompt`/`confirm` profile dialogs, exam reminders, calendar export, and other new features:** outside the approved redesign.
