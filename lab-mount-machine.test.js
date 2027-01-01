/* Numerical regression for mount phases and load-bearing machine joints. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
vm.runInThisContext(fs.readFileSync('index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1]);const e=VYVU_LITE;
let mounts=0,machines=0,maxCatch=0,maxStep=0;
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
for(let fatMass of [6,14,55,90]){
 let b=e.build({...e.presets.balanced,fatMass});
 for(let style of ['auto','close','wide','neutral','mixed','commando','rings']){
  let g=e.stationGrip('calisthenic',0,'auto',style==='commando'?'close':style);g.labStyle=style;if(style==='neutral'||style==='rings')g.mode='neutral';if(style==='rings')g.labRings=true;
  const pose=t=>e.stationPose(b,'calisthenic',0,g,t,0),stand=pose(.30),preload=pose(.46),launch=pose(.55),air=pose(.65),catchPose=pose(.72),end=pose(1);
  assert(preload.config.drop>.12,'visible countermovement');assert(preload.frame.legs.every((v,i)=>Math.abs(v.ankle[1]-stand.frame.legs[i].ankle[1])<.025),'planted preload');
  assert(air.frame.legs.every((v,i)=>v.ankle[1]>launch.frame.legs[i].ankle[1]+.06),'two-foot airborne phase');assert(!air.attached&&air.closed<.05,'open before catch');assert(catchPose.attached&&catchPose.closed>.98,'grasp at catch');assert(end.frame.legs.every(v=>v.ankle[1]>.15),'suspended end');
  for(let q of [catchPose,end])for(let i=0;i<2;i++)maxCatch=Math.max(maxCatch,dist(q.hands[i],q.handles[i]));
  let last=pose(0);for(let k=1;k<=240;k++){let q=pose(k/240),d=dist(Array.from(q.frame.M.slice(12,15)),Array.from(last.frame.M.slice(12,15)));maxStep=Math.max(d,maxStep);assert(d<.045,'no torso teleport');last=q}mounts++;
 }
 for(let i=0;i<4;i++)for(let stack of [false,true]){
  let g=e.stationGrip('machine',i);g.labStack=stack;
  let prior=null;for(let rep of [0,.25,.5,.75,1]){let q=e.stationPose(b,'machine',i,g,1,rep),m=e.stationGeometry(b,q,80);assert(m.positions.every(Number.isFinite));assert(m.indices.every(i=>i<m.positions.length/3));
   if(i<3){assert.equal(m.mechanics.joints.length,2);for(let j of m.mechanics.joints){assert(dist(j.pivot,j.bearing)<.20);assert(dist(j.pivot,j.axle[1])<.08);assert(dist(j.bearing,j.axle[0])<.08);assert(j.frameRoot[1]<.10);assert(dist(j.lever[0],j.pivot)<1e-6)}if(prior)for(let k=0;k<2;k++)assert(dist(prior.joints[k].bearing,m.mechanics.joints[k].bearing)<1e-6,'stationary bearing');}
   else{assert.equal(m.mechanics.rails.length,2);for(let r of m.mechanics.rails){let delta=r.end.map((v,j)=>v-r.start[j]),p=r.carriage.map((v,j)=>v-r.start[j]),t=p.reduce((a,v,j)=>a+v*delta[j],0)/delta.reduce((a,v)=>a+v*v,0);assert(t>=-.001&&t<=1.001,'carriage stays on rail');assert(dist(r.carriage,r.start.map((v,j)=>v+t*delta[j]))<1e-6)}}
   prior=m.mechanics;machines++;
  }
 }
}
assert(maxCatch<.045,'catch gap');console.log('Mount & machine PASS',{mounts,machines,maxCatch:+maxCatch.toFixed(4),maxFrameTranslation:+maxStep.toFixed(4)});
