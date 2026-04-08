-- scripts/seed.sql
-- Seeds dummy data linked to the most recently created user.
-- Run: npm run db:seed

DO $$
DECLARE
  v_user_id  uuid;
  v_pat_id   bigint;
BEGIN
  SELECT id INTO v_user_id FROM "users" ORDER BY "createdAt" DESC LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No user found. Please login to the app first and then run this seed script.';
  END IF;

  -- Patient
  INSERT INTO "Patient" ("userId", nickname, "ageGroup", "treatmentStage", "cancerType")
  VALUES (v_user_id, 'Mom', '70s', 'Chemotherapy (Cycle 3-4)', 'Stomach Cancer')
  ON CONFLICT ("userId", nickname) DO UPDATE SET "updatedAt" = now()
  RETURNING id INTO v_pat_id;

  -- Exercises (20)
  INSERT INTO "Exercise" (name, description, category, "durationMin", difficulty) VALUES
    ('Neck Stretch', 'Gently tilt your head towards your shoulder. Hold for 15 seconds.', 'stretch', 5, 'easy'),
    ('Ankle Rotation', 'Rotate your ankles in a circular motion. 10 times each side.', 'stretch', 3, 'easy'),
    ('Seated Row', 'Sit straight, pull your arms back as if rowing. Repeat 12 times.', 'strength', 10, 'medium'),
    ('Calf Raise', 'Stand behind a chair, lift your heels and hold. Repeat 15 times.', 'strength', 8, 'easy'),
    ('Wrist Stretch', 'Extend one arm, fingers down. Gently pull back for 15 seconds.', 'stretch', 5, 'easy'),
    ('Shoulder Rolls', 'Slowly roll your shoulders forward, then back. Repeat 10 times.', 'stretch', 3, 'easy'),
    ('Hamstring Stretch', 'Sit on edge of chair, extend one leg. Lean forward gently.', 'stretch', 8, 'easy'),
    ('Side Bend', 'Stand tall, reach one arm overhead and lean to the side.', 'stretch', 5, 'medium'),
    ('Chest Opener', 'Clasp hands behind back, gently lift arms. Hold for 15 seconds.', 'stretch', 5, 'easy'),
    ('Wall Push-up', 'Face a wall, hands on wall at shoulder height. Push back.', 'strength', 10, 'medium'),
    ('Seated Leg Extension', 'Sit straight, lift one leg to horizontal and hold.', 'strength', 10, 'easy'),
    ('Knee Lifts', 'March in place, lifting knees high. 20 repetitions total.', 'strength', 10, 'medium'),
    ('Bicep Curl', 'Use a water bottle or light weight. 12 repetitions each arm.', 'strength', 8, 'medium'),
    ('Glute Bridge', 'Lie on back, knees bent. Lift hips towards ceiling.', 'strength', 10, 'medium'),
    ('Cat-Cow Stretch', 'On hands and knees, alternate between arching and rounding your back. Repeat 10 times.', 'stretch', 5, 'easy'),
    ('Shoulder Press', 'Sit straight, press light weights overhead. 10 repetitions.', 'strength', 8, 'easy'),
    ('Lateral Arm Raise', 'Stand with light weights at sides, raise arms to shoulder height. 10 reps.', 'strength', 8, 'easy'),
    ('Chest Press', 'Lie on back with light weights, press upward. 10 repetitions.', 'strength', 10, 'easy'),
    ('Seated Back Row', 'Sit on chair, lean forward slightly, pull elbows back with light weights. 12 reps.', 'strength', 10, 'easy'),
    ('Squat to Chair', 'Stand in front of a chair, slowly sit down and stand up. 10 repetitions.', 'strength', 10, 'easy')
  ON CONFLICT DO NOTHING;

  -- Check-ins
  INSERT INTO "CheckIn" ("patientId", condition, "painLevel", "sleepHours", "mealStatus", "symptomText", memo, "checkinDate") VALUES
  (v_pat_id, 3, 4, 7.0, 'Fair', 'Feeling tired, mild body aches', 'Short walk in the garden', current_date - 2),
  (v_pat_id, 4, 3, 7.5, 'Good', 'Better day — good appetite', 'Enjoyed lunch', current_date - 1),
  (v_pat_id, 4, 2, 8.0, 'Good', NULL, 'Walked for 20 minutes', current_date)
  ON CONFLICT DO NOTHING;

  -- Caregiver Mood
  INSERT INTO "CaregiverMood" ("userId", "moodDate", mood, stress, note) VALUES
  (v_user_id, current_date, 4, 2, 'Relieved to see Mom doing better today')
  ON CONFLICT DO NOTHING;

  -- Favorites (first 3 exercises)
  INSERT INTO "Favorite" ("patientId", "exerciseId")
  SELECT v_pat_id, id FROM "Exercise" ORDER BY id LIMIT 3
  ON CONFLICT ("patientId", "exerciseId") DO NOTHING;

  RAISE NOTICE 'Seed data inserted for user %', v_user_id;
END $$;
