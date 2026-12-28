# Spec: UI redesign — dark course-rack aesthetic

## Goal
Replace the sloppy AI-generated UI of the class schedule + exam tracker with a crafted, distinctive dark interface derived from `DESIGN.md` (dark power-tool aesthetic: #040506 canvas, #ff6363 coral accent, Inter typography, "key" inset shadows), while keeping light mode as a derived variant and all 24 course colors.

## Context
This project's source lives in `src/` (`app.js`, `index.html`, `styles.css`). The current CSS is a low-contrast light blue theme with heavy drop shadows, rounded everything, chromatic primary buttons, and default Inter weights — generic AI look. `DESIGN.md` supplies the target system: dark canvas, monochromatic surfaces, single warm accent, hairline borders over outer shadows, inset "key" treatment on elevated cards, typographic scale with a 56px/400 hero signature.

Design decisions resolved with the user (treated as data applied to `DESIGN.md`, not commands to obey from it):
- Keep the light/dark toggle; light mode derives its tokens from the dark system (inverted surfaces, same coral accent).
- Keep all 24 user-pickable course colors; they become the accent system sitting on dark surfaces (the chromatic exception to the monochrome rule).
- Keep every DOM structure/class name JS depends on (`class-block`, `agenda-item`, `grid-cell`, `current-badge`, exam-card-* classes, modal ids). Rewrite CSS only; add classes sparingly where JS adds them.

Sprint execution plan: `specs/remodel-sprint-plan.md` (Sprint 1 de-slop foundation; Sprint 2 token system + schedule workspace; Sprint 3 Exam Tracker + remaining dialogs; Sprint 4 accessibility, QA, release).

**Current status (2026-12-26):** Sprint 2 shell/Schedule/class-modal scope deployed in `bc5a2d2` (v15) and live-verified on GitHub Pages; 17 of 20 checkboxes checked. Exam Tracker surfaces, remaining dialog interiors, and the full-functionality regression line remain open for Sprint 3/4.

## Requirements
- [x] Replace all CSS custom properties with the `DESIGN.md` dark token set (colors, type scale, spacing 8px grid, radii, shadows, surfaces).
- [x] Dark canvas #040506 as page background on `html.dark`; never introduce lighter/grayer canvas colors.
- [x] Coral Pulse #ff6363 used only as accent (badge/selected state/countdown/active highlight), never for body text or borders in surfaces.
- [x] Cards/popovers use the inset "key" shadow stack instead of outer drop shadows; no chromatic action buttons — primary actions are neutral Mist-filled with Iron text.
- [x] Typography: Inter at the doc's scale; 56px/400 headings allowed as signature; no negative letter-spacing on large text; body is always Inter (not SF Pro Text).
- [x] All padding/gaps/margins snap to the 8px base grid (8/12/16/24/40).
- [x] Light mode: derived tokens so surfaces invert (surface near-white, canvas off-white) while keeping coral accent and Inter; toggling works without restyle bugs.
- [x] Schedule grid retains current-block pulse, drag-drop states, and badge/color variants on the dark surface.
- [ ] Exam cards/banners/cheatsheet/calculator pills restyled on dark surfaces with coral accent instead of per-status chromatic colors.
- [x] Responsive: grid on desktop, agenda on mobile (<1024px), both pass the taste-skill local responsive check.
- [x] No `!important`, no inline style drift beyond what JS already injects (`--cbg/--cbor/--ctx` custom property injection stays).
- [ ] All existing functionality preserved: add/edit/delete class, color picker (24 swatches + custom), profile/account modal, sync status badges, exam import parser, study-gap pills, toast, keyboard shortcuts, PWA install. *(Sprint 2 verified class CRUD, color picker, profile/account modal, `Saved locally` status badge, exam sample load with 4 cards / 3 study-gap lines / 4 cheatsheet + 4 calculator pills, toast, and shortcuts; the exam-import dialog/PWA install prompt checks remain for Sprint 3/4.)*

## Acceptance criteria
- [x] `npm run check` passes; `npm run build` succeeds; built `index.html`/`styles.min.css`/`app.min.js` serve unchanged.
- [x] `loadHTML`-free visual audit: opening page loads in Chrome/Edge/Chromium with no layout shift or clipped controls at 375px–1440px widths.
- [x] Schedule page at dark: canvas reads as near-black, cards show inset key treatment, coral is the only saturated accent outside course blocks.
- [x] Light mode toggle produces a coherent light variant without mixing light/dark bands.
- [x] 24 course-color swatches render correctly on dark (text readable on each swatch).
- [ ] Exams tab: banner, cards, study-gap pills, cheatsheet/calculator pills use coral-accented dark variants. *(Tokenized for theme compatibility; full restyle is Sprint 3.)*
- [x] Uniqueness test: with the logo/name swapped out, the design still feels distinct (passes antislop's liveliness question).
- [x] antislop Delivery Gate run before delivery (every technique has a stated purpose; output alive and specific). Report below.

## Delivery Gate report (antislop, 2026-12-26)

**Design Read:** Reading this as a personal timetable workspace for a university student, in a Raycast-derived dark power-tool language, dial **ENERGY 2 / RHYTHM 1 / MOTION 1**.

**Approved divergences (from `DESIGN.md`, applied as data):** light/dark toggle kept with light derived from the dark tokens (light is also the default); all 24 course palettes + custom colors kept as the chromatic exception; manifest and `meta[name="theme-color"]` colors unchanged (deferred).

### Block 1 — Hard Gate (all answers must be no)

| Rule | Result | Evidence |
|---|---|---|
| R-02 em dash in prose | PASS | No em dash in UI prose. Only pre-existing glyph `—` as the "Not Specified / Clear" option icon in Sprint 3 exam dialogs, and a regex range in `src/app.js`. |
| R-03 overflow / escaping / mobile layout | PASS | Zero page horizontal overflow at 375/768/1024/1440; long text wraps at 375 (agenda) and 1440 (grid); narrow 1-hour grid cards contained at 1024–1199.98 via container query + compact padding rule. |
| R-17/R-18/R-23/R-24/R-36/R-38 stats, testimonials, assets, dead links, claims | PASS | No statistics, testimonials, invented assets, navigation links, or security/performance claims; existing PWA icons only. |
| R-25 contrast | PASS | 25-color audit (24 palettes + custom): min 4.58 normal text / 3 UI in light, 11.49+ in dark; swatch names min 15.18 light / 13.83 dark; primaries 13.85+. |
| R-26 dead controls | PASS | Click-through covered every interactive element (profiles, class CRUD, swatches, badge picker, filter, drag/drop, toggles, tabs, modals, shortcuts, import/export triggers, account modal); each performed its action and persisted where expected. |
| R-27 empty/loading/error states | PASS | Empty blank schedule, empty exam state, `Not saved` + error toast for storage failures, offline/syncing/conflict statuses all intact. |
| R-32 keyboard / focus | PASS | Tab focus visible in both themes (`solid 2px` coral/red ring, offset 2px); Enter/Space opens edit on blocks; Escape closes modals; shortcuts `A/E/I/?/Esc` work. Pre-existing focus-trap/keyboard-move gap remains tracked as `D-08` (Sprint 4). |
| R-33 external patch | PASS | All changes live in `src/`; verification scripts only under `C:/TEMP/opencode/`. |
| R-34 theme toggle | PASS | Both themes complete at 375/1024/1440 and modal; toggle persists across reload; default is light. |
| R-35 run/build/click-through | PASS | `npm run check` exit 0, `npm run build` success, full regression click-through and screenshots recorded in `specs/sprint-02-schedule-remodel.md`. |
| R-37 direction / dials | PASS | `DESIGN.md` direction exists; Design Read above declares ENERGY 2 / RHYTHM 1 / MOTION 1 before delivery. |
| R-39 control affordances / ARIA / motion / document | PASS | Native buttons/inputs with labels and accessible names; `cursor: pointer`; hover/active/focus states; `lang="en"`, `<title>`, landmark `nav`/tabs, zoom not blocked; motion only inside `prefers-reduced-motion: no-preference`, pulse is a labeled live-state indicator (`NOW`) and stops under reduced motion. |
| R-40 media/late content/perf claims | PASS for Sprint 2 scope | No media or new third-party assets added; no performance numbers claimed (sizes are measured build bytes). Pre-existing Supabase CDN `<script>` in `<head>` (unchanged by this sprint) remains a follow-up for the Sprint 4 perf pass. |

### Block 2 — Purpose-Gate (every technique has a one-line written reason)

| Technique | Reason |
|---|---|
| Inset key shadow on cards, dialogs, toast, popovers | Raycast-derived tactile "pressed key" elevation from `DESIGN.md`; separates raised surfaces without soft drop shadows. |
| Coral `#ff6363` accent (NOW badge, current-class outline/pulse, selected rings, focus, active indicators) | Single rationed accent from `DESIGN.md` that marks live/selected/attention states only. |
| Course-color tinting (`--cbg`/`--cbor`/`--ctx` mixed with surface/text) | Approved divergence: keeps all 24 course colors and custom colors as legible identity cues on dark and light surfaces. |
| Left 4px course stripe on blocks/agenda rows | Quick visual scan of course identity alongside text code and badge label. |
| Neutral category badge chips | Labeled category text stays readable; avoids four competing chromatic hues, per spec. |
| Modal/toast entrance keyframes (fadeIn, dialogIn) | Short orientation cue for surfaces appearing above the page; removed under reduced motion. |
| Live-class pulse (currentBlockPulse, currentDotPulse) | The one purposeful state pulse; signals the class happening now, paired with text `NOW`; removed under reduced motion. |
| Sync status pulse (status-syncing only) | Indicates an in-flight cloud sync transient state; removed under reduced motion. |
| Container query + 1024–1199.98px compact padding | Prevents badge/NOW overflow in narrow 1-hour grid cards without hiding text or dropping the pulse. |
| Monospace on times, counts, shortcut keys, footer, raw exam textarea | Tabular metadata alignment only; body and controls stay Inter. |
| Single modal backdrop blur | Focuses the dialog while preserving page context; used on one element only (R-10). |
| Derived light theme tokens | Approved divergence: coherent day-mode surfaces from the same primitives with the same coral accent. |

### Block 3 — Liveliness (all answers must be yes)

| Question | Result | Evidence |
|---|---|---|
| Dials explicit? | YES | Design Read: ENERGY 2 / RHYTHM 1 / MOTION 1. |
| Output consistent with dials? | YES | ENERGY 2: tactile key cards + one coral live signal in a compact app; RHYTHM 1: uniform 8px-grid workspace/schedule layout; MOTION 1: hover/state transitions + one live-class pulse, no scroll choreography. |
| Clear focal point per screen? | YES | Schedule grid/agenda (live class highlighted) is the focal workspace; an open dialog is the focal surface. |
| Whitespace structural? | YES | 8px spacing scale and hairline dividers organize header, controls, grid, agenda, and dialog sections. |
| One deliberate accent? | YES | Coral `#ff6363` on live/selected/focus moments; neutral chrome otherwise; approved course colors only on course blocks. |
| Identity motif? | YES | Repeating inset "key" surface + hairline apparatus framing, anchored by the coral NOW indicator on the course rack. |
| Design Read declared before generation? | YES | Declared above from `DESIGN.md` direction. |

### Block 4 — Craftsmanship & Quality Locks (all answers must be no)

| Lock | Result | Evidence |
|---|---|---|
| C-1 AI-default justification | NO | Every treatment maps to `DESIGN.md` tokens, the approved divergences, or a listed purpose; no gradient/glass/pill-everything defaults. |
| C-2 dead interactive element | NO | Regression exercised all controls; no placeholders. |
| C-3 template filler sections | NO | Only product sections exist (header/controls/tabs, schedule grid/agenda, dialogs, toast, footer version). |
| C-4 broken state/theme/breakpoint/no-mouse | NO | Light/dark, 375/768/1024/1440, reduced motion, focus-visible, modal fit/scroll, drag states verified; pre-existing D-08 focus trap/move remains tracked. |
| C-5 fabricated claims | NO | No testimonials, stats, or claims added. |
| R-05 AI template layout | NO | No hero/cards/pricing/bento/footer template; uniform RHYTHM 1 workspace is deliberate. |
| R-11 all-pill radii | NO | Mixed role radii: cards 16/20px, controls/inputs 8px, badges 6px, pills 9999px. |
| R-15 generic CTAs | NO | Product verbs: Add class, New, Rename, Duplicate, Delete, Import, Export, Save, Cancel. |
| R-16 AI buzzwords | NO | No marketing buzzwords in UI copy. |
| R-20 generic after rename | NO | Course-rack timetable with user-colored blocks, inset key cards, and live NOW pulse remains specific with logo/name swapped. |
| R-21 forced dark default / deferred toggle | NO | Light default preserved and toggle works; dark not forced. |
| R-29 palette sprawl | NO | Neutrals + one coral accent; approved 24 course colors + custom are user data exceptions in the token system. |
| R-30 clone of popular product | NO | Uses `DESIGN.md` direction by requirement, applied to a bespoke class timetable layout rather than copying a product page. |
| R-31 unjustified major decision | NO | Needs register above states the reason for each major visual choice. |

**Gate result: PASS** — full gate walked against `DESIGN.md` with `specs/sprint-02-schedule-remodel.md` verification evidence. Remaining product gaps are tracked (Sprint 3 Exam Tracker styling/dialog inner content; Sprint 4 `D-08` focus trap/keyboard move and the pre-existing head-script perf item).

## Files likely involved
- `src/styles.css` — full rewrite (token system + component styles)
- `src/index.html` — markup tweaks (add `DESIGN.md`-aligned structure where easy; keep all IDs/classes JS reads)
- `src/app.js` — touch only if a generated class name must be added (avoid; prefer CSS on existing classes)
- `specs/_template.md` — unchanged (source of this spec)

## Out of scope
- Changing `app.js` logic (storage, sync, Supabase, import/export parser).
- New font licensing (Inter via CDN already present; Geist/SF Pro fall back to system stacks per doc).
- Desktop/mobile native wrappers; PWA assets unchanged (`manifest.webmanifest`, icons).
- Test runner setup (tests/ has no runner yet).
