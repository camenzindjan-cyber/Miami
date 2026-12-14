import test from 'node:test';
import assert from 'node:assert/strict';
import { auditRoofConnection } from './ne003-roof-connection.mjs';

test('accepts a roof with the intentional small separation offset', () => {
  const result = auditRoofConnection({ wallTop: 10, roofBase: 10.000525, tolerance: 0.002 });
  assert.equal(result.status, 'passed');
});
test('detects a roof floating above the wall volume', () => {
  const result = auditRoofConnection({ wallTop: 10, roofBase: 10.05 });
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
