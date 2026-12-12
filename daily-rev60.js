/* CHAIKA rev60 — 24-hour discovery, scroll-safe UI and Yandex routing. */
(() => {
  function routeUrl(e) {
    const lat=Number(e?.lat),lng=Number(e?.lng);
    if(e?.lat==null||e?.lng==null||!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)return '';
    return 'https://yandex.ru/maps/?mode=routes&rtext='+encodeURIComponent('~'+lat.toFixed(6)+','+lng.toFixed(6))+'&rtt=pd';
  }
  window.chaikaOpenRoute=e=>{const url=routeUrl(e);if(!url)return toast('У события нет координат');openEventLink(url);};
  function addRoute(container,e){
    if(!container||!routeUrl(e)||container.querySelector('[data-chaika-route]'))return;
    const b=document.createElement('button');b.type='button';b.className='secondary-btn chaika-route';b.dataset.chaikaRoute='1';b.textContent='Проложить маршрут';b.onclick=()=>window.chaikaOpenRoute(e);container.appendChild(b);
    if(e.source&&['party','music'].includes(e.category)){
      const ticket=container.querySelector('[data-event-link],[data-detail-link]');
      if(ticket&&e.ticketUrl)ticket.textContent='Купить билет';
      else if(e.sourceUrl&&!ticket){const link=document.createElement('button');link.type='button';link.className='secondary-btn';link.textContent='Анонс';link.onclick=()=>openEventLink(e.sourceUrl);container.appendChild(link);}
    }
  }
  const oldShow=showEvent;showEvent=function(id){window.chaikaClearLocationPreview?.();oldShow(id);const e=state.events.find(x=>x.id===id);if(e)addRoute(els.sheet?.querySelector('.actions'),e);};
  const oldDetail=openEventDetail;openEventDetail=function(id){window.chaikaClearLocationPreview?.();oldDetail(id);const e=state.events.find(x=>x.id===id);if(e){let actions=els.detailBody?.querySelector('.detail-actions');if(!actions&&els.detailBody){actions=document.createElement('div');actions.className='detail-actions';els.detailBody.appendChild(actions);}addRoute(actions,e);}};
  const style=document.createElement('style');style.textContent='body.chaika-user-map-pivot #app,body.chaika-user-map-pivot main{touch-action:auto!important}#chaikaPartiesPanel,#chaikaCityPicker,#profileView{touch-action:pan-y!important;overflow-y:auto!important;overscroll-behavior-y:contain!important;-webkit-overflow-scrolling:touch!important}body.chaika-user-map-pivot .event-sheet:not(.chaika-group-open){overflow-y:auto!important;touch-action:pan-y!important}.chaika-route{grid-column:1/-1;min-height:44px}body.chaika-sheet-open .chaika-location-confirm,body.chaika-detail-open .chaika-location-confirm{display:none!important}body.chaika-user-map-pivot #mapView{touch-action:auto!important}body.chaika-user-map-pivot .event-sheet:not(.chaika-group-open){max-height:min(70dvh,640px)!important;overscroll-behavior-y:contain!important;-webkit-overflow-scrolling:touch!important}body.chaika-user-map-pivot .event-sheet .actions{padding-bottom:18px!important}.chaika-party-actions button{min-height:44px}';
  document.head.appendChild(style);
  // Refresh visible dates without replacing the open party list during a touch gesture.
  document.querySelectorAll('.time-filters').forEach(el=>{el.hidden=true;el.style.setProperty('display','none','important');});
  state.time='today';
  renderMap();
})();


