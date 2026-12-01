# Knowledge graph: one concept card, clearer loading

Date: 2026-12-01. Requested in chat.

STATUS: PARTIAL

SUMMARY: Mastery now sits inside the concept's detail card (fullscreen and the side panel) instead of a second
card; "learn first" editing is behind a toggle there. While content loads the card says so instead of claiming
there is none, fullscreen shows a loading state instead of an empty graph, and concept content is fetched in the
background (up to 12, one at a time; the hovered one first).

CHECKS: `tsc --noEmit` clean · tests 61/61 passed before the last loading-text change, `tsc` and message keys
rechecked after it · lint not run (no script) · build not run. Seen in the in-app browser: fullscreen loading
state, card skeleton, merged card, background requests, no console errors.

RISKS / LIMITATIONS
- The concept content API took about 6 s per concept here, so the first concept still waits; only the backend can
  fix that.
- [NOT VERIFIED] Side panel merge on the main page, practice button and student view.

DOCS: `TASKS.md`
DEPLOYMENT: not deployed
NEXT: profile `GET /knowledge-graphs/published/concepts/{code}` in the backend.
