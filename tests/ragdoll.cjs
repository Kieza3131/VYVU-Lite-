const fs=require('fs'),vm=require('vm'),assert=require('assert');
vm.runInThisContext(fs.readFileSync(__dirname+'/../index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1]);
const e=VYVU_LITE;
let worst=0,n=0;
for(const frame of ['male','female'])for(const name of ['skinny','slim','balanced','muscular','power','fuller']){
 const b=e.build({frame,height:174,...e.presets[name]});
 for(const id of [5,7]){const F=e.exerciseFrame(b,id,0),pad=e.benchLayout(b),fit=e.benchFit(b,F.M);const err=Math.max(...fit.lo.map(x=>Math.abs(x-pad.top)));worst=Math.max(worst,err);n++;assert(err<.025,'bench torso support '+frame+'/'+name+' '+err);}
 if(['skinny','balanced','fuller'].includes(name)){
   const sp=e.equipmentSpec('dumbbells',40);e.equipmentMesh(sp,.5);const F=e.exerciseFrame(b,0,0),A=e.exerciseArms(b,sp,0,0,F),q=e.createRagdoll(b,F,A),initial=q.p.map(v=>v.slice());
   assert(q.radius.every(x=>Number.isFinite(x)&&x>0));e.ragdollImpulse(q,{point:[0,1,0],normal:[-1,0,0],impulse:40});
   for(let i=0;i<420;i++)e.stepRagdoll(q,1/60,sp,[],[],1);
   const error=Math.max(...q.links.map(([a,b,L])=>Math.abs(Math.hypot(...q.p[a].map((x,k)=>x-q.p[b][k]))-L)));
   assert(q.p.every((p,i)=>p.every(Number.isFinite)&&p[1]>=q.radius[i]-.001));assert(error<.045,'joint extension error '+error);assert(Math.abs(q.p[5][1]-initial[5][1])>.25,'head did not fall');assert(e.ragdollPose(q).frame.M.every(Number.isFinite));console.log('ragdoll',frame,name,'nodes',q.p.length,'jointError',error.toFixed(4),'sleep',!q.active);
 }
}
console.log('bench contact',n,'worst gap',worst.toFixed(5));
