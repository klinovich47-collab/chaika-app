/* CHAIKA rev57 — verified party listings and distinct techno markers. */
(() => {
  const isParty = e => Boolean(e && ['party','music'].includes(e.category) && String(e.source || '').trim());
  const isTechno = e => isParty(e) && (/(?:^|[·,]\s*|\bклуб\s+)[«"']?(?:грибоедов|griboedov|[кk][\s–—-]*30|ритмы|ritmy|sound|саунд)(?=$|[\s»"',·/])/iu.test(String(e.venue||'')) || /(?:^|[\s×&])ломаные ритмы(?:$|\s)/iu.test(String(e.title||'')));
  const validUrl = value => { try { const u = new URL(String(value || '')); return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : ''; } catch (_) { return ''; } };
  const partyRows = () => state.events.filter(e => isParty(e) && window.chaikaInNext24Hours(e) && (window.chaikaIsLocalParty?.(e) ?? true)).sort((a,b) => eventStartsAt(a)-eventStartsAt(b));
  window.chaikaInNext24Hours = (e, now=Date.now()) => isEventCurrent(e,now) && Number.isFinite(eventStartsAt(e)) && eventStartsAt(e)<now+24*60*60*1000;
  isWithinTime = e => window.chaikaInNext24Hours(e);
  const oldMarker = chaikaGroupMarkerIcon;
  chaikaGroupMarkerIcon = function(group) {
    if (!group.some(isParty)) return oldMarker(group);
    const rave = group.some(isTechno), size = rave ? 54 : 42;
    return L.divIcon({className:'chaika-party-marker-host',iconSize:[size,size],iconAnchor:[size/2,size/2],html:
      '<div class="chaika-party-marker '+(rave?'techno':'')+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.7 1.2 6.6-5.9-3.1-5.9 3.1 1.2-6.6-4.8-4.7 6.6-.9z"/></svg>'+(group.length>1?'<span class="chaika-party-count">'+group.length+'</span>':'')+'</div>'});
  };
  const style = document.createElement('style');
  style.textContent = [
    '.chaika-party-marker-host{background:none!important;border:0!important}',
    '.chaika-party-marker{width:100%;height:100%;position:relative;display:grid;place-items:center;color:#d8ff43;filter:drop-shadow(0 0 5px #a5cb19);}',
    '.chaika-party-marker svg{width:76%;height:76%;fill:currentColor;stroke:#252b0d;stroke-width:1.15;stroke-linejoin:round}',
    '.chaika-party-marker.techno{color:#ff3978;filter:drop-shadow(0 0 7px #ff3978);animation:chaikaTechnoPulse 1.9s ease-in-out infinite}',
    '@keyframes chaikaTechnoPulse{0%,100%{transform:scale(.88);filter:drop-shadow(0 0 5px #ff3978)}50%{transform:scale(1.12);filter:drop-shadow(0 0 15px #ff3978)}}',
    '@media(prefers-reduced-motion:reduce){.chaika-party-marker.techno{animation:none}}',
    '.chaika-party-count{position:absolute;right:0;top:0;background:#17171b;border:1px solid currentColor;border-radius:20px;padding:2px 5px;font:700 11px system-ui}',
    'body.chaika-user-map-pivot #chaikaPivotCta{left:max(14px,calc((100vw - 430px)/2))!important;transform:none!important;width:min(245px,calc((100vw - 38px)*.57))!important;font-size:13px!important}',
    '#chaikaPartiesBtn{position:fixed;right:max(14px,calc((100vw - 430px)/2));bottom:calc(12px + var(--chaika-mobile-bottom,env(safe-area-inset-bottom,0px)));width:min(175px,calc((100vw - 38px)*.43));min-height:54px;border:1px solid #d8ff43;border-radius:18px;background:#d8ff43;color:#15170b;font:800 13px system-ui;z-index:1200;box-shadow:0 10px 30px #0004}',
    'body:not(:has(#mapView.active-view)) #chaikaPartiesBtn,body.chaika-sheet-open #chaikaPartiesBtn,body.chaika-confirm-open #chaikaPartiesBtn,body.chaika-detail-open #chaikaPartiesBtn,body.chaika-profile-open #chaikaPartiesBtn,body.chaika-parties-open #chaikaPartiesBtn,body.chaika-parties-open #chaikaPivotCta{display:none!important}',
    '#chaikaPartiesPanel{position:fixed;inset:0;z-index:2650;background:#0b0b0d;color:#fff;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;overscroll-behavior:contain;padding:calc(18px + env(safe-area-inset-top,0px)) 14px calc(26px + env(safe-area-inset-bottom,0px));box-sizing:border-box;-webkit-overflow-scrolling:touch}',
    '#chaikaPartiesPanel.hidden{display:none!important}',
    '.chaika-parties-head{position:sticky;top:0;z-index:3;background:#0b0b0d;padding:8px 0 14px}',
    '.chaika-parties-head h2{margin:12px 0 3px;font-size:25px}.chaika-parties-head p{margin:0;color:#a6a6af;font-size:13px}',
    '.chaika-party-list{display:grid;gap:14px}.chaika-party-card{overflow:hidden;background:#17171b;border:1px solid #2e2e35;border-radius:19px}',
    '.chaika-party-photo{aspect-ratio:16/10;background:#24242b;position:relative;overflow:hidden;display:grid;place-items:center;color:#d8ff43;font-size:44px}',
    '.chaika-party-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.chaika-party-tag{position:absolute;bottom:10px;left:10px;border-radius:8px;background:#121216;color:#d8ff43;padding:6px 9px;font:800 10px system-ui;letter-spacing:.03em}.chaika-party-tag.techno{color:#ff6091}',
    '.chaika-party-body{padding:14px}.chaika-party-body h3{margin:0 0 8px;font-size:19px}.chaika-party-body p{margin:8px 0;color:#b1b1bc;font-size:13px;line-height:1.45;overflow-wrap:anywhere}',
    '.chaika-party-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.chaika-party-actions button,.chaika-party-back{border-radius:12px;border:1px solid #3c3c45;background:#25252b;color:white;padding:11px 13px;font:700 13px system-ui}.chaika-party-actions button{flex:1}.chaika-party-actions .primary{background:#d8ff43;color:#111;border-color:#d8ff43}',
    '.chaika-party-empty{padding:22px 10px;color:#a6a6af;text-align:center}',
    '@media(max-width:350px){body.chaika-user-map-pivot #chaikaPivotCta{font-size:12px!important}#chaikaPartiesBtn{font-size:12px}}'
  ].join('\n');
  document.head.appendChild(style);
  const panel = document.createElement('section'); panel.id='chaikaPartiesPanel'; panel.className='hidden'; panel.setAttribute('aria-label','Вечеринки рядом');
  panel.innerHTML='<header class="chaika-parties-head"><button type="button" class="chaika-party-back">‹ На карту</button><h2>Вечеринки</h2><p>Вечеринки, рейвы и концерты рядом с выбранной областью · ближайшие 24 часа</p></header><div class="chaika-party-list"></div>';
  document.body.appendChild(panel);
  const btn = document.createElement('button'); btn.type='button';btn.id='chaikaPartiesBtn';btn.textContent='★ Вечеринки'; document.body.appendChild(btn);
  function closePanel(){panel.classList.add('hidden');document.body.classList.remove('chaika-parties-open');}
  function renderParties(){
    const list=panel.querySelector('.chaika-party-list'), rows=partyRows();
    const scrollBefore = panel.scrollTop;
    list.replaceChildren();
    if(!rows.length){const empty=document.createElement('p');empty.className='chaika-party-empty';empty.textContent='Подтверждённых вечеринок пока нет. Афиша обновляется по мере поступления анонсов.';list.appendChild(empty);return;}
    for(const e of rows){
      const rave=isTechno(e), card=document.createElement('article');card.className='chaika-party-card';
      const photo=document.createElement('div');photo.className='chaika-party-photo';photo.textContent='★';
      const url=validUrl(e.imageData);if(url){const img=document.createElement('img');img.alt='Афиша: '+e.title;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.addEventListener('error',()=>img.remove(),{once:true});img.src=url;photo.appendChild(img);}
      const tag=document.createElement('span');tag.className='chaika-party-tag'+(rave?' techno':'');tag.textContent=e.category==='music'?'КОНЦЕРТ':rave?'ИЗБРАННАЯ ПЛОЩАДКА':e.source==='chaika_techno'?'ТЕХНО-РЕЙВ':'ВЕЧЕРИНКА';photo.appendChild(tag);card.appendChild(photo);
      const body=document.createElement('div');body.className='chaika-party-body';
      const title=document.createElement('h3');title.textContent=e.title;body.appendChild(title);
      const meta=document.createElement('p');meta.textContent=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}).format(new Date(eventStartsAt(e)))+' (время устройства) · '+e.venue+(e.price?' · '+e.price+' ₽':'');body.appendChild(meta);
      if(e.description){const desc=document.createElement('p');desc.textContent=e.description;body.appendChild(desc);}
      const actions=document.createElement('div');actions.className='chaika-party-actions';const mapBtn=document.createElement('button');mapBtn.type='button';mapBtn.textContent='На карте';mapBtn.onclick=()=>{closePanel();switchView('mapView');setTimeout(()=>{map.setView([e.lat,e.lng],15);showEvent(e.id);},80);};actions.appendChild(mapBtn);
      const route=document.createElement('button');route.type='button';route.textContent='Маршрут';route.onclick=()=>window.chaikaOpenRoute(e);actions.appendChild(route);
      const link=validUrl(e.ticketUrl)||validUrl(e.sourceUrl);if(link){const b=document.createElement('button');b.type='button';b.className='primary';b.textContent=e.ticketUrl?'Купить билет':'Анонс';b.onclick=()=>openEventLink(link);actions.appendChild(b);}
      body.appendChild(actions);card.appendChild(body);list.appendChild(card);
    }
    panel.scrollTop=scrollBefore;
  }
  btn.onclick=()=>{window.chaikaClearLocationPreview?.();closeEventSheet();lastListKey=partyRows().map(e=>[e.id,e.imageData,e.title,e.time,e.ticketUrl].join('|')).join(';');renderParties();panel.scrollTop=0;panel.classList.remove('hidden');document.body.classList.add('chaika-parties-open');};
  panel.querySelector('.chaika-party-back').onclick=closePanel;
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.classList.contains('hidden'))closePanel();});
  const oldRender=renderMap;let lastListKey='';renderMap=function(){const result=oldRender();if(!panel.classList.contains('hidden')){const key=partyRows().map(e=>[e.id,e.imageData,e.title,e.time,e.ticketUrl].join('|')).join(';');if(key!==lastListKey){lastListKey=key;renderParties();}}return result;};
  const oldShow=showEvent;showEvent=function(id){oldShow(id);const e=state.events.find(x=>x.id===id);if(isParty(e)){els.sheet.querySelectorAll('[data-chat-event]').forEach(x=>x.remove());}};
  const oldDetail=openEventDetail;openEventDetail=function(id){oldDetail(id);const e=state.events.find(x=>x.id===id);if(isParty(e))els.detailBody.querySelectorAll('[data-chat-event]').forEach(x=>x.remove());};
  renderMap();
})();
