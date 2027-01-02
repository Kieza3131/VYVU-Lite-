const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const scripts=[...fs.readFileSync('index.html','utf8').matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(s=>s.trim());vm.runInThisContext(scripts[0]);vm.runInThisContext(scripts[1].slice(scripts[1].indexOf('const DesignerCore='),scripts[1].indexOf('const AD='))+';globalThis.D=DesignerCore');
const E=VYVU_LITE,sub=(a,b)=>a.map((v,i)=>v-b[i]),dist=(a,b)=>Math.hypot(...sub(a,b)),dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=v=>v.map(x=>x/Math.hypot(...v)),near=(a,b,t=1e-5)=>Math.abs(a-b)<t;
let clip=D.clip({id:'start'},{id:'end'},4);D.put(clip,1,{id:'one'});D.put(clip,2,{id:'two'});D.put(clip,3,{id:'three'});let first=clip.keys[0],one=clip.keys[1],two=clip.keys[2],end=clip.keys.at(-1);
assert.equal(D.moveKey(clip,first,1),0);assert.equal(D.moveKey(clip,one,2.6),2.6);assert.equal(clip.keys[2],one);assert.equal(one.p.id,'one');assert.equal(D.moveKey(clip,one,2),1.985);assert.equal(clip.keys.length,5);assert.equal(two.t,2);assert.equal(D.moveKey(clip,end,-10),.015);assert.equal(clip.duration,4);assert.equal(clip.keys[1],end);assert.equal(D.moveKey(clip,end,9),4);assert.equal(clip.keys.at(-1),end);
let timelineChecks=7;for(let j=0;j<500;j++){let k=clip.keys[1+j%4],id=k.p.id;D.moveKey(clip,k,Math.sin(j*1.37)*4+2);assert.equal(k.p.id,id);assert.equal(clip.keys.length,5);assert.equal(clip.keys[0],first);assert(clip.keys.every((v,i)=>i===0||v.t-clip.keys[i-1].t>=.01499));timelineChecks++}
const snap=q=>({root:Array.from(q.frame.M),hands:q.hands.map(v=>v.slice()),feet:q.frame.legs.map(v=>v.ankle.slice()),elbows:q.arms.map(a=>a.hint.slice()),knees:q.frame.legs.map(l=>l.pole.slice()),head:[0,0],footYaw:[0,0],footPitch:[0,0],footRoll:[0,0],spine:[[0,0,0],[0,0,0]],twist:[0,0],close:[0,0],anchors:[false,false,false,false],rep:0});
let axesChecks=0,projectionChecks=0,rotationChecks=0;
for(let params of [{fatMass:6},{fatMass:14},{fatMass:55},{fatMass:90},{frame:'female',fatMass:55},{muscle:75,fatMass:14}]){
 let b=E.build({...E.presets.balanced,...params});for(let [cat,id] of [['calisthenic',0],['machine',0],['machine',1],['cable',0]]){
 let base=E.stationPose(b,cat,id,E.stationGrip(cat,id),1,0),p=snap(base),q=E.designerPose(b,base,p),nodes=new Map(E.motionSkeleton(b,q).map(v=>[v.name,v.world]));
 for(let name of ['pelvis','lumbar','thoracic','head','upperArmR','upperArmL','elbowR','elbowL','handR','handL','hipR','kneeL','ankleR','toeL','finger1R','thumb0L']){
  let A=E.designerBoneAxes(b,q,name);for(let v of A)assert(near(Math.hypot(...v),1));assert(Math.abs(dot(A[0],A[1]))<1e-5);assert(dist(cross(A[0],A[1]),A[2])<1e-5);axesChecks++;
  let child={upperArmR:'elbowR',upperArmL:'elbowL',elbowR:'wristR',elbowL:'wristL',hipR:'kneeR',kneeL:'ankleL',ankleR:'toeR'}[name];if(child)assert(dot(A[1],unit(sub(nodes.get(child),nodes.get(name))))>.9999);
  let center=nodes.get(name),yaw=.7,pitch=.3,scale=200,project=([x,y,z])=>[180+scale*(x*Math.cos(yaw)-z*Math.sin(yaw)),220-scale*(y*Math.cos(pitch)-(x*Math.sin(yaw)+z*Math.cos(yaw))*Math.sin(pitch))];
  for(let g of D.gizmo(center,project,scale,false,A)){assert(dist(g.axis,A[g.i])<1e-7);if(!g.depth){assert(near(D.translateDrag(g,...g.der.map(x=>x*.08),scale),.08));projectionChecks++}}
  for(let g of D.gizmo(center,project,scale,true,A)){let t=.6,ang=.5,pt=z=>[g.U[0]*Math.cos(z)+g.V[0]*Math.sin(z),g.U[1]*Math.cos(z)+g.V[1]*Math.sin(z)],m=sub(pt(t+ang),pt(t));if(Math.abs(g.U[0]*g.V[1]-g.U[1]*g.V[0])>Math.max(Math.hypot(...g.U),Math.hypot(...g.V))**2*.12){assert(near(D.ringDrag(g,t,...m),ang));rotationChecks++}}
 }
 let local=E.designerBoneAxes(b,q,'pelvis');for(let a of local){let out=E.designerEdit(b,q,p,'pelvis',[0,0,0],a,.3),expected=E.mul4(E.axisMatrix(a,.3,nodes.get('pelvis')),new Float32Array(p.root));assert(dist(out.root,Array.from(expected))<1e-5);rotationChecks++}
 }
}
console.log({timelineChecks,axesChecks,projectionChecks,rotationChecks});
