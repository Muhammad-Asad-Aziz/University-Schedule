# Spec rules

## Flow
1. Write or update `specs/<feature>.md` from `specs/_template.md` before non-trivial implementation.
2. Implement against the acceptance criteria. Do not widen scope silently; record additions in the spec first.
3. Mark criteria as done only when verified by running the thing.

## Required sections
Goal, Context, Requirements, Acceptance criteria, Files likely involved, Out of scope. Acceptance criteria must be observable (a command's output, a visible behavior, a test result), never "looks good".

## Requirement contracts
- **FR (functional)**: what the system must do, written as observable behavior.
- **NFR (non-functional)**: measurable constraints (performance, accessibility, offline behavior, bundle size, responsive breakpoints).
- **BR (business)**: why it matters to the user of this project (personal schedule accuracy, exam dates, no data loss on sync).

Every requirement gets a stable ID when the spec grows (`FR-1`, `NFR-1`, `BR-1`) so code and commits can cite it. Keep them testable and traceable, not prose wishes.

## Definition of done
- Spec section updated, `npm run check` passes, `npm run build` succeeds, manual verification of the changed flow.
- Cache-busting bumped (`npm run build:bump`) for anything that ships.

## Skills
- `spec-driven-development` for creating or evolving specs.
- `bmad-prd` when the ask needs a full PRD (FR/NFR/epics/stories, MoSCoW/RICE) rather than a single feature spec.
