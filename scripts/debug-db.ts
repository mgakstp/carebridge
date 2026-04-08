import { Client } from 'pg';

async function main() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  console.log('--- USERS ---');
  const users = await client.query('SELECT id, email, name, "createdAt" FROM "users" ORDER BY "createdAt" DESC');
  console.table(users.rows);

  console.log('--- PATIENTS ---');
  const patients = await client.query('SELECT id, "userId", nickname, "createdAt" FROM "Patient" ORDER BY "createdAt" DESC');
  console.table(patients.rows);

  await client.end();
}

main().catch(console.error);
