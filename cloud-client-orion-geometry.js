/* ORION lot geometry: Leaflet [latitude, longitude] coordinates. */
(function(root){
'use strict';
const MAX_LOTS=40,MAX_VERTICES=100;
const validVertex=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)&&Math.abs(v[0])<=90&&Math.abs(v[1])<=180;
function cross(a,b,c){return (b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]);}
function onSegment(a,b,p){return Math.abs(cross(a,b,p))<1e-12&&p[0]>=Math.min(a[0],b[0])-1e-9&&p[0]<=Math.max(a[0],b[0])+1e-9&&p[1]>=Math.min(a[1],b[1])-1e-9&&p[1]<=Math.max(a[1],b[1])+1e-9;}
function intersects(a,b,c,d){const e=cross(a,b,c),f=cross(a,b,d),g=cross(c,d,a),h=cross(c,d,b);return (e*f<0&&g*h<0)||onSegment(a,b,c)||onSegment(a,b,d)||onSegment(c,d,a)||onSegment(c,d,b);}
function validPolygon(poly){
  if(!Array.isArray(poly)||poly.length<3||poly.length>MAX_VERTICES||!poly.every(validVertex))return false;
  if(new Set(poly.map(v=>v.join(','))).size!==poly.length)return false;
  let area=0;const base=poly[0];
  for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];area+=(a[1]-base[1])*(b[0]-base[0])-(a[0]-base[0])*(b[1]-base[1]);}
  if(Math.abs(area)<1e-12)return false;
  for(let i=0;i<poly.length;i++)for(let j=i+1;j<poly.length;j++){
    if(j===i+1||(i===0&&j===poly.length-1))continue;
    if(intersects(poly[i],poly[(i+1)%poly.length],poly[j],poly[(j+1)%poly.length]))return false;
  }
  return true;
}
function containsPoint(poly,lat,lon){
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||!Array.isArray(poly)||poly.length<3)return false;
  const p=[lat,lon];let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[j],b=poly[i];if(onSegment(a,b,p))return true;
    if((a[0]>lat)!==(b[0]>lat)&&lon<(b[1]-a[1])*(lat-a[0])/(b[0]-a[0])+a[1])inside=!inside;
  }
  return inside;
}
function hasValidLots(lots){
  if(!Array.isArray(lots)||lots.length>MAX_LOTS)return false;
  const ids=new Set(),names=new Set();
  for(const l of lots){
    if(!l||typeof l.id!=='string'||!/^[a-z0-9_-]{1,80}$/i.test(l.id)||ids.has(l.id)||typeof l.name!=='string'||l.name.trim()!==l.name||!l.name||l.name.length>80||/[\x00-\x1f]/.test(l.name)||names.has(l.name.toLocaleLowerCase())||!validPolygon(l.vertices))return false;
    ids.add(l.id);names.add(l.name.toLocaleLowerCase());
  }
  return true;
}
function lotNames(lots,p){return (lots||[]).filter(l=>containsPoint(l.vertices,p.lat,p.lon)).map(l=>l.name);}
const api={MAX_LOTS,MAX_VERTICES,validPolygon,containsPoint,hasValidLots,lotNames};
if(typeof module==='object'&&module.exports)module.exports=api;else root.OrionGeometry=api;
})(typeof window!=='undefined'?window:globalThis);
