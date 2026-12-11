/* CHAIKA rev41 — lock Telegram Mini App open and prevent pull-down collapse. */
(() => {
  const tg = window.Telegram?.WebApp;

  function lockTelegramWindow() {
    try { tg?.expand?.(); } catch (_) {}
    try { tg?.disableVerticalSwipes?.(); } catch (_) {}
  }

  lockTelegramWindow();
  requestAnimationFrame(lockTelegramWindow);
  setTimeout(lockTelegramWindow, 120);
  setTimeout(lockTelegramWindow, 700);

  const style = document.createElement('style');
  style.id = 'chaikaWebappLockRev41';
  style.textContent = `
    html,body{
      width:100%;height:100%;
      overflow:hidden!important;
      overscroll-behavior:none!important;
      -webkit-overflow-scrolling:auto!important;
    }
    body.chaika-user-map-pivot,
    body.chaika-user-map-pivot #app,
    body.chaika-user-map-pivot main,
    body.chaika-user-map-pivot #mapView{
      overflow:hidden!important;
      overscroll-behavior:none!important;
      touch-action:auto;
    }
    body.chaika-user-map-pivot #map,
    body.chaika-user-map-pivot .leaflet-container{
      touch-action:none!important;
      overscroll-behavior:none!important;
    }
    body.chaika-user-map-pivot .event-sheet,
    body.chaika-user-map-pivot .chaika-group-list,
    body.chaika-user-map-pivot #createView,
    body.chaika-user-map-pivot .event-detail-view,
    body.chaika-user-map-pivot .event-detail-body,
    #chaikaPartiesPanel,#chaikaCityPicker,#profileView,#feedView,#filterModal{
      touch-action:pan-y!important;
      overscroll-behavior:contain!important;
      -webkit-overflow-scrolling:touch!important;
    }
  `;
  document.head.appendChild(style);

  // Native swipe lock above is sufficient. Do not cancel document touchmove.
  try {
    tg?.onEvent?.('viewportChanged', lockTelegramWindow);
    tg?.onEvent?.('safeAreaChanged', lockTelegramWindow);
    tg?.onEvent?.('contentSafeAreaChanged', lockTelegramWindow);
  } catch (_) {}

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) lockTelegramWindow();
  });
})();
