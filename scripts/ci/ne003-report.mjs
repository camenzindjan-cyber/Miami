function csvCell(value) {
  const text = value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
  return '"' + text.replace(/"/g, '""') + '"';
}

export function buildNe003Report({ mesh = null, facade = null, roof = null } = {}) {
  const reports = [mesh, facade, roof].filter(Boolean);
  if (!reports.length) throw new Error("Noch kein NE-003-Prüfbericht vorhanden.");
  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    scope: "currently_loaded_zone_only",
    fullCityScan: false,
    reports
  };
}

export function ne003ReportToCsv(report) {
  const rows = [["audit", "zone", "osmId", "part", "code", "details"]];
  for (const item of report.reports || []) {
    const audit = item === report.reports.find(x => x === item) ? "" : "";
    const name = item.buildings ? "mesh" : item.missingTriangles != null ? "facade" : "roof";
    const issues = item.buildings || item.issues || [];
    for (const issue of issues) {
      rows.push([name, item.zone, issue.osmId, issue.part, issue.code || (issue.issues || []).map(x => x.code).join(";"), issue]);
    }
  }
  return rows.map(row => row.map(csvCell).join(",")).join("\r\n");
}
