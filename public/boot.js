/* Starts the store. Written in old JavaScript on purpose: if the browser is too old for the store,
   it still shows a message with the WhatsApp number instead of an empty page. */
(function () {
  function old() { if (!window.zmaneReady) document.documentElement.className += ' old'; }
  window.addEventListener('error', function (e) { if (!e.target || e.target === window) old(); });
  function start(shop) { window.zmaneLive = shop; import('./app.js').catch(old); }
  try {
    fetch('/api/shop').then(function (r) { return r.ok && /json/.test(r.headers.get('content-type')) ? r.json() : null; }).then(start, function () { start(null); });
  } catch (e) { old(); }
})();
