import { readdirSync, readFileSync, writeFileSync, appendFileSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const ignored = new Set([".git", "node_modules", ".next", "dist", "build"]);
const references = [];
const candidates = [];
const referencePattern = /NE[-_ ]?003|NE003/i;
const candidatePattern = /(?:^|[/\\])(?:NE[-_ ]?003|NE003)(?:[/\\]|[._-])/i;
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!ignored.has(entry.name)) walk(join(dir, entry.name));
      continue;
    }
    const file = join(dir, entry.name);
    const rel = relative(root, file);
    if (rel === "scripts/ci/ne003-status.mjs") continue;
    if (/\.(mjs|cjs|js|ts|tsx)$/i.test(entry.name) && candidatePattern.test(rel)) {
      candidates.push({ path: rel, reason: "source-file-name" });
    }
    if (!/\.(mjs|cjs|js|ts|tsx|json|yml|yaml|md|html)$/i.test(entry.name)) continue;
    try {
      const content = readFileSync(file, "utf8");
      if (referencePattern.test(content)) references.push({ path: rel, reason: "content-reference" });
    } catch {}
  }
}
walk(root);
const status = candidates.length ? "found_candidate_files" : "not_integrated";
const result = {
  checkedAt: new Date().toISOString(),
  status,
  engineFileCount: candidates.length,
  candidates,
  references: references.slice(0, 100),
  note: candidates.length
    ? "Dateikandidaten gefunden; die tatsächliche NE-003-Prüffunktion muss separat ausgeführt und validiert werden."
    : "Keine NE-003-Engine-Quelldateien gefunden. Es wurde kein NE-003-Vollscan ausgeführt."
};
writeFileSync("ne003-status.json", JSON.stringify(result, null, 2));
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, "status=" + status + "\n");
console.log(JSON.stringify(result, null, 2));
