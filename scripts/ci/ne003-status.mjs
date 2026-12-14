import { readdirSync, readFileSync, writeFileSync, appendFileSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const ignored = new Set([".git", "node_modules", ".next", "dist", "build"]);
const matches = [];
const tokens = [/NE[-_ ]?003/i, /NE003/i, /NE[-_ ]?0?03/i];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!ignored.has(entry.name)) walk(join(dir, entry.name));
      continue;
    }
    const path = join(dir, entry.name);
    const rel = relative(root, path);
    if (tokens.some(re => re.test(rel))) {
      matches.push({ path: rel, reason: "filename" });
      continue;
    }
    if (!/\.(mjs|cjs|js|ts|json|yml|yaml|md|html)$/i.test(entry.name)) continue;
    try {
      const content = readFileSync(path, "utf8");
      if (tokens.some(re => re.test(content))) matches.push({ path: rel, reason: "content-reference" });
    } catch {}
  }
}
walk(root);
const engineFiles = matches.filter(x => x.reason === "filename");
const status = engineFiles.length ? "found_candidate_files" : "not_integrated";
const result = {
  checkedAt: new Date().toISOString(),
  status,
  engineFileCount: engineFiles.length,
  candidates: engineFiles,
  references: matches.filter(x => x.reason === "content-reference").slice(0, 100),
  note: engineFiles.length ? "Kandidaten gefunden; tatsächliche Prüfengine-Funktion muss separat validiert werden." : "Keine NE-003-Engine-Dateien im aktuellen Repository-Bestand gefunden. Kein NE-003-Vollscan ausgeführt."
};
writeFileSync("ne003-status.json", JSON.stringify(result, null, 2));
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, "status="+status+"\n");
console.log(JSON.stringify(result, null, 2));
