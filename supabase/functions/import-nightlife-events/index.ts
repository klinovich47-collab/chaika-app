import { createClient } from "npm:@supabase/supabase-js@2";
const DAY=86400000,HOUR=3600000;
const TOKEN_HASH="e7fea079365cd86c080b7063f89934678f81fac91ab4f5a333cc0e1c20c2f4b8";
const BASE="https://rupor.events";
const TZ=3*HOUR;
const json=(v:unknown,status=200)=>new Response(JSON.stringify(v),{status,headers:{"Content-Type":"application/json"}});
const clean=(v:unknown,max=160)=>String(v??"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim().slice(0,max);
const compact=(v:unknown)=>clean(v,500).toLowerCase().replace(/ё/g,"е").replace(/x/g,"х").replace(/[^\p{L}\p{N}]/gu,"");
const placeKey=(v:unknown)=>compact(clean(v).replace(/\b(?:concert hall|club|nightclub|bar)\b|(?:^|\s)(?:клуб|бар)(?:\s|$)/gi," "));
const addrKey=(v:unknown)=>compact(clean(v,500).replace(/санкт[- ]петербург|улица|ул\.|проспект|пр-т|линия|площадь|пл\.|набережная|наб\./gi,""));
const safe=(v:unknown)=>{try{const u=new URL(String(v));return u.protocol==="https:"?u.href:null}catch{return null}};
function spbDate(v:number){return new Date(v+TZ).toISOString().slice(0,10)}
function dt(v:unknown){if(typeof v!=="string"||! /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(v))return NaN;return Date.parse(/(?:Z|[+-]\d\d:\d\d)$/i.test(v)?v:v+"+03:00")}
async function read(url:string){const r=await fetch(url,{headers:{"Accept":"text/html,application/json","User-Agent":"CHAIKA/1.0 public event index"},signal:AbortSignal.timeout(9000)});if(!r.ok)throw Error("HTTP "+r.status+" "+url);return await r.text()}
function ld(html:string){const result:any[]=[];function add(x:any){if(Array.isArray(x))x.forEach(add);else if(x&&typeof x==="object"){result.push(x);if(x["@graph"])add(x["@graph"])}}for(const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){try{add(JSON.parse(m[1]))}catch{}}return result}
function links(html:string){const set=new Set<string>();for(const m of html.matchAll(/(?:https:\/\/rupor\.events)?\/event\/([a-z0-9][a-z0-9-]{5,180})/gi)){const slug=m[1].toLowerCase();if(/^\d{4}-\d\d-\d\d-/.test(slug))set.add(BASE+"/event/"+slug)}return [...set]}
function validCoords(v:any){return Number.isFinite(Number(v?.lat))&&Number.isFinite(Number(v?.lng))&&Number(v.lat)>=59.48&&Number(v.lat)<=60.30&&Number(v.lng)>=29.30&&Number(v.lng)<=30.95}
function addressMatches(a:unknown,b:unknown){const x=addrKey(a),y=addrKey(b);return x.length>=5&&y.length>=5&&(x===y||x.includes(y)||y.includes(x))&&Boolean(x.match(/\d+/)?.[0]===y.match(/\d+/)?.[0])}
async function batches<T,R>(xs:T[],n:number,f:(x:T)=>Promise<R>){const all:R[]=[];for(let i=0;i<xs.length;i+=n)all.push(...await Promise.all(xs.slice(i,i+n).map(f)));return all}
const importLatinToCyr:Record<string,string>={a:'а',b:'в',c:'с',d:'д',e:'е',f:'ф',g:'г',h:'х',i:'и',j:'й',k:'к',l:'л',m:'м',n:'н',o:'о',p:'р',q:'к',r:'р',s:'с',t:'т',u:'у',v:'в',w:'ш',x:'х',y:'у',z:'з'};
const importCyrToLatin:Record<string,string>={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ж:'zh',з:'z',и:'i',й:'i',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'c',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'};
const importGreekToCyr:Record<string,string>={α:'а',β:'в',ε:'е',ι:'и',κ:'к',ν:'н',ο:'о',ρ:'р',σ:'с',ς:'с',τ:'т',υ:'у',χ:'х'};
const importGreekToLatin:Record<string,string>={α:'a',β:'b',ε:'e',ι:'i',κ:'k',ν:'n',ο:'o',ρ:'r',σ:'s',ς:'s',τ:'t',υ:'u',χ:'h'};
const importSymbolToCyr:Record<string,string>={'@':'а','₽':'р','0':'о','1':'и','3':'з','4':'ч','6':'б','8':'в','$':'с','€':'е'};
const importSymbolToLatin:Record<string,string>={'@':'a','₽':'r','0':'o','1':'i','3':'e','4':'a','6':'b','8':'b','$':'s','€':'e'};
function importClean(v:string){return String(v||'').normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/[\u200B-\u200D\uFEFF]/g,'');}
function importCompact(v:string){return v.replace(/[^a-zа-я0-9]+/giu,' ').replace(/\s+/g,' ').trim().replace(/\s+/g,'');}
function moderationForms(text:string){const src=importClean(text);const cyr=[...src].map(ch=>importSymbolToCyr[ch]??importLatinToCyr[ch]??importGreekToCyr[ch]??ch).join('');const latin=[...src].map(ch=>importSymbolToLatin[ch]??importCyrToLatin[ch]??importGreekToLatin[ch]??ch).join('');return {cyr:importCompact(cyr),latin:importCompact(latin)};}
function norm(v:string){return importClean(v).replace(/[^a-zа-я0-9]+/giu,' ').replace(/\s+/g,' ').trim();}
function moderation(text:string){const f=moderationForms(text);const sexualRu=['проститут','проституц','интимуслуг','сексуслуг','сексзаденьги','эскортуслуг','досугдевуш','девушканачас'];const sexualLat=['prostitut','intimuslug','sexuslug','sexservice','escortservice','dosugdevush'];if(sexualRu.some(x=>f.cyr.includes(x))||sexualLat.some(x=>f.latin.includes(x)))return 'rejected';const hardRu=['наркот','закладк','героин','кокаин','мефедрон','метамфетамин','жертвопринош','массовоеубий','массовыйрасстрел','изнасил','самоубий','суицид','террор','взрывчат'];const hardLat=['narkot','zaklad','heroin','cocaine','mefedron','methamphetamine','massmurder','rape','suicide','terror','explosive'];if(hardRu.some(x=>f.cyr.includes(x))||hardLat.some(x=>f.latin.includes(x)))return 'rejected';const reviewRu=['хуй','пизд','ебат','ебля','бляд','фаллос','фалос','пенис','вагин','вареник','дроч','минет','порно','оргия','член','шмаль','гашиш','травка','косяк','драка','мордобой','сатанинскийритуал'];const reviewLat=['hui','pizd','ebat','blyad','penis','vagina','porn','orgy','escort','hashish','weed'];return reviewRu.some(x=>f.cyr.includes(x))||reviewLat.some(x=>f.latin.includes(x))?'review':'published';}

Deno.serve(async req=>{
 if(req.method!=="POST")return json({ok:false,error:"method"},405);
 const token=req.headers.get("x-chaika-cron")||"";
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token)))).map(x=>x.toString(16).padStart(2,"0")).join("");
 if(hash!==TOKEN_HASH)return json({ok:false,error:"unauthorized"},401);
 const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
 const now=Date.now(),until=now+31*DAY;
 const errors:string[]=[],unlocated:string[]=[],sourceCounts:Record<string,number>={};
 let added=0,updated=0,duplicate=0,review=0,expired=0;
 try{
  const catalog:any[]=[];for(let i=0;;i+=500){const {data,error}=await db.from("venues").select("id,name,kind,lat,lng,address,source_url").eq("city","Санкт-Петербург").eq("active",true).order("id").range(i,i+499);if(error)throw error;catalog.push(...data);if(data.length<500)break}
  // ODbL snapshot is the same public source that already supplies the map. Only exact address matches are trusted.
  let osm:any[]=[];try{const d=JSON.parse(await read("https://raw.githubusercontent.com/klinovich47-collab/chaika-app/main/spb-venues.json"));osm=Array.isArray(d.venues)?d.venues:[]}catch(e){errors.push("OSM snapshot: "+String(e))}
  const places=[...catalog,...osm].filter(validCoords);
  const known=["https://rupor.events/spb/nightlife",BASE+"/spb/"+spbDate(now-DAY),BASE+"/spb/"+spbDate(now),BASE+"/spb/"+spbDate(now+DAY),"https://t.me/s/rupor_events_spb","https://t.me/s/griboedovclub","https://t.me/s/blankclub","https://t.me/s/nypralink"];
  const list=await batches(known,4,async url=>{try{const h=await read(url);const found=links(h);sourceCounts[url]=found.length;return found}catch(e){errors.push(url+": "+String(e));return [] as string[]}});
  const all=[...new Set(list.flat())].filter(u=>{const day=u.split("/event/")[1].slice(0,10);return day>=spbDate(now-DAY)&&day<=spbDate(until)});
  // Priority to listings from previous night and the next day; remaining nightlife dates follow.
  const sorted=all.sort((a,b)=>a.split("/event/")[1].slice(0,10).localeCompare(b.split("/event/")[1].slice(0,10)));
  // Daily pages contain other kinds of events; ensure the main nightlife feed is never crowded out.
  const main=new Set(list[0]||[]), core=sorted.filter(u=>main.has(u)), rest=sorted.filter(u=>!main.has(u)); const offset=rest.length?(Math.floor(now/(30*60000))*Math.max(1,90-core.length))%rest.length:0; const selected=[...core,...rest.slice(offset),...rest.slice(0,offset)].slice(0,90);
  const existing:any[]=[];for(let i=0;;i+=500){const {data,error}=await db.from("events").select("id,title,source,source_event_id,source_url,venue,lat,lng,starts_at,expires_at,description,image_url,ticket_url,moderation_status").gte("starts_at",new Date(now-2*DAY).toISOString()).lte("starts_at",new Date(until).toISOString()).order("id").range(i,i+499);if(error)throw error;existing.push(...data);if(data.length<500)break}
  // Fetch in bounded batches. Do not copy prose from the source: use title, genres and factual line-up only.
  const parsed=await batches(selected,8,async url=>{try{const h=await read(url);const event=ld(h).find(e=>String(e["@type"]).includes("Event")&&e.startDate&&e.location&&e.name);return event?{url,event}:null}catch(e){errors.push(url+": "+String(e));return null}});
  for(const entry of parsed){
   if(!entry)continue;
   const {url,event:e}=entry;
   const title=clean(e.name,100),place=clean(e.location?.name,120),address=clean(typeof e.location?.address==="string"?e.location.address:[e.location?.address?.addressLocality,e.location?.address?.streetAddress].filter(Boolean).join(", "),180);
   const start=dt(e.startDate);if(!title||!place||!Number.isFinite(start)||start>until||!/санкт[- ]петербург|saint petersburg/i.test(address))continue;
   if(/EventCancelled|EventPostponed|EventMovedOnline/i.test(String(e.eventStatus)))continue;
   const keywords=(Array.isArray(e.keywords)?e.keywords:[e.keywords]).filter(Boolean).map(x=>clean(x,50)).slice(0,12);
   const genre=keywords.join(", "),rave=/techno|hard groove|schranz|техно|рейв|\brave\b|шранц/i.test([title,genre].join(" "));
   const candidates=places.filter(v=>placeKey(v.name)===placeKey(place)&&addressMatches(v.address,address));
   let v=candidates.find(v=>catalog.some(c=>c.id===v.id))||candidates[0];
   const sameURL=existing.find(x=>x.source&&x.source_url===url);
   if(!v&&sameURL&&validCoords(sameURL))v={lat:sameURL.lat,lng:sameURL.lng,kind:"nightclub"};
   if(!v){const matches=catalog.filter(v=>placeKey(v.name)===placeKey(place)&&validCoords(v));if(matches.length===1&&addressMatches(matches[0].address,address))v=matches[0]}
   const isNightlife=main.has(url)||rave||Boolean(v&&["bar","pub","nightclub"].includes(v.kind))||/вечеринк|party|dj[- ]?set/i.test(title+" "+genre);
   if(!isNightlife)continue;
   if(!v){unlocated.push(title+" — "+place+" — "+address);continue}
   const category=rave?"techno":"party";
   const officialEnd=dt(e.endDate),hasEnd=Number.isFinite(officialEnd)&&officialEnd>start;
   const end=hasEnd?officialEnd:start+(rave||new Date(start+TZ).getUTCHours()>=21?8:4)*HOUR;
   if(end<=now){expired++;continue}
   const artists=(Array.isArray(e.performer)?e.performer:[e.performer]).filter(Boolean).map(x=>clean(x?.name,60)).filter(Boolean).slice(0,20);
   const offers=(Array.isArray(e.offers)?e.offers:[e.offers]).filter(Boolean),offer=offers.find(o=>o.priceCurrency==="RUB"&&o.price!==undefined&&o.price!==null&&String(o.price).trim()!=="");
   const amount=offer?Number(offer.price):NaN,price=Number.isFinite(amount)&&amount>=0&&amount<=1000000?Math.round(amount):0;
   const description=[rave?"Рейв.":"Клубное музыкальное событие.",genre?"Жанры: "+genre+".":"",artists.length?"Участники: "+artists.join(", ")+".":"",Number.isFinite(amount)?"Цена по афише: "+price+" ₽.":"Цена не указана.",hasEnd?"":"Время окончания ориентировочное."].filter(Boolean).join(" ").slice(0,600);
   const mod=moderation([title,place,genre,artists.join(" "),clean(e.description,1500)].join(" "));
   if(mod==="rejected")continue;
   const img=safe(typeof e.image==="string"?e.image:Array.isArray(e.image)?e.image[0]:e.image?.url),ticket=safe(offer?.url)||null;
   const duplicateRow=sameURL||existing.find(x=>x.source&&(compact(x.title)===compact(title)||(Math.min(compact(x.title).length,compact(title).length)>=7&&(compact(x.title).startsWith(compact(title))||compact(title).startsWith(compact(x.title)))))&&Math.abs(Date.parse(x.starts_at)-start)<30*60000&&Math.abs(Number(x.lat)-Number(v.lat))<.003&&Math.abs(Number(x.lng)-Number(v.lng))<.005);
   if(duplicateRow){
    duplicate++;
    // Preserve editorial moderation, identity, user activity and existing official times.
    if(["published","review"].includes(duplicateRow.moderation_status)){
     const patch:Record<string,unknown>={};if(!duplicateRow.image_url&&img)patch.image_url=img;if(!duplicateRow.ticket_url&&ticket)patch.ticket_url=ticket;
     if(!duplicateRow.expires_at)patch.expires_at=new Date(end).toISOString();
     if(Object.keys(patch).length){const {error}=await db.from("events").update(patch).eq("id",duplicateRow.id);if(error)errors.push("update: "+error.message);else updated++}
    }
    continue
   }
   const row={title,category,event_type:"planned",starts_at:new Date(start).toISOString(),expires_at:new Date(end).toISOString(),price_rub:price,venue:"Санкт-Петербург · "+place+", "+address.replace(/^Санкт-Петербург\s*,?\s*/i,""),lat:Number(v.lat),lng:Number(v.lng),age_limit:parseInt(String(e.typicalAgeRange||"0"))>=18?18:0,description,ticket_url:ticket,image_url:img,organizer_name:clean(e.organizer?.name||place,100),moderation_status:mod,promoted:false,source:"rupor_nightlife",source_event_id:url.split("/event/")[1],source_url:url,imported_at:new Date().toISOString(),moderation_metadata:{end_time_estimated:!hasEnd,source:"rupor",price_unknown:!Number.isFinite(amount)}};
   const {data,error}=await db.from("events").upsert(row,{onConflict:"source,source_event_id",ignoreDuplicates:true}).select("id");
   if(error){errors.push("insert "+title+": "+error.message);continue}
   if(data?.length){added++;if(mod==="review")review++;existing.push({...row,id:data[0].id})}
  }
  const result={ok:true,links:all.length,attempted:selected.length,parsed:parsed.filter(Boolean).length,added,updated,duplicate,review,expired,unlocated:unlocated.length,unlocated_examples:unlocated.slice(0,20),sources:sourceCounts,errors:errors.slice(0,30)};
  console.log(JSON.stringify(result));return json(result);
 }catch(e){console.error(String(e));return json({ok:false,error:String(e),added,updated,errors},500)}
});