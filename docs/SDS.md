# Software Design Specification (SDS)

**Project:** University-Schedule ("Schedule Maker")
**Version covered:** 2.8.0 (Sprint 2 shell/Schedule remodel deployed in `bc5a2d2`, v15; Sprint 3 Exam Tracker/dialog work planned)
**Document date:** 2026-12-26
**Inputs:** `docs/SRS.md`, `src/app.js`, `src/index.html`, `src/styles.css`, `src/service-worker.js`, `src/AGENTS.md`, `scripts/build.mjs`, `specs/ui-redesign-dark.md`, `DESIGN.md`

This document describes how the v2.8.0 implementation is structured and how it maps to the requirements in `docs/SRS.md`. Where the code differs from an older written contract (`src/AGENTS.md`) or where parts of `specs/ui-redesign-dark.md` remain unimplemented (Exam Tracker and remaining dialogs, Sprint 3), the difference is called out explicitly in §11.

---

## 1. Architecture overview

University-Schedule is a static, client-side single-page application deployed to GitHub Pages from the repository root. There is no application server in the repo, no framework, no bundler runtime, and no client-side router. All state lives in `localStorage`; cloud sync is an optional best-effort extension via Supabase.

```
┌────────────────────────────────────────────────────────────────────────┐
│ Browser (tab / installed PWA)                                          │
│                                                                        │
│  index.html  ── markup shell, 7 modal dialogs, tabs, toast             │
│  styles.css  ── token variables + component CSS + responsive rules     │
│  app.js      ── single deferred script; DOMContentLoaded bootstrap    │
│    ├─ State: profiles{}, activeProfileId, prefs, exams[]              │
│    ├─ Storage adapter: localStorage (source of truth)                 │
│    ├─ Renderers: profile select, grid, agenda, exam cards/banner       │
│    ├─ Exam engine: parser, date/duration/countdown/study-gap, colors  │
│    └─ Sync engine: debounce/retry/revision compare/conflict/merge     │
│                                                                        │
│  service-worker.js ── precache shell, network-first same-origin GET   │
└───────────────┬───────────────────────────────┬────────────────────────┘
                │                               │
                ▼                               ▼
      localStorage keys                  Supabase (external)
      scheduleMaker.*.v1                  ├─ Auth (email magic link / OTP)
                                          └─ PostgREST table schedule_sync
                                             (one row per authenticated user)
External CDNs: jsDelivr @supabase/supabase-js@2, Google Fonts Inter
```

### 1.1 Runtime layers

| Layer | Responsibility | Source |
|---|---|---|
| **Shell / presentation** | Header, tabs, controls, grid/agenda containers, modal dialogs, toast, footer version. | `src/index.html` |
| **Visual system** | Token block (`:root` design primitives + derived light aliases, `html.dark` dark aliases), component styles, course-color mixing, responsive/container rules, motion confined to `prefers-reduced-motion: no-preference`. | `src/styles.css` |
| **Application controller** | Single script executing on `DOMContentLoaded`: loads state, renders, wires all events, starts Supabase and service worker. | `src/app.js` |
| **Persistence** | Guarded synchronous `localStorage` reads/writes for all state; JSON import/export; revision/pending flags for sync. | `src/app.js` (Storage, Sync sections) |
| **Optional cloud** | Magic-link auth, fetch/upsert of synced payload, manual conflict resolution. | `src/app.js` (Sync & Account section) + Supabase |
| **Offline/PWA** | Precache list, cache versioning, network-first fetch strategy, manifest and install prompt. | `src/service-worker.js`, `manifest.webmanifest`, `icons/` |
| **Build** | Minify JS/CSS and copy HTML/SW from `src/` to root deploy artifacts. | `scripts/build.mjs`, `package.json` |

---

## 2. Source layout and build artifacts

| Path | Role | Editable? |
|---|---|---|
| `src/app.js` | All application logic, rendering, sync, exam parser, events. | Yes |
| `src/index.html` | Source HTML with modals and controls. | Yes |
| `src/styles.css` | Source CSS. | Yes |
| `src/service-worker.js` | Source service worker. | Yes |
| `scripts/build.mjs` | Build/bump script. | Yes |
| `index.html`, `app.min.js`, `styles.min.css`, `service-worker.js` (repo root) | Generated deploy artifacts served by GitHub Pages. | **No** — regenerate with build |
| `manifest.webmanifest`, `icons/*` | PWA assets referenced by built HTML; tracked at root. | Yes (static assets) |
| `specs/` | Feature specs (`ui-redesign-dark.md`) and templates/rules. | Yes |
| `docs/` | SRS, SDS, STS (this baseline). | Yes |
| `tests/` | Placeholder README only; no runner configured. | Yes |
| `opencode.json`, `AGENTS.md`, `.opencode/` | OpenCode V2 project configuration, instructions, commands, skills. | Yes |

### 2.1 Build pipeline (`scripts/build.mjs`)

1. Read `src/index.html` and `src/service-worker.js`.
2. If `--bump` is passed:
   - Extract current HTML `?v=N` and service-worker `schedule-maker-vM`.
   - Compute `next = max(N, M) + 1`.
   - Replace `styles.min.css?v=<n>` and `app.min.js?v=<n>` in the HTML with `?v=next`.
   - Replace `schedule-maker-v<n>` in the SW with `schedule-maker-v<next>`.
   - Persist the updated HTML and SW back to `src/index.html` and `src/service-worker.js` so later builds/bumps stay in lockstep.
3. Run `npx terser src/app.js --compress --mangle --output app.min.js`.
4. Run `npx clean-css-cli -o styles.min.css src/styles.css`.
5. Write the (possibly bumped) `index.html` and `service-worker.js` to the repo root.

The manifest and icons are not regenerated. Source and root values are aligned at **v15**: `styles.min.css?v=15` and `app.min.js?v=15` in HTML, and `schedule-maker-v15` in the service worker.

### 2.2 `package.json` scripts

| Script | Command | Purpose |
|---|---|---|
| `npm start` | `npx serve .` | Serve repo root locally. |
| `npm run check` | `node --check src/app.js && node --check src/service-worker.js` | Syntax check only. |
| `npm run build` | `node scripts/build.mjs` | Regenerate root artifacts without version bump. |
| `npm run build:bump` | `node scripts/build.mjs --bump` | Regenerate and bump cache version. |

Dev dependencies are pinned: `terser@5.43.1`, `clean-css-cli@5.6.3`.

---

## 3. Component design (`src/app.js`)

`src/app.js` is a single classic script (no ES modules) organized by load-bearing section headers in this order. New code must be appended to the matching section rather than creating new sections.

