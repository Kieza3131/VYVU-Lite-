const fs=require('fs'),vm=require('vm'),assert=require('assert');
vm.runInThisContext(fs.readFileSync(__dirname+'/../index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1]);const e=VYVU_LITE;
// Compatibility, dedicated EZ handle bends, and continuous shoulder skin rotation.
assert.deepEqual(e.exerciseGear[1],[1,2]);assert.deepEqual(e.exerciseGear[3],[1,3]);
assert.deepEqual(e.gripOptions(5,1).types,['auto']);assert.deepEqual(e.gripOptions(3,1).types,['auto']);assert.deepEqual(e.gripOptions(2,1).types,['auto']);assert.deepEqual(e.gripOptions(2,2).types,['auto']);assert.equal(e.gripSelection(3,1,'underhand','auto').mode,'overhand');assert.equal(e.gripSelection(2,1,'overhand','auto').mode,'tricepsauto');
assert.deepEqual(e.gripOptions(4,3).positions,['auto']);
for(let id=1;id<=8;id++)for(let k of e.exerciseGear[id]){let q=e.gripOptions(id,k);if(k!==1)assert(!q.positions.includes('neutral'));else assert.equal(e.gripSelection(id,k,'underhand','neutral').type,'auto')}
let b=e.build({frame:'male',height:174,...e.presets.balanced}),a=e.equipmentSpec('ez',40),d=e.equipmentSpec('ez',40);e.configureGrip(a,1,'underhand','close');e.configureGrip(d,1,'underhand','wide');let w=e.formGripX(b,a,1)*2;e.equipmentMesh(a,w,b.rig.hand);e.equipmentMesh(d,w,b.rig.hand);assert.deepEqual(a.shaft,d.shaft);assert(a.gripX<d.gripX);assert(e.shaftAt(a,a.gripX).axis[1]*e.shaftAt(d,d.gripX).axis[1]<0);
let prev=null;for(let i=0;i<=60;i++){let a=(150+i)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),q=e.rotationAxisAngle([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1]);assert(q.angle<=Math.PI);let t=Math.max(0,Math.min(1,(q.angle-2.70)/.40)),w=1-t*t*(3-2*t),v=q.axis.map(x=>x*q.angle*w);if(prev)assert(Math.hypot(...v.map((x,k)=>x-prev[k]))<.21);prev=v}
let n=0,bad=[],prep=[],maxJump=0,maxOverlap=0;
// Every supported grip and gear on representative presets; 12 presets covered by cohesion.cjs.
for(let sex of ['male','female'])for(let preset of ['skinny','balanced','muscular','fuller']){
 let b=e.build({frame:sex,height:174,...e.presets[preset]});
 for(let id=1;id<=8;id++)for(let k of e.exerciseGear[id])for(let load of [40,160,500])for(let pos of e.gripOptions(id,k).positions)for(let type of e.gripOptions(id,k,pos).types){
 let sp=e.equipmentSpec(e.equipmentTypes[k],load),g=e.configureGrip(sp,id,type,pos);let width=2*Math.max(b.rig.shoulder[0]*.65,Math.min(b.rig.shoulder[0]+.19,e.formGripX(b,sp,id)*(k===2?1:sp.gripScale)));e.equipmentMesh(sp,width,b.rig.hand);
 let F=e.loadedFrame(b,sp,id,0),ground=k===1?e.formFloor(b,sp).points.map(p=>({pos:p.map((v,j)=>v+(j===2&&[5,7].includes(id)?e.benchDumbbellZ(b):0)),axis:id===3&&g.mode!=='neutral'?[1,0,0]:[0,0,1],up:[0,1,0]})):id===4?[e.squatAttachment(b,sp,F)]:e.rackBar(b,sp,id)?[e.rackBar(b,sp,id)]:[],st=e.stationMesh(id,sp,ground,b),c=e.motionClip(b,sp,id,g.mode,st,12),peak=0,env=0,grip=0,jump=0,last=null;
 for(let j=0;j<=16;j++){let p=j/16,F=e.motionFrame(b,sp,id,p),A=e.exerciseArms(b,sp,id,p,F),O=e.motionSample(c,p).objects,V=e.motionValidation(b,sp,F,A,O,st);assert(O.every(o=>o.pos.every(Number.isFinite)));peak=Math.max(peak,V.error);env=Math.max(env,V.env);grip=Math.max(grip,V.grip);if(id===3&&k===1)assert(O.every(o=>Math.abs(e.equipmentFrame(o)[1])<.001));if(id===5&&k===1)assert(O.every(o=>Math.abs(e.equipmentFrame(o)[1])<.001));if(last)jump=Math.max(jump,...O.map((o,i)=>Math.hypot(...o.pos.map((x,k)=>x-last[i].pos[k]))));last=O;n++}
 if(peak>.025||env>.012||grip>.025||jump>.12)bad.push({sex,preset,id,k,load,type,pos,peak,env,grip,jump});
 // Focused pickup and put-down use same path in reverse. Include both bench modes.
 if(id===5&&k===1&&load<=160){let clip=e.setupClip(b,sp,id,g.mode,st,c,ground),d=0,prev=null;for(let t=0;t<=clip.duration;t+=1/60){let q=e.setupSample(clip,t);for(let i=0;i<q.objects.length;i++){let o=q.objects[i];assert(e.equipmentFrame(o).every(Number.isFinite));if(t>=.9)d=Math.max(d,e.compoundBodyContact(sp,o,e.bodyHulls(b,q.frame))?.depth||0);if(prev)maxJump=Math.max(maxJump,Math.hypot(...o.pos.map((x,k)=>x-prev[i].pos[k])))}prev=q.objects}maxOverlap=Math.max(maxOverlap,d);if(d>.035)prep.push({sex,preset,load,pos,d})}
 }
 console.log('profile',sex,preset,n,bad.length,prep.length)
}
console.log(JSON.stringify({n,bad,prep,maxJump,maxOverlap},null,2));
// Clearance exceptions must fail the regression gate.
assert(maxJump<.065);assert.equal(bad.length,0);assert.equal(prep.length,0);
