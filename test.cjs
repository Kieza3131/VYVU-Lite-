const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(__dirname+'/index.html','utf8'),scripts=[...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
scripts.forEach(x=>new vm.Script(x));
vm.runInThisContext(scripts[0]);
let cases=[];for(let frame of ['male','female']){for(let [name,p] of Object.entries(VYVU_LITE.presets))cases.push([frame+'-'+name,{height:174,frame,...p}]);for(let [name,p] of Object.entries({small:{height:205,bone:3,muscle:8,fatMass:3},large:{height:145,bone:18,muscle:80,fatMass:100,abdomen:100,chest:100,glute:100,thigh:100,arm:100,breast:12,buttock:12,stomach:12},central:{height:145,bone:9,muscle:8,fatMass:100,abdomen:100,chest:-100,glute:-100,thigh:-100,arm:-100,stomach:12},lower:{height:160,bone:9,muscle:20,fatMass:90,abdomen:-100,chest:-100,glute:100,thigh:100,arm:-100,buttock:12}}))cases.push([frame+'-'+name,{frame,...p}]);}
for(let [label,p] of cases){let m=VYVU_LITE.build(p),n=m.vertexCount,e=new Map(),adj=Array.from({length:n},()=>[]),f=m.indices;for(let i=0;i<f.length;i+=3){let a=f[i],b=f[i+1],c=f[i+2];for(let [x,y] of [[a,b],[b,c],[c,a]]){let k=Math.min(x,y)*n+Math.max(x,y);e.set(k,(e.get(k)||0)+1);adj[x].push(y);adj[y].push(x)}}let seen=new Set(),components=0;for(let i=0;i<n;i++){if(seen.has(i))continue;components++;let q=[i];seen.add(i);for(let j=0;j<q.length;j++)for(let x of adj[q[j]])if(!seen.has(x)){seen.add(x);q.push(x)}}let bad=[...e.values()].filter(x=>x!==2).length,err=Math.abs(m.volume/m.target-1)*100;console.log(label,'triangles',m.triangleCount,'components',components,'irregular edges',bad,'volume error',err.toFixed(3)+'%');assert(m.positions.every(Number.isFinite)&&m.normals.every(Number.isFinite)&&m.softness.every(Number.isFinite));assert.equal(components,1);assert.equal(bad,0);assert(err<1)}
// Hair shells stay separate from composition and have a small static vertex budget.
const comparison=Object.fromEntries(Object.entries(VYVU_LITE.presets).map(([k,p])=>[k,VYVU_LITE.build({frame:'male',height:174,...p})]));
for(let [k,b] of Object.entries(comparison)){for(let style of ['bald','crop','swept','bob','pony']){let hair=VYVU_LITE.hairMesh(b,style);if(style==='bald'){assert.equal(hair,null);continue}assert(hair.positions.every(Number.isFinite)&&hair.normals.every(Number.isFinite));assert(hair.indices.every(i=>i<hair.positions.length/3));assert(hair.indices.length/3<2500);}}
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
 for(let i=0;i<b.vertexCount;i++){let j=i*3,w=b.rigWeights[j],f=b.rigWeights[j+1];assert(w>=0&&f>=0&&w+f<=1.000001);let a=VYVU_LITE.poseVertex(b,i,0,rest),e=VYVU_LITE.poseVertex(b,i,1,end);assert(e.every(Number.isFinite));restVertices.push(a);endVertices.push(e);if(Math.abs(b.positions[j])<.045)centralMovement=Math.max(centralMovement,distance(a,e));if(Math.abs(b.positions[j])>rig.wrist[0]-.05&&b.positions[j+1]<.91&&b.positions[j+1]>.79)handWeights.push(f)}
 assert(centralMovement<.002);assert(handWeights.reduce((a,b)=>a+b,0)/handWeights.length>.95);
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
const el={},events={},uniforms={},queue=[];let calls=0,clock=0;
function elem(id,attrs={}){return {id,dataset:{},style:{setProperty(){}},value:attrs.value||'',min:attrs.min||'',max:attrs.max||'',textContent:'',setAttribute(k,v){this[k]=v},addEventListener(k,v){events[id+':'+k]=v},getBoundingClientRect(){return {left:0,top:0,width:390,height:420}},setPointerCapture(){}}}
for(let m of src.matchAll(/<[^>]+id="([^"]+)"[^>]*>/g)){let attrs=Object.fromEntries([...m[0].matchAll(/(value|min|max)="([^"]+)"/g)].map(x=>[x[1],x[2]]));el[m[1]]=elem(m[1],attrs)}
const frameButtons=['male','female'].map(x=>Object.assign(elem(x),{dataset:{frame:x}})),presetButtons=Object.keys(VYVU_LITE.presets).map(x=>Object.assign(elem(x),{dataset:{preset:x}}));
const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getUniformLocation:(_,k)=>k,getAttribLocation:(_,k)=>k,uniform3f(k,...v){uniforms[k]=v},uniform3fv(k,v){uniforms[k]=Array.from(v)},uniform2f(k,...v){uniforms[k]=v},uniform1f(k,v){uniforms[k]=v},drawElements(){calls++}},{get(t,k){return k in t?t[k]:(typeof k==='string'&&k===k.toUpperCase()?1:()=>({}))}});
el.avatar.getContext=()=>gl;global.document={getElementById:id=>el[id],querySelectorAll:q=>q.includes('data-frame')?frameButtons:presetButtons};global.devicePixelRatio=1;global.requestAnimationFrame=f=>{queue.push(f);return queue.length};global.ResizeObserver=class{observe(){}};vm.runInThisContext(scripts[1]);
function frames(n){for(let i=0;i<n;i++){const cb=queue.shift();if(cb)cb(clock+=16.67)}}
frames(1);assert(calls>0);el.hair.onclick();frames(1);assert(el.hair.textContent.includes('Side sweep'));const ptr=(type,x,y)=>events['avatar:'+type]({pointerId:1,clientX:x,clientY:y});
ptr('pointerdown',180,230);ptr('pointermove',250,230);frames(8);assert(Math.abs(uniforms.wobble[0])>.0001);ptr('pointerup',250,230);frames(180);assert(Math.abs(uniforms.wobble[0])<.001);
el.resetView.onclick();frames(120);el.grab.onclick();ptr('pointerdown',195,190);ptr('pointermove',220,198);frames(15);assert(Math.hypot(...uniforms.grabDelta)>.005);ptr('pointerup',220,198);frames(180);assert(Math.hypot(...uniforms.grabDelta)<.001);
el.motion.onclick();frames(30);assert(uniforms.motion[0]>0);assert(uniforms.elbowAngle>0);assert(Math.hypot(...uniforms.wobble)>.0001);el.motion.onclick();frames(24);assert(uniforms.motion[1]>0);assert(uniforms.elbowAngle>0);el.motion.onclick();frames(180);assert(Math.hypot(...uniforms.wobble)<.001);
console.log('PASS interactions: rotation impulse, grab return, curl/squat and exercise jiggle, spring settles');