/* CHAIKA rev64 — verified city events on the existing map. */
(() => {
  const publicEvent=e=>Boolean(String(e?.source||'').trim());
  const defs={
    techno:['Техно-рейв','#ff477e','<path d="m12 2.5 2.9 6 6.6.9-4.8 4.7 1.2 6.6-5.9-3.1-5.9 3.1 1.2-6.6-4.8-4.7 6.6-.9Z" fill="currentColor"/>'],
    club:['Клубная вечеринка','#b68cff','<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c-4 4-4 12 0 16M12 4c4 4 4 12 0 16M6.5 7.5h11M6.5 16.5h11"/><path d="M19 2v3M17.5 3.5h3"/>'],
    pub:['Пивной бар','#f8c56d','<path d="M10 3h4v4l3 5v8a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-8l3-5Z"/><path d="M10 3h4M7 13h10v5H7"/>'],
    restaurant:['Ресторан / коктейльный бар','#f5a67c','<path d="M4 3h16l-8 9Z M12 12v9M7 21h10M7.5 7h9"/><circle cx="14" cy="5.5" r="1"/>'],
    rock:['Рок-концерт','#ff9164','<path d="m12 12 7-7m-2-2 4 4M12 10c-2-2-5-1-6 2l-1 1c-4 0-5 5-2 8s8 2 8-2l1-1c3-1 4-4 2-6Z"/><path d="m6 16 2 2"/>'],
    classical:['Классическая музыка','#d6b3ff','<path d="m13 11 7-9M19 3l2 2M14 9c-1-2-4-1-4 1 0 1 1 2 0 3-1 1-3-1-5 1-3 3 2 8 5 7 3-1 1-4 3-5 1-1 3 0 4-2 1-2-1-4-3-3Z"/><path d="m7 17 2 2M3 21 21 7"/>'],
    concert:['Концерт','#9eabff','<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/>'],
    theatre:['Театр / балет / опера','#ff8eb6','<path d="M3 4c3 2 7 2 10 0v5c0 4-2 7-5 7s-5-3-5-7Z M12 8c3 2 6 2 9 0v6c0 4-2 7-5 7-2 0-4-2-4-4"/><path d="M5 8h1m4 0h1m-6 3q3 3 6 0m3 1h1m3 0h1m-5 6q2-3 4 0"/>'],
    museum:['Музей','#8bd2d8','<path d="m3 8 9-5 9 5ZM3 21h18M5 18h14M6 9v9m6-9v9m6-9v9"/>'],
    exhibition:['Выставка / галерея','#e5acff','<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="15.5" cy="9" r="2"/><path d="m4 16 5-5 5 5 3-3 4 4"/>'],
    festival:['Фестиваль / ярмарка','#a5df86','<path d="M3 20h18M5 20V9l7-6 7 6v11M3 10h18M12 3v17M5 10l7-7 7 7"/>'],
    cinema:['Кино','#79b7ff','<rect x="3" y="9" width="18" height="12" rx="1"/><path d="m3 9-1-5 18-3 1 5ZM7 3l4 4m3-5 4 4m-7 7 5 3-5 3Z"/>'],
    city_sport:['Спортивное событие','#7addb1','<circle cx="12" cy="12" r="9"/><path d="m12 8 4 3-1.5 5h-5L8 11ZM12 3v5M3.5 9l4.5 2m1.5 5-3 4m8-4 3 4M16 11l4.5-2"/>'],
    city_study:['Лекция / мастер-класс','#9ac5ff','<path d="M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3ZM12 6v15M6 8h3m-3 4h3m6-4h3m-3 4h3"/>'],
    city_other:['Городское событие','#d0d5df','<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h2m4 0h2m-8 3h2"/>']
  };
  const sprite=document.querySelector('.svg-sprite defs');
  for(const [key,[label,color,paths]] of Object.entries(defs)){
    const id='i-city-'+key;
    if(sprite&&!document.getElementById(id)){
      const symbol=document.createElementNS('http://www.w3.org/2000/svg','symbol');
      symbol.setAttribute('id',id);symbol.setAttribute('viewBox','0 0 24 24');symbol.innerHTML=paths;sprite.appendChild(symbol);
    }
    categoryMap[key]={label,icon:id};categoryColors[key]=color;
  }
  function displayCategory(e){
    if(!publicEvent(e))return e.category;
    const c=e.category,t=(e.title+' '+e.description).toLowerCase();
    if(c==='party')return e.source==='chaika_techno'||/техно|\btechno\b|schranz|шранц/.test(t)?'techno':'club';
    if(c==='music'){
      if(/классическ|органн|симфони|камерн|скрипк|фортепиан|инструментальн/.test(t))return 'classical';
      if(/рок-концерт|рок-групп|метал|metal|rock|акустическ.*рок/.test(t))return 'rock';
      return 'concert';
    }
    if(c==='sport')return 'city_sport';
    if(c==='study')return 'city_study';
    if(c==='other')return 'city_other';
    return defs[c]?c:'city_other';
  }
  const oldConvert=chaikaEvent;
  chaikaEvent=function(row){const e=oldConvert(row);if(publicEvent(e)){e.originalCategory=e.category;e.category=displayCategory(e);e.sourceUrl=row.source_url||'';}return e;};
  // Keep old user-created icons and groups untouched; use distinct editorial markers.
  const oldGroup=chaikaGroupMarkerIcon;
  chaikaGroupMarkerIcon=function(group){
    const events=group.filter(publicEvent);
    if(!events.length)return oldGroup(group);
    const top=events.find(e=>displayCategory(e)==='techno')||events[0],key=displayCategory(top),d=defs[key]||defs.city_other;
    const size=group.length>1?46:38;
    return L.divIcon({className:'chaika-city-marker-host',iconSize:[size,size],iconAnchor:[size/2,size/2],html:
      '<div class="chaika-city-marker '+(key==='techno'?'is-techno':'')+'" style="--city-color:'+d[1]+'" title="'+escapeHtml(d[0])+'">'+
      '<svg viewBox="0 0 24 24" aria-hidden="true">'+d[2]+'</svg>'+
      (group.length>1?'<span class="chaika-city-count">'+group.length+'</span>':'')+'</div>'});
  };
  const style=document.createElement('style');style.textContent=
    '.chaika-city-marker-host{background:none!important;border:0!important}.chaika-city-marker{width:100%;height:100%;display:grid;place-items:center;position:relative;background:#141419;border:1.6px solid var(--city-color);border-radius:50%;color:var(--city-color);box-shadow:0 3px 12px #000b}.chaika-city-marker svg{width:65%;height:65%;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.chaika-city-marker.is-techno{background:#28121f;box-shadow:0 0 11px #ff477e88}.chaika-city-count{position:absolute;top:-4px;right:-4px;background:#f5f5f5;color:#111;border-radius:20px;min-width:19px;height:19px;padding:0 4px;display:grid;place-items:center;font:800 10px system-ui;border:1px solid #111}.chaika-city-cover-label{position:absolute;bottom:7px;right:7px;z-index:5;font:600 10px system-ui;background:#111b;color:#fff;padding:4px 7px;border-radius:6px;pointer-events:none}.chaika-city-cover-label[hidden]{display:none!important}.chaika-city-cover-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.chaika-city-marker svg path[fill="currentColor"]{fill:currentColor}';
  document.head.appendChild(style);
  function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
  // Local thematic artwork is unique to each event and never presented as its official poster.
  function cover(e){
    const key=displayCategory(e),d=defs[key]||defs.city_other,h=hash(String(e.id||e.title)),a=d[1],b='#11111b';
    const y=70+h%160,rot=(h%61)-30,seed=h%19;
    let accents='';
    for(let i=0;i<8;i++){const x=(h>>>((i%4)*8))%190+i*107;accents+='<circle cx="'+x+'" cy="'+(55+((h+i*71)%410))+'" r="'+(12+(seed+i*13)%70)+'" fill="none" stroke="'+a+'" stroke-opacity=".14" stroke-width="2"/>';}
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="'+b+'"/><stop offset="1" stop-color="'+a+'" stop-opacity=".85"/></linearGradient><radialGradient id="r"><stop stop-color="'+a+'" stop-opacity=".65"/><stop offset="1" stop-color="'+b+'" stop-opacity="0"/></radialGradient></defs><rect width="960" height="540" fill="#12121a"/><rect width="960" height="540" fill="url(#g)" opacity=".55"/><ellipse cx="'+(210+h%510)+'" cy="'+y+'" rx="390" ry="320" fill="url(#r)"/>'+accents+'<g transform="translate(480 270) rotate('+rot+') scale(12) translate(-12 -12)" fill="none" stroke="#fff" color="#fff" stroke-width=".8" stroke-linecap="round" stroke-linejoin="round">'+d[2]+'</g><path d="M0 510 960 490M0 522 960 502" stroke="'+a+'" opacity=".65"/></svg>';
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  }
  function validPhoto(url){try{const u=new URL(String(url||''));return u.protocol==='https:'||u.protocol==='http:'?u.href:'';}catch(_){return '';}}
  window.chaikaCityCover=function(box,e,klass=''){
    if(!box||!publicEvent(e))return;
    box.__chaikaPhotoGeneration=(box.__chaikaPhotoGeneration||0)+1;
    const generation=box.__chaikaPhotoGeneration;
    box.querySelectorAll('img,.chaika-photo-note,.chaika-city-cover-label').forEach(x=>x.remove());
    box.classList.remove('chaika-cover-unavailable');box.classList.add('has-photo');
    const img=document.createElement('img');img.className=(klass?klass+' ':'')+'chaika-city-cover-img';img.alt='';img.referrerPolicy='no-referrer';
    const label=document.createElement('span');label.className='chaika-city-cover-label';label.textContent='Тематическая иллюстрация';label.hidden=true;
    const fallback=()=>{if(box.__chaikaPhotoGeneration!==generation)return;img.onerror=null;img.src=cover(e);img.alt='Тематическая иллюстрация';label.hidden=false;};
    img.onerror=fallback;box.prepend(img);box.appendChild(label);
    const url=validPhoto(e.imageData);if(url){img.src=url;img.alt='Афиша мероприятия';}else fallback();
  };
  // A zero in the database is not proof of free entry.
  const unknownPrice=e=>publicEvent(e)&&!Number(e.price)&&!/вход свободный|бесплатн/i.test(e.description||'');
  const oldMeta=eventListMeta;eventListMeta=function(e){return unknownPrice(e)?oldMeta(e).replace(/Бесплатно/g,'Цена уточняется'):oldMeta(e);};
  const oldDetailMeta=eventDetailMeta;eventDetailMeta=function(e){return unknownPrice(e)?oldDetailMeta(e).replace(/Бесплатно/g,'Цена уточняется'):oldDetailMeta(e);};
  const oldShowGroup=chaikaShowEventGroup;chaikaShowEventGroup=function(group){oldShowGroup(group);if(group.length<2)return;for(const e of group.filter(unknownPrice)){const btn=[...els.sheet.querySelectorAll('[data-group-event]')].find(x=>x.dataset.groupEvent===e.id);const meta=btn?.querySelector('p');if(meta){for(const node of meta.childNodes){if(node.nodeType===3)node.textContent=node.textContent.replace('Бесплатно','Цена уточняется');}}}};
  function addPublicLink(container,e){
    if(!container||!publicEvent(e))return;
    const link=container.querySelector('[data-event-link],[data-detail-link]');
    if(link&&e.ticketUrl)link.textContent='Билеты / информация';
    else if(e.sourceUrl&&!container.querySelector('[data-city-source]')){
      const b=document.createElement('button');b.type='button';b.className='secondary-btn';b.dataset.citySource='1';b.textContent='Анонс';b.onclick=()=>openEventLink(e.sourceUrl);container.appendChild(b);
    }
  }
  const oldShow=showEvent;showEvent=function(id){oldShow(id);const e=state.events.find(x=>x.id===id);if(!publicEvent(e))return;window.chaikaCityCover(els.sheet?.querySelector('.event-sheet-cover'),e,'event-sheet-cover-photo');addPublicLink(els.sheet?.querySelector('.actions'),e);};
  const oldDetail=openEventDetail;openEventDetail=function(id){oldDetail(id);const e=state.events.find(x=>x.id===id);if(!publicEvent(e))return;window.chaikaCityCover(els.detailHero,e,'event-detail-photo');addPublicLink(els.detailBody?.querySelector('.detail-actions'),e);};
  // Refresh open map more often than the background import, including after returning to the app.
  window.setInterval(()=>{if(document.visibilityState==='visible'&&!window.CHAIKA_STRESS?.enabled)chaikaLoadEvents(false);},60000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!window.CHAIKA_STRESS?.enabled)chaikaLoadEvents(false);});
  state.events=state.events.map(e=>publicEvent(e)?{...e,originalCategory:e.originalCategory||e.category,category:displayCategory(e)}:e);
  renderMap();
})();
