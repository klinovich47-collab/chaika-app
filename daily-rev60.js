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
    city_party:['Вечеринка','#ff88a8','<path d="m4 20 4-13 9 9Z M12 4l1-2m4 6 3-2m-1 7 3 1M9 10l5 5"/><circle cx="19" cy="3" r=".8"/>'],
    club:['Клубная вечеринка','#b68cff','<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c-4 4-4 12 0 16M12 4c4 4 4 12 0 16M6.5 7.5h11M6.5 16.5h11"/><path d="M19 2v3M17.5 3.5h3"/>'],
    pub:['Пивной бар','#f8c56d','<path d="M10 3h4v4l3 5v8a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-8l3-5Z"/><path d="M10 3h4M7 13h10v5H7"/>'],
    restaurant:['Ресторан / коктейльный бар','#f5a67c','<path d="M4 3h16l-8 9Z M12 12v9M7 21h10M7.5 7h9"/><circle cx="14" cy="5.5" r="1"/>'],
    rock:['Рок-концерт','#ff9164','<path d="m12 12 7-7m-2-2 4 4M12 10c-2-2-5-1-6 2l-1 1c-4 0-5 5-2 8s8 2 8-2l1-1c3-1 4-4 2-6Z"/><path d="m6 16 2 2"/>'],
    classical:['Классическая музыка','#d6b3ff','<path d="m13 11 7-9M19 3l2 2M14 9c-1-2-4-1-4 1 0 1 1 2 0 3-1 1-3-1-5 1-3 3 2 8 5 7 3-1 1-4 3-5 1-1 3 0 4-2 1-2-1-4-3-3Z"/><path d="m7 17 2 2M3 21 21 7"/>'],
    concert:['Концерт','#9eabff','<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/>'],
    theatre:['Театр / балет / опера','#ff8eb6','<g transform="rotate(-12 7 8)"><path d="M2 3Q7 5 12 3L11.5 9Q11 14 7 15Q3 14 2.5 9Z" fill="#141419"/><path d="M4.2 7.1q1-.8 2 0m2 0q1-.8 2 0M4.5 10q2.5 3 5 0"/></g><g transform="rotate(12 17 15)"><path d="M12 9Q17 11 22 9L21.5 15Q21 20 17 22Q13 20 12.5 15Z" fill="#141419"/><path d="M14.2 13.2q1 .8 2 0m2 0q1 .8 2 0M14.5 18q2.5-3 5 0"/></g>'],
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
    const c=e.category,t=[e.title,e.description].join(' ').toLowerCase();
    if(['party','city_party','club','music','concert','techno','rave','nightclub','other','city_other'].includes(c)){
      if(c==='techno'||c==='rave'||e.source==='chaika_techno'||/техно|\btechno\b|schranz|шранц|рейв|\brave\b/.test(t))return 'techno';
      if(['club','nightclub'].includes(c))return 'club';
      if(c==='city_party')return 'city_party';
      if(c==='party'||/вечеринк|тусовк|клубный сет|\bparty\b|\bdj[ -]?set\b/.test(t)){
        const v=String(e.venue||'').toLowerCase();
        return /клуб|\bclub\b|vnvnc|к[-– ]?30|k[-– ]?30|грибоедов|\bsound\b|factory 3|triglinki|контркульт|\bblank\b|бланк|ритмы|рассвет|\bcommode\b/.test(v)||/клубная вечеринка|клубный сет/.test(t)?'club':'city_party';
      }
    }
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
    const priority=group.find(e=>displayCategory(e)==='techno')||group.find(e=>['party','city_party','club'].includes(displayCategory(e)));
    if(priority){
      const rave=displayCategory(priority)==='techno',size=rave?52:44;
      return L.divIcon({className:'chaika-priority-star-host',iconSize:[size,size],iconAnchor:[size/2,size/2],html:
        '<div class="chaika-priority-star '+(rave?'is-rave':'')+'" title="'+(rave?'Техно / рейв':'Вечеринка')+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2l2.9 6.1 6.8 1-4.9 4.8 1.2 6.8-6-3.2-6 3.2 1.2-6.8-4.9-4.8 6.8-1z"/></svg>'+(group.length>1?'<span class="chaika-city-count">'+group.length+'</span>':'')+'</div>'});
    }
    const events=group.filter(publicEvent);
    if(!events.length)return oldGroup(group);
    const top=events.find(e=>displayCategory(e)==='techno')||events[0],key=displayCategory(top),d=defs[key]||defs.city_other;
    const size=group.length>1?38:32;
    return L.divIcon({className:'chaika-city-marker-host',iconSize:[size,size],iconAnchor:[size/2,size/2],html:
      '<div class="chaika-city-marker '+(key==='techno'?'is-techno':'')+'" style="--city-color:'+d[1]+'" title="'+escapeHtml(d[0])+'">'+
      '<svg viewBox="0 0 24 24" aria-hidden="true">'+d[2]+'</svg>'+
      (group.length>1?'<span class="chaika-city-count">'+group.length+'</span>':'')+'</div>'});
  };
  const style=document.createElement('style');style.textContent=
    '.chaika-city-marker-host{background:none!important;border:0!important}.chaika-city-marker{width:100%;height:100%;display:grid;place-items:center;position:relative;box-sizing:border-box;background:#d8ff43;border:1.5px solid #fff;border-radius:12px;color:#15170b;box-shadow:0 2px 6px #0003}.chaika-city-marker svg{width:56%;height:56%;fill:none;stroke:currentColor;stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round}.chaika-city-marker.is-techno{background:#d8ff43;box-shadow:0 2px 6px #0003}.chaika-city-count{position:absolute;top:-4px;right:-4px;background:#17171b;color:white;border-radius:20px;min-width:17px;height:17px;padding:0 3px;display:grid;place-items:center;font:700 10px system-ui;border:1px solid #fff}.chaika-city-cover-label{position:absolute;bottom:7px;right:7px;z-index:5;font:600 10px system-ui;background:#111b;color:#fff;padding:4px 7px;border-radius:6px;pointer-events:none}.chaika-city-cover-label[hidden]{display:none!important}.chaika-city-cover-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.chaika-city-marker svg path[fill="currentColor"]{fill:currentColor}';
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
    if(link&&e.ticketUrl)link.textContent=displayCategory(e)==='cinema'?'Сайт кинотеатра / сеансы':'Билеты / информация';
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

  // rev65: multi-select category sheet; map remains the only primary view.
  const choices=[
    ['techno','Техно и рейвы'],['club','Клубы'],['city_party','Вечеринки'],
    ['pub','Пивные бары'],['restaurant','Рестораны и коктейльные бары'],
    ['rock','Рок-концерты'],['classical','Классика'],['concert','Другие концерты'],
    ['theatre','Театры'],['museum','Музеи'],['exhibition','Выставки'],
    ['festival','Фестивали и ярмарки'],['cinema','Кино'],['city_sport','Спорт'],
    ['city_study','Лекции и мастер-классы'],['city_other','Другие события'],['people','События людей']
  ];
  const filterKey=e=>publicEvent(e)?displayCategory(e):'people';
  const baseFiltered=filteredEvents;
  let active=new Set(),draft=new Set();
  filteredEvents=function(){const rows=baseFiltered();return active.size?rows.filter(e=>active.has(filterKey(e))):rows;};
  const btn=document.getElementById('chaikaPartiesBtn');
  const panel=document.createElement('section');panel.id='chaikaEventFilters';panel.className='hidden';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Категории событий');panel.setAttribute('aria-hidden','true');
  panel.innerHTML='<div class="city-filter-backdrop" data-filter-close></div><div class="city-filter-sheet"><div class="city-filter-grip"></div><header class="city-filter-header"><div><h2>События на карте</h2><p>Выбери одну или несколько категорий</p></div><button type="button" class="city-filter-close" data-filter-close aria-label="Закрыть">×</button></header><div class="city-filter-scroll"><button type="button" class="city-filter-all" data-all><span>Все события</span><span class="city-filter-check"></span></button><div class="city-filter-grid"></div></div><footer class="city-filter-footer"><button type="button" class="city-filter-reset">Сбросить</button><button type="button" class="city-filter-apply">Показать на карте</button></footer></div>';
  document.body.appendChild(panel);
  const css=document.createElement('style');css.textContent=
    '#chaikaEventFilters{position:fixed;inset:0;z-index:2900;display:flex;align-items:flex-end;justify-content:center;isolation:isolate}#chaikaEventFilters.hidden{display:none!important}.city-filter-backdrop{position:absolute;inset:0;background:#0009}.city-filter-sheet{position:relative;width:min(100%,520px);max-height:min(86dvh,780px);display:flex;flex-direction:column;overflow:hidden;background:#151519;border:1px solid #303038;border-radius:26px 26px 0 0;padding:8px 14px calc(14px + env(safe-area-inset-bottom,0px));box-shadow:0 -16px 70px #0007;color:#fff}.city-filter-grip{width:36px;height:4px;border-radius:6px;background:#484850;margin:2px auto 12px}.city-filter-header{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:0 2px 14px}.city-filter-header h2{margin:0 0 4px;font:800 22px/1.1 system-ui}.city-filter-header p{margin:0;color:#a6a6af;font:500 12px system-ui}.city-filter-close{border:0;border-radius:12px;width:36px;height:36px;background:#2c2c33;color:white;font:24px system-ui;flex-shrink:0}.city-filter-scroll{overflow:auto;min-height:0;overscroll-behavior:contain;touch-action:pan-y!important;-webkit-overflow-scrolling:touch;padding:1px 2px 10px}.city-filter-all,.city-filter-option{border:1px solid #34343b;border-radius:14px;background:#202025;color:#eee;font:650 13px/1.25 system-ui;text-align:left;display:flex;align-items:center;gap:8px;padding:10px;min-height:52px;width:100%}.city-filter-all{margin-bottom:9px;justify-content:space-between}.city-filter-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.city-filter-option{position:relative;min-width:0;min-height:60px}.city-filter-option svg{flex:0 0 23px;width:23px;height:23px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;color:var(--filter-color)}.city-filter-name{flex:1;min-width:0;overflow-wrap:anywhere}.city-filter-count{display:block;color:#a5a5af;font:500 10px system-ui;margin-top:3px}.city-filter-check{flex:0 0 16px;width:16px;height:16px;border:1px solid #64646e;border-radius:5px;display:grid;place-items:center;font:800 12px system-ui;color:#101014}.city-filter-option[aria-pressed=true],.city-filter-all[aria-pressed=true]{border-color:#d8ff43;background:#24291b}.city-filter-option[aria-pressed=true] .city-filter-check,.city-filter-all[aria-pressed=true] .city-filter-check{background:#d8ff43;border-color:#d8ff43}.city-filter-option[aria-pressed=true] .city-filter-check:after,.city-filter-all[aria-pressed=true] .city-filter-check:after{content:"✓"}.city-filter-footer{flex-shrink:0;display:grid;grid-template-columns:1fr 2fr;gap:8px;border-top:1px solid #303038;padding-top:12px}.city-filter-footer button{min-height:48px;border-radius:14px;font:750 13px system-ui;border:1px solid #34343b}.city-filter-reset{background:#25252b;color:#fff}.city-filter-apply{background:#d8ff43;color:#15170b;border-color:#d8ff43!important}body.chaika-event-filter-open #chaikaPivotCta,body.chaika-event-filter-open #chaikaPartiesBtn{display:none!important}#chaikaPartiesBtn{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#chaikaPartiesBtn.city-filter-active{box-shadow:0 0 0 2px #d8ff4370}@media(max-width:350px){.city-filter-option{padding:7px;gap:5px;font-size:12px}.city-filter-option svg{width:20px;flex-basis:20px}}';
  document.head.appendChild(css);
  const grid=panel.querySelector('.city-filter-grid'),all=panel.querySelector('[data-all]'),apply=panel.querySelector('.city-filter-apply');
  function rowsForDraft(){const rows=baseFiltered();return draft.size?rows.filter(e=>draft.has(filterKey(e))):rows;}
  function redrawSelection(){
    all.setAttribute('aria-pressed',String(!draft.size));
    grid.querySelectorAll('[data-event-category]').forEach(b=>b.setAttribute('aria-pressed',String(draft.has(b.dataset.eventCategory))));
    apply.textContent='Показать на карте · '+rowsForDraft().length;
  }
  function refreshChoices(){
    const counts=new Map();
    for(const e of baseFiltered()){const k=filterKey(e);counts.set(k,(counts.get(k)||0)+1);}
    grid.replaceChildren();
    for(const [key,name] of choices){
      const d=defs[key];const b=document.createElement('button');b.type='button';b.className='city-filter-option';b.dataset.eventCategory=key;b.style.setProperty('--filter-color',d?.[1]||'#d8ff43');
      b.innerHTML=(d?'<svg viewBox="0 0 24 24" aria-hidden="true">'+d[2]+'</svg>':svgIcon('i-chat'))+'<span class="city-filter-name"></span><span class="city-filter-check" aria-hidden="true"></span>';
      const label=b.querySelector('.city-filter-name');label.textContent=name;const n=document.createElement('span');n.className='city-filter-count';n.textContent=String(counts.get(key)||0);label.appendChild(n);
      b.onclick=()=>{draft.has(key)?draft.delete(key):draft.add(key);redrawSelection();};grid.appendChild(b);
    }
    redrawSelection();
  }
  function updateButton(){if(!btn)return;btn.textContent=active.size?'События · '+active.size+' ▾':'Все события ▾';btn.classList.toggle('city-filter-active',Boolean(active.size));btn.setAttribute('aria-label',active.size?'Фильтр событий: выбрано '+active.size:'Все события, открыть фильтр');}
  function closeFilters(){panel.classList.add('hidden');panel.setAttribute('aria-hidden','true');document.body.classList.remove('chaika-event-filter-open');btn?.setAttribute('aria-expanded','false');btn?.focus({preventScroll:true});}
  function openFilters(){window.chaikaClearLocationPreview?.();closeEventSheet();draft=new Set(active);refreshChoices();panel.classList.remove('hidden');panel.setAttribute('aria-hidden','false');document.body.classList.add('chaika-event-filter-open');btn?.setAttribute('aria-expanded','true');panel.querySelector('.city-filter-close').focus({preventScroll:true});}
  if(btn){btn.onclick=openFilters;btn.setAttribute('aria-haspopup','dialog');btn.setAttribute('aria-controls',panel.id);btn.setAttribute('aria-expanded','false');updateButton();}
  all.onclick=()=>{draft.clear();redrawSelection();};
  panel.querySelector('.city-filter-reset').onclick=()=>{draft.clear();redrawSelection();};
  panel.querySelectorAll('[data-filter-close]').forEach(b=>b.onclick=closeFilters);
  apply.onclick=()=>{active=new Set(draft);closeFilters();updateButton();renderMap();};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.classList.contains('hidden')){e.preventDefault();closeFilters();}});
  const oldRender=renderMap;renderMap=function(){const r=oldRender();if(!panel.classList.contains('hidden')){const counts=new Map();for(const e of baseFiltered()){const k=filterKey(e);counts.set(k,(counts.get(k)||0)+1);}grid.querySelectorAll('[data-event-category]').forEach(b=>{b.querySelector('.city-filter-count').textContent=String(counts.get(b.dataset.eventCategory)||0);});redrawSelection();}return r;};

  // A cinema schedule is a day listing, not a screening at midnight.
  const priorCityFormat=formatDate;
  formatDate=function(e){if(publicEvent(e)&&filterKey(e)==='cinema'&&String(e.title).startsWith('Киноафиша — ')){return new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long'}).format(new Date(eventStartsAt(e)+12*HOUR))+' · Сеансы в течение дня';}return priorCityFormat(e);};
    // rev66: scrollable city agenda, synchronized with category selection.
  const agenda=document.createElement('section');agenda.id='chaikaAgenda';agenda.className='hidden';agenda.setAttribute('aria-label','Городская афиша');agenda.setAttribute('aria-hidden','true');
  agenda.innerHTML='<header class="agenda-header"><div class="agenda-top"><button type="button" class="agenda-back">‹ Карта</button><button type="button" class="agenda-filter">Категории ▾</button></div><h2>Афиша города</h2><p class="agenda-summary" aria-live="polite"></p><input class="agenda-search" type="search" placeholder="Найти событие или место" aria-label="Поиск по афише"></header><div class="agenda-list"></div>';
  document.body.appendChild(agenda);
  const agendaBtn=document.createElement('button');agendaBtn.id='chaikaAgendaBtn';agendaBtn.type='button';agendaBtn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 6h14M5 12h14M5 18h14"/></svg> Афиша';document.body.appendChild(agendaBtn);
  const list=agenda.querySelector('.agenda-list'),query=agenda.querySelector('.agenda-search');let agendaKey='',limit=40;
  const st=document.createElement('style');st.textContent='#chaikaAgendaBtn{position:fixed;right:max(14px,calc((100vw - 430px)/2));bottom:calc(76px + var(--chaika-mobile-bottom,env(safe-area-inset-bottom,0px)));z-index:1190;display:flex;align-items:center;justify-content:center;gap:6px;min-height:42px;padding:0 15px;border:1px solid #44444c;border-radius:14px;background:#19191e;color:#fff;font:750 13px system-ui;box-shadow:0 5px 15px #0006}#chaikaAgendaBtn svg{width:18px;height:18px}body:not(:has(#mapView.active-view)) #chaikaAgendaBtn,body.chaika-sheet-open #chaikaAgendaBtn,body.chaika-detail-open #chaikaAgendaBtn,body.chaika-confirm-open #chaikaAgendaBtn,body.chaika-city-open #chaikaAgendaBtn,body.chaika-profile-open #chaikaAgendaBtn,body.chaika-event-filter-open #chaikaAgendaBtn,body.chaika-agenda-open #chaikaAgendaBtn,body.chaika-agenda-open #chaikaPivotCta,body.chaika-agenda-open #chaikaPartiesBtn{display:none!important}#chaikaAgenda{position:fixed;inset:0;z-index:2650;background:#0b0b0d;color:#fff;display:flex;flex-direction:column;overflow:hidden;padding:calc(12px + env(safe-area-inset-top,0px)) 14px calc(10px + env(safe-area-inset-bottom,0px));box-sizing:border-box;touch-action:pan-y!important}#chaikaAgenda.hidden{display:none!important}.agenda-header{flex-shrink:0;padding:2px 0 10px}.agenda-top{display:flex;justify-content:space-between;gap:8px}.agenda-top button,.agenda-actions button,.agenda-more{border-radius:11px;border:1px solid #38383f;background:#25252b;color:#fff;padding:10px 12px;font:700 13px system-ui}.agenda-header h2{margin:12px 0 4px;font:800 26px system-ui}.agenda-summary{color:#aaaab4;font:500 12px system-ui;margin:0 0 10px}.agenda-search{width:100%;border:1px solid #35353d;background:#1a1a1f;color:#fff;border-radius:12px;padding:11px 12px;font-size:16px;box-sizing:border-box}.agenda-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y!important;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column;gap:12px;padding-bottom:18px}.agenda-card{flex-shrink:0;background:#18181d;border:1px solid #303038;border-radius:17px;overflow:hidden}.agenda-cover{position:relative;overflow:hidden;aspect-ratio:16/9;background:#25252b;display:grid;place-items:center}.agenda-cover img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.agenda-cover>svg{width:45px;height:45px;color:#d8ff43;fill:none;stroke:currentColor;stroke-width:1.6}.agenda-tag{position:absolute;z-index:6;left:9px;top:9px;background:#111d;border-radius:7px;padding:6px 8px;color:var(--agenda-color,#fff);font:800 10px system-ui}.agenda-body{padding:12px}.agenda-body h3{margin:0 0 6px;font:750 19px/1.2 system-ui;overflow-wrap:anywhere}.agenda-body p{margin:5px 0;color:#b5b5bf;font:500 13px/1.4 system-ui;overflow-wrap:anywhere}.agenda-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.agenda-actions button{flex:1;min-height:43px}.agenda-actions .agenda-primary{background:#d8ff43;border-color:#d8ff43;color:#15170b}.agenda-empty{color:#a5a5af;text-align:center;padding:30px 12px}.agenda-more{flex-shrink:0;min-height:44px}.agenda-description{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}';
  document.head.appendChild(st);
  function agendaRows(){const q=query.value.trim().toLowerCase();return filteredEvents().filter(e=>!q||[e.title,e.description,e.venue,categoryMap[e.category]?.label].join(' ').toLowerCase().includes(q)).sort((a,b)=>eventStartsAt(a)-eventStartsAt(b)||String(a.id).localeCompare(String(b.id)));}
  function renderAgenda(force=false){
    if(agenda.classList.contains('hidden'))return;
    const rows=agendaRows();agenda.querySelector('.agenda-summary').textContent=rows.length+' событий · ближайшие 24 часа · выбранная область';
    agenda.querySelector('.agenda-filter').textContent=active.size?'Категории · '+active.size+' ▾':'Все категории ▾';
    const key=JSON.stringify([limit,rows.map(e=>[e.id,e.title,e.description,e.imageData,e.startsAt,e.expiresAt,e.price,e.ticketUrl,e.sourceUrl,e.category])]);if(!force&&key===agendaKey)return;agendaKey=key;const previous=list.scrollTop;list.replaceChildren();
    if(!rows.length){const p=document.createElement('p');p.className='agenda-empty';p.textContent='Нет событий по выбранным условиям. Измени категории или область карты.';list.appendChild(p);return;}
    for(const e of rows.slice(0,limit)){
      const card=document.createElement('article');card.className='agenda-card';const d=defs[filterKey(e)],cat=categoryMap[e.category]||categoryMap.other;
      const photo=document.createElement('div');photo.className='agenda-cover';if(publicEvent(e))window.chaikaCityCover(photo,e);else photo.innerHTML=svgIcon(cat.icon);
      const tag=document.createElement('span');tag.className='agenda-tag';tag.style.setProperty('--agenda-color',d?.[1]||'#d8ff43');tag.textContent=d?.[0]||cat.label;photo.appendChild(tag);card.appendChild(photo);
      const body=document.createElement('div');body.className='agenda-body';const title=document.createElement('h3');title.textContent=e.title;body.appendChild(title);
      const meta=document.createElement('p');meta.textContent=formatDate(e)+(publicEvent(e)?' · '+e.venue+(e.price?' · '+e.price+' ₽':unknownPrice(e)?' · Цена уточняется':' · Бесплатно'):'');body.appendChild(meta);
      if(e.description){const p=document.createElement('p');p.className='agenda-description';p.textContent=e.description;body.appendChild(p);}
      const actions=document.createElement('div');actions.className='agenda-actions';
      const mapBtn=document.createElement('button');mapBtn.type='button';mapBtn.textContent='На карте';mapBtn.onclick=()=>{closeAgenda();switchView('mapView');map.setView([e.lat,e.lng],15);showEvent(e.id);};actions.appendChild(mapBtn);
      const url=[e.ticketUrl,e.sourceUrl].find(u=>{try{return ['https:','http:'].includes(new URL(u).protocol);}catch(_){return false;}});
      if(url){const link=document.createElement('button');link.type='button';link.className='agenda-primary';link.textContent=filterKey(e)==='cinema'?'Сайт / сеансы':e.ticketUrl?'Билеты / информация':'Анонс';link.onclick=()=>openEventLink(url);actions.appendChild(link);}
      body.appendChild(actions);card.appendChild(body);list.appendChild(card);
    }
    if(rows.length>limit){const more=document.createElement('button');more.className='agenda-more';more.type='button';more.textContent='Показать ещё '+Math.min(40,rows.length-limit);more.onclick=()=>{limit+=40;renderAgenda(true);};list.appendChild(more);}
    list.scrollTop=previous;
  }
  function closeAgenda(){agenda.classList.add('hidden');agenda.setAttribute('aria-hidden','true');document.body.classList.remove('chaika-agenda-open');}
  function openAgenda(){window.chaikaClearLocationPreview?.();closeEventSheet();limit=40;query.value='';agendaKey='';agenda.classList.remove('hidden');agenda.setAttribute('aria-hidden','false');document.body.classList.add('chaika-agenda-open');renderAgenda(true);list.scrollTop=0;}
  agendaBtn.onclick=openAgenda;agenda.querySelector('.agenda-back').onclick=closeAgenda;
  agenda.querySelector('.agenda-filter').onclick=openFilters;
  query.addEventListener('input',()=>{limit=40;renderAgenda(true);list.scrollTop=0;});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!agenda.classList.contains('hidden')&&panel.classList.contains('hidden')&&!e.defaultPrevented)closeAgenda();});
  const agendaOldRender=renderMap;renderMap=function(){const r=agendaOldRender();renderAgenda();return r;};
  renderMap();
})();

