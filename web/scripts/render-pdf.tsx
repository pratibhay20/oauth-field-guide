// Renders a guide PDF in Node with the same component the browser uses.
// Usage: npx tsx scripts/render-pdf.tsx <slug> <out.pdf> [origin]
import fs from "node:fs";
import path from "node:path";
import { renderGuidePdf } from "../components/pdf/renderGuidePdf";

const [slug = "gmail", out = `${slug}.pdf`, origin = "http://localhost:3000"] = process.argv.slice(2);
const guide = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "guides", `${slug}.json`), "utf8"));
renderGuidePdf(guide, origin)
  .then(async (blob) => {
    fs.writeFileSync(out, Buffer.from(await blob.arrayBuffer()));
    console.log(`wrote ${out}`);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
