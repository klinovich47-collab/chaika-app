/* CHAIKA rev58 — location-driven nationwide discovery. */
(() => {
  const cityList = [
    ['Москва',55.7558,37.6176],['Санкт-Петербург',59.9343,30.3351],['Казань',55.7961,49.1064],['Екатеринбург',56.8389,60.6057],['Новосибирск',55.0302,82.9204],['Нижний Новгород',56.3269,44.0059],['Ростов-на-Дону',47.2357,39.7015],['Краснодар',45.0355,38.9753],['Сочи',43.5855,39.7231],['Самара',53.1959,50.1002],['Уфа',54.7388,55.9721],['Пермь',58.0105,56.2502],['Челябинск',55.1644,61.4368],['Омск',54.9893,73.3682],['Красноярск',56.0153,92.8932],['Иркутск',52.2864,104.2807],['Владивосток',43.1155,131.8855],['Хабаровск',48.4802,135.0719],['Калининград',54.7104,20.4522],['Воронеж',51.672,39.1843],['Волгоград',48.708,44.5133],['Саратов',51.5336,46.0343],['Тюмень',57.1522,65.5272],['Ярославль',57.6261,39.8845],['Мурманск',68.9707,33.0749],['Якутск',62.0355,129.6755],['Петропавловск-Камчатский',53.0452,158.6559]
  ];
  const norm = n => ((n+180)%360+360)%360-180;
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const selection = () => {const c=map.getCenter();return [c.lat,norm(c.lng)];};
  const deepRaw = new URLSearchParams(location.search).get('event') || String(startParam || '').match(/^event_([0-9a-f-]{36})(?:_|$)/i)?.[1] || '';
  const deepId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(deepRaw) ? deepRaw : '';
  let deepPending=Boolean(deepId),timer;
  const nearbyRadius = 50;
  window.chaikaIsLocalParty = e => map.getZoom()>=7 && kmBetween(selection(),[e.lat,e.lng])<=nearbyRadius;
  window.chaikaAreaRows = async q => {
    const center=selection(),zoom=map.getZoom();
    const jobs=[];
    if (zoom>=7) {
      const bounds=map.getBounds();
      const dLat=100/111, dLng=Math.min(90,100/(111*Math.max(.13,Math.cos(center[0]*Math.PI/180))));
      const south=Math.max(-85,Math.floor(Math.min(bounds.getSouth(),center[0]-dLat)*4)/4);
      const north=Math.min(85,Math.ceil(Math.max(bounds.getNorth(),center[0]+dLat)*4)/4);
      const half=Math.min(179,Math.max((bounds.getEast()-bounds.getWest())/2,dLng)+.25);
      const west=norm(Math.floor((center[1]-half)*4)/4),east=norm(Math.ceil((center[1]+half)*4)/4);
      const ranges=west<=east?[[west,east]]:[[west,180],[-180,east]];
      for(const [w,e] of ranges)jobs.push((async()=>{
        const data=[],pageSize=250;
        for(let offset=0;offset<1500;offset+=pageSize){
          const params=new URLSearchParams(q);params.append('lat','gte.'+south);params.append('lat','lte.'+north);params.append('lng','gte.'+w);params.append('lng','lte.'+e);params.set('order','starts_at.asc,id.asc');params.set('limit',String(pageSize));params.set('offset',String(offset));
          const rows=await chaikaRequest('events?'+params);data.push(...(rows||[]));if(!rows||rows.length<pageSize)break;
        }
        return data;
      })());
    }
    if(deepPending) {const params=new URLSearchParams(q);params.set('id','eq.'+deepId);jobs.push(chaikaRequest('events?'+params));}
    const rows=(await Promise.all(jobs)).flat();
    return [...new Map(rows.map(row=>[row.id,row])).values()];
  };
  function refresh(){clearTimeout(timer);timer=setTimeout(()=>chaikaLoadEvents(false),250);}
  window.chaikaRefreshArea=refresh;
  map.on('moveend',()=>{if(deepPending&&state.events.some(e=>e.id===deepId))deepPending=false;refresh();});
  const style=document.createElement('style');
  style.textContent='#chaikaCityButton{position:absolute;left:12px;top:12px;z-index:700;max-width:75%;border:1px solid #33343a;border-radius:13px;background:#141419;color:white;padding:9px 12px;font:750 12px system-ui;box-shadow:0 4px 14px #0005}#chaikaCityPicker{position:fixed;inset:0;z-index:2800;background:#0b0b0d;color:white;padding:calc(16px + env(safe-area-inset-top,0px)) 16px calc(20px + env(safe-area-inset-bottom,0px));box-sizing:border-box;overflow:auto}#chaikaCityPicker.hidden{display:none!important}.chaika-city-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}.chaika-city-grid button,#chaikaCityPicker>button{border-radius:12px;padding:12px 9px;background:#232329;color:white;border:1px solid #3a3a40;font:650 13px system-ui}#chaikaCityPicker p{color:#a1a1aa;font-size:13px}#chaikaCityPicker h2{font-size:23px;margin:14px 0 6px}#chaikaCityPicker .chaika-locate{background:#d8ff43;color:#111;border-color:#d8ff43;margin-right:8px}body.chaika-city-open #chaikaPivotCta,body.chaika-city-open #chaikaPartiesBtn{display:none!important}';
  document.head.appendChild(style);
  const btn=document.createElement('button');btn.id='chaikaCityButton';btn.type='button';btn.textContent='Выбрать город ▾';document.getElementById('mapView').appendChild(btn);
  const picker=document.createElement('section');picker.id='chaikaCityPicker';picker.className='hidden';picker.setAttribute('aria-label','Выбор города');picker.innerHTML='<button type="button" class="chaika-city-close">‹ На карту</button><h2>Твой город</h2><p>Разреши геолокацию или выбери город. Любое другое место можно найти, перемещая и приближая карту.</p><button type="button" class="chaika-locate">Моё местоположение</button><div class="chaika-city-grid"></div>';document.body.appendChild(picker);
  function close(){picker.classList.add('hidden');document.body.classList.remove('chaika-city-open');}
  window.chaikaChooseCity=()=>{if(!document.getElementById('mapView')?.classList.contains('active-view'))return;picker.classList.remove('hidden');document.body.classList.add('chaika-city-open');};
  btn.onclick=window.chaikaChooseCity;
  picker.querySelector('.chaika-city-close').onclick=close;
  picker.querySelector('.chaika-locate').onclick=()=>{close();window.chaikaLocate?.(true);};
  for(const [name,lat,lng] of cityList){const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=()=>{close();closeEventSheet();map.setView([lat,lng],12);refresh();};picker.querySelector('.chaika-city-grid').appendChild(b);}
  function label(){const c=selection();const nearest=cityList.map(city=>({name:city[0],km:kmBetween(c,[city[1],city[2]])})).sort((a,b)=>a.km-b.km)[0];btn.textContent=map.getZoom()<7?'Выбрать город ▾':nearest.km<35?nearest.name+' ▾':'Область карты ▾';}
  map.on('moveend',label);label();
  const oldFormat=formatDate;
  formatDate=function(e){
    if(e.type==='instant'&&eventStartsAt(e)<=Date.now())return 'Сейчас';
    return new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(eventStartsAt(e)));
  };
  state.events=[];renderMap();refresh();
})();
