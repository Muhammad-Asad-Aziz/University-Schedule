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

## Requirements
- [ ] Replace all CSS custom properties with the `DESIGN.md` dark token set (colors, type scale, spacing 8px grid, radii, shadows, surfaces).
- [ ] Dark canvas #040506 as page background on `html.dark`; never introduce lighter/grayer canvas colors.
- [ ] Coral Pulse #ff6363 used only as accent (badge/selected state/countdown/active highlight), never for body text or borders in surfaces.
- [ ] Cards/popovers use the inset "key" shadow stack instead of outer drop shadows; no chromatic action buttons — primary actions are neutral Mist-filled with Iron text.
- [ ] Typography: Inter at the doc's scale; 56px/400 headings allowed as signature; no negative letter-spacing on large text; body is always Inter (not SF Pro Text).
- [ ] All padding/gaps/margins snap to the 8px base grid (8/12/16/24/40).
- [ ] Light mode: derived tokens so surfaces invert (surface near-white, canvas off-white) while keeping coral accent and Inter; toggling works without restyle bugs.
- [ ] Schedule grid retains current-block pulse, drag-drop states, and badge/color variants on the dark surface.
- [ ] Exam cards/banners/cheatsheet/calculator pills restyled on dark surfaces with coral accent instead of per-status chromatic colors.
- [ ] Responsive: grid on desktop, agenda on mobile (<1024px), both pass the taste-skill local responsive check.
- [ ] No `!important`, no inline style drift beyond what JS already injects (`--cbg/--cbor/--ctx` custom property injection stays).
- [ ] All existing functionality preserved: add/edit/delete class, color picker (24 swatches + custom), profile/account modal, sync status badges, exam import parser, study-gap pills, toast, keyboard shortcuts, PWA install.

## Acceptance criteria
- [ ] `npm run check` passes; `npm run build` succeeds; built `index.html`/`styles.min.css`/`app.min.js` serve unchanged.
- [ ] `loadHTML`-free visual audit: opening page loads in Chrome/Edge/Chromium with no layout shift or clipped controls at 375px–1440px widths.
- [ ] Schedule page at dark: canvas reads as near-black, cards show inset key treatment, coral is the only saturated accent outside course blocks.
- [ ] Light mode toggle produces a coherent light variant without mixing light/dark bands.
- [ ] 24 course-color swatches render correctly on dark (text readable on each swatch).
- [ ] Exams tab: banner, cards, study-gap pills, cheatsheet/calculator pills use coral-accented dark variants.
- [ ] Uniqueness test: with the logo/name swapped out, the design still feels distinct (passes antislop's liveliness question).
- [ ] antislop Delivery Gate run before delivery (every technique has a stated purpose; output alive and specific).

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