| # | Section | Responsibilities | Key functions / state | SRS refs |
|---|---|---|---|---|
| 1 | **Constants and Utilities** | Day names, 08:00–17:30 slot model, 24 palettes, storage keys, Supabase constants/table name, sync variables; time/ID/escape helpers. | `DAYS`, `SLOTS`, `PALETTES`, `STORAGE_KEY`, `ACTIVE_KEY`, `PREFS_KEY`, `STORAGE_EXAMS_KEY`, `REVISION_KEY`, `PENDING_KEY`, `pad`, `toMinutes`, `minutesToHHMM`, `formatTime`, `genId`, `escapeHtml` | FR-004–FR-008, FR-012, FR-049–FR-050 |
| 2 | **Dark Mode** | Toggle `html.dark` from `prefs.darkMode` and sync the checkbox. | `applyDarkMode` | FR-018 |
| 3 | **State** | In-memory state and seeded defaults. | `profiles`, `activeProfileId`, `prefs`, `exams`, `activeMainTab`, `defaultProfiles` | FR-001 |
| 4 | **Storage** | Load state, seed/fallback, one-time badge migration; guarded localStorage wrappers; save profiles/prefs and exams with pending flag; persist/restore sync state on write failure. | `readStorageValue`, `writeStorageValue`, `removeStorageValue`, `showStorageFailure`, `clearStorageFailureStatus`, `persistSyncState`, `load`, `save`, `loadExams`, `saveExams` | FR-001, FR-022, FR-033, FR-042 |
| 5 | **UI Elements** | DOM references, modal-specific selection state, filter/drag/install/toast state, `showToast`, dialog open/close helpers. | `profileSelect`, `gridEl`, `agendaEl`, `modal`, `activeBadgeFilter`, `draggedClassId`, `toastTimer`, etc. | FR-004–FR-071 |
| 6 | **Sync & Account Functions** | Supabase client init, auth UI/messages, magic link, sign-out, status badge rendering (including `Conflict`/`Not saved` with `.status-conflict`/`.status-not-saved`), local payload capture, cloud apply, merge, canonical comparison, debounce, sync state machine, conflict modal open/close. | `openConflictModal`, `closeConflictModal`, `initSupabase`, `sendMagicLink`, `handleSignOut`, `updateSyncStatusUI`, `updateAuthUI`, `getLocalScheduleData`, `applyCloudData`, `mergeScheduleData`, `canonicalStringify`, `isDataDifferent`, `debounceSync`, `syncWithCloud` | FR-028–FR-044 |
| 7 | **Initialization** | Visible days, day/time selectors, profile select, class style injection, drag/drop, current-class detection/update, render grid, render agenda, master render. | `visibleDays`, `initDayOptions`, `initTimeOptions`, `renderProfileSelect`, `paletteById`, `classStyle`, `beginDrag`, `endDrag`, `moveClass`, `makeDropTarget`, `isClassCurrent`, `updateCurrentClassHighlight`, `buildGrid`, `buildAgenda`, `render` | FR-002, FR-005, FR-011–FR-017 |
| 8 | **Modal Logic** | Class dialog palette swatches, color tabs, open/prefill, close, time validation. | `renderPaletteSwatches`, `highlightActiveSwatch`, `setColorTab`, `openClassModal`, `closeClassModal`, `validateTimes` | FR-004–FR-006 |
| 9 | **Profile Actions** | Activate/create/rename/duplicate/delete profiles. | `setActiveProfile`, `createProfile`, `renameProfile`, `duplicateProfile`, `deleteProfile` | FR-002, FR-003 |
| 10 | **Class Actions** | Upsert class from form, delete editing class. | `upsertClass`, `removeClass` | FR-006, FR-007 |
| 11 | **Import / Export** | JSON export, class/exam sanitizers, import orchestration. | `exportSchedules`, `cleanImportedClass`, `cleanImportedExam`, `importSchedules` | FR-023–FR-027 |
| 12 | **Exam Tracker** | Sample raw data, tab switch, exam modals, date/duration/countdown/study-gap helpers, parser, color/badge resolution, delete/clear, permission modals, exam rendering. | `parseRawExamSchedule`, `processExamRow`, `getExamDuration`, `getExamCountdown`, `getStudyGapInfo`, `getColorForCourse`, `getBadgeForCourse`, `renderExams`, etc. | FR-045–FR-065 |
| 13 | **Events** | `DOMContentLoaded` bootstrap: load/render/init, wiring every button/form/modal, online/offline handlers, 15 s intervals, keyboard shortcuts, PWA install prompt, service worker registration. | inline handlers inside `DOMContentLoaded` | FR-019, FR-041, FR-066–FR-068 |

### 3.1 Bootstrap sequence

1. `DOMContentLoaded` fires.
2. `load()` — parse localStorage; if no profiles, seed defaults and save; otherwise run badge migration if flag absent; ensure active profile valid; `loadExams()`. All storage access goes through guarded helpers; failed seed/migration writes show the error toast and set `Not saved` without throwing.
3. `renderPaletteSwatches()` — build the 24 swatch buttons once.
4. `render()` — rebuild everything from state:
   - `renderProfileSelect()` (sorted names),
   - sync toggle checked states (`timeFormatToggle`, `examTimeFormatToggle`, `weekendToggle`),
   - `applyDarkMode()`,
   - `initDayOptions()` and `initTimeOptions()` (rebuild selects in current 24h/12h format),
   - `buildGrid()`, `buildAgenda()`, `renderExams()`.
5. `initSupabase()` — tries to create client; registers `onAuthStateChange`; failures are caught and leave sync disabled.
6. Wire all DOM events (see §7.2), including `online`/`offline`, two 15 s intervals (pending sync; current-class highlight), visibility/focus refresh, keyboard shortcuts, install prompt, and service-worker registration.
7. No-op if `window.supabase` is absent; status displays Saved locally/Offline.

### 3.2 Rendering rules

- **Grid (`buildGrid`)**: clears `#grid`; sets `gridTemplateRows = 48px repeat(visibleDays, minmax(120px, auto))` (Sprint 2: auto-height day rows prevent wrapped class cards from being clipped); grid template columns come from CSS (`100px repeat(20, 1fr)`); renders `.corner`, 20 `.time-header` cells (`SLOTS`), per-day `.day-label` + 20 `.grid-cell` drop targets, then class blocks. A block is skipped if its day is not visible or if its rounded slot range is empty. Blocks receive `--cbg/--cbor/--ctx` inline via `classStyle()`, `draggable=true`, `role=button`, `tabIndex=0`, and an `aria-label` with code, badge, current state, day, and time range. Drag start (`beginDrag()`) captures the dragged block element before `requestAnimationFrame` adds `.dragging` (Sprint 2 fix for a null `currentTarget` error).
- **Agenda (`buildAgenda`)**: iterates `visibleDays()`; each `.agenda-day` is a day-level drop target; lists that day's classes sorted by start minutes; empty days show "No classes. Drop one here."; items are draggable editable rows with time column and content column.
- **Exam cards (`renderExams`)**: if empty, shows empty state and hides banner/list/clear/count badge (via `is-hidden`); otherwise sorts `exams` in place chronologically, computes next exam, shows the banner if any, then clears and rebuilds `#examsList` with DOM-created cards and escaped HTML templates.
- **Current-class refresh**: `updateCurrentClassHighlight()` toggles `is-current`, inserts/removes `.current-badge` (static innerHTML `<span class="pulse-dot"></span>NOW`), and does not rebuild the grid, avoiding focus/drag disruption.
- **Class-based UI state**: visibility, panel, selection, delete-button, auth-view, and exam empty/list/banner states toggle CSS classes (`.is-hidden`, `.selected`, `.active`, `.dimmed`, `.dragging`, `.drop-target`) rather than direct `.style` mutations. Remaining JS inline styling is limited to dynamic grid placement, `--cbg`/`--cbor`/`--ctx` custom properties via `classStyle()`, and the palette swatch color preview.

---

## 4. Data model

### 4.1 `localStorage` keys

| Key | Stored value | Writer(s) | Notes |
|---|---|---|---|
| `scheduleMaker.profiles.v1` | JSON object map `{ [profileId]: Profile }` | `save()`, `load()` migration, `applyCloudData()` | Source of truth for profiles. |
| `scheduleMaker.activeProfile.v1` | Raw string profile ID (not JSON) | `save()`, `applyCloudData()` | Falls back to first key if missing/invalid. |
| `scheduleMaker.prefs.v1` | JSON `{time24:boolean, darkMode:boolean, showWeekends:boolean}` | `save()`, `applyCloudData()` | Missing fields default to `false` during `load()`. |
| `scheduleMaker.exams.v1` | JSON array of Exam objects | `saveExams()`, `applyCloudData()` | Never present initially; loaded as `[]` if absent/invalid. |
| `scheduleMaker.badgesMigrated.v1` | `"true"` | `load()` | Internal one-time migration marker. |
| `scheduleMaker.lastKnownRevision.v1` | Numeric string (parseInt) | `persistSyncState()`, `handleSignOut()` (removes) | Internal sync baseline. |
| `scheduleMaker.hasPendingChanges.v1` | `"true"` / `"false"` | `save()`, `saveExams()`, `persistSyncState()`, `handleSignOut()` | Internal pending flag; persisted across reloads. |

