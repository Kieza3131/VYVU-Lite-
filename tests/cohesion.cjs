const fs=require('fs'),vm=require('vm'),assert=require('assert');vm.runInThisContext(fs.readFileSync(__dirname+'/../index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1]);const e=VYVU_LITE;
function wp(p,sign,M){let f=new Float32Array(p.fore),x=[f[0]*sign,f[1],f[2]];for(let i=0;i<3;i++)f[i]=(M[i]*x[0]+M[i+4]*x[1]+M[i+8]*x[2])*(i===0?sign:1);return {...p,fore:f}}
function get(b,sp,id,p,F){let a=e.exerciseArms(b,sp,id,p,F),r=e.exercisePoint(b,a[0].pose,1,F.M),l=e.exercisePoint(b,a[1].pose,-1,F.M),wr=e.exercisePoint(b,a[0].pose,1,F.M,true),wl=e.exercisePoint(b,a[1].pose,-1,F.M,true),mode=id===1?'underhand':sp.type==='dumbbells'&&[2,3,4,7,8].includes(id)?'neutral':'overhand',o=e.equipmentInstances(sp,r,l,a[0].curl,mode,{wr,wl,pose:wp(a[0].pose,1,F.M),poseL:wp(a[1].pose,-1,F.M),curlL:a[1].curl});return {a,o}}
function frame(b,sp,id,p,s){let f=e.loadedFrame(b,sp,id,p,s);return id===4&&sp.type!=='dumbbells'?e.shiftFrame(f,.24):f}
let N=0,bad=0,freeze=0,maxErr=0,maxEnv=0,maxGrip=0,issues={};
for(let sex of ['male','female'])for(let preset of ['skinny','slim','balanced','muscular','power','fuller']){let b=e.build({frame:sex,height:174,...e.presets[preset]});for(let id=1;id<=8;id++)for(let k of e.exerciseGear[id])for(let load of [40,160,500]){
 let sp=e.equipmentSpec(e.equipmentTypes[k],load);sp.exerciseId=id;let mesh=e.equipmentMesh(sp,e.formGripX(b,sp,id)*2,b.rig.hand);assert(mesh.colliders.length>0);
 let start=frame(b,sp,id,0),initial=get(b,sp,id,0,start),rack=e.rackBar(b,sp,id);let station=e.stationMesh(id,sp,k===1?[]:rack?[rack]:initial.o,b);
 let previous=null,stuck=0;
 for(let j=0;j<=8;j++){let p=j/8,F=frame(b,sp,id,p),{a,o}=get(b,sp,id,p,F),h=e.bodyHulls(b,F);let result=e.solveHeldGroup(b,sp,F,a,o,[true,true],station,previous,1/60,false);N++;let error=result.error,env=0,grip=0;result.objects.forEach((q,i)=>{env=Math.max(env,e.environmentContact(sp,q,station.rack,station.benchBoxes,k===1?result.objects.filter((_,j)=>j!==i):[])?.depth||0);grip=Math.max(grip,e.gripConstraint(b,sp,result.frame,result.arms,q,[true,true],i).depth)});maxErr=Math.max(maxErr,error);maxEnv=Math.max(maxEnv,env);maxGrip=Math.max(maxGrip,grip);if(error>.02||env>.01||grip>.025){if(bad<32)console.log('FAIL',sex,preset,id,k,load,p, error.toFixed(3),env.toFixed(3),grip.toFixed(3),result.objects.map((q,i)=>e.environmentContact(sp,q,station.rack,station.benchBoxes,k===1?result.objects.filter((_,j)=>j!==i):[])?.kind));bad++;let key=[id,k,load].join('/');issues[key]=(issues[key]||0)+1}if(previous&&result.frame===previous.frame)stuck++;previous=result
 }
 if(stuck>=6){freeze++;console.log("FROZEN",sex,preset,id,k,load,stuck)}
 }
}
console.log(JSON.stringify({N,bad,freeze,maxErr,maxEnv,maxGrip,issues},null,2));assert.equal(bad,0,'nominal pose clearance / attachment regression');assert.equal(freeze,0,'nominal exercise stalled');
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
