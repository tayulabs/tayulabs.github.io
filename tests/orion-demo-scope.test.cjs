const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(__dirname+'/../cloud-client-orion-history.js','utf8');
function runDemo(response,allowed=true){
 let apiCalls=[],domCalls=0, warnings=[];
 const doc={readyState:'complete',getElementById(){domCalls++;return null},querySelectorAll(){domCalls++;return []}};
 const win={__tayuEntryKeycloak:{authenticated:true},__tayuClientAccess:{role:'owner'},__tayuModuleEnabled:()=>allowed,__tayuApi:async path=>{apiCalls.push(path);if(response instanceof Error)throw response;if(path==='/orion/demo')return response;return []},addEventListener(){}};
 vm.runInNewContext(src,{window:win,document:doc,setInterval:()=>0,setTimeout:()=>0,console:{warn:(...x)=>warnings.push(x)}});
 return{win,apiCalls,warnings,get domCalls(){return domCalls}};
}
const wait=()=>new Promise(r=>setImmediate(r));
test('other customer: no assigned demo does not touch their DOM or dashboard map',async()=>{const f=runDemo({demo:null});await wait();assert.equal(f.win.AmeliaOrion.hasAssignedDemo(),false);assert.equal(f.win.AmeliaOrion.renderDashboardMaps,undefined);assert.equal(f.domCalls,0);assert.equal(f.apiCalls.join(','),'/orion/demo');});
test('old API/404 fallback does not touch other customer UI',async()=>{const f=runDemo(new Error('API 404'));await wait();assert.equal(f.win.AmeliaOrion.hasAssignedDemo(),false);assert.equal(f.domCalls,0);assert.equal(f.win.AmeliaOrion.renderDashboardMaps,undefined);});
test('a customer without Bananeras never queries demo',async()=>{const f=runDemo({demo:null},false);await wait();assert.equal(f.apiCalls.length,0);assert.equal(f.domCalls,0);});
test('valid assignment enables the only new panel and map',async()=>{const f=runDemo({site_id:'test-site',demo:{schema:'orion-demo-v1',site:{name:'Demo',latitude:1,longitude:1},operators:[{id:'DEMO',name:'Ficticio',simulated:true}],points:[{operator_id:'DEMO',timestamp:'2026-12-21T12:00:00-05:00',lat:1,lon:1,battery_pct:55,simulated:true}]}});await wait();assert.equal(f.win.AmeliaOrion.hasAssignedDemo(),true);assert.equal(typeof f.win.AmeliaOrion.renderDashboardMaps,'function');assert.ok(f.domCalls>0);});
