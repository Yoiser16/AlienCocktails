// Ejecuta uno o más archivos SQL contra SUPABASE_DB_URL (leída de .env.local).
// Uso: node --env-file=.env.local scripts/run-sql.mjs supabase/seed.sql
import { readFile } from "node:fs/promises";
import pg from "pg";

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error("Indica al menos un archivo .sql");
  process.exit(1);
}
const url = process.env.SUPABASE_DB_URL;
if (!url) {
  console.error("Falta SUPABASE_DB_URL en .env.local");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  for (const file of files) {
    await client.query(await readFile(file, "utf8"));
    console.log(`✓ ${file}`);
  }
} catch (error) {
  console.error(`✗ ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
} finally {
  await client.end();
}
