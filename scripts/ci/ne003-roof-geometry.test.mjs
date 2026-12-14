import test from 'node:test';
import assert from 'node:assert/strict';
import { roofCornerRing } from './ne003-roof-geometry.mjs';

test('keeps a four-corner rectangle', () => {
  assert.equal(roofCornerRing([{x:0,y:0},{x:4,y:0},{x:4,y:2},{x:0,y:2}]).length, 4);
});
test('removes collinear OSM segmentation points', () => {
  const ring = [{x:0,y:0},{x:2,y:0},{x:4,y:0},{x:4,y:2},{x:0,y:2}];
  assert.deepEqual(roofCornerRing(ring), [{x:0,y:0},{x:4,y:0},{x:4,y:2},{x:0,y:2}]);
});
test('does not simplify a genuine five-corner footprint', () => {
  assert.equal(roofCornerRing([{x:0,y:0},{x:2,y:0},{x:3,y:1},{x:2,y:2},{x:0,y:2}]), null);
});
test('rejects invalid coordinates', () => {
  assert.equal(roofCornerRing([{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:NaN,y:2}]), null);
});
