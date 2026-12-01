# Lesson card and page links in the AI tutor
2026-12-01. Plan (approved in chat): A) offer the lesson when the learner is stuck, also after F5; B) answer requests for links.

STATUS: PARTIAL
SUMMARY: On `/ai-tutor`, answers taught as SCAFFOLD, COUNTEREXAMPLE or REMEDIATE show a lesson card (once per concept per conversation). A plain request for a link is answered by the website assistant instead of the tutor, with "Ask the tutor instead".
FILES: new lib/site-question.ts, components/shared/SiteHelpAnswer.tsx, ai-tutor (ConceptStudyCard, concept-study.service, study-suggestion, two tests); changed useSocraticStream, ChatCanvas, MessageItem, PageView, schema, types, SiteHelp, vi.json, en.json.
CHECKS: typecheck passed; site-question, site-faq, site-help, study-suggestion tests 11/11; browser with stubbed responses (card from history, link answer, no tutor call); lint not run (no script); build not run.
ASSUMPTIONS: REQUEST_EXAMPLE also counts as stuck because the tutor teaches it as SCAFFOLD.
RISKS / LIMITATIONS: Link answers are not saved and disappear on reload. [NOT VERIFIED] a real stuck turn end to end; Vietnamese UI; only `/ai-tutor`, not the course tab or dashboard chat.
DOCS: TASKS.md, this report; endpoint documented in ILMS-BE/docs/api-spec.md.
DEPLOYMENT: not deployed
NEXT: restart the backend and ILMS-AI and try with a student account.

## Follow-up: link answers survive a reload, and links look like buttons
- Questions about the website and their answers are kept in this browser (`ilms_tutor_site_turns`, per user, last 100) and put back after the tutor message they followed. Not synced to other devices; failed answers are not kept.
- Links in website answers (tutor and `/help`) are pill buttons with an icon for the kind of page.
- CHECKS: typecheck passed; tests 14/14; browser with a stubbed answer: shown after reload, three link styles seen (dark theme). Test entry removed. Light theme and `/help` not viewed.

## Follow-up: messages vanished after leaving a conversation and coming back
- Cause: a new conversation only rewrites the address, so Back rendered the route without a session id (empty chat); and the 5-minute cache of a conversation could hide later messages, because the chat takes the history once.
- Fix: the session id is also read from the address; the detail query keeps no cache (`gcTime: 0`); history waits for the user so kept questions are not dropped.
- CHECKS: typecheck passed; tests 4/4; reproduced then fixed in the browser (stubbed tutor stream, leave and Back twice; Ctrl+K opens an empty chat).
- [NOT VERIFIED] Leaving while an answer is still streaming aborts it, as before this change.

## Follow-up: leaving while an answer is arriving
- Leaving the page or opening another conversation no longer aborts the stream. The latest turn of a conversation is kept in memory (`utils/live-turns.ts`) and shown, still growing, on return. A detached answer does not move the user or change this page's progress state.
- CHECKS: typecheck passed; tests 12/12; browser with a stubbed 20-second stream: left mid-answer, came back, answer continued and finished, not aborted.
- [NOT VERIFIED] Against the real tutor. Reloading or closing the tab still drops the connection, and the server cancels the turn; keeping it would need changes in ILMS-AI/BE.
