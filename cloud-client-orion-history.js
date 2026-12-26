/* ORIÓN GPS: historical tracks and explicitly labelled demonstrations.
 * No customer-specific data or credentials belong in this public source. */
(function(root){
'use strict';
const palette=['#f59e0b','#0ea5e9','#ec4899','#16a34a','#f97316','#8b5cf6','#dc2626','#0d9488','#d946ef','#2563eb','#84cc16','#eab308','#fb7185','#64748b'];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const numeric=v=>v===null||v===undefined||v===''?null:Number.isFinite(Number(v))?Number(v):null;
function position(p={}) {
  const lat=numeric(p.lat??p.latitude??p.location?.lat??p.location?.latitude??p.gps?.lat);
  const lon=numeric(p.lon??p.lng??p.longitude??p.location?.lon??p.location?.lng??p.location?.longitude??p.gps?.lon);
  return lat!==null&&lon!==null&&Math.abs(lat)<=90&&Math.abs(lon)<=180?{lat,lon}:null;
}
const color=(value,fallback)=>/^#[0-9a-f]{6}$/i.test(String(value))?value:fallback;
const dateKey=(ts)=>{const d=new Date(ts);if(!Number.isFinite(d.valueOf()))return'';return new Date(d.valueOf()-5*3600000).toISOString().slice(0,10)};
const formatTime=(ts)=>new Date(ts).toLocaleString('es-EC',{timeZone:'America/Guayaquil',hour12:false});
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
    return{id:o.id,name:o.name,age:numeric(o.age),color:color(o.color,palette[i%palette.length]),role:'Enfundador (demo)'};
  });
  const points=d.points.map(p=>{
    const xy=position(p),time=new Date(p.timestamp),bat=numeric(p.battery_pct);
    if(!xy||!ids.has(p.operator_id)||!Number.isFinite(time.valueOf())||bat===null||bat<0||bat>100||p.simulated!==true)throw Error('Punto demo no válido.');
    return{...xy,id:p.operator_id,time:time.toISOString(),battery:bat,event:p.event==='enfunde_simulado'?'ENFUNDE SIMULADO':'POSICIÓN',sourceDate:String(p.source_date||''),simulated:true};
  }).sort((a,b)=>a.time.localeCompare(b.time));
  if(!points.length)throw Error('No hay puntos en el archivo.');
  return{site:{...site,name:String(d.site.name||'Finca demo')},operators,points};
}
function csvCell(v){let t=String(v??'');if(/^[=+@\-]/.test(t)&&!/^[-+]?[0-9]+(\.[0-9]+)?$/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"';}
function csv(operators,points,mode) {
  const by=new Map(operators.map(o=>[o.id,o]));
  const rows=[['operador','equipo','fecha_hora_Ecuador','latitud','longitud','bateria_pct','evento','tipo_dato','fecha_original']];
  for(const p of points)rows.push([by.get(p.id)?.name||p.id,p.id,formatTime(p.time),p.lat,p.lon,p.battery,p.event,p.simulated?'DEMO (datos simulados)':'TELEMETRÍA',p.sourceDate||'']);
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
const state={sites:[],sitesLoading:false,sitesLoaded:false,map:null,layer:null,demo:null,mode:'real',operators:[],points:[],selected:new Set(),custom:new Map(),busy:false,request:0,visible:false,realSignature:'',status:'',modeEpoch:0,savedDemo:null,savedDemoLoading:false,savedDemoLoaded:false,serverDemoSiteId:null,colorWrites:new Map()};
const widgetMaps=new Map();
const byId=id=>document.getElementById(id);
const el=()=>byId('orionHistoryPanel');
const allowed=()=>typeof root.__tayuModuleEnabled==='function'&&root.__tayuModuleEnabled('bananeras');
const authorized=()=>Boolean(root.__tayuEntryKeycloak?.authenticated&&root.__tayuClientAccess);
function permittedSite(site) {
  const a=root.__tayuClientAccess;
  if(!a)return false;
  return !a.site_restricted||asArray(a.site_ids).some(id=>String(id)===String(site.id));
}
async function loadSites(){
  if(!authorized()||state.sitesLoading||state.sitesLoaded||typeof api()!=='function')return;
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
  if(!authorized()||!allowed()||!el()||state.savedDemoLoading||state.savedDemoLoaded||typeof api()!=='function')return;
  state.savedDemoLoading=true;
  try{
    const response=await api()('/orion/demo');
    if(response?.demo&&typeof response.site_id==='string'){
      const parsed=validateDemo(response.demo);
      const colors=new Map();
      for(const o of parsed.operators){const c=response.colors?.[o.id];if(/^#[0-9a-f]{6}$/i.test(String(c)))colors.set(o.id,c);}
      state.savedDemo={data:parsed,siteId:response.site_id,colors};
      if(state.mode==='real')startDemo(parsed,state.savedDemo);
      updateMode();
    }
    state.savedDemoLoaded=true;
  }catch(error){
    // Older API deployments do not yet offer private demo storage. Local import stays usable.
    state.savedDemoLoaded=true;
    console.warn('ORION demonstration service unavailable:',error?.message||'request failed');
  }finally{state.savedDemoLoading=false;}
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
function mapInit(host){
  const m=root.L.map(host,{zoomControl:true,preferCanvas:true}).setView([-1.8312,-78.1834],6);
  if(typeof root.addSatelliteLayer==='function')root.addSatelliteLayer(m);
  else root.L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Imágenes © Esri'}).addTo(m);
  return m;
}
function popup(title,lines){const box=document.createElement('div'),h=document.createElement('strong');h.textContent=title;box.append(h);for(const text of lines){const d=document.createElement('div');d.textContent=text;box.append(d);}return box;}
function renderDashboardMaps(){
  if(!root.L)return;
  for(const [host,s] of widgetMaps)if(!host.isConnected){s.map.remove();widgetMaps.delete(host);}
  const real=asArray(root.__tayuLastTelemetry),all=asArray(root.__tayuRealDevices),byKey=new Map(all.map(d=>[String(d.device_key),d]));
  const devices=new Map();
  for(const row of real){const p=position(row.payload),id=String(row.device_key),device=byKey.get(id);if(p&&device&&!devices.has(id))devices.set(id,{...p,device});}
  const signature=JSON.stringify([state.sites.map(s=>[s.id,s.lat,s.lon,s.name]),[...devices].map(([id,v])=>[id,v.lat,v.lon,v.device.status])]);
  for(const host of document.querySelectorAll('.dashboard-device-map')){
    let s=widgetMaps.get(host);
    if(!s){
      // Never initialize a second Leaflet map over the old one.
      if(host._leaflet_id)continue;
      const map=mapInit(host);s={map,layer:root.L.layerGroup().addTo(map),signature:null};widgetMaps.set(host,s);
    }
    if(s.signature===signature)continue;s.signature=signature;s.layer.clearLayers();const xy=[];
    for(const site of state.sites){const pos=[site.lat,site.lon];xy.push(pos);root.L.marker(pos).bindPopup(popup(site.name,['Ubicación registrada de la finca / sitio'])).addTo(s.layer);}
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
#orionHistoryPanel .orion-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:12px}
#orionHistoryPanel .orion-kpi{padding:12px;border:1px solid var(--border,#aaa);border-radius:12px}
#orionHistoryPanel .orion-kpi small{display:block;color:var(--muted,#666)}#orionHistoryPanel .orion-kpi b{font-size:20px}
#orionHistoryPanel [data-mode=demo] .orion-mode-label{color:#b45309;font-weight:800}
#orionHistoryPanel .orion-detail{margin-top:12px;line-height:1.6;font-size:13px}
@media(max-width:900px){#orionHistoryPanel .orion-grid{grid-template-columns:1fr}#orionHistoryPanel .orion-map{height:440px}}
@media(max-width:560px){#orionHistoryPanel .orion-kpis{grid-template-columns:repeat(2,1fr)}#orionHistoryPanel .orion-map{height:350px}}
`;document.head.append(style);}
function mount(){
  if(el()||!authorized()||!allowed())return;
  const section=byId('bananeras');if(!section)return;
  applyStyles();const legacy=byId('bananaSatelliteMap')?.closest('.dashboard-layout');if(legacy)legacy.style.display='none';
  const panel=document.createElement('div');panel.id='orionHistoryPanel';panel.className='card';panel.style.marginTop='16px';
  panel.innerHTML=`<div class="module-header"><div><h3>Seguimiento y enfunde</h3><p class="hint">Posiciones GPS, recorridos y eventos por operador.</p></div><button type="button" class="btn ghost" id="orionLive">Ubicación actual</button></div>
  <div id="orionMode"><p class="orion-mode-label" id="orionModeLabel">TELEMETRÍA</p><div class="orion-toolbar">
    <label>Desde<input type="date" id="orionFrom"></label><label>Hasta<input type="date" id="orionTo"></label>
    <button type="button" class="btn" id="orionQuery">Consultar fechas</button><button type="button" class="btn ghost" id="orionCsv">Descargar CSV</button>
    <button type="button" class="btn ghost" id="orionImport">Cargar demo (JSON)</button><input type="file" accept=".json,application/json" id="orionFile" hidden>
    <button type="button" class="btn ghost" id="orionSavedDemo" hidden>Abrir demo guardada</button><button type="button" class="btn ghost" id="orionExitDemo" hidden>Salir de demo</button></div>
    <p class="hint" id="orionStatus" role="status" aria-live="polite"></p>
    <div class="orion-kpis" id="orionKpis"></div>
    <div class="orion-grid"><div id="orionHistoryMap" class="orion-map"></div><div><h4>Operadores</h4><p class="hint">Activa o desactiva recorridos. Pulsa el círculo para cambiar el color.</p><div class="orion-list" id="orionList"></div><div class="orion-detail" id="orionDetail">Selecciona un operador.</div></div></div>
  </div>`;
  section.insertBefore(panel,legacy||null);
  const today=dateKey(new Date());byId('orionFrom').value=today;byId('orionTo').value=today;
  byId('orionLive').onclick=()=>{if(state.mode==='demo'){query();return;}showLatest(true);};
  byId('orionQuery').onclick=query;
  byId('orionCsv').onclick=download;
  byId('orionImport').onclick=()=>byId('orionFile').click();
  byId('orionFile').onchange=async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;try{if(f.size>12000000)throw Error('Archivo demasiado grande.');startDemo(validateDemo(JSON.parse(await f.text())));}catch(err){setStatus('No se cargó: '+err.message);}};
  byId('orionSavedDemo').onclick=()=>{if(state.savedDemo)startDemo(state.savedDemo.data,state.savedDemo);};
  byId('orionExitDemo').onclick=()=>{state.modeEpoch++;state.mode='real';state.demo=null;state.serverDemoSiteId=null;state.custom.clear();state.selected.clear();state.realSignature='';byId('orionFrom').value=today;byId('orionTo').value=today;showLatest(true);};
  showLatest(false);
}
function setStatus(t){state.status=t;if(byId('orionStatus'))byId('orionStatus').textContent=t;}
function hasMap(){const host=byId('orionHistoryMap');if(!host||!root.L||!state.visible)return false;if(!state.map){state.map=mapInit(host);state.layer=root.L.layerGroup().addTo(state.map);}return true;}
function getColor(o){return color(state.custom.get(o.id),o.color);}
function visiblePoints(){return state.points.filter(p=>state.selected.has(p.id));}
function setOperators(ops,reset=false){const previous=new Set(state.operators.map(o=>o.id));state.operators=ops;if(reset)state.selected=new Set(ops.map(o=>o.id));else for(const o of ops)if(!previous.has(o.id))state.selected.add(o.id);}
function updateMode(){byId('orionMode').dataset.mode=state.mode;byId('orionModeLabel').textContent=state.mode==='demo'?'DEMONSTRACIÓN · posiciones históricas reutilizadas, perfiles y batería simulados':'TELEMETRÍA · datos recibidos de los dispositivos';byId('orionExitDemo').hidden=state.mode!=='demo';byId('orionLive').hidden=state.mode==='demo';byId('orionSavedDemo').hidden=!state.savedDemo||state.serverDemoSiteId===state.savedDemo.siteId;}
function startDemo(d,stored=null){
  state.modeEpoch++;state.demo=d;state.mode='demo';state.live=false;state.serverDemoSiteId=stored?.siteId||null;state.custom=new Map(stored?.colors||[]);setOperators(d.operators,true);byId('orionFrom').value=dateKey(d.points[0].time);byId('orionTo').value=dateKey(d.points.at(-1).time);query();
}
function showLatest(fit){state.modeEpoch++;state.mode='real';const ops=currentOrion();setOperators(ops,!state.operators.length);state.points=latestPoints(ops);state.realSignature=JSON.stringify(state.points);state.live=true;setStatus(state.points.length?'Última posición recibida de cada equipo.':'No hay telemetría GPS de ORIÓN disponible.');render(fit);}
async function query(){
  const request=++state.request,epoch=state.modeEpoch;let dates;
  try{dates=bounds(byId('orionFrom').value,byId('orionTo').value);}catch(e){setStatus(e.message);return;}
  const [from,to]=dates;const inRange=p=>{const t=Date.parse(p.time);return t>=from&&t<=to;};
  state.live=false;
  if(state.mode==='demo'){setOperators(state.demo.operators);state.points=state.demo.points.filter(inRange);setStatus(state.points.length+' posiciones reproducidas · no constituyen telemetría de diciembre.');render(true);return;}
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
  byId('orionKpis').innerHTML=[['Operadores con puntos',n+' / '+ops.length],['Posiciones',pts.length],['Batería mínima',batteries.length?Math.min(...batteries)+'%':'—'],[state.mode==='demo'?'Enfundes simulados':'Eventos de enfunde',count]].map(([l,v])=>'<div class="orion-kpi"><small>'+esc(l)+'</small><b>'+esc(v)+'</b></div>').join('');
  const list=byId('orionList');list.innerHTML='';
  for(const o of ops){const records=state.points.filter(p=>p.id===o.id),last=records.reduce((a,p)=>!a||p.time>a.time?p:a,null);const row=document.createElement('div');row.className='orion-row';
    const check=document.createElement('input');check.type='checkbox';check.checked=state.selected.has(o.id);check.setAttribute('aria-label','Mostrar recorrido '+o.name);check.onchange=()=>{if(check.checked)state.selected.add(o.id);else state.selected.delete(o.id);render(false);};
    const picker=document.createElement('input');picker.type='color';picker.className='orion-color';picker.value=getColor(o);picker.setAttribute('aria-label','Color de '+o.name);picker.oninput=()=>{state.custom.set(o.id,picker.value);draw(false);};picker.onchange=()=>{persistDemoColor(o.id,picker.value);};
    const btn=document.createElement('button');btn.type='button';btn.innerHTML='<b>'+esc(o.name)+'</b><br><small>'+esc(o.id)+'</small>';btn.onclick=()=>focus(o);
    const stat=document.createElement('span');stat.textContent=last?.battery==null?'—':last.battery+'%';
    row.append(check,picker,btn,stat);list.append(row);
  }
  if(!ops.length)list.textContent='No hay operadores ORIÓN asignados.';
  draw(fit);
}
function focus(o){const pts=state.points.filter(p=>p.id===o.id).sort((a,b)=>a.time.localeCompare(b.time)),last=pts.at(-1);const d=byId('orionDetail');d.innerHTML='<strong>'+esc(o.name)+'</strong><br>Equipo: '+esc(o.id)+(o.age!==null&&o.age!==undefined?'<br>Edad'+(state.mode==='demo'?' ficticia':'')+': '+esc(o.age)+' años':'')+'<br>Puntos: '+pts.length+'<br>Enfundes'+(state.mode==='demo'?' simulados':'')+': '+pts.filter(p=>p.event.startsWith('ENFUNDE')).length+(last?'<br>Última posición del periodo: '+esc(formatTime(last.time))+'<br>'+esc(last.lat.toFixed(6))+', '+esc(last.lon.toFixed(6))+'<br>Batería: '+esc(last.battery==null?'—':last.battery+'%'):'<br>Sin registros en el periodo.');
  if(last&&hasMap())state.map.setView([last.lat,last.lon],18);
}
function draw(fit){if(!hasMap())return;state.layer.clearLayers();const pts=visiblePoints(),ops=new Map(state.operators.map(o=>[o.id,o])),xy=[];const site=state.mode==='demo'?state.demo?.site:realSite();
  if(site){const pos=[site.lat,site.lon];xy.push(pos);root.L.marker(pos).bindPopup(popup(site.name,['Ubicación de la finca'+(state.mode==='demo'?' · demo':'')])).addTo(state.layer);}
  for(const route of groupTracks(pts).values()){
    route.sort((a,b)=>a.time.localeCompare(b.time));const o=ops.get(route[0].id);if(!o)continue;const c=getColor(o);const path=route.map(p=>[p.lat,p.lon]);xy.push(...path);if(path.length>1)root.L.polyline(path,{color:c,weight:3,opacity:.85}).addTo(state.layer);
    for(const p of route){root.L.circleMarker([p.lat,p.lon],{radius:p.event.startsWith('ENFUNDE')?5:3,color:c,weight:1,fillColor:c,fillOpacity:.85}).bindPopup(popup(o.name,[o.id,formatTime(p.time),p.lat.toFixed(6)+', '+p.lon.toFixed(6),'Batería: '+(p.battery==null?'—':p.battery+'%'),p.event,p.simulated?'DEMO · no es telemetría real':'Telemetría'])).addTo(state.layer);}
  }
  if(fit){setTimeout(()=>{if(!state.visible)return;state.map.invalidateSize();if(xy.length===1)state.map.setView(xy[0],17);else if(xy.length)state.map.fitBounds(xy,{padding:[22,22],maxZoom:18});},70);}
}
function download(){const points=visiblePoints();if(!points.length){setStatus('No hay registros seleccionados para exportar.');return;}const blob=new Blob([csv(state.operators,points,state.mode)],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ORION-'+(state.mode==='demo'?'DEMO-':'')+(state.live?'ultima-posicion':byId('orionFrom').value+'_'+byId('orionTo').value)+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
function tick(){
  if(!authorized())return;loadSites().catch(()=>{});renderDashboardMaps();
  if(!allowed())return;mount();if(!el())return;loadStoredDemo();
  const v=byId('bananeras')?.classList.contains('active')&&byId('bananeras')?.style.display!=='none';
  if(v&&!state.visible){state.visible=true;draw(true);}else if(!v)state.visible=false;
  if(v&&state.mode==='real'&&state.live&&!state.busy){const ops=currentOrion(),points=latestPoints(ops),sig=JSON.stringify([ops,points]);if(sig!==state.realSignature){state.realSignature=sig;setOperators(ops);state.points=points;render(false);}}
}
const exports={position,dateKey,bounds,validateDemo,csv,groupTracks,parseTelemetry};
if(typeof module==='object'&&module.exports){module.exports=exports;return;}
root.AmeliaOrion={renderDashboardMaps,importDemo(data){if(!authorized()||!allowed())throw Error('El módulo no está disponible.');mount();if(!el())throw Error('No se encontró la vista ORIÓN.');startDemo(validateDemo(data));}};
const boot=()=>{tick();setInterval(()=>{try{tick();}catch(e){console.warn('ORION:',e.message);}},2500);};
root.addEventListener('tayu:client-access-ready',()=>{state.sitesLoaded=false;tick();});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})(typeof window!=='undefined'?window:globalThis);
