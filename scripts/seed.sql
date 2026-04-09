-- scripts/seed.sql
-- Seeds realistic demo data for the most recently created user.
-- Run: npm run db:seed
-- NOTE: Exercises are seeded by schema.sql. This script handles user-linked data only.

-- Ensure new Exercise columns exist (safe to run on old DB)
ALTER TABLE "Exercise" ADD COLUMN IF NOT EXISTS "targetStage" text NOT NULL DEFAULT 'all';
ALTER TABLE "Exercise" ADD COLUMN IF NOT EXISTS "caregiverTip" text;
ALTER TABLE "Exercise" ADD COLUMN IF NOT EXISTS "precaution" text;

DO $$
DECLARE
  v_user_id  uuid;
  v_pat_id   bigint;
  ex_neck    bigint;
  ex_ankle   bigint;
  ex_wrist   bigint;
  ex_calf    bigint;
  ex_wall    bigint;
  ex_seated  bigint;
  ex_hamstr  bigint;
  ex_catcow  bigint;
  ex_knee    bigint;
  ex_glute   bigint;
BEGIN
  SELECT id INTO v_user_id FROM "users" ORDER BY "createdAt" DESC LIMIT 1;
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No user found. Please login to the app first.';
  END IF;

  -- ── Patient ────────────────────────────────────────────────────────────────
  INSERT INTO "Patient" ("userId", nickname, "ageGroup", "treatmentStage", "cancerType", "updatedAt")
  VALUES (v_user_id, 'Mom', '70s', 'During Chemotherapy / Radiation', 'Stomach Cancer', now())
  ON CONFLICT ("userId", nickname)
  DO UPDATE SET
    "treatmentStage" = 'During Chemotherapy / Radiation',
    "cancerType"     = 'Stomach Cancer',
    "updatedAt"      = now()
  RETURNING id INTO v_pat_id;

  IF v_pat_id IS NULL THEN
    SELECT id INTO v_pat_id FROM "Patient" WHERE "userId" = v_user_id AND nickname = 'Mom';
  END IF;

  -- ── Exercise IDs ───────────────────────────────────────────────────────────
  SELECT id INTO ex_neck   FROM "Exercise" WHERE name = 'Neck Stretch'           LIMIT 1;
  SELECT id INTO ex_ankle  FROM "Exercise" WHERE name = 'Ankle & Foot Activation' LIMIT 1;
  SELECT id INTO ex_wrist  FROM "Exercise" WHERE name = 'Wrist & Forearm Stretch' LIMIT 1;
  SELECT id INTO ex_calf   FROM "Exercise" WHERE name = 'Calf Raise'             LIMIT 1;
  SELECT id INTO ex_wall   FROM "Exercise" WHERE name = 'Wall Push-up'           LIMIT 1;
  SELECT id INTO ex_seated FROM "Exercise" WHERE name = 'Seated Leg Extension'   LIMIT 1;
  SELECT id INTO ex_hamstr FROM "Exercise" WHERE name = 'Hamstring & Calf Stretch' LIMIT 1;
  SELECT id INTO ex_catcow FROM "Exercise" WHERE name = 'Cat-Cow Flow'           LIMIT 1;
  SELECT id INTO ex_knee   FROM "Exercise" WHERE name = 'Knee Lifts'             LIMIT 1;
  SELECT id INTO ex_glute  FROM "Exercise" WHERE name = 'Glute Bridge'           LIMIT 1;

  -- ── Check-ins (5 weeks: chemo cycle → recovery → good days → next chemo) ──
  INSERT INTO "CheckIn" ("patientId", condition, "painLevel", "sleepHours", "mealStatus", "symptomText", memo, "checkinDate", "createdAt") VALUES

  -- Week 1: recovering from previous cycle
  (v_pat_id,3,5,5.5,'Poor','Fatigue, mild nausea, no appetite','Still weak from last chemo',                     current_date-34,'2026-03-06 09:00:00+00'),
  (v_pat_id,3,4,6.0,'Fair','Tired, slight nausea','Managed some porridge today',                                  current_date-33,'2026-03-07 09:00:00+00'),
  (v_pat_id,3,4,6.5,'Fair','Fatigue, mild stomach discomfort','Slept a bit better',                               current_date-32,'2026-03-08 09:00:00+00'),
  (v_pat_id,4,3,7.0,'Fair','Mild fatigue','Short walk inside the house',                                          current_date-31,'2026-03-09 08:45:00+00'),
  (v_pat_id,4,2,7.5,'Good','Light fatigue only','Ate a full meal for the first time in days',                     current_date-30,'2026-03-10 09:00:00+00'),
  (v_pat_id,4,2,8.0,'Good',NULL,'Felt almost normal today',                                                       current_date-29,'2026-03-11 08:30:00+00'),
  (v_pat_id,5,1,8.5,'Good',NULL,'Best day this week — helped fold laundry',                                       current_date-28,'2026-03-12 08:45:00+00'),

  -- Week 2: good days
  (v_pat_id,5,1,8.5,'Good',NULL,'Morning walk in garden. Great appetite',                                         current_date-27,'2026-03-13 09:00:00+00'),
  (v_pat_id,4,2,8.0,'Good','Very mild fatigue in the afternoon',NULL,                                             current_date-26,'2026-03-14 09:00:00+00'),
  (v_pat_id,4,2,7.5,'Good',NULL,'Doctor visit — counts stable',                                                   current_date-25,'2026-03-15 09:30:00+00'),
  (v_pat_id,5,1,8.0,'Good',NULL,'Video call with family. Good mood',                                              current_date-24,'2026-03-16 09:00:00+00'),
  (v_pat_id,4,2,8.0,'Good','Slight knee stiffness','Did stretches this morning',                                  current_date-23,'2026-03-17 09:00:00+00'),
  (v_pat_id,4,3,7.5,'Good','Mild fatigue in afternoon',NULL,                                                      current_date-22,'2026-03-18 09:15:00+00'),
  (v_pat_id,4,2,8.0,'Good',NULL,'Quiet relaxing Sunday',                                                          current_date-21,'2026-03-19 09:00:00+00'),

  -- Week 3: pre-chemo anxiety → chemo day → crash
  (v_pat_id,4,3,7.0,'Fair','Mild fatigue, feeling nervous about chemo','Anxiety building about next session',     current_date-20,'2026-03-20 09:00:00+00'),
  (v_pat_id,3,4,6.5,'Fair','Fatigue and loss of appetite','Couldn''t eat much',                                   current_date-19,'2026-03-21 09:00:00+00'),
  (v_pat_id,3,5,6.0,'Fair','Body aches, fatigue, mild nausea','Pre-chemo prep',                                   current_date-18,'2026-03-22 09:00:00+00'),
  (v_pat_id,2,8,4.0,'Poor','Severe nausea, extreme fatigue, abdominal pain, dizziness','Chemo session today — very rough', current_date-17,'2026-03-23 21:00:00+00'),
  (v_pat_id,1,9,3.5,'Poor','Vomiting, severe fatigue, could not get out of bed','Worst day. Called nurse line',  current_date-16,'2026-03-24 10:00:00+00'),
  (v_pat_id,2,8,4.0,'Poor','Severe nausea, dizziness, mouth sores starting','Very weak. IV fluids at clinic',    current_date-15,'2026-03-25 10:30:00+00'),
  (v_pat_id,2,7,4.5,'Poor','Nausea, fatigue, mouth sores, no appetite','Managed a few spoonfuls of broth',       current_date-14,'2026-03-26 10:00:00+00'),

  -- Week 4: slow recovery
  (v_pat_id,2,6,5.0,'Poor','Fatigue, nausea easing slightly, still no appetite','A little less nausea today',    current_date-13,'2026-03-27 10:00:00+00'),
  (v_pat_id,3,5,5.5,'Poor','Fatigue, mild nausea, mouth sore improving','Ate some congee',                       current_date-12,'2026-03-28 09:45:00+00'),
  (v_pat_id,3,4,6.0,'Fair','Fatigue, appetite slowly returning','Short walk to bathroom without help',           current_date-11,'2026-03-29 09:30:00+00'),
  (v_pat_id,3,4,6.5,'Fair','Mild fatigue and stomach discomfort','Sat outside for 10 minutes',                   current_date-10,'2026-03-30 09:15:00+00'),
  (v_pat_id,4,3,7.0,'Fair','Light fatigue','Walked slowly in the hallway. Feeling hopeful',                      current_date-9, '2026-03-31 09:00:00+00'),
  (v_pat_id,4,2,7.5,'Good','Mild fatigue only','Ate two full meals. Spirits lifting',                            current_date-8, '2026-04-01 09:00:00+00'),
  (v_pat_id,4,2,8.0,'Good',NULL,'Watched TV with family. Good day',                                              current_date-7, '2026-04-02 08:45:00+00'),

  -- Week 5: current week
  (v_pat_id,4,2,8.0,'Good','Very mild fatigue','Morning stretch routine completed',                              current_date-6, '2026-04-03 09:00:00+00'),
  (v_pat_id,5,1,8.5,'Good',NULL,'Best day since chemo. Short walk outside',                                      current_date-5, '2026-04-04 09:00:00+00'),
  (v_pat_id,4,2,7.5,'Good','Slight fatigue in the afternoon',NULL,                                               current_date-4, '2026-04-05 09:00:00+00'),
  (v_pat_id,4,3,7.0,'Fair','Mild fatigue and joint stiffness','Did ankle and wrist stretches',                   current_date-3, '2026-04-06 09:15:00+00'),
  (v_pat_id,4,2,8.0,'Good',NULL,'Good night sleep. Ready for exercises',                                         current_date-2, '2026-04-07 09:00:00+00'),
  (v_pat_id,4,2,7.5,'Good','Feeling good, mild fatigue','Exercises completed this morning',                      current_date-1, '2026-04-08 09:00:00+00'),
  (v_pat_id,4,3,7.0,'Fair','Light fatigue, left shoulder stiffness','Starting today''s check-in',                current_date,   '2026-04-09 09:00:00+00')

  ON CONFLICT DO NOTHING;

  -- ── Exercise Logs (good condition days only) ───────────────────────────────
  -- Day -28 (condition 5, pain 1)
  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt") VALUES
    (v_pat_id, ex_neck,   true, (current_date-28 + interval '10 hours')::timestamptz),
    (v_pat_id, ex_ankle,  true, (current_date-28 + interval '10 hours 15 minutes')::timestamptz),
    (v_pat_id, ex_calf,   true, (current_date-28 + interval '10 hours 30 minutes')::timestamptz)
  ON CONFLICT DO NOTHING;

  -- Day -27 (condition 5, pain 1)
  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt") VALUES
    (v_pat_id, ex_neck,   true, (current_date-27 + interval '10 hours')::timestamptz),
    (v_pat_id, ex_ankle,  true, (current_date-27 + interval '10 hours 15 minutes')::timestamptz),
    (v_pat_id, ex_wall,   true, (current_date-27 + interval '10 hours 30 minutes')::timestamptz)
  ON CONFLICT DO NOTHING;

  -- Day -24 (condition 5, pain 1)
  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt") VALUES
    (v_pat_id, ex_neck,   true, (current_date-24 + interval '9 hours 30 minutes')::timestamptz),
    (v_pat_id, ex_wrist,  true, (current_date-24 + interval '9 hours 45 minutes')::timestamptz),
    (v_pat_id, ex_seated, true, (current_date-24 + interval '10 hours')::timestamptz)
  ON CONFLICT DO NOTHING;

  -- Day -23 (condition 4, pain 2)
  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt") VALUES
    (v_pat_id, ex_ankle,  true, (current_date-23 + interval '10 hours')::timestamptz),
    (v_pat_id, ex_calf,   true, (current_date-23 + interval '10 hours 15 minutes')::timestamptz)
  ON CONFLICT DO NOTHING;

  -- Day -8 (condition 4, pain 2)
  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt") VALUES
    (v_pat_id, ex_neck,   true, (current_date-8 + interval '10 hours')::timestamptz),
    (v_pat_id, ex_ankle,  true, (current_date-8 + interval '10 hours 15 minutes')::timestamptz),
    (v_pat_id, ex_calf,   true, (current_date-8 + interval '10 hours 30 minutes')::timestamptz)
  ON CONFLICT DO NOTHING;

  -- Day -5 (condition 5, pain 1)
  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt") VALUES
    (v_pat_id, ex_neck,   true, (current_date-5 + interval '9 hours 30 minutes')::timestamptz),
    (v_pat_id, ex_ankle,  true, (current_date-5 + interval '9 hours 45 minutes')::timestamptz),
    (v_pat_id, ex_wrist,  true, (current_date-5 + interval '10 hours')::timestamptz),
    (v_pat_id, ex_calf,   true, (current_date-5 + interval '10 hours 15 minutes')::timestamptz)
  ON CONFLICT DO NOTHING;

  -- Day -3 (condition 4, pain 3)
  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt") VALUES
    (v_pat_id, ex_ankle,  true, (current_date-3 + interval '10 hours')::timestamptz),
    (v_pat_id, ex_wrist,  true, (current_date-3 + interval '10 hours 15 minutes')::timestamptz)
  ON CONFLICT DO NOTHING;

  -- Day -1 (condition 4, pain 2)
  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt") VALUES
    (v_pat_id, ex_neck,   true, (current_date-1 + interval '10 hours')::timestamptz),
    (v_pat_id, ex_ankle,  true, (current_date-1 + interval '10 hours 15 minutes')::timestamptz),
    (v_pat_id, ex_calf,   true, (current_date-1 + interval '10 hours 30 minutes')::timestamptz)
  ON CONFLICT DO NOTHING;

  -- ── Caregiver Moods ────────────────────────────────────────────────────────
  INSERT INTO "CaregiverMood" ("userId", "moodDate", mood, stress, note) VALUES
  (v_user_id, current_date-34, 2, 4, 'She''s still so weak. Hard to see.'),
  (v_user_id, current_date-30, 3, 3, 'She ate a full meal today — small win'),
  (v_user_id, current_date-28, 4, 2, 'Best day in weeks. She laughed a little'),
  (v_user_id, current_date-27, 5, 1, 'Amazing day. Walked in the garden together'),
  (v_user_id, current_date-25, 4, 2, 'Doctor said counts are stable. Relief'),
  (v_user_id, current_date-20, 3, 3, 'Pre-chemo anxiety is back for both of us'),
  (v_user_id, current_date-17, 1, 5, 'Chemo day. Hardest day yet. I cried tonight'),
  (v_user_id, current_date-16, 1, 5, 'She couldn''t get up. I didn''t leave her side'),
  (v_user_id, current_date-15, 2, 5, 'Called the nurse line. Felt helpless'),
  (v_user_id, current_date-12, 3, 3, 'She ate congee. Tiny step forward'),
  (v_user_id, current_date-9,  3, 2, 'She walked the hallway. So proud of her'),
  (v_user_id, current_date-7,  4, 2, 'Good day. Watched her favorite show together'),
  (v_user_id, current_date-5,  5, 1, 'She walked outside! First time since chemo'),
  (v_user_id, current_date-2,  4, 2, 'Steady progress. Feeling cautiously hopeful'),
  (v_user_id, current_date,    4, 2, 'She did her stretches this morning.')
  ON CONFLICT DO NOTHING;

  -- ── Favorites ─────────────────────────────────────────────────────────────
  INSERT INTO "Favorite" ("patientId", "exerciseId")
  SELECT v_pat_id, id FROM "Exercise"
  WHERE name IN ('Neck Stretch', 'Ankle & Foot Activation', 'Wrist & Forearm Stretch', 'Calf Raise')
  ON CONFLICT ("patientId", "exerciseId") DO NOTHING;

  RAISE NOTICE 'Seed data inserted for user %', v_user_id;
END $$;
