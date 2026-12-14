/**
 * Checks whether an ExtrudeGeometry contains the two side-wall triangles
 * expected for every outer- and inner-ring boundary segment.
 * This is a conservative generation-coverage check, not a visual gap detector.
 */
export function auditFacadeClosure({ boundaryEdgeCount, sideTriangleCount } = {}) {
  if (!Number.isInteger(boundaryEdgeCount) || boundaryEdgeCount < 3 ||
      !Number.isInteger(sideTriangleCount) || sideTriangleCount < 0) {
    return { status: 'failed', code: 'invalid_facade_measurement', boundaryEdgeCount: boundaryEdgeCount ?? null, sideTriangleCount: sideTriangleCount ?? null, expectedSideTriangles: null, missingSideTriangles: null };
  }
  const expectedSideTriangles = boundaryEdgeCount * 2;
  const missingSideTriangles = Math.max(0, expectedSideTriangles - sideTriangleCount);
  const unexpectedSideTriangles = Math.max(0, sideTriangleCount - expectedSideTriangles);
  const status = missingSideTriangles === 0 && unexpectedSideTriangles === 0 ? 'passed' : 'failed';
  return {
    status,
    code: status === 'passed' ? null : missingSideTriangles ? 'missing_facade_triangles' : 'unexpected_facade_triangles',
    boundaryEdgeCount,
    sideTriangleCount,
    expectedSideTriangles,
    missingSideTriangles,
    unexpectedSideTriangles
  };
}
