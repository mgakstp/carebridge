- [x] Implement YouTube helpers (`getYoutubeId`, `isYoutubeShorts`) in `src/app/(app)/exercise/page.tsx`
- [x] Update `ExerciseVideoModal` component in `src/app/(app)/exercise/page.tsx`
- [x] Implement tabbed layout (File vs Link) in the add/edit exercise form in `src/app/(app)/exercise/page.tsx`
- [x] Add Admin check logic (using session email) and hide Add/Edit/Delete UI from non-admin users in `src/app/(app)/exercise/page.tsx`
- [x] Implement Admin authorization checks in `src/app/api/exercises/route.ts` (POST)
- [x] Implement Admin authorization checks in `src/app/api/exercises/[id]/route.ts` (PUT, DELETE)
- [x] Implement Admin authorization checks in `src/app/api/exercises/upload/route.ts` (POST)
- [x] Run `npx tsc --noEmit` to verify type safety
- [x] Fix ESLint warnings (unused variables) in `src/app/(app)/exercise/page.tsx`
- [x] Implement YouTube video thumbnail rendering on exercise cards in `src/app/(app)/exercise/page.tsx`

- [x] Remove old dummy data inserts from `schema.sql`
- [x] Rewrite `scripts/seed.sql` with dynamic 30-day realistic seeding (excluding Post/Comment)
- [x] Run `npm run db:seed` to verify error-free execution
- [x] Verify seeded database contents (CheckIn, MealLog, MedLog, Schedule, CaregiverMood, ExerciseLog, Packet)
- [x] Add direct guest login button with specific
- [x] Pass activePatientId cookie in API routes for records
- [x] Ensure safe dummy data sync without deleting existing data
- [x] Update Dashboard header greeting to "How is [Nickname] today?"
- [x] Fix /packet page runtime crash and DatePicker empty date handling
- [x] Fix undefined fields in Packet Preview and align Packet seed schema
- [x] Fix case-sensitive problem filtering for Recorded Difficulties chart in TrendsPage
- [x] Refactor TrendsPage category matching to declarative Lookup Table pattern


