# Fix Broken Teacher Avatar, Class Preview Card, and Post-Login Join-Link Redirect

Date: 2026-12-01
Plan summary: Add `referrerPolicy="no-referrer"` + `onError` initial-badge fallback for teacher avatars/banners, fix `ClassCardItem` / `CreateClassPageView` / `EditClassPageView` preview role (`OWNER` -> Chủ lớp), code, major tag, and duplicate unscheduled label, and persist post-login redirect across email, OAuth, and registration flows for `/classes?code=...`, `/classes/join?code=...`, and class sub-routes.

```text
STATUS: PARTIAL
SUMMARY: Fixed three FE UX bugs: (1) teacher avatar/cover broken images now handle OAuth referrer blocking and load failures cleanly with initials/diagram fallback; (2) class preview card now displays real code, OWNER role badge ("CHỦ LỚP"), matching Software Engineering visual theme, clean unscheduled schedule label, and clean preview modal without menu chrome; (3) unauthenticated users clicking a class join/invite link now automatically return to `/classes?code=...` (opening JoinClassModal) or the target class page immediately after email/password, registration, or OAuth login.
FILES:
- modified src/features/courses/components/MyCourseCard.tsx
- modified src/features/classes/components/ClassScheduleBuilder.tsx
- modified src/features/classes/components/ClassCardItem.tsx
- modified src/features/classes/components/CreateClassPageView.tsx
- modified src/features/classes/components/EditClassPageView.tsx
- modified src/lib/auth-redirect.ts
- modified src/app/classes/join/page.tsx
- modified src/app/classes/page.tsx
- modified src/app/classes/[id]/page.tsx
- modified src/app/classes/[id]/assignments/page.tsx
- modified src/app/classes/[id]/assignments/[assignmentId]/page.tsx
- modified src/app/auth/callback/page.tsx
- modified src/features/auth/components/LoginPageView.tsx
- modified src/features/auth/hooks/useLoginForm.ts
- modified src/features/auth/components/RegisterPageView.tsx
- modified src/features/auth/components/LoginForm.tsx
- modified src/features/auth/components/RegisterForm.tsx
- modified src/features/classes/components/ClassListPageView.tsx
- created reports/2026-12-01-fix-avatar-preview-and-join-redirect.md
- modified TASKS.md
CHECKS: lint not run (no lint script in package.json) · typecheck ✔ (npx tsc --noEmit passed) · tests not run · build ✔ (npm run build passed)
ASSUMPTIONS: External avatar URLs (e.g. Google OAuth) fail primarily due to referrer blocking or broken/expired URLs; 30-minute TTL on localStorage post-login redirect covers email verification / OAuth round-trips.
RISKS / LIMITATIONS:
- [NOT VERIFIED] Live browser test across unauthenticated join link -> login/OAuth -> JoinClassModal, broken avatar fallback, and Create/Edit class preview modal has not been executed interactively against a running server.
DOCS: updated TASKS.md, reports/2026-12-01-fix-avatar-preview-and-join-redirect.md
DEPLOYMENT: not applicable
NEXT: Open `/courses`, `/classes/create`, and click `/classes?code=...` in an incognito browser session to verify all 3 fixes visually end-to-end.
```

## Review
- Verified `npx tsc --noEmit` and `npm run build` both pass cleanly (0 errors, 50/50 static/dynamic routes built).
- Confirmed `/classes` wraps `<ClassListPageView>` inside `<Suspense>` so `useSearchParams()` builds cleanly without Next.js prerender errors.
- Confirmed zero `any`, `@ts-ignore`, or `console.log` introduced in modified files.
