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
