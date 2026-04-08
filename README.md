# CareBridge

An intelligent health tracking and care support platform for cancer patient caregivers.

CareBridge helps caregivers systematically record patient conditions, receive AI-powered exercise recommendations, get AI meal analysis, and generate visit summary packets for healthcare providers.

---

## Motivation

Cancer treatment is a long-term process, and caregivers carry enormous psychological and physical burdens.

- **Difficult record-keeping**: Daily symptom changes are hard to track manually.
- **Lack of safe exercise guidance**: It's hard to know which exercises are safe for the patient's specific cancer type and current condition.
- **Communication gaps**: Short consultation times make it difficult to convey days of records accurately to healthcare providers.

CareBridge addresses these problems to support both caregiver well-being and patient recovery.

---

## Key Features

### 1. Onboarding & Multi-Patient Support
- Register patients with a nickname, age group, and cancer type.
- Manage multiple patients from one account using the patient switcher.

### 2. Daily Check-in
- Record the patient's overall condition (1-5), pain level (0-10), sleep hours, meal status, and free-text symptom description.
- Optional memo field for additional notes.
- **Red flag alert**: If pain level is 9 or above, the app shows a medical consultation warning.

### 3. AI Exercise Recommendation
- After a check-in, AI selects 2-3 safe exercises from the exercise pool based on the patient's cancer type, pain level, symptoms, and overall condition.
- Each recommendation includes a **reason** explaining why that exercise is suitable for the current condition.
- Exercises can be favorited, marked as completed, and include optional demo videos.
- See [AI Exercise Logic](#ai-exercise-recommendation-logic) below for details.

### 4. AI Meal Analysis
- In the Records > Meals tab, log each meal (breakfast, lunch, dinner, snack) with appetite score, menu description, and notes.
- Click **AI Analysis** on any logged meal to get AI-powered nutritional feedback considering the patient's cancer type and current symptoms.
- The AI analyzes nutritional balance, hydration, and foods that may help or hinder recovery.

### 5. Visit Summary Packet
- Select a date range and generate an AI summary document for healthcare provider consultations.
- Includes condition trends, symptom frequency, and key observations.
- Can be printed or saved as PDF.

### 6. Caregiver Self-Care
- Record your own mood and stress level daily.
- Daily self-care checklist (eating, rest, social connection, asking for help).
- Tips for preventing caregiver burnout.

### 7. Records
- Tabs for Check-ins, Schedules, Medications, Meals, and Exercise logs.
- Historical view of all recorded data.

---

## How to Use

### Step 1. Login
- Sign in with Google. One account can manage multiple patients.

### Step 2. Register a Patient (Onboarding)
- Enter the patient's nickname, age group (optional), and cancer type.
- Supported cancer types: Liver, Thyroid, Colorectal, Stomach, Breast, Uterine, Lung, Pancreatic, Prostate.

### Step 3. Daily Check-in
- Go to the Check-in tab and follow the 5-step form:
  1. Overall condition (1-5)
  2. Pain level (0-10)
  3. Sleep hours and meal status
  4. Symptom description (free text)
  5. Additional notes (optional)

### Step 4. View AI Exercise Recommendations
- After completing a check-in, go to the Exercise tab.
- AI recommends 2-3 exercises with reasons. Each card shows why it was chosen.
- Mark exercises as complete or add to favorites.
- All 20 base exercises are available in the "All Exercises" section with edit/delete options.

### Step 5. Log Meals & Get AI Analysis
- Go to Records > Meals tab.
- Log each meal with appetite, menu, and notes.
- Click "AI Analysis" to get nutritional feedback tailored to the patient's condition.

### Step 6. Generate Visit Summary Packet
- Go to the Packet page before a hospital visit.
- Select a date range and generate an AI summary.
- Print or save as PDF to bring to the appointment.

### Step 7. Caregiver Self-Care
- Go to the My Care tab to record your mood, stress, and daily checklist.

---

## AI Exercise Recommendation Logic

### Overview

When a caregiver completes a daily check-in, the AI analyzes the patient's current state and selects 2-3 exercises from the 20-exercise pool. The recommendation considers:

1. **Cancer type** - Avoids exercises that could be harmful for the specific cancer
2. **Pain level (0-10)** - Higher pain = gentler exercises
3. **Overall condition (1-5)** - Determines intensity limits
4. **Current symptoms** - Free-text analysis of today's symptoms

### Condition-Based Intensity Rules

| Condition | Level | Exercise Rules |
|-----------|-------|---------------|
| Very poor | 1-2/5 | Only "easy" difficulty, under 5 minutes, seated/lying stretches only |
| Fair | 3/5 | Prefer "easy" difficulty, 5-10 minutes max |
| Good | 4-5/5 | Any difficulty level, normal duration |

### Red Flag Rule
- If pain level >= 9, **no exercises are recommended**. A rest advisory and medical consultation warning is shown instead.

### Cancer-Type Specific Considerations

The AI prompt instructs the model to consider cancer-specific safety:

| Cancer Type | Avoidance Guidelines |
|-------------|---------------------|
| **Stomach Cancer** | Avoid intense abdominal exercises, prefer gentle upper body and lower body stretches |
| **Liver Cancer** | Avoid intense abdominal/core exercises, prefer gentle stretches and seated exercises |
| **Colorectal Cancer** | Avoid intense abdominal strain, prefer upper body and gentle lower body exercises |
| **Pancreatic Cancer** | Avoid intense abdominal exercises, prefer gentle full-body stretches |
| **Breast Cancer** | Avoid heavy upper-body exercises early in recovery, gentle arm/shoulder stretches preferred |
| **Lung Cancer** | Avoid heavy upper-body exertion, breathing-friendly stretches and gentle movement preferred |
| **Uterine Cancer** | Avoid intense core/lower abdominal exercises, gentle stretches preferred |
| **Thyroid Cancer** | Generally fewer restrictions, gentle neck stretches with caution |
| **Prostate Cancer** | Avoid intense lower-body strain, gentle walking and stretching preferred |

### Exercise Pool (20 Exercises)

#### Stretching (9 exercises)
| Name | Duration | Difficulty | Description |
|------|----------|------------|-------------|
| Neck Stretch | 5 min | Easy | Gently tilt head towards shoulder, hold 15 seconds |
| Ankle Rotation | 3 min | Easy | Rotate ankles in circular motion, 10 times each side |
| Wrist Stretch | 5 min | Easy | Extend arm, fingers down, gently pull back 15 seconds |
| Shoulder Rolls | 3 min | Easy | Roll shoulders forward then back, 10 times |
| Hamstring Stretch | 8 min | Easy | Sit on chair edge, extend one leg, lean forward |
| Chest Opener | 5 min | Easy | Clasp hands behind back, gently lift arms |
| Cat-Cow Stretch | 5 min | Easy | On hands and knees, alternate arching and rounding back |
| Side Bend | 5 min | Medium | Stand tall, reach one arm overhead and lean |
| Seated Leg Extension | 10 min | Easy | Sit straight, lift one leg to horizontal |

#### Strength (11 exercises)
| Name | Duration | Difficulty | Description |
|------|----------|------------|-------------|
| Calf Raise | 8 min | Easy | Stand behind chair, lift heels, 15 reps |
| Wall Push-up | 10 min | Medium | Face wall, push back from shoulder height |
| Knee Lifts | 10 min | Medium | March in place, 20 reps |
| Seated Row | 10 min | Medium | Sit straight, pull arms back as if rowing, 12 reps |
| Bicep Curl | 8 min | Medium | Water bottle or light weight, 12 reps each arm |
| Glute Bridge | 10 min | Medium | Lie on back, knees bent, lift hips |
| Shoulder Press | 8 min | Easy | Sit straight, press light weights overhead, 10 reps |
| Lateral Arm Raise | 8 min | Easy | Light weights at sides, raise to shoulder height, 10 reps |
| Chest Press | 10 min | Easy | Lie on back, press light weights upward, 10 reps |
| Seated Back Row | 10 min | Easy | Sit on chair, pull elbows back with light weights, 12 reps |
| Squat to Chair | 10 min | Easy | Stand in front of chair, sit down and stand up, 10 reps |

### AI Response Format

The AI returns a JSON array with each exercise including a `reason` field:
```json
[
  {
    "name": "Shoulder Rolls",
    "description": "Slowly roll your shoulders forward, then back.",
    "category": "stretch",
    "durationMin": 3,
    "difficulty": "easy",
    "reason": "Gentle shoulder movement helps relieve tension without straining the abdomen, safe for stomach cancer patients with moderate pain."
  }
]
```

### Flow Diagram

```
Check-in submitted
       |
       v
  Pain >= 9? ──Yes──> Show rest advisory (no exercises)
       |
       No
       |
       v
  Fetch all 20 exercises from DB
       |
       v
  Send to AI with:
  - Cancer type
  - Condition (1-5)
  - Pain level (0-10)
  - Symptom text
  - Condition-based intensity guide
       |
       v
  AI selects 2-3 exercises with reasons
       |
       v
  Match AI response to DB records (by name)
       |
       v
  Display with reason, favorite, complete buttons
```

---

## AI Meal Analysis Logic

When a caregiver logs a meal and clicks "AI Analysis":

1. The system fetches the patient's latest check-in (pain level, symptoms).
2. Sends to AI: cancer type, pain level, current symptoms, meal type, and menu description.
3. AI returns 3-5 sentences analyzing nutritional balance, hydration, and appropriateness for the patient's condition.
4. The analysis is saved to the `MealLog.aiComment` field and displayed on the meal card.

**Safety rules**: The AI is prohibited from making diagnoses, prescribing diets, or recommending specific supplements or commercial products.

---

## AI Visit Summary Packet Logic

When generating a packet for a date range:

1. All check-ins within the date range are collected.
2. Sent to AI with condition, pain, sleep, symptoms, and memo data.
3. AI generates:
   - Overall condition trend (2-3 factual sentences)
   - Frequently observed symptoms and patterns
   - Key observations for the healthcare provider
4. The summary is stored as JSON and can be printed/saved as PDF.

**Safety rules**: The AI only summarizes recorded data. It is prohibited from making diagnoses, suggesting treatments, mentioning medications, or making prognosis judgments.

---

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Database**: Supabase (PostgreSQL)
- **Auth**: NextAuth.js v4 with Google OAuth
- **AI**: OpenAI GPT-4o (exercise recommendations, meal analysis, packet summaries)
- **State Management**: TanStack React Query
- **Styling**: Tailwind CSS
- **Storage**: Supabase Storage (exercise demo videos)

---

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Environment variables
Create a `.env` file with:
```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
NEXTAUTH_SECRET=your_secret
NEXTAUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
OPENAI_API_KEY=your_openai_api_key
```

### 3. Database setup
Run `schema.sql` in the Supabase SQL Editor to create all tables and seed the 20 exercises.

### 4. Seed dummy data (optional)
After logging in at least once:
```bash
npm run db:seed
```
This inserts test data (patient, 31 check-ins, caregiver moods, exercise logs, favorites) linked to your account.

### 5. Run the dev server
```bash
npm run dev
```

---

## Project Structure

```
src/
  app/
    (app)/              # Authenticated app pages
      dashboard/        # Main dashboard
      checkin/          # Daily check-in form
      exercise/         # Exercise recommendations & management
      records/          # Check-ins, schedules, meds, meals, exercise logs
      caregiver/        # Caregiver self-care
      mypage/           # Patient overview
      settings/         # Settings & patient profile
      packet/           # Visit summary packet
    api/                # API routes
      auth/             # NextAuth
      checkins/         # Check-in CRUD & trends
      exercises/        # Exercise CRUD, favorites, completion, video upload
      patients/         # Patient CRUD
      packets/          # Packet generation
      records/          # Schedules, meds, meal logs, meal analysis
    onboarding/         # Patient registration
    login/              # Login page
  lib/
    ai.ts              # AI functions (exercise, meal analysis, packet summary)
    auth.ts            # NextAuth config
    constants.ts       # Cancer types, meal options, red flag logic
    exercise.ts        # Exercise recommendation orchestration
    supabase.ts        # Supabase client & helpers
    translations.ts    # UI text (English)
  components/
    layout/            # Navbar, PageHeader, PatientSwitcher
  hooks/
    useT.ts            # Translation hook
    useAutoTranslate.ts # Auto-translation hook
scripts/
  seed.sql             # Dummy data seed script
  seed-db.ts           # Seed runner
schema.sql             # Full database schema + exercise seed data
```

---

## Disclaimer

CareBridge is not a medical diagnosis or treatment tool. It helps organize records and communicate with healthcare providers. Do not enter real names, exact diagnoses, or hospital names.
