-- NextAuth
create table if not exists "users" (
  id uuid primary key default gen_random_uuid(),
  name text,
  email text unique,
  "emailVerified" timestamptz,
  image text,
  "createdAt" timestamptz default now()
);

-- 기존 테이블에 컬럼이 없을 경우를 대비해 추가
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "createdAt" timestamptz DEFAULT now();

create table if not exists "Account" (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null references "users"(id) on delete cascade,
  type text not null,
  provider text not null,
  "providerAccountId" text not null,
  refresh_token text,
  access_token text,
  expires_at bigint,
  token_type text,
  scope text,
  id_token text,
  session_state text,
  unique(provider, "providerAccountId")
);

-- 환자 프로필
create table if not exists "Patient" (
  id bigint primary key generated always as identity,
  "userId" uuid not null references "users"(id) on delete cascade,
  nickname text not null,
  "ageGroup" text,
  "treatmentStage" text,
  "cancerType" text,
  "canStrength" boolean not null default true,
  "updatedAt" timestamptz not null default now(),
  unique("userId", nickname)
);

-- 기존 Patient 테이블에 cancerType 컬럼 추가
ALTER TABLE "Patient" ADD COLUMN IF NOT EXISTS "cancerType" text;

-- 기존 테이블 유니크 제약 조건 추가 (중복이 있을 수 있으므로 수동 처리가 필요할 수 있음)
DO $$ 
BEGIN 
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Patient_userId_nickname_key') THEN
    -- 중복 데이터가 있다면 임시로 하나만 남기고 삭제
    DELETE FROM "Patient" a USING "Patient" b 
    WHERE a.id > b.id AND a."userId" = b."userId" AND a.nickname = b.nickname;
    
    ALTER TABLE "Patient" ADD CONSTRAINT "Patient_userId_nickname_key" UNIQUE ("userId", nickname);
  END IF;
END $$;

-- 일일 체크인
create table if not exists "CheckIn" (
  id bigint primary key generated always as identity,
  "patientId" bigint not null references "Patient"(id) on delete cascade,
  condition int not null,
  "painLevel" int not null,
  "sleepHours" numeric,
  "mealStatus" text,
  symptoms text[] not null default '{}',
  "symptomText" text,
  memo text,
  "checkinDate" date not null,
  "createdAt" timestamptz not null default now()
);

-- 기존 CheckIn 테이블에 symptomText 컬럼 추가
ALTER TABLE "CheckIn" ADD COLUMN IF NOT EXISTS "symptomText" text;

-- 운동
create table if not exists "Exercise" (
  id bigint primary key generated always as identity,
  name text not null,
  description text not null,
  category text not null,
  "targetSymptoms" text[] not null default '{}',
  "durationMin" int not null default 5,
  difficulty text not null default 'easy',
  "videoUrl" text
);
ALTER TABLE "Exercise" ADD COLUMN IF NOT EXISTS "videoUrl" text;

-- 운동 완료 로그
create table if not exists "ExerciseLog" (
  id bigint primary key generated always as identity,
  "patientId" bigint not null references "Patient"(id) on delete cascade,
  "exerciseId" bigint not null references "Exercise"(id) on delete cascade,
  "isCompleted" boolean not null default true,
  "completedAt" timestamptz not null default now()
);

-- 즐겨찾기
create table if not exists "Favorite" (
  id bigint primary key generated always as identity,
  "patientId" bigint not null references "Patient"(id) on delete cascade,
  "exerciseId" bigint not null references "Exercise"(id) on delete cascade,
  unique("patientId", "exerciseId")
);

-- AI 진료 패킷
create table if not exists "Packet" (
  id bigint primary key generated always as identity,
  "patientId" bigint not null references "Patient"(id) on delete cascade,
  "startDate" date not null,
  "endDate" date not null,
  "summaryJson" jsonb not null,
  "createdAt" timestamptz not null default now()
);

-- 진료 일정
create table if not exists "Schedule" (
  id bigint primary key generated always as identity,
  "patientId" bigint not null references "Patient"(id) on delete cascade,
  "schedDate" date not null,
  title text not null,
  category text not null default 'other',
  note text,
  "isDone" boolean not null default false,
  "createdAt" timestamptz not null default now()
);

-- 투약 기록
create table if not exists "MedLog" (
  id bigint primary key generated always as identity,
  "patientId" bigint not null references "Patient"(id) on delete cascade,
  "logDate" date not null,
  "medName" text not null,
  dosage text,
  taken boolean not null default true,
  "sideEffect" text,
  "createdAt" timestamptz not null default now()
);