No other localStorage keys are used. Any new key requires updating `src/AGENTS.md`, the SDS, and the Supabase schema/payload review.

All reads, writes, and removals go through `readStorageValue()`, `writeStorageValue()`, and `removeStorageValue()`, which catch quota/security errors and return success booleans/null reads. A failed write triggers the plain-language toast `"Couldn't save changes in this browser."` and the `Not saved` status (see §5.1). `persistSyncState()` restores/removes the previous revision value if its pending-flag write fails.

### 4.2 Entity shapes

```jsonc
// Profile (in profiles map, keyed by id)
{
  "id": "abc12345",
  "name": "Computer Engineering",
  "classes": [ /* Class[] */ ]
}

// Class
{
  "id": "k9x2p0ab",
  "day": 1,                         // 1=Mon … 7=Sun
  "start": "09:30",                 // HH:MM, 08:00–17:30, 30-min steps
  "end": "12:30",                   // > start, <= 17:30
  "code": "LNG321 S2",              // required, Name + Section
  "subtitle": "English for Engineering", // optional, <=120 chars
  "location": "CB1301",
  "instructor": "RACHANEE",
  "color": { "type": "palette", "id": "orange" }, // or {"type":"custom","bg":"#rrggbb","border":"#rrggbb","text":"#rrggbb"}
  "badge": "General"                // "" | "Major" | "General" | "Math" | "Science"
}

// Preferences
{ "time24": false, "darkMode": false, "showWeekends": false }

// Exam (localStorage / cloud / export)
{
  "id": "generated8",
  "rawDate": "19/10/2569",
  "formattedDate": "Mon, 19 Oct 2026",
  "weekday": "Monday",
  "formattedDateOnly": "19 Oct 2026",
  "beYear": 2569,
  "ceYear": 2026,
  "timestamp": 1792371600000,       // local start-of-exam timestamp
  "time": "13:00 - 16:00",         // normalized
  "durationHours": 3,
  "durationText": "3 hours",
  "code": "PRE380",
  "title": "ENGINEERING ECONOMICS",
  "room": "LIB108",
  "seat": "58",
  "remark": "",
  "cheatsheetStatus": "unset",      // unset | allowed | not_allowed | open_book
  "cheatsheetNote": "",
  "calculatorStatus": "unset",      // unset | allowed | not_allowed
  "calculatorNote": ""
}

// Export file
{
  "app": "Schedule Maker",
  "version": 1,
  "exportedAt": "ISO-8601",
  "profiles": [Profile, ...],       // array, not map
  "preferences": Preferences,
  "exams": [Exam, ...]
}
```

Exam statuses beyond `unset`/`allowed`/`not_allowed` include `open_book` for cheatsheets only. `formattedDate` is stored and exported but most UI uses `weekday`, `formattedDateOnly`, and `beYear`.

### 4.3 Cloud model (`schedule_sync`)

The code in `src/app.js` uses:

- Table: `schedule_sync`
- Fetch: `select("*").eq("user_id", currentUser.id)`
- Upsert payload: `{ user_id: currentUser.id, data: ScheduleData, revision: number, updated_at: ISO string }`
- `ScheduleData` (`data` JSON): `{ profiles: {id: Profile}, activeProfileId: string, preferences: Preferences, exams: Exam[] }`

**One row per authenticated user** is assumed by the fetch logic (`rows[0]`). The repository contains no SQL migration/RLS definition, so the live table constraints/policies are external. See §11 for the mismatch with `src/AGENTS.md` (which describes `{id, owner, profile_id, data, revision, updated_at}`) and the upsert conflict-target risk.

---

## 5. Persistence and state transitions

### 5.1 Local save flow

```
User action
  └─ mutate profiles/prefs/exams
       ├─ save() / saveExams()
       │    ├─ writeStorageValue(...) for each key       (try/catch, returns boolean)
       │    ├─ on any failed write:
       │    │    ├─ showStorageFailure(): toast "Couldn't save changes in this browser."
       │    │    ├─ updateSyncStatusUI("Not saved")      (sticky on both badges)
       │    │    └─ leave prior in-memory flags unchanged; no success status
       │    ├─ after all writes succeed:
       │    │    ├─ hasPendingChanges = true; PENDING key written "true"
       │    │    ├─ clearStorageFailureStatus()
       │    │    └─ status update:
       │    │         signed out  → "Saved locally" if online else "Offline"
       │    │         signed in   → offline ? "Offline"
       │    │                        : "Syncing…" + debounceSync(500 ms)
       └─ render() / renderExams() updates UI
```

`save()` writes profiles, active profile, preferences, and the pending flag together, so preference-only changes (24h/dark/weekend) also mark pending and sync. `saveExams()` writes the exams key and pending flag. Both return `false` without throwing when a write fails, leaving prior in-memory flags unchanged.

`persistSyncState(revision)` is used after successful cloud operations. It records the previous revision value, writes the new revision, then writes pending `"false"`. If the revision write fails it shows the storage failure and returns `false`. If the pending write fails it removes the revision key (when none existed before) or writes the previous value back, shows the failure, and returns `false`. In-memory `lastKnownRevision` and `hasPendingChanges` advance only after both writes succeed. `clearStorageFailureStatus()` clears the sticky `Not saved` status only after a later successful write. While the current status is `Not saved`, `updateSyncStatusUI()` coerces any status other than `Not saved` or `Conflict` back to `Not saved`.

### 5.2 Cloud sync state machine (`syncWithCloud(forceMode)`)

Preconditions checked in order:

1. No client or no signed-in user → status `Saved locally` (online) / `Offline`; return.
2. `navigator.onLine === false` → status `Offline`; return.
3. Set status `Syncing…`.
4. Fetch row for `user_id`. On fetch error → warn + `Saved locally`; return.

Then, based on the fetched row:

| Condition | Action | Result |
|---|---|---|
| No remote row | Upsert local payload with `revision = 1` | Upsert success + `persistSyncState(1)` → `lastKnownRevision=1`, pending `false`, `Synced`. Upsert error → `Saved locally`. Local tracking-write failure → `Not saved` + error toast, flags not advanced, no `Synced`. |
| `forceMode === "upload"` | Upsert local payload with `nextRev = max(lastKnown, remote) + 1` | Upsert success + `persistSyncState(nextRev)` → update revision, clear pending, `Synced`, toast "Uploaded local schedules to cloud". Upsert error → `Saved locally`. Tracking-write failure after upload → `Not saved` + error toast, revision/pending unchanged, no success toast. Always closes conflict modal. |
| `forceMode === "use_cloud"` | `applyCloudData(remote.data)` (guarded writes), then `persistSyncState(remoteRevision)` | Success → revision = remote revision, pending `false`, `Synced`, toast "Applied schedules from cloud". Local apply or tracking-write failure → `Not saved` + error toast, no success toast. Always closes conflict modal. |
| `forceMode === "merge"` | `merged = mergeScheduleData(local, remote)`; `applyCloudData(merged)`; upsert merged with `nextRev` | Success + `persistSyncState(nextRev)` → revision update, pending `false`, `Synced`, toast "Merged local and cloud schedules". Local apply failure or tracking-write failure → `Not saved`; upsert error → `Saved locally`. Always closes conflict modal. |
| `remoteRevision > lastKnownRevision && isDataDifferent(local, remote)` | Set status `Conflict` (both badges `.status-conflict`); open conflict modal; return | No overwrite. Both `#syncStatusBadge` and `#modalSyncStatus` read `Conflict` with `.status-conflict` while unresolved. Dismissing the modal keeps `Conflict`; the next sync re-fetches/re-evaluates and reopens if still conflicting. No stored pending-conflict row. |
| `hasPendingChanges` (and no conflict) | Upsert local payload with `nextRev = max(lastKnown, remote) + 1` | Success + `persistSyncState(nextRev)` → revision update, pending `false`, `Synced`. Upsert error → `Saved locally`. Tracking-write failure → `Not saved` + error toast, flags not advanced, no success claim. |
| Else if `remoteRevision > lastKnownRevision` | `applyCloudData(remote.data)`, then `persistSyncState(remoteRevision)` | Success → `Synced`. Local apply or tracking-write failure → `Not saved` + error toast. |
| Else | No upload/download needed | `Synced`. |

