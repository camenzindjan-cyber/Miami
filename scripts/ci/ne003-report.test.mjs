import test from "node:test";
import assert from "node:assert/strict";
import { buildNe003Report, ne003ReportToCsv } from "./ne003-report.mjs";

test("report marks its scope as the currently loaded zone, not a city-wide scan", () => {
  const report = buildNe003Report({ mesh: { zone: "downtown", checked: 4, buildings: [] } });
  assert.equal(report.scope, "currently_loaded_zone_only");
  assert.equal(report.fullCityScan, false);
  assert.equal(report.reports.length, 1);
});

test("CSV contains per-building issue identifiers and escapes JSON safely", () => {
  const report = buildNe003Report({ mesh: { zone: "brickell", buildings: [{ osmId: 123, part: null, issues: [{ code: "open_edges" }] }] } });
  const csv = ne003ReportToCsv(report);
  assert.match(csv, /"mesh","brickell","123"/);
  assert.match(csv, /open_edges/);
  assert.match(csv, /""code"":""open_edges""/);
});

test("empty report input is rejected", () => {
  assert.throws(() => buildNe003Report(), /Noch kein NE-003/);
});
