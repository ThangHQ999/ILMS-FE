# CLO Concept Mapping Keyboard Autocomplete (Kiểu 1)

- **Date:** 2026-12-01
- **Plan summary:** Replace manual concept entry (`concept_${Date.now()}` synthetic IDs) in `CloConceptMappingDrawer` with a Kiểu 1 keyboard-driven combobox (`↑`/`↓`/`Tab`/`Enter`/`Esc`) backed by `GET /api/v1/courses/{courseId}/assessment-concepts`, expose quick concept mapping on `CourseCloTab`, and localize all drawer strings symmetrically (`vi`/`en`).

```text
STATUS: PARTIAL
SUMMARY: Implemented Kiểu 1 keyboard-driven concept autocomplete in `CloConceptMappingDrawer` using real course concepts (`canonicalCode` + `label`) from `/courses/{courseId}/assessment-concepts`, added accent-insensitive Vietnamese search and prefix-first ranking in `src/lib/course-concepts.ts`, exposed a direct "Khái niệm" button on `CloTargetRow` in `CourseCloTab`, and migrated drawer copy to `vi.json`/`en.json`.
FILES:
  created:
    - src/lib/course-concepts.ts
    - src/hooks/useCourseConcepts.ts
    - src/features/outcomes/__tests__/clo-concept-search.test.ts
    - reports/2026-12-01-clo-concept-autocomplete.md
  modified:
    - src/features/outcomes/components/CloConceptMappingDrawer.tsx
    - src/features/outcomes/components/CloTargetRow.tsx
    - src/features/outcomes/components/CourseCloTab.tsx
    - src/features/outcomes/hooks/useOutcomes.ts
    - src/features/outcomes/schemas/clo.schema.ts
    - src/messages/vi.json
    - src/messages/en.json
    - TASKS.md
CHECKS: lint not configured (no script in package.json) · typecheck ✔ (`npx tsc --noEmit`) · tests ✔ (`npx tsx --test` 7/7 pass, `clo` i18n parity 55 keys ✔) · build ✔ (`npm run build`)
ASSUMPTIONS: `GET /api/v1/courses/{courseId}/assessment-concepts` is accessible to course teachers/admins when editing CLO mappings and returns the authoritative `canonicalCode` used by question banks and outcome attainment calculation.
RISKS / LIMITATIONS: [NOT VERIFIED] Live browser interaction (keyboard `ArrowUp`/`ArrowDown`/`Tab`/`Enter`/`Escape` flow, saving mappings via `PUT /courses/{courseId}/clos/{cloId}/concepts`, and drawer trigger from both `CourseCloTab` and `CloPloMatrixTable`) has not been tested against a running server yet.
DOCS: updated TASKS.md
DEPLOYMENT: not deployed
NEXT: Open `/courses/[id]?tab=clo` or `/courses/[id]/outcomes` in `npm run dev`, open the concept mapping drawer on a CLO, and test typing Vietnamese/code queries with `↑`/`↓`/`Tab` and saving.
```
