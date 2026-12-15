import test from "node:test";
import assert from "node:assert/strict";
import { buildNe003Report, ne003ReportToCsv, groupNe003Issues } from "./ne003-report.mjs";

test("report marks its scope as the currently loaded zone, not a city-wide scan", () => {
  const report = buildNe003Report({ mesh: { zone: "downtown", checked: 4, failed: 0, buildings: [] } });
  assert.equal(report.scope, "currently_loaded_zone_only");
  assert.equal(report.fullCityScan, false);
  assert.equal(report.reports.length, 1);
});

test("mesh findings are grouped by code and distinct OSM building ID", () => {
  const groups = groupNe003Issues({ buildings: [
    { osmId: 101, part: "a", issues: [{ code: "open_edges" }, { code: "open_edges" }] },
    { osmId: 101, part: "b", issues: [{ code: "open_edges" }] },
    { osmId: 202, part: null, issues: [{ code: "non_manifold_edges" }] }
  ] });
  assert.deepEqual(groups, [
    { code: "open_edges", occurrences: 3, uniqueBuildings: 1, examples: [
      { osmId: 101, part: "a" }, { osmId: 101, part: "a" }, { osmId: 101, part: "b" }
    ] },
    { code: "non_manifold_edges", occurrences: 1, uniqueBuildings: 1, examples: [{ osmId: 202, part: null }] }
  ]);
});

test("CSV includes per-building issues and grouped summaries", () => {
  const report = buildNe003Report({ mesh: { zone: "brickell", failed: 1, buildings: [
    { osmId: 123, part: null, issues: [{ code: "open_edges" }] }
  ] } });
  const csv = ne003ReportToCsv(report);
  assert.match(csv, /"issue","mesh","brickell","123"/);
  assert.match(csv, /"group","mesh","brickell","","","open_edges","1","1"/);
  assert.match(csv, /""code"":""open_edges""/);
  assert.ok(csv.includes("\\r\\n"));
});

test("report records complete issue detail counts", () => {
  const report = buildNe003Report({ facade: { zone: "beach", failed: 12, issues: [{ osmId: 1, code: "missing_facade_triangles" }] } });
  assert.equal(report.summaries[0].issueDetailCount, 1);
  assert.equal(report.summaries[0].issueDetailsComplete, true);
});

test("empty report input is rejected", () => {
  assert.throws(() => buildNe003Report(), /Noch kein NE-003/);
});