-- 식사 기록
create table if not exists "MealLog" (
  id bigint primary key generated always as identity,
  "patientId" bigint not null references "Patient"(id) on delete cascade,
  "mealDate" date not null,
  "mealType" text not null,
  appetite text not null,
  menu text,
  "aiComment" text,
  note text,
  "createdAt" timestamptz not null default now()
);

-- 기존 MealLog 테이블에 menu, aiComment 컬럼 추가
ALTER TABLE "MealLog" ADD COLUMN IF NOT EXISTS menu text;
ALTER TABLE "MealLog" ADD COLUMN IF NOT EXISTS "aiComment" text;

-- 보호자 감정 기록
create table if not exists "CaregiverMood" (
  id bigint primary key generated always as identity,
  "userId" uuid not null references "users"(id) on delete cascade,
  "moodDate" date not null,
  mood int not null,
  stress int not null,
  note text,
  "createdAt" timestamptz not null default now()
);

-- 증상 목록
create table if not exists "Symptom" (
  id bigint primary key generated always as identity,
  "patientId" bigint not null references "Patient"(id) on delete cascade,
  name text not null,
  "createdAt" timestamptz not null default now()
);

-- ============================================================
-- March 2026 Dummy Data (1 User / 1 Patient)
-- Test login:  demo@carebridge.app  (Google OAuth mock)
-- User UUID:   c8f3e921-4d7a-4b82-9f1e-a3d2c5b6e809
-- ============================================================

DO $$
DECLARE
  v_user_id  uuid;
  v_pat_id   bigint;
