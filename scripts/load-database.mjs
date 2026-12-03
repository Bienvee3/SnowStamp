// Loads the schema and the resort seed into the database named by DATABASE_URL (a Supabase project).
// Usage: npm run db:check   (read-only: connects and reports what is there)
//        npm run db:load    (pending migrations, then the seed, in one transaction)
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
const local = ["localhost", "127.0.0.1"].includes(new URL(connectionString).hostname);
const client = new pg.Client({ connectionString, ssl: local ? false : { rejectUnauthorized: false } });
await client.connect();

const exists = async (table) => (await client.query("select to_regclass($1) is not null as ok", [table])).rows[0].ok;
const LEDGER = "snowstamp_ops.applied_migrations";
// Applied to the first project before the ledger existed.
const BEFORE_LEDGER = [
  "20261125000001_enable_postgis.sql",
  "20261125000002_reference_data.sql",
  "20261125000003_passports_and_friendships.sql",
  "20261125000004_client_api.sql",
  "20261126000001_drop_resorts_covering.sql",
];
const migrationsDir = new URL("supabase/migrations/", root);

async function pendingMigrations() {
  const applied = (await exists(LEDGER))
    ? (await client.query(`select name from ${LEDGER}`)).rows.map((r) => r.name)
    : (await exists("public.resorts"))
      ? BEFORE_LEDGER
      : [];
  const files = (await readdir(migrationsDir)).filter((f) => f.endsWith(".sql")).sort();
  return { applied, pending: files.filter((f) => !applied.includes(f)) };
}
const counts = async () =>
  (await client.query("select (select count(*) from public.countries) as countries, (select count(*) from public.resorts) as resorts"))
    .rows[0];

try {
  const { applied, pending } = await pendingMigrations();
  if (checkOnly) {
    console.log("Connection OK.");
    console.log(applied.length > 0 ? `Schema present: ${JSON.stringify(await counts())}` : "Schema not loaded yet.");
    console.log(`Pending migrations: ${pending.join(", ") || "none"}`);
  } else {
    await client.query("begin");
    await client.query(`create schema if not exists snowstamp_ops; create table if not exists ${LEDGER} (name text primary key)`);
    for (const name of applied) {
      await client.query(`insert into ${LEDGER} (name) values ($1) on conflict do nothing`, [name]);
    }
    for (const file of pending) {
      console.log(`applying ${file}`);
      await client.query(await readFile(new URL(file, migrationsDir), "utf8"));
      await client.query(`insert into ${LEDGER} (name) values ($1)`, [file]);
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
