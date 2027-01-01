/* Run with node lab-setup.test.js. Tests setup mathematics, not visual contact. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8'),script=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(x=>x.includes('stationPose'));
vm.runInThisContext(script);const e=globalThis.VYVU_LITE;
const finite=x=>Array.from(x).every(Number.isFinite);
let scenarios=0,samples=0,maxGap=0;
for(const fatMass of [6,14,55,90]){
 const body=e.build({...e.presets.balanced,fatMass});
 for(const [cat,items] of Object.entries(e.workoutCatalog)){
  if(cat==='free'||cat==='lab')continue;
  for(const [index,d] of items.entries()){
   if(d.key==='sideplank')continue;
   let choices=[e.stationGrip(cat,index)];
   if(d.key==='pullup')for(const style of ['close','wide','neutral','mixed','commando']){let g=e.stationGrip(cat,index,'overhand',style==='commando'?'close':style);g.labStyle=style;if(style==='neutral')g.mode='neutral';choices.push(g)}
   if(cat==='cable')for(const pos of d.attachments)choices.push(e.stationGrip(cat,index,'auto',pos));
   for(const g of choices){
    let state=null,previous=null;
    const duration=d.key==='pullup'?2.45:d.key==='treadmill'?2.6:d.seated?3.2:2.7,steps=Math.ceil(duration*60);
    for(let k=0;k<=steps+60;k++){
     let q=e.stationPose(body,cat,index,g,Math.min(1,k/steps),0,0);
     if(cat==='cable'||d.key==='rower'){state=e.cableAttachmentStep(body,q,state,1/60);if(q.attached)e.aimStationHands(body,q)}
     q=e.stabilizeStation(body,q,previous,1/60);previous=q;
     assert(q.hands.every(finite),d.key+' hand');assert(finite(q.frame.M),d.key+' frame');assert(q.arms.every(a=>finite(a.pose.upper)&&finite(a.pose.fore)),d.key+' arm');
     if(k===steps+60){const m=e.stationGeometry(body,q,20);assert(finite(m.positions),d.key+' mesh');assert(finite(m.normals),d.key+' normals');assert(m.indices.every(i=>i<m.positions.length/3),d.key+' indices');if(q.handles.length===2){const gap=Math.max(...q.handles.map((h,i)=>Math.hypot(...h.map((v,j)=>v-q.hands[i][j]))));if(q.motion.contacts.some(c=>c.requested))maxGap=Math.max(maxGap,gap);assert(q.motion.gripError<.025,d.key+' final locked grip')}}
     samples++;
    }
    scenarios++;
   }
   if(d.key==='pullup'){let a=e.stationPose(body,cat,index,e.stationGrip(cat,index,'overhand','wide'),1,0),g=e.stationGrip(cat,index,'underhand','close');g.labStyle='commando';let b=e.stationPose(body,cat,index,g,1,0);for(let k=0;k<=20;k++){let q=e.stationRegrip(body,a,b,k/20);assert(q.hands.every(finite),'regrip hand');assert(finite(q.frame.M),'regrip torso')}}
  }
 }
}
console.log('Workout Lab setup PASS',{scenarios,samples,maxGap:+maxGap.toFixed(4)});