BEGIN
  -- ── 최근 사용자 자동 탐지 ──────────────────────────────────
  SELECT id INTO v_user_id FROM "users" ORDER BY "createdAt" DESC LIMIT 1;

  -- 사용자가 있을 때만 더미 데이터 삽입 진행
  IF v_user_id IS NOT NULL THEN

  -- ── Account (NextAuth Google OAuth) ─────────────────────
  INSERT INTO "Account" (
    "userId", type, provider, "providerAccountId",
    access_token, token_type, scope
  ) VALUES (
    v_user_id,
    'oauth',
    'google',
    '117482039482716354002',
    'ya29.a0AfB_byC_demo_access_token_carebridge',
    'Bearer',
    'openid email profile'
  )
  ON CONFLICT (provider, "providerAccountId") DO NOTHING;

  -- ── Patient ──────────────────────────────────────────────
  -- 중복 방지를 위해 기존 환자 확인
  v_pat_id := (SELECT id FROM "Patient" WHERE "userId" = v_user_id AND nickname = 'Mom' LIMIT 1);
  
  IF v_pat_id IS NULL THEN
    INSERT INTO "Patient" ("userId", nickname, "ageGroup", "treatmentStage", "canStrength", "createdAt", "updatedAt")
    VALUES (v_user_id, 'Mom', '70s', 'Chemotherapy (Cycle 3–4)', true, '2026-03-01 00:00:00+00', '2026-03-01 00:00:00+00')
    RETURNING id INTO v_pat_id;
  END IF;

  -- ── Symptoms ─────────────────────────────────────────────
  INSERT INTO "Symptom" ("patientId", name, "createdAt") VALUES
  (v_pat_id, 'Fatigue',        '2026-03-01 00:00:00+00'),
  (v_pat_id, 'Nausea',         '2026-03-01 00:00:00+00'),
  (v_pat_id, 'Pain',           '2026-03-01 00:00:00+00'),
  (v_pat_id, 'Dizziness',      '2026-03-01 00:00:00+00'),
  (v_pat_id, 'Appetite loss',  '2026-03-01 00:00:00+00'),
  (v_pat_id, 'Insomnia',       '2026-03-01 00:00:00+00'),
  (v_pat_id, 'Mouth sores',    '2026-03-01 00:00:00+00');

  -- ── CheckIns ─────────────────────────────────────────────
  -- condition 1-5 (higher = better), painLevel 0-10 (higher = worse)
  -- Chemo days: Mar 6, Mar 26  |  Post-chemo dip: Mar 7-9, Mar 27-29
  INSERT INTO "CheckIn"
    ("patientId", condition, "painLevel", "sleepHours", "mealStatus", symptoms, memo, "checkinDate", "createdAt")
  VALUES
  (v_pat_id,3,4,7.0,'Fair',  ARRAY['Fatigue'],                              'Feeling a bit tired today, took a short walk in the garden',               '2026-03-01','2026-03-01 09:15:00+00'),
  (v_pat_id,4,3,7.5,'Good',  ARRAY['Fatigue'],                              'Better day — good appetite at lunch',                                       '2026-03-02','2026-03-02 08:45:00+00'),
  (v_pat_id,4,2,8.0,'Good',  '{}'::text[],                                  'Great day! Walked 20 minutes outside',                                      '2026-03-03','2026-03-03 09:00:00+00'),
  (v_pat_id,3,4,6.5,'Fair',  ARRAY['Fatigue','Pain'],                       'Some back pain in the evening',                                             '2026-03-04','2026-03-04 09:30:00+00'),
  (v_pat_id,3,5,6.0,'Fair',  ARRAY['Fatigue','Nausea'],                     'Feeling anxious about chemo tomorrow',                                      '2026-03-05','2026-03-05 09:00:00+00'),
  -- Chemo session 3
  (v_pat_id,2,7,5.0,'Poor',  ARRAY['Nausea','Fatigue','Pain'],              'Chemo session 3 today. Very nauseous in the afternoon',                     '2026-03-06','2026-03-06 20:00:00+00'),
  (v_pat_id,2,7,4.5,'Poor',  ARRAY['Nausea','Fatigue','Appetite loss'],     'Very hard day. Could barely eat anything',                                  '2026-03-07','2026-03-07 10:00:00+00'),
  (v_pat_id,2,6,5.0,'Poor',  ARRAY['Nausea','Fatigue','Dizziness'],         'Side effects still strong. Called nurse line',                              '2026-03-08','2026-03-08 10:30:00+00'),
  (v_pat_id,3,5,5.5,'Poor',  ARRAY['Fatigue','Appetite loss'],              'Slowly improving. Managed some soup',                                       '2026-03-09','2026-03-09 09:45:00+00'),
  (v_pat_id,3,4,6.0,'Fair',  ARRAY['Fatigue','Nausea'],                     'Better than yesterday. Short walk inside',                                  '2026-03-10','2026-03-10 09:15:00+00'),
  (v_pat_id,4,3,7.0,'Fair',  ARRAY['Fatigue'],                              'Feeling more like herself',                                                 '2026-03-11','2026-03-11 08:30:00+00'),
  (v_pat_id,4,2,8.0,'Good',  '{}'::text[],                                  'Good day! Enjoyed a full meal. Watched TV together in the evening',         '2026-03-12','2026-03-12 09:00:00+00'),
  (v_pat_id,5,2,8.5,'Good',  '{}'::text[],                                  'Best day this week — even helped with light cooking',                       '2026-03-13','2026-03-13 08:45:00+00'),
  (v_pat_id,4,3,7.5,'Good',  ARRAY['Fatigue'],                              'Slightly tired after the good days but still positive',                     '2026-03-14','2026-03-14 09:00:00+00'),
  (v_pat_id,4,3,7.0,'Fair',  ARRAY['Fatigue'],                              'Hospital follow-up. Doctor said counts look stable',                        '2026-03-15','2026-03-15 09:30:00+00'),
  (v_pat_id,4,2,8.0,'Good',  '{}'::text[],                                  'Quiet Sunday at home. Watched a movie together',                            '2026-03-16','2026-03-16 09:00:00+00'),
  (v_pat_id,4,2,8.0,'Good',  '{}'::text[],                                  'Enjoyed a video call with relatives',                                       '2026-03-17','2026-03-17 09:15:00+00'),
  (v_pat_id,3,4,7.0,'Fair',  ARRAY['Fatigue','Pain'],                       'Mild joint pain appeared',                                                  '2026-03-18','2026-03-18 09:00:00+00'),
  (v_pat_id,3,4,6.5,'Fair',  ARRAY['Fatigue','Insomnia'],                   'Had trouble sleeping last night',                                           '2026-03-19','2026-03-19 10:00:00+00'),
  (v_pat_id,4,3,7.5,'Good',  ARRAY['Fatigue'],                              'Slept better. Felt refreshed',                                              '2026-03-20','2026-03-20 08:30:00+00'),
  (v_pat_id,4,2,8.0,'Good',  '{}'::text[],                                  'Short walk in the garden. Good energy',                                     '2026-03-21','2026-03-21 09:00:00+00'),
  (v_pat_id,4,3,7.0,'Fair',  ARRAY['Fatigue'],                              'Mild fatigue in the afternoon',                                             '2026-03-22','2026-03-22 09:15:00+00'),
  (v_pat_id,3,3,7.0,'Fair',  ARRAY['Fatigue'],                              'A bit tired after the busy weekend',                                        '2026-03-23','2026-03-23 09:00:00+00'),
  (v_pat_id,3,4,7.0,'Fair',  ARRAY['Fatigue','Nausea'],                     'Mild nausea — nervous about upcoming chemo',                               '2026-03-24','2026-03-24 09:00:00+00'),
  (v_pat_id,3,5,6.5,'Fair',  ARRAY['Fatigue','Pain'],                       'Preparing for chemo session',                                               '2026-03-25','2026-03-25 09:30:00+00'),
  -- Chemo session 4
  (v_pat_id,2,8,4.0,'Poor',  ARRAY['Nausea','Fatigue','Pain','Dizziness'],  'Chemotherapy session 4. Anti-nausea meds administered',                    '2026-03-26','2026-03-26 21:00:00+00'),
  (v_pat_id,2,7,4.5,'Poor',  ARRAY['Nausea','Fatigue','Appetite loss','Dizziness'],'Rough night. Very weak today',                                       '2026-03-27','2026-03-27 11:00:00+00'),
  (v_pat_id,2,6,5.0,'Poor',  ARRAY['Nausea','Fatigue','Mouth sores'],       'Mouth sores appeared. Contacted nurse line',                               '2026-03-28','2026-03-28 10:00:00+00'),
  (v_pat_id,3,5,5.5,'Poor',  ARRAY['Fatigue','Appetite loss'],              'Slightly better. Managed some porridge',                                    '2026-03-29','2026-03-29 10:30:00+00'),
  (v_pat_id,3,4,6.0,'Fair',  ARRAY['Fatigue'],                              'Improving slowly. Hoping for a better April',                               '2026-03-30','2026-03-30 09:15:00+00'),
  (v_pat_id,3,4,6.5,'Fair',  ARRAY['Fatigue','Nausea'],                     'End of March. Grateful for the family''s support',                         '2026-03-31','2026-03-31 09:00:00+00');


  -- ── Caregiver Moods ──────────────────────────────────────
  INSERT INTO "CaregiverMood" ("userId", "moodDate", mood, stress, note, "createdAt") VALUES
  (v_user_id,'2026-03-01',3,3,'Getting through the day okay',                                   '2026-03-01 22:00:00+00'),
  (v_user_id,'2026-03-02',4,2,'Mom had a good day — feeling relieved',                          '2026-03-02 22:00:00+00'),
  (v_user_id,'2026-03-03',4,2,'We went outside together briefly',                               '2026-03-03 22:00:00+00'),
  (v_user_id,'2026-03-04',3,3,NULL,                                                             '2026-03-04 22:00:00+00'),
  (v_user_id,'2026-03-05',2,4,'Anxious about tomorrow''s chemo',                                '2026-03-05 22:00:00+00'),
  (v_user_id,'2026-03-06',2,5,'Chemo day was exhausting. Stayed by her side all day',           '2026-03-06 22:00:00+00'),
  (v_user_id,'2026-03-07',1,5,'Very hard seeing her suffer. Barely slept myself',               '2026-03-07 22:00:00+00'),
  (v_user_id,'2026-03-08',2,5,'Another tough day. Called the nurse line twice',                 '2026-03-08 22:00:00+00'),
  (v_user_id,'2026-03-09',2,4,'She seems a tiny bit better. Holding on',                        '2026-03-09 22:00:00+00'),
  (v_user_id,'2026-03-10',3,3,'Starting to recover. A bit more hopeful',                        '2026-03-10 22:00:00+00'),
  (v_user_id,'2026-03-12',4,2,'Good day for both of us',                                        '2026-03-12 22:00:00+00'),
  (v_user_id,'2026-03-13',5,1,'Best day in a while. She even laughed today',                    '2026-03-13 22:00:00+00'),
  (v_user_id,'2026-03-15',3,3,'Hospital visit wore me out',                                     '2026-03-15 22:00:00+00'),
  (v_user_id,'2026-03-17',4,2,NULL,                                                             '2026-03-17 22:00:00+00'),
  (v_user_id,'2026-03-19',3,3,'Tired but managing',                                             '2026-03-19 22:00:00+00'),
  (v_user_id,'2026-03-21',4,2,'Nice walk together in the garden',                               '2026-03-21 22:00:00+00'),
  (v_user_id,'2026-03-24',3,3,'Chemo week approaching again',                                   '2026-03-24 22:00:00+00'),
  (v_user_id,'2026-03-26',1,5,'Second chemo this month. Even harder watching the second time',  '2026-03-26 22:00:00+00'),
  (v_user_id,'2026-03-28',2,5,'Mouth sores added to the worry. Feel helpless sometimes',        '2026-03-28 22:00:00+00'),
  (v_user_id,'2026-03-30',3,3,'Slowly getting better again. Just breathe',                      '2026-03-30 22:00:00+00');

  -- ── Schedules ────────────────────────────────────────────
  INSERT INTO "Schedule" ("patientId", "schedDate", title, category, note, "isDone", "createdAt") VALUES
  (v_pat_id,'2026-03-06','Chemotherapy Session 3',      'hospital','Bring anti-nausea meds, arrive by 9am',           true, '2026-03-01 10:00:00+00'),
  (v_pat_id,'2026-03-15','Blood Test (CBC + Metabolic)','test',    'Fasting required from midnight',                  true, '2026-03-01 10:00:00+00'),
  (v_pat_id,'2026-03-15','Oncologist Consultation',     'hospital','Review chemo-3 blood results',                    true, '2026-03-01 10:00:00+00'),
  (v_pat_id,'2026-03-26','Chemotherapy Session 4',      'hospital','Cycle 4 — bring insurance card & side-effect log',true, '2026-03-10 10:00:00+00'),
  (v_pat_id,'2026-04-10','Follow-up Blood Test',        'test',    'Post-chemo 4 blood work',                         false,'2026-03-26 10:00:00+00'),
  (v_pat_id,'2026-04-10','Oncologist Consultation',     'hospital','Review cycle 4 results and plan cycle 5',         false,'2026-03-26 10:00:00+00');

  -- ── Medication Logs ──────────────────────────────────────
  INSERT INTO "MedLog" ("patientId", "logDate", "medName", dosage, taken, "sideEffect", "createdAt") VALUES
  (v_pat_id,'2026-03-01','Multivitamin', '1 tablet daily',  true, NULL,               '2026-03-01 08:00:00+00'),
  (v_pat_id,'2026-03-05','Multivitamin', '1 tablet daily',  true, NULL,               '2026-03-05 08:00:00+00'),
  (v_pat_id,'2026-03-10','Multivitamin', '1 tablet daily',  true, NULL,               '2026-03-10 08:00:00+00'),
  (v_pat_id,'2026-03-15','Multivitamin', '1 tablet daily',  true, NULL,               '2026-03-15 08:00:00+00'),
  (v_pat_id,'2026-03-20','Multivitamin', '1 tablet daily',  true, NULL,               '2026-03-20 08:00:00+00'),
  (v_pat_id,'2026-03-25','Multivitamin', '1 tablet daily',  true, NULL,               '2026-03-25 08:00:00+00'),
  (v_pat_id,'2026-03-06','Ondansetron',  '8mg twice daily', true, 'Mild constipation','2026-03-06 09:00:00+00'),
  (v_pat_id,'2026-03-07','Ondansetron',  '8mg twice daily', true, NULL,               '2026-03-07 09:00:00+00'),
  (v_pat_id,'2026-03-08','Ondansetron',  '8mg twice daily', true, NULL,               '2026-03-08 09:00:00+00'),
  (v_pat_id,'2026-03-09','Ondansetron',  '8mg',             true, NULL,               '2026-03-09 09:00:00+00'),
  (v_pat_id,'2026-03-06','Acetaminophen','500mg as needed',  true, NULL,               '2026-03-06 14:00:00+00'),
  (v_pat_id,'2026-03-07','Acetaminophen','500mg',            true, NULL,               '2026-03-07 14:00:00+00'),
  (v_pat_id,'2026-03-08','Acetaminophen','500mg',            true, NULL,               '2026-03-08 14:00:00+00'),
  (v_pat_id,'2026-03-26','Ondansetron',  '8mg twice daily', true, 'Headache',         '2026-03-26 09:00:00+00'),
  (v_pat_id,'2026-03-27','Ondansetron',  '8mg twice daily', true, NULL,               '2026-03-27 09:00:00+00'),
  (v_pat_id,'2026-03-28','Ondansetron',  '8mg',             true, NULL,               '2026-03-28 09:00:00+00'),
  (v_pat_id,'2026-03-26','Acetaminophen','500mg as needed',  true, NULL,               '2026-03-26 15:00:00+00'),
  (v_pat_id,'2026-03-27','Acetaminophen','500mg',            true, NULL,               '2026-03-27 15:00:00+00');

  -- ── Meal Logs ────────────────────────────────────────────
  INSERT INTO "MealLog" ("patientId", "mealDate", "mealType", appetite, note, "createdAt") VALUES
  (v_pat_id,'2026-03-02','breakfast','4','Toast and eggs',                  '2026-03-02 08:00:00+00'),
  (v_pat_id,'2026-03-02','lunch',    '4','Soup and rice',                   '2026-03-02 12:30:00+00'),
  (v_pat_id,'2026-03-03','breakfast','4','Porridge with fruit',             '2026-03-03 08:00:00+00'),
  (v_pat_id,'2026-03-03','lunch',    '5','Enjoyed a full meal',             '2026-03-03 12:00:00+00'),
  (v_pat_id,'2026-03-03','dinner',   '4','Light noodle soup',               '2026-03-03 18:30:00+00'),
  (v_pat_id,'2026-03-07','breakfast','1','Only a few sips of broth',        '2026-03-07 09:00:00+00'),
  (v_pat_id,'2026-03-07','lunch',    '1','Could not eat',                   '2026-03-07 13:00:00+00'),
  (v_pat_id,'2026-03-08','breakfast','2','A few crackers',                  '2026-03-08 09:00:00+00'),
  (v_pat_id,'2026-03-12','breakfast','4',NULL,                              '2026-03-12 08:00:00+00'),
  (v_pat_id,'2026-03-12','lunch',    '5','First full lunch in weeks!',      '2026-03-12 12:00:00+00'),
  (v_pat_id,'2026-03-12','dinner',   '4','Ate well at dinner too',          '2026-03-12 18:00:00+00'),
  (v_pat_id,'2026-03-13','breakfast','5',NULL,                              '2026-03-13 08:00:00+00'),
  (v_pat_id,'2026-03-13','lunch',    '5','She ate everything on the plate', '2026-03-13 12:30:00+00'),
  (v_pat_id,'2026-03-15','breakfast','3',NULL,                              '2026-03-15 08:00:00+00'),
  (v_pat_id,'2026-03-15','lunch',    '3','Hospital cafeteria',              '2026-03-15 12:30:00+00'),
  (v_pat_id,'2026-03-20','breakfast','4',NULL,                              '2026-03-20 08:00:00+00'),
  (v_pat_id,'2026-03-20','lunch',    '4',NULL,                              '2026-03-20 12:00:00+00'),
  (v_pat_id,'2026-03-20','dinner',   '3','Light dinner',                    '2026-03-20 18:30:00+00'),
  (v_pat_id,'2026-03-21','breakfast','4',NULL,                              '2026-03-21 08:00:00+00'),
  (v_pat_id,'2026-03-21','lunch',    '4',NULL,                              '2026-03-21 12:00:00+00'),
  (v_pat_id,'2026-03-27','breakfast','1','Barely anything, strong nausea',  '2026-03-27 09:30:00+00'),
  (v_pat_id,'2026-03-27','lunch',    '1','Could not eat',                   '2026-03-27 13:00:00+00'),
  (v_pat_id,'2026-03-28','breakfast','2','Small amount of porridge',        '2026-03-28 09:00:00+00');

  -- ── Favorites ────────────────────────────────────────────
  INSERT INTO "Favorite" ("patientId","exerciseId")
  SELECT v_pat_id, id FROM "Exercise" ORDER BY id LIMIT 3
  ON CONFLICT ("patientId","exerciseId") DO NOTHING;

  -- ── Exercise Logs ────────────────────────────────────────
  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt")
  SELECT v_pat_id,id,true,'2026-03-02 11:00:00+00' FROM "Exercise" ORDER BY id LIMIT 1;

  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt")
  SELECT v_pat_id,id,true,'2026-03-03 10:30:00+00' FROM "Exercise" ORDER BY id OFFSET 1 LIMIT 1;

  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt")
  SELECT v_pat_id,id,true,'2026-03-11 10:00:00+00' FROM "Exercise" ORDER BY id LIMIT 1;

  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt")
  SELECT v_pat_id,id,true,'2026-03-12 10:30:00+00' FROM "Exercise" ORDER BY id OFFSET 2 LIMIT 1;

  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt")
  SELECT v_pat_id,id,true,'2026-03-13 10:00:00+00' FROM "Exercise" ORDER BY id OFFSET 1 LIMIT 1;

  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt")
  SELECT v_pat_id,id,true,'2026-03-17 10:00:00+00' FROM "Exercise" ORDER BY id LIMIT 1;

  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt")
  SELECT v_pat_id,id,true,'2026-03-20 10:00:00+00' FROM "Exercise" ORDER BY id OFFSET 2 LIMIT 1;

  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt")
  SELECT v_pat_id,id,true,'2026-03-21 10:30:00+00' FROM "Exercise" ORDER BY id OFFSET 1 LIMIT 1;

  INSERT INTO "ExerciseLog" ("patientId","exerciseId","isCompleted","completedAt")
  SELECT v_pat_id,id,true,'2026-03-22 10:00:00+00' FROM "Exercise" ORDER BY id LIMIT 1;

  -- ── Visit Summary Packets ────────────────────────────────
  INSERT INTO "Packet" ("patientId","startDate","endDate","summaryJson","createdAt") VALUES
  (
    v_pat_id,'2026-03-01','2026-03-15',
    '{
      "checkinCount": 15,
      "avgCondition": 3.1,
      "avgPain": 4.5,
      "topSymptoms": ["Fatigue","Nausea","Pain","Appetite loss"],
      "aiSummary": "Over the 15-day observation period (March 1–15), the patient''s overall condition averaged 3.1/5. A marked decline was recorded March 6–9 following chemotherapy session 3, with condition dropping to 2/5 and peak pain at 7/10. Recovery followed a gradual upward trend through March 10–13, reaching 5/5 on March 13. Fatigue was the most consistently reported symptom (12 of 15 days), followed by nausea (6 days), pain (4 days), and appetite loss (3 days). Average sleep was approximately 6.5 hours per night.",
      "disclaimer": "This summary is based solely on logged caregiver observations and is intended to assist in preparing for healthcare provider consultations. It does not constitute a medical diagnosis or treatment recommendation."
    }'::jsonb,
    '2026-03-15 14:00:00+00'
  ),
  (
    v_pat_id,'2026-03-16','2026-03-31',
    '{
      "checkinCount": 14,
      "avgCondition": 2.9,
      "avgPain": 4.8,
      "topSymptoms": ["Fatigue","Nausea","Pain","Appetite loss","Dizziness","Mouth sores"],
      "aiSummary": "During March 16–31, the patient''s condition averaged 2.9/5 with a significant decline following chemotherapy session 4 on March 26. Condition dropped to 2/5 on March 26–28, with peak pain at 8/10 — the highest recorded this month. Fatigue was present on all 14 days; nausea on 6 days; dizziness and appetite loss on 4 days each. Mouth sores appeared for the first time on March 28, indicating cumulative mucosal toxicity. A stable window was observed March 16–25 (avg condition 3.6/5) before the chemo-4 dip.",
      "disclaimer": "This summary is based solely on logged caregiver observations and is intended to assist in preparing for healthcare provider consultations. It does not constitute a medical diagnosis or treatment recommendation."
    }'::jsonb,
    '2026-03-31 14:00:00+00'
  );

  -- ── Default Exercises ────────────────────────────────────
  INSERT INTO "Exercise" (name, description, category, "targetSymptoms", "durationMin", difficulty, "videoUrl")
  VALUES
    ('Neck Stretch', 'Gently tilt your head towards your shoulder. Hold for 15 seconds.', 'stretch', ARRAY['Fatigue', 'Pain'], 5, 'easy', 'https://v.ftscrt.com/video/9/2/2/9222622.mp4'),
    ('Ankle Rotation', 'Rotate your ankles in a circular motion. 10 times each side.', 'stretch', ARRAY['Fatigue', 'Dizziness'], 3, 'easy', 'https://v.ftscrt.com/video/9/2/2/9222625.mp4'),
    ('Seated Row', 'Sit straight, pull your arms back as if rowing. Repeat 12 times.', 'strength', ARRAY['Fatigue'], 10, 'medium', 'https://v.ftscrt.com/video/9/2/2/9222628.mp4'),
    ('Calf Raise', 'Stand behind a chair, lift your heels and hold. Repeat 15 times.', 'strength', ARRAY['Pain'], 8, 'easy', 'https://v.ftscrt.com/video/9/2/2/9222631.mp4'),
    ('Wrist Stretch', 'Extend one arm, fingers down. Gently pull back for 15 seconds.', 'stretch', ARRAY['Fatigue'], 5, 'easy', 'https://v.ftscrt.com/video/9/2/2/9222634.mp4'),
    ('Shoulder Rolls', 'Slowly roll your shoulders forward, then back. Repeat 10 times.', 'stretch', ARRAY['Fatigue', 'Pain'], 3, 'easy', 'https://v.ftscrt.com/video/9/2/2/9222637.mp4'),
    ('Hamstring Stretch', 'Sit on edge of chair, extend one leg. Lean forward gently.', 'stretch', ARRAY['Pain'], 8, 'easy', 'https://v.ftscrt.com/video/9/2/2/9222640.mp4'),
    ('Side Bend', 'Stand tall, reach one arm overhead and lean to the side.', 'stretch', ARRAY['Fatigue'], 5, 'medium', 'https://v.ftscrt.com/video/9/2/2/9222643.mp4'),
    ('Chest Opener', 'Clasp hands behind back, gently lift arms. Hold for 15 seconds.', 'stretch', ARRAY['Fatigue'], 5, 'easy', 'https://v.ftscrt.com/video/9/2/2/9222646.mp4'),
    ('Wall Push-up', 'Face a wall, hands on wall at shoulder height. Push back.', 'strength', ARRAY['Fatigue', 'Pain'], 10, 'medium', 'https://v.ftscrt.com/video/9/2/2/9222649.mp4'),
    ('Seated Leg Extension', 'Sit straight, lift one leg to horizontal and hold.', 'strength', ARRAY['Fatigue'], 10, 'easy', 'https://v.ftscrt.com/video/9/2/2/9222652.mp4'),
    ('Knee Lifts', 'March in place, lifting knees high. 20 repetitions total.', 'strength', ARRAY['Fatigue'], 10, 'medium', 'https://v.ftscrt.com/video/9/2/2/9222655.mp4'),
    ('Bicep Curl', 'Use a water bottle or light weight. 12 repetitions each arm.', 'strength', ARRAY['Fatigue'], 8, 'medium', 'https://v.ftscrt.com/video/9/2/2/9222658.mp4'),
    ('Glute Bridge', 'Lie on back, knees bent. Lift hips towards ceiling.', 'strength', ARRAY['Pain'], 10, 'medium', 'https://v.ftscrt.com/video/9/2/2/9222661.mp4'),
    ('Cat-Cow Stretch', 'On hands and knees, alternate between arching and rounding your back. Repeat 10 times.', 'stretch', ARRAY['Pain', 'Fatigue'], 5, 'easy', NULL),
    ('Shoulder Press', 'Sit straight, press light weights overhead. 10 repetitions.', 'strength', ARRAY['Fatigue'], 8, 'easy', NULL),
    ('Lateral Arm Raise', 'Stand with light weights at sides, raise arms to shoulder height. 10 reps.', 'strength', ARRAY['Fatigue'], 8, 'easy', NULL),
    ('Chest Press', 'Lie on back with light weights, press upward. 10 repetitions.', 'strength', ARRAY['Fatigue'], 10, 'easy', NULL),
    ('Seated Back Row', 'Sit on chair, lean forward slightly, pull elbows back with light weights. 12 reps.', 'strength', ARRAY['Fatigue', 'Pain'], 10, 'easy', NULL),
    ('Squat to Chair', 'Stand in front of a chair, slowly sit down and stand up. 10 repetitions.', 'strength', ARRAY['Fatigue'], 10, 'easy', NULL);

  -- 누락된 운동 개별 삽입 (이미 존재하면 스킵)
  INSERT INTO "Exercise" (name, description, category, "targetSymptoms", "durationMin", difficulty, "videoUrl")
  SELECT 'Cat-Cow Stretch', 'On hands and knees, alternate between arching and rounding your back. Repeat 10 times.', 'stretch', ARRAY['Pain', 'Fatigue'], 5, 'easy', NULL
  WHERE NOT EXISTS (SELECT 1 FROM "Exercise" WHERE name = 'Cat-Cow Stretch');
  INSERT INTO "Exercise" (name, description, category, "targetSymptoms", "durationMin", difficulty, "videoUrl")
  SELECT 'Shoulder Press', 'Sit straight, press light weights overhead. 10 repetitions.', 'strength', ARRAY['Fatigue'], 8, 'easy', NULL
  WHERE NOT EXISTS (SELECT 1 FROM "Exercise" WHERE name = 'Shoulder Press');
  INSERT INTO "Exercise" (name, description, category, "targetSymptoms", "durationMin", difficulty, "videoUrl")
  SELECT 'Lateral Arm Raise', 'Stand with light weights at sides, raise arms to shoulder height. 10 reps.', 'strength', ARRAY['Fatigue'], 8, 'easy', NULL
  WHERE NOT EXISTS (SELECT 1 FROM "Exercise" WHERE name = 'Lateral Arm Raise');
  INSERT INTO "Exercise" (name, description, category, "targetSymptoms", "durationMin", difficulty, "videoUrl")
  SELECT 'Chest Press', 'Lie on back with light weights, press upward. 10 repetitions.', 'strength', ARRAY['Fatigue'], 10, 'easy', NULL
  WHERE NOT EXISTS (SELECT 1 FROM "Exercise" WHERE name = 'Chest Press');
  INSERT INTO "Exercise" (name, description, category, "targetSymptoms", "durationMin", difficulty, "videoUrl")
  SELECT 'Seated Back Row', 'Sit on chair, lean forward slightly, pull elbows back with light weights. 12 reps.', 'strength', ARRAY['Fatigue', 'Pain'], 10, 'easy', NULL
  WHERE NOT EXISTS (SELECT 1 FROM "Exercise" WHERE name = 'Seated Back Row');
  INSERT INTO "Exercise" (name, description, category, "targetSymptoms", "durationMin", difficulty, "videoUrl")
  SELECT 'Squat to Chair', 'Stand in front of a chair, slowly sit down and stand up. 10 repetitions.', 'strength', ARRAY['Fatigue'], 10, 'easy', NULL
  WHERE NOT EXISTS (SELECT 1 FROM "Exercise" WHERE name = 'Squat to Chair');

  END IF;

END $$;
