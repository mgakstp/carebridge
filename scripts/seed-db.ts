import { Client } from 'pg';
import { readFileSync } from 'fs';
import { join } from 'path';

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('DATABASE_URL environment variable is not set');
    process.exit(1);
  }

  const client = new Client({ connectionString });
  await client.connect();

  try {
    const sql = readFileSync(join(__dirname, 'seed.sql'), 'utf-8');
    await client.query(sql);
    console.log('✓ Dummy data seeded successfully');
  } catch (err) {
    console.error('Error seeding data:', err);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
