# Warn before a graph save replaces document graphs

Date: 2026-11-30. Plan: package A of `../knowledge-graph-redesign/BE_AI_IMPACT.md` (approved in chat).

STATUS: PARTIAL

SUMMARY: The save guard now asks for confirmation when the preview lists `replacedDocuments`, and names them.
Such a confirmation does not set `confirmCodeChanges`.

FILES: modified `src/lib/graph-save.ts`, `src/lib/__tests__/graph-save.test.ts`,
`src/components/shared/GraphSaveGuard.tsx`, `src/messages/{vi,en}.json`

CHECKS: `graph-save` tests 6/6 · `tsc --noEmit` clean · lint not run · build not run

RISKS / LIMITATIONS
- [NOT VERIFIED] Dialog not seen in the browser.
- A backend without the new field defaults to an empty list, so no warning until it is restarted.

DEPLOYMENT: not deployed
NEXT: restart the backend, then open the save dialog on a course that has uploaded documents and cancel.