Exception handler: any thrown error logs a warning and sets `Saved locally` (online) or `Offline` (offline); a sticky `Not saved` status is preserved.

`isDataDifferent(a, b)` compares `canonicalStringify(a)` and `canonicalStringify(b)`. `canonicalStringify()` recursively sorts object keys, preserves array order, skips object properties whose value serializes as `undefined`, and serializes `undefined` array entries as `null`. Object key insertion order therefore does not affect equality.

### 5.3 Merge algorithm (`mergeScheduleData`)

1. Return `local` if no remote profiles; return `remote` if no local profiles.
2. Deep-copy remote profiles (`JSON.parse(JSON.stringify(...))`) into `mergedProfiles`.
3. For each local profile:
   - If the same profile ID exists in `mergedProfiles`: merge classes into a `Map` keyed by `class.id` or fallback `code_day_start`; remote classes inserted first, local classes added only when key is absent (remote wins on collisions). Assign merged `classes`.
   - Else if a remote profile exists with the same `name.trim().toLowerCase()`: merge classes into that matching remote profile with the same Map rule (remote entries win).
   - Else add a deep copy of the local profile under its own ID.
4. `activeProfileId`: local active ID if present in merged set, else remote active ID if present, else first merged profile key.
5. Preferences: `{...remote.preferences, ...local.preferences}` (local wins).
6. Exams: remote exams first into a `Map` keyed by `exam.id` or fallback `code_rawDate_time`; local-only exams appended; return array.
7. Return `{profiles: mergedProfiles, activeProfileId, preferences, exams}`.

Note: remote revisions are not preserved per profile/class; merge is a union with remote precedence on matching keys, then uploaded as a new global revision.

### 5.4 Triggers and retries

| Trigger | Behaviour |
|---|---|
| Local save (`save`/`saveExams`) while signed in + online | status `Syncing…`, 500 ms debounce to `syncWithCloud()` |
| 15 s interval | if signed in, pending, and online → `syncWithCloud()` |
| `online` event | signed in + pending → `Syncing…` + `syncWithCloud()`; signed in + no pending → `Synced`; signed out → `Saved locally` |
| `offline` event | status `Offline` |
| `onAuthStateChange` with user | `updateAuthUI()`, immediate `syncWithCloud()` |
| "Sync Now" button | `syncWithCloud()` + toast "Syncing..." |
| Conflict modal buttons | `syncWithCloud("upload")`, `syncWithCloud("use_cloud")`, `syncWithCloud("merge")` |

---

## 6. Exam tracker design

### 6.1 Parsing pipeline

```
rawExamText.value.trim()
  └─ parseRawExamSchedule(text)
       ├─ split lines (\r?\n), trim, drop empty
       ├─ Primary pass: per line
       │    ├─ skip if line equals/starts with any header word
       │    │   (exam date, exam time, course code, course title,
       │    │    exam room, seat no, remark)
       │    ├─ split by \t; if <4 fields, split by /\s{2,}/
       │    └─ if >=4 fields → processExamRow(parts[0..6])
       ├─ Fallback pass (only when list is empty and lines >= 5):
       │    └─ scan tokens for dd/mm/yyyy-like or "-" marker;
       │       take next 7 tokens and call processExamRow
       └─ sort by timestamp ascending
```

`processExamRow` pipeline:

1. Trim all fields; build uppercase combined string of date/time/code/title/room/remark.
2. Reject if combined contains `NO EXAM` or `NO-EXAM`; reject missing/`-`/digitless date; missing/`-` time; missing/`-`/NO EXAM room.
3. Normalize time matches `(\d{1,2})[.:](\d{2})` → zero-padded `HH:MM` (global).
4. Parse date with `^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})$`:
   - year < 100 → +2000;
   - year > 2400 → BE (`beYear=year`, `ceYear=year-543`); else CE (`ceYear=year`, `beYear=year+543`);
   - start hour/minute from normalized time (first `HH:MM` match, default 0:0);
   - `new Date(ceYear, month-1, day, startH, startM)` → `timestamp`;
   - format `formattedDate = "Www, D Mon CE"`, `formattedDateOnly = "D Mon CE"`, `weekday = full day name`.
   - If regex doesn't match date, timestamp stays 0 and raw strings are stored (but row still accepted if it contained a digit and wasn't "-").
5. Auto-detect cheatsheet/calculator rules from `remark + title + room` (uppercase) per the tables in §6.2.
6. Compute duration via `getExamDuration(normalizedTime)`; store `durationHours` (number or null) and `durationText` (or "").
7. Normalize seat/remark `-` or empty → `""`.
8. Return exam object with new `id`.

### 6.2 Auto-detection tables

| Field | Check order (case-insensitive substring of remark + title + room) | Result status | Note |
|---|---|---|---|
| Cheatsheet | `OPEN BOOK` or `OPEN-BOOK` | `open_book` | `Open Book Exam` |
| Cheatsheet | `NO CHEAT`, `CLOSED BOOK`, `CLOSED-BOOK` | `not_allowed` | `Closed Book` |
| Cheatsheet | `A4`, `CHEATSHEET`, `CHEAT SHEET`, `FORMULA` | `allowed` | remark, or `1 Page A4 allowed` if remark empty |
| Cheatsheet | none | `unset` | `""` |
| Calculator | `NO CALC`, `NO-CALC`, `WITHOUT CALC` | `not_allowed` | `No Calculator` |
| Calculator | `SCIENTIFIC` | `allowed` | `Scientific Calculator` |
| Calculator | `CALCULATOR`, `CALC` | `allowed` | `Calculator Allowed` |
| Calculator | none | `unset` | `""` |

Because checks are sequential `if/else if`, earlier rules win (e.g. "NO CHEAT" before "A4"). Calculator check order means "NO CALC" wins over "SCIENTIFIC".

### 6.3 Import merge and manual overrides

- Dedupe key is `${code}_${rawDate}`.
- New key → append parsed exam.
- Existing key → replace `exams[idx]` with the new parsed row, but first copy the old row's `cheatsheetStatus`, `cheatsheetNote`, `calculatorStatus`, `calculatorNote` (using `||`, so falsy old values fall back to new parse).
- Toast count equals total parsed rows, not newly appended rows.
- Loading the sample (`SAMPLE_EXAM_RAW`) replaces the entire `exams` array with the parsed result (4 valid exams; the 5 rows containing `NO EXAM-1` and the 3 dateless rows are filtered out).
- Permission dialogs: edits mutate the selected exam's status/note fields directly, call `saveExams()`, `renderExams()`, close modal, toast.

### 6.4 Time, duration, countdown, and study-gap helpers

- **`formatExamTime(timeStr, use24)`**: if `use24`, replace `h.mm`/`h:mm` with zero-padded `HH:MM`; else `formatTime12h` replaces time tokens with 12-hour AM/PM labels.
- **`getExamDuration(timeStr)`**: regex `(\d{1,2})[.:](\d{2})\s*[-–—to]+\s*(\d{1,2})[.:](\d{2})` (case-insensitive); computes minutes; wraps end past midnight if end ≤ start; returns `{hours, diffMinutes, text, shortText}` or `null`. Checks `diffMinutes <= 0` defensively.
- **`getExamCountdown(timestamp)`**: compares calendar-day starts of exam vs today in local time; returns `{text, status}` for `passed`, `today`, `tomorrow`, `upcoming`.
- **`getStudyGapInfo(exam, prevExam)`**:
  - First exam (`!prevExam`): uses days from today's start to exam day start. `>1` → `${daysUntil-1} day(s) to study until exams begin`, type `first`; `===1` → "Half a day to study before exams begin", type `tight`; `===0` → "First exam is today", type `tight`; otherwise `null`.
  - Later exam: calendar-day diff vs previous exam. `<=0` → same-day message, `tight`; `===1` → half-day after prev, `tight`; `>1` → `studyDays = diff-1`, text "1 day"/"N days to study after `<prev.code>`", type `tight` if `studyDays <= 1` else `normal`.
