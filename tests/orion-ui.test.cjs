const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),G=require('../cloud-client-orion-geometry.js');
const src=fs.readFileSync(__dirname+'/../cloud-client-orion-tools.js','utf8');
class El{
 constructor(tag){this.tag=tag;this.children=[];this.style={};this.attrs={};this.value='';this.disabled=false;this.textContent='';}
 append(...items){this.children.push(...items);}
 replaceChildren(...items){this.children=items;}
 setAttribute(k,v){this.attrs[k]=v;}
 remove(){this.removed=true;}
}
const descend=(el,p)=>p(el)?el:el.children.map(e=>descend(e,p)).find(Boolean);
function fixture(language='es'){
 const card=new El('div'),host=new El('div'),handlers={},layers=[],controls=[];
 const doc={createElement:tag=>new El(tag),querySelectorAll:()=>[],getElementById:id=>descend(card,e=>e.id===id)||null,querySelector:s=>s.includes('tayu-user-card')?card:null};
 const layer=(type,coords,options)=>({type,coords,options,handlers:{},bindTooltip(t){this.tooltip=t;return this;},addTo(group){group.items.push(this);return this},on(n,fn){this.handlers[n]=fn;return this}});
 const map={createPane:()=>({style:{}}),on:(n,f)=>handlers[n]=f,off:n=>delete handlers[n],fitBounds(x){this.bounds=x}};
 const L={control(options){const ctl={options,addTo(){this.el=this.onAdd();host.append(this.el);controls.push(this);return this;},remove(){this.el.remove();}};return ctl;},DomEvent:{disableClickPropagation(){},disableScrollPropagation(){}},layerGroup(){let x={items:[],addTo(){return this},clearLayers(){this.items=[];},remove(){this.removed=true}};layers.push(x);return x;},polygon:(...a)=>layer('polygon',...a),polyline:(...a)=>layer('polyline',...a),circleMarker:(...a)=>layer('point',...a),marker:(...a)=>layer('marker',...a),divIcon:x=>x};
 const window={OrionGeometry:G,confirm:()=>true,crypto:{randomUUID:()=> 'unique-id'}};vm.runInNewContext(src,{window,document:doc,localStorage:{getItem:()=>language,setItem(){}},setTimeout:()=>0});
 return {window,host,card,map,L,handlers,layers,controls};
}
const flush=()=>new Promise(r=>setImmediate(r));
test('language selector under profile uses saved Portuguese and switches to Spanish',()=>{
 const f=fixture('pt');let changed=0;f.window.OrionUI.initLanguage('site',()=>changed++);
 assert.equal(f.window.OrionUI.t('Dibujar lote'),'Desenhar talhão');assert.equal(f.window.OrionUI.locale(),'pt-BR');
 const s=descend(f.card,v=>v.id==='orionLangPicker');assert.equal(s.value,'pt');s.value='es';s.onchange();
 assert.equal(f.window.OrionUI.t('Dibujar lote'),'Dibujar lote');assert.equal(changed,1);
});
test('lot editor draws map vertices, saves, edits and deletes through server callback',async()=>{
 const f=fixture();let lots=[],revision=0,redraw=0;const messages=[];
 const editor=f.window.OrionUI.makeLotEditor({...f,getLots:()=>lots,getRevision:()=>revision,canEdit:()=>true,supported:()=>true,save:async(l,r)=>{assert.equal(r,revision);lots=JSON.parse(JSON.stringify(l));revision++},notify:s=>messages.push(s),redraw:()=>redraw++});
 function btn(text){return descend(f.host,v=>v.tag==='button'&&v.textContent===text);}
 const toggle=descend(f.host,v=>v.className==='orion-lot-toggle'),panel=descend(f.host,v=>v.className==='orion-lot-controls');
 assert.equal(f.controls[0].options.position,'topleft');assert.equal(panel.hidden,true);assert.equal(toggle.attrs['aria-expanded'],'false');
 toggle.onclick();assert.equal(panel.hidden,false);assert.equal(toggle.attrs['aria-expanded'],'true');
 btn('Dibujar lote').onclick();
 toggle.onclick();assert.equal(panel.hidden,true);
 f.handlers.click({latlng:{lat:99,lng:99}}); // hidden tool must not add drawing vertices
 toggle.onclick();
 for(const [lat,lng] of [[1,1],[1,2],[2,2],[2,1]])f.handlers.click({latlng:{lat,lng}});
 btn('Guardar').onclick();await flush();
 assert.equal(lots.length,1);assert.equal(lots[0].vertices.length,4);assert.equal(revision,1);
 btn('Editar lote').onclick();const marker=f.layers[1].items.find(x=>x.type==='marker');marker.handlers.dragend({target:{getLatLng:()=>({lat:1.1,lng:1})}});btn('Guardar').onclick();await flush();assert.equal(lots[0].vertices[0][0],1.1);assert.equal(revision,2);
 btn('Eliminar lote').onclick();await flush();assert.equal(lots.length,0);assert.equal(redraw,3);
 assert.equal(editor.cancel(),true);assert.equal(panel.hidden,true);assert.equal(editor.cancel(),false);editor.destroy();assert.equal(f.handlers.click,undefined);assert.equal(f.controls[0].el.removed,true);
});
test('old backend leaves lot controls unavailable',()=>{
 const f=fixture();f.window.OrionUI.makeLotEditor({...f,getLots:()=>[],getRevision:()=>0,canEdit:()=>false,supported:()=>false,save:async()=>{throw Error('unexpected')},notify(){},redraw(){}});
 const toggle=descend(f.host,v=>v.className==='orion-lot-toggle'),panel=descend(f.host,v=>v.className==='orion-lot-controls');assert.equal(panel.hidden,true);toggle.onclick();
 assert.ok(descend(panel,v=>String(v.textContent).includes('Actualización del servidor necesaria')));
 assert.equal(descend(panel,v=>v.tag==='button'),undefined);
});
