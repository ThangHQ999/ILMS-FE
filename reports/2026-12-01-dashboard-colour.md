# Flat colour on the overview dashboard

- Date: 2026-12-01
- Plan: no separate plan; direct styling request (colour, no gradients).

STATUS: PARTIAL

SUMMARY: Greeting banner, block headers (colour plus icon) and class tiles use the theme's flat tonal
colours. Block links now use a readable text token (`text-primary` is a pale fill colour in the light
theme). No logic, text or API change.

FILES: modified `DashboardPageView.tsx`, `overview/Block.tsx`, `overview/MyClassesCard.tsx` (under
`src/features/dashboard/components/`), `TASKS.md`; created this report

CHECKS: lint not run (no script) · typecheck ✔ (before a final class-name only edit) · tests ✔ 7
dashboard · build not run

Seen in the browser as a teacher at 1440x900: dark theme, and light theme by removing the `dark`
class in the page.

RISKS / LIMITATIONS:
- [NOT VERIFIED] Student view and phone width.

DOCS: not needed

DEPLOYMENT: not deployed

NEXT: look at the student view with a student account.
