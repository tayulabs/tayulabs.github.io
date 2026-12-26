/* ORIÓN GPS: historical tracks and explicitly labelled demonstrations.
 * No customer-specific data or credentials belong in this public source. */
(function(root){
'use strict';
const G=root.OrionGeometry || (typeof module==='object'&&module.exports?require('./cloud-client-orion-geometry.js'):null);
const t=s=>root.OrionUI?.t(s)??s;
const lotList=(lots,p)=>G?.lotNames(lots,p)||[];
const lotText=(lots,p)=>lotList(lots,p).join(' | ')||t('Sin lote');
const replayLabel='Datos de ejemplo · recorridos históricos reproducidos; perfiles, batería y eventos simulados.';
const generatedLabel='Datos de ejemplo · día 21: recorrido histórico reproducido; días 22–23: recorridos generados. Perfiles, baterías y eventos simulados.';
const palette=['#f59e0b','#0ea5e9','#ec4899','#16a34a','#f97316','#8b5cf6','#dc2626','#0d9488','#d946ef','#2563eb','#84cc16','#eab308','#fb7185','#64748b'];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const numeric=v=>v===null||v===undefined||v===''?null:Number.isFinite(Number(v))?Number(v):null;
function position(p={}) {
  const lat=numeric(p.lat??p.latitude??p.location?.lat??p.location?.latitude??p.gps?.lat);
  const lon=numeric(p.lon??p.lng??p.longitude??p.location?.lon??p.location?.lng??p.location?.longitude??p.gps?.lon);
  return lat!==null&&lon!==null&&Math.abs(lat)<=90&&Math.abs(lon)<=180?{lat,lon}:null;
}
// Public-facing aliases are intentionally separate from the persisted operator IDs.
const displayId=(id,example)=>example?String(id).replace(/^DEMO-ORION-(\d+)$/i,(_,n)=>'FSJ-'+n.padStart(2,'0')):String(id);
const TRACK_MAX_ZOOM=18, TRACK_NATIVE_ZOOM=17;
function trackStyle(id,focused){
  const dim=Boolean(focused&&id!==focused), highlighted=Boolean(focused&&id===focused);
  return {opacity:dim ? .17 : highlighted ? 1 : .85,fillOpacity:dim ? .13 : highlighted ? 1 : .85,weight:highlighted?4:3};
}
const color=(value,fallback)=>/^#[0-9a-f]{6}$/i.test(String(value))?value:fallback;
const dateKey=(ts)=>{const d=new Date(ts);if(!Number.isFinite(d.valueOf()))return'';return new Date(d.valueOf()-5*3600000).toISOString().slice(0,10)};
const formatTime=(ts)=>new Date(ts).toLocaleString(root.OrionUI?.locale()||'es-EC',{timeZone:'America/Guayaquil',hour12:false});
function bounds(from,to) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(from)||!/^\d{4}-\d{2}-\d{2}$/.test(to)||from>to)throw Error('Selecciona un rango de fechas válido.');
  const a=new Date(from+'T00:00:00-05:00'),b=new Date(to+'T23:59:59.999-05:00');
  if(!Number.isFinite(a.valueOf())||!Number.isFinite(b.valueOf())||b-a>31*86400000)throw Error('Selecciona hasta 31 días.');
  return [a,b];
}
function validateDemo(d) {
  if(d?.schema!=='orion-demo-v1'||!Array.isArray(d.operators)||!Array.isArray(d.points)||d.operators.length<1||d.operators.length>100||d.points.length>100000)throw Error('Archivo de demostración no válido.');
  const site=position(d.site);if(!site)throw Error('El archivo no tiene coordenadas de finca válidas.');
  const ids=new Set();
  const operators=d.operators.map((o,i)=>{
    if(typeof o.id!=='string'||!o.id||o.id.length>80||ids.has(o.id)||typeof o.name!=='string'||!o.name||o.name.length>100||o.simulated!==true)throw Error('Perfil demo no válido.');
    ids.add(o.id);
    return{id:o.id,name:o.name,age:numeric(o.age),color:color(o.color,palette[i%palette.length]),role:'Enfundador (perfil de ejemplo)'};
  });
  const points=d.points.map(p=>{
    const xy=position(p),time=new Date(p.timestamp),bat=numeric(p.battery_pct);
    if(!xy||!ids.has(p.operator_id)||!Number.isFinite(time.valueOf())||bat===null||bat<0||bat>100||p.simulated!==true)throw Error('Punto demo no válido.');
    return{...xy,id:p.operator_id,time:time.toISOString(),battery:bat,event:p.event==='enfunde_simulado'?'ENFUNDE SIMULADO':'POSICIÓN',sourceDate:String(p.source_date||''),origin:p.position_origin==='synthetic'?'synthetic':'historical_replay',simulated:true};
  }).sort((a,b)=>a.time.localeCompare(b.time));
  if(!points.length)throw Error('No hay puntos en el archivo.');
  return{site:{...site,name:String(d.site.name||'Finca')},operators,points,exampleRevision:d.example_revision, lots:G?.hasValidLots(d.lots)?d.lots:[],lotsRevision:Number.isSafeInteger(d.lots_revision)&&d.lots_revision>=0?d.lots_revision:0};
}
function csvCell(v){let t=String(v??'');if(/^[=+@\-]/.test(t)&&!/^[-+]?[0-9]+(\.[0-9]+)?$/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"';}
function csv(operators,points,mode,lots=[]) {
  const by=new Map(operators.map(o=>[o.id,o]));
  const rows=[['operador','equipo','fecha_hora_Ecuador','latitud','longitud','bateria_pct','evento','lote','origen_posicion','tipo_dato','fecha_original'].map(t)];
  for(const p of points)rows.push([by.get(p.id)?.name||displayId(p.id,p.simulated),displayId(p.id,p.simulated),formatTime(p.time),p.lat,p.lon,p.battery,t(p.event),lotText(lots,p),t(p.simulated?(p.origin==='synthetic'?'generado':'histórico reproducido'):'Telemetría'),t(p.simulated?(p.origin==='synthetic'?'DATOS DE EJEMPLO (posición generada; perfil, batería y eventos simulados)':'DATOS DE EJEMPLO (recorrido histórico reproducido; perfil, batería y eventos simulados)'):'TELEMETRÍA'),p.sourceDate||'']);
  return '\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n');
}
function groupTracks(points){const groups=new Map();for(const p of points){const k=p.id+'|'+dateKey(p.time);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(p);}return groups;}
function parseTelemetry(row,id){const p=row?.payload||{},xy=position(p),time=new Date(row?.time||row?.timestamp),b=numeric(p.battery_pct??p.battery??p.bateria??p.power?.battery_pct);
  if(!xy||!Number.isFinite(time.valueOf()))return null;
  const event=String(p.event??p.event_type??'').toLowerCase();
  return{...xy,id,time:time.toISOString(),battery:b!==null&&b>=0&&b<=100?b:null,event:['enfunde','bagging','racimo_enfundado'].includes(event)?'ENFUNDE':'POSICIÓN',simulated:false};
}
const isOrion=d=>[d.profile_key,d.device_type,d.profile_name,d.name].some(x=>/ori[oó]n/i.test(String(x||'')));
const api=()=>root.__tayuApi;
const asArray=x=>Array.isArray(x)?x:[];
const state={sites:[],sitesLoading:false,sitesLoaded:false,map:null,layer:null,demo:null,mode:'real',operators:[],points:[],selected:new Set(),custom:new Map(),busy:false,request:0,visible:false,realSignature:'',status:'',modeEpoch:0,savedDemo:null,savedDemoLoading:false,savedDemoLoaded:false,serverDemoSiteId:null,colorWrites:new Map(),focusedId:null,mapHost:null,mapResize:null,mapWidth:0,mapHeight:0,mapPendingFit:true,lotEditor:null};
const widgetMaps=new Map();
const byId=id=>document.getElementById(id);
const el=()=>byId('orionHistoryPanel');
const allowed=()=>typeof root.__tayuModuleEnabled==='function'&&root.__tayuModuleEnabled('bananeras');
const authorized=()=>Boolean(root.__tayuEntryKeycloak?.authenticated&&root.__tayuClientAccess);
function hasAssignedDemo(){return Boolean(authorized()&&allowed()&&state.savedDemo);}
function permittedSite(site) {
  const a=root.__tayuClientAccess;
  if(!a)return false;
  return !a.site_restricted||asArray(a.site_ids).some(id=>String(id)===String(site.id));
}
async function loadSites(){
  if(!hasAssignedDemo()||state.sitesLoading||state.sitesLoaded||typeof api()!=='function')return;
  state.sitesLoading=true;
  try{
    const access=root.__tayuClientAccess,role=String(access.role||'').toLowerCase();
    let sites=asArray(access.sites);
    if(!sites.length)try{sites=asArray(await api()('/dashboard/sites'));}catch(_){}
    if(!sites.length&&['owner','admin'].includes(role))try{sites=asArray(await api()('/client-admin/sites'));}catch(_){}
    if(!sites.length&&root.__tayuModuleEnabled?.('satellite'))try{sites=asArray(await api()('/satellite/sites'));}catch(_){}
    state.sites=sites.filter(s=>permittedSite(s)&&position(s)).map(s=>({...position(s),id:s.id,name:s.name||'Sitio',type:s.site_type,sector:s.site_sector}));
    state.sitesLoaded=true;
  }finally{state.sitesLoading=false;}
  renderDashboardMaps();if(state.map&&state.points.length===0)draw(true);
}
async function loadStoredDemo(){
  if(!authorized()||!allowed()||state.savedDemoLoading||state.savedDemoLoaded||typeof api()!=='function')return;
  state.savedDemoLoading=true;
  try{
    const response=await api()('/orion/demo');
    if(response?.demo&&typeof response.site_id==='string'){
      const parsed=validateDemo(response.demo);
      const colors=new Map();
      for(const o of parsed.operators){const c=response.colors?.[o.id];if(/^#[0-9a-f]{6}$/i.test(String(c)))colors.set(o.id,c);}
      state.savedDemo={data:parsed,siteId:response.site_id,colors,lots:parsed.lots,lotsRevision:parsed.lotsRevision,lotsSupported:response.lots_supported===true,lotsCanEdit:response.lots_can_edit===true};
      root.OrionUI?.initLanguage(response.site_id,languageChanged);
      mount();
      root.__tayuOrionSyncStatus?.();
      // mount() initializes the assigned history, including when the view is created later.
      loadSites().catch(()=>{});
    }
    state.savedDemoLoaded=true;
  }catch(error){
    // Older API deployments do not yet offer private demo storage. Local import stays usable.
    state.savedDemoLoaded=true;
    console.warn('ORION demonstration service unavailable:',error?.message||'request failed');
  }finally{state.savedDemoLoading=false;}
}
function activeLots(){return state.savedDemo?.lots||[];}
function languageChanged(){
  if(!el())return;setStatus(state.status);render(false);state.lotEditor?.refresh();
}
async function saveLots(lots,revision){
  if(!hasAssignedDemo()||!state.savedDemo.lotsCanEdit||!state.savedDemo.lotsSupported||!G?.hasValidLots(lots)||typeof root.__tayuApiPost!=='function')throw Error('Not authorized');
  const assignment=state.savedDemo;
  const result=await root.__tayuApiPost('/orion/demo/lots',{site_id:assignment.siteId,revision,lots});
  if(state.savedDemo!==assignment||!G.hasValidLots(result?.lots)||!Number.isSafeInteger(result?.revision)||result.revision!==revision+1)throw Error('Invalid lot response');
  assignment.lots=result.lots;assignment.lotsRevision=result.revision;
}
function persistDemoColor(id,value){
  const siteId=state.serverDemoSiteId;
  if(state.mode!=='demo'||!siteId||typeof root.__tayuApiPost!=='function')return;
  const old=state.colorWrites.get(id)||Promise.resolve();
  const write=old.catch(()=>{}).then(async()=>{
    await root.__tayuApiPost('/orion/demo/color',{site_id:siteId,operator_id:id,color:value});
    if(state.savedDemo?.siteId===siteId)state.savedDemo.colors.set(id,value);
    if(state.serverDemoSiteId===siteId)setStatus('Color del operador guardado.');
  }).catch(()=>{if(state.serverDemoSiteId===siteId)setStatus('El color cambió localmente; no fue posible guardarlo en el servidor.');});
  state.colorWrites.set(id,write);
}
function currentOrion(){
  const ds=asArray(root.__tayuRealDevices).filter(isOrion);
  return ds.map((d,i)=>{
    const operator=d.configuration?.orion?.operator||d.configuration?.operator||{};
    return{id:String(d.device_key),name:String(operator.name||d.name||d.device_key),age:numeric(operator.age),role:String(operator.role||'ORIÓN GPS'),color:color(operator.color,palette[i%palette.length]),site_id:d.site_id};
  });
}
function latestPoints(ops){
  const ids=new Set(ops.map(o=>o.id)),latest=new Map();
  for(const row of asArray(root.__tayuLastTelemetry)){
    const id=String(row.device_key);if(!ids.has(id))continue;
    const p=parseTelemetry(row,id);if(p&&(!latest.has(id)||p.time>latest.get(id).time))latest.set(id,p);
  }
  return [...latest.values()];
}
const realSite=()=>state.sites.find(s=>String(s.type||s.sector||'').toLowerCase().includes('banan'))||state.sites[0];
function mapInit(host,track=false){
  const m=root.L.map(host,{zoomControl:true,preferCanvas:true,...(track?{maxZoom:TRACK_MAX_ZOOM}:{})}).setView([-1.8312,-78.1834],6);
  if(!track&&typeof root.addSatelliteLayer==='function')root.addSatelliteLayer(m);
  else root.L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:track?TRACK_MAX_ZOOM:19,...(track?{maxNativeZoom:TRACK_NATIVE_ZOOM}:{}),attribution:'Imágenes © Esri'}).addTo(m);
  return m;
}
function popup(title,lines){const box=document.createElement('div'),h=document.createElement('strong');h.textContent=title;box.append(h);for(const text of lines){const d=document.createElement('div');d.textContent=text;box.append(d);}return box;}
function renderDashboardMaps(){
  if(!hasAssignedDemo()||!root.L)return;
  for(const [host,s] of widgetMaps)if(!host.isConnected){s.map.remove();widgetMaps.delete(host);}
  const real=asArray(root.__tayuLastTelemetry),all=asArray(root.__tayuRealDevices),byKey=new Map(all.map(d=>[String(d.device_key),d]));
  const devices=new Map();
  for(const row of real){const p=position(row.payload),id=String(row.device_key),device=byKey.get(id);if(p&&device&&!devices.has(id))devices.set(id,{...p,device});}
  const signature=JSON.stringify([state.sites.map(s=>[s.id,s.lat,s.lon,s.name]),[...devices].map(([id,v])=>[id,v.lat,v.lon,v.device.status])]);
  for(const host of document.querySelectorAll('.dashboard-device-map')){
    let s=widgetMaps.get(host);
    if(!s){
      // Never initialize a second Leaflet map over the old one.
      if(host._leaflet_id){
        const oldMap=host.__tayuLegacyLeaflet;
        if(typeof oldMap?.remove!=='function')continue;
        oldMap.remove();delete host.__tayuLegacyLeaflet;
      }
      const map=mapInit(host);s={map,layer:root.L.layerGroup().addTo(map),signature:null};widgetMaps.set(host,s);
    }
    if(s.signature===signature)continue;s.signature=signature;s.layer.clearLayers();const xy=[];
    for(const site of state.sites){const pos=[site.lat,site.lon];xy.push(pos);root.L.marker(pos).bindPopup(popup(String(site.id)===state.savedDemo.siteId?'Ubicación de la finca':site.name,['Ubicación registrada de la finca / sitio'])).addTo(s.layer);}
    for(const {lat,lon,device} of devices.values()){const pos=[lat,lon];xy.push(pos);root.L.circleMarker(pos,{radius:6,color:String(device.status).toLowerCase()==='online'?'#22c55e':'#ef4444',fillOpacity:.9}).bindPopup(popup(device.name||device.device_key,['Ubicación de equipo'])).addTo(s.layer);}
    setTimeout(()=>{if(!host.isConnected)return;s.map.invalidateSize();if(xy.length===1)s.map.setView(xy[0],16);else if(xy.length)s.map.fitBounds(xy,{padding:[20,20],maxZoom:16});},70);
  }
}
function applyStyles(){if(byId('orionHistoryStyle'))return;const style=document.createElement('style');style.id='orionHistoryStyle';style.textContent=`
#orionHistoryPanel .orion-toolbar{display:flex;flex-wrap:wrap;gap:10px;align-items:end}
#orionHistoryPanel .orion-toolbar label{font-size:12px;display:grid;gap:5px}
#orionHistoryPanel .orion-grid{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(260px,1fr);gap:16px;margin-top:16px}
#orionHistoryPanel .orion-map{height:580px;border-radius:14px;overflow:hidden;background:var(--panel2,#ddd)}
#orionHistoryPanel .orion-list{display:grid;gap:8px;max-height:360px;overflow:auto}
#orionHistoryPanel .orion-row{display:grid;grid-template-columns:auto auto 1fr auto;align-items:center;gap:9px;border:1px solid var(--border,#aaa);border-radius:10px;padding:8px}
#orionHistoryPanel .orion-color{appearance:none;width:23px;height:23px;padding:0;border:0;background:none;border-radius:50%;cursor:pointer}
#orionHistoryPanel .orion-color::-webkit-color-swatch-wrapper{padding:0}#orionHistoryPanel .orion-color::-webkit-color-swatch{border:1px solid #777;border-radius:50%}
#orionHistoryPanel .orion-row button{border:0;background:none;text-align:left;padding:0;color:inherit;cursor:pointer;overflow-wrap:anywhere}
#orionHistoryPanel .orion-row input[type=checkbox]{width:auto}
#orionHistoryPanel .orion-row{cursor:pointer;transition:background .12s,border-color .12s}
#orionHistoryPanel .orion-row.is-focused{border-color:var(--orion-operator-color);box-shadow:inset 3px 0 0 var(--orion-operator-color)}
#orionHistoryPanel .orion-row button:focus-visible{outline:2px solid var(--orion-operator-color);outline-offset:3px}
#orionHistoryPanel .orion-mode-label{color:var(--muted,#666);font-size:13px;margin:0 0 12px}
#orionHistoryPanel .orion-map .leaflet-tile-container{background:transparent}
#orionHistoryPanel .orion-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:12px}
#orionHistoryPanel .orion-kpi{padding:12px;border:1px solid var(--border,#aaa);border-radius:12px}
#orionHistoryPanel .orion-kpi small{display:block;color:var(--muted,#666)}#orionHistoryPanel .orion-kpi b{font-size:20px}
#orionHistoryPanel .orion-detail{margin-top:12px;line-height:1.6;font-size:13px}
#orionHistoryPanel .orion-lot-control{position:relative;overflow:visible;margin-top:5px}
#orionHistoryPanel .orion-lot-toggle{display:grid;place-items:center;width:30px;height:30px;padding:0;background:#fff;color:#222;cursor:pointer;border:2px solid #0003;border-radius:4px;box-sizing:content-box;box-shadow:0 1px 4px #0002}
#orionHistoryPanel .orion-lot-toggle:hover,#orionHistoryPanel .orion-lot-toggle[aria-expanded="true"]{background:#f0f5ea;color:#385c28}
#orionHistoryPanel .orion-lot-toggle:focus-visible{outline:2px solid #385c28;outline-offset:2px}
#orionHistoryPanel .orion-lot-controls[hidden]{display:none!important}
#orionHistoryPanel .orion-lot-controls{position:absolute;z-index:1000;left:calc(100% + 8px);top:0;background:var(--panel,#fff);color:var(--text,#18221b);border:1px solid #9aa69b;padding:9px;border-radius:9px;display:grid;gap:5px;width:min(220px,calc(100vw - 84px));box-shadow:0 2px 10px #0003;font-size:12px;line-height:1.25}
#orionHistoryPanel .orion-lot-controls select,#orionHistoryPanel .orion-lot-controls input{font:inherit;width:100%;padding:6px;border:1px solid #aab5a8;border-radius:5px;background:var(--panel,#fff);color:inherit}
#orionHistoryPanel .orion-lot-buttons{display:flex;flex-wrap:wrap;gap:4px}
#orionHistoryPanel .orion-lot-buttons button{font:inherit;font-weight:600;padding:6px 7px;border-radius:5px;border:1px solid #afc1ad;background:var(--panel2,#f3f7f2);color:inherit;cursor:pointer}
#orionHistoryPanel .orion-lot-buttons button:disabled{opacity:.45;cursor:default}
#orionHistoryPanel .orion-lot-vertex{background:#fde047;border:2px solid #172554;border-radius:50%}
#orionHistoryPanel .orion-lot-tooltip{font-weight:700;background:#152818d9;color:#fff;border:1px solid #ffffff90;box-shadow:none}
@media(max-width:900px){#orionHistoryPanel .orion-grid{grid-template-columns:1fr}#orionHistoryPanel .orion-map{height:440px}}
@media(max-width:560px){#orionHistoryPanel .orion-kpis{grid-template-columns:repeat(2,1fr)}#orionHistoryPanel .orion-map{height:350px}}
`;document.head.append(style);}
function mount(){
  if(el()||!hasAssignedDemo())return;
  releaseMap();
  const section=byId('bananeras');if(!section)return;
  applyStyles();const legacy=byId('bananaSatelliteMap')?.closest('.dashboard-layout');if(legacy)legacy.style.display='none';
  const panel=document.createElement('div');panel.id='orionHistoryPanel';panel.className='card';panel.style.marginTop='16px';
  panel.innerHTML=`<div class="module-header"><div><h3 data-orion-i18n="Seguimiento y enfunde">Seguimiento y enfunde</h3><p class="hint" data-orion-i18n="Posiciones GPS, recorridos y eventos por operador.">Posiciones GPS, recorridos y eventos por operador.</p></div></div>
  <div id="orionMode"><p class="orion-mode-label" id="orionModeLabel">Datos de ejemplo · recorridos históricos reproducidos; perfiles, batería y eventos simulados.</p><div class="orion-toolbar">
    <label><span data-orion-i18n="Desde">Desde</span><input type="date" id="orionFrom"></label><label><span data-orion-i18n="Hasta">Hasta</span><input type="date" id="orionTo"></label>
    <button type="button" class="btn" id="orionQuery" data-orion-i18n="Consultar fechas">Consultar fechas</button><button type="button" class="btn ghost" id="orionCsv" data-orion-i18n="Descargar CSV">Descargar CSV</button>
    </div>
    <p class="hint" id="orionStatus" role="status" aria-live="polite"></p>
    <div class="orion-kpis" id="orionKpis"></div>
    <div class="orion-grid"><div id="orionHistoryMap" class="orion-map"></div><div><h4 data-orion-i18n="Operadores">Operadores</h4><p class="hint" data-orion-i18n="Selecciona un operador para enfocar su recorrido. Esc restaura la vista. Usa el círculo para cambiar el color.">Selecciona un operador para enfocar su recorrido. Esc restaura la vista. Usa el círculo para cambiar el color.</p><div class="orion-list" id="orionList"></div><div class="orion-detail" id="orionDetail">Selecciona un operador.</div></div></div>
  </div>`;
  section.insertBefore(panel,legacy||null);
  byId('orionQuery').onclick=query;
  byId('orionCsv').onclick=download;
  // Always initialize from the private assignment, even after the host application remounts.
  state.visible=sectionVisible();
  startDemo(state.savedDemo.data,state.savedDemo);
  root.OrionUI?.refreshLanguage();
}
function setStatus(message){state.status=message;const count=String(message).match(/^(\d+) posiciones en el periodo seleccionado\.$/);if(byId('orionStatus'))byId('orionStatus').textContent=count?count[1]+' '+t('posiciones en el periodo seleccionado.'):t(message);}
function sectionVisible(){const section=byId('bananeras');return Boolean(section?.classList.contains('active')&&section.style.display!=='none');}
function releaseMap(){
  state.lotEditor?.destroy();state.lotEditor=null;
  state.mapResize?.disconnect();state.mapResize=null;
  if(state.map)state.map.remove();
  state.map=null;state.layer=null;state.mapHost=null;state.mapWidth=0;state.mapHeight=0;state.mapPendingFit=true;
}
function hostSize(host){const rect=host?.getBoundingClientRect();return rect&&rect.width>0&&rect.height>0?rect:null;}
function hasMap(){
  const host=byId('orionHistoryMap');
  if(state.map&&state.mapHost!==host)releaseMap();
  if(!host||!root.L||!state.visible||!hostSize(host))return false;
  if(!state.map){
    state.map=mapInit(host,true);state.mapHost=host;state.layer=root.L.layerGroup().addTo(state.map);state.mapPendingFit=true;
    if(root.OrionUI?.makeLotEditor&&G)state.lotEditor=root.OrionUI.makeLotEditor({map:state.map,L:root.L,host,getLots:activeLots,getRevision:()=>state.savedDemo?.lotsRevision||0,canEdit:()=>Boolean(state.savedDemo?.lotsCanEdit),supported:()=>Boolean(state.savedDemo?.lotsSupported),save:saveLots,notify:setStatus,redraw:()=>{renderDetail();draw(false);}});
    if(typeof root.ResizeObserver==='function'){
      state.mapResize=new root.ResizeObserver(()=>{if(state.mapHost===host&&sectionVisible())syncMapSize();});
      state.mapResize.observe(host);
    }
  }
  return true;
}
function syncMapSize(){
  if(!state.map||!state.visible)return;
  const size=hostSize(state.mapHost);if(!size)return;
  if(size.width===state.mapWidth&&size.height===state.mapHeight&&!state.mapPendingFit)return;
  state.mapWidth=size.width;state.mapHeight=size.height;
  state.map.invalidateSize({pan:false,debounceMoveend:true});
  if(state.mapPendingFit)fitTracks();
}
function fitTracks(){
  if(!hasMap()){state.mapPendingFit=true;return;}
  state.mapPendingFit=false;
  const pts=visiblePoints().filter(p=>!state.focusedId||p.id===state.focusedId);
  const xy=pts.map(p=>[p.lat,p.lon]),site=state.mode==='demo'?state.demo?.site:realSite();
  if(!state.focusedId&&site)xy.push([site.lat,site.lon]);
  if(!xy.length)return;
  if(xy.length===1)state.map.setView(xy[0],17);
  else state.map.fitBounds(xy,{padding:[30,30],maxZoom:TRACK_MAX_ZOOM,animate:Boolean(state.focusedId)});
}
function getColor(o){return color(state.custom.get(o.id),o.color);}
function visiblePoints(){return state.points.filter(p=>state.selected.has(p.id));}
function setOperators(ops,reset=false){const previous=new Set(state.operators.map(o=>o.id));state.operators=ops;if(reset)state.selected=new Set(ops.map(o=>o.id));else for(const o of ops)if(!previous.has(o.id))state.selected.add(o.id);}
function updateMode(){byId('orionMode').dataset.mode=state.mode;byId('orionModeLabel').textContent=t(state.mode==='demo'?([2,3].includes(state.demo?.exampleRevision)?generatedLabel:replayLabel):'Telemetría · datos recibidos de los dispositivos');}
function startDemo(d,stored=null){
  state.modeEpoch++;state.demo=d;state.mode='demo';state.live=false;state.serverDemoSiteId=stored?.siteId||null;state.custom=new Map(stored?.colors||[]);state.focusedId=null;setOperators(d.operators,true);byId('orionFrom').value=dateKey(d.points[0].time);byId('orionTo').value=dateKey(d.points.at(-1).time);query();
}
function showLatest(fit){state.modeEpoch++;state.mode='real';const ops=currentOrion();setOperators(ops,!state.operators.length);state.points=latestPoints(ops);state.realSignature=JSON.stringify(state.points);state.live=true;setStatus(state.points.length?'Última posición recibida de cada equipo.':'No hay telemetría GPS de ORIÓN disponible.');render(fit);}
async function query(){
  const request=++state.request,epoch=state.modeEpoch;let dates;
  try{dates=bounds(byId('orionFrom').value,byId('orionTo').value);}catch(e){setStatus(e.message);return;}
  const [from,to]=dates;const inRange=p=>{const t=Date.parse(p.time);return t>=from&&t<=to;};
  state.live=false;
  if(state.mode==='demo'){setOperators(state.demo.operators);state.points=state.demo.points.filter(inRange);if(state.focusedId&&!state.points.some(p=>p.id===state.focusedId))state.focusedId=null;setStatus(state.points.length+' posiciones en el periodo seleccionado.');render(true);return;}
  if(typeof api()!=='function'){setStatus('La API autenticada no está disponible.');return;}
  const ops=currentOrion();setOperators(ops);state.busy=true;byId('orionQuery').disabled=true;setStatus('Consultando históricos…');
  let failures=0;const points=[];
  try{
    // Limit concurrent requests to four devices.
    const targets=ops;
    for(let i=0;i<targets.length;i+=4){
      if(request!==state.request||epoch!==state.modeEpoch)return;
      await Promise.all(targets.slice(i,i+4).map(async o=>{try{const rows=await api()('/telemetry/history?device_key='+encodeURIComponent(o.id)+'&from='+encodeURIComponent(from.toISOString())+'&to='+encodeURIComponent(to.toISOString()));for(const row of asArray(rows)){const p=parseTelemetry(row,o.id);if(p&&inRange(p))points.push(p);}}catch(_){failures++;}}));
    }
    if(request!==state.request||epoch!==state.modeEpoch)return;
    state.points=points.sort((a,b)=>a.time.localeCompare(b.time));setStatus(state.points.length+' posiciones recibidas.'+(failures?' No se pudieron consultar '+failures+' equipos.':''));render(true);
  }finally{if(request===state.request){state.busy=false;if(byId('orionQuery'))byId('orionQuery').disabled=false;}}
}
function render(fit){if(!el())return;updateMode();const ops=state.operators,pts=visiblePoints();const n=new Set(pts.map(p=>p.id)).size;const batteries=pts.map(p=>p.battery).filter(v=>v!==null);const count=pts.filter(p=>p.event.startsWith('ENFUNDE')).length;
  byId('orionKpis').innerHTML=[['Operadores con puntos',n+' / '+ops.length],['Posiciones',pts.length],['Batería mínima',batteries.length?Math.min(...batteries)+'%':'—'],['Eventos de enfunde',count]].map(([l,v])=>'<div class="orion-kpi"><small>'+esc(t(l))+'</small><b>'+esc(v)+'</b></div>').join('');
  const list=byId('orionList');list.innerHTML='';
  for(const o of ops){const records=state.points.filter(p=>p.id===o.id),last=records.reduce((a,p)=>!a||p.time>a.time?p:a,null);const row=document.createElement('div');row.className='orion-row'+(state.focusedId===o.id?' is-focused':'');row.dataset.id=o.id;row.style.setProperty('--orion-operator-color',getColor(o));
    const check=document.createElement('input');check.type='checkbox';check.checked=state.selected.has(o.id);check.setAttribute('aria-label',t('Mostrar recorrido')+' '+o.name);check.onchange=()=>{if(check.checked)state.selected.add(o.id);else {state.selected.delete(o.id);if(state.focusedId===o.id)state.focusedId=null;}render(false);};
    const picker=document.createElement('input');picker.type='color';picker.className='orion-color';picker.value=getColor(o);picker.setAttribute('aria-label',t('Color de')+' '+o.name);picker.oninput=()=>{state.custom.set(o.id,picker.value);row.style.setProperty('--orion-operator-color',picker.value);draw(false);};picker.onchange=()=>{persistDemoColor(o.id,picker.value);};
    const btn=document.createElement('button');btn.type='button';btn.innerHTML='<b>'+esc(o.name)+'</b><br><small>'+esc(displayId(o.id,state.mode==='demo'))+'</small>';btn.setAttribute('aria-pressed',String(state.focusedId===o.id));btn.onclick=()=>focus(o);row.onclick=e=>{if(!e.target.closest('button,input'))focus(o);};
    const stat=document.createElement('span');stat.textContent=last?.battery==null?'—':last.battery+'%';
    row.append(check,picker,btn,stat);list.append(row);
  }
  if(!ops.length)list.textContent=t('No hay operadores ORIÓN asignados.');
  renderDetail();
  draw(fit);
}
function focus(o){
  const points=state.points.filter(p=>p.id===o.id);
  if(points.length){state.selected.add(o.id);state.focusedId=o.id;render(true);}
  else {state.focusedId=null;render(false);renderDetail(o);}
}
function renderDetail(operator){
  const o=operator||state.operators.find(o=>o.id===state.focusedId),d=byId('orionDetail');
  if(!o){d.textContent=t('Selecciona un operador.');return;}
  const pts=state.points.filter(p=>p.id===o.id).sort((a,b)=>a.time.localeCompare(b.time)),last=pts.at(-1);
  const line=(label,value)=>'<br>'+esc(t(label))+': '+esc(value);
  d.innerHTML='<strong>'+esc(o.name)+'</strong>'+line('Equipo',displayId(o.id,state.mode==='demo'))+(o.age!=null?line(state.mode==='demo'?'Edad ficticia':'Edad',o.age+' '+t('años')):'')+line('Puntos',pts.length)+line(state.mode==='demo'?'Enfundes simulados':'Enfundes',pts.filter(p=>p.event.startsWith('ENFUNDE')).length)+(last?line('Última posición del periodo',formatTime(last.time))+'<br>'+esc(last.lat.toFixed(6))+', '+esc(last.lon.toFixed(6))+line('Batería',last.battery==null?'—':last.battery+'%')+line('Lotes que contienen la última posición',lotText(activeLots(),last)):'<br>'+esc(t('Sin registros en el periodo.')));
}
function clearFocus(){if(!state.focusedId)return;state.focusedId=null;render(true);}

function draw(fit){
  if(fit)state.mapPendingFit=true;
  if(!hasMap())return;
  state.layer.clearLayers();
  const pts=visiblePoints(),ops=new Map(state.operators.map(o=>[o.id,o])),site=state.mode==='demo'?state.demo?.site:realSite();
  if(site){root.L.marker([site.lat,site.lon]).bindPopup(popup(state.mode==='demo'?t('Ubicación de la finca'):site.name,[t('Ubicación registrada')])).addTo(state.layer);}
  // Draw the selected operator last so intersecting muted paths remain behind it.
  const routes=[...groupTracks(pts).values()].sort((a,b)=>Number(a[0].id===state.focusedId)-Number(b[0].id===state.focusedId));
  for(const route of routes){
    route.sort((a,b)=>a.time.localeCompare(b.time));
    const o=ops.get(route[0].id);if(!o)continue;
    const c=getColor(o),style=trackStyle(o.id,state.focusedId),path=route.map(p=>[p.lat,p.lon]);
    if(path.length>1)root.L.polyline(path,{color:c,weight:style.weight,opacity:style.opacity}).addTo(state.layer);
    for(const p of route){
      root.L.circleMarker([p.lat,p.lon],{radius:p.event.startsWith('ENFUNDE')?5:3,color:c,weight:1,opacity:style.opacity,fillColor:c,fillOpacity:style.fillOpacity}).bindPopup(popup(o.name,[displayId(o.id,p.simulated),formatTime(p.time),p.lat.toFixed(6)+', '+p.lon.toFixed(6),t('Batería')+': '+(p.battery==null?'—':p.battery+'%'),t(p.event),t('Lote')+': '+lotText(activeLots(),p),t(p.simulated?(p.origin==='synthetic'?'Datos de ejemplo · posición generada':'Datos de ejemplo · posición histórica reproducida'):'Telemetría')])).addTo(state.layer);
    }
  }
  syncMapSize();
}
function download(){const points=visiblePoints();if(!points.length){setStatus('No hay registros seleccionados para exportar.');return;}const blob=new Blob([csv(state.operators,points,state.mode,activeLots())],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ORION-'+(state.mode==='demo'?'EJEMPLO-':'')+(state.live?'ultima-posicion':byId('orionFrom').value+'_'+byId('orionTo').value)+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
function tick(){
  if(!authorized()||!allowed())return;
  if(!hasAssignedDemo()){loadStoredDemo();return;}
  loadSites().catch(()=>{});renderDashboardMaps();mount();root.OrionUI?.refreshLanguage();if(!el())return;
  const v=sectionVisible();
  if(v&&!state.visible){state.visible=true;draw(true);}
  else if(!v){state.visible=false;state.mapWidth=0;state.mapHeight=0;}
  else if(!state.map||state.mapHost!==byId('orionHistoryMap'))draw(true);
  else syncMapSize();
}
const exports={position,dateKey,bounds,validateDemo,csv,groupTracks,parseTelemetry,displayId,trackStyle,TRACK_MAX_ZOOM,TRACK_NATIVE_ZOOM};
if(typeof module==='object'&&module.exports){module.exports=exports;return;}
root.AmeliaOrion={hasAssignedDemo,get renderDashboardMaps(){return hasAssignedDemo()?renderDashboardMaps:undefined;}};
const boot=()=>{tick();setInterval(()=>{try{tick();}catch(e){console.warn('ORION:',e.message);}},2500);};
root.addEventListener('keydown',e=>{if(e.key==='Escape'&&state.visible&&hasAssignedDemo()){if(state.lotEditor?.cancel())return;if(state.focusedId)clearFocus();}});
root.addEventListener('tayu:client-access-ready',()=>{state.sitesLoaded=false;tick();});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})(typeof window!=='undefined'?window:globalThis);

