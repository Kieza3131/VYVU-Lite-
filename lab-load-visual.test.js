/* Every catalogue station / gear / grip path. Strict and partial share setup; repetitions are out of scope. Connected = numerical checks, not visual certification. */
const fs=require('fs'),vm=require('vm');const html=fs.readFileSync('index.html','utf8'),scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(x=>x.trim());vm.runInThisContext(scripts[0]);const engine=VYVU_LITE;require("./mesh-sourced.js");require("./mesh-gallery.js");let u=scripts[1];const take=(a,b)=>u.slice(u.indexOf(a),u.indexOf(b,u.indexOf(a)+1));
let code="const engine=VYVU_LITE,unique=a=>[...new Set(a)],stationOpt=(key,gear)=>({key,gear,name:key});let labState={},labCurrent=()=>current,current;"+take('const labCatalogue=','const labState=')+take('const labCompatibility=','/* A colour')+take('function labConfig(){','function labSave(){')+take('function labGripOptions(','function labAssignGear(')+take('const labSetupProfiles=','function labFreeGrip(')+take('const labGearModels=','function labRegistryItem(')+";globalThis.AUD={labCatalogue,labResolve,labConfig,labGripOptions,labMakeGrip,labModelID,labResolved,select:(x,group,g,load=20)=>{current=x;labState.category=group;labState.gear=g;labState.load=load}};";



vm.runInThisContext(code);
const A=AUD,body=engine.build(engine.presets.balanced),defsText=take('const gearDefs=','const grips=');
const defs=Function('const G=(name,icon,min,max,step=2.5)=>({name,load:min===undefined?null:{min,max,step}});'+defsText+';return gearDefs;')();
let paths=0,unchanged=[],errors=[],byGear={};
function sig(m){let h=2166136261;for(let a of [m.positions,m.colors,m.indices])for(let x of a){h=Math.imul(h^(Math.round(x*1e5)|0),16777619)}return h>>>0}
function shape(ex,gi,st,gear,style,load){
 A.select(ex,gi,gear,load);let sp=A.labResolved(st,gear,style);
 if(gear==='vest')return engine.clothingFit(body,'vest',load);
 if(gear==='belt'){let q=engine.beltPose(body,engine.equipmentFrame({pos:[0,0,0]}),load,null,1/60);return engine.beltAccessoryMesh(q,engine.wearablePlateMasses(load))}
 if(sp.kind==='free'){let w=engine.equipmentSpec({db:'dumbbells',bb:'olympic',ez:'ez'}[gear],load);return engine.equipmentMesh(w,.42,body.rig.hand)}
 let g=A.labMakeGrip({...sp,load,visible:true});let q=engine.stationPose(body,sp.category,sp.index,g,1,0,0);if(sp.category==='cable'){engine.cableAttachmentStep(body,q,null,1/60);q=engine.aimStationHands(body,q)}q=engine.stabilizeStation(body,q,null,1/60,{load,staticReady:true});return engine.stationGeometry(body,q,load)
}
for(let [gi,c] of A.labCatalogue.entries())for(let ex of c.items){A.select(ex,gi,null);let cfg=A.labConfig();for(let st of cfg.choices)for(let gear of st.gear){let d=defs[gear]?.load;if(!d)continue;A.select(ex,gi,gear);let styles=A.labGripOptions(cfg,st);if(!styles.length)styles=[null];for(let style of styles){paths++;byGear[gear]=(byGear[gear]||0)+1;try{let midLoad=d.min+Math.floor((d.max-d.min)/d.step/2)*d.step,low=shape(ex,gi,st,gear,style,d.min),mid=shape(ex,gi,st,gear,style,midLoad),high=shape(ex,gi,st,gear,style,d.max);for(let m of [low,mid,high])if(!m?.indices?.length||m.positions.length/3>65535||!m.positions.every(Number.isFinite)||m.indices.some(i=>i>=m.positions.length/3))throw Error('invalid mesh');if(sig(low)===sig(mid)||sig(mid)===sig(high))unchanged.push([ex.name,st.key,gear,style])}catch(e){errors.push([ex.name,st.key,gear,style,e.message])}}}}
console.log(JSON.stringify({paths,byGear,unchanged,errors},null,2));if(unchanged.length||errors.length)process.exitCode=1;
