-- schema.sql
-- 1. Reset Tables (CASCADE to handle foreign keys)
DROP TABLE IF EXISTS "CaregiverMood" CASCADE;
DROP TABLE IF EXISTS "MealLog" CASCADE;
DROP TABLE IF EXISTS "MedLog" CASCADE;
DROP TABLE IF EXISTS "Schedule" CASCADE;
DROP TABLE IF EXISTS "Packet" CASCADE;
DROP TABLE IF EXISTS "Favorite" CASCADE;
DROP TABLE IF EXISTS "ExerciseLog" CASCADE;
DROP TABLE IF EXISTS "CheckIn" CASCADE;
DROP TABLE IF EXISTS "Exercise" CASCADE;
DROP TABLE IF EXISTS "Patient" CASCADE;
DROP TABLE IF EXISTS "Account" CASCADE;
DROP TABLE IF EXISTS "users" CASCADE;

-- 2. Core Tables
CREATE TABLE "users" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text,
  email text UNIQUE,
  "emailVerified" timestamptz,
  image text,
  "createdAt" timestamptz DEFAULT now()
);

CREATE TABLE "Account" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" uuid NOT NULL REFERENCES "users"(id) ON DELETE CASCADE,
  type text NOT NULL,
  provider text NOT NULL,
  "providerAccountId" text NOT NULL,
  refresh_token text,
  access_token text,
  expires_at bigint,
  token_type text,
  scope text,
  id_token text,
  session_state text,
  UNIQUE(provider, "providerAccountId")
);

-- 3. App Tables
CREATE TABLE "Patient" (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "userId" uuid NOT NULL REFERENCES "users"(id) ON DELETE CASCADE,
  nickname text NOT NULL,
  "ageGroup" text,
  "treatmentStage" text,
  "cancerType" text,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  UNIQUE("userId", nickname)
);

