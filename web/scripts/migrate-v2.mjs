// One-off: migrate schema v1 guide JSON to v2 (mechanical parts only).
import fs from "node:fs";
import path from "node:path";

const dir = path.join(process.cwd(), "data", "guides");
const sourceType = (url) => {
  const h = new URL(url).host;
  if (h.includes("composio")) return "vendor";
  if (/stackoverflow|reddit|community\.|forum|discuss|github\.com\/.*\/issues|news\.ycombinator/.test(url)) return "forum";
  if (/medium\.com|dev\.to|substack|blog\./.test(h)) return "community";
  return "official";
};
const renameSources = (node) => {
  if (Array.isArray(node)) return node.map(renameSources);
  if (node && typeof node === "object") {
    const out = {};
    for (const [k, v] of Object.entries(node)) {
      if (k === "sources" && Array.isArray(v) && (v.length === 0 || typeof v[0] === "string")) out.sourceIds = v;
      else out[k] = renameSources(v);
    }
    return out;
  }
  return node;
};

for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
  const p = path.join(dir, f);
  const g = JSON.parse(fs.readFileSync(p, "utf8"));
  if (g.schemaVersion === 2) continue;
  const sources = g.sources.map((s) => ({ id: s.id, url: s.url, title: s.title, type: sourceType(s.url), publisher: s.publisher, fetchedAt: s.accessed }));
  const body = renameSources({ ...g, sources: undefined });
  body.schemaVersion = 2;
  body.steps = body.steps.map((s) => ({ ...s, detail: s.detail ?? "" }));
  body.blockers = body.blockers.map((b) => ({ ...b, fixDetail: b.fix }));
  body.scopes.items = body.scopes.items.map((s) => ({ ...s, needsReview: s.sensitivity === "sensitive" || s.sensitivity === "restricted" }));
  body.openQuestions = g.verification.uncertain;
  body.verification = { tested: g.verification.tested, documented: g.verification.documented };
  body.nextSteps = { headline: "", ...body.nextSteps };
  // Placeholders filled per guide by an editor pass:
  body.gates = body.gates ?? null;
  body.useCases = body.useCases ?? [];
  // Key order: keep sources last-ish
  const { lastVerified, origin, ...rest } = body;
  fs.writeFileSync(p, JSON.stringify({ ...rest, sources, lastVerified, origin }, null, 2) + "\n");
  console.log("migrated", f, sources.map((s) => s.type).reduce((a, t) => ((a[t] = (a[t] || 0) + 1), a), {}));
}
