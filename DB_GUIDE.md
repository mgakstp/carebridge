# Database Management Guide

This project separates database schema management and dummy data seeding to ensure data consistency during development.

## 1. Reset Database (Schema + Exercise Seed)

Run this to drop all tables and recreate them from scratch, including the 20 base exercises.

```bash
npm run db:setup
```

This executes `schema.sql` which:
- Creates all tables (`User`, `Patient`, `CheckIn`, `Exercise`, `ExerciseLog`, `Favorite`, `CaregiverMood`, `MealLog`, `Packet`, etc.)
- Seeds the 20-exercise pool with full English content (`name`, `description`, `category`, `difficulty`, `durationMin`, `targetStage`, `caregiverTip`, `precaution`)

### Exercise Table — New Columns

| Column | Type | Default | Description |
|--------|------|---------|-------------|
| `targetStage` | text | `'all'` | Which treatment stages can use this exercise: `'all'`, `'recovery'`, `'late-recovery'` |
| `caregiverTip` | text | — | Guidance for caregivers assisting with the exercise |
| `precaution` | text | — | Safety warnings for the patient |

If running migrations on an existing DB (without full reset), add the columns first:
```sql
ALTER TABLE "Exercise" ADD COLUMN IF NOT EXISTS "targetStage" text NOT NULL DEFAULT 'all';
ALTER TABLE "Exercise" ADD COLUMN IF NOT EXISTS "caregiverTip" text;
ALTER TABLE "Exercise" ADD COLUMN IF NOT EXISTS "precaution" text;
```

---

## 2. User Registration

Open the app in your browser and log in with Google. This creates a record in the `User` table — required before seeding.

---

## 3. Seed Dummy Data

Once logged in, run:

```bash
npm run db:seed
```

This executes `scripts/seed.sql` which populates:
- 1 patient (treatment stage: `During Chemotherapy / Radiation`)
- 35 realistic check-ins over 5 weeks (chemo cycle pattern)
- 25 `ExerciseLog` entries (good-condition days only, `'all'`-stage exercises)
- 15 `CaregiverMood` entries (stress/mood pattern through chemo cycle)
- 4 `Favorite` exercises

**Note**: Seeding automatically links to the most recently registered user. You must log in first.

---

## Treatment Stage — Patient Profile

The `Patient` table includes a `treatmentStage` field. This is set during daily check-in (Step 1) and used to:
1. Filter the exercise pool before sending to AI (hard constraint)
2. Guide AI prompt with stage-specific exercise guidelines (soft constraint)

Valid values:
- `'During Chemotherapy / Radiation'`
- `'Post-Treatment Recovery'`
- `'Survivorship / Maintenance'`

---

## Full Reset Workflow

```
npm run db:setup     ← recreates schema + seeds 20 exercises
→ Open app → Log in with Google
npm run db:seed      ← seeds patient + check-ins + logs
```