- **Next exam selection**: `renderExams()` sorts chronologically then finds the first exam with `timestamp >= Date.now() - 3h`; this one gets `.is-next` and the banner. Exams older than the 3-hour grace window only render as passed cards.

### 6.5 Course color and badge resolution

- `extractBaseCourseCode(code)`: matches `^([A-Z]{2,5}\s*\d{3,5})` after trim/uppercase and strips spaces; else returns the first whitespace-separated token.
- `courseCodesMatch(a, b)`: exact uppercase equality, OR equal extracted base codes, OR one code contains the other's base code (substring check).
- `getBadgeForCourse(code)`: checks active profile classes first; if any match, returns the first matching class with a badge or `""`; otherwise checks other profiles in insertion order and returns on the first profile with matches (badge or `""`); returns `""` if no class matches. Consequences: a match in the active profile without a badge masks badges in other profiles; an earlier profile with matching but unbadged classes masks later profiles.
- `getColorForCourse(code)` precedence:
  1. Direct match in active profile classes → that class's color.
  2. Direct match in any profile → that class's color.
  3. Department prefix (letters of extracted base code) matches start of base code of a class in active profile → its color.
  4. Badge match in active profile (using `getBadgeForCourse`) → that class's color.
  5. Default palette: Major / CPE / PRE → blue; Math / MTH → green; Science / PHY / CHM / SCI → purple; General / LNG / GEN → orange; fallback blue.

Exam cards and banner receive `classStyle(color)` custom properties, and CSS mixes them with theme surfaces.

---

## 7. UI and interaction design

### 7.1 Layout and responsive rules

| Breakpoint / feature | Rule |
|---|---|
| ≥1024px | `.view--grid` block, `.view--agenda` none; grid view vertically centered with `min-height: calc(100vh - 200px)`; agenda hidden. |
| 1024–1199.98px | Compact grid chrome: `.class-block` padding `var(--space-8)` and `.class-block .current-badge` horizontal padding `0`, keeping badge/NOW content contained in narrow 1-hour columns below the 1200px page max. |
| <1024px | `.view--grid` none, `.view--agenda` block; agenda `.meta` stacks vertically (`flex-direction: column`, gap `var(--space-8)`). |
| ≤640px | Header aligns start; header-top aligns flex-start; main tabs and controls take full width and wrap; selects flex with `160px` basis; shortcut list single column; `.exams-container` padding `var(--space-16)`. |
| ≤520px | Dialog width 100%, padding `var(--space-16)`; forms single column; top form row 2 columns with first field full width; custom colors single column; swatches 2 columns. |
| Container query | `.class-block { container-type: inline-size }`; when the card's inline size is `≤80px`, `.category-badge` horizontal padding collapses to `0` while its chip background/ring stay, preventing badge overflow in narrow 1-hour cards. |
| `prefers-reduced-motion` | All transitions/animations (control/theme transitions, modal/toast entrance, `.is-current` block and `.pulse-dot` pulses, syncing-status pulse) are declared only inside `@media (prefers-reduced-motion: no-preference)`. Base/final visual states live outside and no reduce block or `!important` is needed; reduced-motion users get static final states. |
| Grid template | CSS `grid-template-columns: 100px repeat(20, 1fr)`; JS sets row template `48px repeat(visibleDays, minmax(120px, auto))`. |

Tabs are not routed: `switchMainTab()` toggles the `.is-hidden` class on `#scheduleTabContent`, `#examsTabContent`, and `#scheduleControls`, plus active classes/`aria-selected`. Active main tab resets to `schedule` on reload (`activeMainTab` not persisted).

### 7.2 DOM and CSS contract

`src/app.js` creates much of the DOM by hand. The names below are load-bearing; CSS redesign must preserve them (from `src/AGENTS.md`):

- **Schedule:** `.schedule-grid`, `.corner`, `.time-header`, `.day-label`, `.grid-cell`, `.class-block` (`is-current`, `dimmed`, `dragging`, `drop-target`), `.class-code-row`, `.class-code`, `.class-sub`, `.class-subtitle`, `.class-badges-wrap`, `.current-badge`, `.pulse-dot`.
- **Agenda:** `.agenda`, `.agenda-day`, `.agenda-item`, `.agenda-time`, `.agenda-content`, `.agenda-code-row`, `.agenda-badges-wrap`.
- **Badges:** `.category-badge--major|general|math|science`.
- **Exams:** `.exams-container`, `.exams-header`, `.exam-card` (`is-next`), `.exam-card-delete`, `.exam-card-top`, `.exam-date-badge`, `.exam-weekday`, `.exam-date-num`, `.exam-be-year`, `.exam-duration-pill`, `.exam-countdown` (`upcoming|tomorrow|today|passed`), `.exam-code-row`, `.exam-code`, `.exam-title`, `.exam-study-gap` (`normal|tight|first`), `.exam-indicators-row`, `.cheatsheet-pill` (`allowed|not-allowed|open-book|unset`), `.calculator-pill` (`allowed|not-allowed|unset`), `.pill-sym`, `.pill-text`, `.exam-meta-grid`, `.exam-meta-item`, `.exam-meta-label`, `.exam-meta-val`, `.next-exam-banner`, `.banner-info`, `.banner-label`, `.banner-course`, `.banner-meta`, `.exams-empty-state`.
- **Modals/forms:** `.modal` (`show`), `.backdrop`, `.dialog`, `.form`, `.dialog-footer`, `.swatch`, `.color-tabs`.
- **Dynamic color contract:** `classStyle(color)` injects inline `--cbg`, `--cbor`, `--ctx` on class blocks, agenda elements, exam cards, and the next-exam banner. CSS consumes them via `var(--cbg, fallback)`, `var(--cbor, fallback)`, `var(--ctx, fallback)`; do not hardcode palette IDs in CSS selectors.
- **Class-based state and replacement classes:** `.is-hidden` for static show/hide (tabs, panels, auth views, delete button, exam empty/list/banner states, count badge, auth message); `.selected`/`.active` for swatches, tabs, and badges; `.status-synced`, `.status-syncing`, `.status-saved-locally`, `.status-offline`, `.status-conflict`, `.status-not-saved` on sync badges; replacement layout/component classes `.custom-panel`, `.auth-label`, `.auth-input`, `.auth-send-btn`, `.auth-signed-in-inner`, `.auth-signed-in-label`, `.auth-user-email`, `.auth-status-row`, `.auth-status-label`, `.auth-actions`, `.auth-sync-btn`, `.raw-exam-textarea`, `.dialog-desc`, `.app-footer`.

Key element IDs: header `#syncStatusBadge`, `#accountBtn`, `#profileSelect`, `#newProfileBtn`, `#renameProfileBtn`, `#duplicateProfileBtn`, `#deleteProfileBtn`, `#addClassBtn`, `#badgeFilterSelect`, `#importBtn`, `#exportBtn`, `#importFile`, `#installBtn`, `#shortcutsBtn`, `#timeFormatToggle`, `#weekendToggle`, `#darkModeToggle`; tabs `#tabScheduleBtn`, `#tabExamsBtn`, `#scheduleTabContent`, `#examsTabContent`, `#scheduleControls`; schedule `#grid`, `#agenda`; exam tracker `#examCountBadge`, `#examsSummaryText`, `#openExamImportBtn`, `#clearExamsBtn`, `#examTimeFormatToggle`, `#nextExamBanner`, `#examsList`, `#examsEmptyState`, `#emptyImportBtn`, `#loadSampleExamsBtn`; modals `#classModal`, `#shortcutsModal`, `#accountModal`, `#conflictModal`, `#examImportModal`, `#cheatsheetModal`, `#calculatorModal`; `#toast`.

### 7.3 Event wiring summary

