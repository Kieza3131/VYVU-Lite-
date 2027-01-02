const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
vm.runInThisContext([...fs.readFileSync('index.html','utf8').matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)][0][1]);
const E=VYVU_LITE,near=(a,b,t=1e-5)=>Math.abs(a-b)<t;
const snap=q=>({root:Array.from(q.frame.M),hands:q.hands.map(v=>v.slice()),feet:q.frame.legs.map(v=>v.ankle.slice()),elbows:q.arms.map(a=>a.hint.slice()),knees:q.frame.legs.map(v=>v.pole.slice()),head:[0,0],footYaw:[0,0],footPitch:[0,0],footRoll:[0,0],spine:[[0,0,0],[0,0,0]],twist:[0,0],close:[0,0],anchors:[false,false,false,false],rep:0});
let checks=0,min=Infinity;
for(const params of [{fatMass:6},{fatMass:14},{fatMass:55},{fatMass:90},{frame:'female',fatMass:55},{muscle:75,fatMass:14}]){
 const b=E.build({...E.presets.balanced,...params}),q=E.stationPose(b,'calisthenic',0,E.stationGrip('calisthenic',0),0,0),p=snap(q),base=E.designerGroundPose(b,q,p).pose;
 for(let name of ['pelvis','thoracic','handR','ankleL','elbowR','kneeL']){let t=E.designerEdit(b,base,p,name,[0,-1.2,0]),o=E.designerGroundPose(b,q,t),y=E.designerFloor(b,o.pose);assert(y>=-.002,name+' below floor: '+y);min=Math.min(y,min);checks++}
 for(let i=0;i<3;i++){let t=E.designerEdit(b,base,p,'pelvis',[0,0,0],i,1.25),o=E.designerGroundPose(b,q,t),y=E.designerFloor(b,o.pose);assert(y>=-.002,'rotated root below floor '+y);min=Math.min(y,min);checks++}
 let t=structuredClone(p);t.hands[0][1]+=.24;t.hands[1][2]+=.2;t.feet[0][1]+=.2;t.feet[1][2]+=.12;let m=E.designerMirror(b,t,3);for(let pair of ['hands','feet']){assert(near(m[pair][0][0],-m[pair][1][0]));assert(near(m[pair][0][1],m[pair][1][1]));assert(near(m[pair][0][2],m[pair][1][2]));}checks+=2;
}
console.log({checks,minFloorSample:min,profiles:6});
