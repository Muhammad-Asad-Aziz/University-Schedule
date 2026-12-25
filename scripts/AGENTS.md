# Build rules

## Source of truth
`src/` is the source of truth. The root level (`index.html`, `app.min.js`, `styles.min.css`, `service-worker.js`) are build artifacts generated from `src/`. Never hand-edit root artifacts.

## Build commands
- `npm run build` — minify `src/` → root artifacts. Always run this after any `src/` change.
- `npm run build:bump` — same, plus increment the cache-busting version: `?v=N` in `index.html` and `schedule-maker-vN` in `service-worker.js`. The bumped values are written back to `src/index.html` and `src/service-worker.js` as well as the root artifacts, so source and build output stay in lockstep for later builds/bumps. Run before every public release so the service worker purges old cached assets.
- `npm run check` — syntax-check `src/app.js` and `src/service-worker.js`. Run before calling a change done.

## GitHub Pages deployment
GitHub Pages serves the repo root. Root artifacts must be committed to deploy. After every significant change: edit `src/`, run `npm run build:bump`, verify, commit both the `src/` change and the root artifacts in the same commit.

## Minification pipeline
- JS: `terser` via `npm run build` (read from `src/app.js`, output to root `app.min.js`).
- CSS: `clean-css-cli` via `npm run build` (read from `src/styles.css`, output to root `styles.min.css`).
- HTML: `scripts/build.mjs` copies `src/index.html` to root, updating the `?v=` query param.
- Service worker: `scripts/build.mjs` copies `src/service-worker.js` to root (with the bumped cache version when `--bump` is used).

## Version bump triggers
Bump the cache version when: a behavioral change reaches the user, a bugfix affects appearance, a new feature changes the UI. Not needed for pure spec/documentation changes.

## What to verify
1. `npm run check` passes with no errors.
2. `npm run build` completes with no errors.
3. Opened in a browser at the local server, the schedule renders without layout shift.

## GitHub Actions (optional future step)
A CI workflow on push to `main` that runs `npm install && npm run build` and commits artifacts is the safe path to prevent deployment from ever lagging behind source. Ask before setting this up.
