# University-Schedule

## Purpose
A personal class schedule + exam tracker for KMUTT Computer Engineering. Runs entirely client-side (localStorage + optional Supabase sync). Vanilla HTML/CSS/JS, no framework.

## Stack
- Vanilla HTML/CSS/JavaScript (single `src/app.js`, `src/index.html`, `src/styles.css`)
- Supabase JS client v2 (CDN) for optional account sync
- `terser` + `clean-css-cli` for minification
- GitHub Pages deployment: `https://muhammad-asad-aziz.github.io/University-Schedule/`

## Commands
- `npm start` — serve the repo root (`npx serve .`)
- `npm run check` — syntax-check `src/app.js` and `src/service-worker.js`
- `npm run build` — minify `src/` into root deploy artifacts (`app.min.js`, `styles.min.css`, `index.html`, `service-worker.js`)
- `npm run build:bump` — same, plus bump the cache-busting version (`?v=N` in HTML, `schedule-maker-vN` in SW)

## Source layout
- `src/` — editable source of truth (`index.html`, `app.js`, `styles.css`, `service-worker.js`)
- `specs/` - feature specs (one Markdown file per feature)
- `docs/` - engineering baseline docs: `SRS.md` (requirements), `SDS.md` (design), `STS.md` (test cases + traceability)
- `tests/` - test files (add a runner before relying on them)
- `scripts/` — build tooling (`build.mjs`)
- `.opencode/` — OpenCode project config: `commands/` (slash commands) and `skills/` (agent skills)
- `icons/`, `manifest.webmanifest` — PWA assets (root, referenced by built HTML)

## Deploy artifacts (repo root, generated — do not hand-edit)
- `index.html`, `app.min.js`, `styles.min.css`, `service-worker.js`
- To change behavior: edit `src/*`, then `npm run build:bump`.

## Conventions
1. **Spec-driven**: before implementing a non-trivial feature, write/update `specs/<feature>.md` with goals + acceptance criteria, then implement against it.
2. **Edit `src/`, never the built root files.** Root `index.html`/`app.min.js`/`styles.min.css`/`service-worker.js` are build output.
3. **Verify before done**: run `npm run check`; run `npm run build` and confirm it succeeds after any `src/` change.
4. **Cache-busting**: production changes need `npm run build:bump` so `?v=N` and `schedule-maker-vN` advance.
5. **No silent installs / no new deps without asking**: prefer vanilla JS + CDN Supabase.
6. **Secrets**: `src/app.js` contains the Supabase anon key (repo is public by design). Never add private keys.

## Scoped instructions
OpenCode loads nested `AGENTS.md` files automatically when work enters their directory:
- `src/AGENTS.md` — code, sync, and UI rules (also applies when editing `DESIGN.md`)
- `scripts/AGENTS.md` — build and deployment rules
- `specs/AGENTS.md` — spec workflow and requirement contracts

## Sprint workflow (context refresh)
Sprints follow a **4-gate workflow (user-defined; obey strictly)**. Stop at every gate and wait for explicit user approval or instruction. State the current gate in updates. Do not write code before Gate 1 approval. Do not commit, push, or deploy before the user explicitly proceeds through Gate 3. If scope must change, stop and record it in the spec/plan first; do not widen silently.

Start a fresh sprint in a new session, then run `/new-sprint <name>` (defined in `.opencode/commands/new-sprint.md`). It reads this file, the scoped rules, and `specs/<name>.md`, verifies fresh state, and produces the Gate 1 implementation plan.

### Gate 1 — Implementation plan made and reviewed
- Verify fresh state first (`git status --short`, branch, recent log; read current files rather than trusting a handoff alone).
- Produce a concrete implementation plan: **no code edits yet**.
- Include: understood goal/scope, exact files/functions to change, ordered steps, risks/assumptions/gotchas, verification commands, proposed evidence for acceptance criteria, draft manual UAT checklist, and any decisions needed from the user.
- Wait for explicit plan approval before coding. Revise and re-present on feedback.

### Gate 2 — Implementation done, tests passed, then manual UAT
- Implement only the approved plan. `src/` remains the source of truth; never hand-edit generated root artifacts.
- Run all available checks (`npm run check`, the planned build/bump command) and the planned automated/manual checks. There is no test runner yet (`tests/` has only a README), so "all tests passed" means CLI checks plus agent verification of the sprint acceptance criteria using the built app/browser where applicable.
- When implementation and verification are green, **stop and provide a manual UAT checklist** for the user: exact steps, expected results, test data/setup, and how to undo any debug overrides. Reference relevant `docs/STS.md` TC IDs and sprint acceptance criteria instead of inventing a parallel test suite.
- Gate 2 is not complete until the user confirms manual UAT passed (or reports issues; fix, re-verify, and re-present UAT). Do not commit, push, or deploy yet.

### Gate 3 — Sprint ready to deploy to GitHub
- After UAT passes, present a deploy-readiness summary: changed files, generated root artifacts, cache/bump version, checks run, verification status, and remaining caveats. Wait for the user to explicitly tell you to proceed/deploy.
- Only then handle Git/deploy per user instruction and repo rules. Confirm what to include in commits (the tree may contain pre-existing uncommitted work or untracked local tooling such as `.opencode/`, `opencode.json`, `skills-lock.json`); never blindly stage or reset everything. Never force-push.
- Deployment target is GitHub Pages from the repo root; generated root `index.html`, `app.min.js`, `styles.min.css`, `service-worker.js` must be committed with their `src/` changes when the user asks for deployment. No GitHub Actions workflow exists or should be added silently.

### Gate 4 — Update contracts/context and make next handoff
- After the sprint is deployed/closed, update contract/context files to match verified reality: `docs/SRS.md`, `docs/SDS.md`, `docs/STS.md`, `specs/ui-redesign-dark.md`, `specs/remodel-sprint-plan.md`, and scoped `AGENTS.md` files only where rules changed.
- Tick spec checkboxes and flip statuses only for behavior actually verified. Keep unresolved gaps honest.
- Make the next fresh-context handoff using the `handoff` conventions (save to the OS temp directory, not the workspace): start with date/time, warn that claims may have moved on, include suggested skills, reference artifacts by path instead of duplicating them, and redact secrets.
- Unless the user says otherwise, Gate 4 doc/context updates remain uncommitted repo changes for the next Gate 3 or a user-requested commit; they are not deployed separately.
- Do not change this 4-gate workflow without explicit user approval.
