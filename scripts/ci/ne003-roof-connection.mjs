export function auditRoofConnection({ wallTop, roofBase, tolerance = 0.002 } = {}) {
  if (!Number.isFinite(wallTop) || !Number.isFinite(roofBase)) {
    return { status: 'failed', code: 'missing_measurement', wallTop: wallTop ?? null, roofBase: roofBase ?? null, gap: null };
  }
  const safeTolerance = Number.isFinite(tolerance) && tolerance >= 0 ? tolerance : 0.002;
  const gap = roofBase - wallTop;
  if (Math.abs(gap) > safeTolerance) {
    return {
      status: 'failed',
      code: gap > 0 ? 'roof_wall_gap' : 'roof_wall_intersection',
      wallTop,
      roofBase,
      gap,
      tolerance: safeTolerance
    };
  }
  return { status: 'passed', code: null, wallTop, roofBase, gap, tolerance: safeTolerance };
}
