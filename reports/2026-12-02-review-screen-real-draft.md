# Review screen connected to real drafts

Date: 2026-12-02
Plan: open the list-style draft review screen with `?jobId=` on the existing `/materials/review-preview` route, reuse the draft-studio load/save/approve flow, keep `/materials/draft-studio` untouched.

STATUS: COMPLETE (replacing the old draft studio is not done)

SUMMARY: `/materials/review-preview?jobId=<id>` loads the job's real draft, saves edits as new revisions through the existing autosave (800 ms, `baseRevisionId` + `baseHash`, 409 conflict banner with reload), shows the server's own blockers and warnings in the Checks tab, and sends `APPROVED` with `acknowledgedIssueIds` through the Publish button. Without `jobId` the page still shows the sample draft. A draft that is not `AWAITING_REVIEW` / `PENDING_REVIEW` opens read-only. The old draft studio is not changed.

FILES:
- created: `src/features/materials/components/review-preview/ReviewJobView.tsx`
- modified: `ReviewPreviewView.tsx` (now a shared `ReviewScreen` plus the sample wrapper), `graph-adapter.ts` (`claimQuotes`), `src/app/materials/review-preview/page.tsx`, `src/features/materials/index.ts`, `src/messages/vi.json`, `src/messages/en.json` (7 keys), `__tests__/review-preview.test.ts` (22 tests)

CHECKS: typecheck ✔ · tests ✔ (22/22) · lint not run · build not run · live browser test, read-only part on one real job: ✔ (load, source sentence shown, checks tab, publish locked until every concept is approved, Back returns to the job); editing and saving on job T01 ✔ (autosave POST 200, relation kept after reload, 409 banner when a second tab saved first, reload adopts the server copy, test relation removed again); approving on T01 ✔ (approve all, 1 server warning SOURCE_REVIEW acknowledged, POST /review 200, job became Published with 5 concepts, screen turned read-only)

REAL-DATA CHECK (no app, no DB, no LLM): two real normalized drafts from the ingestion runs (8 and 14 concepts) were read by the screen's logic, optionally edited like a teacher (rename, add process with steps, exercise linked to it, argument, example, new concept with definition, new relation, reverse and retype a relation, delete a concept, drop an item), converted through the autosave path (`toGraph` → JSON → `parseGraphText` → `toStoredGraph`) and given to the AI service's own `edit_document`, `validation_issues` and `build_records`. All four runs: replacement accepted, no blockers, publication records built. An untouched draft is saved exactly as received.

ASSUMPTIONS:
- `draft.source.claims[{claim_id, quote}]` is where the source sentences live; if the real `source` has another shape the sentences are simply not shown (not verified).
- Approval marks per concept are only a reviewing aid on screen; the server receives one decision for the whole draft.

RISKS / LIMITATIONS:
- The live test left 4 extra draft revisions on job T01 and then published it at the user's request (content as ingested, no relations). Publishing is not reversible from this screen.
- Found and fixed during the live check: the Checks tab said "Concept:" without the concept's name; it now shows the name.
- Links to entities outside the draft are kept but cannot be edited; new concepts must use an existing topic.
- "Mark as needing work" is local; it does not send `CHANGES_REQUESTED`. Rejecting is only on the old screen.
- The route lost its `robots: noindex` metadata because the page became a client component.

DOCS: not needed (no endpoint or contract change)
DEPLOYMENT: not deployed

NEXT: decide whether this screen replaces the old draft studio.

## Follow-up: old draft studio replaced
`/materials/draft-studio?jobId=` now renders `ReviewJobView`; `JobDetail` still links there. Checked in the browser on the published job T01: opens read-only with the new title ("Duyệt bản nháp" / "Draft review"). Old files `DraftGraphEditor.tsx` and its studio components were NOT deleted: `MaterialsWorkspace.tsx` still uses them. `/materials/review-preview` stays as the sample/try-out route. Tests 22/22, `tsc` clean.

## Follow-up: cleanup of the old editor
Deleted: `src/features/materials/DraftGraphEditor.tsx`, `MaterialsWorkspace.tsx` (and their two lines in `index.ts`). Neither was imported by any page. Not deleted, access denied by Windows even for PowerShell (not changed on purpose): `components/hub/studio/*` (3), `components/hub/canvas/DraftCustomNode.tsx`, `components/hub/focus/*` (3), `components/hub/modals/{DraftEdgeEditModal,DraftJsonStudioModal,DraftNodeEditModal,DraftQuickConnectModal}.tsx`, `utils/draft-json-importer.ts`. A reachability scan shows no code imports them now. Also unreachable but unrelated to this change and left alone: `components/tasks/*`, `hooks/useMaterialsTasks.ts`, `schemas/materials-tasks.schema.ts`, `services/materials-tasks.service.ts`, `JobDetailReviewPanel.tsx`, `PipelineStepper.tsx`. `tsc` clean, materials tests 32/32.
