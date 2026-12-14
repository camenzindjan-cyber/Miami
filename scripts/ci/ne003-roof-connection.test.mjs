import test from 'node:test';
import assert from 'node:assert/strict';
import { auditRoofConnection } from './ne003-roof-connection.mjs';

test('accepts the intentional 1.5 cm anti-z-fighting roof offset', () => {
  const result = auditRoofConnection({ wallTop: 10, roofBase: 10.015, tolerance: 0.02 });
  assert.equal(result.status, 'passed');
});
test('detects a roof floating above the wall volume beyond the 2 cm allowance', () => {
  const result = auditRoofConnection({ wallTop: 10, roofBase: 10.025 });
  assert.equal(result.status, 'failed');
  assert.equal(result.code, 'roof_wall_gap');
});
test('detects a roof intersecting the wall volume beyond tolerance', () => {
  const result = auditRoofConnection({ wallTop: 10, roofBase: 9.95 });
  assert.equal(result.status, 'failed');
  assert.equal(result.code, 'roof_wall_intersection');
});
test('rejects missing or non-finite measurements', () => {
  assert.equal(auditRoofConnection({ wallTop: 10, roofBase: NaN }).code, 'missing_measurement');
});
