const test=require('node:test'),assert=require('node:assert/strict');
const o=require('../cloud-client-orion-history.js');
const fixture={
 schema:'orion-demo-v1',site:{latitude:1,longitude:-80},
 operators:[{id:'DEMO-01',name:'Operador ficticio',simulated:true,color:'#ffffff'}],
 points:[{operator_id:'DEMO-01',timestamp:'2026-12-21T23:59:00-05:00',lat:1,lon:-80,battery_pct:50,event:'enfunde_simulado',simulated:true},{operator_id:'DEMO-01',timestamp:'2026-12-22T00:01:00-05:00',lat:1.01,lon:-80,battery_pct:49,simulated:true}]
};
test('coordinates: preserve zero and reject absent/invalid values',()=>{assert.deepEqual(o.position({lat:0,lon:0}),{lat:0,lon:0});assert.equal(o.position({lat:'',lon:0}),null);assert.equal(o.position({lat:91,lon:0}),null);});
test('demo data is explicit, dates are converted in Ecuador time and tracks are per day',()=>{const d=o.validateDemo(fixture);assert.equal(o.dateKey(d.points[0].time),'2026-12-21');assert.equal(o.groupTracks(d.points).size,2);assert.equal(d.points[0].event,'ENFUNDE SIMULADO');assert.throws(()=>o.validateDemo({...fixture,points:[{...fixture.points[0],simulated:false}]}));});
test('invalid dates rejected and single day spans local midnight',()=>{assert.throws(()=>o.bounds('2026-12-23','2026-12-21'));const [a,b]=o.bounds('2026-12-21','2026-12-21');assert.equal(a.toISOString(),'2026-12-21T05:00:00.000Z');assert.equal(b.toISOString(),'2026-12-22T04:59:59.999Z');});
test('CSV identifies simulation and neutralizes spreadsheet formulas',()=>{const d=o.validateDemo(fixture);d.operators[0].name='=1+1';const out=o.csv(d.operators,d.points);assert.ok(out.includes("'=1+1"));assert.ok(out.includes('DATOS DE EJEMPLO'));assert.ok(out.includes('"1","-80"'));});
test('actual telemetry only marks explicit enfunde events',()=>{const row={time:'2026-12-21T12:00:00Z',payload:{lat:1,lon:-80,battery_pct:50}};assert.equal(o.parseTelemetry(row,'x').event,'POSICIÓN');assert.equal(o.parseTelemetry({...row,payload:{...row.payload,event:'enfunde'}},'x').event,'ENFUNDE');assert.equal(o.parseTelemetry({...row,payload:{}},'x'),null);});

test('display aliases are scoped to historical example data',()=>{assert.equal(o.displayId('DEMO-ORION-01',true),'FSJ-01');assert.equal(o.displayId('DEMO-ORION-14',true),'FSJ-14');assert.equal(o.displayId('DEMO-ORION-01',false),'DEMO-ORION-01');assert.equal(o.displayId('REAL-01',true),'REAL-01');});
test('focus attenuates without hiding other operators and caps imagery zoom',()=>{assert.equal(o.trackStyle('A','A').opacity,1);assert.ok(o.trackStyle('B','A').opacity>0);assert.ok(o.trackStyle('B','A').opacity<.25);assert.deepEqual(o.trackStyle('A',null),o.trackStyle('B',null));assert.equal(o.TRACK_MAX_ZOOM,18);assert.equal(o.TRACK_NATIVE_ZOOM,17);});
