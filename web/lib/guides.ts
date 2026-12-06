import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { Guide } from "./guide";
import { rangeMaxMinutes } from "./guide";

const DIR = path.join(process.cwd(), "data", "guides");

let cache: Guide[] | null = null;

export function getAllGuides(): Guide[] {
  if (cache && process.env.NODE_ENV === "production") return cache;
  const files = fs.readdirSync(DIR).filter((f) => f.endsWith(".json"));
  const guides = files.map((f) => JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")) as Guide);
  guides.sort(
    (a, b) =>
      a.tier.level - b.tier.level ||
      rangeMaxMinutes(a.time.approvalWait) - rangeMaxMinutes(b.time.approvalWait) ||
      a.name.localeCompare(b.name),
  );
  cache = guides;
  return guides;
}

export function getGuide(slug: string): Guide | undefined {
  return getAllGuides().find((g) => g.slug === slug);
}
