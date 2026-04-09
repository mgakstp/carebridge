# CareBridge Technical Documentation

This document covers the technical architecture, tech stack, AI integration logic, and API reference for the CareBridge platform.

---

## Architecture Overview

CareBridge is a full-stack web application built on **Next.js 15 (App Router)**.

- **Frontend**: Mix of React Server Components and Client Components for performance.
- **Backend (API)**: Next.js API Routes handle server logic, calling Supabase and OpenAI directly.
- **Database**: Supabase (PostgreSQL) persists users, patients, check-ins, exercise logs, etc.
- **AI Layer**: OpenAI GPT-4o powers exercise recommendations, meal analysis, and health summary packets.

---

## Tech Stack

### Core
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **Auth**: NextAuth.js v4 with Google OAuth

### State & Data
- **Data Fetching**: TanStack Query v5
- **Date Utilities**: date-fns

### Utilities
- **AI Integration**: OpenAI GPT-4o via REST API (`src/lib/ai.ts`)
- **Export**: jsPDF + html2canvas (PDF generation for visit packets)

---

## AI Integration

All AI calls go through `src/lib/ai.ts` → `callAI()`, which handles retry logic (up to 3 retries with exponential backoff) and 60-second timeouts.

### Exercise Recommendation (`recommendExercises`)

**Inputs**: cancer type, pain level, symptom text, exercise pool, condition (1–5), treatment stage

**Logic**:
1. Pool is pre-filtered by treatment stage in `src/lib/exercise.ts` before being sent to AI (hard constraint).
2. AI selects 2–3 exercises from the filtered pool based on all patient factors (soft constraint via prompt engineering).
3. Returns a JSON array with each exercise including a `reason` field.

**Treatment Stage — AI Prompt Guidelines**:

| Stage | AI Instructions |
|-------|----------------|
| During Chemotherapy / Radiation | Gentle stretches only, no fatigue-inducing exercises, max 8 min, prefer seated/supine. Strength only if condition ≥ 4. |
| Post-Treatment Recovery | Balanced mix of stretches and light strength. No high-intensity. Up to 10 min. |
| Survivorship / Maintenance | Medium difficulty acceptable. Focus on rebuilding strength and endurance. |

**Condition-Based Intensity Guidelines**:

| Condition | Rules |
|-----------|-------|
| 1–2 / 5 (Very Poor) | Only "easy" difficulty, under 5 min, seated/lying stretches only |
| 3 / 5 (Fair) | Prefer "easy" to "medium", 6–10 min |
| 4–5 / 5 (Good) | Medium difficulty acceptable, normal duration |

**Red Flag Rule**: If pain level ≥ 9, no exercises are recommended. A rest advisory is shown instead.

### Meal Analysis (`analyzeMeal`, `analyzeDaileMeals`)

- Per-meal: sends cancer type, pain level, symptoms, meal type, and menu. Returns 3–5 sentences on nutritional balance and appropriateness.
- Daily summary: aggregates all meals logged for the day and returns a comprehensive 4–6 sentence analysis.

### Visit Summary Packet (`generatePacketSummary`)

- Accepts all check-ins in a date range. Returns: condition trend, symptom frequency, and key observations for the healthcare provider.
- Strictly prohibited from making diagnoses, recommending treatment, or mentioning medications.

---

## Exercise Pool Filtering (Treatment Stage)

`src/lib/exercise.ts` filters the exercise pool **before** passing it to AI:

```
Stage hierarchy: 'all' → 'recovery' → 'late-recovery'

During Chemotherapy/Radiation → allowed: ['all']
Post-Treatment Recovery       → allowed: ['all', 'recovery']
Survivorship/Maintenance      → allowed: ['all', 'recovery', 'late-recovery']
```

Each exercise in the DB has a `targetStage` field (`'all'` | `'recovery'` | `'late-recovery'`). Exercises without a `targetStage` value are always included.

---

## Database Schema — Exercise Table

The `Exercise` table includes the following key columns:

| Column | Type | Description |
|--------|------|-------------|
| `id` | int | Primary key |
| `name` | text | Exercise name |
| `description` | text | Brief description |
| `category` | text | `'stretch'` or `'strength'` |
| `difficulty` | text | `'easy'`, `'medium'`, or `'hard'` |
| `durationMin` | int | Recommended duration in minutes |
| `targetStage` | text | `'all'`, `'recovery'`, or `'late-recovery'` |
| `caregiverTip` | text | Tip for caregivers assisting with the exercise |
| `precaution` | text | Safety precaution for the patient |
| `videoUrl` | text | Optional demo video URL |

---

## API Reference

All endpoints require an authenticated session (NextAuth).

### Patients
- `GET /api/patients` — List all patients for the current user
- `POST /api/patients` — Register a new patient
- `PUT /api/patients` — Update patient profile (nickname, treatment stage, etc.)

### Health Check-ins
- `GET /api/checkins` — Patient's historical check-in list (with filters)
- `POST /api/checkins` — Save today's condition, pain, symptoms

### AI Exercise Recommendations
- `GET /api/exercises/today` — Fetch AI-recommended exercises based on the latest check-in and patient's treatment stage

### Exercises (Management)
- `GET /api/exercises` — All exercises in pool
- `POST /api/exercises` — Add a new exercise
- `PUT /api/exercises/[id]` — Update an exercise
- `DELETE /api/exercises/[id]` — Delete an exercise
- `POST /api/exercises/[id]/favorite` — Toggle favorite
- `POST /api/exercises/[id]/complete` — Mark as completed

### Caregiver Support
- `GET /api/caregiver/mood` — Caregiver mood/stress history
- `POST /api/caregiver/mood` — Save today's caregiver mood

### Records & Schedules
- `GET/POST /api/records/schedules` — Patient appointments/tests
- `PATCH /api/records/schedules/[id]` — Update completion status
- `GET/POST /api/records/medlogs` — Medication records
- `POST /api/records/meallogs` — Log a meal
- `POST /api/records/meallogs/[id]/analyze` — AI meal analysis

### Visit Summary Packets
- `GET /api/packets` — List generated packets
- `POST /api/packets` — Generate AI summary for a date range
- `DELETE /api/packets/[id]` — Delete a packet

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (server-side only) |
| `NEXTAUTH_SECRET` | Session encryption secret |
| `NEXTAUTH_URL` | App URL (e.g., `http://localhost:3000`) |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `OPENAI_API_KEY` | OpenAI API key (GPT-4o) |
