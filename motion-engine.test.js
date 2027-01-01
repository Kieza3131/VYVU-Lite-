const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');vm.runInThisContext(fs.readFileSync('index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1]);const e=VYVU_LITE,d=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
let results=[],frames=0,failures=[];
for(let params of [{fatMass:6},{fatMass:14},{fatMass:55},{fatMass:90},{frame:'female',fatMass:55},{muscle:75,fatMass:14}]){
 let b=e.build({...e.presets.balanced,...params}),r=b.rig,rig=e.motionRig(b);assert(rig.bones.length>=30);assert(rig.bones.every((n,i)=>!n.parent||rig.bones.slice(0,i).some(p=>p.name===n.parent)));
 for(let category of ['calisthenic','machine','cable','cardio'])for(let i=0;i<e.workoutCatalog[category].length;i++){let def=e.workoutCatalog[category][i];let opts=def.attachments||def.positions||['auto'];for(let style of opts){let g=e.stationGrip(category,i,'auto',style),prev=null,att=null,maxGap=0,maxWrist=0,maxStep=0,maxFoot=0;
  for(let j=0;j<=120;j++){let dt=1/30,q=e.stationPose(b,category,i,g,Math.min(j/90,1),0,0);if(category==='cable'||q.key==='rower'){att=e.cableAttachmentStep(b,q,att,dt);e.aimStationHands(b,q)}e.solveMotionContacts(b,q,prev,dt,{load:60});
   for(let k=0;k<2;k++){let c=q.motion.contacts[k],p=c.pose,S=e.transform(p.upper,r.shoulder),E=e.transform(p.upper,r.elbow),G=e.transform(p.fore,r.grip);assert(c.grip.every(Number.isFinite)&&p.upper.every(Number.isFinite));assert(Math.abs(d(S,E)-d(r.shoulder,r.elbow))<1e-5);assert(Math.abs(d(E,G)-d(r.elbow,r.grip))<1e-5);
    if(c.locked){maxGap=Math.max(maxGap,c.error);if(j>95)maxWrist=Math.max(maxWrist,c.wristError)}
    if(prev)maxStep=Math.max(maxStep,e.armDelta(prev.arms[k].pose.upper,p.upper).angle);
    if(q.config.feet&&!q.config.yaw&&!q.config.roll&&q.key!=='pullup'&&q.key!=='dip')maxFoot=Math.max(maxFoot,d(q.config.feet[k],q.frame.legs[k].ankle));
   }prev=q;frames++;
  }
  assert(prev.motion.gripError<.025,def.key+' final requested grip '+prev.motion.gripError);assert(e.motionSkeleton(b,prev).every(n=>n.world.every(Number.isFinite)),'solved skeleton landmarks');let row={params,category,key:def.key,style,maxGap,maxWrist,maxStep,maxFoot};results.push(row);if(maxGap>.03||maxStep>.8)failures.push(row);
 }}
 // Load is part of the same suspension integrator, not a visual-only parameter.
 let g=e.stationGrip('calisthenic',0),end=[];for(let load of [0,100]){let prev=null;for(let j=0;j<60;j++){let q=e.stationPose(b,'calisthenic',0,g,1,0,0);prev=e.solveMotionContacts(b,q,prev,1/60,{load});}end.push(prev)}
 assert(d(Array.from(end[0].frame.M.slice(12,15)),Array.from(end[1].frame.M.slice(12,15)))>.003);assert(end[1].motion.suspension.force>end[0].motion.suspension.force);
}
let b=e.build(e.presets.balanced),g=e.stationGrip('calisthenic',0,'overhand','wide'),n=e.stationGrip('calisthenic',0,'underhand','close'),old=e.stationPose(b,'calisthenic',0,g,1),next=e.stationPose(b,'calisthenic',0,n,1);for(let j=0;j<=40;j++){let q=e.stationRegrip(b,old,next,j/40);assert(Math.max(...q.grasp)>.98,'one hand stays attached during suspended regrip')};
console.log('Motion V2',{cases:results.length,frames,flags:failures.length,maxGap:Math.max(...results.map(x=>x.maxGap)),maxStep:Math.max(...results.map(x=>x.maxStep)),maxWrist:Math.max(...results.map(x=>x.maxWrist)),maxFoot:Math.max(...results.map(x=>x.maxFoot))});console.log(failures.sort((a,b)=>b.maxGap-a.maxGap).slice(0,20));if(process.env.VYVU_MOTION_OUTPUT)fs.writeFileSync(process.env.VYVU_MOTION_OUTPUT,JSON.stringify(results));
