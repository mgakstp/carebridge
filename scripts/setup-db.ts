import { Client } from 'pg';
import { readFileSync } from 'fs';
import { join } from 'path';

async function main() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  const sql = readFileSync(join(__dirname, '../schema.sql'), 'utf-8');
  await client.query(sql);
  console.log('✓ All tables created successfully');

  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
