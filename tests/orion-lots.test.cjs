const test=require('node:test'),assert=require('node:assert/strict'),G=require('../cloud-client-orion-geometry.js'),h=require('../cloud-client-orion-history.js');
const lots=[{id:'a',name:'Lote A',vertices:[[0,0],[0,2],[2,2],[2,0]]},{id:'b',name:'Lote B',vertices:[[1,1],[1,3],[3,3],[3,1]]}];
test('polygon validation and boundary inclusion',()=>{
 assert.equal(G.validPolygon(lots[0].vertices),true);
 assert.equal(G.containsPoint(lots[0].vertices,1,1),true);
 assert.equal(G.containsPoint(lots[0].vertices,0,1),true);
 assert.equal(G.containsPoint(lots[0].vertices,3,3),false);
 assert.equal(G.validPolygon([[0,0],[2,2],[0,2],[2,0]]),false);
 assert.equal(G.validPolygon([[0,0],[1,1],[2,2]]),false);
 assert.equal(G.hasValidLots(lots),true);
 assert.equal(G.hasValidLots([...lots,{...lots[0],id:'c'}]),false);
 assert.deepEqual(G.lotNames(lots,{lat:1.5,lon:1.5}),['Lote A','Lote B']);
});
test('concave polygon inclusion',()=>{
 const p=[[0,0],[0,3],[1,3],[1,1],[3,1],[3,0]];
 assert.equal(G.validPolygon(p),true);
 assert.equal(G.containsPoint(p,2,2),false);
 assert.equal(G.containsPoint(p,2,.5),true);
});
test('CSV distinguishes generated/replayed points and computes lots against current polygons',()=>{
 const operators=[{id:'DEMO-ORION-01',name:'Operador ejemplo'}];
 const sample={id:'DEMO-ORION-01',time:'2026-12-21T12:00:00Z',lat:1.5,lon:1.5,battery:70,event:'ENFUNDE SIMULADO',simulated:true,sourceDate:'2026-02-06',origin:'historical_replay'};
 const csv=h.csv(operators,[sample,{...sample,lat:5,lon:5,origin:'synthetic',sourceDate:''}],'demo',lots);
 assert.match(csv,/"lote"/);assert.match(csv,/Lote A \| Lote B/);assert.match(csv,/Sin lote/);
 assert.match(csv,/histórico reproducido/);assert.match(csv,/posición generada/);assert.match(csv,/2026-02-06/);assert.match(csv,/FSJ-01/);
 assert.match(h.csv(operators,[sample],'demo',[]),/Sin lote/);
});
