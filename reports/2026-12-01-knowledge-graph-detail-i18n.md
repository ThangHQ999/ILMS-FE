# Knowledge graph: node details, i18n, fullscreen layout

Date: 2026-12-01. Requested in chat.

STATUS: PARTIAL

SUMMARY: In course view the detail card and panel were empty because the concept API returns content inside
`contributions[]`, which the FE did not read; it does now. The knowledge graph UI is translated (vi/en). In
fullscreen the minimap sits below the 2D/3D row. The mastery column of the table shows real values.

FILES: `knowledge-graph.service.ts` (`withContributionContent`), its test `concept-detail.test.ts`,
`utils/sublabel.ts`, `components/mastery/MasteryCell.tsx`, the knowledge graph components and dialogs,
`hooks/useGraphData.ts`, `app/knowledge-graph/page.tsx`, `messages/{vi,en}.json` (`knowledgeGraph.ui`).
Removed from the card and the panel a mastery bar fed by a field that never had data.

CHECKS: `tsc --noEmit` clean · tests 61/61 (3 new for concept content) · every `ui` key used exists and vi/en keys
match · lint not run (no script) · build not run (dev server in use). Seen in the in-app browser: fullscreen 2D and
3D with definition, Vietnamese and English, table view, no console errors on a fresh tab.

RISKS / LIMITATIONS
- [NOT VERIFIED] The dialogs (add, connect, import JSON, AI check, path, edit palette) were translated but not
  opened.
- Still Vietnamese only: JSON validator messages, the schema guide and sample in the import dialog, and some text
  the data layer builds (default topic and process names, path time estimate).
- Hard-coded colours remain.

DOCS: `TASKS.md`
DEPLOYMENT: not deployed
NEXT: open each dialog once, then translate the JSON validator.
