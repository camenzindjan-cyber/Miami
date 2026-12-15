function csvCell(value) {
  const text = value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
  return '"' + text.replace(/"/g, '""') + '"';
}

function auditIssues(item) {
  if (Array.isArray(item.buildings)) return item.buildings.flatMap(building =>
    (building.issues || []).map(issue => ({ ...issue, osmId: building.osmId, part: building.part }))
  );
  return Array.isArray(item.issues) ? item.issues : [];
}

export function groupNe003Issues(item) {
  const issues = auditIssues(item);
  const groups = new Map();
  for (const issue of issues) {
    const code = issue.code || "unclassified";
    const key = code;
    const group = groups.get(key) || { code, occurrences: 0, buildings: new Set(), examples: [] };
    group.occurrences++;
    if (issue.osmId != null) group.buildings.add(String(issue.osmId));
    if (group.examples.length < 5) group.examples.push({ osmId: issue.osmId ?? null, part: issue.part ?? null });
    groups.set(key, group);
  }
  return [...groups.values()].map(group => ({
    code: group.code,
    occurrences: group.occurrences,
    uniqueBuildings: group.buildings.size,
    examples: group.examples
  })).sort((a, b) => b.occurrences - a.occurrences || a.code.localeCompare(b.code));
}

export function buildNe003Report({ mesh = null, facade = null, roof = null } = {}) {
  const reports = [mesh, facade, roof].filter(Boolean);
  if (!reports.length) throw new Error("Noch kein NE-003-Prüfbericht vorhanden.");
  const audits = reports.map(item => ({
    audit: item.buildings ? "mesh" : item.missingTriangles != null ? "facade" : "roof",
    zone: item.zone ?? null,
    checked: item.checked ?? 0,
    failed: item.failed ?? 0,
    issueSampleCount: auditIssues(item).length,
    issueSamplesTruncated: Number.isFinite(item.failed) && item.failed > auditIssues(item).length,
    groupedIssues: groupNe003Issues(item)
  }));
  return {
    schemaVersion: 2,
    generatedAt: new Date().toISOString(),
    scope: "currently_loaded_zone_only",
    fullCityScan: false,
    reports,
    summaries: audits
  };
}

export function ne003ReportToCsv(report) {
  const rows = [["recordType", "audit", "zone", "osmId", "part", "code", "occurrences", "uniqueBuildings", "details"]];
  for (const item of report.reports || []) {
    const audit = item.buildings ? "mesh" : item.missingTriangles != null ? "facade" : "roof";
    for (const issue of auditIssues(item)) {
      rows.push(["issue", audit, item.zone, issue.osmId, issue.part, issue.code || "unclassified", 1, issue.osmId == null ? 0 : 1, issue]);
    }
  }
  for (const summary of report.summaries || []) {
    for (const group of summary.groupedIssues || []) {
      rows.push(["group", summary.audit, summary.zone, "", "", group.code, group.occurrences, group.uniqueBuildings, group.examples]);
    }
  }
  return rows.map(row => row.map(csvCell).join(",")).join("\\r\\n");
}
