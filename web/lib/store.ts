import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import type { Pool } from "pg";
import { getPool } from "./db";
import type { Guide } from "./guide";

/**
 * Where agent-generated guides are saved.
 *
 * - DATABASE_URL set (Neon Postgres): one row per slug, the guide as JSONB.
 * - Otherwise: JSON files in web/.data/generated/ (local dev only; Vercel's
 *   filesystem is read-only, so a deploy needs DATABASE_URL).
 *
 * Re-generating an app overwrites its previous guide and bumps `runs`.
 */
export interface SavedGuide {
  guide: Guide;
  createdAt: string;
  updatedAt: string;
  runs: number;
}

export interface GuideStore {
  kind: "postgres" | "files";
  save(guide: Guide): Promise<SavedGuide>;
  get(slug: string): Promise<SavedGuide | null>;
  list(): Promise<SavedGuide[]>;
}

let store: GuideStore | null = null;

export function getStore(): GuideStore {
  if (!store) {
    const pool = getPool();
    store = pool ? postgresStore(pool) : fileStore();
  }
  return store;
}

/** Slugs are user-derived: keep them to a safe charset before they touch a path or a query. */
export function safeSlug(slug: string) {
  return slug.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "app";
}

// ── Postgres (Neon) ─────────────────────────────────────────────────────────
// Schema lives in db/migrations (run `npm run db:migrate`), not created at runtime.

function postgresStore(pool: Pool): GuideStore {
  type Row = { guide: Guide; created_at: Date; updated_at: Date; runs: number };
  const toSaved = (r: Row): SavedGuide => ({
    guide: r.guide,
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
    runs: r.runs,
  });
  return {
    kind: "postgres",
    async save(guide) {
      const { rows } = await pool.query<Row>(
        `INSERT INTO generated_guides (slug, name, tier, guide)
         VALUES ($1, $2, $3, $4::jsonb)
         ON CONFLICT (slug) DO UPDATE
           SET name = EXCLUDED.name, tier = EXCLUDED.tier, guide = EXCLUDED.guide,
               runs = generated_guides.runs + 1, updated_at = now()
         RETURNING guide, created_at, updated_at, runs`,
        [guide.slug, guide.name, guide.tier.level, JSON.stringify(guide)],
      );
      return toSaved(rows[0]);
    },
    async get(slug) {
      const { rows } = await pool.query<Row>(`SELECT guide, created_at, updated_at, runs FROM generated_guides WHERE slug = $1`, [slug]);
      return rows[0] ? toSaved(rows[0]) : null;
    },
    async list() {
      const { rows } = await pool.query<Row>(
        `SELECT guide, created_at, updated_at, runs FROM generated_guides ORDER BY updated_at DESC LIMIT 200`,
      );
      return rows.map(toSaved);
    },
  };
}

// ── Local files ─────────────────────────────────────────────────────────────

function fileStore(): GuideStore {
  const dir = path.join(process.cwd(), ".data", "generated");
  const file = (slug: string) => path.join(dir, `${safeSlug(slug)}.json`);
  const read = async (p: string): Promise<SavedGuide | null> => {
    try {
      return JSON.parse(await fs.readFile(p, "utf8")) as SavedGuide;
    } catch {
      return null;
    }
  };
  return {
    kind: "files",
    async save(guide) {
      await fs.mkdir(dir, { recursive: true });
      const prev = await read(file(guide.slug));
      const now = new Date().toISOString();
      const saved: SavedGuide = { guide, createdAt: prev?.createdAt ?? now, updatedAt: now, runs: (prev?.runs ?? 0) + 1 };
      await fs.writeFile(file(guide.slug), JSON.stringify(saved, null, 1));
      return saved;
    },
    get: (slug) => read(file(slug)),
    async list() {
      let names: string[] = [];
      try {
        names = (await fs.readdir(dir)).filter((f) => f.endsWith(".json"));
      } catch {
        return [];
      }
      const all = (await Promise.all(names.map((n) => read(path.join(dir, n))))).filter((x): x is SavedGuide => !!x);
      return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
  };
}
