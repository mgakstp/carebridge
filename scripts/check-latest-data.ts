import { Client } from 'pg';
import { readFileSync } from 'fs';
import { join } from 'path';

async function main() {
  const envPath = join(__dirname, '../.env');
  try {
    const envFile = readFileSync(envPath, 'utf-8');
    for (const line of envFile.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const value = trimmed.slice(eqIdx + 1).trim();
      process.env[key] = value;
    }
  } catch {}

  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  await client.query('SET search_path TO care_bridge');

  const userId = '5b5424ce-c776-4c1d-b84a-199870263362';

  const patRes = await client.query('SELECT * FROM "Patient" WHERE "userId" = $1', [userId]);
  console.log('All Patients for user:', patRes.rows);

  for (const p of patRes.rows) {
    const checkinCount = await client.query('SELECT COUNT(*) FROM "CheckIn" WHERE "patientId" = $1', [p.id]);
    const exerciseCount = await client.query('SELECT COUNT(*) FROM "ExerciseLog" WHERE "patientId" = $1', [p.id]);
    const scheduleCount = await client.query('SELECT COUNT(*) FROM "Schedule" WHERE "patientId" = $1', [p.id]);
    const medCount = await client.query('SELECT COUNT(*) FROM "MedLog" WHERE "patientId" = $1', [p.id]);
    const mealCount = await client.query('SELECT COUNT(*) FROM "MealLog" WHERE "patientId" = $1', [p.id]);

    console.log(`Patient ID ${p.id} (${p.nickname}):`, {
      checkins: checkinCount.rows[0].count,
      exercises: exerciseCount.rows[0].count,
      schedules: scheduleCount.rows[0].count,
      meds: medCount.rows[0].count,
      meals: mealCount.rows[0].count,
    });
  }

  // Also check all patients in table
  const allPat = await client.query('SELECT id, "userId", nickname FROM "Patient"');
  console.log('All Patients in DB:', allPat.rows);

  await client.end();
}

main().catch(console.error);