| Area | Events |
|---|---|
| Profiles | `profileSelect` change; new/rename/duplicate/delete buttons; native `prompt`/`confirm`/`alert`. |
| Class dialog | Add button opens blank; class block click / Enter / Space opens edit; backdrop/cancel/Esc close; save calls `upsertClass`; delete calls `removeClass`; color tabs switch palette/custom panels; swatches click/Enter/Space select. |
| Badge picker | Option buttons set hidden `#classBadge` and active styling/`aria-checked`. |
| Filters | `badgeFilterSelect` change updates filter and rebuilds grid/agenda (not persisted). |
| Schedule toggles | `timeFormatToggle` and `examTimeFormatToggle` write `prefs.time24`; `weekendToggle` writes `prefs.showWeekends`; `darkModeToggle` writes `prefs.darkMode`; each calls `save()` and `render()`. |
| Drag/drop | `dragstart` stores `draggedClassId` and sets dataTransfer text; drop on grid cell passes day+start; drop on agenda day passes day only. |
| Export/import | Export button / `E`; Import button / `I` triggers hidden file input; change imports first file. |
| Shortcuts | Global keydown: Esc closes any open modal; otherwise if no modal open and not typing and no modifier: A/E/I/? actions. |
| Account/sync | Account button opens modal; magic-link button; Sync Now; Sign Out; conflict options (`upload`/`use_cloud`/`merge`) and backdrop/Escape dismissal (keeps `Conflict` status; next sync reopens if unresolved); online/offline; 15 s pending retry; visibility/focus/15 s current-class refresh. |
| Exam tracker | Tab buttons; paste buttons; sample insert/load; parse; cancel/backdrop; delete card button; cheatsheet/calculator pill buttons and modal option buttons/backdrop/cancel/save. |
| PWA | `beforeinstallprompt` shows Install button; click prompts; `appinstalled` hides and toasts; service-worker registration/update listeners. |
| Service worker | App posts `{type:"SKIP_WAITING"}` to a waiting worker and reloads once on `updatefound`→`installed` only when a controller already exists. `src/service-worker.js` has a `message` listener that calls `self.skipWaiting()` for `{type:"SKIP_WAITING"}`. |

### 7.4 UI redesign — Sprint 2 implemented scope

`src/styles.css` was rewritten in Sprint 2 from the Raycast-derived `DESIGN.md` direction while keeping every DOM/JS hook in §7.2 and existing behavior. Sprint 2 covers the shared shell and the Schedule workspace; full Exam Tracker styling and inner content of the non-class dialogs remain Sprint 3.

- **Token block (`src/styles.css` lines 1–176):** `:root` defines the `DESIGN.md` primitives (void black, ink, obsidian, graphite, smoke, ash, mist, iron, coral pulse, ember hush, hairline; decorative-only Electric Sky/Cobalt Edge/Deep Space/Info Blue/Success Green are declared but never used for chrome/status), Inter type tokens (11–64px scale, weights 400–700, no negative tracking) with metadata-only monospace fallback (`--font-geistmono` → `--font-mono`), spacing (`--space-8/12/16/24/32/40` on the 8px grid), radii (cards 16px, large cards 20px, buttons/inputs 8px, badges 6px, pills 9999px, icon containers 99999px), and the light `--shadow-key` inset stack. Semantic aliases keep existing names working: `--bg`, `--surface`, `--surface-2`, `--surface-3`, `--text`, `--text-2`, `--text-3`, `--border`, `--border-strong`, `--accent`, `--accent-ink`, `--accent-tint`, `--accent-strong`, `--focus-ring`, `--primary-bg`, `--primary-bg-hover`, `--primary-text`, `--toast-bg`, `--toast-text`, `--backdrop`, `--shadow-key`.
- **Light theme (default, `prefs.darkMode = false`):** derived from the same primitives: bg `#f1f1f1`, surface `#fafafa`, surface-2 `#ececec`, surface-3 `#e2e2e2`, text `#161719` / `#3f4143` / `#5c5e61`, borders `#d2d2d2` / `#808080`, accent `#ff6363` with ink `#040506`, accent-strong/focus `#c23b3b`, primary `#1b1c1e` on `#fafafa`, accent tint `#ffecec`. The light `--shadow-key` uses a top white inset, a hairline ring, and a bottom dark inset.
- **Dark theme (`html.dark`):** canvas `#040506`, surfaces `#07080a` / `#111214` / `#1b1c1e`, text `#ffffff` / `#e6e6e6` / `#9c9c9d`, borders `#363739` / `#6a6b6c`, accent `#ff6363` with ink `#040506`, focus/accent-strong `#ff6363`, accent tint `#452324`, primary `#e6e6e6` with Iron `#454647` text, toast `#e6e6e6` on `#111214`; `--shadow-key` resolves to `--shadow-subtle-3` (inset top highlight + hairline ring + inset bottom shade). No outer drop shadows on cards.
- **Schedule workspace:** rewritten base, shell/header/tabs/controls, grid, agenda, class blocks, neutral category badge chips (`.category-badge--major|general|math|science` with readable labels), `.is-current` + `.current-badge` + `.pulse-dot`, `.dragging`/`.drop-target`/`.dimmed` states, class modal, color tabs, 24 palette swatches, custom color inputs, shared modal/backdrop/dialog/toast/footer chrome, and focus-visible rings. Course blocks/agenda rows mix `--cbg`, `--cbor`, `--ctx` with theme surfaces/text (cards 85% `--cbg` + surface, stripe 65% `--cbor` + text, text 68% `--ctx` + `--text` in light); no palette IDs are hardcoded in CSS.
- **Legacy Exam Tracker styles:** tokenized for light/dark theme compatibility only (no raw palette colors outside the token block); full exam-specific restyle (header controls, empty state, banner, cards, study-gap/cheatsheet/calculator pills) and inner content of exam import, cheatsheet, calculator, account, conflict, and shortcuts dialogs remain **Sprint 3**.
- **Motion and accessibility:** motion lives only inside `@media (prefers-reduced-motion: no-preference)`; no `!important`; base states are final. Reduced motion and focus-visible verified in STS §6.3. Pre-existing focus trap/restore and keyboard-move gaps remain `D-08` (Sprint 4).
- **Unchanged/deferred:** manifest `background_color`/`theme_color` and `meta[name="theme-color"]` remain `#f9fafb`/`#2563eb`; PWA assets untouched; footer version stays `V2.8.0` pending Sprint 4 release bump; default theme stays light.

---

## 8. Import / export design

### 8.1 Export

`exportSchedules()` builds an in-memory object with arrays (`Object.values(profiles)`), serializes with 2-space indentation, creates a `Blob` (`application/json`), triggers an `<a download="schedule-maker-YYYY-MM-DD.json">` click using an object URL, removes the link, revokes the URL on a `setTimeout(0)`, and toasts. No server involvement.

### 8.2 Import validation and sanitization

| Step | Rule |
|---|---|
| File guard | Missing file or `size > 2,000,000` → alert error. Parse failure → alert. |
| Shape detection | `data.profiles` array preferred; else if `data.name` and `data.classes` array, wrap as single profile; exams considered if `Array.isArray(data.exams)`. If neither profiles nor exams → error. |
| Profile guard | Max 100 profiles; each must be an object with `classes` array and ≤500 classes; new profile ID generated; name `String(name or "Imported schedule").slice(0,80)` (empty/missing name falls back to "Imported schedule"). |
| Class guard (`cleanImportedClass`) | Object required; `day` integer 1–7; `start`/`end` validated with `validateTimes` (08:00–17:30, 30-min steps, end > start); code required non-blank; text truncated (code/location/instructor 200, subtitle 120); palette color must match a known palette ID else blue; custom color must have 6-digit hex bg/border/text else blue; badge must be in `VALID_BADGES` else `""`; new class ID generated. |
| Exam guard (`cleanImportedExam`) | Non-object or missing code → dropped; fields converted to strings capped at 200; `beYear`/`ceYear`/`timestamp`/`durationHours` numeric or null; IDs preserved or generated; cheatsheet/calculator statuses default `"unset"`, notes `""`. |
| Apply | Profiles appended to existing profiles (no deletion of existing profiles); first imported profile becomes active; if `validExams.length > 0`, `exams = validExams` and `saveExams()` is called first; only when that succeeds (or no valid exams are present) is `save()` called. `render()` always runs; the success toast appears only when all writes succeed. Storage failures show the error toast/`Not saved` status and skip the success toast. File input cleared in `finally`. |

