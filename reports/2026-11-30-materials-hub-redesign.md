# Materials hub redesign

Date: 2026-11-30. Plan (approved): `../materials-redesign/PLAN_materials_redesign.md` — fix four functional bugs, rebuild `/materials` as a review queue, add display fields to two backend responses.

STATUS: PARTIAL (no decision, upload or retry was submitted against real data; new backend fields not seen live)

SUMMARY:
- Hub is a list (search, status tabs) plus a detail pane (Issues / Content / Graph) with one review bar. Graph editing moved to the existing Draft Studio.
- AI repair in a draft only changes the draft; no course graph is written and no course is picked for the user.
- "Storage only" upload mode removed (the backend ignored it and ran extraction anyway).
- Upload is offered to admins and to users who teach a class, no longer decided by email domain.
- Autosave is shared by hub and studio, shows its state, and stops after a failure.
- Approval: the backend rejects any blocker and requires warning ids. The button is now disabled while blockers remain (the old "force approve" could never succeed) and warnings are confirmed and sent.

FILES:
- created: `features/materials/components/hub/{DraftSaveStatus,IssuesTab,JobDetail,JobList,JobProgress,JobStatusChip,ReviewBar}.tsx`, `hooks/{useDraftAutosave,useUploadableCourses}.ts`, `utils/{draft-issues,draft-sync,job-list}.ts`, `__tests__/materials-hub.test.ts`
- modified: `MaterialsHubPageView.tsx`, `DirectUploadModal.tsx`, `DraftEntitiesChecklist.tsx`, `DraftAiRepairModal.tsx`, `useIngestionJobs.ts`, `ingestion.service.ts`, `index.ts`, `app/materials/draft-studio/page.tsx`, `messages/{vi,en}.json`
- emptied to `export {};` (Windows denied deletion): `PipelineStepper.tsx`, `JobDetailReviewPanel.tsx`
- backend: `MaterialIngestionService.java`, `docs/api-spec.md`

CHECKS: lint not run (no ESLint config) · typecheck ✔ · tests FE 6/6 new; whole suite 95/102, the 7 failing files are the ones that already failed on the previous commit · BE compile ✔, `MaterialServiceTest` 7/7 · new list SQL checked on in-memory SQLite only · build not run (dev server in use)

Seen in the running app (1280 px and 375 px): list, issues with item names, content, graph tab, failed job, upload dialog (not submitted), studio load.

RISKS / LIMITATIONS:
- [NOT VERIFIED] course name, date and original-file download need a backend restart.
- [NOT VERIFIED] approve / reject / request changes / upload / run again against the real backend; save conflict in the studio.
- The AI repair dialog, the studio and the add/edit dialogs of the content tab keep their old styling and hard-coded Vietnamese.
- The backend list returns at most 50 jobs; tab counts cover only those.

DOCS: `TASKS.md`, backend `docs/api-spec.md`
DEPLOYMENT: not deployed
NEXT: restart the backend, then try one real review.

## Follow-up: content tab

Rebuilt with the hub's styling and translations (search, topics, concepts, relations; deleting asks first; the duplicate source-evidence viewer was removed, it is in the detail menu). Relations stored by id are now shown by concept name, and renaming or deleting a concept no longer throws on them; a rename also no longer clears the definition in `updateEntityInDraft`. New file `utils/draft-relations.ts`. Checks: typecheck ✔, hub tests 8/8, seen read-only in the running app.

## Follow-up: relations in drafts could not be saved

Confirmed with the AI service's validator run on its own (no app, database or model): a relation written as `source/target/relation_type` is rejected with `Invalid or duplicate semantic relation`, and only seven kinds are accepted, between two concepts.

Fix (frontend only): editors keep working with names; relations are converted to `source_id/target_id/kind` at save and back at load (`utils/draft-relations.ts`). New concepts and relations get ids. An unsupported relation is named in the save error instead of being dropped. The studio's connect and edit dialogs now offer only the seven kinds (the 28-kind list and free text are gone), and connecting anything other than two concepts, or a topic to a concept, is refused with a message.

Checks: graphs produced by the browser code were accepted by the validator (rejected before) · typecheck ✔ · hub tests 10/10 · all FE tests 99/106, the same 7 files failing as before · studio load seen. [NOT VERIFIED] adding a relation and saving against the running services; a relation kind the AI repair suggests outside the seven (for example `PREREQUISITE`) is reported as unsupported, not converted.
