// Loads the schema and the resort seed into the database named by DATABASE_URL (a Supabase project).
// Usage: npm run db:check   (read-only: connects and reports what is there)
//        npm run db:load    (migrations if the schema is absent, then the seed, in one transaction)
import { readFile, readdir } from "node:fs/promises";
import pg from "pg";

const root = new URL("../", import.meta.url);
try {
  process.loadEnvFile(new URL(".env.local", root));
} catch {
  // no local env file: DATABASE_URL must come from the environment
}
const connectionString = process.env["DATABASE_URL"];
if (!connectionString) {
  console.error("DATABASE_URL is not set (put it in .env.local; never commit it).");
  process.exit(1);
}
const checkOnly = process.argv.includes("--check");

// Encrypted, without certificate verification (the equivalent of sslmode=require): the pooler uses Supabase's own CA.
const client = new pg.Client({ connectionString, ssl: { rejectUnauthorized: false } });
await client.connect();

const exists = async () => (await client.query("select to_regclass('public.resorts') is not null as ok")).rows[0].ok;
const counts = async () =>
  (await client.query("select (select count(*) from public.countries) as countries, (select count(*) from public.resorts) as resorts"))
    .rows[0];

try {
  const present = await exists();
  if (checkOnly) {
    console.log("Connection OK.");
    console.log(present ? `Schema present: ${JSON.stringify(await counts())}` : "Schema not loaded yet.");
  } else {
    await client.query("begin");
    if (!present) {
      const migrations = new URL("supabase/migrations/", root);
      for (const file of (await readdir(migrations)).filter((f) => f.endsWith(".sql")).sort()) {
        console.log(`applying ${file}`);
        await client.query(await readFile(new URL(file, migrations), "utf8"));
      }
    }
    console.log("loading the resort seed");
    await client.query(await readFile(new URL("supabase/seed/world.seed.sql", root), "utf8"));
    const result = await counts();
    await client.query("commit");
    console.log(`Done: ${result.countries} countries, ${result.resorts} resorts.`);
  }
} catch (error) {
  await client.query("rollback").catch(() => undefined);
  console.error(`Nothing was changed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await client.end();
}
