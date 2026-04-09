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

  -- Exercises (20): 10 Stretch + 10 Strength
  INSERT INTO "Exercise" (name, description, category, "durationMin", difficulty) VALUES
    ('Neck Stretch', 'Tilt head toward shoulder and hold 30 seconds. Add chin tucks (10 reps) and slow side-to-side neck rotation. 3 sets each direction.', 'stretch', 8, 'medium'),
    ('Ankle & Foot Activation', 'Rotate each ankle 15 times each direction. Follow with point-and-flex 15 reps and toe raises 15 reps. 2 sets each foot.', 'stretch', 6, 'easy'),
    ('Wrist & Forearm Stretch', 'Extend arm palm-down, pull fingers back 30 seconds. Flip palm-up and hold 30 seconds. Add wrist circles 15 times each direction. 2 sets each arm.', 'stretch', 8, 'medium'),
    ('Shoulder Mobility Flow', 'Large slow shoulder rolls — 15 forward, 15 backward. Add shoulder blade squeezes (5 seconds each, 10 reps). Finish with cross-body arm pull held 20 seconds each side. 2 sets.', 'stretch', 8, 'medium'),
    ('Hamstring & Calf Stretch', 'Sit at chair edge, extend one leg with foot flexed. Hinge from hips and hold 30 seconds. Add 10 active pumps (flex/point). 3 sets each leg.', 'stretch', 12, 'medium'),
    ('Deep Side Bend', 'Stand tall, raise one arm overhead and bend deeply to the side. Hold 25 seconds, breathing into the stretch. Add a slight torso rotation at the deepest point. 3 sets each side.', 'stretch', 8, 'medium'),
    ('Chest & Back Opener', 'Clasp hands behind back, squeeze shoulder blades and lift arms for 30 seconds. Open arms to T-position and hold 10 seconds. 3 full sets.', 'stretch', 8, 'medium'),
    ('Cat-Cow Flow', 'On hands and knees, flow through full cat (round spine, tuck chin and pelvis) and cow (arch spine, lift head and tailbone) holding each for 3 seconds. 20 full cycles. Finish with 5 thread-the-needle rotations each side.', 'stretch', 10, 'medium'),
    ('Seated Spinal Twist', 'Sit upright, place right hand on left knee, rotate torso left and look over your shoulder. Hold 30 seconds, breathing deeply to deepen the twist. 3 reps each side.', 'stretch', 8, 'medium'),
    ('Standing Hip Flexor Stretch', 'Hold a chair for support, bend one knee and hold ankle behind you. Tilt pelvis forward to deepen the quad and hip flexor stretch. Hold 30 seconds. 3 sets each leg.', 'stretch', 10, 'medium'),
    ('Calf Raise', 'Stand behind a chair, lift your heels and hold. Repeat 15 times.', 'strength', 8, 'easy'),
    ('Wall Push-up', 'Face a wall, hands on wall at shoulder height. Push back.', 'strength', 10, 'medium'),
    ('Seated Leg Extension', 'Sit straight, lift one leg to horizontal and hold.', 'strength', 10, 'easy'),
    ('Knee Lifts', 'March in place, lifting knees high. 20 repetitions total.', 'strength', 10, 'medium'),
    ('Bicep Curl', 'Use a water bottle or light weight. 12 repetitions each arm.', 'strength', 8, 'medium'),
    ('Glute Bridge', 'Lie on back, knees bent. Lift hips towards ceiling.', 'strength', 10, 'medium'),
    ('Shoulder Press', 'Sit straight, press light weights overhead. 10 repetitions.', 'strength', 8, 'easy'),
    ('Lateral Arm Raise', 'Stand with light weights at sides, raise arms to shoulder height. 10 reps.', 'strength', 8, 'easy'),
    ('Seated Back Row', 'Sit on chair, lean forward slightly, pull elbows back with light weights. 12 reps.', 'strength', 10, 'easy'),
    ('Squat to Chair', 'Stand in front of a chair, slowly sit down and stand up. 10 repetitions.', 'strength', 10, 'easy')
  ON CONFLICT DO NOTHING;

  -- Update existing stretch exercises to new higher-intensity descriptions
  UPDATE "Exercise" SET description = 'Tilt head toward shoulder and hold 30 seconds. Add chin tucks (10 reps) and slow side-to-side neck rotation. 3 sets each direction.', "durationMin" = 8, difficulty = 'medium' WHERE name = 'Neck Stretch';
  UPDATE "Exercise" SET name = 'Ankle & Foot Activation', description = 'Rotate each ankle 15 times each direction. Follow with point-and-flex 15 reps and toe raises 15 reps. 2 sets each foot.', "durationMin" = 6, difficulty = 'easy' WHERE name = 'Ankle Rotation';
  UPDATE "Exercise" SET name = 'Wrist & Forearm Stretch', description = 'Extend arm palm-down, pull fingers back 30 seconds. Flip palm-up and hold 30 seconds. Add wrist circles 15 times each direction. 2 sets each arm.', "durationMin" = 8, difficulty = 'medium' WHERE name = 'Wrist Stretch';
  UPDATE "Exercise" SET name = 'Shoulder Mobility Flow', description = 'Large slow shoulder rolls — 15 forward, 15 backward. Add shoulder blade squeezes (5 seconds each, 10 reps). Finish with cross-body arm pull held 20 seconds each side. 2 sets.', "durationMin" = 8, difficulty = 'medium' WHERE name = 'Shoulder Rolls';
  UPDATE "Exercise" SET name = 'Hamstring & Calf Stretch', description = 'Sit at chair edge, extend one leg with foot flexed. Hinge from hips and hold 30 seconds. Add 10 active pumps (flex/point). 3 sets each leg.', "durationMin" = 12, difficulty = 'medium' WHERE name = 'Hamstring Stretch';
  UPDATE "Exercise" SET name = 'Deep Side Bend', description = 'Stand tall, raise one arm overhead and bend deeply to the side. Hold 25 seconds, breathing into the stretch. Add a slight torso rotation at the deepest point. 3 sets each side.', "durationMin" = 8, difficulty = 'medium' WHERE name = 'Side Bend';
  UPDATE "Exercise" SET name = 'Chest & Back Opener', description = 'Clasp hands behind back, squeeze shoulder blades and lift arms for 30 seconds. Open arms to T-position and hold 10 seconds. 3 full sets.', "durationMin" = 8, difficulty = 'medium' WHERE name = 'Chest Opener';
  UPDATE "Exercise" SET name = 'Cat-Cow Flow', description = 'On hands and knees, flow through full cat (round spine, tuck chin and pelvis) and cow (arch spine, lift head and tailbone) holding each for 3 seconds. 20 full cycles. Finish with 5 thread-the-needle rotations each side.', "durationMin" = 10, difficulty = 'medium' WHERE name IN ('Cat-Cow Stretch', 'Cat-Cow Flow');
  -- Remove exercises replaced by new structure
  DELETE FROM "Exercise" WHERE name IN ('Seated Row', 'Chest Press');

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
