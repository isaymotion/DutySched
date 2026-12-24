/* How to Use: guided tour + guide page (isaymotion shared module, v1.0, Dec 2026). Same file in every app: never fork it.
   App-specific words and steps live in data/howto.js (window.HOWTO). Load order: right after data/app-meta.js and before any other
   app script, because a first visit is recognised by the app having stored nothing yet.

   What it gives an app
   - HowTo.page(topicId)  HTML for the "How to Use" page (the app's router calls it for #/how-to-use and #/how-to-use/<topic>)
   - HowTo.start(topicId) runs that topic's tour; HowTo.start() runs the quick tour (steps marked quick:true)
   - HowTo.searchEntries() [{title, text, href}] for the app's own search
   - a small "New here?" card, once, for people who have never used the app on this device (never for existing users)

   Safety rules built in
   - During a "look" step the highlighted button cannot be pressed, and everything outside it is always covered,
     so a tour cannot save, send, export or delete anything.
   - Only steps marked try:true let one real button be pressed. scripts/check_howto.py refuses try steps on
     save / send / import / export / delete buttons and reports every stored value a tour changes. */
(function () {
  'use strict';
  var H = window.HOWTO;
  if (!H || !H.topics) return;
  /* Book pages inside a host app (PsychStudy) leave the tutorial to the host. */
  function embedded() { return !!document.querySelector('script[src*="ps-bridge.js"]'); }
  var ROUTE = '#/how-to-use';
  var EN = {
    title: 'How to Use', intro: 'Take the short tour, or open a topic and tap Show me to see it on the real screen.',
    quick: 'Start the quick tour', quickMeta: '{n} short steps. You can stop at any time.',
    show: 'Show me', next: 'Next', back: 'Back', done: 'Done', skip: 'Skip this step', end: 'End tour',
    count: 'Step {i} of {n}', tryit: 'Try it',
    offerTitle: 'New here?', offerText: 'Take a short tour of {app}.', offerGo: 'Start tour', offerNo: 'Not now',
    offerLater: 'You can find it later in the menu, under How to Use.',
    missing: 'This part of the screen is not showing right now, so read on or tap Next.',
    finTitle: 'That’s the tour', finText: 'To see it again, or to look up one feature, open the menu (☰) and tap How to Use.', finTopic: 'That’s how it works. You can go back to the guide for the other topics.', finGuide: 'Open the guide'
  };
  function t(k, v) {
    var o = window.HOWTO_STRINGS || {}, s = typeof o[k] === 'string' && o[k] ? o[k] : EN[k];
    return s.replace(/\{(\w+)\}/g, function (m, x) { return v && v[x] != null ? String(v[x]) : m; });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* Text in howto.js is plain text; **bold** is the only markup. */
  function rich(s) { return esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>'); }
  var APP = H.app || (window.APP_META && window.APP_META.name) || document.title;

  /* ---------- Saved state: one key under the app's own prefix ---------- */
  var KEY = (H.prefix || '') + 'howto';
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage unavailable */ } }
  /* Runs before the app writes anything: any other key under the prefix means this person already uses the app. */
  var state = load();
  if (!state) {
    var used = false;
    try { for (var k = 0; k < localStorage.length; k++) { var kk = localStorage.key(k); if (H.prefix && kk.indexOf(H.prefix) === 0) used = true; } } catch (e) { used = true; }
    state = { offer: used ? 'existing' : 'new' };
    save(state);
  }

  /* ---------- Topics every app shares (an app lists the ids it wants in HOWTO.shared; its own topics may replace one by id) ---------- */
  var MENU = '#menu-btn', DRAWER = ['#sidenav', '#rail'], DISPLAY = ['#textSizePanel'];
  var DISPLAY_SEG = ['#textSizePanel .seg', '#textSizePanel'];
  var SEARCH = ['#search-btn', '.topbar .search', '.topbar .searchwrap'];
  var HOWTO_LINK = ['#sidenav a[href="#/how-to-use"]', '#rail a[href="#/how-to-use"]'];
  var SHARED = {
    around: {
      title: 'Find your way around', summary: 'Menu, search, back and forward',
      body: [
        'Tap **☰** at the top left to open the menu. Every part of the app is listed there. On a laptop or a tablet held sideways, the menu may already be open at the left.',
        'The **search** button looks through the whole app. On a keyboard, press **/** to search.',
        'The **arrows** beside the menu button go back and forward, like in a browser.'
      ],
      tour: [
        { quick: true, home: true, target: [MENU, { sel: DRAWER, title: 'Your menu', text: 'Every part of the app is listed here. The button at the top left hides it when you want more room.', look: true }, { sel: '#collapse-btn', title: 'Your menu', text: 'This button brings the menu back.', look: true }],
          title: 'Open the menu', text: 'Everything in the app is in this menu.', act: 'Tap ☰ to open it.', try: true },
        { quick: true, panel: 'menu', target: HOWTO_LINK, title: 'This guide lives here', text: 'Open How to Use whenever you want this tour again, or just one part of it.' },
        { quick: true, home: true, target: SEARCH, title: 'Search everything', text: 'Not sure where something is? Search looks through the whole app.' },
        { home: true, target: ['.histnav', '.navbtns'], title: 'Back and forward', text: 'These arrows return you to the page you were on, at the same spot.' }
      ]
    },
    display: {
      title: 'Text size, dark mode and colours', summary: 'Make it comfortable to read',
      body: ['Tap **Aa** at the top right. You can make the text bigger or smaller, choose **Light**, **Dark** or **Match device**, and pick a colour theme.', 'Your choice is remembered on this device.'],
      tour: [
        { quick: true, home: true, target: '#textSizeBtn', title: 'Make it easy to read', text: 'Text size, dark mode and colours are all here.', act: 'Tap Aa.', try: true },
        { quick: true, panel: 'display', target: DISPLAY_SEG, title: 'Pick your text size', text: 'The page changes right away, so choose what feels comfortable. You can change it any time.', act: 'Tap a size, or tap Next to keep this one.', try: true, on: 'change' }
      ]
    },
    backup: {
      title: 'Back up and move to a new phone', summary: 'Your data stays on this device',
      body: [
        'What you do in this app is saved **only in this browser, on this device**. It does not move to your other devices by itself, and clearing your browser data or deleting the app icon can erase it.',
        { steps: ['Scroll to the bottom of any page.', 'Tap **Export backup** and keep the file somewhere safe.', 'On the new phone, open the app, tap **Import backup** and choose that file.'] },
        { note: 'Importing replaces what is on that device. If you change your mind, use **Undo last import**.' }
      ],
      tour: [
        { quick: true, home: true, target: '#bk-export', title: 'Keep a backup', text: 'Your data is saved only on this device. Export a backup now and then, and always before you change phones or delete the app icon.' },
        { home: true, target: '#bk-import-label', title: 'Restore it', text: 'On the new device, tap Import backup and choose the file you exported.' }
      ]
    },
    offline: {
      title: 'Use it with no signal', summary: 'Save the whole app on this device',
      body: ['At the bottom of any page, find **Offline copy** and tap **Download for offline**. After that the app opens even with no signal.', 'When the panel says an update is ready, connect to the internet and tap **Download update**.'],
      tour: [{ home: true, target: '#offline', title: 'Offline copy', text: 'This panel shows whether the app is saved on this device. Download it while you have Wi-Fi.' }]
    },
    install: {
      title: 'Install it on your phone or laptop', summary: 'Open it like any other app',
      body: [
        { h: 'iPhone and iPad' }, { steps: ['Open the app’s link in **Safari**.', 'Tap the **Share** button (the square with an arrow).', 'Scroll down and tap **Add to Home Screen**, then **Add**.'] },
        { h: 'Android' }, { steps: ['Open the link in **Chrome**.', 'Tap **⋮** at the top right.', 'Tap **Install app** or **Add to Home screen**.'] },
        { h: 'Laptop (Chrome or Edge)' }, { steps: ['Open the link.', 'Click the install icon at the right end of the address bar, then **Install**.'] },
        { note: 'On iPhone and iPad, the Home Screen app and Safari keep separate data. Install first, then always open it from the icon. If you already have data in Safari, export a backup there and import it in the installed app.' }
      ]
    },
    updates: {
      title: 'Updates and problems', summary: 'Get the latest version or report an error',
      body: ['The app updates itself when you open it with internet. If something looks old or odd, close it fully and open it again, twice if needed.', '**What’s new** in the menu lists every change.', 'Found a mistake? Email **isaymotion@gmail.com** with a screenshot and a short description. Leave out anything that identifies a patient.']
    }
  };

  var TOPICS = H.topics.slice();
  (H.shared || ['around', 'display', 'backup', 'offline', 'install', 'updates']).forEach(function (id) {
    if (!SHARED[id] || TOPICS.some(function (x) { return x.id === id; })) return;
    var c = {}; for (var p in SHARED[id]) c[p] = SHARED[id][p];
    c.id = id; c.shared = true; TOPICS.push(c);
  });
  function topic(id) { return TOPICS.filter(function (x) { return x.id === id; })[0]; }
  /* Quick tour: HOWTO.quick lists topic ids in order; only their quick:true steps are used. */
  function quickSteps() {
    var ids = H.quick || TOPICS.map(function (x) { return x.id; }), out = [];
    ids.forEach(function (id) { var tp = topic(id); if (tp) (tp.tour || []).forEach(function (s) { if (s.quick) out.push(s); }); });
    return out;
  }

  /* ---------- Guide page ---------- */
  function bodyHTML(b) {
    return (b || []).map(function (x) {
      if (typeof x === 'string') return '<p>' + rich(x) + '</p>';
      if (x.h) return '<h3>' + rich(x.h) + '</h3>';
      if (x.steps) return '<ol>' + x.steps.map(function (s) { return '<li>' + rich(s) + '</li>'; }).join('') + '</ol>';
      if (x.list) return '<ul>' + x.list.map(function (s) { return '<li>' + rich(s) + '</li>'; }).join('') + '</ul>';
      if (x.note) return '<p class="hw-note">' + rich(x.note) + '</p>';
      return '';
    }).join('');
  }
  function bodyText(b) {
    return (b || []).map(function (x) { return typeof x === 'string' ? x : [x.h, x.note].concat(x.steps || [], x.list || []).filter(Boolean).join(' '); }).join(' ').replace(/\*\*/g, '');
  }
  function row(tp, openId) {
    return '<details class="hw-topic" id="hw-' + esc(tp.id) + '"' + (tp.id === openId ? ' open' : '') + '><summary><span><span class="hw-topic__t">' + esc(tp.title) + '</span>' +
      (tp.summary ? '<span class="hw-topic__s">' + esc(tp.summary) + '</span>' : '') + '</span></summary><div class="hw-topic__b">' + bodyHTML(tp.body) +
      ((tp.tour || []).length ? '<p><button type="button" class="hw-btn" data-howto-start="' + esc(tp.id) + '">' + esc(t('show')) + '<span class="hw-sr">: ' + esc(tp.title) + '</span></button></p>' : '') + '</div></details>';
  }
  function page(openId) {
    var own = TOPICS.filter(function (x) { return !x.shared; }), sh = TOPICS.filter(function (x) { return x.shared; });
    return '<div class="wrap page hw-page"><header class="page__head"><h1>' + esc(t('title')) + '</h1><p>' + esc(H.intro || t('intro')) + '</p></header>' +
      '<div class="hw-start"><button type="button" class="hw-btn hw-btn--main" data-howto-start="">' + esc(t('quick')) + '</button><p>' + esc(t('quickMeta', { n: quickSteps().length })) + '</p></div>' +
      '<h2>' + esc(H.ownHeading || 'What you can do in ' + APP) + '</h2>' + own.map(function (x) { return row(x, openId); }).join('') +
      '<h2>' + esc(H.sharedHeading || 'The basics') + '</h2>' + sh.map(function (x) { return row(x, openId); }).join('') + '</div>';
  }
  function searchEntries() {
    return [{ title: t('title'), text: 'tutorial tour guide help instructions ' + (H.intro || t('intro')), href: ROUTE }].concat(TOPICS.map(function (x) {
      return { title: t('title') + ': ' + x.title, text: (x.summary || '') + ' ' + bodyText(x.body), href: ROUTE + '/' + x.id };
    }));
  }
  function showTopic() {   // a link straight to one topic scrolls to it
    var m = /^#\/how-to-use\/([\w-]+)/.exec(location.hash); if (!m) return;
    setTimeout(function () { var d = document.getElementById('hw-' + m[1]); if (d) { d.open = true; window.scrollTo(0, d.getBoundingClientRect().top + window.scrollY - topbarH() - 12); } }, 90);
  }
  function topbarH() { var b = document.querySelector('.topbar'); return b ? Math.max(0, b.getBoundingClientRect().bottom) : 0; }

  /* ---------- Styles: built on the apps' shared colour tokens, with fallbacks ---------- */
  var CSS = '.hw-page h2{margin:28px 0 10px}' +
    '.hw-start{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;margin:18px 0 0}.hw-start p{margin:0;color:var(--ink-2,#444)}' +
    '.hw-btn{box-sizing:border-box;min-height:44px;padding:0 18px;border-radius:22px;border:1.5px solid var(--ink-3,#777);background:transparent;color:var(--ink,#111);font:inherit;font-weight:700;cursor:pointer}' +
    '.hw-btn--main{background:var(--accent,#1c606e);border-color:var(--accent,#1c606e);color:var(--accent-ink,#fff)}' +
    '.hw-btn:focus-visible,.hw-link:focus-visible,.hw-x:focus-visible,.hw-topic summary:focus-visible{outline:3px solid var(--focus,#2b6cb0);outline-offset:2px}' +
    '.hw-topic{background:var(--surface,#fff);border:1px solid var(--rule,#ddd);border-radius:14px;margin:0 0 10px}' +
    '.hw-topic summary{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:56px;box-sizing:border-box;padding:10px 16px;cursor:pointer;list-style:none;border-radius:14px}' +
    '.hw-topic summary::-webkit-details-marker{display:none}' +
    '.hw-topic summary::after{content:"";flex:none;width:9px;height:9px;border-right:2px solid var(--ink-3,#777);border-bottom:2px solid var(--ink-3,#777);transform:rotate(45deg);margin:-4px 4px 0 0}.hw-topic[open] summary::after{transform:rotate(-135deg);margin-top:4px}' +
    '.hw-topic__t{display:block;font-weight:700;color:var(--ink,#111)}.hw-topic__s{display:block;font-size:.9rem;color:var(--ink-2,#444)}' +
    '.hw-topic__b{padding:0 16px 14px;line-height:1.55;max-width:66ch}.hw-topic__b p{margin:0 0 10px}.hw-topic__b h3{margin:14px 0 4px;font-size:1rem}.hw-topic__b ol,.hw-topic__b ul{margin:0 0 12px;padding-left:22px}.hw-topic__b ol{list-style:decimal}.hw-topic__b ul{list-style:disc}.hw-topic__b li{margin:4px 0}' +
    '.hw-note{background:var(--tint,#eef);padding:10px 12px;border-radius:10px}' +
    '.hw-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}' +
    '.hw-layer{position:fixed;inset:0;z-index:9000;pointer-events:none;font-family:Figtree,system-ui,sans-serif}' +
    '.hw-dim{position:fixed;pointer-events:auto;touch-action:none}' +
    '.hw-shield{position:fixed;pointer-events:auto;touch-action:none}' +
    '.hw-ring{position:fixed;box-sizing:border-box;border:3px solid #fff;border-radius:14px;box-shadow:0 0 0 3px var(--accent,#1c606e),0 0 0 9999px rgba(8,18,22,.66);pointer-events:none}' +
    '.hw-cap{position:fixed;box-sizing:border-box;width:min(380px,calc(100vw - 24px));max-height:70vh;overflow:auto;background:var(--surface,#fff);color:var(--ink,#111);border:1px solid var(--rule,#ddd);border-radius:16px;padding:14px 16px;pointer-events:auto;box-shadow:0 10px 34px rgba(0,0,0,.35);outline:none;line-height:1.45;font-size:1rem}' +
    '.hw-cap__top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:-8px -8px 0 0;color:var(--ink-2,#444);font-size:.85rem}' +
    '.hw-x{min-height:44px;padding:0 10px;border:0;background:none;color:var(--ink-2,#444);font:inherit;font-size:.9rem;font-weight:600;text-decoration:underline;text-underline-offset:3px;cursor:pointer}' +
    '.hw-cap h2{margin:0 0 4px;font-size:1.12rem;line-height:1.25;font-family:inherit;font-weight:700;color:inherit}.hw-cap p{margin:0 0 8px;color:inherit}' +
    '.hw-cap .hw-act{display:block;margin:0 0 10px;padding:8px 12px;border-radius:10px;background:var(--tint,#eef);font-weight:700}' +
    '.hw-row{display:flex;gap:10px;align-items:center;justify-content:flex-end;flex-wrap:wrap;margin-top:4px}.hw-row .hw-btn{min-width:88px}.hw-row .hw-back{margin-right:auto}' +
    '.hw-offer{position:fixed;z-index:60;left:12px;right:12px;bottom:12px;max-width:420px;margin:0 auto;box-sizing:border-box;background:var(--surface,#fff);color:var(--ink,#111);border:1px solid var(--rule,#ddd);border-radius:16px;padding:14px 16px;box-shadow:0 10px 34px rgba(0,0,0,.25);line-height:1.45}' +
    '.hw-offer h2{margin:0 0 2px;font-size:1.1rem;font-family:inherit}.hw-offer p{margin:0 0 6px}.hw-offer .hw-small{font-size:.88rem;color:var(--ink-2,#444)}' +
    '@media(min-width:1000px){.hw-offer{left:auto;right:24px;width:380px}}' +
    '@media print{.hw-layer,.hw-offer,.hw-start,[data-howto-start]{display:none!important}}';
  function addCSS() { if (document.getElementById('hw-style')) return; var s = document.createElement('style'); s.id = 'hw-style'; s.textContent = CSS; document.head.appendChild(s); }
  addCSS();

  /* ---------- Tour engine ---------- */
  var run = null;   // {steps, i, quick, from, els, target, raf, dir}
  function visible(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false;
    if (r.right <= 2 || r.left >= window.innerWidth - 2) return false;   // a closed drawer sits off the side
    var cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') return false;
    var root = isFixed(el), q = root && root.getBoundingClientRect();
    if (q && (q.bottom <= 2 || q.top >= window.innerHeight - 2)) return false;   // a hidden bar or closed sheet; an item further down an open menu still counts
    return !el.closest('[hidden]');
  }
  /* the fixed or sticky ancestor (top bar, tab bar, menu, sheet), or null for ordinary page content */
  function isFixed(el) { for (; el && el !== document.body; el = el.parentElement) { var p = getComputedStyle(el).position; if (p === 'fixed' || p === 'sticky') return el; } return null; }
  function first(sel) {
    var list = [].concat(sel);
    for (var i = 0; i < list.length; i++) { var els = document.querySelectorAll(list[i]); for (var j = 0; j < els.length; j++) if (visible(els[j])) return els[j]; }
    return null;
  }
  /* target: a selector, or a list of selectors and {sel, title, text, act, look} variants. First visible one wins. */
  function resolve(step) {
    var list = [].concat(step.target || []);
    for (var i = 0; i < list.length; i++) {
      var v = list[i], obj = typeof v === 'object', el = first(obj ? v.sel : v);
      if (el) return { el: el, title: obj && v.title || step.title, text: obj && v.text || step.text, act: obj && v.look ? '' : (obj && v.act || step.act), try: step.try && !(obj && v.look) };
    }
    return null;
  }
  /* Open or close the shared panels so a step always finds the screen it describes, also after Back or Skip. */
  var B = document.body;
  function click(sel) { var el = first(sel); if (el) el.click(); return !!el; }
  function panels(want) {
    var root = document.documentElement;
    if (root.classList.contains('focus-mode')) click('#focus-exit');
    if (B.classList.contains('search-open')) click('#search-cancel');
    var dp = document.getElementById('textSizePanel'), dOpen = dp && !dp.hidden;
    if (want !== 'display' && dOpen) { if (!click('#textSizePanel [data-close-panel]')) click('#textSizeBtn'); }
    if (want !== 'menu' && B.classList.contains('drawer-open')) click(['#nav-close', '#navClose']);
    if (want === 'display' && !dOpen) click('#textSizeBtn');
    if (want === 'menu' && !B.classList.contains('drawer-open') && !first(DRAWER)) { if (!click(MENU)) click('#collapse-btn'); }
  }

  function build() {
    var L = document.createElement('div'); L.className = 'hw-layer'; L.lang = 'en';
    L.innerHTML = '<div class="hw-dim"></div><div class="hw-dim"></div><div class="hw-dim"></div><div class="hw-dim"></div><div class="hw-shield"></div><div class="hw-ring"></div>' +
      '<div class="hw-cap" role="dialog" aria-labelledby="hw-cap-t" aria-describedby="hw-cap-d" tabindex="-1"></div>';
    /* Apps close their panels on any click outside them. Clicks on the tour must not count as one. */
    ['click', 'pointerdown', 'mousedown', 'touchstart'].forEach(function (ev) { L.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true }); });
    L.addEventListener('click', onCap);
    B.appendChild(L);
    var d = L.querySelectorAll('.hw-dim');
    return { layer: L, dims: d, shield: L.querySelector('.hw-shield'), ring: L.querySelector('.hw-ring'), cap: L.querySelector('.hw-cap') };
  }
  function onCap(e) {
    var b = e.target.closest('[data-hw]'); if (!b || !run) return;
    var a = b.getAttribute('data-hw');
    if (a === 'next') go(run.i + 1, 1); else if (a === 'back') go(run.i - 1, -1); else if (a === 'guide') finish(ROUTE); else finish();
  }
  function start(id) {
    if (run || embedded()) return;
    var tp = id ? topic(id) : null, steps = tp ? tp.tour || [] : quickSteps();
    if (!steps.length) return;
    dropOffer(); addCSS();
    var keep = {}; (H.restore || []).forEach(function (k) { try { keep[k] = localStorage.getItem(H.prefix + k); } catch (e) { /* ignore */ } });
    var held = typeof H.before === 'function' ? H.before() : null;   // e.g. progress kept in memory; handed back to HOWTO.after
    run = { held: held, steps: steps, i: -1, quick: !tp, topic: id || '', from: tp ? ROUTE + '/' + id : (location.hash || '#/'), els: build(), keep: keep, token: 0, back: document.activeElement };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('click', onTry, true); window.addEventListener('change', onTry, true);
    loop(); go(0, 1);
  }
  function go(i, dir) {
    if (!run) return;
    if (i < 0) return;
    if (i >= run.steps.length) return last();
    run.i = i; run.dir = dir; run.now = null; run.fin = false;
    var step = run.steps[i], token = ++run.token, want = step.at || (step.home ? '#/' : '');
    var cur = location.hash || '#/', moved = !!want && cur !== want && !(want === '#/' && cur === '#');
    if (moved) { panels(''); location.hash = want; }
    var began = Date.now(), opened = false;
    (function wait() {
      if (!run || token !== run.token) return;
      if (moved && Date.now() - began < 120) return setTimeout(wait, 40);
      if (!opened) { panels(step.panel || ''); opened = true; return setTimeout(wait, step.panel ? 90 : 30); }
      var hit = resolve(step);
      if (hit) { reveal(hit.el, step); return settle(hit, token, step); }
      if (Date.now() - began < (step.wait || 2500)) return setTimeout(wait, 80);
      if (step.optional) return go(i + dir, dir) ;
      if (window.console) console.warn('[howto] target not found:', JSON.stringify(step.target), 'at', location.hash);
      run.now = { el: null, title: step.title, text: step.text, act: '', missing: true, try: false }; paintCap();
    })();
  }
  function reveal(el, step) {
    if (isFixed(el)) { if (el.closest('.tabbar,.topbar')) window.scrollTo(0, 0); else for (var sp = el.parentElement; sp && sp !== document.body; sp = sp.parentElement) {   // scroll the menu itself, never the page behind it
      if (sp.scrollHeight > sp.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(sp).overflowY)) { var a = el.getBoundingClientRect(), b = sp.getBoundingClientRect(), vh = Math.min(b.bottom, window.innerHeight); if (a.top < b.top + 60 || a.bottom > vh - 20) sp.scrollTop += a.top - (b.top + vh) / 2; break; }
    } return; }
    var r = el.getBoundingClientRect(), top = topbarH() + 14, room = window.innerHeight * 0.42;
    var y = window.scrollY + r.top - top - (r.height < room ? Math.min(60, (window.innerHeight - r.height) * 0.15) : 0);
    window.scrollTo(0, Math.max(0, y));
  }
  /* wait until the target stops moving (drawer slide, smooth scroll), then show the caption */
  function settle(hit, token, step) {
    var prev = '', same = 0, n = 0;
    (function tick() {
      if (!run || token !== run.token) return;
      if (!hit.el.isConnected || !visible(hit.el)) { var again = resolve(step); if (again) hit = again; }
      var r = hit.el.getBoundingClientRect(), k = [r.left, r.top, r.width, r.height].map(Math.round).join();
      same = k === prev ? same + 1 : 0; prev = k;
      if (same < 2 && n++ < 25) return setTimeout(tick, 40);
      run.now = hit; paintCap();
    })();
  }
  function paintCap() {
    var n = run.now, i = run.i, total = run.steps.length, c = run.els.cap;
    c.innerHTML = '<div class="hw-cap__top"><span>' + esc(t('count', { i: i + 1, n: total })) + '</span><button type="button" class="hw-x" data-hw="end">' + esc(t('end')) + '</button></div>' +
      '<h2 id="hw-cap-t">' + esc(n.title) + '</h2><div id="hw-cap-d"><p>' + rich(n.text) + '</p>' + (n.missing ? '<p>' + esc(t('missing')) + '</p>' : '') + (n.act ? '<p class="hw-act">' + esc(n.act) + '</p>' : '') + '</div>' +
      '<div class="hw-row">' + (i ? '<button type="button" class="hw-btn hw-back" data-hw="back">' + esc(t('back')) + '</button>' : '') +
      '<button type="button" class="hw-btn hw-btn--main" data-hw="next">' + esc(t('next')) + '</button></div>';
    place(true); focusCap();
  }
  function focusCap() { var tk = run.token; run.els.cap.focus({ preventScroll: true }); setTimeout(function () { if (run && tk === run.token) run.els.cap.focus({ preventScroll: true }); }, 140); }
  function last() {
    panels(''); run.token++; run.i = run.steps.length; run.fin = true; run.now = { el: null };
    var c = run.els.cap, q = run.quick;
    c.innerHTML = '<h2 id="hw-cap-t" style="margin-top:6px">' + esc(q ? t('finTitle') : topic(run.topic).title) + '</h2><div id="hw-cap-d"><p>' + esc(q ? t('finText') : t('finTopic')) + '</p></div>' +
      '<div class="hw-row">' + (q ? '<button type="button" class="hw-btn hw-back" data-hw="guide">' + esc(t('finGuide')) + '</button>' : '<button type="button" class="hw-btn hw-back" data-hw="back">' + esc(t('back')) + '</button>') +
      '<button type="button" class="hw-btn hw-btn--main" data-hw="end">' + esc(t('done')) + '</button></div>';
    run.seen = ''; place(true); focusCap();
  }
  function finish(to) {
    if (!run) return;
    var r = run; run = null;
    cancelAnimationFrame(r.raf);
    window.removeEventListener('keydown', onKey, true); window.removeEventListener('click', onTry, true); window.removeEventListener('change', onTry, true);
    r.els.layer.remove(); panels('');
    Object.keys(r.keep).forEach(function (k) { try { if (r.keep[k] == null) localStorage.removeItem(H.prefix + k); else localStorage.setItem(H.prefix + k, r.keep[k]); } catch (e) { /* ignore */ } });
    if (typeof H.after === 'function') H.after(r.held);
    state.offer = 'done'; save(state);
    var dest = to || (r.quick ? r.from : ROUTE + '/' + r.topic);
    if ((location.hash || '#/') !== dest) location.hash = dest; else { showTopic(); if (dest === '#/') window.scrollTo(0, 0); }
    if (r.back && r.back.isConnected && r.back.focus) try { r.back.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }
  /* try steps: the app handles the real press first, then the tour moves on */
  function onTry(e) {
    if (!run || !run.now || !run.now.try || !run.now.el || !run.now.el.contains(e.target)) return;
    var step = run.steps[run.i]; var on = step.on || 'click';
    /* tapping the choice that is already on fires no change event, and some apps use buttons: both count as done */
    if (e.type !== on && !(on === 'change' && e.type === 'click' && (e.target.tagName === 'INPUT' || e.target.closest('button')))) return;
    var tk = run.token; run.now.try = false;
    setTimeout(function () { if (run && tk === run.token) go(run.i + 1, 1); }, step.pause || (step.on === 'change' ? 700 : 220));
  }
  function onKey(e) {
    if (!run) return;
    var cap = run.els.cap, inCap = cap.contains(e.target), n = run.now, inTry = n && n.try && n.el && n.el.contains(e.target);
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return finish(); }
    if (e.key === 'Tab') {
      e.preventDefault(); e.stopImmediatePropagation();
      var f = [].slice.call(cap.querySelectorAll('button'));
      if (n && n.try && n.el) f = [].slice.call(n.el.matches('a,button,input,select') ? [n.el] : n.el.querySelectorAll('a[href],button:not([disabled]),input,select')).concat(f);
      var at = f.indexOf(document.activeElement); at = e.shiftKey ? (at <= 0 ? f.length - 1 : at - 1) : (at + 1) % f.length;
      return f[at].focus({ preventScroll: true });
    }
    if (inTry) return;
    if (!e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); if (!run.fin || e.key === 'ArrowLeft') go(run.i + (e.key === 'ArrowRight' ? 1 : -1), e.key === 'ArrowRight' ? 1 : -1); }
    else if (!inCap && !e.ctrlKey && !e.metaKey) e.preventDefault();
    e.stopImmediatePropagation();   // the app's own shortcuts stay quiet during a tour
  }
  function loop() { if (!run) return; place(false); run.raf = requestAnimationFrame(loop); }
  function px(el, x, y, w, h) { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.width = Math.max(0, w) + 'px'; el.style.height = Math.max(0, h) + 'px'; }
  function place(force) {
    var W = window.innerWidth, Hh = window.innerHeight, E = run.els, n = run.now, el = n && n.el, step = run.steps[run.i];
    if (el && !el.isConnected && step) { var again = resolve(step); if (again) { n.el = el = again.el; } }
    var r = el && el.isConnected ? el.getBoundingClientRect() : null;
    var k = [W, Hh, r ? [r.left, r.top, r.width, r.height].map(Math.round) : 'x', E.cap.offsetHeight, n && n.try].join();
    if (!force && k === run.seen) return; run.seen = k;
    if (!n || !r) {
      px(E.dims[0], 0, 0, W, Hh); for (var q = 1; q < 4; q++) px(E.dims[q], 0, 0, 0, 0);
      E.dims[0].style.background = 'rgba(8,18,22,.66)';
      E.ring.style.display = E.shield.style.display = 'none'; E.cap.style.visibility = n ? 'visible' : 'hidden';
      E.cap.style.left = Math.round((W - E.cap.offsetWidth) / 2) + 'px'; E.cap.style.top = Math.round((Hh - E.cap.offsetHeight) / 2) + 'px'; return;
    }
    var p = 6, x0 = Math.max(3, r.left - p), y0 = Math.max(3, r.top - p), x1 = Math.min(W - 3, r.right + p), y1 = Math.min(Hh - 3, r.bottom + p);
    /* a scrolled page target never shows through the app's top bar */
    if (!isFixed(el)) y0 = Math.max(y0, topbarH() + 3);
    if (y1 < y0 + 8) y1 = y0 + 8;
    px(E.dims[0], 0, 0, W, y0); px(E.dims[1], 0, y1, W, Hh - y1); px(E.dims[2], 0, y0, x0, y1 - y0); px(E.dims[3], x1, y0, W - x1, y1 - y0);
    E.dims[0].style.background = '';
    E.ring.style.display = ''; px(E.ring, x0, y0, x1 - x0, y1 - y0);
    E.shield.style.display = n.try ? 'none' : ''; px(E.shield, x0, y0, x1 - x0, y1 - y0);
    var cw = E.cap.offsetWidth, ch = E.cap.offsetHeight, g = 12, left, top;
    var below = Hh - y1 - g, above = y0 - g;
    if (below >= ch + 8) top = y1 + g; else if (above >= ch + 8) top = y0 - g - ch; else top = null;
    if (top == null && W - x1 - g >= cw + 8) { left = x1 + g; top = Math.min(Math.max(12, y0), Hh - ch - 12); }
    else if (top == null && x0 - g >= cw + 8) { left = x0 - g - cw; top = Math.min(Math.max(12, y0), Hh - ch - 12); }
    else { if (top == null) top = below >= above ? Hh - ch - 12 : 12; left = Math.min(Math.max(12, (x0 + x1) / 2 - cw / 2), W - cw - 12); }
    E.cap.style.left = Math.round(left) + 'px'; E.cap.style.top = Math.round(top) + 'px'; E.cap.style.visibility = 'visible';
  }

  /* ---------- "New here?" card: first visit only, on Home, never in the way of the page ---------- */
  var offerEl = null;
  /* sit just above the tab bar wherever the app shows one: apps switch it off at different widths */
  function liftOffer() {
    if (!offerEl) return;
    var tb = document.querySelector('.tabbar'), h = tb && getComputedStyle(tb).display !== 'none' && getComputedStyle(tb).position === 'fixed' ? tb.offsetHeight : 0;
    offerEl.style.bottom = h ? (h + 12) + 'px' : 'calc(20px + env(safe-area-inset-bottom,0px))';
  }
  window.addEventListener('resize', liftOffer);
  function dropOffer() { if (offerEl) { offerEl.remove(); offerEl = null; } }
  function offer() {
    if (embedded() || run || state.offer !== 'new' || (location.hash && location.hash !== '#/' && location.hash !== '#')) return dropOffer();
    if (offerEl) return;
    offerEl = document.createElement('section'); offerEl.className = 'hw-offer'; offerEl.lang = 'en'; offerEl.setAttribute('aria-labelledby', 'hw-offer-t');
    offerEl.innerHTML = '<h2 id="hw-offer-t">' + esc(t('offerTitle')) + '</h2><p>' + esc(t('offerText', { app: APP })) + '</p><p class="hw-small">' + esc(t('offerLater')) + '</p>' +
      '<div class="hw-row"><button type="button" class="hw-btn" data-howto-no>' + esc(t('offerNo')) + '</button><button type="button" class="hw-btn hw-btn--main" data-howto-start="">' + esc(t('offerGo')) + '</button></div>';
    B.appendChild(offerEl); liftOffer();
  }
  document.addEventListener('click', function (e) {
    var s = e.target.closest && e.target.closest('[data-howto-start]');
    if (s) { e.preventDefault(); return start(s.getAttribute('data-howto-start')); }
    if (e.target.closest && e.target.closest('[data-howto-no]')) { state.offer = 'no'; save(state); dropOffer(); }
  });
  window.addEventListener('hashchange', function () { showTopic(); setTimeout(offer, 60); });
  window.addEventListener('load', function () { showTopic(); setTimeout(offer, 900); });

  window.HowTo = { running: function () { return !!run; }, page: page, start: start, stop: function () { finish(); }, searchEntries: searchEntries, route: ROUTE, topics: TOPICS, quickSteps: quickSteps,
    status: function () { return run ? { i: run.i, n: run.steps.length, fin: !!run.fin, ready: !!run.now, missing: !!(run.now && run.now.missing), try: !!(run.now && run.now.try), step: run.steps[run.i] || null } : null; } };
})();
