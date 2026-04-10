import { Client } from 'pg';
import { readFileSync } from 'fs';
import { join } from 'path';

// Load .env manually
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
} catch {
  // .env not found, rely on system env
}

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
