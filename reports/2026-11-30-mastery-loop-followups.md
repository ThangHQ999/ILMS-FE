# Mastery Loop follow-ups (frontend): graph save safety, practice history, UI verification

Date: 2026-11-30. Plan: `mastery-loop/PLAN_followups.md` stages 1-3.

## Delivered

1. Graph save safety. `src/lib/graph-save.ts` and `src/components/shared/GraphSaveGuard.tsx` preview every course graph write (canvas save, JSON import, AI repair from the knowledge graph and from materials). A preview that needs confirmation opens a dialog with question counts; confirming sends `confirmCodeChanges: true`. A failed preview saves nothing. Field names were compared with the backend's `GraphSavePreviewDTO`.
2. Practice history at `/competency/practice` (class, course, status, page in the URL), linked from the review hub.
3. UI verification with a stubbed harness (headless Edge, in-memory backend, all network blocked).

## Fixed during verification

- Canvas save never rendered its confirmation dialog (`KnowledgeGraphPageView`), so a save that needed confirmation hung.
- Class-work quiz form: the per-question point input (`min=0.1 step=0.25`) rejected whole numbers such as 10, so the browser silently blocked publish/save once auto distribution was off (`AzotaQuizQuestionList`). This predates the mastery work.
- Concept catalog modal: focus now moves inside and Escape closes it.
- 375px: screen-reader-only text made `/competency` scroll sideways; course outcomes tabs overflowed; knowledge delta rows wrapped one word per line.
- Preview schema accepts a changed node without a label.

## Results

| Flow (stubbed backend) | Result |
| --- | --- |
| Publish dialog, Cancel / Assign now / Publish anyway: quiz studio, class-work quiz, class-work exam, assessment hub, exams table, exam detail | pass (18/18) |
| Graph save: canvas, JSON import, AI repair, draft AI repair: dialog, Escape, Tab + Enter, preview failure | pass (16/16) |
| Concept resync (cancel, confirm), quick paste, AI tag confirmation, catalog modal, AI modal | pass |
| Quiz studio edit-and-save, new bank question with concept, bank edit-and-save keeps concepts | pass |
| Teacher graph panel and course outcomes heatmap: graph, node by keyboard, gaps, drawer, focus return | pass |
| History, practice answer and submit | pass |
| Keyboard: coverage dialog; Tab on competency, history, practice result, delta at 375px | pass |
| Light/dark at 1280px and 375px, 23 screens and dialogs | no horizontal overflow after fixes; screenshots reviewed by sample only |

`tsc --noEmit`: 0 errors. Tests: 87, 80 pass, 7 fail; the 7 failing files are the ones that failed before this work. The scripted flows total 64/64.

## Not proven by the harness

Real backend behaviour (preview endpoints, permissions, response shapes, errors), Next.js routing, middleware and server rendering (router is a shim, navigation is only recorded), real fonts/theme persistence, screen readers, Firefox/Safari, real touch devices.

## Left as is (older UI)

- AI generate, import and question editor modals have no dialog role, focus move or Escape.
- 375px: shell top bar icons overlap; the class-work question-source tabs wrap into a blob; the JSON import footer is cramped.

## For the user

Delete these two stubbed files (they could not be deleted from the session): `src/features/outcomes/components/ClassKnowledgeHeatmapMatrix.tsx`, `src/features/outcomes/schemas/knowledge-heatmap.schema.ts`.
