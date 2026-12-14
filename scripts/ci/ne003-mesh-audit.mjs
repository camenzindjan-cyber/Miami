const key3=(a,b,c)=>[a,b,c].sort((x,y)=>x-y).join(':');

export function auditMeshGeometry({positions,indices=null,areaEpsilon=1e-10,weldEpsilon=1e-6}={}){
 const issues=[];
 if(!positions||typeof positions.length!=='number'||positions.length%3!==0)
  return {status:'failed',vertexCount:0,weldedVertexCount:0,triangleCount:0,openEdges:0,nonManifoldEdges:0,duplicateTriangles:0,degenerateTriangles:0,issues:[{code:'invalid_positions'}]};
 const vertexCount=positions.length/3;
 const validVertex=i=>Number.isInteger(i)&&i>=0&&i<vertexCount&&Number.isFinite(positions[i*3])&&Number.isFinite(positions[i*3+1])&&Number.isFinite(positions[i*3+2]);
 const invalidVertices=[];
 for(let i=0;i<vertexCount;i++)if(!validVertex(i))invalidVertices.push(i);
 if(invalidVertices.length)issues.push({code:'invalid_vertices',indices:invalidVertices.slice(0,100),count:invalidVertices.length});
 const source=indices==null?Array.from({length:vertexCount},(_,i)=>i):Array.from(indices);
 if(source.length%3!==0)issues.push({code:'incomplete_triangle_indices',indexCount:source.length});
 const epsilon=Number.isFinite(weldEpsilon)&&weldEpsilon>0?weldEpsilon:1e-6;
 const weldedIds=new Int32Array(vertexCount),welded=new Map();let weldedVertexCount=0;
 for(let i=0;i<vertexCount;i++){
  if(!validVertex(i)){weldedIds[i]=-1;continue;}
  const x=positions[i*3],y=positions[i*3+1],z=positions[i*3+2];
  const key=[Math.round(x/epsilon),Math.round(y/epsilon),Math.round(z/epsilon)].join(':');
  let id=welded.get(key);
  if(id===undefined){id=weldedVertexCount++;welded.set(key,id);}
  weldedIds[i]=id;
 }
 const edgeCounts=new Map(),edgeDirections=new Map(),triangles=new Set();
 let degenerateTriangles=0,duplicateTriangles=0,validTriangles=0;
 const addEdge=(a,b)=>{const k=a<b?a+':'+b:b+':'+a;edgeCounts.set(k,(edgeCounts.get(k)||0)+1);edgeDirections.set(k,(edgeDirections.get(k)||0)+(a<b?1:-1));};
 for(let i=0;i+2<source.length;i+=3){
  const tri=source.slice(i,i+3);
  if(!tri.every(validVertex)){issues.push({code:'invalid_triangle_indices',triangle:i/3,indices:tri});continue;}
  const [a,b,c]=tri,wa=weldedIds[a],wb=weldedIds[b],wc=weldedIds[c];
  if(wa===wb||wb===wc||wc===wa){degenerateTriangles++;issues.push({code:'degenerate_triangle',triangle:i/3,reason:'coincident_vertices_after_weld'});continue;}
  const ax=positions[a*3],ay=positions[a*3+1],az=positions[a*3+2];
  const bx=positions[b*3],by=positions[b*3+1],bz=positions[b*3+2];
  const cx=positions[c*3],cy=positions[c*3+1],cz=positions[c*3+2];
  const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;
  const crossX=uy*vz-uz*vy,crossY=uz*vx-ux*vz,crossZ=ux*vy-uy*vx;
  const area2=Math.hypot(crossX,crossY,crossZ);
  if(!Number.isFinite(area2)||area2<=areaEpsilon){degenerateTriangles++;issues.push({code:'degenerate_triangle',triangle:i/3,reason:'zero_area'});continue;}
  validTriangles++;
  const canonical=key3(wa,wb,wc);
  if(triangles.has(canonical)){duplicateTriangles++;issues.push({code:'duplicate_triangle',triangle:i/3,vertices:tri});}
  else triangles.add(canonical);
  addEdge(wa,wb);addEdge(wb,wc);addEdge(wc,wa);
 }
 let openEdges=0,nonManifoldEdges=0,inconsistentWindingEdges=0;
 for(const [edge,count] of edgeCounts){if(count===1)openEdges++;else if(count>2)nonManifoldEdges++;else if(count===2&&edgeDirections.get(edge)!==0)inconsistentWindingEdges++;}
 if(openEdges)issues.push({code:'open_edges',count:openEdges});
 if(nonManifoldEdges)issues.push({code:'non_manifold_edges',count:nonManifoldEdges});
 if(inconsistentWindingEdges)issues.push({code:'inconsistent_winding_edges',count:inconsistentWindingEdges});
 return {status:issues.length?'failed':'passed',vertexCount,weldedVertexCount,triangleCount:Math.floor(source.length/3),validTriangles,openEdges,nonManifoldEdges,inconsistentWindingEdges,duplicateTriangles,degenerateTriangles,weldEpsilon:epsilon,issues};
}
