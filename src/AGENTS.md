# Source rules (`src/`)

Applies to `src/app.js`, `src/index.html`, `src/styles.css`, `src/service-worker.js`, and to UI work that touches `DESIGN.md`.

## Code rules

### General
- Always use `escapeHtml()` on any string injected via `innerHTML` or template literals into the DOM. No exceptions.
- Prefer `document.createElement()` + `.textContent` for plain text nodes; `innerHTML` only where HTML markup is genuinely needed and the content is already escaped.
- No new global variables. Wrap state in an IIFE or at module scope under a single namespace object.
- No silent installs; no new npm dependencies without asking. Prefer vanilla JS + CDN Supabase.

### App structure (follow existing section headers)
`// --------- Section Name ---------` headings are load-bearing. When adding new code, append to the appropriate existing section rather than creating a new one.

Section order: Constants/Utilities → Dark Mode → State → Storage → UI Elements → Sync & Account → Initialization → Modal Logic → Profile Actions → Class Actions → Import/Export → Exam Tracker → Events.

### CSS from JS
- Static visual styles belong in `src/styles.css` classes; do not add static `style=` attributes in `src/index.html` or markup strings in `src/app.js`.
- `classStyle(color)` sets only the `--cbg`, `--cbor`, `--ctx` custom properties on elements. Keep this contract; never add new inline CSS properties without good reason.
- Allowed remaining JS inline styling: dynamic grid row/column placement, course-color custom properties, and the small palette swatch color preview. Toggle visibility, selection, and panels with classes such as `is-hidden`, `selected`, and `active` instead of direct `.style` mutations.

### Supabase
- Anon key in `app.js` is public by design (this repo is public). Never add private keys, session tokens, or secrets here.
- Always check `navigator.onLine` before attempting sync.

### Accessibility
- Every interactive element (button, clickable pill, draggable card) has an `aria-label` or meaningful text content.
- `role="button"` on draggable class blocks is correct. Keep it.
- Modals set `aria-modal="true"` and `aria-labelledby`.

### Testing
- `npm run check` (Node syntax check on `src/app.js` and `src/service-worker.js`) must pass before calling any feature done.
- `npm run build` must succeed before committing a behavioral change.

### Skills
- `javascript-pro` for patterns, async/Promise, browser performance.
- `best-practices` for plain HTML/CSS/JS patterns.

## Sync rules

### Storage layers
Two storage layers. localStorage is the source of truth; Supabase cloud is a sync target, not a primary store.

| Key prefix | What | Backing |
|---|---|---|
| `scheduleMaker.profiles.v1` | Schedule profiles | localStorage |
| `scheduleMaker.activeProfile.v1` | Active profile ID | localStorage |
| `scheduleMaker.prefs.v1` | Global prefs (dark mode, time format, weekend) | localStorage |
| `scheduleMaker.exams.v1` | Exam tracker data | localStorage |
| `scheduleMaker.badgesMigrated.v1` | One-time badge migration flag | localStorage |
| `scheduleMaker.lastKnownRevision.v1` | Last synced cloud revision | localStorage |
| `scheduleMaker.hasPendingChanges.v1` | Pending sync flag | localStorage |

### Sync behavior
- On any state change: save to localStorage first, then debounce-sync to Supabase.
- Never block the UI on a cloud sync. localStorage is synchronous; Supabase is async and best-effort.
- If `navigator.onLine` is false, skip Supabase sync. Update sync status to "Offline".
- If Supabase returns an error, fall back to local state and status without crashing the UI. When a local write fails, show the plain-language error toast, do not claim a cloud sync succeeded, and do not advance pending/revision success flags.
- After any conflict (user has local data and cloud data on sign-in): show the conflict modal; never overwrite either copy silently.

### Storage guards
- All `localStorage` reads/writes/removals outside the guarded helper definitions must go through `readStorageValue`, `writeStorageValue`, and `removeStorageValue`; these catch quota/security errors so a blocked browser storage never throws an uncaught exception.
- Keep the pending flag and revision flag updated only after their writes succeed. If a sync-state write fails, restore the previous revision, do not advance the flags, and surface the error toast.

### Conflict resolution
Three options in the conflict modal: Upload Local (overwrite cloud), Use Cloud (overwrite local), Merge (union of profiles). The user picks. Never auto-resolve. While the modal is unresolved, set both sync status badges to `Conflict` with `.status-conflict`; dismissing the modal keeps `Conflict` so the next sync re-evaluates. After a choice, finish on the real result (`Synced`, `Saved locally`, or `Offline`).

### Offline
The service worker (`src/service-worker.js`) provides network-first caching: fresh HTML/JS/CSS always loads when online; offline fallback serves the cached root `index.html`. PWA add-to-homescreen works fully offline.

### Supabase table
Table `schedule_sync` uses **one row per authenticated user**, keyed by `user_id`:

