-- schema.sql
-- schema.sql
-- 0. Create schema & grant access
CREATE SCHEMA IF NOT EXISTS care_bridge;

GRANT USAGE ON SCHEMA care_bridge TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA care_bridge
  GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA care_bridge
  GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;

SET search_path TO care_bridge;

-- 1. Reset Tables (CASCADE to handle foreign keys)
DROP TABLE IF EXISTS care_bridge."Comment" CASCADE;
DROP TABLE IF EXISTS care_bridge."Post" CASCADE;
DROP TABLE IF EXISTS care_bridge."CaregiverMood" CASCADE;
DROP TABLE IF EXISTS care_bridge."MealLog" CASCADE;
DROP TABLE IF EXISTS care_bridge."MedLog" CASCADE;
DROP TABLE IF EXISTS care_bridge."Schedule" CASCADE;
DROP TABLE IF EXISTS care_bridge."Packet" CASCADE;
DROP TABLE IF EXISTS care_bridge."Favorite" CASCADE;
DROP TABLE IF EXISTS care_bridge."ExerciseLog" CASCADE;
DROP TABLE IF EXISTS care_bridge."CheckIn" CASCADE;
DROP TABLE IF EXISTS care_bridge."Exercise" CASCADE;
DROP TABLE IF EXISTS care_bridge."Patient" CASCADE;
DROP TABLE IF EXISTS care_bridge."Account" CASCADE;
DROP TABLE IF EXISTS care_bridge."users" CASCADE;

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
  "videoUrl" text,
  "targetStage" text NOT NULL DEFAULT 'all',
  "caregiverTip" text,
  "precaution" text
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
  "problems" jsonb,
  "createdAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE "Post" (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "userId" uuid NOT NULL REFERENCES "users"(id) ON DELETE CASCADE,
  "patientId" bigint NOT NULL REFERENCES "Patient"(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text NOT NULL,
  "isPinned" boolean NOT NULL DEFAULT false,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE "Comment" (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "postId" bigint NOT NULL REFERENCES "Post"(id) ON DELETE CASCADE,
  "userId" uuid NOT NULL REFERENCES "users"(id) ON DELETE CASCADE,
  "patientId" bigint NOT NULL REFERENCES "Patient"(id) ON DELETE CASCADE,
  content text NOT NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

-- 4. Seed Exercises (20): 10 Stretch + 10 Strength
-- targetStage: 'all' (🟢 all stages) | 'recovery' (🟡 post-treatment+) | 'late-recovery' (🔴 survivorship+)
INSERT INTO "Exercise" (name, description, category, "durationMin", difficulty, "videoUrl", "targetStage", "caregiverTip", "precaution") VALUES
  -- STRETCH
  ('Neck Stretch',
   'Sit upright or recline in bed. Tilt head slowly toward right shoulder, hold 30 sec. Repeat on left. Chin tucks toward chest — 10 reps. Slow side-to-side neck rotation — 3 reps each way. 3 full sets.',
   'stretch', 8, 'easy', NULL, 'all',
   'Stand behind or beside patient, ready to catch if dizzy. Do not press down on the neck — gravity is sufficient.',
   'Seated position only if dizziness is present. Stop if severe pain in back of neck.'),

  ('Ankle & Foot Activation',
   'Sit in chair or lie in bed. Rotate each ankle clockwise 15 times, then counterclockwise 15 times. Point and flex feet — 15 reps. Lift toes up and down — 15 reps. 2 sets each foot.',
   'stretch', 6, 'easy', NULL, 'all',
   'If in bed, place a small pillow under feet for comfort. Low assistance burden — can be done lying down.',
   'If foot or ankle swelling is present, consult medical team before exercising. If peripheral neuropathy (numbness), proceed slowly and gently.'),

  ('Wrist & Forearm Stretch',
   'Extend arm with palm facing down, gently pull fingers back with opposite hand — hold 30 sec. Flip palm up, press fingers downward — hold 30 sec. Wrist circles — 15 times each direction. 2 sets each arm.',
   'stretch', 8, 'medium', NULL, 'all',
   'Confirm the arm with IV line or port insertion site is avoided before proceeding.',
   'Do not pull hard on the IV arm during chemotherapy. Reduce intensity if wrist pain or numbness occurs.'),

  ('Shoulder Mobility Flow',
   'Sit upright. Large slow shoulder rolls — 15 forward, 15 backward. Squeeze shoulder blades together for 5 sec — 10 reps. Cross-body arm pull held 20 sec each side. 2 sets.',
   'stretch', 8, 'medium', NULL, 'recovery',
   'For breast cancer patients post-surgery or radiation, range of motion may be limited — reduce range immediately if discomfort reported. Let patient control the cross-body pull; do not pull for them.',
   'Prohibited if chest or shoulder wound has not healed. No excessive stretching in arm with lymphedema risk.'),

  ('Hamstring & Calf Stretch',
   'Sit at edge of chair, extend one leg with toes pulled toward body. Keeping back straight, hinge forward from hips — hold 30 sec. Flex and point foot — 10 reps. 3 sets each leg.',
   'stretch', 12, 'medium', NULL, 'recovery',
   'Sit or stand beside patient to assist with balance. Do not push patient further into the stretch.',
   'Confirm with medical team if surgery on hip or lower back. Must confirm with medical team if DVT risk in leg.'),

  ('Deep Side Bend',
   'Sit or stand, raise one arm overhead. Slowly bend to the opposite side — hold 25 sec. Add slight torso rotation at deepest point. 3 sets each side.',
   'stretch', 8, 'medium', NULL, 'recovery',
   'If standing, instruct patient to hold a chair or wall with one hand to prevent falls.',
   'Prohibited during wound healing after abdominal surgery. Perform seated only if dizziness is present.'),

  ('Chest & Back Opener',
   'Sit upright, clasp hands behind back. Squeeze shoulder blades together and slowly lift arms — hold 30 sec. Open arms to T-position — hold 10 sec. 3 sets.',
   'stretch', 8, 'medium', NULL, 'recovery',
   NULL,
   'Reduce range or stop if pain after chest surgery or radiation. Stop immediately if shoulder pain during backward pull.'),

  ('Cat-Cow Flow',
   'On hands and knees (yoga mat recommended). Cat: round spine, tuck chin and pelvis — hold 3 sec. Cow: arch spine, lift head and tailbone — hold 3 sec. 20 full cycles. Thread-the-needle: extend one arm to opposite floor, 5 reps each side.',
   'stretch', 10, 'medium', NULL, 'recovery',
   'If four-point position is unstable, use forearm-supported variation. Place thick mat or folded blanket under knees for protection.',
   'Absolutely prohibited for patients with spinal metastasis. If knee pain, do not use four-point position — substitute lying position in bed.'),

  ('Seated Spinal Twist',
   'Sit upright, place right hand on left knee. Slowly rotate torso left, looking over the shoulder — hold 30 sec with deep breathing. 3 reps each side.',
   'stretch', 8, 'medium', NULL, 'recovery',
   NULL,
   'Absolutely prohibited for patients with spinal metastasis. Prohibited during recovery from abdominal surgery. Stop immediately if pain during rotation.'),

  ('Standing Hip Flexor Stretch',
   'Hold chair backrest with one hand. Bend one knee and grasp ankle behind you. Gently push pelvis forward to stretch front of thigh — hold 30 sec. 3 sets each leg.',
   'stretch', 10, 'medium', NULL, 'late-recovery',
   'Stand beside patient ready to lightly support waist or shoulder. If balance is unstable, substitute with seated ankle-hold variation.',
   'If peripheral neuropathy (foot numbness), balance is at risk — use seated version. Prohibited for patients with bone metastasis. Stop immediately if dizziness.'),

  -- STRENGTH
  ('Calf Raise',
   'Stand behind chair, hold backrest with both hands. Slowly raise heels — hold 2 sec. Slowly lower. 15 reps × 2 sets.',
   'strength', 8, 'easy', NULL, 'all',
   'Hold chair to prevent sliding, or push against wall. If very unsteady, substitute with seated heel raises.',
   'If peripheral neuropathy with reduced foot sensation, perform seated. Confirm with medical team if significant foot swelling.'),

  ('Wall Push-up',
   'Stand arm''s length from wall. Place hands at shoulder width and height. Slowly lower chest toward wall by bending elbows. Push back to start. 10–12 reps × 2 sets.',
   'strength', 10, 'medium', NULL, 'all',
   'Stand behind patient ready to lightly support lower back or hips.',
   'Prohibited during wound healing after breast cancer surgery. Must confirm with medical team after shoulder or arm surgery. If wrist pain, perform with fists or stop.'),

  ('Seated Leg Extension',
   'Sit upright without leaning against chair back. Slowly raise one leg to horizontal — hold 2 sec. Slowly lower. 10–12 reps × 2 sets (both legs).',
   'strength', 10, 'easy', NULL, 'all',
   'Lightly support under ankle to share the weight at first, then let patient do independently.',
   'Confirm with medical team if surgery or radiation site is on leg. Must confirm with medical team if DVT risk in leg.'),

  ('Knee Lifts',
   'Stand holding chair backrest, or perform seated. Slowly lift one knee to hip height. Slowly lower. Alternate legs — 20 reps total.',
   'strength', 10, 'medium', NULL, 'recovery',
   'Stand beside patient if performing standing version. If balance unstable, perform seated — same effect.',
   'Bone metastasis patients must not perform standing version — seated only. Sit patient down immediately if dizziness.'),

  ('Bicep Curl',
   'Sit in chair holding 500ml water bottle in both hands. With elbows fixed at sides, slowly curl up — 2 sec. Slowly lower — 2 sec. 12 reps × 2 sets (both arms).',
   'strength', 8, 'medium', NULL, 'recovery',
   'Start with water bottle weight, adjust based on patient response. Caregiver can lightly stabilize elbow if it moves.',
   'Prohibited in arm with venous port or surgery site. Prohibited in arm with lymphedema. Stop if shoulder pain.'),

  ('Glute Bridge',
   'Lie on back on mat with knees bent. Press feet firmly into floor and slowly lift hips — hold 2 sec. Slowly lower — 2 sec. 10 reps × 2 sets.',
   'strength', 10, 'medium', NULL, 'recovery',
   'Lay out mat or thick blanket for comfort. Lightly guide knees inward if they fall outward. Guide patient to roll to side before sitting up.',
   'Absolutely prohibited for patients with spinal or pelvic metastasis. Prohibited during recovery from abdominal or pelvic surgery. Stop if lower back pain.'),

  ('Shoulder Press',
   'Sit upright without leaning back. Hold water bottle at shoulder height. Slowly press overhead until elbows nearly straight — hold 2 sec. Slowly lower. 10 reps × 2 sets.',
   'strength', 8, 'medium', NULL, 'late-recovery',
   NULL,
   'Must confirm with medical team after shoulder, arm, or chest surgery. Prohibited in arm with lymphedema risk. Stop immediately if shoulder pain.'),

  ('Lateral Arm Raise',
   'Sit in chair holding water bottle in both hands. Slowly raise arms to shoulder height — hold 1 sec. Slowly lower. 10 reps × 2 sets.',
   'strength', 8, 'medium', NULL, 'late-recovery',
   NULL,
   'Prohibited in arm with breast cancer-related lymphedema risk. Confirm with medical team after shoulder surgery. Do not raise above shoulder height.'),

  ('Seated Back Row',
   'Sit in chair, lean forward approximately 30 degrees. Hold water bottle in both hands. Slowly pull elbows back squeezing shoulder blades together — hold 2 sec. Slowly extend forward. 12 reps × 2 sets.',
   'strength', 10, 'medium', NULL, 'recovery',
   'Stand behind patient ready to support back to prevent forward fall.',
   'Prohibited for patients with spinal metastasis. If lower back pain, minimize lean angle or stop.'),

  ('Squat to Chair',
   'Stand in front of chair with feet shoulder-width apart. Extend arms forward or lightly hold chair backrest. Slowly lower as if sitting — 3 sec. Hold 1 sec when buttocks touch chair, then slowly stand. 10 reps × 2 sets.',
   'strength', 10, 'medium', NULL, 'late-recovery',
   'Lightly support patient''s arm from beside, or hold chair steady. Begin with full sit-to-stand sequence.',
   'Prohibited for patients with bone metastasis. Must confirm with medical team after hip or knee surgery. Sit patient down immediately if dizziness. Ensure knees do not go beyond toes.');

-- 5. Dummy Data
DO $$
DECLARE
  v_user_id uuid;
  v_pat_id bigint;
BEGIN
  SELECT id INTO v_user_id FROM "users" ORDER BY "createdAt" DESC LIMIT 1;
  IF v_user_id IS NULL THEN
    INSERT INTO "users" (id, name, email, "createdAt")
    VALUES ('00000000-0000-0000-0000-000000000000', 'Test User', 'test@example.com', now())
    ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_user_id;
  END IF;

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
