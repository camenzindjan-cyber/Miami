// Reduces OSM roof outlines to their true corners without changing footprint geometry.
export function roofCornerRing(points, tolerance = 1e-6) {
  if (!Array.isArray(points) || points.length < 4) return null;
  const ring = points.map(p => ({ x: Number(p.x), y: Number(p.y) }));
  if (ring.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y))) return null;
  let changed = true;
  while (changed && ring.length > 4) {
    changed = false;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[(i + ring.length - 1) % ring.length];
      const b = ring[i];
      const c = ring[(i + 1) % ring.length];
      const abx = b.x - a.x, aby = b.y - a.y;
      const bcx = c.x - b.x, bcy = c.y - b.y;
      const scale = Math.hypot(abx, aby) * Math.hypot(bcx, bcy);
      if (scale > 0 && Math.abs(abx * bcy - aby * bcx) <= tolerance * scale &&
          abx * bcx + aby * bcy >= 0) {
        ring.splice(i, 1);
        changed = true;
        break;
      }
    }
  }
  return ring.length === 4 ? ring : null;
}
