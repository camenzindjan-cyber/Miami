import test from 'node:test';
import assert from 'node:assert/strict';
import {auditMeshGeometry} from './ne003-mesh-audit.mjs';
const tetra={positions:[0,0,0,1,0,0,0,1,0,0,0,1],indices:[0,2,1,0,1,3,0,3,2,1,2,3]};
test('accepts a closed tetrahedron',()=>{const r=auditMeshGeometry(tetra);assert.equal(r.status,'passed');assert.equal(r.openEdges,0);assert.equal(r.nonManifoldEdges,0);});
test('detects open boundary edges',()=>{const r=auditMeshGeometry({positions:[0,0,0,1,0,0,0,1,0],indices:[0,1,2]});assert.equal(r.openEdges,3);assert.ok(r.issues.some(x=>x.code==='open_edges'));});
test('detects non-manifold edges',()=>{const r=auditMeshGeometry({positions:[0,0,0,1,0,0,0,1,0,0,-1,0,0,0,1],indices:[0,1,2,1,0,3,0,1,4]});assert.equal(r.nonManifoldEdges,1);});
test('detects duplicate triangles independent of winding',()=>{const r=auditMeshGeometry({positions:[0,0,0,1,0,0,0,1,0],indices:[0,1,2,2,1,0]});assert.equal(r.duplicateTriangles,1);});
test('detects zero-area triangles',()=>{const r=auditMeshGeometry({positions:[0,0,0,1,0,0,2,0,0],indices:[0,1,2]});assert.equal(r.degenerateTriangles,1);});
test('detects non-finite vertex coordinates',()=>{const r=auditMeshGeometry({positions:[0,0,0,NaN,0,0,0,1,0],indices:[0,1,2]});assert.ok(r.issues.some(x=>x.code==='invalid_vertices'));});
test('rejects incomplete index buffers',()=>{const r=auditMeshGeometry({positions:[0,0,0,1,0,0,0,1,0],indices:[0,1,2,0]});assert.ok(r.issues.some(x=>x.code==='incomplete_triangle_indices'));});
test('welds duplicated face vertices in non-indexed closed geometry',()=>{
 const p=[0,0,0, 0,1,0, 1,0,0, 0,0,0, 1,0,0, 0,0,1, 0,0,0, 0,0,1, 0,1,0, 1,0,0, 0,1,0, 0,0,1];
 const r=auditMeshGeometry({positions:p});
 assert.equal(r.status,'passed');assert.equal(r.openEdges,0);assert.equal(r.nonManifoldEdges,0);assert.equal(r.duplicateTriangles,0);assert.ok(r.weldedVertexCount<r.vertexCount);
});
test('does not merge vertices farther apart than weld tolerance',()=>{
 const r=auditMeshGeometry({positions:[0,0,0,1,0,0,0,1,0,0,-1,0,0,0,1],indices:[0,1,2,1,0,3,0,1,4]});
 assert.equal(r.nonManifoldEdges,1);
});

test('detects inconsistent triangle winding on a shared facade edge',()=>{
 const r=auditMeshGeometry({positions:[0,0,0,1,0,0,0,1,0,1,1,0],indices:[0,1,2,1,2,3]});
 assert.equal(r.inconsistentWindingEdges,1);
 assert.ok(r.issues.some(x=>x.code==='inconsistent_winding_edges'));
});