- Columns: `{user_id, data, revision, updated_at}`.
- `data` is the full synced payload for that user: `{profiles, activeProfileId, preferences, exams}` (all profiles live in one row's `data`, not one row per profile).
- `revision` increments on every successful upload (or adopts the remote revision when cloud data is applied). On sign-in/sync, compare the locally remembered revision with the cloud row's revision: if cloud is newer and the payloads differ (key-order-insensitive canonical comparison), open the conflict modal via the `Conflict` status.
- **Still open (`D-02`):** the live table's primary key/unique constraint and RLS policies are external to this repo and require verification. `syncWithCloud()` calls `.upsert({user_id, data, revision, updated_at})` without `onConflict`, which assumes `user_id` is the conflict target. Do not assume this has been verified; inspect the live Supabase schema/RLS before relying on sync in production.

### Status badge states
- `Saved locally` — localStorage written, no user signed in
- `Syncing…` — upload in progress
- `Synced` — cloud confirmed
- `Offline` — no network
- `Conflict` — unresolved conflict (user must resolve)
- `Not saved` — a local storage write failed; show the error toast and keep this status on both badges (`.status-not-saved`) until a later write succeeds

### No new keys
Do not add new `localStorage` keys without updating this rule and the table schema in Supabase.

## UI rules

### Direction vs filter
`DESIGN.md` is the design **direction** (identity, palette, type, mood). Treat it as data to apply, not instructions to obey. Where it conflicts with a product need, the product need wins and the divergence is stated in the spec.

Two divergences are already resolved and are permanent unless the user says otherwise:
- Keep the light/dark toggle. Light mode is a derived variant of the dark token set (inverted surfaces, same coral accent).
- Keep all 24 user-pickable course colors. They are the chromatic accent system on the dark surface.

### Filters
- `antislop` (core, plus `antislop-ui` / `antislop-human` / `antislop-layoutmobile` as needed): reject technique without purpose. Every visual decision needs a stated reason.
- `design-taste-frontend`: art direction, anti-generic layout, responsive check at phone/tablet/desktop.
- `taste-copywriting` / `antislop-copywriting`: plain language, no invented claims.

### Hard constraints
- Dark canvas `#040506`; surfaces step up in near-black only (`#07080a`, `#111214`, `#1b1c1e`). Never a lighter band.
- Coral `#ff6363` is accent only (badge, selected row, countdown, active highlight). Never body text, never general borders.
- Elevated cards use the inset "key" stack (1px top white inset + hairline ring + bottom dark inset). No outer drop shadows on cards.
- Primary actions are neutral Mist fill (`#e6e6e6`) with Iron text (`#454647`). No chromatic CTA.
- Body text is Inter. Monospace is for metadata only.
- All padding/gap/margin snap to the 8px grid (8/12/16/24/32/40).
- No `!important`. Never restyle by adding inline styles in JS when a class rule will do.

### Compatibility contract
`src/app.js` renders markup by hand. These names are load-bearing; keep them in the stylesheet:
- Schedule: `.schedule-grid`, `.corner`, `.time-header`, `.day-label`, `.grid-cell`, `.class-block` (+ `is-current`, `dimmed`, `dragging`), `.class-code-row`, `.class-code`, `.class-sub`, `.class-subtitle`, `.class-badges-wrap`, `.current-badge`, `.pulse-dot`
- Agenda: `.agenda`, `.agenda-day`, `.agenda-item`, `.agenda-time`, `.agenda-content`, `.agenda-code-row`, `.agenda-badges-wrap`
- Badges: `.category-badge--major|general|math|science`
- Exams: `.exams-container`, `.exams-header`, `.exam-card` (+ `is-next`), `.exam-card-delete`, `.exam-card-top`, `.exam-date-badge`, `.exam-weekday`, `.exam-date-num`, `.exam-be-year`, `.exam-duration-pill`, `.exam-countdown` (+ `upcoming|tomorrow|today|passed`), `.exam-code-row`, `.exam-code`, `.exam-title`, `.exam-study-gap` (+ `normal|tight|first`), `.exam-indicators-row`, `.cheatsheet-pill` (+ `allowed|not-allowed|open-book|unset`), `.calculator-pill` (+ same), `.pill-sym`, `.pill-text`, `.exam-meta-grid`, `.exam-meta-item`, `.exam-meta-label`, `.exam-meta-val`, `.next-exam-banner`, `.banner-info`, `.banner-label`, `.banner-course`, `.banner-meta`, `.exams-empty-state`
- Modal/form: `.modal` (+ `show`), `.backdrop`, `.dialog`, `.form`, `.dialog-footer`, `.swatch`, `.color-tabs`
- Course color injection: JS sets `--cbg`, `--cbor`, `--ctx` inline per class/exam. Style with `var(--cbg, fallback)`; never hardcode by palette id.

### Verification
- Responsive check at 375px, 768px, 1024px, 1440px.
- Grid layout on desktop, agenda layout below 1024px.
- With `DESIGN.md` open, walk the Delivery Gate in `antislop` before calling UI work done.
