import { readFileSync, writeFileSync, unlinkSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";

const files = ["app.html", "index.html"];
const required = {
  "app.html": ['id="scene"', 'id="hud"', 'type="module"', "three@0.160.0"],
  "index.html": ['id="app"', 'id="checks"', 'id="runtime"']
};
let failed = false;
const report = [];
for (const file of files) {
  let html;
  try { html = readFileSync(file, "utf8"); }
  catch (error) {
    report.push({ file, status: "failed", detail: error.message });
    failed = true;
    continue;
  }
  const missing = required[file].filter(token => !html.includes(token));
  const moduleScripts = [...html.matchAll(/<script\b[^>]*type=["']module["'][^>]*>([\s\S]*?)<\/script>/gi)];
  let syntax = "not-applicable";
  const localImports = [];
  if (file === "app.html") {
    if (!moduleScripts.length) {
      missing.push("inline module script");
      syntax = "missing";
    } else {
      const source = moduleScripts.map(match => match[1]).join("\n");
      const temp = join(tmpdir(), "miami-inline-module-check.mjs");
      writeFileSync(temp, source);
      const check = spawnSync(process.execPath, ["--check", temp], { encoding: "utf8" });
      unlinkSync(temp);
      syntax = check.status === 0 ? "passed" : "failed";
      if (check.status !== 0) {
        report.push({ file, status: "failed", detail: (check.stderr || check.stdout).trim(), syntax });
        failed = true;
        continue;
      }
      // Validate every relative static import against the repository checkout.
      for (const match of source.matchAll(/(?:^|\n)\s*import\s+(?:[^'";]*?\s+from\s+)?["']([^"']+)["']\s*;?/g)) {
        const specifier = match[1];
        if (!specifier.startsWith(".")) continue;
        const target = resolve(dirname(resolve(file)), specifier);
        const exists = existsSync(target);
        localImports.push({ specifier, target, status: exists ? "passed" : "missing" });
        if (!exists) missing.push("local module import " + specifier);
      }
    }
  }
  const status = missing.length ? "failed" : "passed";
  report.push({ file, status, missing, syntax, localImports });
  if (missing.length) failed = true;
}
console.log(JSON.stringify({ checkedAt: new Date().toISOString(), report }, null, 2));
if (failed) process.exit(1);