/* CHAIKA rev68 — fixed mobile viewport and independent Saint Petersburg venues. */
(() => {
  const viewport=document.querySelector('meta[name=viewport]');
  viewport?.setAttribute('content','width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover');
  const css=document.createElement('style');css.textContent=`
    html,body{overflow-x:hidden!important;max-width:100%;-webkit-text-size-adjust:100%;text-size-adjust:100%;overscroll-behavior:none!important;touch-action:pan-y}
    #app,main,#mapView{max-width:100%;min-width:0}
    #chaikaCityPicker{width:100%;max-width:100%;overflow-x:hidden!important;touch-action:pan-y!important}
    #chaikaCityPicker .chaika-city-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
    #chaikaCityPicker .chaika-city-grid button{min-width:0;white-space:normal;overflow-wrap:anywhere}
    input,textarea,select{font-size:16px!important}
    #chaikaSupportButton{right:max(14px,calc((100vw - 430px)/2 + 14px))!important;bottom:calc(76px + var(--chaika-mobile-bottom,env(safe-area-inset-bottom,0px)))!important;width:42px!important;height:42px!important}
    #chaikaAgendaBtn{right:max(64px,calc((100vw - 430px)/2 + 64px))!important;white-space:nowrap;max-width:calc(100vw - 82px)}
    body.chaika-city-open #chaikaSupportButton,body.chaika-event-filter-open #chaikaSupportButton,body.chaika-agenda-open #chaikaSupportButton,body.chaika-sheet-open #chaikaSupportButton,body.chaika-detail-open #chaikaSupportButton,body.chaika-profile-open #chaikaSupportButton{display:none!important}
    #chaikaVenueToggle{position:absolute;left:12px;top:56px;z-index:701;background:#17171b;color:#f5f5f5;border:1px solid #ffffff20;border-radius:12px;padding:8px 11px;font:650 12px system-ui;max-width:72%;box-shadow:0 2px 6px #0002}
    #chaikaVenueToggle[aria-pressed=false]{color:#a7a7ad}
    #chaikaVenueToggle[hidden]{display:none!important}
    .chaika-venue-icon{background:transparent!important;border:0!important;display:grid!important;place-items:center}
    .chaika-venue-dot{width:28px;height:28px;display:grid;place-items:center;box-sizing:border-box;border-radius:10px;border:1.5px solid white;background:#222327;color:#fff;box-shadow:0 2px 5px #0003;font:650 12px system-ui}
    .chaika-venue-dot.is-open{background:var(--venue-color);color:#17171b;border-color:#fff}
    .chaika-venue-dot.is-closed{background:#777b80;color:#fff;border-color:#fff}
    .chaika-venue-dot.is-unknown{background:#33363b;color:#e3e3e3;border:1.5px dashed #fff}
    .chaika-venue-popup .venue-hours{margin-top:11px;background:#ffffff08;border-radius:10px;padding:8px 10px}
    .chaika-venue-popup .venue-hours p{margin:3px 0 0}
    .venue-hours-title{font:650 12px system-ui;color:#b5b5bb;display:flex;align-items:center;gap:6px}
    .venue-hours-title::before{content:'';width:7px;height:7px;border-radius:50%;background:currentColor}
    .venue-hours-title.is-open{color:#d8ff43}
    .venue-filter-name{display:flex;align-items:center;gap:7px}
    .venue-filter-swatch{display:block;width:9px;height:9px;border-radius:50%;flex:none}
    .chaika-venue-dot.is-cluster{width:32px;height:32px;border-radius:50%;background:#fff;color:#222327;border:1.5px solid #222327}
    .chaika-venue-dot svg,.venue-heading-icon svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
    .chaika-venue-icon:focus-visible .chaika-venue-dot{outline:2px solid #b2d920;outline-offset:2px}
    .chaika-venue-popup .leaflet-popup-content-wrapper,.chaika-venue-popup .leaflet-popup-tip{background:#17171b!important;color:#fff!important;box-shadow:0 5px 20px #0003!important}
    .chaika-venue-popup .leaflet-popup-content-wrapper{border:1px solid #ffffff20;border-radius:20px!important;padding:0!important;text-align:left}
    .chaika-venue-popup .leaflet-popup-content{margin:14px!important;width:min(254px,68vw)!important;line-height:1.35}
    .chaika-venue-popup .leaflet-popup-close-button{top:8px!important;right:8px!important;width:28px!important;height:28px!important;line-height:28px!important;font:400 22px/28px system-ui!important;color:#b8b8bf!important;background:#ffffff0b!important;border-radius:50%}
    .chaika-venue-popup .venue-heading{display:flex;align-items:flex-start;gap:10px;padding-right:25px}
    .venue-heading-icon{width:34px;height:34px;flex:none;display:grid;place-items:center;border-radius:11px;background:#ffffff0d;color:#d8ff43}
    .chaika-venue-popup h3{margin:0 24px 4px 0;font:650 16px/1.23 system-ui;letter-spacing:-.25px;overflow-wrap:anywhere}
    .chaika-venue-popup .venue-heading h3{margin:0}
    .chaika-venue-popup p{margin:4px 0 0;color:#a6a6af;font:400 12px/1.4 system-ui;overflow-wrap:anywhere}
    .chaika-venue-popup .venue-description{margin:10px 0 0;color:#d4d4da;font:400 12px/1.5 system-ui;overflow-wrap:anywhere;white-space:normal}
    .chaika-venue-popup .venue-actions{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:14px}
    .chaika-venue-popup button{display:block;width:100%;text-align:left;background:#ffffff08;color:#fff;border:1px solid #ffffff14;border-radius:11px;min-height:44px;padding:8px 10px;margin:0;font:600 12px/1.25 system-ui;white-space:normal;overflow-wrap:anywhere;box-sizing:border-box}
    .chaika-venue-popup .venue-actions button{display:flex;align-items:center;justify-content:center;gap:5px;text-align:center;padding:8px 6px}
    .chaika-venue-popup .venue-actions svg{width:15px;height:15px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
    .chaika-venue-popup .venue-route{background:#d8ff43;color:#15170b;border-color:#d8ff43}
    .chaika-venue-popup .venue-status{border-top:1px solid #ffffff12;margin-top:12px;padding-top:10px}
    .chaika-venue-popup .venue-source{background:transparent;border:0;color:#a6a6af;font-weight:450;font-size:11px;min-height:36px;padding:6px 0 0;text-decoration:underline;text-underline-offset:3px}
    .chaika-venue-popup .venue-list{max-height:150px;overflow:auto;touch-action:pan-y;overscroll-behavior:contain;display:grid;gap:5px;margin-top:7px}

  `;document.head.appendChild(css);
  // iOS ignores user-scalable=no in some WebViews: stop page gestures outside the map,
  // while Leaflet retains its own pinch and drag gestures.
  const inMap=e=>e.target instanceof Element&&e.target.closest('#map');
  for(const name of ['gesturestart','gesturechange','gestureend'])document.addEventListener(name,e=>{if(!inMap(e)&&e.cancelable)e.preventDefault();},{passive:false});
  document.addEventListener('touchmove',e=>{if(e.touches.length>1&&!inMap(e)&&e.cancelable)e.preventDefault();},{passive:false});
  try{window.Telegram?.WebApp?.disableVerticalSwipes?.();window.Telegram?.WebApp?.expand?.();}catch(_){}
  const toggle=document.createElement('button');toggle.id='chaikaVenueToggle';toggle.type='button';toggle.hidden=true;toggle.textContent='Заведения';toggle.setAttribute('aria-pressed','true');document.getElementById('mapView').appendChild(toggle);
  const pane=map.createPane('chaikaVenuesPane');pane.style.zIndex='550';
  const layer=L.layerGroup().addTo(map);
  const venueKinds={bar:'Бары',pub:'Пабы',nightclub:'Ночные клубы',museum:'Музеи',theatre:'Театры',cinema:'Кинотеатры',gallery:'Галереи'};
  const venueColors={bar:'#f5ab63',pub:'#e6ce63',nightclub:'#b89afa',museum:'#79b6ef',theatre:'#f398a7',cinema:'#76d4b0',gallery:'#62c8df'};
  // Conservative weekly opening_hours subset. Unsupported exceptions never become false open/closed claims.
  const dayKeys=['Mo','Tu','We','Th','Fr','Sa','Su'];
  const venueClock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Moscow',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const schedules=new Map();
  function parseVenueHours(raw){
    raw=String(raw||'').trim();if(schedules.has(raw))return schedules.get(raw);
    let result=null;
    if(raw==='24/7')result=Array.from({length:7},()=>[[0,1440]]);
    else if(raw){
      const own=Array.from({length:7},()=>[]),carry=Array.from({length:7},()=>[]);let valid=true;
      for(const rule of raw.split(';')){
        const match=rule.trim().match(/^(?:(?<days>(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?(?:\s*,\s*(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?)*)\s+)?(?<times>off|closed|\d{2}:\d{2}-\d{2}:\d{2}(?:\s*,\s*\d{2}:\d{2}-\d{2}:\d{2})*)$/);
        if(!match){valid=false;break;}
        const days=new Set();for(const part of (match.groups.days||'Mo-Su').split(',')){const [a,b]=part.trim().split('-');let i=dayKeys.indexOf(a),end=dayKeys.indexOf(b||a);for(let n=0;n<7;n++){days.add(i);if(i===end)break;i=(i+1)%7;}}
        const spans=[];if(!['off','closed'].includes(match.groups.times)){for(const part of match.groups.times.split(',')){const [a,b]=part.trim().split('-').map(t=>{const [h,m]=t.split(':').map(Number);return h<=24&&m<60&&(h!==24||m===0)?h*60+m:NaN;});if(!Number.isFinite(a)||!Number.isFinite(b)||a>=1440||a===b){valid=false;break;}spans.push([a,b]);}}
        if(!valid)break;
        for(const d of days){own[d]=spans.map(([a,b])=>[a,b>a?b:1440]);carry[(d+1)%7]=spans.filter(([a,b])=>b<a&&b>0).map(([a,b])=>[0,b]);}
      }
      if(valid)result=own.map((items,d)=>{const sorted=[...items,...carry[d]].sort((a,b)=>a[0]-b[0]);const merged=[];for(const item of sorted){const last=merged[merged.length-1];if(last&&last[1]>=item[0])last[1]=Math.max(last[1],item[1]);else merged.push([...item]);}return merged;});
    }
    schedules.set(raw,result);return result;
  }
  function venueHours(v,now=new Date()){
    const raw=String(v.opening_hours||'').trim(),week=parseVenueHours(raw);
    if(!week)return {status:'unknown',today:raw?'Особый график: '+raw:'Часы работы не указаны'};
    const parts=Object.fromEntries(venueClock.formatToParts(now).map(p=>[p.type,p.value])),day=dayKeys.indexOf(parts.weekday.slice(0,2)),minute=Number(parts.hour)*60+Number(parts.minute);
    if(day<0)return {status:'unknown',today:raw};
    const intervals=week[day],isOpen=intervals.some(([a,b])=>minute>=a&&minute<b),fmt=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
    return {status:isOpen?'open':'closed',today:raw==='24/7'?'Круглосуточно':intervals.length?'Сегодня: '+intervals.map(([a,b])=>fmt(a)+'–'+fmt(b)).join(', '):'Сегодня выходной'};
  }
  const statusText={open:'Открыто',closed:'Закрыто',unknown:'Статус неизвестен'};
  const allowed=v=>Object.prototype.hasOwnProperty.call(venueKinds,v?.kind);
  let selectedKinds=new Set(Object.keys(venueKinds));
  try{const saved=JSON.parse(localStorage.getItem('chaika_venue_filter_v71')||'null');if(Array.isArray(saved))selectedKinds=new Set(saved.filter(k=>Object.prototype.hasOwnProperty.call(venueKinds,k)));}catch(_){}
  let venues=[],enabled=true,pending=false,failed=false,generation=0,lastKey='',lastAt=0;let snapshot=null;let snapshotPromise=null;
  async function getSnapshot(){if(snapshot)return snapshot;if(!snapshotPromise)snapshotPromise=fetch('/spb-venues.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Snapshot not published');return r.json();}).then(d=>{if(!Array.isArray(d.venues))throw Error('Invalid snapshot');snapshot=d.venues.filter(allowed);return snapshot;}).catch(()=>[]).finally(()=>{snapshotPromise=null;});return snapshotPromise;}

  const region=()=>map.getZoom()>=9;
  const label={bar:'Бар',pub:'Паб',nightclub:'Ночной клуб',theatre:'Театр',museum:'Музей',cinema:'Кинотеатр',gallery:'Галерея'};
  const filter=document.createElement('section');filter.id='chaikaVenueFilter';filter.className='hidden';filter.setAttribute('role','dialog');filter.setAttribute('aria-modal','true');filter.setAttribute('aria-label','Фильтр заведений');filter.setAttribute('aria-hidden','true');
  filter.innerHTML='<div class="venue-filter-backdrop" data-venue-close></div><div class="venue-filter-sheet"><header><div><h2>Заведения</h2><p>Что показать на карте?</p></div><button type="button" class="venue-filter-close" data-venue-close aria-label="Закрыть">×</button></header><div class="venue-filter-controls"><button type="button" data-venue-all>Выбрать все</button><button type="button" data-venue-none>Снять все</button></div><div class="venue-filter-options"></div><footer><button type="button" class="venue-filter-apply">Показать на карте</button></footer></div>';
  document.body.appendChild(filter);
  const filterStyle=document.createElement('style');filterStyle.textContent=`
    #chaikaVenueFilter{position:fixed;inset:0;z-index:2950;display:flex;align-items:flex-end;justify-content:center;isolation:isolate}
    #chaikaVenueFilter.hidden{display:none!important}.venue-filter-backdrop{position:absolute;inset:0;background:#0009}
    .venue-filter-sheet{position:relative;width:min(100%,520px);max-height:85dvh;display:flex;flex-direction:column;overflow:hidden;background:#151519;border:1px solid #303038;border-radius:26px 26px 0 0;padding:16px 14px calc(14px + env(safe-area-inset-bottom,0px));box-sizing:border-box;color:#fff}
    .venue-filter-sheet header{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.venue-filter-sheet h2{margin:0;font:800 22px system-ui}.venue-filter-sheet p{margin:4px 0 12px;color:#a6a6af;font:500 13px system-ui}
    .venue-filter-close,.venue-filter-controls button{border:1px solid #38383f;background:#25252b;color:white;border-radius:12px;padding:10px;font:700 13px system-ui;min-height:40px}.venue-filter-close{font-size:22px;line-height:1;width:40px;padding:0}
    .venue-filter-controls{display:flex;gap:8px;margin-bottom:10px}.venue-filter-controls button{flex:1}
    .venue-filter-options{overflow:auto;min-height:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;touch-action:pan-y!important;overscroll-behavior:contain}
    .venue-filter-option{display:flex;align-items:center;justify-content:space-between;gap:6px;border:1px solid #35353d;border-radius:13px;background:#202025;color:#fff;min-height:52px;padding:9px;font:650 13px/1.2 system-ui;text-align:left;overflow-wrap:anywhere}
    .venue-filter-option[aria-pressed=true]{border-color:#d8ff43;background:#282c1c;color:#d8ff43}.venue-filter-option span:last-child{flex:none;font:700 12px system-ui}
    .venue-filter-sheet footer{padding-top:12px}.venue-filter-apply{width:100%;min-height:46px;border:0;border-radius:13px;background:#d8ff43;color:#15170b;font:800 14px system-ui}
    body.chaika-venue-filter-open #chaikaSupportButton,body.chaika-venue-filter-open #chaikaAgendaBtn,body.chaika-venue-filter-open #chaikaPivotCta,body.chaika-venue-filter-open #chaikaPartiesBtn{display:none!important}
  `;document.head.appendChild(filterStyle);
  let draft=new Set();
  const options=filter.querySelector('.venue-filter-options');
  function drawVenueFilter(){options.replaceChildren();for(const [kind,title] of Object.entries(venueKinds)){const b=document.createElement('button');b.type='button';b.className='venue-filter-option';b.setAttribute('aria-pressed',String(draft.has(kind)));const name=document.createElement('span');name.className='venue-filter-name';const swatch=document.createElement('i');swatch.className='venue-filter-swatch';swatch.style.background=venueColors[kind];name.append(swatch,document.createTextNode(title));const status=document.createElement('span');status.textContent=draft.has(kind)?'✓':'○';b.append(name,status);b.onclick=()=>{draft.has(kind)?draft.delete(kind):draft.add(kind);drawVenueFilter();};options.appendChild(b);}}
  function closeVenueFilter(){filter.classList.add('hidden');filter.setAttribute('aria-hidden','true');document.body.classList.remove('chaika-venue-filter-open');}
  function openVenueFilter(){draft=new Set(selectedKinds);drawVenueFilter();filter.classList.remove('hidden');filter.setAttribute('aria-hidden','false');document.body.classList.add('chaika-venue-filter-open');}
  filter.querySelectorAll('[data-venue-close]').forEach(b=>b.onclick=closeVenueFilter);
  filter.querySelector('[data-venue-all]').onclick=()=>{draft=new Set(Object.keys(venueKinds));drawVenueFilter();};
  filter.querySelector('[data-venue-none]').onclick=()=>{draft.clear();drawVenueFilter();};
  filter.querySelector('.venue-filter-apply').onclick=()=>{selectedKinds=new Set(draft);try{localStorage.setItem('chaika_venue_filter_v71',JSON.stringify([...selectedKinds]));}catch(_){}closeVenueFilter();map.closePopup();render();if(failed)load(true);};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!filter.classList.contains('hidden')){e.preventDefault();closeVenueFilter();}});
  const venueSvg=path=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';
  const venueGlyph={
    bar:venueSvg('<path d="M4 4h16l-8 9-8-9ZM12 13v7m-5 0h10M7 7h10"/>'),
    pub:venueSvg('<path d="M5 8h12v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V8Zm12 2h2a2 2 0 0 1 0 4h-2M5 8V6a3 3 0 0 1 5-2 3 3 0 0 1 5 0 2 2 0 0 1 2 2v2M9 11v6m4-6v6"/>'),
    nightclub:venueSvg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 4v3m8 5h-3M6.3 6.3l2.1 2.1"/>'),
    theatre:venueSvg('<path d="M5 4c4 2 10 2 14 0v7c0 5-3 8-7 10-4-2-7-5-7-10V4ZM8 10h2m4 0h2m-7 5c1.7 2 4.3 2 6 0"/>'),
    cinema:venueSvg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3V9Z"/>'),
    museum:venueSvg('<path d="m3 9 9-5 9 5H3Zm2 11h14M7 11v6m5-6v6m5-6v6"/>'),
    gallery:venueSvg('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="1.5"/><path d="m4 17 5-5 4 4 3-3 4 4"/>')
  };
  const actionGlyph={route:venueSvg('<path d="m3 11 18-8-8 18-2-8-8-2Z"/>'),site:venueSvg('<path d="M7 17 17 7M7 7h10v10"/>')};

  const safeUrl=v=>{try{const u=new URL(v);return ['http:','https:'].includes(u.protocol)?u.href:'';}catch(_){return '';}};
  const normal=s=>String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]/g,'');
  function button(parent,title,action,klass=''){const b=document.createElement('button');b.type='button';b.textContent=title;b.className=klass;b.onclick=action;parent.appendChild(b);return b;}
  function line(parent,tag,value){const x=document.createElement(tag);x.textContent=value;parent.appendChild(x);return x;}
  function venueDescription(v){
    const raw=String(v.description||'').replace(/\s+/g,' ').trim();
    if(raw){if(raw.length<=200)return raw;const clipped=raw.slice(0,197);const space=clipped.lastIndexOf(' ');return (space>130?clipped.slice(0,space):clipped).trimEnd()+'…';}
    const formats={bar:'Бар для вечернего отдыха.',pub:'Паб с форматом пивного заведения.',nightclub:'Площадка ночного досуга и вечеринок.',museum:'Музейное пространство для знакомства с экспозицией.',theatre:'Театральная площадка для спектаклей.',cinema:'Площадка для кинопоказов.',gallery:'Выставочное пространство.'};
    return (formats[v.kind]||'Место для досуга.')+' Подробности уточняются.';
  }
  function popup(v){
    const box=document.createElement('div');
    const heading=document.createElement('div');heading.className='venue-heading';box.appendChild(heading);
    const icon=document.createElement('span');icon.className='venue-heading-icon';icon.innerHTML=venueGlyph[v.kind]||'';const hours=venueHours(v);icon.style.color=hours.status==='open'?venueColors[v.kind]:'#a6a6af';heading.appendChild(icon);
    const info=document.createElement('div');heading.appendChild(info);line(info,'h3',v.name);line(info,'p',label[v.kind]||'Заведение');
    if(v.address)line(info,'p',v.address);
    line(box,'p',venueDescription(v)).className='venue-description';
    const hoursBox=document.createElement('div');hoursBox.className='venue-hours';box.appendChild(hoursBox);
    const hoursTitle=line(hoursBox,'div',statusText[hours.status]);hoursTitle.className='venue-hours-title is-'+hours.status;
    line(hoursBox,'p',hours.today);
    const actions=document.createElement('div');actions.className='venue-actions';box.appendChild(actions);
    const route=button(actions,'Маршрут',()=>window.chaikaOpenRoute(v),'venue-route');route.insertAdjacentHTML('afterbegin',actionGlyph.route);
    const url=safeUrl(v.website);const site=button(actions,url?'Сайт':'На картах',()=>openEventLink(url||('https://yandex.ru/maps/?text='+encodeURIComponent([v.name,v.address,v.city].filter(Boolean).join(' ')))));site.insertAdjacentHTML('afterbegin',actionGlyph.site);
    const name=normal(v.name);
    const events=state.events.filter(e=>isEventCurrent(e)&&name.length>=3&&kmBetween([v.lat,v.lng],[e.lat,e.lng])<=.3&&(normal(e.venue)===name||(name.length>=5&&normal(e.venue).includes(name)))).sort((a,b)=>eventStartsAt(a)-eventStartsAt(b));
    line(box,'p',events.length?'Предстоящие события · '+events.length:'Ближайших подтверждённых событий нет').className='venue-status';
    if(events.length){const list=document.createElement('div');list.className='venue-list';box.appendChild(list);for(const e of events)button(list,formatDate(e)+' · '+e.title,()=>{map.closePopup();showEvent(e.id);});}
    const source=safeUrl(v.source_url);if(source&&source!==url)button(box,'Источник данных',()=>openEventLink(source),'venue-source');
    L.DomEvent.disableClickPropagation(box);L.DomEvent.disableScrollPropagation(box);return box;
  }
  let activeVenue=null;
  map.on('popupclose',()=>{activeVenue=null;});
  function showVenue(v){L.popup({className:'chaika-venue-popup',maxWidth:290,autoPanPaddingTopLeft:[14,94],autoPanPaddingBottomRight:[14,104]}).setLatLng([v.lat,v.lng]).setContent(popup(v)).openOn(map);activeVenue=v;}
  function render(){
    const active=region();toggle.hidden=!active;toggle.removeAttribute('aria-pressed');toggle.setAttribute('aria-haspopup','dialog');const count=venues.filter(v=>allowed(v)&&selectedKinds.has(v.kind)&&map.getBounds().contains([v.lat,v.lng])).length;toggle.textContent=pending?'Заведения · загрузка… ▾':failed?'Заведения · повторить ▾':selectedKinds.size===0?'Заведения скрыты ▾':'Заведения · '+count+' ▾';
    layer.clearLayers();if(!active||!enabled)return;
    const now=new Date(),zoom=map.getZoom(),bounds=map.getBounds().pad(.15),cells=new Map(),cell=zoom>=17?25:zoom>=15?44:62;
    for(const v of venues){if(!allowed(v)||!selectedKinds.has(v.kind)||!bounds.contains([v.lat,v.lng]))continue;const p=map.project([v.lat,v.lng],zoom),key=Math.floor(p.x/cell)+':'+Math.floor(p.y/cell);if(!cells.has(key))cells.set(key,[]);cells.get(key).push(v);}
    for(const rows of cells.values()){
      const n=rows.length,v=rows[0],lat=rows.reduce((s,x)=>s+x.lat,0)/n,lng=rows.reduce((s,x)=>s+x.lng,0)/n,size=n>1?34:30;
      const hours=venueHours(v,now),color=venueColors[v.kind]||'#777b80';
      const m=L.marker([lat,lng],{pane:'chaikaVenuesPane',icon:L.divIcon({className:'chaika-venue-icon',html:'<div class="chaika-venue-dot'+(n>1?' is-cluster':' is-'+hours.status)+'" style="--venue-color:'+color+'">'+(n>1?n:(venueGlyph[v.kind]||'•'))+'</div>',iconSize:[size,size],iconAnchor:[size/2,size/2]}),title:n>1?n+' заведений':v.name+' · '+statusText[hours.status],bubblingMouseEvents:false});
      m.on('click',()=>{if(n===1){showVenue(v);return;}if(zoom<16){map.setView([lat,lng],Math.min(18,zoom+2));return;}const box=document.createElement('div');line(box,'h3','Заведения рядом');const list=document.createElement('div');list.className='venue-list';box.appendChild(list);for(const item of rows)button(list,item.name,()=>showVenue(item));L.DomEvent.disableClickPropagation(box);L.DomEvent.disableScrollPropagation(box);L.popup({className:'chaika-venue-popup',maxWidth:290,autoPanPaddingTopLeft:[14,94],autoPanPaddingBottomRight:[14,104]}).setLatLng([lat,lng]).setContent(box).openOn(map);});
      layer.addLayer(m);
    }
  }
  async function load(force=false){
    if(!region()||!enabled)return;
    const s=59.48,n=60.30;
    const w=29.30,e=30.95;
    const key=[s,n,w,e].join(',');if(!force&&key===lastKey&&Date.now()-lastAt<60000&&!failed)return;
    const token=++generation;pending=true;failed=false;render();
    try{
      const data=[],ranges=w<=e?[[w,e]]:[[w,180],[-180,e]];
      for(const [west,east] of ranges)for(let offset=0;;offset+=500){
        const q=new URLSearchParams({select:'id,name,city,kind,lat,lng,address,website,source_url,description',active:'eq.true',city:'eq.Санкт-Петербург',kind:'in.('+Object.keys(venueKinds).join(',')+')',order:'id.asc',limit:'500',offset:String(offset)});
        q.append('lat','gte.'+s);q.append('lat','lte.'+n);q.append('lng','gte.'+west);q.append('lng','lte.'+east);
        const page=await chaikaRequest('venues?'+q);if(token!==generation)return;if(!Array.isArray(page))throw Error('Invalid venue response');data.push(...page);if(page.length<500)break;
      }
      const staticRows=await getSnapshot();if(token!==generation)return;
      const names=new Map();for(const v of data){const k=normal(v.name);if(!names.has(k))names.set(k,[]);names.get(k).push(v);}
      const merged=[...data];for(const v of staticRows){if(!v?.name||!Number.isFinite(v.lat)||!Number.isFinite(v.lng))continue;const k=normal(v.name),group=names.get(k)||[];const match=group.find(x=>x.kind===v.kind&&kmBetween([x.lat,x.lng],[v.lat,v.lng])<.075);if(match){if(v.opening_hours&&!match.opening_hours)match.opening_hours=v.opening_hours;if(v.description&&!String(match.description||'').trim())match.description=v.description;continue;}group.push(v);names.set(k,group);merged.push(v);}
      venues=[...new Map(merged.filter(allowed).map(v=>[v.id,v])).values()];lastKey=key;lastAt=Date.now();
    }catch(error){if(token!==generation)return;const staticRows=await getSnapshot();if(token!==generation)return;if(staticRows.length&&!venues.length)venues=staticRows.filter(allowed);failed=!venues.length;console.warn('CHAIKA venues',error);}
    finally{if(token===generation){pending=false;render();}}
  }
  toggle.onclick=()=>{if(failed)load(true);openVenueFilter();};
  let timer;map.on('moveend',()=>{render();clearTimeout(timer);timer=setTimeout(()=>{if(!pending)load();},250);});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)load(true);});
  setInterval(()=>{if(!document.hidden){render();if(activeVenue&&map._popup)map._popup.setContent(popup(activeVenue));}},60000);
  setInterval(()=>{if(!document.hidden)load(true);},120000);
  map.attributionControl?.addAttribution('<a href="https://www.openstreetmap.org/copyright">Заведения © OpenStreetMap contributors (ODbL)</a>');
  render();load();
})();

