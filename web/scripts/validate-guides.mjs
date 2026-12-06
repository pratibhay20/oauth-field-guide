// Validates every guide in data/guides against schema v2 rules and character limits.
// Run: npm run validate            (all guides)
//      npm run validate -- slack   (one guide)
import fs from "node:fs";
import path from "node:path";

const LIMITS = {
  verdict: 140,
  keyPoint: 120,
  tierReason: 120,
  stepTitle: 60,
  stepDetail: 140,
  blocker: 80,
  fix: 100,
  gateNote: 100,
  useCaseNote: 100,
  requirementTitle: 60,
  nextStep: 120,
};
const CONF = new Set(["tested", "documented", "community", "inferred"]);
const OWNERS = new Set(["agent", "you", "agent+you"]);
const GATE_STATUS = new Set(["open", "review", "gated", "n/a"]);
const SRC_TYPES = new Set(["official", "forum", "community", "vendor"]);
const UNITS = new Set(["minutes", "hours", "days", "weeks"]);

const dir = path.join(process.cwd(), "data", "guides");
const only = process.argv[2];
let errors = 0;

// `npm run validate -- path/to/guide.json` checks one generated guide file instead.
const external = only && only.endsWith(".json") && fs.existsSync(only) ? path.resolve(only) : null;
const files = external ? [path.basename(external)] : fs.readdirSync(dir).filter((f) => f.endsWith(".json") && (!only || f === `${only}.json`));
for (const file of files) {
  const fail = (msg) => {
    errors++;
    console.error(`✗ ${file}: ${msg}`);
  };
  const max = (val, limit, where) => {
    if (typeof val !== "string" || !val.trim()) fail(`${where} is empty`);
    else if (val.length > limit) fail(`${where} is ${val.length} chars (max ${limit}): "${val.slice(0, 50)}…"`);
  };
  const g = JSON.parse(fs.readFileSync(external ?? path.join(dir, file), "utf8"));
  const ids = new Set(g.sources.map((s) => s.id));

  if (g.schemaVersion !== 2) fail("schemaVersion must be 2");
  if (!external && `${g.slug}.json` !== file) fail(`slug "${g.slug}" doesn't match filename`);
  for (const s of g.sources) {
    if (!SRC_TYPES.has(s.type)) fail(`source ${s.id}: bad type "${s.type}"`);
    if (!s.fetchedAt) fail(`source ${s.id}: missing fetchedAt`);
  }

  max(g.verdict, LIMITS.verdict, "verdict");
  if (!Array.isArray(g.keyPoints) || g.keyPoints.length < 3 || g.keyPoints.length > 5) fail("keyPoints must have 3–5 items");
  else g.keyPoints.forEach((k, i) => max(k, LIMITS.keyPoint, `keyPoints[${i}]`));
  max(g.tier?.reason?.text, LIMITS.tierReason, "tier.reason.text");
  max(g.nextSteps?.headline, LIMITS.nextStep, "nextSteps.headline");

  // Gates
  for (const k of ["registration", "scope", "distribution", "listing"]) {
    const gate = g.gates?.[k];
    if (!gate) {
      fail(`gates.${k} missing`);
      continue;
    }
    if (!GATE_STATUS.has(gate.status)) fail(`gates.${k}.status "${gate.status}" invalid`);
    max(gate.note, LIMITS.gateNote, `gates.${k}.note`);
  }

  // Use cases + tier rule
  if (!Array.isArray(g.useCases) || g.useCases.length === 0) fail("useCases must have at least one entry");
  else {
    for (const u of g.useCases) {
      if (![1, 2, 3, 4].includes(u.tier)) fail(`useCase ${u.id}: bad tier`);
      if (!UNITS.has(u.approvalWait?.unit)) fail(`useCase ${u.id}: bad approvalWait`);
      if (u.note) max(u.note, LIMITS.useCaseNote, `useCase ${u.id}.note`);
      if (typeof u.common !== "boolean") fail(`useCase ${u.id}: common must be boolean`);
    }
    const common = g.useCases.filter((u) => u.common);
    const hardest = Math.max(...(common.length ? common : g.useCases).map((u) => u.tier));
    if (g.tier.level !== hardest) fail(`tier.level ${g.tier.level} should equal hardest common use case tier ${hardest}`);
  }

  g.requirements.forEach((r) => max(r.title, LIMITS.requirementTitle, `requirement ${r.id}.title`));
  g.steps.forEach((s) => {
    max(s.title, LIMITS.stepTitle, `step ${s.id}.title`);
    max(s.detail, LIMITS.stepDetail, `step ${s.id}.detail`);
    if (!OWNERS.has(s.owner)) fail(`step ${s.id}: bad owner`);
  });
  g.blockers.forEach((b) => {
    max(b.title, LIMITS.blocker, `blocker ${b.id}.title`);
    max(b.fix, LIMITS.fix, `blocker ${b.id}.fix`);
  });
  g.scopes.items.forEach((s) => {
    if (typeof s.needsReview !== "boolean") fail(`scope ${s.scope}: needsReview must be boolean`);
  });
  if (!Array.isArray(g.openQuestions)) fail("openQuestions must be an array");

  // Every object with a confidence is a fact: check provenance.
  const facts = [];
  const walk = (node, where) => {
    if (Array.isArray(node)) return node.forEach((n, i) => walk(n, `${where}[${i}]`));
    if (node && typeof node === "object") {
      if ("confidence" in node) facts.push({ node, where });
      for (const [k, v] of Object.entries(node)) walk(v, `${where}.${k}`);
    }
  };
  walk({ ...g, sources: undefined }, "guide");
  for (const { node, where } of facts) {
    if (!CONF.has(node.confidence)) fail(`${where}: bad confidence "${node.confidence}"`);
    if (!Array.isArray(node.sourceIds)) {
      fail(`${where}: sourceIds must be an array`);
      continue;
    }
    for (const id of node.sourceIds) if (!ids.has(id)) fail(`${where}: unknown source id "${id}"`);
    if (node.confidence !== "inferred" && node.sourceIds.length === 0) fail(`${where}: ${node.confidence} fact without a source`);
    if (node.confidence === "tested" && g.verification.tested.length === 0) fail(`${where}: "tested" but verification.tested is empty`);
  }

  if (!errors) console.log(`✓ ${file}: tier ${g.tier.level}, ${g.useCases.length} use cases, ${g.steps.length} steps, ${facts.length} facts, ${g.sources.length} sources`);
}

if (errors) {
  console.error(`\n${errors} problem(s)`);
  process.exit(1);
}
