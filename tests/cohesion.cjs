const fs=require('fs'),vm=require('vm'),assert=require('assert');vm.runInThisContext(fs.readFileSync(__dirname+'/../index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1]);const e=VYVU_LITE;
let n=0,bad=0,max={err:0,grip:0,env:0,tissue:0,jump:0},issues={},worst=[];
for(let sex of ['male','female'])for(let preset of ['skinny','slim','balanced','muscular','power','fuller']){let b=e.build({frame:sex,height:174,...e.presets[preset]});for(let id=1;id<=8;id++)for(let k of e.exerciseGear[id])for(let load of [40,160,500]){
 let sp=e.equipmentSpec(e.equipmentTypes[k],load);sp.exerciseId=id;let mesh=e.equipmentMesh(sp,e.formGripX(b,sp,id)*2,b.rig.hand);
 let F=e.loadedFrame(b,sp,id,0),station=e.stationMesh(id,sp,k===1?[]:id===4?[e.squatAttachment(b,sp,F)]:e.rackBar(b,sp,id)?[e.rackBar(b,sp,id)]:[],b),mode=id===1?'underhand':k===1&&[2,3,4,6,7,8].includes(id)?'neutral':'overhand';
 let clip=e.motionClip(b,sp,id,mode,station,24),prev=null;
 for(let j=0;j<=32;j++){let p=j/32,F=e.motionFrame(b,sp,id,p),A=e.exerciseArms(b,sp,id,p,F),o=e.motionSample(clip,p).objects,v=e.motionValidation(b,sp,F,A,o,station),jump=prev?Math.max(...o.map((q,i)=>Math.hypot(...q.pos.map((x,k)=>x-prev[i].pos[k])))):0;prev=o;n++;for(let k of ['grip','env','tissue'])max[k]=Math.max(max[k],v[k]);max.err=Math.max(max.err,v.error);max.jump=Math.max(max.jump,jump);
 if(v.error>.025||v.env>.012||v.grip>.025||jump>.09){bad++;let key=[id,k,load].join('/');issues[key]=(issues[key]||0)+1;if(worst.length<30)worst.push([sex,preset,id,k,load,p,v.error.toFixed(3),v.env.toFixed(3),v.grip.toFixed(3),jump.toFixed(3)])}
 }
 }console.log('profile',sex,preset,n,bad)}console.log(JSON.stringify({n,bad,max,issues,worst},null,2))

assert.equal(bad,0,'controlled phase clearance, grip reach or travel regression');
for(let type of ['dumbbells','ez','olympic'])for(let load of [40,160,500]){let sp=e.equipmentSpec(type,load);e.equipmentMesh(sp,.5);let item={pos:[0,1.4,0],axis:[1,0,0],up:[0,1,0],vx:0,vy:0,vz:0,spin:.7};let maxFloor=0,peak=0,last=item.pos.slice();for(let j=0;j<360&&!item.done;j++){e.physicalDrop(item,1/60,sp,[],[],[],{gravity:1,bounce:.2,friction:.65});maxFloor=Math.max(maxFloor,e.environmentContact(sp,item)?.depth||0);peak=Math.max(peak,Math.hypot(...item.pos.map((v,k)=>v-last[k])));last=item.pos.slice()}console.log('DROP',type,load,'floor',maxFloor.toFixed(4),'jump',peak.toFixed(3),'settled',!!item.done);assert(maxFloor<.005);assert(peak<.12);assert(item.done,'dropped assembly did not settle')}
// Material controls must change actual integration, not just the display.
{
 const sp=e.equipmentSpec('olympic',40);e.equipmentMesh(sp,.50);
 const item=()=>({pos:[0,1.0,0],axis:[1,0,0],up:[0,1,0],vx:0,vy:0,vz:0,spin:0});
 const zero=item(),normal=item();for(let i=0;i<24;i++){e.physicalDrop(zero,1/60,sp,[],[],[],{gravity:0,bounce:0});e.physicalDrop(normal,1/60,sp,[],[],[],{gravity:1,bounce:0})}
 assert(Math.abs(zero.pos[1]-1)<1e-6,'zero-gravity vertical drift');assert(normal.pos[1]<.70,'gravity has no effect');
 function rebound(bounce){let o=item(),peak=0;for(let i=0;i<100;i++){e.physicalDrop(o,1/60,sp,[],[],[],{gravity:1,bounce,friction:.65});peak=Math.max(peak,o.vy)}return peak}
 assert(rebound(.8)>rebound(0)+.3,'bounce has no effect');
 console.log('PASS gravity=0/100 and restitution');
}
