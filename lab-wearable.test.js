/* Run with node lab-wearable.test.js — fitted surfaces, palm orientation and hang geometry. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8'),script=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(x=>x.includes('stationPose'));vm.runInThisContext(script);const e=VYVU_LITE;
let tested=0;for(let fatMass of [6,14,55,90]){
 const b=e.build({...e.presets.balanced,fatMass});
 for(const kind of ['vest','belt']){let m=e.clothingFit(b,kind);assert(m.positions.every(Number.isFinite));assert(m.indices.every(i=>i<m.positions.length/3));for(let i=0;i<m.positions.length;i+=3){let [x,y,z]=m.positions.slice(i,i+3);assert(Math.hypot(x,z)>=e.clothingRadius(b,y,Math.atan2(x,z))+.008,kind+' radial clearance')}}
 for(const side of [1,-1]){for(const axis of [[0,0,1],[0,1,0]]){let w=axis[1]?[side*.2,0,-.05]:[side*.2,-.05,0],g=[side*.2,0,0],Z=e.handBasis(w,g,axis,side,'neutral',true).Z;assert(Z[0]*-side>.99,'neutral palms')}}
 let q=e.stationPose(b,'calisthenic',0,e.stationGrip('calisthenic',0),1,0);
 assert(q.frame.legs.every(v=>v.ankle[1]>.15),'feet suspended');
 for(let i=0;i<2;i++){let S=b.rig.shoulder,H=e.transform(q.frame.M,[(i?-1:1)*S[0],S[1],S[2]]),length=Math.hypot(...q.hands[i].map((v,j)=>v-H[j]));assert(length/q.plan.L>.94,'extended hang')}
 let state=e.beltPose(b,q.frame.M,10,null,.016),light=state.point[1];for(let j=0;j<120;j++)state=e.beltPose(b,q.frame.M,100,state,.016);assert(light-state.point[1]>.07,'heavy belt sags more');let masses=e.wearablePlateMasses(100),mesh=e.beltAccessoryMesh(state,masses);assert.equal(masses.reduce((a,v)=>a+v,0),100);assert.equal(mesh.plateParts.length,5);assert(mesh.positions.every(Number.isFinite));assert(mesh.indices.every(i=>i<mesh.positions.length/3));assert.deepEqual(mesh.chainRoute[0],state.anchors[0]);assert.deepEqual(mesh.chainRoute.at(-1),state.anchors[1]);assert(state.sag>.8);let rest=state.point.slice(),M=q.frame.M.slice();M[12]+=.12;state=e.beltPose(b,M,100,state,.016);assert(Math.abs(state.point[0]-rest[0])<.12,'inertia');for(let j=0;j<120;j++)state=e.beltPose(b,M,100,state,.016);assert(Math.abs(state.point[0]-rest[0]-.12)<.025,'settles after moving');
 tested++;
}
console.log('Wearable & hanging rig PASS',tested,'body sizes');
