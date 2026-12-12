// Citywide public venue catalogue, sourced from OpenStreetMap (ODbL).
const QUERY='[out:json][timeout:18];area(3600337422)->.city;nwr(area.city)["amenity"~"^(bar|pub|nightclub|biergarten)$"]["name"];out center;';
const ENDPOINTS=['https://overpass.private.coffee/api/interpreter','https://overpass-api.de/api/interpreter'];
let cached=null, pending=null;
function normalize(data){
 if(!Array.isArray(data?.elements)||data.remark)throw Error('Incomplete Overpass response');
 const rows=[],seen=new Set();
 for(const x of data.elements){
  const t=x.tags||{},lat=Number(x.lat??x.center?.lat),lng=Number(x.lon??x.center?.lon),name=String(t.name||'').trim();
  if(!name||!Number.isFinite(lat)||!Number.isFinite(lng)||lat<59.4||lat>60.5||lng<28.8||lng>31.5)continue;
  const key=name.toLowerCase()+'|'+lat.toFixed(4)+'|'+lng.toFixed(4);if(seen.has(key))continue;seen.add(key);
  let website='';for(const raw of [t.website,t['contact:website'],t['contact:vk'],t['contact:telegram']]){try{const u=new URL(raw);if(['https:','http:'].includes(u.protocol)){website=u.href;break;}}catch{}}
  rows.push({id:x.type+'/'+x.id,name,lat,lng,kind:t.amenity,address:[t['addr:street'],t['addr:housenumber']].filter(Boolean).join(', '),website});
 }
 if(!rows.length)throw Error('No venue data returned');
 return {source:'OpenStreetMap',updatedAt:new Date().toISOString(),venues:rows};
}
async function load(){
 let last;
 for(const endpoint of ENDPOINTS){try{
 const response=await fetch(endpoint,{method:'POST',body:new URLSearchParams({data:QUERY}),signal:AbortSignal.timeout(22000),headers:{Accept:'application/json','User-Agent':'ChaikaVenueCatalogue/1.0'}});
 if(!response.ok)throw Error('Overpass '+response.status);
 const raw=await response.text();let data;try{data=JSON.parse(raw);}catch{throw Error('Non-JSON response: '+raw.slice(0,600));}return normalize(data);
 }catch(e){console.warn('Overpass upstream',endpoint,e.message);last=e;}}
 throw last;
}
module.exports=async function handler(req,res){
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'Method not allowed'});}
 try{
 if(!cached||Date.now()-Date.parse(cached.updatedAt)>86400000){
 if(!pending)pending=load().then(data=>{cached=data;return data;}).finally(()=>{pending=null;});
 try{await pending;}catch(e){if(!cached)throw e;}
 }
 res.setHeader('Cache-Control','public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400');
 return res.status(200).json(cached);
 }catch(e){console.error('Venue catalogue:',e.message);res.setHeader('Cache-Control','no-store');return res.status(503).json({error:'Venue catalogue temporarily unavailable'});}
};
