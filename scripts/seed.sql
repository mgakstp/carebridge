-- scripts/seed.sql
-- Seeds realistic demo data for the most recently created user.
-- Run: npm run db:seed
-- NOTE: Exercises are seeded by schema.sql. This script handles user-linked data only.

SET search_path TO care_bridge;

DO $$
DECLARE
  v_user_id       uuid;
  v_pat_id        bigint;
  v_pat_nickname  text;
  v_start_date    date;
  v_end_date      date;
  v_date          date;
  i               int;
  v_cycle_day     int;
  
  -- Checkin variables
  v_cond          int;
  v_pain          int;
  v_sleep         numeric;
  v_meal          text;
  v_sym           text;
  v_memo          text;

  -- Exercise Log variables
  v_ex_id1        bigint;
  v_ex_id2        bigint;
  v_ex_time1      timestamptz;
  v_ex_time2      timestamptz;

  -- Packet date variables
  p_start         date;
  p_end           date;
  k               int;
BEGIN
  -- 1. Get user (Alex Kang)
  SELECT id INTO v_user_id FROM "users" WHERE name = 'Alex Kang' OR email = 'mkang@mica.or.kr' LIMIT 1;
  IF v_user_id IS NULL THEN
    INSERT INTO "users" (id, name, email, "createdAt")
    VALUES ('5b5424ce-c776-4c1d-b84a-199870263362', 'Alex Kang', 'mkang@mica.or.kr', now())
    ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_user_id;
  END IF;
  -- 2. Patient Setup (Alex Kang 유저의 환자를 동적으로 찾아 매핑)
  -- 'a'처럼 개발용 임시 닉네임이 아닌 실제 환자 레코드를 우선 조회
  SELECT id, nickname INTO v_pat_id, v_pat_nickname
  FROM "Patient"
  WHERE "userId" = v_user_id AND nickname != 'a'
  ORDER BY "updatedAt" DESC
  LIMIT 1;

  -- 만약 'a' 이외의 환자가 없다면, 'a'라도 가져옴
  IF v_pat_id IS NULL THEN
    SELECT id, nickname INTO v_pat_id, v_pat_nickname
    FROM "Patient"
    WHERE "userId" = v_user_id
    LIMIT 1;
  END IF;

  -- 그래도 없다면 기본값으로 생성
  IF v_pat_id IS NULL THEN
    v_pat_nickname := 'Mom';
    INSERT INTO "Patient" ("userId", nickname, "ageGroup", "treatmentStage", "cancerType", "updatedAt")
    VALUES (v_user_id, v_pat_nickname, '70s', 'During Chemotherapy / Radiation', 'Stomach Cancer', now())
    RETURNING id INTO v_pat_id;
  ELSE
    -- 기존 환자가 존재한다면 해당 환자의 치료 단계를 시드 조건에 맞춰 업데이트해 줌
    UPDATE "Patient"
    SET "treatmentStage" = 'During Chemotherapy / Radiation',
        "cancerType"     = 'Stomach Cancer',
        "updatedAt"      = now()
    WHERE id = v_pat_id;
  END IF;

  -- 3. Favorites Setup (4 favorites)
  INSERT INTO "Favorite" ("patientId", "exerciseId")
  SELECT v_pat_id, id FROM "Exercise"
  WHERE name IN ('Neck Stretch', 'Ankle & Foot Activation', 'Wrist & Forearm Stretch', 'Calf Raise')
  ON CONFLICT ("patientId", "exerciseId") DO NOTHING;

  -- 4. Dynamic Seeding over 30 Days (from current_date - 30 to current_date)
  v_start_date := current_date - 30;
  v_end_date := current_date;

  FOR i IN 0..30 LOOP
    v_date := v_start_date + i;
    v_cycle_day := (i + 16) % 21; -- Day 5 and Day 26 are chemotherapy days

    -- 4a. Simulate daily metrics based on chemo cycle day
    IF v_cycle_day = 0 THEN
      -- Chemotherapy Day (Day 5, Day 26)
      v_cond := 1 + (random() * 1)::int; -- 1 to 2
      v_pain := 7 + (random() * 2)::int; -- 7 to 9
      v_sleep := round((4.0 + random() * 1.5)::numeric, 1);
      v_meal := 'Poor';
      v_sym := 'Severe nausea, extreme fatigue, dry mouth, loss of appetite';
      v_memo := 'Chemotherapy day. Very weak and nauseous. Hard to keep water down.';
    
    ELSIF v_cycle_day IN (1, 2, 3) THEN
      -- Immediate Post-Chemo Recovery
      v_cond := 2 + (random() * 1)::int; -- 2 to 3
      v_pain := 5 + (random() * 2)::int; -- 5 to 7
      v_sleep := round((5.5 + random() * 1.5)::numeric, 1);
      v_meal := 'Poor';
      v_sym := 'Fatigue, persistent nausea, mouth sores starting';
      v_memo := 'Managed to eat a few spoons of thin rice porridge. Resting in bed all day.';

    ELSIF v_cycle_day IN (4, 5, 6, 7) THEN
      -- Slow Recovery Phase
      v_cond := 3 + (random() * 1)::int; -- 3 to 4
      v_pain := 3 + (random() * 2)::int; -- 3 to 5
      v_sleep := round((6.5 + random() * 1.5)::numeric, 1);
      v_meal := 'Fair';
      v_sym := 'Mild fatigue, mild indigestion';
      v_memo := 'Feeling a bit more energy. Nausea has decreased. Took a short walk in the hallway.';

    ELSE
      -- Stable Period (Day 8 to 20)
      v_cond := 4 + (random() * 1)::int; -- 4 to 5
      v_pain := 1 + (random() * 2)::int; -- 1 to 3
      v_sleep := round((7.5 + random() * 1.5)::numeric, 1);
      v_meal := 'Good';
      v_sym := NULL;
      v_memo := 'Felt almost normal. Walked in the garden for 15 minutes. Great appetite.';
    END IF;

    -- 4b. Insert CheckIn (prevent overwrite if exists)
    IF NOT EXISTS (SELECT 1 FROM "CheckIn" WHERE "patientId" = v_pat_id AND "checkinDate" = v_date) THEN
      INSERT INTO "CheckIn" ("patientId", condition, "painLevel", "sleepHours", "mealStatus", "symptomText", memo, "checkinDate", "createdAt")
      VALUES (v_pat_id, v_cond, v_pain, v_sleep, v_meal, v_sym, v_memo, v_date, (v_date + interval '9 hours')::timestamptz);
    END IF;

    -- 4c. Insert MealLogs (Breakfast, Lunch, Dinner)
    -- Breakfast
    IF NOT EXISTS (SELECT 1 FROM "MealLog" WHERE "patientId" = v_pat_id AND "mealDate" = v_date AND "mealType" = 'Breakfast') THEN
      IF v_meal = 'Poor' THEN
        INSERT INTO "MealLog" ("patientId", "mealDate", "mealType", appetite, menu, note, "aiComment")
        VALUES (v_pat_id, v_date, 'Breakfast', 'Poor', 'Warm rice water (Sungnyung)', 'Too nauseous to swallow solid food.', 'Sip water in small amounts. Nutrition drinks can prevent weight loss.');
      ELSIF v_meal = 'Fair' THEN
        INSERT INTO "MealLog" ("patientId", "mealDate", "mealType", appetite, menu, note, "aiComment")
        VALUES (v_pat_id, v_date, 'Breakfast', 'Fair', 'Oatmeal with soft banana slices', 'Ate half of it slowly.', 'Soft oatmeal is excellent. Consider adding crushed nuts for calories.');
      ELSE
        INSERT INTO "MealLog" ("patientId", "mealDate", "mealType", appetite, menu, note, "aiComment")
        VALUES (v_pat_id, v_date, 'Breakfast', 'Good', 'Soft tofu stew, steamed egg, and black rice', 'Finished the whole bowl.', 'Perfect! Eggs and tofu supply vital protein needed for cell recovery.');
      END IF;
    END IF;

    -- Lunch
    IF NOT EXISTS (SELECT 1 FROM "MealLog" WHERE "patientId" = v_pat_id AND "mealDate" = v_date AND "mealType" = 'Lunch') THEN
      IF v_meal = 'Poor' THEN
        INSERT INTO "MealLog" ("patientId", "mealDate", "mealType", appetite, menu, note, "aiComment")
        VALUES (v_pat_id, v_date, 'Lunch', 'Poor', 'Clear vegetable broth', 'Only drank liquid.', 'Liquid nourishment is crucial. Warm broth is gentle on the stomach.');
      ELSIF v_meal = 'Fair' THEN
        INSERT INTO "MealLog" ("patientId", "mealDate", "mealType", appetite, menu, note, "aiComment")
        VALUES (v_pat_id, v_date, 'Lunch', 'Fair', 'Soft egg noodles with chicken broth', 'Went down easily. Mild stomach ache.', 'Good choice. Egg whites provide protein. Chew thoroughly to aid digestion.');
      ELSE
        INSERT INTO "MealLog" ("patientId", "mealDate", "mealType", appetite, menu, note, "aiComment")
        VALUES (v_pat_id, v_date, 'Lunch', 'Good', 'Grilled fish, bean paste soup, and brown rice', 'Good appetite today.', 'Balanced meals with lean protein help maintain immune counts.');
      END IF;
    END IF;

    -- Dinner
    IF NOT EXISTS (SELECT 1 FROM "MealLog" WHERE "patientId" = v_pat_id AND "mealDate" = v_date AND "mealType" = 'Dinner') THEN
      IF v_meal = 'Poor' THEN
        INSERT INTO "MealLog" ("patientId", "mealDate", "mealType", appetite, menu, note, "aiComment")
        VALUES (v_pat_id, v_date, 'Dinner', 'Poor', 'Cold barley tea and a dry cracker', 'Nausea peak in evening.', 'Try crackers to dry the mouth. Cold foods sometimes reduce nausea.');
      ELSIF v_meal = 'Fair' THEN
        INSERT INTO "MealLog" ("patientId", "mealDate", "mealType", appetite, menu, note, "aiComment")
        VALUES (v_pat_id, v_date, 'Dinner', 'Fair', 'Sweet pumpkin porridge', 'Sweet taste helped with appetite.', 'Pumpkin is high in beta-carotene and light on the stomach. Excellent choice.');
      ELSE
        INSERT INTO "MealLog" ("patientId", "mealDate", "mealType", appetite, menu, note, "aiComment")
        VALUES (v_pat_id, v_date, 'Dinner', 'Good', 'Boiled beef slices with mushrooms and rice', 'Ate well with family.', 'Outstanding. Eating beef regularly maintains muscle and supports WBC recovery.');
      END IF;
    END IF;

    -- 4d. Insert MedLogs
    -- Daily Oral Cancer Therapy
    IF NOT EXISTS (SELECT 1 FROM "MedLog" WHERE "patientId" = v_pat_id AND "logDate" = v_date AND "medName" = 'Targeted Oral Cancer Medication') THEN
      INSERT INTO "MedLog" ("patientId", "logDate", "medName", dosage, taken, "sideEffect")
      VALUES (v_pat_id, v_date, 'Targeted Oral Cancer Medication', '1 pill', true, NULL);
    END IF;

    -- Anti-nausea med (only during chemo + 5 days)
    IF v_cycle_day IN (0, 1, 2, 3, 4, 5) THEN
      IF NOT EXISTS (SELECT 1 FROM "MedLog" WHERE "patientId" = v_pat_id AND "logDate" = v_date AND "medName" = 'Prescribed Anti-nausea Pill') THEN
        INSERT INTO "MedLog" ("patientId", "logDate", "medName", dosage, taken, "sideEffect")
        VALUES (v_pat_id, v_date, 'Prescribed Anti-nausea Pill', '1 pill', true, 'Mild dry mouth');
      END IF;
    END IF;

    -- Painkiller (taken=true only if painLevel >= 5)
    IF v_pain >= 5 THEN
      IF NOT EXISTS (SELECT 1 FROM "MedLog" WHERE "patientId" = v_pat_id AND "logDate" = v_date AND "medName" = 'Prescription Pain Reliever') THEN
        INSERT INTO "MedLog" ("patientId", "logDate", "medName", dosage, taken, "sideEffect")
        VALUES (v_pat_id, v_date, 'Prescription Pain Reliever', '1 pill', true, 'Mild drowsiness');
      END IF;
    END IF;

    -- Vitamin D & Calcium
    IF NOT EXISTS (SELECT 1 FROM "MedLog" WHERE "patientId" = v_pat_id AND "logDate" = v_date AND "medName" = 'Vitamin D & Calcium Complex') THEN
      INSERT INTO "MedLog" ("patientId", "logDate", "medName", dosage, taken, "sideEffect")
      VALUES (v_pat_id, v_date, 'Vitamin D & Calcium Complex', '1 tablet', true, NULL);
    END IF;

    -- 4e. Insert Schedules
    -- Chemotherapy (Day 0 of Cycle)
    IF v_cycle_day = 0 THEN
      IF NOT EXISTS (SELECT 1 FROM "Schedule" WHERE "patientId" = v_pat_id AND "schedDate" = v_date AND category = 'clinic') THEN
        INSERT INTO "Schedule" ("patientId", "schedDate", title, category, note, "isDone")
        VALUES (v_pat_id, v_date, 'Chemotherapy Treatment (Cycle Day 1)', 'clinic', 'Oncology ward visit at 10 AM. Drink water beforehand.', true);
      END IF;
    END IF;

    -- Blood Test (Day 7 of Cycle)
    IF v_cycle_day = 7 THEN
      IF NOT EXISTS (SELECT 1 FROM "Schedule" WHERE "patientId" = v_pat_id AND "schedDate" = v_date AND category = 'clinic') THEN
        INSERT INTO "Schedule" ("patientId", "schedDate", title, category, note, "isDone")
        VALUES (v_pat_id, v_date, 'Regular Blood Test & CBC Check', 'clinic', 'Oncology center outpatient lab. Check WBC/ANC counts.', true);
      END IF;
    END IF;

    -- Weekly Medication Organization (Every Sunday)
    IF extract(dow from v_date) = 0 THEN
      IF NOT EXISTS (SELECT 1 FROM "Schedule" WHERE "patientId" = v_pat_id AND "schedDate" = v_date AND title = 'Weekly Pillbox Refill') THEN
        INSERT INTO "Schedule" ("patientId", "schedDate", title, category, note, "isDone")
        VALUES (v_pat_id, v_date, 'Weekly Pillbox Refill', 'medication', 'Organize next week''s cancer tablets, pain relief, and vitamins.', true);
      END IF;
    END IF;

    -- Light stretching schedule in stable period
    IF v_cycle_day >= 8 AND extract(dow from v_date) IN (3, 5) THEN -- Wednesdays and Fridays
      IF NOT EXISTS (SELECT 1 FROM "Schedule" WHERE "patientId" = v_pat_id AND "schedDate" = v_date AND title = 'Scheduled Stretching Routine') THEN
        INSERT INTO "Schedule" ("patientId", "schedDate", title, category, note, "isDone")
        VALUES (v_pat_id, v_date, 'Scheduled Stretching Routine', 'exercise', 'Gentle joint mobility exercises for 15 minutes.', true);
      END IF;
    END IF;

    -- 4f. Insert CaregiverMood
    IF NOT EXISTS (SELECT 1 FROM "CaregiverMood" WHERE "userId" = v_user_id AND "moodDate" = v_date) THEN
      IF v_cycle_day = 0 THEN
        INSERT INTO "CaregiverMood" ("userId", "moodDate", mood, stress, note, problems)
        VALUES (v_user_id, v_date, 1, 5, 'Chemo day is always grueling. Watching her take the IV infusion breaks my heart. I feel so exhausted.', '["anxiety", "physical_fatigue"]'::jsonb);
      ELSIF v_cycle_day IN (1, 2, 3) THEN
        INSERT INTO "CaregiverMood" ("userId", "moodDate", mood, stress, note, problems)
        VALUES (v_user_id, v_date, 2, 4, 'She has severe nausea and couldn''t sleep. I stayed up to help her. My head feels heavy.', '["lack_of_sleep", "physical_fatigue"]'::jsonb);
      ELSIF v_cycle_day IN (4, 5, 6, 7) THEN
        INSERT INTO "CaregiverMood" ("userId", "moodDate", mood, stress, note, problems)
        VALUES (v_user_id, v_date, 3, 3, 'Her nausea is easing off, and she enjoyed some sweet pumpkin porridge. What a relief.', '[]'::jsonb);
      ELSE
        INSERT INTO "CaregiverMood" ("userId", "moodDate", mood, stress, note, problems)
        VALUES (v_user_id, v_date, 5, 1, 'Lovely sunny day. We walked in the garden together. Her steps are steadier. Very happy.', '[]'::jsonb);
      END IF;
    END IF;

    -- 4g. Insert ExerciseLogs (Only during stable periods and not on Sundays)
    IF v_cycle_day >= 8 AND extract(dow from v_date) != 0 THEN
      -- Fetch two random exercises appropriate for recovery
      SELECT id INTO v_ex_id1 FROM "Exercise" WHERE "targetStage" IN ('all', 'recovery') ORDER BY random() LIMIT 1;
      SELECT id INTO v_ex_id2 FROM "Exercise" WHERE "targetStage" IN ('all', 'recovery') AND id != v_ex_id1 ORDER BY random() LIMIT 1;

      v_ex_time1 := (v_date + interval '10 hours')::timestamptz;
      v_ex_time2 := (v_date + interval '15 hours')::timestamptz;

      IF v_ex_id1 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "ExerciseLog" WHERE "patientId" = v_pat_id AND "exerciseId" = v_ex_id1 AND date_trunc('day', "completedAt") = v_date) THEN
        INSERT INTO "ExerciseLog" ("patientId", "exerciseId", "isCompleted", "completedAt")
        VALUES (v_pat_id, v_ex_id1, true, v_ex_time1);
      END IF;

      IF v_ex_id2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "ExerciseLog" WHERE "patientId" = v_pat_id AND "exerciseId" = v_ex_id2 AND date_trunc('day', "completedAt") = v_date) THEN
        INSERT INTO "ExerciseLog" ("patientId", "exerciseId", "isCompleted", "completedAt")
        VALUES (v_pat_id, v_ex_id2, true, v_ex_time2);
      END IF;
    END IF;

  END LOOP;

  -- 5. Insert Weekly Summary Packets (4 packets over the 30 days)
  FOR k IN 1..4 LOOP
    p_start := v_start_date + (7 * (k - 1));
    p_end   := p_start + 6;

    IF NOT EXISTS (SELECT 1 FROM "Packet" WHERE "patientId" = v_pat_id AND "startDate" = p_start AND "endDate" = p_end) THEN
      INSERT INTO "Packet" ("patientId", "startDate", "endDate", "summaryJson", "createdAt")
      SELECT
        v_pat_id,
        p_start,
        p_end,
        jsonb_build_object(
          'checkinCount', coalesce(count(*), 0),
          'avgCondition', round(coalesce(avg(condition), 3.5), 1),
          'avgPain', round(coalesce(avg("painLevel"), 2.0), 1),
          'topSymptoms', jsonb_build_array('Mild Fatigue', 'Dry Mouth'),
          'aiSummary', 'Overall condition remained stable over the weekly period. Moderate pain and fatigue managed well with medication and light stretching routines.',
          'disclaimer', 'This summary is not a medical diagnosis or treatment advice. It is an organized record intended to assist in communication with healthcare providers.'
        ),
        (p_end + interval '22 hours')::timestamptz
      FROM "CheckIn"
      WHERE "patientId" = v_pat_id AND "checkinDate" BETWEEN p_start AND p_end
      GROUP BY "patientId";
    END IF;
  END LOOP;


  RAISE NOTICE 'Done seeding 30 days of dynamic data for user %', v_user_id;
END $$;
