const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(__dirname+'/../index.html','utf8'),scripts=[...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
scripts.forEach(x=>new vm.Script(x));
vm.runInThisContext(scripts[0]);
const el={},events={},uniforms={},queue=[],eqMatrices=[];let calls=0,clock=0;
function elem(id,attrs={}){return {id,dataset:{},style:{setProperty(){}},value:attrs.value||'',min:attrs.min||'',max:attrs.max||'',textContent:'',setAttribute(k,v){this[k]=v},addEventListener(k,v){events[id+':'+k]=v},getBoundingClientRect(){return {left:0,top:0,width:390,height:420}},setPointerCapture(){}}}
for(let m of src.matchAll(/<[^>]+id="([^"]+)"[^>]*>/g)){let attrs=Object.fromEntries([...m[0].matchAll(/(value|min|max)="([^"]+)"/g)].map(x=>[x[1],x[2]]));el[m[1]]=elem(m[1],attrs)}
const frameButtons=['male','female'].map(x=>Object.assign(elem(x),{dataset:{frame:x}})),presetButtons=Object.keys(VYVU_LITE.presets).map(x=>Object.assign(elem(x),{dataset:{preset:x}}));
const gl=new Proxy({getShaderParameter:()=>true,getProgramParameter:()=>true,getUniformLocation:(_,k)=>k,getAttribLocation:(_,k)=>k,uniform3f(k,...v){uniforms[k]=v},uniform3fv(k,v){uniforms[k]=Array.from(v)},uniform2f(k,...v){uniforms[k]=v},uniform1f(k,v){uniforms[k]=v},uniformMatrix4fv(k,_,v){uniforms[k]=Array.from(v)},drawElements(){calls++;if(uniforms.handLight===0&&uniforms.object)eqMatrices.push({m:uniforms.object.slice(),rot:uniforms.rot.slice(),scale:uniforms.scale.slice(),pan:uniforms.panY,st:uniforms.stature,balance:uniforms.balance?.slice()||[0,0]});if(eqMatrices.length>30)eqMatrices.shift()}},{get(t,k){return k in t?t[k]:(typeof k==='string'&&k===k.toUpperCase()?1:()=>({}))}});
el.avatar.getContext=()=>gl;global.document={getElementById:id=>el[id],querySelectorAll:q=>q.includes('data-frame')?frameButtons:presetButtons};global.devicePixelRatio=1;global.requestAnimationFrame=f=>{queue.push(f);return queue.length};global.ResizeObserver=class{observe(){}};vm.runInThisContext(scripts[1].replace(/\}\)\(\);\s*$/, `globalThis.qa={get:()=>({workoutCategory,stationIndex,stationState,stationStage,stationRep,stationVisual,stationDrag,body,kinFrame,lastArms,eqTime,returnClock,returnStage,interactionContact,grabTrack:typeof grabTrack==="undefined"?null:grabTrack,solverMs:typeof solverMs==="undefined"?0:solverMs,solverSteps:typeof solverSteps==="undefined"?0:solverSteps,eqSpec,eqMesh,eqObjects,station,held,eqState,playing,phase,weightGrab,grabActive,grabSpring,react,frameHulls,yaw,zoom,grabPoint,releaseArms,eqDrop,grip:currentGrip(0)}),gear:chooseEquipment,angle:(a)=>{yaw=targetYaw=a;requestDraw()},phase:p=>{phase=p;requestDraw()},project:q=>{let r=canvas.getBoundingClientRect(),sy=.94*zoom,st=stature();return {x:r.width*(1+renderPanX(sy,r.width/r.height)+(q[0]*Math.cos(yaw)-q[2]*Math.sin(yaw))*st*sy/(r.width/r.height))/2,y:r.height*(1-renderPanY(sy)-(q[1]*st-.73)*sy)/2}},pick,pickWeight};})();`));
function frames(n,ms=16.67){for(let i=0;i<n;i++){const cb=queue.shift();if(cb)cb(clock+=ms)}}
const E=VYVU_LITE, sm=(a,b,x)=>{let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t),dist=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]));

frames(1);
let count=0;
for(let cat of ['cable','machine','calisthenic']){
 el.categoryCycle.onclick();frames(45);assert.equal(qa.get().workoutCategory,cat);
 for(let [i,d] of E.workoutCatalog[cat].entries()){
  assert.equal(qa.get().stationIndex,i);
  let g=E.stationGrip(cat,i);assert.equal(el.gripPosition.disabled,g.positions.length<2);
  for(let j=0;j<g.positions.length;j++){el.gripPosition.onclick();frames(25)}
  el.motion.onclick();frames(280);assert.equal(qa.get().stationState,'held',d.name);
  let s=qa.get();assert(s.stationVisual.hands.every(q=>q.every(Number.isFinite)));
  if(cat==='cable'){
   el.grab.onclick();frames(4);let pos=qa.project(qa.get().stationVisual.hands[0]);events['avatar:pointerdown']({pointerId:1,clientX:pos.x,clientY:pos.y});
   assert(qa.get().stationDrag,'handle not captured');
   events['avatar:pointermove']({pointerId:1,clientX:pos.x,clientY:pos.y-55});frames(20);assert(qa.get().stationRep>=0&&qa.get().stationRep<=1);
   events['avatar:pointerup']({pointerId:1,clientX:pos.x,clientY:pos.y-55});assert.equal(qa.get().stationDrag,null);el.rotate.onclick()
  }
  el.motion.onclick();frames(320);assert.equal(qa.get().stationState,'ground',d.name+' return');
  count++;console.log('PASS UI',cat,d.name);if(i<E.workoutCatalog[cat].length-1){el.exerciseCycle.onclick();frames(40)}
 }
}
el.categoryCycle.onclick();frames(100);assert.equal(qa.get().workoutCategory,'free');assert.equal(qa.get().eqSpec.type,'dumbbells');console.log('PASS',count,'new exercise UI cycles and free return');
