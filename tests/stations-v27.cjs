const fs=require('fs'),vm=require('vm'),assert=require('assert');
vm.runInThisContext(fs.readFileSync(__dirname+'/../index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1]);
const e=VYVU_LITE,dist=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]));let n=0,meshN=0,sets=0,maxError=0,maxJump=0,maxPlant=0,fail=[];
const finite=x=>Array.from(x).every(Number.isFinite);
for(let sex of ['male','female'])for(let preset of ['skinny','slim','balanced','muscular','power','fuller']){
 let b=e.build({frame:sex,height:174,...e.presets[preset]});
 for(let [category,entries] of Object.entries(e.workoutCatalog)){if(category==='free')continue;
  for(let [i,d] of entries.entries())for(let pos of e.stationGrip(category,i).positions)for(let type of e.stationGrip(category,i,'auto',pos).types){
   let g=e.stationGrip(category,i,type,pos),last=null,contact=null,err=0,jump=0,plant=0;sets++;
   assert.equal(g.position,pos);assert.equal(g.type,type);
   if(['Rope','V handle','V bar','Dual D handles','Multi-grip bar','neutral'].includes(pos))assert.deepEqual(g.types,['auto']);
   // Setup, full repetition, return of repetition, and reversed setup.
   let seq=[];for(let j=0;j<=60;j++)seq.push([j/60,0]);for(let j=1;j<=30;j++)seq.push([1,j/30]);for(let j=29;j>=0;j--)seq.push([1,j/30]);for(let j=59;j>=0;j--)seq.push([j/60,0]);
   for(let [u,p] of seq){let q=e.stationPose(b,category,i,g,u,p);assert(finite(q.frame.M));q.arms.forEach(a=>{assert(finite(a.pose.upper));assert(finite(a.pose.fore))});q.frame.legs.forEach(l=>{assert(finite(l.upper));assert(finite(l.lower))});n++;
    if(u===1){err=Math.max(err,...q.hands.map((h,k)=>dist(h,q.ideal[k])));if(contact&&['pullup','dip','pushup'].includes(d.key))plant=Math.max(plant,...q.hands.map((h,k)=>dist(h,contact[k])));if(!contact)contact=q.hands}
    if(last)jump=Math.max(jump,...q.hands.map((h,k)=>dist(h,last.hands[k])));last=q;
    if(u===1&&(p===0||p===1)){let m=e.stationGeometry(b,q,category==='machine'?200:100);assert(finite(m.positions)&&finite(m.normals)&&finite(m.colors));assert(m.indices.every(v=>v<m.positions.length/3));assert(m.indices.length<65535);meshN++}
   }
   maxError=Math.max(maxError,err);maxJump=Math.max(maxJump,jump);maxPlant=Math.max(maxPlant,plant);if(err>.035||jump>.075||plant>.026)fail.push({sex,preset,category,key:d.key,pos,type,err,jump,plant})
  }
 }
 console.log(sex,preset,n,fail.length)
}
console.log(JSON.stringify({sets,n,meshN,maxError,maxJump,maxPlant,fail},null,2));assert.equal(fail.length,0);
