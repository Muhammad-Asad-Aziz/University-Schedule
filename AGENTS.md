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
Start a fresh sprint in a new session, then run `/new-sprint <name>` (defined in `.opencode/commands/new-sprint.md`). It reads this file and `specs/<name>.md`.
