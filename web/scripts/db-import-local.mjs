// One-off: copy guides saved as local files (.data/generated/*.json) into Postgres.
// Run: npm run db:import-local
import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import pg from "pg";

// See lib/db.ts: Node's 250 ms per-address connect attempt is too short on slow networks.
net.setDefaultAutoSelectFamilyAttemptTimeout(3000);
const pgUrl = (u) => u.replace(/([?&]sslmode=)(require|prefer|verify-ca)\b/, "$1verify-full");

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL must be set.");
  process.exit(1);
}
const dir = path.join(process.cwd(), ".data", "generated");
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".json")) : [];
const client = new pg.Client({ connectionString: pgUrl(url) });
await client.connect();
try {
  for (const f of files) {
    const s = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    await client.query(
      `INSERT INTO generated_guides (slug, name, tier, guide, runs, created_at, updated_at)
       VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7)
       ON CONFLICT (slug) DO NOTHING`,
      [s.guide.slug, s.guide.name, s.guide.tier.level, JSON.stringify(s.guide), s.runs, s.createdAt, s.updatedAt],
    );
    console.log(`imported ${s.guide.slug}`);
  }
  console.log(`${files.length} file(s) processed`);
} finally {
  await client.end();
}
