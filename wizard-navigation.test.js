const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
let u=[...fs.readFileSync('index.html','utf8').matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)][1][1];
const take=(a,b)=>u.slice(u.indexOf(a),u.indexOf(b,u.indexOf(a)+1));
let code=take('const labCatalogue=','const labRoot=')+take('const labOption=','function labExerciseIcon(')+take('const labCompatibility=','/* A colour')+take('function labCurrent(){','const labStepNames=')+ `
let labWizard=true;function labReadyReset(){}let rendered=0;function labRender(){rendered++}const AD={saveNavigation:()=>{},deferSelection:()=>false,beforeSelection:()=>null,afterSelection:()=>{}};
let leaves=0,edges=0;function walk(){let s=labState.step;if(s==='complete'){leaves++;return}
let c=labConfig(),station=c?.choices[labState.station],choices={category:()=>labCatalogue.map((_,i)=>i),exercise:()=>labCatalogue[labState.category].items.map((_,i)=>i),station:()=>c.choices.map((_,i)=>i),gear:()=>station.gear,load:()=>[true],grip:()=>labGripOptions(c,station),form:()=>forms.map(x=>x.name)}[s]();assert(choices.length,s);
for(let k of choices){let prev=JSON.stringify(labState),len=labHistory.length;labSelect(s,k);edges++;assert.equal(labHistory.length,len+1);assert.notEqual(labState.step,s);walk();labBackStep();assert.equal(JSON.stringify(labState),prev);assert.equal(labHistory.length,len)}}
walk();assert.equal(labHistory.length,0);assert.equal(labState.step,'category');console.log({completeConfigurations:leaves,forwardAndBackEdges:edges});`;
vm.runInNewContext(code,{assert,console});
