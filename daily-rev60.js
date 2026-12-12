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
    const c=e.category,t=(e.title+' '+e.description).toLowerCase();
    if(c==='party'){
      if(e.source==='chaika_techno'||/техно|\btechno\b|schranz|шранц|\bрейв\b/.test(t))return 'techno';
      const v=String(e.venue||'').toLowerCase();
      return /клуб|\bclub\b|vnvnc|к[-– ]?30|k[-– ]?30|грибоедов|\bsound\b|factory 3|triglinki|контркульт|\bblank\b|бланк|ритмы|рассвет|\bcommode\b/.test(v)||/клубная вечеринка|клубный сет/.test(t)?'club':'city_party';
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
  renderMap();
})();