Edge behaviour worth testing: an import containing `exams: []` (or only invalid exam rows) leaves existing exams untouched; an import containing profiles does not remove existing profiles; an error in any class aborts the whole import before profiles are added (because validation mapping precedes the add loop, except exams are applied after).

---

## 9. Service worker and PWA design

### 9.1 Manifest (`manifest.webmanifest`)

- `name`: "Schedule Maker", `short_name`: "Schedule", `description`: "Create and organize your class schedule, online or offline."
- `start_url`/`scope`: `./`; `display`: `standalone`; `orientation`: `any`.
- `background_color`: `#f9fafb`; `theme_color`: `#2563eb`; `src/index.html` meta `theme-color` remains `#2563eb` (deliberately unchanged by Sprint 2; PWA chrome colors were left for a separate decision after Sprint 4).
- Icons: `icons/icon-192.png`, `icons/icon-512.png`, `purpose: "any maskable"`.

### 9.2 Service worker lifecycle (`src/service-worker.js`)

- Constant `CACHE` is `"schedule-maker-v15"` (aligned with HTML `?v=15`); `ASSETS` lists `./`, `./index.html`, `./styles.min.css`, `./app.min.js`, `./manifest.webmanifest`, `./icons/icon-192.png`, `./icons/icon-512.png`.
- **install:** `caches.open(CACHE).then(cache.addAll(ASSETS)).then(skipWaiting)`. If any asset fails, install fails.
- **message:** `{type:"SKIP_WAITING"}` calls `self.skipWaiting()`.
- **activate:** delete every cache key except current `CACHE`, then `clients.claim()`.
- **fetch:** only GET requests from the same origin are intercepted. Strategy is network-first: fetch request; on a successful `basic` response, clone and `cache.put`; on network failure, return `caches.match(request)` or fall back to `caches.match("./index.html")`. Cross-origin requests (Supabase, Google Fonts) bypass the worker.
- **Registration in app.js:** `navigator.serviceWorker.register("./service-worker.js")`; if `reg.waiting`, posts `{type:"SKIP_WAITING"}`; listens for `updatefound` → `installing.statechange` → if state `"installed"` and `navigator.serviceWorker.controller` exists, calls `window.location.reload()`.
- **Update flow:** on first visit there is no controller when the worker installs, so no reload occurs; on an update with an existing controller the installing worker activates (install's `skipWaiting()` and/or the handled `SKIP_WAITING` message), the page reloads once, and the new cache version takes over without a loop. Verified per STS TC-083.

---

## 10. Security, privacy, and error-handling design

| Concern | Design in code | Residual risk / note |
|---|---|---|
| XSS / HTML injection | `escapeHtml()` for every interpolated dynamic value inserted through `innerHTML` (banner, cards, toast text via `textContent`); most DOM built with `createElement` + `textContent`. | Static-template innerHTML fragments (NOW badge, palette swatch preview) use trusted constants; any new dynamic interpolation must be escaped. No CSP header/meta. |
| Secrets | Only public Supabase URL + anon key exist in client; comments document why anon JWT is used. | Public repo; real protection depends on Supabase RLS and table grants external to this repo. |
| Auth | Supabase email magic link/OTP; `onAuthStateChange` drives UI; `emailRedirectTo` is the current URL with the hash stripped. | Session storage handled by supabase-js in browser storage; sign-out clears local revision/pending flags. The current origin must be listed in Supabase Auth Redirect URLs (for local work, e.g. `http://localhost:3000/**`); otherwise Supabase falls back to the production Site URL. |
| Import safety | 2 MB file limit, shape guards, profile/class count limits, text truncation, hex and palette allowlists, new IDs. | No JSON schema library; `cleanImportedExam` has no array-size cap (bounded indirectly by 2 MB file). |
| Data at rest | Schedules/exams in plaintext localStorage; export JSON plaintext. | Anyone with device/browser profile access can read data; no encryption requirement currently. |
| Sync integrity | Local-first guarded writes, pending flag, revision compare, manual conflict choices with `Conflict` status, key-order-insensitive canonical comparison, merge with remote precedence, try/catch around all network calls. | See §11: upsert conflict-target assumption (`D-02`) and no per-item deletion propagation in merge (`D-10`) remain open. |
| Destructive actions | Native `confirm` for delete profile/class/exam/clear all; last profile guarded. | Native `prompt` rename; no undo/history. |
| Third parties | Supabase (auth/data), jsDelivr (JS library), Google Fonts (Inter). | These requests expose user IP to third parties; offline CDN assets may fail without breaking local core. |
| Error handling | Sync errors warn to console and fall back to status; Supabase init wrapped in try/catch; invalid localStorage JSON resets to defaults; import errors alert. All localStorage reads/writes/removals use guarded helpers; failed writes toast "Couldn't save changes in this browser." and set sticky `Not saved`, restoring/withholding sync tracking flags. | `load()` JSON catch still resets profiles silently (then re-seeds if empty); failed storage after a successful cloud upload leaves cloud ahead of local tracking until a later successful save. |

---

## 11. Known discrepancies, design gaps, and risks

These are intentionally recorded so SRS/STS and future work stay honest about the current implementation.

**Sprint 1 status:** `D-01`, `D-03`, `D-04`, `D-05`, `D-09`, and `D-11` are resolved and deployed in `6d4fb17` (verified per STS TC-045, TC-083, TC-094, TC-095). `D-02` (unverified live Supabase PK/unique/RLS), `D-06`, `D-07`, `D-08`, `D-10`, and `D-12` remain open.

**Sprint 2 status (2026-12-26, deployed in `bc5a2d2` and live-verified):** `D-05` remains resolved at **v15** (source and root aligned). `D-07` is **partially resolved**: the token system, derived light theme, shell, Schedule grid/agenda/badges/class modal/color picker are implemented, deployed, and verified, and the Sprint 2 antislop Delivery Gate passed; Exam Tracker surfaces and inner non-class dialogs remain Sprint 3. `D-12` is **partially resolved**: the reduced-motion `!important` override is gone (motion only under `prefers-reduced-motion: no-preference`, zero `!important`), while manual footer/package version sync remains open. `D-08` (modal focus trap/restore, keyboard reschedule) remains open for Sprint 4. `D-02`, `D-06`, and `D-10` are untouched.

| ID | Discrepancy / gap | Evidence | Impact | Suggested follow-up |
|---|---|---|---|---|
| D-01 | **Resolved (Sprint 1) — cloud schema contract aligned.** `src/AGENTS.md` now documents `schedule_sync` as one row per authenticated user keyed by `user_id` with columns `{user_id, data, revision, updated_at}`; `data` holds `{profiles, activeProfileId, preferences, exams}`. | `src/AGENTS.md` Supabase table vs `syncWithCloud()` | Resolved for documentation/code consistency; live table constraints/RLS remain under D-02. | None for docs; keep contract aligned and verify live table under D-02. |
| D-02 | **Open — upsert conflict target relies on unverified live table constraints.** `.upsert({user_id, ...})` passes no `onConflict`; PostgREST/supabase-js defaults to primary key conflict resolution. It works only if `user_id` is the PK/unique conflict target (or id supplied). | `syncWithCloud()` upsert calls; no SQL/RLS in repo | If PK is `id` rather than `user_id`, uploads could fail or insert duplicates; fetch assumes one row. | Inspect live table PK/unique constraints and RLS policies; likely pass `{onConflict: 'user_id'}` or align PK. Add integration test. |
| D-03 | **Resolved (Sprint 1) — real `Conflict` status.** Conflict detection sets both `#syncStatusBadge` and `#modalSyncStatus` to `Conflict` with `.status-conflict` while unresolved; dismissing keeps `Conflict` and the next sync reopens if still conflicting; Upload local / Use cloud / Merge finish on the real result. Unused `pendingConflictRemoteRow` was removed; each sync re-evaluates the fetched row. | `updateSyncStatusUI()`, conflict branch in `syncWithCloud()`, `openConflictModal()`/`closeConflictModal()` | Resolved; no stale `Syncing…` while the modal is open. | None. |
| D-04 | **Resolved (Sprint 1) — SW handles `SKIP_WAITING`.** `src/service-worker.js` `message` listener calls `self.skipWaiting()` for `{type:"SKIP_WAITING"}`. | `src/service-worker.js`; STS TC-083 | Resolved; update lifecycle verified with single reload and no console errors. | None. |
| D-05 | **Resolved (Sprint 1/2) — cache version aligned.** `scripts/build.mjs --bump` persists bumped versions to `src/index.html` and `src/service-worker.js` as well as root artifacts; source and root were aligned at v14 in Sprint 1 and at **v15** in Sprint 2 (deployed in `bc5a2d2`; `?v=15`, `schedule-maker-v15`). | `scripts/build.mjs`, `src/`, root artifacts; STS TC-003, §6.3 | Resolved. | Bump on each shipping change and commit source + root artifacts together. |
| D-06 | **No automated test suite or CI.** `tests/` contains only a README; `npm run check` is syntax-only. | `tests/README.md`, `package.json` | Regressions in parser/merge/sync/UI are caught only manually. | Choose runner (e.g. `node --test` for pure logic + Playwright for UI), add scripts/CI with user approval. |
| D-07 | **Partially resolved (Sprint 2) — tokens, shell, and Schedule workspace remodeled; Exam Tracker remains.** `specs/ui-redesign-dark.md` has 17 of 20 checkboxes checked; the 3 unchecked are the Exam Tracker dark-surface requirement, its exams-tab acceptance criterion, and the full "all existing functionality" line (exam-import dialog/PWA install checks carried to Sprint 3/4). Old tokens (`#0f172a`, `#60a5fa`, etc.) and `!important` are gone; 25-color contrast/layout audit and antislop Delivery Gate passed (STS §6.3); deployed in `bc5a2d2` (v15) and live-verified on GitHub Pages. Design Read: ENERGY 2 / RHYTHM 1 / MOTION 1. | `specs/ui-redesign-dark.md`, `specs/sprint-02-schedule-remodel.md`, `src/styles.css`, `docs/STS.md` §6.3 | Shell/Schedule design system deployed at v15 in `bc5a2d2` and live-verified; NFR-014–NFR-018 partially met until Exam Tracker/dialogs are restyled. | Sprint 3 restyles Exam Tracker cards/banner/pills and inner exam/auth/conflict/shortcuts dialogs, ticks the remaining exam boxes, and re-runs TC-100–TC-104. |
| D-08 | **Modal accessibility gaps.** No focus trap, no focus restoration to trigger on close; Escape closes all open modals; class drag has no keyboard move alternative (keyboard only opens edit). | `openClassModal`/close helpers; events section | Keyboard/screen-reader users cannot fully operate drag rescheduling; focus can escape dialog to background. | Add focus trap/return focus; provide move controls or dialog fields for day/time (already editable in dialog); document divergence. |
| D-09 | **Resolved (Sprint 1) — guarded storage writes.** `readStorageValue`/`writeStorageValue`/`removeStorageValue` catch quota/security errors; failed writes toast "Couldn't save changes in this browser." and set sticky `Not saved` on both badges; pending/revision flags advance only after writes succeed and partial sync-state writes restore the previous revision. | `src/app.js` Storage/Sync sections; STS TC-095 | Resolved; no uncaught storage exceptions; failed saves never claim success. | None. |
| D-10 | **Merge does not propagate deletions.** Merge is a union; deleting a class/exam/profile on one device then merging with a stale cloud/device copy brings deleted items back (unless deleted items are absent from remote—remote is copied first, so remote copies of local-deleted items persist). | `mergeScheduleData()` | Expected union semantics, but can surprise; conflicts are revision-based not item-tombstone-based. | Document union semantics as product rule (already in FR-041); consider tombstones only if product needs true deletion sync. |
| D-11 | **Resolved (Sprint 1) — key-order-insensitive equality.** `canonicalStringify()` recursively sorts object keys, preserves array order, skips undefined object properties, and maps undefined array entries to `null`; `isDataDifferent()` compares canonical strings. | `canonicalStringify()`, `isDataDifferent()`; STS TC-094 | Resolved; reordered equal payloads no longer trigger conflicts. | None. |
| D-12 | **Partially resolved (Sprint 2) — reduced-motion `!important` removed; version drift remains.** All motion now lives only inside `@media (prefers-reduced-motion: no-preference)` with base final states and zero `!important`; verified at 1440 and 375 in Sprint 2 (deployed in `bc5a2d2`). Footer version `V2.8.0` is still hardcoded in `src/index.html` and `package.json` version 2.8.0 must be kept in sync manually. | `src/styles.css` motion block; `src/index.html` footer; `package.json`; STS §6.3 | Reduced-motion/spec conflict resolved; release version drift remains for Sprint 4. | Add version checklist and apply the release bump in Sprint 4. |

---

## 12. Traceability summary (requirements → design components)

| Requirements | Primary design components | Key functions / files |
|---|---|---|
| FR-001–FR-003, FR-022 | State, Storage, Profile Actions, Event wiring | `defaultProfiles`, `load`, `save`, profile handlers, `AGENTS`-owned migration key |
| FR-004–FR-010 | Modal Logic, Class Actions, Initialization (grid/agenda), badge picker, CSS variables | `openClassModal`, `upsertClass`, `removeClass`, `validateTimes`, `classStyle`, `buildGrid`, `buildAgenda`, badge/filter handlers |
| FR-011–FR-018 | Initialization, CSS responsive rules, toggles | `visibleDays`, `initDayOptions`, `moveClass`, `isClassCurrent`, `updateCurrentClassHighlight`, `applyDarkMode` |
| FR-019–FR-021 | Events, shortcuts modal, toast | keydown listener, `openShortcuts`, `showToast` |
| FR-023–FR-027 | Import / Export section | `exportSchedules`, `importSchedules`, `cleanImportedClass`, `cleanImportedExam` |
| FR-028–FR-044 | Sync & Account section, account/conflict modals, Storage guards | `initSupabase`, `sendMagicLink`, `handleSignOut`, `syncWithCloud`, `mergeScheduleData`, `applyCloudData`, `updateSyncStatusUI`, `persistSyncState`, `canonicalStringify`, `isDataDifferent` |
| FR-045–FR-065 | Exam Tracker section, exam modals, Events | `switchMainTab`, `parseRawExamSchedule`, `processExamRow`, `getExamDuration`, `getExamCountdown`, `getStudyGapInfo`, `getColorForCourse`, `getBadgeForCourse`, `renderExams`, permission modal handlers |
| FR-066–FR-068 | Service worker, manifest, PWA events | `src/service-worker.js`, registration in Events, install button/prompt handlers |
| FR-069–FR-071 | Dialog markup/CSS, Events, footer | modal ARIA attributes, Escape/backdrop handlers, toast, footer version |
| NFR-001–NFR-013 | Whole app, build script, CSS, tests | `scripts/build.mjs`, `package.json`, `src/AGENTS.md`, `docs/STS.md` |
| NFR-014–NFR-018 (Sprint 2 implemented for tokens/shell/schedule/modal; Exam Tracker + remaining dialogs Sprint 3) | `src/styles.css` token block and rewritten shell/schedule/modal styles (+ two minimal JS fixes) | `specs/ui-redesign-dark.md`, `DESIGN.md`, compatibility contract §7.2, STS §6.3 |
