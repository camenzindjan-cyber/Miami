import test from 'node:test';
import assert from 'node:assert/strict';
import { auditFacadeClosure } from './ne003-facade-closure.mjs';

test('accepts two side triangles for each outer-ring edge', () => {
  const result = auditFacadeClosure({ boundaryEdgeCount: 4, sideTriangleCount: 8 });
  assert.equal(result.status, 'passed');
  assert.equal(result.expectedSideTriangles, 8);
});

test('detects missing facade triangles', () => {
  const result = auditFacadeClosure({ boundaryEdgeCount: 5, sideTriangleCount: 8 });
  assert.equal(result.status, 'failed');
  assert.equal(result.code, 'missing_facade_triangles');
  assert.equal(result.missingSideTriangles, 2);
});

test('detects unexpected side triangles instead of silently accepting them', () => {
  const result = auditFacadeClosure({ boundaryEdgeCount: 4, sideTriangleCount: 10 });
  assert.equal(result.status, 'failed');
  assert.equal(result.code, 'unexpected_facade_triangles');
});

test('rejects invalid measurements', () => {
  assert.equal(auditFacadeClosure({ boundaryEdgeCount: 2, sideTriangleCount: 4 }).code, 'invalid_facade_measurement');
});
