/* Exercise path, continuous elbow-plane and wearable anchor regression. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
vm.runInThisContext(fs.readFileSync('index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1]);const e=VYVU_LITE;
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
let worst=0,maxLock=0,paths=0,frames=0,idles=0;
for(let profile of [{fatMass:6},{fatMass:14},{fatMass:55},{fatMass:90},{frame:'female',fatMass:55},{muscle:75,fatMass:14}]){
 let b=e.build({...e.presets.balanced,...profile}),r=b.rig;
 function check(p,old){assert(p.upper.every(Number.isFinite)&&p.fore.every(Number.isFinite));let S=e.transform(p.upper,r.shoulder),E=e.transform(p.upper,r.elbow),G=e.transform(p.fore,r.grip);assert(dist(S,r.shoulder)<1e-5);assert(Math.abs(dist(E,S)-dist(r.elbow,r.shoulder))<1e-5);assert(Math.abs(dist(E,G)-dist(r.elbow,r.grip))<1e-5);if(old){let delta=e.armDelta(old.upper,p.upper).angle;worst=Math.max(worst,delta);assert(delta<.65,'abrupt shoulder rotation '+delta)}frames++}
 for(let [id,gear] of [[2,'dumbbells'],[2,'ez'],[6,'dumbbells'],[6,'olympic']]){
  let s=e.equipmentSpec(gear,20);e.configureGrip(s,id);let F=e.motionFrame(b,s,id,0),prev=[null,null];
  // Includes ascending and descending paths at 60Hz, with the same hard anchor correction used by the live renderer.
  for(let j=0;j<=180;j++){let phase=(1-Math.cos(j/180*Math.PI*2))*.5;F=e.motionFrame(b,s,id,phase);let A=e.exerciseArms(b,s,id,phase,F);for(let i=0;i<2;i++){let raw=A[i].pose,p=e.stableLift(r,prev[i],raw,1/60,true),gap=dist(e.transform(p.fore,r.grip),e.transform(raw.fore,r.grip));maxLock=Math.max(maxLock,gap);assert(gap<.001,'locked grip drift');check(p,prev[i]);prev[i]=p}}
  paths++;
 }
 // A deliberately near-straight pole reversal: transport the bend plane, never flip at a singularity.
 let prev=null,S=r.shoulder,L=dist(S,r.elbow)+dist(r.elbow,r.grip);
 for(let j=0;j<=120;j++){let t=j/120,pole=[Math.cos(t*Math.PI*2),0,Math.sin(t*Math.PI*2)],raw=e.armIK(r,[S[0]+.02,S[1]+L*.97,S[2]+.02],pole),p=e.stableLift(r,prev,raw,1/60,true);check(p,prev);prev=p}
 paths++;
 // Verify actual idle movement progress instead of a forever-locked previous sample.
 let rest=e.idleRest(b,0,0,0,1),previous=rest,state={};for(let j=0;j<=120;j++){let u=Math.min(1,j/60);previous=e.idleJoint(b,state,previous,rest,[-.22,-.32,.56],[1,-.35,-.25],u,1/60,1);assert(previous.upper.every(Number.isFinite))}
 assert(e.armDelta(rest.upper,previous.upper).angle>.20,'idle gesture frozen');idles++;
 let q=e.stationPose(b,'calisthenic',0,e.stationGrip('calisthenic',0),1,0),stateB=e.beltPose(b,q.frame.M,80,null,.016),mesh=e.beltAccessoryMesh(stateB,e.wearablePlateMasses(80));
 assert(dist(mesh.chainRoute[0],stateB.anchors[0])<1e-8&&dist(mesh.chainRoute.at(-1),stateB.anchors[1])<1e-8);assert(dist(stateB.pivot.map((v,i)=>v-(stateB.anchors[0][i]+stateB.anchors[1][i])/2),[0,0,0])<1e-8);assert(stateB.point[1]<stateB.pivot[1]-.10);
 let span=stateB.anchors[1].map((v,i)=>v-stateB.anchors[0][i]);assert(dot(span,mesh.boreAxis)>0,'bore between both belt mounts');
 let side=e.extendedLabPose(b,{mode:'overhand',position:'standard',labSpec:{profile:'sidePlank',station:'floor',gear:'none',visible:true,load:0}},1,0);let elbow=e.transform(side.arms[1].pose.upper,r.elbow);elbow[0]*=-1;elbow=e.transform(side.frame.M,elbow);assert(elbow[1]>.025&&elbow[1]<.10,'forearm support grounded');assert(side.hands.every((v,i)=>dist(v,side.handles[i])<.012),'side plank contacts');let m=e.stationGeometry(b,q,0);for(let mode of ['close','standard','wide','neutral','commando'])assert(m.mechanics.gripZones.some(v=>v.style===mode));
}
let a=e.build({...e.presets.balanced,fatMass:14}),m=e.morphGeometry(e.morphPlan(a),{...e.presets.balanced,fatMass:65});assert(m.collider.profile!==a.collider.profile,'refit live contact envelope');assert(e.torsoFront(m,.76)>e.torsoFront(a,.76),'live abdomen growth in collision mesh');
console.log('Arm continuity PASS',{paths,frames,idles,maxStepRadians:+worst.toFixed(4),maxLockedGripError:+maxLock.toFixed(6)});
