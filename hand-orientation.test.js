const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const scripts=[...fs.readFileSync('index.html','utf8').matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(s=>s.trim());vm.runInThisContext(scripts[0]);vm.runInThisContext(scripts[1].slice(scripts[1].indexOf('const DesignerCore='),scripts[1].indexOf('const AD='))+';globalThis.D=DesignerCore');
const E=VYVU_LITE,sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>v.map(x=>x/Math.hypot(...v)),dist=(a,b)=>Math.hypot(...sub(a,b)),neg=v=>v.map(x=>-x),assertBasis=(c,i)=>{let {A,Y,Z}=c.basis;assert(Math.abs(dot(cross(A,Y),Z)-(i?1:-1))<.00001);assert(Math.abs(dot(A,Y))<.00001);assert(Math.abs(dot(Z,Y))<.00001);assert(dist(Y,unit(sub(c.grip,c.wrist)))<.00001);let mesh=E.handMesh(c.wrist,c.grip,A,i?-1:1,c.kind,1,.023,true,undefined,0,c.basis);assert(dot(sub(mesh.thumbJoints[0],c.grip),A)>0,'thumb remains on anatomical side')};
const snap=q=>({root:Array.from(q.frame.M),hands:q.handles.map(v=>v.slice()),feet:q.frame.legs.map(v=>v.ankle.slice()),elbows:q.arms.map(a=>a.hint.slice()),knees:q.frame.legs.map(v=>v.pole.slice()),head:[0,0],footYaw:[0,0],footPitch:[0,0],footRoll:[0,0],spine:[[0,0,0],[0,0,0]],twist:[0,0],close:[0,0],anchors:[true,true,false,false],rep:0});
let cases=0,maxFlip=0,maxGap=0,maxRollStep=0,rotations=0;
for(let params of [{fatMass:6},{fatMass:14},{fatMass:55},{fatMass:90},{frame:'female',fatMass:55},{muscle:75,fatMass:14}]){
 let b=E.build({...E.presets.balanced,...params});
 for(let [cat,id] of [['calisthenic',0],['machine',0],['machine',1],['cable',0],['cable',1]]){
  let q=E.stationPose(b,cat,id,E.stationGrip(cat,id,'overhand'),1,0),p=snap(q),modes=[];
  for(let kind of ['overhand','underhand']){
   let a={...q,kinds:[kind,kind]},z={...a,axes:a.axes.map(neg)},o=E.designerPose(b,a,p),flipped=E.designerPose(b,z,p);
   for(let i=0;i<2;i++){let c=o.motion.contacts[i],f=flipped.motion.contacts[i];assertBasis(c,i);assertBasis(f,i);let error=dist(c.basis.Z,f.basis.Z);maxFlip=Math.max(maxFlip,error);assert(error<.001,'unoriented shaft must not flip palm');maxGap=Math.max(maxGap,c.requestedError);cases++}modes.push(o);
  }
  for(let i=0;i<2;i++)assert(dot(modes[0].motion.contacts[i].basis.Z,modes[1].motion.contacts[i].basis.Z)<-.96,'overhand and underhand are opposite palms');
  let manual={...p,handAcross:[neg(modes[0].motion.contacts[0].basis.A),null],handGripOverride:[true,false]},manualPose=E.designerPose(b,{...q,kinds:['overhand','overhand']},manual);assert(dot(manualPose.motion.contacts[0].basis.Z,modes[0].motion.contacts[0].basis.Z)<-.96,'explicit manual regrip can change palm side without breaking fixed shaft');assert(Math.abs(dot(manualPose.motion.contacts[0].basis.A,unit(q.axes[0])))>.97);assertBasis(manualPose.motion.contacts[0],0);cases++;
  let prev=modes[0];for(let j=0;j<30;j++){let o=E.designerPose(b,{...q,kinds:['underhand','underhand']},p,prev,1/60);for(let i=0;i<2;i++){assertBasis(o.motion.contacts[i],i);let a=Math.acos(Math.max(-1,Math.min(1,dot(prev.motion.contacts[i].basis.Z,o.motion.contacts[i].basis.Z))))*180/Math.PI;maxRollStep=Math.max(maxRollStep,a);assert(a<16,'hand regrip should not flip in one frame')}prev=o;}
  for(let i=0;i<2;i++){let c=prev.motion.contacts[i],target=E.handBasis(c.wrist,c.grip,prev.axes[i],i?-1:1,'underhand');assert(dot(c.basis.Z,target.Z)>.97,'regrip converges to the intended palm relative to the current shaft and wrist')}
 }
 let q=E.stationPose(b,'machine',0,E.stationGrip('machine',0),1,0),p=snap(q),nq={...q,independentWeight:true,kinds:['neutral','neutral']},o=E.designerPose(b,nq,p);for(let i=0;i<2;i++){assertBasis(o.motion.contacts[i],i);assert(o.motion.contacts[i].basis.Z[0]*(i?1:-1)>.8,'neutral palms face together');cases++}
 // Test world-axis rotation of a hand at its own grip centre; no unintended grip translation.
 p.anchors=[false,false,false,false];let base=E.designerPose(b,q,p);for(let i=0;i<3;i++){let v=[0,0,0];v[i]=1;let name='handR',x=E.designerEdit(b,base,p,name,[0,0,0],i,.45),C=base.motion.contacts[0],M=E.axisMatrix(v,.45,[0,0,0]);assert(dist(x.hands[0],C.grip)<1e-6);assert(dist(x.handDir[0],E.transform(M,C.basis.Y))<1e-6);assert(dist(x.handAcross[0],E.transform(M,C.basis.A))<1e-6);rotations++}
 let a={...p,handAcross:[[1,0,0],null],handDir:[[0,1,0],null]},z={...p,handAcross:[[-1,0,0],null],handDir:[[0,1,0],null]},mid=D.sample(D.clip(a,z,2),1,E);assert(Math.abs(Math.hypot(...mid.handAcross[0])-1)<1e-5);assert(Math.abs(dot(mid.handAcross[0],mid.handDir[0]))<1e-5);rotations++;
}
console.log({cases,maxFlip,maxGap,maxRollStep,rotations});
