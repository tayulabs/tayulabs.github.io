/* ORION: scoped language controls and Leaflet lot editor. No account data in this file. */
(function(root){
'use strict';
const G=root.OrionGeometry;
const strings=[
['Idioma','Idioma','Language'],['Cerrar sesión','Sair','Sign out'],['Alarmas','Alarmes','Alarms'],['Abrir alarmas','Abrir alarmes','Open alarms'],['Cambiar tema','Alterar tema','Change theme'],
['Panel','Painel','Dashboard'],['Dashboard','Painel','Dashboard'],['Resumen','Resumo','Overview'],['Bananeras','Bananais','Banana farms'],['Ganadería','Pecuária','Livestock'],['Camaroneras','Carcinicultura','Shrimp farms'],['Dispositivos','Dispositivos','Devices'],['Satélite','Satélite','Satellite'],['Reportes','Relatórios','Reports'],['Configuración','Configuração','Settings'],['Producción','Produção','Production'],['Empacadora','Embalagem','Packing'],['Pesaje','Pesagem','Weighing'],['Calidad','Qualidade','Quality'],['Personal','Equipe','Staff'],['Trazabilidad','Rastreabilidade','Traceability'],['Pallets','Paletes','Pallets'],['Despachos','Expedição','Shipments'],
['Sitio / finca','Local / fazenda','Site / farm'],['Todos los sitios','Todos os locais','All sites'],['Vista','Visualização','View'],['Operación bananera','Operação bananeira','Banana operation'],['Sincronizar','Sincronizar','Synchronize'],['Actualizar datos','Atualizar dados','Refresh data'],
['🍌 Bananeras · ORIÓN GPS','🍌 Bananais · ORIÓN GPS','🍌 Banana farms · ORIÓN GPS'],['Bananeras · ORIÓN GPS','Bananais · ORIÓN GPS','Banana farms · ORIÓN GPS'],['Mapa satelital de recorridos, trazabilidad de labores y ubicación de dispositivos.','Mapa de satélite de trajetos, rastreabilidade das atividades e localização dos dispositivos.','Satellite map of routes, work traceability and device locations.'],
['Control universal: aplicación, modo Manual / Automático / Timer y recursos físicos del dispositivo.','Controle universal: aplicativo, modo Manual / Automático / Timer e recursos físicos do dispositivo.','Universal control: application, Manual / Automatic / Timer mode and device physical resources.'],
['No hay dispositivos IoT asignados a Bananeras. La asignación se administra desde Cloud Admin.','Não há dispositivos IoT atribuídos aos bananais. A atribuição é gerenciada pelo Cloud Admin.','No IoT devices assigned to Banana farms. Configure assignments in Cloud Admin.'],
['Seguimiento y enfunde','Monitoramento e ensacamento','Tracking and bagging'],['Posiciones GPS, recorridos y eventos por operador.','Posições GPS, trajetos e eventos por operador.','GPS positions, routes and events by operator.'],
['Datos de ejemplo · día 21: recorrido histórico reproducido; días 22–23: recorridos generados. Perfiles, baterías y eventos simulados.','Dados de exemplo · dia 21: trajeto histórico reproduzido; dias 22–23: trajetos gerados. Perfis, baterias e eventos simulados.','Sample data · day 21: historical route replay; days 22–23: generated routes. Profiles, batteries and events are simulated.'],
['Datos de ejemplo · recorridos históricos reproducidos; perfiles, batería y eventos simulados.','Dados de exemplo · trajetos históricos reproduzidos; perfis, bateria e eventos simulados.','Sample data · replayed historical routes; simulated profiles, battery and events.'],
['Telemetría · datos recibidos de los dispositivos','Telemetria · dados recebidos dos dispositivos','Telemetry · data received from devices'],
['Desde','De','From'],['Hasta','Até','To'],['Consultar fechas','Consultar datas','Query dates'],['Descargar CSV','Baixar CSV','Download CSV'],['Operadores','Operadores','Operators'],['Selecciona un operador para enfocar su recorrido. Esc restaura la vista. Usa el círculo para cambiar el color.','Selecione um operador para focalizar o trajeto. Esc restaura a visualização. Use o círculo para alterar a cor.','Select an operator to focus on the route. Esc restores the view. Use the circle to change color.'],
['Selecciona un operador.','Selecione um operador.','Select an operator.'],['Operadores con puntos','Operadores com pontos','Operators with positions'],['Posiciones','Posições','Positions'],['Batería mínima','Bateria mínima','Minimum battery'],['Eventos de enfunde','Eventos de ensacamento','Bagging events'],
['posiciones en el periodo seleccionado.','posições no período selecionado.','positions in the selected period.'],['Color del operador guardado.','Cor do operador salva.','Operator color saved.'],['El color cambió localmente; no fue posible guardarlo en el servidor.','A cor foi alterada localmente; não foi possível salvá-la no servidor.','Color changed locally; could not save to the server.'],
['Selecciona un rango de fechas válido.','Selecione um intervalo de datas válido.','Select a valid date range.'],['Selecciona hasta 31 días.','Selecione até 31 dias.','Select up to 31 days.'],['No hay registros seleccionados para exportar.','Não há registros selecionados para exportar.','No selected records to export.'],['No hay operadores ORIÓN asignados.','Não há operadores ORIÓN atribuídos.','No assigned ORIÓN operators.'],
['Mostrar recorrido','Mostrar trajeto','Show route'],['Color de','Cor de','Color of'],['Equipo','Equipamento','Device'],['Edad ficticia','Idade fictícia','Fictional age'],['Edad','Idade','Age'],['años','anos','years'],['Puntos','Pontos','Points'],['Enfundes simulados','Ensacamentos simulados','Simulated bagging events'],['Enfundes','Ensacamentos','Bagging events'],['Última posición del periodo','Última posição do período','Latest position in period'],['Batería','Bateria','Battery'],['Sin registros en el periodo.','Sem registros no período.','No records in the period.'],
['Ubicación de la finca','Localização da fazenda','Farm location'],['Ubicación registrada','Localização registrada','Registered location'],['Ubicación registrada de la finca / sitio','Localização registrada da fazenda / local','Registered farm / site location'],['Ubicación de equipo','Localização do equipamento','Device location'],['Datos de ejemplo · posición histórica reproducida','Dados de exemplo · posição histórica reproduzida','Sample data · replayed historical position'],['Datos de ejemplo · posición generada','Dados de exemplo · posição gerada','Sample data · generated position'],['Telemetría','Telemetria','Telemetry'],['POSICIÓN','POSIÇÃO','POSITION'],['ENFUNDE SIMULADO','ENSACAMENTO SIMULADO','SIMULATED BAGGING'],['ENFUNDE','ENSACAMENTO','BAGGING'],
['Lotes','Talhões','Lots'],['Abrir herramientas de lotes','Abrir ferramentas de talhões','Open lot tools'],['Cerrar herramientas de lotes','Fechar ferramentas de talhões','Close lot tools'],['Lote','Talhão','Lot'],['Sin lote','Sem talhão','No lot'],['Dibujar lote','Desenhar talhão','Draw lot'],['Editar lote','Editar talhão','Edit lot'],['Eliminar lote','Excluir talhão','Delete lot'],['Seleccionar lote','Selecionar talhão','Select lot'],['Nombre del lote','Nome do talhão','Lot name'],['Guardar','Salvar','Save'],['Cancelar','Cancelar','Cancel'],['Deshacer punto','Desfazer ponto','Undo point'],['Pulsa en el mapa para añadir vértices. Guarda para cerrar el polígono.','Clique no mapa para adicionar vértices. Salve para fechar o polígono.','Click the map to add vertices. Save to close the polygon.'],['Arrastra los vértices para editar los límites.','Arraste os vértices para editar os limites.','Drag vertices to edit the boundaries.'],['Añade al menos tres vértices sin cruces y un nombre único.','Adicione pelo menos três vértices sem cruzamentos e um nome único.','Add at least three vertices without intersections and a unique name.'],['Guardando lotes…','Salvando talhões…','Saving lots…'],['Lotes guardados. Los registros y el CSV se asocian a los límites actuales.','Talhões salvos. Os registros e o CSV são associados aos limites atuais.','Lots saved. Records and CSV use the current boundaries.'],['No se pudo guardar. Recarga para sincronizar si otra sesión editó los lotes.','Não foi possível salvar. Recarregue para sincronizar se outra sessão editou os talhões.','Could not save. Reload to sync if another session edited the lots.'],['¿Eliminar este lote?','Excluir este talhão?','Delete this lot?'],['Los puntos no se borrarán.','Os pontos não serão excluídos.','Points will not be deleted.'],['Actualización del servidor necesaria para gestionar lotes.','Atualização do servidor necessária para gerenciar talhões.','Server update required to manage lots.'],['Solo lectura','Somente leitura','Read-only'],['Lotes que contienen la última posición','Talhões que contêm a última posição','Lots containing the latest position'],
['DATOS DE EJEMPLO (recorrido histórico reproducido; perfil, batería y eventos simulados)','DADOS DE EXEMPLO (trajeto histórico reproduzido; perfil, bateria e eventos simulados)','SAMPLE DATA (replayed historical route; simulated profile, battery and events)'],
['DATOS DE EJEMPLO (posición generada; perfil, batería y eventos simulados)','DADOS DE EXEMPLO (posição gerada; perfil, bateria e eventos simulados)','SAMPLE DATA (generated position; simulated profile, battery and events)'],['TELEMETRÍA','TELEMETRIA','TELEMETRY'],
['operador','operador','operator'],['equipo','equipamento','device'],['fecha_hora_Ecuador','data_hora_Equador','date_time_Ecuador'],['latitud','latitude','latitude'],['longitud','longitude','longitude'],['bateria_pct','bateria_pct','battery_pct'],['evento','evento','event'],['tipo_dato','tipo_dado','data_type'],['fecha_original','data_original','original_date'],['lote','talhao','lot'],['origen_posicion','origem_posicao','position_origin'],['histórico reproducido','histórico reproduzido','historical replay'],['generado','gerado','generated'],
['Conectado a Amelia Cloud.','Conectado ao Amelia Cloud.','Connected to Amelia Cloud.']
];
let lang='es',key='',change=()=>{},observer=null,queued=false;
const dictionary=new Map(strings.map(row=>[row[0],row]));
const languages={es:'Español',pt:'Português (Brasil)',en:'English'};
const locale=()=>({es:'es-EC',pt:'pt-BR',en:'en-US'})[lang];
const t=s=>dictionary.get(String(s))?.[lang==='pt'?1:lang==='en'?2:0]??String(s);
const translations=new WeakMap();
function translateNode(node){
  if(node.parentElement?.closest('#orionHistoryPanel,#orionLangPicker,script,style,textarea, [contenteditable], [data-orion-no-translate]'))return;
  const current=node.nodeValue,old=translations.get(node),original=old&&current===old.translated?old.original:current;
  const trimmed=original.trim();if(!dictionary.has(trimmed))return;
  const translated=original.replace(trimmed,t(trimmed));translations.set(node,{original,translated});if(current!==translated)node.nodeValue=translated;
}
function refreshText(){
  if(!key)return;
  // Only known interface labels; never translate names, payloads or free text.
  const areas=document.querySelectorAll('#bananeras,.nav,#pageTitle,#tayuTopbarUserMenu,#tayuTopbarAlarmButton');
  for(const area of areas){
    const walker=document.createTreeWalker(area,NodeFilter.SHOW_TEXT);let n;
    while((n=walker.nextNode()))translateNode(n);
  }
  const bell=document.getElementById('tayuTopbarAlarmButton');if(bell){bell.title=t('Alarmas');bell.setAttribute('aria-label',t('Abrir alarmas'));}
  const select=document.getElementById('orionLangPicker');
  if(!select){const card=document.querySelector('#tayuTopbarUserMenu .tayu-user-card');if(card){const label=document.createElement('label');label.style.cssText='display:grid;gap:4px;font-size:12px;margin-top:10px';label.id='orionLangLabel';const span=document.createElement('span');span.id='orionLangCaption';span.textContent=t('Idioma');const s=document.createElement('select');s.id='orionLangPicker';s.style.cssText='font-size:13px;padding:6px 9px;border-radius:8px;max-width:100%;width:100%';s.setAttribute('aria-label',t('Idioma'));for(const [v,title] of Object.entries(languages)){const opt=document.createElement('option');opt.value=v;opt.textContent=title;s.append(opt);}s.value=lang;s.onchange=()=>setLanguage(s.value);label.append(span,s);card.append(label);}}
  else{select.value=lang;select.setAttribute('aria-label',t('Idioma'));const cap=document.getElementById('orionLangCaption');if(cap&&cap.textContent!==t('Idioma'))cap.textContent=t('Idioma');}
  for(const node of document.querySelectorAll('[data-orion-i18n]')){const next=t(node.dataset.orionI18n);if(node.textContent!==next)node.textContent=next;}
}
function setLanguage(next){if(!languages[next])return;lang=next;try{localStorage.setItem(key,next)}catch(_){}refreshText();change();}
function initLanguage(siteId,onChange){
  if(!siteId)return;change=onChange||(()=>{});
  if(!key){key='amelia-orion-language:'+siteId;try{const v=localStorage.getItem(key);if(languages[v])lang=v;}catch(_){}
  if(typeof MutationObserver==='function'){observer=new MutationObserver(()=>{if(!queued){queued=true;setTimeout(()=>{queued=false;refreshText();},80);}});observer.observe(document.body,{childList:true,subtree:true,characterData:true});}}
  refreshText();
}
function makeLotEditor({map,L,host,getLots,getRevision,canEdit,supported,save,notify,redraw}){
  let selected='',draft=null,busy=false,disposed=false,expanded=false;
  // Use Leaflet's top-left control stack, immediately after the zoom control.
  const shell=document.createElement('div');shell.className='orion-lot-control';
  const toggle=document.createElement('button');toggle.type='button';toggle.className='orion-lot-toggle';
  toggle.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5L19 3L21 17L9 21L3 13Z"/><circle cx="5" cy="5" r="1.4" fill="white"/><circle cx="19" cy="3" r="1.4" fill="white"/><circle cx="21" cy="17" r="1.4" fill="white"/><circle cx="9" cy="21" r="1.4" fill="white"/><circle cx="3" cy="13" r="1.4" fill="white"/></svg>';
  const container=document.createElement('div');container.className='orion-lot-controls';container.id='orionLotTools';container.hidden=true;container.setAttribute('role','group');shell.append(toggle,container);
  L.DomEvent.disableClickPropagation(shell);L.DomEvent.disableScrollPropagation(shell);
  const control=L.control({position:'topleft'});control.onAdd=()=>shell;control.addTo(map);
  function setExpanded(value){
    expanded=Boolean(value);container.hidden=!expanded;toggle.setAttribute('aria-controls',container.id);toggle.setAttribute('aria-expanded',String(expanded));
    const label=t(expanded?'Cerrar herramientas de lotes':'Abrir herramientas de lotes');
    toggle.setAttribute('aria-label',label);toggle.title=label;container.setAttribute('aria-label',t('Lotes'));
    if(expanded)renderControls();
  }
  toggle.onclick=()=>setExpanded(!expanded);
  const pane=map.createPane('orionLotsPane');pane.style.zIndex=350;
  const polygons=L.layerGroup().addTo(map),draftLayer=L.layerGroup().addTo(map);
  const button=(text,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=t(text);b.onclick=fn;return b};
  function drawLots(){
    polygons.clearLayers();
    for(const l of getLots()){
      const text=document.createElement('span');text.textContent=l.name;
      const p=L.polygon(l.vertices,{pane:'orionLotsPane',color:l.id===selected?'#facc15':'#ffffff',weight:l.id===selected?3:2,opacity:.9,fillColor:'#facc15',fillOpacity:.13,interactive:false});
      p.bindTooltip(text,{permanent:true,direction:'center',className:'orion-lot-tooltip'}).addTo(polygons);
    }
  }
  function drawDraft(){
    draftLayer.clearLayers();if(!draft)return;
    if(draft.vertices.length>=3)L.polygon(draft.vertices,{color:'#fde047',dashArray:'5 5',weight:3,fillOpacity:.14,interactive:false}).addTo(draftLayer);
    else if(draft.vertices.length>1)L.polyline(draft.vertices,{color:'#fde047',dashArray:'5 5',weight:3,interactive:false}).addTo(draftLayer);
    for(let i=0;i<draft.vertices.length;i++){
      if(draft.mode==='edit'){
        const marker=L.marker(draft.vertices[i],{draggable:true,icon:L.divIcon({className:'orion-lot-vertex',iconSize:[15,15],iconAnchor:[7,7]}),zIndexOffset:1000}).addTo(draftLayer);
        marker.on('dragend',e=>{const v=e.target.getLatLng();draft.vertices[i]=[+v.lat.toFixed(7),+v.lng.toFixed(7)];drawDraft();});
      }else L.circleMarker(draft.vertices[i],{color:'#111827',fillColor:'#fde047',fillOpacity:1,radius:5,weight:2,interactive:false}).addTo(draftLayer);
    }
  }
  function finish(){draft=null;drawDraft();drawLots();renderControls();}
  function onClick(e){if(!expanded||!draft||draft.mode!=='draw'||busy||draft.vertices.length>=G.MAX_VERTICES)return;draft.vertices.push([+e.latlng.lat.toFixed(7),+e.latlng.lng.toFixed(7)]);drawDraft();}
  map.on('click',onClick);
  async function commit(lots){
    if(busy||!canEdit()||!supported())return;
    if(!G.hasValidLots(lots)){notify('Añade al menos tres vértices sin cruces y un nombre único.');return;}
    busy=true;renderControls();notify('Guardando lotes…');
    try{await save(lots,getRevision());if(disposed)return;finish();redraw();notify('Lotes guardados. Los registros y el CSV se asocian a los límites actuales.');}
    catch(_){if(!disposed)notify('No se pudo guardar. Recarga para sincronizar si otra sesión editó los lotes.');}
    finally{busy=false;if(!disposed)renderControls();}
  }
  function create(){
    if(!canEdit()||busy||getLots().length>=G.MAX_LOTS)return;
    let i=1;while(getLots().some(l=>l.name===t('Lote')+' '+i))i++;
    selected='';draft={mode:'draw',id:'lot-'+(root.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)),name:t('Lote')+' '+i,vertices:[]};drawLots();drawDraft();renderControls();
  }
  function edit(){const l=getLots().find(l=>l.id===selected);if(!l||busy||!canEdit())return;draft={mode:'edit',id:l.id,name:l.name,vertices:l.vertices.map(v=>[...v])};drawDraft();renderControls();}
  function remove(){const l=getLots().find(l=>l.id===selected);if(!l||busy||!canEdit())return;if(root.confirm(t('¿Eliminar este lote?')+' '+l.name+'\n'+t('Los puntos no se borrarán.'))){commit(getLots().filter(v=>v.id!==l.id));selected='';}}
  function saveDraft(){if(!draft)return;const newLot={id:draft.id,name:draft.name.trim(),vertices:draft.vertices};const lots=draft.mode==='edit'?getLots().map(l=>l.id===newLot.id?newLot:l):[...getLots(),newLot];if(G.hasValidLots(lots)){selected=newLot.id;commit(lots);}else notify('Añade al menos tres vértices sin cruces y un nombre único.');}
  function renderControls(){
    container.replaceChildren();const title=document.createElement('strong');title.textContent=t('Lotes');container.append(title);
    if(!supported()||!canEdit()){
      const msg=document.createElement('small');msg.textContent=t(supported()?'Solo lectura':'Actualización del servidor necesaria para gestionar lotes.');container.append(msg);return;
    }
    const select=document.createElement('select');select.setAttribute('aria-label',t('Seleccionar lote'));const zero=document.createElement('option');zero.value='';zero.textContent=t('Seleccionar lote');select.append(zero);
    for(const lot of getLots()){const opt=document.createElement('option');opt.value=lot.id;opt.textContent=lot.name;select.append(opt);}select.value=selected;select.disabled=Boolean(draft)||busy;select.onchange=()=>{selected=select.value;drawLots();renderControls();if(selected){const l=getLots().find(l=>l.id===selected);if(l)map.fitBounds(l.vertices,{padding:[40,40],maxZoom:18});}};container.append(select);
    const actions=document.createElement('div');actions.className='orion-lot-buttons';
    if(!draft){
      const a=button('Dibujar lote',create),b=button('Editar lote',edit),c=button('Eliminar lote',remove);
      a.disabled=busy||getLots().length>=G.MAX_LOTS;b.disabled=c.disabled=busy||!getLots().some(l=>l.id===selected);
      actions.append(a,b,c);container.append(actions);return;
    }
    const label=document.createElement('label');label.textContent=t('Nombre del lote');const input=document.createElement('input');input.type='text';input.maxLength=80;input.value=draft.name;input.disabled=busy;input.oninput=()=>{draft.name=input.value};label.append(input);container.append(label);
    const hint=document.createElement('small');hint.textContent=t(draft.mode==='draw'?'Pulsa en el mapa para añadir vértices. Guarda para cerrar el polígono.':'Arrastra los vértices para editar los límites.');container.append(hint);
    if(draft.mode==='draw'){const undo=button('Deshacer punto',()=>{draft.vertices.pop();drawDraft()});undo.disabled=busy;actions.append(undo);}
    const saveBtn=button('Guardar',saveDraft),cancel=button('Cancelar',finish);saveBtn.disabled=cancel.disabled=busy;actions.append(saveBtn,cancel);container.append(actions);
  }
  drawLots();renderControls();setExpanded(false);
  return {refresh(){if(!disposed){drawLots();renderControls();setExpanded(expanded);}},cancel(){if(busy)return false;if(draft){finish();return true;}if(expanded){setExpanded(false);return true;}return false;},destroy(){disposed=true;map.off('click',onClick);polygons.remove();draftLayer.remove();control.remove();}};
}
root.OrionUI={t,locale,initLanguage,refreshLanguage:refreshText,makeLotEditor};
})(window);
