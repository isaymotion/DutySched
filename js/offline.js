/* Offline copy panel (isaymotion shared module, Dec 2026). Drop-in: no app code needed.
   Shows, under the footer's "Back up your data" panel, whether this app is saved on this device for offline use,
   its size, whether an update is waiting, and Download / Remove buttons. Uses the app's own service-worker cache
   (name and file list come from offline-files.json, written by make_offline_list.py on every publish), so it never
   touches another app's caches on the shared isaymotion.github.io origin.
   Optional: window.OFFLINE_STRINGS = { key: text } overrides any string below (e.g. a Tagalog set). */
(function () {
  'use strict';
  /* Off inside a host app that handles offline itself (PsychStudy book pages load ps-bridge.js), or when an app sets window.OFFLINE_PANEL = false. */
  if (window.OFFLINE_PANEL === false || document.querySelector('script[src*="ps-bridge.js"]')) return;
  var EN = {
    title: 'Offline copy',
    text: 'Save the whole app on this device so it opens with no signal, on duty or on the road.',
    audio: 'Recorded audio isn’t included here: save it with the app’s own audio download.',
    checking: 'Checking…',
    saved: 'Saved on this device · {mb}',
    partly: 'Partly saved: {n} of {t} files · {mb} in all',
    none: 'Not saved on this device yet · {mb}',
    update: 'An update is ready to download · {mb}',
    unsupported: 'This browser can’t save apps for offline use. Try Safari on iPhone or Chrome on Android.',
    offlineNow: 'You’re offline. Showing what is saved on this device.',
    download: 'Download for offline',
    finish: 'Finish download',
    getUpdate: 'Download update',
    redownload: 'Download again',
    remove: 'Remove offline copy',
    progress: 'Downloading {n} of {t} files…',
    done: 'Done. The app now works with no signal.',
    failed: '{n} files could not be downloaded. Check your connection and try again.',
    removeAsk: 'Remove the offline copy of this app from this device? Your progress and saved data stay. Pages you open later are saved again as you use them.',
    removed: 'Offline copy removed. Your progress and saved data are still here.',
    kept: 'Protected: your browser won’t clear it when space runs low.',
    notKept: 'Your browser may clear it if the device runs low on space; open the app now and then to keep it.'
  };
  function t(k, v) {
    var o = window.OFFLINE_STRINGS || {};
    var s = typeof o[k] === 'string' && o[k] ? o[k] : EN[k];
    return s.replace(/\{(\w+)\}/g, function (m, x) { return v && v[x] != null ? String(v[x]) : m; });
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mb(b) { return b >= 1048576 ? (b / 1048576).toFixed(b >= 10485760 ? 0 : 1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
  var LIST_URL = 'offline-files.json';
  var ICON = '<svg class="backup__icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 8.5a4 4 0 0 1-.5 7.97" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 11v9m0 0l-3-3m3 3l3-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  var STYLE = '.offline{margin-top:14px}.offline__state{margin:10px 0 0;font-weight:600}' +
    '.offline__bar{height:6px;border-radius:3px;background:var(--tint,rgba(127,127,127,.2));margin:10px 0 0;overflow:hidden}' +
    '.offline__bar span{display:block;height:100%;width:0;border-radius:3px;background:var(--accent,#2a6);transition:width .2s}' +
    '.offline__bar[hidden],.offline [hidden]{display:none!important}' +
    '.offline__del{background:none;border:0;padding:0 2px;min-height:44px;color:inherit;font:inherit;font-weight:600;text-decoration:underline;text-underline-offset:3px;cursor:pointer}' +
    /* plain look for apps without the shared footer backup panel */
    '.offline--plain{box-sizing:border-box;max-width:640px;margin:16px auto;padding:14px 16px;border:1px solid rgba(127,127,127,.35);border-radius:14px;text-align:left;font-size:.95rem;line-height:1.45}' +
    '.offline--plain .backup__head{display:flex;gap:12px;align-items:flex-start}.offline--plain .backup__icon{width:24px;height:24px;flex-shrink:0;margin-top:2px}' +
    '.offline--plain .backup__title{margin:0;font-size:1.02rem;font-weight:700}.offline--plain .backup__text{margin:4px 0 0;opacity:.85}' +
    '.offline--plain .backup__actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:10px}' +
    '.offline--plain #off-get{min-height:44px;padding:0 18px;border-radius:22px;border:1px solid currentColor;background:transparent;color:inherit;font:inherit;font-weight:700;cursor:pointer}' +
    '.offline--plain .backup__meta{margin:8px 0 0;font-size:.85rem;opacity:.8}';

  /* Where the panel goes, first match wins: #offline-slot (an app can place it), right after the shared footer's
     #backup panel, inside .site-foot, before a footer.credit, else at the end of the first <footer>.
     Apps that draw their footer in JavaScript are handled by watching the page and mounting when one appears. */
  function mount() {
    if (document.getElementById('offline')) return null;
    var slot = document.getElementById('offline-slot'), backup = document.getElementById('backup');
    var foot = document.querySelector('.site-foot .wrap, .site-foot'), credit = document.querySelector('footer.credit'), any = document.querySelector('footer');
    if (!slot && !backup && !foot && !credit && !any) return null;
    var sec = document.createElement('section');
    sec.className = 'backup offline' + (backup ? '' : ' offline--plain'); sec.id = 'offline';
    sec.setAttribute('aria-labelledby', 'offline-title');
    sec.innerHTML = '<div class="backup__head">' + ICON + '<div><h2 class="backup__title" id="offline-title">' + esc(t('title')) + '</h2>' +
      '<p class="backup__text">' + esc(t('text')) + '</p><p class="backup__text" id="off-audio" hidden>' + esc(t('audio')) + '</p></div></div>' +
      '<p class="offline__state" id="off-state" role="status" aria-live="polite">' + esc(t('checking')) + '</p>' +
      '<div class="offline__bar" id="off-bar" hidden><span></span></div>' +
      '<div class="backup__actions"><button type="button" class="btn btn--solid backup__btn" id="off-get" hidden></button>' +
      '<button type="button" class="offline__del" id="off-del" hidden>' + esc(t('remove')) + '</button></div>' +
      '<p class="backup__meta" id="off-meta"></p>';
    if (slot) slot.appendChild(sec);
    else if (backup) backup.parentNode.insertBefore(sec, backup.nextSibling);
    else if (foot) foot.appendChild(sec);
    else if (credit) credit.parentNode.insertBefore(sec, credit);
    else any.appendChild(sec);
    if (!document.getElementById('offline-style')) {
      var st = document.createElement('style'); st.id = 'offline-style'; st.textContent = STYLE; document.head.appendChild(st);
    }
    el('off-get').addEventListener('click', download);
    el('off-del').addEventListener('click', remove);
    return sec;
  }

  var list = null, busy = false;
  function el(id) { return document.getElementById(id); }
  function show(state, btnKey, canDel) {
    el('off-state').textContent = state;
    var g = el('off-get');
    g.hidden = !btnKey; if (btnKey) g.textContent = t(btnKey);
    g.disabled = !navigator.onLine;
    el('off-del').hidden = !canDel;
  }
  function persistLine() {
    if (!(navigator.storage && navigator.storage.persisted)) { el('off-meta').textContent = ''; return; }
    navigator.storage.persisted().then(function (p) { el('off-meta').textContent = t(p ? 'kept' : 'notKept'); }).catch(function () {});
  }
  function getList() {
    return fetch(LIST_URL, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .catch(function () { return caches.match(LIST_URL).then(function (r) { return r ? r.json() : null; }); });
  }
  function count(cacheName) {
    return caches.has(cacheName).then(function (has) {
      if (!has) return 0;
      return caches.open(cacheName).then(function (c) {
        return Promise.all(list.files.map(function (f) { return c.match(f[0]).then(function (r) { return r ? 1 : 0; }); }))
          .then(function (a) { return a.reduce(function (x, y) { return x + y; }, 0); });
      });
    });
  }
  function refresh() {
    if (busy || !el('offline')) return;
    if (!('caches' in window) || !window.fetch) { show(t('unsupported'), null, false); return; }
    getList().then(function (l) {
      if (!l || !l.files || !l.cache) { el('offline').hidden = true; return; }
      list = l;
      var total = l.files.length, size = mb(l.bytes);
      return Promise.all([count(l.cache), caches.keys()]).then(function (r) {
        var keep = l.keep || [];
        var n = r[0], older = r[1].some(function (k) { return k.indexOf(l.prefix) === 0 && k !== l.cache && keep.indexOf(k) < 0; });
        el('off-audio').hidden = !l.audioSeparate;
        var line;
        if (n >= total) { line = t('saved', { mb: size }); show(line, null, true); }
        else if (n > 0) { line = t('partly', { n: n, t: total, mb: size }); show(line, 'finish', true); }
        else if (older) { line = t('update', { mb: size }); show(line, 'getUpdate', true); }
        else { line = t('none', { mb: size }); show(line, 'download', false); }
        if (!navigator.onLine) el('off-state').textContent = line + ' — ' + t('offlineNow');
        persistLine();
      });
    }).catch(function () { show(t('unsupported'), null, false); });
  }
  function download() {
    if (busy || !list) return;
    busy = true;
    var bar = el('off-bar'), fill = bar.firstChild, files = list.files, done = 0, bad = 0;
    bar.hidden = false; el('off-get').disabled = true; el('off-del').hidden = true;
    caches.open(list.cache).then(function (c) {
      var i = 0;
      function next() {
        if (i >= files.length) return Promise.resolve();
        var u = files[i++][0];
        return fetch(u, { cache: 'reload' }).then(function (r) {
          if (!r.ok) console.warn('offline: could not save', u, r.status);
          if (!r.ok) throw new Error(r.status);
          return c.put(u, r);
        }).catch(function (err) { bad++; console.warn('offline: could not save', u, err && err.message); }).then(function () {
          done++;
          fill.style.width = Math.round(done / files.length * 100) + '%';
          if (el('off-state')) el('off-state').textContent = t('progress', { n: done, t: files.length });
          return next();
        });
      }
      return Promise.all([next(), next(), next()]);   // three at a time
    }).then(function () {
      if (navigator.storage && navigator.storage.persist) return navigator.storage.persist().catch(function () {});
    }).then(function () {
      busy = false; if (el('off-bar')) { bar.hidden = true; fill.style.width = '0'; }
      refresh();
      setTimeout(function () { if (!el('off-state')) return; if (!bad) el('off-state').textContent = t('done'); else el('off-state').textContent = t('failed', { n: bad }); }, 120);
    });
  }
  function remove() {
    if (busy || !list || !window.confirm(t('removeAsk'))) return;
    caches.keys().then(function (keys) {
      var keep = list.keep || [];   // never the app's own recorded-audio cache
      return Promise.all(keys.filter(function (k) { return k.indexOf(list.prefix) === 0 && keep.indexOf(k) < 0; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { refresh(); setTimeout(function () { if (el('off-state')) el('off-state').textContent = t('removed'); }, 120); });
  }

  function ensure() { if (mount()) refresh(); }
  function start() {
    ensure();
    window.addEventListener('online', refresh);
    window.addEventListener('offline', refresh);
    var pending = false;   // footers drawn later by the app (or redrawn on each screen)
    new MutationObserver(function () {
      if (pending || document.getElementById('offline')) return;
      pending = true; setTimeout(function () { pending = false; ensure(); }, 60);
    }).observe(document.body, { childList: true, subtree: true });
    window.OfflinePanel = { refresh: refresh, open: function () { var s = el('offline'); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); } };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