/* rev75 — quiet graphite markers and priority nightlife stars. */
(()=>{const css=document.createElement('style');css.textContent=`
.chaika-venue-dot{width:26px;height:26px;border-radius:50%;border:1px solid #fff9;background:#19191d;color:#b5b5bb;box-shadow:0 1px 3px #0004}
.chaika-venue-dot.is-open{background:#19191d;color:var(--venue-color);border:1.5px solid var(--venue-color)}
.chaika-venue-dot.is-closed{background:#797b80;color:#fff;border:1px solid #fff9}
.chaika-venue-dot.is-unknown{background:#33363b;color:#b5b5bb;border:1px solid #a6a6af}
.chaika-venue-dot svg,.venue-heading-icon svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round}
.chaika-venue-dot.is-cluster{width:29px;height:29px;background:#19191d;color:#fff;border:1px solid #fff9}
.chaika-city-marker{border-radius:50%;background:#19191d;color:#d8ff43;border:1px solid #fff9;box-shadow:0 1px 3px #0004}
.chaika-priority-star-host{background:none!important;border:0!important;z-index:1900!important}
.chaika-priority-star{width:100%;height:100%;position:relative;display:grid;place-items:center;color:#d8ff43;filter:drop-shadow(0 2px 3px #0006)}
.chaika-priority-star.is-rave{color:#ff477e}
.chaika-priority-star svg{width:88%;height:88%;fill:currentColor;stroke:#17171b;stroke-width:1;stroke-linejoin:round}
.chaika-priority-star .chaika-city-count{top:0;right:0}
`;document.head.appendChild(css);renderMap();})();
