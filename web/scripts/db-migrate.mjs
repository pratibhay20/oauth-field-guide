// Applies db/migrations/*.sql in order, once each, over a DIRECT (non-pooled)
// connection as Neon recommends for schema changes.
// Run: npm run db:migrate   (reads DATABASE_URL_UNPOOLED, falling back to DATABASE_URL)
import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import pg from "pg";

// See lib/db.ts: Node's 250 ms per-address connect attempt is too short on slow networks.
net.setDefaultAutoSelectFamilyAttemptTimeout(3000);
const pgUrl = (u) => u.replace(/([?&]sslmode=)(require|prefer|verify-ca)\b/, "$1verify-full");

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL_UNPOOLED or DATABASE_URL must be set (run with --env-file=.env.local).");
  process.exit(1);
}
const dir = path.join(process.cwd(), "db", "migrations");
const client = new pg.Client({ connectionString: pgUrl(url) });
await client.connect();
try {
  await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`);
  const done = new Set((await client.query("SELECT name FROM schema_migrations")).rows.map((r) => r.name));
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  let applied = 0;
  for (const f of files) {
    if (done.has(f)) continue;
    await client.query("BEGIN");
    try {
      await client.query(fs.readFileSync(path.join(dir, f), "utf8"));
      await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [f]);
      await client.query("COMMIT");
      console.log(`applied ${f}`);
      applied++;
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    }
  }
  console.log(applied ? `${applied} migration(s) applied` : "database is up to date");
} finally {
  await client.end();
}
