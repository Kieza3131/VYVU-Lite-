const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(__dirname+'/index.html','utf8'),scripts=[...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
scripts.forEach(x=>new vm.Script(x));
vm.runInThisContext(scripts[0]);
let cases=[];for(let frame of ['male','female']){for(let [name,p] of Object.entries(VYVU_LITE.presets))cases.push([frame+'-'+name,{height:174,frame,...p}]);for(let [name,p] of Object.entries({small:{height:205,bone:3,muscle:8,fatMass:3},large:{height:145,bone:18,muscle:80,fatMass:100,abdomen:100,chest:100,glute:100,thigh:100,arm:100,breast:12,buttock:12,stomach:12},central:{height:145,bone:9,muscle:8,fatMass:100,abdomen:100,chest:-100,glute:-100,thigh:-100,arm:-100,stomach:12},lower:{height:160,bone:9,muscle:20,fatMass:90,abdomen:-100,chest:-100,glute:100,thigh:100,arm:-100,buttock:12}}))cases.push([frame+'-'+name,{frame,...p}]);}
for(let [label,p] of cases){let m=VYVU_LITE.build(p),n=m.vertexCount,e=new Map(),adj=Array.from({length:n},()=>[]),f=m.indices;for(let i=0;i<f.length;i+=3){let a=f[i],b=f[i+1],c=f[i+2];for(let [x,y] of [[a,b],[b,c],[c,a]]){let k=Math.min(x,y)*n+Math.max(x,y);e.set(k,(e.get(k)||0)+1);adj[x].push(y);adj[y].push(x)}}let seen=new Set(),components=0;for(let i=0;i<n;i++){if(seen.has(i))continue;components++;let q=[i];seen.add(i);for(let j=0;j<q.length;j++)for(let x of adj[q[j]])if(!seen.has(x)){seen.add(x);q.push(x)}}let bad=[...e.values()].filter(x=>x!==2).length,err=Math.abs(m.volume/m.target-1)*100;console.log(label,'triangles',m.triangleCount,'components',components,'irregular edges',bad,'volume error',err.toFixed(3)+'%');assert(m.positions.every(Number.isFinite)&&m.normals.every(Number.isFinite)&&m.softness.every(Number.isFinite));assert.equal(components,1);assert.equal(bad,0);assert(err<1)}
// Hair shells stay separate from composition and have a small static vertex budget.
const comparison=Object.fromEntries(Object.entries(VYVU_LITE.presets).map(([k,p])=>[k,VYVU_LITE.build({frame:'male',height:174,...p})]));
for(let [k,b] of Object.entries(comparison)){for(let style of ['bald','crop','swept','bob','pony','buzz','fade','quiff','part','curly','bun','long']){let hair=VYVU_LITE.hairMesh(b,style);if(style==='bald'){assert.equal(hair,null);continue}assert(hair.positions.every(Number.isFinite)&&hair.normals.every(Number.isFinite));assert(hair.indices.every(i=>i<hair.positions.length/3));assert(hair.indices.length/3<4000);}}
function widthAt(b,low,high){let x=[];for(let i=0;i<b.positions.length;i+=3)if(b.positions[i+1]>=low&&b.positions[i+1]<=high)x.push(b.positions[i]);return Math.max(...x)-Math.min(...x)}
let skinny=comparison.skinny,muscular=comparison.muscular,power=comparison.power;
assert(widthAt(muscular,1.2,1.4)>widthAt(skinny,1.2,1.4)*1.4);
assert(widthAt(power,1.02,1.12)>widthAt(muscular,1.02,1.12));
console.log('PASS hair geometry and distinct muscular/power silhouettes');
// Verify the actual shared pose matrices and the baked regional arm weights.
function distance(a,b){return Math.hypot(...a.map((v,i)=>v-b[i]))}
for(let frame of ['male','female'])for(let [name,p] of Object.entries(VYVU_LITE.presets)){
 const b=VYVU_LITE.build({frame,height:174,...p}),rig=b.rig,rest=VYVU_LITE.poseMatrices(rig,0),end=VYVU_LITE.poseMatrices(rig,1),S=VYVU_LITE.transform(end.upper,rig.shoulder),E=VYVU_LITE.transform(end.upper,rig.elbow),W=VYVU_LITE.transform(end.fore,rig.wrist);
 assert(distance(S,rig.shoulder)<1e-6);assert(Math.abs(distance(S,E)-distance(rig.shoulder,rig.elbow))<1e-6);assert(Math.abs(distance(E,W)-distance(rig.elbow,rig.wrist))<1e-6);assert(W[2]>rig.wrist[2]+.055);assert(W[1]>rig.wrist[1]+.07);
 let restVertices=[],endVertices=[],handWeights=[],centralMovement=0;
 for(let i=0;i<b.vertexCount;i++){let j=i*3,w=b.rigWeights[j],f=b.rigWeights[j+1];assert(w>=0&&f>=0&&w+f<=1.000001);let a=VYVU_LITE.poseVertex(b,i,0,rest),e=VYVU_LITE.poseVertex(b,i,1,end);assert(e.every(Number.isFinite));restVertices.push(a);endVertices.push(e);if(Math.abs(b.positions[j])<.045)centralMovement=Math.max(centralMovement,distance(a,e));if(Math.hypot(Math.abs(b.positions[j])-rig.wrist[0],VYVU_LITE.compactY(b.positions[j+1])-rig.wrist[1],b.positions[j+2]-rig.wrist[2])<.045)handWeights.push(f)}
 assert(centralMovement<.002);assert(handWeights.length>0&&handWeights.reduce((a,b)=>a+b,0)/handWeights.length>.90);
 let ratios=[];for(let i=0;i<b.indices.length;i+=3){for(let j=0;j<3;j++){let u=b.indices[i+j],v=b.indices[i+(j+1)%3],l=distance(restVertices[u],restVertices[v]);if(l>.005)ratios.push(distance(endVertices[u],endVertices[v])/l)}}ratios.sort((a,b)=>a-b);let p99=ratios[Math.floor(ratios.length*.99)];assert(p99<2.1);console.log('Curl',frame,name,'99th percentile edge stretch',p99.toFixed(2),'central movement',centralMovement.toFixed(4));
}
// Core regression: below the anatomical axilla, exactly three connected
// components are allowed: central body, left arm, right arm. The full
// closed mesh is still connected through the shoulder.
let contactCases=cases.concat(['male','female'].map(frame=>[frame+'-upper-heavy',{frame,height:145,bone:18,muscle:80,fatMass:100,arm:100,upper:100,abdomen:100,chest:100,glute:-100,thigh:-100}]));
for(let [name,p] of contactCases){
 let b=VYVU_LITE.build(p),n=b.vertexCount,adj=Array.from({length:n},()=>[]),cut=1.18;
 for(let i=0;i<b.indices.length;i+=3)for(let j=0;j<3;j++){let a=b.indices[i+j],c=b.indices[i+(j+1)%3];if(b.positions[a*3+1]<cut&&b.positions[c*3+1]<cut){adj[a].push(c);adj[c].push(a)}}
 let seen=new Set(),groups=[];for(let i=0;i<n;i++)if(!seen.has(i)&&b.positions[i*3+1]<cut){let q=[i];seen.add(i);for(let j=0;j<q.length;j++)for(let k of adj[q[j]])if(!seen.has(k)){seen.add(k);q.push(k)}let arm=q.filter(k=>b.rigWeights[k*3]+b.rigWeights[k*3+1]>.75).length;groups.push([q.length,arm]);}
 assert.equal(groups.length,3,name+' arm clearance topology');assert.equal(groups.filter(([n,a])=>a/n>.97).length,2,name+' isolated arms');assert.equal(groups.filter(([n,a])=>a/n<.03).length,1);
 for(let [curl,squat] of [[0,0],[.5,0],[1,0],[0,1]]){let c=VYVU_LITE.contactPose(b,curl,squat);assert(c.depth<.015,name+' residual contact '+c.depth);}
 console.log('PASS clearance',name,'arm posture degrees',Math.round(b.rig.restAbduction*180/Math.PI));
}
for(let frame of ['male','female'])for(let name of ['power','fuller']){let b=VYVU_LITE.build({frame,height:174,...VYVU_LITE.presets[name]}),w=[-.11,0,0],m=VYVU_LITE.poseMatrices(b.rig,.4),before=VYVU_LITE.contactDepth(b,.4,0,m,w,null,1),after=VYVU_LITE.contactPose(b,.4,0,w,null,1),other=VYVU_LITE.contactPose(b,.4,0,w,null,-1);assert(before>.005);assert(after.depth<.015);assert(after.angle>other.angle);console.log('PASS unilateral contact',frame,name,before.toFixed(3),'->',after.depth.toFixed(3));}
for(let [load,style] of [[5,'rubber'],[120,'rubber'],[125,'plate'],[200,'plate'],[205,'gold'],[500,'gold']]){let s=VYVU_LITE.equipmentSpec('dumbbells',load);assert.equal(s.style,style);assert.equal(s.each,load/2);}
for(let side of [-1,1])for(let grip of ['underhand','overhand','neutral']){let make=c=>VYVU_LITE.handMesh([side*.3,.8,.1],[side*.3,.73,.1],[1,0,0],side,grip,c,.023),open=make(0),closed=make(1);for(let k of ['fingerJoints','thumbJoints'])for(let i=1;i<open[k].length;i++)assert(Math.abs(distance(open[k][i-1],open[k][i])-distance(closed[k][i-1],closed[k][i]))<1e-6);assert(closed.positions.every(Number.isFinite));assert(distance(open.fingerJoints[3],closed.fingerJoints[3])>.025);}
console.log('PASS dumbbell style thresholds, articulated finger and thumb lengths');
// Actual selected total equals empty bar plus twice the per-side stack.
for(let type of ['dumbbells','ez','olympic']){let low=VYVU_LITE.equipmentSpec(type,0),high=VYVU_LITE.equipmentSpec(type,999),prev=0;for(let load=low.min;load<=high.max+1e-6;load+=low.step){let spec=VYVU_LITE.equipmentSpec(type,load);assert(Math.abs(spec.load-load)<1e-6);if(type!=='dumbbells')assert(Math.abs(spec.base+2*spec.plates.reduce((a,b)=>a+b,0)-spec.load)<1e-6);let mesh=VYVU_LITE.equipmentMesh(spec,.72);assert(mesh.positions.every(Number.isFinite)&&mesh.normals.every(Number.isFinite));assert(mesh.indices.every(i=>i<mesh.positions.length/3));assert(spec.radius>=0);if(type==='dumbbells'&&spec.style==='rubber')assert(spec.radius>=prev);prev=spec.radius;}console.log('PASS selectable equipment loads',type,low.min,'to',high.max)}
for(let frame of ['male','female'])for(let name of ['skinny','balanced','muscular','power','fuller']){let b=VYVU_LITE.build({frame,height:174,...VYVU_LITE.presets[name]});for(let type of ['dumbbells','ez','olympic']){let spec=VYVU_LITE.equipmentSpec(type,type==='dumbbells'?10:40),plan=VYVU_LITE.pickupPlan(b,spec);assert(Math.abs(plan.right[1]-plan.ground)<.02);assert(Math.abs(plan.left[1]-plan.ground)<.02);assert(plan.drop<.44);for(let phase of [0,.5,1]){let forward=type==='dumbbells'?0:VYVU_LITE.barForward(b,phase,0,0,type),pose=VYVU_LITE.poseMatrices(b.rig,phase,0,0,forward),right=VYVU_LITE.gripPosition(b,pose,1),left=VYVU_LITE.gripPosition(b,pose,-1),instances=VYVU_LITE.equipmentInstances(spec,right,left,phase);assert(instances.every(o=>o.pos.every(Number.isFinite)));if(type!=='dumbbells'){assert(Math.abs(instances[0].pos[0])<.00001);assert(right[2]-VYVU_LITE.torsoFront(b,right[1])>.01);}}let dropped={pos:[0,.75,.28],angle:0,vy:0,vx:0,spin:.7,halfLength:spec.length/2};for(let t=0;t<300&&!dropped.done;t++)VYVU_LITE.dropStep(dropped,1/60,plan.ground);assert(dropped.done);assert(Math.abs(dropped.pos[1]-plan.ground)<.00001);}}
console.log('PASS pickup reach, bar clearance and floor drop states across 30 equipment/body combinations');
// Body-aware held poses including head/arm clearance and wrist alignment.
let worstClearance=0,forms=0;for(let frame of ['male','female'])for(let name of ['skinny','balanced','muscular','power','fuller']){let b=VYVU_LITE.build({frame,height:174,...VYVU_LITE.presets[name]});for(let load of [5,120,200,500]){let spec=VYVU_LITE.equipmentSpec('dumbbells',load);VYVU_LITE.equipmentMesh(spec,b.rig.grip[0]*2,b.rig.hand);assert(spec.radius<.17);for(let [c,s] of [[0,0],[.25,0],[.5,0],[.75,0],[1,0],[0,.5],[0,1]]){let a=VYVU_LITE.solveDumbbell(b,spec,c,s,1,'auto'),g=VYVU_LITE.gripPosition(b,a.pose,1,a.curl,s),w=VYVU_LITE.wristPosition(b,a.pose,1,s);let v=g.map((x,i)=>x-w[i]);assert(Math.abs(a.obj.axis.reduce((t,x,i)=>t+x*v[i],0))<1e-6);assert(distance(a.obj.pos,g)<1e-6);worstClearance=Math.max(worstClearance,a.depth);assert(a.depth<.035,frame+' '+name+' '+load+' '+c+' '+s+' '+a.depth);forms++;}}}
console.log('PASS',forms,'adaptive poses, max sampled penetration',worstClearance.toFixed(4));
for(let frame of ['male','female']){let b=VYVU_LITE.build({frame,height:145,bone:18,muscle:80,fatMass:100,arm:100,abdomen:100,thigh:100});for(let load of [5,120,500]){let spec=VYVU_LITE.equipmentSpec('dumbbells',load);VYVU_LITE.equipmentMesh(spec,b.rig.grip[0]*2,b.rig.hand);for(let [c,s] of [[0,0],[.5,0],[1,0],[0,1]])assert(VYVU_LITE.solveDumbbell(b,spec,c,s,1,'auto').depth<.015)}}
console.log('PASS 24 extreme slider poses with build-adaptive handle spacing');
let small=VYVU_LITE.equipmentSpec('dumbbells',5),heavy=VYVU_LITE.equipmentSpec('dumbbells',500),b=VYVU_LITE.build({frame:'male',height:174,...VYVU_LITE.presets.balanced});assert(!VYVU_LITE.gripPull(b,small,[.13,0,0],1).release);assert(VYVU_LITE.gripPull(b,heavy,[.13,0,0],1).release);assert(VYVU_LITE.gripPull(b,small,[.7,0,0],1).release);
let ez=VYVU_LITE.equipmentSpec('ez',40);VYVU_LITE.equipmentMesh(ez,.65);assert(ez.shaft.length>50);assert(Math.abs(VYVU_LITE.shaftAt(ez,.325).axis[1])>.05);console.log('PASS load-dependent grip slip and source-shaped EZ shaft');
// Grip handedness: paired bones, palm normals and the actual shaft axes must
// mirror across the midline, including intermediate Auto rotation.
function mirrorError(a,b){return Math.hypot(a[0]+b[0],a[1]-b[1],a[2]-b[2])}
let mirrored=0;
for(let frame of ['male','female'])for(let name of ['skinny','balanced','power']){let b=VYVU_LITE.build({frame,height:174,...VYVU_LITE.presets[name]});for(let type of ['dumbbells','ez','olympic'])for(let mode of ['auto','underhand','overhand','neutral']){if(type!=='dumbbells'&&mode==='neutral')continue;let spec=VYVU_LITE.equipmentSpec(type,40);VYVU_LITE.equipmentMesh(spec,b.rig.grip[0]*2,b.rig.hand);
for(let c of [0,.2,.5,.8,1]){let p=VYVU_LITE.poseMatrices(b.rig,c),R=VYVU_LITE.gripPosition(b,p,1,c),L=VYVU_LITE.gripPosition(b,p,-1,c),wr=VYVU_LITE.wristPosition(b,p,1),wl=VYVU_LITE.wristPosition(b,p,-1),o=VYVU_LITE.equipmentInstances(spec,R,L,c,mode,{wr,wl,pose:p,poseL:p,curlL:c}),axes=VYVU_LITE.gripAxes(spec,o,R,L,mode,c);
assert(mirrorError(axes[0],axes[1])<1e-5,frame+name+type+mode+c+' axes');
let kind=type!=='dumbbells'&&mode==='auto'?'underhand':mode,br=VYVU_LITE.handBasis(wr,R,axes[0],1,kind,true),bl=VYVU_LITE.handBasis(wl,L,axes[1],-1,kind,true),hr=VYVU_LITE.handMesh(wr,R,axes[0],1,kind,1,.023,true,b.rig.hand),hl=VYVU_LITE.handMesh(wl,L,axes[1],-1,kind,1,.023,true,b.rig.hand);
assert(mirrorError(br.Z,bl.Z)<1e-5);for(let k of ['fingerJoints','thumbJoints'])for(let n=0;n<hr[k].length;n++)assert(mirrorError(hr[k][n],hl[k][n])<1e-5,mode+type+k);
let under=VYVU_LITE.handBasis(wr,R,axes[0],1,'underhand',true),over=VYVU_LITE.handBasis(wr,R,axes[0],1,'overhand',true);assert(distance(under.Z,over.Z)>1.99);mirrored++;}}}
console.log('PASS',mirrored,'mirrored wrist/grip pose combinations');
// Match the generated wrist & forearm rather than the equipment or a fixed glove.
let handsTested=0;
for(let frame of ['male','female']){let fits={};for(let preset of ['skinny','balanced','muscular','power','fuller','extreme']){let q=preset==='extreme'?{height:145,bone:18,muscle:80,fatMass:100,arm:100,abdomen:100,thigh:100}:VYVU_LITE.presets[preset],b=VYVU_LITE.build({frame,height:174,...q}),h=b.rig.hand;fits[preset]=h;assert(h.palmHalf>=h.wristHalf);assert(h.wristHalf/h.wristRadius>.80&&h.wristHalf/h.wristRadius<1.17);assert(Math.abs(distance(b.rig.grip,b.rig.wrist)-h.gripDistance)<1e-6);
 for(let load of [5,120,500]){let spec=VYVU_LITE.equipmentSpec('dumbbells',load);VYVU_LITE.equipmentMesh(spec,b.rig.grip[0]*2,h);for(let c of [0,.5,1])for(let mode of ['auto','underhand','overhand','neutral']){let a=VYVU_LITE.solveDumbbell(b,spec,c,0,1,mode),w=VYVU_LITE.wristPosition(b,a.pose,1),g=VYVU_LITE.gripPosition(b,a.pose,1,a.curl),axis=a.obj.axis,make=(v,r=spec.handleRadius)=>VYVU_LITE.handMesh(w,g,axis,1,mode,v,r,true,h),open=make(0),closed=make(1),thick=make(1,.036);for(let key of ['thumbJoints','fingerJoints'])for(let j=1;j<open[key].length;j++){assert(Math.abs(distance(open[key][j-1],open[key][j])-distance(closed[key][j-1],closed[key][j]))<1e-6);assert(Math.abs(distance(thick[key][j-1],thick[key][j])-distance(closed[key][j-1],closed[key][j]))<1e-6)}assert(closed.positions.every(Number.isFinite));let maxAxial=0;for(let j=0;j<closed.positions.length;j+=3){let d=[0,1,2].reduce((sum,k)=>sum+(closed.positions[j+k]-g[k])*axis[k],0);maxAxial=Math.max(maxAxial,Math.abs(d))}assert(maxAxial<spec.handleHalf+.005,frame+preset+' hand extends into head '+maxAxial+' '+spec.handleHalf);handsTested++;}
 }
}
assert(fits.muscular.palmHalf>fits.balanced.palmHalf*1.25);assert(fits.power.palmHalf>fits.skinny.palmHalf*1.5);assert(fits.extreme.palmHalf>fits.power.palmHalf*1.2);assert(fits.balanced.palmHalf>.04);}
console.log('PASS',handsTested,'proportional hand, fixed finger length and handle clearance poses');
const atlas=VYVU_LITE.detailAtlas();assert.equal(atlas.width,512);assert.equal(atlas.height,512);assert.equal(atlas.pixels.length,512*512*4);assert.strictEqual(atlas,VYVU_LITE.detailAtlas());let counts=[0,0,0,0];for(let i=0;i<atlas.pixels.length;i++)if(atlas.pixels[i]>25)counts[i%4]++;assert(counts.every(v=>v>1000));console.log('PASS cached four-channel atlas mask coverage',counts);
for(let frame of ['male','female'])for(let preset of ['skinny','balanced','muscular','fuller','power']){let b=VYVU_LITE.build({frame,height:174,...VYVU_LITE.presets[preset]});assert.equal(b.detailUV.length,b.vertexCount*4);assert.equal(b.detailMeta.length,b.vertexCount*4);assert(b.detailUV.every(v=>Number.isFinite(v)&&v>=0&&v<=1));assert(b.detailMeta.every(v=>Number.isFinite(v)&&v>=0&&v<=1.451));let prior=b.detailUV.slice();for(let n=0;n<b.vertexCount;n+=7)VYVU_LITE.poseVertex(b,n,.95);assert.deepEqual(prior,b.detailUV);}
let muscle=VYVU_LITE.params({frame:'male',height:174,...VYVU_LITE.presets.muscular}),full=VYVU_LITE.params({frame:'female',height:174,...VYVU_LITE.presets.fuller});assert(VYVU_LITE.surfaceProfile(muscle).muscle>VYVU_LITE.surfaceProfile(full).muscle);assert(VYVU_LITE.surfaceProfile(full).strain[0]>VYVU_LITE.surfaceProfile(muscle).strain[0]);let flow=[0,0,0,0];for(let i=0;i<120;i++)flow=VYVU_LITE.surfaceFlow(flow,1/60,1,.9,.9,0,60,32,[true,true]);assert(flow[0]>flow[2]*4&&flow[1]>.35);let after=VYVU_LITE.surfaceFlow(flow,1/60,0,0,0,0,0,32,false);assert(after[0]>0&&after[0]<flow[0]);for(let i=0;i<1200;i++)after=VYVU_LITE.surfaceFlow(after,1/60,0,0,0,0,0,32,false);assert(after[0]<.02);let legs=[0,0,0,0];for(let i=0;i<120;i++)legs=VYVU_LITE.surfaceFlow(legs,1/60,2,0,0,.9,60,32,[true,true]);assert(legs[2]>legs[0]*3);console.log('PASS stable rest-space UVs, build-specific strain, local exercise flow and recovery');
const el={},events={},uniforms={},queue=[],eqMatrices=[];let calls=0,clock=0;
function elem(id,attrs={}){return {id,dataset:{},style:{setProperty(){}},value:attrs.value||'',min:attrs.min||'',max:attrs.max||'',textContent:'',setAttribute(k,v){this[k]=v},addEventListener(k,v){events[id+':'+k]=v},getBoundingClientRect(){return {left:0,top:0,width:390,height:420}},setPointerCapture(){}}}
for(let m of src.matchAll(/<[^>]+id="([^"]+)"[^>]*>/g)){let attrs=Object.fromEntries([...m[0].matchAll(/(value|min|max)="([^"]+)"/g)].map(x=>[x[1],x[2]]));el[m[1]]=elem(m[1],attrs)}
const frameButtons=['male','female'].map(x=>Object.assign(elem(x),{dataset:{frame:x}})),presetButtons=Object.keys(VYVU_LITE.presets).map(x=>Object.assign(elem(x),{dataset:{preset:x}}));
const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getUniformLocation:(_,k)=>k,getAttribLocation:(_,k)=>k,uniform3f(k,...v){uniforms[k]=v},uniform3fv(k,v){uniforms[k]=Array.from(v)},uniform2f(k,...v){uniforms[k]=v},uniform1f(k,v){uniforms[k]=v},uniformMatrix4fv(k,_,v){uniforms[k]=Array.from(v)},drawElements(){calls++;if(uniforms.handLight===0&&uniforms.object)eqMatrices.push({m:uniforms.object.slice(),rot:uniforms.rot.slice(),scale:uniforms.scale.slice(),pan:uniforms.panY,st:uniforms.stature,balance:uniforms.balance?.slice()||[0,0]});if(eqMatrices.length>30)eqMatrices.shift()}},{get(t,k){return k in t?t[k]:(typeof k==='string'&&k===k.toUpperCase()?1:()=>({}))}});
el.avatar.getContext=()=>gl;global.document={getElementById:id=>el[id],querySelectorAll:q=>q.includes('data-frame')?frameButtons:presetButtons};global.devicePixelRatio=1;global.requestAnimationFrame=f=>{queue.push(f);return queue.length};global.ResizeObserver=class{observe(){}};vm.runInThisContext(scripts[1]);
function frames(n){for(let i=0;i<n;i++){const cb=queue.shift();if(cb)cb(clock+=16.67)}}
frames(1);assert(calls>0);el.surfaceSkin.onclick();frames(80);assert.equal(el.viewer.dataset.surface,'skin');assert(+el.viewer.dataset.surfaceBlend.split(',')[0]>.99);el.surfaceFlow.onclick();frames(80);assert.equal(el.viewer.dataset.surface,'flow');assert(+el.viewer.dataset.surfaceBlend.split(',')[1]>.99);assert.equal(el.flowLegend['aria-hidden'],false);el.surfacePlain.onclick();frames(80);assert(+el.viewer.dataset.surfaceBlend.split(',')[2]<.01);el.detailStrength.value=55;events['detailStrength:input']();assert.equal(el.detailStrengthValue.textContent,'55%');el.surfaceStudio.onclick();frames(80);assert.equal(el.flowLegend['aria-hidden'],true);el.detailStrength.value=100;events['detailStrength:input']();console.log('PASS actual surface view controls and interpolated transitions');el.hair.onclick();frames(1);assert(el.hair.textContent.includes('Side sweep'));const ptr=(type,x,y)=>events['avatar:'+type]({pointerId:1,clientX:x,clientY:y});
ptr('pointerdown',180,230);ptr('pointermove',250,230);frames(8);assert(Math.abs(uniforms.wobble[0])>.0001);ptr('pointerup',250,230);frames(180);assert(Math.abs(uniforms.wobble[0])<.001);
let rotBefore=uniforms.rot.slice(),panBefore=uniforms.panY;ptr('pointerdown',195,230);ptr('pointermove',201,170);ptr('pointerup',201,170);frames(60);assert(uniforms.panY>panBefore+.20);assert(distance(rotBefore,uniforms.rot)<.001);
ptr('pointerdown',195,170);ptr('pointermove',189,230);ptr('pointerup',189,230);frames(60);assert(Math.abs(uniforms.panY-panBefore)<.001);assert(distance(rotBefore,uniforms.rot)<.001);
el.resetView.onclick();frames(120);assert(Math.abs(uniforms.panY)<.001);el.grab.onclick();ptr('pointerdown',195,190);ptr('pointermove',220,198);frames(15);assert(Math.hypot(...uniforms.grabDelta)>.005);assert(Math.abs(uniforms.panY)<.001);ptr('pointerup',220,198);frames(180);assert(Math.hypot(...uniforms.grabDelta)<.001);
console.log('PASS vertical-only camera pan, rotation jiggle, grab recovery and camera lock');
const e=VYVU_LITE,view=el.viewer;
let poses=0;
for(let frame of ['male','female'])for(let preset of ['skinny','balanced','muscular','power','fuller']){
 let b=e.build({frame,height:174,...e.presets[preset]});
 for(let id=1;id<e.exerciseNames.length;id++)for(let k of e.exerciseGear[id]){let spec=e.equipmentSpec(e.equipmentTypes[k],40);e.equipmentMesh(spec,b.rig.grip[0]*2,b.rig.hand);
 for(let p of [0,.5,1])for(let drag of [[0,0,0],[.35,-.4,0],[-.35,0,.2]]){
 let r=e.balanceResponse(b,spec,drag,1,100,id);assert.equal(r.release,false);let f=e.exerciseFrame(b,id,p,r.targets),arms=e.exerciseArms(b,spec,id,p,f,drag,0);
 assert(f.M.every(Number.isFinite));for(let leg of f.legs){assert(leg.upper.every(Number.isFinite)&&leg.lower.every(Number.isFinite));assert(Math.abs(distance(leg.hip,leg.knee)-distance(b.rig.leg.hip,b.rig.leg.knee))<1e-5)}
 for(let a of arms){let S=e.transform(a.pose.upper,b.rig.shoulder),E=e.transform(a.pose.upper,b.rig.elbow),W=e.transform(a.pose.fore,b.rig.wrist);
 assert(S.every(Number.isFinite)&&E.every(Number.isFinite)&&W.every(Number.isFinite));assert(Math.abs(distance(S,E)-distance(b.rig.shoulder,b.rig.elbow))<1e-5);assert(Math.abs(distance(E,W)-distance(b.rig.elbow,b.rig.wrist))<1e-5)}poses++;
 }
 let right=e.balanceResponse(b,spec,[.6,0,0],1,100,id),left=e.balanceResponse(b,spec,[-.6,0,0],-1,100,id),down=e.balanceResponse(b,spec,[0,-.65,0],1,100,id);
 assert(right.targets[0]>0&&left.targets[0]<0); if(![5,7].includes(id)){assert(right.footLift>.05);assert(down.targets[1]>.3&&down.targets[2]>.1);let f=e.exerciseFrame(b,id,.3,right.targets);assert(f.legs[1].ankle[1]>f.legs[0].ankle[1]+.03)}else assert.equal(right.footLift,0);
 assert(e.balanceResponse(b,spec,[.65,-.65,.5],1,0,id).release);
 }
}
console.log('PASS',poses,'articulated exercise / body build / gear / force combinations');
// Public toolbar controls -- no manual Begin step after pickup.
el.workoutTool.onclick();frames(15);assert.equal(view.dataset.tool,'workout');
assert.equal(el.motion.disabled,true);el.motion.onclick();frames(5);assert.notEqual(view.dataset.playing,'true');
for(let id=1;id<e.exerciseNames.length;id++){
 el.exerciseCycle.onclick();frames(10);assert.equal(view.dataset.exercise,e.exerciseNames[id]);assert(e.exerciseGear[id].map(i=>e.equipmentTypes[i]).includes(view.dataset.equipmentType));assert.equal(el.motion.disabled,false);
 el.motion.onclick();frames(320);assert.equal(view.dataset.equipmentState,'held');assert.equal(view.dataset.held,'11');assert.equal(view.dataset.playing,'true');assert(+view.dataset.phase>.2);
 el.motion.onclick();frames(15);let phase=view.dataset.phase;frames(15);assert.equal(view.dataset.phase,phase);el.motion.onclick();frames(10);assert.equal(view.dataset.playing,'true');
 el.pickup.onclick();frames(240);assert.equal(view.dataset.equipmentState,'ground');assert.equal(view.dataset.playing,'false');
}
console.log('PASS workout selection, automatic pickup/play, pause/resume and drop for eight exercises');
el.ex1.onclick();frames(5);while(view.dataset.equipmentType!=='dumbbells'){el.equipment.onclick();frames(5)}
el.load.value=100;events['load:input']();frames(5);el.equipment.onclick();frames(5);assert.equal(+el.load.value,100);el.equipment.onclick();frames(5);assert.equal(+el.load.value,100);el.ex7.onclick();frames(5);assert.equal(view.dataset.equipmentType,'dumbbells');assert.equal(+el.load.value,100);el.ex1.onclick();frames(5);assert.equal(view.dataset.equipmentType,'dumbbells');
el.load.value=10;events['load:input']();frames(5);el.motion.onclick();frames(280);assert.equal(view.dataset.held,'11');assert.equal(view.dataset.playing,'true');el.motion.onclick();frames(5);
el.tolerance.value=100;events['tolerance:input']();el.grabPower.value=100;events['grabPower:input']();el.grab.onclick();frames(3);
function projectWeight(){let o=eqMatrices.at(-2),m=o.m;let q=[m[12]+m[0]*.10,m[13]+m[1]*.10,m[14]+m[2]*.10];return [(1+(q[0]*o.rot[0]-q[2]*o.rot[1])*o.st*o.scale[0])*195,(1-((q[1]*o.st-.73)*o.scale[1]+o.pan))*210]}
let [gx,gy]=projectWeight();ptr('pointerdown',gx,gy);ptr('pointermove',gx+120,gy+95);frames(60);assert.equal(view.dataset.held,'11');assert(view.dataset.balance.split(',').some(x=>Math.abs(+x)>.03),'drag creates balance response');assert(+view.dataset.footLift>.03);ptr('pointerup',gx+120,gy+95);frames(240);assert(view.dataset.balance.split(',').every(x=>Math.abs(+x)<.003));assert(+view.dataset.footLift<.002);
el.tolerance.value=0;events['tolerance:input']();frames(3);[gx,gy]=projectWeight();ptr('pointerdown',gx,gy);ptr('pointermove',gx+130,gy+95);frames(45);assert.notEqual(view.dataset.held,'11');ptr('pointerup',gx+130,gy+95);frames(100);
console.log('PASS pointer-driven body response, recovery, maximum grip lock and minimum-tolerance release');
// Form landmarks across every named build and both avatar frames.
for(const frame of ['male','female'])for(const preset of Object.values(e.presets)){
 const b=e.build({frame,height:174,...preset});
 for(const id of [2,4,5]){
  const spec=e.equipmentSpec('olympic',40);e.equipmentMesh(spec,e.formGripX(b,spec,id)*2,b.rig.hand);
  const samples=[0,.25,.5,.75,1].map(p=>e.exerciseArms(b,spec,id,p,e.exerciseFrame(b,id,p))[0].pose);
  const E=e.transform(samples[4].upper,b.rig.elbow),G=e.transform(samples[4].fore,b.rig.grip),S=b.rig.shoulder;
  if(id===2)for(const pose of samples)assert(distance(e.transform(pose.upper,b.rig.elbow),E)<.006,'triceps shoulder stays fixed');
  if(id===4)for(const pose of samples)assert(e.transform(pose.fore,b.rig.grip)[2]<-.05,'back squat bar behind shoulder');
  if(id===5){assert(E[1]<S[1]-.06,'bench elbow tucked below shoulder line');assert(Math.hypot(G[0]-E[0],G[1]-E[1])<.012,'bench forearm vertically stacked at bottom');}
 }
 for(const load of [10,120,200,500]){
  const spec=e.equipmentSpec('dumbbells',load);e.equipmentMesh(spec,0,b.rig.hand);
  const floor=e.formFloor(b,spec),stage=e.dumbbellSetup(b,spec,5,.9);
  for(let j=0;j<2;j++){assert(floor.points[j][1]>=spec.radius);assert(distance(e.exercisePoint(b,stage.arms[j].pose,j?-1:1,stage.frame.M),floor.points[j])<.05,'floor pickup hand reaches weight');}
  assert.equal(e.stationMesh(1,spec,floor.points.map(pos=>({pos})),b).indices.length,0,'no dumbbell rack');
 }
}
console.log('PASS form landmarks plus floor pickup across 12 body presets and 4 dumbbell loads');
// Resting hands: thumbs are forward, palms inward, both sides mirror.
for(const frame of ['male','female'])for(const preset of Object.values(e.presets)){
 const b=e.build({frame,height:174,...preset}),p=e.poseMatrices(b.rig,0);
 for(const sign of [-1,1]){
  const w=e.wristPosition(b,p,sign),g=e.gripPosition(b,p,sign,0),a=e.wristObject(g,w,p,sign,0,'neutral',{}).axis,h=e.handMesh(w,g,a,sign,'rest',0,.023,true,b.rig.hand),B=e.handBasis(w,g,a,sign,'rest',true);
  assert(h.thumbJoints[2][2]>g[2]+.025,'resting thumb forward');assert(B.Z[0]*sign<-.8,'resting palm faces inward');
 }
}
// Every tool panel has the intended number of slider inputs; no upper/lower muscle control.
assert(!src.includes('id="upper"'));for(const [id,count] of [['panelGrab',2],['panelComposition',12],['panelAppearance',1],['panelWorkout',3],['panelPhysics',3]]){
 const m=src.match(new RegExp('<section id="'+id+'"[\\s\\S]*?</section>'));assert(m);assert.equal((m[0].match(/type="range"/g)||[]).length,count);
}
for(const [id,mode] of [['rotate','view'],['grab','grab'],['compositionTool','composition'],['appearanceTool','appearance'],['workoutTool','workout'],['physicsTool','physics']]){el[id].onclick();frames(25);assert.equal(view.dataset.tool,mode);assert.equal(el[id]['aria-pressed'],true);}
console.log('PASS neutral hands, six toolbar states and compact slider counts');
// 0.14 continuous preview: stable indexed surface at each intermediate state.
for(const frame of ['male','female']){
 const b=e.build({frame,height:174,...e.presets.balanced}),plan=e.morphPlan(b),same=e.morphGeometry(plan,{frame,height:174,...e.presets.balanced});
 assert(Math.max(...same.positions.map((v,i)=>Math.abs(v-b.positions[i])))<.00001);
 let before=b.positions;for(let t of [.25,.5,.75,1]){let m=e.morphGeometry(plan,{frame,height:174+15*t,bone:9+4*t,muscle:32+48*t,fatMass:14+40*t,abdomen:80*t,chest:-40*t,glute:60*t,thigh:30*t,arm:20*t,breast:6*t,buttock:4*t,stomach:12*t});e.morphNormals(m);assert.equal(m.vertexCount,b.vertexCount);assert.equal(m.indices,b.indices);assert(m.positions.every(Number.isFinite)&&m.normals.every(Number.isFinite));assert(distance(Array.from(m.positions.slice(200,230)),Array.from(before.slice(200,230)))>0);before=m.positions}
 const final=e.build({frame,height:189,...e.presets.power,abdomen:80,stomach:12}),c=e.surfaceCorrespondence(same,final);assert.equal(c.positions.length,b.positions.length);assert(c.positions.every(Number.isFinite));
}
console.log('PASS continuous anatomy deformation, fixed live topology and settled surface correspondence');
// Swept collision test: bar dragged across the entire torso at multiple heights.
let contacts=0;
for(const frame of ['male','female'])for(const preset of ['skinny','balanced','power','fuller']){
 const b=e.build({frame,height:174,...e.presets[preset]}),sp=e.equipmentSpec('olympic',100);e.equipmentMesh(sp,2*e.formGripX(b,sp,4),b.rig.hand);
 for(let id of [1,2,3,4,5,6,8])for(let progress of [0,.5,1]){
  let F=e.loadedFrame(b,sp,id,progress),h=e.bodyHulls(b,F),arms=e.exerciseArms(b,sp,id,progress,F),R=e.exercisePoint(b,arms[0].pose,1,F.M),L=e.exercisePoint(b,arms[1].pose,-1,F.M),o=e.equipmentInstances(sp,R,L)[0],safe=e.safeEquipment(sp,null,o,h,id===4?-1:1);
  assert(!e.equipmentContact(sp,safe,h),'resolved load penetrates hull');
  const target={...safe,pos:[safe.pos[0],safe.pos[1],-safe.pos[2]]},pulled=e.safeEquipment(sp,safe,target,h,id===4?-1:1);assert(!e.equipmentContact(sp,pulled,h),'swept load penetrates hull');contacts++;
 }
}
console.log('PASS',contacts,'body-adaptive bar collision and through-body sweep cases');
const b14=e.build({frame:'male',height:174,...e.presets.balanced}),sp14=e.equipmentSpec('olympic',40);e.equipmentMesh(sp14,2*e.formGripX(b14,sp14,4),b14.rig.hand);
const o14={pos:[0,1.0,-.26],angle:0,yaw:0,vy:0,vx:0,vz:-.1,spin:.4,prefer:-1,done:false},F14=e.loadedFrame(b14,sp14,4,.3),h14=e.bodyHulls(b14,F14);
for(let i=0;i<360&&!o14.done;i++)e.physicalDrop(o14,1/60,sp14,h14,[]);
assert(o14.done);assert(o14.pos[1]<.35);assert(Math.abs(o14.pos[2]+.26)>.05,'dropped bar settles away from initial position');
let rack={pos:[0,.7,-.25],angle:0,yaw:0,vy:-1,vx:0,vz:0,spin:0,prefer:-1,done:false};e.physicalDrop(rack,1/60,sp14,[],[{center:[.6,.68,-.25],half:[.1,.1,.1]}]);assert(rack.rackHit);
for(let id of [4,5]){let F=e.exerciseFrame(b14,id,.5),a=e.exerciseArms(b14,sp14,id,.5,F)[0],start=e.exercisePoint(b14,a.pose,1,F.M),limp=e.releasedArm(b14,F,1,start,1,id===5),g=e.exercisePoint(b14,limp.pose,1,F.M);assert(g.every(Number.isFinite));assert(distance(g,start)>.04)}
console.log('PASS falling bar, rack impact and relaxed standing/bench arms');
// Tool guide smoke test in the mocked UI.
el.ex0.onclick();frames(70);el.rotate.onclick();frames(20);el.resetView.onclick();frames(60);el.grab.onclick();frames(20);assert.equal(el.studio.dataset.guide,'false');
events['grabSize:pointerdown']();frames(3);assert.equal(el.studio.dataset.guide,'true');events['grabSize:pointerup']();frames(3);assert.equal(el.studio.dataset.guide,'false');ptr('pointerdown',195,190);frames(4);assert.equal(el.studio.dataset.guide,'true');ptr('pointermove',215,200);frames(6);ptr('pointerup',215,200);frames(5);assert.equal(el.studio.dataset.guide,'false');
el.compositionTool.onclick();frames(20);el.muscle.value=65;events['muscle:input']();frames(5);assert.equal(view.dataset.morphing,'true');
console.log('PASS grab guide visibility and live slider response');