CREATE TABLE "CheckIn" (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "patientId" bigint NOT NULL REFERENCES "Patient"(id) ON DELETE CASCADE,
  condition int NOT NULL,
  "painLevel" int NOT NULL,
  "sleepHours" numeric,
  "mealStatus" text,
  "symptomText" text,
  memo text,
  "checkinDate" date NOT NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE "Exercise" (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  name text NOT NULL,
  description text NOT NULL,
  category text NOT NULL,
  "durationMin" int NOT NULL DEFAULT 5,
  difficulty text NOT NULL DEFAULT 'easy',
  "videoUrl" text
);

CREATE TABLE "ExerciseLog" (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "patientId" bigint NOT NULL REFERENCES "Patient"(id) ON DELETE CASCADE,
  "exerciseId" bigint NOT NULL REFERENCES "Exercise"(id) ON DELETE CASCADE,
  "isCompleted" boolean NOT NULL DEFAULT true,
  "completedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE "Favorite" (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "patientId" bigint NOT NULL REFERENCES "Patient"(id) ON DELETE CASCADE,
  "exerciseId" bigint NOT NULL REFERENCES "Exercise"(id) ON DELETE CASCADE,
  UNIQUE("patientId", "exerciseId")
);

CREATE TABLE "Packet" (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "patientId" bigint NOT NULL REFERENCES "Patient"(id) ON DELETE CASCADE,
  "startDate" date NOT NULL,
  "endDate" date NOT NULL,
  "summaryJson" jsonb NOT NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE "Schedule" (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "patientId" bigint NOT NULL REFERENCES "Patient"(id) ON DELETE CASCADE,
  "schedDate" date NOT NULL,
  title text NOT NULL,
  category text NOT NULL DEFAULT 'other',
  note text,
  "isDone" boolean NOT NULL DEFAULT false,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE "MedLog" (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "patientId" bigint NOT NULL REFERENCES "Patient"(id) ON DELETE CASCADE,
  "logDate" date NOT NULL,
  "medName" text NOT NULL,
  dosage text,
  taken boolean NOT NULL DEFAULT true,
  "sideEffect" text,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE "MealLog" (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "patientId" bigint NOT NULL REFERENCES "Patient"(id) ON DELETE CASCADE,
  "mealDate" date NOT NULL,
  "mealType" text NOT NULL,
  appetite text NOT NULL,
  menu text,
  "aiComment" text,
  note text,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE "CaregiverMood" (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "userId" uuid NOT NULL REFERENCES "users"(id) ON DELETE CASCADE,
  "moodDate" date NOT NULL,
  mood int NOT NULL,
  stress int NOT NULL,
  note text,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

-- 4. Seed Exercises (20)
INSERT INTO "Exercise" (name, description, category, "durationMin", difficulty, "videoUrl") VALUES
  ('Neck Stretch', 'Gently tilt your head towards your shoulder. Hold for 15 seconds.', 'stretch', 5, 'easy', NULL),
  ('Ankle Rotation', 'Rotate your ankles in a circular motion. 10 times each side.', 'stretch', 3, 'easy', NULL),
  ('Seated Row', 'Sit straight, pull your arms back as if rowing. Repeat 12 times.', 'strength', 10, 'medium', NULL),
  ('Calf Raise', 'Stand behind a chair, lift your heels and hold. Repeat 15 times.', 'strength', 8, 'easy', NULL),
  ('Wrist Stretch', 'Extend one arm, fingers down. Gently pull back for 15 seconds.', 'stretch', 5, 'easy', NULL),
  ('Shoulder Rolls', 'Slowly roll your shoulders forward, then back. Repeat 10 times.', 'stretch', 3, 'easy', NULL),
  ('Hamstring Stretch', 'Sit on edge of chair, extend one leg. Lean forward gently.', 'stretch', 8, 'easy', NULL),
  ('Side Bend', 'Stand tall, reach one arm overhead and lean to the side.', 'stretch', 5, 'medium', NULL),
  ('Chest Opener', 'Clasp hands behind back, gently lift arms. Hold for 15 seconds.', 'stretch', 5, 'easy', NULL),
  ('Wall Push-up', 'Face a wall, hands on wall at shoulder height. Push back.', 'strength', 10, 'medium', NULL),
  ('Seated Leg Extension', 'Sit straight, lift one leg to horizontal and hold.', 'strength', 10, 'easy', NULL),
  ('Knee Lifts', 'March in place, lifting knees high. 20 repetitions total.', 'strength', 10, 'medium', NULL),
  ('Bicep Curl', 'Use a water bottle or light weight. 12 repetitions each arm.', 'strength', 8, 'medium', NULL),
  ('Glute Bridge', 'Lie on back, knees bent. Lift hips towards ceiling.', 'strength', 10, 'medium', NULL),
  ('Cat-Cow Stretch', 'On hands and knees, alternate between arching and rounding your back. Repeat 10 times.', 'stretch', 5, 'easy', NULL),
  ('Shoulder Press', 'Sit straight, press light weights overhead. 10 repetitions.', 'strength', 8, 'easy', NULL),
  ('Lateral Arm Raise', 'Stand with light weights at sides, raise arms to shoulder height. 10 reps.', 'strength', 8, 'easy', NULL),
  ('Chest Press', 'Lie on back with light weights, press upward. 10 repetitions.', 'strength', 10, 'easy', NULL),
  ('Seated Back Row', 'Sit on chair, lean forward slightly, pull elbows back with light weights. 12 reps.', 'strength', 10, 'easy', NULL),
  ('Squat to Chair', 'Stand in front of a chair, slowly sit down and stand up. 10 repetitions.', 'strength', 10, 'easy', NULL);

-- 5. Dummy Data
DO $$
DECLARE
  v_user_id uuid;
  v_pat_id bigint;
BEGIN
  SELECT id INTO v_user_id FROM "users" ORDER BY "createdAt" DESC LIMIT 1;
  IF v_user_id IS NULL THEN RETURN; END IF;

  -- Patient
  v_pat_id := (SELECT id FROM "Patient" WHERE "userId" = v_user_id AND nickname = 'Mom' LIMIT 1);
  IF v_pat_id IS NULL THEN
    INSERT INTO "Patient" ("userId", nickname, "ageGroup", "treatmentStage", "cancerType", "updatedAt")
    VALUES (v_user_id, 'Mom', '70s', 'Chemotherapy (Cycle 3-4)', 'Stomach Cancer', now())
    RETURNING id INTO v_pat_id;
  END IF;

  -- CheckIns
  INSERT INTO "CheckIn" ("patientId", condition, "painLevel", "sleepHours", "mealStatus", "symptomText", memo, "checkinDate", "createdAt") VALUES
  (v_pat_id,3,4,7.0,'Fair','Feeling tired, mild body aches','Took a short walk in the garden','2026-03-01','2026-03-01 09:15:00+00'),
  (v_pat_id,4,3,7.5,'Good','Slight fatigue','Better day — good appetite at lunch','2026-03-02','2026-03-02 08:45:00+00'),
  (v_pat_id,4,2,8.0,'Good',NULL,'Great day! Walked 20 minutes outside','2026-03-03','2026-03-03 09:00:00+00'),
  (v_pat_id,3,4,6.5,'Fair','Tired, some back pain','Some back pain in the evening','2026-03-04','2026-03-04 09:30:00+00'),
  (v_pat_id,3,5,6.0,'Fair','Fatigue and mild nausea','Feeling anxious about chemo tomorrow','2026-03-05','2026-03-05 09:00:00+00'),
  (v_pat_id,2,7,5.0,'Poor','Strong nausea, fatigue, abdominal pain after chemo','Chemo session 3 today','2026-03-06','2026-03-06 20:00:00+00'),
  (v_pat_id,2,7,4.5,'Poor','Nausea, extreme fatigue, no appetite at all','Could barely eat anything','2026-03-07','2026-03-07 10:00:00+00'),
  (v_pat_id,2,6,5.0,'Poor','Nausea, fatigue, dizziness when standing','Called nurse line','2026-03-08','2026-03-08 10:30:00+00'),
  (v_pat_id,3,5,5.5,'Poor','Fatigue, still no appetite','Slowly improving. Managed some soup','2026-03-09','2026-03-09 09:45:00+00'),
  (v_pat_id,3,4,6.0,'Fair','Lingering fatigue and mild nausea','Short walk inside','2026-03-10','2026-03-10 09:15:00+00'),
  (v_pat_id,4,3,7.0,'Fair','Mild fatigue','Feeling more like herself','2026-03-11','2026-03-11 08:30:00+00'),
  (v_pat_id,4,2,8.0,'Good',NULL,'Good day! Enjoyed a full meal','2026-03-12','2026-03-12 09:00:00+00'),
  (v_pat_id,5,2,8.5,'Good',NULL,'Best day this week — helped with light cooking','2026-03-13','2026-03-13 08:45:00+00'),
  (v_pat_id,4,3,7.5,'Good','Slight fatigue','Still positive','2026-03-14','2026-03-14 09:00:00+00'),
  (v_pat_id,4,3,7.0,'Fair','Mild fatigue','Doctor said counts look stable','2026-03-15','2026-03-15 09:30:00+00'),
  (v_pat_id,4,2,8.0,'Good',NULL,'Quiet Sunday at home','2026-03-16','2026-03-16 09:00:00+00'),
  (v_pat_id,4,2,8.0,'Good',NULL,'Video call with relatives','2026-03-17','2026-03-17 09:15:00+00'),
  (v_pat_id,3,4,7.0,'Fair','Fatigue and joint pain in knees','Joint pain appeared','2026-03-18','2026-03-18 09:00:00+00'),
  (v_pat_id,3,4,6.5,'Fair','Tired, couldn''t fall asleep easily','Trouble sleeping','2026-03-19','2026-03-19 10:00:00+00'),
  (v_pat_id,4,3,7.5,'Good','Mild fatigue','Slept better','2026-03-20','2026-03-20 08:30:00+00'),
  (v_pat_id,4,2,8.0,'Good',NULL,'Short walk in the garden','2026-03-21','2026-03-21 09:00:00+00'),
  (v_pat_id,4,3,7.0,'Fair','Mild fatigue in the afternoon',NULL,'2026-03-22','2026-03-22 09:15:00+00'),
  (v_pat_id,3,3,7.0,'Fair','Tired after busy weekend',NULL,'2026-03-23','2026-03-23 09:00:00+00'),
  (v_pat_id,3,4,7.0,'Fair','Fatigue and mild nausea, feeling nervous','Nervous about upcoming chemo','2026-03-24','2026-03-24 09:00:00+00'),
  (v_pat_id,3,5,6.5,'Fair','Fatigue and body pain','Preparing for chemo','2026-03-25','2026-03-25 09:30:00+00'),
  (v_pat_id,2,8,4.0,'Poor','Severe nausea, fatigue, pain, dizziness after chemo','Chemo session 4','2026-03-26','2026-03-26 21:00:00+00'),
  (v_pat_id,2,7,4.5,'Poor','Nausea, extreme fatigue, no appetite, dizzy','Rough night. Very weak','2026-03-27','2026-03-27 11:00:00+00'),
  (v_pat_id,2,6,5.0,'Poor','Nausea, fatigue, mouth sores appeared','Contacted nurse line','2026-03-28','2026-03-28 10:00:00+00'),
  (v_pat_id,3,5,5.5,'Poor','Fatigue, still poor appetite','Managed some porridge','2026-03-29','2026-03-29 10:30:00+00'),
  (v_pat_id,3,4,6.0,'Fair','Mild fatigue, improving','Hoping for a better April','2026-03-30','2026-03-30 09:15:00+00'),
  (v_pat_id,3,4,6.5,'Fair','Fatigue and mild nausea','End of March','2026-03-31','2026-03-31 09:00:00+00');

  -- Caregiver Moods
  INSERT INTO "CaregiverMood" ("userId", "moodDate", mood, stress, note, "createdAt") VALUES
  (v_user_id,'2026-03-01',3,3,'Getting through the day okay','2026-03-01 22:00:00+00'),
  (v_user_id,'2026-03-06',2,5,'Chemo day was exhausting','2026-03-06 22:00:00+00'),
  (v_user_id,'2026-03-07',1,5,'Very hard seeing her suffer','2026-03-07 22:00:00+00'),
  (v_user_id,'2026-03-13',5,1,'Best day in a while. She laughed today','2026-03-13 22:00:00+00'),
  (v_user_id,'2026-03-21',4,2,'Nice walk together in the garden','2026-03-21 22:00:00+00'),
  (v_user_id,'2026-03-26',1,5,'Second chemo this month. Even harder','2026-03-26 22:00:00+00'),
  (v_user_id,'2026-03-30',3,3,'Slowly getting better again','2026-03-30 22:00:00+00');

  -- Favorites (first 3 exercises)
  INSERT INTO "Favorite" ("patientId","exerciseId")
  SELECT v_pat_id, id FROM "Exercise" ORDER BY id LIMIT 3
  ON CONFLICT ("patientId","exerciseId") DO NOTHING;

  -- Exercise Logs
  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt")
  SELECT v_pat_id,id,true,'2026-03-02 11:00:00+00' FROM "Exercise" ORDER BY id LIMIT 1;
  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt")
  SELECT v_pat_id,id,true,'2026-03-12 10:30:00+00' FROM "Exercise" ORDER BY id OFFSET 2 LIMIT 1;
  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt")
  SELECT v_pat_id,id,true,'2026-03-13 10:00:00+00' FROM "Exercise" ORDER BY id OFFSET 1 LIMIT 1;
  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt")
  SELECT v_pat_id,id,true,'2026-03-21 10:30:00+00' FROM "Exercise" ORDER BY id OFFSET 1 LIMIT 1;

END $$;
