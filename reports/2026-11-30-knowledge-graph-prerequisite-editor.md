# Prerequisite links in the mastery view

Date: 2026-11-30. Plan: `../knowledge-graph-redesign/PLAN_package_B.md` (B1-B5 approved in chat).

STATUS: PARTIAL

SUMMARY: In the class view of `/knowledge-graph?view=mastery`, a teacher can add and remove "learn first" links.
Concepts whose questions do not allow practice no longer lock others, and say why. Older backends keep working.

FILES: new `features/mastery/services/prerequisite.service.ts`, `hooks/usePrerequisiteLinks.ts`,
`features/knowledge-graph/components/mastery/PrerequisiteEditor.tsx`; modified the mastery schema, constants and
index, `unlock-rules.ts` and its test, `ConceptProgressPanel.tsx`, `MasteryExplorer.tsx`, `MasterySlot.tsx`,
`messages/{vi,en}.json`, `TASKS.md`.

CHECKS: `tsc --noEmit` clean · knowledge graph, mastery and `graph-save` tests 55/55 · lint not run (no script) ·
build not run (dev server in use) · editor seen in the in-app browser with a teacher account.

RISKS / LIMITATIONS
- [NOT VERIFIED] Adding and removing links: the running backend does not have the new endpoints yet.
- [NOT VERIFIED] Student view, locked state and practice.

DOCS: `TASKS.md`
DEPLOYMENT: not deployed
NEXT: restart the backend (applies a migration), add one link, then check with a student account.
