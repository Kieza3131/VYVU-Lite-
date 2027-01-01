/* Actual runtime rig adapter regression: authored setup clip -> equipment -> final IK -> hand basis. */
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('index.html','utf8');vm.runInThisContext(src.match(/<script>([\s\S]*?)<\/script>/)[1]);const e=VYVU_LITE;
const d=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i])), dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0), col=(m,i)=>Array.from(m.slice(i*4,i*4+3)), angle=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(a,b))));
const profiles=[{fatMass:6},{fatMass:14},{fatMass:55},{fatMass:90},{frame:'female',fatMass:55},{muscle:75,fatMass:14}];let report=[],frames=0;
for(let params of process.env.QUICK?profiles.filter((_,i)=>[1,3].includes(i)):profiles){
 let b=e.build({...e.presets.balanced,...params}),r=b.rig;
 for(let id=1;id<=8;id++)for(let gear of ['dumbbells','olympic','ez']){
  if(!e.exerciseGear[id].includes({dumbbells:1,ez:2,olympic:3}[gear]))continue;
  if(process.env.DB_ONLY&&gear!=='dumbbells')continue;
  for(let mode0 of (process.env.POSITIONS?['close','wide']:process.env.ALL_GRIPS?['auto','underhand','overhand','neutral','close','wide']:['auto'])){
   let s=e.equipmentSpec(gear,+(process.env.LOAD||0)||(gear==='dumbbells'?20:36));e.configureGrip(s,id,['close','wide'].includes(mode0)?'auto':mode0,['neutral','close','wide'].includes(mode0)?mode0:'auto');let mode=s.gripMode||mode0;
   e.equipmentMesh(s,2*e.formGripX(b,s,id),r.hand);let dock=gear==='dumbbells'?e.dumbbellDock(b,s,id):[e.rackBar(b,s,id)||e.squatDock(b,s)];
   if(gear!=='dumbbells'&&id===3){let f=e.loadedFrame(b,s,id,0),a=e.exerciseArms(b,s,id,0,f);dock=e.equipmentInstances(s,e.exercisePoint(b,a[0].pose,1,f.M),e.exercisePoint(b,a[1].pose,-1,f.M),0,mode);}
   let station=e.stationMesh(id,s,dock,b,e.motionFrame(b,s,id,0)),clip=e.motionClip(b,s,id,mode,station,12),setup=e.isFocusedSetup(s,id)?e.setupClip(b,s,id,mode,station,clip,dock):null,duration=e.setupTiming(0,s,id).duration,dt=1/30,previous=null,row={params,id,gear,mode,step:0,fore:0,palm:0,cross:0,grip:0,ready:0,elbow:0};
   let n=Math.ceil((duration+e.walkDuration+1)*30);
   for(let j=0;j<=n;j++){
    let t=j*dt-e.walkDuration,attached=e.setupTiming(t,s,id).attached,q=t<0?e.approachPose(b,s,id,t+e.walkDuration):setup?e.setupSample(setup,Math.min(t,duration)):(gear==='dumbbells'?e.dumbbellSetup:e.barSetup)(b,s,id,Math.min(t,duration));
    let objects=t<0?dock:q.objects||(!attached?dock:e.equipmentInstances(s,e.exercisePoint(b,q.arms[0].pose,1,q.frame.M),e.exercisePoint(b,q.arms[1].pose,-1,q.frame.M),0,mode));
    q=e.solveFreeMotion(b,q.frame,q.arms,objects,s,id,[attached,attached],previous,dt,mode,Math.max(0,t)/duration);
    for(let i=0;i<2;i++){
     let c=q.motion.contacts[i],p=c.pose,g=e.transform(p.fore,r.grip),el=e.transform(p.upper,r.elbow);
     assert([...p.upper,...p.fore,...c.basis.A,...c.basis.Y,...c.basis.Z].every(Number.isFinite));
     assert(Math.abs(d(e.transform(p.upper,r.shoulder),el)-d(r.shoulder,r.elbow))<1e-5);
     if(previous){let old=previous.motion.contacts[i];row.step=Math.max(row.step,e.armDelta(old.pose.upper,p.upper).angle);row.fore=Math.max(row.fore,e.armDelta(old.pose.fore,p.fore).angle);row.palm=Math.max(row.palm,angle(old.basis.Z,c.basis.Z));}
     row.elbow=Math.min(row.elbow,el[0]);if(gear==='dumbbells'){row.cross=Math.min(row.cross,g[0]);if(attached&&c.locked)assert(d(q.objects[i].pos,c.grip)<1e-7);assert(d(c.grip,c.wrist)>0);}
    }if(attached){row.grip=Math.max(row.grip,q.motion.gripError);if(j===n)row.ready=q.motion.gripError;}previous=q;frames++;
   }report.push(row);console.log(JSON.stringify(row));
  }
 }
}
console.log('Summary',report.length,frames,Object.fromEntries(['step','fore','palm','grip','ready'].map(k=>[k,Math.max(...report.map(r=>r[k]))])), 'cross',Math.min(...report.map(r=>r.cross)), 'elbow',Math.min(...report.map(r=>r.elbow)));
assert(report.every(r=>r.step<.36&&r.fore<.65),'arm rotation discontinuity');assert(report.every(r=>r.cross>-.01),'dumbbell arm crosses centreline');assert(report.every(r=>r.palm<.55),'palm flip');assert(report.every(r=>r.ready<.02),'ready grip alignment');
