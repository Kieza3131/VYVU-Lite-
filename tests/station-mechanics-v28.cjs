const fs=require('fs'),vm=require('vm'),assert=require('assert');vm.runInThisContext(fs.readFileSync(__dirname+'/../index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1]);
const E=VYVU_LITE,dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));let checks=0,issues=[],minLift=Infinity,minHorn=Infinity;
for(let sex of ['male','female'])for(let preset of ['skinny','slim','balanced','muscular','power','fuller']){
 let b=E.build({frame:sex,height:174,...E.presets[preset]});
 for(let category of ['cable','machine','calisthenic'])for(let [i,d] of E.workoutCatalog[category].entries())for(let pos of E.stationGrip(category,i).positions){
 let g=E.stationGrip(category,i,'auto',pos),get=(u,p,load=100)=>{let q=E.stationPose(b,category,i,g,u,p),m=E.stationGeometry(b,q,load);return {q,m,...m.mechanics}},A=get(1,0),B=get(1,1),C=get(0,0);
 function check(ok,what){checks++;if(!ok)issues.push([sex,preset,d.key,pos,what])}
 if(category==='cable'){
  check(A.cables.length===(d.key==='fly'?2:1),'separate stacks');
  for(let [j,c] of B.cables.entries()){let a=A.cables[j],r=C.cables[j],lift=c.lift-a.lift;minLift=Math.min(minLift,lift);check(lift>.025,'working stroke raises plates '+lift.toFixed(3));check(r.lift<.005,'dock unloaded');check(Math.abs(c.lift-Math.max(0,c.payout/c.ratio))<1e-6,'payout ratio');check(c.stackTop<1.85,'stack within guide');}
 }
 if(category==='machine'){
  check(B.horns.length===2,'bilateral horns');for(let [j,h] of B.horns.entries()){let a=A.horns[j],lift=h.center[1]-a.center[1];minHorn=Math.min(minHorn,lift);check(lift>.012,'horn rises '+lift.toFixed(3));check(h.count===3&&Math.abs(h.load-50)<1e-6,'load split and plate mass');if(h.pivot){check(Math.abs(dist(h.center,h.pivot)-dist(a.center,a.pivot))<1e-5,'rigid lever radius');check(dist(h.grip,B.q.hands[j])<.035,'hand/lever contact')}}
 }
 if(d.key==='pullup'){for(let p of [0,.25,.5,.75,1]){let q=E.stationPose(b,category,i,g,1,p);check(q.hands.every((h,k)=>dist(h,A.q.ideal[k])<.02),'fixed bar grip');let head=E.transform(q.frame.M,[0,1.22,0]);check(head[2]+.09<q.plan.barZ,'head remains behind bar');}}
 if(d.key==='pushup'){check(A.q.frame.legs.every((x,j)=>dist(x.ankle,B.q.frame.legs[j].ankle)<.025),'planted feet');}
 }
}
console.log(JSON.stringify({checks,minLift,minHorn,issues},null,2));assert.equal(issues.length,0);
