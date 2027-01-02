/* Run with: node mesh-audit.test.js */
'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const engine=html.match(/<script>([\s\S]*?)<\/script>/)[1];vm.runInThisContext(engine);
require('./mesh-sourced.js');require('./mesh-gallery.js');
const report={models:0,triangles:0,covered:0,clipped:0,discarded:0,peakVertices:0};
const areaVector=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
for(const m of VYVU_MESH_REGISTRY){
 const g=m.make(),p=g.positions,n=g.normals,c=g.colors,I=g.indices;
 assert(p.length&&I.length&&p.length===n.length&&p.length===c.length,m.id+' missing vertex data');
 assert(p.every(Number.isFinite)&&n.every(Number.isFinite)&&c.every(Number.isFinite),m.id+' nonfinite data');
 assert(p.length/3<65536&&I.every(i=>i<p.length/3),m.id+' invalid indices');
 const seen=new Set();
 for(let j=0;j<I.length;j+=3){
  const ids=[I[j],I[j+1],I[j+2]],q=ids.map(i=>Array.from(p.subarray(i*3,i*3+3))),u=q[1].map((x,k)=>x-q[0][k]),v=q[2].map((x,k)=>x-q[0][k]),normal=areaVector(u,v),L=Math.hypot(...normal);
  assert(L>1e-11,m.id+' degenerate triangle');
  assert(!ids.every(i=>normal.reduce((s,x,k)=>s+x*n[i*3+k],0)<-L*.05),m.id+' reversed face');
  const key=q.map(v=>v.map(x=>Math.round(x*1e6)).join(',')).sort().join(';');
  assert(!seen.has(key),m.id+' duplicate face');seen.add(key);
 }
 report.models++;report.triangles+=I.length/3;report.covered+=g.audit.duplicates;report.clipped+=g.audit.clipped;report.discarded+=g.audit.degenerate;report.peakVertices=Math.max(report.peakVertices,p.length/3);
}
assert.equal(report.models,VYVU_MESH_REGISTRY.length);
console.log('VYVU mesh audit PASS',report);
